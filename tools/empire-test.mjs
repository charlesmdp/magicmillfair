// Checks of Robot Empire, without a browser: the map's file is what its tool writes, from outlines whose licence
// lies beside them; 130 lands in seven regions, the seven capitals where they are in the world; neighbours are
// neighbours both ways, the ranges shut the borders they run along and no land is walled in; every name and every
// city falls inside its land; its arch and its table stand where one may walk; a game begins the same for
// everybody; money comes in spring — lands, cities, whole regions —; the seven empires pay and fight differently;
// orders that may not be given are refused in words; robots march once a season, never across a border a range
// shuts — but for the pathfinders —; a season is played by all the empires at once: what one orders waits in one's
// view of the game, robots bound for a land of their own are there before it is attacked, columns that march at
// each other meet on the border, the stronger of two is first at a land both want; a battle goes as its forecast says; ground, forts and winter weigh as the rules say;
// galleons carry and do not fight, a landing is worth less — but for the sailors —, a harbour taken gives its
// galleons; in the first year the empires leave each other alone; spies and neighbours tell what stands in a land;
// a land taken may be an empire's last, and the sixty-sixth wins; empires that play by themselves give only orders
// that may be given, finish a game, the same on every page; a conquest that is kept plays on as it would have; two
// pages at one table, through a line that loses and delays, keep one world; the line of its board of scores.
// usage: node tools/empire-test.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { check, done, ground, carried, ROOT } from './lib/check.mjs';
import { BOARDS as SERVER } from '../server/scores.js';
import { BOARDS as NAMES } from '../server/catalog.js';
import { RELEASE } from '../src/app/config.js';
import { BOUNDS } from '../src/world/layout/layout.js';
import { GAMES } from '../src/extras/mates.js';
import { SIZE, FRAME, LANDS, REGIONS, ARCS, BESIDE, RIDGES } from '../src/world/zones/games/empire/map.js';
import { landAt, landNear, xOf, yOf, FLAGS, WASH_OF } from '../src/world/zones/games/empire/board.js';
import * as rules from '../src/world/zones/games/empire/rules.js';
import { TABLE, newTable, pack, unpack, sumOf } from '../src/world/zones/games/empire/table.js';

const { EMPIRE, EMPIRES, LEVELS, TERRAIN, N, REGION_LANDS, HOMES, newGame, copyGame, landsOf, holdsRegion, yieldOf, incomeOf, incomeParts, wayBetween, attackOf, defenceOf, attackParts, defenceParts, forecast, refuses, costOf, give, knows, roughly, between, empireOrders, resolve, viewOf, roundOf } = rules;
const E = EMPIRE, height = await ground();
const RUSSIA = 0, FRANCE = 1, ENGLAND = 2, JAPAN = 3, AMERICA = 4, BRAZIL = 5, AFRICA = 6;
const land = (name) => { const i = LANDS.findIndex((l) => l.name === name); if (i < 0) throw new Error(`no land called ${name}`); return i; };
/** A game of the second year (the empires no longer leave each other alone) in which it is the turn of empire `e`, in the season asked. */
const turnOf = (e, season = 1, year = 2) => { const g = newGame(3); g.turn = e; g.season = season; g.year = year; for (let i = 0; i < N; i++) if (g.own[i] === e) { g.idle[i] = g.arm[i]; g.docked[i] = g.ships[i]; } return g; };
/** Gives land `i` to empire `e`, with so many robots (rested) and galleons. */
const hold = (g, i, e, arm = 10, ships = 0) => { g.own[i] = e; g.arm[i] = arm; g.ships[i] = ships; g.fort[i] = 0; if (e === g.turn) { g.idle[i] = arm; g.docked[i] = ships; } };
const say = (g, o) => refuses(g, o);
/** Every robot and every galleon of a game rested, as when a season begins. */
const rested = (g) => { for (let i = 0; i < N; i++) { g.idle[i] = g.own[i] >= 0 ? g.arm[i] : 0; g.docked[i] = g.own[i] >= 0 ? g.ships[i] : 0; } return g; };
/** A season of a game in which every empire plays by itself. */
const season = (g, bold = 0.5) => { const lists = {}; for (const e of g.playing) if (g.alive[e]) lists[e] = empireOrders(g, e, typeof bold === 'function' ? bold(e) : bold); return { lists, out: resolve(g, lists) }; };

