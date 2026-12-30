const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start } = require('./helpers');
let app, p;
before(async () => { app = await start(); p = await app.open(); await p.locator('#sql-try').scrollIntoViewIfNeeded(); await p.waitForSelector('#sql-out table'); });
after(() => app?.stop());
// Runs a query in the SQL editor and gives back what the learner reads.
const run = async q => { await p.fill('#t-sql', q); await p.evaluate(() => document.querySelector('#sql-out').textContent = ''); await p.click('#sql-try .foot button:first-child'); await p.waitForFunction(() => document.querySelector('#sql-out').textContent); return (await p.innerText('#sql-out')).replace(/\s+/g, ' ').trim(); };
const foot = () => p.textContent('#sql-try .foot p');

test('a SELECT that matches nothing says so', async () => { assert.match(await run('SELECT * FROM breads WHERE price > 100;'), /^id name price stock No rows match/); });
test('changes are counted, one at a time', async () => {
  assert.match(await run("UPDATE breads SET stock = 9 WHERE name = 'Bagel';"), /^Done\. 1 row changed/);
  assert.match(await run('-- all of them\nUPDATE breads SET price = price + 1;'), /^Done\. 4 rows changed/);
  assert.match(await run("DELETE FROM breads WHERE name = 'Cake';"), /^Done\. 0 rows changed/);
  assert.match(await run('CREATE TABLE cakes(name TEXT);'), /^Done\. The database has changed/);
  assert.match(await run(''), /^Nothing to run yet/);
  assert.match(await run('SELEC *'), /syntax error/);
});
test('the stock challenge is won by asking about stock, and reset clears it', async () => {
  await p.click('#sql-try .foot .ghost'); await run("SELECT * FROM breads WHERE name = 'Rye'"); assert.match(await foot(), /^Tables:/);
  await run('SELECT name FROM breads WHERE stock = 0'); assert.match(await foot(), /^Challenge done/);
  await p.click('#sql-try .foot .ghost'); assert.match(await foot(), /^Tables:/);
  assert.deepEqual(p.problems, []);
});
