/* บันทึกรายรับรายจ่ายของทริป: mountExpenses(element, tripKey, {start:'YYYY-MM-DD', end:'YYYY-MM-DD', cur:'CNY', rate:4.8}) */
(function(){
const CSS=`
.xp{padding-top:20px;display:grid;grid-template-columns:minmax(0,1fr);gap:20px}
@media(min-width:900px){.xp{grid-template-columns:minmax(0,5fr) minmax(0,7fr);align-items:start}}
.xp-sum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.xp-sum div{border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:12px}
.xp-sum b{display:block;font:700 clamp(20px,4vw,28px)/1.1 Prompt,sans-serif;white-space:nowrap}
.xp-sum span{font-size:14px;color:var(--mute)}
.xp-sum small{display:block;font-size:13px;color:var(--mute);white-space:nowrap}
.xp-in b{color:light-dark(#1d6b4b,#86d0ae)}.xp-out b{color:var(--red)}
.xp form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;border:1px solid var(--line);border-radius:14px;padding:16px;background:var(--panel)}
.xp form .full{grid-column:1/-1}
.xp form input,.xp form select{font:16px Sarabun,sans-serif;min-height:44px;padding:0 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);width:100%}
.xp-type{display:flex;gap:0;border:1px solid var(--line);border-radius:22px;overflow:hidden}
.xp-type label{flex:1;display:flex;align-items:center;justify-content:center;min-height:44px;cursor:pointer;font-weight:600}
.xp-type input{position:absolute;opacity:0;pointer-events:none}
.xp-type label:has(input:checked){background:var(--ink);color:var(--bg)}
.xp-type label:has(input:focus-visible){outline:3px solid var(--red)}
.xp-amt{display:flex;gap:8px}.xp form .xp-amt input{flex:1;width:auto}.xp form .xp-amt select{width:96px;flex:none}
.xp [hidden]{display:none!important}
.xp h3{font:700 18px/1.2 Prompt,sans-serif;margin:16px 0 8px}
.xp-cat{display:grid;grid-template-columns:minmax(0,7em) minmax(0,1fr) auto;gap:6px 10px;align-items:center;font-size:15px}
.xp-cat i{display:block;height:12px;border-radius:6px;background:var(--red);min-width:2px}
.xp-cat span:last-child{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.xp-day{border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:8px 16px;margin-bottom:12px}
.xp-day h4{display:flex;justify-content:space-between;gap:8px;font:700 16px Prompt,sans-serif;margin:8px 0}
.xp-day h4 span{font:600 15px Sarabun,sans-serif;color:var(--mute);white-space:nowrap}
.xp-row{display:grid;grid-template-columns:minmax(0,1fr) auto 44px;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}
.xp-row .a{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;font-weight:600}
.xp-row .a small{display:block;font-weight:400;color:var(--mute);font-size:13px}
.xp-row.in .a{color:light-dark(#1d6b4b,#86d0ae)}
.xp-row .m{font-size:13px;color:var(--mute)}
.xp-tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
.xp-tools label{display:flex;align-items:center;gap:6px;font-size:15px}
.xp-tools input{width:90px;font:16px Sarabun,sans-serif;min-height:44px;padding:0 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink)}
.xp button:not(.xp-x){font:600 15px Sarabun,sans-serif;min-height:44px;padding:0 16px;border-radius:22px;border:1px solid var(--line);background:var(--panel);color:var(--ink);cursor:pointer}
.xp button.primary{background:var(--red);color:#fff;border-color:var(--red);font-size:16px}
.xp button:focus-visible,.xp input:focus-visible,.xp select:focus-visible{outline:3px solid var(--red);outline-offset:2px}
.xp-x{border:0;background:none;color:var(--mute);font-size:20px;min-height:40px;padding:0;cursor:pointer}
`;
if(!document.getElementById('xp-css')){const s=document.createElement('style');s.id='xp-css';s.textContent=CSS;document.head.appendChild(s)}
const OUT=['อาหาร','เดินทาง','ที่พัก','ช้อปปิ้ง / ของฝาก','ค่าเข้าชม','ซิม / อินเทอร์เน็ต','อื่นๆ'];
const IN=['เบี้ยเลี้ยง','เงินเบิกบริษัท','แลกเงิน / ถอนเงิน','อื่นๆ'];
const PAY=['เงินสด','Alipay','WeChat Pay','บัตรเครดิต'];
const WD=['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'],MO=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ds=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const n2=v=>v.toLocaleString('th-TH',{minimumFractionDigits:0,maximumFractionDigits:2});
const SYM={CNY:'¥',JPY:'¥',USD:'$',EUR:'€',GBP:'£',KRW:'₩',HKD:'HK$',TWD:'NT$',SGD:'S$',VND:'₫',MYR:'RM',THB:'฿'};
window.mountExpenses=function(el,key,opt){
const C=(opt.cur||'CNY').toUpperCase(),S=SYM[C]||C+' ',local=C!=='THB';
const K='travel-exp-'+key;const DEF={CNY:4.8,JPY:0.23,USD:34,EUR:38,GBP:44,KRW:0.024,HKD:4.4,TWD:1.05,SGD:26,VND:0.0013,MYR:7.6};let st={rate:opt.rate||DEF[C]||1,cur:C,list:[],del:[]};
try{const s=JSON.parse(localStorage.getItem(K)||'null');if(s)st=Object.assign(st,s)}catch(e){}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(st))}catch(e){}};
const now=new Date(),td=ds(now);const defDate=()=>(td>=opt.start&&td<=opt.end)?td:opt.start;
const thb=x=>x.cur==='THB'?x.amt:x.amt*(local?st.rate:1);
el.innerHTML=`<div class="xp"><div>
<div class="xp-sum"><div class="xp-in"><span>รายรับ</span><b data-s="in"></b><small data-s="in2"></small></div><div class="xp-out"><span>รายจ่าย</span><b data-s="out"></b><small data-s="out2"></small></div><div><span>คงเหลือ</span><b data-s="bal"></b><small data-s="bal2"></small></div></div>
<form style="margin-top:16px" novalidate>
<div class="xp-type full" role="radiogroup" aria-label="ประเภท"><label><input type="radio" name="ty" value="out" checked>รายจ่าย</label><label><input type="radio" name="ty" value="in">รายรับ</label></div>
<div class="xp-amt full"><input name="amt" type="number" inputmode="decimal" step="0.01" min="0" placeholder="จำนวนเงิน" aria-label="จำนวนเงิน" required><select name="cur" aria-label="สกุลเงิน"${local?'':' hidden'}><option>${C}</option>${local?'<option>THB</option>':''}</select></div>
<select name="cat" aria-label="หมวด"></select>
<select name="pay" aria-label="จ่ายด้วย">${PAY.map(p=>`<option>${p}</option>`).join('')}</select>
<input name="date" type="date" aria-label="วันที่" min="${opt.start}" max="${opt.end}">
<input name="note" placeholder="รายละเอียด เช่น หม้อไฟ" aria-label="รายละเอียด">
<button class="primary full" type="submit" style="min-height:48px">บันทึก</button>
</form>
<h3>แยกตามหมวด (รายจ่าย)</h3><div class="xp-cat" data-s="cats"></div>
</div><div>
<div class="xp-tools">${local?`<label title="แก้ตามเรทที่แลกจริง">เรท 1 ${C} = <input data-s="rate" type="number" inputmode="decimal" step="0.01" min="0" aria-label="อัตราแลกเปลี่ยน"> บาท</label>`:''}<button type="button" data-s="csv">ดาวน์โหลด CSV</button><button type="button" data-s="undo" hidden>เลิกลบ</button></div>
<div data-s="list"></div></div></div>`;
const q=s=>el.querySelector(`[data-s="${s}"]`);const f=el.querySelector('form');
const setCats=()=>{const ty=f.ty.value;f.cat.innerHTML=(ty==='in'?IN:OUT).map(c=>`<option>${c}</option>`).join('');f.pay.disabled=ty==='in'};
f.addEventListener('change',e=>{if(e.target.name==='ty')setCats();if(e.target.name==='cur'){st.cur=f.cur.value;save()}});
f.cur.value=[...f.cur.options].some(o=>o.value===st.cur)?st.cur:C;f.date.value=defDate();setCats();
if(q('rate')){q('rate').value=st.rate;q('rate').addEventListener('input',e=>{const v=parseFloat(e.target.value);if(v>0){st.rate=v;save();render()}})}
let last=null;
f.addEventListener('submit',e=>{e.preventDefault();const amt=parseFloat(f.amt.value);if(!(amt>0)){f.amt.focus();return}
st.list.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),ty:f.ty.value,amt,cur:f.cur.value,cat:f.cat.value,pay:f.ty.value==='in'?'':f.pay.value,date:f.date.value||defDate(),note:f.note.value.trim(),at:new Date().toISOString()});
f.amt.value='';f.note.value='';save();render();f.amt.focus()});
q('list').addEventListener('click',e=>{const id=e.target.dataset&&e.target.dataset.x;if(!id)return;last=st.list.find(x=>x.id===id);st.list=st.list.filter(x=>x.id!==id);st.del=(st.del||[]).concat(id);save();render();q('undo').hidden=false});
q('undo').addEventListener('click',()=>{if(last){st.list.push(last);st.del=(st.del||[]).filter(d=>d!==last.id);last=null;save();render()}q('undo').hidden=true});
q('csv').addEventListener('click',()=>{const rows=[['วันที่','ประเภท','หมวด','รายละเอียด','จ่ายด้วย','จำนวน','สกุลเงิน','บาท (เรท '+st.rate+')']];
[...st.list].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.at<b.at?-1:1).forEach(x=>rows.push([x.date,x.ty==='in'?'รายรับ':'รายจ่าย',x.cat,x.note,x.pay,x.amt,x.cur,thb(x).toFixed(2)]));
const csv='﻿'+rows.map(r=>r.map(c=>{c=String(c);if(/^[=+\-@]/.test(c))c="'"+c;return /[",\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(',')).join('\n');
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='ค่าใช้จ่าย-'+key+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)});
function render(){
const sum=ty=>st.list.filter(x=>x.ty===ty).reduce((s,x)=>s+thb(x),0);const i=sum('in'),o=sum('out'),b=i-o;
q('in').textContent='฿'+n2(Math.round(i));q('out').textContent='฿'+n2(Math.round(o));q('bal').textContent=(b<0?'-':'')+'฿'+n2(Math.round(Math.abs(b)));
if(local){q('in2').textContent=S+n2(Math.round(i/st.rate));q('out2').textContent=S+n2(Math.round(o/st.rate));q('bal2').textContent=(b<0?'-':'')+S+n2(Math.round(Math.abs(b)/st.rate))}
const bc={};st.list.filter(x=>x.ty==='out').forEach(x=>bc[x.cat]=(bc[x.cat]||0)+thb(x));const mx=Math.max(1,...Object.values(bc));
q('cats').innerHTML=Object.entries(bc).sort((a,b)=>b[1]-a[1]).map(([c,v])=>`<span>${esc(c)}</span><i style="width:${(v/mx*100).toFixed(1)}%"></i><span>฿${n2(Math.round(v))}</span>`).join('')||'<span style="grid-column:1/-1;color:var(--mute)">ยังไม่มีรายจ่าย</span>';
const byD={};st.list.forEach(x=>(byD[x.date]=byD[x.date]||[]).push(x));
q('list').innerHTML=Object.keys(byD).sort().reverse().map(k=>{const d=pd(k),l=byD[k].sort((a,b)=>a.at<b.at?1:-1),out=l.filter(x=>x.ty==='out').reduce((s,x)=>s+thb(x),0);
return `<div class="xp-day"><h4>${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}<span>จ่าย ฿${n2(Math.round(out))}</span></h4>${l.map(x=>`<div class="xp-row ${x.ty}"><div><div>${esc(x.note||x.cat)}</div><div class="m">${esc(x.cat)}${x.pay?' · '+esc(x.pay):''}</div></div><div class="a">${x.ty==='in'?'+':'-'}${x.cur==='THB'?'฿':S}${n2(x.amt)}${x.cur!=='THB'?`<small>฿${n2(Math.round(thb(x)))}</small>`:''}</div><button class="xp-x" data-x="${esc(x.id)}" aria-label="ลบรายการ">×</button></div>`).join('')}</div>`}).join('')||'<p style="color:var(--mute)">ยังไม่มีรายการ เริ่มบันทึกได้จากฟอร์มด้านซ้าย</p>';
if(opt.onChange)opt.onChange({in:i,out:o,count:st.list.length});
}
render();
};
})();
