// The joined progress: what each part saves, read as one story.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { LESSONS, readProgress } from '../src/progress.js';

const root = join(import.meta.dirname, '..'), read = (all) => readProgress((key) => all[key] ?? null);

test('someone new starts in the shop, at the first lesson', () => {
  const { places, here } = read({});
  assert.equal(here, 'shop');
  assert.deepEqual([places.shop.next.href, places.shop.begun, places.shop.count], ['./shop/#web', false, 0]);
});

test('each part is read in its own way of saving', () => {
  const { places } = read({
    'webdev-course': JSON.stringify({ done: ['web', 'html'], won: ['web', 'css'], code: {} }),
    'webstack-v1': JSON.stringify({ dive: { html: { les: [0, 1, 2, 3] }, css: { les: [0, 1, 2] }, js: { les: [1, 1, 1, 1] } } }),
    'sal-done': '0,1,3',
  });
  assert.deepEqual([...places.shop.done].sort(), ['css', 'html', 'web']);
  assert.deepEqual([...places.shop.prizes].sort(), ['css', 'web']);
  assert.equal(places.shop.next.id, 'js');
  assert.deepEqual([...places.kitchen.done], ['html'], 'a room is finished after four different lessons');
  assert.equal(places.kitchen.next.id, 'css');
  assert.deepEqual([places.town.count, places.town.next.href], [3, './town/#lesson-3']);
});

test('Continue goes to the place you were in last, until that one is finished', () => {
  assert.equal(read({ 'crumb-last': 'town' }).here, 'town');
  const all = JSON.stringify({ done: LESSONS.shop.map(([id]) => id), won: [] });
  assert.equal(read({ 'crumb-last': 'shop', 'webdev-course': all }).here, 'kitchen');
  assert.equal(read({ 'crumb-last': 'shop', 'webdev-course': all }).places.shop.complete, true);
});

test('damaged or strange saved text never stops the front door', () => {
  for (const bad of ['', 'null', '77', '"x"', '{', '[]', '{"done":5,"won":{"a":1},"dive":[1]}', '{"dive":null}', '{"dive":{"html":null,"css":{"les":"abcd"}}}']) {
    const { places, here } = read({ 'webdev-course': bad, 'webstack-v1': bad, 'sal-done': bad, 'crumb-last': bad });
    assert.deepEqual([places.shop.count, places.kitchen.count, places.town.count, here], [0, 0, 0, 'shop'], bad);
  }
  assert.equal(read({ 'sal-done': '0,99,-1,abc,,1' }).places.town.count, 2);
});

test('the lists of lessons are the ones in the parts', () => {
  const shop = readFileSync(join(root, 'parts/build/app.js'), 'utf8'), kitchen = readFileSync(join(root, 'parts/inside/index.html'), 'utf8'), town = readFileSync(join(root, 'parts/rush/src/js/data/lessons.js'), 'utf8');
  assert.deepEqual(LESSONS.shop.map(([id]) => id), [...shop.matchAll(/^ {2}\{ id: '(\w+)', n: /gm)].map((m) => m[1]));
  assert.deepEqual(LESSONS.kitchen.map(([id]) => id), [...kitchen.matchAll(/\bid:'([a-z]+)',name:'/g)].map((m) => m[1]));
  assert.deepEqual(LESSONS.town.map(([, name]) => name), [...town.matchAll(/^\{t:'((?:[^'\\]|\\.)+)'/gm)].map((m) => m[1]));
});
