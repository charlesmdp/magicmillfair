// Robot Empire: the world laid flat — 130 lands in seven regions (./map.js) — and seven empires of robots that would
// each have all of it: the Russian, the French, the English, the Japanese, the American, the Brazilian, the African.
// A year is four seasons, and a season is played by all the empires AT ONCE: each gives its orders — what it buys,
// where its robots and its galleons go —, and when all have, everything moves together (`resolve`). Money comes in
// every spring — what each land yields, its cities more, a bonus for a whole region — and is spent in spring: on
// robots (raised in the cities one holds), galleons (built in a city on a coast: a galleon carries a robot from a
// coast to any coast, and fights nobody), a fort for a land, the militia of a land that is nobody's, beside one's
// own (it comes over, with its land); a spy is sent in any season. Robots march from a land to a neighbour — never
// across a border that a range of mountains shuts — and take it if they beat who holds it; in winter, ice and
// mountains are harder to take. In the first year the empires leave each other alone. The seven empires differ: what
// a robot and a galleon cost them, how they attack and defend, and a way of their own. Whoever holds more than half
// the world has won. Its rules, without a renderer: the game, its checks and the empires that play by themselves read
// them. Nothing is left to chance but the seed of the game: the same orders, on any page, give the same world.
import { LANDS, REGIONS } from './map.js';

export const EMPIRE = {
  name: 'Robot Empire',
  gate: { x: -228, z: -4, yaw: -1.9 }, // where one asks to play: an arch in the west meadow, and behind it a round table with the map of the world
  kind: 8, // the relay's "kind" of the orders of this game (Presence.sendThing)
  auto: 1, // the empire the player of the checks takes
  seasons: ['Spring', 'Summer', 'Autumn', 'Winter'],
  win: 66, // lands: whoever holds so many has won (more than half of the 130)
  years: 60, // after so many, whoever holds the most has won
  truce: 1, // for so many years the empires leave each other alone: they take only what is nobody's
  wild: [1.8, 1.6, 1, 1.25, 1.4, 1.45, 1.2], // how strong the militia of nobody's lands is, by region: stronger where one empire alone begins
  city: 200, // $ a city yields each spring, over what its land does
  buys: 0, // the season in which money buys robots, galleons, forts and militias: spring (a spy is sent in any)
  spy: 200, fort: 1000, // what a spy costs, and a fort
  bribe: { robot: 40, springs: 2, city: 400, least: 300 }, // what the militia of a land that is nobody's asks to come over: so much a robot, so many springs of what the land yields, more for a city — never less than `least`
  fortified: 1.75, // a fortified land is worth so much more to defend (the fort falls with the land)
  landing: 0.75, winter: 0.8, // what an attack from galleons is worth; and, in winter, one on ice or on mountains
  lot: { army: 10, ship: 5 }, // robots and galleons are bought so many at a time
  home: { armies: 60, ships: 25, gold: 800 }, // what an empire begins with, in its home (the two island empires: ten robots and ten galleons more)
};
/**
 * How hard the empires the game plays are: `bold` (see empireOrders), and what they get of what their lands yield
 * (`income`). The second is the game as its numbers were set; a conquest on the first is not for the board.
 */
export const LEVELS = [
  { name: 'Recruit', bold: 0.15, income: 0.75, note: 'The other empires are careful, and a quarter poorer. Not for the board of scores.' },
  { name: 'Captain', bold: 0.5, income: 1, note: 'The game as it is meant.' },
  { name: 'Emperor', bold: 0.9, income: 1.25, note: 'The other empires are bold, and a quarter richer.' },
];
/** The ground of a land (as map.js numbers it): its name, and what it is worth to who defends it. */
export const TERRAIN = [{ name: 'plains', def: 1 }, { name: 'forest', def: 1.15 }, { name: 'hills', def: 1.3 }, { name: 'mountains', def: 1.6 }, { name: 'desert', def: 1.1 }, { name: 'marsh', def: 1.2 }, { name: 'ice', def: 1.25 }];
const FOREST = 1, PEAKS = 3, DESERT = 4, ICE = 6, PLAINS = 0;
/**
 * The seven empires. `army`, `ship`: what a robot and a galleon cost it ($); `carry`: robots
 * a galleon of its own carries; `atk`, `def`: what one of its robots is worth attacking, defending; `fort`: what a
 * fort costs it; `way`: what it alone does (see the rules below); `start`: how hard its beginning is (who stands
 * beside its home); `tone`: its colour.
 */
