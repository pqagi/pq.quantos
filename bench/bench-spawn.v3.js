/* bench-spawn.v3.js — offloaded QuantOS segment asset. Version = its own file;
   v3 adds viewport carriage (top -> runner -> worker, sizes shown at every
   layer) and a live stage readout: the current process stage is always
   visible on the top page, not only in the scrolled log.
   Spawns the bench frame structure and exposes the API agents work through.
   The QuantOS URL stays short: FO only includes this file and calls mount().
   Signal channels are unique frequencies in the quiet band above speech,
   far apart, so environmental noise does not sit on them:
   START 5000 Hz, DONE 7500 Hz, COMPLETE 10000 Hz. The arm-confirmation
   beep (3000 Hz) is not a channel and is never classified.
   The sequence is closed-loop: an iteration starts only after the top
   page reports it heard the previous step's tone. */

// Builds one speaker document: silent until a physical tap inside its own
// frame arms its audio context; from then on beep(freq, dur) is programmable
// on any channel.
function qbenchSpeaker(name) {
  return '<!DOCTYPE html><html><body style="margin:0">'
    + '<button id="arm" style="width:100%;height:58px;font-size:15px;background:#7a2e0e;color:#fff;border:0">'
    + 'TAP TO ARM - ' + name + ' speaker</button>'
    + '<script>var ctx=null; window.armed=false;'
    + 'document.getElementById("arm").onclick=function(){ ctx=new (window.AudioContext||window.webkitAudioContext)(); ctx.resume(); window.armed=true;'
    + ' var b=document.getElementById("arm"); b.textContent="ARMED - ' + name + ' speaker"; b.style.background="#14532d"; window.beep(3000,0.25); };'
    + 'window.beep=function(freq,dur){ if(!ctx) return; var o=ctx.createOscillator(),g=ctx.createGain(); o.frequency.value=freq; g.gain.value=0.15; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime+dur); };'
    + '<\/script></body></html>';
}

