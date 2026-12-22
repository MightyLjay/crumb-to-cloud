// "Write the missing line" on the screen: empty, wrong and right answers in every lesson, hints, fast clicking, endless loops, and coming back later.
import { join } from 'node:path';
import { open, labelsOk, hudOk, errors, step, finish, out } from './helpers.mjs';
import { TRY } from './answers.mjs';

const verdict = pg => pg.innerText('#wv');
const ran = (pg, text) => pg.waitForFunction(t => { const v = document.getElementById('wv').innerText; return t.some(x => v.includes(x)); }, [].concat(text), { timeout: 8000 }).then(() => true, () => false);
const start = async (pg, n) => { await pg.selectOption('#ls', String(n - 1)); await pg.click('[data-p="write"]'); await pg.waitForTimeout(700); };

async function lesson(pg, n, tag) {
  await start(pg, n);
  if (await pg.locator('.wv.ok, .wv.no').count()) errors.push(`[${tag}] judges before anything was typed`);
  await labelsOk(pg, `${tag} start`);
  await pg.click('#wr');
  if (!await ran(pg, 'no line yet')) errors.push(`[${tag}] nothing typed: ${await verdict(pg)}`);
  for (let h = 1; h <= 3; h++) { await pg.click('[data-hint]'); if (await pg.locator('.hints li').count() !== h) errors.push(`[${tag}] hint ${h} doesn't open`); }
  if (await pg.locator('[data-hint]:visible').count()) errors.push(`[${tag}] a fourth hint?`);
  for (const [line, bad] of [[TRY[n - 1].bad[1][0], 1], [TRY[n - 1].good[0], 0]]) {
    await pg.fill('#wl', line); await pg.focus('#wl'); await pg.keyboard.press('Enter');
    if (!await ran(pg, bad ? 'Not yet' : 'It works')) errors.push(`[${tag}] ${line}: ${await verdict(pg)}`);
    await pg.waitForTimeout(1500);
    await labelsOk(pg, `${tag} ${bad ? 'wrong' : 'right'}`); await hudOk(pg, tag);
    const go = await pg.locator('[data-nv="1"].go').count(); if (go === bad) errors.push(`[${tag}] the button for the next part ${bad ? 'lights up too early' : 'does not light up'}`);
    await pg.screenshot({ path: join(out, `write-${n}-${bad ? 'wrong' : 'right'}.png`) });
  }
  const red = await pg.locator('.nl.hot, .nl.down').count(); if (red) errors.push(`[${tag}] solved, but the model still has red labels`);
}

const size = { viewport: { width: 1280, height: 800 } };
await Promise.all([[1, 2, 3], [4, 5, 6], [7, 8, 9]].map(async list => {
  const { ctx, pg } = await open(size, '#lesson-' + list[0], 'write ' + list);
  const n0 = await pg.locator('#ls option').count();
  for (const n of list.concat(Array.from({ length: n0 }, (x, i) => i + 1).filter(n => n > 9 && (n - 1) % 3 === (list[0] - 1) / 3))) await lesson(pg, n, `write ${n}`);
  if (list[0] === 1) {
    // Clicking like mad while an endless loop runs, and leaving in the middle of it
    await start(pg, 1); await pg.fill('#wl', 'while (true) {}');
    for (let i = 0; i < 10; i++) await pg.click('#wr', { force: true });
    if (!await ran(pg, 'never finishes')) errors.push(`endless loop: ${await verdict(pg)}`);
    await pg.click('#wr'); await pg.click('[data-p="change"]'); await pg.waitForTimeout(2600);
    if (!await pg.locator('.knob').count()) errors.push('leaving during a run breaks the page');
    // Curly quotes from a phone, then back later: the line is still there, and is checked again
    await start(pg, 4); await pg.fill('#wl', 'res.set(‘Cache-Control’, “max-age=3600”);'); await pg.click('#wr');
    if (!await ran(pg, 'It works')) errors.push(`curly quotes: ${await verdict(pg)}`);
    await pg.reload(); await pg.waitForSelector('#gl canvas'); await start(pg, 4);
    if (!(await pg.inputValue('#wl')).includes('Cache-Control') || !await ran(pg, 'It works')) errors.push('a solved line is forgotten after a reload');
    if (await pg.evaluate(() => JSON.parse(localStorage.getItem('sal-write'))[0]) !== 'while (true) {}') errors.push('the last line of lesson 1 is not kept');
    // Script in the box stays text
    await pg.fill('#wl', '"</textarea><img src=x onerror=alert(1)>"'); await pg.click('#wr'); await ran(pg, 'Not yet');
    await pg.click('[data-p="recap"]'); await pg.click('[data-p="write"]'); await pg.waitForTimeout(400);
    if (await pg.locator('#pbody img').count()) errors.push('typed HTML ends up in the page');
  }
  await ctx.close();
  step(`lessons ${list.join(', ')}: empty, wrong, right`);
}));

await finish();
