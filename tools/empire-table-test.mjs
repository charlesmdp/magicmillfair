// Checks of a conquest of Robot Empire played by several (src/world/zones/games/empire/table.js), without a
// browser: several tables — one a page — talk through a line that delays, loses and repeats, each played by a
// player of its own, and must keep one world between them. A season is played by all the empires at once: each
// player gives orders on a view of the game that is theirs alone, says OK, and the season is played on every page
// when everybody's orders are there. An order goes into two numbers and comes back; a moment is told modulo and
// read again; three players and four empires of the game play years of one conquest and end with the same world —
// on a line that loses one message in six too, where what is missing is told again —; nobody who says OK in time
// has a season taken; somebody who does not come has the season played by the game, on every page alike, and after
// two the empire with it — and their own page says so; a page that sleeps and wakes catches up; somebody who
// leaves is replaced at once; a page that slept through the end of a season says nothing late; orders one has
// given are said by themselves as the time runs out, a season one gave none for is the game's; alone, nothing is
// timed; two worlds that have come apart know it, and so does a page the others have gone on without.
// usage: node tools/empire-table-test.mjs
import { check, done } from './lib/check.mjs';
import { EMPIRE, EMPIRES, empireOrders, landsOf, roundOf } from '../src/world/zones/games/empire/rules.js';
import * as rules from '../src/world/zones/games/empire/rules.js';
import { TABLE, newTable, pack, unpack, stamp, unwrap, sumOf } from '../src/world/zones/games/empire/table.js';
import { GAMES } from '../src/extras/mates.js';

const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/**
 * Several pages at one table. `who`: the empires played by somebody; `o`: { loss, max (s: the longest a message
 * takes), dup, seed, seconds, pages: { [empire]: { away (never plays), sleep: [from, to] (the page does not step
 * between those moments — what it is sent still comes in), leaves (at that moment), skew (s: how far its clock is
 * from the others') } } }.
 * Returns { pages, stats }.
 */
function play(who, o = {}) {
  const R = rng(o.seed || 1), mask = who.reduce((m, e) => m | (1 << e), 0), start = 1000;
  const pages = who.map((e) => ({ e, t: newTable({ rules, seed: o.game || 5, me: e, mask, startAt: start }), round: -1, at: 0, said: 0, told: 0, events: [], sent: new Set(), ...(o.pages?.[e] || {}) }));
  const wire = [], stats = { sent: 0, lost: 0, retold: 0, orders: 0, seasons: 0 };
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
    // what the line brings: orders are kept by the page even while it sleeps; what somebody says of itself is only read by a page that is awake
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
      // the player: a moment to think, then the orders of an empire that plays by itself, and OK
      if (g.winner < 0 && !t.out && !t.ready && g.alive[p.e] && !p.away) {
        if (p.round !== roundOf(g)) { p.round = roundOf(g); p.at = now + 1 + R() * 3; }
        if (now >= p.at) { for (const order of empireOrders(g, p.e, 0.6)) if (t.order(order, mine)) stats.orders++; if (t.done(mine)) stats.seasons++; }
      }
      t.step(mine);
      for (const ev of t.events.splice(0)) if (!ev.r && ev.season === undefined) p.events.push(ev);
      if (now - p.said >= 0.26) { const m = t.take(mine); if (m) { p.said = now; const key = m.join(); if (m[0] !== -1 && (m[1] % 8 !== p.e || p.sent.has(key))) stats.retold++; p.sent.add(key); send(p, 'thing', m, now); } }
      if (now - p.told >= 0.33) { p.told = now; send(p, 'tell', t.tell(), now); }
    }
    if (pages.every((p) => p.gone || p.t.g.winner >= 0)) break;
  }
  return { pages, stats, now };
}
/** One world between those pages: wherever two of them have both been (the seasons each remembers), the world added up to the same — and they are within a season of each other. */
const same = (pages) => {
  const live = pages.filter((p) => !p.gone);
  for (const a of live) for (const b of live) {
    if (a === b) continue;
    let both = 0;
    for (const [r, sum] of a.t.sums) { const other = b.t.sums.get(r); if (other === undefined) continue; both++; if (other !== sum) return false; }
    if (!both || Math.abs(roundOf(a.t.g) - roundOf(b.t.g)) > 1) return false;
  }
  return true;
};
const said = (pages, key) => pages.flatMap((p) => p.events.filter((ev) => ev[key] !== undefined).map((ev) => `${p.e}:${ev[key]}${ev.why ? `:${ev.why}` : ''}`));

