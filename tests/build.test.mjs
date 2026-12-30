// The builder without the 3D: designs that should work, designs that shouldn't, and the reasons it gives. Everything runs through the real simulation.
import { errors, step, finish } from './helpers.mjs';
import { logic } from './logic.mjs';

const pg = await logic('build', `
window.kit=()=>({free:FREE,challenges:CHALLENGES.map(c=>({t:c.t,kit:c.kit,start:c.start,stages:c.stages.length})),types:Object.keys(KIT),pairs:Object.keys(KIT).flatMap(a=>Object.keys(KIT).map(b=>[a,b,pair({parts:[{id:'a',t:a},{id:'b',t:b}],links:[]},'a','b')]))});
// A design in short: 'users>lb lb>app*4 app>db', a name can end with a number: app2.
const read=text=>{const parts=[],links=[];const id=w=>{const [name,n]=w.split('*'),t=name.replace(/\\d+$/,'');let p=parts.find(p=>p.id===(t==='users'?'u':name));if(!p){p={id:t==='users'?'u':name,t,x:0,z:0};parts.push(p)}if(n)p.n=+n;return p.id};
 for(const l of text.trim().split(/\\s+/)){const w=l.split('>').map(id);if(w[1])links.push(w)}return {parts,links}};
window.play=(text,{traffic=300,secs=20,down=[],from=5,up=0}={})=>{const s=buildSim(sceneOf(read(text),traffic),traffic);let err=0,lat=0,k=0;
 for(let i=0;i<secs*10;i++){if(i===from*10)for(const id of down)s.N[id].down=true;if(up&&i===up*10)for(const id of down)s.N[id].down=false;tick(s,.1);if(i>=(secs-3)*10){err+=s.err;lat+=s.lat;k++}}
 return {ok:1-err/k,lat:lat/k,why:troubles(s),served:Object.fromEntries(s.nodes.map(n=>[n.id,Math.round(n.served)])),back:Object.fromEntries(s.nodes.filter(n=>n.q).map(n=>[n.id,Math.round(n.bl)]))}};
// Runs a design in steps: each one breaks (-id), repairs (+id), puts there as new (!id) or changes something, and waits. Gives {ok, why, say, warm} after each step.
window.story=(text,...steps)=>{const s=buildSim(sceneOf(read(text),300),300),out=[];for(const [what,secs,id] of steps){for(const w of what.split(' ').filter(Boolean)){if(w==='new'){s.f.got={};continue}if(w[0]==='!'){s.N[w.slice(1)].fresh=true;continue}const n=s.N[w.slice(1)];n.down=w[0]==='-';if(!n.down&&n.hit0!=null)n.warm=0}for(let i=0;i<secs*10;i++)tick(s,.1);out.push({ok:1-s.err,why:troubles(s)[0]||null,say:id?s.N[id].say:'',warm:id?s.N[id].warm:0})}return out};
window.nine=(k,traffic)=>{const s=buildSim(sceneOf(fromLesson(k)),traffic);for(let i=0;i<200;i++)tick(s,.1);return {ok:1-s.err,lat:s.lat,why:troubles(s)}};
window.shuffled=(i,text,times)=>{const c=CHALLENGES[i],out=[];for(let k=0;k<times;k++){const d=read(text);for(let a=d.parts.length-1;a>0;a--){const b=(k*7+a*3)%(a+1);[d.parts[a],d.parts[b]]=[d.parts[b],d.parts[a]]}const s=buildSim(sceneOf(d,c.traffic),c.traffic),T=s.test=newTest(c,d);for(let j=0;!T.over&&j<9000;j++)tick(s,.1);out.push(T.ok)}return out};
window.spare=(text,id,broken)=>{const s=buildSim(sceneOf(read(text),300),300),says=()=>{for(let i=0;i<40;i++)tick(s,.1);return s.N[id].say||''},before=says();s.N[broken].down=true;return [before,says()]};
// A stage can break one part of the start design (the email service). The design needs a part with that id, or nothing would break.
const same=(c,d)=>{for(const g of c.stages)if(g.part&&!d.parts.some(p=>p.id===g.part)){const p=d.parts.find(p=>p.t===c.start.parts.find(x=>x.id===g.part).t);if(!p)continue;const old=p.id;p.id=g.part;for(const l of d.links)for(const k of [0,1])if(l[k]===old)l[k]=g.part}return d};
window.challenge=(i,text,first)=>{const c=CHALLENGES[i],d=text?same(c,read(text)):c.start,s=buildSim(Object.assign(sceneOf(d,c.traffic),{kit:c.kit}),c.traffic),T=s.test=newTest(c,d);if(first)first(s);let k=0;for(;!T.over&&k<9000;k++)tick(s,.1);return {ok:T.ok,over:T.over,secs:Math.round(k/10),res:T.res,cost:T.cost,left:s.nodes.filter(n=>n.down).map(n=>n.id)}};
window.advice=(i,text)=>{const c=CHALLENGES[i],out=[];for(const traffic of [c.traffic,c.traffic*4,c.traffic*20]){const d=text?read(text):c.start;for(const down of [null,...d.parts.filter(p=>p.t!=='users').map(p=>p.id)]){const s=buildSim(Object.assign(sceneOf(d,traffic),{kit:c.kit}),traffic);if(down)s.N[down].down=true;for(let k=0;k<80;k++)tick(s,.1);out.push(...troubles(s).map(w=>w.fix))}}return [...new Set(out)]};
`);
const near = (a, b, tol = .02) => Math.abs(a - b) <= tol;
const say = (name, r) => process.env.SHOW && step(`${name}: ${JSON.stringify(r).slice(0, 900)}`);
const kit = await pg.evaluate(() => window.kit());

