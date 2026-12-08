// Checks of the galleons (src/extras/galleons.js), without a browser: their rules
// (src/world/zones/games/galleons/rules.js). How a ship answers its sails and its rudder, and what stops it; what a
// broadside is — the same balls on every page —, where they fall, what they strike; the fleet's round of the open
// sea, told by the clock; the anchorage and its boards on the pier; the sea that is theirs — and the bay that is not;
// what travels, there and back; and how many broadsides a hull takes.
// usage: node tools/galleons-test.mjs
import { SHIP, FLEET, BERTHS, ROUTE, SEA, BOARD_YAW, QUAY_ROW, Way, newShip, sail, hullPoints, broadside, fly, fall, layFor, strikes, fleetAt, fleetWay, packShip, readShip } from '../src/world/zones/games/galleons/rules.js';
import { PIER, pierToWorld, ISLAND } from '../src/world/layout/layout.js';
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
  check('their sea is the open water east of the bay: the round of the fleet is inside it, a hull and all — and the pier, the island and the volcano are a long way west of where it begins', worst === '' && ROUTE.length >= 12 && bay.every((o) => o.far > 80) && SEA.x[1] <= 512 && Math.abs(SEA.z[0]) <= 512 && SEA.z[1] <= 512, worst || bay.map((o) => `${o.what}: ${o.far} m`).join(' · '));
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

// ---------------------------------------------------------------- what travels
{
  const s = newShip(123.456, -78.9, 2.5);
  s.v = 7.25; s.rudder = -0.62; s.sails = 2; s.hull = 43.4;
  const d = packShip(s, 3, 2, true).map((v) => Math.round(v * 100) / 100), back = readShip(d), left = readShip(packShip(s, 1, 0, false, true));
  check('what a captain\'s page says of its ship comes back as it was said: eight numbers the relay carries', d.length === 8 && d.every((v) => Number.isFinite(v) && Math.abs(v) <= 1e7) && Math.abs(back.x - s.x) < 0.01 && Math.abs(back.z - s.z) < 0.01 && Math.abs(back.heading - 2.5) < 0.01 && Math.abs(back.v - 7.25) < 0.01
    && Math.abs(back.rudder - s.rudder) < 0.02 && back.sails === 2 && back.hull === 43 && back.berth === 3 && back.sunk === 2 && back.down && !back.left && left.left && !left.down && left.berth === 1, d);
  check('…and what is not such a word is not taken for one', readShip([1, 2, 3]) === null && readShip(null) === null);
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
