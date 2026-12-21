// Up the Tall Tree: a tree as tall as a tower stands alone on an islet, and those who live on it help one up — a
// giraffe lifts one on its head to the first branches, toucans carry one across, a sloth goes up and down its vine,
// a monkey throws one higher, a snake stretched between two twigs is a step for as long as it holds. One climbs
// round the trunk, from back to back and from branch to branch, to the nest at the top; a fall stops on the shelf
// below. Its rules, without a renderer: the game, its checks and the player that plays by itself read them.
//
// Places: one climbs on a ring round the trunk — `u`, metres along that ring (it comes round: 0 … ROUND), and `y`,
// metres over the ground. Time: seconds from the start of the run; whatever moves is where it is by that clock
// alone, and the tree is made from the seed of the run: all who leave with one start climb the same tree.

export const TREE = {
  name: 'Up the Tall Tree',
  at: { x: -1850, z: -700 }, // the foot of the tree: an islet out at sea, north-west of the island, where nothing of the fair is (and within the 2 km the relay carries of where a visitor is)
  ground: 2.2, // m over the sea: the sand of the islet
  ring: 11, // m from the middle of the trunk: where one climbs
  top: 54, // m over the ground: the nest
  floors: [0, 18, 36], // the ground, and the shelves that run all the way round the trunk: a fall stops on the one below
  gate: { x: -267, z: 9.5, yaw: -1.75 }, // where one asks to play: the south-west corner of the west meadow, the third arch of the row — the nearest to the cliff
  every: 20, // s: a start leaves every so often, on the clock everybody shares
  step: 1 / 120,
  limit: 600, // s: a climb is called off after that
  run: 6.4, accel: 46, air: 26, // m/s along the ring; how quickly one gets there on a perch, in the air
  jump: 10.9, gravity: 25, cut: 0.45, fall: 21, coyote: 0.1, // a jump (2.4 m high held, a fifth of that tapped); the fastest one falls; s one may still jump after a perch is gone
  body: 0.35, // m: half the width of a robot
  toss: 15.5, // m/s: what a monkey throws one up with (4.8 m)
  sting: 0.55, // s one is helpless after a sting
};
export const ROUND = 2 * Math.PI * TREE.ring;
export const BRANCH = 0, TOUCAN = 1, MONKEY = 2, SNAKE = 3, SLOTH = 4, GIRAFFE = 5, SHELF = 6;
export const KINDS = ['branch', 'toucan', 'monkey', 'snake', 'sloth', 'giraffe', 'shelf'];
const TAU = Math.PI * 2;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rng32 = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** A place on the ring, brought back between 0 and ROUND. */
export const wrap = (u) => ((u % ROUND) + ROUND) % ROUND;
/** How far along the ring from `b` to `a`, the short way round (m, signed). */
export const along = (a, b) => { const d = wrap(a - b); return d > ROUND / 2 ? d - ROUND : d; };

// ---------------------------------------------------------------------------------- the tree
/**
 * The tree of a run: { seed, perches: [{ i, kind, u, y, w (half its width), a, T, ph (how far it moves, how long a
 * round of it takes, where in it it starts), path, k (which of the two ways up it is on, and its place on it) }],
 * paths: [[…], […]] (the two ways up: the numbers of their perches, from the foot), bees: [{ u, y, a, T, ph }] }.
 * The shelves and the nest are perches too (kind SHELF: all the way round).
 */
