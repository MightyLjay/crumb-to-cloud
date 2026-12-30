/* ---------- Card: one sentence and one button under the picture ---------- */
const ICONS={
 crowd:'<circle cx="7" cy="7" r="2.6"/><path d="M2.5 16c.3-3 2-4.6 4.5-4.6s4.2 1.6 4.5 4.6M12.8 4.7a2.6 2.6 0 1 1 0 4.7M14 11.7c2 .3 3.3 1.8 3.5 4.3"/>',
 plus:'<path d="M10 4v12M4 10h12"/>',minus:'<path d="M4 10h12"/>',bolt:'<path d="M11 2.5 5 11h4.5L8.5 17.5 15 8.5h-4.5z"/>',
 coin:'<circle cx="10" cy="10" r="8"/><circle cx="10" cy="10" r="4.6"/>',clock:'<circle cx="10" cy="10" r="7.2"/><path d="M10 6v4.3l2.8 1.7"/>',cut:'<path d="M10 3v14M6.5 6.5 3 10l3.5 3.5M13.5 6.5 17 10l-3.5 3.5"/>',
 swap:'<path d="M4 7h11l-3-3M16 13H5l3 3"/>',back:'<path d="M12.5 4 6.5 10l6 6"/>',close:'<path d="M5 5l10 10M15 5 5 15"/>'};
