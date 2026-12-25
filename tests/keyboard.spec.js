const { test, expect } = require('@playwright/test');
const { open } = require('./app');

const panel = page => page.locator('#panel');
const press = async (page, locator, key = 'Enter') => { await locator.focus(); await page.keyboard.press(key); };

test('the journey buttons keep the keyboard focus, also when a step comes by itself', async ({ page }) => {
  await page.clock.install();
  await open(page);
  await press(page, page.locator('#play'));
  await panel(page).getByRole('button', { name: 'Pause' }).focus();
  await page.clock.runFor(4400);
  await expect(panel(page)).toContainText('step 2 of');
  await expect(panel(page).getByRole('button', { name: 'Pause' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panel(page).getByRole('button', { name: 'Play' })).toBeFocused();
  await press(page, panel(page).getByRole('button', { name: 'Next' }));
  await expect(panel(page).getByRole('button', { name: 'Next' })).toBeFocused();
  for (let k = 0; k < 2; k++) await press(page, panel(page).getByRole('button', { name: 'Back' }));
  await expect(panel(page)).toContainText('step 1 of');
  await expect(panel(page).getByRole('button', { name: 'Play' })).toBeFocused();
  await press(page, panel(page).getByRole('button', { name: 'Exit' }));
  await expect(panel(page).locator('h2')).toBeFocused();
});

test('stops chosen on the scale stay focused', async ({ page }) => {
  await open(page);
  await press(page, page.locator('#ticks button').nth(4));
  await expect(page.locator('#lTitle')).toContainText('HTTP');
  await expect(page.locator('#ticks button').nth(4)).toBeFocused();
});

test('pictures keep the focus through a prediction and back to the first step', async ({ page }) => {
  await open(page, { hash: 'css', hooks: true });
  const [step] = await page.evaluate(() => window.__app.PRED.css[1]);
  const fig = page.locator('.viz[data-v="1"]');
  for (let k = 0; k <= step; k++) await press(page, fig.locator('[data-a=next]'));
  await expect(fig.locator('.pr button').first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(fig.locator('[data-a=next]')).toBeFocused();
  while (await fig.locator('[data-a=prev]').isEnabled()) await press(page, fig.locator('[data-a=prev]'));
  await expect(fig.locator('[data-a=next]')).toBeFocused();
});

test('the scene buttons hand over the focus at both ends', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await open(page);
  const [back, next] = [page.locator('#lbar [data-b="-1"]'), page.locator('#lbar [data-b="1"]')];
  for (let k = 0; k < 4; k++) await press(page, next);
  await expect(page.locator('#bPos')).toHaveText('5 of 5');
  await expect(back).toBeFocused();
  for (let k = 0; k < 4; k++) await press(page, back);
  await expect(next).toBeFocused();
});

test('deleting your own question moves the focus to its Undo, one Tab before the next question', async ({ page }) => {
  const mine = [1, 2].map(n => ({ id: 'me-' + n, s: 'html', t: 'mc', q: `Mine ${n}?`, o: ['yes', 'no'], a: 0, w: '', mine: true }));
  await open(page, { saved: { v: 2, mine } });
  const button = name => page.getByRole('button', { name });
  await press(page, page.locator('#mine button').first());
  await expect(button('Undo deleting your question: Mine 1?')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(button('Delete your question: Mine 1?')).toBeFocused();
  await expect(page.locator('#say')).toHaveText('Your question is back.');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(button('Delete your question: Mine 2?')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(button('Undo deleting your question: Mine 2?')).toBeFocused();
});

test('ending a review puts the focus back on the stop', async ({ page }) => {
  await open(page);
  await page.locator('#rv').click();
  await press(page, panel(page).getByRole('button', { name: 'End review' }));
  await expect(panel(page).locator('h2')).toBeFocused();
});

test('Push to main keeps the focus while the pipeline runs', async ({ page }) => {
  await open(page, { hash: 'deploy' });
  await press(page, page.locator('#dRun'));
  await expect(page.locator('#dNote')).toContainText('Running');
  await expect(page.locator('#dRun')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#dNote')).toContainText('Live.', { timeout: 8000 });
  await expect(page.locator('#pipe .ok')).toHaveCount(6);
});

test('links that scroll to a section bring the keyboard along', async ({ page }) => {
  await open(page);
  const links = page.getByRole('navigation', { name: 'Sections' });
  for (const [name, target] of [['Lessons', '#lTitle'], ['Request journey', '#journey h2'], ['Road map', '#road h2'], ['Backup', '#backup h2'], ['The model', '#model']]) {
    await press(page, links.getByRole('link', { name }));
    await expect(page.locator(target), name).toBeFocused();
  }
  await press(page, page.getByRole('button', { name: 'Open the HTML lessons' }));
  await expect(page.locator('#lTitle')).toBeFocused();
});

test('actions that jump up to the model bring the keyboard along', async ({ page }) => {
  await open(page);
  await press(page, page.locator('#steps button').nth(3));
  await expect(panel(page).locator('h2')).toBeFocused();
  await expect(panel(page)).toContainText('step 4 of');
  await press(page, page.locator('#bars button').nth(2));
  await expect(panel(page).locator('h2')).toHaveText('JavaScript');
  await expect(panel(page).locator('h2')).toBeFocused();
  await press(page, page.locator('#rv'));
  await expect(panel(page).locator('.qq')).toBeFocused();
});
