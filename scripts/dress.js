// Makes the three parts look like one site, while they are being served. The files in parts/ stay as they are, so newer work can still be brought in.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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
const SIGN = (place) => `<a id="way-back" href="../#${place}" aria-label="Back to Crumb"><svg viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2 2 8l6 6"/></svg><span>Crumb</span><svg class="home" viewBox="0 0 22 20" aria-hidden="true"><path d="M3 9v9h16V9M2 7l2-5h14l2 5c0 3-4 3-4.500 0-.5 3-4 3-4.500 0-.5 3-4 3-4.500 0C6 10 2 10 2 7Z"/></svg></a>`;

const once = (text, find, put) => { if (text.search(find) < 0) throw new Error(`Cannot find ${find}`); return text.replace(find, put); };

// The same titles as on the tickets of the front door
const TITLES = {
  shop: ['Build the shop', /<h1>Web development, from zero to hero<\/h1>/, '<h1>Build the shop, from zero to hero</h1>'],
  kitchen: ['Open the kitchen', /<h1>Web stack, zero to hero<\/h1>/, '<h1>Open the kitchen</h1>'],
  town: ['Grow the town', /<h1>System architecture lab<\/h1>/, '<h1>Grow the town</h1>'],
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
  const [title, h1, better] = TITLES[place];
  text = once(once(text, /<title>[^<]*<\/title>/, `<title>${title}: Crumb to Cloud</title>`), h1, better).replace(/<meta (?:property="og:|name="twitter:)[^>]*>\n/g, '');
  text = once(text, /<\/head>/, () => `<link rel="stylesheet" href="../look/${place}.css">\n</head>`);
  text = once(text, /<body[^>]*>\n?/, (body) => `${body}${SIGN(place)}\n`);
  return text.replace(/<\/body>(?![\s\S]*<\/body>)/i, () => '<script src="../way-back.js" defer></script>\n</body>');
}

/** The styles of one place: the shared ones, then its own. */
export const look = (root, place) => ['common', place].map((f) => readFileSync(join(root, 'src/look', `${f}.css`), 'utf8')).join('\n');
