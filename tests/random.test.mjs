// Presses random things on random screens, as a curious or impatient learner would, and watches for errors, broken numbers, empty panels and a page that slides away.
// It found a button that did nothing in one of the modes. The same seed presses the same things, as far as the timing allows. More: SEEDS=21,22,23 SECS=100
import { open, inside, errors, step, finish } from './helpers.mjs';

const need = (ok, what) => { if (!ok) errors.push(what); };
const START = ['#lesson-1', '#lesson-9', '#build', '#build-5', '#web', '#k8s', '#lesson-10-change', '#chat', '#lesson-12-write', '#streaming', '#build-3', '#server', '#lesson-6-change', '#rides', '#scale', '#lesson-11-code', '#tail'];
const TYPED = ['return 1', 'const x = ;', '', 'while(true){}', '<b>hi</b>'], KEYS = ['Escape', 'Tab', 'Enter', 'ArrowRight', '+', ' '];
const seeds = (process.env.SEEDS || '1,2,8,9').split(',').map(Number), secs = +process.env.SECS || 30;

// What can be pressed right now? Marks one of them.
const choose = k => {
  const dialog = document.querySelector('dialog[open]');
  const shown = e => { const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2 || e.disabled || getComputedStyle(e).visibility === 'hidden' || dialog && !dialog.contains(e)) return false; if (e.closest('#panel')) return true; const h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!h && (h === e || e.contains(h)); };
  const all = [...document.querySelectorAll('button, summary, select, input[type=range], input[type=text], textarea')].filter(shown); document.querySelectorAll('[data-rnd]').forEach(x => x.removeAttribute('data-rnd')); if (!all.length) return null;
  const e = all[k % all.length]; e.setAttribute('data-rnd', ''); return { tag: e.tagName, name: e.id || (e.getAttribute('aria-label') || e.innerText || '').slice(0, 30).replace(/\n/g, ' ') };
};
// What is wrong on the screen or in the model?
const wrong = () => {
  const o = [], app = document.getElementById('app'), panel = document.getElementById('panel'), words = document.body.cloneNode(true), { cur } = window.lab;
  words.querySelectorAll('pre, code, textarea, script, style, select, .code').forEach(x => x.remove()); const m = /.{0,40}\b(undefined|NaN|Infinity|null)\b.{0,30}|\[object/.exec(words.textContent); if (m) o.push(`the text “${m[0].trim()}”`);
  if (app.scrollLeft || app.scrollTop || document.documentElement.scrollWidth > innerWidth) o.push('the page slid away');
  if (getComputedStyle(panel).visibility !== 'hidden' && document.getElementById('pbody').innerText.trim().length < 10) o.push('an empty panel');
  for (const n of cur.nodes) for (const k of ['in', 'served', 'util', 'E']) if (n[k] != null && !(n[k] >= 0)) o.push(`${n.name}: ${k} is ${n[k]}`);
  if (!(cur.err >= 0 && cur.err <= 1)) o.push(`the share of errors is ${cur.err}`); return o;
};

async function run(seed) {
  const phone = seed % 2 === 0, name = 'random' + seed, url = inside(name), at = START[seed % START.length]; let r = seed * 7919, presses = 0;
  const rnd = n => { r = (r * 1103515245 + 12345) & 0x7fffffff; return Math.floor(r / 65536) % n; };
  const { ctx, pg } = await open({ simple: seed % 3 !== 1, ...(phone ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 } }) }, at, name, null, url);
  const last = [], seen = new Set(), end = Date.now() + secs * 1000, ready = () => pg.evaluate(() => !!window.lab).catch(() => false);
  pg.on('pageerror', e => need(false, `[${name}] an error after ${last.slice(-6).join(' > ')}: ${e.message}`));
  while (Date.now() < end) {
    const it = await pg.evaluate(choose, rnd(1e5)); if (!it) { need(false, `[${name}] nothing left to press after ${last.slice(-6).join(' > ')}`); break; }
    last.push(it.name); presses++; const e = pg.locator('[data-rnd]').first();
    try {
      if (it.tag === 'SELECT') await e.selectOption({ index: rnd(await e.locator('option').count()) }, { timeout: 1500 });
      else if (it.tag === 'INPUT') await e.evaluate((x, k) => { x.value = x.type === 'range' ? k % 1001 : 'x'; x.dispatchEvent(new Event('input', { bubbles: true })); }, rnd(5000));
      else if (it.tag === 'TEXTAREA') await e.fill(TYPED[rnd(TYPED.length)], { timeout: 1500 });
      else await e.click({ timeout: 1500, noWaitAfter: true });
    } catch (x) { if (!/Timeout|detached|not attached|did not find some options/.test(x.message)) throw x; } // it was redrawn, moved or covered in the meantime
    if (rnd(12) === 0) await pg.keyboard.press(KEYS[rnd(KEYS.length)]);
    if (rnd(40) === 0) { await pg.goBack({ timeout: 2000 }).catch(() => {}); if (!await ready()) { await pg.goto(url + START[rnd(START.length)]); await pg.waitForTimeout(900); } }
    if (rnd(60) === 0) { await pg.reload(); await pg.waitForTimeout(900); }
    await pg.waitForTimeout([0, 60, 400][rnd(3)]);
    for (const x of await pg.evaluate(wrong)) if (!seen.has(x)) { seen.add(x); need(false, `[${name}] ${x}, after ${last.slice(-6).join(' > ')}`); }
  }
  need(presses > secs / 2, `[${name}] only ${presses} presses in ${secs} s`); await ctx.close(); step(`seed ${seed}, from ${at}${phone ? ' on a phone' : ''}${seed % 3 !== 1 ? ', in the simple view' : ''}: ${presses} presses`);
}

await Promise.all([0, 1].map(async i => { for (const s of seeds.filter((_, k) => k % 2 === i)) await run(s); }));
await finish();
