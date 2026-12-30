// One game per level, the bread prizes, and the sliders that bring the
// JavaScript diagrams to life. The robot's 3D view is in models.js.
{
const $ = id => document.getElementById(id), esc = Course.esc;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bread = (k, cls = '') => `<svg class="br ${cls}" viewBox="0 0 80 64" aria-hidden="true"><use href="#b-${k}"/></svg>`;

/* ---------- prizes ---------- */
const PRIZE = { web: ['pretzel', 'pretzel'], html: ['toast', 'slice of toast'], css: ['bun', 'iced bun'], js: ['croissant', 'croissant'], ts: ['tin', 'tin loaf'], server: ['bagel', 'bagel'], sql: ['rye', 'rye loaf'], ship: ['baguette', 'baguette'] };
const an = w => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;
const drawPrizes = () => {
  const n = Course.won.length;
  for (const [id, [k, name]] of Object.entries(PRIZE)) { const on = Course.won.includes(id); $('pz-' + id).innerHTML = bread(k, on ? '' : 'off') + `<span>${on ? 'You won ' + an(name) : 'Win ' + an(name)}</span>`; }
  $('shelf').innerHTML = LEVELS.map(l => { const [k, name] = PRIZE[l.id], on = Course.won.includes(l.id); return `<li class="${on ? '' : 'off'}">${bread(k)}<b>${name[0].toUpperCase() + name.slice(1)}</b><a href="#game-${l.id}">${on ? 'Play again' : 'Play ' + l.short}</a></li>`; }).join('');
  $('shelf-say').textContent = n === 8 ? 'All eight breads baked. The shop can open.' : n ? `${n} of 8 breads on the shelf.` : 'The shelf is empty. Every level has a game, and every game wins you a bread.';
  $('nav-breads').textContent = `Breads ${n}/8`;
};
document.querySelectorAll('.game').forEach(g => { const id = g.dataset.g; g.querySelector('.gh').insertAdjacentHTML('beforeend', `<div class="prize" id="pz-${id}"></div>`); });
const crumbs = box => {
  if (calm) return;
  const w = box.clientWidth, y0 = Math.min(box.clientHeight * .5, 420);
  for (let i = 0; i < 34; i++) {
    const c = document.createElement('i'); c.className = 'crumb'; c.style.cssText = `left:${w / 2}px;top:${y0}px;background:${['#f7df1e', '#e44d26', '#ffffff', '#d9822b', '#ff9fbe'][i % 5]}`; box.append(c);
    const dx = (Math.random() - .5) * w * .9, up = 120 + Math.random() * 260, r = Math.random() * 720;
    c.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .6}px,${-up}px) rotate(${r / 2}deg)`, opacity: 1, offset: .4, easing: 'ease-in' }, { transform: `translate(${dx}px,${260}px) rotate(${r}deg)`, opacity: 0 }], { duration: 1300 + Math.random() * 500, easing: 'ease-out' }).onfinish = () => c.remove();
  }
};
const win = id => { if (!Course.won.includes(id)) { Course.won = [...Course.won, id]; Course.save(); } drawPrizes(); crumbs($('game-' + id)); };
const dots = (n, all) => `<p class="rd" role="img" aria-label="Round ${Math.min(n + 1, all)} of ${all}">${Array.from({ length: all }, (_, i) => `<i class="${i < n ? 'on' : i === n ? 'at' : ''}"></i>`).join('')}</p>`;
const shake = el => { if (!calm) el.animate([{ translate: '0' }, { translate: '-7px' }, { translate: '6px' }, { translate: '-4px' }, { translate: '0' }], 260); };
const drop = el => { if (!calm) el.animate([{ translate: '0 -18px', opacity: .2 }, { translate: '0 3px', opacity: 1, offset: .7 }, { translate: '0' }], 280); };

/* ================= level 0: put the trip in order ================= */
{
  const S = [['You press Enter on crumb.example', ''], ['The browser asks DNS where crumb.example is', 'The browser only has a name so far. Who can turn a name into an address?'], ['DNS answers with an IP address', 'DNS can only answer after somebody asks it.'], ['The browser asks the server for the page', 'It needs the IP address before it can reach the server.'], ['The server sends back the HTML', 'The server only speaks when it is asked.'], ['The browser finds CSS, JavaScript and pictures named in the HTML and asks for them', 'It learns those file names by reading the HTML.'], ['The finished page is on your screen', 'It is still missing files.']];
  let at, wrong, pool;
  const draw = (say = 'Tap the thing that happens first.') => {
    $('g-web').innerHTML = `<div class="g2"><ol class="track">${S.map((s, i) => `<li class="${i < at ? 'in' : ''}">${i < at ? s[0] : ''}</li>`).join('')}</ol><div><p class="path" id="or-say" role="status">${say}</p><div class="tiles">${pool.filter(i => i >= at).map(i => `<button type="button" class="tile" data-i="${i}">${S[i][0]}</button>`).join('')}</div>${at === S.length ? '<button type="button" id="or-again">Play again</button>' : ''}</div></div>`;
    if ($('or-again')) $('or-again').onclick = () => { fresh(); draw(); };
  };
  const fresh = () => { at = wrong = 0; do pool = shuffle(S.keys()); while (pool[0] === 0); };
  $('g-web').onclick = e => {
    const b = e.target.closest('.tile'); if (!b) return; const i = +b.dataset.i;
    if (i !== at) { wrong++; shake(b); $('or-say').textContent = i === 0 ? 'Try again.' : 'Not yet. ' + S[i][1]; return; }
    at++; const end = at === S.length;
    draw(end ? (wrong ? `The page is loaded, with ${wrong} wrong turn${wrong > 1 ? 's' : ''}. Try for none.` : 'The page is loaded, without one wrong turn.') : 'Right. What happens next?');
    drop($('g-web').querySelectorAll('.track li')[i]); (end ? $('or-again') : $('g-web').querySelector('.tile')).focus({ preventScroll: true }); if (end) win('web');
  };
  fresh(); draw();
}

/* ================= level 1: unscramble the page ================= */
{
  const R = [
    { goal: 'A main area with a heading and one line of text inside it.', ok: ['<main>', '<h1>Fresh bread</h1>', '<p>Baked at 6 am.</p>', '</main>'], fake: '<h1>Fresh bread<h1>', why: 'has no closing tag. It needs </h1> with a slash, or the heading never ends.' },
    { goal: 'A smaller heading, then a bullet list: rye first, bagel second.', ok: ['<h2>Today</h2>', '<ul>', '<li>Rye</li>', '<li>Bagel</li>', '</ul>'], fake: '<ol>', why: 'makes a numbered list. The goal asks for bullets.' },
    { goal: 'A form with a label, a box for an email address, and a button.', ok: ['<form>', '<label for="mail">Email</label>', '<input id="mail" type="email">', '<button>Sign up</button>', '</form>'], fake: '</input>', why: 'does not exist. An input has no content, so it never gets a closing tag.' },
  ];
  let r = 0, put, pool;
  const indent = a => { let d = 0; return a.map(l => { if (l.startsWith('</')) d = Math.max(0, d - 1); const s = '  '.repeat(d) + l; if (/^<(main|ul|ol|form)>$/.test(l)) d++; return s; }); };
  const fresh = () => { put = []; pool = shuffle([...R[r].ok, R[r].fake]); };
  const draw = moved => {
    const q = R[r], full = put.length === q.ok.length, bad = put.findIndex((l, i) => l !== q.ok[i]), won = full && bad < 0;
    const say = won ? 'That is it. The browser reads it exactly as you meant it.' : put.includes(q.fake) ? `${q.fake} ${q.why}` : full ? `Line ${bad + 1} is in the wrong place. Tap it to take it out.` : 'Tap lines to build the page from top to bottom. One line is a fake.';
    $('g-html').innerHTML = `${dots(won ? r + 1 : r, R.length)}<p class="goal">${q.goal}</p><div class="g2"><div><div class="tiles code">${pool.map((l, i) => put.includes(l) ? '' : `<button type="button" class="tile" data-i="${i}">${esc(l)}</button>`).join('')}</div><p class="path" role="status">${esc(say)}</p>${won ? `<button type="button" id="pz-next">${r + 1 < R.length ? 'Next page' : 'Play again'}</button>` : ''}</div><div class="pan"><div class="lines">${indent(put).map((l, i) => `<button type="button" data-o="${i}" class="${full && !won && i === bad ? 'bad' : ''}" aria-label="Take out ${esc(l)}">${esc(l)}</button>`).join('') || '<p>Your code goes here.</p>'}</div><iframe id="pz-out" title="The page you are building" sandbox="allow-scripts"></iframe></div></div>`;
    $('pz-out').srcdoc = Course.page('<style>body{font-family:system-ui,sans-serif;padding:4px 14px}</style>' + put.join('\n'), '', '');
    if (moved) { const l = $('g-html').querySelectorAll('.lines button'); if (l.length) drop(l[l.length - 1]); }
    if (won) { $('pz-next').focus({ preventScroll: true }); $('pz-next').onclick = () => { r = (r + 1) % R.length; fresh(); draw(); }; if (r === R.length - 1) win('html'); }
  };
  $('g-html').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.i && put.length < R[r].ok.length) { put.push(pool[b.dataset.i]); draw(true); } else if (b.dataset.i) shake(b); else if (b.dataset.o) { put.splice(b.dataset.o, 1); draw(); }
  };
  fresh(); draw();
}

/* ---------- keyboard: stay where you are ---------- */
// Most games redraw themselves, which removes the button that was just pressed. Without this,
// a keyboard player is sent back to the top of the page after every move.
const NEXT = { 'g-html': '.lines .bad, .tiles .tile', 'g-css': 'select', 'g-js': '#bt-run', 'g-ts': '.no, .bugs button', 'g-server': '#sv-go, #sv-codes .tile' };
const seen = x => !x.disabled && x.getClientRects().length > 0;
document.addEventListener('click', e => {
  const box = e.composedPath().find(x => NEXT[x.id]), now = document.activeElement; if (!box || (now !== document.body && seen(now))) return;
  for (const s of NEXT[box.id].split(', ')) { const b = [...box.querySelectorAll(s)].find(seen); if (b) return b.focus({ preventScroll: true }); }
});

/* ================= level 2: loaves on plates ================= */
{
  const J = ['flex-start', 'center', 'flex-end', 'space-between', 'space-around'], A = ['flex-start', 'center', 'flex-end'], D = ['row', 'row-reverse', 'column', 'column-reverse'];
  const P = { 'justify-content': J, 'align-items': A, 'flex-direction': D };
  const R = [
    { t: 'The plates are on the right.', w: { 'justify-content': 'flex-end' } },
    { t: 'Dead centre, please.', w: { 'justify-content': 'center', 'align-items': 'center' } },
    { t: 'Spread them out along the bottom.', w: { 'justify-content': 'space-between', 'align-items': 'flex-end' } },
    { t: 'Stack them in a column down the middle.', w: { 'flex-direction': 'column', 'align-items': 'center' } },
    { t: 'The bagel is last now. Turn the row around.', w: { 'flex-direction': 'row-reverse', 'justify-content': 'space-around', 'align-items': 'center' } },
    { t: 'From the bottom up, on the right.', w: { 'flex-direction': 'column-reverse', 'justify-content': 'space-between', 'align-items': 'flex-end' } },
  ], ITEMS = ['bagel', 'toast', 'bun'];
  let r = 0, now = {};
  const base = { display: 'flex', flexDirection: 'row', justifyContent: 'flex-start', alignItems: 'flex-start' };
  const put = (el, w) => { Object.assign(el.style, base); for (const [k, v] of Object.entries(w)) el.style.setProperty(k, v); };
  const draw = () => {
    now = Object.fromEntries(Object.keys(R[r].w).map(k => [k, P[k][0]]));
    $('g-css').innerHTML = `<div id="fl-dots">${dots(r, R.length)}</div><p class="goal">${R[r].t}</p><div class="g2"><div><div class="rule"><p>.tray {</p><p>&nbsp; display: flex;</p>${Object.keys(now).map(k => `<label>&nbsp; ${k}: <select id="fl-${k}">${P[k].map(v => `<option>${v}</option>`).join('')}</select>;</label>`).join('')}<p>}</p></div><p class="path" id="fl-say" role="status">Change the rule until every bread sits on its own plate.</p><button type="button" id="fl-next" hidden></button></div><div class="tray"><div class="ly" id="fl-plates">${ITEMS.map(i => `<div class="plate"><span>${i}</span></div>`).join('')}</div><div class="ly" id="fl-items">${ITEMS.map(i => `<div>${bread(i)}</div>`).join('')}</div></div></div>`;
    put($('fl-plates'), R[r].w); put($('fl-items'), now);
  };
  $('g-css').onchange = e => {
    const L = [...$('fl-items').children], was = L.map(x => x.getBoundingClientRect());
    L.forEach(x => x.getAnimations().forEach(a => a.cancel())); // a bread still sliding would be measured in the wrong place
    now[e.target.id.slice(3)] = e.target.value; put($('fl-items'), now);
    const is = L.map(x => x.getBoundingClientRect()), pl = [...$('fl-plates').children].map(x => x.getBoundingClientRect());
    if (!calm) L.forEach((x, i) => x.animate([{ transform: `translate(${was[i].left - is[i].left}px,${was[i].top - is[i].top}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.4,.5,1)' }));
    const on = is.filter((b, i) => Math.hypot(b.left - pl[i].left, b.top - pl[i].top) < 2).length, ok = on === 3, last = r === R.length - 1;
    $('fl-say').textContent = ok ? (last ? 'Every bread on every tray. You can lay out anything now.' : 'All three are served.') : on ? `${on} of 3 on the right plate.` : 'Not there yet. Try another value.';
    $('fl-next').hidden = !ok; if (ok) { $('fl-next').textContent = last ? 'Play again' : 'Next tray'; $('fl-dots').innerHTML = dots(r + 1, R.length); if (last) win('css'); }
  };
  $('g-css').onclick = e => { if (e.target.id === 'fl-next') { r = (r + 1) % R.length; draw(); } };
  draw();
}

