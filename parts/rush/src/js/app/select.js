/* ---------- Selection, picking ---------- */
function placeSel(){const id=sel||(tracing()||showing()||plain()?ls.at:null),n=id&&cur.N[id];if(!n||!n.v){selRing.visible=false;return}selRing.visible=true;selRing.position.set(n.d.x,.005,n.d.z);selRing.scale.setScalar(n.v.rad+.7)}
const mobile=()=>innerWidth<900;
// Focus: the part you're learning about keeps its colour and the rest fades back. Anything in trouble never fades.
const trouble=n=>n.down||n.flag||n.util>.75||n.pF>.01;
function setFades(dt){
 const tr=tracing(),wire=bd&&bd.link,star=ls&&ls.kind==='recap'&&plain()?ls.at?[ls.at]:[]:ls&&ls.kind==='change'&&G.full&&(LESSONS[ls.i].star||[]).filter(id=>cur.N[id]),on=wire?[wire,...mates(wire).map(p=>p.id)]:bd?null:sel?[sel]:tr?ls.path:star&&star.length?star:null,far=wire?.7:sel?.78:tr?.7:.5,ease=RM?1:Math.min(1,dt*7),has=id=>on.includes(id);
 for(const n of cur.nodes){
  const f=!on||has(n.id)||!tr&&!wire&&trouble(n)?0:sel&&!wire&&cur.edges.some(e=>e.a===n&&e.b.id===sel||e.b===n&&e.a.id===sel)?.35:far;
  n.v.far=f>.4;n.v.fade+=(f-n.v.fade)*ease;n.v.mat.userData.f.value=n.v.fade;
 }
 for(const e of cur.edges){
  const f=!on||(tr?has(e.a.id)&&has(e.b.id):has(e.a.id)||has(e.b.id))?0:sel||tr?.8:.4,pick=bd&&bd.edge&&bd.edge[0]===e.a.id&&bd.edge[1]===e.b.id;
  e.off=f>.7;e.fade+=(f-e.fade)*ease;e.mat.opacity=(e.open?.9:.3)*(1-e.fade);if(bd)e.mat.color.set(pick?'#00a86b':PC.tube);if(e.kind==='cb')e.mat.color.set(e.open?'#e5484d':PC.tube);
 }
}
select=id=>{if(waits)showWaits(false);sel=id&&cur.N[id]?id:null;fresh=true;placeSel();renderPanel();$('panel').scrollTop=0;if(mobile()&&sel&&!calm()&&!ls&&!bd){sheet(true);peek()}};
const sheet=on=>{$('panel').classList.toggle('open',on);document.body.classList.toggle('sheet',on);$('guide').setAttribute('aria-expanded',on)};
let peeked=false,fresh=false; // fresh: redraw the labels on the next frame instead of waiting
// Moves closer and aims until the part sits in the strip above the sheet, or beside it when the phone lies on its side.
function peek(){
 const side=innerWidth>innerHeight&&innerWidth>500,n=cur.N[sel],c=new THREE.Vector3(n.d.x,n.v.top/2,n.d.z),pos=(tw?tw.p1:cam.position).clone(),tgt=(tw?tw.q1:ctl.target).clone(),f=tgt.clone().sub(pos),sin=-f.y/f.length(),look=f.clone().normalize();
 if(!peeked)pos.addScaledVector(f,.3);f.y=0;f.normalize();const right=new THREE.Vector3(-f.z,0,f.x),q=new THREE.Vector3();
 fc.fov=cam.fov;fc.aspect=W/H;fc.near=.1;fc.far=600;fc.updateProjectionMatrix();
 for(let i=0;i<8;i++){
  fc.position.copy(pos);fc.lookAt(tgt);fc.updateMatrixWorld();fc.matrixWorldInverse.copy(fc.matrixWorld).invert();q.copy(c).project(fc);
  const u=2*c.clone().sub(pos).dot(look)*Math.tan(cam.fov*Math.PI/360)/H,dx=(q.x+(side?.46:0))/2*W*u,dy=((1-q.y)/2*H-H*(side?.58:.29))*u/sin;
  for(const v of [pos,tgt])v.addScaledVector(right,dx).addScaledVector(f,-dy);
 }
 peeked=true;flyTo(pos,tgt,350);
}
function closeSheet(){
 const had=$('panel').contains(document.activeElement);sheet(false);if(waits){showWaits(false);$('h-w').focus({preventScroll:true})}else if(had&&mobile()&&!ls&&!bd)$('guide').focus({preventScroll:true});
 if(peeked){peeked=false;fit(350)}}
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(waits||!ls&&!bd&&$('panel').classList.contains('open'))closeSheet();else if(sel&&!bd){const n=cur.N[sel];select(null);n.v.el.focus({preventScroll:true})}});
let lastTap={id:null,t:0};
function tapNode(id){if(bd){tapBuild(id);return}if(showing()&&tapStory(id))return;if(plain()&&ls.kind==='change'&&!sel&&!ls.hit&&job().act&&job().act[2]===id){doJob();return}const now=performance.now();if(lastTap.id===id&&now-lastTap.t<400){lastTap={id:null,t:0};zoomIn(cur.N[id]);return}lastTap={id,t:now};select(id)}
const ray=new THREE.Raycaster(),mv=new THREE.Vector2();let pd=null;
const aimAt=e=>{const r=R.domElement.getBoundingClientRect(),x=clamp(e.clientX,r.left,r.right),y=clamp(e.clientY,r.top,r.bottom);mv.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);ray.setFromCamera(mv,cam);return {x:x-r.left,y:y-r.top}};
// Phones move a tap to the button closest to it, and send a click after it, when the labels may have moved. So a label asks which part was under the finger as it came down.
let cameDown={on:null,id:null};addEventListener('pointerdown',e=>{const on=e.target.closest&&e.target.closest('.nl');cameDown={on,id:on&&partAt(e)}},true);
const tapLabel=(e,n)=>{if(!e.detail)tapNode(n.id);else if(cameDown.on===n.v.el&&cameDown.id)tapNode(cameDown.id)};
// The part under a finger. What you see there wins: a label, or else an object. If there's nothing, it's the closest label within reach (44 px high), so small labels are easy to hit.
function partAt(e){
 const el=document.elementFromPoint(e.clientX,e.clientY),l=el&&el.closest&&el.closest('.nl'),own=l&&cur.nodes.find(n=>n.v.el===l);if(own)return own.id;
 const at=aimAt(e),hit=ray.intersectObjects(pickables,false)[0];if(hit)return hit.object.userData.id;
 let best=null,far=1e9;
 for(const n of cur.nodes){const v=n.v;if(!v.box||v.hid)continue;const [x,y,w,h]=v.box,dx=Math.abs(at.x-x-w/2),dy=Math.abs(at.y-y-h/2);if(dx>Math.max(44,w)/2||dy>22)continue;const d=Math.hypot(Math.max(0,dx-w/2),Math.max(0,dy-h/2));if(d<far){far=d;best=n.id}}
 return best;
}
// The camera only hears fingers on the canvas. So a finger that drags from a name, or two fingers of which one is on a name or holds a part, are passed on to it from here.
const fingers=new Map();let two=false;
const passOn=(id,f)=>{f.on=true;ctl.enabled=true;R.domElement.setPointerCapture(id);R.domElement.dispatchEvent(new PointerEvent('pointerdown',{pointerId:id,pointerType:f.kind,clientX:f.x,clientY:f.y,button:0,buttons:1}));pd=null};
stage.addEventListener('pointerdown',e=>{
 if(e.button||e.target.closest('#hd,#hud,#log'))return;fingers.set(e.pointerId,{kind:e.pointerType,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,on:e.target===R.domElement});
 if(fingers.size<2)return;two=true;const held=dropPart();for(const [id,f] of fingers)if(!f.on||id===held)passOn(id,f);
},true);
addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f)return;f.x=e.clientX;f.y=e.clientY;if(!f.on&&!holding()&&Math.hypot(f.x-f.sx,f.y-f.sy)>8)passOn(e.pointerId,f)});
for(const t of ['pointerup','pointercancel'])addEventListener(t,e=>{fingers.delete(e.pointerId);if(!fingers.size)two=false});
// Two fast taps on the model are two taps. Safari on a phone sometimes zooms the page instead, whatever touch-action says, unless the page takes the touch itself. A tap beside a line you type still closes the keyboard.
let lifted=0;stage.addEventListener('touchend',e=>{lifted=e.timeStamp},{passive:true});
stage.addEventListener('touchstart',e=>{const on=e.target===R.domElement;if(!e.cancelable||!on&&!(e.target.closest('.nl')&&e.timeStamp-lifted<350))return;e.preventDefault();const f=document.activeElement;if(on&&f&&f.matches('input,textarea'))f.blur()},{passive:false});
R.domElement.addEventListener('pointerdown',e=>{pd={x:e.clientX,y:e.clientY,t:performance.now()}});
R.domElement.addEventListener('pointerup',e=>{
 if(!pd)return;const dx=e.clientX-pd.x,dy=e.clientY-pd.y,quick=performance.now()-pd.t<500;pd=null;
 if(dx*dx+dy*dy>64||!quick||two)return;
 const id=partAt(e);
 if(id)tapNode(id);else if(bd)tapBuild(null,e);else{select(null);closeSheet()}
});
