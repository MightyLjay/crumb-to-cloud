// One site: the same letters, the same switch for day and night, one bakery, and nothing fetched from somebody else.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { source } from '../scripts/parts.js';
import { root, site } from './site.js';

let s;
before(async () => { s = await site(); });
after(() => s.close());
const PLACES = ['shop', 'kitchen', 'town'];
async function open(at, saved = {}, session = {}, size = { width: 1280, height: 720 }) {
  const context = await s.browser.newContext({ viewport: size, reducedMotion: 'reduce' }), page = await context.newPage();
  page.problems = [];
  page.outside = [];
  page.on('pageerror', (e) => page.problems.push(String(e)));
  page.on('request', (r) => { if (!r.url().startsWith(s.url) && /^http/.test(r.url())) page.outside.push(r.url()); });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) page.problems.push(`${r.status()} ${r.url()}`); });
  await page.addInitScript(([a, b]) => { if (window === window.top && !sessionStorage.seeded) { sessionStorage.seeded = 1; for (const [k, v] of Object.entries(a)) localStorage.setItem(k, v); for (const [k, v] of Object.entries(b)) sessionStorage.setItem(k, v); } }, [saved, session]);
  await page.goto(s.url + at);
  await page.waitForTimeout(1500);
  return page;
}
const seen = (page) => page.evaluate(() => {
  const font = (e) => getComputedStyle(e).fontFamily.split(',')[0].replaceAll(/["']/g, ''), sign = document.querySelector('#way-back').getBoundingClientRect();
  return { read: font(document.body), title: font(document.querySelector('h1')), sign: [sign.left, sign.height], ink: getComputedStyle(document.body).color, dark: getComputedStyle(document.documentElement).colorScheme };
});

test('all places use the same letters, ink and corner, and nothing comes from outside', async () => {
  await Promise.all(PLACES.map(async (place) => {
    const page = await open(`${place}/`), look = await seen(page);
    assert.match(look.read, /^Atkinson( Hyperlegible Next)?$/, place); // one font file, under two names
    assert.deepEqual(look, { read: look.read, title: look.title, sign: [10, 44], ink: 'rgb(18, 48, 58)', dark: 'light' }, place);
    if (place !== 'town') assert.equal(look.title, 'Gabarito', place);
    assert.ok(await page.evaluate(async (read) => { await document.fonts.ready; return document.fonts.check('700 16px Gabarito') && document.fonts.check(`16px "${read}"`); }, look.read));
    assert.match(await page.title(), /: Crumb to Cloud$/);
    assert.deepEqual([page.problems, page.outside], [[], []], place);
    await page.context().close();
  }));
});

test('night in one place is night in every place, and day is the start', async () => {
  const context = await s.browser.newContext({ colorScheme: 'dark', reducedMotion: 'reduce' }), page = await context.newPage(), dark = async () => (await seen(page)).dark;
  await page.goto(`${s.url}shop/`);
  assert.equal(await dark(), 'light', 'bright, also on a computer that is set to dark');
  await page.getByRole('button', { name: 'Night colours' }).click();
  assert.equal(await dark(), 'dark');
  for (const place of ['kitchen', 'town', 'shop']) { await page.goto(`${s.url}${place}/`); await page.waitForTimeout(500); assert.equal(await dark(), 'dark', place); }
  await page.goto(`${s.url}kitchen/`);
  await page.locator('.wmenu .sky').click();
  for (const place of ['shop', 'town', 'kitchen']) { await page.goto(`${s.url}${place}/`); await page.waitForTimeout(500); assert.equal(await dark(), 'light', place); }
  await context.close();
});

test('there is one bakery: no lamps, shelves for sale or mugs are left', () => {
  const kitchen = source(root, 'kitchen', 'index.html'), town = source(root, 'town', 'index.html');
  assert.deepEqual(town.match(/\bmugs?\b/gi)?.filter((w) => w !== 'MUG') ?? [], []);
  assert.deepEqual(kitchen.match(/Little Shop|\b[Oo]ak\b|\b(Desk|Floor|Reading|Wall|Pine) (lamp|shelf)|'(shelf|lamp|hook)'|\bhooks? (cost|\$)|\beuro\b|an Rye|cakes loaf/g) ?? [], []);
  for (const place of PLACES) assert.doesNotMatch(source(root, place, 'index.html') + (place === 'shop' ? source(root, 'shop', 'app.js') : ''), /window\.claude|claude:|cdnjs|jsdelivr|fonts\.g(oogleapis|static)/, place);
  assert.match(kitchen, /Rye loaf/);
  assert.match(kitchen, /Books on one shelf/, 'comparisons stay');
  assert.match(town, /buy a loaf/);
});

test('a finished lesson shows the next step of the story', async () => {
  const page = await open('#book-1', { 'crumb-been-shop': '1' });
  await page.waitForSelector('html.ready', { timeout: 60000 });
  await page.locator('[data-do=learn]').click();
  await page.waitForURL('**/shop/#web');
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('#well-done').count(), 0, 'not before it is finished');
  await page.evaluate(() => localStorage.setItem('webdev-course', '{"done":["web"],"won":[],"code":{}}'));
  const card = page.locator('#well-done');
  await card.waitFor();
  assert.equal(await card.locator('a').innerText(), 'Next: One server, in the town');
  await card.locator('a').click({ noWaitAfter: true });
  await page.waitForURL('**/town/#lesson-1*');
  await page.evaluate(() => localStorage.setItem('sal-done', '0'));
  await card.waitFor();
  assert.equal(await card.locator('a').innerText(), 'Now play: Put the trip in order');
  await card.locator('a').click({ noWaitAfter: true });
  await page.waitForURL('**/shop/#game-web*');
  await page.evaluate(() => localStorage.setItem('webdev-course', '{"done":["web"],"won":["web"],"code":{}}'));
  await card.waitFor();
  assert.equal(await card.innerText().then((t) => t.replace(/\s+/g, ' ').trim()), 'You did it! Back to the book');
  await card.locator('a').click({ noWaitAfter: true });
  await page.waitForURL(`${s.url}#book-1`);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test('the next step is one you have not done yet, also when you did some in another order', async () => {
  const trip = ['web', 'html', 'css'].map((id) => ({ done: ['shop', id], name: id, place: 'shop', href: `./shop/#${id}` })), page = await open('shop/#web', {}, { 'crumb-trip': JSON.stringify(trip) }), done = (...ids) => page.evaluate((ids) => localStorage.setItem('webdev-course', JSON.stringify({ done: ids, won: [], code: {} })), ids);
  await done('html');
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('#well-done').count(), 0);
  await done('html', 'web');
  await page.locator('#well-done').waitFor();
  assert.equal(await page.locator('#well-done a').innerText(), 'Next: css');
  await page.locator('#well-done a').click();
  await done('html', 'web', 'css');
  await page.locator('#well-done').waitFor();
  assert.equal(await page.locator('#well-done a').innerText(), 'Back to Crumb');
  await page.context().close();
});

test('the shared libraries are the ones the parts were made for', () => {
  assert.match(readFileSync(join(root, 'dist/lib/three-0147.js'), 'utf8').slice(0, 2000), /three/i);
  assert.match(readFileSync(join(root, 'dist/lib/sql-asm.js'), 'utf8').slice(0, 3000), /initSqlJs/);
});

test('a shared link has a picture, a title and a description, and every page has the icon', async () => {
  await Promise.all(['', 'shop/', 'kitchen/', 'town/'].map(async (at) => {
    const html = await (await fetch(s.url + at)).text(), content = (name) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)">`, 'g')) ?? [];
    for (const name of ['og:title', 'og:description', 'og:image', 'og:url', 'twitter:card', 'description']) assert.equal(content(name).length, 1, `${at} has one ${name}`);
    assert.match(content('og:url')[0], new RegExp(`https://[^"]+/${at}"`));
    assert.ok(/content="([^"]*)"/.exec(content('description')[0])[1].length < 160, 'search results cut off what is longer');
    assert.match(html, at ? /rel="icon" href="\.\.\/icon\.svg"/ : /rel="icon" href="\.\/icon\.svg"/);
  }));
  for (const file of ['share.jpg', 'icon.svg', 'icon.png']) assert.equal((await fetch(s.url + file)).status, 200, file);
});

