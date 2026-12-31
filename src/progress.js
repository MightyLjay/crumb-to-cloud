// Reads what each part has saved and turns it into one story: what is finished, and where to go next.
// It only reads. Every part keeps saving in its own way, so nothing you did before can get lost.
import { CHAPTERS, ORDER } from './story.js';

export const LESSONS = {
  shop: [['web', 'How the web works'], ['html', 'HTML'], ['css', 'CSS'], ['js', 'JavaScript'], ['ts', 'TypeScript'], ['server', 'The server'], ['sql', 'SQL'], ['ship', 'Build and ship']],
  kitchen: [['html', 'HTML'], ['css', 'CSS'], ['js', 'JavaScript'], ['git', 'Shell and Git'], ['http', 'HTTP and JSON'], ['ts', 'TypeScript'], ['react', 'React'], ['node', 'Node.js'], ['sql', 'SQL'], ['deploy', 'Deploy'],
    ['auth', 'Sign-in'], ['sec', 'Security'], ['test', 'Testing'], ['perf', 'Performance'], ['hero', 'Hero skills']],
  town: ['One server', 'More servers', 'Stop asking twice', 'Closer to the visitor', 'Copies of the database', 'Do it later', 'When a helper gets slow', 'Split the data', 'Grow your own shop', 'Stay logged in', 'Find it fast', 'Too many requests'].map((name, i) => [`lesson-${i + 1}`, name]),
};
export const PLACES = Object.keys(LESSONS);
const PER_ROOM = 4; // lessons in each room of the kitchen
const NAMES = Object.fromEntries(PLACES.map((p) => [p, Object.fromEntries(LESSONS[p])]));

export const object = (text) => {
  try {
    const value = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {}; // nothing saved yet, or something unreadable
  }
};
const list = (value) => (Array.isArray(value) ? value : []);

const FINISHED = {
  shop(get) {
    const { done, won } = object(get('webdev-course'));
    return { done: new Set([...list(done), ...list(won)]), prizes: new Set(list(won)) };
  },
  kitchen(get) {
    const dive = object(get('webstack-v1')).dive ?? {};
    return { done: new Set(LESSONS.kitchen.map(([id]) => id).filter((id) => new Set(list(dive[id]?.les)).size >= PER_ROOM)) };
  },
  town(get) {
    return { done: new Set((get('sal-done') ?? '').split(',').filter((x) => /^\d+$/.test(x)).map((x) => `lesson-${+x + 1}`)) };
  },
};

const step = ([place, id]) => ({ place, id, name: NAMES[place][id], href: `./${place}/#${id}` });

/** `get(key)` reads one saved text, or null. */
export function readProgress(get) {
  const places = {};
  for (const place of PLACES) {
    const { done, prizes = done } = FINISHED[place](get), lessons = LESSONS[place], known = lessons.filter(([id]) => done.has(id)).length;
    places[place] = { done, prizes, count: known, total: lessons.length, begun: known > 0 || (place === 'town' && get('sal-at') !== null) || get(`crumb-been-${place}`) !== null, next: step([place, (lessons.find(([id]) => !done.has(id)) ?? lessons[0])[0]]), complete: known === lessons.length };
  }
  const solved = new Set(list(object(get('sal-build')).ok)), won = { bread: (id) => places.shop.prizes.has(id), build: (n) => solved.has(n), been: (what) => get(`crumb-played-${what}`) !== null };
  const chapters = CHAPTERS.map(({ learn, play }) => {
    const steps = learn.map((l) => ({ ...step(l), done: places[l[0]].done.has(l[1]) })), count = steps.filter((s) => s.done).length, played = won[play.won[0]](play.won[1]);
    return { steps, count, learned: count === steps.length, played, complete: count === steps.length && played, next: steps.find((s) => !s.done) ?? steps[0] };
  });
  const open = chapters.findIndex((c) => !c.learned);
  const last = get('crumb-last');
  const here = PLACES.includes(last) && !places[last].complete ? last : PLACES.find((p) => !places[p].complete) ?? 'shop';
  return { places, here, chapters, chapter: open < 0 ? CHAPTERS.length - 1 : open, lessons: ORDER.length, learned: PLACES.reduce((n, p) => n + places[p].count, 0) };
}

/** What comes after what, for the little card inside the places (public/way-back.js): first where you go now, then the rest of the story. */
export function tripFrom({ chapters, places }, chapter, begin) {
  const leg = (s) => ({ done: [s.place, s.id], name: s.name, place: s.place, href: s.href });
  if (chapter === null) { // from a place's own ticket: the lessons of that place
    const { done } = places[begin.place], rest = LESSONS[begin.place].filter(([id]) => !done.has(id) && id !== begin.id);
    return [leg(begin), ...rest.map(([id]) => leg(step([begin.place, id])))];
  }
  const { play } = CHAPTERS[chapter], { steps, played } = chapters[chapter], game = { done: play.won, name: play.name, place: 'game', href: play.href };
  if (begin === 'play') return [game];
  return [leg(begin), ...steps.filter((s) => !s.done && s.id + s.place !== begin.id + begin.place).map(leg), ...(played ? [] : [game])];
}

export const saved = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage is switched off in this browser
  }
};
