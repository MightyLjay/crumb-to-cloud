LANGS.rb={name:'Ruby',c:'#',kw:'class def end do return if rescue true nil',val:{'10.5':'session id = "9f3c7ab2…"','10.10':'user_id = 7'},nil:'nil',
 w:{turn:'$turn',fetch:'Faraday.get',hash:'hash_of','max-age':'expires_in'},
 code:[
k=>`# config/routes.rb
get "/products/:id", to: "products#show" ¤3

# products_controller.rb
class ProductsController < ApplicationController ¤1
  def show ¤3
    id = params[:id] ¤4
${k.all?`    all = Product.all.to_a ¤*
    product = all.find { |p| p.id == id.to_i } ¤*`:`    product = Product.find(id) ¤5 6 *`}
    render json: product ¤7
  end
end

# start it: bin/rails server -p 3000 ¤2`,
k=>`SERVERS = [${abc(k,'"')}] ¤1 *
$turn = 0 ¤2

def pick_server ¤3 8
  ready = ${k.health?'SERVERS.select { |s| healthy?(s) }':'SERVERS'} ¤4 9 *
  server = ready[$turn % ready.size] ¤5 9
  $turn = $turn + 1 ¤6 9
  server ¤7 9
end`,
k=>`def get_product(id) ¤1 8
  saved = Rails.cache.read(id) ¤2 3 9
  return saved if saved ¤3 10 11

  product = Product.find(id) ¤4 5
  Rails.cache.write(id, product, expires_in: ${k.ttl}) ¤6 *
  product ¤7
end`,
k=>`class PhotosController < ApplicationController ¤3
  def show ¤3
    expires_in ${k.age}, public: true ¤4 *
    name = File.basename(params[:name]) ¤5
    send_file Rails.root.join("photos", name) ¤5
  end
end`,
()=>`def choose_db(sql) ¤1 5
  if sql.start_with?("SELECT") ¤2 6
    return REPLICAS.sample ¤3 4
  end
  PRIMARY ¤6
end`,
k=>`class OrdersController < ApplicationController ¤1
  def create ¤1
    order = Order.create!(item: params[:item]) ¤2
    ThanksJob.${k.later?'perform_later':'perform_now'}(order) ¤3 *
    render json: { ok: true } ¤4
  end
end

# thanks_job.rb, run by a separate program
class ThanksJob < ApplicationJob ¤5
  def perform(order) ¤5
    send_email(order) ¤6
  end
end`,
k=>k.t?`def get_reviews(id) ¤1
  res = Faraday.get(REVIEWS_URL + id) do |req| ¤3 6
    req.options.timeout = ${k.t/1000} ¤4 6 7 *
  end
  JSON.parse(res.body) ¤5
rescue Faraday::Error ¤2 8
  [] ¤8 9
end`:`def get_reviews(id)
  res = Faraday.get(REVIEWS_URL + id) ¤*
  JSON.parse(res.body)
rescue Faraday::Error
  []
end`,
k=>`SHARDS = [${shardList(k,x=>'SHARD_'+x)}] ¤1 *

def hash_of(text) ¤3
  sum = 0 ¤3
  text.each_char { |c| sum += c.ord } ¤4
  sum ¤5
end

def shard_for(customer) ¤2 7
  SHARDS[hash_of(customer) % SHARDS.size] ¤6 8 *
end`,
null, // lesson 9 has its own listing
k=>`# config/environments/production.rb
config.cache_store = :${k.shared?'redis_cache_store':'memory_store'} ¤1 *
config.session_store :cache_store ¤1

class SessionsController < ApplicationController ¤2
  def create ¤2
    user = User.authenticate_by(email: params[:email], ¤3
                                password: params[:password]) ¤3
    return head :unauthorized unless user ¤4

    session[:user_id] = user.id ¤5 6 7
    render json: { ok: true } ¤7
  end
end

class CartsController < ApplicationController ¤8
  def show ¤8
    user_id = session[:user_id] ¤9 10
    return head :unauthorized unless user_id ¤10
    render json: Cart.find_by(user_id: user_id) ¤11 12
  end
end`,
k=>`class IndexOrders < ActiveRecord::Migration[8.0] ¤1
  def change ¤1
    ${k.ix?'add_index :orders, :customer_id':'# no index on customer_id'} ¤1 2 5 9 *
${k.more?`    # and ${k.more} more indexes ¤*
`:''}  end
end

def orders_of(customer) ¤3
  Order.where(customer_id: customer).to_a ¤4 6 7 8
end`,
k=>`class ApplicationController < ActionController::Base ¤1
  before_action :limit # in front of everything else ¤1

  def limit ¤1 8
    key = "hits:" + request.remote_ip ¤2
    hits = Rails.cache.increment(key, 1, expires_in: 60.seconds) ¤3 4 5 9

    ${k.max<1e8?`head :too_many_requests if hits > ${k.max}`:'# no limit: everyone gets in'} ¤6 10 *
  end ¤7
end`],
 say:{'1.1':'This is Ruby. Rails is its toolkit for websites, and a **controller** is the part that answers requests.',
  '1.2':'This line starts it. The server then waits for requests on port 3000. A **port** is like a numbered door into the computer.',
  '1.5':'Ask the database. This **thread**, one of a few workers inside your program, waits for the answer. Other threads help other visitors.',
  '2.7':'Server A gets the request and answers it, just like in lesson 1. (The last line of a Ruby method is what it gives back.)',
  '4.4':'The important line. It sticks a note on the photo: “you may keep a copy for 3,600 seconds”, which is one hour. `public` means a CDN may keep one too.',
  '6.3':'Don’t send the email yet. `perform_later` writes it on a to-do list, the **queue**. That takes about a millisecond.',
  '7.2':'Look at `rescue` near the bottom. If anything above it goes wrong, Ruby jumps there instead of crashing.',
  '7.8':'The code jumps to `rescue` and returns an empty list. A simple answer like this is called a **fallback**.',
  '10.5':'This one line does three things. First it makes a **session id**: a long random number that nobody can guess.',
  '10.6':'Second, it writes in the shared store that this number belongs to user 7.',
  '10.7':'Third, it puts the number in a **cookie**: a small note that Ana’s browser keeps, and sends along with every request from now on.',
  '10.1':'These settings tell Rails where to remember who is logged in: in Redis, one shared place that every server can reach. That’s the **session store**.',
  '11.4':'This asks for all orders of customer 7. Rails turns it into **SQL**, the language of databases.',
  '12.1':'Every request now passes through this method first. Rails calls it a **callback**; most other toolkits say **middleware**.',
  '12.5':'So start the clock: `expires_in` makes the counter disappear after 60 seconds, and then counting starts again.',
  '12.7':'Then let it through. A `before_action` that gives no answer hands over to the normal code of the shop.',
  '12.10':'That’s too many. `too_many_requests` is **429**, which means “try again later”. The shop never even sees this request.'},
 real:{1:'Ruby on Rails, as here, or Sinatra for something tiny.',5:'Rails has this built in: name a writing and a reading database in `database.yml`.',6:'Rails’ own jobs, as here, with Sidekiq or Solid Queue doing the work.',7:'Faraday, as here. Ruby’s own HTTP library gives up after 60 seconds if you don’t set a timeout.',
  10:'Rails’ own sessions, as here. Out of the box, Rails keeps the whole session in a sealed cookie instead, which needs no store at all.',11:'Rails’ Active Record, as here.',12:'Rails 8 has this built in: `rate_limit to: 100, within: 1.minute`.'}};
