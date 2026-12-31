// Lessons: progress, quizzes, live editors and the 2D interactive diagrams.
// The 3D models are in models.js.
const LEVELS = [
  { id: 'web', n: 'How the web works', short: 'Web', c: 'var(--web)', kon: 'var(--web-on)', from: 1, to: 1, make: 'Open your own index.html in the browser' },
  { id: 'html', n: 'HTML', short: 'HTML', c: 'var(--html)', kon: '#17141c', from: 1, to: 2, make: 'A recipe page with a photo, lists and a form' },
  { id: 'css', n: 'CSS', short: 'CSS', c: 'var(--css)', kon: '#fff', from: 3, to: 5, make: 'Style the recipe so it works on a phone' },
  { id: 'js', n: 'JavaScript', short: 'JavaScript', c: 'var(--js)', kon: '#17141c', from: 6, to: 11, make: 'A shopping basket, then a quiz game' },
  { id: 'ts', n: 'TypeScript', short: 'TypeScript', c: 'var(--ts)', kon: '#fff', from: 12, to: 13, make: 'Rewrite the basket with types' },
  { id: 'server', n: 'The server', short: 'Server', c: 'var(--server)', kon: '#fff', from: 14, to: 17, make: 'An API that lists and adds breads' },
  { id: 'sql', n: 'SQL', short: 'SQL', c: 'var(--sql)', kon: '#fff', from: 18, to: 19, make: 'A guestbook that remembers its messages' },
  { id: 'ship', n: 'Build and ship', short: 'Ship it', c: 'var(--ship)', kon: '#17141c', from: 20, to: 24, make: 'One portfolio project, live on the web' },
];
const Course = { done: [], won: [], ready: false };

{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'webdev-course';
const editors = ['t-html', 't-css', 't-js', 't-sql', 'pg-html', 'pg-css', 'pg-js'];
const code = {};

const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ done: Course.done, won: Course.won, code })); } catch {} };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

/* ---- when the browser translates the page, code stays code ---- */
const CODE = 'code,pre,.tree,.opts,.prog,.vars b,.mach b,.mach span,.pipe i,.comp b,.sem span,.shape em,.btns.col,.tiles.code,.keys,.lines,.rule,.rows table,.res table,.term .cmd,.term .er,.term p[class=""],#gt-ps,output';
const keep = x => { if (x.matches?.(CODE)) x.translate = false; x.querySelectorAll?.(CODE).forEach(y => { y.translate = false; }); };
keep(document.body); new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(keep))).observe(document.body, { childList: true, subtree: true });

/* ---- code colouring and copy buttons ---- */
const WORDS = 'const let function return if else for of in new async await try catch throw import from export default interface type string number boolean true false def package func struct SELECT FROM WHERE ORDER BY'.split(' ').join('|');
document.querySelectorAll('pre[data-l]').forEach(pre => {
  const l = pre.dataset.l, src = pre.textContent;
  const note = l === 'html' ? '<!--[\\s\\S]*?-->' : /^(py|sh)$/.test(l) ? '#.*' : '\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/';
  const re = new RegExp(`(${note})|("(?:[^"\\\\\\n]|\\\\.)*"|\`[^\`]*\`)|(<\\/?[a-zA-Z][\\w-]*|<!DOCTYPE)|\\b(${WORDS})\\b|\\b(\\d+(?:\\.\\d+)?)\\b`, 'g');
  let out = '', i = 0;
  for (const m of src.matchAll(re)) {
    const k = m[1] ? 'c' : m[2] ? 's' : m[3] ? 't' : m[4] ? 'k' : 'n';
    out += esc(src.slice(i, m.index)) + `<span class="${l === 'html' && k === 'k' ? '' : k}">${esc(m[0])}</span>`;
    i = m.index + m[0].length;
  }
  pre.innerHTML = out + esc(src.slice(i));
  const box = document.createElement('div'); box.className = 'pre';
  pre.replaceWith(box);
  const b = document.createElement('button'); b.type = 'button'; b.className = 'copy'; b.textContent = 'Copy';
  b.onclick = async () => {
    try { await navigator.clipboard.writeText(src); b.textContent = 'Copied'; } catch { b.textContent = 'Select it and press Ctrl+C'; }
    setTimeout(() => b.textContent = 'Copy', 1800);
  };
  box.append(b, pre);
});
// Code that is wider than its box can be scrolled with the arrow keys too.
const reach = t => { t.scrollWidth > t.clientWidth ? t.tabIndex = 0 : t.removeAttribute('tabindex'); };
const wide = new ResizeObserver(es => es.forEach(e => reach(e.target))), boxes = document.querySelectorAll('.pre>pre,figure>.scroll');
boxes.forEach(b => wide.observe(b)); document.fonts.ready.then(() => boxes.forEach(reach));      // the real font is wider than the fallback
// CSS cannot see that a preview frame has the focus, so mark the frame that Tab moved into.
let tabbed = false;
addEventListener('keydown', e => { tabbed = e.key === 'Tab'; }, true); addEventListener('pointerdown', () => { tabbed = false; }, true);
addEventListener('blur', () => setTimeout(() => { const f = document.activeElement; if (tabbed && f?.tagName === 'IFRAME') f.classList.add('in'); }));
addEventListener('focus', () => document.querySelectorAll('iframe.in').forEach(f => f.classList.remove('in')));

