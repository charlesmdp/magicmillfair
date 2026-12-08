// Checks of how the extras are switched on (src/extras/index.js: loadExtras), without a browser. The game hears its
// switches more than once as a page opens — when it starts, and again when the relay is reached (src/main.js:
// applyRelease) — and whenever the owner changes one. Each time it asks for the extras that are on. Asked again
// while it was still fetching and building them, it built a second time every one that was not finished: two of
// each game from there to the end of the list — two actions for one key, two sessions for one press. Here: asked
// twice, three times, at any moment, each extra is built once; one that fails leaves the others alone and is tried
// again; and the game asks for every extra there is.
// usage: node tools/extras-once-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXTRAS, loadExtras } from '../src/extras/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const quiet = async (fn) => { const was = console.error, said = []; console.error = (...a) => said.push(a.join(' ')); try { return [await fn(), said]; } finally { console.error = was; } };

/**
 * A table of extras that only count: `ids`, each fetched in `fetch` ms and built in `build` ms. `bad`: { id: 'load' |
 * 'attach' | n (fails so many times, then works) }. → { table, built: { id: how many times }, asked: { id: how many
 * times its file was asked for }, order: [id, …], story: ['ask one', …, 'build one', …] }
 */
function fake(ids, { fetch = 12, build = 8, bad = {}, nothing = [] } = {}) {
  const built = Object.fromEntries(ids.map((id) => [id, 0])), asked = Object.fromEntries(ids.map((id) => [id, 0])), order = [], story = [], left = { ...bad };
  const table = Object.fromEntries(ids.map((id) => [id, { name: id, load: async () => {
    asked[id]++; story.push(`ask ${id}`);
    await sleep(fetch);
    if (left[id] === 'load') throw new Error(`${id} is not to be had`);
    return { attach: async (app) => {
      await sleep(build);
      if (left[id] === 'attach') throw new Error(`${id} does not build`);
      if (left[id] > 0) { left[id]--; throw new Error(`${id} does not build yet`); }
      built[id]++; order.push(id); story.push(`build ${id}`); (app.things ||= []).push(id);
      return nothing.includes(id) ? undefined : { id };
    } };
  } }]));
  return { table, built, asked, order, story };
}
const all = (ids) => Object.fromEntries(ids.map((id) => [id, true]));
const IDS = ['one', 'two', 'three', 'four', 'five', 'six'];

// ---------------------------------------------------------------- asked once: as it always was
{
  const f = fake(IDS), app = {};
  const built = await loadExtras(app, { one: true, three: true, six: true }, f.table);
  check('asked once: what is on is built, in the order of the list, and nothing else — and what each built is kept under its name', f.order.join() === 'one,three,six' && Object.keys(built).join() === 'one,three,six' && built.three.id === 'three' && app.extras === built, f.built);
  await loadExtras(app, { one: true, two: true, three: true, six: true }, f.table);
  check('asked again later with one more switch on: only the new one is built', f.order.join() === 'one,three,six,two' && Object.values(f.built).every((n) => n <= 1), f.order.join(' '));
}

// ---------------------------------------------------------------- asked again while it is at it
{
  // (as a page opens: the switches are heard when it starts, and again a moment later when the relay is reached)
  const rows = [];
  for (const late of [0, 5, 14, 22, 37, 55, 90]) {
    const f = fake(IDS), app = {};
    const first = loadExtras(app, all(IDS), f.table);
    await sleep(late);
    const second = loadExtras(app, all(IDS), f.table);
    const [a, b] = await Promise.all([first, second]);
    rows.push({ late, counts: Object.values(f.built).join(''), order: f.order.join() === IDS.join(), same: a === b, things: app.things.length });
  }
  check('asked a second time while the first is still fetching and building — at once, in the middle of one, between two, near the end —: every extra is built once, in the order of the list', rows.every((r) => r.counts === '111111' && r.order && r.same && r.things === IDS.length), rows.map((r) => `${r.late} ms: ${r.counts}`).join(' · '));
  const f = fake(IDS, { fetch: 3, build: 20 }), app = {};
  const calls = [];
  for (let k = 0; k < 6; k++) { calls.push(loadExtras(app, all(IDS), f.table)); await sleep(9); }
  await Promise.all(calls);
  check('asked six times in a row, as when the owner flips six switches one after the other: still once each', Object.values(f.built).join('') === '111111' && app.things.length === IDS.length, f.built);
}
{
  // (the owner switches one more on while the page is still building the others)
  const f = fake(IDS), app = {};
  const first = loadExtras(app, all(['one', 'two', 'three']), f.table);
  await sleep(18);
  const second = loadExtras(app, all(['one', 'two', 'three', 'five']), f.table);
  await Promise.all([first, second]);
  check('one more switched on while the others are being built: it is built too, once, and what is off is not', Object.values(f.built).join('') === '111010', f.built);
}