export const EMPIRES = [
  { id: 'russia', name: 'The Russian Empire', short: 'Russia', start: 'medium', army: 30, ship: 100, carry: 1, atk: 0.9, def: 1, fort: 1000, tone: [0.42, 0.62, 0.36], way: 'Numerous: a robot costs it $30 — each is worth a little less in attack. Winter does not hinder it, and it defends ice and forest half as well again.' },
  { id: 'france', name: 'The French Empire', short: 'France', start: 'hard', army: 35, ship: 80, carry: 1, atk: 1.2, def: 1, fort: 1000, tone: [0.27, 0.47, 0.88], way: 'Conscripts and dash: a robot costs it $35, and each is worth a fifth more when it attacks — the best attack there is.' },
  { id: 'england', name: 'The English Empire', short: 'England', start: 'hard', army: 45, ship: 50, carry: 2, atk: 1, def: 1.05, fort: 1000, tone: [0.86, 0.27, 0.25], way: 'Sailors: galleons at $50 that carry two robots each, and a landing as good as a march. Its robots are dearer.' },
  { id: 'japan', name: 'The Japanese Empire', short: 'Japan', start: 'medium', army: 40, ship: 50, carry: 2, atk: 1, def: 1.25, fort: 600, tone: [0.74, 0.46, 0.78], way: 'Hard to dislodge: the best defence, forts at $600, galleons at $50 that carry two robots each.' },
  { id: 'america', name: 'The American Empire', short: 'America', start: 'easy', army: 40, ship: 80, carry: 1, atk: 1, def: 1, fort: 1000, tone: [0.2, 0.66, 0.7], way: 'Industry: each of its cities yields $200 more, and it begins with half as much money again.' },
  { id: 'brazil', name: 'The Brazilian Empire', short: 'Brazil', start: 'easy', army: 40, ship: 80, carry: 1, atk: 1, def: 1, fort: 1000, tone: [0.93, 0.8, 0.25], way: 'At home in the forest: it attacks and defends forest a fifth better — and nobody else begins on its continent.' },
  { id: 'africa', name: 'The African Empire', short: 'Africa', start: 'medium', army: 40, ship: 90, carry: 1, atk: 1.05, def: 1, fort: 1000, tone: [0.92, 0.55, 0.2], way: 'Pathfinders: its robots cross the mountains that shut a border to everybody else, its spies cost nothing, and it attacks desert and plains harder.' },
];
export const N = LANDS.length;
const RUSSIA = 0, ENGLAND = 2, JAPAN = 3, AMERICA = 4, BRAZIL = 5, AFRICA = 6;

const rng32 = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hash = (a, b) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
/** The lands of each region. */
export const REGION_LANDS = REGIONS.map((_, r) => LANDS.map((l, i) => (l.region === r ? i : -1)).filter((i) => i >= 0));
/** The home of each empire: the land whose city is its capital. */
export const HOMES = EMPIRES.map((_, e) => LANDS.findIndex((l) => l.city && l.city.home === e));

/**
 * A new game: { seed, year (from 1), season (0 spring … 3 winter), turn (the empire that gives orders, where one
 * alone does: a view, a plan tried out — see `viewOf`, `give`; it says nothing in the game itself), own (land →
 * empire, -1: nobody's), arm (robots in each land), fort (0 or 1), ships (galleons in each land: its holder's), idle
 * (the robots of each land that may still be sent this season: those that stood there as it began), docked
 * (galleons, likewise), gold (empire → $), alive, spied (empire → the lands it has had spied on this year),
 * count (orders and battles played: what a battle draws its chance from), winner (-1 while it goes on), level (how hard: LEVELS),
 * mask (a bit an empire: those somebody plays — the others are the game's, and are paid as the level says) }.
 * `playing`: which empires are in the game (all seven unless said).
 */
export function newGame(seed = 1, playing = [0, 1, 2, 3, 4, 5, 6], level = 1, mask = 127) {
  const g = { seed, level: LEVELS[level] ? level : 1, mask: mask & 127, year: 1, season: 0, turn: playing[0], playing: playing.slice(), own: new Array(N).fill(-1), arm: new Array(N).fill(0), fort: new Array(N).fill(0), ships: new Array(N).fill(0), idle: new Array(N).fill(0), docked: new Array(N).fill(0), gold: EMPIRES.map(() => 0), alive: EMPIRES.map((_, e) => playing.includes(e)), spied: EMPIRES.map(() => []), count: 0, winner: -1 };
  // (nobody's lands: a militia of six to eighteen robots, a city's twelve more — nearly twice as many in the two
  // Americas, where one empire alone begins; the same in every game of this seed)
  for (let i = 0; i < N; i++) g.arm[i] = Math.round((6 + Math.floor(hash(seed * 131 + i, 7) * 13) + (LANDS[i].city ? 12 : 0)) * EMPIRE.wild[LANDS[i].region]);
  for (const e of playing) { const h = HOMES[e]; g.own[h] = e; g.fort[h] = 1; g.arm[h] = EMPIRE.home.armies + (e === ENGLAND || e === JAPAN ? 10 : 0); g.gold[e] = EMPIRE.home.gold * (e === AMERICA ? 1.5 : 1); if (LANDS[h].coast) g.ships[h] = e === ENGLAND || e === JAPAN ? EMPIRE.home.ships + 10 : EMPIRE.home.ships; }
  begin(g);
  return g;
}
export const copyGame = (g) => ({ ...g, playing: g.playing.slice(), own: g.own.slice(), arm: g.arm.slice(), fort: g.fort.slice(), ships: g.ships.slice(), idle: g.idle.slice(), docked: g.docked.slice(), gold: g.gold.slice(), alive: g.alive.slice(), spied: g.spied.map((s) => s.slice()) });

/** How many lands empire `e` holds. */
export const landsOf = (g, e) => { let n = 0; for (let i = 0; i < N; i++) if (g.own[i] === e) n++; return n; };
/** Does empire `e` hold all of region `r`? */
export const holdsRegion = (g, e, r) => REGION_LANDS[r].every((i) => g.own[i] === e);
/** What land `i` yields each spring to empire `e`. */
export const yieldOf = (e, i) => LANDS[i].gold + (LANDS[i].city ? EMPIRE.city + (e === AMERICA ? 200 : 0) : 0);
/** What empire `e` gets next spring, in its parts: { lands, cities, regions (their numbers), bonus, share (what an empire of the game keeps of it: LEVELS), total }. */
export function incomeParts(g, e) {
  const out = { lands: 0, cities: 0, regions: [], bonus: 0, share: 1, total: 0 };
  for (let i = 0; i < N; i++) if (g.own[i] === e) { out.lands += LANDS[i].gold; if (LANDS[i].city) out.cities += yieldOf(e, i) - LANDS[i].gold; }
  REGIONS.forEach((r, k) => { if (holdsRegion(g, e, k)) { out.regions.push(k); out.bonus += r.bonus; } });
  out.share = (g.mask >> e) & 1 ? 1 : (LEVELS[g.level] || LEVELS[1]).income;
  out.total = Math.round(((out.lands + out.cities + out.bonus) * out.share) / 10) * 10;
  return out;
}
/** What empire `e` gets next spring: its lands, its cities, the regions it holds whole. */
export const incomeOf = (g, e) => incomeParts(g, e).total;
/** A season begins, for every empire: in spring each is paid, and what it knew of others' lands is forgotten; all robots and galleons are rested. */
function begin(g) {
  if (g.season === 0) for (const e of g.playing) if (g.alive[e]) { g.gold[e] += g.year === 1 ? 0 : incomeOf(g, e); g.spied[e] = []; }
  for (let i = 0; i < N; i++) if (g.own[i] >= 0) { g.idle[i] = g.arm[i]; g.docked[i] = g.ships[i]; }
}

