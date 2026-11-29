// Still Humming: the search of §16.1.3 of its spec — places × input programs played through the game's own rules
// (rules.js: the very `step`, `usable`, `doorsLit`), in rounds where what one has only grows: start at A1 with
// nothing, search every place reachable, take every ability reached, do every interaction reached (a hatch, a
// wheel, a photocell, a dig, a vine, the switch), and again until nothing changes. What it proves — that the cave
// can be finished (check A), that each of the eight is needed (check B), that no order of play traps anyone (check
// C) — tools/under-test.mjs holds; the bot of §16.1.4 follows its edges (bot.js). Pure: Node runs it, the game does
// not load it.
//
//   places   S c,r  standing on tile (c, r), centred on it (x = 8c + 4, feet at 8r): the tile solid, a plank or the
//                   lift's platform, the body's tiles free, nothing hurting
//            L c,r  on a ladder or a vine, its middle in tile (c, r) (feet at 8r + 8)
//            H c,r  hanging under the iron of tile (c, r) (feet at 8r + 20)
//            W c,r  swimming, its middle in water tile (c, r) (feet at 8r + 8)
//            and on the lift's platform at each row of its track (the crank): S c,r with the platform at row r
//   moves    walking to the next tile along a floor; a ladder up and down; along iron; to a neighbouring water tile;
//            riding the lift; and programs played until the robot stands, hangs, climbs or swims again (an edge) or
//            is hurt (no edge)
//
// The lift: where nobody stands on it, it is where it serves (as the judge's search had it) — at its top stop, but in
// the Service Shaft at its bottom stop once one has the crank (its wheels call it either way). The steam jets and the
// crusher go by the clock: the search crosses them in their windows (a window of 1.2 s at least, checked apart), and
// the bot waits for them.
import { UNDER, ROOMS, ROOM, WX, WY, RW, RH, LIFT, GEAR, THINGS, OBJECTS, START, JETS, CRUSHER, bodyAt, envOf, step, usable, doorsLit, has, setObject, freshProgress, roomOfTile, ironAt, touching, ended, newRun, advance, use, forkRun, backDown } from './rules.js';

const U = UNDER, TS = U.tile, BW = U.body.w, BH = U.body.h;
export const KIND = { S: 0, L: 1, H: 2, W: 3 };
const NAMES = 'SLHW', LROW0 = LIFT.rows[0], LROW1 = LIFT.rows[1];

// ---------------------------------------------------------------------------------------------------- places
/** A place as one number: its kind, its tile, and (on the lift, riding) the platform's row — 0 where the lift serves. */
export const keyOf = (kind, x, y, lift = 0) => ((lift * 4 + kind) * WY + y) * WX + x;
export const placeOf = (key) => { const x = key % WX, a = (key - x) / WX, y = a % WY, b = (a - y) / WY, kind = b % 4; return { key, kind, x, y, lift: (b - kind) / 4 }; };
/** A place, written: "S A2 12,13" (on the lift: "… · lift row"). */
export const nameOf = (key) => { const p = placeOf(key), r = roomOfTile(p.x, p.y); return `${NAMES[p.kind]} ${r >= 0 ? ROOMS[r].id : '?'} ${p.x % RW},${p.y % RH}${p.lift ? ` · lift ${p.lift - 1 + LROW0}` : ''}`; };
/** The start: A1, standing at column 15 on row 15. */
export const START_KEY = keyOf(KIND.S, ROOM[START.room].cell.c * RW + START.c, ROOM[START.room].cell.r * RH + START.r);
const C5 = ROOM.C5.n;
/** The row of the lift's platform for a place: its own (riding), or where the lift serves. */
export const liftRowOf = (pl, crank) => (pl.lift ? pl.lift - 1 + LROW0 : crank && roomOfTile(pl.x, pl.y) === C5 ? LROW1 : LROW0);
const onPlatformCols = (x) => x >= LIFT.cols[0] && x <= LIFT.cols[1];

/** The body of a place, as the rules hold it. */
export function bodyOf(pl, row) {
  const x = pl.x * TS + TS / 2;
  if (pl.kind === KIND.S) { const b = bodyAt(x, pl.y * TS, 'free'); b.lift = onPlatformCols(pl.x) && row === pl.y; return b; }
  if (pl.kind === KIND.L) return bodyAt(x, pl.y * TS + TS, 'ladder');
  if (pl.kind === KIND.H) return bodyAt(x, (pl.y + 1) * TS + BH, 'hang');
  const b = bodyAt(x, pl.y * TS + TS, 'swim'); b.ground = false; return b;
}
const fitsAt = (env, x, y) => { for (let ty = Math.floor((y - BH) / TS); ty <= Math.floor((y - 1e-6) / TS); ty++) for (let tx = Math.floor((x - BW / 2) / TS); tx <= Math.floor((x + BW / 2 - 1e-6) / TS); tx++) if (env.solid(tx, ty)) return false; return true; };
/** Is the place one the robot can be at, the platform at `row`: its body free (of tiles and of the platform), on what holds it, nothing hurting? */
export function valid(pl, env, row) {
  const b = bodyOf(pl, row);
  if (!fitsAt(env, b.x, b.y)) return false;
  const py = row * TS;
  if (b.x + BW / 2 > LIFT.x0 && b.x - BW / 2 < LIFT.x1 && b.y > py + 1e-6 && b.y - BH < py + TS) return false; // (the platform in the body)
  if (pl.kind === KIND.S) { if (!(env.solid(pl.x, pl.y) || env.oneWay(pl.x, pl.y) || (onPlatformCols(pl.x) && row === pl.y))) return false; }
  else if (pl.kind === KIND.L) { if (!env.ladder(pl.x, pl.y)) return false; }
  else if (pl.kind === KIND.H) { if (!ironAt(pl.x, pl.y) || !(env.gear & GEAR.magnets)) return false; }
  else if (!env.water(pl.x, pl.y) || !(env.gear & GEAR.casing)) return false;
  return env.hurts(b.x - BW / 2, b.y - BH, b.x + BW / 2, b.y) === 0;
}
/** Where a body that has just settled is: { kind, x, y, plat (standing on the lift's platform) }, or null. */
function settled(b, env) {
  const tx = Math.floor(b.x / TS);
  if (b.mode === 'ladder') return { kind: KIND.L, x: tx, y: Math.floor((b.y - BH / 2) / TS), plat: false };
  if (b.mode === 'hang') return { kind: KIND.H, x: tx, y: Math.floor((b.y - BH - 1) / TS), plat: false };
  if (b.mode === 'swim') return { kind: KIND.W, x: tx, y: Math.floor((b.y - BH / 2) / TS), plat: false };
  const r = Math.round(b.y / TS), c0 = Math.floor((b.x - BW / 2) / TS), c1 = Math.floor((b.x + BW / 2 - 1e-6) / TS);
  if (b.lift) return { kind: KIND.S, x: Math.max(LIFT.cols[0], Math.min(LIFT.cols[1], tx)), y: r, plat: true };
  for (const c of [tx, c0, c1]) if (env.solid(c, r) || env.oneWay(c, r)) return { kind: KIND.S, x: c, y: r, plat: false };
  return null;
}
/** The key of where a body settled, for one with (or without) the crank: on the platform, its row is told unless the lift serves there. */
function keyAt(q, crank) {
  if (!q) return -1;
  if (!q.plat) return keyOf(q.kind, q.x, q.y, 0);
  const pl = { kind: KIND.S, x: q.x, y: q.y, lift: 0 };
  return keyOf(KIND.S, q.x, q.y, liftRowOf(pl, crank) === q.y ? 0 : q.y - LROW0 + 1);
}

