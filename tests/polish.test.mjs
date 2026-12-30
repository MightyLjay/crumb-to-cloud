// Every lesson part, Build and a system, on four sizes, on a phone on its side and with the page zoomed in: room for a finger, readable text, nothing covered or cut off.
// Then the keyboard, reduced motion, typing on a small screen, the end of each lesson, and no connection. Where taps land and what the keyboard does is in reach.test.mjs.
import { open, inside, browser, page, errors, step, finish } from './helpers.mjs';

const SIZES = [[360, 640], [390, 760], [768, 1024], [1440, 900], [740, 360], [640, 360], [683, 384]], found = new Map(), tell = (key, where, what) => { if (!found.has(key)) found.set(key, `[${where}] ${what}`); };

// Runs in the page: controls that are too small, text that is too faint, and things that stick out at the side.
const look = () => {
  const out = [], name = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + (typeof e.className === 'string' && e.className || e.parentElement.id || e.parentElement.className)) + ` “${(e.getAttribute('aria-label') || e.innerText || '').slice(0, 24).replace(/\n/g, ' ')}”`;
  for (const a of document.getAnimations()) if (a instanceof window.CSSTransition) a.finish(); // judge colours when they have arrived, not on their way
  const seen = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight; };
  // A finger needs 44 px. A control may look smaller, as long as a tap next to it still lands on it. So this tries where taps land, from the middle outwards.
  const panel = document.getElementById('panel'), top = panel.scrollTop;
  const reach = e => {
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, on = (a, b) => { const h = document.elementFromPoint(a, b); return !!h && (h === e || e.contains(h)); };
    if (!on(x, y)) { const h = document.elementFromPoint(x, y); return h && panel.contains(h) && !panel.contains(e) ? null : h; } const go = (dx, dy) => { let n = 0; while (n < 40 && on(x + dx * (n + 1), y + dy * (n + 1))) n++; return n; };
    return [go(-1, 0) + go(1, 0) + 1, go(0, -1) + go(0, 1) + 1];
  };
  const dialog = document.querySelector('dialog[open]'); // with the menu open, nothing else can be pressed
  for (const e of (dialog || document).querySelectorAll('button, a[href], input, select, summary')) if (getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length && !e.disabled) {
    if (e.classList.contains('nl')) continue; // the labels have their own test: reach.test.mjs
    e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const s = reach(e); // null: under the open sheet, which is fine
    if (s && !Array.isArray(s)) out.push(['covered ' + name(e).replace(/“.*/, ''), `${name(e)} lies under ${name(s)}`]);
    else if (s && (s[0] < 43 || s[1] < 43)) out.push(['small ' + name(e).replace(/“.*/, ''), `a finger on ${name(e)} has ${Math.round(s[0])} by ${Math.round(s[1])} px`]);
  }
  panel.scrollTop = top;
  // Text must fit in its button, and a name next to a control must have room for itself.
  for (const e of document.querySelectorAll('button:not(.nl), .btn')) if (e.getClientRects().length && e.innerText && e.scrollWidth > e.clientWidth + 1) out.push(['sticks out ' + e.innerText, `“${e.innerText.replace(/\n/g, ' ')}” doesn’t fit in its button`]);
  for (const e of panel.querySelectorAll('.knob > span')) { const a = e.getBoundingClientRect(), b = e.nextElementSibling.getBoundingClientRect(); if (e.scrollWidth > e.clientWidth + 1 || a.right > b.left + 1 || a.width < 1) out.push(['cut ' + e.innerText, `“${e.innerText}” is under its buttons`]); }
  const hud = document.getElementById('hud'), box = hud.getBoundingClientRect(); if (seen(hud)) for (const e of hud.querySelectorAll('span, b, button')) if (seen(e)) { const r = e.getBoundingClientRect(); if (r.right > box.right + 1 || r.bottom > box.bottom + 1) out.push(['sticks out of the numbers ' + e.innerText, `“${e.innerText}” sticks out of the box with the numbers`]); }
  if (document.documentElement.scrollWidth > innerWidth) out.push(['wide', 'the page scrolls sideways']);
  const rgb = c => { const m = c.match(/[\d.]+/g).map(Number); return /^color\(/.test(c) ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1]; };
  const light = c => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); }, over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), base = rgb(getComputedStyle(document.documentElement).backgroundColor);
  while (texts.nextNode()) {
    const e = texts.currentNode.parentElement; if (!texts.currentNode.textContent.trim() || e.closest('script, style, svg, option, [aria-disabled=true], :disabled') || !seen(e)) continue;
    const c = getComputedStyle(e), layers = []; let fade = 1, solid = false;
    for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x), b = rgb(s.backgroundColor); if (!solid) fade *= +s.opacity; if (!solid && b[3] > 0) { layers.push(b); solid = b[3] >= 1; } }
    if (e.closest('.nl')?.style.pointerEvents === 'none') continue; // a name without room is hidden until a tap, and can be caught while it fades
    let bg = base[3] ? base : [244, 244, 240, 1]; for (const b of layers.reverse()) bg = over(b, bg);
    const t = rgb(c.color), f = over([t[0], t[1], t[2], t[3] * fade], bg), a = light(f), b = light(bg), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), px = parseFloat(c.fontSize), big = px >= 24 || px >= 18.66 && +c.fontWeight >= 700;
    if (k < (big ? 3 : 4.5)) out.push(['faint ' + name(e).replace(/“.*/, ''), `“${texts.currentNode.textContent.trim().slice(0, 30)}” has a contrast of ${k.toFixed(2)}`]);
    if (px < 13) out.push(['tiny ' + name(e).replace(/“.*/, ''), `“${texts.currentNode.textContent.trim().slice(0, 30)}” is ${px} px`]);
  }
  return out;
};
const unfold = pg => pg.evaluate(() => document.querySelectorAll('#pbody details').forEach(d => { d.open = true; }));