export function makeTree(seed) {
  const R = rng32((Math.imul(seed | 0, 0x9E3779B1) ^ 0x2545f491) >>> 0), L = TREE;
  const perches = [], paths = [[], []], bees = [];
  const add = (p) => { p.i = perches.length; perches.push(p); return p; };
  for (const y of [...L.floors, L.top]) add({ kind: SHELF, u: 0, y, w: Infinity, a: 0, T: 1, ph: 0, path: -1, k: -1 });
  const crowded = (u, y) => perches.some((q) => q.kind !== SHELF && Math.abs(along(q.u, u)) < 3.0 && Math.abs(q.y - y) < 1.3);
  const first = R() * ROUND;
  for (let path = 0; path < 2; path++) {
    let dir = path ? -1 : 1;
    L.floors.forEach((floor, section) => {
      const top = section + 1 < L.floors.length ? L.floors[section + 1] : L.top;
      // where this way up leaves the shelf: the two ways are half a round apart, and a third of a round on at each shelf
      let prev = { kind: SHELF, u: wrap(first + path * ROUND / 2 + section * ROUND / 3 * (path ? -1 : 1)), y: floor, a: 0 };
      for (let step = 0; step < 40; step++) {
        // how high the next perch may be over this one, and how far along: by what one stands on
        const from = prev.kind;
        let dy = from === MONKEY ? 3.4 + R() * 0.9 : from === SLOTH ? 1.6 + R() * 0.7 : from === GIRAFFE ? 2.1 + R() * 0.6 : 1.4 + R() * 0.6;
        const span = from === MONKEY ? [0.8, 2.6] : [2.5, 4.2];
        const du = span[0] + R() * (span[1] - span[0]);
        if (R() < 0.12) dir = -dir;
        let y = prev.y + dy;
        // the last perch under a shelf (or the nest) is one jump under it
        if (y > top - 1.4) { if (prev.y >= top - 2.05 && prev.kind !== SHELF) break; y = top - 1.5 - R() * 0.5; if (y - prev.y > dy + 0.2) y = prev.y + dy; }
        // which kind: at the foot, a giraffe; then branches, and more and more of the others as one goes up
        let kind = BRANCH;
        if (section === 0 && step === 0) kind = GIRAFFE;
        else if (from === BRANCH || from === SHELF) {
          // (a helper is always between two branches — or over a shelf —: one thing to time at a time)
          const pick = R(), hard = 0.5 + 0.12 * section;
          if (pick < hard) kind = [TOUCAN, SNAKE, SLOTH, MONKEY][Math.floor(R() * 4)];
          if (kind === MONKEY && y + 3.4 > top - 1.4) kind = BRANCH; // (nothing to be thrown to)
        }
        let u = wrap(prev.u + dir * du);
        if (crowded(u, y)) {
          // (another perch is in the way: somewhere else within the same jump — nearer, further, or the other way)
          for (const [d2, far] of [[dir, span[0] + 0.1], [dir, span[1] - 0.1], [-dir, du], [-dir, span[0] + 0.1], [-dir, span[1] - 0.1]]) { const q = wrap(prev.u + d2 * far); if (!crowded(q, y)) { u = q; dir = d2; break; } }
        }
        const p = { kind, u, y, w: kind === BRANCH ? 1.15 + R() * 0.6 : kind === TOUCAN ? 1.0 : kind === MONKEY ? 0.9 : kind === SNAKE ? 1.4 : kind === SLOTH ? 1.0 : 1.05, a: 0, T: 1, ph: R(), path, k: paths[path].length };
        if (kind === GIRAFFE) { p.y = 3.3; p.a = 1.35; p.T = 5.2; } // (its head goes from 1.95 m, a jump from the sand, to 4.65 m)
        else if (kind === TOUCAN) { p.a = 1.7 + R() * 0.8; p.T = 3.8 + R() * 1.4; }
        else if (kind === SLOTH) { p.a = 1.0 + R() * 0.35; p.T = 4.2 + R() * 1.4; }
        else if (kind === SNAKE) p.T = 3.6;
        add(p); paths[path].push(p.i);
        // (bees, here and there, between two perches: they go to and fro across the way)
        if (step > 1 && R() < 0.2 + 0.06 * section && prev.kind !== MONKEY) bees.push({ u: wrap(prev.u + dir * du * 0.5), y: (prev.y + p.y) / 2 + 1.7, a: 1.6 + R() * 0.9, T: 3 + R() * 1.5, ph: R() });
        prev = p;
      }
    });
  }
  return { seed, perches, paths, bees };
}

/**
 * Where a perch is at `t`: sets out.u, out.y (its top), out.on (may one stand on it now? — a snake is a step only
 * while it is stretched out), out.vu, out.vy (how it moves, m/s).
 */
