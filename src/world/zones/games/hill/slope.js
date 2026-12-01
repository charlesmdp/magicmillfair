// Jump the Logs: its rules. No renderer here: the game, its checks and the climber that plays by itself all read
// this.
//
// A long open slope between the Great Pond and the old tree: up the hillside, over its brow and on across the
// bench behind it, to a bell before the cliff. One runs up it as fast as one can while things roll down it: logs,
// lying across — jumped, or gone round —, barrels that wander from side to side — too tall to jump —, boulders —
// wide, and no jumping those either —, and ranks: barrels abreast from rope to rope, with one way through. It
// gets harder as one climbs, in four stretches: everything is let go at the top, and at the foot of each stretch
// a part of what comes down is stopped (a line of stakes across the slope). The first stretch sees a log now and
// then and nothing else; the second, more logs, the first barrels and a rank now and then; the third, boulders
// too; the last, everything that is let go — there is always something coming. What hits one carries one back
// down a few metres: nobody is sent back to the start.
//
// No place across the slope is a place to stay. What is let go is aimed anywhere it could reach a climber from,
// the ropes included — what would overhang a rope rolls along it —, and the way through a rank is never where the
// way through the last one was: who keeps to a rope, or to any line, is bowled over by most of them. One reads
// what comes, and crosses.
//
// What rolls is let go by the clock of the world, the same for everybody, and the climbs leave together, every
// ten seconds, each start with its name: friends who take the same one run up side by side, with the same logs
// coming at them.
//
// Places on the slope: `s` metres up it from the line of the start, `u` metres across it from its middle (to the
// right of who climbs when positive). Time advances in steps of 1/120 s whatever the frame rate.

