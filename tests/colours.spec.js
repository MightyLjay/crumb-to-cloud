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

test('the tab has an icon, a shared link has a description, and the bar of a phone browser has the colour of the sky', async ({ page }) => {
  await open(page);
  const about = page.locator('meta[name=description]'), bar = page.locator('meta[name=theme-color]');
  const words = await about.getAttribute('content');
  expect(words.length).toBeGreaterThan(70);
  expect(words.length).toBeLessThan(160); // search results cut off what is longer
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', words);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', await page.title());
  const icon = await page.locator('link[rel=icon]').getAttribute('href');
  expect(await page.evaluate(src => new Promise(done => { const i = new Image(); i.onload = () => done(i.naturalWidth); i.onerror = () => done(0); i.src = src; }), icon)).toBeGreaterThan(0);
  const day = await bar.getAttribute('content');
  await page.locator('.sky:visible').first().click();
  await expect(bar).not.toHaveAttribute('content', day);
  const night = await bar.getAttribute('content');
  await page.reload();
  await expect(bar).toHaveAttribute('content', night); // also on the next visit
  await page.locator('.sky:visible').first().click();
  await expect(bar).toHaveAttribute('content', day);
});

// The automatic checker skips buttons that are switched off, and after an answer all of them are.
for (const [name, night] of [['by day', false], ['at night', true]]) {
  test(`after an answer you can read the right one and your own ${name}, in the quiz and in a review`, async ({ page }) => {
    await open(page, { hash: 'css', saved: { night } });
    const contrast = el => el.evaluate(e => {
      const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const light = colour => {
        c.fillStyle = colour;
        c.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...c.getImageData(0, 0, 1, 1).data].map(v => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const behind = x => { const b = getComputedStyle(x).backgroundColor; return b === 'rgba(0, 0, 0, 0)' ? behind(x.parentElement) : b; };
      return Math.min(...[e, ...e.querySelectorAll('code')].map(x => {
        const [a, b] = [light(getComputedStyle(x).color), light(behind(x))].sort((p, q) => q - p);
        return (a + 0.05) / (b + 0.05);
      }));
    });
    for (const place of ['#quiz', '#panel']) {
      const options = page.locator(`${place} .opts button`);
      if (place === '#panel') await page.locator('#rv').click();
      for (let i = 0; i < 9 && !await options.count(); i++) await page.locator(`${place} button`).filter({ hasText: /^Skip/ }).click();
      await options.first().click();
      for (const option of await options.all()) expect(await contrast(option), `${place}: ${await option.innerText()}`).toBeGreaterThan(4.5);
    }
  });
}
