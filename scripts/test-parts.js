// Runs the tests that came with the three original projects, on the copies in parts/.
//   npm run test:parts              all of them (about 35 minutes)
//   npm run test:parts -- town      only one: shop, kitchen-page, kitchen-model or town
// Every lane writes its results in its own folder: two Playwright runs that share one delete each other's files.
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), out = `${root}tests/out/`;
const LANES = {
  shop: ['parts/build', 'npm test'],
  'kitchen-page': ['parts/inside', `npx playwright test --project=page --workers=3 --output="${out}pw-page"`],
  'kitchen-model': ['parts/inside', `npx playwright test --project=model --output="${out}pw-model"`],
  town: ['parts/rush', 'npm test'],
};
const asked = process.argv.slice(2), names = asked.length ? asked : Object.keys(LANES);
const unknown = names.filter((n) => !LANES[n]);
if (unknown.length) throw new Error(`Unknown: ${unknown}. Choose from ${Object.keys(LANES).join(', ')}`);
mkdirSync(out, { recursive: true });

const run = (name) => new Promise((done) => {
  const [folder, command] = LANES[name], began = Date.now(), log = createWriteStream(`${out}parts-${name}.log`);
  const job = spawn(command, { cwd: `${root}${folder}`, shell: true });
  job.stdout.pipe(log, { end: false });
  job.stderr.pipe(log, { end: false });
  job.on('close', (code) => {
    log.end();
    console.log(`${code ? 'FAILED' : 'ok    '} ${name}, ${Math.round((Date.now() - began) / 1000)} s${code ? `: see tests/out/parts-${name}.log` : ''}`);
    done(code);
  });
});
// Two at a time: these tests draw 3D without a graphics card, and more would make them time out
const line = [...names], codes = [];
await Promise.all([0, 1].map(async () => { while (line.length) codes.push(await run(line.shift())); }));
process.exitCode = codes.some(Boolean) ? 1 : 0;
