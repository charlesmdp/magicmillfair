// Checks of Higher Ground, without a browser: its terrace stands in the valley, on open and nearly level ground
// inside the loop of the quads' track, clear of the track, its arch at its south edge; the board is twenty-one
// squares, each beside up to eight others; two or three play, two builders each,
// set out alike; a turn is a step then a storey — a step is never more than one storey up, never onto a builder or
// a lid, any way down; a storey goes on a square beside where one stands, a lid on a third storey; stepping up onto
// a third storey wins; the spring takes one two storeys up, once; whoever has no turn is out, and the last one in
// wins; what another page says is played only if it is a turn; the robot takes a step that wins, stops another's
// when it can, beats a player who plays at random, plays the same on every page, and quickly; three robots finish
// a game; the line of its board of scores; what a page tells of its table — six numbers the relay carries — says
// the whole board to who only watches, and nothing that is no board is taken for one; the squares somebody else
// could win on are known; the game the board plays by itself is the same for everybody, and no two alike.
// usage: node tools/high-test.mjs
import { check, done, ground, carried } from './lib/check.mjs';
import { BOARDS as SERVER } from '../server/scores.js';
import { BOARDS as NAMES } from '../server/catalog.js';
import { BOUNDS, TRACKS } from '../src/world/layout/layout.js';
import { THING_LIMIT } from '../server/protocol.js';
import { CROSS } from '../src/world/zones/games/cross/rules.js';
import { HERD } from '../src/world/zones/games/herd/rules.js';
import { TREE } from '../src/world/zones/games/tree/rules.js';
import { HIGH, TOP, SQUARES, BESIDE, STARTS, LEVELS, heatOf, onBoard, newGame, copyGame, whoOn, turnsOf, play, legal, findTurn, robotTurn, deckOf, tellOf, heard, threats, showAt } from '../src/world/zones/games/high/rules.js';

const H = HIGH, height = await ground();
const rng32 = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const has = (g, s, from, to, build) => turnsOf(g, s, []).some((t) => t.from === from && t.to === to && (build === undefined || t.build === build));

