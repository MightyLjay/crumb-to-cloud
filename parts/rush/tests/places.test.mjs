// You come back to where you were, Back and Forward go where you expect, Reset puts everything back, and rubbish in the storage does no harm.
import { open, inside, errors, step, finish } from './helpers.mjs';

const url = inside('places'), no = (where, what) => errors.push(`[${where}] ${what}`);
const DESK = { viewport: { width: 1200, height: 800 } }, PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
// Everything a learner would notice if it changed.
const now = pg => pg.evaluate(() => { const q = s => document.querySelector(s), { ls, cur } = window.lab; return {
  hash: location.hash, part: q('.stg [aria-current]')?.textContent, step: q('.nv span')?.textContent || '', done: document.querySelectorAll('.task.ok,.was').length,
  knobs: [...document.querySelectorAll('.knob')].map(k => k.textContent + (k.querySelector('.sw')?.getAttribute('aria-checked') || '')).join(' '), line: q('#wl')?.value, traffic: Math.round(cur.traffic), lesson: ls ? ls.i + 1 : 0 }; });
const mode = async (pg, m) => { await pg.click(`[data-m="${m}"]`); await pg.waitForTimeout(700); };
const same = (where, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) no(where, `was ${JSON.stringify(a)}\n   now ${JSON.stringify(b)}`); };
const awayAndBack = async (pg, where) => {
  const was = await now(pg);
  for (const m of ['explore', 'build']) { await mode(pg, m); await mode(pg, 'learn'); same(`${where}, back from ${m}`, was, await now(pg)); }
  await pg.reload(); await pg.waitForTimeout(1500); same(`${where}, reloaded`, was, await now(pg));
  await mode(pg, 'explore'); await pg.reload(); await pg.waitForTimeout(1500); await mode(pg, 'learn'); same(`${where}, reloaded in Explore`, was, await now(pg));
};