// ---------------------------------------------------------------------------------- marching, and battles
/** May a robot of empire `e` go from land `a` to land `b` by land? 'march', or '' (not neighbours, or a border a range shuts). */
export function wayBetween(e, a, b) {
  const L = LANDS[a];
  if (!L.next.includes(b)) return '';
  return L.shut.includes(b) && e !== AFRICA ? '' : 'march';
}
/**
 * What makes a robot of empire `e` worth more, or less, than one when it attacks land `to`, coming by `way` ('march' |
 * 'sail'): [[why, how much], …] — nothing when it is worth one.
 */
export function attackParts(g, e, to, way) {
  const E = EMPIRES[e], t = LANDS[to].ground, parts = [];
  if (E.atk !== 1) parts.push([`${E.short} attacks`, E.atk]);
  if (e === AFRICA && (t === PLAINS || t === DESERT)) parts.push([`${E.short} on ${TERRAIN[t].name}`, 1.15]);
  if (e === BRAZIL && t === FOREST) parts.push([`${E.short} in the forest`, 1.2]);
  if (way === 'sail' && e !== ENGLAND) parts.push(['a landing from galleons', EMPIRE.landing]);
  if (g.season === 3 && (t === PEAKS || t === ICE) && e !== RUSSIA) parts.push([`winter on ${TERRAIN[t].name}`, EMPIRE.winter]);
  return parts;
}
/** …and what makes a robot in land `at` worth more than one when it defends it. */
export function defenceParts(g, at) {
  const d = g.own[at], t = LANDS[at].ground, parts = [];
  if (d >= 0) {
    const E = EMPIRES[d];
    if (E.def !== 1) parts.push([`${E.short} defends`, E.def]);
    if (d === RUSSIA && (t === ICE || t === FOREST)) parts.push([`${E.short} on ${TERRAIN[t].name}`, 1.5]);
    if (d === BRAZIL && t === FOREST) parts.push([`${E.short} in the forest`, 1.2]);
  }
  if (TERRAIN[t].def !== 1) parts.push([TERRAIN[t].name, TERRAIN[t].def]);
  if (g.fort[at]) parts.push(['a fort', EMPIRE.fortified]);
  return parts;
}
const worth = (parts) => { let v = 1; for (const p of parts) v *= p[1]; return v; };
/** What a robot of empire `e` is worth attacking land `to`, coming by `way` ('march' | 'sail'). */
export const attackOf = (g, e, to, way) => worth(attackParts(g, e, to, way));
/** What a robot in land `at` is worth defending it. */
export const defenceOf = (g, at) => worth(defenceParts(g, at));
/** The share of a bell curve below `z` (how sure a great battle is). */
const below = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804 * Math.exp((-z * z) / 2), p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z >= 0 ? 1 - p : p; };
const round6 = (v) => Math.round(v * 1e6) / 1e6;
/**
 * The chances of a battle: `n` robots worth `wa` each against `d` worth `wd` each. Round after round one robot falls
 * — a defender with the chance wa / (wa + wd), else an attacker — until one side has none.
 * Returns { win (the chance the attackers take the land), left (how many of them are left then, on average) } — to
 * the millionth: an empire that plays by itself weighs them, and must weigh them alike on every page.
 */
export function forecast(wa, wd, n, d) {
  if (d <= 0) return { win: 1, left: n };
  if (n <= 0) return { win: 0, left: 0 };
  const p = wa / (wa + wd);
  if (n + d > 80) {
    // (a great battle: the attackers win if d defenders fall in the first n + d - 1 rounds — as good as a bell curve)
    const m = n + d - 1, mean = m * p, sd = Math.sqrt(m * p * (1 - p)), win = 1 - below((d - 0.5 - mean) / sd);
    return { win: round6(win), left: round6(Math.max(1, Math.min(n, n - (d * (1 - p)) / p))) };
  }
  // (the chance of each number of attackers left as the last defender falls: walked row by row)
  let row = new Float64Array(n + 1); row[n] = 1;
  for (let k = d; k > 0; k--) {
    const next = new Float64Array(n + 1);
    for (let i = n; i >= 1; i--) { let q = row[i]; if (!q) continue; for (let j = i; j >= 1; j--) { next[j] += q * p; q *= 1 - p; } }
    row = next;
  }
  let win = 0, left = 0;
  for (let i = 1; i <= n; i++) { win += row[i]; left += row[i] * i; }
  return { win: round6(win), left: round6(win > 0 ? left / win : 0) };
}
/** A battle fought: returns { won, left (attackers left), fell (defenders fallen) }. Its chance is drawn from the game's seed and the number of the order. */
function fight(g, wa, wd, n, d) {
  const R = rng32((Math.imul(g.seed | 0, 0x9E3779B1) ^ Math.imul(g.count + 1, 0x85EBCA6B)) >>> 0), p = wa / (wa + wd), d0 = d;
  while (n > 0 && d > 0) { if (R() < p) d--; else n--; }
  return { won: d === 0, left: n, fell: d0 - d };
}

