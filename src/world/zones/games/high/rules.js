// Higher Ground: a board game played life-size, for one (against a robot), two or three. Each player has two
// builders on a board of twenty-one squares — five by five, its corners cut off. A turn is a move, then a storey:
// one builder steps to a square beside it (never more than one storey up), then builds a storey on a square beside
// where it now stands — and on a tower of three storeys, a lid that closes it for good. Whoever steps up onto a
// third storey wins. Whoever cannot make a turn is out. (A game may also give each player a spring — once, a step
// two storeys up instead of one: the game as it is played leaves it out, it made the rules harder to read than
// the board.) Its rules, without a renderer: the game, its checks and the players that play by themselves read
// them.
//
// The board stands in the valley, on a terrace of marble everybody who passes sees: what a table plays is told to
// those who only watch (tellOf, heard), and when nobody plays the board plays a game by itself (showAt).
//
// A square is a number, 0 to 24: x + 5 y (x to the east, y to the south); the four corners are not squares.

export const HIGH = {
  name: 'Higher Ground',
  at: { x: -18, z: -130 }, // the middle of the board: on the grass inside the loop of the quads' track, under Lookout Hill — open ground with no tree on it, which whoever walks or drives by sees
  half: 11.9, // m: half the side of the terrace the board lies on
  gate: { x: -18, z: -113.4, yaw: Math.PI }, // where one asks to play: at the south edge of the terrace, on the side of the valley, looking at the board (a heading of the valley: 0 looks south)
  watch: 150, // m: how near one must be for the board to show a game one does not play (its robots are made then)
  show: { turn: 2.6, rest: 10, most: 36, skill: 0.5 }, // the game the board plays by itself when nobody does: s a turn, s before the next game, turns at the most, how well its robots play
  every: 10, // s: a table is made up every so often, on the clock everybody shares
  side: 3, // m: a square
  storey: 1.1, // m: a storey
  seats: 3, // players at a table, at the most
  think: 0.9, // s a robot takes over its turn
  grace: 1.5, // s after the start in which who sits at the table is still being heard
  step: 1 / 60,
};
export const SIZE = 5, TOP = 3;
/**
 * How high the terrace stands (m): a hand over the highest ground under it — `ground(x, z)` is the height of the
 * valley there. The same on every page.
 */
export function deckOf(ground) {
  const L = HIGH, r = L.half + 0.8;
  let hi = -Infinity;
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) hi = Math.max(hi, ground(L.at.x + (i * r) / 6, L.at.z + (j * r) / 6));
  return Math.round((hi + 0.3) * 20) / 20;
}
/**
 * How well the robot one plays alone against plays: `skill` is how often it looks ahead at all (see robotTurn). A
 * win against the first is not for the board of scores.
 */
export const LEVELS = [
  { name: 'Apprentice', skill: 0.4, note: 'The robot is careless more often than not. A win against it is not for the board.' },
  { name: 'Builder', skill: 0.85, note: 'The robot looks ahead, and slips now and then.' },
  { name: 'Architect', skill: 1, note: 'The robot never slips.' },
];
/** How far a game has come, 0 to 1 (its music reads it): the storeys built — `S`, what the session shows (its game). */
export const heatOf = (S) => { const g = S?.game; if (!g) return 0.05; let n = 0; for (const h of g.h) n += h; return Math.min(1, 0.1 + n / 26); };
/** Is `i` a square of the board? (the corners are cut off) */
export const onBoard = (i) => i >= 0 && i < 25 && i !== 0 && i !== 4 && i !== 20 && i !== 24;
export const SQUARES = Array.from({ length: 25 }, (_, i) => i).filter(onBoard);
/** The squares beside each square (up to eight). */
export const BESIDE = Array.from({ length: 25 }, (_, i) => {
  const x = i % 5, y = Math.floor(i / 5), out = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && nx < 5 && ny >= 0 && ny < 5 && onBoard(nx + 5 * ny)) out.push(nx + 5 * ny); }
  return out;
});
/** Where the builders stand as a game begins, by how many play: seat → its two squares. */
export const STARTS = { 2: [[6, 18], [8, 16]], 3: [[6, 18], [8, 16], [2, 22]] };
export const SEAT_NAMES = ['Red', 'Blue', 'Yellow'];

/**
 * A game for `n` players (2 or 3): { n, h (the storeys of each square, 0 to 3), lid (closed for good), at (seat →
 * the squares of its two builders), turn (whose it is), spring (seat → still in hand), out (seat → out of the
 * game), winner (-1 while it goes on), count (turns made), made (seat → turns it made) }. `spring`: false for a
 * game without springs.
 */
