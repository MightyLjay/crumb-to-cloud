// Joins src/ into one self-contained page: index.html. No bundler and no packages, just the files in order.
// npm run build          write index.html
// npm run build -- --check   fail when index.html is not what src/ gives
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(root, 'src', f), 'utf8').replace(/\r\n/g, '\n').trimEnd();

const CSS = ['base', 'header', 'stage', 'dock', 'panel', 'build', 'waits', 'calm', 'parts', 'menu', 'contrast'].map(f => `css/${f}.css`);
// Data and helpers first. The app itself runs inside main(), so a missing 3D engine or an error can be reported.
const DATA = ['start', 'data/parts', 'data/systems', 'data/insides', 'data/lessons', 'data/sandbox', 'data/write', 'data/builder', 'data/stories', 'data/simple',
  ...['index', 'js', 'ts', 'py', 'java', 'kt', 'cs', 'go', 'php', 'rb', 'rs'].map(l => `data/languages/${l}`), 'data/servers', 'data/words', 'data/hooks'];
const APP = ['sim', 'scene', 'models', 'meshes', 'draw', 'camera', 'places', 'select', 'panel', 'waits', 'dock', 'learn', 'story', 'write', 'build', 'card', 'parts', 'menu', 'hud', 'packets', 'labels', 'loop', 'boot'].map(f => `app/${f}`);

// The script, plus the file and line each of its lines came from (the linter uses that).
export function script() {
  const lines = [], from = [];
  const add = (text, file) => text.split('\n').forEach((l, i) => { lines.push(l); from.push([file, i + 1]); });
  const file = f => add(read(`js/${f}.js`), `src/js/${f}.js`);
  add('{', 'scripts/build.mjs'); DATA.forEach(file);
  add('function main(){', 'scripts/build.mjs'); APP.forEach(file); add('}', 'scripts/build.mjs');
  file('run'); add('}', 'scripts/build.mjs');
  return { text: lines.join('\n'), from };
}
export function page() {
  const css = CSS.map(read).join('\n'), js = script().text;
  if (/<\/script/i.test(js)) throw new Error('"</script" inside the JavaScript would end it early');
  return read('page.html').replace('/* css */', () => css).replace('/* js */', () => js) + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = join(root, 'index.html'), html = page();
  if (process.argv.includes('--check')) {
    if (readFileSync(out, 'utf8').replace(/\r\n/g, '\n') !== html) { console.error('index.html is out of date: run "npm run build".'); process.exit(1); }
    console.log('index.html matches src/');
  } else { writeFileSync(out, html); console.log(`index.html: ${Math.round(html.length / 1024)} KB, ${html.split('\n').length - 1} lines`); }
}
