// One list of questions for all three places, on one schedule.
// A question you know comes back after 1 day, then 3, 7, 16 and 35 days. One you missed comes back at once.
// The kitchen has always worked like this, so its questions stay in its own saved data and both places agree.
import { LESSONS, object, readProgress } from './progress.js';

export const DAY = 864e5, WAITS = [0, 1, 3, 7, 16, 35];
const KITCHEN = 'webstack-v1', OURS = 'crumb-srs', PER_LESSON = { shop: 2, kitchen: 8, town: 2 };
// The kitchen once gave these questions other names. It renames them when it opens; we may be first.
const MOVED = { 'hero-0': 'sec-0', 'hero-1': 'test-0', 'hero-2': 'auth-0', 'hero-3': 'sec-3', 'hero-4': 'test-3', 'hero-6': 'perf-3', 'hero-7': 'perf-4' };

/** The names of the questions of one lesson. */
export function questionsOf(place, lesson) {
  const first = place === 'kitchen' ? lesson : place === 'shop' ? `shop-${lesson}` : lesson.replace('lesson', 'town');
  return Array.from({ length: PER_LESSON[place] }, (_, i) => `${first}-${i}`);
}
const isOurs = (id) => /^(shop|town)-/.test(id);
/** A card as it was saved, or null. A date further away than its step allows means that the clock was wrong. */
const tidy = (card, now) => {
  if (!card || typeof card !== 'object' || !Number.isFinite(card.b) || !Number.isFinite(card.d)) return null;
  const b = Math.max(0, Math.min(WAITS.length - 1, Math.round(card.b)));
  return { n: 0, r: 0, ...card, b, d: Math.min(card.d, now + WAITS[b] * DAY) };
};

function kitchen(get, now) {
  const all = object(get(KITCHEN)), cards = object(JSON.stringify(all.srs ?? null)), old = object(JSON.stringify(all.quiz ?? null));
  // Before there was a schedule, the kitchen only kept which questions you had right
  for (const id of Object.keys(old)) if (Array.isArray(old[id])) old[id].forEach((right, i) => { if (right) cards[`${id}-${i}`] ??= { b: 1, d: now + DAY, n: 1, r: 1 }; });
  if (!(all.v >= 2)) {
    if (all.quiz) { delete old.hero; all.quiz = old; }
    const moved = {};
    for (const [from, to] of Object.entries(MOVED)) if (cards[from]) { moved[to] = cards[from]; delete cards[from]; }
    Object.assign(cards, moved);
  }
  return { all, cards, own: (Array.isArray(all.mine) ? all.mine : []).filter((q) => q && typeof q.id === 'string' && typeof q.q === 'string' && Array.isArray(q.o) && typeof q.o[q.a] === 'string') };
}

/** Everything the review needs to know. `due`: to do now, missed ones first. `card(id)`: how well you know one. */
export function readReview(get, now = Date.now(), progress = readProgress(get)) {
  const { cards, own } = kitchen(get, now), ours = object(get(OURS)), card = (id) => tidy((isOurs(id) ? ours : cards)[id], now);
  const finished = Object.keys(LESSONS).flatMap((p) => LESSONS[p].filter(([id]) => progress.places[p].done.has(id)).flatMap(([id]) => questionsOf(p, id)));
  const all = [...Object.keys(LESSONS).flatMap((p) => LESSONS[p].flatMap(([id]) => questionsOf(p, id))), ...own.map((q) => q.id)];
  const waiting = all.filter((id) => card(id)?.d <= now).sort((a, b) => Number(card(b).b === 0) - Number(card(a).b === 0));
  return { due: [...waiting, ...finished.filter((id) => !card(id))], card, own };
}

/** Weakest first: missed, then new, then the ones you know. */
export const weakestFirst = (ids, card) => ids.map((id, i) => [id, card(id) ? (card(id).b === 0 ? -1 : card(id).b) : 0, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([id]) => id);

/** Changes one card in what is saved right now. Another tab may have saved something since this page looked. */
function write({ get, set }, id, now, change) {
  const key = isOurs(id) ? OURS : KITCHEN, before = get(key), { all, cards } = kitchen(get, now), book = isOurs(id) ? object(before) : cards, was = tidy(book[id], now), card = change(was);
  if (card) book[id] = card; else delete book[id];
  if (!isOurs(id) && before !== null && !Object.keys(all).length) set(`${KITCHEN}-damaged`, before); // unreadable: put it aside, as the kitchen does
  set(key, JSON.stringify(isOurs(id) ? book : { ...all, v: Math.max(2, all.v || 0), srs: book }));
  return was;
}

/** Writes down one answer, and returns the card as it was before (null for a new one). */
export const grade = (store, id, right, now = Date.now()) => write(store, id, now, (was) => {
  const c = { b: 0, d: 0, n: 0, r: 0, ...was };
  c.n++;
  if (right) {
    c.r++;
    if (c.d <= now) { c.b = Math.min(WAITS.length - 1, c.b + 1); c.d = now + WAITS[c.b] * DAY; }
  } else { c.b = 0; c.d = now; }
  return c;
});

/** It was only a slip: the answer counts as right after all. `was` is what grade() returned. */
export function regrade(store, id, was, now = Date.now()) {
  write(store, id, now, () => was);
  grade(store, id, true, now);
}

export const whenBack = (card, now = Date.now()) => {
  const days = Math.round((card.d - now) / DAY);
  return card.b === 0 ? 'It comes back soon.' : days <= 1 ? 'It comes back tomorrow.' : `It comes back in ${days} days.`;
};
