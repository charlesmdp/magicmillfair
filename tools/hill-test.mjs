// Checks of Jump the Logs, without a browser: the slope is open ground — no tree on it, no water —, up the
// hillside, over its brow and across the bench to the bell; what rolls is the same for everybody and gets worse
// towards the top; a log is jumped, the rest is kept out of the way of; barrels also come in ranks, from rope to
// rope, with one way through — and nothing ever closes the slope; what hits carries one back down, never to the
// start; the climbs leave together on the shared clock; a bot that reads the slope gets to the bell.
// And nobody gets up it without reading it: those who keep to a rope — either one, jumping the logs or not — or
// to any line across the slope are measured against that bot (they used to beat it: see `WAS`).
// usage: node tools/hill-test.mjs [--as-it-was=<a copy of an older slope.js>]   (…and the same climbers on those rules)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import * as RULES from '../src/world/zones/games/hill/slope.js';
import { BOARDS as SERVER } from '../server/scores.js';

const { HILL, BOARD, nextStart, thingAt, rolling, wayThrough, startClimb, stepClimb, slopeAt, botInput, botClimb, stretchOf, fastest, liftAt } = RULES;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };
const H = HILL, R = H.rank, TOP = H.length + 3, EDGE = H.half - H.body;
// (the clock of the game is the time of day: what holds a few minutes after zero must hold on a day like today)
const TODAY = Date.UTC(2026, 11, 1) / 1000;
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/world/world.json'), 'utf8'));
const { data, info } = await sharp(path.join(ROOT, 'public/assets/world/height.png')).raw().toBuffer({ resolveWithObject: true });
const [lo, hi] = meta.heightRange, N = info.width, half = N / 2;
const height = (x, z) => { const i = (Math.floor(Math.min(half - 1, Math.max(-half, z)) + half) * N + Math.floor(Math.min(half - 1, Math.max(-half, x)) + half)) * info.channels; return ((data[i] * 256 + data[i + 1]) / 65535) * (hi - lo) + lo; };
// (…and as the game reads the ground, between the four posts around: for what the camera of a climb sees, along the middle of the slope)
const post = (i, j) => { const k = (Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))) * info.channels; return ((data[k] * 256 + data[k + 1]) / 65535) * (hi - lo) + lo; };
const ground = (s) => { const p = slopeAt(s, 0), fx = p.x + half - 0.5, fz = p.z + half - 0.5, i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j; return post(i, j) * (1 - a) * (1 - b) + post(i + 1, j) * a * (1 - b) + post(i, j + 1) * (1 - a) * b + post(i + 1, j + 1) * a * b; };
const T = new Float32Array(fs.readFileSync(path.join(ROOT, 'public/assets/world/trees.bin')).buffer.slice(0));
const run = (st, secs, drive, stop) => { const input = { up: 0, side: 0, jump: false }, events = [], seen = []; for (let t = 0; t < secs && !st.over; t += H.step) { input.jump = false; drive?.(st, input, t); stepClimb(st, H.step, input, events); for (const e of events) seen.push({ ...e, at: t }); events.length = 0; if (stop?.(st, seen)) break; } return seen; };
const mid = (a) => a.slice().sort((p, q) => p - q)[a.length >> 1], secs = (ms) => (Number.isFinite(ms) ? `${(ms / 1000).toFixed(1)} s` : 'never');
/** A moment of the world's clock when a thing of that kind is about to come past metre `s`, and that thing. */
// (`quiet`: a moment when nothing else is coming down the same way — the slope is busy now, and one thing is looked at)
const meeting = (kind, s, quiet = false) => { for (let c = 20; c < 6000; c += 0.05) { let found = null; const all = []; rolling(c, (t) => { all.push({ ...t }); if (t.kind === kind && !t.rank && t.s > s + 6 && t.s < s + 7 && t.end < s - 2) found = { ...t }; /* (one that goes on past the place: it is not stopped at a line before) */ }); if (found && (!quiet || all.every((t) => t.n === found.n || t.s < s - 2 || t.s > s + 17 || Math.abs(t.u - found.u) > t.half + found.half + 0.8))) return { clock: c, thing: found }; } return null; };
/** The rank a barrel belongs to. */
const rankOf = (t) => Math.floor((-1 - t.n) / R.places);
/**
 * Who does not read the slope, on the rules `S` (these, or older ones): they keep to one line across it — `u`:
 * against a rope, or anywhere — and only push up; knocked aside, they come back to their line. `jump`: over the
 * logs that come at them. → { time (ms; Infinity: still on the slope after `limit` seconds), hits, by (what hit them) }
 */
