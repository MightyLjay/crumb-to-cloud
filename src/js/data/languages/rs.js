LANGS.rs={name:'Rust',c:'//',kw:'async fn let mut return if while for in match static use await true',nil:'None',
 w:{':id':'{id}',fetch:'get'},
 code:[
k=>`#[tokio::main] ¤1
async fn main() { ¤1
  let app = Router::new() ¤1
    .route("/products/{id}", get(get_product)); ¤3
  let door = TcpListener::bind("0.0.0.0:3000").await.unwrap(); ¤2
  axum::serve(door, app).await.unwrap(); ¤2
}

async fn get_product(Path(id): Path<String>) -> Json<Product> { ¤3 4
${k.all?`  let all = db::find_all().await; ¤*
  let product = all.into_iter().find(|p| p.id == id).unwrap(); ¤*`:`  let product = db::find(&id).await; ¤5 6 *`}
  Json(product) ¤7
}`,
k=>`static SERVERS: [&str; ${k.n}] = [${abc(k,'"')}]; ¤1 *
static TURN: AtomicUsize = AtomicUsize::new(0); ¤2

fn pick_server() -> &'static str { ¤3 8
  let ready: Vec<&str> = SERVERS.into_iter() ¤4 9
${k.health?`    .filter(|s| is_healthy(s)) ¤4 9 *
`:''}    .collect(); ¤4 9${k.health?'':' *'}
  let turn = TURN.fetch_add(1, Ordering::Relaxed); ¤6 9
  ready[turn % ready.len()] ¤5 7 9
}`,
k=>`async fn get_product(id: &str) -> Product { ¤1 8
  if let Some(saved) = cache::get(id).await { ¤2 3 9 10
    return saved; ¤3 10 11
  }

  let product = db::find(id).await; ¤4 5
  cache::set(id, &product, Duration::from_secs(${k.ttl})).await; ¤6 *
  product ¤7
}`,
k=>`let photos = ServiceBuilder::new() ¤3
  .layer(SetResponseHeaderLayer::overriding( ¤4
    CACHE_CONTROL, ¤4
    HeaderValue::from_static("max-age=${k.age}"), ¤4 *
  ))
  .service(ServeDir::new("photos")); ¤5

let app = Router::new().nest_service("/photos", photos); ¤3`,
()=>`fn choose_db(sql: &str) -> &'static Database { ¤1 5
  if sql.starts_with("SELECT") { ¤2 6
    return pick_one(&REPLICAS); ¤3 4
  }
  &PRIMARY ¤6
}`,
k=>`async fn create_order(Json(body): Json<NewOrder>) -> Json<Value> { ¤1
  let order = db::save(body).await; ¤2
  ${k.later?'email_queue::add(&order).await;':'send_email(&order).await;'} ¤3 *
  Json(json!({ "ok": true })) ¤4
}

// src/bin/worker.rs, a separate program
#[tokio::main] ¤5
async fn main() { ¤5
  while let Some(order) = email_queue::next().await { ¤5
    send_email(&order).await; ¤6
  }
}`,
k=>`async fn get_reviews(id: &str) -> Vec<Review> { ¤1
  let answer = CLIENT ¤3 6
    .get(format!("{REVIEWS_URL}{id}")) ¤3 6${k.t?'':' *'}
${k.t?`    .timeout(Duration::from_millis(${k.t})) ¤4 6 7 *
`:''}    .send() ¤3 6
    .await; ¤3 6
  match answer { ¤2
    Ok(res) => res.json().await.unwrap_or_default(), ¤5
    Err(_) => vec![], ¤8 9
  }
}`,
k=>`static SHARDS: [&Database; ${k.n}] = [${shardList(k,x=>'&SHARD_'+x)}]; ¤1 *

fn hash(text: &str) -> usize { ¤3
  let mut sum = 0; ¤3
  for c in text.chars() { ¤4
    sum += c as usize; ¤4
  }
  sum ¤5
}

fn shard_for(customer: &str) -> &'static Database { ¤2 7
  SHARDS[hash(customer) % SHARDS.len()] ¤6 8 *
}`],
 say:{'1.1':'This is Rust. Axum is a library for writing servers, and Tokio runs them. (Import lines are left out.)',
  '1.5':'Ask the database. `.await` means: wait here for the answer, and help other visitors in the meantime.',
  '2.2':'`TURN` counts requests, so it knows whose turn it is. Several threads may count at once, so Rust insists on a counter that’s safe to share: `AtomicUsize`.',
  '2.6':'`fetch_add` has already counted up, so the next request goes to the next server.',
  '2.7':'Server A gets the request and answers it, just like in lesson 1. (The last line of a Rust function is what it gives back.)',
  '7.2':'Rust has no “try”. An answer is either `Ok` or `Err`, and `match` makes you handle both.',
  '7.8':'The answer is an `Err`, so the function returns an empty list. A simple answer like this is called a **fallback**.'},
 real:{1:'Axum, as here, or Actix Web.',6:'RabbitMQ or Redis with a library. `email_queue` stands in for them here.',7:'reqwest, as here, waits forever unless you set a timeout. The tower library adds retries and limits.'}};
