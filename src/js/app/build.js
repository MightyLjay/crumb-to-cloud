/* ---------- Build your own system ---------- */
// bd: the open build. i: 0 is the free build, 1 to 5 the challenges. d the design, past and next for undo, link the part you're connecting, edge the picked connection.
// mine: what's in storage, checked. at: the last build, d: the design of each, w: what undo brings back after a reload, ok: solved challenges, saved: named copies.
function readMine(){
 let o={};try{o=JSON.parse(store('sal-build'))||{}}catch(e){o={}}
 const each=x=>{const d={};for(let i=0;i<=CHALLENGES.length;i++){const y=readDesign(x&&x[i]);if(y)d[i]=y}return d};
 return {at:clamp(+o.at||0,0,CHALLENGES.length),d:each(o.d),w:each(o.w),ok:new Set((Array.isArray(o.ok)?o.ok:[]).filter(i=>CHALLENGES[i-1])),saved:(Array.isArray(o.saved)?o.saved:[]).map(x=>({n:String(x&&x.n||'').slice(0,30),d:readDesign(x&&x.d)})).filter(x=>x.n&&x.d).slice(0,30)};
}
const mine=readMine();let bdSafe=true;
// Another tab may have saved something meanwhile. So every change starts from what is in storage now.
function keepBuild(edit){
 if(bdSafe)Object.assign(mine,readMine());edit(mine);
 try{localStorage.setItem('sal-build',JSON.stringify({at:mine.at,d:mine.d,w:mine.w,ok:[...mine.ok],saved:mine.saved}));bdSafe=true}
 catch(e){if(bdSafe)log('This browser can’t keep your work. It’s gone when you close the page.');bdSafe=false}
}
addEventListener('storage',e=>{
 if(e.key!=='sal-build'||!e.newValue)return;Object.assign(mine,readMine());if(!bd)return;listBuilds();const d=mine.d[bd.i];
 if(d&&!alike(d,readDesign(bd.d))&&!(grab||pull)){bd.past.push(bd.d);bd.next=[];floors.set(d,floorOf(bd.d));bd.d=d;bd.res=null;bd.link=null;rebuild();log('This build was changed in another tab. Undo brings back what you had here.')}else renderPanel();
});
const chal=()=>CHALLENGES[bd.i-1]||FREE,part=id=>bd.d.parts.find(p=>p.id===id),fixed=p=>!chal().kit.includes(p.t),testing=()=>!!(bd&&cur.test&&!cur.test.over);
const buildOf=h=>{const m=/^build(?:-(\d))?$/.exec(h||'');return m&&(!m[1]||CHALLENGES[m[1]-1])?+(m[1]||0):-1};
function listBuilds(){$('bs').innerHTML=`<option value="0">Free build</option><optgroup label="Challenges">${CHALLENGES.map((c,i)=>`<option value="${i+1}">${mine.ok.has(i+1)?'✓ ':''}${i+1}. ${c.t}</option>`).join('')}</optgroup>`;if(bd)$('bs').value=bd.i}
let aside=null; // the build you left for a lesson or an example, still running: {i, d, sim, res}
const leaveBuild=()=>{if(bd)aside={i:bd.i,d:bd.d,sim:cur,res:bd.res}};
// Which system a design belongs to. Opening a saved one or starting over puts another system on the floor: it starts whole, also where its parts have the same numbers.
const floors=new WeakMap(),floorOf=d=>floors.get(d)||0;let floorNo=0;
const trail=[]; // undo and redo of the other builds, while the page is open
function goBuild(i,tr){
 if(ls)rest={ls,sim:cur};if(runner)runner.stop();ls=null;fly=null;stack=[];sel=null;const c=CHALLENGES[i-1]||FREE;
 keepBuild(m=>{m.at=i});
 const d=mine.d[i]||copyOf(c.start),h=trail[i]&&alike(readDesign(trail[i].d),readDesign(d))?trail[i]:{past:mine.w[i]?[mine.w[i]]:[],next:[]};
 floors.set(d,trail[i]&&h===trail[i]?floorOf(h.d):0);if(cur)hush();
 bd={i,d,past:h.past,next:h.next,link:null,edge:null,res:null,sure:null,over:null};
 quiet();setMode();listBuilds();
 if(aside&&aside.i===i&&alike(aside.d,d)&&tr==null){cur=aside.sim;bd.res=aside.res;buildScene(cur);syncSlider();fresh=true;renderPanel()}else{cur=null;rebuild(tr)}
 aside=null;resize();fit(0);renderChips();renderCrumbs();$('panel').scrollTop=0;
 const id='build'+(i?'-'+i:'');store('sal-at',id);if(location.hash.slice(1)!==id)location.hash=id;settle();
}
const copyOf=d=>JSON.parse(JSON.stringify(d)),alike=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Something else is about to take the place of the free build. If it was never saved, it goes to the saved systems first.
function setAside(){
 const d=mine.d[0];if(!d||alike(d,FREE.start)||mine.saved.some(x=>alike(x.d,d)))return;
 if(mine.saved.length>=30){log('You have 30 saved systems, the most that fit, so this one isn’t set aside. Undo brings it back.');return}
 let k=1;while(mine.saved.some(x=>x.n===`Unsaved ${k}`))k++;keepBuild(m=>m.saved.unshift({n:`Unsaved ${k}`,d:copyOf(d)}));
}
// Lesson 9 ends here: the shop you made there, ready to build on.
function takeShop(k){const d=fromLesson(k);aside=null;goBuild(0);setAside();if(!alike(bd.d,d)){moved=false;change(d,'Here’s your shop from lesson 9.',true)}}
// Makes the model again from the design. What was going on carries over, except for what a test broke.
function rebuild(tr){
 const old=cur,same=old&&old.floor===floorOf(bd.d),c=chal(),s=buildSim({...sceneOf(bd.d),kit:c.kit},c.traffic),was=moved,held=document.activeElement&&document.activeElement.classList.contains('nl');
 if(old){
  Object.assign(s,{traffic:old.test?c.traffic:old.traffic,hist:old.hist,t:old.t});keepWaits(s,old);if(same)s.f={off:{...old.f.off},got:copyOf(old.f.got||{})};
  for(const n of s.nodes){const o=same&&old.N[n.id];if(!o||o.d.t!==n.d.t)continue;Object.assign(n,{down:o.down&&!(old.test&&old.test.broke===n.id),warm:o.warm,per:o.per,util:o.util,in:o.in});for(const e of n.outs){const x=o.outs.find(x=>x.b.id===e.b.id);if(x)e.bl=x.bl}}
 }else if(tr)s.traffic=tr;
 s.floor=floorOf(bd.d);cur=s;if(sel&&!s.N[sel])sel=null;bd.link=null;if(bd.edge&&!linked(bd.d,...bd.edge))bd.edge=null;
 buildScene(s,old&&new Set(old.nodes.map(n=>n.id)));moved=was;
 for(const n of s.nodes)n.fresh=!(same&&old.N[n.id]&&old.N[n.id].in>0); // a new cache that nobody can fill is empty
 tick(s,.001);syncSlider();fresh=true;renderPanel();
 if(old&&Object.keys(s.def.yard).some(k=>s.def.yard[k]!==old.def.yard[k])&&!moved)fit(450);
 if(held)s.N[sel||'u'].v.el.focus({preventScroll:true});
}
// Every change goes through here, so it can be undone and is saved.
function change(d,say,anew){
 floors.set(d,anew?++floorNo:floorOf(bd.d));
 if(testing())log('The test stopped, because you changed something.');
 bd.past.push(bd.d);if(bd.past.length>200)bd.past.shift();bd.next=[];put(d);if(say)log(say);
}
function put(d){bd.d=d;trail[bd.i]={d,past:bd.past,next:bd.next};keepBuild(m=>{m.d[bd.i]=d;const w=bd.past[bd.past.length-1];if(w)m.w[bd.i]=w;else delete m.w[bd.i]});if(bd.res)bd.res.old=true;rebuild()}
function step(from,to,none){if(!bd[from].length){log(none);return}if(testing())log('The test stopped, because you changed something.');bd[to].push(bd.d);put(bd[from].pop())}
const undo=()=>step('past','next','Nothing to undo.'),redo=()=>step('next','past','Nothing to redo.');
function addPart(t){
 const d=copyOf(bd.d),K=KIT[t];if(d.parts.length>=BOARD.max){log(`The floor is full: ${BOARD.max} parts is the most.`);return}
 const at=spotFor(d,K.x,K.z||0,null,5)||spotFor(d,K.x,K.z||0); // some room around it, if there is any
 if(!at){log('There’s no room left. Move or delete a part first.');return}
 const p={id:'p'+(Math.max(0,...d.parts.map(p=>+p.id.slice(1)||0))+1),t,...at};d.parts.push(p);sel=p.id;const got=cur.f.got||{};delete got[p.id];for(const k in got)delete got[k][p.id];for(const n of cur.nodes)if(n.per)delete n.per.of[p.id]; // a number may come back, but a new replica starts empty, and nobody has copies of a new database
 bd.edge=null;change(d);$('panel').scrollTop=0;
}
function removePart(id){
 const p=part(id);if(!p)return;if(fixed(p)){log(p.t==='users'?'Visitors stay. Without them there’s nothing to build for.':'This part belongs to the challenge, so it stays.');return}
 const name=nameIn(bd.d,p),d=copyOf(bd.d);d.parts=d.parts.filter(q=>q.id!==id);d.links=d.links.filter(l=>!l.includes(id));sel=null;change(d,`${name} is gone. Undo brings it back.`);
}
function setCount(id,by){
 const p=part(id),max=p&&KIT[p.t].many,n=p&&(p.n||1)+by;if(!max||n<1)return;if(n>max){log(`${max} is the most you can have in one spot.`);return}
 const d=copyOf(bd.d);const q=d.parts.find(q=>q.id===id);if(n>1)q.n=n;else delete q.n;change(d);
}
function join(a,b){
 const r=pair(bd.d,a,b);bd.link=null;if(typeof r==='string'){log(r);fresh=true;renderPanel();return}
 if(linked(bd.d,...r)){log('Those two are already connected.');renderPanel();return}
 const d=copyOf(bd.d);d.links.push(r);change(d);
}
function cut(a,b){const d=copyOf(bd.d);d.links=d.links.filter(l=>!(l[0]===a&&l[1]===b));bd.edge=null;change(d,'Connection removed.')}
function breakPart(id){
 if(testing())stopTest('The test stopped, because you changed something.');const n=cur.N[id];
 if(n.hurt){n.n+=n.hurt;n.hurt=0}else{n.down=!n.down;if(!n.down&&n.hit0!=null)n.warm=0}
 if(cur.test)cur.test.broke=null;log(`${n.name} ${n.down?'is broken now':'works again'}.`);if(!G.play)setPlay(true);renderPanel()}
