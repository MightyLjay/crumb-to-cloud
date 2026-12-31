const { test, expect } = require('@playwright/test');
const { open, progress } = require('./app');

const SOLVED = {
  html: ['html', '<main><ul><li>a</li><li>b</li><li>c</li></ul></main><footer><a href="/">Home</a></footer>'],
  css: ['css', '.row { display: flex; justify-content: space-between } .card { flex: 0 0 25% }'],
  js: ['js', `let n = 0; const out = document.querySelector('#out');
const show = () => { out.textContent = n; out.style.color = n > 5 ? 'red' : ''; };
document.querySelector('#add').onclick = () => { n++; show(); };
const b = document.createElement('button'); b.textContent = 'Reset'; b.onclick = () => { n = 0; show(); }; document.body.append(b);`],
};
const summary = page => page.locator('#tests .tsum');
async function type(page, tab, code) {
  await page.locator(`[role=tab][data-t="${tab}"]`).click();
  await page.locator('#ed').fill(code);
}

for (const [id, [tab, code]] of Object.entries(SOLVED)) {
  test(`a correct ${id} solution completes the challenge`, async ({ page }) => {
    await open(page, { hash: id });
    await expect(summary(page)).toContainText('passing');
    await type(page, tab, code);
    await expect(summary(page)).toContainText('All checks pass');
    expect((await progress(page)).chk).toEqual({ [id]: true });
  });
}

test('leaving a stop right after an edit does not give the next stop its credit', async ({ page }) => {
  await open(page, { hash: 'css' });
  await type(page, ...SOLVED.css);
  await page.evaluate(() => { location.hash = 'react'; });
  await page.waitForTimeout(1200); // code runs 450 ms after the last key
  await expect(summary(page)).toHaveText('Checks: 0 of 2 passing');
  await expect(page.locator('#out')).not.toHaveAttribute('srcdoc', /class="row"/);
  expect((await progress(page)).chk).toEqual({});
});

const con = page => page.locator('#con');

// Without the loop guard these freeze the test browser, so give up early.
test.describe('endless loops', () => {
  test.describe.configure({ timeout: 12_000 });
  const LOOPS = {
    'a loop with no step': ['js', 'for (let i = 0; i < 10;) {}'],
    'while (true)': ['js', 'while (true) {}'],
    'do … while (true)': ['js', 'do {} while (true)'],
    'a loop in a timer': ['js', 'setTimeout(() => { while (true) {} }, 20)'],
    'a loop of promises': ['js', '(async () => { while (true) await 0; })()'],
    'a loop with slow work inside': ['js', 'while (true) { JSON.stringify(Array(1e5).fill(1)) }'],
    'a loop after a header with a comment': ['js', "for (let i = 0; // it's the counter\n i < 3; i++) {}\nwhile (true) {}"],
    'a loop after a header with a bracket in a pattern': ['js', 'let s = "(a"; while (/\\(/.test(s)) { s = "a" }\nwhile (true) {}'],
    'a script in the HTML tab': ['html', '<script>while (true) {}</script>'],
  };
  for (const [name, [tab, code]] of Object.entries(LOOPS)) {
    test(`${name} is stopped, and the playground keeps working`, async ({ page }) => {
      await open(page, { hash: 'js' });
      await type(page, tab, code);
      await expect(con(page)).toContainText('Stopped: a loop ran for more than a second');
      await type(page, tab, tab === 'js' ? 'console.log("alive")' : '<script>console.log("alive")</script>');
      await expect(con(page)).toContainText('alive');
    });
  }

  test('a saved endless loop does not lock the stop after a reload', async ({ page }) => {
    await open(page, { hash: 'js', saved: { v: 2, code: { js: { js: 'while (true) {}' } } } });
    await expect(con(page)).toContainText('Stopped:');
    await page.locator('#next').click();
    await expect(page.locator('#lTitle')).toHaveText('Shell + Git, zero to hero');
  });
});

