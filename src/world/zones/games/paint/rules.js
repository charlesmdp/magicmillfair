// Wet Paint: paintball in two or three teams, on a meadow of the valley — the sloping one north of the golf —,
// among things of the oasis: trees and bushes, overturned quads, sheets of corrugated iron on their stakes, drums,
// crates, tyres, and a container on its side in the middle. (The first one was played in a round yard of its own
// far out at sea; the owner, having played it: "it must be played on our terrain, and have many more things of our
// world".) A match every three minutes, on the clock everybody shares: whoever comes during one walks into it, on
// the team that has the fewest. Even matches are played by two teams, odd ones by three; the field is always the
// same — it stands in the valley for all to see —, six parts alike round its middle, so that every team has the
// same cover wherever its base is. A team is three: paint-bots make up the number. One runs on foot, aims where
// one looks, and a ball of paint flies in a slight arc; who is hit is out for a few seconds and comes back at their
// base. Cover stops balls — the low pieces only the low ones. Twelve balls, then one reloads.
//
// What is the same on every page: the field, and the paint-bots — where each walks is a function of the match and
// of the clock, nothing else, and so is their own fight (which of them fires at which, and whether it hits). What
// each page decides for itself: whether a ball hit its own robot (the page of who is hit says so), and whether its
// own balls hit a bot (it says so too). Without a renderer: the game, its checks and the player that plays by
// itself read the same rules; the ground is given to them (a height for a place of the world).

export const PAINT = {
  name: 'Wet Paint',
  at: { x: -186, z: -112 }, // the middle of the field: the sloping meadow north of the golf
  gate: { x: -186, z: -80.4, yaw: Math.PI }, // where one asks to play: just outside its rope, on the south side, looking at the field
  radius: 27, // m: the field, to its rope
  round: 180, play: 156, // s: a match every so often; how long it is played (the rest: who won, and a breath)
  short: 30, // s: with less of a match left than that, whoever comes waits on the field for the next
  size: 3, // a team: so many, bots making up the number
  run: 5.6, accel: 28, // m/s, m/s²: on foot
  body: 0.42, tall: 1.8, chest: 1.2, // a robot as a ball meets it: so wide, so tall; where one aims at it
  ball: { speed: 42, gravity: 4, life: 2.4, r: 0.08, every: 0.34, step: 0.3 }, // a ball of paint; `every`: s between two of one's own
  clip: 12, reload: 1.3, // balls before one reloads, and how long that takes (s)
  out: 4, shield: 2, // s out after a hit; s after coming back during which balls do nothing
  bot: { speed: 3.3, wait: 2.6, sight: 24, every: 1.7, miss: 0.05, slot: 1.6, aim: 0.11 }, // a paint-bot: how it walks, how far it sees, how often and how well it fires at a player; its fight with the other bots: a shot each `slot` s, a hit that often at the most
  kind: 7, // the relay's "kind" of what this game tells (Presence.sendThing)
};
/** The teams, in the order of their numbers. */
export const TEAMS = [
  { name: 'Red', tone: [1.15, 0.2, 0.16] },
  { name: 'Blue', tone: [0.18, 0.46, 1.2] },
  { name: 'Yellow', tone: [1.2, 0.92, 0.12] },
];
/**
 * What stands on the field, by its kind: `r` how wide a ball and a robot meet it (m, a circle), `h` how tall — under
 * a metre and a half a piece is low: it hides nobody, and stops only the balls that fly low —; `n` circles in a row,
 * `gap` apart, for what is long (a sheet, the container).
 */
export const KINDS = {
  tree: { r: 0.42, h: 7 }, // its trunk: thin, and nobody shoots through it
  bush: { r: 1.05, h: 1.05 },
  quad: { r: 1.1, h: 1.15 }, // a quad on its side
  sheet: { r: 0.55, h: 1.9, n: 3, gap: 0.95 }, // a sheet of corrugated iron on two stakes
  drums: { r: 0.66, h: 1.8 }, // drums, one on the other
  crates: { r: 0.92, h: 1.85 },
  tyres: { r: 0.74, h: 0.9 },
  box: { r: 1.3, h: 2.5, n: 3, gap: 2 }, // the container in the middle
};
const SECTOR = ['tree', 'sheet', 'quad', 'drums', 'bush', 'tree', 'crates', 'tyres']; // what stands in each sixth of the field

const TAU = Math.PI * 2;
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hash = (a, b) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; };

