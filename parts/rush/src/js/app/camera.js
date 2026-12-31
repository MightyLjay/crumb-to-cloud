/* ---------- Camera ---------- */
let tw=null,moved=false;ctl.addEventListener('start',()=>{moved=true});
const fc=new THREE.PerspectiveCamera(),fv=new THREE.Vector3();
// In a tall stage the flow runs from top to bottom. The builder does that on every small screen: its labels need the sides.
// A picture that gets a little lower, because Controls opens under it, doesn’t turn the model either: it takes more than that to turn back.
// Some parts of a lesson hide the traffic bar. The model must not turn because of that, so a lesson always counts it as there.
const tall=(w,h)=>w/(ls?calm()?innerHeight*.79:Math.max(1,$('left').clientHeight-57):h)<(calm()&&(innerWidth<600||innerWidth<innerHeight*.8)?1.05:.85)+(port&&!ls?.12:0)||!!bd&&innerWidth<600;
// Three-quarter view; moves and scales until every object fits the free part of the stage.
function fitView(){
 statBox();
 port=tall(W,H);const el=port?.84:calm()?.62:.7,az=port?HP-.2:calm()?-.3:-.4,easy=calm(),[hx,hy,hw,hh]=covers()[0],hb=hy+hh,hr=hx+hw;
 const dir=new THREE.Vector3(Math.cos(el)*Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az)),right=new THREE.Vector3(Math.cos(az),0,-Math.sin(az)),fwd=new THREE.Vector3(-Math.sin(az),0,-Math.cos(az));
 // At least 70 px of height, or three quarters of a very low stage: with nothing left, the camera would never stop moving away.
 const px=port||(ls||bd)&&W<500?26:44,solve=(top,left)=>{
  const L=left||px,Rr=W-px,B=H-(easy?12+roomUnder():tracing()&&H>170?78:port||(ls||bd)&&H<320?14:26),T=Math.min(top,B-Math.min(70,H*.75)),tgt=new THREE.Vector3(),c=cur.nodes;let dist=45,hit=false,fits=false;
  tgt.set(c.reduce((a,n)=>a+n.d.x,0)/c.length,0,c.reduce((a,n)=>a+n.d.z,0)/c.length);
  fc.fov=cam.fov;fc.aspect=W/H;fc.near=.1;fc.far=600;fc.updateProjectionMatrix();
  for(let i=0;i<40;i++){ // smaller steps at the end, or it swings past a low strip again and again
   const ease=i<14?1:.5;fc.position.copy(tgt).addScaledVector(dir,dist);fc.lookAt(tgt);fc.updateMatrixWorld();fc.matrixWorldInverse.copy(fc.matrixWorld).invert();
   let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;hit=false;
   for(const n of c)for(const [dx,y,dz] of [[-1.7,0,1.7],[1.7,0,1.7],[-1.7,0,-1.7],[1.7,0,-1.7],[-.9,n.v?n.v.top+.3:3,0],[.9,n.v?n.v.top+.3:3,0],...(n.v&&n.v.crowd&&n.v.crowd.children.length?[[-4.2,0,4.4],[-4.2,0,-5.6],[-6.6,1.6,0]].slice(n.v.crowd.children.length>3?0:3).concat([[-4,1.4,2.6],[-4,1.4,-2.6],[-.3,0,4.4],[-.3,0,-4.4]]):[])]){fv.set(n.d.x+dx,y,n.d.z+dz).project(fc);const X=(fv.x+1)/2*W,Y=(1-fv.y)/2*H;x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y);if(X<hr+(H<330?(n.v&&n.v.w||90)/2+8:75)&&Y<hb+(H<330?34:48))hit=true}
   const g=cur.def.yard;if(g)for(const [x,z] of [[g.x0,g.z0],[g.x1,g.z0],[g.x0,g.z1],[g.x1,g.z1]]){fv.set(x,0,z).project(fc);const X=(fv.x+1)/2*W,Y=(1-fv.y)/2*H;x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y)}
   fits=x0>L-8&&x1<Rr+8&&y0>T-8&&y1<B+8;const k=Math.max((x1-x0)/(Rr-L),(y1-y0)/(B-T)),u=2*dist*Math.tan(cam.fov*Math.PI/360)/H;
   tgt.addScaledVector(right,((x0+x1)/2-(L+Rr)/2)*u*ease).addScaledVector(fwd,-((y0+y1)/2-(T+B)/2)*u*ease/Math.sin(el));dist=Math.max(easy?13:0,dist*(1+(k-1)*.8*ease));
  }
  return {pos:tgt.clone().addScaledVector(dir,dist),tgt,hit,dist,fits}; // fits: 40 steps were enough to get everything into the picture
 };
 if(easy){
  updMeter();
  // On a phone the faces hang lower. If a part ends up behind them, everything moves down. On its side there’s no height to spare: the biggest of several places wins. Outside the lessons that starts where the names find their own spots (`tight` in placeLabels), or one could be pushed out at the top.
  const low=H<(ls?360:330),over=(port||low)&&covers(),v=solve(low?36:port?64:88);if(!over)return v;
  const behind=v=>{fc.position.copy(v.pos);fc.lookAt(v.tgt);fc.updateMatrixWorld();fc.matrixWorldInverse.copy(fc.matrixWorld).invert();return cur.nodes.some(n=>{const p=[];for(const y of [0,n.v?n.v.top:2.5])for(const d of [-1.2,1.2]){fv.set(n.d.x,y,n.d.z+d).project(fc);p.push([(fv.x+1)/2*W,(1-fv.y)/2*H])}
   const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),m=(x0+x1)/2,r=low&&ls&&n.v?(n.v.w||90)/2:0; // r: its name needs room as well
   return over.some(([x,y,w,h])=>x1>x&&x0<x+w&&Math.max(...ys)>y&&y0<y+h||r&&m+r>x&&m-r<x+w&&y0-32<y+h)})};
  if(!behind(v))return v;
  const under=Math.max(...over.map(([,y,,h])=>y+h)),end=Math.max(...over.filter(([x])=>x<W/2).map(([x,,w])=>x+w))+30;let best=solve(under+(low?20:8));if(!best.fits)best=v;
  if(low&&!port)for(const top of [36,46,56])for(const left of [0,end*.3,end*.55,end*.8,end]){const u=solve(top,left);if(u.fits&&u.dist<(best===v?v.dist*2:best.dist)&&!behind(u))best=u}
  return best;
 }
 let v=solve(port?hb+22:ls||bd?40:54);if(!port&&v.hit){v=solve(hb+(ls||bd?34:40));if(H<330&&W-hr>300){const beside=solve(30,hr+40);if(beside.dist<v.dist)v=beside}
  else if(H<330)for(const top of [30,40,50,60])for(const left of [0,hr*.4,hr*.6,hr*.8,hr,hr*1.2]){const u=solve(top,left);if(u.fits&&!u.hit&&u.dist<v.dist)v=u}} // below the stats box, or in a low picture next to it, or a little to the right of it
 return v;
}
function flyTo(pos,tgt,ms,cb){if(RM||!ms){cam.position.copy(pos);ctl.target.copy(tgt);ctl.update();tw=null;if(cb)cb();return}tw={t:0,ms,p0:cam.position.clone(),p1:pos.clone(),q0:ctl.target.clone(),q1:tgt.clone(),cb}}
function fit(ms){const v=fitView();flyTo(v.pos,v.tgt,ms)}
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||(w===W&&h===H))return;const was=port;W=w;H=h;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(cur&&cur.nodes[0].v&&(tall(w,h)!==was||!moved))fit(0)}
const ro=new ResizeObserver(resize);ro.observe(stage);
