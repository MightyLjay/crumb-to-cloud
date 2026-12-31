// The recipe book in a real browser: the chapters, the questions from all three places, and the backup.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { deck } from '../scripts/deck.js';
import { root, site } from './site.js';

const cards = deck(root), BEGUN = { 'webdev-course': JSON.stringify({ done: ['web'], won: ['web'], code: {} }), 'sal-done': '0' };
let s;
before(async () => { s = await site(); });
after(() => s.close());

async function open(at, saved = {}, { width = 1280, height = 720, flat = false, ...more } = {}) {
  const context = await s.browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...more }), page = await context.newPage();
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && page.problems.push(m.text()));
  await page.addInitScript(([all, flat]) => {
    if (flat) HTMLCanvasElement.prototype.getContext = () => null;
    if (!sessionStorage.seeded) { sessionStorage.seeded = 1; for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v); }
  }, [saved, flat]);
  await page.goto(s.url + at);
  await page.waitForSelector(flat ? 'html.flat' : 'html.ready', { timeout: 60000 });
  return page;
}
const words = (page, sel) => page.locator(sel).evaluate((e) => e.innerText.replace(/\s+/g, ' ').trim());
const chapterIs = (page, n) => page.waitForFunction((n) => window.crumb.chapter === n, n, { timeout: 60000 });
const store = (page, key) => page.evaluate((k) => localStorage.getItem(k), key);

/** Answers the question on the ticket, right or wrong. Gives its id. */
async function answer(page, right) {
  const asked = await page.locator('#desk .ask').evaluate((e) => e.textContent);
  const code = await page.locator('#desk pre').count() ? await page.locator('#desk pre').innerText() : undefined;
  const [id, q] = Object.entries(cards).find(([, c]) => c.q.replaceAll('`', '') === asked && c.c === code);
  const plain = (t) => t.replaceAll('`', ''), pick = (t) => page.locator('#desk .pick:visible').filter({ has: page.locator(`xpath=self::*[normalize-space(.)=${JSON.stringify(plain(t).trim().replace(/\s+/g, ' '))}]`) }).first().click();
  if (q.t === 'mc') await pick(q.o[right ? q.a : (q.a + 1) % q.o.length]);
  else if (q.t === 'ord') for (const o of right ? q.o : [...q.o].reverse()) await pick(o);
  else { await page.fill('#desk input', right ? q.a[0] : 'no idea'); await page.press('#desk input', 'Enter'); }
  await page.locator('#desk .why b').first().waitFor();
  assert.equal(await page.locator('#desk .why b').first().innerText(), right ? 'Right.' : 'Not this time.', id);
  return id;
}

