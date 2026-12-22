LANGS.ts={name:'TypeScript',c:'//',kw:'import from type const let async function await return if for of new try catch',nil:'null',
 code:[
k=>`import express, { type Request, type Response } from 'express'; ¤1
const app = express(); ¤1

app.get('/products/:id', async (req: Request, res: Response) => { ¤3
  const id: string = req.params.id; ¤4
${k.all?`  const all: Product[] = await db.findAll(); ¤*
  const product = all.find(p => p.id === id); ¤*`:`  const product: Product = await db.find(id); ¤5 6 *`}
  res.json(product); ¤7
});

app.listen(3000); ¤2`,
k=>`const servers: string[] = [${abc(k)}]; ¤1 *
let turn = 0; ¤2

function pickServer(): string { ¤3 8
  const ready = ${k.health?'servers.filter(isHealthy)':'servers'}; ¤4 9 *
  const server = ready[turn % ready.length]; ¤5 9
  turn = turn + 1; ¤6 9
  return server; ¤7 9
}`,
k=>`async function getProduct(id: string): Promise<Product> { ¤1 8
  const saved = await cache.get<Product>(id); ¤2 3 9
  if (saved) return saved; ¤3 10 11

  const product = await db.find(id); ¤4 5
  await cache.set(id, product, { ttl: ${k.ttl} }); ¤6 *
  return product; ¤7
}`,
k=>`app.get('/photos/:name', (req: Request, res: Response) => { ¤3
  res.set('Cache-Control', 'max-age=${k.age}'); ¤4 *
  res.sendFile(req.params.name, { root: 'photos' }); ¤5
});`,
()=>`function chooseDb(sql: string): Database { ¤1 5
  if (sql.startsWith('SELECT')) { ¤2 6
    return pickOne(replicas); ¤3 4
  }
  return primary; ¤6
}`,
k=>`app.post('/orders', async (req: Request, res: Response) => { ¤1
  const order: Order = await db.save(req.body); ¤2
  ${k.later?`await emailQueue.add('thanks', order);`:`await sendEmail(order);`} ¤3 *
  res.json({ ok: true }); ¤4
});

// worker.ts, a separate program
new Worker('email', async (job: Job<Order>) => { ¤5
  await sendEmail(job.data); ¤6
});`,
k=>k.t?`async function getReviews(id: string): Promise<Review[]> { ¤1
  try { ¤2
    const res = await fetch(reviewsUrl + id, { ¤3 6
      signal: AbortSignal.timeout(${k.t}), ¤4 6 7 *
    });
    return await res.json(); ¤5
  } catch { ¤8
    return []; ¤8 9
  }
}`:`async function getReviews(id: string): Promise<Review[]> {
  try {
    const res = await fetch(reviewsUrl + id); ¤*
    return await res.json();
  } catch {
    return [];
  }
}`,
k=>`const shards: Database[] = [${shardList(k,x=>'shard'+x)}]; ¤1 *

function hash(text: string): number { ¤3
  let sum = 0; ¤3
  for (const c of text) sum += c.charCodeAt(0); ¤4
  return sum; ¤5
}

function shardFor(customer: string): Database { ¤2 7
  return shards[hash(customer) % shards.length]; ¤6 8 *
}`,
null, // lesson 9 has its own listing
k=>`const sessions = new ${k.shared?'RedisStore':'MemoryStore'}(); ¤1 *

app.post('/login', async (req: Request, res: Response) => { ¤2
  const user = await checkPassword(req.body); ¤3
  if (!user) return res.sendStatus(401); ¤4

  const id: string = crypto.randomUUID(); ¤5
  await sessions.set(id, user.id, { ttl: 86400 }); ¤6
  res.cookie('session', id, { httpOnly: true, secure: true }); ¤7
  res.json({ ok: true }); ¤7
});

app.get('/cart', async (req: Request, res: Response) => { ¤8
  const userId = await sessions.get(req.cookies.session); ¤9 10
  if (!userId) return res.sendStatus(401); ¤10
  res.json(await db.cartOf(userId)); ¤11 12
});`,
k=>`async function setUp(): Promise<void> { ¤1
  ${k.ix?"await db.query('CREATE INDEX ON orders (customer_id)');":'// no index on customer_id'} ¤1 2 5 9 *
${k.more?`  // and ${k.more} more indexes ¤*
`:''}}

async function ordersOf(customer: number): Promise<Order[]> { ¤3
  const result = await db.query<Order>( ¤4 6
    'SELECT * FROM orders WHERE customer_id = $1', [customer]); ¤4 6
  return result.rows; ¤7 8
}`,
k=>`async function limit(req: Request, res: Response, next: NextFunction) { ¤1 8
  const key = 'hits:' + req.ip; ¤2
  const hits: number = await cache.incr(key); ¤3 4 9
  if (hits === 1) await cache.expire(key, 60); ¤5

  ${k.max<1e8?`if (hits > ${k.max}) return res.sendStatus(429);`:'// no limit: everyone gets in'} ¤6 10 *
  next(); ¤7
}

app.use(limit); // in front of everything else ¤1`],
 say:{'1.1':'This is TypeScript: JavaScript plus labels such as `: string` that say what kind of value is expected. Express is a small library for writing servers.'},
 real:{1:'Node.js with Express, as here, or NestJS for bigger teams.',6:'BullMQ for Node.js. The code above is a shortened version.',7:'`AbortSignal` is built into Node.js and browsers. The opossum library adds circuit breakers.',
  10:'The express-session package does all of this for you. `RedisStore`, `MemoryStore` and `checkPassword` are small pieces of your own here, and `req.cookies` comes from the cookie-parser package.',11:'`$1` is a gap that the database fills in. Never paste a visitor’s text into the SQL yourself, or they can slip in commands of their own: **SQL injection**.',12:'The express-rate-limit package, or your load balancer.'}};
