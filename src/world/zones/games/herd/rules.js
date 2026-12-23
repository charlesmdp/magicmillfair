// The Rusty Herd: a herd of machines that were beasts of burden thunders down a canyon that never ends — a great
// many of them, side by side and nose to tail. One rides one of them, steers it between the walls, the rocks and
// the others, and leaps from its back onto another before it has had enough of its rider — as far down the canyon
// as one can. Six kinds, each its own to ride. Its rules, without a renderer: the game, its checks
// and the player that plays by itself read them.
//
// Places: `s`, metres down the canyon from the start; `l`, metres to the right (east) of the middle of the canyon
// at that `s`. Time: seconds from the start of the run. The canyon, its rocks and the herd are made from the seed of
// the run and the clock alone — a beast nobody rides is where that says —, so that all who leave with one start
// ride the same herd down the same canyon.

export const HERD = {
  name: 'The Rusty Herd',
  // the mouth of the canyon (s = 0, l = 0): out west of the island, where nothing of the fair is — it runs north
  // from there, within what the relay carries of where a visitor is (2 km each way: further out, those who
  // share a run would not be seen where they are)
  at: { x: -1400, z: 1900 },
  floor: 6, // m over the sea: the bed of the canyon
  gate: { x: -244, z: 10, yaw: -1.75 }, // where one asks to play: the south-west corner of the west meadow, by the arch of the causeway
  every: 15, // s: a start leaves every so often, on the clock everybody shares
  step: 1 / 120,
  pace: { from: 9, to: 14, over: 130 }, // the herd: m/s at the start, at its fastest, and the seconds it takes to get there
  leap: { time: 0.85, high: 2.6, more: 2, steer: 6.5, thrown: 0.7 }, // a leap: s in the air, m high, m/s faster than the beast one leaves, m/s sideways; s in the air when thrown
  buck: 2.2, // s a beast bucks before it throws its rider
  scrape: 0.6, // s a beast is slowed after it rubbed a wall
  tame: 0.6, // ridden for so much of its patience, a beast of a sort one has not tamed yet is tamed: it joins one's stable
  tamed: 1.25, // …and a sort one has tamed keeps its patience so much longer under one
  rare: { from: 250, share: 0.07 }, // gilded beasts: none in the first metres of a canyon, then about one in fourteen
};
/**
 * The beasts. `ride`: how much faster than the herd it runs with a rider; `turn`: m/s sideways; `calm`: s before it
 * has had enough; `r`: how wide it is (m: half); `reach`: how far from its middle one may land on it — along, across;
 * `spring`: how much longer, and higher, a leap from its back is; `trait`: what it is like, in a few words.
 */
export const KINDS = [
  { id: 'ox', name: 'a plough ox', ride: 1.5, turn: 7, calm: 6.5, r: 0.9, reach: [2.2, 1.55], share: 4, trait: 'steady, and patient' },
  { id: 'strider', name: 'a strider', ride: 1.8, turn: 9.5, calm: 4.2, r: 0.7, reach: [2.0, 1.4], share: 3, trait: 'the fastest — and soon fed up' },
  { id: 'boar', name: 'a drill boar', ride: 1.65, turn: 8, calm: 5.2, r: 0.8, reach: [2.0, 1.45], share: 2, trait: 'low, quick and nervous' },
  { id: 'mammoth', name: 'a crane mammoth', ride: 1.3, turn: 5, calm: 9, r: 1.5, reach: [3.3, 2.1], share: 1, trait: 'slow, patient — and straight through the rocks' }, // (it goes through a rock as if it were not there)
  { id: 'hare', name: 'a spring hare', ride: 1.72, turn: 10, calm: 3.6, r: 0.65, reach: [1.9, 1.35], share: 2, spring: 1.45, trait: 'a leap from its back goes half as far again' },
  { id: 'tortoise', name: 'a boiler tortoise', ride: 1.2, turn: 5.5, calm: 14, r: 1.3, reach: [2.7, 2.1], share: 1, trait: 'slow and wide: a back to rest on' },
];
export const OX = 0, STRIDER = 1, BOAR = 2, MAMMOTH = 3, HARE = 4, TORTOISE = 5;
/**
 * The stable: the sorts of beast there are to tame — the six kinds, and the gilded one of each, which is rare. A
 * sort's number is its kind, six more when gilded; what one has tamed is a bit for each (kept in the browser).
 */
