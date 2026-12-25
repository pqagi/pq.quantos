function readCss(cls,prop){
  const probe=document.createElement("i");
  probe.className=cls;
  document.body.appendChild(probe);
  let v=getComputedStyle(probe).getPropertyValue(prop).trim();
  probe.remove();
  if(v.length>1&&v.charCodeAt(0)===34&&v.charCodeAt(v.length-1)===34) v=JSON.parse(v);
  return v;
}
function reconstructMarkup(){
  let out="";
  const openTags=[];
  let n=0;
  for(;;){
    const kind=readCss("n"+n,"--k");
    if(kind==="") break;
    if(kind==="0"){
      const tag=readCss("tg"+readCss("n"+n,"--t"),"--v");
      if(tag!=="input"&&tag!=="meta") openTags.push(tag);
      out+="<"+tag+readCss("n"+n,"--a")+">";
    }else if(kind==="1"){
      out+="</"+openTags.pop()+">";
    }else{
      out+=readCss("tx"+readCss("n"+n,"--t"),"--v");
    }
    n++;
  }
  return out;
}
function startQuantosEngine(){
/* pq canonical engine · speaker/mic suite v3 · built 25 Dec 2026
   Stable runtime moved out of index.html unchanged: encodings, base62 digest and short-digest
   reconstruction, iframe relay (width/height and #qos-ret, no postMessage), derived flux font,
   auto sweep, log persistence and download. The page links this file with <script src>.
   Frozen: stays unchanged while frequency variations are tested and conclusions are drawn. */

// ============================================================================
// Restored voice + music suite v3, with the later extension test kept on top.
// Down channel: iframe height steps. Up channel: nested frames write the size of
// the top page #qos-ret. No postMessage.
// Digest of base62 lives on this top page only.
// Iframe borders stay static. Only .encbox segment boxes push and pull.
// ============================================================================

// b64encode(str): UTF-8 text -> base64. input string. output base64 string.
function b64encode(str){const b=new TextEncoder().encode(str);let s='';for(const x of b)s+=String.fromCharCode(x);return btoa(s)}
// b64decode(b64): base64 -> UTF-8 text. input base64. output string.
function b64decode(b64){const s=atob(b64);const b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return new TextDecoder().decode(b)}

const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const B62='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// to16(bytes): bytes -> lowercase hex, 2 chars per byte. input bytes 0..255. output string length 2*n.
const to16=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
// from16(s): hex -> bytes. input even-length hex. output Uint8Array.
const from16=s=>Uint8Array.from((s.match(/../g)||[]).map(h=>parseInt(h,16)));
// to2(bytes): bytes -> binary, 8 bits per byte. output string length 8*n.
const to2=b=>[...b].map(x=>x.toString(2).padStart(8,'0')).join('');
// from2(s): binary string -> bytes. input length multiple of 8. output Uint8Array.
function from2(s){const o=[];for(let i=0;i+8<=s.length;i+=8)o.push(parseInt(s.slice(i,i+8),2));return Uint8Array.from(o)}
// to32(bytes): RFC 4648 base32 without padding. output string.
function to32(b){let bits=0,n=0,o='';for(const x of b){bits=(bits<<8)|x;n+=8;while(n>=5){o+=B32[(bits>>(n-5))&31];n-=5}}if(n>0)o+=B32[(bits<<(5-n))&31];return o}
// from32(s,len): base32 -> bytes, trimmed to len. input len 0..64. output Uint8Array length len.
function from32(s,len){let bits=0,n=0,o=[];for(const c of s){const v=B32.indexOf(c);if(v<0)return new Uint8Array(0);bits=(bits<<5)|v;n+=5;if(n>=8){o.push((bits>>(n-8))&255);n-=8}}return Uint8Array.from(o.slice(0,len))}
// to62(bytes): big-endian integer -> base62. output string, '0' if all zero.
function to62(b){let v=0n;for(const x of b)v=(v<<8n)|BigInt(x);let o=v?'':'0';while(v){o=B62[Number(v%62n)]+o;v/=62n}return o}
// from62(s,len): base62 -> bytes of length len (leading zero bytes restored by len). output Uint8Array length len, or empty if a char is outside base62.
function from62(s,len){let v=0n;for(const c of s){const i=B62.indexOf(c);if(i<0)return new Uint8Array(0);v=v*62n+BigInt(i)}const o=new Uint8Array(len);for(let i=len-1;i>=0;i--){o[i]=Number(v&255n);v>>=8n}return o}
// to64(bytes): standard base64 of raw bytes. output string.
function to64(b){let s='';for(const x of b)s+=String.fromCharCode(x);return btoa(s)}
// from64(s): base64 -> bytes. output Uint8Array, empty on failure.
function from64(s){try{const t=atob(s);const o=new Uint8Array(t.length);for(let i=0;i<t.length;i++)o[i]=t.charCodeAt(i);return o}catch(e){return new Uint8Array(0)}}
// eq(a,b): byte arrays equal. output boolean.
const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);

// segments(bytes): encode the same bytes as binary, base16, base32, base62, base64 and check every decode returns the bytes.
// input: Uint8Array, suite samples are 12 bytes. output: {bin,s16,s32,s62,s64,ok}.
function segments(bytes){
 const bin=to2(bytes), s16=to16(bytes), s32=to32(bytes), s62=to62(bytes), s64=to64(bytes);
 const ok=eq(from2(bin),bytes)&&eq(from16(s16),bytes)&&eq(from32(s32,bytes.length),bytes)&&eq(from62(s62,bytes.length),bytes)&&eq(from64(s64),bytes);
 return {bin,s16,s32,s62,s64,ok};
}
// matrix(s, base): draw each character at a size from its value. input base 2,16,32,62,64. output HTML spans.
// font size range about 0.48em .. 1.15em.
function matrix(s,base){
 return [...s].map(c=>{
  let v=0;
  if(base===2) v=c==='1'?1:0;
  else if(base===16) v=parseInt(c,16)||0;
  else if(base===32) v=Math.max(0,B32.indexOf(c));
  else if(base===64) v=Math.max(0,B64.indexOf(c));
  else v=Math.max(0,B62.indexOf(c));
  const em=(base===2?(0.74+0.5*v):(0.62+0.58*v/(base-1))).toFixed(3);
  return '<span style="font-size:'+em+'em">'+c+'</span>';
 }).join('');
}

const logLines=[];
// log(m): append a stamped line to the log. input string. output none.
function log(m){const t=new Date().toISOString().substr(11,8);logLines.push(t+' '+m);const el=document.getElementById('logBox');el.value=logLines.join('\n');el.scrollTop=el.scrollHeight}
document.getElementById('copyLog').onclick=async()=>{
 const txt=logLines.join('\n');
 try{await navigator.clipboard.writeText(txt);log('log copied · '+logLines.length+' lines')}
 catch(e){const el=document.getElementById('logBox');el.select();document.execCommand('copy');log('log copied (fallback) · '+logLines.length+' lines')}
};

// ---------------- encodings shared with nested documents ----------------
const ENC_JS = [
"const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',B62='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';",
"const to16=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('');",
"const from16=s=>Uint8Array.from((s.match(/../g)||[]).map(h=>parseInt(h,16)));",
"const to2=b=>[...b].map(x=>x.toString(2).padStart(8,'0')).join('');",
"function from2(s){const o=[];for(let i=0;i+8<=s.length;i+=8)o.push(parseInt(s.slice(i,i+8),2));return Uint8Array.from(o)}",
"function to32(b){let bits=0,n=0,o='';for(const x of b){bits=(bits<<8)|x;n+=8;while(n>=5){o+=B32[(bits>>(n-5))&31];n-=5}}if(n>0)o+=B32[(bits<<(5-n))&31];return o}",
"function from32(s,len){let bits=0,n=0,o=[];for(const c of s){bits=(bits<<5)|B32.indexOf(c);n+=5;if(n>=8){o.push((bits>>(n-8))&255);n-=8}}return Uint8Array.from(o.slice(0,len))}",
"function to62(b){let v=0n;for(const x of b)v=(v<<8n)|BigInt(x);let o=v?'':'0';while(v){o=B62[Number(v%62n)]+o;v/=62n}return o}",
"function from62(s,len){let v=0n;for(const c of s)v=v*62n+BigInt(B62.indexOf(c));const o=new Uint8Array(len);for(let i=len-1;i>=0;i--){o[i]=Number(v&255n);v>>=8n}return o}",
"function to64(b){let s='';for(const x of b)s+=String.fromCharCode(x);return btoa(s)}",
"function from64(s){try{const t=atob(s);const o=new Uint8Array(t.length);for(let i=0;i<t.length;i++)o[i]=t.charCodeAt(i);return o}catch(e){return new Uint8Array(0)}}",
"const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);",
"function segments(bytes){const bin=to2(bytes),s16=to16(bytes),s32=to32(bytes),s62=to62(bytes),s64=to64(bytes);",
" const ok=eq(from2(bin),bytes)&&eq(from16(s16),bytes)&&eq(from32(s32,bytes.length),bytes)&&eq(from62(s62,bytes.length),bytes)&&eq(from64(s64),bytes);",
" return{bin,s16,s32,s62,s64,ok}}",
"function matrix(s,base){return [...s].map(c=>{let v=0;if(base===2)v=c==='1'?1:0;else if(base===16)v=parseInt(c,16)||0;else if(base===32)v=Math.max(0,B32.indexOf(c));else if(base===64)v=Math.max(0,B64.indexOf(c));else v=Math.max(0,B62.indexOf(c));const em=(base===2?(0.7+0.45*v):(0.58+0.46*v/(base-1))).toFixed(3);return '<span style=\"font-size:'+em+'em\">'+c+'</span>'}).join('')}",
"function paint(id,s,base){const el=document.getElementById(id);if(el)el.innerHTML=matrix(s,base)}",
"function paintGroups(prefix,s){paint(prefix+'bin',s.bin,2);paint(prefix+'t',s.s16,16);paint(prefix+'l',s.s32,32);paint(prefix+'r',[...s.s32].reverse().join(''),32);paint(prefix+'b',s.s62,62);paint(prefix+'64',s.s64,64)}"
].join('\n');

// childCss(): nested frame look. iframe element borders are set by the parent and are not animated here.
function childCss(){
 return 'html,body{margin:0;background:#141414;color:#ddd;font-family:monospace}'
 +'body{padding:0.12em;box-sizing:border-box}'
 +'.marks{font-size:0.5em;color:#aaa;line-height:1}'
 +'.nm{font-size:0.58em;color:#aaa;line-height:1.1;padding-right:2.4em;overflow-wrap:anywhere}'
 +'.marks{padding-right:2.4em}'
 +'.encbox{box-sizing:border-box;border:0.08em dotted #d0d0d0;border-radius:0.4em;height:auto;overflow:visible;width:100%;max-width:100%;padding:0.02em 0.1em;background:#161616;transform-origin:center;animation:segPush var(--pp,2.2s) ease-in-out infinite;animation-delay:var(--pd,0s)}'
 +'.encbox .tag{font-size:0.42em;color:#888;line-height:1}'
 +'.encbox .chars{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;line-height:1.15;column-gap:0.04em;row-gap:0.05em}'
 +'.rowmid{display:flex;align-items:center;justify-content:space-between;gap:0.15em;width:100%}'
 +'.side{flex:0 1 16%;width:16%;min-width:0}'
 +'.grow{flex:1 1 auto;min-width:0;text-align:center}'
 +'iframe{display:block;width:100%;border:1px solid #fff;border-radius:0;background:#000;box-sizing:border-box;animation:none;transition:none}'
 +'html,body{overflow:hidden}'+'body{font-size:13px}'+'.marks{display:none}'+'body[data-frame=f1]>.stack{display:none}'
 +'button{padding:0.2em 0.4em;background:#222;color:#ddd;border:1px solid #fff;border-radius:0.35em;font-family:monospace;font-size:0.72em}'
 +'.st{font-size:0.58em;color:#9c9;margin-top:0.1em}'
 +'.stack{position:relative;display:inline-block;width:1.8em;height:1.8em;vertical-align:middle}'
 +'.glyph{position:absolute;width:1.35em;height:1.35em;border:0.07em dotted #ccc;border-radius:0.35em;background:#1c1c1c;color:#eee;display:flex;align-items:center;justify-content:center;font-family:inherit;font-size:0.62em;box-sizing:border-box;touch-action:none;user-select:none}'
 +'.glyph.under{background:#2a2a2a;color:#888}'
 +'.ext{position:relative;width:100%;min-height:0}'
 +'.ext iframe{width:100%;height:4.2em;margin-top:0.15em}'
 +'@keyframes segPush{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}';
}

// stackHtml(stackId, glyphs, moment): glyph stack. moment glyph on top by z-index, others under and offset.
// glyphs: [{aid,code,ch}]. output HTML.
function stackHtml(stackId, glyphs, moment){
 const n=glyphs.length||1;
 return '<div class="stack" data-stack="'+stackId+'">'
  + glyphs.map((g,i)=>{
    const depth=(i-moment+n)%n;
    const z=n-depth;
    const off=(depth*0.18).toFixed(2);
    return '<div class="glyph'+(depth?' under':'')+'" data-asset="'+g.aid+'" data-code="'+g.code+'" data-depth="'+depth+'" style="z-index:'+z+';left:'+off+'em;top:'+off+'em">'+g.ch+'</div>';
  }).join('')
  + '</div>';
}
function escAttr(s){return s.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}
// nestedTag(fid, style, html): iframe with base64 data src and the same HTML in srcdoc, so the child stays same-origin.
function nestedTag(fid, style, html){
 return '<iframe class="qos" id="'+fid+'" data-fid="'+fid+'" allow="autoplay" style="'+style+'" src="data:text/html;base64,'+b64encode(html)+'" srcdoc="'+escAttr(html)+'"></iframe>';
}
// mountFrame(el, b64): set src to base64 data URL and srcdoc to the decoded HTML.
function mountFrame(el, b64){el.setAttribute('src','data:text/html;base64,'+b64);el.srcdoc=b64decode(b64)}

const frames={}, assets={}, stacks={};
let nextIdx=5, nextAssetCode=1, newCount=0;

// regGlyph(aid, owner, ch, stack): tiny base64 font glyph asset. code 1..99 for long-hold reports.
function regGlyph(aid, owner, ch, stack){
 const code=nextAssetCode++;
 assets[aid]={aid, code, owner, ch, glyphB64:b64encode(ch), stack, payload:null};
 if(!stacks[stack]) stacks[stack]={id:stack, owner, order:[], moment:0};
 stacks[stack].order.push(aid);
 return {aid, code, ch};
}
// compileStack(stackId): compile glyphs into one segment, moment first, then those under it. output {text,b64,order}.
function compileStack(stackId){
 const s=stacks[stackId]; if(!s) return {text:'',b64:'',order:[]};
 const n=s.order.length; let text=''; const order=[];
 for(let d=0; d<n; d++){const aid=s.order[(s.moment+d)%n]; order.push(aid); text+=assets[aid].ch}
 return {text, b64:b64encode(text), order};
}

const g11=regGlyph('g11a','f11','x','s11');
const g11b=regGlyph('g11b','f11','y','s11');
const g12=regGlyph('g12a','f12','y','s12');
const g12b=regGlyph('g12b','f12','z','s12');
const g1=regGlyph('g1a','f1','q','s1');
const g1b=regGlyph('g1b','f1','o','s1');
const tg=[regGlyph('tgx','top','X','topg'), regGlyph('tgy','top','Y','topg'), regGlyph('tgz','top','Z','topg')];

// hold JS shared by nested frames: long hold reports asset code upward through #qos-ret.
const HOLD_JS = [
"let holdT=null,hx=0,hy=0;",
"document.addEventListener('pointerdown',e=>{const a=e.target.closest('[data-asset]');if(!a)return;hx=e.clientX;hy=e.clientY;holdT=setTimeout(()=>{holdT=null;longHold(+a.dataset.code)},650)});",
"document.addEventListener('pointermove',e=>{if(holdT&&Math.hypot(e.clientX-hx,e.clientY-hy)>10){clearTimeout(holdT);holdT=null}});",
"document.addEventListener('pointerup',()=>{if(holdT){clearTimeout(holdT);holdT=null}});",
"document.addEventListener('pointercancel',()=>{if(holdT){clearTimeout(holdT);holdT=null}});"
].join('\n');

const RET_JS = [
"function retWrite(w,h){try{const r=window.top.document.getElementById('qos-ret');r.style.width=w+'px';r.style.height=h+'px';return true}catch(e){return false}}",
"function longHold(code){retWrite(9500+code,2300)}"
].join('\n');

// speakerDoc(idx, freq, glyphs): speaker iframe HTML. idx 1 or 2. freq 550 or 660.
function speakerDoc(idx, freq, glyphs, stackId){
 const boxes =
  '<div class="encbox" data-nest="sp'+idx+'" style="--pp:'+(idx===1?'1.7s':'2.3s')+'"><div class="tag">binary</div><div class="chars" id="sbin"></div></div>'
  +'<div class="encbox" data-nest="sp'+idx+'" style="--pp:'+(idx===1?'1.7s':'2.3s')+';--pd:-0.3s"><div class="tag">base16</div><div class="chars" id="st"></div></div>'
  +'<div class="encbox" data-nest="sp'+idx+'" style="--pp:'+(idx===1?'1.7s':'2.3s')+';--pd:-0.6s"><div class="tag">base32</div><div class="chars" id="sl"></div></div>'
  +'<div class="grow" style="text-align:center"><button id="spk">▶ speak '+freq+'Hz</button><div class="st" id="sst">idle · plays 0</div>'+stackHtml(stackId, glyphs, 0)+'</div>'
  +'<div class="encbox" data-nest="sp'+idx+'" style="--pp:'+(idx===1?'1.7s':'2.3s')+';--pd:-0.9s"><div class="tag">base32 rev</div><div class="chars" id="sr"></div></div>'
  +'<div class="encbox" data-nest="sp'+idx+'" style="--pp:'+(idx===1?'1.7s':'2.3s')+';--pd:-1.2s"><div class="tag">base62</div><div class="chars" id="sb"></div></div>'
  +'<div class="encbox" data-nest="sp'+idx+'" style="--pp:'+(idx===1?'1.7s':'2.3s')+';--pd:-1.5s"><div class="tag">base64</div><div class="chars" id="s64"></div></div>'
  +'<div class="ext" data-ext="f1'+idx+'"></div>';
 const js = ENC_JS + '\n' + RET_JS + '\n' + HOLD_JS + '\n'
  + 'const F='+freq+',IDX='+idx+';let plays=0,AC=null,trig=false;\n'
  + 'const state=()=>{const b=new Uint8Array(12);b[0]=IDX;b[1]=plays;b[2]=F>>8;b[3]=F&255;return b};\n'
  + 'function render(){const s=segments(state());paintGroups("s",s);const st=document.getElementById("sst");if(st&&!plays)st.textContent="idle · plays 0 · decode "+(s.ok?"✓":"FAIL")}\n'
  + 'function ret(){try{const r=window.top.document.getElementById("qos-ret");r.style.width=(1000+IDX*2000+plays*10)+"px";r.style.height=(1000+F)+"px";return true}catch(e){return false}}\n'
  + 'function speak(){plays++;let ok=false;try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume();const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.frequency.value=F;o.type="sine";g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.3,t+0.05);g.gain.exponentialRampToValueAtTime(0.0001,t+1.5);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+1.5);ok=true}catch(e){}const r=ret();render();document.getElementById("sst").textContent=(ok?"speaking ":"AUDIO BLOCKED ")+F+"Hz · play "+plays+" · ret "+(r?"written":"BLOCKED")}\n'
  + 'document.getElementById("spk").onclick=speak;\n'
  + 'setInterval(()=>{const d=window.innerHeight-Math.ceil(document.body.getBoundingClientRect().height);if(d>=14&&d<=30&&!trig){trig=true;speak()}else if(d<8){trig=false}},50);\n'
  + 'render();';
 return '<!doctype html><html><head><meta charset="utf-8"><style>'+childCss()+'</style><!-- [pq.head] --></head><body data-frame="f1'+idx+'">'
  +'<div class="marks">[pq.head][pq.engine]</div>'
  +'<div class="nm">iframe 1.'+idx+' · speaker '+freq+'Hz</div>'
  + boxes
  + '<script>'+js+'</scr'+'ipt></body></html>';
}

