// The builder in the browser: adding, dragging, connecting, undoing, saving and testing, with a mouse, with the keyboard and on a phone.
import { open, errors, step, finish, still, labelsOk, hudOk, out, inside } from './helpers.mjs';
import { join } from 'node:path';

const DESK = { viewport: { width: 1280, height: 800 } }, PHONE = { viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
const saved = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('sal-build')));
const text = pg => pg.innerText('#pbody');
const need = (ok, what) => { if (!ok) errors.push(what); };
const logs = pg => pg.innerText('#log');
const p = (id, t, x, z, n) => ({ id, t, x, z, ...(n ? { n } : null) });
const BIG = { parts: [p('u', 'users', -11, 0), p('p1', 'lb', -3.5, 0), p('p2', 'app', 1.5, 0, 7), p('p3', 'cache', 7.5, -4.5), p('p4', 'db', 7.5, .5), p('p5', 'lb', -3.5, 4.5), p('p6', 'replica', 13, -1, 2), p('p7', 'queue', 1.5, 6), p('p8', 'worker', 7.5, 6, 2), p('p9', 'notify', 13, 5)],
  links: [['u', 'p1'], ['u', 'p5'], ['p1', 'p2'], ['p5', 'p2'], ['p2', 'p3'], ['p2', 'p4'], ['p2', 'p6'], ['p4', 'p6'], ['p2', 'p7'], ['p7', 'p8'], ['p8', 'p9']] };
