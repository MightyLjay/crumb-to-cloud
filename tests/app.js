// Serves index.html to the browser without a web server or network access.
// The 3D libraries come from node_modules and are the same bytes the CDNs send.
const fs = require('fs');
const path = require('path');
const { expect } = require('@playwright/test');

const ROOT = path.join(__dirname, '..');
const URL = 'http://localhost:4173/';
const KEY = 'webstack-v1';
const SLOW = Number(process.env.SLOW) || 1; // see playwright.config.js
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const LIBS = {
  'three.min.js': 'node_modules/three/build/three.min.js',
  'OrbitControls.js': 'node_modules/three/examples/js/controls/OrbitControls.js',
};
const SCRIPT = { contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } };

// The page keeps its code in a private block. Tests that check content need to
// read it, so this adds one line that shares the data before start-up.
const ANCHOR = '/* ---------- navigation ---------- */';
const HOOKS = 'window.__app={STOPS,ROOMS,DEEP,stageAt,CHK,LIFE,VIS,PRED,EV,VE,QE,QIX,J,TRY,HUE,WOOD,getP:()=>P,getCur:()=>cur,getSc:()=>sc};';

const START = 'else start(H&&H.data||{});';

function html({ hooks = false, slowStart = false } = {}) {
  let page = fs.readFileSync(process.env.PAGE || path.join(ROOT, 'index.html'), 'utf8'); // PAGE tests another copy
  if (slowStart) {
    if (page.split(START).length !== 2) throw new Error('The start-up line in index.html has changed');
    page = page.replace(START, () => "else addEventListener('load', () => setTimeout(start, 100));");
  }
  if (!hooks) return page;
  if (page.split(ANCHOR).length !== 2) throw new Error('The navigation comment in index.html has changed');
  return page.replace(ANCHOR, () => HOOKS + ANCHOR);
}

// options: hash, saved (what localStorage holds), hooks,
//   model: true loads the 3D libraries; 'late' answers after 1.5 s, 'hang' never, 'changed' with altered code,
//     or a promise to wait for
//   fonts: 'hang' never answers; otherwise the font host is unreachable
//   slowStart: the page starts after everything has loaded, as a host that shows it in a frame may do
//   world: true stays in the 3D world the page opens with; otherwise the test starts on the Notes
//   night: true starts in the night colours
//   webgl: false is a browser that cannot draw 3D
async function open(page, { hash = '', saved, hooks = false, model = false, fonts, slowStart, world = false, webgl = true, night = false } = {}) {
  if (night) saved = { ...saved, night: true };
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const url = route.request().url();
    if (url.startsWith(URL)) return route.fulfill({ contentType: 'text/html', body: html({ hooks, slowStart }) });
    if (fonts === 'hang' && url.includes('fonts.googleapis.com')) return;
    const lib = Object.keys(LIBS).find(name => url.endsWith(name));
    if (!model || !lib) return route.abort();
    if (model === 'hang') return;
    if (model === 'late') await new Promise(r => setTimeout(r, 1500));
    if (model.then) await model;
    return route.fulfill({ ...SCRIPT, body: read(LIBS[lib]) + (model === 'changed' ? '\nwindow.changed = true;' : '') }).catch(() => {});
  });
  if (!webgl) await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  if (saved !== undefined) {
    await page.addInitScript(([k, v]) => {
      if (window === window.top && !sessionStorage.getItem('seeded')) {
        localStorage.setItem(k, v);
        sessionStorage.setItem('seeded', '1');
      }
    }, [KEY, typeof saved === 'string' ? saved : JSON.stringify(saved)]);
  }
  // 'commit': a page that is still waiting for a slow host has not finished loading
  await page.goto(URL + (hash ? '#' + hash : ''), { waitUntil: 'commit' });
  await expect(page.locator('#ticks button')).toHaveCount(15);
  // Without working 3D the page goes to the Notes by itself.
  if (!world && webgl && model && model !== 'changed') await page.locator('#toNotes').click();
  if (!world) await expect(page.locator('html')).not.toHaveClass(/world/);
  return { errors };
}

const progress = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);

// Runs the automatic accessibility checker and returns what it finds.
const AXE = require.resolve('axe-core/axe.min.js');
async function axe(page) {
  if (!await page.evaluate(() => !!window.axe)) await page.addScriptTag({ path: AXE });
  const found = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'], resultTypes: ['violations'] }));
  return found.violations.flatMap(v => v.nodes.map(n => `${v.id}: ${n.target.join(' ')}`));
}

module.exports = { open, axe, progress, html, KEY, URL, SLOW };
