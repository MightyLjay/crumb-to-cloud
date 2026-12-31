// The way back to the front door. It also remembers which place you were in last, and keeps day and night the same in every place.
(() => {
  const place = /\/(shop|kitchen|town)\//.exec(location.pathname)?.[1], sign = document.querySelector('#way-back'), page = document.documentElement;
  if (!place || !sign) return;
  const keep = (key, value) => { try { localStorage.setItem(key, value); } catch { /* storage is switched off: the front door then starts at the shop */ } };
  keep('crumb-last', place);
  keep(`crumb-been-${place}`, '1');

  // Came here from the recipe book? Then the way back leads to that chapter
  try {
    const from = /^book-\d+$/.exec(sessionStorage.getItem('crumb-from') ?? '')?.[0];
    if (from) {
      sign.href = `../#${from}`;
      sign.setAttribute('aria-label', 'Back to the recipe book');
      sign.querySelector('span').textContent = 'Book';
    }
  } catch { /* no way to know */ }

  // Finished what you came for? Then a small card shows the next step of the story
  let trip = [];
  try { trip = JSON.parse(sessionStorage.getItem('crumb-trip')) ?? []; } catch { /* no trip */ }
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) ?? {}; } catch { return {}; } };
  const has = (list, x) => Array.isArray(list) && list.includes(x);
  const finished = ([kind, id]) => {
    if (kind === 'shop') return has(read('webdev-course').done, id) || has(read('webdev-course').won, id);
    if (kind === 'bread') return has(read('webdev-course').won, id);
    if (kind === 'kitchen') return new Set(read('webstack-v1').dive?.[id]?.les).size >= 4;
    if (kind === 'town') return has((localStorage.getItem('sal-done') ?? '').split(','), String(id.slice(7) - 1));
    return kind === 'build' && has(read('sal-build').ok, id);
  };
  const ahead = (legs) => { while (legs.length && finished(legs[0].done)) legs = legs.slice(1); return legs; }; // you may have done some in another order
  function watch() {
    try { trip = ahead(trip); } catch { return; /* storage is switched off */ }
    const goal = trip[0]?.done;
    if (!goal) return;
    const look = setInterval(() => {
      if (!finished(goal)) return;
      clearInterval(look);
      trip = ahead(trip);
      const next = trip[0], card = document.createElement('div'), home = sign.getAttribute('href');
      card.id = 'well-done';
      card.setAttribute('role', 'status');
      card.innerHTML = '<p><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 5 5L19 7"/></svg><b></b></p><a></a><button type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13"/></svg></button>';
      const [words, link, close] = [card.querySelector('b'), card.querySelector('a'), card.querySelector('button')];
      words.textContent = goal[0] === 'bread' || goal[0] === 'build' ? 'You did it!' : 'Lesson finished!';
      link.textContent = next ? (next.place === 'game' ? `Now play: ${next.name}` : `Next: ${next.name}${next.place === place ? '' : `, in the ${next.place}`}`) : home.includes('book') ? 'Back to the book' : 'Back to Crumb';
      link.href = next ? next.href.replace('./', '../') : home;
      link.onclick = () => {
        try { sessionStorage.setItem('crumb-trip', JSON.stringify(trip)); } catch { /* the next card then stays away */ }
        card.remove();
        watch(); // the next lesson can be on this same page
      };
      close.onclick = () => card.remove();
      document.body.append(card);
    }, 700);
  }
  watch();

  // The Back button can bring a page back just as you left it. If the front door saved something in the meantime (a review, a backup), it has to read that first
  const mine = () => { try { return ['webdev-course', 'webstack-v1', 'sal-done', 'sal-build'].map((k) => localStorage.getItem(k)).join('\n'); } catch { return ''; } };
  let left = null;
  addEventListener('pagehide', () => { left = mine(); });
  addEventListener('pageshow', (e) => { if (e.persisted && left !== null && left !== mine()) location.reload(); });

  if (place === 'shop') { // the other two have their own button for this
    const night = Object.assign(document.createElement('button'), { id: 'night', type: 'button', innerHTML: '<svg class="mn" viewBox="0 0 20 20" aria-hidden="true"><path d="M8 2a8 8 0 1 0 10 10A7 7 0 0 1 8 2Z"/></svg><svg class="sn" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM9 0h2v3H9Zm0 17h2v3H9ZM0 9h3v2H0Zm17 0h3v2h-3ZM2.200 3.600l1.400-1.400 2.100 2.100-1.400 1.400ZM14.300 15.700l1.400-1.400 2.100 2.100-1.400 1.400ZM2.200 16.400l2.100-2.100 1.400 1.400-2.100 2.100ZM14.300 4.300l2.100-2.100 1.400 1.400-2.100 2.100Z"/></svg>' });
    night.setAttribute('aria-label', 'Night colours');
    const show = () => night.setAttribute('aria-pressed', page.dataset.theme === 'dark');
    night.onclick = () => { page.dataset.theme = page.dataset.theme === 'dark' ? 'light' : 'dark'; show(); };
    show();
    sign.parentElement.after(night);
  }
  new MutationObserver(() => keep('crumb-night', (place === 'kitchen' ? page.dataset.sky === 'night' : page.dataset.theme === 'dark') ? '1' : '0'))
    .observe(page, { attributes: true, attributeFilter: ['data-sky', 'data-theme'] });
})();
