const { test, expect } = require('@playwright/test');
const { open } = require('./app');

const ring = locator => locator.evaluate(e => {
  const s = getComputedStyle(e);
  return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), offset: parseFloat(s.outlineOffset), color: s.outlineColor };
});

test('every button in a group shows where the keyboard is', async ({ page }) => {
  await open(page);
  // Inside a box that hides its overflow, the ring has to sit within the button.
  for (const [box, inside] of [['#lbar .seg', true], ['#quiz .qmap', false], ['.links', true], ['#ticks', true], ['.viz', true]]) {
    const button = page.locator(`${box} :is(button, a, [role=button])`).first();
    await page.locator('#prev').focus(); // the keyboard is in use, so rings show
    await page.keyboard.press('Shift');
    await button.focus();
    const r = await ring(button);
    expect(r, box).toMatchObject({ style: 'solid', width: 3 });
    if (inside) expect(r.offset, box).toBeLessThan(0);
  }
  await page.locator('#quiz .qmap .now').focus();
  const now = await ring(page.locator('#quiz .qmap .now'));
  expect(now.width).toBe(3);
});
