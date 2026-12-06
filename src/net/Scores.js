// The leaderboards of the fair's games: kept by the server when there is one (/api/scores, see
// server/scores.js), in this browser otherwise (a site served as plain files has nowhere to write).
// Four lists per board — today, this week, this month, all time — each [{ name, score }], best first.
//
// Where the owner wants it (the switch `regularScores`), the lists of the common boards also show what the fair's
// own robots scored (net/RegularScores.js: lines marked `regular`, worked out by the page — the server knows
// nothing of them): the page hands this file a mixer, and every list the server gives goes through it. Where a
// player stands is then counted with them. The lists of a room a player made are never mixed.
import { BOARDS, periodKeys, SHOWN } from '../../server/scores.js';
import { callApi, hasApi } from './api.js';
import { deviceId } from './device.js';

// A score made without an account is on the list of the day only: the server gives a note with it, good for
// half an hour — handed back once an account has been made, the score counts for the other lists after all.
const CLAIMS = 'mmf.claims';
const claims = {
  get() { try { return (JSON.parse(sessionStorage.getItem(CLAIMS)) || []).filter((c) => c && typeof c.note === 'string' && c.until > Date.now()); } catch { return []; } },
  set(list) { try { sessionStorage.setItem(CLAIMS, JSON.stringify(list.slice(-20))); } catch { /* private mode */ } },
};

// A score the server could not take for the moment — it was busy (many players on one network: 429), or out of
// reach — is sent again when it says, until the note of its run would have expired; kept for the session
// meanwhile, so that a page that loads itself again (a new version online) still sends it (Scores.resume()).
const UNSENT = 'mmf.unsent';
const unsent = {
  get() { try { return (JSON.parse(sessionStorage.getItem(UNSENT)) || []).filter((u) => u && typeof u.body?.run === 'string' && u.until > Date.now()); } catch { return []; } },
  set(list) { try { sessionStorage.setItem(UNSENT, JSON.stringify(list.map(({ id, body, until, next, tries }) => ({ id, body, until, next, tries })))); } catch { /* private mode, or full */ } },
};
// (`later`: what the page that made the score wants told of it — gone with that page; `heard`: what a page loaded
// again wants told of those it found waiting)
const queue = [];
let heard = null, timer = 0, draining = false;

// The mixer (see above), and the lists as the server last gave them — so that the boards can be told again, as
// the hours go, without asking the server.
let mixer = null;
const raw = new Map(); // board → { day, week, month, all }, the visitors' alone
const mixed = (board, tops) => { if (!tops) return tops; raw.set(board, tops); return mixer ? mixer.blend(board, tops) : tops; };
/** The page says who mixes the regulars' scores into the lists ({ blend(board, tops) }), or nobody (null). */
export const setMixer = (m) => { mixer = m && typeof m.blend === 'function' ? m : null; };
/** The lists of every board this page has been given, as they stand now: { board: { day, week, month, all } } — the server is not asked. */
export const boardsAgain = () => Object.fromEntries([...raw].map(([board, tops]) => [board, mixer ? mixer.blend(board, tops) : tops]));
// (where a score stands once theirs are counted: so many of their lines above it in the list of ten)
const above = (board, list, score) => { const asc = BOARDS[board].order === 'asc'; return (list || []).filter((e) => e.regular && (asc ? e.score < score : e.score > score)).length; };