// -------------------------------------------------------------------------------------------------- programs
// An input a step as one byte: dir + 1 (bits 0–1), jump (4), up (8), down (16). A program: { len, min, at } — its
// inputs for `len` steps (none after), and the least steps it is played before it may end.
const IN = (q) => ((q.dir || 0) + 1) | (q.jump ? 4 : 0) | (q.up ? 8 : 0) | (q.down ? 16 : 0);
function program(len, min, f, what) { const at = new Uint8Array(len); for (let i = 0; i < len; i++) at[i] = IN(f(i)); return { len, min, at, what }; }
const dedupe = (list) => { const seen = new Set(); return list.filter((p) => { const k = `${p.len}|${p.min}|${p.at.join(',')}`; if (seen.has(k)) return false; seen.add(k); return true; }); };
/**
 * The programs of §16.1.3, by the kind of place they start from. From S: walk off an edge (10–80 steps), and jumps —
 * direction −1 / 0 / +1 × a run-up of 0 or 12 steps × jump held 6, 20, 45 steps or always × steering (keep; let go
 * after 8, 20, 40 or 70 steps; reverse after 20 or 40; for direction 0: stay, then press ±1 after 20, 45, 90, 150 or
 * 240 steps — vents and long glides). From L: step off ±1, jumps off (the same holds; for direction 0 a late ±1 at 60
 * or 150). From H: let go, ± a direction, the umbrella held or not. From W: swim up (10–60 steps) then jump out, and
 * swim sideways. And, wider than the spec's list, from S: walk 6–60 steps then jump within the coyote time (held as
 * above, or held with a turn at 40–120), and a jump turned late (60–160 steps): 388 programs from S in all.
 */
