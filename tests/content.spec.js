const { test, expect } = require('@playwright/test');
const { open, html, SLOW } = require('./app');

let app;
test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  await open(page, { hooks: true });
  app = await page.evaluate(() => {
    const { STOPS, ROOMS, DEEP, stageAt, CHK, LIFE, VIS, PRED, EV, VE, QE, J, TRY } = window.__app;
    // what stands on the stage at every step, and at the end of a lesson
    const STAGES = Object.fromEntries(Object.entries(DEEP).map(([id, all]) => [id, all.map(L => [...L.s.map((_, k) => stageAt(L, k)), stageAt(L, L.s.length - 1, true)])]));
    return JSON.parse(JSON.stringify({ STOPS, ROOMS, DEEP, STAGES, CHK, LIFE, VIS, PRED, EV, VE, QE, J, TRY }));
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

test('every room has five explained parts, three answerable questions, and few words', () => {
  expect(Object.keys(app.ROOMS)).toEqual(app.STOPS.map(s => s.id));
  for (const [id, room] of Object.entries(app.ROOMS)) {
    expect(room.t.length, id).toBeLessThanOrEqual(95);
    expect(room.p, id).toHaveLength(5);
    expect(room.q, id).toHaveLength(3);
    expect(new Set(room.q.map(q => q[1])).size, id + ' asks about three different parts').toBe(3);
    for (const [, answer] of room.q) expect(room.p[answer], id).toBeDefined();
    for (const [name, life, pieces] of room.p) {
      expect(life.length, name).toBeLessThanOrEqual(80);
      expect(life, name).toMatch(/[.?]$/);
      expect(pieces.length, name).toBeGreaterThan(1);
      for (const [text, means] of pieces) expect(Boolean(text && means), name).toBe(true);
    }
  }
});

test('every room teaches in four lessons of small steps, and each lesson ends with a question', () => {
  expect(Object.keys(app.DEEP)).toEqual(app.STOPS.map(s => s.id));
  for (const [id, lessons] of Object.entries(app.DEEP)) {
    expect(lessons, id).toHaveLength(4);
    lessons.forEach((L, n) => {
      const name = `${id}, lesson ${n + 1}`;
      expect(L.n, name).toBeTruthy();
      expect(L.s.length, name).toBeGreaterThanOrEqual(5);
      expect(L.s.length, name).toBeLessThanOrEqual(8);
      expect(L.s.filter(s => s.l).length, `${name}: everyday examples`).toBeGreaterThanOrEqual(1);
      L.s.forEach((s, k) => {
        const where = `${name}, step ${k + 1}`;
        expect(s.t && s.x && s.g, where).toBeTruthy();
        expect((s.x + (s.l || '') + (s.w || '')).length, `${where} is short`).toBeLessThanOrEqual(430);
        expect(s.x.split('`').length % 2, `${where}: code marks come in pairs`).toBe(1);
        expect(Boolean(s.a), `${where}: only the last step asks`).toBe(k === L.s.length - 1);
      });
      const q = L.s[L.s.length - 1];
      expect(q.a.length, name).toBeGreaterThan(1);
      expect(q.a[q.r], name).toBeDefined();
      expect(new Set(q.a.map(a => a[0])).size, `${name}: no answer twice`).toBe(q.a.length);
      for (const [text, why] of q.a) expect(Boolean(text && why), name).toBe(true);
    });
  }
});

test('the right answer of a lesson is not always in the same place', () => {
  const places = [0, 0, 0];
  for (const L of Object.values(app.DEEP).flat()) places[L.s[L.s.length - 1].r]++;
  for (const n of places) expect(n).toBeGreaterThanOrEqual(12);
});

test('everything a lesson points at stands on its stage, inside the picture', () => {
  for (const [id, lessons] of Object.entries(app.STAGES)) lessons.forEach((stages, n) => {
    const L = app.DEEP[id][n];
    stages.forEach((stage, k) => {
      const where = `${id}, lesson ${n + 1}, step ${k + 1}`, things = Object.entries(stage).filter(([, e]) => !e.link);
      expect(things.length, where).toBeGreaterThan(0);
      for (const [key, e] of Object.entries(stage)) {
        if (e.link) for (const end of e.link) expect(stage[end] && !stage[end].link, `${where}: arrow ${key} ends at ${end}`).toBeTruthy();
        else expect(typeof e.t === 'string' && Math.abs(e.x) <= 6 && e.y > 0 && e.y < 6.5, `${where}: ${key}`).toBeTruthy();
      }
    });
    for (const [text, , key] of L.s[L.s.length - 1].a) if (key) expect(stages[L.s.length - 1][key], `${id}, lesson ${n + 1}: ${text}`).toBeDefined();
  });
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

test('nothing in a picture moves for more than five seconds', async ({ page }) => {
  await open(page, { hooks: true });
  const long = await page.evaluate(() => {
    const { VIS, LIFE } = window.__app, out = [], box = document.createElement('div');
    const check = (name, svg) => {
      box.innerHTML = `<svg>${svg}</svg>`;
      for (const a of box.querySelectorAll('animate, animateMotion, animateTransform')) {
        const total = parseFloat(a.getAttribute('dur')) * (a.getAttribute('repeatCount') === 'indefinite' ? Infinity : +(a.getAttribute('repeatCount') || 1));
        if (total > 5) out.push(name);
      }
    };
    for (const id in VIS) VIS[id].forEach((v, i) => v.s.forEach((_, k) => check(`${id} picture ${i + 1} step ${k + 1}`, v.f(k))));
    for (const id in LIFE) LIFE[id].s.forEach((_, k) => check(`${id} scene step ${k + 1}`, LIFE[id].f(k)));
    return out;
  });
  expect(long).toEqual([]);
});

test('typed questions show a well-written answer and accept other right ones', async ({ page }) => {
  test.setTimeout(45_000 * SLOW);
  await open(page, { hooks: true });
  const accepted = {
    'http-3': ['201', '201 Created'],
    'http-7': ['GET', 'get'],
    'sql-4': ['ORDER BY', 'order by'],
    'sql-7': ['COUNT', 'count'],
    'deploy-5': ['A', 'a', 'A record'],
    'deploy-7': ['YAML', 'yml', '.yml', '.yaml'],
    'auth-3': ['HttpOnly', 'HTTP-only'],
    'sec-5': ['SameSite', 'samesite=lax'],
    'hero-3': ['Tab', 'Tab key', 'the tab key'],
  };
  for (const [id, answers] of Object.entries(accepted)) {
    expect((await page.evaluate(id => window.__app.QIX[id].a, id))[0]).toBe(answers[0]);
    await page.evaluate(id => { location.hash = id.split('-')[0]; }, id);
    for (const answer of answers) {
      await page.locator(`#quiz [data-qm="${id}"]`).click();
      await page.locator('#quiz .tyf input').fill(answer);
      await page.locator('#quiz .tyf input').press('Enter');
      await expect(page.locator('#quiz .why'), `${id}: ${answer}`).toContainText('Correct.');
    }
  }
});

test('every small object that can be drawn is used in a lesson, and every one that is used can be drawn', () => {
  const block = html().split(' const PROPS={')[1].split('const isProp')[0];
  const known = [...block.matchAll(/^ {2}(\w+)\(\{/gm)].map(m => m[1]).sort();
  expect(known.length).toBeGreaterThan(20);
  const used = [...new Set(JSON.stringify(app.DEEP).match(/"@\w+(?=[:"])/g).map(w => w.slice(2)))].sort();
  expect(used).toEqual(known);
});
