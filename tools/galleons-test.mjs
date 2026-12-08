// Checks of the galleons (src/extras/galleons.js), without a browser: their rules
// (src/world/zones/games/galleons/rules.js). How a ship answers its sails and its rudder, and what stops it; what a
// broadside is — the same balls on every page —, where they fall, what they strike; the fleet's round of the open
// sea, told by the clock; the anchorage and its boards on the pier; the sea that is theirs — and the bay that is not;
// what travels, there and back; and how many broadsides a hull takes.
// usage: node tools/galleons-test.mjs
import { SHIP, FLEET, BERTHS, ROUTE, SEA, REEFS, KIND, BOARD_YAW, QUAY_ROW, reefAt, rockAt, inReef, Way, newShip, sail, hullPoints, broadside, fly, fall, layFor, strikes, fleetAt, fleetWay, packShip, readShip, packCrew, readCrew, OP } from '../src/world/zones/games/galleons/rules.js';
import { GALLEON, DECKS, STAIRS, THINGS, CLIMB, PACE, floorAt, breadth, aboard, sideAt, sheer, section, wales, tAt, zAt } from '../src/world/zones/games/galleons/plan.js';
import { PIER, pierToWorld, ISLAND } from '../src/world/layout/layout.js';
import { THING_FAR } from '../server/protocol.js';
import { LAVA, CONE } from '../src/world/zones/games/lava/rules.js';

const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };
const open = () => true;
const run = (s, secs, sails, rudder, free = open) => { let bumps = 0; for (let t = 0; t < secs - 1e-9; t += 0.05) if (sail(s, 0.05, sails, rudder, free)) bumps++; return bumps; };

// ---------------------------------------------------------------- sailing
{
  const s = newShip(0, 0, 0);
  run(s, 4, 0, 0);
  const still = s.v === 0 && s.z === 0;
  const speeds = [1, 2, 3].map((n) => { const k = newShip(0, 0, 0); run(k, 30, n, 0); return +k.v.toFixed(2); });
  const k = newShip(0, 0, 0); run(k, 2, 3, 0);
  const early = k.v;
  run(k, 28, 3, 0); const far = k.z; run(k, 30, 0, 0);
  check('a ship with no sail set lies where it is; with more sail it goes faster — a third, two thirds, all of it —, gathering way little by little; the sail taken in, it loses its way', still && speeds.join() === SHIP.speeds.slice(1).join() && early > 1 && early < 4 && far > 200 && Math.abs(k.v) < 0.01 && Math.abs(k.x) < 1e-6, { speeds, afterTwoSeconds: +early.toFixed(1) });
  const a = newShip(0, 0, 0), b = newShip(0, 0, 0), c = newShip(0, 0, 0);
  run(a, 20, 3, 0); run(a, 6, 3, 1); run(b, 6, 0, 1); run(c, 20, 3, 0); run(c, 6, 3, -1);
  check('the rudder turns it — one way or the other —, and the more way it has the better it answers: lying still it only swings slowly', a.heading > 1.8 && c.heading < -1.8 && Math.abs(a.heading + c.heading) < 1e-6 && b.heading > 0.3 && b.heading < a.heading * 0.4 && Math.abs(a.heel) > 0.05, { atFullSail: +a.heading.toFixed(2), lyingStill: +b.heading.toFixed(2), heel: +a.heel.toFixed(2) });
  const pts = hullPoints(10, 20, Math.PI / 2);
  check('a hull is asked for water under its middle, its bow, its stern and both its sides', pts.length === 5 && Math.abs(pts[1][0] - (10 + SHIP.length / 2 - 1.5)) < 1e-6 && Math.abs(pts[2][0] - (10 - SHIP.length / 2 + 1.5)) < 1e-6 && Math.abs(Math.abs(pts[3][1] - 20) - (SHIP.beam / 2 - 0.4)) < 1e-6 && Math.abs(pts[1][1] - 20) < 1e-6);
  // a bank across its way, 60 m ahead
  const g = newShip(0, 0, 0), bank = (x, z) => z < 60;
  const bumps = run(g, 30, 3, 0, bank), bow = g.z + SHIP.length / 2 - 1.5;
  check('what has no water for it stops it short — its bow never goes there —, with a bump, and it loses its way', bumps >= 1 && bow < 60 && bow > 52 && Math.abs(g.v) < SHIP.speeds[1], { bumps, bow: +bow.toFixed(1) });
  run(g, 14, 1, 1, bank);
  const turned = g.heading;
  run(g, 20, 2, 0, bank);
  check('…and it gets off: the rudder over, a little sail, and it sails away from the bank', turned > 0.8 && Math.hypot(g.x, g.z - 46) > 30 && hullPoints(g.x, g.z, g.heading).every(([x, z]) => bank(x, z)), { heading: +turned.toFixed(2), at: [Math.round(g.x), Math.round(g.z)] });
}

