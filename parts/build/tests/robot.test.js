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
  for (const [code, re] of [['left();\nforward();', /Bump/], ['pick();', /no bread on this tile/], ['while (true) {}', /never ends/], ['forwrd();', /error on line 1/], ['forward(3);\npick();', /always walks one tile/], ['forward(3);', /always walks one tile/], ['pick(); // forward(3)', /no bread on this tile/]]) { await p.fill('#bt-code', code); await p.click('#bt-run'); await says('#bt-say', re); }
});

// Different people write different programs. Each of these is right, so none may be refused.
const STYLES = [
  ['let i = 0;\nwhile (i < 3) {\n  forward();\n  i = i + 1;\n}\npick();', 'forward(); forward();\nleft(); left(); left();\nforward(); forward();\npick();', 'let n = 7;\nwhile (n--) forward();\npick();', 'while (!wallAhead()) {\n  forward();\n  if (breadHere()) pick();\n}', 'while (!breadHere()) {\n  if (wallAhead()) right();\n  else forward();\n}\npick();'],
  ['const walk = n => { for (let i = 0; i < n; i++) forward(); };\nwalk(3);\npick();', 'while (!wallAhead()) forward();\nright();\nwhile (!breadHere()) forward();\npick();', '// seven steps\nfor (let i = 0; i < 7; i++) {\n  forward();\n}\n\npick(); // here it is', 'let found = 0;\nwhile (found < 3) {\n  forward();\n  if (breadHere()) { pick(); found++; }\n}', 'function go() {\n  while (!wallAhead()) {\n    forward();\n  }\n}\ngo();\nright();\ngo();\npick();'],
];
test('js: every right program counts', () => Promise.all(STYLES.map(async codes => {
  const q = await app.open(); await q.waitForFunction(() => Course.bot);
  for (const code of codes) { await q.fill('#bt-code', code); await q.click('#bt-run'); await q.waitForFunction(() => !/^Running|does exactly/.test(document.querySelector('#bt-say').textContent), null, { timeout: 30000 }); assert.equal(await q.isVisible('#bt-next'), true, code + '\n' + await q.textContent('#bt-say')); await q.click('#bt-next'); }
  await q.context().close();
})));

test('js: forgotten brackets are named', async () => {
  const q = await app.open(), run = async code => { await q.fill('#bt-code', code); await q.click('#bt-run'); await q.waitForFunction(() => !/^Running/.test(document.querySelector('#bt-say').textContent), null, { timeout: 30000 }); return q.textContent('#bt-say'); };
  await q.waitForFunction(() => Course.bot);
  assert.match(await run('forward();\nforward();\nforward();\npick;'), /pick needs brackets.*pick\(\)/); assert.match(await run('while (!wallAhead) {\n  forward();\n}\npick();'), /wallAhead needs brackets/);
  assert.match(await run('forward();\nif (breadHere) {\n  pick();\n}'), /breadHere needs brackets/); assert.match(await run('// forward 3 times\npick();'), /no bread on this tile/);
  assert.match(await run('const go = forward;\nfor (let i = 0; i < 3; i++) go();\npick();'), /Got it/); await q.context().close();
});
test('js: the program that ran is judged, not what is typed meanwhile', async () => {
  const q = await app.open({ calm: false }); await q.waitForFunction(() => Course.bot); await q.click('#bt-ans'); await q.click('#bt-run'); await q.waitForSelector('#bt-next:visible', { timeout: 30000 }); await q.click('#bt-next');
  await q.click('#bt-ans'); await q.click('#bt-run'); await q.waitForSelector('#bt-next:visible', { timeout: 30000 }); await q.click('#bt-next');
  await q.fill('#bt-code', 'forward();\n'.repeat(7) + 'pick();'); await q.click('#bt-run'); await q.waitForTimeout(500); await q.click('#bt-ans');
  await q.waitForFunction(() => /You got the bread|Got it/.test(document.querySelector('#bt-say').textContent), null, { timeout: 30000 }); assert.match(await q.textContent('#bt-say'), /in 8 lines/); assert.equal(await q.isVisible('#bt-next'), false); await q.context().close();
});
