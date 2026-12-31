/* ---------- Simulation ---------- */
const G={play:!RM,speed:1,daily:false,auto:false};
let cur=null,stack=[],scId='web',sel=null,ls=null,bd=null;
const clockH=t=>(6+t/120*24)%24;
const pfOf=n=>n.pool?clamp(n.slack*(n.lat+n.bDE)/Math.max(n.lat+n.pDE,1e-6),.06,1):1;
// A worker that only takes jobs from a queue can't finish any while a part that every job needs is down. The jobs stay in the queue. Gives that part, or all of them if each job needs one of several and they're all down.
const stuckOn=n=>{
 if(n.q||!n.ins.length||!n.ins.every(e=>e.a.q))return null;const out=n.outs.filter(e=>e.kind!=='a'&&e.kind!=='r'),off=e=>e.b.down&&!e.b.bypass;
 const e=out.find(e=>off(e)&&((n.split&&n.split[e.b.id])??e.frac)>.999);return e?[e.b]:out.length&&out.every(off)?out.map(e=>e.b):null};
const asks=n=>n.k==='client'||n.d.t==='users'; // someone who sends requests, not a part of the system
const capOf=n=>n.down||stuckOn(n)?0:n.n*n.cap*n.capMul*pfOf(n);

function buildSim(def,base){
 const s={def,f:{},t:0,nodes:[],N:{},edges:[],tog:{},mul:{},timers:[],hist:[],histT:0,waits:new Float32Array(WINDOW).fill(-1),asked:0,wSum:0,wN:0,avg:0,seed:11,spikeEnd:-1,err:0,deg:0,lat:0,rate:0,Rs:0,maxF:1,base,traffic:base};
 (def.toggles||[]).forEach(t=>s.tog[t.id]=!!t.on);
 for(const d of def.nodes){
  const L=LIB[d.t]||LIB.int,g=k=>d[k]!==undefined?d[k]:L[k];
  const n={d,L,id:d.id,name:d.label||L.name,k:g('k'),sh:g('sh'),obj:g('obj'),like:d.obj&&!d.like?null:g('like'),n:d.n||1,n0:d.n||1,
   cap:d.cr!=null?d.cr*base:g('cap'),lat:g('lat'),hit0:g('hit'),bypass:!!g('bypass'),q:!!g('q'),pool:!!g('pool'),scal:!!g('scal'),slack:d.slack||1.6,inside:g('inside')||null,
   warm:1,down:false,fail:0,pending:[],respawn:[],look:0,capMul:1,latMul:1,extraIn:0,split:null,
   in:0,inS:0,served:0,drop:0,util:0,dem:0,E:0,DE:0,pDE:0,bDE:0,pF:0,low:0,bl:0,sr:0,capT:0,outs:[],ins:[]};
  n.hit=n.hit0;s.nodes.push(n);s.N[d.id]=n;
 }
 for(const n of s.nodes)for(const [to,frac,kind] of (n.d.o||[])){const b=s.N[to];const e={a:n,b,frac,kind:kind||'s',flow:0,bl:0,open:false,acc:Math.random()};n.outs.push(e);b.ins.push(e);s.edges.push(e)}
 const deg=new Map(s.nodes.map(n=>[n,n.ins.length]));const Q=s.nodes.filter(n=>!n.ins.length);s.topo=[];
 while(Q.length){const n=Q.shift();s.topo.push(n);for(const e of n.outs){deg.set(e.b,deg.get(e.b)-1);if(!deg.get(e.b))Q.push(e.b)}}
 s.rtopo=[...s.topo].reverse();
 for(const n of s.rtopo){let D=0;for(const e of n.outs){if(e.kind==='a'||e.kind==='r')continue;const f=e.kind==='m'?1-(n.hit||0):e.frac;D+=f*(e.b.lat+e.b.bDE)}n.bDE=D;n.pDE=D;n.E=n.lat+D}
 return s;
}

