// Shared by the tests: a headless browser, offline Three.js, and layout checks.
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync, existsSync } from 'node:fs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = pathToFileURL(join(root, 'index.html')).href;
export const out = join(root, 'tests', 'out');
mkdirSync(out, { recursive: true });
const three = join(root, 'node_modules', 'three');
if (!existsSync(three)) { console.error('Run "npm install" first (needs node_modules/three).'); process.exit(1); }

export const errors = [];
export const step = m => console.log('  ' + m);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

export async function open(ctxOpts, hash, tag) {
  const ctx = await browser.newContext(ctxOpts);
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errors.push(`[${tag}] ${e.message}${(/index\.html:\d+/.exec(e.stack) || [''])[0].replace(/.*:/, ' at line ')}`));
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

export async function hudOk(pg, tag) {
  const t = await pg.innerText('#hud');
  if (/NaN|undefined|Infinity/.test(t)) errors.push(`[${tag}] bad HUD: ${t.replace(/\n/g, ' | ')}`);
  return t.replace(/\n/g, ' | ');
}

// Labels must not cover each other or run off the sides of the stage.
export async function labelsOk(pg, tag) {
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

export async function finish() {
  await browser.close();
  if (errors.length) { console.error('\nFAILED:\n' + errors.join('\n')); process.exit(1); }
  console.log(`\nAll checks passed. Screenshots in ${out}`);
}
