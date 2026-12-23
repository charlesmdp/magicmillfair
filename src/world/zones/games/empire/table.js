// Robot Empire played by several: one world, the same on every page. Nothing keeps the game but the pages of
// those who play it: each has the whole of it, and plays the same seasons from the same orders — the rules leave
// nothing to chance but the seed (./rules.js). A season is played by all the empires at once: whoever plays an
// empire gives its orders on a view of the game that is theirs alone (what they buy is in it, what they send
// waits), and says them when they are done — all of them, in a few of the relay's small messages
// (Presence.sendThing: eight numbers); the empires nobody plays are given their orders by every page, alike. When
// a page has the orders of everybody at the table, it plays the season. A few times a second each page also says
// how far it has come, what its world adds up to and whose orders it has (`tell`): somebody who lacks some is told
// them again — by whoever has them, if the page that gave them is gone —, and two worlds that have come apart know
// it.
//
// A season has a time when several play: whoever lets it pass has the season played by the game — and, after two
// in a row, the empire with it. So that every page agrees on it, a season is timed from the moment the last of the
// orders of the one before were said (on the clock everybody shares), never from when a page happened to hear of
// them. One's own page says nothing once the time is up; the others wait a while longer before they go on.
//
// Without a renderer and without a network: the game (Empire.js) hands on what `take` gives and brings what it
// hears; the checks (tools/empire-table-test.mjs) make several tables talk through a line that loses and delays.
//
// The table knows no rules of its own: it is given those of the game it keeps (`rules`: EMPIRES, newGame, give,
// refuses, moves, viewOf, resolve, empireOrders, roundOf, landsOf — ./rules.js), a world of 130 lands and seven
// empires at the most. (It was written for World in Pieces, the conquest game on an invented planet that Robot
// Empire replaced: the owner had that one taken out on 2026-12-22. Its orders had the relay's kind 6, which
// nothing uses now. The empires then played one after the other; the owner asked for all at once the same day.)

export const TABLE = {
  limit: 180, // s: what a season may last when several play
  grace: 10, // s after it before the others go on without the orders of who has said none
  late: 2, // s after it: one's own page says nothing any more
  misses: 2, // seasons in a row played for somebody: the empire is the game's from then on
  again: 2.5, // s somebody lacks orders one has before they are told again
  patience: 6, // s one waits for orders that somebody else has, before going on without them
  fresh: 3, // s: what somebody said longer ago than that says nothing of where they are now
  bold: 0.5, // how bold the empires of the game are (see empireOrders)
  wrap: 65536, // a moment of the shared clock is told in seconds, modulo this
  most: 96, // orders an empire may give in a season
  rounds: 512, // (a season is told by its number, under this: a game has 240 at the most)
};

const TYPES = ['fleet', 'raise', 'ship', 'fort', 'spy', 'march', 'sail', 'end', 'bribe']; // (sixteen at the most: only ever add at the end — 'end' ended a turn when the empires played one after the other)
/** An order as two numbers: what it is and where (`code`), and how many. */
export function pack(o) {
  const moves = o.t === 'march' || o.t === 'sail' || o.t === 'fleet', t = TYPES.indexOf(o.t), a = moves ? o.from : o.at, b = moves ? o.to : 0;
  return [t + 16 * (a + 256 * b), o.n || 0];
}
/** …and back: null when the numbers are no order (`N`: how many lands the world has). */
export function unpack(code, n, N = 130) {
  if (!Number.isInteger(code) || code < 0 || !Number.isInteger(n) || n < 0) return null;
  const t = TYPES[code % 16], a = Math.floor(code / 16) % 256, b = Math.floor(code / 4096);
  if (!t || t === 'end' || a >= N || b >= N || (t === 'fleet' && a === b)) return null;
  // (how many: of the robots raised or moved — and, where the game counts them, of the galleons built)
  return t === 'march' || t === 'sail' || t === 'fleet' ? { t, from: a, to: b, n } : t === 'raise' || (t === 'ship' && n > 0) ? { t, at: a, n } : { t, at: a };
}
/** A moment of the shared clock (s), as it is told… */
export const stamp = (now) => Math.floor(now) % TABLE.wrap;
/** …and read again: the moment that was told, the nearest to `near`. */
export const unwrap = (st, near) => { const w = TABLE.wrap, d = (((st - near) % w) + w + w / 2) % w - w / 2; return near + d; };
/** What a world adds up to: a number that two pages have alike only if their worlds are (as good as surely). */
export function sumOf(g) {
  let h = (7 * g.season + 31 * g.year) | 0;
  for (let i = 0; i < g.own.length; i++) h = (Math.imul(h, 31) + (g.own[i] + 2) * 131 + g.arm[i] * 17 + g.fort[i] * 5 + g.ships[i]) | 0;
  for (let e = 0; e < g.gold.length; e++) h = (Math.imul(h, 33) + g.gold[e]) | 0;
  h = (Math.imul(h, 37) + (g.level | 0) * 131 + (g.mask | 0)) | 0; // (how hard the game is, and whose the empires are: two pages that differ in it are not in one world)
  return (h >>> 0) % 9999991;
}