export function newGame(n = 2, spring = true) {
  return { n, h: new Array(25).fill(0), lid: new Array(25).fill(false), at: STARTS[n].map((p) => p.slice()), turn: 0, spring: new Array(n).fill(!!spring), out: new Array(n).fill(false), winner: -1, count: 0, made: new Array(n).fill(0) };
}
export const copyGame = (g) => ({ n: g.n, h: g.h.slice(), lid: g.lid.slice(), at: g.at.map((p) => p.slice()), turn: g.turn, spring: g.spring.slice(), out: g.out.slice(), winner: g.winner, count: g.count, made: g.made.slice() });
/** Who stands on square `i`: its seat, or -1. */
export function whoOn(g, i) { for (let s = 0; s < g.n; s++) if (!g.out[s] && (g.at[s][0] === i || g.at[s][1] === i)) return s; return -1; }

/**
 * The turns seat `s` may make: [{ r (which builder: 0 or 1), from, to, build (-1: the step wins, nothing is built),
 * spring (the step is two storeys up) }]. A step that leaves nothing to build on is not a turn.
 */
export function turnsOf(g, s, out = []) {
  out.length = 0;
  if (g.winner >= 0 || g.out[s]) return out;
  const taken = new Array(25).fill(false);
  for (let p = 0; p < g.n; p++) if (!g.out[p]) { taken[g.at[p][0]] = true; taken[g.at[p][1]] = true; }
  for (let r = 0; r < 2; r++) {
    const from = g.at[s][r], h0 = g.h[from];
    for (const to of BESIDE[from]) {
      if (taken[to] || g.lid[to]) continue;
      const up = g.h[to] - h0;
      if (up > 2 || (up === 2 && !g.spring[s])) continue;
      const spring = up === 2;
      // (stepping up onto a third storey wins: nothing is built after)
      if (g.h[to] === TOP && up > 0) { out.push({ r, from, to, build: -1, spring }); continue; }
      for (const b of BESIDE[to]) if (!g.lid[b] && (b === from || !taken[b])) out.push({ r, from, to, build: b, spring });
    }
  }
  return out;
}

/** Makes a turn (one of turnsOf): the game moves on to the next player who can play — or is won. Returns the game. */
export function play(g, t) {
  const s = g.turn;
  g.at[s][t.r] = t.to;
  if (t.spring) g.spring[s] = false;
  g.count++; g.made[s]++;
  if (t.build < 0) { g.winner = s; return g; }
  if (g.h[t.build] >= TOP) g.lid[t.build] = true; else g.h[t.build]++;
  // the next player who has a turn to make; who has none is out — and the last one in wins
  for (let k = 0; k < g.n; k++) {
    g.turn = (g.turn + 1) % g.n;
    if (g.out[g.turn]) continue;
    if (turnsOf(g, g.turn, _turns).length) break;
    g.out[g.turn] = true;
  }
  const left = g.out.map((o, i) => (o ? -1 : i)).filter((i) => i >= 0);
  if (left.length === 1) g.winner = left[0];
  return g;
}
const _turns = [];
/** Is this a turn seat `s` may make now? (what a page is told by another is checked before it is played) */
export const legal = (g, s, t) => g.turn === s && turnsOf(g, s, []).some((q) => q.from === t.from && q.to === t.to && q.build === t.build);
/** The turn of `turnsOf(g, g.turn)` that goes from → to and builds on `build` (or null). */
export const findTurn = (g, from, to, build) => turnsOf(g, g.turn, []).find((q) => q.from === from && q.to === to && q.build === build) || null;

