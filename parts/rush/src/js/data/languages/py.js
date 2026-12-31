LANGS.py={name:'Python',c:'#',kw:'from import async await def return if for in global try except True False None',val:{'10.10':'user_id = 7'},nil:'None',
 w:{':id':'{id}',catch:'except',fetch:'client.get',hash:'hash_of'},
 code:[
k=>`from fastapi import FastAPI ¤1
app = FastAPI() ¤1

@app.get("/products/{id}") ¤3
async def get_product(id: str): ¤3 4
${k.all?`    products = await db.find_all() ¤*
    product = next(p for p in products if p["id"] == id) ¤*`:`    product = await db.find(id) ¤5 6 *`}
    return product ¤7

# start it: uvicorn main:app --port 3000 ¤2`,
k=>`servers = [${abc(k,'"')}] ¤1 *
turn = 0 ¤2

def pick_server(): ¤3 8
    global turn ¤3 8
    ready = ${k.health?'[s for s in servers if is_healthy(s)]':'servers'} ¤4 9 *
    server = ready[turn % len(ready)] ¤5 9
    turn = turn + 1 ¤6 9
    return server ¤7 9`,
k=>`async def get_product(id): ¤1 8
    saved = await cache.get(id) ¤2 3 9
    if saved: ¤3 10 11
        return saved ¤3 10 11

    product = await db.find(id) ¤4 5
    await cache.set(id, product, ttl=${k.ttl}) ¤6 *
    return product ¤7`,
k=>`@app.get("/photos/{name}") ¤3
def get_photo(name: str): ¤3
    return FileResponse( ¤5
        f"photos/{name}", ¤5
        headers={"Cache-Control": "max-age=${k.age}"}, ¤4 *
    )`,
()=>`def choose_db(sql): ¤1 5
    if sql.startswith("SELECT"): ¤2 6
        return pick_one(replicas) ¤3 4
    return primary ¤6`,
k=>`@app.post("/orders") ¤1
def create_order(body: Order): ¤1
    order = db.save(body) ¤2
    ${k.later?'send_thanks.delay(order.id)':'send_email(order.id)'} ¤3 *
    return {"ok": True} ¤4

# worker.py, a separate program
@celery.task ¤5
def send_thanks(order_id): ¤5
    send_email(order_id) ¤6`,
k=>`async def get_reviews(id): ¤1
    try: ¤2
        res = await client.get( ¤3 6
            reviews_url + id, ¤3 6
            timeout=${k.t?k.t/1000:'None'}, ¤4 6 7 *
        )
        return res.json() ¤5
    except httpx.HTTPError: ¤8
        return [] ¤8 9`,
k=>`shards = [${shardList(k,x=>'shard_'+x.toLowerCase())}] ¤1 *

def hash_of(text): ¤3
    total = 0 ¤3
    for c in text: ¤4
        total += ord(c) ¤4
    return total ¤5

def shard_for(customer): ¤2 7
    return shards[hash_of(customer) % len(shards)] ¤6 8 *`,
null, // lesson 9 has its own listing
k=>`sessions = ${k.shared?'RedisStore':'MemoryStore'}() ¤1 *

@app.post("/login") ¤2
async def login(body: Login, res: Response): ¤2
    user = await check_password(body) ¤3
    if not user: ¤4
        raise HTTPException(401) ¤4

    id = secrets.token_urlsafe(32) ¤5
    await sessions.set(id, user.id, ttl=86400) ¤6
    res.set_cookie("session", id, httponly=True, secure=True) ¤7
    return {"ok": True} ¤7

@app.get("/cart") ¤8
async def get_cart(session: str = Cookie("")): ¤8 9
    user_id = await sessions.get(session) ¤9 10
    if not user_id: ¤10
        raise HTTPException(401) ¤10
    return await db.cart_of(user_id) ¤11 12`,
k=>`async def set_up(): ¤1
    ${k.ix?'await db.execute("CREATE INDEX ON orders (customer_id)")':'pass  # no index on customer_id'} ¤1 2 5 9 *
${k.more?`    # and ${k.more} more indexes ¤*
`:''}
async def orders_of(customer): ¤3
    return await db.fetch( ¤4 6 7 8
        "SELECT * FROM orders WHERE customer_id = $1", customer) ¤4 6`,
k=>`@app.middleware("http")  # in front of everything else ¤1 8
async def limit(request: Request, call_next): ¤1 8
    key = f"hits:{request.client.host}" ¤2
    hits = await cache.incr(key) ¤3 4 9
    if hits == 1: ¤5
        await cache.expire(key, 60) ¤5

    ${k.max<1e8?`if hits > ${k.max}: ¤6 10 *
        return Response(status_code=429)`:'# no limit: everyone gets in'} ¤6 10 *
    return await call_next(request) ¤7`],
 say:{'1.1':'This is Python. FastAPI is a library for writing servers, and `app` is the one you’re making.',
  '1.2':'This line starts it from the command line. The server then waits for requests on port 3000. A **port** is like a numbered door into the computer.',
  '6.3':'Don’t send the email yet. `.delay` writes it on a to-do list, the **queue**. That takes about a millisecond.',
  '8.3':'We need a rule that turns a name into a number. That’s a **hash**. (Python has its own, but that one gives other numbers after each restart.)'},
 real:{1:'FastAPI, as here, or Django, which brings more ready-made parts.',5:'Django calls this a database router.',6:'Celery, as here, with Redis or RabbitMQ as the queue.',7:'httpx, as here, gives up after 5 seconds if you don’t set a timeout. `None` turns that off.',
  10:'Django has sessions built in. `check_password` and the two stores are your own code here.',11:'asyncpg, as here, or an ORM such as SQLAlchemy. `$1` is a gap that the database fills in. Never paste a visitor’s text into the SQL yourself, or they can slip in commands of their own: **SQL injection**.',12:'The slowapi package, or your load balancer.'}};
