// What the app says is what the model does: the line about a part you tap, the texts after you solve something, the letters, and the words it explains.
import { open, inside, errors, step, finish } from './helpers.mjs';

const url = inside('truth'), no = (where, what) => errors.push(`[${where}] ${what}`);
const DESK = { viewport: { width: 1200, height: 800 } }, PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
// Lets the model run for a while, then taps every part and compares its line with its numbers.
const lies = (pg, secs) => pg.evaluate(secs => {
  const L = window.lab, out = []; L.G.play = false; for (let i = 0; i < secs * 10; i++) L.tick(L.cur, .1);
  for (const n of L.cur.nodes) {
    L.pick(n.id); const t = document.getElementById('st-note')?.textContent || ''; if (!t) continue;
    if (/Overloaded/.test(t) && !(n.util > 1)) out.push(`${n.name} at ${Math.round(n.util * 100)}%: “${t}”`);
    if (/Healthy/.test(t) && (n.down || n.pF > .01 || n.flag && n.note || n.util > .75)) out.push(`${n.name} (${n.note || 'in trouble'}): “${t}”`);
    if (/undefined|NaN|\.\.|busy\. \S+$/.test(t.replace(/Healthy\.|Almost full\./, 'All is well.'))) out.push(`${n.name}: “${t}”`);
  }
  L.pick(null); L.G.play = true; return out;
}, secs);
const line = async (pg, name) => { await pg.evaluate(name => window.lab.pick(window.lab.cur.nodes.find(n => n.name === name).id), name); return pg.textContent('#st-note'); };
const p = (id, t, x, z, n) => ({ id, t, x, z, ...(n > 1 ? { n } : null) }), U = p('u', 'users', -11, 0);
const build = async (i, d, opts = DESK) => { // opens challenge i with this design in it
  const { pg, ctx } = await open(opts, '#build', `challenge ${i}`, null, url);
  await pg.evaluate(([i, d]) => { localStorage.setItem('sal-build', JSON.stringify({ at: i, d: { [i]: d }, ok: [], saved: [] })); location.hash = '#build-' + i; }, [i, d]); await pg.reload(); await pg.waitForTimeout(1300); return { pg, ctx };
};

