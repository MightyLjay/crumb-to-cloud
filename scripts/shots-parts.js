// Takes pictures of the three places in dist/, to see if they look like one site.   node scripts/shots-parts.js [name ...]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { root, site } from '../tests/site.js';

const LAPTOP = [1280, 720], PHONE = [390, 844];
const NIGHT = { 'webstack-v1': JSON.stringify({ v: 2, night: true }), 'sal-theme': 'dark' };
const SHOTS = {
  shop: [LAPTOP, 'shop/'], 'shop-css': [LAPTOP, 'shop/#css'], 'shop-game': [LAPTOP, 'shop/#game-js'], 'shop-night': [LAPTOP, 'shop/#game-css', NIGHT], 'shop-m': [PHONE, 'shop/#web'], 'shop-game-m': [PHONE, 'shop/#game-html'],
  kitchen: [LAPTOP, 'kitchen/'], 'kitchen-page': [LAPTOP, 'kitchen/#css'], 'kitchen-night': [LAPTOP, 'kitchen/#http', NIGHT], 'kitchen-m': [PHONE, 'kitchen/#html'],
  town: [LAPTOP, 'town/'], 'town-lesson': [LAPTOP, 'town/#lesson-3'], 'town-build': [LAPTOP, 'town/#build-1'], 'town-night': [LAPTOP, 'town/#lesson-2', NIGHT], 'town-m': [PHONE, 'town/#lesson-3'], 'town-build-m': [PHONE, 'town/#build-1'],
};
const wanted = process.argv.slice(2), names = wanted.length ? wanted : Object.keys(SHOTS), out = join(root, 'tests/out/parts');
mkdirSync(out, { recursive: true });
const s = await site(), line = [...names];
async function shoot(name) {
  const [[width, height], at, saved = {}] = SHOTS[name], context = await s.browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), page = await context.newPage(), said = [];
  page.on('pageerror', (e) => said.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && said.push(m.text().slice(0, 200)));
  await page.addInitScript((all) => { for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v); if (all['sal-theme']) addEventListener('DOMContentLoaded', () => { document.documentElement.dataset.theme = 'dark'; }); }, saved);
  await page.goto(s.url + at);
  await page.waitForTimeout(3500);
  await page.screenshot({ path: join(out, `${name}.png`) });
  if (said.length) console.log(name, said.join(' | '));
  await context.close();
}
await Promise.all([0, 1, 2, 3].map(async () => { while (line.length) await shoot(line.shift()); }));
await s.close();