// ---------------------------------------------------------------- the guns
{
  const B = broadside(100, 50, 0, 1, 0.2, 777), again = broadside(100, 50, 0, 1, 0.2, 777), other = broadside(100, 50, 0, 1, 0.2, 778), port = broadside(100, 50, 0, -1, 0.2, 777);
  check('a broadside is six balls, one from each gun of that side, thrown across the keel and up — the same on every page that is told of it, others for another',
    B.length === SHIP.guns && JSON.stringify(B) === JSON.stringify(again) && JSON.stringify(B) !== JSON.stringify(other) && B.every((b) => b.vx > 30 && Math.abs(b.vz) < 6 && b.vy > 4 && b.x > 100 + SHIP.beam / 2) && port.every((b) => b.vx < -30 && b.x < 100 - SHIP.beam / 2)
    && Math.abs(B[SHIP.guns - 1].z - B[0].z - 2.55 * (SHIP.guns - 1)) < 1e-6, { first: [B[0].x, B[0].y, B[0].z].map((n) => +n.toFixed(1)) });
  // where they fall
  const lands = (up) => broadside(0, 0, 0, 1, up, 5).map((b) => { const x0 = b.x; while (fly(b, 0.02)); return b.x - x0; });
  const near = lands(SHIP.aim[0]), far = lands(SHIP.aim[1]), mid = lands(0.2), [said, secs] = fall(0.2);
  check('laid low they fall thirty-odd metres off, laid high a hundred and forty; where the marks say, give or take what one gun differs from the next', Math.max(...near) < 48 && Math.min(...near) > 26 && Math.min(...far) > 120 && Math.max(...far) < 165 && mid.every((d) => Math.abs(d - said) < said * 0.16) && secs > 1.5 && secs < 2.5,
    { low: Math.round(near[0]), high: Math.round(far[0]), marks: Math.round(said), fall: mid.map(Math.round) });
  check('…and the guns are laid for how far one looks', [30, 60, 100, 140].every((d) => Math.abs(fall(layFor(d))[0] - Math.max(fall(SHIP.aim[0])[0], Math.min(fall(SHIP.aim[1])[0], d))) < 1.5), [30, 60, 100, 140].map((d) => +layFor(d).toFixed(3)));
  // what they strike
  const hitsOn = (tx, tz, heading, up, seed = 9) => { let n = 0; for (const b of broadside(0, 0, 0, 1, up, seed)) { let hit = false; while (!hit && fly(b, 0.03)) hit = b.t > 0.12 && strikes(b, 0.03, tx, tz, heading); if (hit) n++; } return n; };
  const abeam = hitsOn(60, 0, 0, layFor(56)), short = hitsOn(110, 0, 0, layFor(56)), wide = hitsOn(60, 40, 0, layFor(56)), over = hitsOn(40, 0, 0, layFor(120)), endOn = hitsOn(60, 0, Math.PI / 2, layFor(52));
  check('a ship lying abeam where the marks are is struck by most of a broadside; one further off, or to one side, by none; balls laid for far away fly over one that is near; a ship end on is a small mark',
    abeam >= 4 && short === 0 && wide === 0 && over === 0 && endOn >= 1 && endOn < abeam, { abeam, short, wide, over, endOn });
  const own = broadside(0, 0, 0, 1, 0.1, 3).filter((b) => { fly(b, 0.03); return strikes(b, 0.03, 0, 0, 0); }).length;
  check('no gun strikes the hull it is fired from', own === 0);
  // how much a hull takes
  let hull = SHIP.hull, n = 0;
  for (let seed = 1; hull > 0 && seed < 60; seed++, n++) hull -= hitsOn(60, 0, 0, layFor(56), seed) * SHIP.harm;
  check('a hull takes three or four full broadsides laid true — a fight is not one shot, nor twenty', n >= 3 && n <= 5, { broadsides: n, aBall: SHIP.harm, aHull: SHIP.hull });
}

