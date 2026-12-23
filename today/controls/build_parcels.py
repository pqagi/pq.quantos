import json, re
A='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
def enc(s):
    n=int.from_bytes(s.encode('utf-8'),'big'); o=''
    while n: n,r=divmod(n,62); o=A[r]+o
    return o or '0'
def dec(s):
    n=0
    for c in s: n=n*62+A.index(c)
    return n.to_bytes((n.bit_length()+7)//8,'big').decode()
def js(o): return json.dumps(o,ensure_ascii=False,separators=(',',':'))
HT={"a":'lang="en"'}
def parcel(he,bo,fo={}):
    return 'https://quantos.one/ht_'+enc(js(HT))+'/he_'+enc(js(he))+'/bo_'+enc(js(bo))+'/fo_'+enc(js(fo))+'/base.html'
VP='<meta name="viewport" content="width=device-width,initial-scale=1">'
T="<title>qOS.🕹️🌉🚗.1.0.x</title>"
m=parcel({"m":VP,"t":T},{"b":open('topology/map-topology.html').read()})
c=parcel({"m":VP,"t":T},{"b":open('controls/avatar-controls.html').read()})
t=parcel({"m":VP,"t":T},{"b":open('theme/top-down-theme.html').read()})
desc="quantOS drive gamemode, VIEW 1 top-down map: a synthetic 2D Gaussian splat of the road grid and movement trajectory, with the avatar car drawn by a LittleJS controls frame that steers it by pointer and adapts the map through the map frame's width and height, and the map labels in a separate theme frame."
he={"m":'<meta name="viewport" content="width=device-width, initial-scale=1">',"t":T,
 "d":'<meta name="description" content="'+desc+'"><meta name="keywords" content="qOS, quantOS, drive gamemode, top-down map, synthetic Gaussian splat, LittleJS controls, avatar car"><meta name="robots" content="index,follow"><meta name="theme-color" content="#0a1420">',
 "o":'<meta property="og:type" content="website"><meta property="og:site_name" content="qOS.one"><meta property="og:title" content="qOS.🕹️🌉🚗.1.0.x"><meta property="og:description" content="'+desc+'"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="qOS.🕹️🌉🚗.1.0.x"><meta name="twitter:description" content="'+desc+'">'}
body=('<iframe id="topology" src="'+m+'" title="topology"></iframe>'
      '<iframe id="controls" src="'+c+'" title="controls"></iframe>'
      '<iframe id="theme" src="'+t+'" title="theme"></iframe>')
fo={"s":"<style>html,body{margin:0;height:100%;overflow:hidden;background:#0a1420;font-size:0}iframe{position:fixed;inset:0;width:100%;height:100%;border:0}#theme{pointer-events:none;background:transparent}#controls{background:transparent}</style>"}
u=parcel(he,{"f":body},fo)
for n,x in [('map',m),('controls',c),('theme',t),('main',u)]:
    open('url_'+n+'.txt','w').write(x)
    for k,v in re.findall(r'/(ht|he|bo|fo)_([0-9A-Za-z]+)',x): json.loads(dec(v))
    print(n,len(x))