export const STABLE = [...KINDS.map((K, kind) => ({ id: kind, kind, rare: false, name: K.name })), ...KINDS.map((K, kind) => ({ id: kind + 6, kind, rare: true, name: K.name.replace(/^an? /, 'a gilded ') }))];
/** The sort of a beast: its number in the stable. */
export const sortOf = (b) => b.kind + (b.rare ? 6 : 0);
const FMIN = 0.95, FMAX = 1.05; // the pace of a beast nobody rides, as a share of the herd's: they overtake one another

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rng32 = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hash = (a, b) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; };

// ---------------------------------------------------------------------------------- the canyon
/** The canyon of a run: its bends, its rocks and its herd, made as they are asked for. */
export function makeCanyon(seed) {
  const R = rng32((Math.imul(seed | 0, 0x9E3779B1) ^ 0x1b873593) >>> 0);
  const c = { seed, ph: [R() * 6.28, R() * 6.28, R() * 6.28, R() * 6.28], rocks: [], rockRnd: rng32((seed * 7919 + 13) >>> 0), rockS: 70, beasts: [], beastRnd: rng32((seed * 104729 + 71) >>> 0), beastS: 0 };
  return c;
}
/** The middle of the canyon at `s`: metres east of its mouth (the canyon winds). */
export const middleAt = (c, s) => 15 * Math.sin(s / 67 + c.ph[0]) + 5 * Math.sin(s / 26 + c.ph[1]) - 15 * Math.sin(c.ph[0]) - 5 * Math.sin(c.ph[1]);
/** Half its width at `s` (m): it narrows and opens. */
export const halfAt = (c, s) => 13 + 3.2 * Math.sin(s / 41 + c.ph[2]) + 1.0 * Math.sin(s / 13 + c.ph[3]);
/** The rocks that stand in the canyon between s0 and s1: [{ i, s, l, r }] (made, with those before them, when first asked for). */
export function rocksBetween(c, s0, s1, out = []) {
  while (c.rockS < s1 + 60) {
    const R = c.rockRnd, s = c.rockS + 15 + R() * 21, half = halfAt(c, s), r = 1.0 + R() * 1.1;
    c.rocks.push({ i: c.rocks.length, s, l: (R() * 2 - 1) * (half - r - 1.2), r });
    c.rockS = s;
  }
  out.length = 0;
  // (they are in order of `s`: a walk from where the last walk started is enough)
  let k = c.rockAt || 0;
  while (k > 0 && c.rocks[k - 1].s >= s0) k--;
  while (k < c.rocks.length && c.rocks[k].s < s0) k++;
  c.rockAt = k;
  for (; k < c.rocks.length && c.rocks[k].s <= s1; k++) out.push(c.rocks[k]);
  return out;
}

