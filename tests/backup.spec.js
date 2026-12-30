const fs = require('fs');
const { test, expect } = require('@playwright/test');
const { open, axe, progress } = require('./app');

const DAY = 864e5;
const own = (id, q) => ({ id, s: 'css', t: 'mc', q, o: ['yes', 'no'], a: 0, w: '', mine: true });
const card = b => ({ b, d: Date.now() + DAY, n: b, r: b });
// What the file holds, and different progress that is already on the page.
const inFile = () => ({
  v: 2, quiz: {}, built: { css: true, html: true }, hero: { 'hc-0-0': true }, code: { css: { css: '.row { color: teal }' } },
  srs: { 'css-0': card(3), 'css-1': card(1), 'me-1': card(2) }, chk: { css: true }, mine: [own('me-1', 'From the file?')], pred: { n: 2, ok: 1 },
  dive: { css: { seen: [0, 3], ok: [1], les: [2], at: { 0: 2, 3: 1 } } },
});
const onPage = () => ({ v: 2, srs: { 'css-2': card(1) }, mine: [own('me-9', 'Already here?')], code: { css: { css: '.row { color: red }' } } });

const file = (data, name = 'progress.json') => ({ name, mimeType: 'application/json', buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)) });
const backup = (data = inFile()) => file({ app: 'web-stack', saved: '2026-12-24T10:00:00.000Z', data });
const saveIt = page => page.getByRole('button', { name: 'Save to a file' });
const loadIt = page => page.getByRole('button', { name: 'Load from a file' });
const choose = async (page, f) => {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), loadIt(page).click()]);
  await chooser.setFiles(f);
};
const says = page => page.locator('#bkMsg');
const asks = page => page.getByRole('group', { name: 'Replace the progress on this page?' });

test('progress saved to a file comes back in a browser that has none', async ({ page, browser }) => {
  await open(page, { hash: 'css', saved: inFile() });
  const [download] = await Promise.all([page.waitForEvent('download'), saveIt(page).click()]);
  expect(download.suggestedFilename()).toMatch(/^web-stack-progress-\d{4}-\d\d-\d\d\.json$/);
  await expect(says(page)).toContainText(download.suggestedFilename());
  await expect(says(page)).toContainText('3 questions answered');
  await expect(says(page)).toContainText('2 3D parts opened');
  const text = fs.readFileSync(await download.path(), 'utf8');
  const saved = await progress(page);
  expect(JSON.parse(text)).toMatchObject({ app: 'web-stack', data: saved });

  const context = await browser.newContext();
  const other = await context.newPage();
  const { errors } = await open(other, { hash: 'css' });
  await choose(other, file(text));
  await expect(says(other)).toContainText('Loaded');
  await expect(asks(other)).toBeHidden(); // there was nothing to replace
  await expect(other.locator('#built')).toBeChecked();
  await expect(other.locator('#mine li')).toHaveText([/^From the file\?/]);
  await expect(other.locator('#ed')).toHaveValue('.row { color: teal }');
  await expect(other.locator('#mPct')).toHaveText(await page.locator('#mPct').innerText());
  await expect(other.locator('#mSub')).toContainText('1 of 120');
  await expect(other.locator('#vzSub')).toContainText('1 of 2');
  expect(await progress(other)).toEqual(saved);
  await other.reload();
  await expect(other.locator('#built')).toBeChecked();
  expect(errors).toEqual([]);
  await context.close();
});

test('parts found in the 3D count as progress, so they are saved and never replaced unasked', async ({ page }) => {
  await open(page, { hash: 'css', saved: { dive: { css: { seen: [], ok: [0, 1] } } } });
  await saveIt(page).click();
  await expect(says(page)).toContainText('2 parts found in 3D');
  await choose(page, backup());
  await expect(asks(page)).toBeVisible();
  expect((await progress(page)).dive.css.ok).toEqual([0, 1]);
});

test('finished lessons count as progress too', async ({ page }) => {
  await open(page, { hash: 'css', saved: { dive: { css: { seen: [], ok: [], les: [0, 2] }, js: { seen: [], ok: [], les: [1] } } } });
  await saveIt(page).click();
  await expect(says(page)).toContainText('3 3D lessons finished');
  await choose(page, backup());
  await expect(asks(page)).toBeVisible();
  expect((await progress(page)).dive.css.les).toEqual([0, 2]);
});

