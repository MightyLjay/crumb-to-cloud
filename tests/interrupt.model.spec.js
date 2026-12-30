// What happens when a learner does not wait: a machine is stopped, left or asked about while it is still moving.
const { test, expect } = require('@playwright/test');
const { open, progress, KEY, SLOW } = require('./app');

const panel = page => page.locator('#panel');
const title = page => page.locator('#panel h2');
const caption = page => page.locator('#wsay');
const code = page => page.locator('#wcode');
const labels = page => page.locator('#rlabs .lab:not([hidden])');
const label = (page, text) => labels(page).filter({ hasText: text });
const press = (page, name) => panel(page).getByRole('button', { name, exact: true }).click();
const crumb = (page, name) => page.locator('#crumbs').getByRole('button', { name, exact: true }).click();

const enter = async (page, hash, options = {}) => {
  if (!options.motion) await page.emulateMedia({ reducedMotion: 'reduce' });
  const app = await open(page, { model: true, world: true, hooks: true, hash, ...options });
  await expect(labels(page)).toHaveCount(5);
  return app;
};
// Everything in a room that can be seen: where it is, how it is turned, its size and its colour.
// In two rooms a card keeps the last answer, so there the colours of cards do not count.
const look = (page, id) => page.evaluate(i => {
  const answers = ['http', 'ts'].includes(i);
  const out = [], n = v => Math.round(v * 100) / 100;
  const walk = o => {
    if (!o.visible) return;
    if (o.isMesh) {
      o.updateWorldMatrix(true, false);
      out.push([...o.matrixWorld.elements.map(n), ...(answers && o.says ? [] : [].concat(o.material)).map(m => m.color.getHexString() + (m.emissive ? m.emissive.getHexString() : ''))].join(' '));
    }
    o.children.forEach(walk);
  };
  walk(window.__app.getSc().made(i).g);
  return out;
}, id);
const balls = (page, id, radius) => page.evaluate(([i, r]) => {
  const out = [];
  window.__app.getSc().made(i).g.traverse(o => { if (o.isMesh && o.geometry.parameters.radius === r) out.push(o.position.toArray()); });
  return out;
}, [id, radius]);

// The questions of a room, answered by clicking the label of the right part.
const answerAll = async (page, id) => {
  const { p, q } = await page.evaluate(i => window.__app.ROOMS[i], id);
  await panel(page).getByRole('button', { name: /^Find it/ }).click();
  for (const [k, [text, part]] of q.entries()) {
    await expect(title(page)).toHaveText(text);
    await label(page, p[part][0]).first().click({ timeout: 3000 });
    await expect(panel(page)).toContainText('Yes, ' + p[part][0]);
    await press(page, k < q.length - 1 ? 'Next question' : 'Finish');
  }
};
const ACTIONS = {
  html: ['Read it like a screen reader'], css: [], js: ['Click the button', 'Start a timer', 'Timer of 0 ms, busy cook'], git: ['New branch', 'Commit', 'Merge', 'Push'],
  http: ['Typo', 'Send it'], ts: ['Throw 42', "Throw '42'"], react: ['Add one'], node: ['Send the order', 'Two orders at once'], sql: [], deploy: ['Push', 'Roll back'],
  auth: ['Try the door', 'Sign in', 'Sign out'], sec: ['Attack'], test: ['Run the tests'], perf: ['Load the page'], hero: ['Press Buy', 'Give me a mystery'],
};
for (const [id, actions] of Object.entries(ACTIONS)) {
  test(`room ${id}: every question can be answered, whatever the machine was doing`, async ({ page }) => {
    const { errors } = await enter(page, id);
    if (id === 'css') await page.locator('#wctl').getByLabel('Gap').fill('0');
    for (const name of actions) {
      await press(page, name);
      await page.waitForTimeout(250);
      await answerAll(page, id);
    }
    if (!actions.length) await answerAll(page, id);
    expect(errors).toEqual([]);
  });
}

