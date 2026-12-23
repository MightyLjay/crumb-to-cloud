LANGS.cs={name:'C#',c:'//',kw:'var async await return if foreach in try catch new using string int char null true',val:{'10.4':'user.Id = 7','10.5':'session id = "9f3c7ab2…"'},nil:'null',
 w:{':id':'{id}',fetch:'GetFromJsonAsync',hash:'Hash'},
 code:[
k=>`var app = WebApplication.Create(args); ¤1

app.MapGet("/products/{id}", async (string id) => { ¤3 4
${k.all?`  var all = await db.FindAll(); ¤*
  var product = all.First(p => p.Id == id); ¤*`:`  var product = await db.Find(id); ¤5 6 *`}
  return Results.Json(product); ¤7
});

app.Run("http://localhost:3000"); ¤2`,
k=>`string[] servers = { ${abc(k,'"')} }; ¤1 *
int turn = 0; ¤2

string PickServer() { ¤3 8
  var ready = ${k.health?'servers.Where(IsHealthy).ToArray()':'servers'}; ¤4 9 *
  var server = ready[turn % ready.Length]; ¤5 9
  turn = turn + 1; ¤6 9
  return server; ¤7 9
}`,
k=>`async Task<Product> GetProduct(string id) { ¤1 8
  var saved = await cache.Get<Product>(id); ¤2 3 9
  if (saved != null) return saved; ¤3 10 11

  var product = await db.Find(id); ¤4 5
  await cache.Set(id, product, TimeSpan.FromSeconds(${k.ttl})); ¤6 *
  return product; ¤7
}`,
k=>`app.MapGet("/photos/{name}", (string name, HttpResponse res) => { ¤3
  res.Headers.CacheControl = "max-age=${k.age}"; ¤4 *
  return Results.File("photos/" + name, "image/jpeg"); ¤5
});`,
()=>`Database ChooseDb(string sql) { ¤1 5
  if (sql.StartsWith("SELECT")) { ¤2 6
    return PickOne(replicas); ¤3 4
  }
  return primary; ¤6
}`,
k=>`app.MapPost("/orders", async (Order body) => { ¤1
  var order = await db.Save(body); ¤2
  ${k.later?'await emailQueue.Add(order);':'await SendEmail(order);'} ¤3 *
  return Results.Ok(new { ok = true }); ¤4
});

// Worker.cs, a separate program
await foreach (var order in emailQueue.ReadAll()) { ¤5
  await SendEmail(order); ¤6
}`,
k=>`async Task<Review[]> GetReviews(string id) { ¤1
  try { ¤2
${k.t?`    using var timer = new CancellationTokenSource(${k.t}); ¤4 6 7 *
`:''}    return await http.GetFromJsonAsync<Review[]>( ¤3 5 6${k.t?'':' *'}
      reviewsUrl + id${k.t?', timer.Token':''}); ¤3 5 6${k.t?'':' *'}
  } catch (Exception) { ¤8
    return Array.Empty<Review>(); ¤8 9
  }
}`,
k=>`Database[] shards = { ${shardList(k,x=>'shard'+x)} }; ¤1 *

int Hash(string text) { ¤3
  int sum = 0; ¤3
  foreach (char c in text) sum += c; ¤4
  return sum; ¤5
}

Database ShardFor(string customer) { ¤2 7
  return shards[Hash(customer) % shards.Length]; ¤6 8 *
}`,
null, // lesson 9 has its own listing
k=>`builder.Services.${k.shared?'AddStackExchangeRedisCache(o => o.Configuration = "sessions")':'AddDistributedMemoryCache()'}; ¤1 *
builder.Services.AddSession(); ¤1
var app = builder.Build(); ¤1
app.UseSession(); ¤1

app.MapPost("/login", async (Login body, HttpContext http) => { ¤2
  var user = await CheckPassword(body); ¤3
  if (user == null) return Results.Unauthorized(); ¤4

  http.Session.SetInt32("userId", user.Id); ¤5 6 7
  return Results.Ok(new { ok = true }); ¤7
});

app.MapGet("/cart", async (HttpContext http) => { ¤8
  var userId = http.Session.GetInt32("userId"); ¤9 10
  if (userId == null) return Results.Unauthorized(); ¤10
  return Results.Json(await db.CartOf(userId.Value)); ¤11 12
});`,
k=>`${k.ix?'[Index(nameof(CustomerId))]':'// no index on CustomerId'} ¤1 2 5 9 *
${k.more?`// and ${k.more} more indexes ¤*
`:''}class Order { ¤1
  public int Id { get; set; } ¤1
  public int CustomerId { get; set; } ¤1
}

class ShopDb : DbContext { ¤3
  public DbSet<Order> Orders { get; set; } ¤3

  public Task<List<Order>> OrdersOf(int customer) => ¤3
    Orders.Where(o => o.CustomerId == customer) ¤4 6
      .ToListAsync(); ¤4 6 7 8
}`,
k=>`app.Use(async (http, next) => { // in front of everything else ¤1 8
  var key = "hits:" + http.Connection.RemoteIpAddress; ¤2
  var hits = await cache.StringIncrementAsync(key); ¤3 4 9
  if (hits == 1) await cache.KeyExpireAsync(key, TimeSpan.FromSeconds(60)); ¤5

  ${k.max<1e8?`if (hits > ${k.max}) { http.Response.StatusCode = 429; return; }`:'// no limit: everyone gets in'} ¤6 10 *
  await next(); ¤7
});`],
 say:{'1.1':'This is C#. ASP.NET Core is its toolkit for servers, and `app` is the one you’re making.',
  '2.6':'Count up, so the next request goes to the next server. (Several threads count at once, so real code uses `Interlocked.Increment` here.)',
  '10.5':'This one line does three things. First it makes a **session id**: a long random number that nobody can guess.',
  '10.6':'Second, it writes in the shared store that this number belongs to user 7.',
  '10.7':'Third, it puts the number in a **cookie**: a small note that Ana’s browser keeps, and sends along with every request from now on.',
  '11.1':'This describes one order. When the shop is set up, the table is made from it, with an **index** on the customer number.',
  '11.4':'This asks for all orders of customer 7. Entity Framework turns it into **SQL**, the language of databases.'},
 real:{1:'ASP.NET Core, as here. It’s free and runs on Windows, Mac and Linux.',6:'Hangfire, or RabbitMQ with a library. `emailQueue` stands in for them here.',7:'`HttpClient` only gives up after 100 seconds if you don’t set a timeout. The Polly library adds retries and circuit breakers.',
  10:'ASP.NET Core’s own sessions, as here. ASP.NET Core Identity does the login itself, and `CheckPassword` stands in for it.',11:'Entity Framework Core, as here: `dotnet ef database update` makes the table and its indexes. Dapper is for people who’d rather write the SQL.',12:'`cache` stands in for Redis here. ASP.NET Core has a rate limiter built in: `AddRateLimiter`. It counts per server, so a shared count needs Redis.'}};
