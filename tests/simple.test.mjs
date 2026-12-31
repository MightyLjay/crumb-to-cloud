// Code, Change, Write and Recap in the simple view: one line of code, one sentence and one thing to press at a time. Every sentence is short, fits, and says what the model does;
// every task can be finished with what is on the card; the missing line works; Back, a reload and Details keep your place.
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { open, inside, labelsOk, errors, step, finish, browser, out } from './helpers.mjs';
import { join } from 'node:path';

const no = (tag, m) => errors.push(`[${tag}] ${m}`);
const url = inside('simple' + (process.env.ONLY || '')), file = fileURLToPath(url);
writeFileSync(file, readFileSync(file, 'utf8').replace('window.lab={', 'window.lab={data:{SIMPLE,LESSONS,LANGS,WRITE},get port(){return port},coins,watch:dt=>checkTasks(dt),lineFor:i=>lessonLine(i)||SIMPLE.nine,get lang(){return lang},'));
const touch = { hasTouch: true, isMobile: true };
const VIEWS = {
  phone: { viewport: { width: 390, height: 844 }, ...touch }, small: { viewport: { width: 360, height: 640 }, ...touch }, side: { viewport: { width: 844, height: 390 }, ...touch }, low: { viewport: { width: 734, height: 310 }, ...touch },
  bars: { viewport: { width: 393, height: 659 }, ...touch }, mini: { viewport: { width: 375, height: 553 }, ...touch }, desk: { viewport: { width: 1440, height: 900 } }, laptop: { viewport: { width: 1180, height: 700 } }, tablet: { viewport: { width: 768, height: 1024 }, ...touch },
};
// How much of the screen the picture gets at least: following and changing the code, the recap, and typing a line.
const LEAST = { phone: [.81, .73, .64], bars: [.75, .69, .54], mini: [.72, .65, .48], small: [.74, .65, .53], side: [.72, .64, .5], low: [.6, .53, .4], desk: [.84, .8, .78], laptop: [.79, .74, .7], tablet: [.83, .8, .74] };

// What must be true in the model: 'lesson.task' when a task starts, with ! after its button if there's more to do, and with + when it's done.
const WANT = {
  '1.1': 'ok>.99&&u.db<.75', '1.1+': 'ok<.9&&u.db>1&&u.app<1', '1.2': 'ok>.99&&u.db<.75', '1.2+': 'ok<.9&&u.app>1&&u.db<1',
  '2.1': 'ok>.99&&!down("b")', '2.1+': 'ok>.99&&down("b")', '2.2': 'ok>.99&&down("b")', '2.2+': 'ok<.8&&down("b")', '2.3': 'ok>.99&&!down("b")', '2.3!': 'ok<.95&&u.a>1&&!N.d', '2.3+': 'ok>.99&&!!N.d&&u.a<=1',
  '3.1': 'ok>.99&&u.db<1', '3.1+': 'ok<.97&&u.db>1', '3.2': 'ok>.99&&!N.cache.note', '3.2+': 'ok>.99&&/old/.test(N.cache.note)', '3.3': 'ok>.99&&!down("cache")', '3.3+': 'down("cache")&&u.db>1&&ok<.9',
  '4.1': 'avg<60', '4.1+': 'avg>120', '4.2': 'avg<60', '4.2+': 'avg<60', '5.1': 'ok<.95&&u.rep>1&&u.db<1', '5.1+': 'ok>.99&&u.rep<=1', '5.2': 'ok>.99', '5.2+': 'ok<.95&&u.db>1&&u.rep<1', '5.3': 'ok>.99', '5.3+': 'ok>.99',
  '6.1': 'avg<150&&ok>.99', '6.1+': 'avg>700', '6.2': 'avg<150&&ok>.99&&!down("wk")', '6.2+': 'avg<150&&ok>.99&&down("wk")&&N.q.bl>400', '7.1': 'ok<.7&&u.app>1', '7.1+': 'ok<.7&&u.app>1', '7.2': 'ok<.7&&u.app>1', '7.2+': 'ok>.99',
  '8.1': 'ok>.99', '8.1+': 'ok>.99', '8.2': 'ok>.99', '8.2+': 'u.a>1&&u.b<.6&&u.c<.6', '9.1': 'ok>.99', '9.1!': 'ok<.9&&u.app>1', '9.1+': 'ok>.99', '9.2': 'ok>.99', '9.2!': 'ok<.9', '9.2+': 'ok>.99', '9.3': 'ok>.99&&avg>=80', '9.3+': 'ok>.99&&avg<80', '9.4': 'ok>.99', '9.4!': 'N.app.n<k.srv', '9.4+': 'ok>.99&&N.app.n<k.srv', '9.5': 'ok>.99&&window.lab.coins(k)>130', '9.5+': 'ok>.99&&avg<80&&window.lab.coins(k)<=130',
  '10.1': 'ok>.99', '10.1+': 'ok<.7&&!N.store', '10.2': 'ok>.99&&!!N.store', '10.2+': 'ok>.99&&down("a")', '10.3': 'ok>.99&&!down("a")', '10.3+': 'ok<.1&&down("store")',
  '11.1': 'ok>.99', '11.1+': 'ok<.9&&u.tbl>1', '11.2': 'ok<.9&&u.tbl>1', '11.2+': 'ok>.99&&!k.ix', '11.3': 'ok>.99&&k.ix', '11.3+': 'u.tbl>1&&ok<.95', '12.1': 'ok>.99', '12.1+': 'ok<.5', '12.2': 'ok>.99', '12.2+': 'ok<.8', '12.3': 'ok>.99', '12.3+': 'ok<.5',
};
const FACTS = 'const s=window.lab.cur,k=window.lab.ls.k,N=s.N,ok=1-s.err,avg=s.avg,u=Object.fromEntries(s.nodes.map(n=>[n.id,n.util])),down=id=>N[id].down;';