async function screens([w, h], dark) {
  const tag = `${w}${dark ? ' dark' : ''}`, { ctx, pg } = await open({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 760, colorScheme: dark ? 'dark' : 'light' }, '#lesson-1', tag);
  const check = async where => { await pg.waitForTimeout(330); await unfold(pg); for (const [k, m] of await pg.evaluate(look)) tell(k, `${tag}, ${where}`, m); };
  for (let l = 0; l < 12; l++) {
    await pg.selectOption('#ls', String(l)); const parts = l === 8 ? 4 : 5;
    for (let p = 0; p < parts; p++) { await pg.click(`[data-st="${p}"]`); await check(`lesson ${l + 1} part ${p + 1}`); if (p === 1 && parts > 4) { await pg.click('[data-nv="1"]'); await check(`lesson ${l + 1} code`); } }
  }
  // The whole story of the shortest lesson, and of the one with choices
  for (const l of [4, 8]) { await pg.selectOption('#ls', String(l)); for (let i = 0; !await pg.locator('.ln.key').count(); i++) { const b = pg.locator('[data-ac],[data-pk]:enabled,[data-nv="1"]').first(); await b.click(); await check(`story of lesson ${l + 1}, click ${i + 1}`); } }
  await pg.click('#menu'); await pg.waitForTimeout(500); await check('menu'); await pg.click('#nx');
  await pg.click('[data-m="build"]'); await check('build'); await pg.locator('.nl').nth(1).click(); await check('part'); await pg.click('[data-b="break"]'); await pg.waitForTimeout(600); await check('broken part');
  await pg.selectOption('#bs', '2'); await check('challenge'); await pg.click('[data-b="test"]'); await pg.waitForFunction(() => document.querySelector('[data-b="test"]')?.textContent === 'Test it', null, { timeout: 25000 }); await check('failed test');
  await pg.click('#more'); await check('simple build'); await pg.click('[data-b="tray"]'); await check('simple tray'); await pg.click('[data-b="tray"]'); await pg.locator('.nl').nth(1).click(); await check('simple part');
  await pg.click('[data-m="explore"]'); await check('simple explore'); await pg.click('[data-ex="0"]'); await check('simple experiment'); await pg.click('#more');
  await check('explore'); await pg.click('#ctl'); await check('controls'); await pg.click('#h-w'); await check('waits'); if (w < 900) await pg.click('#pclose'); else await pg.click('[data-w=close]');
  await pg.waitForTimeout(400); await pg.locator('.nl').nth(await pg.evaluate(() => [...document.querySelectorAll('.nl')].findIndex((e, i) => i > 1 && e.style.pointerEvents !== 'none'))).click(); await check('component'); // on a low screen, some names hide until there's room await pg.locator('#pbody button', { hasText: 'Look inside' }).click(); await pg.waitForTimeout(900); await check('inside');
  await ctx.close(); step(`${tag}: controls, text and width`);
}

