/* ---------- Code, Change, Write and Recap in the simple view ---------- */
// The picture stays big. The line of code lies over its lower edge, like a subtitle, and the card under it has one sentence and one thing to press. The words are in data/simple.js.
// ls.q: the task on the card, ls.ok: it worked, ls.hit: its button was pressed (or a name typed), ls.tip: why a part can't be added, ls.word: the word of the recap that is open.
const plain=()=>!!ls&&!showing()&&!G.full,job=()=>SIMPLE.tasks[ls.i][ls.q||0],jobNow=()=>ls.hit&&job().more||job();
const segs=(n,at)=>`<div class="seg" role="img" aria-label="Step ${at+1} of ${n}">${Array.from({length:n},(_,i)=>`<i class="${i<=at?'on':''}"></i>`).join('')}</div>`;
const goBtn=(at,t,ic)=>`<button class="btn go" ${at} data-f="next">${ic?icon(ic):''}${t}</button>`,navBar=main=>`<div class="nv">${backBtn('data-nv="-1" data-f="prev"')}<span></span>${main}</div>`;
// What comes after this part.
const onward=()=>{const sts=stepsOf(LESSONS[ls.i]);return ls.st===sts.length-1?LESSONS[ls.i+1]?'Next lesson':'Explore bigger systems':{change:'Now change it',write:'Now write a line',recap:'Recap'}[sts[ls.st+1][0]]};
const lineOfStep=()=>SIMPLE.steps[ls.i][ls.step].replace('{L}',LANGS[lang].name);
const lineOfTask=()=>{const s=ls.tip||(ls.ok?job().then:jobNow().say);return typeof s==='function'?s(ls.k):s};
const plainCard=()=>({code:codeCard,change:taskCard,write:writeCard,recap:recapCard})[ls.kind]();
const codeCard=()=>{const n=LESSONS[ls.i].steps.length;return segs(n,ls.step)+line(lineOfStep())+navBar(goBtn('data-nv="1"',ls.step<n-1?'Next':onward()))};

/* Change: one small experiment at a time. */
// Every task starts from the lesson's own settings, with nothing broken, so its sentence is true whatever you did before. Your own shop in lesson 9 stays as you built it.
function startTask(q,keep='pop'){
 const le=LESSONS[ls.i];Object.assign(ls,{q,ok:false,hit:false,hold:0,ran0:null,tip:'',found:[],asked:new Set()});
 if(le.parts){lineUp(true);cur.f.crash=0}else{ls.k={...le.k,...le.k2};buildLesson(keep)}
 const m=job();if(m.set)m.set(hand);if(m.had)ls.hit=m.had(cur);ls.at=m.act&&!ls.hit?m.act[2]:null;tick(cur,.001);fresh=true;placeSel(); // the scene sets how many there are of each part
}
// The button of a task, or a name that was typed.
function doJob(name){
 const le=LESSONS[ls.i],t=le.tasks[ls.q];if(ls.ok)return;ls.hit=true;ls.hold=0;ls.ran0=null;ls.at=null;ls.tip='';
 if(name)lookUp(name);else{if(!le.parts)lineUp();(t.run||t.do)(hand)}
 if(!G.play)setPlay(true);placeSel();renderPanel();if(job().more)announce(lineOfTask());
}
function choose(id,v){ls.hold=0;ls.ran0=null;ls.tip='';setKnob(id,v);if(job().ask&&ls.name)lookUp(ls.name);if(!G.play)setPlay(true);renderPanel();if(ls.tip)announce(ls.tip)}
// Only the time in which the model ran counts: while the camera moves it stands still, and then nothing is red yet.
function watchTask(dt){
 const t=LESSONS[ls.i].tasks[ls.q],m=job(),was=ls.ran0;ls.ran0={sim:cur,t:cur.t};if(ls.ok||m.act&&!ls.hit||!was)return;
 dt=was.sim===cur?Math.min(dt,cur.t-was.t):0;if(dt<=0)return;ls.hold=t.ok(cur,ls.k,ls)?ls.hold+dt:0;if(ls.hold<(t.hold||.5))return;
 ls.ok=true;ls.tip='';if(ls.q===ls.done.size)ls.done.add(ls.q);announce(m.then);if(!sel)renderPanel();
}
function turnTask(d){
 const n=SIMPLE.tasks[ls.i].length;
 if(d<0&&(ls.ok||ls.hit&&!job().had))startTask(ls.q);else if(d>0&&!ls.ok)return true;else if(ls.q+d>=0&&ls.q+d<n)startTask(ls.q+d);else return false;
 sel=null;renderPanel();announce(lineOfTask());return true;
}
const picks=(id,vals)=>{const kb=LESSONS[ls.i].knobs.find(x=>x.id===id),all=kb.sw?[false,true]:kb.vals,own=SIMPLE.opts[id];
 return `<div class="opts" role="group" aria-label="${kb.label}">${all.map((v,i)=>vals&&!vals.includes(v)?'':`<button class="btn op" data-kn="${id}" data-op="${i}" data-f="o-${id}${i}" aria-pressed="${ls.k[id]===v}">${own?own[i]:v}</button>`).join('')}</div>`};