// ---------------------------------------------------------------------------------- the orders
/**
 * Whether an order may be given now by the empire `g.turn`: '' when it may, else why not (a few words). Orders:
 * { t: 'raise', at, n } · { t: 'ship', at, n } · { t: 'fort', at } · { t: 'spy', at } · { t: 'bribe', at } (the
 * militia of a land that is nobody's, beside one's own, comes over with its land) · { t: 'march', from, to, n } ·
 * { t: 'sail', from, to, n } · { t: 'fleet', from, to, n } (galleons alone, from a harbour of one's own to another).
 */
export function refuses(g, o) {
  const e = g.turn, E = EMPIRES[e];
  if (g.winner >= 0) return 'the game is over';
  const at = o.t === 'march' || o.t === 'sail' || o.t === 'fleet' ? o.from : o.at;
  if (!Number.isInteger(at) || at < 0 || at >= N) return 'no such land';
  if (o.t === 'spy') return g.own[at] === e ? 'it is yours' : g.spied[e].includes(at) ? 'already spied on this year' : g.gold[e] < costOf(g, o) ? 'not enough money' : '';
  if ((o.t === 'raise' || o.t === 'ship' || o.t === 'fort' || o.t === 'bribe') && g.season !== EMPIRE.buys) return 'the treasury opens in spring: robots, galleons and forts are bought then';
  if (o.t === 'bribe') return g.own[at] === e ? 'it is yours' : g.own[at] >= 0 ? 'only the militia of a land that is nobody\'s can be bought' : !LANDS[at].next.some((b) => g.own[b] === e) ? 'it is beside none of your lands' : g.gold[e] < costOf(g, o) ? 'not enough money' : '';
  if (g.own[at] !== e) return 'not your land';
  if (o.t === 'raise') return !LANDS[at].city ? 'robots are raised in cities' : !(o.n >= 1) || !Number.isInteger(o.n) ? 'how many?' : g.gold[e] < costOf(g, o) ? 'not enough money' : '';
  if (o.t === 'ship') return !LANDS[at].city || !LANDS[at].coast ? 'galleons are built in cities on a coast' : !(o.n >= 1) || !Number.isInteger(o.n) ? 'how many?' : g.gold[e] < costOf(g, o) ? 'not enough money' : '';
  if (o.t === 'fort') return g.fort[at] ? 'it is fortified already' : g.gold[e] < costOf(g, o) ? 'not enough money' : '';
  if (o.t === 'fleet') {
    if (!Number.isInteger(o.to) || o.to < 0 || o.to >= N || o.to === at) return 'where to?';
    if (g.own[o.to] !== e) return 'galleons alone go to a harbour of your own';
    if (!LANDS[at].coast || !LANDS[o.to].coast) return 'galleons sail from a coast to a coast';
    return !Number.isInteger(o.n) || o.n < 1 || o.n > g.docked[at] ? 'not so many galleons are rested there' : '';
  }
  if (o.t === 'march' || o.t === 'sail') {
    if (!Number.isInteger(o.to) || o.to < 0 || o.to >= N || o.to === at) return 'where to?';
    if (!Number.isInteger(o.n) || o.n < 1 || o.n > g.idle[at]) return 'not so many robots are rested there';
    if (g.year <= EMPIRE.truce && g.own[o.to] >= 0 && g.own[o.to] !== e) return 'in the first year the empires leave each other alone';
    if (o.t === 'march') return wayBetween(e, at, o.to) ? '' : LANDS[at].next.includes(o.to) ? 'mountains shut that border' : 'not a neighbour: only galleons go there';
    if (!LANDS[at].coast || !LANDS[o.to].coast) return 'galleons sail from a coast to a coast';
    return Math.ceil(o.n / E.carry) > g.docked[at] ? 'not enough galleons rested there' : '';
  }
  return 'no such order';
}
/** What an order costs the empire `g.turn` ($). */
export function costOf(g, o) {
  const e = g.turn, E = EMPIRES[e];
  if (o.t === 'bribe') { const B = EMPIRE.bribe, L = LANDS[o.at]; return Math.max(B.least, Math.ceil((g.arm[o.at] * B.robot + L.gold * B.springs + (L.city ? B.city : 0)) / 50) * 50); }
  return o.t === 'raise' ? E.army * o.n : o.t === 'ship' ? E.ship * o.n : o.t === 'fort' ? E.fort : o.t === 'spy' ? (e === AFRICA ? 0 : EMPIRE.spy) : 0;
}
const MOVES = new Set(['march', 'sail', 'fleet']);
/** Is it an order that moves robots or galleons (the others buy)? */
export const moves = (o) => MOVES.has(o.t);
/** Robots — and the galleons that carry them — leave the land of a move that `refuses` nothing. Returns the galleons that go. */
function leave(g, e, o) {
  const boats = o.t === 'sail' ? Math.ceil(o.n / EMPIRES[e].carry) : o.t === 'fleet' ? o.n : 0;
  if (o.t !== 'fleet') { g.arm[o.from] -= o.n; g.idle[o.from] -= o.n; }
  if (boats) { g.ships[o.from] -= boats; g.docked[o.from] -= boats; }
  return boats;
}
/**
 * The robots of empire `e` come to land `to` — `groups`: [{ from, n, boats, way ('march' | 'sail') }], the largest
 * first; those of several lands fight as one. A land of their own: they are there (and rest). Anybody else's: a
 * battle — says { fought: true, won, left, fell, lost, n, d (who stood there), from (the land the most came from),
 * to, by, against (who held it, -1 nobody), taken (galleons taken with a coast), boats (galleons that carried
 * them), parts (the groups), region (the number of the region the land completed for its taker — absent when none) }.
 */
