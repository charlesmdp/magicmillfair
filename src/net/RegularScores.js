// What the regulars score at the games: lines for the boards, worked out by each page from the same numbers as the
// regulars themselves (net/RegularCast.js) — so every page shows the same ones. Nothing of it is the server's: its
// lists hold the visitors' scores alone, and so does the page /admin. A few a day on each board, each under the name
// of somebody who was in the valley at that moment; none anybody would envy — between a poor score and a fair one,
// most of them poor: whoever plays a game a few times is above them. One who bears the name the game gives
// ("Visitor 47") is on the list of the day only, as a visitor without an account is. A list never shows more than
// MOST_LINES of them, and a name a visitor has on it is the visitor's. The owner's switch `regularScores`.
import { BOARDS, PERIODS, SHOWN } from '../../server/scores.js';
import { SLOTS, LEAST, MOST, makeSlots, crowdOf, visitOf, isThere, personOf, tide, hash, rng } from './RegularCast.js';

export const MOST_LINES = 6; // of the ten lines of a list, at the most
/** The day their scores begin (days since 1970, UTC): nothing of theirs is older on the lists of all time. */
export const FIRST_DAY = Math.floor(Date.UTC(2026, 11, 1) / 86400_000);
// What a score of theirs may be on each board — [a poor one, a fair one], as the board counts (ms, points) — and how
// often the board is played (1: a few times a day). Fair is what somebody who has played the game a few times does:
// a third slower than its bot where the game is a time, well under what the game's best players reach elsewhere.
const PLAY = {
  sky: [620_000, 215_000, 0.2], race: [112_000, 63_000, 1], shoot: [280, 1150, 1], mole: [200, 600, 1], milk: [750, 1700, 1], bell: [1100, 6600, 1],
  wing: [3, 32, 0.8], hoop: [50, 320, 0.8], stack: [80, 370, 0.8], geiger: [60, 320, 0.7], fish: [80, 370, 0.8], scram: [430, 258, 0.8], cups: [40, 320, 0.7], run: [320, 2500, 0.8],
  slide: [152_000, 87_000, 0.6], pond: [26_000, 105_000, 0.5], boats: [96_000, 53_000, 0.5], hill: [70_000, 26_000, 0.5], crack: [75_000, 21_000, 0.5], hollow: [60_000, 26_500, 0.5],
  waves: [11_000, 78_000, 0.5], lava: [20_000, 70_000, 0.5], hive: [15_000, 55_000, 0.5], flip: [118_000, 78_000, 0.5], spiral: [480_000, 198_000, 0.3], cars: [78_000, 40_500, 0.5],
  golf: [46, 27, 0.5], // (strokes: the seconds of the round are drawn with them)
  ages: [520_000, 165_000, 0.3], raft: [172_000, 99_000, 0.5], walls: [150_000, 59_000, 0.4], sneak: [420_000, 152_000, 0.3], mine: [120_000, 67_000, 0.5], coaster: [232_000, 139_000, 0.4],
  dash: [62_000, 38_500, 0.6],
  cross: [9, 64, 0.6], // (lanes crossed)
  herd: [90, 620, 0.6], // (metres ridden)
  tree: [310_000, 104_000, 0.5],
  high: [24, 11, 0.4], // (turns to win)
  lands: [150, 92, 0.15], // (seasons a conquest took)
  paint: [3, 22, 0.5], // (those painted in a match)
  empire: [190, 120, 0.15], // (seasons a conquest took)
};
const IDS = Object.keys(BOARDS);

/** The boards they are on (for who checks them). */
export const playedBoards = () => Object.keys(PLAY);

export class RegularScores {
  /** `clock`: the time everybody shares (ms). */
  constructor(clock = () => Date.now()) {
    this.clock = clock;
    this.slots = makeSlots();
    this.crowd = crowdOf(this.slots);
    this.days = new Map(); // `${board}:${day}` → the lines of that day: [{ name, score, at (s), guest }]
  }

