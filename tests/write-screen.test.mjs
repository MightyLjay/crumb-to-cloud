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
    // An error message is text too, and a very long one doesn't slow the page down
    await start(pg, 1); await pg.evaluate(() => { document.title = 'fine'; });
    await pg.fill('#wl', 'throw new Error("<img src=x onerror=\'document.title=1\'><b>*hi*</b>")'); await pg.click('#wr');
    if (!await ran(pg, '<img src=x')) errors.push(`an error with HTML in it: ${await verdict(pg)}`);
    await pg.waitForTimeout(300); if (await pg.locator('#wv img').count() || await pg.title() !== 'fine') errors.push('HTML in an error message ends up in the page');
    // A line that hasn't been run is kept, the verdict always belongs to the line in the box, and a new line doesn't wait for an endless one
    await pg.fill('#wl', 'const product = nonsense('); if (!await ran(pg, 'You changed the line')) errors.push(`changed after a run: ${await verdict(pg)}`);
    await pg.click('[data-p="code"]'); await pg.click('[data-p="write"]'); if (await pg.inputValue('#wl') !== 'const product = nonsense(') errors.push('a line that was never run is lost');
    await pg.fill('#wl', 'for (;;) {}'); await pg.click('#wr'); await pg.waitForTimeout(200); await pg.fill('#wl', TRY[0].good[0]); await pg.focus('#wl'); await pg.keyboard.press('Enter');
    if (!await pg.waitForFunction(() => document.getElementById('wv').innerText.includes('It works'), null, { timeout: 1500 }).catch(() => null)) errors.push(`a right line right after an endless one: ${await verdict(pg)}`);
    await pg.waitForTimeout(2300); if (!(await verdict(pg)).includes('It works')) errors.push('an old run overwrites the verdict of a newer one');
    // Several pasted lines, with a comment above the answer
    await pg.fill('#wl', '// find it\n' + TRY[0].good[0]); await pg.click('#wr'); if (!await ran(pg, 'It works')) errors.push(`pasted with a comment: ${await verdict(pg)}`);
    // Looking at a part while the line runs
    await pg.fill('#wl', 'while (true) {}'); await pg.click('#wr'); await pg.click('.nl:has-text("Database")'); await pg.waitForTimeout(2600);
    if (!(await pg.innerText('#panel')).includes('Works like')) errors.push('the panel of a part disappears when a run ends');
    await pg.click('[data-act="fail"]', { timeout: 3000 }).catch(() => errors.push('no Break it button after a run')); await pg.waitForTimeout(600); if (!await pg.locator('.nl.down').count()) errors.push('"Break it" does nothing after a run');
    await pg.click('[data-act="ov"]'); if (!await ran(pg, 'never finishes')) errors.push('the verdict is gone after looking at a part');
    // Script in the box stays text
    await pg.fill('#wl', '"</textarea><img src=x onerror=alert(1)>"'); await pg.click('#wr'); await ran(pg, 'Not yet');
    await pg.click('[data-p="recap"]'); await pg.click('[data-p="write"]'); await pg.waitForTimeout(400);
    if (await pg.locator('#pbody img').count()) errors.push('typed HTML ends up in the page');
  }
  await ctx.close();
  step(`lessons ${list.join(', ')}: empty, wrong, right`);
}));

await finish();