/* ================= level 3: program the robot ================= */
{
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const R = [
    { t: 'Walk three tiles to the bread and pick it up.', map: () => ['S..B'], go: 'forward();\n', ans: 'forward();\nforward();\nforward();\npick();' },
    { t: 'The bread is around the corner. Turn right when you get there.', map: () => ['S..', '  .', '  B'], go: 'forward();\nforward();\n', ans: 'forward();\nforward();\nright();\nforward();\nforward();\npick();' },
    { t: 'Seven tiles, but only four lines of code. A for loop repeats what is inside its braces.', max: 4, map: () => ['S......B'], go: 'for (let i = 0; i < 2; i++) {\n  forward();\n}\npick();', ans: 'for (let i = 0; i < 7; i++) {\n  forward();\n}\npick();' },
    { t: 'Three breads on six tiles, in new places every time you press Run. Look before you pick.', map: () => ['S' + shuffle([...'BBB...']).join('')], go: 'for (let i = 0; i < 6; i++) {\n  forward();\n  if (breadHere()) {\n    \n  }\n}', ans: 'for (let i = 0; i < 6; i++) {\n  forward();\n  if (breadHere()) {\n    pick();\n  }\n}' },
    { t: 'The path has a new length every time. Walk while there is no wall ahead, turn right, and do it again.', map: () => { const w = rnd(3, 6), h = rnd(2, 4); return ['S' + '.'.repeat(w - 1), ...Array.from({ length: h }, (_, i) => ' '.repeat(w - 1) + (i === h - 1 ? 'B' : '.'))]; }, go: 'while (!wallAhead()) {\n  forward();\n}\n', ans: 'while (!wallAhead()) {\n  forward();\n}\nright();\nwhile (!wallAhead()) {\n  forward();\n}\npick();' },
  ];
  let r = 0, map, busy = false, worker;
  $('g-js').innerHTML = `<div id="bt-dots"></div><p class="goal" id="bt-goal"></p><div class="g2"><div><div class="ed"><div class="hl" id="bt-hl" hidden></div><textarea id="bt-code" spellcheck="false" aria-label="Code for the robot"></textarea></div><div class="btns keys" id="bt-keys">${['forward();', 'left();', 'right();', 'pick();', 'breadHere()', 'wallAhead()'].map(k => `<button type="button" class="tile" data-k="${k}">${k}</button>`).join('')}</div><div class="btns"><button type="button" id="bt-run">Run</button><button type="button" class="ghost" id="bt-reset">Start over</button><button type="button" class="ghost" id="bt-ans">Show me</button><button type="button" id="bt-next" hidden></button></div></div><div><canvas id="m-bot" class="m" tabindex="0" role="img" aria-label="3D view of the baker robot on a path of tiles, with bread to collect"></canvas><p class="path" id="bt-say" role="status"></p></div></div>`;
  const ta = $('bt-code'), say = t => { $('bt-say').textContent = t; };
  const line = n => { const h = $('bt-hl'); h.hidden = !n; if (n) h.style.top = 16 + (n - 1) * 24 - ta.scrollTop + 'px'; };
  const keep = () => { Course.code['bot' + r] = ta.value; Course.save(); };
  const show = () => { map = R[r].map(); Course.bot?.load(map); };
  const load = () => { ta.value = Course.code['bot' + r] ?? R[r].go; $('bt-goal').textContent = R[r].t; $('bt-dots').innerHTML = dots(r, R.length); $('bt-next').hidden = true; line(0); say('The robot does exactly what your code says, line by line.'); show(); };
  // The robot's world runs in a worker, so a loop that never ends can be stopped.
  const world = (m, code) => `const G=${JSON.stringify(m)};let x=G[0].indexOf('S'),y=0,d=0;const T=[],B=new Set();G.forEach((r,j)=>[...r].forEach((c,i)=>c==='B'&&B.add(i+','+j)));const A=B.size,V=[[1,0],[0,1],[-1,0],[0,-1]],ok=(i,j)=>!!(G[j]||'')[i]&&G[j][i]!==' ',P=(a,l)=>{T.push({a,l,x,y,d});if(T.length>200)throw{r:'long'}};let R='',N=0;const forward=l=>{const i=x+V[d][0],j=y+V[d][1];if(!ok(i,j)){P('bump',l);throw{r:'bump'}}x=i;y=j;P('go',l)},left=l=>{d=(d+3)%4;P('left',l)},right=l=>{d=(d+1)%4;P('right',l)},pick=l=>{if(!B.delete(x+','+y)){P('miss',l);throw{r:'empty'}}P('pick',l)},wallAhead=()=>!ok(x+V[d][0],y+V[d][1]),breadHere=()=>B.has(x+','+y);try{(()=>{"use strict";\n${code}\n})()}catch(e){R=e&&e.r||'!'+(e&&e.message||e);const m=/:(\\d+):\\d+\\)?$/m.exec(e&&e.stack||'');if(m)N=m[1]-1}postMessage({T,R,N,left:B.size,all:A});`;
  const SAY = { bump: 'Bump. There is no tile there, so the robot stopped.', empty: 'There is no bread on this tile, so pick() failed.', long: 'That is over 200 moves. Your loop has nothing that makes it stop.', stuck: 'Your loop never ends, so the robot was switched off. Something inside a loop has to make its condition false.' };
  const finish = (d, code) => {
    busy = false; if (!d.R || !d.T.length) line(0);
    const text = code.replace(/\/\/.*/g, ''), bare = /\b(forward|left|right|pick|wallAhead|breadHere)\b(?!\s*\()/.exec(text), n = text.split('\n').filter(l => l.trim()).length, q = R[r], many = /\b(forward|left|right|pick)\(\s*(\d+)\s*\)/.exec(text);     // notes are not code
    if (many && (d.left || SAY[d.R])) return say(`${many[1]}() always ${{ forward: 'walks one tile', pick: 'picks one bread' }[many[1]] || 'turns once'}, so the ${many[2]} does nothing. Write the command again for every step, or use a loop.`);
    if (bare && (d.left || SAY[d.R])) return say(`${bare[1]} needs brackets to do anything: ${bare[1]}(). Without them you only name it.`);
    if (d.R) { if (d.N) line(d.N); return say(SAY[d.R] || `Your code has an error${d.N ? ' on line ' + d.N : ''}: ${d.R.slice(1)}`); }
    if (d.left) return say(d.T.length ? `The program ended, but ${d.all > 1 ? `${d.left} of ${d.all} breads ${d.left === 1 ? 'is' : 'are'}` : 'the bread is'} still there.` : 'Nothing happened. Add a command such as forward();');
    if (q.max && n > q.max) return say(`You got the bread, but in ${n} lines. Use the loop to do it in ${q.max}.`);
    const last = r === R.length - 1; say(last ? 'Your program works on paths it has never seen. That is what programming is for.' : 'Got it.');
    $('bt-dots').innerHTML = dots(r + 1, R.length); $('bt-next').hidden = false; $('bt-next').textContent = last ? 'Play again' : 'Next job'; if (last) win('js');
  };
  const run = () => {
    if (busy) return; busy = true; $('bt-next').hidden = true; show(); $('m-bot')?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); say('Running…');
    const code = ta.value, src = code.split('\n').map((l, i) => l.replace(/\b(forward|left|right|pick)\(\s*\d*\s*\)/g, `$1(${i + 1})`)).join('\n');
    const url = URL.createObjectURL(new Blob([world(map, src)], { type: 'text/javascript' }));
    const done = d => { clearTimeout(t); worker?.terminate(); URL.revokeObjectURL(url); Course.bot ? Course.bot.play(d.T.slice(0, 60), line, () => finish(d, code)) : finish(d, code); };
    const t = setTimeout(() => done({ T: [], R: 'stuck', left: 1, all: 1 }), 1500);
    try { worker = new Worker(url); worker.onmessage = e => done(e.data); worker.onerror = e => { e.preventDefault(); done({ T: [], R: '!' + e.message.replace(/^Uncaught (SyntaxError: )?/, ''), N: Math.min(e.lineno - 1, code.split('\n').length), left: 1, all: 1 }); }; }
    catch { done({ T: [], R: '!this browser blocks background scripts, so the robot cannot run', left: 1, all: 1 }); }
  };
  $('bt-run').onclick = run; $('bt-next').onclick = () => { if (busy) return; r = (r + 1) % R.length; load(); };
  $('bt-reset').onclick = () => { if (busy) return; delete Course.code['bot' + r]; Course.save(); load(); };
  $('bt-ans').onclick = () => { ta.value = R[r].ans; keep(); say('Here is one way to do it. Read it first, then press Run.'); };
  $('bt-keys').onclick = e => { const k = e.target.dataset.k; if (!k) return; const a = ta.selectionStart, v = ta.value, stmt = k.endsWith(';'), pre = stmt && a && !/(^|\n)[ ]*$/.test(v.slice(0, a)) ? '\n' : ''; ta.setRangeText(pre + k + (stmt && v[a] !== '\n' ? '\n' : ''), a, ta.selectionEnd, 'end'); keep(); if (matchMedia('(pointer:fine)').matches) ta.focus(); };
  ta.addEventListener('input', keep); ta.addEventListener('scroll', () => line(0));
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
  document.addEventListener('bot-ready', () => map && Course.bot.load(map)); Course.loadBot = load;
}

