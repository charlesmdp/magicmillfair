// Checks of Higher Ground, without a browser: its platform stands far from the island and its arch on the grass
// south-west of The Nuclear Cave; the board is twenty-one squares, each beside up to eight others; two or three play, two builders each,
// set out alike; a turn is a step then a storey — a step is never more than one storey up, never onto a builder or
// a lid, any way down; a storey goes on a square beside where one stands, a lid on a third storey; stepping up onto
// a third storey wins; the spring takes one two storeys up, once; whoever has no turn is out, and the last one in
// wins; what another page says is played only if it is a turn; the robot takes a step that wins, stops another's
// when it can, beats a player who plays at random, plays the same on every page, and quickly; three robots finish
// a game; the line of its board of scores.
// usage: node tools/high-test.mjs
import { check, done, ground, carried } from './lib/check.mjs';
import { BOARDS as SERVER } from '../server/scores.js';
import { BOARDS as NAMES } from '../server/catalog.js';
import { BOUNDS } from '../src/world/layout/layout.js';
import { CROSS } from '../src/world/zones/games/cross/rules.js';
import { HERD } from '../src/world/zones/games/herd/rules.js';
import { TREE } from '../src/world/zones/games/tree/rules.js';
import { HIGH, TOP, SQUARES, BESIDE, STARTS, LEVELS, heatOf, onBoard, newGame, copyGame, whoOn, turnsOf, play, legal, findTurn, robotTurn } from '../src/world/zones/games/high/rules.js';

const H = HIGH, height = await ground();
const rng32 = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const has = (g, s, from, to, build) => turnsOf(g, s, []).some((t) => t.from === from && t.to === to && (build === undefined || t.build === build));

{
  // ---- where it stands
  const inside = (x, z) => { let c = false; for (let i = 0, j = BOUNDS.length - 1; i < BOUNDS.length; j = i++) if ((BOUNDS[j][1] > z) !== (BOUNDS[i][1] > z) && x < ((BOUNDS[i][0] - BOUNDS[j][0]) * (z - BOUNDS[j][1])) / (BOUNDS[i][1] - BOUNDS[j][1]) + BOUNDS[i][0]) c = !c; return c; };
  const g = H.gate, hs = [];
  for (let dx = -3; dx <= 3; dx += 1.5) for (let dz = -3; dz <= 3; dz += 1.5) hs.push(height(g.x + dx, g.z + dz));
  const apart = Math.min(...[CROSS, HERD, TREE].map((o) => Math.hypot(g.x - o.gate.x, g.z - o.gate.z))), far = Math.min(...[CROSS, HERD, TREE].map((o) => Math.hypot(H.at.x - o.at.x, H.at.z - o.at.z)));
  check('its platform is far from the island and from the other stages, out over the sea — and where the relay still says where a visitor is', Math.hypot(H.at.x, H.at.z) > 1500 && far > 2000 && Math.abs(H.at.x - CROSS.at.x) > 300 && H.deck > 3 && carried(H.at.x + 13, H.deck, H.at.z - 13) && carried(H.at.x - 13, H.deck, H.at.z + 13), `${Math.round(Math.hypot(H.at.x, H.at.z))} m from the valley, ${Math.round(far)} m from the nearest other stage`);
  // (the grass slopes gently there: what matters is that the two posts of the arch stand at nearly one height, and that one can walk)
  const posts = [-1, 1].map((s) => height(g.x - Math.cos(g.yaw) * s * 1.7, g.z + Math.sin(g.yaw) * s * 1.7));
  check('one asks on the grass south-west of the mouth of The Nuclear Cave, on ground one can walk — a gentle slope, the two posts of the arch at nearly one height', inside(g.x, g.z) && Math.max(...hs) - Math.min(...hs) < 3.2 && Math.abs(posts[0] - posts[1]) < 0.8 && apart > 8, `at ${g.x}, ${g.z}: the ground between ${Math.min(...hs).toFixed(1)} and ${Math.max(...hs).toFixed(1)} m, ${apart.toFixed(1)} m from the nearest arch`);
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
  // ---- the game as it is played
  const plain = newGame(2, false); plain.h[7] = 2;
  const withIt = newGame(2); withIt.h[7] = 2;
  check('the game as it is played leaves the spring out: nobody steps two storeys up — one fewer thing to explain', plain.spring.every((v) => !v) && turnsOf(plain, 0, []).length > 0 && turnsOf(plain, 0, []).every((t) => !t.spring && t.to !== 7) && turnsOf(withIt, 0, []).some((t) => t.spring && t.to === 7) && HIGH.every <= 12);
}
done();
