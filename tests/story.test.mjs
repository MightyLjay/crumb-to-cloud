// The stories, the menu and the simple view: what a beginner sees. Every beat of every lesson does what its sentence says, the picture gets four fifths of the screen,
// Back and a reload bring you to the same picture, and Explore and Build work without the details.
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { open, inside, labelsOk, errors, step, finish, SYSTEMS } from './helpers.mjs';

const no = (tag, m) => errors.push(`[${tag}] ${m}`);
const url = inside('story' + (process.env.ONLY || '')), file = fileURLToPath(url);
writeFileSync(file, readFileSync(file, 'utf8').replace('window.lab={', 'window.lab={data:{STORIES,EXPS,SHORT,GOALS,PLACES,TILES,LESSONS,CHALLENGES,SC,IN,KIT},get fly(){return fly},'));
const VIEWS = {
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, small: { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }, side: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true },
  low: { viewport: { width: 734, height: 310 }, hasTouch: true, isMobile: true }, // an iPhone on its side, between the bars of Safari
  // What is left of an iPhone 15 and an iPhone SE between the bars of the browser.
  tiny: { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true },
  bars: { viewport: { width: 393, height: 659 }, hasTouch: true, isMobile: true }, mini: { viewport: { width: 375, height: 553 }, hasTouch: true, isMobile: true },
  desk: { viewport: { width: 1440, height: 900 } }, laptop: { viewport: { width: 1180, height: 700 } }, tablet: { viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true },
};

// What must be true after each sentence: 'lesson.beat', with + after the button was pressed, or +0 and +1 for a choice. ok: the share that gets an answer, u: how full a part is, avg: the wait in ms.
const WANT = {
  '1.4': 'ok>.99', '1.4+': 'ok<.8&&u.app>1&&u.db<1', '1.5+': 'ok<.8&&u.app>1&&u.db<.5',
  '2.1': 'ok<.9&&u.app>1', '2.1+': 'ok>.99', '2.2+': 'ok<.01&&down("app")', '2.3': 'ok>.99&&u.a<1', '2.4+': 'ok>.99&&down("b")', '2.5': 'ok<.95&&u.a>1&&u.b>1&&u.c>1', '2.5+': 'ok>.99&&!!N.d',
  '3.2': 'ok>.99', '3.2+': 'ok<.9&&u.db>1&&u.app<1', '3.3+': 'ok>.99&&u.db<.5', '3.5+': '/old/.test(N.cache.note)', '3.6': 'ok>.99',
  '4.2': 'avg>150', '4.2+': 'avg>150', '4.3+': 'avg<60', '4.5+': 'avg>150', '4.6': 'ok>.99',
  '5.1': 'ok<.9&&u.db>1', '5.1+': 'ok>.99&&u.db<1&&u.rep<1', '5.2': 'ok<.95&&u.rep>1&&u.db<1', '5.2+': 'ok>.99', '5.3': 'ok>.99', '5.3+': 'ok<.95&&u.db>1&&u.rep<1', '5.4': 'ok>.99',
  '6.2': 'avg>700', '6.2+': 'ok<.01&&down("mail")', '6.3': 'avg>700&&ok>.99', '6.3+': 'avg<150&&ok>.99', '6.5+': 'ok>.99&&down("wk")&&N.q.outs[0].bl>20', '6.6': 'ok>.99&&!down("wk")',
  '7.2': 'ok>.99', '7.2+': 'ok<.5&&u.app>1', '7.3+': 'ok<.6&&u.app>1', '7.4+': 'ok>.99', '7.5': 'ok>.99',
  '8.1': 'ok<.9&&u.db>1', '8.1+': 'ok<.9&&u.db>1', '8.2+': 'ok>.99', '8.4': 'ok>.99', '8.4+': 'ok<.95&&u.a>1&&u.b<.6&&u.c<.6', '8.5': 'ok>.99',
  '9.1': 'ok>.99', '9.2': 'ok<.9&&u.app>1&&u.db<1', '9.2+0': 'ok>.99', '9.2+1': 'ok<.9&&u.app>1', '9.3': 'ok<.9&&u.db>1&&u.app<1', '9.3+0': 'ok<.9&&u.db>1', '9.3+1': 'ok>.99', '9.4': 'buy>.45', '9.4+0': 'buy>.45', '9.4+1': 'buy<.15&&ok>.99', '9.5': 'ok>.99', '9.5+': 'ok>.99', '9.6': 'ok>.99&&avg<200',
  '10.2': 'ok>.99', '10.2+': 'ok<.8', '10.3': 'ok<.8', '10.3+': 'ok>.99&&!!N.store', '10.5+': 'ok>.99&&down("a")', '10.6': 'ok>.99&&!down("a")',
  '11.2': 'ok>.99', '11.2+': 'ok<.5&&u.tbl>1', '11.3+': 'ok<.5&&u.tbl>1', '11.4+': 'ok>.99&&!!N.idx', '11.6': 'ok>.99',
  '12.1': 'ok>.99', '12.1+': 'ok<.5&&u.app>1', '12.2+': 'ok<.9&&u.app>1', '12.3+': 'ok>.99&&u.app<1', '12.4+': 'ok<.9', '12.5': 'ok>.99',
};
// The one-line texts of the experiments, checked 9 seconds after Run. was: before it.
const SEEN = {
  web: ['u.rep>1&&u.db<1', 'ok<.9&&u.app>1&&u.rep<1&&u.db<1', 'was.ok>ok-.001', 'u.db>1&&N.app.n>3'], tail: ['Math.abs(p99-was.p99)<200', 'p99<500&&was.p99>1000', 'avg>was.avg*1.5'],
  scale: ['u.sa>1&&u.sb<.6&&u.sc<.6', 'ok>.99&&N.q.outs.some(e=>e.bl>20)', 'down("sb")&&u.sa<1&&u.sc<1&&ok<.95', 'u.sa>1&&u.sb>1&&u.sc>1&&N.app.n>4'],
  streaming: ['u.org>1&&ok<.9', 'down("cdn")&&u.org>1&&ok<.5', 'u.cas>1', 'ok>.99&&N.tq.outs.some(e=>e.bl>5)'], chat: ['ok<.6&&u.ws>1', 'ok<.01', 'ok>.99&&down("push")', 'ok>.99&&u.ws>.75'],
  rides: ['ok<.995&&u.match>1', 'ok<.6&&u.loc>1', 'ok>.99&&u.geo>.5'], k8s: ['u.ord>1&&u.pay>1&&ok<.9', 'ok>.99', 'ok<.9&&u.pay>1', 'ok>.99'],
};
const FACTS = 's=>{const N=s.N,ok=1-s.err,avg=s.avg,u=Object.fromEntries(s.nodes.map(n=>[n.id,n.util])),down=id=>N[id].down,buy=parseFloat(document.querySelector("#clock output").textContent);';
// What a picture is made of: the parts, what is broken, the traffic, the switches. The cabinet of lesson 11 fills up over a few seconds, so how fast it is doesn’t count.
const picture = () => { const { cur, ls } = window.lab; return JSON.stringify([cur.nodes.map(n => [n.id, n.n, n.down, +n.cap, n.id === 'tbl' ? 0 : n.capMul]), Math.round(cur.traffic), ls.k, ls.step, ls.did]); };
const pass = (pg, secs) => pg.evaluate(secs => { const { tick } = window.lab; for (let i = 0; i < secs * 10; i++) tick(window.lab.cur, .1); }, secs);