/** How many teams play match `n`: two in the even ones, three in the odd ones. */
export const teamsOf = (n) => (n % 2 ? 3 : 2);
/** The match that is on at the moment `now` (s, the clock everybody shares): { n, teams, t (s into it), playing, left (s of play left) }. */
export function matchAt(now) {
  const n = Math.floor(now / PAINT.round), t = now - n * PAINT.round;
  return { n, teams: teamsOf(n), t, playing: t < PAINT.play, left: Math.max(0, PAINT.play - t) };
}

const BASE = 22, BASE_TURN = TAU / 6; // how far from the middle a base is; the angle of the first (the others follow, a turn shared between the teams): across the slope, so that two teams stand as high as each other
/** Where the three of a team come back, for a base at the angle `a` round the middle: [[x, z] × 3]. */
const spotsAt = (a) => [-1, 0, 1].map((s) => [Math.cos(a) * BASE - Math.sin(a) * s * 2.4, Math.sin(a) * BASE + Math.cos(a) * s * 2.4]);

/**
 * The way a robot walks from `p` to `q` ([x, z]) without going through what stands between them: where the straight
 * line would cross a piece of cover, a point beside it is gone round — [p, …, q].
 */
function wayRound(covers, p, q, depth = 0) {
  const dx = q[0] - p[0], dz = q[1] - p[1], l2 = dx * dx + dz * dz;
  if (depth > 5 || l2 < 1e-9) return [p, q];
  let hit = null, first = 2;
  for (const c of covers) {
    const t = ((c.x - p[0]) * dx + (c.z - p[1]) * dz) / l2;
    if (t <= 0.02 || t >= 0.98 || t >= first) continue;
    const nx = p[0] + dx * t, nz = p[1] + dz * t, need = c.r + PAINT.body + 0.12;
    if (Math.hypot(nx - c.x, nz - c.z) < need) { first = t; hit = { c, nx, nz, need }; }
  }
  if (!hit) return [p, q];
  // (round it on the side the line already leans to)
  let ox = hit.nx - hit.c.x, oz = hit.nz - hit.c.z;
  const ol = Math.hypot(ox, oz), l = Math.sqrt(l2);
  if (ol < 1e-6) { ox = -dz / l; oz = dx / l; } else { ox /= ol; oz /= ol; }
  const w = [hit.c.x + ox * (hit.need + 0.35), hit.c.z + oz * (hit.need + 0.35)];
  return [...wayRound(covers, p, w, depth + 1), ...wayRound(covers, w, q, depth + 1).slice(1)];
}

let laid = null; // (the cover is laid out once: it never changes)
/**
 * What stands on the field: [{ x, z (m from its middle), r, h, kind, turn (the way it faces), piece (its number),
 * part (which of its circles) }] — the container first, then six parts alike, a sixth of a turn apart. Never by a
 * base; a robot always passes between two pieces, and between a piece and the rope.
 */
export function coverOf() {
  if (laid) return laid;
  const R = rng(20261223), covers = [], sixth = TAU / 6;
  const circles = (kind, x, z, turn) => { const K = KINDS[kind], n = K.n || 1, out = []; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * (K.gap || 0); out.push([x + Math.cos(turn) * o, z + Math.sin(turn) * o]); } return out; };
  let piece = 0;
  const put = (kind, x, z, turn) => { circles(kind, x, z, turn).forEach(([cx, cz], part) => covers.push({ x: cx, z: cz, r: KINDS[kind].r, h: KINDS[kind].h, kind, turn, piece, part })); piece++; };
  put('box', 0, 0, 0.5);
  for (const kind of SECTOR) {
    const K = KINDS[kind];
    for (let tries = 0; tries < 600; tries++) {
      const a = (R() - 0.5) * sixth * 0.94, d = 5.6 + R() * 18.6, turn = R() * TAU;
      const copies = [];
      for (let k = 0; k < 6; k++) copies.push(circles(kind, Math.cos(k * sixth + a) * d, Math.sin(k * sixth + a) * d, turn + k * sixth));
      let ok = true;
      for (let k = 0; k < 6 && ok; k++) for (const [cx, cz] of copies[k]) {
        if (Math.hypot(cx, cz) + K.r > PAINT.radius - 1.9) ok = false;
        for (const [sx, sz] of spotsAt(k * sixth)) if (Math.hypot(cx - sx, cz - sz) < K.r + 3.6) ok = false;
        for (const o of covers) if (Math.hypot(cx - o.x, cz - o.z) < K.r + o.r + 1.7) ok = false;
        for (let q = 0; q < 6; q++) if (q !== k) for (const [ox, oz] of copies[q]) if (Math.hypot(cx - ox, cz - oz) < 2 * K.r + 1.7) ok = false;
        if (!ok) break;
      }
      if (!ok) continue;
      for (let k = 0; k < 6; k++) put(kind, Math.cos(k * sixth + a) * d, Math.sin(k * sixth + a) * d, turn + k * sixth);
      break;
    }
  }
  return (laid = covers);
}

