// Every part of every lesson fits: phones, a phone on its side, and the dark theme.
import { join } from 'node:path';
import { open, labelsOk, errors, step, finish, out } from './helpers.mjs';

const VIEWS = [['phone', { viewport: { width: 390, height: 760 }, hasTouch: true }], ['small phone', { viewport: { width: 360, height: 640 }, hasTouch: true }], ['phone sideways', { viewport: { width: 780, height: 390 }, hasTouch: true }], ['dark', { viewport: { width: 1280, height: 800 }, colorScheme: 'dark' }]];
await Promise.all(VIEWS.map(async ([name, opts]) => {
  const { ctx, pg } = await open(opts, '#lesson-1', name), count = await pg.locator('#ls option').count();
  for (let n = 1; n <= count; n++) {
    await pg.selectOption('#ls', String(n - 1));
    const parts = await pg.locator('[data-st]').count();
    for (let p = 0; p < parts; p++) {
      await pg.click(`[data-st="${p}"]`);
      await pg.waitForTimeout(1100);
      await labelsOk(pg, `${name} lesson ${n} part ${p + 1}`);
      const bad = await pg.evaluate(() => {
        const W = innerWidth, H = innerHeight, b = document.querySelector('[data-nv="1"]').getBoundingClientRect(), o = [];
        if (document.documentElement.scrollWidth > W) o.push('scrolls sideways');
        if (b.bottom > H + 1 || b.top < 0) o.push('the main button is off screen');
        const pa = document.getElementById('panel'); if (pa.scrollWidth > pa.clientWidth + 1) o.push('the panel scrolls sideways');
        const on = document.querySelector('.cl.on'); if (on) { const r = on.getBoundingClientRect(), bar = document.querySelector('.lnav').getBoundingClientRect(); if (r.bottom > bar.top + 1) o.push('the highlighted line is hidden'); }
        return o;
      });
      bad.forEach(m => errors.push(`[${name} lesson ${n} part ${p + 1}] ${m}`));
      if (n === 3 || n === 9) await pg.screenshot({ path: join(out, `${name.replace(/ /g, '-')}-lesson-${n}-${p + 1}.png`) });
    }
  }
  await ctx.close();
  step(`${name}: all lessons fit`);
}));

await finish();
