// Checks of Up the Tall Tree, without a browser: the tree stands on an islet far from the island and its arch on
// the west meadow; a tree is the same for everybody who leaves with one start; two ways go up it, half a round
// apart at the foot, each begun by a giraffe whose head comes down within a jump of the sand; every perch is within
// a jump of the one before, the last of a stretch within a jump of the shelf over it; the five kinds of helpers are
// there, and bees; one runs and jumps as the rules say — a jump held is higher than a jump tapped, a perch is landed
// on from above and passed through from below —; a toucan carries, a sloth lifts, a snake is a step only while it is
// stretched out, a monkey throws one up, a bee stings; a fall stops on the shelf below; before the start nobody
// leaves the ground; a climber that knows the tree reaches the nest of every tree, the same on every device; the
// line of its board of scores.
// usage: node tools/tree-test.mjs
import { check, done, ground, carried } from './lib/check.mjs';
import { BOARDS as SERVER } from '../server/scores.js';
import { BOARDS as NAMES } from '../server/catalog.js';
import { BOUNDS } from '../src/world/layout/layout.js';
import { CROSS } from '../src/world/zones/games/cross/rules.js';
import { HERD } from '../src/world/zones/games/herd/rules.js';
import { TREE, ROUND, BRANCH, TOUCAN, MONKEY, SNAKE, SLOTH, GIRAFFE, SHELF, KINDS, wrap, along, makeTree, perchAt, beeAt, startRun, stepRun, airTime, botInput } from '../src/world/zones/games/tree/rules.js';

const L = TREE, height = await ground();
const play = (st, secs, drive, stop) => { const input = { x: 0, jump: false }, events = []; for (let t = 0; t < secs && !st.over; t += L.step) { input.x = 0; input.jump = false; drive?.(st, input, t); stepRun(st, L.step, input, events); if (stop?.(st, events)) break; } return events; };
const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
/** A tree made by hand: the shelves and the nest, and the perches given. */
const tree = (...more) => { const t = makeTree(1); t.perches.length = L.floors.length + 1; t.paths = [[], []]; t.bees = []; for (const p of more) { p.i = t.perches.length; t.perches.push({ a: 0, T: 1, ph: 0, path: -1, k: -1, ...p }); } return t; };
const on = (t, u = 0) => { const st = startRun(1, 0, u); st.tree = t; return st; };
const JUMP = (L.jump * L.jump) / (2 * L.gravity);

