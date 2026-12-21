// Checks of Look Both Ways, without a browser: the causeway stands far from the island and its arch on the west
// meadow; a course is the same for everybody who leaves with one start, and not the next one's; lanes come in bands
// of one kind, never the same kind twice running, each followed by a strip to breathe on that is never a wall; every
// lane can be crossed — a gap between the wrecks, a quiet time between the trains, pontoons close enough; a hop is a
// row or a column and takes its time; before the start nobody passes the line; a wreck, a train, the water and the
// edge end a run, scrap only stops one; a pontoon and a belt carry one along; a spare battery sets one back on the
// last strip, once, and the sweeper takes none; whoever stands still is swept; a player that looks both ways goes
// far, the same on every device; the line of its board of scores.
// usage: node tools/cross-test.mjs
import { check, done, ground, carried } from './lib/check.mjs';
import { BOARDS as SERVER } from '../server/scores.js';
import { BOARDS as NAMES } from '../server/catalog.js';
import { BOUNDS } from '../src/world/layout/layout.js';
import { AGES } from '../src/world/zones/games/ages/rules.js';
import { CROSS, REST, ROAD, RAIL, GAP, BELT, KINDS, AHEAD, BACK, LEFT, RIGHT, makeCourse, rowAt, thingsAt, carAt, raftAt, trainAt, trainHits, hardAt, startRun, stepRun, placeOf, botInput } from '../src/world/zones/games/cross/rules.js';

const C = CROSS, height = await ground();
const rest = (blocks = []) => ({ kind: REST, blocks, atom: null });
/** A course made by hand: the rows given after the pad of the start (what follows them is made as ever). */
const course = (...rows) => { const c = makeCourse(1); c.rows.push(...rows); return c; };
/** A run on a course made by hand, the start already left. */
const on = (c, r = C.pad - 1, x = 0) => { const st = startRun(1, 0); st.course = c; st.r = r; st.x = x; st.last = r; st.best = r; st.sweep = r - 12; return st; };
const play = (st, secs, drive, stop) => { const input = { dir: 0 }, events = []; for (let t = 0; t < secs && !st.over; t += C.step) { input.dir = 0; drive?.(st, input, t); stepRun(st, C.step, input, events); if (stop?.(st, events)) break; } return events; };
const hold = (dir) => (st, input) => { input.dir = dir; };
const once = (dir) => { let asked = false; return (st, input) => { input.dir = asked ? 0 : dir; asked = true; }; };
const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
const SEEDS = [3, 17, 101, 2026, 90210];
/** Is the lane ahead clear of wrecks from the middle of a hop until a little after it? (what whoever looks both ways sees) */
const clearAhead = (s) => { const row = rowAt(s.course, s.r + 1); for (let t = C.hop * 0.4; t <= 0.5; t += 0.02) if (carAt(row, s.x, s.clock + t)) return false; return true; };