// On every screen: nothing scrolls or sticks out, the picture has its room, the sentence is short and in full view, and every part is in the picture, clear of the buttons and the code.
const LOOK = least => {
  const o = [], W = innerWidth, H = innerHeight, q = s => document.querySelector(s), box = e => e.getBoundingClientRect(), card = box(q('#panel')), t = q('#pbody h2'), r = box(t), txt = t.innerText;
  if (!document.body.classList.contains('calm')) return ['this isn’t the simple view'];
  { const s = q('#lg'); if (s.offsetWidth) { const c = document.createElement('canvas').getContext('2d'), st = getComputedStyle(s); c.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; const need = c.measureText(s.selectedOptions[0].text).width + parseFloat(st.paddingLeft) + 22; if (need > s.offsetWidth) o.push(`the language “${s.selectedOptions[0].text}” is cut off: ${Math.round(need)} px in ${s.offsetWidth}`); } }
  if (document.documentElement.scrollWidth > W || q('#panel').scrollHeight > q('#panel').clientHeight + 1) o.push('something scrolls');
  const share = 1 - card.width * card.height / (W * H); if (share < least) o.push(`the picture gets ${Math.round(share * 100)}% of the screen`);
  if (card.bottom > H + 1 || card.right > W + 1) o.push('the card sticks out');
  const c = document.createRange(); c.selectNodeContents(t); const b = c.getBoundingClientRect(); if (b.top < r.top - 3 || b.bottom > r.bottom + 3 || b.right > r.right + 1) o.push(`“${txt}” doesn’t fit`);
  if (/\*\*|undefined|NaN|`|\{L\}/.test(txt)) o.push(`“${txt}” isn’t finished`);
  for (const b of document.querySelectorAll('#pbody button, #pbody input, #pbody textarea, #top button, #top select')) {
    const c = box(b); if (!c.width) continue; const slides = b.closest('.tray');
    if (!slides && (c.left < -1 || c.right > W + 1) || c.bottom > H + 1 || b.scrollWidth > b.clientWidth + 1 && b.tagName === 'BUTTON') o.push(`“${b.innerText || b.id || b.name}” sticks out`); if (c.height < 43.5 || c.width < 43.5) o.push(`“${b.innerText || b.id}” is only ${Math.round(c.width)} × ${Math.round(c.height)} px`);
  }
  const top = [...document.querySelectorAll('#top > *, #meter')].map(e => [e.id, box(e)]).filter(([, b]) => b.width > 2); top.forEach(([a, x], i) => { for (const [d, y] of top.slice(i + 1)) if (x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom) o.push(`#${a} lies over #${d}`); });
  const { cur, cam, THREE } = window.lab, s = box(q('#stage')), strip = box(q('#strip'));
  if (strip.width && (strip.left < 4 || strip.right > W - 4 || q('#strip').scrollWidth > q('#strip').clientWidth + 1 || strip.height > s.height * .42)) o.push(`the code is too big: ${Math.round(strip.width)} × ${Math.round(strip.height)}`);
  for (const e of document.querySelectorAll('.nl')) { const b = box(e); if (e.style.visibility !== 'hidden' && e.style.opacity !== '0' && (b.top < s.top - 1 || b.left < -1 || b.right > W + 1 || b.bottom > s.bottom + 1)) o.push(`the name “${e.innerText.replace(/\n/g, ' ')}” sticks out of the picture`); }
  for (const n of cur.nodes) { const at = y => { const v = new THREE.Vector3(n.d.x, y, n.d.z).project(cam); return [s.left + (v.x + 1) / 2 * s.width, s.top + (1 - v.y) / 2 * s.height]; }, [x, y0] = at(n.v.top), [, y1] = at(0); if (x < 6 || x > W - 6 || y0 < 0 || y1 > s.bottom + 2) o.push(`${n.name} is out of the picture`); else { const m = (y0 + y1) / 2; for (const [id, b] of [...top, ['strip', strip]]) if (b.width && x > b.left && x < b.right && m > b.top && m < b.bottom) o.push(`${n.name} is behind #${id}`); } }
  return o;
};
const still = pg => pg.evaluate(() => new Promise(done => { let was = '', n = 0; const end = performance.now() + 4000, f = () => { const now = window.lab.cam.position.toArray().join() + document.getElementById('panel').offsetHeight; n = now === was ? n + 1 : 0; was = now; n > 5 || performance.now() > end ? done() : requestAnimationFrame(f); }; f(); }));
const go = async (pg, i, part) => { await pg.evaluate(h => { location.hash = h; }, `lesson-${i}-${part}`); await pg.waitForTimeout(350); };
const line = pg => pg.innerText('#pbody h2'), sheets = {};
let cards = 0, said = 0;

// Plays the four parts of a lesson by pressing what is on the card. deep: checks what the model does, instead of the picture.
async function play(pg, name, i, deep) {
  const least = LEAST[name], seen = async (tag, kind) => {
    cards++; if (deep) return; await still(pg); await labelsOk(pg, `${name} ${tag}`); for (const m of await pg.evaluate(LOOK, least[kind])) no(`${name} ${tag}`, m);
    if (process.env.SHEET) (sheets[name] = sheets[name] || []).push([tag, (await pg.screenshot({ type: 'jpeg', quality: 75 })).toString('base64')]);
  };
  const claim = async key => { if (!deep || !WANT[key]) return; said++; const r = await pg.evaluate(`(()=>{const {tick}=window.lab;for(let i=0;i<${key.endsWith('+') ? 30 : 90};i++)tick(window.lab.cur,.1);${FACTS}return [!!(${WANT[key]}),'answered '+ok.toFixed(2)+', wait '+Math.round(avg)+' ms, full: '+s.nodes.filter(n=>n.util>1).map(n=>n.id)]})()`); if (!r[0]) no(`task ${key}`, `“${await line(pg)}” But: ${r[1]}`); };
  const press = async sel => { if (deep) await pg.evaluate(s => { const e = document.querySelector(s); if (!e || e.disabled) throw new Error('nothing to press: ' + s); e.click(); }, sel); else await pg.click(sel); await pg.waitForTimeout(deep ? 60 : 380); };
  if (i !== 9) {
    await go(pg, i, 'code'); const n = await pg.evaluate(i => window.lab.data.SIMPLE.steps[i - 1].length, i);
    for (let j = 1; j <= n; j++) { if (!deep || j === 1) await pg.waitForTimeout(deep ? 60 : 350); await seen(`code ${i}.${j}`, 0); if (await pg.evaluate(() => window.lab.ls.step) !== j - 1) no(name, `code ${i}: step ${j} isn’t there`); await press('[data-nv="1"]'); }
  } else await go(pg, i, 'change');
  if (!/change/.test(await pg.evaluate(() => window.lab.ls.kind))) { no(name, `lesson ${i}: the code doesn’t lead to the tasks`); return; }
  const n = await pg.evaluate(i => window.lab.data.SIMPLE.tasks[i - 1].length, i);
  for (let j = 1; j <= n; j++) {
    const key = `${i}.${j}`; if (await pg.evaluate(() => window.lab.ls.q) !== j - 1) { no(name, `lesson ${i}: task ${j} doesn’t come up`); return; }
    await claim(key); await seen(`task ${key}`, 0); if (await pg.locator('[data-nv="1"]').count()) no(`task ${key}`, 'you can go on before you did anything');
    if (await pg.locator('[data-do1]').count()) { await press('[data-do1]'); if (await pg.locator('[data-op],[data-kt]').count()) { await claim(key + '!'); await seen(`task ${key}, then`, 0); } }
    if (await pg.locator('.ask').count()) { await pg.fill('.ask input', 'Ana'); await press('.ask button'); await seen(`task ${key}, then`, 0); }
    if (await pg.locator('[data-kt]').count()) await press('[data-dj]');
    // Press the choices one after another until one of them does it.
    const done = secs => deep ? pg.evaluate(secs => { const L = window.lab; for (let t = 0; t < secs * 10 && !L.ls.ok; t++) { L.tick(L.cur, .1); L.watch(.1); } return L.ls.ok; }, secs) : pg.waitForFunction(() => window.lab.ls.ok, null, { timeout: secs * 1000 }).then(() => true, () => false);
    const all = await pg.evaluate(() => [...document.querySelectorAll('.op[aria-pressed=false]')].map(e => e.dataset.f)); let ok = !all.length && await done(25); // a pile of parcels takes a while
    for (const secs of deep ? [12] : [3.4, 15]) for (const f of all) { if (ok || await pg.evaluate(() => window.lab.ls.ok)) { ok = true; break; } if (deep) await press(`[data-f="${f}"]`); else await pg.locator(`[data-f="${f}"]`).click({ timeout: 2500 }).catch(() => {}); ok = await done(secs); } // the second round is for a busy computer, where the task can also be done just before the press
    if (!ok) { no(`${name} task ${key}`, `can’t be done with what is on the card: “${await line(pg)}”`); return; }
    await pg.waitForTimeout(80); await claim(key + '+'); await seen(`task ${key}, done`, 0); if (!deep) await pg.waitForTimeout(150); await press('[data-nv="1"]');
  }
  if (await pg.evaluate(() => window.lab.ls.kind) !== 'write') { no(name, `lesson ${i}: the tasks don’t lead to the line`); return; }
  await pg.waitForFunction(() => window.lab.ls.w && !window.lab.ls.w.busy, null, { timeout: 9000 }); await seen(`write ${i}`, 2);
  const run = async t => { await pg.fill('#wl', t); await press('#wr'); await pg.waitForFunction(() => !window.lab.ls.w.busy, null, { timeout: 9000 }); await pg.waitForTimeout(120); };
  if (deep) {
    const ask = await line(pg); for (let k = 0; k < 4; k++) { await press('[data-hint]'); if (await line(pg) === ask) no(`write ${i}`, `hint ${k + 1} doesn’t show`); }
    const said = await line(pg), right = await pg.evaluate(i => window.lab.lineFor(i - 1), i); if (said.replace(/\s/g, '') !== `Typethis:${right}`.replace(/\s/g, '')) no(`write ${i}`, `the answer shows as “${said}”`);
    await run(''); if (!/no line yet/.test(await line(pg))) no(`write ${i}`, 'an empty line isn’t mentioned'); await run('let x = 1;'); if (/It works|Type this|no line yet/.test(await line(pg)) || !await pg.isVisible('#wr') || await pg.isVisible('#wn')) no(`write ${i}`, `a wrong line gives “${await line(pg)}”`);
  } else { await run('let x = 1;'); await seen(`write ${i}, wrong`, 2); }
  await run(await pg.evaluate(i => window.lab.lineFor(i - 1), i)); if (!/^It works!/.test(await line(pg)) || !await pg.isVisible('#wn')) { no(`write ${i}`, `the right line gives “${await line(pg)}”`); return; }
  await seen(`write ${i}, right`, 2); if (await pg.evaluate(() => window.lab.cur.err) > .02 && deep) { await pg.evaluate(() => { for (let k = 0; k < 150; k++) window.lab.tick(window.lab.cur, .1); }); const e = await pg.evaluate(() => window.lab.cur.err); if (e > .02) no(`write ${i}`, `the line works, but ${Math.round(e * 100)}% get no answer`); }
  await press('#wn'); if (await pg.evaluate(() => window.lab.ls.kind) !== 'recap') { no(name, `lesson ${i}: the line doesn’t lead to the recap`); return; }
  await seen(`recap ${i}`, 1); const words = await pg.locator('[data-wd]').count(); if (words < 3) no(`recap ${i}`, 'no words');
  for (let k = 0; k < words; k++) { if (!deep && k > 2 && name !== 'bars') continue; await press(`[data-wd="${k}"]`); await seen(`recap ${i}, word ${k}`, 1); }
}

// The sentences themselves: one for everything, short, and without words that belong to one language.
async function texts(pg) {
  for (const m of await pg.evaluate(() => {
    const { SIMPLE: S, LESSONS, LANGS, WRITE } = window.lab.data, o = [], words = t => t.replace(/[*`]/g, '').split(/\s+/).length;
    LESSONS.forEach((l, i) => {
      if (!l.parts && (S.steps[i] || []).length !== l.steps.length) o.push(`lesson ${i + 1}: ${(S.steps[i] || []).length} sentences for ${l.steps.length} steps`); if (S.tasks[i].length !== l.tasks.length) o.push(`lesson ${i + 1}: ${S.tasks[i].length} of ${l.tasks.length} tasks`);
      const all = [...S.steps[i] || [], ...S.tasks[i].flatMap(t => [typeof t.say === 'function' ? t.say(l.k) : t.say, t.then, t.more && t.more.say]), S.write[i]].filter(Boolean); for (const t of all) if (words(t) > 18) o.push(`“${t}” has ${words(t)} words`);
      for (const t of S.steps[i] || []) for (const id in LANGS) for (const w of ['try', 'catch', 'await', 'fetch', 'turn ', 'signal']) if (t.includes('`' + w)) o.push(`“${t}” isn’t true in ${id}`);
      for (const t of S.tasks[i]) for (const x of [t, t.more || {}]) if (x.use && !l.knobs.some(k => k.id === x.use)) o.push(`no knob ${x.use} in lesson ${i + 1}`);
      if (!WRITE[i]) o.push(`no line to write in lesson ${i + 1}`);
    }); return o;
  })) no('texts', m);
}

// The line of code in all ten languages.
async function langs(name) {
  const { ctx, pg } = await open({ ...VIEWS[name], simple: true }, '#lesson-1-code', name, null, url); let n = 0;
  for (const id of await pg.evaluate(() => Object.keys(window.lab.data.LANGS))) {
    await pg.selectOption('#lg', id); if (await pg.evaluate(() => window.lab.lang) !== id) no(name, `${id} can’t be picked`);
    for (let i = 1; i <= 12; i++) if (i !== 9) {
      await pg.evaluate(h => { location.hash = h; }, `lesson-${i}-code`); await pg.waitForTimeout(60);
      const bad = await pg.evaluate(async ({ i, id }) => {
        const o = [], L = window.lab, s = document.getElementById('strip'), st = document.getElementById('stage').getBoundingClientRect(), frame = () => new Promise(requestAnimationFrame);
        for (let j = 0; j < L.data.LESSONS[i - 1].steps.length; j++) {
          await frame(); const r = s.getBoundingClientRect(), want = (L.data.LANGS[id].code[i - 1]({ ...L.data.LESSONS[i - 1].k }).split('\n').some(l => new RegExp(` ¤(.* )?${j + 1}( |$)`).test(l)));
          if (want !== !!s.querySelector('pre')) o.push(`${id} ${i}.${j + 1}: ${want ? 'no code' : 'code out of nowhere'}`); if (r.width && (r.left < 4 || r.right > innerWidth - 4 || s.scrollWidth > s.clientWidth + 1 || r.height > st.height * (innerWidth < 500 ? .36 : .3))) o.push(`${id} ${i}.${j + 1}: ${Math.round(r.width)} × ${Math.round(r.height)} px of code`);
          if (/¤|undefined/.test(s.textContent)) o.push(`${id} ${i}.${j + 1}: “${s.textContent}”`); document.querySelector('[data-nv="1"]').click();
        }
        return o;
      }, { i, id }); n++; for (const m of bad) no(name, m);
    }
  }
  await ctx.close(); step(`${name}: ${n} listings, line by line, in ten languages`);
}

// Back, a reload, Details, the keyboard, reduced motion, and tapping the part a button is about.
async function ways() {
  { const { ctx, pg } = await open({ ...VIEWS.desk, simple: true }, '#lesson-2-change', 'back', null, url), q = () => pg.evaluate(() => { const l = window.lab.ls; return [l.i, l.kind, l.q, l.ok, l.hit, l.step].join(); }), press = async s => { await pg.click(s); await pg.waitForTimeout(420); };
    await press('[data-do1]'); await pg.waitForFunction(() => window.lab.ls.ok); await press('[data-nv="1"]'); if (await q() !== '1,change,1,false,false,0') no('back', `the second task: ${await q()}`);
    await pg.reload(); await pg.waitForTimeout(1300); if (await q() !== '1,change,1,false,false,0' || !await pg.evaluate(() => window.lab.cur.N.b.down)) no('back', `after a reload: ${await q()}, and server B ${await pg.evaluate(() => window.lab.cur.N.b.down) ? 'is' : 'isn’t'} broken`);
    await press('[data-op="0"]'); await pg.waitForFunction(() => window.lab.ls.ok); await press('[data-nv="-1"]'); if (await q() !== '1,change,1,false,false,0') no('back', `Back doesn’t take back what you did: ${await q()}`); await press('[data-nv="-1"]'); if (await q() !== '1,change,0,false,false,0') no('back', `Back doesn’t lead to the first task: ${await q()}`);
    await press('[data-nv="-1"]'); if (!/^1,code,.*,8$/.test(await q())) no('back', `Back doesn’t lead to the last step of the code: ${await q()}`); await press('[data-nv="1"]'); await go(pg, 2, 'write'); await press('[data-nv="-1"]'); if (!/^1,change,2/.test(await q())) no('back', `Back from the line leads to ${await q()}`);
    // The view with details has the same place, and gives it back.
    await press('#more'); if (!await pg.isVisible('.task') || !await pg.isVisible('#dock')) no('details', 'Details shows no details'); await press('#more'); if (!/^1,change,2/.test(await q())) no('details', `back in the simple view: ${await q()}`);
    await go(pg, 2, 'code'); await press('[data-nv="1"]'); await press('#more'); if (await pg.locator('#pbody .cl.on').count() < 1 || await pg.isVisible('#strip')) no('details', 'the listing isn’t there'); await press('#more'); if (!await pg.isVisible('#strip') || !/^1,code,.*,1$/.test(await q())) no('details', `the step got lost: ${await q()}`);
    await pg.evaluate(() => { location.hash = '#web'; }); await pg.waitForTimeout(500); if (await pg.isVisible('#strip') || await pg.isVisible('#lg')) no('back', 'the code is still there in Explore'); await ctx.close(); }
  { const { ctx, pg } = await open({ ...VIEWS.desk, simple: true }, '#lesson-1-code', 'keys', null, url), at = () => pg.evaluate(() => { const e = document.activeElement; return e === document.body ? 'nothing' : e.id || e.dataset.f || e.tagName; });
    await pg.focus('[data-f="next"]'); for (let i = 0; i < 7; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); if (await at() === 'nothing') no('keys', `the focus is lost at step ${i + 2}`); } if (await pg.evaluate(() => window.lab.ls.kind) !== 'change') no('keys', 'Enter doesn’t lead to the tasks');
    await pg.focus('[data-op="1"]'); await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.lab.ls.ok, null, { timeout: 9000 }); await pg.waitForTimeout(100); if (await at() !== 'next') no('keys', `after a choice, the focus is on ${await at()}`); await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(400); await pg.keyboard.press('ArrowRight'); await pg.waitForFunction(() => window.lab.ls.ok, null, { timeout: 9000 }); await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(900);
    if (await at() !== 'wl') no('keys', `in Write, the focus is on ${await at()}`); await pg.keyboard.type('const product = await db.find(id);'); await pg.keyboard.press('Enter'); await pg.waitForSelector('#wn:not([hidden])', { timeout: 9000 }); await pg.keyboard.press('Tab'); await pg.keyboard.press('Tab'); if (await at() !== 'wn') no('keys', `Tab after a right line leads to ${await at()}`); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); if (await pg.evaluate(() => window.lab.ls.kind) !== 'recap' || await at() === 'nothing') no('keys', `the recap: ${await at()}`);
    await ctx.close(); }
  // A slow computer: the clock goes on while the model stands still, so nothing is red yet. That is no success.
  { const { ctx, pg } = await open({ ...VIEWS.desk, simple: true }, '#lesson-9-change', 'slow', null, url); await pg.waitForTimeout(400); const early = await pg.evaluate(() => { document.querySelector('[data-do1]').click(); const L = window.lab; for (let i = 0; i < 40; i++) L.watch(.25); const a = L.ls.ok; for (let i = 0; i < 40; i++) { L.tick(L.cur, .1); L.watch(.1); } return [a, L.ls.ok, L.cur.err > .05]; }); if (early.join() !== 'false,false,true') no('slow', `one server and a crowd: done too early? ${early}`); await ctx.close(); }
  { const { ctx, pg } = await open({ ...VIEWS.bars, simple: true }, '#lesson-2-change', 'tap', null, url); await pg.locator('.nl', { hasText: 'Server B' }).tap(); await pg.waitForTimeout(300); if (!await pg.evaluate(() => window.lab.cur.N.b.down)) no('tap', 'a tap on the green part doesn’t do what the button does');
    await pg.locator('.nl', { hasText: 'Server A' }).tap(); await pg.waitForTimeout(300); if (!await pg.locator('.who').count()) no('tap', 'a tapped part has no card'); if (await pg.isVisible('#strip')) no('tap', 'the code stays in the way of a tapped part'); await pg.click('[data-f="a-go"]'); if (!await pg.locator('.seg').count()) no('tap', 'no way back to the lesson');
    // Lesson 9: a part that can't be added yet says why, and a part on the floor can be taken away.
    await go(pg, 9, 'change'); await pg.click('[data-do1]'); await pg.waitForTimeout(450); await pg.click('[data-kt="srv"]'); await pg.waitForTimeout(200); if (!/load balancer/.test(await line(pg))) no('own shop', `a second server without a load balancer: “${await line(pg)}”`); for (const id of ['lb', 'srv', 'cache']) { await pg.waitForTimeout(400); await pg.click(`[data-kt="${id}"]`); }
    await pg.waitForTimeout(700); const knobs = () => pg.evaluate(() => { const k = window.lab.ls.k; return [k.srv, k.lb, k.cache].join(); }); if (await knobs() !== '2,1,1') no('own shop', `after adding three parts: ${await knobs()}`); await pg.evaluate(() => window.lab.pick('cache')); await pg.click('[data-tk]'); await pg.waitForTimeout(300); if (await knobs() !== '2,1,0' || !await pg.locator('.seg').count()) no('own shop', `after taking the cache away: ${await knobs()}`);
    await pg.evaluate(() => window.lab.pick('app')); await pg.click('[data-tk="1"]'); await pg.waitForTimeout(400); if (await knobs() !== '3,1,0' || !await pg.locator('.who').count()) no('own shop', `one more server: ${await knobs()}`); await ctx.close(); }
  { const { ctx, pg } = await open({ ...VIEWS.desk, simple: true, reducedMotion: 'reduce' }, '#lesson-3-change', 'reduced motion', null, url); await pg.click('[data-op="0"]'); if (!await pg.waitForFunction(() => window.lab.ls.ok, null, { timeout: 9000 }).then(() => true, () => false)) no('reduced motion', 'a task can’t be done'); if (await pg.evaluate(() => document.getAnimations().length)) no('reduced motion', 'something moves by itself'); await ctx.close(); }
  step('Back, reload, Details, keyboard, taps, the own shop and reduced motion');
}

