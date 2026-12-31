// Watches the front door move: pictures during the flights, to see that nothing jumps or gets in the way.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { root, site } from '../tests/site.js';

const out = join(root, 'tests/out/shots');
mkdirSync(out, { recursive: true });
const s = await site(), page = await s.browser.newPage({ viewport: { width: 640, height: 400 } }), said = [];
page.on('pageerror', (e) => said.push(String(e)));
await page.goto(s.url);
await page.waitForSelector('html.ready', { timeout: 60000 });
for (const [name, tab, waits] of [['open', 'Kitchen', [250, 500, 500, 700, 900]], ['rise', 'Town', [250, 500, 500, 700, 900]], ['down', 'Shop', [500, 900, 900]]]) {
  await page.getByRole('button', { name: tab }).click();
  for (const [i, wait] of waits.entries()) {
    await page.waitForTimeout(wait);
    await page.screenshot({ path: join(out, `move-${name}-${i}.png`) });
  }
}
console.log('problems:', said.length ? said.join(' | ') : 'none');
await s.close();