// Opens the page with something already in storage.
async function start(opts, hash, name, keep) {
  const { ctx, pg } = await open(opts, '#lesson-1', name), url = pg.url().replace(/#.*/, '');
  await pg.goto('about:blank'); if (keep) await pg.addInitScript(k => { if (!sessionStorage.getItem('put')) { sessionStorage.setItem('put', '1'); localStorage.setItem('sal-build', k); } }, typeof keep === 'string' ? keep : JSON.stringify(keep));
  await pg.goto(url + hash); await pg.waitForSelector('#gl canvas'); await pg.waitForTimeout(900); await still(pg, name);
  return { ctx, pg };
}
// Where a part stands on the screen: just below its label.
const spot = async (pg, name, dy = 34) => { await still(pg, name); const r = await pg.locator('.nl', { hasText: name }).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height + dy]; };
const drag = async (pg, a, b) => { await pg.mouse.move(...a); await pg.mouse.down(); await pg.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 4 }); await pg.mouse.move(...b, { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(150); };

// 1. Adding, dragging and connecting with a mouse, and taking it all back.
async function mouse() {
  const { ctx, pg } = await start(DESK, '#build', 'mouse');
  await pg.click('[data-add="cache"]'); await pg.waitForTimeout(500);
  let s = await saved(pg), cache = s.d[0].parts.find(q => q.t === 'cache');
  need(cache && /Nothing yet/.test(await text(pg)), '[mouse] the new part isn’t picked');
  const at = await spot(pg, 'Cache'), empty = [at[0] - 130, at[1] + 190];
  await drag(pg, at, empty); s = await saved(pg); const moved = s.d[0].parts.find(q => q.t === 'cache');
  need(Math.hypot(moved.x - cache.x, moved.z - cache.z) > 2, '[mouse] dragging doesn’t move the part');
  // Dropping a part on another one: they never overlap.
  await drag(pg, await spot(pg, 'Cache'), await spot(pg, 'Database')); s = await saved(pg);
  for (const a of s.d[0].parts) for (const b of s.d[0].parts) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < 3.39) errors.push(`[mouse] ${a.t} and ${b.t} stand on each other`);
  await drag(pg, await spot(pg, 'Cache'), [at[0], at[1] + 200]);
  // Pull a line from the Connect button to the server, then to a part it can't talk to.
  await pg.locator('.nl', { hasText: 'Cache' }).click(); await pg.waitForTimeout(400);
  const hd = async () => { const r = await pg.locator('#hd').boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  await drag(pg, await hd(), await spot(pg, 'Visitors')); need(/Only your servers use the cache/.test(await logs(pg)), '[mouse] no reason why visitors can’t use the cache');
  await drag(pg, await hd(), await spot(pg, 'Server')); s = await saved(pg);
  need(s.d[0].links.length === 3, '[mouse] pulling a line doesn’t connect'); need(/Hit rate/.test(await text(pg)) || await pg.waitForFunction(() => /Hit rate/.test(document.getElementById('pbody').innerText), null, { timeout: 4000 }).catch(() => 0), '[mouse] the cache does nothing');
  // Tap a connection, and remove it.
  await pg.keyboard.press('Escape'); const a = await spot(pg, 'Cache'), b = await spot(pg, 'Server'); let hit = false;
  for (let k = .3; k < .75 && !hit; k += .06) for (const dy of [-60, -45, -30, -15, 0]) { if (hit) break; await pg.mouse.click(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + dy); await pg.waitForTimeout(60); hit = await pg.locator('[data-b="cut"]').count() > 0; if (!hit) await pg.keyboard.press('Escape'); }
  need(hit, '[mouse] tapping a connection doesn’t pick it');
  if (hit) { await pg.waitForTimeout(400); need(/requests a second go along here/.test(await text(pg)), '[mouse] the connection doesn’t say what goes along it'); await pg.click('[data-b="cut"]'); s = await saved(pg); need(s.d[0].links.length === 2, '[mouse] the connection is still there'); }
  // Undo everything, then redo it.
  let n = 0; while (await pg.locator('[data-b="undo"]:not([aria-disabled])').count() && n < 40) { await pg.click('[data-b="undo"]'); n++; }
  s = await saved(pg); need(s.d[0].parts.length === 3 && s.d[0].links.length === 2, `[mouse] ${n} times undo doesn’t lead back to the start`);
  await pg.evaluate(() => document.querySelector('[data-b="undo"]').click()); need(/Nothing to undo/.test(await logs(pg)), '[mouse] undo says nothing when there’s nothing left');
  for (let i = 0; i < n; i++) await pg.keyboard.press('Control+y'); s = await saved(pg); need(s.d[0].parts.length === 4 && s.d[0].links.length === 2, '[mouse] redo doesn’t bring it back');
  await pg.keyboard.press('Control+z'); s = await saved(pg); need(s.d[0].links.length === 3, '[mouse] Ctrl+Z doesn’t undo');
  // Dragging the empty floor still turns the view, and changes nothing.
  const before = JSON.stringify((await saved(pg)).d), v = await spot(pg, 'Visitors'); await drag(pg, [500, 650], [650, 640]); await pg.waitForTimeout(500); const w = await spot(pg, 'Visitors');
  need(Math.hypot(v[0] - w[0], v[1] - w[1]) > 10, '[mouse] the view doesn’t turn any more'); need(before === JSON.stringify((await saved(pg)).d), '[mouse] turning the view changed the design');
  await hudOk(pg, 'mouse'); await ctx.close(); step(`mouse: add, drag, connect, disconnect, undo and redo (${n} steps)`);
}

// 2. The same without a mouse.
async function keyboard() {
  const { ctx, pg } = await start(DESK, '#build-1', 'keyboard'), key = k => pg.keyboard.press(k);
  await pg.focus('[data-add="app"]'); await key('Enter'); await pg.waitForTimeout(300);
  await pg.focus('[data-join="u"]'); await key('Enter'); await pg.waitForTimeout(300);
  let s = await saved(pg); need(s.d[1].links.length === 1, '[keyboard] can’t connect');
  await pg.locator('.nl', { hasText: 'Server' }).focus(); await key('Enter'); const x = s.d[1].parts[1];
  for (let i = 0; i < 3; i++) await key('ArrowRight'); await key('ArrowDown'); s = await saved(pg); const y = s.d[1].parts[1];
  need(y.x === x.x + 3 && y.z === x.z + 1, `[keyboard] arrows move from ${x.x}, ${x.z} to ${y.x}, ${y.z}`);
  need(await pg.evaluate(() => document.activeElement.classList.contains('nl')), '[keyboard] the focus is lost after a move');
  await key('Delete'); s = await saved(pg); need(s.d[1].parts.length === 1 && !s.d[1].links.length, '[keyboard] Delete doesn’t delete');
  await key('Control+z'); s = await saved(pg); need(s.d[1].parts.length === 2 && s.d[1].links.length === 1, '[keyboard] undo doesn’t bring back the part with its connections');
  await pg.locator('.nl', { hasText: 'Visitors' }).focus(); await key('Enter'); await key('Delete'); s = await saved(pg); need(s.d[1].parts.some(q => q.t === 'users') && /Visitors stay/.test(await logs(pg)), '[keyboard] visitors can be deleted');
  await key('Escape'); await pg.focus('[data-add="db"]'); await key('Enter'); await pg.waitForTimeout(300); await pg.focus('#hd'); await key('Enter'); need(/to…/.test(await text(pg)), '[keyboard] the Connect button does nothing'); await key('Escape'); need(!/to…/.test(await text(pg)), '[keyboard] Escape doesn’t cancel');
  await ctx.close(); step('keyboard: add, connect, move, delete, undo');
}

// 3. Solving a challenge: the start fails and says why, a good design passes, and it stays solved.
async function solve() {
  const { ctx, pg } = await start(DESK, '#build-2', 'solve'), end = () => pg.waitForFunction(() => document.querySelector('[data-b="test"]')?.textContent !== 'Stop the test' && document.querySelector('.goals svg'), null, { timeout: 30000 }).catch(() => errors.push('[solve] the test never ends'));
  await pg.click('[data-b="test"]'); await pg.waitForTimeout(300); need(await pg.locator('.goals .on').count() === 1, '[solve] you can’t see what is being tested'); need(await pg.locator('.kit').count() === 0, '[solve] parts can be added during a test'); await end();
  let t = await text(pg); need(/Only 2\d% of the visitors got an answer/.test(t) && /Server is full/.test(t), '[solve] the failed test doesn’t say why: ' + t.slice(0, 300)); need(!(await saved(pg)).ok.length, '[solve] solved without solving');
  await pg.screenshot({ path: join(out, 'build-failed.png') });
  await pg.locator('.nl', { hasText: 'Visitors' }).click(); await pg.click('[data-cut]'); await pg.click('[data-b="home"]');
  need(/Test it again/.test(await text(pg)), '[solve] an old result looks like a new one');
  await pg.click('[data-add="lb"]'); await pg.waitForTimeout(200); await pg.click('[data-join="u"]'); await pg.click('[data-join="p1"]');
  await pg.locator('.nl', { hasText: 'Server' }).click(); for (let i = 0; i < 3; i++) await pg.click('[data-b="plus"]'); await pg.click('[data-b="home"]');
  // Changing something halfway stops the test. So does the button.
  await pg.click('[data-b="test"]'); await pg.waitForTimeout(500); await pg.evaluate(() => { const r = document.getElementById('traffic'); r.value = 100; r.dispatchEvent(new Event('input')); }); await pg.waitForTimeout(200); need(/test stopped/i.test(await logs(pg)), '[solve] moving the slider doesn’t stop the test');
  await pg.click('[data-b="test"]'); await pg.waitForTimeout(300); await pg.click('[data-b="test"]'); await pg.waitForTimeout(200); need(!(await saved(pg)).ok.length, '[solve] a stopped test counts');
  await pg.click('[data-b="test"]'); await pg.waitForTimeout(400); await end(); t = await text(pg); need(/Solved, for 65 coins/.test(t), '[solve] a good design isn’t accepted: ' + t.slice(0, 300)); need((await saved(pg)).ok.includes(2), '[solve] solved, but not kept');
  await pg.screenshot({ path: join(out, 'build-solved.png') });
  await pg.reload(); await pg.waitForTimeout(1500); await pg.click('#menu'); need(await pg.locator('#nav [data-bs="2"] i').count() === 1 && await pg.locator('#nav [data-bs] i').count() === 1, '[solve] the tick is gone after a reload'); await pg.click('#nx'); need(await pg.locator('.nl').count() === 4, '[solve] the design is gone after a reload');
  await pg.click('[data-add="app"]'); await pg.waitForTimeout(400); await pg.click('[data-b="undo"]'); await pg.click('[data-b="test"]'); await pg.waitForTimeout(400); await end(); await pg.click('[data-b="next"]'); await pg.waitForTimeout(400); need(/Everybody’s looking/.test(await text(pg)), '[solve] Next doesn’t lead to the next challenge');
  await ctx.close(); step('challenge 2: fails with a reason, stops when you interfere, passes, survives a reload');
}

// 4. Saving, and what comes out of storage.
async function store() {
  const { ctx, pg } = await start(DESK, '#build', 'store'); const EVIL = '<img src=x onerror=alert(1)>';
  await pg.click('details[data-m="mine"] summary'); await pg.click('#bsave button'); need(/name first/.test(await logs(pg)), '[store] saves without a name');
  await pg.fill('#bsave input', EVIL); await pg.click('#bsave button'); await pg.waitForTimeout(200); need(await pg.locator('.svd').count() === 1 && !(await pg.locator('.svd img').count()) && (await pg.innerText('.svd span')).includes(EVIL), '[store] the name isn’t shown as text');
  await pg.click('[data-add="queue"]'); await pg.click('[data-b="home"]'); await pg.click('[data-open="0"]'); await pg.waitForTimeout(300); let s = await saved(pg);
  need(s.d[0].parts.length === 3 && s.saved.some(x => x.n === 'Unsaved 1' && x.d.parts.length === 4), '[store] opening a system loses what wasn’t saved');
  await pg.click('[data-b="undo"]'); s = await saved(pg); need(s.d[0].parts.length === 4, '[store] opening can’t be undone');
  const n = s.saved.length; await pg.click('[data-drop="0"]'); s = await saved(pg); need(s.saved.length === n && /Really delete/.test(await text(pg)), '[store] deletes without asking'); await pg.waitForTimeout(700); await pg.click('[data-drop="0"]'); need((await saved(pg)).saved.length === n - 1, '[store] doesn’t delete');
  // What can't be undone isn't done by a double click, by clicking on and on, or by holding Enter: there has to be time to read the question.
  await pg.fill('#bsave input', 'Second'); await pg.click('#bsave button'); const count = async () => (await saved(pg)).saved.length, two = await count(), drop = i => pg.locator(`[data-drop="${i}"]`);
  for (const [i, delay] of [[0, 90], [1, 200], [0, 300], [1, 450]]) {
    // Both clicks come from the page itself: on a busy computer a wait takes longer, and after 0.6 s a second click does count. One that came late anyway is left out.
    const took = await pg.evaluate(([i, delay]) => new Promise(done => { const press = () => document.querySelector(`[data-drop="${i}"]`).click(), t = performance.now(); press(); setTimeout(() => { const late = performance.now() - t; if (late < 580) press(); done(late); }, delay); }), [i, delay]);
    need(await count() === two, `[store] two clicks in ${Math.round(took)} ms delete a system`); await pg.waitForTimeout(100);
  }
  for (let k = 0; k < 8; k++) { await drop(0).click(); await pg.waitForTimeout(100); } need(await count() === two, '[store] clicking on and on deletes a system');
  await drop(1).focus(); for (let k = 0; k < 30; k++) { await pg.keyboard.down('Enter'); await pg.waitForTimeout(33); } await pg.keyboard.up('Enter'); need(await count() === two, '[store] holding Enter deletes a system');
  for (const name of ['\u200b', '\u2060 \u00ad', '\u3164']) { await pg.fill('#bsave input', name); await pg.click('#bsave button'); await pg.waitForTimeout(100); need(await count() === two, '[store] saves under a name nobody can see'); } await pg.fill('#bsave input', '');
  await ctx.close();
  // Garbage in storage never breaks the page.
  const junk = ['{', '[]', '{"d":{"0":{"parts":[{"id":"u","t":"users","x":0,"z":0},{"id":"p1","t":"constructor","x":0,"z":0},{"id":"p2","t":"app","x":1e99,"z":null,"n":-5},{"id":"p2","t":"app"},{"id":"__proto__","t":"app"}],"links":[["u","p2"],["p2","u"],["u","nope"],7]},"1":{"parts":[],"links":[]}},"ok":["x",9,2],"saved":[{"n":"a"},null,{"n":"b","d":{"parts":5}}],"at":77}', '{"d":7,"ok":7,"saved":7}'];
  await Promise.all(junk.map(async (j, i) => { const { ctx, pg } = await start(DESK, '#build', 'junk ' + i, j); need(await pg.locator('.nl').count() === (i === 2 ? 2 : 3), `[store] junk ${i}: ${await pg.locator('.nl').count()} parts`); need(await pg.locator('[data-add]').count() === 9, `[store] junk ${i}: no palette`); await hudOk(pg, 'junk ' + i); await ctx.close(); }));
  step('saving: names are text, nothing gets lost, junk in storage does no harm');
}

// 5. From lesson 9 to the builder, and between the modes.
async function modes() {
  const { ctx, pg } = await start(DESK, '#lesson-9-change', 'modes', { at: 0, d: { 0: BIG }, ok: [], saved: [] });
  await pg.click('[data-kb="lb"]'); await pg.click('[data-kb="srv"][data-d="1"]'); await pg.click('[data-kb="cache"]'); await pg.click('[data-p="recap"]'); await pg.click('[data-keep]'); await pg.waitForTimeout(900);
  let s = await saved(pg); need(s.d[0].parts.length === 6 && s.d[0].parts.find(q => q.t === 'app').n === 2 && s.d[0].links.length === 5, '[modes] lesson 9’s shop doesn’t arrive: ' + JSON.stringify(s.d[0])); need(s.saved[0]?.d.parts.length === 10, '[modes] the old free build is lost');
  need(/#build$/.test(pg.url()), '[modes] the address doesn’t change');
  await pg.click('[data-m="learn"]'); await pg.waitForTimeout(400); need(await pg.locator('.stg').count() === 1 && await pg.innerText('#here') === 'Lesson 9: Recap', '[modes] Learn doesn’t come back');
  await pg.click('[data-m="build"]'); await pg.waitForTimeout(400); await pg.click('[data-m="explore"]'); await pg.waitForTimeout(400); need(await pg.locator('.exi').count() > 0 && await pg.locator('#hd').isHidden(), '[modes] Explore isn’t clean');
  await pg.evaluate(() => { location.hash = '#build-3'; }); await pg.waitForTimeout(500); need(/Everybody’s looking/.test(await text(pg)), '[modes] #build-3 doesn’t open challenge 3'); await pg.goBack(); await pg.waitForTimeout(500); need(await pg.locator('.exi').count() > 0, '[modes] the back button doesn’t work');
  await ctx.close(); step('lesson 9’s shop moves to the builder, and Learn, Build and Explore stay apart');
}

// 6. Phones, the dark theme and small windows: nothing covered, nothing too small, nothing sideways.
async function small(name, opts, hash, keep) {
  const { ctx, pg } = await start(opts, hash, name, keep), shot = n => pg.screenshot({ path: join(out, `build-${name}-${n}.png`) });
  const look = async part => {
    const bad = await pg.evaluate(() => { const r = [...document.querySelectorAll('#top button,#top select,#panel button,#panel summary,#panel input,#hd:not([hidden]),#dock button')].filter(e => e.offsetParent).map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5).map(([b, r]) => `${b.textContent.trim().slice(0, 20)} ${Math.round(r.width)}×${Math.round(r.height)}`); if (document.documentElement.scrollWidth > innerWidth) r.push('the page scrolls sideways'); const p = document.getElementById('panel'); if (p.scrollWidth > p.clientWidth + 1) r.push('the panel scrolls sideways'); return r; });
    if (bad.length) errors.push(`[${name}] ${part}: ${[...new Set(bad)].join(', ')}`);
  };
  await labelsOk(pg, name); await look('home'); await shot(1);
  await pg.locator('.nl', { hasText: 'Server' }).first().click(); await pg.waitForTimeout(300); await look('part'); await shot(2);
  await ctx.close();
}

// 7. Fast clicking, and as many parts as fit.
async function hurry() {
  const { ctx, pg } = await start(DESK, '#build', 'hurry');
  await pg.evaluate(async () => { const q = s => document.querySelector(s), z = ms => new Promise(r => setTimeout(r, ms)); for (let i = 0; i < 40; i++) { const kit = [...document.querySelectorAll('[data-add]')]; if (kit.length) kit[i % kit.length].click(); const j = [...document.querySelectorAll('[data-join]')]; for (const b of j.slice(0, 3)) q(`[data-join="${b.dataset.join}"]`)?.click(); for (const b of ['plus', 'plus', 'break', 'break', 'home']) q(`[data-b="${b}"]`)?.click(); if (i % 5 === 4) await z(20); } });
  let s = await saved(pg); need(s.d[0].parts.length === 24, `[hurry] ${s.d[0].parts.length} parts`); await pg.click('[data-add="cdn"]'); need(/floor is full/.test(await logs(pg)), '[hurry] nothing says that the floor is full');
  const fps = await pg.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(), f = () => { n++; if (performance.now() - t > 1500) r(n / 1.5); else requestAnimationFrame(f); }; requestAnimationFrame(f); })); if (fps < 20) errors.push(`[hurry] ${Math.round(fps)} frames a second with 24 parts`);
  await pg.screenshot({ path: join(out, 'build-full.png') });
  await pg.evaluate(() => { for (let i = 0; i < 300; i++) document.querySelector('[data-b="undo"]').click(); }); s = await saved(pg); need(s.d[0].parts.length === 3, '[hurry] undo doesn’t lead back');
  await hudOk(pg, 'hurry'); await ctx.close(); step(`24 parts by fast clicking, ${Math.round(fps)} frames a second, and back`);
}

