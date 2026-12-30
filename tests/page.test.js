const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start } = require('./helpers');
let app;
before(async () => { app = await start(); });
after(() => app?.stop());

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

test('the shelf counts every bread', async () => {
  const p = await app.open({ saved: { done: [], won: ['web', 'html', 'css', 'js', 'ts', 'server', 'sql', 'ship'], code: {} } });
  assert.equal(await p.textContent('#nav-breads'), 'Breads 8/8'); assert.match(await p.textContent('#shelf-say'), /All eight breads/);
  await p.context().close();
});

test('two open tabs do not erase each other’s progress', async () => {
  const a = await app.open(), b = await a.context().newPage(); await b.goto(a.url()); await b.waitForFunction(() => Course.ready); await a.waitForFunction(() => Course.ready);
  await a.evaluate(() => { Course.won = ['web']; Course.save(); }); await b.waitForFunction(() => document.querySelector('#nav-breads').textContent === 'Breads 1/8', null, { timeout: 5000 });
  await b.click('#mk-html'); await a.waitForFunction(() => document.querySelector('#tw-html').checked, null, { timeout: 5000 });
  await a.fill('#t-css', 'h1 { color: red }'); await b.waitForTimeout(400); await b.fill('#t-html', '<h1>second tab</h1>'); await a.waitForTimeout(400);
  const kept = await a.saved(); assert.deepEqual(kept.won, ['web']); assert.deepEqual(kept.done, ['html']); assert.deepEqual(kept.code, { 't-css': 'h1 { color: red }', 't-html': '<h1>second tab</h1>' });
  await a.click('#mk-html'); await b.waitForFunction(() => !document.querySelector('#tw-html').checked, null, { timeout: 5000 });
  assert.deepEqual(a.problems, []); await a.context().close();
});
