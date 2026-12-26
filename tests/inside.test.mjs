// Explore, the rest: every inside view, the global controls, the phone layout and the dark theme.
import { join } from 'node:path';
import { open, hudOk, labelsOk, errors, step, finish, out, browser, page, inside } from './helpers.mjs';

const SYSTEMS = ['web', 'server', 'scale', 'streaming', 'chat', 'rides', 'k8s'];
// [system, label text of a block with an inside view]
const INSIDE = [['web', 'Load balancer'], ['web', 'Cache (Redis)'], ['web', 'Primary DB'], ['web', 'App servers'], ['web', 'CDN edge'], ['scale', 'Message queue'], ['k8s', 'Payments']];

{
  const { ctx, pg } = await open({ viewport: { width: 1280, height: 800 } }, '#web', 'desktop');
  // 1. Inside views
  for (const [sys, label] of INSIDE) {
    await pg.selectOption('#sc', sys);
    await pg.waitForTimeout(800);
    await pg.click(`.nl:has-text("${label}")`);
    await pg.click('[data-act="inside"]');
    await pg.waitForTimeout(1500);
    await labelsOk(pg, `inside ${label}`);
    const hot = await pg.locator('.nl.hot').allInnerTexts();
    if (hot.length) errors.push(`[inside ${label}] overloaded before any experiment: ${hot.join(', ').replace(/\n/g, ' ')}`);
    const n = await pg.locator('[data-ex]').count();
    for (let i = 0; i < n; i++) { if (await pg.locator('[data-act="ov"]').count()) await pg.click('[data-act="ov"]'); await pg.click(`[data-ex="${i}"]`); await pg.waitForTimeout(1500); await hudOk(pg, `inside ${label} exp ${i}`); }
    await pg.screenshot({ path: join(out, `inside-${label.replace(/\W+/g, '-').toLowerCase()}.png`) });
    if (label === 'Message queue') { // its last experiment kills a consumer
      const t = await pg.innerText('.nl:has-text("Partition 0")');
      if (!t.includes('stalled')) errors.push(`dead consumer: expected "stalled", got "${t.replace(/\n/g, ' ')}"`);
    }
    await pg.click('#crumbs button');
    await pg.waitForTimeout(1000);
    step(`inside ${label}: ${n} experiments ran`);
  }
  // 2. Global controls together + double-click zoom
  await pg.selectOption('#sc', 'web');
  await pg.waitForTimeout(800);
  if (await pg.locator('#spike').isVisible()) errors.push('the extra controls are not folded away');
  await pg.click('#ctl'); await pg.click('#hx');
  for (const b of ['#auto', '#spike', '#spd', '#daily']) await pg.click(b);
  await pg.waitForTimeout(6000);
  const hud = await hudOk(pg, 'controls');
  if (!hud.includes('Busiest') && !hud.includes('Failed')) errors.push('the stats box does not open');
  step('controls: ' + hud);
  await pg.dblclick('.nl:has-text("Cache (Redis)")');
  await pg.waitForTimeout(1500);
  if (!(await pg.innerText('#crumbs')).includes('Inside')) errors.push('double-click did not zoom in');
  await ctx.close();
}

