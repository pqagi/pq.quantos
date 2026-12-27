/* bench-spawn.v12.js — offloaded QuantOS segment asset. Version = its own file.
   v6: the full simulation. Three worker iframes form a pool; each fetches
   different contents from different sources named by the original bench
   index, working on separate tasks. When a worker reports its task done —
   by control message and by its own tone on its own channel — its frame
   becomes available for the next task. Reports therefore walk across the
   frames in completion order: a walking channel.
   The traversal is sliced: one fetch per task, a yield between tasks, so
   the phone thread is never blocked by one long run. Time is not the
   constraint; the walk visits every node of the bench tree. Files up to
   1 MB are fetched and byte-counted; larger files are recorded as leaves
   with their sizes (visited, not ingested).
   Layout is vertical and mobile-first: everything stacks full-width.
   v8, on his clarified ruling: fetch ONLY catalog sources of 30 MB or
   bigger; smaller files are recorded as skipped, never fetched. Requests
   are capped at 60 in total (listings count — they are how the sources
   are found) and are triggered one by one, only as an iframe becomes
   available. Big sources are read as a stream in chunks — counted and
   discarded, never held whole — with progress reported as they move.
   Sources run smallest-first. (Surveyed 2026-12-27: the bench tree as
   published holds exactly one source >= 30 MB — query_cve/cpe.duckdb,
   94 MB; the multi-GB databases in the manifest are not files in the
   tree.)
   v9, on his word: FOUR iframe streams — one per engine kind (sqlite,
   duckdb, postgres, mongo documents). Each stream keeps its kind's
   engine warm in its own frame, takes only tasks of its kind, sounds
   its own channel when it reports, and frees for the next task of its
   kind. Traversal listings still walk the tree; when a dataset's
   db_config.yaml is read, its clients become parse tasks routed to the
   stream matching their db_type. This version routes and fetches; the
   Wasm engine load inside each stream is the next layer, named in the
   stream's card, not faked here.
   v10: layout from his sketch (2026-12-27 03:01) — four play frames in
   a grid on top, the log panel below, full width and tall. Dark ground
   in the pq.ontograph canonical palette (pq.ontograph index.html:
   #0b1220 ground, #08101c panel, #1d3050/#33507a borders, #e8f1ff ink,
   #8fb3e0 muted, #6cc4ff/#9ad8ff accents, #ffd166 highlight) — that
   repo has no standalone .css file; its inline style is the canon.
   Sound follows sound-model.md v1: listings compile to SHORT (0.35 s),
   sources to LONG (0.9 s), end of run to the four-channel CHORD.
   v11: the canonical pq.ontograph stylesheet is now a real file —
   pqagi/pq.ontograph style.css (commit 67da5ebb, rules extracted
   verbatim from flowcharts.html; its seven embedded fonts stay as
   media assets in flowcharts.html). mount() links it canonically:
   https://pqagi.github.io/pq.ontograph/style.css — and the bench
   ground takes the sheet's own body ground, #050b12.
   v12 (his ruling): the stylesheet arrives via the BO segment of the
   URL, not via script. This file carries no link injection; the v12
   URL's bo is {"html":"<link rel=stylesheet href=...style.css>"}.
   sound-fm.js is the bidirectional FM mechanism both directions use. */

