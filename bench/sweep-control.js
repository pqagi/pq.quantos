/* sweep-control.js — comb sweep control frame.
   Loaded second in the iframe URL's HE. Owns the pilot wave and the tooth
   raiser, nothing else: no engine, no fetching. Functions run only when a
   call arrives correctly decoded from pipe 2 (border-style states on this
   frame's element, same framing as the bench workers: rest-armed, length,
   bytes, 2-byte checksum) — pilot {f}, raise {q, ms}, stop {}.
   The pilot is a sawtooth at f (natural 1/n harmonic curve). A raise is a
   sine at q, fixed gain, audio-clock stop. */
'use strict';
var QControl = (function () {
  var STYLES_IN = ['solid', 'dotted', 'dashed', 'double', 'groove', 'ridge'];
  var PILOT_GAIN = 0.15, RAISE_GAIN = 0.22;
  var ctx = null, pilotOsc = null, pilotGain = null, raiseOsc = null, raiseGain = null;

  function $(id) { return document.getElementById(id); }
  function status(s) { var el = $('sw-st'); if (el) el.textContent = 'control - ' + s; }

  function stopRaise() {
    if (raiseOsc) { try { raiseOsc.stop(); } catch (e) {} raiseOsc = null; }
  }
  function pilot(f) {
    if (!ctx) { status('pilot call at ' + f + ' Hz - NOT ARMED, tap first'); return; }
    if (pilotOsc) { pilotOsc.frequency.setValueAtTime(f, ctx.currentTime); status('pilot retuned to ' + f + ' Hz'); return; }
    pilotOsc = ctx.createOscillator(); pilotOsc.type = 'sawtooth'; pilotOsc.frequency.value = f;
    pilotGain = ctx.createGain(); pilotGain.gain.value = PILOT_GAIN;
    pilotOsc.connect(pilotGain); pilotGain.connect(ctx.destination);
    pilotOsc.start();
    status('pilot sounding at ' + f + ' Hz');
  }
  function raise(q, ms) {
    if (!ctx) { status('raise call at ' + q + ' Hz - NOT ARMED, tap first'); return; }
    stopRaise();
    raiseOsc = ctx.createOscillator(); raiseOsc.type = 'sine'; raiseOsc.frequency.value = q;
    raiseGain = ctx.createGain(); raiseGain.gain.value = RAISE_GAIN;
    raiseOsc.connect(raiseGain); raiseGain.connect(ctx.destination);
    raiseOsc.start();
    raiseOsc.stop(ctx.currentTime + ms / 1000);
    status('raising tooth ' + q + ' Hz for ' + ms + ' ms');
  }
  function stopAll() {
    stopRaise();
    if (pilotOsc) { try { pilotOsc.stop(); } catch (e) {} pilotOsc = null; }
    status('stopped - silent');
  }
  function onCall(call) {
    if (call.fn === 'pilot') pilot(call.f);
    else if (call.fn === 'raise') raise(call.q, call.ms);
    else if (call.fn === 'stop') stopAll();
    else status('no such function: ' + call.fn + ' - no action taken');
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
    document.body.innerHTML =
      '<button id="sw-arm" style="width:100%;height:64px;font-size:18px;background:#11203a;color:#ffd166;border:1px solid #33507a;border-radius:8px">TAP TO ARM - control</button>' +
      '<div id="sw-st" style="padding:10px;font-size:16px;line-height:1.5">control - not armed</div>';
    $('sw-arm').onclick = function () {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      $('sw-arm').textContent = 'ARMED - control';
      $('sw-arm').style.background = '#1d4030';
      status('armed - pilot ready, waiting for calls');
    };
    intake();
  }

  return { mount: mount };
})();
if (typeof module !== 'undefined') module.exports = QControl;