test('phones from before 2024 get all colours too', async () => {
  await Promise.all(PLACES.flatMap((place) => ['0', '1'].map(async (night) => {
    const context = await s.browser.newContext({ viewport: { width: 390, height: 844 } }), page = await context.newPage();
    // They do not know light-dark(), so pretend it has another name
    await context.route(/\.css$|\/$/, async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: (await answer.text()).replaceAll('light-dark(', 'unknown-function(') }); });
    await page.addInitScript((n) => localStorage.setItem('crumb-night', n), night);
    await page.goto(`${s.url}${place}/`);
    await page.waitForTimeout(800);
    const lost = await page.evaluate(() => { const css = getComputedStyle(document.documentElement); return ['--c-ink', '--c-card', '--c-yes', '--bg', '--ink', '--mute', '--line'].filter((name) => !/^#|^rgb/.test(css.getPropertyValue(name).trim())); });
    assert.deepEqual(lost, [], `${place}, night ${night}`);
    await context.close();
  })));
});

test('the 3D of every place fills its stage', async () => {
  for (const [at, canvas, least] of [['town/#lesson-1', '#gl canvas', 300], ['kitchen/#css', 'canvas#gl', 300], ['shop/#web', '#web canvas', 200]]) {
    const page = await open(at), box = async () => page.locator(canvas).first().evaluate((e) => { const b = e.getBoundingClientRect(); return Math.min(b.width, b.height); });
    await page.waitForFunction(([s, n]) => { const b = document.querySelector(s)?.getBoundingClientRect(); return b && Math.min(b.width, b.height) >= n; }, [canvas, least], { timeout: 15000 }).catch(async () => assert.fail(`${at}: the 3D is only ${await box()} pixels`));
    await page.context().close();
  }
});

