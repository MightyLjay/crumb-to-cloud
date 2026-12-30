const { defineConfig, devices } = require('@playwright/test');

const use = { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 }, trace: 'retain-on-failure' };

// SLOW=3 waits three times as long, for a computer that is busy with other things. What is checked stays the same.
const slow = Number(process.env.SLOW) || 1;

module.exports = defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 30_000 * slow,
  expect: { timeout: 5_000 * slow },
  workers: '60%',
  reporter: [['list']],
  projects: [
    { name: 'page', testIgnore: /model\.spec\.js$/, use },
    // Test browsers draw 3D on the processor, so these run one at a time in a small window.
    { name: 'model', testMatch: /model\.spec\.js$/, workers: 1, use: { ...use, viewport: { width: 940, height: 800 } } },
  ],
});
