// The galleons: great ships one takes at the pier and sails on the open sea, and their battles — broadsides of round
// shot, hulls that give way, ships that go down. (They lay along the pier at first, and sailed the bay: the owner
// found that they took too much room in it. They lie at anchor out at sea now, and the bay is not theirs.) These are their rules, as plain JavaScript with nothing of the page
// in them, so that a test can sail them (tools/galleons-test.mjs): how a ship answers its sails and its rudder, what
// stops it, how its guns throw and what a ball strikes, and where the two ships that sail by themselves are at any
// moment of the clock everybody shares.
//
// Nobody referees (the relay's small message: Presence.sendThing, kind 4 — which the relay hands on further than
// the others, THING_FAR in server/protocol.js: a great ship is seen from far, and who stands on the pier must know
// which ones are at sea). A ship is its captain's page's word: where it is, what it has left. A broadside is told once — from where, which way,
// how high — and every page flies the same balls: a page whose own ship they strike takes it, and says so. The
// fleet — two galleons that sail a round of the open sea for ever — is where the clock says it is, the same on every
// page; what a page's balls take from one of them, that page tells, and all add it up.
import { PIER, pierToWorld } from '../../../layout/layout.js';

export const SHIP = {
  length: 27, beam: 7.6, draft: 2.3,
  water: 2.7, // m of water it wants under it: less, and it is aground
  speeds: [0, 3.4, 6.8, 10], // m/s, by how much sail is set: none, a third, two thirds, all of it
  gain: 1.5, lose: 1.1, // m/s²: how fast it gathers way, and loses it
  turn: 0.46, // radians a second, the rudder hard over, at full speed
  steerage: 0.22, // …and that share of it with no way on: it answers its rudder better the faster it goes
  helm: 2.6, // how fast the rudder follows the hands (1/s)
  hull: 100, // what it has: at nothing, it goes down
  guns: 6, // a side
  reload: 4.2, // s between two broadsides of the same side
  shot: 46, // m/s: how fast a ball leaves
  gravity: 9.8,
  aim: [0.05, 0.36], // radians: how low and how high the guns are laid — a ball falls 20 to 140 m away
  spread: 0.03, // radians: no two guns throw quite alike
  harm: 7, // what a ball takes from a hull
  ram: 5, // …and running into another ship at speed (once: the way is lost with the blow)
  sink: 9, // s a ship takes to go down
  back: 14, // s before a ship that went down is at its berth again
  reach: 9.5, // m round its middle: two ships do not come nearer than twice that
};
/** The ship that sails by itself: slower than one that is steered, and tougher. */
/** `grudge`: s it goes on firing at a captain whose balls struck one of its ships. */
export const FLEET = { n: 2, speed: 4.6, hull: 160, range: 78, every: 6.5, back: 50, grudge: 50 };

export const KIND = 4; // (the relay's "kind" of these messages: the boats have 1, the fishing 2, the arena 3, the toys 9, who plays what 15)
/** What travels (the relay's `run` is `op + 16 × which`). */
export const OP = { ship: 1, fire: 2, hit: 3, fleet: 4 };

/**
 * The sea of the great ships (the game's own world: x from, to; z from, to): the open water east of the bay — beyond
 * where one swims. The bay itself is not theirs. (It ended where the map of the world ends at first: the owner
 * found it small, 2026-12-08 — "enlarge where one can sail by a hundred metres or so". The sea is deep well beyond
 * the edge of the map; what bounds it now is how far the relay hands a ship's word on — THING_FAR, 560 m, in
 * server/protocol.js: who stands on the quay is to know of every ship that is out, so every place of this sea is
 * within that of the boards.)
 */
export const SEA = { x: [300, 610], z: [-270, 300] };
/**
 * The reefs: stacks of rock that stand out of that sea — [x, z, how far round its middle a hull finds no water, how
 * high it stands]. A hull goes round one; a ball that meets its rock stops there: who lies behind a reef is out of
 * the guns of who is on the other side of it. They are clear of the anchorage, of the way each ship takes out of
 * it, and of the round of the fleet — the largest stands in the middle of that round.
 */
