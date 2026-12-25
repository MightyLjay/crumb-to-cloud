/* ---------- Labels ---------- */
// Landscape: the nearest label keeps its spot above its object; any label it would cover moves up and gets a stem.
// Portrait, or a small stage: a label takes the best of twelve spots around its object (beside, above, below, or at a corner), where it covers the least.
// A label that would still cover another, or the stats box, goes to the closest free place.
// A big system on a phone, or one you moved: a name that finds no free spot near its object stays away until you tap the part, or until it's in trouble. The name of a part you can't see stays away too.
// While the picture moves, every name keeps its spot beside its object (v.hold). They're arranged again when it stops, or about once a second when it goes on. So nothing hops or blinks.
let wasAt='',movedAt=0,laid={at:0};
function placeLabels(){
 const tight=!port&&H<330&&!ls&&!bd,near=port||W<560&&!tight,many=cur.nodes.length>9||moved||peeked,now=performance.now(),L=[],done=[],hud=$('hud'),sky=$('sky'),hr=hud.offsetLeft+hud.offsetWidth+4,hb=hud.offsetTop+hud.offsetHeight+4;
 const over=(ax,ay,aw,ah,bx,by,bw,bh)=>Math.max(0,Math.min(ax+aw,bx+bw)-Math.max(ax,bx))*Math.max(0,Math.min(ay+ah,by+bh)-Math.max(ay,by));
 // Whether something lies under the stats box, or under the button in the other corner.
 const corner=(x,y,w,h)=>over(x,y,w,h,0,0,hr,hb)+over(x,y,w,h,W-56,sky.offsetTop-8,56,60);
 for(const n of cur.nodes){
  v3.set(n.d.x,n.v.top+.3,n.d.z).project(cam);const v=n.v;if(v3.z>1||v3.z<-1){v.el.style.visibility='hidden';continue}
  const l={v,x:(v3.x+1)/2*W,y:(1-v3.y)/2*H,w:v.w||100,h:v.h||25};v.el.style.visibility='';L.push(l);
  l.first=(tight||near)&&(sel===n.id||trouble(n)||document.activeElement===v.el);
  v3.set(n.d.x,0,n.d.z);const u=H/(2*cam.position.distanceTo(v3)*Math.tan(cam.fov*Math.PI/360));v3.project(cam);l.r=n.v.rad*u*.72;l.b=(1-v3.y)/2*H+l.r*.5;v.rect=[l.x-l.r,l.y+6,l.r*2,l.b-l.y-6];
  const see=over(l.x-l.r,l.y+6,l.r*2,l.b-l.y-6,0,0,W,H)-over(l.x-l.r,l.y+6,l.r*2,l.b-l.y-6,0,0,hr,hb);
  l.out=l.x+l.r<0||l.x-l.r>W||l.b<4||l.y>H-4;l.gone=near&&!l.out&&sel!==n.id&&document.activeElement!==v.el&&see<l.r*2*(l.b-l.y-6)*(v.gone?.45:.3);v.gone=l.gone;
 }
 const at0=L.map(l=>l.x.toFixed(0)+l.y.toFixed(0)).join(),moving=now-(at0===wasAt?movedAt:movedAt=now)<250,key=[sel,near,tight].join();wasAt=at0;
 const held=(near||tight)&&moving&&laid.cur===cur&&laid.key===key&&now-laid.at<900&&!L.some(l=>l.first&&!l.gone&&l.v.hid);if(!held)laid={cur,key,at:now};
 L.sort((a,b)=>(b.first||0)-(a.first||0)||b.y-a.y);
 const hits=(x,y,l,o)=>over(x-l.w/2-3,y-l.h-3,l.w+6,l.h+6,o.cx-o.w/2,o.yy-o.h,o.w,o.h)>0;
 const clear=(l,x,y)=>x-l.w/2>=4&&x+l.w/2<=W-4&&y-l.h>=4&&y<=H-4&&!corner(x-l.w/2,y-l.h,l.w,l.h)&&!done.some(o=>hits(x,y,l,o));
 // The free place it had, as long as that's still free and near.
 const stay=(l,far)=>{const f=moving&&l.v.free;return f&&Math.hypot(...f)<far+30&&clear(l,l.x+f[0],l.y+f[1])?[l.x+f[0],l.y+f[1]]:null};
 // The closest free place around (x, y); of the places that are equally close, the one that covers the least.
 const roam=(l,x,y,far)=>{for(let r=6;r<far;r+=6){let best=1e12,at=null;for(let i=0;i<16;i++){const a=i*Math.PI/8,cx=x+Math.cos(a)*r,cy=y+Math.sin(a)*r,x0=cx-l.w/2,y0=cy-l.h;if(!clear(l,cx,cy))continue;let c=0;for(const o of L)if(o!==l)c+=over(x0,y0,l.w,l.h,o.x-o.r,o.y+6,o.r*2,o.b-o.y-6);if(c<best){best=c;at=[cx,cy]}}
  if(at)return at}return null};
 if(near){
  const price=port?[0,1,20,60,40,41,40,41,50,51,90,91]:[40,40,0,80,60,60,60,60,40,40,110,110];
  // What it costs to put a label at its spot k: what it covers, and whether that is outside the picture.
  const cost=(l,k)=>{const [x,y]=l.opt[k],cx=clamp(x,l.w/2+5,W-l.w/2-5),x0=cx-l.w/2,y0=y-l.h;let c=Math.abs(cx-x)*l.h+(k===l.v.side?moving?-900:-60:0)+price[k]+9*l.w*(Math.max(0,4-y0)+Math.max(0,y-H+4))+9*corner(x0,y0,l.w,l.h);
   for(const o of L){if(o!==l||k!==2&&k!==3)c+=(o===l?1:3)*over(x0,y0,l.w,l.h,o.x-o.r,o.y+6,o.r*2,o.b-o.y-6);if(o!==l&&o.at)c+=6*clash(cx,y,l,o)}return c};
  const clash=(cx,y,l,o)=>over(cx-l.w/2-3,y-l.h-3,l.w+6,l.h+6,o.at[0]-o.w/2,o.at[1]-o.h,o.w,o.h),put=(l,k)=>{l.at=[clamp(l.opt[k][0],l.w/2+5,W-l.w/2-5),l.opt[k][1],k]};
  const best=l=>{l.c=1e12;let at=0;l.opt.forEach((_,k)=>{const c=cost(l,k);if(c<l.c){l.c=c;at=k}});put(l,at)};
  for(const l of L){const mid=(l.y+l.b)/2+l.h/2+3,R=l.x+l.r+l.w/2+3,Q=l.x-l.r-l.w/2-3,low=l.b+l.h+4,s=Math.max(12,l.w*.36);l.opt=[[R,mid],[Q,mid],[l.x,l.y],[l.x,low],[R,l.y+l.h*.8],[Q,l.y+l.h*.8],[R,l.b],[Q,l.b],[l.x+s,l.y],[l.x-s,l.y],[l.x+s,low],[l.x-s,low]]}
  // Two rounds: in the second, every name knows where all the others went.
  // A part outside the picture keeps its name with it.
  const show=L.filter(l=>!l.out&&!l.gone);for(const l of L)if(l.out||l.gone)l.at=[l.x<0?l.x-l.w:l.x>W?l.x+l.w:l.x,l.y>H-4?l.b+l.h+4:l.y,2];
  if(held)for(const l of show){const o=l.v.hold;if(o)l.at=o.k<0?[l.x+o.dx,l.y+o.dy,o.s]:[clamp(l.opt[o.k][0],l.w/2+5,W-l.w/2-5),l.opt[o.k][1],o.k];else best(l)}
  else for(let round=0;round<2;round++)show.forEach(best);
  // A name that still covers a lot may take the spot of another one, if that one has a good place to go.
  if(!held)for(const l of show){l.c=cost(l,l.at[2]);if(l.c<900)continue;let low=l.c,keep=null;
   for(let k=0;k<12;k++){const was=L.map(o=>o.at);put(l,k);const gone=show.filter(o=>o!==l&&clash(l.at[0],l.at[1],l,o)>0);if(gone.length===1){const o=gone[0],mine=cost(o,o.at[2])-6*clash(l.at[0],l.at[1],l,o);best(o);const c=cost(l,k)+o.c-mine;if(c<low-200){low=c;keep=L.map(p=>p.at)}}L.forEach((o,i)=>{o.at=was[i]})}
   if(keep)L.forEach((o,i)=>{o.at=keep[i]})}
 }
 for(const l of L){
  const v=l.v,inX=near?!l.out:l.x>-20&&l.x<W+20,fit=x=>inX?clamp(x,l.w/2+5,W-l.w/2-5):x;l.cx=fit(l.x);l.yy=l.y;let side=2,hid=false;if(near)[l.cx,l.yy,side]=l.at;
  if(l.gone)hid=true;else if(held&&near)hid=!!(v.hold&&v.hold.hid)&&!l.first;else if(near&&!l.out&&(l.yy-l.h<4||l.yy>H-4||corner(l.cx-l.w/2,l.yy-l.h,l.w,l.h)||done.some(o=>hits(l.cx,l.yy,l,o)))){const far=many&&!l.first?v.hid?42:moving?66:54:170,at=stay(l,far)||roam(l,l.cx,l.yy,far);v.free=at&&[at[0]-l.x,at[1]-l.y];if(at){[l.cx,l.yy]=at;if(side===2)side=0}else if(many&&!l.first)hid=true}else if(!held)v.free=null;
  if(near&&!held)v.hold={k:v.free?-1:l.at[2],dx:l.cx-l.x,dy:l.yy-l.y,s:side,hid};
  if(tight){
   const mid=(l.y+l.b)/2+l.h/2,spots=[[l.x,l.y],[l.x+l.r+l.w/2+2,mid],[l.x-l.r-l.w/2-2,mid]],m=v.hid?6:0,cover=v.hid?.25:.35;
   const free=held&&v.hold!=null?v.hold<0?null:spots[v.hold]:spots.find(([x,y])=>x-l.w/2>2&&x+l.w/2<W-2&&y-l.h>2&&y<H-2&&!corner(x-l.w/2,y-l.h,l.w,l.h)
    &&!done.some(o=>over(x-l.w/2-3-m,y-l.h-2-m,l.w+6+2*m,l.h+4+2*m,o.cx-o.w/2,o.yy-o.h,o.w,o.h))&&L.every(o=>o===l||over(x-l.w/2,y-l.h,l.w,l.h,o.x-o.r,o.y,o.r*2,o.b-o.y)<l.w*l.h*cover));v.hold=free?spots.indexOf(free):-1;hid=!free&&!l.first;
   if(free){l.cx=free[0];l.yy=free[1];if(free[1]!==l.y)side=0}
  }
  if(hid!==!!v.hid){v.hid=hid;v.el.style.opacity=hid?0:'';v.el.style.pointerEvents=hid?'none':''}
  if(hid){v.ox=v.oy=null;v.el.style.transform=`translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px) translate(-50%,-100%)`;continue}
  if(!near){
   if(l.yy-l.h<hb&&l.yy>0&&l.cx-l.w/2<hr&&l.x>hr-60&&hr+l.w<W-4)l.cx=hr+l.w/2;
   for(let hit=true,k=0;hit&&k<14;k++){hit=false;for(const o of done)if(Math.abs(o.cx-l.cx)<(o.w+l.w)/2+4&&l.yy-l.h<o.yy+3&&l.yy>o.yy-o.h-3){l.yy=o.yy-o.h-4;hit=true}}
   if(l.yy>0&&corner(l.cx-l.w/2,l.yy-l.h,l.w,l.h)){const at=roam(l,fit(l.x),l.y,170);if(at){[l.cx,l.yy]=at;side=0}} // pushed up behind the stats box or the button
  }
  done.push(l);v.side=side;
  const tx=l.cx-l.x,ty=l.yy-l.y,ease=(a,t)=>a==null||Math.abs(t-a)<.6?t:a+(t-a)*.25;v.ox=ease(v.ox,tx);v.oy=ease(v.oy,ty);if(inX)v.ox=fit(l.x+v.ox)-l.x;
  v.box=[l.x+v.ox-l.w/2,l.y+v.oy-l.h,l.w,l.h];
  v.el.style.transform=`translate(${(l.x+v.ox).toFixed(1)}px,${(l.y+v.oy).toFixed(1)}px) translate(-50%,-100%)`;
  v.el.style.setProperty('--s',(side===2&&v.oy<-4?-v.oy:0).toFixed(1)+'px');v.el.style.setProperty('--dx',(-v.ox).toFixed(1)+'px');
 }
}
// The names on the floor. One that a part’s name covers goes to another spot on its own piece of floor: along the front first, then further back. Without a free spot it stays away.
function placeZones(){
 if(!cur.zl||!cur.zl.length)return;
 const now=performance.now(),still=now-movedAt>250,hud=$('hud'),names=[[0,0,hud.offsetLeft+hud.offsetWidth,hud.offsetTop+hud.offsetHeight],[W-56,$('sky').offsetTop-8,56,60]],bodies=[];
 for(const {v} of cur.nodes)if(v.el.style.visibility!=='hidden'){if(v.box&&!v.hid)names.push(v.box);if(v.rect)bodies.push(v.rect)}
 const hit=(b,list)=>list.some(o=>b[0]<o[0]+o[2]+4&&o[0]<b[0]+b[2]+4&&b[1]<o[1]+o[3]&&o[1]<b[1]+b[3]);
 for(const z of cur.zl){
  z.w=z.w||z.el.offsetWidth;z.h=z.h||z.el.offsetHeight;
  // f: how far along the front, g: how far back, from 0 to 1.
  const on=(f,g)=>{if(port)v3.set(z.x1-.5-g*(z.x1-z.x0-1),0,z.z1-.6-f*(z.z1-z.z0-1.2));else v3.set(z.x0+.7+f*(z.x1-z.x0-1.4),0,z.z1-.5-g*(z.z1-z.z0-1));v3.project(cam);return [(v3.x+1)/2*W,(1-v3.y)/2*H,v3.z]};
  const at=k=>{const f=(k&3)/4,g=(k>>2)/3,p=on(f,g);if(p[2]>1)return null;if(!k)return [clamp(p[0],10,W-z.w-8),clamp(p[1],30,H-8)-z.h,z.w,z.h];
   return p[0]<8||p[0]+z.w>Math.min(W-8,on(1,g)[0]+6)||p[1]-z.h<4||p[1]>H-8?null:[p[0],p[1]-z.h,z.w,z.h]};
  let b=z.k>=0?at(z.k):null,ok=!!b&&!hit(b,names);
  if(ok)z.bad=0;else if(z.k==null||still&&now-(z.bad=z.bad||now)>300){z.bad=0;z.k=-1;for(let k=0;k<16;k++){b=at(k);if(b&&!hit(b,names)&&!(k&&hit(b,bodies))){z.k=k;ok=true;break}}}
  const show=H>=330&&!!b&&z.k>=0&&(ok||!still);if(show)names.push(b);
  z.el.style.visibility=show?'':'hidden';if(show)z.el.style.transform=`translate(${b[0].toFixed(1)}px,${b[1].toFixed(1)}px)`;
 }
}
