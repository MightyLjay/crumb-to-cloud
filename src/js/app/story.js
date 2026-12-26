/* ---------- Story: the first part of a lesson ---------- */
// ls.step is the beat, ls.did what the learner did in it (null: nothing yet, 0: the button, or the number of what they picked), ls.on what is on the floor now.
const showing=()=>!!ls&&ls.kind==='show',calm=()=>ls?showing():!G.full; // calm: the picture fills the screen, with one card under it
const beat=()=>STORIES[ls.i][ls.step],lastBeat=()=>ls.step===STORIES[ls.i].length-1,walking=()=>showing()&&!!beat().walk;
const deed=(b,d)=>d==null?null:b.pick?b.pick[d]:b.act||null,did=()=>deed(beat(),ls.did);
const waiting=()=>{const b=beat(),a=did();return b.act&&!a||b.pick&&!(a&&a.ok)}; // the learner still has to do something
// What the floor looks like in a beat: everything that happened until then, one thing after another. So Back and a reload end up in the same place.
function stateAt(i,j,d){
 const S={as:'try',k:{...LESSONS[i].k},tr:0,f:{},n:{},down:[],only:null};
 const add=x=>{
  if(!x)return;if(x.as&&x.as!==S.as)Object.assign(S,{as:x.as,f:{},n:{},down:[]});
  Object.assign(S.k,x.k);Object.assign(S.f,x.f);if(x.tr)S.tr=x.tr;for(const id in x.n)S.n[id]={...S.n[id],...x.n[id]};
  S.down=[...S.down.filter(id=>!(x.up||[]).includes(id)),...(x.down||[])];
 };
 STORIES[i].slice(0,j+1).forEach((b,q)=>{S.only=b.only||null;add(b);add(q<j?b.act||(b.pick||[]).find(p=>p.ok):deed(b,d))});
 return S;
}
// anew: start the model again instead of going on with it.
function playBeat(anew){
 const S=stateAt(ls.i,ls.step,ls.did),b=beat(),a=did(),was=ls.on,walks=walking(),key=JSON.stringify([S.as,S.k,S.n,S.only]);
 if(anew||!was||was.key!==key||walks||was.walks){
  ls.k={...S.k};buildLesson(!anew&&was&&was.as===S.as&&!walks&&!was.walks?'live':anew==='first'?'':'pop',S);
  for(const id in S.n)Object.assign(cur.N[id],S.n[id]);
 }
 setTraffic(S.tr||cur.def.traffic);if(!ls.crowd)ls.crowd=cur.traffic;Object.assign(cur.f,S.f);
 for(const n of cur.nodes){const d=S.down.includes(n.id);if(n.down!==d){n.down=d;if(!d)n.warm=1}}
 tick(cur,.001); // the scene sets how many there are of each part
 if(walks)for(const n of cur.nodes)n.util=n.pF=0;else if(!G.play)for(let i=0;i<40;i++)tick(cur,.1); // paused: go straight to how it ends up
 const w=b.walk||a&&a.walk;fly=w?walkOn(w):null;ls.on={key,as:S.as,walks};ls.at=waiting()&&b.act?b.act.on:null;
 fresh=true;placeSel();
 if(lastBeat()){readDone();doneLessons.add(ls.i);store('sal-done',[...doneLessons].join(','));if(!RM)for(const n of cur.nodes)hop(n)}
}
// One letter goes from part to part and says what it brings. After a short rest it starts again.
function walkOn(list,from=0){
 const T=[];for(const [path,word,kind] of list){const ids=path.split('>');let t=T[T.length-1];if(!t||t.ids[t.ids.length-1]!==ids[0])T.push(t={ids:[ids[0]],says:[]});for(const id of ids.slice(1)){t.ids.push(id);t.says.push([word,kind])}}
 const {ids,says}=T[from%T.length];return {ids,says,p:ids.map(restOf),to:ids[ids.length-1],t:0,dur:1.5*says.length,at:0,rest:.8,next:()=>walkOn(list,from+1)};
}
// d: the button was pressed, or one of the choices.
function doBeat(d=0){
 ls.did=d;if(!G.play&&!G.held)setPlay(true);playBeat();sel=null;renderPanel();announce(did().then);
}
// Back first takes away what you did in this beat, then goes to the one before.
function turnStory(d){
 const n=STORIES[ls.i].length;
 if(d<0&&ls.did!=null){ls.did=null;playBeat(true)}
 else if(ls.step+d>=0&&ls.step+d<n){ls.step+=d;ls.did=d<0&&!!(beat().act||beat().pick)?beat().pick?beat().pick.findIndex(p=>p.ok):0:null;playBeat(d<0)}
 else if(ls.step+d<0){if(ls.i)goLesson(ls.i-1,0,STORIES[ls.i-1].length-1);return}
 else{if(LESSONS[ls.i+1])goLesson(ls.i+1);else goBuild(0);return}
 sel=null;renderPanel();announce(lineOf());
}
const lineOf=()=>lastBeat()?LESSONS[ls.i].recap.key:did()?did().then:beat().say;
// A tap on the part that the button is about does the same as the button.
const tapStory=id=>{const b=beat();if(ls.did==null&&b.act&&b.act.on===id&&!sel){doBeat();return true}return false};

/* A crowd you can see: more groups of visitors behind the first one. */
const SPOTS=[[-2.7,1.6],[-2.7,-1.6],[-.3,-3.2],[-.3,3.2],[-5.1,0],[-3,-4.6]];
function gather(){
 let more=false;
 for(const n of cur.nodes){
  if(n.obj!=='people')continue;const r=calm()&&!walking()?cur.traffic/(showing()?ls.crowd:cur.base):0,want=n.k!=='client'?0:r>=8?6:r>=3?4:r>=1.6?3:0,v=n.v;if(v.crowd&&v.crowd.children.length===want||!v.crowd&&!want)continue;
  if(!v.crowd){v.crowd=new THREE.Group();v.g.add(v.crowd)}
  while(v.crowd.children.length>want)v.crowd.remove(v.crowd.children[v.crowd.children.length-1]);
  for(let i=v.crowd.children.length;i<want;i++){const me=new THREE.Mesh(compile(n.obj,n.k).geo,v.mat);me.castShadow=true;me.position.set(SPOTS[i][0],0,SPOTS[i][1]);me.rotation.y=(port?HP:0)+[.3,-.25,.2,-.3,.1,.35][i];me.scale.setScalar(RM?.8:.01);v.crowd.add(me)}
  more=true;shadowDirty=true;
 }
 if(more&&!moved)fit(450);
}
function stepCrowd(v,dt){if(v.crowd)for(const m of v.crowd.children)if(m.scale.x<.8){m.scale.setScalar(Math.min(.8,m.scale.x+dt*2.4));shadowDirty=true}}