function reach(g, e, to, groups) {
  let n = 0, boats = 0, wa = 0;
  for (const q of groups) { n += q.n; boats += q.boats; }
  const main = groups[0], parts = groups.map((q) => ({ from: q.from, n: q.n, boats: q.boats, way: q.way }));
  if (g.own[to] === e) { g.arm[to] += n; g.ships[to] += boats; return { t: main.way, from: main.from, to, n, boats, by: e, parts }; } // (they have marched: they are not rested there)
  for (const q of groups) wa += q.n * attackOf(g, e, to, q.way);
  const against = g.own[to], d = g.arm[to], r = fight(g, wa / n, defenceOf(g, to), n, d);
  g.arm[to] = d - r.fell;
  const out = { t: main.way, fought: true, won: r.won, left: r.left, fell: r.fell, lost: n - r.left, n, d, from: main.from, to, by: e, against, taken: 0, boats, parts };
  if (r.won) {
    // the land changes hands: its fort falls, the galleons in its harbour are taken
    out.taken = g.ships[to];
    g.own[to] = e; g.arm[to] = r.left; g.idle[to] = 0; g.fort[to] = 0; g.ships[to] += boats; g.docked[to] = 0;
    if (holdsRegion(g, e, LANDS[to].region)) out.region = LANDS[to].region;
  } else for (const q of groups) if (q.boats) g.ships[q.from] += q.boats; // (the galleons come home without them — to whoever holds that harbour by then)
  return out;
}
/**
 * Plays an order of the empire `g.turn` AT ONCE (one that `refuses` nothing): what a purchase does in the game —
 * and what an empire that plans its season tries out, on a game of its own, for its marches (in the game itself they
 * wait for everybody's: `resolve`). Returns what happened: { t, … } — a battle as `reach` says it, with `fallen`
 * (the empire whose last land it was) when there is one.
 */
export function give(g, o) {
  const e = g.turn;
  g.count++;
  if (o.t === 'raise') { g.gold[e] -= costOf(g, o); g.arm[o.at] += o.n; return { t: 'raise', at: o.at, n: o.n }; } // (new robots are not rested: they march next season)
  if (o.t === 'ship') { g.gold[e] -= costOf(g, o); g.ships[o.at] += o.n; return { t: 'ship', at: o.at, n: o.n }; }
  if (o.t === 'fort') { g.gold[e] -= costOf(g, o); g.fort[o.at] = 1; return { t: 'fort', at: o.at }; }
  if (o.t === 'spy') { g.gold[e] -= costOf(g, o); g.spied[e].push(o.at); return { t: 'spy', at: o.at }; }
  if (o.t === 'bribe') {
    // (its militia comes over, and the land with it: they are not rested — they march next season)
    const cost = costOf(g, o);
    g.gold[e] -= cost; g.own[o.at] = e; g.idle[o.at] = 0; g.docked[o.at] = 0;
    if (!g.plans && landsOf(g, e) >= EMPIRE.win) g.winner = e;
    return { t: 'bribe', at: o.at, n: g.arm[o.at], cost, by: e };
  }
  if (o.t === 'fleet') { leave(g, e, o); g.ships[o.to] += o.n; return { t: 'fleet', from: o.from, to: o.to, n: o.n }; } // (they have sailed: they are not rested there)
  const out = reach(g, e, o.to, [{ from: o.from, n: o.n, boats: leave(g, e, o), way: o.t }]);
  if (out.fought && out.won) {
    if (out.against >= 0 && landsOf(g, out.against) === 0) { g.alive[out.against] = false; out.fallen = out.against; }
    if (landsOf(g, e) >= EMPIRE.win) g.winner = e;
  }
  return out;
}

// ---------------------------------------------------------------------------------- a season, played by all at once
/** The number of the season a game is in (0: the first spring). */
export const roundOf = (g) => (g.year - 1) * 4 + g.season;
/**
 * What empire `e` sees while it gives its orders for the season: the game with those orders in it — what it bought
 * is there, the robots and the galleons it sends have left their land and wait, in `v.plans` ([{ t, from, to, n,
 * boats }]), for everybody's to go at once. Orders that may not be given (any more) are left out. Returns
 * { v (the game as seen: `v.turn` is the empire), kept (the orders that stand) }.
 */
export function viewOf(g, e, orders) {
  const v = copyGame(g), kept = [];
  v.turn = e; v.plans = [];
  for (const o of orders) {
    if (refuses(v, o)) continue;
    kept.push(o);
    if (MOVES.has(o.t)) v.plans.push({ t: o.t, from: o.from, to: o.to, n: o.n, boats: leave(v, e, o) }); else give(v, o);
  }
  return { v, kept };
}
/** The order in which the empires are served when two want the same thing in a season: it turns, a place a season. */
const served = (g) => { const p = g.playing.filter((e) => g.alive[e]), k = p.length ? roundOf(g) % p.length : 0; return [...p.slice(k), ...p.slice(0, k)]; };
/**
 * The season is played: the orders of every empire (`lists`: empire → its orders; none for an empire is no order),
 * all at once. What each bought comes first. Then everything that moves leaves together: galleons alone, and
 * robots bound for a land of their own, are there before anything is fought; two columns that march at each other
 * across a border meet on it, and one of them goes no further; then the attacks, land by land — the robots an
 * empire sends to a land from several of its own fight as one, and of two empires that want the same land the
 * stronger is there first (the other then finds it holding the land — and turns back, in the first year). Whoever
 * has no land left after all that is no more; whoever holds 66 has won. Then the next season begins. An order that
 * may not be given is left out, without a word. Returns { events: [{ r (what happened: as `give` says it — a
 * meeting on a border says `met: true`, robots that turned back `back: true`), by }], spring (a year has begun) }.
 */
