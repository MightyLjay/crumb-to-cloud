/* ---------- Lessons (the Learn path) ---------- */
// One shop that grows. Every lesson has the same five steps:
//   show   see the problem and the fix, in pictures  (see stories.js)
//   code   follow one request through the fix       (steps; the code itself is in LANGS)
//   change edit the code and watch the model react  (say, knobs, tasks)
//   write  type the missing line, which really runs (see write.js)
//   recap  what to remember                         (recap)
// scene(k, step) returns the model for the knob values k. The step 'try' is the shop before the fix: the story starts there. Hooks read k live; a knob with re:1 rebuilds the model.
// A task: t text, b button, run(a) what the button does, ok(s,k) when it counts as done, then what it means, fix [label, run].
// do(a) solves it for you. It takes the place of the button, once that has done its part.
// A code step: go 'from>to' (or at 'node'), say the words on the letter, t the explanation, v values. LANGS says which lines it points at.
// Text marks: **new word**, *stress*, `code`, and || (what follows is folded behind “Tell me more”).
// stat: the number the lesson is about (ok, lat or both; default ok). star: the new part, which stays in colour while the rest fades.
const STEPS=[['show','Story'],['code','Code'],['change','Change'],['write','Write'],['recap','Recap']];
const EASY={
users:{label:'Visitors',lat:0,what:'People using your shop in a browser or an app. Every tap sends a request: a message that asks for something.'},
app:{label:'Server',cap:500,what:'A computer that runs your code. It reads each request, collects what it needs and sends an answer back.'},
db:{label:'Database',cap:1500,what:'Keeps your data safely on disk: products, customers, orders. Reading from disk takes time, so it’s often the first part to get busy.'},
lb:{label:'Load balancer',what:'The one address visitors connect to. It passes each request on to one of your servers.'},
cache:{label:'Cache',what:'A small, very fast store that keeps recent answers in memory, so the database doesn’t have to work them out again.'},
cdn:{label:'CDN',what:'Computers in hundreds of cities that keep copies of your files close to visitors.'},
replica:{label:'Read replicas',what:'Full copies of the database. They answer reads only; every change still goes to the main one.'},
queue:{label:'Queue',what:'A waiting line for jobs. Whoever adds a job can leave straight away.'},
worker:{label:'Workers',cap:150,lat:20,what:'Separate programs that take jobs from the queue and do them, one after another.'},
shard:{cap:1500,lat:10,what:'A database that holds only some of the customers.'},
objstore:{label:'Photo storage',lat:10,what:'A place for big files such as photos.'},
notify:{label:'Email service',k:'ext',cap:5000,lat:900,what:'Another company’s service that sends your emails. It’s slow, and you can’t change that.'},
ext:{label:'Reviews service',lat:80,what:'Another company’s service that stores customer reviews. You can ask it things, but you can’t make it hurry.'}
};
const nd=(id,t,x,z,o,more)=>({id,t,x,z,o:o||[],...EASY[t],...more});
// Puts lesson 9's shop together: its parts, and the traffic to go with them.
const shop=(a,parts,tr)=>{a.set('lb',1);for(const id in parts)a.set(id,parts[id]);a.tr(tr)};
const MUG='{ name: "Mug", price: 9 }';
const HIT={1:.3,10:.75,60:.92,600:.98},AGE={0:0,60:.7,3600:.93,86400:.98};
// The code waits until the job is on the queue, so without a queue it can’t go on.
const noQueue=s=>{const q=s.N.q;if(q)q.say=q.down?`Down: the server can’t hand over the job, so the customer gets an error${s.N.db.down?'':', although the order is saved'}.`:''};
const hashOf=t=>{let sum=0;for(const c of t)sum+=c.charCodeAt(0);return sum};
const ROWS=n=>n>=1e6?`${Math.round(n/1e6)} million`:n>=1e4?Math.round(n/1e3)+',000':Math.round(n).toLocaleString('en-US');
const coins=k=>k.srv*10+k.lb*5+k.cdn*5+k.cache*8+20+k.rep*20+k.q*8;
const isDown=id=>s=>!!s.N[id]&&s.N[id].down;
const calm=s=>s.err<.005&&s.nodes.every(n=>n.q||n.util<=1);