  /** What they scored on `board` on the day `day` (days since 1970, UTC): [{ name, score, at, guest }], in the order they played. */
  day(board, day) {
    const key = `${board}:${day}`;
    let lines = this.days.get(key);
    if (lines) return lines;
    lines = [];
    const play = PLAY[board], rule = BOARDS[board];
    if (play && rule && day >= FIRST_DAY) {
      const [poor, fair, often] = play, r = rng(hash(0x5c0, day, IDS.indexOf(board))), t0 = day * 86400;
      // (a busy day brings more of them to the games — and each board has its days)
      const n = Math.round(often * (0.6 + 0.8 * r()) * (1.2 + 4 * tide(t0 + 19.5 * 3600)));
      for (let k = 0; k < n; k++) {
        // when: at an hour the valley is full rather than at one it is empty
        let at = t0 + r() * 86400;
        for (let tries = 0; tries < 5 && r() > tide(at) + 0.1; tries++) at = t0 + r() * 86400;
        // who: somebody who was in the valley then (as it is delivered: the owner's numbers change nobody's past)
        let who = null;
        for (let j = 0, from = Math.floor(r() * SLOTS); j < SLOTS && !who; j++) {
          const slot = this.slots[(from + j) % SLOTS], v = visitOf(slot, at);
          if (v && isThere(slot, v, at, { least: LEAST, most: MOST, crowd: this.crowd, humans: 0 })) who = personOf(slot, v.visit);
        }
        if (!who) continue;
        // what: most of them poor, a few fair
        const q = r() ** 1.7;
        let score = Math.round(poor + (fair - poor) * q);
        if (board === 'golf') score = score * 1000 + Math.round(250 - 150 * q + (r() - 0.5) * 30); // (…and the seconds of the round)
        score = Math.min(rule.max, Math.max(rule.min, score));
        lines.push({ name: who.name, score, at, guest: who.guest });
      }
      lines.sort((a, b) => a.at - b.at);
    }
    if (this.days.size > 6000) this.days.clear();
    this.days.set(key, lines);
    return lines;
  }

  /** Their lines for a list of `board` — `period`: 'day', 'week', 'month', 'all' — at the time `now` (ms): one a name, the best first. */
  lines(board, period, now = this.clock()) {
    const rule = BOARDS[board];
    if (!rule || !PLAY[board]) return [];
    const asc = rule.order === 'asc', t = now / 1000, today = Math.floor(t / 86400), d = new Date(now);
    // (the day, the week from Monday, the month — by the UTC calendar, as the server counts them)
    const first = period === 'day' ? today : period === 'week' ? today - ((d.getUTCDay() + 6) % 7) : period === 'month' ? today - d.getUTCDate() + 1 : FIRST_DAY;
    const best = new Map();
    for (let day = Math.max(first, FIRST_DAY); day <= today; day++) {
      for (const e of this.day(board, day)) {
        if (e.at > t || (e.guest && period !== 'day')) continue;
        const k = e.name.toLowerCase(), was = best.get(k);
        if (!was || (asc ? e.score < was.score : e.score > was.score)) best.set(k, e);
      }
    }
    return [...best.values()].sort((a, b) => (asc ? a.score - b.score : b.score - a.score)).map((e) => ({ name: e.name, score: e.score, regular: true }));
  }

  /**
   * The lists of a board as the server gave them ({ day, week, month, all }: the visitors' scores), with theirs among
   * them: MOST_LINES of them a list at the most, never under a name a visitor has there. → the four lists, ten lines each.
   */
  blend(board, tops, now = this.clock()) {
    if (!tops || !PLAY[board] || !BOARDS[board]) return tops;
    const asc = BOARDS[board].order === 'asc', out = {};
    for (const p of PERIODS) {
      const real = Array.isArray(tops[p]) ? tops[p] : [], taken = new Set(real.map((e) => String(e.name).toLowerCase()));
      const theirs = this.lines(board, p, now).filter((e) => !taken.has(e.name.toLowerCase())).slice(0, MOST_LINES);
      // (a visitor's line stands before one of theirs with the same score)
      out[p] = [...real, ...theirs].map((e, i) => [e, i]).sort(([a, i], [b, j]) => (asc ? a.score - b.score : b.score - a.score) || i - j).slice(0, SHOWN).map(([e]) => e);
    }
    return out;
  }

  /** How many of their lines a list of ten shows above a score of `score` (lists: what blend() gave). */
  static above(board, list, score) {
    const asc = BOARDS[board]?.order === 'asc';
    return (list || []).filter((e) => e.regular && (asc ? e.score < score : e.score > score)).length;
  }
}