/**
 * The field of match `n`, on the ground `ground` ((x, z) of the world → metres above the sea; flat when none is
 * given): { n, teams, h(x, z) (the ground, m from the middle of the field), covers (see coverOf — each with `y`, the
 * ground under it), bases: [{ x, z, a }], spots (team → slot → [x, z]: where each of a team comes back), routes
 * (team → bot → { legs, loop }) }.
 */
export function makeYard(n, ground = null) {
  const teams = teamsOf(n), sector = TAU / teams;
  const h = ground ? (x, z) => ground(PAINT.at.x + x, PAINT.at.z + z) : () => 0;
  const covers = coverOf().map((c) => ({ ...c, y: h(c.x, c.z) }));
  const bases = [], spots = [];
  for (let k = 0; k < teams; k++) { const a = BASE_TURN + k * sector; bases.push({ x: Math.cos(a) * BASE, z: Math.sin(a) * BASE, a }); spots.push(spotsAt(a)); }
  const yard = { n, teams, h, covers, bases, spots, routes: [] };
  // (what a walk goes round: each piece as one round — a sheet and the container as wide as they are long)
  const rounds = [], seen = new Set();
  for (const c of covers) {
    if (seen.has(c.piece)) continue;
    seen.add(c.piece);
    const K = KINDS[c.kind], n = K.n || 1, mid = covers.find((o) => o.piece === c.piece && o.part === Math.floor(n / 2));
    rounds.push({ x: mid.x, z: mid.z, r: K.r + ((n - 1) * (K.gap || 0)) / 2 });
  }
  // ---- where the paint-bots walk: from their spot to the back of a tall piece of cover on the way to the middle,
  // on to one further, then to one past the middle — where the others come from — and back
  for (let k = 0; k < teams; k++) {
    const b0 = bases[k], bl = Math.hypot(b0.x, b0.z);
    const ahead = covers.filter((c) => { if (c.h <= 1.5 || c.part !== 0 || c.kind === 'box') return false; const dx = c.x - b0.x, dz = c.z - b0.z, d = Math.hypot(dx, dz); return d > 3 && d < 31 && (dx * -b0.x + dz * -b0.z) / (d * bl) > 0.62; })
      .sort((p, q) => Math.hypot(p.x - b0.x, p.z - b0.z) - Math.hypot(q.x - b0.x, q.z - b0.z));
    const post = (c) => { const dx = b0.x - c.x, dz = b0.z - c.z, l = Math.hypot(dx, dz) || 1; return [c.x + (dx / l) * (c.r + 0.9), c.z + (dz / l) * (c.r + 0.9)]; };
    const routes = [];
    for (let b = 0; b < PAINT.size; b++) {
      const m = ahead.length, picks = m ? [ahead[b % m], ahead[Math.min(m - 1, Math.floor(m / 2) + b)], ahead[Math.max(0, m - 1 - b)]].filter((c, i, all) => all.indexOf(c) === i) : [];
      const pts = [spots[k][b], ...picks.map(post)], path = [...pts, ...pts.slice(1, -1).reverse()];
      const legs = [];
      let at = 0;
      for (let i = 0; i < path.length; i++) {
        const p = path[i], q = path[(i + 1) % path.length], way = wayRound(rounds, p, q), far = [0], wait = i === 0 ? 0.6 : PAINT.bot.wait;
        for (let w = 1; w < way.length; w++) far.push(far[w - 1] + Math.hypot(way[w][0] - way[w - 1][0], way[w][1] - way[w - 1][1]));
        const len = far[far.length - 1];
        legs.push({ p, q, way, far, t0: at, wait, walk: len / PAINT.bot.speed });
        at += wait + len / PAINT.bot.speed;
      }
      routes.push({ legs, loop: at || 1 });
    }
    yard.routes.push(routes);
  }
  return yard;
}

/** Keeps a robot out of the cover and inside the rope: where (x, z) may be → [x, z]. */
export function keepOut(yard, x, z, body = PAINT.body) {
  for (let pass = 0; pass < 2; pass++) {
    for (const c of yard.covers) {
      const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), min = c.r + body;
      if (d < min) { if (d < 1e-6) { x = c.x + min; } else { x = c.x + (dx / d) * min; z = c.z + (dz / d) * min; } }
    }
    const d = Math.hypot(x, z), max = PAINT.radius - body - 0.3;
    if (d > max) { x *= max / d; z *= max / d; }
  }
  return [x, z];
}

