// The story, the joint review and the backup, without a browser.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { deck } from '../scripts/deck.js';
import { collect, inWords, makeBackup, readBackup, useBackup } from '../src/backup.js';
import { LESSONS, PLACES, readProgress } from '../src/progress.js';
import { DAY, grade, questionsOf, regrade, readReview, weakestFirst } from '../src/review.js';
import { CHAPTERS, ORDER } from '../src/story.js';

const root = join(import.meta.dirname, '..'), cards = deck(root), NOW = Date.UTC(2027, 0, 15, 9);
/** A stand-in for the browser's storage. `full`: from this many letters on, it refuses. */
function box(start = {}, full = Infinity) {
  const all = new Map(Object.entries(start));
  const size = () => [...all].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return { get length() { return all.size; }, key: (i) => [...all.keys()][i] ?? null, getItem: (k) => all.get(k) ?? null, removeItem: (k) => { all.delete(k); },
    setItem(k, v) { const old = all.get(k); all.set(k, String(v)); if (size() > full) { old === undefined ? all.delete(k) : all.set(k, old); throw new Error('QuotaExceededError'); } }, all: () => Object.fromEntries(all) };
}
const ways = (b) => ({ get: (k) => b.getItem(k), set: (k, v) => b.setItem(k, v) });
const kitchen = (more) => JSON.stringify({ v: 2, dive: {}, srs: {}, mine: [], ...more });

test('every lesson has its spot in exactly one chapter', () => {
  assert.equal(CHAPTERS.length, 13);
  assert.deepEqual(ORDER.map((l) => l.join(' ')).sort(), PLACES.flatMap((p) => LESSONS[p].map(([id]) => `${p} ${id}`)).sort());
  for (const c of CHAPTERS) assert.ok(c.title && c.topic && c.say.length < 105 && c.learn.length <= 4 && c.play.href.startsWith('./'), c.title);
});

test('a chapter is complete when its lessons are done and its game is won', () => {
  const read = (all) => readProgress((k) => all[k] ?? null);
  assert.deepEqual([read({}).chapter, read({}).learned, read({}).lessons], [0, 0, 35]);
  const learned = read({ 'webdev-course': '{"done":["web"],"won":[]}', 'sal-done': '0' });
  assert.deepEqual([learned.chapters[0].learned, learned.chapters[0].played, learned.chapters[0].complete, learned.chapter], [true, false, false, 1]);
  assert.equal(read({ 'webdev-course': '{"done":["web"],"won":["web"]}', 'sal-done': '0' }).chapters[0].complete, true);
  assert.equal(read({ 'sal-build': '{"ok":[1,5]}' }).chapters[9].played, true);
  assert.equal(read({ 'sal-build': '{"ok":[1,5]}' }).chapters[10].played, false);
  assert.equal(read({ 'crumb-played-cards': '1' }).chapters[7].played, true);
  assert.equal(learned.chapters[0].next.id, 'web', 'a finished chapter can be read again from the start');
});

test('the deck has the questions of all three places, and every one can be answered', () => {
  assert.equal(Object.keys(cards).length, 160);
  assert.deepEqual(PLACES.flatMap((p) => LESSONS[p].flatMap(([id]) => questionsOf(p, id))).sort(), Object.keys(cards).sort());
  for (const [id, c] of Object.entries(cards)) {
    assert.ok(c.q && c.w && LESSONS[c.place].some(([l]) => l === c.lesson), id);
    if (c.t === 'mc') assert.ok(c.o.length >= 2 && c.o[c.a] !== undefined && new Set(c.o).size === c.o.length, id);
    else if (c.t === 'ord') assert.ok(c.o.length >= 3, id);
    else assert.ok(c.t === 'type' && c.a.length, id);
  }
});

test('questions wait until their lesson is finished, and then come back later each time', () => {
  const b = box({ 'webdev-course': '{"done":["web"],"won":[]}' }), due = (at) => readReview(ways(b).get, at).due;
  assert.deepEqual(due(NOW), ['shop-web-0', 'shop-web-1']);
  let at = NOW;
  for (const wait of [1, 3, 7, 16, 35, 35]) {
    grade(ways(b), 'shop-web-0', true, at);
    assert.equal(due(at + wait * DAY - 1000).includes('shop-web-0'), false, `not before ${wait} days`);
    at += wait * DAY;
    assert.ok(due(at).includes('shop-web-0'), `after ${wait} days`);
  }
  grade(ways(b), 'shop-web-0', false, at);
  assert.equal(due(at)[0], 'shop-web-0', 'a missed one comes first');
  assert.deepEqual(weakestFirst(['shop-web-1', 'shop-web-0'], readReview(ways(b).get, at).card), ['shop-web-0', 'shop-web-1']);
});

