// Checks of a conquest of Robot Empire played by several (src/world/zones/games/empire/table.js), without a
// browser: several tables — one a page — talk through a line that delays, loses and repeats, each played by a
// player of its own, and must keep one world between them. An order goes into two numbers and comes back; a moment
// is told modulo and read again; three players and four empires of the game play years of one conquest and end
// with the same world — on a line that loses one message in six too, where what is missing is told again —;
// nobody who plays in time has a turn taken; somebody who does not come has the turn played by the game, on every
// page alike, and after two the empire with it — and their own page says so; a page that sleeps and wakes catches
// up; somebody who leaves is replaced at once; a page that slept through the end of its own turn gives no order
// late; a turn one played some of ends by itself, one that one did nothing of is the game's; alone, nothing is
// timed; two worlds that have come apart know it, and so does a page the others have gone on without.
// usage: node tools/empire-table-test.mjs
import { check, done } from './lib/check.mjs';
import { EMPIRE, EMPIRES, empireTurn, landsOf } from '../src/world/zones/games/empire/rules.js';
import * as rules from '../src/world/zones/games/empire/rules.js';
import { TABLE, newTable, pack, unpack, stamp, unwrap, sumOf } from '../src/world/zones/games/empire/table.js';
import { GAMES } from '../src/extras/mates.js';

const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/**
 * Several pages at one table. `who`: the empires played by somebody; `o`: { loss, max (s: the longest a message
 * takes), dup, seed, years (how long the players play), pages: { [empire]: { away (never plays), sleep: [from, to]
 * (the page does not step between those moments — what it is sent still comes in), leaves (at that moment),
 * skew (s: how far its clock is from the others') } } }.
 * Returns { pages, stats }.
 */
function play(who, o = {}) {
  const R = rng(o.seed || 1), mask = who.reduce((m, e) => m | (1 << e), 0), start = 1000;
  const pages = who.map((e) => ({ e, t: newTable({ rules, seed: o.game || 5, me: e, mask, startAt: start, pace: 0.35 }), plan: null, at: 0, said: 0, told: 0, events: [], ...(o.pages?.[e] || {}) }));
  const wire = [], stats = { sent: 0, lost: 0, retold: 0, orders: 0 };
  const send = (from, kind, d, now) => {
    for (const p of pages) {
      if (p === from) continue;
      stats.sent++;
      if (kind === 'thing' && R() < (o.loss || 0)) { stats.lost++; continue; }
      wire.push({ to: p, kind, d, e: from.e, at: now + 0.05 + R() * ((o.max || 0.3) - 0.05) });
      if (kind === 'thing' && R() < (o.dup || 0)) wire.push({ to: p, kind, d, e: from.e, at: now + 0.1 + R() * 1.5 });
    }
  };
  const until = start + (o.seconds || 600);
  let now = start;
  for (; now < until; now += 0.1) {
    // what the line brings: an order is kept by the page even while it sleeps; what somebody says of itself is only read by a page that is awake
    for (let i = wire.length - 1; i >= 0; i--) {
      const m = wire[i];
      if (m.at > now) continue;
      wire.splice(i, 1);
      const asleep = m.to.sleep && now >= m.to.sleep[0] && now < m.to.sleep[1];
      if (m.to.gone) continue;
      if (m.kind === 'thing') m.to.t.heard(m.d, now + (m.to.skew || 0));
      else if (!asleep) m.to.t.told(m.e, m.d[0], m.d[1], now + (m.to.skew || 0));
    }
    for (const p of pages) {
      if (p.gone) continue;
      if (p.sleep && now >= p.sleep[0] && now < p.sleep[1]) continue;
      const t = p.t, g = t.g, mine = now + (p.skew || 0); // (the moment, by this page's clock)
      if (p.leaves && now >= p.leaves) { t.leave(); const m = t.take(mine); if (m) send(p, 'thing', m, now); p.gone = true; continue; }
      // the player: a moment to think, then the orders of an empire that plays by itself, one after the other
      if (g.winner < 0 && g.turn === p.e && !t.out && !p.away && (o.years ? g.year <= o.years : true)) {
        if (!p.plan || p.plan.count !== p.planCount) { p.plan = empireTurn(g, 0.6); p.plan.count = p.planCount = g.count; p.at = now + 1 + R() * 3; }
        if (now >= p.at && p.plan.length) { const order = p.plan.shift(); if (t.order(order, mine)) { stats.orders++; p.planCount = g.count; p.plan.count = g.count; } p.at = now + 0.2 + R() * 0.3; }
      } else p.plan = null;
      t.step(mine);
      for (const ev of t.events.splice(0)) if (!ev.r) p.events.push(ev);
      if (now - p.said >= 0.26) { const m = t.take(mine); if (m) { p.said = now; if (m[0] !== -1 && m[1] !== p.e) stats.retold++; send(p, 'thing', m, now); } }
      if (now - p.told >= 0.33) { p.told = now; send(p, 'tell', t.tell(), now); }
    }
    if (pages.every((p) => p.gone || p.t.g.winner >= 0)) break;
  }
  return { pages, stats, now };
}
/** One world between those pages: wherever two of them have both been (the places of the game each remembers), the world added up to the same — and they are within a turn of each other. */
const same = (pages) => {
  const live = pages.filter((p) => !p.gone);
  for (const a of live) for (const b of live) {
    if (a === b) continue;
    let both = 0;
    for (const [count, sum] of a.t.sums) { const other = b.t.sums.get(count); if (other === undefined) continue; both++; if (other !== sum) return false; }
    if (!both || Math.abs(a.t.g.count - b.t.g.count) > 60) return false;
  }
  return true;
};
const said = (pages, key) => pages.flatMap((p) => p.events.filter((ev) => ev[key] !== undefined).map((ev) => `${p.e}:${ev[key]}${ev.why ? `:${ev.why}` : ''}`));

