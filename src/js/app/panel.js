/* ---------- Panel ---------- */
// Extra detail hides behind a fold. Text with '||' in it shows the part before and folds the part after.
const opened=new Set(),fold=(id,title,html)=>html?`<details class="more" data-m="${id}" ${opened.has(id)?'open':''}><summary data-f="m-${id}">${title}</summary>${html}</details>`:'';
const brief=(t,id,mid='')=>{const [a,b]=t.split('||');return `<p>${md(a)}</p>${mid}${b?fold(id,'Tell me more',`<p>${md(b)}</p>`):''}`};
$('pbody').addEventListener('toggle',e=>{const m=e.target.dataset.m;if(m)opened[e.target.open?'add':'delete'](m)},true);
// Read out by a screen reader, never shown.
const announce=t=>{const e=$('live');e.textContent='';requestAnimationFrame(()=>{e.textContent=t.replace(/[`*]/g,'')})};
let byKey=false;addEventListener('keydown',()=>{byKey=true},true);addEventListener('pointerdown',()=>{byKey=false},true); // how the last thing was done
// Redrawing replaces every button. The focus goes back to the same one, or else to the closest thing that's still there.
const heldIn=()=>{const e=document.activeElement;return $('pbody').contains(e)?{f:e.dataset.f||'',k:e.dataset.kb,i:e.dataset.i}:null};
function giveBack(h){
 const b=$('pbody');if(!h||b.contains(document.activeElement))return;
 const at=q=>[...b.querySelectorAll(q)].filter(x=>x.getClientRects().length&&!x.disabled),task=/^t-/.test(h.f),chose=/^(o-|kt-|ask)/.test(h.f);
 const e=h.f&&at(`[data-f="${h.f}"]`)[0]||chose&&at('[data-f="next"],.op,[data-kt]')[0]||h.k&&at(`[data-kb="${h.k}"]`)[0]||task&&(at(`.task:not(.ok) [data-i="${h.i}"]`)[0]||at('.task.ok').pop())||at('h2')[0]||at('[aria-current]')[0];
 if(!e)return;if(!e.matches('button,summary,input,select,textarea'))e.tabIndex=-1;e.focus({preventScroll:!byKey||e.dataset.f===h.f&&!!h.f});
}
// Another screen: with the keyboard you carry on from its title, not from a button that is gone or that sits below everything new.
function settle(){
 const e=document.activeElement,b=$('pbody'),shut=mobile()&&!calm()&&!ls&&!bd&&!$('panel').classList.contains('open');if(!byKey||e&&e!==document.body&&!b.contains(e)&&e.getClientRects().length)return;
 if(e)e.blur();if($('wl')){$('wl').focus();return}if(!shut)giveBack({f:''});
 if(!b.contains(document.activeElement))($('crumbs').querySelector('button')||$('guide')).focus({preventScroll:true}); // on a phone the panel can be closed
}
const getI=(n,k)=>n.d[k]!==undefined?n.d[k]:n.L[k];
function renderPanel(){
 const h=heldIn();drawPanel();drawStrip();renderGuide();giveBack(h);keepPlace();
 const bar=$('pbody').querySelector('.lnav');$('panel').style.scrollPaddingBottom=bar?bar.offsetHeight+10+'px':''; // what gets the focus must not end up behind the bar
}
// Scrolls the panel until you see this, but never so far that the button you’re on with the keyboard goes out of sight.
function bringUp(e){
 const p=$('panel'),q=p.getBoundingClientRect(),end=q.bottom-(parseFloat(p.style.scrollPaddingBottom)||0),r=e.getBoundingClientRect(),at=document.activeElement;
 let by=r.top<q.top?r.top-q.top:r.bottom>end?Math.min(r.bottom-end,r.top-q.top):0;
 if(byKey&&at!==e&&$('pbody').contains(at)){const a=at.getBoundingClientRect();by=by>0?Math.min(by,Math.max(0,a.top-q.top-8)):Math.max(by,Math.min(0,a.bottom-end+8))}
 if(by)p.scrollBy({top:by,behavior:RM?'auto':'smooth'});
}
// Keeps the marked line of code in view.
function keepLine(){
 const p=$('panel'),on=$('pbody').querySelector('.cl.on');if(!on)return;
 const r=on.getBoundingClientRect(),q=p.getBoundingClientRect(),bar=$('pbody').querySelector('.lnav').offsetHeight;if(r.bottom>q.bottom-bar-8||r.top<q.top+8)p.scrollTop+=r.top-q.top-60;
}
// The words from these texts that a beginner may not know yet.
const wordFold=(...texts)=>{const w=wordsIn(...texts);return w.length?fold('words','Words used here',wordList(w)):''};
function drawPanel(){
 if(waits){renderWaits();return}
 if(bd){renderBuild();return}
 const b=$('pbody'),d=cur.def,n=sel&&cur.N[sel];
 if(!n&&ls){
  const p=$('panel'),y=p.scrollTop;b.innerHTML=renderLesson();p.scrollTop=y;keepLine();return;
 }
 if(calm()){b.innerHTML=n?partCard(n):exploreCard();return}
 if(!n){
  const [lead,rest]=(d.sum.includes('||')?d.sum:d.sum.replace('. ','.||')).split('||');
  b.innerHTML=`<h2>${d.title}</h2><p>${lead}</p>${d.waits?waitChart()+waitList()+waitMore():''}
  ${d.exps?`<h3>${d.tryit||'Break something'}</h3>${d.exps.map((x,i)=>`<button class="exi" data-ex="${i}" data-f="ex${i}">${x.t}<span>${cur.exp===i?'Run again':'Run'}</span></button>${cur.exp===i?`<p class="exd">${md(aboutExp(x))}</p>`:''}`).join('')}`:''}${d.hint?`<p class="note">${d.hint}</p>`:''}
  ${fold('how','How it works',`${rest?`<p>${rest}</p>`:''}<ol class="flow">${d.flow.map(x=>`<li>${x}</li>`).join('')}</ol>`)}
  ${wordFold(d.sum,d.flow,(d.exps||[]).map(x=>[x.t,x.d,x.alt?x.alt.d:'']).flat(),d.hint)}
  ${(d.folds||[]).map(f=>fold(...f)).join('')}
  ${fold('key','What the letters mean',`<p>${d.key||'The letters are requests: more traffic, more letters. Green ones are background jobs, pink ones are copies going to a replica, and red ones failed.'}</p>`)}
  <p class="note">${stack.length?'Tap a part to learn about it.':scId==='server'?'Tap a part to learn about it.':mobile()?'Tap a part to learn about it, or to look inside.':'Tap a part to learn about it. Double-click it to look inside.'} Drag to turn the view.</p>`;
  updWaits();return;
 }
 const multi=!ls&&many(n)&&!(n.d.one??n.L.one),x=!ls&&cur.exp!=null&&d.exps[cur.exp];
 const sec=(h,k)=>{const t=getI(n,k);return t?`<h3>${h}</h3><p>${t}</p>`:''};
 b.innerHTML=`<button class="btn back" data-act="ov" data-f="a-ov">${ls?'← Back to the lesson':'← Back'}</button>
 <h2>${n.name}</h2>${x?`<p class="exd"><b>${x.t}.</b> ${md(aboutExp(x))}</p>`:''}${n.like?`<p class="like"><b>Works like ${n.like[0]}.</b> ${n.like[1]}</p>`:''}
 ${tracing()?sec('What it does','what'):`<div class="ubar"${n.d.whole||asks(n)?' hidden':''}><i id="st-bar"></i></div><p class="note" id="st-note"></p>
 <div class="acts">
  ${multi?`<div class="stepper" role="group" aria-label="Instances"><button data-act="minus" data-f="a-minus" aria-label="Remove an instance">−</button><output id="st-n">${n.n}</output><button data-act="plus" data-f="a-plus" aria-label="Add an instance">+</button></div>`:''}
  ${n.d.whole||asks(n)?'':`<button class="btn ${n.down?'go':'warn'}" data-act="${n.down?'revive':'fail'}" data-f="a-break">${n.down?'Repair it':'Break it'}</button>`}
  ${n.inside&&!stack.length?`<button class="btn" data-act="inside" data-f="a-inside">Look inside</button>`:''}
 </div>
 ${sec('What it does','what')}
 ${fold('node','Tell me more',`${ls?'':sec('Why it’s here','why')+sec('Trade-offs','trade')+sec('Numbers to know','nums')}<h3>Right now</h3><div class="stats"><div><span>Load</span><b id="st-l">–</b></div><div><span>Capacity</span><b id="st-c">–</b></div><div><span>Latency</span><b id="st-t">–</b></div><div><span>${n.q?'Backlog':'Busy'}</span><b id="st-u">–</b></div></div>${multi?`<div class="acts"><button class="btn" data-act="crash" data-f="a-crash">Crash one of them</button></div>`:''}`)}${ls?'':wordFold(n.name,...['what','why','trade','nums'].map(k=>getI(n,k)))}`}`;
 updPanel();
}
// Nothing is lost at a part that only gets its work from a queue: whoever takes the jobs waits until it's back.
const behind=n=>n.ins.length>0&&n.ins.every(e=>e.a.q||(stuckOn(e.a)||[]).includes(n));
const skips=n=>n.ins.length>0&&n.ins.every(e=>e.a.d.bal&&!e.a.down)&&!(n.in>0); // a load balancer that knows it's broken
const plainly=n=>'the '+n.name.replace(/^[A-Z](?=[a-z])/,c=>c.toLowerCase());
const down=l=>`${l.map(plainly).join(' and ')} ${l.length>1||/[^s]s$/.test(l[0].name)?'are':'is'} down`;
function updPanel(){
 const n=sel&&cur.N[sel];if(!n)return;
 const act=$('pbody').querySelector('[data-f="a-break"]');if(act&&(act.dataset.act==='revive')!==n.down){renderPanel();return} // it broke, or came back, by itself
 if(!$('st-l'))return;$('st-l').textContent=fmt(n.in)+'/s';if(!$('st-bar'))return;
 $('st-c').textContent=n.q?'buffer':n.down?'0':(n.capT>1e8||!isFinite(n.capT))?'huge':fmt(n.capT)+'/s';
 $('st-t').textContent=n.down?'–':fms(n.E);
 $('st-u').textContent=n.q?(n.stall?'stalled':n.secs>=1?Math.round(n.secs)+' s':'none'):n.down?'down':pct(n);
 const sn=$('st-n');if(sn)sn.textContent=n.n+(n.hurt||0);
 const u=n.down?1:n.q?Math.min((n.secs||0)/32,1):Math.min(n.util,1),bar=$('st-bar');bar.style.width=(u*100)+'%';bar.style.background=n.down||n.util>1||n.pF>.01?'var(--red)':n.util>.75?'var(--amber)':'var(--em)';
 const t=[];
 // A part loses requests because it's full, or because something is missing or broken. Say which.
 const full=n.down||!(n.util>1)?0:Math.max(0,n.in-n.cut-n.capT),bad=n.down?0:n.drop-full,why=bd&&!n.down&&troubles(cur).find(x=>x.id===n.id);
 if(n.down)t.push(n.say||(n.bypass?'Down: traffic bypasses it and every request misses.':behind(n)?'Down: the work waits in the queue until it’s back.':skips(n)?`Down: ${plainly(n.ins[0].a)} skips it, so nobody is sent here.`:n.ins.some(e=>e.open)?'Down: the circuit breaker has stopped sending requests here.':!(n.in>0)?'Down: no requests come here right now.':!(n.inS>0)?'Down: what’s sent to it fails, but no visitor is waiting for it.':'Down: requests sent to it fail.'));
 else{if(n.say&&(!why||n.hurt))t.push(n.say);if(why)t.push(why.t)}
 if(full>1&&!why)t.push(`Overloaded: dropping ${fmt(full)} requests/s.`);
 if(bad>1&&!why&&!n.say)t.push(n.d.bal&&n.outs.every(e=>e.b.down)?'There’s nothing working behind it, so requests fail.':`${fmt(bad)} requests/s fail here${n.note?`: ${n.note}`:''}.`);
 if(n.cut>1)t.push(`Turning away ${fmt(n.cut)} requests/s.`);
 if(n.hit0!=null&&!n.down)t.push(`Hit rate ${Math.round(n.hit*n.warm*100)}%${n.dry&&(n.life||n.warm<1)?n.hit*n.warm<.005?'. It’s empty, and no new copies come in':n.life?'. Its copies run out one by one, and no new ones come in':', and no new copies come in':n.short&&n.short.length&&n.life?(x=>n.short.some(id=>warmFor(n,id)>.005)?`. Its copies from ${x} run out one by one, and no new ones come in`:`. It has no copies from ${x} left, and no new ones come in`)(n.short.map(id=>low(cur.N[id].name)).join(' and ')):n.warm<1?' (warming up)':''}.`);
 if(n.q&&n.bl>1){
  const idle=n.outs.filter(e=>e.bl>1&&capOf(e.b)<=0).map(e=>e.b),on=idle.map(stuckOn).find(Boolean);
  t.push(`${fmt(n.bl)} messages waiting${on?`, because ${down(on)}`:!idle.length?'':idle.length===n.outs.length?', and nobody is picking them up':`, and ${plainly(idle[0])} can’t pick them up`}.`);
 }
 const held=!n.down&&stuckOn(n);if(held)t.push(`Every job needs ${held.map(plainly).join(' or ')}, and ${held.length>1?'they’re both':/[^s]s$/.test(held[0].name)?'they’re':'that’s'} down. So the jobs wait in the queue.`);
 if(!n.down&&n.latMul>1.5&&!n.say)t.push(`Slow: it takes ${fms(n.lat*n.latMul)} instead of ${fms(n.lat)}.`);
 if(!n.down&&n.util>1&&!why){const q=n.ins.filter(e=>e.a.q),come=q.reduce((a,e)=>a+e.a.in*e.frac,0);if(q.length&&n.capT>0)t.push(come>n.capT?`It can’t keep up: ${fmt(come)} jobs a second come in, and it can take ${fmt(n.capT)}. The rest wait in the queue.`:'It’s catching up with the jobs that were waiting.')}
 if(n.pending.length)t.push(`Booting ${n.pending.length} instance${n.pending.length>1?'s':''}…`);
 if(n.respawn.length)t.push('Kubernetes is starting a replacement pod…');
 if(n.pool&&!n.down){const p=pfOf(n);if(p<.9)t.push(`Threads stuck waiting on slow calls: ${Math.round(p*100)}% of normal capacity.`)}
 for(const e of n.outs)if(e.open&&!n.down)t.push(`Circuit breaker open to ${e.b.name}: answering with a fallback.`);
 if(!t.length)t.push(asks(n)&&n.in>0?`${n.k==='client'?'They send':'It sends'} ${fmt(n.in)} requests a second.`:asks(n)?n.note?`${n.note.replace(/^./,c=>c.toUpperCase())}.`:'No requests right now.':n.flag&&n.note?`${n.note.replace(/^./,c=>c.toUpperCase())}.`:n.util>.75?n.q?'Nothing has to wait yet, but the parts it feeds are almost at their limit.':n.util>1?'Full.':'Almost full.':'Healthy.');if(!n.down&&!n.q&&!n.d.whole&&!asks(n))t.unshift(pct(n).replace(/^o/,'O')+' busy.');
 $('st-note').textContent=t.join(' ');
}
function act(a){
 const n=sel&&cur.N[sel];
 if(a==='ov'){select(null);return}
 if(!n)return;
 if(a!=='inside')wake();
 if(a==='minus'&&n.n<2)log('One is the least. Use “Break it” to see what happens without it.');if(a==='plus'&&n.n>15)log('16 is the most you can have here.');
 if(a==='minus'&&n.n>1){n.n--;n.n0=n.n;log(`${n.name}: ${n.n} instance${n.n>1?'s':''}`)}
 if(a==='plus'&&n.n<16){n.n++;n.n0=n.n;log(`${n.name}: ${n.n} instances`)}
 if(a==='crash'){if(n.n>1){n.n--;if(cur.def.selfHeal)n.respawn.push(cur.t+6);log(`One ${n.name} instance crashed`)}else log('Only one left: use Break it instead')}
 if(a==='fail'){n.down=true;log(`${n.name} failed`)}
 if(a==='revive'){n.down=false;if(n.hit0!=null){n.warm=0;log(`${n.name} is back, but empty: hit rate is warming up`)}else log(`${n.name} is back`)}
 if(a==='inside'){if(mobile())sheet(false);zoomIn(n);return}
 renderPanel();
}
$('panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='pclose'){closeSheet();return}if(!bd&&slipped(e,b,b.dataset.f+b.textContent))return;
 if(b.dataset.ex!=null&&!ls&&!bd){runExp(+b.dataset.ex);return}if(b.dataset.act&&!bd)act(b.dataset.act)});
// alt: {id: a switch that the text asks you to flip, off: if it's about turning it off, d: what to say when you run it like that}.
const aboutExp=x=>cur.flipped?x.alt.d:x.d;
// An experiment starts from the usual traffic, because its text describes what happens then. A switch it told you to flip stays that way, and so does autoscaling if you turned it on yourself.
function runExp(i){
 const x=cur.def.exps[i],a=x.alt,on=a&&(a.id==='auto'?!!G.hand:!!cur.tog[a.id]);resetScene();setAuto(!!G.hand);if(a&&a.id!=='auto'){cur.tog[a.id]=on;renderChips()}
 cur.exp=i;cur.flipped=!!a&&on===!a.off;x.run(cur);if(sel&&calm())select(null);else if(!sel)renderPanel();const e=calm()&&$('pbody').querySelector('.tray [aria-pressed=true]');if(e)e.scrollIntoView({inline:'center',block:'nearest'});log('Experiment: '+x.t);if(mobile()&&!cur.def.waits)closeSheet();const d=$('pbody').querySelector('.exd');if(d&&(!mobile()||$('panel').classList.contains('open')))d.scrollIntoView({block:'nearest'});if(!G.play)setPlay(true)}
// While an experiment runs, the button that opens the guide says what's behind it: the explanation.
function renderGuide(){const b=$('guide'),on=cur.exp!=null,t=on?'What’s happening?':'Guide';if(b.textContent!==t){b.textContent=t;b.classList.toggle('tell',on)}}
function resetScene(){const def=cur.def,par=cur.parent;setDaily(false);cur=buildSim(def,cur.base);cur.parent=par;sel=null;buildScene(cur);afterSwap()}
