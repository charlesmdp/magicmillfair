// Checks of World in Pieces, without a browser: the planet's file is what its tool writes; 130 lands in seven
// regions, every name its own and none a place of anywhere; neighbours are neighbours both ways, a shut border is
// shut both ways and cuts no region in two; fords join regions, the far south is reached by sea alone; each region
// has the home of its empire and two more cities, one at least on a coast; the planet stands far from the island and
// its arch where one may walk; a game begins the same for everybody; gold comes in spring — lands, cities, whole
// regions —; the seven empires pay and fight differently; orders that may not be given are refused in words; armies
// march once a turn, never across a shut border — but for the tunnellers —, across a ford; a battle goes as its
// forecast says; winter makes ice and mountains harder to take; ground and forts help who defends; ships carry and do not fight, a landing is worth less — but
// for the sailors —, a harbour taken gives its ships; spies and neighbours tell what stands in a land; a land taken
// may be an empire's last, and the sixty-sixth wins; empires that play by themselves give only orders that may be
// given, finish a game, the same on every page, quickly; the line of its board of scores.
// usage: node tools/lands-test.mjs
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { check, done, ground, carried, ROOT } from './lib/check.mjs';
import { BOARDS as SERVER } from '../server/scores.js';
import { BOARDS as NAMES } from '../server/catalog.js';
import { BOUNDS } from '../src/world/layout/layout.js';
import { HIGH } from '../src/world/zones/games/high/rules.js';
import { LANDS, REGIONS, REACH } from '../src/world/zones/games/lands/planet.js';
import { fromLatLon, angle, icosphere, landOf } from '../src/world/zones/games/lands/globe.js';
import { WORLD, TERRAIN, EMPIRES, N, REGION_LANDS, HOMES, newGame, copyGame, landsOf, holdsRegion, incomeOf, wayBetween, attackOf, defenceOf, forecast, refuses, costOf, give, knows, roughly, empireTurn } from '../src/world/zones/games/lands/rules.js';

const W = WORLD, height = await ground();
const FROST = 0, TIDE = 1, BRASS = 2, OHM = 3, FOUNDRY = 4, QUIET = 5, DEEP = 6;
/** A game in which it is the turn of empire `e`, in the season asked. */
const turnOf = (e, season = 1) => { const g = newGame(3); g.turn = e; g.season = season; for (let i = 0; i < N; i++) if (g.own[i] === e) { g.idle[i] = g.arm[i]; g.docked[i] = g.ships[i]; } return g; };
const say = (g, o) => refuses(g, o);

