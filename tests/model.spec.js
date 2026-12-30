const { test, expect } = require('@playwright/test');
const { open, axe, SLOW } = require('./app');

const label = (page, name) => page.locator('#labs .lab', { hasText: name });
// Labels follow the model, so their place on the stage tells us what the camera does.
// Waits until the label has kept its place for five drawn frames. Use a label that stays in the picture: one that leaves it is hidden.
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
  const start = await spot(page, 'Shell + Git');
  await page.locator('#zIn').click();
  expect(away(await spot(page, 'Shell + Git'), start)).toBeGreaterThan(5);
  await page.locator('#reset').click();
  expect(away(await spot(page, 'Shell + Git'), start)).toBeLessThan(3);
});

const turn = (page, way) => page.getByRole('button', { name: `Turn ${way}` });

test('Turn left and Turn right turn the model, and Reset the view puts it back', async ({ page }) => {
  await open(page, { model: true });
  const start = await spot(page, 'Shell + Git'); // this part stands at the front
  await turn(page, 'left').click();
  expect((await spot(page, 'Shell + Git')).x).toBeLessThan(start.x - 20);
  await turn(page, 'right').click();
  expect(away(await spot(page, 'Shell + Git'), start)).toBeLessThan(3);
  await turn(page, 'right').click();
  expect((await spot(page, 'Shell + Git')).x).toBeGreaterThan(start.x + 20);
  await expect(page.locator('#panel')).toContainText('Stop 1 of 15');
  await page.locator('#reset').click();
  const front = await spot(page, 'Shell + Git');
  // Quick presses add up, even while the model is still turning.
  for (const way of ['left', 'left', 'left', 'right', 'right', 'right']) await turn(page, way).click();
  expect(away(await spot(page, 'Shell + Git'), front)).toBeLessThan(3);
});

test('with the keyboard, twelve turns show the paused model from every side', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // starts paused, and turns at once
  await open(page, { model: true });
  const start = await spot(page, 'Deploy');
  await turn(page, 'right').focus();
  const seen = [start];
  for (let k = 0; k < 12; k++) {
    await page.keyboard.press('Enter');
    seen.push(await spot(page, 'Deploy'));
    expect(away(seen[k + 1], seen[k]), `turn ${k + 1}`).toBeGreaterThan(5);
  }
  expect(away(seen[12], start)).toBeLessThan(3);
  await expect(turn(page, 'right')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Play the model' })).toBeVisible();
});

test('taking hold of the model ends a turn', async ({ page }) => {
  await open(page, { model: true });
  const start = await spot(page, 'Shell + Git');
  await page.evaluate(() => {
    for (let k = 0; k < 6; k++) document.querySelector('#tL').click(); // half a round
    document.querySelector('#gl').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 0, bubbles: true }));
  });
  expect(away(await spot(page, 'Shell + Git'), start)).toBeLessThan(20);
});

test('dragging turns the model without choosing a stop', async ({ page }) => {
  await open(page, { model: true });
  const start = await spot(page, 'Shell + Git');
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
  expect(away(await spot(page, 'Shell + Git'), start)).toBeGreaterThan(5);
  await expect(page.locator('#panel')).toContainText('Stop 1 of 15');
});

test('without WebGL the page says so and every lesson still works', async ({ page }) => {
  await open(page, { model: true, webgl: false });
  await expect(page.locator('#nogl')).toContainText('WebGL');
  await expect(page.locator('#to3d')).toBeHidden(); // and no 3D world to go back to
  await expect(page.locator('#mPause')).toBeHidden(); // there is nothing to pause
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
  const start = await spot(page, 'Shell + Git');
  await page.waitForTimeout(500);
  const draws = () => page.evaluate(() => window.draws);
  const idle = await draws();
  expect(idle).toBeGreaterThan(0);
  await page.waitForTimeout(700);
  expect(await draws()).toBe(idle);

  await page.locator('#zIn').click();
  expect(away(await spot(page, 'Shell + Git'), start)).toBeGreaterThan(5);
  const zoomed = await draws();
  expect(zoomed).toBeGreaterThan(idle);
  await page.locator('#next').click();
  await expect(label(page, 'CSS')).toHaveClass(/\bon\b/);
  await expect.poll(draws).toBeGreaterThan(zoomed);
});

const pause = page => page.getByRole('button', { name: 'Pause the model' });
const play = page => page.getByRole('button', { name: 'Play the model' });
const draws = page => page.evaluate(() => window.draws);
// The model has come to rest once nothing is drawn for half a second.
const rests = page => expect(async () => {
  const before = await draws(page);
  await page.waitForTimeout(500);
  expect(await draws(page)).toBe(before);
}).toPass({ timeout: 15_000 });
const moves = async page => {
  const before = await draws(page);
  await expect.poll(() => draws(page)).toBeGreaterThan(before + 200);
};

test('Pause stops everything the model does by itself, and Play starts it again', async ({ page }) => {
  await countDraws(page);
  const { errors } = await open(page, { model: true });
  await moves(page);
  await pause(page).click();
  await expect(play(page)).toBeFocused(); // the same button, with its new name
  await expect(page.locator('#say')).toHaveText('The model is paused.');
  await rests(page);
  await play(page).press('Enter');
  await expect(pause(page)).toBeFocused();
  await expect(page.locator('#say')).toHaveText('The model is moving.');
  await moves(page);
  expect(errors).toEqual([]);
});

