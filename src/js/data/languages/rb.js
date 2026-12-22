LANGS.rb={name:'Ruby',c:'#',kw:'class def end do return if rescue true nil',nil:'nil',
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
end`],
 say:{'1.1':'This is Ruby. Rails is its toolkit for websites, and a **controller** is the part that answers requests.',
  '1.2':'This line starts it. The server then waits for requests on port 3000. A **port** is like a numbered door into the computer.',
  '1.5':'Ask the database. This **thread**, one of a few workers inside your program, waits for the answer. Other threads help other visitors.',
  '2.7':'Server A gets the request and answers it, just like in lesson 1. (The last line of a Ruby method is what it gives back.)',
  '4.4':'The important line. It sticks a note on the photo: “you may keep a copy for 3,600 seconds”, which is one hour. `public` means a CDN may keep one too.',
  '6.3':'Don’t send the email yet. `perform_later` writes it on a to-do list, the **queue**. That takes about a millisecond.',
  '7.2':'Look at `rescue` near the bottom. If anything above it goes wrong, Ruby jumps there instead of crashing.',
  '7.8':'The code jumps to `rescue` and returns an empty list. A simple answer like this is called a **fallback**.'},
 real:{1:'Ruby on Rails, as here, or Sinatra for something tiny.',5:'Rails has this built in: name a writing and a reading database in `database.yml`.',6:'Rails’ own jobs, as here, with Sidekiq or Solid Queue doing the work.',7:'Faraday, as here. Ruby’s own HTTP library gives up after 60 seconds if you don’t set a timeout.'}};