// Tab through a screen. Whatever has the focus must show it, and must be on the screen.
async function keyboard() {
  const { ctx, pg } = await open({ viewport: { width: 1280, height: 800 } }, '#lesson-2', 'keyboard'); let count = 0;
  const walk = async (where, least, from = '#menu') => {
    await pg.evaluate(from => { document.querySelector(from).focus(); }, from); const all = new Set();
    for (let i = 0; i < 70; i++) {
      await pg.keyboard.press('Tab');
      const r = await pg.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const c = getComputedStyle(e), b = e.getBoundingClientRect(); e.dataset.tabbed = e.dataset.tabbed || Math.random(); return { id: e.dataset.tabbed, what: e.id || e.innerText || e.dataset.f || e.className || e.tagName, shown: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2, there: b.bottom > 0 && b.top < innerHeight && b.width > 0, named: !!(e.getAttribute('aria-label') || document.getElementById(e.getAttribute('aria-labelledby'))?.innerText || e.innerText || e.labels?.length || e.placeholder) }; });
      if (!r || all.has(r.id)) break; all.add(r.id);
      if (!r.shown) errors.push(`[keyboard, ${where}] no outline on “${r.what.slice(0, 30)}”`); if (!r.there) errors.push(`[keyboard, ${where}] the focus is off screen on “${r.what.slice(0, 30)}”`); if (!r.named) errors.push(`[keyboard, ${where}] a control has no name: ${r.what}`);
    }
    count += all.size; if (all.size < least) errors.push(`[keyboard, ${where}] only ${all.size} controls can be reached`);
  };
  for (const [p, least] of [[0, 5], [1, 9], [2, 11], [3, 9], [4, 9]]) { await pg.click(`[data-st="${p}"]`); await pg.waitForTimeout(300); await walk('part ' + (p + 1), least); }
  await pg.click('[data-m="build"]'); await pg.waitForTimeout(500); await walk('build', 17); await pg.click('[data-m="explore"]'); await pg.waitForTimeout(700); await walk('explore', 17); await pg.click('#more'); await walk('simple explore', 9); await pg.click('#menu'); await walk('menu', 26, '#nx'); await pg.click('#nx');
  await ctx.close(); step(`keyboard: ${count} stops, each with an outline and a name`);
}