// 8. Work never gets lost: two tabs, a reload after Start over, a full storage.
async function keeps() {
  const { ctx, pg: a } = await open(DESK, '#build', 'tab A'), { pg: b } = await open(DESK, '#lesson-1', 'tab B', ctx);
  await a.click('[data-add="cache"]'); await a.click('[data-b="home"]'); await a.click('details[data-m="mine"] summary'); await a.fill('#bsave input', 'My best shop'); await a.click('#bsave button'); await a.waitForTimeout(200);
  await b.click('[data-m="build"]'); await b.waitForTimeout(500); let s = await saved(b);
  need(await b.locator('.nl').count() === 4 && s.saved.length === 1 && s.d[0].parts.length === 4, '[tabs] the second tab overwrites the first');
  await b.click('[data-add="queue"]'); await a.waitForTimeout(600); need(await a.locator('.nl').count() === 5 && /another tab/.test(await logs(a)), '[tabs] the first tab doesn’t follow');
  await a.click('[data-b="undo"]'); need(await a.locator('.nl').count() === 4, '[tabs] no undo for what the other tab did'); await b.close();
  // Start over, then a reload: undo still brings the design back, and the free build is among the saved ones.
  await a.selectOption('#bs', '3'); await a.waitForTimeout(400); await a.click('[data-add="cdn"]'); await a.click('[data-b="reset"]'); await a.waitForTimeout(200); await a.click('[data-m="learn"]'); await a.click('[data-m="build"]'); await a.waitForTimeout(300); await a.reload(); await a.waitForTimeout(1300);
  need(await a.locator('.nl').count() === 4, '[keeps] Start over doesn’t start over'); await a.click('[data-b="undo"]'); need(await a.locator('.nl').count() === 5, '[keeps] no undo after a reload');
  await a.selectOption('#bs', '0'); await a.waitForTimeout(400); await a.click('[data-add="worker"]'); await a.click('[data-b="reset"]'); s = await saved(a); need(s.saved.some(x => /^Unsaved/.test(x.n) && x.d.parts.some(q => q.t === 'worker')), '[keeps] Start over loses the free build');
  await a.waitForTimeout(400); await a.click('[data-b="reset"]'); need(/the start already/.test(await logs(a)), '[keeps] Start over twice');
  // Saving over another one asks first. Deleting asks for the right one.
  if (!await a.locator('#bsave').isVisible()) await a.click('details[data-m="mine"] summary');
  await a.fill('#bsave input', 'My best shop'); await a.click('#bsave button'); s = await saved(a); need(s.saved.find(x => x.n === 'My best shop').d.parts.length === 4 && /Press Save again/.test(await logs(a)), '[keeps] overwrites without asking');
  await a.dblclick('#bsave button'); s = await saved(a); need(s.saved.find(x => x.n === 'My best shop').d.parts.length === 4, '[keeps] a double click replaces a saved system');
  await a.waitForTimeout(700); await a.click('#bsave button'); s = await saved(a); need(s.saved.find(x => x.n === 'My best shop').d.parts.length === 3, '[keeps] can’t replace a saved system');
  await a.click('[data-drop="0"]'); await a.fill('#bsave input', 'New one'); await a.click('#bsave button'); await a.waitForTimeout(400); const n = (await saved(a)).saved.length; await a.click('[data-drop="0"]'); need((await saved(a)).saved.length === n, '[keeps] “Really delete?” jumps to another system');
  // Nothing can be stored any more: it says so once, and work goes on.
  await a.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('full'); }; }); await a.click('[data-add="lb"]'); need(/can’t keep your work/.test(await logs(a)), '[keeps] a full storage goes unnoticed'); await a.waitForTimeout(400); await a.click('[data-b="home"]'); await a.click('[data-add="cdn"]'); need(await a.locator('.nl').count() === 5, '[keeps] parts vanish when nothing can be stored');
  await hudOk(a, 'keeps'); await ctx.close(); step('two tabs, undo after a reload, replacing, deleting, and a full storage');
}

