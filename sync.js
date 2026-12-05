/* ซิงก์ข้อมูลแอปทริปข้ามเครื่องผ่าน GitHub Gist (secret)
   - โหลดไฟล์นี้ใน <head> ก่อนสคริปต์อื่น เพื่อจับทุกการบันทึกลง localStorage
   - token และ gist id เก็บในเครื่องเท่านั้น (key: travel-sync) ไม่ถูกซิงก์ */
(function(){
const CFG='travel-sync',META='travel-sync-meta',FILE='travel-data.json',DESC='travel-app-sync';
const synced=k=>k==='travel-trips-v1'||k==='cq-checklist-v1'||k.startsWith('travel-exp-');
const LS=window.localStorage;if(!LS)return;
const P=Storage.prototype,oSet=P.setItem,oRem=P.removeItem,oGet=P.getItem;
const get=k=>{try{return oGet.call(LS,k)}catch(e){return null}};
const put=(k,v)=>{try{oSet.call(LS,k,v)}catch(e){}};
const jget=k=>{try{return JSON.parse(get(k)||'null')}catch(e){return null}};
let cfg=jget(CFG)||{};let meta=jget(META)||{};
const on=()=>!!(cfg.token&&cfg.gist);
let timer=null,busy=false,again=false,state='idle',lastErr='';
const listeners=[];const emit=()=>listeners.forEach(f=>{try{f(status())}catch(e){}});
function status(){return{on:on(),state,last:cfg.last||null,err:lastErr,gist:cfg.gist||null}}
function touch(k){meta[k]=Date.now();put(META,JSON.stringify(meta));if(on()){clearTimeout(timer);timer=setTimeout(()=>sync(),2500)}}
P.setItem=function(k,v){oSet.call(this,k,v);if(this===LS&&synced(String(k)))touch(String(k))};
P.removeItem=function(k){oRem.call(this,k);if(this===LS&&synced(String(k)))touch(String(k))};
function api(path,opt){opt=opt||{};return fetch('https://api.github.com'+path,Object.assign({},opt,{headers:Object.assign({'Accept':'application/vnd.github+json','Authorization':'Bearer '+cfg.token,'X-GitHub-Api-Version':'2022-11-28'},opt.body?{'Content-Type':'application/json'}:{})})).then(async r=>{
if(r.status===401)throw new Error('token ไม่ถูกต้องหรือหมดอายุ');if(r.status===403||r.status===404)throw new Error(r.status===404?'ไม่พบ Gist หรือ token ไม่มีสิทธิ์ gist':'GitHub ปฏิเสธคำขอ ('+r.status+')');
if(!r.ok)throw new Error('GitHub ตอบกลับ '+r.status);return r.status===204?null:r.json()})}
function local(){const keys={};for(let i=0;i<LS.length;i++){const k=LS.key(i);if(synced(k))keys[k]={v:get(k),t:meta[k]||0}}
Object.keys(meta).forEach(k=>{if(synced(k)&&!(k in keys))keys[k]={v:null,t:meta[k]}});return keys}
function mergeExp(a,b){let x,y;try{x=JSON.parse(a.v||'null')}catch(e){}try{y=JSON.parse(b.v||'null')}catch(e){}
if(!x||!y||!Array.isArray(x.list)||!Array.isArray(y.list))return a.t>=b.t?a:b;
const newer=a.t>=b.t?x:y,del=new Set([...(x.del||[]),...(y.del||[])]),seen=new Map();
[...x.list,...y.list].forEach(i=>{if(i&&i.id&&!del.has(i.id)&&!seen.has(i.id))seen.set(i.id,i)});
return{v:JSON.stringify(Object.assign({},newer,{list:[...seen.values()],del:[...del]})),t:Math.max(a.t,b.t)}}
function merge(L,R){const out={},ks=new Set([...Object.keys(L),...Object.keys(R)]);
ks.forEach(k=>{const a=L[k],b=R[k];if(!a)out[k]=b;else if(!b)out[k]=a;else if(k.startsWith('travel-exp-')&&a.v!==null&&b.v!==null)out[k]=mergeExp(a,b);else out[k]=a.t>b.t?a:b});return out}
async function pull(){const g=await api('/gists/'+cfg.gist);const f=g.files&&g.files[FILE];if(!f)return{};
let txt=f.content;if(f.truncated&&f.raw_url)txt=await fetch(f.raw_url).then(r=>r.text());
try{const d=JSON.parse(txt||'{}');return d.keys||{}}catch(e){return{}}}
async function sync(opts){opts=opts||{};if(!on())return;if(busy){again=true;return}
busy=true;state='syncing';lastErr='';emit();
try{const L=local(),R=await pull(),M=merge(L,R);let changed=false;
Object.keys(M).forEach(k=>{const m=M[k],l=L[k];if(!l||l.v!==m.v){changed=true;if(m.v===null)oRem.call(LS,k);else put(k,m.v)}meta[k]=m.t});
put(META,JSON.stringify(meta));
const same=Object.keys(M).length===Object.keys(R).length&&Object.keys(M).every(k=>R[k]&&R[k].v===M[k].v);
if(!same)await api('/gists/'+cfg.gist,{method:'PATCH',body:JSON.stringify({files:{[FILE]:{content:JSON.stringify({app:'travel',v:1,updated:new Date().toISOString(),keys:M})}}})});
cfg.last=Date.now();put(CFG,JSON.stringify(cfg));state='ok';emit();
if(changed&&!opts.noReload)reloadSoon();}
catch(e){state=navigator.onLine===false?'offline':'error';lastErr=e.message||String(e);emit()}
finally{busy=false;if(again){again=false;setTimeout(()=>sync(),500)}}}
function reloadSoon(){const typing=()=>{const a=document.activeElement;return a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)};
const go=()=>{if(typing()){setTimeout(go,3000);return}location.reload()};go()}
async function connect(token){cfg={token:token.trim()};lastErr='';state='syncing';emit();
try{let page=1,found=null;while(!found&&page<=5){const l=await api('/gists?per_page=100&page='+page);if(!l.length)break;found=l.find(g=>g.description===DESC&&g.files&&g.files[FILE]);page++}
if(found){cfg.gist=found.id;Object.keys(meta).forEach(k=>meta[k]=0);for(let i=0;i<LS.length;i++){const k=LS.key(i);if(synced(k))meta[k]=0}put(META,JSON.stringify(meta))}else{const g=await api('/gists',{method:'POST',body:JSON.stringify({description:DESC,public:false,files:{[FILE]:{content:JSON.stringify({app:'travel',v:1,keys:{}})}}})});cfg.gist=g.id}
put(CFG,JSON.stringify(cfg));await sync();return{ok:true,existing:!!found}}
catch(e){cfg={};put(CFG,'{}');state='error';lastErr=e.message||String(e);emit();return{ok:false,err:lastErr}}}
function disconnect(){cfg={};put(CFG,'{}');state='idle';lastErr='';emit()}
window.TravelSync={status,sync:()=>sync(),connect,disconnect,onChange:f=>{listeners.push(f);f(status())}};
/* ป้ายสถานะมุมล่าง */
function badge(){if(document.getElementById('sync-badge'))return;const b=document.createElement('a');b.id='sync-badge';
const home=location.pathname.includes('/chongqing-')?'../':'./';b.href=home+'#sync';
b.style.cssText='position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:20;display:flex;align-items:center;gap:6px;min-height:36px;padding:0 12px;border-radius:18px;font:600 13px Sarabun,system-ui,sans-serif;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.15);background:#fff;color:#241513;border:1px solid #eadcda';
document.body.appendChild(b);
const T={idle:'',syncing:'กำลังซิงก์…',ok:'ซิงก์แล้ว',offline:'ออฟไลน์ · จะซิงก์เมื่อออนไลน์',error:'ซิงก์ไม่สำเร็จ'};
const C={syncing:'#7a6461',ok:'#1d6b4b',offline:'#7a6461',error:'#c8261c'};
TravelSync.onChange(s=>{document.body.style.paddingBottom=s.on?'64px':'';b.hidden=!s.on;b.style.display=s.on?'flex':'none';b.innerHTML='';const d=document.createElement('i');d.style.cssText='width:8px;height:8px;border-radius:50%;background:'+(C[s.state]||'#7a6461');b.append(d,document.createTextNode(T[s.state]||'ซิงก์'));b.title=s.err||''})}
function start(){badge();if(on())sync()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
document.addEventListener('visibilitychange',()=>{if(!on())return;if(document.visibilityState==='visible')sync();else if(timer){clearTimeout(timer);sync({noReload:true})}});
window.addEventListener('online',()=>{if(on())sync()});
})();
