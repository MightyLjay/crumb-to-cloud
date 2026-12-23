/* ---------- Dock ---------- */
const rate=v=>fmt(v)+'/s',lo=()=>cur.base/10,hi=()=>cur.base*20;
const showRate=()=>{const t=$('traffic');t.style.setProperty('--p',t.value/10+'%');t.setAttribute('aria-valuetext',$('tv').textContent=rate(cur.traffic));$('tv').dataset.v=cur.traffic};
function syncSlider(){$('traffic').value=Math.round(1000*Math.log(cur.traffic/lo())/Math.log(hi()/lo()));showRate()}
setTraffic=v=>{cur.traffic=clamp(v,lo(),hi());syncSlider()};
$('traffic').addEventListener('input',e=>{if(ls||bd){if(!G.play)setPlay(true)}else wake();if(testing())stopTest('The test stopped, because you changed the traffic.');cur.traffic=lo()*Math.pow(hi()/lo(),e.target.value/1000);showRate()});
const pauseI='<svg viewBox="0 0 20 20"><rect x="4" y="3" width="4" height="14" rx="1"/><rect x="12" y="3" width="4" height="14" rx="1"/></svg>',playI='<svg viewBox="0 0 20 20"><path d="M5 3l12 7-12 7z"/></svg>';
const pace=()=>testing()?4:ls||bd?1:G.speed; // the speed button is only there in Explore
// With reduced motion the model starts paused. Anything you change starts it, or nothing would happen. If you pressed Pause yourself, it stays paused.
const wake=()=>{if(!G.play&&!G.held)setPlay(true)};
function setPlay(v){G.play=v;G.held=false;$('play').innerHTML=v?pauseI:playI;$('play').setAttribute('aria-label',v?'Pause':'Play')}
setPlay(G.play);if(!G.play)log('Paused because reduced motion is on. It starts when you press play or change something.');
$('play').onclick=()=>{setPlay(!G.play);G.held=!G.play};
const setSpeed=v=>{G.speed=v;$('spd').textContent=`Speed ${v}×`},setDaily=v=>{G.daily=v;$('daily').setAttribute('aria-pressed',v)};
const quiet=()=>{setDaily(false);G.hand=false;setAuto(false);setSpeed(1)}; // every button under Controls back to how it was
$('spd').onclick=()=>setSpeed(G.speed===1?2:G.speed===2?4:1);
$('spike').onclick=()=>{wake();spike(cur)};
$('daily').onclick=()=>{wake();setDaily(!G.daily);log(G.daily?'Daily cycle on: one simulated day every 2 minutes at 1×':'Daily cycle off')};
setAuto=v=>{G.auto=v;$('auto').setAttribute('aria-pressed',v)};
$('auto').onclick=()=>{wake();G.hand=!G.auto;setAuto(G.hand);log(G.auto?'Autoscaling on: scales out above 75% busy, new instances need about 8 s to boot':'Autoscaling off')};
$('reset').onclick=()=>{quiet();resetScene();log('Reset')};
$('ctl').onclick=()=>{const on=document.body.classList.toggle('ctrls');$('ctl').setAttribute('aria-expanded',on)};
$('guide').onclick=()=>{if($('panel').classList.contains('open')){closeSheet();return}sheet(true);if(byKey)giveBack({f:''})};
// The second click of a double click doesn't count for the button that has just come up in the same place.
$('dock').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&slipped(e,b,b.id||b.dataset.tg||b.dataset.ev)){e.preventDefault();e.stopPropagation()}},true);
renderChips=()=>{const d=cur.def;$('evs').innerHTML=(d.toggles||[]).map(t=>`<button class="chip" data-tg="${t.id}" aria-pressed="${!!cur.tog[t.id]}">${t.label}</button>`).join('')+(d.events||[]).map((e,i)=>`<button class="chip ev" data-ev="${i}">${e.label}${e.secs?` · ${e.secs} s`:''}</button>`).join('')};
fireEvent=i=>{const e=cur.def.events[i];if(e.secs){if(cur.timers.some(x=>x.ev===e))return;e.on(cur);cur.timers.push({ev:e,end:cur.t+e.secs,off:e.off});log(`${e.label} for ${e.secs} s`)}else e.run(cur)};
$('evs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;wake();
 if(b.dataset.tg){const id=b.dataset.tg;cur.tog[id]=!cur.tog[id];b.setAttribute('aria-pressed',cur.tog[id]);const t=cur.def.toggles.find(x=>x.id===id);log(`${t.label}: ${cur.tog[id]?'on':'off'}`)}
 else if(b.dataset.ev!=null)fireEvent(+b.dataset.ev)});
function renderCrumbs(){const c=$('crumbs');c.textContent='';if(stack.length){const b=document.createElement('button');b.textContent='← Whole system';b.onclick=()=>{zoomOut();if(history.state&&history.state.tap)history.back();else location.replace('#'+scId)};const s=document.createElement('span');s.textContent='Inside '+cur.parent;c.append(b,s)}else if(canReturn()){const b=document.createElement('button');b.textContent=from.i!=null?`← Lesson ${from.i+1}`:'← Your system';b.onclick=comeBack;c.append(b)}}
$('sc').addEventListener('change',e=>loadScenario(e.target.value));
// What an address means: {i: a lesson, st: its part}, {b: your own system or a challenge}, or {sys: a big system, at: the part you are inside}.
function placeOf(h){
 const m=/^lesson-(\d+)(?:-([a-z]+))?$/.exec(h||''),le=m&&LESSONS[m[1]-1];if(le)return {i:m[1]-1,st:Math.max(0,stepsOf(le).findIndex(x=>x[0]===m[2]))};
 const b=buildOf(h);if(b>=0)return {b};const [sys,at]=(h||'').split('/');return Object.hasOwn(SC,sys)?{sys,at}:null;
}
// Back and Forward go through everything you opened: parts of a lesson, systems, and the inside of a part.
addEventListener('hashchange',()=>{
 const p=placeOf(location.hash.slice(1));if(!p)return;
 if(p.i!=null){if(!ls&&rest&&rest.ls.i===p.i&&rest.ls.st===p.st)resume();else if(!ls||ls.i!==p.i||ls.st!==p.st)goLesson(p.i,p.st);return}
 if(p.sys){if(ls||bd||p.sys!==scId)loadScenario(p.sys);else if(stack.length&&stack[0].id!==p.at)zoomOut();if(!stack.length&&cur.N[p.at])zoomIn(cur.N[p.at],true);return}
 if(!bd||bd.i!==p.b)goBuild(p.b);
});
