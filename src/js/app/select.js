/* ---------- Selection, picking ---------- */
function placeSel(){const id=sel||(tracing()?ls.at:null),n=id&&cur.N[id];if(!n||!n.v){selRing.visible=false;return}selRing.visible=true;selRing.position.set(n.d.x,.005,n.d.z);selRing.scale.setScalar(n.v.rad+.7)}
const mobile=()=>innerWidth<900;
// Focus: the part you're learning about keeps its colour and the rest fades back. Anything in trouble never fades.
const trouble=n=>n.down||n.flag||n.util>.75||n.pF>.01;
function setFades(dt){
 const tr=tracing(),wire=bd&&bd.link,star=ls&&ls.kind==='change'&&(LESSONS[ls.i].star||[]).filter(id=>cur.N[id]),on=wire?[wire,...mates(wire).map(p=>p.id)]:bd?null:sel?[sel]:tr?ls.path:star&&star.length?star:null,far=wire?.7:sel?.78:tr?.7:.5,ease=RM?1:Math.min(1,dt*7),has=id=>on.includes(id);
 for(const n of cur.nodes){
  const f=!on||has(n.id)||!tr&&!wire&&trouble(n)?0:sel&&!wire&&cur.edges.some(e=>e.a===n&&e.b.id===sel||e.b===n&&e.a.id===sel)?.35:far;
  n.v.far=f>.4;n.v.fade+=(f-n.v.fade)*ease;n.v.mat.userData.f.value=n.v.fade;
 }
 for(const e of cur.edges){
  const f=!on||(tr?has(e.a.id)&&has(e.b.id):has(e.a.id)||has(e.b.id))?0:sel||tr?.8:.4,pick=bd&&bd.edge&&bd.edge[0]===e.a.id&&bd.edge[1]===e.b.id;
  e.off=f>.7;e.fade+=(f-e.fade)*ease;e.mat.opacity=(e.open?.9:.3)*(1-e.fade);if(bd)e.mat.color.set(pick?'#00a86b':PC.tube);if(e.kind==='cb')e.mat.color.set(e.open?'#e5484d':PC.tube);
 }
}
select=id=>{if(waits)showWaits(false);sel=id&&cur.N[id]?id:null;fresh=true;placeSel();renderPanel();$('panel').scrollTop=0;if(mobile()&&sel&&!ls&&!bd){$('panel').classList.add('open');peek()}};
let peeked=false,fresh=false; // fresh: redraw the labels on the next frame instead of waiting
// Moves closer and aims until the part sits in the strip above the sheet.
function peek(){
 const n=cur.N[sel],c=new THREE.Vector3(n.d.x,n.v.top/2,n.d.z),pos=(tw?tw.p1:cam.position).clone(),tgt=(tw?tw.q1:ctl.target).clone(),f=tgt.clone().sub(pos),sin=-f.y/f.length();
 if(!peeked)pos.addScaledVector(f,.3);f.y=0;f.normalize();const right=new THREE.Vector3(-f.z,0,f.x),q=new THREE.Vector3();
 fc.fov=cam.fov;fc.aspect=W/H;fc.near=.1;fc.far=600;fc.updateProjectionMatrix();
 for(let i=0;i<8;i++){
  fc.position.copy(pos);fc.lookAt(tgt);fc.updateMatrixWorld();fc.matrixWorldInverse.copy(fc.matrixWorld).invert();q.copy(c).project(fc);
  const u=2*pos.distanceTo(c)*Math.tan(cam.fov*Math.PI/360)/H,dx=q.x/2*W*u,dy=((1-q.y)/2*H-H*.29)*u/sin;
  for(const v of [pos,tgt])v.addScaledVector(right,dx).addScaledVector(f,-dy);
 }
 peeked=true;flyTo(pos,tgt,350);
}
function closeSheet(){$('panel').classList.remove('open');if(waits){showWaits(false);$('h-w').focus({preventScroll:true})}if(peeked){peeked=false;fit(350)}}
let lastTap={id:null,t:0};
function tapNode(id){if(bd){tapBuild(id);return}const now=performance.now();if(lastTap.id===id&&now-lastTap.t<400){lastTap={id:null,t:0};zoomIn(cur.N[id]);return}lastTap={id,t:now};select(id)}
const ray=new THREE.Raycaster(),mv=new THREE.Vector2();let pd=null;
R.domElement.addEventListener('pointerdown',e=>{pd={x:e.clientX,y:e.clientY,t:performance.now()}});
R.domElement.addEventListener('pointerup',e=>{
 if(!pd)return;const dx=e.clientX-pd.x,dy=e.clientY-pd.y,quick=performance.now()-pd.t<500;pd=null;
 if(dx*dx+dy*dy>64||!quick)return;
 const r=R.domElement.getBoundingClientRect();mv.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(mv,cam);
 const hit=ray.intersectObjects(pickables,false)[0];
 if(hit)tapNode(hit.object.userData.id);else if(bd)tapBuild(null,e);else{select(null);closeSheet()}
});