/**
 * A table: the game of seed `seed` (or `game`: one that was kept), in which the empires of `mask` (a bit an empire)
 * are played by somebody — `me` by this page (-1: by nobody here) —, begun at the moment `startAt` (s, the shared
 * clock). `rules`: the rules of the game it keeps.
 *   t.g                 the game (rules.js), as it stands when a season begins: it changes only when one is played
 *   t.v                 what one sees while one gives one's orders: the game with them in it (rules.viewOf)
 *   t.mine              one's orders of the season, as they stand; t.ready: they are said — nothing more is given
 *   t.order(o, now)     an order of one's own: null when it may not be given (t.why says why), else what it does
 *   t.cancel(k)         takes the k-th of one's orders back (not a spy's: it has been read)
 *   t.done(now)         one's orders are said: the season is played when everybody's are
 *   t.step(now)         every frame: plays the season when all its orders are there, or their time is up
 *   t.heard(d, now)     a message of the table has come (the numbers of one `take` gave, on another page)
 *   t.told(e, where, sum, now) the page that plays empire `e` says how far it has come, and whose orders it has
 *   t.take(now)         → the numbers of the next message to hand on, or null
 *   t.tell()            → [where, sum]: what this page says of itself (the season it is at and whose orders of it are here; what its world adds up to)
 *   t.leave()           one leaves the table: the others are told, and the game plays one's empire from then on
 *   t.left(e)           whoever played empire `e` is gone (the relay says so)
 *   t.events            what happened since they were last read: { r (what the rules said of it), by } · { season:
 *                       the number of the one that begins, spring } · { gone: e, why: 'left' | 'away' | 'apart' } ·
 *                       { missed: e } · { out: why } (one's own empire is the game's)
 *   t.seats[e]          { human, gone, missed }; t.humans() how many are still played by somebody
 *   t.waiting()         the empires somebody plays whose orders of the season are not here yet
 *   t.remaining(now)    s left of the season that is on (Infinity when nobody is timed)
 */
