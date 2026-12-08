// The plan of a galleon: her measures, the lines of her hull, her decks and the stairs from one to the next, what
// stands on them, the way up her main mast — as numbers, with nothing of the page in them. Galleon.js draws her
// from them; who walks about on board walks by them (aboard(), below — the extra carries the walker with the ship:
// src/extras/galleons.js); a test walks her decks and climbs her mast without a browser (tools/galleons-test.mjs).
//
// The ship's own frame: +z towards the bow, +x to port (her left, for who looks forward), y up, the waterline at y = 0.

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

const N = 36; // the hull is lofted from that many sections, and her decks break on them
/** The measures of a galleon (m). Along the hull: 0 the stern, 1 the bow. */
export const GALLEON = {
  length: 27, beam: 7.6, draft: 2.3,
  stations: N,
  deck: 2.6, // the main deck, in the waist — over the water
  poop: [0, 5 / N, 6.9], // the poop: from where to where along the hull, its deck
  quarter: [5 / N, 12 / N, 4.9], // the quarterdeck, before it
  fore: [27 / N, 34 / N, 4.5], // the forecastle
  side: 0.16, // how thick her sides are over the decks
  wheel: [0, 4.9, -6.0],
  helm: [0, 4.9, -6.75], // where who steers stands, behind the wheel
  aside: [1.8, 4.9, -6.4], // …and where one stands on leaving it: beside it, in line with the stair down to the waist
  brace: 0.44, // radians: how far the yards are swung round the masts — the sails take the wind on the quarter
  guns: 6, // a side
  // her masts: where each stands along the keel, the deck it stands on, its top (the round platform at the head
  // of the lower mast), its head (of the topmast: the main mast has its nest there), the tip of its pole, how thick
  masts: {
    fore: { z: 8.3, foot: 4.5, top: 15.2, head: 21.4, pole: 23.4, r: 0.3 },
    main: { z: -0.4, foot: 2.6, top: 16.1, head: 24.6, pole: 27.8, r: 0.36 },
    mizzen: { z: -8.4, foot: 4.9, top: 0, head: 18.6, pole: 20.6, r: 0.27 },
  },
};
const G = GALLEON, B = G.beam / 2;

// ---- the lines of the hull, at `t` along it
export const zAt = (t) => (t - 0.5) * G.length;
export const tAt = (z) => z / G.length + 0.5;
/** Half her breadth where she is widest (the main wale, just over the water). */
export function halfBeam(t) {
  if (t < 0.42) return B * mix(0.72, 1, smooth(t / 0.42));
  const u = (t - 0.42) / 0.58;
  return B * Math.max(0.035, 1 - 0.965 * u ** 2.15);
}
/** How deep her keel goes: it rises to the stem at the bow, a little at the stern. */
export const keel = (t) => G.draft * (t > 0.84 ? 1 - smooth((t - 0.84) / 0.16) * 0.96 : t < 0.1 ? mix(0.72, 1, t / 0.1) : 1);
/** The sheer: the line of the rail of the waist, carried on to both ends — it sweeps up towards them. */
export const sheer = (t) => 3.55 + 1.15 * Math.abs(2 * t - 1) ** 2.2;
/** Which part of her that is: 'poop', 'quarter', 'waist' or 'fore'. */
export const partAt = (t) => (t < G.poop[1] ? 'poop' : t < G.quarter[1] ? 'quarter' : t < G.fore[0] ? 'waist' : 'fore');
/** The deck one stands on there, and the top of her side (the bulwark of the waist, the sides of the castles). */
export const deckOf = (part) => (part === 'poop' ? G.poop[2] : part === 'quarter' ? G.quarter[2] : part === 'fore' ? G.fore[2] : G.deck);
export function topOf(part, t) {
  if (part === 'poop') return G.poop[2] + 0.72 + 0.4 * (1 - t / G.poop[1]);
  if (part === 'quarter') return G.quarter[2] + 0.85;
  if (part === 'fore') return G.fore[2] + 0.8 + 0.35 * smooth((t - G.fore[0]) / (1 - G.fore[0]));
  return sheer(t);
}
/** Half her breadth at the sheer: her sides lean in over the wale — but her bow is fuller up there than at the water. */
export function halfDeck(t) {
  if (t < 0.42) return halfBeam(t) * 0.885;
  const u = (t - 0.42) / 0.58;
  return B * 0.885 * (1 - 0.955 * u ** 3.4);
}
/** Her two wales — the main one, where she is widest, and the one over her guns: they sweep up with the sheer, less than it. */
export const wales = (t) => { const rise = sheer(t) - 3.55; return [0.55 + 0.45 * rise, 1.75 + 0.7 * rise]; };
/** A section of the hull, on her +x side, from the keel up to the sheer: [x, y] × 7 (the fifth and sixth: her wales). */
export function section(t) {
  const b = halfBeam(t), d = keel(t), top = halfDeck(t), [w1, w2] = wales(t);
  return [[0, -d], [b * 0.5, -d * 0.95], [b * 0.87, -d * 0.52], [b * 0.985, -0.08], [b, w1], [mix(b * 0.97, top * 1.08, 0.55), w2], [top, sheer(t)]];
}
/** Half the breadth of the hull at height `y` (over the sheer her sides go on leaning in). */
export function sideAt(t, y) {
  const s = section(t), top = s[s.length - 1];
  if (y >= top[1]) return top[0] * (1 - 0.035 * (y - top[1]));
  for (let k = 1; k < s.length; k++) if (y <= s[k][1]) { const a = s[k - 1], c = s[k]; return mix(a[0], c[0], (y - a[1]) / Math.max(1e-6, c[1] - a[1])); }
  return top[0];
}
/** Where a point of the hull is along the keel: her stern rakes aft as it rises, her stem forward. */
/** Where the topmast of a mast stands: before the head of the lower mast, which it overlaps. */
export const topmastZ = (m) => m.z + m.r * 1.3;
export const zOf = (t, y) => zAt(t) - 0.2 * Math.max(0, y - 1) * smooth((0.1 - t) / 0.1) + 0.16 * Math.max(0, y + 0.5) * smooth((t - 0.9) / 0.1);

