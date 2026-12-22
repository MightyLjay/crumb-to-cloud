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

// Contrast of two colours, as WCAG defines it. The page reads any CSS colour for us.
const contrast = (page, a, b) => page.evaluate(([a, b]) => {
  const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const light = c => {
    x.fillStyle = c; x.fillRect(0, 0, 1, 1);
    const [r, g, b] = [...x.getImageData(0, 0, 1, 1).data].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [light(a), light(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}, [a, b]);
const css = (locator, prop) => locator.first().evaluate((e, prop) => getComputedStyle(e)[prop], prop);

for (const scheme of ['light', 'dark']) {
  test(`the focus ring and the edges of fields stand out in ${scheme} colours`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page, { hash: 'http' });
    await page.keyboard.press('Tab');
    const ringColor = await css(page.locator(':focus'), 'outlineColor');
    for (const behind of ['body', '.lessons', '.scale', '.qr', '#steps button']) {
      expect(await contrast(page, ringColor, await css(page.locator(behind), 'backgroundColor')), `ring on ${behind}`).toBeGreaterThanOrEqual(3);
    }
    for (const field of ['#mkf [name=q]', '#mkf [name=a]', '#hM']) {
      const [edge, fill] = [await css(page.locator(field), 'borderTopColor'), await css(page.locator(field), 'backgroundColor')];
      expect(await contrast(page, edge, fill), field).toBeGreaterThanOrEqual(3);
    }
  });

  test(`numbers and labels in two pictures can be read in ${scheme} colours`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page, { hash: 'sql', hooks: true });
    // Every row number on an orange row is dark.
    const rows = await page.evaluate(() => {
      const box = document.createElement('div'); box.className = 'viz'; document.body.append(box);
      box.innerHTML = `<svg>${window.__app.VIS.sql[2].f(3)}</svg>`;
      const orange = [...box.querySelectorAll('rect.ac')].map(r => r.getBBox());
      const on = (t, r) => { const x = +t.getAttribute('x'), y = +t.getAttribute('y'); return x > r.x && x < r.x + r.width && y > r.y && y < r.y + r.height; };
      return [...box.querySelectorAll('text')].filter(t => orange.some(r => on(t, r))).map(t => getComputedStyle(t).fill);
    });
    expect(rows.length).toBeGreaterThan(0);
    for (const fill of rows) expect(await contrast(page, fill, '#ff4f00')).toBeGreaterThanOrEqual(4.5);
    const faded = await page.evaluate(() => {
      const t = document.querySelector('.viz svg').appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'text'));
      t.setAttribute('class', 'fd');
      return +getComputedStyle(t).opacity;
    });
    expect(faded).toBeGreaterThanOrEqual(0.6);
  });
}