test('a paused model still follows what you do', async ({ page }) => {
  await countDraws(page);
  await open(page, { model: true });
  await pause(page).click();
  await rests(page);
  const start = await spot(page, 'Shell + Git');
  await page.locator('#zIn').click();
  expect(away(await spot(page, 'Shell + Git'), start)).toBeGreaterThan(5);
  await page.locator('#next').click();
  await expect(label(page, 'CSS')).toHaveClass(/\bon\b/);
  await rests(page);
  const before = await draws(page);
  await page.locator('#play').click(); // a request travels because you asked for it
  await expect.poll(() => draws(page)).toBeGreaterThan(before);
  await page.locator('#play').click();
  await expect(play(page)).toBeVisible();
  await rests(page);
});

test('a paused model stays paused on the next visit, until you play it', async ({ page }) => {
  await countDraws(page);
  await open(page, { model: true });
  await pause(page).click();
  await page.reload({ waitUntil: 'commit' });
  await expect(play(page)).toBeVisible();
  await rests(page);
  expect(await draws(page)).toBeGreaterThan(0); // still, not empty
  await play(page).click();
  await page.reload({ waitUntil: 'commit' });
  await expect(pause(page)).toBeVisible();
  await moves(page);
});

test('with reduced motion the model starts paused every time, and Play is there for who wants it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await countDraws(page);
  await open(page, { model: true });
  await rests(page);
  await play(page).click();
  await moves(page);
  await page.reload({ waitUntil: 'commit' });
  await expect(play(page)).toBeVisible();
  await rests(page);
});

test('the automatic accessibility check finds nothing with the model running', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, { model: true });
  await expect(page.locator('#labs .lab')).toHaveCount(15);
  expect(await axe(page)).toEqual([]);
});

test('the hint keeps clear of the buttons at every width that shows it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, { model: true });
  for (const width of [610, 760, 890, 910, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const gap = await page.evaluate(() => {
      const range = document.createRange(); // the words, not the box around them
      range.selectNodeContents(document.querySelector('#hint'));
      return range.getBoundingClientRect().left - document.querySelector('#mPause').getBoundingClientRect().right;
    });
    expect(gap, `${width} px wide`).toBeGreaterThanOrEqual(8);
  }
});

test('on a phone, the buttons on the model never cover a label', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' }); // the camera arrives at once
  await open(page, { model: true });
  const covered = () => page.evaluate(() => {
    const box = e => e.getBoundingClientRect();
    return [...document.querySelectorAll('#zoom button')].flatMap(b => [...document.querySelectorAll('#labs .lab')]
      .filter(l => box(l).left < box(b).right && box(l).right > box(b).left && box(l).top < box(b).bottom && box(l).bottom > box(b).top)
      .map(l => `${b.id} covers ${l.firstChild.data}`));
  });
  for (const [k, id] of ['html', 'css', 'js', 'git', 'http', 'ts', 'react', 'node', 'sql', 'deploy', 'auth', 'sec', 'test', 'perf', 'hero'].entries()) {
    await page.evaluate(id => { location.hash = id; }, id);
    await expect(page.locator('#panel')).toContainText(`Stop ${k + 1} of 15`);
    await expect(page.locator('#labs .lab.on')).toBeVisible();
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    expect(await covered(), id).toEqual([]);
  }
});

for (const [width, least] of [[320, 10], [375, 11], [414, 11], [600, 13], [768, 14], [1024, 13], [1366, 17], [1920, 17]]) {
  test(`at ${width} px wide no label in the Notes is cut off or lies on another, and at least ${least} are shown`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 });
    await open(page, { model: true });
    await expect(page.locator('#labs .lab.on')).toBeVisible();
    const look = () => page.evaluate(() => {
      const s = document.querySelector('#stage').getBoundingClientRect(), wrong = [];
      const seen = [...document.querySelectorAll('#labs > *')].filter(e => getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).opacity !== '0' && e.offsetWidth).map(e => ({ t: e.firstChild.textContent, r: e.getBoundingClientRect() }));
      for (const [i, a] of seen.entries()) {
        if (a.r.left < s.left || a.r.right > s.right || a.r.top < s.top || a.r.bottom > s.bottom) wrong.push(`${a.t} is cut off`);
        for (const b of seen.slice(i + 1)) if (a.r.left < b.r.right && b.r.left < a.r.right && a.r.top < b.r.bottom && b.r.top < a.r.bottom) wrong.push(`${a.t} on ${b.t}`);
      }
      return { wrong, seen: seen.length };
    });
    await expect.poll(async () => (await look()).wrong).toEqual([]);
    expect((await look()).seen).toBeGreaterThanOrEqual(least);
  });
}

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

// The page's own clock runs faster or slower here, so the speed it measures does not depend on this computer.
for (const [name, speed, sharp] of [['slow', 4, 1], ['fast', 0.02, 2]]) {
  test(`on a ${name} device the model draws ${sharp} dot${sharp > 1 ? 's' : ''} for every pixel`, async ({ browser }) => {
    const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 940, height: 800 } });
    await page.addInitScript(k => { const now = performance.now.bind(performance); performance.now = () => now() * k; }, speed);
    const { errors } = await open(page, { model: true });
    const gl = page.locator('#gl'), dots = () => gl.evaluate(c => c.width / c.clientWidth);
    await expect(page.locator('#labs .lab.on')).toBeVisible();
    if (sharp === 1) await expect.poll(dots, { timeout: 20000 * SLOW }).toBeLessThan(1.02);
    else { await page.waitForTimeout(4000); expect(await dots()).toBeGreaterThan(1.98); }
    expect(await gl.evaluate(c => c.clientWidth)).toBeGreaterThan(400); // just as big on the page
    expect(errors).toEqual([]);
    await page.close();
  });
}
