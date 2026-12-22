const { test, expect } = require('@playwright/test');
const { open, progress } = require('./app');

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