// A narrow and low window: an upright phone beside its keyboard, or with two apps on the screen. Buttons hold their words, the card leaves room for the picture and the menu, and the model is in the picture.
async function tight(w, h) {
  const { ctx, pg } = await open({ viewport: { width: w, height: h }, ...touch, simple: true }, '#lesson-1', 'tight' + h, null, url), tag = `${w}×${h}`; let n = 0;
  const look = async k => { n++; await still(pg); for (const m of await pg.evaluate(typing => { const o = [], box = e => e.getBoundingClientRect(), card = box(document.getElementById('panel')), menu = box(document.getElementById('menu')), s = box(document.getElementById('gl')), { cur, cam, THREE } = window.lab;
      for (const e of document.querySelectorAll('#pbody .nv .btn')) { const r = box(e), g = document.createRange(), t = e.innerText.trim() || e.getAttribute('aria-label'); if (!r.width) continue; g.selectNodeContents(e); const q = box(g); if (q.left < r.left + 1 || q.right > r.right - 1) o.push(`“${t}” sticks out of its button`); if (!e.matches('.pk') && q.height > parseFloat(getComputedStyle(e).fontSize) * 1.9) o.push(`“${t}” is on two lines`); if (r.right > innerWidth || r.bottom > innerHeight + 1) o.push(`“${t}” is off the screen`); }
      if (card.height > innerHeight * (typing ? .83 : innerHeight < 320 ? .62 : .55)) o.push(`the card takes ${Math.round(card.height / innerHeight * 100)}% of the screen`); if (card.top < menu.bottom - 6) o.push('the card lies over the menu button');
      const g = document.createRange(), t = document.querySelector('#pbody h2'); g.selectNodeContents(t); if (box(g).height > parseFloat(getComputedStyle(t).lineHeight) * 4.2) o.push(`“${t.innerText}” is ${Math.round(box(g).height)} px high`);
      if (card.top > 70) for (const p of cur.nodes) { const v = new THREE.Vector3(p.d.x, p.v.top / 2, p.d.z).project(cam), x = s.left + (v.x + 1) / 2 * s.width, y = s.top + (1 - v.y) / 2 * s.height; if (x < 0 || x > innerWidth || y < 0 || y > card.top + 4) o.push(`${p.name} is out of the picture`); }
      return o; }, k.endsWith('write'))) no(tag, `${k}: ${m}`); };
  for (let i = 1; i <= 12; i++) for (const p of ['', '-change', '-write', '-recap']) { await pg.evaluate(h => { location.hash = h; }, `lesson-${i}${p}`); await pg.waitForTimeout(200); await look(i + p); }
  await ctx.close(); step(`${tag}: ${n} cards fit in a narrow, low window`);
}
// The view with details in such a window: the model above the words, not beside them, and buttons that hold their words. In wider ones too, no name is cut off and no word sticks out.
async function tightDetails(w, h, pick) {
  const { ctx, pg } = await open({ viewport: { width: w, height: h }, ...touch }, '#lesson-1-code', 'details' + h, null, url), tag = `${w}×${h} with details`; let n = 0;
  for (const k of [...Array.from({ length: 12 }, (_, i) => ['code', 'change', 'write', 'recap'].map(p => `lesson-${i + 1}-${p}`)).flat().filter(k => k !== 'lesson-9-code'), 'build', 'build-3', 'web', 'tail', 'chat', 'web/db'].filter(k => !pick || pick.test(k))) {
    await pg.evaluate(k => { location.hash = k; }, k); await pg.waitForTimeout(200); await still(pg); n++;
    const look = () => pg.evaluate(() => { const o = [], box = e => e.getBoundingClientRect(), card = box(document.getElementById('panel')), s = box(document.getElementById('gl')), { cur, cam, THREE } = window.lab; if (document.body.classList.contains('calm')) return ['this is the simple view'];
      if (!document.body.matches(':is(.learn,.build)')) card.width = innerWidth; if (innerWidth <= 500 && card.width < innerWidth - 2) o.push(`the words get ${Math.round(card.width)} of ${innerWidth} px`);
      for (const e of document.querySelectorAll('#pbody button, #dock button')) { const r = box(e), g = document.createRange(); if (!r.width || e.closest('.tray,.wf,#wf')) continue; g.selectNodeContents(e); const q = box(g); if (q.width && (q.left < r.left - 1 || q.right > r.right + 1) || r.right > innerWidth + 1) o.push(`“${e.innerText.trim().replace(/\s+/g, ' ')}” sticks out`); }
      for (const e of document.querySelectorAll('.nl')) { const r = box(e), c = getComputedStyle(e); if (r.width && c.visibility !== 'hidden' && +c.opacity > .3 && (r.top < s.top - 1 || r.left < -1 || r.right > innerWidth + 1)) o.push(`the name “${e.innerText.trim().replace(/\s+/g, ' ')}” is cut off`); }
      const out = cur.nodes.filter(p => { const v = new THREE.Vector3(p.d.x, p.v.top / 2, p.d.z).project(cam), x = s.left + (v.x + 1) / 2 * s.width, y = s.top + (1 - v.y) / 2 * s.height; return x < 0 || x > innerWidth || y < s.top - 4 || y > s.bottom + 4; }); if (out.length) o.push(`out of the picture: ${out.map(p => p.name).join(', ')}`); return o; });
    let bad = await look(); if (bad.length) { await pg.waitForTimeout(1000); bad = await look(); } for (const m of bad) no(tag, `${k}: ${m}`); } // a name can be fading out
  await ctx.close(); step(`${tag}: ${n} screens`);
}
// The keyboard comes up while you type, and the page gets half as high. The line stays in sight with what you typed, and once it works the faces are back.
async function keyboard() {
  const { ctx, pg } = await open({ ...VIEWS.bars, simple: true }, '#lesson-1-write', 'keyboard', null, url), line = 'const product = await db.find(id);'; await pg.locator('#wl').tap(); await pg.setViewportSize({ width: 393, height: 340 }); await pg.waitForTimeout(500); await pg.keyboard.type(line);
  const r = await pg.evaluate(() => { const e = document.getElementById('wl'), b = e.getBoundingClientRect(), go = document.querySelector('#pbody .btn.go').getBoundingClientRect(); return [document.activeElement === e, e.value, b.top > 60 && b.bottom < innerHeight, go.bottom <= innerHeight && go.width > 70, window.scrollY]; }); if (r.join() !== [true, line, true, true, 0].join()) no('keyboard', `focus, text, line in sight, button in sight, scrolled: ${r}`);
  await pg.keyboard.press('Enter'); await pg.waitForSelector('#wn:not([hidden])', { timeout: 9000 }); await pg.waitForTimeout(400); if (!await pg.isVisible('#faces')) no('keyboard', 'the line works, and nobody sees the faces'); await pg.setViewportSize(VIEWS.bars.viewport); await still(pg); await ctx.close(); step('typing a line beside the keyboard of a phone');
}