const LESSONS=[
{t:'One server',full:['web','Web app fundamentals'],k:{all:false},
 scene:k=>({traffic:100,entry:[['u',1]],hook:s=>{const d=s.N.db;d.capMul=k.all?.05:1;d.latMul=k.all?12:1},
  nodes:[nd('u','users',-7.5,0,[['app',1]]),nd('app','app',0,0,[['db',1]]),nd('db','db',7.5,0)]}),
 steps:[
  {at:'app'},
  {at:'app',t:'The server waits for requests on port 3000. A **port** is like a numbered door into the computer.'},
  {go:'u>app',say:'GET /products/42',t:'A visitor opens product 42. GET means “give me something”, and `:id` stands for any value.'},
  {at:'app',say:'GET /products/42',t:'Take the number out of the address.',v:'id = "42"'},
  {go:'app>db',say:'find product 42',t:'Ask the database. `await` means: wait here for the answer, and help other visitors in the meantime.'},
  {go:'db>app',say:MUG,t:'The answer comes back and gets a name: `product`.',v:'product = '+MUG},
  {go:'app>u',say:MUG,t:'Send it back as **JSON**, a simple text format for data. One request, one answer.'}],
 say:'One line decides how hard the database has to work.',
 knobs:[{id:'all',label:'Load every product, then pick one',sw:1}],
 tasks:[{t:'Turn the switch on and watch the database.',b:'Do it for me',run:a=>a.set('all',true),ok:(s,k)=>k.all&&s.N.db.util>1,
   then:'Now the database fills up first. Same visitors, same server, different code.||It reads every product for each visitor. So slow code can be the bottleneck too.'},
  {t:'Switch it off again, then push Traffic up. Guess first: what turns red?',b:'Show me',run:a=>{a.set('all',false);a.tr(800)},ok:(s,k)=>!k.all&&s.N.app.util>1.02,
   then:'The server. Find the bottleneck first: making any other part faster changes nothing.'}],
 recap:{key:'A system is only as fast as its busiest part.',cost:'One server is cheap and simple, so start there. But if it stops, so does your shop.',
  words:[['Request','a message that asks a server for something'],['Server','a computer that runs your code and answers requests'],['Database','where the data is kept safely'],['Bottleneck','the part that fills up first'],['Latency','how long the visitor waits for an answer']],
  real:'PostgreSQL is a common database.'}},

{t:'More servers',star:['lb'],full:['web','Web app fundamentals'],k:{n:3,health:true},
 scene:(k,st)=>{if(st==='try')return {traffic:900,entry:[['u',1]],nodes:[nd('u','users',-7.5,0,[['app',1]]),nd('app','app',0,0,[['db',1]]),nd('db','db',7.5,0,[],{cap:5000})]};
  const ids=['a','b','c','d'].slice(0,k.n),gap=k.n>3?4.6:5.4;
  return {traffic:900,entry:[['u',1]],hook:s=>{s.N.lb.d.bal=k.health},nodes:[nd('u','users',-11.5,0,[['lb',1]]),nd('lb','lb',-5.5,0,ids.map(i=>[i,1/k.n]),{bal:true}),
   ...ids.map((i,j)=>nd(i,'app',1.5,(j-(k.n-1)/2)*gap,[['db',1]],{label:'Server '+i.toUpperCase()})),nd('db','db',8.5,0,[],{cap:5000})]}},
 steps:[
  {at:'lb',t:'Meet the **load balancer**. It shares the requests out between your servers, so first it needs a list of them.'},
  {at:'lb',t:'`turn` counts requests, so it knows whose turn it is.',v:'turn = 0'},
  {go:'u>lb',say:'GET /products/42',t:'A request arrives. Which server should take it?'},
  {at:'lb',say:'GET /products/42',t:'Keep only the servers that work. The load balancer asks each one “are you OK?” every few seconds: a **health check**.',v:'ready = [A, B, C]'},
  {at:'lb',say:'GET /products/42',t:'`%` gives what is left after dividing. 0 divided by 3 leaves 0, and lists start at 0, so it’s server A.',v:'0 % 3 = 0, so server A'},
  {at:'lb',say:'GET /products/42',t:'Count up, so the next request goes to the next server.',v:'turn = 1'},
  {go:'lb>a',say:'GET /products/42',t:'Server A gets the request and answers it, just like in lesson 1.'},
  {go:'u>lb',say:'GET /products/7',t:'The next visitor arrives.',v:'turn = 1'},
  {go:'lb>b',say:'GET /products/7',t:'1 divided by 3 leaves 1: server B. Then C, then A again. Taking turns like this is called **round robin**.',v:'1 % 3 = 1, so server B'}],
 say:'The line that makes `ready` decides what happens when a server dies.',
 knobs:[{id:'health',label:'Skip broken servers',sw:1},{id:'n',label:'Servers',vals:[2,3,4],re:1}],
 tasks:[{t:'Break server B and watch “Answered” at the top.',b:'Break server B',run:a=>{if(a.k.n<3)a.set('n',3);a.set('health',true);a.down('b')},ok:(s,k)=>k.health&&s.N.b.down&&s.err<.01,
   then:'Nobody noticed. B fell off the `ready` list, and the others share its work.'},
  {t:'Keep B broken and turn “Skip broken servers” off.',b:'Do it for me',run:a=>{a.down('b');a.set('health',false)},ok:(s,k)=>!k.health&&s.N.b.down&&s.err>.15,
   then:'Requests still go to the dead server, and they all fail. One line of code made the difference.'},
  {t:'Everything gets repaired, but 1,700 requests a second are coming. Add servers until nothing is red.',b:'Send them in',run:a=>{a.set('health',true);a.tr(1700)},do:a=>{a.set('health',true);a.set('n',4);a.tr(1700)},ok:s=>s.traffic>1600&&calm(s),
   then:'That’s **horizontal scaling**: more machines instead of a bigger one.'}],
 recap:{key:'Two small servers beat one big one: you can add more, and one can fail.',cost:'Every server must be able to take any request, so none of them can keep things to itself.||If server A remembers who is logged in, visitors sent to B are logged out. Lesson 10 is about that.',
  words:[['Load balancer','shares requests out between servers'],['Health check','asking a server “are you OK?” every few seconds'],['Round robin','taking turns in a circle'],['Vertical scaling','a bigger machine'],['Horizontal scaling','more machines'],['Single point of failure','one part that takes everything down']],
  real:'NGINX, HAProxy or your cloud’s load balancer do this for you. You’ll rarely write it yourself, but now you know what’s inside.'}},

{t:'Stop asking twice',star:['cache'],full:['web','Web app fundamentals'],k:{ttl:60},
 scene:(k,st)=>st==='try'?{traffic:1100,entry:[['u',1]],nodes:[nd('u','users',-7.5,0,[['app',1]]),nd('app','app',0,0,[['db',1]],{label:'Servers',n:8}),nd('db','db',7.5,0)]}
  :{traffic:2300,entry:[['u',1]],hook:(s,dt)=>{const c=s.N.cache,f=s.f;c.hit=HIT[k.ttl];c.life=k.ttl;c.src=['db'];s.N.app.split={db:c.down?1:1-c.hit*c.warm};if(f.old>0){f.old=c.down?0:f.old-dt;c.note=f.old>0?`old price, ${Math.ceil(f.old)} s left`:''}else c.note='';c.say=c.down?'Down, so every request goes to the database again. For that, real code catches the error, which this short example leaves out.':''},
   nodes:[nd('u','users',-9,0,[['app',1]]),nd('app','app',-1.5,0,[['cache',1],['db',.08]],{label:'Servers',n:8}),nd('cache','cache',6,-4.6),nd('db','db',6,4.2)]},
 steps:[
  {go:'u>app',say:'product 42?',t:'A visitor opens product 42.',v:'id = "42"'},
  {go:'app>cache',say:'got 42?',t:'First, look in the **cache**: a small, very fast store that keeps answers in memory.'},
  {go:'cache>app',say:'nothing',t:'It’s empty, because nobody asked for 42 before. That’s a **cache miss**, so the code carries on.',v:'saved = null'},
  {go:'app>db',say:'find product 42',t:'So ask the database, like before.'},
  {go:'db>app',say:MUG,t:'The slow trip is done.',v:'product = '+MUG},
  {go:'app>cache',say:'keep this for 60 s',t:'Now the trick: put a copy in the cache. The 60 is its **time to live** (TTL): how many seconds to keep it.',v:'TTL = 60 seconds'},
  {go:'app>u',say:MUG,t:'The first visitor gets an answer, no faster than before.'},
  {go:'u>app',say:'product 42?',t:'A second later, someone else opens the same page.'},
  {go:'app>cache',say:'got 42?',t:'Look in the cache again.'},
  {go:'cache>app',say:MUG,t:'This time it’s there: a **cache hit**. The function returns here, so the lines below never run.',v:'saved = '+MUG},
  {go:'app>u',say:MUG,t:'A thousand people can open this page in the next minute, and the database is asked only once.'}],
 say:'How long should a copy live? Change the number and watch the database.',
 knobs:[{id:'ttl',label:'Keep copies for (seconds)',vals:[1,10,60,600]}],
 tasks:[{t:'Set it to 1 second.',b:'Do it for me',run:a=>a.set('ttl',1),ok:(s,k)=>k.ttl===1&&s.N.db.util>1,
   then:'Copies are thrown away almost at once, so most visitors go back to the database.'},
  {t:'Set it to 60, then change the price of the mug from 9 to 12. Watch the cache.',b:'Change the price',run:a=>{if(a.k.ttl<60)a.set('ttl',60);a.s.f.old=a.k.ttl},ok:s=>s.f.old>0,
   then:'The database says 12, but the cache still says 9 until the copy runs out. Less work, older data: that’s a **trade-off**.||A trade-off means you gain one thing and pay with another. A longer TTL saves more work, but visitors see the old price for longer.'},
  {t:'Break the cache. What happens to the database?',b:'Break the cache',run:a=>a.down('cache'),ok:s=>s.N.cache.down&&s.N.db.util>1,
   then:'All the traffic lands on the database at once. The cache made you fast, and now you depend on it.',fix:['Bring it back',a=>a.down('cache',false),isDown('cache')]}],
 recap:{key:'Don’t work out the same answer twice. Keep a copy.',cost:'Copies go out of date. A product description can be a minute old; a bank balance can’t.',
  words:[['Cache','a small, fast store for recent answers'],['Cache hit','the answer was there'],['Cache miss','it wasn’t, so you ask the database'],['TTL (time to live)','how long to keep a copy'],['Trade-off','you gain one thing and pay with another']],
  real:'Redis is the usual choice. This pattern is called cache-aside, and you’ll meet it in a lot of backends.'}},

{t:'Closer to the visitor',stat:'lat',star:['cdn'],full:['streaming','Video streaming, Netflix-style'],k:{age:3600},
 scene:(k,st)=>{const tr=st==='try',road=nd('road','int',tr?-1.5:0,tr?-1:-2,[['app',1]],{label:'The long way',obj:'truck',like:['a truck on a long road','You can buy a faster truck, but the road stays just as long.'],k:'ext',cap:1e6,lat:160,what:'The internet between your visitor and your server. If they’re on different sides of the world, a trip there and back often takes 150 ms or more.'}),
   app=x=>nd('app','app',x,3,[['ph',1]],{label:'Servers',n:3}),ph=(x,z)=>nd('ph','objstore',x,z);
  return tr?{traffic:400,entry:[['u',1]],nodes:[nd('u','users',-8,0,[['road',1]]),road,app(4.5),ph(10.5,1.5)]}
   :{traffic:400,entry:[['u',1]],hook:s=>{s.N.cdn.hit=AGE[k.age];s.N.cdn.life=k.age},nodes:[nd('u','users',-11.5,1,[['cdn',1]]),nd('cdn','cdn',-6,1,[['road',0,'m']],{hit:.93}),road,app(5.5),ph(11.5,1.5)]}},
 steps:[
  {go:'u>cdn',say:'GET /photos/mug.jpg',t:'The request first goes to a computer near the visitor. It belongs to a **CDN** (content delivery network), which keeps copies of your files all over the world.'},
  {at:'cdn',say:'no copy yet',t:'This is the first visitor in this city, so there’s no copy yet.'},
  {go:'cdn>road>app',say:'GET /photos/mug.jpg',t:'The CDN fetches the photo from your server, the long way. Your code runs.'},
  {at:'app',say:'max-age=3600',t:'The important line. It sticks a note on the photo: “you may keep a copy for 3,600 seconds”, which is one hour.',v:'Cache-Control: max-age=3600'},
  {go:'app>ph>app',say:'mug.jpg',t:'Get the photo from storage and send it off.'},
  {go:'app>road>cdn',say:'mug.jpg + the note',t:'The CDN reads the note and keeps a copy.'},
  {go:'cdn>u',say:'mug.jpg',t:'The first visitor waited for the whole trip, about 200 ms.'},
  {go:'u>cdn',say:'GET /photos/mug.jpg',t:'The next visitor in this city asks for the same photo.'},
  {go:'cdn>u',say:'mug.jpg',t:'Here it is, in about 6 ms. Your server never even heard about it.'}],
 say:'You control the CDN with that one note. Change the number.',
 knobs:[{id:'age',label:'Keep copies for (seconds)',vals:[0,60,3600,86400]}],
 tasks:[{t:'Set `max-age` to 0 and watch Avg latency.',b:'Do it for me',run:a=>a.set('age',0),ok:(s,k)=>k.age===0&&s.avg>120,
   then:'0 means “don’t rely on your copy”, so every photo takes the long way again.'},
  {t:'Set it to 86400, a whole day. Now you replace mug.jpg with a better photo. How do visitors get it today?',b:'Show me',run:a=>a.set('age',86400),ok:(s,k)=>k.age===86400,hold:2,
   then:'Give it a new name, such as mug-v2.jpg. Nobody has a copy of that yet, so everybody fetches it.||With the old name, they’d see the old photo for up to a day.'}],
 recap:{key:'You can’t make the world smaller, so move the files closer.',cost:'Copies can be old, and it only works for things that are the same for everybody.||Photos, videos and scripts are fine. “My orders” isn’t.',
  words:[['CDN','computers around the world that keep copies of your files'],['Header','a short note sent along with a request or an answer'],['Origin','your own server, where the originals are']],
  real:'Cloudflare, Fastly and Amazon CloudFront. Hosts such as Vercel and Netlify put one in front of your site automatically.'}},
{t:'Copies of the database',star:['rep'],full:['web','Web app fundamentals'],k:{r:1},
 scene:(k,st)=>st==='try'?{traffic:1900,entry:[['u',1]],nodes:[nd('u','users',-7.5,0,[['app',1]]),nd('app','app',0,0,[['db',1]],{label:'Servers',n:9}),nd('db','db',7.5,0)]}
  :{traffic:2800,entry:[['u',1]],hook:s=>{const w=s.f.w||.1,r=s.N.rep;s.N.app.split=r.down?{db:1,rep:0}:{db:w,rep:1-w};r.say=r.down?'Broken, so all reads go to the primary again.':'';s.N.rep.n=st==='recap'?Math.max(3,k.r):k.r},
   nodes:[nd('u','users',-9,0,[['app',1]]),nd('app','app',-1.5,0,[['rep',.9],['db',.1]],{label:'Servers',n:9}),nd('rep','replica',6,-4.6,[],{cap:1500}),nd('db','db',6,4.2,[['rep',1,'r']],{label:'Primary database'})]},
 steps:[
  {go:'u>app',say:'show my orders',t:'A visitor opens “My orders”. The server asks in **SQL**, the language most databases speak.',v:'sql = "SELECT * FROM orders …"'},
  {at:'app',say:'show my orders',t:'SELECT means “read this”. Nothing changes, so any copy can answer.'},
  {go:'app>rep',say:'SELECT …',t:'Pick one of the **replicas**. Each is a full copy of the database that only answers reads.'},
  {go:'rep>app>u',say:'1 order: Mug',t:'The answer goes back. The main database wasn’t involved.'},
  {go:'u>app',say:'buy a mug',t:'Now somebody buys a mug. INSERT means “add this”, so it’s a write.',v:'sql = "INSERT INTO orders …"'},
  {go:'app>db',say:'INSERT …',t:'It’s not a SELECT, so it goes to the **primary**, the only database that accepts changes.'},
  {go:'db>rep',say:'copy: new order',t:'The primary passes the change on to every replica, usually within milliseconds. That delay is **replication lag**.'}],
 say:'Reads go to the replicas now. How many does it take to keep up?',
 knobs:[{id:'r',label:'Replicas',vals:[1,2,3,4,5]}],
 tasks:[{t:'Add replicas until nothing is red.',b:'Do it for me',run:a=>a.set('r',3),ok:(s,k)=>!s.f.w&&k.r>1&&calm(s),
   then:'Reads spread out nicely, because every copy can answer them.'},
  {t:'A big sale starts and 6 of 10 requests are orders. Guess first: will more replicas help?',b:'Start the sale',run:a=>{a.s.f.w=.6},ok:s=>s.f.w>.5&&s.N.db.util>1,
   then:'No. Every order is a write, and all writes go through the one primary.||Add as many replicas as you like: it stays red. Lesson 8 solves this.',fix:['End the sale',a=>{a.s.f.w=.1},s=>s.f.w>.5]},
  {t:'You buy a mug, open “My orders” right away, and it isn’t there. Why?',b:'Show me',run:a=>{a.s.f.why=1},ok:s=>!!s.f.why,
   then:'You read from a replica that didn’t have the copy yet.||A common fix: for a few seconds after someone buys, read *their* orders from the primary.'}],
 recap:{key:'Many can read at once. Only one place writes.',cost:'Replicas are a moment behind, and they don’t help with writes.||So someone may not see their own change yet.',
  words:[['Primary','the one database that accepts changes'],['Replica','a copy that answers reads'],['Replication lag','how far the copies are behind'],['SQL','the language most databases understand']],
  real:'PostgreSQL and MySQL have the copying built in. Most cloud databases let you add a replica in a few clicks.'}},

{t:'Do it later',stat:'lat',star:['q','wk'],full:['scale','Shards, queues and hot keys'],k:{later:true,w:2},
 scene:(k,st)=>{const q=st==='code'||(st!=='try'&&k.later);
  return {traffic:200,entry:[['u',1]],hook:s=>{const w=s.N.wk;if(!w)return;noQueue(s);if(!k.w&&s.f.none&&!w.down)k.w=1;s.f.none=!k.w;if(!k.w)w.down=true;else if(s.f.w===0)w.down=false;s.f.w=k.w;w.n=Math.max(1,k.w)},nodes:[nd('u','users',-9.5,-1.5,[['app',1]]),nd('app','app',-3,-1.5,[['db',1],q?['q',1,'w']:['mail',1],...(q&&k.direct?[['mail',0,k.direct]]:[])],{label:'Servers',n:2,serial:1}),nd('db','db',4,-5.5),
   ...(q?[nd('q','queue',-.5,5,[['wk',1]]),nd('wk','worker',5.8,4.6,[['mail',1]],{n:2})]:[]),nd('mail','notify',11.5,2.4)]}},
 steps:[
  {go:'u>app',say:'POST /orders: 1 mug',t:'Someone buys a mug. POST means “here is something new”, and the order travels inside the request.'},
  {go:'app>db>app',say:'save: 1 mug',t:'Save the order. This has to happen now, so the code waits until it’s done.',v:'order = { id: 981, item: "Mug" }'},
  {go:'app>q',say:'email for order 981',t:'Don’t send the email yet. Write it on a to-do list, the **queue**. That takes about a millisecond.'},
  {go:'app>u',say:'{ ok: true }',t:'The customer gets an answer straight away. The email hasn’t been sent yet, and that’s fine.'},
  {go:'q>wk',say:'email for order 981',t:'Somewhere else runs a **worker**: a separate program that takes jobs from the queue, one after another.'},
  {go:'wk>mail',say:'Thanks for your order!',t:'The worker sends the email, and nobody is waiting. If it fails, the job can be tried again later.'}],
 say:'Compare “now” with “later”, then stop the workers.',
 knobs:[{id:'later',label:'Send the email later',sw:1,re:1},{id:'w',label:'Workers',vals:[0,1,2,3,4]}],
 tasks:[{t:'Turn the switch off and watch Avg latency.',b:'Do it for me',run:a=>a.set('later',false),ok:(s,k)=>!k.later&&s.avg>700,
   then:'Every customer waits for the email again. One line decides who waits: the customer or a worker.'},
  {t:'Turn it back on, then stop all the workers. Watch the belt.',b:'Stop the workers',run:a=>{a.set('later',true);a.set('w',0);a.down('wk')},ok:(s,k)=>k.later&&s.N.wk.down&&s.N.q.bl>400&&s.err<.01,
   then:'Parcels pile up, but customers still get their answer. Nothing is lost: the jobs wait.||Start the workers again, and add a few more to clear the pile faster.',fix:['Start them again',a=>{a.set('w',2);a.down('wk',false)},isDown('wk')]}],
 recap:{key:'Answer first. Do the slow work later.',cost:'“Later” can be minutes if the pile gets long.||And a job that’s tried again may run twice, so make sure that does no harm.',
  words:[['Queue','a waiting line for jobs'],['Worker','a separate program that does the jobs'],['Asynchronous','carrying on without waiting for the result'],['Retry','trying a failed job again']]}},

{t:'When a helper gets slow',star:['rev'],full:['k8s','Microservices on Kubernetes'],k:{t:300},k2:{t:0},
 scene:(k,st)=>({traffic:700,entry:[['u',1]],hook:s=>{const r=s.N.rev,slow=st==='change'||st==='recap'||s.f.slow,lim=st==='try'?0:k.t;r.latMul=Math.min(slow?4000:80,lim||1e9)/80;r.flag=slow;r.note=!slow?'':lim?`cut off at ${lim<1000?lim+' ms':lim/1000+' s'}`:'takes 4 s';r.say=r.down?'Down, so the page opens without reviews. It fails at once, so nobody has to wait.':''},
  nodes:[nd('u','users',-8,0,[['app',1]]),nd('app','app',0,0,[['db',1],['rev',1]],{label:'Servers',n:4,pool:1}),nd('db','db',7.5,-4.6),nd('rev','ext',7.5,4.2,[],{bypass:true})]}),
 steps:[
  {go:'u>app',say:'product 42?',t:'Someone opens the page of the mug, so the server needs its reviews.',v:'id = "42"'},
  {at:'app',say:'product 42?',t:'`try` means: do this, and if anything goes wrong, jump to `catch` instead of crashing.'},
  {go:'app>rev',say:'reviews for 42?',t:'`fetch` sends a request to the other company’s server.'},
  {at:'rev',say:'reviews for 42?',t:'A timer starts: you’ll wait 300 milliseconds at most. That’s a **timeout**.'},
  {go:'rev>app',say:'“Nice mug”, 4 stars',t:'A good day: the answer is back after 80 ms, well in time.'},
  {go:'app>rev',say:'reviews for 42?',t:'Now a bad day. The same code, the same question.'},
  {at:'rev',say:'no answer',bad:1,t:'300 ms go by. Nothing. The timer runs out and cancels the request.'},
  {at:'app',say:'empty list',t:'The code jumps to `catch` and returns an empty list. A simple answer like this is called a **fallback**.',v:'[]'},
  {go:'app>u',say:'the mug, no reviews',t:'The customer sees the mug and can buy it. Most people won’t notice the missing reviews.'}],
 say:'The reviews service is slow, and someone removed the timeout. Put it back.',
 knobs:[{id:'t',label:'Timeout',vals:[0,3000,300],show:v=>v?(v<1000?v+' ms':v/1000+' s'):'none'}],
 tasks:[{t:'Set the timeout to 3 seconds. Is that enough?',b:'Do it for me',run:a=>a.set('t',3000),hold:2,ok:(s,k)=>k.t===3000&&s.N.app.util>1,
   then:'Not really. Holding a place for 3 seconds is nearly as bad as holding it for 4.'},
  {t:'Now try 300 ms.',b:'Do it for me',run:a=>a.set('t',300),ok:(s,k)=>k.t===300&&s.err<.01,
   then:'The shop is back, just without reviews.||A good rule: set the timeout a little longer than a normal answer takes.'}],
 recap:{key:'Never wait forever for somebody else.',cost:'A timeout that’s too short gives up on answers that were nearly there.||If a service keeps failing, go one step further and stop asking for a while. That’s a circuit breaker.',
  words:[['Timeout','the longest you’re prepared to wait'],['Fallback','a simple answer when the real one isn’t there'],['Cascading failure','one broken part takes the others down'],['Circuit breaker','stops asking a failing service for a while']]}},

{t:'Split the data',full:['scale','Shards, queues and hot keys'],k:{n:3,rep:0},
 scene:(k,st)=>{if(st==='try')return {traffic:2600,entry:[['u',1]],nodes:[nd('u','users',-9,0,[['app',1]]),nd('app','app',-2,0,[['db',1]],{label:'Servers',n:9}),nd('db','db',5,0,k.rep?[['rep',1,'r']]:[],{label:'Primary database'}),...(k.rep?[nd('rep','replica',11.5,0,[],{n:3,cap:1500})]:[])]};
  const ids=['a','b','c','d'].slice(0,k.n),gap=k.n>3?4.6:5.4;
  return {traffic:2600,entry:[['u',1]],hook:s=>{s.N.app.split=s.f.hot?Object.fromEntries(ids.map((i,j)=>[i,j?.2/(k.n-1):.8])):null},
   nodes:[nd('u','users',-9,0,[['app',1]]),nd('app','app',-2,0,ids.map(i=>[i,1/k.n]),{label:'Servers',n:9}),...ids.map((i,j)=>nd(i,'shard',5.5,(j-(k.n-1)/2)*gap,[],{label:'Shard '+i.toUpperCase()}))]}},
 steps:[
  {at:'app',t:'Three databases instead of one. Each holds a part of the customers and is called a **shard**.'},
  {go:'u>app',say:'order from ana',t:'Ana buys something. In which shard do her orders live?',v:'customer = "ana"'},
  {at:'app',say:'order from ana',t:'We need a rule that turns a name into a number. That’s a **hash**.'},
  {at:'app',say:'order from ana',t:'Inside a computer every letter is a number: a is 97, n is 110. Add them up.',v:'97 + 110 + 97 = 304'},
  {at:'app',say:'order from ana',t:'The same name always gives the same number. That’s the point.',v:'hash("ana") = 304'},
  {go:'app>b',say:'order from ana',t:'You know `%` from lesson 2: 304 divided by 3 leaves 1. Counting from 0, that’s shard B.',v:'304 % 3 = 1, so shard B'},
  {go:'u>app',say:'order from ben',t:'Ben buys something too.',v:'hash("ben") = 309'},
  {go:'app>a',say:'order from ben',t:'309 leaves 0: shard A. Tomorrow, the same sum leads back to the same shard.',v:'309 % 3 = 0, so shard A'}],
 say:'Try the rule with real names.',ask:1,
 knobs:[{id:'n',label:'Shards',vals:[2,3,4],re:1}],
 tasks:[{t:'Find the shard for your name. Then change the number of shards and look again.',b:'Do it for me',run:a=>{a.look('ana');a.set('n',a.k.n===4?3:4);a.look('ana')},ok:(s,k,l)=>l.asked.size>1,
   then:'With another number of shards, the same name often lands somewhere else. So adding a shard means moving data.||**Consistent hashing** is a cleverer rule that moves only a little of it.'},
  {t:'A superstar opens a fan shop, and all its orders count as one customer.',b:'Let the fans in',run:a=>{a.s.f.hot=1},ok:s=>s.f.hot&&s.N.a.util>1,
   then:'Shard A is red while the others are bored. One very busy customer is called a **hot key**.||More shards don’t help: all those orders still land on a single one. It needs its own solution.',fix:['Send the fans home',a=>{a.s.f.hot=0},s=>!!s.f.hot]}],
 recap:{key:'When one database can’t take the writes, split the customers between several.',cost:'Anything that needs all customers, like “total sales today”, now has to ask every shard.||It’s the last step, not the first: a cache and replicas are much simpler.',
  words:[['Shard','a database that holds a part of the data'],['Hash','a rule that turns text into a number, always the same one'],['Hot key','one customer or item that gets most of the traffic'],['Consistent hashing','a rule that moves little data when you add a shard']],
  real:'MongoDB, Cassandra and Vitess (for MySQL) shard for you. Our `hash` is about the simplest one that works; real ones mix the letters better.'}},

{t:'Grow your own shop',stat:'both',full:['web','Web app fundamentals'],k:{srv:1,lb:0,cdn:0,cache:0,rep:0,q:0},parts:1,stages:[['show','Story'],['change','Build'],['write','Write'],['recap','Recap']],
 scene:(k,st)=>{if(st==='write')return {traffic:2900,entry:[['u',1]],nodes:[nd('u','users',-9,0,[['lb',1]]),nd('lb','lb',-3,0,[['app',1]]),nd('app','app',3,0,[['db',1]],{label:'Servers'}),nd('db','db',9,0,[],{cap:5000})]};
  const w=k.cdn?.3:.15,next=k.lb?'lb':'app',first=k.cdn?'cdn':next;
  return {traffic:300,entry:[['u',1]],hook:s=>{const a=s.N.app,c=s.N.cache,r=(1-w)*(c&&!c.down?1-.9*c.warm:1);const hurt=!!s.f.crash&&k.srv>1;noQueue(s);const p=s.N.rep;s.f.got=!!p&&(s.f.got||!s.N.db.down);const full=!!p&&!p.down&&s.f.got;if(c){c.life=60;c.src=[full?'rep':'db']}a.n=hurt?k.srv-1:k.srv;a.flag=hurt;a.note=hurt?'1 broken':'';a.say=hurt?`1 of ${k.srv} is broken.`:'';if(p){p.n=k.rep;p.flag=!p.down&&!full;p.note=p.flag?'no data':'';p.say=p.down?'Broken, so its reads go to the database again.':p.flag?'It’s empty: the database broke before it could copy anything.':''}a.split=full?{db:w,rep:r}:{db:w+r,rep:0};const db=s.N.db;a.split[k.q?'q':'mail']=w*(db.down?0:1-(db.pF||0))},
   nodes:[nd('u','users',k.cdn?-14:k.lb?-8.5:-3.5,0,[[first,1]]),...(k.cdn?[nd('cdn','cdn',-8.5,0,[[next,0,'m']],{hit:.5})]:[]),...(k.lb?[nd('lb','lb',-3,0,[['app',1]])]:[]),
    nd('app','app',2.5,0,[...(k.cache?[['cache',1-w]]:[]),['db',1],...(k.rep?[['rep',0]]:[]),k.q?['q',w,'w']:['mail',w]],{label:k.lb?'Servers':'Server'}),
    ...(k.cache?[nd('cache','cache',8.2,-5.8)]:[]),nd('db','db',9.5,.2,k.rep?[['rep',1,'r']]:[]),...(k.rep?[nd('rep','replica',15.3,-3.4,[],{cap:1500})]:[]),
    ...(k.q?[nd('q','queue',2.5,6.8,[['wk',1]]),nd('wk','worker',8.8,6.8,[['mail',1]],{n:2,cap:800})]:[]),nd('mail','notify',k.q?15:9.5,k.q?6:6.4,[],{lat:400})]}},
 say:'Here’s the shop from lesson 1. Find the bottleneck, then add the part that fixes it.',
 guard:(k,id,v)=>{if(id==='srv'&&v>1&&!k.lb)return 'Two servers need a load balancer in front to share the requests out. Add that first.';if(id==='lb'&&!v)k.srv=1},
 knobs:[{id:'srv',label:'Servers',vals:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]},{id:'lb',label:'Load balancer',vals:[0,1],re:1},{id:'cache',label:'Cache',vals:[0,1],re:1},{id:'rep',label:'Replicas',vals:[0,1,2,3,4,5],re:1},{id:'cdn',label:'CDN',vals:[0,1],re:1},{id:'q',label:'Queue + workers',vals:[0,1],re:1}],
 extra:k=>`Running this costs **${coins(k)} coins** a day. (Prices are made up.)`,
 code:k=>['# compose.yml: the shop you built (shortened)','services:',`  server:   { build: ., scale: ${k.srv} }`,k.lb?'  balancer: { image: nginx }':'',k.cache?'  cache:    { image: redis }':'','  database: { image: postgres }',k.rep?`  replica:  { image: postgres, scale: ${k.rep} }`:'',k.q?'  queue:    { image: redis }':'',k.q?'  worker:   { build: ./worker, scale: 2 }':'',k.cdn?'# The CDN is set up at a provider, not here':''].filter(Boolean).join('\n'),
 after:'This is a **Docker Compose** file: a list of the programs that make up a system, so one command can start them all.',
 tasks:[{t:'Goal 1: serve 1,200 requests a second with nothing red.',b:'Let them in',run:a=>a.tr(1200),do:a=>shop(a,{srv:4},1200),hold:2,ok:s=>s.traffic>=1150&&calm(s),
   then:'The first bottleneck was the server, so all this goal needs is a few more, behind a load balancer. Many shops never need more than that.'},
  {t:'Goal 2: you’re in the news. Serve 5,000 a second.',b:'Let them in',run:a=>a.tr(5000),do:a=>shop(a,{srv:15,cache:1},5000),hold:2,ok:s=>s.traffic>=4900&&calm(s),
   then:'With enough servers, the database fills up next. So something has to take work away from it, such as a cache or replicas.'},
  {t:'Goal 3: still 5,000 a second, but get Avg latency under 80 ms. What are customers waiting for?',do:a=>shop(a,{srv:15,cache:1,q:1},5000),hold:2,ok:s=>s.traffic>=4900&&calm(s)&&s.avg<80,
   then:'Two things make customers wait here: the email, and servers that are almost full.||A queue, a CDN and some spare room all help.'},
  {t:'Goal 4: crash one server and keep everything running.',b:'Crash one',run:a=>{a.s.f.crash=1},do:a=>shop(a,{srv:16,cache:1,q:1},5000),hold:2,ok:s=>s.f.crash&&s.traffic>=4900&&calm(s),
   then:'You had a spare. Good systems are built so that losing one part is boring.',fix:['Repair it',a=>{a.s.f.crash=0},s=>!!s.f.crash]},
  {t:'Goal 5: the same speed and traffic, for 130 coins or less. Which part could do the work of many servers?',do:a=>shop(a,{srv:8,cache:1,q:1,cdn:1,rep:0},5000),hold:2,ok:(s,k)=>s.traffic>=4900&&calm(s)&&s.avg<80&&coins(k)<=130,
   then:'That’s the job: enough parts to do the work, and not one more. You just did system architecture.'}],
 recap:{key:'Start simple. Find the bottleneck. Fix that one thing. Repeat.',cost:'Every part you add costs money and can break. So ask: do we need this yet?',
  words:[['System architecture','deciding which parts you need and how they talk to each other'],['Docker Compose','one file that starts all the programs of a system together']],
  real:'Build lessons 1 to 3 on your own computer: one server, one database, then a cache.'}},

