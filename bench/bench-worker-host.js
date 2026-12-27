/* bench-worker-host.js - the stream host frame (v22 nesting).
   Nesting derived 2026-12-27: alternate types down the nest, never the
   same type twice in a row. L0 top = control; L1 this host = contain +
   relay (no logic of its own); L2 engine = compute; L3 speaker = emit.
   The host nests TWO children: the engine frame (respawnable) and the
   speaker frame (persistent - it is gesture-armed once and never
   respawns; only the compute layer is ever regenerated).
   Directions:
   - DOWN: the top writes calls on this frame's borders (pipe 2, bench
     framing): {fn:'task', task} and {fn:'verdict', symbol} are
     forwarded to the engine; {fn:'respawn'} regenerates the ENGINE's
     src only - the speaker and this host survive.
   - UP: the engine writes framed tuples onto its OWN frame element;
     this host polls them (the mirror of the down pipe):
     {fn:'report', s} -> the speaker says it + a relay beacon fires;
     {fn:'sayData', text} -> the speaker encodes and speaks it;
     {fn:'ready'} -> relayed up to the top the same way (this host
     writes onto its own frame element; the top polls it).
   - RELAY: every report also fires a fire-and-forget beacon to a label
     subdomain (the channel proved 2026-12-25: label -> 204 + adapter
     log). Label payload: 'r' + channel + symbol + sequence, base27.
   Every carrier is half-duplex and rest-arbitrated: a writer waits for
   ridge x4 rest before starting, and an intake mutes while its own
   frame is writing up. transition:none everywhere - animation would
   invent intermediate states. */
