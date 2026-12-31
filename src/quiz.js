// The review: one question at a time, from all three places. The book turns to the chapter each question belongs to.
import DECK from 'virtual:deck';
import { button, el } from './make.js';
import { saved } from './progress.js';
import { grade, questionsOf, readReview, weakestFirst, whenBack } from './review.js';
import { CHAPTERS } from './story.js';

const ROUND = 10;
const keep = { get: saved, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage is switched off: you can still practise */ } } };
const chapterOf = (q) => CHAPTERS.findIndex((c) => c.learn.some(([p, l]) => p === q.place && l === q.lesson));
const shuffle = (all) => { const a = [...all]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plain = (s) => s.toLowerCase().replace(/[`'"“”‘’]/g, '').replace(/;+\s*$/, '').replace(/\s+/g, '');

/** The round: what is waiting (this chapter first), then the weakest questions of this chapter. */
export function pick(chapter, { due, card }) {
  const mine = CHAPTERS[chapter].learn.flatMap(([p, l]) => questionsOf(p, l)), waiting = [...due.filter((id) => mine.includes(id)), ...due.filter((id) => !mine.includes(id))];
  return [...new Set([...waiting, ...weakestFirst(mine, card)])].slice(0, waiting.length ? Math.max(ROUND / 2, Math.min(ROUND, waiting.length)) : ROUND);
}

export function openQuiz({ desk, back, changed, resized, active, chapter, turnTo, cheer }) {
  const state = readReview(saved), cards = { ...DECK, ...Object.fromEntries(state.own.map((q) => [q.id, { t: 'mc', q: q.q, c: q.c, o: q.o, a: q.a, w: q.w ?? '', place: 'kitchen', lesson: q.s }])) };
  const list = pick(chapter, state).filter((id) => cards[id]), first = list.length, again = new Set();
  let at = 0, right = 0;

  function show() {
    const id = list[at], q = cards[id], number = chapterOf(q);
    if (number >= 0) turnTo(number);
    const why = el('div', { className: 'why' }), next = button('act go', () => { at++; at < list.length ? show() : finish(); }, el('b', {}, at === list.length - 1 ? 'Finish' : 'Next'));
    why.setAttribute('aria-live', 'polite');
    next.hidden = true;
    const answered = (ok, answer, claim) => {
      const before = grade(keep, id, ok);
      if (again.has(id)) again.delete(id);
      else if (ok) right++;
      else { again.add(id); list.push(id); } // once more at the end of this round
      const say = (good) => why.replaceChildren(el('p', {}, el('b', { className: good ? 'yes' : 'no' }, good ? 'Right.' : 'Not this time.'), good ? ` ${q.w}` : ` ${answer} ${q.w}`), ...(q.life ? [el('p', { className: 'life' }, `In real life: ${q.life[0].toLowerCase()}${q.life.slice(1)}`)] : []));
      say(ok);
      if (ok) cheer();
      if (claim && !ok) why.append(button('text', () => { // typed answers: you decide if it was only a slip
        keep.set(/^(shop|town)-/.test(id) ? 'crumb-srs' : 'webstack-v1', before ?? '{}');
        grade(keep, id, true);
        list.splice(list.lastIndexOf(id), 1);
        again.delete(id);
        right++;
        say(true);
        next.querySelector('b').textContent = at === list.length - 1 ? 'Finish' : 'Next';
        next.focus({ preventScroll: true });
      }, 'I had it right, count it'));
      next.querySelector('b').textContent = at === list.length - 1 ? 'Finish' : 'Next';
      next.hidden = false;
      next.focus({ preventScroll: true });
      why.scrollIntoView({ block: 'nearest' });
      resized();
    };
    const title = el('h2', { className: 'ask', tabIndex: -1 }, q.q);
    desk.replaceChildren(head(at < first ? `${at + 1} of ${first}` : 'Once more', number >= 0 ? CHAPTERS[number].topic : ''), title, ...(q.c ? [el('pre', { tabIndex: 0, translate: false }, Object.assign(document.createElement('code'), { textContent: q.c }))] : []), body(q, answered), why, next);
    desk.closest('.paper').scrollTop = 0;
    title.focus({ preventScroll: true });
    resized();
  }
  const head = (where, topic) => el('div', { className: 'head' }, el('p', {}, topic ? `${where}: ${topic}` : where), button('text', back, 'Stop'));

  function body(q, answered) {
    if (q.t === 'mc') {
      const all = shuffle(q.o.map((_, i) => i)).map((i) => {
        const b = button('pick', () => {
          for (const [o, k] of all) { o.disabled = true; if (k === q.a) o.classList.add('yes'); }
          if (i !== q.a) b.classList.add('no');
          answered(i === q.a, `It is ${q.o[q.a].replace(/\.$/, '')}.`);
        }, q.o[i]);
        return [b, i];
      });
      return el('div', { className: 'picks' }, all.map(([b]) => b));
    }
    if (q.t === 'ord') {
      const line = el('ol', { className: 'line' }), chosen = [], pool = el('div', { className: 'picks' });
      let mixed;
      do mixed = shuffle(q.o.map((_, i) => i)); while (mixed.every((v, i) => v === i));
      const undo = button('text', () => { const i = chosen.pop(); line.lastChild?.remove(); all.get(i).hidden = false; undo.hidden = !chosen.length; resized(); }, 'Undo the last one');
      undo.hidden = true;
      const all = new Map(mixed.map((i) => [i, button('pick', () => {
        chosen.push(i);
        line.append(el('li', {}, q.o[i]));
        all.get(i).hidden = true;
        undo.hidden = false;
        if (chosen.length < q.o.length) { [...all.values()].find((b) => !b.hidden).focus({ preventScroll: true }); return resized(); }
        undo.hidden = true;
        [...line.children].forEach((li, k) => li.classList.add(chosen[k] === k ? 'yes' : 'no'));
        answered(chosen.every((v, k) => v === k), `The right order: ${q.o.join(', then ')}.`);
      }, q.o[i])]));
      line.setAttribute('aria-label', 'Your order');
      pool.append(...all.values());
      return el('div', {}, el('p', { className: 'tip' }, 'Tap them in order, first to last.'), line, pool, undo);
    }
    const input = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, placeholder: 'Type your answer' }), check = el('button', { type: 'submit', className: 'act' }, el('b', {}, 'Check'));
    input.setAttribute('aria-label', 'Your answer');
    const form = el('form', { className: 'type', onsubmit(e) {
      e.preventDefault();
      if (input.readOnly) return;
      if (!plain(input.value)) { input.focus(); return; }
      const ok = q.a.some((a) => plain(a) === plain(input.value));
      input.readOnly = check.disabled = true;
      input.classList.add(ok ? 'yes' : 'no');
      answered(ok, `The answer is \`${q.a[0]}\`.`, true);
    } }, input, check);
    return form;
  }

  function finish() {
    if (!active()) return;
    const { due, card } = readReview(saved), soon = list.map(card).filter((c) => c && c.b > 0).sort((a, b) => a.d - b.d)[0];
    const title = el('h2', { tabIndex: -1 }, right === first ? 'All right!' : `${right} of ${first} right`);
    const more = due.length ? button('act go', () => openQuiz({ desk, back, changed, resized, active, chapter, turnTo, cheer }), el('b', {}, 'Go on'), el('span', {}, `${due.length} more waiting`)) : null;
    desk.replaceChildren(title, el('p', { className: 'say' }, `${soon ? whenBack(soon) : ''} Each time you remember a question, it stays away longer.`.trim()), ...(more ? [more] : []), button(more ? 'act' : 'act go', back, el('b', {}, 'Back to the book')));
    turnTo(chapter);
    changed();
    title.focus({ preventScroll: true });
    resized();
  }
  if (first) show(); else back();
}