export function perchAt(p, t, out = {}) {
  const a = TAU * (t / p.T + p.ph);
  out.u = p.u; out.y = p.y; out.on = true; out.vu = 0; out.vy = 0;
  if (p.kind === TOUCAN) { out.u = wrap(p.u + p.a * Math.sin(a)); out.vu = (p.a * TAU / p.T) * Math.cos(a); }
  else if (p.kind === SLOTH || p.kind === GIRAFFE) { out.y = p.y + p.a * Math.sin(a); out.vy = (p.a * TAU / p.T) * Math.cos(a); }
  else if (p.kind === SNAKE) out.on = ((t / p.T + p.ph) % 1 + 1) % 1 < 0.64;
  return out;
}
/** Where a bee is at `t`: sets out.u, out.y. */
export function beeAt(b, t, out = {}) { out.u = wrap(b.u + b.a * Math.sin(TAU * (t / b.T + b.ph))); out.y = b.y + 0.25 * Math.sin(TAU * (t / (b.T * 0.37) + b.ph)); return out; }

// ---------------------------------------------------------------------------------- a climb
/**
 * A climb of the tree of `seed`, `wait` seconds before it leaves: { tree, clock, u, y (where one's feet are), vu,
 * vy, on (the perch one stands on: its number; -1 in the air), face (1: the way `u` grows; -1), stun (s still
 * helpless), high (the highest one has stood), falls, over, won, time (ms) }. The score is the time to the nest.
 */
export function startRun(seed, wait = 0, u = 0) {
  const tree = makeTree(seed);
  return { seed, tree, clock: -wait, u: wrap(u), y: 0, vu: 0, vy: 0, on: 0, from: 0, face: 1, coyote: 0, held: false, own: false, aim: -1, stun: 0, high: 0, falls: 0, over: false, won: false, time: 0 };
}

