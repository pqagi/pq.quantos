/* sweep-main.v2.js — comb sweep top page. v2: URL codec corrected to the
   canonical QuantOS builder (alphabet 0-9A-Za-z, ht+ separators) — v1 used a
   self-consistent but non-canonical codec, so the adapter served base.html
   with its placeholders unsubstituted.
   Derives the pilot fundamental instead of picking it (sound-comb-design.md):
   for each candidate F the control frame sounds the pilot and raises each
   channel tooth in turn; this page measures, at the mic, every tooth's
   separation (raised level over curve level) and the guard teeth's
   disturbance, in a quiet pass and under load. Margin(F) = the worst
   tooth's separation; F* maximises the worst-condition margin.
   The top page has no speaker (platform law): it writes calls down pipe 2
   (border-style states, bench framing) and listens. */
'use strict';
var QSweep = (function () {
  var PREREQ = {
    mainUrl: 'https://pqagi.github.io/pq.quantos/bench/sweep-main.v2.js',
    controlUrl: 'https://pqagi.github.io/pq.quantos/bench/sweep-control.js',
    loadUrl: 'https://pqagi.github.io/pq.quantos/bench/sweep-load.js',
    dwellMs: 30
  };
  var CANDS = [500, 1000 / 3, 250, 200, 500 / 3, 125];
  var CHANNELS = [5000, 6000, 7000, 8000];
  var FLOOR_HZ = 4321;
  var STYLES = ['solid', 'dotted', 'dashed', 'double', 'groove', 'ridge'];
  var SEP_D = [5, 5, 5, 0], REST_D = [5, 5, 5, 5];
  var B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

  function enc(o) {
    var bytes = new TextEncoder().encode(JSON.stringify(o)), n = 0n;
    bytes.forEach(function (b) { n = (n << 8n) | BigInt(b); });
    if (n === 0n) return '0';
    var s = '';
    while (n > 0n) { s = B62[Number(n % 62n)] + s; n = n / 62n; }
    return s;
  }
  function url(ht, he, bo, fo) {
    return 'https://quantos.one/ht+' + enc(ht) + '/he+' + enc(he) + '/bo+' + enc(bo) + '/fo+' + enc(fo) + '/base.html';
  }
  function topSegments() {
    return { ht: {}, he: { html: '<script src="' + PREREQ.mainUrl + '"></script>' }, bo: {}, fo: { html: '<script>QSweep.mount()</script>' } };
  }
  function topUrl() { var s = topSegments(); return url(s.ht, s.he, s.bo, s.fo); }
  function childUrl(which) {
    var src = which === 'control' ? PREREQ.controlUrl : PREREQ.loadUrl;
    var he = { html: '<script src="' + src + '"></script>' };
    var fo = { html: '<script>' + (which === 'control' ? 'QControl' : 'QLoad') + '.mount()</script>' };
    return url({}, he, {}, fo);
  }

  /* pure helpers (exported for tests) */
  function binIndex(sampleRate, fftSize, freq) { return Math.round(freq / (sampleRate / fftSize)); }
  function powerAvgDb(vals) {
    var sum = 0;
    vals.forEach(function (v) { sum += Math.pow(10, (isFinite(v) ? v : -120) / 10); });
    return 10 * Math.log10(sum / vals.length);
  }
  function median(vals) {
    var a = vals.slice().sort(function (x, y) { return x - y; });
    return a[Math.floor(a.length / 2)];
  }

  var S = null, wakeLock = null, actx = null, analyser = null, freqData = null;

  function el(id) { return document.getElementById(id); }
  function log(line) {
    var e = el('sw-log'); if (!e) return;
    var lines = (e.value ? e.value.split('\n') : []);
    lines.push(line);
    if (lines.length > 300) lines = lines.slice(lines.length - 300);
    e.value = lines.join('\n');
    e.scrollTop = e.scrollHeight;
  }
  function stage(s) { if (el('sw-stage')) el('sw-stage').textContent = 'stage: ' + s; }
  function keepAwake() {
    if (navigator.wakeLock && !wakeLock) navigator.wakeLock.request('screen').then(function (w) { wakeLock = w; log('screen wake lock held - display stays on, hands off'); w.addEventListener('release', function () { wakeLock = null; }); }).catch(function () { log('wake lock refused by the browser'); });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* pipe 2 dispatch — bench framing: rest lead-in, length, bytes, checksum */
  function byteDigits(v) { return [Math.floor(v / 216) % 6, Math.floor(v / 36) % 6, Math.floor(v / 6) % 6, v % 6]; }
  function sameDigits(a, b) { return a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]; }
  function callStates(text) {
    var bytes = new TextEncoder().encode(text);
    var sum = 0;
    bytes.forEach(function (b) { sum = (sum + b) % 65536; });
    var framed = [];
    bytes.forEach(function (b) { framed.push(b); });
    framed.push(Math.floor(sum / 256), sum % 256);
    var raw = [Math.floor(framed.length / 256), framed.length % 256];
    framed.forEach(function (b) { raw.push(b); });
    var out = [], prev = null;
    raw.forEach(function (v) { var d = byteDigits(v); if (sameDigits(d, prev)) out.push(SEP_D); out.push(d); prev = d; });
    return out;
  }
  function setState(f, d) {
    f.style.borderTopStyle = STYLES[d[0]]; f.style.borderRightStyle = STYLES[d[1]];
    f.style.borderBottomStyle = STYLES[d[2]]; f.style.borderLeftStyle = STYLES[d[3]];
  }
  function send(frame, obj) {
    return new Promise(function (resolve) {
      var states = callStates(JSON.stringify(obj));
      setState(frame, REST_D);
      setTimeout(function () {
        var i = 0;
        var t = setInterval(function () {
          if (i >= states.length) { clearInterval(t); setState(frame, REST_D); resolve(); return; }
          setState(frame, states[i]); i++;
        }, PREREQ.dwellMs);
      }, 200);
    });
  }

  /* mic measurement */
  function sampleLevel(freq) {
    analyser.getFloatFrequencyData(freqData);
    var idx = binIndex(actx.sampleRate, analyser.fftSize, freq);
    var vals = [];
    for (var k = idx - 1; k <= idx + 1; k++) if (k >= 0 && k < freqData.length) vals.push(freqData[k]);
    return powerAvgDb(vals);
  }
  async function measure(freqs, ms) {
    var acc = {};
    freqs.forEach(function (f) { acc[f] = []; });
    var t0 = performance.now();
    while (performance.now() - t0 < ms) {
      freqs.forEach(function (f) { acc[f].push(sampleLevel(f)); });
      await wait(100);
    }
    var out = {};
    freqs.forEach(function (f) { out[f] = median(acc[f]); });
    return out;
  }
  function measureSet(F) {
    var set = {};
    set[F] = true; set[FLOOR_HZ] = true;
    CHANNELS.forEach(function (q) {
      set[q] = true;
      var idx = Math.round(q / F);
      set[(idx - 1) * F] = true; set[(idx + 1) * F] = true;
    });
    return Object.keys(set).map(Number);
  }
  async function runCandidate(F, passName) {
    var set = measureSet(F);
    stage('F=' + fmtF(F) + ' Hz, ' + passName + ' pass - pilot alone, measuring the curve');
    await send(S.frames.control, { fn: 'pilot', f: F });
    await wait(900);
    var curve = await measure(set, 2500);
    var seps = {}, guardRise = {};
    for (var ci = 0; ci < CHANNELS.length; ci++) {
      var q = CHANNELS[ci], idx = Math.round(q / F);
      var gLo = (idx - 1) * F, gHi = (idx + 1) * F;
      stage('F=' + fmtF(F) + ' Hz, ' + passName + ' pass - raising ' + q + ' Hz');
      await send(S.frames.control, { fn: 'raise', q: q, ms: 2000 });
      await wait(600);
      var raised = await measure(set, 1200);
      seps[q] = raised[q] - curve[q];
      guardRise[q] = Math.max(raised[gLo] - curve[gLo], raised[gHi] - curve[gHi]);
      await wait(400);
    }
    await send(S.frames.control, { fn: 'stop' });
    await wait(400);
    var margin = Infinity, worst = null;
    CHANNELS.forEach(function (q) { if (seps[q] < margin) { margin = seps[q]; worst = q; } });
    var guardWorst = Math.max.apply(null, CHANNELS.map(function (q) { return guardRise[q]; }));
    return { F: F, pass: passName, lock: curve[F] - curve[FLOOR_HZ], seps: seps, guardWorst: guardWorst, margin: margin, worst: worst };
  }
  function fmtF(F) { return (Math.round(F * 10) / 10).toString(); }
  function fmtDb(v) { return (Math.round(v * 10) / 10).toFixed(1); }

  async function runSweep() {
    if (!analyser) { log('mic is not on - tap Mic on first'); return; }
    if (S.sweeping) { log('sweep already running - press ignored'); return; }
    S.sweeping = true;
    keepAwake();
    log('rule: F* maximises the worst-condition margin (worst tooth separation, quiet vs load)');
    log('candidates: ' + CANDS.map(fmtF).join(', ') + ' Hz - spectrum: natural sawtooth, pilot gain and raise gain fixed');
    var results = [];
    for (var p = 0; p < 2; p++) {
      var passName = p === 0 ? 'quiet' : 'load';
      if (passName === 'load') { log('load pass - telling the load frame to chew'); await send(S.frames.load, { fn: 'chew', on: true }); await wait(600); }
      for (var ci = 0; ci < CANDS.length; ci++) {
        var r = await runCandidate(CANDS[ci], passName);
        results.push(r);
        log('F=' + fmtF(r.F) + ' ' + passName + ': lock ' + fmtDb(r.lock) + ' dB | margin ' + fmtDb(r.margin) + ' dB (worst tooth ' + r.worst + ') | guard rise up to ' + fmtDb(r.guardWorst) + ' dB');
      }
      if (passName === 'load') await send(S.frames.load, { fn: 'chew', on: false });
    }
    var best = null, bestScore = -Infinity;
    CANDS.forEach(function (F) {
      var mq = results.filter(function (r) { return r.F === F && r.pass === 'quiet'; })[0];
      var ml = results.filter(function (r) { return r.F === F && r.pass === 'load'; })[0];
      var score = Math.min(mq.margin, ml.margin);
      log('F=' + fmtF(F) + ': worst-condition margin ' + fmtDb(score) + ' dB (quiet ' + fmtDb(mq.margin) + ', load ' + fmtDb(ml.margin) + ')');
      if (score > bestScore) { bestScore = score; best = F; }
    });
    S.winner = best;
    log('DERIVED F* = ' + fmtF(best) + ' Hz - worst-condition margin ' + fmtDb(bestScore) + ' dB');
    stage('sweep complete - F* = ' + fmtF(best) + ' Hz');
    el('sw-speech').disabled = false;
    S.sweeping = false;
  }

  async function speechCheck() {
    if (!S.winner) { log('no winner yet - run the sweep first'); return; }
    if (S.sweeping) return;
    S.sweeping = true;
    log('speech check on F* = ' + fmtF(S.winner) + ' Hz - talk and tap over the raises');
    var r = await runCandidate(S.winner, 'speech');
    log('F* speech pass: margin ' + fmtDb(r.margin) + ' dB (worst tooth ' + r.worst + '), guard rise up to ' + fmtDb(r.guardWorst) + ' dB');
    stage('speech check done - margin ' + fmtDb(r.margin) + ' dB');
    S.sweeping = false;
  }

  function listen() {
    keepAwake();
    if (analyser) return;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      var src = actx.createMediaStreamSource(stream);
      analyser = actx.createAnalyser();
      analyser.fftSize = 8192; analyser.smoothingTimeConstant = 0;
      freqData = new Float32Array(analyser.frequencyBinCount);
      src.connect(analyser);
      el('sw-mic').textContent = 'Mic live - measuring';
      log('mic live - sample rate ' + actx.sampleRate + ' Hz, FFT 8192, bin ' + (Math.round(actx.sampleRate / 8192 * 100) / 100) + ' Hz');
      stage('arm the control frame, then run the sweep');
    }).catch(function (e) { log('mic refused: ' + e.message); });
  }

  function mount() {
    document.body.style.cssText = 'background:#050b12;margin:0;padding:8px;font-family:ui-monospace,Menlo,Consolas,monospace;color:#e8f1ff';
    document.body.innerHTML =
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
      '<button id="sw-mic" style="flex:1;padding:16px;font-size:18px;background:#11203a;color:#bcd3f5;border:1px solid #33507a;border-radius:8px">Mic on - measure (pipe 1 up)</button>' +
      '<button id="sw-run" style="flex:1;padding:16px;font-size:18px;background:#11203a;color:#bcd3f5;border:1px solid #33507a;border-radius:8px">Run sweep</button></div>' +
      '<div id="sw-stage" style="margin:8px 0;padding:10px;border:1px solid #6cc4ff;border-radius:8px;background:#08101c;color:#9ad8ff;font-size:17px;font-weight:600">stage: not started</div>' +
      '<div id="sw-pool" style="display:grid;grid-template-columns:1fr 1fr;gap:6px"></div>' +
      '<button id="sw-speech" disabled style="width:100%;margin-top:8px;padding:14px;font-size:17px;background:#11203a;color:#bcd3f5;border:1px solid #33507a;border-radius:8px">Speech check on the winner</button>' +
      '<textarea id="sw-log" readonly style="width:100%;box-sizing:border-box;margin-top:8px;padding:10px;height:38vh;overflow-y:auto;overscroll-behavior:contain;resize:none;border:1px solid #1d3050;border-radius:8px;background:#08101c;color:#e8f1ff;font-family:inherit;font-size:16px;line-height:1.65">sweep top page loading</textarea>' +
      '<button id="sw-copy" style="width:100%;margin-top:6px;padding:14px;font-size:17px;background:#11203a;color:#bcd3f5;border:1px solid #33507a;border-radius:8px">Copy log</button>';
    S = { frames: {}, sweeping: false, winner: null };
    [['control', PREREQ.controlUrl, 180], ['load', PREREQ.loadUrl, 120]].forEach(function (spec) {
      var f = document.createElement('iframe');
      f.id = 'sw-frame-' + spec[0];
      f.src = childUrl(spec[0]);
      f.style.cssText = 'width:100%;height:' + spec[2] + 'px;border:5px ridge #33507a;border-radius:8px;background:#08101c';
      el('sw-pool').appendChild(f);
      S.frames[spec[0]] = f;
    });
    el('sw-mic').onclick = listen;
    el('sw-run').onclick = runSweep;
    el('sw-speech').onclick = speechCheck;
    el('sw-copy').onclick = function () {
      var e = el('sw-log'), b = el('sw-copy');
      function done() { b.textContent = 'Log copied'; setTimeout(function () { b.textContent = 'Copy log'; }, 2000); }
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(e.value).then(done).catch(function () { e.select(); document.execCommand('copy'); done(); });
      } else { e.select(); document.execCommand('copy'); done(); }
    };
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && S && S.sweeping && !wakeLock) keepAwake();
    });
    log('top page loaded - control and load frames requested via generated QuantOS URLs');
    stage('mic on, arm the control frame, then run the sweep');
  }

  return { PREREQ: PREREQ, CANDS: CANDS, CHANNELS: CHANNELS, enc: enc, url: url, topUrl: topUrl, childUrl: childUrl, mount: mount, binIndex: binIndex, powerAvgDb: powerAvgDb, median: median, callStates: callStates };
})();
if (typeof module !== 'undefined') module.exports = QSweep;
