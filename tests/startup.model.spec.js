const { test, expect } = require('@playwright/test');
const { open } = require('./app');

const note = page => page.locator('#nogl');

test('lessons work while the 3D libraries are still downloading', async ({ page }) => {
  await open(page, { model: 'hang' });
  await expect(note(page)).toContainText('Loading the 3D model');
  await page.locator('#next').click();
  await expect(page.locator('#lTitle')).toHaveText('CSS, zero to hero');
  await page.locator('#play').click();
  await expect(page.locator('#panel')).toContainText('step 1 of');
});

test('a font host that never answers does not blank the page', async ({ page }) => {
  await open(page, { fonts: 'hang' });
  await expect.poll(() => page.evaluate(() => performance.getEntriesByName('first-contentful-paint').length)).toBe(1);
  await page.locator('#next').click();
  await expect(page.locator('#lTitle')).toHaveText('CSS, zero to hero');
});

test('the model starts by itself when the libraries arrive late', async ({ page }) => {
  await open(page, { model: 'late', hash: 'sql' });
  await page.locator('#next').click();
  await expect(page.locator('#labs .lab')).toHaveCount(15, { timeout: 15_000 });
  await expect(page.locator('#labs .lab.on')).toContainText('Deploy');
  await expect(note(page)).toBeHidden();
  await expect(page.locator('#zoom')).toBeVisible();
});

test('a model that arrives late joins the journey already playing', async ({ page }) => {
  await open(page, { model: 'late' });
  await page.locator('#play').click();
  await expect(page.locator('#labs .lab')).toHaveCount(15, { timeout: 15_000 });
  await expect(page.locator('#labs .lab.on')).toHaveCount(3);
});

test('a blocked 3D library is reported as a download problem, not as missing WebGL', async ({ page }) => {
  await open(page);
  await expect(note(page)).toContainText('could not be downloaded');
  await expect(note(page)).not.toContainText('WebGL');
});

test('a download that failed before the page started is still reported', async ({ page }) => {
  await open(page, { slowStart: true });
  await expect(note(page)).toContainText('could not be downloaded');
});

test('a library that was changed on its host does not run', async ({ page }) => {
  await open(page, { model: 'changed' });
  await expect(note(page)).toContainText('could not be downloaded');
  expect(await page.evaluate(() => window.changed)).toBeUndefined();
});

test('losing the graphics context shows a message until it comes back', async ({ page }) => {
  await open(page, { model: true });
  await expect(page.locator('#labs .lab')).toHaveCount(15);
  await page.evaluate(() => {
    const gl = document.querySelector('#gl');
    window.lose = (gl.getContext('webgl2') || gl.getContext('webgl')).getExtension('WEBGL_lose_context');
    window.lose.loseContext();
  });
  await expect(note(page)).toBeVisible();
  await expect(page.locator('#labs')).toBeHidden();
  await page.evaluate(() => window.lose.restoreContext());
  await expect(note(page)).toBeHidden();
  await expect(page.locator('#labs')).toBeVisible();
});