await Promise.all([
  (async () => {
    const { pg } = await open(DESK, '#web', 'explore', null, url), ids = await pg.$$eval('#sc option', o => o.map(x => x.value)); let n = 0;
    for (const id of ids) {
      await pg.selectOption('#sc', id); await pg.waitForTimeout(250); const exps = await pg.locator('[data-ex]').count();
      for (let i = -1; i < exps; i++) { if (i >= 0) await pg.evaluate(i => window.lab.run(i), i); (await lies(pg, 7)).forEach(x => no(`${id}, experiment ${i + 1}`, x)); n++; }
    }
    step(`${n} states of the big systems: every part tells the truth`);
    await pg.selectOption('#sc', 'chat'); await pg.waitForTimeout(250);
    const [ok, one, full] = await pg.evaluate(() => { const L = window.lab; L.run(0); L.auto(true); L.G.play = false; for (let i = 0; i < 160; i++) L.tick(L.cur, .1); const s = L.cur; return [1 - s.err, s.wN / Math.min(s.asked, s.waits.length), ['pres', 'store', 'ws'].map(id => s.N[id].util > 1)]; });
    if (Math.abs(ok - one) > .04 || ok < .3 || String(full) !== 'true,true,false') no('chat', `midnight with autoscaling: ${ok.toFixed(2)} answered, single requests say ${one.toFixed(2)}, full: ${full}`);
    step('the chat system at midnight');
  })(),
  (async () => {
    const { pg } = await open(DESK, '#lesson-1', 'lessons', null, url); let n = 0;
    for (let i = 0; i < 12; i++) for (const part of ['try', 'change']) {
      await pg.selectOption('#ls', String(i)); const b = pg.locator(`[data-p="${part}"]`); if (!await b.count()) continue; await b.click(); await pg.waitForTimeout(150);
      for (let t = 0; t < 6; t++) {
        (await lies(pg, 5)).forEach(x => no(`lesson ${i + 1}, ${part}, task ${t}`, x)); n++;
        const more = pg.locator('[data-do="run"],[data-do="do"]').last(); if (!await more.count()) break; await more.click(); await pg.waitForTimeout(900);
      }
    }
    step(`${n} states of the lessons: every part tells the truth`);
    // A part the lesson teaches about breaks the way the lesson says.
    await pg.evaluate(() => { location.hash = '#lesson-11-change'; }); await pg.waitForTimeout(500); let t = await line(pg, 'Index'); await pg.click('[data-act="fail"]'); await pg.waitForTimeout(2500);
    t = await line(pg, 'Index'); if (!/reads the whole table/.test(t)) no('lesson 11', `a broken index: “${t}”`);
    if (!await pg.evaluate(() => window.lab.cur.N.idx.in === 0 && window.lab.cur.N.tbl.util > 1)) no('lesson 11', 'a broken index doesn’t make the table read everything');
    await pg.evaluate(() => { location.hash = '#lesson-5-change'; }); await pg.waitForTimeout(500); await line(pg, 'Read replicas'); await pg.click('[data-act="fail"]'); await pg.waitForTimeout(1500);
    if (!await pg.evaluate(() => { const N = window.lab.cur.N; return N.rep.in < N.db.in && N.db.util > 1; })) no('lesson 5', 'with broken replicas, the reads don’t go to the primary');
    // More traffic, more letters.
    await pg.evaluate(() => { location.hash = '#lesson-1'; }); await pg.waitForTimeout(500); const letters = [];
    for (const v of [0, 1000]) { await pg.evaluate(v => { const t = document.getElementById('traffic'); t.value = v; t.dispatchEvent(new Event('input')); }, v); await pg.waitForTimeout(3500); let sum = 0; for (let k = 0; k < 8; k++) { sum += await pg.evaluate(() => window.lab.letters); await pg.waitForTimeout(150); } letters.push(sum / 8); }
    if (!(letters[1] > letters[0] * 2)) no('lesson 1', `letters at the lowest and highest traffic: ${letters}`);
    step(`broken parts, and letters: ${letters.map(x => x.toFixed(1)).join(' → ')}`);
  })(),
  (async () => { // “Answered” is what single requests go through, whatever breaks
    const { pg } = await open(DESK, '#web', 'answered', null, url); let n = 0;
    for (const id of await pg.$$eval('#sc option', o => o.map(x => x.value))) {
      await pg.selectOption('#sc', id); await pg.waitForTimeout(200);
      const all = await pg.evaluate(() => {
        const L = window.lab, out = [], measure = what => { let e = 0; L.G.play = false; for (let i = 0; i < 150; i++) L.tick(L.cur, .1); for (let i = 0; i < 30; i++) { L.tick(L.cur, .1); e += (1 - L.cur.err) / 30; } out.push([what, e, L.cur.wN / Math.min(L.cur.asked, L.cur.waits.length)]); };
        for (let i = 0; i < document.querySelectorAll('[data-ex]').length; i++) { L.run(i); measure('experiment ' + (i + 1)); }
        for (const { id, name, d } of L.cur.nodes) { if (d.t === 'users') continue; L.run(0); for (const t in L.cur.tog) L.cur.tog[t] = true; L.cur.N[id].down = true; measure('without ' + name); }
        return out;
      });
      n += all.length; for (const [what, flow, one] of all) if (Math.abs(flow - one) > .03) no(id, `${what}: Answered says ${flow.toFixed(2)}, single requests say ${one.toFixed(2)}`);
    }
    step(`${n} situations: Answered agrees with single requests`);
  })(),
  (async () => { // designs with something missing
    for (const [i, name, want, d] of [
      [1, 'Server', 'no database', { parts: [U, p('p1', 'app', 1, 0)], links: [['u', 'p1']] }],
      [2, 'Load balancer', 'no servers', { parts: [U, p('p1', 'lb', 1, 0)], links: [['u', 'p1']] }],
      [3, 'CDN', 'only has the photos', { parts: [U, p('p1', 'cdn', 1, 0)], links: [['u', 'p1']] }],
      [4, 'Worker', 'no way to send', { parts: [U, p('p1', 'app', -4, 0), p('p2', 'db', 2, -4), p('p3', 'queue', 2, 3), p('p4', 'worker', 8, 3)], links: [['u', 'p1'], ['p1', 'p2'], ['p1', 'p3'], ['p3', 'p4']] }],
    ]) { const { pg, ctx } = await build(i, d), t = await line(pg, name); if (!t.includes(want) || /Overloaded|Healthy/.test(t)) no(`challenge ${i}`, `${name}: “${t}”`); await ctx.close(); }
    const { pg, ctx } = await build(3, { parts: [U, p('p1', 'cdn', -7, 0), p('p2', 'app', 1, 0, 2), p('p3', 'db', 8, 0)], links: [['u', 'p1'], ['p1', 'p2'], ['p2', 'p3']] }), why = await pg.textContent('#b-why');
    if (/CDN takes/.test(why)) no('challenge 3', `advises a CDN that is there: “${why}”`); await ctx.close();
    step('designs with something missing say what');
  })(),
  (async () => { // a hint never asks for a part that is there already
    const spot = (...more) => [U, p('p1', 'lb', -6, 0), p('p2', 'app', 0, -3, 4), p('p3', 'app', 0, 3, 4), p('p4', 'db', 7, -3), ...more], base = [['u', 'p1'], ['p1', 'p2'], ['p1', 'p3'], ['p2', 'p4']];
    for (const [name, want, d] of [
      ['a server without the database', 'Connect it to your database.', { parts: spot(), links: base }],
      ['a queue without the worker', 'Connect it to your worker.', { parts: spot(p('p5', 'queue', 0, 8), p('p6', 'worker', 7, 8)), links: [...base, ['p3', 'p4'], ['p2', 'p5']] }],
      ['visitors without the server', 'Connect the visitors to your server.', { parts: spot(), links: base.slice(1) }],
      ['a queue, and no worker', 'Add a worker, and connect them.', { parts: spot(p('p5', 'queue', 0, 8)), links: [...base, ['p3', 'p4'], ['p2', 'p5']] }],
    ]) { const { pg, ctx } = await build(5, d); await pg.waitForTimeout(700); const why = await pg.textContent('#b-why'); if (!why.includes(want)) no('challenge 5', `${name}: “${why}” doesn’t say “${want}”`); await ctx.close(); }
    step('hints fit what is on the floor');
  })(),
  (async () => { // numbers in the texts of “When the average lies”
    const { pg } = await open(DESK, '#tail', 'tail', null, url);
    const [now, four, big] = await pg.evaluate(() => { const L = window.lab, avg = i => { if (i >= 0) L.run(i); L.G.play = false; for (let k = 0; k < 100; k++) L.tick(L.cur, .1); let a = 0; for (let k = 0; k < 300; k++) { L.tick(L.cur, .1); a += L.cur.avg / 300; } return a; }; return [avg(-1), avg(0), avg(2)]; }), said = await pg.evaluate(() => window.lab.cur.def.exps.map(x => x.d));
    if (Math.abs(four / now - 1) > .1 || !/hardly changes/.test(said[0])) no('tail', `four more servers: ${now.toFixed(0)} → ${four.toFixed(0)} ms, “${said[0]}”`); if (!(big / now > 3 && big / now < 4) || !/more than three times/.test(said[2])) no('tail', `more big customers: ${now.toFixed(0)} → ${big.toFixed(0)} ms, “${said[2]}”`);
    step(`when the average lies: ${[now, four, big].map(x => x.toFixed(0))} ms`);
  })(),
  (async () => { // the text after solving, on a phone, where you can see it
    const shop = (extra, n) => ({ parts: [U, p('p1', 'cdn', -7, 0), p('p2', 'lb', -3, 0), p('p3', 'app', 2, 0, n), ...extra], links: [['u', 'p1'], ['p1', 'p2'], ['p2', 'p3'], ...extra.map(x => ['p3', x.id])] });
    await Promise.all([['half of the requests never reach', shop([p('p4', 'db', 8, -3), p('p5', 'db', 8, 3)], 7)], ['the cache answers most', shop([p('p4', 'db', 8, -3), p('p5', 'cache', 8, 3)], 7)]].map(async ([want, d]) => {
      const { pg, ctx } = await build(3, d, PHONE); await pg.tap('[data-b="test"]'); await pg.waitForSelector('.task.ok', { timeout: 40000 }).catch(() => no('challenge 3', 'not solved')); await pg.waitForTimeout(1500);
      const r = await pg.evaluate(() => { const b = document.querySelector('.task.ok').getBoundingClientRect(); return [document.querySelector('.task.ok').textContent, b.top, b.bottom, document.querySelector('.lnav').getBoundingClientRect().top, document.getElementById('panel').getBoundingClientRect().top]; });
      if (!r[0].includes(want)) no('challenge 3', `“${r[0]}” doesn’t say “${want}”`); if (r[2] > r[3] + 1 || r[1] < r[4] - 1) no('challenge 3', `the box “Solved” is out of view: ${r.slice(1)}`); await ctx.close();
    }));
    step('challenge 3: the text fits the solution, and you see it');
  })(),
  (async () => { // hard words are explained where they are used
    const { pg } = await open(DESK, '#web', 'words', null, url), words = async () => pg.$$eval('details', d => d.filter(x => x.querySelector('summary')?.textContent === 'Words used here').flatMap(x => [...x.querySelectorAll('dt')].map(e => e.textContent)));
    for (const [at, id, want] of [['#web', null, ['Edge', 'Stateless', 'Failover']], ['#web/lb', null, ['TLS', 'N+1']], ['#web/cache', 'ra', ['Primary', 'Promoted']], ['#web/db', null, ['WAL', 'B-tree', 'fsync']], ['#k8s', null, ['Circuit breaker', 'Jitter']]]) {
      await pg.evaluate(h => { location.hash = h; }, at); await pg.waitForTimeout(600); if (id && await pg.evaluate(id => !!window.lab.cur.N[id], id)) await pg.evaluate(id => window.lab.pick(id), id);
      const w = await words(), miss = want.filter(x => !w.includes(x)); if (miss.length) no('words', `${at} doesn’t explain ${miss} (only ${w})`);
    }
    await pg.evaluate(() => { location.hash = '#lesson-2'; }); await pg.waitForTimeout(500); if ((await words()).length) no('words', 'a lesson shows the word list of the big systems');
    step('hard words');
  })(),
]);

await finish();
