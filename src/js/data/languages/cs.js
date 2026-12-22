LANGS.cs={name:'C#',c:'//',kw:'var async await return if foreach in try catch new using string int char null true',nil:'null',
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
}`],
 say:{'1.1':'This is C#. ASP.NET Core is its toolkit for servers, and `app` is the one you’re making.',
  '2.6':'Count up, so the next request goes to the next server. (Several threads count at once, so real code uses `Interlocked.Increment` here.)'},
 real:{1:'ASP.NET Core, as here. It’s free and runs on Windows, Mac and Linux.',6:'Hangfire, or RabbitMQ with a library. `emailQueue` stands in for them here.',7:'`HttpClient` only gives up after 100 seconds if you don’t set a timeout. The Polly library adds retries and circuit breakers.'}};
