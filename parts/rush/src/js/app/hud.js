/* ---------- HUD ---------- */
$('hx').onclick=()=>{const on=$('hud').dataset.all==='0';$('hud').dataset.all=on?'1':'0';$('hx').setAttribute('aria-expanded',on);updHud();if(!moved)fit(350)};
function drawSpark(){
 const c=$('spark'),w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;const dpr=Math.min(2,devicePixelRatio||1);
 if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
 const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,w,h);const Hs=cur.hist;if(Hs.length<2)return;
 const ink=getComputedStyle(c).color,mx=Math.max(100,...Hs.map(v=>v[0])),st=w/119,off=120-Hs.length;
 x.fillStyle='rgba(229,72,77,.45)';x.beginPath();x.moveTo(off*st,h);Hs.forEach((v,i)=>x.lineTo((off+i)*st,h-v[1]*h));x.lineTo((off+Hs.length-1)*st,h);x.closePath();x.fill();
 x.strokeStyle=ink;x.lineWidth=1.6;x.beginPath();Hs.forEach((v,i)=>{const y=h-2-(v[0]/mx)*(h-4);i?x.lineTo((off+i)*st,y):x.moveTo((off+i)*st,y)});x.stroke();
}
// Which numbers show. The camera needs to know before it frames the model, because the box must not cover any of it.
function statBox(){
 updMeter();const st=ls?LESSONS[ls.i].stat||'ok':'both';$('h-a').hidden=st==='lat'&&cur.err<.005;$('h-b').hidden=$('h-w').hidden=st==='ok';$('h-d').hidden=!bd}
function updHud(){
 const s=cur,lean=ls||bd;statBox();$('h-rps').textContent=fmt(s.rate)+'/s';
 const ok=(1-s.err)*100;$('h-ok').textContent=(s.err<.0005?'100':lean?Math.min(99,Math.round(ok)):ok.toFixed(1))+'%';$('h-ok').classList.toggle('bad',s.err>.01);
 const dn=s.nodes.find(n=>n.down);let best=null;for(const n of s.nodes){if(asks(n)||n.down||(n.q&&!(n.secs>=1)))continue;if(!best||n.util>best.util)best=n}
 if(dn){$('h-hl').textContent='Failed';$('h-hot').textContent=dn.name;$('h-hot').classList.add('bad')}
 else if(best){$('h-hl').textContent='Busiest';$('h-hot').textContent=`${best.name} ${best.q?qTxt(best):pct(best)}`;$('h-hot').classList.toggle('bad',best.util>1)}
 const sub=[];if(s.deg>.001)sub.push(`${(s.deg*100).toFixed(0)}% degraded (fallback answers)`);if(G.daily){const h=clockH(s.t);sub.push(`Simulated time ${String(Math.floor(h)).padStart(2,'0')}:${String(Math.floor(h%1*60)).padStart(2,'0')}`)}
 if(s.spikeEnd>s.t)sub.push('Spike in progress');if(!sub.length&&$('hud').dataset.all==='1')sub.push('latency line, errors in red, last 60 s');
 $('hsub').textContent=lean?'':sub.join(', ').replace(/^./,c=>c.toUpperCase());
 drawSpark();
 document.querySelectorAll('#evs .chip.ev').forEach(b=>{const e=cur.def.events[+b.dataset.ev];b.classList.toggle('on',!!(e&&e.secs&&cur.timers.some(x=>x.ev===e)))});
 $('spike').classList.toggle('on',s.spikeEnd>s.t);
 for(const n of s.nodes){
  const el=n.v.el;let cls='nl';const hot=n.down?false:(n.util>1||n.pF>.01),warm=!hot&&(n.util>.75||n.flag);
  if(n.down)cls+=' down';else if(hot)cls+=' hot';else if(warm)cls+=' warm';else if(n.v.far)cls+=' far';if(sel===n.id)cls+=' sel';
  if(el.className!==cls)el.className=cls;
  // A number shows up only when it matters: the part is busy, broken, or the one you tapped.
  let m='';if(n.down)m=n.bypass&&n.hit0!=null?'down, bypassed':'down';else if(n.note)m=n.note;else if(asks(n))m=sel===n.id?fmt(n.in)+'/s':'';else if(n.q)m=n.stall||n.secs>=1||sel===n.id?qTxt(n):'';else if(hot||warm||sel===n.id)m=pct(n);
  const load=calm()&&!asks(n)&&!n.q&&!n.down&&!walking()&&!tracing()?Math.min(1,n.util):0;el.toggleAttribute('data-load',load>.12);n.v.load.style.setProperty('--u',Math.round(load*20)*5+'%');if(calm())m=n.down?'broken':n.note||'';
  if(n.pending.length)m+=` +${n.pending.length} starting`;if(n.respawn.length)m+=' restarting';
  if(n.v.mt.textContent!==m)n.v.mt.textContent=m;
  const c=many(n)&&n.n>1?'×'+n.n:'';if(n.v.xn.textContent!==c)n.v.xn.textContent=c;
  n.v.w=el.offsetWidth;n.v.h=el.offsetHeight;
 }
 updPanel();updWaits();
}
