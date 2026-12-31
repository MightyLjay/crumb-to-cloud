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

test('when the browser translates the page, code stays code', async () => {
  const p = await app.open(); await p.waitForFunction(() => Course.bot);
  // Everything shown in the code font is code. Terminal tips are the exception: they are sentences.
  const loose = () => p.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), out = []; while (w.nextNode()) { const t = w.currentNode, e = t.parentElement; if (/[a-z]/i.test(t.data) && !e.closest('script,style,svg,textarea,[translate=no],.term .nt,.term .ok') && /JetBrains/.test(getComputedStyle(e).fontFamily)) out.push(`${e.tagName}.${e.className}: ${t.data.trim()}`); } return out; });
  assert.deepEqual(await loose(), []);
  await p.locator('#sql-try').scrollIntoViewIfNeeded(); await p.waitForSelector('#sql-out table');
  await p.evaluate(() => {   // like a translator: new text inside <font>, code marked "no" left alone
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), all = []; while (w.nextNode()) if (w.currentNode.data.trim() && !w.currentNode.parentElement.closest('script,style,svg,textarea,[translate=no]')) all.push(w.currentNode);
    for (const t of all) { const f = document.createElement('font'); f.textContent = t.data.toUpperCase(); t.replaceWith(f); }
  });
  assert.equal(await p.textContent('#sq-0'), 'SELECT * FROM breads;'); assert.match(await p.locator('pre').first().textContent(), /<html lang="en">/); assert.equal(await p.locator('#sql-out th').first().textContent(), 'name');
  assert.match(await p.textContent('#sql h2'), /LEVEL 6/); assert.match(await p.textContent('.sem small'), /LOGO/);
  await p.locator('#g-html .tile').first().click(); await p.locator('#g-ts .bugs button').first().click(); await p.click('#sq-3'); await p.locator('#g-web .tile').first().click(); await p.fill('#gt-in', 'git status'); await p.press('#gt-in', 'Enter'); await p.click('#lp-next'); await p.click('#dt-run'); await p.waitForSelector('#dt-out table');
  assert.deepEqual(await loose(), []); assert.deepEqual(p.problems, []); await p.context().close();
});