// ---- her decks, and what one walks on
const BODY = 0.3; // half the breadth of who walks
/** Her decks, from the stern forward: from which z to which, how high. (The poop runs out over the stern; the forecastle is walked as far as the bitts of the bowsprit.) */
export const DECKS = [
  { name: 'poop', z0: zAt(0) - 0.75, z1: zAt(G.poop[1]), y: G.poop[2] },
  { name: 'quarter', z0: zAt(G.quarter[0]), z1: zAt(G.quarter[1]), y: G.quarter[2] },
  { name: 'waist', z0: zAt(G.quarter[1]), z1: zAt(G.fore[0]), y: G.deck },
  { name: 'fore', z0: zAt(G.fore[0]), z1: 10.3, y: G.fore[2] },
];
/** The stairs from one deck to the next, one on each side: x of its middle, half its width, z of its foot and of its head, how high each. */
export const STAIRS = [
  { x: 1.8, half: 0.45, foot: -2.3, head: zAt(G.quarter[1]), low: G.deck, high: G.quarter[2] },
  { x: 1.8, half: 0.45, foot: 4.9, head: zAt(G.fore[0]), low: G.deck, high: G.fore[2] },
  { x: 1.65, half: 0.45, foot: -7.9, head: zAt(G.poop[1]), low: G.quarter[2], high: G.poop[2] },
];
/** How far from the keel one may stand on the deck that is `y` high, at `z`: inside her side. */
export const breadth = (z, y) => sideAt(clamp(tAt(z), 0, 1), y + 0.5) - G.side - BODY;
/** What stands on her decks, and is walked round: [x, z, how far round it, the deck it stands on]. */
export const THINGS = [
  [0, G.masts.main.z, G.masts.main.r + 0.06, G.deck], [0, G.masts.fore.z, G.masts.fore.r + 0.06, G.fore[2]], [0, G.masts.mizzen.z, G.masts.mizzen.r + 0.06, G.quarter[2]],
  [0, G.wheel[2], 0.42, G.quarter[2]], [0, -5.2, 0.3, G.quarter[2]], // the wheel, the binnacle before it
  [0, -2.45, 0.5, G.deck], // the capstan
  [2.6, 0.6, 0.48, G.deck], [-2.6, 0.6, 0.48, G.deck], [2.5, 2.8, 0.48, G.deck], [-2.5, 2.8, 0.48, G.deck], // the guns of the waist
  [0, -11.6, 0.45, G.poop[2]], // the skylight of the great cabin
];
/** The floor under (x, z): a deck, or a stair between two — null where there is none (over the side, in a wall). */
export function floorAt(x, z) {
  const ax = Math.abs(x);
  for (const s of STAIRS) {
    const k = (z - s.foot) / (s.head - s.foot);
    if (k > 0 && k < 1 && Math.abs(ax - s.x) <= s.half) return s.low + (s.high - s.low) * k;
  }
  for (const d of DECKS) if (z >= d.z0 && z <= d.z1) return ax <= breadth(z, d.y) ? d.y : null;
  return null;
}