const _p = {}, _q = {}, _b = {};
function tick(st, dt, input, events) {
  if (st.over) return;
  const L = TREE, tree = st.tree, t0 = st.clock;
  st.clock += dt;
  const t = st.clock, gone = t >= 0;
  if (gone) { st.time += dt * 1000; if (st.time > L.limit * 1000) { st.over = true; events.push({ type: 'late' }); return; } }
  st.stun = Math.max(0, st.stun - dt);
  const ix = st.stun > 0 ? 0 : clamp(input.x || 0, -1, 1), jump = !!input.jump && st.stun <= 0, pressed = jump && !st.held;
  st.held = !!input.jump;
  // ---- what one stands on carries one; it may be gone from under one
  let ground = st.on >= 0;
  if (ground) {
    const p = tree.perches[st.on], now = perchAt(p, t, _p);
    if (!now.on) { ground = false; st.on = -1; st.coyote = L.coyote; events.push({ type: 'gone' }); }
    else if (p.kind !== SHELF) {
      const was = perchAt(p, t0, _q);
      st.u = wrap(st.u + along(now.u, was.u)); st.y = now.y;
      if (Math.abs(along(st.u, now.u)) > p.w + L.body * 0.6) { ground = false; st.on = -1; st.coyote = L.coyote; st.vy = Math.min(0, now.vy); }
    }
  }
  // ---- along the ring
  const want = ix * L.run, rate = (ground ? L.accel : L.air) * dt;
  if (st.stun <= 0) st.vu += clamp(want - st.vu, -rate, rate);
  if (ix) st.face = ix > 0 ? 1 : -1;
  // ---- a jump: from a perch, or a moment after it is gone; cut short when the key is let go
  if (!ground) st.coyote = Math.max(0, st.coyote - dt);
  // (before the start one may walk about the foot of the tree, and nobody leaves the ground)
  if (pressed && (ground || st.coyote > 0) && gone) { st.vy = L.jump; ground = false; st.on = -1; st.coyote = 0; st.own = true; events.push({ type: 'jump' }); }
  // (a jump of one's own is cut short when the key is let go; what a monkey throws is not)
  if (!ground && st.own && st.vy > L.jump * L.cut && !input.jump) st.vy = L.jump * L.cut;
  st.u = wrap(st.u + st.vu * dt);
  if (!ground) {
    const y0 = st.y;
    st.vy = Math.max(-L.fall, st.vy - L.gravity * dt);
    st.y += st.vy * dt;
    // ---- coming down onto a perch: one's feet were over its top, and are not any more
    if (st.vy <= 0) {
      let best = null, by = -Infinity;
      for (const p of tree.perches) {
        if (p.y - Math.abs(p.a) > y0 + 0.5 || p.y + Math.abs(p.a) < st.y - 0.5) continue;
        const now = perchAt(p, t, _p);
        if (!now.on) continue;
        const was = p.a ? perchAt(p, t0, _q).y : now.y;
        if (y0 >= was - 0.03 && st.y <= now.y && (p.kind === SHELF || Math.abs(along(st.u, now.u)) <= p.w + L.body * 0.6) && now.y > by) { by = now.y; best = p; }
      }
      if (best) {
        st.y = by; st.on = best.i; st.from = best.i; st.vy = 0;
        const drop = st.high - by;
        if (drop > 4.5 && best.kind === SHELF) { st.falls++; events.push({ type: 'fell', drop }); st.high = by; }
        st.high = Math.max(st.high, by);
        events.push({ type: 'land', kind: best.kind, perch: best.i });
        if (best.kind === MONKEY) { st.on = -1; st.vy = L.toss; st.vu *= 0.4; st.own = false; events.push({ type: 'toss', perch: best.i }); }
        else if (best.kind === SHELF && best.y >= L.top) { st.over = true; st.won = true; events.push({ type: 'top', time: Math.round(st.time) }); return; }
      }
    }
  } else st.vy = 0;
  // ---- the bees
  if (st.stun <= 0) for (const b of tree.bees) {
    if (Math.abs(b.y - st.y - 0.9) > 1.6) continue;
    const at = beeAt(b, t, _b), d = along(st.u, at.u);
    if (Math.hypot(d, at.y - (st.y + 0.9)) < 0.85) {
      // (on a perch one is only helpless for a moment; in the air one is pushed back as well, and loses one's rise)
      st.stun = L.sting;
      if (st.on >= 0) st.vu = 0; else { st.vu = (d >= 0 ? 1 : -1) * 3.5; st.vy = Math.min(st.vy, -2); }
      events.push({ type: 'stung' });
      break;
    }
  }
}

/**
 * Advances a climb by `dt` seconds. `input`: { x (-1 … 1: against, or along, the way `u` grows), jump (held) }.
 * What happened is pushed to `events`: { type: 'jump' | 'land' | 'toss' | 'gone' | 'fell' | 'stung' | 'top' | 'late', … }.
 */
export function stepRun(st, dt, input, events = []) {
  let left = Math.min(Math.max(dt, 0), 0.25);
  while (left > 1e-9 && !st.over) { const h = Math.min(left, 1 / 120); left -= h; tick(st, h, input, events); }
  return st;
}

// ---------------------------------------------------------------------------------- a player that plays by itself
const _t = {}, _n = {}, _w = {};
/** How long a jump takes to come down onto something `dy` higher (s) — NaN when it is too high. */
export const airTime = (dy, v = TREE.jump) => (v + Math.sqrt(v * v - 2 * TREE.gravity * dy)) / TREE.gravity;
/**
 * Would one land on perch `aim`, leaving now with the speed `vy` and steering for it all the way? The jump is tried
 * out ahead, by the rules above: the perch moves meanwhile, a snake must stay stretched out a while after, a bee
 * in the way spoils it.
 */
