/* ---------- Packets ---------- */
// A part gives a little hop when a letter arrives, and the visitors when they send one.
const hop=n=>{if(!RM&&!n.down&&!(n.v.hop>0))n.v.hop=1};
function stepHop(v,dt){if(!(v.hop>0))return;v.hop=Math.max(0,v.hop-dt/.36);const s=v.hop?Math.sin(v.hop*Math.PI*2)*v.hop*.09:0;v.body.g.scale.set(1-s*.5,1+s,1-s*.5)}
// In the simple view an overloaded part shakes.
const shake=(n,now)=>{n.v.body.g.rotation.z=calm()&&!RM&&G.play&&!n.down&&!asks(n)&&!walking()&&n.util>1?Math.sin(now/34)*.022:0};
function spawn(e){
 const i=free.pop();if(i===undefined)return;
 const c=e.kind==='a'||e.kind==='w'?1:e.kind==='r'?2:0;const b=e.b;const err=(b.down&&!b.bypass&&!b.q)||Math.random()<b.pF||!!e.no&&!b.down&&Math.random()<e.no;
 P[i]={on:true,e,t:0,dur:1.1+e.curve.v0.distanceTo(e.curve.v2)*.035,err,burst:-1};IM.setColorAt(i,PKC[err?3:c]);IM.instanceColor.needsUpdate=true;if(e.a.k==='client')hop(e.a);
}
// More traffic gives more letters, though not in step: one letter stands for many requests.
function stepPackets(dt){
 const vs=G.play?Math.sqrt(pace()):0,dv=dt*vs,many=clamp((cur.rate/cur.base)**.4,.3,2.5);
 if(vs)for(const e of cur.edges){const flow=e.flow+(e.more||0);if(flow<=0||e.off)continue;e.acc+=dv*many*(.35+1.5*Math.sqrt(flow/cur.maxF));let k=0;while(e.acc>=1&&k<4){e.acc-=1;k++;spawn(e)}if(e.acc>3)e.acc=0}
 dum.quaternion.copy(cam.quaternion);
 for(let i=0;i<MAXP;i++){const p=P[i];if(!p.on)continue;
  if(p.burst>=0){p.burst+=dv;const k=p.burst/.35;if(k>=1){p.on=false;free.push(i);IM.setMatrixAt(i,Z);continue}dum.position.copy(p.e.curve.v2);dum.scale.setScalar(1+k*1.4)}
  else{p.t+=dv/p.dur;if(p.t>=1){if(p.err){p.burst=0;dum.position.copy(p.e.curve.v2);dum.scale.setScalar(1)}else{hop(p.e.b);p.on=false;free.push(i);IM.setMatrixAt(i,Z);continue}}else{p.e.curve.getPoint(p.t,tv);dum.position.copy(tv);dum.scale.setScalar(p.e.off?0:1)}}
  dum.updateMatrix();IM.setMatrixAt(i,dum.matrix);
 }
 IM.instanceMatrix.needsUpdate=true;
}
