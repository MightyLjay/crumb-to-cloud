const { test, expect } = require('@playwright/test');
const { open, progress, axe } = require('./app');

async function write(page, { q, a, b, c = '', w = '' }) {
  const f = page.locator('#mkf');
  await f.locator('[name=q]').fill(q);
  await f.locator('[name=a]').fill(a);
  await f.locator('[name=b]').fill(b);
  await f.locator('[name=c]').fill(c);
  await f.locator('[name=w]').fill(w);
  await f.getByRole('button', { name: 'Add my question' }).click();
}
const mine = async page => ((await progress(page)) || {}).mine || [];

test('your own question joins the quiz, can be answered, and can be deleted', async ({ page }) => {
  await open(page, { hash: 'git' });
  await write(page, { q: 'What does `git stash` do?', a: 'Shelves changes', b: 'Deletes them', w: 'Bring them back with `git stash pop`.' });
  await expect(page.locator('#mkMsg')).toContainText('Added.');
  await expect(page.locator('#quiz .qmap button')).toHaveCount(9);
  await page.locator('#quiz .qmap .mine').click();
  await page.locator('#quiz .opts button', { hasText: 'Shelves changes' }).click();
  await expect(page.locator('#quiz .why')).toContainText('Correct. Bring them back with git stash pop.');
  await page.locator('#mine [data-del]').click();
  await expect(page.locator('#quiz .qmap button')).toHaveCount(8);
  expect(await mine(page)).toEqual([]);
});

test('markup in your own question is shown as text, never run', async ({ page }) => {
  const x = '"><img src=x onerror=window.hacked=1>';
  await open(page);
  await write(page, { q: x, a: x + 1, b: x + 2, c: x + 3, w: x });
  await page.locator('#quiz .qmap .mine').click();
  await page.locator('#quiz .opts button').first().click();
  await expect(page.locator('#quiz img, #mine img')).toHaveCount(0);
  expect(await page.evaluate(() => window.hacked)).toBeUndefined();
});

test('blank answers are refused and say why', async ({ page }) => {
  await open(page);
  await write(page, { q: '   ', a: ' ', b: ' ' });
  expect(await mine(page)).toEqual([]);
  await expect(page.locator('#mkMsg')).not.toBeEmpty();
});

test('a wrong answer that matches the right one is refused', async ({ page }) => {
  await open(page);
  await write(page, { q: 'Two and two?', a: 'Four', b: ' Four ' });
  expect(await mine(page)).toEqual([]);
  await expect(page.locator('#mkMsg')).toContainText('different');
  await write(page, { q: 'Two and two?', a: 'Four', b: 'Five', c: 'Four' });
  expect(await mine(page)).toEqual([]);
});

test('the “Added” message goes away when you move to another stop', async ({ page }) => {
  await open(page);
  await write(page, { q: 'One?', a: 'yes', b: 'no' });
  await expect(page.locator('#mkMsg')).toContainText('Added.');
  await page.locator('#next').click();
  await expect(page.locator('#mkMsg')).toBeEmpty();
});

const DAY = 864e5;
const own = n => ({ id: 'me-' + n, s: 'html', t: 'mc', q: `Mine ${n}?`, o: ['yes', 'no'], a: 0, w: '', mine: true });
const del = (page, n) => page.getByRole('button', { name: `Delete your question: Mine ${n}?` });
const undo = (page, n) => page.getByRole('button', { name: `Undo deleting your question: Mine ${n}?` });
const ids = async page => (await mine(page)).map(m => m.id);

