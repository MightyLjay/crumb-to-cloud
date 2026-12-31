// A learner who knows nothing: does only what “What could help?” says, and tests again. From every start design, and from half-finished ones with parts left over and
// connections missing, that has to end in a solution: no advice that can’t be followed, that asks for what is there already, or that goes round in circles.
// A new sentence of advice needs a line in OPT, which says what somebody does who reads it.
import { errors, step, finish } from './helpers.mjs';
import { logic } from './logic.mjs';

const pg = await logic('advice', `
window.robot=(i,start,seed,max=40)=>{
 const c=CHALLENGES[i];let r=seed;const rnd=n=>{r=(r*1103515245+12345)&0x7fffffff;return Math.floor(r/65536)%n},pick=l=>l[rnd(l.length)];
 const d=JSON.parse(JSON.stringify(start||c.start)),log=[];let next=1+Math.max(0,...d.parts.map(p=>+p.id.slice(1)||0));
 const P=t=>d.parts.filter(p=>p.t===t),add=(t,n)=>{if(!c.kit.includes(t))throw Error('not offered: '+t);const at=spotFor(d,KIT[t].x||0,KIT[t].z||0),p={id:'p'+next++,t,x:at.x,z:at.z,...(n>1?{n}:null)};d.parts.push(p);return p};
 const join=(a,b)=>{const l=pair(d,a.id,b.id);if(!Array.isArray(l))throw Error('can’t join '+a.t+' '+b.t+': '+l);if(linked(d,...l))throw Error('already joined: '+nameIn(d,a)+' and '+nameIn(d,b));d.links.push(l)};
 const tryJoin=(a,b)=>{const l=pair(d,a.id,b.id);if(Array.isArray(l)&&!linked(d,...l))d.links.push(l)};
 const cut=(a,b)=>{d.links=d.links.filter(l=>!(l[0]===a.id&&l[1]===b.id))};
 const named=w=>{w=w.trim().toLowerCase().replace(/^(the|your) /,'');if(w==='visitors')return P('users');const all=d.parts.filter(p=>nameIn(d,p).toLowerCase()===w);if(all.length)return all;const s=d.parts.filter(p=>nameIn(d,p).toLowerCase().replace(/ \\d+$/,'')===w.replace(/s$/,'')||w==='cdn'&&p.t==='cdn');return s};
 const more=n=>{const p=n||pick(P('app'));if((p.n||1)<(KIT[p.t].many||1))p.n=(p.n||1)+1;else throw Error('no room for more: '+nameIn(d,p))};
 const cdnIn=()=>{const x=add('cdn'),u=P('users')[0],old=d.links.filter(l=>l[0]==='u'&&l[1]!==x.id);for(const l of old){d.links.push([x.id,l[1]])}join(u,x)};
 const lbIn=()=>{const x=add('lb'),first=P('cdn').find(q=>linked(d,'u',q.id)),apps=P('app');join(first||P('users')[0],x);for(const a of apps)join(x,a);for(const a of apps)cut(first||P('users')[0],a)};
 const OPT=[ // what a sentence asks for
  [/^Connect .+ and .+ to the same databases/,()=>{for(const a of P('app'))for(const b of P('db'))tryJoin(a,b)}],
  [/Connect the visitors to the load balancer only/,()=>{const u=P('users')[0];for(const a of P('app'))cut(u,a);for(const q of P('cdn'))for(const a of P('app'))cut(q,a)}],
  [/^Connect (.+?) to (.+?)(?: itself)?(?: too)?[.,:]/,(m,it)=>{const A=m[1].split(' and ').flatMap(named),B=named(m[2]);if(!A.length||!B.length)throw Error('who? '+m[0]);let n=0;for(const a of A)for(const b of B){const l=pair(d,a.id,b.id);if(!Array.isArray(l))throw Error('can’t join '+m[0]+' '+l);if(!linked(d,...l)){d.links.push(l);n++}}if(!n)throw Error('already joined: '+m[0])}],
  [/^Add a server, and connect the visitors to it/,()=>join(add('app'),P('users')[0])],
  [/^Add a server, and connect (.+) to it/,(m,it)=>join(it,add('app'))],
  [/^Add a (database|worker), and connect (.+) to it/,(m,it)=>join(it,add(m[1]==='database'?'db':'worker'))],
  [/^Put a load balancer in front/,()=>lbIn()],
  [/^More servers behind a load balancer/,()=>P('lb').length?more():lbIn()],
  [/^A CDN takes the photos|^A CDN costs/,()=>cdnIn()],
  [/^Take reads away from |^A cache costs/,()=>{const x=add('cache');for(const a of P('app'))join(a,x)}],
  [/^Replicas can answer|^Add another replica|^A replica can take over/,()=>{const x=P('replica')[0];if(x&&(x.n||1)<6){more(x);return}const y=add('replica');for(const b of P('db').slice(0,1))join(b,y);for(const a of P('app'))join(a,y)}],
  [/^Give visitors a second load balancer/,(m,it)=>{const x=add('lb');for(const l of [...d.links]){if(l[1]===it.id)d.links.push([l[0],x.id]);if(l[0]===it.id)d.links.push([x.id,l[1]])}}],
  [/^Have servers in more than one spot|^Have more than one /,(m,it)=>{const a=it.t==='app'?it:P('app')[0];if(it.t!=='app'&&it.t!=='lb'&&!/servers/.test(m[0])){const x=add(it.t);for(const l of [...d.links]){if(l[1]===it.id)d.links.push([l[0],x.id]);if(l[0]===it.id)d.links.push([x.id,l[1]])}return}const x=add('app',a.n||1);for(const l of [...d.links]){if(l[1]===a.id)d.links.push([l[0],x.id]);if(l[0]===a.id)d.links.push([x.id,l[1]])}}],
  [/^Put the emails? on a queue|^Or use a queue/,(m,it)=>{const q=P('queue')[0]||add('queue'),w=P('worker')[0]||add('worker');for(const a of P('app')){tryJoin(a,q);cut(a,P('notify')[0])}tryJoin(q,w);tryJoin(w,P('notify')[0])}],
  [/^Add workers/,()=>more(P('worker')[0])],
  [/only \\d+% busy, so you need fewer/,m=>{const x=named((m.input.match(/^(?:Your \\d+ )?(.+?) (?:is|are) only/)||m.input.match(/(.+?) is only/))[1])[0];x.n=(x.n||1)-1}],
  [/does nothing here/,m=>{const x=named(m.input.split(' does nothing')[0])[0];d.parts=d.parts.filter(p=>p!==x);d.links=d.links.filter(l=>!l.includes(x.id))}],
  [/^You have (\\d+) servers, and (\\d+) can/,m=>{let k=m[1]-m[2];while(k-->0){const x=[...P('app')].sort((a,b)=>(b.n||1)-(a.n||1))[0];x.n--}}],
  [/^Your databases? can answer/,()=>{for(const x of P('replica')){d.parts=d.parts.filter(p=>p!==x);d.links=d.links.filter(l=>!l.includes(x.id))}}],
  [/^One database can do/,m=>{const x=P('db').pop();d.parts=d.parts.filter(p=>p!==x);d.links=d.links.filter(l=>!l.includes(x.id))}],
 ];
 const say=()=>d.parts.map(p=>p.t+(p.n>1?'*'+p.n:'')+(d.parts.filter(q=>q.t===p.t).length>1?'#'+nameIn(d,p).slice(-1):'')).join(' ')+' | '+d.links.map(l=>l.map(x=>nameIn(d,d.parts.find(p=>p.id===x))).join('>')).join(', ');
 const seen=new Map();
 for(let k=0;k<max;k++){
  const s=buildSim(sceneOf(d,c.traffic),c.traffic);s.def.kit=c.kit;const T=s.test=newTest(c,d);for(let j=0;!T.over&&j<9000;j++)tick(s,.1);
  const bad=T.res.find(x=>!x.ok);if(T.ok)return {ok:true,steps:k,log,end:say(),cost:T.cost};
  const key=say();seen.set(key,(seen.get(key)||0)+1);if(seen.get(key)>2){log.push('ROUND IN CIRCLES at '+key);return {ok:false,steps:k,log}}
  const tr=bad.trouble;if(tr&&/^(You have|Your database|One database)/.test(tr.fix))tr.fix=tr.fix.split('. ')[0]+'.';if(!tr){log.push('NO ADVICE: '+bad.t+': '+bad.say+' at '+say());return {ok:false,steps:k,log}}
  const it=d.parts.find(p=>p.id===tr.id),line=bad.t+': '+bad.say+' | '+tr.t+' >>> '+tr.fix,parts=tr.fix.split(/(?<=\\.) /),can=[];
  for(const x of parts)for(const [re,f] of OPT){const m=x.match(re);if(m){can.push([x,()=>f(m,it)]);break}}
  if(!can.length){log.push('NOTHING TO DO: '+line+'  at '+say());return {ok:false,steps:k,log}}
  const all=/^Connect/.test(parts[0])&&parts.every(x=>/^Connect/.test(x)),ch=all?can:[pick(can)];
  log.push(line+'  => '+ch.map(x=>x[0]).join(' + '));try{for(const x of ch)x[1]()}catch(e){log.push('STUCK: '+e.message+'  at '+say());return {ok:false,steps:k,log}}
 }
 log.push('NEVER ENDS at '+say());return {ok:false,steps:max,log};
};
window.starts=(i,seed)=>{ // a half-finished design: some parts of the kit, joined at random, all allowed
 const c=CHALLENGES[i];let r=seed*7919+13;const rnd=n=>{r=(r*1103515245+12345)&0x7fffffff;return Math.floor(r/65536)%n},d=JSON.parse(JSON.stringify(c.start));let next=20;
 for(let k=rnd(4);k>=0;k--){const t=c.kit[rnd(c.kit.length)],at=spotFor(d,KIT[t].x||0,KIT[t].z||0);if(at&&d.parts.filter(p=>p.t===t).length<2)d.parts.push({id:'p'+next++,t,...at,...(KIT[t].many&&rnd(2)?{n:1+rnd(4)}:null)})}
 for(let k=rnd(6);k>0;k--){const a=d.parts[rnd(d.parts.length)],b=d.parts[rnd(d.parts.length)],l=pair(d,a.id,b.id);if(Array.isArray(l)&&!linked(d,...l))d.links.push(l)}
 for(let k=rnd(3);k>0&&d.links.length;k--)d.links.splice(rnd(d.links.length),1);
 return readDesign(d);
};
// Any parts, joined at random, on the free floor: is what the app says about them true, now and with each part broken?
window.promises=seed=>{
 let r=seed*104729+7;const rnd=n=>{r=(r*1103515245+12345)&0x7fffffff;return Math.floor(r/65536)%n},types=Object.keys(KIT).filter(t=>t!=='users'),d={parts:[p0('u','users',-11,0)],links:[]},out=[];
 for(let k=3+rnd(9);k>0;k--){const t=types[rnd(types.length)],at=spotFor(d,KIT[t].x||0,KIT[t].z||0);d.parts.push({id:'p'+k,t,...at,...(KIT[t].many&&rnd(2)?{n:1+rnd(6)}:null)})}
 for(let k=6+rnd(20);k>0;k--){const a=d.parts[rnd(d.parts.length)],b=d.parts[rnd(d.parts.length)],l=pair(d,a.id,b.id);if(Array.isArray(l)&&!linked(d,...l))d.links.push(l)}
 const traffic=[60,300,1200,4000][rnd(4)],make=()=>buildSim(sceneOf(d,traffic),traffic),run=(s,secs)=>{for(let i=0;i<secs*10;i++)tick(s,.1)},s=make();run(s,8);
 const text=()=>d.parts.map(p=>p.id+'='+p.t+(p.n>1?'*'+p.n:'')).join(' ')+' | '+d.links.map(l=>l.join('>')).join(' ')+' @'+traffic;
 for(const n of s.nodes){for(const k of ['in','served','util','drop','bl'])if(n[k]!=null&&!(n[k]>=0&&isFinite(n[k])))out.push(n.name+'.'+k+' = '+n[k]);
  if(n.spare&&n.note==='spare')for(const g of n.spare){const q=make();for(const x of g)q.N[x.id].down=true;run(q,8);if(!(q.N[n.id].in>0))out.push('“'+n.name+': '+n.say+'” but nothing comes when '+g.map(x=>x.name)+' break')}}
 const named=w=>{w=w.trim().toLowerCase().replace(/^(the|your) /,'');if(w==='visitors')return d.parts.slice(0,1);if(w==='servers')return d.parts.filter(p=>p.t==='app');const all=d.parts.filter(p=>nameIn(d,p).toLowerCase()===w);return all.length?all:d.parts.filter(p=>nameIn(d,p).toLowerCase().replace(/ \\d+$/,'')===w)};
 const check=(s,when)=>{
 const one=s.wN/Math.min(s.asked,s.waits.length);if(Math.abs((1-s.err)-one)>.05)out.push(when+'Answered '+(1-s.err).toFixed(3)+' but single requests '+one.toFixed(3));
 const T=troubles(s);if(1-s.err<.97&&!T.length)out.push(when+'loses '+(s.err*100).toFixed(0)+'% and gives no reason');if(1-s.err>.9995&&T.some(t=>t.lost>1))out.push(when+'nothing is lost, but: '+T.find(t=>t.lost>1).t);
 for(const t of T)if(/undefined|NaN|  |[.][.]/.test(t.t+t.fix)||!t.t)out.push(when+'odd text: '+t.t+' '+t.fix);
 const up=t=>s.nodes.some(n=>n.d.t===t&&!n.down);for(const t of T)for(const [re,part] of [[/(on|use) a queue/,'queue'],[/^Put a load balancer/,'lb'],[/A CDN (takes|costs)/,'cdn'],[/put a cache|a cache answers|A cache costs/,'cache'],[/^Add a server/,'app'],[/^Add a worker,/,'worker'],[/^Add a database/,'db']])if(re.test(t.fix)&&up(part))out.push(when+'is there already: '+t.t+' '+t.fix);
 // The simple view shows only the first sentence, on its own. So that one is a step, and names the part it’s about.
 for(const t of T)if(t.fix){const x=(/^.{12,}?[.!?](?=\\s|$)/.exec(t.fix)||[t.fix])[0];if(/^\\w+ (it|them|both|one of them)\\b|leads here|connect them\\b|to that\\b|in front[.]$/.test(x)||!/^(Connect|Add|Put|Give|Repair|Have|Send|Take|Wait|Nothing is lost|More servers behind|Replicas can|A replica)/.test(x))out.push(when+'the first sentence isn’t a clear step: '+x)}
 for(const t of T)for(const x of t.fix.split(/(?<=[.]) /)){const m=x.match(/^Connect (.+?) to (.+?)(?: itself)?(?: too)?[.,:]/);if(!m||m[2]==='the same databases')continue;const A=m[1].split(' and ').flatMap(named),B=named(m[2]);if(!A.length||!B.length){out.push(when+'who is that? '+x);continue}
  const l=A.flatMap(a=>B.map(b=>[a,b,pair(d,a.id,b.id)]));if(l.some(q=>!Array.isArray(q[2])))out.push(when+'can’t be connected: '+t.t+' '+x);else if(l.every(q=>linked(d,...q[2])))out.push(when+'is connected already: '+t.t+' '+x)}};
 check(s,'');for(const p of d.parts.slice(1)){const q=make();run(q,3);q.N[p.id].down=true;run(q,9);check(q,nameIn(d,p)+' down: ')}
 return out.length?[seed,text(),...new Set(out)]:null};
`);
await Promise.all([0, 1, 2, 3, 4].map(async i => {
  let most = 0, n = 0; const go = async (what, seed, odd) => {
    const r = await pg.evaluate(([i, seed, odd]) => window.robot(i, odd ? window.starts(i, seed) : null, seed), [i, seed, odd]); n++; most = Math.max(most, r.steps);
    if (!r.ok) errors.push(`challenge ${i + 1}, ${what} ${seed}:\n   ${r.log.slice(-4).join('\n   ')}`);
  };
  for (let seed = 1; seed <= 6; seed++) await go('the start', seed, false);
  for (let seed = 1; seed <= 40; seed++) await go('half-finished design', seed, true);
  step(`challenge ${i + 1}: the advice leads to a solution ${n} times, in at most ${most} steps`);
}));
// A spare takes over when the app says so, Answered is what single requests find, whatever fails has a reason, and every connection it asks for can be made.
let n = 0; for (let from = 0; from < 300; from += 50) for (const [seed, design, ...what] of await pg.evaluate(a => Array.from({ length: 50 }, (_, i) => window.promises(a + i)).filter(Boolean), (n += 50) - 50)) errors.push(`random system ${seed}: ${what.slice(0, 3).join('\n   ')}\n   ${design}`);
step(`${n} random systems, whole and with each part broken: everything the app says about them is true`);
await finish();
