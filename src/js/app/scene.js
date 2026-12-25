/* ---------- 3D setup ---------- */
const stage=$('stage'),glBox=$('gl'),labelsBox=$('labels');
let R;try{R=new THREE.WebGLRenderer({antialias:true})}catch(e){msgEl.textContent='This lab draws in 3D, and this browser has that turned off (it’s called WebGL). Try another browser, or turn on graphics acceleration in the settings of this one.';return}
R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;glBox.appendChild(R.domElement);msgEl.remove();
const scene=new THREE.Scene();scene.background=new THREE.Color('#fff');scene.fog=new THREE.Fog('#fff',80,220);
const cam=new THREE.PerspectiveCamera(42,1,.1,600);
const ctl=new THREE.OrbitControls(cam,R.domElement);
Object.assign(ctl,{enableDamping:true,dampingFactor:.08,maxPolarAngle:1.38,minDistance:5,maxDistance:150,screenSpacePanning:false});
const hemi=new THREE.HemisphereLight(0xffffff,0x9a9a90,.74);const sun=new THREE.DirectionalLight(0xfffaf2,.36);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.05;sun.shadow.bias=-.0004;scene.add(hemi,sun,sun.target);
// The floor is a blue sky. Each kind of part has its own strong colour: pink at the edge, blue for what computes, green for data, violet for queues.
// Amber and red stay free for parts in trouble.
const PAL={
 light:{bg:'#cdeafb',zones:'#e3f4fe',edge:'#ff9ecb',compute:'#5b9bff',data:'#2fc78d',async:'#9b87f5',client:'#5b9bff',ext:'#fff6e2',down:'#b9c6ce',tube:'#1f4d6b',pk:['#ffffff','#7be3b6','#ff9ecb','#ff4f56'],hemi:'#c6dcea',shade:.16,flap:'#2f5a78',spot:'#a5f0cf',
  k2:{edge:'#ea62a4',compute:'#2f73e0',data:'#16a26d',async:'#7560d8',client:'#5f8fb0',ext:'#f3d9a4'},
  acc:{ink:'#3b4f75',sun:'#ffd04a',blue:'#5b9bff',violet:'#a08bff',dark:'#35313d',white:'#ffffff',line:'#a9bccb',em:'#2fc78d',em2:'#8debc2',mint:'#d2f7e6',pink:'#ffc2dd',pink2:'#ff83b6',hair:'#6b4a35',red:'#ff5f66',kraft:'#f4bd7c',wood:'#dfa76c',steel:'#c9d8e2',glass:'#bdeff5',belt:'#4e6187',gold:'#ffd04a',skinA:'#9a6b4d',skinB:'#d9a57b',skinC:'#ffd8b5'}},
 dark:{bg:'#1b3260',zones:'#24407a',edge:'#ff9ecb',compute:'#69a4ff',data:'#38d399',async:'#a797ff',client:'#69a4ff',ext:'#f6ead0',down:'#5f7399',tube:'#d6e6ff',pk:['#ffffff','#7be3b6','#ffa9d0','#ff5a60'],hemi:'#6f86b8',shade:.3,flap:'#24407a',spot:'#1f6a6c',
  k2:{edge:'#ea62a4',compute:'#3f7fe6',data:'#1eab76',async:'#8270e6',client:'#8fb0e0',ext:'#e6cb95'},
  acc:{ink:'#5169a0',sun:'#ffd04a',blue:'#5b9bff',violet:'#a08bff',dark:'#4a4556',white:'#ffffff',line:'#a4b7d0',em:'#38d399',em2:'#8debc2',mint:'#d2f7e6',pink:'#ffc2dd',pink2:'#ff8dbb',hair:'#6b4a35',red:'#ff686e',kraft:'#eeb676',wood:'#d39c64',steel:'#c0d0e0',glass:'#b0e8f0',belt:'#6a80b4',gold:'#ffd04a',skinA:'#9a6b4d',skinB:'#d09b72',skinC:'#fad0ac'}}};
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