// 9. Things that happen at the wrong moment.
async function moments() {
  const { ctx, pg } = await start(DESK, '#build', 'moments'), lb = { d: { 5: BIG }, at: 5, ok: [], saved: [] };
  await pg.click('[data-add="cache"]'); await pg.waitForTimeout(400); await pg.dblclick('[data-join="p1"]'); let s = await saved(pg); need(s.d[0].links.length === 3, '[moments] a double click connects and disconnects');
  await pg.waitForTimeout(400); await pg.dblclick('[data-b="del"]'); s = await saved(pg); need(s.d[0].parts.length === 3, `[moments] a double click on Delete leaves ${s.d[0].parts.length} parts`);
  await pg.click('[data-add="cache"]'); await pg.focus('[data-join="p1"]'); await pg.keyboard.press('Enter'); await pg.keyboard.press('Enter'); s = await saved(pg); need(s.d[0].links.length === 3, '[moments] Enter twice connects and disconnects'); need(await pg.evaluate(() => document.getElementById('pbody').contains(document.activeElement)), '[moments] the focus is lost');
  await pg.focus('#traffic'); await pg.keyboard.press('Control+z'); s = await saved(pg); need(s.d[0].links.length === 2, '[moments] no undo while the slider has the focus');
  const at = await spot(pg, 'Cache'); await pg.mouse.move(...at); await pg.mouse.down(); await pg.mouse.move(at[0] - 60, at[1] + 60, { steps: 4 }); await pg.keyboard.press('Control+z'); await pg.mouse.move(at[0] - 80, at[1] + 80); await pg.keyboard.press('Escape'); await pg.mouse.up(); const t = await saved(pg); need(JSON.stringify(t.d) === JSON.stringify(s.d), '[moments] Escape doesn’t cancel dragging');
  const pic = () => pg.getAttribute('.kit img', 'src'); await pg.keyboard.press('Escape'); const light = await pic(); await pg.click('#sky'); await pg.waitForTimeout(400); need(await pic() !== light, '[moments] the pictures keep the old colours'); await ctx.close();

  const { ctx: c2, pg: q } = await start(DESK, '#build-5', 'moments 2', lb);
  await q.evaluate(() => { const d = JSON.parse(localStorage.getItem('sal-build')); d.d[5].parts.find(p => p.t === 'app').n = 6; localStorage.setItem('sal-build', JSON.stringify(d)); }); await q.reload(); await q.waitForTimeout(1300);
  await q.click('details[data-m="mine"] summary'); await q.fill('#bsave input', 'half a na'); await q.click('[data-b="test"]'); await q.waitForFunction(() => document.querySelectorAll('.goals .ok').length > 1, null, { timeout: 20000 }); need(await q.inputValue('#bsave input') === 'half a na', '[moments] the test wipes the name you’re typing');
  await q.waitForFunction(() => document.querySelector('.goals .no'), null, { timeout: 30000 }); need(/One of the 6 servers breaks/.test(await text(q)), '[moments] the wrong part fails: ' + (await text(q)).slice(0, 200));
  await q.locator('.nl', { hasText: 'Server' }).click(); await q.waitForTimeout(400); need(await q.innerText('#st-n') === '6' && /1 of 6 is broken/.test(await text(q)), '[moments] the broken server is gone from the count'); await q.click('[data-b="break"]'); await q.waitForTimeout(400); need(!/1 of 6/.test(await text(q)), '[moments] it can’t be repaired');
  await q.click('[data-b="home"]'); await q.click('[data-b="test"]'); await q.waitForTimeout(300); await q.locator('.nl', { hasText: 'Database' }).click(); await q.click('[data-b="break"]'); await q.waitForTimeout(400); need(/down/.test(await q.locator('.nl', { hasText: 'Database' }).getAttribute('class')), '[moments] Break it during a test does nothing');
  await c2.close(); step('double clicks, Enter twice, undo while dragging, a theme change, breaking parts during and after a test');
}

