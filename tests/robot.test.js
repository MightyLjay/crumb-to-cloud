// Plays the games to the end with real clicks and checks that each one gives its bread.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const play = require('./play');
let app, p, won, says;
before(async () => { ({ app, p, won, says } = await play()); });
after(() => app?.stop());

test('js: program the robot through five jobs', async () => {
  for (let i = 0; i < 5; i++) { await p.click('#bt-ans'); await p.click('#bt-run'); await p.waitForSelector('#bt-next:visible', { timeout: 30000 }); if (i < 4) await p.click('#bt-next'); }
  await won('js');
});

test('js: the robot explains mistakes', async () => {
  for (const [code, re] of [['left();\nforward();', /Bump/], ['pick();', /no bread on this tile/], ['while (true) {}', /never ends/], ['forwrd();', /error on line 1/]]) { await p.fill('#bt-code', code); await p.click('#bt-run'); await says('#bt-say', re); }
});