// 3. Phone layout and dark theme
{
  const { ctx, pg } = await open({ viewport: { width: 390, height: 760 }, hasTouch: true }, '#web', 'phone');
  await pg.screenshot({ path: join(out, 'phone.png') });
  await pg.click('#ctl'); await pg.waitForTimeout(700); await labelsOk(pg, 'phone controls');
  await pg.screenshot({ path: join(out, 'phone-controls.png') }); await pg.click('#ctl');
  await pg.click('#guide'); await pg.waitForTimeout(500);
  await pg.screenshot({ path: join(out, 'phone-guide.png') });
  const sw = await pg.evaluate(() => document.documentElement.scrollWidth);
  if (sw > 390) errors.push(`phone: page is ${sw}px wide (sideways scroll)`);
  await pg.click('#pclose');
  await pg.click('.nl:has-text("Primary DB")'); await pg.waitForTimeout(1200); // the part you tap stays in view above the sheet
  const seen = await pg.evaluate(() => document.querySelector('.nl.sel').getBoundingClientRect().bottom < document.getElementById('panel').getBoundingClientRect().top);
  if (!seen) errors.push('phone: the sheet covers the selected part');
  await pg.screenshot({ path: join(out, 'phone-selected.png') });
  await pg.click('#pclose'); await pg.waitForTimeout(800); await labelsOk(pg, 'phone after the sheet closes');
  for (const id of SYSTEMS) {
    await pg.selectOption('#sc', id);
    await pg.waitForTimeout(1500);
    await labelsOk(pg, `phone ${id}`);
    await pg.screenshot({ path: join(out, `phone-${id}.png`) });
  }
  await ctx.close();
  step('phone: ok');
}
{
  const { ctx, pg } = await open({ viewport: { width: 1280, height: 800 }, colorScheme: 'dark' }, '#k8s', 'dark');
  await pg.screenshot({ path: join(out, 'dark-k8s.png') });
  const look = () => pg.evaluate(() => [document.documentElement.dataset.theme, getComputedStyle(document.body).backgroundColor, document.getElementById('sky').getAttribute('aria-pressed'), document.querySelector('meta[name=theme-color]').content].join(' '));
  const dark = await look(); await pg.click('#sky'); const bright = await look(); await pg.reload(); await pg.waitForSelector('.nl'); if (await look() !== bright || !/^light .* false #fff/.test(bright) || !/^dark .* true #/.test(dark)) errors.push(`[dark] the button doesn’t switch, or forgets it: ${dark} | ${bright} | ${await look()}`);
  await ctx.close();
  // A computer set to dark mode gets the bright version too, until somebody asks for dark. Nonsense in the storage changes nothing.
  { const c = await browser.newContext({ colorScheme: 'dark' }), p = await c.newPage(); await p.route(/^https?:/, r => r.abort()); for (const kept of [null, 'purple', 'light', 'dark']) { await p.goto(page); await p.evaluate(k => k === null ? localStorage.clear() : localStorage.setItem('sal-theme', k), kept); await p.reload(); const got = await p.evaluate(() => document.documentElement.dataset.theme); if (got !== (kept === 'dark' ? 'dark' : 'light')) errors.push(`[dark] with “${kept}” stored the page is ${got}`); } await c.close(); }
  step('bright for everyone, dark with the button: ok');
}
// 4. A part hops when a letter arrives, by a few percent, and stands still again afterwards. Nothing hops for people who asked for less motion.
{
  const url = inside('hop');
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const { ctx, pg } = await open({ viewport: { width: 1100, height: 760 }, reducedMotion }, '#lesson-1-change', 'hop', null, url);
    const watch = () => pg.evaluate(() => new Promise(r => { const n = window.lab.cur.nodes, low = n.map(() => 1), high = n.map(() => 1), end = performance.now() + 3500; (function f() { n.forEach((x, i) => { const y = x.v.body.g.scale.y; low[i] = Math.min(low[i], y); high[i] = Math.max(high[i], y); }); if (performance.now() < end) requestAnimationFrame(f); else r({ low, high, now: n.map(x => x.v.body.g.scale.y) }); })(); }));
    if (reducedMotion === 'reduce') await pg.click('#play'); // it starts paused there
    const a = await watch(), calm = reducedMotion === 'reduce';
    if (calm ? a.high.concat(a.low).some(y => y !== 1) : a.high.some(y => y < 1.02 || y > 1.12) || a.low.some(y => y < .88)) errors.push(`[hop, ${reducedMotion}] heights ${JSON.stringify(a)}`);
    if (!calm) { await pg.click('#play'); await pg.waitForTimeout(700); const b = await watch(); if (b.now.some(y => y !== 1) || b.high.some(y => y !== 1)) errors.push(`[hop] still moving while paused: ${JSON.stringify(b)}`); }
    await ctx.close();
  }
  step('parts hop when a letter arrives: ok');
}

await finish();