// These machines keep nothing from one run to the next, so a stopped run must leave no trace.
for (const id of ['html', 'js', 'http', 'ts', 'react', 'node', 'sec', 'test', 'perf', 'hero']) {
  test(`room ${id}: a machine stopped halfway leaves no trace`, async ({ page }) => {
    await enter(page, id, { motion: true });
    await page.waitForTimeout(1600); // the slider in the HTML room moves by itself at first
    const stop = async () => { await panel(page).getByRole('button', { name: /^Find it/ }).click(); await press(page, 'Stop asking'); };
    for (const name of ACTIONS[id].filter(n => n !== 'Typo')) {
      await stop();
      const before = await look(page, id);
      for (const ms of [200, 900]) {
        await press(page, name);
        await page.waitForTimeout(ms);
        await stop();
        expect(await look(page, id), `${name}, stopped after ${ms} ms`).toEqual(before);
      }
    }
  });
}

test('what one room said does not follow you into the next', async ({ page }) => {
  await enter(page, 'js');
  await press(page, 'Click the button');
  await expect(caption(page)).toContainText('free again', { timeout: 9000 * SLOW });
  await press(page, 'Next room: Git');
  await expect(title(page)).toHaveText('Shell + Git');
  await expect(caption(page)).toBeHidden();
});

test('a running machine is silent while a question is open', async ({ page }) => {
  await enter(page, 'node');
  await press(page, 'Send the order');
  await expect(caption(page)).toContainText('The host checks');
  await press(page, 'Find it: 3 questions');
  await page.evaluate(() => { window.said = []; new MutationObserver(() => window.said.push(document.querySelector('#wsay').textContent)).observe(document.querySelector('#wsay'), { childList: true }); });
  await page.waitForTimeout(3500);
  expect(await page.evaluate(() => window.said)).toEqual([]);
});

test('a mystery ends when the questions start', async ({ page }) => {
  await enter(page, 'hero');
  await press(page, 'Give me a mystery');
  await expect(caption(page)).toContainText('Click the room that is broken');
  await press(page, 'Find it: 3 questions');
  await press(page, 'Stop asking');
  await label(page, 'Database').click();
  await expect(title(page)).toHaveText('Database');
});

test('a new letter never gets the answer to the old one', async ({ page }) => {
  await enter(page, 'http');
  await press(page, 'Send it');
  await page.waitForTimeout(500);
  await press(page, 'Typo');
  await expect(code(page)).toHaveText('GET /prodcuts/42');
  await page.waitForTimeout(3500);
  await expect(caption(page)).toBeHidden();
  expect(await page.evaluate(() => { const c = []; window.__app.getSc().made('http').g.traverse(o => { if (o.says) c.push(o.says()); }); return c; })).not.toContain('200 OK');
});

test('the answer and the screen still belong together after you leave and come back', async ({ page }) => {
  await enter(page, 'http');
  const cards = () => page.evaluate(() => { const c = []; window.__app.getSc().made('http').g.traverse(o => { if (o.says) c.push(o.says()); }); return c; });
  await press(page, 'Typo');
  await press(page, 'Send it');
  await expect(caption(page)).toContainText('404 Not Found', { timeout: 9000 * SLOW });
  await press(page, 'Next room: TS');
  await page.locator('#rail').getByRole('button', { name: 'HTTP' }).click();
  await expect(title(page)).toHaveText('HTTP + JSON');
  expect(await cards()).toEqual(expect.arrayContaining(['404 Not Found', 'Not here']));
  expect(await cards()).not.toContain('Oak shelf');
});