test('loading over other progress shows both and asks first', async ({ page }) => {
  await open(page, { hash: 'css', saved: onPage() });
  const before = await progress(page);
  await choose(page, backup());
  await expect(asks(page)).toBeVisible();
  await expect(page.locator('#bkQ')).toBeFocused();
  await expect(asks(page)).toContainText('24 December 2026');
  await expect(asks(page)).toContainText('3 questions answered, 2 projects built, 1 question of your own');
  await expect(asks(page)).toContainText('1 question answered, 1 question of your own');
  expect(await progress(page)).toEqual(before); // nothing happens before the answer

  await page.getByRole('button', { name: 'Keep what is here' }).click();
  await expect(asks(page)).toBeHidden();
  await expect(says(page)).toHaveText('Nothing was changed.');
  await expect(loadIt(page)).toBeFocused();
  expect(await progress(page)).toEqual(before);

  await choose(page, backup()); // the same file again
  await page.getByRole('button', { name: 'Replace it' }).click();
  await expect(asks(page)).toBeHidden();
  await expect(says(page)).toContainText('Loaded');
  await expect(loadIt(page)).toBeFocused();
  await expect(page.locator('#mine li')).toHaveText([/^From the file\?/]);
  const now = await progress(page);
  expect(Object.keys(now.srs).sort()).toEqual(['css-0', 'css-1', 'me-1']);
  expect(now.code).toEqual(inFile().code);
});

test('loading a file ends a running review, and a question you just deleted stays gone', async ({ page }) => {
  const { errors } = await open(page, { hash: 'css', saved: onPage() });
  await page.locator('#mine [data-del]').click();
  await expect(page.locator('#mine .gone')).toHaveCount(1);
  await page.locator('#rv').click();
  await expect(page.locator('#panel')).toContainText('Review · 1 of');
  await choose(page, backup());
  await page.getByRole('button', { name: 'Replace it' }).click();
  await expect(page.locator('#panel')).toContainText('Stop 2 of 15');
  await expect(page.locator('#rv')).toHaveText('Start a review');
  await expect(page.locator('#mine .gone')).toHaveCount(0);
  await expect(page.locator('#quiz .qhead')).toContainText('1 of 9 this round');
  expect(errors).toEqual([]);
});

test('a file that is not a progress file changes nothing and says so', async ({ page }) => {
  const { errors } = await open(page, { hash: 'css', saved: onPage() });
  const before = await progress(page);
  const wrong = {
    'a picture': file('\u0089PNG\r\n'), 'nothing': file(''), 'half a file': file(JSON.stringify({ app: 'web-stack', data: inFile() }).slice(0, -9)),
    'a list': file([1, 2]), 'other JSON': file({ name: 'package' }), 'no data': file({ app: 'web-stack' }), 'data that is a list': file({ app: 'web-stack', data: [] }),
  };
  for (const [name, f] of Object.entries(wrong)) {
    await choose(page, f);
    await expect(says(page), name).toHaveText('That is not a progress file from this page. Nothing was changed.');
    await expect(asks(page), name).toBeHidden();
    await choose(page, backup({})); // a real file, but empty
    await expect(says(page), name).toHaveText('There is no progress in that file. Nothing was changed.');
  }
  await choose(page, file('x'.repeat(5e6 + 1)));
  await expect(says(page)).toHaveText('That file is too big to be a progress file. Nothing was changed.');
  expect(await progress(page)).toEqual(before);
  expect(errors).toEqual([]);
});

test('a wrong file also withdraws the question about the file before it', async ({ page }) => {
  await open(page, { hash: 'css', saved: onPage() });
  await choose(page, backup());
  await expect(asks(page)).toBeVisible();
  await choose(page, file('oops'));
  await expect(asks(page)).toBeHidden();
});

