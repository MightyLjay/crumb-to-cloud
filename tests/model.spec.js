const { test, expect } = require('@playwright/test');
const { open, axe } = require('./app');

const label = (page, name) => page.locator('#labs .lab', { hasText: name });
// Labels follow the model, so their place on the stage tells us what the camera does.
// Waits until the label has kept its place for five drawn frames.
const spot = (page, name) => label(page, name).evaluate(async e => {
  const read = () => e.style.transform.match(/translate3d\(([-\d.]+)px, ([-\d.]+)px/).slice(1).map(Number);
  let last = read(), still = 0;
  for (let k = 0; still < 5 && k < 600; k++) {
    await new Promise(requestAnimationFrame);
    const now = read();
    still = k > 1 && Math.hypot(now[0] - last[0], now[1] - last[1]) < 0.1 ? still + 1 : 0;
    last = now;
  }
  return { x: last[0], y: last[1] };
});
// A page that is still drawing can keep the test browser from closing.
test.afterEach(({ page }) => page.goto('about:blank'));

const away = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('the 3D model starts and labels every stop', async ({ page }) => {
  const { errors } = await open(page, { model: true });
  await expect(page.locator('#labs .lab')).toHaveCount(15);
  await expect(page.locator('#nogl')).toBeHidden();
  expect(errors).toEqual([]);
});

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
  // Start on the model itself, not on one of the labels over it.
  const [x, y] = await page.locator('#gl').evaluate(gl => {
    const { left, right, top, bottom } = gl.getBoundingClientRect();
    for (let y = top + 10; y < Math.min(bottom, innerHeight); y += 20) {
      for (let x = left + 10; x < right - 170; x += 20) if (document.elementFromPoint(x, y) === gl) return [x, y];
    }
  });
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 160, y, { steps: 6 });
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

const countDraws = page => page.addInitScript(() => {
  window.draws = 0;
  for (const Type of [WebGLRenderingContext, WebGL2RenderingContext]) {
    const real = Type.prototype.drawElements;
    Type.prototype.drawElements = function (...a) { window.draws++; return real.apply(this, a); };
  }
});

test('with reduced motion the model only draws when something changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await countDraws(page);
  await open(page, { model: true });
  const start = await spot(page, 'Deploy');
  await page.waitForTimeout(500);
  const draws = () => page.evaluate(() => window.draws);
  const idle = await draws();
  expect(idle).toBeGreaterThan(0);
  await page.waitForTimeout(700);
  expect(await draws()).toBe(idle);

  await page.locator('#zIn').click();
  expect(away(await spot(page, 'Deploy'), start)).toBeGreaterThan(5);
  const zoomed = await draws();
  expect(zoomed).toBeGreaterThan(idle);
  await page.locator('#next').click();
  await expect(label(page, 'CSS')).toHaveClass(/\bon\b/);
  await expect.poll(draws).toBeGreaterThan(zoomed);
});

test('the automatic accessibility check finds nothing with the model running', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, { model: true });
  await expect(page.locator('#labs .lab')).toHaveCount(15);
  expect(await axe(page)).toEqual([]);
});

test('on a phone, the label of the chosen part is never cut off', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' }); // the camera arrives at once
  await open(page, { model: true });
  const cut = () => page.evaluate(() => {
    const s = document.querySelector('#stage').getBoundingClientRect(), l = document.querySelector('#labs .lab.on').getBoundingClientRect();
    return Math.round(Math.min(l.left - s.left, s.right - l.right));
  });
  for (const id of ['html', 'js', 'ts', 'sql', 'deploy', 'sec', 'hero']) {
    await page.evaluate(id => { location.hash = id; }, id);
    await expect(page.locator('#labs .lab.on'), id).toBeVisible();
    await expect.poll(cut, { message: id }).toBeGreaterThanOrEqual(4);
  }
});