// ---------------------------------------------------------------------------------- the herd
/** How far the herd has run at `t` (m): it goes faster and faster for a while, then holds its pace. */
export function runAt(t) {
  const P = HERD.pace;
  if (t <= 0) return 0;
  if (t < P.over) return P.from * t + ((P.to - P.from) * t * t) / (2 * P.over);
  return P.from * P.over + ((P.to - P.from) * P.over) / 2 + P.to * (t - P.over);
}
/** Its pace at `t` (m/s). */
export const paceAt = (t) => HERD.pace.from + (HERD.pace.to - HERD.pace.from) * clamp(t / HERD.pace.over, 0, 1);
/** Beast `i` of the herd: { i, kind, s0, side (-1…1), f (its pace, as a share of the herd's), ph, rare (gilded: one in a few, further down the canyon) } — the first is the one one starts on. */
export function beastOf(c, i) {
  while (c.beasts.length <= i) {
    const R = c.beastRnd, n = c.beasts.length;
    let kind = OX;
    if (n > 0) { let pick = R() * KINDS.reduce((a, k, j) => a + (j === MAMMOTH && n < 6 ? 0 : k.share), 0); for (let j = 0; j < KINDS.length; j++) { const w = j === MAMMOTH && n < 6 ? 0 : KINDS[j].share; if (pick < w) { kind = j; break; } pick -= w; } }
    c.beastS = n === 0 ? 0 : c.beastS + 3.2 + R() * 3.8;
    // (side by side they keep apart: each takes the place across the canyon that is furthest from those just before it)
    c.beasts.push({ i: n, kind, s0: c.beastS, side: n === 0 ? 0 : clamp((((n * 0.6180339887) % 1) * 2 - 1) + (R() - 0.5) * 0.24, -1, 1), f: n === 0 ? 1 : FMIN + R() * (FMAX - FMIN), ph: R() * 6.28, rare: n > 0 && c.beastS > HERD.rare.from && hash(c.seed * 31 + n, 77) < HERD.rare.share });
  }
  return c.beasts[i];
}
/**
 * Where beast `b` is at `t` when nobody rides it: sets out.s, out.l. `left` (optional): { t, s, l } — it was ridden
 * and left there then; it runs on from that place and drifts back to its own line.
 */
export function beastAt(c, b, t, out = {}, left = null) {
  const s = left ? left.s + b.f * (runAt(t) - runAt(left.t)) : b.s0 + b.f * runAt(t), half = halfAt(c, s);
  let l = b.side * (half - 2.2) + 0.9 * Math.sin(t * 0.8 + b.ph);
  // (it goes round a rock: pushed aside as it comes up to it, back as it leaves it behind)
  for (const rock of rocksBetween(c, s - 11, s + 11, _near)) {
    const ds = Math.abs(rock.s - s), dl = l - rock.l, room = rock.r + 2.0;
    if (Math.abs(dl) < room) l += (dl >= 0 ? 1 : -1) * (room - Math.abs(dl)) * (1 - ds / 11) ** 2 * 1.6;
  }
  if (left) { const k = clamp((t - left.t) / 2.5, 0, 1); l = left.l + (l - left.l) * k * k * (3 - 2 * k); }
  out.s = s; out.l = clamp(l, -(half - 1.2), half - 1.2);
  return out;
}
const _near = [], _b = {};
/**
 * The numbers of the beasts that may be between s0 and s1 at `t`, were nobody riding: [first, last] (wider than it
 * need be: their paces differ, and the faster have come up through the slower).
 */
export function herdBetween(c, s0, s1, t) {
  const run = runAt(t), lo = s0 - 4 - FMAX * run, hi = s1 + 4 - FMIN * run;
  let i = Math.max(0, Math.floor(lo / 7.1));
  while (i > 0 && beastOf(c, i - 1).s0 >= lo) i--;
  while (beastOf(c, i).s0 < lo) i++;
  const a = i;
  while (beastOf(c, i).s0 <= hi) i++;
  return [a, i - 1];
}

// ---------------------------------------------------------------------------------- a run
/**
 * A run down the canyon of `seed`, `wait` seconds before it leaves: { canyon, clock, s, l (where one is), mode
 * ('ride' | 'air' | 'out'), on (the beast one rides: its number), mood (0…1: how much it has had of its rider;
 * over 1 it bucks), air (0…1 through a leap), up (m over a back), slow (s it is still slowed), left (where the
 * beasts one rode were left), smashed (the rocks a mammoth went through), over, why ('crash' | 'trampled'), time (ms),
 * rode (how many beasts), row (leaps of one's own landed in a row: being thrown ends it), kinds (those one has
 * ridden), tamed (the sorts one has tamed, a bit each: those one came with — `tamed` — and those of this run), tame
 * (0…1: how far the beast one rides is from being tamed — it stays 0 on a sort one has), gentle (the beast one
 * rides is of a sort one had tamed when one got on: it bears one longer), won (how many one tamed in this run) }. The score is `s`, in whole metres.
 */
