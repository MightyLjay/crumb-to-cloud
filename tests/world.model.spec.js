// The 3D world: the page opens in it, every stop has a room, and every room has parts, a machine and questions.
const { test, expect } = require('@playwright/test');
const { open, axe, progress } = require('./app');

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
  await press(page, 'Start with HTML');
  await expect(page.locator('#veil')).toHaveClass(/on/);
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
    await expect(caption(page)).toContainText('Good tags tell a blind visitor', { timeout: 12000 });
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
    await expect(caption(page)).toContainText('puts 1 in the jar', { timeout: 9000 });
    await only(page, 'Timer of 0 ms, busy cook');
    await expect(caption(page)).toContainText('so ring() has to wait', { timeout: 9000 });
  },
  async git(page) {
    await only(page, 'Merge');
    await expect(caption(page)).toContainText('Nothing to merge yet');
    await only(page, 'New branch');
    await expect(caption(page)).toContainText('You are on add-cart now');
    await only(page, 'Commit');
    await expect(caption(page)).toContainText('main has not changed', { timeout: 9000 });
    await only(page, 'Merge');
    await expect(caption(page)).toContainText('Both roads join');
    await only(page, 'Push');
    await expect(caption(page)).toContainText('Your teammates can get them now', { timeout: 9000 });
    await only(page, 'Push');
    await expect(caption(page)).toContainText('already has every commit');
  },
  async http(page) {
    await only(page, 'Typo');
    await only(page, 'Send it');
    await expect(caption(page)).toContainText('404 Not Found', { timeout: 9000 });
  },
  async ts(page) {
    await only(page, 'Throw 42');
    await expect(caption(page)).toContainText('42 + 3 is 45', { timeout: 9000 });
    await only(page, "Throw '42'");
    await expect(caption(page)).toContainText('does not fit a number', { timeout: 9000 });
    await flip(page, 'Check types');
    await only(page, "Throw '42'");
    await expect(caption(page)).toContainText("gives '423'", { timeout: 9000 });
  },
  async react(page) {
    await only(page, 'Add one');
    await expect(caption(page)).toContainText('2 of 8 blocks', { timeout: 9000 });
    await only(page, 'In App');
    await only(page, 'Add one');
    await expect(caption(page)).toContainText('All 8 blocks', { timeout: 9000 });
  },
  async node(page) {
    await only(page, 'Signed out');
    await only(page, 'Send the order');
    await expect(caption(page)).toContainText('401: sign in first', { timeout: 9000 });
    await only(page, 'Two orders at once');
    await expect(caption(page)).toContainText('Order 2 is done first', { timeout: 12000 });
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
    await expect(caption(page)).toContainText('v1 stays live', { timeout: 9000 });
    await flip(page, 'Break a test');
    await only(page, 'Push');
    await expect(caption(page)).toContainText('v2 is live', { timeout: 12000 });
    await only(page, 'Roll back');
    await expect(caption(page)).toContainText('v1 is back', { timeout: 9000 });
  },
  async auth(page) {
    await only(page, 'Try the door');
    await expect(caption(page)).toContainText('401: no key card', { timeout: 9000 });
    await only(page, 'Wrong');
    await only(page, 'Sign in');
    await expect(caption(page)).toContainText('No match', { timeout: 9000 });
    await only(page, 'Right');
    await only(page, 'Sign in');
    await expect(caption(page)).toContainText('hands over a key card', { timeout: 9000 });
    await page.waitForTimeout(900);
    await only(page, 'Try the door');
    await expect(caption(page)).toContainText('Come in, Mia', { timeout: 9000 });
  },
  async sec(page) {
    await only(page, 'Peek');
    await only(page, 'Attack');
    await expect(caption(page)).toContainText('Blocked. 404: not your order', { timeout: 9000 });
    await flip(page, 'Its shield is up');
    await expect(caption(page)).toContainText('Owner check is off');
    await only(page, 'Attack');
    await expect(caption(page)).toContainText('someone else’s order', { timeout: 9000 });
    await only(page, 'SQL');
    await expect(page.locator('#wctl').getByLabel('Its shield is up')).toBeChecked(); // each attack has its own shield
  },
  async test(page) {
    await only(page, 'In the wiring');
    await only(page, 'Run the tests');
    await expect(caption(page)).toContainText('every unit test passed', { timeout: 15000 });
  },
  async perf(page) {
    await only(page, 'Load the page');
    await expect(caption(page)).toContainText('4.6 seconds: poor', { timeout: 9000 });
    for (const t of ['Smaller picture', 'Defer the script', 'Near server']) await flip(page, t);
    await only(page, 'Load the page');
    await expect(caption(page)).toContainText('1.3 seconds: good', { timeout: 9000 });
  },
  async hero(page) {
    await only(page, 'Press Buy');
    await expect(caption(page)).toContainText('Thank you', { timeout: 12000 });
    await only(page, 'Give me a mystery');
    await expect(caption(page)).toContainText('Click the room that is broken');
    for (let i = 0; i < 5 && !/^Yes/.test(await caption(page).innerText()); i++) await labels(page).nth(i).click();
    await expect(caption(page)).toContainText('Yes,');
    await level(page, 1); // a guess does not open the part
  },
};

for (const id of IDS) {
  test(`room ${id}: the machine runs, and every part opens with its code explained`, async ({ page }) => {
    test.setTimeout(60_000);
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
  expect((await progress(page)).dive.css).toEqual({ seen: [], ok: [0, 1, 2] });
  await page.reload();
  await expect(panel(page)).toContainText('3 of 3 found');
  await expect(page.locator('#rail .on b')).toHaveAttribute('style', 'width:38%'); // 3 of 8 things done here
});

test('a finished room is counted, and the next one is offered', async ({ page }) => {
  await enter(page, { saved: { dive: { html: { seen: [0, 1, 2, 3, 4], ok: [0, 1, 2] }, css: { seen: [0], ok: [] } } } });
  await expect(panel(page)).toContainText('1 of 15 rooms finished');
  await press(page, 'Go on with CSS');
  await expect(panel(page)).toContainText('1 of 5 parts opened · 0 of 3 found');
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

test('damaged room progress is repaired', async ({ page }) => {
  await enter(page, { hash: 'css', saved: { dive: { css: { seen: [0, 0, 9, 'x', 2], ok: 'no' }, moon: { seen: [1], ok: [] }, js: 7 } } });
  await expect(panel(page)).toContainText('2 of 5 parts opened · 0 of 3 found');
});

for (const [name, size] of Object.entries({ phone: { width: 375, height: 780 }, pane: { width: 720, height: 900 }, 'phone on its side': { width: 780, height: 375 } })) {
  test(`on a ${name} nothing is cut off: labels stay inside, apart from each other and from the buttons`, async ({ page }) => {
    test.setTimeout(60_000);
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
  });
}
