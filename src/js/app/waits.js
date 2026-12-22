/* ---------- Waiting times ---------- */
// The average next to p50, p95 and p99, and a picture of 100 visitors in a line. The numbers come from single simulated requests (see sim.js).
let waits=false; // the panel explains the waiting times
const near=v=>v<10?Math.round(v):+v.toPrecision(2),fw=v=>fms(near(v)); // two digits are enough, and they don’t flicker
const PS=[[50,'Half of the visitors wait less.'],[95,'95 of 100 wait less.'],[99,'Only 1 of 100 waits longer.']];
const waitChart=()=>{pick=null;return `<div class="wc"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="100 visitors in a line, from the fastest to the slowest. The higher the bar, the longer the wait. The numbers are listed below."><path id="wc-g" d=""/><path id="wc-b" d=""/><path id="wc-x" d=""/><path id="wc-p" d=""/><path id="wc-a" d=""/></svg><input id="wc-r" type="range" min="1" max="100" value="50" aria-label="Visitor, from the fastest to the slowest"><span id="wc-m"></span><span id="wc-l"></span><p id="wc-e"></p><i style="left:50%">p50</i><i style="left:95%">p95</i><i style="left:100%">p99</i><output id="wc-t" hidden></output></div>`};
const waitList=()=>`<dl class="wd"><div><dt>Average</dt><dd><b id="w-avg">–</b><span>The sum, divided by the visitors.</span></dd></div>${PS.map(([p,t])=>`<div><dt>p${p}</dt><dd><b id="w-${p}">–</b><span>${t}</span></dd></div>`).join('')}</dl><p class="note" id="w-no" hidden></p>`;
const waitMore=()=>fold('waits','What p99 means',md('“p” is short for **percentile**: p95 is the wait that 95 of 100 visitors stay under. Teams watch p95 and p99, because an average hides the slowest visitors.¶One page often needs many requests. If it needs 100, and each has a 1 in 100 chance to be slow, about 6 in 10 pages wait for a slow one.¶These numbers are measured. The model sends 3,000 single requests in each simulated second, and the last 3 seconds count.').split('¶').map(x=>`<p>${x}</p>`).join(''));
function renderWaits(){
 $('pbody').innerHTML=`<button class="btn back" data-w="close">← Back</button><h2 class="wh">How long do visitors wait?</h2><p>That’s called **latency**, and it differs. Picture 100 visitors in a line, from the fastest to the slowest:</p>
 ${waitChart()}${waitList()}
 <p>A few very slow visitors can hide behind a good average.</p>${!ls&&!bd&&scId==='tail'?'':'<button class="btn go" data-w="tail">See an example</button>'}
 ${waitMore()}`.replace('**latency**','<b>latency</b>');
 updWaits(true);
}
let wNow=null,wAt=0,wOf=null,wMax=0,wLow=0,pick=null; // pick: the visitor you point at
// All the numbers come from the same requests, at the same moment. Otherwise the average could end up above p99.
function updWaits(now){
 const s=cur,t=performance.now();if(!now&&wOf===s&&t-wAt<700)return;if(wOf!==s)wMax=0;wAt=t;wOf=s; // slow enough to read
 const w=wNow=s.err>.995?null:waitsOf(s),put=(id,v,f)=>{const e=$(id),x=w?f(v):'–';if(!e)return;if(e.textContent!==x)e.textContent=x;e.classList.toggle('bad',!!w&&v>1000)};
 for(const i of ['h-lat','w-avg'])put(i,w&&w.avg,fms);for(const [p] of PS)for(const i of ['h-'+p,'w-'+p])put(i,w&&w['p'+p],fw);
 if(!$('wc-b'))return;
 const no=$('w-no');no.hidden=!w||s.err<.01;no.textContent=no.hidden?'':`${near(s.err*100)}% got no answer. They aren’t in these numbers.`;
 $('wc-e').textContent=w?'':s.asked<1000?(G.play?'Measuring…':'Press play to start measuring.'):'Nobody gets an answer right now.';showPick();
 if(!w){for(const x of 'gbxpa')$('wc-'+x).setAttribute('d','');$('wc-m').textContent=$('wc-l').textContent='';return}
 // The scale only takes round steps. It grows at once, but shrinks only after a while, so it stands still while the bars move.
 const step=v=>{const u=10**Math.floor(Math.log10(v));return [1,1.5,2,3,5,7,10].find(k=>k*u>=v)*u},top=w.row[99]*1.04;
 if(top>wMax){wMax=step(top);wLow=0}else if(step(top*1.2)<wMax){if(!wLow)wLow=t;else if(t-wLow>3000){wMax=step(top*1.2);wLow=0}}else wLow=0;
 const y=v=>(100-Math.min(1,v/wMax)*100).toFixed(1),bars=slow=>w.row.map((v,i)=>v>1000===slow?`M${i+.1} 100V${y(v)}H${i+.9}V100Z`:'').join('');
 $('wc-g').setAttribute('d','M0 0H100M0 50H100');$('wc-b').setAttribute('d',bars(false));$('wc-x').setAttribute('d',bars(true));
 $('wc-p').setAttribute('d',[50,95,99].map(p=>`M${p} 100V${y(w['p'+p])}`).join(''));$('wc-a').setAttribute('d',`M0 ${y(w.avg)}H100`);
 $('wc-m').textContent=fms(wMax).replace('.0 ',' ');$('wc-l').textContent='average';$('wc-l').style.bottom=`calc(${100-y(w.avg)}% + 2px)`;
}
function showWaits(on){waits=on;renderPanel();$('panel').scrollTop=0;if(on&&mobile()&&!ls&&!bd)$('panel').classList.add('open');$('h-w').setAttribute('aria-expanded',on);if(on){const b=$('pbody').querySelector('[data-w=close]');if(b)b.focus({preventScroll:true})}}
const toTitle=()=>{const h=$('pbody').querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}};
$('h-w').onclick=()=>{
 if(cur.def.waits&&!ls&&!bd){select(null);if(mobile())$('panel').classList.add('open');toTitle();return} // the example has it all on its own page
 if(!waits){sel=null;if(bd)bd.link=bd.edge=null;placeSel();fresh=true}showWaits(!waits)};