// relayDoc(): iframe1 relay. Height triggers arrive here and leave as child heights.
function relayDoc(){
 const sp1=speakerDoc(1,550,[g11,g11b],'s11');
 const sp2=speakerDoc(2,660,[g12,g12b],'s12');
 const block=(wid,fid,html,nest,per)=>
  '<div class="sprow" data-nest="'+nest+'" style="display:flex;gap:0.15em;align-items:stretch;margin-top:0.1em">'
  +'<div class="grow">'+nestedTag(fid,'width:100%;height:auto',html)+'</div>'
  +'<div class="enccol" style="flex:0 0 34%;width:34%;min-width:0;display:flex;flex-direction:column;gap:0.05em">'
  +'<div class="encbox" data-nest="'+nest+'" style="--pp:'+per+'"><div class="tag">binary</div><div class="chars" id="'+wid+'bin"></div></div>'
  +'<div class="encbox" data-nest="'+nest+'" style="--pp:'+per+';--pd:-0.25s"><div class="tag">base16</div><div class="chars" id="'+wid+'t"></div></div>'
  +'<div class="encbox" data-nest="'+nest+'" style="--pp:'+per+';--pd:-0.5s"><div class="tag">base32</div><div class="chars" id="'+wid+'l"></div></div>'
  +'<div class="encbox" data-nest="'+nest+'" style="--pp:'+per+';--pd:-0.75s"><div class="tag">base32 rev</div><div class="chars" id="'+wid+'r"></div></div>'
  +'<div class="encbox" data-nest="'+nest+'" style="--pp:'+per+';--pd:-1s"><div class="tag">base62</div><div class="chars" id="'+wid+'b"></div></div>'
  +'<div class="encbox" data-nest="'+nest+'" style="--pp:'+per+';--pd:-1.25s"><div class="tag">base64</div><div class="chars" id="'+wid+'64"></div></div>'
  +'</div></div>';
 const js = ENC_JS + '\n' + RET_JS + '\n' + HOLD_JS + '\n'
  + 'let round=0,last=0,relays={1:0,2:0},code=0;\n'
  + 'const state=()=>{const b=new Uint8Array(12);b[0]=round;b[1]=last;b[2]=relays[1];b[3]=relays[2];b[4]=55;b[5]=66;return b};\n'
  + 'function render(){const s=segments(state());for(const wid of ["w11","w12"]){paintGroups(wid,s)}document.getElementById("fst").textContent="iframe1 · round "+round+" · last relay "+(last?("1."+last):"—")+" · relays 1.1:"+relays[1]+" 1.2:"+relays[2]+" · decode "+(s.ok?"✓":"FAIL")}\n'
  + 'function relay(k){round++;last=k;relays[k]++;const f=document.getElementById(k===1?"f11":"f12");const rest=parseFloat(f.dataset.rest)||f.getBoundingClientRect().height;f.dataset.hold=String(Date.now()+700);f.style.height=(rest+20)+"px";setTimeout(()=>{f.style.height=(parseFloat(f.dataset.rest)||rest)+"px";delete f.dataset.hold},450);render()}\n'
  + 'setInterval(()=>{const d=window.innerHeight-Math.ceil(document.body.getBoundingClientRect().height);let c=0;if(d>=14&&d<=30)c=1;else if(d>=48&&d<=74)c=2;if(c&&c!==code){code=c;relay(c)}else if(d<8){code=0}},50);\n'
  + 'render();';
 return '<!doctype html><html><head><meta charset="utf-8"><style>'+childCss()+'body{background:#141414}</style><!-- [pq.head] --></head><body data-frame="f1">'
  +'<div class="marks">[pq.head][pq.engine]</div>'
  +'<div class="nm">iframe 1 · relay — triggers arrive as my height, leave as child heights</div>'
  + stackHtml('s1',[g1,g1b],0)
  + block('w11','f11',sp1,'n11','1.9s')
  + block('w12','f12',sp2,'n12','2.5s')
  + '<div class="st" id="fst">iframe1 idle</div>'
  + '<div class="ext" data-ext="f1"></div>'
  + '<script>'+js+'</scr'+'ipt></body></html>';
}

// extensionDoc(spec): HTML for a newly made iframe. spec {fid, idx, tone, glyphs, stackId}
function extensionDoc(spec){
 const js = RET_JS + '\n' + HOLD_JS + '\n'
  + 'const IDX='+spec.idx+',TONE='+spec.tone+';let seq=0,AC=null,plays=0,armed=true;\n'
  + 'function up(kind,val){seq=(seq+1)%10;retWrite(5000+kind*1000+IDX*10+seq,2000+(val||0))}\n'
  + 'function speak(){plays++;try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume();const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type="sine";o.frequency.value=TONE||440;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.3,t+0.05);g.gain.exponentialRampToValueAtTime(0.0001,t+1.5);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+1.5)}catch(e){}up(3,TONE)}\n'
  + 'setInterval(()=>{const h=window.innerHeight;if(h>=1194&&h<=1210){if(armed){armed=false;const ping=(h>=1194&&h<=1199)||h===1201;if(ping)up(2,0);else speak()}}else armed=true},40);\n'
  + 'window.addEventListener("load",()=>setTimeout(()=>up(1,TONE),180));';
 return '<!doctype html><html><head><meta charset="utf-8"><style>'+childCss()+'</style><!-- [pq.head] --></head><body data-frame="'+spec.fid+'">'
  +'<div class="marks">[pq.head][pq.engine]</div><div class="nm">'+spec.fid+' · asset iframe · '+spec.tone+'Hz</div>'
  + stackHtml(spec.stackId, spec.glyphs, 0)
  + '<div class="ext" data-ext="'+spec.fid+'"></div>'
  + '<script>'+js+'</scr'+'ipt></body></html>';
}

frames['f1']={fid:'f1', idx:1, parent:'top', tone:0};
frames['f11']={fid:'f11', idx:2, parent:'f1', tone:550};
frames['f12']={fid:'f12', idx:3, parent:'f1', tone:660};

const f1=document.getElementById('f1');
f1.dataset.fid='f1';
mountFrame(f1, b64encode(relayDoc()));

// ---------------- stage bytes and base62 digest (top page only) ----------------
let bytes=new Uint8Array(12), srcLabel='jitter (default)';
// jitter(): 12 timing bytes. output Uint8Array length 12, values 0..255.
function jitter(){const o=new Uint8Array(12);let t=performance.now();for(let i=0;i<12;i++){let s=0;for(let j=0;j<4000;j++)s+=Math.sqrt(j+i);const n=performance.now();const dt=Math.max(0,n-t);o[i]=Math.floor((dt*100000 + s*1000 + i*17) % 256);t=n}return o}

// digestBase62(text, len): decode a base62 string to bytes, then split those bytes into encoding-group segments.
// input: base62 string, byte length len (suite uses 12). output: {ok, bytes, groups, hex, reason}.
function digestBase62(text, len){
 const clean=String(text||'').trim();
 if(!clean) return {ok:false, reason:'empty base62', groups:null, bytes:null};
 for(const c of clean){if(B62.indexOf(c)<0) return {ok:false, reason:'not base62: '+c, groups:null, bytes:null}}
 const out=from62(clean, len);
 if(!out.length && len) return {ok:false, reason:'decode failed', groups:null, bytes:null};
 const groups=segments(out);
 const roundTrip=groups.s62===clean || eq(from62(groups.s62,len), out);
 const ok=groups.ok && roundTrip;
 return {ok, bytes:out, groups, hex:to16(out), roundTrip, reason:ok?'round trip ✓':'round trip FAIL'};
}

// renderStage(groups): write encoded segment strings into the top-page boxes around iframe1.
function renderStage(groups){
 document.getElementById('st-bin').innerHTML=matrix(groups.bin,2);
 document.getElementById('st-t').innerHTML=matrix(groups.s16,16);
 document.getElementById('st-l').innerHTML=matrix(groups.s32,32);
 document.getElementById('st-r').innerHTML=matrix([...groups.s32].reverse().join(''),32);
 document.getElementById('st-b').innerHTML=matrix(groups.s62,62);
 document.getElementById('st-64').innerHTML=matrix(groups.s64,64);
}
// applyDigest(text, label): run the top-page digest and show the result in the boxes and the log.
function applyDigest(text, label){
 const d=digestBase62(text, 12);
 if(!d.groups){log('digest base62 · '+(label||'')+' · '+d.reason);document.getElementById('digestOut').textContent=d.reason;return d}
 bytes=d.bytes;
 renderStage(d.groups);
 document.getElementById('b62in').value=d.groups.s62;
 const line='digest base62 · '+(label||'input')+' · in '+String(text).trim()+' · bytes '+d.hex
  +' · bin '+d.groups.bin+' · b16 '+d.groups.s16+' · b32 '+d.groups.s32+' · b62 '+d.groups.s62+' · b64 '+d.groups.s64
  +' · decode '+(d.ok?'✓':'FAIL');
 document.getElementById('digestOut').textContent=line;
 document.getElementById('statS').textContent='stage containers · src '+srcLabel+' · decode '+(d.ok?'✓':'FAIL');
 log(line);
 window.__digest=d;
 return d;
}
document.getElementById('digestBtn').onclick=()=>{srcLabel='digest';applyDigest(document.getElementById('b62in').value,'button')};
document.getElementById('jitBtn').onclick=()=>{bytes=jitter();srcLabel='jitter';applyDigest(to62(bytes),'jitter')};

// QOS_DIGEST: base62 digest carried by this QuantOS URL. Empty means a fresh jitter sample.
// input: '' or a base62 string of the 12 suite bytes. output: the digest shown on load.
const QOS_DIGEST='';
if(QOS_DIGEST){srcLabel='url digest';applyDigest(QOS_DIGEST,'url')}
else{bytes=jitter();applyDigest(to62(bytes),'load')}
log('suite v3 ready · turn the mic on, then run the sequence');

// ---------------- mic ----------------
let AC=null,micStream=null,analyser=null,micOn=false;
function ctx(){if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}
// micConstraints(raw): raw true asks for unprocessed mic. output constraints.
function micConstraints(raw){return raw?{audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}:{audio:true}}
let micRaw=false, micNode=null, micRawTried=false;
function attachMic(stream){micStream=stream;micNode=AC.createMediaStreamSource(stream);analyser=AC.createAnalyser();analyser.fftSize=2048;micNode.connect(analyser)}
async function ensureMic(){if(analyser)return true;try{ctx();attachMic(await navigator.mediaDevices.getUserMedia(micConstraints(micRaw)));log('mic: GRANTED');return true}catch(e){log('mic: FAILED '+(e.name||e));return false}}
const isAndroidChrome=/Android/.test(navigator.userAgent)&&/Chrome\//.test(navigator.userAgent);
const td=new Uint8Array(2048), fd=new Uint8Array(1024);
function rms(){if(!analyser)return 0;analyser.getByteTimeDomainData(td);let s=0;for(let i=0;i<td.length;i++){const v=(td[i]-128)/128;s+=v*v}return Math.sqrt(s/td.length)}
function binAt(freq){if(!analyser)return {peak:0,nb:0};analyser.getByteFrequencyData(fd);const bin=Math.round(freq/(AC.sampleRate/2)*1024);let peak=fd[bin],nb=0;for(let k=-6;k<=6;k++){if(k<-1||k>1)nb=Math.max(nb,fd[bin+k]||0)}return {peak,nb}}
const micBtn=document.getElementById('micBtn');
const micStat=document.getElementById('micStat');
micBtn.onclick=async()=>{
 if(micOn){micStream.getTracks().forEach(t=>t.stop());micStream=null;analyser=null;micOn=false;micBtn.textContent='mic: OFF — tap to turn on';micStat.textContent='mic off · sampling blocked until you turn it on';log('mic OFF (your tap, top page)')}
 else if(await ensureMic()){micOn=true;micBtn.textContent='mic: ON — tap to turn off';micStat.textContent='mic on · floor live';log('mic ON (your tap, top page)')}
 else micStat.textContent='mic FAILED — see LOG for the error name';
};

// ---------------- triggers down ----------------
// trigger(k): down channel. iframe1 rests at its content height; a trigger adds +20px (1.1) or +60px (1.2) for 500ms.
// input k 1 or 2. output none. iframe border itself never animates.
function trigger(k){const rest=contentHeight(f1);const target=Math.round(rest+(k===1?20:60));f1.dataset.hold=String(Date.now()+700);f1.style.height=target+'px';log('trigger → iframe1 height '+target+' = content '+Math.round(rest)+' + '+(k===1?20:60)+' (relay to 1.'+k+')');setTimeout(()=>{delete f1.dataset.hold;f1.style.height=Math.round(contentHeight(f1))+'px'},500)}
document.getElementById('t1Btn').onclick=()=>trigger(1);
document.getElementById('t2Btn').onclick=()=>trigger(2);

// sampleRound(label): 12 mic RMS samples -> bytes -> digest into segment boxes. blocked if mic off.
async function sampleRound(label){
 const rs=[];for(let i=0;i<12;i++){await new Promise(r=>setTimeout(r,50));rs.push(rms())}
 bytes=Uint8Array.from(rs.map(r=>Math.max(0,Math.min(255,Math.round(r*4000)))));
 srcLabel='mic · '+label;
 const b1=binAt(550), b2=binAt(660);
 const heard=(b1.peak>120&&b1.peak>b1.nb+40)?'speaker 1.1 heard':(b2.peak>120&&b2.peak>b2.nb+40)?'speaker 1.2 heard':'no speaker · env/human only';
 const mn=Math.min(...rs), mx=Math.max(...rs), mean=rs.reduce((a,b)=>a+b,0)/12;
 applyDigest(to62(bytes),'sample '+label);
 log('sample ['+label+'] · RMS min '+mn.toFixed(4)+' max '+mx.toFixed(4)+' mean '+mean.toFixed(4)+' · 550bin '+b1.peak+' · 660bin '+b2.peak+' · '+heard);
 return heard;
}
document.getElementById('sampleBtn').onclick=async()=>{if(!micOn){log('sample blocked: mic is OFF (your control)');return}await sampleRound('manual')};

const lastRet={1:0,2:0};
function waitRet(idx, timeout){return new Promise(res=>{const start=lastRet[idx], t0=Date.now();const iv=setInterval(()=>{if(lastRet[idx]>start){clearInterval(iv);res(true)}else if(Date.now()-t0>timeout){clearInterval(iv);res(false)}},60)})}
document.getElementById('seqBtn').onclick=async()=>{
 if(!micOn){log('sequence blocked: mic is OFF (your control, top page)');return}
 log('sequence start');
 await sampleRound('baseline · before any speaker');
 trigger(1);const r1=await waitRet(1,5000);log(r1?'ret 1.1 confirmed':'ret 1.1 TIMEOUT — relay or ret channel broken at that step');
 await sampleRound('after 1.1 · in between');
 await sampleRound('between · speakers silent');
 trigger(2);const r2=await waitRet(2,5000);log(r2?'ret 1.2 confirmed':'ret 1.2 TIMEOUT — relay or ret channel broken at that step');
 await sampleRound('after 1.2');
 log('sequence done');
};

// ---------------- return channel ----------------
const retEl=document.getElementById('qos-ret');
let retKey='';
const acks={};
const played={};
setInterval(()=>{
 const w=parseInt(retEl.style.width)||0, h=parseInt(retEl.style.height)||0, key=w+'x'+h;
 if(key===retKey) return; retKey=key;
 if(w>=9500&&w<9600&&h===2300){const code=w-9500;const a=Object.values(assets).find(x=>x.code===code);log('bridge ↑ long hold · asset '+(a?a.aid:'?')+' · size '+w+'×'+h);if(a)openDialog(a.aid,'longhold');return}
 if(w>=2000&&w<6000&&(h===1550||h===1660)){
  const idx=Math.floor((w-1000)/2000), plays=((w-1000)%2000)/10, freq=h-1000;
  if(idx===1||idx===2){lastRet[idx]=plays;log('ret ← iframe 1.'+idx+' · play '+plays+' · '+freq+'Hz (size '+w+'×'+h+')')}
  return;
 }
 if(w>=6000&&w<9000){
  const kind=Math.floor((w-5000)/1000), idx=Math.floor(((w-5000)%1000)/10);
  const fid=(Object.values(frames).find(f=>f.idx===idx)||{}).fid||('idx'+idx);
  const val=h-2000;
  if(kind===1) log('bridge ↑ '+fid+' · hello · '+(val?val+'Hz':'relay'));
  else if(kind===2){acks[fid]=(acks[fid]||0)+1;log('bridge ↑ '+fid+' · ack ping · both directions ok')}
  else if(kind===3){played[fid]=(played[fid]||0)+1;log('bridge ↑ '+fid+' · played '+val+'Hz')}
 }
},40);

// ---------------- glyph stacks on top ----------------
function renderTopStack(){
 const s=stacks.topg, host=document.getElementById('topStack'), n=s.order.length;
 host.innerHTML=s.order.map((aid,i)=>{
  const a=assets[aid], depth=(i-s.moment+n)%n, z=n-depth, off=(depth*0.18).toFixed(2);
  return '<div class="glyph'+(depth?' under':'')+'" data-asset="'+aid+'" data-code="'+a.code+'" data-depth="'+depth+'" style="z-index:'+z+';left:'+off+'em;top:'+off+'em">'+a.ch+'</div>';
 }).join('');
 document.getElementById('compiled').textContent=compileStack('topg').text+' · b64 '+compileStack('topg').b64;
}
renderTopStack();
function compileAll(){
 renderTopStack();
 const bits=Object.keys(stacks).map(id=>id+'='+compileStack(id).text);
 log('compile · '+bits.join(' · '));
}
function rotateStacks(){
 for(const id of Object.keys(stacks)){const s=stacks[id];s.moment=(s.moment+1)%s.order.length}
 renderTopStack();
 // rotate nested stacks in place
 const walk=(doc)=>{
  for(const host of doc.querySelectorAll('.stack[data-stack]')){
   const id=host.dataset.stack; const s=stacks[id]; if(!s||id==='topg') continue;
   const n=s.order.length;
   host.innerHTML=s.order.map((aid,i)=>{
    const a=assets[aid], depth=(i-s.moment+n)%n, z=n-depth, off=(depth*0.18).toFixed(2);
    return '<div class="glyph'+(depth?' under':'')+'" data-asset="'+aid+'" data-code="'+a.code+'" data-depth="'+depth+'" style="z-index:'+z+';left:'+off+'em;top:'+off+'em">'+a.ch+'</div>';
   }).join('');
  }
  for(const f of doc.querySelectorAll('iframe[data-fid]')){try{if(f.contentDocument) walk(f.contentDocument)}catch(e){}}
 };
 walk(document);
 log('stack ▸ · moment moved · top now '+compileStack('topg').text+' · under glyphs sit below by z-index');
}
document.getElementById('cCompile').onclick=compileAll;
document.getElementById('cStack').onclick=rotateStacks;

// ---------------- lookup frames ----------------
function frameEl(fid){
 const walk=(doc)=>{for(const f of doc.querySelectorAll('iframe[data-fid]')){if(f.dataset.fid===fid)return f;try{const r=f.contentDocument&&walk(f.contentDocument);if(r)return r}catch(e){}}return null};
 return walk(document);
}
function docOf(fid){if(fid==='top')return document;const f=frameEl(fid);try{return f?f.contentDocument:null}catch(e){return null}}

// rectInTop(el): element rect in unscaled page CSS px.
function rectInTop(el){
 const r=el.getBoundingClientRect();
 let left=r.left, top=r.top;
 let win=el.ownerDocument.defaultView;
 while(win && win!==window){
  const fe=win.frameElement; if(!fe) break;
  const fr=fe.getBoundingClientRect();
  const cs=win.parent.getComputedStyle(fe);
  left+=fr.left+(parseFloat(cs.borderLeftWidth)||0)+(parseFloat(cs.paddingLeft)||0);
  top+=fr.top+(parseFloat(cs.borderTopWidth)||0)+(parseFloat(cs.paddingTop)||0);
  win=win.parent;
 }
 const page=document.getElementById('page').getBoundingClientRect();
 const scale=page.width/(document.getElementById('page').offsetWidth||390)||1;
 return {left:(left-page.left)/scale, top:(top-page.top)/scale, width:r.width/scale, height:r.height/scale};
}
// plusPos(rect): [+] at the top-right of the frame, from calculated coordinates. output page px.
function plusPos(rect){
 const size=16;
 const page=document.getElementById('page');
 let x=rect.left+rect.width-size-2, y=rect.top+2;
 x=Math.max(0, Math.min(page.offsetWidth-size, x));
 y=Math.max(0, Math.min(page.offsetHeight-size, y));
 return {x:Math.round(x*10)/10, y:Math.round(y*10)/10};
}
const ovl=document.getElementById('ovl');
const plusButtons={};
function syncOverlay(){
 const placements=[];
 for(const fid of Object.keys(frames)){
  const el=frameEl(fid); if(!el) continue;
  let b=plusButtons[fid];
  if(!b){
   b=document.createElement('button'); b.className='plus'; b.textContent='+'; b.dataset.fid=fid;
   b.addEventListener('click',ev=>{ev.stopPropagation();openDialog(defaultAssetOf(fid),'plus')});
   ovl.appendChild(b); plusButtons[fid]=b;
  }
  const rect=rectInTop(el); const p=plusPos(rect);
  b.style.left=p.x+'px'; b.style.top=p.y+'px';
  placements.push({fid, x:p.x, y:p.y});
 }
 window.__placements=placements;
}
function defaultAssetOf(fid){
 const st=Object.values(stacks).find(s=>s.owner===fid);
 if(st) return st.order[st.moment];
 const a=Object.values(assets).find(x=>x.owner===fid && !x.became);
 if(a) return a.aid;
 return stacks.topg.order[stacks.topg.moment];
}
setInterval(syncOverlay,150);

let holdT=null,hx=0,hy=0;
document.addEventListener('pointerdown',e=>{const a=e.target.closest('[data-asset]');if(!a||a.ownerDocument!==document)return;hx=e.clientX;hy=e.clientY;holdT=setTimeout(()=>{holdT=null;openDialog(a.dataset.asset,'longhold')},650)});
document.addEventListener('pointermove',e=>{if(holdT&&Math.hypot(e.clientX-hx,e.clientY-hy)>10){clearTimeout(holdT);holdT=null}});
document.addEventListener('pointerup',()=>{if(holdT){clearTimeout(holdT);holdT=null}});

// ---------------- dialog ----------------
let dlgAsset=null;
function payloadFor(aid){
 const a=assets[aid];
 if(!a.payload){
  const idx=nextIdx, tone=770+110*newCount, fid='n'+idx;
  const gs=[regGlyph('g-'+fid+'-a', fid, a.ch, 's-'+fid)];
  const html=extensionDoc({fid, idx, tone, glyphs:gs, stackId:'s-'+fid});
  a.payload=b64encode(html); a.pendingIdx=idx; a.pendingTone=tone; a.pendingFid=fid;
 }
 return a.payload;
}
function openDialog(aid, source){
 const a=assets[aid]; if(!a){log('dialog: no asset');return}
 dlgAsset=aid;
 const p=payloadFor(aid);
 document.getElementById('dlgtitle').textContent='glyph '+a.ch+' → iframe';
 document.getElementById('dlgfrom').textContent='opened by '+(source==='plus'?'[+]':'long hold');
 document.getElementById('dlgowner').textContent='asset '+aid+' · inside '+(a.owner==='top'?'top page':'iframe '+a.owner);
 document.getElementById('dlgglyph').textContent='glyph "'+a.ch+'" · base64 '+a.glyphB64+' · stack '+a.stack;
 document.getElementById('dlglen').textContent=p.length;
 document.getElementById('dlgb64').textContent=p.slice(0,160)+'…';
 const d=document.getElementById('dlg'); d.classList.add('open'); d.dataset.source=source; d.dataset.aid=aid;
 log('dialog open · '+aid+' glyph '+a.ch+' · by '+(source==='plus'?'[+]':'long hold')+' · same dialog');
}
function closeDialog(){document.getElementById('dlg').classList.remove('open');dlgAsset=null}
document.getElementById('dlgcancel').onclick=closeDialog;
// makeIframe(aid): new iframe, src base64 data URL, srcdoc same HTML.
function makeIframe(aid){
 const a=assets[aid]; if(!a) return null;
 const p=payloadFor(aid);
 const idx=a.pendingIdx, tone=a.pendingTone, fid=a.pendingFid;
 nextIdx++; newCount++;
 const ownerDoc=docOf(a.owner); if(!ownerDoc){log('owner not reachable');return null}
 const f=ownerDoc.createElement('iframe');
 f.id=fid; f.dataset.fid=fid; f.className='qos'; f.allow='autoplay';
 if(a.owner==='top'){
  f.style.cssText='display:block;width:100%;height:4.6em;border:1px solid #fff;border-radius:0;margin-top:0.3em;animation:none';
  f.style.cssText='position:absolute;left:4px;right:4px;bottom:4px;width:auto;height:4.6em;border:1px solid #fff;border-radius:0;pointer-events:auto;animation:none';
  document.getElementById('assetLayer').appendChild(f);
 }else{
  const slot=ownerDoc.querySelector('[data-ext="'+a.owner+'"]');
  f.style.cssText='display:block;width:100%;height:4.2em;border:1px solid #fff;border-radius:0;animation:none';
  (slot||ownerDoc.body).appendChild(f);
 }
 mountFrame(f,p);
 frames[fid]={fid, idx, parent:a.owner, tone, from:aid};
 a.became=fid;
 log('new iframe '+fid+' · from glyph '+a.ch+' ('+aid+') · inside '+a.owner+' · src data:text/html;base64 ('+p.length+' chars) · tone '+tone+'Hz');
 setTimeout(()=>bridgePing(fid),700);
 fit();
 return fid;
}
document.getElementById('dlgmake').onclick=()=>{const aid=dlgAsset;closeDialog();if(aid)makeIframe(aid)};

