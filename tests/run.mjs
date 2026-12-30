// npm test: checks the build and the lint rules, then runs every *.test.mjs, a few at the same time.
// npm test -- lessons write   runs only the tests with these names.
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), only = process.argv.slice(2);
const run = (name, args) => new Promise(done => {
  const t = Date.now(), p = spawn(process.execPath, args, { cwd: join(here, '..') }); let out = '';
  p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
  p.on('close', code => { console.log(`\n== ${name}: ${code ? 'FAILED' : 'ok'}, ${Math.round((Date.now() - t) / 1000)} s\n${out.trimEnd()}`); done(code); });
});
const first = await Promise.all([run('build', ['scripts/build.mjs', '--check']), run('lint', ['scripts/lint.mjs'])]);
if (first.some(Boolean)) process.exit(1);
mkdirSync(join(here, 'out'), { recursive: true });
process.env.LAB_PAGE = join(here, 'out', 'page.html'); copyFileSync(join(here, '..', 'index.html'), process.env.LAB_PAGE);
const files = readdirSync(here).filter(f => f.endsWith('.test.mjs') && (!only.length || only.some(o => f.startsWith(o))));
if (!files.length) { console.error('No test with that name'); process.exit(1); }
// The longest ones go first, so none of them starts when the rest is nearly done.
const LONG = ['story', 'simple', 'reach', 'polish', 'truth'], rank = f => (LONG.indexOf(f.split('.')[0]) + 1) || 9;
files.sort((a, b) => rank(a) - rank(b));
// Every test draws 3D, so running them all at once would only slow them down.
let failed = 0; const queue = [...files], lanes = Math.max(1, Math.min(3, Math.floor(availableParallelism() / 4)));
await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) { const f = queue.shift(); if (await run(f, [join('tests', f)])) failed++; } }));
console.log(failed ? `\n${failed} of ${files.length} test files failed` : `\nAll ${files.length} test files passed`);
process.exit(failed ? 1 : 0);
