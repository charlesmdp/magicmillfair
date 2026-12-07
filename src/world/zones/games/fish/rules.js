// Fishing: the rules — what bites where and how often, how long it runs and what it weighs, when the float goes
// under, and the fight on the line. Nothing here draws anything, and nothing is left to the machine: a cast is told
// by one whole number (its seed), from which the bite, the catch and the way it fights all come — the same in every
// browser, and for the bot that plays it in the test. What there is to catch: species.js.
import { SPECIES, MESSAGES } from './species.js';

export const FISH = {
  name: 'Fishing',
  reach: [3, 13], // m: how near and how far the float lands
  depth: 0.55, // m of water it takes to fish in
  wait: [2.5, 9], // s before something bites; a better rod waits a little less
  nibble: 0.38, // the odds of a nibble before the bite (and of a second one after it): the float twitches — who strikes then has lost it
  strike: 1.2, // s to strike in, once the float is under
  step: 1 / 60,
  // how often each rarity bites (common … legendary), and by how much a better rod (the stick … the overkill)
  // helps each: the rare ones come to who has fished a lot
  odds: [0, 100, 40, 12, 3.2, 0.8],
  luck: [[1, 1, 1, 1, 1, 1], [1, 1, 1.1, 1.3, 1.5, 1.6], [1, 1, 1.2, 1.6, 2.1, 2.6], [1, 0.95, 1.3, 2, 3, 4], [1, 0.9, 1.4, 2.5, 4, 6]],
  things: 0.3, // a thing bites a third as often as a fish of its rarity
  // one catch in so many wears another coat: gold, or the green of the atom (a fish or an animal — not a thing)
  gold: 44, atomic: 66,
  // the fight: a bar one holds up (hold: it climbs; let go: it sinks) and what is on the hook, which goes where it
  // likes — the line comes in while it is in the bar, and goes out while it is not
  fight: {
    half: 0.2, // half the bar, of the whole height, for a common catch on the stick; less by `rare` for each rarity above, by `big` for a giant, more by `rod` for each better rod
    rare: 0.011, big: 0.016, rod: 0.011, least: 0.11, most: 0.235,
    up: 3.3, down: 2.9, drag: 3.1, // the bar: how hard it climbs, sinks (share of the height a second, a second), and is slowed
    begin: 0.3, // the line one has as the fight begins (of 1: landed)
    gain: [0.21, 0.12], drain: [0.21, 0.23], // a second, for what pulls least … most
    grace: 1.3, // s at the beginning during which nothing is lost
    long: 40, // s: it gets away in the end
  },
};

// (numbers drawn from whole numbers only: the same on every device)
export const stream = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/** How often each catch of `water` bites with rod `rod`: [{ s, w }], their weights summing to 1. */
export function oddsIn(water, rod = 0) {
  const list = SPECIES.filter((s) => s.waters.includes(water)).map((s) => ({ s, w: FISH.odds[s.rarity] * FISH.luck[clamp(rod, 0, 4)][s.rarity] * (s.kind === 'thing' ? FISH.things : 1) * s.often }));
  const sum = list.reduce((a, o) => a + o.w, 0);
  for (const o of list) o.w /= sum;
  return list;
}

/** How long it runs, said as one says it: 4 cm, 62 cm, 3.1 m, 12 m. */
export const lengthWords = (cm) => (cm < 100 ? `${cm < 10 ? Math.round(cm * 10) / 10 : Math.round(cm)} cm` : `${cm < 1000 ? (cm / 100).toFixed(1) : Math.round(cm / 100)} m`);
/** What it weighs, said as one says it: 40 g, 3.3 kg, 420 kg, 24 t. */
export const weightWords = (kg) => (kg < 1 ? `${Math.max(1, Math.round(kg * 1000))} g` : kg < 1000 ? `${kg < 10 ? kg.toFixed(1) : Math.round(kg)} kg` : `${(kg / 1000).toFixed(kg < 10000 ? 1 : 0)} t`);
/** Tiny, Big, Giant — or nothing, for one of the usual size. */
export const sizeWord = (s, cm) => { const up = (cm - s.size[1]) / (s.size[2] - s.size[1]), down = (s.size[1] - cm) / (s.size[1] - s.size[0]); return up >= 0.8 ? 'Giant' : up >= 0.42 ? 'Big' : down >= 0.7 ? 'Tiny' : ''; };

/**
 * A cast, whole: what will bite and when. → { seed, water, rod, wait (s before the float goes under), nibbles (when it
 * twitches before that: 0, 1 or 2 times), catch: { n, id, cm, kg, coat ('' | 'gold' | 'atomic'), says } }.
 */