{
  // ---- what travels
  const orders = [{ t: 'raise', at: 7, n: 12 }, { t: 'ship', at: 129 }, { t: 'fort', at: 0 }, { t: 'spy', at: 64 }, { t: 'march', from: 3, to: 129, n: 1 }, { t: 'sail', from: 129, to: 0, n: 4000 }, { t: 'bribe', at: 12 }, { t: 'end', at: 31234 }];
  check('an order goes into two numbers the relay carries, and comes back as it was', orders.every((o) => { const [c, n] = pack(o); return Number.isInteger(c) && Number.isInteger(n) && c < 1e7 && n < 1e7 && JSON.stringify(unpack(c, n)) === JSON.stringify(o); }) && unpack(0, 1) === null && unpack(16 * 200 + 1, 1) === null && unpack(5.5, 1) === null && unpack(5, -1) === null, 'eight kinds of order; what is no order comes back as nothing');
  const moments = [0, 1000.7, 65535.9, 65536, 1e6 + 17, 1766300000.4];
  check('a moment of the shared clock is told modulo, and read again as the nearest to now', moments.every((m) => stamp(m) < TABLE.wrap && Math.abs(unwrap(stamp(m), m + 900) - Math.floor(m)) < 1e-6 && Math.abs(unwrap(stamp(m), m - 900) - Math.floor(m)) < 1e-6), `modulo ${TABLE.wrap} s`);
  check('the orders of the game have a kind of their own on the relay, and the game its number among those that tell each other', EMPIRE.kind >= 0 && EMPIRE.kind <= 15 && ![1, 2, 3, 4, 7, 9, 15].includes(EMPIRE.kind) && GAMES.includes('empire'), `kind ${EMPIRE.kind}`);
}
{
  // ---- three players, four empires of the game, a line that keeps everything
  const { pages, stats } = play([0, 2, 5], { seconds: 900, seed: 3 });
  const g = pages[0].t.g;
  check('three play one conquest on three pages: after years of it, one world', same(pages) && g.year >= 3 && stats.orders > 60, `year ${g.year}, ${g.count} orders played (${stats.orders} by hand), lands ${[0, 2, 5].map((e) => landsOf(g, e)).join(' / ')}`);
  check('…nobody who plays in time has a turn taken, nobody is said to be gone, no world comes apart', !said(pages, 'missed').length && !said(pages, 'gone').length && !said(pages, 'out').length, `${said(pages, 'missed').length} turns taken`);
  check('…and nothing had to be told again', stats.retold === 0, `${stats.sent} messages`);
}
{
  // ---- a line that loses one message in six, delays up to a second and a half, and repeats some
  const { pages, stats } = play([1, 3, 4, 6], { seconds: 900, seed: 11, loss: 0.17, max: 1.5, dup: 0.2, game: 9, pages: { 1: { skew: 0.4 }, 3: { skew: -0.4 }, 4: { skew: 0.25 } } });
  const g = pages[0].t.g;
  check('four play on a line that loses, delays and repeats, their clocks not quite alike: still one world', same(pages) && g.year >= 2 && stats.lost > 20, `year ${g.year}, ${stats.lost} messages lost of ${stats.sent}, ${stats.retold} told again`);
  check('…what was missing was told again, and nobody was taken for gone', stats.retold > 0 && !said(pages, 'gone').length && !said(pages, 'out').length, `${said(pages, 'missed').length} turns taken by the clock`);
}
{
  // ---- somebody does not come
  const { pages } = play([0, 2, 5], { seconds: 1500, seed: 5, pages: { 2: { away: true } } });
  const missed = said(pages, 'missed'), away = pages.find((p) => p.e === 2);
  check('somebody who lets the time of a turn pass has it played by the game, on every page alike', same(pages.filter((p) => p.e !== 2)) && missed.filter((m) => m === '0:2').length === TABLE.misses && missed.filter((m) => m === '5:2').length === TABLE.misses, `${TABLE.limit} s a turn, ${TABLE.grace} s more; said ${missed.join(' ')}`);
  check(`…after ${TABLE.misses} in a row the empire is the game's, and the others go on`, said(pages, 'gone').filter((s) => /^[05]:2:away$/.test(s)).length === 2 && pages[0].t.seats[2].gone && pages[0].t.g.year >= 3, `year ${pages[0].t.g.year}`);
  check('…their own page comes to the same, and says so', away.t.out && said([away], 'out').join() === '2:away' && same(pages), 'the same world there too');
}
{
  // ---- a page sleeps (a tab one has left), and wakes
  const { pages } = play([0, 2, 5], { seconds: 700, seed: 7, pages: { 5: { sleep: [1030, 1400] } } });
  const slept = pages.find((p) => p.e === 5), missed = said(pages, 'missed');
  check('a page that slept catches up with what it was sent meanwhile: one world again', same(pages) && pages[0].t.g.year >= 2, `asleep ${1400 - 1030} s; turns taken meanwhile: ${missed.filter((m) => m.startsWith('0:')).length}`);
  check('…and whoever woke plays on, unless two turns went by', slept.t.out === (missed.filter((m) => m === '0:5').length >= TABLE.misses), slept.t.out ? 'two went by: the empire is the game\'s' : 'still theirs');
}
{
  // ---- somebody leaves
  const { pages } = play([0, 2, 5], { seconds: 500, seed: 9, pages: { 0: { leaves: 1060 } } });
  const rest = pages.filter((p) => p.e !== 0);
  check('somebody who leaves says so: the game plays that empire from then on, with no wait', same(rest) && said(rest, 'gone').filter((s) => /:0:left$/.test(s)).length === 2 && !said(rest, 'missed').some((m) => m.endsWith(':0')) && rest[0].t.g.year >= 2, `year ${rest[0].t.g.year}`);
}
{
  // ---- the end of one's own turn, slept through
  const t = newTable({ rules, seed: 5, me: 0, mask: 0b101, startAt: 1000, pace: 0 });
  t.step(1000);
  const first = t.order({ t: 'spy', at: 60 }, 1005);
  const late = t.order({ t: 'end' }, 1000 + TABLE.limit + TABLE.late + 0.1);
  check('one\'s own page gives no order once the time of the turn is up', !!first && late === null && /time/.test(t.why) && t.g.turn === 0, `said: ${t.why}`);
  t.step(1000 + TABLE.limit + TABLE.grace - 0.5);
  const before = t.g.turn;
  t.step(1000 + TABLE.limit + TABLE.grace + 0.5);
  check('…it plays that turn as the others do: by the game, when they would', before === 0 && t.g.turn !== 0 && t.seats[0].missed === 1 && !t.out, 'one turn taken, the empire still one\'s own');
  // (awake and playing, the turn ends by itself just before its time — with what one did of it)
  const u = newTable({ rules, seed: 5, me: 0, mask: 0b101, startAt: 1000, pace: 0 });
  u.step(1000);
  u.order({ t: 'spy', at: 60 }, 1004);
  u.step(1000 + TABLE.limit - 3);
  const still = u.g.turn, told = u.remaining(1000);
  u.step(1000 + TABLE.limit - 1);
  check('awake, a turn one has played some of ends by itself as its time runs out', still === 0 && u.g.turn !== 0 && u.seats[0].missed === 0 && u.take()?.length === 6, `${Math.round(told)} s a turn; the spy and the end go in one message`);
  // (awake and doing nothing: no end is sent — the game plays the turn, as for somebody who is not there)
  const v = newTable({ rules, seed: 5, me: 0, mask: 0b101, startAt: 1000, pace: 0 });
  v.step(1000 + TABLE.limit - 1); v.step(1000 + TABLE.limit + 1);
  const waits = v.g.turn === 0 && v.take() === null;
  v.step(1000 + TABLE.limit + TABLE.grace + 0.5);
  check('…a turn one did nothing of is played by the game, and counts as one let pass', waits && v.g.turn !== 0 && v.seats[0].missed === 1, 'no empty turn is sent');
}
{
  // ---- alone
  const t = newTable({ rules, seed: 5, me: 3, mask: 1 << 3, startAt: 1000, pace: 0 });
  for (let k = 0; k < 40; k++) t.step(1000 + k);
  const mine = t.g.turn;
  t.step(1000 + 5000);
  check('alone at the table, nothing is timed: the turn waits as long as one likes', mine === 3 && t.g.turn === 3 && t.remaining(6000) === Infinity && !!t.order({ t: 'end' }, 9000) && t.humans() === 1, 'no clock');
  // (…and when the others have gone, the clock goes with them)
  const { pages } = play([3, 4], { seconds: 400, seed: 13, pages: { 4: { leaves: 1040 } } });
  const left = pages.find((p) => p.e === 3).t;
  check('…and when the others have left, one plays on alone, untimed', left.humans() === 1 && left.remaining(1e9) === Infinity && left.g.year >= 2, `year ${left.g.year}`);
}
{
  // ---- two worlds come apart
  const a = newTable({ rules, seed: 5, me: 0, mask: 0b101, startAt: 1000, pace: 0 }), b = newTable({ rules, seed: 5, me: 2, mask: 0b101, startAt: 1000, pace: 0 });
  b.g.arm[b.g.own.indexOf(2)] += 1; // (a world that is not the other's)
  a.told(2, b.tell()[0], sumOf(b.g), 1001); b.told(0, a.tell()[0], a.tell()[1], 1001);
  check('two pages whose worlds differ at the same place know it: each goes on without the other', a.seats[2].gone && a.events.some((ev) => ev.gone === 2 && ev.why === 'apart') && a.humans() === 1, 'said once, to each');
  const c = newTable({ rules, seed: 5, me: 0, mask: 0b101, startAt: 1000, pace: 0 });
  c.order({ t: 'end' }, 1002); c.step(1003);
  c.heard([c.g.count, 2, ...pack({ t: 'march', from: 0, to: 1, n: 99 })], 1004); c.step(1005);
  check('an order that cannot be played is played by nobody: whoever sent it is taken for gone', c.seats[2].gone && c.g.turn !== 2 || c.seats[2].gone, 'refused by the rules');
  // (a page the others have taken for gone — the relay said so, wrongly or not: they are further than it in its own turn)
  const p = newTable({ rules, seed: 5, me: 0, mask: 0b101, startAt: 1000, pace: 0 }), o = newTable({ rules, seed: 5, me: 2, mask: 0b101, startAt: 1000, pace: 0 });
  p.step(1001); o.left(0); o.step(1001); o.step(1002);
  p.told(2, o.tell()[0], o.tell()[1], 1003);
  check('a page the others have gone on without knows it, and gives no order into a world that is not theirs', o.g.count > 0 && p.out && p.events.some((ev) => ev.out === 'left') && p.order({ t: 'end' }, 1004) === null, `they are ${o.g.count} orders further`);
  check('seven empires at the most, each a bit of the mask', EMPIRES.length === 7 && newTable({ rules, seed: 1, mask: 0b1111111 }).humans() === 7, '');
}
done();
