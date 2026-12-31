// The code a learner copies from the page has to work on a fresh computer, so run it for real.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync, spawnSync } = require('node:child_process');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), plain = s => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const samples = [...html.matchAll(/<pre data-l="(\w+)">([\s\S]*?)<\/pre>/g)].map(m => ({ lang: m[1], code: plain(m[2]) }));
const folder = t => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'course-')); t.after(() => fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 })); return d; };

test('the Git lesson works from an empty folder to an uploaded project', { skip: spawnSync('git', ['--version']).status !== 0 && 'git is not installed' }, t => {
  const dir = folder(t), work = path.join(dir, 'crumb'), hub = path.join(dir, 'hub.git'), config = path.join(dir, 'config'); fs.mkdirSync(work); fs.writeFileSync(config, '');
  const env = { ...process.env, GIT_CONFIG_GLOBAL: config, GIT_CONFIG_SYSTEM: config }; for (const k of Object.keys(env)) if (/^GIT_(AUTHOR|COMMITTER|DIR|WORK_TREE|INDEX)/.test(k)) delete env[k];
  const git = line => execFileSync('git', [...line.matchAll(/"([^"]*)"|(\S+)/g)].slice(1).map(m => m[1] ?? m[2]), { cwd: work, env, stdio: 'pipe' }).toString();
  git(`git init --bare "${hub}"`); fs.writeFileSync(path.join(work, 'index.html'), '<h1>Fresh bread</h1>');
  const setup = [...html.matchAll(/<code>(git config [^<]+)<\/code>/g)].map(m => plain(m[1])); assert.equal(setup.length, 2); setup.forEach(git);
  const lines = samples.filter(s => s.lang === 'sh' && s.code.startsWith('git')).flatMap(s => s.code.split('\n')); assert.ok(lines.length >= 10);
  for (const line of lines) {
    if (line.startsWith('#')) { assert.match(line, /change a file/); fs.writeFileSync(path.join(work, 'basket.js'), 'let count = 0;'); continue; }
    git(line.replace(/\s+#.*/, '').replace(/https:\S+/, `"${hub}"`));
  }
  assert.deepEqual(git(`git -C "${hub}" log --format=%s main`).trim().split('\n'), ['Add basket', 'Add bread list']);
});

test('the Express sample answers with the breads when run the way the page says', t => {
  const dir = folder(t), lib = path.join(dir, 'node_modules', 'express'); fs.mkdirSync(lib, { recursive: true });
  const [, file] = html.match(/data-n="JavaScript" data-run="([^|]+)\|/);
  fs.writeFileSync(path.join(dir, 'package.json'), '{ "type": "commonjs" }');                                   // what npm init writes today
  fs.writeFileSync(path.join(lib, 'index.js'), 'module.exports = () => { const r = {}; return { get: (p, f) => r[p] = f, listen: n => r["/api/breads"]({}, { json: d => console.log(n, JSON.stringify(d)) }) }; };');
  fs.writeFileSync(path.join(dir, file), samples.find(s => s.code.startsWith('import express')).code);
  assert.equal(execFileSync(process.execPath, [file], { cwd: dir }).toString().trim(), '3000 [{"id":1,"name":"Sourdough","price":5.5}]');
});

test('every server language says how to start it', () => {
  const runs = [...html.matchAll(/role="tabpanel" data-n="(\w+)"( data-run="([^"]+)")?/g)]; assert.equal(runs.length, 4);
  for (const [, name, , run] of runs) { const [file, ...cmds] = (run || '').split('|'); assert.ok(file && cmds.length, name); assert.ok(name === 'Python' ? file === 'app.py' : cmds.at(-1).includes(file), name); }
});
