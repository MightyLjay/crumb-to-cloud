/* ---------- Write the missing line ---------- */
// One exercise per lesson, always in JavaScript, because the browser can run that.
// at: the part that runs this code. say: what the line must do. code: the listing, with ¤ where the line is missing.
// uses: names the test supplies. out: what the listing hands to the test. makes: the name the next line needs.
// test(w, make): runs in the worker. make(names) starts the program and gives back `out`; w has the clock and a small web server.
//   It returns what it measured, and never looks at the text of the line, so every correct solution passes.
// judge(r): what is wrong, in plain words, or nothing when it works. show(s, r): what those measurements do to the model.
// crash(s, word): what the model does when the program can't run at all. Left out: the part at `at` fails every request.
// k(r): knob values for the scene, when it isn't the lesson's own.
const share=(a,b)=>b?a/b:0;
const WRITE=[
{at:'app',uses:'express db',out:'app',makes:'product',
 say:'The line that asks the database is gone, so every visitor gets an error. Write it: find the product with this `id` and call it `product`.',
 code:`import express from 'express';
const app = express();

app.get('/products/:id', async (req, res) => {
  const id = req.params.id;
  ¤
  res.json(product);
});

app.listen(3000);`,
 hints:['The database is called `db`. Give it the `id`, and it can `find` one product.','A database needs time to answer. The word `await` waits for it.','Fill in the gaps: `const product = await db.___(___);`'],
 win:'Every visitor gets the right product again.||The browser ran your line four times, for products 42, 7, 318 and 42 again.',
 test:async(w,make)=>{
  const item=n=>({id:String(n),name:['Mug','Lamp','Plate','Chair'][n%4],price:5+n%40}),s=w.server(),r={right:0,n:4,rows:0};
  const db={find:async id=>{r.rows++;await w.wait(10);return id>=1&&id<=1000?item(+id):null},findAll:async()=>{r.rows+=1000;await w.wait(200);return Array.from({length:1000},(x,i)=>item(i+1))}};
  make({express:s.express,db});
  for(const id of ['42','7','318','42']){
   const a=await s.call('get /products/:id',{params:{id}});if(a.err)throw a.err;if(a.promise)r.promise=true;
   let got=null;try{got=JSON.parse(a.body)}catch(e){/* nothing came back */}
   if(got&&got.id===id&&got.price===item(+id).price)r.right++;else if(!r.asked){r.asked=id;r.got=got&&got.id||null}
  }
  r.rows/=r.n;return r},
 judge:r=>r.promise?'The answer left before the database had replied, so visitors got an empty `{}`. Put `await` in front of `db`.'
  :r.right<r.n?(r.got===r.asked?`Someone asked for product ${r.asked}, and the name or price that came back was wrong. The real product is in the database.`:r.got?`Someone asked for product ${r.asked} and got product ${r.got}. Search with \`id\`, so everyone gets what they asked for.`:`Someone asked for product ${r.asked} and got nothing. Is it the product with this \`id\` that you send back?`)
  :r.rows>2?'The answers are right, but the database reads all 1,000 products for every visitor, and it’s swamped. Ask for just one.':'',
 show:(s,r)=>{const {app,db}=s.N,all=r.rows>2;app.fail=1-share(r.right,r.n);app.note=app.fail?'wrong answers':'';db.capMul=all?.05:1;db.latMul=all?12:1}},

{at:'lb',uses:'isHealthy',out:'pickServer',makes:'server',
 say:'The load balancer knows which servers are `ready` and counts every `turn`, but it never picks one. Write the line that takes the next `server`.',
 code:`const servers = ['A', 'B', 'C'];
let turn = 0;

function pickServer() {
  const ready = servers.filter(isHealthy);
  ¤
  turn = turn + 1;
  return server;
}`,
 hints:['`ready` is a list. `ready[0]` is the first server in it, `ready[1]` the second.','`turn` keeps growing, but the list is short. `%` gives what is left after dividing, so the count starts again at 0.','Fill in the gaps: `const server = ready[turn % ready.___];`'],
 win:'All three servers share the work again.||The browser asked for a server 3,000 times, then broke one server after another and asked again. Nobody was sent to a broken one.',
 test:async(w,make)=>{
  const by={};
  for(const broken of ['','A','B','C','AB','AC','BC','ABC']){const pick=make({isHealthy:x=>!broken.includes(x)}),n={A:0,B:0,C:0,none:0,bad:0};for(let i=0;i<3000;i++){const x=pick();if(x==='A'||x==='B'||x==='C'){n[x]++;if(broken.includes(x))n.bad++}else n.none++}by[broken]=n}
  return {by}},
 // Which servers have to be broken to make it go wrong: none, one, or nothing helps (null means it always works).
 weak:r=>{const all=r.by[''],m=[all.A,all.B,all.C];if(all.none||Math.max(...m)>1650||Math.min(...m)<450)return '';const x=['B','A','C'].find(b=>{const n=r.by[b];return n.none||n.bad||Math.max(n.A,n.B,n.C)>2250});return x||null},
 judge:r=>{
  const b=WRITE[1].weak(r);if(b===null)return '';
  const n=r.by[b],ids=['A','B','C'],most=ids.reduce((a,x)=>n[a]>=n[x]?a:x),least=ids.reduce((a,x)=>n[a]<=n[x]?a:x);
  if(b)return n.bad?`Server ${b} broke, and it still got requests. Choose from \`ready\`, not from \`servers\`.`:n.none?`Server ${b} broke, so only two servers are ready, but your line still counts to 3. Use \`ready.length\`.`:`Server ${b} broke, and one of the other two got almost everything.`;
  return n.none===3000?'No request got a server. Take one from the list `ready`.':n.none?'It worked for the first few requests, and then the list ran out: there is no fourth server. `%` brings the count back to 0.':n[most]>1650?`Server ${most} got ${Math.round(n[most]/30)}% of all requests, more than it can handle. Use \`turn\`, so they take turns.`:`Server ${least} hardly got any requests, so the others have to do its work.`},
 show:(s,r)=>{
  const N=s.N,b=WRITE[1].weak(r),ids=['a','b','c'];if(b&&!s.f.broke){s.f.broke=1;N[b.toLowerCase()].down=true}
  const n=r.by[ids.filter(i=>N[i].down).join('').toUpperCase()],ok=3000-n.none;N.lb.d.bal=false;N.lb.fail=n.none/3000;N.lb.note=n.none?'nowhere to go':'';N.lb.split={a:share(n.A,ok),b:share(n.B,ok),c:share(n.C,ok)};
  for(const i of ids){const idle=!N[i].down&&ok>0&&n[i.toUpperCase()]<300;N[i].flag=idle;N[i].note=idle?'hardly used':''}}},

{at:'app',uses:'cache db',out:'getProduct',
 say:'The code looks in the cache, but nothing is ever put there, so everybody still goes to the database. Write the line that keeps a copy for a while.',
 code:`async function getProduct(id) {
  const saved = await cache.get(id);
  if (saved) return saved;

  const product = await db.find(id);
  ¤
  return product;
}`,
 hints:['`cache.get` takes a copy out. The one that puts a copy in is `cache.set`.','It needs three things: the name to store it under, the thing to store, and how long to keep it.','Fill in the gaps: `await cache.set(id, ___, { ttl: ___ });`'],
 win:'Most visitors are served from the cache, and the database can breathe.||The browser sent 1,500 visitors through your line in 25 fast-forwarded minutes. The price changed along the way, and visitors saw the new one in time.',
 test:async(w,make)=>{
  const store=new Map(),ids=['42','7','318','90','5'],r={n:1500,reads:0,sets:0,wrong:0,old:0};let price=9;
  const cache={get:async k=>{await w.wait(1);const x=store.get(String(k));return x&&x.until>w.now()?x.v:null},
   set:async(k,v,o)=>{r.sets++;const t=typeof o==='number'?undefined:o&&(o.ttl??o.EX);if(r.sets===1&&t!=null)r.ttl=Number(t);store.set(String(k),{v,until:t==null?Infinity:w.now()+t*1000});await w.wait(1)}};
  const db={find:async id=>{r.reads++;await w.wait(10);return {id:String(id),name:'Product '+id,price:String(id)==='42'?price:20}}};
  const get=make({cache,db});
  for(let i=0;i<r.n;i++){
   await w.goTo(i*1000);if(i===300)price=12;const id=ids[Math.floor(w.random()*5)],x=await w.run(()=>get(id));if(x.err)throw x.err;
   if(!x.v||x.v.id!==id){if(!r.wrong++){r.asked=id;r.got=x.v&&x.v.id||null}}else if(i>=300&&id==='42'&&x.v.price===9)r.old=i-300;
  }
  r.hit=1-r.reads/r.n;return r},
 judge:r=>r.wrong?(r.got?`Someone asked for product ${r.asked} and got product ${r.got}, because the copy was stored under the wrong name. The first thing you give \`cache.set\` is that name: \`id\`.`:`Someone asked for product ${r.asked} and got something else. Store the \`product\` itself.`)
  :!r.sets?'The cache stays empty, so every visitor still goes to the database.'
  :r.hit<.6?(r.ttl<60?`Copies live for only ${r.ttl} second${r.ttl===1?'':'s'}, so most visitors come too late. Keep them longer.`:'Copies go into the cache, but nobody finds them again. Store them under `id`.')
  :r.old>900?(r.ttl?`These copies live for ${r.ttl.toLocaleString('en-US')} seconds. The price changed, and visitors kept seeing the old one. Try a minute.`:'Copies never run out. The price changed, and visitors kept seeing the old one. Add a time to live: `{ ttl: 60 }`.'):'',
 show:(s,r)=>{const {app,cache}=s.N,old=r.old>900;cache.hit=r.hit;cache.warm=1;app.split={db:1-r.hit};app.fail=share(r.wrong,r.n);app.note=app.fail?'wrong answers':'';cache.flag=old;cache.note=old?'old prices':''}},

{at:'app',uses:'app',out:'app',
 say:'The photo goes out without a note, so the CDN keeps no copy and every visitor waits for the long trip. Write the note: keep this for an hour.',
 code:`app.get('/photos/:name', (req, res) => {
  ¤
  res.sendFile(req.params.name, { root: 'photos' });
});`,
 hints:['A note on an answer is called a header. `res.set(name, value)` adds one.','The header is called `Cache-Control`, and its value says `max-age=` with a number of seconds. An hour has 3,600.','Fill in the gaps: `res.set(\'Cache-Control\', \'max-age=___\');`'],
 win:'The CDN keeps a copy near your visitors, so hardly anyone takes the long way.',
 test:async(w,make)=>{
  const s=w.server(),r={n:2000,trips:0};make({app:s.app});let until=-1;
  for(let i=0;i<r.n;i++){
   await w.goTo(i*25e3);if(w.now()<until)continue;r.trips++;
   const a=await s.call('get /photos/:name',{params:{name:'mug.jpg'}});if(a.err)throw a.err;
   const note=a.headers['cache-control'],age=/(?:^|[\s,])(?:s-maxage|max-age)\s*=\s*"?(\d+)/i.exec(note||''),no=/no-store|no-cache|private/i.test(note||'');
   if(i===0)Object.assign(r,{file:a.file||null,note:note==null?null:note,other:Object.keys(a.headers).filter(k=>k!=='cache-control')[0]||null,age:age?+age[1]:null,no});
   until=age&&!no?w.now()+age[1]*1000:-1;
  }
  r.hit=1-r.trips/r.n;return r},
 judge:r=>!r.file?'The photo itself never arrived.'
  :r.note==null?(r.other?`There’s a note called “${r.other}”, but the CDN only reads the one called \`Cache-Control\`.`:'The photo still goes out without a note for the CDN.')
  :r.no?`“${r.note}” tells the CDN *not* to keep a copy.`
  :r.age==null?`The note says “${r.note}”, and the CDN can’t read that. Write \`max-age=\` and then the seconds.`
  :r.hit<.6?`The CDN throws its copy away after ${r.age} second${r.age===1?'':'s'}, so most visitors still wait for the long trip.`:'',
 show:(s,r)=>{s.N.cdn.hit=r.hit}},

{at:'app',uses:'replicas primary pickOne',out:'chooseDb',
 say:'Every question goes to the primary, and it can’t keep up. Write the line that sends reads to `pickOne(replicas)` instead.',
 code:`function chooseDb(sql) {
  ¤
  return primary;
}`,
 hints:['A read starts with the word SELECT. `sql.startsWith(…)` checks how a text starts.','You need `if (…) return …;` The question goes between the brackets, and one of the replicas comes after `return`.','Fill in the gaps: `if (sql.startsWith(___)) return pickOne(___);`'],
 win:'The replicas answer the reads, and the primary has time for new orders.||The browser tried 1,800 reads and 200 writes. One kind of write even had the word SELECT in the middle.',
 test:async(w,make)=>{
  const two=['replica 1','replica 2'];let t=0;const choose=make({replicas:two,primary:'primary',pickOne:l=>l[t++%l.length]});
  const reads=['SELECT * FROM orders WHERE customer = 7','SELECT name, price FROM products','SELECT COUNT(*) FROM orders'],writes=["INSERT INTO orders VALUES (981, 'Mug')",'UPDATE products SET price = 12 WHERE id = 42','DELETE FROM carts WHERE id = 3','INSERT INTO archive SELECT * FROM orders'];
  const r={reads:0,writes:0,late:0,one:0,two:0,lost:0,tricky:0,none:0};
  for(let i=0;i<2000;i++){
   const write=i%10===9,sql=write?writes[(i-9)/10%4]:reads[i%3],to=choose(sql);r[write?'writes':'reads']++;
   if(to!=='primary'&&!two.includes(to)){r.none++;continue}
   if(write){if(to!=='primary'){r.lost++;if(sql.includes('SELECT'))r.tricky++}}else if(to==='primary')r.late++;else r[to==='replica 1'?'one':'two']++;
  }
  return r},
 judge:r=>r.none?'Some questions got no database at all. Return `pickOne(replicas)`, which gives you one of them.'
  :r.lost?(r.lost===r.tricky?'“INSERT INTO archive SELECT …” has the word SELECT in it too, but it writes. Look at how the text *starts*.':'New orders went to a replica. Replicas only answer reads, so those orders are lost.')
  :r.late>180?'Reads still go to the primary, so it stays full.'
  :Math.max(r.one,r.two)>.8*r.reads?'All reads go to the same replica, and the other one has nothing to do. `pickOne` spreads them out.':'',
 show:(s,r)=>{const {app,db,rep}=s.N,all=r.reads+r.writes,ok=all-r.none,go=r.one+r.two+r.lost;rep.n=2;app.split={db:share(ok-go,ok),rep:share(go,ok)};app.fail=r.none/all;app.note=r.none?'no database':'';rep.fail=share(r.lost,go);rep.note=r.lost?'orders lost':'';rep.capMul=go?Math.min(1,go/(2*Math.max(r.one,r.two,1))):1;db.flag=false}},

{at:'app',uses:'app db emailQueue sendEmail Worker',out:'app',k:r=>r&&r.direct?{direct:r.wait>400?'s':'a'}:{},
 say:'Orders are saved, but nobody gets a “thank you” email. Write the line that puts a job called `thanks` on the queue, with the `order` in it.',
 code:`app.post('/orders', async (req, res) => {
  const order = await db.save(req.body);
  ¤
  res.json({ ok: true });
});

// worker.js, a separate program
new Worker('email', async (job) => {
  await sendEmail(job.data);
});`,
 hints:['The queue is called `emailQueue`, and you `add` jobs to it.','A job needs a name in quotes and the data the worker will use.','Fill in the gaps: `await emailQueue.add(\'thanks\', ___);`'],
 win:'Customers get their answer at once, and the workers send the emails.||The browser placed ten orders and broke the email service for three of them. The queue kept those jobs, and they went out later.',
 test:async(w,make)=>{
  const s=w.server(),r={n:10,answered:0,wait:0,adds:0,direct:0,blank:0},sent=new Set(),jobs=[];let down=false,id=980,work=null,inside=false;
  const sendEmail=async o=>{if(!inside)r.direct++;await w.wait(900);if(down)throw new Error('The email service is down');if(o&&o.id>980)sent.add(o.id);else r.blank++};
  make({app:s.app,sendEmail,db:{save:async b=>{await w.wait(20);return {id:++id,...b}}},emailQueue:{add:async(name,data)=>{await w.wait(1);r.adds++;jobs.push({name,data})}},Worker:function(q,f){work=f}});
  // The other program: takes a job, and puts it back for later when it fails.
  const loop=async()=>{for(;;){const j=jobs.shift();if(!j){await w.wait(200);continue}try{inside=true;const p=work({name:j.name,data:j.data});inside=false;await p}catch(e){jobs.push(j);await w.wait(5000)}}};loop();
  for(let i=0;i<r.n;i++){await w.goTo(i*4000);down=i>3&&i<7;const a=await s.call('post /orders',{body:{item:'Mug'}});if(a.err&&!/email service/.test(a.err.message))throw a.err;if(a.sent)r.answered++;r.wait+=a.ms/r.n}
  down=false;await w.goTo(w.now()+6e4);r.sent=sent.size;return r},
 judge:r=>r.wait>400?'Emails go out, but every customer waits almost a second for theirs. Put a job on the queue instead: `emailQueue.add(…)`.'
  :r.answered<r.n?'When the email service had a problem, customers couldn’t buy anything.'
  :r.blank?'The emails don’t say which order they’re about. Put the `order` in the job.'
  :!r.sent?'Orders come in, but still nobody gets an email.'
  :r.sent<r.n?`Fast, but the email service was down for a moment, and ${r.n-r.sent} emails are gone for good. A queue keeps the job and tries again.`:'',
 show:(s,r)=>{const {app,mail}=s.N,lost=r.n-r.sent;app.split={db:1,q:Math.min(1,r.adds/r.n),mail:Math.min(1,r.direct/r.n)};mail.flag=lost>0&&r.wait<=400||r.blank>0;mail.note=!mail.flag?'':r.blank?'which order?':r.sent?`${lost} of ${r.n} lost`:'no emails'}},

{at:'app',uses:'fetch reviewsUrl',out:'getReviews',
 say:'Reviews take 4 seconds today, and the shop waits for each one. Write the option that makes `fetch` give up after about 300 milliseconds.',
 code:`async function getReviews(id) {
  try {
    const res = await fetch(reviewsUrl + id, {
      ¤
    });
    return await res.json();
  } catch {
    return [];
  }
}`,
 hints:['The option is called `signal`. It tells `fetch` when to stop. Options look like `name: value`.','`AbortSignal.timeout(…)` makes a signal that says stop after a number of milliseconds.','Fill in the gaps: `signal: AbortSignal.___(___),`'],
 win:'The page appears without the reviews, and the shop stays open.||The browser tried your line on five good days and five bad ones. On good days the reviews still arrive.',
 test:async(w,make)=>{
  const r={n:5,good:0,wait:0,calls:0};let takes=80;
  const fetch=(url,o)=>new Promise((ok,no)=>{r.calls++;const g=o&&o.signal;if(g!=null&&!(g instanceof AbortSignal)){r.odd=true;no(new TypeError('signal is not an AbortSignal'));return}if(g&&g.aborted){no(g.reason);return}
   w.later(()=>ok({ok:true,status:200,json:async()=>[{stars:4}]}),takes);if(g)g.addEventListener('abort',()=>no(g.reason))});
  const get=make({fetch,reviewsUrl:'https://reviews.example/'});
  for(takes of [60,80,120,90,70]){const x=await w.run(()=>get('42'));if(x.err)throw x.err;if(Array.isArray(x.v)&&x.v.length)r.good++}
  for(takes of [4000,4000,4000,4000,4000]){const x=await w.run(()=>get('42'));if(x.err)throw x.err;r.wait+=x.ms/r.n}
  return r},
 judge:r=>!r.calls?'Your line itself caused an error, and `catch` hid it, so `fetch` never even started. Check the spelling.'
  :r.odd?'`signal` needs the thing that `AbortSignal.timeout(…)` gives you.'
  :r.good<r.n?'Too strict: on a normal day the reviews take up to 120 ms, and your line gives up before that.'
  :r.wait>3900?'Nothing changed: the shop still waits the full 4 seconds.'
  :r.wait>390?`The shop still waits ${fms(r.wait)} for every visitor, and its places fill up. Give up sooner.`:'',
 show:(s,r)=>{const n=s.N.rev,cut=r.wait<3900;n.latMul=Math.max(r.wait,1)/80;n.flag=true;n.note=r.good<r.n?'never in time':cut?`cut off at ${fms(r.wait)}`:'takes 4 s'}},

{at:'app',uses:'shardA shardB shardC',out:'shardFor',
 say:'Orders come in, and nobody knows which shard they belong to. Write the line that chooses one from `shards`, always the same for the same customer.',
 code:`const shards = [shardA, shardB, shardC];

function hash(text) {
  let sum = 0;
  for (const c of text) sum += c.charCodeAt(0);
  return sum;
}

function shardFor(customer) {
  ¤
}`,
 hints:['`hash(customer)` turns a name into a number, always the same one.','That number is far bigger than 3. You know the trick from lesson 2: `%` brings it back to 0, 1 or 2.','Fill in the gaps: `return shards[hash(___) % shards.___];`'],
 win:'Every customer has a shard, and always finds it again.||The browser tried 900 made-up customers, each of them twice.',
 test:async(w,make)=>{
  const find=make({shardA:'A',shardB:'B',shardC:'C'}),r={n:900,A:0,B:0,C:0,none:0,moved:0},names=['ana','ben'],first=[];
  while(names.length<r.n)names.push(Array.from({length:3+Math.floor(w.random()*6)},()=>String.fromCharCode(97+Math.floor(w.random()*26))).join(''));
  for(const x of names){const s=find(x);first.push(s);if(s==='A'||s==='B'||s==='C')r[s]++;else r.none++}
  names.forEach((x,i)=>{const s=find(x);if(s!==first[i]&&!r.moved++)Object.assign(r,{who:x,from:String(first[i]),to:String(s)})});
  return r},
 judge:r=>{
  const ids=['A','B','C'],most=ids.reduce((a,b)=>r[a]>=r[b]?a:b),least=ids.reduce((a,b)=>r[a]<=r[b]?a:b);
  return r.none===r.n?'Nobody got a shard. Either nothing is handed back (use `return`), or the number is too big: there are only shards 0, 1 and 2.':r.none?'Many customers got no shard. “ana” becomes 304, but there are only shards 0, 1 and 2. `%` brings the number back.'
   :r.moved?`The first time, “${r.who}” went to shard ${r.from}, and the second time to shard ${r.to}. Now nobody can find those orders. Use \`hash(customer)\`.`
   :r[most]>.55*r.n?`${r[most]===r.n?'All':'Most'} customers ended up in shard ${most}, and it can’t take that many. Let \`hash(customer)\` spread them out.`:r[least]<.15*r.n?`Shard ${least} stays almost empty, so the others do its work.`:''},
 show:(s,r)=>{const {app}=s.N,ok=r.n-r.none;app.split={a:share(r.A,ok),b:share(r.B,ok),c:share(r.C,ok)};app.fail=Math.min(1,(r.none+r.moved)/r.n);app.note=r.none?'no shard':r.moved?'orders not found':'';
  for(const i of ['a','b','c']){const idle=ok>0&&r[i.toUpperCase()]<.15*r.n;s.N[i].flag=idle;s.N[i].note=idle?'almost empty':''}}},

{at:'app',uses:'',out:'serversNeeded',k:()=>({srv:1,lb:1,cdn:0,cache:1,rep:2,q:1,rush:2900}),
 say:'Traffic goes up and down all day, and the shop is stuck with one server. Write the line that says how many it needs.',
 code:`const perServer = 500; // requests a second

// The cloud asks this again every few seconds
function serversNeeded(traffic) {
  ¤
}`,
 hints:['Divide: how many times does `perServer` fit into `traffic`? And hand the answer back with `return`.','1,200 divided by 500 is 2.4, and there are no half servers. `Math.ceil(…)` always rounds up.','Fill in the gaps: `return Math.___(traffic / ___);`'],
 win:'The shop now grows when it’s busy and shrinks when it’s quiet: **autoscaling**, and you just wrote it.||In real life a new server needs a minute or two to start, so people add one extra to be safe.',
 test:async(w,make)=>{const need=make({}),table=[];for(let t=0;t<=9000;t+=50){const n=need(t);table.push(typeof n==='number'&&isFinite(n)?n:null)}return {table}},
 got:n=>n==null?1:Math.max(1,Math.min(16,Math.floor(n))),
 waste:(n,t)=>n>2+1.5*Math.max(1,Math.ceil(t/500)),
 judge:r=>{
  const got=WRITE[8].got,few=r.table.findIndex((n,i)=>i<=60&&got(n)*500<i*50),n=r.table[few],t=(few*50).toLocaleString('en-US');
  if(r.table.every(x=>x==null))return 'The cloud didn’t get a number, so it stays at one server. Did you `return` one?';
  if(few>=0)return n==null?`At ${t} requests a second the cloud didn’t get a number.`:n%1&&Math.ceil(n)*500>=few*50?`At ${t} requests a second you asked for ${+n.toFixed(1)} servers. There are no half servers, so the cloud starts ${got(n)}, and that’s too few. Round up.`:`At ${t} requests a second you start ${got(n)} server${got(n)===1?'':'s'}, and ${got(n)===1?'it':'they'} can answer only ${(got(n)*500).toLocaleString('en-US')}.`;
  const much=r.table.findIndex((x,i)=>i<=60&&WRITE[8].waste(got(x),i*50));
  return much<0?'':`Nobody has to wait, but at ${much*50} requests a second you pay for ${got(r.table[much])} servers when ${Math.max(1,Math.ceil(much/10))===1?'one is':Math.ceil(much/10)+' are'} enough.`},
 show:(s,r,dt)=>{const h=s.f.hour=((s.f.hour??8)+dt*1.2)%24;s.mul.u=.1+.9*(.5-.5*Math.cos((h-3)/24*2*Math.PI));s.N.u.note=`${String(Math.floor(h)).padStart(2,'0')}:00`;const a=s.N.app,t=s.traffic*s.mul.u;a.n=WRITE[8].got(r.table[Math.min(r.table.length-1,Math.ceil(t/50))]);a.flag=WRITE[8].waste(a.n,t);a.note=a.flag?'far too many':''},
 crash:(s,word,dt)=>{WRITE[8].show(s,{table:[]},dt);s.N.app.note=word}}
];
// What went wrong before the test could measure anything, for a beginner.
function explain(x,ex){
 if(x.blocked)return 'This browser doesn’t let the page run your line, so it can’t be checked here. Try another browser.';
 if(x.endless)return 'Your line never finishes, so the server hangs and nobody gets an answer. Is something repeating forever?';
 if(x.syntax)return /await is only valid/.test(x.syntax)?'`await` only works inside an `async` function, and this one isn’t.':/already been declared|redeclaration|duplicate variable/i.test(x.syntax)?`That name is already taken: ${x.syntax}. Choose the one the next line needs.`:`JavaScript can’t read this line. Does every bracket and quote have a partner? The browser says: “${x.syntax}”.`;
 const m=x.err.message,a=/(\S+) is not defined|find variable: (\S+)/.exec(m),b=/(\S+) is not a function/.exec(m),c=/reading '(.+?)'|evaluating '.*?\.?(\w+)'/.exec(m);
 if(a){const n=a[1]||a[2];return n===ex.makes?`The next lines need something called \`${n}\`, and your line doesn’t make it. Start with \`const ${n} = …\`.`:`There’s nothing called \`${n}\` here. Check the spelling: capital letters count too.`}
 if(b)return `There’s no \`${b[1]}\` to call. Check the spelling.`;
 if(c)return `Your line asks for \`.${c[1]||c[2]}\` of something that is empty. The program stopped there.`;
 return `The program stopped with an error: “${m}”.`;
}
// {ok, why}: the verdict on one run. word: what the model says next to a program that can't run.
function verdict(ex,x){
 if(x.r){const why=ex.judge(x.r);return {ok:!why,why}}
 return {ok:false,why:explain(x,ex),word:x.endless?'stuck':x.syntax?'won’t start':x.blocked?'':'error'};
}
