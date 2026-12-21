// Look Both Ways: an old causeway that goes on for ever over the sea, lane after lane — wrecks that still drive
// themselves, mine trains that come through without slowing, gaps where the deck is gone and pontoons drift, belts
// that carry whoever stands on them — and a sweeper that comes up behind: one hops from lane to lane as far as one
// can. Its rules, without a renderer: the game, its checks and the player that plays by itself read them.
//
// Places: rows, counted from the start (row 0), going north; columns, from -cols (west) to cols (east), 0 in the
// middle; a hop is one of either. One stands at a place `x` along a lane (a whole number on firm ground); what
// moves on a lane spans [a, b) along it, and a robot is `body` wide either side of where it stands.
// Time: seconds from the start of the run — what moves on a lane is where it is by that clock alone, so that all
// who leave with one start cross the same traffic. Nothing here is left to chance but the seed of the run.

export const CROSS = {
  name: 'Look Both Ways',
  // row 0, column 0: out over the sea, south-east of the island — the causeway runs north from there, a kilometre
  // and a half off its shore: nothing of the fair is there, and it is within what the relay carries of where a
  // visitor is (2 km each way: further out, those who share a run would not be seen where they are)
  at: { x: 1400, z: 1900 },
  deck: 1.1, // m over the sea: the top of the causeway
  gate: { x: -256, z: 9, yaw: -1.75 }, // where one asks to play: the south-west corner of the west meadow, looking at the mountain (a heading of the valley: 0 looks south)
  cell: 1.6, // m: a hop
  cols: 6, // one stands from column -6 to column 6: thirteen across
  reach: 19, // columns from the middle: the lanes run that far either side of the causeway before they go down into the sea — what moves on them comes from there
  hop: 0.13, // s a hop takes
  again: 0.2, // s from a hop to the next while a key is held
  every: 12, // s: a start leaves every so often, on the clock everybody shares
  step: 1 / 120,
  pad: 4, // the rows one waits on until the start leaves: 0 to pad - 1
  hard: 220, // the row from which the lanes are as hard as they get
  body: 0.34, // half the width of a robot, in columns
  safe: 1.6, // s nothing touches one after a spare battery was spent
  sweep: { from: -9, lag: 14, slow: 0.7, fast: 1.5 }, // the sweeper: the row it starts from, how far behind one's best it never falls, rows a second (at first, at the hardest)
};
export const REST = 0, ROAD = 1, RAIL = 2, GAP = 3, BELT = 4;
export const KINDS = ['rest', 'road', 'rail', 'gap', 'belt'];
/** The ways one may ask to hop: forward, back, left (west), right (east). */
export const AHEAD = 1, BACK = 2, LEFT = 3, RIGHT = 4;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mod = (a, n) => ((a % n) + n) % n;
const rng32 = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const BEHIND = { kind: REST, blocks: [], atom: null }; // (what lies behind the start: bare deck, where the sweeper comes from)

/** The lanes of a run, made as they are asked for: { seed, rows }. The same seed gives the same lanes, to everybody. */
export function makeCourse(seed) {
  const course = { seed, rows: [], rnd: rng32((Math.imul(seed | 0, 0x9E3779B1) ^ 0x5bd1e995) >>> 0), last: -1, dir: 1 };
  for (let r = 0; r < CROSS.pad; r++) course.rows.push({ kind: REST, blocks: [], atom: null });
  return course;
}

