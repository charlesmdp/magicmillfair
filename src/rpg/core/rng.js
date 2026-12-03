// Random numbers that can be told again: everything the rules draw — a pack, a hit, a drop — comes from a seed, so
// that an instance is the same wherever it runs (the page, the server) and a fight can be played again in a test.
// Pure JavaScript: nothing of the browser nor of three.js (as everything in this folder).

/** A number 0 ≤ n < 2³² from a few integers (the same in, the same out). */
export function hash(...ints) {
  let h = 0x9e3779b9;
  for (const v of ints) { h ^= v | 0; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16; }
  return h >>> 0;
}

/** A generator of numbers from a seed: rng() → 0 ≤ x < 1; with a few helpers. Its state is one integer (`rng.s`). */
export function rngOf(seed) {
  const rng = () => { let t = (rng.s = (rng.s + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  rng.s = seed | 0;
  /** A whole number from a to b, both included. */
  rng.int = (a, b) => a + Math.floor(rng() * (b - a + 1));
  /** A number from a to b. */
  rng.range = (a, b) => a + rng() * (b - a);
  /** One of a list. */
  rng.pick = (list) => list[Math.floor(rng() * list.length)];
  /** True once in `n` times on average (chance(0.25): a quarter of the time). */
  rng.chance = (p) => rng() < p;
  /** One of `table` ([[thing, weight], …]) by its weight. */
  rng.weighted = (table) => { let sum = 0; for (const [, w] of table) sum += w; let x = rng() * sum; for (const [thing, w] of table) { if ((x -= w) < 0) return thing; } return table[table.length - 1][0]; };
  return rng;
}
