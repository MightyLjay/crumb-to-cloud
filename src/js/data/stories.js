/* ---------- Stories: the first part of every lesson ---------- */
// One short sentence and one button at a time. The model shows the rest.
// A beat: say (the sentence), and what the model looks like from here on. What an earlier beat or button did stays, until `as` puts another scene on the floor.
//   as    which scene of the lesson: 'try' is the shop before the fix, 'change' the one after it
//   only  the parts that are there already; k, tr, f, n: knobs, traffic, flags, and values of a part; down and up: what breaks, what is repaired
//   walk  one big letter that shows the way, again and again: ['from>to', the words on it, 1 when it's an answer, 2 when it's bad news]. The traffic stands still meanwhile.
//   act   a button that changes something: t its text, ic its picture, on the part it's about (you can tap that part too), then the sentence for what happens
//   clock shows how long it takes to buy a mug, instead of the faces
//   pick  a few of those to choose from; ok marks the one that solves it, and no is what the others say
// The last beat has no sentence of its own: it shows the key of the recap.
const STORIES=[
[ // 1 One server
 {only:['u'],say:'These people want to buy something in your online shop.'},
 {only:['u','app'],say:'This cook is your **server**: a computer that answers everyone.',walk:[['u>app','A mug, please!'],['app>u','Here you go',1]]},
 {say:'This safe is the **database**. It remembers everything in your shop.',walk:[['u>app','What’s the price?'],['app>db','Price of the mug?'],['db>app','9 coins',1],['app>u','9 coins',1]]},
 {say:'Every letter is someone asking for something. Everyone gets an answer.',act:{t:'Send a crowd',ic:'crowd',on:'u',tr:900,then:'Too many! The server can’t keep up, and people get no answer.'}},
 {say:'Would a bigger database help?',act:{t:'Make it bigger',ic:'plus',on:'db',n:{db:{cap:6000}},then:'No. The server is still full. The busiest part is the **bottleneck**.'}},
 {}],
[ // 2 More servers
 {tr:900,say:'Your shop is popular now. One server can’t answer everyone.',act:{t:'Buy a bigger one',ic:'plus',on:'app',n:{app:{capMul:2.2}},then:'That works! But one day there’s no bigger one to buy.'}},
 {say:'And what if this one breaks?',act:{t:'Break it',ic:'bolt',on:'app',down:['app'],then:'No server, no shop. Everybody leaves.'}},
 {as:'change',k:{n:3},say:'Better: three servers. The toll booth shares the work: a **load balancer**.'},
 {say:'Now one of them breaks.',act:{t:'Break server B',ic:'bolt',on:'b',down:['b'],then:'Nobody noticed. The other two do its work.'}},
 {up:['b'],tr:1800,say:'An even bigger crowd! Everything is full again.',act:{t:'Add a server',ic:'plus',on:'lb',k:{n:4},then:'More people? Just add one more server.'}},
 {}],
[ // 3 Stop asking twice
 {say:'Everyone asks about the same mug. The server walks to the database every time.',walk:[['u>app','The mug?'],['app>db','The mug?'],['db>app','9 coins',1],['app>u','9 coins',1]]},
 {say:'That’s fine, until more people come.',act:{t:'Send a crowd',ic:'crowd',on:'u',tr:2300,then:'Now the database is full. It answers the same question all day.'}},
 {say:'What if the server kept a copy of the answer close by?',act:{t:'Add a fridge',ic:'plus',on:'app',as:'change',then:'This fridge is a **cache**. Most answers come from here now.'}},
 {say:'Look in the fridge first. That’s much faster than the database.',walk:[['u>app','The mug?'],['app>cache','The mug?'],['cache>app','9 coins',1],['app>u','9 coins',1]]},
 {say:'Now you change the price of the mug from 9 to 12 coins.',act:{t:'Change the price',ic:'swap',on:'db',f:{old:60},walk:[['u>app','The mug?'],['app>cache','The mug?'],['cache>app','Still 9 coins',2],['app>u','9 coins',2]],then:'The fridge still says 9! A copy can be out of date.'}},
 {}],
[ // 4 Closer to the visitor
 {say:'This visitor lives far away. Every photo comes by truck, across an ocean.',walk:[['u>road>app','A photo, please'],['app>ph','The photo?'],['ph>app','Here',1],['app>road>u','The photo',1]]},
 {say:'The clock at the top shows how long they wait. Let’s speed up the servers.',act:{t:'Make them 2× faster',ic:'plus',on:'app',n:{app:{capMul:2,latMul:.5}},then:'Still slow. It’s the long road that takes the time.'}},
 {say:'So bring the photos closer to them.',act:{t:'Put a machine in their city',ic:'plus',on:'u',as:'change',then:'This machine is a **CDN**. It keeps copies of your photos nearby.'}},
 {say:'Now the photo is just around the corner.',walk:[['u>cdn','A photo, please'],['cdn>u','Here you go',1]]},
 {say:'What if the machine kept no copies?',act:{t:'Empty the machine',ic:'minus',on:'cdn',k:{age:0},then:'Every photo takes the long road again.'}},
 {k:{age:3600}}],
[ // 5 Copies of the database
 {tr:1900,say:'Everyone wants to see their own orders. The database can’t keep up.',act:{t:'Copy the database',ic:'plus',on:'db',as:'change',k:{r:2},then:'These shelves are copies: **replicas**. Now many people can read at once.'}},
 {tr:4000,say:'Even more people come to read.',act:{t:'Add two copies',ic:'plus',on:'rep',k:{r:4},then:'More readers? Add more copies.'}},
 {say:'Now a big sale starts. People don’t read, they buy.',act:{t:'Start the sale',ic:'crowd',on:'u',f:{w:.6},walk:[['u>app','I’ll buy a mug!'],['app>db','A new order']],then:'Copies don’t help here. New orders all go to the one original.'}},
 {f:{w:.1}}],
[ // 6 Do it later
 {say:'Someone buys a mug. The server saves the order and sends a thank-you email.',walk:[['u>app','I’ll buy a mug!'],['app>db','Save the order'],['db>app','Saved',1],['app>mail','Send the email'],['mail>app','…sent, finally',1],['app>u','Thank you!',1]]},
 {say:'That email takes almost a second, and every customer has to wait for it.',act:{t:'Break the email',ic:'bolt',on:'mail',down:['mail'],then:'Now nobody can buy a mug, just because of an email!'}},
 {up:['mail'],say:'The order is urgent. The email isn’t.',act:{t:'Do the email later',ic:'plus',on:'app',as:'change',k:{later:true,w:2},then:'This belt is a **queue**. The email waits there, and the customer doesn’t.'}},
 {say:'A **worker** takes the emails off the belt, one by one.',walk:[['u>app','I’ll buy a mug!'],['app>q','An email to send'],['app>u','Thank you!',1],['q>wk>mail','An email to send']]},
 {say:'What if the workers go home?',act:{t:'Stop the workers',ic:'bolt',on:'wk',k:{w:0},down:['wk'],then:'Emails pile up on the belt, but customers still get their mug.'}},
 {k:{w:3},up:['wk']}],
[ // 7 When a helper gets slow
 {say:'Your page also shows reviews. Those come from another company.',walk:[['u>app','Show me the mug'],['app>rev','Any reviews?'],['rev>app','4 stars',1],['app>u','The mug, 4 stars',1]]},
 {say:'Today, that company is having a bad day.',act:{t:'Make it slow',ic:'clock',on:'rev',f:{slow:1},then:'Everyone waits for the reviews, and your whole shop gets stuck.'}},
 {say:'Don’t wait so long! How about 3 seconds at most?',act:{t:'Wait 3 seconds',ic:'clock',on:'app',as:'change',k:{t:3000},then:'Still stuck. For a computer, 3 seconds is very long.'}},
 {say:'Then much shorter.',act:{t:'Wait 0.3 seconds',ic:'clock',on:'app',k:{t:300},then:'It works! No reviews today, but the shop is open. That’s a **timeout**.'}},
 {}],
[ // 8 Split the data
 {say:'The biggest sale of the year! Every letter is a new order.',act:{t:'Copy the database',ic:'plus',on:'db',k:{rep:1},then:'Copies don’t help. Every new order still goes to the original.'}},
 {say:'So don’t copy it. Split it.',act:{t:'Split it in three',ic:'cut',on:'db',as:'change',k:{n:3},then:'Each database gets a part of the customers. That’s called a **shard**.'}},
 {say:'A simple rule says who belongs where. Ana is always in B, Ben always in A.',walk:[['u>app','An order from Ana'],['app>b','Ana? That’s B'],['u>app','An order from Ben'],['app>a','Ben? That’s A']]},
 {say:'Now a superstar opens a fan shop.',act:{t:'Let the fans in',ic:'crowd',on:'u',f:{hot:1},then:'All the fans land in shard A. It’s full, and the others are bored.'}},
 {f:{hot:0}}],
[ // 9 Grow your own shop
 {as:'change',say:'Your turn. This is your shop, on its first day.'},
 {tr:1200,say:'It’s getting busy! What do you add?',pick:[{t:'Servers',pic:'app',k:{srv:4,lb:1},ok:1,then:'Yes! The server was the busiest part, so it needed help.'},{t:'A cache',pic:'cache',k:{cache:1},then:'The database wasn’t the problem. Look what’s still red.'}]},
 {tr:5000,k:{srv:15},say:'You’re in the news! What’s red now, and what helps?',pick:[{t:'More servers',pic:'app',k:{srv:16},then:'The servers are fine. It’s the database that’s red.'},{t:'A cache',pic:'cache',k:{cache:1},ok:1,then:'Yes! The cache takes work away from the database.'}]},
 {clock:1,say:'Customers still have to wait for the email. What helps?',pick:[{t:'A CDN',pic:'cdn',k:{cdn:1},then:'That’s for photos. The emails still take their time.'},{t:'A queue',pic:'queue',k:{q:1},ok:1,then:'Yes! The emails wait on the belt, and nobody else does.'}]},
 {say:'Will your shop survive a crash?',act:{t:'Crash a server',ic:'bolt',on:'app',f:{crash:1},then:'Nobody noticed. You had servers to spare!'}},
 {f:{crash:0}}],
[ // 10 Stay logged in
 {say:'Ana logs in. The server writes her name on its own list.',walk:[['u>lb>a','I’m Ana!'],['a>db','Is that right?'],['db>a','Yes',1],['a>lb>u','Hello, Ana!',1]]},
 {say:'More people come, so you add servers, as you did before.',act:{t:'Add 2 servers',ic:'plus',on:'lb',k:{more:1},walk:[['u>lb>b','It’s me, Ana!'],['b>lb>u','Who are you?',2]],then:'Oh no. Server B has never heard of Ana, so she has to log in again.'}},
 {say:'The servers should share one list.',act:{t:'Add a shared list',ic:'plus',on:'lb',as:'change',k:{shared:true,n:3},then:'This board knows everyone who is logged in: the **session store**.'}},
 {say:'Now every server knows Ana.',walk:[['u>lb>b','It’s me, Ana!'],['b>store','Who is this?'],['store>b','It’s Ana',1],['b>lb>u','Hello, Ana!',1]]},
 {say:'What if a server breaks? Is Ana logged out?',act:{t:'Break server A',ic:'bolt',on:'a',down:['a'],then:'No. The board still knows her, so another server helps.'}},
 {up:['a']}],
[ // 11 Find it fast
 {say:'Every order is a sheet of paper in this cabinet. There are only a few.',walk:[['u>app','My orders?'],['app>tbl','Ana’s orders?'],['tbl>app','3 orders',1],['app>u','3 orders',1]]},
 {say:'Three years go by, with new orders every day.',act:{t:'Skip 3 years',ic:'clock',on:'tbl',k:{old:1},then:'10 million sheets! To find Ana’s, it reads them all, every time.'}},
 {say:'Would a faster computer help?',act:{t:'Buy one, 8× faster',ic:'plus',on:'tbl',f:{big:1},then:'Not even close. It still reads every sheet.'}},
 {say:'What does a book have, to find a word fast?',act:{t:'Add an index',ic:'plus',on:'tbl',as:'change',k:{ix:true,rows:1e7},then:'An **index**: a sorted list that says where everything is.'}},
 {say:'Look her up, then go straight to the right sheets.',walk:[['u>app','My orders?'],['app>idx','Where is Ana?'],['idx>tbl','Sheets 812 and 5204'],['tbl>app','Here',1],['app>u','Your orders',1]]},
 {}],
[ // 12 Too many requests
 {say:'A quiet day in the shop. But who’s that robot?',act:{t:'Wake it up',ic:'bolt',on:'bot',f:{bot:1},then:'It asks 4,000 times a second. Real people get no answer any more.'}},
 {say:'Would more servers help?',act:{t:'Add 4 servers',ic:'plus',on:'app',n:{app:{n:6}},then:'Not enough, and you’d be paying for a robot.'}},
 {say:'Then someone has to guard the door.',act:{t:'Hire a guard',ic:'plus',on:'app',as:'change',k:{max:100},then:'The guard counts. Ask too often, and you can’t come in. That’s a **rate limit**.'}},
 {say:'How strict should the guard be?',act:{t:'Very strict',ic:'minus',on:'gate',k:{max:10},then:'Too strict! Now your best customers have to stay outside as well.'}},
 {k:{max:100}}]
];
// What the menu and the small screens call things.
const PLACES={web:['Web app','cook'],tail:['The few who wait','cabinet'],server:['Inside one server','keys'],scale:['Shards and queues','sorter'],streaming:['Video, Netflix-style','vending'],chat:['Chat, WhatsApp-style','booth'],rides:['Rides, Uber-style','pin'],k8s:['Kubernetes','container']};
const TILES={lessons:['cook','toll','fridge','vending','shelf','conveyor','office','cabinet','warehouse','keys','lens','gate'],builds:['forklift','cook','toll','vending','conveyor','safe']};
// 'in:…' is the inside of a part.
const SHORT={
 web:'A shop like the one from the lessons, only bigger. Break something!',
 tail:'Most people wait a moment. A few wait very long. Can you fix it?',
 server:'This is one server from the inside. What happens when it gets busy?',
 scale:'Too much work for one database, so three share it.',
 streaming:'Videos come from machines close to you. What if those are gone?',
 chat:'Everyone who is online keeps a line open, so messages arrive at once.',
 rides:'Every driver’s phone says where it is, every few seconds.',
 k8s:'One shop made of many small services. What if one gets slow?',
 'in:lb':'It sends everyone to a server that works. The inspector keeps checking.',
 'in:cache':'Three fridges share the work, and each one has a spare behind it.',
 'in:db':'It answers from the papers on the desk. The archive takes much longer.',
 'in:queue':'Three belts, and one driver for each belt.',
 'in:pod':'Your program has a guard at both doors.',
 'in:app':'The cook needs a key to open the safe, and there are only 20 keys.',
 'in:cdn':'First a machine close to you, then a depot, and only then the kitchen.'};
