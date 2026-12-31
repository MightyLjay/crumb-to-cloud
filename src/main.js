import './style.css';
import { LESSONS, readProgress, saved, tripFrom } from './progress.js';
import { readReview } from './review.js';
import { CHAPTERS } from './story.js';

const WORDS = {
  shop: { title: 'Build the shop', say: 'Learn to make web pages, and win a bread in every game.', counted: 'breads baked', clip: 'var(--guava)' },
  kitchen: { title: 'Open the kitchen', say: 'See the machines that work behind every web page.', counted: 'rooms lit', clip: 'var(--mango)' },
  town: { title: 'Grow the town', say: 'Find out what breaks when thousands of people come at once.', counted: 'windows lit', clip: 'var(--pool)' },
  book: { clip: 'var(--leaf)' },
};
const $ = (s) => document.querySelector(s), canvas = $('#world'), ticket = $('#ticket'), tabs = [...document.querySelectorAll('nav button')];
const order = $('#order'), chapterCard = $('#chapter'), desk = $('#desk');
const still = matchMedia('(prefers-reduced-motion: reduce)');
let progress = readProgress(saved), review = readReview(saved, Date.now(), progress), place = null, chapter = progress.chapter, world = null, busy = null, fresh = null;

const remember = (key, value) => { try { sessionStorage.setItem(key, value); } catch { /* the way back then leads to the place */ } };
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function fillOrder() {
  const { title, say, counted } = WORDS[place], { count: n, total, begun, complete, next } = progress.places[place], go = order.querySelector('.go');
  order.querySelector('h2').textContent = title;
  order.querySelector('.say').textContent = say;
  go.href = next.href;
  go.querySelector('b').textContent = complete ? 'Visit again' : begun ? 'Continue' : 'Start';
  go.querySelector('span').textContent = next.name;
  order.querySelector('.count').textContent = n ? `${n} of ${total} ${counted}` : '';
}
function fillChapter() {
  const { title, topic, say, play } = CHAPTERS[chapter], { steps, count: n, learned, played, next } = progress.chapters[chapter];
  const act = (name) => chapterCard.querySelector(`[data-do=${name}]`), first = !learned ? 'learn' : !played ? 'play' : 'review';
  chapterCard.querySelector('.pager p').textContent = `${chapter + 1} of ${CHAPTERS.length}: ${topic}`;
  chapterCard.querySelector('h2').textContent = title;
  chapterCard.querySelector('.say').textContent = say;
  act('learn').href = next.href;
  act('learn').querySelector('span').textContent = learned ? 'Once more, from the start' : `${next.name}, in the ${next.place}`;
  act('play').href = play.href;
  act('play').querySelector('span').textContent = play.name;
  // Just finished? Then the main button turns the page. When you leaf back later, it is Learn again
  const onward = fresh === chapter && !!CHAPTERS[chapter + 1];
  if (onward) {
    act('learn').href = `#book-${chapter + 2}`;
    act('learn').querySelector('span').textContent = CHAPTERS[chapter + 1].title;
  }
  act('review').querySelector('span').textContent = review.due.length ? `${review.due.length} waiting` : 'This chapter';
  for (const [name, done] of [['learn', learned], ['play', played], ['review', false]]) {
    act(name).classList.toggle('go', name === (onward ? 'learn' : first));
    act(name).classList.toggle('done', done && !(name === 'learn' && onward));
    act(name).querySelector('b').textContent = { learn: onward ? 'Next chapter' : 'Learn', play: 'Play', review: 'Review' }[name];
  }
  chapterCard.querySelector('.count span').textContent = progress.chapters.every((c) => c.complete) ? 'You finished the whole story!' : learned && played ? 'Chapter finished!' : `${n} of ${count(steps.length, 'lesson')} done`;
  for (const b of chapterCard.querySelectorAll('[data-turn]')) b.disabled = !CHAPTERS[chapter + +b.dataset.turn];
}
function fill() {
  const book = place === 'book';
  order.hidden = book;
  chapterCard.hidden = !book || !!busy;
  desk.hidden = !busy;
  ticket.classList.toggle('wide', !!busy);
  if (book) fillChapter(); else fillOrder();
  const tab = tabs.find((t) => t.dataset.place === place), badge = $('nav i');
  badge.hidden = !review.due.length;
  badge.textContent = Math.min(99, review.due.length);
  tabs.at(-1).setAttribute('aria-label', review.due.length ? `Book, ${count(review.due.length, 'question')} waiting` : 'Book');
  ticket.style.setProperty('--hang', `${tab.offsetLeft + tab.offsetWidth / 2}px`);
  ticket.style.setProperty('--clip', WORDS[place].clip);
  for (const t of tabs) t.setAttribute('aria-current', t === tab);
}

const address = () => (place === 'book' ? `#book-${chapter + 1}` : `#${place}`);
function goTo(name, at = chapter) {
  if (name === place && at === chapter && !busy) return;
  const first = place === null, moved = name !== place;
  busy?.leave();
  busy = null;
  if (name !== 'book' || at !== chapter) fresh = null;
  place = name;
  chapter = at;
  fill();
  measure();
  world?.go(name);
  if (name === 'book') turnTo(chapter);
  if (first) return;
  history.replaceState(null, '', address());
  if (moved) swing();
}
function swing() {
  ticket.classList.remove('swing');
  void ticket.offsetWidth; // starts the swing again
  ticket.classList.add('swing');
}
const turnTo = (n) => world?.read(n + 1).catch((error) => console.warn('The 3D book could not open.', error));
const turnBy = (d) => { if (CHAPTERS[chapter + d]) goTo('book', chapter + d); };