// Lesson 9: the parts you can add, and which of them a part on the floor belongs to.
const KITS={srv:'app',lb:'lb',cache:'cache',rep:'replica',cdn:'cdn',q:'queue'},OWNS={app:'srv',lb:'lb',cache:'cache',rep:'rep',cdn:'cdn',q:'q',wk:'q'};
const kitTray=()=>`<div class="tray kit own" role="group" aria-label="Add a part">${LESSONS[ls.i].knobs.map(kb=>{const t=KITS[kb.id],n=ls.k[kb.id],max=kb.vals[kb.vals.length-1],name=EASY[t].label;return `<button data-kt="${kb.id}" data-f="kt-${kb.id}" ${n>=max?'disabled':''} aria-label="Add: ${name}${n?`, you have ${n}`:''}"><img src="${shot(LIB[t].obj,LIB[t].k)}" alt="" width="88" height="88"><b>${name}</b>${n?`<i>${n}</i>`:''}</button>`}).join('')}<button data-dj data-f="kt-do"><b>Do it for me</b></button></div>`;
const ownStep=n=>{const id=ls&&LESSONS[ls.i].parts&&ls.kind==='change'&&OWNS[n.id];if(!id)return '';const kb=LESSONS[ls.i].knobs.find(x=>x.id===id),v=ls.k[id],top=kb.vals[kb.vals.length-1];
 return top<2?'<button class="btn warn" data-tk="-1" data-f="tk-1">Take it away</button>':`<div class="stepper" role="group" aria-label="How many"><button data-tk="-1" data-f="tk-1" aria-label="One fewer" ${v<=kb.vals[0]?'disabled':''}>−</button><output>${v}</output><button data-tk="1" data-f="tk1" aria-label="One more" ${v>=top?'disabled':''}>+</button></div>`};
function taskCard(){
 const M=SIMPLE.tasks[ls.i],m=job(),now=jobNow(),wait='<span class="wait">Watch the model…</span>';
 const main=ls.ok?goBtn('data-nv="1"',ls.q<M.length-1?'Next':onward()):m.act&&!ls.hit?goBtn('data-do1',m.act[0],m.act[1]):m.ask&&!ls.hit?`<form class="ask"><input name="who" maxlength="20" autocomplete="off" placeholder="Your name" aria-label="A name" value="${esc(ls.name||'')}"><button class="btn go" data-f="ask">Find me</button></form>`:now.use?picks(now.use,now.vals):now.kit?kitTray():wait;
 return segs(M.length,ls.q)+line(lineOfTask())+navBar(main);
}

/* Write: the gap, with the lines around it. The sentence is the task, a hint, or what happened when it ran. */
function writeCard(){
 const w=ls.w,ex=WRITE[ls.i],[a,b]=ex.code.split(/^ *\u00a4$/m).map(t=>t.split('\n').filter(l=>l.trim())),L=LANGS.js,pad=l=>l.search(/\S|$/),lone=b[0]&&/^\W+$/.test(b[0].trim());
 const near=[a[a.length-1],lone?'':b[0]],in0=Math.min(...near.filter(Boolean).map(pad)),row=l=>l?`<pre class="code"><span class="cl" style="--in:${pad(l)-in0+2}ch">${' '.repeat(pad(l)-in0)}${hl(l.trim(),L)}</span></pre>`:'';
 requestAnimationFrame(()=>{const t=$('wl');if(!t||!plain())return;grow(t);tellWrite()});
 return `${line(SIMPLE.write[ls.i],'free').replace('<h2','<h2 id="ws" aria-live="polite"')}
 <form id="wf" class="cw gap">${row(near[0])}<div class="wl"><textarea id="wl" data-f="wl" rows="1" maxlength="400" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" enterkeyhint="go" placeholder="Type the line in JavaScript" aria-label="The missing line, in JavaScript" aria-describedby="ws">${esc(w.line)}</textarea></div>${row(near[1])}</form>
 ${navBar(`<button class="btn" data-hint data-f="hint">Hint</button><button class="btn go" id="wr" form="wf" data-f="wr">Run it</button><button class="btn rd fw" data-nv="1" data-f="skip" aria-label="Go on without it">${icon('back')}</button><button class="btn go" id="wn" data-nv="1" data-f="next" hidden>${onward()}</button>`)}`;
}
function tellWrite(){
 const h=$('ws'),w=ls.w,v=w.v;if(!h||!$('wn'))return;const ran=!w.busy&&w.shown&&v&&straight(w.line)===w.ran,won=!!ran&&v.ok;if(won||ran&&!w.said)w.tell='run';w.said=!!ran;
 let t=SIMPLE.write[ls.i];
 if(w.busy&&!w.quiet)t='Running your line…';else if(won)t=`**It works!** ${SIMPLE.won[ls.i+1]||WRITE[ls.i].win.split('||')[0]}`;
 else if(w.tell==='hint')t=w.hints>3?`Type this: \`${lessonLine(ls.i)||SIMPLE.nine}\``:WRITE[ls.i].hints[w.hints-1];
 else if(w.tell==='run'&&v&&!v.ok)t=w.blank?'There’s no line yet. Type it in the gap, or take a hint.':v.why;
 const html=`<span>${md(t,'js')}</span>`;if(h.innerHTML!==html)h.innerHTML=html;h.className='ln free'+(won?' yes':'')+(t.length>110?' sm':'');
 const at=document.activeElement;$('wf').classList.toggle('won',won);$('wr').hidden=won;$('wn').hidden=!won;$('wr').setAttribute('aria-disabled',!!w.busy);for(const q of ['[data-hint]','.fw'])$('pbody').querySelector(q).hidden=won;$('pbody').querySelector('[data-hint]').textContent=w.hints>2?'Show me':'Hint';
 if(at&&at.hidden)$(won?'wn':'wr').focus({preventScroll:true});
}