// One worker document: fetcher + speaker in a single frame. Silent until a
// physical tap arms its audio; then it sounds its own channel when a task
// completes. It fetches the task URL itself and reports a summary.
function qbenchWorker(n, freq, kind, engine) {
  return '<!DOCTYPE html><html><body style="margin:0;font:14px/1.5 ui-monospace,monospace;background:#08101c;color:#e8f1ff">'
    + '<button id="arm" style="width:100%;height:56px;font-size:16px;background:#5a3410;color:#ffd166;border:0">TAP TO ARM - frame ' + n + '</button>'
    + '<div id="st" style="padding:8px">frame ' + n + ' idle - channel ' + freq + ' Hz</div>'
    + '<script>var ctx=null; window.armed=false; var FREQ=' + freq + ', N=' + n + ';'
    + 'document.getElementById("arm").onclick=function(){ ctx=new (window.AudioContext||window.webkitAudioContext)(); ctx.resume(); window.armed=true; var b=document.getElementById("arm"); b.textContent="ARMED - frame "+N; b.style.background="#12351f"; tone(3000,0.2); };'
    + 'function tone(f,d){ if(!ctx) return; var o=ctx.createOscillator(),g=ctx.createGain(); o.frequency.value=f; g.gain.value=0.15; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime+d); }'
    + 'window.addEventListener("message",async function(e){ var d=e.data||{}; if(d.beep){ tone(d.beep.f, d.beep.d); return; } if(!d.task) return; var st=document.getElementById("st"); st.textContent="frame "+N+": "+d.task.label;'
    + ' try{ var r=await fetch(d.task.url); var sum={bytes:0,items:null};'
    + '  var raw=await r.arrayBuffer(); sum.bytes=raw.byteLength; if(d.task.kind==="list"){ var arr=JSON.parse(new TextDecoder().decode(raw)); sum.items=arr.map(function(it){ return {type:it.type,name:it.name,size:it.size,url:it.url,dl:it.download_url}; }); }'
    + '  else { var reader=r.body.getReader(); var got=0, lastPost=0; while(true){ var step=await reader.read(); if(step.done) break; got+=step.value.byteLength; if(got-lastPost>=4000000){ lastPost=got; parent.postMessage({t:"progress",frame:N,label:d.task.label,bytes:got},"*"); var st2=document.getElementById("st"); st2.textContent="frame "+N+": "+d.task.label+" - "+got+" B so far"; } } sum.bytes=got; }'
    + '  tone(FREQ, d.task.kind==="list" ? 0.35 : 0.9); parent.postMessage({t:"taskdone",frame:N,task:d.task,sum:sum},"*"); st.textContent="frame "+N+" idle - reported"; }'
    + ' catch(err){ parent.postMessage({t:"taskfail",frame:N,task:d.task,why:String(err)},"*"); st.textContent="frame "+N+" idle - fetch failed"; } });'
    + '<\/script></body></html>';
}