export function startRun(seed, wait = 0, tamed = 0) {
  const canyon = makeCanyon(seed);
  beastOf(canyon, 0);
  return { tamed: tamed | 0, tame: 0, won: 0, gentle: !!((tamed >> OX) & 1), seed, canyon, clock: -wait, s: 0, l: 0, v: 0, mode: 'ride', on: 0, mood: 0, air: 0, airT: HERD.leap.time, high: HERD.leap.high, up: 0, slow: 0, was: -1, pressed: false, left: new Map(), smashed: new Set(), over: false, why: '', time: 0, rode: 1, row: 0, kinds: new Set([OX]) };
}
/** Where beast `i` is now in the run `st` — under its rider if it is the one ridden: sets out.s, out.l. */
export function placeOfBeast(st, i, out = {}) {
  if (st.mode === 'ride' && st.on === i) { out.s = st.s; out.l = st.l; return out; }
  return beastAt(st.canyon, beastOf(st.canyon, i), st.clock, out, st.left.get(i) || null);
}

function tick(st, dt, input, events) {
  if (st.over) return;
  const L = HERD, c = st.canyon;
  st.clock += dt;
  const t = st.clock;
  if (t < 0) return; // (the herd waits for the start, and its rider with it)
  st.time += dt * 1000;
  const steer = clamp(input.x || 0, -1, 1), jump = !!input.jump, pressed = jump && !st.pressed;
  st.pressed = jump;
  st.slow = Math.max(0, st.slow - dt);
  if (st.mode === 'ride') {
    const B = beastOf(c, st.on), K = KINDS[B.kind], half = halfAt(c, st.s) - K.r, sort = sortOf(B), known = (st.tamed >> sort) & 1;
    // (a sort one had tamed when one got on bears one longer; one that one has not is tamed by staying on it long enough)
    const calm = K.calm * (st.gentle ? L.tamed : 1);
    st.mood += dt / calm;
    const bucking = st.mood >= 1;
    if (bucking && st.mood - dt / calm < 1) events.push({ type: 'bucks', kind: K.id });
    if (!known) {
      st.tame += dt / (K.calm * L.tame);
      if (st.tame >= 1) { st.tame = 0; st.tamed |= 1 << sort; st.won++; events.push({ type: 'tamed', kind: K.id, rare: !!B.rare, sort }); }
    }
    st.v = paceAt(t) * K.ride * (st.slow > 0 ? 0.6 : 1);
    st.s += st.v * dt;
    // (a beast that has had enough throws itself about: it steers half as well, and lurches)
    st.l += (steer * K.turn * (bucking ? 0.5 : 1) + (bucking ? 3.4 * Math.sin(t * 9 + st.on) : 0)) * dt;
    if (Math.abs(st.l) > half) { st.l = clamp(st.l, -half, half); if (st.slow <= 0) events.push({ type: 'scrape' }); st.slow = L.scrape; }
    // a rock in the way: a mammoth goes through it, anything else stops dead
    for (const rock of rocksBetween(c, st.s - 4, st.s + 4, _near)) {
      if (st.smashed.has(rock.i) || Math.hypot(rock.s - st.s, rock.l - st.l) > rock.r + K.r * 0.7) continue;
      if (K.id === 'mammoth') { st.smashed.add(rock.i); events.push({ type: 'smash', rock: rock.i }); } else { st.over = true; st.why = 'crash'; st.mode = 'out'; events.push({ type: 'out', why: 'crash', s: Math.floor(st.s) }); return; }
    }
    const thrown = bucking && (st.mood - 1) * calm >= L.buck;
    if (pressed || thrown) {
      st.left.set(st.on, { t, s: st.s, l: st.l });
      // (those left long ago are far behind: forgotten — they are where the herd would have them again)
      if (st.left.size > 12) for (const [k, q] of st.left) if (q.s < st.s - 400) st.left.delete(k);
      // (a leap of one's own from a back that springs is longer, and higher)
      const spring = thrown ? 1 : K.spring || 1;
      st.was = st.on; st.mode = 'air'; st.air = 0; st.airT = (thrown ? L.leap.thrown : L.leap.time) * spring; st.high = L.leap.high * (spring > 1 ? 1.5 : 1); st.v += L.leap.more * (thrown ? 0.3 : 1);
      if (thrown) st.row = 0; else st.row++;
      events.push({ type: thrown ? 'thrown' : 'leap' });
    }
  } else if (st.mode === 'air') {
    st.air += dt / st.airT;
    st.s += st.v * dt;
    const half = halfAt(c, st.s) - 0.6;
    st.l = clamp(st.l + steer * L.leap.steer * dt, -half, half);
    st.up = 4 * st.high * st.air * (1 - st.air);
    // coming down: the back of a beast under one is a landing — the nearest within its reach
    if (st.air >= 0.62) {
      const done = st.air >= 1, [a, b] = herdBetween(c, st.s - 4, st.s + 4, t);
      let best = -1, bd = Infinity;
      for (let i = a; i <= b; i++) {
        if (i === st.was) continue;
        const p = placeOfBeast(st, i, _b), K = KINDS[beastOf(c, i).kind], ds = Math.abs(p.s - st.s) / K.reach[0], dl = Math.abs(p.l - st.l) / K.reach[1], d = Math.hypot(ds, dl);
        // (while still well up, only a back right under one catches one; at the end of the leap, anything within reach)
        if (d < (done ? 1 : 0.55) && d < bd) { bd = d; best = i; }
      }
      if (best >= 0) {
        const p = placeOfBeast(st, best, _b);
        const kind = beastOf(c, best).kind, fresh = !st.kinds.has(kind);
        st.mode = 'ride'; st.on = best; st.s = p.s; st.l = p.l; st.mood = 0; st.tame = 0; st.up = 0; st.air = 0; st.rode++;
        st.gentle = !!((st.tamed >> sortOf(beastOf(c, best))) & 1);
        st.left.delete(best); st.kinds.add(kind);
        events.push({ type: 'mount', beast: best, kind: KINDS[kind].id, fresh, row: st.row, rare: !!beastOf(c, best).rare, wild: !((st.tamed >> sortOf(beastOf(c, best))) & 1) });
      } else if (done) { st.over = true; st.why = 'trampled'; st.mode = 'out'; st.up = 0; st.row = 0; events.push({ type: 'out', why: 'trampled', s: Math.floor(st.s) }); }
    }
  }
}