// A copy can only be made while the original is there.
const story = (...a) => pg.evaluate(a => window.story(...a), a), told = async (name, a, check) => { const r = await story(...a); say(name, r); if (!check(...r)) errors.push(`[${name}] ${JSON.stringify(r).slice(0, 900)}`); };
await Promise.all([
  // “new”: as if the replica was put there just now, after the database broke.
  told('a replica that came too late', ['users>app app>db app>replica db>replica', ['-db', 1, 'replica'], ['new', 15, 'replica'], ['+db', 3, 'replica'], ['-db', 8, 'replica']], (a, b, c, d) => near(b.ok, .5) && /before it could copy/.test(b.say) && /^Repair the database first/.test(b.why.fix) && !/takes over in a few/.test(b.why.fix) && c.ok > .99 && !c.say && d.ok > .99 && /took over/.test(d.say)),
  told('no replica yet', ['users>app app>db', ['-db', 5]], a => /^Repair the database first: a replica can’t copy/.test(a.why.fix)),
  told('a cache without a source', ['users>app app>db app>cache', ['-db -cache', 5, 'cache'], ['+cache', 30, 'cache'], ['+db', 30, 'cache']], (a, b, c) => b.warm === 0 && near(b.ok, .5) && c.warm > .99 && c.ok > .99),
  told('copies run out', ['users>app app>db app>cache', ['', 5, 'cache'], ['-db', 30, 'cache'], ['', 40, 'cache']], (a, b, c) => near(b.warm, .5, .03) && near(b.ok, .68, .03) && c.warm === 0 && near(c.ok, .5)),
  told('copies of one of two databases', ['users>app app>db app>db2 app>cache', ['-db2', 30, 'cache'], ['', 40, 'cache'], ['+db2', 30, 'cache'], ['-app -db2', 30, 'cache'], ['+app', 1, 'cache']], (a, b, c, d, e) => near(a.warm, .75) && near(a.ok, .84) && near(b.warm, .5) && near(b.ok, .75) && c.warm > .99 && c.ok > .99 && near(d.warm, .5) && near(e.warm, .5, .04) && near(e.ok, .84, .03)),
  told('copies of a database with a replica', ['users>app app>db app>db2 app>cache app>replica db2>replica', ['-db2', 70, 'cache'], ['-db', 70, 'cache']], (a, b) => a.warm > .99 && a.ok > .99 && near(b.warm, .5) && near(b.ok, .75)),
  told('a new cache beside a broken database', ['users>app app>db app>db2 app>cache', ['-db2 !cache', 40, 'cache'], ['+db2', 30, 'cache']], (a, b) => near(a.warm, .5) && near(a.ok, .75) && b.warm > .99),
  told('a CDN without servers', ['users>cdn cdn>app app>db', ['-app -cdn', 5, 'cdn'], ['+cdn', 30, 'cdn'], ['+app', 30, 'cdn']], (a, b, c) => b.warm === 0 && b.ok < .01 && c.ok > .99),
  told('a CDN with two load balancers, and no server', ['users>cdn cdn>lb cdn>lb2 lb>app lb2>app app>db', ['-app -cdn', 5, 'cdn'], ['+cdn', 30, 'cdn'], ['+app', 30, 'cdn']], (a, b, c) => b.warm === 0 && b.ok < .01 && c.ok > .99),
  // Two databases each keep half of the customers. A replica only knows those of the databases it copies.
  told('a replica of one of two databases', ['users>app app>db app>db2 app>replica db>replica', ['-db2', 15, 'replica'], ['+db2 -db', 15, 'replica']], (a, b) => near(a.ok, .75) && !a.say && near(b.ok, 1) && /took over/.test(b.say)),
  told('a replica of both databases', ['users>app app>db app>db2 app>replica db>replica db2>replica', ['-db2', 15, 'replica'], ['-db', 15, 'replica']], (a, b) => a.ok > .99 && b.ok > .99 && /took over/.test(b.say)),
  told('a replica that missed one database', ['users>app app>db app>db2 app>replica db>replica db2>replica', ['-db2', 1, 'replica'], ['new', 15, 'replica']], (a, b) => near(b.ok, .75) && /nothing from database 2/.test(b.say) && /^Repair database 2 first/.test(b.why.fix)),
  told('all servers behind a balancer', ['users>cdn cdn>lb lb>app lb>app2 app>db app2>db', ['-app -app2', 5]], a => a.ok > .4 && !/nobody gets an answer/.test(a.why.t) && /Repair one of the servers/.test(a.why.fix)),
  told('all servers, no CDN', ['users>lb lb>app app>db', ['-app', 5]], a => a.ok < .01 && /nobody gets an answer/.test(a.why.t) && /more than one spot/.test(a.why.fix)),
]);

