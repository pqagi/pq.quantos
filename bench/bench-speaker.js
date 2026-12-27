/* bench-speaker.js — the child speaker frame.
   One generic file, nested inside every working frame (his rule
   2026-12-27: no frame speaks for itself; every voice lives one level
   down, in a child the parent drives through pipe 2 — the same
   relationship the baseline has to the top page). The parent worker
   runs the engine and keeps the verdict listener; this frame's only
   job is clean tone scheduling on an unloaded document — the v19
   fragmented LONGs were timed by frames busy running Wasm.
   Calls (pipe 2, bench framing, checksum-verified):
     {fn:'say', s:'SHORT'|'LONG'}  -> raise this stream's tooth once
     {fn:'sayData', text:'...'}    -> encode the line in data mode here
                                       (this frame holds sound-fm too)
                                       and play the tones at 750 ms. */
'use strict';
var QSpeaker = (function () {
  var STYLES_IN = ['solid', 'dotted', 'dashed', 'double', 'groove', 'ridge'];
  var spk = null, CHANNEL = 0, KIND = '';

  function $(id) { return document.getElementById(id); }
  function status(s) { var e = $('qs-st'); if (e) e.textContent = 'speaker ' + KIND + ' - ' + s; }

  function onCall(call) {
    if (!spk) { status('call heard but NOT ARMED - tap first'); return; }
    if (call.fn === 'say') {
      spk.send(CHANNEL, call.s);
      status('said ' + call.s + ' on ' + QSound.freqOf(CHANNEL) + ' Hz');
    } else if (call.fn === 'sayData') {
      var tones = QSound.encodeData(call.text, CHANNEL);
      tones.forEach(function (t, i) { setTimeout(function () { spk.toneRaw(t.f, t.d); }, i * 750); });
      status('speaking a verbose line: ' + tones.length + ' tones, ~' + Math.round(tones.length * 0.75) + ' s');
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

  function mount(kind) {
    KIND = kind;
    QSound.CHANNELS.forEach(function (c) { if (c.kind === kind) CHANNEL = c.n; });
    document.body.style.cssText = 'background:#0a1420;margin:0;font-family:ui-monospace,Menlo,Consolas,monospace;color:#e8f1ff';
    document.body.innerHTML =
      '<button id="qs-arm" style="width:100%;height:52px;font-size:17px;background:#11203a;color:#ffd166;border:1px solid #33507a;border-radius:8px">TAP TO ARM - speaker ' + kind + '</button>' +
      '<div id="qs-st" style="padding:8px;font-size:16px;line-height:1.5">speaker ' + kind + ' - not armed, channel ' + QSound.freqOf(CHANNEL) + ' Hz</div>';
    $('qs-arm').onclick = function () {
      spk = QSound.speaker(); spk.arm();
      $('qs-arm').textContent = 'ARMED - speaker ' + kind;
      $('qs-arm').style.background = '#1d4030';
      status('armed - voice ready, waiting for the parent\'s calls');
    };
    intake();
  }

  return { mount: mount };
})();
if (typeof module !== 'undefined') module.exports = QSpeaker;
