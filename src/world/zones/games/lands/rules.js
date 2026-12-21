// World in Pieces: a planet of 130 lands in seven regions, and seven empires that would each have all of it. A year
// is four seasons, a season a turn for each empire in its order. Gold comes in every spring — from the lands one
// holds, the cities more, and a bonus for a whole region —, and buys armies (raised in the cities one holds), ships
// (they carry armies from a coast to any coast, and fight nobody), forts and spies. Armies march from a land to a
// neighbour — never across a border that mountains or a lake shut, but across a ford — and take it if they beat
// who holds it; in winter, ice and mountains are harder to take. The seven empires differ: what an army and a ship cost them, how they attack and defend, and a
// way of their own. Whoever holds more than half the planet has won. Its rules, without a renderer: the game, its
// checks and the empires that play by themselves read them. Nothing is left to chance but the seed of the game:
// the same orders, on any page, give the same world.
import { LANDS, REGIONS } from './planet.js';

export const WORLD = {
  name: 'World in Pieces',
  at: { x: 0, y: 140, z: -1700 }, // the middle of the planet: high over the sea north of the island, far from everything of the fair (and within the 2 km the relay carries of where a visitor is)
  radius: 30, // m: the planet, as it is shown
  gate: { x: 22, z: 116, yaw: 0 }, // where one asks to play: on the grass at the foot of the wooded slope south-west of The Nuclear Cave, beside the arch of the board game
  every: 30, // s: a table is made up every so often, on the clock everybody shares
  seasons: ['Spring', 'Summer', 'Autumn', 'Winter'],
  win: 66, // lands: whoever holds so many has won (more than half of the 130)
  years: 40, // after so many, whoever holds the most has won
  carry: 4, // armies a ship carries (the sailors' carry more)
  spy: 2, fort: 3, forts: 3, // what a spy costs, a level of fort; how many levels a land may have
  fortified: 0.5, // each level of fort makes a land worth so much more to defend
  landing: 0.75, ford: 0.9, // what an attack from ships is worth, and one across a ford
  winter: 0.8, // …and, in winter, one on ice or on mountains — but the Frost Guard's
  home: { armies: 5, gold: 6 }, // what an empire begins with, in its home
  step: 1 / 30,
};
/** The ground of a land (as planet.js numbers it): its name, and what it is worth to who defends it. */
export const TERRAIN = [{ name: 'plains', def: 1 }, { name: 'forest', def: 1.15 }, { name: 'hills', def: 1.3 }, { name: 'mountains', def: 1.6 }, { name: 'desert', def: 1.1 }, { name: 'marsh', def: 1.2 }, { name: 'ice', def: 1.25 }];
/**
 * The seven empires, each at home in the region of its number. `army`, `ship`: what one costs it; `carry`: armies
 * a ship of its own carries; `atk`, `def`: what one of its armies is worth attacking, defending; `way`: what it
 * alone does (see the rules below); `tone`: its colour.
 */
export const EMPIRES = [
  { id: 'frost', name: 'The Frost Guard', army: 3, ship: 6, carry: 4, atk: 1.0, def: 1.2, tone: [0.82, 0.9, 1.0], way: 'Hard to dislodge: its armies defend ice and mountains half as well again, and winter does not hinder them. Slow to come out of the far north.' },
  { id: 'tide', name: 'The Tide Wardens', army: 3, ship: 3, carry: 6, atk: 1.0, def: 1.0, tone: [0.2, 0.75, 0.8], way: 'Sailors: their ships cost half and carry six armies, and they land from the sea as if they had marched. Their home is reached by sea alone.' },
  { id: 'brass', name: 'The Brass Host', army: 2, ship: 5, carry: 4, atk: 0.82, def: 0.88, tone: [0.95, 0.72, 0.2], way: 'Numerous: an army costs them two gold, not three — each is worth a little less.' },
  { id: 'ohm', name: 'The Ohm Riders', army: 3, ship: 5, carry: 4, atk: 1.25, def: 0.85, tone: [0.9, 0.3, 0.2], way: 'Raiders: the best attack there is, better still on plains and desert — and a poor defence.' },
  { id: 'foundry', name: 'The Foundry League', army: 3, ship: 5, carry: 4, atk: 1.0, def: 1.1, tone: [0.55, 0.57, 0.62], way: 'Builders: a fort costs them two gold, and each of their cities yields one more.' },
  { id: 'quiet', name: 'The Quiet Hand', army: 3, ship: 5, carry: 4, atk: 1.05, def: 1.0, tone: [0.5, 0.35, 0.8], way: 'Spies: they pay nothing to spy, always know what stands beside their lands, and strike harder at a land they have spied on.' },
  { id: 'deep', name: 'The Deep Miners', army: 3, ship: 4, carry: 4, atk: 1.0, def: 1.05, tone: [0.35, 0.7, 0.4], way: 'Tunnellers: their armies cross the borders that mountains and lakes shut to everybody else.' },
];
export const N = LANDS.length;
const FROST = 0, TIDE = 1, OHM = 3, FOUNDRY = 4, QUIET = 5, DEEP = 6;