{
  // ---- the planet
  const made = spawnSync(process.execPath, [path.join(ROOT, 'tools/lands-make.mjs'), '--check'], { encoding: 'utf8' });
  check('the planet\'s file is what its tool writes: nobody changed it by hand', made.status === 0, (made.stdout || '').trim().split('\n').pop());
  const names = LANDS.map((l) => l.name), sizes = REGION_LANDS.map((r) => r.length);
  check('130 lands in seven regions of eighteen to twenty; every name its own — a part of a machine and the ending of its region', N === 130 && REGIONS.length === 7 && sizes.every((n) => n >= 18 && n <= 20) && new Set(names).size === 130 && names.every((n) => /^[A-Z][a-z]{5,15}$/.test(n)), `${sizes.join(', ')}; such as ${names[0]}, ${names[40]}, ${names[90]}`);
  const both = LANDS.every((l, a) => l.next.every((b) => LANDS[b].next.includes(a) && LANDS[b].region === l.region) && l.shut.every((b) => l.next.includes(b) && LANDS[b].shut.includes(a)) && l.over.every((b) => LANDS[b].over.includes(a) && LANDS[b].region !== l.region));
  let whole = true;
  REGION_LANDS.forEach((mine) => { const seen = new Set([mine[0]]), q = [mine[0]]; while (q.length) { const a = q.pop(); for (const b of LANDS[a].next) if (!LANDS[a].shut.includes(b) && !seen.has(b)) { seen.add(b); q.push(b); } } if (seen.size !== mine.length) whole = false; });
  const borders = LANDS.reduce((s, l) => s + l.next.length, 0) / 2, shut = LANDS.reduce((s, l) => s + l.shut.length, 0) / 2;
  check('neighbours are neighbours both ways; a border shut by mountains or a lake is shut both ways, and no region is cut in two by them', both && whole && shut > 25 && shut < borders * 0.22, `${borders} borders, ${shut} of them shut`);
  const fords = LANDS.reduce((s, l) => s + l.over.length, 0) / 2, linked = new Set(LANDS.flatMap((l) => (l.over.length ? [l.region] : [])));
  check('fords join the five regions of the ring to each other and the north to one of them; the far south is reached by sea alone', fords === 6 && linked.size === 6 && !linked.has(TIDE) && LANDS.every((l) => !l.over.length || l.coast), `${fords} fords`);
  const cities = REGION_LANDS.map((mine) => mine.filter((i) => LANDS[i].city));
  check('each region has the home of its empire and two more cities, one of the three at least on a coast; the sailors\' home is a harbour', cities.every((c, r) => c.length === 3 && c.filter((i) => LANDS[i].city === 2).length === 1 && c.some((i) => LANDS[i].coast) && HOMES[r] === c.find((i) => LANDS[i].city === 2)) && LANDS[HOMES[TIDE]].coast, `${LANDS.filter((l) => l.coast).length} lands on a coast, ${LANDS.filter((l) => !l.coast).length} inland`);
  // (the shape drawn is the shape played: the triangles of the ball say the same neighbours as the file)
  const ball = icosphere(4), of = landOf(ball, LANDS.map((l) => fromLatLon(l.at[0], l.at[1])), REACH), has = new Array(N).fill(0);
  for (const f of of) if (f >= 0) has[f]++;
  check('every land has its piece of the ball, round its heart', has.every((n) => n > 8) && LANDS.every((l, a) => l.next.every((b) => angle(fromLatLon(...l.at), fromLatLon(...LANDS[b].at)) < REACH * 2.4)), `${Math.min(...has)} to ${Math.max(...has)} triangles a land on the coarser ball`);
  const inside = (x, z) => { let c = false; for (let i = 0, j = BOUNDS.length - 1; i < BOUNDS.length; j = i++) if ((BOUNDS[j][1] > z) !== (BOUNDS[i][1] > z) && x < ((BOUNDS[i][0] - BOUNDS[j][0]) * (z - BOUNDS[j][1])) / (BOUNDS[i][1] - BOUNDS[j][1]) + BOUNDS[i][0]) c = !c; return c; };
  const g = W.gate, posts = [-1, 1].map((s) => height(g.x - Math.cos(g.yaw) * s * 1.7, g.z + Math.sin(g.yaw) * s * 1.7));
  check('the planet hangs far from the island, where the relay still says where a visitor is; one asks at an arch beside the board game\'s, where one may walk', Math.hypot(W.at.x, W.at.z) > 1500 && W.at.y > W.radius * 2 && carried(W.at.x, W.at.y - W.radius - 14, W.at.z) && inside(g.x, g.z) && Math.abs(posts[0] - posts[1]) < 0.8 && Math.hypot(g.x - HIGH.gate.x, g.z - HIGH.gate.z) > 9, `the arch at ${g.x}, ${g.z}, ${Math.hypot(g.x - HIGH.gate.x, g.z - HIGH.gate.z).toFixed(0)} m from the other`);
}
{
  // ---- a game begins
  const a = newGame(5), b = newGame(5), c = newGame(6);
  check('a game begins the same for everybody who plays it: each empire in its home with five armies, a fort and six gold; the rest nobody\'s, a militia in each', JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a.arm) !== JSON.stringify(c.arm) && HOMES.every((h, e) => a.own[h] === e && a.arm[h] === 5 && a.fort[h] === 1) && a.gold.every((x) => x === 6) && a.own.filter((o) => o < 0).length === 123 && a.arm.every((n, i) => a.own[i] >= 0 || (n >= 1 && n <= 5)) && a.year === 1 && a.season === 0 && a.turn === 0);
  const g = newGame(5), h = HOMES[OHM];
  for (const i of REGION_LANDS[OHM]) g.own[i] = OHM;
  const gold = REGION_LANDS[OHM].reduce((s, i) => s + LANDS[i].gold, 0);
  check('gold: what each land yields, and the bonus of a region held whole', incomeOf(g, OHM) === gold + REGIONS[OHM].bonus && holdsRegion(g, OHM, OHM) && !holdsRegion(g, OHM, 0) && incomeOf(newGame(5), OHM) === LANDS[h].gold, `${gold} + ${REGIONS[OHM].bonus} for the whole of ${REGIONS[OHM].name}`);
  const y = newGame(5); let springs = 0, paid = 0, before = y.gold[FROST];
  for (let k = 0; k < 7 * 8; k++) { const r = give(y, { t: 'end' }); if (r.spring) springs++; if (y.turn === FROST && y.gold[FROST] !== before) { paid++; before = y.gold[FROST]; } }
  check('a year is four seasons, a season a turn for each empire; gold comes in spring and at no other time', springs === 2 && y.year === 3 && y.season === 0 && paid === 2 && y.gold[FROST] === 6 + 2 * LANDS[HOMES[FROST]].gold);
}
{
  // ---- the empires differ; orders
  const cost = (e, o) => costOf(turnOf(e), o);
  check('the seven empires pay differently: an army two gold for the many, a ship three for the sailors and six for the north, a fort two for the builders, a spy nothing for the spies', cost(BRASS, { t: 'raise', n: 3 }) === 6 && cost(OHM, { t: 'raise', n: 3 }) === 9 && cost(TIDE, { t: 'ship' }) === 3 && cost(FROST, { t: 'ship' }) === 6 && cost(FOUNDRY, { t: 'fort' }) === 2 && cost(OHM, { t: 'fort' }) === 3 && cost(QUIET, { t: 'spy' }) === 0 && cost(OHM, { t: 'spy' }) === 2);
  check('…and fight differently: the raiders attack best and defend worst, the north defends best, each has a way of its own', EMPIRES[OHM].atk === Math.max(...EMPIRES.map((e) => e.atk)) && EMPIRES[OHM].def === Math.min(...EMPIRES.map((e) => e.def)) && EMPIRES[FROST].def === Math.max(...EMPIRES.map((e) => e.def)) && EMPIRES[TIDE].carry > W.carry && EMPIRES.every((e) => e.way.length > 40 && e.name.startsWith('The ')) && new Set(EMPIRES.map((e) => e.name)).size === 7);
  const g = turnOf(OHM), h = HOMES[OHM], other = LANDS[h].next[0], far = REGION_LANDS[FROST][3];
  check('orders that may not be given are refused in words', say(g, { t: 'raise', at: other, n: 1 }) === 'not your land' && say(g, { t: 'raise', at: h, n: 9 }) === 'not enough gold' && say(g, { t: 'raise', at: h, n: 2 }) === '' && say(g, { t: 'march', from: h, to: far, n: 1 }) === 'not a neighbour' && say(g, { t: 'march', from: h, to: other, n: 9 }) === 'not so many armies are rested there' && say(g, { t: 'spy', at: h }) === 'it is yours' && say(g, { t: 'fort', at: h }) === '' && say(g, { t: 'end' }) === '');
  give(g, { t: 'raise', at: h, n: 2 });
  check('armies are raised in the cities one holds, for gold; the new ones are not rested: they march next turn', g.arm[h] === 7 && g.idle[h] === 5 && g.gold[OHM] === 0 && say(g, { t: 'march', from: h, to: other, n: 6 }) !== '');
  // a shut border, a ford
  const s = LANDS.findIndex((l) => l.shut.length), sb = LANDS[s].shut[0], f = LANDS.findIndex((l) => l.over.length), fb = LANDS[f].over[0];
  check('no army crosses a border that mountains shut — but the tunnellers\' —; a ford is crossed, and is worth a little less to who attacks over it', wayBetween(OHM, s, sb) === '' && wayBetween(DEEP, s, sb) === 'march' && wayBetween(OHM, f, fb) === 'ford' && wayBetween(OHM, 0, 129) === '' && attackOf(g, FOUNDRY, fb, 'ford') === W.ford);
}
{
  // ---- marching and battles
  const g = turnOf(FOUNDRY), h = HOMES[FOUNDRY], b = LANDS[h].next.find((x) => !LANDS[h].shut.includes(x));
  g.arm[b] = 1;
  const r = give(g, { t: 'march', from: h, to: b, n: 4 });
  check('armies march to a neighbour and take it if they beat who holds it; those who marched are not rested', r.fought && (r.won ? g.own[b] === FOUNDRY && g.arm[b] === r.left && g.idle[b] === 0 : g.own[b] === -1) && g.arm[h] === 1 && g.idle[h] === 1, `${r.won ? 'taken' : 'held'}: ${r.left} of 4 left`);
  // the forecast against many battles fought
  let worst = 0;
  for (const [wa, wd, n, d] of [[1, 1, 5, 3], [1.25, 1, 6, 6], [1, 1.6, 8, 4], [0.9, 2.4, 12, 5]]) {
    const f = forecast(wa, wd, n, d); let wins = 0, left = 0;
    for (let k = 0; k < 4000; k++) { const t = newGame(k + 11); t.turn = FOUNDRY; const a = HOMES[FOUNDRY], to = LANDS[a].next.find((x) => !LANDS[a].shut.includes(x)); t.arm[a] = n + 1; t.idle[a] = n + 1; t.arm[to] = d; t.fort[to] = 0; t.count = k * 7;
      // (the land and the empire are set so that an army is worth wa attacking and wd defending)
      const ka = attackOf(t, FOUNDRY, to, 'march'), kd = defenceOf(t, to); const rr = fightAs(t, a, to, n, wa / ka, wd / kd); if (rr.won) { wins++; left += rr.left; } }
    worst = Math.max(worst, Math.abs(wins / 4000 - f.win), wins ? Math.abs(left / wins - f.left) / n : 0);
  }
  check('a battle goes as its forecast says: over thousands of battles, as often won, with as many armies left', worst < 0.035, `${(worst * 100).toFixed(1)} % off at the most`);
  const big = forecast(1, 1, 400, 380), small = forecast(1, 1, 40, 38);
  check('great hosts are counted in tens: the chances are those of a battle a tenth the size', Math.abs(big.win - small.win) < 1e-9 && Math.abs(big.left - small.left * 10) < 1e-6);
  const d0 = turnOf(OHM), land = REGION_LANDS[OHM].find((i) => LANDS[i].terrain === 3 && d0.own[i] < 0), flat = REGION_LANDS[OHM].find((i) => LANDS[i].terrain === 0 && d0.own[i] < 0);
  const base = defenceOf(d0, flat); d0.fort[flat] = 2;
  check('ground and forts help who defends: mountains more than half as much again, each fort half as much again', defenceOf(d0, land) === TERRAIN[3].def && base === 1 && defenceOf(d0, flat) === 2 && forecast(1, 2, 6, 3).win < forecast(1, 1, 6, 3).win - 0.3);
  const ice = REGION_LANDS[FROST].find((i) => LANDS[i].terrain === 6); d0.own[ice] = FROST; d0.fort[ice] = 0;
  const w = turnOf(OHM, 3);
  check('in winter an attack on ice or on mountains is worth a fifth less — the Frost Guard\'s is not; the plains are as they were', Math.abs(attackOf(w, OHM, land, 'march') - EMPIRES[OHM].atk * W.winter) < 1e-9 && Math.abs(attackOf(w, OHM, ice, 'march') - EMPIRES[OHM].atk * W.winter) < 1e-9 && Math.abs(attackOf(w, FROST, land, 'march') - EMPIRES[FROST].atk) < 1e-9 && Math.abs(attackOf(d0, OHM, land, 'march') - EMPIRES[OHM].atk) < 1e-9 && Math.abs(attackOf(w, OHM, flat, 'march') - EMPIRES[OHM].atk * 1.15) < 1e-9, `×${W.winter}`);
  check('the north defends its ice half as well again; the raiders attack plains and desert harder; the spies strike harder at a land they have spied on', Math.abs(defenceOf(d0, ice) - EMPIRES[FROST].def * 1.5 * TERRAIN[6].def) < 1e-9 && Math.abs(attackOf(d0, OHM, flat, 'march') - 1.25 * 1.15) < 1e-9 && (() => { const q = turnOf(QUIET); const a0 = attackOf(q, QUIET, flat, 'march'); q.spied[QUIET].push(flat); return Math.abs(attackOf(q, QUIET, flat, 'march') - a0 * 1.15) < 1e-9; })());
}
{
  // ---- ships
  const g = turnOf(FOUNDRY), port = REGION_LANDS[FOUNDRY].find((i) => LANDS[i].coast && LANDS[i].city), shore = REGION_LANDS[FROST].find((i) => LANDS[i].coast);
  g.own[port] = FOUNDRY; g.arm[port] = 9; g.idle[port] = 9; g.ships[port] = 2; g.docked[port] = 2; g.arm[shore] = 0; g.ships[shore] = 0;
  check('a ship carries four armies from a coast to any coast — nine armies want three ships', say(g, { t: 'sail', from: port, to: shore, n: 9 }) === 'not enough ships rested there' && say(g, { t: 'sail', from: port, to: shore, n: 8 }) === '' && say(g, { t: 'sail', from: port, to: REGION_LANDS[FROST].find((i) => !LANDS[i].coast), n: 4 }) === 'ships sail from a coast to a coast');
  const r = give(g, { t: 'sail', from: port, to: shore, n: 8 });
  check('they land, take a shore nobody defends, and the ships that carried them lie there', r.won && g.own[shore] === FOUNDRY && g.arm[shore] === 8 && g.ships[shore] === 2 && g.ships[port] === 0 && g.arm[port] === 1);
  check('a landing is worth three quarters of a march — but the sailors\'', attackOf(g, FOUNDRY, shore, 'sail') === W.landing && attackOf(g, TIDE, shore, 'sail') === 1 && EMPIRES[TIDE].carry === 6);
  const lost = turnOf(FOUNDRY); lost.own[port] = FOUNDRY; lost.arm[port] = 3; lost.idle[port] = 3; lost.ships[port] = 1; lost.docked[port] = 1; lost.arm[shore] = 60; lost.fort[shore] = 3;
  const rl = give(lost, { t: 'sail', from: port, to: shore, n: 2 });
  check('ships do not fight: when a landing fails they come home without their armies', !rl.won && lost.ships[port] === 1 && lost.docked[port] === 0 && lost.arm[port] === 1 && lost.own[shore] !== FOUNDRY);
  const take = turnOf(OHM), a = HOMES[OHM], prey = LANDS[a].next.find((x) => !LANDS[a].shut.includes(x));
  take.own[prey] = FOUNDRY; take.arm[prey] = 0; take.ships[prey] = 3; take.fort[prey] = 2; take.arm[a] = 6; take.idle[a] = 6;
  for (let i = 0; i < N; i++) if (take.own[i] === FOUNDRY && i !== prey) take.own[i] = -1;
  const rt = give(take, { t: 'march', from: a, to: prey, n: 5 });
  check('a land taken: its forts are damaged, the ships in its harbour are the taker\'s — and an empire whose last land it was is out of the game', rt.won && rt.taken === 3 && take.ships[prey] === 3 && take.fort[prey] === 1 && rt.fallen === FOUNDRY && take.alive[FOUNDRY] === false);
  for (let k = 0; k < 7; k++) give(take, { t: 'end' });
  check('…its turn is passed over from then on', take.turn !== FOUNDRY && take.alive.filter(Boolean).length === 6);
}
{
  // ---- what one knows, and winning
  const g = turnOf(OHM), h = HOMES[OHM], beside = LANDS[h].next[0], far = REGION_LANDS[FROST][2];
  check('one knows the numbers of one\'s own lands, roughly what stands beside them, nothing of the rest — until a spy is paid; the spies always know what stands beside their lands', knows(g, OHM, h) === 2 && knows(g, OHM, beside) === 1 && knows(g, OHM, far) === 0 && (give(g, { t: 'spy', at: far }), knows(g, OHM, far) === 2 && g.gold[OHM] === 4) && knows(turnOf(QUIET), QUIET, LANDS[HOMES[QUIET]].next[0]) === 2 && roughly(2) === 'a few' && roughly(6) === 'some' && roughly(20) === 'many');
  const w = turnOf(OHM); w.own[beside] = -1; w.arm[beside] = 0;
  for (let i = 0; i < N && landsOf(w, OHM) < W.win - 1; i++) if (w.own[i] !== OHM && i !== beside) w.own[i] = OHM;
  w.arm[h] = 30; w.idle[h] = 30;
  const lands = landsOf(w, OHM), rw = give(w, { t: 'march', from: h, to: beside, n: 5 });
  check('whoever holds sixty-six lands — more than half the planet — has won', lands === W.win - 1 && w.winner === OHM && rw.won && landsOf(w, OHM) === W.win && refuses(w, { t: 'end' }) === 'the game is over', `${lands} lands, then ${landsOf(w, OHM)}`);
}
{
  // ---- empires that play by themselves
  const play = (seed, years = W.years) => { const g = newGame(seed); let refused = 0, turns = 0, slowest = 0; while (g.winner < 0 && g.year <= years + 1 && turns < 7 * 4 * (years + 2)) { const t0 = performance.now(), orders = empireTurn(g, 0.5); slowest = Math.max(slowest, performance.now() - t0); for (const o of orders) { if (refuses(g, o)) { refused++; continue; } give(g, o); if (g.winner >= 0) break; } turns++; } return { g, refused, turns, slowest }; };
  const one = play(1), again = play(1);
  check('empires that play by themselves give only orders that may be given, and finish a game', one.refused === 0 && one.g.winner >= 0, `${EMPIRES[one.g.winner]?.name} wins in the year ${one.g.year}, holding ${landsOf(one.g, one.g.winner)} lands; ${one.turns} turns`);
  check('…the same on every page: the same game, played twice, ends the same', JSON.stringify(one.g) === JSON.stringify(again.g));
  check('…and quickly', one.slowest < 400, `${one.slowest.toFixed(0)} ms for the slowest turn on this machine`);
  const wins = new Array(7).fill(0), years = [], left = [];
  for (let seed = 2; seed <= 13; seed++) { const r = play(seed); wins[r.g.winner]++; years.push(r.g.year); left.push(r.g.alive.filter(Boolean).length); }
  check('no empire wins every game: over a dozen games, four of them at least have won one', wins.filter((n) => n > 0).length >= 4 && Math.max(...wins) <= 6, `${EMPIRES.map((e, i) => `${e.id} ${wins[i]}`).join(', ')}; won between the years ${Math.min(...years)} and ${Math.max(...years)}`);
  // ---- its board
  const B = SERVER.lands;
  check('its board counts the seasons a conquest took, the fewer the better; no planet is taken in a few minutes', !!B && B.order === 'asc' && B.release === 'lands' && B.min >= 8 && B.max >= W.years * 4 && B.length >= 60_000 && NAMES.lands === W.name, B ? `between ${B.min} and ${B.max} seasons` : 'no board');
}
done();

/** A battle fought with the worth of an army scaled (for the checks of the forecast): the attack by `ka`, the defence by `kd`. */
function fightAs(g, from, to, n, ka, kd) {
  // (the same draw as the game's own: an attacker falls or a defender, by the two worths)
  const wa = attackOf(g, g.turn, to, 'march') * ka, wd = defenceOf(g, to) * kd, p = wa / (wa + wd);
  let a = n, d = g.arm[to], s = (Math.imul(g.seed | 0, 0x9E3779B1) ^ Math.imul(g.count + 1, 0x85EBCA6B)) >>> 0;
  const R = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  while (a > 0 && d > 0) { if (R() < p) d--; else a--; }
  return { won: d === 0, left: a };
}
