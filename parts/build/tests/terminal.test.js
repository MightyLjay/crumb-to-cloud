const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start } = require('./helpers');
let app, p;
before(async () => { app = await start(); p = await app.open(); });
after(() => app?.stop());
const enter = async () => { await p.press('#gt-in', 'Enter'); await p.waitForFunction(() => !document.querySelector('#gt-in').value); };
// Types commands from a fresh start and gives back what the last one printed.
const type = async (...cmds) => { await p.click('#gt-again'); return more(...cmds); };
const more = async (...cmds) => { let out; for (const c of cmds) { const n = await p.locator('#gt-log p').count(); await p.fill('#gt-in', c); await enter(); out = (await p.locator('#gt-log p').allInnerTexts()).slice(n + 1).join('\n'); } return out; };

test('a commit message is read the way people type it', async () => {
  for (const c of ['git commit -m "Add bread list"', "git commit -m 'Add bread list'", 'git commit -m"Add bread list"', 'git commit -m “Add bread list”', 'Git commit -m "Add bread list"']) assert.match(await type('git add .', c), /^\[main \w{7}\] Add bread list\n/, c);
  assert.match(await type('git commit -am "Add bread list"'), /\] Add bread list/);
});
test('the setup commands from the lesson get an answer, and the long push works', async () => {
  assert.match(String(await type('git config --global user.name "Ana"')), /Saved/); assert.match(String(await more('git remote add origin https://github.com/YOU/crumb.git')), /already connected/);
  assert.match(String(await more('git init -b main')), /existing Git repository/); assert.match(String(await more('git add .', 'git commit -m "Add bread list"', 'git push -u origin main')), /main -> main/);
});

test('message mistakes are explained', async () => {
  assert.match(await type('git add .', 'git commit -m Add bread list'), /needs quotes: git commit -m "Add bread list"/);
  assert.match(await more('git commit -m "Add bread'), /never closed/);
  assert.match(await more('git commit'), /needs a message/); assert.match(await more('git commit -m'), /needs a message/);
});
test('the hint always leads to the end, even from the wrong branch', async () => {
  await type('git add .', 'git commit -m "a"', 'git switch -c add-basket');
  assert.match(await more('git add index.html'), /has not changed/);
  await more('git add .', 'git commit -m "b"', 'git switch main', 'git switch add-basket');
  assert.match(await more('git merge add-basket'), /switch to main first/);
  for (let i = 0; i < 4 && !/is live/.test(await p.textContent('#gt-log')); i++) { await p.click('#gt-hint'); await enter(); }
  assert.match(await p.textContent('#gt-log'), /crumb\.example is live/); assert.deepEqual(p.problems, []);
});
test('a branch can be made first and switched to later, like in real Git', async () => {
  assert.match(await type('git branch add-basket'), /first commit before you branch/);
  assert.match(await more('git add *', 'git commit --message "Add bread list"'), /\] Add bread list/);
  assert.match(await more('git branch add-basket'), /still on main/); assert.match(await more('git branch add-basket'), /already exists/);
  assert.equal(await more('git branch'), '* main\n  add-basket'); await p.click('#gt-hint'); assert.equal(await p.inputValue('#gt-in'), 'git switch add-basket');
  assert.match(await more('git switch add-basket'), /Switched to branch 'add-basket'\n.*basket\.js/); assert.match(await more('git add basket.js', "git commit -m 'Add basket'"), /^\[add-basket/);
  assert.match(await more('git branch -d add-basket'), /can stay/); assert.match(await more('git checkout main', 'git merge add-basket', 'git push -u origin main'), /is live/);
});
test('names that mean something to JavaScript are ordinary names here', async () => {
  await type('git add .', 'git commit -m "a"'); assert.match(await more('git switch constructor'), /invalid reference/); assert.match(await more('git merge toString'), /not something we can merge/); assert.match(await more('git help'), /Try: git status/); assert.deepEqual(p.problems, []);
});
