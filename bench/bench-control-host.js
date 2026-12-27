/* bench-control-host.js — the control host frame.
   A thin frame whose whole content is the nested baseline iframe
   (iframe within iframe, his topology 2026-12-27). The top page writes
   calls to THIS frame's borders (pipe 2, bench framing); the host
   forwards each decoded call one level down by writing the same framing
   onto the nested frame's borders. Calls: pilot {f}, verdict {channel,
   symbol}, leftover {rec}, stop {}. The host originates nothing. */
'use strict';
var QHost = (function () {
  var PREREQ = {
    fmUrl: 'https://pqagi.github.io/pq.quantos/bench/sound-fm.v3.js',
    baselineUrl: 'https://pqagi.github.io/pq.quantos/bench/bench-baseline.js',
    dwellMs: 40
  };
  var STYLES_IN = ['solid', 'dotted', 'dashed', 'double', 'groove', 'ridge'];
  var STYLES = STYLES_IN;
  var SEP_D = [5, 5, 5, 0], REST_D = [5, 5, 5, 5];
  var ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  var nested = null, relayed = 0, forwarding = false, queue = [];

  function $(id) { return document.getElementById(id); }
  function status(s) { var e = $('qh-st'); if (e) e.textContent = 'control host - ' + s; }

  function enc(o) {
    var bytes = new TextEncoder().encode(JSON.stringify(o)), n = 0n;
    bytes.forEach(function (b) { n = n * 256n + BigInt(b); });
    if (n === 0n) return '0';
    var s = '';
    while (n > 0n) { s = ALPHABET[Number(n % 62n)] + s; n /= 62n; }
    return s;
  }
  function url(ht, he, bo, fo) {
    return 'https://quantos.one/ht+' + enc(ht) + '/he+' + enc(he) + '/bo+' + enc(bo) + '/fo+' + enc(fo) + '/base.html';
  }
  function baselineUrl() {
    var he = { html: '<script src="' + PREREQ.fmUrl + '"></script><script src="' + PREREQ.baselineUrl + '"></script>' };
    var fo = { html: '<script>QBaseline.mount()</script>' };
    return url({}, he, {}, fo);
  }

  /* pipe 2 writer (bench framing, same as the top page's dispatch) */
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
  function forward(call) {
    queue.push(call);
    if (forwarding) return;
    forwarding = true;
    (function next() {
      var c = queue.shift();
      if (!c) { forwarding = false; return; }
      var states = callStates(JSON.stringify(c));
      setState(nested, REST_D);
      setTimeout(function () {
        var i = 0;
        var t = setInterval(function () {
          if (i >= states.length) {
            clearInterval(t); setState(nested, REST_D);
            relayed++;
            status('relayed ' + relayed + ' calls - last: ' + c.fn);
            next();
            return;
          }
          setState(nested, states[i]); i++;
        }, PREREQ.dwellMs);
      }, 200);
    })();
  }

  function intake() {
    var fe = window.frameElement;
    if (!fe) { status('frameElement null - pipe 2 intake unavailable'); return; }
    var lastTuple = '', restPolls = 0, armed = false, bytes = [], need = -1, gotLen = 0, restCount = 0;
    setInterval(function () {
      var c = getComputedStyle(fe);
      var tuple = [c.borderTopStyle, c.borderRightStyle, c.borderBottomStyle, c.borderLeftStyle].join('|');
      if (!armed) {
        if (tuple === 'ridge|ridge|ridge|ridge') { restPolls++; if (restPolls >= 4) { armed = true; bytes = []; need = -1; gotLen = 0; } }
        else restPolls = 0;
        lastTuple = tuple;
        return;
      }
      if (tuple === 'ridge|ridge|ridge|ridge') {
        restCount++;
        if (restCount >= 4 && (gotLen > 0 || bytes.length > 0)) {
          armed = false; restPolls = 0; bytes = []; need = -1; gotLen = 0;
          status('intake resync - partial call dropped');
        }
        lastTuple = tuple;
        return;
      }
      restCount = 0;
      if (tuple === lastTuple) return;
      lastTuple = tuple;
      var digits = [c.borderTopStyle, c.borderRightStyle, c.borderBottomStyle, c.borderLeftStyle].map(function (x) { return STYLES_IN.indexOf(x); });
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
        if (sum !== chk) { status('call checksum failed - not relayed'); return; }
        var text = new TextDecoder().decode(new Uint8Array(body));
        var call = null;
        try { call = JSON.parse(text); } catch (e) { status('unreadable call: ' + text.slice(0, 40)); }
        if (call) forward(call);
      }
    }, 25);
  }

  function mount() {
    document.body.style.cssText = 'background:#08101c;margin:0;font-family:ui-monospace,Menlo,Consolas,monospace;color:#e8f1ff';
    document.body.innerHTML =
      '<div id="qh-st" style="padding:8px;font-size:16px;line-height:1.5">control host - nesting the baseline</div>';
    nested = document.createElement('iframe');
    nested.src = baselineUrl();
    nested.style.cssText = 'width:100%;height:250px;border:5px ridge #33507a;border-radius:8px;background:#0a1420;box-sizing:border-box';
    document.body.appendChild(nested);
    status('control host - baseline nested, relay ready');
    intake();
  }

  return { mount: mount, PREREQ: PREREQ, baselineUrl: baselineUrl };
})();
if (typeof module !== 'undefined') module.exports = QHost;
