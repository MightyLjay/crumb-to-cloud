/* ---------- Menu: every place you can go, with a picture ---------- */
const nav=$('nav');
// A picture of an object, with its own colours.
const shot=(obj,k)=>shoot(obj,k||KINDS[obj]||'compute');
const KINDS={toll:'edge',vending:'edge',gate:'edge',booth:'edge',pin:'edge',fridge:'data',shelf:'data',cabinet:'data',keys:'data',lens:'data',safe:'data',warehouse:'data',conveyor:'async',office:'ext',people:'client'};
function openMenu(){renderMenu();nav.showModal();$('menu').setAttribute('aria-expanded',true);const on=nav.querySelector('.tile.on');if(on){on.scrollIntoView({block:'nearest'});on.focus({preventScroll:true})}}
const closeMenu=()=>{if(nav.open){nav.close();$('nb').textContent=''}};
nav.addEventListener('close',()=>{$('nb').textContent='';$('menu').setAttribute('aria-expanded',false)});
// at: which tile you were at last in each part, so the menu brings you back there.
const lastAt=()=>{const l=+store('sal-ls'),c=store('sal-sc');return {ls:ls?ls.i:rest?rest.ls.i:LESSONS[l]?l:0,bs:bd?bd.i:mine.at,sc:Object.keys(PLACES).includes(c)?c:'web'}};
function renderMenu(){
 const at=lastAt(),here=ls?'ls':bd?'bs':'sc';
 const tile=(k,id,t,obj,done)=>`<button type="button" class="tile${here===k&&at[k]===id?' on':''}${at[k]===id?' last':''}" data-${k}="${id}" ${here===k&&at[k]===id?'aria-current="true"':''}><img data-pic="${obj}" alt="" width="88" height="88"><b>${t}</b>${done?`<i>${okI.replace('aria-hidden="true"','role="img" aria-label="Done"')}</i>`:''}</button>`;
 readDone();
 $('nb').innerHTML=`${ls?`<section class="nowl"><h3>This lesson: ${LESSONS[ls.i].t}</h3><div class="stg">${partTabs()}</div></section>`:''}
 <section data-sec="learn"><h3>Lessons</h3><div class="tiles">${LESSONS.map((l,i)=>tile('ls',i,`${i+1}. ${l.t}`,TILES.lessons[i],doneLessons.has(i))).join('')}</div></section>
 <section data-sec="build"><h3>Build your own</h3><div class="tiles">${[FREE,...CHALLENGES].map((c,i)=>tile('bs',i,c.t,TILES.builds[i],i&&mine.ok.has(i))).join('')}</div></section>
 <section data-sec="explore"><h3>Look inside big systems</h3><div class="tiles">${Object.keys(PLACES).map(id=>tile('sc',id,...PLACES[id])).join('')}</div></section>`;
 // The pictures are drawn one after another, so the menu opens at once.
 const todo=[...nav.querySelectorAll('[data-pic]')],next=()=>{const end=performance.now()+12;while(todo.length&&performance.now()<end){const e=todo.shift();e.src=shot(e.dataset.pic)}if(todo.length&&nav.open)requestAnimationFrame(next)};requestAnimationFrame(next);
}
$('menu').onclick=openMenu;$('nx').onclick=closeMenu;
nav.addEventListener('click',e=>{
 if(e.target===nav){closeMenu();return} // beside the menu
 const b=e.target.closest('#nb button');if(!b)return;const d=b.dataset;closeMenu();
 if(d.st!=null)goLesson(ls.i,+d.st);
 else if(d.ls!=null){const i=+d.ls;if(ls&&ls.i===i)return;const was=!ls&&(rest?rest.ls.i===i:(savedPlace()||{}).i===i);if(was)resume();else goLesson(i)}
 else if(d.bs!=null){if(!bd||bd.i!==+d.bs)goBuild(+d.bs)}
 else if(d.sc!=null&&(ls||bd||scId!==d.sc||stack.length))loadScenario(d.sc);
});
$('calmer').onclick=()=>$('play').click();
// The name of the place you are in, on the menu button.
// The language button takes the room between these two (parts.css).
const sides=new ResizeObserver(()=>{for(const [k,id] of [['--ml','menu'],['--mr','more']])$('top').style.setProperty(k,$(id).offsetWidth+'px')});sides.observe($('menu'));sides.observe($('more'));
function nameHere(){const t=ls?`Lesson ${ls.i+1}`:bd?bd.i?`Challenge ${bd.i}`:'Build':stack.length?cur.parent:PLACES[scId][0];$('here').textContent=t;if(ls&&!showing()){const e=document.createElement('span');e.className='pt';e.textContent=`: ${stepsOf(LESSONS[ls.i])[ls.st][1]}`;$('here').append(e)}$('more').hidden=showing();$('more').innerHTML=G.full?'<span>Simple<span class="wd"> view</span></span>':'Details';$('more').setAttribute('aria-pressed',!!G.full)}