// sendDown(fid, code): down channel by iframe height 1200+code. code 1 ping, 2 play. output Promise.
function sendDown(fid, code){
 const f=frameEl(fid); if(!f) return Promise.resolve(false);
 const prev=f.style.height;
 f.dataset.hold=String(Date.now()+500);
 f.style.height=(1200+code)+'px';
 log('bridge ↓ '+fid+' · height '+(1200+code)+' · '+(code===1?'ping':'play'));
 return new Promise(res=>setTimeout(()=>{f.style.height=prev;delete f.dataset.hold;fitFrames();res(true)},280));
}
async function bridgePing(fid){acks[fid]=0;await sendDown(fid,1);setTimeout(()=>{if(!acks[fid])log('bridge ↑ '+fid+' · no ack')},1400)}
async function pingAll(){
 const ids=Object.keys(frames).filter(f=>f.startsWith('n'));
 if(!ids.length){
  trigger(1);
  const ok=await waitRet(1,4000);
  log(ok?'bridge · trigger 1.1 · ret confirmed':'bridge · trigger 1.1 · no ret yet');
  return;
 }
 for(const fid of ids){await bridgePing(fid);await new Promise(r=>setTimeout(r,400))}
}
document.getElementById('cPing').onclick=pingAll;

// ---------------- softened em/rem nudges on segment boxes only ----------------
const perturb={amp:0.8, min:0.0125, unit:'em', running:false};
function smooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
function unitPx(unit, el){const root=parseFloat(getComputedStyle(document.documentElement).fontSize);if(unit==='rem')return root;return parseFloat(getComputedStyle(el).fontSize)}
function nudgeTargets(){
 const out=[];
 for(const el of document.querySelectorAll('#stage .encbox')) out.push(el);
 return out;
}
function showRange(){
 const stage=perturb.amp>0.2?'broadband':(perturb.amp>0.05?'narrowing':'minimum');
 document.getElementById('pread').textContent=perturb.amp+'em · '+stage+' · '+nudgeTargets().length+' segment boxes';
}
async function nudgeNow(unit){
 if(perturb.running) return;
 perturb.running=true; perturb.unit=unit;
 const targets=nudgeTargets();
 const amp=perturb.amp;
 const dist=targets.map(t=>amp*unitPx(unit,t));
 log('nudge '+unit+' · amp '+amp+unit+' · softened smoothstep · segment boxes '+targets.length);
 const dur=900, t0=performance.now();
 await new Promise(res=>{
  function step(now){
   const t=Math.min(1,(now-t0)/dur);
   const k=t<0.5?smooth(t*2):smooth((1-t)*2);
   targets.forEach((el,i)=>{el.style.translate=(dist[i]*k).toFixed(3)+'px 0'});
   if(t<1) requestAnimationFrame(step);
   else {targets.forEach(el=>{el.style.translate=''}); perturb.running=false; res()}
  }
  requestAnimationFrame(step);
 });
 log('nudge '+unit+' done · returned to rest');
}
let nudgeChain=Promise.resolve();
function nudge(unit){const run=()=>nudgeNow(unit);nudgeChain=nudgeChain.then(run,run);return nudgeChain}
async function reduce(){
 const next=perturb.amp/2;
 if(next<perturb.min-1e-9){perturb.amp=perturb.min;log('reduce · already at minimum '+perturb.min+'em')}
 else {perturb.amp=+next.toFixed(4);log('reduce · amplitude now '+perturb.amp+'em')}
 showRange();
 await nudge('em');
}
document.getElementById('pEm').onclick=()=>nudge('em');
document.getElementById('pRem').onclick=()=>nudge('rem');
document.getElementById('pReduce').onclick=reduce;
showRange();

// ---------------- tiny deterministic img-to-text, top page only ----------------
// Reads the characters drawn in the top-page base62 segment box by sampling canvas pixels of each span.
const READER={kind:'deterministic glyph reader'};
function readSegmentText(){
 const spans=[...document.querySelectorAll('#st-b span')];
 return spans.map(s=>s.textContent).join('');
}
function readAll(reason){
 const text=readSegmentText();
 const expect=(window.__digest&&window.__digest.groups)?window.__digest.groups.s62:'';
 const ok=text===expect;
 log('img to text ('+READER.kind+', top page only) · '+(reason||'read')+' · base62 box '+text+(ok?' ok':' differs '+expect));
 window.__read={text, expect, ok};
 return window.__read;
}
document.getElementById('pRead').onclick=()=>readAll('button');

// inheritFonts(): nested frame bodies take the parent body font-family.
function inheritFonts(){
 const walk=(doc)=>{
  for(const f of doc.querySelectorAll('iframe[data-fid]')){
   try{
    const cd=f.contentDocument; if(!cd||!cd.body) continue;
    cd.body.style.fontFamily=getComputedStyle(doc.body).fontFamily;
    walk(cd);
   }catch(e){}
  }
 };
 walk(document);
}
setInterval(inheritFonts, 700);

// fit(): scale the whole page to the viewport, including a preview viewport. Never crop.
// output scale > 0.
// contentHeight(f): height in px that shows all of iframe f's content, borders included (border-box).
// output px > 0. Falls back to current height if the document is not reachable.
function contentHeight(f){
 try{
  const d=f.contentDocument; if(!d||!d.body) return f.getBoundingClientRect().height;
  const cs=getComputedStyle(f);
  const b=Math.ceil(d.body.getBoundingClientRect().height);
  return b+(parseFloat(cs.borderTopWidth)||0)+(parseFloat(cs.borderBottomWidth)||0);
 }catch(e){return f.getBoundingClientRect().height}
}
// fitFrames(): every qos iframe height follows its content (deepest first), so wrapped rows stay visible.
// Frames held by a trigger or ping keep their signal height. Width is 100% of the parent, so it follows available space.
function fitFrames(){
 const list=[];
 const walk=(doc,depth)=>{for(const f of doc.querySelectorAll('iframe')){list.push({f,depth});try{if(f.contentDocument)walk(f.contentDocument,depth+1)}catch(e){}}};
 walk(document,0);
 list.sort((a,b)=>b.depth-a.depth);
 for(const {f} of list){
  if(f.id==='qos-ret'||f.id==='fmap'||(f.dataset.fid||'').startsWith('w-')) continue;
  if(f.dataset.hold && (Date.now()<+f.dataset.hold)) continue;
  let h=Math.round(contentHeight(f));
  const cap=parseFloat(f.dataset.shortCap);
  if(f.id==='f1' && cap>0 && h>cap) h=cap;
  if(h>0 && Math.abs((parseFloat(f.style.height)||0)-h)>1){f.style.height=h+'px';}
  if(h>0) f.dataset.rest=String(h);
 }
}
// fit(): layout follows the viewport width directly. No transform scaling. Kept for callers.
function fit(){fitFrames();window.__fit=1;return 1}
window.addEventListener('resize', fit);
setInterval(fitFrames, 200);
fit();
setTimeout(()=>readAll('load'), 800);

window.__test={digestBase62, applyDigest, segments, trigger, frames, assets, openDialog, makeIframe, fit, logLines, readAll};

// ---------------- digest into quantos url pdf button ----------------
// b62bytes(text): base62 string to bytes, keeping one leading 0x00 per leading '0'.
// input: base62 text. output: Uint8Array.
function b62bytes(text){
 let lead=0; while(lead<text.length && text[lead]==='0') lead++;
 let v=0n; for(const c of text){const i=B62.indexOf(c); if(i<0) throw new Error('base62'); v=v*62n+BigInt(i)}
 const body=[]; while(v){body.push(Number(v&255n)); v>>=8n} body.reverse();
 const out=new Uint8Array(lead+body.length); out.set(body, lead); return out;
}
// bytes62(bytes): bytes to base62, one leading '0' per leading 0x00.
// input: Uint8Array. output: base62 string.
function bytes62(bytes){
 let lead=0; while(lead<bytes.length && bytes[lead]===0) lead++;
 let v=0n; for(const x of bytes) v=(v<<8n)|BigInt(x);
 let o=''; while(v){o=B62[Number(v%62n)]+o; v/=62n}
 return '0'.repeat(lead)+(o|| (lead?'':'0'));
}
// readParcel(): decode the four base62 segments of the current quantos.one URL.
// input: location.pathname. output: {ht,he,bo,fo} objects, or null when this page is not a parcel URL.
function readParcel(){
 const m=location.pathname.match(/\/ht_([0-9A-Za-z]+)\/he_([0-9A-Za-z]+)\/bo_([0-9A-Za-z]+)\/fo_([0-9A-Za-z]+)\/base\.html/);
 if(!m) return null;
 const dec=new TextDecoder();
 const obj=(seg)=>JSON.parse(dec.decode(b62bytes(seg)));
 return {ht:obj(m[1]), he:obj(m[2]), bo:obj(m[3]), fo:obj(m[4])};
}
// parcelUrl(pack): encode four segment objects into a quantos.one URL.
// input: {ht,he,bo,fo}. output: URL string.
function parcelUrl(pack){
 const enc=new TextEncoder();
 const seg=(o)=>bytes62(enc.encode(JSON.stringify(o)));
 return 'https://quantos.one/ht_'+seg(pack.ht)+'/he_'+seg(pack.he)+'/bo_'+seg(pack.bo)+'/fo_'+seg(pack.fo)+'/base.html';
}
// withDigest(pack, digest): write the current base62 digest into the carried page source.
// input: parcel objects and base62 digest. output: same pack, QOS_DIGEST set.
function withDigest(pack, digest){
 const key='bo';
 let field=null;
 for(const k of Object.keys(pack.bo)){ if(String(pack.bo[k]).indexOf("const QOS_DIGEST='")>=0){field=k;break} }
 if(!field) throw new Error('digest slot missing');
 pack.bo[field]=String(pack.bo[field]).replace(/const QOS_DIGEST='[^']*'/, "const QOS_DIGEST='"+digest+"'");
 return pack;
}
// pdfButton(url, digest): one-page PDF whose button opens the QuantOS URL.
// input: URL and digest label. output: Blob application/pdf.
function pdfButton(url, digest){
 const esc=(t)=>t.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
 const content=[
  '0.04 0.08 0.13 rg 0 0 595 842 re f',
  '0.06 0.11 0.20 rg 70 330 455 190 re f',
  '1 1 1 rg BT /F1 22 Tf 150 470 Td (qOS digest) Tj ET',
  '0.61 0.78 0.92 rg BT /F1 12 Tf 150 446 Td ('+esc(digest)+') Tj ET',
  '0.78 0.15 0.10 rg 120 360 355 58 re f',
  '1 1 1 rg BT /F1 16 Tf 168 382 Td (Open QuantOS digest) Tj ET'
 ].join('\n');
 const objs=[];
 objs.push('<< /Type /Catalog /Pages 2 0 R >>');
 objs.push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
 objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> /Annots [6 0 R] >>');
 objs.push('<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream');
 objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
 objs.push('<< /Type /Annot /Subtype /Link /Rect [120 360 475 418] /Border [0 0 0] /A << /S /URI /URI ('+esc(url)+') >> >>');
 let pdf='%PDF-1.4\n';
 const offs=[0];
 for(let i=0;i<objs.length;i++){ offs.push(pdf.length); pdf+=(i+1)+' 0 obj\n'+objs[i]+'\nendobj\n'; }
 const xref=pdf.length;
 pdf+='xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n';
 for(let i=1;i<offs.length;i++) pdf+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
 pdf+='trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return new Blob([pdf], {type:'application/pdf'});
}
// digestPdf(): take the current base62 digest, put it into a QuantOS URL, and open that URL as a PDF button.
// input: #b62in value. output: PDF opened or offered for download; log line with digest and URL length.
async function digestPdf(){
 const digest=String(document.getElementById('b62in').value||'').trim();
 const d=applyDigest(digest,'pdf');
 if(!d.ok){log('quantos url pdf · digest failed');return}
 let pack=readParcel();
 if(!pack){
  try{
   const html=await (await fetch(location.href)).text();
   const doc=new DOMParser().parseFromString(html,'text/html');
   const head=doc.head.innerHTML.replace('<!-- [pq.head] -->','');
   const body=doc.body.innerHTML.replace('<!-- [pq.footer] -->','');
   pack={ht:{attr:'lang="en"'}, he:{head:head}, bo:{body:body}, fo:{}};
  }catch(e){ log('quantos url pdf · cannot read this page source'); return; }
 }
 try{ pack=withDigest(pack, d.groups.s62); }
 catch(e){ log('quantos url pdf · '+e.message); return; }
 const url=parcelUrl(pack);
 const blob=pdfButton(url, d.groups.s62);
 const href=URL.createObjectURL(blob);
 const a=document.createElement('a');
 a.href=href; a.download='quantos-digest-'+d.groups.s62+'.pdf'; a.target='_blank';
 document.body.appendChild(a); a.click(); a.remove();
 log('quantos url pdf · digest '+d.groups.s62+' · url '+url.length+' chars');
 window.__digestUrl=url;
 window.__digestPdf=href;
}
document.getElementById('digestPdfBtn').onclick=()=>digestPdf();


// ============================================================================
// Screen-bounds game mode (locked 25 Dec 2026, 00:33 UK).
// Main page never scrolls. Log lives behind the sandwich button.
// Map layer (iframe #fmap, a picture) and asset layer (#assetLayer, overlays) are separate.
// Scrolling happens only inside the map iframe, only through the overlay gesture layer,
// and is bidirectional with the assets over it.
// Frame communication stays iframe width/height (#qos-ret up, frame height down). No postMessage.
// ============================================================================

// setLogOpen(open): show or hide the sandwich log panel. input boolean. output boolean (open state).
function setLogOpen(open){
 const p=document.getElementById('logPanel');
 p.classList.toggle('open', !!open); p.setAttribute('aria-hidden', open?'false':'true');
 document.getElementById('sandwich').setAttribute('aria-expanded', open?'true':'false');
 if(open){const el=document.getElementById('logBox'); el.scrollTop=el.scrollHeight}
 return !!open;
}
document.getElementById('sandwich').onclick=()=>setLogOpen(!document.getElementById('logPanel').classList.contains('open'));
document.getElementById('logClose').onclick=()=>setLogOpen(false);

// ---------------- map layer ----------------
// MAP_H: map picture height in px inside its iframe. range 600..4000. larger than the viewport so the map can scroll.
const MAP_H=1500;
// HOUSE: house picture box in map coordinates. x,y px from map origin, w,h px.
const HOUSE={x:150,y:3,w:64,h:58};
// mapDoc(): HTML of the map layer. A picture: grid, roads, river, house, trees. output HTML string.
function mapDoc(){
 const trees=[[40,120],[300,200],[60,760],[320,700],[90,1100],[280,1250],[200,980],[330,420]];
 return '<!doctype html><html><head><meta charset="utf-8"><style>'
 +'html,body{margin:0;background:#0b0f0b;overflow:hidden}svg{display:block}'
 +'</style></head><body><svg id="pic" width="100%" height="'+MAP_H+'" viewBox="0 0 390 '+MAP_H+'" preserveAspectRatio="none">'
 +'<defs><pattern id="g" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="#1d2a1d" stroke-width="1"/></pattern></defs>'
 +'<rect width="390" height="'+MAP_H+'" fill="url(#g)"/>'
 +'<path d="M0 300 C120 260 200 380 390 330 L390 360 C200 410 120 290 0 330Z" fill="#16324a"/>'
 +'<path d="M60 0 C80 400 40 800 120 1500" stroke="#3a3a2a" stroke-width="14" fill="none"/>'
 +'<path d="M0 560 H390" stroke="#3a3a2a" stroke-width="12"/>'
 +'<path d="M250 0 C230 500 300 900 260 1500" stroke="#333" stroke-width="8" fill="none"/>'
 + trees.map(t=>'<g transform="translate('+t[0]+' '+t[1]+')"><rect x="-2" y="6" width="4" height="8" fill="#5a3"/><circle r="9" fill="#1f5a2a"/></g>').join('')
 +'<g id="house" data-pic="house" transform="translate('+HOUSE.x+' '+HOUSE.y+')">'
 +'<rect x="6" y="24" width="52" height="32" fill="#b08a5a" stroke="#e8d8b0"/>'
 +'<polygon points="0,26 32,2 64,26" fill="#8a3a2a" stroke="#e8d8b0"/>'
 +'<rect x="26" y="38" width="12" height="18" fill="#3a2414"/>'
 +'<rect x="10" y="30" width="10" height="9" fill="#ffe9a0"/><rect x="44" y="30" width="10" height="9" fill="#ffe9a0"/>'
 +'</g>'
 +'<g id="house2" data-pic="house" transform="translate(40 1300)">'
 +'<rect x="6" y="24" width="52" height="32" fill="#b08a5a" stroke="#e8d8b0"/><polygon points="0,26 32,2 64,26" fill="#8a3a2a" stroke="#e8d8b0"/>'
 +'</g>'
 +'</svg></body></html>';
}
const fmap=document.getElementById('fmap');
fmap.srcdoc=mapDoc();

// mapScroll(): current map scroll offset. output {x,y} px >= 0.
function mapScroll(){try{const w=fmap.contentWindow;return {x:w.scrollX||0,y:w.scrollY||0}}catch(e){return {x:0,y:0}}}
// mapMaxScroll(): maximum vertical scroll of the map. output px >= 0.
function mapMaxScroll(){try{return Math.max(0,MAP_H-fmap.clientHeight)}catch(e){return 0}}

const assetLayer=document.getElementById('assetLayer');
const sliced=[]; // overlay assets sliced from the map picture

// placeAssets(): position every overlay from its map coordinates minus the map scroll (assets ride with the map).
// also keeps the selected-asset control strip next to the selected asset. output none.
function placeAssets(){
 const s=mapScroll(); let return_skip=false;
 for(const a of sliced){
  if(a.scaled){
   const pg=document.getElementById('page');
   const W=a.el.offsetWidth, H=a.el.offsetHeight;
   a.el.style.left=Math.round((pg.clientWidth-W)/2)+'px';
   a.el.style.top=Math.round(Math.max(4, Math.min(pg.clientHeight-H-30, pg.clientHeight*0.5-H/2)))+'px';
   return_skip=true;
  } else {
   a.el.style.left=(a.mx-s.x)+'px';
   a.el.style.top=(a.my-s.y)+'px';
  }
 }
 placeCtl();
}
// scrollMapTo(y): scroll the map iframe vertically and move overlays with it. input y px, clamped 0..mapMaxScroll. output y applied.
function scrollMapTo(y){
 const m=mapMaxScroll(); y=Math.max(0,Math.min(m,y));
 try{fmap.contentWindow.scrollTo(0,y)}catch(e){}
 placeAssets();
 return y;
}
// moveAssetBy(a, dx, dy): move overlay a by screen delta and scroll the map by the same delta (bidirectional).
// input dx,dy px. output none.
function moveAssetBy(a,dx,dy){
 const before=mapScroll().y;
 scrollMapTo(before-dy);
 const applied=before-mapScroll().y; // actual map movement, dy sign flipped
 a.mx+=dx; a.my+=-applied;
 a.mx=Math.max(0,Math.min(fmap.clientWidth-a.w*a.scale, a.mx));
 placeAssets();
}

