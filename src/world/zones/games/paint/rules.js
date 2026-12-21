// Wet Paint: paintball in two or three teams, in a round yard of its own far out at sea. A match every three
// minutes, on the clock everybody shares: whoever comes during one walks into it, on the team that has the fewest.
// Even matches are played by two teams, odd ones by three; the yard is laid out anew for each — the same cover for
// every team, turned round the middle — from the number of the match. A team is three: paint-bots make up the
// number. One runs on foot, aims where one looks, and a ball of paint flies in a slight arc; who is hit is out for
// a few seconds and comes back at their base. Cover stops balls — the low pieces only the low ones.
//
// What is the same on every page: the yard, and the paint-bots — where each walks is a function of the match and
// of the clock, nothing else. What each page decides for itself: whether a ball hit its own robot (the page of who
// is hit says so), and whether its own balls hit a bot (it says so too). Without a renderer: the game, its checks
// and the player that plays by itself read the same rules.

export const PAINT = {
  name: 'Wet Paint',
  at: { x: 0, z: 1700 }, // the middle of the yard: out at sea south of the island, far from everything of the fair (and within the 2 km the relay carries of where a visitor is: who shares a match is seen)
  floor: 7, // m: its ground, above the sea
  gate: { x: 30, z: 105, yaw: 0 }, // where one asks to play: on the grass south-west of The Nuclear Cave, before the arches of the board game and of the planet
  radius: 30, // m: the yard, to its fence
  round: 180, play: 156, // s: a match every so often; how long it is played (the rest: who won, and a breath)
  short: 30, // s: with less of a match left than that, whoever comes waits in the yard for the next
  size: 3, // a team: so many, bots making up the number
  run: 5.6, accel: 28, // m/s, m/s²: on foot
  body: 0.42, tall: 1.8, chest: 1.2, // a robot as a ball meets it: so wide, so tall; where one aims at it
  ball: { speed: 42, gravity: 4, life: 2.4, r: 0.08, every: 0.34, step: 0.3 }, // a ball of paint; `every`: s between two of one's own
  out: 4, shield: 2, // s out after a hit; s after coming back during which balls do nothing
  bot: { speed: 3.3, wait: 2.6, sight: 24, every: 1.7, miss: 0.05 }, // a paint-bot: how it walks, how far it sees, how often and how well it fires
  kind: 7, // the relay's "kind" of what this game tells (Presence.sendThing)
};
/** The teams, in the order of their numbers. */
export const TEAMS = [
  { name: 'Red', tone: [1.15, 0.2, 0.16] },
  { name: 'Blue', tone: [0.18, 0.46, 1.2] },
  { name: 'Yellow', tone: [1.2, 0.92, 0.12] },
];

const TAU = Math.PI * 2;
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** How many teams play match `n`: two in the even ones, three in the odd ones. */
export const teamsOf = (n) => (n % 2 ? 3 : 2);
/** The match that is on at the moment `now` (s, the clock everybody shares): { n, teams, t (s into it), playing, left (s of play left) }. */
export function matchAt(now) {
  const n = Math.floor(now / PAINT.round), t = now - n * PAINT.round;
  return { n, teams: teamsOf(n), t, playing: t < PAINT.play, left: Math.max(0, PAINT.play - t) };
}

/**
 * The yard of match `n`: { n, teams, covers: [{ x, z, r, h, look, sector }] (round pieces: barrels, tyres, drums,
 * tanks; the first is the tower in the middle), bases: [{ x, z, a (its angle round the middle) }], spots (team →
 * slot → [x, z]: where each of a team comes back), routes (team → bot → { legs, loop }) }. Every team has the same
 * cover: what stands in one's part of the yard stands in the others', turned round the middle.
 */