// ---------------------------------------------------------------------------------- a player that plays by itself
const CENTRE = Array.from({ length: 25 }, (_, i) => 2 - Math.max(Math.abs((i % 5) - 2), Math.abs(Math.floor(i / 5) - 2)) * 0.5);
/** How good the game looks to seat `s` (the more the better). */
function value(g, s) {
  if (g.winner >= 0) return g.winner === s ? 1e6 : -1e6;
  let v = 0;
  for (let p = 0; p < g.n; p++) {
    if (g.out[p]) { if (p === s) return -1e6; continue; }
    let mine = 0;
    for (const sq of g.at[p]) {
      const h = g.h[sq];
      mine += [0, 1.2, 3.6, 0][h] + CENTRE[sq] * 0.5;
      // (room to move, and to climb: the squares beside it that it could step to, the higher the better)
      for (const b of BESIDE[sq]) if (!g.lid[b] && g.h[b] <= h + 1) mine += 0.12 + (g.h[b] > h ? 0.25 * g.h[b] : 0) + (h === 2 && g.h[b] === TOP ? 6 : 0);
    }
    v += p === s ? mine : -mine / (g.n - 1);
  }
  return v;
}
const hash = (a, b) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
/** What the game is worth to seat `s`, looking `depth` turns ahead: whoever plays takes what is best for them — the others, what is worst for `s`. */
function look(g, s, depth, a, b) {
  if (g.winner >= 0 || depth === 0) return value(g, s);
  const turns = turnsOf(g, g.turn, []), mine = g.turn === s;
  // (a step that wins is taken at once, by whoever has it)
  for (const t of turns) if (t.build < 0) return mine ? 1e6 - (9 - depth) : -1e6 + (9 - depth);
  let best = mine ? -Infinity : Infinity;
  for (const t of turns) {
    const v = look(play(copyGame(g), t), s, depth - 1, a, b);
    if (mine) { if (v > best) best = v; if (best > a) a = best; } else { if (v < best) best = v; if (best < b) b = best; }
    if (a >= b) break;
  }
  return best;
}
/**
 * The turn a robot makes for the seat whose turn it is — the same on every page, from the same game: it takes a
 * step that wins, never leaves another a step that wins if it can help it, and otherwise looks two turns ahead
 * (three when it has few turns to choose from). `skill` (0 to 1): how often it looks ahead at all.
 */
export function robotTurn(g, skill = 1) {
  const s = g.turn, turns = turnsOf(g, s, []);
  if (!turns.length) return null;
  const win = turns.find((t) => t.build < 0);
  if (win) return win;
  // (`g.salt`, when a game has one: its robots choose otherwise than those of another — the games the board plays by itself)
  const salt = (g.salt | 0) * 7919;
  const careless = hash(g.count * 7 + s + salt, 99) >= skill, depth = careless ? 1 : turns.length < 14 ? 3 : 2;
  let best = null, bv = -Infinity;
  turns.forEach((t, k) => {
    // (between turns as good as each other: one picked by the game itself, never by chance)
    const v = look(play(copyGame(g), t), s, depth - 1, -Infinity, Infinity) + hash(g.count * 131 + k + salt, s) * (salt ? 0.6 : 0.05);
    if (v > bv) { bv = v; best = t; }
  });
  return best;
}

// ---------------------------------------------------------------------------------- what is told, and what is shown
/**
 * The steps that would win for somebody else were it their turn: [{ seat, from, to }] — a builder of another seat on
 * a second storey, beside a third that nobody stands on and no core seals. What one should seal now.
 */
export function threats(g, me) {
  const out = [];
  if (g.winner >= 0) return out;
  for (let s = 0; s < g.n; s++) {
    if (s === me || g.out[s]) continue;
    for (const from of g.at[s]) if (g.h[from] === TOP - 1) for (const to of BESIDE[from]) if (g.h[to] === TOP && !g.lid[to] && whoOn(g, to) < 0) out.push({ seat: s, from, to });
  }
  return out;
}

const LAST = 16250; // (a turn in one number: from + 25 to + 625 (the square built on + 1), under this)
/**
 * What a page tells the others of its table — six numbers, none over ten million (what the relay carries): that
 * one sits at it, and how its game stands (how many play, who is out, who has won, whose turn it is, the builders
 * of the third seat, the last square); when one sat down; how many turns one has made, and the last of them (`last`:
 * { from, to, b: the square built on + 1 }); the storeys of twenty squares, ten a number (4: sealed); the builders
 * of the first two seats. The pages of a table play each other's turns from it; whoever only watches draws the
 * board from it. `g`: null before the table is made up.
 */
