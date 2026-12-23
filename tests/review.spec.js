const { test, expect } = require('@playwright/test');
const { open, progress } = require('./app');

const panel = page => page.locator('#panel');
const due = ids => ({ v: 2, srs: Object.fromEntries(ids.map(id => [id, { b: 1, d: 1000, n: 1, r: 1 }])) });

// Answers whichever question the review is showing.
async function answer(page, right = true) {
  const text = await panel(page).locator('.qq').innerText();
  const q = await page.evaluate(text => {
    const plain = s => s.replace(/`/g, '');
    const { QIX, getP } = window.__app;
    return Object.values(QIX).concat(getP().mine).find(q => plain(q.q) === text);
  }, text);
  const c = panel(page).locator('.card');
  if (q.t === 'mc') await c.locator(right ? `[data-o="${q.a}"]` : `.opts button:not([data-o="${q.a}"])`).first().click();
  else if (q.t === 'ord') {
    const order = q.o.map((_, i) => i);
    if (!right) order.reverse();
    for (const k of order) await c.locator(`.pool [data-p="${k}"]`).click();
  } else {
    await c.locator('input').fill(right ? q.a[0] : 'no idea');
    await c.locator('input').press('Enter');
  }
  return q.id;
}

test('a first review offers five new questions and ends with a score', async ({ page }) => {
  await open(page, { hooks: true });
  await page.locator('#rv').click();
  await expect(panel(page)).toContainText('Review · 1 of 5');
  await expect(page.locator('#rv')).toHaveText('End the review');
  for (let i = 0; i < 5; i++) { await answer(page); await panel(page).locator('[data-r=next]').click(); }
  await expect(panel(page)).toContainText('5 of 5 remembered');
  await expect(panel(page)).toContainText('Your next question is due tomorrow.');
  await panel(page).getByRole('button', { name: 'Back to the model' }).click();
  await expect(panel(page)).toContainText('Stop 1 of 15');
  await expect(page.locator('#rv')).toHaveText('Start a review');
});

test('a review adds five new questions to the due ones, and a remembered one moves out to three days', async ({ page }) => {
  await open(page, { hooks: true, saved: due(['sql-0', 'git-2']) });
  await expect(page.locator('#rv')).toHaveText('Review: 2 due');
  await page.locator('#rv').click();
  await expect(panel(page)).toContainText('Review · 1 of 7');
  const seen = [];
  for (let i = 0; i < 7; i++) { seen.push(await answer(page)); await panel(page).locator('[data-r=next]').click(); }
  expect(seen).toEqual(expect.arrayContaining(['sql-0', 'git-2']));
  const { srs } = await progress(page);
  expect(srs['sql-0'].b).toBe(2);
  expect(Math.round((srs['sql-0'].d - Date.now()) / 864e5)).toBe(3);
});

test('a missed question comes back once in the same review', async ({ page }) => {
  await open(page, { hooks: true });
  await page.locator('#rv').click();
  const missed = await answer(page, false);
  await panel(page).locator('[data-r=next]').click();
  await expect(panel(page)).toContainText('Review · 2 of 6');
  let last;
  for (let i = 0; i < 5; i++) { last = await answer(page); await panel(page).locator('[data-r=next]').click(); }
  expect(last).toBe(missed);
  await expect(panel(page)).toContainText('5 of 6 remembered');
});

test('choosing a stop or the journey ends the review', async ({ page }) => {
  await open(page);
  await page.locator('#rv').click();
  await page.locator('#next').click();
  await expect(panel(page)).toContainText('Stop 2 of 15');
  await page.locator('#rv').click();
  await page.locator('#play').click();
  await expect(panel(page)).toContainText('Request journey · step 1');
  await page.locator('#rv').click();
  await expect(panel(page)).toContainText('Review · 1 of 5');
  await expect(page.locator('#play')).toHaveText('Watch a request travel');
});

test('deleting your own question during a review does not cut the review short', async ({ page }) => {
  const saved = { v: 2, mine: [{ id: 'me-1', s: 'html', t: 'mc', q: 'Mine?', o: ['yes', 'no'], a: 0, w: '', mine: true }], srs: { 'me-1': { b: 1, d: 1000, n: 1, r: 1 } } };
  await open(page, { hooks: true, saved });
  await page.locator('#rv').click();
  await expect(panel(page)).toContainText('of 6');
  await page.locator('#mine [data-del]').click();
  let answered = 0;
  while (await panel(page).locator('.card').count()) {
    const mine = (await panel(page).locator('.qq').innerText()) === 'Mine?';
    if (mine) { await panel(page).locator('[data-r=skip]').click(); continue; }
    await answer(page); answered++;
    await panel(page).locator('[data-r=next]').click();
  }
  expect(answered).toBe(5);
  expect((await progress(page)).srs['me-1']).toBeUndefined();
});

test('deleting a question that waits its turn only shortens the review', async ({ page }) => {
  const mine = n => ({ id: 'me-' + n, s: 'html', t: 'mc', q: `Mine ${n}?`, o: ['yes', 'no'], a: 0, w: '', mine: true });
  const srs = Object.fromEntries([1, 2, 3].map(n => ['me-' + n, { b: 1, d: 1000, n: 1, r: 1 }]));
  await open(page, { hooks: true, saved: { v: 2, mine: [1, 2, 3].map(mine), srs } });
  await page.locator('#rv').click();
  await expect(panel(page)).toContainText('Review · 1 of 8');
  const shown = await panel(page).locator('.qq').innerText();
  const other = [1, 2, 3].find(n => shown !== `Mine ${n}?`);
  await page.locator(`#mine [data-del="me-${other}"]`).click();
  await expect(panel(page)).toContainText('Review · 1 of 7');
  await expect(panel(page).locator('.qq')).toHaveText(shown);
});

test('Undo puts a deleted question back into the running review', async ({ page }) => {
  const mine = n => ({ id: 'me-' + n, s: 'html', t: 'mc', q: `Mine ${n}?`, o: ['yes', 'no'], a: 0, w: '', mine: true });
  const srs = Object.fromEntries([1, 2].map(n => ['me-' + n, { b: 1, d: 1000, n: 1, r: 1 }]));
  for (const which of ['shown', 'waiting']) {
    await open(page, { hooks: true });
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), ['webstack-v1', JSON.stringify({ v: 2, mine: [1, 2].map(mine), srs })]);
    await page.reload();
    await page.locator('#rv').click();
    const shown = await panel(page).locator('.qq').innerText();
    const n = [1, 2].find(n => (shown === `Mine ${n}?`) === (which === 'shown'));
    const button = page.locator('#mine button').nth(n - 1);
    await button.click();
    await expect(panel(page)).toContainText('Review · 1 of 6');
    await expect(button).toBeFocused();
    await button.click();
    await expect(panel(page)).toContainText('Review · 1 of 7');
    const seen = [];
    while (await panel(page).locator('.card').count()) {
      seen.push(await panel(page).locator('.qq').innerText());
      await panel(page).locator('[data-r=skip]').click();
    }
    expect(seen.filter(q => q === `Mine ${n}?`), which).toHaveLength(1);
    expect(seen).toHaveLength(7);
  }
});

