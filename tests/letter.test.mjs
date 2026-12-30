// The big letter carries a few words with it. Where it stops, they cover no name of a part, and nothing covers them: in every step of the code, and on every trip in a story.
// ONLY=code,story picks parts of it.
import { open, inside, errors, step, finish } from './helpers.mjs';

const url = inside('letter'), touch = { hasTouch: true, isMobile: true }, only = process.env.ONLY, on = (name, f) => only && !only.split(',').includes(name) ? null : f();
const VIEWS = { phone: { viewport: { width: 390, height: 844 }, ...touch }, mini: { viewport: { width: 375, height: 553 }, ...touch }, low: { viewport: { width: 734, height: 310 }, ...touch }, laptop: { viewport: { width: 1180, height: 700 } } };
// How much of a name may be covered at most. On the two smallest screens long words can’t always keep clear of everything.
const MOST = { phone: .08, laptop: .08, mini: .3, low: .3 };

// Runs in the page, and looks at every picture. Each time the letter has stood still for a quarter of a second, with all the names in their places, it writes down what its words cover. Ends after `stops` places, when the letter comes back to one, or when there is none.
const watch = ([most, stops]) => new Promise(done => {
  const t = document.getElementById('tag'), seen = new Map(); let old = '', since = 0, same = 0, none = 0; const start = performance.now();
  const look = () => {
    const s = document.getElementById('gl').getBoundingClientRect(), q = t.getBoundingClientRect(), o = [], names = window.lab.cur.nodes.filter(n => !n.v.hid && n.v.el.style.visibility !== 'hidden').map(n => [n.name, n.v.el.getBoundingClientRect()]);
    const both = b => Math.max(0, Math.min(q.right, b.right) - Math.max(q.left, b.left)) * Math.max(0, Math.min(q.bottom, b.bottom) - Math.max(q.top, b.top));
    for (const [name, b] of names) { const k = both(b) / (b.width * b.height); if (k > most) o.push(`“${t.textContent}” covers ${Math.round(k * 100)}% of the name ${name}`); }
    if (q.left < s.left - 1 || q.right > s.right + 1 || q.top < s.top - 1 || q.bottom > s.bottom + 1) o.push(`“${t.textContent}” sticks out of the picture`);
    for (const c of [...document.getElementById('top').children, document.getElementById('meter'), document.getElementById('strip')]) { const b = c.getBoundingClientRect(); if (b.width > 1 && c.id !== 'h1' && both(b) > 20) o.push(`“${t.textContent}” lies on #${c.id}`); }
    return [t.textContent + [q, ...names.map(n => n[1])].map(b => [b.left, b.top].map(Math.round)).join(' '), o];
  };
  const frame = now => {
    const end = () => done([...seen.values()]); if (now - start > 30000) return end();
    if (t.hidden) { if (++none > 8) return end(); } else { none = 0; const [at, o] = look(); if (at !== old) { old = at; since = now; same = 0; } else if (++same > 3 && now - since > 250 && since) { if (seen.has(at)) return end(); seen.set(at, o); since = 0; if (seen.size === stops) return end(); } }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
});

async function code(name, lessons) {
  const { ctx, pg } = await open({ ...VIEWS[name], simple: true }, `#lesson-${lessons[0]}-code`, name, null, url); let n = 0;
  for (const l of lessons) {
    await pg.evaluate(h => { location.hash = h; }, `#lesson-${l}-code`); await pg.waitForTimeout(900);
    for (;;) {
      const at = await pg.evaluate(() => window.lab.ls.step), seen = await pg.evaluate(watch, [MOST[name], 1]); for (const o of seen) { n++; o.forEach(m => errors.push(`[${name} lesson ${l}, step ${at + 1}] ${m}`)); }
      await pg.click('[data-nv="1"]'); await pg.waitForTimeout(200); if (await pg.evaluate(at => window.lab.ls.kind !== 'code' || window.lab.ls.step === at, at)) break;
    }
  }
  if (n < lessons.length * 5) errors.push(`[${name}] only ${n} letters seen in the code`); await ctx.close(); step(`${name}: ${n} letters in the code of lessons ${lessons.join(', ')}`);
}

async function story(name, lessons) {
  const { ctx, pg } = await open({ ...VIEWS[name], simple: true }, `#lesson-${lessons[0]}`, name, null, url); let n = 0;
  for (const l of lessons) {
    await pg.evaluate(h => { location.hash = h; }, `#lesson-${l}`); await pg.waitForTimeout(900);
    for (let beat = 0; beat < 12 && !await pg.locator('.ln.key').count(); beat++) {
      for (const o of await pg.evaluate(watch, [MOST[name], 9])) { n++; o.forEach(m => errors.push(`[${name} story ${l}, beat ${beat + 1}] ${m}`)); }
      const b = pg.locator('[data-ac],[data-nv="1"],[data-pk]:not([disabled])').first(); if (!await b.count()) break; await b.click(); await pg.waitForTimeout(700);
    }
  }
  if (n < lessons.length) errors.push(`[${name}] only ${n} letters seen in the stories`); await ctx.close(); step(`${name}: ${n} stops of the letter in the stories of lessons ${lessons.join(', ')}`);
}

await Promise.all([on('code', () => code('phone', [2, 4, 6, 10, 12])), on('code', () => code('mini', [1, 3, 6, 10])), on('code', async () => { await code('low', [2, 10]); await code('laptop', [10, 12]); }), on('story', () => story('phone', [3, 4, 6, 7])), on('story', () => story('mini', [6, 7, 10, 11]))]);
await finish();
