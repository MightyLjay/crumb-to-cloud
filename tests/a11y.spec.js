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
    const button = page.locator(`${box} :is(button:not(:disabled), a)`).first();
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

const AXE = require.resolve('axe-core/axe.min.js');
async function axe(page) {
  await page.addScriptTag({ path: AXE });
  const found = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'], resultTypes: ['violations'] }));
  return found.violations.flatMap(v => v.nodes.map(n => `${v.id}: ${n.target.join(' ')}`));
}

for (const id of ['html', 'css', 'js', 'git', 'http', 'ts', 'react', 'node', 'sql', 'deploy', 'auth', 'sec', 'test', 'perf', 'hero']) {
  test(`the automatic accessibility check finds nothing at the ${id} stop`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: id.length % 2 ? 'dark' : 'light' });
    await open(page, { hash: id });
    expect(await axe(page)).toEqual([]);
  });
}

test('the automatic accessibility check finds nothing during a review or a journey', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.locator('#rv').click();
  expect(await axe(page)).toEqual([]);
  await page.locator('#play').click();
  expect(await axe(page)).toEqual([]);
});

test('the page says where you are, once, and marks it in words', async ({ page }) => {
  await page.clock.install();
  await open(page);
  const say = page.locator('#say');
  await expect(say).toBeEmpty();
  await page.locator('#next').click();
  await expect(say).toHaveText('CSS. Stop 2 of 15.');
  await expect(page.locator('#bars [aria-current]')).toContainText('CSS');
  await expect(page.locator('#panel')).not.toHaveAttribute('aria-live', /./);
  await page.locator('#play').click();
  await expect(say).toContainText('Step 1 of 9. Before anyone taps.');
  await expect(page.locator('#steps [aria-current=step]')).toContainText('Step 1');
  await page.clock.runFor(4400);
  await expect(say).toContainText('Step 2 of 9. The button exists.');
  await expect(page.locator('#quiz .qmap [aria-current]')).toHaveText('1');
});

test('an answer is announced from a line that is already on the page', async ({ page }) => {
  await open(page, { hash: 'html' });
  await page.locator('#quiz [data-qm="html-0"]').click();
  const why = page.locator('#quiz .why');
  await expect(why).not.toHaveAttribute('hidden', /.*/);
  await expect(why).toHaveAttribute('aria-live', 'polite');
});

test('the progress meter is only written when it changes', async ({ page }) => {
  await page.clock.install();
  await open(page);
  await page.evaluate(() => {
    window.writes = 0;
    new MutationObserver(l => { window.writes += l.length; }).observe(document.querySelector('.meter'), { childList: true, characterData: true, subtree: true });
  });
  await page.clock.runFor(185_000);
  expect(await page.evaluate(() => window.writes)).toBe(0);
  await page.locator('#built').check();
  await expect.poll(() => page.evaluate(() => window.writes)).toBeGreaterThan(0);
});

test('the page has one main area, and labels never show raw backticks', async ({ page }) => {
  const mine = [{ id: 'me-1', s: 'html', t: 'mc', q: 'What is `<a>`?', o: ['a link', 'a list'], a: 0, w: '', mine: true }];
  await open(page, { saved: { v: 2, mine } });
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.locator('main > section')).toHaveCount(5);
  await expect(page.getByRole('button', { name: 'Delete your question: What is <a>?' })).toBeVisible();
  for (const id of ['js', 'test', 'http']) {
    await page.evaluate(id => { location.hash = id; }, id);
    expect(await page.locator('[aria-label*="`"]').count(), id).toBe(0);
  }
});
