// A zone: a land of its own, away from the Oasis — where the machines are. It is made from a seed, here: the ground
// as the rules know it (./ground.js — the same face as the map made with the island: what is in each cell, how high
// the feet are, whether a walker gets from it to its neighbours), and what the page draws and walks the robot on
// (../play/Zone.js: the heights, what stands on it, where its edge is). Pure JavaScript: the page and the server make
// the same land from the same numbers.
//
// A land is a hollow ringed by mountains: one walks in it up to its edge, never out. Inside, dunes, a few hills —
// the high ground counts in a fight —, and rocks in clusters: they stop the eye, the shots and the feet. One comes
// in by its east side, at the gate; the gate's own ground is not the machines': the territory stops short of it.
// What else a land has is said by its table: a frozen lake (flat, open: nowhere to hide), trees in groves (each
// stands in the middle of a cell, and that cell is nobody's: the rules and the page agree on where a trunk is),
// a city (streets in a grid, buildings on the blocks between them: boxes on whole cells that are nobody's — one
// fights in the streets, round the corners), and small things that are only looked at (`decor`: the rules know
// nothing of them).
import { Ground, NONE, LAND } from './ground.js';
import { rngOf } from './rng.js';

const TAU = Math.PI * 2, CELL = 2.5;
/** How high a ledge one hops is, and one that wants stronger legs (m): the page's walker takes a step of 0.6 m, jumps 0.97 m, and 2.98 m with the Spring Legs. */
export const HOP = 0.8, SPRING = 2.4;

/**
 * The territory the rules are given for a land: its table (../tables/territories.js), and what the land made from
 * it says — its box, its way in, its Guardian's own ground, how deep a place is, what is to be found there.
 */
export const landOf = (T, zone, key = '') => ({ ...T, key, box: zone.box, entry: zone.entry, bossAt: zone.bossAt, depth: zone.depth, chests: zone.chests });

/**
 * Makes the land of a territory. `def` (../tables/territories.js, `zone`): `seed`, `size` (m: its side), `at`
 * ([x, z]: its middle, in the world), `floor` (m: how high its ground lies), `dunes` (m: how much it rolls),
 * `hills` (how many; `high`: [least, most] m; `wide`: [least, most] m across, halved), `rocks` (how many clusters
 * of them), `lake` ({ r, at: [x, z] from the middle }: a frozen one, flat), `trees` ({ groves, each: [least, most],
 * spread: m, kinds: how many sorts }), `decor` ({ n, kinds }: small things to look at), `city` ({ block, street:
 * cells wide, open: the share of the blocks left bare, plaza: m of open ground round the middle, high: [least,
 * most] m }).
 * → { def, N, cell, x0, z0, size, R, heights (the corners of its cells: (N + 1)² of them), heightAt(x, z), edgeAt(angle),
 *     ground (for the rules), box (the territory: [x0, z0, x1, z1]), entry ({ x, y, z, yaw }), outline ([[x, z], …]: as far
 *     as one walks), rocks ([{ x, y, z, r, h, turn, kind }]), trees ([{ x, y, z, r, v: which sort, s: how large, turn }]),
 *     decor ([{ x, y, z, v, s, turn }]), houses ([{ x, y, z, hw, hl: half its sides, h: how tall, v }]), lake ({ x,
 *     z, r, y } or null), hills, noise(x, z) }
 */
