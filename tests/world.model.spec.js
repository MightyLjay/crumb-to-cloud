// The 3D world: the page opens in it, every stop has a room, and every room has parts, a machine and questions.
const { test, expect } = require('@playwright/test');
const { open, axe, progress, SLOW } = require('./app');

const IDS = ['html', 'css', 'js', 'git', 'http', 'ts', 'react', 'node', 'sql', 'deploy', 'auth', 'sec', 'test', 'perf', 'hero'];
const panel = page => page.locator('#panel');
const title = page => page.locator('#panel h2');
const press = (page, name) => panel(page).getByRole('button', { name, exact: true }).click();
const caption = page => page.locator('#wsay');
const labels = page => page.locator('#rlabs .lab:not([hidden])');
const level = (page, n) => expect(page.locator('html')).toHaveAttribute('data-lv', String(n));

// Reduced motion makes the camera jump, which keeps these tests short. The machines still run step by step.
const enter = async (page, options = {}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const app = await open(page, { model: true, world: true, ...options });
  await expect(page.locator('#labs .lab')).toHaveCount(15);
  return app;
};

test('the page opens in the 3D world, with about 80% model and 20% words', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { errors } = await enter(page);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('#rail button')).toHaveCount(15);
  await expect(page.locator('#lessons')).toBeHidden();
  const [stage, words] = await Promise.all(['#stage', '#panel'].map(s => page.locator(s).boundingBox()));
  expect(stage.width / 1280).toBeGreaterThan(0.78);
  expect(words.width / 1280).toBeLessThan(0.22);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('clicking a part of the model dives into its room, and Escape comes back out', async ({ page }) => {
  await enter(page);
  await page.locator('#labs').getByRole('button', { name: 'SQL', exact: true }).click();
  await level(page, 1);
  await expect(title(page)).toHaveText('SQL');
  await expect(title(page)).toBeFocused();
  await expect(labels(page)).toHaveCount(5);
  await expect(page).toHaveURL(/#sql$/);
  await labels(page).filter({ hasText: 'Filter' }).click();
  await level(page, 2);
  await expect(title(page)).toHaveText('Filter');
  await page.keyboard.press('Escape');
  await level(page, 1);
  await page.keyboard.press('Escape');
  await level(page, 0);
  await expect(page).not.toHaveURL(/#/);
  await expect(page.locator('#labs')).toBeVisible();
});

test('with motion on, the dive lands in the room and the way back lands on the model', async ({ page }) => {
  const { errors } = await open(page, { model: true, world: true });
  await expect(page.locator('#labs .lab')).toHaveCount(15);
  // the veil is there for a moment only, so remember that it came instead of trying to catch it
  await page.evaluate(() => {
    const veil = document.querySelector('#veil');
    new MutationObserver(() => { if (veil.classList.contains('on')) window.veiled = true; }).observe(veil, { attributeFilter: ['class'] });
  });
  await press(page, 'Start with HTML');
  await page.waitForFunction(() => window.veiled);
  await expect(page.locator('#veil')).not.toHaveClass(/on/);
  await expect(labels(page)).toHaveCount(5);
  await page.locator('#crumbs').getByRole('button', { name: 'Web app' }).click();
  await expect(page.locator('#labs')).toBeVisible();
  await expect(labels(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a second dive before the first has landed goes to the second room', async ({ page }) => {
  await open(page, { model: true, world: true });
  await expect(page.locator('#labs .lab')).toHaveCount(15);
  await page.evaluate(() => { for (const i of [1, 4, 8]) document.querySelectorAll('#rail button')[i].click(); });
  await expect(page.locator('#labs')).toBeHidden();
  await expect(title(page)).toHaveText('SQL');
  await expect(labels(page)).toHaveText(['Table', 'Row', 'Column', 'Filter', 'Key']);
});

// What to do with each machine, and what it says at the end.
const only = (page, name) => page.locator('#wctl').getByRole('button', { name, exact: true }).click();
const flip = (page, name) => page.locator('#wctl').getByLabel(name).click();
const slide = (page, name, to) => page.locator('#wctl').getByLabel(name).fill(String(to));
const code = page => page.locator('#wcode');
const MACHINES = {
  async html(page) {
    await slide(page, 'Pull it apart', 10);
    await only(page, 'Read it like a screen reader');
    await expect(caption(page)).toContainText('Good tags tell a blind visitor', { timeout: 12000 * SLOW });
  },
  async css(page) {
    await slide(page, 'Padding', 4);
    await slide(page, 'Gap', 0);
    await expect(code(page)).toHaveText('padding: 4px; gap: 0px; justify-content: center;');
    await expect(labels(page).filter({ hasText: 'Gap' })).not.toHaveClass(/out/); // a thin line marks where it would be
    await only(page, 'Spread');
    await expect(code(page)).toContainText('space-between');
  },
  async js(page) {
    await only(page, 'Click the button');
    await expect(caption(page)).toContainText('puts 1 in the jar', { timeout: 9000 * SLOW });
    await only(page, 'Timer of 0 ms, busy cook');
    await expect(caption(page)).toContainText('so ring() has to wait', { timeout: 9000 * SLOW });
  },
  async git(page) {
    await only(page, 'Merge');
    await expect(caption(page)).toContainText('Nothing to merge yet');
    await only(page, 'New branch');
    await expect(caption(page)).toContainText('You are on add-cart now');
    await only(page, 'Commit');
    await expect(caption(page)).toContainText('main has not changed', { timeout: 9000 * SLOW });
    await only(page, 'Merge');
    await expect(caption(page)).toContainText('Both roads join');
    await only(page, 'Push');
    await expect(caption(page)).toContainText('Your teammates can get them now', { timeout: 9000 * SLOW });
    await only(page, 'Push');
    await expect(caption(page)).toContainText('already has every commit');
  },
  async http(page) {
    await only(page, 'Typo');
    await only(page, 'Send it');
    await expect(caption(page)).toContainText('404 Not Found', { timeout: 9000 * SLOW });
  },
  async ts(page) {
    await only(page, 'Throw 42');
    await expect(caption(page)).toContainText('42 + 3 is 45', { timeout: 9000 * SLOW });
    await only(page, "Throw '42'");
    await expect(caption(page)).toContainText('does not fit a number', { timeout: 9000 * SLOW });
    await flip(page, 'Check types');
    await only(page, "Throw '42'");
    await expect(caption(page)).toContainText("gives '423'", { timeout: 9000 * SLOW });
  },
  async react(page) {
    await only(page, 'Add one');
    await expect(caption(page)).toContainText('2 of 8 blocks', { timeout: 9000 * SLOW });
    await only(page, 'In App');
    await only(page, 'Add one');
    await expect(caption(page)).toContainText('All 8 blocks', { timeout: 9000 * SLOW });
  },
  async node(page) {
    await only(page, 'Signed out');
    await only(page, 'Send the order');
    await expect(caption(page)).toContainText('401: sign in first', { timeout: 9000 * SLOW });
    await only(page, 'Two orders at once');
    await expect(caption(page)).toContainText('Order 2 is done first', { timeout: 12000 * SLOW });
  },
  async sql(page) {
    await flip(page, 'Only shelves');
    await expect(caption(page)).toContainText('2 rows');
    await flip(page, 'Join the orders');
    await expect(caption(page)).toContainText('3 rows');
    await flip(page, 'Cheapest first');
    await expect(code(page)).toHaveText("SELECT * FROM products JOIN orders ON products.id = orders.product_id WHERE kind = 'shelf' ORDER BY price;");
  },
  async deploy(page) {
    await only(page, 'Roll back');
    await expect(caption(page)).toContainText('no older box yet');
    await flip(page, 'Break a test');
    await only(page, 'Push');
    await expect(caption(page)).toContainText('v1 stays live', { timeout: 9000 * SLOW });
    await flip(page, 'Break a test');
    await only(page, 'Push');
    await expect(caption(page)).toContainText('v2 is live', { timeout: 12000 * SLOW });
    await only(page, 'Roll back');
    await expect(caption(page)).toContainText('v1 is back', { timeout: 9000 * SLOW });
  },
  async auth(page) {
    await only(page, 'Try the door');
    await expect(caption(page)).toContainText('401: no key card', { timeout: 9000 * SLOW });
    await only(page, 'Wrong');
    await only(page, 'Sign in');
    await expect(caption(page)).toContainText('No match', { timeout: 9000 * SLOW });
    await only(page, 'Right');
    await only(page, 'Sign in');
    await expect(caption(page)).toContainText('hands over a key card', { timeout: 9000 * SLOW });
    await page.waitForTimeout(900);
    await only(page, 'Try the door');
    await expect(caption(page)).toContainText('Come in, Mia', { timeout: 9000 * SLOW });
  },
  async sec(page) {
    await only(page, 'Peek');
    await only(page, 'Attack');
    await expect(caption(page)).toContainText('Blocked. 404: not your order', { timeout: 9000 * SLOW });
    await flip(page, 'Its shield is up');
    await expect(caption(page)).toContainText('Owner check is off');
    await only(page, 'Attack');
    await expect(caption(page)).toContainText('someone else’s order', { timeout: 9000 * SLOW });
    await only(page, 'SQL');
    await expect(page.locator('#wctl').getByLabel('Its shield is up')).toBeChecked(); // each attack has its own shield
  },
  async test(page) {
    await only(page, 'In the wiring');
    await only(page, 'Run the tests');
    await expect(caption(page)).toContainText('every unit test passed', { timeout: 15000 * SLOW });
  },
  async perf(page) {
    await only(page, 'Load the page');
    await expect(caption(page)).toContainText('4.6 seconds: poor', { timeout: 9000 * SLOW });
    for (const t of ['Smaller picture', 'Defer the script', 'Near server']) await flip(page, t);
    await only(page, 'Load the page');
    await expect(caption(page)).toContainText('1.3 seconds: good', { timeout: 9000 * SLOW });
  },
  async hero(page) {
    await only(page, 'Press Buy');
    await expect(caption(page)).toContainText('Thank you', { timeout: 12000 * SLOW });
    await only(page, 'Give me a mystery');
    await expect(caption(page)).toContainText('Click the room that is broken');
    for (let i = 0; i < 5 && !/^Yes/.test(await caption(page).innerText()); i++) await labels(page).nth(i).click();
    await expect(caption(page)).toContainText('Yes,');
    await level(page, 1); // a guess does not open the part
  },
};

for (const id of IDS) {
  test(`room ${id}: the machine runs, and every part opens with its code explained`, async ({ page }) => {
    test.setTimeout(60_000 * SLOW);
    const { errors } = await enter(page, { hash: id, hooks: true });
    await expect(labels(page)).toHaveCount(5);
    await MACHINES[id](page);

    const parts = await page.evaluate(i => window.__app.ROOMS[i].p, id);
    await page.evaluate(() => document.querySelector('#rlabs .lab:not([hidden])').click());
    for (const [i, [name, life, pieces]] of parts.entries()) {
      await expect(title(page)).toHaveText(name);
      await expect(panel(page)).toContainText(life);
      for (const [k, [text, means]] of pieces.entries()) {
        const piece = page.locator('.bits button').nth(k);
        await expect(piece).toHaveText(text);
        await piece.click();
        await expect(page.locator('.wmean')).toHaveText(means);
        await expect(page.locator('#tip')).toHaveText(means);
      }
      if (i < parts.length - 1) await page.locator('#panel [data-w=pnext]').click();
    }
    expect((await progress(page)).dive[id].seen).toEqual([0, 1, 2, 3, 4]);
    expect(errors).toEqual([]);
  });
}

test('find it: a wrong part explains itself, the right one counts, and the score is kept', async ({ page }) => {
  await enter(page, { hash: 'css' });
  await press(page, 'Find it: 3 questions');
  await expect(title(page)).toContainText('Which part do you make bigger?');
  await labels(page).filter({ hasText: 'Border' }).click();
  await expect(panel(page)).toContainText('That is Border. The cardboard box around it. Try another part.');
  await level(page, 1); // the part is an answer now, not a door
  await labels(page).filter({ hasText: 'Padding' }).click();
  await expect(panel(page)).toContainText('Yes, Padding.');
  await press(page, 'Next question');
  await labels(page).filter({ hasText: 'Gap' }).click();
  await press(page, 'Next question');
  await labels(page).filter({ hasText: 'Container' }).click();
  await press(page, 'Finish');
  await expect(panel(page)).toContainText('3 of 3 found');
  expect((await progress(page)).dive.css).toEqual({ seen: [], ok: [0, 1, 2], les: [], at: {} });
  await page.reload();
  await expect(panel(page)).toContainText('3 of 3 found');
  await expect(page.locator('#rail .on b')).toHaveAttribute('style', 'width:25%'); // 3 of 12 things done here
});

test('a finished room is counted, and the next one is offered', async ({ page }) => {
  await enter(page, { saved: { dive: { html: { seen: [0, 1, 2, 3, 4], ok: [0, 1, 2], les: [0, 1, 2, 3] }, css: { seen: [0], ok: [] } } } });
  await expect(panel(page)).toContainText('1 of 15 rooms finished');
  await press(page, 'Go on with CSS');
  await expect(panel(page)).toContainText('1 of 5 parts opened · 0 of 3 found');
});

test('after the last room the first screen says well done, and offers a review instead of a room', async ({ page }) => {
  const every = { seen: [0, 1, 2, 3, 4], ok: [0, 1, 2], les: [0, 1, 2, 3] };
  const rooms = ['html', 'css', 'js', 'git', 'http', 'ts', 'react', 'node', 'sql', 'deploy', 'auth', 'sec', 'test', 'perf', 'hero'];
  await enter(page, { saved: { dive: Object.fromEntries(rooms.map(id => [id, every])) } });
  await expect(title(page)).toHaveText('You finished every room');
  await expect(panel(page)).toContainText('15 of 15 rooms finished');
  await press(page, 'Start a review');
  await expect(panel(page)).toContainText('Review · 1 of');
});

test('the 3D itself can be clicked: a button in the machine, a part, and a plate of code', async ({ page }) => {
  await enter(page, { hash: 'js' });
  await expect(labels(page)).toHaveCount(5);
  const under = async (label, dy) => {
    const box = await labels(page).filter({ hasText: label }).boundingBox();
    return [box.x + box.width / 2, box.y + (dy > 0 ? box.height : 0) + dy];
  };
  await page.mouse.click(...await under('Event', -50)); // the orange button stands above its label
  await expect(caption(page)).toContainText('Click! add() goes on the pile');
  await page.mouse.click(...await under('Timer', 60)); // the clock hangs below its label
  await level(page, 2);
  await expect(title(page)).toHaveText('Timer');
  const stage = await page.locator('#stage').boundingBox();
  await page.mouse.click(stage.x + stage.width / 2, stage.y + stage.height - 84 - 29);
  await expect(page.locator('.bits button[aria-pressed=true]')).toHaveText('ring,');
  await expect(page.locator('#tip')).toHaveText('what to run later');
});

test('Notes holds the lessons, the choice is remembered, and the way back leads to the same place', async ({ page }) => {
  await enter(page, { hash: 'react' });
  await page.locator('#toNotes').click();
  await expect(page.locator('#lTitle')).toHaveText('React, zero to hero');
  await expect(page.locator('#labs .lab')).toHaveCount(15);
  await page.reload();
  await expect(page.locator('#lTitle')).toBeVisible();
  await page.locator('#next').click();
  await press(page, 'Step into the 3D room');
  await expect(title(page)).toHaveText('Node.js');
  await expect(labels(page)).toHaveCount(5);
  await page.reload();
  await expect(page.locator('#lessons')).toBeHidden();
});

test('without WebGL or the 3D download the notes open by themselves', async ({ page, context }) => {
  await open(page, { model: true, webgl: false, hash: 'css' });
  await expect(page.locator('#lTitle')).toHaveText('CSS, zero to hero');
  expect((await progress(page) || {}).notes).toBeUndefined(); // next time the 3D may work
  const other = await context.newPage();
  await open(other);
  await expect(other.locator('#lTitle')).toBeVisible();
  await expect(other.locator('#to3d')).toBeHidden();
});

test('a review and the request journey leave the room and run on the whole model', async ({ page }) => {
  await enter(page, { hash: 'git' });
  await page.locator('#wrv').click();
  await level(page, 0);
  await expect(panel(page)).toContainText('Review · 1 of 5');
  await expect(page.locator('#wrv')).toHaveText('End review');
  await page.keyboard.press('Escape');
  await expect(title(page)).toHaveText('Your web app, taken apart');
  await press(page, 'Watch a request travel');
  await expect(panel(page)).toContainText('step 1 of 9');
  await page.locator('#rail').getByRole('button', { name: 'CSS' }).click();
  await expect(title(page)).toHaveText('CSS');
  await expect(labels(page)).toHaveCount(5);
});

test('the keyboard reaches every control and never gets lost on the way down and up', async ({ page }) => {
  await enter(page);
  await page.locator('#rail button').nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#rail .on')).toBeFocused();
  await page.locator('#wctl').getByLabel('Padding').focus();
  await page.keyboard.press('ArrowRight');
  await expect(code(page)).toContainText('padding: 17px');
  await labels(page).filter({ hasText: 'Border' }).focus();
  await page.keyboard.press('Enter');
  await expect(title(page)).toBeFocused();
  await page.locator('.bits button').nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.bits button').nth(1)).toBeFocused();
  await page.locator('#panel [data-w=pnext]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#panel [data-w=pnext]')).toBeFocused();
  await page.locator('#crumbs button').first().focus();
  await page.keyboard.press('Enter');
  await expect(title(page)).toBeFocused();
});

test('losing the graphics inside a room brings back that room, not the whole model', async ({ page }) => {
  await enter(page, { hash: 'css' });
  await expect(labels(page)).toHaveCount(5);
  await page.evaluate(() => {
    const gl = document.querySelector('#gl');
    window.lose = (gl.getContext('webgl2') || gl.getContext('webgl')).getExtension('WEBGL_lose_context');
    window.lose.loseContext();
  });
  await expect(page.locator('#nogl')).toBeVisible();
  await expect(labels(page).first()).toBeHidden();
  await page.evaluate(() => window.lose.restoreContext());
  await expect(page.locator('#nogl')).toBeHidden();
  await expect(labels(page).first()).toBeVisible();
  await expect(page.locator('#labs')).toBeHidden();
});

test('the label of an open part is not covered by the path above it', async ({ page }) => {
  await page.setViewportSize({ width: 780, height: 375 });
  await enter(page, { hash: 'css' });
  await labels(page).filter({ hasText: 'Content' }).click();
  await expect(page.locator('#crumbs')).toContainText('Content');
  await expect.poll(() => page.evaluate(() => {
    const [a, b] = ['#rlabs .lab.on', '#crumbs'].map(q => document.querySelector(q).getBoundingClientRect());
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  })).toBe(false);
});

for (const width of [320, 360, 375, 414, 481]) {
  test(`at ${width} px wide the title and the menu do not cover each other, also when reviews are due`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    const due = Object.fromEntries([...Array(12).keys()].map(i => [`${IDS[i]}-0`, { b: 1, d: Date.now() - 1000, n: 1, r: 1 }]));
    await enter(page, { saved: { srs: due } });
    await expect(page.locator('#wrv')).toHaveText('Review: 12 due');
    const covered = () => page.evaluate(() => {
      const words = document.createRange(), menu = document.querySelector('.wmenu').getBoundingClientRect(), h1 = document.querySelector('h1');
      words.selectNodeContents(h1);
      const t = words.getBoundingClientRect();
      return getComputedStyle(h1).visibility !== 'hidden' && t.right > menu.left && t.top < menu.bottom;
    });
    expect(await covered()).toBe(false);
    await page.locator('#wrv').click();
    await expect(page.locator('#wrv')).toHaveText('End review');
    expect(await page.locator('#wrv').innerText()).toBe(width > 480 ? 'End review' : 'End'); // what you see, with its space
    expect(await covered()).toBe(false);
  });
}

for (const [width, height] of [[375, 780], [667, 375], [780, 375], [920, 640], [1280, 720]]) {
  test(`at ${width} by ${height} a caption is a readable strip, clear of the buttons`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await enter(page, { hash: 'sql' });
    await expect(caption(page)).toHaveText('5 rows. That is the whole tray.');
    const lines = () => caption(page).evaluate(e => {
      const s = getComputedStyle(e), b = e.getBoundingClientRect(), z = document.querySelector('.zoom').getBoundingClientRect();
      return { lines: Math.round((b.height - parseFloat(s.paddingTop) * 2) / parseFloat(s.lineHeight)), onButtons: b.left < z.right && b.right > z.left && b.top < z.bottom && b.bottom > z.top };
    });
    expect((await lines()).lines).toBeLessThan(3);
    // about the longest thing a machine says
    await caption(page).evaluate(e => { e.textContent = 'Blocked. 404: not your order. The owner check compares the name on the order with yours.'; });
    const long = await lines();
    expect(long.lines).toBeLessThan(5);
    expect(long.onButtons).toBe(false);
  });
}

for (const [width, height] of [[375, 667], [375, 780], [414, 896]]) {
  test(`at ${width} by ${height} every question of the lessons shows all its answers at once`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, { hash: 'html', world: true, hooks: true, model: 'hang' });
    await page.locator('.wles button').first().waitFor();
    const hidden = await page.evaluate(() => {
      const $ = q => document.querySelector(q), out = [], ids = Object.keys(window.__app.DEEP);
      for (const id of ids) {
        document.querySelectorAll('#rail button')[window.__app.STOPS.findIndex(s => s.id === id)].click();
        for (let n = 0; n < 4; n++) {
          $(`.wles [data-n="${n}"]`).click();
          for (let k = 0; $('[data-w=lnext]') && k < 9; k++) $('[data-w=lnext]').click();
          const last = [...document.querySelectorAll('.wans button')].pop(), b = last.getBoundingClientRect();
          if (!last.contains(document.elementFromPoint(b.left + 20, b.bottom - 4))) out.push(`${id} ${n + 1}`);
          $('#crumbs [data-lv="1"]').click();
        }
      }
      return out;
    });
    expect(hidden).toEqual([]);
  });
}

