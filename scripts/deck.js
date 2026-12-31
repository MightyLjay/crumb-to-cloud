// Takes the questions out of the three parts, so the review can ask them all in one place. Nothing is copied by hand.
// In the site:  import DECK from 'virtual:deck'
import { runInNewContext } from 'node:vm';
import { TOWN } from '../src/town-questions.js';
import { source } from './parts.js';

const between = (text, from, to) => {
  const start = text.indexOf(from), end = text.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error(`The questions moved: cannot find ${start < 0 ? from : to}`);
  return text.slice(start, end);
};
// Tags in the shop's questions become code, like in the kitchen's
const asCode = (text) => text.replace(/<\/?[a-z][^>]*>/g, (tag) => `\`${tag}\``);

export function deck(root) {
  const kitchen = source(root, 'kitchen', 'index.html'), shop = source(root, 'shop', 'app.js'), cards = {};
  const { STOPS, QX, QE } = runInNewContext(`${between(kitchen, 'const QE={', '\n};')}\n};${between(kitchen, 'const STOPS=[', 'const byId=')}${between(kitchen, 'const QX={', 'const QIX=')};({STOPS,QX,QE})`);
  for (const stop of STOPS) {
    const all = [...stop.quiz.map(([q, o, a, w]) => ({ t: 'mc', q, o, a, w })), ...QX[stop.id]];
    all.forEach((q, i) => { const id = `${stop.id}-${i}`; cards[id] = { ...q, place: 'kitchen', lesson: stop.id, ...(QE[id] && { life: QE[id] }) }; });
  }
  const { QUIZ } = runInNewContext(`${between(shop, 'const QUIZ = {', 'const setDone')};({QUIZ})`);
  for (const [level, all] of Object.entries(QUIZ)) all.forEach(([q, o, a, w], i) => { cards[`shop-${level}-${i}`] = { t: 'mc', q: asCode(q), o: o.map(asCode), a, w: asCode(w), place: 'shop', lesson: level }; });
  TOWN.forEach((all, n) => all.forEach(([q, o, w], i) => { cards[`town-${n + 1}-${i}`] = { t: 'mc', q, o, a: 0, w, place: 'town', lesson: `lesson-${n + 1}` }; }));
  return JSON.parse(JSON.stringify(cards));
}

export function deckPlugin(root) {
  return {
    name: 'deck',
    resolveId: (id) => (id === 'virtual:deck' ? '\0deck' : null),
    load: (id) => (id === '\0deck' ? `export default JSON.parse(${JSON.stringify(JSON.stringify(deck(root)))})` : null),
  };
}