export const PROGRAMS = (() => {
  const S = [], L = [], H = [], W = [], INF = 1e9;
  for (const d of [-1, 1]) for (const n of [10, 20, 40, 80]) S.push(program(n, n, () => ({ dir: d }), `walk ${d} ${n}`));
  const steers = (d) => (d
    ? [[(i) => d, 'keep'], ...[8, 20, 40, 70].map((k) => [(i) => (i < k ? d : 0), `let go ${k}`]), ...[20, 40].map((k) => [(i) => (i < k ? d : -d), `reverse ${k}`])]
    : [[() => 0, 'stay'], ...[20, 45, 90, 150, 240].flatMap((k) => [[(i) => (i < k ? 0 : 1), `+1 at ${k}`], [(i) => (i < k ? 0 : -1), `-1 at ${k}`]])]);
  for (const d of [-1, 0, 1]) for (const run of d ? [0, 12] : [0]) for (const hold of [6, 20, 45, INF]) for (const [st, sw] of steers(d)) {
    S.push(program(run + 600, run + 4, (i) => (i < run ? { dir: d } : { dir: st(i - run), jump: i - run < hold }), `jump ${d} run ${run} hold ${hold === INF ? 'always' : hold} ${sw}`));
  }
  for (const d of [-1, 1]) for (const n of [8, 24, 60]) L.push(program(n, n, () => ({ dir: d }), `step off ${d} ${n}`));
  for (const d of [-1, 0, 1]) for (const hold of [6, 20, 45, INF]) for (const [st, sw] of d ? [[(i) => d, 'keep'], [(i) => (i < 20 ? d : 0), 'let go 20']] : [[() => 0, 'stay'], [(i) => (i < 60 ? 0 : 1), '+1 at 60'], [(i) => (i < 60 ? 0 : -1), '-1 at 60'], [(i) => (i < 150 ? 0 : 1), '+1 at 150'], [(i) => (i < 150 ? 0 : -1), '-1 at 150']]) {
    L.push(program(600, 4, (i) => ({ dir: st(i), jump: i < hold }), `jump off ${d} hold ${hold === INF ? 'always' : hold} ${sw}`));
  }
  for (const d of [-1, 0, 1]) for (const um of [false, true]) for (const [st, sw] of [[(i) => d, 'keep'], [(i) => (i < 20 ? d : 0), 'let go 20'], [(i) => (i < 60 ? d : 0), 'let go 60'], [(i) => (i < 10 ? 0 : d), 'late']]) {
    H.push(program(600, 4, (i) => (i === 0 ? { down: true } : { dir: st(i), jump: um && i > 2 }), `let go ${d}${um ? ' umbrella' : ''} ${sw}`));
  }
  for (const d of [-1, 0, 1]) for (const n of [10, 30, 60]) for (const hold of [6, 20, INF]) W.push(program(n + 600, n + 4, (i) => (i < n ? { dir: d, up: true } : { dir: d, jump: i - n < hold }), `swim up ${d} ${n} jump ${hold === INF ? 'always' : hold}`));
  for (const d of [-1, 1]) for (const n of [20, 40, 90]) { W.push(program(n, n, () => ({ dir: d }), `swim ${d} ${n}`)); W.push(program(n, n, () => ({ dir: d, up: true }), `swim ${d} up ${n}`)); }
  // (wider than the spec's list, which a check of step 3 found blind to two ways a player plays — and three things
  // were taken without their key by them: a jump within the coyote time after walking off an edge (6–60 steps of
  // walking), and a turn late in a jump or a glide (60–160 steps))
  for (const d of [-1, 1]) for (const n of [6, 10, 14, 18, 22, 26, 30, 34, 38, 44, 50, 60]) for (const hold of [6, 20, 45, INF]) S.push(program(n + 600, n + 4, (i) => (i < n ? { dir: d } : { dir: d, jump: i - n < hold }), `coyote ${d} walk ${n} hold ${hold === INF ? 'always' : hold}`));
  for (const d of [-1, 1]) for (const run of [0, 12]) for (const hold of [6, 20, 45, INF]) for (const k of [60, 90, 120, 160]) S.push(program(run + 600, run + 4, (i) => (i < run ? { dir: d } : { dir: i - run < k ? d : -d, jump: i - run < hold }), `jump ${d} run ${run} hold ${hold === INF ? 'always' : hold} reverse ${k}`));
  for (const d of [-1, 1]) for (const n of [10, 14, 18, 22, 26, 30, 34, 40]) for (const k of [40, 60, 90, 120]) S.push(program(n + 600, n + 4, (i) => (i < n ? { dir: d } : { dir: i - n < k ? d : -d, jump: true }), `coyote ${d} walk ${n} held, reverse ${k}`));
  return [dedupe(S), dedupe(L), dedupe(H), dedupe(W)];
})();
export const decode = (v, inp) => { inp.dir = (v & 3) - 1; inp.jump = (v & 4) !== 0; inp.up = (v & 8) !== 0; inp.down = (v & 16) !== 0; return inp; };

/** Is a world box in the sweep of a jet or of the crusher (whatever the time)? */
export function inSweep(x0, y0, x1, y1) {
  for (const j of JETS) { const bx0 = j.tx * TS + 1, bx1 = j.tx * TS + 7, by1 = j.ty * TS, by0 = by1 - U.jets.height * TS; if (x0 < bx1 && x1 > bx0 && y0 < by1 && y1 > by0) return true; }
  if (CRUSHER && x0 < CRUSHER.x + 2 * TS && x1 > CRUSHER.x && y0 < CRUSHER.top1 + 2 * TS && y1 > CRUSHER.top0) return true;
  return false;
}

/**
 * A program played from a place, through the rules (the moving hazards crossed in their windows): { end: where the
 * body settled (settled(): null when it was hurt, went out, or never settled), touched (thing numbers), box (the tiles
 * it went over, grown by a tile), steps, sweep (it crossed a jet's or the crusher's sweep) }.
 */
export function play(pl, prog, env, row, mode0) {
  const b = bodyOf(pl, row), inp = { dir: 0, jump: false, up: false, down: false };
  let moved = false, touched = null, x0 = b.x, x1 = b.x, y0 = b.y, y1 = b.y, sweep = false;
  const out = (end, i) => ({ end, touched, box: [Math.floor((x0 - BW / 2) / TS) - 1, Math.floor((y0 - BH) / TS) - 2, Math.floor((x1 + BW / 2) / TS) + 1, Math.floor(y1 / TS) + 1], steps: i + 1, sweep });
  for (let i = 0; i < 900; i++) {
    decode(i < prog.len ? prog.at[i] : 1, inp);
    const hit = step(b, inp, env);
    if (b.x < x0) x0 = b.x; else if (b.x > x1) x1 = b.x;
    if (b.y < y0) y0 = b.y; else if (b.y > y1) y1 = b.y;
    if (hit) return out(null, i);
    if (b.y - BH / 2 < 0) return out(null, i); // (out of the cave by A1's ladder: not a place)
    if (!sweep && inSweep(b.x - BW / 2, b.y - BH, b.x + BW / 2, b.y)) sweep = true;
    touching(b, (t) => { if (!touched) touched = [t.n]; else if (!touched.includes(t.n)) touched.push(t.n); });
    if (b.mode !== mode0 || (b.mode === 'free' && !b.ground) || (b.mode === 'swim' && Math.abs(b.vy) > 30)) moved = true;
    const still = (b.mode === 'free' && b.ground) || b.mode === 'ladder' || b.mode === 'hang';
    if (i >= prog.min && still && ((((moved || i >= prog.len) && b.mode !== mode0)) || (moved && b.mode === 'free') || i >= prog.len)) return out(settled(b, env), i);
    if (b.mode === 'swim' && (i >= prog.len || (mode0 !== 'swim' && i > 2))) return out(settled(b, env), i);
  }
  return out(null, 899);
}