const moveTo=(id,x,z)=>{const at=spotFor(bd.d,x,z,id),p=part(id);if(!at||at.x===p.x&&at.z===p.z)return;const d=copyOf(bd.d);Object.assign(d.parts.find(q=>q.id===id),at);change(d)};

/* The test */
function runTest(){
 const c=chal();if(!c.stages)return;if(testing()){stopTest('Test stopped.');return}
 sel=null;bd.edge=null;if(cur.test||cur.nodes.some(n=>n.hurt))rebuild();for(const n of cur.nodes)n.down=false;
 cur.test=newTest(c,bd.d);cur.f.off={};bd.res={list:cur.test.list,res:cur.test.res,ok:false,old:false};placeSel();if(!G.play)setPlay(true);renderPanel();$('panel').scrollTop=0;
}
function stopTest(why){bd.res=null;rebuild();log(why)}
let shown='';
const sayResult=T=>{const i=T.res.length-1,x=T.res[i];if(x)announce(`${T.list[i].t}: ${x.say}${T.over?T.ok?' Solved.':' Not solved yet.':''}`)};
const markOf=T=>`${T.at} ${T.res.length} ${T.over}`;
// The result counts in the same moment the test ends, so a tap can’t come in between.
function endTest(){
 const T=cur.test;if(!T||!T.over||!bd.res||bd.res.end||bd.res.old)return;
 bd.res.end=true;bd.res.ok=T.ok;shown=markOf(T);sayResult(T);if(T.ok){const i=bd.i;keepBuild(m=>{if(i)m.ok.add(i)});listBuilds()}
 if(!waits)renderPanel();const q=x=>$('pbody').querySelector(x),e=q('.task.ok')||q('.goals .no')||q('.goals');if(e)e.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'});
}
// A few times a second: how the test is going, and what is going wrong right now.
function watchBuild(){
 const T=cur.test;if(T&&bd.res){
  if(Math.abs($('tv').dataset.v-cur.traffic)>1)syncSlider();
  const k=markOf(T);if(k!==shown){shown=k;sayResult(T);if(!sel&&!bd.edge&&!waits){renderPanel();const e=$('pbody').querySelector('.goals .on');if(e)e.scrollIntoView({block:'nearest'})}}
 }
 const w=$('b-why');if(w){const h=whyNow();if(w.dataset.h!==h){w.dataset.h=h;w.innerHTML=h}}
 const f=$('b-flow');if(f&&bd.edge){const e=cur.edges.find(e=>e.a.id===bd.edge[0]&&e.b.id===bd.edge[1]);if(e){const lost=e.flow*(e.b.pF||0);f.textContent=`${fmt(e.flow)} ${e.kind==='r'?'copies':e.kind==='a'||e.a.q?'jobs':'requests'} a second go along here${lost>.5?`, and ${fmt(lost)} of them fail`:''}.`}}
}
function whyNow(){
 if(testing())return '';const list=troubles(cur);
 if(!list.length)return cur.err<.005&&!(bd.res&&bd.res.ok&&!bd.res.old)?`<p class="fine">${okI}Everyone gets an answer.</p>`:'';
 return list.slice(0,2).map((x,i)=>`<div class="why${x.lost<.5?' soft':''}"><p>${esc(x.t)}</p>${x.fix?fold('fix'+i,'What could help?',`<p>${esc(x.fix)}</p>`):''}</div>`).join('');
}
const okI='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10.5l4.5 4.5L17 5.5"/></svg>',noI='<svg class="x" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>';