/** How one walks on board: as on land (the game's own paces), a step up at the most, a rail at every edge. */
export const PACE = { walk: 4.4, run: 8.2, jump: 5.4, gravity: 15, step: 0.5, drop: 0.6, climb: 2.4, climbFast: 3.8 };
/**
 * A moment of walking on board. `p`: { x, y, z, vy, on } — where the feet are, in the ship's frame, and whether
 * they are on something; (vx, vz): the way one wants to go (m/s, in the ship's frame); `jump`: asked now.
 * Her sides are never passed, her bulkheads are walls, the edge of a deck is a rail: one goes down by the stairs
 * — or by jumping over it.
 */
export function aboard(p, dt, vx, vz, jump = false) {
  const to = (x, z) => {
    // (what stands there pushes one round it)
    for (const [tx, tz, r, ty] of THINGS) {
      if (Math.abs(p.y - ty) >= 1.6) continue;
      const dx = x - tx, dz = z - tz, d = Math.hypot(dx, dz), min = r + BODY;
      if (d < min && d > 1e-6) { x = tx + (dx / d) * min; z = tz + (dz / d) * min; }
    }
    const f = floorAt(x, z);
    if (f === null || (p.on ? f - p.y > PACE.step || p.y - f > PACE.drop : f > p.y + 0.25)) return false;
    p.x = x; p.z = z;
    return true;
  };
  const n = Math.max(1, Math.ceil((Math.hypot(vx, vz) * dt) / 0.15)), dx = (vx * dt) / n, dz = (vz * dt) / n;
  for (let i = 0; i < n && (dx || dz); i++) {
    const x0 = p.x, z0 = p.z;
    if (!to(x0 + dx, z0 + dz) && !(dx && to(x0 + dx, z0)) && !(dz && to(x0, z0 + dz))) break;
    // (pushed straight back by what stands in the way: round it, on one side or the other)
    if (Math.hypot(p.x - x0, p.z - z0) < 0.2 * Math.hypot(dx, dz) && !to(x0 + dx * 0.45 - dz * 0.89, z0 + dx * 0.89 + dz * 0.45)) to(x0 + dx * 0.45 + dz * 0.89, z0 - dx * 0.89 + dz * 0.45);
    if (p.on) p.y = floorAt(p.x, p.z);
  }
  const f = floorAt(p.x, p.z) ?? p.y;
  if (p.on) {
    if (jump) { p.vy = PACE.jump; p.on = false; } else p.y = f;
  } else {
    p.vy -= PACE.gravity * dt;
    p.y += p.vy * dt;
    if (p.y <= f) { p.y = f; if (p.vy <= 0) { p.vy = 0; p.on = true; } }
  }
  return p;
}

// ---- the way up the main mast
/**
 * By the shrouds, on one side or the other: from the rail of the waist to the top (the platform at the head of
 * the lower mast), then by the shrouds of the topmast to the nest at its head. `way`: the points of it on her
 * +x side (on the other: x the other way); `at(side, s)`: where one is `s` metres along it; `top`, `nest`: how
 * far along each is; `ask`: where one stands on deck to start, and from how far.
 */
export const CLIMB = (() => {
  const m = G.masts.main, z = m.z - 1.3, t = tAt(z), out = sideAt(t, sheer(t)), tz = topmastZ(m);
  const way = [[out - G.side - BODY, G.deck, z], [out - 0.05, sheer(t) + 0.12, z + 0.05], [1.1, m.top - 0.3, m.z - 0.52], [0.7, m.top, m.z - 0.3], [0.42, m.head - 0.4, tz - 0.2], [0.24, m.head, tz - 0.16]];
  const far = [0];
  for (let k = 1; k < way.length; k++) far.push(far[k - 1] + Math.hypot(way[k][0] - way[k - 1][0], way[k][1] - way[k - 1][1], way[k][2] - way[k - 1][2]));
  const at = (side, s) => {
    s = clamp(s, 0, far[far.length - 1]);
    let k = 1;
    while (k < way.length - 1 && far[k] < s) k++;
    const a = way[k - 1], b = way[k], f = (s - far[k - 1]) / Math.max(1e-6, far[k] - far[k - 1]);
    return [side * mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)];
  };
  return { way, at, length: far[far.length - 1], top: far[3], nest: far[far.length - 1], ask: [way[0][0], way[0][2]], reach: 1.5 };
})();
