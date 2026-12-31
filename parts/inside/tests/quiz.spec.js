const { test, expect } = require('@playwright/test');
const { open, progress } = require('./app');

const DAY = 864e5;
const question = (page, id) => page.evaluate(id => window.__app.QIX[id], id);
const show = (page, id) => page.locator(`#quiz [data-qm="${id}"]`).click();
const card = page => page.locator('#quiz .card');

test('a right answer is confirmed, explained and scheduled for tomorrow', async ({ page }) => {
  await open(page, { hash: 'html', hooks: true });
  const q = await question(page, 'html-0');
  await show(page, 'html-0');
  await card(page).locator(`[data-o="${q.a}"]`).click();

  await expect(card(page).locator('.why')).toContainText('Correct.');
  await expect(card(page).locator('.why .qe')).toContainText('In real life');
  await expect(page.locator('#quiz .mem')).toContainText('Next review tomorrow');
  const { srs } = await progress(page);
  expect(srs['html-0'].b).toBe(1);
  expect(srs['html-0'].d - Date.now()).toBeGreaterThan(DAY - 60_000);
});

test('a wrong answer shows the right one and is due straight away', async ({ page }) => {
  await open(page, { hash: 'html', hooks: true });
  const q = await question(page, 'html-0');
  await show(page, 'html-0');
  await card(page).locator(`.opts button:not([data-o="${q.a}"])`).first().click();

  await expect(card(page).locator('.why')).toContainText('Not quite.');
  await expect(card(page).locator('.right')).toHaveAttribute('data-o', String(q.a));
  await expect(card(page).locator('.opts button:enabled')).toHaveCount(0);
  await expect(page.locator('#rv')).toHaveText('Review: 1 due');
  expect((await progress(page)).srs['html-0'].b).toBe(0);
});

test('an order question can be undone, then graded', async ({ page }) => {
  await open(page, { hash: 'html', hooks: true });
  await show(page, 'html-5');
  const pick = i => card(page).locator(`.pool [data-p="${i}"]`).click();
  await pick(2);
  await expect(card(page).locator('.ordl li')).toHaveCount(1);
  await card(page).locator('[data-u]').click();
  await expect(card(page).locator('.ordl li')).toHaveCount(0);
  for (const i of [0, 1, 2, 3]) await pick(i);
  await expect(card(page).locator('.why')).toContainText('Correct.');
});

test('a wrong order shows the right one', async ({ page }) => {
  await open(page, { hash: 'html', hooks: true });
  await show(page, 'html-5');
  for (const i of [1, 0, 2, 3]) await card(page).locator(`.pool [data-p="${i}"]`).click();
  await expect(card(page).locator('.why')).toContainText('The right order: <html>, then <body>, then <main>, then <h1>.');
  expect((await progress(page)).srs['html-5'].b).toBe(0);
});

test('a typed answer ignores case and quotes, and an empty one is not graded', async ({ page }) => {
  await open(page, { hash: 'html', hooks: true });
  await show(page, 'html-3');
  await card(page).getByRole('button', { name: 'Check' }).click();
  await expect(card(page).locator('.why')).toBeHidden();
  await card(page).locator('input').fill('   ');
  await card(page).getByRole('button', { name: 'Check' }).click();
  await expect(card(page).locator('.why')).toBeHidden();
  await card(page).locator('input').fill(' "HREF" ');
  await card(page).locator('input').press('Enter');
  await expect(card(page).locator('.why')).toContainText('Correct.');
});

test('“I had it right” turns a missed typed answer into a right one', async ({ page }) => {
  await open(page, { hash: 'html', hooks: true });
  await show(page, 'html-3');
  await card(page).locator('input').fill('href attribute');
  await card(page).locator('input').press('Enter');
  await expect(card(page).locator('.why')).toContainText('The answer is href.');
  await card(page).getByRole('button', { name: 'I had it right, count it' }).click();
  await expect(card(page).locator('.why')).toContainText('Counted as right.');
  expect((await progress(page)).srs['html-3'].b).toBe(1);
});