// ------------------------------------------------------------------------------------------------- the memo
// A program's result depends on its place, the platform's row, the springs and the umbrella (they change every jump),
// and on the tiles it went over — what the step reads of them (solid, ladder, hazard, iron one hangs under). The memo
// keeps each result with the blocks of tiles it went over, as they were (an exact id for each block's state), and
// gives it again while those blocks are the same: what a round or another run did not change is not played again.
const BX = 8, BY = 6, NBX = WX / BX, NBY = WY / BY;
export class Memo {
  constructor() { this.map = new Map(); this.states = new Map(); this.hits = 0; this.plays = 0; }
  /** The id of every block's state for one env. */
  blocks(env) {
    const ids = new Int32Array(NBX * NBY), codes = new Array(BX * BY);
    for (let by = 0; by < NBY; by++) for (let bx = 0; bx < NBX; bx++) {
      let n = 0;
      for (let ty = by * BY; ty < by * BY + BY; ty++) for (let tx = bx * BX; tx < bx * BX + BX; tx++) codes[n++] = env.stateAt(tx, ty) + 48;
      const s = String.fromCharCode(...codes);
      let id = this.states.get(s);
      if (id === undefined) { id = this.states.size; this.states.set(s, id); }
      ids[by * NBX + bx] = id;
    }
    return ids;
  }
}
const blockRect = (box) => [Math.max(0, Math.floor(box[0] / BX)), Math.max(0, Math.floor(box[1] / BY)), Math.min(NBX - 1, Math.floor(box[2] / BX)), Math.min(NBY - 1, Math.floor(box[3] / BY))];
// (an entry, small: where it settled packed in a number (−1: nowhere), its blocks' rectangle packed, their ids as a string)
const packEnd = (q) => (q ? q.kind | q.x << 2 | q.y << 10 | (q.plat ? 1 << 17 : 0) : -1);
const unpackEnd = (v) => (v < 0 ? null : { kind: v & 3, x: (v >> 2) & 255, y: (v >> 10) & 127, plat: (v >> 17) & 1 ? true : false });
const idsOf = (ids, q) => { const bx0 = q & 31, by0 = (q >> 5) & 31, bx1 = (q >> 10) & 31, by1 = (q >> 15) & 31; let str = ''; for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) str += String.fromCharCode(ids[by * NBX + bx]); return str; };

// --------------------------------------------------------------------------------------------------- a state
/** What one has, for the search: the progress (rooms' bits), the env read from it, the blocks' ids. */
export function stateOf(p, memo) { const env = envOf(p); return { p, env, gear: env.gear, crank: (env.gear & GEAR.crank) !== 0, ended: ended(p), ids: memo ? memo.blocks(env) : null }; }

/** The edges of a place: [{ to, prog (−1: a move of its own; else the program's number among its kind's), cost (steps), touched }]. */
export function edgesOf(key, st, memo) {
  const pl = placeOf(key), env = st.env, crank = st.crank, row = liftRowOf(pl, crank), out = [];
  env.lift.y = row * TS;
  const add = (to, prog, cost, touched = null, sweep = false) => {
    if (to < 0) return;
    const q = placeOf(to), qr = liftRowOf(q, crank);
    env.lift.y = qr * TS;
    const ok = valid(q, env, qr);
    env.lift.y = row * TS;
    if (ok) out.push({ to, prog, cost, touched, sweep });
  };
  // ---- the moves of its own
  if (pl.kind === KIND.S) {
    for (const d of [-1, 1]) {
      const q = { kind: KIND.S, x: pl.x + d, y: pl.y, lift: 0 };
      if (pl.lift && onPlatformCols(q.x)) q.lift = pl.lift; // (along the platform, riding)
      add(keyOf(q.kind, q.x, q.y, q.lift), -1, 12);
    }
    if (env.ladder(pl.x, pl.y - 1)) add(keyOf(KIND.L, pl.x, pl.y - 1), -1, 6);
    if (env.ladder(pl.x, pl.y) && !env.solid(pl.x, pl.y)) add(keyOf(KIND.L, pl.x, pl.y), -1, 12);
    // (riding the lift, the crank: a row up or down)
    if (crank && onPlatformCols(pl.x) && row === pl.y) for (const r of [pl.y - 1, pl.y + 1]) {
      if (r < LROW0 || r > LROW1) continue;
      const q = { kind: KIND.S, x: pl.x, y: r, lift: 0 };
      q.lift = liftRowOf(q, crank) === r ? 0 : r - LROW0 + 1;
      const qk = keyOf(q.kind, q.x, q.y, q.lift), qr = r;
      env.lift.y = qr * TS;
      if (valid(q, env, qr)) out.push({ to: qk, prog: -2, cost: 20, touched: null });
      env.lift.y = row * TS;
    }
    // (once the switch is reached: an express cage to the other, a ride of 4 s)
    if (st.ended) for (const a of usable(bodyOf(pl, row), st.p, st.gear)) if (a.what === 'cage') add(keyOf(KIND.S, a.to.tx, a.to.ty + 1), -3, 480);
  } else if (pl.kind === KIND.L) {
    for (const d of [-1, 1]) if (env.ladder(pl.x, pl.y + d)) add(keyOf(KIND.L, pl.x, pl.y + d), -1, 20);
    if (!env.ladder(pl.x, pl.y - 1) && !env.solid(pl.x, pl.y - 1)) add(keyOf(KIND.S, pl.x, pl.y), -1, 20); // (its top tile is a floor)
    if (env.solid(pl.x, pl.y + 1) && !env.ladder(pl.x, pl.y + 1)) add(keyOf(KIND.S, pl.x, pl.y + 1), -1, 20);
  } else if (pl.kind === KIND.H) {
    for (const d of [-1, 1]) if (ironAt(pl.x + d, pl.y)) add(keyOf(KIND.H, pl.x + d, pl.y), -1, 20);
    const lr = Math.floor(((pl.y + 1) * TS + BH / 2) / TS);
    if (env.ladder(pl.x, lr)) add(keyOf(KIND.L, pl.x, lr), -1, 4);
  } else {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (env.water(pl.x + dx, pl.y + dy)) add(keyOf(KIND.W, pl.x + dx, pl.y + dy), -1, 17);
  }
  // ---- the programs (from the platform at every row of its track too: the niche of the Service Shaft is jumped into from it)
  const progs = PROGRAMS[pl.kind], mode0 = ['free', 'ladder', 'hang', 'swim'][pl.kind], g = (st.gear & GEAR.springs ? 1 : 0) | (st.gear & GEAR.umbrella ? 2 : 0);
  const base = keyOf(pl.kind, pl.x, pl.y, 0);
  for (let j = 0; j < progs.length; j++) {
    let e = null;
    const mk = ((base * 20 + (row - LROW0)) * 1024 + j) * 4 + g; // (a program of its kind: fewer than 1024 — S has 388)
    if (memo) {
      const m = memo.map.get(mk);
      if (m && idsOf(st.ids, m.q) === m.i) { e = m; memo.hits++; }
    }
    if (!e) {
      const r = play(pl, progs[j], env, row, mode0), rect = blockRect(r.box), q = rect[0] | rect[1] << 5 | rect[2] << 10 | rect[3] << 15;
      env.lift.y = row * TS;
      e = { e: packEnd(r.end), t: r.touched, s: r.steps, w: r.sweep, q, i: memo ? idsOf(st.ids, q) : '' };
      if (memo) { memo.plays++; memo.map.set(mk, e); }
    }
    if (e.e >= 0) add(keyAt(unpackEnd(e.e), crank), j, e.s, e.t, e.w); // (read for this state: where the lift serves may differ)
  }
  return out;
}

