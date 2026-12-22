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
