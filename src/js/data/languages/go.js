LANGS.go={name:'Go',c:'//',kw:'package import func return if for range var defer nil true',nil:'nothing, found = false',
 w:{':id':'{id}',fetch:'client.Get'},
 code:[
k=>`package main ¤1

import ( ¤1
  "encoding/json" ¤1
  "net/http" ¤1
)

func main() { ¤1
  http.HandleFunc("GET /products/{id}", getProduct) ¤3
  http.ListenAndServe(":3000", nil) ¤2
}

func getProduct(w http.ResponseWriter, r *http.Request) { ¤3
  id := r.PathValue("id") ¤4
${k.all?`  all, err := db.FindAll() ¤*
  product := firstWithID(all, id) ¤*`:`  product, err := db.Find(id) ¤5 6 *`}
  if err != nil { ¤6
    http.Error(w, "not found", 404) ¤6
    return ¤6
  }
  json.NewEncoder(w).Encode(product) ¤7
}`,
k=>`var servers = []string{${abc(k,'"')}} ¤1 *
var turn = 0 ¤2

func pickServer() string { ¤3 8
  ready := ${k.health?'onlyHealthy(servers)':'servers'} ¤4 9 *
  server := ready[turn%len(ready)] ¤5 9
  turn = turn + 1 ¤6 9
  return server ¤7 9
}`,
k=>`func getProduct(id string) (Product, error) { ¤1 8
  saved, found := cache.Get(id) ¤2 3 9
  if found { ¤3 10 11
    return saved, nil ¤3 10 11
  }

  product, err := db.Find(id) ¤4 5
  if err != nil { ¤5
    return product, err ¤5
  }
  cache.Set(id, product, ${k.ttl}*time.Second) ¤6 *
  return product, nil ¤7
}`,
k=>`func getPhoto(w http.ResponseWriter, r *http.Request) { ¤3
  w.Header().Set("Cache-Control", "max-age=${k.age}") ¤4 *
  http.ServeFile(w, r, "photos/"+r.PathValue("name")) ¤5
}`,
()=>`func chooseDb(sql string) *Database { ¤1 5
  if strings.HasPrefix(sql, "SELECT") { ¤2 6
    return pickOne(replicas) ¤3 4
  }
  return primary ¤6
}`,
k=>`func createOrder(w http.ResponseWriter, r *http.Request) { ¤1
  var order Order ¤1
  json.NewDecoder(r.Body).Decode(&order) ¤1
  db.Save(&order) ¤2
  ${k.later?'emailQueue.Add(order)':'sendEmail(order)'} ¤3 *
  json.NewEncoder(w).Encode(map[string]bool{"ok": true}) ¤4
}

// worker/main.go, a separate program
func main() { ¤5
  for order := range emailQueue.Jobs() { ¤5
    sendEmail(order) ¤6
  }
}`,
k=>`func getReviews(id string) []Review { ¤1
  client := http.Client{${k.t?`Timeout: ${k.t} * time.Millisecond`:''}} ¤4 6 7 *
  res, err := client.Get(reviewsURL + id) ¤2 3 6
  if err != nil { ¤2 8
    return []Review{} ¤8 9
  }
  defer res.Body.Close() ¤5

  var reviews []Review ¤5
  json.NewDecoder(res.Body).Decode(&reviews) ¤5
  return reviews ¤5
}`,
k=>`var shards = []*Database{${shardList(k,x=>'shard'+x)}} ¤1 *

func hash(text string) int { ¤3
  sum := 0 ¤3
  for _, c := range text { ¤4
    sum += int(c) ¤4
  }
  return sum ¤5
}

func shardFor(customer string) *Database { ¤2 7
  return shards[hash(customer)%len(shards)] ¤6 8 *
}`],
 say:{'1.1':'This is Go. Its own library already has a web server in it, so there’s nothing to install.',
  '1.5':'Ask the database. Every request has its own **goroutine**, a very light worker, so waiting here holds nobody else up.',
  '1.6':'The answer comes back and gets a name: `product`. Go also hands you `err`, which says what went wrong, if anything did.',
  '2.6':'Count up, so the next request goes to the next server. (Many goroutines count at once, so real code uses the `atomic` package here.)',
  '6.1':'Someone buys a mug. POST means “here is something new”. These lines read the order from the request. (Error checks are left out.)',
  '7.2':'Go has no “try”. A call hands back its answer and an error, `err`, and you check that yourself.',
  '7.8':'`err` isn’t empty this time, so the function returns an empty list. A simple answer like this is called a **fallback**.'},
 real:{1:'Go’s own `net/http`, as here. Gin and Echo add some comfort.',6:'Asynq, RabbitMQ or Kafka. `emailQueue` stands in for their libraries here.',7:'Go’s HTTP client waits forever unless you set a timeout. The gobreaker library adds circuit breakers.'}};
