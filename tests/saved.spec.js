const { test, expect } = require('@playwright/test');
const { open, progress, KEY } = require('./app');

const DAY = 864e5;
const mineQ = { id: 'me-1', s: 'html', t: 'mc', q: 'My question', o: ['a', 'b'], a: 0, w: '', mine: true };
const good = () => ({
  v: 2, quiz: {}, built: { html: true }, hero: { 'hc-0-0': true }, code: { html: { html: '<h1>MY WORK</h1>' } },
  srs: { 'html-0': { b: 2, d: Date.now() + DAY, n: 2, r: 2 } }, chk: {}, mine: [mineQ], pred: { n: 3, ok: 2 },
});
const put = (page, value) => page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, typeof value === 'string' ? value : JSON.stringify(value)]);

// Opens the page with each damaged value in turn, then uses it a little.
async function survives(page, errors, name, value) {
  errors.length = 0;
  await put(page, value);
  await page.reload();
  await expect(page.locator('#ticks button'), name).toHaveCount(15, { timeout: 2000 });
  await page.evaluate(() => {
    document.querySelector('#quiz .opts button, #quiz .tyf button')?.click();
    document.querySelector('#built').click();
    document.querySelector('#rv').click();
    for (let i = 0; i < 40; i++) document.querySelector('#panel [data-r=skip]')?.click();
  });
  expect(errors, name).toEqual([]);
  await expect(page.locator('#mPct'), name).toHaveText(/^\d+%$/);
  await expect(page.locator('#vzSub'), name).not.toContainText('undefined');
  await expect(page.locator('#ed'), name).not.toHaveValue(/^(5|null|undefined)?$/);
}

test('the page opens whatever a saved field was damaged into', async ({ page }) => {
  const { errors } = await open(page);
  for (const field of ['srs', 'mine', 'code', 'quiz', 'chk', 'built', 'hero', 'pred', 'lfm', 'v']) {
    for (const value of [null, 'abc', 5, [1]]) await survives(page, errors, `${field}=${JSON.stringify(value)}`, { ...good(), [field]: value });
  }
});

test('the page opens with damaged questions, answers and code', async ({ page }) => {
  const { errors } = await open(page);
  const g = good();
  const cases = {
    'not JSON': JSON.stringify(g).slice(0, -5), 'a list': '[1,2]', 'text': '"hi"', 'a number': '5', 'nothing': '',
    'the first version': { quiz: { html: [true, false, true], hero: [true, true, false] }, built: { html: true }, hero: {}, code: {} },
    'an answer that is null': { ...g, srs: { 'html-1': null } }, 'an empty answer': { ...g, srs: { 'html-1': {} } },
    'an answer of words': { ...g, srs: { 'html-1': { b: 'x', d: 'y' } } }, 'an impossible level': { ...g, srs: { 'html-1': { b: 99, d: 0, n: 1, r: 1 } } },
    'an unknown question': { ...g, srs: { 'zzz-9': { b: 1, d: 0, n: 1, r: 1 } } },
    'no question': { ...g, mine: [null] }, 'half a question': { ...g, mine: [{ id: 'me-1', s: 'html' }] },
    'a question without options': { ...g, mine: [{ ...mineQ, o: undefined }] }, 'a question without a right answer': { ...g, mine: [{ ...mineQ, a: 7 }] },
    'a question from an unknown stop': { ...g, mine: [{ ...mineQ, s: 'nope' }], srs: { 'me-1': { b: 0, d: 0, n: 1, r: 0 } } },
    'a question of an unknown kind': { ...g, mine: [{ ...mineQ, t: 'zzz' }] },
    'old answers as text': { ...g, quiz: { html: 'yes' } }, 'code that is a number': { ...g, code: { html: { html: 5 } } },
    'code that is null': { ...g, code: { html: { html: null } } }, 'code that is text': { ...g, code: { html: 'abc' } },
    'empty predictions': { ...g, pred: {} },
  };
  for (const [name, value] of Object.entries(cases)) await survives(page, errors, name, value);
});

test('one damaged part does not cost you the rest, and unreadable data is set aside', async ({ page }) => {
  await open(page, { saved: { ...good(), srs: 5 } });
  await expect(page.locator('#built')).toBeChecked();
  await expect(page.locator('#mine li')).toHaveCount(1);
  await expect(page.locator('#ed')).toHaveValue('<h1>MY WORK</h1>');
  await put(page, '{"v":2,"built":{"ht');
  await page.reload();
  await expect(page.locator('#built')).not.toBeChecked();
  expect(await page.evaluate(k => localStorage.getItem(k + '-damaged'), KEY)).toBe('{"v":2,"built":{"ht');
});