const keepTo = (S, t0, u, jump, limit = 400) => {
  const G = S.HILL, st = S.startClimb(t0, u), input = { up: 1, side: 0, jump: false }, events = [], by = {};
  for (let t = 0; t < limit && !st.over; t += G.step) {
    input.jump = false; input.side = Math.max(-1, Math.min(1, (u - st.u) * 3));
    if (jump && st.h <= 0 && st.knock <= 0) S.rolling(st.t0 + st.clock, (q) => { if (q.kind !== 'log') return; const when = (q.s - st.s) / (q.v + Math.max(1, st.vs)); if (when > 0.12 && when < 0.3 && Math.abs(st.u - q.u) < q.half + G.body + 0.2) input.jump = true; });
    S.stepClimb(st, G.step, input, events);
    for (const e of events) if (e.type === 'hit') { const what = e.rank ? 'rank' : e.kind; by[what] = (by[what] || 0) + 1; }
    events.length = 0;
  }
  return { time: st.over ? st.time : Infinity, hits: st.hits, by };
};
/** The bot of the rules `S`, from a start at `t0`. */
const reads = (S, t0, limit = 400) => { const st = S.startClimb(t0), input = { up: 0, side: 0, jump: false }; for (let t = 0; t < limit && !st.over; t += S.HILL.step) { S.botInput(st, input); S.stepClimb(st, S.HILL.step, input, null); } return { time: st.over ? st.time : Infinity, hits: st.hits, by: {} }; };
/** The climbers that are measured, on the rules `S`, `starts` starts each: { name: { med, best, hits (a climb), by } }. */
const CLIMBERS = { 'the bot that reads the slope': null, 'left rope, jumping': [-1, true], 'left rope, no jump': [-1, false], 'right rope, jumping': [1, true], 'right rope, no jump': [1, false] };
const measure = (S, starts) => {
  const out = {}, edge = S.HILL.half - S.HILL.body;
  for (const [name, how] of Object.entries(CLIMBERS)) {
    const runs = []; for (let k = 0; k < starts; k++) runs.push(how ? keepTo(S, 1000 + k * S.HILL.every, how[0] * edge, how[1]) : reads(S, 1000 + k * S.HILL.every));
    const by = {}; for (const r of runs) for (const [what, n] of Object.entries(r.by)) by[what] = (by[what] || 0) + n / starts;
    out[name] = { med: mid(runs.map((r) => r.time)), best: Math.min(...runs.map((r) => r.time)), hits: runs.reduce((a, r) => a + r.hits, 0) / starts, by };
  }
  return out;
};
const table = (m) => Object.entries(m).map(([name, r]) => `${name} ${secs(r.med)} (hit ${r.hits.toFixed(1)} times)`).join(' · ');
// The complaint that changed these rules — "the strategy is simply to hug the left edge or the right edge" —, as
// the same climbers measured it on the rules of before (66 m of slope, twenty-four starts each; the median climb in
// seconds, the hits of a climb): along the left rope, jumping the logs, one beat the bot that read the slope, and
// was hit half as often. (Measured again by --as-it-was=<a copy of the rules of before>: `git show
// edaf4e9:src/world/zones/games/hill/slope.js`.)
const WAS = { length: 66, 'the bot that reads the slope': [24.3, 3.2], 'left rope, jumping': [20.6, 1.3], 'left rope, no jump': [27.2, 4.2], 'right rope, jumping': [23.2, 2.7], 'right rope, no jump': [27.1, 4.7] };

