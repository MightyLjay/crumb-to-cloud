// Takes the still picture that stands in when a device cannot show 3D, the picture beside a shared link, and the icon for a phone's home screen.
// Run it after the world or the camera changed:
//   npm run build && npm run poster && npm run build
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { site } from '../tests/site.js';

const [width, height] = [1440, 1080], s = await site();
const page = await s.browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
await page.goto(`${s.url}#shop`);
await page.waitForSelector('html.ready', { timeout: 60000 });
await page.addStyleTag({ content: 'main { visibility: hidden }' });
await page.evaluate(([w, h]) => window.crumb.resize(w, h, [0, 0, w, h]), [width, height]);
await page.waitForTimeout(600);
const at = (path) => fileURLToPath(new URL(path, import.meta.url)), told = (name, { size }) => console.log(`${name} ${Math.round(size / 1024)} KB`);
told('poster.webp', await sharp(await page.screenshot()).webp({ quality: 80, effort: 6 }).toFile(at('../src/model/poster.webp')));

await page.setViewportSize({ width: 1200, height: 630 });
await page.evaluate(() => localStorage.setItem('webdev-course', '{"won":["web","html","css","js","ts","server","sql","ship"]}')); // with all breads baked
await page.reload();
await page.waitForSelector('html.ready', { timeout: 60000 });
await page.addStyleTag({ content: `main { visibility: hidden } h1::after { content: 'Learn the web by growing a bakery'; display: block; margin-top: 18px; font-size: 41px; font-weight: 600; line-height: 1.12; letter-spacing: 0 }
  main h1 { visibility: visible; position: fixed; left: 50px; top: 50%; translate: 0 -50%; box-sizing: border-box; width: 420px; margin: 0; padding: 34px 36px 40px; border-radius: 28px; font-size: 80px; line-height: .94; letter-spacing: -.03em }` });
await page.evaluate(() => window.crumb.resize(1200, 630, [470, 0, 730, 630]));
await page.waitForTimeout(600);
told('share.jpg', await sharp(await page.screenshot()).jpeg({ quality: 86, mozjpeg: true }).toFile(at('../public/share.jpg')));
told('icon.png', await sharp(at('../public/icon.svg'), { density: 300 }).resize(180, 180).flatten({ background: '#0e7c86' }).png().toFile(at('../public/icon.png')));
await s.close();
