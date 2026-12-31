const { test, expect } = require('@playwright/test');
const { open, progress } = require('./app');

const panel = page => page.locator('#panel');

test('the scale, the buttons, the road map and the address all move between stops', async ({ page }) => {
  await open(page);
  await expect(panel(page)).toContainText('Stop 1 of 15');
  await page.locator('#next').click();
  await expect(page.locator('#lTitle')).toHaveText('CSS, zero to hero');
  await expect(page).toHaveURL(/#css$/);
  await page.locator('#prev2').click();
  await expect(page).toHaveURL(/#html$/);
  await page.locator('#ticks button').nth(8).click();
  await expect(page.locator('#lTitle')).toHaveText('SQL, zero to hero');
  await page.locator('#bars button').nth(3).click();
  await expect(page).toHaveURL(/#git$/);
  await page.evaluate(() => { location.hash = 'perf'; });
  await expect(page.locator('#lTitle')).toHaveText('Performance, zero to hero');
});

test('an unknown address opens the first stop', async ({ page }) => {
  await open(page, { hash: 'nope' });
  await expect(panel(page)).toContainText('Stop 1 of 15');
});

test('“I built it” is kept per stop', async ({ page }) => {
  await open(page);
  await page.locator('#built').check();
  await page.locator('#next').click();
  await expect(page.locator('#built')).not.toBeChecked();
  await page.locator('#prev').click();
  await expect(page.locator('#built')).toBeChecked();
  expect((await progress(page)).built).toEqual({ html: true });
});

test('the journey plays, pauses, steps, replays and exits', async ({ page }) => {
  await page.clock.install();
  await open(page);
  await page.locator('#play').click();
  await expect(panel(page)).toContainText('step 1 of');
  await page.clock.runFor(4400);
  await expect(panel(page)).toContainText('step 2 of');
  await panel(page).getByRole('button', { name: 'Pause' }).click();
  await page.clock.runFor(9000);
  await expect(panel(page)).toContainText('step 2 of');
  const total = await page.locator('#steps button').count();
  for (let k = 2; k < total; k++) await panel(page).getByRole('button', { name: 'Next' }).click();
  await expect(panel(page)).toContainText(`step ${total} of ${total}`);
  await panel(page).getByRole('button', { name: 'Replay' }).click();
  await expect(panel(page)).toContainText('step 1 of');
  await panel(page).getByRole('button', { name: 'Exit' }).click();
  await expect(panel(page)).toContainText('Stop 1 of 15');
  await expect(page.locator('#steps .on')).toHaveCount(0);
});

test('a real-life scene steps forward and back, and remembers its labels', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 }); // wider windows also step on scroll
  await open(page);
  await expect(page.locator('#bPos')).toHaveText('1 of 5');
  await expect(page.locator('#lbar [data-b="-1"]')).toBeDisabled();
  await page.locator('#lbar [data-b="1"]').click();
  await expect(page.locator('#bPos')).toHaveText('2 of 5');
  await page.locator('#lbar [data-m="2"]').click();
  await page.reload();
  await expect(page.locator('#lbar [data-m="2"]')).toHaveAttribute('aria-pressed', 'true');
});

test('a picture asks for a prediction once, then goes on', async ({ page }) => {
  await open(page, { hash: 'css', hooks: true });
  const [step, , , right] = await page.evaluate(() => window.__app.PRED.css[1]);
  const fig = page.locator('.viz[data-v="1"]');
  for (let k = 0; k <= step; k++) await fig.locator('[data-a=next]').click();
  await expect(fig.locator('.st')).toContainText('Predict first.');
  await fig.locator(`.pr [data-p="${right}"]`).click();
  await expect(fig.locator('.st')).toContainText('You predicted right.');
  await expect(page.locator('#vzSub')).toContainText('1 of 1 right');
  await fig.locator('[data-a=prev]').click();
  await fig.locator('[data-a=next]').click();
  await expect(fig.locator('.pr')).toBeEmpty();
});

test('Previous is off on the first stop and Next is off on the last', async ({ page }) => {
  await open(page);
  for (const id of ['#prev', '#prev2']) await expect(page.locator(id)).toBeDisabled();
  await page.locator('#ticks button').last().click();
  for (const id of ['#next', '#next2']) await expect(page.locator(id)).toBeDisabled();
  for (const id of ['#prev', '#prev2']) await expect(page.locator(id)).toBeEnabled();
  await page.locator('#next').click({ force: true });
  await expect(page.locator('#lTitle')).toHaveText('Hero skills, zero to hero');
});