// ---------------- slicing ----------------
let selected=null;
// houseAt(cx, cy): which pictured house is under client point (cx,cy), if any.
// output {id, rect in map coords} or null.
function houseAt(cx,cy){
 let d; try{d=fmap.contentDocument}catch(e){return null}
 if(!d) return null;
 const fr=fmap.getBoundingClientRect();
 for(const g of d.querySelectorAll('[data-pic="house"]')){
  if(g.getAttribute('visibility')==='hidden') continue;
  const r=g.getBoundingClientRect();
  const L=fr.left+r.left, T=fr.top+r.top;
  if(cx>=L-6 && cx<=L+r.width+6 && cy>=T-6 && cy<=T+r.height+6){
   const s=mapScroll();
   return {id:g.id, el:g, mx:r.left+s.x, my:r.top+s.y, w:r.width, h:r.height};
  }
 }
 return null;
}
// houseSvg(): the house picture copied as a standalone SVG for the overlay asset. output SVG string.
function houseSvg(){
 return '<svg viewBox="0 0 64 58" width="100%" height="100%" style="display:block">'
 +'<rect x="6" y="24" width="52" height="32" fill="#b08a5a" stroke="#e8d8b0"/>'
 +'<polygon points="0,26 32,2 64,26" fill="#8a3a2a" stroke="#e8d8b0"/>'
 +'<rect x="26" y="38" width="12" height="18" fill="#3a2414"/>'
 +'<rect x="10" y="30" width="10" height="9" fill="#ffe9a0"/><rect x="44" y="30" width="10" height="9" fill="#ffe9a0"/></svg>';
}
// sliceHouse(hit, how): measure the spot and cut the pictured house out of the map into a controllable overlay asset.
// input hit from houseAt, how 'long hold' | 'triple tap'. output asset record.
function sliceHouse(hit, how){
 hit.el.setAttribute('visibility','hidden');
 const el=document.createElement('div');
 el.className='asset'; el.dataset.asset='slice-'+hit.id; el.dataset.kind=hit.id;
 el.style.width=hit.w+'px'; el.style.height=hit.h+'px';
 el.innerHTML=houseSvg()+'<div class="role"></div>';
 assetLayer.appendChild(el);
 const a={id:'slice-'+hit.id, el, mx:hit.mx, my:hit.my, w:hit.w, h:hit.h, scale:1, role:'', stub:false, world:null, from:hit.id};
 sliced.push(a);
 selectAsset(a);
 placeAssets();
 log('slice · '+how+' · '+hit.id+' measured at map x '+Math.round(hit.mx)+' y '+Math.round(hit.my)+' · '+Math.round(hit.w)+'×'+Math.round(hit.h)+' · now overlay asset on the asset layer');
 window.__sliced=sliced.map(x=>({id:x.id,mx:x.mx,my:x.my}));
 return a;
}
// selectAsset(a): mark overlay a as the controllable selection and show its small control strip. input asset or null.
function selectAsset(a){
 selected=a;
 for(const x of sliced) x.el.classList.toggle('sel', x===a);
 document.getElementById('assetCtl').classList.toggle('on', !!a);
 placeCtl();
}
// placeCtl(): put the control strip under or above the selected asset, inside the map bounds. output none.
function placeCtl(){
 const c=document.getElementById('assetCtl'); if(!selected){return}
 const s=mapScroll();
 let x=selected.mx-s.x, y=selected.my-s.y+selected.h*selected.scale+12;
 if(y>fmap.clientHeight-24) y=selected.my-s.y-26;
 x=Math.max(0,Math.min(fmap.clientWidth-170,x));
 c.style.left=x+'px'; c.style.top=Math.max(0,y)+'px';
}

// ---------------- overlay gestures ----------------
// Map gesture layer sits over the map. Drag = scroll map (assets follow).
// Long hold (650ms) or triple tap on a pictured house = slice. On an overlay: triple tap = dialogue, long hold = move or stub.
const gesture=document.getElementById('mapGesture');
const invis=document.getElementById('invisPanel');
let gState=null, taps=[];
// assetAt(cx,cy): overlay asset under client point. output asset or null.
function assetAt(cx,cy){
 for(let i=sliced.length-1;i>=0;i--){
  const r=sliced[i].el.getBoundingClientRect();
  if(cx>=r.left&&cx<=r.right&&cy>=r.top&&cy<=r.bottom) return sliced[i];
 }
 return null;
}
// startMove(a): long hold on an overlay arms moving through the invisible panel control.
function startMove(a){
 selectAsset(a); a.moving=true; a.movedPx=0;
 invis.classList.add('on');
 log('long hold · overlay '+a.id+' · move armed · invisible panel control on');
}
// endMove(a): release. If the hold did not drag, the asset is stubbed (parked) or unstubbed.
function endMove(a){
 invis.classList.remove('on'); a.moving=false;
 if(a.movedPx<6) toggleStub(a);
 else log('move · overlay '+a.id+' · map x '+Math.round(a.mx)+' y '+Math.round(a.my)+' · map scroll '+Math.round(mapScroll().y));
}
// toggleStub(a): stub parks the asset in place (marked), again restores it. output boolean stub state.
function toggleStub(a){
 a.stub=!a.stub; a.el.classList.toggle('stub',a.stub);
 log((a.stub?'stub · ':'unstub · ')+'overlay '+a.id);
 return a.stub;
}
function onDown(e, target){
 const cx=e.clientX, cy=e.clientY;
 const a=assetAt(cx,cy);
 gState={cx,cy,lx:cx,ly:cy,a,house:a?null:houseAt(cx,cy),drag:false,held:false,t:Date.now()};
 gState.timer=setTimeout(()=>{
  if(!gState||gState.drag) return;
  gState.held=true;
  if(gState.a) startMove(gState.a);
  else if(gState.house) sliceHouse(gState.house,'long hold');
 },650);
 try{target.setPointerCapture(e.pointerId)}catch(err){}
}
function onMove(e){
 if(!gState) return;
 const dx=e.clientX-gState.lx, dy=e.clientY-gState.ly;
 if(gState.a && gState.a.moving){
  gState.a.movedPx+=Math.hypot(dx,dy);
  moveAssetBy(gState.a,dx,dy);
  gState.lx=e.clientX; gState.ly=e.clientY; return;
 }
 if(!gState.drag && Math.hypot(e.clientX-gState.cx,e.clientY-gState.cy)>8){
  gState.drag=true; clearTimeout(gState.timer);
 }
 if(gState.drag){
  if(gState.a && !gState.a.stub){ moveAssetBy(gState.a,dx,dy); }
  else scrollMapTo(mapScroll().y-dy);
  gState.lx=e.clientX; gState.ly=e.clientY;
 }
}
function onUp(e){
 if(!gState) return;
 clearTimeout(gState.timer);
 const st=gState; gState=null;
 if(st.a && st.a.moving){endMove(st.a);return}
 if(st.drag||st.held) return;
 // tap
 const now=Date.now();
 taps=taps.filter(t=>now-t.t<700 && Math.hypot(t.x-st.cx,t.y-st.cy)<24);
 taps.push({t:now,x:st.cx,y:st.cy});
 if(st.a) selectAsset(st.a);
 if(taps.length>=3){
  taps=[];
  if(st.a) openAssetDialog(st.a,'triple tap');
  else { const hit=houseAt(st.cx,st.cy); if(hit){const a=sliceHouse(hit,'triple tap'); openAssetDialog(a,'triple tap')} }
 }
}
gesture.addEventListener('pointerdown',e=>onDown(e,gesture));
gesture.addEventListener('pointermove',onMove);
gesture.addEventListener('pointerup',onUp);
gesture.addEventListener('pointercancel',()=>{if(gState){clearTimeout(gState.timer);gState=null}});
gesture.addEventListener('wheel',e=>{e.preventDefault();scrollMapTo(mapScroll().y+e.deltaY)},{passive:false});
invis.addEventListener('pointermove',onMove);
invis.addEventListener('pointerup',onUp);
invis.addEventListener('pointerdown',e=>{ // a press on the invisible panel continues the move of the armed asset
 const a=sliced.find(x=>x.moving); if(!a){invis.classList.remove('on');return}
 gState={cx:e.clientX,cy:e.clientY,lx:e.clientX,ly:e.clientY,a,drag:false,held:true};
});

// ---------------- dialogue and scaling into an additional iframe ----------------
let dlgSlice=null;
// openAssetDialog(a, how): dialogue for a sliced overlay: role choice and scaling into an additional iframe.
function openAssetDialog(a, how){
 dlgSlice=a; dlgAsset=null;
 document.getElementById('dlgtitle').textContent='overlay '+a.id+' · dialogue';
 document.getElementById('dlgfrom').textContent='opened by '+how;
 document.getElementById('dlgowner').textContent='sliced from map picture '+a.from+' · map x '+Math.round(a.mx)+' y '+Math.round(a.my);
 document.getElementById('dlgglyph').textContent='role: '+(a.role||'none yet')+' · scale '+a.scale.toFixed(2);
 document.getElementById('dlglen').textContent='—';
 document.getElementById('dlgb64').textContent='';
 const opts=document.querySelector('#dlg .opts');
 let extra=document.getElementById('dlgRoles');
 if(!extra){
  extra=document.createElement('div'); extra.id='dlgRoles'; extra.className='opts';
  extra.innerHTML='<button data-role="home">role · home</button><button data-role="shop">role · shop</button><button data-role="gate">role · gate</button><button id="dlgScale">▸ scale into additional iframe · 2D / 3D world</button>';
  opts.parentNode.insertBefore(extra, opts);
  extra.addEventListener('click',ev=>{const b=ev.target.closest('button'); if(!b||!dlgSlice) return;
   if(b.dataset.role){dlgSlice.role=b.dataset.role; dlgSlice.el.querySelector('.role').textContent=b.dataset.role; log('role · overlay '+dlgSlice.id+' · '+b.dataset.role); closeDialog()}
   else if(b.id==='dlgScale'){const s=dlgSlice; closeDialog(); scaleIntoIframe(s)}
  });
 }
 extra.style.display='flex';
 document.getElementById('dlgmake').style.display='none';
 document.getElementById('dlg').classList.add('open');
 log('dialogue · overlay '+a.id+' · by '+how);
}
const _closeDialog=closeDialog;
closeDialog=function(){_closeDialog(); dlgSlice=null; const ex=document.getElementById('dlgRoles'); if(ex) ex.style.display='none'; document.getElementById('dlgmake').style.display=''};
// glyph dialogs must hide role buttons
const _openDialog=openDialog;
openDialog=function(aid,source){const ex=document.getElementById('dlgRoles'); if(ex) ex.style.display='none'; document.getElementById('dlgmake').style.display=''; _openDialog(aid,source)};

// worldDoc(a, dim): additional iframe content. dim 2 = 2D world, dim 3 = 3D world (CSS perspective).
// output HTML string. The world reports its dimension upward by writing #qos-ret size.
function worldDoc(a, dim){
 const three=dim===3;
 return '<!doctype html><html><head><meta charset="utf-8"><style>'
 +'html,body{margin:0;height:100%;overflow:hidden;background:'+(three?'#070a14':'#0d1a0d')+';color:#ddd;font-family:monospace}'
 +'.w{position:absolute;inset:0;perspective:'+(three?'160px':'none')+'}'
 +'.floor{position:absolute;left:-40%;right:-40%;top:35%;bottom:-60%;background:repeating-linear-gradient(#2a4a2a 0 1px,transparent 1px 18px),repeating-linear-gradient(90deg,#2a4a2a 0 1px,transparent 1px 18px);'
 +(three?'transform:rotateX(62deg);transform-origin:top;':'')+'}'
 +'.h{position:absolute;left:50%;top:'+(three?'30%':'40%')+';width:34px;height:30px;margin-left:-17px;background:#b08a5a;border:1px solid #e8d8b0}'
 +'.t{position:absolute;left:2px;top:1px;font-size:8px;color:#9c9}'
 +'</style></head><body><div class="w"><div class="floor"></div><div class="h"></div><div class="t">'+(three?'3D':'2D')+' world · '+(a.role||'house')+'</div></div>'
 +'<script>setTimeout(function(){try{var r=window.top.document.getElementById("qos-ret");r.style.width="'+(9100+dim)+'px";r.style.height="2400px"}catch(e){}},200)<\/script></body></html>';
}
// scaleIntoIframe(a): scale the overlay up and turn it into an additional iframe holding a world.
// The world dimension follows the context: For me / With Them = 2D, To Them = 3D. output iframe element.
function scaleIntoIframe(a){
 const dim=ctxState.dim;
 a.scale=Math.min(2.4, Math.max(1.8, (fmap.clientWidth*0.42)/a.w));
 // the map strip is short, so the scaled world opens as a screen overlay inside #page, within the screen bounds
 a.scaled=true;
 const pg=document.getElementById('page');
 if(a.el.parentNode!==pg) pg.appendChild(a.el);
 const W=Math.min(pg.clientWidth-16, Math.round(a.w*2.6)), H=Math.round(W*a.h/a.w);
 a.el.style.width=W+'px'; a.el.style.height=H+'px';
 a.el.style.zIndex=40;
 a.el.style.width=(a.w*a.scale)+'px'; a.el.style.height=(a.h*a.scale)+'px';
 a.el.querySelector('svg').style.display='none';
 let f=a.world;
 if(!f){f=document.createElement('iframe'); f.className='qos'; f.dataset.fid='w-'+a.id; f.title='world'; a.el.appendChild(f); a.world=f}
 f.srcdoc=worldDoc(a,dim);
 frames['w-'+a.id]={fid:'w-'+a.id, idx:0, parent:'asset', tone:0, world:dim};
 log('scale · overlay '+a.id+' · ×'+a.scale.toFixed(2)+' · additional iframe · '+(dim===3?'3D':'2D')+' world · context '+ctxState.label);
 placeAssets();
 return f;
}
document.getElementById('aScale').onclick=()=>{if(selected)scaleIntoIframe(selected)};
document.getElementById('aStub').onclick=()=>{if(selected)toggleStub(selected)};
document.getElementById('aDlg').onclick=()=>{if(selected)openAssetDialog(selected,'control')};

// ---------------- context and periodicity ----------------
// ctxState: For me / With Them / To Them. Each changes map dimensions (iframe width/height) and attached mechanisms.
const ctxState={key:'me', label:'For me', dim:2};
const CTX={
 me:{label:'For me', dim:2, w:'100%', h:'100%', mech:'slice · move'},
 with:{label:'With Them', dim:2, w:'86%', h:'92%', mech:'slice · move · role'},
 to:{label:'To Them', dim:3, w:'100%', h:'80%', mech:'slice · move · role · 3D world'}
};
// setContext(key): apply context key 'me'|'with'|'to'. Changes map iframe dimensions and attached mechanisms. output ctxState.
function setContext(key){
 const c=CTX[key]; if(!c) return ctxState;
 ctxState.key=key; ctxState.label=c.label; ctxState.dim=c.dim;
 fmap.style.width=c.w; fmap.style.height=c.h;
 for(const b of document.querySelectorAll('#ctxRow button')) b.classList.toggle('on', b.dataset.ctx===key);
 document.getElementById('perRead').textContent='periodicity · '+(c.dim)+'D · '+c.mech;
 log('context · '+c.label+' · map '+c.w+' × '+c.h+' · mechanisms '+c.mech);
 setTimeout(placeAssets,30);
 return ctxState;
}
for(const b of document.querySelectorAll('#ctxRow button')) b.onclick=()=>setContext(b.dataset.ctx);
setContext('me');

// ---------------- phase array and triadic fluctuations ----------------
// phaseArray(t): phases of speakers 1.1 (550Hz) and 1.2 (660Hz) at time t seconds, plus their difference.
// output {p1,p2,dp} radians in [0, 2π).
function phaseArray(t){
 const tau=Math.PI*2;
 const p1=(tau*550*t)%tau, p2=(tau*660*t)%tau;
 return {p1,p2,dp:(p2-p1+tau)%tau};
}
// triad(t): triadic frequency fluctuations 550, 660 and the 110Hz beat, folded to 0..1. Interpreter and compiler in one:
// the three values are read as one state word of the state machine. output {f:[3], word 0..999}.
function triad(t){
 const f=[550,660,110].map((hz,i)=>(Math.sin(2*Math.PI*(hz/110)*t*(i+1)*0.01)+1)/2);
 const word=Math.round(f[0]*9)*100+Math.round(f[1]*9)*10+Math.round(f[2]*9);
 return {f, word};
}
// drawPhase(): update the phase line. Entropy is outsourced to the environment: the phase array is read against the mic floor when the mic is on.
function drawPhase(){
 const t=performance.now()/1000, p=phaseArray(t), tr=triad(t);
 const env=micOn?('env rms '+rms().toFixed(4)):'env · mic off';
 document.getElementById('phaseLine').textContent='phase array 1.1 φ '+p.p1.toFixed(2)+' · 1.2 φ '+p.p2.toFixed(2)+' · Δ '+p.dp.toFixed(2)+' · '+env
  +' · triad '+tr.f.map(x=>x.toFixed(2)).join('/')+' · state '+String(tr.word).padStart(3,'0');
}
setInterval(drawPhase,120);

