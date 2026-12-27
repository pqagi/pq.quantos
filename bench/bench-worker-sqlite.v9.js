/* bench-worker-sqlite.v9.js - bench stream engine, kind sqlite.
   v9 (from v8): the engine is a pure compute leaf (nesting derived
   2026-12-27: L0 top control, L1 host contain+relay, L2 engine
   compute, L3 speaker emit). This frame holds NO speaker and NO
   listener: the host nests it beside a persistent speaker frame.
   Reports go UP by framed border writes on this frame's own element
   (the host polls them); verdicts come DOWN the task intake as
   {fn:'verdict', symbol}. No tap is needed here - nothing in this
   frame makes or hears sound, so it loads its engine on mount and
   reports {fn:'ready'} up. If the top orders a respawn, the host
   regenerates this frame only; the speaker survives.
   v8: child speaker. v7: comb set - sound-fm physics.
   Intake: tasks arrive via pipe 2 border-style states (checksum-
   verified); an unknown function name means no action at all.
   Engine: see loadEngine below. */
'use strict';
var QWorker = (function () {
  var sqlite = 'sqlite';
  var CHANNEL = 1;
  var lst = null, engine = null, engineState = 'not loaded';
  var AUTH = '';
  try { AUTH = decodeURIComponent((window.location.hash || '').replace(/^#/, '')); } catch (e) { AUTH = ''; }
  /* v9 up-writer kit: this frame holds no speaker and no listener. It
     reports UP by writing framed border-style tuples onto its OWN frame
     element; the host frame polls them (the mirror of the down pipe).
     Calls up: {fn:'report', s} / {fn:'sayData', text} / {fn:'ready'}.
     Verdicts arrive DOWN the same intake as tasks, as {fn:'verdict'}.
     The carrier is half-duplex: the writer waits for ridge x4 rest
     before starting, and the intake mutes while this frame writes. */
  var UP_STYLES = ['solid', 'dotted', 'dashed', 'double', 'groove', 'ridge'];
  var UP_SEP = [5, 5, 5, 0], UP_REST = [5, 5, 5, 5];
  function upDigits(v) { return [Math.floor(v / 216) % 6, Math.floor(v / 36) % 6, Math.floor(v / 6) % 6, v % 6]; }
  function upSame(a, b) { return a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]; }
  function upStates(text) {
    var bytes = new TextEncoder().encode(text), sum = 0;
    bytes.forEach(function (b) { sum = (sum + b) % 65536; });
    var framed = [];
    bytes.forEach(function (b) { framed.push(b); });
    framed.push(Math.floor(sum / 256), sum % 256);
    var raw = [Math.floor(framed.length / 256), framed.length % 256];
    framed.forEach(function (b) { raw.push(b); });
    var out = [], prev = null;
    raw.forEach(function (v) { var d = upDigits(v); if (upSame(d, prev)) out.push(UP_SEP); out.push(d); prev = d; });
    return out;
  }
  var upWriting = false, upBusy = false, upQueue = [];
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
        var states = upStates(JSON.stringify(item.obj)), tries = 0, restStreak = 0;
        upWriting = true;
        (function waitRest() {
          var c = getComputedStyle(fe);
          var rest = c.borderTopStyle === 'ridge' && c.borderRightStyle === 'ridge' && c.borderBottomStyle === 'ridge' && c.borderLeftStyle === 'ridge';
          if (rest) { restStreak++; } else { restStreak = 0; }
          if (restStreak >= 6 || tries > 240) {
            fe.style.borderTopStyle = 'ridge'; fe.style.borderRightStyle = 'ridge'; fe.style.borderBottomStyle = 'ridge'; fe.style.borderLeftStyle = 'ridge';
            setTimeout(function () {
              var i = 0;
              var t = setInterval(function () {
                if (i >= states.length) {
                  clearInterval(t);
                  fe.style.borderTopStyle = 'ridge'; fe.style.borderRightStyle = 'ridge'; fe.style.borderBottomStyle = 'ridge'; fe.style.borderLeftStyle = 'ridge';
                  upWriting = false;
                  item.resolve(); next(); return;
                }
                var d = states[i]; i++;
                fe.style.borderTopStyle = UP_STYLES[d[0]]; fe.style.borderRightStyle = UP_STYLES[d[1]]; fe.style.borderBottomStyle = UP_STYLES[d[2]]; fe.style.borderLeftStyle = UP_STYLES[d[3]];
              }, 40);
            }, 150);
          } else { tries++; setTimeout(waitRest, 25); }
        })();
      })();
    });
  }

  function $(id) { return document.getElementById(id); }
  function status(s) { var el = $('qw-st'); if (el) el.textContent = 'stream ' + sqlite + ' - ' + s; }

  function loadEngine() {
    return import('https://cdn.jsdelivr.net/npm/@sqlite.org/sqlite-wasm@3.55.0-build1/+esm')
      .then(function (m) { return m.default(); })
      .then(function (sqlite3) { engine = sqlite3; engineState = 'SQLite ' + sqlite3.version.libVersion; return engine; })
      .catch(function (e) { engineState = 'load failed: ' + e.message; throw e; });
  }
  async function parseBytes(bytes, task) {
    if (!engine) await loadEngine();
    var db = new engine.oo1.DB(':memory:', 'c');
    /* deserialize the fetched file bytes into the in-memory database */
    var p = engine.capi.sqlite3_deserialize(db.pointer, 'main', bytes, bytes.length, bytes.length, 1);
    if (p !== 0) throw new Error('sqlite deserialize rc=' + p);
    var tables = [];
    db.exec({ sql: "select name from sqlite_master where type='table'", resultRows: tables, rowMode: 'object' });
    var out = [];
    tables.forEach(function (t) { var c = []; db.exec({ sql: 'select count(*) as n from "' + t.name + '"', resultRows: c, rowMode: 'object' }); out.push({ name: t.name, rows: c[0].n }); });
    db.close();
    return { tables: out, summary: out.map(function (t) { return t.name + ' ' + t.rows; }).join(', ') };
  }

  async function parseDocuments(bytes, task) {
    var text = new TextDecoder().decode(bytes);
    var docs = [];
    try { var j = JSON.parse(text); docs = Array.isArray(j) ? j : [j]; }
    catch (e) { text.split('\n').forEach(function (line) { line = line.trim(); if (line) { try { docs.push(JSON.parse(line)); } catch (x) {} } }); }
    var keys = {};
    docs.forEach(function (d) { if (d && typeof d === 'object') Object.keys(d).forEach(function (k) { keys[k] = 1; }); });
    return { documents: docs.length, fields: Object.keys(keys).length, summary: docs.length + ' documents, ' + Object.keys(keys).length + ' fields' };
  }

  async function runTask(task) {
    status('task: ' + (task.label || task.task || 'work'));
    try {
      var hdrs = (AUTH && task.url && task.url.indexOf('https://api.github.com/') === 0) ? { headers: { Authorization: 'Bearer ' + AUTH } } : undefined;
      if (task.task === 'list') {
        var r = await fetch(task.url, hdrs);
        var arr = await r.json();
        var items = arr.map(function (it) { return { type: it.type, name: it.name, size: it.size, url: it.url, dl: it.download_url }; });
        report('SHORT');
        return { items: items, bytes: 0 };
      }
      if (task.task === 'fetch' || task.task === 'parse') {
        var resp = await fetch(task.url, hdrs);
        var buf = await resp.arrayBuffer();
        var sum = { bytes: buf.byteLength };
        if (task.task === 'parse') sum.parse = task.kind === 'documents' ? await parseDocuments(new Uint8Array(buf), task) : await parseBytes(new Uint8Array(buf), task);
        if (task.verbose) {
          var line = (task.kind || sqlite) + ': ' + (sum.parse ? sum.parse.summary : sum.bytes + ' B');
          await sayVerbose(line.slice(0, 120));
        } else {
          report('LONG');
        }
        return sum;
      }
      status('no such function: ' + task.task + ' - no action taken');
      return { bytes: 0 };
    } catch (e) {
      status('failed: ' + e.message);
      report('LONG');
      return { error: String(e) };
    }
  }


  /* pipe 1 up (v3): a verbose line is a transaction. The top answers on
     this stream's own channel: SHORT = received (ACK), LONG = resend
     (NAK). Nothing else the listener hears is addressed to this frame -
     echoes and siblings are ignored - and a task that arrives while one
     is running is held, never interleaved. With verbose set, the line's
     preamble LONG LONG is itself the fetch/parse report. */
  var verdictWait = null;
  /* a verbose line is a transaction: the host drives the speaker, the
     top reads the line at the mic and answers DOWN pipe 2 with
     {fn:'verdict', symbol} (SHORT = ACK, LONG = NAK, resend up to 3). */
  function sayVerbose(line) {
    var tones = QSound.encodeData(line, CHANNEL);
    var tries = 0;
    function attempt() {
      tries++;
      var speakMs = tones.length * 750 + 400;
      return upCall({ fn: 'sayData', text: line }).then(function () {
        return new Promise(function (resolve) {
          var to = setTimeout(function () { verdictWait = null; resolve('timeout'); }, speakMs + 14000);
          verdictWait = { resolve: function (v) { clearTimeout(to); verdictWait = null; resolve(v); } };
        });
      }).then(function (v) {
        if (v === 'ack') { status('verbose line acknowledged by the top'); return true; }
        if (v === 'nak' && tries < 3) { status('top could not read the line - resending'); return attempt(); }
        status(v === 'nak' ? 'verbose line unreadable after 3 attempts' : 'no verdict heard - proceeding');
        return false;
      });
    }
    return attempt();
  }
  var taskBusy = false, heldTask = null, runningId = null, lastId = null, lastOutcome = null;
  function report(sym) { lastOutcome = sym; upCall({ fn: 'report', s: sym }); }
  function runQueued(task) {
    if (task.id != null && task.id === runningId) { status('duplicate send of the running task - ignored'); return; }
    if (task.id != null && task.id === lastId && !task.verbose) {
      status('task already done - report resent');
      if (lastOutcome) report(lastOutcome);
      return;
    }
    if (taskBusy) { heldTask = task; status('task held - stream busy'); return; }
    taskBusy = true; runningId = task.id != null ? task.id : null;
    runTask(task).then(function () {
      lastId = runningId; runningId = null; taskBusy = false;
      if (heldTask) { var t = heldTask; heldTask = null; runQueued(t); }
    });
  }

  /* pipe 2 intake (v3): read border-style states on frameElement - rest
     (ridge x4) held arms the frame, then LENGTH hi, LENGTH lo, then the
     prompt bytes; separator and rest tuples are skipped. Proved on
     device 2026-12-27 (pipe-test v2/v3). */
  var STYLES_IN = ['solid', 'dotted', 'dashed', 'double', 'groove', 'ridge'];
  function intake() {
    var fe = window.frameElement;
    if (!fe) { status('frameElement null - pipe 2 intake unavailable'); return; }
    var lastTuple = '', restPolls = 0, armed = false, bytes = [], need = -1, gotLen = 0, restCount = 0;
    setInterval(function () {
      if (upWriting) { armed = false; restPolls = 0; bytes = []; need = -1; gotLen = 0; return; }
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
          status('intake resync - partial prompt dropped');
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
        if (sum !== chk) { status('prompt checksum failed - silent, the top will resend'); return; }
        var text = new TextDecoder().decode(new Uint8Array(body));
        var task = null;
        try { task = JSON.parse(text); } catch (e) { status('unreadable task: ' + text.slice(0, 40)); }
        if (task) {
          if (task.fn === 'verdict') { if (verdictWait) verdictWait.resolve(task.symbol === 'SHORT' ? 'ack' : 'nak'); }
          else if (task.fn === 'task' && task.task) runQueued(task.task);
          else if (task.task) runQueued(task);
        }
      }
    }, 25);
  }

  function mount(kind) {
    document.body.innerHTML =
      '<div id="qw-st" style="padding:10px;font-size:16px;line-height:1.5">stream ' + sqlite + ' loading - channel ' + QSound.freqOf(CHANNEL) + ' Hz</div>';
    document.body.style.cssText = 'background:#08101c;color:#e8f1ff;font-family:ui-monospace,Menlo,Consolas,monospace;margin:0';
    intake();
    loadEngine().then(function () { status('engine ready - ' + engineState); upCall({ fn: 'ready' }); })
      .catch(function () { status('engine failed - ' + engineState); upCall({ fn: 'ready' }); });
  }
  return { mount: mount, runTask: runTask, kind: sqlite };
})();
if (typeof module !== 'undefined') module.exports = QWorker;
