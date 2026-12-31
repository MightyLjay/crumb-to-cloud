const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { DatabaseSync } = require('node:sqlite');
const { test, expect } = require('@playwright/test');
const { open, html } = require('./app');

// The code examples and starters, exactly as the page shows them.
const sample = id => {
  const m = html().match(new RegExp(`<script type="text/plain" id="${id}">([\\s\\S]*?)</script>`));
  return m[1];
};

test('the Git example works when you follow it', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'webstack-git-'));
  const github = path.join(dir, 'github.git'), shop = path.join(dir, 'shop');
  const who = { GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com' };
  // No settings of this computer, so a missing default branch name shows up.
  const env = { ...process.env, ...who, GIT_CONFIG_GLOBAL: path.join(dir, 'none'), GIT_CONFIG_NOSYSTEM: '1' };
  execFileSync('git', ['init', '--bare', '-b', 'main', github], { env });
  fs.mkdirSync(shop);
  try {
    let n = 0;
    for (const raw of sample('x-git').split('\n')) {
      const line = raw.replace(/ {2,}#.*/, '').trim();
      if (/^npm create|edit files/.test(line)) fs.writeFileSync(path.join(shop, 'index.html'), `version ${++n}`);
      if (!line.startsWith('git ')) continue;
      const args = line.slice(4).match(/"[^"]*"|\S+/g).map(a => a.replace(/"/g, '').replace(/^https:\/\/github\.com\/.*/, github));
      expect(() => execFileSync('git', args, { cwd: shop, env, stdio: 'pipe' }), line).not.toThrow();
    }
    const log = execFileSync('git', ['log', '--format=%s', 'main'], { cwd: github, env }).toString();
    expect(log.trim().split('\n')).toEqual(['Add cart button', 'Start shop project']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the SQL example runs from top to bottom', () => {
  const db = new DatabaseSync(':memory:');
  const statements = sample('x-sql').split(';').map(s => s.trim()).filter(Boolean);
  for (const sql of statements) expect(() => db.prepare(sql).all(), sql).not.toThrow();
  const tables = [...sample('x-sql').matchAll(/REFERENCES (\w+)/g)].map(m => m[1]);
  // SQLite accepts a reference to a table that comes later; PostgreSQL does not.
  for (const t of tables) {
    const made = sample('x-sql').indexOf(`CREATE TABLE ${t} `);
    expect(made, `${t} is created`).toBeGreaterThanOrEqual(0);
    expect(made, `${t} is created first`).toBeLessThan(sample('x-sql').indexOf(`REFERENCES ${t}(`));
  }
  db.close();
});

test('the starter server never gives two to-dos the same id', async ({ page }) => {
  await open(page, { hash: 'node' });
  const starter = await page.locator('#ed').inputValue();
  await page.locator('#ed').fill(`${starter}
const add = () => handle({ method: 'POST', path: '/api/todos', body: { title: 'x' } });
add(); todos.shift(); add();
console.log('repeated ids:', todos.length - new Set(todos.map(t => t.id)).size);`);
  await expect(page.locator('#con')).toContainText('repeated ids: 0');
});

test('the speed tip names what is still missing, and a repeat visit never blames the image', async ({ page }) => {
  await open(page, { hash: 'perf' });
  const box = name => page.locator(`#pfDm [data-o=${name}]`);
  const tip = page.locator('#pfN');
  for (const [name, words] of [['img', 'Compress'], ['js', 'Split and defer'], ['lazy', 'Lazy-load'], ['dim', 'width and height'], ['cdn', 'CDN serves']]) {
    await expect(tip, name).toContainText(words);
    await box(name).check();
  }
  await expect(tip).toContainText('Tick the last box');
  await box('img').uncheck();
  await box('cache').check();
  await expect(tip).toContainText('A repeat visit reuses almost everything');
});
