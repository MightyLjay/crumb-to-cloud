// One file with everything you did in all three places. It can be loaded again on another phone or computer.
import { object, readProgress } from './progress.js';

const OURS = /^(webdev-course(-hung)?|webstack-v1|sal-[a-z-]{1,20}|crumb-(last|srs|night|stamped|been-[a-z]+|played-[a-z]+))$/, LIMIT = 5e6;
const BEGUN = /^(webdev-course|webstack-v1|sal-(part|write|build))$/; // the rest is only a choice or a place

const keysOf = (storage) => Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((k) => OURS.test(k));
export const collect = (storage) => Object.fromEntries(keysOf(storage).sort().map((k) => [k, storage.getItem(k)]));

const some = (n, one, many) => (n ? [`${n} ${n === 1 ? one : many}`] : []);
const size = (thing) => Object.keys(object(JSON.stringify(thing ?? null))).length;
/** What is in some saved data, in words. Empty when there is nothing worth keeping. */
export function inWords(data) {
  const { places } = readProgress((k) => data[k] ?? null), kitchen = object(data['webstack-v1']), cards = { ...object(data['crumb-srs']), ...object(JSON.stringify(kitchen.srs ?? null)) };
  const code = size(object(data['webdev-course']).code) + size(kitchen.code) + size(object(data['sal-write'])), own = Array.isArray(kitchen.mine) ? kitchen.mine.length : 0;
  const rooms = Object.values(object(JSON.stringify(kitchen.dive ?? null))).reduce((n, room) => n + (Array.isArray(room?.les) ? new Set(room.les).size : 0), 0); // four lessons in every room
  const parts = [...some(places.shop.prizes.size, 'bread', 'breads'), ...some(places.shop.count + rooms + places.town.count, 'lesson finished', 'lessons finished'), ...some(Object.keys(cards).length, 'question answered', 'questions answered'),
    ...some(own, 'question you wrote', 'questions you wrote'), ...some(code, 'piece of your own code', 'pieces of your own code'), ...some(Object.values(object(data['sal-build'])).length ? 1 : 0, 'system you built', '')];
  if (!parts.length) return Object.keys(data).some((k) => BEGUN.test(k)) ? 'a start, without a finished lesson' : '';
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
}

export function makeBackup(storage, now = new Date()) {
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  return { name: `crumb-progress-${day}.json`, text: JSON.stringify({ app: 'crumb-to-cloud', saved: now.toISOString(), data: collect(storage) }) };
}

/** Checks a file. Gives { data, saved, only } or { problem }. Files from the kitchen's older version work too. */
export function readBackup(text) {
  if (text.length > LIMIT) return { problem: 'That file is too big to be a progress file.' };
  const file = object(text), date = new Date(file.saved), saved = Number.isNaN(date.getTime()) ? null : date;
  const inside = object(JSON.stringify(file.data ?? null));
  if (file.app === 'web-stack' && Object.keys(inside).length) return { data: { 'webstack-v1': JSON.stringify(inside) }, saved, only: ['webstack-v1'] };
  if (file.app !== 'crumb-to-cloud') return { problem: 'That is not a progress file from Crumb.' };
  const data = Object.fromEntries(Object.entries(inside).filter(([k, v]) => OURS.test(k) && typeof v === 'string'));
  return inWords(data) ? { data, saved } : { problem: 'There is no progress in that file.' };
}

/** Puts the file in place of what is here. Returns what was here, so it can be undone. If the browser is full, everything stays as it was. */
export function useBackup(storage, { data, only }) {
  const before = collect(storage), put = (all) => {
    for (const k of only ?? keysOf(storage)) storage.removeItem(k);
    for (const [k, v] of Object.entries(all)) storage.setItem(k, v);
  };
  try { put(data); } catch (error) { put(only ? Object.fromEntries(only.filter((k) => k in before).map((k) => [k, before[k]])) : before); throw error; }
  return { data: only ? Object.fromEntries(only.filter((k) => k in before).map((k) => [k, before[k]])) : before, only };
}