export const REEFS = [[500, 10, 16, 9.5], [392, -178, 12, 7], [566, -226, 13, 8], [568, 258, 12, 7.5], [398, 248, 11, 6.5]];
/** The reef whose shoal (x, z) is on — `room` m further out —, or null. */
export const reefAt = (x, z, room = 0) => REEFS.find(([rx, rz, r]) => (x - rx) ** 2 + (z - rz) ** 2 < (r + room) ** 2) || null;
/** How high the rock of a reef stands at (x, z): a mound, highest at its middle, down to the water before its shoal ends (0: none there). */
export function rockAt(x, z) {
  for (const [rx, rz, r, h] of REEFS) { const d = Math.hypot(x - rx, z - rz) / (r * 0.85); if (d < 1) return h * (1 - d * d); }
  return 0;
}
/** Has a ball met the rock of a reef? (between where it was and where it is: it is fast) */
export function inReef(b, dt = 0) {
  for (let k = 0; k <= 2; k++) { const t = (k / 2) * dt; if (b.y - b.vy * t < rockAt(b.x - b.vx * t, b.z - b.vz * t)) return true; }
  return false;
}

/**
 * The anchorage: where a ship lies until somebody takes it — four in a line out at sea, south-east of the volcano,
 * their sterns to the bay —, and its board on the rail of the far end of the pier, where one asks for it (from
 * there one sees them all, past the cone). The four boards stand in a row in the one stretch of that end which is
 * in sight of who walks up the deck — between a small machine that stands at the rail and the board of scores of
 * the booth beside it, seven metres —, a good step before the rail: one of the pier's lamps stands on the rail
 * there, and is behind them (QUAY_ROW: how far across the pier each board stands, how wide it is, how far before
 * the end of the pier; and the mast, which stands in the sea just beyond the rail, behind the middle of the row).
 */
export const QUAY_ROW = { boards: [9.05, 10.8, 12.55, 14.3], wide: 1.65, before: 1.7, mast: 11.675 };
export const BERTHS = [0, 1, 2, 3].map((k) => {
  const [qx, qz] = pierToWorld(PIER.length - QUAY_ROW.before, QUAY_ROW.boards[k]);
  return { k, x: 340, z: 40 + k * 44, heading: Math.PI / 2, quay: [qx, qz] };
});
/** The way a board faces: back along the pier, to who walks up to it (a heading: 0 looks south). */
export const BOARD_YAW = -Math.PI / 2 - PIER.heading;
/**
 * The quay: the stretch of the far end of the pier where the boards stand. An arch across the way of who walks up
 * the pier says what it is — the row of boards is seen through it —, and a mast behind the middle of the row,
 * standing in the sea, flies a pennant, to be seen from the beach: { x, z: the arch; yaw: the way one goes through
 * it — towards the boards; mast: [x, z] }.
 */
export const QUAY = (() => {
  const [x, z] = pierToWorld(PIER.length - 6.4, QUAY_ROW.mast), mast = pierToWorld(PIER.length + 0.6, QUAY_ROW.mast);
  return { x, z, yaw: Math.PI / 2 - PIER.heading, mast };
})();

/**
 * Where the fleet sails (the game's own world: x, z): a long round of the open sea that never crosses itself, well
 * east of the anchorage — who weighs anchor has a hundred metres to gather way before meeting it —, round the
 * largest of the reefs.
 */
export const ROUTE = Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2; return [500 + 62 * Math.cos(a), 10 + 190 * Math.sin(a)]; });

