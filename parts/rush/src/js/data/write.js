/* ---------- Write the missing line ---------- */
// One exercise per lesson, always in JavaScript, because the browser can run that.
// at: the part (or parts) that runs this code. say: what the line must do. code: the listing, with ¤ where the line is missing.
// uses: names the test supplies. out: what the listing hands to the test. makes: the name the next line needs.
// test(w, make): runs in the worker. make(names) starts the program and gives back `out`; w has the clock and a small web server.
//   It returns what it measured, and never looks at the text of the line, so every correct solution passes.
// judge(r): what is wrong, in plain words, or nothing when it works. show(s, r): what those measurements do to the model.
// crash(s, word): what the model does when the program can't run at all. Left out: the part at `at` fails every request.
// k(r): knob values for the scene, when it isn't the lesson's own.
const share=(a,b)=>b?a/b:0;
// Seconds in words: a minute, 2 hours, 90 seconds.
const span=s=>{for(const [n,w] of [[31536e3,'a year'],[86400,'a day'],[3600,'an hour'],[60,'a minute']])if(s>=n&&s%n===0)return s===n?w:`${(s/n).toLocaleString('en-US')} ${w.split(' ')[1]}s`;return `${s.toLocaleString('en-US')} second${s===1?'':'s'}`};
// The learner's own text inside an explanation: short, and without the signs that would turn into markup.
const quoted=t=>{t=String(t).replace(/`/g,'’').replace(/\*/g,'∗');return t.length>90?t.slice(0,90)+'…':t};
// The right answer, but with a number in front that says it went wrong.
const wrongStatus=c=>`The answer goes out with status ${c}, and that means “${c<400?'look somewhere else':c<500?'you asked for something wrong':'something broke here'}”. Leave the status alone: without it, it’s 200, “everything’s fine”.`;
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
  const db={find:async id=>{r.rows++;if(id===undefined)r.blank=true;else if(id&&typeof id==='object')r.box=true;else if(typeof id==='string'&&/\D/.test(id))r.text=id;await w.wait(10);return typeof id!=='object'&&id>=1&&id<=1000?item(+id):null},findAll:async()=>{r.rows+=1000;await w.wait(200);return Array.from({length:1000},(x,i)=>item(i+1))}};
  make({express:s.express,db});
  for(const id of ['42','7','318','42']){
   const a=await s.call('get /products/:id',{params:{id}});if(a.err)throw a.err;if(a.promise)r.promise=true;if(a.none)r.silent=true;if(a.status>=300)r.status=a.status;
   let got=null;try{got=JSON.parse(a.body)}catch(e){/* nothing came back */}
   if(got&&got.id===id&&got.price===item(+id).price)r.right++;else if(!r.asked){r.asked=id;r.list=Array.isArray(got)?got.length:0;r.got=got&&got.id||null;if(got!==null&&typeof got!=='object')r.bit=String(got)}
  }
  r.rows/=r.n;return r},
 judge:r=>r.promise?'The answer left before the database had replied, so visitors got an empty `{}`. Put `await` in front of `db`.'
  :r.silent?'The visitor waits and never gets an answer. Don’t `return` on this line: the next one still has to run.'
  :r.list===1?'The product came back inside a list, and the page expects the product itself. Leave out the square brackets.'
  :r.list?`Someone asked for product ${r.asked} and got a whole list of products. \`db.find\` gives you just one.`
  :r.right<r.n?(r.got===r.asked?`Someone asked for product ${r.asked}, and the name or price that came back was wrong. The real product is in the database.`:r.got?`Someone asked for product ${r.asked} and got product ${r.got}. Search with \`id\`, so that everyone gets what they asked for.`:r.bit?`Someone asked for product ${r.asked} and got only “${quoted(r.bit)}”. Send back the whole product, as \`db.find\` gives it to you.`:`Someone asked for product ${r.asked} and got nothing. ${r.blank?'`db.find` has to know which one: put `id` between its brackets.':r.box?'This `db.find` wants only the `id` itself, without anything around it.':r.text?`You gave \`db.find\` the text “${quoted(r.text)}”. Without quotes, \`id\` is what the visitor asked for.`:'Is it the product with this `id` that you send back?'}`)
  :r.rows>2?'The answers are right, but the database reads all 1,000 products for every visitor, and it’s swamped. Ask for just one.':r.status?wrongStatus(r.status):'',
 show:(s,r)=>{const {app,db}=s.N,all=r.rows>2;app.fail=r.status?1:1-share(r.right,r.n);app.note=r.status?`says ${r.status}`:app.fail?'wrong answers':'';db.capMul=all?.05:1;db.latMul=all?12:1}},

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
  const by={};let nan;
  for(const broken of ['','A','B','C','AB','AC','BC','ABC']){const pick=make({isHealthy:x=>!broken.includes(x)}),n={A:0,B:0,C:0,none:0,bad:0,last:0};for(let i=0;i<3000;i++){let x;try{x=pick()}catch(e){if(broken!=='ABC')throw e}if(x==='A'||x==='B'||x==='C'){n[x]++;if(broken.includes(x))n.bad++}else{n.none++;n.last=i+1}}by[broken]=n;nan??=w.seen.nan}
  return {by,nan}},
 // Which servers have to be broken to make it go wrong: none, one, or nothing helps (null means it always works).
 weak:r=>{const all=r.by[''],m=[all.A,all.B,all.C];if(all.none||Math.max(...m)>1650||Math.min(...m)<450)return '';const x=['B','A','C'].find(b=>{const n=r.by[b];return n.none||n.bad||Math.max(n.A,n.B,n.C)>2250});return x||null},
 judge:r=>{
  const b=WRITE[1].weak(r);if(b===null)return '';
  const n=r.by[b],ids=['A','B','C'],most=ids.reduce((a,x)=>n[a]>=n[x]?a:x),least=ids.reduce((a,x)=>n[a]<=n[x]?a:x);
  if(b)return n.bad?`Server ${b} broke, and it still got requests. Choose from \`ready\`, not from \`servers\`.`:n.none?`Server ${b} broke, so only two servers are ready, but your line still counts to 3. Use \`ready.length\`.`:`Server ${b} broke, and one of the other two got almost everything.`;
  return n.none===3000?r.nan?'No request got a server, because the number between the brackets isn’t a number. How long a list is, is its `length`.':'No request got a server. `ready` is a list of three letters: the first is `ready[0]`, the last `ready[2]`. Hand one of them over as it is.':n.none>2900&&n.last===3000?'It worked for the first few requests, and then the list ran out: there is no fourth server. `%` brings the count back to 0.':n.last===1?'The very first request got no server. `turn` starts at 0, and so does the list: its first server is `ready[0]`.':n.none?`${Math.round(n.none/30)||'Less than 1'}% of the requests got no server. The three servers in the list are \`ready[0]\`, \`ready[1]\` and \`ready[2]\`, so the number between the brackets has to be 0, 1 or 2.`:n[most]===3000?`Server ${most} got every single request. Use \`turn\`, so they take turns. With \`return\` on this line, \`turn\` would never go up.`:n[most]>1650?`Server ${most} got ${Math.round(n[most]/30)}% of all requests, more than it can handle. Use \`turn\`, so they take turns.`:`Server ${least} hardly got any requests, so the others have to do its work.`},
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
  const copy=v=>{if(v&&typeof v.then==='function')r.promise=true;const t=JSON.stringify(v);return t===undefined?undefined:JSON.parse(t)};
  const cache={get:async k=>{await w.wait(1);const x=store.get(String(k));return x&&x.until>w.now()?x.v:null},
   set:async(k,v,o)=>{r.sets++;const t=typeof o==='number'?undefined:o&&(o.ttl??o.EX);v=copy(v);if(r.sets===1){r.empty=v==null;if(t!=null){r.ttl=Number(t);r.odd=!(r.ttl>0)}}store.set(String(k),{v,until:t==null?Infinity:w.now()+t*1000});await w.wait(1)}};
  const db={find:async id=>{r.reads++;await w.wait(10);return {id:String(id),name:'Product '+id,price:String(id)==='42'?price:20}}};
  const get=make({cache,db});
  for(let i=0;i<r.n;i++){
   await w.goTo(i*1000);if(i===300)price=12;const id=ids[Math.floor(w.random()*5)],x=await w.run(()=>get(id));if(x.err)throw x.err;
   const v=x.v,real=v&&v.id===id&&v.name==='Product '+id&&(id==='42'?v.price===9||i>=300&&v.price===12:v.price===20);
   if(!real){if(!r.wrong++){r.asked=id;r.nothing=v==null;r.got=v&&v.id||null}}else if(i>=300&&id==='42'&&x.v.price===9)r.old=i-300;
  }
  r.hit=1-r.reads/r.n;return r},
 judge:r=>r.promise?'You stored the question, not the answer: the database hadn’t replied yet, so the copy is empty. The answer is there already, one line up: it’s called `product`.'
  :r.wrong?(r.nothing?'The visitor got nothing. Don’t `return` on this line: the next one still has to hand over the product.':r.got===r.asked?`Someone asked for product ${r.asked}, and its name or price was wrong or missing. Store the \`product\` just as it is.`:r.got?`Someone asked for product ${r.asked} and got product ${r.got}, because the copy was stored under the wrong name. The first thing you give \`cache.set\` is that name: \`id\`.`:`Someone asked for product ${r.asked} and got something else. Store the \`product\` itself.`)
  :!r.sets?'The cache stays empty, so every visitor still goes to the database.'
  :r.empty?'You stored an empty copy. After the `id`, give `cache.set` the thing to store: the `product`.'
  :r.odd?'`ttl` has to be a plain number of seconds, such as 60, so the cache kept nothing.'
  :r.hit<.5?(r.ttl<60?`Copies live for only ${r.ttl} second${r.ttl===1?'':'s'}, so most visitors come too late. Keep them longer.`:'Copies go into the cache, but nobody finds them again. Store them under `id`.')
  :r.old>900?(r.ttl?`These copies live for ${r.ttl.toLocaleString('en-US')} seconds. The price changed, and visitors kept seeing the old one. Try a minute.`:'Copies never run out. The price changed, and visitors kept seeing the old one. Add a time to live: `{ ttl: 60 }`.'):'',
 show:(s,r)=>{const {app,cache}=s.N,old=r.old>900;cache.hit=r.hit;cache.life=r.ttl>0?r.ttl:0;app.split={db:cache.down?1:1-r.hit*cache.warm};app.fail=share(r.wrong,r.n);app.note=app.fail?'wrong answers':'';cache.flag=old||r.hit<.5&&r.sets>0;cache.note=old?'old prices':cache.flag?r.hit<.01?'never found':'gone too soon':''}},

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
   const note=a.headers['cache-control'],rules=(note||'').split(','),says=k=>rules.map(x=>new RegExp(`^\\s*${k}=(\\d+)\\s*$`,'i').exec(x)).find(Boolean),age=says('s-maxage')||says('max-age'),no=/no-store|no-cache|private/i.test(note||'');
   if(i===0)Object.assign(r,{status:a.status>=300?a.status:0,file:a.file||null,note:note==null?null:note,other:Object.keys(a.headers).filter(k=>k!=='cache-control')[0]||null,age:age?+age[1]:null,no});
   until=age&&!no?w.now()+age[1]*1000:-1;
  }
  r.hit=1-r.trips/r.n;return r},
 judge:r=>!r.file?'The photo itself never arrived.':r.status?wrongStatus(r.status)
  :r.note==null?(r.other?`There’s a note called “${quoted(r.other)}”, but the CDN only reads the one called \`Cache-Control\`.`:'The photo still goes out without a note for the CDN.')
  :r.no?`“${quoted(r.note)}” tells the CDN *not* to keep a copy.`
  :r.age==null?`The note says “${quoted(r.note)}”, and the CDN can’t read that. ${/max-age/i.test(r.note)?/^[^,]*(;|[a-z]\s+)\s*(s-)?max-age=\d+\s*$/i.test(r.note)?'Put a comma between two rules.':'After `max-age=` comes only the number of seconds: no spaces, letters or quotes.':'Write `max-age=` and then the seconds.'}`
  :r.hit<.6?`The CDN throws its copy away after ${r.age} second${r.age===1?'':'s'}, so most visitors still wait for the long trip.`
  :r.age<3600?`The CDN keeps a copy now, but only for ${span(r.age)}, and then somebody has to wait again. An hour has 3,600 seconds.`
  :r.age>3600?`The CDN keeps a copy now, but for ${span(r.age)}. If the photo changes, visitors see the old one until then. An hour has 3,600 seconds.`:'',
 show:(s,r)=>{const {app,cdn}=s.N;cdn.hit=r.hit;cdn.life=r.age||0;cdn.flag=r.age!=null&&!r.no&&r.age!==3600;cdn.note=cdn.flag?r.age>3600?'kept too long':'gone too soon':'';app.fail=r.file&&!r.status?0:1;app.note=!r.file?'no photo':r.status?`says ${r.status}`:''}},

