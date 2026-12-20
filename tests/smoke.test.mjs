// Smoke test for Explore: loads every system, runs every experiment,
// opens every inside view, checks phone + dark layouts, and fails on any page error.
// Three.js CDN requests are served from node_modules so it runs offline.
// Usage: npm test   (runs this, lessons.test.mjs and languages.test.mjs; set CHROME_PATH to use an installed Chrome)
import { join } from 'node:path';
import { open, hudOk, labelsOk, errors, step, finish, out } from './helpers.mjs';

const SYSTEMS = ['web', 'server', 'scale', 'streaming', 'chat', 'rides', 'k8s'];
// [system, label text of a block with an inside view]
const INSIDE = [['web', 'Load balancer'], ['web', 'Cache (Redis)'], ['web', 'Primary DB'], ['web', 'App servers'], ['web', 'CDN edge'], ['scale', 'Message queue'], ['k8s', 'Payments']];

// 1. Every system and every experiment (desktop)
{
  const { ctx, pg } = await open({ viewport: { width: 1280, height: 800 } }, '#web', 'desktop');
  for (const id of SYSTEMS) {
    await pg.selectOption('#sc', id);
    await pg.waitForTimeout(1500);
    await pg.screenshot({ path: join(out, `system-${id}.png`) });
    await labelsOk(pg, `desktop ${id}`);
    const nums = (await pg.locator('.nl:not(.warm, .hot, .down) i').allInnerTexts()).filter(Boolean); // numbers only where something is going on
    if (nums.length) errors.push(`[desktop ${id}] calm parts show numbers: ${nums.join(', ')}`);
    const n = await pg.locator('[data-ex]').count();
    for (let i = 0; i < n; i++) {
      if (await pg.locator('[data-act="ov"]').count()) await pg.click('[data-act="ov"]');
      await pg.click(`[data-ex="${i}"]`);
      await pg.waitForTimeout(2500);
      await hudOk(pg, `${id} exp ${i}`);
      await labelsOk(pg, `${id} exp ${i}`);
    }
    step(`${id}: loaded, ${n} experiments ran`);
  }
  // 2. Inside views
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
  // 3. Global controls together + double-click zoom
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

// 4. Phone layout and dark theme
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
  await ctx.close();
  step('dark theme: ok');
}

await finish();
