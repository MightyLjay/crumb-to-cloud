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
