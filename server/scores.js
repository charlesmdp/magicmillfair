// Leaderboards of the fair's games, independent of where they are kept: server/index.js (a JSON file) and
// cloudflare/worker.js (the storage of a Durable Object) both go through this (see routes.js).
//
//   GET    /api/scores?board=sky[&device=]          → { board, tops: { day, week, month, all }, top }
//   GET    /api/scores?board=all[&device=]          → { boards: { sky: { tops, top }, race: … } }
//   POST   /api/run     { board, device }           → { run }      a signed note of when the run started, and for which browser
//   POST   /api/scores  { board, name, score, run, device } → { board, tops, top, rank, best }
//          …and, for a visitor without an account: { guest: true, day, would: { week, month, all }, claim }
//   POST   /api/scores/claim { device, claims: [claim…] }   → { claimed: [board…], boards }
//   DELETE /api/scores?board=sky&name=Somebody      → { removed }  (the administrator only)
//
// Scores belong to accounts. Everybody plays, and sees their score — but:
//   - with an account (free), a score goes on the four lists under the name of the account, whatever name the
//     robot goes by: nobody else can write under it (409 { taken } for a visitor who plays under that name);
//   - without one, it goes on the list of the day only. The answer says where it would stand in the others
//     (`would`: 1 = first, 0 = beyond the ten that are shown) and carries a `claim` — a note signed by the
//     server, good for half an hour in the browser that made the score: the page hands it back once an account
//     has been made, and the score counts for the week, the month and all time after all. Nothing is kept about
//     the guest meanwhile. (A score the server does not believe, or of a visitor kept out in silence, comes
//     without one.)
// The boards from before scores belonged to accounts were written under free names: they are put away, once
// (`board0:<id>`, shown nowhere, deleted by nobody), and the lists start again.
// A visitor who is kept out in silence (bans.js) plays on: their scores are kept apart (`shadow:<device>`) and
// mixed into the lists they are shown — theirs alone (`device`, with a GET, says who is asking).
//
// Each list holds one line per name, best first: [{ name, score }]. `top` is the all-time list again, as the
// first version of the game expects it ({ name, ms }). Four lists per board: the day, the week (from Monday),
// the month — all three by the UTC calendar — and all time.
//
// Scores come from the players' own browsers: but for the twelve games the server can play again (replay.js),
// there is no referee. What is believed is bounded (see BOARDS); better than any of its game's bots, a score waits
// for the owner (`fast`, beyondBots()). A score only counts with the note of its run, handed out by this server
// to the browser that started the run: the time between the note and the score must fit the game (a climb
// announced as 150 s cannot arrive 20 s after its start; a 45-second game cannot be over in 10). A note is used
// once, by that browser. The administrator can take a line off.
import { cleanName } from './protocol.js';

/**
 * board id → what a score is. order 'asc': a time in ms, the lower the better, and the run lasted about that
 * long (or `length` ms at least, where the time is not that of the whole run); order 'desc': points, and the
 * game lasts `length` ms (never less), plus `each` ms for every point where points take time to make.
 * min / max: what is believed: under `min` (over `max`) nobody can be — what the rules of the game prove (flat
 * out all the way, the shortest way), or else three quarters of the best its bots ever did. `added` (order
 * 'asc'): how much of a time may be penalties put on the clock — a run cannot have lasted less than its time less
 * that much. `fast`: the best any of the game's own bots did (the checks of each game print it, and the lab's
 * notes): a better score is not believed until the owner has looked at it — it is kept apart like one the
 * referee played again and did not believe (its author sees it, nobody else), and listed for the owner as
 * "faster than any bot" (routes.js, beyondBots()).
 */
