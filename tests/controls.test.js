// Quizzes, sliders, the globe and the level menu.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start } = require('./helpers');
let app;
before(async () => { app = await start(); });
after(() => app?.stop());
const set = (p, id, v) => p.$eval('#' + id, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
const text = (p, sel) => p.$eval(sel, e => e.textContent.replace(/\s+/g, ' ').trim());

test('every quiz question has one right answer, and wrong ones do not finish the level', async () => {
  const p = await app.open();
  const seen = await p.evaluate(() => [...document.querySelectorAll('.quiz')].map(quiz => {
    const id = quiz.dataset.q, qs = [...quiz.querySelectorAll('.qs>div')], rights = qs.map(d => [...d.querySelectorAll('button')].filter(b => { b.click(); return b.classList.contains('yes'); }));
    // The clicks above can leave the level done, so undo it and answer again: all wrong, one right, all right.
    if (Course.done.includes(id)) quiz.querySelector('.mk').click();
    const wrong = qs.map((d, i) => [...d.querySelectorAll('button')].find(b => b !== rights[i][0])); wrong.forEach(b => b.click()); const afterWrong = Course.done.includes(id), says = qs[0].querySelector('.fb').textContent;
    rights[0][0].click(); const afterOne = Course.done.includes(id); rights.slice(1).forEach(r => r[0].click());
    return { id, counts: rights.map(r => r.length), afterWrong, says, afterOne, end: Course.done.includes(id), marked: quiz.querySelectorAll('.yes,.no').length };
  }));
  assert.equal(seen.length, 8);
  for (const s of seen) assert.deepEqual(s, { id: s.id, counts: [1, 1], afterWrong: false, says: 'Not that one. Have another go.', afterOne: false, end: true, marked: 2 });
  await p.context().close();
});

test('the sliders show the right sums', async () => {
  const p = await app.open();
  await set(p, 'fm', 12.5); assert.equal(await text(p, '#fm-out'), '13.50');
  await set(p, 'if-n', 0); assert.equal(await text(p, '#if-q'), '0 > 0 ?'); assert.equal(await p.getAttribute('#if-svg', 'data-on'), 'false');
  await set(p, 'pp-k', 3); await set(p, 'pp-m', 5); assert.deepEqual([await p.$$eval('#pp-1 i:not(.x)', a => a.map(e => e.textContent).join()), await text(p, '#pp-2'), await text(p, '#pp-3')], ['2', '10', '10']);
  await set(p, 'pp-k', 10); assert.equal(await text(p, '#pp-3'), String((4 + 9 + 2 + 7) * 5));
  // every slider can go to both ends without an error
  for (const id of await p.$$eval('input[type=range]', a => a.map(e => e.id))) for (const v of [-1e6, 1e6]) await set(p, id, v);
  assert.deepEqual(p.problems, []); await p.context().close();
});

test('the globe adds up distance, and a nearby copy makes the trip shorter', async () => {
  const p = await app.open(), ms = async () => +(await text(p, '#gl-say')).match(/at least (\d+) ms/)?.[1];
  const pick = (id, name) => p.selectOption('#' + id, { label: name });
  await pick('gl-you', 'Singapore'); await pick('gl-srv', 'New York'); const far = await ms();
  assert.ok(far > 145 && far < 160, `Singapore to New York and back is about 153 ms, the page says ${far}`);
  await p.check('#gl-cdn'); assert.match(await text(p, '#gl-say'), /answers instead of New York/); const near = await ms(); assert.ok(!(near >= far));
  await p.uncheck('#gl-cdn'); await pick('gl-srv', 'Singapore'); assert.match(await text(p, '#gl-say'), /your own city/);
  await p.context().close();
});

test('the menu marks the level on screen, and nothing at the very top', async () => {
  const p = await app.open(), now = want => p.waitForFunction(want => [...document.querySelectorAll('#toc [aria-current]')].map(a => a.hash).join() === want, want);
  await p.evaluate(() => document.querySelector('#css').scrollIntoView()); await now('#css');
  await p.evaluate(() => scrollTo(0, 0)); await now('');
  await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => document.querySelector('#ship').scrollIntoView()); await now('#ship'); await p.evaluate(() => scrollTo(0, 0)); await now('');
  await p.waitForFunction(() => document.querySelector('#toc').scrollLeft === 0);                                       // on a phone the first level is in view again
  await p.context().close();
});

test('feedback from the server game names the request it is about', async () => {
  const p = await app.open(); await p.click('#sv-go');
  for (let i = 0; i < 10; i++) { const asked = await text(p, '#sv-in .wh'); await p.click('#sv-codes [data-c="404"]'); const say = await text(p, '#sv-say'); assert.ok(say.startsWith(`Last request: ${asked}`), `${asked} / ${say}`); }
  await p.context().close();
});