// Which parts can be joined, and a reason in words for every pair that can't.
for (const [a, b, r] of kit.pairs) if (typeof r === 'string' ? r.length < 30 || /undefined/.test(r) : !Array.isArray(r)) errors.push(`${a} and ${b}: "${r}"`);
const joined = kit.pairs.filter(p => Array.isArray(p[2])).length; if (joined !== 28) errors.push(`${joined} pairs can be joined`);

// What each part does to the numbers
const play = async (name, text, opts, check) => { const r = await pg.evaluate(([t, o]) => window.play(t, o), [text, opts]); say(name, r); const bad = check(r); if (bad) errors.push(`[${name}] ${bad}: ${JSON.stringify(r).slice(0, 600)}`); };
const worst = (r, word) => !new RegExp(word).test(r.why[0]?.t || '') && `the first problem should be about "${word}"`;
await Promise.all([
  play('smallest shop', 'users>app app>db', {}, r => r.ok < .999 && 'loses requests' || r.why.length && 'complains' || !near(r.served.db, 150, 2) && 'the database gets the wrong share'),
  play('nothing there', 'users', {}, r => r.ok > .01 && 'answers without a server' || worst(r, 'nowhere to go')),
  play('no database', 'users>app', {}, r => !near(r.ok, .5) && 'only photos should work' || worst(r, 'no database')),
  play('one server too few', 'users>app app>db', { traffic: 1000 }, r => !near(r.ok, .5) && 'should answer half' || worst(r, 'is full: 1,000')),
  play('three without a balancer', 'users>app*3 app>db', { traffic: 1000 }, r => !near(r.ok, .5) && 'only one should work' || !/load balancer/.test(r.why[0].fix) && 'no advice about the balancer'),
  play('two without a balancer, quiet', 'users>app*2 app>db', {}, r => r.ok < .99 && 'fails' || worst(r, 'Only one of the 2')),
  play('three behind a balancer', 'users>lb lb>app*3 app>db', { traffic: 1200 }, r => r.ok < .99 && 'loses requests'),
  play('separate servers', 'users>lb lb>app lb>app2 app>db app2>db', { traffic: 900 }, r => r.ok < .99 && 'loses requests' || !near(r.served.app, r.served.app2, 2) && 'unfair shares'),
  play('one of them broken', 'users>lb lb>app lb>app2 app>db app2>db', { traffic: 400, down: ['app'] }, r => r.ok < .99 && 'the balancer sends people to a broken server'),
  play('balancer without servers', 'users>lb', {}, r => r.ok > .01 && 'answers' || worst(r, 'no servers')),
  play('CDN takes the photos', 'users>cdn cdn>app app>db', { traffic: 700 }, r => r.ok < .99 && 'loses requests' || !near(r.served.app, 700 * .525, 5) && 'wrong share'),
  play('CDN alone', 'users>cdn', {}, r => !near(r.ok, .475) && 'only photos should work' || worst(r, 'only has the photos')),
  play('CDN broken', 'users>cdn cdn>lb lb>app*2 app>db', { traffic: 700, down: ['cdn'] }, r => r.ok < .99 && 'visitors can’t get past it'),
  play('database full', 'users>lb lb>app*8 app>db', { traffic: 3500 }, r => worst(r, 'Database is full') || !/cache/.test(r.why[0].fix) && 'no advice about a cache'),
  play('cache helps', 'users>lb lb>app*8 app>db app>cache', { traffic: 3500 }, r => r.ok < .99 && 'loses requests' || !near(r.served.db, 3500 * .14, 20) && 'wrong share'),
  play('cache breaks', 'users>lb lb>app*8 app>db app>cache', { traffic: 3500, down: ['cache'] }, r => worst(r, 'Database is full')),
  play('cache without database', 'users>app app>cache', {}, r => !near(r.ok, .5) && 'copies can’t replace the database' || worst(r, 'no database')),
  play('replicas', 'users>lb lb>app*8 app>db app>replica*2 db>replica', { traffic: 3500 }, r => r.ok < .99 && 'loses requests' || !near(r.served.db, 350, 5) && 'reads still go to the database'),
  play('replica without a source', 'users>app app>replica', {}, r => !near(r.ok, .5) && 'an empty replica answers'),
  play('only a replica is connected', 'users>app app>replica db>replica', {}, r => !near(r.ok, .9) && 'orders should fail' || worst(r, 'replicas only answer reads')),
  play('database breaks, replica takes over', 'users>app app>db app>replica db>replica', { down: ['db'] }, r => r.ok < .99 && 'nobody takes over'),
  play('database breaks, no replica', 'users>app app>db', { down: ['db'] }, r => !near(r.ok, .5) && 'only photos should work' || worst(r, 'Database is broken')),
  play('two databases share', 'users>lb lb>app*6 app>db app>db2', { traffic: 2800 }, r => r.ok < .99 && 'loses requests' || !near(r.served.db, r.served.db2, 5) && 'unfair shares'),
  play('email in the way', 'users>app app>db app>notify', {}, r => r.lat < 90 && 'orders don’t wait' || worst(r, 'waits almost a second')),
  play('email on a queue', 'users>app app>db app>queue queue>worker worker>notify', {}, r => r.lat > 60 && 'orders still wait' || !near(r.served.notify, 30, 2) && 'emails get lost'),
  play('nobody at the queue', 'users>app app>db app>queue', {}, r => r.ok < .99 && 'visitors notice' || worst(r, 'nobody takes them out')),
  play('too few workers', 'users>lb lb>app*12 app>cache app>db app>queue queue>worker worker>notify', { traffic: 5000 }, r => r.ok < .99 && 'visitors notice' || r.back.queue < 500 && 'no backlog' || worst(r, 'Worker is full')),
  play('email service down behind a queue', 'users>app app>db app>queue queue>worker worker>notify', { down: ['notify'] }, r => r.ok < .99 && 'visitors notice' || r.back.queue < 200 && 'the jobs are gone'),
  play('two balancers, one breaks', 'users>lb users>lb2 lb>app*2 lb2>app app>db', { traffic: 400, down: ['lb'] }, r => r.ok < .99 && 'the spare doesn’t help'),
  // What a fresh pair of eyes found: silent failures, unfair shares, and explanations that weren't true.
  play('every server broken behind a balancer', 'users>lb lb>app*4 app>db', { down: ['app'] }, r => r.ok > .01 && 'answers' || worst(r, 'Server is broken, so nobody')),
  play('unequal spots behind a balancer', 'users>lb lb>app lb>app2*3 app>db app2>db', { traffic: 1800 }, r => r.ok < .99 && 'the small spot gets too much' || !near(r.served.app2, 3 * r.served.app, 5) && 'unfair shares'),
  play('queue broken', 'users>app app>db app>queue queue>worker worker>notify', { down: ['queue'] }, r => r.ok < .99 && 'visitors notice' || worst(r, 'emails get lost')),
  play('a balancer nobody uses', 'users>app*4 lb>app app>db', { traffic: 1800 }, r => !near(r.ok, .28) && 'it shares out requests it never sees' || !/Connect the visitors to the load balancer/.test(r.why[0].fix) && 'wrong advice'),
  play('some come in past the balancer', 'users>lb users>cdn cdn>app lb>app*4 app>db', { traffic: 1800 }, r => r.ok > .9 && 'all four servers work'),
  play('separate servers, one address', 'users>app users>app2 app>db app2>db', { traffic: 900 }, r => !near(r.ok, .556) && 'visitors know two addresses' || !/leads to server 1/.test(r.why[0].fix) && 'wrong advice'),
  play('a spare server', 'users>app users>app2 app>db app2>db', { down: ['app'] }, r => r.ok < .99 && 'the spare doesn’t take over'),
  play('two servers, two databases', 'users>lb lb>app lb>app2 app>db app2>db2', {}, r => worst(r, 'different databases')),
  play('database and email down', 'users>app app>db app>notify', { down: ['db', 'notify'] }, r => !near(r.ok, .5) && 'an order fails twice'),
  play('a full database with a cache and replicas', 'users>cdn cdn>lb lb>app*16 lb>app2*16 app>cache app2>cache app>db app2>db app>replica*6 app2>replica db>replica', { traffic: 18000 }, r => worst(r, 'Database is full') || !/second database/.test(r.why[0].fix) && 'advice that can’t help'),
  play('a CDN that isn’t connected', 'users>app app>db cdn', {}, r => r.why.length && 'complains'),
  play('an empty replica next to a good one', 'users>app app>db app>replica db>replica app>replica2', {}, r => r.ok < .99 && 'reads fail' || worst(r, 'Replica 2 is empty')),
  play('the other replica takes over', 'users>app app>db db>replica db>replica2 app>replica2', { down: ['db'] }, r => r.ok < .99 && 'the wrong replica takes over'),
  play('one server can’t reach the replica', 'users>lb lb>app lb>app2 app>db app2>db app>replica db>replica', { down: ['db'] }, r => !near(r.ok, .75, .03) && 'wrong share' || worst(r, 'took over from the database, but server 2 can’t reach it')),
  play('catching up', 'users>lb lb>app*12 app>cache app>db app>queue queue>worker worker>notify', { traffic: 3500, down: ['notify'], up: 15, secs: 18 }, r => !r.why.some(w => /catching up/.test(w.t)) && 'the backlog looks like new requests'),
  play('one balancer breaks', 'users>lb lb>app*2 app>db', { traffic: 400, down: ['lb'] }, r => r.ok > .01 && 'the shop is still open' || worst(r, 'Load balancer is broken')),
]);
step('45 designs behave as their parts should');