const rng32 = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hash = (a, b) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
/** The lands of each region. */
export const REGION_LANDS = REGIONS.map((_, r) => LANDS.map((l, i) => (l.region === r ? i : -1)).filter((i) => i >= 0));
/** The home of each empire: the land of its region that is its capital. */
export const HOMES = REGIONS.map((_, r) => LANDS.findIndex((l) => l.region === r && l.city === 2));

/**
 * A new game: { seed, year (from 1), season (0 spring … 3 winter), turn (the empire whose turn it is), own (land →
 * empire, -1: nobody's), arm (armies in each land), fort (0 to 3), ships (docked in each land: its holder's),
 * idle (the armies of each land that have not marched this turn: the holder's alone are counted), docked (ships
 * that have not sailed this turn), gold (empire → gold), alive, spied (empire → the lands it has had spied on this
 * year), count (orders played: what a battle draws its chance from), winner (-1 while it goes on) }.
 * `playing`: which empires are in the game (all seven unless said).
 */
export function newGame(seed = 1, playing = [0, 1, 2, 3, 4, 5, 6]) {
  const g = { seed, year: 1, season: 0, turn: playing[0], playing: playing.slice(), own: new Array(N).fill(-1), arm: new Array(N).fill(0), fort: new Array(N).fill(0), ships: new Array(N).fill(0), idle: new Array(N).fill(0), docked: new Array(N).fill(0), gold: EMPIRES.map(() => 0), alive: EMPIRES.map((_, e) => playing.includes(e)), spied: EMPIRES.map(() => []), count: 0, winner: -1 };
  // (nobody's lands: a militia of one to three armies, a city's a little more — the same in every game of this seed)
  for (let i = 0; i < N; i++) g.arm[i] = 1 + Math.floor(hash(seed * 131 + i, 7) * 3) + (LANDS[i].city ? 2 : 0);
  for (const e of playing) { const h = HOMES[e]; g.own[h] = e; g.arm[h] = WORLD.home.armies; g.fort[h] = 1; g.gold[e] = WORLD.home.gold; if (LANDS[h].coast) g.ships[h] = e === TIDE ? 2 : 1; }
  begin(g);
  return g;
}
export const copyGame = (g) => ({ ...g, playing: g.playing.slice(), own: g.own.slice(), arm: g.arm.slice(), fort: g.fort.slice(), ships: g.ships.slice(), idle: g.idle.slice(), docked: g.docked.slice(), gold: g.gold.slice(), alive: g.alive.slice(), spied: g.spied.map((s) => s.slice()) });

/** How many lands empire `e` holds. */
export const landsOf = (g, e) => { let n = 0; for (let i = 0; i < N; i++) if (g.own[i] === e) n++; return n; };
/** Does empire `e` hold all of region `r`? */
export const holdsRegion = (g, e, r) => REGION_LANDS[r].every((i) => g.own[i] === e);
/** What empire `e` gets next spring: its lands, its cities, the regions it holds whole. */
export function incomeOf(g, e) {
  let gold = 0;
  for (let i = 0; i < N; i++) if (g.own[i] === e) gold += LANDS[i].gold + (e === FOUNDRY && LANDS[i].city ? 1 : 0);
  REGIONS.forEach((r, k) => { if (holdsRegion(g, e, k)) gold += r.bonus; });
  return gold;
}
/** A turn begins: in spring the empire is paid, and what it knew of others' lands is forgotten; its armies and ships are rested. */
function begin(g) {
  const e = g.turn;
  if (g.season === 0) { g.gold[e] += g.year === 1 ? 0 : incomeOf(g, e); g.spied[e] = []; }
  for (let i = 0; i < N; i++) if (g.own[i] === e) { g.idle[i] = g.arm[i]; g.docked[i] = g.ships[i]; }
}

