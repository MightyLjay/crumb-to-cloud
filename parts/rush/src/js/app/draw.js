// A packed mesh: counts, size, then per point a position, a normal, its soft shadow and its palette name.
function unpack([names,packed],k){
 const d=new DataView(Uint8Array.from(atob(packed),c=>c.charCodeAt(0)).buffer),n=d.getUint16(0,true),t=d.getUint16(2,true)*3,size=d.getFloat32(4,true),cs=names.split(' ').map(c=>new THREE.Color(tint(c,k)));
 const pos=[],nor=[],col=[],idx=[],I=8+n*6,N=I+t*2,L=N+n*3;
 for(let i=0;i<n*3;i++){pos.push(d.getInt16(8+i*2,true)/32767*size);nor.push(d.getInt8(N+i)/127)}
 for(let i=0;i<t;i++)idx.push(d.getUint16(I+i*2,true));
 for(let i=0;i<n;i++){const c=cs[d.getUint8(L+n+i)],l=.5+.5*d.getUint8(L+i)/255;col.push(c.r*l,c.g*l,c.b*l)}
 const g=new THREE.BufferGeometry();g.setIndex(idx);[['position',pos],['normal',nor],['color',col]].forEach(([a,v])=>g.setAttribute(a,new THREE.Float32BufferAttribute(v,3)));return g;
}
const MC={};let shadowDirty=true;
R.domElement.addEventListener('webglcontextrestored',()=>{shadowDirty=true}); // a phone may drop the picture’s memory while you’re in another app
const tint=(c,k)=>c==='K'?PC[k]:c==='K2'?PC.k2[k]:PC.acc[c];
// A box with rounded edges, so the objects look like toys instead of drawings.
function softBox(w,h,d){
 const t=Math.min(w,h,d);if(t<.1)return new THREE.BoxGeometry(w,h,d);
 const rad=Math.min(.1,t*.42),g=new THREE.BoxGeometry(1,1,1,3,3,3).toNonIndexed(),p=g.attributes.position,nr=g.attributes.normal,v=new THREE.Vector3(),b=[w/2-rad,h/2-rad,d/2-rad],cut=a=>a-Math.sign(a)/6;
 for(let i=0;i<p.count;i++){const a=[p.getX(i),p.getY(i),p.getZ(i)];v.set(cut(a[0]),cut(a[1]),cut(a[2])).normalize();p.setXYZ(i,b[0]*Math.sign(a[0])+v.x*rad,b[1]*Math.sign(a[1])+v.y*rad,b[2]*Math.sign(a[2])+v.z*rad);nr.setXYZ(i,v.x,v.y,v.z)}
 return g;
}
function compile(name,k){
 const key=name+'|'+k;if(MC[key])return MC[key];
 const done=geo=>{geo.computeBoundingBox();const b=geo.boundingBox;return MC[key]={geo,top:b.max.y,w:Math.max(b.max.x-b.min.x,b.max.z-b.min.z)}};
 if(MESH[name])return done(unpack(MESH[name],k));
 const pos=[],nor=[],col=[],c=new THREE.Color(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),one=new THREE.Vector3(1,1,1);
 const put=(geo,cn,x,y,z,r,sc)=>{
  q.setFromEuler(new THREE.Euler(...(r||[0,0,0])));m.compose(new THREE.Vector3(x,y,z),q,sc?new THREE.Vector3(...sc):one);
  const g=geo.index?geo.toNonIndexed():geo;g.applyMatrix4(m);pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);
  c.set(tint(cn,k));for(let i=0;i<g.attributes.position.count;i++)col.push(c.r,c.g,c.b);g.dispose();geo.dispose();
 };
 const h={
  B:(cn,w,hh,d,x=0,y=0,z=0,r)=>put(softBox(w,hh,d),cn,x,y+hh/2,z,r),
  C:(cn,a,b,hh,x=0,y=0,z=0,r,seg=28)=>put(new THREE.CylinderGeometry(a,b,hh,seg),cn,x,y+hh/2,z,r),
  S:(cn,rad,x,y,z,sc)=>put(new THREE.SphereGeometry(rad,20,14),cn,x,y,z,0,sc),
  T:(cn,R0,r0,x,y,z,r,arc=Math.PI*2)=>put(new THREE.TorusGeometry(R0,r0,10,32,arc),cn,x,y,z,r),
  G:(cn,w,hh,d,x=0,y=0,z=0)=>{const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,hh);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});put(g,cn,x,y,z-d/2)}
 };
 MODELS[name](h,k);
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 return done(geo);
}
// One object per part, however many instances it has: the label says ×3.
const many=n=>['blade','disk','octa'].includes(n.sh);
function makeBody(n){
 const g=new THREE.Group(),md=compile(n.obj,n.k),s=Math.min(1.3,4/md.w),rad=Math.max(1.5,md.w*s/2+.2);
 const me=new THREE.Mesh(md.geo,n.down?M.down:n.v.mat);me.scale.setScalar(s);me.castShadow=me.receiveShadow=true;g.add(me);
 if(n.down){const c=compile('cone','ext');for(const x of [-.75,.75]){const me=new THREE.Mesh(c.geo,M.solid);me.castShadow=true;me.position.set(x,0,rad+.15);g.add(me)}}
 g.rotation.y=port?HP:0;shadowDirty=true;
 return {g,top:md.top*s+.15+md.w*s*.19,rad};
}