{at:'app',uses:'replicas primary pickOne',out:'chooseDb',
 say:'Every question goes to the primary, and it can’t keep up. Write the line that sends reads to `pickOne(replicas)` instead.',
 code:`function chooseDb(sql) {
  ¤
  return primary;
}`,
 hints:['A read starts with the word SELECT. `sql.startsWith(…)` checks how a text starts.','You need `if (…) return …;` The question goes between the brackets, and one of the replicas comes after `return`.','Fill in the gaps: `if (sql.startsWith(___)) return pickOne(___);`'],
 win:'The replicas answer the reads, and the primary has time for new orders.||The browser tried 1,800 reads and 200 writes. One kind of write even had the word SELECT in the middle.',
 test:async(w,make)=>{
  const two=['replica 1','replica 2'];let t=0;const choose=make({replicas:two,primary:'primary',pickOne:l=>Array.isArray(l)?l[t++%l.length]:undefined});
  const reads=['SELECT * FROM orders WHERE customer = 7','SELECT name, price FROM products','SELECT COUNT(*) FROM orders'],writes=["INSERT INTO orders VALUES (981, 'Mug')",'UPDATE products SET price = 12 WHERE id = 42','DELETE FROM carts WHERE id = 3','INSERT INTO archive SELECT * FROM orders'];
  const kinds=[],r={reads:0,writes:0,late:0,one:0,two:0,lost:0,tricky:0,none:0,kinds};
  for(let i=0;i<2000;i++){
   const ten=Math.floor(i/10),write=i%10===9-ten%2,sql=write?writes[ten%4]:reads[i%3],to=choose(sql);r[write?'writes':'reads']++;
   if(to!=='primary'&&!two.includes(to)){r.none++;continue}
   if(write){if(to!=='primary'){r.lost++;if(sql.includes('SELECT'))r.tricky++;const k=sql.split(' ')[0];if(!kinds.includes(k))kinds.push(k)}}else if(to==='primary')r.late++;else r[to==='replica 1'?'one':'two']++;
  }
  r.unused=t-r.one-r.two-r.lost;return r},
 judge:r=>r.none?'Some questions got no database at all. Return `pickOne(replicas)`, which gives you one of them.'
  :r.lost?(r.lost===r.tricky?'“INSERT INTO archive SELECT …” has the word SELECT in it too, but it writes. Look at how the text *starts*.':`${r.kinds.map(k=>`\`${k}\``).join(', ').replace(/, (?=[^,]*$)/,' and ')} went to a replica. Replicas only answer reads, so those changes are lost. Only SELECT may go there.`)
  :r.late>.6*r.reads&&r.unused>=r.late?'Your line picks a replica, but doesn’t hand it back, so the code carries on to `return primary`. Put `return` in front of `pickOne`.'
  :r.late>.6*r.reads?'Reads still go to the primary, so it stays full.'
  :r.late>180?`${Math.round(r.late/r.reads*100)}% of the reads still go to the primary. Replicas can take all of them, and then it has time for the orders.`
  :Math.max(r.one,r.two)>.8*r.reads?'All reads go to the same replica, and the other one has nothing to do. `pickOne` spreads them out.':'',
 show:(s,r)=>{const {app,db,rep}=s.N,all=r.reads+r.writes,ok=all-r.none,go=r.one+r.two+r.lost;rep.n=2;app.split={db:share(ok-go,ok),rep:share(go,ok)};app.fail=r.none/all;app.note=r.none?'no database':'';rep.fail=share(r.lost,go);rep.note=r.lost?'orders lost':'';rep.capMul=go?Math.min(1,go/(2*Math.max(r.one,r.two,1))):1;db.flag=r.late>180;db.note=db.flag?'still reading':''}},

{at:'app',uses:'app db emailQueue sendEmail Worker',out:'app',k:r=>r&&r.direct?{direct:r.wait>400?'s':'a'}:{},
 say:'Orders are saved, but nobody gets a “thank you” email. Write the line that puts a job called `thanks` on the queue, with the `order` as its data.',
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
  const s=w.server(),r={n:10,saves:0,answered:0,silent:0,wait:0,adds:0,direct:0,blank:0,bare:0,only:0,swap:0,named:0,twice:0},sent=new Map(),jobs=[];let down=false,id=980,work=null,inside=false;
  const sendEmail=async o=>{if(!inside)r.direct++;await w.wait(900);if(down)throw new Error('The email service is down');if(o&&o.id>980)sent.set(o.id,(sent.get(o.id)||0)+1);else if(o===undefined)r.bare++;else if(o>980)r.only++;else r.blank++};
  make({app:s.app,sendEmail,db:{save:async b=>{r.saves++;await w.wait(20);return {id:++id,...b}}},emailQueue:{add:async(name,data)=>{await w.wait(1);r.adds++;if(typeof name==='string')r.name=name;else if(typeof data==='string')r.swap++;else if(data!==undefined)r.named++;jobs.push({name,data})}},Worker:function(q,f){work=f}});
  // The other program: takes a job, and puts it back for later when it fails.
  const loop=async()=>{for(;;){const j=jobs.shift();if(!j){await w.wait(200);continue}try{inside=true;const p=work({name:j.name,data:j.data});inside=false;await p}catch(e){jobs.push(j);await w.wait(5000)}}};loop();
  for(let i=0;i<r.n;i++){await w.goTo(i*4000);down=i>3&&i<7;const a=await s.call('post /orders',{body:{item:'Mug'}});if(a.err&&!/email service/.test(a.err.message))throw a.err;if(a.sent)r.answered++;else if(!a.err)r.silent++;if(a.status>=300)r.status=a.status;r.wait+=(a.sent?a.ms:0)/r.n}
  down=false;await w.goTo(w.now()+6e4);r.sent=sent.size;r.twice=[...sent.values()].filter(n=>n>1).length;return r},
 judge:r=>r.silent?'The order is saved, but the customer never gets an answer. Don’t `return` on this line: the next one still has to run.'
  :r.wait>400?'Emails go out, but every customer waits almost a second for theirs. Put a job on the queue instead: `emailQueue.add(…)`.'
  :r.answered<r.n?'When the email service had a problem, customers couldn’t buy anything.'
  :r.status?wrongStatus(r.status)
  :r.swap?'The two are the wrong way round. First comes the job’s name, then the `order`.'
  :r.named?'A job’s name is a word in quotes, such as `\'thanks\'`.'
  :r.only?'The job has only the order’s number, but the worker hands the job’s data straight to `sendEmail`, and that needs the order itself. Give the queue the `order`.'
  :r.bare?'The worker got a job without data. A job needs two things: its name, and then the `order`.'
  :r.blank?'The worker hands the job’s data straight to `sendEmail`, and what it gets isn’t an order. Give the queue the `order` itself, without anything around it.'
  :r.saves>r.n?'Every order is saved twice, so the shop packs two mugs for one customer. The line above has saved it already, and calls the result `order`. Use that.'
  :r.twice?'Customers get more than one “thank you” for the same order. One job is enough.'
  :!r.sent?'Orders come in, but still nobody gets an email.'
  :r.sent<r.n?`Fast, but the email service was down for a moment, and ${r.n-r.sent} emails are gone for good. A queue keeps the job and tries again.`
  :r.name!=='thanks'?`It works, but this job is called “${quoted(r.name)}”. The task asks for \`thanks\`, so everyone who looks at the queue knows what it’s for.`:'',
 show:(s,r)=>{const {app,mail,q,db}=s.N,lost=r.n-r.sent;db.flag=r.saves>r.n;db.note=db.flag?'every order twice':'';q.flag=r.adds>0&&r.name!=='thanks';q.note=q.flag?r.name?'other name':'no name':'';app.split={db:Math.max(1,r.saves/r.n),q:Math.min(1,r.adds/r.n),mail:Math.min(1,r.direct/r.n)};app.fail=r.status?1:r.silent/r.n;app.note=r.silent?'no answer':r.status?`says ${r.status}`:'';mail.flag=lost>0&&r.wait<=400||r.blank+r.bare+r.only+r.swap+r.twice>0;mail.note=!mail.flag?'':r.blank+r.bare+r.only+r.swap?'which order?':r.twice?'sent twice':r.sent?`${lost} of ${r.n} lost`:'no emails'}},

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
  const get=make({fetch,reviewsUrl:'https://reviews.example/',AbortSignal:{...w.signal,timeout:ms=>{r.ms=ms===undefined?'nothing':typeof ms==='string'&&+ms>=0?'text':Number.isInteger(ms)&&ms>=0&&ms<2**32?'':String(ms);return w.signal.timeout(ms)}}});
  for(takes of [60,80,120,90,70]){const x=await w.run(()=>get('42'));if(x.err)throw x.err;if(Array.isArray(x.v)&&x.v.length)r.good++}
  for(takes of [4000,4000,4000,4000,4000]){const x=await w.run(()=>get('42'));if(x.err)throw x.err;r.wait+=x.ms/r.n}
  return r},
 judge:r=>!r.calls&&r.ms?`\`AbortSignal.timeout(…)\` needs a ${r.ms==='text'?'number, and with quotes around it, yours is text':`whole number of milliseconds, and it got ${r.ms==='nothing'?'nothing':`“${quoted(r.ms)}”`}`}. That’s an error, and \`catch\` hid it, so \`fetch\` never even started.`
  :!r.calls?'Your line itself caused an error, and `catch` hid it, so `fetch` never even started. Check the spelling.'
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
  const all=['A','B','C'].map(n=>({toString:()=>'shard '+n})),letter=s=>'ABC'[all.indexOf(s)],find=make({shardA:all[0],shardB:all[1],shardC:all[2]}),r={n:900,A:0,B:0,C:0,none:0,moved:0},names=['ana','ben'],first=[];
  while(names.length<r.n)names.push(Array.from({length:3+Math.floor(w.random()*6)},()=>String.fromCharCode(97+Math.floor(w.random()*26))).join(''));
  for(const x of names){const s=find(x);first.push(s);if(letter(s))r[letter(s)]++;else{r.none++;if(typeof s==='number')r.number=true;if(typeof s==='string')r.text=r.text??s.slice(0,30)}}
  // Names nobody has. They show what the line does with a name that looks like a number, and with a very small hash.
  const some=l=>l.some(x=>{try{return !!letter(find(x))}catch(e){return false}});if(r.none===r.n){r.nan=w.seen.nan;r.raw=some(['1','304'])&&!some(['x','xy']);r.big=some(['\u0000','\u0001','\u0002'])}
  names.forEach((x,i)=>{const s=find(x);if(s!==first[i]&&!r.moved++)Object.assign(r,{who:x,from:letter(first[i])||String(first[i]),to:letter(s)||String(s)})});
  return r},
 judge:r=>{
  const ids=['A','B','C'],most=ids.reduce((a,b)=>r[a]>=r[b]?a:b),least=ids.reduce((a,b)=>r[a]<=r[b]?a:b);
  return r.number?'You handed back a number, not a shard. Use the number to take one out of the list: `shards[…]`.':r.none===r.n?r.raw?'Nobody got a shard. A customer is a name, such as “ana”, and you can’t count with a name. `hash(customer)` turns it into a number first.':r.big?'Nobody got a shard, because the number is too big, or not a whole one: there are only shards 0, 1 and 2. `%` brings it back.':r.nan?'Nobody got a shard, because what’s between the brackets isn’t a number. `hash(customer)` gives you one, and how long a list is, is its `length`.':r.text!=null?`Your line hands back the text “${r.text}”, not the shard itself. Take one out of the list: \`shards[…]\`.`:'Nobody got a shard. Hand one back with `return`: `shards[…]`, with 0, 1 or 2 between the brackets, and nothing after them.':r.none&&!r.A&&r.B&&r.C?'Nobody ended up in shard A, and many customers got no shard at all. The first shard in the list is number 0, so you’re one place too far.':r.none?'Many customers got no shard. The number between the brackets must end up as 0, 1 or 2, because there are three shards. “ana” starts as 304, and `% shards.length` brings that back.'
   :r.moved?`The first time, “${r.who}” went to shard ${r.from}, and the second time to shard ${r.to}. Now nobody can find those orders. Use \`hash(customer)\`.`
   :r[most]>.55*r.n?`${r[most]===r.n?'All':'Most'} customers ended up in shard ${most}, and it can’t take that many. Let \`hash(customer)\` spread them out.`:r[least]<.15*r.n?`Shard ${least} stays almost empty, so the others do its work.`:''},
 show:(s,r)=>{const {app}=s.N,ok=r.n-r.none;app.split={a:share(r.A,ok),b:share(r.B,ok),c:share(r.C,ok)};app.fail=Math.min(1,(r.none+r.moved)/r.n);app.note=r.none?'no shard':r.moved?'orders not found':'';
  for(const i of ['a','b','c']){const idle=ok>0&&r[i.toUpperCase()]<.15*r.n;s.N[i].flag=idle;s.N[i].note=idle?'almost empty':''}}},