// On a phone, with Details open: the whole name of where you are is on the menu button, in one row with the way to the simple view. A way back or a language needs one more row, never two.
async function heads(w) {
  const { ctx, pg } = await open({ viewport: { width: w, height: 700 }, hasTouch: true, isMobile: true }, '#web', 'header'), parts = ['', '-code', '-change', '-write', '-recap']; let n = 0;
  for (const h of [...Array.from({ length: 12 }, (_, i) => `lesson-${i + 1}${parts[i === 8 ? 2 : i % 4 + 1]}`), 'build', 'build-5', 'web', 'tail', 'server', 'scale', 'streaming', 'chat', 'rides', 'k8s', 'web/cache', 'k8s/ord']) {
    await pg.evaluate(h => { location.hash = '#' + h; }, h); await pg.waitForTimeout(350); n++;
    const [high, cut, name, more, same] = await pg.evaluate(() => { const e = document.getElementById('here'), m = document.getElementById('more'), a = document.getElementById('menu').getBoundingClientRect(), b = m.getBoundingClientRect(); return [document.getElementById('top').offsetHeight, e.scrollWidth - e.clientWidth, e.innerText, m.textContent, Math.abs(a.top - b.top) < 3]; });
    if (cut > 0) errors.push(`[header ${w}] ${h}: “${name}” is cut off by ${cut} px`); if (!same || high > 115) errors.push(`[header ${w}] ${h}: ${high} px high, ${same ? 'too many rows' : 'the two buttons aren’t in one row'}`); if (more !== 'Simple view') errors.push(`[header ${w}] ${h}: a screen reader hears “${more}”`);
  }
  // With room for both words, they stand as one text: no gap between them, and no second line.
  await pg.setViewportSize({ width: 1000, height: 700 }); await pg.waitForTimeout(400); const [text, gap] = await pg.evaluate(() => { const m = document.getElementById('more'), r = document.createRange(), t = m.querySelector('.wd').firstChild; r.setStart(t, 1); r.setEnd(t, 2); const v = r.getBoundingClientRect(); r.selectNodeContents(t.parentElement.previousSibling); return [m.innerText, v.left - r.getBoundingClientRect().right]; });
  if (text !== 'Simple view' || gap > 8) errors.push(`[header 1000] the button reads “${text}”, with ${Math.round(gap)} px between the words`);
  await ctx.close(); step(`${w}: the header in ${n} places`);
}

// With reduced motion, the model starts paused, nothing slides or spins, and everything still works.
async function calm() {
  const { ctx, pg } = await open({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }, '#build-1', 'reduced motion');
  const moving = () => pg.evaluate(() => document.getAnimations().filter(a => a.effect.getComputedTiming().duration > 50).length);
  if (await pg.getAttribute('#play', 'aria-label') !== 'Play') errors.push('[reduced motion] the model doesn’t start paused');
  await pg.click('[data-add="app"]'); await pg.click('[data-join="u"]'); await pg.click('[data-b="home"]'); await pg.click('[data-add="db"]'); await pg.click('[data-join="p1"]'); await pg.click('[data-b="home"]'); await pg.click('[data-b="test"]'); await pg.waitForTimeout(150);
  if (await moving()) errors.push('[reduced motion] something moves during a test');
  await pg.waitForSelector('.task.ok', { timeout: 20000 }).catch(() => errors.push('[reduced motion] a test doesn’t run'));
  await pg.click('[data-m="learn"]'); await pg.click('[data-st="1"]'); await pg.click('[data-nv="1"]'); await pg.waitForTimeout(120); if (await moving()) errors.push('[reduced motion] something moves in the code part');
  // In Explore, what you change by hand starts the model too, or nothing would happen. A model that you paused yourself stays paused.
  for (const [what, change] of [['Break it', async () => { await pg.locator('.nl', { hasText: 'Load balancer' }).first().click(); await pg.waitForTimeout(400); await pg.click('[data-act="fail"]'); }], ['the spike', async () => { await pg.click('#ctl'); await pg.click('#spike'); }], ['the traffic', () => pg.evaluate(() => { const t = document.getElementById('traffic'); t.value = 1000; t.dispatchEvent(new Event('input')); })]]) {
    await pg.goto('about:blank'); await pg.goto(page + '#web'); await pg.waitForTimeout(1200); if (await pg.getAttribute('#play', 'aria-label') !== 'Play') errors.push('[reduced motion] Explore doesn’t start paused'); await change(); await pg.waitForTimeout(6000);
    const ok = parseInt(await pg.textContent('#h-ok').catch(() => '100')); if (await pg.getAttribute('#play', 'aria-label') !== 'Pause' || !(ok < 97)) errors.push(`[reduced motion] ${what} changes nothing: ${ok}% answered`);
  }
  for (const id of ['#daily', '#auto', '#evs .chip']) { await pg.goto('about:blank'); await pg.goto(page + '#web'); await pg.waitForTimeout(900); await pg.click('#ctl'); await pg.locator(id).first().click(); await pg.waitForTimeout(200); if (await pg.getAttribute('#play', 'aria-label') !== 'Pause') errors.push(`[reduced motion] ${id} doesn’t start the model`); }
  await pg.click('#play'); await pg.waitForTimeout(400); await pg.locator('.nl', { hasText: 'Load balancer' }).first().click(); await pg.waitForTimeout(400); await pg.click('[data-act="fail"]'); await pg.waitForTimeout(300); if (await pg.getAttribute('#play', 'aria-label') !== 'Play') errors.push('[reduced motion] a model you paused starts by itself');
  await ctx.close(); step('reduced motion: paused at the start, nothing slides, tests still run, and a change starts the model');
}

