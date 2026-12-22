const { test, expect } = require('@playwright/test');
const { open } = require('./app');

let app;
test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  await open(page, { hooks: true });
  app = await page.evaluate(() => {
    const { STOPS, CHK, LIFE, VIS, PRED, EV, VE, QE, J, TRY } = window.__app;
    return JSON.parse(JSON.stringify({ STOPS, CHK, LIFE, VIS, PRED, EV, VE, QE, J, TRY }));
  });
  await page.close();
});
const questions = () => app.STOPS.flatMap(s => s.qs);

test('the totals quoted on the page are true', async ({ page }) => {
  await open(page);
  expect(app.STOPS).toHaveLength(15);
  expect(questions()).toHaveLength(120);
  await expect(page.locator('#mSub')).toHaveText('0 of 120 answers locked in');
  const weeks = app.STOPS.reduce((sum, s) => sum + s.weeks, 0);
  await expect(page.locator('#road .lede')).toContainText(`${weeks} weeks in all`);
});

test('every question can be answered', () => {
  for (const q of questions()) {
    expect(q.q, q.id).toBeTruthy();
    expect(q.w, `${q.id} explains its answer`).toBeTruthy();
    if (q.t === 'type') expect(q.a.length, q.id).toBeGreaterThan(0);
    else expect(new Set(q.o).size, `${q.id} has no repeated options`).toBe(q.o.length);
    if (q.t === 'mc') expect(q.o[q.a], q.id).toBeTruthy();
  }
});

test('every term, picture and question has an everyday example', () => {
  for (const s of app.STOPS) {
    expect(app.EV[s.id].map(l => l.length), s.id).toEqual(s.levels.map(l => l.length));
    expect(app.VE[s.id], s.id).toHaveLength(3);
    for (const q of s.qs) expect(app.QE[q.id], q.id).toBeTruthy();
  }
  expect(Object.keys(app.QE)).toHaveLength(120);
});

test('every picture has a prediction with a valid answer, asked before its last step', () => {
  for (const s of app.STOPS) {
    expect(app.VIS[s.id], s.id).toHaveLength(3);
    app.PRED[s.id].forEach(([step, question, options, answer], i) => {
      expect(question).toBeTruthy();
      expect(options[answer], `${s.id} picture ${i}`).toBeTruthy();
      expect(step, `${s.id} picture ${i}`).toBeLessThan(app.VIS[s.id][i].s.length - 1);
    });
  }
});