/* ================= level 4: catch the bug ================= */
{
  const R = [
    { c: ['let price: number = 4.8;', 'price = 5;', 'price = "free";', 'price = price + 1;'], b: 2, m: "Type 'string' is not assignable to type 'number'.", w: 'price was declared as a number, so it stays one.' },
    { c: ['interface Bread { name: string; price: number }', '', 'const rye: Bread = { name: "Rye", price: 4.8 };', 'console.log(rye.name);', 'console.log(rye.prize);'], b: 4, m: "Property 'prize' does not exist on type 'Bread'. Did you mean 'price'?", w: 'JavaScript would print undefined and say nothing. This catches typos.' },
    { c: ['function total(price: number, qty: number) {', '  return price * qty;', '}', '', 'total(4.8, 2);', 'total(4.8);'], b: 5, m: 'Expected 2 arguments, but got 1.', w: 'In JavaScript, 4.8 times undefined quietly becomes NaN, which means "not a number".' },
    { c: ['type Status = "fresh" | "sold out";', '', 'let today: Status = "fresh";', 'today = "sold out";', 'today = "stale";'], b: 4, m: "Type '\"stale\"' is not assignable to type 'Status'.", w: 'A union type is a closed list, and "stale" is not on it.' },
    { c: ['interface Bread { name: string; tags?: string[] }', '', 'function countTags(bread: Bread) {', '  console.log(bread.name.length);', '  return bread.tags.length;', '}'], b: 4, m: "'bread.tags' is possibly 'undefined'.", w: 'The question mark says tags may be missing. Check first: bread.tags ? bread.tags.length : 0' },
  ];
  let r = 0, miss = 0;
  const draw = (hit, no) => {
    const q = R[r], last = r === R.length - 1;
    $('g-ts').innerHTML = `${dots(hit ? r + 1 : r, R.length)}<div class="bugs">${q.c.map((l, i) => l ? `<button type="button" data-i="${i}" class="${hit && i === q.b ? 'hit' : no === i ? 'no' : ''}" ${hit ? 'disabled' : ''}><i>${i + 1}</i><code>${esc(l)}</code></button>` : `<p><i>${i + 1}</i></p>`).join('')}</div><p class="path" role="status">${hit ? `<b class="msg">${esc(q.m)}</b><br>${esc(q.w)}${last ? `<br>You found all five with ${miss} wrong guess${miss === 1 ? '' : 'es'}.` : ''}` : no === undefined ? 'One line would be underlined in red. Tap it.' : `Line ${no + 1} is fine. Check the types it uses against where they were declared.`}</p>${hit ? `<button type="button" id="bg-next">${last ? 'Play again' : 'Next bug'}</button>` : ''}`;
    if (hit) { $('bg-next').focus({ preventScroll: true }); $('bg-next').onclick = () => { if (last) miss = 0; r = (r + 1) % R.length; draw(); }; if (last) win('ts'); }
  };
  $('g-ts').onclick = e => { const b = e.target.closest('.bugs button'); if (!b) return; const i = +b.dataset.i; if (i === R[r].b) draw(true); else { miss++; draw(false, i); shake($('g-ts').querySelector('.no')); } };
  draw();
}