test('clicking an attack in the 3D also shows whether its shield is up', async ({ page }) => {
  await enter(page, 'sec');
  const shield = page.locator('#wctl').getByLabel('Its shield is up');
  await shield.click();
  await expect(shield).not.toBeChecked();
  const at = await page.evaluate(() => {
    let card; window.__app.getSc().made('sec').g.traverse(o => { if (o.says && o.says() === "' OR 1=1 --") card = o; });
    let top = card; while (top.parent) top = top.parent;
    const cam = top.children.find(o => o.isCamera), v = card.getWorldPosition(card.position.clone()).project(cam), r = document.querySelector('#gl').getBoundingClientRect();
    return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
  });
  await page.mouse.click(...at);
  await expect(page.locator('#wctl').getByRole('button', { name: 'SQL' })).toHaveAttribute('aria-pressed', 'true');
  await expect(shield).toBeChecked();
});

test('with reduced motion there is still time to read each caption', async ({ page }) => {
  await enter(page, 'html');
  await page.evaluate(() => { window.said = []; new MutationObserver(() => window.said.push(performance.now())).observe(document.querySelector('#wsay'), { childList: true }); });
  await press(page, 'Read it like a screen reader');
  await expect.poll(() => page.evaluate(() => window.said.length), { timeout: 5000 }).toBeGreaterThan(2);
  const [a, b, c] = await page.evaluate(() => window.said);
  expect(b - a).toBeGreaterThan(1100);
  expect(c - b).toBeGreaterThan(1100);
});

test('another stop chosen in the Notes starts with a clean room', async ({ page }) => {
  await enter(page, 'css');
  await press(page, 'Find it: 3 questions');
  await label(page, 'Padding').click();
  await expect(panel(page)).toContainText('Yes, Padding');
  await page.locator('#toNotes').click();
  await page.locator('#next').click();
  await page.locator('#to3d').click();
  await expect(title(page)).toHaveText('JavaScript');
  await expect(panel(page)).toContainText('0 of 5 parts opened');
  await expect(labels(page)).toHaveCount(5);
});

for (const [name, start, text] of [['a review', '#rv', 'Review · 1 of'], ['a journey', '#play', 'step 1 of 9']]) {
  test(`${name} started in the Notes goes on beside the whole model, not beside a room`, async ({ page }) => {
    await enter(page, 'css');
    await page.locator('#toNotes').click();
    await page.locator(start).click();
    await expect(panel(page)).toContainText(text);
    await page.locator('#to3d').click();
    await expect(page.locator('html')).toHaveAttribute('data-lv', '0');
    await expect(panel(page)).toContainText(text);
    await expect(page.locator('#labs')).toBeVisible();
    await expect(labels(page)).toHaveCount(0);
  });
}

test('commits on their way to GitHub arrive, also when you press something else', async ({ page }) => {
  await enter(page, 'git', { motion: true });
  await press(page, 'Commit');
  await expect(caption(page)).toContainText('A new photo on main', { timeout: 9000 * SLOW });
  await press(page, 'Push');
  await page.waitForTimeout(250);
  await press(page, 'New branch');
  const dots = await balls(page, 'git', 0.17);
  expect(dots).toHaveLength(6);
  for (const [, y, z] of dots) { expect(z).toBeCloseTo(0.02); expect(y).toBeGreaterThan(4.6); }
});

test('a part that was moving when you opened it is in the picture', async ({ page }) => {
  await enter(page, 'http', { motion: true });
  await press(page, 'Send it');
  await page.waitForTimeout(400);
  await page.evaluate(() => [...document.querySelectorAll('#rlabs .lab')].find(l => l.textContent === 'Address').click());
  await expect(title(page)).toHaveText('Address');
  // The camera needs a second. A machine that went on running would take the part away and bring it back later.
  const seen = () => label(page, 'Address').evaluate(l => l.style.visibility !== 'hidden' && !l.classList.contains('out'));
  await expect.poll(seen, { timeout: 2500 }).toBe(true);
  for (let i = 0; i < 10; i++) { await page.waitForTimeout(200); expect(await seen()).toBe(true); }
});

