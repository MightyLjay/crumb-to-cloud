const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start } = require('./helpers');
let app, p;
before(async () => { app = await start(); p = await app.open(); });
after(() => app?.stop());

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
  'a list that grows on one line': 'const a = [1];\nfor (const x of a) a.push(x);', 'a list that grows while it is read': 'const a = [1];\nfor (const x of a) { a.push(x); }',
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

test('an error is explained next to the Run button, and goes away once it is fixed', async () => {
  const say = '.try[data-mode=js] .foot p';
  await run('let i = 0;\nwhile (i < 10) { console.log(i); }'); await p.waitForFunction(s => /^Your code stopped\. This loop never ended/.test(document.querySelector(s).textContent), say);
  await run('add("Rye", 5);'); await p.waitForFunction(s => /^Your code stopped\. ReferenceError: add is not defined/.test(document.querySelector(s).textContent), say);
  await run('console.log("Total: 12");'); await p.waitForFunction(s => /^Done\./.test(document.querySelector(s).textContent), say);
});

test('alert, prompt and every kind of console line show up', async () => {
  assert.deepEqual(await run('alert("hello"); console.log(prompt("Name?"), prompt("Name?", "Ana"), confirm("Sure?"));'), ['alert: hello', 'prompt: Name? (no box opens here, so the answer is null)', 'prompt: Name? (no box opens here, so the answer is "Ana")', 'confirm: Sure? (answered yes)', 'null Ana true']);
  assert.deepEqual(await run('console.error("bad"); console.warn("careful"); console.table([1, 2]); const a = {}; a.a = a; console.log(a, document.body, null, undefined, [1, "a"]);'), ['bad', 'careful', '[1,2]', '[object Object] <body> null undefined [1,"a"]']);
});

test('mistakes inside async code are not silent', async () => {
  await p.fill('#t-js', '(async () => { await null; bake(); })();'); await p.click('.try[data-mode=js] .go');
  await p.frameLocator('.try[data-mode=js] iframe').getByText('ReferenceError: bake is not defined').waitFor();
  assert.deepEqual(p.problems, []);
});

test('Reset code can be undone, until the learner types again', async () => {
  const p = await app.open(), val = () => p.inputValue('#t-html'), btn = p.locator('.try[data-mode=html] .ghost');
  await btn.click(); assert.equal(await btn.textContent(), 'Reset code');                       // nothing was changed, so nothing to undo
  const first = await val(); await p.fill('#t-html', '<h1>Mine</h1>'); await btn.click(); assert.equal(await val(), first); assert.equal((await p.saved()).code['t-html'], undefined);
  assert.equal(await btn.textContent(), 'Undo reset'); await btn.click(); assert.equal(await val(), '<h1>Mine</h1>'); assert.equal((await p.saved()).code['t-html'], '<h1>Mine</h1>'); assert.equal(await btn.textContent(), 'Reset code');
  await btn.click(); await p.fill('#t-html', first + '<p>new</p>'); assert.equal(await btn.textContent(), 'Reset code');
  await p.fill('#pg-html', '<h1>One</h1>'); await p.fill('#pg-css', 'h1 { color: red }'); await p.click('#pg-reset'); assert.notEqual(await p.inputValue('#pg-css'), 'h1 { color: red }');
  await p.click('#pg-reset'); assert.deepEqual([await p.inputValue('#pg-html'), await p.inputValue('#pg-css')], ['<h1>One</h1>', 'h1 { color: red }']);
  assert.deepEqual(p.problems, []); await p.context().close();
});

test('the CSS challenge looks at the real button, not at the text', async () => {
  const q = await app.open(), css = await q.inputValue('#t-css'), foot = '.try:has(#t-css) .foot p'; await q.locator('#t-css').scrollIntoViewIfNeeded();
  const cases = [['after the rule', css + '\nbutton { border-radius: 12px; }', true], ['another unit', css + '\nbutton { border-radius: .75rem }', true], ['capitals', css + '\nBUTTON { BORDER-RADIUS: 12PX }', true], ['a class of their own', css + '\nbody button { border-radius: 50% }', true],
    ['the bracket before is missing', css.replace(/\}\s*$/, '') + '\nbutton { border-radius: 12px; }', false], ['in a comment', css + '\n/* button { border-radius: 12px; } */', false], ['the heading instead', css + '\nh1 { border-radius: 12px; }', false], ['zero', css + '\nbutton { border-radius: 0 }', false]];
  for (const [name, code, done] of cases) {
    await q.fill('#t-css', code); await q.waitForTimeout(600); const round = await q.frameLocator('.try:has(#t-css) iframe').locator('button').evaluate(b => parseFloat(getComputedStyle(b).borderTopLeftRadius) > 0);
    assert.equal(round, done, name + ': the button'); assert.match(await q.textContent(foot), done ? /^Done/ : /not finished/, name);
  }
  assert.deepEqual(q.problems, []); await q.context().close();
});