test('markup typed as an answer is shown as text, never run', async ({ page }) => {
  await open(page, { hash: 'html', hooks: true });
  await show(page, 'html-3');
  await card(page).locator('input').fill('<img src=x onerror=window.hacked=1>');
  await card(page).locator('input').press('Enter');
  await expect(card(page).locator('.why img')).toHaveCount(0);
  expect(await page.evaluate(() => window.hacked)).toBeUndefined();
});

test('a full round ends with a score, and can be repeated', async ({ page }) => {
  await open(page, { hash: 'css', hooks: true });
  for (let i = 0; i < 8; i++) {
    const id = await page.locator('#quiz .qmap .now').getAttribute('data-qm');
    const q = await question(page, id);
    if (q.t === 'mc') await card(page).locator(`[data-o="${q.a}"]`).click();
    else if (q.t === 'ord') for (let k = 0; k < q.o.length; k++) await card(page).locator(`.pool [data-p="${k}"]`).click();
    else { await card(page).locator('input').fill(q.a[0]); await card(page).locator('input').press('Enter'); }
    await page.locator('#quiz [data-qz=next]').click();
  }
  await expect(page.locator('#quiz')).toContainText('Round done: 8 of 8 right.');
  await page.locator('#quiz [data-qz=again]').click();
  await expect(card(page)).toBeVisible();
  // 8 answers remembered once, out of 8 questions, 1 build and 1 challenge
  await expect(page.locator('#panel .facts')).toContainText('27%');
});

test('an answer remembered on three separate days is locked in', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-01T09:00:00') });
  await open(page, { hash: 'html', hooks: true });
  const q = await question(page, 'html-0');
  const answer = async () => { await show(page, 'html-0'); await card(page).locator(`[data-o="${q.a}"]`).click(); };
  await answer();
  await answer();
  expect((await progress(page)).srs['html-0'].b).toBe(1); // same day: no extra credit
  await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
  await answer();
  await page.clock.setFixedTime(new Date('2026-12-05T11:00:00'));
  await answer();
  expect((await progress(page)).srs['html-0'].b).toBe(3);
  await expect(page.locator('#mSub')).toContainText('1 of 120 answers locked in');
});

test('answers survive a reload', async ({ page }) => {
  await open(page, { hash: 'html', hooks: true });
  const q = await question(page, 'html-0');
  await show(page, 'html-0');
  await card(page).locator(`[data-o="${q.a}"]`).click();
  await page.reload();
  await expect(page.locator('#quiz [data-qm="html-0"]')).toHaveAttribute('aria-label', 'Question 1: 33% locked in');
});

test('skipping every question does not claim a score', async ({ page }) => {
  await open(page, { hash: 'css' });
  for (let i = 0; i < 8; i++) await page.locator('#quiz [data-qz=skip]').click();
  await expect(page.locator('#quiz .qq')).toHaveText('Round done. You skipped every question.');
});

test('a wrong choice names the right answer in words', async ({ page }) => {
  await open(page, { hash: 'html', hooks: true });
  const q = await question(page, 'html-0');
  await show(page, 'html-0');
  await card(page).locator(`.opts button:not([data-o="${q.a}"])`).first().click();
  const plain = q.o[q.a].replace(/`/g, '').replace(/\.$/, '');
  await expect(card(page).locator('.why')).toContainText(`Not quite. The right answer: ${plain}.`);
});

test('a question added after the last one does not become the current one', async ({ page }) => {
  await open(page, { hash: 'css' });
  for (let i = 0; i < 8; i++) await page.locator('#quiz [data-qz=skip]').click();
  for (const [name, text] of [['q', 'Mine?'], ['a', 'yes'], ['b', 'no']]) await page.locator(`#mkf [name=${name}]`).fill(text);
  await page.locator('#mkf .btn').click();
  await expect(page.locator('#quiz .qmap button')).toHaveCount(9);
  await expect(page.locator('#quiz .qmap [aria-current]')).toHaveCount(0);
  await page.locator('#quiz .qmap button.mine').click();
  await expect(page.locator('#quiz .qq')).toHaveText('Mine?');
});
