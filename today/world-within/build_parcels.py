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
)

fo = {"s": style + script}
u = parcel(he, {"f": body}, fo)

for n, x in [('map', m), ('controls', c), ('theme', t), ('scene', sc), ('main', u)]:
    open('url_' + n + '.txt', 'w').write(x)
    for k, v in re.findall(r'/(ht|he|bo|fo)_([0-9A-Za-z]+)', x):
        json.loads(dec(v))
    print(n, len(x))
