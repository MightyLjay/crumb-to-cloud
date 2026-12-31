// Copies the three parts the way this site shows them, together with their own tests, to a folder for temporary files.
// Not to a folder in here: Windows stops at 260 letters, and some tests make files with long names.
// So their tests can say whether the shared look and the shared story broke anything.
import { cpSync, existsSync, lstatSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PLACES, source } from './parts.js';
import { retell } from './retell.js';

const NEW_TITLES = [['Web stack, zero to hero', 'Open the kitchen'], ['Web development, from zero to hero', 'Build the shop, from zero to hero'], ['System architecture lab', 'Grow the town']];
const swap = (file, ...changes) => {
  let text = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  for (const [from, to] of changes) {
    if (!text.includes(from)) throw new Error(`${file}: cannot find ${from}`);
    text = text.replaceAll(from, to);
  }
  writeFileSync(file, text);
};

export function dressed(root, places = Object.keys(PLACES)) {
  const dist = join(root, 'dist'), out = join(tmpdir(), 'crumb-dressed');
  if (!existsSync(join(dist, 'look/shop.css'))) throw new Error('Run "npm run build" first');
  for (const place of places) {
    const { folder, files } = PLACES[place];
    const from = join(root, folder), to = join(out, place), link = join(to, 'node_modules');
    if (lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink()) unlinkSync(link); // only the link, never what it points at
    if (existsSync(link)) throw new Error(`${link} is still there`);
    rmSync(to, { force: true, recursive: true });
    cpSync(from, to, { recursive: true, filter: (f) => !/[\\/](node_modules|test-results|docs)$|[\\/]tests[\\/]out$/.test(f) });
    symlinkSync(join(from, 'node_modules'), link, 'junction');
    for (const file of files) writeFileSync(join(to, file), source(root, place, file));
    const beside = place === 'town' ? join(to, 'tests') : to; // the town's tests open a copy of the page in tests/out
    for (const extra of ['look', 'lib', 'way-back.js', 'icon.svg', 'icon.png']) cpSync(join(dist, extra), join(beside, extra), { recursive: true });
    // The tests know the lamps and mugs too
    const tests = join(to, 'tests');
    for (const file of readdirSync(tests)) if (statSync(join(tests, file)).isFile() && /\.m?js$/.test(file)) writeFileSync(join(tests, file), NEW_TITLES.reduce((text, [was, is]) => text.replaceAll(was, is), retell(place, readFileSync(join(tests, file), 'utf8'), false)));
  }
  // Changed on purpose, so the tests hear about it: no host page and no font server any more, other names in the alphabet, other colours
  if (places.includes('kitchen')) {
    // The kitchen's tests answer every request themselves: they need the new files as well
    swap(join(out, 'kitchen/tests/app.js'),
      ["'three.min.js': 'node_modules/three/build/three.min.js'", "'three-0147.js': 'lib/three-0147.js'"],
      ["'OrbitControls.js': 'node_modules/three/examples/js/controls/OrbitControls.js'", "'orbit-0147.js': 'lib/orbit-0147.js'"],
      ["const START = 'else start(H&&H.data||{});';", "const START = '\\nstart({});';"],
      ["else addEventListener('load', () => setTimeout(start, 100));", "\\naddEventListener('load', () => setTimeout(start, 100));"],
      ["    if (url.startsWith(URL)) return", "    const own = /\\/((?:look|way-back|icon)[\\w./-]*)$/.exec(url)?.[1];\n    if (own) return route.fulfill({ contentType: own.endsWith('.css') ? 'text/css' : own.endsWith('.js') ? 'text/javascript' : own.endsWith('.svg') ? 'image/svg+xml' : 'font/woff2', body: fs.readFileSync(path.join(ROOT, own)) });\n    if (url.startsWith(URL) && !url.includes('/lib/')) return"]);
    swap(join(out, 'kitchen/tests/backup.spec.js'), ["test.describe('inside a host that saves files for the page'", "test.describe.skip('inside a host that saves files for the page'"]);
    swap(join(out, 'kitchen/tests/startup.model.spec.js'), ["test('a library that was changed on its host", "test.skip('a library that was changed on its host"]); // it is our own file now
    swap(join(out, 'kitchen/tests/demos.spec.js'), ["['none', 'name ASC', 3, ['Cheese roll', 'Seed roll', 'Plum cake']]", "['none', 'name ASC', 3, ['Cheese roll', 'Corn loaf', 'Honey cake']]"]);
  }
  if (places.includes('shop')) {
    swap(join(out, 'shop/tests/helpers.js'), ["    const page = await ctx.newPage(), problems", "    if (offline) await ctx.route(/\\/(lib|look)\\//, r => r.abort());\n    const page = await ctx.newPage(), problems"]);
    swap(join(out, 'shop/tests/trouble.test.js'), ["test('a slow font server", "test.skip('a slow font server"], ["quiz: 'rgb(23, 20, 28)'", "quiz: 'rgb(111, 131, 141)'"], ["level5: 'rgb(35, 38, 43)'", "level5: 'rgb(18, 48, 58)'"],
      ["  await p.addInitScript(() => { delete Element.prototype.checkVisibility; });", "  await p.context().route(/look\\/shop\\.css/, async r => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replaceAll('light-dark(', 'unknown-function(') }); });\n  await p.addInitScript(() => { delete Element.prototype.checkVisibility; });"]);
  }
  if (places.includes('town')) {
    // The town's tests first check that the page was built from its source: that is about the original
    swap(join(out, 'town/tests/run.mjs'), ["const first = await Promise.all([run('build', ['scripts/build.mjs', '--check']), run('lint', ['scripts/lint.mjs'])]);", 'const first = [];']);
    // Its 3D library came from another site. It is a file of this site now, so "no connection" has to block that file too
    swap(join(out, 'town/tests/polish.test.mjs'), ["await pg.route(/^http/, r => r.abort());", "await pg.route(/^http|\\/lib\\//, r => r.abort());"]);
  }
  return out;
}
