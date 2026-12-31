// Every special feature of the three original projects, looked for in the real pages.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import vm from 'node:vm';
import { root, site } from './site.js';

const features = JSON.parse(readFileSync(join(root, 'features.json'), 'utf8'));
let s; const pages = {};
before(async () => {
  s = await site();
  await Promise.all(['shop', 'kitchen', 'town'].map(async (place) => {
    const page = await s.browser.newPage(); pages[place] = page;
    // The kitchen keeps its lists inside a block, so the test's copy of the page hands them out.
    if (place === 'kitchen') await page.route('**/kitchen/', async (route) => {
      const answer = await route.fetch(), html = await answer.text(), end = html.lastIndexOf('const H=window.');
      await route.fulfill({ response: answer, body: `${html.slice(0, end)}Object.assign(window,{STOPS,ROOMS,DEEP,LIFE,VIS,QX,QE:typeof QE==='undefined'?null:QE});\n${html.slice(end)}` });
    });
    await page.goto(`${s.url}${place}/`, { waitUntil: 'load' });
  }));
  await pages.shop.waitForFunction(() => document.getElementById('m-bot'), null, { timeout: 20000 }).catch(() => {});
});
after(() => s.close());

// The lab keeps its lists inside the app, so they are read from its source, the way its own build joins them.
const build = readFileSync(join(root, 'parts/rush/scripts/build.mjs'), 'utf8');
const names = vm.runInNewContext(/const DATA = (\[[\s\S]*?\]);\n/.exec(build.replaceAll('\r\n', '\n'))[1]);
const source = names.map((f) => readFileSync(join(root, 'parts/rush/src/js', `${f}.js`), 'utf8')).join('\n');
const inLab = (look) => vm.runInNewContext(`{${source}\n;globalThis.found = (${look});}; found`, { window: {}, document: { getElementById: () => ({ style: {} }), querySelectorAll: () => [], documentElement: { dataset: {}, style: {} } }, matchMedia: () => ({ matches: false }), addEventListener() {} });

for (const { part, what, look, want, waits } of features) {
  test(`${part}: ${what}`, { todo: waits }, async () => {
    if (waits) return;
    const found = part === 'town' ? inLab(look) : await pages[part].evaluate(look);
    assert.ok(found >= want, `found ${found}, expected ${want}`);
  });
}