{at:'app',uses:'',out:'serversNeeded',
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
  return much<0?'':`Nobody has to wait, but at ${(much*50).toLocaleString('en-US')} requests a second you pay for ${got(r.table[much])} servers when ${Math.max(1,Math.ceil(much/10))===1?'one is':Math.ceil(much/10)+' are'} enough.`},
 show:(s,r,dt)=>{const h=s.f.hour=((s.f.hour??8)+dt*1.2)%24;s.mul.u=.1+.9*(.5-.5*Math.cos((h-3)/24*2*Math.PI));s.N.u.note=`${String(Math.floor(h)).padStart(2,'0')}:00`;const a=s.N.app,t=s.traffic*s.mul.u;a.n=WRITE[8].got(r.table[Math.min(r.table.length-1,Math.ceil(t/50))]);a.flag=WRITE[8].waste(a.n,t);a.note=a.flag?'far too many':''},
 crash:(s,word,dt)=>{WRITE[8].show(s,{table:[]},dt);s.N.app.note=word}},

{at:['a','b','c'],uses:'RedisStore checkPassword crypto app db',out:'app',makes:'userId',
 say:'Ana is logged in, but the cart page doesn’t know who she is. Write the line that takes the number from her cookie, looks it up in `sessions`, and calls the answer `userId`.',
 code:`const sessions = new RedisStore();

app.post('/login', async (req, res) => {
  const user = await checkPassword(req.body);
  if (!user) return res.sendStatus(401);

  const id = crypto.randomUUID();
  await sessions.set(id, user.id, { ttl: 86400 });
  res.cookie('session', id, { httpOnly: true, secure: true });
  res.json({ ok: true });
});

app.get('/cart', async (req, res) => {
  ¤
  if (!userId) return res.sendStatus(401);
  res.json(await db.cartOf(userId));
});`,
 hints:['The login put something in with `sessions.set`. Now you need `sessions.get`, and the store takes a moment to answer.','The cookies that came with the request are in `req.cookies`, and this one is called `session`.','Fill in the gaps: `const userId = await sessions.___(req.cookies.___);`'],
 win:'Ana sees her own cart, whichever server she lands on.||The browser logged in as two customers and opened both carts. Then it tried as a stranger, and with a made-up cookie: both were sent to the login page.',
 test:async(w,make)=>{
  const s=w.server(),store=new Map(),r={own:0,out:0,mixed:0,open:0,asked:0,hit:0,wrote:0,silent:0};let n=0,cartNow=false;
  class RedisStore{async get(k){if(cartNow){r.asked++;if(store.has(String(k)))r.hit++}await w.wait(1);return store.has(String(k))?store.get(String(k)):null}async set(k,v){if(cartNow)r.wrote++;await w.wait(1);store.set(String(k),v)}}
  make({app:s.app,RedisStore,crypto:{randomUUID:()=>'9f3c7ab2-'+(++n)},checkPassword:async b=>{await w.wait(80);return b.password==='right'?{id:b.id}:null},
   db:{cartOf:async id=>{if(id&&typeof id.then==='function')r.promise=true;await w.wait(10);return {owner:id}}}});
  const jar={};for(const id of [7,8]){const a=await s.call('post /login',{body:{id,password:'right'}});if(a.err)throw a.err;jar[id]=a.cookies}
  cartNow=true;
  const cart=async(cookies,claim)=>{const a=await s.call('get /cart',{cookies,query:{id:claim,userId:claim,user:claim},body:{id:claim,userId:claim},headers:{userid:claim}});if(a.err)throw a.err;if(a.none){r.silent++;return null}try{return a.status>=300?null:JSON.parse(a.body).owner??'nobody'}catch(e){return 'nobody'}};
  for(const id of [7,8,7,8]){const o=await cart(jar[id],id===7?8:7);if(String(o)===String(id))r.own++;else if(o===null)r.out++;else{r.mixed++;r.who=o}}
  for(const c of [{},{session:'9f3c7ab2-0'},{session:'7'}]){const o=await cart(c,7);if(o!==null)r.open++;if(o==='null'||o==='undefined')r.text=o}
  return r},
 judge:r=>r.promise?'The store hadn’t answered yet, so `userId` was only a promise, and even strangers got past the check. Put `await` in front of `sessions`.'
  :r.silent?`${r.out>=4?'Ana':'A stranger'} waits and never gets an answer: \`return\` ends the function, and nothing was sent back yet. Leave it out, so the next lines still run.`
  :r.text&&!r.mixed?`For a stranger, \`sessions\` answers \`${r.text}\`: nobody. Your line turns that into the word “${r.text}”, and a word counts as something, so the stranger gets past the check. Keep the answer as it is.`
  :typeof r.who==='string'?'The long number in the cookie isn’t the customer’s number. Look it up in `sessions` first.'
  :r.open?'A stranger who isn’t logged in got a cart too. Only trust what `sessions` says about the cookie.'
  :r.mixed?typeof r.who==='boolean'?'Your line only says whether somebody is logged in (`true`), and not who. Then Ana can’t get her own cart. Keep what `sessions` answers as it is.':'Ana got someone else’s cart. A visitor can write anything in the address, so only trust the cookie.'
  :!r.out?'':r.wrote?'`sessions.set` writes something down. To look something up, it’s `sessions.get`.':!r.asked?'Your line never asks the store, so Ana is sent back to the login page. Look the cookie up with `sessions.get(…)`.'
  :r.hit?'The store gave the right answer, just the number 7, but your line does something else with it. Ana is sent back to the login page.':'Ana has just logged in, and she’s still sent back to the login page. Which cookie do you look up?',
 show:(s,r)=>{const bad=Math.max(r.out+r.mixed+r.open+(r.promise?3:0),r.silent)/7;for(const i of ['a','b','c']){const n=s.N[i];n.fail=Math.min(1,bad);n.note=!bad?'':r.silent?'no answer':r.open||r.promise?'lets anyone in':r.out?'“who are you?”':'wrong cart'}}},