/* ================= level 5: you are the server ================= */
{
  const Q = [
    ['GET', '/api/breads', 'A visitor, not signed in', '', 200, 'Anyone may read the list.'], ['GET', '/api/breads/2', 'A visitor, not signed in', '', 200, 'Bread 2 exists, and anyone may read it.'],
    ['GET', '/api/breads/99', 'A visitor, not signed in', '', 404, 'There is no bread 99.'], ['GET', '/api/cakes', 'Ana, a customer', '', 404, 'No route has that path.'],
    ['POST', '/api/orders', 'Ana, a customer', '{ "bread_id": 1, "qty": 2 }', 201, 'Everything checks out, and a new order now exists.'], ['POST', '/api/orders', 'Ben, a customer', '{ "bread_id": 4, "qty": 1 }', 201, 'A new order was created.'],
    ['POST', '/api/orders', 'A visitor, not signed in', '{ "bread_id": 1, "qty": 2 }', 401, 'You don\'t know who this is yet, so ask them to sign in.'], ['POST', '/api/orders', 'Ana, a customer', '{ "bread_id": 1, "qty": "lots" }', 400, 'qty has to be a number.'],
    ['POST', '/api/orders', 'Ben, a customer', '{ "qty": 3 }', 400, 'bread_id is missing.'], ['DELETE', '/api/breads/3', 'Ana, a customer', '', 403, 'You know who Ana is, and Ana is not staff.'],
    ['DELETE', '/api/breads/3', 'A visitor, not signed in', '', 401, 'Not signed in comes first: you don\'t know who is asking.'], ['DELETE', '/api/breads/3', 'Fay, staff', '', 200, 'Staff may delete, and bread 3 exists.'],
    ['GET', '/api/breads', 'A visitor, not signed in', '', 500, 'The request was fine. Your side broke.', 'Your code crashed: the database did not answer'],
  ], CODES = [[200, 'OK'], [201, 'Created'], [400, 'Bad request'], [401, 'Sign in first'], [403, 'Not allowed'], [404, 'Not found'], [500, 'Server error']], N = 10, SEC = 16;
  let q = [], at = -1, good = 0, anim, slow = calm;
  const card = () => {
    const [m, p, who, body, , , boom] = q[at];
    $('sv-in').innerHTML = `<div class="req pan"><p class="wh"><b>${m}</b> <code>${p}</code></p><p>From: ${who}</p>${body ? `<p>Body: <code>${esc(body)}</code></p>` : ''}${boom ? `<p class="boom">${boom}</p>` : ''}</div><div class="fuse"><i id="sv-fuse"></i></div>`;
    drop($('sv-in').querySelector('.req')); anim?.cancel(); anim = null;
    if (!slow) { anim = $('sv-fuse').animate([{ width: '100%' }, { width: '0%' }], { duration: SEC * 1000, fill: 'forwards' }); anim.onfinish = () => answer(0); }
    $('sv-dots').innerHTML = dots(at, N); $('sv-codes').hidden = false; $('sv-go').hidden = true;
  };
  const answer = c => {
    if (at < 0) return; const [m, p, , , right, why] = q[at], ok = c === right; good += ok; anim?.cancel(); anim = null;
    $('sv-say').innerHTML = `<span class="was">Last request: <code>${m} ${p}</code></span><b>${ok ? 'Right, ' + right + '.' : c ? `That was ${right}, not ${c}.` : `Too slow. The answer was ${right}.`}</b> ${esc(why)}`; if (!ok) shake($('sv-in'));
    if (++at < N) return card();
    at = -1; const pass = good >= 8; $('sv-dots').innerHTML = dots(N, N); $('sv-in').innerHTML = `<div class="req pan end"><p class="wh"><b>${good} of ${N}</b></p><p>${pass ? 'The shop ran smoothly all morning.' : 'You need 8 to win the bagel. Keep the rules in view and try again.'}</p></div>`;
    $('sv-codes').hidden = true; $('sv-go').hidden = false; $('sv-go').textContent = 'Play again'; if (pass) win('server');
  };
  $('g-server').innerHTML = `<div id="sv-dots">${dots(0, N)}</div><div class="g2"><div class="rules"><h4>Rules of this server</h4><table><tbody><tr><td><code>GET /api/breads</code></td><td>anyone</td></tr><tr><td><code>GET /api/breads/1</code> to <code>/4</code></td><td>anyone</td></tr><tr><td><code>POST /api/orders</code></td><td>signed in; needs bread_id and qty, both numbers</td></tr><tr><td><code>DELETE /api/breads/1</code> to <code>/4</code></td><td>staff only</td></tr></tbody></table><label class="chk"><input type="checkbox" id="sv-slow" ${calm ? 'checked' : ''}> <span>Play without the clock</span></label></div><div><div id="sv-in"><div class="req pan end"><p class="wh"><b>Ten requests are coming</b></p><p>Answer each with the right status code before the fuse burns down. ${SEC} seconds each, 8 right to win.</p></div></div><div class="codesb" id="sv-codes" hidden>${CODES.map(c => `<button type="button" class="tile" data-c="${c[0]}"><b>${c[0]}</b> ${c[1]}</button>`).join('')}</div><button type="button" id="sv-go">Open the shop</button><p class="path" id="sv-say" role="status"></p></div></div>`;
  $('sv-slow').onchange = e => { slow = e.target.checked; if (at >= 0) { if (slow) { anim?.cancel(); anim = null; } else card(); } };
  document.addEventListener('visibilitychange', () => { if (anim) document.hidden ? anim.pause() : anim.play(); });     // looking something up in another tab costs no time
  $('sv-codes').onclick = e => { const b = e.target.closest('button'); if (b) answer(+b.dataset.c); };
  $('sv-go').onclick = () => { const first = CODES.map(c => shuffle(Q).find(x => x[4] === c[0])); q = shuffle([...first, ...shuffle(Q.filter(x => !first.includes(x))).slice(0, N - first.length)]); at = good = 0; $('sv-say').textContent = ''; card(); };
}

