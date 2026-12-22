// Goes through every lesson like a learner would: does every task, reads every code step,
// turns every knob, and runs the example code with stand-ins to check it does what the lesson says.
import assert from 'node:assert/strict';
import http from 'node:http';
import { join } from 'node:path';
import { open, labelsOk, hudOk, errors, step, finish, out } from './helpers.mjs';

const codeOf = pg => pg.$$eval('.code .cl', els => els.map(e => e.textContent).join('\n'));
const codes = {}; // 'lesson' -> its code; 'lesson*' -> after its first switch is flipped

async function tasks(pg, tag) {
  for (let i = 0; ; i++) {
    const left = await pg.locator('.task:not(.ok)').count();
    if (!left) return i;
    await pg.click('.task:not(.ok) [data-do="run"]');
    if (/Add servers until/.test(await pg.innerText('.task:not(.ok) p'))) while (await pg.locator('[data-kb="n"][data-d="1"]:enabled').count()) await pg.click('[data-kb="n"][data-d="1"]');
    const ok = await pg.waitForFunction(n => document.querySelectorAll('.task.ok,.was').length > n, i, { timeout: 20000 }).catch(() => null);
    if (!ok) { errors.push(`[${tag}] task ${i + 1} never completes: ${await pg.innerText('.task:not(.ok) p')} | ${await hudOk(pg, tag)}`); return i; }
    await pg.waitForTimeout(700);
    await labelsOk(pg, `${tag} task ${i + 1}`);
    await hudOk(pg, `${tag} task ${i + 1}`);
  }
}