/** Every place reachable from `start` in a state: Map(place → its edges). */
export function explore(st, start = START_KEY, memo = null) {
  const seen = new Map([[start, null]]), queue = [start];
  for (let qi = 0; qi < queue.length; qi++) {
    const k = queue[qi], es = edgesOf(k, st, memo);
    seen.set(k, es);
    for (const e of es) if (!seen.has(e.to)) { seen.set(e.to, null); queue.push(e.to); }
  }
  return seen;
}

/** What a place offers that changes the state (an interaction): [{ what, room, k }] — from usable (the crank, the counter, the seeds, the switch) and the photocells its lamp lights. */
export function offersAt(key, st) {
  const pl = placeOf(key), row = liftRowOf(pl, st.crank);
  st.env.lift.y = row * TS;
  const b = bodyOf(pl, row), out = [];
  for (const a of usable(b, st.p, st.gear)) if (a.what === 'open' || a.what === 'valve' || a.what === 'dig' || a.what === 'plant' || a.what === 'end') out.push(a);
  if (st.gear & GEAR.lamp) for (const d of doorsLit(b.x, b.y - 9, st.p)) out.push({ what: 'door', room: d.room, k: d.k });
  return out;
}
/** The things a place's body touches (thing numbers). */
export function thingsAt(key, st) { const pl = placeOf(key), b = bodyOf(pl, liftRowOf(pl, st.crank)), out = []; touching(b, (t) => out.push(t.n)); return out; }

// --------------------------------------------------------------------------------------------------- rounds
const ABILITY = Object.fromEntries(THINGS.filter((t) => t.kind >= '1' && t.kind <= '8').map((t) => [t.n, +t.kind]));
/**
 * The rounds of a campaign: from A1 with nothing, search, take, do, and again until nothing changes. `without`: the
 * digits of abilities that can never be picked up (check B). Each round: { places, rooms, abilities (held, digits),
 * found (things), gained, trapped (places that can reach neither the start nor any progress, by the round's moves —
 * computed before the round's gains are applied), ms }; the last round keeps its graph (Map: place → edges) and its
 * state. Returns { rounds, p (the last state's progress), found, ended, rooms }.
 */
export function campaign({ without = [], memo = null, log = null, start = START_KEY } = {}) {
  const p = freshProgress(), rounds = [], withheld = new Set(without.map(Number));
  let done = false;
  for (let round = 1; round < 40; round++) {
    const t0 = Date.now(), st = stateOf(p, memo), graph = explore(st, start, memo);
    // what is within reach this round: things (touched by an edge that ends well, or by a body at a place), interactions
    const got = new Set(), offers = [], progress = new Set(), heldBefore = st.gear;
    const isNew = (n) => ABILITY[n] && !withheld.has(ABILITY[n]) && !((heldBefore >> (ABILITY[n] - 1)) & 1);
    for (const [k, es] of graph) {
      for (const n of thingsAt(k, st)) { got.add(n); if (isNew(n)) progress.add(k); }
      for (const e of es) if (e.touched) for (const n of e.touched) { got.add(n); if (isNew(n)) progress.add(k); }
      const o = offersAt(k, st);
      if (o.length) { offers.push(...o); progress.add(k); }
    }
    // check C, before anything is applied: from every place reached, the start or some progress, by this round's moves
    const back = new Map();
    for (const [k, es] of graph) for (const e of es) { let l = back.get(e.to); if (!l) back.set(e.to, (l = [])); l.push(k); }
    const ok = new Set([start, ...progress]), todo = [...ok];
    while (todo.length) { const k = todo.pop(); for (const f of back.get(k) || []) if (!ok.has(f)) { ok.add(f); todo.push(f); } }
    const trapped = [...graph.keys()].filter((k) => !ok.has(k));
    // apply: the things, the abilities among them (not those withheld), the interactions
    const gained = [];
    let changed = false;
    for (const n of got) {
      const t = THINGS[n];
      if (ABILITY[n] && withheld.has(ABILITY[n])) continue;
      if (!has(p, t.room, t.k)) { setObject(p, t.room, t.k); if (ABILITY[n]) { gained.push(`ability ${t.kind}`); changed = true; } }
    }
    for (const a of offers) {
      if (has(p, a.room, a.k)) continue;
      setObject(p, a.room, a.k);
      changed = true;
      if (a.what === 'end') done = true;
      gained.push(`${a.what} ${ROOMS[a.room].id}${a.what === 'dig' && OBJECTS[a.room][a.k].kind === '?' ? ' (buried)' : ''}`);
    }
    const rooms = new Set([...graph.keys()].map((k) => { const q = placeOf(k); return roomOfTile(q.x, q.y); }));
    const r = { round, places: graph.size, rooms: rooms.size, roomIds: [...rooms].map((n) => ROOMS[n]?.id), abilities: [...Array(8)].map((_, i) => ((heldBefore >> i) & 1 ? i + 1 : 0)).filter(Boolean), gained, trapped, graph, st, ms: Date.now() - t0 };
    if (rounds.length) { const prev = rounds[rounds.length - 1]; delete prev.graph; delete prev.st; } // (the graphs weigh: only the last is kept)
    rounds.push(r);
    log?.(r);
    if (!changed) break;
  }
  const last = rounds[rounds.length - 1];
  return { rounds, p, ended: done, rooms: new Set(last.roomIds), graph: last.graph, st: last.st, found: THINGS.filter((t) => has(p, t.room, t.k)).map((t) => t.n) };
}
export { ABILITY };