for (const night of [false, true]) {
  test(`by ${night ? 'night' : 'day'} a wrong answer is as clear in the panel as in the 3D: filled red, with a cross`, async ({ page }) => {
    await open(page, { hash: 'html', world: true, hooks: true, model: 'hang', night });
    const L = await deep(page, 'html', 0), last = L.s.length - 1, r = L.s[last].r, wrong = (r + 1) % 3;
    await lesson(page, 0).click();
    for (let k = 0; k < last; k++) await press(page, 'Next step');
    const mark = i => answer(page, i).evaluate(e => getComputedStyle(e, '::after').content);
    await answer(page, wrong).click();
    await expect(answer(page, wrong)).toHaveCSS('background-color', 'rgb(179, 38, 30)');
    expect(await mark(wrong)).toContain('\u00d7');
    await answer(page, r).click();
    await expect(answer(page, r)).toHaveCSS('background-color', 'rgb(26, 127, 76)');
    expect(await mark(r)).toContain('\u2713');
    await expect(answer(page, wrong)).not.toHaveCSS('background-color', 'rgb(179, 38, 30)');
  });
}

for (const [width, height] of [[375, 667], [375, 780], [414, 896]]) {
  test(`at ${width} by ${height} a review question shows its choices, or the field to type in, without scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, { world: true, hooks: true, model: 'hang' });
    const low = await page.evaluate(() => {
      const out = [], $ = q => document.querySelector(q), stops = window.__app.STOPS;
      for (const [i, s] of stops.entries()) {
        document.querySelectorAll('#rail button')[i].click();
        $('#crumbs [data-lv="0"]').click();
        $('#wrv').click();
        for (let n = 0; n < 5; n++) {
          const box = $('#panel').getBoundingClientRect(), all = [...document.querySelectorAll('#panel .card :is(.opts button, .pool button, .tyf *)')], b = all[all.length - 1].getBoundingClientRect();
          if ($('#panel').scrollTop || b.bottom > box.bottom - 2) out.push(`${s.id} ${n + 1}: ${Math.round(b.bottom - box.bottom)}`);
          $('#panel [data-r="skip"]').click();
        }
        if ($('#wrv').textContent.startsWith('End')) $('#wrv').click();
      }
      return out;
    });
    expect(low).toEqual([]);
  });
}

test('on a large screen the labels grow with the model, and none of them is lost', async ({ page }) => {
  const size = q => page.locator(q).first().evaluate(e => parseFloat(getComputedStyle(e).fontSize));
  await page.setViewportSize({ width: 1100, height: 700 });
  await enter(page);
  expect(await size('#labs .lab')).toBe(13);
  await page.setViewportSize({ width: 1920, height: 1080 });
  expect(await size('#labs .lab')).toBeGreaterThan(15.5);
  await expect(page.locator('#labs .lab:not(.out)')).toHaveCount(15);
  for (const id of ['html', 'sql', 'hero']) {
    await page.locator('#rail button').nth(IDS.indexOf(id)).click();
    await expect(labels(page)).toHaveCount(5);
    expect(await size('#rlabs .lab:not([hidden])')).toBeGreaterThan(15.5);
    await expect(page.locator('#rlabs .lab:not([hidden], .out)')).toHaveCount(5);
  }
});

test('in high-contrast mode you still see what is chosen, how far you are, and which answer was right', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await enter(page, { hash: 'css', hooks: true, saved: { dive: { css: { seen: [0], ok: [0], les: [0], at: {} } } } });
  const fill = q => page.locator(q).first().evaluate(e => getComputedStyle(e).backgroundColor);
  const differ = async (a, b) => expect(await fill(a), `${a} looks like ${b}`).not.toBe(await fill(b));
  await differ('#panel .wseg [aria-pressed=true]', '#panel .wseg [aria-pressed=false]');
  await differ('#rail .on i b', '#rail .on i');
  await differ('#rail .on i', '#rail');
  await lesson(page, 1).click();
  await differ('.wst .on', '.wst i:not(.on)');
  const L = await deep(page, 'css', 1), last = L.s.length - 1;
  for (let k = 0; k < last; k++) await press(page, 'Next step');
  await answer(page, L.s[last].r).click();
  await differ('.wans .yes', '.wans button:not(.yes)');
  await page.locator('#crumbs [data-lv="0"]').click();
  await differ('#labs .lab.on', '#labs .lab:not(.on)');
  await differ('#panel .mbar i', '#panel .mbar');
});

// 1280 by 1024 at 400% zoom: what somebody with low vision may use.
test('zoomed in to 400%, the page scrolls, and the 3D is still big enough to answer in', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 });
  const { errors } = await enter(page, { hash: 'css' });
  const stage = () => page.locator('#stage').evaluate(e => e.clientHeight);
  expect(await stage()).toBeGreaterThan(170);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(page.locator('#crumbs li:visible')).toHaveCount(1);
  expect((await page.locator('#crumbs').boundingBox()).height).toBeLessThan(50); // on one line
  await page.locator('[data-w=find]').scrollIntoViewIfNeeded();
  await press(page, 'Find it: 3 questions');
  await expect(title(page)).toBeInViewport(); // the question
  await labels(page).filter({ hasText: 'Padding' }).click();
  await expect(panel(page)).toContainText('Yes, Padding.');
  await expect(page.locator('#panel .wfb')).toBeInViewport();
  await press(page, 'Next question');
  await expect(title(page)).toBeInViewport();
  await page.keyboard.press('Escape');
  await lesson(page, 0).click();
  await expect(title(page)).toBeInViewport();
  await press(page, 'Next step');
  await expect(title(page)).toBeInViewport();
  expect(await stage()).toBeGreaterThan(170);
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator('#wrv').click();
  await expect(page.locator('#panel .qq')).toBeInViewport();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.locator('#panel [data-r="skip"]').click();
  await expect(page.locator('#panel .qq')).toBeInViewport();
  expect(errors).toEqual([]);
});

test('on a small phone a review always shows the part of the model that the question belongs to', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await enter(page);
  for (const id of ['react', 'html', 'deploy', 'sec', 'hero', 'git']) {
    await page.locator('#rail button').nth(IDS.indexOf(id)).click();
    await level(page, 1);
    await page.locator('#wrv').click(); // the first question is about the room you were in
    await expect(page.locator('#labs .lab.on')).toHaveCount(1);
    await expect(page.locator('#labs .lab.on')).not.toHaveClass(/out/);
    await page.locator('#wrv').click();
  }
});

test('on a phone the first screen shows the whole model, up to the cloud on the far side', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await enter(page);
  for (const name of ['React', 'HTML', 'Node.js', 'SQL', 'Deploy', 'Security', 'Hero skills']) {
    const label = page.locator('#labs .lab').filter({ hasText: name });
    await expect(label).not.toHaveClass(/out/);
    await expect(label).toBeInViewport({ ratio: 1 });
  }
});

for (const [width, height, where] of [[320, 568, 'a small phone'], [375, 780, 'a phone'], [667, 375, 'a phone held sideways'], [784, 588, 'a small wide window'], [820, 700, 'a small wide window'], [1366, 768, 'a laptop'], [1920, 1080, 'a large screen']]) {
  test(`the island and the cloud are not cut off at the sides: ${where}, ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await enter(page, { hooks: true });
    // where the outermost points of the model land: -1 is the left side of the picture, 1 the right side
    const sides = await page.evaluate(async () => {
      const { THREE } = window, { Object3D, Camera, Vector3 } = THREE;
      let scene, camera;
      const [any, cam] = [Object3D, Camera].map(c => c.prototype.updateMatrixWorld);
      Object3D.prototype.updateMatrixWorld = function (f) { if (this.type === 'Scene') scene = this; return any.call(this, f); };
      Camera.prototype.updateMatrixWorld = function (f) { if (this.isPerspectiveCamera) camera = this; return cam.call(this, f); };
      window.__app.getSc().focus('html');
      while (!scene || !camera) await new Promise(requestAnimationFrame);
      const v = new Vector3(), x = [];
      for (const part of scene.children) {
        if (!part.userData.id && !(part.geometry && part.geometry.type === 'BoxGeometry')) continue; // the sky may go on
        part.traverse(o => {
          const at = o.isMesh && o.geometry.attributes.position;
          for (let i = 0; at && i < at.count; i++) x.push(v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld).project(camera).x);
        });
      }
      return { points: x.length, left: x.reduce((a, b) => Math.min(a, b)), right: x.reduce((a, b) => Math.max(a, b)) };
    });
    expect(sides.points).toBeGreaterThan(1000);
    expect(sides.left).toBeGreaterThan(-1);
    expect(sides.right).toBeLessThan(1);
  });
}

