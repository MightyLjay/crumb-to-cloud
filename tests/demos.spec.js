// The small simulators in the Notes: every choice gives the answer a real server, database or tool would give.
const { test, expect } = require('@playwright/test');
const { open } = require('./app');

const text = (page, q) => page.locator(q).innerText();

test('HTTP: every method on every path gets the right status, with and without signing in', async ({ page }) => {
  const { errors } = await open(page, { hash: 'http' });
  const col = '/api/products', one = '/api/products/42', none = '/api/nothing';
  const right = {
    [`GET ${col}`]: 200, [`POST ${col}`]: 201, [`PATCH ${col}`]: 405, [`DELETE ${col}`]: 405,
    [`GET ${one}`]: 200, [`POST ${one}`]: 405, [`PATCH ${one}`]: 200, [`DELETE ${one}`]: 204,
    [`GET ${none}`]: 404, [`POST ${none}`]: 404, [`PATCH ${none}`]: 404, [`DELETE ${none}`]: 404,
  };
  for (const signedIn of [true, false]) {
    await page.locator('#hA').setChecked(signedIn);
    for (const [ask, code] of Object.entries(right)) {
      const [method, path] = ask.split(' '), want = !signedIn && method !== 'GET' && code !== 404 ? 401 : code;
      await page.locator('#hM').selectOption(method);
      await page.locator('#hP').selectOption(path);
      const [req, res] = [await text(page, '#hReq'), await text(page, '#hRes')];
      expect(res, ask).toContain(`HTTP/1.1 ${want} `);
      expect(await text(page, '#hNote'), ask).toContain(String(want));
      expect(req, ask).toContain(`${ask} HTTP/1.1`);
      expect(req.includes('Cookie: '), `${ask}: cookie`).toBe(signedIn);
      expect(req.includes('Content-Type: application/json'), `${ask}: a body is announced`).toBe(method === 'POST' || method === 'PATCH');
      expect(res.includes('Content-Type: application/json'), `${ask}: 204 has no body`).toBe(want !== 204);
    }
  }
  expect(errors).toEqual([]);
});

test('TypeScript: only values that fit the type pass the checker', async ({ page }) => {
  await open(page, { hash: 'ts' });
  await expect(page.locator('#tsOut')).toContainText("Type 'number' is not assignable to type 'string'");
  await page.locator('#tsN').selectOption('0');
  await expect(page.locator('#tsOut')).toContainText('No errors.');
  await expect(page.locator('#tsOut')).toContainText('const user = { name: "Ada", age: 36, role: "admin" };');
  await page.locator('#tsR').selectOption('1');
  await expect(page.locator('#tsOut')).toContainText('No errors.');
  await page.locator('#tsN').selectOption('2');
  await page.locator('#tsA').selectOption('1');
  await page.locator('#tsR').selectOption('2');
  await expect(page.locator('#tsOut')).toContainText('3 errors');
  await expect(page.locator('#tsOut')).toContainText(`Line 10: Type '"owner"' is not assignable`);
});

test('SQL: every filter, order and limit shows the right rows, and the query says the same', async ({ page }) => {
  await open(page, { hash: 'sql' });
  const names = () => page.locator('#sqT tbody tr').evaluateAll(all => all.map(r => r.children[0].textContent));
  for (const c of ['category', 'price']) await page.locator(`#sq-${c}`).uncheck();
  const all = ['Desk lamp', 'Oak shelf', 'Floor lamp', 'Wall shelf', 'Brass hook', 'Reading lamp', 'Pine shelf', 'Coat hook'];
  const lamps = ['Desk lamp', 'Floor lamp', 'Reading lamp'], shelves = ['Oak shelf', 'Wall shelf', 'Pine shelf'];
  const cases = [
    ['none', 'none', 0, all],
    ["category = 'lamp'", 'none', 0, lamps],
    ["name LIKE '%shelf%'", 'none', 0, shelves],
    ['price < 50', 'price ASC', 0, ['Brass hook', 'Coat hook', 'Desk lamp', 'Pine shelf', 'Wall shelf']],
    ['stock > 0', 'price DESC', 3, ['Floor lamp', 'Wall shelf', 'Pine shelf']],
    ['none', 'name ASC', 3, ['Brass hook', 'Coat hook', 'Desk lamp']],
  ];
  for (const [where, order, limit, rows] of cases) {
    await page.locator('#sqW').selectOption({ label: where });
    await page.locator('#sqO').selectOption({ label: order });
    await page.locator('#sqL').selectOption(String(limit));
    expect(await names(), `${where}, ${order}, ${limit}`).toEqual(rows);
    const query = await page.locator('#sqQ').textContent();
    expect(query.startsWith('SELECT name\nFROM products')).toBe(true);
    expect(query.includes('WHERE')).toBe(where !== 'none');
    if (where !== 'none') expect(query).toContain(`WHERE ${where}`);
    expect(query.includes('ORDER BY')).toBe(order !== 'none');
    if (order !== 'none') expect(query).toContain(`ORDER BY ${order}`);
    expect(query.includes('LIMIT 3')).toBe(limit === 3);
    await expect(page.locator('#sqN')).toHaveText(`${rows.length} rows returned, out of 8 in the table`);
  }
  await page.locator('#sq-name').uncheck();
  await expect(page.locator('#sqQ')).toContainText('SELECT *');
  await expect(page.locator('#sqT th')).toHaveCount(5);
});

