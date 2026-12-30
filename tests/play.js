// Shared by the game tests: one page, and a check that a game gave its bread.
const assert = require('node:assert/strict');
const { start } = require('./helpers');

module.exports = async () => {
  const app = await start(), p = await app.open().catch(async e => { await app.stop(); throw e; });   // or the browser would stay open
  const won = async id => { assert.ok((await p.saved()).won.includes(id), `${id} is won`); assert.match(await p.textContent('#pz-' + id), /You won/); assert.deepEqual(p.problems, []); };
  const says = (sel, re) => p.waitForFunction(([s, r]) => new RegExp(r).test(document.querySelector(s).textContent), [sel, re.source]);
  return { app, p, won, says };
};