test('the loop guard leaves normal code alone', async ({ page }) => {
  const RUNS = {
    'let n = 0; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) n++ } while (n > 5) n--; console.log(n)': '5',
    'let t = 0; for (const x of [1, 2, 3]) t += x; for (const k in { a: 1, b: 2 }) t++; console.log(t)': '8',
    'let i = 0; do i++; while (i < 4); console.log(i)': '4',
    'let i = 0; for (;;) { if (++i > 6) break } console.log(i)': '7',
    'console.log("while (true) {", \'for (;;)\', `for (${1 + 1};;)`)': 'while (true) { for (;;) for (2;;)',
    '// while (true) {\n/* for (;;) */ console.log("comment")': 'comment',
    'for (let i = 0; /* ) */ i < 2; i++) console.log("row " + i)': 'row 0\nrow 1',
    'console.log("a\\"b".replace(/"/g, "-")); for (let i = 0; i < 2; i++) console.log(i)': 'a-b\n0\n1',
    'const re = /a/g; let m, c = 0; while ((m = re.exec("aaa"))) c++; console.log(c)': '3',
    '"use strict"; console.log((function () { return this === undefined })())': 'true',
    'console.log(Symbol.for("x") === Symbol.for("x"))': 'true',
  };
  await open(page, { hash: 'js' });
  for (const [code, out] of Object.entries(RUNS)) {
    await type(page, 'js', code);
    await expect(con(page), code).toHaveText(out, { useInnerText: true });
  }
});

test('a flood of output is cut short', async ({ page }) => {
  await open(page, { hash: 'js' });
  await type(page, 'js', 'for (let i = 0; i < 5000; i++) console.log("line " + i)');
  await expect(con(page)).toContainText('Only the first 500 lines are shown.');
  await expect(con(page)).toContainText('line 499');
  await expect(con(page)).not.toContainText('line 500');
  await type(page, 'js', 'console.log("x".repeat(1e6))');
  await expect(con(page)).toContainText('xxx');
  expect((await con(page).textContent()).length).toBeLessThan(6000);
});

test('the console shows every kind of value', async ({ page }) => {
  await open(page, { hash: 'js' });
  const PRINTS = {
    'console.log("text", 1, true, null)': 'text 1 true null',
    'console.log({ a: 1, b: "two" }, [1, "x"])': '{"a":1,"b":"two"} [1,"x"]',
    'console.log(undefined, NaN, Infinity, 10n)': 'undefined NaN Infinity 10n',
    'console.log([NaN, undefined], { a: undefined })': '[NaN,undefined] {"a":undefined}',
    'console.log(new Error("no stock"))': 'Error: no stock',
    'console.log(new Map([["a", 1]]), new Set([1, 2]))': 'Map(1) {"a" => 1} Set(2) {1,2}',
    'console.log(function add() {}, () => 1)': 'function add function',
    'const o = { n: 1 }; o.me = o; console.log(o)': '{"n":1,"me":[circular]}',
    'console.log(document.querySelector("#add"))': '<button id="add">',
    'console.log(new Date(0), Symbol("s"))': '1970-01-01T00:00:00.000Z Symbol(s)',
    'console.log(Promise.resolve(1))': 'Promise {}',
    'console.log(/ab+c/gi, new URL("https://a.b/c"))': '/ab+c/gi "https://a.b/c"',
    'console.log(new DOMRect(1, 2, 3, 4))': '{"x":1,"y":2,"width":3,"height":4,"top":2,"right":4,"bottom":6,"left":1}',
    'console.log({ toJSON() { throw 1 } }.x, Object.create(null))': 'undefined {}',
  };
  for (const [code, out] of Object.entries(PRINTS)) {
    await type(page, 'js', code);
    await expect(con(page), code).toHaveText(out);
  }
  await type(page, 'js', 'Promise.reject(new TypeError("late"))');
  await expect(con(page)).toHaveText('Error: Uncaught (in promise) TypeError: late');
});