test('Git: every button explains itself when it is pressed too early, and both kinds of merge work', async ({ page }) => {
  await open(page, { hash: 'git' });
  const press = name => page.locator(`#gitDm [data-g=${name}]`).click(), note = words => expect(page.locator('#gNote')).toContainText(words);
  await press('switch');
  await note('There is only main so far');
  await press('merge');
  await note('Nothing to merge yet');
  await press('branch');
  await press('branch');
  await note('already exists');
  await press('merge');
  await note('Switch to main first');
  await press('commit');
  await press('switch');
  await press('merge');
  await note('Fast-forward');
  await press('merge');
  await note('Already up to date');
  await press('commit');
  await press('switch');
  await press('commit');
  await press('switch');
  await press('merge');
  await note('two parents');
  await press('reset');
  await note('A fresh repository with one commit');
  await expect(page.locator('#gSvg circle')).toHaveCount(1);
});

test('Deploy: a failing test stops the line, and the next push goes live', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, { hash: 'deploy' });
  const states = () => page.locator('#pipe li').evaluateAll(all => all.map(l => l.className));
  await page.locator('#dFail').check();
  await page.locator('#dRun').click();
  await expect(page.locator('#dNote')).toContainText('Stopped at Test. Nothing was deployed');
  expect(await states()).toEqual(['ok', 'ok', 'bad', 'skip', 'skip', 'skip']);
  await page.locator('#dFail').uncheck();
  await page.locator('#dRun').click();
  await expect(page.locator('#dNote')).toContainText('Live.');
  expect(await states()).toEqual(Array(6).fill('ok'));
});

test('Sign-in: a cookie opens what the role allows, and signing out ends it', async ({ page }) => {
  await open(page, { hash: 'auth' });
  const send = async (what, code) => {
    await page.locator('#aR').selectOption(what);
    await page.locator('#aGo').click();
    await expect(page.locator('#aRes')).toContainText(`HTTP/1.1 ${code} `);
    return `${await text(page, '#aReq')}\n${await text(page, '#aRes')}`;
  };
  await expect(page.locator('#aJar')).toContainText('You are signed out');
  expect(await send('acct', 401)).not.toContain('Cookie:');
  await send('in-bad', 401);
  await expect(page.locator('#aJar')).toContainText('You are signed out');
  const back = await send('in-ada', 200);
  expect(back).toContain('HttpOnly; Secure; SameSite=Lax');
  const id = back.match(/session=([0-9a-f]+)…/)[1];
  expect(id.length).toBeGreaterThan(4);
  await expect(page.locator('#aJar')).toContainText('for Ada, member');
  const account = await send('acct', 200);
  expect(account).toContain(`Cookie: session=${id}…`);
  expect(account).not.toContain('lamp42'); // the password does not travel again
  await send('admin', 403);
  await send('in-sam', 200);
  await send('admin', 200);
  await send('out', 204);
  await expect(page.locator('#aJar')).toContainText('You are signed out');
  await send('admin', 401);
  await send('out', 204);
});