test('markup and damage inside a file stay harmless', async ({ page }) => {
  const bad = '<img src=x onerror="window.hacked=1">';
  const { errors } = await open(page, { hash: 'css' });
  await choose(page, file({
    app: 'web-stack', saved: bad,
    data: { ...inFile(), mine: [{ ...own(`">${bad}`, bad), o: [bad, 'no'], w: bad }, { id: 'half' }, null], srs: { 'css-0': { b: 99, d: 9e15, n: 1, r: 1 }, 'css-1': 'x', nope: card(1) }, code: { css: { css: 5 } }, pred: bad },
  }));
  await expect(says(page)).toContainText('Loaded: 1 question answered, 2 projects built, 1 question of your own');
  await expect(page.locator('#mine li')).toHaveCount(1);
  await page.locator('#quiz .qmap button').last().click();
  await page.locator('#quiz .opts button').first().click();
  await expect(page.locator('#mine img, #quiz img, #backup img')).toHaveCount(0);
  expect((await progress(page)).srs['css-0'].d).toBeLessThan(Date.now() + 36 * DAY);
  expect(await page.evaluate(() => window.hacked)).toBeUndefined();
  expect(errors).toEqual([]);
});

test('with nothing done yet there is nothing to save', async ({ page }) => {
  await open(page);
  let downloads = 0;
  page.on('download', () => downloads++);
  await saveIt(page).click();
  await expect(says(page)).toHaveText('There is nothing to save yet. Answer a question first.');
  expect(downloads).toBe(0);
});

test('when the browser stores nothing, a file still keeps your progress', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
  });
  await open(page, { hash: 'css' });
  await expect(page.getByRole('alert')).toContainText('save it to a file');
  await page.locator('#noSaveX').click();
  await page.locator('#built').check();
  const [download] = await Promise.all([page.waitForEvent('download'), saveIt(page).click()]);
  expect(JSON.parse(fs.readFileSync(await download.path(), 'utf8')).data.built).toEqual({ css: true });
});

test.describe('inside a host that saves files for the page', () => {
  // answer: what the host does with the file; 'none' means it cannot save here
  const host = (page, answer) => page.addInitScript(answer => {
    window.given = [];
    const save = async f => { window.given.push(f); if (answer !== 'saved') throw Object.assign(new Error('no'), { code: answer }); return { status: 'saved' }; };
    window.claude = { use: async name => (name === 'downloads' && answer !== 'none' ? { save } : null) };
  }, answer);

  test('the host gets the file', async ({ page }) => {
    await host(page, 'saved');
    await open(page, { hash: 'css', saved: inFile() });
    await saveIt(page).click();
    await expect(says(page)).toContainText(/^Saved as web-stack-progress-[-\d]+\.json/);
    const [given] = await page.evaluate(() => window.given);
    expect(given.filename).toMatch(/^web-stack-progress-[-\d]+\.json$/);
    expect(JSON.parse(given.data)).toMatchObject({ app: 'web-stack', data: await progress(page) });
  });

  test('it says so while the host takes its time', async ({ page }) => {
    await page.addInitScript(() => { window.claude = { use: () => new Promise(() => {}) }; });
    await open(page, { hash: 'css', saved: inFile() });
    await saveIt(page).click();
    await expect(says(page)).toHaveText('Preparing the file…');
  });

  for (const [answer, words] of [
    ['declined', 'Nothing was saved.'],
    ['rate_limited', 'Nothing was saved. Wait a moment, then try again.'],
    ['unavailable', 'Files cannot be saved here. Open this page in a web browser and try again.'],
    ['none', 'Files cannot be saved here. Open this page in a web browser and try again.'],
  ]) {
    test(`it says what happened: ${answer}`, async ({ page }) => {
      await host(page, answer);
      const { errors } = await open(page, { hash: 'css', saved: inFile() });
      await saveIt(page).click();
      await expect(says(page)).toHaveText(words);
      expect(errors).toEqual([]);
    });
  }
});

for (const scheme of ['day', 'night']) {
  test(`the backup part is accessible and fits a small phone (${scheme})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, { hash: 'css', saved: onPage(), night: scheme === 'night' });
    await page.getByRole('link', { name: 'Backup' }).click();
    await expect(page.locator('#backup h2')).toBeFocused();
    await choose(page, backup());
    await expect(asks(page)).toBeVisible();
    expect(await axe(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    for (const b of await page.locator('#backup button:visible').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  });
}