// ---------------------------------------------------------------------------------- marching, and battles
/** May an army of empire `e` go from land `a` to land `b` by land? 'march', 'ford' or '' (not neighbours, or a shut border). */
export function wayBetween(e, a, b) {
  const L = LANDS[a];
  if (L.over.includes(b)) return 'ford';
  if (!L.next.includes(b)) return '';
  return L.shut.includes(b) && e !== DEEP ? '' : 'march';
}
/** What an army of empire `e` is worth attacking land `to`, coming by `way` ('march' | 'ford' | 'sail'). */
export function attackOf(g, e, to, way) {
  const E = EMPIRES[e], t = LANDS[to].terrain;
  return E.atk * (e === OHM && (t === 0 || t === 4) ? 1.15 : 1) * (way === 'sail' && e !== TIDE ? WORLD.landing : 1) * (way === 'ford' ? WORLD.ford : 1) * (e === QUIET && g.spied[e].includes(to) ? 1.15 : 1)
    * (g.season === 3 && (t === 3 || t === 6) && e !== FROST ? WORLD.winter : 1);
}
/** What an army in land `at` is worth defending it. */
export function defenceOf(g, at) {
  const d = g.own[at], t = LANDS[at].terrain;
  return (d < 0 ? 1 : EMPIRES[d].def * (d === FROST && (t === 6 || t === 3) ? 1.5 : 1)) * TERRAIN[t].def * (1 + WORLD.fortified * g.fort[at]);
}
/**
 * The chances of a battle: `n` armies worth `wa` each against `d` worth `wd` each. Round after round one army
 * falls — a defender with the chance wa / (wa + wd), else an attacker — until one side has none.
 * Returns { win (the chance the attackers take the land), left (how many of them are left then, on average) }.
 */
export function forecast(wa, wd, n, d) {
  if (d <= 0) return { win: 1, left: n };
  if (n <= 0) return { win: 0, left: 0 };
  // (great hosts are counted in tens: the chances hardly change, and the count stays short)
  if (n > 40 || d > 40) { const k = Math.max(n, d) / 40, f = forecast(wa, wd, Math.max(1, Math.round(n / k)), Math.max(1, Math.round(d / k))); return { win: f.win, left: f.left * k }; }
  const p = wa / (wa + wd);
  // (the chance of each number of attackers left as the last defender falls: walked row by row)
  let row = new Float64Array(n + 1); row[n] = 1;
  for (let k = d; k > 0; k--) {
    const next = new Float64Array(n + 1);
    // from k defenders to k - 1: with i attackers, lose j before the next defender falls
    for (let i = n; i >= 1; i--) { let q = row[i]; if (!q) continue; for (let j = i; j >= 1; j--) { next[j] += q * p; q *= 1 - p; } }
    row = next;
  }
  let win = 0, left = 0;
  for (let i = 1; i <= n; i++) { win += row[i]; left += row[i] * i; }
  return { win, left: win > 0 ? left / win : 0 };
}
/** A battle fought: returns { won, left (attackers left), fell (defenders fallen) }. Its chance is drawn from the game's seed and the number of the order. */
function fight(g, wa, wd, n, d) {
  const R = rng32((Math.imul(g.seed | 0, 0x9E3779B1) ^ Math.imul(g.count + 1, 0x85EBCA6B)) >>> 0), p = wa / (wa + wd), d0 = d;
  while (n > 0 && d > 0) { if (R() < p) d--; else n--; }
  return { won: d === 0, left: n, fell: d0 - d };
}

// ---------------------------------------------------------------------------------- the orders
/**
 * What an order would cost and whether it may be given now by the empire whose turn it is: '' when it may, else
 * why not (a few words). Orders: { t: 'raise', at, n } · { t: 'ship', at } · { t: 'fort', at } · { t: 'spy', at } ·
 * { t: 'march', from, to, n } · { t: 'sail', from, to, n } · { t: 'end' }.
 */