export function resolve(g, lists) {
  const events = [], order = served(g);
  if (g.winner >= 0) return { events, spring: false };
  // ---- what each bought
  for (const e of order) { g.turn = e; for (const o of lists[e] || []) if (!MOVES.has(o.t) && !refuses(g, o)) events.push({ r: give(g, o), by: e }); }
  // ---- everything that moves leaves at once
  const groups = [], fleets = [];
  for (const e of order) {
    g.turn = e;
    for (const o of lists[e] || []) {
      if (!MOVES.has(o.t) || refuses(g, o)) continue;
      const boats = leave(g, e, o);
      if (o.t === 'fleet') { fleets.push({ e, from: o.from, to: o.to, n: o.n }); continue; }
      const same = groups.find((q) => q.e === e && q.from === o.from && q.to === o.to && q.way === o.t);
      if (same) { same.n += o.n; same.boats += boats; } else groups.push({ e, from: o.from, to: o.to, n: o.n, boats, way: o.t, done: false });
    }
  }
  g.turn = g.playing[0];
  // ---- galleons alone, and robots bound for a land of their own, are there first
  for (const f of fleets) { g.ships[f.to] += f.n; events.push({ r: { t: 'fleet', from: f.from, to: f.to, n: f.n }, by: f.e }); }
  for (const q of groups) if (g.own[q.to] === q.e) { q.done = true; events.push({ r: reach(g, q.e, q.to, [q]), by: q.e }); }
  // ---- two columns that march at each other meet on the border: robot against robot, and one column goes no further
  for (const a of groups) {
    if (a.done || a.way !== 'march') continue;
    const b = groups.find((q) => !q.done && q.way === 'march' && q.e !== a.e && q.from === a.to && q.to === a.from);
    if (!b) continue;
    g.count++;
    const r = fight(g, EMPIRES[a.e].atk, EMPIRES[b.e].atk, a.n, b.n), [w, l] = r.won ? [a, b] : [b, a], left = r.won ? r.left : b.n - r.fell;
    events.push({ r: { t: 'march', fought: true, met: true, won: true, n: w.n, left, lost: w.n - left, d: l.n, fell: l.n, from: w.from, to: w.to, by: w.e, against: l.e, taken: 0, boats: 0 }, by: w.e });
    w.n = left; l.n = 0; l.done = true;
  }
  // ---- the attacks, land by land
  const targets = [...new Set(groups.filter((q) => !q.done).map((q) => q.to))].sort((x, y) => x - y);
  for (const to of targets) {
    const by = new Map();
    for (const q of groups) if (!q.done && q.to === to) { if (!by.has(q.e)) by.set(q.e, []); by.get(q.e).push(q); }
    const rank = [...by.keys()].map((e) => { let w = 0; for (const q of by.get(e)) w += q.n * attackOf(g, e, to, q.way); return [e, Math.round(w * 1e6)]; }).sort((p, q) => q[1] - p[1] || order.indexOf(p[0]) - order.indexOf(q[0]));
    for (const [e] of rank) {
      const qs = by.get(e).sort((p, q) => q.n - p.n || p.from - q.from);
      for (const q of qs) q.done = true;
      if (g.year <= EMPIRE.truce && g.own[to] >= 0 && g.own[to] !== e) {
        // (in the first year the empires leave each other alone: whoever comes second to a land goes home)
        let n = 0, boats = 0;
        for (const q of qs) { g.arm[q.from] += q.n; g.ships[q.from] += q.boats; n += q.n; boats += q.boats; }
        events.push({ r: { t: qs[0].way, back: true, from: qs[0].from, to, n, boats, by: e, against: g.own[to], parts: qs.map((q) => ({ from: q.from, n: q.n, boats: q.boats, way: q.way })) }, by: e });
        continue;
      }
      g.count++;
      events.push({ r: reach(g, e, to, qs), by: e });
    }
  }
  // ---- who is left: an empire without a land is no more; whoever holds enough of the world has won
  for (const e of g.playing) {
    if (!g.alive[e] || landsOf(g, e) > 0) continue;
    g.alive[e] = false;
    for (let k = events.length - 1; k >= 0; k--) { const r = events[k].r; if (r.fought && r.won && !r.met && r.against === e) { r.fallen = e; break; } }
  }
  const still = g.playing.filter((p) => g.alive[p]);
  for (const e of still) if (landsOf(g, e) >= EMPIRE.win) g.winner = e;
  if (g.winner < 0 && still.length === 1) g.winner = still[0];
  if (g.winner >= 0) return { events, spring: false };
  // ---- the next season: after the last year, whoever holds the most has won
  let spring = false;
  g.season++;
  if (g.season > 3) { g.season = 0; g.year++; spring = true; }
  if (g.year > EMPIRE.years) g.winner = still.slice().sort((a, b) => landsOf(g, b) - landsOf(g, a) || a - b)[0];
  else begin(g);
  return { events, spring };
}

