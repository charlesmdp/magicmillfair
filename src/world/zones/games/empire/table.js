// Robot Empire played by several: one world, the same on every page. Nothing keeps the game but the pages of
// those who play it: each has the whole of it, and plays the same orders in the same order — the rules leave
// nothing to chance but the seed (./rules.js). What travels is small: the orders of whoever plays an empire, each
// with its place in the game (the count of orders played before it), told to the others through the relay's small
// message (Presence.sendThing: eight numbers); the empires nobody plays are played by every page, alike. A few
// times a second each page also says how far it has come and what its world adds up to (`tell`): somebody who
// stays behind is told again what is missing, and two worlds that have come apart know it.
//
// A turn has a time when several play: whoever lets it pass has the turn played by the game — and, after two in a
// row, the empire with it. So that every page agrees on it, a turn is timed from what the last one said (the
// moment it ended, on the clock everybody shares), never from when a page happened to hear of it. One's own page
// gives no order once the time is up; the others wait a while longer before they go on.
//
// Without a renderer and without a network: the game (Empire.js) hands on what `take` gives and brings what it
// hears; the checks (tools/empire-table-test.mjs) make several tables talk through a line that loses and delays.
//
// The table knows no rules of its own: it is given those of the game it keeps (`rules`: EMPIRES, newGame, give,
// refuses, empireTurn, landsOf — ./rules.js), a world of 130 lands and seven empires at the most. (It was written
// for World in Pieces, the conquest game on an invented planet that Robot Empire replaced: the owner had that one
// taken out on 2026-12-22. Its orders had the relay's kind 6, which nothing uses now.)

export const TABLE = {
  limit: 180, // s: what a turn may last when several play
  grace: 10, // s after it before the others play the turn of who is not there
  late: 2, // s after it: one's own page gives no order any more
  misses: 2, // turns in a row played for somebody: the empire is the game's from then on
  again: 2.5, // s somebody stays behind before an order is told again
  patience: 6, // s one waits for an order told again before going on without it
  fresh: 3, // s: what somebody said longer ago than that says nothing of where they are now
  pace: 0.35, // s between two turns of the empires the game plays
  bold: 0.5, // how bold those empires are (see empireTurn)
  wrap: 65536, // a moment of the shared clock is told in seconds, modulo this
};

const TYPES = ['fleet', 'raise', 'ship', 'fort', 'spy', 'march', 'sail', 'end', 'bribe']; // (sixteen at the most: only ever add at the end)
/** An order as two numbers: what it is and where (`code`), and how many — for the end of a turn, the moment it ended. */
export function pack(o) {
  const moves = o.t === 'march' || o.t === 'sail' || o.t === 'fleet', t = TYPES.indexOf(o.t), a = moves ? o.from : o.t === 'end' ? 0 : o.at, b = moves ? o.to : 0;
  return [t + 16 * (a + 256 * b), o.t === 'end' ? o.at || 0 : o.n || 0];
}
/** …and back: null when the numbers are no order (`N`: how many lands the world has). */
export function unpack(code, n, N = 130) {
  if (!Number.isInteger(code) || code < 0 || !Number.isInteger(n) || n < 0) return null;
  const t = TYPES[code % 16], a = Math.floor(code / 16) % 256, b = Math.floor(code / 4096);
  if (!t || a >= N || b >= N || (t === 'fleet' && a === b)) return null;
  // (how many: of the robots raised or moved — and, where the game counts them, of the galleons built)
  return t === 'end' ? { t, at: n } : t === 'march' || t === 'sail' || t === 'fleet' ? { t, from: a, to: b, n } : t === 'raise' || (t === 'ship' && n > 0) ? { t, at: a, n } : { t, at: a };
}
/** A moment of the shared clock (s), as it is told… */
export const stamp = (now) => Math.floor(now) % TABLE.wrap;
/** …and read again: the moment that was told, the nearest to `near`. */
export const unwrap = (st, near) => { const w = TABLE.wrap, d = (((st - near) % w) + w + w / 2) % w - w / 2; return near + d; };
/** What a world adds up to: a number that two pages have alike only if their worlds are (as good as surely). */
export function sumOf(g) {
  let h = (g.turn + 7 * g.season + 31 * g.year) | 0;
  for (let i = 0; i < g.own.length; i++) h = (Math.imul(h, 31) + (g.own[i] + 2) * 131 + g.arm[i] * 17 + g.fort[i] * 5 + g.ships[i]) | 0;
  for (let e = 0; e < g.gold.length; e++) h = (Math.imul(h, 33) + g.gold[e]) | 0;
  h = (Math.imul(h, 37) + (g.level | 0) * 131 + (g.mask | 0)) | 0; // (how hard the game is, and whose the empires are: two pages that differ in it are not in one world)
  return (h >>> 0) % 9999991;
}

