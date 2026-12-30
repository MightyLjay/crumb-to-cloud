// Plays the games to the end with real clicks and checks that each one gives its bread.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const play = require('./play');
let app, p, won, says;
before(async () => { ({ app, p, won, says } = await play()); });
after(() => app?.stop());

test('sql: solve the case', async () => {
  for (let i = 0; i < 4; i++) { await p.click('#dt-ans'); await p.click('#dt-run'); await p.waitForFunction(n => document.querySelectorAll('#dt-clues li').length === n, i + 1); }
  await p.click('#dt-acc [data-n=Ben]'); assert.match(await p.textContent('#dt-say'), /Look for the lie/);
  await p.click('#dt-acc [data-n=Dev]');
  await won('sql');
});

test('sql: the evidence cannot be destroyed', async () => {
  await p.click('#dt-acc [data-n=again]');
  for (const q of ['DROP TABLE door_log;', 'DELETE FROM staff;', "UPDATE staff SET shoes = 'red';"]) { await p.fill('#dt-code', q); await p.click('#dt-run'); await says('#dt-say', /never changes the case file/); await p.fill('#dt-code', 'SELECT * FROM said;'); await p.click('#dt-run'); await says('#dt-say', /^6 rows/); }
  await p.fill('#dt-code', "SELECT * FROM door_log WHERE room = 'roof'"); await p.click('#dt-run'); await says('#dt-say', /^0 rows/); assert.match(await p.textContent('#dt-out'), /No rows match/);
  await p.click('#dt-ans'); await p.click('#dt-run'); await says('#dt-say', /New clue/);
});