/* Recap: the one sentence to remember, and the new words. A word shows its part in the picture. */
const wordsNow=()=>{const r=LESSONS[ls.i].recap;return [['What it costs',r.cost.split('||')[0]],...r.words]};
function recapCard(){
 const W=wordsNow(),w=ls.word!=null&&W[ls.word];
 return `${line(!w?LESSONS[ls.i].recap.key:ls.word?`**${w[0]}**: ${w[1]}.`:w[1],w?'':'key')}<div class="tray wd" role="group" aria-label="New words">${W.map(([t],i)=>`<button class="chip" data-wd="${i}" data-f="wd${i}" aria-pressed="${ls.word===i}">${t}</button>`).join('')}</div>${navBar(`${LESSONS[ls.i].parts?'<button class="btn" data-keep data-f="keep">Build on it</button>':''}${goBtn('data-nv="1"',onward())}`)}`;
}
function openWord(i){
 ls.word=ls.word===i?null:i;const t=ls.word?wordsNow()[i][0].toLowerCase():'',n=t&&cur.nodes.find(n=>n.name.toLowerCase()===t||n.name.toLowerCase().replace(/s$/,'')===t||n.d.t===t);
 ls.at=n?n.id:null;fresh=true;placeSel();const s=$('pbody').querySelector('.tray').scrollLeft;renderPanel();$('pbody').querySelector('.tray').scrollLeft=s;announce($('pbody').querySelector('h2').textContent);
}

/* The line of code over the picture. */
const coded=()=>plain()&&(tracing()||ls.kind==='change')&&!!LESSONS[ls.i].steps;
function stripOf(step){
 const c=listing(LESSONS[ls.i]),L=LANGS[lang],st=step!=null&&LESSONS[ls.i].steps[step],ids=st?c.on[SIMPLE.line[`${ls.i+1}.${step+1}`]||step+1]||[]:c.mk,all=ids.filter(n=>c.lines[n-1].trim()).slice(0,3).map((n,i,own)=>{let a=i,b=i;while(own[a-1]===own[a]-1)a--;while(own[b+1]===own[b]+1)b++;return c.lines[n-1].slice(Math.min(...own.slice(a,b+1).map(m=>c.lines[m-1].search(/\S/))))}); // lines that belong together keep their shape
 const v=st?st.v&&!(st.say&&st.v.includes(st.say))?valOf(st):'':ls.found.length?ls.found[ls.found.length-1]:'';if(!all.length&&!v)return '';
 return `${all.length?`<pre class="code">${all.map(t=>{const n=t.search(/\S/);return `<span class="cl" style="--in:${n+2}ch">${hl(t,L)}</span>`}).join('')}</pre>`:''}${v?`<code>${esc(v)}</code>`:''}`;
}
function drawStrip(){
 const s=$('strip'),html=coded()&&!sel?stripOf(tracing()?ls.step:null):'',was=s.dataset.of,of=ls?ls.i+ls.kind+lang:'';if(s.innerHTML!==html){s.innerHTML=html;s.classList.remove('new');if(html&&was===of&&!tracing()){void s.offsetWidth;s.classList.add('new')}}
 s.dataset.of=of;s.hidden=!html;
}
// How much of the picture's lower edge the code takes, for all steps of this part, so the camera stands still from step to step.
let room={key:'',px:0};
function roomUnder(){
 if(!coded())return 0;const key=[ls.i,ls.kind,lang,W].join();if(room.key===key)return Math.min(room.px,H*.3);
 const s=$('strip'),was=s.innerHTML,off=s.hidden,k=ls.k;let px=0;const see=h=>{if(!h)return;s.innerHTML=h;px=Math.max(px,s.offsetHeight)};s.hidden=false;
 if(tracing())LESSONS[ls.i].steps.forEach((_,j)=>see(stripOf(j)));else{for(const kb of LESSONS[ls.i].knobs)for(const v of kb.sw?[false,true]:kb.vals){ls.k={...k,[kb.id]:v};see(stripOf(null))}ls.k=k}
 s.innerHTML=was;s.hidden=off;room={key,px:px?px+10:0};return Math.min(room.px,H*.3);
}
