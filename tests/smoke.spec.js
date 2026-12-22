const { test, expect } = require('@playwright/test');
const { open } = require('./app');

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

test('the 3D model starts and labels every stop', async ({ page }) => {
  const { errors } = await open(page, { model: true });
  await expect(page.locator('#labs .lab')).toHaveCount(15);
  await expect(page.locator('#nogl')).toBeHidden();
  expect(errors).toEqual([]);
});