// Whatever you do, the page itself stays where it is: only the panel scrolls. With reduced motion there are no slides to hide a jump.
async function stays() {
  let n = 0;
  for (const [w, h] of [[844, 390], [683, 384], [390, 844], [1280, 800]]) {
    const { ctx, pg } = await open({ viewport: { width: w, height: h }, reducedMotion: 'reduce', hasTouch: w < 900, isMobile: w < 900 }, '#web', 'stays'), moved = where => pg.evaluate(() => ['html', 'body', '#app', '#stage', '#gl'].filter(s => { const e = document.querySelector(s); return e && (e.scrollLeft || e.scrollTop); }).join()).then(m => { n++; if (m) errors.push(`[stays ${w}×${h}] ${where}: ${m} has scrolled`); });
    for (const id of ['web', 'tail', 'chat']) {
      await pg.selectOption('#sc', id); await pg.waitForTimeout(400); const all = await pg.locator('[data-ex]').count();
      for (let i = 0; i < all; i++) { if (w < 900 && !await pg.evaluate(() => document.getElementById('panel').classList.contains('open'))) await pg.click('#guide'); await pg.waitForTimeout(400); if (await pg.locator('[data-act="ov"]').count()) { await pg.click('[data-act="ov"]'); await pg.waitForTimeout(400); } await pg.locator('[data-ex]').nth(i).click(); await pg.waitForTimeout(350); await moved(`${id}, experiment ${i + 1}`); }
    }
    await pg.click('[data-m="build"]'); await pg.waitForTimeout(400); await pg.locator('[data-add]').last().click(); await pg.waitForTimeout(300); await moved('Build'); await pg.click('[data-m="learn"]'); await pg.waitForTimeout(400);
    for (const p of [1, 2, 3, 4]) { await pg.click(`[data-st="${p}"]`); await pg.waitForTimeout(250); await moved(`Learn, part ${p + 1}`); } await ctx.close();
  }
  step(`the page stays in place: ${n} times`);
}

// The missing line on a small phone, with the browser's bars taking their share: the box to type in and Run it are on the screen in every lesson, and nothing covers them.
async function typing(w, h) {
  const { ctx, pg } = await open({ viewport: { width: w, height: h }, hasTouch: w < 900, isMobile: w < 900 }, '#lesson-1', 'typing');
  for (let l = 0; l < 12; l++) {
    await pg.selectOption('#ls', String(l)); await pg.click('[data-p="write"]'); await pg.waitForTimeout(250);
    const hidden = await pg.evaluate(() => ['wl', 'wr'].filter(id => { const e = document.getElementById(id), r = e.getBoundingClientRect(); return [r.top + 3, r.bottom - 3].some(y => document.elementFromPoint(r.left + 40, y) !== e); }));
    if (hidden.length) errors.push(`[typing ${w}×${h}] lesson ${l + 1}: ${hidden} isn’t in full view`);
  }
  await ctx.close(); step(`${w}×${h}: the missing line and Run it are in view in every lesson`);
}

// A lesson ends with a shop that works, also when you skipped the exercise.
async function endings() {
  const { ctx, pg } = await open({ viewport: { width: 1280, height: 800 } }, '#lesson-1', 'endings');
  for (let l = 0; l < 12; l++) { await pg.selectOption('#ls', String(l)); await pg.click('[data-p="write"]'); await pg.click('[data-p="recap"]'); await pg.waitForTimeout(1300); const red = await pg.evaluate(() => [...document.querySelectorAll('.nl.hot, .nl.down')].map(e => e.innerText.replace(/\n/g, ' '))); if (red.length) errors.push(`[endings] lesson ${l + 1} ends with a problem: ${red}`); }
  await ctx.close(); step('every recap shows a shop that works');
}

