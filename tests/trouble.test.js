// What the page does when something is missing, broken or rushed.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start } = require('./helpers');
let app;
before(async () => { app = await start(); });
after(() => app?.stop());
const has = (p, sel, re) => p.waitForFunction(([s, r]) => new RegExp(r).test(document.querySelector(s).textContent), [sel, re.source]);

test('without fonts, 3D and database the lessons still work and say what is wrong', async () => {
  const p = await app.open({ offline: true }); await p.waitForSelector('.no3d');
  assert.equal(await p.locator('.no3d').count(), 10); assert.match(await p.locator('.no3d').first().innerText(), /could not be downloaded/);
  assert.equal(await p.isVisible('#hero-pull'), false); assert.equal(await p.isVisible('#dom-lift'), false);
  await p.locator('#sql-try').scrollIntoViewIfNeeded(); await has(p, '#sql-out', /could not be downloaded/);
  await p.click('#dt-run'); await has(p, '#dt-say', /Your query is fine/);
  await p.click('#bt-ans'); await p.click('#bt-run'); await has(p, '#bt-say', /^Got it/);
  await p.click('#dom-tree button >> nth=2'); await has(p, '#dom-path', /the top strip/);
  assert.deepEqual(p.problems.filter(x => !/ERR_FAILED/.test(x)), []);
  await p.context().close();
});

for (const [name, saved] of Object.entries({ 'odd types': { done: 'web', won: { a: 1 }, code: null }, 'unknown names': { done: ['web', 'nope', 7], won: ['nope'], code: { 't-js': 5, bot0: {} } }, 'a list': [], 'a number': 7 })) test(`damaged saved data does not break the page: ${name}`, async () => {
  const p = await app.open({ saved });
  assert.equal(await p.textContent('#nav-breads'), 'Breads 0/8'); await p.click('#mk-css'); assert.ok((await p.saved()).done.includes('css')); assert.deepEqual(p.problems, []);
  await p.context().close();
});

test('with animations on, impatient clicking still gives the right result', async () => {
  const p = await app.open({ calm: false }); await p.waitForFunction(() => Course.bot);
  await p.click('#bt-ans'); await p.click('#bt-run'); await p.click('#bt-run'); await p.click('#bt-reset'); await p.click('#bt-ans'); await p.waitForSelector('#bt-next:visible'); assert.equal(await p.textContent('#bt-say'), 'Got it.');
  for (const v of ['center', 'space-between', 'flex-end']) await p.selectOption('#fl-justify-content', v); await p.waitForSelector('#fl-next:visible');
  await p.click('#sv-go'); await p.evaluate(() => document.querySelector('#sv-fuse').getAnimations()[0].finish()); await has(p, '#sv-say', /Too slow\. The answer was \d+\./);
  for (let i = 0; i < 9; i++) await p.click('#sv-codes [data-c="200"]'); assert.match(await p.textContent('#sv-in'), /\d of 10/); assert.equal(await p.isVisible('#sv-go'), true);
  assert.deepEqual(p.problems, []);
  await p.context().close();
});

test('the language tabs follow the keyboard', async () => {
  const p = await app.open(), now = () => p.evaluate(() => document.activeElement.textContent + ', ' + document.querySelector('[role=tabpanel]:not([hidden])').dataset.n);
  await p.focus('#tab-0'); for (const [k, want] of [['ArrowLeft', 'Go'], ['ArrowRight', 'JavaScript'], ['End', 'Go'], ['Home', 'JavaScript']]) { await p.keyboard.press(k); assert.equal(await now(), `${want}, ${want}`); }
  await p.context().close();
});

test('when the graphics card drops the 3D, the models stay on screen and come back', async () => {
  const p = await app.open(); await p.context().addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...a) { const c = get.call(this, kind, ...a); if (/^webgl/.test(kind) && c) window._gl = c; return c; }; });
  await p.reload(); await p.waitForFunction(() => Course.bot);
  const ink = id => p.waitForFunction(id => { const c = document.getElementById(id); return c.width && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(Boolean); }, id).catch(() => assert.fail(`${id} is blank`));
  await ink('m-hero'); await p.evaluate(() => { window._lose = _gl.getExtension('WEBGL_lose_context'); _lose.loseContext(); }); await p.waitForFunction(() => _gl.isContextLost());
  await p.fill('#hero-pull', '40'); await p.waitForTimeout(200); await ink('m-hero');               // still showing the last picture
  await p.locator('#m-globe').scrollIntoViewIfNeeded(); await p.waitForTimeout(200); await p.evaluate(() => _lose.restoreContext());
  await ink('m-globe');                                                                             // drawn without another touch
  await p.context().close();
});

test('a slow font server does not keep the page blank', async () => {
  const p = await app.open(); let give; const wait = new Promise(ok => { give = ok; });
  await p.context().route(/fonts\.googleapis/, async r => { await wait; await r.fallback().catch(() => {}); });
  await p.goto(app.url, { waitUntil: 'commit' }); await p.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length && document.querySelector('#g-web .tile'), null, { timeout: 9000 });
  await p.click('#mk-web'); assert.match(await p.textContent('#mk-web'), /is done/);                 // and it can be used
  give(); await p.waitForFunction(() => document.querySelector('#fonts').media === 'all' && [...document.fonts].some(f => /Gabarito/.test(f.family) && f.status === 'loaded'));
  assert.deepEqual(p.problems, []); await p.context().close();
});

test('an older iPhone gets readable colours', async () => {
  // Safari learned light-dark() in 17.5 and checkVisibility() in 17.4. Take both away, on a phone that prefers dark.
  const p = await app.open({ size: 'phone', dark: true }), css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'style.css'), 'utf8');
  await p.context().route(/style\.css/, r => r.fulfill({ contentType: 'text/css', body: css.replaceAll('light-dark(', 'unknown-function(') }));
  await p.addInitScript(() => { delete Element.prototype.checkVisibility; }); await p.reload(); await p.waitForFunction(() => Course.bot);
  await p.addScriptTag({ content: require('axe-core').source });
  const bad = await p.evaluate(async () => (await axe.run(document, { runOnly: ['color-contrast'] })).violations.flatMap(v => v.nodes.map(n => n.target + ' ' + n.any[0]?.message)));
  assert.deepEqual(bad.slice(0, 5), []);
  const look = await p.evaluate(() => { const c = s => getComputedStyle(document.querySelector(s)); return { menu: c('.toc').backgroundColor, level5: c('#server .field').backgroundColor, quiz: c('.qs button').borderTopColor, page: c('body').backgroundColor }; });
  assert.deepEqual(look, { menu: 'rgb(255, 255, 255)', level5: 'rgb(35, 38, 43)', quiz: 'rgb(23, 20, 28)', page: 'rgb(255, 255, 255)' });
  await p.click('#g-html .tile'); assert.equal(await p.evaluate(() => document.activeElement.matches('#g-html .tile')), true); assert.deepEqual(p.problems, []); await p.context().close();
});