/** One step of somebody on foot: `st` { x, z, vx, vz } towards the way (mx, mz) (a length of 1 at the most). */
export function stepWalk(st, dt, mx, mz, yard) {
  const l = Math.hypot(mx, mz), k = l > 1 ? 1 / l : 1, wx = mx * k * PAINT.run, wz = mz * k * PAINT.run;
  const ax = wx - st.vx, az = wz - st.vz, al = Math.hypot(ax, az), most = PAINT.accel * dt;
  if (al <= most) { st.vx = wx; st.vz = wz; } else { st.vx += (ax / al) * most; st.vz += (az / al) * most; }
  const [x, z] = keepOut(yard, st.x + st.vx * dt, st.z + st.vz * dt);
  // (what a piece of cover stopped is not kept as speed — and being put out of one is not a leap)
  if (dt > 0) { st.vx = (x - st.x) / dt; st.vz = (z - st.z) / dt; const v = Math.hypot(st.vx, st.vz); if (v > PAINT.run) { st.vx *= PAINT.run / v; st.vz *= PAINT.run / v; } }
  st.x = x; st.z = z;
  return st;
}

/** Where paint-bot `b` of team `k` is, `t` seconds into the match: { x, z, yaw (the way it faces), still }. The same on every page. */
export function botAt(yard, k, b, t) {
  const route = yard.routes[k][b], u = ((t + b * 3.7 + k * 1.9) % route.loop + route.loop) % route.loop;
  let leg = route.legs[route.legs.length - 1];
  for (const l of route.legs) if (u >= l.t0) leg = l; else break;
  const s = u - leg.t0 - leg.wait, f = s <= 0 ? 0 : Math.min(1, s / Math.max(1e-6, leg.walk));
  // (along its way round what stands between the two ends of the leg)
  const far = leg.far, d = f * far[far.length - 1];
  let w = 1;
  while (w < far.length - 1 && far[w] < d) w++;
  const p0 = leg.way[w - 1], p1 = leg.way[w], span = far[w] - far[w - 1], g = span > 1e-9 ? (d - far[w - 1]) / span : 0;
  const [x, z] = keepOut(yard, p0[0] + (p1[0] - p0[0]) * g, p0[1] + (p1[1] - p0[1]) * g);
  // (walking: the way it goes; standing: towards the middle of the field, where the others come from)
  const still = s <= 0, yaw = still ? Math.atan2(-x, -z) : Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
  return { x, z, yaw, still };
}

/** Does one see from (ax, az) to (bx, bz)? Tall cover hides; the low pieces do not. */
export function sees(yard, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  for (const c of yard.covers) {
    if (c.h < 1.5) continue;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.z - az) * dz) / l2)) : 0;
    if (Math.hypot(ax + dx * t - c.x, az + dz * t - c.z) < c.r) return false;
  }
  return true;
}

/** A ball of paint leaves `from` ([x, y, z]: x and z in metres from the middle of the field, y above the sea) the way `dir` (any length). */
export function launch(from, dir, team, id = 0) {
  const l = Math.hypot(dir[0], dir[1], dir[2]) || 1, s = PAINT.ball.speed / l;
  return { x: from[0], y: from[1], z: from[2], vx: dir[0] * s, vy: dir[1] * s, vz: dir[2] * s, age: 0, team, id };
}
/** The way to fire from `from` so that the ball, which falls a little, comes to `to`. */
export function aimAt(from, to) {
  const d = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), t = d / PAINT.ball.speed;
  return [to[0] - from[0], to[1] - from[1] + 0.5 * PAINT.ball.gravity * t * t, to[2] - from[2]];
}
/**
 * A ball flies for `dt`. `bodies`: [{ x, z, key, y (the ground under it: asked of the field when not given) }] —
 * the robots it may hit (each as wide as `body`, as tall as `tall`). Returns null while it flies on, else where it
 * ended: { what: 'ground' | 'cover' | 'body' | 'spent' (far over the rope, or after too long), x, y, z, cover (its
 * number), who (the key of the body) }.
 */