{
  // ---- where it stands
  const inside = (x, z) => { let c = false; for (let i = 0, j = BOUNDS.length - 1; i < BOUNDS.length; j = i++) if ((BOUNDS[j][1] > z) !== (BOUNDS[i][1] > z) && x < ((BOUNDS[i][0] - BOUNDS[j][0]) * (z - BOUNDS[j][1])) / (BOUNDS[i][1] - BOUNDS[j][1]) + BOUNDS[i][0]) c = !c; return c; };
  const g = C.gate, hs = [];
  for (let dx = -3; dx <= 3; dx += 1.5) for (let dz = -3; dz <= 3; dz += 1.5) hs.push(height(g.x + dx, g.z + dz));
  const fromAges = Math.hypot(g.x - AGES.at.x, g.z - AGES.at.z);
  check('the causeway is far from the island, out over the sea: nothing of the fair is there', Math.hypot(C.at.x, C.at.z) > 1500 && Math.abs(C.at.x) > 1000 && C.deck > 0.5 && C.deck < 3, `${Math.round(Math.hypot(C.at.x, C.at.z))} m from the middle of the valley, ${Math.abs(C.at.x) - 512} m off its shore`);
  check('…and where the relay still says where a visitor is: those who share a run are seen on it — at the start as fifteen hundred lanes on', carried(C.at.x, C.deck, C.at.z) && carried(C.at.x - C.cols * C.cell, C.deck, C.at.z - 1500 * C.cell) && !carried(-6000, C.deck, 0), `lanes to z = ${C.at.z - 1500 * C.cell}`);
  check('its arch stands on the west meadow, on ground one can walk — nearly flat, clear of the stage of the two armies', inside(g.x, g.z) && Math.max(...hs) - Math.min(...hs) < 1.6 && Math.min(...hs) > 20 && fromAges > AGES.half.a + 4,
    `at ${g.x}, ${g.z}: the ground between ${Math.min(...hs).toFixed(1)} and ${Math.max(...hs).toFixed(1)} m, ${fromAges.toFixed(1)} m from the middle of that stage`);
}
{
  // ---- a course
  const show = (seed, n = 400) => { const c = makeCourse(seed); return JSON.stringify(Array.from({ length: n }, (_, r) => rowAt(c, r))); };
  check('a course is the same for everybody who leaves with one start, and not the next one\'s', show(7) === show(7) && show(7) !== show(8));
  let bands = 0, same = 0, longest = 0, noStrip = 0, walls = 0, shut = 0, padOk = true, early = 0;
  const count = [0, 0, 0, 0, 0];
  for (const seed of SEEDS) {
    const c = makeCourse(seed);
    for (let r = 0; r < C.pad; r++) if (rowAt(c, r).kind !== REST || rowAt(c, r).blocks.length) padOk = false;
    let last = -1, run = 0;
    for (let r = C.pad; r < 1200; r++) {
      const row = rowAt(c, r), prev = rowAt(c, r - 1);
      count[row.kind]++;
      if (row.kind !== REST) {
        if (prev.kind === REST) { bands++; if (row.kind === last && r > 10) same++; last = row.kind; run = 0; } // (the very first lanes are all roads)
        else if (prev.kind !== row.kind) noStrip++;
        longest = Math.max(longest, ++run);
        if ((row.kind === GAP && r <= 8) || (row.kind === RAIL && r <= 16) || (row.kind === BELT && r <= 26)) early++;
      } else {
        const b = row.blocks;
        if (b.length > 7 || b.some((q) => b.includes(q + 1) && b.includes(q + 2))) walls++;
        // (a strip two rows deep: whoever stands on its first row can step onto its second)
        if (prev.kind === REST && r > C.pad) for (let q = -C.cols; q <= C.cols; q++) if (!prev.blocks.includes(q) && b.includes(q)) shut++;
      }
    }
  }
  check('the start is four bare rows; then lanes come in bands of one kind — one to four of them — and never the same kind twice running', padOk && bands > 400 && same === 0 && longest <= 4, `${bands} bands on ${SEEDS.length} courses of 1200 rows, the longest of ${longest} lanes`);
  check('every band is followed by a strip to breathe on, and no strip is a wall: never three heaps of scrap side by side, and the second row of a deep strip shuts nothing the first leaves open', noStrip === 0 && walls === 0 && shut === 0, `${count[REST]} rows of strip`);
  check('the first lanes are roads; the gaps, the rails and the belts come in as one goes — all five kinds are there', early === 0 && count.every((n) => n > 100), KINDS.map((k, i) => `${k} ${count[i]}`).join(', '));
}
{
  // ---- every lane can be crossed
  let tight = Infinity, fastest = 0, quiet = Infinity, shortWarn = Infinity, widest = 0, longWait = 0, thin = 1;
  for (const seed of SEEDS) {
    const c = makeCourse(seed);
    for (let r = C.pad; r < 1500; r++) {
      const row = rowAt(c, r);
      if (row.kind === ROAD) {
        fastest = Math.max(fastest, row.speed);
        row.cars.forEach((car, i) => { const next = row.cars[(i + 1) % row.cars.length], gap = (i + 1 < row.cars.length ? next.at : row.period) - car.at - car.len; tight = Math.min(tight, (gap - 2 * C.body) / row.speed); });
      } else if (row.kind === RAIL) {
        const pass = (2 * C.reach + row.len) / row.speed;
        quiet = Math.min(quiet, row.every - pass); shortWarn = Math.min(shortWarn, row.warn);
      } else if (row.kind === GAP) {
        let deck = 0;
        row.rafts.forEach((raft, i) => { const next = row.rafts[(i + 1) % row.rafts.length], gap = (i + 1 < row.rafts.length ? next.at : row.period) - raft.at - raft.len; widest = Math.max(widest, gap); longWait = Math.max(longWait, gap / row.speed); deck += raft.len; });
        thin = Math.min(thin, deck / row.period);
      }
    }
  }
  check('between two wrecks there is always the time to cross: half a second at the very least, at the fastest', tight > 0.45 && fastest < 5.2, `the tightest gap lasts ${tight.toFixed(2)} s; the fastest lane runs at ${fastest.toFixed(1)} columns a second`);
  check('a rail is quiet for most of the time, and its lights flash a second before the train is there', quiet > 1 && shortWarn >= 1, `at least ${quiet.toFixed(1)} s without a train on a lane; the lights ${shortWarn} s ahead`);
  check('on a gap the pontoons are close: never more than a few columns of water between two, never long to wait for the next', widest < 3.6 && longWait < 4.5 && thin > 0.35, `${widest.toFixed(1)} columns of water at most, ${longWait.toFixed(1)} s to wait at most, ${(thin * 100).toFixed(0)} % of a lane is deck at the least`);
}
{
  // ---- hops
  const c = course(rest(), rest(), rest([1]), rest());
  const st = on(c), ev = play(st, 1, once(AHEAD), (s) => !s.hop && s.r === C.pad);
  const took = st.time / 1000;
  check('a hop is one row, and takes its time', st.r === C.pad && st.x === 0 && Math.abs(took - C.hop) < 0.02 && ev.some((e) => e.type === 'hop') && ev.some((e) => e.type === 'land'), `${took.toFixed(3)} s`);
  const side = on(c); play(side, 0.3, once(RIGHT)); const left = on(c); play(left, 0.3, once(LEFT)); const back = on(c); play(back, 0.3, once(BACK));
  check('left is west, right is east, back is back: one column, or one row', side.x === 1 && side.r === C.pad - 1 && left.x === -1 && back.r === C.pad - 2 && back.x === 0);
  const held = on(c, C.pad - 1, 0); play(held, 1.0, hold(RIGHT));
  check('a key held hops again and again, a hop every fifth of a second — and stops at the edge', held.x >= 4 && held.x <= 6, `${held.x} columns in a second`);
  const edge = on(c, C.pad - 1, C.cols), bump = play(edge, 0.3, once(RIGHT));
  check('nobody hops beyond the edge of the causeway on firm ground', edge.x === C.cols && bump.some((e) => e.type === 'bump') && !bump.some((e) => e.type === 'hop'));
  const scrap = on(c, C.pad + 1, 1), sb = play(scrap, 0.3, once(AHEAD));
  check('scrap only stops one: the hop is not made', scrap.r === C.pad + 1 && !scrap.over && sb.some((e) => e.type === 'bump'));
  const early = startRun(1, 5); early.course = c; play(early, 3, hold(AHEAD));
  check('before the start has left one may hop about the first rows, and nobody passes the line', early.r === C.pad - 1 && early.clock < 0 && early.best === C.pad - 1 && early.time === 0, `stopped on row ${early.r}`);
}
{
  // ---- what ends a run
  const road = { kind: ROAD, dir: 1, speed: 3, period: 8, cars: [{ at: 0, len: 2, tone: 0 }], atom: null };
  const hit = on(course(road, rest())), ev = play(hit, 6, once(AHEAD));
  check('a wreck that comes over where one stands ends the run', hit.over && hit.why === 'hit' && ev.some((e) => e.type === 'out' && e.why === 'hit'), `after ${(hit.time / 1000).toFixed(2)} s on the lane`);
  // (the same lane, crossed when it is clear: forward as soon as a wreck has passed)
  const through = on(course(road, rest()));
  play(through, 8, (s, i) => { i.dir = s.r === C.pad - 1 ? (clearAhead(s) ? AHEAD : 0) : AHEAD; }, (s) => s.r >= C.pad + 1 && !s.hop);
  check('…and whoever looks both ways crosses it', !through.over && through.r === C.pad + 1 && through.best === C.pad + 1);
  const rail = { kind: RAIL, dir: -1, every: 5, phase: 0, speed: 16, len: 8, warn: 1.1, atom: null };
  let warned = 0, first = -1;
  for (let t = 0; t < 5; t += 0.01) { const s = trainAt(rail, t); if (s.warn && !s.on) warned += 0.01; if (first < 0 && trainHits(rail, 0, t)) first = t; }
  const tr = on(course(rail, rest())), te = play(tr, 6, once(AHEAD));
  check('a train ends the run; its lights flash before it comes into sight, a second ahead', tr.over && tr.why === 'train' && te.some((e) => e.type === 'out') && Math.abs(warned - rail.warn) < 0.03 && first > rail.warn, `the lights ${warned.toFixed(2)} s ahead; on the middle column ${(first - rail.warn).toFixed(2)} s after it comes into sight`);
  const gap = { kind: GAP, dir: 1, speed: 1.5, period: 7, rafts: [{ at: 0, len: 3 }], atom: null };
  // (at the start the pontoon spans 0 to 3: column 1 is on it, column -2 is water)
  const wet = on(course(gap, rest()), C.pad - 1, -2), we = play(wet, 1, once(AHEAD));
  check('where the deck is gone, landing in the water ends the run', wet.over && wet.why === 'splash' && we.some((e) => e.type === 'out' && e.why === 'splash'));
  const dry = on(course(gap, rest()), C.pad - 1, 1); play(dry, 0.14, once(AHEAD)); const x0 = dry.x, t0 = dry.clock; play(dry, 1, null);
  check('a pontoon carries whoever stands on it, at the pace of its lane', !dry.over && dry.r === C.pad && Math.abs((dry.x - x0) / (dry.clock - t0) - gap.speed) < 0.05, `${((dry.x - x0) / (dry.clock - t0)).toFixed(2)} columns a second`);
  play(dry, 8, null);
  check('…off the edge of the causeway if one stays on it: that ends the run too', dry.over && dry.why === 'carried');
  const belt = { kind: BELT, dir: -1, speed: 2, atom: null };
  const bl = on(course(belt, rest())); play(bl, 0.14, once(AHEAD)); const bx = bl.x; play(bl, 1, null);
  check('a belt is firm ground that moves: it carries one the way it runs', !bl.over && bl.r === C.pad && bl.x < bx - 1.8 && bl.x > bx - 2.2, `${(bl.x - bx).toFixed(2)} columns in a second`);
}
{
  // ---- the spare battery, the sweeper
  const road = { kind: ROAD, dir: 1, speed: 3, period: 8, cars: [{ at: 0, len: 2, tone: 0 }], atom: 0 };
  const st = on(course(road, rest())), ev = play(st, 4, (s, i) => { i.dir = s.r === C.pad - 1 && clearAhead(s) ? AHEAD : 0; }, (s) => s.r === C.pad && !s.hop);
  const got = st.spare, more = play(st, 6, null, (s) => s.safe > 0);
  check('a battery lying on a lane is picked up by landing on it — one in hand at most', got === 1 && ev.some((e) => e.type === 'atom'));
  check('with a spare battery, what would have ended the run sets one back on the last strip one stood on — and nothing touches one for a moment', !st.over && st.spare === 0 && st.r === C.pad - 1 && st.safe > 1.5 && more.some((e) => e.type === 'saved' && e.why === 'hit'), `back on row ${st.r}, safe for ${st.safe.toFixed(1)} s`);
  play(st, 0.4, once(AHEAD)); play(st, 6, null);
  check('…once: the next wreck ends it', st.over && st.why === 'hit');
  const idle = startRun(5, 0); idle.spare = 1; play(idle, 40, null);
  const due = (0 - C.sweep.from - 0.4) / C.sweep.slow;
  check('whoever stands still is swept: the sweeper comes up from behind, and takes no battery', idle.over && idle.why === 'swept' && Math.abs(idle.time / 1000 - due) < 0.3, `after ${(idle.time / 1000).toFixed(1)} s on the first row`);
  const far = on(course(rest(), rest(), rest(), rest(), rest(), rest(), rest(), rest(), rest(), rest(), rest(), rest(), rest(), rest(), rest(), rest(), rest(), rest(), rest(), rest()));
  far.sweep = -9; play(far, 3.9, hold(AHEAD));
  check('the sweeper never falls far behind one\'s best: it goes faster as the lanes get harder', far.best >= C.pad + 15 && far.best - far.sweep <= C.sweep.lag + 1e-6 && hardAt(0) === 0 && hardAt(C.hard) === 1 && C.sweep.fast > C.sweep.slow, `${(far.best - far.sweep).toFixed(1)} rows behind after a dash of ${far.best} rows`);
}
{
  // ---- a player that looks both ways
  const runs = [], whys = {};
  for (let seed = 1; seed <= 40; seed++) {
    const st = startRun(seed, 0), input = { dir: 0 };
    for (let t = 0; t < 600 && !st.over; t += C.step) { botInput(st, input); stepRun(st, C.step, input); }
    runs.push(st); whys[st.why || 'still going'] = (whys[st.why || 'still going'] || 0) + 1;
  }
  const rows = runs.map((s) => s.best).sort((a, b) => a - b), pace = mean(runs.map((s) => s.best / (s.time / 1000)));
  check('a player that looks both ways goes far: over forty courses, sixty lanes on average and more', mean(rows) > 60 && rows[rows.length - 1] > 120, `${Math.round(mean(rows))} lanes on average (from ${rows[0]} to ${rows[rows.length - 1]}), ${pace.toFixed(2)} lanes a second; ended by: ${Object.entries(whys).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  const again = (seed) => { const st = startRun(seed, 0), input = { dir: 0 }; for (let t = 0; t < 600 && !st.over; t += C.step) { botInput(st, input); stepRun(st, C.step, input); } return `${st.best}|${st.why}|${Math.round(st.time)}`; };
  check('the same run on every device: played twice, the same lanes are crossed and the same thing ends it', [5, 6, 7].every((seed) => again(seed) === again(seed)));
  // ---- its board
  const B = SERVER.cross, best = runs.reduce((a, s) => (s.best > a.best ? s : a));
  check('its board counts lanes, the more the better; no lane is crossed in less than a hop', !!B && B.order === 'desc' && B.release === 'cross' && B.min === 1 && B.each <= C.hop * 1000 && runs.every((s) => s.best * B.each <= s.time + 1) && best.best < B.max && NAMES.cross === C.name,
    B ? `${best.best} lanes in ${(best.time / 1000).toFixed(0)} s at best: ${(best.time / best.best).toFixed(0)} ms a lane, ${B.each} at the least` : 'no board');
}
done();
