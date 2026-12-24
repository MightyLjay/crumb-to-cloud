/* ---------- Scenes, zoom ---------- */
function loadScenario(id,tr){
 if(cur)hush();if(ls)rest={ls,sim:cur};leaveBuild();if(!SC[id])id='web';scId=id;$('sc').value=id;stack=[];sel=null;ls=bd=null;fly=null;quiet();setMode();
 cur=buildSim(SC[id],SC[id].traffic);if(tr)cur.traffic=tr;
 buildScene(cur);resize();fit(0);afterSwap();
 store('sal-sc',id);store('sal-at',id);
 if(location.hash.slice(1).split('/')[0]!==id)location.hash=id;settle();
}
function afterSwap(){waits=false;$('h-w').setAttribute('aria-expanded',false);renderChips();renderCrumbs();syncSlider();renderPanel();$('panel').scrollTop=0;acc=0}
function zoomIn(n,instant){
 if(!n||!n.inside||!IN[n.inside]||stack.length)return;const key=byKey;if(!cur.t)for(let i=0;i<5;i++)tick(cur,.1); // opened by its address: let the traffic reach it first
 const go=()=>{
  const base=Math.max(50,(n.down?0:n.in)/((n.sh==='blade')?Math.max(1,n.n):1))||100;
  stack.push({sim:cur,id:n.id});cur=buildSim(IN[n.inside],base);cur.parent=n.name;sel=null;
  const id=`${scId}/${n.id}`;if(location.hash.slice(1)!==id){location.hash=id;history.replaceState({tap:true},'')} // from here, Back leads out again
  buildScene(cur);const v=fitView();cam.position.copy(v.tgt.clone().lerp(v.pos,.3));ctl.target.copy(v.tgt);flyTo(v.pos,v.tgt,instant?0:650);afterSwap();
  log(`Inside ${n.name}. The rest of the system is paused while you’re here.`);if(key)$('crumbs').querySelector('button').focus({preventScroll:true});
 };
 if(instant||RM||key){go();return} // with the keyboard there's no flight first, because the focus would have nowhere to be
 const dir=cam.position.clone().sub(ctl.target).normalize();const p=new THREE.Vector3(n.d.x,0,n.d.z);flyTo(p.clone().add(dir.multiplyScalar(7)),p,450,go);
}
function zoomOut(){
 const top=stack.pop();if(!top)return;cur=top.sim;sel=top.id;buildScene(cur);
 const n=cur.N[top.id],v=fitView(),p=new THREE.Vector3(n.d.x,0,n.d.z);const dir=v.pos.clone().sub(v.tgt).normalize();
 cam.position.copy(p.clone().add(dir.multiplyScalar(7)));ctl.target.copy(p);flyTo(v.pos,v.tgt,650);afterSwap();if(byKey)n.v.el.focus({preventScroll:true});
}
