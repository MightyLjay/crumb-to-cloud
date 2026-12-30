const { test, expect } = require('@playwright/test');
const { open, html, URL } = require('./app');

const IDS = ['html', 'css', 'js', 'git', 'http', 'ts', 'react', 'node', 'sql', 'deploy', 'auth', 'sec', 'test', 'perf', 'hero'];

for (const id of IDS) {
  test(`the ${id} stop opens with its lessons, scene, pictures, demo and quiz`, async ({ page }) => {
    const { errors } = await open(page, { hash: id });
    await expect(page.locator('#ladder .lv')).toHaveCount(4);
    await expect(page.locator('#life svg')).toBeVisible();
    await expect(page.locator('#vizs .viz')).toHaveCount(3);
    await expect(page.locator('#demo > *')).toBeVisible();
    await expect(page.locator('#exCode')).not.toBeEmpty();
    await expect(page.locator('#quiz .qmap button')).toHaveCount(8);
    expect(errors).toEqual([]);
  });
}

test('with JavaScript switched off the page says what is missing, instead of loading for ever', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.route('**/*', route => route.request().url() === URL ? route.fulfill({ contentType: 'text/html', body: html() }) : route.abort());
  await page.goto(URL, { waitUntil: 'commit' });
  await expect(page.getByRole('heading', { name: 'Web stack, zero to hero' })).toBeVisible();
  await expect(page.locator('#panel')).toContainText('needs JavaScript', { useInnerText: true }); // what is on the screen
  await expect(page.getByText('Loading').filter({ visible: true })).toHaveCount(0);
  await expect(page.locator('button:visible')).toHaveCount(0); // none of them would do anything
  await context.close();
});
