/* sweep-load.js — comb sweep load frame.
   One job: put the device under honest CPU/scheduler pressure on a decoded
   call, so the sweep's second pass measures margins with the jitter the
   real run lives in. Intake is the same pipe-2 framing as the control
   frame (rest-armed, length, bytes, checksum). Functions: chew {on}. */
'use strict';
var QLoad = (function () {
  var STYLES_IN = ['solid', 'dotted', 'dashed', 'double', 'groove', 'ridge'];
  var chewing = false, rounds = 0, buf = new Float64Array(1 << 16);

  function $(id) { return document.getElementById(id); }
  function status(s) { var el = $('sw-st'); if (el) el.textContent = 'load - ' + s; }

  function chewLoop() {
    if (!chewing) return;
    var t0 = performance.now();
    while (performance.now() - t0 < 12) {
      for (var i = 0; i < buf.length; i++) buf[i] = Math.sin(buf[i] + i) * Math.sqrt(i + 1);
      rounds++;
    }
    status('chewing - ' + rounds + ' rounds');
    requestAnimationFrame(chewLoop);
  }
  function onCall(call) {
    if (call.fn === 'chew') {
      chewing = !!call.on;
      if (chewing) { rounds = 0; chewLoop(); }
      else status('idle - ' + rounds + ' rounds done');
    } else status('no such function: ' + call.fn + ' - no action taken');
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
        if (sum !== chk) { status('call checksum failed - silent'); return; }
        var text = new TextDecoder().decode(new Uint8Array(body));
        var call = null;
        try { call = JSON.parse(text); } catch (e) { status('unreadable call: ' + text.slice(0, 40)); }
        if (call) onCall(call);
      }
    }, 25);
  }

  function mount() {
    document.body.style.cssText = 'background:#08101c;margin:0;font-family:ui-monospace,Menlo,Consolas,monospace;color:#e8f1ff';
    document.body.innerHTML = '<div id="sw-st" style="padding:10px;font-size:16px;line-height:1.5">load - idle, waiting for calls</div>';
    intake();
  }

  return { mount: mount };
})();
if (typeof module !== 'undefined') module.exports = QLoad;
