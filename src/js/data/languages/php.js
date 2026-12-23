LANGS.php={name:'PHP',c:'//',kw:'function return if foreach as try catch class implements use public new true array string int',sigil:'$$$&',val:{'7.8':'[] (no reviews)','10.4':'$ok = true','10.5':'session id = "9f3c7ab2…"','10.10':'$user->id = 7'},nil:'null',
 w:{':id':'{id}',turn:'$turn',ready:'$ready',product:'$product',fetch:'get',hash:'hashOf'},
 code:[
k=>`// routes/web.php ¤1
Route::get('/products/{id}', function (string $id) { ¤3 4
${k.all?`  $all = Product::all(); ¤*
  $product = $all->firstWhere('id', $id); ¤*`:`  $product = Product::find($id); ¤5 6 *`}
  return response()->json($product); ¤7
});

// start it: php artisan serve --port=3000 ¤2`,
k=>`$servers = [${abc(k)}]; ¤1 *
$turn = 0; ¤2

function pickServer(array $servers, int &$turn): string { ¤3 8
  $ready = ${k.health?`array_values(array_filter($servers, 'isHealthy'))`:'$servers'}; ¤4 9 *
  $server = $ready[$turn % count($ready)]; ¤5 9
  $turn = $turn + 1; ¤6 9
  return $server; ¤7 9
}`,
k=>`function getProduct(string $id) { ¤1 8
  $saved = Cache::get($id); ¤2 3 9
  if ($saved) return $saved; ¤3 10 11

  $product = Product::find($id); ¤4 5
  Cache::put($id, $product, ${k.ttl}); ¤6 *
  return $product; ¤7
}`,
k=>`Route::get('/photos/{name}', function (string $name) { ¤3
  return response()->file(storage_path("photos/$name"), [ ¤5
    'Cache-Control' => 'max-age=${k.age}', ¤4 *
  ]);
});`,
()=>`function chooseDb(string $sql): Database { ¤1 5
  if (str_starts_with($sql, 'SELECT')) { ¤2 6
    return pickOne(replicas()); ¤3 4
  }
  return primary(); ¤6
}`,
k=>`Route::post('/orders', function (Request $request) { ¤1
  $order = Order::create($request->only('item', 'email')); ¤2
  SendThanks::${k.later?'dispatch':'dispatchSync'}($order); ¤3 *
  return ['ok' => true]; ¤4
});

// SendThanks.php, run by a separate program
class SendThanks implements ShouldQueue { ¤5
  use Queueable; ¤5
  public function __construct(public Order $order) {} ¤5

  public function handle(): void { ¤5
    sendEmail($this->order); ¤6
  }
}`,
k=>`function getReviews(string $id): array { ¤1
  try { ¤2
    return Http::timeout(${k.t/1000}) ¤4 6 7 *
      ->get(REVIEWS_URL . $id) ¤3 6
      ->json(); ¤5
  } catch (Exception $e) { ¤8
    return []; ¤8 9
  }
}`,
k=>`$shards = [${shardList(k,x=>'$shard'+x)}]; ¤1 *

function hashOf(string $text): int { ¤3
  $sum = 0; ¤3
  foreach (mb_str_split($text) as $c) $sum += mb_ord($c); ¤4
  return $sum; ¤5
}

function shardFor(string $customer, array $shards): Database { ¤2 7
  return $shards[hashOf($customer) % count($shards)]; ¤6 8 *
}`,
null, // lesson 9 has its own listing
k=>`// .env: SESSION_DRIVER=${k.shared?'redis':'file'} ¤1 *

Route::post('/login', function (Request $request) { ¤2
  $ok = Auth::attempt($request->only('email', 'password')); ¤3 6
  if (!$ok) abort(401); ¤4

  $request->session()->regenerate(); ¤5 7
  return ['ok' => true]; ¤7
});

Route::get('/cart', function (Request $request) { ¤8
  $user = $request->user(); ¤9 10
  if (!$user) abort(401); ¤10
  return Cart::firstWhere('user_id', $user->id); ¤11 12
});`,
k=>`Schema::table('orders', function (Blueprint $table) { ¤1
  ${k.ix?"$table->index('customer_id');":'// no index on customer_id'} ¤1 2 5 9 *
${k.more?`  // and ${k.more} more indexes ¤*
`:''}});

function ordersOf(int $customer) { ¤3
  return Order::where('customer_id', $customer) ¤4 6
    ->get(); ¤4 6 7 8
}`,
k=>`class Limit { // in front of everything else ¤1
  public function handle(Request $request, Closure $next) { ¤1 8
    $key = 'hits:' . $request->ip(); ¤2
    $hits = Redis::incr($key); ¤3 4 9
    if ($hits === 1) Redis::expire($key, 60); ¤5

    ${k.max<1e8?`if ($hits > ${k.max}) abort(429);`:'// no limit: everyone gets in'} ¤6 10 *
    return $next($request); ¤7
  }
}`],
 say:{'1.1':'This is PHP. Laravel is the toolkit most people use, and this file lists the addresses your shop answers.',
  '1.2':'This starts it while you’re building. On a real server, a program called NGINX waits for requests and hands them to PHP. A **port** is like a numbered door into the computer.',
  '1.5':'Ask the database. This PHP process does nothing else until the answer is back. Other visitors get another process.',
  '2.2':'`$turn` counts requests, so it knows whose turn it is. (PHP forgets its variables after every request, so a real version keeps this number in a shared store.)',
  '2.6':'Count up, so the next request goes to the next server. The `&` above means: change the original, not a copy.',
  '6.3':'Don’t send the email yet. `dispatch` writes it on a to-do list, the **queue**. That takes about a millisecond.',
  '10.5':'Give her a fresh **session id**: a long random number that nobody can guess.',
  '10.6':'`attempt` has already noted that this is user 7. Laravel writes that down in the shared store, under the new number.',
  '10.7':'Laravel also puts the number in a **cookie**: a small note that Ana’s browser keeps, and sends along with every request from now on.',
  '10.1':'This setting tells Laravel where to remember who is logged in: in Redis, one shared place that every server can reach. That’s the **session store**. (The setting `file` would use each server’s own disk.)',
  '11.4':'This asks for all orders of customer 7. Laravel turns it into **SQL**, the language of databases.'},
 real:{1:'Laravel, as here, or Symfony. WordPress is written in PHP too.',5:'Laravel has this built in: give it a `read` and a `write` address in its settings.',6:'Laravel’s own queues, as here. `php artisan queue:work` starts a worker.',7:'Laravel’s `Http` gives up after 30 seconds if you don’t set a timeout. 0 turns that off.',
  10:'Laravel’s own login and sessions, as here.',11:'Laravel’s Eloquent, as here.',12:'Laravel has this built in: `throttle:100,1` allows 100 requests a minute.'}};
