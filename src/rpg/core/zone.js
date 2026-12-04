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
// and small things that are only looked at (`decor`: the rules know nothing of them).
import { Ground, NONE, LAND } from './ground.js';
import { rngOf } from './rng.js';

const TAU = Math.PI * 2, CELL = 2.5;

/**
 * Makes the land of a territory. `def` (../tables/territories.js, `zone`): `seed`, `size` (m: its side), `at`
 * ([x, z]: its middle, in the world), `floor` (m: how high its ground lies), `dunes` (m: how much it rolls),
 * `hills` (how many; `high`: [least, most] m; `wide`: [least, most] m across, halved), `rocks` (how many clusters
 * of them), `lake` ({ r, at: [x, z] from the middle }: a frozen one, flat), `trees` ({ groves, each: [least, most],
 * spread: m, kinds: how many sorts }), `decor` ({ n, kinds }: small things to look at).
 * → { def, N, cell, x0, z0, size, R, heights (the corners of its cells: (N + 1)² of them), heightAt(x, z), edgeAt(angle),
 *     ground (for the rules), box (the territory: [x0, z0, x1, z1]), entry ({ x, y, z, yaw }), outline ([[x, z], …]: as far
 *     as one walks), rocks ([{ x, y, z, r, h, turn, kind }]), trees ([{ x, y, z, r, v: which sort, s: how large, turn }]),
 *     decor ([{ x, y, z, v, s, turn }]), lake ({ x, z, r, y } or null), hills, noise(x, z) }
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
  /** How high the land is at a place: between the corners of the cell it is in (what is drawn, to the centimetre). */
  const heightAt = (x, z) => {
    const u = Math.min(N - 1e-6, Math.max(0, (x - x0) / CELL)), v = Math.min(N - 1e-6, Math.max(0, (z - z0) / CELL)), i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j, o = j * (N + 1) + i;
    return (heights[o] + (heights[o + 1] - heights[o]) * fx) * (1 - fz) + (heights[o + N + 1] + (heights[o + N + 2] - heights[o + N + 1]) * fx) * fz;
  };
  const inside = (x, z, by = 0) => Math.hypot(x - cx, z - cz) < edgeAt(Math.atan2(z - cz, x - cx)) - by;
  // ---- the way in: on the east side, a few steps from the edge; the territory stops short of it
  const entryX = cx + edgeAt(0) - 14, entry = { x: entryX, y: heightAt(entryX, cz), z: cz, yaw: Math.PI / 2 };
  const box = [cx - R - 11, cz - R - 11, entryX - 24, cz + R + 11];
  // ---- rocks, in clusters: none on the way in
  const rocks = [];
  for (let k = 0; k < (def.rocks ?? 16); k++) {
    const a = rng() * TAU, d = Math.sqrt(rng()) * (R - 16), mx = cx + Math.cos(a) * d, mz = cz + Math.sin(a) * d, many = 2 + Math.floor(rng() * 5);
    for (let q = 0; q < many; q++) {
      const r = 1.1 + rng() * rng() * 2.6, x = mx + (rng() - 0.5) * 13, z = mz + (rng() - 0.5) * 13;
      if (!inside(x, z, r + 4) || Math.hypot(x - entry.x, z - entry.z) < 22 || onLake(x, z, r + 2) || rocks.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r + r) * 0.8)) continue;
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
      if (i < 1 || j < 1 || i > N - 2 || j > N - 2 || beside || !inside(x, z, 7) || Math.hypot(x - entry.x, z - entry.z) < 20 || onLake(x, z, 2) || rocks.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 2)) continue;
      trunks.add(j * N + i);
      trees.push({ x, y: heightAt(x, z), z, r: 0.5, v, s, turn });
    }
  }
  // ---- what is only looked at: numbers of its own, so that more or less of it changes nothing else
  const decor = [], D = def.decor, own = rngOf((def.seed | 0) ^ 0x5eed);
  for (let k = 0; D && k < D.n; k++) {
    const a = own() * TAU, d = Math.sqrt(own()) * (R - 6), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, v = Math.floor(own() * D.kinds), s = 0.7 + own() * 0.7, turn = own() * TAU;
    if (!inside(x, z, 4) || onLake(x, z, 1) || Math.hypot(x - entry.x, z - entry.z) < 9 || rocks.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.6)) continue;
    decor.push({ x, y: heightAt(x, z), z, v, s, turn });
  }
  // ---- the ground as the rules know it
  const type = new Uint8Array(N * N), hgt = new Float32Array(N * N), link = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL, c = j * N + i;
    hgt[c] = heightAt(x, z);
    type[c] = inside(x, z, 3) && !trunks.has(c) && !rocks.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.7) ? LAND : NONE;
  }
  // (a walker gets from a cell to the next when both are land and the step between them is one it can take; across a
  // corner, when the two cells beside the corner are land too)
  const steps = (a, b, most) => type[a] === LAND && type[b] === LAND && Math.abs(hgt[a] - hgt[b]) <= most;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const c = j * N + i;
    let bits = 0;
    if (i + 1 < N && steps(c, c + 1, 2.7)) bits |= 1;
    if (j + 1 < N && steps(c, c + N, 2.7)) bits |= 2;
    if (i + 1 < N && j + 1 < N && steps(c, c + N + 1, 3.6) && type[c + 1] === LAND && type[c + N] === LAND) bits |= 4;
    if (i > 0 && j + 1 < N && steps(c, c + N - 1, 3.6) && type[c - 1] === LAND && type[c + N] === LAND) bits |= 8;
    link[c] = bits;
  }
  const ground = new Ground({ W: N, H: N, x0, z0, cell: CELL, mark: def.seed | 0, type, hgt, link });
  const outline = [];
  for (let k = 0; k < 48; k++) { const a = (k / 48) * TAU, r = edgeAt(a) - 2.5; outline.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  return { def, N, cell: CELL, x0, z0, size, R, cx, cz, heights, heightAt, edgeAt, inside, ground, box, entry, outline, rocks, trees, decor, lake, hills, noise };
}
