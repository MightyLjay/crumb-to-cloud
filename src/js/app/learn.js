/* ---------- Lessons view ---------- */
// ls: the open lesson. i lesson, st part of the lesson, kind its name in STEPS, k knob values, done finished tasks, step the code step, w the line being written.
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
// Small markup for text: `code`, **bold** and *stress*. Everything else is shown as it is, never as HTML.
const md=(t,l=lang)=>esc(t).replace(/`(.+?)`/g,(m,x)=>`<code>${esc((LANGS[l].w||{})[x]||'')||x}</code>`).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<em>$1</em>');
const hl=(l,L)=>{
 const re=L.re=L.re||new RegExp(`(${L.c==='#'?'#':'\\/\\/'}.*$)|('[^']*'|"[^"]*")|\\b(${L.kw.replace(/ /g,'|')})\\b|\\b(\\d+)\\b`,'g');
 return l.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(re,(x,c,s,k)=>`<span class="${c?'c':s?'s':k?'k':'n'}">${x}</span>`)};
const YAML={c:'#',kw:'services'};
// The listing in the chosen language: its lines, the lines each step points at, and the lines the knobs change.
function listing(le){
 const on={},mk=[],src=le.code?le.code(ls.k):LANGS[lang].code[LESSONS.indexOf(le)](ls.k);
 const lines=src.split('\n').map((l,i)=>{const [t,g='']=l.split(' ¤');for(const x of g.split(' '))if(x==='*')mk.push(i+1);else if(x)(on[x]=on[x]||[]).push(i+1);return t});
 return {lines,on,mk};
}
// What a step says: the language's own words where they differ.
const sayOf=(i,j)=>LANGS[lang].say[`${i+1}.${j+1}`]||LESSONS[i].steps[j].t;
// The value beside a step, written as this language writes it.
const valOf=st=>{const L=LANGS[lang],own=(L.val||{})[`${ls.i+1}.${ls.step+1}`];return own||st.v.replace(/\bnull\b/,L.nil).replace(/^\w+(?= = |\()/,x=>(L.w||{})[x]||x).replace(/^[a-z]\w*(?= = )/,L.sigil||'$&')};
const langList=()=>Object.keys(LANGS).map(id=>`<option value="${id}" ${id===lang?'selected':''}>${LANGS[id].name}</option>`).join('');
let from=null; // set when a lesson or your own system sent you to one of the big systems: {to: where you've been since, i: that lesson} or {to, own: that system}
let rest=null; // the lesson you left for Build or Explore: {ls, sim}
// From one system to another, the way back to your lesson stays.
function leaveFor(id){const was=bd?{own:bd.i}:ls?{i:ls.i}:canReturn()?from:null;loadScenario(id);from=was&&{...was,to:[...(was.to||[]),id]};renderCrumbs()}
const canReturn=()=>!!from&&!ls&&!bd&&from.to.includes(scId);
function comeBack(){if(from.own!=null)goBuild(from.own);else resume()}
// Back to the lesson you were in. Everything is as you left it: the part, the step, the finished tasks, your changes and the model.
function resume(){
 if(!rest){const i=+store('sal-ls'),p=savedPlace();if(p)goLesson(p.i,p.st,p.step,p);else goLesson(LESSONS[i]?i:0);return}
 const {ls:was,sim}=rest;goLesson(was.i,was.st,was.step,{...was,tr:sim.traffic});if(was.kind!=='change'&&was.kind!=='recap')return;
 ls=was;ls.hold=0;cur=sim;sel=null;buildScene(cur);fit(0);renderChips();syncSlider();renderPanel();acc=0;
}
// The same after a reload, as far as it was stored. The model itself starts again, so there is nothing left to undo in it.
const upTo=n=>new Set(Array.from({length:n},(_,i)=>i));
function keepPlace(){if(ls)store('sal-part',JSON.stringify({i:ls.i,p:ls.kind,step:ls.step,did:ls.did,k:ls.k,done:ls.done.size,tr:cur.traffic,goals:ls.goals&&{done:ls.goals.done.size,tr:ls.goals.tr,k:ls.goals.k}}))}
function savedPlace(){
 let p;try{p=JSON.parse(store('sal-part'))}catch(e){return null}
 const le=p&&Number.isInteger(p.i)&&LESSONS[p.i];if(!le)return null;
 // Until the lessons began with a story, a place was the number of the part.
 const st=p.p?stepsOf(le).findIndex(x=>x[0]===p.p):Number.isInteger(p.st)?p.st+(le.parts?1:0):-1,part=stepsOf(le)[st];if(!part)return null;
 const n=(x,list)=>clamp(Math.floor(+x)||0,0,list?list.length:0),tr=x=>+x>0?+x:0;
 const knobs=from=>{const k={...le.k,...(part[0]==='change'||part[0]==='recap'?le.k2:null)};for(const id in from){const v=from[id],kb=le.knobs.find(x=>x.id===id);if(kb&&kb.vals?kb.vals.includes(v):typeof v==='boolean')k[id]=v}if(le.parts&&!k.lb)k.srv=1;return k};
 const show=part[0]==='show',step=n(p.step,(show?STORIES[p.i]:le.steps||[]).slice(1)),b=show&&STORIES[p.i][step],could=b?b.pick?b.pick.length:b.act?1:0:0;
 return {i:p.i,st,step,did:Number.isInteger(p.did)&&p.did>=0&&p.did<could?p.did:null,k:knobs(p.k),done:upTo(n(p.done,part[0]==='change'?le.tasks:null)),tr:tr(p.tr),goals:le.parts&&p.goals?{done:upTo(n(p.goals.done,le.tasks)),tr:tr(p.goals.tr)||300,k:knobs(p.goals.k||p.k)}:null};
}
addEventListener('pagehide',keepPlace);document.addEventListener('visibilitychange',()=>{if(document.hidden)keepPlace()});
function setLang(id){
 if(!LANGS[id]||id===lang)return;lang=id;store('sal-lang',id);$('lg').innerHTML=langList();
 if(ls){renderPanel();return}
 if(scId==='server'){const x=cur.exp;loadScenario('server');if(x<3)runExp(x)}
}
document.addEventListener('change',e=>{if(e.target.matches('select[data-lang]'))setLang(e.target.value)});
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const doneLessons=new Set(),readDone=()=>{for(const x of (store('sal-done')||'').split(','))if(x&&LESSONS[+x])doneLessons.add(+x)};readDone();
addEventListener('storage',e=>{if(e.key==='sal-done'&&nav.open)renderMenu()}); // a lesson finished in another tab
const stepsOf=le=>le.stages||STEPS,tracing=()=>!!ls&&ls.kind==='code',tasksNow=()=>ls&&ls.kind==='change'?LESSONS[ls.i].tasks:null;
function setMode(){
 waits=false;$('h-w').setAttribute('aria-expanded',false);
 const c=document.body.classList;c.remove('loading');c.toggle('learn',!!ls);c.toggle('build',!!bd);c.toggle('tracing',tracing());c.toggle('writing',!!ls&&ls.kind==='write');c.toggle('recap',!!ls&&ls.kind==='recap');c.toggle('srv',!ls&&!bd&&scId==='server');c.toggle('calm',calm());c.toggle('part',!!ls&&!showing());c.toggle('coded',coded());sheet(false);nameHere();
}
// was: what you had already done here, when you come back to it.
function goLesson(i,st=0,step=0,was=null){
 i=clamp(i,0,LESSONS.length-1);const le=LESSONS[i],kind=stepsOf(le)[st][0],same=!!ls&&ls.i===i,live=same&&ls.kind==='change'&&kind==='recap';
 const goals=was?was.goals:same&&le.parts?ls.kind==='change'?{done:ls.done,tr:cur.traffic,k:ls.k}:ls.goals:null;
 const k=was?was.k:live?ls.k:goals?goals.k:{...le.k,...(kind==='change'?le.k2:null)}; // your own shop keeps its goals and visitors while you look at another part
 if(runner)runner.stop();
 if(cur&&!(same&&ls.kind===kind))hush();leaveBuild();from=rest=null;bd=null;ls={i,st,kind,step,k,goals,did:was&&was.did!=null?was.did:null,done:was?was.done:goals&&kind==='change'?goals.done:new Set(),undone:new Set(was?was.done:[]),hold:0,ran:new Set(),asked:new Set(),found:[],at:null,w:kind==='write'?{line:draftOf(i),hints:0,x:null}:null};
 if(kind==='recap'){readDone();doneLessons.add(i);store('sal-done',[...doneLessons].join(','))}
 stack=[];setMode();const at=kind==='change'?Math.max(Math.min(ls.done.size,le.tasks.length-1),step):0;if(step&&kind==='change')ls.done=upTo(Math.max(ls.done.size,step)); // step: you came back from the next part, so the tasks before it are done
 if(!live){quiet();if(kind==='show'){resize();playBeat(same?'again':'first')}else if(kind==='change'&&plain()&&!le.parts)startTask(at,same?'pop':'');else buildLesson(same?'pop':'');const tr=was?was.tr:goals&&kind==='change'?goals.tr:0;if(tr&&kind!=='show'&&(le.parts||!plain()))setTraffic(tr);if(kind==='change'&&plain()&&le.parts)startTask(at);renderChips()}
 sel=null;if(kind==='code')playStep();if(kind==='write')runWrite(true);
 $('panel').scrollTop=0;renderPanel();if(kind==='show'&&same)announce(lineOf());else if(plain()&&kind!=='code')announce($('pbody').querySelector('h2').textContent);
 const id='lesson-'+(i+1)+(st?'-'+kind:'');store('sal-at',id);store('sal-ls',i);if(location.hash.slice(1)!==id)location.hash=id;settle();
}
// keep: 'live' carries the running state over (a knob changed), 'pop' only animates the new parts in. S: what a story wants to see.
function buildLesson(keep,S){
 const old=cur,ex=ls.w&&WRITE[ls.i],k=ex&&ex.k?{...ls.k,...ex.k(ls.w.x&&ls.w.x.r)}:ls.k,d=LESSONS[ls.i].scene(k,S?S.as:ls.kind),there=id=>S.only.includes(id);if(ex)d.hook=asWritten(d.hook);resize();
 if(S&&S.only){d.nodes=d.nodes.filter(n=>there(n.id)).map(n=>({...n,o:n.o.filter(e=>there(e[0]))}));d.hook=null}
 cur=buildSim(d,d.traffic);for(const n of cur.nodes)n.inside=null;const fresh=keep==='live'?cur.nodes.filter(n=>!old.N[n.id]&&!(old.f.away||{})[n.id]):[];
 if(keep==='live'){Object.assign(cur,{traffic:old.traffic,hist:old.hist,f:old.f});keepWaits(cur,old);carry(old)}
 sel=null;fly=null;buildScene(cur,keep&&old?new Set(old.nodes.map(n=>n.id)):null);fit(keep?450:0);syncSlider();acc=0;
 if(fresh.length){tick(cur,.001);for(const n of fresh)if(n.dry)n.warm=0} // a new cache that nobody can fill is empty
}
// What was going on in each part carries over. A switch can take parts away: what was broken or waiting there is kept in f.away, for when they come back.
function carry(old){
 const away=cur.f.away=cur.f.away||{},keep=o=>({down:o.down,warm:o.warm,util:o.util,in:o.in,bl:Object.fromEntries(o.outs.map(e=>[e.b.id,e.bl]))});
 for(const o of old.nodes)if(!cur.N[o.id])away[o.id]=keep(o);
 for(const n of cur.nodes){const o=old.N[n.id]?keep(old.N[n.id]):away[n.id];if(!o)continue;const {bl,...rest}=o;Object.assign(n,rest);for(const e of n.outs)e.bl=bl[e.b.id]||0;delete away[n.id]}
}
function setKnob(id,v){
 const le=LESSONS[ls.i],kb=le.knobs.find(x=>x.id===id),no=le.guard&&le.guard(ls.k,id,v);if(no){ls.tip=no;log(no);return}
 ls.k[id]=v;if(!kb||kb.re)buildLesson('live');
}
// What a task button may do to the model.
const hand={get s(){return cur},get k(){return ls.k},set:setKnob,tr:v=>setTraffic(v),look:t=>lookUp(t),
 down:(id,v=true)=>{const n=cur.N[id];if(!n||n.down===v)return;n.down=v;if(!v&&n.hit0!=null)n.warm=0}};
// Nothing broken, and the usual visitors. A task's text describes what happens from there, whatever you tried before. Your own shop in lesson 9 keeps its visitors.
function lineUp(own){hush();if(!own)setTraffic(cur.def.traffic);cur.f.away={};for(const n of cur.nodes){n.down=false;n.warm=1}}
function lookUp(text){
 const t=text.trim().toLowerCase().slice(0,20);if(!t)return;const n=ls.k.n,h=hashOf(t),i=h%n,id='abcd'[i];
 ls.asked.add(n);ls.found=[...ls.found,`${t}: ${h} % ${n} shards = ${i}, so shard ${id.toUpperCase()}`].slice(-3);ls.name=t;
 fly={to:id,p:['app',id].map(restOf),t:RM?1:0,dur:1,say:'order from '+t,left:3.5};
}
function checkTasks(dt){
 if(ls.kind==='change'&&plain()){watchTask(dt);return}
 const list=tasksNow(),t=list&&list[ls.done.size];if(!t)return;
 ls.hold=t.ok(cur,ls.k,ls)?ls.hold+dt:0;if(ls.hold<(t.hold||.5))return;
 ls.hold=0;ls.done.add(ls.done.size);announce(`Done. ${t.then.split('||')[0]}`);if(sel||waits)return;
 renderPanel();const c=$('pbody').querySelectorAll('.task.ok');if(c.length)bringUp(c[c.length-1]);
}

/* One big letter that follows the code, step by step */
const TL=new THREE.Group();let fly=null;
for(const [g,o] of [[IM.geometry,20],[flapGeo,21]]){const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({depthTest:false,transparent:true}));m.renderOrder=o;TL.add(m)}
TL.scale.setScalar(2.3);TL.visible=false;scene.add(TL);
const restOf=id=>{const n=cur.N[id],az=port?HP-.2:-.4,r=n.v.rad+.7;return new THREE.Vector3(n.d.x+Math.sin(az)*r,.75,n.d.z+Math.cos(az)*r)};
function playStep(){
 const st=LESSONS[ls.i].steps[ls.step],path=st.go?st.go.split('>'):[st.at];ls.at=path[path.length-1];ls.path=path;fresh=true;placeSel();announce([plain()?lineOfStep():sayOf(ls.i,ls.step),st.v?valOf(st):''].join(' '));
 fly=st.say?{to:ls.at,p:path.map(restOf),t:RM||path.length<2?1:0,dur:.5+.55*(path.length-1),say:st.say,bad:st.bad}:null;
}
// The text hangs under the letter, or else above or beside it: where it covers the fewest names at the place the letter goes to. So it keeps one side from stop to stop.
function tagSpot(to,px){
 const t=$('tag'),w=t.offsetWidth,h=t.offsetHeight,low=H-h-4-($('strip').hidden?0:$('strip').offsetHeight+12),over=(x,y,[a,b,c,d],m=0)=>Math.max(0,Math.min(x+w,a+c+m)-Math.max(x,a-m))*Math.max(0,Math.min(y+h,b+d+m)-Math.max(y,b-m));
 const sides=[[0,px*.55+4],[0,-px*.55-4-h],[px*.85+w/2+4,-h/2],[-px*.85-w/2-4,-h/2],[w*.38,px*.55+4],[-w*.38,px*.55+4],[w*.38,-px*.55-4-h],[-w*.38,-px*.55-4-h],...[1,-1].flatMap(m=>[-.9,-.1,-1.35,.35,-1.9,.9].map(v=>[m*(px*.85+w/2+4),v*h])),[0,px*.55+4+h],[w*.38,px*.55+4+h],[-w*.38,px*.55+4+h]];
 const at=(x,y,[dx,dy])=>[clamp(x+dx,w/2+6,W-w/2-6)-w/2,clamp(y+dy,4,low)],p=to.clone().project(cam),gx=(p.x+1)/2*W,gy=(1-p.y)/2*H,names=cur.nodes.filter(n=>n.v.box&&!n.v.hid),top=covers();
 let least=1e12,k=0;sides.forEach((s,i)=>{
  const [x,y]=at(gx,gy,s);let c=[0,.12,.2,.2,.1,.1,.22,.22,.21,.21,.25,.25,.35,.35,.21,.21,.25,.25,.35,.35,.4,.45,.45][i]*w*h-(i===fly.side?.15*w*h:0)+4*over(x,y,[gx-px*.8,gy-px*.55,px*1.6,px*1.1]);
  for(const n of names)c+=5*over(x,y,n.v.box,3);for(const n of cur.nodes)if(n.v.rect)c+=.3*over(x,y,n.v.rect);for(const b of top)c+=20*over(x,y,b,4);
  if(c<least){least=c;k=i}});
 fly.side=k;return [sides[k],at];
}
function stepTrace(dt){
 const tag=$('tag'),off=fly&&fly.says&&(RM||!G.play);if(fly&&fly.left!=null&&fly.t>=1&&(fly.left-=dt)<=0)fly=null;
 if(fly&&fly.says&&fly.t>=1&&!off&&(fly.rest-=dt)<=0)fly=fly.next();
 TL.visible=!!fly;tag.hidden=!fly;if(!fly)return;
 if(!tw&&fly.t<1&&!off){fly.t=Math.min(1,fly.t+dt/fly.dur);if(fly.t===1&&!fly.bad&&cur.N[fly.to])hop(cur.N[fly.to])}
 const k=fly.p.length-1,i=Math.min(k-1,Math.floor(fly.t*k)),a=fly.p[Math.max(0,i)],b=fly.p[k?i+1:0],u0=k?fly.t*k-i:1,u=u0<.5?2*u0*u0:1-((-2*u0+2)**2)/2;
 if(fly.says&&i!==fly.at){fly.at=i;const n=cur.N[fly.ids[i]];if(n)hop(n)}
 const [word,kind]=fly.says?fly.says[i]:[fly.say,fly.bad?2:0];
 TL.position.lerpVectors(a,b,u);TL.position.y+=Math.sin(Math.PI*u)*(.6+a.distanceTo(b)*.1);TL.quaternion.copy(cam.quaternion);
 TL.children[0].material.color.set(PC.pk[kind===2?3:kind||0]);TL.children[1].material.color.set(PC.flap);
 if(tag.textContent!==word)tag.textContent=word;tag.classList.toggle('bad',kind===2);tag.classList.toggle('q',!!fly.says&&!kind);
 v3.copy(TL.position).project(cam);const px=H/(2*cam.position.distanceTo(TL.position)*Math.tan(cam.fov*Math.PI/360)),[s,at]=tagSpot(i>0&&u0<.35?a:b,px); // halfway it slows down, and keeps its side until it has left
 fly.off=fly.off&&!RM?fly.off.map((o,j)=>Math.abs(s[j]-o)<.6?s[j]:o+(s[j]-o)*.25):s;const [x,y]=at((v3.x+1)/2*W,(1-v3.y)/2*H,fly.off);
 tag.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
}