// Builds the runner document: two persistent speakers + one worker frame
// that respawns per dataset. Speakers are never respawned (arming is a
// physical gesture and would be lost). qbenchRun is gated: each report
// tone must be confirmed heard by the top page before the sequence moves.
function qbenchRunner() {
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font:12px ui-monospace,monospace;background:#0e1420;color:#9fb0c3;margin:8px} iframe.spk{width:49%;height:62px;border:1px solid #26314a} iframe.wrk{width:99%;height:46px;border:1px solid #26314a;margin-top:6px}</style></head><body>'
    + '<div id="st">runner: arm both speakers, then run</div><div id="vp">viewport: -</div>'
    + '<iframe id="w1" class="spk"></iframe><iframe id="w2" class="spk"></iframe>'
    + '<iframe id="wk" class="wrk"></iframe>'
    + '<script>'
    + 'var st=document.getElementById("st");'
    + 'var CH={start:5000,done:7500,complete:10000};'
    + 'function stage(t){ st.textContent=t; parent.postMessage({t:"stage",s:t},"*"); }'
    + 'window.addEventListener("message",function(e){ var d=e.data||{}; if(d.vp){ document.getElementById("vp").textContent="viewport: top "+d.vp.w+"x"+d.vp.h+" - runner "+window.innerWidth+"x"+window.innerHeight; } });'
    + 'function speak(id,freq,dur){ var w=document.getElementById(id); if(w.contentWindow.beep) w.contentWindow.beep(freq,dur); }'
    + 'function armed(){ try{ return document.getElementById("w1").contentWindow.armed && document.getElementById("w2").contentWindow.armed; }catch(e){ return false; } }'
    + 'function respawnWorker(name){ document.getElementById("wk").srcdoc="<!DOCTYPE html><html><body style=\'font:12px ui-monospace,monospace;background:#0e1420;color:#7ee787;margin:6px\'>worker respawned for: "+name+"<\/body></html>"; }'
    + 'function wait(ms){ return new Promise(function(r){ setTimeout(r,ms); }); }'
    + 'var pending={};'
    + 'window.addEventListener("message",function(e){ var d=e.data||{}; if(d.t==="heard"&&pending[d.what]){ var f=pending[d.what]; delete pending[d.what]; f(true); } });'
    + 'function report(id,what){ return new Promise(function(res){ pending[what]=res; speak(id,CH[what],0.45); setTimeout(function(){ if(pending[what]){ delete pending[what]; res(false); } },3500); }); }'
    + 'async function gated(id,what,label){ for(var a=1;a<=3;a++){ stage(label+": sounding report, awaiting confirmation (attempt "+a+")"); if(await report(id,what)) return true; parent.postMessage({t:"retry",what:what,attempt:a},"*"); } return false; }'
    + 'window.qbenchRun=async function(indexUrl){'
    + ' if(!armed()){ stage("halted: speakers not armed"); parent.postMessage({t:"blocked",why:"speakers not armed"},"*"); return; }'
    + ' stage("fetching index");'
    + ' var r=await fetch(indexUrl); var arr=await r.json();'
    + ' var sets=arr.filter(function(it){ return it.type==="dir"&&it.name.indexOf("query_")===0; }).map(function(it){ return it.name; });'
    + ' parent.postMessage({t:"index",n:sets.length},"*"); stage("index loaded: "+sets.length+" datasets");'
    + ' for(var i=0;i<sets.length;i++){ var name=sets[i]; var tag="dataset "+(i+1)+"/"+sets.length+" "+name;'
    + '  stage(tag+": respawning worker"); respawnWorker(name);'
    + '  stage(tag+": worker "+document.getElementById("wk").clientWidth+"x"+document.getElementById("wk").clientHeight);'
    + '  if(!await gated("w1","start",tag+" START")){ parent.postMessage({t:"blocked",why:"start report not heard for "+name},"*"); stage("halted: start report not heard for "+name); return; }'
    + '  parent.postMessage({t:"start",name:name},"*"); stage(tag+": START confirmed, work slice");'
    + '  await wait(700);'
    + '  if(!await gated("w2","done",tag+" DONE")){ parent.postMessage({t:"blocked",why:"done report not heard for "+name},"*"); stage("halted: done report not heard for "+name); return; }'
    + '  parent.postMessage({t:"done",name:name},"*"); stage(tag+": DONE confirmed"); }'
    + ' if(!await gated("w1","complete","COMPLETE")){ parent.postMessage({t:"blocked",why:"complete report not heard"},"*"); stage("halted: complete report not heard"); return; }'
    + ' parent.postMessage({t:"complete"},"*"); stage("sequence complete"); };'
    + '<\/script></body></html>';
}