// Without the 3D engine (no connection), the page says so, and shows no button that does nothing.
async function offline() {
  // The browser may drop the memory of the 3D picture, as phones do when you switch apps. Afterwards everything looks as before.
  { const { ctx, pg } = await open({ viewport: { width: 1000, height: 700 } }, '#lesson-3-change', 'memory'); await pg.click('#play'); await pg.mouse.move(700, 600); await pg.waitForTimeout(500); const floor = async () => { const b = (await pg.screenshot({ clip: { x: 200, y: 430, width: 200, height: 60 } })).toString('base64'); return pg.evaluate(async b => { const i = await window.createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), c = new window.OffscreenCanvas(200, 60).getContext('2d'); c.drawImage(i, 0, 0); return [...c.getImageData(100, 30, 1, 1).data]; }, b); };
    const was = await floor(); await pg.evaluate(() => { const c = document.querySelector('#gl canvas'), x = (c.getContext('webgl2') || c.getContext('webgl')).getExtension('WEBGL_lose_context'); x.loseContext(); setTimeout(() => x.restoreContext(), 300); }); await pg.waitForTimeout(1500); const now = await floor(); if (was.some((v, i) => Math.abs(v - now[i]) > 6)) errors.push(`[memory] the floor was ${was}, and ${now} after the picture came back`); await ctx.close(); step('the picture comes back after the browser dropped its memory'); }
  const ctx = await browser.newContext({ viewport: { width: 390, height: 760 } }), pg = await ctx.newPage(); await pg.route(/^http/, r => r.abort()); await pg.goto(page);
  if (!/couldn’t load/.test(await pg.innerText('#msg'))) errors.push('[offline] no message'); const dead = await pg.evaluate(() => [...document.querySelectorAll('#hud button, #dock button, #dock input, #top select, #top button, #meter')].filter(e => getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length).map(e => e.id)); if (dead.length) errors.push('[offline] controls that do nothing: ' + dead);
  await ctx.close(); step('offline: a message instead of dead controls');
}

