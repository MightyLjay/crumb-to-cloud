/* ---------- Loop ---------- */
const v3=new THREE.Vector3();let acc=0,last=performance.now(),uiT=0;
function frame(now){
 requestAnimationFrame(frame);
 const dt=Math.min(.1,(now-last)/1000);last=now;
 if(G.play&&!tw&&!tracing()&&!(ls&&ls.w&&!ls.w.x)){acc+=dt*pace();let k=0;while(acc>=.1&&k<40){tick(cur,.1);acc-=.1;k++}}
 if(tw){tw.t+=dt*1000;const k=Math.min(1,tw.t/tw.ms),e=k<.5?2*k*k:1-((-2*k+2)**2)/2;cam.position.lerpVectors(tw.p0,tw.p1,e);ctl.target.lerpVectors(tw.q0,tw.q1,e);if(k>=1){const cb=tw.cb;tw=null;if(cb)cb()}}
 ctl.update();
 for(const n of cur.nodes){
  refreshNode(n);if(n.q)queueCubes(n);
  if(n.v.pop<1){n.v.pop=Math.min(1,n.v.pop+dt/.45);n.v.g.scale.setScalar(1-.8*(1-n.v.pop)**3);shadowDirty=true}
  const r=n.v.ring.material,hot=!n.down&&(n.util>1||n.pF>.01);
  n.v.ring.visible=n.down||hot||n.util>.75;r.color.set(n.down||hot?'#e5484d':'#f5a524')
 }
 setFades(dt);
 if(!tracing())stepPackets(dt);stepTrace(dt);
 if(shadowDirty){R.shadowMap.needsUpdate=true;shadowDirty=false}
 R.render(scene,cam);
 uiT+=dt;if(uiT>.25||fresh){fresh=false;updHud();if(ls)checkTasks(uiT);if(bd)watchBuild();uiT=0}
 placeLabels();placeHandle();
 const set=[];for(const z of cur.zl||[]){v3.set(port?z.x1-.5:z.x0+.7,0,port?z.z1-.6:z.z1-.5).project(cam);z.w=z.w||z.el.offsetWidth;const x=clamp((v3.x+1)/2*W,10,W-z.w-8),y=clamp((1-v3.y)/2*H,30,H-8),on=v3.z<=1&&H>=330&&!set.some(b=>Math.abs(b[1]-y)<20&&x<b[0]+b[2]+8&&b[0]<x+z.w+8);if(on)set.push([x,y,z.w]);
  z.el.style.visibility=on?'':'hidden';z.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateY(-100%)`}
}