test('the plates of code stay when you click the open part', async ({ page }) => {
  await enter(page, 'js', { motion: true });
  await page.waitForTimeout(1200);
  await label(page, 'Event').click();
  await page.waitForTimeout(100);
  const s = await page.locator('#stage').boundingBox();
  for (const y of [0.35, 0.45, 0.55]) await page.mouse.click(s.x + s.width / 2, s.y + s.height * y);
  await page.waitForTimeout(1500);
  await expect(title(page)).toHaveText('Event');
  await page.mouse.click(s.x + s.width / 2, s.y + s.height - 84 - 29); // the last plate has a row to itself
  await expect(page.locator('.bits button[aria-pressed=true]')).toHaveText('add)');
});

test('the slider belongs to the learner from the first touch', async ({ page }) => {
  await enter(page, 'css', { motion: true });
  const pull = page.locator('#wctl').getByLabel('Pull it apart');
  await page.locator('#rail').getByRole('button', { name: 'HTML' }).click();
  await pull.fill('5');
  await page.waitForTimeout(1500);
  await expect(pull).toHaveValue('5');
  await press(page, 'Next room: CSS');
  await page.locator('#rail').getByRole('button', { name: 'HTML' }).click();
  await page.waitForTimeout(1500);
  await expect(pull).toHaveValue('5');
});

test('the screen in the React room never misses a click', async ({ page }) => {
  await enter(page, 'react', { motion: true });
  await press(page, 'Add one');
  await page.waitForTimeout(150);
  await press(page, 'In App');
  expect(await page.evaluate(() => { const c = []; window.__app.getSc().made('react').g.traverse(o => { if (o.says) c.push(o.says()); }); return c; })).toContain('Cart 1');
});

test('the code in the speed room follows its switches', async ({ page }) => {
  await enter(page, 'perf');
  await page.locator('#wctl').getByLabel('Smaller picture').click();
  await expect(code(page)).toContainText('shelf.avif');
  await page.locator('#wctl').getByLabel('Defer the script').click();
  await expect(code(page)).toContainText('<script defer src="app.js">');
  await press(page, 'Next room: Hero');
  await page.locator('#rail').getByRole('button', { name: 'Speed' }).click();
  await expect(code(page)).toContainText('shelf.avif');
});

test('every version keeps its own place on the shelf', async ({ page }) => {
  test.setTimeout(60_000 * SLOW);
  await enter(page, 'deploy');
  const push = async v => { await press(page, 'Push'); await expect(caption(page)).toContainText(`v${v} is live`, { timeout: 12_000 }); };
  const back = async v => { await press(page, 'Roll back'); await expect(caption(page)).toContainText(`v${v} is back`, { timeout: 9000 * SLOW }); };
  const shelf = () => page.evaluate(() => {
    const c = [];
    window.__app.getSc().made('deploy').g.traverseVisible(o => { if (o.says && /^v\d$/.test(o.says()) && o.geometry.parameters.width < 0.7) c.push([o.says(), Math.round(o.position.x * 100)]); });
    return c;
  });
  await push(2);
  await push(3);
  await back(2);
  await back(1);
  await press(page, 'Roll back');
  await expect(caption(page)).toContainText('no older box');
  await push(4);
  const boxes = await shelf();
  expect(boxes.map(b => b[0])).toEqual(['v1', 'v2', 'v3']);
  expect(new Set(boxes.map(b => b[1])).size).toBe(3);
});

test('in a very small window every answer can still be reached with the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await enter(page, 'sql');
  await press(page, 'Find it: 3 questions');
  for (const [k, name] of ['Filter', 'Key', 'Row'].entries()) {
    for (let i = 0; i < 40 && await page.evaluate(() => document.activeElement.textContent) !== name; i++) await page.keyboard.press('Shift+Tab');
    const it = label(page, name);
    await expect(it).toBeFocused();
    await expect(it).not.toHaveClass(/out/);
    const [a, s] = await Promise.all([it.boundingBox(), page.locator('#stage').boundingBox()]);
    expect(a.x >= s.x && a.y >= s.y && a.x + a.width <= s.x + s.width && a.y + a.height <= s.y + s.height, name + ' is inside').toBe(true);
    await page.keyboard.press('Enter');
    await expect(panel(page)).toContainText('Yes, ' + name);
    await page.keyboard.press('Enter');
    if (k < 2) await expect(panel(page)).toContainText(`Find it · ${k + 2} of 3`);
  }
});