export const BOARDS = {
  sky: { order: 'asc', min: 112_000, fast: 150_000, max: 6 * 3600_000 }, // the climb: a bot that never misses needs about 150 s
  race: { order: 'asc', min: 45_000, fast: 54_000, max: 3600_000 }, // three laps on a quad: a bot that never lifts needs about 54 s; boosted all the way round (nobody is) it would take 45
  shoot: { order: 'desc', min: 1, max: 9999, length: 45_000 }, // the shooting gallery
  mole: { order: 'desc', min: 1, max: 9999, length: 45_000 }, // whack-a-mole
  milk: { order: 'desc', min: 1, max: 9999, length: 45_000 }, // milk for the clown
  bell: { order: 'desc', min: 1, max: 9999, length: 4_000 }, // the high striker: the best of three blows of the mallet
  wing: { order: 'desc', min: 1, max: 2000, each: 800 }, // the flying theatre: a point for each pair of columns passed, and no pair comes in less than 0.8 s
  // the six booths along the walk of the pier (see src/world/zones/games/Stalls.js)
  hoop: { order: 'desc', min: 1, max: 9999, length: 45_000 }, // baskets in 45 seconds
  stack: { order: 'desc', min: 1, max: 9999, length: 3_000, each: 10 }, // a tower: 35 points a floor at the very most, and no floor can be dropped in less than 0.4 s
  geiger: { order: 'desc', min: 1, max: 9999, length: 4_000, each: 30 }, // a sequence remembered: it has to be shown, then repeated
  fish: { order: 'desc', min: 1, max: 9999, length: 45_000 }, // fish brought up in 45 seconds
  scram: { order: 'asc', min: 130, max: 3000, length: 9_000 }, // the average of five reaction times, in ms: nobody is under 130 — and five alarms take their time
  cups: { order: 'desc', min: 1, max: 9999, length: 5_000, each: 25 }, // the cup that hides the core: every round has to be watched
  // Mostly Down, the water slide (an extra: src/extras/slide.js): from the top to the sea. `release`: the board
  // only exists once that switch is on (src/app/config.js: RELEASE)
  slide: { order: 'asc', min: 55_000, fast: 74_575, max: 3600_000, release: 'slide' }, // (its fastest bot — lying back, both shortcuts, by the pipes of sparks — needs 74.6 s)
  // …and the lab's other games (src/extras), each behind its own switch — the rules are those its checks print:
  // The Endless Pond is scored by how long one held, in ms (the more the better: `unit` says it is a time, and
  // a run cannot be over sooner than it claims to have lasted); the others are times, the less the better
  pond: { order: 'desc', min: 1000, max: 3600_000, each: 1, unit: 'time', release: 'pond' },
  boats: { order: 'asc', min: 37_000, fast: 45_983, max: 1800_000, release: 'boats' }, // Harbor Heaven: three laps (flat out all the way with every burst: 42.4 s; the helm of a boat that sails by itself: 45.98 s)
  hill: { order: 'asc', min: 23_000, fast: 23_200, max: 600_000, release: 'hill' }, // Jump the Logs: from the arch to the bell, 84 m (run flat out with nothing in the way: 23.3 s — what its bot does whenever nothing hits it, and nobody does better)
  crack: { order: 'asc', min: 9000, fast: 16_200, max: 1800_000, release: 'crack' }, // Bouncy Rock: fifty metres of cleft (the climber that reads it: 16.2 s at best)
  hollow: { order: 'asc', min: 16_000, fast: 22_100, max: 600_000, release: 'hollow' }, // The Nuclear Cave: one lap of the cave (the bot's clean lap: 22.1 s)
  // …and the seven games with a gate (src/extras/plug.js), each behind its own switch. Three are scored by how
  // long one held (as the pond is), three by a time; the golf by its strokes — a thousand for each — then by the
  // seconds of the round (`unit`: the back office writes it "31 strokes (2:07)"). The figures are those the
  // checks of each game print (tools/<id>-test.mjs holds them against this table).
  waves: { order: 'desc', min: 2500, max: 900_000, each: 1, unit: 'time', release: 'waves' }, // Big Tsunami
  lava: { order: 'desc', min: 1000, max: 98_000, fast: 93_900, each: 1, unit: 'time', release: 'lava' }, // No Touch Lava!: nobody holds longer than the lava takes to cover the highest column (a bot that reads the relief: 93.9 s at best)
  hive: { order: 'desc', min: 6000, max: 81_000, fast: 74_800, each: 1, unit: 'time', release: 'hive' }, // Bee Fly: the bees see to it that no comb lasts longer — in the net by 81 s at the very latest (its bot: 74.8 s at best)
  // Mostly Up & Down: the time the machine takes is the same for all (`length`); one's time is that, 3 s more for
  // each fall, a quarter of a second less for each spark — so a time may be well over what the run lasted (`added`)
  // (its bot: 76.5 s without a fall, 67.8 s with every one of the 67 sparks)
  flip: { order: 'asc', min: 67_000, fast: 67_800, max: 600_000, length: 84_000, added: 600_000, release: 'flip' },
  spiral: { order: 'asc', min: 144_000, fast: 161_000, max: 900_000, release: 'spiral' }, // Spiral of Death: from the first step to the bell (the fastest finish there can be: 144.9 s; its bot: 161 to 164 s)
  cars: { order: 'asc', min: 16_000, fast: 34_800, max: 180_000, release: 'cars' }, // Karting Simulator: three laps of the table (its least: the shortest way at the speed cap; its bot: 34.8 s)
  // Balthazar Golf: nine holes, one stroke on the first at the least (through its loop), two on each of the other
  // eight (no stroke plays one of them in one go) and nine at most; its seconds (`length`) no fewer than its rules
  // wait — 0.9 s on each tee, 1.5 s after each hole but the last, a quarter of a second of aim before each stroke:
  // 24 s. Its perfect player went round in 19 strokes and 83 s (the longer pause after a hole in one is not counted)
  golf: { order: 'asc', min: 17_000, fast: 19_083, max: 81_999, length: 24_000, unit: 'strokes', release: 'golf' },
  // …and six more (lab/NEWGAMES.md), each behind its own switch: times, the less the better. (Until a game is built
  // the figures only hold its place; its checks print the true ones.)
  ages: { order: 'asc', min: 95_000, fast: 127_000, max: 900_000, release: 'ages' }, // War Through the Ages: the time of the victory — its player wins in 2:07 at best, nothing found wins in under two minutes, and a war is called off after fifteen
  raft: { order: 'asc', min: 85_000, fast: 90_400, max: 900_000, release: 'raft' }, // Wild River: 644 m of river; the quickest water all the way, paddled flat out, takes 85 s (its crew: 90.4 s)
  walls: { order: 'asc', min: 38_000, fast: 49_000, max: 1800_000, release: 'walls' }, // Run the Walls (the whole way at the speed a bar throws one at: 38.3 s; its bot: 49 s)
  sneak: { order: 'asc', min: 26_000, fast: 125_000, max: 1800_000, release: 'sneak' }, // Robots Can See You (the shortest way, at a run: 30 s; its player, never caught and throwing no bolt: 2:32 at best)
  mine: { order: 'asc', min: 44_000, fast: 59_900, max: 1_800_000, release: 'mine' }, // Little Mine Train (its bold driver: 59.9 s)
  coaster: { order: 'asc', min: 100_000, fast: 126_500, max: 900_000, release: 'coaster' }, // Hold the Rails!: 2.4 km of rail; flat out all the way, by the short way at the fork, with nothing pushing the car off: 100.6 s (its rider, without a person's delay: 126.5 s)
  // Still Humming (src/extras/under.js): what is found over many visits, in a browser — the server cannot play it again,
  // and believes the bounds (`unit`: the back office writes it "87 of 100 (2:14:05)") and the pace of the finds, in ms
  // a find (`pace`): never quicker than half the fastest pace of the cave's own bot (1.40 s a find, at its second —
  // rounded down: 0.65 s); quicker than its pace over its whole route (99 found, the last at 9:22: 5.68 s a find),
  // not believed until the owner looks
  under: { order: 'desc', min: 1_000_000, max: 100_999_999, unit: 'found', pace: { least: 650, bot: 5_680 }, release: 'under' }, // Still Humming: things found × 1,000,000, then 999,999 less the seconds it took to find the last of them
  run: { order: 'desc', min: 1, max: 60_000, length: 2_000, each: 12 }, // the arcade cabinet: metres run (52 a second at the fastest), and 25 for an isotope now and then
  // (a board is added at the end: the place of each in this list is what the scores of the regulars are drawn from —
  // net/RegularScores.js)
  // The Dash: 250 m on foot from mark to mark, whichever of its ten courses is on. The shortest of them, each mark
  // cut as short as its reach allows, at a run all the way with nothing in the way: 28.6 s — its rules prove it
  // (tools/dash-test.mjs); a run is called off after 150 s. No `fast`: so little is left between that and what the
  // best runner makes of a course (its walker, straight from mark to mark: 29.7 s at best) that nothing is kept apart
  dash: { order: 'asc', min: 28_500, max: 150_000, release: 'dash' },
  // Look Both Ways (src/extras/cross.js): the lanes crossed, the more the better — no lane is crossed in less than
  // a hop takes (`each`; tools/cross-test.mjs holds its bot against it)
  cross: { order: 'desc', min: 1, max: 9999, each: 130, release: 'cross' },
  // The Rusty Herd (src/extras/herd.js): the metres ridden down the canyon, the more the better — no metre is
  // covered faster than the fastest beast leaps (`each`; tools/herd-test.mjs holds its rider against it)
  herd: { order: 'desc', min: 10, max: 99999, each: 35, release: 'herd' },
  // Up the Tall Tree (src/extras/tree.js): the time to the nest, the less the better — nobody is up sooner than a
  // tree of nothing but monkeys would throw one (tools/tree-test.mjs holds its climber against it); a climb is
  // called off after ten minutes
  tree: { order: 'asc', min: 20_000, max: 600_000, release: 'tree' },
  // Higher Ground (src/extras/high.js): the turns one took to win a game, the fewer the better — nobody wins in
  // fewer than three (three storeys are to be built first), and no game is over in a few seconds (`length`)
  high: { order: 'asc', min: 3, max: 999, length: 12_000, release: 'high' },
  // World in Pieces (src/extras/lands.js): the seasons a conquest took — sixty-six lands of the planet's 130 —, the
  // fewer the better; no planet is taken in a few minutes (`length`), nor in fewer than two years
  lands: { order: 'asc', min: 8, max: 200, length: 60_000, release: 'lands' },
  // Wet Paint (src/extras/paint.js): those one painted in a match of two and a half minutes — the more the better;
  // nobody paints faster than a ball can be fired (`each`), and no match is over in a few seconds (`length`)
  paint: { order: 'desc', min: 1, max: 400, each: 320, length: 10_000, release: 'paint' },
  // Robot Empire (src/extras/empire.js): the seasons a conquest took — sixty-six lands of the world's 130 —, the
  // fewer the better; nobody takes the world in a few seasons (`min`), nor in under a minute (`length`)
  empire: { order: 'asc', min: 12, max: 240, length: 60_000, release: 'empire' },
};
export const KEPT = { all: 200, month: 100, week: 100, day: 100 }, SHOWN = 10;
export const PERIODS = ['day', 'week', 'month', 'all'];
const SLACK = 20_000; // ms of grace between the clocks of the server and of a browser (a slow network, a slow phone)

