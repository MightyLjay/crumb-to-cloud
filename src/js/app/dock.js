/* ---------- Dock ---------- */
const rate=v=>fmt(v)+(ls||bd?'/s':' rps'),lo=()=>cur.base/10,hi=()=>cur.base*20;
const showRate=()=>{const t=$('traffic');t.style.setProperty('--p',t.value/10+'%');t.setAttribute('aria-valuetext',$('tv').textContent=rate(cur.traffic));$('tv').dataset.v=cur.traffic};
function syncSlider(){$('traffic').value=Math.round(1000*Math.log(cur.traffic/lo())/Math.log(hi()/lo()));showRate()}
setTraffic=v=>{cur.traffic=clamp(v,lo(),hi());syncSlider()};
$('traffic').addEventListener('input',e=>{if((ls||bd)&&!G.play)setPlay(true);if(testing())stopTest('The test stopped, because you changed the traffic.');cur.traffic=lo()*Math.pow(hi()/lo(),e.target.value/1000);showRate()});
const pauseI='<svg viewBox="0 0 20 20"><rect x="4" y="3" width="4" height="14" rx="1"/><rect x="12" y="3" width="4" height="14" rx="1"/></svg>',playI='<svg viewBox="0 0 20 20"><path d="M5 3l12 7-12 7z"/></svg>';
const pace=()=>testing()?4:ls||bd?1:G.speed; // the speed button is only there in Explore
function setPlay(v){G.play=v;$('play').innerHTML=v?pauseI:playI;$('play').setAttribute('aria-label',v?'Pause':'Play')}
setPlay(G.play);if(!G.play)log('Paused because reduced motion is on. Press play to run the simulation.');
$('play').onclick=()=>setPlay(!G.play);
$('spd').onclick=()=>{G.speed=G.speed===1?2:G.speed===2?4:1;$('spd').textContent=`Speed ${G.speed}×`};
$('spike').onclick=()=>spike(cur);
$('daily').onclick=()=>{G.daily=!G.daily;$('daily').setAttribute('aria-pressed',G.daily);log(G.daily?'Daily cycle on: one simulated day every 2 minutes at 1×':'Daily cycle off')};
setAuto=v=>{G.auto=v;$('auto').setAttribute('aria-pressed',v)};
$('auto').onclick=()=>{setAuto(!G.auto);log(G.auto?'Autoscaling on: scales out above 75% busy, new instances need about 8 s to boot':'Autoscaling off')};
$('reset').onclick=()=>{resetScene();log('Reset')};
$('ctl').onclick=()=>{const on=document.body.classList.toggle('ctrls');$('ctl').setAttribute('aria-expanded',on)};
$('guide').onclick=()=>{if($('panel').classList.contains('open')){closeSheet();return}sheet(true);if(byKey)giveBack({f:''})};
renderChips=()=>{const d=cur.def;$('evs').innerHTML=(d.toggles||[]).map(t=>`<button class="chip" data-tg="${t.id}" aria-pressed="${!!cur.tog[t.id]}">${t.label}</button>`).join('')+(d.events||[]).map((e,i)=>`<button class="chip ev" data-ev="${i}">${e.label}${e.secs?` · ${e.secs} s`:''}</button>`).join('')};
fireEvent=i=>{const e=cur.def.events[i];if(e.secs){if(cur.timers.some(x=>x.ev===e))return;e.on(cur);cur.timers.push({ev:e,end:cur.t+e.secs,off:e.off});log(`${e.label} for ${e.secs} s`)}else e.run(cur)};
$('evs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tg){const id=b.dataset.tg;cur.tog[id]=!cur.tog[id];b.setAttribute('aria-pressed',cur.tog[id]);const t=cur.def.toggles.find(x=>x.id===id);log(`${t.label}: ${cur.tog[id]?'on':'off'}`)}
 else if(b.dataset.ev!=null)fireEvent(+b.dataset.ev)});
function renderCrumbs(){const c=$('crumbs');c.textContent='';if(stack.length){const b=document.createElement('button');b.textContent='← Whole system';b.onclick=zoomOut;const s=document.createElement('span');s.textContent='Inside '+cur.parent;c.append(b,s)}else if(canReturn()){const b=document.createElement('button');b.textContent=from.ls?`← Lesson ${from.ls.i+1}`:'← Your system';b.onclick=comeBack;c.append(b)}}
$('sc').addEventListener('change',e=>loadScenario(e.target.value));
const lessonOf=h=>{const m=/^lesson-(\d+)$/.exec(h||'');return m&&LESSONS[m[1]-1]?m[1]-1:-1};
addEventListener('hashchange',()=>{const h=location.hash.slice(1),i=lessonOf(h),b=buildOf(h);if(i>=0){if(canReturn()&&from.ls&&from.ls.i===i)comeBack();else if(!ls||ls.i!==i)goLesson(i)}else if(b>=0){if(!bd||bd.i!==b)goBuild(b)}else if(SC[h]&&(ls||bd||h!==scId))loadScenario(h)});
