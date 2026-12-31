// Takes pictures of the front door in dist/, to look at.   node scripts/shots.js [name ...]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { root, site } from '../tests/site.js';

const HALF = {
  'webdev-course': JSON.stringify({ done: ['web', 'html', 'css'], won: ['web', 'html', 'css'], code: {} }),
  'webstack-v1': JSON.stringify({ dive: { html: { les: [0, 1, 2, 3] }, css: { les: [0, 1, 2, 3] }, js: { les: [0, 1, 2, 3] }, git: { les: [0, 1, 2, 3] }, http: { les: [0, 1, 2, 3] }, ts: { les: [0] } } }),
  'sal-done': '0,1,2,3,4', 'crumb-last': 'shop',
};
const LAPTOP = [1280, 720], PHONE = [390, 844];
const SHOTS = {
  'shop-new': [LAPTOP, 'shop'], shop: [LAPTOP, 'shop', HALF], kitchen: [LAPTOP, 'kitchen', HALF], town: [LAPTOP, 'town', HALF],
  'shop-phone': [PHONE, 'shop', HALF], 'kitchen-phone': [PHONE, 'kitchen', HALF], 'town-phone': [PHONE, 'town', HALF],
  'shop-tablet': [[768, 1024], 'shop', HALF], 'shop-small': [[320, 568], 'shop', HALF], 'shop-flat': [[844, 390], 'shop', HALF], 'shop-wide': [[1920, 1080], 'shop', HALF],
};
const wanted = process.argv.slice(2), names = wanted.length ? wanted : Object.keys(SHOTS), out = join(root, 'tests/out/shots');
mkdirSync(out, { recursive: true });
const s = await site();
async function shoot(name) {
  const [[width, height], place, saved = {}] = SHOTS[name], context = await s.browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), page = await context.newPage(), said = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && said.push(m.text().slice(0, 300)));
  page.on('pageerror', (e) => said.push(String(e)));
  await page.addInitScript((all) => { for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v); }, saved);
  await page.goto(`${s.url}#${place}`);
  await page.waitForSelector('html.ready, html.flat', { timeout: 60000 }).catch(() => said.push('never ready'));
  await page.waitForTimeout(900);
  const facts = await page.evaluate(() => ({ triangles: window.crumb?.triangles, calls: window.crumb?.calls, wide: document.documentElement.scrollWidth > innerWidth }));
  await page.screenshot({ path: join(out, `${name}.png`) });
  console.log(name, JSON.stringify(facts), said.join(' | '));
  await context.close();
}
const line = [...names];
await Promise.all([0, 1, 2].map(async () => { while (line.length) await shoot(line.shift()); }));
await s.close();
