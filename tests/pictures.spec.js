const { test, expect } = require('@playwright/test');
const { open } = require('./app');

// Finds text that leaves its drawing, lines that run through text, and
// text that is hard to read against the shape behind it.
// Works in the drawing's own units, so the window size does not matter.
const inspect = page => page.evaluate(() => {
  const { VIS, LIFE } = window.__app, found = new Set();
  const light = c => {
    const v = c.map(n => n / 255).map(n => n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const ink = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const paint = (...colours) => {
    for (const c of colours) { ink.fillStyle = c; ink.fillRect(0, 0, 1, 1); }
    return light([...ink.getImageData(0, 0, 1, 1).data].slice(0, 3));
  };
  const page = getComputedStyle(document.querySelector('.viz .art')).backgroundColor;
  const look = (at, svg, W, H) => {
    const seen = e => e.getClientRects().length > 0;
    const all = [...svg.querySelectorAll('*')].filter(e => seen(e) && !e.closest('defs, marker'));
    const texts = all.filter(e => e.tagName === 'text' && e.textContent.trim()).map(e => {
      const b = e.getBBox(), size = parseFloat(getComputedStyle(e).fontSize), base = +e.getAttribute('y');
      return { e, i: all.indexOf(e), x1: b.x, x2: b.x + b.width, y1: base - size * 0.68, y2: base };
    });
    const boxes = all.filter(e => e.tagName === 'rect' && getComputedStyle(e).fill !== 'none').map(e => ({ i: all.indexOf(e), b: e.getBBox() }));
    const shapes = all.filter(e => ['rect', 'circle', 'polygon', 'path'].includes(e.tagName) && getComputedStyle(e).fill !== 'none').map(e => ({ i: all.indexOf(e), e, fill: getComputedStyle(e).fill }));
    const lines = all.filter(e => ['path', 'line'].includes(e.tagName) && getComputedStyle(e).stroke !== 'none').map(e => {
      const n = Math.max(2, Math.ceil(e.getTotalLength() / 1.5));
      return { i: all.indexOf(e), points: Array.from({ length: n + 1 }, (_, k) => e.getPointAtLength(e.getTotalLength() * k / n)) };
    });
    for (const t of texts) {
      const name = `${at}: ${t.e.textContent.trim()}`;
      if (t.x1 < -1 || t.x2 > W + 1 || t.y1 < 0 || t.y2 > H) found.add(`${name} (leaves the drawing)`);
      // A box drawn after the line and before the text covers the line.
      const under = Math.max(-1, ...boxes.filter(({ i, b }) => i < t.i && b.x <= t.x1 + 3 && b.x + b.width >= t.x2 - 3 && b.y <= t.y1 + 1 && b.y + b.height >= t.y2 - 1).map(b => b.i));
      const x = (t.x1 + t.x2) / 2, y = (t.y1 + t.y2) / 2;
      const behind = shapes.filter(s => s.i < t.i && s.e.isPointInFill(new DOMPoint(x, y))).map(s => s.fill);
      const back = paint(page, ...behind), text = paint(page, ...behind, getComputedStyle(t.e).fill);
      const ratio = (Math.max(back, text) + 0.05) / (Math.min(back, text) + 0.05);
      if (ratio < 4.5) found.add(`${name} (contrast ${ratio.toFixed(1)})`);
      for (const l of lines) {
        if (l.i < under) continue;
        if (l.points.filter(p => p.x > t.x1 + 2 && p.x < t.x2 - 2 && p.y > t.y1 + 0.5 && p.y < t.y2 - 0.5).length > 1) found.add(`${name} (a line runs through it)`);
      }
    }
  };
  const box = document.createElement('div');
  document.body.append(box);
  box.style.width = '700px';
  for (const id in VIS) VIS[id].forEach((v, i) => v.s.forEach((_, k) => {
    box.className = 'viz';
    box.innerHTML = `<svg viewBox="0 0 340 220">${v.f(k)}</svg>`;
    look(`${id} picture ${i + 1}`, box.firstChild, 340, 220);
  }));
  for (const id in LIFE) LIFE[id].s.forEach((_, k) => [0, 1, 2].forEach(m => {
    box.className = `life m${m}`;
    box.innerHTML = `<svg viewBox="0 0 400 280">${LIFE[id].f(k)}</svg>`;
    look(`${id} scene`, box.firstChild, 400, 280);
  }));
  return [...found].sort();
});

for (const colorScheme of ['light', 'dark']) {
  test(`every label in every picture can be read (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme });
    await open(page, { hooks: true, hash: 'html' });
    expect(await inspect(page)).toEqual([]);
  });
}

test('branch names in the Git demo stay whole and readable', async ({ page }) => {
  await open(page, { hash: 'git' });
  const labels = () => page.locator('#gSvg').evaluate(svg => {
    const lines = [...svg.querySelectorAll('line, path')].map(e => Array.from({ length: 61 }, (_, k) => e.getPointAtLength(e.getTotalLength() * k / 60)));
    return [...svg.querySelectorAll('text')].flatMap(t => {
      const b = t.getBBox(), s = getComputedStyle(t), bad = [];
      if (b.x < 0 || b.x + b.width > svg.width.baseVal.value) bad.push(`${t.textContent} is cut off`);
      const crossed = lines.some(l => l.filter(p => p.x > b.x && p.x < b.x + b.width && p.y > b.y + 3 && p.y < b.y + b.height - 3).length > 1);
      const outlined = s.paintOrder.startsWith('stroke') && parseFloat(s.strokeWidth) >= 4;
      if (crossed && !outlined) bad.push(`a line runs through ${t.textContent}`);
      return bad;
    });
  });
  expect(await labels()).toEqual([]);
  for (const step of ['branch', 'commit', 'switch', 'merge', 'commit', 'switch', 'commit', 'switch', 'merge', 'reset', 'branch', 'commit', 'commit', 'switch', 'merge']) {
    await page.locator(`#gitDm [data-g=${step}]`).click();
    expect(await labels(), step).toEqual([]);
  }
});

test('the months under the road map never touch each other', async ({ page }) => {
  await open(page, { hash: 'html' });
  for (const width of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const gaps = await page.locator('#bars .ax em').evaluateAll(all => all.slice(1).map((e, i) => Math.round(e.getBoundingClientRect().left - all[i].getBoundingClientRect().right)));
    expect(gaps).toHaveLength(3);
    expect(Math.min(...gaps), `${width} px wide: ${gaps}`).toBeGreaterThanOrEqual(6);
  }
});

test('a question you wrote lines up with the others in the question map', async ({ page }) => {
  await open(page, { hash: 'html', saved: { v: 2, mine: [{ id: 'me-1', s: 'html', t: 'mc', q: 'Mine?', o: ['Yes', 'No'], a: 0, w: '', mine: true }] } });
  const tops = await page.locator('.qmap button').evaluateAll(all => all.map(b => Math.round(b.getBoundingClientRect().top)));
  expect(tops.length).toBeGreaterThan(8);
  const own = page.locator('.qmap button.mine');
  await expect(own).toHaveCount(1);
  await expect(own).toHaveCSS('margin-top', await page.locator('.qmap button').first().evaluate(b => getComputedStyle(b).marginTop));
});
