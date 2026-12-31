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

// The same case, solved the way different people write SQL. A right answer must never be refused.
const STYLES = {
  'only the columns asked for': ["SELECT time, room FROM door_log WHERE room = 'pantry' AND time > '06:00' AND time < '07:00'", "SELECT name FROM staff WHERE id IN (SELECT staff_id FROM door_log WHERE room = 'pantry' AND time LIKE '06:%')", "SELECT name FROM staff WHERE shoes = 'blue' AND id IN (2, 4, 5)", 'SELECT words FROM said WHERE staff_id IN (2, 4)'],
  'short names and small letters': ["select d.id from door_log d where d.room='pantry' and d.time between '06:00' and '07:00' order by d.time desc", "select s.name, d.time from staff s join door_log d on d.staff_id = s.id where d.room='pantry' and d.time like '06%'", "select distinct s.name from staff s join door_log d on d.staff_id = s.id where d.room='pantry' and d.time like '06%' and s.shoes='blue'", 'select * from said'],
  'one step ahead': ["SELECT staff.name FROM door_log JOIN staff ON staff.id = door_log.staff_id WHERE room = 'pantry' AND time BETWEEN '06:00' AND '07:00'", "SELECT * FROM door_log, staff WHERE staff.id = staff_id AND room = 'pantry' AND time BETWEEN '06:00' AND '07:00'", "SELECT * FROM staff WHERE name IN ('Ben', 'Dev', 'Eli') AND shoes = 'blue'", "SELECT * FROM said JOIN staff ON staff.id = staff_id WHERE shoes = 'blue'"],
};
for (const [style, queries] of Object.entries(STYLES)) test('sql: every right answer counts: ' + style, async () => {
  const q = await app.open(); await q.waitForFunction(() => Course.bot);
  for (const [i, sql] of queries.entries()) { await q.fill('#dt-code', sql); await q.click('#dt-run'); await q.waitForFunction(() => /clue|question yet|could not/.test(document.querySelector('#dt-say').textContent)); assert.match(await q.textContent('#dt-say'), /^New clue/, `clue ${i + 1}: ${sql}`); await q.evaluate(() => { document.querySelector('#dt-say').textContent = ''; }); }
  await q.context().close();
});
test('sql: the wrong rows do not count', async () => {
  const q = await app.open(); await q.waitForFunction(() => Course.bot);
  for (const sql of ['SELECT * FROM door_log', "SELECT * FROM door_log WHERE room = 'pantry'", "SELECT * FROM door_log WHERE time BETWEEN '06:00' AND '07:00'", 'SELECT name FROM staff']) { await q.fill('#dt-code', sql); await q.click('#dt-run'); await q.waitForFunction(() => /rows/.test(document.querySelector('#dt-say').textContent)); assert.match(await q.textContent('#dt-say'), /does not answer/, sql); await q.evaluate(() => { document.querySelector('#dt-say').textContent = ''; }); }
  await q.context().close();
});