test('Undo brings a deleted question back with its place and its memory', async ({ page }) => {
  const srs = { 'me-2': { b: 2, d: Date.now() + 2 * DAY, n: 4, r: 3 } };
  await open(page, { saved: { v: 2, mine: [1, 2, 3].map(own), srs } });
  await del(page, 2).click();
  await expect(page.locator('#mine li')).toHaveText([/^Mine 1\?/, /^Deleted: Mine 2\?/, /^Mine 3\?/]);
  await expect(page.locator('#quiz .qmap button')).toHaveCount(10);
  expect(await ids(page)).toEqual(['me-1', 'me-3']);
  expect((await progress(page)).srs).toEqual({});
  await undo(page, 2).click();
  await expect(page.locator('#mine li')).toHaveText([/^Mine 1\?/, /^Mine 2\?/, /^Mine 3\?/]);
  await expect(page.locator('#quiz .qmap button')).toHaveCount(11);
  await expect(page.locator('#quiz .qmap [data-qm="me-2"]')).toHaveAccessibleName(/67% locked in/);
  expect(await ids(page)).toEqual(['me-1', 'me-2', 'me-3']);
  expect((await progress(page)).srs).toEqual(srs);
});

test('several deleted questions can be brought back in any order', async ({ page }) => {
  for (const [gone, back] of [[[1, 3, 2], [2, 1, 3]], [[3, 2, 1], [3, 1, 2]], [[2, 1], [2, 1]]]) {
    await open(page);
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), ['webstack-v1', JSON.stringify({ v: 2, mine: [1, 2, 3].map(own) })]);
    await page.reload();
    for (const n of gone) await del(page, n).click();
    expect(await ids(page)).toHaveLength(3 - gone.length);
    for (const n of back) await undo(page, n).click();
    expect(await ids(page), `deleted ${gone}, back ${back}`).toEqual(['me-1', 'me-2', 'me-3']);
  }
});

test('Undo is offered until you move to another stop', async ({ page }) => {
  await open(page, { saved: { v: 2, mine: [own(1), own(2)] } });
  await del(page, 1).click();
  await write(page, { q: 'Three?', a: 'yes', b: 'no' });
  await expect(undo(page, 1)).toBeVisible();
  await page.locator('#next').click();
  await expect(page.locator('#mine li')).toHaveCount(0);
  await page.locator('#prev').click();
  await expect(page.locator('#mine li')).toHaveText([/^Mine 2\?/, /^Three\?/]);
});

test('a double click on Delete removes one question, and does not undo itself', async ({ page }) => {
  await open(page, { saved: { v: 2, mine: [own(1), own(2)] } });
  await del(page, 1).dblclick();
  await expect(undo(page, 1)).toBeVisible();
  expect(await ids(page)).toEqual(['me-2']);
});

test('the quiz on screen keeps its question and its count through Delete and Undo', async ({ page }) => {
  await open(page, { saved: { v: 2, mine: [own(1)] } });
  const [head, asked] = [page.locator('#quiz .qhead > span').first(), page.locator('#quiz .qq')];
  const text = await asked.innerText();
  await expect(head).toHaveText('Question 1 · 1 of 9 this round');
  await del(page, 1).click();
  await expect(head).toHaveText('Question 1 · 1 of 8 this round');
  await undo(page, 1).click();
  await expect(head).toHaveText('Question 1 · 1 of 9 this round');
  await expect(asked).toHaveText(text);
  for (let k = 0; k < 8; k++) await page.locator('#quiz [data-qz=skip]').click();
  await expect(asked).toHaveText('Mine 1?');
  // Deleting the last question ends the round, so Undo has to open it again.
  await del(page, 1).click();
  await expect(asked).toContainText('Round done');
  await undo(page, 1).click();
  await expect(asked).toHaveText('Mine 1?');
  await expect(head).toHaveText('Question 9, one you wrote · 9 of 9 this round');
  // Answered already: it is not asked again in this round, and still counts once.
  await page.locator('#quiz .opts button', { hasText: 'yes' }).click();
  await del(page, 1).click();
  await expect(asked).toContainText('Round done: 1 of 1 right.');
  await undo(page, 1).click();
  await expect(asked).toContainText('Round done: 1 of 1 right.');
});

for (const scheme of ['light', 'dark']) {
  test(`a deleted question and its Undo can be read in ${scheme} colours`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page, { saved: { v: 2, mine: [own(1)] } });
    await del(page, 1).click();
    await expect(undo(page, 1)).toBeVisible();
    expect(await axe(page)).toEqual([]);
  });
}