{t:'Stay logged in',star:['store'],full:['web','Web app fundamentals'],k:{shared:true,n:3},
 scene:(k,st)=>{const own=st==='try'||!k.shared,ids=['a','b','c','d'].slice(0,st==='try'?(k.more?3:1):k.n),gap=ids.length>3?4.6:5.4;
  return {traffic:350,entry:[['u',1]],hook:(s,dt)=>{
    const f=s.f,up=ids.filter(i=>!s.N[i].down).length;f.gone=Math.max(0,(f.gone||0)-dt);
    for(const i of ids){const n=s.N[i];n.fail=Math.max(own&&up?1-1/up:0,Math.min(1,f.gone/10));n.note=n.fail>.01?'“who?”':''}},
   nodes:[nd('u','users',-11.5,0,[['lb',1]]),nd('lb','lb',-5.5,0,ids.map(i=>[i,1/ids.length]),{bal:true}),
    ...ids.map((i,j)=>nd(i,'app',1,(j-(ids.length-1)/2)*gap,[...(own?[]:[['store',1]]),['db',1]],{label:'Server '+i.toUpperCase(),serial:1})),
    ...(own?[]:[nd('store','cache',8.5,-4.6,[],{label:'Session store',obj:'keys',like:['the key board behind a hotel desk','You show the number on your key card, and the desk knows who you are.'],hit:null,bypass:false,cap:5000,
      what:'A small, fast database that remembers who is logged in. All servers share it.'})]),nd('db','db',8.5,own?0:3.4,[],{cap:5000})]}},
 steps:[
  {at:'store',t:'One shared place that remembers who is logged in: the **session store**. Every server can reach it.'},
  {go:'u>lb>a',say:'ana + her password',t:'Ana logs in. The load balancer sends her to server A.'},
  {go:'a>db',say:'is this Ana?',t:'Check her password. The database keeps only a **hash** of it: a scrambled version that can’t be turned back. (Lesson 8 used a much simpler one.)'},
  {go:'db>a',say:'yes, user 7',t:'It’s right. If it were wrong, she’d get a **401**, which means “I don’t know who you are”.',v:'user.id = 7'},
  {at:'a',t:'Make a **session id**: a long random number that nobody can guess.',v:'id = "9f3c7ab2…"'},
  {go:'a>store',say:'9f3c… is user 7',t:'Write it down in the shared store: this number belongs to user 7. It’s forgotten after 86,400 seconds, which is a day.'},
  {go:'a>u',say:'cookie: 9f3c…',t:'Ana’s browser gets the number in a **cookie**: a small note that it keeps, and sends along with every request from now on.'},
  {go:'u>lb>b',say:'my cart? cookie: 9f3c…',t:'Ana opens her cart. This time she lands on server B, which has never seen her.'},
  {go:'b>store',say:'who is 9f3c…?',t:'Server B takes the number from the cookie and asks the shared store.'},
  {go:'store>b',say:'user 7',t:'It’s Ana. With an unknown number she’d get a 401 and have to log in.',v:'userId = 7'},
  {go:'b>db',say:'cart of user 7',t:'Now the server knows whose cart to fetch.'},
  {go:'b>u',say:'Ana’s cart',t:'Ana sees her cart. She never notices that two different servers helped her.'}],
 say:'One line decides where the list of logged-in people lives.',
 knobs:[{id:'shared',label:'Keep sessions in a shared store',sw:1,re:1},{id:'n',label:'Servers',vals:[1,2,3,4],re:1}],
 tasks:[{t:'Turn the switch off, so every server keeps its own list again.',b:'Do it for me',run:a=>{if(a.k.n<2)a.set('n',3);a.set('shared',false)},hold:1.5,ok:(s,k)=>!k.shared&&k.n>1&&s.err>.3,
   then:'A click that lands on another server ends at the login page. The code still works on your laptop, because there you have only one server.'},
  {t:'Turn it on again and break server A. Guess first: who gets logged out?',b:'Do it for me',run:a=>{if(a.k.n<2)a.set('n',3);a.set('shared',true);a.tr(350);a.down('a')},hold:2,ok:(s,k)=>k.shared&&s.N.a.down&&s.err<.01,
   then:'Nobody: the list isn’t in server A, so another server carries on. Servers like these are **stateless**, and you can add, restart or lose one at any time.',fix:['Repair it',a=>a.down('a',false),isDown('a')]},
  {t:'Now break the session store.',b:'Break it',run:a=>{if(!a.k.shared)a.set('shared',true);a.down('a',false);a.down('store')},hold:1,ok:s=>!!s.N.store&&s.N.store.down&&s.err>.9,
   then:'Everyone is logged out at once. You moved the list to one place, so that place needs a spare copy in real life.',fix:['Repair it',a=>a.down('store',false),isDown('store')]}],
 recap:{key:'Let the servers forget. Keep what matters in one place they all share.',cost:'Every request now asks the session store first, and nobody can use their account when it’s down.||Another way is a signed token (often a **JWT**): the browser carries who you are, and the server only checks the signature. That needs no store, but logging someone out early gets harder.',
  words:[['Session','one visitor’s time on your site, from logging in to logging out'],['Session id','the long random number that stands for it'],['Cookie','a small note the browser keeps and sends with every request'],['Stateless','keeps nothing between two requests'],['401','the answer for “I don’t know who you are”']],
  real:'Redis is a common session store. In the cookie, `httpOnly` hides the number from scripts on the page, and `secure` sends it only over an encrypted connection. For the passwords, use a hash made for that, such as Argon2id.'}},