export function tellOf(g, joined, k = 0, last = null) {
  const turn = (last ? last.from + 25 * last.to + 625 * last.b : 0) + LAST * Math.min(600, Math.max(0, k | 0));
  if (!g) return [1, joined, turn, 0, 0, 0];
  const digit = (i) => (g.lid[i] ? 4 : g.h[i]);
  const st = (g.n - 2) + 2 * (g.out[0] ? 1 : 0) + 4 * (g.out[1] ? 1 : 0) + 8 * (g.out[2] ? 1 : 0) + 16 * (g.winner + 1) + 64 * g.turn;
  const third = g.n > 2 ? g.at[2][0] + 25 * g.at[2][1] : 0;
  let a = 0, b = 0;
  for (let i = 9; i >= 0; i--) { a = a * 5 + digit(SQUARES[i]); b = b * 5 + digit(SQUARES[10 + i]); }
  return [3 + 4 * st + 1024 * third + 640000 * digit(SQUARES[20]), joined, turn, a, b, g.at[0][0] + 25 * g.at[0][1] + 625 * g.at[1][0] + 15625 * g.at[1][1]];
}
/**
 * What such numbers say: { joined, k, from, to, b, game } — `game`: the board as that page has it ({ n, h, lid, at,
 * out, winner, turn }: enough to draw it), null before its table is made up or when the numbers are no board. Null
 * when they are not a table's at all. (They come from another browser: nothing in them is taken on trust.)
 */
export function heard(d) {
  if (!Array.isArray(d) || d.length < 6 || !d.slice(0, 6).every((v) => Number.isFinite(v) && Math.abs(v) < 1e7) || !(d[0] >= 1) || d[2] < 0) return null;
  const n0 = Math.floor(d[0]), t = Math.floor(d[2]), last = t % LAST;
  const out = { joined: d[1] | 0, k: Math.floor(t / LAST), from: last % 25, to: Math.floor(last / 25) % 25, b: Math.floor(last / 625), game: null };
  if (!(n0 & 2) || d[3] < 0 || d[4] < 0 || d[5] < 0) return out;
  const st = Math.floor(n0 / 4) % 256, third = Math.floor(n0 / 1024) % 625, n = 2 + (st & 1), h = new Array(25).fill(0), lid = new Array(25).fill(false);
  const set = (i, v) => { h[i] = Math.min(TOP, v); lid[i] = v === 4; };
  let a = Math.floor(d[3]), b = Math.floor(d[4]);
  for (let i = 0; i < 10; i++) { set(SQUARES[i], a % 5); set(SQUARES[10 + i], b % 5); a = Math.floor(a / 5); b = Math.floor(b / 5); }
  set(SQUARES[20], Math.floor(n0 / 640000) % 5);
  const r = Math.floor(d[5]), at = [[r % 25, Math.floor(r / 25) % 25], [Math.floor(r / 625) % 25, Math.floor(r / 15625) % 25]];
  if (n > 2) at.push([third % 25, Math.floor(third / 25)]);
  // (whoever is out stays where they stood, and the others walk over them: only those still in the game take a square)
  const gone = at.map((_, s) => !!(st & (2 << s))), live = at.filter((_, s) => !gone[s]).flat(), winner = (Math.floor(st / 16) % 4) - 1, turn = Math.floor(st / 64) % 4;
  if (a || b || r >= 390625 || !at.flat().every(onBoard) || new Set(live).size !== live.length || live.some((i) => lid[i]) || winner >= n || turn >= n) return out;
  out.game = { n, h, lid, at, out: gone, winner, turn };
  return out;
}

/**
 * The game the board plays by itself when nobody does: two robots — careless ones, no two games alike —, a turn every
 * few seconds on the clock everybody shares (`clock`, in ms), another game a little after one is won. `cache`: kept
 * by whoever asks, from one call to the next (the game is played on from where it was; whoever arrives plays it from
 * its start — `most` turns a call, so that nobody's picture waits for it). Returns it: { n (which game), game, turns
 * (made so far), last (the turn just made: { build, lid, at (s into the game) }, or null), since (s into the game),
 * behind (it has turns to catch up with) }.
 */
export function showAt(clock, cache = {}, most = Infinity) {
  const P = HIGH.show, slot = P.most * P.turn + P.rest, n = Math.floor(clock / 1000 / slot), since = clock / 1000 - n * slot, want = Math.min(P.most, Math.floor(since / P.turn));
  if (cache.n !== n || cache.turns > want) { cache.n = n; cache.game = newGame(2, false); cache.game.salt = (n % 9973) + 1; cache.turns = 0; cache.last = null; }
  const g = cache.game;
  let made = 0;
  while (cache.turns < want && g.winner < 0 && made < most) {
    const t = robotTurn(g, P.skill);
    if (!t) break;
    made++;
    cache.last = { build: t.build, lid: t.build >= 0 && g.h[t.build] >= TOP, at: (cache.turns + 1) * P.turn };
    play(g, t); cache.turns++;
  }
  cache.since = since; cache.behind = cache.turns < want && g.winner < 0;
  return cache;
}