{at:'app',uses:'db',out:'{setUp,ordersOf}',k:r=>({ix:!!r&&r.read<100,rows:1e7,more:0}),
 say:'“My orders” takes forever, because the table has 10 million rows and no index. Write the line that asks the database to make one.',
 code:`async function setUp() {
  ¤
}

async function ordersOf(customer) {
  const result = await db.query(
    'SELECT * FROM orders WHERE customer_id = $1', [customer]);
  return result.rows;
}`,
 hints:['The code below shows how to talk to the database: `await db.query(…)`, with the SQL as text.','In SQL it’s `CREATE INDEX ON`, then the table, then the column between brackets. Which column does the question below search in?','Fill in the gaps: `await db.query(\'CREATE INDEX ON orders (___)\');`'],
 win:'Three rows read instead of ten million.||The browser has a tiny stand-in for the database, which reads your SQL and counts the rows it would have to read.',
 test:async(w,make)=>{
  const cols=['id','customer_id','item','price','created_at'],idx=[],r={read:0,made:0};
  const no=m=>{throw Object.assign(new Error(m),{sql:true})},kept=new Set('all analyse analyze and any array as asc asymmetric authorization binary both case cast check collate collation column concurrently constraint create cross current_date current_role current_time current_timestamp current_user default deferrable desc distinct do else end except false fetch for foreign freeze from full grant group having ilike in initially inner intersect into is isnull join lateral leading left like limit localtime localtimestamp natural not notnull null offset on only or order outer overlaps placing primary references returning right select session_user similar some symmetric table tablesample then to trailing true union unique user using variadic verbose when where window with'.split(' ')),
   // A name in double quotes counts letter by letter. Without them capitals don’t matter, but some words are taken, and a name can’t start with a digit.
   clean=x=>x.split(/("[^"]*")/).map((p,i)=>i%2?p.slice(1,-1):p.toLowerCase()).join('').trim(),name=(x,tbl)=>{if(!/^"/.test(x)&&(/^\d/.test(x)||kept.has(x.toLowerCase())))no(`syntax error at “${x}”. ${/^\d/.test(x)?'A name can’t start with a digit':`That word means something in SQL already${tbl?', and the table is called `orders`':', so choose another name'}`}`);return clean(x)},bare=x=>{let y=x;while(/^\([^()]*\)$/.test(y))y=y.slice(1,-1).trim();return /^\w+$/.test(y)&&!/^\d/.test(y)?y:x}; // “((customer_id))” is just the column
  const query=async(q,p)=>{
   const t=String(q&&q.text||q).replace(/\/\*[^]*?\*\/|--.*/g,' ').trim().replace(/[\s;]+$/,'').replace(/\s+/g,' ');
   const c=/^create (unique )?index (?:concurrently )?(if not exists )?(?:(?!on )("[^"]+"|[\p{L}\d_][\p{L}\d_$]*) )?on (?:only )?((?:public\.)?(?:"[^"]+"|\w+)) ?(?:using (\w+) ?)?\(((?:[^()]|\([^()]*\))+)\)(?: include ?\([^()]+\))?(?: with ?\([^()]+\))?(?: where (.+))?$/iu.exec(t);
   if(c){
    if(c[3])name(c[3]);const table=name(c[4].replace(/^public\./i,''),true),how=(c[5]||'btree').toLowerCase(),list=c[6].split(/,(?![^(]*\))/).map(x=>bare(clean(x).replace(/( asc| desc)?( nulls (first|last))?$/,'').replace(/ \w+_ops$/,'')));
    if(c[2]&&!c[3])no('after `IF NOT EXISTS` it needs a name for the index');if(!['btree','hash','brin'].includes(how))no(`access method “${how}” doesn’t work for this column`);if(table!=='orders')no(`relation “${table}” does not exist`);
    for(const x of list){if(/^'/.test(x))no(`${x} in single quotes is text, not a column. Leave those quotes out`);if(!/^([a-z_]\w*|\w+ ?\(.*\)|\(.*\))$/i.test(x))no(`syntax error at “${x||')'}”`);if(/^\w+$/.test(x)&&!cols.includes(x))no(`column “${x}” does not exist`)}
    if(how==='hash'&&list.length>1)no('access method “hash” takes only one column');
    if(c[1]&&!list.includes('id'))no('could not create unique index: some customers have more than one order');
    const some=c[7]&&!/^\(?"?customer_id"? is not null\)?$/i.test(c[7]);if(how!=='brin'&&!some)idx.push(list);r.made++;r.on=list.join(', ');r.why=list[0]!=='customer_id'?list.includes('customer_id')?'order':'':how==='brin'?'brin':some?'some':'';return {rows:[]};
   }
   if(/^select \* from orders where customer_id = \$1$/i.test(t)){
    const fast=idx.some(l=>l[0]==='customer_id');r.read=fast?3:1e7;await w.wait(fast?1:1000);const id=Number((p||q.values||[])[0]);return {rows:[812,5204,9377].map(n=>({id:n,customer_id:id}))};
   }
   if(/^alter table "?orders"? add (index|key)\b/i.test(t))r.mysql=true;
   if(/^(select|insert|update|delete|alter|analyze|vacuum|drop|explain|reindex|set|create table)\b/i.test(t)){r.other=true;return {rows:[]}}
   no(`syntax error in “${t.slice(0,40)}${t.length>40?'…':''}”`);
  };
  const app=make({db:{query}}),up=await w.run(()=>app.setUp());if(up.err){if(up.err.sql)r.sql=up.err.message;else throw up.err}
  const a=await w.run(()=>app.ordersOf(7));if(a.err)throw a.err;return r},
 judge:r=>r.sql?`The database didn’t understand it: ${r.sql}.`:!r.made&&r.mysql?'That’s how you can do it in MySQL. This small stand-in for a database works like PostgreSQL, where it’s `CREATE INDEX ON`, then the table and the column.':!r.made&&r.other?'That’s SQL, but there’s still no index. This small stand-in for a database understands only `CREATE INDEX` and the question below.':!r.made?'There’s still no index, so the database reads all 10 million rows for every visitor.'
  :r.read>100&&r.why?{order:`This index on \`${r.on}\` is sorted by \`${r.on.split(',')[0]}\` first, so the rows of one customer are spread all over it. Put \`customer_id\` first.`,brin:'A “brin” index only notes the smallest and largest value of each block of rows. One customer’s orders are all over the table, so the database can’t skip any block. Leave out `USING brin`.',some:'With `WHERE`, the index covers only some of the orders, so it can’t answer the question below. Leave that part out.'}[r.why]
  :r.read>100?`Now there’s an index on \`${r.on}\`, but the question below searches by \`customer_id\`. The database still reads all 10 million rows.`:'',
 show:(s,r)=>{const n=s.N.idx;n.flag=r.read>100;n.note=!n.flag?'':r.made?'no use here':'missing'}},