// ---------------------------------------------------------------------------------------------------- the bot
// What of a room changes the tiles (a gate, a valve, a vine): the bot searches again when it changes, or the gear.
const ENV_MASK = OBJECTS.map((list) => list.reduce((m, o, k) => ('hxDS*'.includes(o.kind) ? m | (1 << k) : m), 0));
const DT = U.step;
/** One step of a run with an input (↑ used first, as the game does on a press). */
function stepOne(run, inp, useIt = false, finds = null) {
  advance(run, (run.k + 1.5) * DT, (r) => { if (useIt) use(r); return inp; }); // (k + 1.5: (k + 1) · DT / DT may floor to k)
  if (finds) for (const e of run.events) if (e.type === 'take') finds.push({ time: run.time, kind: e.kind, n: e.thing.n, k: run.k });
}
const busy = (r) => !!(r.hurt || r.hold.slide > 0 || r.hold.pause > 0 || r.hold.read > 0 || r.hold.use > 0 || r.hold.intro || r.lift.v || r.hold.end || r.hold.night);
const NONE = () => ({ dir: 0, jump: false, up: false, down: false });
/** Waits for the run's holds to pass (a card is read a moment, then shut) and for the robot to settle: true, or false (out, or never). */
function settle(run, finds) {
  for (let n = 0, read = 0; n < 3000; n++) {
    if (run.up) return false;
    if (run.hold.night) backDown(run); // (the way up, after the end: "Back down", on with the cave)
    if (run.hold.read > 0) { read++; stepOne(run, { ...NONE(), up: read % 24 === 12 }, false, finds); continue; }
    read = 0;
    const b = run.b;
    if (!busy(run) && ((b.mode === 'free' && b.ground && Math.abs(b.vx) < 0.5) || b.mode === 'ladder' || b.mode === 'hang' || b.mode === 'swim')) return true;
    stepOne(run, NONE(), false, finds);
  }
  return false;
}
/** The steering of a walk towards x (world px): the input of the step, or null once still there. */
function walkInput(b, x) {
  const d = x - b.x;
  if (Math.abs(d) < 0.3 && Math.abs(b.vx) < 0.5) return null;
  const stop = (b.vx * b.vx) / (2 * U.decG) + 0.2;
  return { ...NONE(), dir: Math.abs(d) < 0.3 ? 0 : Math.sign(d) === Math.sign(b.vx) && Math.abs(d) <= stop ? 0 : Math.sign(d) };
}
/**
 * Plays a stretch on a run: `steps` — [{ kind: 'walk', x } | { kind: 'climb', y, stand } | { kind: 'hang', x } |
 * { kind: 'swim', x, y } | { kind: 'grab', up } | { kind: 'program', prog, mode0 } | { kind: 'use' } | { kind:
 * 'ride' }]. → true if it went through without a hazard.
 */
function playSteps(run, steps, finds = null) {
  for (const s of steps) {
    let guard = 0;
    if (s.kind === 'program') {
      let i = 0, moved = false;
      for (;;) {
        if (guard++ > 4000 || run.up) return false;
        const inp = decode(i < s.prog.len ? s.prog.at[i] : 1, NONE());
        if (busy(run)) { if (run.hurt) return false; stepOne(run, inp, false, finds); continue; }
        stepOne(run, inp, false, finds);
        if (run.hurt) return false;
        const b = run.b;
        if (b.mode !== s.mode0 || (b.mode === 'free' && !b.ground) || (b.mode === 'swim' && Math.abs(b.vy) > 30)) moved = true;
        const still = (b.mode === 'free' && b.ground) || b.mode === 'ladder' || b.mode === 'hang';
        if (i >= s.prog.min && still && ((((moved || i >= s.prog.len) && b.mode !== s.mode0)) || (moved && b.mode === 'free') || i >= s.prog.len)) break;
        if (b.mode === 'swim' && (i >= s.prog.len || (s.mode0 !== 'swim' && i > 2))) break;
        i++;
      }
      run.landed = keyAt(settled(run.b, run.env), (run.env.gear & GEAR.crank) !== 0); // (where it ended, as the search has it — before it slides to a stop)
    } else if (s.kind === 'use' || s.kind === 'ride') {
      if (!settle(run, finds)) return false;
      stepOne(run, NONE(), true, finds);
      if (run.hurt) return false;
    } else if (s.kind === 'grab') {
      for (;;) {
        if (guard++ > 60) return false;
        stepOne(run, { ...NONE(), up: s.up, down: !s.up }, false, finds);
        if (run.hurt) return false;
        if (run.b.mode === 'ladder') break;
      }
    } else {
      for (;;) {
        if (guard++ > 4000 || run.up) return false;
        if (busy(run)) { if (run.hurt) return false; stepOne(run, NONE(), false, finds); continue; }
        const b = run.b;
        let inp = null;
        if (s.kind === 'walk') inp = b.mode === 'free' ? walkInput(b, s.x) : null;
        else if (s.kind === 'climb') { if (b.mode === 'ladder' && (s.stand || Math.abs(b.y - s.y) > 0.21)) inp = { ...NONE(), up: s.stand ? s.y < b.y : b.y > s.y, down: s.stand ? s.y > b.y : b.y < s.y }; }
        else if (s.kind === 'hang') { if (b.mode === 'hang' && Math.abs(b.x - s.x) > 0.21) inp = { ...NONE(), dir: Math.sign(s.x - b.x) }; }
        else if (s.kind === 'swim') {
          // (in the water — swimming, or standing on the floor of a pool —: towards the middle of the tile, braking in time)
          const dx = s.x - b.x, dy = s.y - b.y, wet = b.mode === 'swim' || ((run.env.gear & GEAR.casing) && run.env.water(Math.floor(b.x / TS), Math.floor((b.y - BH / 2) / TS)));
          const brake = (v, d) => Math.sign(d) === Math.sign(v) && Math.abs(d) <= (v * v) / (2 * U.swim.accel) + 0.5;
          if (wet && (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5)) inp = { ...NONE(), dir: Math.abs(dx) > 1.5 && !brake(b.vx, dx) ? Math.sign(dx) : 0, up: dy < -1.5 && !brake(b.vy, dy), down: dy > 1.5 && !brake(b.vy, dy) };
        }
        if (!inp) break;
        stepOne(run, inp, false, finds);
        if (run.hurt) return false;
      }
    }
  }
  return true;
}