const key = (name) => name.toLowerCase();
const two = (n) => String(n).padStart(2, '0');

/** The names of the day, the week and the month `at` (ms) falls in: { day: '2026-03-09', week: '2026-W11', month: '2026-03', all: 'all' }. */
export function periodKeys(at) {
  const d = new Date(at), y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
  // ISO week: the week of a date is the week of its Thursday
  const thu = new Date(Date.UTC(y, m, day));
  thu.setUTCDate(thu.getUTCDate() - ((thu.getUTCDay() + 6) % 7) + 3);
  const week = 1 + Math.round((thu - Date.UTC(thu.getUTCFullYear(), 0, 4)) / 604800000);
  return { day: `${y}-${two(m + 1)}-${two(day)}`, week: `${thu.getUTCFullYear()}-W${two(week)}`, month: `${y}-${two(m + 1)}`, all: 'all' };
}

// How long a run lasted by what its score says (ms): the time itself — or, for the golf, the seconds of the round
const clockOf = (rule, score) => (rule.unit === 'strokes' ? (score % 1000) * 1000 : score);
// (Still Humming: how much was found, and the seconds below at the last find)
const foundOf = (score) => ({ found: Math.floor(score / 1_000_000), secs: 999_999 - (score % 1_000_000) });

/** The line a POST asks to add ({ board, name, score, run }), or null when it makes no sense. */
export function cleanScore(body) {
  if (!body || typeof body !== 'object' || !Object.hasOwn(BOARDS, body.board)) return null;
  const rule = BOARDS[body.board], { min, max } = rule;
  const score = Math.round(Number(body.score ?? body.ms));
  if (!Number.isFinite(score) || score < min || score > max) return null;
  // (a round of golf shorter than its rules wait; things found quicker than the cave lets anybody find them)
  if (rule.unit === 'strokes' && clockOf(rule, score) < (rule.length || 0)) return null;
  if (rule.pace) { const { found, secs } = foundOf(score); if (secs * 1000 < found * rule.pace.least) return null; }
  if (typeof body.name !== 'string' || !body.name.trim()) return null;
  return { board: body.board, name: cleanName(body.name), score, run: typeof body.run === 'string' ? body.run : '' };
}

