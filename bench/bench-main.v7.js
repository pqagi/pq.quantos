/* bench-main.v6.js — canonical top-page file for the bench runner.
   v3 pairs the pipes: tasks go DOWN pipe 2 (border-style states on the
   frame element), reports come UP pipe 1 (sound), and a verbose line
   is a transaction — the top answers it on the sender's own channel,
   SHORT = received (ACK), LONG = resend (NAK).
   Holds the ht/he/bo/fo prerequisites: every URL in the system (the top
   page and every iframe) is generated from the constants below, by the
   codec below — no iframe is ever requested except via a generated
   QuantOS URL. sound-fm.v2.js is the shared mechanism for both pipes
   (FM sound + w x h serialisation) and is the FIRST script src in the
   HE of the top page and of every iframe URL.
   mount() assembles the top page: four stream frames (generated child
   URLs) in a grid, log below; a stream's report is what frees it for
   the next task. */
'use strict';
var QMain = (function () {
  var PREREQ = {
    fmUrl: 'https://pqagi.github.io/pq.quantos/bench/sound-fm.v2.js',
    mainUrl: 'https://pqagi.github.io/pq.quantos/bench/bench-main.v7.js',
    cssUrl: 'https://pqagi.github.io/pq.ontograph/style.css',
    indexUrl: 'https://api.github.com/repos/ucbepic/DataAgentBench/contents/',
    rawBase: 'https://raw.githubusercontent.com/ucbepic/DataAgentBench/main/',
    workerUrl: {
      sqlite: 'https://pqagi.github.io/pq.quantos/bench/bench-worker-sqlite.v6.js',
      duckdb: 'https://pqagi.github.io/pq.quantos/bench/bench-worker-duckdb.v6.js',
      postgres: 'https://pqagi.github.io/pq.quantos/bench/bench-worker-postgres.v6.js',
      documents: 'https://pqagi.github.io/pq.quantos/bench/bench-worker-documents.v6.js'
    },
    channel: { sqlite: 1, duckdb: 2, postgres: 3, documents: 4 },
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
    var he = { html: '<script src="' + PREREQ.fmUrl + '"></script><script src="' + PREREQ.workerUrl[kind] + '"></script>' };
    var fo = { html: '<script>QWorker.mount("' + kind + '")</script>' };
    return url({}, he, {}, fo) + (TOKEN ? '#' + encodeURIComponent(TOKEN) : '');
  }

  /* ---------------- top page assembly ---------------- */
  var S = null;
  function el(id) { return document.getElementById(id); }
  var TOKEN = '';
  function apiFetch(u) { var h = {}; if (TOKEN) h.Authorization = 'Bearer ' + TOKEN; return fetch(u, { headers: h }); }
  function stage(s) { if (S && el('qm-stage')) el('qm-stage').textContent = 'stage: ' + s + ' | queue ' + S.queue.length + ' | done ' + S.done + ' | requests ' + S.reqs + ' / ' + PREREQ.reqCap; if (S) S.stageText = s; }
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
    Object.keys(PREREQ.workerUrl).forEach(function (kind) {
      var f = document.createElement('iframe');
      f.id = 'qm-frame-' + kind;
      f.src = childUrl(kind);
      f.style.cssText = 'width:100%;height:180px;border:5px ridge #33507a;border-radius:8px;background:#08101c';
      pool.appendChild(f);
      S.frames[kind] = f; S.busy[kind] = null;
    });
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
      '<textarea id="qm-log" readonly style="width:100%;box-sizing:border-box;margin-top:8px;padding:10px;height:38vh;overflow-y:auto;overscroll-behavior:contain;resize:none;border:1px solid #1d3050;border-radius:8px;background:#08101c;color:#e8f1ff;font-family:inherit;font-size:16px;line-height:1.65">bench top page loading</textarea>' +
      '<button id="qm-copy" style="width:100%;margin-top:6px;padding:14px;font-size:17px;background:#11203a;color:#bcd3f5;border:1px solid #33507a;border-radius:8px">Copy log</button>';
    S = { queue: [], busy: {}, done: 0, reqs: 0, queued: 0, running: false, dataMode: null, frames: {}, taskSeq: 0, framesToken: null };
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
    log('top page loaded - four streams requested via generated QuantOS URLs');
    stage('arm each stream inside its frame, then mic on, then run');
  }

  var spkTop = null;
  function listen() {
    keepAwake();
    var tb = el('qm-token'); if (tb) TOKEN = (tb.value || '').trim();
    if (S && TOKEN !== S.framesToken) { buildFrames(); log('frames regenerated' + (TOKEN ? ' with the token in their URLs' : '') + ' - arm each frame'); }
    spkTop = QSound.speaker();
    spkTop.arm(); /* this tap is the gesture: the top can now answer on pipe 1 */
    var lst = QSound.listener(onHeard);
    lst.start().then(function () { el('qm-mic').textContent = 'Mic live - listening'; log('mic live on top page - reports arrive by sound'); });
    setInterval(function () {
      if (S && S.dataMode && performance.now() - S.dataMode.lastAt > 1500) {
        var dm = S.dataMode; S.dataMode = null;
        var res = QSound.decodeData(dm.tones);
        if (res && res.ok) { log('verbose from stream ' + res.from + ': ' + res.text); sendVerdict(dm.channel, 'SHORT'); }
        else { log('verbose line failed checksum - NAK sent, stream ' + dm.channel + ' will resend'); sendVerdict(dm.channel, 'LONG'); }
      }
    }, 250);
  }
  function sendVerdict(channel, symbol) {
    if (!spkTop) return;
    setTimeout(function () {
      S.verdictEcho = { channel: channel, t: performance.now() };
      spkTop.send(channel, symbol);
    }, 500);
  }
  function onHeard(ev) {
    if (ev.symbol === 'CHORD') {
      var anyBusy = Object.keys(S.busy).some(function (k) { return S.busy[k]; });
      if (!S.queue.length && !anyBusy) log('heard: CHORD');
      return;
    }
    if (S.verdictEcho && ev.channel === S.verdictEcho.channel && performance.now() - S.verdictEcho.t < 1400) {
      S.verdictEcho = null; log('own verdict echo ignored'); return;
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
    log('heard: stream ' + ev.channel + ' (' + kind + ', ' + ev.freq + ' Hz) ' + ev.symbol + ' [' + ev.dur.toFixed(2) + ' s] - the channel walks');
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
    var states = taskStates(JSON.stringify(task));
    var i = -1;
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
  }
  function watchdogCheck(kind, task) {
    if (S.busy[kind] !== task) return;
    if (S.dataMode && S.dataMode.channel === PREREQ.channel[kind]) {
      S.watchdog = setTimeout(function () { watchdogCheck(kind, task); }, PREREQ.reportTimeoutMs);
      return;
    }
    if (!task.strikes) {
      task.strikes = 1;
      log('stream ' + kind + ' silent for ' + (PREREQ.reportTimeoutMs / 1000) + ' s - resending the task down pipe 2');
      dispatch(kind, task, true);
      return;
    }
    log('stream ' + kind + ' report not heard after a resend - freed by watchdog');
    S.busy[kind] = null; pump();
  }
  function pump() {
    Object.keys(PREREQ.workerUrl).forEach(function (kind) {
      if (S.busy[kind]) return;
      if (S.reqs >= PREREQ.reqCap) return;
      var idx = S.queue.findIndex(function (t) { return t.kind === kind; });
      if (idx >= 0) dispatch(kind, S.queue.splice(idx, 1)[0]);
    });
    var busyCount = Object.keys(S.busy).filter(function (k) { return S.busy[k]; }).length;
    if (!S.queue.length && busyCount === 0 && S.done > 0) {
      stage('walk complete');
      log('SEQUENCE COMPLETE - ' + S.done + ' tasks in ' + S.reqs + ' requests');
      if (spkTop) { spkTop.arm(); spkTop.chord(); }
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
    S.running = true;
    keepAwake();
    try {
      stage('fetching index'); S.reqs++;
      var root = await (await apiFetch(PREREQ.indexUrl)).json();
      if (!Array.isArray(root)) { log('index failed: ' + (root.message || 'unexpected reply') + ' - the walk cannot start'); S.running = false; return; }
      var datasets = root.filter(function (it) { return it.type === 'dir' && it.name.indexOf('query_') === 0; });
      log('index: ' + datasets.length + ' datasets');
      for (var d = 0; d < datasets.length; d++) {
        if (S.reqs >= PREREQ.reqCap) { log('request cap reached - walk stops here'); break; }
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

  return { PREREQ: PREREQ, enc: enc, url: url, topSegments: topSegments, topUrl: topUrl, childUrl: childUrl, mount: mount, parseConfig: parseConfig };
})();
if (typeof module !== 'undefined') module.exports = QMain;