{
  // ---- where it stands
  const inside = (x, z) => { let c = false; for (let i = 0, j = BOUNDS.length - 1; i < BOUNDS.length; j = i++) if ((BOUNDS[j][1] > z) !== (BOUNDS[i][1] > z) && x < ((BOUNDS[i][0] - BOUNDS[j][0]) * (z - BOUNDS[j][1])) / (BOUNDS[i][1] - BOUNDS[j][1]) + BOUNDS[i][0]) c = !c; return c; };
  const g = L.gate, hs = [];
  for (let dx = -3; dx <= 3; dx += 1.5) for (let dz = -3; dz <= 3; dz += 1.5) hs.push(height(g.x + dx, g.z + dz));
  const apart = Math.min(Math.hypot(g.x - CROSS.gate.x, g.z - CROSS.gate.z), Math.hypot(g.x - HERD.gate.x, g.z - HERD.gate.z)), far = Math.min(Math.hypot(L.at.x - CROSS.at.x, L.at.z - CROSS.at.z), Math.hypot(L.at.x - HERD.at.x, L.at.z - HERD.at.z));
  check('the tree stands on an islet far from the island, from the causeway and from the canyon — and where the relay still says where a visitor is', Math.hypot(L.at.x, L.at.z) > 1500 && far > 2000 && Math.abs(L.at.x - HERD.at.x) > 300 && L.ground > 1 && carried(L.at.x - L.ring - 2, L.ground, L.at.z) && carried(L.at.x, L.ground + L.top, L.at.z + L.ring + 2), `${Math.round(Math.hypot(L.at.x, L.at.z))} m from the valley, ${Math.round(far)} m from the nearest of the other two`);
  check('its arch is the third of the row on the west meadow, on ground one can walk — nearly flat, a dozen metres from the next', inside(g.x, g.z) && Math.max(...hs) - Math.min(...hs) < 1.6 && apart > 9 && apart < 30, `at ${g.x}, ${g.z}: the ground between ${Math.min(...hs).toFixed(1)} and ${Math.max(...hs).toFixed(1)} m, ${apart.toFixed(1)} m from the next arch`);
}
{
  // ---- a tree
  const sig = (seed) => JSON.stringify(makeTree(seed));
  check('a tree is the same for everybody who leaves with one start, and not the next one\'s', sig(4) === sig(4) && sig(4) !== sig(5));
  const kinds = [0, 0, 0, 0, 0, 0, 0];
  let far = 0, high = 0, lastGap = 0, firstOk = true, apartOk = true, crowd = 0, n = 0, bees = 0, least = Infinity, most = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const t = makeTree(seed), P = t.perches;
    bees += t.bees.length; least = Math.min(least, P.length); most = Math.max(most, P.length);
    for (const p of P) kinds[p.kind]++;
    const starts = t.paths.map((way) => P[way[0]]);
    if (starts.some((p) => p.kind !== GIRAFFE || p.y - p.a > JUMP - 0.15 || p.y + p.a < 4)) firstOk = false;
    if (Math.abs(Math.abs(along(starts[0].u, starts[1].u)) - ROUND / 2) > 9) apartOk = false;
    for (const way of t.paths) way.forEach((i, k) => {
      const p = P[i], prev = k ? P[way[k - 1]] : null; n++;
      // (the first perch over a shelf is reached from the shelf, which goes all the way round: nothing to check along)
      if (prev && p.y > prev.y && !L.floors.some((f) => f > prev.y && f < p.y)) {
        // from the top of what moves up and down, from the middle of the rest: how high, and how far along
        const dy = p.y - (prev.kind === SLOTH || prev.kind === GIRAFFE ? prev.y + prev.a : prev.y), room = prev.kind === MONKEY ? (L.toss * L.toss) / (2 * L.gravity) : JUMP;
        high = Math.max(high, dy / room);
        const air = airTime(Math.max(0.05, Math.min(dy, room - 0.05)), prev.kind === MONKEY ? L.toss : L.jump), d = Math.max(0, Math.abs(along(p.u, prev.u)) - p.w - (prev.kind === MONKEY ? 0 : prev.w) - (p.kind === TOUCAN ? p.a : 0) - (prev.kind === TOUCAN ? prev.a : 0));
        far = Math.max(far, d / (L.run * air));
      }
      // the last of a stretch: a jump under the shelf over it
      const next = way[k + 1] !== undefined ? P[way[k + 1]] : null;
      if (!next || next.y < p.y) { const shelf = P.filter((q) => q.kind === SHELF && q.y > p.y).sort((a, b) => a.y - b.y)[0]; lastGap = Math.max(lastGap, shelf.y - (p.kind === SLOTH ? p.y + p.a : p.y)); }
      for (const q of P) if (q !== p && q.kind !== SHELF && q.i > p.i && Math.abs(along(q.u, p.u)) < 1.6 && Math.abs(q.y - p.y) < 0.9) crowd++;
    });
  }
  check('two ways go up it, half a round apart at the foot, each begun by a giraffe whose head comes down within a jump of the sand and goes up to the first branches', firstOk && apartOk);
  check('every perch is within a jump of the one before — as high as one jumps from it at the most, as far as one flies meanwhile —, and the last of a stretch within a jump of the shelf over it', high < 0.99 && far < 0.92 && lastGap < JUMP - 0.2 && n > 1200, `${n} perches on thirty trees: ${(high * 100).toFixed(0)} % of a jump up at the most, ${(far * 100).toFixed(0)} % of the way one flies; ${lastGap.toFixed(2)} m under a shelf at the most (a jump: ${JUMP.toFixed(2)} m)`);
  check('the helpers: branches, toucans, monkeys, snakes, sloths, a giraffe at the foot of each way — and bees here and there; no two perches in each other\'s way', [BRANCH, TOUCAN, MONKEY, SNAKE, SLOTH].every((k) => kinds[k] > 60) && kinds[GIRAFFE] === 60 && kinds[SHELF] === 120 && bees > 60 && crowd < n * 0.02 && least > 40, `${KINDS.map((k, i) => `${k} ${kinds[i]}`).join(', ')}; ${bees} bees; ${least} to ${most} perches a tree`);
}
{
  // ---- running and jumping
  const st = on(tree()); play(st, 1.5, (s, i) => { i.x = 1; });
  check('one runs round the trunk on the ring', Math.abs(st.vu - L.run) < 0.01 && st.u > 8 && st.y === 0 && st.on === 0, `${st.u.toFixed(1)} m in a second and a half`);
  let top = 0; const j = on(tree()); play(j, 1.2, (s, i, t) => { i.jump = true; }, (s) => { top = Math.max(top, s.y); return false; });
  let low = 0; const tap = on(tree()); play(tap, 1.2, (s, i, t) => { i.jump = t < 0.03; }, (s) => { low = Math.max(low, s.y); return false; });
  check('a jump held is as high as a jump goes; a jump tapped is a hop', Math.abs(top - JUMP) < 0.06 && low < top * 0.4 && low > 0.2, `${top.toFixed(2)} m held, ${low.toFixed(2)} m tapped`);
  const b = tree({ kind: BRANCH, u: 0, y: 1.8, w: 1.3 }), up = on(b), ev = play(up, 2, (s, i, t) => { i.jump = t < 0.5; });
  check('a perch is passed through from below and landed on from above', up.on === b.perches.length - 1 && up.y === 1.8 && ev.some((e) => e.type === 'land' && e.kind === BRANCH));
  const edge = on(b); play(edge, 2, (s, i, t) => { i.jump = t < 0.5; }); play(edge, 2, (s, i) => { i.x = 1; }, (s) => s.on === 0);
  check('walking off its end, one falls to what is under it', edge.on === 0 && edge.y === 0 && Math.abs(along(edge.u, 0)) > 1.3);
  const early = startRun(1, 5); play(early, 2, (s, i) => { i.x = 1; i.jump = true; });
  check('before the start one may walk about the foot of the tree, and nobody leaves the ground', early.y === 0 && early.u > 5 && early.time === 0);
}
{
  // ---- the helpers
  const tc = tree({ kind: TOUCAN, u: 0, y: 1.8, w: 1.0, a: 2, T: 4, ph: 0.5 - airTime(1.8) / 4 }), st = on(tc); play(st, 1.2, (s, i, t) => { i.jump = t < 0.5; }, (s) => s.on > 3); const u0 = st.u; play(st, 1, null);
  const p = {}; perchAt(tc.perches[4], st.clock, p);
  check('a toucan carries whoever stands on it across', st.on === 4 && Math.abs(along(st.u, p.u) - along(u0, perchAt(tc.perches[4], st.clock - 1, {}).u)) < 0.05 && Math.abs(along(st.u, u0)) > 0.8, `${along(st.u, u0).toFixed(2)} m in a second`);
  const sl = tree({ kind: SLOTH, u: 0, y: 1.6, w: 1.0, a: 1.2, T: 4, ph: 0.75 }), s2 = on(sl); let hi = 0, lo = 9; play(s2, 1.2, (s, i, t) => { i.jump = t < 0.5; }, (s) => s.on > 3); play(s2, 4, null, (s) => { hi = Math.max(hi, s.y); lo = Math.min(lo, s.y); return false; });
  check('a sloth takes one up and down its vine', s2.on === 4 && hi > 2.7 && lo < 0.5, `from ${lo.toFixed(2)} to ${hi.toFixed(2)} m`);
  const sn = tree({ kind: SNAKE, u: 0, y: 1.8, w: 1.4, T: 3.6, ph: 0 }), s3 = on(sn), e3 = [...play(s3, 1.2, (s, i, t) => { i.jump = t < 0.5; }, (s) => s.on > 3), ...play(s3, 4, null, (s) => s.on === 0)];
  check('a snake is a step only while it is stretched out: when it coils back one falls', e3.some((e) => e.type === 'land' && e.kind === SNAKE) && e3.some((e) => e.type === 'gone') && s3.on === 0 && Math.abs(s3.clock - 3.6 * 0.64) < 0.9, `gone at ${(3.6 * 0.64).toFixed(2)} s; down at ${s3.clock.toFixed(2)} s`);
  const mk = tree({ kind: MONKEY, u: 0, y: 1.8, w: 0.9 }), s4 = on(mk); let apex = 0; const e4 = play(s4, 3, (s, i, t) => { i.jump = t < 0.5; }, (s) => { apex = Math.max(apex, s.y); return false; });
  check('a monkey catches one and throws one up, twice as high as one jumps', e4.some((e) => e.type === 'toss') && Math.abs(apex - 1.8 - (L.toss * L.toss) / (2 * L.gravity)) < 0.1, `${(apex - 1.8).toFixed(2)} m over its hands`);
  const bz = tree(); bz.bees.push({ u: 4, y: 0.9, a: 0, T: 3, ph: 0 }); const s5 = on(bz), e5 = play(s5, 2, (s, i) => { i.x = 1; }, (s) => s.stun > 0);
  check('a bee stings: one is helpless for a moment — stopped where one stands, pushed back in the air', e5.some((e) => e.type === 'stung') && s5.stun > 0.4 && s5.vu === 0);
  const fall = on(tree({ kind: BRANCH, u: 0, y: L.floors[1] + 9, w: 1.2 })); fall.on = 4; fall.y = L.floors[1] + 9; fall.high = fall.y; const e6 = play(fall, 4, (s, i) => { i.x = 1; }, (s) => s.on >= 0 && s.on < 4);
  check('a fall stops on the shelf below — not on the ground', fall.on === 1 && fall.y === L.floors[1] && e6.some((e) => e.type === 'fell') && fall.falls === 1);
  const nest = on(tree({ kind: BRANCH, u: 0, y: L.top - 1.6, w: 1.2 })); nest.on = 4; nest.y = L.top - 1.6; const e7 = play(nest, 2, (s, i, t) => { i.jump = t < 0.5; });
  check('the nest at the top ends the climb: its time is the score', nest.over && nest.won && e7.some((e) => e.type === 'top') && nest.time > 500 && nest.time < 1500);
}
{
  // ---- a climber that knows the tree
  const runs = [];
  for (let seed = 1; seed <= 30; seed++) {
    const st = startRun(seed, 0, (seed * 7.3) % ROUND), input = { x: 0, jump: false };
    for (let t = 0; t < L.limit + 1 && !st.over; t += L.step) { botInput(st, input); stepRun(st, L.step, input); }
    runs.push(st);
  }
  const times = runs.filter((s) => s.won).map((s) => s.time / 1000).sort((a, b) => a - b), lost = runs.filter((s) => !s.won);
  check('a climber that knows the tree reaches the nest of every one of thirty trees', lost.length === 0 && times[times.length - 1] < 400, `${times.length} of 30; ${times.length ? `${times[0].toFixed(1)} s at best, ${mean(times).toFixed(1)} s on average, ${times[times.length - 1].toFixed(1)} s at worst` : ''}; ${mean(runs.map((s) => s.falls)).toFixed(1)} falls a climb${lost.length ? `; stuck at ${lost.map((s) => `${s.y.toFixed(1)} m (seed ${s.seed})`).join(', ')}` : ''}`);
  const again = (seed) => { const st = startRun(seed, 0, 3), input = { x: 0, jump: false }; for (let t = 0; t < L.limit + 1 && !st.over; t += L.step) { botInput(st, input); stepRun(st, L.step, input); } return `${st.won}|${Math.round(st.time)}|${st.falls}`; };
  check('the same climb on every device: climbed twice, it takes the same time', [5, 6, 7].every((seed) => again(seed) === again(seed)));
  // ---- its board
  const B = SERVER.tree, least = (L.top / (L.toss * 0.5)) * 1000;
  check('its board counts the time to the nest, the less the better; no climb is quicker than a tree of monkeys would allow', !!B && B.order === 'asc' && B.release === 'tree' && B.min >= least && (!times.length || B.min < times[0] * 1000) && B.max === L.limit * 1000 && NAMES.tree === L.name,
    B ? `no time under ${(B.min / 1000).toFixed(0)} s (thrown all the way up: ${(least / 1000).toFixed(1)} s)` : 'no board');
}
done();