{t:'Find it fast',stat:'both',star:['idx','tbl'],full:['web','Web app fundamentals'],k:{ix:true,rows:1e7,more:0},
 scene:(k,st)=>{const tr=st==='try';
  return {traffic:400,entry:[['u',1]],hook:(s,dt)=>{
    const f=s.f,t=s.N.tbl,a=s.N.app,x=s.N.idx,ix=!tr&&k.ix&&!x.down;f.rows=tr?Math.min(k.old?1e7:1e3,(f.rows||1e3)*(k.old?1+dt*3:1)):k.rows;
    const w=f.sale?.8:.05,read=ix?.8:Math.max(.5,f.rows/1e4),write=.4*(1+(ix?1:0)+(tr?0:k.more)),ms=(1-w)*read+w*write; // how long 8 cores need for one question
    t.capMul=(f.big?8:1)/ms;t.latMul=ms;t.note=t.util>1?'':`${ROWS(f.rows)} rows`;a.split=ix?{idx:1-w,tbl:w}:{idx:0,tbl:1};if(x){x.note=k.ix?'':'missing';x.flag=!k.ix;x.say=!k.ix?'There’s no index, so the database reads the whole table.':x.down?'Broken, so the database reads the whole table again.':''}},
   nodes:[nd('u','users',tr?-8.5:-10.5,0,[['app',1]]),nd('app','app',tr?-1.5:-4,0,[...(tr?[]:[['idx',.95]]),['tbl',1]],{label:'Servers',n:8}),
    ...(tr?[]:[nd('idx','int',3,-4,[['tbl',1]],{label:'Index',obj:'lens',like:['the index at the back of a book','Look up one word and it gives you the pages, so you don’t read the whole book.'],k:'data',cap:1e6,lat:.5,what:'A sorted list of all customer numbers. Next to each one it says where that customer’s orders are.'})]),
    nd('tbl','db',tr?6.5:8.5,tr?0:1.5,[],{label:'Orders table',obj:'cabinet',like:['a filing cabinet','Every order is one sheet of paper. Without an index, you leaf through all of them.'],cap:8000,lat:1,what:'All orders, one row each, in the order they came in. It’s part of the database, like the index.'})]}},
 steps:[
  {go:'app>idx',say:'make an index',t:'This runs once, when you set up the shop. It asks the database for an **index** on the customer number.'},
  {at:'idx',t:'The index is a second, sorted list. Next to each customer number it says where that customer’s orders are.',v:'7: rows 812, 5204 and 9377'},
  {go:'u>app',say:'my orders?',t:'Ana is customer 7, and she opens “My orders”.',v:'customer = 7'},
  {go:'app>idx',say:'orders of customer 7?',t:'The question is written in **SQL**, the language of databases: give me all orders of this customer. The 7 goes where it says `$1`.'},
  {at:'idx',say:'orders of customer 7?',t:'The list is sorted, so the database jumps through it, as you do in a dictionary. It needs about 4 looks to find one customer among 10 million rows.'},
  {go:'idx>tbl',say:'rows 812, 5204, 9377',t:'Now it knows where to look, and fetches only those three.'},
  {go:'tbl>app',say:'3 orders',t:'Three rows read instead of ten million.'},
  {go:'app>u',say:'3 orders',t:'Ana sees her orders in a few milliseconds, however big the shop gets.'},
  {go:'app>tbl>idx',say:'a new order',t:'The price you pay: every new order also has to be added to the index, so saving takes a little longer.'}],
 say:'The index is one line. Take it out and see what it was doing.',
 knobs:[{id:'ix',label:'Index on the customer number',sw:1},{id:'rows',label:'Orders in the table',vals:[1e3,1e5,1e7],show:v=>ROWS(v)},{id:'more',label:'Other indexes',vals:[0,4,8]}],
 tasks:[{t:'Turn the index off while the table has 10 million rows.',b:'Do it for me',run:a=>{a.set('rows',1e7);a.set('ix',false)},hold:1,ok:(s,k)=>!k.ix&&k.rows===1e7&&s.N.tbl.util>1,
   then:'Back to reading everything, for everyone. One line of code makes all this difference.'},
  {t:'Leave it off, and go back to 1,000 orders.',b:'Do it for me',run:a=>{a.set('ix',false);a.set('rows',1e3);a.tr(400)},hold:1,ok:(s,k)=>!k.ix&&k.rows===1e3&&s.err<.01,
   then:'Without an index, and nobody notices. That’s the trap: it’s fine on the first day, and gets slow just when the shop is a success.'},
  {t:'Index on, 10 million orders, and 8 other indexes “just in case”. Then start the sale: 2,400 new orders a second.',b:'Do it for me',run:a=>{a.set('ix',true);a.set('rows',1e7);a.set('more',8);a.s.f.sale=1;a.tr(3000)},hold:1.5,ok:(s,k)=>k.ix&&k.rows===1e7&&k.more===8&&s.f.sale&&s.N.tbl.util>1,also:['Only start the sale',a=>{a.s.f.sale=1;a.tr(3000)}],
   then:'Every new order goes into the table and into all 9 indexes, so now saving is the slow part. Make an index for a question you really ask, not for every column.',fix:['Drop the 8 others',a=>a.set('more',0),(s,k)=>k.more>0]}],
 recap:{key:'Don’t read everything to find one thing. Keep a sorted list of where things are.',cost:'An index takes space, and every new row has to be added to it. So you make a few, for the questions you ask most.',
  words:[['Row','one entry in a table, such as one order'],['Index','a sorted list that says where each row is'],['Full scan','reading the whole table to find a few rows'],['SQL','the language you ask most databases questions in']],
  real:'Put `EXPLAIN` in front of a question and the database tells you how it will search. In PostgreSQL, “Seq Scan” on a big table means it reads everything.'}},