/* ================= level 6: who took the last rye? ================= */
{
  const SEED = `CREATE TABLE staff(id INTEGER PRIMARY KEY,name TEXT,job TEXT,shoes TEXT);
INSERT INTO staff VALUES(1,'Ana','baker','white'),(2,'Ben','driver','blue'),(3,'Chi','cashier','red'),(4,'Dev','baker','blue'),(5,'Eli','cleaner','white'),(6,'Fay','manager','blue');
CREATE TABLE door_log(id INTEGER PRIMARY KEY,staff_id INTEGER,room TEXT,time TEXT);
INSERT INTO door_log VALUES(1,6,'pantry','05:40'),(2,1,'kitchen','05:50'),(3,2,'pantry','06:12'),(4,3,'shop','06:20'),(5,4,'pantry','06:31'),(6,5,'pantry','06:44'),(7,6,'office','06:50'),(8,1,'pantry','07:15');
CREATE TABLE said(staff_id INTEGER,words TEXT);
INSERT INTO said VALUES(1,'I came in after seven for flour.'),(2,'I put the flour sacks in the pantry.'),(3,'I was at the till.'),(4,'I never go near the pantry.'),(5,'I mopped the pantry floor.'),(6,'I was in my office.');`;
  const NAMES = ['Ana', 'Ben', 'Chi', 'Dev', 'Eli', 'Fay'], names = v => [...new Set(v.flat().filter(x => NAMES.includes(x)))].sort().join();
  const C = [
    { t: 'The last rye vanished from the pantry between 06:00 and 07:00. Find those rows in door_log.', h: 'You need WHERE with two conditions joined by AND: one for room, one for time. BETWEEN takes two values.', a: "SELECT *\nFROM door_log\nWHERE room = 'pantry'\n  AND time BETWEEN '06:00' AND '07:00';", ok: (c, v) => Object.entries({ staff_id: '2,4,5', id: '3,5,6', time: '06:12,06:31,06:44', name: 'Ben,Dev,Eli' }).some(([k, rows]) => c.includes(k) && v.map(x => x[c.indexOf(k)]).sort().join() === rows), f: 'Three people went in: numbers 2, 4 and 5.' },
    { t: 'Numbers are not names. JOIN door_log with staff to see who they are.', h: 'Keep your WHERE. Add JOIN staff ON staff.id = door_log.staff_id, and select staff.name.', a: "SELECT staff.name, door_log.time\nFROM door_log\nJOIN staff ON staff.id = door_log.staff_id\nWHERE room = 'pantry'\n  AND time BETWEEN '06:00' AND '07:00';", ok: (c, v) => names(v) === 'Ben,Dev,Eli', f: 'Ben, Dev and Eli were in the pantry.' },
    { t: 'There is a blue shoe print in the flour. Which of the three wear blue shoes?', h: "Add one more condition: AND shoes = 'blue'", a: "SELECT staff.name, staff.shoes\nFROM door_log\nJOIN staff ON staff.id = door_log.staff_id\nWHERE room = 'pantry'\n  AND time BETWEEN '06:00' AND '07:00'\n  AND shoes = 'blue';", ok: (c, v) => names(v) === 'Ben,Dev', f: 'Ben and Dev wear blue shoes.' },
    { t: 'Everybody was asked where they were. Read what the two of them said.', h: 'The words are in the table called said. JOIN it with staff on staff_id to see who said what.', a: "SELECT staff.name, said.words\nFROM said\nJOIN staff ON staff.id = said.staff_id\nWHERE staff.name IN ('Ben', 'Dev');", ok: (c, v) => v.flat().includes('I never go near the pantry.') && v.flat().includes('I put the flour sacks in the pantry.'), f: 'One of these two statements cannot be true.' },
  ];
  let step = 0, db;
  $('g-sql').innerHTML = `<div id="dt-dots"></div><p class="goal" id="dt-goal"></p><div class="g2"><div><textarea id="dt-code" spellcheck="false" aria-label="SQL for the investigation">SELECT *\nFROM door_log;</textarea><div class="btns"><button type="button" id="dt-run">Run query</button><button type="button" class="ghost" id="dt-hint">Hint</button><button type="button" class="ghost" id="dt-ans">Show me</button></div><p class="path" id="dt-say" role="status"></p></div><div><div class="pan rows" id="dt-out"><p>Tables you can search:</p><p><code>staff (id, name, job, shoes)</code></p><p><code>door_log (id, staff_id, room, time)</code></p><p><code>said (staff_id, words)</code></p></div><ol class="clues" id="dt-clues"></ol><div class="btns" id="dt-acc" hidden></div></div></div>`;
  const draw = () => {
    $('dt-dots').innerHTML = dots(step, C.length + 1); $('dt-goal').textContent = step < C.length ? C[step].t : 'You have every clue. Who took the last rye?';
    $('dt-clues').innerHTML = C.slice(0, step).map(c => `<li>${c.f}</li>`).join(''); $('dt-acc').hidden = step < C.length;
    if (step >= C.length) $('dt-acc').innerHTML = NAMES.map(n => `<button type="button" class="tile" data-n="${n}">${n}</button>`).join('');
  };
  const run = async () => {
    const o = $('dt-out');
    try {
      if (!db) o.textContent = 'Opening the case file…';
      const SQL = await Course.sqlEngine(), q = $('dt-code').value;
      if (!db) { const d = new SQL.Database(); d.run(SEED + 'PRAGMA query_only = 1;'); db = d; }     // evidence can be read, never changed
      const res = Course.ask(db, q).at(-1);
      if (!res) { o.textContent = 'Nothing to run yet. Start with SELECT.'; return; }
      o.innerHTML = Course.answer(res);
      if (step < C.length && res.rows.length && C[step].ok(res.columns, res.rows)) { $('dt-say').textContent = 'New clue: ' + C[step].f; step++; draw(); drop($('dt-clues').lastElementChild); } else if (step < C.length) $('dt-say').textContent = `${Course.some(res.rows.length, 'row')}. That does not answer the question yet.`;
    } catch (e) {
      if (!db) { o.innerHTML = `<p class="err">${esc(e.message || e)}</p>`; $('dt-say').textContent = 'Your query is fine. The database has not arrived yet.'; return; }
      if (/readonly/.test(e.message || e)) { o.innerHTML = '<p class="err">You can only read the evidence.</p>'; $('dt-say').textContent = 'A detective never changes the case file. Use SELECT.'; return; }
      o.innerHTML = `<p class="err">${esc(e.message || e)}</p>`; $('dt-say').textContent = 'The database could not read that. Check commas and quotes near the word it names.'; }
  };
  $('dt-run').onclick = run; $('dt-hint').onclick = () => { $('dt-say').textContent = step < C.length ? C[step].h : 'Compare each statement with the door log.'; };
  $('dt-ans').onclick = () => { if (step < C.length) { $('dt-code').value = C[step].a; $('dt-say').textContent = 'Read it, then press Run query.'; } };
  $('dt-code').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
  $('dt-acc').onclick = e => {
    const n = e.target.dataset.n; if (n === 'again') { step = 0; $('dt-code').value = 'SELECT *\nFROM door_log;'; $('dt-say').textContent = ''; draw(); return; } if (!n) return;
    if (n !== 'Dev') { shake(e.target); $('dt-say').textContent = n === 'Ben' ? 'Ben admits being in the pantry, and the log agrees. Look for the lie.' : `${n} does not fit the clues. Check the shoes and the times.`; return; }
    $('dt-say').textContent = 'Case closed. Dev says "I never go near the pantry", but the door log has Dev there at 06:31, in blue shoes.'; $('dt-dots').innerHTML = dots(5, 5); $('dt-acc').innerHTML = '<button type="button" data-n="again">New investigation</button>'; win('sql');
  };
  draw();
}

