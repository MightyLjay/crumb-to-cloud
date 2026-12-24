/* ---------- Boot ---------- */
function boot(d){
 d=d||{};lang=[d.lang,store('sal-lang')].find(x=>x&&Object.prototype.hasOwnProperty.call(LANGS,x))||'js';$('lg').innerHTML=langList();listLessons();const p=[d.at,location.hash.slice(1),store('sal-at'),'lesson-1'].map(placeOf).find(Boolean),was=!d.at&&savedPlace();
 if(d.play!=null&&!RM)setPlay(!!d.play);
 if(p.sys)loadScenario(p.sys,d.tr);else if(p.i==null)goBuild(p.b,d.tr);else if(was&&was.i===p.i&&was.st===p.st)resume();else goLesson(p.i,d.st||p.st,d.step);
 if(d.daily)setDaily(true);if(d.auto)setAuto(true);if(d.speed)setSpeed(d.speed);
 const inside=cur.N[d.inside||p.at];if(p.sys&&inside)zoomIn(inside,true);
 requestAnimationFrame(frame);
}
const hot=window.host&&window.host.hot;
if(hot)hot.snapshot(()=>({lang,at:ls?'lesson-'+(ls.i+1):bd?'build'+(bd.i?'-'+bd.i:''):scId,st:ls?ls.st:0,step:ls?ls.step:0,tr:(stack[0]?stack[0].sim:cur).traffic,inside:stack[0]?stack[0].id:null,daily:G.daily,auto:G.auto,speed:G.speed,play:G.play}));
if(hot&&hot.ready)hot.ready(boot);else boot(hot&&hot.data);