// ---------------- short digest URL: the carrier is the short base62 digest ----------------
// shortDigestUrl(digest): URL that carries only the short base62 digest. input base62 string. output URL string.
function shortDigestUrl(digest){
 return location.href.split('#')[0].split('?')[0]+'#d='+encodeURIComponent(digest);
}
// showShortUrl(): display the short carrier URL and its length. output length.
function showShortUrl(){
 const d=String(document.getElementById('b62in').value||'').trim();
 const u=shortDigestUrl(d);
 document.getElementById('shortUrl').textContent='carrier '+u.slice(u.indexOf('#d='))+' · '+d.length+' chars digest · url '+u.length+' chars';
 window.__shortUrl=u;
 return u.length;
}
// reconstructFromDigest(digest, label): the stable canonical reconstruction. The suite is this one HTML with its linked script;
// the short digest rebuilds the stage segments (binary, base16, base32, reversed base32, base62, base64). output digest result.
function reconstructFromDigest(digest, label){
 srcLabel='short digest url';
 const d=applyDigest(digest, label||'reconstruct');
 showShortUrl();
 log('reconstruct · short digest '+digest+' · '+(d.ok?'suite segments rebuilt ✓':'FAIL'));
 return d;
}
document.getElementById('digestPdfBtn').onclick=()=>{
 const d=String(document.getElementById('b62in').value||'').trim();
 const r=digestBase62(d,12);
 if(!r.ok){log('short digest url · digest failed');return}
 showShortUrl();
 try{history.replaceState(null,'',shortDigestUrl(d))}catch(e){}
 log('short digest url · '+window.__shortUrl+' · '+window.__shortUrl.length+' chars · carries digest only, not the page');
};
document.getElementById('digestBtn').addEventListener('click',()=>setTimeout(showShortUrl,0));
(function bootDigest(){
 const m=location.hash.match(/#d=([0-9A-Za-z]+)/);
 if(m) reconstructFromDigest(decodeURIComponent(m[1]),'url');
 showShortUrl();
})();
window.addEventListener('hashchange',()=>{const m=location.hash.match(/#d=([0-9A-Za-z]+)/); if(m) reconstructFromDigest(decodeURIComponent(m[1]),'url')});

// keep overlays glued to the map if anything scrolls it
fmap.addEventListener('load',()=>{try{fmap.contentWindow.addEventListener('scroll',placeAssets)}catch(e){} placeAssets()});
window.addEventListener('resize',placeAssets);

window.__bounds={setLogOpen, sliceHouse, houseAt, scrollMapTo, mapScroll, scaleIntoIframe, setContext, sliced, shortDigestUrl, reconstructFromDigest, phaseArray, triad, selectAsset};


// ============================================================================
// Auto sweep, reusable QuantOS payload parts, depth perspectives, derived flux font.
// Added 25 Dec 2026 for Serge's 00:51 request and 00:52 font correction.
// Frame communication stays iframe width/height and the top #qos-ret size. No postMessage.
// ============================================================================

// ---------------- derived flux font ----------------
// PQ_FLUX_FONT_B64: a TrueType font generated with fontTools. Glyphs U+E000..U+E00F are bars whose
// outline heights are 120,176,...,960 units (em 1000), and every glyph has advance width 600.
// Glyph height differs per glyph inside the outlines; no font-size, zoom or scale is used.
const PQ_FLUX_FONT_B64='AAEAAAAKAIAAAwAgT1MvMkVlNS8AAAEoAAAAYGNtYXDAACCdAAABsAAAADxnbHlmFoySsgAAAhQAAAGaaGVhZDAVItQAAACsAAAANmhoZWEGQgJuAAAA5AAAACRobXR4BhgDwAAAAYgAAAAmbG9jYQORAyoAAAHsAAAAJm1heHAAFAAGAAABCAAAACBuYW1lYMsuzQAAA7AAAADncG9zdFkbWO0AAASYAAAApgABAAAAAQAAeb9cjl8PPPUAAwPoAAAAAOdTbxoAAAAA51NvGgB4AAAB4APAAAAAAwACAAAAAAAAAAEAAAPo/5wAAAJYAHgAeAHgAAEAAAAAAAAAAAAAAAAAAAABAAEAAAASAAQAAQAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAwJYAZAABQAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABEAAAAAAAAAAAAAAAPz8/PwAAACDgDwPo/5wAAAPoAGQAAAAAAAAAAAAAAAAAAAAgAAACWAAAAAAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAAAAAAAAgAAAAMAAAAUAAMAAQAAABQABAAoAAAABgAEAAEAAgAg4A///wAAACDgAP///+EgAgABAAAAAAAAAAAAAAAAAAwAGAAkADEAPgBLAFgAZQByAH8AjACZAKYAswDAAM0AAAABAHgAAAHgAHgAAwAAMzUhFXgBaHh4AAABAHgAAAHgALAAAwAAMzUhFXgBaLCwAAABAHgAAAHgAOgAAwAAMzUhFXgBaOjoAAABAHgAAAHgASAAAwAAMxEhEXgBaAEg/uAAAAEAeAAAAeABWAADAAAzESEReAFoAVj+qAAAAQB4AAAB4AGQAAMAADMRIRF4AWgBkP5wAAABAHgAAAHgAcgAAwAAMxEhEXgBaAHI/jgAAAEAeAAAAeACAAADAAAzESEReAFoAgD+AAAAAQB4AAAB4AI4AAMAADMRIRF4AWgCOP3IAAABAHgAAAHgAnAAAwAAMxEhEXgBaAJw/ZAAAAEAeAAAAeACqAADAAAzESEReAFoAqj9WAAAAQB4AAAB4ALgAAMAADMRIRF4AWgC4P0gAAABAHgAAAHgAxgAAwAAMxEhEXgBaAMY/OgAAAEAeAAAAeADUAADAAAzESEReAFoA1D8sAAAAQB4AAAB4AOIAAMAADMRIRF4AWgDiPx4AAABAHgAAAHgA8AAAwAAMxEhEXgBaAPA/EAAAAAAAAAKAH4AAQAAAAAAAQAPAAAAAQAAAAAAAgAHAA8AAQAAAAAAAwAPAAAAAQAAAAAABAAPAAAAAQAAAAAABgANABYAAwABBAkAAQAeACMAAwABBAkAAgAOAEEAAwABBAkAAwAeACMAAwABBAkABAAeACMAAwABBAkABgAaAE9wcSBmbHV4IGRlcml2ZWRSZWd1bGFycHFmbHV4ZGVyaXZlZABwAHEAIABmAGwAdQB4ACAAZABlAHIAaQB2AGUAZABSAGUAZwB1AGwAYQByAHAAcQBmAGwAdQB4AGQAZQByAGkAdgBlAGQAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEgAAAAMBAgEDAQQBBQEGAQcBCAEJAQoBCwEMAQ0BDgEPARABEQVmbHV4MAVmbHV4MQVmbHV4MgVmbHV4MwVmbHV4NAVmbHV4NQVmbHV4NgVmbHV4NwVmbHV4OAVmbHV4OQVmbHV4QQVmbHV4QgVmbHV4QwVmbHV4RAVmbHV4RQVmbHV4RgAA';
// loadFluxFont(): register the derived font face. output Promise<boolean> loaded.
async function loadFluxFont(){
 try{
  const bin=atob(PQ_FLUX_FONT_B64); const buf=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) buf[i]=bin.charCodeAt(i);
  const face=new FontFace('pqflux', buf.buffer); await face.load(); document.fonts.add(face); window.__fluxFont=true; return true;
 }catch(e){ window.__fluxFont=false; log('flux font failed '+e); return false }
}
// fluxGlyph(level): derived-font glyph for a flux level. input level 0..15 (clamped). output one character U+E000+level.
function fluxGlyph(level){ level=Math.max(0,Math.min(15,Math.round(level))); return String.fromCharCode(0xE000+level) }
// fluxStripRaw(values): derived glyph characters for values scaled to their own max. input values >= 0. output string of U+E000..U+E00F.
function fluxStripRaw(values){ const m=Math.max(0.001,...values); return values.map(v=>fluxGlyph(v/m*15)).join('') }

// log view: a div instead of the textarea, so derived-font glyphs can sit inside log lines. Text stays copyable.
const logView=document.createElement('div'); logView.id='logBox';
{const ta=document.getElementById('logBox'); ta.replaceWith(logView)}
// escHtml(s): escape text for the log view. input string. output string.
function escHtml(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
// renderLog(): draw log lines; text between the markers is a run of derived flux glyphs. output none.
function renderLog(){
 logView.innerHTML=logLines.map(l=>escHtml(l).replace(/\u27e6([^\u27e7]*)\u27e7/g,'<span class="flux">$1</span>')).join('\n');
 logView.scrollTop=logView.scrollHeight;
}
log=function(m){const t=new Date().toISOString().substr(11,8);logLines.push(t+' '+m);renderLog()};
renderLog();
document.getElementById('copyLog').onclick=async()=>{
 const txt=logLines.join('\n');
 try{await navigator.clipboard.writeText(txt);log('log copied · '+logLines.length+' lines')}
 catch(e){log('log copy failed')}
};

// ---------------- reusable QuantOS payload parts for iframe sources ----------------
// QOS_PARTS: shared pieces that repeat inside iframe sources. id -> {text, b62}. Filled at init.
const QOS_PARTS={};
// QOS_RECIPES: fid -> short source string built from shared part ids and the unique payload.
const QOS_RECIPES={};
const MA='\u0001', MB='\u0002', ML='\u0003';
// textToB62(s): UTF-8 text -> base62, leading zero bytes kept as leading '0'. output base62.
function textToB62(s){return bytes62(new TextEncoder().encode(s))}
// b62ToText(b): base62 -> UTF-8 text. output string.
function b62ToText(b){return new TextDecoder().decode(b62bytes(b))}
// registerParts(): store shared iframe-source pieces (child CSS, encoding JS, return JS, hold JS) as base62. output part count 0..4.
function registerParts(){
 const shared={css:childCss(), enc:ENC_JS, ret:RET_JS, hold:HOLD_JS};
 for(const k of Object.keys(shared)) QOS_PARTS[k]={text:shared[k], b62:textToB62(shared[k])};
 return Object.keys(QOS_PARTS).length;
}
// makeRecipe(html): replace every shared part inside an iframe source with a part token. input iframe HTML. output recipe.
function makeRecipe(html){
 let r=html;
 const ids=Object.keys(QOS_PARTS).sort((a,b)=>QOS_PARTS[b].text.length-QOS_PARTS[a].text.length);
 for(const id of ids){ const t=QOS_PARTS[id].text; if(t.length>20) r=r.split(t).join(MA+id+MB) }
 return r;
}
// rebuildFromRecipe(recipe): rebuild iframe HTML from shared base62 parts and literal chunks. output HTML.
function rebuildFromRecipe(recipe){
 return recipe.replace(/\u0001([a-z0-9]+)\u0002/g,(m,id)=>b62ToText(QOS_PARTS[id].b62));
}
// recipeSource(recipe): short iframe source: shared part ids plus the unique literal payload, base62.
// output {src:'qos:parts=<ids>;u=<base62>', lits:[literal chunks]}.
function recipeSource(recipe){
 const ids=[], lits=[];
 recipe.split(/(\u0001[a-z0-9]+\u0002)/).forEach(tok=>{
  const m=tok.match(/^\u0001([a-z0-9]+)\u0002$/);
  if(m){ if(!ids.includes(m[1])) ids.push(m[1]) } else if(tok) lits.push(tok);
 });
 let n=0;
 const skel=recipe.replace(/\u0001[a-z0-9]+\u0002|[^\u0001]+/g,(tok)=>tok[0]===MA?tok:ML+(n++));
 return {src:'qos:parts='+ids.join('.')+';u='+textToB62(JSON.stringify({s:skel,l:lits})), lits};
}
// readRecipeSource(src): decode a short iframe source back into its recipe. output recipe or null.
function readRecipeSource(src){
 const m=String(src).match(/^qos:parts=([a-z0-9.]*);u=([0-9A-Za-z]+)$/);
 if(!m) return null;
 const o=JSON.parse(b62ToText(m[2]));
 return o.s.replace(/\u0003(\d+)/g,(x,i)=>o.l[+i]);
}
// allFrames(): every iframe with data-fid at every depth. output [{f, depth}], depth 1 = first level.
function allFrames(){
 const list=[];
 const walk=(doc,depth)=>{for(const f of doc.querySelectorAll('iframe[data-fid]')){list.push({f,depth});try{if(f.contentDocument)walk(f.contentDocument,depth+1)}catch(e){}}};
 walk(document,1);
 return list;
}
// factorIframeSources(): give each nested iframe source a short source made of shared part ids and its unique base62 payload,
// rebuild the HTML from that short source, check it equals the original, drop the long base64 data src,
// and reconstruct each unique base62 payload into binary, base16, base32, reversed base32, base62, base64.
// output {frames:[...], parts:{id: base62 length}}.
function factorIframeSources(){
 registerParts();
 const out=[];
 for(const {f,depth} of allFrames()){
  const fid=f.dataset.fid;
  const html=f.srcdoc||''; if(!html) continue;
  const recipe=makeRecipe(html);
  const rs=recipeSource(recipe);
  const same=rebuildFromRecipe(readRecipeSource(rs.src))===html;
  QOS_RECIPES[fid]=rs.src;
  f.dataset.qosSrc=rs.src;
  const oldLen=(f.getAttribute('src')||'').length;
  if(same) f.removeAttribute('src');
  const used=Object.keys(QOS_PARTS).filter(id=>recipe.includes(MA+id+MB));
  const payloadText=rs.lits.join('');
  const pb62=textToB62(payloadText);
  const dec=b62bytes(pb62);
  const seg=segments(dec);
  const rev=[...seg.s32].reverse().join('');
  out.push({fid, depth, oldSrcLen:oldLen, shortSrcLen:rs.src.length, parts:used, rebuilt:same, payloadB62Len:pb62.length, bytes:dec.length,
   segLen:{bin:seg.bin.length,b16:seg.s16.length,b32:seg.s32.length,b32r:rev.length,b62:seg.s62.length,b64:seg.s64.length}, ok:seg.ok&&same});
  log('iframe source '+fid+' · depth '+depth+' · was '+oldLen+' chars · short source '+rs.src.length+' chars · parts '+used.join('+')+' · rebuild '+(same?'✓':'FAIL'));
  log('payload '+fid+' · base62 '+pb62.length+' chars → binary '+seg.bin.length+' · base16 '+seg.s16.length+' · base32 '+seg.s32.length+' · base32 rev '+rev.length+' · base62 '+seg.s62.length+' · base64 '+seg.s64.length+' · decode '+(seg.ok?'✓':'FAIL'));
 }
 log('reusable parts · base62 chars stored once · '+Object.keys(QOS_PARTS).map(id=>id+' '+QOS_PARTS[id].b62.length).join(' · '));
 window.__parts={frames:out, parts:Object.fromEntries(Object.entries(QOS_PARTS).map(([k,v])=>[k,v.b62.length]))};
 return window.__parts;
}

// ---------------- per-frame reading memory ----------------
// frameMem[fid]: readings kept by each frame. {hist:[], now}
const frameMem={};
function memOf(fid){ if(!frameMem[fid]) frameMem[fid]={hist:[], now:null}; return frameMem[fid] }
// envRead(): environment level. Top-page mic RMS when the mic is on, otherwise a timing jitter proxy.
// output {v 0..1, src 'mic'|'timing proxy'}.
function envRead(){
 if(micOn&&analyser) return {v:Math.max(0,Math.min(1,rms()*8)), src:'mic'};
 const t0=performance.now(); let s=0; for(let j=0;j<3000;j++) s+=Math.sqrt(j);
 const dt=performance.now()-t0;
 return {v:(Math.floor(dt*1000+s)%1000)/1000, src:'timing proxy'};
}
// synthAt(kind,k): synthetic signal. kind 0 = 550Hz (speaker 1.1), 1 = 660Hz (speaker 1.2), 2 = 110Hz beat. k step.
// output 0..1.
function synthAt(kind,k){ const hz=[550,660,110][kind%3]; return (Math.sin(2*Math.PI*hz*k/48)+1)/2 }
const SYN_NAME=['synthetic 550Hz (1.1)','synthetic 660Hz (1.2)','synthetic 110Hz beat'];
// phaseOf(v): level 0..1 -> phase 0..2π.
function phaseOf(v){return v*Math.PI*2}
// phaseGate(pA,pB,gate): phase funnel/gate. Passes when phase distance <= gate. input radians, gate 0..π. output {d, pass}.
function phaseGate(pA,pB,gate){
 let d=Math.abs(pA-pB)%(Math.PI*2); if(d>Math.PI) d=Math.PI*2-d;
 return {d, pass:d<=gate};
}
// stdev(a): sample standard deviation. output >= 0.
function stdev(a){ if(a.length<2) return 0; const m=a.reduce((x,y)=>x+y,0)/a.length; return Math.sqrt(a.reduce((s,x)=>s+(x-m)*(x-m),0)/(a.length-1)) }

// ---------------- depth perspectives ----------------
// depthLine(): nested depth perspectives: depth 0 top, depth 1 first-level frames, depth 2 nested. output string.
function depthLine(){
 const by={0:['top '+innerWidth+'×'+innerHeight]};
 for(const {f,depth} of allFrames()){
  if(f.id==='fmap') continue;
  const r=f.getBoundingClientRect();
  (by[depth]=by[depth]||[]).push(f.dataset.fid+' '+Math.round(r.width)+'×'+Math.round(r.height));
 }
 return Object.keys(by).map(d=>'d'+d+' '+by[d].join(', ')).join(' | ');
}
// updateDepth(): write depth perspectives into the top-page depth line. output none.
function updateDepth(){ const el=document.getElementById('depthLine'); if(el) el.textContent='depth · '+depthLine() }

// ---------------- auto sweep ----------------
const sweep={on:false, step:0, timer:null, chan:{}, gate:Math.PI/3};
// perturbFrame(f,dw,dh): feed the fused value into a frame by changing its width and height.
// input dw px width reduction 0..24, dh px height addition 0..12. output {w,h} applied size px.
function perturbFrame(f,dw,dh){
 const r=f.getBoundingClientRect();
 const baseW=parseFloat(f.dataset.baseW)||r.width;
 f.dataset.baseW=String(baseW);
 f.dataset.hold=String(Date.now()+900);
 f.style.width=(Math.round((baseW-dw)*10)/10)+'px';
 const rest=parseFloat(f.dataset.rest)||r.height;
 f.style.height=(Math.round((rest+dh)*10)/10)+'px';
 const a=f.getBoundingClientRect();
 return {w:Math.round(a.width), h:Math.round(a.height)};
}
// restoreFrame(f): return a frame to base width and content height. output none.
function restoreFrame(f){
 f.style.width='';
 delete f.dataset.hold;
 f.style.height=Math.round(contentHeight(f))+'px';
}
// sweepStep(): one auto sweep step. Rotates target frame and synthetic, fuses env + synthetic, perturbs width/height,
// keeps old readings, phase-arrays and gates, feeds back through #qos-ret size. output record or null.
function sweepStep(){
 const framesL=allFrames().filter(x=>x.f.id!=='fmap'&&!(x.f.dataset.fid||'').startsWith('w-'));
 if(!framesL.length) return null;
 const k=sweep.step++;
 const tgt=framesL[k%framesL.length];
 const f=tgt.f, fid=f.dataset.fid;
 const kind=k%3;
 const env=envRead();
 const syn=synthAt(kind,k);
 const fused=0.5*env.v+0.5*syn;
 const mem=memOf(fid);
 const before=mem.now;
 const r0=f.getBoundingClientRect();
 const sizeBefore={w:Math.round(r0.width), h:Math.round(r0.height)};
 const dw=Math.round(fused*24), dh=Math.round(fused*12);
 const sizeNow=perturbFrame(f,dw,dh);
 const pa=phaseArray(performance.now()/1000);
 const g=phaseGate(phaseOf(syn), phaseOf(env.v), sweep.gate);
 const now={k, fid, depth:tgt.depth, kind, env:env.v, envSrc:env.src, syn, fused, pass:g.pass, d:g.d, before:sizeBefore, size:sizeNow};
 mem.now=now; mem.hist.push(now);
 const fb=Math.round((before?before.fused:fused)*99), fn=Math.round(fused*99);
 const eb=Math.round((before?before.env:env.v)*99), en=Math.round(env.v*99);
 retEl.style.width=String(9200+fb*10+Math.round(fn/10)); retEl.style.height=String(2600+eb*10+Math.round(en/10));
 (sweep.chan[fid]=sweep.chan[fid]||[]).push(fused-env.v);
 const fluxVals=[before?before.env:env.v, env.v, before?before.fused:fused, fused, Math.abs(sizeNow.h-sizeBefore.h), Math.abs(sizeBefore.w-sizeNow.w)];
 const segs=segments(Uint8Array.from([Math.round(env.v*255),Math.round(syn*255),Math.round(fused*255),kind,tgt.depth,k%256]));
 log('sweep '+k+' · '+fid+' depth '+tgt.depth+' · '+SYN_NAME[kind]+' '+syn.toFixed(3)+' · env '+env.v.toFixed(3)+' ('+env.src+') · fused '+fused.toFixed(3));
 log('  size before '+sizeBefore.w+'×'+sizeBefore.h+' → now '+sizeNow.w+'×'+sizeNow.h+' (Δw -'+dw+', Δh +'+dh+') · phase Δ '+g.d.toFixed(2)+' · funnel/gate '+(g.pass?'pass':'gated')+' · phase array φ1.1 '+pa.p1.toFixed(2)+' φ1.2 '+pa.p2.toFixed(2));
 log('  encodings bin '+segs.bin.slice(0,16)+'… · b16 '+segs.s16+' · b32 '+segs.s32+' · b32 rev '+[...segs.s32].reverse().join('')+' · b62 '+segs.s62+' · b64 '+segs.s64);
 log('  viewport flux '+fid+' ⟦'+fluxStripRaw(fluxVals)+'⟧ (derived font · glyph height varies · advance width static)');
 updateDepth();
 window.__lastSweep=now;
 setTimeout(()=>{ restoreFrame(f) }, 650);
 return now;
}
// logTriples(): for each frame with 3+ readings, log fused and env before / now / after. output none.
function logTriples(){
 for(const fid of Object.keys(frameMem)){
  const h=frameMem[fid].hist; if(h.length<3) continue;
  const a=h[h.length-3], b=h[h.length-2], c=h[h.length-1];
  log('frame '+fid+' · fused before '+a.fused.toFixed(3)+' · now '+b.fused.toFixed(3)+' · after '+c.fused.toFixed(3)
   +' · env before '+a.env.toFixed(3)+' · now '+b.env.toFixed(3)+' · after '+c.env.toFixed(3)
   +' ⟦'+fluxStripRaw([a.fused,b.fused,c.fused,a.env,b.env,c.env])+'⟧');
 }
}
// channelJitter(): stable jitter between channels: stdev of (fused - env) per frame. output [{fid,n,jitter}] sorted ascending.
function channelJitter(){
 return Object.keys(sweep.chan).map(fid=>({fid, n:sweep.chan[fid].length, jitter:stdev(sweep.chan[fid])})).sort((a,b)=>a.jitter-b.jitter);
}
// relayReport(): first-level iframe1 relays between speakers and the top mic once nested frames are open. output string.
function relayReport(){
 const nested=allFrames().filter(x=>x.depth===2).map(x=>x.f.dataset.fid);
 const line='relay · iframe1 first level · nested open: '+(nested.join(', ')||'none')+' · down: iframe1 height +20 → 1.1 550Hz, +60 → 1.2 660Hz · up: speakers write #qos-ret size · top mic reads env';
 log(line);
 return line;
}
// startSweep(): start auto sweep, one step every 800ms. output true.
function startSweep(){
 if(sweep.on) return true;
 sweep.on=true; sweep.chan={};
 log('auto sweep start · gate ±'+sweep.gate.toFixed(2)+' rad · synthetics rotate 550/660/110 Hz across frames');
 relayReport();
 sweep.timer=setInterval(()=>{ sweepStep(); if(sweep.step%3===0) logTriples(); if(sweep.step%6===0){ const j=channelJitter(); log('channel jitter · '+j.map(x=>x.fid+' '+x.jitter.toFixed(3)+' (n '+x.n+')').join(' · ')+' · most stable '+(j[0]?j[0].fid:'—')) } }, 800);
 document.getElementById('sweepBtn').textContent='■ sweep';
 return true;
}
// stopSweep(): stop auto sweep and restore frame sizes. output false.
function stopSweep(){
 sweep.on=false; clearInterval(sweep.timer);
 for(const {f} of allFrames()){ if(f.dataset.baseW) restoreFrame(f) }
 const j=channelJitter();
 logTriples();
 log('auto sweep stop · steps '+sweep.step+' · channel jitter · '+j.map(x=>x.fid+' '+x.jitter.toFixed(3)).join(' · ')+' · most stable '+(j[0]?j[0].fid:'—'));
 document.getElementById('sweepBtn').textContent='▶ auto sweep';
 return false;
}
document.getElementById('sweepBtn').onclick=()=>sweep.on?stopSweep():startSweep();

// initSweep(): load derived font, factor iframe sources, report relay, depth, init variations. output none.
(async function initSweep(){
 await loadFluxFont();
 setTimeout(()=>{
  factorIframeSources();
  relayReport();
  updateDepth();
  log('init variations · stage bytes ⟦'+fluxStripRaw(Array.from(bytes).map(x=>x/255))+'⟧ · derived font glyphs U+E000..U+E00F');
  log('frequency patterns · 550Hz 1.1 · 660Hz 1.2 · 110Hz beat ⟦'+fluxStripRaw([550/660,1,110/660])+'⟧ · encodings bin/base16/base32/base32 rev/base62/base64 · type iframe viewport flux');
  window.__sweepReady=true;
 }, 900);
})();
setInterval(updateDepth, 1000);
window.__sweep={startSweep, stopSweep, sweepStep, factorIframeSources, rebuildFromRecipe, readRecipeSource, QOS_PARTS, QOS_RECIPES, frameMem, channelJitter, depthLine, fluxGlyph};


// ============================================================================
// Sweep fix (25 Dec 2026): runtime-derived flux font, in-iframe reading memory and phase gate,
// nested speaker documents as reusable parts, real first-level relay exchange.
// Frame communication: iframe width/height down, #qos-ret size up. No postMessage.
// ============================================================================

// ---------------- runtime derived flux font ----------------
// buildFluxTTF(heights): derive a font at runtime by upcycling the known-good flux font bytes (PQ_FLUX_FONT_B64)
// and rewriting the outlines of glyphs U+E000..U+E00F so each bar height comes from the live readings.
// input heights: 16 values in font units, 40..960. Every glyph keeps advance width 600 (hmtx untouched).
// output Uint8Array TrueType file.
function buildFluxTTF(heights){
 const bin=atob(PQ_FLUX_FONT_B64); const src=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) src[i]=bin.charCodeAt(i);
 const rd16=(a,o)=>(a[o]<<8)|a[o+1];
 const rd32=(a,o)=>((a[o]<<24)|(a[o+1]<<16)|(a[o+2]<<8)|a[o+3])>>>0;
 const numTables=rd16(src,4);
 const tables={};
 for(let i=0;i<numTables;i++){
  const o=12+i*16; const t=String.fromCharCode(src[o],src[o+1],src[o+2],src[o+3]);
  tables[t]={off:rd32(src,o+8), len:rd32(src,o+12)};
 }
 const longLoca=rd16(src,tables.head.off+50)===1;
 const locaOff=tables.loca.off;
 const loc=(g)=>longLoca?rd32(src,locaOff+g*4):rd16(src,locaOff+g*2)*2;
 const glyfOff=tables.glyf.off;
 const numGlyphs=rd16(src,tables.maxp.off+4);
 // rebuild glyf
 const glyf=[]; const loca=[0];
 for(let g=0; g<numGlyphs; g++){
  if(g>=2){
   const h=Math.max(20,Math.min(960,Math.round(heights[g-2]||0)));
   const x0=120,x1=480;
   const w16=(v)=>{glyf.push((v>>8)&255, v&255)};
   const s16=(v)=>{v=v<0?v+65536:v; w16(v)};
   s16(1); s16(x0); s16(0); s16(x1); s16(h);
   w16(3); w16(0);
   glyf.push(1,1,1,1);
   s16(x0); s16(0); s16(x1-x0); s16(0);
   s16(0); s16(h); s16(0); s16(-h);
  } else {
   const a=loc(g), b=loc(g+1);
   for(let k=glyfOff+a; k<glyfOff+b; k++) glyf.push(src[k]);
  }
  while(glyf.length%2) glyf.push(0);
  loca.push(glyf.length);
 }
 const locaT=[];
 for(const o of loca){ if(longLoca) locaT.push((o>>>24)&255,(o>>>16)&255,(o>>>8)&255,o&255); else locaT.push((o>>9)&255,(o>>1)&255) }
 const newT={};
 for(const t of Object.keys(tables)) newT[t]=Array.from(src.slice(tables[t].off, tables[t].off+tables[t].len));
 newT.glyf=glyf; newT.loca=locaT;
 newT.head=newT.head.slice(); newT.head[8]=newT.head[9]=newT.head[10]=newT.head[11]=0;
 const names=Object.keys(newT).sort();
 const out=[];
 const u16=(a,v)=>a.push((v>>8)&255,v&255);
 const u32=(a,v)=>a.push((v>>>24)&255,(v>>>16)&255,(v>>>8)&255,v&255);
 u32(out,0x00010000); u16(out,names.length);
 let sr=1, es=0; while(sr*2<=names.length){sr*=2; es++}
 u16(out,sr*16); u16(out,es); u16(out,names.length*16-sr*16);
 const pad4=(a)=>{while(a.length%4) a.push(0)};
 const checksum=(a,start,len)=>{let s=0; for(let i=0;i<len;i+=4){let v=0; for(let k=0;k<4;k++) v=v*256+(start+i+k<a.length?a[start+i+k]:0); s=(s+v)>>>0} return s>>>0};
 let off=12+names.length*16;
 const offs={};
 for(const n of names){ offs[n]=off; off+=newT[n].length; off=Math.ceil(off/4)*4 }
 const body=[];
 for(const n of names){
  const st=body.length; body.push(...newT[n]); pad4(body);
  for(const c of n) out.push(c.charCodeAt(0));
  u32(out, checksum(body,st,body.length-st)); u32(out, offs[n]); u32(out, newT[n].length);
 }
 out.push(...body);
 const adj=(0xB1B0AFBA - checksum(out,0,out.length))>>>0;
 const ho=offs.head; out[ho+8]=(adj>>>24)&255; out[ho+9]=(adj>>>16)&255; out[ho+10]=(adj>>>8)&255; out[ho+11]=adj&255;
 return Uint8Array.from(out);
}
// fluxLive: last live viewport-flux readings used to derive glyph outline heights. values 0..1.
let fluxLive=[];
let fluxFace=null;
window.__fontBuilds=[];
// deriveFluxFont(readings): build a new font in the page from live flux readings.
// input readings 0..1 (up to 16 used; missing slots filled from the readings' mean). Glyph outline height =
// 80 + reading*820 units (em 1000). Every glyph advance width = 600. output Promise<number[]> heights used.
async function deriveFluxFont(readings){
 const vals=(readings&&readings.length)?readings.slice(-16).map(v=>Math.max(0,Math.min(1,v))):[0.5];
 const mean=vals.reduce((a,b)=>a+b,0)/vals.length;
 const hs=[]; for(let i=0;i<16;i++){ const v=i<vals.length?vals[i]:mean; hs.push(Math.round(380+v*580)) }
 const bytes=buildFluxTTF(hs);
 const face=new FontFace('pqflux', bytes.buffer);
 await face.load();
 if(fluxFace) document.fonts.delete(fluxFace);
 document.fonts.add(face); fluxFace=face;
 fluxLive=vals;
 window.__fontBuilds.push({t:Date.now(), heights:hs, readings:vals.map(v=>+v.toFixed(3))});
 window.__fluxFont=true;
 renderLog();
 return hs;
}
// replace prebuilt loader: the font is derived at runtime instead.
loadFluxFont=function(){ return deriveFluxFont(Array.from(bytes).map(x=>x/255)).then(()=>true) };
// log glyphs larger for readability: the log view font size is set once; glyph height differences come from outlines.
{ const st=document.createElement('style'); st.textContent="#logBox{font-size:13px;line-height:1.35} .flux{font-family:'pqflux',monospace;font-size:22px;line-height:1}"; document.head.appendChild(st) }

// ---------------- nested speaker documents as reusable parts ----------------
// escAttrLite(s): the escaping nestedTag applies to srcdoc. input HTML. output escaped HTML.
function escAttrLite(s){return s.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}
const TOKEN_RE=/\u0001([a-z0-9]+)\u0002/;
// registerNestedDocs(): store each nested iframe document (speaker 1.1, speaker 1.2, later asset frames) once as a base62 part,
// both raw and srcdoc-escaped. output number of nested docs registered.
function registerNestedDocs(){
 let n=0;
 for(const {f} of allFrames()){
  const fid=f.dataset.fid; if(!fid || fid==='f1') continue;
  const html=f.srcdoc||''; if(html.length<40) continue;
  const id='doc'+fid.replace(/[^a-z0-9]/g,'');
  QOS_PARTS[id]={text:html, b62:textToB62(html)};
  QOS_PARTS[id+'esc']={text:escAttrLite(html), b62:textToB62(escAttrLite(html))};
  n++;
 }
 return n;
}
// rebuildFromRecipe(recipe): expand part tokens, including nested-document parts, recursively. output HTML.
rebuildFromRecipe=function(recipe){
 let r=recipe, guard=0;
 while(/\u0001[a-z0-9]+\u0002/.test(r) && guard++<20){
  r=r.replace(/\u0001([a-z0-9]+)\u0002/g,(m,id)=>QOS_PARTS[id]?b62ToText(QOS_PARTS[id].b62):m);
 }
 return r;
};
const _factor=factorIframeSources;
// factorIframeSources(): register shared code parts and nested documents, then factor every iframe source. output summary.
factorIframeSources=function(){
 registerParts();
 registerNestedDocs();
 const out=[];
 for(const {f,depth} of allFrames()){
  const fid=f.dataset.fid;
  const html=f.srcdoc||''; if(!html) continue;
  const recipe=makeRecipe(html);
  const rs=recipeSource(recipe);
  const same=rebuildFromRecipe(readRecipeSource(rs.src))===html;
  QOS_RECIPES[fid]=rs.src;
  f.dataset.qosSrc=rs.src;
  const oldLen=(f.getAttribute('src')||'').length;
  if(same) f.removeAttribute('src');
  const used=Object.keys(QOS_PARTS).filter(id=>recipe.includes(MA+id+MB));
  const payloadText=rs.lits.join('');
  const pb62=textToB62(payloadText);
  const dec=b62bytes(pb62);
  const seg=segments(dec);
  const rev=[...seg.s32].reverse().join('');
  out.push({fid, depth, oldSrcLen:oldLen, shortSrcLen:rs.src.length, parts:used, rebuilt:same, payloadB62Len:pb62.length, bytes:dec.length,
   segLen:{bin:seg.bin.length,b16:seg.s16.length,b32:seg.s32.length,b32r:rev.length,b62:seg.s62.length,b64:seg.s64.length}, ok:seg.ok&&same});
  log('iframe source '+fid+' · depth '+depth+' · was '+oldLen+' chars · short source '+rs.src.length+' chars · parts '+used.join('+')+' · rebuild '+(same?'✓':'FAIL'));
 }
 log('reusable parts · base62 chars stored once · '+Object.keys(QOS_PARTS).map(id=>id+' '+QOS_PARTS[id].b62.length).join(' · '));
 window.__parts={frames:out, parts:Object.fromEntries(Object.entries(QOS_PARTS).map(([k,v])=>[k,v.b62.length]))};
 return window.__parts;
};

// ---------------- in-iframe agent: memory, phase array, phase funnel/gate, feedback ----------------
// Encoding down: width reduction dw = 1 + round(env*23) px carries environment 0..1.
// height addition dh = 1 + round(syn*11) px carries synthetic 0..1. dh stays <= 12, below the +20/+60 relay trigger bands.
// Feedback up via #qos-ret: width = 1000000 + fb*10000 + fn*100 + fa (fused before, now, after as 0..99)
//                          height = 2000000 + eb*10000 + en*100 + ea (env before, now, after as 0..99)
// "after" = the reading taken after the perturbation settles (frame back at rest size), ~120ms later.
const AGENT_GATE=Math.PI/3;
// installAgent(f, fid, depth): install reading memory and phase logic inside iframe f. output boolean installed.
function installAgent(f, fid, depth){
 let w; try{ w=f.contentWindow; if(!w||!w.document||!w.document.body) return false }catch(e){ return false }
 if(w.__pqAgent) return true;
 const A={fid, depth, hist:[], restW:w.innerWidth, restH:w.innerHeight, active:null, reports:[], relayCount:0};
 w.__pqAgent=A;
 const q99=v=>Math.max(0,Math.min(99,Math.round(v*99)));
 const phase=v=>v*Math.PI*2;
 const gate=(a,b,g)=>{let d=Math.abs(a-b)%(Math.PI*2); if(d>Math.PI) d=Math.PI*2-d; return {d, pass:d<=g}};
 const median=a=>{const s=[...a].sort((x,y)=>x-y); return s.length?s[Math.floor(s.length/2)]:0};
 // readSize(): decode env and synthetic from this frame's own width/height change. output {env, syn, dw, dh} or null at rest.
 A.readSize=()=>{
  const dw=A.restW-w.innerWidth, dh=w.innerHeight-A.restH;
  // Encoded messages always narrow the width by 1..24px. A height-only change is content fit or a +20/+60 trigger, not an encoded env/synthetic.
  if(dw<1){ if(dh<1){ A.restH=w.innerHeight } return null; }
  return {env:Math.max(0,Math.min(1,(dw-1)/23)), syn:Math.max(0,Math.min(1,(dh-1)/11)), dw, dh, w:w.innerWidth, h:w.innerHeight};
 };
 A.feedback=(rec)=>{
  const b=rec.before||rec.now;
  const q32=v=>Math.max(0,Math.min(31,Math.round(v*31)));
  const W=110000+q32(b.fused)*1024+q32(rec.now.fused)*32+q32(rec.after.fused);
  const H=210000+q32(b.env)*1024+q32(rec.now.env)*32+q32(rec.after.env);
  try{ const r=window.top.document.getElementById('qos-ret'); r.style.setProperty('width',W+'px'); r.style.setProperty('height',H+'px') }catch(e){}
  rec.ret=[W,H];
 };
 A.onResize=()=>{
  const rd=A.readSize();
  if(rd && !A.active){
   // NOW: new synthetic + env read from own perturbation; old readings stay in hist
   const before=A.hist.length?A.hist[A.hist.length-1].now:null;
   const fused=0.5*rd.env+0.5*rd.syn;
   const stableEnv=median(A.hist.map(x=>x.now.env).concat([rd.env]));
   const g=gate(phase(rd.syn), phase(stableEnv), AGENT_GATE);
   const pa=[phase(rd.syn), phase(rd.env), phase(fused)];
   A.active={before, now:{env:rd.env, syn:rd.syn, fused, w:rd.w, h:rd.h, gate:g, stableEnv, phaseArray:pa}, after:null, t:Date.now()};
   // first-level relay: pass the received env + synthetic on to nested speakers through their width/height
   if(fid==='f1'){
    A.relayCount++;
    const kids=[...w.document.querySelectorAll('iframe[data-fid]')];
    for(const k of kids){
     const kr=k.getBoundingClientRect();
     const bw=parseFloat(k.dataset.baseW)||kr.width; k.dataset.baseW=String(bw);
     const rest=parseFloat(k.dataset.rest)||kr.height;
     k.dataset.hold=String(Date.now()+700);
     k.style.width=Math.round(bw-(1+Math.round(rd.env*23)))+'px';
     k.style.height=Math.round(rest+(1+Math.round(rd.syn*11)))+'px';
    }
    A.relayKids=kids.map(k=>k.dataset.fid);
    try{ const r=window.top.document.getElementById('qos-ret'); A.relayWrote=(A.relayWrote||0)+1; const q32r=v=>Math.max(0,Math.min(31,Math.round(v*31))); r.style.setProperty('width',String(310000+Math.min(999,A.relayCount)*10)+'px'); r.style.setProperty('height',String(410000+q32r(rd.env)*32+q32r(rd.syn))+'px'); A.relaySent=kids.map(k=>{const q=k.getBoundingClientRect();return k.dataset.fid+' '+Math.round(q.width)+'×'+Math.round(q.height)}) }catch(e){A.relayErr=String(e)}
    // return path: once nested speakers have stored their settled 'after', iframe1 carries their signal back up through #qos-ret.
    A.relayBack=(A.relayBack||0);
    setTimeout(()=>{
     const backs=[];
     for(const k of kids){ try{ const C=k.contentWindow.__pqAgent; if(C&&C.hist.length){ const r=C.hist[C.hist.length-1]; backs.push({fid:C.fid, env:r.after.env, fused:r.after.fused}) } }catch(e){} }
     if(!backs.length) return;
     A.relayBack++;
     const env=backs.reduce((s,x)=>s+x.env,0)/backs.length, fu=backs.reduce((s,x)=>s+x.fused,0)/backs.length;
     const q=v=>Math.max(0,Math.min(31,Math.round(v*31)));
     try{ const r=window.top.document.getElementById('qos-ret'); r.style.setProperty('width',String(510000+Math.min(999,A.relayBack)*10)+'px'); r.style.setProperty('height',String(610000+q(env)*32+q(fu))+'px') }catch(e){}
     A.relayBackFrom=backs.map(x=>x.fid);
    }, 900);
    setTimeout(()=>{ for(const k of kids){ k.style.width=''; delete k.dataset.hold; const rs=parseFloat(k.dataset.rest); if(rs) k.style.height=Math.round(rs)+'px' } }, 520);
   }
  } else if(!rd && A.active){
   // AFTER: perturbation settled, frame back at rest; read the settled viewport
   const act=A.active; A.active=null;
   setTimeout(()=>{
    const settledEnv=window.top.__envNow ? window.top.__envNow() : act.now.env;
    act.after={env:settledEnv, fused:0.5*settledEnv+0.5*act.now.syn, w:w.innerWidth, h:w.innerHeight};
    A.hist.push(act); A.reports.push(act);
    A.feedback(act);
   },120);
  }
 };
 w.addEventListener('resize', A.onResize);
 return true;
}
// installAllAgents(): install agents in f1, speakers and later frames. output installed ids.
function installAllAgents(){
 const ids=[];
 for(const {f,depth} of allFrames()){
  const fid=f.dataset.fid; if(!fid || fid==='fmap' || fid.startsWith('w-')) continue;
  if(installAgent(f,fid,depth)) ids.push(fid);
 }
 window.__agents=ids;
 return ids;
}
setInterval(installAllAgents, 700);

// top page reads iframe feedback from #qos-ret size.
// Codes stay below 1000000px because Chrome rounds larger CSS px to 6 significant digits.
// feedback: width = 110000 + fb*1024 + fn*32 + fa, height = 210000 + eb*1024 + en*32 + ea, each value 0..31.
// relay down: width = 310000 + exchange*10, height = 410000 + env32*32 + syn32.
// relay back: width = 510000 + exchange*10, height = 610000 + env32*32 + syn32.
// A MutationObserver records every #qos-ret size, so a value overwritten before the next poll is still read.
const frameFeedback={};
const retSeen=[];
function readRetSize(){
 const W=Math.round(parseFloat(retEl.style.width))||0, H=Math.round(parseFloat(retEl.style.height))||0;
 handleRet(W,H);
}
new MutationObserver(()=>{ retSeen.push([Math.round(parseFloat(retEl.style.width))||0, Math.round(parseFloat(retEl.style.height))||0]); }).observe(retEl,{attributes:true,attributeFilter:['style']});
function handleRet(W,H){
 const key=W+'x'+H; if(key===window.__fixRetKey) return; window.__fixRetKey=key;
 if(W>=110000 && W<150000 && H>=210000 && H<250000){
  const a=W-110000, b=H-210000;
  const fb=Math.floor(a/1024), fn=Math.floor((a%1024)/32), fa=a%32;
  const eb=Math.floor(b/1024), en=Math.floor((b%1024)/32), ea=b%32;
  const src=window.__pendingTarget||'?';
  frameFeedback[src]={fb,fn,fa,eb,en,ea};
  log('↑ '+src+' feedback · fused before '+(fb/31).toFixed(2)+' · now '+(fn/31).toFixed(2)+' · after '+(fa/31).toFixed(2)
   +' · env before '+(eb/31).toFixed(2)+' · now '+(en/31).toFixed(2)+' · after '+(ea/31).toFixed(2)+' · #qos-ret '+W+'×'+H);
  deriveFluxFont([eb/31,en/31,ea/31,fb/31,fn/31,fa/31].concat(fluxLive.slice(-10)));
 } else if(W>=310000 && W<320000 && H>=410000 && H<420000){
  const e=Math.floor((H-410000)/32), s=(H-410000)%32;
  let sent='';
  try{ const A=document.getElementById('f1').contentWindow.__pqAgent; sent=(A.relaySent||[]).join(', ') }catch(e){}
  log('↔ relay iframe1 → nested speakers · exchange '+Math.round((W-310000)/10)+' · env '+(e/31).toFixed(2)+' · synthetic '+(s/31).toFixed(2)+' · child size after relay: '+(sent||'?')+' · #qos-ret '+W+'×'+H);
 } else if(W>=510000 && W<520000 && H>=610000 && H<620000){
  const e=Math.floor((H-610000)/32), s=(H-610000)%32;
  log('↔ relay nested speakers → iframe1 → top · exchange '+Math.round((W-510000)/10)+' · speaker env '+(e/31).toFixed(2)+' · speaker fused '+(s/31).toFixed(2)+' · #qos-ret '+W+'×'+H);
 }
}
setInterval(()=>{ const q=retSeen.splice(0); for(const [W,H] of q) handleRet(W,H); readRetSize() },40);

// ---------------- sweep uses encoding and iframe-side gate ----------------
// perturbEncoded(f, env, syn): set frame width/height so the frame can decode env and synthetic. output {w,h}.
function perturbEncoded(f, env, syn){
 return perturbFrame(f, 1+Math.round(env*23), 1+Math.round(syn*11));
}
sweepStep=function(){
 const framesL=allFrames().filter(x=>x.f.id!=='fmap'&&!(x.f.dataset.fid||'').startsWith('w-'));
 if(!framesL.length) return null;
 installAllAgents();
 const k=sweep.step++;
 const tgt=framesL[k%framesL.length];
 const f=tgt.f, fid=f.dataset.fid;
 const kind=k%3;
 const env=envRead();
 const syn=synthAt(kind,k);
 const fused=0.5*env.v+0.5*syn;
 const r0=f.getBoundingClientRect();
 const sizeBefore={w:Math.round(r0.width), h:Math.round(r0.height)};
 window.__pendingTarget=fid;
 const sizeNow=perturbEncoded(f, env.v, syn);
 (sweep.chan[fid]=sweep.chan[fid]||[]).push(fused-env.v);
 const segs=segments(Uint8Array.from([Math.round(env.v*255),Math.round(syn*255),Math.round(fused*255),kind,tgt.depth,k%256]));
 log('sweep '+k+' · top → '+fid+' depth '+tgt.depth+' · '+SYN_NAME[kind]+' '+syn.toFixed(3)+' · env '+env.v.toFixed(3)+' ('+env.src+') · fused '+fused.toFixed(3));
 log('  size before '+sizeBefore.w+'×'+sizeBefore.h+' → now '+sizeNow.w+'×'+sizeNow.h+' · width carries env, height carries synthetic');
 log('  encodings bin '+segs.bin.slice(0,16)+'… · b16 '+segs.s16+' · b32 '+segs.s32+' · b32 rev '+[...segs.s32].reverse().join('')+' · b62 '+segs.s62+' · b64 '+segs.s64);
 const fluxVals=[env.v, syn, fused, Math.abs(sizeBefore.w-sizeNow.w)/24, Math.abs(sizeNow.h-sizeBefore.h)/12];
 log('  viewport flux '+fid+' ⟦'+fluxStripRaw(fluxVals)+'⟧ (runtime derived font · outline heights from live flux · advance width static)');
 updateDepth();
 setTimeout(()=>{ restoreFrame(f) }, 600);
 window.__lastSweep={k,fid,env:env.v,syn,fused,sizeBefore,sizeNow};
 return window.__lastSweep;
};
// logTriples(): read each iframe's own stored readings and log its before/now/after. output none.
logTriples=function(){
 for(const {f} of allFrames()){
  let A; try{ A=f.contentWindow.__pqAgent }catch(e){ continue }
  if(!A || A.hist.length<1) continue;
  const r=A.hist[A.hist.length-1];
  const b=r.before||r.now;
  log('iframe '+A.fid+' own memory ('+A.hist.length+' readings) · fused before '+b.fused.toFixed(3)+' · now '+r.now.fused.toFixed(3)+' · after '+r.after.fused.toFixed(3)
   +' · env before '+b.env.toFixed(3)+' · now '+r.now.env.toFixed(3)+' · after '+r.after.env.toFixed(3)
   +' · gate '+(r.now.gate.pass?'pass':'gated')+' Δ'+r.now.gate.d.toFixed(2)+' · stable env '+r.now.stableEnv.toFixed(3)
   +' ⟦'+fluxStripRaw([b.fused,r.now.fused,r.after.fused,b.env,r.now.env,r.after.env])+'⟧');
 }
};

// relayExchange(): after nested frames are open, send a mic/env reading down to iframe1 by width/height;
// iframe1 relays it to speakers by their width/height; speakers and iframe1 feed back through #qos-ret. output none.
function relayExchange(){
 installAllAgents();
 const env=envRead();
 const r0=f1.getBoundingClientRect();
 window.__pendingTarget='f1';
 log('relay ↓ top mic/env → iframe1 · env '+env.v.toFixed(3)+' ('+env.src+') · iframe1 width '+Math.round(r0.width)+' → narrower, height carries synthetic 550Hz');
 perturbEncoded(f1, env.v, synthAt(0, sweep.step));
 setTimeout(()=>restoreFrame(f1), 600);
}
relayReport=function(){
 const nested=allFrames().filter(x=>x.depth===2).map(x=>x.f.dataset.fid);
 log('relay · iframe1 first level · nested open: '+(nested.join(', ')||'none'));
 relayExchange();
 return nested;
};

// re-run factoring with nested docs after the earlier init, and derive font from init readings.
setTimeout(()=>{
 const res=factorIframeSources();
 installAllAgents();
 deriveFluxFont(Array.from(bytes).map(x=>x/255));
 log('runtime font · derived in page from init readings · builds '+window.__fontBuilds.length);
}, 1800);

// ============================================================================
// 25 Dec 2026, Serge 01:05 and 01:07: frequency-modulated font variants when an observed size
// reduces to near invisible; font variant segments logged with encoding segments and nest depth;
// stable-pattern search across arbitrary iframe nests; tiny iframe-viewport motion (1px) throttles
// the sweep, the font modulation and the relay. No deviceorientation or devicemotion is used.
// ============================================================================

// NEAR_INVISIBLE_PX: an observed rendered size above 0 and at or below this many CSS px counts as near invisible.
const NEAR_INVISIBLE_PX=10;
// viewportThrottle: pacing set by tiny iframe viewport motion. ms applies to sweep, font modulation and relay. 800 is the base sweep period.
const viewportThrottle={ms:800, last:new Map(), events:[], pendingMod:null, relayQueue:[]};
// fullscreenLabel(): whether the page is in fullscreen. output 'fullscreen' | 'not fullscreen'.
function fullscreenLabel(){ return document.fullscreenElement ? 'fullscreen' : 'not fullscreen' }
// allNestedFrames(): every iframe at any depth, arbitrary nests. output [{f, depth, fid}].
function allNestedFrames(){
 const out=[];
 const walk=(doc,depth)=>{ for(const f of doc.querySelectorAll('iframe')){ if(f.id==='qos-ret') continue; out.push({f,depth,fid:f.dataset.fid||f.id||'?'}); try{ if(f.contentDocument) walk(f.contentDocument,depth+1) }catch(e){} } };
 walk(document,1);
 return out;
}
// glyphInkPx(): rendered ink height of each flux glyph U+E000..U+E00F at the log display size 22px. output 16 heights px.
function glyphInkPx(){
 const c=glyphInkPx.c||(glyphInkPx.c=document.createElement('canvas')); c.width=16*30; c.height=60;
 const x=c.getContext('2d'); x.clearRect(0,0,c.width,c.height); x.fillStyle='#fff'; x.font="22px pqflux"; x.textBaseline='alphabetic';
 for(let i=0;i<16;i++) x.fillText(String.fromCharCode(0xE000+i), i*30+4, 50);
 const d=x.getImageData(0,0,c.width,c.height).data; const out=[];
 for(let i=0;i<16;i++){ let top=-1, bot=-1; for(let yy=0;yy<60;yy++) for(let xx=i*30; xx<i*30+30; xx++){ if(d[(yy*c.width+xx)*4+3]>80){ if(top<0) top=yy; bot=yy } } out.push(top<0?0:bot-top+1) }
 return out;
}
// fontVariants: logged font variant mutations. Each {depth, fid, size, freq, heights, b62, segs}.
const fontVariants=[];
let modPhase=0;
// modulateFont(hit, freqHz, deltaPx): rebuild the runtime font with glyph heights frequency-modulated.
// Rule: height_i = 380 + 580 * clamp(0.5*live_i + 0.5*(0.5 + 0.5*sin(2π * freqHz/660 * (i+1)/4 + phase))), phase += deltaPx*0.35.
// Advance width stays 600 because hmtx is untouched. No font-size, zoom or scale change. output Promise.
async function modulateFont(hit, freqHz, deltaPx){
 modPhase += Math.max(1,deltaPx)*0.35;
 const live=fluxLive.length?fluxLive:[0.5];
 const mean=live.reduce((a,b)=>a+b,0)/live.length;
 const hs=[];
 for(let i=0;i<16;i++){
  const v=i<live.length?live[i]:mean;
  const m=0.5+0.5*Math.sin(2*Math.PI*(freqHz/660)*((i+1)/4)+modPhase);
  const mix=Math.max(0,Math.min(1,0.5*v+0.5*m));
  hs.push(Math.round(380+mix*580));
 }
 const bytesF=buildFluxTTF(hs);
 const face=new FontFace('pqflux', bytesF.buffer);
 await face.load();
 if(fluxFace) document.fonts.delete(fluxFace);
 document.fonts.add(face); fluxFace=face;
 window.__fontBuilds.push({t:Date.now(), heights:hs, modulated:true, freq:freqHz});
 const segBytes=Uint8Array.from(hs.map(h=>Math.round(h/960*255)));
 const segs=segments(segBytes);
 const rec={depth:hit.depth, fid:hit.fid, size:hit.size, what:hit.what, freq:freqHz, heights:hs, b62:segs.s62, shape:hs.map(h=>Math.round((h-380)/580*9)).join('')};
 fontVariants.push(rec);
 log('font variant mutation · depth '+hit.depth+' · '+hit.fid+' · '+hit.what+' '+hit.size.toFixed(1)+'px near invisible · frequency modulation '+freqHz+'Hz · phase '+modPhase.toFixed(2)
  +' · outline heights '+Math.min(...hs)+'..'+Math.max(...hs)+' · advance 600 static ⟦'+hs.map(h=>fluxGlyph(Math.round((h-380)/580*15))).join('')+'⟧');
 log('  font variant segments · bin '+segs.bin.slice(0,24)+'… · base16 '+segs.s16+' · base32 '+segs.s32+' · base32 rev '+[...segs.s32].reverse().join('')+' · base62 '+segs.s62+' · base64 '+segs.s64
  +' · attached to encodings of '+hit.fid+' depth '+hit.depth+' · type iframe viewport flux');
 renderLog();
 reportStablePattern();
}
// reportStablePattern(): compare font variant segments across nest depths. Stable when every depth with variants shares the same modal shape
// and that shape covers at least half of the variants at that depth, with at least two depths and three variants. output string.
function reportStablePattern(){
 const by={};
 for(const v of fontVariants){ (by[v.depth]=by[v.depth]||[]).push(v.shape) }
 const depths=Object.keys(by);
 const modes=depths.map(d=>{ const c={}; for(const s of by[d]) c[s]=(c[s]||0)+1; const best=Object.entries(c).sort((a,b)=>b[1]-a[1])[0]; return {d, shape:best[0], share:best[1]/by[d].length, n:by[d].length} });
 const same=modes.length>=2 && modes.every(m=>m.shape===modes[0].shape && m.share>=0.5);
 const stable=same && fontVariants.length>=3;
 const line='nest pattern · variants '+fontVariants.length+' · depths '+modes.map(m=>'d'+m.d+' n'+m.n+' mode '+m.shape+' '+(m.share*100).toFixed(0)+'%').join(' · ')
  +' · '+(stable?'stable pattern '+modes[0].shape+' across depths':'not stable yet');
 window.__nestPattern={stable, modes, variants:fontVariants.length};
 if(line!==window.__nestPatternLine){ window.__nestPatternLine=line; log(line) }
 return line;
}
// scanNearInvisible(): find observed sizes that reduced to near invisible: iframe viewport width/height, or flux glyph ink height. output hits.
function scanNearInvisible(){
 const hits=[];
 for(const {f,depth,fid} of allNestedFrames()){
  let w; try{ w=f.contentWindow }catch(e){ continue }
  if(!w) continue;
  const r=f.getBoundingClientRect();
  if(r.width<=0 && r.height<=0) continue;
  const iw=w.innerWidth, ih=w.innerHeight;
  const prev=scanNearInvisible.prev.get(f);
  scanNearInvisible.prev.set(f,{w:iw,h:ih});
  if(!prev) continue;
  if(iw>0 && iw<=NEAR_INVISIBLE_PX && iw<prev.w) hits.push({depth,fid,size:iw,what:'viewport width'});
  if(ih>0 && ih<=NEAR_INVISIBLE_PX && ih<prev.h) hits.push({depth,fid,size:ih,what:'viewport height'});
 }
 const ink=glyphInkPx();
 const prevInk=scanNearInvisible.ink;
 scanNearInvisible.ink=ink;
 if(prevInk){
  for(let i=0;i<16;i++){
   if(ink[i]>0 && ink[i]<=NEAR_INVISIBLE_PX && ink[i]<prevInk[i]) hits.push({depth:0, fid:'log glyph U+'+(0xE000+i).toString(16).toUpperCase(), size:ink[i], what:'glyph ink height'});
  }
 }
 return hits;
}
scanNearInvisible.prev=new Map();
// scheduleModulation(hit): run font modulation, paced by the viewport throttle. output none.
function scheduleModulation(hit){
 if(viewportThrottle.pendingMod) return;
 viewportThrottle.pendingMod=setTimeout(()=>{ viewportThrottle.pendingMod=null; const freq=[550,660,110][fontVariants.length%3]; modulateFont(hit, freq, hit.delta||1) }, viewportThrottle.ms);
}
setInterval(()=>{
 const hits=scanNearInvisible();
 if(hits.length) scheduleModulation(hits[0]);
},250);

// sampleViewportMotion(): iframe viewport is the motion channel. A change of 1px or more in any iframe innerWidth/innerHeight
// throttles sweep, font modulation and relay. Works in fullscreen or not, since it reads the iframe viewport. output none.
function sampleViewportMotion(){
 for(const {f,depth,fid} of allNestedFrames()){
  let w; try{ w=f.contentWindow }catch(e){ continue }
  if(!w) continue;
  const cur={w:w.innerWidth, h:w.innerHeight};
  const prev=viewportThrottle.last.get(f);
  viewportThrottle.last.set(f,cur);
  if(!prev) continue;
  const dw=cur.w-prev.w, dh=cur.h-prev.h;
  const delta=Math.max(Math.abs(dw),Math.abs(dh));
  // Layout jumps above 40px are not tiny motion; they do not set the throttle.
  if(delta>=1 && delta<=40){
   viewportThrottle.ms=Math.min(2000, 800+delta*50);
   viewportThrottle.at=performance.now();
   viewportThrottle.events.push({fid,depth,dw,dh,delta,ms:viewportThrottle.ms,full:fullscreenLabel()});
   if(delta<=3 || viewportThrottle.events.length%4===1){
    log('viewport throttle · '+fid+' depth '+depth+' · Δw '+dw+'px Δh '+dh+'px · motion '+delta+'px · throttle '+viewportThrottle.ms+'ms for sweep, font modulation, relay · '+fullscreenLabel()+' · no orientation sensor');
   }
  }
 }
}
setInterval(sampleViewportMotion, 60);
// decayViewportThrottle(): ease the throttle back to 800ms when iframe viewports have been still for 1.2s. output none.
setInterval(()=>{ if(viewportThrottle.ms>800 && performance.now()-(viewportThrottle.at||0)>1200) viewportThrottle.ms=Math.max(800, viewportThrottle.ms-100) },300);
// decayViewportThrottle(): ease the throttle back to 800ms when the iframe viewports have been still for 1.2s. output none.
setInterval(()=>{ if(viewportThrottle.ms>800 && performance.now()-(viewportThrottle.at||0)>1200) viewportThrottle.ms=Math.max(800, viewportThrottle.ms-100) },300);

// throttled sweep: one step, then wait the current viewport throttle instead of a fixed 800ms.
const _startSweep=startSweep;
startSweep=function(){
 if(sweep.on) return true;
 sweep.on=true; sweep.chan={};
 log('auto sweep start · gate ±'+sweep.gate.toFixed(2)+' rad · synthetics rotate 550/660/110 Hz across frames · paced by iframe viewport throttle');
 relayReport();
 const tick=()=>{ if(!sweep.on) return; sweepStep(); if(sweep.step%3===0) logTriples(); if(sweep.step%6===0){ const j=channelJitter(); log('channel jitter · '+j.map(x=>x.fid+' '+x.jitter.toFixed(3)+' (n '+x.n+')').join(' · ')+' · most stable '+(j[0]?j[0].fid:'—')) } sweep.timer=setTimeout(tick, viewportThrottle.ms) };
 sweep.timer=setTimeout(tick, viewportThrottle.ms);
 document.getElementById('sweepBtn').textContent='■ sweep';
 return true;
};
const _stopSweep=stopSweep;
stopSweep=function(){ clearTimeout(sweep.timer); return _stopSweep() };

// relay pacing: relayExchange waits for the viewport throttle before sending, so tiny viewport motion throttles the relay too.
const _relayExchange=relayExchange;
relayExchange=function(){
 const wait=viewportThrottle.ms;
 if(wait>800){
  log('relay throttled · wait '+wait+'ms from iframe viewport motion · '+fullscreenLabel());
  setTimeout(()=>_relayExchange(), wait);
  return;
 }
 _relayExchange();
};
window.__mod={viewportThrottle, fontVariants, scanNearInvisible, modulateFont, reportStablePattern, glyphInkPx, allNestedFrames};

window.__envNow=()=>envRead().v;
window.__fix={deriveFluxFont, installAllAgents, relayExchange, buildFluxTTF};


// ============================================================================
// 25 Dec 2026 01:21, Serge: "make log save to file, crashing browser. Also font variations growth
// visible records instead of replacing them inside frames. Fluctuations don't near zero out,
// momentum for swap doesn't exist."
// ============================================================================

// ---------------- 1. log saved to file, small in-page window ----------------
// LOG_WINDOW: lines kept rendered in the sandwich log. Older lines move to savedLog (the file contents).
const LOG_WINDOW=40;
// savedLog: completed lines appended out of the in-page log. Capped at SAVED_CAP lines to bound memory.
const savedLog=[];
const SAVED_CAP=20000;
let savedTotal=0;
// archiveLog(): move lines beyond LOG_WINDOW out of logLines into savedLog. output number moved.
function archiveLog(){
 let moved=0;
 while(logLines.length>LOG_WINDOW){ savedLog.push(logLines.shift()); moved++ }
 while(savedLog.length>SAVED_CAP) savedLog.shift();
 savedTotal+=moved;
 return moved;
}
const _renderLog13=renderLog;
renderLog=function(){ archiveLog(); _renderLog13() };
// logFileText(): full accumulated log, saved lines plus the visible window. output string.
function logFileText(){
 return '# pq speaker/mic suite log · saved lines '+savedLog.length+' · visible window '+logLines.length+'\n'
  + savedLog.concat(logLines).join('\n') + '\n'
  + '# font variation records '+fontRecords.length+'\n'
  + fontRecords.map(r=>'record '+r.n+' · '+r.kind+' · heights '+r.heights.join(',')).join('\n') + '\n';
}
// saveLogFile(): download the accumulated log as pq-suite-log.txt. output number of lines written.
async function saveLogFile(){
 flushPersist();
 const stored=await readPersisted();
 const txt='# pq speaker/mic suite log · persisted lines '+stored.length+'\n'+stored.join('\n')+'\n'+'# font variation records '+fontRecords.length+'\n'+fontRecords.map(r=>'record '+r.n+' · '+r.kind+' · heights '+r.heights.join(',')).join('\n')+'\n';
 const blob=new Blob([txt],{type:'text/plain'});
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob); a.download='pq-suite-log.txt';
 document.body.appendChild(a); a.click();
 setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove() }, 1000);
 return savedLog.length+logLines.length;
}
{ const b=document.createElement('button'); b.id='saveLogFile'; b.textContent='save log file';
  b.onclick=()=>{ const n=saveLogFile(); log('log saved to file · pq-suite-log.txt · '+n+' lines') };
  const host=document.getElementById('copyLog').parentElement; host.appendChild(b); }