test('Security: the same input attacks the unsafe code and does nothing to the safe code', async ({ page }) => {
  const { errors } = await open(page, { hash: 'sec' });
  await page.evaluate(() => { window.steal = () => { window.stolen = true; }; });
  const safe = on => page.locator(`#seDm input[value="${on ? 1 : 0}"]`).check();
  const note = page.locator('#sNote'), shown = page.locator('#sPrev'), sql = page.locator('#sSql');
  await expect(note).toContainText('Looks fine.');
  await page.locator('#sC').selectOption('2');
  await expect(shown).toContainText('steal() ran');
  await page.locator('#sE').selectOption('1');
  await expect(note).toContainText('Attacked.');
  await expect(sql).toContainText("WHERE email = '' OR 1=1 --'");
  await page.locator('#sE').selectOption('2');
  await expect(note).toContainText('the users table is deleted');
  await page.locator('#sC').selectOption('1');
  await expect(shown.locator('.cmt b')).toHaveText('Great');
  await safe(true);
  for (const k of ['0', '1', '2']) {
    await page.locator('#sE').selectOption(k);
    await expect(note).toContainText('Safe.');
    await expect(sql).toContainText('email = $1');
    await page.locator('#sC').selectOption(k);
    await expect(shown.locator('.cmt')).toHaveText(['Nice lamp!', '<b>Great</b> lamp', '<img src=x onerror="steal()">'][k]);
    await expect(shown.locator('.cmt *')).toHaveCount(0); // text, not HTML
  }
  expect(await page.evaluate(() => window.stolen)).toBe(undefined); // the attack is only told, never run
  expect(errors).toEqual([]);
});

test('Play turns the steps of a picture by itself, a second press pauses it, and leaving the stop ends it', async ({ page }) => {
  const { errors } = await open(page, { hash: 'css', hooks: true });
  const viz = page.locator('#vizs .viz').first(), play = viz.locator('[data-a=play]');
  const words = () => viz.innerText();
  await play.click();
  await expect(play).toHaveText('Pause');
  const first = await words();
  await expect.poll(words, { timeout: 15000 }).not.toBe(first); // it goes on by itself
  await play.click();
  await expect(play).toHaveText('Play');
  const still = await words();
  await page.waitForTimeout(3000);
  expect(await words()).toBe(still);
  await play.click();
  await page.evaluate(() => { location.hash = 'js'; });
  await expect(page.locator('#panel')).toContainText('Stop 3 of 15');
  await page.waitForTimeout(3000);
  expect(errors).toEqual([]);
});

test('Copy puts the whole example on the clipboard, and selects it when the browser says no', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, { hash: 'node' });
  const code = await page.locator('#exCode').textContent(), copy = page.locator('#copy');
  await copy.click();
  await expect(copy).toHaveText('Copied');
  expect((await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r\n', '\n')).toBe(code);
  await expect(copy).toHaveText('Copy');
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); });
  await copy.click();
  await expect(copy).toHaveText('Selected: press Ctrl+C');
  expect((await page.evaluate(() => getSelection().toString())).trim()).toBe(code.trim());
});

test('a swipe to the side turns the page of the real-life scene, a swipe down does not', async ({ page }) => {
  await open(page, { hash: 'html' });
  const life = page.locator('#life'), step = () => page.locator('#lCap').innerText();
  await life.scrollIntoViewIfNeeded();
  const box = await life.boundingBox(), y = box.y + box.height / 2;
  const swipe = async (dx, dy) => {
    await life.dispatchEvent('pointerdown', { clientX: 400, clientY: y, pointerId: 1, isPrimary: true });
    await life.dispatchEvent('pointerup', { clientX: 400 + dx, clientY: y + dy, pointerId: 1, isPrimary: true });
  };
  const first = await step();
  await swipe(-30, 0);
  await swipe(-60, 200);
  expect(await step()).toBe(first);
  await swipe(-90, 10);
  await expect.poll(step).not.toBe(first);
  await swipe(90, 10);
  await expect.poll(step).toBe(first);
});

test('no two things on the page share an id, whatever stop is open', async ({ page }) => {
  await open(page, { hooks: true });
  for (const id of await page.evaluate(() => window.__app.STOPS.map(s => s.id))) {
    await page.evaluate(id => { location.hash = id; }, id);
    await expect.poll(() => page.evaluate(() => window.__app.STOPS[window.__app.getCur()].id)).toBe(id);
    const ids = await page.evaluate(() => [...document.querySelectorAll('[id]')].map(e => e.id));
    expect(ids.filter((x, i) => ids.indexOf(x) !== i), id).toEqual([]);
  }
});