export function makeYard(n) {
  const teams = teamsOf(n), R = rng(n * 7919 + 13), sector = TAU / teams, turn = teams === 3 ? -Math.PI / 2 : 0;
  const bases = [], spots = [];
  for (let k = 0; k < teams; k++) {
    const a = k * sector + turn, x = Math.cos(a) * 24.5, z = Math.sin(a) * 24.5;
    bases.push({ x, z, a });
    spots.push([-1, 0, 1].map((s) => [x - Math.sin(a) * s * 2.4, z + Math.cos(a) * s * 2.4]));
  }
  const covers = [{ x: 0, z: 0, r: 2.3, h: 3.2, look: 5, sector: -1 }];
  const want = teams === 2 ? 11 : 7;
  let made = 0;
  for (let tries = 0; tries < 900 && made < want; tries++) {
    const a = (R() - 0.5) * sector * 0.96, d = 5.2 + R() * 20.6, r = 0.7 + R() * 0.95, low = R() < 0.3, h = low ? 0.95 : 1.75 + R() * 0.9, look = low ? 4 : Math.floor(R() * 4);
    const copies = [];
    for (let k = 0; k < teams; k++) copies.push({ x: Math.cos(bases[k].a + a) * d, z: Math.sin(bases[k].a + a) * d, r, h, look, sector: k });
    // (never by a base; a robot always passes between two pieces, and between a piece and the fence)
    let ok = d + r < PAINT.radius - 1.9;
    for (const c of copies) {
      if (!ok) break;
      for (const sp of spots) for (const [sx, sz] of sp) if (Math.hypot(c.x - sx, c.z - sz) < r + 3.6) ok = false;
      for (const o of covers) if (Math.hypot(c.x - o.x, c.z - o.z) < r + o.r + 1.7) ok = false;
      for (const o of copies) if (o !== c && Math.hypot(c.x - o.x, c.z - o.z) < 2 * r + 1.7) ok = false;
    }
    if (!ok) continue;
    covers.push(...copies);
    made++;
  }
  const yard = { n, teams, covers, bases, spots, routes: [] };
  // ---- where the paint-bots walk: from their spot to the back of a piece of cover, on to another, and back
  for (let k = 0; k < teams; k++) {
    const own = covers.filter((c) => c.sector === k && c.h > 1.5).sort((p, q) => Math.hypot(p.x - bases[k].x, p.z - bases[k].z) - Math.hypot(q.x - bases[k].x, q.z - bases[k].z));
    const post = (c) => { const dx = bases[k].x - c.x, dz = bases[k].z - c.z, l = Math.hypot(dx, dz) || 1; return [c.x + (dx / l) * (c.r + 0.8), c.z + (dz / l) * (c.r + 0.8)]; };
    const routes = [];
    for (let b = 0; b < PAINT.size; b++) {
      const picks = own.length ? [own[b % own.length], own[(b + 2) % own.length], own[(b + 4) % own.length]].filter((c, i, all) => all.indexOf(c) === i) : [];
      const pts = [spots[k][b], ...picks.map(post)], path = [...pts, ...pts.slice(1, -1).reverse()];
      const legs = [];
      let at = 0;
      for (let i = 0; i < path.length; i++) {
        const p = path[i], q = path[(i + 1) % path.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), wait = i === 0 ? 0.6 : PAINT.bot.wait;
        legs.push({ p, q, t0: at, wait, walk: len / PAINT.bot.speed });
        at += wait + len / PAINT.bot.speed;
      }
      routes.push({ legs, loop: at || 1 });
    }
    yard.routes.push(routes);
  }
  return yard;
}

/** Keeps a robot out of the cover and inside the fence: where (x, z) may be → [x, z]. */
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
  const [x, z] = keepOut(yard, leg.p[0] + (leg.q[0] - leg.p[0]) * f, leg.p[1] + (leg.q[1] - leg.p[1]) * f);
  // (walking: the way it goes; standing: towards the middle of the yard, where the others come from)
  const still = s <= 0, yaw = still ? Math.atan2(-x, -z) : Math.atan2(leg.q[0] - leg.p[0], leg.q[1] - leg.p[1]);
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

/** A ball of paint leaves `from` ([x, y, z]: metres from the middle of the yard, y above its ground) the way `dir` (any length). */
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
 * A ball flies for `dt`. `bodies`: [{ x, z, key }] — the robots it may hit (each as wide as `body`, as tall as
 * `tall`). Returns null while it flies on, else where it ended: { what: 'ground' | 'cover' | 'fence' | 'body' |
 * 'spent' (over the fence, or after too long), x, y, z, cover (its number), who (the key of the body) }.
 */
export function stepBall(ball, dt, yard, bodies = []) {
  const B = PAINT.ball, n = Math.max(1, Math.ceil((B.speed * dt) / B.step)), h = dt / n;
  for (let i = 0; i < n; i++) {
    ball.vy -= B.gravity * h;
    ball.x += ball.vx * h; ball.y += ball.vy * h; ball.z += ball.vz * h; ball.age += h;
    if (ball.y <= 0) return { what: 'ground', x: ball.x, y: 0, z: ball.z };
    for (const o of bodies) if (ball.y < PAINT.tall && Math.hypot(ball.x - o.x, ball.z - o.z) < PAINT.body + B.r) return { what: 'body', who: o.key, x: ball.x, y: ball.y, z: ball.z };
    for (let c = 0; c < yard.covers.length; c++) { const k = yard.covers[c]; if (ball.y < k.h && Math.hypot(ball.x - k.x, ball.z - k.z) < k.r + B.r) return { what: 'cover', cover: c, x: ball.x, y: ball.y, z: ball.z }; }
    const far = Math.hypot(ball.x, ball.z);
    if (far > PAINT.radius - 0.2 && ball.y < 3.4) return { what: 'fence', x: ball.x, y: ball.y, z: ball.z };
    if (far > PAINT.radius + 1.5 || ball.age > B.life) return { what: 'spent', x: ball.x, y: ball.y, z: ball.z };
  }
  return null;
}

/** How many bots team `k` has, when `humans` play for it: they make up the number. */
export const botsOf = (humans) => Math.max(0, PAINT.size - humans);

/**
 * What the player that plays by itself does (the checks, the regulars): goes for the nearest bot of another team
 * that is not out, round the cover, and fires when it sees it. `me`: { x, z, team }; `foes`: [{ x, z }]. Returns
 * { mx, mz (the way to walk), aim: [x, y, z] or null (where to fire: from the middle of the yard) }.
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
  return { mx, mz, aim: see && bd < 30 ? [best.x, PAINT.chest, best.z] : null };
}