const GOALS=['Build what you like, then send people in.','Visitors are waiting! They need a server and a database.','A sale is coming, and one server is not enough.','You’re on TV! Answer everyone, for 120 coins a day.','Everyone waits for the thank-you email. Can that be done later?','Something always breaks. Keep the shop open anyway, for 170 coins.'];
// What an experiment shows, in one plain sentence, in the order of each system's exps. The details are in the other view.
const EXPS={
 web:['No fridge, so every question goes to the copies of the database. They turn red.','Five times as many people! The servers fill up first.','Nobody can buy anything, until a copy takes over after ten seconds.','More servers start by themselves. But all orders go into one database.'],
 tail:['Nothing changes. The servers weren’t the slow part.','Now everyone gets 20 orders at a time, and nobody waits long.','More people with long lists, so more people who wait.'],
 scale:['A star’s fans all land in shard A. It’s red, and B and C are bored.','Jobs pile up on the belt, but people still get their answer.','If your data is in shard B, you’re out of luck. The others notice nothing.','New servers start by themselves. The shards can’t, so they fill up.'],
 streaming:['Everyone wants the new episode, and the machines nearby don’t have it yet.','Every video now comes from one store far away. It’s too much.','Everyone asks the slow store for tips on what to watch.','New films wait in line to be prepared. Viewers notice nothing.'],
 chat:['Happy New Year! Everyone sends a message at the same time.','Nobody knows who is online, so messages can’t be delivered.','No more pop-ups on phones, but the messages still go out.','Everyone moves to the two that are left. They’re almost full.'],
 rides:['It’s raining, and everyone wants a ride at once.','Every phone says where it is four times as often. That’s too much.','Half of the map is gone, so the other half does all the work.'],
 k8s:['The payment company is slow, and two other services get stuck with it.','Now the shop stops asking for a while, and settles the bill later.','Everyone who gets no answer tries again. That makes it worse.','One breaks. A new one starts by itself, six seconds later.'],
 'in:lb':['One breaks. The inspector sees it, and the other two do its work.','Two break, and that’s too much for the last one.'],
 'in:cache':['Everyone wants the same thing, so one fridge is full and two are bored.','One fridge breaks. After five seconds its spare takes over.'],
 'in:db':['Not everything fits on the desk any more, so it walks to the archive more often.','Every walk to the archive takes much longer now.'],
 'in:queue':['Almost everything lands on one belt. Its driver can’t keep up.','One driver is gone, so parcels pile up on that belt.'],
 'in:pod':['The other company is slow, and your program gets stuck waiting for it.','The guard is gone, so nobody gets in.'],
 'in:app':['Everyone holds on to a key for longer. Now there are no keys left.','No fridge, so everyone needs a key. There are just enough.'],
 'in:cdn':['Everything has to come from the kitchen again, all at once.','No depot, so the kitchen gets three times the work.']};