test('skipping every question does not claim a score', async ({ page }) => {
  await open(page);
  await page.locator('#rv').click();
  for (let i = 0; i < 5; i++) await panel(page).locator('[data-r=skip]').click();
  await expect(panel(page).locator('h2')).toHaveText('You skipped them all');
  await expect(panel(page)).not.toContainText(/\d of \d/);
});

test('answering in a review also updates the lesson quiz on the page', async ({ page }) => {
  await open(page, { hooks: true, saved: due(['html-0']) });
  await page.locator('#rv').click();
  let id;
  do { id = await answer(page); await panel(page).locator('[data-r=next]').click(); } while (id !== 'html-0');
  await expect(page.locator('#quiz [data-qm="html-0"]')).toHaveAttribute('aria-label', 'Question 1: 67% locked in');
});

test('a review starts with missed questions, then the others that are due, then new ones', async ({ page }) => {
  const day = 864e5, now = Date.now();
  const srs = { 'css-0': { b: 2, d: now - 9 * day, n: 2, r: 2 }, 'sql-0': { b: 0, d: now - day, n: 1, r: 0 }, 'git-2': { b: 1, d: now - 5 * day, n: 1, r: 1 }, 'ts-1': { b: 0, d: now - 2 * day, n: 1, r: 0 } };
  for (let round = 0; round < 4; round++) {
    await open(page, { hooks: true, saved: { v: 2, srs } });
    await page.locator('#rv').click();
    const seen = [];
    for (let i = 0; i < 5; i++) { seen.push(await answer(page)); await panel(page).locator('[data-r=next]').click(); }
    expect(seen.slice(0, 2).sort()).toEqual(['sql-0', 'ts-1']);
    expect(seen.slice(2, 4).sort()).toEqual(['css-0', 'git-2']);
    expect(srs).not.toHaveProperty(seen[4]);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  }
});