$('pbody').addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(!b)return;if(b.dataset.w==='tail'){leaveFor('tail');if(mobile())$('panel').classList.add('open');toTitle()}else{showWaits(false);$('h-w').focus({preventScroll:true})}});
// Point at a bar, tap it, or use the arrow keys, to read one visitor's wait.
function showPick(){
 const t=$('wc-t'),on=pick!=null&&!!wNow;if(!t)return;t.hidden=!on;if(!on)return;
 t.textContent=`Visitor ${pick+1} of 100: ${fw(wNow.row[pick])}`;t.style.left=clamp(pick,24,76)+'%';$('wc-r').value=pick+1;$('wc-r').setAttribute('aria-valuetext',t.textContent);
}
const pointAt=e=>{const c=e.target.closest('.wc');if(!c)return false;const r=c.querySelector('svg').getBoundingClientRect();pick=clamp(Math.floor((e.clientX-r.left)/r.width*100),0,99);showPick();return true};
const unpick=()=>{pick=null;showPick()};
$('pbody').addEventListener('pointerdown',pointAt);
$('pbody').addEventListener('pointermove',e=>{if(!pointAt(e)&&e.pointerType==='mouse')unpick()});
$('pbody').addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')unpick()});
$('pbody').addEventListener('input',e=>{if(e.target.id==='wc-r'){pick=e.target.value-1;showPick()}});
$('pbody').addEventListener('focusin',e=>{if(e.target.id==='wc-r'&&e.target.matches(':focus-visible')&&pick==null){pick=e.target.value-1;showPick()}});
$('pbody').addEventListener('focusout',e=>{if(e.target.id==='wc-r')unpick()});
