LANGS.kt={name:'Kotlin',c:'//',kw:'fun suspend val var return if for in to try catch null true',val:{'10.5':'session id = "9f3c7ab2…"','10.10':'me.userId = 7'},nil:'null',
 w:{':id':'{id}',fetch:'client.get'},
 code:[
k=>`fun main() { ¤1
  embeddedServer(Netty, port = 3000) { ¤1 2
    install(ContentNegotiation) { json() } ¤1
    routing { ¤3
      get("/products/{id}") { ¤3
        val id = call.parameters.getOrFail("id") ¤4
${k.all?`        val all = db.findAll() ¤*
        val product = all.first { it.id == id } ¤*`:`        val product = db.find(id) ¤5 6 *`}
        call.respond(product) ¤7
      }
    }
  }.start(wait = true) ¤2
}`,
k=>`val servers = listOf(${abc(k,'"')}) ¤1 *
var turn = 0 ¤2

fun pickServer(): String { ¤3 8
  val ready = ${k.health?'servers.filter { isHealthy(it) }':'servers'} ¤4 9 *
  val server = ready[turn % ready.size] ¤5 9
  turn = turn + 1 ¤6 9
  return server ¤7 9
}`,
k=>`suspend fun getProduct(id: String): Product { ¤1 8
  val saved = cache.get(id) ¤2 3 9
  if (saved != null) return saved ¤3 10 11

  val product = db.find(id) ¤4 5
  cache.set(id, product, ttl = ${k.ttl}.seconds) ¤6 *
  return product ¤7
}`,
k=>`get("/photos/{name}") { ¤3
  val name = call.parameters.getOrFail("name") ¤3
  call.response.header("Cache-Control", "max-age=${k.age}") ¤4 *
  call.respondFile(File("photos"), name) ¤5
}`,
()=>`fun chooseDb(sql: String): Database { ¤1 5
  if (sql.startsWith("SELECT")) { ¤2 6
    return replicas.random() ¤3 4
  }
  return primary ¤6
}`,
k=>`post("/orders") { ¤1
  val order = db.save(call.receive<Order>()) ¤2
  ${k.later?'emailQueue.send(order)':'sendEmail(order)'} ¤3 *
  call.respond(mapOf("ok" to true)) ¤4
}

// Worker.kt, a separate program
suspend fun main() { ¤5
  for (order in emailQueue) { ¤5
    sendEmail(order) ¤6
  }
}`,
k=>k.t?`suspend fun getReviews(id: String): List<Review> { ¤1
  try { ¤2
    return withTimeout(${k.t}) { ¤4 6 7 *
      client.get(reviewsUrl + id).body() ¤3 5 6
    }
  } catch (e: Exception) { ¤8
    return emptyList() ¤8 9
  }
}`:`suspend fun getReviews(id: String): List<Review> {
  try {
    return client.get(reviewsUrl + id).body() ¤*
  } catch (e: Exception) {
    return emptyList()
  }
}`,
k=>`val shards = listOf(${shardList(k,x=>'shard'+x)}) ¤1 *

fun hash(text: String): Int { ¤3
  var sum = 0 ¤3
  for (c in text) sum += c.code ¤4
  return sum ¤5
}

fun shardFor(customer: String): Database { ¤2 7
  return shards[hash(customer) % shards.size] ¤6 8 *
}`,
null, // lesson 9 has its own listing
k=>`install(Sessions) { ¤1
  cookie<UserSession>("session", ${k.shared?'RedisStorage':'SessionStorageMemory'}()) ¤1 *
}

post("/login") { ¤2
  val user = checkPassword(call.receive<Login>()) ¤3
  if (user == null) return@post call.respond(HttpStatusCode.Unauthorized) ¤4

  call.sessions.set(UserSession(user.id)) ¤5 6 7
  call.respond(mapOf("ok" to true)) ¤7
}

get("/cart") { ¤8
  val me = call.sessions.get<UserSession>() ¤9 10
  if (me == null) return@get call.respond(HttpStatusCode.Unauthorized) ¤10
  call.respond(db.cartOf(me.userId)) ¤11 12
}`,
k=>`object Orders : LongIdTable("orders") { ¤1
  val customerId = long("customer_id")${k.ix?'.index()':''} ¤1 2 5 9 *
${k.more?`  // and ${k.more} more indexes ¤*
`:''}}

fun ordersOf(customer: Long): List<ResultRow> = transaction { ¤3
  Orders.selectAll() ¤4 6
    .where { Orders.customerId eq customer } ¤4 6
    .toList() ¤7 8
}`,
k=>`intercept(ApplicationCallPipeline.Plugins) { // in front of everything else ¤1 8
  val key = "hits:" + call.request.origin.remoteAddress ¤2
  val hits = cache.incr(key) ¤3 4 9
  if (hits == 1L) cache.expire(key, 60) ¤5

  ${k.max<1e8?`if (hits > ${k.max}) { ¤6 10 *
    call.respond(HttpStatusCode.TooManyRequests) ¤6 10 *
    return@intercept finish() ¤6 10 *
  }`:'// no limit: everyone gets in ¤6 10 *'}
  proceed() ¤7
}`],
 say:{'1.1':'This is Kotlin. Ktor is a small toolkit for servers, and Netty is the part that talks to the network. (Import lines are left out.)',
  '1.5':'Ask the database. Kotlin puts this request aside while it waits, and helps other visitors in the meantime. Work that can be put aside like that is called a **coroutine**.',
  '2.6':'Count up, so the next request goes to the next server. (Several threads count at once, so real code uses an `AtomicInteger` here.)',
  '10.5':'This one line does three things. First it makes a **session id**: a long random number that nobody can guess.',
  '10.6':'Second, it writes in the shared store that this number belongs to user 7.',
  '10.7':'Third, it puts the number in a **cookie**: a small note that Ana’s browser keeps, and sends along with every request from now on.',
  '11.1':'This describes the table. When the shop is set up, the table is made from it, with an **index** on the customer number.',
  '11.4':'This asks for all orders of customer 7. Exposed, a library for databases, turns it into **SQL**, the language of databases.'},
 real:{1:'Ktor, as here, or Spring Boot, which Kotlin shares with Java.',6:'RabbitMQ, or Kafka for very large systems. `emailQueue` stands in for their libraries here.',7:'`withTimeout` is part of Kotlin’s coroutines. Resilience4j adds circuit breakers.',
  10:'Ktor’s Sessions, as here. `RedisStorage` and `checkPassword` stand for small pieces of your own.',11:'Exposed, as here, or jOOQ. `SchemaUtils.create(Orders)` makes the table and its index.',12:'`cache` stands in for a Redis library here. Ktor has a RateLimit plugin that does this for you.'}};