// What is true on every screen: nothing scrolls or sticks out, the picture has its room, the sentence is short and fully in view, and all parts are in the picture.
const LOOK = least => {
  const o = [], W = innerWidth, H = innerHeight, q = s => document.querySelector(s), card = q('#panel').getBoundingClientRect(), t = q('#pbody h2:not(.vh)'), r = t && t.getBoundingClientRect();
  if (document.documentElement.scrollWidth > W || q('#panel').scrollHeight > q('#panel').clientHeight + 1) o.push('something scrolls');
  const share = 1 - card.width * card.height / (W * H); if (share < least) o.push(`the picture gets ${Math.round(share * 100)}% of the screen`);
  if (card.bottom > H + 1 || card.right > W + 1) o.push('the card sticks out');
  if (!t) o.push('no sentence'); else { const c = document.createRange(); c.selectNodeContents(t); const b = c.getBoundingClientRect(); if (b.top < r.top - 3 || b.bottom > r.bottom + 3 || b.right > r.right + 1) o.push(`“${t.innerText}” doesn’t fit`); if (/\*\*|undefined|NaN|`/.test(t.innerText)) o.push(`“${t.innerText}”`); if (t.innerText.split(/\s+/).length > 18) o.push(`“${t.innerText}” is too long`); }
  for (const b of document.querySelectorAll('#pbody .nv button')) { const c = b.getBoundingClientRect(); if (c.left < -1 || c.right > W + 1 || c.bottom > H + 1 || b.scrollWidth > b.clientWidth + 1) o.push(`the button “${b.innerText}” sticks out`); if (c.height < 44) o.push(`the button “${b.innerText}” is only ${Math.round(c.height)} px high`); }
  const { cur, cam, THREE } = window.lab, s = q('#stage').getBoundingClientRect(), tops = ['menu', 'more', 'meter'].map(i => document.getElementById(i).getBoundingClientRect()).filter(b => b.width);
  for (const n of cur.nodes) { const at = y => { const v = new THREE.Vector3(n.d.x, y, n.d.z).project(cam); return [s.left + (v.x + 1) / 2 * s.width, s.top + (1 - v.y) / 2 * s.height]; }, [x, y0] = at(n.v.top), [, y1] = at(0); if (x < 8 || x > W - 8 || y0 < 0 || y1 > s.bottom + 2) o.push(`${n.name} is out of the picture`); else if (tops.some(b => x > b.left && x < b.right && [.15, .5, .85].some(k => y0 + (y1 - y0) * k > b.top && y0 + (y1 - y0) * k < b.bottom))) o.push(`${n.name} is behind a button`); }
  return o;
};
// The camera has arrived.
const still = pg => pg.evaluate(() => new Promise(done => { let was = '', n = 0; const end = performance.now() + 4000, f = () => { const now = window.lab.cam.position.toArray().join(); n = now === was ? n + 1 : 0; was = now; n > 6 || performance.now() > end ? done() : requestAnimationFrame(f); }; f(); }));
const LEAST = { phone: .82, bars: .8, mini: .78, small: .79, side: .79, low: .66, desk: .84, laptop: .8, tablet: .83 };

let beats = 0, said = 0;
// Plays a whole story, and looks at every picture. deep: checks what the model does instead, then goes all the way back, and reloads. It presses faster than a person can, so not with the mouse: the page takes that for a double click.
async function tell(pg, name, n, deep) {
  await pg.selectOption('#ls', String(n - 1)); const hit = sel => deep ? pg.evaluate(sel => { const e = document.querySelector(sel); if (!e || e.disabled) throw new Error('no ' + sel); e.click(); }, sel) : pg.click(sel), total = await pg.evaluate(n => window.lab.data.STORIES[n - 1].length, n), kept = [], seen = async (key) => {
    beats++; await pg.waitForTimeout(deep ? 60 : 500);
    if (!deep) { await still(pg); const tag = `${name} ${key}`; await labelsOk(pg, tag); for (const m of await pg.evaluate(LOOK, LEAST[name])) no(tag, m); return; }
    const want = WANT[key]; if (!want) return; said++; await pass(pg, 14); await pg.waitForTimeout(150); const r = await pg.evaluate(`(${FACTS}return [!!(${want}),'answered '+ok.toFixed(2)+', wait '+Math.round(avg)+' ms, full: '+s.nodes.filter(n=>n.util>1).map(n=>n.id)]})(window.lab.cur)`);
    if (!r[0]) no(`story ${key}`, `“${await pg.innerText('#pbody h2')}” But: ${r[1]}`);
  };
  for (let b = 1; b <= total; b++) {
    const key = `${n}.${b}`, at = await pg.evaluate(() => window.lab.ls.step + 1); if (at !== b) { no(name, `lesson ${n}: at beat ${at}, not ${b}`); return; }
    if (deep) kept.push(await pg.evaluate(picture)); await seen(key);
    if (await pg.locator('[data-ac]').count()) { await hit('[data-ac]'); await seen(key + '+'); }
    else if (await pg.locator('[data-pk]').count()) { const ok = await pg.evaluate(([n, b]) => window.lab.data.STORIES[n - 1][b - 1].pick.findIndex(p => p.ok), [n, b]); await hit(`[data-pk="${1 - ok}"]`); await seen(`${key}+${1 - ok}`); if (!await pg.locator(`[data-pk="${ok}"]:enabled`).count()) { no(name, `lesson ${n}: no second try`); return; } await pg.waitForTimeout(400); await hit(`[data-pk="${ok}"]`); await seen(`${key}+${ok}`); }
    if (b < total) { await pg.waitForTimeout(40); await hit('[data-nv="1"]'); }
  }
  const end = await pg.evaluate(n => [document.querySelector('.ln.key')?.innerText, window.lab.data.LESSONS[n - 1].recap.key, (localStorage.getItem('sal-done') || '').split(',').includes(String(n - 1))], n);
  if (end[0] !== end[1] || !end[2]) no(name, `lesson ${n} ends with ${end}`);
  if (!deep) return;
  // Back, all the way: every picture is the one from before, first with what you did in it and then without.
  for (let b = total - 1; b > 0; b--) {
    await hit('[data-nv="-1"]'); await pg.waitForTimeout(30); let now = await pg.evaluate(picture);
    if (JSON.parse(now)[4] != null) { if (JSON.parse(now)[3] !== b - 1) no('back', `lesson ${n}: not at beat ${b}`); if (b === Math.ceil(total / 2)) { const was = now, line = await pg.innerText('#pbody h2'); await pg.reload(); await pg.waitForTimeout(900); if (await pg.evaluate(picture) !== was || await pg.innerText('#pbody h2') !== line) no('reload', `lesson ${n}, beat ${b}: was ${was}\n   now ${await pg.evaluate(picture)}`); } await hit('[data-nv="-1"]'); await pg.waitForTimeout(30); now = await pg.evaluate(picture); }
    if (now !== kept[b - 1]) no('back', `lesson ${n}, beat ${b}: was ${kept[b - 1]}\n   now ${now}`);
  }
}

const deep = async list => { const { ctx, pg } = await open({ ...VIEWS.desk, simple: true }, '#lesson-1', 'story', null, url); for (const n of list) await tell(pg, 'story', n, true); await ctx.close(); };
const looks = async (name, list) => { const { ctx, pg } = await open({ ...VIEWS[name], simple: true }, '#lesson-1', name, null, url); for (const n of list) await tell(pg, name, n); await ctx.close(); step(`${name}: the stories of lessons ${list.join(', ')} fit`); };

// The menu leads everywhere, shows where you are, and brings you back to where you were.
async function menu() {
  const { ctx, pg } = await open({ ...VIEWS.phone, simple: true }, '', 'menu', null, url), here = () => pg.innerText('#here'), go = async sel => { await pg.tap('#menu'); await pg.waitForTimeout(150); await pg.tap('#nav ' + sel); await pg.waitForTimeout(400); };
  if (await here() !== 'Lesson 1' || !/^These people/.test(await pg.innerText('#pbody h2'))) no('menu', 'a first visit doesn’t start with the story of lesson 1');
  // The pictures are drawn one after another, which takes longer on a busy computer.
  await pg.tap('#menu'); await pg.waitForFunction(() => [...document.querySelectorAll('#nav .tile img')].every(e => e.src.length > 2000), null, { timeout: 10000 }).catch(() => {});
  const tiles = await pg.evaluate(() => { const d = window.lab.data; return [[...document.querySelectorAll('#nav .tile')].map(e => [e.innerText.trim(), e.querySelector('img').src.length > 2000, e.offsetHeight >= 44]), d.LESSONS.length + d.CHALLENGES.length + 1 + Object.keys(d.PLACES).length, [d.TILES.lessons.length, d.TILES.builds.length, d.GOALS.length].join() === [d.LESSONS.length, d.CHALLENGES.length + 1, d.CHALLENGES.length + 1].join()]; });
  if (tiles[0].length !== tiles[1] || !tiles[2]) no('menu', `${tiles[0].length} places instead of ${tiles[1]}`); for (const [t, img, big] of tiles[0]) if (!t || !img || !big) no('menu', `“${t}” has no picture, no name, or is too small`);
  await pg.keyboard.press('Escape'); if (await pg.evaluate(() => document.getElementById('nav').open || document.activeElement.id !== 'menu')) no('menu', 'Escape doesn’t close it, or loses the focus');
  await go('[data-ls="4"]'); if (await here() !== 'Lesson 5') no('menu', 'lesson 5 doesn’t open'); await pg.tap('[data-ac]'); await pg.waitForTimeout(300); const was = await pg.evaluate(picture);
  await go('[data-sc="chat"]'); if (!/Chat/.test(await here())) no('menu', 'the chat system doesn’t open'); await go('[data-bs="2"]'); if (await here() !== 'Challenge 2') no('menu', 'challenge 2 doesn’t open');
  await go('[data-ls="4"]'); if (await pg.evaluate(picture) !== was) no('menu', `lesson 5 was ${was}\n   now ${await pg.evaluate(picture)}`);
  await go('[data-p="code"]'); if (!await pg.locator('#strip .cl').count()) no('menu', 'the code of the lesson doesn’t open'); await go('[data-st="0"]'); if (!await pg.evaluate(() => document.body.classList.contains('calm'))) no('menu', 'no way back to the story');
  await pg.tap('#menu'); await pg.tap('#sky'); await pg.waitForTimeout(500); if (await pg.evaluate(() => document.documentElement.dataset.theme) !== 'dark' || !await pg.locator('#nav .tile img').count()) no('menu', 'no dark colours'); await pg.tap('#sky');
  const run = () => pg.evaluate(() => window.lab.G.play), on = await run(); await pg.tap('#calmer'); if (await run() === on || !/go on/.test(await pg.innerText('#calmer'))) no('menu', 'Pause doesn’t pause'); await pg.tap('#calmer'); await pg.tap('#nx');
  await ctx.close(); step('the menu leads everywhere and back');
}

// Explore without the details: every experiment has its own sentence, and the model does what it says. A part you tap has a card.
async function explore(name) {
  const { ctx, pg } = await open({ ...VIEWS[name], simple: true }, '#web', name, null, url); let n = 0;
  const gaps = await pg.evaluate(() => { const { SC, IN, EXPS, SHORT, PLACES } = window.lab.data, o = []; for (const [k, d] of [...Object.entries(SC), ...Object.entries(IN).map(([k, d]) => ['in:' + k, d])]) { if (!SHORT[k] || SHORT[k].split(' ').length > 18) o.push(k + ' has no short sentence'); if (k !== 'server' && (EXPS[k] || []).length !== d.exps.length) o.push(k + ' has no sentence for every experiment'); (EXPS[k] || []).forEach(t => { if (t.split(' ').length > 18) o.push('too long: ' + t); }); if (SC[k] && !PLACES[k]) o.push(k + ' isn’t in the menu'); } return o; }); gaps.forEach(m => no('explore', m));
  for (const id of SYSTEMS) {
    await pg.selectOption('#sc', id); await pg.waitForTimeout(500); const tag = `${name} ${id}`, look = async w => { n++; if (id !== 'k8s' || name !== 'side') for (const m of await pg.evaluate(LOOK, LEAST[name] - .02)) no(`${tag}, ${w}`, m); };
    await look('at first'); const all = await pg.locator('[data-ex]').count(); if (all < 3) no(tag, `only ${all} experiments`);
    for (let i = 0; i < all; i++) {
      if (name === 'desk' && SEEN[id]) await pg.evaluate(() => { const L = window.lab, { SC } = L.data; void SC; L.G.play = false; }); const was = await pg.evaluate(() => { const L = window.lab; if (L.cur.t < 4) for (let k = 0; k < 60; k++) L.tick(L.cur, .1); const a = L.cur.waits.slice(0, Math.min(L.cur.asked, L.cur.waits.length)).sort(); return { ok: 1 - L.cur.err, avg: L.cur.avg, p99: a[Math.floor(a.length * .99)] }; });
      const chip = pg.locator(`[data-ex="${i}"]`); await chip.scrollIntoViewIfNeeded(); await chip.click(); await pg.waitForTimeout(350); const txt = await pg.innerText('#pbody h2');
      if (id !== 'server' && txt !== await pg.evaluate(([id, i]) => window.lab.data.EXPS[id][i], [id, i])) no(tag, `experiment ${i + 1} says “${txt}”`); if (await chip.getAttribute('aria-pressed') !== 'true') no(tag, `experiment ${i + 1} doesn’t show as on`);
      if (!await chip.evaluate(e => { const a = e.getBoundingClientRect(), b = e.closest('.tray').getBoundingClientRect(); return a.left > b.left - 2 && a.right < b.right + 2; })) no(tag, `experiment ${i + 1} is running, but its button is outside the row`);
      await look(`experiment ${i + 1}`);
      if (name === 'desk' && SEEN[id]) { await pass(pg, 13); const r = await pg.evaluate(`(${FACTS}const was=${JSON.stringify(was)},a=s.waits.slice(0,Math.min(s.asked,s.waits.length)).sort(),p99=a[Math.floor(a.length*.99)];return [!!(${SEEN[id][i]}),'answered '+ok.toFixed(2)+', wait '+Math.round(avg)+' ms, p99 '+Math.round(p99)+', was '+JSON.stringify(was)+', full: '+s.nodes.filter(n=>n.util>1).map(n=>n.id)]})(window.lab.cur)`); if (!r[0]) no(tag, `“${txt}” But: ${r[1]}`); }
      await pg.click('[data-heal]'); await pg.waitForTimeout(350); if (await pg.locator('[data-heal]').count() || await pg.evaluate(() => window.lab.cur.nodes.some(n => n.down))) no(tag, 'Repair everything doesn’t repair everything');
    }
    const part = pg.locator('.nl:not([style*="opacity: 0"])').nth(2); await part.click(); await pg.waitForTimeout(400); if (!await pg.locator('.who').count()) no(tag, 'a tapped part has no card'); else { await look('a part'); if (await pg.locator('[data-act="fail"]').count()) { await pg.click('[data-act="fail"]'); await pg.waitForTimeout(400); if (!await pg.locator('[data-act="revive"]').count()) no(tag, 'a part can’t be repaired'); else await pg.click('[data-act="revive"]'); } await pg.waitForTimeout(400); await pg.click('[data-act="ov"]'); if (await pg.locator('.who').count()) no(tag, 'no way back from a part'); }
  }
  for (const k of ['web/cache', 'web/db', 'k8s/ord']) { await pg.evaluate(h => { location.hash = '#' + h; }, k); await pg.waitForTimeout(900); for (const m of await pg.evaluate(LOOK, LEAST[name] - .02)) no(`${name} ${k}`, m); await pg.click('[data-ex="0"]'); await pg.waitForTimeout(400); for (const m of await pg.evaluate(LOOK, LEAST[name] - .02)) no(`${name} ${k}, experiment`, m); await pg.click('#crumbs button'); await pg.waitForTimeout(700); }
  // The other view has everything, and stays until you leave it.
  await pg.click('#more'); await pg.waitForTimeout(400); const full = () => pg.evaluate(() => !document.body.classList.contains('calm') && !!document.getElementById('dock').offsetHeight); if (!await full()) no(name, 'Details shows no details'); await pg.reload(); await pg.waitForTimeout(1200); if (!await full()) no(name, 'a reload forgets the details'); await pg.click('#more'); await pg.waitForTimeout(400); if (await full()) no(name, 'no way back to the simple view');
  await ctx.close(); step(`${name}: ${n} pictures of Explore in the simple view`);
}

// The first challenge without the details: hint, tray, connecting, a test and Next. Then a wrong answer.
async function build(name) {
  const { ctx, pg } = await open({ ...VIEWS[name], simple: true }, '#build-1', name, null, url), ok = async w => { await pg.waitForTimeout(400); for (const m of await pg.evaluate(LOOK, name === 'desk' || name === 'phone' ? .72 : .5)) if (m !== 'no sentence') no(`${name} build, ${w}`, m); }, line = () => pg.innerText('#pbody h2'), press = async s => { await pg.locator(s).first().click(); await ok(s); };
  await ok('at first'); const goal = await line(); await press('[data-b="hint"]'); if (await line() === goal) no(name, 'the hint is the goal');
  await press('[data-b="tray"]'); await press('[data-add="app"]'); if (await line() !== 'Server') no(name, 'the new part has no card'); await press('[data-join]'); await press('[data-b="home"]'); await press('[data-b="tray"]'); await press('[data-add="db"]'); await press('[data-join]'); await press('[data-b="home"]');
  await press('[data-b="test"]'); await pg.waitForSelector('.ln.yes', { timeout: 25000 }).catch(() => no(name, 'the challenge isn’t solved')); await ok('solved'); await press('.nv .btn.go'); if (await pg.innerText('#here') !== 'Challenge 2') no(name, 'Next doesn’t lead to challenge 2');
  await press('[data-b="test"]'); await pg.waitForSelector('.ln.no', { timeout: 25000 }).catch(() => no(name, 'a wrong answer looks right')); await ok('not solved'); await press('[data-b="undo"], [data-b="tray"]');
  await ctx.close(); step(`${name}: a challenge solved, and one not, in the simple view`);
}

// In the challenge about the slow email everybody gets an answer, so ten happy faces would say that nothing is wrong. There, a clock shows how long an order takes: red at first, and green once a worker sends the emails.
async function slow(name) {
  const { ctx, pg } = await open({ ...VIEWS[name], simple: true }, '#build-4', name, null, url), press = async s => { await pg.locator(s).first().click(); await pg.waitForTimeout(400); }, id = t => pg.evaluate(t => window.lab.bd.d.parts.find(p => p.t === t).id, t);
  const clock = () => pg.evaluate(() => ({ on: !document.getElementById('clock').hidden && document.getElementById('faces').hidden, secs: parseFloat(document.querySelector('#clock output').textContent), hot: document.querySelector('#clock b').className, says: document.getElementById('meter').getAttribute('aria-label') }));
  await pg.waitForTimeout(1500); let c = await clock(); if (!c.on || !(c.secs > .8 && c.secs < 1.1) || c.hot !== 'hot' || !/^Buying a mug takes/.test(c.says)) no(`${name} slow email`, 'at first the clock shows ' + JSON.stringify(c));
  for (const m of await pg.evaluate(LOOK, .5)) no(`${name} slow email`, m);
  const server = await id('app'), mail = await id('notify'); await press('[data-b="tray"]'); await press('[data-add="queue"]'); const queue = await id('queue'); await press(`[data-join="${server}"]`); await press('[data-b="home"]'); await press('[data-b="tray"]'); await press('[data-add="worker"]'); await press(`[data-join="${queue}"]`); await press(`[data-join="${mail}"]`); await press('[data-b="home"]');
  await pg.waitForTimeout(2500); c = await clock(); if (!c.on || !(c.secs < .13) || c.hot) no(`${name} slow email`, 'with a queue the clock shows ' + JSON.stringify(c));
  await pg.evaluate(() => { location.hash = '#build-5'; }); await pg.waitForTimeout(900); if ((await clock()).on) no(`${name} slow email`, 'the next challenge isn’t about waiting, and has a clock');
  await ctx.close(); step(`${name}: the slow email has a clock, from red to green`);
}

// A tablet held upright is taller than wide, so the model stands upright too, and fills the picture.
async function upright(w, h) {
  const { ctx, pg } = await open({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, simple: true }, '#lesson-1', `upright${w}`, null, url), tag = `upright ${w}×${h}`; let least = 9;
  for (const k of ['lesson-3', 'lesson-5-change', 'lesson-9-write', 'build-3', 'build-5', ...SYSTEMS]) {
    await pg.evaluate(k => { location.hash = k; }, k); await pg.waitForTimeout(300); await pg.waitForFunction(() => !window.lab.fly, null, { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(300);
    const [share, out] = await pg.evaluate(() => { const s = document.getElementById('gl').getBoundingClientRect(), { cur, cam, THREE } = window.lab, at = (q, y) => { const v = new THREE.Vector3(q.d.x, y, q.d.z).project(cam); return [(v.x + 1) / 2 * s.width, (1 - v.y) / 2 * s.height]; }, up = cur.nodes.map(q => at(q, q.v.top)), low = cur.nodes.map(q => at(q, 0)); return [(Math.max(...low.map(p => p[1])) - Math.min(...up.map(p => p[1]))) / s.height, cur.nodes.filter((q, i) => [up[i], low[i]].some(([x, y]) => x < 0 || x > s.width || y < 0 || y > s.height)).map(q => q.name)]; });
    least = Math.min(least, share); if (share < .5) no(tag, `${k}: the model gets ${Math.round(share * 100)}% of the height`); if (out.length) no(tag, `${k}: out of the picture: ${out.join(', ')}`); }
  await ctx.close(); step(`${tag}: the model fills at least ${Math.round(least * 100)}% of the height`);
}

// A small laptop, or one that’s zoomed in: wide, but low. The card is one row there, so the model gets the height, and no name is cut off or behind something.
async function zoomed(w, h) {
  const { ctx, pg } = await open({ viewport: { width: w, height: h }, simple: true }, '#lesson-1', `zoomed${w}`, null, url), tag = `zoomed ${w}×${h}`, go = async k => { await pg.evaluate(k => { location.hash = k; }, k); await pg.waitForTimeout(300); await pg.waitForFunction(() => !window.lab.fly, null, { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(400); }; let n = 0;
  const look = async (k, most) => { n++; const wrong = () => pg.evaluate(most => { const o = [], box = e => e.getBoundingClientRect(), t = e => (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 30), shown = e => box(e).width > 2 && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > .3, over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3, p = box(document.getElementById('panel'));
      const lie = ['#here', '#more', '#meter', '#panel'].map(q => document.querySelector(q)).filter(e => e && shown(e)).map(box); for (const e of [...document.querySelectorAll('.nl')].filter(shown)) { const r = box(e); if (r.top < 0 || r.left < 0 || r.right > innerWidth) o.push(`“${t(e)}” is cut off`); if (lie.some(b => over(b, r))) o.push(`“${t(e)}” is behind something`); }
      const c = [...document.querySelectorAll('#pbody :is(button,input,textarea,.ln,.coins)')].filter(e => shown(e) && !e.closest('.vh')); c.forEach((e, i) => { const r = box(e); if (r.right > p.right + 1 || r.left < p.left - 1 || r.bottom > p.bottom + 1) o.push(`“${t(e)}” sticks out of the card`); for (const f of c.slice(i + 1)) if (!e.contains(f) && !f.contains(e) && over(r, box(f))) o.push(`“${t(e)}” lies on “${t(f)}”`); });
      if (p.height > innerHeight * most) o.push(`the card takes ${Math.round(100 * p.height / innerHeight)}% of the height`); return o; }, most);
    let m = await wrong(); if (m.length) { await pg.waitForTimeout(1200); m = await wrong(); } for (const x of m) no(tag, `${k}: ${x}`); };
  for (const k of ['lesson-1', 'lesson-5', 'lesson-7-code', 'lesson-2-change', 'lesson-8-change', 'lesson-9-write', 'lesson-11-write', 'build', 'build-5', ...SYSTEMS, 'web/db', 'k8s/bus']) { await go(k); await look(k, .28); } await go('lesson-12-recap'); await look('lesson-12-recap', .38);
  for (const k of ['build', 'build-5']) { await go(k); await pg.click('[data-b="tray"]'); await pg.waitForTimeout(500); await look(`${k}, the parts`, .28); } await pg.click('[data-add="queue"]'); await pg.waitForTimeout(900); await look('a new part', .28);
  await ctx.close(); step(`${tag}: ${n} screens with a low card and whole names`);
}

// A challenge with a budget says what every part and the whole shop cost. And the buttons under the sentence hold their own words, also with four in a row on the smallest phone.
async function coins(name) {
  const { ctx, pg } = await open({ ...VIEWS[name], simple: true }, '#build-3', name, null, url), tag = `${name} coins`, press = async s => { await pg.locator(s).first().click(); await pg.waitForTimeout(400); };
  const row = async w => { for (const m of await pg.evaluate(() => { const box = document.getElementById('panel').getBoundingClientRect(), L = [...document.querySelectorAll('#pbody .nv>*')].map(e => ({ e, r: e.getBoundingClientRect(), t: e.innerText.trim() })).filter(x => x.r.width > 2 && (x.t || x.e.matches('.btn')) && getComputedStyle(x.e).position !== 'absolute').sort((a, b) => a.r.left - b.r.left), o = [];
      L.forEach(({ e, r, t }, i) => { const g = document.createRange(), s = getComputedStyle(e), pad = e.matches('.btn:not(.rd)') ? 5 : 0; g.selectNodeContents(e); const q = g.getBoundingClientRect(); // the words need some room, and the web font is wider than the one in this test
        if (t && q.height > parseFloat(s.fontSize) * 1.9) o.push(`“${t}” is on two lines`); if (q.left < r.left + pad || q.right > r.right - pad) o.push(`“${t || e.getAttribute('aria-label')}” sticks out of its button`); if (r.right > box.right + 1) o.push(`“${t}” runs off the card`);
        const n = L[i + 1]; if (n && n.r.left < r.right + 3 && Math.min(n.r.bottom, r.bottom) - Math.max(n.r.top, r.top) > 4) o.push(`“${t}” touches “${n.t}”`); if (e.matches('.btn') && (r.width < 43.5 || r.height < 43.5)) o.push(`“${t}” is only ${Math.round(r.width)} × ${Math.round(r.height)}`); });
      return o; })) no(`${tag}, ${w}`, m); if (w !== 'the parts') for (const m of await pg.evaluate(LOOK, .5)) no(`${tag}, ${w}`, m); };
  const purse = async (w, v, over = false) => { const r = await pg.evaluate(() => { const c = document.querySelector('#pbody .coins'); return c && [c.innerText.match(/\d+\/\d+/)?.[0], c.getAttribute('aria-label'), c.matches('.bad')]; }); if (!r || r[0] !== `${v}/120` || r[1] !== `Your shop costs ${v} of 120 coins a day` || r[2] !== over) no(`${tag}, ${w}`, `the shop costs ${v}, and the card says ${JSON.stringify(r)}`); };
  const cost = () => pg.evaluate(() => window.lab.bd.d.parts.reduce((a, p) => a + (window.lab.data.KIT[p.t].price || 0) * (p.n || 1), 0));
  await row('at first'); if (await pg.getByRole('heading', { level: 1 }).count() !== 1) no(tag, 'a screen reader finds no main heading'); await press('[data-b="tray"]'); await row('the parts'); if (!await pg.getByRole('heading', { name: 'Add a part' }).count()) no(tag, 'the parts have no heading for a screen reader'); const v = await cost(); await purse('the parts', v);
  const tags = await pg.evaluate(() => [...document.querySelectorAll('[data-add]')].map(b => [b.dataset.add, parseInt(b.querySelector('i')?.innerText), window.lab.data.KIT[b.dataset.add].price])); if (!tags.length || tags.some(([, a, b]) => a !== b)) no(tag, `prices: ${tags.join(' ')}`);
  await press('[data-add="app"]'); await row('a new server'); await purse('a new server', v + 10); await press('[data-b="plus"]'); await purse('two servers', v + 20); for (let i = 0; i < 6; i++) await press('[data-b="plus"]'); await purse('eight servers', await cost(), await cost() > 120); await row('eight servers');
  await press('[data-b="home"]'); await row('something to undo'); await press('[data-b="test"]'); await row('testing'); await pg.waitForSelector('[data-b="hint"]', { timeout: 60000 }); await pg.waitForTimeout(500); await row('a failed test'); await press('[data-b="hint"]'); await row('a hint');
  await pg.evaluate(() => { location.hash = '#build'; }); await pg.waitForTimeout(900); await press('[data-b="tray"]'); if (await pg.locator('.coins,[data-add] i').count()) no(tag, 'the free build has no budget, and shows coins'); await press('[data-add="cdn"]'); await press('[data-b="home"]'); await row('the free build, with undo');
  await ctx.close(); step(`${name}: the buttons of a challenge fit, and it says what your shop costs`);
}

// The free build has no goal, so you send people in yourself. The card says what happens, and the hints lead to a shop that can take it, one step at a time.
async function free(name) {
  const { ctx, pg } = await open({ ...VIEWS[name], simple: true }, '#build', name, null, url), tag = `${name} free build`, line = () => pg.innerText('#pbody h2'), press = async s => { await pg.locator(s).first().click(); await pg.waitForTimeout(400); };
  const ok = async w => { for (const m of await pg.evaluate(LOOK, .5)) no(`${tag}, ${w}`, m); if (await pg.evaluate(() => { const e = document.querySelector('.nv'); return e.scrollWidth > e.clientWidth + 1; })) no(`${tag}, ${w}`, 'the buttons don’t fit'); };
  const until = async (re, w) => { await pg.waitForFunction(r => new RegExp(r).test(document.querySelector('#pbody h2').innerText), re.source, { timeout: 12000 }).catch(async () => no(`${tag}, ${w}`, `it says “${await line()}”`)); await ok(w); };
  const sees = (w, f) => pg.evaluate(f).then(x => { if (!x) no(`${tag}, ${w}`, 'the model does something else'); }), part = async t => { await pg.evaluate(t => [...document.querySelectorAll('.nl')].find(e => e.innerText.startsWith(t)).click(), t); await pg.waitForTimeout(400); };
  await ok('at first'); await press('[data-b="crowd"]'); await ok('just sent'); await until(/^Server is full/, 'a crowd'); await sees('a crowd', () => window.lab.cur.err > .3 && window.lab.cur.traffic === 1200);
  const hint = async re => { if (!re.test(await line())) no(tag, `the hint is “${await line()}”`); await ok('a hint'); };
  await press('[data-b="hint"]'); await hint(/^More servers behind a load balancer share the work\.$/); await press('[data-b="tray"]'); await press('[data-add="lb"]'); await press('[data-b="home"]'); await hint(/^Connect the visitors to the load balancer\.$/);
  await part('Load balancer'); await press('[data-join="u"]'); await press('[data-join="p1"]'); await part('Visitors'); await press('[data-cut="p1"]'); await part('Server'); await press('[data-b="plus"]'); await press('[data-b="plus"]'); await press('[data-b="home"]');
  await until(/^Everyone gets an answer\. Can it take even more/, 'three servers'); await sees('three servers', () => window.lab.cur.err < .005 && window.lab.cur.traffic === 1200); await press('[data-b="crowd"]'); await until(/full/, 'the biggest crowd'); await sees('the biggest crowd', () => window.lab.cur.err > .3 && window.lab.cur.traffic === 4800);
  await press('[data-b="hint"]'); await press('[data-b="fewer"]'); await until(/^Build what you like/, 'fewer people'); await sees('fewer people', () => window.lab.cur.err < .005 && window.lab.cur.traffic === 300); await part('Server'); await press('[data-b="break"]'); await press('[data-b="home"]'); await until(/broken/, 'a broken server'); if (await pg.locator('[data-b="crowd"]').count()) no(tag, 'more people for a broken shop');
  // A shop that can take the biggest crowd.
  await pg.evaluate(() => localStorage.setItem('sal-build', JSON.stringify({ at: 0, d: { 0: { parts: [{ id: 'u', t: 'users', x: -11, z: 0 }, { id: 'p1', t: 'cdn', x: -7, z: 0 }, { id: 'p2', t: 'lb', x: -3, z: 0 }, { id: 'p3', t: 'app', x: 1.5, z: 0, n: 8 }, { id: 'p4', t: 'cache', x: 7.5, z: -4.5 }, { id: 'p5', t: 'db', x: 7.5, z: 0 }], links: [['u', 'p1'], ['p1', 'p2'], ['p2', 'p3'], ['p3', 'p4'], ['p3', 'p5']] } }, w: {}, ok: [], saved: [] })));
  await pg.reload(); await pg.waitForTimeout(1200); await press('[data-b="crowd"]'); await until(/^Everyone gets an answer\. Can/, 'a strong shop'); await press('[data-b="crowd"]'); await until(/biggest crowd/, 'a strong shop, all people'); await sees('a strong shop', () => window.lab.cur.err < .005 && window.lab.cur.traffic === 4800);
  await ctx.close(); step(`${name}: the free build, with two crowds and hints`);
}

// With the keyboard, with reduced motion, and by tapping the part the button is about.
async function ways() {
  { const { ctx, pg } = await open({ ...VIEWS.desk, simple: true }, '#lesson-2', 'arrows', null, url); for (let i = 0; i < 10; i++) { await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(120); } if (await pg.innerText('#here') !== 'Lesson 3') no('arrows', `after 10 presses: ${await pg.innerText('#here')}, ${await pg.innerText('#pbody h2')}`); await pg.keyboard.press('ArrowLeft'); await pg.waitForTimeout(200); if (!await pg.locator('.ln.key').count()) no('arrows', 'back doesn’t lead to the end of lesson 2'); await ctx.close(); }
  { const { ctx, pg } = await open({ ...VIEWS.phone, simple: true }, '#lesson-2', 'tap', null, url); await pg.locator('.nl', { hasText: 'Server' }).tap(); await pg.waitForTimeout(300); if (await pg.evaluate(() => window.lab.ls.did) !== 0) no('tap', 'a tap on the green part doesn’t do what the button does'); await pg.waitForTimeout(400); await pg.locator('.nl', { hasText: 'Server' }).tap(); await pg.waitForTimeout(300); if (!await pg.locator('.who').count()) no('tap', 'a second tap doesn’t show the part'); await pg.tap('.nv .go'); await pg.waitForTimeout(200); if (await pg.locator('.who').count() || await pg.evaluate(() => window.lab.ls.did) !== 0) no('tap', 'the way back to the story leads somewhere else'); await ctx.close(); }
  { const { ctx, pg } = await open({ ...VIEWS.desk, simple: true, reducedMotion: 'reduce' }, '#lesson-1', 'reduced motion', null, url); for (let i = 0; i < 3; i++) { await pg.click('[data-nv="1"]'); await pg.waitForTimeout(150); if (await pg.evaluate(() => document.getAnimations().filter(a => a.effect.getComputedTiming().duration > 50).length)) no('reduced motion', 'something moves'); } await pg.waitForTimeout(400); await pg.click('[data-ac]'); await pg.waitForTimeout(2500); if (await pg.locator('#faces .no').count() < 2) no('reduced motion', 'the button changes nothing'); const at = () => pg.evaluate(() => window.lab.fly && window.lab.fly.t); await pg.evaluate(() => { location.hash = '#lesson-3'; }); await pg.waitForTimeout(500); const a = await at(); await pg.waitForTimeout(500); if (a == null || a !== await at()) no('reduced motion', 'the letter flies'); await ctx.close(); }
  { const { ctx, pg } = await open({ ...VIEWS.desk, simple: true }, '#lesson-3', 'letter', null, url), words = new Set(); for (let i = 0; i < 80; i++) { words.add(await pg.innerText('#tag')); await pg.waitForTimeout(90); } if (!words.has('The mug?') || !words.has('9 coins')) no('letter', `the letter only says ${[...words]}`); await ctx.close(); }
  step('arrow keys, tapping the green part, reduced motion, and the words on the letter');
}

// Runs in the page: names that lie on another object, how many stay away, and how many there are.
const lying = () => {
  const { cur, cam, THREE } = window.lab, c = document.querySelector('#gl canvas').getBoundingClientRect(), at = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return [c.left + (v.x + 1) / 2 * c.width, c.top + (1 - v.y) / 2 * c.height]; };
  const box = cur.nodes.map(n => { const [x, t] = at(n.d.x, n.v.top, n.d.z), b = at(n.d.x, 0, n.d.z)[1], r = n.v.rad * .72 * c.height / (2 * cam.position.distanceTo(new THREE.Vector3(n.d.x, 0, n.d.z)) * Math.tan(cam.fov * Math.PI / 360)); return { n, l: x - r, r: x + r, t, b: b + r * .5 }; }), bad = []; let away = 0;
  for (const o of box) {
    const e = o.n.v.el, q = e.getBoundingClientRect(); if (e.style.visibility === 'hidden' || o.n.v.hid) { away++; continue; }
    // The part of the name that lies on another object, or the part of that object under the name: whichever is more.
    for (const x of box) if (x !== o) { const a = Math.max(0, Math.min(q.right, x.r) - Math.max(q.left, x.l)) * Math.max(0, Math.min(q.bottom, x.b) - Math.max(q.top, x.t)), k = Math.max(a / (q.width * q.height), .8 * a / ((x.r - x.l) * (x.b - x.t))); if (k > .36) bad.push(`“${o.n.name}” lies on ${x.n.name} (${Math.round(k * 100)}%)`); }
  }
  return [bad, away, box.length];
};

// A phone on its side has little room for names. One that lies on another object teaches the wrong thing: it goes to a better spot, or stays away until you tap the part.
async function beside(name, most) {
  const { ctx, pg } = await open({ ...VIEWS[name], simple: true }, '#web', name, null, url); let all = 0, away = 0, busy = 0;
  for (const id of [...SYSTEMS, 'web/cdn', 'web/lb', 'web/app', 'web/cache', 'web/db', 'scale/q', 'streaming/play', 'k8s/ord']) {
    await pg.evaluate(h => { location.hash = '#' + h; }, id); await pg.waitForTimeout(1000);
    const r = await pg.evaluate(lying); r[0].forEach(m => no(`${name} ${id}`, m)); away += r[1]; all += r[2];
    // A part in trouble shows its name before the others do. That can’t push any name onto another object either.
    for (const who of await pg.evaluate(() => { const L = window.lab; L.G.play = false; return L.cur.nodes.map(n => { n.was = Math.min(.5, n.util); return n.id; }); })) { await pg.evaluate(who => { for (const n of window.lab.cur.nodes) n.util = n.id === who ? .8 : n.was; }, who); let bad = []; for (const ms of [350, 700, 700]) { await pg.waitForTimeout(ms); bad = (await pg.evaluate(lying))[0]; if (!bad.length) break; } bad.forEach(m => no(`${name} ${id}, ${who} is busy`, m)); busy++; } // a name may slide past something on its way to a new spot, but not stay there
    await pg.evaluate(() => { window.lab.G.play = true; });
  }
  if (away > all * most) no(name, `${away} of ${all} names stay away`);
  // Build: the card of a part leaves the shop its room, and nothing lies over the parts. The card has the same buttons to connect it.
  await pg.evaluate(() => { location.hash = '#build-3'; }); await pg.waitForTimeout(900); const room = async w => { await pg.waitForTimeout(700); const [share, over, wide] = await pg.evaluate(() => [document.getElementById('stage').clientHeight / innerHeight, !document.getElementById('hd').hidden, document.documentElement.scrollWidth > innerWidth]); if (share < .57) no(name, `${w}: only ${Math.round(share * 100)}% of the screen is left for the shop`); if (over) no(name, `${w}: “Connect” lies over the parts`); if (wide) no(name, `${w}: the page scrolls sideways`); };
  await pg.click('[data-b="tray"]'); await room('the parts to add'); await pg.click('[data-add="app"]'); await room('a new part'); const joins = await pg.locator('[data-join]').count(); if (joins < 3) no(name, `only ${joins} parts to connect a server to`); await pg.locator('[data-join]').last().click(); await room('connected'); if (await pg.locator('[data-join]').count() !== joins - 1) no(name, 'the last button in the row doesn’t connect'); await pg.click('[data-b="home"]');
  await ctx.close(); step(`${name}: ${all - away} of ${all} names, each by its own object, also with each of ${busy} parts in trouble`);
}

// With a mouse you can’t swipe. So on a computer every button of a row is on the card, and in a small window the wheel moves the row.
async function mouse(name, view) {
  const { ctx, pg } = await open({ viewport: view, simple: true }, '#build', name, null, url); let n = 0;
  const row = async where => {
    await pg.waitForTimeout(350); n++; const far = () => pg.evaluate(() => { const t = document.querySelector('#pbody .tray'), p = document.getElementById('panel').getBoundingClientRect(), b = t.getBoundingClientRect(), r = [...t.querySelectorAll('button')].pop().getBoundingClientRect(); return [r.right > Math.min(b.right, p.right) + 3, r.bottom > innerHeight + 1, b.left + b.width / 2, b.top + b.height / 2]; });
    let [cut, low, x, y] = await far(); if (cut && name === 'window') { await pg.mouse.move(x, y); for (let i = 0; i < 12 && cut; i++) { await pg.mouse.wheel(0, 120); await pg.waitForTimeout(90); [cut] = await far(); } }
    if (cut || low) no(name, `${where}: a mouse can’t reach the last button in the row`);
  };
  await pg.click('[data-b="tray"]'); await row('the parts to add'); await pg.click('[data-add="app"]'); await row('a new server'); for (const id of SYSTEMS) { await pg.evaluate(h => { location.hash = '#' + h; }, id); await pg.waitForTimeout(300); await pg.click('[data-ex="0"]'); await row(id); }
  for (let l = 1; l <= 12; l++) { await pg.evaluate(h => { location.hash = h; }, `#lesson-${l}-recap`); await row(`the words of lesson ${l}`); } await ctx.close(); step(`${name}: ${n} rows of buttons tried with a mouse`);
}