/**
 * The cave's own player (§16.1.4), on a real run (rules.js: newRun, advance — the clock, the holds, the hazards):
 * it asks the search for the shortest path to its next target — the nearest thing not yet found, interaction not
 * yet done (a hatch, a wheel, a photocell, a dig, a vine), one of the eight; the switch when nothing else is left
 * within reach —, walks to the middle of the tile of each edge and plays its program; before a stretch that crosses
 * a jet's or the crusher's sweep it waits for the window on the shared clock, and a quarter of a second more (its
 * reaction). It rides the lift from stop to stop, never off it on the way (the niche of the Service Shaft is left to
 * players). → { run, finds: [{ time, kind, n }], slips, ended, endTime (s below when the switch was reached), pace
 * (the fastest: time to the k-th find ÷ k), waits (how many times it waited for a window), stuck (why it stopped) }
 */
export function playCave({ now = 1000, memo = new Memo(), maxTime = 3 * 3600, log = null, save = null } = {}) {
  const run = newRun(save, now), finds = [], fails = new Map();
  let st = null, stKey = '', graph = null, waits = 0, stuck = '', endTime = null, ticks = 0, missed = 0;
  const crank = () => (run.env.gear & GEAR.crank) !== 0;
  const keyNow = () => keyAt(settled(run.b, run.env), crank());
  const progOf = (pl, e) => ({ kind: 'program', prog: PROGRAMS[pl.kind][e.prog], mode0: ['free', 'ladder', 'hang', 'swim'][pl.kind] });
  while (run.time < maxTime && ticks++ < 20000) {
    if (!settle(run, finds)) { stuck = run.up ? 'out' : 'never settled'; break; }
    if (endTime === null && run.save.ended) endTime = run.time;
    const sk = `${run.env.gear}|${run.save.ended ? 1 : 0}|${run.p.rooms.map((v, i) => v & ENV_MASK[i]).join(',')}`;
    if (sk !== stKey) { stKey = sk; st = stateOf({ rooms: run.p.rooms.slice(), seen: 0 }, memo); graph = null; }
    st.p.rooms = run.p.rooms.slice(); st.ended = !!run.save.ended; // (what is taken changes nothing of the tiles: the state's progress follows the run's)
    const here = keyNow();
    if (here < 0) { stepOne(run, NONE(), false, finds); continue; }
    if (!graph || !graph.has(here)) graph = explore(st, here, memo);
    // ---- the nearest target, by Dijkstra over the search's edges (steps): a place where a thing is touched or
    // something is to do, or an edge that touches a thing; the switch when nothing else is within reach
    const untaken = (n) => !has(run.p, THINGS[n].room, THINGS[n].k);
    const dist = new Map([[here, 0]]), prev = new Map(), heap = [[0, here]];
    let best = null, bestCost = Infinity, sw = null;
    const push = (d, k) => { heap.push([d, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    while (heap.length) {
      const [d, k] = pop();
      if (d > (dist.get(k) ?? Infinity) || d >= bestCost) continue;
      const offers = offersAt(k, st).filter((a) => !((fails.get(`o${k}:${a.what}:${a.room}:${a.k}`) || 0) >= 3));
      if (thingsAt(k, st).some(untaken) || offers.some((a) => a.what !== 'end')) { best = { node: k }; bestCost = d; break; }
      if (!sw && offers.some((a) => a.what === 'end')) sw = { node: k, d };
      const pl = placeOf(k);
      for (const e of graph.get(k) || []) {
        if (pl.lift && e.prog !== -2) continue; // (riding: on to a stop)
        if ((fails.get(`e${k}>${e.to}:${e.prog}`) || 0) >= 3) continue;
        if (e.touched && e.touched.some(untaken) && d + e.cost < bestCost) { best = { node: k, edge: e }; bestCost = d + e.cost; }
        const nd = d + e.cost;
        if (nd < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, nd); prev.set(e.to, [k, e]); push(nd, e.to); }
      }
    }
    if (!best && sw) best = { node: sw.node };
    if (!best) { stuck = 'nothing left within reach'; break; }
    // ---- the path to it, and its first edge (merged with the walks after it along one floor of one room)
    const path = [];
    for (let k = best.node; k !== here;) { const [f, e] = prev.get(k); path.unshift([f, e]); k = f; }
    if (best.edge) path.push([best.node, best.edge]);
    if (!path.length) {
      // (there: do what is to do — a door opens as the lamp comes near, a thing is taken on settling)
      const offers = offersAt(here, st), a = offers.find((q) => q.what !== 'door' && q.what !== 'end') || offers.find((q) => q.what === 'end');
      if (!a) { stepOne(run, NONE(), false, finds); continue; }
      const was = run.p.rooms[a.room];
      playSteps(run, [{ kind: 'use' }], finds);
      settle(run, finds);
      if (run.p.rooms[a.room] === was) { const fk = `o${here}:${a.what}:${a.room}:${a.k}`; fails.set(fk, (fails.get(fk) || 0) + 1); }
      continue;
    }
    let n = 1;
    const [from0, e0] = path[0], p0 = placeOf(from0), steps = [];
    if (e0.prog === -1 && p0.kind === KIND.S && placeOf(e0.to).kind === KIND.S) {
      // walks: on along the same floor, in the same room
      let last = placeOf(e0.to);
      while (n < path.length) { const [, e] = path[n], q = placeOf(e.to); if (e.prog !== -1 || q.kind !== KIND.S || q.y !== last.y || roomOfTile(q.x, q.y) !== roomOfTile(p0.x, p0.y)) break; last = q; n++; }
      steps.push({ kind: 'walk', x: last.x * TS + TS / 2 });
    } else if (e0.prog === -1) {
      const q = placeOf(e0.to);
      if (p0.kind === KIND.S && q.kind === KIND.L) { steps.push({ kind: 'walk', x: p0.x * TS + TS / 2 }, { kind: 'grab', up: q.y < p0.y }); if (q.y >= p0.y) steps.push({ kind: 'climb', y: q.y * TS + TS }); }
      else if (p0.kind === KIND.L && q.kind === KIND.L) steps.push({ kind: 'climb', y: q.y * TS + TS });
      else if (p0.kind === KIND.L && q.kind === KIND.S) steps.push({ kind: 'climb', y: q.y * TS, stand: true });
      else if (p0.kind === KIND.H && q.kind === KIND.H) steps.push({ kind: 'hang', x: q.x * TS + TS / 2 });
      else if (p0.kind === KIND.H && q.kind === KIND.L) steps.push({ kind: 'grab', up: true });
      else if (p0.kind === KIND.W) steps.push({ kind: 'swim', x: q.x * TS + TS / 2, y: q.y * TS + TS });
    } else if (e0.prog === -2) {
      while (n < path.length && path[n][1].prog === -2) n++; // (riding: from a stop to the other)
      steps.push({ kind: 'ride' });
    } else if (e0.prog === -3) steps.push({ kind: 'use' });
    else {
      // a program: from the middle of its tile (or where the ladder, the iron put one), then played
      if (p0.kind === KIND.S) steps.push({ kind: 'walk', x: p0.x * TS + TS / 2 });
      else if (p0.kind === KIND.L) steps.push({ kind: 'climb', y: p0.y * TS + TS });
      else if (p0.kind === KIND.H) steps.push({ kind: 'hang', x: p0.x * TS + TS / 2 });
      else steps.push({ kind: 'swim', x: p0.x * TS + TS / 2, y: p0.y * TS + TS });
      steps.push(progOf(p0, e0));
    }
    // ---- a stretch that crosses a jet's or the crusher's sweep: tried ahead on a copy of the run, on the real
    // clock — it waits for the window, and a quarter of a second more
    const walkSweeps = steps[0].kind === 'walk' && inSweep(Math.min(run.b.x, steps[0].x) - BW / 2, run.b.y - BH, Math.max(run.b.x, steps[0].x) + BW / 2, run.b.y);
    let full = steps;
    if (walkSweeps && n < path.length && path[n][1].prog >= 0) { full = [...steps, progOf(placeOf(path[n][0]), path[n][1])]; n++; } // (a walk that stops in a sweep: with the program after it)
    if (walkSweeps || path.slice(0, n).some(([, e]) => e.sweep)) {
      let wait = -1;
      for (let d = Math.round(0.25 / DT); d < Math.round(0.25 / DT) + 900; d += 2) {
        const f = forkRun(run);
        let ok = true;
        for (let i = 0; i < d && ok; i++) { stepOne(f, NONE()); if (f.hurt) ok = false; }
        if (!ok) break;
        if (playSteps(f, full) && f.slips === run.slips) { wait = d; break; }
      }
      if (wait > 0) { waits++; for (let i = 0; i < wait; i++) stepOne(run, NONE(), false, finds); }
    }
    const before = run.slips;
    run.landed = null;
    const ok = playSteps(run, full, finds), landed = run.landed;
    settle(run, finds);
    const want = path[n - 1][1].to, got = full[full.length - 1].kind === 'program' ? landed : keyNow();
    if (!ok || run.slips > before || (got !== want && path[n - 1][1].prog !== -2)) {
      missed++;
      const [f, e] = path[n - 1], fk = `e${f}>${e.to}:${e.prog}`; // (the edge whose end was wanted: of a walk merged with the program after it, the program)
      fails.set(fk, (fails.get(fk) || 0) + 1);
      log?.(`missed: ${nameOf(f)} → ${nameOf(e.to)} (${e.prog >= 0 ? PROGRAMS[placeOf(f).kind][e.prog].what : e.prog}) — at ${got >= 0 ? nameOf(got) : '?'}${run.slips > before ? ' (a slip)' : ''}`);
    }
  }
  let pace = Infinity;
  finds.forEach((f, i) => { pace = Math.min(pace, f.time / (i + 1)); });
  return { run, finds, slips: run.slips, ended: !!run.save.ended, endTime, pace, waits, stuck, missed, time: run.time };
}