// A replica that comes too late, and leaving for the example and coming back: your system runs on as you left it.
async function away() {
  const { ctx, pg } = await start(DESK, '#build', 'away'), answered = () => pg.innerText('#h-ok').then(parseFloat), back = async () => { await pg.click('#h-w'); await pg.click('[data-w="tail"]'); await pg.waitForTimeout(500); await pg.click('#crumbs button'); await pg.waitForTimeout(500); };
  await pg.locator('.nl', { hasText: 'Database' }).click(); await pg.click('[data-b="break"]'); await pg.waitForTimeout(4500); await pg.click('[data-b="home"]'); await pg.click('details[data-m^="fix"] summary').catch(() => {}); need(/Repair the database first/.test(await pg.textContent('#b-why')), '[away] the advice doesn’t say to repair the database first');
  await pg.click('[data-add="replica"]'); await pg.waitForTimeout(400); await pg.click('[data-join="p1"]'); await pg.waitForTimeout(450); await pg.click('[data-join="p2"]'); await pg.waitForTimeout(5500);
  need(await answered() < 60, `[away] a new replica has data from a broken database: ${await answered()}%`); await pg.locator('.nl', { hasText: 'Replica' }).click(); await pg.waitForTimeout(400); need(/before it could copy/.test(await text(pg)), '[away] the replica doesn’t say why it’s empty');
  await pg.evaluate(() => { const t = document.getElementById('traffic'); t.value = +t.value + 40; t.dispatchEvent(new Event('input')); }); await pg.waitForTimeout(300); const state = () => pg.evaluate(() => [document.getElementById('tv').textContent, [...document.querySelectorAll('.nl.down')].map(e => e.textContent).join()].join(' ')), was = await state();
  await back(); need(await state() === was && /Database/.test(was), `[away] it was “${was}”, and now “${await state()}”`);
  await pg.click('[data-m="learn"]'); await pg.waitForTimeout(500); await pg.click('[data-m="build"]'); await pg.waitForTimeout(500); need(await state() === was, `[away] after Learn: “${was}”, and now “${await state()}”`);
  await pg.locator('.nl', { hasText: 'Database' }).click(); await pg.waitForTimeout(400); await pg.click('[data-b="break"]'); await pg.waitForTimeout(1500); await pg.click('[data-b="break"]'); await pg.waitForTimeout(6500); need(await answered() > 99, `[away] after a repair, the replica doesn’t take over: ${await answered()}%`);
  // A failed test keeps its result, and what broke stays broken. A test that is still going goes on.
  await pg.selectOption('#bs', '5'); await pg.waitForTimeout(400); await pg.click('[data-b="test"]'); await pg.waitForFunction(() => document.querySelector('.goals .no'), null, { timeout: 40000 }); await pg.waitForTimeout(500); const goals = () => pg.innerText('.goals'), said = await goals(), stood = await state(); await back(); need(await goals() === said && await state() === stood, `[away] the result was “${said}”, and now “${await goals()}”; “${stood}”, “${await state()}”`);
  await pg.click('[data-b="test"]'); await pg.waitForTimeout(1500); await back(); need(await pg.innerText('[data-b="test"]') === 'Stop the test', '[away] the test stopped by itself'); await pg.waitForFunction(() => document.querySelector('.goals .no'), null, { timeout: 40000 });
  await ctx.close(); step('a replica that came too late; to the example and back');
}