export function refuses(g, o) {
  const e = g.turn, E = EMPIRES[e];
  if (g.winner >= 0) return 'the game is over';
  if (o.t === 'end') return '';
  const at = o.t === 'march' || o.t === 'sail' ? o.from : o.at;
  if (!Number.isInteger(at) || at < 0 || at >= N) return 'no such land';
  if (o.t === 'spy') return g.own[at] === e ? 'it is yours' : g.spied[e].includes(at) ? 'already spied on this year' : g.gold[e] < costOf(g, o) ? 'not enough gold' : '';
  if (g.own[at] !== e) return 'not your land';
  if (o.t === 'raise') return !LANDS[at].city ? 'armies are raised in cities' : !(o.n >= 1) || !Number.isInteger(o.n) ? 'how many?' : g.gold[e] < costOf(g, o) ? 'not enough gold' : '';
  if (o.t === 'ship') return !LANDS[at].city || !LANDS[at].coast ? 'ships are built in cities on a coast' : g.gold[e] < E.ship ? 'not enough gold' : '';
  if (o.t === 'fort') return g.fort[at] >= WORLD.forts ? 'it has every fort it can have' : g.gold[e] < costOf(g, o) ? 'not enough gold' : '';
  if (o.t === 'march' || o.t === 'sail') {
    if (!Number.isInteger(o.to) || o.to < 0 || o.to >= N || o.to === at) return 'where to?';
    if (!Number.isInteger(o.n) || o.n < 1 || o.n > g.idle[at]) return 'not so many armies are rested there';
    if (o.t === 'march') return wayBetween(e, at, o.to) ? '' : LANDS[at].next.includes(o.to) ? 'mountains shut that border' : 'not a neighbour';
    if (!LANDS[at].coast || !LANDS[o.to].coast) return 'ships sail from a coast to a coast';
    return Math.ceil(o.n / E.carry) > g.docked[at] ? 'not enough ships rested there' : '';
  }
  return 'no such order';
}
/** What an order costs the empire whose turn it is (gold). */
export function costOf(g, o) {
  const e = g.turn, E = EMPIRES[e];
  return o.t === 'raise' ? E.army * o.n : o.t === 'ship' ? E.ship : o.t === 'fort' ? (e === FOUNDRY ? 2 : WORLD.fort) : o.t === 'spy' ? (e === QUIET ? 0 : WORLD.spy) : 0;
}
/**
 * Plays an order (one that `refuses` nothing). Returns what happened: { t, … } — a battle says { fought: true, won,
 * left, fell, from, to, by (the attacker), against (who held it, -1 nobody), taken (ships taken with a coast) };
 * the end of a turn says { ended, next (the empire whose turn it is), spring (true when a year begins) }.
 */
export function give(g, o) {
  const e = g.turn, E = EMPIRES[e];
  g.count++;
  if (o.t === 'raise') { g.gold[e] -= costOf(g, o); g.arm[o.at] += o.n; return { t: 'raise', at: o.at, n: o.n }; } // (new armies are not rested: they march next turn)
  if (o.t === 'ship') { g.gold[e] -= E.ship; g.ships[o.at]++; return { t: 'ship', at: o.at }; }
  if (o.t === 'fort') { g.gold[e] -= costOf(g, o); g.fort[o.at]++; return { t: 'fort', at: o.at }; }
  if (o.t === 'spy') { g.gold[e] -= costOf(g, o); g.spied[e].push(o.at); return { t: 'spy', at: o.at }; }
  if (o.t === 'march' || o.t === 'sail') {
    const { from, to, n } = o, way = o.t === 'sail' ? 'sail' : wayBetween(e, from, to), boats = o.t === 'sail' ? Math.ceil(n / E.carry) : 0;
    g.arm[from] -= n; g.idle[from] -= n;
    if (boats) { g.ships[from] -= boats; g.docked[from] -= boats; }
    if (g.own[to] === e) { g.arm[to] += n; g.ships[to] += boats; return { t: o.t, from, to, n }; } // (they have marched: they are not rested there)
    const against = g.own[to], d = g.arm[to], r = fight(g, attackOf(g, e, to, way), defenceOf(g, to), n, d);
    g.arm[to] = d - r.fell;
    const out = { t: o.t, fought: true, won: r.won, left: r.left, fell: r.fell, lost: n - r.left, from, to, by: e, against, taken: 0 };
    if (r.won) {
      // the land changes hands: its forts are damaged, the ships in its harbour are taken
      out.taken = g.ships[to];
      g.own[to] = e; g.arm[to] = r.left; g.idle[to] = 0; g.fort[to] = Math.max(0, g.fort[to] - 1); g.ships[to] += boats; g.docked[to] = 0;
      if (against >= 0 && landsOf(g, against) === 0) { g.alive[against] = false; out.fallen = against; }
      if (landsOf(g, e) >= WORLD.win) g.winner = e;
    } else if (boats) { g.ships[from] += boats; } // (the ships come home without them)
    return out;
  }
  // ---- the end of a turn: the next empire still in the game; after the last of them, the next season
  let i = g.playing.indexOf(e), spring = false;
  for (let k = 0; k < g.playing.length; k++) {
    i++;
    if (i >= g.playing.length) { i = 0; g.season++; if (g.season > 3) { g.season = 0; g.year++; spring = true; } }
    if (g.alive[g.playing[i]]) break;
  }
  g.turn = g.playing[i];
  const still = g.playing.filter((p) => g.alive[p]);
  if (still.length === 1) g.winner = still[0];
  else if (g.year > WORLD.years) g.winner = still.slice().sort((a, b) => landsOf(g, b) - landsOf(g, a) || a - b)[0];
  if (g.winner < 0) begin(g);
  return { t: 'end', ended: e, next: g.turn, spring };
}

