// Serves the site from this folder and opens it in a real browser.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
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

// start() gives { open, stop }. open() returns a page plus the list of problems it reported.
async function start() {
  const site = await serve(), browser = await chromium.launch();
  const open = async ({ size = 'desktop', calm = true, dark = false, saved } = {}) => {
    const phone = size !== 'desktop';
    const ctx = await browser.newContext({ viewport: SIZES[size], hasTouch: phone, isMobile: phone, reducedMotion: calm ? 'reduce' : 'no-preference', colorScheme: dark ? 'dark' : 'light' });
    const page = await ctx.newPage(), problems = [];
    page.setDefaultTimeout(8000);
    page.on('pageerror', e => problems.push('error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) problems.push('console: ' + m.text()); });
    if (saved) await page.addInitScript(s => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('webdev-course', JSON.stringify(s)); } }, saved);
    await page.goto(site.url, { waitUntil: 'load' });
    return Object.assign(page, { problems, saved: () => page.evaluate(() => JSON.parse(localStorage.getItem('webdev-course') || '{}')) });
  };
  return { open, url: site.url, stop: async () => { await browser.close(); site.stop(); } };
}

module.exports = { start, SIZES };