for (const [width, height] of [[784, 588], [850, 600], [900, 650]]) test(`in a small wide window every layer but one keeps its label: ${width} by ${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await enter(page);
  for (const name of ['React', 'TypeScript', 'JavaScript', 'HTML', 'Deploy']) {
    const label = page.locator('#labs .lab').filter({ hasText: name });
    await expect(label).not.toHaveClass(/out/);
    await expect(label).toBeInViewport({ ratio: 1 });
  }
});

test('on a phone a link to a room shows that room in the row of rooms', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await enter(page, { hash: 'sec' });
  await expect(title(page)).toHaveText('Security');
  await expect(page.locator('#rail .on')).toBeInViewport({ ratio: 0.9 });
});

test('damaged room progress is repaired', async ({ page }) => {
  await enter(page, { hash: 'css', saved: { dive: { css: { seen: [0, 0, 9, 'x', 2], ok: 'no', les: [1, 1, 8, null], at: { 2: 99 } }, moon: { seen: [1], ok: [] }, js: 7 } } });
  await expect(panel(page)).toContainText('1 of 4 lessons done · 2 of 5 parts opened · 0 of 3 found');
  await expect(panel(page)).not.toContainText('go on at step');
});

for (const at of [['length', 0], ['map', 'x'], [0, 'length'], { 1: '2' }, { length: 1, map: 'x', 0: 'length' }, { 0: -1, 1: 1.5, 2: null, 9: 1 }, 'x', null]) {
  test(`a damaged place in a lesson costs no other progress: ${JSON.stringify(at)}`, async ({ page }) => {
    const { errors } = await enter(page, { hash: 'css', saved: { dive: { css: { seen: [0], ok: [], les: [3], at } } } });
    await expect(panel(page)).toContainText('1 of 4 lessons done · 1 of 5 parts opened');
    await expect(panel(page)).not.toContainText('go on at step');
    await lesson(page, 0).click();
    await expect(step(page)).toHaveText(/^Zero · step 1 of \d$/);
    expect(errors).toEqual([]);
  });
}

// ---- the lessons: small steps that you go through at your own speed ----
const lesson = (page, n) => page.locator('.wles button').nth(n);
const step = page => page.locator('#panel .kick');
const answer = (page, n) => page.locator('.wans button').nth(n);
const deep = (page, id, n) => page.evaluate(([i, k]) => window.__app.DEEP[i][k], [id, n]);
// What really stands on the 3D stage: window.stage answers questions about it. Needs hooks.
const watchStage = page => page.evaluate(() => {
  const { THREE } = window;
  let camera;
  const update = THREE.Camera.prototype.updateMatrixWorld;
  THREE.Camera.prototype.updateMatrixWorld = function (f) { if (this.isPerspectiveCamera) camera = this; return update.call(this, f); };
  const all = (id, test) => { const l = []; window.__app.getSc().made(id).w.traverse(o => { if (test(o)) l.push(o); }); return l; };
  const thing = (id, k) => all(id, o => o.userData.k === k)[0];
  const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  // an arrow is a thin stick, which grows until it reaches the other side
  const sticks = id => all(id, o => o.geometry && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.05 && seen(o) && o.scale.y > 0.14);
  window.stage = {
    size: (id, k) => { const o = thing(id, k); return o && seen(o) ? +o.scale.x.toFixed(2) : 0; },
    things: id => all(id, o => o.userData.k !== undefined && seen(o) && o.scale.x > 0.99).length,
    arrows: id => sticks(id).length,
    arrowColours: id => sticks(id).map(o => o.material.color.getHexString()),
    colours: (id, k) => { const l = []; thing(id, k).traverse(o => { for (const m of [].concat(o.material || [])) l.push(m.color.getHexString()); }); return l; },
    at: (id, k) => { const v = thing(id, k).getWorldPosition(new THREE.Vector3()).project(camera), b = document.querySelector('#gl').getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; },
    place: () => camera ? camera.position.toArray().map(n => n.toFixed(2)).join() : '',
  };
});

test('a lesson goes step by step, asks a question at the end, and is remembered', async ({ page }) => {
  const { errors } = await enter(page, { hash: 'git', hooks: true });
  await expect(page.locator('.wles button')).toHaveCount(4);
  const L = await deep(page, 'git', 0), n = L.s.length;
  await lesson(page, 0).click();
  await expect(title(page)).toHaveText(L.s[0].t);
  await expect(title(page)).toBeFocused();
  await expect(step(page)).toHaveText(`Zero · step 1 of ${n}`);
  await expect(page.locator('#crumbs')).toContainText(L.n);
  await expect(page.locator('#rlabs .lab:visible')).toHaveCount(0); // the machine makes room for the lesson
  await press(page, 'Next step');
  await expect(title(page)).toHaveText(L.s[1].t);
  await press(page, 'Back');
  await expect(title(page)).toHaveText(L.s[0].t);
  for (let k = 1; k < n; k++) await press(page, 'Next step');
  await expect(step(page)).toHaveText(`Zero · step ${n} of ${n}`);
  await expect(panel(page).getByRole('button', { name: /^Next/ })).toHaveCount(0); // first the question
  const wrong = L.s[n - 1].a.findIndex((_, i) => i !== L.s[n - 1].r);
  await answer(page, wrong).click();
  await expect(page.locator('.wfb.no')).toBeVisible();
  expect((await progress(page)).dive.git.les).toEqual([]);
  await answer(page, L.s[n - 1].r).click();
  await expect(page.locator('.wfb.yes')).toBeVisible();
  await expect(panel(page)).toContainText('Lesson 1 of 4 is done.');
  expect((await progress(page)).dive.git.les).toEqual([0]);
  await press(page, 'Next lesson');
  await expect(step(page)).toContainText('Rookie · step 1 of');
  await page.keyboard.press('Escape');
  await expect(lesson(page, 0)).toContainText('done');
  await expect(panel(page)).toContainText('1 of 4 lessons done');
  await expect(labels(page)).toHaveCount(5);
  expect(errors).toEqual([]);
});

test('you can stop in the middle of a lesson and go on there after a reload', async ({ page }) => {
  await enter(page, { hash: 'sql', hooks: true });
  const L = await deep(page, 'sql', 1);
  await lesson(page, 1).click();
  await press(page, 'Next step');
  await press(page, 'Next step');
  await page.reload();
  await expect(lesson(page, 1)).toContainText(`go on at step 3 of ${L.s.length}`);
  await lesson(page, 1).click();
  await expect(title(page)).toHaveText(L.s[2].t.replaceAll('`', ''));
});

