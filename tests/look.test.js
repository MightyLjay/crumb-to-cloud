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

test('the shared libraries are the ones the parts were made for', () => {
  assert.match(readFileSync(join(root, 'dist/lib/three-0147.js'), 'utf8').slice(0, 2000), /three/i);
  assert.match(readFileSync(join(root, 'dist/lib/sql-asm.js'), 'utf8').slice(0, 3000), /initSqlJs/);
});
