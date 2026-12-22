/* ---------- Boot ---------- */
function boot(d){
 d=d||{};lang=[d.lang,store('sal-lang')].find(x=>LANGS[x])||'js';$('lg').innerHTML=langList();listLessons();const ok=h=>Object.hasOwn(SC,h)||lessonOf(h)>=0||buildOf(h)>=0,id=[d.at,location.hash.slice(1),store('sal-at')].find(ok)||'lesson-1';
 if(d.daily){G.daily=true;$('daily').setAttribute('aria-pressed','true')}
 if(d.auto)setAuto(true);if(d.speed){G.speed=d.speed;$('spd').textContent=`Speed ${G.speed}×`}if(d.play!=null&&!RM)setPlay(!!d.play);
 if(lessonOf(id)>=0)goLesson(lessonOf(id),d.st||0,d.step||0);else if(buildOf(id)>=0)goBuild(buildOf(id),d.tr);else loadScenario(id,d.tr);
 if(d.inside&&cur.N[d.inside])zoomIn(cur.N[d.inside],true);
 requestAnimationFrame(frame);
}
const hot=window.host&&window.host.hot;
if(hot)hot.snapshot(()=>({lang,at:ls?'lesson-'+(ls.i+1):bd?'build'+(bd.i?'-'+bd.i:''):scId,st:ls?ls.st:0,step:ls?ls.step:0,tr:(stack[0]?stack[0].sim:cur).traffic,inside:stack[0]?stack[0].id:null,daily:G.daily,auto:G.auto,speed:G.speed,play:G.play}));
if(hot&&hot.ready)hot.ready(boot);else boot(hot&&hot.data);