// ---------------------------------------------------------------- their files, all at once
{
  // (a visitor waits for them at the door — src/main.js: door —: one after the other, each file was a trip to the
  // server and back before the next was even asked for)
  const f = fake(IDS), app = {};
  const first = loadExtras(app, all(['one', 'two', 'four', 'six']), f.table);
  await sleep(18);
  await Promise.all([first, loadExtras(app, all(IDS), f.table), loadExtras(app, all(IDS), f.table)]);
  const firstBuild = f.story.findIndex((w) => w.startsWith('build')), early = f.story.slice(0, firstBuild).join(), own = f.order.filter((id) => ['one', 'two', 'four', 'six'].includes(id)).join();
  check('the files of the extras that are on are all asked for before the first of them is built — each once, however many times the switches are heard — and those of one asking are built in the order of the list all the same', early.startsWith('ask one,ask two,ask four,ask six') && Object.values(f.asked).join('') === '111111' && Object.values(f.built).join('') === '111111' && own === 'one,two,four,six', f.story.join(' · '));
}

// ---------------------------------------------------------------- one that fails
{
  const f = fake(IDS, { bad: { two: 'load', four: 'attach' } }), app = {};
  const [[built], said] = await quiet(() => Promise.all([loadExtras(app, all(IDS), f.table), loadExtras(app, all(IDS), f.table)]));
  check('one that cannot be fetched and one that cannot be built leave the others alone — and it is said, once each', Object.values(f.built).join('') === '101011' && !built.two && !built.four && said.filter((s) => /\[extras\] two:/.test(s)).length >= 1 && said.filter((s) => /\[extras\] four:/.test(s)).length >= 1 && said.length <= 4, { built: f.built, said: said.length });
  const g = fake(IDS, { bad: { three: 1 } }), app2 = {};
  await quiet(() => loadExtras(app2, all(IDS), g.table));
  const before = { ...g.built };
  await loadExtras(app2, all(IDS), g.table);
  check('one that failed is tried again the next time the switches are heard, and nothing else is built again', before.three === 0 && Object.values(g.built).join('') === '111111' && !app2.extrasGoing?.three, { before, after: g.built });
}
{
  const f = fake(IDS, { nothing: ['two', 'five'] }), app = {};
  await Promise.all([loadExtras(app, all(IDS), f.table), loadExtras(app, all(IDS), f.table)]);
  await loadExtras(app, all(IDS), f.table);
  check('an extra that gives nothing back is known to be built all the same', Object.values(f.built).join('') === '111111' && app.extras.two === true && app.extras.five === true, f.built);
}

// ---------------------------------------------------------------- the game's own list
{
  const main = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8'), config = fs.readFileSync(path.join(ROOT, 'src/app/config.js'), 'utf8');
  const asked = (main.match(/const EXTRA = \[([^\]]+)\]/) || ['', ''])[1].split(',').map((s) => s.trim().replace(/'/g, '')).filter(Boolean);
  const ids = Object.keys(EXTRAS), missing = ids.filter((id) => !asked.includes(id)), unknown = asked.filter((id) => !ids.includes(id)), noSwitch = ids.filter((id) => !new RegExp(`^\\s*${id}: (false|true),`, 'm').test(config));
  check('every extra there is has a name and a way to be fetched, the game asks for each of them when its switch is on, and each has its switch (RELEASE)', ids.length > 20 && ids.every((id) => EXTRAS[id].name && typeof EXTRAS[id].load === 'function') && !missing.length && !unknown.length && !noSwitch.length, missing.length || unknown.length || noSwitch.length ? { missing, unknown, noSwitch } : `${ids.length} extras`);
}

const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} checks passed`);
process.exit(passed === results.length ? 0 : 1);
