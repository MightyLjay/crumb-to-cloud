// Plays the games to the end with real clicks and checks that each one gives its bread.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const play = require('./play');
let app, p, won, says;
before(async () => { ({ app, p, won, says } = await play()); });
after(() => app?.stop());

test('web: put the trip in order', async () => {
  for (const s of ['You press Enter', 'The browser asks DNS', 'DNS answers', 'The browser asks the server', 'The server sends back', 'The browser finds CSS', 'The finished page']) await p.click(`#g-web .tile:has-text("${s}")`);
  await won('web');
});

test('html: unscramble three pages', async () => {
  for (const lines of [['<main>', '<h1>Fresh bread</h1>', '<p>Baked at 6 am.</p>', '</main>'], ['<h2>Today</h2>', '<ul>', '<li>Rye</li>', '<li>Bagel</li>', '</ul>'], ['<form>', '<label for="mail">Email</label>', '<input id="mail" type="email">', '<button>Sign up</button>', '</form>']]) {
    for (const l of lines) await p.locator('#g-html .tile').getByText(l, { exact: true }).click();
    await p.waitForSelector('#pz-next'); if (lines[0] !== '<form>') await p.click('#pz-next');
  }
  await won('html');
});

test('css: serve six trays', async () => {
  const R = [{ 'justify-content': 'flex-end' }, { 'justify-content': 'center', 'align-items': 'center' }, { 'justify-content': 'space-between', 'align-items': 'flex-end' }, { 'flex-direction': 'column', 'align-items': 'center' }, { 'flex-direction': 'row-reverse', 'justify-content': 'space-around', 'align-items': 'center' }, { 'flex-direction': 'column-reverse', 'justify-content': 'space-between', 'align-items': 'flex-end' }];
  for (const [i, r] of R.entries()) { for (const [k, v] of Object.entries(r)) await p.selectOption('#fl-' + k, v); await p.waitForSelector('#fl-next:visible'); if (i < 5) await p.click('#fl-next'); }
  await won('css');
});

test('ts: catch five bugs', async () => {
  for (const [i, line] of [2, 4, 5, 4, 4].entries()) { await p.click(`#g-ts .bugs button[data-i="${line}"]`); await p.waitForSelector('#bg-next'); if (i < 4) await p.click('#bg-next'); }
  await won('ts');
});

test('server: answer ten requests', async () => {
  const right = t => /crashed/.test(t) ? 500 : /breads\/99|cakes/.test(t) ? 404 : /^GET/.test(t) ? 200 : /not signed in/.test(t) ? 401 : /^DELETE/.test(t) ? (/staff/.test(t) ? 200 : 403) : /lots|\{ "qty"/.test(t) ? 400 : 201;
  await p.check('#sv-slow'); await p.click('#sv-go');
  for (let i = 0; i < 10; i++) await p.click(`#sv-codes [data-c="${right((await p.textContent('#sv-in .req')).trim())}"]`);
  assert.match(await p.textContent('#sv-in'), /10 of 10/);
  await won('server');
});

test('ship: seven Git steps', async () => {
  for (const c of ['git add .', 'git commit -m "Add bread list"', 'git switch -c add-basket', 'git add .', 'git commit -m "Add basket"', 'git switch main', 'git merge add-basket', 'git push']) { await p.fill('#gt-in', c); await p.press('#gt-in', 'Enter'); }
  assert.match(await p.textContent('#gt-log'), /crumb\.example is live/);
  await won('ship');
});
