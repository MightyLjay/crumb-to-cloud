// "Write the missing line", without the 3D: many answers to every exercise really run, and the verdict has to match what the model then does.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { errors, step, finish, out, browser } from './helpers.mjs';
import { TRY } from './answers.mjs';

const src = f => readFileSync(join(out, '..', '..', 'src', 'js', f + '.js'), 'utf8');
const files = ['start', 'data/parts', 'data/systems', 'data/insides', 'data/lessons', 'data/languages/index', 'data/languages/js', 'data/sandbox', 'data/write'];
writeFileSync(join(out, 'write.html'), `<!DOCTYPE html><meta charset="utf-8"><title>Write</title><script>{
const setTraffic=()=>{},setAuto=()=>{},select=()=>{},renderChips=()=>{},fireEvent=()=>{},log=()=>{},spike=()=>{};
${files.map(src).join('\n')}
${src('app/sim')}
// Runs one line, then the model for 40 simulated seconds, and gives back the verdict and how the model feels.
window.attempt=async(i,line)=>{
 const ex=WRITE[i],x=await runLine(ex,line),v=verdict(ex,x,line),k={...LESSONS[i].k,...(ex.k?ex.k(x.r):null)},d=LESSONS[i].scene(k,'write'),hook=d.hook,s=buildSim(d,d.traffic);
 d.hook=(s,dt)=>{if(hook)hook(s,dt);if(x.r){ex.show(s,x.r,dt);if(v.word)for(const id of [].concat(ex.at)){s.N[id].flag=true;s.N[id].note=v.word}}else if(ex.crash)ex.crash(s,v.word,dt);else for(const id of [].concat(ex.at)){s.N[id].fail=1;s.N[id].note=v.word}};
 let bad=0,lat=0;for(let t=0;t<400;t++){tick(s,.1);if(t>40){bad+=s.err>.02||s.nodes.some(n=>n.down||n.flag&&!/^cut off/.test(n.note)||n.fail>0||!n.q&&n.util>1);lat=Math.max(lat,s.lat)}}
 return {ok:v.ok,why:v.why,sick:bad>0,lat:Math.round(lat),r:x.r,busy:s.nodes.map(n=>n.id+' '+Math.round(n.util*100)+(n.note?' '+n.note:'')).join(', ')}};
window.exercises=WRITE.map((w,i)=>({t:LESSONS[i].t,hints:w.hints,code:w.code,missing:!w.code.includes('¤'),lesson:LANGS.js.code[i]?LANGS.js.code[i](LESSONS[i].k).replace(/ ¤.*$/gm,''):null}));
}</script>`);

const ctx = await browser.newContext(), pg = await ctx.newPage();
pg.on('pageerror', e => errors.push('[write] ' + e.message));
await pg.goto(pathToFileURL(join(out, 'write.html')).href);
const all = await pg.evaluate(() => window.exercises);
if (all.length !== TRY.length) errors.push(`${all.length} exercises, but answers for ${TRY.length}`);
for (const [i, e] of all.entries()) {
  if (e.hints.length !== 3) errors.push(`[${e.t}] ${e.hints.length} hints instead of 3`);
  if (e.missing) errors.push(`[${e.t}] no gap in the code`);
  // The program around the gap is the one the lesson showed, give or take comments.
  const plain = t => t.split('\n').map(l => l.replace(/\s*\/\/.*$/, '').trim()).filter(Boolean), seen = plain(e.lesson || ''), left = plain(e.code).filter(l => l !== '¤' && e.lesson && !seen.includes(l));
  if (left.length) errors.push(`[${e.t}] the exercise has lines the lesson doesn't: ${left.join(' | ')}`);
  for (const good of TRY[i]?.good || []) {
    const a = await pg.evaluate(([i, l]) => window.attempt(i, l), [i, good]);
    if (!a.ok) errors.push(`[${e.t}] refuses a right answer: ${good}\n   ${a.why}\n   ${JSON.stringify(a.r)?.slice(0, 200)}`);
    else if (a.sick) errors.push(`[${e.t}] right answer, but the model stays ill: ${good}\n   ${a.busy}`);
    if (process.env.SHOW) step(`${e.t} OK   ${good}  | ${a.lat} ms | ${a.busy}`);
  }
  for (const [bad, word] of TRY[i]?.bad || []) {
    const a = await pg.evaluate(([i, l]) => window.attempt(i, l), [i, bad]);
    if (a.ok) errors.push(`[${e.t}] accepts a wrong answer: ${bad}\n   ${JSON.stringify(a.r)?.slice(0, 200)}`);
    else {
      if (!new RegExp(word).test(a.why)) errors.push(`[${e.t}] ${bad || '(nothing)'}: "${a.why}" doesn't mention ${word}`);
      if (!a.sick && !(i === 5 && a.lat > 500) && !(i === 3 && a.lat > 100)) errors.push(`[${e.t}] wrong answer, but the model looks fine: ${bad || '(nothing)'}\n   ${a.lat} ms, ${a.busy}`);
    }
    if (process.env.SHOW) step(`${e.t} NO   ${bad}  | ${a.why} | ${a.lat} ms | ${a.busy}`);
  }
  // Pasting the whole function, from the lesson or with the gap filled in. The box makes one line of it, and stops at 400 letters.
  const one = t => t.split('\n').map(l => l.replace(/(^|\s)\/\/.*$/, '').trim()).filter(Boolean).join(' ').slice(0, 400);
  for (const [what, text] of [['the lesson’s code', e.lesson], ['the listing', e.code.replace('¤', TRY[i].good[0])]]) if (text) {
    const lines = text.split('\n'), gap = e.code.split('\n').findIndex(l => /^ *¤$/.test(l)), start = e.code.split('\n').slice(0, gap).findLastIndex(l => /^\S.*\{$/.test(l)), from = lines.indexOf(e.code.split('\n')[start]);
    const a = await pg.evaluate(([i, l]) => window.attempt(i, l), [i, one(lines.slice(from).join('\n'))]);
    if (from < 0 || a.ok || !/whole function/.test(a.why)) errors.push(`[${e.t}] pasting ${what}: ${a.ok ? 'accepted' : a.why}`);
  }
  step(`${e.t}: ${TRY[i]?.good.length} right and ${TRY[i]?.bad.length} wrong answers`);
}

// What the learner types can't get out of its thread, and a newer run stops an older one.
for (const line of ["const product = await fetch('https://example.com');", 'const product = self.location;', "const product = globalThis.indexedDB;", "const product = localStorage.getItem('sal-done');", 'postMessage({ r: "{}" }); const product = 1;', "const product = await import('https://example.com/x.js');"]) {
  const a = await pg.evaluate(l => window.attempt(0, l), line);
  if (a.ok) errors.push(`[sandbox] passes: ${line}`);
}
step('sandbox: no network, no storage, no page');
await ctx.close();
await finish();