/* ================= level 7: ship it from the terminal ================= */
{
  const T = [['Choose the files to save', 'git add .'], ['Save them with a message', 'git commit -m "Add bread list"'], ['Make a branch for the basket', 'git switch -c add-basket'], ['Save the basket on that branch', 'git add .   and then   git commit -m "Add basket"'], ['Go back to main', 'git switch main'], ['Bring the basket into main', 'git merge add-basket'], ['Send it to GitHub', 'git push']];
  let g, past = [], hp = 0;
  const sha = () => Math.random().toString(16).slice(2, 9).padEnd(7, 'a');
  $('g-ship').innerHTML = `<div class="g2"><div class="term"><div id="gt-log" role="log"></div><form id="gt-form"><label for="gt-in" id="gt-ps"></label><input id="gt-in" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="type a command"></form></div><div><ol class="todo" id="gt-todo"></ol><div class="btns"><button type="button" class="ghost" id="gt-hint">Give me the command</button><button type="button" class="ghost" id="gt-again">Start over</button></div></div></div><div class="pan graph"><svg id="gt-svg" viewBox="0 0 370 170" role="img" aria-label="Your commits and branches"></svg></div>`;
  const log = (t, c = '') => { const p = document.createElement('p'); p.className = c; p.textContent = t; $('gt-log').append(p); $('gt-log').scrollTop = 1e6; };
  const tip = () => g.br[g.on], row = c => c.b === 'main' ? 52 : 118;
  const graph = () => {
    const X = i => 64 + i * 150, dot = g.cs.map((c, i) => `${c.p >= 0 ? `<path d="M${X(c.p)} ${row(g.cs[c.p])}C${X(c.p) + 75} ${row(g.cs[c.p])} ${X(i) - 75} ${row(c)} ${X(i)} ${row(c)}" fill="none" stroke="${c.b === 'main' ? '#17141c' : '#e44d26'}" stroke-width="6"/>` : ''}`).join('') + g.cs.map((c, i) => `<circle cx="${X(i)}" cy="${row(c)}" r="15" fill="${c.b === 'main' ? '#17141c' : '#e44d26'}" stroke="#fff" stroke-width="4"/><text x="${X(i)}" y="${row(c) + 35}" text-anchor="middle" font-size="16">${esc(c.m.length > 15 ? c.m.slice(0, 14) + '…' : c.m)}</text>`).join('');
    const tags = {}; for (const [b, i] of Object.entries(g.br)) if (i >= 0) (tags[i] ??= []).push(b);
    $('gt-svg').innerHTML = `<g fill="#17141c">${dot}${Object.entries(tags).map(([i, bs]) => bs.map((b, k) => { const cut = q => q.slice(0, 11), w = cut(b).length * 9.7 + 18, x = X(+i) + 20, y = row(g.cs[i]) - 40 - k * 32; return `<rect x="${x}" y="${y}" width="${w}" height="26" fill="${b === g.on ? '#f7df1e' : '#fff'}" stroke="#17141c" stroke-width="2"/><text x="${x + 9}" y="${y + 18}" font-size="16" font-weight="700" font-family="JetBrains Mono,monospace">${esc(cut(b))}</text>`; }).join('')).join('')}${g.cs.length ? '' : '<text x="20" y="90" font-size="16">Your saved versions will appear here.</text>'}</g>`;
  };
  const draw = () => { $('gt-ps').textContent = `crumb (${g.on}) $`; $('gt-todo').innerHTML = T.map((t, i) => `<li class="${i < g.n ? 'on' : i === g.n ? 'at' : ''}">${t[0]}</li>`).join(''); graph(); };
  const did = n => { if (g.n === n) { g.n++; if (n === 2) { g.dirty = true; g.files.push('basket.js'); log('You write basket.js, the code for the basket. It is not saved in Git yet.', 'nt'); } } };
  const begin = n => {
    if (n in g.br) return log(`fatal: a branch named '${n}' already exists`, 'er'); if (!/^[\w./-]+$/.test(n)) return log(`fatal: '${n}' is not a valid branch name`, 'er'); if (tip() < 0) return log('Make your first commit before you branch off.', 'er'); if (Object.keys(g.br).length > 1) return log('One extra branch is enough for this game.', 'nt');
    g.br[n] = tip(); g.side = n; return true;
  };
  const cmds = {
    status() { log(`On branch ${g.on}\n${g.staged ? 'Changes to be committed:\n  ' + g.files.at(-1) : g.dirty ? 'Changes not staged for commit:\n  ' + g.files.at(-1) + '\n(use "git add" to include them)' : 'nothing to commit, working tree clean'}`); },
    add(a) { if (!a[0]) return log('Nothing specified, nothing added.', 'er'); if (!['.', '*', '-A', '--all', ...g.files].includes(a[0])) return log(`fatal: pathspec '${a[0]}' did not match any files`, 'er'); if (g.files.slice(0, -1).includes(a[0])) return log(`${a[0]} has not changed since your last commit, so there is nothing new to add.`, 'nt'); if (g.dirty) { g.dirty = false; g.staged = true; log(`${g.files.at(-1)} is ready to be saved. Git itself prints nothing here.`, 'nt'); did(0); } },
    commit(a, raw) {
      raw = raw.replace(/\s--message[\s=]/, ' -m ');
      const am = /^-am$/.test(a[0]); if (am && g.dirty) { g.dirty = false; g.staged = true; did(0); }
      if (!g.staged) return log(g.dirty ? 'no changes added to commit (use "git add")' : 'nothing to commit, working tree clean', 'er');
      const m = raw.match(/\s-a?m\s*(?:"([^"]+)"|'([^']+)'|([^\s"']+)(?:\s+(\S+))?)/), msg = m && (m[1] || m[2] || m[3]);
      if (!m && (raw.split('"').length % 2 === 0)) return log('That quote is never closed. Put one " before the message and one after it.', 'er');
      if (m?.[4]) return log(`error: pathspec '${m[4]}' did not match any files\nA message with spaces needs quotes: git commit -m "${raw.slice(m.index).replace(/^\s-a?m\s*/, '')}"`, 'er');
      if (!msg) return log('A commit needs a message. Add -m "what you changed".', 'er');
      const c = { h: sha(), m: msg, b: g.on, p: tip() }; g.cs.push(c); g.br[g.on] = g.cs.length - 1; g.staged = false; log(`[${g.on} ${c.h}] ${msg}\n 1 file changed`); did(g.on === 'main' ? 1 : 3);
    },
    switch(a) {
      const make = ['-c', '-b', '--create'].includes(a[0]), n = make ? a[1] : a[0]; if (!n) return log('fatal: missing branch name', 'er');
      if (make) { if (!begin(n)) return; g.on = n; log(`Switched to a new branch '${n}'`); return did(2); }
      if (!(n in g.br)) return log(`fatal: invalid reference: ${n}`, 'er'); if (n === g.on) return log(`Already on '${n}'`);
      if (g.dirty || g.staged) return log('Commit your work first, so nothing gets lost.', 'er'); g.on = n; log(`Switched to branch '${n}'`); did(n === 'main' ? 4 : 2);
    },
    checkout(a) { cmds.switch(a); },
    branch(a) {
      if (/^(-d|-D|--delete)$/.test(a[0])) return log('Old branches can stay in this game. Nothing was deleted.', 'nt');
      if (a[0] && a[0][0] !== '-') { if (begin(a[0])) log(`The branch ${a[0]} is made. Git itself prints nothing here. You are still on ${g.on}, so the next step is: git switch ${a[0]}`, 'nt'); return; }
      log(Object.keys(g.br).map(b => (b === g.on ? '* ' : '  ') + b).join('\n'));
    },
    merge(a) { if (!(a[0] in g.br)) return log(`merge: ${a[0] || ''} - not something we can merge`, 'er'); if (g.br[a[0]] <= tip()) { log('Already up to date.'); if (a[0] === g.on && a[0] !== 'main') log(`You are on ${g.on}. Merge brings a branch into the one you are on, so switch to main first.`, 'nt'); return; } const old = g.cs[tip()].h; g.br[g.on] = g.br[a[0]]; log(`Updating ${old}..${g.cs[tip()].h}\nFast-forward\n basket.js | 24 ++++++++++`); log('main simply moved forward to your newest commit.', 'nt'); did(5); },
    log() { let i = tip(); if (i < 0) return log(`fatal: your current branch '${g.on}' does not have any commits yet`, 'er'); const o = []; while (i >= 0) { o.push(g.cs[i].h + ' ' + g.cs[i].m); i = g.cs[i].p; } log(o.join('\n')); },
    push() { if (g.on !== 'main') return log(`fatal: The current branch ${g.on} has no upstream branch.\n${g.n >= 6 ? 'Switch to main first' : 'Merge it into main first'}, then push main.`, 'er'); if (tip() < 0) return log('error: nothing to push yet', 'er'); log(`To github.com:you/crumb.git\n   ${g.cs[tip()].h}  main -> main`); if (g.n === 6) { did(6); log('The host saw your push, ran the tests and built the site. crumb.example is live.', 'ok'); win('ship'); } else if (g.n < 6) log('That is on GitHub now, but the basket is not in it yet.', 'nt'); },
    config() { log('Saved. Real Git prints nothing here.', 'nt'); }, remote() { log('This project is already connected to GitHub, so git push is enough.', 'nt'); },
    init() { log('Reinitialized existing Git repository in crumb/.git/'); },
  };
  const run = raw => {
    raw = raw.trim().replace(/[“”„]/g, '"').replace(/[‘’]/g, "'"); if (!raw) return; past.push(raw); hp = past.length; log(`$ ${raw}`, 'cmd'); const w = raw.split(/\s+/);   // phones type curly quotes
    if (w[0] === 'clear') $('gt-log').textContent = ''; else if (w[0] === 'ls') log(g.files.join('  ')); else if (w[0] === 'help' || /^(--)?help$/.test(w[1])) log('Try: git status, git add, git commit, git switch, git branch, git merge, git log, git push', 'nt');
    else if (w[0].toLowerCase() !== 'git') log(`${w[0]}: command not found. Git commands start with the word git.`, 'er'); else if (!w[1]) log('usage: git <command>. For example: git status', 'er'); else if (!Object.hasOwn(cmds, w[1])) log(`git: '${w[1]}' is not a git command here. Type help to see the ones you can use.`, 'er'); else cmds[w[1]](w.slice(2), raw);
    draw();
  };
  const fresh = () => { g = { cs: [], br: { __proto__: null, main: -1 }, on: 'main', dirty: true, staged: false, files: ['index.html'], n: 0 }; $('gt-log').textContent = ''; log('You wrote index.html, a list of breads. Get it online, one command at a time.', 'nt'); draw(); };
  $('gt-form').onsubmit = e => { e.preventDefault(); const i = $('gt-in'); run(i.value); i.value = ''; };
  $('gt-in').onkeydown = e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); hp = Math.max(0, Math.min(past.length, hp + (e.key === 'ArrowUp' ? -1 : 1))); e.target.value = past[hp] ?? ''; } };
  $('gt-hint').onclick = () => { if (g.n >= T.length) return; const two = g.n === 3; $('gt-in').value = g.n > 4 && g.on !== 'main' ? 'git switch main' : two ? (g.dirty ? 'git add .' : 'git commit -m "Add basket"') : g.n === 2 && g.side ? 'git switch ' + g.side : T[g.n][1].replace('add-basket', g.side || 'add-basket'); $('gt-in').focus({ preventScroll: true }); };
  $('gt-again').onclick = fresh; fresh();
}

