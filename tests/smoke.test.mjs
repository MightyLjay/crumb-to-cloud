// Smoke test for Explore: loads every system, runs every experiment, and fails on any page error.
// Three.js CDN requests are served from node_modules so it runs offline.
// Usage: npm test   (runs every *.test.mjs; set CHROME_PATH to use an installed Chrome)
import { join } from 'node:path';
import { open, hudOk, labelsOk, errors, step, finish, out } from './helpers.mjs';

const SYSTEMS = ['web', 'tail', 'server', 'scale', 'streaming', 'chat', 'rides', 'k8s'];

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
  await ctx.close();
}

await finish();