/** A closed way through points, smooth, known by how far along it one is. */
export class Way {
  constructor(points, step = 2) {
    const n = points.length, at = (i) => points[((i % n) + n) % n], table = [];
    let far = 0, last = null;
    for (let i = 0; i < n; i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2), parts = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let k = 0; k < parts; k++) {
        const t = k / parts, t2 = t * t, t3 = t2 * t;
        const c = (a, b, d, e) => 0.5 * (2 * b + (-a + d) * t + (2 * a - 5 * b + 4 * d - e) * t2 + (-a + 3 * b - 3 * d + e) * t3);
        const x = c(p0[0], p1[0], p2[0], p3[0]), z = c(p0[1], p1[1], p2[1], p3[1]);
        if (last) far += Math.hypot(x - last[0], z - last[1]);
        table.push([x, z, far]);
        last = [x, z];
      }
    }
    this.length = far + Math.hypot(table[0][0] - last[0], table[0][1] - last[1]);
    this.table = table;
  }
  /** → [x, z] at `s` metres along (any number: it goes round). */
  point(s) {
    const T = this.table, L = this.length;
    s = ((s % L) + L) % L;
    let lo = 0, hi = T.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (T[mid][2] <= s) lo = mid; else hi = mid - 1; }
    const a = T[lo], b = T[(lo + 1) % T.length], span = (lo + 1 < T.length ? b[2] : L) - a[2], t = span > 1e-9 ? (s - a[2]) / span : 0;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  /** → [x, z, heading] there: it looks from a little behind to a little ahead, so that it turns as a ship does — not by steps. */
  at(s) {
    const p = this.point(s), a = this.point(s - 3), b = this.point(s + 3);
    return [p[0], p[1], Math.atan2(b[0] - a[0], b[1] - a[1])];
  }
}
let way = null;
/** Where ship `k` of the fleet is at `t` (the clock everybody shares, s): → [x, z, heading]. They sail the same way round, as far from each other as the round lets them. */
export function fleetAt(k, t) {
  way ||= new Way(ROUTE);
  return way.at(t * FLEET.speed + (k * way.length) / FLEET.n);
}
export const fleetWay = () => (way ||= new Way(ROUTE));

/** A ship, as its captain's page has it. */
export function newShip(x, z, heading) { return { x, z, heading, v: 0, rudder: 0, sails: 0, heel: 0, hull: SHIP.hull, loaded: [0, 0], aground: 0 }; }
/** The points of a hull that must have water: its middle, its bow, its stern, both its sides. → [[x, z], …] */
export function hullPoints(x, z, heading) {
  const s = Math.sin(heading), c = Math.cos(heading), L = SHIP.length / 2 - 1.5, B = SHIP.beam / 2 - 0.4;
  return [[x, z], [x + s * L, z + c * L], [x - s * L, z - c * L], [x + c * B, z - s * B], [x - c * B, z + s * B]];
}
/**
 * A moment of sailing: `sails` (0 to 3: how much is set), `rudder` (−1 to starboard… 1: the hands), `free(x, z)` —
 * is there water for a hull there? What stops it stops it short, with a bump (→ true then).
 */
export function sail(s, dt, sails, rudder, free) {
  const want = SHIP.speeds[Math.max(0, Math.min(3, sails | 0))];
  s.sails = sails | 0;
  s.v += Math.max(-SHIP.lose * dt, Math.min(SHIP.gain * dt, want - s.v));
  s.rudder += (Math.max(-1, Math.min(1, rudder)) - s.rudder) * Math.min(1, SHIP.helm * dt);
  const way = Math.min(1, Math.abs(s.v) / SHIP.speeds[3]), h = s.heading + s.rudder * SHIP.turn * (SHIP.steerage + (1 - SHIP.steerage) * way) * dt;
  const x = s.x + Math.sin(h) * s.v * dt, z = s.z + Math.cos(h) * s.v * dt;
  s.heel += (-s.rudder * way * 0.11 - s.heel) * Math.min(1, 1.8 * dt);
  if (hullPoints(x, z, h).every(([px, pz]) => free(px, pz))) { s.x = x; s.z = z; s.heading = h; s.aground = Math.max(0, s.aground - dt); return false; }
  // (it will not go there: it turns in its own length if it can, and loses its way)
  if (hullPoints(s.x, s.z, h).every(([px, pz]) => free(px, pz))) s.heading = h;
  const bump = Math.abs(s.v) > 1.2;
  s.v *= -0.25; s.aground = 0.6;
  return bump;
}