test('at 400% zoom the buttons do not cover the words', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await enter(page, 'css');
  const [p, b] = await Promise.all(['#panel', '#panel .wbt'].map(s => page.locator(s).boundingBox()));
  expect(Math.max(0, Math.min(p.y + p.height, b.y + b.height) - Math.max(p.y, b.y)) / p.height).toBeLessThan(0.5);
});

test('running a machine again and again does not fill the memory', async ({ page }) => {
  await enter(page, 'js');
  await page.evaluate(() => {
    const T = window.THREE, make = T.CanvasTexture;
    window.alive = 0;
    T.CanvasTexture = class extends make {
      constructor(...a) { super(...a); window.alive++; this.addEventListener('dispose', () => { window.alive--; }); }
    };
  });
  for (let i = 0; i < 8; i++) { await press(page, 'Click the button'); await page.waitForTimeout(350); }
  expect(await page.evaluate(() => window.alive)).toBeLessThanOrEqual(1);
  for (const name of ['Event', 'Timer', 'Queue', 'Timer']) await page.evaluate(n => [...document.querySelectorAll('#rlabs .lab')].find(l => l.textContent === n).click(), name);
  expect(await page.evaluate(() => window.alive)).toBeLessThanOrEqual(6);
});

test('a save in another tab does not move the keyboard focus', async ({ page, context }) => {
  await enter(page, 'css');
  await page.locator('#wctl').getByRole('button', { name: 'Right' }).click();
  await expect(page.locator('#wctl').getByRole('button', { name: 'Right' })).toBeFocused();
  const other = await context.newPage();
  await other.route('**/*', r => r.fulfill({ contentType: 'text/html', body: '<p>other</p>' }));
  await other.goto(page.url());
  await other.evaluate(k => localStorage.setItem(k, JSON.stringify({ dive: { css: { seen: [0, 1], ok: [] } } })), KEY);
  await expect(panel(page)).toContainText('2 of 5 parts opened');
  await expect(page.locator('#wctl').getByRole('button', { name: 'Right' })).toBeFocused();
});

test('when the 3D download never ends, the Notes open, and the 3D still starts if it arrives', async ({ page }) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let let3d;
  const held = new Promise(r => { let3d = r; });
  await open(page, { model: held, world: true, hash: 'css' });
  await expect(panel(page).getByRole('button', { name: /^Find it/ })).toHaveCount(0); // nothing to click yet
  await page.clock.runFor(11_000);
  await expect(page.locator('#lTitle')).toHaveText('CSS, zero to hero');
  await expect(page.locator('#nogl')).toContainText('taking long');
  let3d();
  await page.clock.resume();
  await expect(page.locator('#labs .lab')).toHaveCount(15, { timeout: 15_000 });
  await page.locator('#to3d').click();
  await expect(labels(page)).toHaveCount(5);
  expect((await progress(page) || {}).notes).toBeUndefined();
});

test('a screen reader hears whether the answer was right, and what a piece of code means', async ({ page }) => {
  await enter(page, 'css');
  await label(page, 'Gap').click();
  await expect(page.locator('#say')).toHaveText('The empty shelf between two boxes.'); // the heading, which has the focus, says the name
  await page.locator('.bits button').first().click();
  await expect(page.locator('#say')).toHaveText('space between items');
  await crumb(page, 'CSS');
  await press(page, 'Find it: 3 questions');
  await label(page, 'Border').click();
  await expect(page.locator('#say')).toContainText('That is Border.');
  await expect(panel(page).getByRole('status')).toHaveCount(0); // said once, not twice
});