/** A chapter you finished since last time: the main button now turns the page, and the paper scene hops. */
function celebrate() {
  const done = progress.chapters.flatMap((c, i) => (c.complete ? [i] : [])), known = (saved('crumb-stamped') ?? '').split(',');
  if (place !== 'book' || !done.includes(chapter) || known.includes(`${chapter}`)) return;
  try { localStorage.setItem('crumb-stamped', done.join()); } catch { return; /* storage is switched off: it would hop every time */ }
  fresh = chapter;
  fill();
  measure();
  hop();
}
const hop = () => world?.read(chapter + 1).then(() => setTimeout(() => world.cheer(), 900), () => {});

/** Something bigger on the ticket: the questions, or the backup. It gives the ticket back when it is done. */
async function sitDown(open) {
  const seat = { leave() {} };
  busy = seat;
  desk.replaceChildren();
  const back = () => { if (busy !== seat) return; busy = null; refresh(); turnTo(chapter); measure(); chapterCard.querySelector('h2').focus({ preventScroll: true }); };
  fill();
  try {
    await open({ desk, back, changed: refresh, resized: measure, active: () => busy === seat });
    measure();
  } catch (error) {
    console.warn(error);
    back();
  }
}
const askNow = () => sitDown(async (seat) => (await import('./quiz.js')).openQuiz({ ...seat, chapter, turnTo, cheer: () => world?.cheer() }));

// The 3D picture is centred in the space the ticket leaves free
function measure() {
  const w = innerWidth, h = innerHeight, card = $('#orders').getBoundingClientRect(), top = $('h1').getBoundingClientRect().bottom;
  world?.resize(w, h, w >= h ? [card.right, 0, w - card.right, h] : [0, top, w, Math.max(90, card.top - top)]);
}

const fromAddress = () => { const [, name, n] = /^#(shop|kitchen|town|book)(?:-(\d+))?$/.exec(location.hash) ?? []; return name && [name, name === 'book' && CHAPTERS[n - 1] ? n - 1 : progress.chapter]; };
for (const t of tabs) t.addEventListener('click', () => goTo(t.dataset.place, t.dataset.place === place ? chapter : progress.chapter));
for (const b of chapterCard.querySelectorAll('[data-turn]')) b.addEventListener('click', () => turnBy(+b.dataset.turn));
const setOff = (from, legs) => { remember('crumb-from', from); remember('crumb-trip', JSON.stringify(legs)); };
order.querySelector('.go').addEventListener('click', () => setOff('', tripFrom(progress, null, progress.places[place].next)));
chapterCard.addEventListener('click', (e) => {
  const what = e.target.closest('[data-do]')?.dataset.do;
  if (what === 'learn' && fresh === chapter && CHAPTERS[chapter + 1]) return; // the link turns the page
  if (what === 'learn' || what === 'play') {
    setOff(`book-${chapter + 1}`, tripFrom(progress, chapter, what === 'play' ? 'play' : progress.chapters[chapter].next));
    const [kind, name] = CHAPTERS[chapter].play.won;
    if (what === 'play' && kind === 'been') try { localStorage.setItem(`crumb-played-${name}`, '1'); } catch { /* storage is switched off */ }
  }
  if (what === 'review') askNow();
  if (what === 'backup') sitDown(async (seat) => (await import('./safe.js')).openSafe(seat));
});
addEventListener('hashchange', () => fromAddress() && goTo(...fromAddress()));
addEventListener('resize', () => { fill(); measure(); });
goTo(...(fromAddress() ?? [progress.here]));
celebrate();

// Coming back from a lesson, also with the Back button: read the progress again
function refresh() {
  progress = readProgress(saved);
  review = readReview(saved, Date.now(), progress);
  fill();
  world?.show(progress, LESSONS);
}
addEventListener('pageshow', (e) => { if (e.persisted) { refresh(); celebrate(); } });
addEventListener('storage', refresh);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); }); // the next day other questions are waiting
document.fonts.ready.then(() => { fill(); measure(); });

try {
  const { openWorld } = await import('./world.js');
  world = await openWorld(canvas, { still: still.matches });
  world.show(progress, LESSONS);
  measure();
  world.go(place);
  world.settle();
  world.onturn = (way) => { if (!busy) turnBy(way); }; // a swipe does not end a round of questions
  window.crumb = world;
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('ready')));
  // The book lies open in the park. It is a second download, so it waits until the rest is there
  if (place === 'book') { turnTo(chapter); if (fresh === chapter) hop(); }
  else if (!navigator.connection?.saveData) (window.requestIdleCallback ?? setTimeout)(() => turnTo(chapter), { timeout: 3000 });
} catch (error) {
  // No 3D on this device: the ticket and its button still work
  console.warn('The 3D picture could not open.', error);
  document.documentElement.classList.add('flat');
}
