// Scrolls the whole page at one size and looks for errors, overflow and empty models.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start } = require('./helpers');

module.exports = size => {
  let app;
  before(async () => { app = await start(); });
  after(() => app?.stop());

  test(`the whole page loads cleanly at ${size} size`, async () => {
    const p = await app.open({ size });
    for (let y = 0; y < await p.evaluate(() => document.body.scrollHeight); y += 600) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(60); }
    await p.waitForFunction(() => document.querySelector('#sql-out table'));
    const { wide, width, blank } = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth, width: innerWidth, blank: [...document.querySelectorAll('canvas.m')].filter(c => !c.width || !c.getContext('2d')?.getImageData(0, 0, c.width, c.height).data.some(Boolean)).map(c => c.id) }));
    assert.ok(wide <= width, `the page is ${wide}px wide on a ${width}px screen`);
    assert.deepEqual(blank, [], 'every 3D model is drawn');
    assert.deepEqual(p.problems, []);
    await p.context().close();
  });
};
