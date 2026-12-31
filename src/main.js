import '@fontsource-variable/gabarito';
import './style.css';
import { LESSONS, PLACES, readProgress, saved } from './progress.js';

const WORDS = {
  shop: { title: 'Build the shop', say: 'Learn to make web pages, and win a bread in every game.', counted: 'breads baked', clip: 'var(--guava)' },
  kitchen: { title: 'Look behind the wall', say: 'See the machines that work behind every web page.', counted: 'rooms lit', clip: 'var(--mango)' },
  town: { title: 'Grow the town', say: 'Find out what breaks when thousands of people come at once.', counted: 'windows lit', clip: 'var(--pool)' },
};
const $ = (s) => document.querySelector(s), canvas = $('#world'), ticket = $('#ticket'), tabs = [...document.querySelectorAll('nav button')];
const still = matchMedia('(prefers-reduced-motion: reduce)');
let progress = readProgress(saved), place = null, world = null;

function fill() {
  const { title, say, counted, clip } = WORDS[place], { count, total, begun, complete, next } = progress.places[place];
  ticket.querySelector('h2').textContent = title;
  ticket.querySelector('.say').textContent = say;
  const go = ticket.querySelector('.go');
  go.href = next.href;
  go.querySelector('b').textContent = complete ? 'Visit again' : begun ? 'Continue' : 'Start';
  go.querySelector('span').textContent = next.name;
  ticket.querySelector('.count').textContent = count ? `${count} of ${total} ${counted}` : '';
  const tab = tabs.find((t) => t.dataset.place === place);
  ticket.style.setProperty('--hang', `${tab.offsetLeft + tab.offsetWidth / 2}px`);
  ticket.style.setProperty('--clip', clip);
  for (const t of tabs) t.setAttribute('aria-current', t === tab);
}

function goTo(name) {
  if (name === place) return;
  const first = place === null;
  place = name;
  fill();
  world?.go(name);
  if (first) return;
  history.replaceState(null, '', `#${name}`);
  ticket.classList.remove('swing');
  void ticket.offsetWidth; // starts the swing again
  ticket.classList.add('swing');
}

// The 3D picture is centred in the space the ticket leaves free
function measure() {
  const w = innerWidth, h = innerHeight, card = $('#orders').getBoundingClientRect(), top = $('h1').getBoundingClientRect().bottom;
  world?.resize(w, h, w >= h ? [card.right, 0, w - card.right, h] : [0, top, w, card.top - top]);
}

const fromAddress = () => PLACES.find((p) => p === location.hash.slice(1));
for (const t of tabs) t.addEventListener('click', () => goTo(t.dataset.place));
addEventListener('hashchange', () => fromAddress() && goTo(fromAddress()));
addEventListener('resize', () => { fill(); measure(); });
goTo(fromAddress() ?? progress.here);

// Coming back from a lesson, also with the Back button: read the progress again
const refresh = () => { progress = readProgress(saved); fill(); world?.show(progress, LESSONS); };
addEventListener('pageshow', (e) => e.persisted && refresh());
addEventListener('storage', refresh);
document.fonts.ready.then(() => { fill(); measure(); });

try {
  const { openWorld } = await import('./world.js');
  world = await openWorld(canvas, { still: still.matches });
  world.show(progress, LESSONS);
  measure();
  world.go(place);
  world.settle();
  window.crumb = world;
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('ready')));
} catch (error) {
  // No 3D on this device: the ticket and its button still work
  console.warn('The 3D picture could not open.', error);
  document.documentElement.classList.add('flat');
}