const codeBox=(le,step,marks)=>{
 const c=listing(le),on=step?c.on[step]||[]:null,L=le.code?YAML:LANGS[lang];
 return `<div class="cw">${le.code?'':`<div class="lb"><select data-lang data-f="lang" aria-label="Programming language">${langList()}</select><button data-run data-f="run">How <span class="lng">${L.name}</span><span class="it">it</span> runs</button></div>`}<pre class="code${on?' tr':''}" tabindex="0" aria-label="Example code">${c.lines.map((l,i)=>`<span class="cl${on&&on.includes(i+1)?' on':''}${marks&&c.mk.includes(i+1)?' mk':''}" data-ln="${i+1}" style="--in:${l.search(/\S|$/)+2}ch">${hl(l,L)||' '}</span>`).join('')}</pre></div>`};
const knobBox=kb=>{
 const v=ls.k[kb.id],onoff=kb.sw||kb.vals.length===2&&kb.vals[1]===1;
 if(onoff)return `<div class="knob"><span id="kb-${kb.id}">${kb.label}</span><button class="sw" role="switch" aria-checked="${!!v}" aria-labelledby="kb-${kb.id}" data-f="k-${kb.id}" data-kb="${kb.id}"><i></i></button></div>`;
 const i=kb.vals.indexOf(v),b=(d,t,w)=>`<button data-kb="${kb.id}" data-d="${d}" data-f="k-${kb.id}${d}" aria-label="${w} ${kb.label}" ${kb.vals[i+d]===undefined?'disabled':''}>${t}</button>`;
 return `<div class="knob"><span>${kb.label}</span><div class="stepper">${b(-1,'−','Lower:')}<output>${kb.show?kb.show(v):v}</output>${b(1,'+','Raise:')}</div></div>`;
};
// An undo button stays until it's used, or until nothing is broken any more. fix[2] says whether it still is.
const taskBox=list=>list.map((t,i)=>{
 const ok=ls.done.has(i);if(i>ls.done.size)return '';const bt=(k,x,c='')=>`<button class="btn ${c}" data-f="t-${k}${i}" data-do="${k}" data-i="${i}">${x}</button>`;
 const tick='<svg viewBox="0 0 20 20" role="img" aria-label="Done"><path d="M3 10.5l4.5 4.5L17 5.5"/></svg>',key=`${ls.i}${ls.kind}${i}`;
 const undo=ok&&t.fix&&!ls.undone.has(i)&&(!t.fix[2]||t.fix[2](cur,ls.k))?bt('fix',t.fix[0]):'';
 if(i<ls.done.size-1)return `<details class="was"><summary>${tick}${md(t.t)}</summary>${brief(t.then,key)}</details>${undo?`<div class="acts late">${undo}</div>`:''}`;
 return `<div class="task${ok?' ok':''}"><p>${ok?tick:''}${md(t.t)}</p>${ok?`${brief(t.then,key)}${undo}`:t.b||t.do?`<div class="acts">${t.also?bt('also',t.also[0]):''}${t.do&&(!t.b||ls.ran.has(i))?bt('do','Do it for me'):bt('run',t.b)}</div>`:''}</div>`}).join('');