export const HILL = {
  name: 'Jump the Logs',
  from: { x: -133, z: 89 }, yaw: 0.14, // the middle of the start line, and the way up (a heading of the valley: 0 looks south)
  // (as long as the ground allows: the path round the pond passes its foot, and eleven metres past its top is the
  // mouth of the Hollow of the Old Tree, in the cliff)
  length: 84, half: 4.6, // m up the slope; m to each side
  every: 10, starts: ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange'], // a start every so many seconds, each with its name
  step: 1 / 120,
  // (it is a slog: one climbs slower than one steps aside — the slope is not rushed, it is read: where to be, when)
  run: 3.6, side: 5.8, back: 3, accel: 34, // m/s up, across, back down; how fast one gets there (m/s²)
  g: 18, jump: 6.3, // m/s², m/s up: a little over a metre high
  body: 0.35, // half the width of a climber
  period: 0.4, // s between two things let go at the top: there is always something coming
  gather: 1, // s a thing takes to gather its speed once let go: whoever is near the bell sees it start
  // The lines where part of what comes down is stopped (m up the slope): four stretches — three up the hillside,
  // the last on the bench above its brow. `pass`, for each kind: of those that reach a line, the share that goes
  // on below it (the lowest line first) — a barrel never passes the first line, a boulder never the second.
  tiers: [21, 42, 63],
  kinds: {
    log: { share: 0.5, r: 0.42, speed: [7, 9.5], wide: [3, 5.2], end: -3, clear: 0.72, pass: [0.6, 0.7, 0.75] }, // lying across: so wide; cleared by feet that high
    barrel: { share: 0.3, r: 0.55, speed: [9, 11.5], sway: 1.7, end: 21, pass: [0, 0.5, 0.6] }, // it wanders so far to each side
    boulder: { share: 0.2, r: 1.1, speed: [5.5, 7], end: 42, pass: [0, 0, 0.5] },
  },
  // A rank: barrels abreast in so many places from rope to rope, `open` of them, side by side, left empty — the
  // way through. One is let go every so many seconds, having stood on the line of the top for `ready` seconds
  // first (whoever is near the bell sees where its way through will be), and all at one speed: no rank catches
  // another up. `pass`: as for the kinds. `lane`, `clear`: the middle of the way through, so far to each side, is
  // kept free of what cannot be jumped for so many metres before the rank and behind it (see `barred`).
  rank: { every: 3.6, ready: 2.4, speed: 8, places: 7, open: 2, pass: [0, 0.5, 0.75], lane: 0.5, clear: 6 },
  knock: { time: 1.0, keep: 0.8, safe: 0.5 }, // hit: carried down so long, at so much of the thing's speed; then left alone so long
  // The camera of a climb: so far behind the climber, so high over the ground there — and raised as the brow of
  // the hillside comes near, `most` metres at the most (see `liftAt`): what rolls must be seen in time to be read.
  eye: { back: 6.2, up: 3.5, far: 38, most: 8 },
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hash = (n, k = 0) => { const s = Math.sin(n * 127.1 + k * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, t) => a + (b - a) * t;

/** The start one who asks at `now` (ms of the shared clock) leaves with: { n, name, at (ms), wait (s) } — the first one far enough ahead to get on the line. */
export function nextStart(now, least = 3) {
  const every = HILL.every * 1000, n = Math.ceil((now + least * 1000) / every);
  return { n, name: HILL.starts[((n % HILL.starts.length) + HILL.starts.length) % HILL.starts.length], at: n * every, wait: (n * every - now) / 1000 };
}

/** Where a thing is stopped: the first line, coming down, that it does not pass — or the foot of its kind. `n`, `k`: what its lot is drawn with. */
function stopAt(n, k, pass, foot) {
  const tiers = HILL.tiers;
  for (let i = tiers.length - 1; i >= 0; i--) if (hash(n, k + i) >= pass[i]) return tiers[i];
  return foot;
}

/** How far a thing has rolled `age` seconds after it was let go: it gathers its speed `v`, then holds it. */
const rolled = (age, v) => (age < HILL.gather ? (v * age * age) / (2 * HILL.gather) : v * (age - HILL.gather / 2));

/**
 * The way through the k-th rank: { first (the first of its empty places), u (its middle, m across) }. From one
 * rank to the next it moves two places at the least, four at the most (k times the golden ratio: spread evenly
 * from rope to rope, and never twice running in the same place).
 */
export function wayThrough(k, out = {}) {
  const R = HILL.rank, pitch = (2 * (HILL.half - HILL.kinds.barrel.r - 0.2)) / (R.places - 1), f = k * 0.6180339887;
  out.first = Math.floor((R.places - R.open + 1) * (f - Math.floor(f)));
  out.u = (out.first + (R.open - 1) / 2 - (R.places - 1) / 2) * pitch;
  return out;
}
const _w = {};

/** A single thing — not one of a rank — `age` seconds after it was let go: where it is across the slope. */
function across(n, kind, half, age) {
  const H = HILL, K = H.kinds[kind], log = kind === 'log', room = H.half - half - (log ? 0 : 0.2);
  // (aimed anywhere it could reach a climber from, a climber against a rope included; what would overhang a rope
  // rolls along it. So a rope is no safer a place than the middle — it was: things kept inside the ropes, and
  // only the few at the very end of their room came by them)
  const reach = H.half - H.body + (log ? half + H.body * 0.6 : K.r + H.body);
  const u = clamp((hash(n, 4) * 2 - 1) * reach, -room, room);
  return kind === 'barrel' ? clamp(u + K.sway * Math.sin(age * 1.9 + hash(n, 5) * 6.28), -room, room) : u;
}

/** The kind of the n-th single thing let go. */
const kindOf = (n) => { const pick = hash(n, 1), K = HILL.kinds; return pick < K.log.share ? 'log' : pick < K.log.share + K.barrel.share ? 'barrel' : 'boulder'; };

// There is always a way. A barrel or a boulder is not let go at all if it would, at some moment on its way down,
// — come into the lane of a rank's way through, within `clear` metres before the rank or behind it: through
//   every rank there is a way, and room to get to it and away from it;
// — or have two of those let go before it beside it, the three within reach of one row of the slope: what cannot
//   be jumped never comes three abreast, and with two at the most, nine tenths of a metre at the least are left
//   for the middle of a climber, in one piece (the slope is 8.5 m wide for it; two boulders take 5.8).
// It is followed down the slope a tenth of a second at a time (with a little to spare for what moves in between).
// (The answer for the n-th thing never changes: the last few hundred are kept.)
const _barN = new Float64Array(512).fill(-1), _barV = new Uint8Array(512), _mv = new Float64Array(24), _me = new Float64Array(24), _mr = new Float64Array(24);
function barred(n, kind, v, end) {
  const slot = n & 511;
  if (_barN[slot] === n) return _barV[slot] === 1;
  const H = HILL, R = H.rank, K = H.kinds[kind], top = H.length + 3, life = top / R.speed + H.gather, mine = K.r + H.body, first = Math.max(0, n - _mv.length);
  // (those let go before it that cannot be jumped either: their speed — none for a log —, where each stops, how far it reaches)
  for (let m = first, i = 0; m < n; m++, i++) {
    const other = kindOf(m), O = H.kinds[other];
    _mv[i] = other === 'log' ? 0 : lerp(O.speed[0], O.speed[1], hash(m, 2)); _me[i] = stopAt(m, 6, O.pass, O.end); _mr[i] = O.r + H.body;
  }
  let bar = false;
  for (let age = 0; !bar; age += 0.1) {
    const s = top - rolled(age, v), t = n * H.period + age;
    if (s <= end) break;
    const u = across(n, kind, K.r, age);
    for (let k = Math.max(0, Math.ceil((t - life) / R.every)); k * R.every <= t && !bar; k++) {
      const row = top - rolled(t - k * R.every, R.speed);
      bar = Math.abs(row - s) < R.clear + 0.5 && row > stopAt(k, 20, R.pass, K.end) && Math.abs(u - wayThrough(k, _w).u) < mine + R.lane + 0.35;
    }
    for (let m = first, i = 0, beside = 0; m < n && !bar; m++, i++) {
      if (!_mv[i]) continue;
      const at = top - rolled(t - m * H.period, _mv[i]);
      bar = at > _me[i] && Math.abs(at - s) < _mr[i] + mine + 0.3 && ++beside > 1;
    }
  }
  _barN[slot] = n; _barV[slot] = bar ? 1 : 0;
  return bar;
}

/**
 * The n-th thing let go at the top, at `clock` (s of the world's clock): { n, kind, rank (true: one barrel of a
 * rank), age (s since it was let go; below zero: it stands ready on the line), r, s, u, half (how far to each
 * side of `u` it reaches), v (its speed once gathered), end (where it is stopped), alive, turn (how far it has
 * rolled, radians) } — the same for everybody. The barrels of the ranks have numbers below zero: those of the
 * k-th rank, from one rope to the other, are -1 - k × places, and on down.
 */
export function thingAt(n, clock, out = {}) {
  const H = HILL;
  if (n < 0) {
    const R = H.rank, K = H.kinds.barrel, m = -1 - n, k = Math.floor(m / R.places), i = m - k * R.places, age = clock - k * R.every, gone = rolled(Math.max(0, age), R.speed);
    out.n = n; out.kind = 'barrel'; out.rank = true; out.age = age; out.r = K.r; out.half = K.r; out.v = R.speed;
    out.s = H.length + 3 - gone;
    out.u = ((i / (R.places - 1)) * 2 - 1) * (H.half - K.r - 0.2);
    out.end = stopAt(k, 20, R.pass, K.end);
    const first = wayThrough(k, _w).first;
    // (it stands on the line of the top, to be seen, before it is let go)
    out.alive = age >= -R.ready && out.s > out.end && (i < first || i >= first + R.open);
    out.turn = gone / K.r;
    return out;
  }
  const kind = kindOf(n), K = H.kinds[kind], age = clock - n * H.period, v = lerp(K.speed[0], K.speed[1], hash(n, 2)), gone = rolled(Math.max(0, age), v);
  out.n = n; out.kind = kind; out.rank = false; out.age = age; out.r = K.r; out.v = v;
  out.s = H.length + 3 - gone;
  out.half = kind === 'log' ? lerp(K.wide[0], K.wide[1], hash(n, 3)) / 2 : K.r;
  out.u = across(n, kind, out.half, age);
  // (where it is stopped: the first line, coming down, that it does not pass — or the foot of its kind)
  out.end = stopAt(n, 6, K.pass, K.end);
  out.alive = age >= 0 && out.s > out.end && (kind === 'log' || !barred(n, kind, v, out.end));
  out.turn = gone / K.r;
  return out;
}

/** The stretch of the slope one is on, `s` metres up it: 1 (the foot) … 4 (the top). */
export const stretchOf = (s) => 1 + HILL.tiers.filter((t) => s >= t).length;

/** Calls `each(thing)` for everything that is rolling at `clock`, and for the rank that stands ready on the line of the top (the thing is the same object every time). */
export function rolling(clock, each) {
  const H = HILL, R = H.rank, last = Math.floor(clock / H.period), next = Math.floor((clock + R.ready) / R.every);
  for (let n = Math.max(0, last - Math.ceil(((H.length + 8) / 5.5 + H.gather) / H.period)); n <= last; n++) { const t = thingAt(n, clock, _t); if (t.alive) each(t); }
  for (let k = Math.max(0, next - Math.ceil(((H.length + 8) / R.speed + H.gather + R.ready) / R.every)); k <= next; k++) for (let i = 0; i < R.places; i++) { const t = thingAt(-1 - (k * R.places + i), clock, _t); if (t.alive) each(t); }
}
const _t = {};

/** A climber on the line. `t0`: the clock of the world when they leave (s). `u`: where across the line. */
export function startClimb(t0 = 0, u = 0) {
  return { s: 0.4, u, vs: 0, vu: 0, h: 0, vh: 0, knock: 0, kv: 0, safe: 0, hits: 0, jumps: 0, clock: 0, acc: 0, t0, over: false, time: 0, want: 0 };
}

/**
 * Advances a climb by `dt` seconds. `input`: { up (-1 back … 1 up the slope), side (-1 … 1), jump (true on the
 * frame it is asked) }. `events`: { type: 'jump' | 'land' | 'hit' (kind; rank: by a barrel of a rank) | 'up' (on
 * one's feet again) | 'top' (time) }.
 */
export function stepClimb(st, dt, input, events) {
  if (input?.jump) st.want = 0.12;
  st.acc += Math.min(dt, 0.25);
  while (st.acc >= HILL.step && !st.over) { st.acc -= HILL.step; sub(st, HILL.step, input, events); }
  return st;
}

function sub(st, dt, input, events) {
  const H = HILL, now = st.t0 + st.clock;
  st.clock += dt;
  if (st.want > 0) st.want -= dt;
  if (st.safe > 0) st.safe -= dt;
  if (st.knock > 0) {
    // carried back down by what hit one, then on one's feet again
    st.knock -= dt;
    st.s = Math.max(0.4, st.s - st.kv * dt); st.kv *= Math.max(0, 1 - 1.2 * dt);
    st.u = clamp(st.u + st.vu * dt, -H.half + H.body, H.half - H.body); st.vu *= Math.max(0, 1 - 3 * dt);
    if (st.h > 0) { st.vh -= H.g * dt; st.h = Math.max(0, st.h + st.vh * dt); }
    if (st.knock <= 0) { st.vs = 0; st.safe = H.knock.safe; events?.push({ type: 'up' }); }
    return;
  }
  // ---- up, across: as one pushes
  const up = clamp(input?.up || 0, -1, 1), side = clamp(input?.side || 0, -1, 1);
  const ws = up >= 0 ? up * H.run : up * H.back, wu = side * H.side;
  st.vs += clamp(ws - st.vs, -H.accel * dt, H.accel * dt); st.vu += clamp(wu - st.vu, -H.accel * dt, H.accel * dt);
  st.s = Math.max(0.4, st.s + st.vs * dt);
  st.u = clamp(st.u + st.vu * dt, -H.half + H.body, H.half - H.body);
  // ---- a jump
  if (st.want > 0 && st.h <= 0) { st.vh = H.jump; st.h = 1e-3; st.want = 0; st.jumps++; events?.push({ type: 'jump' }); }
  if (st.h > 0) { st.vh -= H.g * dt; st.h += st.vh * dt; if (st.h <= 0) { st.h = 0; st.vh = 0; events?.push({ type: 'land' }); } }
  if (st.s >= H.length) { st.over = true; st.time = Math.round(st.clock * 1000); events?.push({ type: 'top', time: st.time }); return; }
  // ---- what rolls: a log is cleared by feet high enough, the rest by keeping out of its way
  if (st.safe > 0) return;
  rolling(now, (t) => {
    if (st.knock > 0) return;
    const ds = Math.abs(t.s - st.s), du = Math.abs(t.u - st.u);
    const hit = t.kind === 'log' ? ds < t.r + 0.25 && du < t.half + H.body * 0.6 && st.h < H.kinds.log.clear : Math.hypot(ds, du) < t.r + H.body; // (no jump is high enough for a barrel or a boulder)
    if (!hit) return;
    st.knock = H.knock.time; st.kv = t.v * H.knock.keep; st.vu = (st.u < t.u ? -1 : 1) * 1.5; st.vs = 0; st.vh = 3; st.h = Math.max(st.h, 0.02); st.hits++;
    events?.push({ type: 'hit', kind: t.kind, rank: t.rank });
  });
}

/** The climb nobody can beat, ms: flat out from the line to the bell with nothing in the way. */
export const fastest = () => ((HILL.length - 0.4) / HILL.run + HILL.run / (2 * HILL.accel)) * 1000;
/** Its line for the boards of scores (the server keeps the same: server/scores.js): a time, the less the better. */
export const BOARD = { order: 'asc', min: Math.floor(fastest() / 1000) * 1000, max: 600_000 };

/** Where a place of the slope is on the plan: { x, z }. */
export function slopeAt(s, u, out = {}) {
  const H = HILL, fx = Math.sin(H.yaw), fz = Math.cos(H.yaw);
  out.x = H.from.x + fx * s - fz * u; out.z = H.from.z + fz * s + fx * u; // (to the right of the way up: (-cos, sin) of its heading)
  return out;
}

/**
 * How far the camera of a climb is raised, for a climber `s` metres up the slope — to see over the brow of the
 * hillside onto the bench behind it, where everything is let go: by as much as the ground some way ahead (`far`
 * metres, or the line of the top if that is nearer) lies under where the slope one is on would carry on to.
 * Nothing on an even slope, more and more as the brow comes, nothing again on the bench. `ground(s)`: the height
 * of the ground `s` metres up the slope.
 */
export function liftAt(s, ground) {
  const E = HILL.eye, from = Math.max(-6, s - E.back), far = Math.min(E.far, HILL.length + 3 - s), here = ground(s);
  return clamp(here + ((here - ground(from)) / (s - from)) * far - ground(s + far), 0, E.most);
}

/** In how long a thing `d` metres up the slope from a climber who climbs at `vs` m/s comes by: it may still stand ready, or be gathering its speed. */
function due(t, d, vs) {
  const G = HILL.gather, wait = Math.max(0, -t.age), age = Math.max(0, t.age), left = d - vs * wait;
  if (age >= G || left <= 0) return wait + left / (t.v + vs);
  // (while it gathers its speed: v·((age + w)² − age²) / 2G + vs·w = what is left between them)
  const a = t.v / (2 * G), b = (t.v * age) / G + vs, w = (-b + Math.sqrt(b * b + 4 * a * left)) / (2 * a);
  return age + w <= G ? wait + w : wait + G - age + (left - (t.v * (G * G - age * age)) / (2 * G) - vs * (G - age)) / (t.v + vs);
}

const _b = {};
/**
 * A climber that plays by itself — the proof that the slope can be climbed. It looks a second and a half up the
 * slope — two and a half for a rank, whose way through may be the whole slope away —, makes for where nothing
 * will be when it gets there, and jumps the logs it cannot go round: one jump for two that come close together,
 * an early one when a second follows too soon after the first. Returns the input for stepClimb.
 */
export function botInput(st, out = { up: 0, side: 0, jump: false }) {
  const H = HILL, now = st.t0 + st.clock;
  out.up = 1; out.side = 0; out.jump = false;
  if (st.knock > 0) return out;
  const coming = [];
  rolling(now, (t) => {
    const d = t.s - st.s, when = d > -1 ? due(t, d, Math.max(1, st.vs)) : 9;
    if (when <= (t.rank ? 2.6 : 1.7)) coming.push({ kind: t.kind, rank: t.rank, half: t.half, when, u: thingAt(t.n, now + when, _b).u });
  });
  coming.sort((p, q) => p.when - q.when);
  let best = st.u, least = Infinity;
  for (let c = -H.half + 0.5; c <= H.half - 0.5 + 1e-6; c += 0.3) {
    let cost = Math.abs(c - st.u) * 0.5 + Math.abs(c) * 0.05, log = -9;
    for (const t of coming) {
      // (where one would be, making for `c`, when it comes by)
      const at = st.u + clamp(c - st.u, -H.side * t.when, H.side * t.when), gap = Math.abs(at - t.u) - t.half - H.body - 0.35, soon = 1 / (0.25 + t.when);
      if (gap >= 0) { if (gap < 0.6) cost += (0.6 - gap) * 3 * soon; continue; }
      if (t.kind !== 'log') { cost += (t.rank ? 60 : 40) * soon; continue; }
      // (a log can still be jumped — not two that come three to four tenths of a second apart: too far apart for
      // one jump, too close for two)
      cost += (t.when - log > 0.28 && t.when - log < 0.42 ? 40 : 6) * soon; log = t.when;
    }
    if (cost < least) { least = cost; best = c; }
  }
  out.side = clamp((best - st.u) * 3, -1, 1);
  if (st.h > 0) return out;
  // ---- the logs it will not have gone round: the next one, and the one after. Feet are high enough from 0.15 s
  // to 0.55 s after they leave the ground, and a log takes a twentieth of a second to pass under them
  let t1 = Infinity, t2 = Infinity;
  for (const t of coming) {
    if (t.kind !== 'log' || t.when < 0.1 || Math.abs(st.u + clamp(best - st.u, -H.side * t.when, H.side * t.when) - t.u) > t.half + H.body + 0.2) continue;
    if (t.when < t1) { t2 = t1; t1 = t.when; } else if (t.when < t2) t2 = t.when;
  }
  const apart = t2 - t1;
  // (two within three tenths of a second: one jump, left late enough for the second; a second that follows within
  // six tenths: the first is jumped early, to be down and up again in time; else in the middle of its time)
  out.jump = apart <= 0.3 ? t2 < 0.5 : t1 < (apart < 0.6 ? clamp(0.9 - apart, 0.34, 0.48) : 0.35);
  return out;
}

/** Climbs with the bot from a start at `t0`: { time (ms), hits, jumps, over }. */
export function botClimb(t0 = 0, limit = 180) {
  const st = startClimb(t0), input = { up: 0, side: 0, jump: false };
  for (let t = 0; t < limit && !st.over; t += HILL.step) { botInput(st, input); stepClimb(st, HILL.step, input, null); }
  return { time: st.time, hits: st.hits, jumps: st.jumps, over: st.over };
}