/* ---- running code in a sandboxed frame ---- */
// A loop that never ends would freeze the page, and saved code runs again on the
// next visit. So every while and for condition also calls _loop(), which stops
// the program once it has kept the page busy for too long.
const guard = src => {
  const re = /\/\/.*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\[\s\S])*`|\b(while|for)\s*\(|[([{]|[)\]}]|;|\//g;
  const open = []; let out = '', from = 0, m;
  const add = (i, t) => { out += src.slice(from, i) + t; from = i; };
  while ((m = re.exec(src))) {
    const t = m[0], end = re.lastIndex;
    if (t === '/') {                                              // a division, or the start of a pattern such as /["(]/
      if (!/(?:^|[=(,:[!&|?{};+*%~^<>-]|\breturn|\btypeof)$/.test(src.slice(0, m.index).trimEnd())) continue;
      const p = /^\/(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\//.exec(src.slice(m.index)); if (p) re.lastIndex = m.index + p[0].length;
    } else if (m[1] && src[m.index - 1] !== '.') { if (m[1] === 'while') add(end, '_loop(),'); open.push(m[1]); }
    else if (m[1] || '([{'.includes(t)) open.push('');
    else if (')]}'.includes(t)) { if (open.pop() === 'for') { const b = /^\s*\{/.exec(src.slice(end)); b ? add(end + b[0].length, '_loop();') : add(end, ' if(!_loop());else '); } }   // for…of can grow its own list. The else keeps a later else where it was
    else if (t === ';' && open.at(-1) === 'for') { add(end, /^\s*;/.test(src.slice(end)) ? '_loop()' : '_loop(),'); open[open.length - 1] = ''; }
  }
  return out + src.slice(from);
};
const LINES = 300;
const REPORT = `<script>
var _n=0,_s=0,_c=0;function _loop(){if(++_n&63)return true;var t=performance.now();if(!_s){_s=t;setTimeout(function(){_s=0})}else if(t-_s>600)throw new Error('This loop never ended, so it was stopped. Something inside a loop has to make its condition false.');return true}
function _p(t,bad,stop){if(!stop&&++_c>${LINES}){if(_c>${LINES}+1)return;t='Only the first ${LINES} lines are shown.'}var o=document.getElementById('_o');if(!o){o=document.createElement('div');o.id='_o';o.style.cssText='font:15px/1.6 ui-monospace,Consolas,monospace;padding:4px 0;white-space:pre-wrap';document.body.appendChild(o)}
var l=document.createElement('div');l.textContent=t;if(bad)l.style.cssText='color:#a3240a;font-weight:bold';o.appendChild(l);if(stop)document.documentElement.scrollTop=1e7;parent.postMessage({course:1,line:t,stop:!!stop},'*')}
function _v(a){if(a instanceof Error)return a.message;if(a instanceof Element)return '<'+a.tagName.toLowerCase()+'>';if(typeof a!=='object')return String(a);try{return JSON.stringify(a)}catch(e){return String(a)}}
function _w(bad){return function(){_p([].map.call(arguments,_v).join(' '),bad)}}
console.log=console.info=console.debug=console.table=_w();console.warn=console.error=_w(1);
alert=function(t){_p('alert: '+_v(t))};confirm=function(t){_p('confirm: '+_v(t)+' (answered yes)');return true};
prompt=function(t,d){_p('prompt: '+_v(t)+' (no box opens here, so the answer is '+(d===undefined?'null':JSON.stringify(String(d)))+')');return d===undefined?null:String(d)};
function _x(m){_p(String(m).replace(/^(Uncaught )?(Error: )?/,''),1,1)}
onerror=function(m){_x(m);return true};addEventListener('unhandledrejection',function(e){e.preventDefault();_x(e.reason)});<\/script>`;
const page = (h, c, j) => `<!DOCTYPE html><meta charset="utf-8"><style>${c}</style><body>${REPORT}${h.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script)/gi, (_, a, b, z) => a + guard(b) + z)}<script>${guard(j).replace(/<\/script/gi, '<\\/script')}<\/script>`;

const CSS_PAGE = '<h1>Crumb bakery</h1><ul class="breads"><li>Sourdough</li><li>Bagel</li><li>Rye</li></ul><button>Order now</button>';
const parse = s => new DOMParser().parseFromString(s, 'text/html');
// The preview itself says whether its button is round. Reading the code instead would miss a forgotten bracket.
const LOOK = `if (parseFloat(getComputedStyle(document.querySelector('button')).borderTopLeftRadius) > 0) parent.postMessage({ course: 1, line: 'round' }, '*')`;
const CHECKS = {
  html: s => parse(s).querySelectorAll('ul li').length >= 3 && 'Done. The list has a third bread.',
  css: (s, out) => out.includes('round') && 'Done. The button has round corners.',
  js: (s, out) => out.some(l => +(l.match(/^Total: ([\d.]+)$/) || [])[1] >= 10) && 'Done. The basket adds up to 10 or more.',
};

// Reset puts the first code back and offers the learner's own code back until they type again.
const reset = (b, ids, after) => {
  const name = b.textContent; let old; const offer = v => { old = v; b.textContent = v ? 'Undo reset' : name; };
  b.onclick = () => {
    const now = ids.map(i => $(i).value), put = old || ids.map(i => $(i).defaultValue);
    ids.forEach((i, k) => { $(i).value = put[k]; if (put[k] === $(i).defaultValue) delete code[i]; else code[i] = put[k]; });
    offer(!old && now.some((v, k) => v !== put[k]) ? now : null); save(); after();
  };
  ids.forEach(i => $(i).addEventListener('input', () => offer(null)));
};
const plain = t => { t.setAttribute('autocapitalize', 'off'); t.setAttribute('autocorrect', 'off'); t.autocomplete = 'off'; };
document.querySelectorAll('textarea').forEach(plain);
document.querySelectorAll('.try[data-mode]').forEach(box => {
  const mode = box.dataset.mode, ta = box.querySelector('textarea');
  const fr = document.createElement('iframe'); fr.setAttribute('sandbox', 'allow-scripts'); fr.title = 'Result of your ' + mode.toUpperCase();
  const foot = document.createElement('div'); foot.className = 'foot';
  foot.innerHTML = `${mode === 'js' ? '<button type="button" class="go">Run</button>' : ''}<button type="button" class="ghost">Reset code</button><p role="status"></p>`;
  box.append(fr, foot);
  const say = foot.querySelector('p'); let out = [], stop = '';
  const check = () => { say.textContent = stop ? 'Your code stopped. ' + stop : CHECKS[mode](ta.value, out) || 'Challenge not finished yet.'; };
  const run = () => {
    out = []; stop = '';
    fr.srcdoc = mode === 'html' ? page(`<style>body{font-family:system-ui,sans-serif;padding:16px}</style>` + ta.value, '', '')
      : mode === 'css' ? page(CSS_PAGE, ta.value, LOOK) : page('', 'body{padding:12px}', ta.value);
    check();
  };
  addEventListener('message', e => { if (e.source === fr.contentWindow && e.data?.course) { out.push(e.data.line); if (e.data.stop) stop ||= e.data.line; check(); } });
  let t; ta.addEventListener('input', () => { code[ta.id] = ta.value; save(); if (mode !== 'js') { clearTimeout(t); t = setTimeout(run, 250); } });
  foot.querySelector('.go')?.addEventListener('click', run);
  reset(foot.querySelector('.ghost'), [ta.id], run);
  ta._run = run;
});

/* ---- switch a language off, and the full playground ---- */
const src = k => $('pg-' + k).defaultValue;
const showLayers = () => {
  const h = $('ly-html').checked, c = $('ly-css').checked, j = $('ly-js').checked;
  $('ly-out').srcdoc = page(h ? src('html') : '', h && c ? src('css') : '', h && j ? src('js') : '');
  $('ly-say').textContent = !h ? 'Nothing at all. CSS has nothing to paint and JavaScript has nothing to control, so HTML always comes first.'
    : c && j ? 'All three are on. Press the button in the page: the basket counts up.'
    : c ? 'It still looks right, but the button does nothing when you press it.'
    : j ? 'It is plain and unstyled, but the button still counts.'
    : 'Only the content is left: text and a button that does nothing. You can still read it.';
};
['ly-html', 'ly-css', 'ly-js'].forEach(i => $(i).addEventListener('change', showLayers));
const runPg = () => { $('pg-out').srcdoc = page($('pg-html').value, $('pg-css').value, $('pg-js').value); };
$('pg-run').onclick = runPg;
reset($('pg-reset'), ['pg-html', 'pg-css', 'pg-js'], runPg);
['pg-html', 'pg-css', 'pg-js', 't-sql'].forEach(i => $(i).addEventListener('input', e => { code[i] = e.target.value; save(); }));
// Phones turn "quotes" into curly ones, which no language here accepts.
document.addEventListener('input', e => {
  const t = e.target; if (t.tagName !== 'TEXTAREA' || !/[“”„‘’]/.test(t.value)) return;
  const at = t.selectionStart; t.value = t.value.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'"); t.setSelectionRange(at, at);
}, true);
document.querySelectorAll('textarea').forEach(t => t.addEventListener('keydown', e => {      // Ctrl+Enter runs
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); t.id.startsWith('pg') ? runPg() : t.id === 't-sql' ? runSql() : t._run(); }
}));

/* ---- CSS level ---- */
const spec = () => {
  const [a, b, c] = ['sp-a', 'sp-b', 'sp-c'].map(i => $(i).checked);
  $('sp-btn').style.background = c ? 'orchid' : b ? 'gold' : a ? 'orange' : '#e9e9ed';
  $('sp-say').textContent = c ? '#buy wins. One id beats any number of classes.' : b ? '.order wins. A class beats an element name.' : a ? 'button wins, because nothing else is set.' : 'No rule, so the browser uses its own grey.';
};
['sp-a', 'sp-b', 'sp-c'].forEach(i => $(i).addEventListener('change', spec));
const flex = () => {
  const [d, j, a, g] = ['fx-dir', 'fx-jus', 'fx-ali', 'fx-gap'].map(i => $(i).value);
  Object.assign($('fx').style, { flexDirection: d, justifyContent: j, alignItems: a, gap: g });
  $('fx-say').innerHTML = `<b>justify-content</b> works along the ${d === 'row' ? 'row, left to right' : 'column, top to bottom'}. <b>align-items</b> works across it, ${d === 'row' ? 'top to bottom' : 'left to right'}.`;
};
['fx-dir', 'fx-jus', 'fx-ali', 'fx-gap'].forEach(i => $(i).addEventListener('change', flex));
$('rs-f').innerHTML = '<div></div>'.repeat(7);
const resp = () => {
  const w = +$('rs').value, n = w < 600 ? 1 : w < 900 ? 2 : 3;
  $('rs-o').textContent = w; $('rs-f').style.cssText = `width:${w / 12}%;grid-template-columns:repeat(${n},minmax(0,1fr))`;
};
$('rs').addEventListener('input', resp);

/* ---- server language tabs ---- */
const tabs = $('langs'), list = tabs.querySelector('[role=tablist]'), panels = [...tabs.querySelectorAll('[role=tabpanel]')];
const pick = i => { panels.forEach((p, k) => p.hidden = k !== i); [...list.children].forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; }); };
panels.forEach((p, i) => {
  p.id = 'lang-' + i; p.setAttribute('aria-labelledby', 'tab-' + i);
  const d = document.createElement('div'), [file, ...cmd] = p.dataset.run.split('|'); d.innerHTML = `<p>${esc(p.dataset.w)}</p><p>To run it, save it as <code>${file}</code> and type ${cmd.map(c => `<code>${c}</code>`).join(', then ')}.</p>`; p.prepend(d);
  const b = document.createElement('button'); b.type = 'button'; b.id = 'tab-' + i; b.textContent = p.dataset.n; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', p.id);
  b.onclick = () => pick(i);
  b.onkeydown = e => { const n = panels.length, k = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key]; if (k !== undefined) { e.preventDefault(); pick(k); list.children[k].focus(); } };
  list.append(b);
});
pick(0);

/* ---- SQL runner: SQLite compiled to JavaScript, loaded when first needed ---- */
const SEED = `CREATE TABLE breads(id INTEGER PRIMARY KEY,name TEXT,price REAL,stock INTEGER);
INSERT INTO breads VALUES(1,'Sourdough',5.5,12),(2,'Bagel',2,30),(3,'Rye',4.8,0),(4,'Focaccia',6.2,5);
CREATE TABLE orders(id INTEGER PRIMARY KEY,bread_id INTEGER REFERENCES breads(id),customer TEXT,qty INTEGER);
INSERT INTO orders VALUES(1,1,'Ana',2),(2,2,'Ben',6),(3,1,'Chi',1),(4,4,'Ana',1);`;
let db, engine;
const sqlEngine = () => engine ??= new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-asm.js';
  s.onload = () => initSqlJs().then(ok, no); s.onerror = () => { engine = null; no(new Error('The database could not be downloaded. Check your connection and press Run again.')); };
  document.head.append(s);
});
const getDb = async () => {
  const SQL = await sqlEngine();
  if (!db) { db = new SQL.Database(); db.run(SEED); }
  return db;
};
const ROWS = 1000;
// ask() runs every statement. A SELECT gives columns and rows, anything else a count of changed rows.
const ask = (d, q) => {
  const out = [];
  for (const st of d.iterateStatements(q)) {
    const columns = st.getColumnNames(), rows = []; while (rows.length < ROWS && st.step()) rows.push(st.get());      // a query can go on for ever
    const verb = (/^(?:\s|--.*|\/\*[\s\S]*?\*\/)*(\w+)/.exec(st.getSQL()) || [])[1]?.toUpperCase();
    out.push({ columns, rows, changed: /^(INSERT|UPDATE|DELETE|REPLACE)$/.test(verb) ? d.getRowsModified() : null });
  }
  return out;
};
const some = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const answer = r => r.columns.length ? `<table><thead><tr>${r.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.rows.map(v => `<tr>${v.map(x => `<td>${x === null ? 'NULL' : esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>${r.rows.length ? '' : '<p>No rows match. The query is fine, but nothing in the table fits it.</p>'}${r.rows.length < ROWS ? '' : `<p>Only the first ${ROWS} rows are shown.</p>`}`
  : `<p>Done. ${r.changed === null ? 'The database has changed.' : some(r.changed, 'row') + ' changed.'} Use SELECT to see it.</p>`;
const TABLES = 'Tables: breads (id, name, price, stock) and orders (id, bread_id, customer, qty)';
const sqlFoot = document.createElement('div'); sqlFoot.className = 'foot';
sqlFoot.innerHTML = `<button type="button">Run</button><button type="button" class="ghost">Reset database</button><p role="status">${TABLES}</p>`;
$('sql-try').append(sqlFoot);
// Some endless queries cannot be stopped. The mark stays behind when the page had to be closed, so the saved query does not lock the next visit too.
const HUNG = KEY + '-hung', mark = on => { try { on ? localStorage.setItem(HUNG, 1) : localStorage.removeItem(HUNG); } catch {} }, hung = () => { try { return !!localStorage.getItem(HUNG); } catch { return false; } };
async function runSql() {
  const o = $('sql-out'), q = $('t-sql').value, say = sqlFoot.querySelector('p'); say.textContent = TABLES;
  if (!db) o.textContent = 'Starting the database…';
  try {
    const d = await getDb(); mark(true); const res = ask(d, q); mark(false);
    if (!res.length) { o.textContent = 'Nothing to run yet. Write a question such as SELECT * FROM breads;'; return; }
    o.innerHTML = res.map(answer).join('<br>');
    const r = res.at(-1), n = r.columns.indexOf('name'), names = rows => rows.map(v => v[n]).sort().join();
    if (n >= 0 && r.rows.length && /\bstock\b/i.test(q) && names(r.rows) === d.exec('SELECT name FROM breads WHERE stock <= 0')[0]?.values.flat().sort().join()) say.textContent = 'Challenge done. That is every bread that is out of stock.';
  } catch (e) { mark(false); o.innerHTML = `<p class="err">${esc(e.message || e)}</p>`; }
}
Course.sql = q => { $('t-sql').value = q; code['t-sql'] = q; save(); runSql(); };
sqlFoot.children[0].onclick = runSql;
sqlFoot.children[1].onclick = () => { db?.close(); db = null; $('t-sql').value = $('t-sql').defaultValue; delete code['t-sql']; save(); runSql(); };
const sqlSeen = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { sqlSeen.disconnect(); if (hung()) $('sql-out').textContent = 'This query did not finish last time, so it has not been started. Change it, or press Run to try again.'; else runSql(); } }, { root: document, rootMargin: '600px' });
sqlSeen.observe($('sql-try'));

/* ---- components demo ---- */
const items = [['Sourdough', 5.5, 0], ['Bagel', 2, 0], ['Rye', 4.8, 0]];
$('comp').innerHTML = `<b>&lt;App&gt;</b><div class="hd" id="cp-hd"><b>&lt;Header&gt;</b><span>Basket: <strong id="cp-n">0</strong></span></div><div class="ls"><b>&lt;BreadList&gt;</b>${items.map((b, i) => `<article id="cp-${i}"><b>&lt;BreadCard&gt;</b><strong>${b[0]}</strong><span>$${b[1].toFixed(2)}</span><button type="button" data-i="${i}">In basket: 0</button></article>`).join('')}</div>`;
const flash = el => { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); };
$('comp').onclick = e => {
  const i = e.target.dataset?.i; if (i === undefined) return;
  items[i][2]++; e.target.textContent = 'In basket: ' + items[i][2];
  $('cp-n').textContent = items.reduce((a, b) => a + b[2], 0);
  flash($('cp-' + i)); flash($('cp-hd'));
  $('cp-say').textContent = `Drawn again: the ${items[i][0]} card and the header. The other two cards were left alone.`;
};

/* ---- quizzes ---- */
const QUIZ = {
  web: [['Who sends the files when you open a page?', ['The browser', 'The server', 'DNS'], 1, 'The server sends them. DNS only gives the address, and the browser draws the result.'],
    ['Where should a secret key live?', ['On the back end', 'In the JavaScript of the page', 'In the HTML'], 0, 'Visitors can read everything on the front end, so secrets stay on the back end.']],
  html: [['In <img alt="A rye loaf">, what is alt?', ['A tag', 'An attribute', 'Content'], 1, 'It is an attribute: a name="value" setting. Screen readers read this one aloud in place of the picture.'],
    ['Which tag fits your main menu of links?', ['<div>', '<nav>', '<aside>'], 1, 'nav means navigation, so browsers and screen readers know what it is.']],
  css: [['Which one adds space outside the border?', ['padding', 'margin', 'gap'], 1, 'Margin is outside, padding is inside, and gap is the space between flex or grid children.'],
    ['.order says gold and button says orange. What colour is <button class="order">?', ['Gold', 'Orange', 'Whichever is written last'], 0, 'A class is more specific than an element name. Order in the file only decides ties.']],
  js: [['What does "5" + 1 give?', ['6', '"51"', 'An error'], 1, 'With a string on one side, + glues the two together. Number("5") + 1 gives 6.'],
    ['When does setTimeout(bake, 0) run bake?', ['Right away', 'After the current code finishes', 'Never'], 1, 'It waits in the queue until the stack is empty, even with a delay of 0.']],
  ts: [['When does TypeScript catch a wrong type?', ['While you write and build', 'When a visitor clicks', 'On the server at night'], 0, 'Types are removed before the code runs, so all checking happens earlier.'],
    ['What does price?: number mean?', ['It must be a question', 'It may be missing', 'It can be any type'], 1, 'The question mark makes it optional. If it is there, it must be a number.']],
  server: [['You ask for a page that does not exist. Which status?', ['200', '404', '500'], 1, '404 means not found. Codes starting with 4 point to a problem in the request.'],
    ['The browser already checks the form. Should the server check it too?', ['No, it is done', 'Yes, always', 'Only for passwords'], 1, 'Anyone can skip your page and send a request straight to the server.']],
  sql: [['Which part picks rows?', ['SELECT', 'WHERE', 'FROM'], 1, 'SELECT picks columns, FROM picks the table and WHERE picks rows.'],
    ['Why store bread_id in orders and not the bread name?', ['It is shorter to type', 'The name lives in one place, so a change shows everywhere', 'Names are not allowed'], 1, 'Saving each fact once means it can never disagree with itself.']],
  ship: [['What is a commit?', ['A saved version of your code', 'A live website', 'A kind of branch'], 0, 'Each commit is a save point you can go back to.'],
    ['In React, how do you change what is on screen?', ['Edit the DOM yourself', 'Change the state', 'Reload the page'], 1, 'Change the state and React draws the component again.']],
};
const setDone = (id, on) => {
  Course.done = LEVELS.map(l => l.id).filter(x => x === id ? on : Course.done.includes(x));
  save(); drawDone();
};
document.querySelectorAll('.quiz').forEach(q => {
  const id = q.dataset.q, lv = LEVELS.findIndex(l => l.id === id), right = new Set();
  q.innerHTML = `<h3>Check yourself</h3><div class="qs">${QUIZ[id].map((x, i) => `<div><p>${esc(x[0])}</p>${x[1].map((a, k) => `<button type="button" data-i="${i}" data-k="${k}">${esc(a)}</button>`).join('')}<p class="fb" role="status"></p></div>`).join('')}</div><button type="button" class="mk"></button>`;
  q.querySelector('.qs').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const x = QUIZ[id][b.dataset.i], ok = +b.dataset.k === x[2], box = b.parentNode;
    box.querySelectorAll('button').forEach(o => o.classList.remove('yes', 'no'));
    b.classList.add(ok ? 'yes' : 'no');
    box.querySelector('.fb').textContent = ok ? 'Right. ' + x[3] : 'Not that one. Have another go.';
    ok ? right.add(b.dataset.i) : right.delete(b.dataset.i);
    if (right.size === QUIZ[id].length) setDone(id, true);
  };
  const mk = q.querySelector('.mk'); mk.id = 'mk-' + id;
  mk.onclick = () => setDone(id, !Course.done.includes(id));
  mk.dataset.lv = lv;
});

/* ---- navigation, roadmap and progress ---- */
$('toc').innerHTML = LEVELS.map(l => `<a href="#${l.id}" style="--k:${l.c}"><i></i>${l.short}</a>`).join('') + '<a href="#playground" style="--k:var(--ink)">Playground</a><a href="#roadmap" style="--k:var(--ink)">Roadmap</a>';
$('tw-list').innerHTML = LEVELS.map(l => `<label class="chk"><input type="checkbox" id="tw-${l.id}"><span>${l.n}</span></label>`).join('');
$('tw-list').onchange = e => setDone(e.target.id.slice(3), e.target.checked);
$('gantt').innerHTML = LEVELS.map(l => { const w = l.to - l.from + 1; return `<div><div><b>${l.n}</b><span>${l.make}</span></div><div class="tr"><i class="${w < 3 ? 'thin' : ''}" style="--k:${l.c};--kon:${l.kon};left:${(l.from - 1) / 24 * 100}%;width:${w / 24 * 100}%" title="${w > 1 ? `Week ${l.from} to ${l.to}` : `Week ${l.from}`}"><span>${w > 1 ? l.from + '–' + l.to : l.from}</span></i></div></div>`; }).join('');
function drawDone() {
  const d = Course.done;
  LEVELS.forEach((l, i) => {
    const on = d.includes(l.id);
    $('toc').children[i].classList.toggle('done', on); $('tw-' + l.id).checked = on;
    $('mk-' + l.id).textContent = on ? `Level ${i} is done. Undo` : `Mark level ${i} as done`;
  });
  $('tw-say').textContent = d.length === 8 ? 'All 8 floors built. Time to put your project online.' : d.length ? `${d.length} of 8 floors built.` : 'No floors yet. Finish level 0 to lay the first one.';
  document.dispatchEvent(new Event('course-done'));
}
const toc = $('toc');
let here = '';
// root: document keeps the margins working when the page is shown inside a frame from another site.
const spy = new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) here = e.target.id; else if (here === e.target.id) here = ''; });   // '' above the first level and below the last
  if (!here && $('web').getBoundingClientRect().top > 0) toc.scrollTo({ left: 0 });
  [...toc.children].forEach(a => {
    if (here && a.hash === '#' + here) { a.setAttribute('aria-current', 'true'); toc.scrollTo({ left: a.offsetLeft - 60 }); } else a.removeAttribute('aria-current');
  });
}, { root: document, rootMargin: '-30% 0px -65% 0px' });
document.querySelectorAll('section.lv').forEach(s => spy.observe(s));

/* ---- start, restoring what the learner had ---- */
const take = old => {
  const ids = LEVELS.map(l => l.id);
  Course.done = ids.filter(x => Array.isArray(old.done) && old.done.includes(x));
  Course.won = ids.filter(x => Array.isArray(old.won) && old.won.includes(x));
  for (const i of [...editors, 'bot0', 'bot1', 'bot2', 'bot3', 'bot4']) if (typeof old.code?.[i] === 'string') code[i] = old.code[i]; else delete code[i];
};
// The course can be open in two tabs. Without this, the next save in one tab erases what the other one saved.
addEventListener('storage', e => { if (e.key === KEY && e.newValue && Course.ready) { take(read()); drawDone(); } });
const boot = d => {
  take({ ...read(), ...(d?.done ? d : {}) });
  for (const i of editors) if (i in code) $(i).value = code[i];
  document.querySelectorAll('.try textarea').forEach(t => t._run?.());
  showLayers(); runPg(); spec(); flex(); resp(); drawDone();
  Course.ready = true; document.dispatchEvent(new Event('course-ready'));
};
Object.assign(Course, { esc, page, save, code, sqlEngine, ask, answer, some, plain });
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ done: Course.done, won: Course.won, code }));
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
}
