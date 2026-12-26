// The colours: bright by day for everyone, night colours from a button, and one colour for every stop.
const { test, expect } = require('@playwright/test');
const { open } = require('./app');

const night = page => page.locator('.sky:visible');
const enter = async (page, options = {}) => {
  await page.emulateMedia({ reducedMotion: 'reduce', ...options.media });
  const app = await open(page, { model: true, world: true, hooks: true, ...options });
  await expect(page.locator('#labs .lab')).toHaveCount(15);
  return app;
};
// How bright an area of the screen is, from 0 (black) to 255 (white), and how colourful.
const look = async (page, selector) => {
  const shot = (await page.locator(selector).screenshot()).toString('base64');
  return page.evaluate(async data => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + data;
    await img.decode();
    const c = document.createElement('canvas');
    [c.width, c.height] = [160, 100];
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0, 160, 100);
    const d = x.getImageData(0, 0, 160, 100).data;
    let light = 0, colour = 0;
    for (let i = 0; i < d.length; i += 4) {
      light += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      colour += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);
    }
    return { light: light / (d.length / 4), colour: colour / (d.length / 4) };
  }, shot);
};

test('the world is bright and colourful, also on a computer in dark mode', async ({ page }) => {
  const { errors } = await enter(page, { media: { colorScheme: 'dark' } });
  const model = await look(page, '#stage');
  expect(model.light).toBeGreaterThan(140);
  expect(model.colour).toBeGreaterThan(70);
  expect((await look(page, '#panel')).light).toBeGreaterThan(180);
  await page.locator('#rail').getByRole('button', { name: 'SQL' }).click();
  const room = await look(page, '#stage');
  expect(room.light).toBeGreaterThan(140);
  expect(room.colour).toBeGreaterThan(70);
  expect(errors).toEqual([]);
});

test('the night button darkens the model and the room you are in, and brings the day back', async ({ page }) => {
  await enter(page);
  const floor = () => page.evaluate(() => window.__app.getSc().made('js').C.floor.color.getHexString());
  await page.locator('#rail').getByRole('button', { name: 'JS' }).click();
  const [day, dayFloor] = [await look(page, '#stage'), await floor()];
  await night(page).click();
  await expect(night(page)).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(floor).not.toBe(dayFloor);
  await expect.poll(async () => (await look(page, '#stage')).light).toBeLessThan(day.light - 50);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await look(page, '#stage')).light).toBeLessThan(100);
  await night(page).click();
  await expect(night(page)).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(async () => (await look(page, '#stage')).light).toBeGreaterThan(140);
  await page.locator('#rail').getByRole('button', { name: 'JS' }).click();
  expect(await floor()).toBe(dayFloor);
});

test('every stop has its own colour, in its room, beside it and in the row of stops', async ({ page }) => {
  await enter(page);
  const hue = await page.evaluate(() => window.__app.HUE);
  const ids = await page.evaluate(() => window.__app.STOPS.map(s => s.id));
  expect(Object.keys(hue).sort()).toEqual([...ids].sort());
  expect(new Set(Object.values(hue)).size).toBe(15);
  expect(await page.evaluate(() => Object.keys(window.__app.WOOD).sort())).toEqual([...ids].sort());
  const own = s => page.locator(s).evaluate(e => e.style.getPropertyValue('--h'));
  expect(await page.locator('#rail li').evaluateAll(l => l.map(e => e.style.getPropertyValue('--h')))).toEqual(ids.map(id => hue[id]));
  for (const id of ['git', 'perf']) {
    await page.locator('#rail button').nth(ids.indexOf(id)).click();
    await expect.poll(() => own('#stage'), id).toBe(hue[id]);
    expect(await own('#panel'), id).toBe(hue[id]);
  }
  await page.keyboard.press('Escape');
  await expect.poll(() => own('#stage')).toBe('');
  expect(await own('#panel')).toBe('');
});