test('a question in a lesson can be answered by clicking the thing itself, and the thing shows it', async ({ page }) => {
  await enter(page, { hash: 'http', hooks: true, saved: { dive: { http: { seen: [], ok: [], les: [], at: { 3: 5 } } } } });
  await watchStage(page);
  await lesson(page, 3).click();
  await expect(panel(page)).toContainText('Choose here, or click it in the 3D.');
  const { a, r } = await page.evaluate(() => window.__app.DEEP.http[3].s[5]), wrong = a.findIndex((_, i) => i !== r);
  const click = async k => { const [x, y] = await page.evaluate(n => window.stage.at('http', n), k); await page.mouse.click(x, y); };
  await expect.poll(() => page.evaluate(k => window.stage.size('http', k), a[r][2])).toBe(1);
  await click(a[wrong][2]);
  await expect(page.locator('.wfb.no')).toHaveText(a[wrong][1].replaceAll('`', ''));
  expect(await page.evaluate(k => window.stage.colours('http', k), a[wrong][2])).toContain('b3261e');
  await click(a[r][2]);
  await expect(page.locator('.wfb.yes')).toHaveText(a[r][1].replaceAll('`', ''));
  expect(await page.evaluate(k => window.stage.colours('http', k), a[r][2])).toContain('1a7f4c');
});