// ONLY=deep,looks,rest,explore,phones,free,beside,mouse,slow,coins,upright,zoomed picks parts of it.
const only = process.env.ONLY, go = (name, f) => only && !only.split(',').includes(name) ? null : f(), lane = async fs => { for (const f of fs) await f(); };
// Three at a time: every page draws a model.
await Promise.all([[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]].map(l => go('deep', () => deep(l))));
await Promise.all([[['phone', [1, 2, 3, 4, 5, 6]], ['laptop', [2, 9, 10]], ['mini', [1, 7, 9, 11]]], [['phone', [7, 8, 9, 10, 11, 12]], ['tablet', [3, 9, 12]], ['bars', [2, 5, 10, 12]]], [['small', [2, 9, 10, 12]], ['side', [2, 6, 9, 10]], ['low', [2, 5, 9, 12]]]].map(l => go('looks', () => lane(l.map(x => () => looks(...x))))));
await Promise.all([go('rest', () => lane([menu, ways, () => build('phone'), () => build('desk')])), go('explore', () => explore('desk')), go('explore', () => lane([() => explore('phone'), () => build('small'), () => build('side'), () => explore('low')])), go('phones', () => lane([() => explore('mini'), () => build('bars')]))]);
await Promise.all([go('upright', () => lane([() => upright(768, 1024), () => upright(834, 1112), () => upright(1024, 1366)])), go('zoomed', () => lane([() => zoomed(900, 500), () => zoomed(1093, 510), () => zoomed(1280, 590)])), go('mouse', () => mouse('laptop', { width: 1280, height: 640 })), go('mouse', () => mouse('window', { width: 560, height: 600 })), go('beside', () => beside('side', .15)), go('beside', () => beside('low', .28)), go('free', () => lane([() => free('desk'), () => free('low')])), go('free', () => lane([() => free('bars'), () => free('mini')])), go('slow', () => lane([() => slow('phone'), () => slow('low'), () => slow('desk')])), go('coins', () => lane([() => coins('tiny'), () => coins('small'), () => coins('mini')])), go('coins', () => lane([() => coins('bars'), () => coins('low'), () => coins('desk')]))]);
if (!only) { const all = Object.keys(WANT).length; if (said < all) no('story', `only ${said} of ${all} sentences were checked`); }
step(`${beats} pictures of the stories, and ${said} sentences that are true in the model`);
await finish();