/** The next band of lanes — one to four of a kind — and the strip to breathe on after it. */
function grow(course) {
  const R = course.rnd, r = course.rows.length, d = Math.min(1, r / CROSS.hard), C = CROSS.cols;
  // which kind comes next: never the kind that has just been; the harder kinds come in as one goes
  const menu = [[ROAD, 5]];
  if (r > 8) menu.push([GAP, 3]);
  if (r > 16) menu.push([RAIL, 2]);
  if (r > 26) menu.push([BELT, 2]);
  const open = menu.length > 1 ? menu.filter(([k]) => k !== course.last) : menu;
  let pick = R() * open.reduce((s, [, w]) => s + w, 0), kind = open[0][0];
  for (const [k, w] of open) { if (pick < w) { kind = k; break; } pick -= w; }
  course.last = kind;
  const n = kind === ROAD ? Math.min(4, 1 + Math.floor(R() * (2 + 2.6 * d))) : kind === GAP ? 1 + Math.floor(R() * (1.3 + 1.7 * d)) : kind === RAIL ? (R() < 0.25 + 0.3 * d ? 2 : 1) : (R() < 0.35 ? 2 : 1);
  for (let i = 0; i < n; i++) {
    // (two gaps side by side drift opposite ways: one is never carried the same way twice running)
    const dir = kind === GAP ? (course.dir = -course.dir) : R() < 0.5 ? 1 : -1, row = { kind, dir, atom: null };
    if (kind === ROAD) {
      row.speed = 1.5 + 2.2 * d + R() * 1.4; // columns a second
      row.cars = [];
      let at = 0;
      for (let k = 0, m = 1 + Math.floor(R() * 2.2); k < m; k++) { const len = [1, 1, 1, 2, 2, 3][Math.floor(R() * 6)]; row.cars.push({ at, len, tone: Math.floor(R() * 6) }); at += len + 3.2 + R() * (4.5 - 2 * d); }
      row.period = at;
      if (R() < 0.16) row.atom = Math.floor(R() * (2 * C + 1)) - C; // (a spare battery lies on the asphalt: to be fetched from among the wrecks)
    } else if (kind === RAIL) {
      row.every = 5.2 + R() * 3.5 - 1.0 * d; row.phase = R() * row.every; row.speed = 16; row.len = 7 + Math.floor(R() * 4); row.warn = 1.1;
    } else if (kind === GAP) {
      row.speed = 0.8 + 1.0 * d + R() * 0.7;
      row.rafts = [];
      let at = 0;
      for (let k = 0, m = 2 + Math.floor(R() * 2); k < m; k++) { const len = 2 + Math.floor(R() * 2.6); row.rafts.push({ at, len }); at += len + 1.3 + R() * (1.3 + 0.9 * d); }
      row.period = at;
    } else row.speed = 1.0 + 1.3 * d + R() * 0.6;
    course.rows.push(row);
  }
  // a strip to breathe on: one row, now and then two; scrap here and there, never a wall of it — and what is
  // blocked on the second row is blocked on the first: whoever stands on the strip can go on
  let first = null;
  for (let i = 0, m = R() < 0.25 ? 2 : 1; i < m; i++) {
    const blocks = [];
    for (let c = -C; c <= C; c++) {
      const scrap = R() < 0.1 + 0.14 * d;
      if (first ? first.includes(c) && R() < 0.6 : scrap && blocks.length < 6 && !(blocks.includes(c - 1) && blocks.includes(c - 2))) blocks.push(c);
    }
    first = first || blocks;
    course.rows.push({ kind: REST, blocks, atom: null });
  }
}

/** Lane `r` of a course (made, with those before it, the first time it is asked for). */
export function rowAt(course, r) {
  if (r < 0) return BEHIND;
  while (course.rows.length <= r) grow(course);
  return course.rows[r];
}

// ---------------------------------------------------------------------------------- what is on a lane, and when
/**
 * What moves on a road or on a gap at `t`: calls `each(a, b, thing, index)` for every wreck (or pontoon) of which a
 * part is within `span` columns of the middle — it spans [a, b) along the lane.
 */