test('markup hidden in a saved question id stays text', async ({ page }) => {
  await open(page, { saved: { ...good(), mine: [{ ...mineQ, id: '"><img src=x onerror=window.hacked=1>' }] } });
  await expect(page.locator('#mine li')).toHaveCount(1);
  await expect(page.locator('#mine img, #quiz img')).toHaveCount(0);
  await page.locator('#mine [data-del]').click();
  await expect(page.locator('#mine li')).toHaveCount(0);
});

test('two open tabs keep each other’s progress', async ({ page, context }) => {
  await open(page, { hash: 'html', hooks: true });
  const other = await context.newPage();
  await open(other, { hash: 'hero', hooks: true });
  await page.locator('#built').check();
  await expect(other.locator('#mPct')).not.toHaveText('0%');
  await other.locator('.hc input').first().check();
  await other.locator('#built').check();
  await page.locator('#quiz [data-qz=skip]').click();
  await page.locator('#quiz [data-qm="html-0"]').click();
  await page.locator('#quiz .opts button').first().click();
  const p = await progress(page);
  expect(p.built).toEqual({ html: true, hero: true });
  expect(p.hero).toEqual({ 'hc-0-0': true });
  expect(Object.keys(p.srs)).toEqual(['html-0']);
  await page.evaluate(() => { location.hash = 'hero'; });
  await expect(page.locator('.hc input').first()).toBeChecked();
});

test('a change in another tab shows up without a reload', async ({ page, context }) => {
  await open(page, { hash: 'hero' });
  const other = await context.newPage();
  await open(other, { hash: 'hero' });
  await other.locator('.hc input').first().check();
  await other.locator('#built').check();
  await other.locator('#mkf [name=q]').fill('Mine?');
  await other.locator('#mkf [name=a]').fill('yes');
  await other.locator('#mkf [name=b]').fill('no');
  await other.locator('#mkf .btn').click();
  await expect(page.locator('#built')).toBeChecked();
  await expect(page.locator('.hc input').first()).toBeChecked();
  await expect(page.locator('#mine li')).toHaveCount(1);
  await expect(page.locator('#quiz .qmap button')).toHaveCount(9);
});

test('a clock that was once set ahead does not hide questions for years', async ({ page }) => {
  const srs = { 'html-0': { b: 1, d: Date.now() + 900 * DAY, n: 1, r: 1 }, 'html-1': { b: 5, d: Date.now() + 900 * DAY, n: 5, r: 5 }, 'html-2': { b: 2, d: Date.now() + 2 * DAY, n: 2, r: 2 } };
  await open(page, { hash: 'html', saved: { ...good(), srs } });
  const mem = async id => { await page.locator(`#quiz [data-qm="${id}"]`).click(); return page.locator('#quiz .mem').innerText(); };
  expect(await mem('html-0')).toContain('Next review tomorrow');
  expect(await mem('html-1')).toContain('Next review in 35 days');
  expect(await mem('html-2')).toContain('Next review in 2 days');
});

test('a full or blocked storage is reported once, and lessons still work', async ({ page }) => {
  await page.addInitScript(() => {
    const real = Storage.prototype.setItem;
    window.full = true;
    Storage.prototype.setItem = function (k, v) { if (window.full) throw new DOMException('full', 'QuotaExceededError'); return real.call(this, k, v); };
  });
  await open(page, { hash: 'html' });
  const note = page.getByRole('alert');
  await page.locator('#built').check();
  await expect(note).toContainText('Your progress is not being saved');
  await expect(page.locator('#mPct')).not.toHaveText('0%');
  await note.getByRole('button', { name: 'Close' }).click();
  await page.locator('#built').uncheck();
  await expect(note).toBeHidden();
  await page.evaluate(() => { window.full = false; });
  await page.locator('#built').check();
  await expect(note).toBeHidden();
  expect((await progress(page)).built).toEqual({ html: true });
});

test('the page opens when the browser blocks storage completely', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
  });
  const { errors } = await open(page);
  await expect(page.getByRole('alert')).toContainText('Your progress is not being saved');
  await page.locator('#next').click();
  await expect(page.locator('#lTitle')).toHaveText('CSS, zero to hero');
  expect(errors).toEqual([]);
});