// The agent-facing API. mount() prepares the whole structure on the page
// that includes this file; listen() opens the top-page mic (human tap on
// the mic button) and confirms every classified tone back to the runner;
// run() walks the index named by the qsrc meta, gated on those reports.
var QBench = {
  runnerEl: null,
  indexUrl: null,
  mount: function () {
    var meta = document.querySelector('meta[name="qsrc"]');
    QBench.indexUrl = meta ? meta.getAttribute('content') : null;
    var bar = document.createElement('div');
    bar.innerHTML = '<button id="qb-mic" style="background:#1d6feb;color:#fff;border:0;border-radius:8px;padding:12px 18px;font-size:15px;margin:6px">Mic on</button>'
      + '<button id="qb-run" style="background:#233046;color:#e8ecf1;border:1px solid #3a4a63;border-radius:8px;padding:12px 18px;font-size:15px;margin:6px">Run sequence</button>'
      + '<div id="qb-log" style="background:#05070a;color:#e8ecf1;border:1px solid #26314a;border-radius:8px;padding:10px;font:12px/1.55 ui-monospace,monospace;white-space:pre-wrap;min-height:120px">bench frames loading</div>';
    document.body.appendChild(bar);
    var f = document.createElement('iframe');
    f.style.cssText = 'width:100%;height:230px;border:1px dashed #3a4a63;border-radius:8px;background:#0e1420';
    f.addEventListener('load', function () {
      var d = f.contentDocument;
      d.getElementById('w1').srcdoc = qbenchSpeaker('START');
      d.getElementById('w2').srcdoc = qbenchSpeaker('DONE');
      QBench.log('speakers loaded - tap both inside the runner frame to arm them');
    });
    f.srcdoc = qbenchRunner();
    document.body.appendChild(f);
    QBench.runnerEl = f;
    QBench.sendViewport();
    window.addEventListener('resize', QBench.sendViewport);
    document.getElementById('qb-mic').onclick = QBench.listen;
    document.getElementById('qb-run').onclick = QBench.run;
    window.addEventListener('message', function (e) {
      var d = e.data || {};
      if (d.t === 'stage') { var stEl = document.getElementById('qb-stage'); if (stEl) stEl.textContent = 'stage: ' + d.s; }
      else if (d.t) QBench.log('[ctrl] ' + d.t + (d.why ? ' - ' + d.why : '') + (d.name ? ' ' + d.name : '') + (d.n ? ' (' + d.n + ' datasets)' : '') + (d.what ? ' ' + d.what : '') + (d.attempt ? ' attempt ' + d.attempt : ''));
    });
  },
  sendViewport: function () {
    if (QBench.runnerEl && QBench.runnerEl.contentWindow) {
      try { QBench.runnerEl.contentWindow.postMessage({ vp: { w: window.innerWidth, h: window.innerHeight } }, '*'); } catch (e) {}
    }
  },
  log: function (s) {
    var el = document.getElementById('qb-log');
    if (el) el.textContent += '\n' + s;
  },
  run: function () {
    if (!QBench.indexUrl) { QBench.log('no qsrc index in HE'); return; }
    QBench.sendViewport();
    QBench.runnerEl.contentWindow.qbenchRun(QBench.indexUrl);
    QBench.log('run started over index: ' + QBench.indexUrl);
  },
  listen: function () {
    if (QBench._listening) return;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var AC = new (window.AudioContext || window.webkitAudioContext)();
      var src = AC.createMediaStreamSource(stream);
      var AN = AC.createAnalyser(); AN.fftSize = 8192; src.connect(AN);
      QBench._listening = true;
      document.getElementById('qb-mic').textContent = 'Mic live - listening';
      QBench.log('mic live on top page. Waiting for tones...');
      var buf = new Float32Array(AN.frequencyBinCount);
      var channels = [
        { f: 5000, what: 'start', label: '5000 - dataset STARTED' },
        { f: 7500, what: 'done', label: '7500 - dataset DONE' },
        { f: 10000, what: 'complete', label: '10000 - SEQUENCE COMPLETE' }
      ];
      var lastHit = {}, lastT = 0;
      (function tick() {
        AN.getFloatFrequencyData(buf);
        var bin = AC.sampleRate / AN.fftSize;
        var now = performance.now();
        channels.forEach(function (ch) {
          var i = Math.round(ch.f / bin), peak = -Infinity;
          for (var k = i - 3; k <= i + 3; k++) peak = Math.max(peak, buf[k]);
          var floor = (buf[i - 60] + buf[i + 60]) / 2;
          var hit = peak - floor > 18;
          if (hit && lastHit[ch.what] !== true && now - lastT > 900) {
            lastHit[ch.what] = true; lastT = now;
            QBench.log('heard: ' + ch.label);
            if (QBench.runnerEl) QBench.runnerEl.contentWindow.postMessage({ t: 'heard', what: ch.what }, '*');
          }
          if (!hit) lastHit[ch.what] = false;
        });
        requestAnimationFrame(tick);
      })();
    });
  }
};
