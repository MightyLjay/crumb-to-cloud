/* ---------- Inside a server, per language (Explore) ---------- */
// How a program helps many visitors at once differs per language, so each has its own model. The first three experiments are
// the same everywhere, to compare: a slow service, a heavy calculation, a crash. The fourth belongs to the language.
// seats: how many visitors can wait at the same time (left out: waiting takes no place). hog: what is left of a worker while one request hogs it.
// back: seconds until it starts again. tools: framework, background jobs, database. fit: one line for the comparison.
const CREW=['a kitchen with four quick cooks','One per stove. While an order simmers, its slip goes on the pile and the cook takes the next one.'];
const PILE=['a pile of order slips','Every visitor who waits is one slip of paper. Slips take hardly any room, so thousands can wait.'];
const ONE='An error usually ends only one request. But when the whole program stops, for example because memory runs out, everybody is cut off until it starts again, here after 5 seconds. So real shops run several copies.';
// whole: it's a piece of the program itself, so it can't break on its own.
const part=(id,obj,k,label,x,z,o,like,what,more)=>({id,t:'int',obj,k,sh:'hex',label,x,z,o,like,what,...more});
const reviews=(x,z)=>nd('rev','ext',x,z,[],{cap:1e6});
const slow=s=>{s.N.rev.latMul=50},hog=(n,left,note)=>{n.hog=left;n.note=note;n.flag=true};
// A few threads share the work, and whoever waits is put aside.
const tasks=(door,doorWhat,crew,crewWhat,pile,pileWhat)=>()=>[nd('u','users',-12,0,[['door',1]]),
 part('door','desk','edge',door,-6,0,[['run',1]],['a reception desk','Writes each order on a slip and puts it where a cook can take it.'],doorWhat),
 part('run','cook','compute',crew,.5,0,[['rev',1],['wait',1,'a']],CREW,crewWhat,{cap:2400,lat:2,work:1,back:5}),
 reviews(7,-4.6),part('wait','papers','data',pile,7,4.6,[],PILE,pileWhat,{whole:1})];
// Copies of the whole program, side by side.
const copies=(door,doorWhat,name,like,what,more)=>()=>[nd('u','users',-12,0,[['door',1]]),
 part('door','desk','edge',door,-6,0,['w1','w2','w3','w4'].map(i=>[i,.25]),['a host at the door','Shows each visitor to a kitchen with room, and opens a new one when one closes.'],doorWhat),
 ...[1,2,3,4].map(i=>part('w'+i,'cook','compute',`${name} ${i}`,.8,(i-2.5)*4.8,[['rev',1]],like,what,{cap:600,lat:2,work:1,back:4,...more})),reviews(7.5,0)];
const LOOP={title:'one worker that never stands still',
 nodes:()=>[nd('u','users',-9.5,0,[['run',1]]),
  part('run','cook','compute','Event loop',-2.5,0,[['rev',1],['help',.1],['wait',1,'a']],['one cook with many pans','They put a pan on the stove and start the next order while it cooks. But while they chop, nothing else moves.'],'One worker that runs all your code, a small piece at a time. While an answer is on its way, it helps the next visitor.',{sh:'blade',cap:600,lat:2,work:1,back:5}),
  reviews(5,-5.4),
  part('help','forklift','async','Helpers',6.5,.2,[],['helpers in the storeroom','They fetch and carry, so the cook can stay at the stove.'],'Four extra workers inside Node.js, for things like reading files and encryption. Your own code doesn’t run here.',{lat:5}),
  part('wait','papers','data','Waiting visitors',4,5.6,[],PILE,'The visitors whose answer is still on its way. When it comes in, the loop carries on where it left off.',{whole:1})],
 flow:['The loop runs your code until it has to wait for something.','It notes down who is waiting, and takes the next request.','When an answer comes in, it carries on where that visitor left off.'],
 slow:'Reviews take 4 seconds, but nobody is turned away. About 400 visitors wait, and the loop keeps taking new ones. This is what Node.js is good at.',
 heavy:['The only worker is busy calculating, so everybody waits until it’s done. Real projects move such work to a queue (lesson 6) or to a “worker thread”.',s=>hog(s.N.run,.04,'calculating')],
 crash:['The program stops, and there’s only one, so nobody gets an answer. In Node.js, one error that nobody catches is enough for that. It starts again, here after 5 seconds. So real shops run several copies.',s=>{s.N.run.down=true}],
 own:['Start four copies','Four copies share the work, so a crash takes out only a quarter. That’s one per processor core, which is what tools like PM2 do. Now 1,500 requests a second fit.',s=>{s.N.run.n=4;setTraffic(1500)}]};
