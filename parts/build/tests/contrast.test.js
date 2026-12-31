// Windows high contrast mode removes every background colour. What is on, done or chosen must still be visible.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start } = require('./helpers');
let app, p, q;
before(async () => {
  app = await start(); p = await app.open({ dark: true, saved: { done: ['web'], won: [], code: {} } }); await p.waitForFunction(() => Course.bot); await p.emulateMedia({ forcedColors: 'active', colorScheme: 'dark', reducedMotion: 'reduce' }); q = await p.context().newPage();
});
after(() => app?.stop());
// The part of a control, from 0 to 1, that has another colour than its middle left edge. A picture is the only honest check: this is about what can be seen.
const ink = async (loc, crop = [0, 0, 1, 1]) => {
  await loc.scrollIntoViewIfNeeded(); await p.waitForTimeout(80); const png = (await loc.screenshot()).toString('base64');
  return q.evaluate(async ([png, [x, y, w, h]]) => {
    const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = Math.max(1, i.width * w | 0); c.height = Math.max(1, i.height * h | 0);
    const g = c.getContext('2d'); g.drawImage(i, -i.width * x, -i.height * y); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0;
    for (let k = 0; k < d.length; k += 4) if (d[k] + d[k + 1] + d[k + 2] > 200) n++; return n / (d.length / 4);
  }, [png, crop]);
};
const MID = [.3, .3, .4, .4];

test('a ticked box looks different from an empty one', async () => {
  assert.ok(await ink(p.locator('#tw-web'), MID) > .8, 'done level'); assert.ok(await ink(p.locator('#tw-css'), MID) < .1, 'open level');
});
test('sliders show their track', async () => { for (const id of ['dom-lift', 'rs']) assert.ok(await ink(p.locator('#' + id), [.02, .45, .2, .1]) > .5, id); });
test('the finished level, the open step and the round are marked', async () => {
  const bg = (s, pseudo) => p.evaluate(([s, pseudo]) => { const c = getComputedStyle(document.querySelector(s), pseudo); return (c.backgroundImage + c.backgroundColor).replace(/rgba\(0, 0, 0, 0\)|rgb\(0, 0, 0\)/, ''); }, [s, pseudo]);   // black on the black page is nothing
  for (const [on, off, pseudo] of [['#toc a.done i', '#toc a:not(.done) i'], ['.todo .at', '.todo li:not(.at)', '::before'], ['#game-css .rd .at', '#game-css .rd i:not(.at)'], ['.prog .now', '.prog li:not(.now)'], ['.tabs [aria-selected=true]', '.tabs [aria-selected=false]'], ['.tree [aria-pressed=true]', '.tree [aria-pressed=false]'], ['.sc .on', '.sc i:not(.on)'], ['.gantt .tr i', '.gantt .tr']]) assert.notEqual(await bg(on, pseudo), await bg(off, pseudo), on);
});
test('the menu marks the level on screen', async () => {
  await p.locator('#css h2').scrollIntoViewIfNeeded(); await p.evaluate(() => document.querySelector('#css').scrollIntoView()); await p.waitForSelector('#toc a[href="#css"][aria-current]');
  const [on, off] = await p.evaluate(() => ['#css', '#sql'].map(h => getComputedStyle(document.querySelector(`#toc a[href="${h}"]`)).backgroundColor)); assert.notEqual(on, off);
});
test('words under the 3D models can be read', async () => { const c = p.locator('#m-loop'); assert.ok(await ink(c, [.02, .02, .1, .1]) > .9, 'the model keeps its own background'); assert.deepEqual(p.problems, []); });
