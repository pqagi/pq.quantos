/* bench-main.v10.js - canonical top-page file for the bench runner, v22.
   v10 (from bench-main.v9.js), the change of approach:
   - Pipe 1 is the DIFFERENTIAL comb (sound-fm.v4.js): a symbol is a
     tooth minus its guard neighbour at the same instant. Nothing is
     vetoed - the guard value rides in the log line as annotation.
     Data-mode assembly runs before symbol handling. The mic is raw.
   - Nesting: L0 top control / L1 stream host (contain + relay) / L2
     engine (compute) / L3 speaker (emit). The frames below are stream
     HOSTS (bench-worker-host.js); each nests a respawnable engine
     beside a persistent speaker. Verdicts travel DOWN the hosts'
     borders - the baseline no longer speaks them.
   - Silence = respawn via top controls (his rule 2026-12-27): a
     stream that stays silent does NOT get a resend. Its route closes
     as an avoid (seeded to the control log), the top orders the host
     to regenerate the engine, and the held task is re-issued when the
     fresh engine's ready call arrives up the host's borders. Two
     respawns per stream, then the stream is declared dead and the
     walk continues without it.
   - Reports also leave by the network relay: each host fires a label
     beacon per report (adapter log = the evidence trail).
   Carried from v9/v8: top has NO speaker (platform law); pilot,
   leftover log and stop live in the baseline inside the control host;
   cap follows the token (60 / 5000); tasks go down pipe 2 with the
   prompt checksum; only the top page sets tasks, sources, Wasm APIs
   and prompts. */
