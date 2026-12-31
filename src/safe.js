// The backup: everything you did in all three places, in one file.
import { collect, inWords, makeBackup, readBackup, useBackup } from './backup.js';
import { button, el } from './make.js';

export function openSafe({ desk, back, changed, resized }) {
  const say = el('p', { className: 'told' }), ask = el('div', { className: 'ask-first', hidden: true });
  say.setAttribute('role', 'status');
  const tell = (...words) => { say.replaceChildren(...words); resized(); };
  const now = () => inWords(collect(localStorage));

  const blocked = () => tell('This browser does not let a page keep anything. Allow site data for this page in its settings, then try again.');

  function save() {
    let what;
    try { what = now(); } catch { return blocked(); }
    if (!what) return tell('There is nothing to save yet. Finish a lesson first.');
    const { name, text } = makeBackup(localStorage), a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    tell(`Look for ${name} in your downloads: ${what}.`);
  }
  function use(found) {
    ask.hidden = true;
    try {
      const undo = useBackup(localStorage, found);
      changed();
      const words = `Loaded: ${inWords(found.data)}. `;
      tell(words, button('text', () => { useBackup(localStorage, undo); changed(); tell('Everything is back as it was.'); }, 'Undo'));
    } catch {
      changed();
      tell('This browser has no room for that file. Nothing was changed.');
    }
  }
  async function load(file) {
    ask.hidden = true;
    if (!file) return;
    try { now(); } catch { return blocked(); }
    const found = readBackup(file.size > 5e6 ? ' '.repeat(5e6 + 1) : await file.text());
    if (found.problem) return tell(`${found.problem} Nothing was changed.`);
    if (!now()) return use(found);
    tell('');
    const day = found.saved?.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), yes = button('act go', () => use(found), el('b', {}, 'Use the file'));
    ask.replaceChildren(el('p', {}, el('b', {}, day ? `In the file, from ${day}: ` : 'In the file: '), inWords(found.data)), el('p', {}, el('b', {}, 'Here now: '), now()), el('div', { className: 'two' }, yes, button('act', () => { ask.hidden = true; tell('Nothing was changed.'); }, el('b', {}, 'Keep mine'))));
    ask.hidden = false;
    resized();
    yes.focus({ preventScroll: true });
  }
  const input = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange() { load(input.files[0]); input.value = ''; } });
  const title = el('h2', { tabIndex: -1 }, 'Keep your progress');
  desk.replaceChildren(title, el('p', { className: 'say' }, 'It lives in this browser only. Save it to a file, and you can load it on any phone or computer.'),
    el('div', { className: 'two' }, button('act go', save, el('b', {}, 'Save a file')), button('act', () => input.click(), el('b', {}, 'Load a file'))), input, ask, say, button('text', back, 'Back to the book'));
  title.focus({ preventScroll: true });
}