/** How far a run has come, 0 to 1: the herd at its fastest (its music reads it). */
export const heatOf = (st) => clamp((st?.clock || 0) / HERD.pace.over, 0, 1);

/**
 * The back one is heading for: riding, the beast a leap begun now would bring one down on; in the air, the one under
 * where one comes down — if one does not steer. Returns { i (its number), s, l (where it will be then), d (how far
 * from its middle one comes down: under 1 is on its back), after (s) }, or null when no beast is anywhere near.
 * (What the picture marks; the player that plays by itself aims with the same.)
 */
export function aimOf(st, out = {}) {
  if (st.over || st.clock < 0) return null;
  const L = HERD, c = st.canyon, t = st.clock, riding = st.mode === 'ride';
  const K0 = KINDS[beastOf(c, st.on).kind], after = riding ? L.leap.time * (K0.spring || 1) : (1 - st.air) * st.airT, s1 = st.s + (riding ? st.v + L.leap.more : st.v) * after;
  const [a, b] = herdBetween(c, s1 - 9, s1 + 9, t + after);
  let best = null, bd = Infinity;
  for (let i = a; i <= b; i++) {
    if (riding ? i === st.on : i === st.was) continue;
    const p = beastAt(c, beastOf(c, i), t + after, _p, st.left.get(i) || null), K = KINDS[beastOf(c, i).kind];
    const d = Math.hypot((p.s - s1) / K.reach[0], (p.l - st.l) / K.reach[1]);
    if (d < bd) { bd = d; best = i; out.i = i; out.s = p.s; out.l = p.l; out.d = d; out.after = after; out.at = s1; }
  }
  return best === null ? null : out;
}

