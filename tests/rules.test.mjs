// Build's rules, written a second time and in another way: which share of the visitors should get an answer, and what is left in every cache.
// Random systems run for minutes while parts break and get repaired, and the app has to say the same. FROM=5 SECS=60 tries other systems, for longer.
import { errors, step, finish } from './helpers.mjs';
import { logic } from './logic.mjs';

const from = +process.env.FROM || 1, secs = +process.env.SECS || 25;
const pg = await logic('rules', `
sample=()=>{}; // single requests aren't needed here, and they take most of the time
window.duel=seed=>{
 let x=seed*7919%2147483647;const R=()=>(x=x*16807%2147483647)/2147483647,any=a=>a[Math.floor(R()*a.length)];for(let i=0;i<5;i++)R();
 const d={parts:[{id:'u',t:'users',x:0,z:0}],links:[]};let k=1;for(const [t,m] of [['cdn',1],['lb',2],['app',3],['cache',2],['db',2],['replica',2],['queue',1],['worker',1],['notify',1]])for(let i=Math.floor(R()*(m+1))||(t==='app'||t==='db'?1:0);i>0;i--)d.parts.push({id:'p'+k++,t,x:0,z:0});
 for(const a of d.parts)for(const b of d.parts)if(a!==b&&KIT[a.t].to.includes(b.t)&&R()<.75)d.links.push([a.id,b.id]);
 const s=buildSim(sceneOf(d,30),30),T=id=>d.parts.find(p=>p.id===id).t,out=(id,t)=>d.links.filter(l=>l[0]===id&&T(l[1])===t).map(l=>l[1]),into=(id,t)=>d.links.filter(l=>l[1]===id&&T(l[0])===t).map(l=>l[0]),all=t=>d.parts.filter(p=>p.t===t).map(p=>p.id);
 const down={},off={},has={},copy={},cdnW={};for(const r of all('replica'))has[r]=new Set(into(r,'db'));for(const c of all('cdn'))cdnW[c]=1;
 const groups=c=>{const m={};for(const a of into(c,'app'))if(!down[a]){for(const b of out(a,'db'))m[b]=m[b]||!down[b];for(const r of out(a,'replica'))for(const b of into(r,'db'))if(has[r].has(b))m[b]=m[b]||!down[r]}return m};
 for(const c of all('cache')){copy[c]={};const g=groups(c);for(const b in g)copy[c][b]=1}
 const mean=l=>l.length?l.reduce((a,v)=>a+v,0)/l.length:0,lead=b=>out(b,'replica').filter(r=>!down[r]&&has[r].has(b)).sort((p,q)=>into(q,'app').length-into(p,'app').length)[0];
 const lbUp=l=>!down[l]&&out(l,'app').some(a=>!down[a]);
 const door=(id,kind)=>{const l=[...out(id,'cdn'),...out(id,'lb'),...out(id,'app')],to=l.find(i=>!down[i])||l[0];return to?serve(to,kind):0};
 const serve=(id,kind)=>{const t=T(id);
  if(t==='cdn'){const rest=door(id,kind);return kind==='photo'&&!down[id]?.95*cdnW[id]+(1-.95*cdnW[id])*rest:rest}
  if(down[id])return 0;if(t==='lb'){const up=out(id,'app').filter(a=>!down[a]);return mean(up.map(a=>serve(a,kind)))}
  if(kind==='photo')return 1;const dbs=out(id,'db'),reps=out(id,'replica').filter(r=>!down[r]),caches=out(id,'cache');
  if(kind==='read'){const homes=dbs.length?dbs:[...new Set(reps.flatMap(r=>into(r,'db').filter(b=>has[r].has(b))))];
   if(!homes.length)return caches.length?mean(caches.map(c=>down[c]?0:.9*mean(Object.values(copy[c])))):0;
   return mean(homes.map(b=>{const ok=reps.some(r=>has[r].has(b)&&into(r,'db').includes(b))||dbs.includes(b)&&!down[b]?1:0;return caches.length?mean(caches.map(c=>{const h=down[c]?0:.9*(copy[c][b]||0);return h+(1-h)*ok})):ok}))}
  if(!dbs.length)return 0;const saved=mean(dbs.map(b=>!down[b]||off[b]>3&&lead(b)&&out(id,'replica').includes(lead(b))?1:0)),m=out(id,'notify');return saved*(out(id,'queue').length||!m.length||m.some(n=>!down[n])?1:0)};
 const step=dt=>{for(const b of all('db')){off[b]=down[b]?(off[b]||0)+dt:0;if(!down[b])for(const r of out(b,'replica'))if(!down[r])has[r].add(b)}
  for(const c of all('cache'))if(!down[c]){const g=groups(c);for(const b in g)if(copy[c][b]==null)copy[c][b]=mean(Object.values(copy[c]));for(const b in copy[c])copy[c][b]=g[b]?Math.min(1,copy[c][b]+dt/25):Math.max(0,copy[c][b]-dt/60)}
  for(const c of all('cdn'))if(!down[c]&&(l=>{const to=l.find(i=>!down[i]);return to&&(T(to)==='app'||lbUp(to))})([...out(c,'lb'),...out(c,'app')]))cdnW[c]=Math.min(1,cdnW[c]+dt/25)};
 const bad=[],story=[];let n=0;
 for(let e=0;e<25;e++){
  if(e){const p=any(d.parts.slice(1)).id,N=s.N[p];down[p]=!down[p];N.down=down[p];if(!down[p]){if(T(p)==='cache')for(const b in copy[p])copy[p][b]=0;if(T(p)==='cdn')cdnW[p]=0;if(N.hit0!=null)N.warm=0}story.push((down[p]?'-':'+')+p)}
  const wait=any([1,5,12,30,70]);story.push(wait);for(let i=0;i<wait*10;i++){step(.1);tick(s,.1)}n++;
  const mine=.5*door('u','photo')+.4*door('u','read')+.1*door('u','order'),app=1-s.err;if(Math.abs(mine-app)>.035){bad.push([+(mine*100).toFixed(1),+(app*100).toFixed(1),story.join(' ')]);break}
 }
 return {n,bad,d:d.parts.slice(1).map(p=>p.id+'='+p.t).join(' ')+' | '+d.links.map(l=>l.join('>')).join(' ')}};`);
const t0 = Date.now(); let n = 0, systems = 0;
for (let i = from * 100000; Date.now() - t0 < secs * 1000 && errors.length < 5; i++) {
  const r = await pg.evaluate(i => window.duel(i), i); n += r.n; systems++;
  for (const [mine, app, story] of r.bad) errors.push(`[system ${i}] ${app}% get an answer, and it should be ${mine}%: ${r.d}, after ${story}`);
}
if (systems < 15) errors.push(`only ${systems} systems in ${secs} s`);
step(`${systems} systems, ${n} moments`);
await finish();
