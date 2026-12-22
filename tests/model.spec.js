const { test, expect } = require('@playwright/test');
const { open } = require('./app');

const label = (page, name) => page.locator('#labs .lab', { hasText: name });
// Labels follow the model, so their place on the stage tells us what the camera does.
async function spot(page, name) {
  const read = () => label(page, name).evaluate(e => {
    const [, x, y] = e.style.transform.match(/translate3d\(([-\d.]+)px, ([-\d.]+)px/);
    return { x: +x, y: +y };
  });
  let last;
  await expect.poll(async () => {
    const now = await read();
    const still = last && away(now, last) < 0.2;
    last = now;
    return still;
  }, { intervals: [200], timeout: 15_000 }).toBe(true);
  return last;
}
const away = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('a label opens its stop and lights up', async ({ page }) => {
  await open(page, { model: true });
  await label(page, 'SQL').click();
  await expect(page.locator('#panel')).toContainText('Stop 9 of 15');
  await expect(label(page, 'SQL')).toHaveClass(/\bon\b/);
  await expect(label(page, 'HTML')).not.toHaveClass(/\bon\b/);
});

test('the zoom buttons move the camera and Reset the view puts it back', async ({ page }) => {
  await open(page, { model: true });
  await page.locator('#reset').click();
  const start = await spot(page, 'Deploy');
  await page.locator('#zIn').click();
  expect(away(await spot(page, 'Deploy'), start)).toBeGreaterThan(5);
  await page.locator('#reset').click();
  expect(away(await spot(page, 'Deploy'), start)).toBeLessThan(3);
});

test('dragging turns the model without choosing a stop', async ({ page }) => {
  await open(page, { model: true });
  const start = await spot(page, 'Deploy');
  const box = await page.locator('#gl').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 40);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 160, box.y + box.height - 40, { steps: 6 });
  await page.mouse.up();
  expect(away(await spot(page, 'Deploy'), start)).toBeGreaterThan(5);
  await expect(page.locator('#panel')).toContainText('Stop 1 of 15');
});

test('without WebGL the page says so and every lesson still works', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await open(page, { model: true });
  await expect(page.locator('#nogl')).toContainText('WebGL');
  await page.locator('#next').click();
  await expect(page.locator('#lTitle')).toHaveText('CSS, zero to hero');
  await page.locator('#rv').click();
  await expect(page.locator('#panel')).toContainText('Review · 1 of 5');
});
