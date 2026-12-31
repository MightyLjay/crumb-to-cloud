// The front door in a real browser: the order ticket, the three places, the recipe book, and the way to every part and back.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { site } from './site.js';

let s;
before(async () => { s = await site(); });
after(() => s.close());

async function open({ width = 1280, height = 720, saved = {}, at = '', ...more } = {}) {
  const context = await s.browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...more }), page = await context.newPage();
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && page.problems.push(m.text()));
  await page.addInitScript((all) => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v); } }, saved);
  await page.goto(s.url + at);
  await page.waitForSelector('html.ready', { timeout: 60000 });
  return page;
}
const ticket = (page) => page.evaluate(() => ({ title: document.querySelector('h2').textContent, go: document.querySelector('.go').getAttribute('href'), words: document.querySelector('.go').innerText.replace(/\s+/g, ' ').trim(), count: document.querySelector('.count').textContent, place: window.crumb.place }));

test('one order at a time: every place has its own sentence and button', async () => {
  const page = await open();
  assert.deepEqual(await ticket(page), { title: 'Build the shop', go: './shop/#web', words: 'Start How the web works', count: '', place: 'shop' });
  await page.getByRole('button', { name: 'Kitchen' }).click();
  assert.deepEqual(await ticket(page), { title: 'Open the kitchen', go: './kitchen/#html', words: 'Start HTML', count: '', place: 'kitchen' });
  await page.getByRole('button', { name: 'Town' }).click();
  assert.deepEqual(await ticket(page), { title: 'Grow the town', go: './town/#lesson-1', words: 'Start One server', count: '', place: 'town' });
  assert.equal(new URL(page.url()).hash, '#town');
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test('the button opens the lesson, and the way back returns to the same place', async () => {
  await Promise.all([['shop', '#css'], ['kitchen', '#css'], ['town', '#lesson-3']].map(async ([place, hash]) => {
    const page = await open({ at: `#${place}`, saved: { 'webdev-course': JSON.stringify({ done: ['web', 'html'], won: [], code: {} }), 'webstack-v1': JSON.stringify({ dive: { html: { les: [0, 1, 2, 3] } } }), 'sal-done': '0,1' } });
    await page.click('.go');
    await page.waitForURL(`**/${place}/${hash}*`);
    const back = page.locator('#way-back');
    await back.waitFor();
    await back.click({ noWaitAfter: true });
    await page.waitForURL(`${s.url}#${place}`);
    await page.waitForSelector('html.ready', { timeout: 60000 });
    const now = await ticket(page);
    assert.equal(now.place, place);
    assert.match(now.words, /^Continue/);
    await page.goto(s.url); // later, from the plain address
    await page.waitForSelector('html.ready', { timeout: 60000 });
    assert.equal((await ticket(page)).place, place, 'it remembers where you were');
    await page.context().close();
  }));
});

test('everything fits and can be pressed, on every size', async () => {
  await Promise.all([[320, 568], [390, 844], [768, 1024], [844, 390], [1280, 720], [1920, 1080]].map(async ([width, height]) => {
    const page = await open({ width, height, saved: { 'sal-done': '0,1' } });
    for (const place of ['Shop', 'Kitchen', 'Town', 'Book']) {
      await page.getByRole('button', { name: place }).click();
      const seen = await page.evaluate(() => {
        const rects = [...document.querySelectorAll('h1, nav button, h2, .say, .act, .round, .text')].filter((e) => e.checkVisibility() && getComputedStyle(e).position !== 'absolute').map((e) => [e.className || e.textContent, e.getBoundingClientRect(), e.matches('button, a')]);
        const out = rects.filter(([, r, press]) => r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight || (press && (r.height < 44 || r.width < 44))).map(([n]) => n);
        const card = document.querySelector('#orders').getBoundingClientRect(), name = document.querySelector('h1').getBoundingClientRect();
        return { out, scrolls: document.documentElement.scrollWidth > innerWidth, covers: (card.width * card.height) / (innerWidth * innerHeight), overlap: name.bottom > card.top && name.right > card.left && name.left < card.right };
      });
      assert.deepEqual([seen.out, seen.scrolls, seen.overlap], [[], false, false], `${width}x${height} ${place}`);
      if (width >= 390 && height > 400) assert.ok(seen.covers < (place === 'Book' ? 0.5 : 0.42), `${width}x${height}: the ticket covers ${Math.round(seen.covers * 100)}%`);
    }
    assert.deepEqual(page.problems, []);
    await page.context().close();
  }));
});

test('the picture shows what you finished', async () => {
  const page = await open({ saved: { 'webdev-course': JSON.stringify({ done: [], won: ['web'], code: {} }) } });
  const before = await page.locator('#world').screenshot();
  await page.evaluate(() => { localStorage.setItem('webdev-course', JSON.stringify({ done: [], won: ['web', 'html', 'css', 'js', 'ts', 'server', 'sql', 'ship'], code: {} })); dispatchEvent(new StorageEvent('storage')); });
  await page.waitForTimeout(400);
  assert.ok(!before.equals(await page.locator('#world').screenshot()), 'the breads in the window change');
  assert.equal((await ticket(page)).count, '8 of 8 breads baked');
  await page.context().close();
});

test('without 3D the ticket still works', async () => {
  const context = await s.browser.newContext({ viewport: { width: 390, height: 844 } }), page = await context.newPage();
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto(s.url);
  await page.waitForSelector('html.flat', { timeout: 60000 });
  assert.equal(await page.locator('.go').getAttribute('href'), './shop/#web');
  assert.match(await page.evaluate(() => getComputedStyle(document.body).backgroundImage), /poster/, 'a still picture stands in');
  await context.close();
});

test('the way back covers nothing you can press', async () => {
  const covered = [];
  await Promise.all([['shop', '#css'], ['kitchen', ''], ['kitchen', '#css'], ['town', '#lesson-3'], ['town', '#lesson-3-code'], ['town', '#build']].map(async ([place, at]) => {
    for (const [width, height] of [[390, 844], [1280, 720]]) {
      const page = await s.browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
      await page.goto(`${s.url}${place}/${at}`);
      await page.waitForTimeout(1500);
      const under = await page.evaluate(() => {
        const sign = document.querySelector('#way-back'), b = sign.getBoundingClientRect(), hit = new Set();
        const onTop = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest('#way-back') === sign;
        sign.style.visibility = 'hidden';
        for (let x = b.left; x <= b.right; x += 6) for (let y = b.top; y <= b.bottom; y += 6) {
          const e = document.elementFromPoint(x, y)?.closest('button,a,input,textarea,select');
          if (e) hit.add(e.textContent.trim() || e.id);
        }
        return onTop ? [...hit] : ['the sign itself is covered'];
      });
      if (under.length) covered.push(`${place}${at} ${width}: ${under}`);
      await page.close();
    }
  }));
  assert.deepEqual(covered, []);
});
