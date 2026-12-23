LANGS.java={name:'Java',c:'//',kw:'class private final public return if for try catch new void int char var null true this',val:{'10.4':'user.id() = 7','10.5':'session id = "9f3c7ab2…"'},nil:'null',
 w:{':id':'{id}',fetch:'http.send'},
 code:[
k=>`@RestController ¤1
class ProductController { ¤1
  private final ProductRepository db; ¤1

  ProductController(ProductRepository db) { ¤1
    this.db = db; ¤1
  }

  @GetMapping("/products/{id}") ¤3
  Product getProduct(@PathVariable String id) { ¤3 4
${k.all?`    List<Product> all = db.findAll(); ¤*
    Product product = all.stream() ¤*
        .filter(p -> p.getId().equals(id)).findFirst().orElseThrow(); ¤*`:`    Product product = db.findById(id).orElseThrow(); ¤5 6 *`}
    return product; ¤7
  }
}

// application.properties: server.port=3000 ¤2`,
k=>`List<String> servers = List.of(${abc(k,'"')}); ¤1 *
int turn = 0; ¤2

String pickServer() { ¤3 8
  List<String> ready = ${k.health?`servers.stream() ¤4 9 *
      .filter(s -> isHealthy(s)).toList()`:'servers'}; ¤4 9 *
  String server = ready.get(turn % ready.size()); ¤5 9
  turn = turn + 1; ¤6 9
  return server; ¤7 9
}`,
k=>`Product getProduct(String id) { ¤1 8
  Product saved = cache.get(id); ¤2 3 9
  if (saved != null) return saved; ¤3 10 11

  Product product = db.findById(id).orElseThrow(); ¤4 5
  cache.set(id, product, Duration.ofSeconds(${k.ttl})); ¤6 *
  return product; ¤7
}`,
k=>`@GetMapping("/photos/{name}") ¤3
ResponseEntity<Resource> getPhoto(@PathVariable String name) { ¤3
  return ResponseEntity.ok() ¤5
      .header("Cache-Control", "max-age=${k.age}") ¤4 *
      .body(new FileSystemResource("photos/" + name)); ¤5
}`,
()=>`Database chooseDb(String sql) { ¤1 5
  if (sql.startsWith("SELECT")) { ¤2 6
    return pickOne(replicas); ¤3 4
  }
  return primary; ¤6
}`,
k=>`@PostMapping("/orders") ¤1
Map<String, Boolean> createOrder(@RequestBody Order body) { ¤1
  Order order = db.save(body); ¤2
  ${k.later?'rabbit.convertAndSend("email", order);':'sendEmail(order);'} ¤3 *
  return Map.of("ok", true); ¤4
}

// EmailWorker.java, a separate program
@RabbitListener(queues = "email") ¤5
void work(Order order) { ¤5
  sendEmail(order); ¤6
}`,
k=>`List<Review> getReviews(String id) { ¤1
  try { ¤2
    var req = HttpRequest.newBuilder(URI.create(reviewsUrl + id)) ¤3 6
${k.t?`        .timeout(Duration.ofMillis(${k.t})) ¤4 6 7 *
`:''}        .build(); ¤3 6
    var res = http.send(req, BodyHandlers.ofString()); ¤3 6${k.t?'':' *'}
    return json.readValue(res.body(), REVIEW_LIST); ¤5
  } catch (Exception e) { ¤8
    return List.of(); ¤8 9
  }
}`,
k=>`List<Database> shards = List.of(${shardList(k,x=>'shard'+x)}); ¤1 *

int hash(String text) { ¤3
  int sum = 0; ¤3
  for (char c : text.toCharArray()) sum += c; ¤4
  return sum; ¤5
}

Database shardFor(String customer) { ¤2 7
  return shards.get(hash(customer) % shards.size()); ¤6 8 *
}`,
null, // lesson 9 has its own listing
k=>`${k.shared?`// build.gradle: org.springframework.session:spring-session-data-redis ¤1 *
`:`// build.gradle: no shared store, so every server remembers for itself ¤1 *
`}
@PostMapping("/login") ¤2
Map<String, Boolean> login(@RequestBody Login body, HttpSession session) { ¤2
  User user = users.check(body.email(), body.password()); ¤3
  if (user == null) throw new ResponseStatusException(UNAUTHORIZED); ¤4

  session.setAttribute("userId", user.id()); ¤5 6 7
  return Map.of("ok", true); ¤7
}

@GetMapping("/cart") ¤8
Cart getCart(HttpSession session) { ¤8
  Long userId = (Long) session.getAttribute("userId"); ¤9 10
  if (userId == null) throw new ResponseStatusException(UNAUTHORIZED); ¤10
  return db.cartOf(userId); ¤11 12
}`,
k=>`@Entity ¤1
@Table(name = "orders"${k.ix?', indexes = @Index(columnList = "customerId")':''}) ¤1 2 5 9 *
class Order { ¤1
  @Id Long id; ¤1
  Long customerId; ¤1
${k.more?`  // and ${k.more} more indexes ¤*
`:''}}

interface Orders extends JpaRepository<Order, Long> { ¤4
  List<Order> findByCustomerId(Long customerId); ¤4 6
}

List<Order> ordersOf(Long customer) { ¤3
  return orders.findByCustomerId(customer); ¤4 7 8
}`,
k=>`@Component ¤1
class Limit extends OncePerRequestFilter { ¤1
  protected void doFilterInternal(HttpServletRequest req, ¤1 8
      HttpServletResponse res, FilterChain chain) ¤1 8
      throws ServletException, IOException { ¤1 8
    String key = "hits:" + req.getRemoteAddr(); ¤2
    long hits = redis.opsForValue().increment(key); ¤3 4 9
    if (hits == 1) redis.expire(key, Duration.ofSeconds(60)); ¤5

    ${k.max<1e8?`if (hits > ${k.max}) { res.setStatus(429); return; }`:'// no limit: everyone gets in'} ¤6 10 *
    chain.doFilter(req, res); ¤7
  }
}`],
 say:{'1.1':'This is Java. Spring Boot is the usual toolkit for servers, and the words with an @ tell it what each part is for. (Import lines are left out.)',
  '1.2':'This setting starts the server on port 3000. A **port** is like a numbered door into the computer.',
  '1.5':'Ask the database. This **thread**, one of many workers inside your program, waits for the answer. Other visitors get their own thread.',
  '2.6':'Count up, so the next request goes to the next server. (Many threads count at once, so real code uses an `AtomicInteger` here.)',
  '6.3':'Don’t send the email yet. Write it on a to-do list, the **queue**. Here that’s RabbitMQ, and it takes about a millisecond.',
  '10.5':'This one line does three things. First it makes a **session id**: a long random number that nobody can guess.',
  '10.6':'Second, it writes in the shared store that this number belongs to user 7.',
  '10.7':'Third, it puts the number in a **cookie**: a small note that Ana’s browser keeps, and sends along with every request from now on.',
  '10.1':'With this package in the project, Spring keeps all sessions in one shared place, the **session store**. Without it, every server remembers for itself.',
  '11.1':'This describes one order. When the shop is set up, the table is made from it, with an **index** on the customer number.',
  '11.4':'This asks for all orders of customer 7. Spring turns it into **SQL**, the language of databases.'},
 real:{1:'Spring Boot, as here. Quarkus and Micronaut are lighter choices.',5:'In Spring this is called a routing data source.',6:'RabbitMQ, as here, or Kafka for very large systems.',7:'This HTTP client is part of Java, and waits forever unless you set a timeout. Resilience4j adds circuit breakers.',
  10:'Spring Session, as here. Spring Security does the login itself, and `users.check` stands in for it.',11:'Spring Data JPA, as here. The method’s name, `findByCustomerId`, is all it needs. On a live shop, a tool such as Flyway adds the index.',12:'Bucket4j, or the limiter in Spring Cloud Gateway.'}};