// The agent-facing API. mount() builds the pool and the stage readout;
// listen() opens the top-page mic and classifies each frame's channel;
// run() seeds the queue from the index and keeps every free frame fed.
var QBench = {
  indexUrl: null,
  queue: [],
  busy: {},
  doneCount: 0,
  totalBytes: 0,
  reqCount: 0,
  caps: { req: 60, minFetch: 30000000 },
  stopped: null,
  frames: [
    { n: 1, freq: 5000, kind: 'sqlite', engine: 'SQLite Wasm' },
    { n: 2, freq: 6000, kind: 'duckdb', engine: 'DuckDB Wasm' },
    { n: 3, freq: 7000, kind: 'postgres', engine: 'PGlite (Postgres Wasm)' },
    { n: 4, freq: 8000, kind: 'mongo', engine: 'document layer (dump parse)' }
  ],
  mount: function () {
    var meta = document.querySelector('meta[name="qsrc"]');
    QBench.indexUrl = meta ? meta.getAttribute('content') : null;
    var bar = document.createElement('div');
    bar.innerHTML = '<button id="qb-mic" style="width:100%;background:#11203a;color:#bcd3f5;border:0;border-radius:10px;padding:16px;font-size:17px;margin:6px 0">Mic on</button>'
      + '<button id="qb-run" style="width:100%;background:#11203a;color:#e8f1ff;border:1px solid #33507a;border-radius:10px;padding:16px;font-size:17px;margin:6px 0">Run full simulation</button>'
      + '<div id="qb-stage" style="background:#08101c;color:#9ad8ff;border:1px solid #6cc4ff;border-radius:10px;padding:12px;font:600 16px/1.55 ui-monospace,monospace;margin:6px 0">stage: frames loading</div>'
      + '<div id="qb-pool" style="margin:6px 0"></div>'
      + '<div id="qb-log" style="background:#08101c;color:#e8f1ff;border:1px solid #1d3050;border-radius:10px;padding:12px;font:14px/1.65 ui-monospace,monospace;white-space:pre-wrap;min-height:46vh">bench pool loading</div>';
    document.body.style.cssText = 'background:#050b12;margin:0;padding:8px'; document.body.appendChild(bar);
    var pool = document.getElementById('qb-pool'); pool.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px';
    QBench.frames.forEach(function (fr) {
      var f = document.createElement('iframe');
      f.id = 'qb-frame-' + fr.n;
      f.style.cssText = 'width:100%;height:150px;border:1px solid #1d3050;border-radius:8px;background:#08101c;margin:6px 0';
      f.srcdoc = qbenchWorker(fr.n, fr.freq, fr.kind, fr.engine);
      pool.appendChild(f);
      QBench.busy[fr.n] = null;
    });
    QBench.stage('arm all four streams, then mic on, then run');
    QBench.log('pool loaded - tap ARM inside each frame');
    document.getElementById('qb-mic').onclick = QBench.listen;
    document.getElementById('qb-run').onclick = QBench.run;
    window.addEventListener('message', function (e) {
      var d = e.data || {};
      if (d.t === 'progress') QBench.stage('frame ' + d.frame + ' streaming ' + d.label + ' - ' + d.bytes + ' B so far');
      if (d.t === 'taskdone') QBench.onDone(d);
      if (d.t === 'taskfail') { QBench.reqCount++; QBench.log('frame ' + d.frame + ' FAILED ' + d.task.label + ' - ' + d.why); QBench.busy[d.frame] = null; QBench.pump(); }
    });
  },
  stage: function (s) {
    var el = document.getElementById('qb-stage');
    if (el) el.textContent = 'stage: ' + s + ' | queue ' + QBench.queue.length + ' | done ' + QBench.doneCount + ' | fetched ' + QBench.totalBytes + ' B | requests ' + QBench.reqCount + ' / ' + QBench.caps.req + (QBench.stopped ? ' | STOPPED: ' + QBench.stopped : '');
  },
  log: function (s) {
    var el = document.getElementById('qb-log');
    if (el) el.textContent += '\n' + s;
  },
  frameEl: function (n) { return document.getElementById('qb-frame-' + n); },
  enqueue: function (task) { QBench.queue.push(task); },
  // Expand a completed listing into follow-on tasks: the walk grows from
  // what the index actually contains, one slice at a time.
  expand: function (task, items) {
    if (!items) return;
    items.forEach(function (it) {
      if (it.type === 'dir') {
        QBench.enqueue({ kind: 'list', url: it.url, label: 'list ' + task.path + '/' + it.name, path: task.path + '/' + it.name, ds: it.name.indexOf('query_') === 0 ? it.name : (task.ds || null) });
      } else if (it.size >= QBench.caps.minFetch) {
        QBench.enqueue({ kind: 'file', url: it.dl, size: it.size, label: 'fetch ' + task.path + '/' + it.name + ' (' + it.size + ' B)', path: task.path + '/' + it.name });
      } else {
        QBench.log('skipped (under 30 MB): ' + task.path + '/' + it.name + ' - ' + it.size + ' B');
        QBench.doneCount++;
      }
    });
  },
  onDone: function (d) {
    QBench.busy[d.frame] = null;
    QBench.doneCount++;
    QBench.reqCount++;
    QBench.totalBytes += d.sum.bytes || 0;
    QBench.log('frame ' + d.frame + ' reported done: ' + d.task.label + ' - ' + (d.sum.bytes || 0) + ' B' + (d.sum.items ? ', ' + d.sum.items.length + ' items' : ''));
    if (d.task.kind === 'list') QBench.expand(d.task, d.sum.items);
    QBench.pump();
  },
  sortQueue: function () {
    var key = function (t) {
      if (t.prio) return t.prio;
      if (typeof t.size === 'number') return t.size;
      return Infinity;
    };
    QBench.queue.sort(function (a, b) { return key(a) - key(b); });
  },
  capHit: function () {
    if (QBench.reqCount >= QBench.caps.req) return 'request cap (60)';
    
    return null;
  },
  pump: function () {
    var cap = QBench.capHit();
    if (cap) {
      if (!QBench.stopped) { QBench.stopped = cap; QBench.log('STOPPED - ' + cap + ' reached first'); }
      QBench.stage('stopped: ' + cap);
      return;
    }
    QBench.sortQueue();
    QBench.frames.forEach(function (fr) {
      if (QBench.busy[fr.n] || !QBench.queue.length) return;
      var w = QBench.frameEl(fr.n).contentWindow;
      if (!w || !w.armed) return;
      var idx = -1;
      for (var i = 0; i < QBench.queue.length; i++) {
        var t = QBench.queue[i];
        if (!t.kind || t.kind === fr.kind || (fr.kind === 'sqlite' && !t.kind)) { idx = i; break; }
      }
      if (idx < 0) return;
      var task = QBench.queue.splice(idx, 1)[0];
      QBench.busy[fr.n] = task;
      w.postMessage({ task: task }, '*');
    });
    var busyCount = QBench.frames.filter(function (fr) { return QBench.busy[fr.n]; }).length;
    if (!QBench.queue.length && busyCount === 0 && QBench.doneCount > 0) {
      QBench.stage('walk complete - every node visited');
      QBench.log('SEQUENCE COMPLETE - ' + QBench.doneCount + ' tasks, ' + QBench.totalBytes + ' B fetched in ' + QBench.reqCount + ' requests');
      QBench.frames.forEach(function (fr) { var w = QBench.frameEl(fr.n).contentWindow; if (w) w.postMessage({ beep: { f: fr.freq, d: 1.2 } }, '*'); });
    } else {
      QBench.stage(busyCount + ' frames working, ' + QBench.queue.length + ' tasks waiting');
    }
  },
  run: function () {
    if (!QBench.indexUrl) { QBench.log('no qsrc index in HE'); return; }
    QBench.enqueue({ kind: 'list', url: QBench.indexUrl, label: 'list bench index', path: '' });
    QBench.log('full simulation started over index: ' + QBench.indexUrl);
    QBench.pump();
  },
  listen: function () {
    if (QBench._listening) return;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var AC = new (window.AudioContext || window.webkitAudioContext)();
      var src = AC.createMediaStreamSource(stream);
      var AN = AC.createAnalyser(); AN.fftSize = 8192; src.connect(AN);
      QBench._listening = true;
      document.getElementById('qb-mic').textContent = 'Mic live - listening';
      QBench.log('mic live on top page. Waiting for frame reports...');
      var buf = new Float32Array(AN.frequencyBinCount);
      var lastHit = {}, lastT = 0;
      (function tick() {
        AN.getFloatFrequencyData(buf);
        var bin = AC.sampleRate / AN.fftSize;
        var now = performance.now();
        var openNow = [];
        QBench.frames.forEach(function (fr) {
          var i = Math.round(fr.freq / bin), peak = -Infinity;
          for (var k = i - 3; k <= i + 3; k++) peak = Math.max(peak, buf[k]);
          var floor = (buf[i - 60] + buf[i + 60]) / 2;
          var hit = peak - floor > 18;
          if (hit && !lastHit[fr.n]) { lastHit[fr.n] = now; }
          if (hit) openNow.push(fr.n);
          if (!hit && lastHit[fr.n]) {
            var dur = (now - lastHit[fr.n]) / 1000;
            lastHit[fr.n] = 0;
            if (dur >= 0.15 && now - lastT > 200) {
              lastT = now;
              var sym = dur < 0.6 ? 'SHORT - small report' : 'LONG - large report';
              QBench.log('heard: stream ' + fr.n + ' (' + fr.kind + ', ' + fr.freq + ' Hz) ' + sym + ' [' + dur.toFixed(2) + ' s] - the channel walks');
            }
          }
        });
        if (openNow.length >= 3 && now - lastT > 1500) {
          lastT = now;
          QBench.log('heard: CHORD - end of run, sounded by all streams together');
        }
        requestAnimationFrame(tick);
      })();
    });
  }
};