export function thingsAt(row, t, span, each) {
  const list = row.kind === ROAD ? row.cars : row.kind === GAP ? row.rafts : null;
  if (!list) return;
  const P = row.period, shift = row.dir * row.speed * t;
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    // (the pattern comes round every `period` columns: every copy of this one that is in sight)
    for (let a = o.at + shift - Math.ceil((o.at + shift + o.len + span) / P) * P + P; a < span; a += P) if (a + o.len > -span) each(a, a + o.len, o, i);
  }
}
const over = (row, x, t, grace) => {
  const list = row.kind === ROAD ? row.cars : row.rafts, P = row.period, u = mod(x - row.dir * row.speed * t, P);
  for (const o of list) { const a = o.at - grace, b = o.at + o.len + grace; if ((u > a && u < b) || (u - P > a && u - P < b) || (u + P > a && u + P < b)) return true; }
  return false;
};
/** Is a wreck on column-place `x` of this road at `t`? (a robot is `body` wide either side of where it stands) */
export const carAt = (row, x, t) => over(row, x, t, CROSS.body);
/** Is a pontoon under `x` on this gap at `t`? */
export const raftAt = (row, x, t) => over(row, x, t, 0.12);
/**
 * A rail at `t`: { warn (its lights flash: a train is about to come, or passes), on (a train is on the lane), head,
 * tail } — the train spans from `tail` to `head` along the way it runs (multiply by the lane's `dir` for columns).
 */
export function trainAt(row, t, out = {}) {
  const tau = mod(t + row.phase, row.every), E = CROSS.reach, head = -E + row.speed * (tau - row.warn);
  out.on = tau >= row.warn && head - row.len < E;
  out.warn = tau < row.warn || out.on;
  out.head = head; out.tail = head - row.len;
  return out;
}
const _train = {};
/** Is the train on column-place `x` of this rail at `t`? */
export const trainHits = (row, x, t) => { const s = trainAt(row, t, _train), a = row.dir * x; return s.on && a > s.tail - CROSS.body && a < s.head + CROSS.body; };
/** How hard the lanes are at row `r`: 0 to 1. */
export const hardAt = (r) => clamp(r / CROSS.hard, 0, 1);

// ---------------------------------------------------------------------------------- a run
/**
 * A run of the course of `seed`, `wait` seconds before it leaves: { course, clock (s from the start; negative before),
 * r, x (the row and the column-place one stands on), hop (null, or { fr, fx, tr, tx, k: 0…1 }), best (the furthest
 * row reached: the score), spare (a battery in hand: 0 or 1), safe (s nothing touches one), sweep (the row of the
 * sweeper), over, why ('hit' | 'train' | 'splash' | 'carried' | 'swept'), time (ms played) }.
 */
export function startRun(seed, wait = 0) {
  return { seed, course: makeCourse(seed), clock: -wait, r: 0, x: 0, hop: null, held: 0, again: 0, face: AHEAD, best: 0, last: 0, spare: 0, safe: 0, got: new Set(), sweep: CROSS.sweep.from, over: false, why: '', time: 0 };
}

/** Where one is at this moment, a hop included: { r, x, up (0 to 1: how high in the hop) }. */
export function placeOf(st, out = {}) {
  const h = st.hop;
  if (h) { const k = clamp(h.k, 0, 1); out.r = h.fr + (h.tr - h.fr) * k; out.x = h.fx + (h.tx - h.fx) * k; out.up = Math.sin(Math.PI * k); } else { out.r = st.r; out.x = st.x; out.up = 0; }
  return out;
}

function fail(st, why, events) {
  // (a spare battery: one is set back on the last strip one stood on, and nothing touches one for a moment — the
  // sweeper alone takes no battery)
  if (st.spare > 0 && why !== 'swept') {
    st.spare--; st.hop = null; st.safe = CROSS.safe;
    const row = rowAt(st.course, st.last), want = clamp(Math.round(st.x), -CROSS.cols, CROSS.cols);
    let x = want;
    for (let d = 0; d <= 2 * CROSS.cols; d++) { const c = [want - d, want + d].find((q) => Math.abs(q) <= CROSS.cols && !row.blocks.includes(q)); if (c !== undefined) { x = c; break; } }
    st.r = st.last; st.x = x;
    events.push({ type: 'saved', why });
    return;
  }
  st.over = true; st.why = why;
  events.push({ type: 'out', why, best: st.best });
}