const lines = (list) => (Array.isArray(list) ? list.filter((e) => e && typeof e.name === 'string' && Number.isFinite(e.score ?? e.ms)).map((e) => ({ name: e.name, score: e.score ?? e.ms, at: e.at || 0 })) : []);

/** What is kept for a board, whatever was stored before (the first version kept one array of { name, ms, at }). */
export function boardState(stored, at = Date.now()) {
  const keys = periodKeys(at), old = Array.isArray(stored) ? { all: stored } : stored && typeof stored === 'object' ? stored : {};
  const state = { v: 2, all: lines(old.all) };
  for (const p of ['day', 'week', 'month']) state[p] = old[p] && old[p].key === keys[p] ? { key: keys[p], list: lines(old[p].list) } : { key: keys[p], list: [] };
  return state;
}

/**
 * Adds a score to the lists of a board — the four of them, or those of `periods` (the day alone, for a visitor
 * without an account). Returns { state, rank, day, best }: rank in the all-time list and in that of the day
 * (1 = first, 0 = not listed), best = a personal best in the widest of those lists.
 */
export function addScore(stored, board, { name, score }, at = Date.now(), periods = PERIODS) {
  const state = boardState(stored, at), asc = BOARDS[board].order === 'asc';
  const better = (a, b) => (asc ? a < b : a > b);
  let best = false;
  for (const p of periods) {
    let list = p === 'all' ? state.all : state[p].list;
    const mine = list.find((e) => key(e.name) === key(name));
    if (mine && !better(score, mine.score)) continue;
    if (p === periods[periods.length - 1]) best = true;
    list = list.filter((e) => e !== mine);
    list.push({ name, score, at });
    list.sort((a, b) => (asc ? a.score - b.score : b.score - a.score) || a.at - b.at);
    list = list.slice(0, KEPT[p]);
    if (p === 'all') state.all = list; else state[p].list = list;
  }
  return { state, rank: state.all.findIndex((e) => key(e.name) === key(name)) + 1, day: state.day.list.findIndex((e) => key(e.name) === key(name)) + 1, best };
}

