// npm test: one browser for the whole run, because starting and closing one per file took longer than many of the tests.
// npm test -- tests/sql.test.js runs one file.
const { spawn } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const { launch, close } = require('./helpers');
(async () => {
  const picked = process.argv.slice(2), files = picked.length ? picked : fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).map(f => path.join(__dirname, f));
  const own = await launch();
  const tests = spawn(process.execPath, ['--test', '--test-concurrency=3', '--test-timeout=90000', ...files], { stdio: 'inherit', env: { ...process.env, COURSE_BROWSER: own.wsEndpoint() } });
  const code = await new Promise(ok => tests.on('exit', c => ok(c ?? 1)));
  await close(own); process.exit(code);
})();
