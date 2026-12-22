LANGS.kt={name:'Kotlin',c:'//',kw:'fun suspend val var return if for in to try catch null true',nil:'null',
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
}`],
 say:{'1.1':'This is Kotlin. Ktor is a small toolkit for servers, and Netty is the part that talks to the network. (Import lines are left out.)',
  '1.5':'Ask the database. Kotlin puts this request aside while it waits, and helps other visitors in the meantime. Work that can be put aside like that is called a **coroutine**.',
  '2.6':'Count up, so the next request goes to the next server. (Several threads count at once, so real code uses an `AtomicInteger` here.)'},
 real:{1:'Ktor, as here, or Spring Boot, which Kotlin shares with Java.',6:'RabbitMQ, or Kafka for very large systems. `emailQueue` stands in for their libraries here.',7:'`withTimeout` is part of Kotlin’s coroutines. Resilience4j adds circuit breakers.'}};
