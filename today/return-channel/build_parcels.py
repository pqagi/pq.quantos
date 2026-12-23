import json, re

A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
def enc(s):
    n = int.from_bytes(s.encode('utf-8'), 'big'); o = ''
    while n: n, r = divmod(n, 62); o = A[r] + o
    return o or '0'
def dec(s):
    n = 0
    for c in s: n = n * 62 + A.index(c)
    return n.to_bytes((n.bit_length() + 7) // 8, 'big').decode()
def js(o): return json.dumps(o, ensure_ascii=False, separators=(',', ':'))

HT = {"a": 'lang="en"'}
def parcel(he, bo, fo={}):
    return 'https://quantos.one/ht_' + enc(js(HT)) + '/he_' + enc(js(he)) + '/bo_' + enc(js(bo)) + '/fo_' + enc(js(fo)) + '/base.html'

VP = '<meta name="viewport" content="width=device-width,initial-scale=1">'
T = '<title>qOS.🕹️🌉🚗.1.0.x</title>'

m = parcel({"m": VP, "t": T}, {"b": open('topology/map-topology.html').read()})
c = parcel({"m": VP, "t": T}, {"b": open('controls/avatar-controls.html').read()})
t = parcel({"m": VP, "t": T}, {"b": open('theme/top-down-theme.html').read()})
sc = parcel({"m": VP, "t": T}, {"b": open('scene/scene-view.html').read()})

desc = "quantOS world view within world view: voice-intent state with opaque detailed 2D synthetic splat map and controlled drive state over the bonnet with the same 2D map nested semi-transparent and detail-relaxed, shifted by CSS skew and linked via iframe width/height."
he = {
    "m": '<meta name="viewport" content="width=device-width, initial-scale=1">',
    "t": T,
    "d": '<meta name="description" content="' + desc + '"><meta name="robots" content="index,follow"><meta name="theme-color" content="#0a1420">',
    "o": '<meta property="og:type" content="website"><meta property="og:site_name" content="qOS.one"><meta property="og:title" content="qOS.🕹️🌉🚗.1.0.x"><meta property="og:description" content="' + desc + '">'
}

body = (
    '<div id="scene-wrap"><iframe id="scene" src="' + sc + '" title="outer-world-view"></iframe></div>'
    '<button id="voice-pill" type="button" aria-label="Toggle voice intent and drive">'
      '<span class="vp-top"><span class="mic">🎙</span><span class="brand">QuantOS</span></span>'
      '<span class="vp-sub">Take me to temple</span>'
    '</button>'
    '<div id="map-dock" data-mode="voice">'
      '<iframe id="topology" src="' + m + '" title="topology"></iframe>'
      '<iframe id="controls" src="' + c + '" title="controls"></iframe>'
      '<iframe id="theme" src="' + t + '" title="theme"></iframe>'
    '</div>'
    '<iframe id="qos-ret" title="return-channel" aria-hidden="true" tabindex="-1" scrolling="no" src="about:blank?ret"></iframe>'
    '<div id="ret-readout" aria-live="polite">&#8617; waiting for nested view</div>'
)

style = (
    "<style>"
    "html,body{margin:0;height:100%;overflow:hidden;background:#09101a;font-family:system-ui,-apple-system,sans-serif}"
    "iframe{border:0}"
    "#scene-wrap{position:fixed;inset:0;width:100%;height:100%;overflow:hidden;transition:transform .46s cubic-bezier(.22,.8,.28,1);transform-origin:50% 50%}"
    "body.shifting #scene-wrap{transform:skewX(3deg) skewY(1deg) scale(1.03)}"
    "#scene{position:absolute;left:0;top:0;width:100%;height:100%;transition:none}"
    "#map-dock{position:fixed;overflow:hidden;border-radius:12px;transition:top .46s cubic-bezier(.22,.8,.28,1),left .46s cubic-bezier(.22,.8,.28,1),width .46s cubic-bezier(.22,.8,.28,1),height .46s cubic-bezier(.22,.8,.28,1),opacity .46s ease,transform .46s cubic-bezier(.22,.8,.28,1);transform-origin:50% 60%;box-shadow:0 8px 26px rgba(0,0,0,.45)}"
    "#map-dock[data-mode=voice]{left:22px;top:36.6%;width:calc(100% - 114px);height:39.2%;opacity:1;transform:none}"
    "#map-dock[data-mode=drive]{left:6%;top:68.5%;width:88%;height:28%;opacity:.78;border:1px solid rgba(110,205,255,.35);transform:perspective(720px) rotateX(16deg) skewX(-2deg)}"
    "body.shifting #map-dock{transform:skewX(-4.5deg) skewY(-2deg) scale(.95)!important}"
    "#map-dock iframe{position:absolute;inset:0;width:100%;height:100%;transition:none}"
    "#controls{background:transparent}"
    "#theme{pointer-events:none;background:transparent}"
    "#voice-pill{position:fixed;left:50%;transform:translateX(-50%);z-index:20;cursor:pointer;border:1px solid rgba(120,195,255,.42);color:#fff;background:rgba(12,28,54,.84);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-radius:14px;padding:10px 18px;width:82%;max-width:340px;display:flex;flex-direction:column;align-items:center;gap:6px;box-shadow:0 10px 28px rgba(0,0,0,.42);transition:top .46s cubic-bezier(.22,.8,.28,1),width .46s ease,padding .46s ease,transform .46s cubic-bezier(.22,.8,.28,1)}"
    "body.shifting #voice-pill{transform:translateX(-50%) skewX(-4deg)}"
    "#voice-pill .vp-top{display:flex;align-items:center;gap:10px;font-size:22px;font-weight:800;letter-spacing:.01em}"
    "#voice-pill .mic{font-size:18px;filter:drop-shadow(0 0 6px #38c8ff)}"
    "#voice-pill .vp-sub{font-size:15px;font-weight:600;color:#e6f2ff;border-top:1px solid rgba(120,195,255,.25);padding-top:6px;width:100%;text-align:center}"
    "body[data-mode=voice] #voice-pill{top:6.5%}"
    "body[data-mode=drive] #voice-pill{top:61.2%;width:88%;padding:7px 14px;flex-direction:row;justify-content:space-between;border-radius:11px}"
    "body[data-mode=drive] #voice-pill .vp-top{font-size:13px;font-weight:700}"
    "body[data-mode=drive] #voice-pill .vp-sub{font-size:12px;border-top:0;padding-top:0;width:auto;color:#9ad8ff}"
    "#qos-ret{position:fixed;left:-20000px;top:0;width:1px;height:1px;border:0;margin:0;padding:0;visibility:hidden;pointer-events:none}"
    "#ret-readout{position:fixed;left:8px;bottom:6px;z-index:30;pointer-events:none;font:600 10.5px/1.3 ui-monospace,Menlo,Consolas,monospace;color:#dff3ff;background:rgba(6,14,24,.62);border:1px solid rgba(120,195,255,.28);border-radius:7px;padding:3px 7px;letter-spacing:.01em;white-space:nowrap}"
    "</style>"
)

script = (
    "<script>"
    "(function(){"
    "var b=document.body,d=document.getElementById('map-dock'),p=document.getElementById('voice-pill');"
    "b.dataset.mode='voice';"
    "function setMode(m){"
      "if(d.dataset.mode===m)return;"
      "b.classList.add('shifting');"
      "d.dataset.mode=m;b.dataset.mode=m;"
      "p.querySelector('.brand').textContent=m==='drive'?'Routing to temple':'QuantOS';"
      "p.querySelector('.vp-sub').textContent=m==='drive'?'ETA 5 min · 1.2 km':'Take me to temple';"
      "setTimeout(function(){b.classList.remove('shifting');},480);"
    "}"
    "p.addEventListener('click',function(){setMode(d.dataset.mode==='voice'?'drive':'voice');});"
    "window.__setMode=setMode;"
    "})();"
    "</script>"
    # Top-page receiver for the return channel. Reads only the size of its own #qos-ret iframe
    # (contentWindow.innerWidth/innerHeight, integer CSS px); never reads the nested view's DOM.
    # Decode: place = floor((w-1000)/2000), x = (w-1000-place*2000)/10, y = (h-1000)/10-33.
    # place names: 0 voice-intent, 1 drive, 2 garage/property, 3 street, 4 forest.
    "<script>"
    "(function(){"
    "var r=document.getElementById('qos-ret'),o=document.getElementById('ret-readout');"
    "var BASE=1000,STEP=2000,SCALE=10,NAMES=['voice-intent','drive','garage/property','street','forest'];"
    "var last='',seq=0;"
    "function poll(){"
      "var w=-1,h=-1;"
      "try{w=r.contentWindow.innerWidth;h=r.contentWindow.innerHeight;}catch(e){w=r.clientWidth;h=r.clientHeight;}"
      "var key=w+'x'+h;"
      "if(w>=BASE&&h>=BASE&&key!==last){"
        "last=key;seq++;"
        "var place=Math.floor((w-BASE)/STEP),x=(w-BASE-place*STEP)/SCALE,y=(h-BASE)/SCALE-33;"
        "var name=NAMES[place]||('place '+place);"
        "window.__ret={seq:seq,place:place,placeName:name,x:x,y:y,retSize:[w,h],via:'size of #qos-ret'};"
        "o.textContent='\u21a9 '+name+' \u00b7 x '+x.toFixed(1)+' \u00b7 y '+y.toFixed(1)+' \u00b7 #'+seq;"
        "o.dataset.seq=seq;"
      "}"
      "setTimeout(poll, 50);"
    "}"
    # Polled with setTimeout, not requestAnimationFrame: measured on WebKit (iPhone profile), top-page rAF paused
    # ~1.1 s after the first voice->drive shift while timers kept running, so an rAF poll showed the old value late.
    "setTimeout(poll, 50);"
    "})();"
    "</script>"
)

fo = {"s": style + script}
u = parcel(he, {"f": body}, fo)

for n, x in [('map', m), ('controls', c), ('theme', t), ('scene', sc), ('main', u)]:
    open('url_' + n + '.txt', 'w').write(x)
    for k, v in re.findall(r'/(ht|he|bo|fo)_([0-9A-Za-z]+)', x):
        json.loads(dec(v))
    print(n, len(x))
