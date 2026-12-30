const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start, SIZES } = require('./helpers');
let app;
before(async () => { app = await start(); });
after(() => app.stop());

for (const size of Object.keys(SIZES)) test(`the whole page loads cleanly at ${size} size`, async () => {
  const p = await app.open({ size });
  for (let y = 0; y < await p.evaluate(() => document.body.scrollHeight); y += 600) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(60); }
  await p.waitForFunction(() => document.querySelector('#sql-out table'));
  const { wide, width, blank } = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth, width: innerWidth, blank: [...document.querySelectorAll('canvas.m')].filter(c => !c.width || !c.getContext('2d')?.getImageData(0, 0, c.width, c.height).data.some(Boolean)).map(c => c.id) }));
  assert.ok(wide <= width, `the page is ${wide}px wide on a ${width}px screen`);
  assert.deepEqual(blank, [], 'every 3D model is drawn');
  assert.deepEqual(p.problems, []);
  await p.context().close();
});

test('levels, breads and code come back on the next visit', async () => {
  const p = await app.open();
  await p.click('#mk-html'); await p.fill('#t-css', 'h1 { color: teal }');
  await p.reload();
  assert.equal(await p.textContent('#mk-html'), 'Level 1 is done. Undo');
  assert.equal(await p.inputValue('#t-css'), 'h1 { color: teal }');
  assert.equal(await p.isChecked('#tw-html'), true);
  await p.context().close();
});

test('two right answers finish a level', async () => {
  const p = await app.open();
  await p.click('.quiz[data-q=web] button:text-is("The server")'); await p.click('.quiz[data-q=web] button:text-is("On the back end")');
  assert.deepEqual((await p.saved()).done, ['web']);
  await p.context().close();
});