const TASKFLOW=['Every request becomes a small task.','A thread runs it until it has to wait, then puts it aside.','When the answer is in, any free thread picks the task up again.'];
const fourSeats=s=>{s.N.run.seats=4};
const RUN={
js:{...LOOP,sum:'One worker does everything, and it never stands still while it waits.||Node.js runs your code in a single thread, the event loop. Waiting for a database or another service costs it almost nothing, so one small server can hold thousands of visitors. To use more processor cores, you start more copies.',
 tools:['Express, NestJS','BullMQ','Prisma, Drizzle'],fit:'One worker, thousands of waiting visitors. It’s also the language of every web page.'},
ts:{...LOOP,sum:'TypeScript is turned into JavaScript before it runs, so it works the same way: one worker that never stands still.||Node.js runs your code in a single thread, the event loop. Waiting for a database or another service costs it almost nothing, so one small server can hold thousands of visitors. To use more processor cores, you start more copies.',
 tools:['Express, NestJS','BullMQ','Prisma, Drizzle'],fit:'Runs like JavaScript, and points out many mistakes while you type.'},
py:{sum:'Several copies of your program run side by side, each with one worker.||Python normally runs one piece of code at a time in each program. So you start about one copy per processor core. With “async”, each copy can still wait for many answers at once.',
 nodes:copies('Uvicorn','The program that runs your FastAPI code. It starts the workers, lets them share one door, and replaces any that crash.','Worker',['a small kitchen with one cook','Every kitchen has its own stove and fridge, so trouble in one doesn’t touch the others.'],'A complete copy of your program. It runs one piece of Python at a time, and puts visitors aside while they wait.',{trade:'Every copy needs its own memory. Newer versions of Python can be built to run several pieces at once, but most servers don’t use that yet.'}),
 flow:['All copies share one door, and one with room takes the request.','It runs your code. At every “await” it helps somebody else.','If a copy crashes, a new one is started.'],
 slow:'Reviews take 4 seconds, but nobody is turned away. At every “await”, a worker puts the visitor aside and helps the next one.',
 heavy:['Worker 1 is stuck calculating, and everyone it was helping has to wait. The other three carry on.',s=>hog(s.N.w1,.01,'calculating')],
 crash:['Only the visitors of worker 1 notice. The other three carry on, and a new worker 1 starts after a few seconds.',s=>{s.N.w1.down=true}],
 own:['Forget one “await”','Now each worker stands still while it waits, so four workers help just four visitors at a time. It’s an easy mistake to make in async Python.',s=>{for(const i of '1234')s.N['w'+i].seats=1}],
 tools:['FastAPI, Django','Celery','SQLAlchemy'],fit:'Several copies side by side. The first choice for data and AI.'},
java:{sum:'One big program with 200 workers, and each worker stays with one visitor.||The workers are called threads. They share the same memory and use all processor cores. Since Java 21 there are also virtual threads, which cost almost nothing while they wait.',
 nodes:()=>[nd('u','users',-12,0,[['door',1]]),
  part('door','desk','edge','Tomcat',-6,0,[['run',1]],['a head waiter','Takes each visitor to a cook who is free, and asks the rest to wait at the door.'],'The part of Spring Boot that accepts requests and gives each one a thread.'),
  part('run','cook','compute','Threads (200)',.5,0,[['rev',1],['mem',1]],['a big kitchen with 200 cooks','Each cook stays with one order from start to finish, even while it only simmers.'],'A thread is a worker inside your program. Each of the 200 helps one visitor at a time.',{cap:2400,lat:2,work:1,seats:200,back:5}),
  reviews(7,-4.6),
  part('mem','fridge','data','Shared memory',7,4.6,[],['one fridge for the whole kitchen','Handy, because everyone can use it. But two cooks shouldn’t change the same dish at once.'],'All threads use the same memory. Now and then they pause for a moment while unused things are cleared out: garbage collection.',{lat:.01})],
 flow:['Tomcat takes the request and gives it a thread.','That thread runs your code, and waits whenever the code waits.','Once the answer is sent, the thread is free for the next visitor.'],
 slow:'Each visitor now keeps a thread busy for 4 seconds. The 200 threads are soon all taken, and new visitors are turned away.',
 heavy:['One thread keeps one of the four processor cores busy. The other cores carry on, and hardly anyone notices.',s=>hog(s.N.run,.75,'1 of 4 cores busy')],
 crash:['An error in one request only ends that request. But when the program runs out of memory, all threads stop with it, here for 5 seconds. So real shops run several copies.',s=>{s.N.run.down=true}],
 own:['Switch on virtual threads','Reviews are slow again, but a virtual thread costs almost nothing while it waits, so everyone gets in. It’s one setting, from Java 21.',s=>{s.N.run.seats=1e6;slow(s)}],
 tools:['Spring Boot, Quarkus','RabbitMQ, Kafka','Hibernate'],fit:'One worker per visitor. Common in banks and other large companies.'},
kt:{sum:'A few workers do everything, and visitors who are waiting get put aside.||Kotlin runs on the same engine as Java, the JVM. Its coroutines are tiny tasks, and thousands of them share one thread per processor core.',
 nodes:tasks('Netty','The part of Ktor that accepts requests and turns each one into a coroutine.','Threads (4)','One worker per processor core. Each runs a coroutine until it has to wait, then takes the next.','Waiting coroutines','A coroutine is a task that can be put aside and picked up again. These are waiting for an answer.'),
 flow:TASKFLOW,
 slow:'Reviews take 4 seconds, but nobody is turned away. About 400 coroutines wait on the pile, and the threads keep going.',
 heavy:['One of the four threads is busy calculating. The other three take over the rest.',s=>hog(s.N.run,.75,'1 of 4 busy')],
 crash:[ONE,s=>{s.N.run.down=true}],
 own:['Use an old Java library','Many of them hold on to the thread while they wait, so four threads help just four visitors at a time. Kotlin has a bigger pool for such code, called Dispatchers.IO.',fourSeats],
 tools:['Ktor, Spring Boot','RabbitMQ, Kafka','Exposed'],fit:'Java’s engine with lighter tasks. Also the main language for Android apps.'},
cs:{sum:'A few workers do everything, and visitors who are waiting get put aside.||With async and await, a thread goes back to the thread pool while an answer is on its way. When all threads are busy, .NET adds more, but only slowly.',
 nodes:tasks('Kestrel','The web server inside ASP.NET Core. It accepts requests and starts a task for each.','Thread pool','A thread is a worker inside your program. The pool starts with about one per processor core.','Waiting tasks','At every “await” a task is put aside here, and its thread helps somebody else.'),
 flow:TASKFLOW,
 slow:'Reviews take 4 seconds, but nobody is turned away. About 400 tasks wait on the pile, and the threads keep going.',
 heavy:['One thread is busy calculating, on one of the four processor cores. The others carry on.',s=>hog(s.N.run,.75,'1 of 4 cores busy')],
 crash:[ONE,s=>{s.N.run.down=true}],
 own:['Write “.Result” instead of “await”','Reviews are slow again, and now a thread stands still for every visitor who waits. .NET does add threads, but far too slowly. This is called thread pool starvation.',s=>{fourSeats(s);s.f.hire=4;slow(s)}],
 tools:['ASP.NET Core','Hangfire','Entity Framework Core'],fit:'A few workers that never stand still. Common in companies that use Microsoft, and in Unity games.'},
go:{sum:'Every visitor gets their own tiny worker, as many as it takes.||Those workers are called goroutines, and each starts with just a few kilobytes of memory. Go spreads them over one thread per processor core, and puts the ones that wait aside.',
 nodes:tasks('net/http','The web server in Go’s own library. It starts a goroutine for every request.','Threads (4)','One per processor core. Go moves the goroutines between them, so you don’t have to think about it.','Waiting goroutines','A goroutine is a very light worker. These are waiting for an answer, and use only a little memory.'),
 flow:['Every request gets its own goroutine.','It runs on one of the threads until it has to wait.','Go puts it aside, and wakes it up when the answer is in.'],
 slow:'Reviews take 4 seconds, but nobody is turned away. About 400 goroutines wait, and each takes only a few kilobytes.',
 heavy:['One of the four threads is busy calculating. Go moves the other goroutines to the rest, so nobody is stuck behind it.',s=>hog(s.N.run,.75,'1 of 4 busy')],
 crash:[ONE,s=>{s.N.run.down=true}],
 own:['Let everybody in','Go never says no. Reviews are slow and 1,500 requests a second come in, so 6,000 goroutines pile up. If the reviews get slower still, the pile grows until memory runs out. A timeout (lesson 7) keeps it small.',s=>{slow(s);setTraffic(1500)}],
 tools:['net/http, Gin','Asynq','pgx, GORM'],fit:'A tiny worker per visitor. Made for servers: Docker and Kubernetes are written in it.'},
php:{sum:'Every request starts with a clean slate, and at the end PHP forgets everything.||A web server, NGINX, passes each request to one of a fixed number of PHP processes. They share nothing, so one that goes wrong can’t harm the others. What must be remembered goes into a session store or a database.',
 nodes:()=>[nd('u','users',-12,0,[['door',1]]),
  part('door','desk','edge','NGINX',-6,0,[['run',1]],['a reception desk','Answers simple questions itself, and sends the rest to a stall that’s free.'],'The web server in front. It sends photos and other files itself, and passes everything else to PHP.'),
  part('run','stall','compute','PHP workers (20)',.5,0,[['rev',1],['ses',.4]],['a food stall that’s cleaned after every customer','One customer’s mess never bothers the next. But it serves one at a time.'],'Twenty copies of PHP. Each helps one visitor, then forgets everything and starts clean.',{cap:2400,lat:2,work:1,seats:20,back:5}),
  reviews(7,-4.6),
  part('ses','lockers','data','Session store',7,4.6,[],['lockers at a swimming pool','The stall forgets you, so your things wait here under your number.'],'Remembers who is logged in, because PHP itself forgets after every request. Often this is Redis.')],
 flow:['NGINX takes the request and passes it to a free PHP worker.','The worker starts clean, runs your file and answers.','Then it forgets everything, and takes the next request.'],
 slow:'Twenty workers, 4 seconds each: soon all are busy, and new visitors get an error page from NGINX.',
 heavy:['One of the twenty workers is busy calculating. The others carry on, and hardly anyone notices.',s=>hog(s.N.run,.95,'1 of 20 busy')],
 crash:['One visitor gets an error, and that worker is replaced. They share nothing, so the other nineteen don’t even notice.',s=>hog(s.N.run,.95,'replacing 1 of 20')],
 own:['Lose the session store','Who is logged in was kept here, because PHP itself forgets. Everybody who was logged in is now a stranger.',s=>{s.N.ses.down=true}],
 tools:['Laravel, Symfony','Laravel queues','Eloquent'],fit:'A clean start for every request. Easy to host, and WordPress runs on it.'},
rb:{sum:'A few copies of your program, each with a few workers.||The server is called Puma. Every copy has some threads, but only one of them runs Ruby code at a time. The others can wait for answers meanwhile. More copies use more processor cores, and more memory.',
 nodes:copies('Puma','The program that runs your Rails code. It starts the processes, lets them share one door, and replaces any that crash.','Process',['a small kitchen with three cooks and one stove','All three take orders, but only one can cook at a time.'],'A copy of your program with three threads, and each thread helps one visitor. Only one of them runs Ruby code at a time.',{seats:3}),
 flow:['All copies share one door, and one with a free thread takes the request.','That thread runs your code, and waits whenever the code waits.','If a copy crashes, Puma starts a new one.'],
 slow:'Four processes with three threads each: twelve visitors fill the whole server, and the rest are turned away.',
 heavy:['The three threads of process 1 take turns, so its other visitors get slow. The other three processes carry on.',s=>hog(s.N.w1,.15,'calculating')],
 crash:['Only the visitors of process 1 notice. The other three carry on, and Puma starts a new one after a few seconds.',s=>{s.N.w1.down=true}],
 own:['Give each process ten threads','More visitors can wait at the same time, so 200 requests a second fit now. It doesn’t help with calculations, because only one thread runs Ruby code at a time.',s=>{for(const i of '1234')s.N['w'+i].seats=10;setTraffic(200)}],
 tools:['Ruby on Rails','Sidekiq, Solid Queue','Active Record'],fit:'A few copies with a few workers. Quick for a first version: GitHub and Shopify grew up on it.'},
rs:{sum:'A few workers do everything, visitors who wait are put aside, and there are no cleaning breaks.||Tokio runs your tasks on one thread per processor core. Rust works out beforehand when memory can be freed, so it never has to stop and clear it out. Most other languages do, and call it garbage collection.',
 nodes:tasks('Axum','The library that accepts requests and starts a task for each.','Threads (4)','One worker per processor core, run by Tokio. Each works on a task until it has to wait, then takes the next.','Waiting tasks','At every “.await” a task is put aside here. It takes very little memory.'),
 flow:TASKFLOW,
 slow:'Reviews take 4 seconds, but nobody is turned away. About 400 tasks wait on the pile, and each takes very little memory.',
 heavy:['One of the four threads is busy calculating. The other three take over the rest.',s=>hog(s.N.run,.75,'1 of 4 busy')],
 crash:['Rust finds many mistakes before the program even starts, and an error in one task ends only that task. But it can still run out of memory, and then everything stops until it starts again, here after 5 seconds.',s=>{s.N.run.down=true}],
 own:['Use a library that isn’t async','It holds on to the thread while it waits, so four threads help just four visitors at a time. Tokio has a separate pool for such code, called spawn_blocking.',fourSeats],
 tools:['Axum, Actix Web','RabbitMQ, Redis','SQLx, Diesel'],fit:'A few workers and no cleaning breaks. For when speed and memory matter most, but hard as a first language.'}
};
let lang='js';
const runHook=(s,dt)=>{
 const N=s.N,wait=N.rev.E/1000+.002,W=[N.w1,N.w2,N.w3,N.w4].filter(Boolean);
 for(const n of s.nodes){
  if(n.d.work){if(n.seats&&s.f.hire)n.seats+=dt*s.f.hire;const seats=n.seats||n.d.seats;n.capMul=(n.hog||1)*(seats?Math.min(1,seats/wait/n.cap):1)}
  if(n.d.back){n.fo=n.down?(n.fo||0)+dt:0;if(n.fo>n.d.back){n.down=false;n.fo=0;log(`${n.name} started again`)}}
 }
 if(W.length){const w=W.map(n=>n.down?0:n.hog?.3:1),all=w.reduce((a,b)=>a+b)||1;N.door.split=Object.fromEntries(W.map((n,i)=>[n.id,w[i]/all]))}
 if(N.wait){const c=Math.round(N.run.served*N.rev.E/1000);N.wait.flag=c>99;N.wait.note=c>99?fmt(c):'';N.wait.say=c>99?`${fmt(c)} visitors are waiting for their answer.`:''}
};
const wordList=rows=>`<dl>${rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
Object.defineProperty(SC,'server',{get(){const r=RUN[lang],name=LANGS[lang].name;return {title:`Inside a ${name} server`,traffic:100,sum:r.sum,flow:r.flow,nodes:r.nodes(),entry:[['u',1]],hook:runHook,
 key:'The letters are requests. Green ones are put aside while they wait, and red ones get no answer.',
 hint:'Run a test, then switch the language above and compare.',
 exps:[{t:'A slow service',d:r.slow,run:slow},{t:'One heavy calculation',d:r.heavy[0],run:r.heavy[1]},{t:'A crash',d:r.crash[0],run:r.crash[1]},{t:r.own[0],d:r.own[1],run:r.own[2]}],
 folds:[['tools',`${name} tools you’ll meet`,wordList(['Framework','Background jobs','Database'].map((x,i)=>[x,r.tools[i]]))],['cmp','Compare the languages',wordList(Object.keys(RUN).map(id=>[LANGS[id].name,RUN[id].fit]))]]}}});