function lands(st, aim, vy) {
  const L = TREE, dt = 1 / 60, tree = st.tree;
  let u = st.u, y = st.y, vu = st.vu, time = st.clock;
  for (let k = 0; k < 110; k++) {
    const at = perchAt(aim, time, _w), want = aim.kind === SHELF ? 0 : clamp(along(at.u, u) / 0.5, -1, 1) * L.run, wasY = at.y, y0 = y;
    vu += clamp(want - vu, -L.air * dt, L.air * dt);
    vy = Math.max(-L.fall, vy - L.gravity * dt);
    y += vy * dt; u = wrap(u + vu * dt); time += dt;
    for (const b of tree.bees) { if (Math.abs(b.y - y - 0.9) > 1.6) continue; const q = beeAt(b, time, _b); if (Math.hypot(along(u, q.u), q.y - (y + 0.9)) < 1.05) return false; }
    if (vy <= 0) {
      const now = perchAt(aim, time, _w);
      if (y0 >= wasY - 0.03 && y <= now.y) return now.on && (aim.kind === SHELF || Math.abs(along(u, now.u)) <= aim.w - 0.1) && (aim.kind !== SNAKE || perchAt(aim, time + 1.2, _n).on);
      if (y < now.y - 0.6) return false;
    }
  }
  return false;
}

/**
 * What a climber who knows the tree would do now: sets input.x and input.jump. It follows one of the two ways up —
 * the nearer, from whatever shelf it stands on —: goes to the end of its perch nearest the next one, tries the jump
 * out in its head, and makes it when it would land; in the air it steers for the perch it means to land on.
 */
export function botInput(st, input) {
  input.x = 0; input.jump = false;
  if (st.over || st.clock < 0) return;
  const L = TREE, tree = st.tree, t = st.clock, P = tree.perches;
  // ---- the perch to make for: the one after the one stood on, on its way up — or the shelf over it, if that comes
  // first; from a shelf, the first perch over it of the nearer of the two ways. (Thrown up by a monkey, one is in
  // the air already: the perch after the monkey.)
  const base = st.on >= 0 ? st.on : st.own ? -1 : st.from;
  if (base >= 0 && (st.on >= 0 || P[base].kind === MONKEY)) {
    const p = P[base], over = P.filter((q) => q.kind === SHELF && q.y > p.y + 0.5).sort((x, y) => x.y - y.y)[0];
    if (p.kind === SHELF) {
      let best = -1, bd = Infinity;
      for (const way of tree.paths) { const i = way.find((j) => P[j].y > p.y + 0.5); if (i !== undefined && (!over || P[i].y < over.y)) { const d = Math.abs(along(P[i].u, st.u)); if (d < bd) { bd = d; best = i; } } }
      st.aim = best;
    } else {
      const next = p.path >= 0 ? tree.paths[p.path][p.k + 1] : undefined;
      st.aim = next !== undefined && P[next].y > p.y && (!over || P[next].y < over.y) ? next : over ? over.i : -1;
    }
  }
  const aim = P[st.aim];
  if (!aim) return;
  const to = perchAt(aim, t, _t);
  if (st.on < 0) {
    // in the air: for the perch, the jump held while one still rises
    input.jump = st.vy > 0;
    if (aim.kind !== SHELF) input.x = clamp(along(to.u, st.u) / 0.5, -1, 1);
    return;
  }
  // on a perch: the jump, if it would land
  if (lands(st, aim, L.jump)) { input.jump = !st.held; if (aim.kind !== SHELF) input.x = clamp(along(to.u, st.u) / 0.5, -1, 1); return; }
  if (aim.kind === SHELF) return;
  // not yet: to the end of what one stands on that is nearest it (a shelf has no end: to a jump's length from it) —
  // and never so fast that one could not stop before the end
  const p = P[st.on], here = perchAt(p, t, _n), off = along(st.u, here.u), d = along(to.u, st.u), dir = d >= 0 ? 1 : -1;
  const edge = p.kind === SHELF ? Infinity : p.w - 0.3, stop = (st.vu * st.vu) / (2 * L.accel), way = st.vu >= 0 ? 1 : -1;
  if (way * off + stop > edge) { input.x = -way; return; }
  if (Math.abs(d) > (p.kind === SHELF ? 2.2 : 0.4) && dir * off + 0.3 < edge) input.x = dir * (Math.abs(d) > 3 || p.kind !== SHELF ? 1 : 0.5);
}
