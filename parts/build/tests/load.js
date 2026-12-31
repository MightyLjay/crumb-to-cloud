// Scrolls the whole page at one size and looks for errors, overflow and empty models.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start } = require('./helpers');

module.exports = size => {
  let app;
  before(async () => { app = await start(); });
  after(() => app?.stop());

  test(`the whole page loads cleanly at ${size} size`, async () => {
    const p = await app.open({ size });
    await p.waitForFunction(() => Course.bot);                      // the 3D code has started
    for (let y = 0, end = await p.evaluate(() => document.body.scrollHeight); y < end; y += 700) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(40); }
    await p.locator('#sql-out').scrollIntoViewIfNeeded(); await p.waitForFunction(() => document.querySelector('#sql-out table'));      // the database starts when it is seen
    const { wide, width } = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth, width: innerWidth }));
    assert.ok(wide <= width, `the page is ${wide}px wide on a ${width}px screen`);
    const models = await p.$$eval('canvas.m', a => a.map(c => c.id)); assert.equal(models.length, 10);
    for (const id of models) {
      await p.locator('#' + id).scrollIntoViewIfNeeded();
      await p.waitForFunction(id => { const c = document.getElementById(id); return c.width && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(Boolean); }, id).catch(() => assert.fail(`${id} stays empty`));
    }
    assert.deepEqual(p.problems, []);
    await p.context().close();
  });
};
