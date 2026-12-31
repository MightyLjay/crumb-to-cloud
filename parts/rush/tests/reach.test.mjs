// Taps land on what you see, the keyboard never gets lost, small and short screens show what they should, nobody gets stuck, and the objects have no holes.
import { open, inside, still, errors, step, finish } from './helpers.mjs';

const url = inside('reach'), no = (where, what) => errors.push(`[${where}] ${what}`);
const phone = (width, height) => ({ viewport: { width, height }, hasTouch: true, isMobile: true });
const inPage = { // where things are, as the running app sees them
  labels: () => window.lab.cur.nodes.map(n => { const r = n.v.el.getBoundingClientRect(); return { id: n.id, name: n.name, hidden: !!n.v.hid || n.v.el.style.visibility === 'hidden', x: r.left, y: r.top, w: r.width, h: r.height }; }),
  bodies: () => { const { cur, cam, THREE } = window.lab, c = document.querySelector('#gl canvas').getBoundingClientRect(); return cur.nodes.map(n => { const v = new THREE.Vector3(n.d.x, n.v.top * .45, n.d.z).project(cam); return { id: n.id, name: n.name, x: c.left + (v.x + 1) / 2 * c.width, y: c.top + (1 - v.y) / 2 * c.height }; }); },
  // The part whose label or object you see at a spot.
  seenAt: ([x, y]) => { const l = document.elementFromPoint(x, y)?.closest('.nl'), n = l && window.lab.cur.nodes.find(n => n.v.el === l); return n ? n.id : null; },
  part: ([x, y]) => window.lab.partAt({ clientX: x, clientY: y }),
};

// Waits until nothing moves any more, the camera either. After a drag it glides on for a while, and the names are arranged once more when it stops.
async function settled(pg, tag) {
  const at = () => pg.evaluate(() => [...window.lab.cam.position.toArray().map(v => v.toFixed(3)), ...window.lab.cur.nodes.map(n => n.v.hid ? '-' : (n.v.box || []).map(Math.round).join())].join(' '));
  for (let old = await at(), same = 0, end = Date.now() + 15000; same < 3;) { await pg.waitForTimeout(160); const now = await at(); same = now === old ? same + 1 : 0; old = now; if (Date.now() > end) { no(tag, 'the picture never stops moving'); return; } }
}

// A tap on a label picks that label, also where labels crowd. A tap just beside a small label picks the closest one. A tap on an object picks the object.
async function taps() {
  let count = 0, near = 0;
  for (const [w, h, hash, part] of [[390, 760, '#web'], [360, 640, '#lesson-10', 2], [360, 640, '#build-4'], [740, 360, '#k8s'], [1440, 900, '#k8s']]) {
    const tag = `taps ${w}×${h} ${hash}`, { ctx, pg } = await open(phone(w, h), hash, tag, null, url); if (part) { await pg.click(`[data-st="${part}"]`); await pg.waitForTimeout(700); } await pg.click('#play'); await still(pg, tag);
    const L = (await pg.evaluate(inPage.labels)).filter(l => !l.hidden);
    for (const l of L) for (const [fx, fy] of [[.5, .15], [.5, .5], [.5, .85], [.08, .5], [.92, .5]]) {
      const at = [l.x + l.w * fx, l.y + l.h * fy], seen = await pg.evaluate(inPage.seenAt, at), got = await pg.evaluate(inPage.part, at); count++;
      if (seen && got !== seen) no(tag, `a tap on the label of ${seen} picks ${got}`); if (!seen && !await pg.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('#hud'), at)) no(tag, `${l.name}: its label can’t be tapped at ${fx}, ${fy}`);
    }
    for (const l of L) for (const dy of [-l.h / 2 - 9, l.h / 2 + 9]) { const at = [l.x + l.w / 2, l.y + l.h / 2 + dy]; if (at[1] < 60) continue; const free = await pg.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', at); if (free) { near++; if (!await pg.evaluate(inPage.part, at)) no(tag, `a tap 9 px from the label of ${l.name} picks nothing`); } }
    // For real, with a finger: the panel must show the part you tapped.
    for (const b of (await pg.evaluate(inPage.bodies)).slice(0, 5)) {
      await settled(pg, tag); // the names may still be on their way after the last tap
      const want = await pg.evaluate(inPage.seenAt, [b.x, b.y]) || await pg.evaluate(inPage.part, [b.x, b.y]); if (!await pg.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('#stage') && !document.elementFromPoint(x, y).closest('#hud, #hd'), [b.x, b.y])) continue;
      await pg.touchscreen.tap(b.x, b.y); await pg.waitForTimeout(500); const got = await pg.evaluate(() => window.lab.sel); if (got !== want) no(tag, `a finger on ${want} selects ${got}`);
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(500); await still(pg, tag); if (await pg.evaluate(() => window.lab.sel) && !hash.startsWith('#build')) await pg.keyboard.press('Escape');
    }
    await ctx.close();
  }
  step(`${count} taps on labels and ${near} beside them pick what you see`);
}