const icon=k=>`<svg class="ic" viewBox="0 0 20 20" aria-hidden="true">${ICONS[k]}</svg>`;
const backBtn=(at,w='Back')=>`<button class="btn rd" ${at} aria-label="${w}">${icon('back')}</button>`;
const line=(t,c='')=>`<h2 class="ln ${c}"><span>${md(t)}</span></h2>`,pic=(obj,k)=>`<img src="${shot(obj,k)}" alt="" width="88" height="88">`;
function storyCard(){
 const B=STORIES[ls.i],b=beat(),le=LESSONS[ls.i],end=lastBeat(),a=did(),open=waiting();
 const go=(at,t,ic)=>`<button class="btn go" ${at} data-f="next">${ic?icon(ic):''}${t}</button>`;
 const main=end?`<button class="btn" data-st="1" data-f="code">${le.parts?'Try it yourself':'See the code'}</button>${go('data-nv="1"',LESSONS[ls.i+1]?'Next lesson':'Build your own')}`
  :open&&b.pick?b.pick.map((p,i)=>`<button class="btn pk" data-pk="${i}" data-f="pk${i}" ${ls.did===i?'disabled':''}>${pic(LIB[p.pic].obj,LIB[p.pic].k)}${p.t}</button>`).join('')
  :open?go('data-ac',b.act.t,b.act.ic):go('data-nv="1"','Next');
 return `<div class="seg" role="img" aria-label="Step ${ls.step+1} of ${B.length}">${B.map((_,i)=>`<i class="${i<=ls.step?'on':''}"></i>`).join('')}</div>${line(lineOf(),end?'key':a&&open?'no':'')}
 <div class="nv">${ls.i||ls.step||ls.did!=null?backBtn('data-nv="-1" data-f="prev"'):''}<span></span>${main}</div>`;
}
// The part you tapped, in a few words.
function partCard(n){
 const inside=!ls&&n.inside&&!stack.length,no=ls||n.d.whole||asks(n),back=showing()?'Back to the story':'Back to the lesson';
 return `<div class="who">${pic(n.obj,n.k)}<div><h2>${n.name}</h2><p>${n.like?`Works like ${n.like[0]}.`:first(n.d.what||n.L.what||'')}</p></div></div>
 <div class="nv">${backBtn('data-act="ov" data-f="a-ov"',ls?back:'Back')}<span></span>${ls?ownStep(n):''}${ls?`<button class="btn go" data-act="ov" data-f="a-go">${ownStep(n)?'Done':back}</button>`:''}${inside?'<button class="btn" data-act="inside" data-f="a-inside">Look inside</button>':''}${no?'':`<button class="btn ${n.down?'go':'warn'}" data-act="${n.down?'revive':'fail'}" data-f="a-break">${n.down?'Repair it':'Break it'}</button>`}</div>`;
}
const first=t=>md(t.split('||')[0]).replace(/^(.{12,}?[.!?])\s.*$/s,'$1');
function exploreCard(){
 const d=cur.def,x=cur.exp!=null&&d.exps[cur.exp],id=stack.length?'in:'+Object.keys(IN).find(k=>IN[k]===d):scId,own=EXPS[id];
 return `<h2 class="ln"><span>${x?own&&own[cur.exp]||first(aboutExp(x)):SHORT[id]||first(d.sum)}</span></h2>
 <div class="tray" role="group" aria-label="Break something">${x?`<button class="chip" data-heal data-f="heal">Repair everything</button>`:''}${(d.exps||[]).map((x,i)=>`<button class="chip" data-ex="${i}" data-f="ex${i}" aria-pressed="${cur.exp===i}">${x.t}</button>`).join('')}</div>`;
}
// The wheel of a mouse moves a row of buttons that’s too long for the card.
$('panel').addEventListener('wheel',e=>{const t=!e.deltaX&&!e.ctrlKey&&e.target.closest('.tray');if(!t||t.scrollWidth<=t.clientWidth||t.scrollHeight>t.clientHeight+2)return;e.preventDefault();t.scrollLeft+=e.deltaY},{passive:false});
// Free build has no test: you send people in yourself, in two crowds. It says what happens then, and what could help.
const CROWDS=[1200,4800];
// The first step of an advice. The next one comes when that’s done.
const oneStep=t=>(/^.{12,}?[.!?](?=\s|$)/.exec(t)||[t])[0];
function freePlay(){
 const base=chal().traffic,w=troubles(cur)[0],big=cur.traffic>base*1.2,next=CROWDS.find(v=>v>cur.traffic*1.1),come=bd.sent!=null&&cur.t-bd.sent<1.5,fail=!come&&w&&cur.err>=.005,fix=w&&w.fix;if(!come)bd.sent=null;
 const text=come?'Here they come!':bd.hint&&fix?oneStep(fix):fail?w.t:big?next?'Everyone gets an answer. Can it take even more?':'Everyone gets an answer. That was the biggest crowd!':w?w.t:'';
 return {text:text&&esc(text),fail,ok:big&&!fail&&!come,btn:come?'wait':fail&&fix&&!bd.hint?'hint':fail&&!big?'':next&&!fail?big?'more':'crowd':'fewer'};
}
let told='',odd=0; // what the card of the free build says now, and how long that has been different from the model
const sig=f=>f.text.replace(/\d[\d,.]*/g,'#')+f.btn;
function watchFree(){
 if(!calm()||bd.i||sel||bd.edge||bd.link||bd.tray){odd=0;return}const f=freePlay();if(sig(f)===told){odd=0;return}
 if(++odd<2)return;odd=0;renderPanel();announce($('pbody').querySelector('h2').textContent);
}
function sendPeople(v){bd.hint=false;if(!G.play)setPlay(true);if(v>cur.traffic)bd.sent=cur.t;setTraffic(v);fresh=true;renderPanel()}
// Beside three other buttons on a phone, it only says “Add”.
const addBtn=c=>`<button class="btn ${c}" data-b="tray" data-f="tray" aria-label="Add a part">${icon('plus')}<span>Add<i> a part</i></span></button>`;
// In a challenge with a budget: what your shop costs, where you add parts.
const purse=()=>{const {v,b,over}=costNow();return b?`<span class="coins ${over?'bad':''}" role="img" aria-label="Your shop costs ${v} of ${b} coins a day">${icon('coin')}${v}/${b}<em> coins</em></span>`:''};
const undoBtn=()=>bd.past.length?`<button class="btn rd" data-b="undo" data-f="undo" aria-label="Undo"><svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 8h8a4 4 0 0 1 0 8H8M4 8l3.5-3.5M4 8l3.5 3.5"/></svg></button>`:'';
// Build: the goal, then the parts to choose from, or the part you tapped.
function buildCard(p,c){
 const T=bd.res,over=T&&T.end&&!T.old,won=over&&T.ok,on=testing(),bad=over&&!won?T.res.find(x=>x&&!x.ok):null,wrong=!on&&!won&&(bad?bad.trouble:troubles(cur)[0]),act=(b,t,cl='',f=b)=>`<button class="btn ${cl}" data-b="${b}" data-f="${f}">${t}</button>`;
 if(bd.link)return `${line(`Connect ${esc(cur.N[bd.link].name)} to…`)}<div class="nv">${backBtn('data-b="nolink" data-f="home"','Cancel')}<div class="tray cn can">${chips(mates(bd.link).filter(q=>!linked(bd.d,bd.link,q.id)&&!linked(bd.d,q.id,bd.link)),'join','+','Connect to')}</div></div>`;
 if(bd.edge)return `${line(`${esc(cur.N[bd.edge[0]].name)} to ${esc(cur.N[bd.edge[1]].name)}`)}<div class="nv">${backBtn('data-b="home" data-f="home"')}<span></span>${act('cut','Remove this connection','warn')}</div>`;
 if(p){
  const n=cur.N[p.id],all=mates(p.id),has=all.filter(q=>linked(bd.d,p.id,q.id)||linked(bd.d,q.id,p.id)),can=all.filter(q=>!has.includes(q)),K=KIT[p.t];
  return `<div class="who">${pic(n.obj,n.k)}<div><h2>${n.name}</h2><p>${!has.length?`Not connected yet, so it does nothing.`:`Works like ${n.like[0]}.`}</p></div>${K.many?`<div class="stepper" role="group" aria-label="How many"><button data-b="minus" data-f="minus" aria-label="One fewer" ${(p.n||1)<2?'disabled':''}>−</button><output id="st-n">${p.n||1}</output><button data-b="plus" data-f="plus" aria-label="One more" ${(p.n||1)>=K.many?'disabled':''}>+</button></div>`:''}</div>
  <div class="tray cn">${can.length?`<span>Connect to</span><div class="cn can">${chips(can,'join','+','Connect to')}</div>`:''}${has.length?`<span>Connected to</span>${chips(has,'cut','×','Disconnect')}`:can.length?'':`<span>Add ${nextTo(p.t)} first.</span>`}</div>
  <div class="nv">${backBtn('data-b="home" data-f="home"')}${purse()}<span></span>${fixed(p)?'':act('del','Delete','warn')}${p.t==='users'?'':act('break',n.down||n.hurt?'Repair it':'Break it',n.down||n.hurt?'go':'')}</div>`;
 }
 if(bd.tray)return `<h2 class="vh">Add a part</h2><div class="tray kit">${c.kit.map(t=>`<button data-add="${t}" data-f="add-${t}"><img src="${thumb(t)}" alt="" width="88" height="88"><b>${(KIT[t].more||{}).label||EASY[t].label}</b>${c.budget?`<i>${icon('coin')}${KIT[t].price}<span class="vh"> coins</span></i>`:''}</button>`).join('')}</div><div class="nv">${backBtn('data-b="tray" data-f="tray"')}${purse()}<span class="note">Tap a part to add it.</span></div>`;
 if(!c.stages){const f=freePlay(),go=f.ok&&f.btn==='more';told=sig(f);
  return `${line(f.text||GOALS[0],f.ok?'yes':f.fail&&!bd.hint?'no':'')}<div class="nv">${undoBtn()}<span></span>${addBtn(go?'':'go')}${{wait:'<span class="wait"></span>',hint:act('hint','Hint','','more'),crowd:act('crowd',`${icon('crowd')}Send a crowd`,'','more'),more:act('crowd',`${icon('crowd')}Send more`,'go','more'),fewer:act('fewer','Fewer people','','more')}[f.btn]||''}</div>`}
 const text=on?`${esc(T.list[Math.min(cur.test.at,T.list.length-1)].t)}…`:won?first(typeof c.win==='function'?c.win(bd.d):c.win):bd.hint&&wrong?esc(oneStep(wrong.fix||wrong.t)):bad?esc(bad.trouble?bad.trouble.t:bad.say):GOALS[bd.i];
 return `${line(text,won?'yes':bad&&!bd.hint?'no':'')}<div class="nv">${on?'':undoBtn()}<span></span>${on?'':addBtn(c.stages&&bd.d.parts.length>2||won?'':'go')}${wrong&&wrong.fix&&!bd.hint?act('hint','Hint'):''}${won?act('next',CHALLENGES[bd.i]?'Next':'Free build','go'):c.stages?act('test',on?'Stop the test':'Test it',bd.d.parts.length>2||on?'go':''):''}</div>`;
}