/* How long single visitors wait. The flow above only knows averages. So every tick, 300 simulated requests walk through the same model, one by one. */
const PER_TICK=300,WINDOW=PER_TICK*30; // the last 3 seconds count
const rnd=s=>(s.seed=s.seed*16807%2147483647)/2147483647;
// Where a part sends its requests during this tick. A request goes to one of them if there's at most one call for each request. Otherwise parts of the same kind take turns, and different kinds are asked one after the other.
function planOf(n){
 if(n.q||!(n.served>0))return null;
 const kinds=new Map();let open=0,sum=0;
 for(const e of n.outs){
  if(e.kind==='a'||e.kind==='r')continue;if(e.open){open+=2;continue}
  const f=e.flow/n.served/(e.thru||1)/(e.tries||1),t=e.b.d.t;if(f>0){sum+=f;if(!kinds.has(t))kinds.set(t,[]);kinds.get(t).push([f,e])}
 }
 return {open,kinds:(sum<=1.001?[[...kinds.values()].flat()]:[...kinds.values()]).map(l=>({l,turns:l.reduce((a,x)=>a+x[0],0)<=1.001}))};
}
// One request. It takes a random way along the connections, as often as the flow does. Gives how long it took in ms, or null when it got no answer.
function walk(s){
 let all=0,at=null;for(const [id,sh,abs] of s.def.entry)if(!abs)all+=sh*(s.mul[id]??1);
 let r=rnd(s)*all;for(const [id,sh,abs] of s.def.entry)if(!abs){at=s.N[id];if((r-=sh*(s.mul[id]??1))<=0)break}
 return at&&at.in>0?call(s,{b:at}):null;
}
const refused=n=>{const come=n.in-n.cut;return come>0?n.drop/come:0}; // the share a part turns away because it's full or down
// The share of requests that come out of a part with an answer, counting everything it still has to ask. The same way as visit below, but exact.
function chance(n){
 const come=n.in-n.cut;let p=come>0?1-n.drop/come:1;if(!n.plan)return p;
 for(const {l,turns} of n.plan.kinds){
  const one=e=>{const q=refused(e.b),ok=(1-(e.no||0))*e.b.okP;return e.tries&&q<1?ok/(1-q)*(1-q**3):ok};
  if(turns)p*=1-l.reduce((a,[f,e])=>a+f*(1-one(e)),0);else for(const [f,e] of l)p*=one(e)**Math.floor(f)*(1-f%1*(1-one(e)));
 }
 return p;
}
// One call to another part. With retries on, a part that turns it away is asked up to three times.
function call(s,e){
 if(e.no&&rnd(s)<e.no)return null;
 const q=refused(e.b);for(let left=e.tries?3:1;left--;)if(!(q>0&&rnd(s)<q))return visit(s,e.b);
 return null;
}
// What happens to a request once a part has let it in.
function visit(s,n){
 let ms=0;
 if(!n.down){
  // The work itself varies a bit. Then there's the wait in line: nobody waits at an empty part, and at a busy one the wait gets long, and very different from one visitor to the next (as in an M/M/1 queue).
  const u=Math.min(n.util,.95),z=Math.sqrt(-2*Math.log(rnd(s)))*Math.cos(6.2832*rnd(s)),work=n.lat*n.latMul;
  ms=work*Math.exp(.4*z-.08);if(!n.q&&rnd(s)<u)ms-=work/(1-u)*Math.log(rnd(s));if(!n.q&&n.util>1)ms*=Math.min(1+(n.util-1)*2,6);
 }
 if(!n.plan)return ms;ms+=n.plan.open;
 for(const {l,turns} of n.plan.kinds){
  let r=turns?rnd(s):0;
  for(const [f,e] of l){
   if(turns&&r>=f){r-=f;continue}
   for(let times=turns?1:Math.floor(f)+(rnd(s)<f%1?1:0);times>0;times--){const x=call(s,e);if(x==null)return null;ms+=x}
   if(turns)break;
  }
 }
 return Math.min(ms,3e4);
}
// Sends count requests. The window keeps every request, also the ones without an answer (-1), so it always covers the same time.
function sample(s,count){
 for(let i=count;i--;){
  const at=s.asked++%WINDOW,old=s.waits[at];if(old>=0){s.wSum-=old;s.wN--}
  s.waits[at]=walk(s)??-1;if(s.waits[at]>=0){s.wSum+=s.waits[at];s.wN++}
 }
 s.avg=s.wN?s.wSum/s.wN:0;
}
const keepWaits=(s,old)=>{if(G.play)for(const k of ['waits','asked','wSum','wN','avg'])s[k]=old[k]}; // the model changed a little: the numbers move on from where they were
// The visitors in the window who got an answer, sorted from fast to slow: {n, avg, p50, p95, p99, row: 100 of them to draw}.
function waitsOf(s){
 const all=Math.min(s.asked,WINDOW),n=s.wN,none=all-n;if(all<1000||n<100)return null;
 const a=s.waits.slice(0,all).sort(),p=q=>a[none+Math.ceil(n*q/100)-1]; // the ones without an answer come first
 return {n,avg:s.avg,p50:p(50),p95:p(95),p99:p(99),row:Array.from({length:100},(_,i)=>p(i<99?i+1:99.5))}; // the last one stands for the slowest 1 in 100
}