// Dragging in Build moves the object under the finger, not the one whose label is close by.
async function drags() {
  const { ctx, pg } = await open({ viewport: { width: 360, height: 640 } }, '#build-4', 'drags', null, url); await pg.click('#play'); await still(pg, 'drags');
  for (const name of ['Database', 'Email service']) {
    const b = (await pg.evaluate(inPage.bodies)).find(b => b.name === name), want = await pg.evaluate(inPage.seenAt, [b.x, b.y]) || b.id, spots = () => pg.evaluate(() => Object.fromEntries(window.lab.cur.nodes.map(n => [n.id, [n.d.x, n.d.z].join()]))), was = await spots();
    await pg.mouse.move(b.x, b.y); await pg.mouse.down(); await pg.mouse.move(b.x + 12, b.y + 14, { steps: 4 }); await pg.mouse.move(b.x + 24, b.y + 34, { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(400);
    const now = await spots(), moved = Object.keys(now).filter(k => now[k] !== was[k]); if (moved.join() !== want) no('drags', `dragging ${name} (${want}) moves ${moved}`); await still(pg, 'drags');
  }
  await ctx.close(); step('a drag moves the part under the finger');
}

// Two fingers move the camera and never a part, wherever they come down. One finger that starts on a name turns the view. The line you draw between parts leaves with the finger.
async function fingers() {
  const state = pg => pg.evaluate(() => { const L = window.lab, p = L.cam.position, t = L.ctl.target; return { far: p.distanceTo(t), turn: Math.atan2(p.x - t.x, p.z - t.z), spots: L.cur.nodes.map(n => [n.d.x, n.d.z, n.v.g.position.x, n.v.g.position.z].join()).join(' '), sel: L.sel }; });
  for (const [w, h, hash, kind, simple] of [[390, 844, '#build-4', 'bodies'], [390, 844, '#build-4', 'labels'], [390, 844, '#web', 'labels'], [740, 360, '#lesson-3-change', 'labels'], [390, 844, '#lesson-3', 'labels', true], [390, 844, '#web', 'labels', true]]) {
    const tag = `fingers ${w}×${h} ${hash} on ${kind}${simple ? ', simple' : ''}`, { ctx, pg } = await open({ ...phone(w, h), simple }, hash, tag, null, url), cdp = await ctx.newCDPSession(pg); await pg.evaluate(() => { window.lab.G.play = false; }); await still(pg, tag);
    const send = (type, ...at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) });
    const box = await pg.locator('#gl').boundingBox(), all = (await pg.evaluate(inPage[kind])).filter(b => !b.hidden).map(b => ({ ...b, x: b.x + (b.w || 0) / 2, y: b.y + (b.h || 0) / 2 })).filter(b => b.id !== 'u' && b.y > box.y + 20 && b.y < box.y + box.height - 20);
    let a, b, far = 0; for (const p of all) for (const q of all) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d > far && d < (simple ? 420 : 260)) { far = d; a = p; b = q; } }
    const was = await state(pg), mid = [(a.x + b.x) / 2, (a.y + b.y) / 2], at = (p, k) => [mid[0] + (p.x - mid[0]) * k, mid[1] + (p.y - mid[1]) * k];
    // The first finger already moved a bit, as real ones do.
    await send('touchStart', at(a, 1)); await pg.waitForTimeout(60); await send('touchMove', at(a, .8)); await pg.waitForTimeout(60); await send('touchStart', at(a, .8), at(b, 1)); for (let k = .75; k > .35; k -= .1) { await send('touchMove', at(a, k), at(b, k)); await pg.waitForTimeout(30); } await send('touchEnd'); await pg.waitForTimeout(700);
    const now = await state(pg); if (now.spots !== was.spots) no(tag, `a pinch over ${a.name} and ${b.name} moves a part`); if (!(now.far > was.far * 1.1)) no(tag, `a pinch over ${a.name} and ${b.name} doesn’t zoom out: ${was.far.toFixed(1)} → ${now.far.toFixed(1)}`); if (now.sel !== was.sel) no(tag, `a pinch selects ${now.sel}`);
    if (kind === 'labels' && !hash.startsWith('#build')) {
      const l = (await pg.evaluate(inPage.labels)).filter(l => !l.hidden && l.y > box.y + 20 && l.y < box.y + box.height - 40)[2], x = l.x + l.w / 2, y = l.y + l.h / 2; const hit = await pg.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.nl'), [x, y]);
      await send('touchStart', [x, y]); for (let k = 1; k < 8; k++) { await send('touchMove', [x + k * 12, y]); await pg.waitForTimeout(25); } await send('touchEnd'); await pg.waitForTimeout(500); const then = await state(pg);
      if (!hit || Math.abs(then.turn - now.turn) < .1) no(tag, `a finger that drags from ${l.name} doesn’t turn the view`); if (then.sel) no(tag, `it selects ${then.sel}`);
    }
    // After all that, one finger still does what it did.
    await settled(pg, tag); const spot = (await pg.evaluate(inPage.labels)).find(l => !l.hidden && l.y > box.y + 20 && l.y < box.y + box.height - 40), c = [spot.x + spot.w / 2, spot.y + spot.h / 2], want = await pg.evaluate(inPage.part, c); await pg.touchscreen.tap(...c); await pg.waitForTimeout(500); if ((await state(pg)).sel !== want) no(tag, `after a pinch, a tap on ${want} selects ${(await state(pg)).sel}`);
    await ctx.close();
  }
  { // A pinch while a test runs changes nothing, so the test goes on. Moving a part for real stops it.
    const { ctx, pg } = await open(phone(390, 844), '#build-2', 'fingers test', null, url), cdp = await ctx.newCDPSession(pg); await still(pg, 'fingers test'); await pg.tap('[data-b="test"]'); await pg.waitForTimeout(900);
    const send = (type, ...at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) }), b = (await pg.evaluate(inPage.bodies)).find(x => x.name === 'Server'), on = () => pg.evaluate(() => !!window.lab.cur.test && !window.lab.cur.test.over), was = (await state(pg)).spots;
    await send('touchStart', [b.x, b.y]); for (let k = 1; k <= 5; k++) { await send('touchMove', [b.x + k * 5, b.y]); await pg.waitForTimeout(20); } await send('touchStart', [b.x + 25, b.y], [b.x + 25, b.y + 90]); for (let k = 1; k <= 4; k++) { await send('touchMove', [b.x + 25, b.y - k * 6], [b.x + 25, b.y + 90 + k * 6]); await pg.waitForTimeout(20); } await send('touchEnd'); await pg.waitForTimeout(300);
    if (!await on()) no('fingers', 'a pinch stops the test'); if ((await state(pg)).spots !== was) no('fingers', 'a pinch during a test moves a part');
    await still(pg, 'fingers test'); const c = (await pg.evaluate(inPage.bodies)).find(x => x.name === 'Server'); await send('touchStart', [c.x, c.y]); for (let k = 1; k <= 8; k++) { await send('touchMove', [c.x + k * 8, c.y + k * 4]); await pg.waitForTimeout(20); } await send('touchEnd'); await pg.waitForTimeout(400); if (await on() || (await state(pg)).spots === was) no('fingers', 'moving a part during a test doesn’t stop it'); await ctx.close();
  }
  const { ctx, pg } = await open({ viewport: { width: 1280, height: 800 } }, '#build-4', 'fingers line', null, url); await pg.click('#play'); await still(pg, 'fingers line');
  const b = await pg.evaluate(inPage.bodies), from = b.find(x => x.name === 'Server'); await pg.mouse.click(from.x, from.y); await pg.waitForTimeout(500); const h = await pg.locator('#hd').boundingBox(), seen = () => pg.locator('#rub').isVisible();
  await pg.mouse.move(h.x + 20, h.y + 20); await pg.mouse.down(); await pg.mouse.move(h.x + 90, h.y + 90, { steps: 5 }); await pg.waitForTimeout(100); const during = await seen(); await pg.mouse.up(); await pg.waitForTimeout(300); if (!during || await seen()) no('fingers', `the dashed line: ${during} while you pull, ${await seen()} after you let go`);
  await ctx.close(); step('two fingers move the camera and never a part');
}