function tick(st, dt, input, events) {
  if (st.over) return;
  const L = CROSS;
  st.clock += dt;
  const t = st.clock, gone = t >= 0;
  if (gone) st.time += dt * 1000;
  st.safe = Math.max(0, st.safe - dt); st.again = Math.max(0, st.again - dt);
  // ---- a hop is asked: at once when the key is new, every `again` seconds while it is held
  const dir = input.dir | 0;
  if (!dir) st.held = 0;
  if (dir && !st.hop && (dir !== st.held || st.again <= 0)) {
    st.held = dir; st.again = L.again; st.face = dir;
    const tr = st.r + (dir === AHEAD ? 1 : dir === BACK ? -1 : 0), row = rowAt(st.course, tr);
    let tx = st.x + (dir === RIGHT ? 1 : dir === LEFT ? -1 : 0);
    // (on a lane that carries one along, one lands where one is; on firm ground, in the middle of a column)
    if (row.kind !== GAP && row.kind !== BELT) tx = Math.round(tx);
    tx = clamp(tx, -L.cols, L.cols);
    // shut: beyond the edge, into scrap, behind the start, or past the line before the start has left
    const shut = (tr === st.r && Math.abs(tx - st.x) < 0.5) || tr < -2 || (!gone && tr >= L.pad) || (row.kind === REST && row.blocks.includes(Math.round(tx)));
    if (shut) events.push({ type: 'bump' });
    else { st.hop = { fr: st.r, fx: st.x, tr, tx, k: 0 }; events.push({ type: 'hop' }); }
  }
  // ---- the hop; or the lane one stands on, carrying one along
  if (st.hop) {
    const h = st.hop;
    h.k += dt / L.hop;
    if (h.k >= 1) {
      st.r = h.tr; st.x = h.tx; st.hop = null;
      const row = rowAt(st.course, st.r);
      events.push({ type: 'land', kind: row.kind });
      if (row.kind === GAP && !raftAt(row, st.x, t)) { fail(st, 'splash', events); if (st.over) return; }
      else {
        if (row.kind === REST) st.last = st.r;
        if (st.r > st.best) { st.best = st.r; events.push({ type: 'row', row: st.r }); }
        if (row.atom !== null && row.atom !== undefined && Math.round(st.x) === row.atom && !st.got.has(st.r)) { st.got.add(st.r); if (st.spare < 1) st.spare = 1; events.push({ type: 'atom' }); }
      }
    }
  } else {
    const row = rowAt(st.course, st.r);
    if (row.kind === GAP || row.kind === BELT) {
      st.x += row.dir * row.speed * dt;
      if (Math.abs(st.x) > L.cols + 0.7) { fail(st, 'carried', events); if (st.over) return; }
    }
  }
  // ---- what is on the lane one is over (in the second half of a hop: the lane one lands on)
  if (st.safe <= 0) {
    const h = st.hop, r = h ? (h.k < 0.5 ? h.fr : h.tr) : st.r, x = h ? h.fx + (h.tx - h.fx) * clamp(h.k, 0, 1) : st.x, row = rowAt(st.course, r);
    if (row.kind === ROAD && carAt(row, x, t)) { fail(st, 'hit', events); if (st.over) return; }
    else if (row.kind === RAIL && trainHits(row, x, t)) { fail(st, 'train', events); if (st.over) return; }
  }
  // ---- the sweeper: it never stops, goes faster as one gets further, and never falls far behind one's best
  if (gone) {
    const d = hardAt(st.best);
    st.sweep = Math.max(st.sweep + (L.sweep.slow + (L.sweep.fast - L.sweep.slow) * d) * dt, st.best - L.sweep.lag);
    if (st.sweep >= (st.hop ? Math.min(st.hop.fr, st.hop.tr) : st.r) - 0.4) fail(st, 'swept', events);
  }
}

