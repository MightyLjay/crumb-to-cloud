// How long single visitors wait: the simulated requests must agree with the flow, and the percentiles with a slow, obvious calculation.
import { errors, step, finish } from './helpers.mjs';
import { logic } from './logic.mjs';
const pg = await logic('waits', `
window.run=(d,traffic,secs,set)=>{const s=buildSim(d,d.traffic);s.traffic=traffic;if(set)set(s);let lat=0,err=0,n=0,sent=0;const all=[];
 for(let i=0;i<secs*10;i++){const a=s.asked;tick(s,.1);if(i>=secs*5){lat+=s.lat;err+=s.err;n++;for(let k=a;k<s.asked;k++){sent++;const v=s.waits[k%s.waits.length];if(v>=0)all.push(v)}}}
 const w=waitsOf(s),v=[...s.waits].slice(0,Math.min(s.asked,s.waits.length)).filter(x=>x>=0).sort((a,b)=>a-b);
 return {lat:lat/n,err:err/n,mean:all.reduce((a,b)=>a+b,0)/all.length,share:all.length/sent,perSec:sent/n*10,w,counted:v.length,avg:v.reduce((a,b)=>a+b,0)/v.length,naive:[50,95,99].map(q=>v.find((x,i)=>(i+1)/v.length>=q/100-1e-9))}};
// A part breaks after 5 seconds. What do the numbers say 3 seconds later?
window.later=(sys,id)=>{const d=SC[sys],s=buildSim(d,d.traffic);for(let i=0;i<50;i++)tick(s,.1);const before=waitsOf(s);s.N[id].down=true;for(let i=0;i<30;i++)tick(s,.1);return {before,after:waitsOf(s),err:s.err}};
window.systems=()=>Object.keys(SC).flatMap(id=>[.3,1,2.5].map(m=>[id+' ×'+m,run(SC[id],SC[id].traffic*m,20)]));
window.lessons=()=>LESSONS.flatMap((l,i)=>['try','change'].map(st=>{const d=l.scene({...l.k,...(st==='change'?l.k2:null)},st);return [(i+1)+' '+st,run(d,d.traffic,20)]}));
window.one=(util)=>run({traffic:100,entry:[['a',1]],nodes:[{id:'a',t:'app',x:0,z:0,cap:100/util,lat:100}]},100,120);
`);
const all = await pg.evaluate(() => [...window.systems(), ...window.lessons()]);
for (const [name, r] of all) {
  if (process.env.SHOW) step(`${name}: avg ${r.lat.toFixed(0)} / ${r.mean.toFixed(0)}, answered ${(100 - r.err * 100).toFixed(1)} / ${(r.share * 100).toFixed(1)}, p50 ${r.w?.p50.toFixed(0)}, p95 ${r.w?.p95.toFixed(0)}, p99 ${r.w?.p99.toFixed(0)}`);
  if (r.err < .01 && Math.abs(r.mean / r.lat - 1) > .06) errors.push(`[${name}] requests take ${r.mean.toFixed(1)} ms on average, but the flow says ${r.lat.toFixed(1)} ms`);
  if (Math.abs(1 - r.err - r.share) > .04) errors.push(`[${name}] ${(r.share * 100).toFixed(1)}% of the requests get an answer, but the flow says ${(100 - r.err * 100).toFixed(1)}%`);
  if (r.w && (Math.abs(r.avg / r.w.avg - 1) > 1e-3 || r.w.n !== r.counted)) errors.push(`[${name}] the average is ${r.w.avg} of ${r.w.n}, counting gives ${r.avg} of ${r.counted}`);
  if (r.perSec !== 3000) errors.push(`[${name}] ${r.perSec} requests a second instead of 3,000`);
  if (r.w && !(r.w.p50 <= r.w.p95 && r.w.p95 <= r.w.p99 && r.w.row[49] === r.w.p50 && r.w.row[98] === r.w.p99)) errors.push(`[${name}] percentiles out of order`);
  if (r.w && [r.w.p50, r.w.p95, r.w.p99].some((v, i) => Math.abs(v - r.naive[i]) > 1e-3)) errors.push(`[${name}] p50, p95, p99 are ${[r.w.p50, r.w.p95, r.w.p99]}, counting gives ${r.naive}`);
}
step(`${all.length} models: single requests agree with the flow`);
// Queueing theory, for one part: the average wait is work / (1 - busy), and the tail grows with it.
const busy = await pg.evaluate(() => [.2, .5, .8, .9].map(u => [u, window.one(u)]));
let last = 0;
for (const [u, r] of busy) { const want = 100 / (1 - u); if (Math.abs(r.mean / want - 1) > .06) errors.push(`[${u * 100}% busy] ${r.mean.toFixed(0)} ms on average, theory says ${want}`); if (!(r.w.p99 > last)) errors.push(`[${u * 100}% busy] p99 doesn’t grow`); last = r.w.p99; }
step('a busier part: ' + busy.map(([u, r]) => `${u * 100}% → p99 ${r.w.p99.toFixed(0)} ms`).join(', '));
// The window is 3 seconds long, also when almost nobody gets an answer.
const broke = await pg.evaluate(() => window.later('tail', 'few'));
if (!(broke.before.p50 < 80 && broke.after.p50 > 1000 && broke.after.avg > 1500 && broke.err > .9)) errors.push(`[a broken part] 3 s later: average ${broke.after.avg}, p50 ${broke.after.p50}, ${broke.err * 100}% without an answer`);
step(`a broken part: 3 s later p50 went from ${broke.before.p50.toFixed(0)} to ${broke.after.p50.toFixed(0)} ms`);
await finish();