// ---------------------------------------------------------------- the fleet, the berths
{
  const W = fleetWay(), lap = W.length / FLEET.speed;
  let jump = 0, turn = 0, apart = 1e9;
  for (let t = 0; t < lap * 1.2; t += 0.25) {
    const a = fleetAt(0, t), b = fleetAt(0, t + 0.25), c = fleetAt(1, t);
    jump = Math.max(jump, Math.hypot(b[0] - a[0], b[1] - a[1]));
    turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(b[2] - a[2]), Math.cos(b[2] - a[2]))));
    apart = Math.min(apart, Math.hypot(c[0] - a[0], c[1] - a[1]));
  }
  // (the round never comes back on itself: no two stretches of it, far apart along it, lie within two beams of each other)
  let close = 1e9;
  for (let s = 0; s < W.length; s += 3) for (let u = s + 60; u < W.length - 60 + s && u < W.length; u += 3) { const p = W.at(s), q = W.at(u); close = Math.min(close, Math.hypot(p[0] - q[0], p[1] - q[1])); }
  const a0 = fleetAt(0, 1000), a1 = fleetAt(0, 1000 + lap), ahead = fleetAt(0, 1000.5);
  check('the fleet is where the clock says: each sails its round of the open sea without a jump or a sudden turn, looking where it goes, and is back where it was a lap later; the round never crosses itself — where two stretches of it run side by side, two ships pass with room —, and the two keep half of it between them',
    jump < FLEET.speed * 0.25 * 1.35 && turn < 0.14 && Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) < 0.5 && Math.abs(Math.atan2(Math.sin(Math.atan2(ahead[0] - a0[0], ahead[1] - a0[1]) - a0[2]), 1)) < 0.2 && close > SHIP.beam * 2 && apart > SHIP.beam * 2,
    { round: Math.round(W.length), lap: Math.round(lap), mostInAQuarterSecond: +jump.toFixed(2), sharpestTurn: +turn.toFixed(3), nearestItComesToItself: Math.round(close), apart: Math.round(apart) });
  // (the sea of the great ships: the open water east of the bay — the round, the anchorage and a hull's length round
  // each are inside it; the pier, the island, the volcano and everything of the bay are well outside)
  const c6 = Math.cos(PIER.heading), s6 = Math.sin(PIER.heading), atSea = (x, z, room = 0) => x >= SEA.x[0] + room && x <= SEA.x[1] - room && z >= SEA.z[0] + room && z <= SEA.z[1] - room;
  let worst = '';
  for (let s = 0; s < W.length; s += 2) { const [x, z, h] = W.at(s); if (!hullPoints(x, z, h).every(([px, pz]) => atSea(px, pz, 2))) worst = `the round leaves the sea at ${Math.round(x)}, ${Math.round(z)}`; }
  const bay = [[pierToWorld(PIER.length, 0), 'the end of the pier'], [[ISLAND.x, ISLAND.z], 'the island'], [[LAVA.at.x, LAVA.at.z], 'the volcano']].map(([[x, z], what]) => ({ what, x, z, far: Math.round(SEA.x[0] - x - (what === 'the volcano' ? CONE.foot : 0)) }));
  check('their sea is the open water east of the bay: the round of the fleet is inside it, a hull and all — and the pier, the island and the volcano are a long way west of where it begins', worst === '' && ROUTE.length >= 12 && bay.every((o) => o.far > 80), worst || bay.map((o) => `${o.what}: ${o.far} m`).join(' · '));
  // (how large it is: it ended at the edge of the map at first, and the owner found it small. What bounds it is
  // how far the relay hands a ship's word on: who stands at the boards on the pier is to hear of every ship that is out)
  const corners = [[SEA.x[0], SEA.z[0]], [SEA.x[0], SEA.z[1]], [SEA.x[1], SEA.z[0]], [SEA.x[1], SEA.z[1]]], reach = Math.max(...corners.flatMap(([x, z]) => BERTHS.map((b) => Math.hypot(x - b.quay[0], z - b.quay[1]))));
  check('that sea is three hundred metres by five hundred and seventy — a hundred metres further east than the map of the world goes —, and all of it is within the reach of a great ship\'s word from the boards on the pier', SEA.x[1] - SEA.x[0] >= 300 && SEA.z[1] - SEA.z[0] >= 560 && SEA.x[1] >= 610 && reach < THING_FAR[KIND] - 2, { wide: SEA.x[1] - SEA.x[0], long: SEA.z[1] - SEA.z[0], farthestFromTheBoards: Math.round(reach), theRelayHandsOn: THING_FAR[KIND] });
  // the reefs
  const toRound = REEFS.map(([x, z, r]) => { let d = 1e9; for (let s = 0; s < W.length; s += 2) { const [px, pz] = W.at(s); d = Math.min(d, Math.hypot(px - x, pz - z)); } return Math.round(d - r); });
  const toBerth = REEFS.map(([x, z, r]) => Math.round(Math.min(...BERTHS.map((b) => Math.hypot(b.x - x, b.z - z))) - r)), reefsApart = Math.min(...REEFS.flatMap((a, i) => REEFS.slice(i + 1).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) - a[2] - b[2])));
  const lanes = BERTHS.every((b) => { for (let d = 0; d < 110; d += 2) if (reefAt(b.x + Math.sin(b.heading) * d, b.z + Math.cos(b.heading) * d, SHIP.beam)) return false; return true; });
  check('five reefs stand out of it, each inside it with room to sail round, clear of the anchorage, of the way out of each berth and of the round of the fleet — the largest in the middle of that round —, and far from one another',
    REEFS.length === 5 && REEFS.every(([x, z, r, h]) => atSea(x, z, r + SHIP.length) && r >= 10 && h >= 6) && toRound.every((d) => d > SHIP.length) && toBerth.every((d) => d > SHIP.length * 2) && lanes && reefsApart > 100 && REEFS[0][2] === Math.max(...REEFS.map((r) => r[2])) && toRound[0] === Math.min(...toRound),
    { fromTheRound: toRound, fromABerth: toBerth, nearestTwo: Math.round(reefsApart) });
  // (a hull finds no water on one: it is stopped, and sails round)
  const [rx, rz, rr, rh] = REEFS[0], water = (x, z) => !reefAt(x, z), runAt = newShip(rx, rz - 90, 0), hits = run(runAt, 30, 2, 0, water), bowAt = runAt.z + SHIP.length / 2 - 1.5;
  run(runAt, 16, 1, 1, water); run(runAt, 40, 2, 0, water);
  check('a hull finds no water on a reef: who sails at one is stopped short of its rock, with a bump — and gets off, the rudder over, and sails on', hits >= 1 && bowAt < rz - rr + 0.01 && bowAt > rz - rr - 8 && Math.hypot(runAt.x - rx, runAt.z - rz) > rr + 30 && hullPoints(runAt.x, runAt.z, runAt.heading).every(([x, z]) => water(x, z)), { bumps: hits, bowStopped: +(rz - bowAt).toFixed(1), reef: rr });
  // (a ball stops in its rock: who lies behind it is sheltered)
  const fireAt = (tx, tz, from, seed = 9) => { const far = Math.hypot(tx - from[0], tz - from[1]), heading = Math.atan2(tx - from[0], tz - from[1]) - Math.PI / 2; let struck = 0, stopped = 0; for (const b of broadside(from[0], from[1], heading, 1, layFor(far - SHIP.beam / 2), seed)) { let done = false; while (!done && fly(b, 0.03)) { if (inReef(b, 0.03)) { stopped++; done = true; } else if (b.t > 0.12 && strikes(b, 0.03, tx, tz, heading)) { struck++; done = true; } } } return { struck, stopped }; };
  const inOpen = fireAt(rx + 150, rz + 60, [rx + 150, rz], 4), sheltered = fireAt(rx, rz + 34, [rx, rz - 34], 4), dome = [rockAt(rx, rz), rockAt(rx + rr * 0.4, rz), rockAt(rx + rr, rz)];
  check('a ball that meets the rock of a reef stops there: a broadside that strikes a ship lying in the open strikes nothing of one lying behind a reef — every ball of it ends in the rock',
    inOpen.struck >= 4 && inOpen.stopped === 0 && sheltered.struck === 0 && sheltered.stopped === SHIP.guns && dome[0] === rh && dome[1] > rh * 0.6 && dome[2] === 0, { inTheOpen: inOpen, behindTheReef: sheltered, rock: dome.map((v) => +v.toFixed(1)) });
  const gaps = BERTHS.flatMap((a, i) => BERTHS.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.z - b.z)));
  // (a ship at anchor: inside the sea, clear of the next and of the fleet's round; sailing straight ahead from it, a
  // hundred metres of sea and nothing in the way — not another ship at anchor)
  const off = Math.min(...BERTHS.map((b) => { let d = 1e9; for (let s = 0; s < W.length; s += 2) { const [x, z] = W.at(s); d = Math.min(d, Math.hypot(x - b.x, z - b.z)); } return d; }));
  const clearOut = BERTHS.every((b) => { for (let d = 0; d < 100; d += 2) { const x = b.x + Math.sin(b.heading) * d, z = b.z + Math.cos(b.heading) * d; if (!hullPoints(x, z, b.heading).every(([px, pz]) => atSea(px, pz))) return false; if (BERTHS.some((o) => o !== b && Math.hypot(o.x - x, o.z - z) < SHIP.reach * 2)) return false; } return true; });
  // (its board: on the deck of the head of the pier, by the rail of the far end, a step or two from the next — the four in the stretch of rail that is in
  // sight of who walks up the deck: beyond the small machine at the rail (8.1 m across the pier), short of the board of scores of the booth (15.7), before the rail
  // and the lamp that stands on it, the mast behind the middle of the row —, facing who walks up)
  const boards = BERTHS.map((b) => { const dx = b.quay[0] - PIER.rootX, dz = b.quay[1] - PIER.rootZ; return { u: dx * c6 + dz * s6, v: -dx * s6 + dz * c6 }; });
  const steps = boards.slice(1).map((o, i) => Math.hypot(o.u - boards[i].u, o.v - boards[i].v)), faces = [Math.sin(BOARD_YAW), Math.cos(BOARD_YAW)];
  const far = Math.round(Math.min(...BERTHS.map((b) => Math.hypot(b.x - pierToWorld(PIER.length, 0)[0], b.z - pierToWorld(PIER.length, 0)[1]))));
  check('four ships at anchor in a line out at sea, far from the pier: each lies clear of the next and of the round of the fleet — who sails straight ahead from one has a hundred metres of sea and runs into nothing —; and each has its board on the pier, by the rail of the far end, a few steps from the next, turned to who walks up',
    BERTHS.length === 4 && Math.min(...gaps) > SHIP.length + 9 && off > SHIP.length + 20 && clearOut && far > 150 && BERTHS.every((b) => hullPoints(b.x, b.z, b.heading).every(([x, z]) => atSea(x, z, 10)))
    && boards.every((o) => o.u > PIER.length - 2.5 && o.u < PIER.length - 0.3 && Math.abs(o.v) < PIER.headWidth / 2 - 1.5) && steps.every((d) => d > QUAY_ROW.wide && d < 5) && boards.every((o) => o.v - QUAY_ROW.wide / 2 > 8.1 && o.v + QUAY_ROW.wide / 2 < 15.7 && o.u < PIER.length - 1.2) && Math.abs(QUAY_ROW.mast - (boards[0].v + boards[3].v) / 2) < 0.1 && faces[0] * c6 + faces[1] * s6 < -0.99,
    { apart: Math.round(Math.min(...gaps)), fromTheRound: Math.round(off), fromThePier: far, boards: boards.map((o) => `${o.u.toFixed(1)}/${o.v.toFixed(1)}`).join(' ') });
}

