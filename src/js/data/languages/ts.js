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
}`],
 say:{'1.1':'This is TypeScript: JavaScript plus labels such as `: string` that say what kind of value is expected. Express is a small library for writing servers.'},
 real:{1:'Node.js with Express, as here, or NestJS for bigger teams.',6:'BullMQ for Node.js. The code above is a shortened version.',7:'`AbortSignal` is built into Node.js and browsers. The opossum library adds circuit breakers.'}};