// The moment a test ends, and another system on the floor.
async function ends() {
  // A tap in the very moment the test ends: the result counts.
  const url = inside('build-ends'), { ctx, pg } = await open(DESK, '#build-1', 'ends', null, url), tap = () => pg.evaluate(() => new Promise(done => { const on = () => { const T = window.lab.cur.test; if (!T || T.over) { window.lab.pick('p1'); done(); } else requestAnimationFrame(on); }; requestAnimationFrame(on); }));
  await pg.waitForTimeout(800); await pg.click('[data-add="app"]'); await pg.waitForTimeout(400); await pg.click('[data-join="u"]'); await pg.waitForTimeout(400); await pg.keyboard.press('Escape'); await pg.click('[data-add="db"]'); await pg.waitForTimeout(400); await pg.click('[data-join="p1"]'); await pg.waitForTimeout(400); await pg.keyboard.press('Escape');
  await pg.evaluate(() => { for (let i = 0; i < 40; i++) window.lab.tick(window.lab.cur, .1); }); await pg.click('[data-b="test"]'); await tap(); await pg.waitForTimeout(400); let s = await saved(pg); need(s.ok.includes(1), `[ends] solved, but it doesn’t count: ${JSON.stringify(s.ok)}, ${await pg.evaluate(() => JSON.stringify([window.lab.cur.test && window.lab.cur.test.res, window.lab.cur.nodes.map(n => n.id)]))}`);
  await pg.evaluate(() => window.lab.pick(null)); await pg.waitForTimeout(300); need(await pg.locator('[data-b="next"]').count() === 1, '[ends] no way to the next challenge');
  await pg.selectOption('#bs', '2'); await pg.waitForTimeout(500); await pg.click('[data-b="test"]'); await tap(); await pg.evaluate(() => window.lab.pick(null)); await pg.waitForTimeout(300); const g = await pg.innerText('.goals'); need(await pg.locator('.goals .no').count() === 1 && !/Trying it/.test(g), `[ends] a failed test never ends: “${g}”`);
  await ctx.close();
  // Starting over, and opening a saved system: everything works, whatever was broken before. Undo brings back what you had.
  const { ctx: c2, pg: q } = await start(DESK, '#build', 'ends 2'), state = () => q.evaluate(() => [...document.querySelectorAll('.nl.down')].map(e => e.textContent).join()), smash = async () => { await q.locator('.nl', { hasText: 'Database' }).click(); await q.waitForTimeout(400); await q.click('[data-b="break"]'); await q.waitForTimeout(400); await q.click('[data-b="home"]'); await q.waitForTimeout(400); need(/Database/.test(await state()), '[ends] the database isn’t broken'); };
  await q.click('details[data-m="mine"] summary'); await q.fill('#bsave input', 'Good shop'); await q.click('#bsave button'); await q.waitForTimeout(400);
  await smash(); await q.click('[data-b="reset"]'); await q.waitForTimeout(400); need(await state() === '' && /works again/.test(await logs(q)), `[ends] Start over with the start design: “${await state()}”, “${await logs(q)}”`);
  await q.click('[data-add="cache"]'); await q.waitForTimeout(400); await q.click('[data-join="p1"]'); await q.waitForTimeout(400); await smash(); await q.click('[data-b="reset"]'); await q.waitForTimeout(400); need(await state() === '', `[ends] Start over: still broken: ${await state()}`);
  await q.click('[data-b="undo"]'); await q.waitForTimeout(400); need(await state() === '' && await q.locator('.nl').count() === 4, '[ends] undo doesn’t bring the system back'); await smash(); if (!await q.locator('[data-open="0"]').isVisible()) await q.click('details[data-m="mine"] summary'); await q.locator('[data-open]').last().click(); await q.waitForTimeout(500); need(await state() === '', `[ends] opened a saved system: still broken: ${await state()}`);
  // Messages of the screen you leave stay there.
  await q.click('[data-m="explore"]'); await q.waitForTimeout(500); await q.selectOption('#sc', 'web'); await q.locator('[data-ex]').first().click(); await q.waitForTimeout(300); need(/Experiment/.test(await logs(q)), '[ends] no message about the experiment'); await q.selectOption('#sc', 'rides'); await q.waitForTimeout(300); need(!/Experiment/.test(await logs(q)), `[ends] an old message: “${await logs(q)}”`);
  await c2.close();
  // A replica that lost its connection has an old copy. A new database with an old number has no copies anywhere.
  const url3 = inside('build-copies'), { ctx: c3, pg: r } = await open(DESK, '#build', 'ends 3', null, url3), go = s => r.evaluate(s => { for (let i = 0; i < s * 10; i++) window.lab.tick(window.lab.cur, .1); return Math.round(100 - window.lab.cur.err * 100); }, s), at = id => r.evaluate(id => { window.lab.pick(null); window.lab.pick(id); }, id), hit = async x => { await r.waitForTimeout(400); await r.click(x); await r.waitForTimeout(100); }, note = () => r.innerText('#st-note');
  await r.waitForTimeout(800); await hit('[data-add="replica"]'); await hit('[data-join="p1"]'); await hit('[data-join="p2"]'); await go(3); await at('p3'); await hit('[data-cut="p2"]'); await at('p2'); await hit('[data-b="break"]'); let v = await go(15); await at('p3'); need(v === 50 && /old copy/.test(await note()), `[ends] a replica without its connection: ${v}%, “${await note()}”`);
  await at(null); await r.waitForTimeout(300); need(/still has a copy/.test(await r.textContent('#b-why')), `[ends] the advice: “${await r.textContent('#b-why')}”`);
  // One of two databases breaks: the cache only loses the copies of that one, says so, and doesn't get them back when you change something else.
  await hit('[data-b="reset"]'); await hit('[data-add="db"]'); await hit('[data-join="p1"]'); await at(null); await hit('[data-add="cache"]'); await hit('[data-join="p1"]'); const id = x => r.evaluate(x => window.lab.cur.nodes.find(n => n.name === x).id, x), db2 = await id('Database 2'), c = await id('Cache');
  await at(db2); await hit('[data-b="break"]'); await go(20); await at(c); need(/Its copies from database 2 run out one by one/.test(await note()), `[ends] the cache after 20 s: “${await note()}”`); v = await go(50); await at(null); await at(c); need(v === 75 && /45%. It has no copies from database 2 left/.test(await note()), `[ends] the cache after 70 s: ${v}%, “${await note()}”`);
  await at(null); await hit('[data-add="queue"]'); v = await go(1); need(v === 75, `[ends] after adding a queue: ${v}%`); await at(db2); await hit('[data-b="break"]'); v = await go(30); need(v === 100, `[ends] after the repair: ${v}%`);
  await c3.close(); step('a test that ends while you tap; starting over; opening a saved system; old copies');
}

