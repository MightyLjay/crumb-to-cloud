// Shared by the tests: a headless browser, offline Three.js, and layout checks.
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const page = pathToFileURL(process.env.LAB_PAGE || join(root, 'index.html')).href; // run.mjs tests a copy, so the page can be rebuilt meanwhile
export const out = join(root, 'tests', 'out');
mkdirSync(out, { recursive: true });
const three = join(root, 'node_modules', 'three');
if (!existsSync(three)) { console.error('Run "npm install" first (needs node_modules/three).'); process.exit(1); }

export const errors = [];
export const step = m => console.log('  ' + m);
// Windows draws with the graphics card: three times as fast, and closer to what people use. LAB_GPU=0 draws in software, as elsewhere.
const gpu = process.platform === 'win32' && process.env.LAB_GPU !== '0';
export const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: [...(gpu ? ['--use-angle=d3d11', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist'],
});

// A copy of the page that lets a test look inside the running app, through window.lab.
export function inside(name) {
  const file = join(out, `${name}-inside.html`), html = readFileSync(fileURLToPath(page), 'utf8'), at = 'const ro=new ResizeObserver(resize);ro.observe(stage);';
  if (html.split(at).length !== 2) throw new Error('the place to look inside is gone');
  writeFileSync(file, html.replace(at, at + 'window.lab={get cur(){return cur},get sel(){return sel},get ls(){return ls},get size(){return [W,H]},cam,ctl,R,THREE,MESH,compile,get partAt(){return partAt},tick,G,get wordsIn(){return wordsIn},run:i=>runExp(i),auto:v=>setAuto(v),pick:id=>select(id),get letters(){return P.filter(p=>p.on).length},get bd(){return bd},tasks:{go:(i,kind)=>goLesson(i,stepsOf(LESSONS[i]).findIndex(x=>x[0]===kind)),knobs:()=>LESSONS[ls.i].knobs,set:setKnob,down:id=>hand.down(id),traffic:v=>setTraffic(v),step:secs=>{for(let i=0;i<secs*10;i++){tick(cur,.1);checkTasks(.1)}}}};'));
  return pathToFileURL(file).href;
}

// The app is bright whatever the computer is set to, so colorScheme: 'dark' here also presses its dark button.
// same: open a second tab in that context instead of a fresh browser. url: another page than the normal one.
export async function open(ctxOpts, hash, tag, same, url = page) {
  const ctx = same || await browser.newContext(ctxOpts);
  if (!same && ctxOpts?.colorScheme === 'dark') await ctx.addInitScript(() => { try { localStorage.getItem('sal-theme') || localStorage.setItem('sal-theme', 'dark'); } catch { /* no storage */ } });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errors.push(`[${tag}] ${e.message}${(/\.html:\d+/.exec(e.stack) || [''])[0].replace(/.*:/, ' at line ')}`));
  await pg.route('**/*', r => {
    const u = r.request().url();
    if (u.includes('three.min.js')) return r.fulfill({ path: join(three, 'build', 'three.min.js'), contentType: 'application/javascript' });
    if (u.includes('OrbitControls')) return r.fulfill({ path: join(three, 'examples', 'js', 'controls', 'OrbitControls.js'), contentType: 'application/javascript' });
    if (u.startsWith('file:')) return r.continue();
    return r.abort(); // fonts etc.: not needed for the test
  });
  await pg.goto(url + hash);
  await pg.waitForSelector('#gl canvas', { timeout: 15000 });
  await pg.waitForTimeout(1500);
  if (await pg.evaluate(() => document.body.classList.contains('loading'))) errors.push(`[${tag}] the app didn’t start, so nothing was tested`);
  return { ctx, pg };
}

export async function hudOk(pg, tag) {
  const t = await pg.innerText('#hud');
  if (/NaN|undefined|Infinity/.test(t)) errors.push(`[${tag}] bad HUD: ${t.replace(/\n/g, ' | ')}`);
  return t.replace(/\n/g, ' | ');
}

// Waits until the camera and the labels have stopped moving. On a busy computer that can take a while.
export async function still(pg, tag, limit = 12000) {
  const at = () => pg.evaluate(() => [...document.querySelectorAll('.nl')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.bottom)]; }));
  const end = Date.now() + limit;
  for (let old = await at(); ;) {
    await pg.waitForTimeout(160); const now = await at();
    if (now.length === old.length && now.every((p, i) => Math.abs(p[0] - old[i][0]) < 2 && Math.abs(p[1] - old[i][1]) < 2)) return;
    if (Date.now() > end) { errors.push(`[${tag}] the labels never stop moving`); return; }
    old = now;
  }
}

// Labels must not cover each other or run off the sides of the stage.
export async function labelsOk(pg, tag) {
  await still(pg, tag);
  const bad = await pg.evaluate(() => {
    const stage = document.getElementById('stage').getBoundingClientRect(), hud = document.getElementById('hud').getBoundingClientRect(), sky = document.getElementById('sky').getBoundingClientRect(), out = [];
    const L = [...document.querySelectorAll('.nl')].map(e => ({ t: e.firstChild.textContent, r: e.getBoundingClientRect() }));
    L.forEach((a, i) => {
      if (a.r.left < stage.left - 1 || a.r.right > stage.right + 1) out.push(`"${a.t}" is cut off`);
      if (a.r.left < hud.right - 2 && a.r.right > hud.left && a.r.top < hud.bottom - 2 && a.r.bottom > hud.top) out.push(`"${a.t}" is under the stats box`);
      if (a.r.left < sky.right - 2 && a.r.right > sky.left && a.r.top < sky.bottom - 2 && a.r.bottom > sky.top) out.push(`"${a.t}" is under the button for dark colours`);
      for (const b of L.slice(i + 1)) if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 2) out.push(`"${a.t}" overlaps "${b.t}"`);
    });
    return out;
  });
  bad.forEach(m => errors.push(`[${tag}] label ${m}`));
}

export async function finish() {
  await browser.close();
  if (errors.length) { console.error('\nFAILED:\n' + errors.join('\n')); process.exit(1); }
  console.log(`\nAll checks passed. Screenshots in ${out}`);
}
