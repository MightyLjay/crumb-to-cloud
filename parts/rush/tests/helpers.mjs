// Shared by the tests: a headless browser, offline Three.js, and layout checks.
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync, existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const page = pathToFileURL(process.env.LAB_PAGE || join(root, 'index.html')).href; // run.mjs tests a copy, so the page can be rebuilt meanwhile
export const out = join(root, 'tests', 'out');
mkdirSync(out, { recursive: true });
const three = join(root, 'node_modules', 'three');
if (!existsSync(three)) { console.error('Run "npm install" first (needs node_modules/three).'); process.exit(1); }

export const errors = [], SYSTEMS = ['web', 'tail', 'server', 'scale', 'streaming', 'chat', 'rides', 'k8s'];
export const step = m => console.log('  ' + m);
// Windows draws with the graphics card: three times as fast, and closer to what people use. LAB_GPU=0 draws in software, as elsewhere.
const gpu = process.platform === 'win32' && process.env.LAB_GPU !== '0';
export const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: [...(gpu ? ['--use-angle=d3d11', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist'],
});

// A copy of the page that lets a test look inside the running app, through window.lab. Every run has its own, so two of them can go at the same time. It’s removed at the end.
export function inside(name) {
  const file = join(out, `${name}-${process.pid}-inside.html`), html = readFileSync(fileURLToPath(page), 'utf8'), at = 'const ro=new ResizeObserver(resize);ro.observe(stage);';
  if (html.split(at).length !== 2) throw new Error('the place to look inside is gone');
  writeFileSync(file, html.replace(at, at + 'window.lab={get cur(){return cur},get sel(){return sel},get ls(){return ls},get size(){return [W,H]},cam,ctl,R,THREE,MESH,compile,get partAt(){return partAt},tick,G,get wordsIn(){return wordsIn},run:i=>runExp(i),auto:v=>setAuto(v),pick:id=>select(id),get letters(){return P.filter(p=>p.on).length},get bd(){return bd},tasks:{go:(i,kind)=>goLesson(i,stepsOf(LESSONS[i]).findIndex(x=>x[0]===kind)),knobs:()=>LESSONS[ls.i].knobs,set:setKnob,down:id=>hand.down(id),traffic:v=>setTraffic(v),step:secs=>{for(let i=0;i<secs*10;i++){tick(cur,.1);checkTasks(.1)}}}};'));
  process.on('exit', () => rmSync(file, { force: true })); return pathToFileURL(file).href;
}

// The ways to a place all lead through the menu. A test only says where it wants to go: selectOption('#ls', '3') for a lesson, '#bs' for a challenge, '#sc' for a system,
// a click on [data-m="learn"] (or build, explore) for where you were last in there, on [data-st] or [data-p] for a part of the lesson, and on #sky for the dark colours.
function byMenu(pg) {
  const click = pg.click.bind(pg), select = pg.selectOption.bind(pg), menu = async sel => { await click('#menu'); await click('#nav ' + sel); };
  const has = sel => pg.evaluate(s => !!document.querySelector(s), sel);
  pg.selectOption = async (sel, v, o) => {
    const k = { '#ls': 'ls', '#bs': 'bs', '#sc': 'sc' }[sel]; if (!k) return select(sel, v, o);
    await click('#menu'); if (k === 'ls' && await has(`#nav .tile.on[data-ls="${v}"]`)) return click('#nav [data-st="0"]');
    if (k !== 'ls' && await has(`#nav .tile.on[data-${k}="${v}"]`)) return click('#nx');
    await click(`#nav [data-${k}="${v}"]`); if (k === 'ls' && !await has('body.learn.calm')) await menu('[data-st="0"]');
  };
  pg.click = async (sel, o) => {
    const m = /^(?:#mode )?\[data-m="(learn|build|explore)"\]$/.exec(sel);
    if (m) { if (!await has({ learn: 'body.learn', build: 'body.build', explore: 'body:not(.learn,.build)' }[m[1]])) await menu(`[data-sec="${m[1]}"] .tile.last`); return; }
    if (/^\[data-(st|p)="\w+"\]$/.test(sel) && await has('body.learn.calm')) return menu(sel);
    if (sel === '#sky') { await menu('#sky'); return click('#nx'); }
    return click(sel, o);
  };
  return pg;
}

// A wait takes as long as it says, and at least that long for the app too. On a busy computer few pictures are drawn, and each one moves the model by a tenth of a second at most,
// so after two real seconds it may have gone on for half a second only. SLOW=6 makes the pages six times slower, to check that a test can take it.
function patient(pg) {
  const wait = pg.waitForTimeout.bind(pg);
  const drawn = ms => new Promise(done => { let t = 0, n = 0, last = performance.now(); const f = now => { t += Math.min(100, Math.max(0, now - last)); last = now; if (t >= ms && ++n > 3) done(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
  pg.waitForTimeout = ms => Promise.all([wait(ms), ms < 100 ? null : Promise.race([pg.evaluate(drawn, ms - 50).catch(() => {}), wait(ms * 8 + 3000)])]);
  return pg;
}

// The app is bright whatever the computer is set to, so colorScheme: 'dark' here also presses its dark button.
// same: open a second tab in that context instead of a fresh browser. url: another page than the normal one.
// Explore and Build open in the view with all the details, unless ctxOpts says simple: true. Lessons always start with their story.
export async function open({ simple, ...ctxOpts } = {}, hash, tag, same, url = page) {
  const ctx = same || await browser.newContext(ctxOpts);
  if (!same && !simple) await ctx.addInitScript(() => { try { localStorage.getItem('sal-more') || localStorage.setItem('sal-more', '1'); } catch { /* no storage */ } });
  if (!same && ctxOpts?.colorScheme === 'dark') await ctx.addInitScript(() => { try { localStorage.getItem('sal-theme') || localStorage.setItem('sal-theme', 'dark'); } catch { /* no storage */ } });
  const pg = patient(byMenu(await ctx.newPage()));
  if (process.env.SLOW) await (await ctx.newCDPSession(pg)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.SLOW });
  pg.on('pageerror', e => errors.push(`[${tag}] ${e.message}${(/\.html:\d+/.exec(e.stack) || [''])[0].replace(/.*:/, ' at line ')}`));
  await pg.route('**/*', r => {
    const u = r.request().url();
    if (u.includes('three.min.js')) return r.fulfill({ path: join(three, 'build', 'three.min.js'), contentType: 'application/javascript' });
    if (u.includes('OrbitControls')) return r.fulfill({ path: join(three, 'examples', 'js', 'controls', 'OrbitControls.js'), contentType: 'application/javascript' });
    if (u.startsWith('file:')) return r.continue();
    if (process.env.FONT && /fonts\.(googleapis|gstatic)\.com/.test(r.request().url())) return r.continue(); // FONT=1: with the real font, which is a little wider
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
  const look = () => pg.evaluate(() => {
    const stage = document.getElementById('stage').getBoundingClientRect(), tops = ['hud', 'menu', 'more', 'meter', 'crumbs', 'lg', 'strip'].map(id => [id, document.getElementById(id).getBoundingClientRect()]).filter(([, r]) => r.width > 0), out = [];
    const L = [...document.querySelectorAll('.nl')].map(e => ({ t: e.firstChild.textContent, r: e.getBoundingClientRect() }));
    L.forEach((a, i) => {
      if (a.r.left < stage.left - 1 || a.r.right > stage.right + 1) out.push(`"${a.t}" is cut off`);
      for (const [id, t] of tops) if (a.r.left < t.right - 2 && a.r.right > t.left + 2 && a.r.top < t.bottom - 2 && a.r.bottom > t.top + 2) out.push(`"${a.t}" is under #${id}`);
      for (const b of L.slice(i + 1)) if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 2) out.push(`"${a.t}" overlaps "${b.t}"`);
    });
    return out;
  });
  let bad = await look(); if (bad.length) { await pg.waitForTimeout(450); bad = await look(); } // names are arranged again a moment after the picture stops
  bad.forEach(m => errors.push(`[${tag}] label ${m}`));
}

export async function finish() {
  await browser.close();
  if (errors.length) { console.error('\nFAILED:\n' + errors.join('\n')); process.exit(1); }
  console.log(`\nAll checks passed. Screenshots in ${out}`);
}
