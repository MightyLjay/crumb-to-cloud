/* ---------- Build your own system: parts, rules and challenges ---------- */
// A design is {parts:[{id,t,x,z,n}], links:[[from,to]]}. Everything it does comes out of tick(): this file only says where each kind of request goes.
// to: what a part may send requests to. price: coins a day. x, z: where a new one lands. many: how many can stand in one spot.
const KIT={
 users:{to:['cdn','lb','app']},
 cdn:{price:5,to:['lb','app'],x:-7.5,more:{hit:.95}},
 lb:{price:5,to:['app'],x:-3.5,more:{bal:true}},
 app:{price:10,to:['cache','db','replica','queue','notify'],x:1.5,many:16},
 cache:{price:8,to:[],x:7.5,z:-4.5,more:{hit:.9}},
 db:{price:20,to:['replica'],x:7.5},
 replica:{price:20,to:[],x:13,many:6,more:{label:'Replica'}},
 queue:{price:2,to:['worker'],x:1.5,z:5},
 worker:{price:3,to:['notify'],x:7.5,z:5,many:8,more:{label:'Worker',cap:400}},
 notify:{price:0,to:[],x:13,z:5}
};
const BOARD={x0:-15,x1:17,z0:-10,z1:10,gap:3.4,max:24}; // the floor you build on, how close two parts may stand, and how many fit
// The part of the floor to look at: all the parts, with some room to add more.
const yard=d=>{const v=(k,m,a)=>m(a,...d.parts.map(p=>p[k]+(a<0?-1.7:1.7)));return {x0:v('x',Math.min,-12.7),x1:v('x',Math.max,10),z0:v('z',Math.min,-5),z1:v('z',Math.max,5)}};
// The free spot closest to where you want a part.
function spotFor(d,x,z,not,gap=BOARD.gap){
 const free=(x,z)=>x>=BOARD.x0&&x<=BOARD.x1&&z>=BOARD.z0&&z<=BOARD.z1&&d.parts.every(p=>p.id===not||Math.hypot(p.x-x,p.z-z)>=gap);let best=null,far=1e9;
 x=clamp(Math.round(x*2)/2,BOARD.x0,BOARD.x1);z=clamp(Math.round(z*2)/2,BOARD.z0,BOARD.z1);if(free(x,z))return {x,z};
 for(let a=BOARD.x0;a<=BOARD.x1;a+=.5)for(let b=BOARD.z0;b<=BOARD.z1;b+=.5){const f=Math.hypot((a-x)*1.6,b-z);if(f<far&&free(a,b)){far=f;best={x:a,z:b}}} // sideways first: requests flow along x
 return best;
}
// Reads a design from storage. Anything that isn't a proper design gives null.
function readDesign(o){
 if(!o||!Array.isArray(o.parts)||!Array.isArray(o.links))return null;const d={parts:[],links:[]},num=(v,a,b)=>Number.isFinite(v)?clamp(v,a,b):0;
 for(const p of o.parts.slice(0,BOARD.max)){
  if(!p||typeof p.id!=='string'||!/^(u|p\d{1,4})$/.test(p.id)||!Object.hasOwn(KIT,p.t)||(p.id==='u')!==(p.t==='users')||d.parts.some(q=>q.id===p.id))continue;
  const n=KIT[p.t].many?Math.round(num(p.n,1,KIT[p.t].many))||1:1,at=spotFor(d,num(p.x,BOARD.x0,BOARD.x1),num(p.z,BOARD.z0,BOARD.z1));if(at)d.parts.push({id:p.id,t:p.t,...at,...(n>1?{n}:null)});
 }
 if(!d.parts.some(p=>p.id==='u'))return null;
 for(const l of o.links){if(!Array.isArray(l)||!typeIn(d,l[0])||!typeIn(d,l[1]))continue;const r=pair(d,l[0],l[1]);if(Array.isArray(r)&&r[0]===l[0]&&!linked(d,...r))d.links.push(r)}
 return d;
}
const linked=(d,a,b)=>d.links.some(l=>l[0]===a&&l[1]===b);
// What visitors ask for: photos, pages (which read from the database) and orders (which write to it, and send an email).
const MIX={photo:.5,read:.4,order:.1},TAKEOVER=3; // seconds before a replica takes over from a broken database
// How full a cache is with the copies of one database. n.per keeps that apart, for as long as nothing else changed n.warm.
const warmFor=(n,db)=>n.per&&n.per.all===n.warm&&n.per.of[db]!=null?n.per.of[db]:n.warm;
const typeIn=(d,id)=>(d.parts.find(p=>p.id===id)||{}).t;
const low=x=>x.replace(/^(?!CDN)./,c=>c.toLowerCase()); // a name in the middle of a sentence
const nameIn=(d,p)=>{const own=(KIT[p.t].more||{}).label||EASY[p.t].label,like=d.parts.filter(q=>q.t===p.t);return like.length>1?`${own} ${like.indexOf(p)+1}`:own};
const costOf=d=>d.parts.reduce((a,p)=>a+(KIT[p.t].price||0)*(p.n||1),0);
// Joins two parts. The order you pick them in doesn't matter: requests only ever go one way. Gives [from, to], or the reason why not.
function pair(d,a,b){
 const A=typeIn(d,a),B=typeIn(d,b);
 if(a===b)return 'Pick another part to connect it with.';
 if(KIT[A].to.includes(B))return [a,b];if(KIT[B].to.includes(A))return [b,a];
 return WHYNOT[`${A} ${B}`]||WHYNOT[`${B} ${A}`]||(A===B?`Two of these have nothing to tell each other.`:`${EASY[A].label} and ${low(EASY[B].label)} have nothing to tell each other. A server usually sits in between.`);
}
const WHYNOT={
 'users db':'Visitors never talk to the database directly, or anyone could read everything. Put a server in between.',
 'users cache':'Only your servers use the cache. Connect the visitors to a server.',
 'users replica':'Visitors never talk to a database directly. Put a server in between.',
 'users queue':'Visitors talk to a server, and the server puts jobs on the queue.',
 'users worker':'Workers only take jobs from a queue. Visitors never see them.',
 'users notify':'Your servers send the emails, not the visitors.',
 'lb db':'A load balancer only passes requests on. Asking a database is a server’s job.',
 'lb cache':'A load balancer only passes requests on. A server looks things up in the cache.',
 'lb lb':'One load balancer is enough on this path. A second one is useful as a spare: connect the visitors to both.',
 'app app':'These servers don’t need each other. Put a load balancer in front, and they share the work.',
 'worker db':'Many real workers use a database. These only send emails, so they don’t need one.',
 'app worker':'The server doesn’t call the worker. It puts a job on a queue, and the worker takes it from there.',
 'cache db':'The cache never asks the database itself. The server looks in the cache first, and asks the database when it isn’t there.',
 'cache replica':'The cache never asks a database itself. The server does, when the cache has no copy.',
 'db db':'Two databases don’t copy each other. For a copy, add a replica. Connected to the same server, each keeps half of the customers.',
 'queue notify':'A queue only keeps jobs. A worker takes them out and does them.',
 'queue db':'A queue only keeps jobs. Your server saves the order, and then adds the job.',
 'db notify':'A database doesn’t send anything. Your servers or workers send the emails.'
};
const sceneOf=(d,traffic)=>({traffic,entry:[['u',1]],yard:yard(d),hook:(s,dt)=>{if(s.test)stepTest(s.test,s,dt);route(s,dt)},
 nodes:d.parts.map(p=>nd(p.id,p.t,p.x,p.z,d.links.filter(l=>l[0]===p.id).map(l=>[l[1],1,p.t==='app'&&typeIn(d,l[1])==='queue'?'a':p.t==='db'?'r':'s']),{...KIT[p.t].more,label:nameIn(d,p),n:p.n||1,inside:null}))});
