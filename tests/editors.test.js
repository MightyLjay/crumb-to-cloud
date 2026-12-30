const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start } = require('./helpers');
let app, p;
before(async () => { app = await start(); p = await app.open(); });
after(() => app.stop());

// Runs code in the JavaScript editor and gives back the lines it printed.
const run = async (code, page = p) => {
  await page.fill('#t-js', code + '\nconsole.log("the end");'); await page.click('.try[data-mode=js] .go');
  const f = page.frameLocator('.try[data-mode=js] iframe').locator('#_o'); await f.getByText(/the end|stopped|Error/).first().waitFor();
  return (await f.innerText()).split('\n').filter(l => l !== 'the end');
};

for (const [name, code] of Object.entries({
  'while without a step': 'let i = 0;\nwhile (i < 10) { console.log(i); }',
  'for without a condition': 'for (;;) {}',
  'for that counts the wrong way': 'for (let i = 5; i > 0; i++) {}',
  'do while': 'do { } while (true)',
  'a list that grows while it is read': 'const a = [1];\nfor (const x of a) { a.push(x); }',
})) test(`an endless loop is stopped and explained: ${name}`, async () => {
  const lines = await run(code);
  assert.match(lines.at(-1), /^This loop never ended, so it was stopped/);
  assert.ok(lines.length <= 302, `${lines.length} lines were printed`);
});

test('an endless loop saved earlier does not block the next visit', async () => {
  const q = await app.open({ saved: { done: ['web'], won: [], code: { 't-js': 'while (true) {}', 'pg-js': 'for (;;) {}', 't-html': '<script>while (true) {}</script><p>hi</p>' } } });
  assert.equal(await q.textContent('#mk-web'), 'Level 0 is done. Undo');
  assert.match(await q.frameLocator('#pg-out').locator('#_o').innerText(), /never ended/);
  await q.context().close();
});

test('normal code still runs the same', async () => {
  const t = async (code, want) => assert.deepEqual(await run(code), want);
  await t('for (let i = 0; i < 3; i++) console.log(i);', ['0', '1', '2']);
  await t('for (let i = 0, n = 2; i < n; i++) { for (let k = 0; k < 2; k++) { console.log(i + "" + k); } }', ['00', '01', '10', '11']);
  await t('for (const c of "a;b") { console.log(c); }', ['a', ';', 'b']);
  await t('for (const k in { x: 1 }) console.log(k);', ['x']);
  await t('let i = 0; for (;;) { if (++i > 2) break; } console.log(i);', ['3']);
  await t('let n = 3; while (n) { n--; } do n++; while (n < 5); console.log(n);', ['5']);
  await t('// while (true) {\nconst s = "while (x) {", r = /["(;]while \\(/, t = `for (;;)`; console.log(s, r.test("x"), t, 8 / 2 / 2);', ['while (x) { false for (;;) 2']);
  await t('let sum = 0; for (let i = 0; i < 1e6; i++) sum += i; console.log(sum);', ['499999500000']);
});

test('a loop that waits between rounds may run for a long time', async () => {
  const lines = await run('const wait = ms => new Promise(r => setTimeout(r, ms));\n(async () => { let i = 0; while (i < 900) { i++; if (i % 100 === 0) await wait(100); } console.log("rounds " + i); console.log("the end"); })();\nif (0)');
  assert.deepEqual(lines, ['rounds 900']);
});