/**
 * Advances a run by `dt` seconds. `input`: { x (-1 left … 1 right), jump (held: a leap is asked when it goes down) }.
 * What happened is pushed to `events`: { type: 'bucks' | 'scrape' | 'smash' | 'leap' | 'thrown' | 'mount' | 'out', … }.
 */
export function stepRun(st, dt, input, events = []) {
  let left = Math.min(Math.max(dt, 0), 0.25);
  while (left > 1e-9 && !st.over) { const h = Math.min(left, 1 / 60); left -= h; tick(st, h, input, events); }
  return st;
}

// ---------------------------------------------------------------------------------- a player that plays by itself
const _p = {}, _rocks = [];
/**
 * What a rider who knows the herd would do now: sets input.x and input.jump. It keeps clear of the rocks ahead and
 * of the walls, lines itself up with a beast it can reach, and leaps when its own has had nearly enough — or, in
 * the air, steers for the back it means to land on.
 */
export function botInput(st, input) {
  input.x = 0; input.jump = false;
  if (st.over || st.clock < 0) return;
  const L = HERD, c = st.canyon, t = st.clock;
  /** The beast one would land nearest to, leaving now (or flying on): { i, s, l } at the time of landing, or null. */
  const target = (after, s1) => {
    const [a, b] = herdBetween(c, s1 - 9, s1 + 9, t + after);
    let best = null, bd = Infinity;
    for (let i = a; i <= b; i++) {
      if (i === st.on && st.mode === 'ride') continue;
      if (i === st.was && st.mode === 'air') continue;
      const p = beastAt(c, beastOf(c, i), t + after, _p, st.left.get(i) || null), K = KINDS[beastOf(c, i).kind];
      const ds = (p.s - s1) / K.reach[0], dl = (p.l - st.l) / (K.reach[1] + L.leap.steer * after * 0.8), d = Math.hypot(ds, dl);
      if (d < bd) { bd = d; best = { i, s: p.s, l: p.l, d, ds: Math.abs(ds) }; }
    }
    return best;
  };
  if (st.mode === 'air') {
    const rest = (1 - st.air) * st.airT, aim = target(rest, st.s + st.v * rest);
    if (aim) input.x = clamp((aim.l - st.l) / 0.6, -1, 1);
    return;
  }
  const K = KINDS[beastOf(c, st.on).kind], half = halfAt(c, st.s) - K.r, T = L.leap.time * (K.spring || 1);
  // the rocks ahead: steer for the side with more room (a mammoth does not care)
  let want = clamp(-st.l / 4, -0.5, 0.5);
  const aim = target(T, st.s + (st.v + L.leap.more) * T);
  if (aim) want = clamp((aim.l - st.l) / 1.5, -1, 1);
  if (K.id !== 'mammoth') for (const rock of rocksBetween(c, st.s, st.s + st.v * 1.4, _rocks)) {
    if (st.smashed.has(rock.i)) continue;
    const dl = st.l - rock.l, room = rock.r + K.r + 0.8;
    // (round it on the side one is already on — unless the wall is too near on that side)
    if (Math.abs(dl) < room) { let side = dl >= 0 ? 1 : -1; if (Math.abs(rock.l + side * room) > half) side = -side; want = side; break; }
  }
  input.x = want;
  // leap when a back is within reach where one would land — at once if the beast has had nearly enough, sooner or later otherwise
  if (aim && aim.ds < 0.8 && Math.abs(aim.l - st.l) < KINDS[beastOf(c, aim.i).kind].reach[1] + L.leap.steer * T * 0.7 && (st.mood > 0.55 || KINDS[beastOf(c, aim.i).kind].ride > K.ride)) input.jump = !st.pressed;
}
