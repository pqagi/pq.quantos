/* sound-fm.v4.js - the comb mechanism, differential form.
   Same API as sound-fm.v3.js. What changed (v21's device run decided it):
   - The interpreter reads PAIRS, not teeth. A symbol is the DIFFERENCE
     between a tooth and its upper guard neighbour at the same instant,
     read against a slow follower of that difference. Distortion, gain
     pumping and room noise land on both halves of the pair and cancel
     in the subtraction - v21's failure was common-mode (tooth and
     guards rising together, identical values on several streams), and
     no remembered absolute curve survives that.
   - The pilot is demoted to a quiet pacer (gain 0.08): it marks the
     common floor and paces the run; it no longer has to be loud enough
     to carry a curve, which removes half the same-device coupling.
   - The microphone is requested RAW (echoCancellation, noiseSuppression
     and autoGainControl all off): the phone's DSP adapting to a
     constant pilot was pumping v21's lock down to 11-22 dB.
   - The guard witness is annotation only. Nothing is vetoed.
   Carried from v3: one continuous sawtooth pilot unites the channels
   (harmonics 10/12/14/16 of 500 Hz); a symbol is a sustained state
   with 300 ms dip bridging; end of run is the pilot stopping; data
   mode and QSerial unchanged. The pilot is played ONLY by the baseline
   frame; the top page has no speaker (platform law).
   Design: sound-comb-design.md. */
