/* ---------- 3D setup ---------- */
const stage=$('stage'),glBox=$('gl'),labelsBox=$('labels');
let R;try{R=new THREE.WebGLRenderer({antialias:true})}catch(e){msgEl.textContent='This lab draws in 3D, and this browser has that turned off (it’s called WebGL). Try another browser, or turn on graphics acceleration in the settings of this one.';return}
R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;glBox.appendChild(R.domElement);msgEl.remove();
const scene=new THREE.Scene();scene.background=new THREE.Color('#fff');scene.fog=new THREE.Fog('#fff',80,220);
const cam=new THREE.PerspectiveCamera(42,1,.1,600);
const ctl=new THREE.OrbitControls(cam,R.domElement);
Object.assign(ctl,{enableDamping:true,dampingFactor:.08,maxPolarAngle:1.38,minDistance:5,maxDistance:150,screenSpacePanning:false});
const hemi=new THREE.HemisphereLight(0xffffff,0x9a9a90,.74);const sun=new THREE.DirectionalLight(0xfffaf2,.36);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.05;sun.shadow.bias=-.0004;scene.add(hemi,sun,sun.target);
const PAL={
 light:{bg:'#f4f4f0',zones:'#eeeee9',edge:'#ffdbe4',compute:'#fdfdfb',data:'#56bd94',async:'#5b6b64',client:'#5b6b64',ext:'#e6e7e2',down:'#c3c4be',tube:'#4a5852',pk:['#ffffff','#7fd6b1','#ffb3c5','#ff5c61'],hemi:'#dcdcd3',shade:.13,flap:'#5b6b64',spot:'#cfeadd',
  k2:{edge:'#f6bccb',compute:'#dfe1db',data:'#3aa079',async:'#7d8c85',client:'#7d8c85',ext:'#c9ccc6'},
  acc:{ink:'#45514c',white:'#ffffff',line:'#b9bcb5',em:'#56bd94',em2:'#a5dfc8',mint:'#dcf3e9',pink:'#ffdbe4',pink2:'#f5a9bd',hair:'#6b5140',red:'#ee8287',kraft:'#dfbd92',wood:'#cda985',steel:'#cbcfca',glass:'#cfeae8',belt:'#68766f',gold:'#f3d07f',skinA:'#9a6b4d',skinB:'#d0a07a',skinC:'#f2d0b1'}},
 dark:{bg:'#071810',zones:'#0b2016',edge:'#f3c4d0',compute:'#dbe8e1',data:'#35b184',async:'#648474',client:'#b5c9bf',ext:'#8fa399',down:'#3d5148',tube:'#bcd3c8',pk:['#eafff4','#6fe0b4','#ffa9bf','#ff5a5f'],hemi:'#33473e',shade:.42,flap:'#1d3a2d',spot:'#12412e',
  k2:{edge:'#d596a7',compute:'#b4c6bd',data:'#238a65',async:'#7a9a89',client:'#8ea99c',ext:'#73877d'},
  acc:{ink:'#3a574a',white:'#e6f0ea',line:'#8ca096',em:'#35b184',em2:'#86d6b5',mint:'#c3e6d6',pink:'#f3c4d0',pink2:'#e695ab',hair:'#5d4534',red:'#e8777c',kraft:'#c8a071',wood:'#a5835d',steel:'#a3b2aa',glass:'#9dd0cc',belt:'#426052',gold:'#e6c06a',skinA:'#8d5f42',skinB:'#c2926c',skinC:'#e6c3a4'}}};
let PC=PAL.light,PKC=[];
// Each part has its own material, so it can fade towards the floor while another part is in focus.
const bgU={value:new THREE.Color()};
function skin(){const m=new THREE.MeshLambertMaterial({vertexColors:true}),f=m.userData.f={value:0};m.onBeforeCompile=s=>{s.uniforms.uF=f;s.uniforms.uB=bgU;s.fragmentShader='uniform float uF;uniform vec3 uB;\n'+s.fragmentShader.replace('#include <dithering_fragment>','gl_FragColor.rgb=mix(gl_FragColor.rgb,uB,uF);\n#include <dithering_fragment>')};return m}
const M={solid:new THREE.MeshLambertMaterial({vertexColors:true}),down:new THREE.MeshLambertMaterial(),
 tube:new THREE.MeshBasicMaterial({transparent:true}),dashE:new THREE.LineDashedMaterial({dashSize:.4,gapSize:.3,transparent:true}),
 sel:new THREE.MeshBasicMaterial({transparent:true,depthWrite:false}),zone:new THREE.MeshBasicMaterial({transparent:true,depthWrite:false})};
const SG={pick:new THREE.CylinderGeometry(1,1,1,10),ring:new THREE.RingGeometry(1,1.1,56),sel:new THREE.CircleGeometry(1,64)};
const floor=new THREE.Mesh(new THREE.PlaneGeometry(700,700),new THREE.MeshBasicMaterial());floor.rotation.x=-Math.PI/2;floor.position.y=-.02;scene.add(floor);
const shade=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({depthWrite:false}));shade.rotation.x=-Math.PI/2;shade.position.y=.015;shade.receiveShadow=true;shade.renderOrder=1;scene.add(shade);
let world=new THREE.Group();scene.add(world);let tmpGeos=[];
const selRing=new THREE.Mesh(SG.sel,M.sel);selRing.rotation.x=-Math.PI/2;selRing.position.y=.005;selRing.visible=false;scene.add(selRing);
const MAXP=700,IM=new THREE.InstancedMesh(new THREE.PlaneGeometry(.62,.42),new THREE.MeshBasicMaterial({color:0xffffff}),MAXP);
const flapGeo=new THREE.BufferGeometry();{const a=[],seg=(x0,y0,x1,y1)=>{const l=Math.hypot(x1-x0,y1-y0),nx=-(y1-y0)/l*.022,ny=(x1-x0)/l*.022,z=.02;a.push(x0-nx,y0-ny,z,x1-nx,y1-ny,z,x1+nx,y1+ny,z,x0-nx,y0-ny,z,x1+nx,y1+ny,z,x0+nx,y0+ny,z)};seg(-.29,.2,0,-.05);seg(0,-.05,.29,.2);seg(-.31,.2,.31,.2);seg(-.31,-.2,.31,-.2);seg(-.3,-.2,-.3,.2);seg(.3,-.2,.3,.2);flapGeo.setAttribute('position',new THREE.Float32BufferAttribute(a,3))}
const FL=new THREE.InstancedMesh(flapGeo,new THREE.MeshBasicMaterial(),MAXP);FL.instanceMatrix=IM.instanceMatrix;FL.frustumCulled=false;scene.add(FL);
IM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);IM.frustumCulled=false;scene.add(IM);
const P=[],free=[],dum=new THREE.Object3D(),Z=new THREE.Matrix4().makeScale(0,0,0),tv=new THREE.Vector3(),wc=new THREE.Color();
for(let i=0;i<MAXP;i++){P.push({on:false});free.push(i);IM.setMatrixAt(i,Z);IM.setColorAt(i,wc)}