'use strict';
var QWorkerHost = (function () {
  var PREREQ = {
    fmUrl: 'https://pqagi.github.io/pq.quantos/bench/sound-fm.v4.js',
    engineUrl: {
      sqlite: 'https://pqagi.github.io/pq.quantos/bench/bench-worker-sqlite.v9.js',
      duckdb: 'https://pqagi.github.io/pq.quantos/bench/bench-worker-duckdb.v9.js',
      postgres: 'https://pqagi.github.io/pq.quantos/bench/bench-worker-postgres.v9.js'
    },
    speakerUrl: 'https://pqagi.github.io/pq.quantos/bench/bench-speaker.js',
    dwellDown: 40
  };
  var STYLES = ['solid', 'dotted', 'dashed', 'double', 'groove', 'ridge'];
  var SEP_D = [5, 5, 5, 0], REST_D = [5, 5, 5, 5];
  var B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  var B27 = '0abcdefghijklmnopqrstuvwxyz';
  var KIND = '', CHANNEL = 0, eng = null, spk = null, seq = 0, beacons = 0;

  function $(id) { return document.getElementById(id); }
  function status(s) { var e = $('qwh-st'); if (e) e.textContent = 'host ' + KIND + ' - ' + s; }
  function enc62(o) {
    var bytes = new TextEncoder().encode(JSON.stringify(o)), n = 0n;
    bytes.forEach(function (b) { n = n * 256n + BigInt(b); });
    if (n === 0n) return '0';
    var s = '';
    while (n > 0n) { s = B62[Number(n % 62n)] + s; n /= 62n; }
    return s;
  }
  function urlFor(he, fo) { return 'https://quantos.one/ht+' + enc62({}) + '/he+' + enc62(he) + '/bo+' + enc62({}) + '/fo+' + enc62(fo) + '/base.html'; }
  function engineUrl() {
    var he = { html: '<script src="' + PREREQ.fmUrl + '"></scr' + 'ipt><script src="' + PREREQ.engineUrl[KIND] + '"></scr' + 'ipt>' };
    var fo = { html: '<script>QWorker.mount("' + KIND + '")</scr' + 'ipt>' };
    var h = '';
    try { h = window.location.hash || ''; } catch (e) { h = ''; }
    return urlFor(he, fo) + h;
  }
  function speakerUrl() {
    var he = { html: '<script src="' + PREREQ.fmUrl + '"></scr' + 'ipt><script src="' + PREREQ.speakerUrl + '"></scr' + 'ipt>' };
    var fo = { html: '<script>QSpeaker.mount("' + KIND + '")</scr' + 'ipt>' };
    return urlFor(he, fo);
  }

  /* ---- framing (bench pipe 2, shared by every writer/reader here) --- */
  function byteDigits(v) { return [Math.floor(v / 216) % 6, Math.floor(v / 36) % 6, Math.floor(v / 6) % 6, v % 6]; }
  function sameDigits(a, b) { return a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]; }
  function callStates(text) {
    var bytes = new TextEncoder().encode(text), sum = 0;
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
  function setState(el, d) {
    el.style.borderTopStyle = STYLES[d[0]]; el.style.borderRightStyle = STYLES[d[1]];
    el.style.borderBottomStyle = STYLES[d[2]]; el.style.borderLeftStyle = STYLES[d[3]];
  }
  function tupleOf(el) {
    var c = getComputedStyle(el);
    return [c.borderTopStyle, c.borderRightStyle, c.borderBottomStyle, c.borderLeftStyle].join('|');
  }
  var REST_TUPLE = 'ridge|ridge|ridge|ridge';
  /* a writer onto an element: waits for rest (the other direction may
     be mid-frame), then writes its states at the given dwell */
  var writing = { up: false, eng: false };
  function writeTo(el, obj, dwell, flag) {
    return new Promise(function (resolve) {
      var states = callStates(JSON.stringify(obj));
      var restStreak = 0, tries = 0;
      (function waitRest() {
        /* sustained rest only: the other direction may be mid-frame,
           and a single rest poll can land between its tuples */
        if (tupleOf(el) === REST_TUPLE) { restStreak++; } else { restStreak = 0; }
        if (restStreak >= 6 || tries > 240) {
          if (flag) writing[flag] = true;
          setState(el, REST_D);
          setTimeout(function () {
            var i = 0;
            var t = setInterval(function () {
              if (i >= states.length) { clearInterval(t); setState(el, REST_D); if (flag) writing[flag] = false; resolve(); return; }
              setState(el, states[i]); i++;
            }, dwell);
          }, 150);
        } else { tries++; setTimeout(waitRest, 25); }
      })();
    });
  }
  /* a reader on an element: rest-arms, decodes one framed call.
     muted() lets the owner suppress decoding of its own up-writes. */
  function readFrom(el, onCall, muted) {
    var lastTuple = '', restPolls = 0, armed = false, bytes = [], need = -1, gotLen = 0, restCount = 0;
    setInterval(function () {
      if (muted && muted()) { armed = false; restPolls = 0; bytes = []; need = -1; gotLen = 0; return; }
      var c = getComputedStyle(el);
      var tuple = [c.borderTopStyle, c.borderRightStyle, c.borderBottomStyle, c.borderLeftStyle].join('|');
      if (!armed) {
        if (tuple === REST_TUPLE) { restPolls++; if (restPolls >= 4) { armed = true; bytes = []; need = -1; gotLen = 0; } }
        else restPolls = 0;
        lastTuple = tuple;
        return;
      }
      if (tuple === REST_TUPLE) {
        restCount++;
        if (restCount >= 4 && (gotLen > 0 || bytes.length > 0)) { armed = false; restPolls = 0; bytes = []; need = -1; gotLen = 0; }
        lastTuple = tuple;
        return;
      }
      restCount = 0;
      if (tuple === lastTuple) return;
      lastTuple = tuple;
      var digits = [c.borderTopStyle, c.borderRightStyle, c.borderBottomStyle, c.borderLeftStyle].map(function (x) { return STYLES.indexOf(x); });
      if (digits.some(function (d) { return d < 0; })) return;
      var v = digits[0] * 216 + digits[1] * 36 + digits[2] * 6 + digits[3];
      if (v > 255) return;
      if (gotLen === 0) { need = v * 256; gotLen = 1; return; }
      if (gotLen === 1) { need += v; gotLen = 2; return; }
      bytes.push(v);
      if (bytes.length >= need) {
        armed = false; restPolls = 0;
        var chk = (bytes[need - 2] << 8) | bytes[need - 1];
        var body = bytes.slice(0, need - 2);
        var sum = 0;
        body.forEach(function (b) { sum = (sum + b) % 65536; });
        if (sum !== chk) return;
        var text = new TextDecoder().decode(new Uint8Array(body));
        var call = null;
        try { call = JSON.parse(text); } catch (e) { /* unreadable: no action */ }
        if (call) onCall(call);
      }
    }, 25);
  }

  /* ---- up-writer: this host writes onto its OWN frame element ------- */
  var upBusyUntil = 0, upBusy = false, upQueue = [];
  function upCall(obj) {
    return new Promise(function (resolve) {
      upQueue.push({ obj: obj, resolve: resolve });
      if (upBusy) return;
      upBusy = true;
      (function next() {
        var item = upQueue.shift();
        if (!item) { upBusy = false; return; }
        var fe = window.frameElement;
        if (!fe) { item.resolve(); next(); return; }
        writeTo(fe, item.obj, PREREQ.dwellDown, 'up').then(function () {
          upBusyUntil = 0;
          item.resolve(); next();
        });
      })();
    });
  }

  /* ---- relay beacon: label subdomain, fire-and-forget --------------- */
  function beacon(sym) {
    try {
      seq++;
      var payload = 'r' + CHANNEL + (sym === 'LONG' ? 'L' : 'S') + seq;
      var bytes = new TextEncoder().encode(payload), n = 0n;
      bytes.forEach(function (b) { n = n * 256n + BigInt(b); });
      var label = '';
      while (n > 0n) { label = B27[Number(n % 27n)] + label; n /= 27n; }
      var u = 'https://' + (label || '0') + '.quantos.one/';
      if (navigator.sendBeacon) navigator.sendBeacon(u);
      else fetch(u, { mode: 'no-cors' }).catch(function () {});
      beacons++;
    } catch (e) { /* the relay is evidence, never a dependency */ }
  }

  /* ---- call routing -------------------------------------------------- */
  function onTopCall(call) {
    if (call.fn === 'task' && call.task) {
      status('task down to the engine: ' + (call.task.label || call.task.task));
      writeTo(eng, call.task, PREREQ.dwellDown, 'eng');
    } else if (call.fn === 'verdict') {
      writeTo(eng, { fn: 'verdict', symbol: call.symbol }, PREREQ.dwellDown, 'eng');
    } else if (call.fn === 'respawn') {
      status('respawn ordered by the top - regenerating the ENGINE only; the speaker survives');
      eng.src = engineUrl();
    }
  }
  function onEngineCall(call) {
    if (call.fn === 'report') {
      beacon(call.s);
      status('report up: ' + call.s + ' - speaker says it, beacon ' + beacons + ' fired');
      writeTo(spk, { fn: 'say', s: call.s }, PREREQ.dwellDown);
    } else if (call.fn === 'sayData') {
      writeTo(spk, { fn: 'sayData', text: call.text }, PREREQ.dwellDown);
    } else if (call.fn === 'ready') {
      status('engine ready - relaying up to the top');
      upCall({ fn: 'ready', kind: KIND });
    }
  }

  function mount(kind) {
    KIND = kind;
    CHANNEL = kind === 'sqlite' ? 1 : kind === 'duckdb' ? 2 : 3;
    document.body.style.cssText = 'background:#08101c;margin:0;font-family:ui-monospace,Menlo,Consolas,monospace;color:#e8f1ff';
    document.body.innerHTML =
      '<div id="qwh-st" style="padding:8px;font-size:16px;line-height:1.5">host ' + kind + ' - nesting engine + speaker</div>' +
      '<iframe id="qwh-eng" style="width:100%;height:120px;border:5px ridge #33507a;border-radius:8px;background:#0a1420;box-sizing:border-box;transition:none;contain:layout style"></iframe>' +
      '<iframe id="qwh-spk" style="width:100%;height:150px;border:5px ridge #33507a;border-radius:8px;background:#0a1420;box-sizing:border-box;margin-top:6px;transition:none;contain:layout style"></iframe>';
    eng = $('qwh-eng'); spk = $('qwh-spk');
    eng.src = engineUrl();
    spk.src = speakerUrl();
    status('engine + speaker nested - arm the speaker below, the engine loads itself');
    var fe = window.frameElement;
    if (fe) readFrom(fe, onTopCall, function () { return writing.up; });
    else status('frameElement null - top intake unavailable');
    readFrom(eng, onEngineCall, function () { return writing.eng; });
  }

  return { mount: mount, PREREQ: PREREQ };
})();
if (typeof module !== 'undefined') module.exports = QWorkerHost;