// The challenges: where you start isn't good enough, and there is more than one way to solve them.
const TRY = [
  { good: ['users>app app>db', 'users>app app>db app2>db users>app2'], bad: [['', 'Nobody'], ['users>app', '50'], ['users>app db', '50']] },
  { good: ['users>lb lb>app*4 app>db', 'users>lb lb>app*2 lb>app2*2 app>db app2>db', 'users>lb lb>app lb>app2*3 app>db app2>db', 'users>lb lb>app*2 lb>app2*2 app>db app>db2 app2>db app2>db2'], bad: [['users>app users>app2 users>app3 users>app4 app>db app2>db app3>db app4>db', '2'], ['users>app*4 lb>app app>db', '2'], ['', '28|27'], ['users>app*4 app>db', '2'], ['users>lb lb>app*3 app>db', '83']] },
  { good: ['users>cdn cdn>lb lb>app*8 app>db app>cache', 'users>cdn cdn>lb lb>app*7 app>db app>db2', 'users>cdn cdn>lb lb>app*3 lb>app2*4 app>db app2>db app>cache app2>cache'], bad: [['', ''], ['users>lb lb>app*12 app>db app>cache', 'costs 153'], ['users>cdn cdn>lb lb>app*8 app>db app>replica*2 db>replica', 'answer'], ['users>cdn cdn>lb lb>app*8 app>db app>cache app>replica*2 db>replica', 'costs 158'], ['users>cdn cdn>lb lb>app*9 app>db', 'answer']] },
  { good: ['users>lb lb>app*3 app>db app>queue queue>worker worker>notify', 'users>lb lb>app*3 app>db app>cache app>queue queue>worker*2 worker>notify'], bad: [['', 'average'], ['users>lb lb>app*3 app>db notify', 'emails'], ['users>lb lb>app*3 app>db app>queue notify', 'emails'], ['users>lb lb>app*3 app>db app>queue queue>worker notify', 'emails']] },
  { good: ['users>lb users>lb2 lb>app*7 lb2>app app>cache app>db app>replica*2 db>replica', 'users>cdn cdn>lb cdn>lb2 lb>app*7 lb2>app app>cache app>db app>replica*2 db>replica', 'users>lb users>lb2 lb>app*7 lb2>app app>db app>replica*3 db>replica'],
    bad: [['', 'breaks'], ['users>lb lb>app*7 app>cache app>db app>replica*2 db>replica', 'Load balancer breaks'], ['users>lb users>lb2 lb>app*6 lb2>app app>cache app>db app>replica*2 db>replica', 'One of the 6 servers breaks'], ['users>lb users>lb2 lb>app*7 lb2>app app>cache app>db', 'Database breaks|Cache breaks'], ['users>lb users>lb2 lb>app*10 lb2>app app>cache app>db app>replica*3 db>replica', 'costs']] },
];
if (kit.challenges.length !== 5 || TRY.length !== 5) errors.push('there should be 5 challenges');
for (const [i, t] of TRY.entries()) {
  const c = kit.challenges[i], run = d => pg.evaluate(([i, d]) => window.challenge(i, d), [i, d]);
  for (const d of t.good) { const r = await run(d); say(`${i + 1} good`, r); if (!r.ok) errors.push(`[${c.t}] fails: ${d}\n   ${JSON.stringify(r.res)}`); if (r.left.length && r.ok) errors.push(`[${c.t}] leaves ${r.left} broken`); if (r.secs > 130) errors.push(`[${c.t}] takes ${r.secs} s`); }
  for (const [d, word] of t.bad) {
    const r = await run(d), last = r.res[r.res.length - 1]; say(`${i + 1} bad`, r);
    if (r.ok || !r.over) errors.push(`[${c.t}] ${r.over ? 'passes' : 'never ends'}: ${d || '(the start)'}`);
    else if (!new RegExp(word).test(`${last.t} ${last.say}`)) errors.push(`[${c.t}] ${d || '(the start)'}: "${last.t}: ${last.say}" doesn't mention ${word}`);
  }
  // Only parts on offer (or given) are needed.
  for (const d of t.good) for (const p of d.match(/[a-z]+(?=\d*(\*|>|\s|$))/g)) if (p !== 'users' && !c.kit.includes(p) && !c.start.parts.some(x => x.t === p)) errors.push(`[${c.t}] needs a part it doesn't offer: ${p}`);
  // Whatever goes wrong, the advice only names parts you can use here.
  const given = new Set([...c.kit, ...c.start.parts.map(p => p.t)]), words = { cdn: /CDN/, lb: /load balancer/i, cache: /cache/i, replica: /replica/i, queue: /queue/i, worker: /worker/i }, own = d => !Object.keys(words).some(p => !given.has(p) && new RegExp('(^|[ >])' + p + '\\d*(\\*|>| |$)').test(d));
  for (const d of ['', ...t.good, ...t.bad.map(b => b[0])]) if (own(d)) for (const fix of await pg.evaluate(([i, d]) => window.advice(i, d), [i, d])) for (const p of Object.keys(words)) if (!given.has(p) && words[p].test(fix)) errors.push(`[${c.t}] suggests a ${p}, which isn’t offered: “${fix}”`);
  step(`${c.t}: ${t.good.length} solutions pass, ${t.bad.length} others fail`);
}
// Leave one connection out of a working design. The advice names the connection, never a part that's there already, and following it is enough.
const NAMES = { users: /visitors/i, cdn: /CDN/, lb: /load balancer/i, app: /servers?\b/i, cache: /cache/i, db: /database/i, replica: /replica/i, queue: /queue/i, worker: /worker/i, notify: /email service/i }, kindOf = w => w.replace(/\d*(\*\d+)?$/, '');
let left = 0; for (const [i, d] of [[1, 'users>lb lb>app*4 app>db'], [2, 'users>cdn cdn>lb lb>app*8 app>cache app>db'], [3, 'users>lb lb>app*4 app>db app>queue queue>worker*2 worker>notify'],
  [4, 'users>lb users>lb2 lb>app*4 lb>app2*4 lb2>app lb2>app2 app>cache app2>cache app>db app2>db app>replica app2>replica db>replica'], [4, 'users>cdn cdn>lb cdn>lb2 lb>app*4 lb>app2*4 lb2>app lb2>app2 app>cache app2>cache app>db app2>db app>replica app2>replica db>replica']]) {
  const all = d.split(' '), size = Object.fromEntries([...d.matchAll(/([a-z]+\d*)\*(\d+)/g)].map(m => [m[1], m[2]]));
  for (const gone of all) {
    const rest = all.filter(l => l !== gone).join(' ') + gone.replace(/\*\d+/, '').split('>').map(n => ` ${n}${size[n] ? '*' + size[n] : ''}`).join(''), r = await pg.evaluate(([i, d]) => window.challenge(i, d), [i, rest]), bad = r.res.find(x => !x.ok); if (r.ok) continue; left++;
    const fix = bad.trouble?.fix || '', said = `${bad.trouble?.t} ${fix}`, [a, b] = gone.split('>').map(kindOf);
    if (!/^Connect /.test(fix) || !NAMES[b].test(said) || !NAMES[a].test(said) && !/^Connect (it|them)/.test(fix) || /\b(Add|Give|Put|second)\b/.test(fix)) errors.push(`[${kit.challenges[i].t}] without ${gone}: “${said}”`);
  }
}
for (const [d, want, not] of [ // the tips a fresh pair of eyes got stuck on
  ['users>cdn cdn>lb users>lb2 lb>app*8 lb2>app app>cache app>db app>replica*2 db>replica', /^Connect the CDN to load balancer 2 too/, /second load balancer/],
  ['users>lb users>lb2 lb>app*8 lb2>app app>cache app>db replica*2', /^Connect the database to the replica.*Connect the server to the replica/, /if your servers/]]) {
  const r = await pg.evaluate(d => window.challenge(4, d), d), fix = r.res.find(x => !x.ok)?.trouble?.fix || ''; left++; if (!want.test(fix) || not.test(fix)) errors.push(`challenge 5, ${d}: “${fix}”`);
}
{ const r = await pg.evaluate(() => window.spare('users>cdn cdn>lb users>lb2 lb>app lb2>app app>db', 'lb2', 'lb')); if (r.some(t => !/takes over when the CDN breaks/.test(t))) errors.push(`a spare that can’t stand in for load balancer 1: “${r.join('” “')}”`); }
for (const [i, d, want] of [ // two servers, and only one of them uses what would help
  [2, 'users>cdn cdn>lb lb>app*4 lb>app2*4 app>db app2>db app>cache', /^Connect server 2 to the cache too/], [3, 'users>lb lb>app*4 lb>app2 app>db app2>db app>queue app2>notify queue>worker*2 worker>notify', /^Connect server 2 to the queue/]]) {
  const r = await pg.evaluate(([i, d]) => window.challenge(i, d), [i, d]), fix = r.res.find(x => !x.ok)?.trouble?.fix || ''; left++; if (!want.test(fix)) errors.push(`challenge ${i + 1}, ${d}: “${fix}”`);
}
step(`${left} designs with a connection missing: the advice says which one`);
// The verdict depends on the design, never on the order you placed things in, on what broke before, or on a cold cache.
const order = await pg.evaluate(() => window.shuffled(4, 'users>cdn cdn>lb cdn>lb2 lb>app*6 lb2>app app>cache app>db app>replica*2 db>replica', 12));
if (new Set(order).size !== 1) errors.push(`challenge 5: the order of placing parts changes the verdict: ${order}`);
if (!await pg.evaluate(() => window.challenge(2, 'users>cdn cdn>lb lb>app*8 app>db app>cache', s => { for (const n of s.nodes) n.warm = 0; }).ok)) errors.push('challenge 3: a cold CDN at the start changes the verdict');
const shop = await pg.evaluate(() => window.nine({ srv: 6, lb: 1, cdn: 1, cache: 1, rep: 0, q: 1 }, 5000)); if (shop.ok < .99 || shop.lat > 100 || shop.why.length) errors.push('the finished shop of lesson 9 has problems here: ' + JSON.stringify(shop));
step('verdicts don’t depend on the order or the past, and lesson 9’s shop works here too');
await finish();