// Where a cache gets its copies from (null: nothing here says). New ones only come while one of these answers. Copies live for n.life seconds; without it, longer than anyone watches. Build says it for each database (n.own).
const sourceOf=(s,n)=>{if(n.src)return n.src.map(id=>s.N[id]);const l=n.outs.filter(e=>e.kind==='m').map(e=>e.b);return l.length?l:null};
function tick(s,dt){
 s.t+=dt;
 s.timers=s.timers.filter(x=>{if(s.t>=x.end){x.off(s);return false}return true});
 if(s.def.hook)s.def.hook(s,dt);
 for(const n of s.nodes){
  if(n.pending.length){const r=n.pending.filter(t=>t<=s.t).length;if(r){n.pending=n.pending.filter(t=>t>s.t);n.n=Math.min(16,n.n+r);log(`${n.name}: ${r} new instance${r>1?'s':''} ready, ${n.n} in total`)}}
  if(n.respawn.length){const r=n.respawn.filter(t=>t<=s.t).length;if(r){n.respawn=n.respawn.filter(t=>t>s.t);n.n+=r;log(`Kubernetes replaced the crashed pod in ${n.name}`)}}
  if(n.hit0!=null&&!n.down){
   const mute=l=>l.every(b=>b.down||b.okP===0),next=(w,dry)=>!dry?Math.min(1,w+dt/25):n.fresh?0:n.life?Math.max(0,w-dt/n.life):w; // n.fresh: it was put there just now, so it has no copies yet
   if(n.own){
    // Several databases: when one of them breaks, only the copies of its own customers run out.
    const of={};n.short=[];
    if(n.per&&n.per.all===n.warm)for(const db in n.per.of)if(!n.own.some(([id])=>id===db))of[db]=next(n.per.of[db],true); // no server asks this one now
    for(const [db,l] of n.own){const dry=mute(l.map(id=>s.N[id]));if(dry)n.short.push(db);of[db]=next(warmFor(n,db),dry)}
    const all=n.own.length?n.own.map(([db])=>of[db]):Object.values(of);n.dry=n.short.length===n.own.length;n.warm=all.length?all.reduce((a,w)=>a+w,0)/all.length:next(n.warm,true);n.per={of,all:n.warm};
   }else{const from=sourceOf(s,n);n.dry=!!from&&mute(from);n.warm=next(n.warm,n.dry)}
   n.fresh=false;
  }
 }
 let m=1;
 if(G.daily)m=.3+.7*(.5-.5*Math.cos(2*Math.PI*(clockH(s.t)-4)/24));
 if(s.spikeEnd>s.t){const left=s.spikeEnd-s.t;m*=1+4*clamp(Math.min((15-left)/2,left/2),0,1)}
 s.rate=s.traffic*m;
 for(const n of s.nodes){n.in=n.extraIn;n.inS=0;n.dem=0}
 let Rs=0,deg=0;
 for(const [id,sh,abs] of s.def.entry){const n=s.N[id],mu=s.mul[id]??1;if(abs)n.in+=abs*mu;else{const r=s.rate*sh*mu;n.in+=r;n.inS+=r;Rs+=r}}
 for(const n of s.topo){
  // e.no: the share of this sender's requests that the part refuses, such as a rate limiter does.
  let cut=0,cutS=0;if(!n.down)for(const e of n.ins)if(e.no){cut+=e.flow*e.no;cutS+=e.flow*e.no*e.a.sr}
  n.cut=cut;n.cutS=cutS;const come=n.in-cut,sr=come>0?(n.inS-cutS)/come:0;n.sr=sr;
  if(n.q){
   n.capT=Infinity;
   if(n.down){n.drop=n.in;n.served=0;n.util=0;for(const e of n.outs)e.flow=0;continue}
   let tot=0,pres=0;
   for(const e of n.outs){const want=n.in*e.frac,c=capOf(e.b),out=Math.min(want+e.bl/dt,c);e.bl=Math.max(0,e.bl+(want-out)*dt);if(e.bl>5e6)e.bl=5e6;e.flow=out;e.b.in+=out;e.b.dem+=want+e.bl/20;tot+=e.bl;pres=Math.max(pres,c>0?(want+e.bl/20)/c:(want>0||e.bl>0?9:0))}
   n.bl=tot;n.served=n.in;n.drop=0;n.util=pres;continue;
  }
  let served,pass=false;
  if(n.down){n.capT=0;n.util=0;if(n.bypass){served=n.in;pass=true}else served=0}
  else{n.capT=capOf(n);served=Math.min(come,n.capT);n.util=n.capT>0?Math.max(n.in,n.dem)/n.capT:0}
  let alive=0;if(n.d.bal)for(const e of n.outs)if(!e.b.down)alive+=e.frac;
  if(n.d.bal&&!alive)served=0;
  if(n.fail)served*=1-n.fail; // the program itself answers with an error
  n.served=served;n.drop=come-served;let thru=1; // serial: it asks its parts one after the other, so a request that failed at the first never gets to the second
  for(const e of n.outs){
   let f=e.frac;
   if(n.split&&n.split[e.b.id]!=null)f=n.split[e.b.id];
   if(e.kind==='m')f=pass?1:1-n.hit*n.warm;
   if(n.d.bal)f=e.b.down?0:e.frac/alive;
   let flow=served*f;const sync=e.kind!=='a'&&e.kind!=='r';
   if(e.kind==='cb'){ // a circuit breaker opens when calls get slow or most of them fail, and tries again 3 seconds after that ends
    const b=e.b;if(!s.tog.cb)e.open=false;else if(b.down||b.E>900||b.pF>.5){e.open=true;e.at=s.t}else if(e.open&&b.E<400&&s.t-e.at>3)e.open=false;
    if(e.open){deg+=flow*sr;flow=0}
   }
   if(sync&&s.tog.rt){const q=e.b.pF;e.tries=1+q+q*q;flow*=e.tries}else e.tries=0; // how often a call is made on average, if it's turned away with chance q
   if(n.d.serial){flow*=e.thru=thru;if(sync)thru*=e.b.okP??1}
   const more=e.more=n.d.first===e.b.id?cut:0; // first: asked about every request, also the ones that are refused after that
   e.flow=flow;e.b.in+=flow+more;if(sync)e.b.inS+=flow*sr+(more&&cutS);
  }
 }
 for(const n of s.rtopo){
  let own=0,D=0;
  if(n.q)own=n.lat;
  else if(!n.down){const u=n.util;own=n.lat*n.latMul/(1-Math.min(u,.95));if(u>1)own*=Math.min(1+(u-1)*2,6)}
  if(!n.q)for(const e of n.outs){if(e.kind==='a'||e.kind==='r')continue;if(e.open){D+=n.served>0?2:0;continue}const f=n.served>0?e.flow/n.served:0;D+=f*Math.min(e.b.E,1e4)}
  n.DE=D;n.E=Math.min(own+D,3e4);n.pDE=n.pDE*.9+D*.1;n.pF=n.in>0?n.drop/n.in:0;n.plan=planOf(n);n.okP=chance(n);
 }
 s.Rs=Rs;s.deg=Rs>0?clamp(deg/Rs,0,1):0;
 let lw=0,ls=0,ok=0;for(const [id,sh,abs] of s.def.entry)if(!abs){const w=sh*(s.mul[id]??1);lw+=w;ls+=w*s.N[id].E;ok+=w*s.N[id].okP}
 s.lat=lw?ls/lw:0;s.err=Rs>0?clamp(1-ok/lw,0,1):0;
 let mf=1;for(const e of s.edges)mf=Math.max(mf,e.flow+(e.more||0));s.maxF=mf;
 if(G.auto)for(const n of s.nodes){
  if(!n.scal||n.down)continue;const u=n.util;
  if(u>.75&&s.t>=n.look){n.look=s.t+2;const add=Math.min(16,Math.ceil(n.n*u/.6))-n.n-n.pending.length;if(add>0){for(let i=0;i<add;i++)n.pending.push(s.t+8);log(`${n.name}: ${add} more in about 8 s`)}}
  if(u<.3&&n.n>n.n0){n.low+=dt;if(n.low>15){n.n--;n.low=0;log(`${n.name} scaled in to ${n.n}`)}}else n.low=0;
 }
 sample(s,Math.round(PER_TICK*Math.min(1,dt*10)));
 s.histT+=dt;if(s.histT>=.5){s.histT=0;s.hist.push([s.avg,s.err]);if(s.hist.length>120)s.hist.shift()}
}
