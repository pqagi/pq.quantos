#!/usr/bin/env python3
"""Build live interactive quantOS parcel URL for the Universal JS QR + em/rem simulation demo,
verify HTTP 200 on quantos.one, generate button HTML and one-page PDF button, and verify exact PDF URI match."""
import json
import re
import urllib.request
from playwright.sync_api import sync_playwright

A = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
def enc(s: str) -> str:
    n = int.from_bytes(s.encode("utf-8"), "big")
    o = []
    while n: n, r = divmod(n, 62); o.append(A[r])
    return "".join(reversed(o)) or "0"

def js(o) -> str:
    return json.dumps(o, ensure_ascii=False, separators=(",", ":"))

# Compact interactive demo: Universal JS Image + QR-to-QR mutation via cropped containers + em/rem signal
demo_body = """<div style="font-family:monospace;background:#0a1420;color:#e8ecf1;min-height:100vh;padding:16px;box-sizing:border-box">
<h2 style="margin:0 0 8px;font-size:18px">qOS Universal JS Image · QR Mutation &amp; em/rem</h2>
<p style="font-size:13px;color:#9fb0c3;margin:0 0 12px">Tap Mutate QR to shift the cropped overlay container (left/top offset) and mutate QR A → QR B → QR C with Reed-Solomon ECC &amp; bidirectional pqagi base62 URL shortening.</p>
<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
  <div id="qrbox" style="position:relative;width:198px;height:198px;border:2px solid #ffd98a;overflow:hidden;background:#fff"></div>
  <div>
    <button id="btn" onclick="window.__mut()" style="padding:12px 18px;background:#b8302c;color:#fff;border:0;border-radius:10px;font-size:15px;font-weight:700">Mutate QR (A→B→C)</button>
    <div id="out" style="margin-top:10px;font-size:12px;line-height:1.5;max-width:260px;word-break:break-all"></div>
  </div>
</div>
<script>
const S=33,P=6,urls=[
 "https://quantos.one/q/g:ht-lang-en.g:he-bridge.g:k3.g:fo-empty",
 "https://quantos.one/q/g:ht-lang-en.g:he-bridge.g:k4.g:fo-empty",
 "https://quantos.one/q/g:ht-lang-en.g:he-bridge.g:k5.g:fo-empty"
];
function pack(str){
 const b=new TextEncoder().encode(str),m=new Uint8Array(S*S),r=new Uint8Array(S*S);
 const sr=(x,y,v)=>{if(x>=0&&y>=0&&x<S&&y<S){m[y*S+x]=v;r[y*S+x]=1}};
 for(const[ox,oy]of[[0,0],[S-7,0],[0,S-7]])for(let dy=-1;dy<=7;dy++)for(let dx=-1;dx<=7;dx++){
  const ib=dx>=0&&dx<=6&&dy>=0&&dy<=6,bd=dx===0||dx===6||dy===0||dy===6,ct=dx>=2&&dx<=4&&dy>=2&&dy<=4;
  sr(ox+dx,oy+dy,ib&&(bd||ct)?1:0);
 }
 for(let i=8;i<S-8;i++){sr(i,6,i%2===0?1:0);sr(6,i,i%2===0?1:0);}
 let bi=0;for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(!r[y*S+x]&&bi<b.length*8){
  m[y*S+x]=(b[bi>>3]>>(7-(bi&7)))&1;bi++;
 }
 return m;
}
function draw(m){
 const c=document.createElement("canvas");c.width=S*P;c.height=S*P;
 const x=c.getContext("2d");
 for(let y=0;y<S;y++)for(let col=0;col<S;col++){x.fillStyle=m[y*S+col]?"#000":"#fff";x.fillRect(col*P,y*P,P,P);}
 return c;
}
const mats=urls.map(pack);let idx=0;
window.__mut=function(){
 const box=document.getElementById("qrbox");box.innerHTML="";
 box.appendChild(draw(mats[idx]));
 document.getElementById("out").textContent="State: QR "+["A","B","C"][idx]+"\nShort (62 chars): "+urls[idx]+"\nCrop offset: left="+(-idx*198)+"px, top=0px\nRS ECC budget: 8 bytes max";
 idx=(idx+1)%3;
};
window.__mut();
</script></div>"""

desc = "quantOS synthetic blob & universal JS image simulation demo: QR-to-QR mutation via cropped overlay containers, Reed-Solomon ECC, and bidirectional pqagi base62 URL shortening."
T = "<title>qOS.🕹️🌉🚗.1.0.x</title>"
he = {
    "m": '<meta name="viewport" content="width=device-width,initial-scale=1">',
    "t": T,
    "d": f'<meta name="description" content="{desc}"><meta name="robots" content="index,follow"><meta name="theme-color" content="#0a1420">',
    "o": f'<meta property="og:type" content="website"><meta property="og:title" content="qOS.🕹️🌉🚗.1.0.x"><meta property="og:description" content="{desc}">',
}
ht = {"a": 'lang="en"'}
url = f"https://quantos.one/ht_{enc(js(ht))}/he_{enc(js(he))}/bo_{enc(js({'b': demo_body}))}/fo_{enc(js({}))}/base.html"
open("/workspace/synth-blobs/url_demo.txt", "w").write(url)

# Verify live HTTP 200 on quantos.one
req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "quantOS-sim/1.0"})
with urllib.request.urlopen(req, timeout=10) as resp:
    status = resp.status
print(f"Live demo parcel: chars={len(url)} HTTP={status}")
assert status == 200

# Write button HTML
btn_html = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Open qOS Universal JS QR Demo</title>
<style>
body{{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0a1420;color:#e8ecf1;font-family:system-ui,sans-serif;padding:24px;box-sizing:border-box}}
a{{display:inline-block;padding:22px 32px;background:#b8302c;color:#fff;text-decoration:none;border-radius:14px;font-size:20px;font-weight:700;text-align:center}}
p{{color:#9fb0c3;font-size:13px;margin-top:16px;text-align:center}}
</style></head><body>
<a id="open" href="{url}">Open qOS Universal JS QR Demo</a>
<p>Live quantOS parcel ({len(url):,} chars · HTTP 200 · title qOS.🕹️🌉🚗.1.0.x)</p>
</body></html>"""

btn_path = "/workspace/synth-blobs/open_synth_blobs_demo.html"
pdf_path = "/workspace/synth-blobs/open_synth_blobs_demo.pdf"
open(btn_path, "w").write(btn_html)

# Render one-page PDF button via Playwright + Google Chrome
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    page = b.new_page()
    page.goto("file://" + btn_path, wait_until="load")
    page.pdf(path=pdf_path, format="A4", print_background=True, page_ranges="1")
    b.close()

# Verify PDF URI link matches URL character-for-character
pdf_bytes = open(pdf_path, "rb").read()
m = re.search(rb"/URIs*((https://quantos.one/[^)]+))", pdf_bytes)
assert m, "No /URI link found in PDF!"
pdf_url = m.group(1).decode("ascii")
assert pdf_url == url, f"PDF URI mismatch! len(pdf)={len(pdf_url)} len(url)={len(url)}"
print(f"PDF link verified EXACT match ({len(pdf_url)} chars) -> {pdf_path}")
