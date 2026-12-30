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

test('code can be typed on a phone', async () => {
  const boxes = await p.$$eval('textarea', a => a.map(t => [t.id, t.getAttribute('autocapitalize'), t.getAttribute('autocorrect'), parseFloat(getComputedStyle(t).fontSize) >= 16]));
  assert.ok(boxes.length >= 9); for (const b of boxes) assert.deepEqual(b.slice(1), ['off', 'off', true], b[0]);
  await p.fill('#t-js', ''); await p.tap('#t-js'); await p.keyboard.insertText('console.log(“Total: ” + ‘12’);');
  assert.equal(await p.inputValue('#t-js'), 'console.log("Total: " + \'12\');');
  await p.keyboard.insertText(' // end'); assert.match(await p.inputValue('#t-js'), /'12'\); \/\/ end$/);
  await p.tap('.try[data-mode=js] .go'); await p.waitForFunction(() => /^Done/.test(document.querySelector('.try[data-mode=js] .foot p').textContent));
  assert.equal((await p.saved()).code['t-js'], 'console.log("Total: " + \'12\'); // end');
});

test('the line a mistake is on is marked in the right place', async () => {
  await p.fill('#bt-code', 'forward();\nforward();\nleft();\nforward();'); await p.tap('#bt-run'); await p.waitForFunction(() => /^Bump/.test(document.querySelector('#bt-say').textContent));
  const { top, line, pad } = await p.evaluate(() => { const t = document.querySelector('#bt-code'), s = getComputedStyle(t); return { top: parseFloat(document.querySelector('#bt-hl').style.top), line: parseFloat(s.lineHeight), pad: parseFloat(s.paddingTop) }; });
  assert.equal(top, pad + 3 * line);
});