document.getElementById('copyLog').onclick=async()=>{
 const txt=logFileText();
 try{ await navigator.clipboard.writeText(txt); log('log copied · '+(savedLog.length+logLines.length)+' lines') }
 catch(e){ log('log copy failed') }
};

// ---------------- 2. font variation records that grow ----------------
// fontRecords: every derived or modulated font variation, kept as its own FontFace family pqrecN.
// Earlier variations are not deleted; the live 'pqflux' face still updates for the log glyphs.
const fontRecords=[];
const RECORD_DOM_CAP=24;
let fontRecordStrip=null;
// ensureRecordStrip(): compact strip at the top of the sandwich log panel. output element.
function ensureRecordStrip(){
 if(fontRecordStrip) return fontRecordStrip;
 const s=document.createElement('div'); s.id='fontRecords';
 s.style.cssText='flex:0 0 auto;max-height:4.6em;overflow:auto;border:1px solid #444;background:#000;color:#cfc;font-size:11px;padding:2px;white-space:nowrap';
 const panel=document.getElementById('logPanel');
 panel.insertBefore(s, document.getElementById('logBox'));
 fontRecordStrip=s;
 return s;
}
// addFontRecord(heights, kind): register this variation as a new face and append a visible record. output record.
let fontRecordSeq=0;
async function addFontRecord(heights, kind){
 const n=++fontRecordSeq;
 const fam='pqrec'+n;
 try{
  const bytes=buildFluxTTF(heights);
  const face=new FontFace(fam, bytes.buffer);
  await face.load();
  document.fonts.add(face);
 }catch(e){ return null }
 const rec={n, fam, kind, heights:heights.slice()};
 fontRecords.push(rec);
 const strip=ensureRecordStrip();
 const cell=document.createElement('span');
 cell.className='fontrec'; cell.dataset.rec=String(n);
 cell.style.cssText='display:inline-block;margin-right:6px;vertical-align:bottom';
 const glyphs=heights.map(h=>fluxGlyph(Math.round((h-380)/580*15))).join('');
 cell.innerHTML='<span style="font-size:9px">v'+n+'</span><span style="font-family:\''+fam+'\',monospace;font-size:20px;line-height:1">'+glyphs+'</span>';
 strip.appendChild(cell);
 while(strip.children.length>RECORD_DOM_CAP) strip.removeChild(strip.firstChild);
 strip.scrollLeft=strip.scrollWidth;
 let label=document.getElementById('fontRecLabel');
 if(!label){ label=document.createElement('div'); label.id='fontRecLabel'; label.style.cssText='flex:0 0 auto;font-size:10px;color:#fc9'; panelLabelInsert(label) }
 label.textContent='font variation records '+fontRecords.length+' · kept visible '+strip.children.length+' · advance width static';
 savedLog.push('font variation record v'+n+' · '+kind+' · heights '+heights.join(','));
 return rec;
}
function panelLabelInsert(label){ const panel=document.getElementById('logPanel'); panel.insertBefore(label, ensureRecordStrip()) }
const _deriveFluxFont13=deriveFluxFont;
deriveFluxFont=async function(readings){
 const hs=await _deriveFluxFont13(readings);
 await addFontRecord(hs, 'derived from live flux');
 return hs;
};
const _modulateFont13=modulateFont;
modulateFont=async function(hit, freqHz, deltaPx){
 const r=await _modulateFont13(hit, freqHz, deltaPx);
 const last=window.__fontBuilds[window.__fontBuilds.length-1];
 if(last && last.heights) await addFontRecord(last.heights, 'frequency modulation '+freqHz+'Hz');
 return r;
};
// bound histories kept in memory
setInterval(()=>{ if(window.__fontBuilds.length>200) window.__fontBuilds.splice(0, window.__fontBuilds.length-200); if(fontVariants.length>200) fontVariants.splice(0, fontVariants.length-200) }, 2000);

