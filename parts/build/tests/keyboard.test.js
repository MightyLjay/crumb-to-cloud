// Every game can be played without a mouse, and a move never throws the player back to the top of the page.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start } = require('./helpers');
let app, p;
before(async () => { app = await start(); p = await app.open(); await p.waitForFunction(() => Course.bot); });
after(() => app?.stop());
// Press the focused control, or the one named, and say where the focus is afterwards.
const press = async sel => { if (sel) await p.locator(sel).first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(60); return p.evaluate(() => { const e = document.activeElement; return e === document.body || !e.checkVisibility() || e.disabled ? 'lost' : e.id || e.closest('[id]').id + ' ' + e.textContent.trim(); }); };

test('HTML game: each line leads to the next one', async () => {
  for (let i = 0; i < 4; i++) assert.notEqual(await press(i ? '' : '#g-html .tile'), 'lost', `line ${i + 1}`);
  assert.notEqual(await press('#g-html .lines button'), 'lost', 'taking a line out');
});

test('CSS game: the next tray starts at its first rule', async () => {
  await p.selectOption('#fl-justify-content', 'flex-end'); assert.equal(await press('#fl-next'), 'fl-justify-content');
});

test('robot game: the next job starts at Run', async () => {
  await p.fill('#bt-code', 'forward();\nforward();\nforward();\npick();'); await press('#bt-run'); await p.waitForSelector('#bt-next:visible'); assert.equal(await press('#bt-next'), 'bt-run');
});

test('TypeScript game: a wrong line stays in place, a right one leads on', async () => {
  assert.match(await press('#g-ts .bugs button[data-i="1"]'), /price = 5/); assert.equal(await press('#g-ts .bugs button[data-i="2"]'), 'bg-next'); assert.match(await press(), /^g-ts/);
});

test('server game: ten answers from start to end and back', async () => {
  assert.match(await press('#sv-go'), /^sv-codes/); for (let i = 0; i < 9; i++) assert.match(await press(), /^sv-codes/); assert.equal(await press(), 'sv-go'); assert.match(await press(), /^sv-codes/);
});

test('event loop: the last step leads to Start again', async () => {
  let at = await press('#lp-next'); for (let i = 0; i < 9 && at === 'lp-next'; i++) at = await press(); assert.equal(at, 'lp-reset'); await press(); assert.equal(await p.isEnabled('#lp-next'), true);
});

test('the page never takes the focus by itself', async () => {
  const q = await app.open(); await q.waitForFunction(() => Course.bot); assert.equal(await q.evaluate(() => document.activeElement === document.body), true); await q.click('h1'); assert.equal(await q.evaluate(() => document.activeElement === document.body), true); await q.context().close();
});

test('Copy puts the whole sample on the clipboard and says so', async () => {
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']); const n = await p.locator('.pre .copy').count(); assert.ok(n >= 10);
  for (let i = 0; i < n; i++) {
    if (!await p.locator('.pre .copy').nth(i).isVisible()) continue;                               // the other language tabs
    const { got, want, label } = await p.evaluate(async i => { const b = document.querySelectorAll('.pre .copy')[i]; await b.onclick(); return { got: (await navigator.clipboard.readText()).replace(/\r/g, ''), want: b.nextElementSibling.textContent, label: b.textContent }; }, i);
    assert.equal(got, want); assert.equal(label, 'Copied');
  }
  assert.deepEqual(p.problems, []);
});
