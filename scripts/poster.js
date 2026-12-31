// Takes the still picture that stands in when a device cannot show 3D. Run it after the world or the camera changed:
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
const file = fileURLToPath(new URL('../src/model/poster.webp', import.meta.url));
const { size } = await sharp(await page.screenshot()).webp({ quality: 80, effort: 6 }).toFile(file);
console.log(`poster.webp ${Math.round(size / 1024)} KB`);
await s.close();