test('a value with thousands of parts is cut short instead of freezing the page', async ({ page }) => {
  await open(page, { hash: 'js' });
  await type(page, 'js', 'console.log(window); console.log(Array.from({ length: 1e5 }, () => [1])); console.log("done")');
  await expect(con(page)).toContainText('done');
  await expect(con(page)).toContainText('…');
  expect((await con(page).textContent()).length).toBeLessThan(11_000);
});

test('</script> and <!-- inside a string do not cut the code in half', async ({ page }) => {
  await open(page, { hash: 'js' });
  await type(page, 'js', 'const s = "<!-- <script>x</script>"; console.log(s.length, s.slice(-9))');
  await expect(con(page)).toHaveText('23 </script>');
});

test('running code does not fill the browser history', async ({ page }) => {
  await open(page, { hash: 'js' });
  const before = await page.evaluate(() => history.length);
  for (const n of [1, 2, 3]) {
    await type(page, 'js', `console.log("run ${n}")`);
    await expect(con(page)).toHaveText(`run ${n}`);
  }
  expect(await page.evaluate(() => history.length)).toBe(before);
});

test('code that stops the checker from answering is not left marked as passing', async ({ page }) => {
  await open(page, { hash: 'html' });
  await type(page, ...SOLVED.html);
  await expect(summary(page)).toContainText('All checks pass');
  await type(page, 'html', SOLVED.html[1] + '<!-- not closed');
  await expect(summary(page)).toHaveText('Checks: 0 of 3 passing');
  await expect(page.locator('#tests')).toContainText('could not finish');
});

const counter = (colour, limit = 'n > 5', reset = 'n = 0; show();') => `let n = 0; const out = document.querySelector('#out');
const show = () => { out.textContent = n; out.style.color = ${limit} ? '${colour}' : ''; };
document.querySelector('#add').onclick = () => { n++; show(); };
const b = document.createElement('button'); b.textContent = 'Reset'; b.onclick = () => { ${reset} }; document.body.append(b);`;
const LIST = '<main><ol><li>a</li><li>b</li><li>c</li></ol></main>';
const CHECKED = [
  ['html', 'html', LIST + '<footer><a href="/">Home</a></footer>', 'yyy', 'an ordered list'],
  ['html', 'html', '<main><ul><li>a</li></ul></main><footer><a href="/">1</a><ul><li>1</li><li>2</li><li>3</li></ul></footer>', 'yyn', 'a list in the footer'],
  ['css', 'css', '.row { display: flex; flex-direction: column; justify-content: space-between } .card { flex: 0 0 25% }', 'ny', 'a column'],
  ['js', 'js', counter('darkred'), 'yyy', 'dark red'],
  ['js', 'js', counter('#a52a2a'), 'yyy', 'brown'],
  ['js', 'js', counter('oklch(0.55 0.22 27)'), 'yyy', 'a modern colour'],
  ['js', 'js', counter('blue'), 'yny', 'blue'],
  ['js', 'js', counter('red', 'true'), 'yny', 'always red'],
  ['js', 'js', counter('red', 'n > 4'), 'yny', 'red one step early'],
  ['js', 'js', counter('red', 'n > 5', "out.textContent = '0';"), 'yyn', 'a reset that only changes the text'],
];
for (const [id, tab, code, want, name] of CHECKED) {
  test(`the ${id} checker is right about ${name}`, async ({ page }) => {
    await open(page, { hash: id });
    await expect(summary(page)).toContainText('passing');
    await type(page, tab, code);
    await expect(async () => {
      const got = await page.locator('#tests li').evaluateAll(l => l.map(x => (x.classList.contains('ok') ? 'y' : 'n')).join(''));
      expect(got).toBe(want);
    }).toPass({ timeout: 4000 });
  });
}