// A high-contrast theme takes away every background and shadow. What is on, chosen or a button must still show.
async function contrast(scheme) {
  const { ctx, pg } = await open({ viewport: { width: 1200, height: 760 }, forcedColors: 'active', colorScheme: scheme }, '#lesson-9-change', 'contrast');
  // The average colour of an element on the screen, as red, green and blue.
  const look = async e => { const b = (await e.screenshot()).toString('base64'); return pg.evaluate(async b => { const i = await window.createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), c = new window.OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, i.width, i.height).data, s = [0, 0, 0]; d.forEach((v, k) => { if (k % 4 < 3) s[k % 4] += v * 4 / d.length; }); return s; }, b); };
  const differ = async (what, a, b, least = 25) => { const [x, y] = [Array.isArray(a) ? a : await look(a), Array.isArray(b) ? b : await look(b)], d = Math.hypot(...x.map((v, i) => v - y[i])); if (d < least) errors.push(`[contrast ${scheme}] ${what} look the same (${Math.round(d)})`); };
  const edges = async where => { for (const x of await pg.evaluate(() => [...document.querySelectorAll('button')].filter(e => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 1 && b.height > 1 && s.visibility !== 'hidden' && !e.matches('.stg *, .lb *, .exi, .sw, #hx, .nl, .cl') && (s.outlineStyle === 'none' || !parseFloat(s.outlineWidth)) && (s.borderTopStyle === 'none' || !parseFloat(s.borderTopWidth)); }).map(e => e.innerText || e.id))) errors.push(`[contrast ${scheme}] ${where}: “${x}” doesn’t look like a button`); };
  await edges('lesson 9'); const sw = pg.locator('.sw').first(), off = await look(sw); await differ('a switch and the panel', off, await look(pg.locator('.knob b, .knob').first()), 3); await sw.click(); await pg.mouse.move(5, 300); await pg.waitForTimeout(500); await differ('a switch that is on and one that is off', sw, off);
  await pg.click('#menu'); await pg.waitForTimeout(400); await edges('menu'); const tile = async sel => { const b = await pg.locator(sel).boundingBox(); return look({ screenshot: () => pg.screenshot({ clip: { x: b.x, y: b.y, width: b.width, height: 6 } }) }); }; await differ('the lesson you’re in and another one', await tile('#nav [data-ls="8"]'), await tile('#nav [data-ls="7"]')); await pg.click('#nx'); await differ('the open part and another one', pg.locator('#pbody .stg [aria-current]'), pg.locator('#pbody .stg button').last(), 8); await differ('the traffic bar before and after the button', await look(pg.locator('#traffic')), await look(pg.locator('#tv')), 5);
  await pg.evaluate(() => { location.hash = '#lesson-2'; }); await pg.waitForTimeout(3000); await edges('story'); await differ('a step you did and one to come', pg.locator('.seg i').first(), pg.locator('.seg i').last()); await differ('a happy face and a sad one', pg.locator('#faces svg').first(), pg.locator('#faces svg').last());
  await pg.evaluate(() => { location.hash = '#lesson-3-code'; }); await pg.waitForTimeout(700); await differ('the line of this step and another one', pg.locator('.cl.on').first(), pg.locator('.cl:not(.on)').first()); await edges('lesson 3');
  await pg.evaluate(() => { location.hash = '#web'; }); await pg.waitForTimeout(700); await pg.click('#ctl'); const auto = pg.locator('.chip', { hasText: 'Autoscaling' }); await auto.click(); await pg.mouse.move(300, 300); await pg.waitForTimeout(400); await differ('Autoscaling on and Daily cycle off', auto, pg.locator('.chip', { hasText: 'Daily' })); await edges('Explore');
  await pg.evaluate(() => { location.hash = '#build-3'; }); await pg.waitForTimeout(700); await edges('Build'); await ctx.close(); step(`high contrast, ${scheme}: switches, buttons and choices show`);
  // The number on the part you selected, also when that part is in trouble.
  const at = await open({ viewport: { width: 1200, height: 760 }, forcedColors: 'active', colorScheme: scheme }, '#lesson-2-change', 'contrast', null, inside('contrast' + scheme));
  const number = id => at.pg.evaluate(id => { window.lab.pick(id); const e = window.lab.cur.N[id].v.el, i = e.querySelector('i'), lum = s => { const v = s.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }; return new Promise(r => setTimeout(() => { const [x, y] = [getComputedStyle(e).backgroundColor, getComputedStyle(i).color].map(lum).sort((p, q) => q - p); r([e.className, i.textContent, (x + .05) / (y + .05)]); }, 700)); }, id);
  await at.pg.click('[data-do]'); await at.pg.waitForTimeout(1500); const seen = [await number('b'), await number('a')]; await at.pg.evaluate(() => { const t = document.getElementById('traffic'); t.value = 820; t.dispatchEvent(new Event('input')); }); await at.pg.waitForTimeout(900); seen.push(await number('a'));
  for (const [cls, text, c] of seen) if (c < 4.5 || !text) errors.push(`[contrast ${scheme}] “${text}” on ${cls}: ${c.toFixed(1)} : 1`); if (!seen.some(s => /down/.test(s[0])) || !seen.some(s => /hot/.test(s[0]))) errors.push(`[contrast ${scheme}] no part in trouble to look at`); await at.ctx.close();
}

const only = process.env.ONLY, go = (name, f) => only && !only.split(',').includes(name) ? null : f();
await Promise.all([go('heads', () => Promise.all([360, 393, 430].map(heads))), go('small', async () => { await screens(SIZES[0]); await screens(SIZES[4]); await typing(360, 640); await typing(390, 664); }), go('wide', async () => { await screens(SIZES[2], true); await screens(SIZES[5], true); await keyboard(); await calm(); await offline(); await typing(740, 360); await typing(1280, 600); }), go('desk', async () => { await screens(SIZES[3]); await screens(SIZES[6]); await stays(); }), go('dark', async () => { await contrast('light'); await contrast('dark'); await screens(SIZES[3], true); await screens(SIZES[1], true); await endings(); })]);
errors.push(...found.values());
await finish();