{t:'Too many requests',star:['gate','cnt'],full:['rides','Ride hailing, Uber-style'],k:{max:100},
 scene:(k,st)=>{const tr=st==='try';
  return {traffic:300,entry:[['u',1],['bot',0,4000]],hook:s=>{
    const f=s.f,{u,bot,gate,cnt}=s.N,on=!tr||f.bot,many=f.many?5000:1,each=4000*60/many; // requests a minute from one address
    s.mul.bot=on?1:0;bot.note=!on?'asleep':many>1?'5,000 computers':'';
    // Visitors ask for 12 things a minute on average; a few ask for a lot more. L: the share of their requests above the limit.
    if(gate){gate.say=cnt.down?'It can’t count without its counters, so every request ends in an error.':'';gate.ins.find(e=>e.a===u).no=cnt.down?0:Math.exp(-k.max/12);gate.ins.find(e=>e.a===bot).no=cnt.down?0:1-Math.min(1,k.max/each)}},
   nodes:[nd('u','users',tr?-8:-10.5,tr?3.4:3.6,[[tr?'app':'gate',1]]),
    nd('bot','users',tr?-8:-10.5,tr?-4:-4.2,[[tr?'app':'gate',1]],{label:'A script',obj:'robot',like:['a wind-up robot','It never gets tired, and it never reads the page.'],k:'ext',what:'A program that asks for pages by itself. Some are useful, some are broken, and some want to do harm.'}),
    ...(tr?[]:[nd('gate','int',-3.5,-.3,[['cnt',1],['app',1]],{label:'Rate limiter',serial:1,obj:'gate',like:['a gate with a guard','Everyone may come in, but not a hundred times a minute.'],k:'edge',cap:1e5,lat:1,first:'cnt',what:'Counts how often each visitor comes, and turns away anyone who comes too often.'}),
     nd('cnt','cache',1.5,5.6,[],{label:'Counters',obj:'clip',like:['a guard’s tally sheet','One line per visitor, wiped clean every minute.'],hit:null,bypass:false,cap:1e5,what:'A cache with one counter per visitor. All servers share it, so they count together.'})]),
    nd('app','app',tr?0:3.5,tr?0:-.3,[['db',1]],{label:'Servers',n:2}),nd('db','db',tr?7.5:10,tr?0:-.3,[],{cap:5000})]}},
 steps:[
  {go:'u>gate',say:'the mug, please',t:'Every request now passes through this function first. Code that stands in front of the rest is called **middleware**.'},
  {at:'gate',say:'the mug, please',t:'Who is asking? We go by the **IP address**, the number of someone’s internet connection.',v:'key = "hits:203.0.113.7"'},
  {go:'gate>cnt',say:'+1 for 203.0.113.7',t:'Add 1 to this visitor’s counter. It lives in a shared cache, so that all servers count together.'},
  {go:'cnt>gate',say:'1',t:'It’s their first request this minute.',v:'hits = 1'},
  {go:'gate>cnt',say:'forget it in 60 s',t:'So start the clock. After 60 seconds this counter disappears, and counting starts again.'},
  {at:'gate',say:'the mug, please',t:'More than 100? No.',v:'1 > 100 is false'},
  {go:'gate>app',say:'the mug, please',t:'Then let it through, to the normal code of the shop.'},
  {go:'bot>gate',say:'the mug! the mug!',t:'Here comes the script, for the 101st time this minute.'},
  {go:'gate>cnt',say:'+1 for 198.51.100.9',t:'It has another address, so it has its own counter.',v:'hits = 101'},
  {go:'gate>bot',say:'429: too many',bad:1,t:'That’s too many. **429** means “too many requests, try again later”, and the shop never even sees this one.'}],
 say:'How often may one address ask? Change the number and watch both visitors.',
 knobs:[{id:'max',label:'Requests a minute',vals:[10,100,1000,1e9],show:v=>v>1e8?'any':v}],
 tasks:[{t:'Take the limit away.',b:'Do it for me',run:a=>{a.s.f.many=0;a.set('max',1e9)},hold:1.5,ok:(s,k)=>k.max>1e8&&s.err>.5,
   then:'The script gets in again, and your visitors pay for it.'},
  {t:'Now be very strict: 10 a minute.',b:'Do it for me',run:a=>{a.s.f.many=0;a.set('max',10)},hold:1.5,ok:(s,k)=>k.max===10&&!s.f.many&&s.err>.2,
   then:'The script is stopped, but so are your best customers. Opening a few pages quickly takes more than 10 requests.||People who share one connection, such as a school or an office, often share one IP address too. So leave plenty of room.'},
  {t:'Set it to 100. Then let 5,000 computers attack at the same time.',b:'Do it for me',run:a=>{a.set('max',100);a.s.f.many=1},also:['Only start the attack',a=>{a.s.f.many=1}],hold:1.5,ok:(s,k)=>k.max===100&&s.f.many&&s.err>.5,
   then:'Each of them stays under the limit, so nobody is stopped. That’s a **DDoS attack**, and it takes a CDN or cloud provider, big enough to absorb it, to stop one.',fix:['End the attack',a=>{a.s.f.many=0},s=>!!s.f.many]}],
 recap:{key:'Decide how much one visitor may ask for, and say no early.',cost:'A limit that’s too low annoys real people, and one that’s too high stops nobody. Start generous, and look at who gets refused.',
  words:[['Rate limiting','only so many requests per visitor per minute'],['Middleware','code that every request passes through first'],['IP address','the number of an internet connection'],['429','the answer for “too many requests”'],['DDoS','an attack from thousands of computers at once']],
  real:'Counting and starting the clock should be one step. Otherwise, a program that stops right in between leaves a counter that never disappears. And behind a load balancer, everyone seems to have the load balancer’s address: you have to tell your server to use the one it passes along.'}}
];
