const { defineConfig, devices } = require('@playwright/test');

const use = { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 }, trace: 'retain-on-failure' };

module.exports = defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 30_000,
  workers: '60%',
  reporter: [['list']],
  projects: [
    { name: 'page', testIgnore: /model\.spec\.js$/, use },
    // Test browsers draw 3D on the processor, so these run one at a time in a small window.
    { name: 'model', testMatch: /model\.spec\.js$/, workers: 1, use: { ...use, viewport: { width: 940, height: 800 } } },
  ],
});