// ---------------------------------------------------------------- the ship herself: her plan (plan.js)
{
  const G = GALLEON, N = G.stations;
  // (her lines: as long and as wide as the rules have her; fair from one section to the next; her guns between her two wales)
  let jump = 0, lean = true, ports = true;
  for (let i = 0; i < N; i++) { const a = section(i / N), b = section((i + 1) / N); for (let j = 0; j < a.length; j++) jump = Math.max(jump, Math.abs(a[j][0] - b[j][0]), Math.abs(a[j][1] - b[j][1])); }
  for (let i = 3; i <= N * 0.6; i++) { const t = i / N; if (!(sideAt(t, sheer(t)) < sideAt(t, wales(t)[0]) && sideAt(t, sheer(t) + 1.5) < sideAt(t, sheer(t)))) lean = false; }
  const muzzles = Array.from({ length: G.guns }, (_, k) => -7.2 + k * 2.55).map((z) => ({ z, x: sideAt(tAt(z), 1.12) + 0.64, w: wales(tAt(z)) }));
  for (const m of muzzles) if (!(m.w[0] < 0.82 && m.w[1] > 1.42 && Math.abs(m.x - (SHIP.beam / 2 + 0.5)) < 0.9)) ports = false;
  check('the ship as drawn is the ship of the rules — as long, as wide, as many guns, each muzzle where its ball leaves, between her two wales —, her lines fair from stern to bow, her sides leaning in over the wale',
    G.length === SHIP.length && G.beam === SHIP.beam && G.guns === SHIP.guns && Math.abs(sideAt(0.42, wales(0.42)[0]) - SHIP.beam / 2) < 0.01 && jump < 0.75 && lean && ports, { mostBetweenTwoSections: +jump.toFixed(2), muzzles: muzzles.map((m) => +m.x.toFixed(2)) });
  // her decks
  const joined = DECKS.every((d, i) => i === 0 || Math.abs(d.z0 - DECKS[i - 1].z1) < 1e-9), room = DECKS.map((d) => +breadth((d.z0 + d.z1) / 2, d.y).toFixed(2));
  const stairs = STAIRS.every((st) => { const lowDeck = DECKS.find((d) => d.y === st.low), highDeck = DECKS.find((d) => d.y === st.high), run = Math.abs(st.head - st.foot), dir = Math.sign(st.head - st.foot);
    return lowDeck && highDeck && Math.abs(floorAt(st.x, st.foot + dir * 0.01) - st.low) < 0.02 && Math.abs(floorAt(-st.x, st.head - dir * 0.01) - st.high) < 0.02 && floorAt(st.x, st.head + dir * 0.05) === st.high && (st.high - st.low) / run < 1.15 && st.x + st.half < breadth(st.head, st.high) + 0.3 + 0.01; });
  check('she has four decks from the stern to the bow — the poop, the quarterdeck, the waist, the forecastle —, each with room to walk, and a stair on each side from one to the next: from the foot of each to its head one climbs what one can walk',
    DECKS.map((d) => d.name).join() === 'poop,quarter,waist,fore' && joined && room.every((r) => r > 1.5) && STAIRS.length === 3 && stairs && floorAt(0, 0) === G.deck && floorAt(9, 0) === null && floorAt(0, 20) === null, { halfWidths: room });
  // a walk, by the game's paces: from the wheel to the bow and back to the stern rail
  const walk = (p, pts, speed = PACE.walk) => { for (const [tx, tz] of pts) { let n = 0; while (Math.hypot(tx - p.x, tz - p.z) > 0.15 && n++ < 400) { const d = Math.hypot(tx - p.x, tz - p.z); aboard(p, 0.05, ((tx - p.x) / d) * speed, ((tz - p.z) / d) * speed); } if (n >= 400) return false; } return true; };
  const p = { x: G.helm[0], y: G.helm[1], z: G.helm[2], vy: 0, on: true }, seen = [];
  const there = walk(p, [[1.8, -5.5], [1.8, -4.3], [1.8, -2.0], [1.2, 0], [1.8, 4.2], [1.8, 7.0], [0.9, 9.0], [0.6, 10.1]]); seen.push([p.y, +p.z.toFixed(1)]);
  const back = walk(p, [[1.8, 7.0], [1.8, 4.5], [-1, 0], [-1.8, -2.0], [-1.8, -4.8], [-1.8, -7.6], [-1.8, -10], [-1.2, -13.8]]); seen.push([p.y, +p.z.toFixed(1)]);
  check('who stands at the wheel walks down to the waist, up on the forecastle and forward to the bow, then back aft, over the quarterdeck, up on the poop and to the stern rail — by the stairs, at a walk',
    G.helm[1] === G.quarter[2] && floorAt(G.helm[0], G.helm[2]) === G.quarter[2] && there && back && seen[0][0] === G.fore[2] && seen[0][1] > 9.9 && seen[1][0] === G.poop[2] && seen[1][1] < -13.5, seen);
  // the edges: a rail, her sides; a jump
  const q = { x: 0.9, y: G.quarter[2], z: -5.2, vy: 0, on: true };
  for (let i = 0; i < 60; i++) aboard(q, 0.05, 0, PACE.run);
  const held = q.z < zAt(G.quarter[1]) + 0.01 && q.y === G.quarter[2];
  aboard(q, 0.05, 0, PACE.run, true);
  for (let i = 0; i < 30; i++) aboard(q, 0.05, 0, PACE.run);
  const over = q.z > zAt(G.quarter[1]) + 0.5 && q.y === G.deck && q.on;
  let r = { x: 0, y: G.deck, z: 2, vy: 0, on: true }, seed = 12345, out = 0, most = 0;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < 6000; i++) {
    const a = rnd() * Math.PI * 2, v = rnd() < 0.5 ? PACE.walk : PACE.run;
    for (let k = 0; k < 12; k++) { aboard(r, 0.05, Math.sin(a) * v, Math.cos(a) * v, rnd() < 0.08); const f = floorAt(r.x, r.z); if (f === null || r.y < f - 1e-6 || Math.abs(r.x) > sideAt(tAt(r.z), f + 0.5) - G.side) out++; most = Math.max(most, r.y - (f ?? 0)); }
  }
  check('the edge of a deck is a rail — who runs at it stays on it, who jumps goes over and lands on the deck below —, and nobody ever goes over her side or through a deck: six thousand turns at random, running and jumping', held && over && out === 0 && most > 1.5 && most < 4, { railHeld: held, jumpedOver: over, timesOutside: out, highestOverADeck: +most.toFixed(2) });
  // what stands on deck
  const main = THINGS[0], w = { x: 0.05, y: G.deck, z: 1.6, vy: 0, on: true };
  let nearest = 9;
  for (let i = 0; i < 80; i++) { aboard(w, 0.05, 0, -PACE.walk); nearest = Math.min(nearest, Math.hypot(w.x - main[0], w.z - main[1])); }
  check('what stands on a deck is walked round — the masts, the wheel, the capstan, the guns —: who walks at the main mast slides past it', THINGS.length >= 9 && THINGS.every(([x, z, , y]) => floorAt(x, z) === y) && nearest > main[2] + 0.25 && w.z < main[1] - 0.5, { nearest: +nearest.toFixed(2), passedTo: +w.z.toFixed(1) });
  // the way up the main mast
  const m = G.masts.main;
  let up = true, same = true, step = 0;
  for (let s = 0; s < CLIMB.length; s += 0.25) { const a = CLIMB.at(1, s), b = CLIMB.at(1, s + 0.25), c = CLIMB.at(-1, s); if (b[1] < a[1] - 1e-9) up = false; if (Math.abs(c[0] + a[0]) > 1e-9 || c[1] !== a[1] || c[2] !== a[2]) same = false; step = Math.max(step, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
  const foot = CLIMB.at(1, 0), top = CLIMB.at(1, CLIMB.top), nest = CLIMB.at(1, CLIMB.nest);
  check('the way up the main mast, on either side: from the deck by the rail, up the shrouds to the top, then up the shrouds of the topmast to the nest at its head, twenty-two metres over the deck — it only ever goes up, and one stands on something at both ends',
    up && same && step < 0.26 && floorAt(foot[0], foot[2]) === G.deck && Math.abs(foot[1] - G.deck) < 1e-9 && Math.abs(top[1] - m.top) < 1e-9 && Math.abs(nest[1] - m.head) < 1e-9 && Math.hypot(top[0], top[2] - m.z) < 1.0 && Math.hypot(nest[0], nest[2] - m.z) < 0.5 && m.head - G.deck > 20 && CLIMB.top > 12 && CLIMB.nest > CLIMB.top + 7,
    { length: +CLIMB.length.toFixed(1), top: top.map((v) => +v.toFixed(2)), nest: nest.map((v) => +v.toFixed(2)) });
}

// ---------------------------------------------------------------- what travels
{
  const s = newShip(123.456, -78.9, 2.5);
  s.v = 7.25; s.rudder = -0.62; s.sails = 2; s.hull = 43.4;
  const d = packShip(s, 3, 2, true).map((v) => Math.round(v * 100) / 100), back = readShip(d), left = readShip(packShip(s, 1, 0, false, true));
  check('what a captain\'s page says of its ship comes back as it was said: eight numbers the relay carries', d.length === 8 && d.every((v) => Number.isFinite(v) && Math.abs(v) <= 1e7) && Math.abs(back.x - s.x) < 0.01 && Math.abs(back.z - s.z) < 0.01 && Math.abs(back.heading - 2.5) < 0.01 && Math.abs(back.v - 7.25) < 0.01
    && Math.abs(back.rudder - s.rudder) < 0.02 && back.sails === 2 && back.hull === 43 && back.berth === 3 && back.sunk === 2 && back.down && !back.left && left.left && !left.down && left.berth === 1, d);
  check('…and what is not such a word is not taken for one', readShip([1, 2, 3]) === null && readShip(null) === null);
  // (where the captain is on board, when not at the wheel: in the number of the ship's word)
  const spots = [[0, 4.9, -6.75], [3.31, 3.68, -1.65], [-0.24, 24.6, -0.09], [-2.9, 2.6, 10.3], [1.7, 6.9, -14.2]], codes = spots.map((q) => packCrew(...q));
  check('where a captain is on board travels in the number of the ship\'s word — a whole number the relay takes —, and is read back to the tenth of a metre: on her decks, on her shrouds, in the nest; no such number: at the wheel',
    codes.every((n) => Number.isInteger(n) && n >= 1 && OP.ship + 16 * n <= 0xffffffff) && spots.every((q, i) => { const b = readCrew(codes[i]); return !!b && Math.hypot(b[0] - q[0], b[1] - q[1], b[2] - q[2]) < 0.09; }) && readCrew(0) === null && readCrew(-3) === null && readCrew(1.5) === null && readCrew(1e9) === null, codes);
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