// What has the focus is on the screen, has an outline, and nothing lies over it.
const focus = () => {
  const e = document.activeElement; if (!e || e === document.body) return { lost: true };
  const r = e.getBoundingClientRect(), c = getComputedStyle(e), x = Math.min(innerWidth - 2, Math.max(2, r.left + Math.min(r.width / 2, 60))), top = document.elementFromPoint(x, r.top + Math.min(r.height / 2, 20));
  return { what: (e.id || e.dataset.f || e.innerText || e.tagName).slice(0, 30), tag: e.tagName, shown: c.visibility !== 'hidden' && r.width > 0 && r.top > -2 && r.top < innerHeight - 8, clear: !!top && (top === e || e.contains(top) || e.tagName === 'PRE' || !!e.closest('.nl')), outline: c.outlineStyle !== 'none' };
};
// A task that gets done scrolls the panel to its text. The button you’re on stays in full view, also a moment later.
async function done(pg, tag) {
  for (const l of [1, 3, 5]) {
    await pg.evaluate(h => { location.hash = h; }, `#lesson-${l}-change`); await pg.waitForTimeout(600); const knobs = await pg.locator('[data-kb]').count();
    for (let i = 0; i < Math.min(knobs, 6); i++) { const e = pg.locator('[data-kb]').nth(i); await e.focus(); await pg.keyboard.press('Shift'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(1500); const cut = await pg.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), p = document.getElementById('panel').getBoundingClientRect(), bar = document.querySelector('#pbody .lnav').getBoundingClientRect(); return e.matches('[data-kb]') ? Math.max(p.top - r.top, r.bottom - Math.min(p.bottom, bar.top)) : 0; }); if (cut > 1) no(tag, `lesson ${l}: ${Math.round(cut)} px of the button you’re on is out of sight after you press it`); }
  }
}
async function keys() {
  let stops = 0, presses = 0;
  const check = async (pg, where, after) => { let f = await pg.evaluate(focus); if (!f.lost && !f.clear) { await pg.waitForTimeout(1000); f = await pg.evaluate(focus); } /* a sheet that’s still sliding away */ if (f.lost) no(where, `after ${after}, the focus is gone`); else if (!f.shown) no(where, `after ${after}, the focus is on “${f.what}”, out of sight`); else if (!f.clear) no(where, `after ${after}, something covers “${f.what}”, which has the focus`); else if (!f.outline) no(where, `after ${after}, “${f.what}” has the focus without an outline`); return f; };
  const walk = async (pg, where) => { await pg.evaluate(() => document.querySelector('#menu').focus()); let first = ''; for (let i = 0; i < 60; i++) { await pg.keyboard.press('Tab'); await pg.waitForTimeout(15); if (await pg.evaluate(() => document.activeElement === document.body)) break; const f = await check(pg, where, 'Tab'); if (i && f.what === first) break; first = first || f.what; stops++; } };
  const press = async (pg, where, sel) => { const e = pg.locator(sel).first(); if (!await e.count()) { no(where, `no ${sel}`); return; } await e.focus(); await pg.keyboard.press('Shift'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(450); presses++; await check(pg, where, `Enter on ${sel}`); };
  await Promise.all([[1280, 600], [390, 664]].map(async ([width, height]) => {
    const tag = `keys ${width}×${height}`, { ctx, pg } = await open({ viewport: { width, height } }, '#lesson-6', tag, null, url);
    const via = async sel => { await press(pg, tag, '#menu'); await press(pg, tag, '#nav ' + sel); };
    await done(pg, tag); await pg.evaluate(() => { location.hash = '#lesson-6'; }); await pg.waitForTimeout(600);
    await walk(pg, `${tag} story`); for (let i = 0; !await pg.locator('.ln.key').count(); i++) await press(pg, tag, '[data-ac],[data-nv="1"]');
    for (const p of [1, 2, 3, 4]) { await press(pg, tag, `[data-st="${p}"]`); await walk(pg, `${tag} lesson part ${p + 1}`); }
    // A lesson from its first button to its last, then a part in the model and back
    await via('[data-ls="0"]'); await via('[data-p="change"]'); await press(pg, tag, '.task [data-do]'); await pg.waitForSelector('.task.ok', { timeout: 15000 }); await check(pg, tag, 'finishing a task');
    for (const s of ['.nl:not(:has-text("Visitors"))', '[data-act="fail"]', '[data-act="revive"]', '[data-act="ov"]', '[data-st="1"]', '[data-nv="1"]', '[data-nv="1"]', '[data-nv="-1"]', '[data-st="2"]', '[data-kb]', '[data-st="3"]', '[data-hint]', '[data-hint]', '[data-hint]', '#wr', '[data-st="4"]', '[data-run]', '#crumbs button', '[data-nv="1"]']) await press(pg, tag, s);
    await via('[data-sec="build"] .tile.last'); await walk(pg, `${tag} build`); for (const s of ['[data-add="cache"]', '[data-join]', '[data-cut]', '[data-b="break"]', '[data-b="break"]', '[data-b="del"]', '[data-b="undo"]', '[data-b="redo"]', '[data-b="reset"]']) await press(pg, tag, s);
    await pg.selectOption('#bs', '1'); await press(pg, tag, '[data-b="test"]'); await pg.waitForTimeout(600); await check(pg, tag, 'a moment of testing'); await press(pg, tag, '[data-b="test"]');
    await pg.evaluate(() => localStorage.setItem('sal-sc', 'web')); await via('[data-sec="explore"] .tile.last'); const small = width < 900; if (small) await press(pg, tag, '#guide'); await walk(pg, `${tag} explore`);
    if (small) { if (!await pg.evaluate(() => document.getElementById('panel').classList.contains('open'))) await press(pg, tag, '#guide'); } await press(pg, tag, '[data-ex="1"]'); if (small) await press(pg, tag, '#guide'); await press(pg, tag, '[data-ex="0"]');
    await pg.keyboard.press('Escape'); await press(pg, tag, '.nl:has-text("App servers")'); for (const s of ['[data-act="plus"]', '[data-act="fail"]', '[data-act="revive"]', '[data-act="inside"]']) await press(pg, tag, s); await pg.waitForTimeout(900); await press(pg, tag, '#crumbs button'); await pg.waitForTimeout(700); await check(pg, tag, 'coming back out');
    if (small) { // Escape closes the sheet, and nothing in it can be reached while it's closed
      await press(pg, tag, '#guide'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); await check(pg, tag, 'Escape'); const open = await pg.evaluate(() => [document.getElementById('panel').classList.contains('open'), document.activeElement.id, document.getElementById('guide').getAttribute('aria-expanded')].join()); if (open !== 'false,guide,false') no(tag, 'Escape leaves the sheet as ' + open);
      for (let i = 0; i < 40; i++) { await pg.keyboard.press('Tab'); if (await pg.evaluate(() => document.getElementById('panel').contains(document.activeElement))) { no(tag, 'Tab goes into the closed sheet'); break; } }
    }
    await ctx.close();
  }));
  step(`${stops} stops with Tab and ${presses} buttons with Enter: the focus is always in sight`);
}

// A screen reader hears what changes: a finished task, the next step of the code, the result of a test.
async function spoken() {
  const { ctx, pg } = await open({ viewport: { width: 1280, height: 800 } }, '#lesson-1-change', 'spoken', null, url), heard = () => pg.innerText('#live');
  await pg.click('.task [data-do]'); await pg.waitForSelector('.task.ok', { timeout: 15000 }); await pg.waitForTimeout(100); if (!/^Done\. ./.test(await heard())) no('spoken', `a finished task says “${await heard()}”`);
  await pg.click('[data-st="1"]'); await pg.click('[data-nv="1"]'); await pg.waitForTimeout(100); const said = await heard(), shown = (await pg.innerText('.say p')).trim(); if (!said.startsWith(shown.slice(0, 40)) || /[`*]/.test(said)) no('spoken', `a code step says “${said}” instead of “${shown}”`);
  await pg.goto(url + '#build-2'); await pg.reload(); await pg.waitForTimeout(900); await pg.click('[data-b="test"]'); await pg.waitForFunction(() => /1,800/.test(document.getElementById('live').textContent), null, { timeout: 25000 }).catch(() => no('spoken', 'the result of a test isn’t read out')); if (!/Not solved/.test(await heard())) no('spoken', `a failed test says “${await heard()}”`);
  await ctx.close(); step('finished tasks, code steps and test results are read out');
}

// What an earlier task broke, and quick clicks.
async function late() {
  const { ctx, pg } = await open({ viewport: { width: 1440, height: 900 } }, '#lesson-1', 'late', null, url);
  // What you leave broken can still be repaired after the next task, and a button never offers to repair what works.
  for (const [l, bad] of [[4, s => s.f.w > .5], [8, s => !!s.f.crash], [9, s => !!s.N.a && s.N.a.down]]) {
    await pg.selectOption('#ls', String(l)); await pg.click('[data-p="change"]'); const broken = () => pg.evaluate(`(${bad})(window.lab.cur)`), offered = () => pg.locator('.late [data-do="fix"]').count(); let most = 0;
    for (let k = 0; await pg.locator('.task:not(.ok)').count() && k < 12; k++) { const n = await pg.evaluate(() => window.lab.ls.done.size), b = pg.locator('.task:not(.ok) [data-do="do"],.task:not(.ok) [data-do="run"]').last(); await b.click(); await pg.waitForFunction(n => window.lab.ls.done.size > n, n, { timeout: 4000 }).catch(() => 0); await pg.waitForTimeout(400); if (!!await offered() !== (await broken() && !await pg.locator('.task.ok [data-do="fix"]').count())) no('late', `lesson ${l + 1}: ${await offered()} late undo buttons, broken: ${await broken()}`); most = Math.max(most, await offered()); }
    if (l < 9 && !most) no('late', `lesson ${l + 1}: you can’t repair what an earlier task broke`);
    if (l === 8) { const word = await pg.evaluate(() => { const L = window.lab, a = L.cur.N.app; L.pick('app'); const t = document.getElementById('st-note').textContent; L.pick(null); return [t, a.n, L.ls.k.srv]; }); if (!word[0].includes(`1 of ${word[2]} is broken`) || word[1] !== word[2] - 1) no('late', `lesson 9, a broken server: ${word}`); }
    if (most) { await pg.click('.late [data-do="fix"]'); await pg.waitForTimeout(300); if (await broken() || await offered()) no('late', `lesson ${l + 1}: a late repair doesn’t repair`); }
  }
  // The second click of a double click doesn't press the button that has just come up under it.
  for (const l of [1, 5, 10]) {
    await pg.selectOption('#ls', String(l)); await pg.click('[data-st="1"]'); await pg.waitForTimeout(400); await pg.click('[data-nv="-1"]'); await pg.waitForTimeout(600); await pg.locator('.nv [data-st="1"]').dblclick(); await pg.waitForTimeout(150);
    let at = await pg.evaluate(() => `${window.lab.ls.kind} ${window.lab.ls.step}`); if (at !== 'code 0') no('late', `lesson ${l + 1}: a double click on “See the code” lands on ${at}`);
    await pg.waitForTimeout(400); for (let k = 0; k < 3; k++) await pg.click('[data-nv="1"]'); at = await pg.evaluate(() => window.lab.ls.step); if (at !== 3) no('late', `lesson ${l + 1}: three quick clicks on “Next step” lead to step ${at + 1}`);
  }
  // A switch can take away the part that an undo button repairs. The button then leaves, or at least does no harm.
  for (const [l, knob, part] of [[5, 'later', 'wk'], [9, 'shared', 'store']]) {
    await pg.selectOption('#ls', String(l)); await pg.click('[data-p="change"]');
    for (let k = 0; await pg.locator('.task:not(.ok)').count() && k < 12; k++) { const n = await pg.evaluate(() => window.lab.ls.done.size); await pg.locator('.task:not(.ok) [data-do="do"],.task:not(.ok) [data-do="run"]').last().click(); await pg.waitForFunction(n => window.lab.ls.done.size > n, n, { timeout: 4000 }).catch(() => 0); await pg.waitForTimeout(400); }
    const undo = () => pg.locator('[data-do="fix"]').count(); if (!await undo()) no('late', `lesson ${l + 1}: no undo button at the end`); await pg.locator(`[data-kb="${knob}"]`).first().click(); await pg.waitForTimeout(500);
    if (await pg.evaluate(id => !!window.lab.cur.N[id], part)) no('late', `lesson ${l + 1}: the switch leaves ${part}`); if (await undo()) no('late', `lesson ${l + 1}: still offers to repair a part that is gone`);
  }
  // What waits or is broken in a part comes back with it.
  await pg.selectOption('#ls', '5'); await pg.click('[data-p="change"]'); await pg.evaluate(() => { const T = window.lab.tasks; window.lab.G.play = false; T.down('wk'); T.step(8); }); const pile = () => pg.evaluate(() => { const N = window.lab.cur.N; return N.q ? [Math.round(N.q.outs[0].bl), N.wk.down] : null; }), before = await pile();
  await pg.click('[data-kb="later"]'); await pg.evaluate(() => { window.lab.G.play = false; }); const between = await pile(); await pg.waitForTimeout(400); await pg.click('[data-kb="later"]'); await pg.evaluate(() => { window.lab.G.play = false; }); const after = await pile(); if (between || !after || !after[1] || after[0] < before[0] || before[0] < 200) no('late', `lesson 6: the pile was ${before}, and after switching off and on ${after}`);
  // In Explore too. Every other test clicks “Controls” once.
  await pg.setViewportSize({ width: 1280, height: 720 }); await pg.evaluate(() => { location.hash = '#web'; }); await pg.waitForTimeout(900); await pg.click('[data-ex="0"]'); await pg.waitForTimeout(500); await pg.locator('#ctl').dblclick(); await pg.waitForTimeout(400);
  if (!await pg.evaluate(() => window.lab.cur.N.cache.down && document.body.classList.contains('ctrls'))) no('late', 'a double click on “Controls” also presses what comes up under it');
  await pg.evaluate(() => window.lab.pick('app')); await pg.waitForTimeout(400); await pg.locator('[data-act="fail"]').dblclick(); await pg.waitForTimeout(300); if (!await pg.evaluate(() => window.lab.cur.N.app.down)) no('late', 'a double click on “Break it” breaks and repairs');
  await pg.waitForTimeout(400); await pg.click('[data-act="revive"]'); await pg.waitForTimeout(400); const n0 = await pg.evaluate(() => window.lab.cur.N.app.n); for (let k = 0; k < 3; k++) await pg.click('[data-act="plus"]'); if (await pg.evaluate(() => window.lab.cur.N.app.n) !== n0 + 3) no('late', 'three quick clicks on + don’t add three');
  await ctx.close();
  // On a phone the explanation of an experiment is behind the sheet. The button says so, until you reset.
  for (const [w, h] of [[360, 640], [740, 360]]) {
    const { ctx, pg } = await open(phone(w, h), '#web', `late ${w}×${h}`, null, url), says = () => pg.textContent('#guide'); if (await says() !== 'Guide') no('late', `the button starts as “${await says()}”`);
    await pg.tap('#guide'); await pg.waitForTimeout(450); if (/ouble/.test(await pg.textContent('#pbody > .note'))) no('late', 'a phone asks for a double tap'); await pg.tap('[data-ex="0"]'); await pg.waitForTimeout(900); if (await says() !== 'What’s happening?') no('late', `${w}×${h}: after Run, the button says “${await says()}”`);
    await pg.tap('#guide'); await pg.waitForTimeout(500); const r = await pg.evaluate(() => { const b = document.querySelector('.exd').getBoundingClientRect(); return [b.top, b.bottom, innerHeight]; }); if (!(r[0] > 0 && r[0] < r[2] - 60)) no('late', `${w}×${h}: the explanation is out of view: ${r}`);
    await pg.keyboard.press('Escape'); await pg.evaluate(() => document.getElementById('reset').click()); if (await says() !== 'Guide') no('late', 'after Reset, the button still talks about the experiment'); await ctx.close();
  }
  step('what a task broke can be repaired later, and a double click counts once');
}

// Every task can be finished with only its own buttons, also after undoing the one before. An undo button leaves once it’s used.
async function unstuck() {
  let count = 0, undone = 0; const { ctx, pg } = await open({ viewport: { width: 1440, height: 900 } }, '#lesson-1', 'unstuck', null, url);
  for (let l = 0; l < 12; l++) for (const kind of ['change']) {
    await pg.selectOption('#ls', String(l)); await pg.click(`[data-p="${kind}"]`);
    for (let i = 0; await pg.locator('.task:not(.ok)').count(); i++) {
      const done = n => pg.waitForFunction(n => window.lab.ls.done.size > n, i, { timeout: n }).then(() => true, () => false), name = (await pg.innerText('.task:not(.ok) p')).slice(0, 40);
      let ok = false; for (let k = 0; k < 2 && !ok; k++) { const b = pg.locator('.task:not(.ok) .btn:not([data-do="also"])'); if (!await b.count()) break; await b.click({ timeout: 4000 }).catch(() => {}); /* gone: the task was done just before */ ok = await done(k || !await pg.locator('.task:not(.ok) [data-do="do"]').count() ? 25000 : 1500); }
      if (!ok) { no('unstuck', `lesson ${l + 1}, “${name}…”: its buttons don’t finish it`); break; } count++; await pg.waitForTimeout(60);
      const undo = pg.locator('.task [data-do="fix"]'); if (await undo.count()) { await undo.click(); undone++; await pg.waitForTimeout(400); /* the next button may be in the same place now, and that takes a person a moment too */ if (await undo.count()) no('unstuck', `lesson ${l + 1}: “${await undo.innerText()}” stays after it’s used`); }
    }
    // Your own shop keeps its goals and its visitors while you look at another part.
    if (l === 8) { const at = () => pg.evaluate(() => `${window.lab.ls.done.size} goals, ${Math.round(window.lab.cur.traffic)} a second, ${window.lab.ls.k.srv} servers`), was = await at(); await pg.click('[data-st="0"]'); await pg.click('[data-st="2"]'); await pg.click('[data-st="3"]'); await pg.click('[data-st="1"]'); if (await at() !== was) no('unstuck', `lesson 9 forgets your shop: ${was}, then ${await at()}`); }
  }
  await ctx.close(); step(`${count} tasks can be finished with their own buttons, ${undone} can be undone`);
}

// The buttons also work after you tried other things first: the least or the most traffic, other knobs, or a broken part.
async function odd() {
  const { ctx, pg } = await open({ viewport: { width: 1440, height: 900 } }, '#lesson-1', 'odd', null, url); let count = 0;
  for (let l = 0; l < 12; l++) for (const kind of ['change']) {
    const r = await pg.evaluate(([l, kind]) => {
      const L = window.lab, T = L.tasks, out = []; let n = 0; L.G.play = false;
      // Does task i with its own buttons: the first one, and “Do it for me” if that takes its place.
      const press = i => { for (let k = 0; k < 2 && L.ls.done.size <= i; k++) { const b = document.querySelector('.task:not(.ok) .btn:not([data-do="also"])'); if (!b) return false; b.click(); L.G.play = false; T.step(b.dataset.do === 'do' || !document.querySelector('.task:not(.ok) [data-do="do"]') ? 25 : 3); } return L.ls.done.size > i; };
      const upTo = i => { T.go(l ? 0 : 1, 'recap'); T.go(l, kind); L.G.play = false; T.step(3); for (let k = 0; k < i; k++) if (!press(k)) return false; return true; };
      const total = () => { let i = 0; T.go(l ? 0 : 1, 'recap'); T.go(l, kind); L.G.play = false; T.step(3); while (document.querySelector('.task:not(.ok)') && press(i)) i++; return i; }, tasks = total();
      for (let i = 0; i < tasks; i++) {
        upTo(i); const starts = [['the least traffic', () => T.traffic(0)], ['the most traffic', () => T.traffic(1e9)], ...L.cur.nodes.filter(x => x.d.t !== 'users' && x.id !== 'bot').map(x => [`${x.name} broken`, () => T.down(x.id)]),
          ...(kind === 'change' ? T.knobs().flatMap(k => k.sw ? [[`“${k.label}” flipped`, () => T.set(k.id, !L.ls.k[k.id])]] : [[`“${k.label}” at its lowest`, () => T.set(k.id, k.vals[0])], [`“${k.label}” at its highest`, () => T.set(k.id, k.vals[k.vals.length - 1])]]) : [])];
        for (const [name, odd] of starts) {
          if (!upTo(i)) { out.push(`task ${i + 1}: can’t get there`); break; } const text = document.querySelector('.task:not(.ok) p')?.textContent.slice(0, 50); odd(); T.step(4); n++; if (L.ls.done.size > i) continue; // that was the answer
          if (!press(i)) out.push(`task ${i + 1} “${text}…” after ${name}: its buttons don’t finish it`);
        }
      }
      return [n, out];
    }, [l, kind]);
    count += r[0]; r[1].forEach(x => no(`odd, lesson ${l + 1}, ${kind}`, x));
  }
  await ctx.close(); step(`${count} odd starts: the buttons of every task still work`);
}

// The model faces the same way in every part of a lesson after its story, whatever the window.
async function steady() {
  for (const [width, height] of [[1024, 768], [1100, 820], [940, 700], [390, 760]]) {
    const { ctx, pg } = await open({ viewport: { width, height } }, '#lesson-4', 'steady', null, url), ways = [];
    for (const p of [1, 2, 3, 4]) { await pg.click(`[data-st="${p}"]`); await pg.waitForTimeout(500); ways.push(await pg.evaluate(() => { const { cur, cam, THREE } = window.lab, at = n => new THREE.Vector3(n.d.x, 0, n.d.z).project(cam), a = at(cur.N.u), b = at(cur.N.ph); return Math.abs(b.x - a.x) * innerWidth > Math.abs(b.y - a.y) * innerHeight ? 'across' : 'down'; })); }
    if (new Set(ways).size > 1) no(`steady ${width}×${height}`, `the model turns between parts: ${ways}`); await ctx.close();
  }
  // The same on a tablet, where Controls or a second row of buttons makes the picture a little lower.
  for (const [width, height, simple] of [[820, 1106, false], [768, 1024, false], [820, 1150, true], [834, 1194, true]]) {
    const { ctx, pg } = await open({ viewport: { width, height }, hasTouch: true, simple }, '#k8s', 'steady', null, url), way = async () => { await pg.waitForTimeout(900); return pg.evaluate(() => window.lab.ctl.getAzimuthalAngle().toFixed(1)); }, ways = [await way()];
    for (const b of simple ? ['[data-ex="0"]', '[data-heal]'] : ['#ctl', '#ctl']) { await pg.click(b); ways.push(await way()); } if (new Set(ways).size > 1) no(`steady ${width}×${height}`, `the model turns when you press a button: ${ways}`);
    await pg.setViewportSize({ width: height, height: width }); if (await way() === ways[0]) no(`steady ${width}×${height}`, 'the model doesn’t use the room after you turn the tablet'); await ctx.close();
  }
  step('the model keeps facing the same way in a lesson, and in a big system on a tablet');
}

// On a phone on its side, a tapped part ends up next to the sheet, not behind it, and names don't cover each other.
async function side() {
  let count = 0;
  for (const hash of ['#web', '#k8s', '#streaming']) {
    const { ctx, pg } = await open(phone(740, 360), hash, 'side', null, url), all = (await pg.evaluate(inPage.labels)).filter(l => !l.hidden); if (all.length < 5) no('side ' + hash, `only ${all.length} names are left`);
    all.forEach((a, i) => { for (const b of all.slice(i + 1)) if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 2 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 2) no('side ' + hash, `${a.name} covers ${b.name}`); });
    for (const { id } of all) {
      await pg.evaluate(id => { window.lab.cur.N[id].v.el.click(); }, id); await pg.waitForTimeout(650); const [b, left] = [(await pg.evaluate(inPage.bodies)).find(b => b.id === id), await pg.evaluate(() => document.getElementById('panel').getBoundingClientRect().left)]; count++;
      if (!(b.x > 20 && b.x < left - 20 && b.y > 60 && b.y < 330)) no('side ' + hash, `${b.name} is at ${Math.round(b.x)}, ${Math.round(b.y)}, and the sheet starts at ${Math.round(left)}`); await pg.click('#pclose'); await pg.waitForTimeout(500);
    }
    await ctx.close();
  }
  step(`a phone on its side: ${count} parts end up next to the sheet`);
}

// The objects made in Blender are closed: from no side do you look at the inside of a face.
async function solid() {
  const { ctx, pg } = await open({ viewport: { width: 900, height: 700 } }, '#build', 'solid', null, url);
  const holes = await pg.evaluate(() => {
    const { THREE: T, R, MESH, compile } = window.lab, S = 220, rt = new T.WebGLRenderTarget(S, S), sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 60), px = new Uint8Array(S * S * 4), out = []; sc.background = new T.Color('#000');
    const mat = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=gl_FrontFacing?vec4(0.,1.,0.,1.):vec4(1.,0.,0.,1.);}' });
    for (const name in MESH) {
      const md = compile(name, 'compute'), me = new T.Mesh(md.geo, mat), d = Math.max(md.top, md.w) * 3.4; let worst = 0; sc.add(me);
      for (const el of [.06, .3, .65, 1.1]) for (let a = 0; a < 12; a++) {
        const az = a / 6 * Math.PI; cam.position.set(Math.sin(az) * Math.cos(el) * d, md.top / 2 + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d); cam.lookAt(0, md.top / 2, 0); R.setRenderTarget(rt); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, S, S, px);
        let good = 0, bad = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 100) bad++; else if (px[i + 1] > 100) good++; if (good < 500) worst = 1; worst = Math.max(worst, bad / (good + bad));
      }
      sc.remove(me); out.push([name, worst]);
    }
    R.setRenderTarget(null); return out;
  });
  for (const [name, share] of holes) if (share > .006) no('solid', `${name}: ${(share * 100).toFixed(1)}% of what you see is the inside of a face`); if (holes.length < 10) no('solid', `only ${holes.length} objects`);
  await ctx.close(); step(`${holes.length} objects have no holes`);
}

// Names in the big systems on a phone. Tap a part, and every name you see belongs to an object you see. Turn the view, and no name blinks.
async function names() {
  for (const [w, h] of [[390, 844], [360, 640]]) {
    const { ctx, pg } = await open({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }, '#web', 'names', null, url); let taps = 0; const bad = [];
    for (const at of ['#web', '#scale', '#streaming']) {
      await pg.evaluate(h => { location.hash = h; }, at); await pg.waitForTimeout(700);
      for (const id of await pg.evaluate(() => window.lab.cur.nodes.map(n => n.id))) {
        if (await pg.evaluate(() => document.getElementById('panel').classList.contains('open'))) { await pg.click('#pclose'); await pg.waitForTimeout(420); } await pg.evaluate(id => window.lab.pick(id), id); await pg.waitForTimeout(700); await still(pg, 'names'); taps++;
        const l = await pg.evaluate(() => { const { cur, cam, size: [W, H], THREE, sel } = window.lab, c = document.querySelector('#gl canvas').getBoundingClientRect(), hud = document.getElementById('hud').getBoundingClientRect(), end = document.getElementById('panel').getBoundingClientRect().top - c.top, out = [];
          const spots = cur.nodes.map(n => { const p = y => { const v = new THREE.Vector3(n.d.x, y, n.d.z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }, a = p(n.v.top), b = p(0); return { n, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], seen: [a, b].some(([x, y]) => x > 0 && x < W && y > 0 && y < end && !(x < hud.right - c.left && y < hud.bottom - c.top)) }; });
          for (const s of spots) { const b = s.n.v.box; if (s.seen || s.n.v.hid || !b || s.n.id === sel || b[0] < 0 || b[0] + b[2] > W || b[1] < 0 || b[1] + b[3] > end) continue; const far = o => Math.hypot(Math.max(0, Math.abs(o.mid[0] - b[0] - b[2] / 2) - b[2] / 2), Math.abs(o.mid[1] - b[1] - b[3] / 2)), near = spots.filter(o => o.seen).sort((p, q) => far(p) - far(q))[0]; if (near && far(near) < 50) out.push(`${s.n.name} stands by ${near.n.name}`); }
          return out; });
        if (l.length) bad.push(`${at} ${id}: ${l}`);
      }
    }
    // The names on the floor don't cover each other, and no part's name covers them, also when you come closer.
    for (const at of ['k8s', 'scale', 'rides']) { await pg.evaluate(at => { location.hash = '#' + at; }, at); await pg.waitForTimeout(700); const floor = await pg.evaluate(async () => { const out = []; for (let k = 0; k < 3; k++) { if (k) { window.lab.cam.position.multiplyScalar(.72); window.lab.ctl.update(); } await new Promise(r => setTimeout(r, 1000)); const see = l => l.filter(e => { const c = getComputedStyle(e); return c.visibility !== 'hidden' && c.opacity !== '0'; }).map(e => [e.textContent, e.getBoundingClientRect()]), l = see(window.lab.cur.zl.map(z => z.el)), parts = see(window.lab.cur.nodes.map(n => n.v.el)); if (!k && l.length < 2) out.push('only ' + l.length + ' names'); l.forEach(([n, a], i) => [...l.slice(0, i), ...parts].forEach(([m, b]) => { if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2) out.push(`${n} and ${m}`); })); } return out; }); if (floor.length) no(`names ${w}`, `on the floor of ${at}, one covers the other: ${floor}`); }
    if (bad.length > taps * .1) no(`names ${w}`, `after ${bad.length} of ${taps} taps: ${bad.slice(0, 4).join(' | ')}`); await ctx.close();
  }
  for (const [w, h, at] of [[844, 390, '#streaming'], [740, 360, '#k8s'], [390, 844, '#chat']]) {
    const { ctx, pg } = await open({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }, at, 'blink', null, url), cdp = await ctx.newCDPSession(pg); await still(pg, 'names');
    const send = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) }), b = await pg.locator('#gl').boundingBox(), y = b.y + b.height - 14;
    await pg.evaluate(() => { const T = window.turns = {}, f = t => { for (const n of window.lab.cur.nodes) { const a = T[n.name] = T[n.name] || [], on = !n.v.hid; if (!a.length || a[a.length - 1][0] !== on) a.push([on, t]); } if (!window.turned) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await send('touchStart', [60, y]); for (let k = 0; k < 90; k++) { await send('touchMove', [60 + k * w / 430, y]); await pg.waitForTimeout(22); } await send('touchEnd'); await pg.waitForTimeout(300);
    const blinks = await pg.evaluate(() => { window.turned = true; return Object.entries(window.turns).flatMap(([n, a]) => a.slice(2).filter((x, i) => x[1] - a[i + 1][1] < 230).map(() => n)); });
    if (blinks.length) no(`names ${w}`, `${at}: while you turn the view, these come and go within a quarter of a second: ${blinks}`); await ctx.close();
  }
  step('names stay by the objects you see, and don’t blink');
}

// Nothing moves, so the names have to stand still as well. Two of them can each want the place that the other one just left, and swap in every picture.
async function calm() {
  let n = 0; const { ctx, pg } = await open({ viewport: { width: 414, height: 553 }, hasTouch: true, isMobile: true }, '#web', 'calm', null, url);
  for (const at of ['web', 'rides', 'chat', 'k8s']) for (const [w, h] of [[360, 560], [375, 553], [386, 553], [393, 553], [400, 540], [414, 553], [414, 600], [430, 560]]) {
    await pg.setViewportSize({ width: w, height: h }); await pg.evaluate(k => { location.hash = '#' + k; }, at); await pg.waitForTimeout(300); await still(pg, 'calm'); await pg.waitForTimeout(500); n++;
    const l = await pg.evaluate(() => new Promise(done => { const seen = {}; let k = 0; const f = () => { for (const { id, name, v } of window.lab.cur.nodes) { const a = seen[id] ??= [name, 0], at = JSON.stringify(v.hold) + v.hid; if (a[2] && a[2] !== at) a[1]++; a[2] = at; } if (++k < 40) requestAnimationFrame(f); else done(Object.values(seen).filter(a => a[1] > 3).map(a => `${a[0]} (${a[1]} times)`)); }; f(); }));
    if (l.length) no(`calm ${w}×${h}`, `${at}: in 40 pictures these names jump from place to place: ${l.join(', ')}`);
  }
  // On an ordinary phone there's room for all of them, also in the biggest systems.
  for (const [w, h] of [[360, 640], [375, 667], [390, 760], [390, 844]]) for (const at of ['k8s', 'chat', 'rides', 'scale', 'streaming']) {
    await pg.setViewportSize({ width: w, height: h }); await pg.evaluate(k => { location.hash = '#' + k; }, at); await pg.waitForTimeout(300); await still(pg, 'calm'); await pg.waitForTimeout(600);
    const gone = await pg.evaluate(() => window.lab.cur.nodes.filter(n => n.v.hid).map(n => n.name)); if (gone.length) no(`calm ${w}×${h}`, `${at}: no name for ${gone.join(', ')}`);
  }
  await ctx.close(); step(`the names stand still when nothing moves, on ${n} screens`);
}

const only = process.env.ONLY, all = { unstuck, odd, taps, drags, fingers, keys, spoken, late, steady, side, solid, names, calm }, queue = Object.keys(all).filter(k => !only || only.split(',').includes(k));
await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const k = queue.shift(), t = Date.now(); await all[k](); if (process.env.SHOW) step(`(${k}: ${Math.round((Date.now() - t) / 1000)} s)`); } }));
await finish();