{
  // ---- the map
  const made = spawnSync(process.execPath, [path.join(ROOT, 'tools/empire-make.mjs'), '--check'], { encoding: 'utf8' });
  check('the map\'s file is what its tool writes: nobody changed it by hand', made.status === 0, (made.stdout || made.stderr || '').trim().split('\n').pop());
  const licence = fs.existsSync(path.join(ROOT, 'tools/geo/LICENSE-world-atlas')) ? fs.readFileSync(path.join(ROOT, 'tools/geo/LICENSE-world-atlas'), 'utf8') : '';
  check('the outlines it is drawn from are in the repository, their licence beside them, and the README credits them', fs.existsSync(path.join(ROOT, 'tools/geo/countries-50m.json')) && /Natural Earth/.test(licence) && /Permission to use, copy, modify/.test(licence) && /Natural Earth/.test(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')), `${Math.round(fs.statSync(path.join(ROOT, 'tools/geo/countries-50m.json')).size / 1024)} KB of outlines`);
  const names = LANDS.map((l) => l.name), sizes = REGION_LANDS.map((r) => r.length), cities = LANDS.filter((l) => l.city);
  check('130 lands in seven regions, every name its own; twenty-four cities', N === 130 && REGIONS.length === 7 && sizes.reduce((a, b) => a + b, 0) === 130 && sizes.every((n) => n >= 10 && n <= 30) && new Set(names).size === 130 && cities.length === 24, `${REGIONS.map((r, k) => `${r.name} ${sizes[k]}`).join(', ')}`);
  const capitals = HOMES.map((h) => `${LANDS[h].city.name} (${LANDS[h].name})`);
  check('the seven empires, in the order they play, and their capitals: Moscow, Paris, London, Tokyo, Washington, Rio de Janeiro, Addis Ababa', EMPIRES.map((e) => e.short).join() === 'Russia,France,England,Japan,America,Brazil,Africa' && HOMES.map((h) => LANDS[h].city.name).join() === 'Moscow,Paris,London,Tokyo,Washington,Rio de Janeiro,Addis Ababa' && HOMES.every((h, e) => LANDS[h].city.home === e) && cities.filter((l) => l.city.home >= 0).length === 7, capitals.join(', '));
  const both = LANDS.every((l, a) => l.next.every((b) => b !== a && LANDS[b].next.includes(a)) && l.shut.every((b) => l.next.includes(b) && LANDS[b].shut.includes(a)));
  const walled = LANDS.filter((l) => !l.coast && l.next.every((b) => l.shut.includes(b))).map((l) => l.name);
  const borders = LANDS.reduce((s, l) => s + l.next.length, 0) / 2, shut = LANDS.reduce((s, l) => s + l.shut.length, 0) / 2;
  check('neighbours are neighbours both ways, a border a range shuts is shut both ways; no land is walled in — each has an open border, or a coast', both && walled.length === 0 && shut >= 15 && shut < borders * 0.2, `${borders} borders, ${shut} of them shut; ${LANDS.filter((l) => l.coast).length} lands on a coast`);
  const isShut = (a, b) => LANDS[land(a)].shut.includes(land(b)), beside = (a, b) => LANDS[land(a)].next.includes(land(b));
  check('the ranges of the world shut the borders they run along — the Pyrenees, the Alps, the Andes, the Himalaya, the Urals, the Rockies — and leave the plains open', isShut('France', 'Spain') && isShut('France', 'Italy') && isShut('Chile', 'Pampas') && isShut('Hindustan', 'Tibet') && isShut('Volga', 'West Siberia') && isShut('Rocky Mountains', 'Great Plains') && isShut('Norway', 'Sweden') && beside('France', 'Germany') && !isShut('France', 'Germany') && beside('Poland', 'Germany') && !isShut('Poland', 'Germany') && isShut('Mesopotamia', 'Persia') && isShut('Bengal', 'Burma'), `${shut} borders shut`);
  // (the mountains are drawn on the borders they shut, and nowhere else: the map says which, and under what name)
  const ridge = (a, b) => (RIDGES.find((r) => (r.a === land(a) && r.b === land(b)) || (r.a === land(b) && r.b === land(a))) || {}).name;
  const drawn = new Set(); for (let a = 0; a < ARCS.length; a++) { const l = BESIDE[a * 2], r = BESIDE[a * 2 + 1]; if (l >= 0 && r >= 0 && LANDS[l].shut.includes(r)) drawn.add(Math.min(l, r) * 1000 + Math.max(l, r)); }
  check('the mountains stand ON the borders they shut, and nowhere else: each of those borders has its range, by name, and a line to draw its peaks along', RIDGES.length === shut && RIDGES.every((r) => r.a < r.b && LANDS[r.a].shut.includes(r.b) && r.name.length > 3 && drawn.has(r.a * 1000 + r.b)) && ridge('France', 'Spain') === 'Pyrenees' && ridge('France', 'Italy') === 'Alps' && ridge('Chile', 'Pampas') === 'Andes' && ridge('Hindustan', 'Tibet') === 'Himalaya' && ridge('Volga', 'West Siberia') === 'Urals' && ridge('France', 'Germany') === undefined,
    `${RIDGES.length} borders under ${new Set(RIDGES.map((r) => r.name)).size} ranges: ${[...new Set(RIDGES.map((r) => r.name))].slice(0, 8).join(', ')}…`);
  let alike = 0; LANDS.forEach((l, i) => l.next.forEach((q) => { if (WASH_OF[i] === WASH_OF[q]) alike++; }));
  check('each empire has its flag; and no two neighbours wear the same pale wash while nobody holds them', FLAGS.length === 7 && FLAGS.every((f) => /^<svg[^>]*viewBox="0 0 30 20"/.test(f) && f.endsWith('</svg>')) && new Set(FLAGS).size === 7 && alike === 0 && new Set(WASH_OF).size >= 4, `${new Set(WASH_OF).size} washes`);
  const islands = ['Japan', 'Iceland', 'Madagascar', 'Ireland', 'New Zealand', 'Greenland', 'Ceylon'];
  check('islands are reached by sea alone: no neighbour, a coast', islands.every((n) => LANDS[land(n)].next.length === 0 && LANDS[land(n)].coast) && beside('England', 'Scotland'), islands.join(', '));
  let inside = 0; LANDS.forEach((l, i) => { if (landAt(l.at[0], l.at[1]) === i && (!l.city || landAt(l.city.at[0], l.city.at[1]) === i)) inside++; });
  check('every name is written inside its land, every city stands in it; a point of the sea is nobody\'s — and a finger beside a small island still finds it', inside === 130 && landAt(xOf(-35), yOf(35)) === -1 && landNear(LANDS[land('Ceylon')].at[0] + LANDS[land('Ceylon')].room + 30, LANDS[land('Ceylon')].at[1], 120) === land('Ceylon'), `${inside} of 130`);
  // (the map is the world: what stands at a place of the globe is the land one expects)
  const at = (lat, lon) => { const i = landAt(xOf(lon), yOf(lat)); return i < 0 ? 'the sea' : LANDS[i].name; };
  const places = [[48.86, 2.35, 'France'], [51.5, -0.12, 'England'], [55.75, 37.6, 'Muscovy'], [35.68, 139.7, 'Japan'], [38.9, -77.03, 'East Coast'], [-22.9, -43.3, 'Rio de Janeiro'], [9.02, 38.75, 'Ethiopia'], [30.04, 31.24, 'Egypt'], [-33.87, 151.0, 'New South Wales'], [28.6, 77.2, 'Hindustan'], [0, -30, 'the sea'], [-40, 80, 'the sea']];
  check('the map is the world: Paris is in France, Tokyo in Japan, Washington on the East Coast — and the middle of the ocean is the sea', places.every(([lat, lon, name]) => at(lat, lon) === name) && SIZE.w === 28800 && FRAME.north > 70 && FRAME.south < -50 && yOf(0) > 0 && yOf(0) < SIZE.h, places.filter(([lat, lon, name]) => at(lat, lon) !== name).map(([lat, lon, name]) => `${name}: ${at(lat, lon)}`).join(', ') || `${places.length} places`);
  check('its outlines are few enough to send: under half a megabyte of them', ARCS.length > 500 && ARCS.reduce((n, a) => n + a.length / 2, 0) < 60000 && fs.statSync(path.join(ROOT, 'src/world/zones/games/empire/map.js')).size < 520 * 1024, `${ARCS.length} arcs, ${ARCS.reduce((n, a) => n + a.length / 2, 0)} points, ${Math.round(fs.statSync(path.join(ROOT, 'src/world/zones/games/empire/map.js')).size / 1024)} KB`);

  // ---- its place in the world
  const g = E.gate, fx = Math.sin(g.yaw), fz = Math.cos(g.yaw), tx = g.x + fx * 3, tz = g.z + fz * 3;
  const walk = (x, z) => { let c = false; for (let i = 0, j = BOUNDS.length - 1; i < BOUNDS.length; j = i++) if ((BOUNDS[j][1] > z) !== (BOUNDS[i][1] > z) && x < ((BOUNDS[i][0] - BOUNDS[j][0]) * (z - BOUNDS[j][1])) / (BOUNDS[i][1] - BOUNDS[j][1]) + BOUNDS[i][0]) c = !c; return c; };
  const slope = Math.max(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => Math.abs(height(tx + dx * 2, tz + dz * 2) - height(tx, tz))));
  check('its arch and its table stand in the west meadow, where one may walk, on ground level enough for a table — one plays there, where the relay says who stands beside one', walk(g.x, g.z) && walk(tx, tz) && height(g.x, g.z) > 1 && slope < 1.2 && carried(g.x, height(g.x, g.z), g.z), `the arch at (${g.x}, ${g.z}), ${height(g.x, g.z).toFixed(1)} m up; ${slope.toFixed(2)} m of slope across the table`);
  check('what it tells has a kind of its own on the relay, and a number among the games that tell each other', E.kind >= 0 && E.kind <= 15 && ![1, 2, 3, 4, 6, 7, 9, 15].includes(E.kind) && GAMES.includes('empire') && GAMES.indexOf('empire') === GAMES.length - 1, `kind ${E.kind}`);
}
{
  // ---- a game begins
  const a = newGame(7), b = newGame(7), c = newGame(8);
  const homes = HOMES.every((h, e) => a.own[h] === e && a.fort[h] === 1 && a.arm[h] === E.home.armies + (e === ENGLAND || e === JAPAN ? 10 : 0) && a.ships[h] === (LANDS[h].coast ? E.home.ships + (e === ENGLAND || e === JAPAN ? 10 : 0) : 0));
  const militia = LANDS.map((l, i) => (a.own[i] < 0 ? a.arm[i] / E.wild[l.region] - (l.city ? 12 : 0) : 10));
  check('a game begins the same for everybody who has its seed: each empire in its capital — sixty robots, a fort, twenty-five galleons if it is by the sea; the two island empires ten more of each —, the rest of the world held by its militia', JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a.arm) !== JSON.stringify(c.arm) && homes && a.own.filter((o) => o < 0).length === 123 && militia.every((m) => m >= 5.4 && m <= 18.6) && a.turn === 0 && a.year === 1 && a.season === 0,
    `militia of ${Math.min(...a.arm.filter((_, i) => a.own[i] < 0))} to ${Math.max(...a.arm.filter((_, i) => a.own[i] < 0))} robots`);
  check('they begin with $800 — the American with half as much again', a.gold.every((v, e) => v === (e === AMERICA ? 1200 : 800)), a.gold.join(', '));
  // ---- money
  const g = newGame(7);
  for (let k = 0; k < 4; k++) resolve(g, {});
  const paid = EMPIRES.map((_, e) => g.gold[e] - a.gold[e]);
  check('a year is four seasons, each played by all the empires at once; money comes with the second spring — to each what its capital yields, and its city', g.year === 2 && g.season === 0 && roundOf(g) === 4 && paid.every((v, e) => v === yieldOf(e, HOMES[e])) && paid[RUSSIA] > 0, `year ${g.year}; paid $${paid.join(', $')}`);
  const w = turnOf(FRANCE);
  for (const i of REGION_LANDS[2]) hold(w, i, FRANCE, 5);
  const lands = REGION_LANDS[2].reduce((s, i) => s + LANDS[i].gold, 0), towns = REGION_LANDS[2].filter((i) => LANDS[i].city).length;
  check('lands, $200 a city, and a bonus for a region held whole', holdsRegion(w, FRANCE, 2) && incomeOf(w, FRANCE) === lands + towns * E.city + REGIONS[2].bonus && yieldOf(AMERICA, HOMES[AMERICA]) === LANDS[HOMES[AMERICA]].gold + E.city + 200, `all of Europe: $${lands} of its lands, $${towns * E.city} of its ${towns} cities, $${REGIONS[2].bonus} for the whole`);
  check('the seven empires differ: what a robot and a galleon cost them, how many a galleon carries, how they attack and defend', new Set(EMPIRES.map((e) => `${e.army}/${e.ship}/${e.carry}/${e.atk}/${e.def}/${e.fort}/${e.way}`)).size === 7 && new Set(EMPIRES.map((e) => `${e.army}/${e.ship}/${e.carry}/${e.atk}/${e.def}/${e.fort}`)).size >= 6 && EMPIRES[RUSSIA].army < EMPIRES[ENGLAND].army && EMPIRES[ENGLAND].ship < EMPIRES[RUSSIA].ship && EMPIRES[ENGLAND].carry === 2 && EMPIRES[FRANCE].atk > 1 && EMPIRES[JAPAN].def > 1 && EMPIRES.every((e) => e.way.length > 30 && e.tone.length === 3),
    EMPIRES.map((e) => `${e.short} $${e.army}/$${e.ship}`).join(', '));
}
{
  // ---- orders
  const g = turnOf(FRANCE, 0), fr = land('France'), sp = land('Spain'), ge = land('Germany'), lc = land('Low Countries'), po = land('Poland'); // (spring: the season in which money is spent)
  hold(g, lc, FRANCE, 20);
  g.gold[FRANCE] = 500;
  const words = [say(g, { t: 'raise', at: ge, n: 10 }), say(g, { t: 'raise', at: lc, n: 10 }), say(g, { t: 'raise', at: fr, n: 100 }), say(g, { t: 'ship', at: fr, n: 50 }), say(g, { t: 'fort', at: fr }), say(g, { t: 'fort', at: lc }), say(g, { t: 'march', from: fr, to: po, n: 5 }), say(g, { t: 'march', from: fr, to: sp, n: 5 }), say(g, { t: 'march', from: fr, to: ge, n: 500 }), say(g, { t: 'sail', from: fr, to: po, n: 500 }), say(g, { t: 'nonsense' })];
  check('an order that may not be given is refused, in words', words.every((v) => typeof v === 'string' && v.length > 4) && /not your land/.test(words[0]) && /cities/.test(words[1]) && /money/.test(words[2]) && /fortified already/.test(words[4]) && /money/.test(words[5]) && /not a neighbour/.test(words[6]) && /mountains shut/.test(words[7]) && /rested/.test(words[8]), words.join(' · '));
  check('…and one that may is not: robots raised in a city, galleons built in one on a coast, a march to a neighbour', say(g, { t: 'raise', at: fr, n: 10 }) === '' && say(g, { t: 'ship', at: fr, n: 5 }) === '' && say(g, { t: 'march', from: fr, to: ge, n: 30 }) === '' && /no such/.test(say(g, { t: 'end' })) && costOf(g, { t: 'raise', at: fr, n: 10 }) === 10 * EMPIRES[FRANCE].army && costOf(g, { t: 'ship', at: fr, n: 5 }) === 5 * EMPIRES[FRANCE].ship);
  {
    // ---- money is spent in spring; a militia may be bought over; how hard the game is
    const summer = turnOf(FRANCE, 1); summer.gold[FRANCE] = 5000;
    check('money is spent in spring: in the three other seasons robots, galleons, forts and militias are refused, in words — a spy is not',
      [{ t: 'raise', at: fr, n: 10 }, { t: 'ship', at: fr, n: 5 }, { t: 'fort', at: fr }, { t: 'bribe', at: ge }].every((o) => /spring/.test(say(summer, o))) && say(summer, { t: 'spy', at: ge }) === '' && [2, 3].every((q) => /spring/.test(say(turnOf(FRANCE, q), { t: 'raise', at: fr, n: 10 }))) && E.buys === 0, say(summer, { t: 'raise', at: fr, n: 10 }));
    const b = turnOf(FRANCE, 0); b.gold[FRANCE] = 5000;
    const price = (q, i) => Math.max(E.bribe.least, Math.ceil((q.arm[i] * E.bribe.robot + LANDS[i].gold * E.bribe.springs + (LANDS[i].city ? E.bribe.city : 0)) / 50) * 50);
    const cost = costOf(b, { t: 'bribe', at: ge }), had = b.arm[ge], gold = b.gold[FRANCE], no = [say(b, { t: 'bribe', at: po }), say(b, { t: 'bribe', at: fr }), say(b, { t: 'bribe', at: HOMES[RUSSIA] })], may = say(b, { t: 'bribe', at: ge }), over = say(b, { t: 'bribe', at: sp });
    const poor = turnOf(FRANCE, 0); poor.gold[FRANCE] = 100;
    const r = give(b, { t: 'bribe', at: ge });
    check("the militia of a land that is nobody's, beside one's own, can be bought over: its robots join, the land is one's own, they rest that turn — its price grows with them and with what the land yields",
      may === '' && over === '' && b.own[ge] === FRANCE && b.arm[ge] === had && b.idle[ge] === 0 && b.gold[FRANCE] === gold - cost && cost === price(turnOf(FRANCE, 0), ge) && cost >= E.bribe.least && r.t === 'bribe' && r.n === had && r.cost === cost
      && /beside none/.test(no[0]) && /yours/.test(no[1]) && /nobody/.test(no[2]) && /money/.test(say(poor, { t: 'bribe', at: ge })) && /yours/.test(say(b, { t: 'bribe', at: ge })),
      `Germany: ${had} robots for $${cost}; ${no.join(' · ')}`);
    const easy = newGame(5, undefined, 0, 1 << FRANCE), hard = newGame(5, undefined, 2, 1 << FRANCE), fair = newGame(5), P = incomeParts(fair, RUSSIA), ten = (v) => Math.round(v / 10) * 10;
    check('how hard the game is: the empires the game plays get three quarters of what their lands yield, or a quarter more — whoever plays an empire gets what it yields; two worlds that differ in it do not add up alike',
      LEVELS.length === 3 && LEVELS[1].income === 1 && incomeOf(easy, FRANCE) === incomeOf(fair, FRANCE) && incomeOf(hard, FRANCE) === incomeOf(fair, FRANCE) && incomeOf(easy, RUSSIA) === ten(incomeOf(fair, RUSSIA) * LEVELS[0].income) && incomeOf(hard, RUSSIA) === ten(incomeOf(fair, RUSSIA) * LEVELS[2].income)
      && P.total === P.lands + P.cities + P.bonus && P.total === incomeOf(fair, RUSSIA) && sumOf(easy) !== sumOf(fair) && sumOf(hard) !== sumOf(fair) && LEVELS[0].bold < LEVELS[1].bold && LEVELS[1].bold < LEVELS[2].bold,
      `Russia next spring: $${incomeOf(easy, RUSSIA)}, $${incomeOf(fair, RUSSIA)}, $${incomeOf(hard, RUSSIA)}`);
    const idle = turnOf(RUSSIA, 2); idle.gold[RUSSIA] = 3000; const busy = turnOf(RUSSIA, 0); busy.gold[RUSSIA] = 3000;
    check('an empire that plays by itself spends in spring, and keeps its money in the other seasons', !empireOrders(idle, RUSSIA, 0.5).some((o) => ['raise', 'ship', 'fort', 'bribe'].includes(o.t)) && empireOrders(busy, RUSSIA, 0.5).some((o) => o.t === 'raise') && EMPIRES.every((q) => ['easy', 'medium', 'hard'].includes(q.start)), `${empireOrders(busy, RUSSIA, 0.5).filter((o) => o.t === 'raise' || o.t === 'bribe').map((o) => o.t).join(', ')}`);
  }
  const before = g.arm[fr];
  give(g, { t: 'raise', at: fr, n: 10 });
  const moved = give(g, { t: 'march', from: fr, to: lc, n: 25 });
  check('robots march once a season: those just raised, and those that have marched, rest until the next', g.arm[fr] === before + 10 - 25 && g.idle[fr] === before - 25 && !moved.fought && g.arm[lc] === 45 && g.idle[lc] === 20 && /rested/.test(say(g, { t: 'march', from: lc, to: fr, n: 21 })) && say(g, { t: 'march', from: lc, to: fr, n: 20 }) === '', `${g.idle[fr]} of ${g.arm[fr]} rested in France, ${g.idle[lc]} of ${g.arm[lc]} in the Low Countries`);
  resolve(g, {});
  check('…and are rested when the next season begins', g.season === 1 && g.idle[lc] === g.arm[lc] && g.idle[fr] === g.arm[fr]);
  {
    // ---- a season is played by all the empires at once
    const lc2 = lc, sc = land('Scotland'), en = HOMES[ENGLAND], ru = HOMES[RUSSIA];
    const base = (year = 2) => { const q = newGame(3); q.year = year; q.season = 1; hold(q, lc2, FRANCE, 10); return rested(q); };
    // (what one orders waits: in one's view the robots have left, nothing is fought, and the game itself has not changed)
    const g0 = base(), before0 = JSON.stringify(g0);
    const { v, kept } = viewOf(g0, FRANCE, [{ t: 'march', from: fr, to: ge, n: 40 }, { t: 'march', from: fr, to: ge, n: 30 }, { t: 'spy', at: land('Tibet') }]);
    check('one\'s orders wait in one\'s view of the game: the robots sent have left their land there, what is bought is there, nothing is fought — and the game itself has not changed; an order that no longer holds is left out',
      JSON.stringify(g0) === before0 && kept.length === 2 && v.arm[fr] === 20 && v.idle[fr] === 20 && v.own[ge] === -1 && v.arm[ge] === g0.arm[ge] && v.plans.length === 1 && v.plans[0].n === 40 && v.turn === FRANCE && knows(v, FRANCE, land('Tibet')) === 2 && knows(g0, FRANCE, land('Tibet')) === 0 && v.gold[FRANCE] === g0.gold[FRANCE] - E.spy,
      `${kept.length} of 3 orders stand; ${v.arm[fr]} robots stay in France`);
    // (robots bound for a land of their own are there before it is attacked)
    const g1 = base(); g1.fort[lc2] = 0;
    const out1 = resolve(g1, { [FRANCE]: [{ t: 'march', from: fr, to: lc2, n: 50 }], [ENGLAND]: [{ t: 'sail', from: en, to: lc2, n: 40 }] });
    const landed = out1.events.find((q) => q.by === ENGLAND && q.r.fought);
    check('robots bound for a land of their own are there before it is attacked: the landing meets them all', !!landed && landed.r.d === 60 && landed.r.n === 40 && out1.events.some((q) => q.by === FRANCE && q.r.t === 'march' && !q.r.fought && q.r.n === 50), landed ? `40 land against ${landed.r.d}: ${landed.r.won ? 'taken' : 'held'}` : 'no landing');
    // (what one leaves behind is all that defends a land)
    const g2 = base(); hold(g2, ge, RUSSIA, 80); rested(g2);
    const out2 = resolve(g2, { [FRANCE]: [{ t: 'march', from: fr, to: lc2, n: 55 }], [RUSSIA]: [{ t: 'march', from: ge, to: fr, n: 80 }] });
    const raid = out2.events.find((q) => q.by === RUSSIA && q.r.fought);
    check('what one leaves behind is all that defends a land: the robots that marched away are not there when it is attacked', !!raid && raid.r.d === 5 && raid.r.to === fr, raid ? `80 against the ${raid.r.d} left in France: ${raid.r.won ? 'taken' : 'held'}` : 'no attack');
    // (two columns that march at each other meet on the border)
    const g3 = base(); hold(g3, ge, RUSSIA, 80); rested(g3);
    const out3 = resolve(g3, { [FRANCE]: [{ t: 'march', from: fr, to: ge, n: 50 }], [RUSSIA]: [{ t: 'march', from: ge, to: fr, n: 50 }] });
    const met = out3.events.find((q) => q.r.met), after = out3.events.filter((q) => q.r.fought && !q.r.met);
    check('two columns that march at each other meet on the border: one goes no further, what is left of the other attacks on', !!met && met.r.n === 50 && met.r.d === 50 && met.r.fell === 50 && met.r.left >= 1 && met.r.left < 50 && after.length === 1 && after[0].by === met.by && after[0].r.n === met.r.left && after[0].r.d === (met.by === FRANCE ? 30 : 10),
      met ? `${EMPIRES[met.by].short} has ${met.r.left} of 50 left, and attacks ${LANDS[after[0]?.r.to]?.name}` : 'no meeting');
    // (robots from several lands of one empire fight as one)
    const g4 = base(); hold(g4, lc2, FRANCE, 30); rested(g4);
    const out4 = resolve(g4, { [FRANCE]: [{ t: 'march', from: fr, to: ge, n: 30 }, { t: 'march', from: lc2, to: ge, n: 20 }, { t: 'march', from: fr, to: ge, n: 5 }] });
    const joint = out4.events.filter((q) => q.r.fought);
    check('the robots an empire sends to a land from several of its own fight as one battle', joint.length === 1 && joint[0].r.n === 55 && joint[0].r.parts.length === 2 && joint[0].r.parts[0].from === fr && joint[0].r.parts[0].n === 35 && g4.arm[fr] === 25 && g4.arm[lc2] === 10, joint.length ? `${joint[0].r.n} robots from ${joint[0].r.parts.length} lands` : 'no battle');
    // (of two empires that want the same land, the stronger is there first — the other turns back, in the first year)
    const g5 = base(1); g5.arm[sc] = 3;
    const sent5 = g5.ships[en], had5 = g5.arm[fr];
    const out5 = resolve(g5, { [FRANCE]: [{ t: 'sail', from: fr, to: sc, n: 12 }], [ENGLAND]: [{ t: 'sail', from: en, to: sc, n: 60 }] });
    const back = out5.events.find((q) => q.r.back);
    check('of two empires that want the same land, the stronger is there first; in the first year the other finds it taken, and comes home — galleons and all', g5.own[sc] === ENGLAND && !!back && back.by === FRANCE && back.r.n === 12 && g5.arm[fr] === had5 && g5.ships[fr] === E.home.ships && g5.ships[en] + g5.ships[sc] === sent5, back ? `France: ${back.r.n} robots home again` : 'nobody turned back');
    const g6 = base(2); g6.arm[sc] = 3;
    const out6 = resolve(g6, { [FRANCE]: [{ t: 'sail', from: fr, to: sc, n: 12 }], [ENGLAND]: [{ t: 'sail', from: en, to: sc, n: 60 }] });
    const second = out6.events.filter((q) => q.r.fought && q.r.to === sc);
    check('…the year after, it fights whoever got there first', second.length === 2 && second[0].by === ENGLAND && second[0].r.against === -1 && second[1].by === FRANCE && second[1].r.against === ENGLAND && second[1].r.d === second[0].r.left, second.map((q) => `${EMPIRES[q.by].short} ${q.r.n} against ${q.r.d}`).join(', then '));
    // (the same season, from the same orders, is the same on every page — in whatever order the empires are listed)
    const one = base(), two = base(), o1 = { [FRANCE]: [{ t: 'march', from: fr, to: ge, n: 50 }], [ENGLAND]: [{ t: 'sail', from: en, to: lc2, n: 30 }], [RUSSIA]: empireOrders(one, RUSSIA, 0.5) }, o2 = { [RUSSIA]: o1[RUSSIA], [ENGLAND]: o1[ENGLAND], [FRANCE]: o1[FRANCE] };
    resolve(one, o1); resolve(two, o2);
    check('the same orders give the same season on every page, in whatever order they came', JSON.stringify(one) === JSON.stringify(two) && roundOf(one) === 6);
    void ru;
  }
  // (the pathfinders cross what shuts a border to everybody else)
  const p = turnOf(AFRICA), et = land('Ethiopia');
  const shutOne = LANDS.findIndex((l, i) => l.shut.length && i !== et);
  hold(p, shutOne, AFRICA, 30);
  check('a border a range shuts lets nobody through — but the African robots, who know the passes', wayBetween(FRANCE, fr, sp) === '' && wayBetween(RUSSIA, fr, sp) === '' && wayBetween(AFRICA, fr, sp) === 'march' && say(p, { t: 'march', from: shutOne, to: LANDS[shutOne].shut[0], n: 5 }) === '', `${LANDS[shutOne].name} → ${LANDS[LANDS[shutOne].shut[0]].name}`);
}
{
  // ---- battles
  const cases = [[1, 1, 12, 8], [1.2, 1.3, 30, 20], [0.75, 1.75, 40, 12], [1, 1, 5, 9], [1.2, 1, 120, 90], [0.9, 1.6, 200, 100]];
  let worst = 0; const told = [];
  for (const [wa, wd, n, d] of cases) {
    const f = forecast(wa, wd, n, d), p = wa / (wa + wd);
    let won = 0, left = 0; const runs = 6000;
    let s = 12345 + n * 7 + d;
    const R = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let k = 0; k < runs; k++) { let a = n, b = d; while (a > 0 && b > 0) { if (R() < p) b--; else a--; } if (b === 0) { won++; left += a; } }
    worst = Math.max(worst, Math.abs(won / runs - f.win));
    told.push(`${n} against ${d}: ${Math.round(f.win * 100)} % said, ${Math.round((won / runs) * 100)} % fought`);
    if (won > 300 && f.win > 0.05) worst = Math.max(worst, Math.abs(left / won - f.left) / n);
  }
  check('a battle goes as its forecast says: robot against robot, one falls each round — the chances said are the chances fought, small battles and great', worst < 0.035, told.join(' · '));
  const g = turnOf(FRANCE), fr = land('France'), ge = land('Germany');
  g.arm[ge] = 15;
  const sure = forecast(attackOf(g, FRANCE, ge, 'march'), defenceOf(g, ge), 60, 15), r = give(g, { t: 'march', from: fr, to: ge, n: 60 });
  check('robots that beat who holds a land take it: it is theirs, and they rest there', sure.win > 0.99 && r.fought && r.won && g.own[ge] === FRANCE && g.arm[ge] === r.left && r.left === 60 - r.lost && r.fell === 15 && g.idle[ge] === 0 && landsOf(g, FRANCE) === 2, `${r.left} of 60 left, the 15 of its militia fallen`);
  const h = turnOf(FRANCE); h.arm[ge] = 150;
  const lost = give(h, { t: 'march', from: fr, to: ge, n: 20 });
  check('…and robots that are beaten are lost: the land stays whose it was, with those of its defenders that are left', lost.fought && !lost.won && lost.left === 0 && h.own[ge] === -1 && h.arm[ge] === 150 - lost.fell && h.arm[fr] === E.home.armies - 20, `${lost.fell} of its 150 fell`);
  const same = [1, 2, 3].map(() => { const q = turnOf(FRANCE); q.arm[ge] = 40; return JSON.stringify(give(q, { t: 'march', from: fr, to: ge, n: 50 })); });
  check('nothing is left to chance but the seed of the game: the same battle, on any page, ends the same', new Set(same).size === 1);
  // ---- what weighs on a battle
  const w = turnOf(FRANCE, 3), tib = land('Tibet'), sib = land('Yakutia'), amz = land('Amazonas'), alg = land('Algeria');
  const part = (parts, re) => (parts.find((q) => re.test(q[0])) || [0, 1])[1];
  check('ground helps who defends, a fort more; winter makes ice and mountains harder to take — but not for the Russian robots', defenceOf(w, land('Poland')) === 1 && Math.abs(defenceOf(w, tib) - TERRAIN[3].def) < 1e-9 && part(defenceParts({ ...w, fort: w.fort.map(() => 1) }, tib), /fort/) === E.fortified && part(attackParts(w, FRANCE, tib, 'march'), /winter/) === E.winter && part(attackParts(w, RUSSIA, tib, 'march'), /winter/) === 1 && part(attackParts({ ...w, season: 1 }, FRANCE, tib, 'march'), /winter/) === 1 && part(attackParts(w, FRANCE, sib, 'march'), /winter/) === E.winter,
    `mountains ×${TERRAIN[3].def}, a fort ×${E.fortified}, winter ×${E.winter}`);
  const ru = turnOf(RUSSIA); hold(ru, sib, RUSSIA, 10); const br = turnOf(BRAZIL); hold(br, amz, BRAZIL, 10);
  check('each empire has its way: the French attack, the Japanese defence, Russia on ice and in the forest, Brazil in the forest, Africa on plains and desert', attackOf(w, FRANCE, ge, 'march') === 1.2 && attackOf(w, RUSSIA, ge, 'march') === 0.9 && defenceOf(turnOf(JAPAN), HOMES[JAPAN]) > defenceOf(turnOf(FRANCE), HOMES[FRANCE]) * 0.99 && defenceOf(ru, sib) > TERRAIN[LANDS[sib].ground].def * 1.4 && attackOf(br, BRAZIL, amz, 'march') > 1.15 && defenceOf(br, amz) > TERRAIN[1].def * 1.15 && attackOf(turnOf(AFRICA), AFRICA, alg, 'march') > 1.15,
    `France ×${attackOf(w, FRANCE, ge, 'march')} on the plain, Russia ×${attackOf(w, RUSSIA, ge, 'march')}; a Russian robot in ${LANDS[sib].name} ×${defenceOf(ru, sib).toFixed(2)}`);
}
{
  // ---- galleons
  const g = turnOf(FRANCE), fr = land('France'), mo = land('Morocco'), po = land('Poland'), sw = land('Switzerland'), ic = land('Iceland');
  g.arm[mo] = 4; g.ships[mo] = 6;
  check('galleons sail from a coast to a coast, and carry a robot each — two for the English and the Japanese', /coast/.test(say(g, { t: 'sail', from: fr, to: sw, n: 5 })) && /galleons/.test(say(g, { t: 'sail', from: fr, to: mo, n: 26 })) && say(g, { t: 'sail', from: fr, to: mo, n: 25 }) === '' && say(turnOf(ENGLAND), { t: 'sail', from: HOMES[ENGLAND], to: ic, n: 70 }) === '' && /galleons/.test(say(turnOf(RUSSIA), { t: 'sail', from: HOMES[RUSSIA], to: ic, n: 1 })) && wayBetween(FRANCE, fr, mo) === '',
    `France: 25 galleons for 25 robots; England: 35 for 70; Moscow has no coast`);
  check('a landing is worth three quarters of a march — but the English land as well as they march', Math.abs(attackOf(g, FRANCE, mo, 'sail') / attackOf(g, FRANCE, mo, 'march') - E.landing) < 1e-9 && attackOf(g, ENGLAND, mo, 'sail') === attackOf(g, ENGLAND, mo, 'march'));
  const r = give(g, { t: 'sail', from: fr, to: mo, n: 25 });
  check('robots that land and win hold the shore: their galleons lie in its harbour, with those that were taken there', r.fought && r.won && r.boats === 25 && r.taken === 6 && g.own[mo] === FRANCE && g.ships[mo] === 31 && g.ships[fr] === 0 && g.arm[fr] === E.home.armies - 25 && g.docked[mo] === 0, `${r.left} robots hold Morocco, 31 galleons in its harbour`);
  const h = turnOf(FRANCE); h.arm[mo] = 400;
  const back = give(h, { t: 'sail', from: fr, to: mo, n: 20 });
  check('…and when the landing fails, the galleons come home without them — galleons fight nobody, and are never sunk', back.fought && !back.won && h.ships[fr] === E.home.ships && h.docked[fr] === E.home.ships - 20 && h.arm[fr] === E.home.armies - 20, `${h.ships[fr]} galleons at home, ${h.docked[fr]} of them rested`);
  const f = turnOf(FRANCE); hold(f, mo, FRANCE, 5, 0); hold(f, sw, FRANCE, 5, 0);
  const fleet = give(f, { t: 'fleet', from: fr, to: mo, n: 10 });
  check('galleons may sail alone, to a harbour of one\'s own — never to somebody else\'s', fleet.t === 'fleet' && f.ships[mo] === 10 && f.ships[fr] === 15 && f.docked[mo] === 0 && /your own/.test(say(f, { t: 'fleet', from: fr, to: ic, n: 5 })) && /rested/.test(say(f, { t: 'fleet', from: fr, to: mo, n: 16 })) && /coast/.test(say(f, { t: 'fleet', from: fr, to: sw, n: 1 })) && /your own/.test(say(f, { t: 'fleet', from: fr, to: po, n: 1 })));
}
{
  // ---- the first year, spies, the end
  const y1 = turnOf(FRANCE, 1, 1), fr = land('France'), en = land('England'), ge = land('Germany');
  check('in the first year the empires leave each other alone: one takes what is nobody\'s — the year after, anything', /leave each other alone/.test(say(y1, { t: 'sail', from: fr, to: en, n: 10 })) && say(y1, { t: 'march', from: fr, to: ge, n: 10 }) === '' && say(turnOf(FRANCE, 1, 2), { t: 'sail', from: fr, to: en, n: 10 }) === '' && E.truce === 1);
  const g = turnOf(FRANCE), far = land('Tibet');
  const k0 = [knows(g, FRANCE, fr), knows(g, FRANCE, ge), knows(g, FRANCE, far)];
  give(g, { t: 'spy', at: far });
  const spied = knows(g, FRANCE, far), paid = 800 - g.gold[FRANCE];
  for (let k = 0; k < 4; k++) resolve(g, {}); // (a year on: spring has come again)
  check('one knows one\'s own lands, guesses at those beside them, and nothing of the rest — a spy counts a land\'s robots until spring; the African spies cost nothing', k0.join() === '2,1,0' && spied === 2 && paid === E.spy && knows(g, FRANCE, far) === 0 && costOf(turnOf(AFRICA), { t: 'spy', at: far }) === 0 && /already/.test(say((() => { const q = turnOf(FRANCE); give(q, { t: 'spy', at: far }); return q; })(), { t: 'spy', at: far })),
    `a spy: $${paid}`);
  check('what one guesses is a word, and the word says between how many and how many', [3, 15, 16, 40, 41, 100, 101, 400].every((n) => { const [lo, hi] = between(n); return n >= lo && n <= hi && roughly(lo) === roughly(n) && roughly(Math.min(hi, 100000)) === roughly(n); }) && roughly(3) !== roughly(30) && roughly(30) !== roughly(90) && roughly(90) !== roughly(300), [3, 30, 90, 300].map((n) => `${n}: ${roughly(n)}`).join(', '));
  // (an empire's last land; the land that wins)
  const end = turnOf(FRANCE); hold(end, land('Low Countries'), FRANCE, 300); end.arm[HOMES[ENGLAND]] = 1; end.fort[HOMES[ENGLAND]] = 0;
  hold(end, land('Scotland'), FRANCE, 300);
  const fall = give(end, { t: 'march', from: land('Scotland'), to: HOMES[ENGLAND], n: 300 });
  const fell = newGame(3); fell.year = 2; hold(fell, land('Scotland'), FRANCE, 300); fell.arm[HOMES[ENGLAND]] = 1; fell.fort[HOMES[ENGLAND]] = 0; rested(fell);
  const gone = resolve(fell, { [FRANCE]: [{ t: 'march', from: land('Scotland'), to: HOMES[ENGLAND], n: 300 }], [ENGLAND]: [] }), goldThen = fell.gold[ENGLAND];
  resolve(fell, { [ENGLAND]: [{ t: 'spy', at: land('Tibet') }] });
  check('an empire whose last land is taken is no more: its orders count for nothing after', fall.won && fall.fallen === ENGLAND && !end.alive[ENGLAND] && gone.events.some((q) => q.r.fallen === ENGLAND) && !fell.alive[ENGLAND] && fell.gold[ENGLAND] === goldThen, 'France takes London');
  const win = turnOf(FRANCE); let n = 1;
  for (let i = 0; i < N && n < E.win - 1; i++) if (win.own[i] < 0 && i !== ge) { hold(win, i, FRANCE, 5); n++; }
  win.arm[ge] = 1;
  const last = give(win, { t: 'march', from: fr, to: ge, n: 60 });
  check('whoever holds 66 lands — more than half the world — has won; nothing may be ordered after', last.won && landsOf(win, FRANCE) === E.win && win.winner === FRANCE && /over/.test(say(win, { t: 'raise', at: fr, n: 10 })) && resolve(win, { [FRANCE]: [{ t: 'raise', at: fr, n: 10 }] }).events.length === 0 && E.win === 66);
}
{
  // ---- empires that play by themselves
  const t0 = Date.now();
  const run = (seed, bold = 0.5) => { const g = newGame(seed); let bad = 0, orders = 0, guard = 0; while (g.winner < 0 && guard++ < 400) { const lists = {}; for (const e of g.playing) if (g.alive[e]) { lists[e] = empireOrders(g, e, bold); orders += lists[e].length; bad += lists[e].length - viewOf(g, e, lists[e]).kept.length; } resolve(g, lists); } return { g, bad, orders }; };
  const a = run(11), b = run(11), c = run(12), ms = Date.now() - t0;
  check('empires that play by themselves give only orders that may be given, and finish a game: one of them takes the world', a.bad === 0 && c.bad === 0 && a.g.winner >= 0 && c.g.winner >= 0 && a.g.year <= E.years && landsOf(a.g, a.g.winner) >= E.win, `${EMPIRES[a.g.winner].name} in the year ${a.g.year} (${a.orders} orders), ${EMPIRES[c.g.winner].name} in the year ${c.g.year}`);
  check('…the same game on every page: the same orders, the same world', JSON.stringify(a.g) === JSON.stringify(b.g) && sumOf(a.g) === sumOf(b.g) && a.orders === b.orders);
  check('…quickly: a whole game in a few seconds at the most', ms < 30000, `${ms} ms for three games`);
  const firsts = newGame(21); const seen = new Set();
  for (let k = 0; k < 12; k++) for (const list of Object.values(season(firsts).lists)) for (const o of list) seen.add(o.t);
  check('they raise robots, march, and take to the sea', ['raise', 'march', 'sail'].every((t) => seen.has(t)) && EMPIRES.every((_, e) => landsOf(firsts, e) >= 1 || !firsts.alive[e]), `in three years: ${[...seen].join(', ')}; ${EMPIRES.map((q, e) => `${q.short} ${landsOf(firsts, e)}`).join(', ')}`);
  // (the player of the checks: bold, against empires that never attack — what the board of scores is checked with)
  const solo = (() => { const g = newGame(5); let guard = 0; while (g.winner < 0 && guard++ < 400) season(g, (e) => (e === E.auto ? 1 : -3)); return g; })();
  const seasons = (solo.year - 1) * 4 + solo.season + 1, B = SERVER.empire;
  check('against empires that never attack, a bold one takes the world — in a number of seasons its board accepts', solo.winner === E.auto && !!B && seasons >= B.min && seasons <= B.max, `${EMPIRES[E.auto].name}: ${seasons} seasons`);
  check('its board keeps the seasons a conquest took, the fewer the better; its switch is off as it is delivered', !!B && B.order === 'asc' && B.release === 'empire' && B.min >= 8 && B.max >= 200 && B.length >= 30000 && NAMES.empire === E.name && RELEASE.empire === false, B ? `between ${B.min} and ${B.max} seasons` : 'no board');
  // ---- a conquest that is kept
  const kept = newGame(9);
  for (let k = 0; k < 6; k++) season(kept);
  const back = JSON.parse(JSON.stringify(kept)), on = copyGame(kept);
  for (let k = 0; k < 4; k++) { season(back); season(on); }
  check('a conquest kept as words and read again plays on exactly as it would have', sumOf(back) === sumOf(on) && back.count === on.count && JSON.stringify(back.own) === JSON.stringify(on.own), `${roundOf(back)} seasons played on each`);
}
{
  // ---- at a table
  const orders = [{ t: 'raise', at: 39, n: 10 }, { t: 'raise', at: 129, n: 250 }, { t: 'ship', at: 39, n: 5 }, { t: 'fort', at: 7 }, { t: 'spy', at: 100 }, { t: 'march', from: 39, to: 41, n: 60 }, { t: 'sail', from: 0, to: 129, n: 999 }, { t: 'fleet', from: 39, to: 60, n: 12 }, { t: 'fleet', from: 0, to: 129, n: 1 }, { t: 'bribe', at: 77 }];
  check('an order goes into two numbers the relay carries, and comes back as it was', orders.every((o) => { const [c, n] = pack(o); return Number.isInteger(c) && Number.isInteger(n) && c >= 0 && c < 1e7 && n < 1e7 && JSON.stringify(unpack(c, n, N)) === JSON.stringify(o); }) && unpack(7, 0, N) === null && unpack(16 * 200, 1, N) === null && unpack(15, 1, N) === null, `${orders.length} orders`);
  // two pages, France and England, through a line that loses one message in five and delays the rest
  let s = 99; const R = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const mask = (1 << FRANCE) | (1 << ENGLAND), start = 1000;
  const pages = [FRANCE, ENGLAND].map((e) => ({ e, t: newTable({ rules, seed: 5, me: e, mask, startAt: start }), at: 0, said: 0, told: 0, round: -1 }));
  const wire = []; let sent = 0, dropped = 0, given = 0, alike = 0, apart = 0; const compared = new Set();
  for (let now = start; now < start + 900 && Math.min(...pages.map((p) => roundOf(p.t.g))) < 14; now += 0.1) {
    for (let i = wire.length - 1; i >= 0; i--) { const m = wire[i]; if (m.at > now) continue; wire.splice(i, 1); if (m.kind === 'thing') m.to.t.heard(m.d, now); else m.to.t.told(m.e, m.d[0], m.d[1], now); }
    for (const p of pages) {
      const t = p.t, g = t.g, other = pages.find((q) => q !== p);
      if (g.winner < 0 && !t.out && !t.ready && g.alive[p.e]) {
        // (each thinks a moment, gives the orders an empire would give itself, and says OK)
        if (p.round !== roundOf(g)) { p.round = roundOf(g); p.at = now + 0.6 + R() * 2.5; }
        if (now >= p.at) { for (const o of empireOrders(g, p.e, 0.6)) if (t.order(o, now)) given++; t.done(now); }
      }
      t.step(now);
      t.events.length = 0;
      if (now - p.said >= 0.26) { const m = t.take(now); if (m) { p.said = now; sent++; if (R() < 0.2) dropped++; else wire.push({ to: other, kind: 'thing', d: m, e: p.e, at: now + 0.05 + R() * 0.6 }); } }
      if (now - p.told >= 0.33) { p.told = now; wire.push({ to: other, kind: 'tell', d: t.tell(), e: p.e, at: now + 0.05 + R() * 0.3 }); }
    }
    // (wherever both have been, the two worlds add up the same)
    const [x, y] = pages.map((p) => p.t);
    for (const [r, sum] of x.sums) { if (compared.has(r)) continue; const o = y.sums.get(r); if (o === undefined) continue; compared.add(r); if (o === sum) alike++; else apart++; }
  }
  const [fr, en] = pages.map((p) => p.t);
  check('two pages at one table, through a line that loses one message in five and delays the rest: each gives its orders, says OK, and the season is played on both — one world, wherever both have been; nobody is dropped', apart === 0 && alike >= 14 && !fr.out && !en.out && fr.seats[ENGLAND].human && !fr.seats[ENGLAND].gone && !en.seats[FRANCE].gone && Math.abs(roundOf(fr.g) - roundOf(en.g)) <= 1 && fr.g.year >= 4 && given > 20 && dropped > 3,
    `${given} orders given, ${sent} messages of which ${dropped} lost; the worlds alike at the beginning of ${alike} seasons, year ${fr.g.year}`);
  const two = newTable({ rules, seed: 5, me: FRANCE, mask, startAt: start });
  two.step(start + 1);
  check('a season is timed when several play: three minutes from the moment it began', two.humans() === 2 && two.remaining(start + 1) <= TABLE.limit && two.remaining(start + 1) > TABLE.limit - 5 && two.remaining(start + 61) < TABLE.limit - 55 && two.waiting().join() === `${FRANCE},${ENGLAND}`, `${Math.round(two.remaining(start + 1))} s left`);
  // (who says nothing in time has the season played by the game; after two, the empire with it)
  const late = newTable({ rules, seed: 5, me: FRANCE, mask, startAt: start });
  for (let now = start; now < start + 2 * (TABLE.limit + TABLE.grace) + 30; now += 1) { if (!late.ready && !late.out && roundOf(late.g) < 2) { late.order({ t: 'spy', at: land('Tibet') }, now); late.done(now); } late.step(now); }
  check('whoever says nothing in time has the season played by the game — and, after two in a row, the empire with it', roundOf(late.g) >= 2 && late.seats[ENGLAND].gone && late.events.filter((q) => q.missed === ENGLAND).length === 2 && late.events.some((q) => q.gone === ENGLAND && q.why === 'away') && !late.out && late.remaining(start + 500) === Infinity, `season ${roundOf(late.g)}; England ${late.seats[ENGLAND].gone ? 'is the game\'s' : 'still waited for'}`);
  const alone = newTable({ rules, seed: 5, me: FRANCE, mask: 1 << FRANCE, startAt: start });
  alone.step(start + 1);
  const home = HOMES[FRANCE], had = alone.g.arm[home], gold = alone.g.gold[FRANCE];
  const bought = alone.order({ t: 'raise', at: home, n: 10 }, start + 2), sent1 = alone.order({ t: 'march', from: home, to: land('Germany'), n: 40 }, start + 2), sent2 = alone.order({ t: 'march', from: home, to: land('Germany'), n: 5 }, start + 2);
  const seenThen = [alone.v.arm[home], alone.v.gold[FRANCE], alone.g.arm[home], alone.g.gold[FRANCE], alone.mine.length, alone.v.plans[0].n];
  alone.cancel(0);
  const afterCancel = [alone.v.arm[home], alone.v.gold[FRANCE], alone.mine.length];
  alone.step(start + 3);
  const waits = roundOf(alone.g) === 0 && alone.take() === null;
  alone.done(start + 4); alone.step(start + 4);
  check('alone, nothing is timed and nothing is told: what one orders is in one\'s view of the game alone — and may be taken back —, and the season is played, by all the empires at once, as one says OK',
    alone.remaining(start + 2) === Infinity && alone.humans() === 1 && !!bought && !!sent1 && sent1.planned && !!sent2 && seenThen.join() === [had + 10 - 45, gold - 10 * EMPIRES[FRANCE].army, had, gold, 2, 45].join() && afterCancel.join() === [had - 45, gold, 1].join() && waits && roundOf(alone.g) === 1 && !alone.ready && alone.mine.length === 0 && alone.events.some((q) => q.season === 1) && alone.events.some((q) => q.by === FRANCE && q.r.fought && q.r.n === 45),
    `seen ${seenThen.join(', ')}; after the season: ${alone.g.arm[home]} robots in France, Germany ${alone.g.own[land('Germany')] === FRANCE ? 'taken' : 'held'}`);
}
done();
