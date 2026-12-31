// Scans the page with axe, the usual checker for contrast, names, labels and roles.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), { start } = require('./helpers');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
let app;
before(async () => { app = await start(); });
after(() => app?.stop());
const scan = p => p.evaluate(() => axe.run(document, { iframes: false, resultTypes: ['violations'] }).then(r => r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 4).map(n => n.target.join(' ')).join(' | ')}`)));

for (const opt of [{ size: 'desktop' }, { size: 'desktop', dark: true }, { size: 'phone' }]) test(`no accessibility problems, before and during the games: ${opt.size}${opt.dark ? ' dark' : ''}`, async () => {
  const p = await app.open({ ...opt, saved: { done: ['web'], won: ['web', 'ts'], code: {} } }); await p.waitForFunction(() => Course.bot); await p.addScriptTag({ content: AXE });
  assert.deepEqual(await scan(p), []);
  // put every game in the middle of something: right, wrong, or half done
  await p.click('#g-web .tile'); await p.click('#g-html .tile'); await p.click('#g-ts .bugs button >> nth=0'); await p.click('#sv-go'); await p.click('#sv-codes .tile >> nth=1');
  await p.fill('#bt-code', 'pick();'); await p.click('#bt-run'); await p.fill('#gt-in', 'git push'); await p.press('#gt-in', 'Enter'); await p.click('.quiz[data-q=css] button >> nth=0'); await p.click('.quiz[data-q=css] button >> nth=1');
  await p.fill('#dt-code', 'SELEC'); await p.click('#dt-run'); await p.waitForSelector('#dt-out .err'); await p.waitForFunction(() => /no bread/.test(document.querySelector('#bt-say').textContent));
  assert.deepEqual(await scan(p), []); assert.deepEqual(p.problems, []);
  await p.context().close();
});

test('everything reached with Tab is on screen and has a visible ring', async () => {
  const p = await app.open(); await p.waitForFunction(() => Course.bot); const lost = [];
  for (let i = 0; i < 90; i++) {
    await p.keyboard.press('Tab');
    const r = await p.evaluate(() => new Promise(ok => setTimeout(() => { const e = document.activeElement, b = e.getBoundingClientRect(), s = getComputedStyle(e); ok({ on: b.bottom > 0 && b.top < innerHeight, ring: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none', who: e === document.body ? 'body' : e.id || e.outerHTML.slice(0, 60) }); }, 20)));
    if (r.who !== 'body' && (!r.on || !r.ring)) lost.push(r);
  }
  assert.deepEqual(lost, []); await p.context().close();
});

// axe does not look at text inside drawings, so this measures it: the text against the shape or the page behind it.
for (const dark of [false, true]) test(`text inside the diagrams is readable, also on the path not taken (${dark ? 'dark' : 'light'})`, async () => {
  const p = await app.open({ dark }); await p.waitForFunction(() => Course.bot);
  const pale = () => p.evaluate(() => {
    const px = c => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; };
    const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
    const out = []; let seen = 0;
    for (const t of document.querySelectorAll('main svg text')) {
      const r = t.getBoundingClientRect(), svg = t.ownerSVGElement; if (!r.width) continue; seen++;
      const shape = [...svg.querySelectorAll('rect,path')].filter(b => { const q = b.getBoundingClientRect(), f = getComputedStyle(b); return f.fill !== 'none' && +f.opacity === 1 && !b.closest('marker,defs') && r.left >= q.left - 1 && r.right <= q.right + 1 && r.top >= q.top - 1 && r.bottom <= q.bottom + 1; }).pop();
      let page = svg; while (page.parentElement && !px(getComputedStyle(page).backgroundColor)[3]) page = page.parentElement;
      let o = 1; for (let e = t; e !== svg; e = e.parentElement) o *= +getComputedStyle(e).opacity;
      const under = px(shape ? getComputedStyle(shape).fill : getComputedStyle(page).backgroundColor), ink = px(getComputedStyle(t).fill).map((v, i) => v * o + under[i] * (1 - o)), a = lum(ink), b = lum(under), n = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      if (n < 4.5) out.push(`${t.textContent} ${n.toFixed(1)}`);
    }
    return seen > 15 ? out : ['only ' + seen + ' texts found'];
  });
  for (const stock of ['2', '0']) { await p.locator('#if-n').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, stock); await p.evaluate(() => Promise.all(document.querySelector('#if-svg').getAnimations({ subtree: true }).map(a => a.finished.catch(() => {})))); assert.deepEqual(await pale(), [], 'stock ' + stock); }
  await p.context().close();
});