// 1. Desktop: every lesson but the ninth, all parts except Write, which has its own tests
const fast = pg => pg.evaluate(() => { const b = document.getElementById('spd'); b.click(); b.click(); }); // 4x; the button itself is only shown in Explore
async function play(pg, list) {
  for (const n of list) {
    const tag = `lesson ${n}`;
    await pg.selectOption('#ls', String(n - 1));
    await pg.waitForTimeout(900);
    await labelsOk(pg, `${tag} problem`);
    const now = +(/Answered\D*(\d+)/.exec(await hudOk(pg, tag)) || [])[1]; // the model must start as the text describes it
    if ([1, 3, 7, 10, 11, 12].includes(n) && now !== 100) errors.push(`[${tag}] starts with ${now}% answered, but all should be well`);
    if ([2, 5, 8].includes(n) && !(now < 90)) errors.push(`[${tag}] starts with ${now}% answered, but it should be in trouble`);
    const a = await tasks(pg, `${tag} problem`);

    await pg.click('[data-nv="1"]');
    await pg.waitForTimeout(700);
    codes[n] = await codeOf(pg);
    const lines = codes[n].split('\n'), seen = new Set();
    let steps = 0;
    for (;;) {
      steps++;
      (await pg.$$eval('.cl.on', els => els.map(e => +e.dataset.ln))).forEach(l => seen.add(l));
      await pg.waitForTimeout(steps < 4 ? 1300 : 120);
      if (steps < 4) await labelsOk(pg, `${tag} code step ${steps}`);
      if (steps === 3) await pg.screenshot({ path: join(out, `lesson-${n}-code.png`) });
      if (!(await pg.innerText('[data-nv="1"]')).includes('Next step')) break;
      await pg.focus('[data-nv="1"]'); await pg.keyboard.press('Enter');
      if (await pg.evaluate(() => document.activeElement.dataset.f) !== 'next') errors.push(`[${tag}] focus is lost after "Next step"`);
    }
    lines.forEach((l, i) => { if (/\w/.test(l) && !/^\s*(\/\/|\}|return primary)/.test(l) && !seen.has(i + 1)) errors.push(`[${tag}] no step explains line ${i + 1}: ${l}`); });

    await pg.click('[data-nv="1"]');
    await pg.waitForTimeout(900);
    await labelsOk(pg, `${tag} change`);
    const b = await tasks(pg, `${tag} change`);
    await pg.screenshot({ path: join(out, `lesson-${n}-change.png`) });
    // every knob, all the way down and up
    await pg.click('[data-p="change"]');
    const sw = pg.locator('.knob [role="switch"]');
    if (await sw.count()) { await sw.first().click(); codes[n + '*'] = await codeOf(pg); await pg.waitForTimeout(700); await labelsOk(pg, `${tag} switch`); await sw.first().click(); }
    for (const d of ['-1', '1']) for (let i = 0; i < 6; i++) { const k = pg.locator(`.knob [data-d="${d}"]:not([disabled])`); if (!await k.count()) break; await k.first().click(); await pg.waitForTimeout(600); await labelsOk(pg, `${tag} knob`); }

    await pg.click('[data-p="recap"]');
    await pg.waitForTimeout(300);
    if (!(await pg.innerText('#ls option:checked')).startsWith('✓')) errors.push(`[${tag}] is not marked as done`);
    step(`${tag}: ${a} + ${b} tasks, ${steps} code steps`);
  }
}
{
  const size = { viewport: { width: 1280, height: 800 } };
  const [{ ctx, pg }, two, three] = await Promise.all([1, 2, 3].map(() => open(size, '', 'lessons')));
  if (!(await pg.innerText('#panel')).includes('Lesson 1 of 12')) errors.push('a first visit does not start at lesson 1');
  await fast(pg); await fast(two.pg); await fast(three.pg);
  await Promise.all([play(pg, [12, 7, 8]), play(two.pg, [1, 2, 3, 4]), play(three.pg, [5, 6, 10, 11])]); // three pages at once, to save time
  await two.ctx.close(); await three.ctx.close();

  // Tapping a component opens its card, and the lesson comes back
  await pg.click('.nl:has-text("Shard A")'); // not the servers: they are connected to everything, so nothing would fade
  if (!(await pg.innerText('#panel')).includes('Works like')) errors.push('tapping a component in a lesson shows nothing');
  await pg.waitForTimeout(200);
  if (!await pg.locator('.nl.far').count()) errors.push('tapping a component does not fade the others');
  await pg.click('[data-act="ov"]');
  if (!await pg.locator('.lnav').count()) errors.push('the lesson does not come back after a component');

  // "Tell me more" stays open when the panel redraws
  await pg.selectOption('#ls', '2');
  await pg.click('[data-p="change"]');
  await pg.click('.task:not(.ok) [data-do="run"]'); await pg.waitForSelector('.task.ok', { timeout: 20000 });
  await pg.click('.task:not(.ok) [data-do="run"]'); await pg.waitForSelector('.task.ok .more', { timeout: 20000 });
  await pg.click('.task.ok .more summary');
  await pg.click('.knob [data-d="-1"]');
  if (!await pg.locator('.task.ok .more[open]').count()) errors.push('"Tell me more" closes by itself');

  // 2. Lesson 9: play it through
  await pg.selectOption('#ls', '8');
  await pg.waitForTimeout(900);
  const up = async (id, times) => { for (let i = 0; i < times; i++) await pg.click(`[data-kb="${id}"][data-d="1"]`); };
  const flip = async id => { await pg.click(`button[role="switch"][data-kb="${id}"]`); await pg.waitForTimeout(700); await labelsOk(pg, `lesson 9 ${id}`); };
  const goal = async g => { if (!await pg.waitForFunction(n => [...document.querySelectorAll('.task.ok')].some(t => t.textContent.includes(`Goal ${n}:`)), g, { timeout: 25000 }).catch(() => null)) errors.push(`[lesson 9] goal ${g} not reached: ${await hudOk(pg, 'lesson 9')} | ${(await pg.innerText('#panel .note')).slice(0, 60)}`); };
  await pg.click('[data-kb="srv"][data-d="1"]');
  if (!(await pg.innerText('#log')).includes('load balancer')) errors.push('[lesson 9] a second server without a load balancer gives no hint');
  await flip('lb'); await up('srv', 3); await pg.click('[data-do="run"]'); await goal(1);
  await flip('cache'); await up('srv', 11); await pg.click('[data-do="run"]'); await goal(2);
  await flip('q'); await goal(3);
  await pg.click('.task:not(.ok) [data-do="run"]'); await goal(4);
  await flip('cdn'); for (let i = 0; i < 7; i++) await pg.click('[data-kb="srv"][data-d="-1"]');
  await goal(5);
  codes[9] = await codeOf(pg);
  for (let i = 0; i < 3; i++) { await up('rep', 1); await pg.waitForTimeout(600); } // everything built at once
  await labelsOk(pg, 'lesson 9 full');
  await pg.screenshot({ path: join(out, 'lesson-9.png') });
  step('lesson 9: all five goals reached');

  // 3. Progress survives a reload; Explore still works
  await pg.evaluate(() => { location.hash = ''; });
  await pg.reload(); await pg.waitForTimeout(1200);
  if (!(await pg.innerText('#panel')).includes('Lesson 9 of 12')) errors.push('reload does not return to the last lesson');
  await pg.click('#mode [data-m="explore"]'); await pg.waitForTimeout(800);
  if (!await pg.locator('[data-ex]').count()) errors.push('Explore does not show the experiments');
  await pg.click('#mode [data-m="learn"]'); await pg.waitForTimeout(500);
  if (!await pg.locator('.lnav').count()) errors.push('Learn does not come back');
  await ctx.close();
}