/* The panel */
const thumbs={};
// A small picture of a part, drawn once per theme with the same 3D engine.
function thumb(t){
 const key=t+isDark();if(thumbs[key])return thumbs[key];
 const L=LIB[t],S=352,md=compile(L.obj,L.k),sc=new THREE.Scene(),me=new THREE.Mesh(md.geo,M.solid),c=new THREE.PerspectiveCamera(26,1,1.5,40),rt=new THREE.WebGLRenderTarget(S,S,{samples:4});
 rt.texture.encoding=R.outputEncoding;sc.background=new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--soft').trim());sc.add(me,hemi.clone(),sun.clone());if(isDark()){const l=new THREE.DirectionalLight(0xffffff,.32);l.position.set(-1,1.5,3);sc.add(l)} // dark parts on a dark button need it
 const h=md.top,w=Math.max(h,md.w*.86);c.position.set(-w*1.15,h/2+w*1.15,w*2.35);c.lookAt(0,h*.47,0);
 R.setRenderTarget(rt);R.render(sc,c);const px=new Uint8Array(S*S*4);R.readRenderTargetPixels(rt,0,0,S,S,px);R.setRenderTarget(null);rt.dispose();
 const cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d'),im=x.createImageData(S,S);for(let y=0;y<S;y++)im.data.set(px.subarray((S-1-y)*S*4,(S-y)*S*4),y*S*4);x.putImageData(im,0,0);
 const out=document.createElement('canvas');out.width=out.height=S/2;const y=out.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(cv,0,0,S/2,S/2); // drawn at twice the size, so thin lines stay smooth
 return thumbs[key]=out.toDataURL();
}
const costNow=()=>{const b=chal().budget,v=costOf(bd.d);return {v,b,over:!!b&&v>b}};
function goals(){
 const c=chal(),r=bd.res;if(!c.stages)return '';const list=r?r.list:c.stages.map(g=>({t:g.each?'Every part breaks, one at a time':g.t})),at=r&&!r.end?cur.test?cur.test.at:-1:-1;
 return `<ul class="goals${r&&r.old?' old':''}">${list.map((g,i)=>{const x=r&&r.res[i],on=i===at&&!x&&!r.old;if(r&&r.end&&!x)return '';return `<li class="${x?x.ok?'ok':'no':on?'on':''}">${x?x.ok?okI:noI:'<i></i>'}<span>${esc(g.t)}${x?`<small>${esc(x.say)}${x.trouble?` ${esc(x.trouble.t)}`:''}</small>${x.trouble&&x.trouble.fix?fold('tfix','What could help?',`<p>${esc(x.trouble.fix)}</p>`):''}`:on?'<small>Trying it…</small>':''}</span></li>`}).join('')}</ul>${r&&r.old&&r.end&&!r.ok?'<p class="note">You changed the design since then. Test it again.</p>':''}`;
}
function renderBuild(){
 const b=$('pbody'),p=$('panel'),y=p.scrollTop,at=document.activeElement,c=chal(),pt=sel&&part(sel),old=b.querySelector('#bsave input'),typed=old&&[old.value,old===at,old.selectionStart,old.selectionEnd];
 bd.open=!!pt&&(mates(sel).some(q=>!linked(bd.d,sel,q.id)&&!linked(bd.d,q.id,sel))||bd.d.parts.length>1&&!bd.d.links.some(l=>l.includes(sel))); // is there still something to connect it to?
 b.innerHTML=bd.link?linkPanel():pt?partPanel(pt):bd.edge?edgePanel():homePanel(c);
 p.scrollTop=y;
 const name=typed&&b.querySelector('#bsave input');if(name){name.value=typed[0];if(typed[1]){name.focus({preventScroll:true});name.setSelectionRange(typed[2],typed[3])}}
 if(!testing())shown=cur.test?markOf(cur.test):'';
 $('h-coin').textContent=costNow().b?`${costNow().v}/${costNow().b}`:costNow().v;$('h-coin').classList.toggle('bad',costNow().over);updPanel();watchBuild();
}
const bar=(main='')=>`<div class="lnav"><div class="nv bt"><button class="btn" data-b="undo" data-f="undo" ${bd.past.length?'':'aria-disabled="true"'}>Undo</button><button class="btn" data-b="redo" data-f="redo" ${bd.next.length?'':'aria-disabled="true"'}>Redo</button><button class="btn" data-b="reset" data-f="reset">Start over</button><span></span>${main}</div></div>`;
function homePanel(c){
 const won=bd.res&&bd.res.end&&bd.res.ok&&!bd.res.old,on=testing(),kit=c.kit.map(t=>`<button data-add="${t}" data-f="add-${t}"><img src="${thumb(t)}" alt="" width="88" height="88"><b>${(KIT[t].more||{}).label||EASY[t].label}</b><small>${KIT[t].price?KIT[t].price+' coins':'free'}</small></button>`).join('');
 return `<p class="lvl">${bd.i?`Challenge ${bd.i} of ${CHALLENGES.length}`:'Build your own system'}</p><h2>${c.t}</h2><p>${md(c.say)}</p>${goals()}
 ${won?`<div class="task ok"><p>${okI}Solved, for ${costNow().v} coins a day.</p><p>${md(typeof c.win==='function'?c.win(bd.d):c.win)}</p></div>`:''}${bd.res&&bd.res.end&&!bd.res.ok&&!bd.res.old?'':'<div id="b-why"></div>'}
 ${on?'':`<h3>Add a part</h3><div class="kit">${kit}</div><p class="note">Drag a part to move it. Tap it to connect it, break it or delete it.</p>`}
 ${fold('mine',`My saved systems${mine.saved.length?` (${mine.saved.length})`:''}`,`<form class="ask" id="bsave"><input name="n" maxlength="30" autocomplete="off" placeholder="Name this system" aria-label="A name for this system"><button class="btn" data-f="save">Save</button></form>${mine.saved.map((x,i)=>`<div class="svd"><span>${esc(x.n)}<small>${x.d.parts.length} parts, ${costOf(x.d)} coins</small></span><button class="btn" data-open="${i}" data-f="open${i}">Open</button><button class="btn warn" data-drop="${i}" data-f="drop${i}">${bd.ask&&bd.ask.what==='drop '+x.n?'Really delete?':'Delete'}</button></div>`).join('')}<p class="note">${bdSafe?'What you build is kept in this browser as you go. Save a copy here to come back to it later.':'This browser doesn’t let the page keep anything, so your work is gone when you close it.'}</p>`)}
 ${fold('bhow','How this model works',`<p>Of every 10 requests, 5 ask for a photo, 4 read from the database and 1 is an order. The simulation sends each one along your connections, so nothing here is decided in advance.</p><p>The numbers are small on purpose, so you reach the limits quickly. Real servers and databases can take far more. Prices are made up.</p><p>A test starts each round with full caches and empty queues.</p>`)}
 ${bar(won?`<button class="btn go" data-b="next" data-f="next">${CHALLENGES[bd.i]?'Next':'Free build'}</button>`:c.stages?`<button class="btn ${on?'':'go'}" data-b="test" data-f="test">${on?'Stop the test':'Test it'}</button>`:'')}`;
}
const chips=(list,at,sign,word)=>list.map(q=>`<button data-${at}="${q.id}" data-f="${at}-${q.id}" aria-label="${word} ${nameIn(bd.d,q)}">${nameIn(bd.d,q)}<i aria-hidden="true">${sign}</i></button>`).join('');
const mates=id=>bd.d.parts.filter(q=>q.id!==id&&Array.isArray(pair(bd.d,id,q.id)));
function partPanel(p){
 const K=KIT[p.t],n=cur.N[p.id],all=mates(p.id),has=all.filter(q=>linked(bd.d,p.id,q.id)||linked(bd.d,q.id,p.id)),can=all.filter(q=>!has.includes(q)),like=n.like;
 return `<div class="ph"><button class="btn" data-b="home" data-f="home" aria-label="Back to all parts">←</button><h2>${n.name}</h2></div>
 ${has.length||p.t==='users'?'<div class="ubar"><i id="st-bar"></i></div><p class="note" id="st-note"></p>':''}
 <h3>Connected to</h3>${has.length?`<div class="cn">${chips(has,'cut','×','Disconnect')}</div>`:'<p>Nothing yet, so it does nothing.</p>'}
 ${can.length?`<h3>Connect to</h3><div class="cn can">${chips(can,'join','+','Connect to')}</div>`:has.length?'':`<p class="note">Add ${nextTo(p.t)} first, and then connect them.</p>`}
 <div class="acts">${K.many?`<div class="stepper" role="group" aria-label="How many"><button data-b="minus" data-f="minus" aria-label="One fewer" ${(p.n||1)<2?'disabled':''}>−</button><output id="st-n">${p.n||1}</output><button data-b="plus" data-f="plus" aria-label="One more" ${(p.n||1)>=K.many?'disabled':''}>+</button></div>`:''}
 ${p.t==='users'?'':`<button class="btn ${n.down||n.hurt?'go':''}" data-b="break" data-f="break">${n.down||n.hurt?'Repair it':'Break it'}</button>`}${fixed(p)?'':'<button class="btn warn" data-b="del" data-f="del">Delete</button>'}</div>
 ${fold('part','What it does',`<p>${n.d.what||n.L.what}</p>${like?`<p class="like"><b>Works like ${like[0]}.</b> ${like[1]}</p>`:''}<p class="note">${K.price?`${K.price} coins a day${K.many?' each':''}. `:''}${n.cap<1e5?`${K.many?'Each one takes':'It takes'} ${fmt(n.cap)} requests a second.`:''}</p>`)}
 <span id="st-l" hidden></span><span id="st-c" hidden></span><span id="st-t" hidden></span><span id="st-u" hidden></span>${bar()}`;
}
// Names what a lonely part needs next to it.
const nextTo=t=>{const list=chal().kit.filter(k=>k!==t&&(KIT[t].to.includes(k)||KIT[k].to.includes(t))).slice(0,2).map(k=>'a '+(((KIT[k].more||{}).label)||EASY[k].label).toLowerCase().replace('cdn','CDN'));return list.join(' or ')||'another part'};
const linkPanel=()=>`<div class="ph"><button class="btn" data-b="nolink" data-f="home" aria-label="Cancel">←</button><h2>Connect ${esc(cur.N[bd.link].name)} to…</h2></div><p>Tap a part in the model, or pick one here.</p><div class="cn can">${chips(mates(bd.link).filter(q=>!linked(bd.d,bd.link,q.id)&&!linked(bd.d,q.id,bd.link)),'join','+','Connect to')}</div>${bar()}`;
const edgePanel=()=>`<div class="ph"><button class="btn" data-b="home" data-f="home" aria-label="Back to all parts">←</button><h2>${esc(cur.N[bd.edge[0]].name)} to ${esc(cur.N[bd.edge[1]].name).replace(/^(?!CDN)./,c=>c.toLowerCase())}</h2></div><p id="b-flow"></p><div class="acts"><button class="btn warn" data-b="cut" data-f="cut">Remove this connection</button></div>${bar()}`;
// What can't be undone takes two presses, with time to read the question in between. A press that comes too soon starts the wait again, so holding Enter never confirms.
function sure(what){
 const now=performance.now(),asked=bd.ask&&bd.ask.what===what?bd.ask:null;if(asked&&now-asked.t>600){bd.ask=null;return true}
 bd.ask={what,t:now};return false;
}
$('pbody').addEventListener('click',e=>{
 if(!bd)return;const b=e.target.closest('button');if(!b)return;const d=b.dataset,a=d.b;
 if(slipped(e,b,d.f+b.textContent))return;
 if(d.add){addPart(d.add);return}
 if(d.join){join(bd.link||sel,d.join);return}
 if(d.cut){const r=pair(bd.d,sel,d.cut);cut(...r);return}
 if(d.open){const x=mine.saved[+d.open];if(bd.i)goBuild(0);setAside();sel=null;change(copyOf(x.d),`Opened “${x.n}”. Undo brings back what you had.`,true);$('panel').scrollTop=0;return}
 if(d.drop){const n=mine.saved[+d.drop].n;if(!sure('drop '+n)){renderPanel();return}keepBuild(m=>{m.saved=m.saved.filter(x=>x.n!==n)});log(`Deleted “${n}”.`);renderPanel();return}
 if(!a)return;
 if(b.getAttribute('aria-disabled')==='true'){log(a==='undo'?'Nothing to undo.':'Nothing to redo.');return}
 ({undo,redo,test:runTest,home:()=>{bd.edge=null;select(null)},nolink:()=>{bd.link=null;fresh=true;renderPanel()},cut:()=>cut(...bd.edge),del:()=>removePart(sel),break:()=>breakPart(sel),minus:()=>setCount(sel,-1),plus:()=>setCount(sel,1),
  reset:()=>{if(alike(readDesign(bd.d),readDesign(chal().start))){const broken=cur.nodes.some(n=>n.down||n.hurt);if(broken||bd.res){floors.set(bd.d,++floorNo);bd.res=null;sel=null;rebuild()}log(broken?'Everything works again.':'This is the start already.');return}if(!bd.i)setAside();sel=null;change(copyOf(chal().start),'Back to the start. Undo brings back what you had.',true)},next:()=>goBuild(CHALLENGES[bd.i]?bd.i+1:0)})[a]();
});
$('pbody').addEventListener('submit',e=>{
 if(e.target.id!=='bsave')return;const n=e.target.n.value.trim().slice(0,30);if(!/[^\p{C}\p{Z}\u115f\u1160\u2800\u3164\uffa0]/u.test(n)){log('Give it a name first.');e.target.n.focus();return}
 const old=mine.saved.findIndex(x=>x.n===n);if(old<0&&mine.saved.length>=30){log('That’s 30 saved systems. Delete one first.');return}
 const x={n,d:copyOf(bd.d)};if(old>=0&&!alike(mine.saved[old].d,readDesign(bd.d))&&!sure('save '+n)){log(`You already have “${n}”. Press Save again to replace it.`);return}
 bd.ask=null;keepBuild(m=>{m.saved=[x,...m.saved.filter(y=>y.n!==n)].slice(0,30)});e.target.n.value='';if(bdSafe)log(`Saved “${n}”.`);renderPanel();
});