test('answering twice on one day counts once', () => {
  const b = box();
  grade(ways(b), 'town-3-0', true, NOW);
  grade(ways(b), 'town-3-0', true, NOW + 1000);
  assert.deepEqual(JSON.parse(b.getItem('crumb-srs'))['town-3-0'], { b: 1, d: NOW + DAY, n: 2, r: 2 });
});

test('kitchen questions are kept in the kitchen’s own data, and nothing else there changes', () => {
  const old = { v: 2, dive: { css: { les: [0, 1] } }, code: { js: { a: 'let x' } }, night: true, mine: [{ id: 'me-1', s: 'css', q: 'Mine?', o: ['yes', 'no'], a: 0 }], srs: { 'css-0': { b: 2, d: NOW - 5, n: 3, r: 2 }, 'me-1': { b: 1, d: NOW - 9, n: 1, r: 1 } } };
  const b = box({ 'webstack-v1': JSON.stringify(old) });
  assert.deepEqual(readReview(ways(b).get, NOW).due.sort(), ['css-0', 'me-1'], 'also the questions you wrote yourself');
  grade(ways(b), 'css-0', true, NOW);
  const { srs, ...rest } = JSON.parse(b.getItem('webstack-v1')), { srs: srsOld, ...restOld } = old;
  assert.deepEqual(rest, restOld);
  assert.deepEqual(srs, { ...srsOld, 'css-0': { b: 3, d: NOW + 7 * DAY, n: 4, r: 3 } });
  assert.equal(b.getItem('crumb-srs'), null);
});

test('old and damaged kitchen data is handled the way the kitchen does it', () => {
  const b = box({ 'webstack-v1': JSON.stringify({ srs: { 'hero-0': { b: 2, d: NOW - 1, n: 2, r: 2 } } }) });
  assert.deepEqual(readReview(ways(b).get, NOW).due, ['sec-0'], 'a question that was renamed');
  grade(ways(b), 'sec-0', true, NOW);
  assert.deepEqual(Object.keys(JSON.parse(b.getItem('webstack-v1')).srs), ['sec-0']);
  const broken = box({ 'webstack-v1': '{"srs":' });
  grade(ways(broken), 'css-0', false, NOW);
  assert.equal(broken.getItem('webstack-v1-damaged'), '{"srs":');
  for (const bad of ['', 'null', '[]', '{"srs":[1]}', '{"srs":{"css-0":7,"js-0":{"b":"x"}},"mine":{"a":1}}', '{"mine":[null,{"id":3},{"id":"me-2","q":"?","o":["a"],"a":4}]}']) assert.deepEqual(readReview((k) => (/webstack|srs/.test(k) ? bad : null), NOW).due, [], bad);
});

test('questions you had right before there was a schedule count, and none turns into another question', () => {
  const b = box({ 'webstack-v1': JSON.stringify({ quiz: { css: [true, false], hero: [true] }, srs: {} }) }), at = (id) => readReview(ways(b).get, NOW).card(id);
  assert.deepEqual([at('css-0')?.b, at('css-1'), at('sec-0')?.b, at('hero-0')], [1, null, 1, null]);
  grade(ways(b), 'js-0', true, NOW);
  const { quiz, srs, v } = JSON.parse(b.getItem('webstack-v1'));
  assert.deepEqual([quiz, Object.keys(srs).sort(), v], [{ css: [true, false] }, ['css-0', 'js-0', 'sec-0'], 2]);
});

test('a clock that was wrong hides no question for months', () => {
  const b = box();
  for (const id of ['shop-web-0', 'css-0']) {
    grade(ways(b), id, true, NOW + 400 * DAY);
    assert.ok(readReview(ways(b).get, NOW).card(id).d <= NOW + DAY, id);
  }
});

