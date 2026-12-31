// Makes the three parts look like one site, while they are being served. The files in parts/ stay as they are, so newer work can still be brought in.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sharing } from './address.js';
import { retell } from './retell.js';

// Fetched from this site itself, never from somebody else's server
export const LIBRARIES = {
  'three-0147.js': 'three-0147/build/three.min.js',
  'orbit-0147.js': 'three-0147/examples/js/controls/OrbitControls.js',
  'sql-asm.js': 'sql.js/dist/sql-asm.js',
};
const FONTS = '<link rel="preload" href="../look/gabarito.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="preload" href="../look/atkinson.woff2" as="font" type="font/woff2" crossorigin>\n<link id="fonts" rel="stylesheet" href="../look/fonts.css">';
const PRECONNECT = /<link rel="preconnect" href="https:\/\/fonts\.g[^>]*>\n/g;
const lib = (name) => `src="../lib/${name}"`;

// [file, what to look for, what to put there, how often it must be there (at least)]. If a part changes too much, the build says so.
const SWAPS = {
  shop: [
    ['index.html', PRECONNECT, '', 2],
    ['index.html', /<script>\n\/\/ The fonts come from another site[\s\S]*?<\/script>\n/, '', 1],
    ['index.html', /<link id="fonts"[^>]*>/, FONTS, 1],
    ['index.html', /<meta name="claude:search"[^>]*>\n/, '', 1],
    ['index.html', /src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js"/, lib('three-0147.js'), 1],
    ['app.js', /https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/sql\.js\/1\.10\.3\/sql-asm\.js/, '../lib/sql-asm.js', 1],
    ['app.js', /const hot = window\.claude\?\.hot;\n[\s\S]*?boot\(hot\?\.data \?\? \{\}\);/, 'boot({});', 1],
    ...['index.html', 'style.css', 'app.js', 'games.js', 'models.js'].map((f) => [f, /#17141c/gi, '#12303a', 3]),
    ['style.css', /#1d1a26/gi, '#12303a', 5], ['style.css', /#38324a/gi, '#2f5261', 3], ['style.css', /#a49cb5/gi, '#a9c3cc', 3],
    ['index.html', /#e44d26/gi, '#ff7f50', 1], ['index.html', /#663399/gi, '#7446c9', 1], ['index.html', /#f7df1e/gi, '#ffd02e', 1],
    ['games.js', /#e44d26/gi, '#ff7f50', 1], ['games.js', /#f7df1e/gi, '#ffd02e', 1], ['style.css', /#f7df1e/gi, '#ffd02e', 3],
  ],
  kitchen: [
    ['index.html', PRECONNECT, '', 2],
    ['index.html', /<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, FONTS, 1],
    ['index.html', /<meta name="claude:search"[^>]*>\n/, '', 1],
    ['index.html', /src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js" integrity="[^"]*" crossorigin="anonymous"/, lib('three-0147.js'), 1],
    ['index.html', /src="https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.128\.0\/examples\/js\/controls\/OrbitControls\.js" integrity="[^"]*" crossorigin="anonymous"/, lib('orbit-0147.js'), 1],
    ['index.html', /\/\* Some hosts show this page[^\n]*\nconst HOST=[^\n]*\n/, 'const HOST=null;\n', 1],
    ['index.html', /\n if\(window\.claude&&window\.claude\.hot[^\n]*/, '', 1],
    ['index.html', /\n addEventListener\('claude:export'[\s\S]*?return r\}\)\)\);/, '', 1],
    ['index.html', /const H=window\.claude&&window\.claude\.hot;\nif\(H&&H\.ready\)H\.ready\(start\);else start\(H&&H\.data\|\|\{\}\);/, 'start({});', 1],
    ['index.html', /Geist Mono/g, 'JetBrains Mono', 8], ['index.html', /\bGeist\b/g, 'Atkinson', 4],
    ['index.html', /#14183a/gi, '#12303a', 10], ['index.html', /border-radius:4px/g, 'border-radius:12px', 20],
    ['index.html', /bars=\[\$\('#crumbs'\)/, "bars=[$('#way-back'),$('#crumbs')", 1],
    // The label a question asks about always gets a place, also when the sign takes its first choice
    ['index.html', /if\(held&&!ok\)\{/, "if(!ok&&(held||L.ok&&el.classList.contains('on')&&L.x>-8&&L.x<w+8&&L.y<h)){", 1],
  ],
  town: [
    ['index.html', PRECONNECT, '', 2],
    ['index.html', /<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, FONTS, 1],
    ['index.html', /"Schibsted Grotesk"/g, '"Atkinson Hyperlegible Next"', 1],
    ['index.html', /src="https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.147\.0\/build\/three\.min\.js"/, lib('three-0147.js'), 1],
    ['index.html', /src="https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.147\.0\/examples\/js\/controls\/OrbitControls\.js"/, lib('orbit-0147.js'), 1],
  ],
};

// One switch for day and night: what you chose last, in any place, counts everywhere. Before the first choice it is day.
const NIGHT = {
  shop: "document.documentElement.dataset.theme=n==='1'?'dark':'light'",
  kitchen: "if(n!==null){const s=JSON.parse(localStorage.getItem('webstack-v1')||'{\"v\":2}');if((s.night===true)!==(n==='1')){s.night=n==='1';localStorage.setItem('webstack-v1',JSON.stringify(s))}}",
  town: "if(n!==null)localStorage.setItem('sal-theme',n==='1'?'dark':'light')",
};
const SIGN = (place) => `<div id="all-places" role="navigation" aria-label="Crumb to Cloud"><a id="way-back" href="../#${place}" aria-label="Back to Crumb"><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2 2 8l6 6"/></svg><span>Crumb</span><svg class="home" viewBox="0 0 22 20" aria-hidden="true"><path d="M3 9v9h16V9M2 7l2-5h14l2 5c0 3-4 3-4.500 0-.5 3-4 3-4.500 0-.5 3-4 3-4.500 0C6 10 2 10 2 7Z"/></svg></a></div>`;

export const once = (text, find, put) => { if (text.search(find) < 0) throw new Error(`Cannot find ${find}`); return text.replace(find, put); };

// The same titles as on the tickets of the front door
const TITLES = {
  shop: ['Build the shop', /<h1>Web development, from zero to hero<\/h1>/, '<h1>Build the shop, from zero to hero</h1>', 'Learn to make web pages, from your first tag to a site that is online: eight levels, a game in each one, and a bread to win for the shop window.'],
  kitchen: ['Open the kitchen', /<h1>Web stack, zero to hero<\/h1>/, '<h1>Open the kitchen</h1>', 'See the machines behind every web page: 15 rooms in 3D, from HTML to databases and security, with 60 lessons and 120 questions.'],
  town: ['Grow the town', /<h1>System architecture lab<\/h1>/, '<h1>Grow the town</h1>', 'Find out what breaks when thousands of people visit at once: twelve 3D lessons, code in ten languages, and your own system to build.'],
};

/** One file of a part: with the story of Crumb, and dressed in the shared look. */
export function dress(place, file, text) {
  text = text.replaceAll('\r\n', '\n');
  if (file === 'index.html') text = retell(place, text);
  for (const [name, find, put, least] of SWAPS[place]) {
    if (name !== file) continue;
    const count = text.match(find)?.length ?? 0;
    if (count < least) throw new Error(`The look of the ${place} (${file}): found ${find} ${count} times, expected ${least} or more`);
    text = text.replace(find, () => put);
  }
  if (file !== 'index.html') return text;
  text = once(text, /<head[^>]*>\n?/, (head) => `${head}<script>try{const n=localStorage.getItem('crumb-night');${NIGHT[place]}}catch{/* storage is switched off: day */}</script>\n`);
  const [name, h1, better, words] = TITLES[place], title = `${name}: Crumb to Cloud`;
  text = once(once(text, /<title>[^<]*<\/title>/, `<title>${title}</title>`), h1, better).replace(/<meta (?:property="og:|name="(?:twitter:|description"))[^>]*>\n|<link rel="icon"[^>]*>\n/g, '');
  text = once(text, /<\/head>/, () => `<meta name="description" content="${words}">\n${sharing(`${place}/`, title, words)}\n<link rel="icon" href="../icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="../icon.png">\n<link rel="stylesheet" href="../look/${place}.css">\n</head>`);
  text = once(text, /<body[^>]*>\n?/, (body) => `${body}${SIGN(place)}\n`);
  return once(text, /<\/body>(?![\s\S]*<\/body>)/i, () => '<script src="../way-back.js" defer></script>\n</body>');
}

/** Phones from before 2024 do not know light-dark(). They get every colour once more, written out: day for all, and night where the place itself can do that. */
function written(css, place) {
  const colours = [...css.matchAll(/(--[\w-]+): light-dark\(([^(),]+), ([^(),]+)\)/g)], all = (n) => colours.map((c) => `${c[1]}: ${c[n]};`).join(' ');
  if (colours.length !== css.split('light-dark(').length - 1) throw new Error(`The look of the ${place}: use light-dark() only as "--name: light-dark(#day, #night)"`);
  const night = { kitchen: ':root[data-sky=night]', town: ':root[data-theme=dark]' }[place];
  return `@supports not (color: light-dark(#fff, #000)) {\n:root, :root[data-theme] { ${all(2)} }\n${night ? `${night} { ${all(3)} }\n` : ''}}\n`;
}
/** The styles of one place: the shared ones, then its own. */
export function look(root, place) {
  const [common, own] = ['common', place].map((f) => readFileSync(join(root, 'src/look', `${f}.css`), 'utf8')), print = own.lastIndexOf('@media print');
  return print < 0 ? `${common}\n${own}${written(common + own, place)}` : `${common}\n${own.slice(0, print)}${written(common + own, place)}${own.slice(print)}`;
}