/* ================= JavaScript diagrams you can play with ================= */
{
  const money = n => n.toFixed(2);
  $('fm').addEventListener('input', () => { const p = +$('fm').value; $('fm-o').textContent = $('fm-in').textContent = money(p); $('fm-out').textContent = money(p + 1); });
  const fork = () => { const n = +$('if-n').value; $('if-o').textContent = n; $('if-svg').dataset.on = n > 0; $('if-q').textContent = `${n} > 0 ?`; };
  $('if-n').addEventListener('input', fork); fork();
  const P = [4, 9, 2, 7], pipe = () => {
    const k = +$('pp-k').value, m = +$('pp-m').value, keep = P.filter(p => p < k), out = keep.map(p => p * m); $('pp-ko').textContent = k; $('pp-mo').textContent = m;
    $('pp-f').textContent = `.filter(p => p < ${k})`; $('pp-t').textContent = `.map(p => p * ${m})`; $('pp-1').innerHTML = P.map(p => `<i class="${p < k ? '' : 'x'}">${p}</i>`).join(''); $('pp-2').innerHTML = out.map(p => `<i>${p}</i>`).join('') || '<span>an empty array</span>'; $('pp-3').innerHTML = `<i class="r">${out.reduce((a, b) => a + b, 0)}</i>`;
  };
  $('pp-k').addEventListener('input', pipe); $('pp-m').addEventListener('input', pipe); pipe();
}

document.querySelectorAll('.game textarea').forEach(Course.plain);
const begin = () => { drawPrizes(); Course.loadBot(); document.addEventListener('course-done', drawPrizes); };
Course.ready ? begin() : document.addEventListener('course-ready', begin);
}