/**
 * A table: the game of seed `seed` (or `game`: one that was kept), in which the empires of `mask` (a bit an empire)
 * are played by somebody — `me` by this page (-1: by nobody here) —, begun at the moment `startAt` (s, the shared
 * clock). `rules`: the rules of the game it keeps.
 *   t.g                 the game (rules.js)
 *   t.order(o, now)     an order of one's own: null when it may not be given now (t.why says why), else what happened
 *   t.step(now)         every frame: plays what has been heard, the empires of the game, the turns nobody came for
 *   t.heard(d, now)     a message of the table has come (the numbers of one `take` gave, on another page)
 *   t.told(e, count, sum, now)   the page that plays empire `e` says how far it has come
 *   t.take(now)         → the numbers of the next message to hand on, or null
 *   t.tell()            → [count, sum]: what this page says of itself
 *   t.leave()           one leaves the table: the others are told, and the game plays one's empire from then on
 *   t.left(e)           whoever played empire `e` is gone (the relay says so)
 *   t.events            what happened since they were last read: { r (what `give` said), by } · { gone: e, why:
 *                       'left' | 'away' | 'apart' } · { missed: e } · { out: why } (one's own empire is the game's)
 *   t.seats[e]          { human, gone, missed }; t.humans() how many are still played by somebody
 *   t.remaining(now)        s left of the turn that is on (Infinity when nobody is timed)
 */
