// Every part of every lesson fits: phones, a phone on its side, and the dark theme.
import { join } from 'node:path';
import { open, inside, labelsOk, errors, step, finish, out } from './helpers.mjs';

const VIEWS = [['phone', { viewport: { width: 390, height: 760 }, hasTouch: true }], ['small phone', { viewport: { width: 360, height: 640 }, hasTouch: true }], ['phone in a browser', { viewport: { width: 390, height: 664 }, hasTouch: true }], ['very small phone', { viewport: { width: 375, height: 553 }, hasTouch: true }], ['phone sideways', { viewport: { width: 780, height: 390 }, hasTouch: true }], ['dark', { viewport: { width: 1280, height: 800 }, colorScheme: 'dark' }]];
const only = process.env.ONLY; // ONLY='very small phone'
const url = inside('fit');
// A name without a line down to its object has to sit next to that object, and not closer to another one. And no name hides another object.
const strays = () => {
  const { cur, cam, THREE } = window.lab, c = document.querySelector('#gl canvas').getBoundingClientRect(), at = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return [c.left + (v.x + 1) / 2 * c.width, c.top + (1 - v.y) / 2 * c.height]; };
  const px = n => c.height / (2 * cam.position.distanceTo(new THREE.Vector3(n.d.x, 0, n.d.z)) * Math.tan(cam.fov * Math.PI / 360));
  const box = cur.nodes.map(n => { const [x, y] = at(n.d.x, n.v.top, n.d.z), b = at(n.d.x, 0, n.d.z)[1], r = n.v.rad * px(n) * .72; return { n, l: x - r, r: x + r, t: y, b: b + r * .5 }; });
  const gap = (a, b) => Math.hypot(Math.max(0, a.l - b.r, b.l - a.r), Math.max(0, a.t - b.b, b.t - a.b));
  const hides = (a, x) => Math.max(0, Math.min(a.r, x.r) - Math.max(a.l, x.l)) * Math.max(0, Math.min(a.b, x.b) - Math.max(a.t, x.t)) / ((x.r - x.l) * (x.b - x.t));
  return box.flatMap(o => {
    const e = o.n.v.el, r = e.getBoundingClientRect(), L = { l: r.left, r: r.right, t: r.top, b: r.bottom };
    if (e.style.visibility === 'hidden' || o.n.v.hid) return [];
    const under = box.filter(x => x !== o && hides(L, x) > window.most).map(x => `"${o.n.name}" hides ${Math.round(hides(L, x) * 100)}% of ${x.n.name}`); if (parseFloat(e.style.getPropertyValue('--s')) > 0) return under;
    const own = gap(L, o), other = box.filter(x => x !== o).sort((a, b) => gap(L, a) - gap(L, b))[0];
    return own > 14 && gap(L, other) < own - 6 ? [...under, `"${o.n.name}" sits by ${other.n.name}`] : under;
  });
};
await Promise.all(VIEWS.filter(([name]) => !only || only === name).map(async ([name, opts]) => {
  const { ctx, pg } = await open(opts, '#lesson-1', name, null, url), count = 12; // the stories have their own test
  for (let n = 1; n <= count; n++) {
    await pg.selectOption('#ls', String(n - 1));
    await pg.click('[data-st="1"]'); const parts = await pg.locator('#pbody .stg [data-st]').count(); if (parts !== (n === 9 ? 4 : 5)) errors.push(`[${name} lesson ${n}] has ${parts} parts`);
    for (let p = 1; p < parts; p++) {
      await pg.click(`[data-st="${p}"]`);
      await pg.waitForTimeout(1100);
      await labelsOk(pg, `${name} lesson ${n} part ${p + 1}`);
      const bad = await pg.evaluate(() => {
        const W = innerWidth, H = innerHeight, b = document.querySelector('[data-nv="1"]').getBoundingClientRect(), o = [];
        if (document.documentElement.scrollWidth > W) o.push('scrolls sideways');
        if (b.bottom > H + 1 || b.top < 0) o.push('the main button is off screen');
        const pa = document.getElementById('panel'); if (pa.scrollWidth > pa.clientWidth + 1) o.push('the panel scrolls sideways');
        const on = document.querySelector('.cl.on'); if (on) { const r = on.getBoundingClientRect(), bar = document.querySelector('.lnav').getBoundingClientRect(); if (r.bottom > bar.top + 1) o.push('the highlighted line is hidden'); }
        return o;
      });
      await pg.evaluate(m => { window.most = m; }, name.includes('sideways') ? .6 : .45); bad.push(...await pg.evaluate(strays)); bad.forEach(m => errors.push(`[${name} lesson ${n} part ${p + 1}] ${m}`));
      if (n === 3 || n === 9) await pg.screenshot({ path: join(out, `${name.replace(/ /g, '-')}-lesson-${n}-${p + 1}.png`) });
    }
  }
  await ctx.close();
  step(`${name}: all lessons fit`);
}));

await finish();