export function stepBall(ball, dt, yard, bodies = []) {
  const B = PAINT.ball, n = Math.max(1, Math.ceil((B.speed * dt) / B.step)), h = dt / n;
  for (let i = 0; i < n; i++) {
    ball.vy -= B.gravity * h;
    ball.x += ball.vx * h; ball.y += ball.vy * h; ball.z += ball.vz * h; ball.age += h;
    const g = yard.h(ball.x, ball.z);
    if (ball.y <= g) return { what: 'ground', x: ball.x, y: g, z: ball.z };
    for (const o of bodies) { const f = o.y ?? yard.h(o.x, o.z); if (ball.y < f + PAINT.tall && ball.y > f - 0.2 && Math.hypot(ball.x - o.x, ball.z - o.z) < PAINT.body + B.r) return { what: 'body', who: o.key, x: ball.x, y: ball.y, z: ball.z }; }
    for (let c = 0; c < yard.covers.length; c++) { const k = yard.covers[c]; if (ball.y < k.y + k.h && Math.hypot(ball.x - k.x, ball.z - k.z) < k.r + B.r) return { what: 'cover', cover: c, x: ball.x, y: ball.y, z: ball.z }; }
    if (Math.hypot(ball.x, ball.z) > PAINT.radius + 9 || ball.age > B.life) return { what: 'spent', x: ball.x, y: ball.y, z: ball.z };
  }
  return null;
}

/** How far a match has come for whoever plays it, 0 to 1 (its music reads it: `S`, the state of the session): a match that is on, and one's hits in it. */
export const heatOf = (S) => (!S || S.phase !== 'play' ? 0.12 : Math.min(1, 0.36 + 0.09 * ((S.hits || 0) + (S.botHits || 0))));
/** How many bots team `k` has, when `humans` play for it: they make up the number. */
export const botsOf = (humans) => Math.max(0, PAINT.size - humans);

/**
 * The paint-bots' own fight, in the slot `s` of the match (a slot is `bot.slot` seconds): every bot that sees a bot
 * of another team within its sight fires at the nearest, once — and hits it or not, by the match, the slot and the
 * two of them alone. The same on every page: [{ from, to (their keys: 8 × the team + the bot), team (who fires), at
 * (s into the match), land (when the ball is there), hit }]. Who is out, or is not a bot at all on a page (somebody
 * plays in its place), is for the page to leave out.
 */
export function duelsOf(yard, s) {
  const B = PAINT.bot, out = [], t0 = s * B.slot;
  for (let k = 0; k < yard.teams; k++) for (let b = 0; b < PAINT.size; b++) {
    const key = k * 8 + b, at = t0 + 0.15 + hash(yard.n * 131 + key, s) * (B.slot - 0.45), me = botAt(yard, k, b, at);
    let best = -1, bd = B.sight, where = null;
    for (let q = 0; q < yard.teams; q++) if (q !== k) for (let c = 0; c < PAINT.size; c++) {
      const o = botAt(yard, q, c, at), d = Math.hypot(o.x - me.x, o.z - me.z);
      if (d < bd && sees(yard, me.x, me.z, o.x, o.z)) { bd = d; best = q * 8 + c; where = o; }
    }
    if (best < 0) continue;
    const chance = B.aim * Math.max(0.3, Math.min(1, 1.25 - bd / B.sight));
    out.push({ from: key, to: best, team: k, at, land: at + bd / PAINT.ball.speed, hit: hash(yard.n * 977 + key * 31 + best, s * 7 + 3) < chance, x: me.x, z: me.z, tx: where.x, tz: where.z });
  }
  return out.sort((p, q) => p.at - q.at || p.from - q.from);
}

/**
 * What the player that plays by itself does (the checks, the regulars): goes for the nearest bot of another team
 * that is not out, round the cover, and fires when it sees it. `me`: { x, z, team }; `foes`: [{ x, z }]. Returns
 * { mx, mz (the way to walk), aim: [x, y, z] or null (where to fire: x and z from the middle of the field, y above the sea) }.
 */
export function botInput(yard, me, foes, t) {
  let best = null, bd = 1e9;
  for (const f of foes) { const d = Math.hypot(f.x - me.x, f.z - me.z); if (d < bd) { bd = d; best = f; } }
  if (!best) return { mx: 0, mz: 0, aim: null };
  const dx = best.x - me.x, dz = best.z - me.z, see = sees(yard, me.x, me.z, best.x, best.z);
  // (seen and near: stand off and step aside; else walk towards it, a little round — so that cover is gone round)
  const side = Math.sin(t * 0.9) > 0 ? 1 : -1;
  let mx = dx / bd, mz = dz / bd;
  if (see && bd < 13) { mx = (-dz / bd) * side; mz = (dx / bd) * side; }
  else if (!see) { mx += (-dz / bd) * 0.7 * side; mz += (dx / bd) * 0.7 * side; }
  return { mx, mz, aim: see && bd < 30 ? [best.x, yard.h(best.x, best.z) + PAINT.chest, best.z] : null };
}