{
  // ---- where it stands
  const inside = (x, z) => { let c = false; for (let i = 0, j = BOUNDS.length - 1; i < BOUNDS.length; j = i++) if ((BOUNDS[j][1] > z) !== (BOUNDS[i][1] > z) && x < ((BOUNDS[i][0] - BOUNDS[j][0]) * (z - BOUNDS[j][1])) / (BOUNDS[i][1] - BOUNDS[j][1]) + BOUNDS[i][0]) c = !c; return c; };
  const g = H.gate, hs = [];
  for (let dx = -3; dx <= 3; dx += 1.5) for (let dz = -3; dz <= 3; dz += 1.5) hs.push(height(g.x + dx, g.z + dz));
  const apart = Math.min(...[CROSS, HERD, TREE].map((o) => Math.hypot(g.x - o.gate.x, g.z - o.gate.z)));
  // ---- the terrace: in the valley, on ground one can walk round, nearly level; clear of the quads' track
  const out = H.half + 0.8, under = [];
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) under.push(height(H.at.x + (i * out) / 6, H.at.z + (j * out) / 6));
  const lo = Math.min(...under), hi = Math.max(...under), deck = deckOf(height);
  const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([sx, sz]) => inside(H.at.x + sx * (out + 4), H.at.z + sz * (out + 4)));
  check('the board stands in the valley, where whoever passes sees it: a terrace on nearly level ground, a hand over the highest grass under it — and where the relay says where a visitor is', inside(H.at.x, H.at.z) && corners && hi - lo < 2.4 && deck >= hi + 0.25 && deck <= hi + 0.4 && deck - lo < 2.8 && lo > 1 && carried(H.at.x + 13, deck, H.at.z - 13) && carried(H.at.x - 13, deck, H.at.z + 13) && H.watch >= 60 && H.watch <= 400,
    `at ${H.at.x}, ${H.at.z}: the ground under it between ${lo.toFixed(1)} and ${hi.toFixed(1)} m, the terrace at ${deck} m`);
  // (how near the middle of the track comes to the terrace: every stretch of both layouts, a point a metre)
  let near = Infinity;
  for (const T of Object.values(TRACKS)) for (let k = 0; k + 1 < T.points.length; k++) { const [ax, az] = T.points[k], [bx, bz] = T.points[k + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az)); for (let q = 0; q <= n; q++) { const px = ax + ((bx - ax) * q) / n, pz = az + ((bz - az) * q) / n; near = Math.min(near, Math.hypot(Math.max(0, Math.abs(px - H.at.x) - out), Math.max(0, Math.abs(pz - H.at.z) - out))); } }
  check('it stands inside the loop of the quads\' track, and clear of it: no stretch of either layout within ten metres of its stone', near > 10 && near < 40, `${near.toFixed(1)} m from the middle of the track at the nearest`);
  // (the grass slopes gently there: what matters is that the two posts of the arch stand at nearly one height, and that one can walk)
  const posts = [-1, 1].map((sd) => height(g.x - Math.cos(g.yaw) * sd * 1.7, g.z + Math.sin(g.yaw) * sd * 1.7));
  check('one asks at the arch at the south edge of the terrace, looking at the board, on ground one can walk — the two posts of the arch at nearly one height', inside(g.x, g.z) && Math.max(...hs) - Math.min(...hs) < 3.2 && Math.abs(posts[0] - posts[1]) < 0.8 && apart > 8 && Math.abs(g.x - H.at.x) < 1 && g.z - (H.at.z + out) > 2.5 && g.z - (H.at.z + out) < 7 && Math.abs(Math.abs(g.yaw) - Math.PI) < 1e-9,
    `at ${g.x}, ${g.z}: the ground between ${Math.min(...hs).toFixed(1)} and ${Math.max(...hs).toFixed(1)} m, ${(g.z - (H.at.z + out)).toFixed(1)} m from the stone, ${apart.toFixed(1)} m from the nearest other arch`);
}
{
  // ---- the board
  const pairs = SQUARES.every((i) => BESIDE[i].every((j) => BESIDE[j].includes(i) && onBoard(j)));
  check('the board is twenty-one squares — five by five, the corners cut off —, each beside four to eight others', SQUARES.length === 21 && pairs && Math.min(...SQUARES.map((i) => BESIDE[i].length)) === 4 && BESIDE[12].length === 8 && ![0, 4, 20, 24].some(onBoard), `the middle beside ${BESIDE[12].length}, a square by a cut corner beside ${BESIDE[1].length}`);
  const ok = [2, 3].every((n) => { const all = STARTS[n].flat(); return STARTS[n].length === n && all.every(onBoard) && new Set(all).size === 2 * n && STARTS[n].every(([a, b]) => a + b === 24); });
  check('two or three play, two builders each, set out alike: each pair of builders either side of the middle', ok && newGame(2).at.length === 2 && newGame(3).at.length === 3 && whoOn(newGame(3), 2) === 2 && whoOn(newGame(2), 12) === -1);
}
{
  // ---- a turn
  const g = newGame(2);
  check('a turn is a step to a square beside one\'s builder, then a storey on a square beside where it now stands — the square just left included', has(g, 0, 6, 7, 6) && has(g, 0, 6, 7, 12) && !has(g, 0, 6, 8) && !has(g, 0, 6, 12, 18) && turnsOf(g, 1, []).length > 0, `${turnsOf(g, 0, []).length} turns to choose from as a game begins`);
  play(g, findTurn(g, 6, 7, 6));
  check('the storey is built, and the turn passes', g.h[6] === 1 && g.at[0][0] === 7 && g.turn === 1 && g.count === 1 && g.made[0] === 1);
  const up = newGame(2); up.h[7] = 2; up.h[11] = 1; up.h[5] = 3; up.lid[1] = true;
  check('a step is one storey up at the most — two with the spring —, never three, never onto a lid or a builder', has(up, 0, 6, 11) && has(up, 0, 6, 7) && turnsOf(up, 0, []).find((t) => t.to === 7).spring === true && !has(up, 0, 6, 5) && !has(up, 0, 6, 1) && !has(up, 0, 18, 16));
  const used = copyGame(up); play(used, findTurn(used, 6, 7, 6)); used.turn = 0; used.h[13] = 2; used.at[0][1] = 12;
  check('the spring is used once: after it, two storeys up is no step', used.spring[0] === false && !has(used, 0, 12, 13) && used.spring[1] === true);
  const down = newGame(2); down.h[6] = 3; down.h[7] = 0;
  check('any way down is a step', has(down, 0, 6, 7));
  const top = newGame(2); top.h[6] = 2; top.h[7] = 3; top.h[12] = 3;
  const win = turnsOf(top, 0, []).filter((t) => t.build < 0);
  check('stepping up onto a third storey wins: nothing is built after', win.length === 2 && win.every((t) => t.from === 6 && (t.to === 7 || t.to === 12)) && play(copyGame(top), win[0]).winner === 0);
  const flat = newGame(2); flat.h[6] = 3; flat.h[7] = 3;
  check('…stepping along from a third storey to another does not', turnsOf(flat, 0, []).every((t) => t.build >= 0) && has(flat, 0, 6, 7));
  const lid = newGame(2); lid.h[12] = 3; play(lid, findTurn(lid, 6, 7, 12));
  check('a storey on a tower of three is a lid: it closes the square for good', lid.lid[12] === true && lid.h[12] === 3 && !turnsOf(lid, 1, []).some((t) => t.to === 12 || t.build === 12));
  check('what another page says is played only if it is a turn of the player whose turn it is', legal(newGame(2), 0, { from: 6, to: 7, build: 6 }) && !legal(newGame(2), 1, { from: 8, to: 7, build: 8 }) && !legal(newGame(2), 0, { from: 6, to: 8, build: 7 }) && !legal(newGame(2), 0, { from: 8, to: 7, build: 8 }));
}
{
  // ---- out, and the last one in
  const g = newGame(3);
  // (the two builders of the third player walled in: lids all round them)
  for (const sq of [...BESIDE[2], ...BESIDE[22]]) { g.h[sq] = 3; g.lid[sq] = true; }
  g.turn = 1; play(g, turnsOf(g, 1, [])[0]);
  check('whoever has no turn to make is out, and the game goes on without them', g.out[2] === true && g.turn === 0 && g.winner === -1 && whoOn(g, 2) === -1);
  const two = newGame(2); for (const sq of [...BESIDE[8], ...BESIDE[16]]) if (whoOn(two, sq) < 0) { two.h[sq] = 3; two.lid[sq] = true; }
  const t0 = turnsOf(two, 0, [])[0]; if (t0) play(two, t0);
  check('…and the last one in wins', !!t0 && two.out[1] === true && two.winner === 0);
}
{
  // ---- the robot
  const top = newGame(2); top.h[6] = 2; top.h[7] = 3;
  check('the robot takes a step that wins', robotTurn(top).build === -1 && robotTurn(top).to === 7);
  // (the other player stands on two storeys beside a tower of three: the robot must close it, or stand in the way)
  const threat = newGame(2); threat.h[8] = 2; threat.h[13] = 3; threat.turn = 0; threat.at[0] = [12, 18];
  const reply = play(copyGame(threat), robotTurn(threat));
  check('it never leaves another a step that wins when it can help it', !turnsOf(reply, 1, []).some((t) => t.build < 0), `it ${reply.lid[13] ? 'closes the tower' : whoOn(reply, 13) === 0 ? 'stands on it' : 'does something else'}`);
  const a = robotTurn(newGame(2)), b = robotTurn(newGame(2));
  check('it plays the same on every page: the same game, the same turn', JSON.stringify(a) === JSON.stringify(b));
  let wins = 0, games = 0, turns = 0, slowest = 0, longest = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const g = newGame(2), R = rng32(seed), robot = seed % 2;
    while (g.winner < 0 && g.count < 400) {
      if (g.turn === robot) { const t0 = performance.now(); const t = robotTurn(g); slowest = Math.max(slowest, performance.now() - t0); play(g, t); turns++; }
      else { const list = turnsOf(g, g.turn, []); play(g, list[Math.floor(R() * list.length)]); }
    }
    games++; if (g.winner === robot) wins++; longest = Math.max(longest, g.count);
  }
  check('it beats a player who plays at random, first to play or second', wins >= 38 && longest < 400, `${wins} games of ${games}; ${(turns / games).toFixed(0)} turns of its own a game`);
  check('it takes its turn quickly', slowest < 1500, `${slowest.toFixed(0)} ms at the slowest on this machine`);
  {
    // (how well the robot plays: three levels — the one that never slips against the one that is careless more often than not, each first to play in turn)
    let top = 0, n = 0, guard = 0;
    for (let k = 0; k < 16; k++) {
      const g = newGame(2, false), strong = k % 2;
      // (the games differ by their first turns, which a dice chooses)
      const R = rng32(900 + k); for (let i = 0; i < 2 && g.winner < 0; i++) { const ts = turnsOf(g, g.turn, []); play(g, ts[Math.floor(R() * ts.length)]); }
      while (g.winner < 0 && guard++ < 20000) { const t = robotTurn(g, g.turn === strong ? LEVELS[2].skill : LEVELS[0].skill); if (!t) break; play(g, t); }
      n++; if (g.winner === strong) top++;
    }
    const empty = { game: newGame(2, false) }, built = { game: newGame(2, false) }; built.game.h[12] = 3; built.game.h[7] = 2;
    check('three levels for the robot one plays alone against, each better than the one before: the one that never slips beats the careless one — and the music hears the towers go up', LEVELS.length === 3 && LEVELS[0].skill < LEVELS[1].skill && LEVELS[1].skill < LEVELS[2].skill && LEVELS[2].skill === 1 && LEVELS.every((l) => l.name && l.note) && top >= n * 0.7 && heatOf(null) < heatOf(empty) + 1e-9 && heatOf(built) > heatOf(empty) && heatOf(built) <= 1, `${top} games of ${n} to the best of the three`);
  }
  let ended = 0, most = 0;
  for (let k = 0; k < 6; k++) { const g = newGame(3); g.h[SQUARES[k * 3]] = 1; while (g.winner < 0 && g.count < 600) play(g, robotTurn(g)); if (g.winner >= 0) ended++; most = Math.max(most, g.count); }
  check('three robots finish a game', ended === 6, `${most} turns at the most`);
  const mirror = newGame(2); let duel = 0; while (mirror.winner < 0 && duel < 600) { play(mirror, robotTurn(mirror)); duel++; }
  // ---- its board
  const B = SERVER.high;
  check('its board counts the turns one took to win, the fewer the better; nobody wins in fewer than three', !!B && B.order === 'asc' && B.release === 'high' && B.min === 3 && B.max >= 200 && B.length >= 10_000 && NAMES.high === H.name && mirror.winner >= 0,
    B ? `a game between two robots: ${mirror.count} turns, ${mirror.made[mirror.winner]} of them the winner's` : 'no board');
}
{
  // ---- what a page tells of its table, and what who watches makes of it
  let ok = 0, n = 0, most = 0, whole = true, outs = 0, sealed = 0;
  for (let k = 0; k < 300; k++) {
    const g = newGame(2 + (k % 2), false), R = rng32(4000 + k), steps = Math.floor(R() * 70);
    let last = null, made = 0;
    for (let i = 0; i < steps && g.winner < 0; i++) { const ts = turnsOf(g, g.turn, []); if (!ts.length) break; const t = ts[Math.floor(R() * ts.length)]; last = { from: t.from, to: t.to, b: t.build + 1 }; play(g, t); made++; }
    const d = tellOf(g, k - 4000, made, last), back = heard(d.map((v) => Math.round(v * 100) / 100)); // (as the relay hands them on)
    n++; most = Math.max(most, ...d.map(Math.abs)); if (!d.every(Number.isInteger)) whole = false;
    if (g.out.some(Boolean)) outs++; if (g.lid.some(Boolean)) sealed++;
    if (back && back.game && back.game.n === g.n && back.game.h.join() === g.h.join() && back.game.lid.join() === g.lid.join() && JSON.stringify(back.game.at) === JSON.stringify(g.at) && back.game.out.join() === g.out.join() && back.game.winner === g.winner && back.game.turn === g.turn && back.k === made && back.joined === k - 4000 && (!last || (back.from === last.from && back.to === last.to && back.b === last.b))) ok++;
  }
  check('what a page tells of its table says the whole board to who only watches: the storeys, the cores, the builders, who is out, who has won, whose turn — and its last turn, for the pages that play with it', ok === n && outs > 0 && sealed > 20, `${ok} of ${n} games there and back, ${sealed} of them with a tower sealed, ${outs} with a player out`);
  check('…in six whole numbers the relay carries: none as large as it lets through', d6() && whole && most < THING_LIMIT && tellOf(newGame(3, false), 0, 600, { from: 24, to: 24, b: 25 }).every((v) => Math.abs(v) < THING_LIMIT), `${most} at the largest, ${THING_LIMIT} let through`);
  function d6() { return tellOf(newGame(2, false), 0, 0, null).length === 6 && tellOf(null, -900, 0, null).length === 6; }
  const waiting = heard(tellOf(null, -900, 0, null)), start = newGame(2, false), told = tellOf(start, 0, 0, null);
  // (two builders on one square, a builder on a corner, a core under a builder, a winner who does not play: no board)
  const two = told.slice(); two[5] = start.at[0][0] + 25 * start.at[0][0] + 625 * start.at[1][0] + 15625 * start.at[1][1];
  const corner = told.slice(); corner[5] = 0 + 25 * start.at[0][1] + 625 * start.at[1][0] + 15625 * start.at[1][1];
  const sat = copyGame(start); sat.lid[sat.at[0][0]] = true; sat.h[sat.at[0][0]] = 3;
  const ghost = told.slice(); ghost[0] = 3 + 4 * (16 * 3);
  check('before its table is made up a page says only that it waits; and what is no board is not taken for one — nor what is no table for a table', !!waiting && waiting.game === null && waiting.joined === -900 && !!heard(told).game && heard(two).game === null && heard(corner).game === null && heard(tellOf(sat, 0, 0, null)).game === null && heard(ghost).game === null
    && heard([1]) === null && heard([0, 0, 0, 0, 0, 0]) === null && heard([3, 0, 0, NaN, 0, 0]) === null && heard([3, 0, 0, 1e9, 0, 0]) === null && heard(null) === null && heard([3, 0, -5, 0, 0, 0]) === null);
  // ---- the squares somebody else could win on
  const t1 = newGame(2, false); t1.h[7] = 3; t1.h[8] = 2; t1.at[1] = [8, 16];
  const t2 = copyGame(t1); t2.lid[7] = true;
  const t3 = copyGame(t1); t3.at[0] = [7, 18];
  const t4 = copyGame(t1); t4.h[8] = 1;
  const th = threats(t1, 0);
  check('the squares somebody else could win on are known — a builder on a second storey beside an open third —, and are none once the tower is sealed, stood on, or out of reach', th.length === 1 && th[0].seat === 1 && th[0].from === 8 && th[0].to === 7 && threats(t1, 1).length === 0 && threats(t2, 0).length === 0 && threats(t3, 0).length === 0 && threats(t4, 0).length === 0 && turnsOf(Object.assign(copyGame(t1), { turn: 1 }), 1, []).some((t) => t.build < 0 && t.to === 7));
  // ---- the game the board plays by itself
  const P = H.show, slot = (P.most * P.turn + P.rest) * 1000, ends = new Set(), lens = [];
  let won = 0, same = true, onward = true, slowest = 0;
  for (let k = 0; k < 24; k++) {
    const at = (k + 3) * slot + 333, whole2 = {}, t0 = performance.now(); // (333 ms into its time: no call below falls on the instant of a turn)
    showAt(at + slot - 1500, whole2);
    slowest = Math.max(slowest, performance.now() - t0);
    lens.push(whole2.turns); if (whole2.game.winner >= 0) won++;
    ends.add(whole2.game.h.join('') + whole2.game.at.join());
    if (k < 6) {
      // (played on from call to call, a few turns at a time, it is the game played at once; and at any moment it is the same game for whoever arrives)
      const stepped = {}, late = {};
      for (let t = at; t < at + slot - 1500; t += 900) { showAt(t, stepped, 2); if (stepped.turns > Math.floor((t - (k + 3) * slot) / 1000 / P.turn)) onward = false; }
      for (let q = 0; q < 40 && stepped.behind; q++) showAt(at + slot - 1500, stepped, 2);
      showAt(at + slot - 1500, stepped, 2);
      const mid = at + 20 * P.turn * 1000, early = {}; showAt(mid, early); showAt(mid, late); for (let q = 0; q < 40; q++) showAt(mid, late, 1);
      if (stepped.game.h.join() !== whole2.game.h.join() || stepped.turns !== whole2.turns || JSON.stringify(stepped.game.at) !== JSON.stringify(whole2.game.at) || early.game.h.join() !== late.game.h.join() || early.turns !== late.turns) same = false;
    }
  }
  check('when nobody plays, the board plays a game by itself — the same for everybody who looks, whenever they arrive —, a turn every few seconds, never ahead of the clock', same && onward && lens.every((v) => v >= 6 && v <= P.most) && P.turn >= 1.5 && P.turn <= 5 && P.rest >= 4, `${Math.min(...lens)} to ${Math.max(...lens)} turns a game`);
  check('…no two of its games alike, most of them won before their time is up — and whoever arrives has it at once', ends.size === 24 && won >= 14 && slowest < 1500, `${ends.size} games of 24 differ, ${won} won; ${slowest.toFixed(0)} ms to play one to its end at the slowest on this machine`);
  const plain = newGame(2, false), salted = Object.assign(newGame(2, false), { salt: 5 });
  check('…and the robot one plays against is the robot it was: a game with no salt is played as before', JSON.stringify(robotTurn(plain)) === JSON.stringify(robotTurn(newGame(2, false))) && !('salt' in copyGame(salted)));
}
{
  // ---- the game as it is played
  const plain = newGame(2, false); plain.h[7] = 2;
  const withIt = newGame(2); withIt.h[7] = 2;
  check('the game as it is played leaves the spring out: nobody steps two storeys up — one fewer thing to explain', plain.spring.every((v) => !v) && turnsOf(plain, 0, []).length > 0 && turnsOf(plain, 0, []).every((t) => !t.spring && t.to !== 7) && turnsOf(withIt, 0, []).some((t) => t.spring && t.to === 7) && HIGH.every <= 12);
}
done();