/** A broadside: the balls of the `side` (1 port, −1 starboard) of a ship at (x, z, heading), laid `up` radians. `seed`: so that every page throws the same. → [{ x, y, z, vx, vy, vz }] */
export function broadside(x, z, heading, side, up, seed) {
  const s = Math.sin(heading), c = Math.cos(heading), balls = [];
  let r = (seed >>> 0) || 1;
  const rnd = () => { r ^= r << 13; r >>>= 0; r ^= r >>> 17; r ^= r << 5; r >>>= 0; return r / 4294967296 - 0.5; };
  up = Math.max(SHIP.aim[0], Math.min(SHIP.aim[1], up));
  for (let k = 0; k < SHIP.guns; k++) {
    const lz = -7.2 + k * 2.55, lx = side * (SHIP.beam / 2 + 0.5), yaw = heading + (side * Math.PI) / 2 + rnd() * 2 * SHIP.spread, pitch = up + rnd() * SHIP.spread, v = SHIP.shot * (1 + rnd() * 0.04);
    balls.push({ x: x + c * lx + s * lz, y: 1.2, z: z - s * lx + c * lz, vx: Math.sin(yaw) * Math.cos(pitch) * v, vy: Math.sin(pitch) * v, vz: Math.cos(yaw) * Math.cos(pitch) * v, t: 0 });
  }
  return balls;
}
/** A ball flies on for `dt`. → false once it is in the sea. */
export function fly(b, dt) { b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt - 0.5 * SHIP.gravity * dt * dt; b.vy -= SHIP.gravity * dt; b.t += dt; return b.y > 0; }
/** How far a ball laid `up` radians falls from its gun (m), and how long it flies (s). */
export const fall = (up) => { const vy = Math.sin(up) * SHIP.shot, t = (vy + Math.sqrt(vy * vy + 2 * SHIP.gravity * 1.2)) / SHIP.gravity; return [Math.cos(up) * SHIP.shot * t, t]; };
/** Is a ball in the hull of a ship at (x, z, heading)? (between where it was and where it is: it is fast) */
export function strikes(b, dt, x, z, heading) {
  const s = Math.sin(heading), c = Math.cos(heading);
  for (let k = 0; k <= 2; k++) {
    const t = (k / 2) * dt, px = b.x - b.vx * t - x, pz = b.z - b.vz * t - z, y = b.y - b.vy * t, lx = px * c - pz * s, lz = px * s + pz * c;
    if (y > -0.4 && y < 6.6 && Math.abs(lx) < SHIP.beam / 2 + 0.25 && Math.abs(lz) < SHIP.length / 2) return true;
  }
  return false;
}
/** How high the guns must be laid for a ball to fall `far` m away (radians, within what they can do). */
export function layFor(far) {
  let lo = SHIP.aim[0], hi = SHIP.aim[1];
  for (let k = 0; k < 18; k++) { const mid = (lo + hi) / 2; if (fall(mid)[0] < far) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/**
 * Where a captain is on board when not at the wheel — in the ship's own frame, to the tenth of a metre —, as one
 * whole number: it travels in the `run` of the ship's word (`OP.ship + 16 ×` that; 0: at the wheel), so that every
 * page puts the robot on the deck of the ship as that page draws her.
 */
export function packCrew(x, y, z) {
  const cl = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  return 1 + Math.round((cl(x, -4.6, 4.6) + 4.6) * 10) + 93 * (Math.round((cl(z, -15, 15) + 15) * 10) + 301 * Math.round(cl(y, 0, 26) * 10));
}
export function readCrew(n) {
  if (!Number.isInteger(n) || n < 1) return null;
  const ix = (n - 1) % 93, r = (n - 1 - ix) / 93, iz = r % 301, iy = (r - iz) / 301;
  return iy > 260 ? null : [ix / 10 - 4.6, iy / 10, iz / 10 - 15];
}

/** What a captain's page says of its ship, as eight numbers: where, which way, how fast, its rudder and its sails, what it has left, how many it has sent down, its berth — and whether it is going down, or was left. */
export function packShip(s, berth, sunk, down, left = false) { return [s.x, s.z, s.heading, s.v, Math.round(s.rudder * 50) + 100 * s.sails, Math.max(0, Math.round(s.hull)), sunk, berth + (down ? 8 : 0) + (left ? 16 : 0)]; }
export function readShip(d) {
  if (!Array.isArray(d) || d.length < 8) return null;
  const sails = Math.max(0, Math.min(3, Math.round(d[4] / 100)));
  return { x: +d[0], z: +d[1], heading: +d[2], v: +d[3], rudder: (d[4] - sails * 100) / 50, sails, hull: +d[5], sunk: d[6] | 0, berth: d[7] & 7, down: !!(d[7] & 8), left: !!(d[7] & 16) };
}