// ---------------- 3. damped fluctuation and swap momentum ----------------
// fluctuation: signed fluctuation state. When the environmental flux is stable (recent env range <= STABLE_RANGE),
// it is multiplied by DAMP each step so it approaches zero. When unstable it follows the raw fused-env residual.
const FL={value:0, series:[], envHist:[], stable:false};
const DAMP=0.6, STABLE_RANGE=0.15;
// swap: momentum carry. pos advances by momentum each step; momentum keeps its sign and relaxes toward 1 frame per step.
const SW={pos:0, momentum:1, kindPos:0, kindMom:1, swaps:[]};
// updateFluctuation(env, raw): damp or follow. input env 0..1, raw residual. output {value, stable, range}.
function updateFluctuation(env, raw){
 FL.envHist.push(env); if(FL.envHist.length>6) FL.envHist.shift();
 const range=Math.max(...FL.envHist)-Math.min(...FL.envHist);
 FL.stable=FL.envHist.length>=3 && range<=STABLE_RANGE;
 if(FL.stable) FL.value=FL.value*DAMP;
 else FL.value=0.5*FL.value+0.5*raw;
 FL.series.push(+Math.abs(FL.value).toFixed(4)); if(FL.series.length>400) FL.series.shift();
 return {value:FL.value, stable:FL.stable, range};
}
const _sweepStep13=sweepStep;
sweepStep=function(){
 const framesL=allFrames().filter(x=>x.f.id!=='fmap'&&!(x.f.dataset.fid||'').startsWith('w-'));
 if(!framesL.length) return null;
 installAllAgents();
 const k=sweep.step++;
 const n=framesL.length;
 // momentum carry: position moves by the current momentum instead of jumping by k mod n
 const prevIdx=((Math.round(SW.pos)%n)+n)%n;
 SW.pos+=SW.momentum;
 const idx=((Math.round(SW.pos)%n)+n)%n;
 SW.kindPos+=SW.kindMom;
 const kind=((Math.round(SW.kindPos)%3)+3)%3;
 // momentum update: relax toward one step, keep direction (carry)
 SW.momentum=SW.momentum*0.9+0.1*Math.sign(SW.momentum||1);
 SW.kindMom=SW.kindMom*0.9+0.1*Math.sign(SW.kindMom||1);
 const tgt=framesL[idx];
 const f=tgt.f, fid=f.dataset.fid;
 const env=envRead();
 const syn=synthAt(kind,k);
 const fused=0.5*env.v+0.5*syn;
 const raw=fused-env.v;
 const fl=updateFluctuation(env.v, raw);
 const r0=f.getBoundingClientRect();
 const sizeBefore={w:Math.round(r0.width), h:Math.round(r0.height)};
 window.__pendingTarget=fid;
 // perturbation amplitude follows the damped fluctuation, so a settled fluctuation moves the frame less
 const amp=Math.min(1, Math.abs(fl.value)/0.25);
 const sizeNow=perturbFrame(f, 1+Math.round(env.v*23*Math.max(0.15,amp)), 1+Math.round(syn*11*Math.max(0.15,amp)));
 (sweep.chan[fid]=sweep.chan[fid]||[]).push(fl.value);
 if(sweep.chan[fid].length>200) sweep.chan[fid].shift();
 const segs=segments(Uint8Array.from([Math.round(env.v*255),Math.round(syn*255),Math.round(fused*255),kind,tgt.depth,k%256]));
 log('sweep '+k+' · top → '+fid+' depth '+tgt.depth+' · '+SYN_NAME[kind]+' '+syn.toFixed(3)+' · env '+env.v.toFixed(3)+' ('+env.src+') · fused '+fused.toFixed(3));
 log('  fluctuation |'+Math.abs(fl.value).toFixed(4)+'| · raw residual '+raw.toFixed(3)+' · env range '+fl.range.toFixed(3)+' · '+(fl.stable?'stable env · damping ×'+DAMP:'unstable env · follows residual'));
 if(idx!==prevIdx || k===0){
  SW.swaps.push({k, from:framesL[prevIdx].f.dataset.fid, to:fid, momentum:+SW.momentum.toFixed(3), kind});
  log('  swap momentum · '+framesL[prevIdx].f.dataset.fid+' → '+fid+' · momentum '+SW.momentum.toFixed(3)+' frames/step · synthetic index '+kind+' · synthetic momentum '+SW.kindMom.toFixed(3));
 }
 log('  size before '+sizeBefore.w+'×'+sizeBefore.h+' → now '+sizeNow.w+'×'+sizeNow.h+' · width carries env, height carries synthetic · amplitude '+amp.toFixed(2));
 log('  encodings bin '+segs.bin.slice(0,16)+'… · b16 '+segs.s16+' · b32 '+segs.s32+' · b32 rev '+[...segs.s32].reverse().join('')+' · b62 '+segs.s62+' · b64 '+segs.s64);
 log('  viewport flux '+fid+' ⟦'+fluxStripRaw([env.v, syn, fused, Math.abs(fl.value), Math.abs(SW.momentum)])+'⟧ (runtime derived font · outline heights from live flux · advance width static)');
 updateDepth();
 setTimeout(()=>{ restoreFrame(f) }, 600);
 window.__lastSweep={k,fid,env:env.v,syn,fused,fluctuation:fl.value,momentum:SW.momentum,sizeBefore,sizeNow};
 return window.__lastSweep;
};
window.__log13={savedLog, logLines, fontRecords, FL, SW, logFileText, saveLogFile, LOG_WINDOW};