{
  let trees = 0, worst = 0, wet = 0; const hs = [];
  for (let i = 0; i + 5 < T.length; i += 6) { const px = T[i] - H.from.x, pz = T[i + 1] - H.from.z, al = px * Math.sin(H.yaw) + pz * Math.cos(H.yaw), ac = Math.abs(-px * Math.cos(H.yaw) + pz * Math.sin(H.yaw)); if (al > -5 && al < H.length + 6 && ac < H.half + 2.5) trees++; }
  for (let s = 0; s <= TOP + 4; s += 2) { const p = slopeAt(s, 0), h = height(p.x, p.z); hs.push(h); if (h < 10.6) wet++; for (const u of [-H.half, H.half]) { const q = slopeAt(s, u); worst = Math.max(worst, Math.abs(height(q.x, q.z) - h)); } }
  check('the slope is open ground: no tree on it, none of it under water', trees === 0 && wet === 0, `${trees} trees`);
  // (the hillside, then its brow — where the ground stops climbing —, then the bench behind it, as far as the cliff)
  const at = (s) => hs[Math.round(s / 2)], brow = 2 * hs.findIndex((h, i) => i > 4 && hs[i + 2] - h < 0.6), rise = at(brow) - hs[0];
  const bumps = Math.max(...hs.slice(0, brow / 2 + 1).map((h, i) => Math.abs(h - (hs[0] + (rise * i * 2) / brow)))), bench = hs.slice(brow / 2 + 1), steps = bench.map((h, i) => h - (i ? bench[i - 1] : at(brow)));
  check(`a longer slope: ${H.length} m (it was ${WAS.length}) — an even climb up the hillside from the pond, over its brow, and on across the bench to the bell, short of the cliff`,
    H.length >= WAS.length * 1.25 && rise > 18 && bumps < 2.5 && worst < 2.2 && brow > 50 && brow < H.length - 10 && Math.max(...steps) < 1 && Math.min(...steps) > -0.3,
    `${rise.toFixed(0)} m up in the ${brow} m of the hillside, never more than ${bumps.toFixed(1)} m off the straight; then ${(at(TOP) - at(brow)).toFixed(1)} m up in the ${TOP - brow} m of bench to where things are let go; ${worst.toFixed(1)} m of tilt across at most`);
  check('the last stretch is the bench: its line is at the brow, and whoever is on the hillside is in the three others', Math.abs(H.tiers[2] - brow) <= 4 && H.tiers.every((t, i) => Math.abs(t - ((i + 1) * H.length) / 4) < 0.01), `lines at ${H.tiers.join(', ')} m, the brow at ${brow} m`);
  // ---- what comes is seen in time, the brow notwithstanding. The camera of a climb (HILL.eye, liftAt): how far up
  // the slope it sees — the middle of a barrel there, and of every one nearer, clear of the ground between
  const E = H.eye, sees = (cs, cy, to) => { const ty = ground(to) + H.kinds.barrel.r; for (let q = cs + 0.5; q < to - 0.3; q += 0.5) if (ground(q) > cy + ((ty - cy) * (q - cs)) / (to - cs)) return false; return true; };
  const sight = (s, lift) => { const cs = Math.max(-6, s - E.back), cy = ground(cs) + E.up + lift; let far = s; for (let to = s + 1; to <= TOP; to += 0.5) { if (!sees(cs, cy, to)) break; far = to; } return far; };
  // (a rank closes at its speed and the climber's; one that is seen on the line of the top was seen standing there first)
  const warned = (s, far) => (far - s) / (R.speed + H.run) + (far >= TOP - 0.01 ? R.ready : 0);
  let least = Infinity, where = 0, low = Infinity, most = 0;
  for (let s = 1; s <= H.length - 1; s++) { const lift = liftAt(s, ground), w = warned(s, sight(s, lift)); if (w < least) { least = w; where = s; } low = Math.min(low, warned(s, sight(s, 0))); most = Math.max(most, lift); }
  check('a rank is in sight in time all the way up, over the brow too: the camera of a climb rises as the brow comes, and only then', least >= 2.5 && low < 1.8 && most > 4 && most <= E.most && liftAt(10, ground) === 0 && liftAt(H.length - 6, ground) < 0.3,
    `${least.toFixed(1)} s before it comes at the least (${where} m up) — it would be ${low.toFixed(1)} s with the camera left low; raised by ${most.toFixed(1)} m at the most`);
}
{
  // what rolls: the same for everybody, every kind, each down to its line
  const a = thingAt(41, 60.3), b = thingAt(41, 60.3), c = thingAt(-9, 60.3), d = thingAt(-9, 60.3);
  const kinds = {}, ends = { log: 99, barrel: 99, boulder: 99, rank: 99 }; let most = 0;
  for (let c = 100; c < 400; c += 0.25) { let n = 0; rolling(c, (t) => { n++; const what = t.rank ? 'rank' : t.kind; kinds[what] = (kinds[what] || 0) + 1; ends[what] = Math.min(ends[what], t.s); if (Math.abs(t.u) + t.half > H.half + 0.01) kinds.out = 1; }); most = Math.max(most, n); }
  check('what rolls is the same for everybody, and stays on the slope', JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(c) === JSON.stringify(d) && !kinds.out);
  check('logs, barrels and boulders — and it gets worse as one climbs: the boulders stop first, then the barrels (those of the ranks too)', kinds.log > kinds.barrel && kinds.barrel > kinds.boulder && ends.log < 1 && Math.abs(ends.barrel - H.kinds.barrel.end) < 1 && Math.abs(ends.rank - H.tiers[0]) < 1 && Math.abs(ends.boulder - H.kinds.boulder.end) < 1, `logs to the foot, barrels down to ${H.kinds.barrel.end} m, boulders to ${H.kinds.boulder.end} m; ${most} rolling at once at most`);
  // four stretches, each busier than the one below: a log now and then at the foot — nothing else —, barrels from the second, boulders from the third
  const on = [0, 0, 0, 0], seen = [new Set(), new Set(), new Set(), new Set()]; let looks = 0;
  for (let c = 100; c < 700; c += 0.5) { looks++; rolling(c, (t) => { if (t.s < 0 || t.s > H.length) return; const k = stretchOf(t.s) - 1; on[k]++; seen[k].add(t.kind); }); }
  const mean = on.map((n) => n / looks);
  check('four stretches, each busier than the one below: a log now and then on the first and nothing else, barrels from the second, boulders from the third, everything on the last',
    H.tiers.length === 3 && mean[0] < 1.2 && mean[1] > mean[0] * 1.6 && mean[2] > mean[1] * 1.6 && mean[3] > mean[2] * 1.3 && [...seen[0]].join() === 'log' && [...seen[1]].sort().join() === 'barrel,log' && seen[2].size === 3 && seen[3].size === 3
    && stretchOf(1) === 1 && stretchOf(H.tiers[0] + 1) === 2 && stretchOf(H.tiers[1] + 1) === 3 && stretchOf(H.tiers[2] + 1) === 4, `things on each stretch at once: ${mean.map((v) => v.toFixed(1)).join(' / ')}`);
  const apex = (H.jump * H.jump) / (2 * H.g);
  check('a jump clears a log, not a barrel', apex > H.kinds.log.clear + 0.2 && apex < H.kinds.barrel.r * 2 + 0.1, `a jump goes ${apex.toFixed(2)} m up`);
  // nothing starts at full speed under the nose of who is near the bell: a second to gather it
  const first = thingAt(500, 500 * H.period + 0.5), then = thingAt(500, 500 * H.period + H.gather + 1), later = thingAt(500, 500 * H.period + H.gather + 2);
  check('whatever is let go gathers its speed: it is seen to start', H.gather >= 1 && TOP - first.s < first.v * 0.5 * 0.3 && Math.abs(then.s - later.s - then.v) < 1e-6, `${(TOP - first.s).toFixed(1)} m in its first half second, then ${then.v.toFixed(1)} m/s`);
}
{
  // ---- no rope is a shelter (they were: things kept inside the ropes, and few came by them)
  const lines = [-EDGE, 0, EDGE], by = lines.map(() => ({ log: 0, hard: 0 })), seen = new Set(), s0 = H.length - 10, mins = 20;
  // (each single thing is looked at once, as it crosses a row of the last stretch: would it meet who stands on each line?)
  for (let c = 1000; c < 1000 + mins * 60; c += 0.05) rolling(c, (t) => { if (t.rank || seen.has(t.n) || t.s > s0 || t.s < s0 - 1.5) return; seen.add(t.n); lines.forEach((u, i) => { if (Math.abs(t.u - u) < (t.kind === 'log' ? t.half + H.body * 0.6 : t.r + H.body)) by[i][t.kind === 'log' ? 'log' : 'hard']++; }); });
  check('no rope is a shelter: barrels and boulders come along each rope as often as up the middle, and logs half as often at the least (a wide log always lies across the middle)',
    by[0].hard >= by[1].hard * 0.8 && by[2].hard >= by[1].hard * 0.8 && by[0].log >= by[1].log * 0.5 && by[2].log >= by[1].log * 0.5,
    `a minute, on the last stretch: by the left rope ${(by[0].log / mins).toFixed(0)} logs and ${(by[0].hard / mins).toFixed(1)} of what cannot be jumped, up the middle ${(by[1].log / mins).toFixed(0)} and ${(by[1].hard / mins).toFixed(1)}, by the right rope ${(by[2].log / mins).toFixed(0)} and ${(by[2].hard / mins).toFixed(1)} (as it was: 8 and 7, 61 and 23, 8 and 8)`);
  // ---- the ranks: barrels abreast from rope to rope, one way through, never where the last one was
  const pitch = (2 * (H.half - H.kinds.barrel.r - 0.2)) / (R.places - 1), ways = [], counts = new Set(); let stay = 0, reach = [9, -9];
  for (let k = 200; k < 1200; k++) {
    const w = wayThrough(k), there = []; for (let i = 0; i < R.places; i++) { const t = thingAt(-1 - (k * R.places + i), k * R.every + 3); if (t.alive) there.push(t.u); }
    ways.push(w.first); counts.add(there.length); reach = [Math.min(reach[0], ...there), Math.max(reach[1], ...there)];
    // (its way through is where no barrel is: so wide, between the two beside it — or between one and a rope)
    if (there.some((u) => Math.abs(u - w.u) < pitch * (R.open + 1) / 2 - 1e-6) || w.first < 0 || w.first + R.open > R.places) stay = -1e9;
    if (ways.length > 1 && Math.abs(w.first - ways[ways.length - 2]) < R.open) stay++;
  }
  const room = pitch * (R.open + 1) - 2 * (H.kinds.barrel.r + H.body), ready = thingAt(-1 - 300 * R.places, 300 * R.every - 1), gone = thingAt(-1 - 300 * R.places, 300 * R.every + 2), places = new Set(ways);
  check(`barrels also come in ranks: ${R.places - R.open} abreast from rope to rope, one way through — wide enough, never where the way through the last rank was, and anywhere across the slope in turn`,
    counts.size === 1 && counts.has(R.places - R.open) && stay === 0 && room > 4 * H.body && reach[0] < -EDGE + 0.9 && reach[1] > EDGE - 0.9 && places.size === R.places - R.open + 1,
    `${room.toFixed(2)} m of room for the middle of a climber (who is ${(2 * H.body).toFixed(1)} m wide); the way through moves ${R.open} to ${Math.max(...ways.map((w, i) => (i ? Math.abs(w - ways[i - 1]) : 0)))} places from one rank to the next`);
  check('a rank is seen before it comes: it stands on the line of the top, then is let go — all ranks at one speed, none catches another up', ready.alive && ready.age < 0 && Math.abs(ready.s - TOP) < 1e-9 && R.ready >= 2 && gone.s < TOP - R.speed && gone.v === R.speed && R.every * R.speed > 20,
    `${R.ready} s on the line; one every ${R.every} s, ${(R.every * R.speed).toFixed(0)} m apart on the slope`);
  // ---- there is always a way: through every rank, and across every row of the slope, at every moment
  let ranks = 0, breach = 0, tight = Infinity, rows = 0, narrow = Infinity; const things = [];
  for (const from of [1000, TODAY]) for (let c = from; c < from + 600; c += 0.1) {
    things.length = 0;
    rolling(c, (t) => { if (t.kind !== 'log' && t.s < TOP - 0.01) things.push({ s: t.s, u: t.u, reach: t.r + H.body, k: t.rank ? rankOf(t) : null }); });
    const done = new Set();
    for (const t of things) {
      if (t.k !== null && !done.has(t.k)) { done.add(t.k); ranks++; const way = wayThrough(t.k).u; for (const o of things) if (o.k === null && Math.abs(o.s - t.s) <= R.clear) { const gap = Math.abs(o.u - way) - o.reach; tight = Math.min(tight, gap); if (gap < R.lane - 1e-6) breach++; } }
      // (the rows about each thing that cannot be jumped: what is left, from rope to rope, for the middle of a climber)
      for (const off of [-0.6, 0, 0.6]) {
        const s = t.s + off, spans = [];
        for (const o of things) { const d = Math.abs(o.s - s); if (d < o.reach) { const w = Math.sqrt(o.reach * o.reach - d * d); spans.push([o.u - w, o.u + w]); } }
        spans.sort((p, q) => p[0] - q[0]);
        let x = -EDGE, free = 0; for (const [p, q] of spans) { if (p > x) free = Math.max(free, p - x); x = Math.max(x, q); }
        rows++; narrow = Math.min(narrow, Math.max(free, EDGE - x));
      }
    }
  }
  check('through every rank the way is kept clear: no barrel, no boulder comes into it for six metres before the rank and behind it', ranks > 5000 && breach === 0 && R.clear >= 6, `${ranks} looks at a rank on the slope (twenty minutes of the clock, half of them on a day like today); the closest any came to the middle of a way through: ${tight.toFixed(2)} m clear of a climber there`);
  check('never a wall: what cannot be jumped never closes the slope from rope to rope — never three abreast', narrow > 2 * H.body, `${rows} rows looked at; the narrowest way left: ${narrow.toFixed(2)} m for the middle of a climber`);
  // ---- as many copies of each kind as can roll at once are drawn (Hill.js: ROLLING)
  const most = { log: 0, barrel: 0, boulder: 0 }, n = { log: 0, barrel: 0, boulder: 0 };
  for (const from of [1000, TODAY]) for (let c = from; c < from + 1800; c += 0.1) { n.log = n.barrel = n.boulder = 0; rolling(c, (t) => { n[t.kind]++; }); for (const k in n) most[k] = Math.max(most[k], n[k]); }
  const pools = Object.fromEntries([...fs.readFileSync(path.join(ROOT, 'src/world/zones/games/hill/Hill.js'), 'utf8').match(/const ROLLING = \{([^}]*)\}/)[1].matchAll(/(\w+): (\d+)/g)].map((m) => [m[1], +m[2]]));
  check('everything that rolls can be drawn: the view keeps more copies of each kind than ever roll at once', Object.keys(most).every((k) => pools[k] >= most[k] + 3), `at once at most, in an hour of the clock: ${Object.entries(most).map(([k, v]) => `${v} ${k}s (${pools[k]} copies)`).join(', ')}`);
}
{
  // a log: run into, it carries one back down; jumped, nothing happens
  const m = meeting('log', 10, true), into = startClimb(m.clock, m.thing.u), over = startClimb(m.clock, m.thing.u); into.s = over.s = 10;
  const seen = run(into, 4, (q, i) => { i.up = 1; }, (q, ev) => ev.some((e) => e.type === 'up')); let low = 99; for (const e of seen) void e;
  const gone = (q, n) => { let d = -9; rolling(q.t0 + q.clock, (t) => { if (t.n === n) d = t.s - q.s; }); return d; };
  run(over, 3, (q, i) => { i.up = 1; const d = gone(q, m.thing.n); i.jump = d > 0 && d < 3.2 && q.h <= 0; }, (q) => gone(q, m.thing.n) < -1.5);
  low = into.s;
  check('run into, a log carries one back down a few metres — not to the start', seen.some((e) => e.type === 'hit' && e.kind === 'log') && into.hits === 1 && low < 10 && low > 2, `back at ${low.toFixed(1)} m`);
  check('jumped in time, nothing happens', over.hits === 0 && over.jumps === 1 && over.s > 10.4, `${over.hits} hits, ${over.jumps} jump, on at ${over.s.toFixed(1)} m`);
  const mb = meeting('boulder', 50), under = startClimb(mb.clock, mb.thing.u), aside = startClimb(mb.clock, mb.thing.u + (mb.thing.u > 0 ? -2.6 : 2.6)); under.s = aside.s = 50;
  const past = (n) => (q) => { let d = -9; rolling(q.t0 + q.clock, (t) => { if (t.n === n) d = t.s - q.s; }); return d < -2.5 || q.hits > 0; };
  run(under, 3, (q, i) => { i.up = 1; i.jump = q.h <= 0; }, past(mb.thing.n)); run(aside, 3, (q, i) => { i.up = 1; }, past(mb.thing.n));
  check('a boulder cannot be jumped: one keeps out of its way', under.hits === 1 && aside.hits === 0);
  // a rank: whoever is in its way through when it comes is passed by; whoever is not is bowled over, jumping or not
  let met = null;
  for (let c = 40; c < 6000 && !met; c += 0.05) {
    const all = []; let k = null, row = 0;
    rolling(c, (t) => { all.push({ ...t }); if (t.rank && t.age > 0 && t.s > 36 && t.s < 37 && t.end < 28) { k = rankOf(t); row = t.s; } });
    if (k === null) continue;
    const way = wayThrough(k).u, wall = all.find((t) => t.rank && rankOf(t) === k && Math.abs(t.u - way) > 2).u;
    // (a quiet moment: nothing else on its way to either of the two who wait for it)
    if (all.every((t) => (t.rank && rankOf(t) === k) || t.s < 28 || t.s > row + 12 || (Math.abs(t.u - way) > t.half + 1.6 && Math.abs(t.u - wall) > t.half + 1.6))) met = { clock: c, k, way, wall };
  }
  const through = startClimb(met.clock, met.way), caught = startClimb(met.clock, met.wall); through.s = caught.s = 30;
  const passed = (q) => { let d = -9; rolling(q.t0 + q.clock, (t) => { if (t.rank && rankOf(t) === met.k) d = t.s - q.s; }); return d < -2.5 || q.hits > 0; };
  run(through, 3, (q, i) => { i.up = 1; }, passed); const told = run(caught, 3, (q, i) => { i.up = 1; i.jump = q.h <= 0; }, passed);
  check('a rank cannot be jumped: who is in its way through is passed by, who is not is bowled over — and told it was a rank', through.hits === 0 && caught.hits === 1 && told.some((e) => e.type === 'hit' && e.kind === 'barrel' && e.rank === true), `its way through ${met.way.toFixed(1)} m across; the other stood at ${met.wall.toFixed(1)} m`);
}
{
  const s0 = nextStart(100_000), s1 = nextStart(s0.at + 1);
  check('the climbs leave together: a start every ten seconds on the shared clock, each with its name', s0.at % (H.every * 1000) === 0 && s0.wait >= 3 && s0.wait < 3 + H.every && s1.at - s0.at === H.every * 1000 && s1.name !== s0.name && H.starts.includes(s0.name), `${s0.name}, then ${s1.name}`);
  const runs = []; for (let k = 0; k < 12; k++) runs.push(botClimb(1000 + k * H.every)); for (let k = 0; k < 6; k++) runs.push(botClimb(TODAY + k * H.every));
  const med = mid(runs.map((r) => r.time)), clean = runs.filter((r) => !r.hits).length;
  check('a bot that reads the slope gets to the bell, whichever start it takes, today as on the first day — in about half a minute, hit now and then on the way', runs.every((r) => r.over && r.hits <= 8 && r.time >= fastest() - 20 && r.time < 60000) && med > fastest() && med < 40000,
    `${runs.map((r) => (r.time / 1000).toFixed(1)).join(' · ')} s; ${clean} of ${runs.length} climbs without a hit (flat out with nothing in the way: ${(fastest() / 1000).toFixed(1)} s)`);
  const at = (dt) => { const st = startClimb(1040), input = { up: 0, side: 0, jump: false }; let acc = 0; for (let t = 0; t < 60 && !st.over; t += dt) { acc += dt; while (acc >= H.step && !st.over) { acc -= H.step; botInput(st, input); stepClimb(st, H.step, input, null); } } return st.time; };
  check('the same climb at 30 and at 144 frames a second', at(1 / 30) === at(1 / 144));
  // ---- who does not read the slope: along a rope — either one, jumping the logs or not —, and along any line
  const STARTS = 12, now = measure(RULES, STARTS), bot = now['the bot that reads the slope'], huggers = Object.entries(now).filter(([name]) => CLIMBERS[name]);
  check('hugging a rope is no way up any more: on either side, jumping the logs or not, it takes twice as long as reading the slope — and even its luckiest climb is slower than the bot\'s usual one',
    huggers.every(([, r]) => r.med > bot.med * 1.6 && r.best > bot.med && r.hits > bot.hits * 3 && (r.by.rank || 0) >= 3), table(now));
  console.log(`      what hits who keeps to a rope and jumps the logs, a climb: ${huggers.filter(([name]) => /jumping/.test(name)).map(([name, r]) => `${name.split(',')[0]}: ${Object.entries(r.by).sort((p, q) => q[1] - p[1]).map(([what, n]) => `${what} ${n.toFixed(1)}`).join(', ')}`).join(' · ')}`);
  console.log(`      as it was, on ${WAS.length} m (the same climbers on the rules of before): ${Object.keys(CLIMBERS).map((name) => `${name} ${WAS[name][0].toFixed(1)} s (hit ${WAS[name][1].toFixed(1)} times)`).join(' · ')}`);
  const lines = []; for (let i = -3; i <= 3; i++) { const u = (i * EDGE) / 3, t = []; for (let k = 0; k < STARTS; k++) t.push(keepTo(RULES, 1000 + k * H.every, u, true).time); lines.push([u, mid(t), Math.min(...t)]); }
  check('nor is any other line across the slope a place to stay: wherever one keeps to, jumping the logs, one is much later than who crosses', lines.every(([, m, b]) => m > bot.med * 1.6 && b > bot.med), lines.map(([u, m]) => `${u.toFixed(1)} m: ${secs(m)}`).join(' · '));
  // ---- its board
  const line = `hill: { order: '${BOARD.order}', min: ${String(BOARD.min).replace(/\B(?=(\d{3})+$)/g, '_')}, max: ${String(BOARD.max).replace(/\B(?=(\d{3})+$)/g, '_')} }`, S = SERVER.hill || {};
  check('its line for the boards of scores: a time, the less the better — none under the climb flat out with nothing in the way, which is what its bot does when nothing hits it', BOARD.order === 'asc' && BOARD.min === Math.floor(fastest() / 1000) * 1000 && BOARD.max === 600_000 && runs.every((r) => r.time >= BOARD.min && r.time <= BOARD.max), line);
  check('the server keeps its board by the same line (server/scores.js), behind its switch — and holds for the owner only a time no climb can make', S.order === BOARD.order && S.min === BOARD.min && S.max === BOARD.max && S.release === 'hill' && S.fast >= S.min && S.fast <= Math.min(fastest(), ...runs.map((r) => r.time)), JSON.stringify(S));
  // ---- the same climbers on older rules, when asked
  const older = process.argv.find((a) => a.startsWith('--as-it-was='));
  if (older) { const S0 = await import(pathToFileURL(path.resolve(older.slice(12))).href), was = measure(S0, 24); console.log(`      measured on ${older.slice(12)} (${S0.HILL.length} m, 24 starts): ${table(was)}`); console.log(`      …and on these rules (${H.length} m, 24 starts): ${table(measure(RULES, 24))}`); }
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
