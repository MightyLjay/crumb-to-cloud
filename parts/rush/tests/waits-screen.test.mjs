// The waiting times on the screen: the stats box, the picture of 100 visitors, and the example where the average looks fine.
import { open, errors, step, finish, hudOk, labelsOk, out } from './helpers.mjs';
import { join } from 'node:path';

const DESK = { viewport: { width: 1280, height: 800 } }, PHONE = { viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
const need = (ok, what) => { if (!ok) errors.push(what); };
const ms = t => /[\d.]+ ms/.test(t) ? parseFloat(t) : /[\d.]+ s/.test(t) ? parseFloat(t) * 1000 : NaN;
const box = pg => pg.evaluate(() => ['lat', '50', '95', '99'].map(i => document.getElementById('h-' + i).textContent)).then(a => a.map(ms));
// Heights of the 100 bars, as drawn.
const bars = pg => pg.evaluate(() => ['b', 'x'].flatMap(x => [...document.getElementById('wc-' + x).getAttribute('d').matchAll(/V([\d.]+)H/g)].map(m => 100 - m[1])));

async function example() {
  const { ctx, pg } = await open(DESK, '#tail', 'example'), run = async i => { await pg.click(`[data-ex="${i}"]`); await pg.waitForTimeout(5500); return box(pg); };
  const [avg, p50, , p99] = await box(pg); need(avg < 150 && p50 < 80 && p99 > 1500, `[example] average ${avg}, p50 ${p50}, p99 ${p99}`);
  const b = await bars(pg); need(b.length === 100 && b.every((v, i) => !i || v >= b[i - 1] - .1), `[example] ${b.length} bars, or not from fast to slow`); need(b[49] < 5 && b[98] > 20, '[example] the picture doesn’t show the slow ones');
  await pg.screenshot({ path: join(out, 'waits-example.png') });
  const more = await run(0); need(more[3] > 1500 && more[0] > 60, `[example] more servers fix it: ${more}`);
  const page = await run(1); need(page[3] < 300 && page[0] < 70, `[example] 20 orders at a time don’t fix it: ${page}`);
  const big = await run(2); need(big[0] > 220 && big[2] > 1500, `[example] many big customers don’t show in the average: ${big}`);
  need(big[0] > 250 && big[0] < 700, `[example] the text says the average triples and doesn’t look alarming, but it is ${big[0]} ms`);
  need(/pagination/.test(await pg.innerText('#pbody')) === false && await pg.locator('.exd').count() === 1, '[example] more than one explanation');
  need(await pg.evaluate(() => { const r = document.querySelector('.exd').getBoundingClientRect(), p = document.getElementById('panel').getBoundingClientRect(); return r.top >= p.top && r.bottom <= p.bottom + 1; }), '[example] the explanation is off the screen');
  // Nearly everyone fails: the panel says so, and the numbers follow within seconds.
  await pg.locator('.nl', { hasText: 'Short order lists' }).click(); await pg.click('[data-act="fail"]'); await pg.waitForTimeout(4200); const broken = await box(pg); need(broken[1] > 1000 && broken[0] > 1000, `[example] still the numbers from before it broke: ${broken}`);
  await pg.click('#h-w'); await pg.waitForTimeout(800); need(/average lies/.test(await pg.innerText('#pbody h2')) && /% got no answer/.test(await pg.innerText('#w-no')), '[example] the panel doesn’t say that visitors got no answer');
  // How much do the numbers move when nothing changes? Too fast is impossible to read.
  await pg.selectOption('#sc', 'web'); await pg.selectOption('#sc', 'tail'); await pg.waitForTimeout(3500);
  const seen = await pg.evaluate(() => new Promise(done => { const p = [], m = []; const i = setInterval(() => { p.push(document.getElementById('h-99').textContent); m.push(document.getElementById('wc-m').textContent); if (p.length === 100) { clearInterval(i); done([p, m]); } }, 100); }));
  const turns = l => l.filter((x, i) => i && x !== l[i - 1]).length; need(turns(seen[0]) <= 14, `[example] p99 changed ${turns(seen[0])} times in 10 s`); need(turns(seen[1]) <= 3, `[example] the scale changed ${turns(seen[1])} times in 10 s`);
  await ctx.close(); step(`the example: average ${avg} ms, p99 ${p99} ms; servers don’t help (${more[3]} ms), pages do (${page[3]} ms)`);
}

async function modes() {
  const { ctx, pg } = await open(DESK, '#lesson-6-change', 'modes'), title = () => pg.innerText('#pbody h2'), isOpen = async () => /How long do visitors wait/.test(await title());
  const before = await pg.innerText('#pbody');
  await pg.click('#h-w'); need(await isOpen(), '[modes] the box doesn’t open the explanation'); need(await pg.evaluate(() => document.activeElement.dataset.w === 'close'), '[modes] the focus isn’t on Back');
  const v = await pg.evaluate(() => [50, 95, 99].map(p => [document.getElementById('h-' + p).textContent, document.getElementById('w-' + p).textContent])); need(v.every(([a, b]) => a === b), '[modes] two different numbers: ' + JSON.stringify(v));
  const c = await pg.locator('.wc svg').boundingBox(); await pg.mouse.move(c.x + c.width * .5, c.y + 40); need(/^Visitor 5[01] of 100: /.test(await pg.innerText('#wc-t')), '[modes] no reading at a bar'); await pg.mouse.move(c.x, c.y - 200); need(await pg.locator('#wc-t').isHidden(), '[modes] the reading stays');
  await pg.keyboard.press('Tab'); await pg.keyboard.press('ArrowRight'); need(/^Visitor 5[12] of 100: /.test(await pg.innerText('#wc-t')), '[modes] the arrow keys don’t read a bar'); await pg.keyboard.press('Shift+Tab'); need(await pg.locator('#wc-t').isHidden(), '[modes] the reading stays after leaving it');
  await pg.keyboard.press('Enter'); need(await pg.innerText('#pbody') === before, '[modes] Back leads somewhere else'); need(await pg.evaluate(() => document.activeElement.id === 'h-w'), '[modes] the focus is lost');
  // A part, another lesson or another mode replaces the explanation.
  await pg.click('#h-w'); await pg.locator('.nl', { hasText: 'Database' }).click(); need(/Database/.test(await title()), '[modes] a part doesn’t open'); await pg.click('[data-act="ov"]'); need(await pg.innerText('#pbody') === before, '[modes] the lesson doesn’t come back');
  await pg.click('#h-w'); await pg.selectOption('#ls', '2'); await pg.click('[data-p="change"]'); await pg.waitForTimeout(500); need(!await isOpen(), '[modes] it stays open in the next lesson'); need(await pg.locator('#h-w').isHidden(), '[modes] waiting times in a lesson about something else');
  await pg.click('[data-m="build"]'); await pg.waitForTimeout(500); await pg.click('#h-w'); need(await isOpen(), '[modes] not in the builder'); await pg.click('[data-w="tail"]'); await pg.waitForTimeout(500); need(/average lies/.test(await title()) && /#tail$/.test(pg.url()), '[modes] the example doesn’t open');
  await pg.goBack(); await pg.waitForTimeout(500); need(await pg.innerText('#here') === 'Build', '[modes] back doesn’t lead to the builder');
  // During a test in the builder, and with nobody answered.
  await pg.selectOption('#bs', '4'); await pg.waitForTimeout(600); await pg.click('[data-b="test"]'); await pg.click('#h-w'); await pg.waitForTimeout(300); need(await isOpen(), '[modes] not during a test'); await pg.waitForFunction(() => true); await pg.click('[data-w="close"]'); need(await pg.locator('.goals').count() === 1, '[modes] the test is gone');
  await pg.selectOption('#bs', '1'); await pg.waitForTimeout(1500); await pg.click('#h-w'); await pg.waitForTimeout(400); need((await pg.innerText('#h-99')) === '–' && (await pg.innerText('#w-avg')) === '–' && !(await bars(pg)).length, '[modes] waiting times without an answer');
  await hudOk(pg, 'modes'); await ctx.close(); step('open and close in every mode, focus, reading a bar, during a test, with nobody answered');
}

// Broken servers: the average must come from the same visitors as p50, p95 and p99.
async function sums() {
  const { ctx, pg } = await open(DESK, '#lesson-4', 'sums'); await pg.click('[data-st="2"]'); await pg.locator('.nl', { hasText: 'Servers' }).click(); await pg.click('[data-act="fail"]'); await pg.waitForTimeout(4000); await pg.click('#h-w'); await pg.waitForTimeout(800);
  const [avg, p50, , p99] = await box(pg); need(avg <= p99 && avg >= p50 * .5, `[sums] average ${avg}, p50 ${p50}, p99 ${p99}`); need(/% got no answer/.test(await pg.innerText('#w-no')), '[sums] nothing about the visitors who got no answer');
  await ctx.close(); step(`with broken servers: average ${avg} ms, p99 ${p99} ms`);
}
// From a lesson to the example and back: the part, the finished task and the change are still there. A task can finish behind the panel.
async function there() {
  const { ctx, pg } = await open(DESK, '#lesson-6', 'there'), title = () => pg.innerText('#pbody h2'), state = () => pg.evaluate(() => [document.querySelector('[data-st][aria-current]').textContent, document.querySelectorAll('.task.ok').length, document.querySelector('.sw')?.getAttribute('aria-checked') ?? null, document.getElementById('v-rps')?.textContent ?? null]);
  await pg.click('[data-st="2"]'); await pg.click('.task [data-do]'); await pg.waitForSelector('.task.ok', { timeout: 8000 }); const was = await state();
  for (const back of [() => pg.click('#crumbs button'), () => pg.goBack(), () => pg.click('[data-m="learn"]')]) {
    await pg.click('#h-w'); await pg.click('[data-w="tail"]'); await pg.waitForTimeout(400); need(await pg.innerText('#crumbs') === '← Lesson 6', '[there] no way back to the lesson'); need(await pg.evaluate(() => document.activeElement.tagName === 'H2'), '[there] the focus isn’t on the title');
    await back(); await pg.waitForTimeout(500); need(JSON.stringify(await state()) === JSON.stringify(was), `[there] the lesson was ${was}, and now ${await state()}`);
  }
  await pg.evaluate(() => { location.hash = '#lesson-4-change'; }); await pg.waitForTimeout(500); await pg.click('.task [data-do]').catch(() => {}); await pg.click('#h-w'); await pg.click('#pbody summary'); await pg.waitForTimeout(3000);
  need(await pg.evaluate(() => document.activeElement.tagName === 'SUMMARY' && document.querySelector('#pbody details').open), '[there] the panel changed by itself'); await pg.click('[data-w="close"]'); need((await state())[1] > 0, '[there] the task didn’t finish behind the panel');
  await pg.selectOption('#ls', '4'); await pg.waitForTimeout(300); await pg.click('[data-m="explore"]'); await pg.waitForTimeout(400); need(!await pg.innerText('#crumbs'), '[there] a way back that nobody needs');
  // The same from your own system.
  await pg.click('[data-m="build"]'); await pg.click('[data-add="app"]'); const parts = await pg.locator('.nl').count(); await pg.click('#h-w'); await pg.click('[data-w="tail"]'); await pg.waitForTimeout(400); await pg.click('#crumbs button'); await pg.waitForTimeout(400); need(await pg.locator('.nl').count() === parts && await pg.innerText('#here') === 'Build', '[there] your system isn’t back');
  // And from one of the big systems, from the inside of a part, and when a lesson sent you there.
  for (const at of ['web', 'web/cache']) { await pg.evaluate(h => { location.hash = '#' + h; }, at); await pg.waitForTimeout(900); await pg.click('#h-w'); await pg.click('[data-w="tail"]'); await pg.waitForTimeout(600); need(/average lies/.test(await title()) && /#tail$/.test(pg.url()), `[there] the example doesn’t open from ${at}`); need(!await pg.innerText('#crumbs'), `[there] a way back to a lesson nobody came from (${at})`); }
  await pg.goto(pg.url().replace(/#.*/, '#lesson-1-recap')); await pg.reload(); await pg.waitForTimeout(700); await pg.evaluate(() => { document.querySelector('[data-full]').closest('details').open = true; }); await pg.click('[data-full]'); await pg.waitForTimeout(600); await pg.click('#h-w'); await pg.click('[data-w="tail"]'); await pg.waitForTimeout(600); need(/average lies/.test(await title()) && await pg.innerText('#crumbs') === '← Lesson 1', '[there] the way back to the lesson got lost on the way');
  await pg.goBack(); await pg.waitForTimeout(700); need(/#web$/.test(pg.url()) && await pg.innerText('#crumbs') === '← Lesson 1', '[there] Back loses the way back to the lesson'); await pg.click('#crumbs button'); await pg.waitForTimeout(500); need(/#lesson-1-recap$/.test(pg.url()), `[there] the way back leads to ${pg.url().replace(/.*#/, '#')}`);
  await ctx.close(); step('from a lesson to the example and back');
}

async function small(name, opts, hash) {
  const { ctx, pg } = await open(opts, hash, name), isOpen = async () => /How long do visitors wait/.test(await pg.innerText('#pbody h2')); await labelsOk(pg, name); await pg.click('#h-w'); await pg.waitForTimeout(700);
  const bad = await pg.evaluate(() => { const p = document.getElementById('panel'), r = [...document.querySelectorAll('.wd div,.wc,#pbody .btn')].filter(e => { const b = e.getBoundingClientRect(); return b.left < 0 || b.right > innerWidth + 1; }).map(e => e.textContent.slice(0, 20)); if (p.scrollWidth > p.clientWidth + 1) r.push('the panel scrolls sideways'); const l = [...document.querySelectorAll('.wc>i')].map(e => e.getBoundingClientRect()); if (l.some((a, i) => i && a.left < l[i - 1].right)) r.push('p95 and p99 touch'); return r; });
  if (bad.length) errors.push(`[${name}] ${bad.join(', ')}`); await pg.screenshot({ path: join(out, `waits-${name}.png`) });
  // A finger on the bars, then somewhere else.
  await pg.locator('.wc').scrollIntoViewIfNeeded(); const c = await pg.locator('.wc svg').boundingBox(); await pg.touchscreen.tap(c.x + c.width * .3, c.y + 60); await pg.waitForTimeout(80); need(/^Visitor (29|30|31|32) of 100: /.test(await pg.innerText('#wc-t')), `[${name}] a tap reads “${await pg.innerText('#wc-t')}”`);
  // Closing the sheet closes the explanation too, and the box opens it again with one tap.
  if (await pg.locator('#pclose').isVisible()) {
    await pg.click('#pclose'); need(await pg.getAttribute('#h-w', 'aria-expanded') === 'false', `[${name}] still marked as open`); await pg.waitForTimeout(400); await pg.click('#guide'); need(!await isOpen(), `[${name}] Guide opens the waiting times`);
    await pg.click('#pclose'); await pg.waitForTimeout(400); await pg.click('#h-w'); await pg.waitForTimeout(400); need(await isOpen() && await pg.locator('#pclose').isVisible(), `[${name}] the box needs a second tap`);
  }
  await pg.click('[data-w="close"]'); await ctx.close();
}
// A visitor who wants less motion starts paused: the picture says what to do, and the box has numbers after pressing play.
async function calm() { const { ctx, pg } = await open({ ...DESK, reducedMotion: 'reduce' }, '#tail', 'calm'); need(/Press play/.test(await pg.innerText('#wc-e')) && (await pg.innerText('#h-lat')) === '–', '[calm] an empty picture without a word'); await pg.click('#play'); await pg.waitForTimeout(1200); need((await box(pg)).every(v => v > 0), '[calm] no numbers'); await ctx.close(); step('reduced motion'); }

const go = f => f().catch(e => errors.push(e.message.split('\n').slice(0, 3).join(' ')));
// Three at a time.
const jobs = [example, modes, there, sums, calm, () => small('phone', PHONE, '#web'), () => small('360-dark', { ...PHONE, viewport: { width: 360, height: 640 }, colorScheme: 'dark' }, '#lesson-6-change'), () => small('build', PHONE, '#build-5')];
const hand = async () => { while (jobs.length) await go(jobs.shift()); };
await Promise.all([hand(), hand(), hand()]);
step('phones');
await finish();