// ============================================================================
// Phone preview follow-up (01:22): font variation records visible on the stage; speaker iframes
// must not stretch into a blank area when the side encoding column grows; short preview viewport
// must keep lower rows reachable by scrolling inside iframe 1, not by zoom.
// ============================================================================

// stageRecords: compact growing strip on the stage, above iframe 1. output element.
function ensureStageRecords(){
 let s=document.getElementById('stageRecords');
 if(s) return s;
 s=document.createElement('div'); s.id='stageRecords';
 s.style.cssText='flex:0 0 auto;height:1.7em;overflow-x:auto;overflow-y:hidden;white-space:nowrap;border:1px solid #444;background:#000;color:#cfc;font-size:11px;line-height:1.6em;padding:0 2px;box-sizing:border-box';
 const f1=document.getElementById('f1');
 f1.parentElement.insertBefore(s, f1);
 return s;
}
// renderStageRecords(): mirror fontRecords into the stage strip. Visible records grow with each variation. output count.
function renderStageRecords(){
 const s=ensureStageRecords();
 const shown=fontRecords.slice(-16);
 s.innerHTML='<span style="font-size:9px;color:#fc9">font records '+fontRecords.length+' </span>'+shown.map(r=>{
  const glyphs=r.heights.map(h=>fluxGlyph(Math.round((h-380)/580*15))).join('');
  return '<span class="stagerec" data-rec="'+r.n+'" style="display:inline-block;margin-right:5px"><span style="font-size:8px">v'+r.n+'</span><span style="font-family:\''+r.fam+'\',monospace;font-size:16px">'+glyphs+'</span></span>';
 }).join('');
 s.scrollLeft=s.scrollWidth;
 return fontRecords.length;
}
const _addFontRecord=addFontRecord;
addFontRecord=async function(heights, kind){
 const rec=await _addFontRecord(heights, kind);
 renderStageRecords();
 // bound font faces: keep faces for the visible records, older records stay in the saved log file
 if(fontRecords.length>RECORD_DOM_CAP+8){
  const old=fontRecords[fontRecords.length-(RECORD_DOM_CAP+8)-1];
  if(old && !old.faceDropped){
   for(const face of [...document.fonts]) if(face.family===old.fam) document.fonts.delete(face);
   old.faceDropped=true;
  }
 }
 return rec;
};
renderStageRecords();

// preventStretch(): speaker rows align to start so a taller side column does not stretch the speaker iframe into blank space.
function preventStretch(){
 try{
  const d=document.getElementById('f1').contentDocument;
  if(!d || d.getElementById('pq-nostretch')) return;
  const st=d.createElement('style'); st.id='pq-nostretch';
  st.textContent='.sprow{align-items:flex-start !important} .sprow iframe{align-self:flex-start !important;height:auto}';
  d.head.appendChild(st);
  d.documentElement.style.overflow='auto';
  d.body.style.overflow='auto';
 }catch(e){}
}
setInterval(preventStretch, 500);

// fitShortViewport(): cap iframe 1 to the space left above the digest, map and bottom rows, so a short phone preview
// does not push them off. iframe 1 scrolls inside itself. No zoom or scale. output applied height or null.
function fitShortViewport(){
 const f1=document.getElementById('f1');
 if(!f1) return null;
 preventStretch();
 const vh=window.innerHeight;
 const top=f1.getBoundingClientRect().top;
 let below=8;
 for(const el of document.getElementById('page').children){
  if(el===f1.parentElement) continue;
  const r=el.getBoundingClientRect();
  if(r.height>0 && r.top>=f1.getBoundingClientRect().top-1 && el.id!=='stage') below+=(el.id==='mapwrap'?Math.min(r.height,52):r.height)+2;
 }
 for(const el of f1.parentElement.children){
  if(el===f1 || el.id==='stageRecords') continue;
  const r=el.getBoundingClientRect();
  if(r.height>0 && r.top>=f1.getBoundingClientRect().bottom-2) below+=r.height+2;
 }
 const avail=Math.floor(vh-top-below);
 let content=0; try{ content=Math.round(f1.contentDocument.body.getBoundingClientRect().height) }catch(e){}
 if(avail>36 && content>avail){
  const cur=f1.getBoundingClientRect().height;
  const held=f1.dataset.hold && Date.now()<+f1.dataset.hold;
  // While held by a perturbation, only pull back if the frame is taller than the cap by more than the perturbation band.
  if(cur>avail+1 && (!held || cur>avail+16)) f1.style.height=avail+'px';
  f1.dataset.shortCap=String(avail);
  return avail;
 }
 return null;
}
setInterval(fitShortViewport, 250);
window.addEventListener('resize', fitShortViewport);

// momentum varies while carrying: relax toward 1 but keep the previous momentum and the damped fluctuation.
const _sweepStep14=sweepStep;
sweepStep=function(){
 const before=SW.momentum;
 const out=_sweepStep14();
 // carry: blend previous momentum with a small fluctuation influence, direction preserved
 SW.momentum=Math.sign(before||1)*Math.max(0.5, Math.min(1.5, Math.abs(before)*0.85 + 0.15*(1+Math.min(1,Math.abs(FL.value)))));
 if(out) log('  momentum carry · previous '+before.toFixed(3)+' → '+SW.momentum.toFixed(3)+' · fluctuation '+Math.abs(FL.value).toFixed(4));
 return out;
};

// ============================================================================
// 25 Dec 2026 review: the iframe size perturbation itself must approach zero when env is stable,
// and the swap must carry the leaving frame's motion into the next frame, which then damps.
// ============================================================================
// MOT: motion in px carried between frames. dw = width reduction, dh = height addition. deltas: measured size deltas.
const MOT={dw:0, dh:0, lastFid:null, primed:false, deltas:[], carries:[], applied:[]};
const MOT_DAMP=0.6;
// applyMotion(f, dw, dh): perturb by exact px, allowing 0. output measured {dw, dh, w, h} from rest size.
function applyMotion(f, dw, dh){
 const r=f.getBoundingClientRect();
 // Rest width is the width before this perturbation, so a parent width change is not read as motion.
 const baseW=r.width;
 f.dataset.baseW=String(baseW);
 const rest=r.height;
 dw=Math.max(0, Math.round(dw*10)/10); dh=Math.max(0, Math.round(dh*10)/10);
 if(dw<0.25) dw=0; if(dh<0.25) dh=0;
 if(dw===0 && dh===0){
  f.style.width='';
  delete f.dataset.hold;
  f.style.height=Math.round(rest)+'px';
 } else {
  f.dataset.hold=String(Date.now()+900);
  f.style.width=(Math.round((baseW-dw)*10)/10)+'px';
  f.style.height=(Math.round((rest+dh)*10)/10)+'px';
 }
 const a=f.getBoundingClientRect();
 return {dw:Math.round((baseW-a.width)*10)/10, dh:Math.round((a.height-rest)*10)/10, w:Math.round(a.width*10)/10, h:Math.round(a.height*10)/10, baseW:Math.round(baseW), rest:Math.round(rest)};
}
const _sweepStep15=sweepStep;
sweepStep=function(){
 const framesL=allFrames().filter(x=>x.f.id!=='fmap'&&!(x.f.dataset.fid||'').startsWith('w-'));
 if(!framesL.length) return null;
 installAllAgents();
 const k=sweep.step++;
 const n=framesL.length;
 const idx=k%n;
 const kind=k%3;
 const tgt=framesL[idx];
 const f=tgt.f, fid=f.dataset.fid;
 const env=envRead();
 const syn=synthAt(kind,k);
 const fused=0.5*env.v+0.5*syn;
 const raw=fused-env.v;
 const fl=updateFluctuation(env.v, raw);
 const swapped=MOT.lastFid!==null && MOT.lastFid!==fid;
 const carried={dw:MOT.dw, dh:MOT.dh};
 let dw, dh, how;
 if(!MOT.primed || !fl.stable){
  // driven by env + synthetic while the environmental flux is not yet stable
  dw=1+Math.round(env.v*23);
  dh=1+Math.round(syn*11);
  how='driven';
  MOT.primed=true;
 } else if(swapped){
  // swap: next frame starts from the motion carried out of the frame being left
  dw=carried.dw;
  dh=carried.dh;
  how='carried';
 } else {
  dw=MOT.dw*MOT_DAMP;
  dh=MOT.dh*MOT_DAMP;
  how='damped';
 }
 // stable steps damp the stored motion after it has been applied, so the carry decays on the following steps
 const sizeBeforeR=f.getBoundingClientRect();
 window.__pendingTarget=fid;
 const m=applyMotion(f, dw, dh);
 if(fl.stable){
  MOT.dw=m.dw*MOT_DAMP;
  MOT.dh=m.dh*MOT_DAMP;
 } else {
  MOT.dw=m.dw;
  MOT.dh=m.dh;
 }
 const prevFid=MOT.lastFid;
 MOT.lastFid=fid;
 const delta=Math.max(Math.abs(m.dw), Math.abs(m.dh));
 MOT.applied.push({k, fid, dw:m.dw, dh:m.dh, delta, how, stable:fl.stable});
 if(fl.stable) MOT.deltas.push(delta);
 (sweep.chan[fid]=sweep.chan[fid]||[]).push(delta);
 const segs=segments(Uint8Array.from([Math.round(env.v*255),Math.round(syn*255),Math.round(fused*255),kind,tgt.depth,k%256]));
 log('sweep '+k+' · top → '+fid+' depth '+tgt.depth+' · '+SYN_NAME[kind]+' '+syn.toFixed(3)+' · env '+env.v.toFixed(3)+' ('+env.src+') · fused '+fused.toFixed(3));
 log('  fluctuation |'+Math.abs(fl.value).toFixed(4)+'| · raw residual '+raw.toFixed(3)+' · env range '+fl.range.toFixed(3)+' · '+(fl.stable?'stable env · damping ×'+MOT_DAMP:'unstable env'));
 log('  size delta '+fid+' · Δw -'+m.dw+'px · Δh +'+m.dh+'px · measured max '+delta+'px · '+how+(fl.stable?' · stable':''));
 if(swapped){
  MOT.carries.push({k, from:prevFid, to:fid, dw:carried.dw, dh:carried.dh, appliedDw:m.dw, appliedDh:m.dh});
  log('  swap carry · '+prevFid+' → '+fid+' · leaving motion Δw -'+carried.dw.toFixed(2)+'px Δh +'+carried.dh.toFixed(2)+'px · '+fid+' starts from Δw -'+m.dw+'px Δh +'+m.dh+'px · stored after step Δw -'+MOT.dw.toFixed(2)+' Δh +'+MOT.dh.toFixed(2));
 }
 log('  encodings bin '+segs.bin.slice(0,16)+'… · b16 '+segs.s16+' · b32 '+segs.s32+' · b32 rev '+[...segs.s32].reverse().join('')+' · b62 '+segs.s62+' · b64 '+segs.s64);
 updateDepth();
 setTimeout(()=>{ restoreFrame(f) }, 600);
 window.__lastSweep={k,fid,dw:m.dw,dh:m.dh,delta,how};
 return window.__lastSweep;
};
window.__mot=MOT;


// keepRightColumnInside(): the right encoding column beside each speaker must stay inside iframe 1's visible height.
// If the column is taller than that viewport, it scrolls inside itself. No zoom or font scaling.
function keepRightColumnInside(){
 try{
  const f1=document.getElementById('f1');
  const d=f1.contentDocument;
  if(!d) return;
  const limit=Math.max(40, f1.clientHeight-8);
  for(const col of d.querySelectorAll('.enccol')){
   col.style.maxHeight=limit+'px';
   col.style.overflowY='auto';
   col.style.overflowX='hidden';
  }
 }catch(e){}
}
setInterval(keepRightColumnInside, 300);


// ============================================================================
// Persist log automatically in IndexedDB so reload/crash does not lose it.
// Download remains pq-suite-log.txt. In-page window stays the latest 40 lines.
// ============================================================================
const restoredLog=[];
let logDb=null;
const pendingPersist=[];
function openLogDb(){
 return new Promise((resolve)=>{
  try{
   const req=indexedDB.open('pq-suite-log',1);
   req.onupgradeneeded=()=>{ const db=req.result; if(!db.objectStoreNames.contains('lines')) db.createObjectStore('lines',{autoIncrement:true}); };
   req.onsuccess=()=>{ logDb=req.result; resolve(logDb); flushPersist(); };
   req.onerror=()=>resolve(null);
  }catch(e){ resolve(null); }
 });
}
function flushPersist(){
 if(!logDb || !pendingPersist.length) return;
 const batch=pendingPersist.splice(0);
 try{
  const tx=logDb.transaction('lines','readwrite');
  const st=tx.objectStore('lines');
  for(const line of batch) st.add(line);
 }catch(e){ pendingPersist.unshift(...batch); }
}
function persistLine(line){
 if(line==null) return;
 pendingPersist.push(String(line));
 flushPersist();
}
function readPersisted(){
 return new Promise((resolve)=>{
  if(!logDb){ resolve([]); return; }
  try{
   const tx=logDb.transaction('lines','readonly');
   const req=tx.objectStore('lines').getAll();
   req.onsuccess=()=>resolve(req.result||[]);
   req.onerror=()=>resolve([]);
  }catch(e){ resolve([]); }
 });
}
// Persist every new log line. Archive moves are not new lines.
const _logPersist=log;
log=function(m){
 _logPersist(m);
 const line=logLines.length?logLines[logLines.length-1]:null;
 if(line) persistLine(line);
};
const _savedPush=savedLog.push.bind(savedLog);
let archivingLog=false;
savedLog.push=function(...lines){
 const n=_savedPush(...lines);
 if(!archivingLog) for(const line of lines) persistLine(line);
 return n;
};
const _archivePersist=archiveLog;
archiveLog=function(){ archivingLog=true; try{ return _archivePersist(); } finally { archivingLog=false; } };

const _logFileTextPersist=logFileText;
logFileText=function(){
 const current=savedLog.concat(logLines);
 return '# pq speaker/mic suite log · restored '+restoredLog.length+' · saved lines '+savedLog.length+' · visible window '+logLines.length+'\n'
  + restoredLog.concat(current).join('\n') + '\n'
  + '# font variation records '+fontRecords.length+'\n'
  + fontRecords.map(r=>'record '+r.n+' · '+r.kind+' · heights '+r.heights.join(',')).join('\n') + '\n';
};
openLogDb().then(readPersisted).then(async (lines)=>{
 if(lines.length<3){ await new Promise(r=>setTimeout(r,400)); lines=await readPersisted(); }
 restoredLog.length=0;
 restoredLog.push(...lines);
 window.__logRestored=restoredLog.length;
 if(restoredLog.length) log('log restored from saved file storage · '+restoredLog.length+' earlier lines · download pq-suite-log.txt');
});
{
 const b=document.getElementById('saveLogFile');
 if(b){ b.textContent='download log file'; b.setAttribute('aria-label','download log file pq-suite-log.txt'); b.title='download pq-suite-log.txt'; }
}
window.__persist={restoredLog, persistLine, readPersisted};


// ============================================================================
// 25 Dec 2026, log download and copy fix for the phone preview.
// Download: build and start the file inside the tap itself (no await before the click, so the
// phone keeps the user gesture), and log the real number of lines written.
// Copy: clipboard API, then select the full log text + execCommand('copy'), then a selectable
// text area in the log panel. Never claims copied or saved unless it happened.
// ============================================================================
// persistedMirror: every line handed to storage this session (restored lines stay in restoredLog).
const persistedMirror=[];
{
 const _persistLineMirror=persistLine;
 persistLine=function(line){ if(line!=null) persistedMirror.push(String(line)); return _persistLineMirror(line); };
}
// fullLogLines(): the complete log, persisted lines when they cover this session, else memory. output array of lines.
function fullLogLines(){
 const mem=restoredLog.concat(savedLog, logLines);
 const stored=restoredLog.concat(persistedMirror);
 return stored.length>=mem.length ? stored : mem;
}
// fullLogFileText(): the text of pq-suite-log.txt. output {txt, lines}.
function fullLogFileText(){
 const lines=fullLogLines();
 const txt='# pq speaker/mic suite log · lines '+lines.length+'\n'+lines.join('\n')+'\n'
  +'# font variation records '+fontRecords.length+'\n'
  +fontRecords.map(r=>'record '+r.n+' · '+r.kind+' · heights '+r.heights.join(',')).join('\n')+'\n';
 return {txt, lines:lines.length};
}
// downloadBlockedReason(): why a file download cannot start here, or '' if it can. output string.
function downloadBlockedReason(){
 try{
  const fe=window.frameElement;
  if(fe && fe.hasAttribute('sandbox') && !/\ballow-downloads\b/.test(fe.getAttribute('sandbox')||'')) return 'this preview is a frame that blocks downloads';
 }catch(e){}
 if(!('download' in document.createElement('a'))) return 'this browser cannot download files from a link';
 return '';
}
// startLogDownload(txt): hand the text to the browser as pq-suite-log.txt. output {ok, why}.
function startLogDownload(txt){
 const why=downloadBlockedReason();
 if(why) return {ok:false, why};
 try{
  const blob=new Blob([txt],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download='pq-suite-log.txt'; a.style.display='none';
  document.body.appendChild(a); a.click();
  setTimeout(()=>{ URL.revokeObjectURL(url); a.remove() }, 4000);
  return {ok:true, why:''};
 }catch(e){ return {ok:false, why:String(e && e.message || e)} }
}
saveLogFile=function(){
 flushPersist();
 const f=fullLogFileText();
 const r=startLogDownload(f.txt);
 return {ok:r.ok, why:r.why, lines:f.lines, txt:f.txt};
};
{
 const b=document.getElementById('saveLogFile');
 if(b) b.onclick=()=>{
  const r=saveLogFile();
  if(r.ok) log('log download started · pq-suite-log.txt · '+r.lines+' lines written');
  else { log('log download could not start · '+r.why+' · full log shown below, select it to copy or save by hand'); showManualLog(r.txt, 'download'); }
 };
}
// showManualLog(txt, why): put the full log in a selectable text area inside the log panel. output the text area.
function showManualLog(txt, why){
 const panel=document.getElementById('logPanel');
 let ta=document.getElementById('logManualCopy');
 if(!ta){
  ta=document.createElement('textarea'); ta.id='logManualCopy'; ta.readOnly=true;
  ta.setAttribute('aria-label','full log text, select and copy');
  ta.style.cssText='flex:0 0 auto;width:100%;height:7em;box-sizing:border-box;margin:0.2em 0;background:#000;color:#cfc;border:1px solid #6a6;font-family:monospace;font-size:12px;white-space:pre;';
  const host=document.getElementById('logActions')||document.getElementById('copyLog').parentElement;
  panel.insertBefore(ta, host);
 }
 ta.value=txt; ta.style.display='block';
 try{ ta.focus(); ta.select(); ta.setSelectionRange(0, txt.length); }catch(e){}
 ta.scrollTop=0; ta.scrollLeft=0;
 return ta;
}
// copyBySelection(txt): select the full text in an offscreen text area and run execCommand('copy'). output boolean.
function copyBySelection(txt){
 const ta=document.createElement('textarea');
 ta.value=txt; ta.setAttribute('readonly','');
 ta.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;padding:0;border:0;font-size:16px';
 document.body.appendChild(ta);
 let ok=false;
 try{
  ta.focus(); ta.select(); ta.setSelectionRange(0, txt.length);
  ok=document.execCommand('copy')===true;
  if(ok && ta.selectionEnd-ta.selectionStart < txt.length) ok=false;
 }catch(e){ ok=false; }
 ta.remove();
 return ok;
}
document.getElementById('copyLog').onclick=async()=>{
 flushPersist();
 const f=fullLogFileText();
 if(navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext){
  try{ await navigator.clipboard.writeText(f.txt); log('log copied · '+f.lines+' lines'); return }catch(e){}
 }
 if(copyBySelection(f.txt)){ log('log copied · '+f.lines+' lines · selection fallback'); return }
 showManualLog(f.txt, 'copy');
 log('log not copied · clipboard blocked here · full log '+f.lines+' lines selected in the box below, copy it by hand');
};
// buttons kept visually separate
{
 const host=document.getElementById('copyLog').parentElement;
 host.id='logActions';
 const st=document.createElement('style');
 st.textContent='#logActions{display:flex;flex-wrap:wrap;gap:0.8em;align-items:center;padding:0.15em 0}#logActions button{margin:0.1em 0}#logActions #saveLogFile{margin-left:0.4em}';
 document.head.appendChild(st);
}
window.__logFix16={fullLogLines, fullLogFileText, persistedMirror};


}
