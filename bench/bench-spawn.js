/* bench-spawn.js — offloaded QuantOS segment asset.
   Spawns the bench frame structure and exposes the API agents work through.
   The QuantOS URL stays short: FO only includes this file and calls mount(). */

// Builds one speaker document: silent until a physical tap inside its own
// frame arms its audio context; from then on beep(freq) is programmable.
function qbenchSpeaker(freq, name) {
  return '<!DOCTYPE html><html><body style="margin:0">'
    + '<button id="arm" style="width:100%;height:58px;font-size:15px;background:#7a2e0e;color:#fff;border:0">'
    + 'TAP TO ARM - ' + name + ' (' + freq + ' Hz)</button>'
    + '<script>var ctx=null; window.armed=false;'
    + 'document.getElementById("arm").onclick=function(){ ctx=new (window.AudioContext||window.webkitAudioContext)(); ctx.resume(); window.armed=true;'
    + ' var b=document.getElementById("arm"); b.textContent="ARMED - ' + name + ' (' + freq + ' Hz)"; b.style.background="#14532d"; window.beep(0.25); };'
    + 'window.beep=function(dur){ if(!ctx) return; var o=ctx.createOscillator(),g=ctx.createGain(); o.frequency.value=' + freq + '; g.gain.value=0.15; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime+dur); };'
    + '<\/script></body></html>';
}

// Builds the runner document: two persistent speakers + one worker frame
// that respawns per dataset. Speakers are never respawned (arming is a
// physical gesture and would be lost).
function qbenchRunner() {
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font:12px ui-monospace,monospace;background:#0e1420;color:#9fb0c3;margin:8px} iframe.spk{width:49%;height:62px;border:1px solid #26314a} iframe.wrk{width:99%;height:46px;border:1px solid #26314a;margin-top:6px}</style></head><body>'
    + '<div id="st">runner: arm both speakers, then run</div>'
    + '<iframe id="w1" class="spk"></iframe><iframe id="w2" class="spk"></iframe>'
    + '<iframe id="wk" class="wrk"></iframe>'
    + '<script>'
    + 'var st=document.getElementById("st");'
    + 'function speak(id,dur){ var w=document.getElementById(id); if(w.contentWindow.beep) w.contentWindow.beep(dur); }'
    + 'function armed(){ try{ return document.getElementById("w1").contentWindow.armed && document.getElementById("w2").contentWindow.armed; }catch(e){ return false; } }'
    + 'function respawnWorker(name){ document.getElementById("wk").srcdoc="<!DOCTYPE html><html><body style=\'font:12px ui-monospace,monospace;background:#0e1420;color:#7ee787;margin:6px\'>worker respawned for: "+name+"<\/body></html>"; }'
    + 'function wait(ms){ return new Promise(function(r){ setTimeout(r,ms); }); }'
    + 'window.qbenchRun=async function(indexUrl){'
    + ' if(!armed()){ parent.postMessage({t:"blocked",why:"speakers not armed"},"*"); return; }'
    + ' var r=await fetch(indexUrl); var arr=await r.json();'
    + ' var sets=arr.filter(function(it){ return it.type==="dir"&&it.name.indexOf("query_")===0; }).map(function(it){ return it.name; });'
    + ' parent.postMessage({t:"index",n:sets.length},"*");'
    + ' for(var i=0;i<sets.length;i++){ var name=sets[i]; respawnWorker(name); speak("w1",0.4); parent.postMessage({t:"start",name:name},"*"); st.textContent="dataset: "+name;'
    + '  await wait(700); speak("w2",0.4); parent.postMessage({t:"done",name:name},"*"); await wait(500); }'
    + ' speak("w1",0.3); setTimeout(function(){ speak("w2",0.5); },150); parent.postMessage({t:"complete"},"*"); st.textContent="sequence complete"; };'
    + '<\/script></body></html>';
}

// The agent-facing API. mount() prepares the whole structure on the page
// that includes this file; listen() opens the top-page mic (human tap on
// the mic button); run() walks the index named by the qsrc meta.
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
      d.getElementById('w1').srcdoc = qbenchSpeaker(550, 'START');
      d.getElementById('w2').srcdoc = qbenchSpeaker(660, 'DONE');
      QBench.log('speakers loaded - tap both inside the runner frame to arm them');
    });
    f.srcdoc = qbenchRunner();
    document.body.appendChild(f);
    QBench.runnerEl = f;
    document.getElementById('qb-mic').onclick = QBench.listen;
    document.getElementById('qb-run').onclick = QBench.run;
    window.addEventListener('message', function (e) {
      var d = e.data || {};
      if (d.t) QBench.log('[ctrl] ' + d.t + (d.why ? ' - ' + d.why : '') + (d.name ? ' ' + d.name : '') + (d.n ? ' (' + d.n + ' datasets)' : ''));
    });
  },
  log: function (s) {
    var el = document.getElementById('qb-log');
    if (el) el.textContent += '\n' + s;
  },
  run: function () {
    if (!QBench.indexUrl) { QBench.log('no qsrc index in HE'); return; }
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
      var targets = [{ f: 550, label: '550 - dataset STARTED' }, { f: 660, label: '660 - dataset DONE' }];
      var lastHit = '', lastT = 0;
      (function tick() {
        AN.getFloatFrequencyData(buf);
        var bin = AC.sampleRate / AN.fftSize, hits = [];
        targets.forEach(function (t) {
          var i = Math.round(t.f / bin), peak = -Infinity;
          for (var k = i - 2; k <= i + 2; k++) peak = Math.max(peak, buf[k]);
          var floor = (buf[i - 40] + buf[i + 40]) / 2;
          if (peak - floor > 18) hits.push(t.label);
        });
        var now = performance.now(), key = hits.join('+');
        if (key && key !== lastHit && now - lastT > 700) {
          lastHit = key; lastT = now;
          QBench.log('heard: ' + (key.indexOf('+') > -1 ? 'BOTH - SEQUENCE COMPLETE' : key));
        }
        if (!key) lastHit = '';
        requestAnimationFrame(tick);
      })();
    });
  }
};