{
  // ---- what travels
  const orders = [{ t: 'raise', at: 7, n: 12 }, { t: 'ship', at: 129 }, { t: 'fort', at: 0 }, { t: 'spy', at: 64 }, { t: 'march', from: 3, to: 129, n: 1 }, { t: 'sail', from: 129, to: 0, n: 4000 }, { t: 'fleet', from: 5, to: 9, n: 3 }, { t: 'bribe', at: 12 }];
  check('an order goes into two numbers the relay carries, and comes back as it was', orders.every((o) => { const [c, n] = pack(o); return Number.isInteger(c) && Number.isInteger(n) && c < 1e7 && n < 1e7 && JSON.stringify(unpack(c, n)) === JSON.stringify(o); }) && unpack(0, 1) === null && unpack(7, 0) === null && unpack(16 * 200 + 1, 1) === null && unpack(5.5, 1) === null && unpack(5, -1) === null, 'eight kinds of order; what is no order comes back as nothing');
  const moments = [0, 1000.7, 65535.9, 65536, 1e6 + 17, 1766300000.4];
  check('a moment of the shared clock is told modulo, and read again as the nearest to now', moments.every((m) => stamp(m) < TABLE.wrap && Math.abs(unwrap(stamp(m), m + 900) - Math.floor(m)) < 1e-6 && Math.abs(unwrap(stamp(m), m - 900) - Math.floor(m)) < 1e-6), `modulo ${TABLE.wrap} s`);
  check('the orders of the game have a kind of their own on the relay, and the game its number among those that tell each other', EMPIRE.kind >= 0 && EMPIRE.kind <= 15 && ![1, 2, 3, 4, 7, 9, 15].includes(EMPIRE.kind) && GAMES.includes('empire'), `kind ${EMPIRE.kind}`);
  // (the orders of a season are said in messages of eight numbers at the most: three orders each — and arrive whole)
  const a = newTable({ rules, seed: 5, me: 1, mask: 0b110, startAt: 1000 }), b = newTable({ rules, seed: 5, me: 2, mask: 0b110, startAt: 1000 });
  for (const o of empireOrders(a.g, 1, 1)) a.order(o, 1001);
  const n = a.mine.length; a.done(1002);
  const msgs = []; for (let m = a.take(); m; m = a.take()) msgs.push(m);
  for (const m of msgs.slice().reverse()) b.heard(m, 1003);
  check('the orders of a season travel in messages of eight numbers at the most, three orders each, and arrive whole in whatever order they come', n >= 2 && msgs.length === Math.max(1, Math.ceil(n / 3)) && msgs.every((m) => m.length <= 8 && m.every(Number.isInteger)) && b.waiting().join() === '2' && a.waiting().join() === '2' && a.ready && a.order({ t: 'spy', at: 60 }, 1003) === null && /given/.test(a.why), `${n} orders in ${msgs.length} messages`);
}
{
  // ---- three players, four empires of the game, a line that keeps everything
  const { pages, stats } = play([0, 2, 5], { seconds: 900, seed: 3 });
  const g = pages[0].t.g;
  check('three play one conquest on three pages, each giving its orders at the same time as the others: after years of it, one world', same(pages) && g.year >= 3 && stats.orders > 60, `year ${g.year}, ${roundOf(g)} seasons played (${stats.orders} orders by hand), lands ${[0, 2, 5].map((e) => landsOf(g, e)).join(' / ')}`);
  check('…nobody who says OK in time has a season taken, nobody is said to be gone, no world comes apart', !said(pages, 'missed').length && !said(pages, 'gone').length && !said(pages, 'out').length, `${said(pages, 'missed').length} seasons taken`);
  check('…and nothing had to be told again', stats.retold === 0, `${stats.sent} messages`);
}
{
  // ---- a line that loses one message in six, delays up to a second and a half, and repeats some
  const { pages, stats } = play([1, 3, 4, 6], { seconds: 900, seed: 11, loss: 0.17, max: 1.5, dup: 0.2, game: 9, pages: { 1: { skew: 0.4 }, 3: { skew: -0.4 }, 4: { skew: 0.25 } } });
  const g = pages[0].t.g;
  check('four play on a line that loses, delays and repeats, their clocks not quite alike: still one world', same(pages) && g.year >= 2 && stats.lost > 20, `year ${g.year}, ${stats.lost} messages lost of ${stats.sent}, ${stats.retold} told again`);
  check('…what was missing was told again, and nobody was taken for gone', stats.retold > 0 && !said(pages, 'gone').length && !said(pages, 'out').length, `${said(pages, 'missed').length} seasons taken by the clock`);
}
{
  // ---- somebody does not come
  const { pages } = play([0, 2, 5], { seconds: 1500, seed: 5, pages: { 2: { away: true } } });
  const missed = said(pages, 'missed'), away = pages.find((p) => p.e === 2);
  check('somebody who lets the time of a season pass has it played by the game, on every page alike', same(pages.filter((p) => p.e !== 2)) && missed.filter((m) => m === '0:2').length === TABLE.misses && missed.filter((m) => m === '5:2').length === TABLE.misses, `${TABLE.limit} s a season, ${TABLE.grace} s more; said ${missed.join(' ')}`);
  check(`…after ${TABLE.misses} in a row the empire is the game's, and the others go on`, said(pages, 'gone').filter((s) => /^[05]:2:away$/.test(s)).length === 2 && pages[0].t.seats[2].gone && pages[0].t.g.year >= 3, `year ${pages[0].t.g.year}`);
  check('…their own page comes to the same, and says so', away.t.out && said([away], 'out').join() === '2:away' && same(pages), 'the same world there too');
}
{
  // ---- a page sleeps (a tab one has left), and wakes
  const { pages } = play([0, 2, 5], { seconds: 700, seed: 7, pages: { 5: { sleep: [1030, 1230] } } });
  const slept = pages.find((p) => p.e === 5), missed = said(pages, 'missed');
  check('a page that slept through the end of a season wakes into the same world as the others: the game played that season for it, on every page alike', same(pages) && pages[0].t.g.year >= 2 && missed.filter((m) => m === '0:5').length === 1 && missed.filter((m) => m === '5:5').length === 1, `asleep ${1230 - 1030} s; seasons taken meanwhile: ${missed.filter((m) => m.startsWith('0:')).length}`);
  check('…and whoever woke plays on: the empire is still theirs', !slept.t.out && !said(pages, 'gone').length && !said(pages, 'out').length, slept.t.out ? 'the empire is the game\'s' : 'still theirs');
  // (asleep for longer than two seasons may last: the others have gone on, and the page says so when it wakes)
  const long = play([0, 2, 5], { seconds: 800, seed: 7, pages: { 5: { sleep: [1030, 1500] } } });
  const late = long.pages.find((p) => p.e === 5), rest = long.pages.filter((p) => p.e !== 5);
  check('…asleep through two seasons, it wakes to find its empire the game\'s — and the others are in one world still', late.t.out && said([late], 'out').length === 1 && same(rest) && said(rest, 'gone').filter((q) => /:5:away$/.test(q)).length === 2 && rest[0].t.g.year >= 3, `the others are in the year ${rest[0].t.g.year}`);
}
{
  // ---- somebody leaves
  const { pages } = play([0, 2, 5], { seconds: 500, seed: 9, pages: { 0: { leaves: 1060 } } });
  const rest = pages.filter((p) => p.e !== 0);
  check('somebody who leaves says so: the game plays that empire from then on, with no wait', same(rest) && said(rest, 'gone').filter((s) => /:0:left$/.test(s)).length === 2 && !said(rest, 'missed').some((m) => m.endsWith(':0')) && rest[0].t.g.year >= 2, `year ${rest[0].t.g.year}`);
}
{
  // ---- the end of a season, slept through
  const due = 1000 + TABLE.limit;
  const t = newTable({ rules, seed: 5, me: 0, mask: 0b101, startAt: 1000 });
  t.step(1000);
  const first = t.order({ t: 'spy', at: 60 }, 1005);
  const late = t.order({ t: 'spy', at: 61 }, due + TABLE.late + 0.1), said2 = t.why, ok = t.done(due + TABLE.late + 0.1);
  check('one\'s own page gives no order, and says none, once the time of the season is up', !!first && late === null && /time/.test(said2) && !ok && roundOf(t.g) === 0, `said: ${said2}`);
  t.step(due + TABLE.grace - 0.5);
  const before = roundOf(t.g);
  t.step(due + TABLE.grace + 0.5);
  check('…it plays that season as the others do: by the game, when they would', before === 0 && roundOf(t.g) === 1 && t.seats[0].missed === 1 && !t.out, 'one season taken, the empire still one\'s own');
  // (awake and playing: the orders one has given are said by themselves just before the time is up)
  const u = newTable({ rules, seed: 5, me: 0, mask: 0b101, startAt: 1000 });
  u.step(1000);
  u.order({ t: 'spy', at: 60 }, 1004);
  u.step(due - 3);
  const still = !u.ready, told = u.remaining(1000);
  u.step(due - 1);
  const m = u.take();
  check('awake, the orders one has given are said by themselves as the time of the season runs out', still && u.ready && roundOf(u.g) === 0 && u.seats[0].missed === 0 && m?.length === 4 && u.take() === null, `${Math.round(told)} s a season; the spy goes in one message`);
  // (awake and giving none: nothing is said — the game plays the season, as for somebody who is not there)
  const v = newTable({ rules, seed: 5, me: 0, mask: 0b101, startAt: 1000 });
  v.step(due - 1); v.step(due + 1);
  const waits = roundOf(v.g) === 0 && v.take() === null && !v.ready;
  v.step(due + TABLE.grace + 0.5);
  check('…a season one gave no order for is played by the game, and counts as one let pass', waits && roundOf(v.g) === 1 && v.seats[0].missed === 1, 'no empty list is sent');
}
{
  // ---- alone
  const t = newTable({ rules, seed: 5, me: 3, mask: 1 << 3, startAt: 1000 });
  for (let k = 0; k < 40; k++) t.step(1000 + k);
  const waited = roundOf(t.g);
  t.step(1000 + 5000);
  check('alone at the table, nothing is timed: the season waits as long as one likes, and is played as one says OK', waited === 0 && roundOf(t.g) === 0 && t.remaining(6000) === Infinity && t.done(9000) && (t.step(9000), roundOf(t.g) === 1) && t.humans() === 1 && t.take() === null, 'no clock, nothing told');
  // (…and when the others have gone, the clock goes with them)
  const { pages } = play([3, 4], { seconds: 400, seed: 13, pages: { 4: { leaves: 1040 } } });
  const left = pages.find((p) => p.e === 3).t;
  check('…and when the others have left, one plays on alone, untimed', left.humans() === 1 && left.remaining(1e9) === Infinity && left.g.year >= 2, `year ${left.g.year}`);
}
{
  // ---- two worlds come apart
  const a = newTable({ rules, seed: 5, me: 0, mask: 0b101, startAt: 1000 }), b = newTable({ rules, seed: 5, me: 2, mask: 0b101, startAt: 1000 });
  b.g.arm[b.g.own.indexOf(2)] += 1; // (a world that is not the other's)
  a.told(2, b.tell()[0], sumOf(b.g), 1001); b.told(0, a.tell()[0], a.tell()[1], 1001);
  check('two pages whose worlds differ at the same season know it: each goes on without the other', a.seats[2].gone && a.events.some((ev) => ev.gone === 2 && ev.why === 'apart') && a.humans() === 1, 'said once, to each');
  // (an order that may not be given — a march of robots one does not have — is left out by every page alike)
  const c = newTable({ rules, seed: 5, me: 0, mask: 0b101, startAt: 1000 }), d = newTable({ rules, seed: 5, me: 0, mask: 0b101, startAt: 1000 });
  c.heard([0 + TABLE.rounds * stamp(1002), 2 + 8 * (0 + 128 * 1), ...pack({ t: 'march', from: 0, to: 1, n: 99 })], 1002);
  d.heard([0 + TABLE.rounds * stamp(1002), 2 + 8 * (0 + 128 * 0)], 1002);
  for (const q of [c, d]) { q.done(1003); q.step(1003); }
  check('an order that may not be given is played by nobody: the season goes on without it, the same on every page', roundOf(c.g) === 1 && roundOf(d.g) === 1 && sumOf(c.g) === sumOf(d.g) && !c.seats[2].gone, 'refused by the rules');
  // (a page the others have taken for gone — the relay said so, wrongly or not: they are a season further while it still gives its orders)
  const p = newTable({ rules, seed: 5, me: 0, mask: 0b101, startAt: 1000 }), o = newTable({ rules, seed: 5, me: 2, mask: 0b101, startAt: 1000 });
  p.step(1001); o.left(0); o.done(1001); o.step(1001); o.step(1003);
  p.told(2, o.tell()[0], o.tell()[1], 1004);
  check('a page the others have gone on without knows it, and gives no order into a world that is not theirs', roundOf(o.g) === 1 && p.out && p.events.some((ev) => ev.out === 'left') && p.order({ t: 'spy', at: 60 }, 1005) === null, 'they are a season further');
  check('seven empires at the most, each a bit of the mask', EMPIRES.length === 7 && newTable({ rules, seed: 1, mask: 0b1111111 }).humans() === 7, '');
}
done();