test('the clock of the server game waits while the page is out of sight', async () => {
  const q = await app.open({ calm: false }); await q.waitForFunction(() => Course.bot); await q.click('#sv-go');
  const see = hidden => q.evaluate(h => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
  const used = () => q.evaluate(() => document.querySelector('#sv-fuse').getAnimations()[0].currentTime);
  await see(true); await q.evaluate(() => document.querySelector('#sv-fuse').getAnimations()[0].ready.then(() => 1)); const left = await used(); await q.waitForTimeout(700); assert.equal(await used(), left, 'it stands still while hidden');
  await see(false); await q.waitForFunction(t => document.querySelector('#sv-fuse').getAnimations()[0].currentTime > t + 200, left);
  await q.check('#sv-slow'); await see(true); await see(false); assert.equal(await q.evaluate(() => document.querySelector('#sv-fuse').getAnimations().length), 0, 'playing without the clock stays that way');
  assert.deepEqual(q.problems, []); await q.context().close();
});

test('the SQL demo says in words what the rows do, and it is what the database answers', async () => {
  const q = await app.open(); await q.waitForFunction(() => Course.bot); await q.locator('#sql-try').scrollIntoViewIfNeeded(); await q.waitForSelector('#sql-out table'); const seen = new Set();
  for (let i = 0; i < 4; i++) {
    await q.evaluate(() => { document.querySelector('#sql-out').textContent = ''; }); await q.click('#sq-' + i); await q.waitForSelector('#sql-out table'); const say = await q.textContent('#sq-say'); seen.add(say);
    const names = await q.evaluate(() => { const t = document.querySelector('#sql-out table'), n = [...t.tHead.rows[0].cells].findIndex(c => c.textContent === 'name'); return [...t.tBodies[0].rows].map(r => r.cells[n].textContent); });
    let from = 0; for (const n of names) { const at = say.indexOf(n, from); assert.ok(at >= 0, `"${say}" should name ${n}, in the order ${names}`); from = at + 1; }
  }
  assert.equal(seen.size, 4); await q.context().close();
});

test('sentences with a number in them are correct for one and for many', async () => {
  const q = await app.open(); await q.waitForFunction(() => Course.bot); const deep = {};
  for (const b of await q.locator('#dom-tree button').all()) { await b.click(); const n = await b.evaluate(x => +x.style.getPropertyValue('--d')), say = await q.textContent('#dom-path'); deep[n] = say; assert.match(say, new RegExp(n === 1 ? ', 1 level deep$' : `, ${n} levels deep$`)); }
  assert.deepEqual(Object.keys(deep), ['0', '1', '2', '3', '4']);
  await q.evaluate(() => { Course.code.bot3 = ''; }); for (let i = 0; i < 3; i++) { await q.click('#bt-ans'); await q.click('#bt-run'); await q.waitForSelector('#bt-next:visible', { timeout: 30000 }); await q.click('#bt-next'); }
  for (const [picks, end] of [[2, '1 of 3 breads is still there.'], [1, '2 of 3 breads are still there.']]) { await q.fill('#bt-code', `let n = 0;\nfor (let i = 0; i < 6; i++) {\n  forward();\n  if (breadHere() && n < ${picks}) { pick(); n++; }\n}`); await q.click('#bt-run'); await q.waitForFunction(() => /ended/.test(document.querySelector('#bt-say').textContent), null, { timeout: 30000 }); assert.equal(await q.textContent('#bt-say'), 'The program ended, but ' + end); }
  await q.context().close();
});

// A host may show the page inside a frame from another site. There the browser measures against the whole window and ignores margins, unless the observer says otherwise.
test('inside another site\'s frame the menu still marks the section being read', async () => {
  const p = await app.open(), url = p.url();
  const host = require('node:http').createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(`<body style="margin:0"><iframe src="${url}" sandbox="allow-scripts allow-same-origin" style="border:0;display:block;width:100%;height:100vh"></iframe>`); });
  await new Promise(ok => host.listen(0, ok));
  await p.goto(`http://localhost:${host.address().port}`); const f = await (await p.waitForSelector('iframe')).contentFrame(); await f.waitForFunction(() => typeof Course !== 'undefined' && Course.bot);
  for (const [id, next] of [['css', 'js'], ['playground', 'roadmap']]) {                                                 // the next section just shows at the bottom
    await f.evaluate(next => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, scrollY + document.getElementById(next).getBoundingClientRect().top - innerHeight + 30); }, next);
    await p.waitForTimeout(700);
    assert.deepEqual(await f.evaluate(() => [...document.querySelectorAll('#toc [aria-current]')].map(a => a.hash)), ['#' + id]);
  }
  host.close(); await p.context().close();
});