/**
 * Advances a run by `dt` seconds. `input`: { dir } — 0, or the way one asks to hop (AHEAD, BACK, LEFT, RIGHT).
 * What happened is pushed to `events`: { type: 'hop' | 'bump' | 'land' | 'row' | 'atom' | 'saved' | 'out', … }.
 */
export function stepRun(st, dt, input, events = []) {
  let left = Math.min(Math.max(dt, 0), 0.25);
  while (left > 1e-9 && !st.over) { const h = Math.min(left, 1 / 60); left -= h; tick(st, h, input, events); }
  return st;
}

// ---------------------------------------------------------------------------------- a player that plays by itself
/** Is the place (r, x) free of what would end the run from `t0` to `t1`? (firm ground: nothing runs over it) */
function clear(course, r, x, t0, t1) {
  const row = rowAt(course, r);
  if (row.kind === ROAD) { for (let t = t0; t <= t1; t += 0.03) if (carAt(row, x, t)) return false; return !carAt(row, x, t1); }
  if (row.kind === RAIL) { for (let t = t0; t <= t1; t += 0.03) if (trainHits(row, x, t)) return false; return !trainHits(row, x, t1); }
  return true;
}

/**
 * What a player who looks both ways would ask now: sets input.dir. It goes forward whenever the place ahead is
 * free for long enough, waits where it is safe, steps aside from what comes — and never looks further than a hop.
 */
export function botInput(st, input) {
  input.dir = 0;
  if (st.over || st.hop || st.clock < 0 || st.again > 0) return;
  const L = CROSS, c = st.course, t = st.clock, r = st.r, x = st.x, row = rowAt(c, r), land = L.hop, dwell = L.hop + L.again + 0.16;
  /** May one hop that way — and be alive a moment after landing? */
  const can = (dr, dx) => {
    const tr = r + dr, to = rowAt(c, tr);
    let tx = x + dx;
    if (to.kind !== GAP && to.kind !== BELT) tx = Math.round(tx);
    if (Math.abs(tx) > L.cols || tr < Math.ceil(st.sweep) + 2 || (dr === 0 && Math.abs(tx - x) < 0.5)) return false;
    if (to.kind === REST) return !to.blocks.includes(Math.round(tx));
    if (to.kind === GAP) { const then = tx + to.dir * to.speed * 0.5; return raftAt(to, tx, t + land) && Math.abs(then) < L.cols; }
    if (to.kind === BELT) return Math.abs(tx + to.dir * to.speed * 0.6) < L.cols;
    return clear(c, tr, tx, t + land * 0.4, t + dwell);
  };
  // is it safe to stay where one is, for the time it takes to look again?
  const stay = row.kind === ROAD || row.kind === RAIL ? clear(c, r, x, t, t + 0.4) : row.kind === GAP || row.kind === BELT ? Math.abs(x + row.dir * row.speed * 0.9) < L.cols + 0.2 : true;
  if (can(1, 0)) { input.dir = AHEAD; return; }
  const ahead = rowAt(c, r + 1), walled = ahead.kind === REST && ahead.blocks.includes(Math.round(x));
  // (on a strip, near an edge, with no way on: back towards the middle — what carries one along is safer taken there)
  if (row.kind === REST && !walled && Math.abs(x) >= 3 && can(0, x > 0 ? -1 : 1)) { input.dir = x > 0 ? LEFT : RIGHT; return; }
  if (!stay || walled || st.sweep > r - 4) {
    // step aside: towards the middle first when one is carried, towards the nearest open way when scrap is ahead
    const first = walled ? (Array.from({ length: 2 * L.cols + 1 }, (_, i) => i - L.cols).filter((q) => !ahead.blocks.includes(q)).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0] > x ? 1 : -1) : x > 0 ? -1 : 1;
    for (const dx of [first, -first]) if (can(0, dx)) { input.dir = dx > 0 ? RIGHT : LEFT; return; }
    if (!stay && can(-1, 0)) input.dir = BACK;
  }
}
