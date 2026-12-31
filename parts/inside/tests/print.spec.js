// On paper the open stop becomes a study sheet: dark ink on white, without the buttons and forms.
const { test, expect } = require('@playwright/test');
const { open } = require('./app');

const PAPER = { width: 718, height: 1040 }; // A4 inside its margins
// How dark the ink of each piece of text is, from 0 (white) to 1 (black).
const palest = page => page.evaluate(() => {
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const dark = colour => { c.clearRect(0, 0, 1, 1); c.fillStyle = colour; c.fillRect(0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data; return 1 - (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
  const found = [];
  const words = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    const el = words.currentNode.parentElement;
    if (!words.currentNode.data.trim() || el.closest('svg') || !el.checkVisibility()) continue;
    found.push([dark(getComputedStyle(el).color), words.currentNode.data.trim().slice(0, 40)]);
  }
  return found.sort((a, b) => a[0] - b[0])[0];
});

for (const [name, how] of [['the Notes', {}], ['the Notes at night', { night: true }], ['a 3D room', { world: true }]]) {
  test(`printing from ${name} gives a study sheet with readable ink`, async ({ page }) => {
    await open(page, { hash: 'css', saved: how.night ? { night: true } : undefined, world: how.world, model: how.world ? 'hang' : false });
    await expect(page.locator('#exCode')).not.toBeEmpty();
    await page.emulateMedia({ media: 'print' });
    await page.setViewportSize(PAPER);
    await expect(page.locator('#lTitle')).toBeVisible();
    const [ink, words] = await palest(page); // printers leave out every background, so pale text is lost
    expect(ink, `"${words}" is too pale for paper`).toBeGreaterThan(0.5);
    for (const part of ['#exCode', '#ladder', '#life', '#buildTxt']) await expect(page.locator(part)).toBeVisible();
    await expect(page.locator('#beats .beat').first()).toBeVisible(); // every step of the scene, not only the open one
    await expect(page.locator('#beats .beat').last()).toBeVisible();
    for (const part of ['#model', '#journey', '#road', '#backup', '#mkf', '#demo', '#copy', '#quiz']) await expect(page.locator(part)).toBeHidden();
    await expect(page.locator('main button:visible:not(.beat), main input:visible')).toHaveCount(0);
    const code = page.locator('#exCode');
    expect(await code.evaluate(e => e.scrollWidth - e.clientWidth), 'long lines wrap, paper cannot scroll').toBeLessThanOrEqual(0);
    const pages = (await page.pdf({ format: 'A4', margin: { top: '14mm', bottom: '14mm', left: '14mm', right: '14mm' } })).toString('latin1').match(/\/Type\s*\/Page[^s]/g).length;
    expect(pages).toBeLessThanOrEqual(5);
  });
}
