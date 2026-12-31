// Serves the site from this folder and opens it in a real browser.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { createHash } = require('node:crypto');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' };
const SIZES = { desktop: { width: 1280, height: 860 }, phone: { width: 390, height: 844 }, small: { width: 360, height: 780 } };

const serve = () => new Promise(ok => {
  const s = http.createServer((req, res) => {
    const name = req.url.split('?')[0], file = path.join(ROOT, name === '/' ? 'index.html' : decodeURIComponent(name));
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  }).listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, stop: () => { s.closeAllConnections(); s.close(); } }));
});

// Fonts and libraries come from the internet once, then from this folder.
const CACHE = path.join(ROOT, 'node_modules', '.cache', 'course-tests');
const fromCache = async route => {
  const url = route.request().url(), file = path.join(CACHE, createHash('sha1').update(url).digest('hex'));
  if (!fs.existsSync(file)) {
    const res = await route.fetch(), body = await res.body(); if (!res.ok()) return route.fulfill({ response: res });
    fs.mkdirSync(CACHE, { recursive: true }); const tmp = `${file}.${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify({ type: res.headers()['content-type'], body: body.toString('base64') })); fs.renameSync(tmp, file);
  }
  const { type, body } = JSON.parse(fs.readFileSync(file, 'utf8'));
  return route.fulfill({ contentType: type, headers: { 'access-control-allow-origin': '*' }, body: Buffer.from(body, 'base64') });
};

// The graphics card draws the 3D much faster than the processor does.
const launch = () => chromium.launchServer({ args: process.platform === 'win32' ? ['--use-angle=d3d11'] : [] });
// On a busy computer a browser can hang while closing. Give it five seconds, then end that one browser.
const close = async own => {
  let timer; const late = new Promise(ok => { timer = setTimeout(ok, 5000, true); });
  if (await Promise.race([own.close(), late])) await own.kill();
  clearTimeout(timer);
};

// start() gives { open, stop }. open() returns a page plus the list of problems it reported.
async function start() {
  // npm test shares one browser (see run.js). A test file run by itself starts its own.
  const site = await serve(), shared = process.env.COURSE_BROWSER, own = shared ? null : await launch(), browser = await chromium.connect(shared || own.wsEndpoint());
  const open = async ({ size = 'desktop', calm = true, dark = false, saved, offline } = {}) => {
    const phone = size !== 'desktop';
    const ctx = await browser.newContext({ viewport: SIZES[size], hasTouch: phone, isMobile: phone, reducedMotion: calm ? 'reduce' : 'no-preference', colorScheme: dark ? 'dark' : 'light' });
    await ctx.route(/^https:/, r => (offline ? r.abort() : fromCache(r)).catch(() => {}));
    const page = await ctx.newPage(), problems = [];
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => problems.push('error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) problems.push('console: ' + m.text()); });
    if (saved) await page.addInitScript(s => { if (top === self && !sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('webdev-course', JSON.stringify(s)); } }, saved);
    await page.goto(site.url, { waitUntil: 'load', timeout: 30000 });
    return Object.assign(page, { problems, saved: () => page.evaluate(() => JSON.parse(localStorage.getItem('webdev-course') || '{}')) });
  };
  const stop = async () => { site.stop(); await browser.close(); if (own) await close(own); };      // leaving a shared browser only ends this file's sessions
  return { open, url: site.url, stop };
}

module.exports = { start, launch, close, SIZES };