/* Ten faces: how many of ten visitors get an answer. Or a clock, where the wait is what matters. In “The few who wait” it shows the one in a hundred who waits longest. */
const FACE='<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M7 7.3v1.2M13 7.3v1.2"/><path class="up" d="M6.3 11.8q3.7 4 7.4 0"/><path class="dn" d="M6.3 14q3.7-4 7.4 0"/></svg>';
$('meter').innerHTML=`<div id="faces">${FACE.repeat(10)}</div><div id="clock">${icon('clock')}<small></small><i><b></b></i><output></output></div>`;
// How long it takes to place an order: the server, the database, and the email, unless that waits in a queue.
const buyTime=({cdn,lb,app,db,q,mail})=>{const own=n=>n?n.E-n.DE:0;return own(cdn)+own(lb)+own(app)+db.E+(q?own(q):mail?mail.E:0)};
// The same for a shop you built: the parts an order comes past. null: it doesn’t get as far as a database.
const orderWay=s=>{const next=(n,...ts)=>{const l=ts.flatMap(t=>n.outs.map(e=>e.b).filter(b=>b.d.t===t));return l.find(b=>!b.down)||l[0]},o={};let n=s.nodes.find(n=>n.d.t==='users');while(n&&!o.app){n=next(n,'cdn','lb','app');if(n)o[n.d.t]=n}if(!n||!(o.db=next(n,'db')))return null;o.q=next(n,'queue');o.mail=next(n,'notify');return o};
function updMeter(){
 const m=$('meter'),s=cur,few=calm()&&!!s.def.waits&&!ls&&!bd,w=few&&waitsOf(s),off=!calm()||tracing()||walking()||showing()&&!!beat().only;m.hidden=off;if(off)return;m.style.setProperty('--at',$('menu').offsetLeft+$('menu').offsetWidth+8+'px');m.classList.toggle('soon',few&&!w); // keeps its place until there is something to show
 const shop=showing()&&beat().clock?s.N:bd&&chal().clock?orderWay(s):null,buys=!!shop,lat=(few||ls&&LESSONS[ls.i].stat==='lat'||buys||plain()&&ls.kind==='change'&&!!job().clock)&&s.err<.02,ms=few?w?w.p99:0:buys?buyTime(shop):s.avg,good=s.err<.005?10:s.err>.995?0:clamp(Math.round((1-s.err)*10),1,9),say=lat?few?`One in 100 people waits ${fms(ms)} or longer`:buys?`Buying a mug takes ${fms(ms)}`:`People wait ${fms(ms)}`:`${good} of 10 people get an answer`;
 $('faces').hidden=lat;$('clock').hidden=!lat;if(m.getAttribute('aria-label')!==say)m.setAttribute('aria-label',say);
 if(lat){const b=m.querySelector('b');const t=m.querySelector('small');t.hidden=!few&&!buys;t.textContent=buys?'Buying':'1 in 100 waits';b.style.width=clamp(ms/(few?20:6),5,100)+'%';b.className=ms>(few?1000:450)?'hot':ms>(few?300:130)?'warm':'';m.querySelector('output').textContent=(ms/1000).toFixed(2)+' s'}
 else [...$('faces').children].forEach((f,i)=>f.classList.toggle('no',i>=good));
}
// What lies over the picture at the top: the buttons and the faces, or else the box with numbers. Names and parts stay clear of it.
const boxOf=e=>[e.offsetLeft,e.offsetTop,e.offsetWidth,e.offsetHeight],covers=low=>calm()?[...$('top').children,$('meter'),...(low?[$('strip')]:[])].filter(e=>e.offsetWidth>1&&e.id!=='h1').map(boxOf):[boxOf($('hud'))]; // low: also the line of code at the bottom
// Explore and Build have a second view with everything in it. It stays the way you left it.
function setFull(on){G.full=on;store('sal-more',on?'1':'0');if(bd)bd.tray=bd.hint=false;waits=false;setMode();
 if(plain()&&ls.kind==='change'&&(ls.q==null||ls.q!==ls.done.size-(ls.ok?1:0)))startTask(Math.min(ls.done.size,LESSONS[ls.i].tasks.length-1));
 renderPanel();resize();if(tracing())playStep();fit(0);$('panel').scrollTop=0}
$('more').onclick=()=>{setFull(!G.full);if(byKey)$('more').focus()};
$('pbody').addEventListener('click',e=>{const b=e.target.closest('[data-heal]');if(b){quiet();resetScene()}});
