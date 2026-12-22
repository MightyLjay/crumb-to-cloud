/* ---------- Labels ---------- */
// Landscape: the nearest label keeps its spot above its object; any label it would cover moves up and gets a stem.
// Portrait: labels go beside their object (right, left or above), wherever they cover the least.
function placeLabels(){
 const L=[],done=[],hud=$('hud'),hr=hud.offsetLeft+hud.offsetWidth+4,hb=hud.offsetTop+hud.offsetHeight+4;
 for(const n of cur.nodes){
  v3.set(n.d.x,n.v.top+.3,n.d.z).project(cam);const v=n.v;if(v3.z>1||v3.z<-1){v.el.style.visibility='hidden';continue}
  const l={v,x:(v3.x+1)/2*W,y:(1-v3.y)/2*H,w:v.w||100,h:v.h||25};v.el.style.visibility='';L.push(l);
  if(port){v3.set(n.d.x,0,n.d.z);const u=H/(2*cam.position.distanceTo(v3)*Math.tan(cam.fov*Math.PI/360));v3.project(cam);l.r=n.v.rad*u*.72;l.b=(1-v3.y)/2*H+l.r*.5}
 }
 L.sort((a,b)=>b.y-a.y);
 const over=(ax,ay,aw,ah,bx,by,bw,bh)=>Math.max(0,Math.min(ax+aw,bx+bw)-Math.max(ax,bx))*Math.max(0,Math.min(ay+ah,by+bh)-Math.max(ay,by));
 for(const l of L){
  const v=l.v,inX=l.x>-20&&l.x<W+20,fit=x=>inX?clamp(x,l.w/2+5,W-l.w/2-5):x;l.cx=fit(l.x);l.yy=l.y;let side=2;
  if(port){
   const mid=(l.y+l.b)/2+l.h/2+3,opt=[[l.x+l.r+l.w/2+3,mid],[l.x-l.r-l.w/2-3,mid],[l.x,l.y]];let best=1e12;
   opt.forEach(([x,y],k)=>{const cx=fit(x),x0=cx-l.w/2,y0=y-l.h;let c=Math.abs(cx-x)*l.h+(k===v.side?-60:0)+k;
    for(const o of L)c+=over(x0,y0,l.w,l.h,o.x-o.r,o.y+6,o.r*2,o.b-o.y-6);for(const o of done)c+=6*over(x0-3,y0-3,l.w+6,l.h+6,o.cx-o.w/2,o.yy-o.h,o.w,o.h);c+=9*over(x0,y0,l.w,l.h,0,0,hr,hb);
    if(c<best){best=c;side=k;l.cx=cx;l.yy=y}});
  }
  if(!port&&l.yy-l.h<hb&&l.yy>0&&l.cx-l.w/2<hr&&l.x>hr-60&&hr+l.w<W-4)l.cx=hr+l.w/2;
  for(let hit=true,k=0;hit&&k<14;k++){hit=false;for(const o of done)if(Math.abs(o.cx-l.cx)<(o.w+l.w)/2+4&&l.yy-l.h<o.yy+3&&l.yy>o.yy-o.h-3){l.yy=o.yy-o.h-4;hit=true}}
  // Pushed up behind the stats box: go below it instead, and down past the labels that are already there.
  if(l.yy>0&&l.yy-l.h<hb&&l.cx-l.w/2<hr){l.yy=hb+l.h;for(let hit=true,k=0;hit&&k<14;k++){hit=false;for(const o of done)if(Math.abs(o.cx-l.cx)<(o.w+l.w)/2+4&&l.yy-l.h<o.yy+3&&l.yy>o.yy-o.h-3){l.yy=o.yy+l.h+4;hit=true}}}
  done.push(l);v.side=side;
  const tx=l.cx-l.x,ty=l.yy-l.y,ease=(a,t)=>a==null||Math.abs(t-a)<.6?t:a+(t-a)*.25;v.ox=ease(v.ox,tx);v.oy=ease(v.oy,ty);if(inX)v.ox=fit(l.x+v.ox)-l.x;
  v.box=[l.x+v.ox-l.w/2,l.y+v.oy-l.h,l.w,l.h];
  v.el.style.transform=`translate(${(l.x+v.ox).toFixed(1)}px,${(l.y+v.oy).toFixed(1)}px) translate(-50%,-100%)`;
  v.el.style.setProperty('--s',(side===2&&v.oy<-4?-v.oy:0).toFixed(1)+'px');v.el.style.setProperty('--dx',(-v.ox).toFixed(1)+'px');
 }
}