/* Moving and connecting parts in the model */
const hd=$('hd'),rub=$('rub'),flat=new THREE.Plane(new THREE.Vector3(0,1,0),0),dp=new THREE.Vector3();
let grab=null,pull=null; // grab: the part being dragged. pull: the connection being drawn.
// The connection closest to a tap, if it's really close.
function edgeAt(e){
 const m=aimAt(e);let best=null,far=16;
 for(const x of cur.edges)for(let k=1;k<24;k++){x.curve.getPoint(k/24,tv);tv.project(cam);const d=Math.hypot((tv.x+1)/2*W-m.x,(1-tv.y)/2*H-m.y);if(d<far){far=d;best=x}}
 return best;
}
stage.addEventListener('pointerdown',e=>{
 if(!bd||grab||pull||two||e.button||e.target.closest('#hd,#hud,#sky,#log'))return;const id=partAt(e);if(!id||bd.link)return;
 aimAt(e);const n=cur.N[id];if(!ray.ray.intersectPlane(flat,dp))return;ctl.enabled=false;grab={id,pid:e.pointerId,sx:e.clientX,sy:e.clientY,ox:n.d.x-dp.x,oz:n.d.z-dp.z,on:false};
},true);
// A second finger means pinching: the part goes back to where it was. Gives the finger that held it.
function dropPart(){const g=grab;if(!g)return null;grab=null;noTap=performance.now();putBack(g);return g.pid}
function holding(){return !!(grab||pull)}
hd.addEventListener('pointerdown',e=>{if(!bd||!sel||e.button)return;e.preventDefault();ctl.enabled=false;pull={id:sel,pid:e.pointerId,sx:e.clientX,sy:e.clientY,on:false}});
addEventListener('pointermove',e=>{
 const g=grab||pull;if(!g||e.pointerId!==g.pid)return;if(!g.on){if(Math.hypot(e.clientX-g.sx,e.clientY-g.sy)<8)return;g.on=true;if(pull&&testing())stopTest('The test stopped, because you changed something.')} // a part that moves stops the test when you let go of it
 const m=aimAt(e);if(pull){pull.at=m;return}
 if(!ray.ray.intersectPlane(flat,dp))return;const at=spotFor(bd.d,dp.x+g.ox,dp.z+g.oz,g.id),n=cur.N[g.id];if(!at||!n)return;g.to=at;slide(n,at);
});
function slide(n,at){n.d.x=at.x;n.d.z=at.z;n.v.g.position.set(at.x,0,at.z);for(const x of cur.edges)if(x.a===n||x.b===n)drawEdge(x);if(sel===n.id)placeSel();shadowDirty=true}
const putBack=g=>{const n=cur.N[g.id],p=part(g.id);if(g.on&&n&&p)slide(n,p)};
const letGo=e=>{
 const g=grab||pull;if(!g||e.pointerId!==g.pid)return;ctl.enabled=true;grab=pull=null;
 if(e.type==='pointercancel'){if('ox' in g)putBack(g);return}
 if('ox' in g){if(g.on){noTap=performance.now();if(g.to){const p=part(g.id);if(p&&(p.x!==g.to.x||p.z!==g.to.z)){const d=copyOf(bd.d);Object.assign(d.parts.find(q=>q.id===g.id),g.to);change(d)}}}return}
 if(!g.on){bd.link=bd.link?null:g.id;fresh=true;log(bd.link?'Now tap the part to connect it to.':'Never mind.');renderPanel();return}
 const to=partAt(e);noTap=performance.now();if(to&&to!==g.id)join(g.id,to);else log('Let go on top of another part to connect them.');
};
let noTap=0;addEventListener('pointerup',letGo);addEventListener('pointercancel',letGo);
hd.addEventListener('click',e=>{if(!e.detail&&bd&&sel){bd.link=sel;renderPanel();const b=$('pbody').querySelector('[data-join]');if(b)b.focus()}}); // the keyboard
function tapBuild(id,e){
 if(performance.now()-noTap<50)return;
 if(bd.link){if(id===bd.link||!id){bd.link=null;fresh=true;renderPanel()}else join(bd.link,id);return}
 bd.edge=null;const x=!id&&e&&edgeAt(e);if(x)bd.edge=[x.a.id,x.b.id];select(id);
}
// Keeps the Connect button under the selected part, and draws the line you're pulling.
function placeHandle(){
 const n=bd&&sel&&!grab&&!testing()&&cur.N[sel],show=!!n&&!bd.link&&bd.open&&W>600; // on a small screen it would cover the neighbours, and the panel right below has the same buttons
 hd.hidden=!show;
 if(show){
  // Below the part, or beside or above it when a label is there.
  v3.set(n.d.x,0,n.d.z);const r=n.v.rad*H/(2*cam.position.distanceTo(v3)*Math.tan(cam.fov*Math.PI/360)),w=hd.offsetWidth,h=hd.offsetHeight;v3.project(cam);const cx=(v3.x+1)/2*W,cy=(1-v3.y)/2*H;let best=null,cost=1e9;
  [[cx-w/2,cy+r*.62],[cx+r,cy-h/2],[cx-r-w,cy-h/2],[cx-w/2,cy+r*.62+h*.8]].forEach(([x,y],i)=>{
   x=clamp(x,6,W-w-6);y=clamp(y,6,H-h-4);let c=i*40+(i===hd.side?-60:0);for(const o of cur.nodes){const b=o.v.box;if(b)c+=Math.max(0,Math.min(x+w,b[0]+b[2])-Math.max(x,b[0]))*Math.max(0,Math.min(y+h,b[1]+b[3])-Math.max(y,b[1]))}
   if(c<cost){cost=c;best=[x,y,i]}});
  hd.side=best[2];hd.style.transform=`translate(${best[0].toFixed(1)}px,${best[1].toFixed(1)}px)`;
 }
 const a=pull&&pull.on&&pull.at&&cur.N[pull.id];rub.toggleAttribute('hidden',!a);
 if(a){v3.set(a.d.x,.9,a.d.z).project(cam);rub.firstElementChild.setAttribute('d',`M${((v3.x+1)/2*W).toFixed(1)} ${((1-v3.y)/2*H).toFixed(1)}L${pull.at.x.toFixed(1)} ${pull.at.y.toFixed(1)}`)}
}
addEventListener('keydown',e=>{
 const k=e.key,z=(e.ctrlKey||e.metaKey)&&!e.altKey;if(!bd||e.target.closest('input:not([type=range]),select,textarea')||e.target.type==='range'&&!z)return;
 if(grab&&grab.on||pull&&pull.on){if(k==='Escape'){const g=grab;ctl.enabled=true;grab=pull=null;noTap=performance.now();if(g)putBack(g);else rebuild()}return} // one thing at a time
 if(z&&k.toLowerCase()==='z'){e.preventDefault();(e.shiftKey?redo:undo)();return}if(z&&k.toLowerCase()==='y'){e.preventDefault();redo();return}if(z||e.altKey)return;
 if(k==='Escape'){if(bd.link){bd.link=null;fresh=true;renderPanel()}else if(sel||bd.edge){bd.edge=null;select(null)}return}
 if((k==='Delete'||k==='Backspace')&&(sel||bd.edge)){e.preventDefault();if(sel)removePart(sel);else cut(...bd.edge);return}
 const way={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[k];
 if(way&&sel&&(e.target===document.body||e.target.closest('.nl,#hd,canvas'))){
  e.preventDefault();const f=ctl.target.clone().sub(cam.position);f.y=0;f.normalize();const x=-f.z*way[0]+f.x*way[1],z=f.x*way[0]+f.z*way[1],p=part(sel),big=Math.abs(x)>Math.abs(z);
  for(let s=1;s<=8;s++){const nx=p.x+(big?Math.sign(x)*s:0),nz=p.z+(big?0:Math.sign(z)*s),at=spotFor(bd.d,nx,nz,p.id);if(at&&at.x===nx&&at.z===nz){moveTo(sel,nx,nz);break}} // jumps over a part in the way
 }
});
$('bs').addEventListener('change',e=>goBuild(+e.target.value));
