// Reads what each part has saved and turns it into one story: what is finished, and where to go next.
// It only reads. Every part keeps saving in its own way, so nothing you did before can get lost.

export const LESSONS = {
  shop: [['web', 'How the web works'], ['html', 'HTML'], ['css', 'CSS'], ['js', 'JavaScript'], ['ts', 'TypeScript'], ['server', 'The server'], ['sql', 'SQL'], ['ship', 'Build and ship']],
  kitchen: [['html', 'HTML'], ['css', 'CSS'], ['js', 'JavaScript'], ['git', 'Shell and Git'], ['http', 'HTTP and JSON'], ['ts', 'TypeScript'], ['react', 'React'], ['node', 'Node.js'], ['sql', 'SQL'], ['deploy', 'Deploy'],
    ['auth', 'Sign-in'], ['sec', 'Security'], ['test', 'Testing'], ['perf', 'Performance'], ['hero', 'Hero skills']],
  town: ['One server', 'More servers', 'Stop asking twice', 'Closer to the visitor', 'Copies of the database', 'Do it later', 'When a helper gets slow', 'Split the data', 'Grow your own shop', 'Stay logged in', 'Find it fast', 'Too many requests'].map((name, i) => [`lesson-${i + 1}`, name]),
};
export const PLACES = Object.keys(LESSONS);
const PER_ROOM = 4; // lessons in each room of the kitchen

const object = (text) => {
  try {
    const value = JSON.parse(text);
    return value && typeof value === 'object' ? value : {};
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

/** `get(key)` reads one saved text, or null. */
export function readProgress(get) {
  const places = {};
  for (const place of PLACES) {
    const { done, prizes = done } = FINISHED[place](get), lessons = LESSONS[place], known = lessons.filter(([id]) => done.has(id)).length;
    const [id, name] = lessons.find(([key]) => !done.has(key)) ?? lessons[0];
    places[place] = { done, prizes, count: known, total: lessons.length, begun: known > 0 || (place === 'town' && get('sal-at') !== null) || get(`crumb-been-${place}`) !== null, next: { id, name, href: `./${place}/#${id}` }, complete: known === lessons.length };
  }
  const last = get('crumb-last');
  const here = PLACES.includes(last) && !places[last].complete ? last : PLACES.find((p) => !places[p].complete) ?? 'shop';
  return { places, here };
}

export const saved = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage is switched off in this browser
  }
};
