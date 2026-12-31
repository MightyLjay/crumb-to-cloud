// How smooth is the front door on this computer's own graphics chip, and what does it download?   node scripts/speed.js
import { chromium } from 'playwright';
import { site } from '../tests/site.js';

const s = await site();
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const [name, options] of [['laptop', { viewport: { width: 1280, height: 720 } }], ['phone, processor slowed 4 times', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }]]) {
  const context = await browser.newContext(options), page = await context.newPage();
  if (options.isMobile) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(s.url);
  await page.waitForSelector('html.ready', { timeout: 60000 });
  const facts = await page.evaluate(async () => {
    const ready = Math.round(performance.now()), gl = document.createElement('canvas').getContext('webgl2'), info = gl.getExtension('WEBGL_debug_renderer_info');
    const watch = (ms) => new Promise((done) => { let n = 0, slow = 0, last = performance.now(); const end = last + ms, f = (t) => { n += 1; slow = Math.max(slow, t - last); last = t; if (t < end) requestAnimationFrame(f); else done(`${Math.round((n * 1000) / ms)} fps, slowest frame ${Math.round(slow)} ms`); }; requestAnimationFrame(f); });
    const out = { chip: gl.getParameter(info.UNMASKED_RENDERER_WEBGL).slice(0, 80), ready: `${ready} ms`, shop: await watch(2000) }, tabs = document.querySelectorAll('nav button');
    tabs[1].click(); out['into the kitchen'] = await watch(2500);
    tabs[2].click(); out['up to the town'] = await watch(2500);
    out.download = `${Math.round(performance.getEntriesByType('resource').reduce((n, r) => n + r.encodedBodySize, 0) / 1024)} KB`;
    return out;
  });
  console.log(name, JSON.stringify(facts, null, 1));
  await context.close();
}
await browser.close();
await s.close();
