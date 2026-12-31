// A page with only the data and the simulation, without the 3D. For tests that need to try many things quickly.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { errors, out, browser } from './helpers.mjs';

const src = f => readFileSync(join(out, '..', '..', 'src', 'js', f + '.js'), 'utf8');
const FILES = ['start', 'data/parts', 'data/systems', 'data/insides', 'data/lessons', 'data/languages/index', 'data/languages/js', 'data/sandbox', 'data/write', 'data/builder'];
// code: what the test wants to do in there. It can put functions on window.
export async function logic(name, code) {
  const file = join(out, `${name}.html`);
  writeFileSync(file, `<!DOCTYPE html><meta charset="utf-8"><title>${name}</title><script>{
const setTraffic=()=>{},setAuto=()=>{},select=()=>{},renderChips=()=>{},fireEvent=()=>{},log=()=>{},spike=()=>{};
${FILES.map(src).join('\n')}
${src('app/sim')}
${code}
}</script>`);
  const ctx = await browser.newContext(), pg = await ctx.newPage();
  pg.on('pageerror', e => errors.push(`[${name}] ${e.message}`));
  await pg.goto(pathToFileURL(file).href);
  return pg;
}