test('the right answer changes the stage', async ({ page }) => {
  await enter(page, { hash: 'node', hooks: true });
  await watchStage(page);
  const L = await deep(page, 'node', 3), last = L.s.length - 1, added = Object.keys(L.s[last].y)[0];
  await lesson(page, 3).click();
  for (let k = 0; k < last; k++) await press(page, 'Next step');
  const before = await page.evaluate(() => window.stage.arrows('node'));
  await answer(page, L.s[last].r).click();
  await expect.poll(() => page.evaluate(k => window.stage.size('node', k), added)).toBe(1);
  await expect.poll(() => page.evaluate(() => window.stage.arrows('node'))).toBeGreaterThan(before);
});

test('with motion on, a lesson plays too: things grow, glide and get their arrows', async ({ page }) => {
  const { errors } = await open(page, { hash: 'git', model: true, world: true, hooks: true });
  await watchStage(page);
  const L = await deep(page, 'git', 0);
  await lesson(page, 0).click();
  for (const k of [0, 1, 2]) {
    if (k) await press(page, 'Next step');
    const want = await page.evaluate(n => Object.values(window.__app.stageAt(window.__app.DEEP.git[0], n)).map(e => !!e.link), k);
    await expect.poll(() => page.evaluate(() => window.stage.things('git'))).toBe(want.filter(x => !x).length);
    await expect.poll(() => page.evaluate(() => window.stage.arrows('git'))).toBe(want.filter(x => x).length);
  }
  await expect(title(page)).toHaveText(L.s[2].t.replaceAll('`', ''));
  await page.keyboard.press('Escape');
  await expect(labels(page)).toHaveCount(5);
  expect(await page.evaluate(() => window.stage.things('git'))).toBe(0);
  expect(errors).toEqual([]);
});