'use strict';
var QSound = (function () {
  var FUND = 500;
  var CHANNELS = [
    { n: 1, kind: 'sqlite', freq: 5000 },
    { n: 2, kind: 'duckdb', freq: 6000 },
    { n: 3, kind: 'postgres', freq: 7000 },
    { n: 4, kind: 'documents', freq: 8000 }
  ];
  var ARM_FREQ = 3000;
  var SYMBOLS = { SHORT: 0.35, LONG: 0.9, CHORD: 1.2 };
  var BOUNDARY = 0.6, MIN_DUR = 0.15;
  var PILOT_GAIN = 0.08, RAISE_GAIN = 0.22;
  var RISE_DB = 11;          /* a tooth is UP when this far over its curve */
  var BRIDGE_MS = 300;       /* dips shorter than this do not close a run */
  var CURVE_TAU_MS = 2500;   /* the curve follower's time constant */
  var FLOOR_HZ = 4321;       /* off-comb witness for the lock reading */

  function guardsOf(freq) { var n = Math.round(freq / FUND); return [(n - 1) * FUND, (n + 1) * FUND]; }
  function classify(dur) {
    if (dur < MIN_DUR) return null;
    return dur < BOUNDARY ? 'SHORT' : 'LONG';
  }
  function freqOf(channel) {
    for (var i = 0; i < CHANNELS.length; i++) if (CHANNELS[i].n === channel) return CHANNELS[i].freq;
    return null;
  }

  /* ---- pilot: the baseline frame's continuous wave ------------------ */
  function pilot() {
    var ac = null, osc = null, gain = null, freq = 0;
    return {
      arm: function () { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); },
      start: function (f) {
        if (!ac) return false;
        freq = f || FUND;
        if (osc) { osc.frequency.setValueAtTime(freq, ac.currentTime); return true; }
        osc = ac.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = freq;
        gain = ac.createGain(); gain.gain.value = PILOT_GAIN;
        osc.connect(gain); gain.connect(ac.destination);
        osc.start();
        return true;
      },
      stop: function () { if (osc) { try { osc.stop(); } catch (e) {} osc = null; } },
      sounding: function () { return !!osc; },
      freq: function () { return freq; }
    };
  }

  /* ---- speaker: a frame raises its tooth ---------------------------- */
  function speaker() {
    var ac = null, armed = false;
    function tone(freq, dur) {
      if (!ac) return;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.value = RAISE_GAIN;
      o.connect(g); g.connect(ac.destination);
      o.start(); o.stop(ac.currentTime + dur);
    }
    return {
      arm: function () {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        ac.resume(); armed = true; tone(ARM_FREQ, 0.25);
      },
      get armed() { return armed; },
      toneRaw: function (freq, dur) { tone(freq, dur); },
      send: function (channel, symbol) { tone(freqOf(channel), SYMBOLS[symbol] || SYMBOLS.SHORT); },
      chord: function () { CHANNELS.forEach(function (c) { tone(c.freq, SYMBOLS.CHORD); }); }
    };
  }

  /* ---- the comb core: pure state machine over level readings ---------
     Fed (levels, now) where levels maps freq -> dB; emits events.
     Separated from the FFT so it can be verified without a microphone. */
  function CombCore(onEvent) {
    var tracked = [FUND, FLOOR_HZ];
    CHANNELS.forEach(function (c) { tracked.push(c.freq); guardsOf(c.freq).forEach(function (g) { tracked.push(g); }); });
    var curve = {}, diffCurve = {}, born = null, runs = {}, upCount = 0, lastChord = 0;
    function pairGuard(freq) { return (Math.round(freq / FUND) + 1) * FUND; }
    function feed(levels, now) {
      if (born === null) {
        born = now;
        tracked.forEach(function (f) { curve[f] = levels[f]; });
        CHANNELS.forEach(function (c) { var g = pairGuard(c.freq); if (levels[c.freq] !== undefined && levels[g] !== undefined) diffCurve[c.freq] = levels[c.freq] - levels[g]; });
      }
      var dt = Math.min(100, feed._last ? now - feed._last : 16);
      feed._last = now;
      var k = 1 - Math.exp(-dt / CURVE_TAU_MS);
      tracked.forEach(function (f) {
        if (levels[f] === undefined || curve[f] === undefined) return;
        var excess = levels[f] - curve[f];
        if (excess < RISE_DB) curve[f] += (levels[f] - curve[f]) * k; /* witness curves: follow only while not raised */
      });
      upCount = 0;
      CHANNELS.forEach(function (c) {
        var f = c.freq, g = pairGuard(f);
        var diff = (levels[f] !== undefined && levels[g] !== undefined) ? levels[f] - levels[g] : 0;
        if (diffCurve[f] === undefined) diffCurve[f] = diff;
        var dex = diff - diffCurve[f];
        if (dex < RISE_DB) diffCurve[f] += dex * k; /* the pair's difference follows only while not raised */
        var up = dex > RISE_DB;
        var run = runs[c.n];
        if (up) {
          upCount++;
          if (!run) { run = runs[c.n] = { start: now, lastUp: now, peak: dex, guardPeak: 0 }; }
          run.lastUp = now;
          run.peak = Math.max(run.peak, dex);
        }
        if (run) {
          var lg = guardsOf(f)[0];
          if (levels[lg] !== undefined && curve[lg] !== undefined) run.guardPeak = Math.max(run.guardPeak, levels[lg] - curve[lg]);
          if (!up && now - run.lastUp >= BRIDGE_MS) {
            var dur = (run.lastUp - run.start) / 1000;
            var sym = classify(dur);
            if (sym) {
              onEvent({ channel: c.n, kind: c.kind, freq: f, symbol: sym, dur: dur, guard: Math.round(run.guardPeak * 10) / 10, diff: Math.round(run.peak * 10) / 10, suspect: run.guardPeak > run.peak - 6, lock: Math.round(((levels[FUND] || 0) - (levels[FLOOR_HZ] || 0)) * 10) / 10 });
            }
            runs[c.n] = null;
          }
        }
      });
      if (upCount >= 3 && now - lastChord > 1500) {
        lastChord = now;
        onEvent({ channel: 0, kind: 'all', freq: 0, symbol: 'CHORD', dur: SYMBOLS.CHORD, guard: 0, suspect: true, lock: Math.round(((levels[FUND] || 0) - (levels[FLOOR_HZ] || 0)) * 10) / 10 });
      }
    }
    return {
      feed: feed,
      lockDb: function (levels) { return (levels[FUND] !== undefined && levels[FLOOR_HZ] !== undefined) ? levels[FUND] - levels[FLOOR_HZ] : 0; },
      curveReady: function (now) { return born !== null && now - born >= 2000; },
      tracked: tracked
    };
  }

  /* ---- listener: FFT wrapper around the comb core ------------------- */
  function listener(onEvent) {
    var stream = null, ac = null, an = null, running = false, core = CombCore(onEvent), lastLevels = {};
    function sampleLevel(freq, buf) {
      var binHz = ac.sampleRate / an.fftSize;
      var idx = Math.round(freq / binHz), sum = 0, n = 0;
      for (var k = idx - 1; k <= idx + 1; k++) {
        if (k < 0 || k >= buf.length) continue;
        sum += Math.pow(10, (isFinite(buf[k]) ? buf[k] : -120) / 10); n++;
      }
      return 10 * Math.log10(sum / Math.max(1, n));
    }
    function loop() {
      if (!running) return;
      var buf = new Float32Array(an.frequencyBinCount);
      an.getFloatFrequencyData(buf);
      var levels = {};
      core.tracked.forEach(function (f) { levels[f] = sampleLevel(f, buf); });
      lastLevels = levels;
      core.feed(levels, performance.now());
      requestAnimationFrame(loop);
    }
    return {
      start: function () {
        if (running) return Promise.resolve();
        return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (s) {
          stream = s;
          ac = ac || new (window.AudioContext || window.webkitAudioContext)();
          an = ac.createAnalyser(); an.fftSize = 8192; an.smoothingTimeConstant = 0;
          ac.createMediaStreamSource(s).connect(an);
          running = true; loop();
        });
      },
      stop: function () { running = false; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); },
      lockDb: function () { return Math.round(core.lockDb(lastLevels) * 10) / 10; },
      curveReady: function () { return core.curveReady(performance.now()); }
    };
  }

  /* ---- data mode: carried from v2 unchanged -------------------------- */
  var DUR = [0.3, 0.55];
  function digitTone(d) { return { f: CHANNELS[(d >> 1) & 3].freq, d: DUR[d & 1] }; }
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

  /* ---- QSerial: carried from v2 unchanged (unused by the bench) ----- */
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
  return { CHANNELS: CHANNELS, SYMBOLS: SYMBOLS, ARM_FREQ: ARM_FREQ, FUND: FUND, classify: classify, freqOf: freqOf, speaker: speaker, listener: listener, pilot: pilot, CombCore: CombCore, encodeData: encodeData, decodeData: decodeData, QSerial: QSerial };
})();
if (typeof module !== 'undefined') module.exports = QSound;