await Promise.all([
  (async () => { // a task done in one part of a lesson
    const { pg } = await open(PHONE, '#lesson-3-change', 'tasks', null, url);
    await pg.tap('[data-do="run"]'); await pg.waitForSelector('.task.ok', { timeout: 15000 });
    if (!(await now(pg)).done) no('tasks', 'no finished task to keep');
    await awayAndBack(pg, 'a finished task');
    step('finished tasks are kept');
  })(),
  (async () => { // halfway through the code, and halfway through a line
    const { pg } = await open(DESK, '#lesson-5-code', 'code', null, url);
    for (let i = 0; i < 3; i++) await pg.click('[data-nv="1"]');
    if (!/^Step 4/.test((await now(pg)).step)) no('code', 'not at step 4');
    await awayAndBack(pg, 'step 4 of the code');
    await pg.click('[data-p="write"]'); await pg.fill('#wl', 'if (sql) return'); await pg.waitForTimeout(300);
    await awayAndBack(pg, 'a line half written');
    step('the step and the line are kept');
  })(),
  (async () => { // your own shop
    const { pg } = await open(DESK, '#lesson-9-change', 'shop', null, url);
    for (const n of [1, 2]) { await pg.click('[data-do="run"]'); await pg.waitForTimeout(400); /* the next button comes up in the same place */ await pg.click('[data-do="do"]'); await pg.waitForFunction(n => window.lab.ls.done.size >= n, n, { timeout: 20000 }); }
    await awayAndBack(pg, 'the shop');
    const was = await now(pg);
    await pg.click('[data-p="recap"]'); await pg.waitForTimeout(400); await pg.click('[data-keep]'); await pg.waitForTimeout(900);
    await mode(pg, 'learn'); if ((await now(pg)).part !== 'Recap') no('shop', 'Learn doesn’t go back to the recap');
    await pg.click('[data-p="change"]'); await pg.waitForTimeout(600); same('the shop after its recap and Build', was, await now(pg));
    step('the shop of lesson 9 is kept');
  })(),
  (async () => { // Back and Forward
    const { pg } = await open(DESK, '#lesson-2', 'history', null, url), at = async (want, how) => { await pg.waitForTimeout(700); const h = await pg.evaluate(() => location.hash + (document.querySelector('#crumbs button')?.textContent || '')); if (h !== want) no('history', `${how}: at ${h}, not ${want}`); };
    await pg.click('[data-p="code"]'); await pg.click('[data-p="change"]'); await at('#lesson-2-change', 'opening parts');
    await pg.goBack(); await at('#lesson-2-code', 'Back'); await pg.goBack(); await at('#lesson-2', 'Back twice'); await pg.goForward(); await at('#lesson-2-code', 'Forward');
    if ((await now(pg)).part !== 'Code') no('history', 'the address and the lesson disagree');
    await mode(pg, 'explore'); await pg.evaluate(() => [...document.querySelectorAll('.nl')].find(e => /^Cache/.test(e.textContent)).click()); await pg.click('[data-act="inside"]');
    await pg.waitForTimeout(900); await at('#web/cache← Whole system', 'going inside'); await pg.goBack(); await at('#web', 'Back from inside'); await pg.goForward(); await at('#web/cache← Whole system', 'Forward to the inside');
    await pg.reload(); await pg.waitForTimeout(1200); await at('#web/cache← Whole system', 'reloading inside'); if (!await pg.evaluate(() => window.lab.cur.base > 1000)) no('history', 'inside after a reload, there is no traffic');
    await pg.click('#crumbs button'); await at('#web', 'the button out'); await pg.goBack(); await at('#lesson-2-code', 'Back after the button');
    await pg.evaluate(() => { location.hash = '#web/cache'; }); await at('#web/cache← Whole system', 'a link to an inside'); await pg.click('#crumbs button'); await at('#web', 'out after a link');
    await pg.evaluate(() => { location.hash = '#web/constructor'; }); await at('#web/constructor', 'a wrong address');
    step('Back and Forward');
  })(),
  (async () => { // Reset, and experiments that start where their text starts
    const { pg } = await open(DESK, '#web', 'reset', null, url), look = () => pg.evaluate(() => [document.getElementById('tv').textContent, document.getElementById('daily').getAttribute('aria-pressed'), document.getElementById('auto').getAttribute('aria-pressed'), document.getElementById('spd').textContent].join(' ')), first = await look();
    const upset = async () => { await pg.evaluate(() => { const t = document.getElementById('traffic'); t.value = 200; t.dispatchEvent(new Event('input')); for (const id of ['daily', 'auto', 'spd']) document.getElementById(id).click(); }); if (await look() === first) no('reset', 'nothing to reset'); };
    await upset(); await pg.evaluate(() => document.getElementById('reset').click()); if (await look() !== first) no('reset', `after Reset: ${await look()}, at first: ${first}`);
    await upset(); await pg.click('[data-ex="0"]'); const s = await look(); if (s.split(' ')[0] !== first.split(' ')[0] || !/ false true /.test(s)) no('reset', `an experiment starts at ${s}`); // autoscaling stays on: some experiments ask for it
    await pg.waitForTimeout(6000); if (!await pg.evaluate(() => window.lab.cur.nodes.some(n => n.d.t === 'replica' && n.util > 1) || window.lab.G.auto)) no('reset', 'the replicas don’t turn red');
    await upset(); await pg.selectOption('#sc', 'chat'); await pg.waitForTimeout(500); if (!/ false false Speed 1×$/.test(await look())) no('reset', `the next system starts with ${await look()}`);
    step('Reset');
  })(),
  (async () => { // “Server B failed” is gone once it's repaired, and when you go to another lesson
    const { pg } = await open(DESK, '#lesson-2-change', 'messages', null, url), said = () => pg.evaluate(() => document.getElementById('log').textContent), tap = () => pg.click('[data-do="run"]:not([disabled])');
    const breakB = async () => { await pg.evaluate(() => window.lab.pick('b')); await pg.click('[data-act="fail"]'); if (!/Server B failed/.test(await said())) no('messages', `after breaking server B: “${await said()}”`); };
    await breakB(); await pg.evaluate(() => window.lab.tasks.go(2, 'show')); if (await said()) no('messages', `the next lesson opens with “${await said()}”`);
    await pg.evaluate(() => window.lab.tasks.go(1, 'change')); await breakB(); await pg.evaluate(() => window.lab.pick(null)); await tap(); await pg.waitForTimeout(200); if (await said()) no('messages', `everything is repaired first, and it still says “${await said()}”`); step('messages about what’s over');
  })(),
  (async () => { // Two tabs add to each other's work
    const { ctx, pg: a } = await open(DESK, '#lesson-3-write', 'tab A', null, url), { pg: b } = await open(DESK, '#lesson-8-write', 'tab B', ctx, url), ticks = async p => { await p.click('#menu'); const t = await p.$$eval('#nav [data-ls]', l => l.filter(e => e.querySelector('i')).map(e => +e.dataset.ls + 1).join()); await p.click('#nx'); return t; }, kept = () => a.evaluate(() => [localStorage.getItem('sal-write'), localStorage.getItem('sal-done')].join(' '));
    await b.click('#menu'); await a.fill('#wl', 'await cache.set(id, product, { ttl: 60 });'); await a.click('[data-p="recap"]'); await a.waitForTimeout(300); if (!await b.locator('#nav [data-ls="2"] i').count()) no('tabs', 'the open menu of the other tab doesn’t show a finished lesson'); await b.click('#nx');
    await b.fill('#wl', 'r'); await b.click('[data-p="recap"]'); await b.waitForTimeout(300); const s = await kept(); if (!/"2":"await/.test(s) || !/"7":"r"/.test(s) || !/ 2,7$/.test(s)) no('tabs', `one tab erases the work of the other: ${s}`);
    if (await ticks(a) !== '3,8') no('tabs', 'the first tab doesn’t show the lesson of the second'); await ctx.close(); step('two tabs in Learn');
  })(),
  (async () => { // damaged storage
    const { ctx, pg } = await open(DESK, '#web', 'rubbish', null, url), P = x => ({ 'sal-part': JSON.stringify(x) }), errs = errors.length;
    for (const junk of [{ 'sal-ls': 'abc' }, { 'sal-lang': 'constructor' }, { 'sal-done': '3,x,99,constructor', 'sal-write': '[1]' }, { 'sal-ls': '2.5' }, { 'sal-ls': '-1' }, { 'sal-part': '{' }, P(null), P([]), P({}), P({ i: 2, st: 99 }), P({ i: 'constructor', st: 0 }), P({ i: 8, st: 0, k: { srv: 'x', lb: 0, cache: 1e9, rep: -3 }, done: 999, tr: -5, goals: { done: 'a' } }), P({ i: 8, st: 2, k: 7, done: {}, goals: 3 }), P({ i: 1, st: 2, k: { n: 1e6, health: 'yes' }, done: 1.5, tr: '1e99' }), P({ i: 4, st: 1, step: 77 }), P({ i: 0, st: 3, step: -4, k: { all: 'x' } })]) {
      await pg.evaluate(j => { localStorage.clear(); for (const k in j) localStorage.setItem(k, j[k]); location.hash = '#web'; }, junk); await pg.evaluate(() => { window.addEventListener('pagehide', e => e.stopImmediatePropagation(), true); }); await pg.reload(); await pg.waitForTimeout(400); await mode(pg, 'learn');
      const r = await pg.evaluate(() => ({ learn: document.body.classList.contains('learn'), n: window.lab.cur.nodes.length, text: document.getElementById('pbody').textContent, hud: document.getElementById('hud').textContent }));
      if (!r.learn || r.n < 1 || r.n > 20 || /undefined|NaN/.test(r.text + r.hud) || errors.length > errs) { no('rubbish', `${JSON.stringify(junk)} breaks Learn: ${JSON.stringify(r).slice(0, 160)}`); break; }
    }
    await ctx.close(); step('rubbish in the storage');
  })(),
]);

await finish();
