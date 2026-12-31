// guard() adds a check to every loop a learner writes. Valid programs must still do exactly the same, and endless ones must be stopped.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), from = app.indexOf('const guard = src =>');
const guard = vm.runInNewContext(app.slice(from, app.indexOf('\n};', from) + 3) + '\nguard');

const VALID = [
  'for (let i = 0; i < 3; i++) log(i)', 'for (let i = 0, n = 3; i < n; i++) { log(i); }', 'let i = 0; for (;;) { if (i++ > 3) break; log(i) }', 'let i = 0; while (i < 3) i++; log(i)', 'let i = 0; do { i++ } while (i < 5); log(i)', 'let i = 0; do i++; while (i < 5)\nlog(i)',
  'for (const x of [1, 2]) for (const y of [3, 4]) log(x * y)', 'for (const k in { a: 1, b: 2 }) log(k)', 'outer: for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) { if (j === 1) continue outer; log(i, j); } }',
  'const o = { while: 1, for: 2, if: 3 }; log(o.while, o.for)',
  'log("while (true) {")', "log('for (;;) {}')", 'log(`for (${1 + 1}; while (x)`)', 'log(`${[1, 2].map(x => { for (let i = 0; i < 2; i++) x += i; return x; })}`)', 'log(/while\\s*\\(/.test("while ("), /[/"(]/.test("("))', 'const a = 10, g = 2; log(a / g / 1, "x")', 'const s = "a/b"; log(s.split(/\\//).length) // while (',
  '/* for (;;) */ log(1)', 'for (let i = 0; /* c; */ i < 2; i++) log(i)', 'for (let i = 0; i < "a;b".length; i++) log(i)', 'for (let i = 0, f = () => { let k = 0; while (k < 2) k++; return k; }; i < f(); i++) log(i)', 'for (let i = (1, 0); i < [1, 2].length; i++) log(i)',
  'let n = 3; while (n --> 0) log(n)', 'let n = 3; while ((n = n - 1)) { log(n) }', 'const q = [1, 2, 3]; let x; while (x = q.shift()) log(x)', 'let i = 0; while (i < 3)\n{\n i++\n}\nlog(i)', 'for (var i = 0; i < 2; i++);\nlog(i)', 'for (let i = 5; i--;) log(i)', 'for (const [k, v] of Object.entries({ a: 1 })) { log(k, v) }', 'for (const { a } of [{ a: 1 }]) log(a)',
  'const f = function* () { let i = 0; while (true) { yield i++; } }; for (const x of f()) { if (x > 2) break; log(x); }', 'let i = 0; while (i < 2) { i++; switch (i) { case 1: continue; default: log(i) } }', 'const r = 4 / 2; const t = "/"; for (let i = 0; i < r; i++) log(t)', 'let i = 0; if (true) while (i < 2) i++; else i = 9; log(i)', 'let y = 1; const z = y++ / 2; log(z); for (const c of "ab") log(c)', 'const g = (a) => a / 2; log([4].map(g)[0] / 2); while (false);', 'x: while (true) { break x } log("out")', 'let s = 0; for (let i = 0; i < 1e5; i++) s += i; log(s)', 'const $for = 1, forward = () => 2, awhile = (n) => n; log($for, forward(), awhile (3))', 'log([1,2,3].filter(n => n % 2).map(n => n * 2).reduce((a, b) => a + b, 0))', 'const re = /a{2}/g; let m; while ((m = re.exec("aa aa"))) log(m.index)', 'if (/x/.test("x")) log(1); let k = 2; k /= 2; log(k)', 'let i = 0; while (i < 2) { const t = `a${i}b${`c${i}`}`; log(t); i++; }',
  'for (const x of [1, 2]) log(x)', 'for (const x of [1, 2]) if (x > 1) log(x); else log("small")', 'if (1) for (const x of [1]) log(x); else log("never")', 'if (0) for (const x of [1]) log(x); else log("yes")', 'for (const x of [1, 2]) // a note\n{ log(x) }',
  'for (const x of [1, 2])\n  for (const k in { a: 1 }) log(x, k)', 'const f = () => { for (const x of [1, 2]) return x; }; log(f())', 'for (const x of [1, 2, 3]) { if (x < 2) continue; log(x) }',
];
const run = code => { const out = []; vm.runInNewContext(code, { log: (...a) => out.push(a.join(' ')), _loop: () => true }, { timeout: 2000 }); return out; };
test('valid programs do the same with the guard', () => { for (const code of VALID) assert.deepEqual(run(guard(code)), run(code), code); });

const ENDLESS = ['while (true) {}', 'while (1);', 'for (;;) {}', 'do {} while (true)', 'let i = 0; while (i < 10) { i + 1 }', 'for (let i = 0; i < 10; i--) {}', 'for (let i = 0; ; i++) {}', 'for (let i = 0; true; i++);', 'let i = 0; while (i < 1) { for (;;) {} }', 'const a = [1]; for (const x of a) { a.push(x) }', 'const a = [1]; for (const x of a) a.push(x)', 'const a = [1]; for (const x of a)\n  if (x) a.push(x)', 'const a = [1]; if (a) for (const x of a) a.push(x); else a.pop()'];
test('programs without an end are stopped', () => {
  for (const code of ENDLESS) { let n = 0; assert.throws(() => vm.runInNewContext(guard(code), { _loop: () => { if (++n > 50) throw new Error('stopped'); return true; } }, { timeout: 1000 }), /stopped/, code); }
});