test('the react checker accepts an empty-list message', async ({ page }) => {
  await open(page, { hash: 'react' });
  const starter = await page.locator('#ed').inputValue();
  await type(page, 'js', starter
    .replace(".join('')}</ul>", ".join('') || '<li>Nothing yet</li>'}</ul><button id=\"clear\">Clear</button>")
    .replace("document.getElementById('add').onclick", "document.getElementById('clear').onclick = () => setState({ todos: [] });\n  document.getElementById('add').onclick"));
  await expect(summary(page)).toContainText('All checks pass');
});

test('the test playground knows the usual test words', async ({ page }) => {
  await open(page, { hash: 'test' });
  await type(page, 'js', `describe('group', () => {
  it('close', () => expect(0.1 + 0.2).toBeCloseTo(0.3));
  it('more', () => { expect(3).toBeGreaterThan(2); expect(1).toBeLessThan(2); });
  it('not', () => { expect(1).not.toBe(2); expect(() => 1).not.toThrow(); expect([1]).not.toEqual([2]); });
  it('has', () => { expect([1, 2]).toContain(2); expect('abc').toHaveLength(3); expect(1).toBeTruthy(); expect(null).toBeNull(); });
  it('fails close', () => expect(1).toBeCloseTo(2));
  it('fails not', () => expect(1).not.toBe(1));
});`);
  await expect(con(page)).toContainText('4 passed, 2 failed');
  await expect(con(page)).toContainText('expected about 2, received 1');
  await expect(con(page)).toContainText('expected anything but 1, received 1');
});

test('the code tabs work with the arrow keys and name the editor', async ({ page }) => {
  await open(page, { hash: 'js' });
  const tabs = page.locator('#demo [role=tablist]');
  await expect(tabs.locator('button:not([role=tab])')).toHaveCount(0);
  await tabs.getByRole('tab', { name: 'JS' }).click();
  await expect(tabs.getByRole('tab', { name: 'HTML' })).toHaveAttribute('tabindex', '-1');
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'HTML' })).toBeFocused();
  await expect(tabs.getByRole('tab', { name: 'HTML' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'HTML' }).locator('#ed')).toHaveValue(/<button id="add">/);
  await page.keyboard.press('Home');
  await expect(tabs.getByRole('tab').first()).toBeFocused();
});

test('Tab indents in the editor, and Escape then Tab leaves it', async ({ page }) => {
  await open(page, { hash: 'css' });
  await expect(page.locator('.edh')).toContainText('Escape');
  await page.locator('#ed').fill('');
  await page.keyboard.press('Tab');
  await expect(page.locator('#ed')).toHaveValue('  ');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  await expect(page.locator('#ed')).not.toBeFocused();
  await expect(page.locator('#ed')).toHaveValue('  ');
});

test('your code is kept per stop, and Reset code brings the starter back', async ({ page }) => {
  await open(page, { hash: 'css' });
  const starter = await page.locator('#ed').inputValue();
  await type(page, 'css', '.row { display: grid }');
  await page.reload();
  await page.locator('[role=tab][data-t="css"]').click();
  await expect(page.locator('#ed')).toHaveValue('.row { display: grid }');
  await page.locator('#pgReset').click();
  await expect(page.locator('#ed')).toHaveValue(starter);
});

test('Undo after Reset code brings back the code of every tab', async ({ page }) => {
  await open(page, { hash: 'css' });
  const reset = page.locator('#pgReset');
  await type(page, 'html', '<b>mine</b>');
  await type(page, 'css', 'b { color: teal }');
  const before = (await progress(page)).code;
  await reset.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#ed')).not.toHaveValue('b { color: teal }');
  expect((await progress(page)).code).toEqual({});
  await expect(reset).toHaveText('Undo reset');
  await expect(reset).toBeFocused();
  await expect(page.locator('#say')).toContainText('starter code is back');
  await page.keyboard.press('Enter');
  await expect(page.locator('#ed')).toHaveValue('b { color: teal }');
  await expect(reset).toHaveText('Reset code');
  await expect(page.locator('#say')).toContainText('your code is back');
  await expect(page.frameLocator('#out').locator('b')).toHaveCSS('color', 'rgb(0, 128, 128)');
  expect((await progress(page)).code).toEqual(before);
});