test('every lesson remembers its own place', async ({ page }) => {
  await enter(page, { hash: 'css' });
  for (const [n, k] of [[0, 3], [1, 2]]) {
    await lesson(page, n).click();
    for (let i = 0; i < k; i++) await press(page, 'Next step');
    await page.keyboard.press('Escape');
  }
  await lesson(page, 2).click();
  await page.keyboard.press('Escape');
  await expect(lesson(page, 0)).toContainText('go on at step 4 of');
  await expect(lesson(page, 1)).toContainText('go on at step 3 of');
  await expect(lesson(page, 2)).not.toContainText('go on');
});

test('the right answer counts in a room without saved progress, as after loading another backup', async ({ page }) => {
  const { errors } = await enter(page, { hash: 'css', hooks: true });
  const L = await deep(page, 'css', 0), last = L.s.length - 1;
  await lesson(page, 0).click();
  for (let k = 0; k < last; k++) await press(page, 'Next step');
  await page.locator('#toNotes').click();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Load from a file' }).click()]);
  await chooser.setFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'web-stack', data: { v: 2, chk: { js: true } } })) });
  const replace = page.getByRole('group', { name: 'Replace the progress on this page?' }).getByRole('button').first();
  await expect(page.locator('#bkMsg').or(replace).first()).toBeVisible();
  if (await replace.isVisible()) await replace.click();
  await expect(page.locator('#bkMsg')).toContainText('Loaded');
  await page.locator('#to3d').click();
  await answer(page, L.s[last].r).click();
  await expect(panel(page)).toContainText('Lesson 1 of 4 is done.');
  expect((await progress(page)).dive.css.les).toEqual([0]);
  expect(errors).toEqual([]);
});