/** Would this score be among the first `n` of one of these lists (as they stand, whoever makes it)? */
export function wouldEnter(stored, board, score, periods, n = 5, at = Date.now()) {
  const state = boardState(stored, at), asc = BOARDS[board].order === 'asc';
  return periods.some((p) => { const list = p === 'all' ? state.all : state[p].list; return list.filter((e) => (asc ? e.score <= score : e.score >= score)).length < n; });
}

/** Where a score would stand in the lists it is not on: { week, month, all } (1 = first; 0: beyond the ten that are shown). */
export function wouldRank(stored, board, score, at = Date.now()) {
  const state = boardState(stored, at), asc = BOARDS[board].order === 'asc';
  const place = (list) => { const n = list.filter((e) => (asc ? e.score <= score : e.score >= score)).length + 1; return n <= SHOWN ? n : 0; };
  return { week: place(state.week.list), month: place(state.month.list), all: place(state.all) };
}

/** What a board shows to one visitor whose own lines are kept apart (`own`: a state of theirs alone): the lists, with theirs mixed in. */
export function topsWith(stored, own, board, at = Date.now()) {
  const state = boardState(stored, at), mine = boardState(own, at), asc = BOARDS[board].order === 'asc';
  const mix = (a, b) => {
    const by = new Map();
    for (const e of [...a, ...b]) { const was = by.get(key(e.name)); if (!was || (asc ? e.score < was.score : e.score > was.score)) by.set(key(e.name), e); }
    return [...by.values()].sort((x, y) => (asc ? x.score - y.score : y.score - x.score) || x.at - y.at);
  };
  const mixed = { v: 2, all: mix(state.all, mine.all) };
  for (const p of ['day', 'week', 'month']) mixed[p] = { key: state[p].key, list: mix(state[p].list, mine[p].list) };
  return topsOf(mixed, at);
}

