/* bench-baseline.js — the baseline frame. Lives INSIDE the control host
   frame (iframe within iframe, his topology 2026-12-27). Two duties:
   - sound the pilot (the comb's continuous wave) when a decoded call
     says so, and speak the top page's verdicts as tooth raises — the
     top page has no speaker, so every top-originated sound is made here;
   - keep the leftover log: whatever the top seeds down as leftover
     records (suspect tones, unmatched reports, guard events) is appended
     to this frame's own log in base62, for later analysis.
   It acts only on calls correctly decoded from pipe 2 (border-style
   states written by its host frame, bench framing: rest-armed, length,
   bytes, checksum). Unknown function: no action. */
'use strict';
var QBaseline = (function () {
  var STYLES_IN = ['solid', 'dotted', 'dashed', 'double', 'groove', 'ridge'];
  var ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  var pil = null, spk = null, leftCount = 0, leftChars = 0;

  function $(id) { return document.getElementById(id); }
  function status(s) { var e = $('qb-st'); if (e) e.textContent = 'baseline - ' + s; }
  function enc62(text) {
    var bytes = new TextEncoder().encode(text), n = 0n;
    bytes.forEach(function (b) { n = n * 256n + BigInt(b); });
    if (n === 0n) return '0';
    var s = '';
    while (n > 0n) { s = ALPHABET[Number(n % 62n)] + s; n /= 62n; }
    return s;
  }
  function addLeftover(rec) {
    var line = enc62(JSON.stringify(rec));
    leftCount++; leftChars += line.length;
    var e = $('qb-log');
    if (e) {
      var lines = e.value ? e.value.split('\n') : [];
      lines.push(line);
      if (lines.length > 400) lines = lines.slice(lines.length - 400);
      e.value = lines.join('\n');
      e.scrollTop = e.scrollHeight;
    }
    status('pilot ' + (pil && pil.sounding() ? 'sounding at ' + pil.freq() + ' Hz' : 'off') + ' - leftovers logged: ' + leftCount + ' (' + leftChars + ' chars)');
  }
  function onCall(call) {
    if (call.fn === 'pilot') {
      if (!pil) { status('pilot call - NOT ARMED, tap first'); return; }
      pil.start(call.f || 500);
      status('pilot sounding at ' + (call.f || 500) + ' Hz - leftovers logged: ' + leftCount);
    } else if (call.fn === 'verdict') {
      if (!spk) { status('verdict call - NOT ARMED, tap first'); return; }
      spk.send(call.channel, call.symbol);
      status('verdict spoken: channel ' + call.channel + ' ' + call.symbol);
    } else if (call.fn === 'leftover') {
      addLeftover(call.rec);
    } else if (call.fn === 'stop') {
      if (pil) pil.stop();
      status('pilot stopped - run over. leftovers logged: ' + leftCount + ' (' + leftChars + ' chars)');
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
    document.body.style.cssText = 'background:#0a1420;margin:0;font-family:ui-monospace,Menlo,Consolas,monospace;color:#e8f1ff';
    document.body.innerHTML =
      '<button id="qb-arm" style="width:100%;height:56px;font-size:18px;background:#11203a;color:#ffd166;border:1px solid #33507a;border-radius:8px">TAP TO ARM - baseline</button>' +
      '<div id="qb-st" style="padding:8px;font-size:16px;line-height:1.5">baseline - not armed</div>' +
      '<textarea id="qb-log" readonly style="width:100%;box-sizing:border-box;height:110px;padding:8px;border:1px solid #1d3050;border-radius:8px;background:#050b12;color:#9ad8ff;font-family:inherit;font-size:16px;line-height:1.5" placeholder="leftover log (base62)"></textarea>';
    $('qb-arm').onclick = function () {
      pil = QSound.pilot(); pil.arm();
      spk = QSound.speaker(); spk.arm();
      $('qb-arm').textContent = 'ARMED - baseline';
      $('qb-arm').style.background = '#1d4030';
      status('armed - pilot ready, waiting for calls');
    };
    intake();
  }

  return { mount: mount };
})();
if (typeof module !== 'undefined') module.exports = QBaseline;