for (const [width, height] of [[375, 780], [375, 667], [780, 375]]) {
  test(`at ${width} by ${height} you see what your answer means, and every page of the panel starts at its top`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await enter(page, { hash: 'hero', hooks: true });
    const seen = q => page.evaluate(s => {
      const [e, box, bar] = [s, '#panel', '#panel .wbt'].map(x => document.querySelector(x).getBoundingClientRect());
      return e.top >= box.top - 1 && e.bottom <= Math.max(box.top, Math.min(box.bottom, bar.top < e.top ? box.bottom : bar.top)) + 1;
    }, q);
    const down = () => page.evaluate(() => { const p = document.querySelector('#panel'); p.scrollTop = p.scrollHeight; });
    for (const n of [0, 1]) {
      const L = await deep(page, 'hero', n), last = L.s.length - 1, wrong = L.s[last].a.findIndex((_, i) => i !== L.s[last].r);
      if (!n) { await down(); await lesson(page, 0).click(); }
      expect(await seen('#panel .kick'), 'the first line of the lesson').toBe(true);
      for (let k = 0; k < last; k++) await press(page, 'Next step');
      for (const i of [wrong, L.s[last].r]) {
        await answer(page, i).click();
        await expect.poll(() => seen('#panel .wfb'), `what answer ${i} means`).toBe(true);
      }
      await down();
      await press(page, 'Next lesson');
    }
    await down();
    await page.keyboard.press('Escape');
    expect(await seen('#panel h2'), 'the name of the room').toBe(true);
  });
}

test('the focus stays on the lesson you had reached when the panel is drawn again', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, { hash: 'css', model: 'late', world: true });
  await expect(panel(page)).toContainText('Loading the machine…');
  await lesson(page, 2).focus();
  await expect(page.locator('#wctl')).not.toContainText('Loading the machine…');
  await expect(lesson(page, 2)).toBeFocused();
});

test('after a lesson the camera stands where it stood before', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await enter(page, { hash: 'sec', hooks: true });
  await watchStage(page);
  const place = () => page.evaluate(() => window.stage.place());
  await lesson(page, 1).click();
  await page.keyboard.press('Escape');
  await expect.poll(place).not.toBe('');
  const before = await place();
  await lesson(page, 1).click();
  for (let k = 0; k < 4; k++) await press(page, 'Next step');
  await page.locator('#toNotes').click();
  await page.locator('#to3d').click();
  await page.keyboard.press('Escape');
  await expect.poll(place).toBe(before);
});

test('the arrows of a lesson change with the night colours', async ({ page }) => {
  await enter(page, { hash: 'html', hooks: true });
  await watchStage(page);
  await lesson(page, 1).click();
  await press(page, 'Next step');
  const colours = () => page.evaluate(() => window.stage.arrowColours('html').join());
  await expect.poll(colours).not.toBe('');
  const day = await colours();
  await page.locator('.wmenu .sky').click();
  await expect.poll(colours).not.toBe(day);
  const night = await colours();
  await press(page, 'Next step');
  await press(page, 'Back');
  await expect.poll(colours).toBe(night);
});

test('every step of every lesson can be shown, and nothing is cut off or runs out of the panel', async ({ page }) => {
  test.setTimeout(170_000 * SLOW);
  await page.setViewportSize({ width: 1280, height: 720 });
  const { errors } = await enter(page, { hash: 'html', hooks: true });
  await expect(labels(page)).toHaveCount(5);
  const bad = await page.evaluate(async () => {
    const { DEEP } = window.__app, out = [], $ = q => document.querySelector(q), wait = ms => new Promise(r => setTimeout(r, ms));
    const ids = Object.keys(DEEP);
    for (const id of ids) {
      document.querySelectorAll('#rail button')[ids.indexOf(id)].click();
      await wait(60);
      for (let n = 0; n < 4; n++) {
        document.querySelectorAll('.wles button')[n].click();
        const L = DEEP[id][n];
        for (let k = 0; k < L.s.length; k++) {
          await wait(20);
          const where = `${id} ${n + 1}.${k + 1}`, p = $('#panel');
          if ($('#panel h2').textContent !== L.s[k].t.replaceAll('`', '')) out.push(where + ' shows another step');
          if (p.scrollWidth > p.clientWidth) out.push(where + ' is wider than the panel');
          if (k < L.s.length - 1) $('[data-w=lnext]').click();
        }
        document.querySelectorAll('.wans button')[L.s[L.s.length - 1].r].click();
        if (!$('.wfb.yes')) out.push(`${id} ${n + 1}: the right answer is not accepted`);
        $('#crumbs li:nth-child(2) button').click();
        await wait(20);
      }
    }
    return out;
  });
  expect(bad).toEqual([]);
  const saved = (await progress(page)).dive;
  for (const id of IDS) expect(saved[id].les, id).toEqual([0, 1, 2, 3]);
  expect(errors).toEqual([]);
});