const want = (process.env.ONLY || '').split(',').filter(Boolean), go = (name, f) => !want.length || want.includes(name) ? f().catch(e => errors.push(`[${name}] ${e.message.split('\n').slice(0, 3).join(' ')}`)) : null;
await Promise.all([go('mouse', mouse), go('solve', solve), go('keyboard', keyboard)]);
await Promise.all([go('store', store), go('modes', modes)]);
await Promise.all([go('keeps', keeps), go('moments', moments), go('away', away)]); await go('ends', ends); await go('hurry', hurry);
const keep = { at: 5, d: { 5: BIG }, ok: [], saved: [] };
if (!want.length || want.includes('small')) {
  await Promise.all([small('phone', PHONE, '#build-5', keep), small('phone-dark', { ...PHONE, colorScheme: 'dark' }, '#build-4'), small('360', { ...PHONE, viewport: { width: 360, height: 640 } }, '#build-3')].map(x => x.catch(e => errors.push(e.message.slice(0, 200)))));
  await Promise.all([small('tablet', { viewport: { width: 768, height: 1024 } }, '#build-5', keep), small('wide', { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }, '#build-5', keep), small('sideways', { ...PHONE, viewport: { width: 760, height: 360 } }, '#build-5', keep)].map(x => x.catch(e => errors.push(e.message.slice(0, 200)))));
  step('phones, a tablet, a wide screen and a phone on its side');
}
await finish();