export function newTable({ rules, seed, me = -1, mask = 0, startAt = 0, game = null, bold = TABLE.bold, pace = TABLE.pace } = {}) {
  const { EMPIRES, newGame, give, refuses, empireTurn, landsOf } = rules;
  const g = game || newGame(seed), N = g.own.length;
  const t = {
    g, me, mask, bold, pace, since: startAt, events: [], why: '', out: false,
    seats: EMPIRES.map((_, e) => ({ human: !!(mask & (1 << e)), gone: false, missed: 0 })),
    log: new Map(), // the place of an order somebody gave → [empire, code, n, when this page played it]
    inbox: new Map(), // …of one that has been heard and not played yet
    sums: new Map(), // how far → what the world added up to then (the last few hundred)
    seen: new Map(), // empire → { count, sum, at }: how far its page says it is, and when it was heard
    queue: [], // one's own orders, not told yet: [place, code, n]
    retell: [], // messages to tell again
    robotAt: -1e9, retoldAt: -1e9, blockedAt: null, quit: false, handed: 0,
  };
  const humans = () => t.seats.filter((s) => s.human && !s.gone).length;
  t.humans = humans;
  const timed = () => humans() > 1;
  /** Is somebody else still at the table? (Alone, nothing is told and nothing kept to tell again.) */
  const shared = () => t.seats.some((s, e) => e !== t.me && s.human && !s.gone);
  const note = () => { t.sums.set(g.count, sumOf(g)); if (t.sums.size > 600) for (const k of t.sums.keys()) { if (t.sums.size <= 400) break; t.sums.delete(k); } };
  note();
  /** Plays an order that is in its place; says what happened. */
  const play = (o, by) => {
    const e = g.turn, r = give(g, o);
    if (o.t === 'end' && t.seats[e].human && !t.seats[e].gone && by === 'hand') {
      // (a turn somebody ended: the next is timed from the moment they say — never before the last began, never after it had to end)
      t.seats[e].missed = 0;
      t.since = Math.min(Math.max(unwrap(o.at || 0, t.since + TABLE.limit / 2), t.since), t.since + TABLE.limit + TABLE.late);
    }
    if (o.t === 'end') t.handed = 0;
    note();
    t.events.push({ r, by: e });
    t.blockedAt = null;
    return r;
  };
  /** The game plays the whole turn of the empire whose turn it is. */
  const robot = () => { for (const o of empireTurn(g, t.bold)) { if (refuses(g, o)) continue; play(o, 'game'); if (g.winner >= 0) break; } };
  const gone = (e, why) => {
    const s = t.seats[e];
    if (!s.human || s.gone) return;
    s.gone = true;
    if (e === t.me) { t.out = true; t.events.push({ out: why }); } else t.events.push({ gone: e, why });
  };
  /** Does somebody say they are further than this page? (Then something is missing here: it will be told again.) */
  const ahead = (now) => { for (const s of t.seen.values()) if (now - s.at < TABLE.fresh && s.count > g.count) return true; return false; };
  /** Blocked at this place since… (s): a moment is given for what is missing to come before one goes on without it. */
  const blocked = (now) => { if (!t.blockedAt || t.blockedAt.count !== g.count) t.blockedAt = { count: g.count, at: now }; return now - t.blockedAt.at; };

  t.remaining = (now) => (g.winner >= 0 || !timed() || !t.seats[g.turn].human || t.seats[g.turn].gone ? Infinity : t.since + TABLE.limit - now);

  t.order = (o, now) => {
    t.why = '';
    if (g.winner >= 0) { t.why = 'the game is over'; return null; }
    if (g.turn !== t.me || t.out) { t.why = 'it is not your turn'; return null; }
    if (timed() && now >= t.since + TABLE.limit + TABLE.late) { t.why = 'the time of your turn is up'; return null; }
    const mine = o.t === 'end' ? { t: 'end', at: stamp(now) } : o, why = refuses(g, mine);
    if (why) { t.why = why; return null; }
    const place = g.count, [code, n] = pack(mine);
    if (shared()) { t.log.set(place, [t.me, code, n, now]); t.queue.push([place, code, n]); }
    t.handed++;
    return play(mine, 'hand');
  };

  t.heard = (d, now) => {
    if (!Array.isArray(d) || d.length < 2) return;
    const place = d[0], e = d[1];
    if (!Number.isInteger(e) || e < 0 || e >= EMPIRES.length || e === t.me) return;
    if (place === -1) { gone(e, 'left'); return; }
    if (!Number.isInteger(place) || place < 0) return;
    for (let k = 2; k + 1 < d.length; k += 2) { const at = place + (k - 2) / 2; if (at >= g.count && !t.inbox.has(at) && unpack(d[k], d[k + 1], N)) t.inbox.set(at, [e, d[k], d[k + 1]]); }
  };

  t.told = (e, count, sum, now) => {
    if (!Number.isInteger(e) || e < 0 || e >= EMPIRES.length || e === t.me || !t.seats[e].human || t.seats[e].gone) return;
    t.seen.set(e, { count, sum, at: now });
    // (they are further than this page in one's own turn, before its time is up: they have gone on without one)
    if (g.turn === t.me && !t.out && g.winner < 0 && count > g.count && now < t.since + TABLE.limit + TABLE.grace - 1) { gone(t.me, 'left'); return; }
    // (the same place, another world: the two have come apart — each goes on without the other)
    const mine = t.sums.get(count);
    if (mine !== undefined && mine !== sum) gone(e, 'apart');
  };

  t.left = (e) => gone(e, 'left');
  t.leave = () => { if (!t.quit && t.me >= 0 && humans() > 1) { t.quit = true; t.retell.unshift([-1, t.me]); } };

  t.step = (now) => {
    for (let guard = 0; guard < 400 && g.winner < 0; guard++) {
      const e = g.turn, s = t.seats[e], heard = t.inbox.get(g.count);
      if (heard) t.inbox.delete(g.count);
      // ---- an order somebody gave for this place: played if it is one, by whoever's turn it is
      if (heard && heard[0] === e && s.human && e !== t.me) {
        const o = unpack(heard[1], heard[2], N);
        if (o && !refuses(g, o)) { t.log.set(g.count, [heard[0], heard[1], heard[2], now]); play(o, 'hand'); continue; }
        gone(e, 'apart'); // (an order that cannot be played here: their world is not this one)
        continue;
      }
      if (s.human && !s.gone) {
        const due = t.since + TABLE.limit;
        if (e === t.me) {
          // ---- one's own turn: ended by itself when its time is up, if one has played any of it; played by the game — as
          // the others will — if one did nothing of it, or was away as it ended
          if (!timed() || now < due - 1.5) break;
          if (now < due + TABLE.late && t.handed > 0) { t.order({ t: 'end' }, now); continue; }
          if (now < due + TABLE.grace) break;
        } else {
          // ---- somebody else's: one waits — until the time is up, and a while more
          if (!timed() || now < due + TABLE.grace) break;
          if (ahead(now) && blocked(now) < TABLE.patience) break;
        }
        s.missed++;
        t.handed = 0;
        t.events.push({ missed: e });
        if (s.missed >= TABLE.misses) gone(e, 'away');
        t.since = due;
        robot();
        continue;
      }
      // ---- an empire of the game (or one whose player is gone): its whole turn, a moment after the last — at once
      // when this page is behind; if somebody is further than this page, what is missing is waited for first
      if (s.human && ahead(now) && blocked(now) < TABLE.patience) break;
      const behind = t.inbox.size > 0;
      if (!behind && now - t.robotAt < t.pace) break;
      t.robotAt = now;
      robot();
      if (!behind && t.pace > 0) break;
    }
    // ---- somebody still says they are at a place whose order this page played a while ago: it is told again
    if (now - t.retoldAt > 1) {
      for (const [e, s] of t.seen) {
        const first = t.log.get(s.count);
        if (!first || now - s.at > TABLE.fresh || s.count >= g.count || s.at < first[3] + TABLE.again || t.seats[e].gone) continue;
        const m = [s.count, first[0], first[1], first[2]];
        for (let k = 1; k < 3; k++) { const next = t.log.get(s.count + k); if (!next || next[0] !== first[0]) break; m.push(next[1], next[2]); }
        t.retell.push(m);
        t.retoldAt = now + (t.me >= 0 ? t.me * 0.13 : 0); // (not all at the same moment)
        first[3] = now; // (…and again only if that does not help)
        break;
      }
    }
  };

  t.take = () => {
    if (t.retell.length && t.retell[0][0] === -1) return t.retell.shift();
    if (t.queue.length) {
      // (up to three orders of one's own, one after the other, in one message)
      const m = [t.queue[0][0], t.me];
      for (let k = 0; k < 3 && t.queue.length && t.queue[0][0] === m[0] + k; k++) { const q = t.queue.shift(); m.push(q[1], q[2]); }
      return m;
    }
    return t.retell.shift() || null;
  };

  t.tell = () => [g.count, t.sums.get(g.count) ?? sumOf(g)];
  t.landsOf = (e) => landsOf(g, e);
  return t;
}