export function cast(seed, water, rod = 0) {
  const r = stream(seed), odds = oddsIn(water, rod);
  let u = r(), s = odds[odds.length - 1].s;
  for (const o of odds) { if (u < o.w) { s = o.s; break; } u -= o.w; }
  // its length: round the usual one, seldom near the least or the most (a bell on each side of the usual)
  const z = Math.sqrt(-2 * Math.log(1 - r() * 0.999999)) * Math.cos(2 * Math.PI * r());
  const cm = clamp(z >= 0 ? s.size[1] * Math.exp((Math.log(s.size[2] / s.size[1]) / 2.3) * z) : s.size[1] * Math.exp((Math.log(s.size[1] / s.size[0]) / 2.3) * z), s.size[0], s.size[2]);
  const kg = (s.kind === 'thing' ? 22 : s.kind === 'animal' ? 9 : 14) * (cm / 100) ** 3;
  const c = r(), coat = s.kind === 'thing' ? '' : c < 1 / FISH.gold ? 'gold' : c < 1 / FISH.gold + 1 / FISH.atomic ? 'atomic' : '';
  const says = s.id === 'message' ? MESSAGES[Math.floor(r() * MESSAGES.length)] : s.line;
  const wait = lerp(FISH.wait[0], FISH.wait[1], r()) * (1 - 0.07 * clamp(rod, 0, 4)), nibbles = [];
  if (r() < FISH.nibble) { nibbles.push(wait * lerp(0.3, 0.6, r())); if (r() < FISH.nibble) nibbles.push(wait * lerp(0.7, 0.88, r())); }
  return { seed, water, rod, wait, nibbles, catch: { n: s.n, id: s.id, cm: Math.round(cm * 10) / 10, kg, coat, says } };
}

/** The fight for a catch: its state as it begins. `hook`: what cast() gave. */
export function startFight(hook) {
  const s = SPECIES[hook.catch.n], F = FISH.fight, big = sizeWord(s, hook.catch.cm) === 'Giant' ? 1 : sizeWord(s, hook.catch.cm) === 'Big' ? 0.5 : 0;
  return {
    r: stream((hook.seed ^ 0x51ed270b) >>> 0), s, t: 0,
    half: clamp(F.half - F.rare * (s.rarity - 1) - F.big * big + F.rod * clamp(hook.rod, 0, 4), F.least, F.most),
    bar: 0.3, v: 0, fish: 0.4, target: 0.62, until: 0.9, line: F.begin, inside: true, won: false, lost: false,
    gain: lerp(F.gain[0], F.gain[1], s.pull), drain: lerp(F.drain[0], F.drain[1], s.pull),
    // how fast it goes where it means to go, and how far a change of mind takes it (a thing only sinks and sways)
    speed: s.kind === 'thing' ? 0.16 + 0.1 * s.pull : 0.2 + 0.4 * s.pull + 0.3 * s.temper, range: s.kind === 'thing' ? 0.12 : 0.24 + 0.5 * s.temper,
    every: s.kind === 'thing' ? [2.2, 3.4] : [lerp(1.3, 0.34, s.temper), lerp(2.4, 0.8, s.temper)],
  };
}

/** One step of the fight (`dt` s); `hold`: the line is being reeled in. Mutates and returns the state. */
export function stepFight(f, dt, hold) {
  if (f.won || f.lost) return f;
  const F = FISH.fight;
  f.t += dt;
  // the bar: it climbs while one holds, sinks when one lets go, and stops dead at either end
  f.v += ((hold ? F.up : -F.down) - f.v * F.drag) * dt;
  f.bar += f.v * dt;
  if (f.bar < f.half) { f.bar = f.half; if (f.v < 0) f.v = 0; }
  if (f.bar > 1 - f.half) { f.bar = 1 - f.half; if (f.v > 0) f.v *= -0.25; }
  // what is on the hook: it goes where it means to go, and changes its mind
  if (f.t >= f.until) {
    // (a thing only sways, slowly, from low on the line to high and back: it is followed, not fought; a fish goes
    // anywhere — and comes away from an end it has reached)
    f.target = f.s.kind === 'thing' ? (f.fish > 0.52 ? 0.3 : 0.74) + (f.r() - 0.5) * f.range : clamp(f.fish + (f.r() - 0.5 + (0.5 - f.fish) * 0.5) * 2 * f.range, 0.06, 0.94);
    f.until = f.t + lerp(f.every[0], f.every[1], f.r());
  }
  const d = f.target - f.fish, go = f.speed * dt;
  f.fish += Math.abs(d) <= go ? d : Math.sign(d) * go;
  f.inside = Math.abs(f.fish - f.bar) <= f.half;
  if (f.inside) f.line += f.gain * dt; else if (f.t > F.grace) f.line -= f.drain * dt;
  f.line = clamp(f.line, 0, 1);
  if (f.line >= 1) f.won = true;
  else if (f.line <= 0 || f.t > F.long) f.lost = true;
  return f;
}

/** A bot's hand, for the test and for who watches it play: holds when what is on the hook is above where the bar is going. */
export const botHold = (f) => f.fish > f.bar + f.v * 0.16;