test('the book opens at your chapter, and every page has its own scene', async () => {
  const page = await open('#book', BEGUN);
  await chapterIs(page, 2); // the first chapter is learned
  assert.equal(new URL(page.url()).hash, '#book');
  await page.getByRole('button', { name: 'Chapter before' }).click();
  await chapterIs(page, 1);
  assert.equal(await words(page, '.pager p'), '1 of 13: How the web works');
  assert.equal(await words(page, '#chapter .count span'), 'Chapter finished!');
  assert.ok(await page.getByRole('button', { name: 'Chapter before' }).isDisabled());
  const seen = new Set();
  for (let n = 1; n <= 13; n++) {
    await chapterIs(page, n);
    seen.add((await page.locator('#world').screenshot({ clip: undefined })).toString('base64').slice(0, 4000) + await words(page, '#chapter h2'));
    if (n < 13) await page.getByRole('button', { name: 'Next chapter' }).click();
  }
  assert.equal(seen.size, 13);
  assert.equal(new URL(page.url()).hash, '#book-13');
  assert.ok(await page.getByRole('button', { name: 'Next chapter' }).isDisabled());
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test('Learn and Play lead to the right spot, and the way back returns to the same chapter', async () => {
  const page = await open('#book-8', BEGUN);
  await page.locator('[data-do=play]').click();
  await page.waitForURL('**/shop/**#comp*');
  assert.equal(await store(page, 'crumb-played-cards'), '1');
  const back = page.locator('#way-back');
  assert.equal(await back.getAttribute('aria-label'), 'Back to the recipe book');
  await back.click({ noWaitAfter: true });
  await page.waitForURL(`${s.url}#book-8`);
  await page.waitForSelector('html.ready', { timeout: 60000 });
  await chapterIs(page, 8);
  assert.match(await page.locator('[data-do=play]').getAttribute('class'), /done/, 'and the game has its tick');
  await page.getByRole('button', { name: 'Kitchen' }).click();
  await page.locator('.go:visible').click();
  await page.waitForURL('**/kitchen/**');
  assert.equal(await back.getAttribute('aria-label'), 'Back to Crumb', 'from the kitchen’s own ticket you return to the kitchen');
  await page.context().close();
});

test('a round of questions: right ones wait longer, a missed one comes once more', async () => {
  const page = await open('#book-1', BEGUN);
  assert.equal(await words(page, 'nav i'), '4');
  assert.match(await words(page, '[data-do=review]'), /4 waiting$/);
  await page.locator('[data-do=review]').click();
  await page.locator('#desk .ask').waitFor();
  assert.match(await words(page, '#desk .head p'), /^1 of \d+: How the web works$/);
  const missed = await answer(page, false), total = +(await words(page, '#desk .head p')).match(/of (\d+)/)[1];
  await page.getByRole('button', { name: 'Next' }).click();
  for (let i = 1; i < total; i++) { await answer(page, true); await page.getByRole('button', { name: /^(Next|Finish)$/ }).click(); }
  assert.equal(await words(page, '#desk .head p'), 'Once more: How the web works');
  assert.equal(await answer(page, true), missed);
  await page.getByRole('button', { name: 'Finish' }).click();
  assert.equal(await words(page, '#desk h2'), `${total - 1} of ${total} right`);
  assert.equal(await page.locator('nav i').isVisible(), false, 'nothing is waiting any more');
  assert.ok(Object.keys(JSON.parse(await store(page, 'crumb-srs'))).length >= 4);
  await page.getByRole('button', { name: 'Back to the book' }).click();
  assert.equal(await words(page, '#chapter h2'), 'The first order');
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test('every kind of question works, with the keyboard too', async () => {
  const kitchen = (ids) => ({ 'webstack-v1': JSON.stringify({ v: 2, dive: {}, srs: Object.fromEntries(ids.map((id) => [id, { b: 1, d: 5, n: 1, r: 1 }])), mine: [] }) });
  const [typed] = Object.entries(cards).find(([, c]) => c.t === 'type'), [ordered] = Object.entries(cards).find(([, c]) => c.t === 'ord');
  await Promise.all([[typed, 'type'], [ordered, 'ord']].map(async ([id, kind]) => {
    const page = await open('#book-13', kitchen([id]), { width: 390, height: 844 });
    await page.locator('[data-do=review]').focus();
    await page.keyboard.press('Enter');
    await page.locator('#desk .ask').waitFor();
    assert.equal(await answer(page, false), id);
    if (kind === 'type') {
      assert.equal(JSON.parse(await store(page, 'webstack-v1')).srs[id].b, 0);
      await page.getByRole('button', { name: 'I had it right, count it' }).click();
      assert.deepEqual([JSON.parse(await store(page, 'webstack-v1')).srs[id].b, await page.locator('#desk .why b').first().innerText()], [2, 'Right.']);
    }
    await page.getByRole('button', { name: 'Stop' }).click();
    assert.equal(await words(page, '#chapter h2'), 'The whole town');
    assert.deepEqual(page.problems, []);
    await page.context().close();
  }));
});

test('save a file, lose everything, load it, and undo', async () => {
  const page = await open('#book', { ...BEGUN, 'sal-theme': 'dark' });
  await page.locator('[data-do=backup]').click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a file' }).click()]);
  assert.match(file.suggestedFilename(), /^crumb-progress-\d{4}-\d\d-\d\d\.json$/);
  const text = await readFile(await file.path(), 'utf8');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('sal-done', '4,5,6'); dispatchEvent(new StorageEvent('storage')); });
  const load = (body) => page.setInputFiles('#desk input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(body) });
  await load('not a backup');
  assert.match(await words(page, '.told'), /Nothing was changed\.$/);
  await load(text);
  await page.locator('.ask-first').waitFor();
  assert.match(await words(page, '.ask-first'), /In the file, from .+: 1 bread and 2 lessons finished Here now: 3 lessons finished/);
  await page.getByRole('button', { name: 'Use the file' }).click();
  assert.deepEqual([await store(page, 'sal-done'), await store(page, 'sal-theme')], ['0', 'dark']);
  await page.getByRole('button', { name: 'Undo' }).click();
  assert.deepEqual([await store(page, 'sal-done'), await store(page, 'sal-theme'), await store(page, 'webdev-course')], ['4,5,6', null, null]);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test('without 3D the book still works', async () => {
  const page = await open('#book-1', BEGUN, { flat: true, width: 390, height: 844 });
  await page.getByRole('button', { name: 'Next chapter' }).click();
  assert.equal(await words(page, '#chapter h2'), 'A menu in the window');
  await page.locator('[data-do=review]').click();
  await answer(page, true);
  await page.context().close();
});

test('without 3D a chapter you just finished also turns the page', async () => {
  const page = await open('#book-1', BEGUN, { flat: true });
  assert.equal(await words(page, '[data-do=learn]'), 'Next chapter A menu in the window');
  await page.locator('[data-do=learn]').click();
  assert.equal(await words(page, '#chapter h2'), 'A menu in the window');
  await page.context().close();
});

test('a swipe over the book ends no round of questions, and turns the page otherwise', async () => {
  const page = await open('#book-1', BEGUN), swipe = async () => { await page.mouse.move(1000, 500); await page.mouse.down(); await page.mouse.move(800, 500, { steps: 5 }); await page.mouse.up(); };
  await chapterIs(page, 1);
  await page.locator('[data-do=review]').click();
  await page.locator('#desk .ask').waitFor();
  await swipe();
  await page.waitForTimeout(500);
  assert.ok(await page.locator('#desk .ask').isVisible());
  await page.getByRole('button', { name: 'Stop' }).click();
  await swipe();
  await chapterIs(page, 2);
  await page.context().close();
});

test('a browser that keeps nothing says so, instead of a button that does nothing', async () => {
  const page = await open('#book-1');
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }); });
  await page.reload();
  await page.waitForSelector('html.ready', { timeout: 60000 });
  await page.locator('[data-do=backup]').click();
  await page.getByRole('button', { name: 'Save a file' }).click();
  assert.match(await words(page, '#desk .told'), /does not let a page keep anything/);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test('the next day the waiting questions show up in a page that stayed open', async () => {
  const later = Date.now() + 5 * 864e5, page = await open('#book-1', { ...BEGUN, 'crumb-srs': JSON.stringify(Object.fromEntries(['shop-web-0', 'shop-web-1', 'town-1-0', 'town-1-1'].map((id) => [id, { b: 2, d: Date.now() + 2 * 864e5, n: 2, r: 2 }]))) });
  assert.ok(await page.locator('nav i').isHidden());
  await page.evaluate((t) => { Date.now = () => t; document.dispatchEvent(new Event('visibilitychange')); }, later);
  assert.equal(await page.locator('nav i').innerText(), '4');
  await page.context().close();
});

test('a chapter you just finished says so, and its main button turns the page', async () => {
  const done = { 'webdev-course': '{"done":["web"],"won":["web"],"code":{}}', 'sal-done': '0' }, page = await open('#book-1', done);
  assert.equal(await words(page, '#chapter .count span'), 'Chapter finished!');
  assert.equal(await words(page, '[data-do=learn]'), 'Next chapter A menu in the window');
  await page.locator('[data-do=learn]').click();
  await chapterIs(page, 2);
  assert.match(await words(page, '[data-do=learn]'), /^Learn /);
  await page.getByRole('button', { name: 'Chapter before' }).click();
  await chapterIs(page, 1);
  assert.equal(await words(page, '[data-do=learn]'), 'Learn Once more, from the start', 'only the first time');
  await page.reload();
  await page.waitForSelector('html.ready', { timeout: 60000 });
  assert.match(await words(page, '[data-do=learn]'), /^Learn /);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test('the whole story: every lesson, every game', async () => {
  const kitchen = ['html', 'css', 'js', 'git', 'http', 'ts', 'react', 'node', 'sql', 'deploy', 'auth', 'sec', 'test', 'perf', 'hero'], shop = ['web', 'html', 'css', 'js', 'ts', 'server', 'sql', 'ship'];
  const page = await open('#book', { 'webdev-course': JSON.stringify({ done: shop, won: shop, code: {} }), 'webstack-v1': JSON.stringify({ v: 2, dive: Object.fromEntries(kitchen.map((k) => [k, { les: [0, 1, 2, 3] }])) }), 'sal-done': [...Array(12).keys()].join(), 'sal-build': '{"ok":[1,2,3,4,5]}', 'crumb-played-cards': '1', 'crumb-played-robot': '1' });
  await chapterIs(page, 13);
  assert.equal(await words(page, '#chapter .count span'), 'You finished the whole story!');
  await page.getByRole('button', { name: 'Town' }).click();
  assert.equal(await words(page, '#order .go'), 'Visit again One server');
  assert.deepEqual(page.problems, []);
  await page.context().close();
});
