// The components: drawing one when a machine falls, what it is called, what it gives, what a shell is worth with
// those it wears. Pure JavaScript, like the rest of this folder: the same draw on the page and on the server.
//
// A component is a handful of numbers — { b: base, l: level, r: rarity, a: [[affix, value], …], u: unique } —:
// everything else (its name, its lines, its colour) is worked out from them and from the tables (../tables/items.js).
import { SLOTS, RARITIES, STATS, BASES, AFFIXES, UNIQUES, DROPS } from '../tables/items.js';

const BASE_IDS = Object.keys(BASES), UNIQUE_IDS = Object.keys(UNIQUES);

/** A component drawn for a machine of level `level`. `luck`: per cent more chance of the better rarities. `atLeast`: never plainer than that rarity. */
export function rollItem(rng, level = 1, luck = 0, atLeast = 0) {
  // its rarity: the better ones weigh more with luck
  const table = RARITIES.map((r, i) => [i, r.weight * (i ? (1 + luck / 100) ** Math.min(i, 3) : 1)]);
  let rarity = Math.max(atLeast, rng.weighted(table));
  let unique = null;
  if (rarity >= 3) {
    // a unique of that rarity — if there is one; otherwise the best of the ordinary ones
    const of = UNIQUE_IDS.filter((id) => UNIQUES[id].rarity === rarity);
    if (of.length) unique = rng.pick(of); else rarity = 2;
  }
  const base = unique ? UNIQUES[unique].base : rng.pick(BASE_IDS), slot = BASES[base].slot;
  const item = { b: base, l: Math.max(1, Math.round(level)), r: rarity, a: [] };
  if (unique) item.u = unique;
  const [lo, hi] = RARITIES[rarity].affixes, want = rng.int(lo, hi);
  const pool = Object.keys(AFFIXES).filter((id) => !AFFIXES[id].slots || AFFIXES[id].slots.includes(slot));
  let pre = 0, suf = 0;
  for (let tries = 0; item.a.length < want && tries < 40; tries++) {
    const id = rng.pick(pool), A = AFFIXES[id];
    if (item.a.some(([got]) => got === id || AFFIXES[got].stat === A.stat)) continue; // (never the same stat twice)
    // (two words before the name at the most, two after)
    if (A.pre ? pre >= 2 : suf >= 2) continue;
    if (A.pre) pre++; else suf++;
    const grow = 1 + A.per * (item.l - 1), value = rng.range(A.range[0], A.range[1]) * grow;
    item.a.push([id, Math.max(1, Math.round(value))]);
  }
  return item;
}

/** Is this a component the tables know? (what comes from a page is looked at before it is believed) */
export function validItem(item) {
  if (!item || typeof item !== 'object' || !BASES[item.b] || !(item.r >= 0 && item.r < RARITIES.length) || !(item.l >= 1 && item.l <= 60) || !Array.isArray(item.a) || item.a.length > 4) return false;
  if (item.u !== undefined && (!UNIQUES[item.u] || UNIQUES[item.u].base !== item.b || UNIQUES[item.u].rarity !== item.r)) return false;
  if (item.r >= 3 && !item.u) return false;
  const slot = BASES[item.b].slot;
  return item.a.every((a) => Array.isArray(a) && AFFIXES[a[0]] && (!AFFIXES[a[0]].slots || AFFIXES[a[0]].slots.includes(slot)) && Number.isFinite(a[1]) && a[1] >= 1 && a[1] <= AFFIXES[a[0]].range[1] * (1 + AFFIXES[a[0]].per * 59) + 1);
}

export const slotOf = (item) => BASES[item.b].slot;
/** Its name: the words before, what it is, the words after — a unique has a name of its own. */
export function itemName(item) {
  if (item.u) return UNIQUES[item.u].name;
  const pre = item.a.filter(([id]) => AFFIXES[id].pre).map(([id]) => AFFIXES[id].pre), suf = item.a.filter(([id]) => AFFIXES[id].suf).map(([id]) => AFFIXES[id].suf);
  return [...pre, BASES[item.b].name, ...suf].join(' ');
}
/** What it gives: { stat: value }. */
export function itemStats(item, into = {}) {
  const add = (stat, v) => { into[stat] = (into[stat] || 0) + v; };
  for (const [stat, [at, per]] of Object.entries(BASES[item.b].gives)) add(stat, Math.round(at + per * (item.l - 1)));
  if (item.u) for (const [stat, v] of Object.entries(UNIQUES[item.u].gives)) add(stat, v);
  for (const [id, v] of item.a) add(AFFIXES[id].stat, v);
  return into;
}
/** Its lines, as they read: ['+12 Integrity', …] — and, for a unique, what it does. */
export function itemLines(item) {
  const lines = Object.entries(itemStats(item)).map(([stat, v]) => STATS[stat].replace('#', v));
  if (item.u) lines.push(UNIQUES[item.u].says);
  return lines;
}
/** A rough worth, to tell at a glance which of two is the better find. */
export const itemScore = (item) => Math.round((item.l * 2 + 6) * (1 + item.r * 0.8) + item.a.reduce((s, [id, v]) => s + (v / AFFIXES[id].range[1]) * 6, 0));

/** What a shell is given by what it wears: { stats: { stat: total }, fx: Set of the effects of its uniques }. `gear`: { slot: component or null }. */
export function gearTotals(gear) {
  const stats = {}, fx = new Set();
  for (const slot of SLOTS) {
    const item = gear?.[slot];
    if (!item) continue;
    itemStats(item, stats);
    if (item.u) fx.add(UNIQUES[item.u].fx);
  }
  return { stats, fx };
}

/** What a fallen machine leaves: a list of components (often none). `rank`: 0 normal … 3 legendary; `luck`: the finder's. */
export function dropsFor(rng, level, rank, luck = 0) {
  const out = [];
  if (!rng.chance(DROPS.chance[rank] ?? DROPS.chance[0])) return out;
  for (let n = DROPS.count[rank] ?? 1; n > 0; n--) out.push(rollItem(rng, level, luck + (DROPS.luck[rank] || 0)));
  return out;
}
