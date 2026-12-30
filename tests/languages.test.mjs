// Goes through the ten languages: every lesson's code in each one, the server model with its experiments,
// and runs the TypeScript and Python code with stand-ins to check it does what the lessons say.
// Java, Kotlin, C#, Go, PHP, Ruby and Rust are only checked for structure here: their compilers aren't needed to run the tests.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
import { open, labelsOk, hudOk, errors, step, finish, out } from './helpers.mjs';

const LANGS = { js: 'JavaScript', ts: 'TypeScript', py: 'Python', java: 'Java', kt: 'Kotlin', cs: 'C#', go: 'Go', php: 'PHP', rb: 'Ruby', rs: 'Rust' };
const WITH_CODE = [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12]; // lesson 9 builds a system instead
const codes = {}; // 'py1' -> the code of lesson 1 in Python; 'py1*' -> after its first switch is flipped

// 1. The lessons, in every language
{
  const { ctx, pg } = await open({ viewport: { width: 1280, height: 800 } }, '#lesson-1', 'languages');
  await pg.click('[data-p="code"]'); if (await pg.locator('[data-f="lang"] option').count() !== Object.keys(LANGS).length) errors.push('lesson 1 does not offer every language');
  const trips = {};
  for (const id in LANGS) {
    await pg.selectOption('#ls', '0'); await pg.click('[data-p="code"]');
    await pg.selectOption('[data-f="lang"]', id);
    for (const n of WITH_CODE) {
      await pg.selectOption('#ls', String(n - 1)); await pg.click('[data-p="code"]');
      const r = await pg.evaluate(() => {
        const $ = q => document.querySelector(q), lines = () => [...document.querySelectorAll('.code .cl')].map(e => e.textContent), o = { seen: [], says: [], dark: [], vals: [] };
        o.code = lines();
        for (let i = 1; ; i++) {
          const on = [...document.querySelectorAll('.cl.on')].map(e => +e.dataset.ln); o.seen.push(...on); if (!on.length) o.dark.push(i);
          o.says.push($('.say').innerText); const v = $('.say code[class=""],.say > code')?.textContent; if (v) o.vals.push(v);
          if (!$('[data-nv="1"]').innerText.includes('Next step')) break;
          $('[data-nv="1"]').click();
        }
        $('[data-p="change"]').click(); o.marks = document.querySelectorAll('.cl.mk').length;
        const sw = $('.knob [role="switch"]'); if (sw) { sw.click(); o.flipped = lines(); o.marks2 = document.querySelectorAll('.cl.mk').length; $('.knob [role="switch"]').click(); }
        $('[data-p="recap"]').click(); o.recap = $('#pbody').textContent;
        return o;
      });
      const tag = `${LANGS[id]} lesson ${n}`, text = [r.code, r.flipped || [], r.says, r.recap].flat().join('\n');
      codes[id + n] = r.code.join('\n'); if (r.flipped) codes[id + n + '*'] = r.flipped.join('\n');
      // A value beside a step, such as “user_id = 7”, has the name it has in this language's code.
      for (const v of r.vals) { const name = /^([$a-z][\w$.]*(?:->\w+|\(\))?) = /.exec(v); if (name && !new RegExp(`(^|[^$\\w])${name[1].replace(/[$().]/g, '\\$&')}(?!\\w)`, 'm').test(codes[id + n])) errors.push(`[${tag}] “${v}”: there is no ${name[1]} in the code`); }
      if (id === 'rs' && n === 2 && !r.vals.includes('TURN = 1')) errors.push('[Rust lesson 2] the counter is TURN; `turn` is what it was before'); // the only listing with both
      if (/¤|undefined|NaN/.test(text)) errors.push(`[${tag}] stray text`);
      if (!r.marks && n !== 5) errors.push(`[${tag}] "Change it" marks no line`);
      if (r.flipped && (!r.marks2 || codes[id + n] === codes[id + n + '*'])) errors.push(`[${tag}] the switch does not change the code`);
      r.code.forEach((l, i) => { if (/\w/.test(l) && !/^\s*(\/\/|#(?!\[)|\}|end\b)/.test(l) && !r.seen.includes(i + 1)) errors.push(`[${tag}] no step explains line ${i + 1}: ${l}`); });
      if (id === 'js') trips[n] = r.dark; else if (r.dark.join() !== trips[n].join()) errors.push(`[${tag}] steps without a line: ${r.dark}, in JavaScript: ${trips[n]}`);
    }
    step(`${LANGS[id]}: ${WITH_CODE.length} lessons`);
  }

  // The choice is kept, and lesson 9 doesn't ask for one
  await pg.selectOption('#ls', '8'); await pg.click('[data-p="change"]');
  if (await pg.locator('#pbody select').count()) errors.push('lesson 9 shows a language picker');
  await pg.evaluate(() => { location.hash = '#lesson-3'; });
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.click('[data-p="code"]');
  if (await pg.inputValue('[data-f="lang"]') !== 'rs') errors.push('a reload forgets the language');
  await pg.selectOption('[data-f="lang"]', 'go');
  if (!(await pg.innerText('.code')).includes('func getProduct')) errors.push('the picker above the code does not switch it');

  // "How Go runs" opens the server model, and the way back leads to the same step
  await pg.click('[data-nv="1"]');
  await pg.click('[data-run]'); await pg.waitForTimeout(800);
  if (!(await pg.innerText('#panel h2')).includes('Inside a Go server')) errors.push('"How Go runs" does not open the server model');
  await pg.click('#crumbs button'); await pg.waitForTimeout(400);
  if (!(await pg.innerText('#panel')).includes('Step 2 of')) errors.push('the way back does not return to the same step');
  await ctx.close();
}

// 2. The server models: [slow service, heavy calculation, crash, the language's own] -> the lowest and highest % of answered requests
const want = {
  js: [[99, 100], [0, 40], [0, 1], [99, 100]], ts: [[99, 100], [0, 40], [0, 1], [99, 100]],
  py: [[99, 100], [90, 99], [97, 100], [30, 70]], java: [[30, 70], [99, 100], [0, 1], [99, 100]],
  kt: [[99, 100], [99, 100], [0, 1], [30, 70]], cs: [[99, 100], [99, 100], [0, 1], [0, 10]],
  go: [[99, 100], [99, 100], [0, 1], [99, 100]], php: [[0, 10], [99, 100], [99, 100], [50, 70]],
  rb: [[0, 10], [85, 99], [97, 100], [99, 100]], rs: [[99, 100], [99, 100], [0, 1], [30, 70]],
};
const DESK = { viewport: { width: 1280, height: 800 } }, all = Object.keys(LANGS);
await Promise.all([['desktop', DESK, all.slice(0, 5)], ['desktop', DESK, all.slice(5)], ['phone', { viewport: { width: 390, height: 760 }, hasTouch: true }, all]].map(async ([name, opts, ids]) => {
  const { ctx, pg } = await open(opts, '#server', name);
  for (const id of ids) {
    const tag = `${name} ${LANGS[id]} server`;
    await pg.selectOption('#lg', id); await pg.waitForTimeout(1300);
    if (!(await pg.textContent('#panel h2')).includes(LANGS[id])) errors.push(`[${tag}] the title does not change`);
    await labelsOk(pg, tag);
    const loud = await pg.locator('.nl:is(.warm, .hot, .down)').allInnerTexts(); if (loud.length) errors.push(`[${tag}] in trouble before any test: ${loud.join(', ')}`);
    if (await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth)) errors.push(`[${tag}] scrolls sideways`);
    if (id === 'php' || id === 'py') await pg.screenshot({ path: join(out, `server-${id}-${name}.png`) });
    if (name === 'phone') continue;
    for (let i = 0; i < 4; i++) {
      await pg.evaluate(i => document.querySelector(`[data-ex="${i}"]`).click(), i); await pg.waitForTimeout(1800);
      await hudOk(pg, tag); await labelsOk(pg, `${tag} test ${i + 1}`);
      const ok = parseFloat(await pg.innerText('#h-ok')), [a, b] = want[id][i];
      if (ok < a || ok > b) errors.push(`[${tag}] test ${i + 1}: ${ok}% answered, expected ${a} to ${b}`);
    }
    if (/undefined|NaN/.test(await pg.textContent('#panel'))) errors.push(`[${tag}] stray text in the panel`);
  }
  if (ids.includes('java') && name === 'desktop') { // a running test carries over when you switch, so you can compare
    await pg.click('[data-ex="2"]'); await pg.selectOption('#lg', 'php'); await pg.waitForTimeout(800);
    if (!(await pg.innerText('.exd')).includes('replaced')) errors.push('switching the language stops the test');
    await pg.click('[data-ex="3"]'); await pg.waitForTimeout(600); // what breaks comes back by itself
    await pg.selectOption('#lg', 'java'); await pg.click('[data-ex="2"]'); await pg.waitForTimeout(6500);
    if (parseFloat(await pg.innerText('#h-ok')) < 99) errors.push('the server does not start again after a crash');
  }
  await ctx.close();
  step(`${name}: ${ids.length} server models`);
}));

// 3. TypeScript: the same program as the JavaScript once the labels are gone
{
  const plain = t => stripTypeScriptTypes(t).replace(/\s+/g, '').replace(/worker\.ts/, 'worker.js').replace(/\{,?\}(?=from)|express,\{[^}]*\}/, 'express');
  for (const n of WITH_CODE) for (const s of ['', '*']) if (codes['ts' + n + s]) try { assert.equal(plain(codes['ts' + n + s]), plain(codes['js' + n + s])); } catch (e) { errors.push(`[TypeScript lesson ${n}${s}] ${e.message.slice(0, 300)}`); }
  step('TypeScript: matches the JavaScript');
}

// 4. Python: run it with stand-ins
{
  const c = k => JSON.stringify(codes['py' + k]);
  const script = `
import asyncio, sys, types
class App:
    def __init__(self): self.r = {}
    def get(self, p): return lambda f: self.r.setdefault('GET ' + p, f)
    def post(self, p): return lambda f: self.r.setdefault('POST ' + p, f)
sys.modules['fastapi'] = types.SimpleNamespace(FastAPI=App)
def load(code, **names): exec(code, names); return names
mug = {'id': '42', 'name': 'Mug', 'price': 9}
class Db:
    reads = 0
    async def find(self, id): self.reads += 1; return mug
    async def find_all(self): return [{'id': '41'}, mug]
    def save(self, o): return types.SimpleNamespace(id=981)
for code in (${c(1)}, ${c('1*')}):
    assert asyncio.run(load(code, db=Db())['app'].r['GET /products/{id}']('42')) == mug
n = load(${c(2)}, is_healthy=lambda s: True); assert ''.join(n['pick_server']() for _ in range(4)) == 'ABCA'
n = load(${c(2)}, is_healthy=lambda s: s != 'B'); assert 'B' not in [n['pick_server']() for _ in range(4)]
n = load(${c('2*')}, is_healthy=lambda s: s != 'B'); assert 'B' in [n['pick_server']() for _ in range(3)]
class Cache(dict):
    async def get(self, k): return dict.get(self, k)
    async def set(self, k, v, ttl): assert ttl == 60; self[k] = v
db = Db(); f = load(${c(3)}, cache=Cache(), db=db)['get_product']
assert asyncio.run(f('42')) == mug and asyncio.run(f('42')) == mug and db.reads == 1
app = App(); load(${c(4)}, app=app, FileResponse=lambda p, headers: (p, headers))
assert app.r['GET /photos/{name}']('mug.jpg') == ('photos/mug.jpg', {'Cache-Control': 'max-age=3600'})
f = load(${c(5)}, replicas=['r1', 'r2'], primary='p', pick_one=lambda l: l[0])['choose_db']
assert f('SELECT * FROM orders') == 'r1' and f('INSERT INTO orders') == 'p'
for code, want in ((${c(6)}, ['answer', 981]), (${c('6*')}, [981, 'answer'])):
    log, jobs, app = [], [], App()
    def task(fn): fn.delay = jobs.append; return fn
    n = load(code, app=app, db=Db(), Order=dict, celery=types.SimpleNamespace(task=task), send_email=log.append)
    assert app.r['POST /orders']({}) == {'ok': True}; log.append('answer')
    for j in jobs: n['send_thanks'](j)
    assert log == want, log
class HTTPError(Exception): pass
class Client:
    wait = 0
    async def get(self, url, timeout):
        assert url == 'http://reviews/42' and timeout == 0.3
        if self.wait > timeout: raise HTTPError()
        return types.SimpleNamespace(json=lambda: [{'stars': 4}])
cl = Client(); f = load(${c(7)}, client=cl, reviews_url='http://reviews/', httpx=types.SimpleNamespace(HTTPError=HTTPError))['get_reviews']
assert asyncio.run(f('42')) == [{'stars': 4}]; cl.wait = 4; assert asyncio.run(f('42')) == []
n = load(${c(8)}, shard_a='A', shard_b='B', shard_c='C')
assert n['hash_of']('ana') == 304 and n['shard_for']('ana') == 'B' and n['hash_of']('ben') == 309 and n['shard_for']('ben') == 'A'
class HTTPException(Exception): pass
class Store(dict):
    async def get(self, k): return dict.get(self, k)
    async def set(self, k, v, ttl): assert ttl == 86400; self[k] = v
shared = Store(); jar = {}
class Res:
    def set_cookie(self, n, v, httponly, secure): assert httponly and secure and len(v) > 30; jar[n] = v
async def check(b): return types.SimpleNamespace(id=7) if b == 'right' else None
async def cart_of(i): return f'cart of {i}'
def again(f, *a):
    try: return asyncio.run(f(*a))
    except HTTPException as e: return e.args[0]
import secrets
for code, second in ((${c(10)}, 'cart of 7'), (${c('10*')}, 401)):
    two = []
    for _ in range(2):
        app = App(); load(code, app=app, RedisStore=lambda: shared, MemoryStore=Store, Login=dict, Response=Res, Cookie=lambda d: d, HTTPException=HTTPException, secrets=secrets, check_password=check, db=types.SimpleNamespace(cart_of=cart_of)); two.append(app.r)
    got = [again(two[0]['POST /login'], 'wrong', Res()), again(two[0]['POST /login'], 'right', Res()), again(two[0]['GET /cart'], jar['session']), again(two[1]['GET /cart'], jar['session']), again(two[1]['GET /cart'], '')]
    assert got == [401, {'ok': True}, 'cart of 7', second, 401], got
for code, made in ((${c(11)}, 1), (${c('11*')}, 0)):
    asked = []
    class Sql:
        async def execute(self, q): asked.append(q)
        async def fetch(self, q, p): asked.append(q); return [p]
    n = load(code, db=Sql()); asyncio.run(n['set_up']()); assert len(asked) == made and asyncio.run(n['orders_of'](7)) == [7]
hits = {}
class Count:
    async def incr(self, k): hits[k] = hits.get(k, 0) + 1; return hits[k]
    async def expire(self, k, s): assert s == 60 and hits[k] == 1
class Mw(App):
    def middleware(self, kind): return lambda f: self.r.setdefault(kind, f)
app = Mw(); load(${c(12)}, app=app, cache=Count(), Request=object, Response=lambda status_code: status_code)
async def go(r): return 'in'
async def many(): return [await app.r['http'](types.SimpleNamespace(client=types.SimpleNamespace(host='198.51.100.9')), go) for _ in range(150)]
got = asyncio.run(many()); assert got.count('in') == 100 and got.count(429) == 50
print('python ok')
`;
  const run = ['python3', 'python'].map(x => spawnSync(x, ['-'], { input: script, encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1' } })).find(r => !r.error && /ok|Error/.test(r.stdout + r.stderr));
  if (!run) step('Python: skipped, it is not installed');
  else if (run.stdout.includes('python ok')) step('Python: runs and does what the lessons say');
  else errors.push('[Python] ' + run.stderr.trim().split('\n').slice(-4).join(' | '));
}

await finish();