/** Sends a score: { status, said, wait } — `wait`: the server is busy or out of reach, ask again in so many seconds (0: it answered). */
async function send(body) {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}api/scores`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const said = /json/.test(res.headers.get('content-type') || '') ? await res.json().catch(() => null) : null;
    return { status: res.status, said, wait: res.status === 429 || res.status >= 500 ? retryAfter(res) : 0 };
  } catch { return { status: 0, said: null, wait: 30 }; }
}
// (what the server asks — a minute, as a rule —, between five seconds and ten minutes)
const retryAfter = (res) => { const s = Number(res.headers.get('retry-after')); return Number.isFinite(s) && s > 0 ? Math.min(600, Math.max(5, s)) : 30; };
// (the server's reason, as a player reads it: "Not a score: the time does not match the run." → "the time does not match the run")
const reasonOf = (error) => (typeof error === 'string' && error.replace(/^Not a score:?\s*/i, '').replace(/\.$/, '').trim()) || 'the fair did not take it';

/** What became of a score the server answered (see Scores.submit()); `again`: it was sent before, and no answer came back. */
async function outcome(sent, { status, said }, again = false) {
  const board = sent.board, score = sent.score;
  // (…and the first time it did arrive, only the answer was lost on the way: it is there)
  if (again && status === 400 && /already counted/.test(said?.error || '')) return { board, score, tops: await new Scores(board).tops(), shared: true, counted: true };
  if (status >= 200 && status < 300 && said && (said.tops || said.top)) {
    if (said.guest && typeof said.claim === 'string') claims.set([...claims.get().filter((c) => c.board !== board), { board, note: said.claim, until: Date.now() + 29 * 60_000 }]);
    const tops = mixed(board, Scores._tops(said));
    // (where it stands, the regulars' lines counted: as many places further down as there are of theirs above it)
    const down = (p, n) => (n ? n + above(board, tops[p], score) : 0), ten = (n) => (n && n <= SHOWN ? n : 0), w = said.would || {};
    return { board, score, tops, rank: down('all', said.rank), best: said.best, shared: true,
      ...(said.guest && { guest: true, day: down('day', said.day || 0), would: { week: ten(down('week', w.week)), month: ten(down('month', w.month)), all: ten(down('all', w.all)) } }), ...(said.room?.tops && { room: Scores._tops(said.room) }) };
  }
  if (status === 409 && said?.taken === true) return { board, score, tops: await new Scores(board).tops(), rank: 0, best: false, shared: true, taken: true };
  return { board, score, tops: null, refused: reasonOf(said?.error) };
}

/** The scores that wait are sent again as each falls due; told once the server has answered, or once too late. */
function wake() {
  clearTimeout(timer);
  timer = queue.length ? setTimeout(drain, Math.max(1000, Math.min(...queue.map((u) => u.next)) - Date.now())) : 0;
}
async function drain() {
  if (draining) return; // (one at a time: wake() comes again once it is over)
  draining = true;
  try {
    for (const u of [...queue]) {
      if (u.next > Date.now()) continue;
      const r = u.until > Date.now() ? await send(u.body) : null;
      // (…and each time a little later than the server says, up to ten minutes: a fair that stays busy is asked less)
      if (r?.wait) { u.tries = (u.tries || 0) + 1; u.next = Date.now() + Math.min(600, r.wait * 2 ** Math.min(4, u.tries)) * 1000; continue; }
      queue.splice(queue.indexOf(u), 1);
      const told = r ? { ...(await outcome(u.body, r, true)), late: true } : { board: u.body.board, score: u.body.score, tops: null, lost: true };
      try { (u.later || heard)?.(told); } catch { /* the page's own trouble */ }
    }
  } finally {
    draining = false;
    unsent.set(queue);
    wake();
  }
}

const PERIODS = ['day', 'week', 'month', 'all'];
// The room one is in, when it is a room a player made (server/urooms.js): its boards are asked for, and written
// to, with the note of a member that came with the ticket for it. Null in the common rooms.
let where = null;
/** Says which room of that kind one is in ({ id, member }), or that one is in none (null). */
export const scoreRoom = (room) => { where = room && typeof room.id === 'string' && typeof room.member === 'string' && room.member ? { id: room.id, member: room.member } : null; };
const roomQuery = () => (where ? `&room=${encodeURIComponent(where.id)}&member=${encodeURIComponent(where.member)}` : '');
const local = {
  // [{ name, score, at }] (the first version kept { name, ms })
  get(board) {
    try { return (JSON.parse(localStorage.getItem(`mmf.scores.${board}`)) || []).map((e) => ({ name: String(e.name), score: e.score ?? e.ms, at: e.at || 0 })).filter((e) => Number.isFinite(e.score)); } catch { return []; }
  },
  set(board, list) { try { localStorage.setItem(`mmf.scores.${board}`, JSON.stringify(list.slice(-300))); } catch { /* private mode */ } },
};

export class Scores {
  constructor(board) {
    this.board = board;
    this.asc = BOARDS[board].order === 'asc';
    this.run = null; // the note of the run in progress (see start())
  }

  // the lists as this browser alone knows them
  _local(now = Date.now()) {
    const keys = periodKeys(now), all = local.get(this.board), tops = {};
    for (const p of PERIODS) {
      const best = new Map();
      for (const e of all) {
        if (p !== 'all' && periodKeys(e.at)[p] !== keys[p]) continue;
        const k = e.name.toLowerCase(), was = best.get(k);
        if (!was || (this.asc ? e.score < was.score : e.score > was.score)) best.set(k, e);
      }
      tops[p] = [...best.values()].sort((a, b) => (this.asc ? a.score - b.score : b.score - a.score)).slice(0, 10).map((e) => ({ name: e.name, score: e.score }));
    }
    return tops;
  }

  static _tops(body) {
    if (body.tops) return body.tops;
    return { day: [], week: [], month: [], all: (body.top || []).map((e) => ({ name: e.name, score: e.score ?? e.ms })) }; // (an older server)
  }

  /** The lists of every board, asked for in one go: { sky: { day, week, month, all }, race: … }. */
  static async every() { return (await Scores.everywhere()).world; }
  /** …with those of the room one is in, when it is a room a player made: { world: { sky: …, … }, room: null | { sky: …, … } }. */
  static async everywhere() {
    const asked = where, body = await callApi(`api/scores?board=all&device=${deviceId()}${roomQuery()}`), world = {};
    // (a server that did not answer this time: world null — what the boards show stays, never this browser's own lists in its place)
    if (!body && (await hasApi())) return { world: null, room: null };
    for (const id of Object.keys(BOARDS)) world[id] = body && body.boards && body.boards[id] ? mixed(id, Scores._tops(body.boards[id])) : new Scores(id)._local();
    const theirs = asked && body?.room?.id === asked.id && body.room.boards ? Object.fromEntries(Object.entries(body.room.boards).map(([id, b]) => [id, Scores._tops(b)])) : null;
    return { world, room: theirs };
  }

  /** The four lists: { day, week, month, all }. */
  async tops() { return (await this.both()).tops; }
  /** …and those of the room one is in, when it is a room a player made: { tops, room: null | { day, week, month, all } }. */
  async both() {
    const asked = where, body = await callApi(`api/scores?board=${this.board}&device=${deviceId()}${roomQuery()}`);
    if (!body && (await hasApi())) return { tops: null, room: null }; // (see everywhere())
    return { tops: body ? mixed(this.board, Scores._tops(body)) : this._local(), room: asked && body?.room?.id === asked.id ? Scores._tops(body.room) : null };
  }

  /**
   * A run begins: the server notes when (a score only counts with that note) and draws the seed of the game —
   * what is left to chance in a game of the booths comes from it, so that the server can play the game again.
   * Resolves to { seed } (null: no server, or none given). Never throws, need not be awaited. The note is this
   * browser's: the score must come from it.
   */
  async start() {
    this.run = null;
    if (!(await hasApi())) return null;
    const ask = async () => {
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}api/run`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ board: this.board, device: deviceId() }) });
        return { body: res.ok && /json/.test(res.headers.get('content-type') || '') ? await res.json() : null, again: res.status === 429 || res.status >= 500 };
      } catch { return { body: null, again: true }; }
    };
    let { body, again } = await ask();
    // (refused — busy — or out of reach: asked once more, three seconds later; a note that came later than that
    // would no longer fit the game it is for)
    if (!body && again) { await new Promise((ok) => setTimeout(ok, 3000)); ({ body } = await ask()); }
    this.run = body && typeof body.run === 'string' ? body.run : null;
    // (the server forgets a note an hour after the longest run its board believes: a score is sent again until a minute before)
    this.until = Date.now() + BOARDS[this.board].max + 3600_000 - 60_000;
    return this.run && Number.isInteger(body.seed) ? { seed: body.seed } : null;
  }

  /**
   * A page loaded again (a new version online) sends the scores the one before could not send yet; `told(result)`
   * hears what became of each — what submit() resolves to, with `late`, its `board` and its `score`. Called once.
   */
  static resume(told) {
    heard = told;
    for (const u of unsent.get()) if (!queue.some((q) => q.id === u.id)) queue.push({ ...u, next: u.next || Date.now() });
    wake();
  }

  /**
   * The scores made as a guest in the last half hour are claimed for the account this browser has just signed
   * in to. Resolves to { claimed: [board…], boards: { id: tops } } (nothing claimed: both empty). Never throws.
   */
  static async claim() {
    const kept = claims.get();
    if (!kept.length) return { claimed: [], boards: {} };
    const body = await callApi('api/scores/claim', { method: 'POST', body: { device: deviceId(), claims: kept.map((c) => c.note) } });
    if (!body || !Array.isArray(body.claimed)) return { claimed: [], boards: {} };
    claims.set([]);
    return { claimed: body.claimed, boards: Object.fromEntries(Object.entries(body.boards || {}).map(([id, b]) => [id, mixed(id, Scores._tops(b))])) };
  }

  /**
   * Record a score. Resolves to { tops, rank (1 = first, 0 = not listed), best (a personal best), shared (kept
   * by the server) } — and, for a visitor without an account: guest: true, day (their rank today), would
   * ({ week, month, all }: where the score would stand with an account; 0: not among the ten shown). `taken`:
   * the server would not take it — that name is the name of somebody's account. `log`: the game as it was
   * played (a game of the booths: see Booths.js), which the server plays again before it believes a great score.
   * `room`: the lists of the room it was made in, when that is a room a player made.
   * Where there is a server, the lists are never this browser's own (`tops` is null when the server did not
   * give them) — and: `waiting`, the server was busy or out of reach: the score is sent again when it says, and
   * `later(result)` hears what became of it (`late`; `counted`: it had arrived the first time, only the answer was
   * lost; `lost`: too late, the note of its run has expired);
   * `refused`: not counted, and why (the server's reason).
   */
  async submit(name, score, log = null, later = null) {
    const run = this.run, until = this.until || 0;
    this.run = null;
    if (await hasApi()) {
      // (no note: the start of this game could not be noted, and nothing can count it)
      if (!run) return { board: this.board, score, tops: null, refused: 'the fair was too busy to note when this game began' };
      const body = { board: this.board, name, score, run, device: deviceId(), ...(typeof log === 'string' && { log }), ...(where && { room: where.id, member: where.member }) };
      const r = await send(body);
      if (!r.wait) return outcome(body, r);
      queue.push({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, body, until, next: Date.now() + r.wait * 1000, tries: 0, later });
      unsent.set(queue);
      wake();
      return { board: this.board, score, tops: null, waiting: true };
    }
    // (no server: the score is this browser's to keep)
    const all = local.get(this.board);
    const mine = all.filter((e) => e.name.toLowerCase() === name.toLowerCase());
    const best = !mine.some((e) => (this.asc ? e.score <= score : e.score >= score));
    all.push({ name, score, at: Date.now() });
    local.set(this.board, all);
    const tops = this._local();
    return { tops, rank: tops.all.findIndex((e) => e.name.toLowerCase() === name.toLowerCase()) + 1, best, shared: false };
  }
}
