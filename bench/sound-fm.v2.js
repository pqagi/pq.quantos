/* sound-fm.v2.js — the shared mechanism for both pipelines.
   Pipe 1: bidirectional frequency modulation: compiler + interpreter.
   Pipe 2: width x height serialisation — deterministic prompt
   serialisation through frame size variations (QSerial below).
   One file, loaded FIRST (first script src in HE) by the top page and
   by every iframe URL, so every frame and the top page hold the
   identical mechanism before anything else runs.
   Every side (top page and each stream frame) can do both: compile events
   into tones, and interpret tones back into events. One alphabet, both
   directions. Follows sound-model.md v1.
   API:
     var spk = QSound.speaker();            // { arm(), send(channel, symbol), chord() }
     var lst = QSound.listener(onEvent);    // onEvent({channel, symbol, dur})
     QSound.CHANNELS, QSound.SYMBOLS, QSound.classify(dur)                    */
'use strict';
var QSound = (function () {
  var CHANNELS = [
    { n: 1, kind: 'sqlite', freq: 5000 },
    { n: 2, kind: 'duckdb', freq: 6000 },
    { n: 3, kind: 'postgres', freq: 7000 },
    { n: 4, kind: 'documents', freq: 8000 }
  ];
  var ARM_FREQ = 3000;
  var SYMBOLS = { SHORT: 0.35, LONG: 0.9, CHORD: 1.2 };
  var BOUNDARY = 0.6, MIN_DUR = 0.15, MARGIN_DB = 18, DEAF_MS = 900, CHORD_WINDOW_MS = 300;

  function classify(dur) {
    if (dur < MIN_DUR) return null;
    return dur < BOUNDARY ? 'SHORT' : 'LONG';
  }
  function freqOf(channel) {
    for (var i = 0; i < CHANNELS.length; i++) if (CHANNELS[i].n === channel) return CHANNELS[i].freq;
    return null;
  }

  function speaker() {
    var ac = null, armed = false;
    function tone(freq, dur) {
      if (!ac) return;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.value = 0.22;
      o.connect(g); g.connect(ac.destination);
      o.start(); o.stop(ac.currentTime + dur);
    }
    return {
      /* gesture only: a human tap inside this frame calls arm() */
      arm: function () {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        ac.resume(); armed = true; tone(ARM_FREQ, 0.25);
      },
      get armed() { return armed; },
      /* raw tone: exact frequency and duration (data mode digits) */
      toneRaw: function (freq, dur) { tone(freq, dur); },
      /* compile: event -> symbol on this side's channel */
      send: function (channel, symbol) { tone(freqOf(channel), SYMBOLS[symbol] || SYMBOLS.SHORT); },
      /* compile: end-of-run, sounded by every side together */
      chord: function () { CHANNELS.forEach(function (c) { tone(c.freq, SYMBOLS.CHORD); }); }
    };
  }

  function listener(onEvent) {
    var stream = null, ac = null, an = null, running = false;
    function loop() {
      if (!running) return;
      var buf = new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(buf);
      var bin = ac.sampleRate / 2 / buf.length;
      var now = performance.now();
      var open = listener._open, lastClose = listener._lastClose || 0;
      var openCount = 0;
      CHANNELS.forEach(function (c) {
        var i = Math.round(c.freq / bin), peak = -Infinity;
        for (var k = i - 3; k <= i + 3; k++) peak = Math.max(peak, buf[k]);
        var floor = (buf[Math.max(0, i - 60)] + buf[Math.min(buf.length - 1, i + 60)]) / 2;
        var hit = peak - floor > MARGIN_DB;
        if (hit && !open[c.n]) { open[c.n] = now; }
        if (hit) openCount++;
        if (!hit && open[c.n]) {
          var dur = (now - open[c.n]) / 1000;
          open[c.n] = 0;
          var sym = classify(dur);
          if (sym && now - lastClose > 200) {
            listener._lastClose = now;
            onEvent({ channel: c.n, kind: c.kind, freq: c.freq, symbol: sym, dur: dur });
          }
        }
      });
      if (openCount >= 3 && now - (listener._lastChord || 0) > 1500) {
        listener._lastChord = now;
        onEvent({ channel: 0, kind: 'all', freq: 0, symbol: 'CHORD', dur: SYMBOLS.CHORD });
      }
      requestAnimationFrame(loop);
    }
    return {
      /* gesture only: a human tap on this side calls start() */
      start: function () {
        if (running) return Promise.resolve();
        return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
          stream = s;
          ac = ac || new (window.AudioContext || window.webkitAudioContext)();
          an = ac.createAnalyser(); an.fftSize = 8192;
          ac.createMediaStreamSource(s).connect(an);
          listener._open = {}; running = true; loop();
        });
      },
      stop: function () { running = false; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); }
    };
  }


  /* ---- data mode: verbose returns -------------------------------------
     A stream announces data mode on its own channel (LONG, LONG), then
     speaks digits on the full alphabet: digit = frequency x duration,
     4 frequencies x 2 durations = base 8, 3 bits per tone. Bytes pack
     MSB-first, 8 bits = 3 tones (1 spare bit, zero). Frame:
       preamble  : sender channel LONG LONG
       length    : 3 tones = byte count (0..511)
       payload   : 3 tones per byte
       checksum  : 2 tones = sum(bytes) mod 64
       terminator: sender channel SHORT SHORT                                  */
  var DUR = [0.3, 0.55]; /* digit duration classes: 0 -> 0.3 s, 1 -> 0.55 s */
  function digitTone(d) {
    return { f: CHANNELS[(d >> 1) & 3].freq, d: DUR[d & 1] };
  }
  function toneDigit(t) {
    var fi = -1;
    CHANNELS.forEach(function (c, i) { if (c.freq === t.f) fi = i; });
    if (fi < 0) return -1;
    return (fi << 1) | (t.d >= 0.45 ? 1 : 0);
  }
  function encodeData(text, channel) {
    var bytes = Array.prototype.map.call(new TextEncoder().encode(text), function (b) { return b; });
    var tones = [];
    var f0 = freqOf(channel);
    tones.push({ f: f0, d: SYMBOLS.LONG }, { f: f0, d: SYMBOLS.LONG });
    var n = bytes.length, i, d;
    for (i = 2; i >= 0; i--) tones.push(digitTone((n >> (3 * i)) & 7));
    var sum = 0;
    bytes.forEach(function (b) {
      sum += b;
      tones.push(digitTone((b >> 5) & 7), digitTone((b >> 2) & 7), digitTone((b << 1) & 6));
    });
    tones.push(digitTone((sum >> 3) & 7), digitTone(sum & 7));
    tones.push({ f: f0, d: SYMBOLS.SHORT }, { f: f0, d: SYMBOLS.SHORT });
    return tones;
  }
  function decodeData(tones) {
    if (tones.length < 2) return null;
    var from = null;
    CHANNELS.forEach(function (c) { if (c.freq === tones[0].f) from = c.n; });
    if (from === null) return null;
    var digits = tones.slice(2, -2).map(toneDigit);
    if (digits.some(function (d) { return d < 0; })) return null;
    var n = (digits[0] << 6) | (digits[1] << 3) | digits[2];
    var bytes = [], i;
    for (i = 0; i < n; i++) {
      var j = 3 + 3 * i;
      bytes.push(((digits[j] << 5) | (digits[j + 1] << 2) | (digits[j + 2] >> 1)) & 255);
    }
    var sum = bytes.reduce(function (a, b) { return a + b; }, 0) % 64;
    var chk = (digits[3 + 3 * n] << 3) | digits[4 + 3 * n];
    if (sum !== chk) return { from: from, text: null, ok: false };
    return { from: from, text: new TextDecoder().decode(new Uint8Array(bytes)), ok: true };
  }

  /* ---- pipe 2: width x height serialisation ---------------------------
     A size state carries two bytes: w = 1000 + hi*10, h = 1000 + lo*10.
     A prompt (any text) serialises deterministically to a sequence of
     size states: length state first (2 bytes, big-endian count), then
     2 bytes per state. Same text -> same sequence, always. The sender
     sets the frame's size state by state; the receiver polls
     offsetWidth / offsetHeight and decodes. No messages pass.          */
  var QSerial = {
    BASE: 1000, STEP: 10,
    encodeState: function (hi, lo) { return { w: 1000 + hi * 10, h: 1000 + lo * 10 }; },
    decodeState: function (w, h) { return [Math.round((w - 1000) / 10), Math.round((h - 1000) / 10)]; },
    encodeText: function (text) {
      var bytes = Array.prototype.map.call(new TextEncoder().encode(text), function (b) { return b; });
      var states = [QSerial.encodeState((bytes.length >> 8) & 255, bytes.length & 255)];
      for (var i = 0; i < bytes.length; i += 2) states.push(QSerial.encodeState(bytes[i], bytes[i + 1] || 0));
      return states;
    },
    decodeSizes: function (states) {
      var pairs = states.map(function (s) { return QSerial.decodeState(s.w, s.h); });
      var n = (pairs[0][0] << 8) | pairs[0][1];
      var bytes = [];
      for (var i = 1; i < pairs.length && bytes.length < n; i++) { bytes.push(pairs[i][0]); if (bytes.length < n) bytes.push(pairs[i][1]); }
      return new TextDecoder().decode(new Uint8Array(bytes.slice(0, n)));
    },
    /* sender: walk an element through the states of a prompt */
    send: function (el, text, stepMs, done) {
      var states = QSerial.encodeText(text), i = 0;
      el.style.width = states[0].w + 'px'; el.style.height = states[0].h + 'px';
      var t = setInterval(function () {
        i++;
        if (i >= states.length) { clearInterval(t); if (done) done(); return; }
        el.style.width = states[i].w + 'px'; el.style.height = states[i].h + 'px';
      }, stepMs || 120);
      return states.length;
    },
    /* receiver: poll an element's size, collect states, decode on settle */
    receive: function (el, onText, pollMs, settleMs) {
      var states = [], last = '', lastChange = Date.now();
      var t = setInterval(function () {
        var key = el.offsetWidth + 'x' + el.offsetHeight;
        if (key !== last) { last = key; lastChange = Date.now(); states.push({ w: el.offsetWidth, h: el.offsetHeight }); }
        else if (states.length > 1 && Date.now() - lastChange > (settleMs || 400)) {
          clearInterval(t); onText(QSerial.decodeSizes(states), states);
        }
      }, pollMs || 50);
    }
  };
  return { CHANNELS: CHANNELS, SYMBOLS: SYMBOLS, ARM_FREQ: ARM_FREQ, classify: classify, freqOf: freqOf, speaker: speaker, listener: listener, encodeData: encodeData, decodeData: decodeData, QSerial: QSerial };
})();
if (typeof module !== 'undefined') module.exports = QSound;