// 4. The example code really does what the lessons say
const Async = Object.getPrototypeOf(async () => {}).constructor;
const run = (code, names, end = '') => new Async(...Object.keys(names), code.replace(/^import .*$/m, '') + '\n' + end)(...Object.values(names));
const fakeApp = () => { const r = {}; return { r, get: (p, h) => { r['GET ' + p] = h; }, post: (p, h) => { r['POST ' + p] = h; }, listen: p => { r.port = p; } }; };
const mug = { id: '42', name: 'Mug', price: 9 };
const check = async (name, fn) => { try { await fn(); } catch (e) { errors.push(`[code ${name}] ${e.message}`); } };

for (const key of ['1', '1*']) await check(key, async () => {
  const app = fakeApp(); let sent, reads = 0;
  await run(codes[key], { express: () => app, db: { find: async id => (reads++, id === '42' ? mug : null), findAll: async () => (reads += 2, [{ id: '41' }, mug]) } });
  await app.r['GET /products/:id']({ params: { id: '42' } }, { json: x => { sent = x; } });
  assert.equal(sent, mug); assert.equal(app.r.port, 3000); assert.equal(reads, key === '1' ? 1 : 2);
});
await check('2', async () => {
  let pick = await run(codes[2], { isHealthy: () => true }, 'return pickServer');
  assert.equal([pick(), pick(), pick(), pick()].join(''), 'ABCA');
  pick = await run(codes[2], { isHealthy: s => s !== 'B' }, 'return pickServer');
  assert.ok(![pick(), pick(), pick(), pick()].includes('B'));
  pick = await run(codes['2*'], { isHealthy: s => s !== 'B' }, 'return pickServer');
  assert.ok([pick(), pick(), pick()].includes('B'));
});
await check('3', async () => {
  const m = new Map(); let asked = 0;
  const get = await run(codes[3], { cache: { get: async k => m.get(k) ?? null, set: async (k, v, o) => { assert.equal(o.ttl, 60); m.set(k, v); } }, db: { find: async () => (asked++, mug) } }, 'return getProduct');
  assert.equal(await get('42'), mug); assert.equal(await get('42'), mug); assert.equal(asked, 1);
});
await check('4', async () => {
  const app = fakeApp(), log = [];
  await run(codes[4], { app });
  app.r['GET /photos/:name']({ params: { name: 'mug.jpg' } }, { set: (...a) => log.push(a.join(': ')), sendFile: (f, o) => log.push(o.root + '/' + f) });
  assert.deepEqual(log, ['Cache-Control: max-age=3600', 'photos/mug.jpg']);
});
await check('5', async () => {
  const choose = await run(codes[5], { replicas: ['r1', 'r2'], primary: 'p', pickOne: l => l[0] }, 'return chooseDb');
  assert.equal(choose('SELECT * FROM orders'), 'r1'); assert.equal(choose('INSERT INTO orders'), 'p');
});
for (const key of ['6', '6*']) await check(key, async () => {
  const app = fakeApp(), log = [], jobs = []; let work;
  const Worker = function (name, fn) { assert.equal(name, 'email'); work = fn; };
  await run(codes[key], { app, Worker, db: { save: async b => ({ id: 981, ...b }) }, emailQueue: { add: async (n, d) => { jobs.push({ data: d }); } }, sendEmail: async o => { log.push('email ' + o.id); } });
  await app.r['POST /orders']({ body: { item: 'Mug' } }, { json: () => log.push('answer') });
  for (const j of jobs) await work(j);
  assert.deepEqual(log, key === '6' ? ['answer', 'email 981'] : ['email 981', 'answer']);
});
await check('7', async () => {
  let wait = 0; const srv = http.createServer((q, r) => setTimeout(() => r.end('[{"stars":4}]'), wait)).listen(0); await new Promise(r => srv.once('listening', r));
  const get = await run(codes[7], { reviewsUrl: `http://127.0.0.1:${srv.address().port}/` }, 'return getReviews');
  assert.deepEqual(await get('42'), [{ stars: 4 }]);
  wait = 4000; const t = Date.now(); assert.deepEqual(await get('42'), []); assert.ok(Date.now() - t < 1500);
  srv.closeAllConnections(); srv.close();
});
await check('8', async () => {
  const [shardFor, hash] = await run(codes[8], { shardA: 'A', shardB: 'B', shardC: 'C' }, 'return [shardFor, hash]');
  assert.equal(hash('ana'), 304); assert.equal(shardFor('ana'), 'B'); assert.equal(hash('ben'), 309); assert.equal(shardFor('ben'), 'A');
});
for (const key of ['10', '10*']) await check(key, async () => { // logging in and opening the cart, on two servers
  const shared = new Map(), sent = [], res = { cookie: (n, v, o) => { assert.ok(o.httpOnly && o.secure); sent.cookie = { [n]: v }; }, json: x => sent.push(x), sendStatus: c => sent.push(c) };
  const store = m => class { async get(k) { return m.get(k) ?? null; } async set(k, v, o) { assert.equal(o.ttl, 86400); m.set(k, v); } };
  const names = { crypto: globalThis.crypto, checkPassword: async b => b.password === 'right' ? { id: 7 } : null, db: { cartOf: async id => `cart of ${id}` } }, servers = [];
  for (let i = 0; i < 2; i++) { const app = fakeApp(); servers.push(app); await run(codes[key], { ...names, app, RedisStore: store(shared), MemoryStore: store(new Map()) }); }
  await servers[0].r['POST /login']({ body: { password: 'wrong' } }, res); await servers[0].r['POST /login']({ body: { password: 'right' } }, res);
  await servers[0].r['GET /cart']({ cookies: sent.cookie }, res); await servers[1].r['GET /cart']({ cookies: sent.cookie }, res); await servers[1].r['GET /cart']({ cookies: {} }, res);
  assert.deepEqual([...sent], [401, { ok: true }, 'cart of 7', key === '10' ? 'cart of 7' : 401, 401]);
});
for (const key of ['11', '11*']) await check(key, async () => {
  const asked = [], [setUp, ordersOf] = await run(codes[key], { db: { query: async (q, p) => { asked.push(q); return { rows: p }; } } }, 'return [setUp, ordersOf]');
  await setUp(); assert.equal(asked.length, key === '11' ? 1 : 0); assert.deepEqual(await ordersOf(7), [7]);
  assert.deepEqual(asked, [...(key === '11' ? ['CREATE INDEX ON orders (customer_id)'] : []), 'SELECT * FROM orders WHERE customer_id = $1']);
});
await check('12', async () => {
  const n = {}, clock = []; let limit, let_in = 0, no = 0;
  await run(codes[12], { app: { use: f => { limit = f; } }, cache: { incr: async k => (n[k] = (n[k] || 0) + 1), expire: async (k, s) => { clock.push(k, s); } } });
  for (let i = 0; i < 150; i++) await limit({ ip: '198.51.100.9' }, { sendStatus: c => { assert.equal(c, 429); no++; } }, () => { let_in++; });
  await limit({ ip: '203.0.113.7' }, {}, () => { let_in++; });
  assert.deepEqual([let_in, no, clock.join()], [101, 50, 'hits:198.51.100.9,60,hits:203.0.113.7,60']);
});
await check('9', async () => { for (const p of ['server', 'balancer', 'cache', 'database', 'queue', 'worker']) assert.match(codes[9], new RegExp(`^  ${p}: +\\{ .+ \\}$`, 'm')); });
step('example code: runs and does what the lessons say');

await finish();
