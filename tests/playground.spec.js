const { test, expect } = require('@playwright/test');
const { open, progress } = require('./app');

const SOLVED = {
  html: ['html', '<main><ul><li>a</li><li>b</li><li>c</li></ul></main><footer><a href="/">Home</a></footer>'],
  css: ['css', '.row { display: flex; justify-content: space-between } .card { flex: 0 0 25% }'],
  js: ['js', `let n = 0; const out = document.querySelector('#out');
const show = () => { out.textContent = n; out.style.color = n > 5 ? 'red' : ''; };
document.querySelector('#add').onclick = () => { n++; show(); };
const b = document.createElement('button'); b.textContent = 'Reset'; b.onclick = () => { n = 0; show(); }; document.body.append(b);`],
};
const summary = page => page.locator('#tests .tsum');
async function type(page, tab, code) {
  await page.locator(`[role=tab][data-t="${tab}"]`).click();
  await page.locator('#ed').fill(code);
}

for (const [id, [tab, code]] of Object.entries(SOLVED)) {
  test(`a correct ${id} solution completes the challenge`, async ({ page }) => {
    await open(page, { hash: id });
    await expect(summary(page)).toContainText('passing');
    await type(page, tab, code);
    await expect(summary(page)).toContainText('All checks pass');
    expect((await progress(page)).chk).toEqual({ [id]: true });
  });
}

test('leaving a stop right after an edit does not give the next stop its credit', async ({ page }) => {
  await open(page, { hash: 'css' });
  await type(page, ...SOLVED.css);
  await page.evaluate(() => { location.hash = 'react'; });
  await page.waitForTimeout(1200); // code runs 450 ms after the last key
  await expect(summary(page)).toHaveText('Checks: 0 of 2 passing');
  await expect(page.locator('#out')).not.toHaveAttribute('srcdoc', /class="row"/);
  expect((await progress(page)).chk).toEqual({});
});
