/* bench-main.js — canonical top-page file for the bench runner.
   Holds the ht/he/bo/fo prerequisites: every URL in the system (the top
   page and every iframe) is generated from the constants below, by the
   codec below — no iframe is ever requested except via a generated
   QuantOS URL. sound-fm.v2.js is the shared mechanism for both pipes
   (FM sound + w x h serialisation) and is the FIRST script src in the
   HE of the top page and of every iframe URL.
   mount() assembles the top page: four stream frames (generated child
   URLs) in a grid, log below; tasks go DOWN pipe 2 (this page walks a
   frame's size through the task prompt's states; sizes under the data
   floor of 1000 are rest, never data); reports come UP pipe 1 (sound),
   and a stream's report is what frees it for the next task. */
'use strict';
var QMain = (function () {
  var PREREQ = {
    fmUrl: 'https://pqagi.github.io/pq.quantos/bench/sound-fm.v2.js',
    mainUrl: 'https://pqagi.github.io/pq.quantos/bench/bench-main.js',
    cssUrl: 'https://pqagi.github.io/pq.ontograph/style.css',
    indexUrl: 'https://api.github.com/repos/ucbepic/DataAgentBench/contents/',
    rawBase: 'https://raw.githubusercontent.com/ucbepic/DataAgentBench/main/',
    workerUrl: {
      sqlite: 'https://pqagi.github.io/pq.quantos/bench/bench-worker-sqlite.js',
      duckdb: 'https://pqagi.github.io/pq.quantos/bench/bench-worker-duckdb.js',
      postgres: 'https://pqagi.github.io/pq.quantos/bench/bench-worker-postgres.js',
      documents: 'https://pqagi.github.io/pq.quantos/bench/bench-worker-documents.js'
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
    return url({}, he, {}, fo);
  }

  /* ---------------- top page assembly ---------------- */
  var S = null;
  function el(id) { return document.getElementById(id); }
  function stage(s) { if (S && el('qm-stage')) el('qm-stage').textContent = 'stage: ' + s + ' | queue ' + S.queue.length + ' | done ' + S.done + ' | requests ' + S.reqs + ' / ' + PREREQ.reqCap; if (S) S.stageText = s; }
  function log(s) { if (el('qm-log')) el('qm-log').textContent += '\n' + s; }

  function mount() {
    document.body.style.cssText = 'background:#050b12;margin:0;padding:8px;font-family:ui-monospace,Menlo,Consolas,monospace;color:#e8f1ff';
    document.body.innerHTML =
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
      '<button id="qm-mic" style="flex:1;padding:14px;font-size:16px;background:#11203a;color:#bcd3f5;border:1px solid #33507a;border-radius:8px">Mic on - listen (pipe 1 up)</button>' +
      '<button id="qm-run" style="flex:1;padding:14px;font-size:16px;background:#11203a;color:#bcd3f5;border:1px solid #33507a;border-radius:8px">Run full simulation</button></div>' +
      '<div id="qm-stage" style="margin:8px 0;padding:10px;border:1px solid #6cc4ff;border-radius:8px;background:#08101c;color:#9ad8ff;font-size:14.5px;font-weight:600">stage: not started</div>' +
      '<div id="qm-pool" style="display:grid;grid-template-columns:1fr 1fr;gap:6px"></div>' +
      '<div id="qm-log" style="white-space:pre-wrap;margin-top:8px;padding:10px;min-height:40vh;border:1px solid #1d3050;border-radius:8px;background:#08101c;font-size:13.5px;line-height:1.6">bench top page loading</div>';
    S = { queue: [], busy: {}, done: 0, reqs: 0, queued: 0, running: false, dataMode: null, frames: {} };
    Object.keys(PREREQ.workerUrl).forEach(function (kind) {
      var f = document.createElement('iframe');
      f.id = 'qm-frame-' + kind;
      f.src = childUrl(kind);
      f.style.cssText = 'width:100%;height:150px;border:1px solid #1d3050;border-radius:8px;background:#08101c';
      el('qm-pool').appendChild(f);
      S.frames[kind] = f; S.busy[kind] = null;
    });
    el('qm-mic').onclick = listen;
    el('qm-run').onclick = run;
    log('top page loaded - four streams requested via generated QuantOS URLs');
    stage('arm each stream inside its frame, then mic on, then run');
  }

  var spkTop = null;
  function listen() {
    spkTop = QSound.speaker();
    var lst = QSound.listener(onHeard);
    lst.start().then(function () { el('qm-mic').textContent = 'Mic live - listening'; log('mic live on top page - reports arrive by sound'); });
  }
  function onHeard(ev) {
    if (ev.symbol === 'CHORD') { log('heard: CHORD'); return; }
    var kind = ev.kind === 'documents' ? 'documents' : ev.kind;
    /* data mode assembly: LONG LONG opens, SHORT SHORT closes */
    if (S.dataMode && ev.channel !== S.dataMode.channel && ev.symbol !== 'CHORD') { /* other channels keep walking */ }
    if (!S.dataMode && ev.symbol === 'LONG' && S.lastLong && S.lastLong.channel === ev.channel && performance.now() - S.lastLong.t < 2500) {
      S.dataMode = { channel: ev.channel, tones: [{ f: ev.freq, d: 0.9 }, { f: ev.freq, d: 0.9 }] };
      log('data mode open - stream ' + ev.channel + ' sending a verbose line');
      return;
    }
    if (S.dataMode && ev.channel === S.dataMode.channel) {
      S.dataMode.tones.push({ f: ev.freq, d: ev.dur });
      var t = S.dataMode.tones;
      if (t.length > 4 && ev.symbol === 'SHORT' && t[t.length - 2].d < 0.45) {
        var res = QSound.decodeData(t);
        if (res && res.ok) log('verbose from stream ' + res.from + ': ' + res.text);
        else log('verbose line failed checksum - dropped');
        S.dataMode = null;
      }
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

  /* pipe 2 dispatch: walk the frame's size through the task's states */
  function dispatch(kind, task) {
    var f = S.frames[kind];
    S.busy[kind] = task; S.reqs++;
    stage('sending task down pipe 2 to ' + kind + ': ' + (task.label || task.task));
    var states = QSound.QSerial.encodeText(JSON.stringify(task));
    var i = 0;
    f.style.width = states[0].w + 'px'; f.style.height = states[0].h + 'px';
    var t = setInterval(function () {
      i++;
      if (i >= states.length) {
        clearInterval(t);
        setTimeout(function () { f.style.width = '100%'; f.style.height = '150px'; }, 700);
        S.watchdog = setTimeout(function () {
          if (S.busy[kind] === task) { log('stream ' + kind + ' report not heard in ' + (PREREQ.reportTimeoutMs / 1000) + ' s - freed by watchdog'); S.busy[kind] = null; pump(); }
        }, PREREQ.reportTimeoutMs);
        return;
      }
      f.style.width = states[i].w + 'px'; f.style.height = states[i].h + 'px';
    }, 120);
  }
  function pump() {
    Object.keys(PREREQ.workerUrl).forEach(function (kind) {
      if (S.busy[kind]) return;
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
    if (S.running) { log('run already in progress - second press ignored'); return; }
    S.running = true;
    try {
      stage('fetching index'); S.reqs++;
      var root = await (await fetch(PREREQ.indexUrl)).json();
      var datasets = root.filter(function (it) { return it.type === 'dir' && it.name.indexOf('query_') === 0; });
      log('index: ' + datasets.length + ' datasets');
      for (var d = 0; d < datasets.length; d++) {
        if (S.reqs >= PREREQ.reqCap) { log('request cap reached - walk stops here'); break; }
        var ds = datasets[d];
        stage('reading config: ' + ds.name); S.reqs++;
        var listing = await (await fetch(ds.url)).json();
        var cfg = listing.filter(function (it) { return it.name === 'db_config.yaml'; })[0];
        if (!cfg || !cfg.download_url) { log(ds.name + ': no db_config.yaml - skipped'); continue; }
        S.reqs++;
        var clients = parseConfig(await (await fetch(cfg.download_url)).text());
        clients.forEach(function (c) {
          var kind = kindOf(c.db_type);
          var file = c.db_path || c.sql_file;
          if (file) {
            S.queue.push({ kind: kind, task: 'parse', url: PREREQ.rawBase + ds.name + '/' + file, label: ds.name + ' / ' + c.name + ' (' + c.db_type + ')' }); S.queued++;
          } else if (c.dump_folder) {
            S.queue.push({ kind: kind, task: 'fetch', url: PREREQ.indexUrl + ds.name + '/' + c.dump_folder, label: ds.name + ' / ' + c.name + ' (mongo dump listing)' }); S.queued++;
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