export function newTable({ rules, seed, me = -1, mask = 0, startAt = 0, game = null, bold = TABLE.bold } = {}) {
  const { EMPIRES, newGame, give, refuses, moves, viewOf, resolve, empireOrders, roundOf, landsOf } = rules;
  const g = game || newGame(seed), N = g.own.length;
  const t = {
    g, v: g, me, mask, bold, since: startAt, events: [], why: '', out: false, mine: [], ready: false, rev: 0,
    seats: EMPIRES.map((_, e) => ({ human: !!(mask & (1 << e)), gone: false, from: -1, missed: 0 })),
    lists: new Map(), // the season → (empire → { K (how many orders), st (the moment they were said), o: [[code, n]…], got, done })
    sums: new Map(), // the season → what the world added up to as it began (the last few)
    seen: new Map(), // empire → { round, has (a bit an empire: whose orders of that season its page has), at }
    queue: [], // messages to hand on
    retoldAt: -1e9, blockedAt: null, quit: false,
  };
  const round = () => roundOf(g);
  /** How far the game has come: its season — one more once it is won (the last season was played, and no other began). */
  const far = () => roundOf(g) + (g.winner >= 0 ? 1 : 0);
  const humans = () => t.seats.filter((s) => s.human && !s.gone).length;
  t.humans = humans;
  const timed = () => humans() > 1;
  /** Is somebody else still at the table? (Alone, nothing is told.) */
  const shared = () => t.seats.some((s, e) => e !== t.me && s.human && !s.gone);
  const listsOf = (r) => { let L = t.lists.get(r); if (!L) { L = new Map(); t.lists.set(r, L); } return L; };
  const playing = () => t.me >= 0 && !t.out && g.winner < 0 && g.alive[t.me];
  /** What one sees is made again: the game, and one's orders in it — those that no longer hold are dropped. */
  const look = () => {
    if (!playing()) { t.mine = []; t.v = g; } else { const q = viewOf(g, t.me, t.mine); t.mine = q.kept; t.v = q.v; }
    t.v.rev = ++t.rev; // (whoever draws it knows by this that it has changed)
  };
  const note = () => { t.sums.set(far(), sumOf(g)); for (const k of t.sums.keys()) if (k < round() - 8) t.sums.delete(k); for (const k of t.lists.keys()) if (k < round() - 3) t.lists.delete(k); };
  note(); look();
  /** Empire `e` is the game's from the season `from` on (-1: nobody said from which — the relay alone says its player is gone). */
  const gone = (e, why, from = -1) => {
    const s = t.seats[e];
    if (!s.human || s.gone) return;
    s.gone = true; s.from = from;
    if (e === t.me) { t.out = true; t.events.push({ out: why }); look(); } else t.events.push({ gone: e, why });
  };
  /** Does somebody say they have the orders empire `e` gave for this season — or are they past it? (Then, if there are any, they will be told again here.) */
  const someHas = (e, now) => { for (const s of t.seen.values()) if (now - s.at < TABLE.fresh && (s.round > far() || (s.round === round() && (s.has >> e) & 1))) return true; return false; };
  /** Waiting at this season since… (s): a moment is given for what is missing to come before one goes on without it. */
  const blocked = (now) => { if (!t.blockedAt || t.blockedAt.round !== round()) t.blockedAt = { round: round(), at: now }; return now - t.blockedAt.at; };
  /** The messages that say a list of orders: three orders each, with the season, whose they are and how many in all. */
  const chunks = (r, e, rec) => {
    const out = [], head = (k) => e + 8 * (k + 128 * rec.K);
    if (!rec.K) return [[r + TABLE.rounds * rec.st, head(0)]];
    for (let k = 0; k < rec.K; k += 3) { const m = [r + TABLE.rounds * rec.st, head(k)]; for (let q = k; q < Math.min(rec.K, k + 3); q++) m.push(rec.o[q][0], rec.o[q][1]); out.push(m); }
    return out;
  };

  t.remaining = (now) => (g.winner >= 0 || !timed() ? Infinity : t.since + TABLE.limit - now);
  t.waiting = () => { const L = t.lists.get(round()), out = []; t.seats.forEach((s, e) => { if (s.human && !s.gone && g.alive[e] && !L?.get(e)?.done) out.push(e); }); return out; };

  t.order = (o, now) => {
    t.why = '';
    if (g.winner >= 0) { t.why = 'the game is over'; return null; }
    if (!playing()) { t.why = 'your empire is no longer yours to play'; return null; }
    if (t.ready) { t.why = 'your orders are given: the season is played when everybody\'s are'; return null; }
    if (timed() && now >= t.since + TABLE.limit + TABLE.late) { t.why = 'the time of this season is up'; return null; }
    const why = refuses(t.v, o);
    if (why) { t.why = why; return null; }
    if (t.mine.length >= TABLE.most) { t.why = 'that is as many orders as a season takes'; return null; }
    let r;
    if (moves(o)) {
      // (more robots on a way they already go: one order, not two)
      const same = t.mine.find((q) => q.t === o.t && q.from === o.from && q.to === o.to);
      if (same) same.n += o.n; else t.mine.push({ t: o.t, from: o.from, to: o.to, n: o.n });
      r = { t: o.t, planned: true, from: o.from, to: o.to, n: o.n };
    } else { r = give(t.v, o); t.mine.push(o.n ? { t: o.t, at: o.at, n: o.n } : { t: o.t, at: o.at }); }
    look();
    return r;
  };
  t.cancel = (k) => {
    const o = t.mine[k];
    if (!o || t.ready || !playing() || o.t === 'spy') return false;
    t.mine.splice(k, 1);
    look();
    return true;
  };
  t.done = (now) => {
    t.why = '';
    if (g.winner >= 0 || !playing() || t.ready) return false;
    if (timed() && now >= t.since + TABLE.limit + TABLE.late) { t.why = 'the time of this season is up'; return false; }
    const rec = { K: t.mine.length, st: stamp(now), o: t.mine.map(pack), got: t.mine.length, done: true, at: now };
    listsOf(round()).set(t.me, rec);
    t.ready = true;
    if (shared()) t.queue.push(...chunks(round(), t.me, rec));
    return true;
  };

  t.heard = (d, now) => {
    if (!Array.isArray(d) || d.length < 2) return;
    if (d[0] === -1) { const e = d[1]; if (Number.isInteger(e) && e >= 0 && e < EMPIRES.length && e !== t.me) gone(e, 'left', Number.isInteger(d[2]) ? d[2] : -1); return; }
    if (!Number.isInteger(d[0]) || d[0] < 0 || !Number.isInteger(d[1]) || d[1] < 0) return;
    const r = d[0] % TABLE.rounds, st = Math.floor(d[0] / TABLE.rounds), e = d[1] % 8, k = Math.floor(d[1] / 8) % 128, K = Math.floor(d[1] / 1024);
    if (e >= EMPIRES.length || e === t.me || !t.seats[e].human || K > TABLE.most || r < round() || r > round() + 8) return; // (a page that is behind keeps what it hears of the seasons to come)
    const L = listsOf(r);
    let rec = L.get(e);
    if (!rec) { rec = { K, st, o: new Array(K).fill(null), got: 0, done: K === 0, at: now }; L.set(e, rec); }
    if (rec.done || rec.K !== K) return;
    for (let q = 2; q + 1 < d.length; q += 2) { const at = k + (q - 2) / 2; if (at < K && !rec.o[at] && unpack(d[q], d[q + 1], N)) { rec.o[at] = [d[q], d[q + 1]]; rec.got++; } }
    if (rec.got >= K) { rec.done = true; rec.at = now; }
  };

  t.told = (e, where, sum, now) => {
    if (!Number.isInteger(e) || e < 0 || e >= EMPIRES.length || e === t.me || !t.seats[e].human || t.seats[e].gone || !Number.isInteger(where) || where < 0) return;
    const r = Math.floor(where / 128), has = where % 128;
    t.seen.set(e, { round: r, has, at: now });
    // (they are a season further while one has not said one's orders, before the time is up: they have gone on without one)
    if (r > far() && playing() && !t.ready && now < t.since + TABLE.limit + TABLE.grace - 1) { gone(t.me, 'left', round()); return; }
    // (the same season, another world: the two have come apart — each goes on without the other)
    const mine = t.sums.get(r);
    if (mine !== undefined && mine !== sum) gone(e, 'apart', round());
  };

  t.left = (e) => gone(e, 'left');
  t.leave = () => { if (!t.quit && t.me >= 0 && humans() > 1) { t.quit = true; t.queue.unshift([-1, t.me, t.ready ? round() + 1 : round()]); } };

  /** The season is played, if the orders of everybody at the table are here — or their time is up. Says whether it was. */
  const play = (now) => {
    const r = round(), L = listsOf(r), due = t.since + TABLE.limit, lists = {}, robots = [], missed = [];
    let next = -Infinity;
    for (const e of g.playing) {
      if (!g.alive[e]) continue;
      const s = t.seats[e], rec = L.get(e);
      if (!s.human) { robots.push(e); continue; }
      if (rec?.done && !(s.gone && s.from >= 0 && s.from <= r)) { lists[e] = rec.o.map((q) => unpack(q[0], q[1], N)); next = Math.max(next, unwrap(rec.st, t.since + TABLE.limit / 2)); continue; }
      if (s.gone) {
        // (gone — and no orders of this season from them: if they said some before they went, those may still come,
        // from whoever has them; when nobody knows from which season they are gone, a moment is given for the others
        // to say whether they have any)
        if (e !== t.me && s.from > r && blocked(now) < TABLE.patience) return false;
        if (e !== t.me && s.from < 0 && blocked(now) < (someHas(e, now) ? TABLE.patience : 1.2)) return false;
        robots.push(e); continue;
      }
      if (e === t.me) {
        // ---- one's own: said by themselves when the time is up, if one has given any; the game's — as the others
        // will have it — if one gave none, or was away as it ended
        if (!timed() || now < due - 1.5) return false;
        if (now < due + TABLE.late && t.mine.length) { t.done(now); return play(now); }
        if (now < due + TABLE.grace) return false;
      } else {
        // ---- somebody else's: one waits — until the time is up, and a while more
        if (!timed() || now < due + TABLE.grace) return false;
        if (someHas(e, now) && blocked(now) < TABLE.patience) return false;
      }
      missed.push(e); robots.push(e);
    }
    for (const e of robots) lists[e] = empireOrders(g, e, t.bold);
    for (const e of g.playing) if (t.seats[e].human && !t.seats[e].gone && lists[e] && !missed.includes(e)) t.seats[e].missed = 0;
    const out = resolve(g, lists);
    for (const ev of out.events) t.events.push(ev);
    for (const e of missed) { const s = t.seats[e]; s.missed++; t.events.push({ missed: e }); if (s.missed >= TABLE.misses) gone(e, 'away', round()); }
    // (the next season is timed from the moment the last orders of this one were said — never before it began, never
    // after it had to end; and from the moment everybody went on, when somebody's time ran out)
    t.since = missed.length ? due + TABLE.grace : next === -Infinity ? (timed() ? due : now) : Math.min(Math.max(next, t.since), due + TABLE.late);
    t.mine = []; t.ready = false; t.blockedAt = null;
    note(); look();
    t.events.push({ season: round(), spring: out.spring });
    return true;
  };

  t.step = (now) => {
    for (let guard = 0; guard < 8 && g.winner < 0; guard++) if (!play(now)) break;
    // ---- somebody says they lack orders this page has: they are told again — one's own first; another's when its page is gone or silent
    if (now - t.retoldAt > TABLE.again && t.queue.length < 12) {
      for (const [e, s] of t.seen) {
        if (now - s.at > TABLE.fresh || t.seats[e].gone || s.round > round()) continue;
        const L = t.lists.get(s.round);
        if (!L) continue;
        for (const [who, rec] of L) {
          // (a moment for them to come first: the longer the list, the longer the moment)
          if (!rec.done || who === e || (s.has >> who) & 1 || s.at < rec.at + TABLE.again + rec.K * 0.1) continue;
          const theirs = t.seen.get(who);
          if (who !== t.me && !t.seats[who].gone && theirs && now - theirs.at < TABLE.fresh) continue; // (its own page is there to say them)
          t.queue.push(...chunks(s.round, who, rec));
          rec.at = now; // (…and again only if that does not help)
          t.retoldAt = now + (t.me >= 0 ? t.me * 0.13 : 0); // (not all at the same moment)
          return;
        }
      }
    }
  };

  t.take = () => t.queue.shift() || null;
  t.tell = () => { const L = g.winner >= 0 ? null : t.lists.get(round()); let has = 0; if (L) for (const [e, rec] of L) if (rec.done) has |= 1 << e; return [far() * 128 + has, t.sums.get(far()) ?? sumOf(g)]; };
  t.landsOf = (e) => landsOf(g, e);
  return t;
}
