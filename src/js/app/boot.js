/* ---------- Boot ---------- */
function boot(){
 lang=[store('sal-lang')].find(x=>x&&Object.prototype.hasOwnProperty.call(LANGS,x))||'js';$('lg').innerHTML=langList();G.full=store('sal-more')==='1';const p=[location.hash.slice(1),store('sal-at'),'lesson-1'].map(placeOf).find(Boolean),was=savedPlace();
 if(p.sys)loadScenario(p.sys);else if(p.i==null)goBuild(p.b);else if(was&&was.i===p.i&&was.st===p.st)resume();else goLesson(p.i,p.st);
 const inside=cur.N[p.at];if(p.sys&&inside)zoomIn(inside,true);
 requestAnimationFrame(frame);
}
boot();