const partTabs=()=>stepsOf(LESSONS[ls.i]).map(([kd,n],i)=>`<button data-st="${i}" data-p="${kd}" data-f="st${i}" class="${i<ls.st?'dn':''}" ${i===ls.st?'aria-current="step"':''}>${n}</button>`).join('');
function renderLesson(){
 if(showing())return storyCard();if(plain())return plainCard();
 const le=LESSONS[ls.i],sts=stepsOf(le),kd=ls.kind,st=kd==='code'&&le.steps[ls.step],list=tasksNow(),fin=kd==='write'?!!(ls.w.v&&ls.w.v.ok):!list||ls.done.size>=list.length;
 const body={
  code:()=>codeBox(le,ls.step+1),
  change:()=>{
   const cost=le.extra?`<p class="note">${md(le.extra(ls.k))}</p>`:'',knobs=le.knobs.map(knobBox).join('');
   if(le.parts)return `${ls.done.size?'':brief(le.say,'9say')}${taskBox(le.tasks)}<div class="cbox parts">${knobs}</div>${cost}${fold('compose','See it as a file',`${codeBox(le)}<p class="note">${md(le.after)}</p>`)}`;
   const ask=le.ask?`<form class="ask"><input name="who" maxlength="20" autocomplete="off" placeholder="Your name" aria-label="A name" value="${esc(ls.name||'')}"><button class="btn" data-f="ask">Find the shard</button></form>${ls.found.length?`<p class="found">${ls.found.map(esc).join('<br>')}</p>`:''}`:'';
   return `<p>${md(le.say)}</p>${ask}<div class="cbox">${codeBox(le,0,true)}${knobs}</div>${taskBox(le.tasks)}`},
  write:renderWrite,
  recap:()=>{const [cost,why]=le.recap.cost.split('||');return `<p class="key">${le.recap.key}</p><h3>What it costs</h3><p>${md(cost)}</p><h3>New words</h3>${wordList(le.recap.words)}${le.parts?'<button class="btn" data-keep>Keep building on this shop</button>':''}${ls.i?'':`<button class="btn" data-run>See inside a ${LANGS[lang].name} server</button>`}
  ${fold('recap','Tell me more',`${why?`<p>${md(why)}</p>`:''}<h3>In real projects</h3><p>${md([LANGS[lang].real[ls.i+1],le.recap.real].filter(Boolean).join(' '))}</p><button class="btn" data-full="${le.full[0]}">See it in a bigger system</button>`)}`}
 }[kd]();
 const last=ls.st===sts.length-1,nx=kd==='code'&&ls.step<le.steps.length-1?'Next step':last?(LESSONS[ls.i+1]?'Next lesson':'Explore bigger systems'):{change:'Now change it',write:'Now write a line',recap:'Recap'}[sts[ls.st+1][0]];
 return `<p class="lvl">Lesson ${ls.i+1} of ${LESSONS.length}</p><h2 class="lt">${le.t}</h2>
 <div class="stg" role="group" aria-label="Parts of this lesson">${partTabs()}</div>
 ${body}
 <div class="lnav">${st?`<div class="say"><p>${md(sayOf(ls.i,ls.step))}</p>${st.v?`<code>${esc(valOf(st))}</code>`:''}</div>`:''}
 <div class="nv"><button class="btn" data-nv="-1" data-f="prev">Back</button><span>${st?`Step ${ls.step+1} of ${le.steps.length}`:''}</span><button class="btn ${fin?'go':''}" data-nv="1" data-f="next">${nx}</button></div></div>`;
}
function turn(d){
 if(showing()){turnStory(d);return}
 if(ls.kind==='change'&&plain()&&turnTask(d))return;
 const le=LESSONS[ls.i],sts=stepsOf(le);
 if(ls.kind==='code'&&le.steps[ls.step+d]){ls.step+=d;playStep();renderPanel();return}
 if(sts[ls.st+d]){const st=ls.st+d;goLesson(ls.i,st,d>0?0:sts[st][0]==='code'?le.steps.length-1:sts[st][0]==='show'?STORIES[ls.i].length-1:sts[st][0]==='change'&&plain()&&!le.parts?le.tasks.length-1:0);return}
 if(LESSONS[ls.i+1])goLesson(ls.i+1);else loadScenario('web');
}
// The first click of a double click may have put another button under the mouse. The second one isn't meant for that.
// what: something that tells the buttons apart, because a redrawn panel has new ones.
let hitAt={t:-1e3};
const slipped=(e,b,what)=>{
 if(!e.detail)return false;const h=hitAt,now=performance.now();hitAt={b,what,t:now,x:e.clientX,y:e.clientY};
 if(h.b===b||h.what===what||now-h.t>=350||Math.hypot(h.x-e.clientX,h.y-e.clientY)>=12)return false;hitAt.b=h.b;hitAt.what=h.what;return true;
};
$('pbody').addEventListener('click',e=>{
 if(!ls)return;const line=e.target.closest('.cl'),b=e.target.closest('button'),le=LESSONS[ls.i];if(b&&slipped(e,b,b.dataset.f+b.textContent))return;
 if(line&&tracing()){const {on}=listing(le),i=le.steps.findIndex((s,j)=>(on[j+1]||[]).includes(+line.dataset.ln));if(i>=0&&getSelection().isCollapsed){ls.step=i;playStep();renderPanel()}return}
 if(!b)return;const d=b.dataset;
 if(d.hint!=null&&plain()){ls.w.hints=Math.min(4,ls.w.hints+1);ls.w.tell='hint';tellWrite()}
 else if(d.op!=null){const kb=le.knobs.find(x=>x.id===d.kn);choose(kb.id,kb.sw?!!+d.op:kb.vals[+d.op])}
 else if(d.do1!=null)doJob();else if(d.wd)openWord(+d.wd);else if(d.kt){const kb=le.knobs.find(x=>x.id===d.kt);choose(kb.id,kb.vals[kb.vals.indexOf(ls.k[kb.id])+1])}
 else if(d.tk){const id=OWNS[sel],kb=le.knobs.find(x=>x.id===id);choose(id,kb.vals[kb.vals.indexOf(ls.k[id])+ +d.tk])}
 else if(d.dj!=null){ls.tip='';const crash=cur.f.crash;lineUp(true);le.tasks[ls.q].do(hand);cur.f.crash=crash;if(!G.play)setPlay(true);renderPanel()}
 else if(d.hint!=null){ls.w.hints++;$('wh').innerHTML=hintsOf();if(ls.w.hints>2)b.hidden=true;else b.textContent=`Hint ${ls.w.hints+1} of 3`;$('wh').lastElementChild.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'});if(b.hidden)$('wr').focus({preventScroll:true})}
 else if(d.nv)turn(+d.nv);else if(d.ac!=null)doBeat();else if(d.pk)doBeat(+d.pk);else if(d.st)goLesson(ls.i,+d.st);else if(d.full)leaveFor(d.full);else if(d.run!=null)leaveFor('server')
 else if(d.keep!=null)takeShop({...ls.k});
 else if(d.do){const t=tasksNow()[+d.i];(d.do==='fix'?ls.undone:ls.ran).add(+d.i);if(d.do==='do'||d.do==='run'&&!le.parts)lineUp(le.parts);(typeof t[d.do]==='function'?t[d.do]:t[d.do][1])(hand);if(!G.play)setPlay(true);renderPanel()}
 else if(d.kb){const kb=le.knobs.find(x=>x.id===d.kb),v=ls.k[kb.id];setKnob(kb.id,d.d?kb.vals[kb.vals.indexOf(v)+ +d.d]:kb.sw?!v:+!v);if(!G.play)setPlay(true);renderPanel()}
});
$('pbody').addEventListener('submit',e=>{e.preventDefault();if(!ls)return;if(e.target.id==='wf'){runWrite();return}if(plain()){if(e.target.who.value.trim())doJob(e.target.who.value);return}lookUp(e.target.who.value);renderPanel()});
addEventListener('resize',()=>{if(tracing())keepLine()});
addEventListener('keydown',e=>{if((tracing()||(showing()||plain()&&ls.kind!=='write')&&!sel)&&!nav.open&&!e.target.closest('input,select,canvas')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();if(e.key==='ArrowLeft')turn(-1);else if(plain()&&ls.kind==='change'&&job().act&&!ls.hit)doJob();else if(!showing()||!waiting())turn(1);else if(beat().act)doBeat()}});