/** Takes a name off every list of a board. Returns { state, removed }. */
export function removeScore(stored, name, at = Date.now()) {
  const state = boardState(stored, at);
  let removed = 0;
  const strip = (list) => list.filter((e) => (key(e.name) === key(name) ? (removed++, false) : true));
  state.all = strip(state.all);
  for (const p of ['day', 'week', 'month']) state[p].list = strip(state[p].list);
  return { state, removed };
}

/** What a board shows: { tops: { day, week, month, all }, top } (see the top of this file). */
export function topsOf(stored, at = Date.now()) {
  const state = boardState(stored, at), cut = (list) => list.slice(0, SHOWN).map((e) => ({ name: e.name, score: e.score }));
  const tops = { day: cut(state.day.list), week: cut(state.week.list), month: cut(state.month.list), all: cut(state.all) };
  return { tops, top: tops.all.map((e) => ({ name: e.name, ms: e.score, score: e.score })) };
}

/**
 * Does the note of a run fit the score that claims it? `note` is the payload signed at the start ({ b: board,
 * t: when, n: nonce }), `at` is now. Returns '' when it does, else why not.
 */
export function runFits(note, { board, score }, at = Date.now()) {
  const rule = BOARDS[board];
  if (!note || note.b !== board || !Number.isFinite(note.t) || typeof note.n !== 'string') return 'no run';
  const elapsed = at - note.t;
  if (elapsed < 0 || elapsed > rule.max + 3600_000) return 'expired';
  // (a run may well have lasted longer than its clock says — the game stops while its tab is hidden — never less)
  if (rule.order === 'asc') return elapsed >= Math.max(clockOf(rule, score) - SLACK - (rule.added || 0), (rule.length || 0) - 2000) ? '' : 'the time does not match the run';
  return elapsed >= (rule.length || 0) + (rule.each || 0) * score - 2000 ? '' : 'too soon';
}

/**
 * Is this more than the game's own bots ever made? '' when it is not, else why — in the words the owner reads
 * (GET /api/flagged): better than `fast` on its board; for Still Humming, things found quicker than its bot found
 * them, or more found since the line this name already has (`stored`: the board as it stands; `periods`: the
 * lists the score goes on) than the time since that line lets anybody find. Such a score is not believed until
 * the owner has looked at it (routes.js).
 */
export function beyondBots(stored, board, name, score, periods = PERIODS, at = Date.now()) {
  const rule = BOARDS[board];
  if (Number.isFinite(rule.fast) && (rule.order === 'asc' ? score < rule.fast : score > rule.fast)) return rule.order === 'asc' ? 'faster than any bot' : rule.unit === 'time' ? 'held longer than any bot' : 'better than any bot';
  if (!rule.pace) return '';
  const { found, secs } = foundOf(score);
  if (secs * 1000 + SLACK < found * rule.pace.bot) return 'found faster than any bot';
  const state = boardState(stored, at), list = periods.includes('all') ? state.all : state.day.list, was = list.find((e) => key(e.name) === key(name));
  const more = was ? found - foundOf(was.score).found : 0;
  return more > 0 && more * rule.pace.bot > at - was.at + SLACK ? 'more found than the time since its last score allows' : '';
}
