// The day and night colours, without the 3D model.
const { test, expect } = require('@playwright/test');
const { open, progress, KEY } = require('./app');

const html = page => page.locator('html');
const button = page => page.getByRole('button', { name: 'Night colours' });
const isNight = (page, yes) => expect(html(page)).toHaveCSS('color-scheme', yes ? 'dark' : 'light');

test('the page starts by day, whatever the computer or the host prefers', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page);
  await isNight(page, false);
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  await isNight(page, false);
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(226, 244, 255)');
});

test('the night button is remembered, keeps your progress, and can be turned off', async ({ page }) => {
  const saved = { v: 2, built: { css: true } };
  await open(page, { saved });
  await button(page).focus();
  await page.keyboard.press('Enter');
  await isNight(page, true);
  await expect(button(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#say')).toHaveText('Night colours are on.');
  expect(await progress(page)).toMatchObject({ night: true, built: { css: true } });

  await page.reload();
  await isNight(page, true);
  await expect(button(page)).toHaveAttribute('aria-pressed', 'true');
  await button(page).click();
  await isNight(page, false);
  const now = await progress(page);
  expect(now.night).toBeUndefined();
  expect(now.built).toEqual({ css: true });
});

test('a damaged night setting means day, and the button still works', async ({ page }) => {
  const { errors } = await open(page, { saved: { v: 2, night: 'yes' } });
  await isNight(page, false);
  await button(page).click();
  await isNight(page, true);
  expect(errors).toEqual([]);
});

test('the night colours are there from the first moment, without a white flash', async ({ page }) => {
  await page.addInitScript(k => { try { localStorage.setItem(k, '{"v":2,"night":true}'); } catch { /* a sandboxed frame */ } }, KEY);
  await page.addInitScript(() => {
    new MutationObserver((_, o) => {
      if (!document.body) return;
      o.disconnect();
      window.first = getComputedStyle(document.documentElement).colorScheme;
    }).observe(document, { childList: true, subtree: true });
  });
  await open(page);
  expect(await page.evaluate(() => window.first)).toBe('dark');
});

test('progress from a file brings its day or night colours', async ({ page }) => {
  await open(page, { hash: 'css' });
  const data = JSON.stringify({ app: 'web-stack', saved: '2026-12-24T10:00:00.000Z', data: { v: 2, built: { css: true }, night: true } });
  await page.locator('#bkFile').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(data) });
  await expect(page.locator('#bkMsg')).toContainText('Loaded');
  await isNight(page, true);
  await expect(button(page)).toHaveAttribute('aria-pressed', 'true');
});
