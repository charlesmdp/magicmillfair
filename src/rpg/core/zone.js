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
 * it says — its box, its way in, its Guardian's own ground, how deep a place is, what is to be found there, its
 * places (`sites`).
 */
export const landOf = (T, zone, key = '') => ({ ...T, key, box: zone.box, entry: zone.entry, bossAt: zone.bossAt, depth: zone.depth, chests: zone.chests, sites: zone.sites });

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
   * a ramp, or shelves — each a hop over the one below, or each a spring. `base`: how high the ground below is;
   * `deep`: how many cells a shelf is deep.
   */
  const way = (kind, i, j, di, dj, base, rise, deep = 2, told = true) => {
    const wide = 3;
    if (kind === 'ramp') { const len = Math.ceil(rise / 0.8); run(i, j, di, dj, len, wide, base + rise, base); ways.push({ kind, i, j, di, dj, len }); return len; }
    const each = kind === 'hop' ? HOP : SPRING, n = Math.round(rise / each) - 1;
    for (let s = 0; s < n; s++) run(i + di * s * deep, j + dj * s * deep, di, dj, deep, wide, base + rise - each * (s + 1), base + rise - each * (s + 1));
    if (told) ways.push({ kind, i, j, di, dj, len: n * deep }); // (`ways`: the ways up the land's own relief — the steps of a tower are the tower's)
    return n * deep;
  };
  const FOUR = [[1, 0], [0, -1], [-1, 0], [0, 1]]; // east (the way in is there), north, west, south
  const LONG = V ? { ramp: Math.ceil(V.rise / 0.8), hop: (Math.round(V.rise / HOP) - 1) * 2, spring: (Math.round(V.rise / SPRING) - 1) * 2 } : {}; // (cells a way takes)
  let bossAt = null, depthOf = null;
  if (V?.kind === 'peak') {
    // a mountain of terraces, one inside the other, each `rise` m over the one below: its edge a little ragged,
    // and one way up each — a ramp first, facing the way in, then round the mountain, harder and harder
    const pi = Math.floor(N / 2 + (V.at?.[0] || 0) / CELL), pj = Math.floor(N / 2 + (V.at?.[1] || 0) / CELL), px = x0 + (pi + 0.5) * CELL, pz = z0 + (pj + 0.5) * CELL; // (in the middle of the land — or `at` m from it)
    V.radii.forEach((r, k) => {
      for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
        const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL, a = Math.atan2(z - pz, x - px);
        if (Math.hypot(x - px, z - pz) < r + (noise(Math.cos(a) * 3 + 40 + k * 7, Math.sin(a) * 3 + 40) - 0.5) * (V.ragged ?? 7)) flat(i, j, (k + 1) * V.rise);
      }
    });
    V.radii.forEach((r, k) => {
      const [di, dj] = FOUR[k % 4], top = (k + 1) * V.rise, base = k * V.rise, reach = Math.round(r / CELL);
      // (the ledge is cut straight where the way stands: five cells across, as far in as the terrace is sure to be —
      // and four cells of level ground at its foot, where one comes to it: on a narrow terrace they stand out from it)
      for (let t = -2; t <= 2; t++) for (let s = reach - 5; s < reach + LONG[V.ways[k]] + 4; s++) flat(pi + di * s + (dj ? t : 0), pj + dj * s + (di ? t : 0), s < reach ? top : base);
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
  // ---- places: named sites, each with its own ground and something to do there (the table says which: `sites`).
  // An outpost is a walled yard with one gate — a garrison holds it, and its cache opens once the garrison has
  // fallen; a beacon is a stepped tower one hops up, round and round, to be lit at its top; a ruin is what is left
  // of walls, with a cache among them; a cage holds a survivor, freed once its guards have fallen; a node is a root
  // of the corruption — a machine that stands there, to be destroyed; a camp is the survivors' own: a fire one rests
  // by. Each stands on level ground a hero walks or hops to, well away from the others and from the way in. Numbers
  // of their own: a land without any is the land it was.
  const sites = [], walls = [], built = new Set(), finds = [], spot = rngOf((def.seed | 0) ^ 0x517e5);
  {
    // (a site may stand on the floor of the land — or, on a mountain, on a terrace reached without stronger legs)
    const free = V?.kind === 'peak' ? (V.ways.indexOf('spring') < 0 ? V.ways.length : V.ways.indexOf('spring')) * V.rise : 0;
    const HALF = { outpost: 5, beacon: 5, ruin: 5, cage: 3, node: 3, camp: 4 }; // (cells from its middle to its edge)
    /** The lift of a cell when its four corners agree — NaN on a ramp. */
    const levelCell = (i, j) => { const o = (j * N + i) * 4; return lift[o] === lift[o + 1] && lift[o] === lift[o + 2] && lift[o] === lift[o + 3] ? lift[o] : NaN; };
    /** Is the square of cells round (si, sj), `half` cells each way, level ground of the land — all at one height it may stand at, off the ice? → that height, or NaN */
    const plain = (si, sj, half) => {
      const lv = levelCell(si, sj);
      if (!(lv <= free + 1e-6)) return NaN;
      for (let j = sj - half; j <= sj + half; j++) for (let i = si - half; i <= si + half; i++) {
        if (i < 2 || j < 2 || i > N - 3 || j > N - 3 || levelCell(i, j) !== lv) return NaN;
        const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL;
        if (!inside(x, z, 9) || onLake(x, z, 3)) return NaN;
      }
      return lv;
    };
    /** The ground that rolls is pressed flat under a site, and eased back to itself round it. */
    const flatten = (si, sj, half) => {
      let sum = 0, n = 0;
      for (let j = sj - half; j <= sj + half + 1; j++) for (let i = si - half; i <= si + half + 1; i++) { sum += heights[j * (N + 1) + i]; n++; }
      const mean = sum / n, ease = 5;
      for (let j = sj - half - ease; j <= sj + half + 1 + ease; j++) for (let i = si - half - ease; i <= si + half + 1 + ease; i++) {
        if (i < 0 || j < 0 || i > N || j > N || onLake(x0 + i * CELL, z0 + j * CELL, CELL)) continue; // (the ice stays as flat as it is)
        const d = Math.max(sj - half - j, j - (sj + half + 1), si - half - i, i - (si + half + 1), 0), t = Math.min(1, d / ease), o = j * (N + 1) + i;
        heights[o] = mean + (heights[o] - mean) * t * t * (3 - 2 * t);
      }
    };
    /** A run of wall: `len` cells from (i0, j0) along (di, dj), `h` m tall. Its cells are nobody's. */
    const wallRun = (i0, j0, di, dj, len, h, v) => {
      if (len <= 0) return;
      for (let s = 0; s < len; s++) built.add((j0 + dj * s) * N + i0 + di * s);
      const i1 = i0 + di * (len - 1), j1 = j0 + dj * (len - 1);
      walls.push({ x: x0 + ((i0 + i1) / 2 + 0.5) * CELL, z: z0 + ((j0 + j1) / 2 + 0.5) * CELL, hw: ((Math.abs(i1 - i0) + 1) * CELL) / 2, hl: ((Math.abs(j1 - j0) + 1) * CELL) / 2, h, v, wall: 1 });
    };
    /** Every other cell of the land, the nearest to a point first. */
    const nearest = (tx, tz) => {
      const list = [];
      for (let j = 8; j < N - 8; j += 2) for (let i = 8; i < N - 8; i += 2) list.push([i, j, Math.hypot(x0 + (i + 0.5) * CELL - tx, z0 + (j + 0.5) * CELL - tz)]);
      return list.sort((p, q) => p[2] - q[2] || p[1] - q[1] || p[0] - q[0]);
    };
    (def.sites || []).forEach((want, id) => {
      const half = HALF[want.kind] || 5, span = (half + 0.5) * CELL, camp = want.kind === 'camp';
      // (a camp of survivors is not put by chance: it stands as near as there is room to a third of the way from the
      // middle of the land to its way in — one comes by it —, and it may stand a little nearer the other places)
      const near = camp ? nearest(cx + (entryX - cx) * 0.35, cz) : null;
      for (let tries = 0; tries < (camp ? near.length : 700); tries++) {
        let si, sj, turn = 0;
        if (camp) [si, sj] = near[tries];
        else { const a = spot() * TAU, d = (0.16 + spot() * 0.7) * R; turn = Math.floor(spot() * 4); si = Math.floor((cx + Math.cos(a) * d - x0) / CELL); sj = Math.floor((cz + Math.sin(a) * d - z0) / CELL); }
        const x = x0 + (si + 0.5) * CELL, z = z0 + (sj + 0.5) * CELL;
        if (Math.hypot(x - entryX, z - cz) < span + (camp ? 44 : 58) || sites.some((o) => Math.hypot(o.x - x, o.z - z) < o.span + span + (camp ? 26 : 32))) continue;
        const lv = plain(si, sj, half + (camp ? 2 : 3));
        if (Number.isNaN(lv)) continue;
        flatten(si, sj, half);
        const site = { id, kind: want.kind, name: want.name || '', x, z, i: si, j: sj, half, span, r: span * 1.2, level: lv };
        if (want.kind === 'outpost') {
          // its walls: the edge of the square, but for a gate three cells wide in the middle of the side that looks
          // at the middle of the land; a taller block at each corner
          const g = Math.abs(cx - x) > Math.abs(cz - z) ? (cx > x ? 0 : 2) : (cz > z ? 3 : 1), tall = 2.6;
          FOUR.forEach(([di, dj], f) => {
            // (the side that looks along (di, dj): its cells run across that)
            const ax = dj ? 1 : 0, az = di ? 1 : 0, bi = si + di * half, bj = sj + dj * half;
            if (f === g) { wallRun(bi - ax * (half - 1), bj - az * (half - 1), ax, az, half - 2, tall, 0); wallRun(bi + ax * 2, bj + az * 2, ax, az, half - 2, tall, 0); }
            else wallRun(bi - ax * (half - 1), bj - az * (half - 1), ax, az, half * 2 - 1, tall, 0);
          });
          for (const [ci, cj] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) wallRun(si + ci * half, sj + cj * half, 1, 0, 1, tall + 1.6, 1);
          const [gi, gj] = FOUR[g];
          site.gate = { x: x + gi * (half + 2) * CELL, z: z + gj * (half + 2) * CELL, f: g };
          site.camp = { x, z };
          finds.push({ kind: 'chest', site: id, sealed: 1, i: si, j: sj });
        } else if (want.kind === 'beacon') {
          // five steps of rock, each a ledge too tall to hop but for one shelf — on a side of its own: one goes
          // round the tower as one climbs it
          const rise = HOP * 2, steps = [5, 4, 3, 2, 1];
          steps.forEach((hf, k) => { for (let j = sj - hf; j <= sj + hf; j++) for (let i = si - hf; i <= si + hf; i++) flat(i, j, lv + (k + 1) * rise); });
          steps.forEach((hf, k) => { const [di, dj] = FOUR[(turn + k) % 4]; way('hop', si + di * (hf + 1), sj + dj * (hf + 1), di, dj, lv + k * rise, rise, 1, false); });
          const [di, dj] = FOUR[turn % 4];
          site.gate = { x: x + di * (half + 2) * CELL, z: z + dj * (half + 2) * CELL, f: turn % 4 }; // (at the foot of its first shelf)
          site.top = lv + steps.length * rise;
          finds.push({ kind: 'beacon', site: id, i: si, j: sj, wide: 1.5 * CELL - 0.15 }); // (lit from anywhere on its top: three cells by three)
        } else if (want.kind === 'cage' || want.kind === 'node') {
          // a small place machines hold: a survivor in its cage, to be freed once they have fallen — or a root of
          // the corruption, a machine that stands there and is to be destroyed. Their camp is on the side one comes from
          const side = cx > x ? 1 : -1;
          site.gate = { x: x + side * (half + 2) * CELL, z, f: side > 0 ? 0 : 2 };
          site.camp = { x: x + side * (want.kind === 'cage' ? 2 : 0) * CELL, z };
          if (want.kind === 'cage') finds.push({ kind: 'survivor', site: id, sealed: 1, i: si, j: sj });
        } else if (want.kind === 'camp') {
          // a camp of survivors: a fire, a tent — nothing of the machines' is there, and one rests by its fire
          const side = cx > x ? 1 : -1;
          site.gate = { x: x + side * (half + 2) * CELL, z, f: side > 0 ? 0 : 2 };
        } else {
          // what is left of two or three rooms: runs of wall of all heights, gaps between them — and a way in
          for (let room = 0, rooms = 2 + Math.floor(spot() * 2); room < rooms; room++) {
            const w = 2 + Math.floor(spot() * 3), l = 2 + Math.floor(spot() * 3), oi = si + Math.round((spot() - 0.5) * (half * 2 - w * 2)), oj = sj + Math.round((spot() - 0.5) * (half * 2 - l * 2)), door = Math.floor(spot() * 4);
            FOUR.forEach(([di, dj], f) => {
              const ax = dj ? 1 : 0, az = di ? 1 : 0, reach = di ? w : l, across = di ? l : w, bi = oi + di * reach, bj = oj + dj * reach;
              let from = -across, len = 0;
              for (let t = -across; t <= across + 1; t++) {
                // (a gap: by chance, at its door — and nothing stands on the row and the column of the middle of the place: one walks in from four sides)
                const gap = t > across || spot() < 0.3 || (f === door && Math.abs(t) < 1) || bi + ax * t === si || bj + az * t === sj;
                if (!gap) { if (!len) from = t; len++; continue; }
                if (len) wallRun(bi + ax * from, bj + az * from, ax, az, len, 1.1 + spot() * 2.6, 2 + Math.floor(spot() * 2));
                len = 0;
              }
            });
          }
          site.gate = { x, z, f: 0 };
          finds.push({ kind: 'chest', site: id, i: si, j: sj });
        }
        sites.push(site);
        break;
      }
    });
  }
  const inSite = (x, z, by = 0) => sites.some((o) => Math.abs(x - o.x) < o.span + by && Math.abs(z - o.z) < o.span + by);
  // ---- what stands at the places, to be looked at (../play/Zone.js draws it: DRESS). In the yard of an outpost a
  // watchtower, a console and a cooler, lamps at its gate; a console and a lamp at the foot of a beacon; a lamp over
  // a cage; crystals of the corruption round a root, and creeping into a ruin; a fire, a tent and what a camp needs
  // where survivors hold out. Numbers of their own: more or less of it changes nothing else. What is big stands on
  // cells that are nobody's.
  const dressed = [], trim = rngOf((def.seed | 0) ^ 0xd2e55);
  {
    /** One of them: `kind`, on the cell (ci, cj) — `dx`, `dz` m from its middle —, turned `turn`, `s` times its size, the `v`-th of its sort; `block`: its cell is nobody's. */
    const put = (kind, ci, cj, turn, { s = 1, v = 0, dx = 0, dz = 0, block = false } = {}) => {
      if (ci < 3 || cj < 3 || ci > N - 4 || cj > N - 4 || built.has(cj * N + ci)) return;
      if (block) built.add(cj * N + ci);
      dressed.push({ kind, v, i: ci, j: cj, dx, dz, turn, s });
    };
    for (const o of sites) {
      // (the side one comes to it from; across it; turned that way)
      const [gi, gj] = FOUR[o.gate.f], ai = gj ? 1 : 0, aj = gi ? 1 : 0, face = Math.atan2(gi, gj);
      if (o.kind === 'outpost') {
        put('tower', o.i - gi * 3 + ai * 3, o.j - gj * 3 + aj * 3, face, { block: true });
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) built.add((o.j - gj * 3 + aj * 3 + j) * N + o.i - gi * 3 + ai * 3 + i); // (it is three cells across)
        put('console', o.i - gi * 4, o.j - gj * 4, face, { block: true });
        put('cooler', o.i - gi * 4 - ai * 3, o.j - gj * 4 - aj * 3, face, { block: true });
        for (const t of [-2, 2]) put('lamp', o.i + gi * 6 + ai * t, o.j + gj * 6 + aj * t, face);
      } else if (o.kind === 'beacon') {
        put('console', o.i + gi * 7 + ai * 3, o.j + gj * 7 + aj * 3, face, { block: true });
        put('lamp', o.i + gi * 7 - ai * 3, o.j + gj * 7 - aj * 3, face);
      } else if (o.kind === 'cage') {
        put('lamp', o.i + ai, o.j + aj, face);
      } else if (o.kind === 'node') {
        for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + trim() * 0.5, d = 3.4 + trim() * 3.6; put('crystal', o.i, o.j, trim() * TAU, { v: k % 2, dx: Math.cos(a) * d, dz: Math.sin(a) * d, s: 0.8 + trim() * 1.9 }); }
      } else if (o.kind === 'ruin') {
        for (let k = 0, n = 4 + Math.floor(trim() * 3); k < n; k++) put('crystal', o.i + Math.round((trim() - 0.5) * 8), o.j + Math.round((trim() - 0.5) * 8), trim() * TAU, { v: k % 2, dx: (trim() - 0.5) * 1.6, dz: (trim() - 0.5) * 1.6, s: 0.6 + trim() * 1.1 });
      } else if (o.kind === 'camp') {
        // (the fire in the middle; the tent behind it, three cells long, its mouth to the fire; the rest round them)
        put('fire', o.i, o.j, 0);
        put('tent', o.i - gi * 3, o.j - gj * 3, face, { block: true });
        for (const t of [-1, 1]) built.add((o.j - gj * (3 + t)) * N + o.i - gi * (3 + t));
        put('tank', o.i - gi * 3 + ai * 2, o.j - gj * 3 + aj * 2, trim() * TAU, { block: true });
        put('radio', o.i - gi + ai * 2, o.j - gj + aj * 2, face - 0.5);
        put('lamp', o.i + gi * 2 - ai * 3, o.j + gj * 2 - aj * 3, face);
      }
    }
  }
  const tiered = !!V || sites.some((o) => o.kind === 'beacon');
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
      if (!inside(x, z, r + 4) || Math.hypot(x - entry.x, z - entry.z) < 22 || onLake(x, z, r + 2) || edgyAt(x, z, r + 1.5) || inSite(x, z, r + 2.5) || rocks.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r + r) * 0.8)) continue;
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
      if (i < 1 || j < 1 || i > N - 2 || j > N - 2 || beside || !inside(x, z, 7) || Math.hypot(x - entry.x, z - entry.z) < 20 || onLake(x, z, 2) || edgy(i, j) || inSite(x, z, 2.5) || rocks.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 2)) continue;
      trunks.add(j * N + i);
      trees.push({ x, y: heightAt(x, z), z, r: 0.5, v, s, turn });
    }
  }
  // ---- a city: streets in a grid — one runs along the middle, from the way in —, a block between four of them,
  // and on most blocks a building, or two side by side: boxes, each on whole cells that are nobody's
  const houses = [], C = def.city;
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
      if (![[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([sx, sz]) => inside(x + sx * half, z + sz * half, 10)) || Math.hypot(x - entry.x, z - entry.z) < 34 || Math.hypot(x - cx, z - cz) < (C.plaza || 0) || lot < (C.open ?? 0.2) || inSite(x, z, half + 5)) continue;
      const ha = tall[0] + (tall[1] - tall[0]) * a * a, hb = tall[0] + (tall[1] - tall[0]) * b * b, part = Math.floor(block / 2);
      if (split < 0.3) { put(i0, j0, part, block, ha, va); put(i0 + part, j0, block - part, block, hb, vb); }
      else if (split < 0.6) { put(i0, j0, block, part, ha, va); put(i0, j0 + part, block, block - part, hb, vb); }
      else put(i0, j0, block, block, ha, va);
    }
  }
  // (the walls of the sites are boxes like them — plain ones: no window —, standing a little into the ground)
  for (const w of walls) houses.push({ ...w, y: Math.min(heightAt(w.x - w.hw, w.z - w.hl), heightAt(w.x + w.hw, w.z - w.hl), heightAt(w.x - w.hw, w.z + w.hl), heightAt(w.x + w.hw, w.z + w.hl)) - 0.4, h: w.h + 0.4 });
  const inHouse = (x, z, by = 0) => houses.some((o) => Math.abs(x - o.x) < o.hw + by && Math.abs(z - o.z) < o.hl + by);
  // ---- what is only looked at: numbers of its own, so that more or less of it changes nothing else. In a city
  // it stands along the walls, on the pavement; elsewhere anywhere on the land
  const decor = [], D = def.decor, own = rngOf((def.seed | 0) ^ 0x5eed);
  for (let k = 0; D && k < D.n; k++) {
    if (C && houses.length > walls.length) {
      const o = houses[Math.floor(own() * (houses.length - walls.length))], side = Math.floor(own() * 4), along = own() * 2 - 1, v = Math.floor(own() * D.kinds), s = 0.85 + own() * 0.3, out = 1.3;
      const x = side < 2 ? o.x + (side ? 1 : -1) * (o.hw + out) : o.x + along * o.hw, z = side < 2 ? o.z + along * o.hl : o.z + (side === 3 ? 1 : -1) * (o.hl + out);
      if (!inside(x, z, 4) || inHouse(x, z, 0.4)) continue;
      // (it faces the street: its back to the wall)
      decor.push({ x, y: heightAt(x, z), z, v, s, turn: side === 0 ? -Math.PI / 2 : side === 1 ? Math.PI / 2 : side === 2 ? Math.PI : 0 });
      continue;
    }
    const a = own() * TAU, d = Math.sqrt(own()) * (R - 6), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, v = Math.floor(own() * D.kinds), s = 0.7 + own() * 0.7, turn = own() * TAU;
    if (!inside(x, z, 4) || onLake(x, z, 1) || Math.hypot(x - entry.x, z - entry.z) < 9 || edgyAt(x, z, 1) || inSite(x, z, 1) || rocks.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.6)) continue;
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
  const reach = new Uint8Array(N * N), ground0 = (x, z) => Math.min(N - 1, Math.max(0, Math.floor((z - z0) / CELL))) * N + Math.min(N - 1, Math.max(0, Math.floor((x - x0) / CELL)));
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
  for (let c = 0; c < N * N; c++) clear[c] = type[c] === LAND && !edgy(c % N, Math.floor(c / N)) && !inSite(x0 + ((c % N) + 0.5) * CELL, z0 + (Math.floor(c / N) + 0.5) * CELL, 12) ? 1 : 0;
  const open = (c) => c >= 0 && c < N * N && clear[c] === 1;
  const near = (i, j) => { for (let r = 0; r < 7; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const c = (j + dj) * N + i + di; if (open(c)) return c; } return -1; };
  for (const t of tops) {
    const c = near(t.i, t.j);
    if (c < 0) continue;
    const [x, z] = cellXZ(c);
    chests.push({ x, y: heightAt(x, z), z, kind: 'chest', needs: reach[c] });
  }
  // (what the places hold: the cache of an outpost — sealed while its garrison stands —, the one among a ruin's walls,
  // the top of a beacon; and what each place asks of the legs)
  for (const f of finds) {
    const c = f.j * N + f.i, [x, z] = cellXZ(c);
    chests.push({ x, y: heightAt(x, z), z, kind: f.kind, site: f.site, needs: reach[c], ...(f.sealed && { sealed: 1 }), ...(f.wide && { wide: f.wide }) });
  }
  for (const o of sites) { o.y = heightAt(o.x, o.z); o.needs = reach[ground0(o.gate.x, o.gate.z)] || 0; }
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
  // ---- trails: the ways trodden from the way in to the places, and from one to the next — the machines' own ways
  // (no ledge on them). The rules know nothing of them: the page draws them on the ground, and on the land's map.
  const trail = new Uint8Array(N * N);
  if (sites.length) {
    const joined = [[entry.x - 4, entry.z]], todo = sites.map((o) => [o.gate.x, o.gate.z]);
    if (bossAt) todo.push([bossAt.x, bossAt.z]);
    while (todo.length) {
      // (the nearest place not yet joined, from the nearest that is)
      let best = null;
      todo.forEach((t, k) => { for (const f of joined) { const d = Math.hypot(t[0] - f[0], t[1] - f[1]); if (!best || d < best.d) best = { k, f, d }; } });
      const [t] = todo.splice(best.k, 1), a = ground.cellAt(best.f[0], best.f[1]), b = ground.cellAt(t[0], t[1]), walked = a >= 0 && b >= 0 ? ground.path(a, b, 40000) : null;
      if (walked) { for (const c of walked) trail[c] = 1; joined.push(t); }
    }
  }
  const outline = [];
  for (let k = 0; k < 48; k++) { const a = (k / 48) * TAU, r = edgeAt(a) - 2.5; outline.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  // (what dresses the places, where it stands in the world)
  const dress = dressed.map((t) => { const x = x0 + (t.i + 0.5) * CELL + t.dx, z = z0 + (t.j + 0.5) * CELL + t.dz; return { kind: t.kind, v: t.v, x, y: heightAt(x, z), z, turn: t.turn, s: t.s }; });
  return { def, N, cell: CELL, x0, z0, size, R, cx, cz, heights, heightAt, edgeAt, inside, ground, box, entry, outline, rocks, trees, decor, houses, lake, hills, noise,
    tiered, lift, ledge, reach, ways, chests, bossAt, depth: depthOf, sites, trail, dress };
}