export function makeZone(def) {
  const size = def.size || 400, N = Math.round(size / CELL), half = size / 2, cx = def.at[0], cz = def.at[1], x0 = cx - half, z0 = cz - half;
  const rng = rngOf(def.seed | 0);
  // ---- noise: numbers drawn once on a lattice, read smoothly between them
  const L = 64, lattice = new Float32Array(L * L);
  for (let i = 0; i < L * L; i++) lattice[i] = rng();
  const noise = (x, z) => {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
    const at = (a, b) => lattice[(((b % L) + L) % L) * L + (((a % L) + L) % L)];
    const p = at(ix, iz), q = at(ix + 1, iz), r = at(ix, iz + 1), s = at(ix + 1, iz + 1);
    return (p + (q - p) * sx) * (1 - sz) + (r + (s - r) * sx) * sz;
  };
  const rolls = (x, z) => noise(x * 0.017, z * 0.017) * 0.6 + noise(x * 0.043 + 11, z * 0.043 + 5) * 0.28 + noise(x * 0.11 + 3, z * 0.11 + 8) * 0.12;
  // ---- the land
  const R = half - 28; // (how far from the middle one walks, give or take what edgeAt says)
  const edgeAt = (angle) => R + (noise(Math.cos(angle) * 2.2 + 20, Math.sin(angle) * 2.2 + 20) - 0.5) * 22;
  const hills = [], high = def.high || [5, 11], wide = def.wide || [24, 50];
  for (let k = 0; k < (def.hills ?? 5); k++) { const a = rng() * TAU, d = (0.22 + rng() * 0.55) * R; hills.push({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, r: wide[0] + rng() * (wide[1] - wide[0]), h: high[0] + rng() * (high[1] - high[0]) }); }
  const floor = def.floor ?? 12, dunes = def.dunes ?? 2.4;
  // (a frozen lake: flat, a little under the ground round it — what rolls and what rises is pressed down to it)
  const lake = def.lake ? { x: cx + (def.lake.at?.[0] || 0), z: cz + (def.lake.at?.[1] || 0), r: def.lake.r, y: floor - 1.1 } : null;
  const onLake = (x, z, by = 0) => !!lake && Math.hypot(x - lake.x, z - lake.z) < lake.r + by;
  const shape = (x, z) => {
    const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
    let h = floor + (rolls(x, z) - 0.5) * 2 * dunes;
    for (const k of hills) { const t = Math.hypot(x - k.x, z - k.z) / k.r; if (t < 1) { const u = 1 - t * t; h += k.h * u * u; } }
    if (lake) { const t = Math.min(1, Math.max(0, (Math.hypot(x - lake.x, z - lake.z) / lake.r - 0.94) / 0.36)); h = lake.y + (h - lake.y) * t * t * (3 - 2 * t); }
    // (the mountains round it: the ground climbs from a little before the edge, more and more)
    const out = d - edgeAt(Math.atan2(dz, dx)) + 10;
    if (out > 0) { const t = Math.min(1, out / 48); h += 52 * t * t * (3 - 2 * t) + Math.max(0, out - 48) * 0.5 + (noise(x * 0.06, z * 0.06) - 0.5) * 14 * t; }
    return h;
  };
  const heights = new Float32Array((N + 1) * (N + 1));
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) heights[j * (N + 1) + i] = shape(x0 + i * CELL, z0 + j * CELL);
  const inside = (x, z, by = 0) => Math.hypot(x - cx, z - cz) < edgeAt(Math.atan2(z - cz, x - cx)) - by;
  const entryX = cx + edgeAt(0) - 14;
  // ---- the relief one climbs: a lift for each corner of each cell (x0z0, x1z0, x0z1, x1z1), over the ground that
  // rolls — so that two cells side by side may stand at different heights. Where they do there is a ledge: a low
  // one is hopped (HOP), a higher one wants stronger legs (SPRING), and nobody takes a cliff; a ramp is walked.
  // Numbers of its own: a land without any is the land it was.
  const lift = new Float32Array(N * N * 4), V = def.relief, up = rngOf((def.seed | 0) ^ 0x71e5), ways = [], tops = [];
  const flat = (i, j, h) => { if (i < 1 || j < 1 || i > N - 2 || j > N - 2) return; const o = (j * N + i) * 4; lift[o] = lift[o + 1] = lift[o + 2] = lift[o + 3] = h; };
  const levelOf = (i, j) => (i < 0 || j < 0 || i >= N || j >= N ? 0 : lift[(j * N + i) * 4]);
  // (a run of cells from (i, j) along (di, dj) — one of the four ways —, `wide` across, its two ends at h0 and h1:
  // flat when they are the same, a ramp otherwise)
  const run = (i, j, di, dj, len, wide, h0, h1) => {
    for (let s = 0; s < len; s++) for (let t = -Math.floor(wide / 2); t < wide - Math.floor(wide / 2); t++) {
      const ci = i + di * s + (dj ? t : 0), cj = j + dj * s + (di ? t : 0);
      if (ci < 1 || cj < 1 || ci > N - 2 || cj > N - 2) continue;
      const a = h0 + ((h1 - h0) * s) / len, b = h0 + ((h1 - h0) * (s + 1)) / len, o = (cj * N + ci) * 4;
      // (the near side of the cell is at `a`, the far side at `b`)
      for (let k = 0; k < 4; k++) { const far = di ? ((k & 1) === (di > 0 ? 1 : 0)) : ((k >> 1) === (dj > 0 ? 1 : 0)); lift[o + k] = far ? b : a; }
    }
  };
  /**
   * A way up a ledge of `rise` m that stands at cell (i, j) — the first cell below it — going out along (di, dj):
   * a ramp, or shelves — each a hop over the one below, or each a spring. `base`: how high the ground below is.
   */
  const way = (kind, i, j, di, dj, base, rise) => {
    const wide = 3;
    if (kind === 'ramp') { const len = Math.ceil(rise / 0.8); run(i, j, di, dj, len, wide, base + rise, base); ways.push({ kind, i, j, di, dj, len }); return len; }
    const each = kind === 'hop' ? HOP : SPRING, n = Math.round(rise / each) - 1, deep = 2;
    for (let s = 0; s < n; s++) run(i + di * s * deep, j + dj * s * deep, di, dj, deep, wide, base + rise - each * (s + 1), base + rise - each * (s + 1));
    ways.push({ kind, i, j, di, dj, len: n * deep });
    return n * deep;
  };
  const FOUR = [[1, 0], [0, -1], [-1, 0], [0, 1]]; // east (the way in is there), north, west, south
  const LONG = V ? { ramp: Math.ceil(V.rise / 0.8), hop: (Math.round(V.rise / HOP) - 1) * 2, spring: (Math.round(V.rise / SPRING) - 1) * 2 } : {}; // (cells a way takes)
  let bossAt = null, depthOf = null;
  if (V?.kind === 'peak') {
    // a mountain of terraces, one inside the other, each `rise` m over the one below: its edge a little ragged,
    // and one way up each — a ramp first, facing the way in, then round the mountain, harder and harder
    const pi = Math.floor(N / 2), pj = Math.floor(N / 2), px = x0 + (pi + 0.5) * CELL, pz = z0 + (pj + 0.5) * CELL;
    V.radii.forEach((r, k) => {
      for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
        const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL, a = Math.atan2(z - pz, x - px);
        if (Math.hypot(x - px, z - pz) < r + (noise(Math.cos(a) * 3 + 40 + k * 7, Math.sin(a) * 3 + 40) - 0.5) * (V.ragged ?? 7)) flat(i, j, (k + 1) * V.rise);
      }
    });
    V.radii.forEach((r, k) => {
      const [di, dj] = FOUR[k % 4], top = (k + 1) * V.rise, base = k * V.rise, reach = Math.round(r / CELL);
      // (the ledge is cut straight where the way stands: five cells across, as far in as the terrace is sure to be)
      for (let t = -2; t <= 2; t++) for (let s = reach - 5; s < reach + LONG[V.ways[k]] + 2; s++) flat(pi + di * s + (dj ? t : 0), pj + dj * s + (di ? t : 0), s < reach ? top : base);
      way(V.ways[k], pi + di * reach, pj + dj * reach, di, dj, base, V.rise);
      tops.push({ i: pi - di * (reach - 6), j: pj - dj * (reach - 6), k: k + 1 }); // (a place on that terrace, across the mountain from its way up)
    });
    bossAt = { x: px, z: pz };
    depthOf = (x, z) => levelOf(Math.floor((x - x0) / CELL), Math.floor((z - z0) / CELL)) / (V.radii.length * V.rise);
  } else if (V?.kind === 'mesas') {
    // table rocks here and there, each with one way up: a ramp, shelves one hops, shelves that want stronger legs
    const made = [];
    for (let k = 0; k < V.n; k++) {
      for (let tries = 0; tries < 30; tries++) {
        const a = up() * TAU, d = (0.18 + up() * 0.62) * R, mx = cx + Math.cos(a) * d, mz = cz + Math.sin(a) * d, r = V.wide[0] + up() * (V.wide[1] - V.wide[0]), f = Math.floor(up() * 4);
        if (Math.hypot(mx - entryX, mz - cz) < r + 70 || !inside(mx, mz, r + 46) || made.some((o) => Math.hypot(o.x - mx, o.z - mz) < o.r + r + 44)) continue;
        const mi = Math.floor((mx - x0) / CELL), mj = Math.floor((mz - z0) / CELL), [di, dj] = FOUR[f], reach = Math.round(r / CELL), kind = V.ways[k % V.ways.length];
        for (let j = mj - reach - 2; j <= mj + reach + 2; j++) for (let i = mi - reach - 2; i <= mi + reach + 2; i++) {
          const x = (i - mi) * CELL, z = (j - mj) * CELL, an = Math.atan2(z, x);
          if (Math.hypot(x, z) < r + (noise(Math.cos(an) * 2 + 60 + k * 5, Math.sin(an) * 2 + 60) - 0.5) * 5) flat(i, j, V.rise);
        }
        for (let t = -2; t <= 2; t++) for (let s = reach - 3; s < reach + LONG[kind] + 2; s++) flat(mi + di * s + (dj ? t : 0), mj + dj * s + (di ? t : 0), s < reach ? V.rise : 0);
        way(kind, mi + di * reach, mj + dj * reach, di, dj, 0, V.rise);
        made.push({ x: mx, z: mz, r });
        tops.push({ i: mi, j: mj, k: 1, kind });
        break;
      }
    }
  }
  const tiered = !!V;
  const liftAt = (x, z) => {
    const u = Math.min(N - 1e-6, Math.max(0, (x - x0) / CELL)), v = Math.min(N - 1e-6, Math.max(0, (z - z0) / CELL)), i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j, o = (j * N + i) * 4;
    return (lift[o] + (lift[o + 1] - lift[o]) * fx) * (1 - fz) + (lift[o + 2] + (lift[o + 3] - lift[o + 2]) * fx) * fz;
  };
  /** How high the land is at a place: between the corners of the cell it is in (what is drawn, to the centimetre). */
  const heightAt = (x, z) => {
    const u = Math.min(N - 1e-6, Math.max(0, (x - x0) / CELL)), v = Math.min(N - 1e-6, Math.max(0, (z - z0) / CELL)), i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j, o = j * (N + 1) + i;
    return (heights[o] + (heights[o + 1] - heights[o]) * fx) * (1 - fz) + (heights[o + N + 1] + (heights[o + N + 2] - heights[o + N + 1]) * fx) * fz + (tiered ? liftAt(x, z) : 0);
  };
  /** How much higher the cell `b` stands than its neighbour `a` along the side they share (m: the tallest of it; 0 or less where one walks across). */
  const ledge = (a, b) => {
    const d = b - a, [p, q, r, s] = d === 1 ? [1, 0, 3, 2] : d === -1 ? [0, 1, 2, 3] : d === N ? [2, 0, 3, 1] : [0, 2, 1, 3];
    return Math.max(lift[b * 4 + q] - lift[a * 4 + p], lift[b * 4 + s] - lift[a * 4 + r]);
  };
  /** Is a cell beside a ledge, or on a ramp? (nothing is stood there by the land: no rock, no tree) */
  const edgy = (i, j) => {
    if (!tiered) return false;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const a = (j + dj) * N + i + di, o = a * 4;
      if (i + di < 1 || j + dj < 1 || i + di > N - 2 || j + dj > N - 2) continue;
      if (lift[o] !== lift[o + 1] || lift[o] !== lift[o + 2] || lift[o] !== lift[o + 3]) return true;
      if (Math.abs(ledge(a, a + 1)) > 0.01 || Math.abs(ledge(a, a + N)) > 0.01 || Math.abs(ledge(a + 1, a)) > 0.01 || Math.abs(ledge(a + N, a)) > 0.01) return true;
    }
    return false;
  };
  const edgyAt = (x, z, by = 0) => tiered && [[0, 0], [by, 0], [-by, 0], [0, by], [0, -by]].some(([ox, oz]) => edgy(Math.floor((x + ox - x0) / CELL), Math.floor((z + oz - z0) / CELL)));
  // ---- the way in: on the east side, a few steps from the edge; the territory stops short of it
  const entry = { x: entryX, y: heightAt(entryX, cz), z: cz, yaw: Math.PI / 2 };
  const box = [cx - R - 11, cz - R - 11, entryX - 24, cz + R + 11];
  // ---- rocks, in clusters: none on the way in
  const rocks = [];
  for (let k = 0; k < (def.rocks ?? 16); k++) {
    const a = rng() * TAU, d = Math.sqrt(rng()) * (R - 16), mx = cx + Math.cos(a) * d, mz = cz + Math.sin(a) * d, many = 2 + Math.floor(rng() * 5);
    for (let q = 0; q < many; q++) {
      const r = 1.1 + rng() * rng() * 2.6, x = mx + (rng() - 0.5) * 13, z = mz + (rng() - 0.5) * 13;
      if (!inside(x, z, r + 4) || Math.hypot(x - entry.x, z - entry.z) < 22 || onLake(x, z, r + 2) || edgyAt(x, z, r + 1.5) || rocks.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r + r) * 0.8)) continue;
      rocks.push({ x, y: heightAt(x, z), z, r, h: r * (1 + rng() * 0.9), turn: rng() * TAU, kind: rng() < 0.22 ? 1 : 0 });
    }
  }
  // ---- trees, in groves: each in the middle of a cell of its own, none on the way in, none on the ice
  const trees = [], trunks = new Set(), T = def.trees;
  for (let k = 0; T && k < T.groves; k++) {
    const a = rng() * TAU, d = Math.sqrt(rng()) * (R - 14), mx = cx + Math.cos(a) * d, mz = cz + Math.sin(a) * d, many = T.each[0] + Math.floor(rng() * (T.each[1] - T.each[0] + 1));
    for (let q = 0; q < many; q++) {
      const i = Math.floor((mx + (rng() - 0.5) * T.spread - x0) / CELL), j = Math.floor((mz + (rng() - 0.5) * T.spread - z0) / CELL), x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL;
      const v = Math.floor(rng() * T.kinds), s = 0.78 + rng() * 0.5, turn = rng() * TAU;
      // (never two side by side: a row of trunks would be a wall to the machines)
      const beside = [-1, 0, 1].some((dj) => [-1, 0, 1].some((di) => trunks.has((j + dj) * N + i + di)));
      if (i < 1 || j < 1 || i > N - 2 || j > N - 2 || beside || !inside(x, z, 7) || Math.hypot(x - entry.x, z - entry.z) < 20 || onLake(x, z, 2) || edgy(i, j) || rocks.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 2)) continue;
      trunks.add(j * N + i);
      trees.push({ x, y: heightAt(x, z), z, r: 0.5, v, s, turn });
    }
  }
  // ---- a city: streets in a grid — one runs along the middle, from the way in —, a block between four of them,
  // and on most blocks a building, or two side by side: boxes, each on whole cells that are nobody's
  const houses = [], built = new Set(), C = def.city;
  if (C) {
    const block = C.block || 6, street = C.street || 4, pitch = block + street, mid = Math.floor(N / 2), from = (mid + Math.ceil(street / 2)) % pitch, tall = C.high || [8, 30];
    const put = (i0, j0, w, l, h, v) => {
      const x = x0 + (i0 + w / 2) * CELL, z = z0 + (j0 + l / 2) * CELL;
      for (let j = j0; j < j0 + l; j++) for (let i = i0; i < i0 + w; i++) built.add(j * N + i);
      // (it stands a little into the ground: no light under it where the ground rolls)
      houses.push({ x, y: Math.min(heightAt(x - w * CELL / 2, z - l * CELL / 2), heightAt(x + w * CELL / 2, z - l * CELL / 2), heightAt(x - w * CELL / 2, z + l * CELL / 2), heightAt(x + w * CELL / 2, z + l * CELL / 2)) - 0.4, z, hw: (w * CELL) / 2, hl: (l * CELL) / 2, h, v });
    };
    for (let j0 = from - pitch; j0 + block < N; j0 += pitch) for (let i0 = from - pitch; i0 + block < N; i0 += pitch) {
      // (the same numbers are drawn for every block, built or not: one block more or less changes no other)
      const lot = rng(), split = rng(), a = rng(), b = rng(), va = Math.floor(rng() * 4), vb = Math.floor(rng() * 4);
      if (i0 < 1 || j0 < 1) continue;
      const x = x0 + (i0 + block / 2) * CELL, z = z0 + (j0 + block / 2) * CELL, half = (block * CELL) / 2;
      if (![[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([sx, sz]) => inside(x + sx * half, z + sz * half, 10)) || Math.hypot(x - entry.x, z - entry.z) < 34 || Math.hypot(x - cx, z - cz) < (C.plaza || 0) || lot < (C.open ?? 0.2)) continue;
      const ha = tall[0] + (tall[1] - tall[0]) * a * a, hb = tall[0] + (tall[1] - tall[0]) * b * b, part = Math.floor(block / 2);
      if (split < 0.3) { put(i0, j0, part, block, ha, va); put(i0 + part, j0, block - part, block, hb, vb); }
      else if (split < 0.6) { put(i0, j0, block, part, ha, va); put(i0, j0 + part, block, block - part, hb, vb); }
      else put(i0, j0, block, block, ha, va);
    }
  }
  const inHouse = (x, z, by = 0) => houses.some((o) => Math.abs(x - o.x) < o.hw + by && Math.abs(z - o.z) < o.hl + by);
  // ---- what is only looked at: numbers of its own, so that more or less of it changes nothing else. In a city
  // it stands along the walls, on the pavement; elsewhere anywhere on the land
  const decor = [], D = def.decor, own = rngOf((def.seed | 0) ^ 0x5eed);
  for (let k = 0; D && k < D.n; k++) {
    if (C && houses.length) {
      const o = houses[Math.floor(own() * houses.length)], side = Math.floor(own() * 4), along = own() * 2 - 1, v = Math.floor(own() * D.kinds), s = 0.85 + own() * 0.3, out = 1.3;
      const x = side < 2 ? o.x + (side ? 1 : -1) * (o.hw + out) : o.x + along * o.hw, z = side < 2 ? o.z + along * o.hl : o.z + (side === 3 ? 1 : -1) * (o.hl + out);
      if (!inside(x, z, 4) || inHouse(x, z, 0.4)) continue;
      // (it faces the street: its back to the wall)
      decor.push({ x, y: heightAt(x, z), z, v, s, turn: side === 0 ? -Math.PI / 2 : side === 1 ? Math.PI / 2 : side === 2 ? Math.PI : 0 });
      continue;
    }
    const a = own() * TAU, d = Math.sqrt(own()) * (R - 6), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, v = Math.floor(own() * D.kinds), s = 0.7 + own() * 0.7, turn = own() * TAU;
    if (!inside(x, z, 4) || onLake(x, z, 1) || Math.hypot(x - entry.x, z - entry.z) < 9 || edgyAt(x, z, 1) || rocks.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.6)) continue;
    decor.push({ x, y: heightAt(x, z), z, v, s, turn });
  }
  // ---- the ground as the rules know it
  const type = new Uint8Array(N * N), hgt = new Float32Array(N * N), link = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL, c = j * N + i;
    hgt[c] = heightAt(x, z);
    type[c] = inside(x, z, 3) && !trunks.has(c) && !built.has(c) && !rocks.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.7) ? LAND : NONE;
  }
  // (a walker gets from a cell to the next when both are land and the step between them is one it can take; across a
  // corner, when the two cells beside the corner are land too)
  const steps = (a, b, most) => type[a] === LAND && type[b] === LAND && Math.abs(hgt[a] - hgt[b]) <= most;
  // (…and a machine takes no ledge: it goes up and down by the ramps, or not at all)
  const level = (a, b) => !tiered || (Math.abs(ledge(a, b)) < 0.01 && Math.abs(ledge(b, a)) < 0.01);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const c = j * N + i;
    let bits = 0;
    if (i + 1 < N && steps(c, c + 1, 2.7) && level(c, c + 1)) bits |= 1;
    if (j + 1 < N && steps(c, c + N, 2.7) && level(c, c + N)) bits |= 2;
    if (i + 1 < N && j + 1 < N && steps(c, c + N + 1, 3.6) && type[c + 1] === LAND && type[c + N] === LAND && level(c, c + 1) && level(c, c + N) && level(c + 1, c + N + 1) && level(c + N, c + N + 1)) bits |= 4;
    if (i > 0 && j + 1 < N && steps(c, c + N - 1, 3.6) && type[c - 1] === LAND && type[c + N] === LAND && level(c, c - 1) && level(c, c + N) && level(c - 1, c + N - 1) && level(c + N, c + N - 1)) bits |= 8;
    link[c] = bits;
  }
  // ---- where a hero gets to from the way in, by what its legs can do: walking (a step of 0.6 m at most), hopping
  // (the low ledges), with the Spring Legs (the higher ones). Down, it drops from anything. (1: walked to, 2: wants
  // a hop on the way, 3: wants the Spring Legs, 0: nobody gets there)
  const reach = new Uint8Array(N * N);
  if (tiered) {
    const start = Math.floor((cz - z0) / CELL) * N + Math.floor((entryX - x0) / CELL);
    [0.62, HOP + 0.05, SPRING + 0.1].forEach((most, n) => {
      const todo = [start], seen = new Uint8Array(N * N);
      seen[start] = 1;
      while (todo.length) {
        const a = todo.pop();
        if (!reach[a]) reach[a] = n + 1;
        for (const d of [1, -1, N, -N]) { const b = a + d; if (b < 0 || b >= N * N || seen[b] || type[b] !== LAND || ledge(a, b) > most) continue; seen[b] = 1; todo.push(b); }
      }
    });
  } else for (let c = 0; c < N * N; c++) reach[c] = type[c] === LAND ? 1 : 0;
  // ---- what is found: a chest on each height (across from its way up), and — where the land has a gift — a vault
  // by its Guardian. Each with what its place asks of the legs.
  const chests = [], cellXZ = (c) => [x0 + ((c % N) + 0.5) * CELL, z0 + (Math.floor(c / N) + 0.5) * CELL];
  const clear = new Uint8Array(N * N); // (land, and away from any ledge)
  for (let c = 0; c < N * N; c++) clear[c] = type[c] === LAND && !edgy(c % N, Math.floor(c / N)) ? 1 : 0;
  const open = (c) => c >= 0 && c < N * N && clear[c] === 1;
  const near = (i, j) => { for (let r = 0; r < 7; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const c = (j + dj) * N + i + di; if (open(c)) return c; } return -1; };
  for (const t of tops) {
    const c = near(t.i, t.j);
    if (c < 0) continue;
    const [x, z] = cellXZ(c);
    chests.push({ x, y: heightAt(x, z), z, kind: 'chest', needs: reach[c] });
  }
  if (tiered && !bossAt) {
    // (its Guardian's ground: the open place furthest from the way in)
    let best = -1, far = 0;
    for (let c = 0; c < N * N; c++) {
      if (type[c] !== LAND || reach[c] !== 1) continue;
      const [x, z] = cellXZ(c), d = Math.hypot(x - entry.x, z - entry.z);
      if (d <= far || !inside(x, z, 26)) continue;
      let room = true;
      for (let dj = -4; dj <= 4 && room; dj++) for (let di = -4; di <= 4; di++) if (!open(c + dj * N + di)) { room = false; break; }
      if (room) { far = d; best = c; }
    }
    if (best >= 0) { const [x, z] = cellXZ(best); bossAt = { x, z }; }
  }
  if (def.gift && bossAt) {
    // (the vault: a few steps behind the Guardian, away from the way in)
    const a = Math.atan2(bossAt.z - entry.z, bossAt.x - entry.x), c = near(Math.floor((bossAt.x + Math.cos(a) * 13 - x0) / CELL), Math.floor((bossAt.z + Math.sin(a) * 13 - z0) / CELL));
    if (c >= 0) { const [x, z] = cellXZ(c); chests.push({ x, y: heightAt(x, z), z, kind: 'vault', gift: def.gift, needs: reach[c] }); }
  }
  const ground = new Ground({ W: N, H: N, x0, z0, cell: CELL, mark: def.seed | 0, type, hgt, link });
  const outline = [];
  for (let k = 0; k < 48; k++) { const a = (k / 48) * TAU, r = edgeAt(a) - 2.5; outline.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  return { def, N, cell: CELL, x0, z0, size, R, cx, cz, heights, heightAt, edgeAt, inside, ground, box, entry, outline, rocks, trees, decor, houses, lake, hills, noise,
    tiered, lift, ledge, reach, ways, chests, bossAt, depth: depthOf };
}