// ONLY=deep,looks,langs,ways,tight picks parts of it. SHEET=1 also saves sheets with every picture.
const only = process.env.ONLY, on = (name, f) => only && !only.split(',').includes(name) ? null : f(), lane = async fs => { for (const f of fs) await f(); };
const visit = async (name, list, deep) => { const { ctx, pg } = await open({ ...VIEWS[deep ? 'desk' : name], simple: true }, '#lesson-1', name, null, url); if (deep && list[0] === 1) await texts(pg); for (const i of list) await play(pg, name, i, deep); await ctx.close(); step(`${name}: lessons ${list.join(', ')}`); };
const LOOKS = process.env.LOOKS ? JSON.parse(process.env.LOOKS) : [[['bars', [1, 2, 3, 4]], ['desk', [2, 9]], ['mini', [6, 10]]], [['bars', [5, 6, 7, 8]], ['low', [2, 9]], ['small', [12, 9]]], [['bars', [9, 10, 11, 12]], ['side', [5, 11]], ['laptop', [8]], ['phone', [7]], ['tablet', [2]]]];
await Promise.all([[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]].map(l => on('deep', () => visit('model', l, true))));
await Promise.all(LOOKS.map(l => on('looks', () => lane(l.map(x => () => visit(...x))))));
await Promise.all([on('langs', () => langs('bars')), on('langs', () => langs('desk')), on('ways', ways)]);
await Promise.all([on('tight', () => lane([() => tight(390, 330), keyboard])), on('tight', () => tight(320, 460)), on('tight', () => tight(360, 300)), on('tight', () => tight(390, 430)), on('tight', () => lane([() => tightDetails(390, 330), () => tightDetails(360, 300)])), on('tight', () => lane([() => tightDetails(600, 470, /^(lesson-(1|7|8|12)-|build)/), () => tightDetails(680, 620, /^(lesson-(7|8|12)-|build)/), () => tightDetails(320, 620, /^(build|web)/)])), on('tight', () => lane([[1300, 540], [1600, 620], [1600, 720]].map(([w, h]) => () => tightDetails(w, h, /^(lesson-(6|12)-recap|web|tail|chat)/))))]);
if (!only) { const all = Object.keys(WANT).length; if (said < all) no('simple', `only ${said} of ${all} sentences about the model were checked`); }
if (process.env.SHEET) for (const name in sheets) {
  const w = { desk: 480, laptop: 480, side: 420, low: 420, tablet: 260 }[name] || 200, cols = Math.floor(1590 / (w + 8)), per = cols * (w > 300 ? 4 : 3);
  for (let p = 0; p * per < sheets[name].length; p++) { const pg = await browser.newPage({ viewport: { width: 1600, height: 600 } }); await pg.setContent(`<style>body{margin:8px;background:#556;color:#fff;font:600 13px system-ui;display:grid;grid-template-columns:repeat(${cols},${w}px);gap:8px}img{width:100%;display:block}</style>${sheets[name].slice(p * per, p * per + per).map(([t, i]) => `<div>${t}<img src="data:image/jpeg;base64,${i}"></div>`).join('')}`); await pg.waitForTimeout(250); await pg.screenshot({ path: join(out, `sheet-${name}-${p + 1}.png`), fullPage: true }); await pg.close(); }
}
step(`${cards} cards, and ${said} sentences that are true in the model`);
await finish();