'use strict';
var QMain = (function () {
  var PREREQ = {
    fmUrl: 'https://pqagi.github.io/pq.quantos/bench/sound-fm.v4.js',
    mainUrl: 'https://pqagi.github.io/pq.quantos/bench/bench-main.v10.js',
    cssUrl: 'https://pqagi.github.io/pq.ontograph/style.css',
    indexUrl: 'https://api.github.com/repos/ucbepic/DataAgentBench/contents/',
    rawBase: 'https://raw.githubusercontent.com/ucbepic/DataAgentBench/main/',
    kinds: ['sqlite', 'duckdb', 'postgres'],
    workerHostUrl: 'https://pqagi.github.io/pq.quantos/bench/bench-worker-host.js',
    hostUrl: 'https://pqagi.github.io/pq.quantos/bench/bench-control-host.v2.js',
    channel: { sqlite: 1, duckdb: 2, postgres: 3 },
    reqCap: 60,
    reportTimeoutMs: 25000
  };
  var ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  function enc(obj) {
    var bytes = new TextEncoder().encode(JSON.stringify(obj));
    var n = 0n;
    bytes.forEach(function (b) { n = n * 256n + BigInt(b); });
    if (n === 0n) return '0';
    var s = '';
    while (n > 0n) { s = ALPHABET[Number(n % 62n)] + s; n /= 62n; }
    return s;
  }
  function url(ht, he, bo, fo) {
    return 'https://quantos.one/ht+' + enc(ht) + '/he+' + enc(he) + '/bo+' + enc(bo) + '/fo+' + enc(fo) + '/base.html';
  }
  function topSegments() {
    return {
      ht: {},
      he: { html: '<script src="' + PREREQ.fmUrl + '"></script><script src="' + PREREQ.mainUrl + '"></script>' },
      bo: { html: '<link rel="stylesheet" href="' + PREREQ.cssUrl + '">' },
      fo: { html: '<script>QMain.mount()</script>' }
    };
  }
  function topUrl() { var s = topSegments(); return url(s.ht, s.he, s.bo, s.fo); }
  function childUrl(kind) {
    var he = { html: '<script src="' + PREREQ.fmUrl + '"></script><script src="' + PREREQ.workerHostUrl + '"></script>' };
    var fo = { html: '<script>QWorkerHost.mount("' + kind + '")</script>' };
    return url({}, he, {}, fo) + (TOKEN ? '#' + encodeURIComponent(TOKEN) : '');
  }
  function hostUrl() {
    var he = { html: '<script src="' + PREREQ.fmUrl + '"></script><script src="' + PREREQ.hostUrl + '"></script>' };
    var fo = { html: '<script>QHost.mount()</script>' };
    return url({}, he, {}, fo);
  }
  function capNow() { return TOKEN ? 5000 : PREREQ.reqCap; }
  function streamOf(kind) { return kind === 'documents' ? 'sqlite' : kind; }

  /* ---------------- top page assembly ---------------- */
  var S = null;
  function el(id) { return document.getElementById(id); }
  var TOKEN = '';
  function apiFetch(u) { var h = {}; if (TOKEN) h.Authorization = 'Bearer ' + TOKEN; return fetch(u, { headers: h }); }
  function stage(s) { if (S && el('qm-stage')) el('qm-stage').textContent = 'stage: ' + s + ' | queue ' + S.queue.length + ' | done ' + S.done + ' | requests ' + S.reqs + ' / ' + capNow(); if (S) S.stageText = s; }
  function log(s) {
    var e = el('qm-log'); if (!e) return;
    e.value += '\n' + s;
    var lines = e.value.split('\n');
    if (lines.length > 200) e.value = lines.slice(lines.length - 200).join('\n');
    e.scrollTop = e.scrollHeight;
  }
  /* the screen must not sleep mid-run: a dark screen stalls the walk,
     and a hand waking it is touch noise in the acoustic channel */
  var wakeLock = null;
  function keepAwake() {
    if (wakeLock) return;
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) { log('wake lock unavailable in this browser - the screen may sleep during the run'); return; }
    navigator.wakeLock.request('screen').then(function (wl) {
      wakeLock = wl;
      log('screen wake lock held - display stays on, hands off');
      wl.addEventListener('release', function () { wakeLock = null; });
    }).catch(function (e) { log('wake lock refused: ' + e.message); });
  }

  function buildFrames() {
    var pool = el('qm-pool'); pool.innerHTML = '';
    S.frames = {};
    PREREQ.kinds.forEach(function (kind) {
      var f = document.createElement('iframe');
      f.id = 'qm-frame-' + kind;
      f.src = childUrl(kind);
      f.style.cssText = 'width:100%;height:470px;border:5px ridge #33507a;border-radius:8px;background:#08101c;transition:none;contain:layout style';
      pool.appendChild(f);
      S.frames[kind] = f; S.busy[kind] = null;
    });
    var hf = document.createElement('iframe');
    hf.id = 'qm-frame-host';
    hf.src = hostUrl();
    hf.style.cssText = 'width:100%;height:300px;border:5px ridge #33507a;border-radius:8px;background:#08101c;transition:none;contain:layout style';
    var hostBox = el('qm-host'); if (hostBox) { hostBox.innerHTML = ''; hostBox.appendChild(hf); }
    S.frames.host = hf;
    S.framesToken = TOKEN;
  }
  function mount() {
    document.body.style.cssText = 'background:#050b12;margin:0;padding:8px;font-family:ui-monospace,Menlo,Consolas,monospace;color:#e8f1ff';
    document.body.innerHTML =
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
      '<button id="qm-mic" style="flex:1;padding:16px;font-size:18px;background:#11203a;color:#bcd3f5;border:1px solid #33507a;border-radius:8px">Mic on - listen (pipe 1 up)</button>' +
      '<button id="qm-run" style="flex:1;padding:16px;font-size:18px;background:#11203a;color:#bcd3f5;border:1px solid #33507a;border-radius:8px">Run full simulation</button></div>' +
      '<input id="qm-token" type="password" autocomplete="off" placeholder="GitHub token - paste here, rides to the frames in their URLs" style="width:100%;box-sizing:border-box;margin-top:8px;padding:12px;font-size:16px;background:#08101c;color:#e8f1ff;border:1px solid #1d3050;border-radius:8px">' +
      '<div id="qm-stage" style="margin:8px 0;padding:10px;border:1px solid #6cc4ff;border-radius:8px;background:#08101c;color:#9ad8ff;font-size:17px;font-weight:600">stage: not started</div>' +
      '<div id="qm-pool" style="display:grid;grid-template-columns:1fr 1fr;gap:6px"></div>' +
      '<div id="qm-host" style="margin-top:6px"></div>' +
      '<textarea id="qm-log" readonly style="width:100%;box-sizing:border-box;margin-top:8px;padding:10px;height:38vh;overflow-y:auto;overscroll-behavior:contain;resize:none;border:1px solid #1d3050;border-radius:8px;background:#08101c;color:#e8f1ff;font-family:inherit;font-size:16px;line-height:1.65">bench top page loading</textarea>' +
      '<button id="qm-copy" style="width:100%;margin-top:6px;padding:14px;font-size:17px;background:#11203a;color:#bcd3f5;border:1px solid #33507a;border-radius:8px">Copy log</button>';
    S = { queue: [], busy: {}, done: 0, reqs: 0, queued: 0, running: false, dataMode: null, frames: {}, taskSeq: 0, framesToken: null, lst: null, leftQ: [], leftDropped: 0, respawning: {}, respawnTimer: {} };
    buildFrames();
    el('qm-mic').onclick = listen;
    el('qm-run').onclick = run;
    el('qm-copy').onclick = function () {
      var e = el('qm-log'), b = el('qm-copy');
      function done() { b.textContent = 'Log copied'; setTimeout(function () { b.textContent = 'Copy log'; }, 2000); }
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(e.value).then(done).catch(function () { e.select(); document.execCommand('copy'); done(); });
      } else { e.select(); document.execCommand('copy'); done(); }
    };
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && S && S.running && !wakeLock) keepAwake();
    });
    log('top page loaded - three streams + control host requested via generated QuantOS URLs');
    stage('arm the speaker inside each stream frame and the baseline (inside the control host), then mic on, then run - engines load themselves');
  }

  function listen() {
    keepAwake();
    var tb = el('qm-token'); if (tb) TOKEN = (tb.value || '').trim();
    if (S && TOKEN !== S.framesToken) { buildFrames(); log('frames regenerated' + (TOKEN ? ' with the token in their URLs' : '') + ' - arm each frame'); }
    var lst = QSound.listener(onHeard);
    S.lst = lst;
    lst.start().then(function () { el('qm-mic').textContent = 'Mic live - listening'; log('mic live on top page - the interpreter reads DIFFERENTIAL pairs (tooth minus guard), mic raw'); });
    PREREQ.kinds.forEach(function (kind) {
      if (S.frames[kind]) readFrom(S.frames[kind], function (call) { onHostUp(kind, call); });
    });
    var lockLogged = false;
    setInterval(function () {
      if (!lockLogged && lst.curveReady()) { lockLogged = true; log('comb curve learned - pilot lock ' + lst.lockDb() + ' dB'); }
    }, 500);
    setInterval(function () {
      if (S && S.leftQ.length && S.frames.host) {
        var batch = S.leftQ.splice(0, 4);
        var rec = { evs: batch, dropped: S.leftDropped };
        S.leftDropped = 0;
        writeCall(S.frames.host, { fn: 'leftover', rec: rec });
      }
    }, 3000);
    setInterval(function () {
      if (S && S.dataMode && performance.now() - S.dataMode.lastAt > 1500) {
        var dm = S.dataMode; S.dataMode = null;
        var res = QSound.decodeData(dm.tones);
        if (res && res.ok) { log('verbose from stream ' + res.from + ': ' + res.text); sendVerdict(dm.channel, 'SHORT'); }
        else { log('verbose line failed checksum - NAK sent, stream ' + dm.channel + ' will resend'); sendVerdict(dm.channel, 'LONG'); }
      }
    }, 250);
  }
  function onHostUp(kind, call) {
    if (!call || call.fn !== 'ready') return;
    if (S.respawning[kind]) {
      var task = S.busy[kind];
      S.respawning[kind] = false;
      if (S.respawnTimer[kind]) { clearTimeout(S.respawnTimer[kind]); S.respawnTimer[kind] = null; }
      if (task) {
        task.respawns = (task.respawns || 0) + 1;
        log('stream ' + kind + ': fresh engine ready after respawn - re-issuing the held task (the closed route stays an avoid)');
        dispatch(kind, task, true);
      }
    } else {
      log('stream ' + kind + ': engine ready inside its host');
    }
  }
  /* pipe 2 reader on a frame element (the hosts write their up-calls
     onto their own elements; the top polls them). The top's own writes
     to the same element decode too and are ignored - only fn:'ready'
     is acted on. */
  var STYLES_IN = ['solid', 'dotted', 'dashed', 'double', 'groove', 'ridge'];
  function readFrom(el, onCall) {
    var lastTuple = '', restPolls = 0, armed = false, bytes = [], need = -1, gotLen = 0, restCount = 0;
    setInterval(function () {
      var c = getComputedStyle(el);
      var tuple = [c.borderTopStyle, c.borderRightStyle, c.borderBottomStyle, c.borderLeftStyle].join('|');
      if (!armed) {
        if (tuple === 'ridge|ridge|ridge|ridge') { restPolls++; if (restPolls >= 4) { armed = true; bytes = []; need = -1; gotLen = 0; } }
        else restPolls = 0;
        lastTuple = tuple;
        return;
      }
      if (tuple === 'ridge|ridge|ridge|ridge') {
        restCount++;
        if (restCount >= 4 && (gotLen > 0 || bytes.length > 0)) { armed = false; restPolls = 0; bytes = []; need = -1; gotLen = 0; }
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
        if (sum !== chk) return;
        var text = new TextDecoder().decode(new Uint8Array(body));
        var call = null;
        try { call = JSON.parse(text); } catch (e) { /* unreadable: no action */ }
        if (call) onCall(call);
      }
    }, 25);
  }
  function restSustained(frame, done) {
    var streak = 0, tries = 0;
    (function poll() {
      var c = getComputedStyle(frame);
      var rest = c.borderTopStyle === 'ridge' && c.borderRightStyle === 'ridge' && c.borderBottomStyle === 'ridge' && c.borderLeftStyle === 'ridge';
      streak = rest ? streak + 1 : 0;
      if (streak >= 6 || tries > 240) { done(); return; }
      tries++; setTimeout(poll, 25);
    })();
  }
  function writeCall(frame, obj) {
    return new Promise(function (resolve) {
      if (!frame) { resolve(); return; }
      var states = taskStates(JSON.stringify(obj));
      var i = -1;
      restSustained(frame, function () {
      setStyles(frame, REST_D);
      setTimeout(function () {
        var t = setInterval(function () {
          i++;
          if (i >= states.length) { clearInterval(t); setStyles(frame, REST_D); resolve(); return; }
          setStyles(frame, states[i]);
        }, DWELL);
      }, 150);
      });
    });
  }
  function seedLeftover(rec) {
    if (!S) return;
    if (S.leftQ.length >= 200) { S.leftDropped++; return; }
    S.leftQ.push(rec);
  }
  function sendVerdict(channel, symbol) {
    var kind = null;
    QSound.CHANNELS.forEach(function (c) { if (c.n === channel) kind = c.kind; });
    kind = streamOf(kind || 'sqlite');
    writeCall(S.frames[kind], { fn: 'verdict', symbol: symbol });
    log('verdict sent down the ' + kind + ' host borders: ' + symbol + ' (ACK = SHORT, NAK = LONG)');
  }
  function onHeard(ev) {
    if (ev.symbol === 'CHORD') {
      log('heard: CHORD-shaped overlap - seeded to the control log as a leftover');
      seedLeftover({ w: 'c', c: ev.channel, s: 'L', d: Math.round(ev.dur * 100) / 100, g: ev.guard || 0 });
      return;
    }
    var kind = ev.kind === 'documents' ? 'documents' : ev.kind;
    /* data mode assembly: LONG LONG opens, SHORT SHORT closes */
    if (S.dataMode && ev.channel !== S.dataMode.channel && ev.symbol !== 'CHORD') { /* other channels keep walking */ }
    if (!S.dataMode && ev.symbol === 'LONG' && S.lastLong && S.lastLong.channel === ev.channel && performance.now() - S.lastLong.t < 2500) {
      S.dataMode = { channel: ev.channel, tones: [{ f: ev.freq, d: 0.9 }, { f: ev.freq, d: 0.9 }], lastAt: performance.now() };
      log('data mode open - stream ' + ev.channel + ' sending a verbose line (the preamble is its report)');
      freeStream(kind, 'LONG');
      return;
    }
    if (S.dataMode) {
      /* digits ride the whole alphabet: collect every channel's tones,
         free nothing until the session closes. A same-channel SHORT pair
         occurs naturally among digits, so the terminator is never read
         off the tone stream - the session decodes when the sender has
         been quiet for 1.5 s (see the checker in listen()). */
      S.dataMode.tones.push({ f: ev.freq, d: ev.dur });
      S.dataMode.lastAt = performance.now();
      return;
    }
    if (ev.symbol === 'LONG') S.lastLong = { channel: ev.channel, t: performance.now() };
    log('heard: stream ' + ev.channel + ' (' + kind + ', ' + ev.freq + ' Hz) ' + ev.symbol + ' [' + ev.dur.toFixed(2) + ' s, pair diff ' + (ev.diff != null ? ev.diff : '?') + ' dB, guard witness ' + (ev.guard || 0) + ' dB] - the channel walks');
    if (!S.busy[kind]) {
      log('unmatched report - no task was waiting on stream ' + kind + '; seeded to the control log');
      seedLeftover({ w: 'u', c: ev.channel, s: ev.symbol === 'LONG' ? 'L' : 'S', d: Math.round(ev.dur * 100) / 100, g: ev.guard || 0 });
      return;
    }
    freeStream(kind, ev.symbol);
  }
  function freeStream(kind, symbol) {
    if (!S.busy[kind]) return;
    var task = S.busy[kind]; S.busy[kind] = null; S.done++;
    log('stream ' + kind + ' free - done: ' + (task.label || task.task));
    pump();
  }

  /* pipe 2 dispatch: the channel manager writes border-style states on
     the frame element - rest (ridge x4) is ambient, then LENGTH hi/lo,
     then the task prompt byte by byte, a separator between repeated
     bytes. Proved on device 2026-12-27: byte-exact at 30 ms dwell in a
     light page; the bench runs loaded, so dwell is 50 ms here. */
  var STYLES = ['solid', 'dotted', 'dashed', 'double', 'groove', 'ridge'];
  var REST_D = [5, 5, 5, 5], SEP_D = [5, 5, 5, 0], DWELL = 50;
  function byteDigits(v) { return [Math.floor(v / 216) % 6, Math.floor(v / 36) % 6, Math.floor(v / 6) % 6, v % 6]; }
  function sameDigits(a, b) { if (!a || !b) return false; return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]; }
  function setStyles(f, d) {
    f.style.borderTopStyle = STYLES[d[0]]; f.style.borderRightStyle = STYLES[d[1]];
    f.style.borderBottomStyle = STYLES[d[2]]; f.style.borderLeftStyle = STYLES[d[3]];
  }
  function taskStates(text) {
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
  function dispatch(kind, task, isResend) {
    var f = S.frames[kind];
    S.busy[kind] = task; if (!isResend) S.reqs++;
    stage('sending task down pipe 2 (border-style) to ' + kind + ': ' + (task.label || task.task));
    var states = taskStates(JSON.stringify({ fn: 'task', task: task }));
    var i = -1;
    restSustained(f, function () {
    setStyles(f, REST_D);
    setTimeout(function () {
      var t = setInterval(function () {
        i++;
        if (i >= states.length) {
          clearInterval(t);
          setStyles(f, REST_D);
          S.watchdog = setTimeout(function () { watchdogCheck(kind, task); }, PREREQ.reportTimeoutMs);
          return;
        }
        setStyles(f, states[i]);
      }, DWELL);
    }, 150);
    });
  }
  function watchdogCheck(kind, task) {
    if (S.busy[kind] !== task) return;
    if (S.respawning[kind]) return;
    if (S.dataMode && S.dataMode.channel === PREREQ.channel[kind]) {
      S.watchdog = setTimeout(function () { watchdogCheck(kind, task); }, PREREQ.reportTimeoutMs);
      return;
    }
    var respawns = task.respawns || 0;
    if (respawns >= 2) {
      log('stream ' + kind + ' silent again after 2 respawns - declared dead; the walk continues without it');
      seedLeftover({ w: 'a', c: PREREQ.channel[kind], s: 'D', d: 0, g: 0 });
      S.busy[kind] = null; pump();
      return;
    }
    log('stream ' + kind + ' silent for ' + (PREREQ.reportTimeoutMs / 1000) + ' s - SILENCE = RESPAWN: the route closes as an avoid, the top regenerates the engine via its host (no resend)');
    seedLeftover({ w: 'a', c: PREREQ.channel[kind], s: 'R', d: respawns, g: 0 });
    S.respawning[kind] = true;
    writeCall(S.frames[kind], { fn: 'respawn' });
    S.respawnTimer[kind] = setTimeout(function () {
      if (S.respawning[kind] && S.busy[kind] === task) {
        log('stream ' + kind + ': respawned engine never called ready - declared dead');
        S.respawning[kind] = false; S.busy[kind] = null; pump();
      }
    }, 60000);
  }
  function pump() {
    PREREQ.kinds.forEach(function (kind) {
      if (S.busy[kind]) return;
      if (S.reqs >= capNow()) return;
      var idx = S.queue.findIndex(function (t) { return streamOf(t.kind) === kind; });
      if (idx >= 0) dispatch(kind, S.queue.splice(idx, 1)[0]);
    });
    var busyCount = Object.keys(S.busy).filter(function (k) { return S.busy[k]; }).length;
    if (!S.queue.length && busyCount === 0 && S.done > 0) {
      stage('walk complete');
      log('SEQUENCE COMPLETE - ' + S.done + ' tasks in ' + S.reqs + ' requests');
      writeCall(S.frames.host, { fn: 'stop' });
      log('pilot stopped by the baseline - the run is over');
    } else if (S.running) {
      stage(busyCount + ' streams working, ' + S.queue.length + ' tasks waiting');
    }
  }

  function parseConfig(text) {
    var clients = [], cur = null;
    text.split('\n').forEach(function (line) {
      var m = line.match(/^  (\w+):\s*$/);
      if (m) { cur = { name: m[1] }; clients.push(cur); return; }
      if (!cur) return;
      var kv = line.match(/^\s+(\w+):\s*(.+)$/);
      if (kv) cur[kv[1]] = kv[2].trim();
    });
    return clients.filter(function (c) { return c.db_type; });
  }
  function kindOf(dbType) { return dbType === 'mongo' ? 'documents' : dbType; }

  async function run() {
    var tb = el('qm-token'); if (tb) TOKEN = (tb.value || '').trim();
    if (TOKEN) log('token set - API calls authenticated; the token rides to the frames in their generated URLs');
    if (TOKEN !== S.framesToken) { buildFrames(); log('frames regenerated' + (TOKEN ? ' with the token in their URLs' : '') + ' - arm each frame, then press Run again'); stage('frames regenerated - arm each frame, then run'); return; }
    if (S.running) { log('run already in progress - second press ignored'); return; }
    if (!S.lst) { log('mic is not on - tap Mic on first; the comb has no ears yet'); return; }
    S.running = true;
    keepAwake();
    stage('starting the pilot - the baseline sounds the comb');
    await writeCall(S.frames.host, { fn: 'pilot', f: 500 });
    log('pilot call relayed - the baseline is sounding 500 Hz; learning the room');
    var calT = 0;
    while (!S.lst.curveReady() && calT < 8000) { await new Promise(function (r) { setTimeout(r, 250); }); calT += 250; }
    log('comb pairs ready - pilot lock ' + S.lst.lockDb() + ' dB; request cap ' + capNow() + (TOKEN ? ' (token)' : ' (unauthenticated)'));
    try {
      stage('fetching index'); S.reqs++;
      var root = await (await apiFetch(PREREQ.indexUrl)).json();
      if (!Array.isArray(root)) { log('index failed: ' + (root.message || 'unexpected reply') + ' - the walk cannot start'); S.running = false; return; }
      var datasets = root.filter(function (it) { return it.type === 'dir' && it.name.indexOf('query_') === 0; });
      log('index: ' + datasets.length + ' datasets');
      for (var d = 0; d < datasets.length; d++) {
        if (S.reqs >= capNow()) { log('request cap reached - walk stops here'); break; }
        var ds = datasets[d];
        stage('reading config: ' + ds.name); S.reqs++;
        var listing = await (await apiFetch(ds.url)).json();
        if (!Array.isArray(listing)) { log(ds.name + ': listing failed (' + (listing.message || 'unexpected reply') + ') - skipped, walk continues'); continue; }
        var cfg = listing.filter(function (it) { return it.name === 'db_config.yaml'; })[0];
        if (!cfg || !cfg.download_url) { log(ds.name + ': no db_config.yaml - skipped'); continue; }
        S.reqs++;
        var clients = parseConfig(await (await fetch(cfg.download_url)).text());
        clients.forEach(function (c) {
          var kind = kindOf(c.db_type);
          var file = c.db_path || c.sql_file;
          if (file) {
            S.queue.push({ kind: kind, task: 'parse', id: ++S.taskSeq, url: PREREQ.rawBase + ds.name + '/' + file, label: ds.name + ' / ' + c.name + ' (' + c.db_type + ')' }); S.queued++;
          } else if (c.dump_folder) {
            S.queue.push({ kind: kind, task: 'fetch', id: ++S.taskSeq, url: PREREQ.indexUrl + ds.name + '/' + c.dump_folder, label: ds.name + ' / ' + c.name + ' (mongo dump listing)' }); S.queued++;
          } else {
            log(ds.name + ' / ' + c.name + ': service with no file in tree (' + c.db_type + ' ' + (c.db_name || '') + ') - nothing to fetch');
          }
        });
        pump();
      }
      pump();
      if (S.queued === 0) { stage('no fetchable tasks found in the tree'); S.running = false; }
    } catch (e) {
      log('run failed: ' + e.message); S.running = false;
    }
  }

  return { PREREQ: PREREQ, enc: enc, url: url, topSegments: topSegments, topUrl: topUrl, childUrl: childUrl, hostUrl: hostUrl, mount: mount, parseConfig: parseConfig };
})();
if (typeof module !== 'undefined') module.exports = QMain;
