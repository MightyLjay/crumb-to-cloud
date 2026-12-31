/* ---------- Loop ---------- */
const v3=new THREE.Vector3();let acc=0,last=performance.now(),uiT=0;
function frame(now){
 requestAnimationFrame(frame);
 const dt=clamp((now-last)/1000,0,.1);last=now;
 if(G.play&&!tw&&!tracing()&&!walking()&&!(ls&&ls.w&&!ls.w.x)){acc+=dt*pace();let k=0;while(acc>=.1&&k<40){tick(cur,.1);acc-=.1;k++}if(bd)endTest()}
 if(tw){tw.t+=dt*1000;const k=Math.min(1,tw.t/tw.ms),e=k<.5?2*k*k:1-((-2*k+2)**2)/2;cam.position.lerpVectors(tw.p0,tw.p1,e);ctl.target.lerpVectors(tw.q0,tw.q1,e);if(k>=1){const cb=tw.cb;tw=null;if(cb)cb()}}
 ctl.update();
 for(const n of cur.nodes){
  refreshNode(n);if(n.q)queueCubes(n);
  if(n.v.pop<1){n.v.pop=Math.min(1,n.v.pop+dt/.45);n.v.g.scale.setScalar(1-.8*(1-n.v.pop)**3);shadowDirty=true}
  stepHop(n.v,dt);shake(n,now);stepCrowd(n.v,dt);
  const r=n.v.ring.material,hot=!n.down&&(n.util>1||n.pF>.01);
  n.v.ring.visible=n.down||hot||n.util>.75;r.color.set(n.down||hot?'#e5484d':'#f5a524')
 }
 setFades(dt);
 if(!tracing()&&!walking())stepPackets(dt);stepTrace(dt);
 if(shadowDirty){R.shadowMap.needsUpdate=true;shadowDirty=false}
 R.render(scene,cam);
 uiT+=dt;if(uiT>.25||fresh){fresh=false;gather();updHud();if(ls)checkTasks(uiT);if(bd)watchBuild();uiT=0}
 placeLabels();placeHandle();
 placeZones();
}