{at:'gate',uses:'app cache',out:'app',k:()=>({max:100}),
 say:'The limiter counts every request, but then lets everyone in. Write the line that stops anyone with more than 100 `hits` this minute, and answers with status 429.',
 code:`async function limit(req, res, next) {
  const key = 'hits:' + req.ip;
  const hits = await cache.incr(key);
  if (hits === 1) await cache.expire(key, 60);

  ¤
  next();
}

app.use(limit); // in front of everything else`,
 hints:['It starts with a question: `if (hits > …)`.','`res.sendStatus(…)` sends an answer with only a number. Put `return` in front of it, or the code carries on to `next()`.','Fill in the gaps: `if (hits > ___) return res.sendStatus(___);`'],
 win:'The script gets a 429, and your visitors get their pages.||The browser played two minutes: six normal visitors, one in a hurry, and a script that asked 1,500 times a minute.',
 test:async(w,make)=>{
  const s=w.server(),store=new Map(),r={v:0,no:0,script:0,work:0,said:0,both:0,silent:0,early:0,late:0,counts:0},cache={
   incr:async k=>{r.counts++;const x=store.get(k),c=x&&x.until>w.now()?x:{n:0,until:Infinity};c.n++;store.set(k,c);return c.n},expire:async(k,sec)=>{const x=store.get(k);if(x)x.until=w.now()+sec*1000;return 1}};
  let who='',got=false;make({app:s.app,cache});s.app.get('/products',(req,res)=>{got=true;if(who==='script')r.work++;res.json([])});
  const plan=[];const add=(name,ip,perMin)=>{for(let i=0;i<2*perMin;i++)plan.push([(i+.5)*6e4/perMin,name,ip])};
  for(let i=1;i<=6;i++)add('v','203.0.113.'+i,12);add('v','203.0.113.7',60);add('script','198.51.100.9',1500);plan.sort((a,b)=>a[0]-b[0]);
  for(const [at,name,ip] of plan){
   await w.goTo(at);who=name;got=false;r[name]++;const a=await s.call('get /products',{ip});if(a.err)throw a.err;
   const no=!got||a.status>=400,second=at>=6e4;if(name==='v'){if(no)r.no++}else if(a.none)r.silent++;else if(no){r.said++;r.status=a.status||200;if(got)r.both++}else r[second?'late':'early']++;
  }
  return r},
 judge:r=>r.no>.02*r.v?(r.no>.98*r.v&&r.said+r.silent>.98*r.script?`Now ${r.work>0&&!r.both?'hardly anybody':'nobody'} gets in, not even your customers. Ask a question first: only someone with more than 100 \`hits\` should be stopped.`:r.no>.98*r.v?'Your customers are refused, and the script gets in. Turn the question around: *more* than 100.':r.counts>r.v+r.script?`Your line counts every request a second time, so ${r.no} of ${r.v} requests from real visitors were refused as well. The number is there already: it’s in \`hits\`.`:r.work>r.script/2?`${r.no} of ${r.v} requests from real visitors were refused, and most of the script’s got in. Who should be stopped: people with many hits, or with few?`:`The script is stopped, but so are ${r.no} of ${r.v} requests from real visitors. Your limit is too low: someone in a hurry can ask 60 times a minute.`)
  :r.silent?'The script is stopped, but it never gets an answer, and its connections stay open. Say no clearly: `res.sendStatus(429)`.'
  :r.both?'You say no, and then the code carries on to `next()` and does the work anyway. `return` makes it stop there.'
  :r.work>=r.script?'The script still gets everything it asks for.':r.work>r.script/2?`You refuse only ${fmt(r.said)} of the script’s ${fmt(r.script)} requests, and the rest still get in. Stop *everything* above 100.`
  :r.status!==429?`The script is stopped, but the answer ${r.status} means ${r.status===200?'“everything’s fine”':'something else'}. Too many requests is 429, and then a well-behaved program knows it can come back later.`
  :r.early===100&&r.late<50?'The script is stopped, but your line starts the minute again at every request. So someone who keeps trying never gets back in, also not after a minute. The time is set already, one line up.'
  :r.work!==200?`${Math.abs(r.work-200)<9?'Almost: your line lets':'It works, but your line lets'} ${fmt(r.work/2)} requests a minute through. The task asks for 100, so \`hits > 100\` stops number 101 and everything after it.`:'',
 show:(s,r)=>{const g=s.N.gate,from=id=>g.ins.find(e=>e.a.id===id);if(s.N.cnt.down){from('u').no=from('bot').no=0;return}from('u').no=share(r.no,r.v);from('bot').no=r.both?0:r.work>r.script/2?1-share(r.work,r.script):1-Math.min(1,r.work/2/240000);const off=r.said>0&&!r.both&&r.work<=r.script/2&&r.work!==200;g.flag=r.silent>0||off||r.said>0&&r.status!==429;g.note=r.silent?'no answer':!g.flag?'':r.status!==429?`says ${r.status}`:`${fmt(r.work/2)} a minute`}}
];
// Where to look when JavaScript can't read the line.
function unread(line,ex){
 const bare=line.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g,'0').replace(/\/\/.*$/,''),open=[],pair={')':'(',']':'[','}':'{'};let off=/['"`]/.test(bare);
 for(const c of bare)if('([{'.includes(c))open.push(c);else if(pair[c]&&open.pop()!==pair[c])off=true;
 if(off||open.length)return 'Does every bracket and quote have a partner?';
 if(/\{\n *¤\n *\}\)/.test(ex.code)&&(/;\s*$/.test(bare)||!/^\s*\w+\s*:/.test(bare)))return /^\s*\w+\s*:/.test(bare)?'An option ends with a comma, not with a semicolon.':'This gap is in a list of options, and each option looks like `name: value`.';
 if(/^\s*(?:if|while)\s+[^(\s]/.test(bare))return 'The question after `if` goes between round brackets: `if (…)`.';
 if(/^\s*(?:const|let|var)\s+[\w$]+\s*(?:[^=\s\w$;,:]|\s[^=\s;,:])/.test(bare)||/^\s*const\s+[\w$]+\s*;?\s*$/.test(bare))return 'After the new name comes an equals sign: `const name = …`.';
 return 'Something is missing, or in the wrong place. Compare it with the lines around the gap.';
}
// What went wrong before the test could measure anything, for a beginner.
function explain(x,ex,line=''){
 if(x.blocked)return 'This browser doesn’t let the page run your line, so it can’t be checked here. Try another browser.';
 if(x.endless)return 'Your line never finishes, so the server hangs and nobody gets an answer. Is something repeating forever?';
 if(x.syntax)return /,\s*$/.test(line)&&!/\{\n *¤/.test(ex.code)?'Your line ends with a comma, so JavaScript reads the next line as a part of it. End it with a semicolon.':/await is only valid/.test(x.syntax)?'`await` only works inside an `async` function, and this one isn’t.':/already been declared|redeclaration|duplicate variable/i.test(x.syntax)?`That name is already taken: ${quoted(x.syntax)}. Choose the one the next line needs.`:`JavaScript can’t read this line. ${unread(line,ex)} The browser says: “${quoted(x.syntax)}”.`;
 if(/call stack|recursion/.test(x.err.message))return 'Your line calls the function it’s in, so that starts again, and again, without end.';
 const m=x.err.message,a=/(\S+) is not defined|find variable: (\S+)/.exec(m),b=/([\w$.]+) is not a function/.exec(m),c=/reading '(.+?)'|evaluating '.*?\.?(\w+)'/.exec(m);
 if(a){const n=a[1]||a[2];return n===ex.makes?`The next lines need something called \`${n}\`, and your line doesn’t make it. Start with \`const ${n} = …\`.`:/^[A-Z]{3,}$/.test(n)||new RegExp('[\'"]'+n.replace(/\$/g,'\\$')+'\\b').test(ex.code+ex.hints)?`There’s nothing called \`${n}\` here. Check the spelling, or put quotes around it if you mean the word itself: \`'${n}'\`.`:`There’s nothing called \`${n}\` here. Check the spelling: capital letters count too.`}
 if(/constant variable|assignment to const|readonly property/i.test(m))return '`=` gives a name a new value, and this name can’t change. To keep something, choose a new name. To compare two things, use `===`.';
 if(b){const n=b[1].replace(/^\.+/,''),text=ex.code+ex.hints.join(' ');
  if(/^\w+$/.test(n)&&text.includes(n+'['))return `\`${n}\` is a list, and round brackets don’t work on it. Square ones take one thing out: \`${n}[…]\`.`;
  if(/^\w+$/.test(n)&&new RegExp(`(^|[^.\\w])${n}\\.`).test(text))return `\`${n}\` itself can’t be called. What it should do comes first, after a dot: \`${n}.…(…)\`.`;
  return `There’s no \`${n}\` to call. Check the spelling.${/^(res|req|app)\./.test(n)?' (The Express in this page is a small one: it only knows the most common words.)':''}`}
 if(c)return `Your line asks for \`.${c[1]||c[2]}\` of something that is empty. The program stopped there.`;
 return `The program stopped with an error: “${quoted(m)}”.`;
}
// Learners often paste more than the missing line. Gives {all}: a sentence that explains everything, or {too}: one to add to the reason.
function tooMuch(ex,x,line){
 const flat=t=>t.replace(/\s+/g,' ').trim(),all=ex.code.split('\n'),gap=all.findIndex(l=>/^ *¤$/.test(l)),typed=flat(line);
 let a=gap,b=gap;while(a>0&&!/^\S.*\{$/.test(all[a]))a--;while(b<all.length-1&&!/^\}/.test(all[b]))b++; // the function around the gap
 if(typed.includes(flat(all[a])))return {all:'That’s the whole function. Only the missing line belongs in the gap: everything around it is there already.'};
 if(x.err||x.syntax&&!/already been declared|redeclaration|duplicate variable/i.test(x.syntax))return {};
 // On its own, not as a part of something else, such as the end of an if.
 const alone=l=>{for(let i=typed.indexOf(l);i>=0;i=typed.indexOf(l,i+1))if(/(^|[;}]) ?$/.test(typed.slice(0,i)))return true;return false};
 const again=all.slice(a+1,b).map(flat).find(l=>l.length>7&&/;$/.test(l)&&alone(l)),say=again&&`\`${again}\` is there already, close to the gap. Type only the line that’s missing.`;
 return !say?{}:x.syntax?{all:say}:{too:say};
}
// {ok, why}: the verdict on one run of this line. word: what the model says next to a program that can't run, or that answers twice.
function verdict(ex,x,line=''){
 const more=tooMuch(ex,x,line);
 if(x.stuck)return {ok:false,why:more.all||'Your line waits for something that never comes, or takes far too long. So everything after it never happens.',word:'still waiting'};
 if(x.r){
  const why=ex.judge(x.r);if(!why&&!x.twice&&x.after)return {ok:false,why:more.all||('The answer goes out, but then the program stops with an error. '+explain({err:x.after},ex)).replace(/error\. The program stopped with an error:/,'error:'),word:'then an error'};
  if(why||!x.twice)return {ok:!why,why:why&&(more.all||[why,more.too].filter(Boolean).join(' '))};
  return x.twice==='next'?{ok:false,why:'Your line calls `next()`, and so does the line below it. So every visitor’s request is passed on twice. Leave it out of your line.',word:'goes on twice'}
   :{ok:false,why:'Every request gets two answers: one from your line, and one from the line below it. A server can only answer once, so the second one is an error.',word:'answers twice'};
 }
 return {ok:false,why:more.all||explain(x,ex,line),word:x.endless?'stuck':x.syntax?'won’t start':x.blocked?'':'error'};
}