const SCREENS = { laptop: { width: 1280, height: 720 }, phone: { width: 375, height: 780 }, 'phone on its side': { width: 780, height: 375 } };
for (const [name, size] of Object.entries(SCREENS)) for (const rooms of [IDS.slice(0, 5), IDS.slice(5, 10), IDS.slice(10)]) {
  test(`on a ${name} the stage of every lesson is inside the picture, uncovered, with room for its arrows (${rooms[0]} to ${rooms[4]})`, async ({ page }) => {
    test.setTimeout(90_000 * SLOW);
    await page.setViewportSize(size);
    await enter(page, { hash: 'html', hooks: true });
    await expect(labels(page)).toHaveCount(5);
    const bad = await page.evaluate(async rooms => {
      const { DEEP, stageAt } = window.__app, { THREE } = window, out = [], $ = q => document.querySelector(q), wait = ms => new Promise(r => setTimeout(r, ms)), ids = Object.keys(DEEP);
      let camera;
      const update = THREE.Camera.prototype.updateMatrixWorld;
      THREE.Camera.prototype.updateMatrixWorld = function (f) { if (this.isPerspectiveCamera) camera = this; update.call(this, f); };
      const box = new THREE.Box3(), v = new THREE.Vector3();
      // a clock that runs 40 times faster: after 8 frames everything has arrived
      const real = performance.now.bind(performance), t0 = real();
      performance.now = () => t0 + (real() - t0) * 40;
      const settled = async () => { for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame); };
      for (const id of rooms) {
        document.querySelectorAll('#rail button')[ids.indexOf(id)].click();
        await wait(60);
        for (let n = 0; n < 4; n++) {
          document.querySelectorAll('.wles button')[n].click();
          for (let k = 0; k < DEEP[id][n].s.length; k++) {
            await settled();
            let sticks = 0;
            const things = [], now = stageAt(DEEP[id][n], k); // what the last step left behind is still shrinking away
            window.__app.getSc().made(id).w.traverse(o => { if (o.userData.k in now && !now[o.userData.k].link) things.push(o);
              // the stick of an arrow, without its point
              if (o.geometry && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.05 && o.visible && o.parent.visible) sticks++;
              if (o.geometry && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.05 && o.scale.y < 0.15 && o.parent.children[1]?.geometry?.type === 'ConeGeometry') out.push(`${id} ${n + 1}.${k + 1}: an arrow of ${o.scale.y.toFixed(2)}, too short to see`);
            });
            if (!things.length) out.push(`${id} ${n + 1}.${k + 1} is empty`);
            const arrows = Object.values(now).filter(e => e.link).length;
            if (sticks !== arrows) out.push(`${id} ${n + 1}.${k + 1} shows ${sticks} of ${arrows} arrows`);
            for (const o of things) {
              if (o.scale.x < 0.99) out.push(`${id} ${n + 1}.${k + 1} ${o.userData.k} is not there yet`);
              box.setFromObject(o);
              const ends = [box.min.x, box.max.x].flatMap(x => [box.min.y, box.max.y].map(y => { v.set(x, y, box.max.z).project(camera); return [v.x, v.y]; }));
              const far = Math.max(...ends.flat().map(Math.abs));
              if (far > 1) out.push(`${id} ${n + 1}.${k + 1} ${o.userData.k}: ${far.toFixed(2)}`);
              // on the screen: how much of it lies under the path, the menu or the zoom buttons?
              const gl = $('#gl').getBoundingClientRect(), xs = ends.map(p => gl.left + (p[0] + 1) / 2 * gl.width), ys = ends.map(p => gl.top + (1 - p[1]) / 2 * gl.height);
              const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
              for (const q of ['#crumbs', '.wmenu', '.zoom']) {
                const c = $(q).getBoundingClientRect(), share = Math.max(0, Math.min(r, c.right) - Math.max(l, c.left)) * Math.max(0, Math.min(b, c.bottom) - Math.max(t, c.top)) / ((r - l) * (b - t));
                if (share > 0.1) out.push(`${id} ${n + 1}.${k + 1} ${o.userData.k}: ${Math.round(share * 100)}% under ${q}`);
              }
            }
            if (k < DEEP[id][n].s.length - 1) $('[data-w=lnext]').click();
          }
          $('#crumbs li:nth-child(2) button').click();
          await wait(20);
        }
      }
      return out;
    }, rooms);
    expect(bad).toEqual([]);
  });
}

for (const [name, size] of Object.entries({ phone: { width: 375, height: 780 }, pane: { width: 720, height: 900 }, 'phone on its side': { width: 780, height: 375 } })) {
  test(`on a ${name} nothing is cut off: labels stay inside, apart from each other and from the buttons`, async ({ page }) => {
    test.setTimeout(60_000 * SLOW);
    await page.setViewportSize(size);
    await enter(page, { hash: 'html' });
    for (let i = 0; i < IDS.length; i++) {
      await page.evaluate(k => document.querySelectorAll('#rail button')[k].click(), i);
      await expect(labels(page)).toHaveCount(5);
      await page.waitForTimeout(150);
      const bad = await page.evaluate(() => {
        const box = e => e.getBoundingClientRect(), stage = box(document.querySelector('#stage')), out = [];
        const seen = [...document.querySelectorAll('#rlabs .lab')].filter(l => !l.hidden && !l.classList.contains('out'));
        const all = [...seen, ...document.querySelectorAll('.wmenu .btn, #crumbs')];
        for (const l of seen) {
          const r = box(l);
          if (r.left < stage.left || r.right > stage.right || r.top < stage.top || r.bottom > stage.bottom) out.push(l.textContent + ' is cut off');
          for (const o of all) { const q = box(o); if (o !== l && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top) out.push(l.textContent + ' covers ' + o.textContent); }
        }
        if (seen.length < 3) out.push('only ' + seen.length + ' labels');
        if (document.documentElement.scrollWidth > innerWidth) out.push('sideways scroll');
        if (document.querySelector('#panel').scrollWidth > document.querySelector('#panel').clientWidth) out.push('the panel scrolls sideways');
        return out;
      });
      expect(bad, IDS[i]).toEqual([]);
    }
  });
}

for (const scheme of ['day', 'night']) {
  test(`the automatic accessibility check finds nothing in the world (${scheme})`, async ({ page }) => {
    await enter(page);
    if (scheme === 'night') await page.getByRole('button', { name: 'Night colours' }).click();
    await expect(page.locator('html')).toHaveCSS('color-scheme', scheme === 'night' ? 'dark' : 'light');
    expect(await axe(page), 'whole model').toEqual([]);
    for (const id of ['css', 'sql']) {
      await page.evaluate(h => { location.hash = '#' + h; }, id);
      await expect(labels(page)).toHaveCount(5);
      expect(await axe(page), id).toEqual([]);
    }
    await press(page, 'Find it: 3 questions');
    await labels(page).first().click();
    expect(await axe(page), 'a wrong answer').toEqual([]);
    await page.keyboard.press('Escape');
    await labels(page).filter({ hasText: 'Filter' }).click();
    await page.locator('.bits button').first().click();
    expect(await axe(page), 'a part').toEqual([]);
    await page.keyboard.press('Escape');
    await lesson(page, 0).click();
    expect(await axe(page), 'a lesson').toEqual([]);
    while (await panel(page).getByRole('button', { name: 'Next step' }).count()) await press(page, 'Next step');
    for (const n of [0, 1, 2]) if (!await page.locator('.wans .yes').count()) { await answer(page, n).click(); expect(await axe(page), 'answer ' + n).toEqual([]); }
  });
}
