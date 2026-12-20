// Smoke test for index.html: loads every system, runs every experiment,
// opens every inside view, checks phone + dark layouts, and fails on any page error.
// Three.js CDN requests are served from node_modules so it runs offline.
// Usage: npm test   (set CHROME_PATH to use an installed Chrome)
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync, existsSync } from 'node:fs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = pathToFileURL(join(root, 'index.html')).href;
const out = join(root, 'tests', 'out');
mkdirSync(out, { recursive: true });
const three = join(root, 'node_modules', 'three');
if (!existsSync(three)) { console.error('Run "npm install" first (needs node_modules/three).'); process.exit(1); }

const SYSTEMS = ['web', 'scale', 'streaming', 'chat', 'rides', 'k8s'];
// [system, label text of a block with an inside view]
const INSIDE = [['web', 'Load balancer'], ['web', 'Cache (Redis)'], ['web', 'Primary DB'], ['web', 'App servers'], ['web', 'CDN edge'], ['scale', 'Message queue'], ['k8s', 'Payments']];

const errors = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

async function open(ctxOpts, hash, tag) {
  const ctx = await browser.newContext(ctxOpts);
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errors.push(`[${tag}] ${e.message}`));
  await pg.route('**/*', r => {
    const u = r.request().url();
    if (u.includes('three.min.js')) return r.fulfill({ path: join(three, 'build', 'three.min.js'), contentType: 'application/javascript' });
    if (u.includes('OrbitControls')) return r.fulfill({ path: join(three, 'examples', 'js', 'controls', 'OrbitControls.js'), contentType: 'application/javascript' });
    if (u.startsWith('file:')) return r.continue();
    return r.abort(); // fonts etc.: not needed for the test
  });
  await pg.goto(page + hash);
  await pg.waitForSelector('#gl canvas', { timeout: 15000 });
  await pg.waitForTimeout(1500);
  return { ctx, pg };
}
async function hudOk(pg, tag) {
  const t = await pg.innerText('#hud');
  if (/NaN|undefined|Infinity/.test(t)) errors.push(`[${tag}] bad HUD: ${t.replace(/\n/g, ' | ')}`);
  return t.replace(/\n/g, ' | ');
}
// Labels must not cover each other or run off the sides of the stage.
async function labelsOk(pg, tag) {
  const bad = await pg.evaluate(() => {
    const stage = document.getElementById('stage').getBoundingClientRect(), hud = document.getElementById('hud').getBoundingClientRect(), out = [];
    const L = [...document.querySelectorAll('.nl')].map(e => ({ t: e.firstChild.textContent, r: e.getBoundingClientRect() }));
    L.forEach((a, i) => {
      if (a.r.left < stage.left - 1 || a.r.right > stage.right + 1) out.push(`"${a.t}" is cut off`);
      if (a.r.left < hud.right - 2 && a.r.right > hud.left && a.r.top < hud.bottom - 2 && a.r.bottom > hud.top) out.push(`"${a.t}" is under the stats box`);
      for (const b of L.slice(i + 1)) if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 2) out.push(`"${a.t}" overlaps "${b.t}"`);
    });
    return out;
  });
  bad.forEach(m => errors.push(`[${tag}] label ${m}`));
}
const step = (m) => console.log('  ' + m);

// 1. Every system and every experiment (desktop)
{
  const { ctx, pg } = await open({ viewport: { width: 1280, height: 800 } }, '#web', 'desktop');
  for (const id of SYSTEMS) {
    await pg.selectOption('#sc', id);
    await pg.waitForTimeout(1500);
    await pg.screenshot({ path: join(out, `system-${id}.png`) });
    await labelsOk(pg, `desktop ${id}`);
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
  for (const b of ['#auto', '#spike', '#spd', '#daily']) await pg.click(b);
  await pg.waitForTimeout(6000);
  step('controls: ' + await hudOk(pg, 'controls'));
  await pg.dblclick('.nl:has-text("Cache (Redis)")');
  await pg.waitForTimeout(1500);
  if (!(await pg.innerText('#crumbs')).includes('Inside')) errors.push('double-click did not zoom in');
  await ctx.close();
}

// 4. Phone layout and dark theme
{
  const { ctx, pg } = await open({ viewport: { width: 390, height: 760 }, hasTouch: true }, '#web', 'phone');
  await pg.screenshot({ path: join(out, 'phone.png') });
  await pg.click('#guide'); await pg.waitForTimeout(500);
  await pg.screenshot({ path: join(out, 'phone-guide.png') });
  const sw = await pg.evaluate(() => document.documentElement.scrollWidth);
  if (sw > 390) errors.push(`phone: page is ${sw}px wide (sideways scroll)`);
  await pg.click('#pclose');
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

await browser.close();
if (errors.length) { console.error('\nFAILED:\n' + errors.join('\n')); process.exit(1); }
console.log(`\nAll checks passed. Screenshots in ${out}`);