/** How far a conquest has come, 0 to 1 (its music reads it: `S`, the state of the session — its game, and whose empire is one's own). */
export const heatOf = (S) => { const g = S?.game; if (!g || S.phase !== 'play' || !(S.me >= 0)) return 0.08; return Math.min(1, 0.1 + 0.9 * Math.max(landsOf(g, S.me) / EMPIRE.win, (g.year - 1) / 16)); };
/** How much empire `e` knows of land `at`: 2 its numbers, 1 roughly (a land beside one of its own), 0 nothing. */
export function knows(g, e, at) {
  if (g.own[at] === e || g.spied[e].includes(at)) return 2;
  return LANDS[at].next.some((b) => g.own[b] === e) ? 1 : 0;
}
/** Robots said roughly: 'a few' (to 15), 'some' (to 40), 'many' (to 100), 'a host'. */
export const roughly = (n) => (n <= 0 ? 'none' : n <= 15 ? 'a few' : n <= 40 ? 'some' : n <= 100 ? 'many' : 'a host');
/** The least and the most a word for a number of robots allows: [least, most]. */
export const between = (n) => (n <= 15 ? [1, 15] : n <= 40 ? [16, 40] : n <= 100 ? [41, 100] : [101, Math.max(160, Math.round(n * 1.3))]);

// ---------------------------------------------------------------------------------- an empire that plays by itself
/**
 * The orders empire `e` gives for a season when it plays by itself. The same on every page, from the same game —
 * and without a look at what the others order: all play at once. In spring it spends (a fort for a home that has
 * none, the militia of a land beside its own when the land pays that back in three springs, galleons when it has
 * nothing left to take by land, robots in the city nearest its front), attacks where it is likely to win —
 * what completes a region and what holds a city first —, marches what is behind its lines towards them, and sails
 * for another shore when it has no neighbour left to take. `bold` (0 to 1): the chance of winning it wants before
 * it attacks is 0.8 less a quarter of it.
 */