test('“I had it right” changes that one card, and keeps what another tab saved meanwhile', () => {
  const before = { b: 2, d: NOW - 1, n: 4, r: 3 }, b = box({ 'webstack-v1': kitchen({ srs: { 'css-0': before } }) }), was = grade(ways(b), 'css-0', false, NOW);
  const tab = JSON.parse(b.getItem('webstack-v1'));
  b.setItem('webstack-v1', JSON.stringify({ ...tab, dive: { css: { les: [0] } }, mine: [{ id: 'me-1' }] }));
  regrade(ways(b), 'css-0', was, NOW);
  const now = JSON.parse(b.getItem('webstack-v1'));
  assert.deepEqual([now.srs['css-0'], now.dive, now.mine], [{ b: 3, d: NOW + 7 * DAY, n: 5, r: 4 }, { css: { les: [0] } }, [{ id: 'me-1' }]]);
  regrade(ways(b), 'town-1-0', grade(ways(b), 'town-1-0', false, NOW), NOW);
  assert.deepEqual(JSON.parse(b.getItem('crumb-srs')), { 'town-1-0': { b: 1, d: NOW + DAY, n: 1, r: 1 } }, 'also for a new question');
});

test('work that is only half done counts as progress too', () => {
  assert.equal(inWords({ 'webstack-v1': kitchen({ dive: { css: { les: [0, 1, 1] } }, mine: [{ id: 'me-1' }] }), 'sal-write': '{"0":"let a"}' }), '2 lessons finished, 1 question you wrote and 1 piece of your own code');
  assert.equal(inWords({ 'sal-part': '{"i":2}' }), 'a start, without a finished lesson');
  assert.equal(inWords({ 'sal-lang': 'go', 'crumb-last': 'shop', 'crumb-night': '1' }), '', 'a choice is no progress');
});

test('a backup brings everything back on another device', () => {
  const all = { 'webdev-course': '{"done":["web"],"won":["web","css"],"code":{"t-js":"let a"}}', 'webstack-v1': kitchen({ srs: { 'css-0': { b: 1, d: NOW, n: 1, r: 1 } } }), 'sal-done': '0,3', 'sal-theme': 'dark', 'sal-build': '{"ok":[1]}', 'crumb-srs': '{"town-1-0":{"b":1,"d":1}}', 'crumb-last': 'town' };
  const here = box({ ...all, 'another-site': 'x' }), file = makeBackup(here, new Date(2027, 0, 5, 9));
  assert.equal(file.name, 'crumb-progress-2027-01-05.json');
  const read = readBackup(file.text), there = box({ 'sal-lang': 'go', 'another-site': 'y' });
  const undo = useBackup(there, read);
  assert.deepEqual(there.all(), { ...all, 'another-site': 'y' });
  useBackup(there, undo);
  assert.deepEqual(there.all(), { 'sal-lang': 'go', 'another-site': 'y' }, 'and it can be undone');
  assert.equal(inWords(all), '2 breads, 4 lessons finished, 2 questions answered, 1 piece of your own code and 1 system you built');
});

test('a file from the kitchen’s own backup works, and leaves the other places alone', () => {
  const read = readBackup(JSON.stringify({ app: 'web-stack', saved: '2026-12-01T08:00:00Z', data: { v: 2, srs: { 'css-0': { b: 1, d: 5 } } } })), b = box({ 'sal-done': '1', 'webstack-v1': '{"v":2}' });
  const undo = useBackup(b, read);
  assert.deepEqual([b.getItem('sal-done'), JSON.parse(b.getItem('webstack-v1')).srs], ['1', { 'css-0': { b: 1, d: 5 } }]);
  useBackup(b, undo);
  assert.equal(b.getItem('webstack-v1'), '{"v":2}');
});

test('a wrong file changes nothing, and a full browser keeps what it had', () => {
  for (const bad of ['', 'hello', '[]', '{"app":"other"}', '{"app":"crumb-to-cloud"}', '{"app":"crumb-to-cloud","data":[1]}', '{"app":"crumb-to-cloud","data":{"evil":"1","sal-done":3}}']) assert.ok(readBackup(bad).problem, bad);
  assert.deepEqual(readBackup('{"app":"crumb-to-cloud","data":{"evil":"1","sal-done":"0"}}').data, { 'sal-done': '0' });
  const b = box({ 'sal-done': '0,1', 'crumb-last': 'town' }, 60);
  assert.throws(() => useBackup(b, { data: { 'sal-done': '0', 'webstack-v1': 'x'.repeat(100) } }));
  assert.deepEqual(collect(b), { 'sal-done': '0,1', 'crumb-last': 'town' });
});