// Decides, for every part, which share of its requests goes where. T holds how much of each kind reaches a part, for one request from outside.
function route(s,dt){
 const T=new Map(s.nodes.map(n=>[n,{photo:0,read:0,order:0,copy:0,mail:0}])),is=(n,t)=>n.d.t===t,off=s.f.off=s.f.off||{};
 for(const n of s.nodes){
  Object.assign(n,{split:{},fail:0,note:'',say:'',flag:false,miss:null,capMul:1,direct:0,spare:null});off[n.id]=n.down?(off[n.id]||0)+dt:0;for(const e of n.outs)n.split[e.b.id]=0;
  if(n.hurt){n.flag=true;n.note=`${n.hurt} broken`;n.say=`${n.hurt} of ${n.n+n.hurt} is broken.`}
 }
 // A replica only has what it copied while the database worked. got: {replica: {database: 1}}. What is on the floor at the start has been copying all along.
 const all=!s.f.got,got=s.f.got=s.f.got||{},has=(r,db)=>!!(got[r.id]&&got[r.id][db.id]);
 for(const db of s.nodes)if(is(db,'db')&&(all||!db.down))for(const e of db.outs)if(all||!e.b.down)(got[e.b.id]=got[e.b.id]||{})[db.id]=1;
 const joins=(db,r)=>db.outs.some(e=>e.b===r),filled=r=>r.ins.some(e=>is(e.a,'db')&&has(r,e.a));
 // The replica that takes over from a broken database: the one that most servers can reach.
 const reach=r=>r.ins.filter(e=>is(e.a,'app')).length,lead=db=>off[db.id]>TAKEOVER?db.outs.map(e=>e.b).filter(r=>!r.down&&has(r,db)).sort((a,b)=>reach(b)-reach(a))[0]||null:null;
 // The copies in a cache last a minute, as in lesson 3, and new ones only come while its servers can ask a database.
 // n.own: whose customers it keeps copies of, and which parts can still make new ones: [[database, [parts]]].
 const owners=n=>{const apps=n.ins.map(e=>e.a).filter(a=>!a.down),m=new Map();for(const b of apps.flatMap(a=>a.outs.map(e=>e.b))){for(const db of is(b,'db')?[b]:is(b,'replica')?b.ins.map(e=>e.a).filter(a=>is(a,'db')&&has(b,a)):[])m.set(db.id,(m.get(db.id)||new Set()).add(b.id))}return [...m].map(([id,l])=>[id,[...l]])};
 for(const n of s.nodes)if(is(n,'cache')){n.life=60;n.own=n.ins.length?owners(n):null;if(all&&n.own&&!n.own.length)n.warm=0}else if(is(n,'cdn')){const list=['lb','app'].flatMap(t=>n.outs.map(e=>e.b).filter(b=>is(b,t))),to=list.find(b=>!b.down)||list[0];n.src=to?[to.id]:[]} // the one part it asks, as in door()

 for(const n of s.topo){
  const t=T.get(n),tot=t.photo+t.read+t.order+t.copy+t.mail,kept=n.down?n.bypass?1:0:n.capT>0&&n.in>0?Math.min(1,n.capT/n.in):1;
  const outs=k=>n.outs.filter(e=>is(e.b,k)),works=list=>{const up=list.filter(e=>!e.b.down);return up.length?up:list},sent=[];
  const send=(e,kind,amount)=>sent.push([e,kind,amount]),spread=(list,kind,amount)=>{const all=list.reduce((a,e)=>a+e.b.n,0);for(const e of list)send(e,kind,amount*e.b.n/all)};
  // Visitors know one address, and the CDN does too. It leads to one part: the others are spares, for when that one breaks.
  const door=what=>{
   const list=['cdn','lb','app'].flatMap(outs),to=works(list)[0];if(!to)return false;
   if(what.photo+what.read+what.order>0)list.forEach((e,i)=>{if(e!==to)(e.b.spare=e.b.spare||[]).push(list.slice(0,i).map(x=>x.b).filter(x=>!x.down))});for(const k of ['photo','read','order'])send(to,k,what[k]);if(is(to.b,'app'))to.b.direct+=what.photo+what.read+what.order;return true};
  let lost=0;
  if(is(n,'users')){for(const k in MIX)t[k]=MIX[k];if(!door(t)){lost=1;n.miss='alone'}}
  else if(is(n,'cdn')){const left=t.photo*(n.down?1:1-n.hit*n.warm);if(!door({...t,photo:left})){lost=left+t.read+t.order;n.miss='nowhere'}}
  else if(is(n,'lb')){for(const e of n.outs)e.frac=e.b.n;for(const k of ['photo','read','order'])spread(works(n.outs),k,t[k]);if(!n.outs.length)n.miss='noservers';else if(n.outs.every(e=>e.b.down))n.miss='alldown'}
  else if(is(n,'app')){
   // What comes in through a load balancer is shared out. What comes in directly lands on one server.
   if(n.n>1&&n.direct>0){n.capMul=tot/(n.n*n.direct+tot-n.direct);n.flag=true;const all=n.direct>tot*.999;n.note=all?`only 1 of ${n.n} works`:'uneven';n.say=all?`Only 1 of ${n.n} works, because visitors know one address.`:'Some visitors come in past the load balancer, and they all land on the same server.'}
   const caches=outs('cache'),dbs=outs('db'),reps=outs('replica').filter(e=>!e.b.down),homes=dbs.length?dbs.map(e=>e.b):[...new Set(reps.flatMap(e=>e.b.ins.map(x=>x.a).filter(a=>is(a,'db')&&has(e.b,a))))];let safe=0;const left=db=>caches.length?caches.reduce((a,e)=>a+t.read*e.b.n/caches.length*(e.b.down?1:1-e.b.hit*warmFor(e.b,db.id)),0):t.read;
   if(caches.length)spread(caches,'read',t.read);
   // Each database has its own customers, and a replica only knows those of the databases it copies.
   for(const db of homes){const own=reps.filter(e=>has(e.b,db)&&joins(db,e.b));spread(own.length?own:dbs.filter(e=>e.b===db),'read',left(db)/homes.length)}
   if(!homes.length){lost+=left({});n.miss='nodata'}
   for(const e of dbs){const to=e.b.down&&lead(e.b),alt=to&&n.outs.find(x=>x.b===to)||e;send(alt,'order',t.order/dbs.length);if(!alt.b.down)safe+=(1-(alt.b.pF||0))/dbs.length}
   if(!dbs.length){lost+=t.order;n.miss=homes.length?'readonly':'nodata'}
   const q=outs('queue'),m=outs('notify'),mail=t.order*safe;if(q.length)spread(works(q),'mail',mail);else if(m.length)spread(works(m),'mail',mail); // no email for an order that wasn’t saved
  }
  else if(is(n,'db')){for(const e of n.outs)send(e,'copy',t.order)}
  else if(is(n,'replica')){if(!n.ins.some(e=>is(e.a,'db'))){n.fail=1;n.old=Object.keys(got[n.id]||{}).length>0;n.note=n.old?'old copy':'no data';n.say=n.old?'It only has an old copy, because no database sends it new orders. So nobody reads from it.':'It’s empty, because no database copies its data to it.'}else if(!filled(n)){n.fail=1;n.note='no data';n.say='It’s empty: the database broke before it could copy anything.'}else if(reach(n)&&n.ins.some(e=>is(e.a,'db')&&e.a.down&&lead(e.a)===n)){n.note='took over';n.say='It took over from the broken database.'}else{const no=n.ins.filter(e=>is(e.a,'db')&&!has(n,e.a)).map(e=>e.a);if(no.length)n.say=`It has nothing from ${no.map(x=>low(x.name)).join(' and ')}, which broke before it could copy anything.`}}
  else if(is(n,'queue')){const w=works(n.outs),all=w.reduce((a,e)=>a+e.b.n,0);for(const e of n.outs)e.frac=w.includes(e)?e.b.n/all:0;for(const e of w)send(e,'mail',t.mail*e.b.n/all);if(!n.outs.length){n.flag=true;n.note='nobody takes jobs out';n.say='Nobody takes the jobs out.';n.miss='noworker'}}
  else if(is(n,'worker')){if(!n.outs.length){n.fail=1;n.note='can’t send emails';n.say='It has no way to send an email.';n.miss='nomail'}else spread(works(n.outs),'mail',t.mail)}
  if(tot)n.spare=null;if(n.spare&&!n.down&&!n.hurt){n.note='spare';const the=x=>(/\d$/.test(x.name)?'':'the ')+low(x.name);n.say=`A spare: it takes over when ${[...new Set(n.spare.map(g=>g.length>1?g.map(the).join(' and ')+' are broken':the(g[0])+' breaks'))].join(', or when ')}.`+(is(n,'app')?' With a load balancer in front, both work.':'')}
  if(tot||is(n,'users')){
   const all=is(n,'users')?1:tot;if(lost)n.fail=Math.min(1,lost/all);
   for(const [e,kind,amount] of sent){n.split[e.b.id]+=n.fail<1?amount/all/(1-n.fail):0;T.get(e.b)[kind]+=amount*kept}
  }
 }
 s.f.mix=T;s.f.lead=lead;s.f.has=has;
}
// What is going wrong, worst first: {id: the part, t: what happens, fix: what could help}. Read from the simulation, never from the design alone.
const NAMED={cdn:/CDN/,lb:/load balancer/,cache:/cache/,replica:/replica/i,queue:/queue/};
const many=v=>v<1000?fmt(v):Number(v.toPrecision(2)).toLocaleString('en-US'); // in a sentence: 1,800 instead of 1.8k
function troubles(s){
 const has=t=>!s.def.kit||s.def.kit.includes(t)||s.nodes.some(n=>n.d.t===t),fits=x=>Object.keys(NAMED).every(t=>!NAMED[t].test(x)||has(t)); // never suggest a part this challenge doesn't have
 const out=[],add=(n,lost,t,fix)=>out.push({id:n.id,lost,t,fix:(fix||'').replace(/\. /g,'.\n').split('\n').filter(fits).join(' ')}),is=(n,t)=>n.d.t===t,to=(n,t)=>n.outs.filter(e=>is(e.b,t)).map(e=>e.b),the=n=>(/\d$/.test(n.name)?'':'the ')+low(n.name),cap=x=>x.replace(/^./,c=>c.toUpperCase());
 // The part that could help may be there already, without the connection it needs. Then that connection is the advice.
 const some=t=>s.nodes.some(n=>is(n,t)),onlyOrders=n=>{const m=s.f.mix.get(n),all=m.read+m.order;return all>0&&n.in*m.order/all>n.capT};
 const list=l=>l.map(the).join(' and '),joined=(a,b)=>a.outs.some(e=>e.b===b),queue=s.nodes.find(x=>is(x,'queue')&&!x.down);
 const twin=(n,from)=>{const x=s.nodes.find(x=>x!==n&&x.d.t===n.d.t&&!x.down&&from.some(f=>!joined(f,x)));return x?`Connect ${list(from.filter(f=>!joined(f,x)))} to ${the(x)} too.`:''};
 // The first part of these kinds that can take visitors further.
 const entry=(...kinds)=>{const all=kinds.flatMap(t=>s.nodes.filter(x=>is(x,t)&&!x.down));return all.find(x=>x.outs.length)||all[all.length-1]};
 const senders=n=>n.ins.filter(e=>e.flow>0).map(e=>e.a),servers=s.nodes.filter(x=>is(x,'app')&&x.in>0&&!x.down);
 const front=n=>{ // a load balancer for a part that visitors, or the CDN, reach directly
  const lb=s.nodes.find(x=>is(x,'lb')&&!x.down),f=senders(n).find(a=>is(a,'users')||is(a,'cdn'));if(!lb||!f)return '';
  return [joined(f,lb)?'':`Connect ${the(f)} to ${the(lb)}.`,joined(lb,n)?'':`Connect ${the(lb)} to ${the(n)}.`].filter(Boolean).join(' ')};
 const rescue=n=>{ // how a replica can take over from this database. After a test, the next change repairs what broke, so then a new replica still gets its copy
  const up=s.nodes.filter(x=>is(x,'replica')&&!x.down),fed=up.find(r=>joined(n,r)&&(s.test||s.f.has(r,n))),r=fed||up.find(r=>s.f.has(r,n))||up.find(r=>joined(n,r))||up[0],kept=!!r&&s.f.has(r,n),first=s.test||kept?'':`Repair ${the(n)} first: a replica can’t copy from a broken database. `;if(!r)return first?`${first}With a replica that’s connected to ${the(n)} and to your servers, the shop survives the next time.`:'A replica can take over, if your servers are connected to it too.';
  const far=n.ins.map(e=>e.a).filter(a=>is(a,'app')&&!joined(a,r));
  return first+[joined(n,r)?'':`Connect ${the(n)} to ${the(r)}${kept&&!s.test?', which still has a copy of its data.':', so it gets a copy of the data.'}`,far.length?`Connect ${list(far)} to ${the(r)}, so it can take over.`:''].filter(Boolean).join(' ')||(first?'':'A replica takes over in a few seconds.')};
 const help=n=>{
  if(is(n,'app')){
   const lb=front(n);if(n.direct&&s.nodes.some(x=>x!==n&&is(x,'app')&&x.spare))return `${lb||'Put a load balancer in front of all your servers.'} Visitors know one address, and it leads to ${the(n)}.`;
   const other=twin(n,senders(n).filter(a=>is(a,'lb'))),cdns=s.nodes.filter(x=>is(x,'cdn'));if(other)return other;
   return `${lb?`${lb} Then more servers can share the work.`:'More servers behind a load balancer share the work.'}${!cdns.length?' A CDN takes the photos away from your servers.':cdns.some(x=>x.ins.length)?'':' Connect the visitors to your CDN, and it takes the photos away from your servers.'}`}
  if(is(n,'replica')||is(n,'db')&&n.in>0&&!onlyOrders(n))for(const t of ['cache','replica']){
   const x=s.nodes.find(x=>is(x,t)&&!x.down),far=x&&servers.filter(a=>!joined(a,x));
   if(x&&x!==n&&far.length)return `Connect ${far.length===servers.length?'your servers':list(far)} to ${the(x)}${far.length===servers.length?'':' too'}: it can answer ${t==='cache'?'the popular reads':'reads'}.`}
  if(is(n,'db')&&n.in>0&&!onlyOrders(n)){const r=s.nodes.find(x=>is(x,'replica')&&!x.down&&!joined(n,x));if(r&&!to(n,'replica').some(x=>!x.down))return `Connect ${the(n)} to ${the(r)}: then that can answer reads too.`}
  if(is(n,'replica'))return 'Add another replica, or put a cache in front.';if(is(n,'notify'))return 'Send fewer emails at once, with a queue.';if(!is(n,'db'))return '';
  if(onlyOrders(n))return 'Add a second database, to share the orders. Replicas can’t help: they only answer reads.';
  return n.ins.some(e=>is(e.a,'app')&&to(e.a,'cache').length)?'Replicas can answer the reads that are left.':`Take reads away from ${the(n)}: a cache answers the popular ones, and replicas can answer the rest.`};
 for(const n of s.nodes){
  const lost=n.drop*(n.sr||0),on=n.in>0;
  if(n.miss==='alone')add(n,1e9,'Visitors have nowhere to go yet.',entry('cdn','lb','app')?`Connect the visitors to ${the(entry('cdn','lb','app'))}.`:'Add a server, and connect the visitors to it.');
  else if(n.miss==='noservers'&&on)add(n,n.in,`${n.name} has no servers to send anyone to.`,entry('app')?`Connect ${the(n)} to ${the(entry('app'))}.`:`Add a server, and connect ${the(n)} to it.`);
  else if(n.miss==='alldown'&&on&&!n.down)add(n,n.in,(n.outs.length>1?`Every server behind ${the(n)} is broken, so `:`${n.outs[0].b.name} is broken, so `)+(s.err>.995?'nobody gets an answer.':`everyone who comes to ${the(n)} gets an error.`),twin(n.outs[0].b,[n])||(n.outs.length>1?'Repair one of the servers, and it takes the visitors again.':'Have servers in more than one spot, so one can break.'));
  else if(n.miss==='nowhere'&&on)add(n,lost,`${n.name} only has the photos. Everything else gets lost there.`,entry('lb','app')?`Connect ${the(n)} to ${the(entry('lb','app'))}.`:`Add a server, and connect ${the(n)} to it.`);
  else if(n.miss==='nodata'&&on)add(n,lost,`${n.name} has no database, so pages and orders fail.`,some('db')?`Connect ${the(n)} to your database.`:`Add a database, and connect ${the(n)} to it.`);
  else if(n.miss==='readonly'&&on)add(n,lost,`Orders fail at ${the(n)}, because replicas only answer reads.`,`Connect ${the(n)} to the database itself too.`);
  else if(n.miss==='noworker'&&on)add(n,.5,'Jobs go into the queue, and nobody takes them out.',some('worker')?`Connect ${the(n)} to your worker.`:`Add a worker, and connect ${the(n)} to it.`);
  else if(n.miss==='nomail'&&on)add(n,.4,`${n.name} has no way to send an email.`,some('notify')?`Connect ${the(n)} to the email service.`:`Add an email service, and connect ${the(n)} to it.`);
  if(is(n,'app')&&!n.down&&n.in>0&&some('notify')&&!to(n,'queue').length&&!to(n,'notify').length)add(n,.35,`${n.name} doesn’t hand its emails to anyone, so they never go out.`,some('queue')?`Connect ${the(n)} to the queue.`:`Connect ${the(n)} to the email service. Or use a queue, with a worker that sends them.`);
  if(is(n,'replica')&&!n.ins.some(e=>is(e.a,'db'))&&n.ins.length)add(n,.2,n.old?`${n.name} only has an old copy, because no database sends it new orders.`:`${n.name} is empty, because no database copies its data to it.`,some('db')?`Connect ${the(n)} to the database.`:`Add a database, and connect ${the(n)} to it.`);
  if(n.down&&is(n,'queue')&&on)add(n,.5,`${n.name} is broken, so the emails get lost.`,twin(n,senders(n))||`Repair ${the(n)}, or give your servers a second queue.`);
  else if(n.down&&!n.bypass&&lost>.5){
   const lead=is(n,'db')&&s.f.lead(n),far=lead&&n.ins.map(e=>e.a).filter(a=>is(a,'app')&&!to(a,'replica').includes(lead));
   if(far&&far.length&&far.length<n.ins.length)add(n,lost,`${lead.name} took over from ${the(n)}, but ${far.map(the).join(' and ')} can’t reach it.`,`Connect ${list(far)} to ${the(lead)}.`);
   else add(n,lost,`${n.name} is broken, and nothing takes its place.`,is(n,'db')?rescue(n):twin(n,senders(n))||(is(n,'lb')?'Give visitors a second load balancer.':is(n,'notify')?queue?`Connect ${list(senders(n).filter(a=>is(a,'app')))} to ${the(queue)}, so customers don’t notice.`:'Put the emails on a queue, so customers don’t notice.':`Have more than one ${low(n.name.replace(/ \d+$/,''))}.`));
  }
  else if(!n.down&&n.util>1&&!n.q){
   // What a worker takes from a queue includes jobs that were waiting. Only the new ones say whether it can keep up.
   const queues=n.ins.filter(e=>e.a.q),come=queues.length?queues.reduce((a,e)=>a+e.a.in*e.frac,0):n.in,all=n.n>1&&n.capMul===1&&!/\d$/.test(n.name),what=queues.length?'jobs':'requests',can=many(n.capT);
   if(queues.length&&(come<=n.capT||!n.capT)){if(n.capT)add(n,.1,`${n.name} is catching up: ${many(queues.reduce((a,e)=>a+e.bl,0))} jobs were waiting.`,`Wait a moment: ${the(n)} gets there without help. More workers are faster.`)}
   else add(n,Math.max(lost,.6),`${all?`All ${n.n} ${low(n.name)}s are`:n.name+' is'} full: `+(many(come)===can?`more than ${can} ${what} a second come in, and that’s all ${all?'they':'it'} can take.`:`${many(come)} ${what} a second come in, and ${all?'they':'it'} can take ${can}.`),n.direct&&n.capMul<1?`${n.note==='uneven'?'Send everyone to the load balancer.':front(n)||'Put a load balancer in front of your servers.'} ${n.say}`:queues.length?'Add workers. Until then, the emails wait in the queue.':help(n));
  }
  else if(is(n,'app')&&n.capMul<1&&on)add(n,.3,n.note==='uneven'?n.say:`Only one of the ${n.n} servers gets visitors, because they know one address.`,n.note==='uneven'?'Connect the visitors to the load balancer only.':front(n)||'Put a load balancer in front of your servers.');
  if(is(n,'queue')&&n.outs.length&&n.outs.every(e=>!e.b.capT)&&n.bl>5)add(n,.2,`${many(n.bl)} jobs are waiting in the queue.`,'Nothing is lost: the jobs go out when a worker can take them again.');
 }
 const apps=s.nodes.filter(n=>is(n,'app')&&n.in>0&&!n.down),slow=apps.find(n=>n.outs.some(e=>is(e.b,'notify')&&e.flow>0&&!e.b.down)),key=n=>to(n,'db').map(x=>x.id).sort().join(),own=apps.filter(key),odd=own.find(n=>key(n)!==key(own[0]));
 if(slow)add(slow,.1,'Everyone who orders waits almost a second for the email to go out.',queue?`Connect ${the(slow)} to ${the(queue)}, and let a worker send the email.`:'Put the email on a queue, and let a worker send it.');
 if(odd)add(odd,.45,cap(`${the(own[0])} and ${the(odd)} save orders in different databases, so each knows only a part of them.`),`Connect ${the(own[0])} and ${the(odd)} to the same databases.`);
 return out.sort((a,b)=>b.lost-a.lost);
}
/* The test: a list of stages. Each one sets the traffic or breaks something, waits until things settle, and then measures. */
const TEST={settle:4,measure:4,back:2};
const stagesFor=(c,d)=>c.stages.flatMap(g=>g.each?d.parts.filter(p=>KIT[p.t].price&&d.links.some(l=>l.includes(p.id))).map(p=>({...g,part:p.id,t:g.each(nameIn(d,p),p.n||1)})):[g]);
const newTest=(c,d)=>({list:stagesFor(c,d),cost:costOf(d),at:0,t:0,m:null,res:[],over:false,ok:false});
// Everything works, but it costs too much: where the money goes.
const dear=(r,g)=>!!g.max&&r.cost>g.max&&r.ok>=.99;
function thrift(s){
 const n=t=>s.nodes.filter(x=>x.d.t===t),idle=s.nodes.filter(x=>KIT[x.d.t].many&&x.n>1&&x.util<.6).sort((a,b)=>a.util-b.util)[0];
 if(!n('cdn').some(x=>x.in>0))return n('cdn').length?'Connect the visitors to your CDN. It takes half of the requests away from your servers, so you need fewer of them.':`A CDN costs ${KIT.cdn.price} coins, and takes half of the requests away from your servers. Then you need fewer of them.`;
 if(!n('cache').some(x=>x.in>0)&&(n('replica').length||n('db').length>1))return n('cache').length?`Connect your servers to the cache. It answers most of the reads, and a replica costs ${KIT.replica.price} coins.`:`A cache costs ${KIT.cache.price} coins and answers most of the reads. A replica costs ${KIT.replica.price}, and you may not need any then.`;
 const cache=n('cache')[0],far=cache&&(n('replica').length||n('db').length>1)?n('app').filter(x=>x.in>0&&!x.outs.some(e=>e.b===cache)):[];if(far.length)return `Connect ${far.map(x=>low(x.name)).join(' and ')} to the cache too. It answers most of the reads, and a replica costs ${KIT.replica.price} coins.`;
 const breaks=s.test.list.some(g=>g.each),spare=s.nodes.find(x=>KIT[x.d.t].price&&!(x.in>0));if(spare&&!breaks)return `${spare.name} does nothing here. Without it, you save ${KIT[spare.d.t].price*spare.n} coins.`;
 // What the parts of one kind do together, against what they can take. When parts break in a test, you need more than that.
 const sum=(l,f)=>l.reduce((a,x)=>a+f(x),0),db=n('db'),rep=n('replica').filter(x=>x.in>0),app=n('app').filter(x=>x.in>0),room=sum(db,x=>x.capT-x.in),most=Math.max(...app.map(x=>x.util)),need=Math.ceil(sum(app,x=>x.n)*most/.97);
 if(!breaks){
  if(rep.length&&sum(rep,x=>x.in)<room)return `Your ${db.length>1?'databases':'database'} can answer these reads alone. Without the ${rep.length>1||rep[0].n>1?'replicas':'replica'}, you save ${KIT.replica.price*sum(rep,x=>x.n)} coins.`;
  if(db.length>1&&sum(db,x=>x.in)<db[0].capT)return `One database can do all of this work. Without ${low(db[db.length-1].name)}, you save ${KIT.db.price} coins.`;
  if(need<sum(app,x=>x.n))return `You have ${sum(app,x=>x.n)} servers, and ${need} can do the work. That saves ${KIT.app.price*(sum(app,x=>x.n)-need)} coins.`;
 }
 return idle?`${/\d$/.test(idle.name)?`${idle.name} is`:`Your ${idle.n} ${low(idle.name)}s are`} only ${Math.round(idle.util*100)}% busy, so you need fewer.`:'Tap a part to see how busy it is. One that has little to do is one you can take out.';
}
function stepTest(T,s,dt){
 if(T.over)return;const g=T.list[T.at],n=g.part&&s.N[g.part];
 if(!T.m){T.m={n:0,ok:0,lat:0,mail:0,order:0};T.t=0;if(g.tr)s.traffic=g.tr;
  if(n||!T.at)for(const x of s.nodes){x.warm=1;for(const e of x.outs)e.bl=0} // full caches and empty queues, so the order of the stages makes no difference
  if(n){if(n.n>1){n.n--;n.hurt=1}else n.down=true;T.broke=n.id}}
 T.t+=dt;
 if(T.t>TEST.settle&&T.t<=TEST.settle+TEST.measure+1e-6){const m=T.m,mail=s.nodes.filter(x=>x.d.t==='notify');m.n++;m.ok+=1-s.err;m.lat+=s.lat;m.mail+=mail.reduce((a,x)=>a+x.served,0);m.order+=s.Rs*MIX.order}
 const end=TEST.settle+TEST.measure;
 if(!T.done&&T.t>end){
  const m=T.m,r={ok:m.ok/m.n,lat:m.lat/m.n,mail:m.order?m.mail/m.order:0,cost:T.cost},why=g.need(r);T.done=true;
  T.res.push({t:g.t,ok:!why,say:why||g.good(r),trouble:!why?null:dear(r,g)?{t:'',fix:thrift(s)}:troubles(s)[0]||null});
  if(why)T.fail=true; // what broke stays broken, so you can look at it
  else if(n){if(n.down){n.down=false;if(n.hit0!=null)n.warm=0}else{n.n++;n.hurt=0}T.broke=null}
 }
 if(T.done&&(T.fail||T.t>end+(n?TEST.back:0))){T.done=false;T.m=null;T.at++;if(T.fail||T.at>=T.list.length){T.over=true;T.ok=!T.fail}}
}
const pcOk=v=>`${v>.9995?100:Math.min(99.9,v*100).toFixed(v>.99?1:0)}%`;
const answered=least=>r=>r.ok<.005?'Nobody got an answer.':r.ok<least?`Only ${pcOk(r.ok)} of the visitors got an answer.`:'',okLine=r=>`${pcOk(r.ok)} answered`;
const p0=(id,t,x,z,n)=>({id,t,x,z,...(n>1?{n}:null)});
const CHALLENGES=[
{t:'Open the shop',say:'Visitors are at the door, and there’s no shop yet. Build one that answers 300 requests a second.',
 kit:['app','db'],start:{parts:[p0('u','users',-11,0)],links:[]},traffic:300,
 stages:[{t:'300 requests a second',tr:300,need:answered(.99),good:okLine}],
 win:'That’s all a small shop needs: a server that does the work, and a database that remembers.'},
{t:'Sale day',say:'It’s going well: 1,800 requests a second are on their way, and your one server can take 500.',
 kit:['lb','app','db'],start:{parts:[p0('u','users',-11,0),p0('p1','app',1.5,0),p0('p2','db',7.5,0)],links:[['u','p1'],['p1','p2']]},traffic:300,
 stages:[{t:'A normal day, 300 a second',tr:300,need:answered(.99),good:okLine},{t:'The sale, 1,800 a second',tr:1800,need:answered(.99),good:okLine}],
 win:'One address in front, and as many servers behind it as you need.'},
{t:'Everybody’s looking',say:'You’re on TV: 6,000 requests a second, and you may spend 120 coins a day. More servers alone won’t fit.',budget:120,
 kit:['cdn','lb','app','cache','db','replica'],start:{parts:[p0('u','users',-11,0),p0('p1','lb',-3.5,0),p0('p2','app',1.5,0,4),p0('p3','db',7.5,0)],links:[['u','p1'],['p1','p2'],['p2','p3']]},traffic:1800,
 stages:[{t:'6,000 a second, for 120 coins or less',tr:6000,max:120,need:r=>answered(.99)(r)||(r.cost>120?`Everyone got an answer, but this costs ${r.cost} coins a day. You have 120.`:''),good:r=>`${pcOk(r.ok)} answered, for ${r.cost} coins`}],
 win:d=>`You gave the shop less to do. The CDN hands out the photos, ${d.parts.some(p=>p.t==='cache')&&d.links.some(l=>d.parts.some(p=>p.t==='cache'&&l.includes(p.id)))?'and the cache answers most of the rest':'so half of the requests never reach your servers'}.`},
{t:'The slow email',clock:1,say:'Everyone who orders waits almost a second, until the “thank you” email is out. Nobody should wait for that, and every email must still go out.',
 kit:['cdn','lb','app','cache','db','replica','queue','worker'],start:{parts:[p0('u','users',-11,0),p0('p1','lb',-3.5,0),p0('p2','app',1.5,0,4),p0('p3','db',7.5,-2),p0('p4','notify',13,5)],links:[['u','p1'],['p1','p2'],['p2','p3'],['p2','p4']]},traffic:1000,
 stages:[{t:'1,000 a second, answered fast',tr:1000,need:r=>answered(.99)(r)||(r.lat>80?`Visitors wait ${fms(r.lat)} on average. It has to be under 80 ms.`:''),good:r=>`${fms(r.lat)} on average`},
  {t:'Every order gets its email',need:r=>r.mail<.95?`Only ${pcOk(r.mail)} of the emails go out.`:'',good:r=>r.mail>1.01?'all sent, and the waiting ones too':'all sent'},
  {t:'The email service breaks down',part:'p4',need:r=>answered(.99)(r),good:okLine}],
 win:'The customer gets an answer as soon as the order is safe. The email has all the time in the world, even when its service is down.'},
{t:'Nothing may stop it',say:'Something always breaks. Build a shop for 3,000 requests a second that survives losing any part, for 170 coins a day or less.',budget:170,
 kit:['cdn','lb','app','cache','db','replica','queue','worker'],start:{parts:[p0('u','users',-11,0),p0('p1','lb',-3.5,0),p0('p2','app',1.5,0,6),p0('p3','cache',7.5,-4.5),p0('p4','db',7.5,.5)],links:[['u','p1'],['p1','p2'],['p2','p3'],['p2','p4']]},traffic:3000,
 stages:[{t:'3,000 a second, for 170 coins or less',tr:3000,max:170,need:r=>answered(.99)(r)||(r.cost>170?`This costs ${r.cost} coins a day. You have 170.`:''),good:r=>`${pcOk(r.ok)} answered, for ${r.cost} coins`},
  {each:(name,n)=>n<2?`${name} breaks`:/\d$/.test(name)?`One of ${n} in ${low(name)} breaks`:`One of the ${n} ${low(name)}s breaks`,need:answered(.99),good:okLine}],
 win:'No part is so important that losing it stops the shop. Architects call that having no **single point of failure**.'}
];
// The shop from lesson 9, as a design.
const fromLesson=k=>{const P=[p0('u','users',-11,0),p0('p1','app',1.5,0,k.srv),p0('p2','db',7.5,0),p0('p3','notify',13,5)],L=[['p1','p2']],add=(id,t,x,z,n)=>P.push(p0(id,t,x,z,n));let door='p1';
 if(k.lb){add('p4','lb',-3.5,0);L.push(['p4','p1']);door='p4'}if(k.cdn){add('p5','cdn',-7.5,0);L.push(['p5',door]);door='p5'}L.push(['u',door]);
 if(k.cache){add('p6','cache',7.5,-4.5);L.push(['p1','p6'])}if(k.rep){add('p7','replica',13,-1.5,k.rep);L.push(['p1','p7'],['p2','p7'])}
 if(k.q){add('p8','queue',1.5,5);add('p9','worker',7.5,5,2);L.push(['p1','p8'],['p8','p9'],['p9','p3'])}else L.push(['p1','p3']);return {parts:P,links:L}};
const FREE={t:'Free build',say:'No goal and no budget. Build what you like, send traffic, and break things.',kit:['cdn','lb','app','cache','db','replica','queue','worker','notify'],traffic:300,
 start:{parts:[p0('u','users',-11,0),p0('p1','app',1.5,0),p0('p2','db',7.5,0)],links:[['u','p1'],['p1','p2']]}};