test('Undo is only offered while there is code to bring back', async ({ page }) => {
  await open(page, { hash: 'js' });
  const reset = page.locator('#pgReset'), ed = page.locator('#ed');
  const starter = await ed.inputValue();
  await reset.click();
  await expect(reset).toHaveText('Reset code');
  await ed.fill('');
  await reset.click();
  await expect(ed).toHaveValue(starter);
  await expect(reset).toHaveText('Undo reset'); // an emptied editor is a change too
  await ed.press('End');
  await ed.pressSequentially('// new');
  await expect(reset).toHaveText('Reset code');
  await reset.click();
  await reset.click();
  await expect(ed).toHaveValue(/\/\/ new/);
  await reset.click();
  await page.locator('#next').click();
  await page.locator('#prev').click();
  await expect(reset).toHaveText('Reset code');
  await expect(ed).toHaveValue(starter);
});

test('a double click on Reset code does not undo itself', async ({ page }) => {
  await open(page, { hash: 'js' });
  await page.locator('#ed').fill('console.log(1)');
  await page.locator('#pgReset').dblclick();
  await expect(page.locator('#pgReset')).toHaveText('Undo reset');
  expect((await progress(page)).code).toEqual({});
});

test('a script error is announced once, in plain words', async ({ page }) => {
  await open(page, { hash: 'js' });
  for (const [code, message] of [
    ['throw new Error("no stock")', 'Error: no stock'],
    ['missing()', 'Error: ReferenceError: missing is not defined'],
    ['while (true) {}', 'Error: Stopped: a loop ran for more than a second. Check that it can end.'],
  ]) {
    await page.locator('#ed').fill(code);
    await expect(page.locator('#con')).toHaveText(message);
  }
});

test('heavy loops that do finish are not stopped', async ({ page }) => {
  const RUNS = {
    'let s = 0; for (let i = 1; i <= 1e7; i++) s += i; console.log(s)': '50000005000000',
    'let c = 0; for (let n = 2; n < 2e5; n++) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break } if (p) c++ } console.log(c)': '17984',
    'const a = Array.from({ length: 3000 }, (_, i) => 3000 - i); for (let i = 0; i < a.length; i++) for (let j = 0; j < a.length - 1; j++) if (a[j] > a[j + 1]) [a[j], a[j + 1]] = [a[j + 1], a[j]]; console.log(a[0], a[2999])': '1 3000',
  };
  await open(page, { hash: 'js' });
  for (const [code, out] of Object.entries(RUNS)) {
    await type(page, 'js', code);
    await expect(con(page), code).toHaveText(out);
  }
});

test('quotes, brackets and comments inside a loop header are read as text', async ({ page }) => {
  const RUNS = {
    'let s = \'a"b"\'; while (/"/.test(s)) { s = s.replace(/"/, "") } console.log(s)': 'ab',
    'let s = "a)b)"; while (/\\)/.test(s)) { s = s.replace(")", "") } console.log(s)': 'ab',
    'let s = "((x"; while (/[(]/.test(s)) s = s.slice(1); console.log(s)': 'x',
    'let i = 0; while (i < 3 // stop at 3 :)\n) i++; console.log(i)': '3',
    'let n = 0; for (let i = 0; // it\'s the counter\n i < 3 // (three)\n; i++) n++; console.log(n)': '3',
    'const o = { for: (n) => n + 1 }; console.log(o.for(1), 8 / 2 / 2)': '2 2',
  };
  await open(page, { hash: 'js' });
  for (const [code, out] of Object.entries(RUNS)) {
    await type(page, 'js', code);
    await expect(con(page), code).toHaveText(out);
  }
});
