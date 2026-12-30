const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start } = require('./helpers');
let app, p;
before(async () => { app = await start(); p = await app.open({ size: 'phone' }); });
after(() => app?.stop());

test('the level menu is always one tap away', async () => {
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => Math.round(document.querySelector('.toc').getBoundingClientRect().top)), 0);
  for (const id of ['html', 'sql', 'roadmap']) {
    await p.tap(`#toc a[href="#${id}"]`);
    await p.waitForFunction(id => document.querySelector(`#toc a[href="#${id}"]`).getAttribute('aria-current') === 'true', id);
    const { title, menu } = await p.evaluate(id => ({ title: document.querySelector(`#${id} h2`).getBoundingClientRect().top, menu: document.querySelector('.toc').getBoundingClientRect().bottom }), id);
    assert.ok(title >= menu && title < 400, `the title of ${id} is at ${title}, the menu ends at ${menu}`);
  }
});