let W=1,H=1,port=false;
const isDark=()=>document.documentElement.dataset.theme==='dark';
function applyTheme(){
 PC=isDark()?PAL.dark:PAL.light;
 scene.background.set(PC.bg);scene.fog.color.set(PC.bg);floor.material.color.set(PC.bg);bgU.value.set(PC.bg);hemi.groundColor.set(PC.hemi);
 for(const k in MC){MC[k].geo.dispose();delete MC[k]}
 M.down.color.set(PC.down);FL.material.color.set(PC.flap);shade.material.opacity=PC.shade;M.sel.color.set(PC.spot);M.zone.color.set(PC.zones);
 if(cur)for(const e of cur.edges)if(e.mat)e.mat.color.set(PC.tube);
 PKC=PC.pk.map(c=>new THREE.Color(c));
 if(cur)for(const n of cur.nodes)if(n.v)n.v.key='';
 if(bd)renderPanel(); // the pictures of the parts
 document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--panel').trim(); // the bar of a phone’s browser
}
applyTheme();
new MutationObserver(applyTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
$('sky').setAttribute('aria-pressed',isDark());
$('sky').onclick=()=>{const d=!isDark();document.documentElement.dataset.theme=d?'dark':'light';$('sky').setAttribute('aria-pressed',d);store('sal-theme',d?'dark':'light');if(nav.open)renderMenu()};

function refreshNode(n){
 const v=n.v,key=`${n.down}|${port}`;
 if(v.n!==n.n){if(v.n!=null&&!RM)v.pop=.4;v.n=n.n}
 if(v.key===key)return;v.key=key;
 if(v.body)v.g.remove(v.body.g);if(v.crowd){v.g.remove(v.crowd);v.crowd=null}
 v.body=makeBody(n);v.g.add(v.body.g);v.top=v.body.top;v.rad=v.body.rad;v.cubesN=-1;
 v.ring.scale.setScalar(v.rad);v.pick.scale.set(v.rad,v.top+.6,v.rad);v.pick.position.y=(v.top+.6)/2;
 if(sel===n.id)placeSel();
}
function queueCubes(n){
 const v=n.v;let secs=0;n.stall=false;
 for(const e of n.outs){const b=e.b,c=capOf(b);if(c<=0&&e.bl>1)n.stall=true;secs=Math.max(secs,e.bl/Math.max(c||b.n*b.cap*b.capMul,1e-3))}
 n.secs=secs;const c=Math.min(32,Math.ceil(secs-.2));if(v.cubesN===c)return;v.cubesN=c;
 if(v.cubes&&v.cubes.parent)v.cubes.parent.remove(v.cubes);v.cubes=new THREE.Group();const pc=compile('parcel','async');
 for(let i=0;i<c;i++){const me=new THREE.Mesh(pc.geo,n.v.mat);me.castShadow=true;me.position.set(-1.37+(i%8)*.39,.77+Math.floor(i/8)*.31,(i*7%3-1)*.05);v.cubes.add(me)}
 v.body.g.add(v.cubes);v.top=.95+Math.ceil(c/8)*.31;shadowDirty=true;
}
const pct=n=>n.util>2?'over 200%':Math.round(n.util*100)+'%';
const qTxt=n=>n.stall?'stalled':n.secs>=1?Math.round(n.secs)+' s behind':'flowing';

// Draws one connection. It's called again when one of its parts moves.
function drawEdge(e){
 const old=e.obj;if(old){world.remove(old);old.geometry.dispose();tmpGeos.splice(tmpGeos.indexOf(old.geometry),1)}
 const A=new THREE.Vector3(e.a.d.x,.9,e.a.d.z),B=new THREE.Vector3(e.b.d.x,.9,e.b.d.z),dist=A.distanceTo(B),dash=!!e.kind&&'arw'.includes(e.kind);
 const C=A.clone().add(B).multiplyScalar(.5);C.y+=1.2+dist*.12;e.curve=new THREE.QuadraticBezierCurve3(A,C,B);
 const g=dash?new THREE.BufferGeometry().setFromPoints(e.curve.getPoints(40)):new THREE.TubeGeometry(e.curve,36,.045,6,false);tmpGeos.push(g);
 if(!old){e.mat=(dash?M.dashE:M.tube).clone();e.mat.color.set(PC.tube);tmpGeos.push(e.mat)}
 e.obj=dash?new THREE.Line(g,e.mat).computeLineDistances():new THREE.Mesh(g,e.mat);world.add(e.obj);
}
// The floor you build on: a sheet of dots that fades out at its sides.
function dots(){
 const w=BOARD.x1-BOARD.x0+4,h=BOARD.z1-BOARD.z0+4,u=32,c=document.createElement('canvas');c.width=w*u;c.height=h*u;const x=c.getContext('2d');x.fillStyle=PC.k2.client;
 for(let i=0;i<=w;i++)for(let j=0;j<=h;j++){const a=Math.min(1,Math.min(i,w-i,j,h-j)/4);if(a<=0)continue;x.globalAlpha=a*.5;x.beginPath();x.arc(i*u,j*u,2.6,0,7);x.fill()}
 const t=new THREE.CanvasTexture(c);t.anisotropy=8;const g=new THREE.PlaneGeometry(w,h),m=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false});tmpGeos.push(g,m,t);
 const me=new THREE.Mesh(g,m);me.rotation.x=-Math.PI/2;me.position.set((BOARD.x0+BOARD.x1)/2,.003,(BOARD.z0+BOARD.z1)/2);return me;
}
let pickables=[];
function buildScene(s,had){
 document.body.classList.toggle('many',s.nodes.length>9);
 scene.remove(world);tmpGeos.forEach(g=>g.dispose());tmpGeos=[];world=new THREE.Group();scene.add(world);labelsBox.textContent='';pickables=[];
 for(let i=0;i<MAXP;i++)if(P[i].on){P[i].on=false;free.push(i);IM.setMatrixAt(i,Z)}IM.instanceMatrix.needsUpdate=true;
 s.zl=[];moved=false;
 {const g=s.def.yard,xs=g?[BOARD.x0,BOARD.x1]:s.nodes.map(n=>n.d.x),zs=g?[BOARD.z0,BOARD.z1]:s.nodes.map(n=>n.d.z),cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2,r=Math.hypot(Math.max(...xs)-cx,Math.max(...zs)-cz)+5,c=sun.shadow.camera;
 sun.target.position.set(cx,0,cz);sun.position.set(cx-16,34,cz+12);Object.assign(c,{left:-r,right:r,top:r,bottom:-r,near:1,far:90});c.updateProjectionMatrix();shadowDirty=true}
 (s.def.zones||[]).forEach(([label,x0,z0,x1,z1],i)=>{const a=x0+.18,b=x1-.18,c=-z1+.18,d=-z0-.18,r=1.1,sh=new THREE.Shape();sh.moveTo(a+r,c);sh.lineTo(b-r,c);sh.quadraticCurveTo(b,c,b,c+r);sh.lineTo(b,d-r);sh.quadraticCurveTo(b,d,b-r,d);sh.lineTo(a+r,d);sh.quadraticCurveTo(a,d,a,d-r);sh.lineTo(a,c+r);sh.quadraticCurveTo(a,c,a+r,c);const g=new THREE.ShapeGeometry(sh);tmpGeos.push(g);const me=new THREE.Mesh(g,M.zone);me.rotation.x=-Math.PI/2;me.position.y=.004+i*.001;world.add(me);
  const el=document.createElement('div');el.className='zl';el.textContent=label;labelsBox.appendChild(el);s.zl.push({el,x0,z0,x1,z1})});
 if(s.def.yard)world.add(dots());
 for(const e of s.edges){e.obj=null;drawEdge(e);e.fade=0}
 for(const n of s.nodes){
  const g=new THREE.Group();g.position.set(n.d.x,0,n.d.z);world.add(g);
  const ring=new THREE.Mesh(SG.ring,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.02;g.add(ring);
  const pick=new THREE.Mesh(SG.pick,new THREE.MeshBasicMaterial({visible:false}));pick.userData.id=n.id;g.add(pick);pickables.push(pick);
  const el=document.createElement('button');el.className='nl';el.type='button';
  const nm=document.createElement('span');nm.textContent=n.name;const xn=document.createElement('b'),mt=document.createElement('i'),load=document.createElement('s');el.append(nm,xn,mt,load);
  el.addEventListener('click',e=>tapLabel(e,n));
  labelsBox.appendChild(el);
  const mat=skin();tmpGeos.push(mat);
  n.v={g,ring,pick,el,xn,mt,load,mat,fade:0,key:'',top:1,rad:1.7,cubesN:-1,w:el.offsetWidth,h:el.offsetHeight,pop:had&&!had.has(n.id)&&!RM?0:1};refreshNode(n);
 }
 placeSel();
}
