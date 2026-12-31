// Things a person notices: code that looks as typed, nothing covered, nothing clipped.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start } = require('./helpers');
let app; const pages = {};
before(async () => { app = await start(); for (const size of ['desktop', 'small']) pages[size] = await app.open({ size }); });
after(() => app?.stop());

test('code is shown exactly as it is typed, without joined-up symbols', async () => {
  const joined = await pages.desktop.evaluate(() => [...document.querySelectorAll('body *')].filter(e => { const s = getComputedStyle(e); return s.fontFamily.startsWith('"JetBrains Mono"') && s.fontVariantLigatures !== 'none' && [...e.childNodes].some(n => n.nodeType === 3 && /=>|<\/|===|--/.test(n.data)); }).map(e => e.outerHTML.slice(0, 80)));
  assert.deepEqual(joined, []);
});

for (const size of ['desktop', 'small']) test(`the Copy button does not cover code at ${size} size`, async () => {
  const covered = await pages[size].evaluate(() => [...document.querySelectorAll('.pre')].filter(b => b.querySelector('.copy').getBoundingClientRect().bottom > b.querySelector('pre').getBoundingClientRect().top + 1).length);
  assert.equal(covered, 0); assert.ok(await pages[size].locator('.pre').count() >= 10);
});

test('wide code can be scrolled from the keyboard', async () => {
  const p = pages.small; await p.waitForTimeout(100);
  const bad = await p.evaluate(() => [...document.querySelectorAll('.pre>pre')].filter(e => (e.scrollWidth > e.clientWidth) !== (e.tabIndex === 0)).length);
  assert.equal(bad, 0); assert.ok(await p.locator('.pre>pre[tabindex="0"]').count() > 0);
});

for (const size of ['desktop', 'small']) test(`week numbers fit their bar at ${size} size`, async () => {
  const cut = await pages[size].evaluate(() => [...document.querySelectorAll('.gantt .tr i')].filter(i => { const b = i.getBoundingClientRect(), t = i.firstChild.getBoundingClientRect(), r = i.parentNode.getBoundingClientRect(); return !(t.left >= b.left && t.right <= b.right) && !(t.left >= b.right && t.right <= r.right); }).map(i => i.textContent));
  assert.deepEqual(cut, []);
});

test('the words on the arrows stay between the boxes', async () => {
  // Generated text has no box of its own, so measure the same words in a copy.
  const over = await pages.desktop.evaluate(() => [...document.querySelectorAll('.flow:not(.col) li[data-via]')].filter(li => {
    const s = getComputedStyle(li, '::before'), t = document.createElement('div'); t.textContent = li.dataset.via; t.style.cssText = `position:absolute;box-sizing:${s.boxSizing};width:${s.width};padding:${s.padding};font:${s.font};text-align:center`; li.append(t);
    const w = t.getBoundingClientRect().width, gap = li.getBoundingClientRect().left - li.previousElementSibling.getBoundingClientRect().right, spill = t.scrollWidth > t.clientWidth; t.remove(); return w > gap || spill;
  }).map(li => li.dataset.via));
  assert.deepEqual(over, []);
});

test('nothing runs off the page or out of its box on a narrow phone, a phone held sideways, a tablet or a wide screen', async () => {
  const p = pages.desktop;
  for (const [width, height] of [[320, 640], [844, 390], [768, 1024], [1920, 1080]]) {
    await p.setViewportSize({ width, height }); await p.waitForTimeout(200);
    const bad = await p.evaluate(() => {
      const W = document.documentElement.clientWidth, out = document.documentElement.scrollWidth > W ? ['the page itself'] : [], block = 'BUTTON LABEL A TD TH B SPAN STRONG P H1 H2 H3 H4 CODE'.split(' ');
      for (const e of document.querySelectorAll('body *')) {
        const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || s.visibility === 'hidden' || e.closest('pre,.scroll,textarea,.toc,.term,svg,.rsw,.sig')) continue;
        if (r.right > W + 1 || (block.includes(e.tagName) && s.display !== 'inline' && e.clientWidth && e.scrollWidth > e.clientWidth + 2)) out.push(`${e.tagName} "${e.textContent.trim().slice(0, 30)}"`);
      }
      return out;
    });
    assert.deepEqual(bad, [], `at ${width}px`);
  }
});