export function empireOrders(g, e, bold = 0.5) {
  const E = EMPIRES[e], orders = [], want = 0.8 - 0.25 * bold;
  const w = copyGame(g); // (it tries its orders out on a game of its own, as if they were played one after the other)
  w.turn = e;
  const order = (o) => { if (refuses(w, o)) return null; orders.push(o); return give(w, o); };
  const foreign = (i) => LANDS[i].next.some((b) => w.own[b] !== e && wayBetween(e, i, b));
  const mine = () => { const out = []; for (let i = 0; i < N; i++) if (w.own[i] === e) out.push(i); return out; };
  const home = HOMES[e];
  /** What stays behind in land `a` when robots leave it: a city is never emptied — a fifth of what stands there, ten at the least; in its home, a quarter and twenty while the empires leave each other alone, two fifths and forty after; and more in a city another empire stands beside. */
  const threat = (a) => LANDS[a].next.some((b) => w.own[b] >= 0 && w.own[b] !== e);
  const kept = (a) => (a === home ? (threat(a) || w.year > EMPIRE.truce ? Math.max(40, Math.ceil(w.arm[a] * 0.4)) : Math.max(20, Math.ceil(w.arm[a] * 0.25))) : LANDS[a].city ? Math.max(threat(a) ? 20 : 10, Math.ceil(w.arm[a] * 0.2)) : foreign(a) ? 3 : 0);
  const spare = (a) => Math.min(w.idle[a], w.arm[a] - kept(a));
  // ---- money: a fort for a home that an enemy stands beside in strength; galleons when there is nothing left to take by land; robots in the city nearest its front
  if (w.own[home] === e && !w.fort[home] && w.gold[e] >= E.fort + E.army * 10) order({ t: 'fort', at: home }); // (a home that has lost its fort gets one again, as soon as there is money for it)
  if (w.season === EMPIRE.buys) for (let k = 0; k < 2; k++) {
    // (a militia bought over: the land beside its own that pays the most for its price — a city, the last land of a region — if that is a third of the price a spring, and half its money at the most)
    let best = -1, bv = 1 / 3;
    for (const a of mine()) for (const b of LANDS[a].next) {
      if (w.own[b] !== -1) continue;
      const cost = costOf(w, { t: 'bribe', at: b });
      if (cost > w.gold[e] * 0.5) continue;
      const L = LANDS[b], region = REGION_LANDS[L.region].every((i) => i === b || w.own[i] === e), v = (yieldOf(e, b) + (region ? REGIONS[L.region].bonus : 0)) / cost + hash(g.count * 17 + b, e) * 1e-4;
      if (v > bv) { bv = v; best = b; }
    }
    if (best < 0 || !order({ t: 'bribe', at: best })) break;
  }
  const front = mine().filter(foreign), cities = mine().filter((i) => LANDS[i].city);
  if (cities.length) {
    const ports = cities.filter((c) => LANDS[c].coast).sort((a, b) => w.arm[b] - w.arm[a] || a - b);
    // (galleons: when the sea is all its front — or for a third of its money while it has fewer than a harbour's robots need)
    if (ports.length) { const port = ports[0], need = Math.ceil((w.arm[port] - kept(port)) / E.carry) - w.ships[port], n = Math.min(need, Math.floor((w.gold[e] * (front.length ? 0.25 : 0.6)) / E.ship)); if (n >= 1 && (!front.length || w.gold[e] >= E.army * 30)) order({ t: 'ship', at: port, n }); }
    // (the city nearest the front: by the fewest marches through its own lands — a harbour, when the front is the sea)
    const far = marches(w, e, front.length ? front : ports);
    const city = cities.slice().sort((a, b) => (far[a] ?? 99) - (far[b] ?? 99) || a - b)[0], n = Math.floor(w.gold[e] / E.army);
    if (n > 0) order({ t: 'raise', at: city, n });
  }
  // (whoever holds the most lands is whom the others go for first: the more it holds, the more its lands are worth taking)
  const held = EMPIRES.map((_, k) => landsOf(w, k)), rival = (b) => (w.own[b] >= 0 ? 0.3 + (1.5 * held[w.own[b]]) / EMPIRE.win : 0);
  // ---- attacks: again and again the best one there is, while one is worth making
  for (let round = 0; round < 60; round++) {
    let best = null, bv = 0;
    for (const a of mine()) {
      const n = spare(a);
      if (n < 5) continue;
      for (const b of LANDS[a].next) {
        if (w.own[b] === e || !wayBetween(e, a, b)) continue;
        const f = forecast(attackOf(w, e, b, 'march'), defenceOf(w, b), n, w.arm[b]);
        if (f.win < want) continue;
        // (worth: a city, the last land of a region, a rival's land, what it yields, and what is left of one's robots after)
        const L = LANDS[b], region = REGION_LANDS[L.region].every((i) => i === b || w.own[i] === e);
        const v = f.win * (1 + (L.city ? 1.2 : 0) + (region ? 2 : 0) + (L.region === LANDS[home].region ? 0.6 : 0) + rival(b) + L.gold * 0.0025) + (f.left / n) * 0.2 + hash(g.count * 31 + a, b) * 0.01;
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
      if (far[a] === 0) continue;
      const n = spare(a);
      if (n < 1) continue;
      const to = LANDS[a].next.filter((b) => w.own[b] === e && wayBetween(e, a, b) && (far[b] ?? 99) < (far[a] ?? 99)).sort((x, y) => (far[x] ?? 99) - (far[y] ?? 99) || x - y)[0];
      if (to !== undefined) order({ t: 'march', from: a, to, n });
    }
  }
  // ---- by sea: from each harbour that has galleons and robots to spare, to the shore that is easiest to take — when
  // nothing is left to take by land, or when it has more galleons than it needs to hold what it has
  const ports = mine().filter((i) => LANDS[i].coast && w.docked[i] > 0 && spare(i) >= 8 && (!lines.length || !foreign(i))).sort((a, b) => w.idle[b] - w.idle[a] || a - b);
  for (const port of ports) {
    const n = Math.min(spare(port), w.docked[port] * E.carry);
    if (n < 5) continue;
    let best = -1, bv = want;
    for (let b = 0; b < N; b++) { if (!LANDS[b].coast || w.own[b] === e) continue; const f = forecast(attackOf(w, e, b, 'sail'), defenceOf(w, b), n, w.arm[b]); const v = f.win + (LANDS[b].city ? 0.05 : 0) + rival(b) * 0.2 + (w.own[b] >= 0 && held[w.own[b]] >= 45 ? 0.6 : 0) - farBetween(port, b) * 1.6; /* (whoever is two thirds of the way to the world is sailed against from afar) */ if (f.win >= want && v > bv) { bv = v; best = b; } }
    if (best >= 0) order({ t: 'sail', from: port, to: best, n });
    else if (lines.length) {
      // (no shore it can take: its robots go to the nearest land of its own that has a front, and is by the sea)
      const to = lines.filter((i) => LANDS[i].coast && i !== port).sort((a, b) => farBetween(port, a) - farBetween(port, b) || a - b)[0];
      if (to !== undefined) order({ t: 'sail', from: port, to, n });
    }
    if (w.winner >= 0) return orders;
  }
  // (galleons with nothing to carry go to the harbour of its own where the most robots wait for one)
  {
    const waits = (i) => spare(i) - w.ships[i] * E.carry, goal = mine().filter((i) => LANDS[i].coast && waits(i) >= 8 && (!lines.length || !foreign(i))).sort((a, b) => waits(b) - waits(a) || a - b)[0];
    if (goal !== undefined) for (const a of mine()) { if (a === goal || !LANDS[a].coast || !(w.docked[a] > 0) || spare(a) >= 5) continue; order({ t: 'fleet', from: a, to: goal, n: w.docked[a] }); }
  }
  if (!lines.length) {
    // (nothing to take by land: what is inland gathers at a harbour)
    const harbour = mine().filter((i) => LANDS[i].coast && LANDS[i].city).sort((a, b) => a - b)[0] ?? mine().filter((i) => LANDS[i].coast).sort((a, b) => a - b)[0];
    if (harbour !== undefined) { const far = marches(w, e, [harbour]); for (const a of mine()) { if (a === harbour || spare(a) < 1) continue; const to = LANDS[a].next.filter((b) => w.own[b] === e && wayBetween(e, a, b) && (far[b] ?? 99) < (far[a] ?? 99)).sort((x, y) => x - y)[0]; if (to !== undefined) order({ t: 'march', from: a, to, n: spare(a) }); } }
  }
  return orders;
}
/** How many marches through the lands of empire `e` each of its lands is from the nearest of `goals`: land → marches. */
function marches(g, e, goals) {
  const far = {}, q = [];
  for (const i of goals) { far[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const a = q[h]; for (const b of LANDS[a].next) if (g.own[b] === e && far[b] === undefined && wayBetween(e, b, a)) { far[b] = far[a] + 1; q.push(b); } }
  return far;
}
/** How far apart two lands are on the map, as a share of its width (0 to 1) — whole numbers went into it: the same on every page. */
export function farBetween(a, b) {
  const dx = Math.abs(LANDS[a].at[0] - LANDS[b].at[0]), dy = LANDS[a].at[1] - LANDS[b].at[1], w = 28800;
  return Math.round((Math.sqrt(Math.min(dx, w - dx) ** 2 + dy * dy) / w) * 1e6) / 1e6;
}
