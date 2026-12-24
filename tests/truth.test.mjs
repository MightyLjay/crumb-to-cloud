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
    if (/Almost full/.test(t) && !(n.util > .75 && n.util <= 1)) out.push(`${n.name} at ${Math.round(n.util * 100)}%: “${t}”`);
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
        const more = pg.locator('[data-do="run"],[data-do="do"]').last(); if (!await more.count()) break; try { await more.click({ timeout: 8000 }); } catch (e) { if (await more.count()) throw e; } await pg.waitForTimeout(900); // the task may be done by itself just before the click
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
  (async () => { // what the texts of the experiments claim, and the switches they ask you to flip
    const { pg } = await open(DESK, '#web', 'claims', null, url), at = async h => { await pg.evaluate(h => { location.hash = h; }, h); await pg.waitForTimeout(700); };
    // Runs an experiment and gives the numbers at these seconds: {ok, and for every part how busy it is, what it gets and what it refuses}.
    const run = (i, ...secs) => pg.evaluate(([i, secs]) => { const L = window.lab; L.run(i); L.G.play = false; const out = []; for (let k = 1; k <= Math.max(...secs) * 10; k++) { L.tick(L.cur, .1); if (secs.includes(k / 10)) out.push({ ok: 1 - L.cur.err, ...Object.fromEntries(L.cur.nodes.map(n => [n.id, { util: n.util, in: n.in, drop: n.drop / Math.max(1, n.in), down: n.down }])) }); } return out; }, [i, secs]);
    const told = () => pg.evaluate(() => { window.lab.pick(null); return document.querySelector('.exd').textContent; }), flip = id => pg.evaluate(id => document.getElementById(id) ? document.getElementById(id).click() : document.querySelector(`[data-tg="${id}"]`).click(), id);
    const claim = (what, ok, ...seen) => { if (!ok) no('claims', `${what}: ${seen.map(x => typeof x === 'number' ? x.toFixed(2) : x).join(', ')}`); };
    // The web app
    let [a, b] = await run(1, 6, 13); claim('without autoscaling the whole spike hurts', a.ok < .8 && a.app.util > 2, a.ok); await flip('auto'); [a, b] = await run(1, 6, 13); claim('with autoscaling, the second half of the spike is fine', a.ok < .8 && b.ok > .95, a.ok, b.ok); claim('the text knows autoscaling is on', /need about 8 s/.test(await told()), await told());
    await run(3, 1); [a] = await run(0, 2); claim('autoscaling you turned on stays on', await pg.getAttribute('#auto', 'aria-pressed') === 'true'); await flip('auto'); await run(3, 1); await run(0, 2); claim('autoscaling of an experiment ends with it', await pg.getAttribute('#auto', 'aria-pressed') === 'false');
    [a, b] = await run(2, 5, 14); claim('6 in 100 are writes', Math.abs(a.ok - .94) < .005 && b.ok > .999, a.ok, b.ok); await flip('fo'); [a, b] = await run(2, 5, 40); claim('without failover the outage stays', a.db.down && b.db.down && Math.abs(b.ok - .94) < .005, b.ok); claim('the text knows failover is off', /nobody takes over/.test(await told()), await told());
    await flip('reset'); claim('Reset turns failover on again', await pg.getAttribute('[data-tg="fo"]', 'aria-pressed') === 'true');
    // Shards
    await at('#scale'); [a, b] = await run(3, 6, 12.5); claim('first the servers, then the shards are the limit', a.app.util > 1 && a.sa.util < 1 && b.app.util < 1 && b.sa.util > 1, a.app.util, a.sa.util, b.app.util, b.sa.util);
    // Streaming
    await at('#streaming'); [a] = await run(0, 8); claim('a premiere hammers the origin', a.org.util > 1, a.org.util); await flip('pp'); [b] = await run(0, 8); claim('with content in place the origin stays calm, and the services are busy', b.org.util < .75 && b.play.util > 1 && b.recs.util > 1 && b.ok > a.ok, b.org.util, b.ok); claim('the text knows content is in place', /already copied/.test(await told()), await told());
    await run(1, 2); claim('the next experiment starts without that switch', await pg.getAttribute('[data-tg="pp"]', 'aria-pressed') === 'false');
    // Rides
    await at('#rides'); [a] = await run(1, 8); claim('the location service loses more than half', a.loc.drop > .5 && a.loc.drop < .65 && a.geo.util < 1 && a.bus.util > 1, a.loc.drop, a.geo.util, a.bus.util);
    // Kubernetes: retries
    await at('#k8s'); [a] = await run(0, 12); [b] = await run(2, 12); claim('retries triple the calls, and help nobody', b.ord.in / a.ord.in > 2.5 && b.ord.in / a.ord.in < 3 && Math.abs(a.ok - b.ok) < .015 && b.ok > .8, b.ord.in / a.ord.in, a.ok, b.ok);
    // A circuit breaker stops the calls when they are slow, and when they fail. It tries again once that is over.
    const cb = (...steps) => pg.evaluate(steps => { const L = window.lab, out = []; L.G.play = false; for (const [what, id, secs] of steps) { if (what === 'break') L.cur.N[id].down = true; if (what === 'repair') L.cur.N[id].down = false; if (what === 'run') L.run(id); if (what === 'on') { L.run(3); L.cur.tog.cb = true; } L.G.play = false; let ok = 1; for (let i = 0; i < secs * 10; i++) { L.tick(L.cur, .1); if (i > 10) ok = Math.min(ok, 1 - L.cur.err); } out.push([ok, L.cur.N.pay.outs[0].open, L.cur.deg]); } return out; }, steps);
    let c = await cb(['on', '', 5], ['break', 'prov', 10], ['repair', 'prov', 2], ['repair', 'prov', 6]); claim('the breaker opens for a broken provider, and closes after the repair', !c[0][1] && c[1][0] > .999 && c[1][1] && c[1][2] > .15 && c[2][1] && c[3][0] > .999 && !c[3][1], ...c.map(String));
    c = await cb(['run', 1, 8], ['break', 'prov', 8]); claim('breaking a slow provider keeps the breaker open', c[0][1] && c[1][1] && c[1][0] > .999, ...c.map(String));
    // Parts beside the way of a request
    const note = (id, down) => pg.evaluate(([id, down]) => { const L = window.lab; if (down) L.cur.N[id].down = true; for (let i = 0; i < 30; i++) L.tick(L.cur, .1); L.pick(id); return document.getElementById('st-note').textContent; }, [id, down]);
    await run(3, 1); let t = await note('inv', true); claim('jobs wait for a broken part behind a queue', /waits in the queue/.test(t), t); await run(3, 1); await pg.evaluate(() => { window.lab.cur.traffic = 15000; }); t = await note('bus'); claim('an empty belt isn’t “almost full”', !/lmost full/.test(t) && /parts it feeds/.test(t) && await pg.evaluate(() => parseFloat(document.getElementById('st-bar').style.width)) < 5, t);
    await at('#scale'); await run(2, 1); t = await note('q', true); claim('nobody waits for a broken queue', /no visitor is waiting/.test(t), t);
    // A job stays in the queue while the part that every job needs is broken, and goes out once it's repaired. In the lessons, in Build and in the big systems.
    for (const [where, q, wk, end, knobs, shared] of [['lesson-6-change', 'q', 'wk', 'mail', {}], ['lesson-9', 'q', 'wk', 'mail', { lb: 1, srv: 4, q: 1 }], ['streaming', 'tq', 'tc', '', {}, true /* visitors read from that storage too */], ['k8s', 'bus', 'inv', '', {}]]) {
      if (where.startsWith('lesson')) { await pg.evaluate(([w, knobs]) => { const T = window.lab.tasks, l = +w.split('-')[1] - 1; T.go(l ? 0 : 1, 'recap'); T.go(l, 'change'); for (const k in knobs) T.set(k, knobs[k]); }, [where, knobs]); } else await at('#' + where);
      const r = await pg.evaluate(([q, wk, end]) => {
        const L = window.lab, s = L.cur, N = s.N, run = secs => { L.G.play = false; for (let i = 0; i < secs * 10; i++) L.tick(s, .1); }, down = end ? N[end] : N[wk].outs[0].b, edge = N[q].outs.find(e => e.b.id === wk), say = id => { L.pick(id); return document.getElementById('st-note').textContent; };
        run(5); const before = edge.bl; down.down = true; run(30); const waiting = edge.bl, err = s.err, texts = [say(q), say(wk), say(down.id)]; const got = down.in; down.down = false; let peak = 0; for (let i = 0; i < 1200 && edge.bl > 1; i++) { L.tick(s, .1); peak = Math.max(peak, down.in); }
        return { before, waiting, err, texts, got, left: edge.bl, peak, per: N[q].in };
      }, [q, wk, end]);
      claim(`${where}: jobs wait for a broken part`, r.before < 5 && Math.abs(r.waiting - r.per * 30) < r.per && r.left <= 1 && r.peak > r.per && (shared ? r.got > 0 && r.err > .01 : r.got === 0 && r.err < .01), JSON.stringify(r));
      claim(`${where}: every part says so`, /waiting, because the .* is down/.test(r.texts[0]) && /Every job needs the .*wait in the queue/.test(r.texts[1]) && !/Healthy/.test(r.texts[1]) && /the work waits in the queue/.test(r.texts[2]) === !shared && /^Down: /.test(r.texts[2]), r.texts.join(' | '));
    }
    await at('#k8s'); await run(1, 3); t = await note('prov'); claim('a slow provider isn’t healthy', /Slow: it takes 3.0 s instead of 250 ms/.test(t) && !/Healthy/.test(t), t);
    // Only a replica that works can take over, and a balancer only knows what its health checker told it.
    const after = (...steps) => pg.evaluate(steps => { const L = window.lab; let ok = 1; L.G.play = false; for (const [what, id, secs] of steps) { if (what === 'run') L.run(id); else L.cur.N[id].down = what === 'break'; L.G.play = false; for (let i = 0; i < secs * 10; i++) L.tick(L.cur, .1); ok = 1 - L.cur.err; } return ok; }, steps);
    await at('#web'); await run(0, 1); let x = await after(['repair', 'cache', 30], ['break', 'rep', 1], ['break', 'db', 25]); claim('no failover without a working replica', x < .95 && await pg.evaluate(() => window.lab.cur.N.db.down), x); x = await after(['repair', 'rep', 25]); claim('the failover happens once a replica is back', x > .9 && !await pg.evaluate(() => window.lab.cur.N.db.down), x);
    await at('#web/cache'); await run(1, 1); x = await after(['repair', 'a', 1], ['break', 'ra', 1], ['break', 'a', 20]); claim('Redis: a broken replica isn’t promoted', Math.abs(x - 2 / 3) < .02, x); x = await after(['repair', 'ra', 12]); claim('Redis: a working one is', x > .99, x);
    await at('#web/lb'); await run(0, 5); claim('a lost backend leaves the pool', await after(['repair', 'b2', 3], ['break', 'b2', 3]) > .99); x = await after(['repair', 'b2', 3], ['break', 'hc', 3], ['break', 'b2', 5]); claim('without the health checker it stays in the pool', Math.abs(x - 2 / 3) < .02, x); x = await after(['repair', 'hc', 3]); claim('the checker finds it', x > .99, x); x = await after(['break', 'hc', 5]); claim('what it found before stays known', x > .99, x);
    const says = id => pg.evaluate(id => { window.lab.pick(id); return document.getElementById('st-note').textContent; }, id); await after(['break', 'b2', 1], ['repair', 'hc', 1], ['break', 'hc', 1]); claim('a backend out of the pool says so', /took it out of the pool/.test(await says('b2')), await says('b2')); await after(['repair', 'b2', 2]); claim('and when nobody noticed that it works', /nobody is sent here/.test(await says('b2')), await says('b2'));
    await at('#web'); claim('visitors can’t be broken', !await pg.evaluate(() => { window.lab.pick(window.lab.cur.nodes[0].id); return !!document.querySelector('[data-act="fail"]'); }) && /They send .* requests a second/.test(await pg.textContent('#st-note')), await pg.textContent('#st-note'));
    // Lesson 6: the control for the workers goes down to none, and that is what stops them.
    await at('#lesson-6-change'); const w = async () => pg.evaluate(() => [window.lab.ls.k.w, window.lab.cur.N.wk.down, window.lab.ls.done.size]); await pg.evaluate(() => { const T = window.lab.tasks; T.set('later', false); T.step(5); T.set('later', true); T.step(3); });
    for (let i = 0; i < 2; i++) { await pg.click('[data-kb="w"][data-d="-1"]'); await pg.waitForTimeout(400); } await pg.evaluate(() => window.lab.tasks.step(12)); let k = await w(); claim('no workers: the task is done', k[0] === 0 && k[1] && k[2] === 2, String(k));
    await pg.click('[data-kb="w"][data-d="1"]'); await pg.waitForTimeout(400); await pg.evaluate(() => window.lab.tasks.step(2)); k = await w(); claim('one worker works again', k[0] === 1 && !k[1], String(k));
    // Bold words in an experiment's text, also in the panel of a part
    await at('#tail'); await run(1, 1); for (const i of [0, 1, 2]) { await run(i, 1); const id = await pg.evaluate(() => { const n = window.lab.cur.nodes[1]; window.lab.pick(n.id); return document.getElementById('pbody').textContent; }); claim('no asterisks', !/\*\*/.test(id), id.slice(0, 200)); }
    // Inside a server
    await at('#web/app'); const calm = await pg.evaluate(() => { const L = window.lab; L.G.play = false; for (let i = 0; i < 60; i++) L.tick(L.cur, .1); return L.cur.N.pool.util; }); [a] = await run(1, 8); claim('without the cache the pool is over twice as busy, and copes', a.pool.util / calm > 2 && a.pool.util < 1, calm, a.pool.util);
    await pg.evaluate(() => { const L = window.lab; L.cur.traffic *= 1.3; for (let i = 0; i < 60; i++) L.tick(L.cur, .1); }); claim('a bit more traffic is too much', await pg.evaluate(() => window.lab.cur.err > .02));
    // Go
    await at('#server'); await pg.selectOption('#lg', 'go'); await pg.waitForTimeout(500); await pg.evaluate(() => { const L = window.lab; L.run(L.cur.def.exps.findIndex(x => x.t === 'Let everybody in')); L.G.play = false; for (let i = 0; i < 300; i++) L.tick(L.cur, .1); }); const pile = await pg.evaluate(() => window.lab.cur.nodes.map(n => n.note || '').join(' ')); claim('6,000 goroutines, and they stay', /6,?0\d\d|6k|5,?9\d\d/.test(pile), pile);
    for (const lang of ['js', 'cs', 'go', 'kt', 'rs', 'ts']) { await pg.selectOption('#lg', lang); await pg.waitForTimeout(300); await pg.evaluate(() => window.lab.pick('wait')); claim(`${lang}: visitors who wait can’t be broken, or busy`, !await pg.locator('[data-act="fail"]').count() && !await pg.locator('.ubar').isVisible() && !/busy/.test(await pg.textContent('#st-note')), await pg.textContent('#st-note')); }
    step('the experiments do what their texts say');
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
      ['visitors without the server', 'Connect the visitors to the load balancer.', { parts: spot(), links: base.slice(1) }],
      ['a queue, and no worker', 'Add a worker, and connect them.', { parts: spot(p('p5', 'queue', 0, 8)), links: [...base, ['p3', 'p4'], ['p2', 'p5']] }],
    ]) { const { pg, ctx } = await build(5, d); await pg.waitForTimeout(700); const why = await pg.textContent('#b-why'); if (!why.includes(want)) no('challenge 5', `${name}: “${why}” doesn’t say “${want}”`); await ctx.close(); }
    step('hints fit what is on the floor');
  })(),
  (async () => { // “more of them won’t help” stays true, whatever you press
    const { pg } = await open(DESK, '#web', 'plus', null, url);
    for (const [at, exp, id, busy] of [['#scale/q', 'Skewed key', 'c0', /can’t keep up/], ['#web/cache', 'Hot key', 'a', /Overloaded/], ['#scale', 'Celebrity hot key', 'sa', /Overloaded/]]) {
      await pg.evaluate(h => { location.hash = h; }, at); await pg.waitForTimeout(900);
      const r = await pg.evaluate(([exp, id]) => {
        const L = window.lab, i = L.cur.def.exps.findIndex(x => x.t === exp), run = secs => { L.G.play = false; for (let k = 0; k < secs * 10; k++) L.tick(L.cur, .1); }; if (i < 0) return { gone: true }; L.run(i); run(3); let pressed = 0;
        for (const n of [...L.cur.nodes]) { L.pick(n.id); for (let k = 0; k < 4; k++) { const b = document.querySelector('[data-act="plus"]'); if (b) { b.click(); if (n.id === id) pressed++; } } }
        run(15); const n = L.cur.N[id]; L.pick(id); return { util: n.util, pressed, say: document.getElementById('st-note').textContent };
      }, [exp, id]);
      if (r.gone || r.pressed || !(r.util > 1) || !busy.test(r.say)) no(at, `${exp}: ${JSON.stringify(r)}`);
    }
    // Two parts that take jobs, both broken: every line says so, and names both.
    for (const [at, wk, a, b] of [['#scale', 'wk', 'search index', 'notifications'], ['#chat', 'del', 'recipient gateways', 'APNs']]) {
      await pg.evaluate(h => { location.hash = h; }, at); await pg.waitForTimeout(700);
      const say = await pg.evaluate(wk => { const L = window.lab, w = L.cur.N[wk], to = w.outs.map(e => e.b), line = id => { L.pick(id); return document.getElementById('st-note').textContent; }; for (const n of to) n.down = true; L.G.play = false; for (let i = 0; i < 100; i++) L.tick(L.cur, .1); const both = [line(w.ins[0].a.id), line(wk), ...to.map(n => line(n.id))]; to[1].down = false; for (let i = 0; i < 10; i++) L.tick(L.cur, .1); return [...both, line(wk)]; }, wk);
      if (![a, b].every(x => say[0].includes(x) && say[1].includes(x)) || !/ are down/.test(say[0]) || !say.slice(2, 4).every(x => /the work waits in the queue/.test(x)) || /Every job needs/.test(say[4])) no(at, `two broken parts: ${say.join(' | ')}`);
    }
    step('more of them doesn’t help where the text says so, and two broken parts');
  })(),
  (async () => { // when a test fails, the advice is about the reason
    const start = (n, ...more) => [U, p('p1', 'lb', -3.5, 0), p('p2', 'app', 1.5, 0, n), p('p3', 'db', 7.5, -2), ...more], base = [['u', 'p1'], ['p1', 'p2'], ['p2', 'p3']];
    for (const [i, name, want, not, d] of [
      [4, 'emails that go nowhere', /doesn’t hand its emails to anyone.*Connect it to the email service/, /0%.*0%/, { parts: start(4, p('p4', 'notify', 13, 5)), links: base }],
      [4, 'a queue beside the servers', /Connect it to the queue/, /with a worker that/, { parts: start(4, p('p4', 'notify', 13, 5), p('p5', 'queue', 1.5, 5), p('p6', 'worker', 7.5, 5, 2)), links: [...base, ['p5', 'p6'], ['p6', 'p4']] }],
      [3, 'replicas that cost too much', /costs 150 coins.*A cache costs 8 coins/, /CDN costs/, { parts: [U, p('p5', 'cdn', -7.5, 0), ...start(8).slice(1), p('p6', 'replica', 13, -2, 2)], links: [['u', 'p5'], ['p5', 'p1'], ...base.slice(1), ['p2', 'p6'], ['p3', 'p6']] }],
      [3, 'far too many servers', /You have 16 servers, and 7 can do the work\. That saves 90 coins/, /cache costs/, { parts: [U, p('p5', 'cdn', -7.5, 0), ...start(16).slice(1), p('p6', 'cache', 7.5, -7)], links: [['u', 'p5'], ['p5', 'p1'], ...base.slice(1), ['p2', 'p6']] }],
    ]) {
      const { pg, ctx } = await build(i, d); await pg.click('[data-b="test"]'); await pg.waitForSelector('.goals .no', { timeout: 40000 }).catch(() => no(`challenge ${i}`, `${name}: the test doesn’t fail`)); await pg.waitForTimeout(300); const say = (await pg.locator('.goals .no').textContent().catch(() => '')).replace(/\s+/g, ' ');
      if (!want.test(say) || not.test(say)) no(`challenge ${i}`, `${name}: “${say}”`); await ctx.close();
    }
    { // The same in Build: a broken email service behind a queue loses nothing, and says so.
      const { pg, ctx } = await build(4, { parts: start(4, p('p4', 'notify', 13, 5), p('p5', 'queue', 1.5, 5), p('p6', 'worker', 7.5, 5, 2)), links: [...base, ['p2', 'p5'], ['p5', 'p6'], ['p6', 'p4']] });
      const say = await pg.evaluate(() => { const L = window.lab, s = L.cur; L.G.play = false; s.N.p4.down = true; for (let i = 0; i < 200; i++) L.tick(s, .1); return [s.N.p5.bl, ...['p5', 'p6', 'p4'].map(id => { L.pick(id); return document.getElementById('st-note').textContent; })]; });
      if (!(say[0] > 1500) || !/because the email service is down/.test(say[1]) || !/Every job needs the email service/.test(say[2]) || !/the work waits in the queue/.test(say[3])) no('Build, a broken email service', say.join(' | ')); await ctx.close();
    }
    step('advice after a failed test');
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
  (async () => { // break a part in a lesson, and the shop does what the code on the screen says
    const { pg } = await open(DESK, '#lesson-1', 'broken', null, url), go = async h => { await pg.evaluate(h => { location.hash = h; }, h); await pg.waitForTimeout(500); };
    // Breaks these parts one after another ('+' repairs), and gives back how many requests are answered, and what the last part says.
    const after = ids => pg.evaluate(ids => { const L = window.lab; let s = ''; L.G.play = false; for (const x of ids.split(' ')) { const n = L.cur.N[x.replace('+', '')]; n.down = x[0] !== '+'; for (let i = 0; i < 80; i++) L.tick(L.cur, .1); L.pick(n.id); s = document.getElementById('st-note').textContent; } const ok = Math.round(100 - L.cur.err * 100); for (const n of L.cur.nodes) n.down = false; for (let i = 0; i < 300; i++) L.tick(L.cur, .1); L.pick(null); L.G.play = true; return [ok, s]; }, ids);
    for (const [at, ids, least, most, says] of [
      ['#lesson-2-change', 'b', 100, 100, 'skips it'], ['#lesson-10-change', 'a', 100, 100, 'skips it'], ['#lesson-3-change', 'cache', 40, 90, 'real code catches the error'],
      ['#lesson-6-change', 'q', 0, 0, 'can’t hand over the job'], ['#lesson-6-change', 'wk', 100, 100, 'waits in the queue'], ['#lesson-6-recap', 'mail', 100, 100, 'waits in the queue'],
      ['#lesson-7', 'rev', 100, 100, 'without reviews'], ['#lesson-7-change', 'rev', 100, 100, 'without reviews'], ['#lesson-7-write', 'rev', 100, 100, 'without reviews'], ['#lesson-7-recap', 'rev', 100, 100, 'without reviews'],
      ['#lesson-12-change', 'cnt', 0, 0, 'requests sent to it fail'], ['#web/lb', 'b1', 100, 100, 'took it out of the pool'], ['#web/lb', 'b1 b2 b3', 0, 0, 'took it out of the pool'], ['#web/lb', 'b1 b2 b3 hc', 0, 0, 'nobody checks'], ['#web/lb', 'b1 b2 b3 hc +b1', 0, 0, 'nobody is sent here'], ['#web/lb', 'b1 b2 b3 hc +b1 +hc', 20, 90, 'busy'],
      ['#streaming', 'cdn', 5, 60, 'bypasses'], ['#streaming', 'cdn org gw', 0, 0, 'fail']]) {
      if (await pg.evaluate(() => location.hash) !== at) await go(at);
      const missing = await pg.evaluate(ids => ids.split(' ').filter(x => !window.lab.cur.N[x.replace('+', '')]), ids); if (missing.length) { no('broken', `${at} has no ${missing}`); continue; }
      const [ok, s] = await after(ids); if (ok < least || ok > most || !s.includes(says)) no('broken', `${at}, ${ids}: ${ok}% answered, and it says “${s}”`);
    }
    // Copies run out when nobody can make new ones, as fast as the lesson says.
    const drain = (at, src, keep, look) => pg.evaluate(async ([at, src, keep, look]) => { location.hash = at; await new Promise(r => setTimeout(r, 500)); const L = window.lab, out = [], run = s => { for (let i = 0; i < s * 10; i++) L.tick(L.cur, .1); }; L.G.play = false; L.tasks.set(...keep); run(5); L.cur.N[src].down = true; for (const s of [.5, 29.5, 35]) { run(s); L.pick(look); out.push([Math.round(100 - L.cur.err * 100), document.getElementById('st-note').textContent]); } L.cur.N[src].down = false; run(40); out.push([Math.round(100 - L.cur.err * 100), '']); L.G.play = true; return out; }, [at, src, keep, look]);
    for (const [at, src, keep, look] of [['#lesson-3-change', 'db', ['ttl', 60], 'cache'], ['#lesson-4-change', 'app', ['age', 60], 'cdn'], ['#lesson-9-change', 'db', ['cache', 1], 'cache']]) {
      const [a, b, c, d] = await drain(at, src, keep, look); if (!(a[0] > 60 && b[0] > a[0] * .35 && b[0] < a[0] * .65 && c[0] === 0 && d[0] === 100) || !/run out one by one/.test(b[1]) || !/It’s empty/.test(c[1])) no('broken', `${at} without ${src}: ${JSON.stringify([a, b, c, d])}`);
    }
    // The code asks one part after the other. What comes after a failure never happens.
    const flows = (at, down, ...ids) => pg.evaluate(async ([at, down, ids]) => { location.hash = at; await new Promise(r => setTimeout(r, 500)); const L = window.lab; L.G.play = false; for (let i = 0; i < 100; i++) L.tick(L.cur, .1); const n = L.cur.N, was = ids.map(id => Math.round(n[id].in)); n[down].down = true; for (let i = 0; i < 100; i++) L.tick(L.cur, .1); const now = ids.map(id => Math.round(n[id].in)); n[down].down = false; for (let i = 0; i < 100; i++) L.tick(L.cur, .1); const again = ids.map(id => Math.round(n[id].in)); L.G.play = true; return { was, now, again }; }, [at, down, ids]);
    for (const [at, down, ...ids] of [['#lesson-6-change', 'db', 'q'], ['#lesson-6-recap', 'db', 'q'], ['#lesson-10-change', 'store', 'db'], ['#lesson-12-change', 'cnt', 'app', 'db'], ['#lesson-12-recap', 'cnt', 'app', 'db'], ['#lesson-9-change', 'db', 'mail']]) {
      const f = await flows(at, down, ...ids); if (f.now.some(x => x) || f.was.some(x => x < 1) || f.again.some((x, i) => x < f.was[i] * .9)) no('order of the calls', `${at}, ${down} broken, ${ids}: ${JSON.stringify(f)}`);
    }
    // Lesson 9: a replica and a cache that come after the database broke have nothing to give. Once it works again, they fill up.
    await go('#lesson-9-change'); const late = await pg.evaluate(() => { const L = window.lab, out = [], run = s => { for (let i = 0; i < s * 10; i++) L.tick(L.cur, .1); }, now = (...ids) => out.push([Math.round(100 - L.cur.err * 100), ...ids.map(id => { L.pick(id); return document.getElementById('st-note').textContent; })]); L.tasks.go(0, 'recap'); L.tasks.go(8, 'change'); L.G.play = false; run(5); L.cur.N.db.down = true; L.tasks.set('rep', 1); L.tasks.set('cache', 1); run(10); now('rep', 'cache'); L.cur.N.db.down = false; run(40); now('rep'); L.cur.N.db.down = true; run(10); now('rep'); L.cur.N.db.down = false; L.tasks.set('rep', 0); L.tasks.set('cache', 0); run(5); L.pick(null); L.G.play = true; return out; });
    if (late[0][0] !== 0 || !/before it could copy/.test(late[0][1]) || !/It’s empty/.test(late[0][2]) || late[1][0] !== 100 || /copy/.test(late[1][1]) || Math.abs(late[2][0] - 85) > 4) no('broken', `lesson 9, parts that came too late: ${JSON.stringify(late)}`);
    // The limiter counts everyone, also those it refuses. Without its counters it can’t do anything.
    await go('#lesson-12-change'); const gate = await pg.evaluate(() => { const L = window.lab, run = () => { for (let i = 0; i < 20; i++) L.tick(L.cur, .1); }, { cnt, gate: g } = L.cur.N; L.G.play = false; run(); const all = [cnt.in, g.in]; cnt.down = true; run(); L.pick('gate'); const s = document.getElementById('st-note').textContent; cnt.down = false; L.G.play = true; return [...all, s]; });
    if (Math.abs(gate[0] - gate[1]) > 1 || !(gate[0] > 4000) || !/can’t count/.test(gate[2]) || /Turning away/.test(gate[2])) no('broken', `the limiter: ${gate}`);
    // A part that breaks by itself while you read about it gets the right button.
    await go('#lesson-2-write'); await pg.evaluate(() => window.lab.pick('b')); const button = () => pg.innerText('[data-f="a-break"]'), first = await button(); await pg.evaluate(() => { window.lab.cur.N.b.down = true; }); await pg.waitForTimeout(500); if (first !== 'Break it' || await button() !== 'Repair it') no('broken', `the button of a part that broke by itself: ${first}, ${await button()}`);
    await go('#lesson-12-change'); if (!/^It sends .* requests a second/.test(await line(pg, 'A script')) || await pg.locator('[data-act="fail"]').count()) no('broken', 'a script isn’t a part of the shop, so nobody can break it');
    step('what breaks in a lesson does what its code says');
    // The same in the big systems: an empty cache stays empty while nobody can fill it. In a step, '-' breaks a part, '+' repairs it, '0' empties it.
    const story = (steps, look) => pg.evaluate(([steps, look]) => { const L = window.lab, out = []; L.G.play = false; for (const [what, secs] of steps) { for (const w of what.split(' ')) { const n = L.cur.N[w.slice(1)]; n.down = w[0] === '-'; if (!n.down && n.hit0 != null) n.warm = 0; } for (let i = 0; i < secs * 10; i++) L.tick(L.cur, .1); L.pick(look); out.push([Math.round(100 - L.cur.err * 100), document.getElementById('st-note').textContent]); } L.pick(null); L.G.play = true; return out; }, [steps, look]);
    for (const [at, steps, look] of [['#web', [['-rep -cache', 5], ['+cache', 30], ['+rep', 30]], 'cache'], ['#web/cdn', [['-org', 5], ['0ec 0sh', 30], ['+org', 40]], 'ec']]) {
      await go(at); const [a, b, c] = await story(steps, look); if (b[0] > a[0] + 1 || !/no new copies come in/.test(b[1]) || c[0] !== 100 || /no new copies/.test(c[1])) no('empty cache', `${at}: ${JSON.stringify([a, b, c])}`);
    }
    const says = (run, id) => pg.evaluate(([run, id]) => { const L = window.lab; if (run) { L.run(L.cur.def.exps.findIndex(e => new RegExp(run).test(e.t))); for (let k = 0; k < 60; k++) L.tick(L.cur, .1); } else { L.cur.N[id].down = true; for (let k = 0; k < 30; k++) L.tick(L.cur, .1); } L.pick(id); return document.getElementById('st-note').textContent + '|' + document.getElementById('pbody').textContent; }, [run, id]);
    await go('#k8s'); await says('circuit breaker', 'pay'); let t = await says('', 'pay'); if (!/^Down/.test(t) || /answering with a fallback/.test(t)) no('texts', `a broken part answers: ${t.slice(0, 200)}`);
    await go('#tail'); t = await says('Show 20', 'big'); if (/reads all 5,000 rows/.test(t)) no('texts', 'the long lists are still read whole'); await pg.evaluate(() => window.lab.pick(null)); t = await says('Add four', 'big'); if (!/reads all 5,000 rows/.test(t)) no('texts', 'the text of another experiment stays');
    step('caches without a source, and texts about broken parts');
  })(),
]);

await finish();