/** How much empire `e` knows of land `at`: 2 its numbers, 1 roughly (a land beside one of its own), 0 nothing. */
export function knows(g, e, at) {
  if (g.own[at] === e || g.spied[e].includes(at)) return 2;
  const L = LANDS[at], beside = L.next.some((b) => g.own[b] === e) || L.over.some((b) => g.own[b] === e);
  return beside ? (e === QUIET ? 2 : 1) : 0;
}
/** Armies said roughly: 'a few' (1 to 3), 'some' (4 to 8), 'many' (9 and more). */
export const roughly = (n) => (n <= 0 ? 'none' : n <= 3 ? 'a few' : n <= 8 ? 'some' : 'many');

// ---------------------------------------------------------------------------------- an empire that plays by itself
/**
 * The orders an empire that plays by itself gives for its whole turn — the last of them ends it. The same on every
 * page, from the same game. It buys in spring (armies where its front is, a fort for a home in danger, ships once
 * its own region is whole), attacks where it is likely to win — what completes a region and what holds a city
 * first —, marches what is behind its lines towards them, and sails for another shore when it has no neighbour left
 * to take. `bold` (0 to 1): the chance of winning it wants before it attacks is 0.8 less a quarter of it.
 */
export function empireTurn(g, bold = 0.5) {
  const e = g.turn, E = EMPIRES[e], orders = [], want = 0.8 - 0.25 * bold;
  const w = copyGame(g); // (it tries its orders out on a game of its own)
  const order = (o) => { if (refuses(w, o)) return null; orders.push(o); return give(w, o); };
  const foreign = (i) => LANDS[i].next.some((b) => w.own[b] !== e && wayBetween(e, i, b)) || LANDS[i].over.some((b) => w.own[b] !== e);
  const mine = () => { const out = []; for (let i = 0; i < N; i++) if (w.own[i] === e) out.push(i); return out; };
  // ---- gold: a fort for a home that an enemy stands beside in strength; armies in the city nearest its front; ships once there is nothing left to take by land
  const front = mine().filter(foreign), cities = mine().filter((i) => LANDS[i].city);
  const home = HOMES[e];
  if (w.own[home] === e && w.fort[home] < 2 && LANDS[home].next.some((b) => w.own[b] >= 0 && w.own[b] !== e && w.arm[b] >= w.arm[home])) order({ t: 'fort', at: home });
  if (cities.length) {
    if (!front.length && cities.some((c) => LANDS[c].coast)) { const port = cities.filter((c) => LANDS[c].coast).sort((a, b) => w.arm[b] - w.arm[a])[0]; while (w.gold[e] >= E.ship && w.ships[port] * E.carry < w.arm[port] + 2 && w.ships[port] < 4) order({ t: 'ship', at: port }); }
    // (the city nearest the front: by the fewest marches through its own lands)
    const far = marches(w, e, front.length ? front : cities.filter((c) => LANDS[c].coast));
    const city = cities.slice().sort((a, b) => (far[a] ?? 99) - (far[b] ?? 99) || a - b)[0], n = Math.floor(w.gold[e] / E.army);
    if (n > 0) order({ t: 'raise', at: city, n });
  }
  // ---- attacks: again and again the best one there is, while one is worth making
  for (let round = 0; round < 60; round++) {
    let best = null, bv = 0;
    for (const a of mine()) {
      if (w.idle[a] < 2) continue;
      const n = w.idle[a] - (foreign(a) && w.arm[a] - w.idle[a] < 1 ? 1 : 0);
      if (n < 1) continue;
      for (const b of [...LANDS[a].next, ...LANDS[a].over]) {
        if (w.own[b] === e) continue;
        const way = wayBetween(e, a, b);
        if (!way) continue;
        const f = forecast(attackOf(w, e, b, way), defenceOf(w, b), n, w.arm[b]);
        if (f.win < want) continue;
        // (worth: a city, the last land of a region, a rival's land, and what is left of one's armies after)
        const L = LANDS[b], region = REGION_LANDS[L.region].every((i) => i === b || w.own[i] === e);
        const v = f.win * (1 + (L.city ? 1.2 : 0) + (region ? 2 : 0) + (L.region === e ? 0.6 : 0) + (w.own[b] >= 0 ? 0.4 : 0) + L.gold * 0.25) + f.left * 0.02 + hash(g.count * 31 + a, b) * 0.01;
        if (v > bv) { bv = v; best = { t: 'march', from: a, to: b, n }; }
      }
    }
    if (!best) break;
    order(best);
    if (w.winner >= 0) return orders;
  }
  // ---- what is behind the lines marches towards them
  const lines = mine().filter(foreign);
  if (lines.length) {
    const far = marches(w, e, lines);
    for (const a of mine()) {
      if (far[a] === 0 || !(w.idle[a] > 0)) continue;
      const n = w.idle[a] - (LANDS[a].city ? 1 : 0);
      if (n < 1) continue;
      const to = [...LANDS[a].next, ...LANDS[a].over].filter((b) => w.own[b] === e && wayBetween(e, a, b) && (far[b] ?? 99) < (far[a] ?? 99)).sort((x, y) => (far[x] ?? 99) - (far[y] ?? 99) || x - y)[0];
      if (to !== undefined) order({ t: 'march', from: a, to, n });
    }
  } else {
    // ---- nothing left to take by land: gather at a harbour, and sail for the shore that is easiest to take
    const ports = mine().filter((i) => LANDS[i].coast && w.docked[i] > 0 && w.idle[i] >= 3).sort((a, b) => w.idle[b] - w.idle[a]);
    for (const port of ports) {
      const n = Math.min(w.idle[port] - 1, w.docked[port] * E.carry);
      let best = -1, bv = want;
      for (let b = 0; b < N; b++) { if (!LANDS[b].coast || w.own[b] === e) continue; const f = forecast(attackOf(w, e, b, 'sail'), defenceOf(w, b), n, w.arm[b]); const v = f.win + (LANDS[b].city ? 0.05 : 0) - angleBetween(port, b) * 0.03; if (f.win >= want && v > bv) { bv = v; best = b; } }
      if (best >= 0) order({ t: 'sail', from: port, to: best, n });
      if (w.winner >= 0) return orders;
    }
    const harbour = mine().filter((i) => LANDS[i].coast && LANDS[i].city)[0];
    if (harbour !== undefined) { const far = marches(w, e, [harbour]); for (const a of mine()) { if (a === harbour || !(w.idle[a] > 1)) continue; const to = LANDS[a].next.filter((b) => w.own[b] === e && wayBetween(e, a, b) && (far[b] ?? 99) < (far[a] ?? 99))[0]; if (to !== undefined) order({ t: 'march', from: a, to, n: w.idle[a] - 1 }); } }
  }
  orders.push({ t: 'end' });
  return orders;
}
/** How many marches through the lands of empire `e` each of its lands is from the nearest of `goals`: land → marches. */
function marches(g, e, goals) {
  const far = {}, q = [];
  for (const i of goals) { far[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const a = q[h]; for (const b of [...LANDS[a].next, ...LANDS[a].over]) if (g.own[b] === e && far[b] === undefined && wayBetween(e, b, a)) { far[b] = far[a] + 1; q.push(b); } }
  return far;
}
const rad = (d) => (d * Math.PI) / 180;
/**
 * The angle between the hearts of two lands (radians) — to the millionth: an empire that plays by itself weighs
 * it, and must weigh it alike on every page, whatever the browser's own sines are worth in their last figure.
 */
export function angleBetween(a, b) {
  const [la, lo] = LANDS[a].at, [lb, lob] = LANDS[b].at;
  return Math.round(Math.acos(Math.max(-1, Math.min(1, Math.sin(rad(la)) * Math.sin(rad(lb)) + Math.cos(rad(la)) * Math.cos(rad(lb)) * Math.cos(rad(lo - lob))))) * 1e6) / 1e6;
}