test('without 3D every place still says what it is, and the sign covers none of it', async () => {
  const { chromium } = await import('playwright'), plain = await chromium.launch({ args: ['--disable-gpu', '--disable-webgl', '--disable-3d-apis'] });
  try {
    await Promise.all(['shop/', 'kitchen/#css', 'town/#lesson-1'].flatMap((at) => [[1000, 640], [390, 844]].map(async ([width, height]) => {
      const page = await plain.newPage({ viewport: { width, height } });
      await page.goto(s.url + at);
      const words = page.getByText(/WebGL/).filter({ visible: true }).first();
      await words.waitFor({ timeout: 15000 });
      const hit = await page.evaluate(() => { const a = document.getElementById('way-back').getBoundingClientRect(); return [...document.querySelectorAll('h1, h2')].filter((h) => { const r = document.createRange(); r.selectNodeContents(h); return [...r.getClientRects()].some((b) => b.width && b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top); }).map((h) => h.textContent); });
      assert.deepEqual(hit, [], `${at} at ${width}: the sign lies on a heading`);
    })));
  } finally { await plain.close(); }
});

test('the bar of the shop shows the whole name of the level you are at', async () => {
  for (const level of ['web', 'sql']) {
    const page = await open(`shop/#${level}`, {}, {}, { width: 390, height: 844 });
    await page.waitForFunction(() => document.querySelector('#toc [aria-current]'));
    await page.waitForTimeout(700);
    const [bar, name] = await page.evaluate(() => ['#toc', '#toc [aria-current]'].map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.right]; }));
    assert.ok(name[0] >= bar[0] - 1 && name[1] <= bar[1] + 1, `${level}: the name is at ${name}, the bar at ${bar}`);
    await page.context().close();
  }
});
