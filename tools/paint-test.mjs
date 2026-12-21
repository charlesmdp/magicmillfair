// Checks of Wet Paint, without a browser: a match every three minutes on the shared clock, two teams then three; the
// yard far from the island and its arch where one may walk; every team has the same cover, turned round the middle;
// a robot passes everywhere between two pieces and never comes back onto cover; one walks, stops at cover and at
// the fence; a ball flies in a slight arc, ends on the ground, on cover, on the fence — and on a robot; the low
// pieces stop the low balls only, and hide nobody; the bots walk the same on every page, never through cover, and
// come round to where they began; the way to fire allows for the fall; bots make up a team; the player that plays
// by itself finds the others and paints some; the line of its board of scores.
// usage: node tools/paint-test.mjs
import { check, done, ground, carried } from './lib/check.mjs';
import { BOARDS as SERVER } from '../server/scores.js';
import { BOARDS as NAMES } from '../server/catalog.js';
import { BOUNDS } from '../src/world/layout/layout.js';
import { GAMES } from '../src/extras/mates.js';
import { HIGH } from '../src/world/zones/games/high/rules.js';
import { WORLD } from '../src/world/zones/games/lands/rules.js';
import { TABLE } from '../src/world/zones/games/lands/table.js';
import { PAINT, TEAMS, teamsOf, matchAt, makeYard, keepOut, stepWalk, botAt, sees, launch, aimAt, stepBall, botsOf, botInput } from '../src/world/zones/games/paint/rules.js';

const P = PAINT, height = await ground();
const fly = (ball, yard, bodies = []) => { for (let i = 0; i < 400; i++) { const end = stepBall(ball, 1 / 30, yard, bodies); if (end) return end; } return null; };

{
  const inside = (x, z) => { let c = false; for (let i = 0, j = BOUNDS.length - 1; i < BOUNDS.length; j = i++) if ((BOUNDS[j][1] > z) !== (BOUNDS[i][1] > z) && x < ((BOUNDS[i][0] - BOUNDS[j][0]) * (z - BOUNDS[j][1])) / (BOUNDS[i][1] - BOUNDS[j][1]) + BOUNDS[i][0]) c = !c; return c; };
  const g = P.gate, hs = [];
  for (let dx = -3; dx <= 3; dx += 1.5) for (let dz = -3; dz <= 3; dz += 1.5) hs.push(height(g.x + dx, g.z + dz));
  const rx = -Math.cos(g.yaw), rz = Math.sin(g.yaw), posts = [-1, 1].map((s) => height(g.x + rx * s * 1.7, g.z + rz * s * 1.7));
  const apart = Math.min(...[HIGH, WORLD].map((o) => Math.hypot(g.x - o.gate.x, g.z - o.gate.z))), far = Math.min(...[HIGH, WORLD].map((o) => Math.hypot(P.at.x - o.at.x, P.at.z - o.at.z)));
  check('one asks on the grass south-west of The Nuclear Cave, before the two other arches there, on ground one can walk — a gentle slope', inside(g.x, g.z) && Math.min(...hs) > 1 && Math.max(...hs) - Math.min(...hs) < 3.2 && Math.abs(posts[0] - posts[1]) < 0.8 && apart > 8, `at ${g.x}, ${g.z}: the ground between ${Math.min(...hs).toFixed(1)} and ${Math.max(...hs).toFixed(1)} m, ${apart.toFixed(0)} m from the next arch`);
  check('the yard is far from the island and from the other games — and where the relay still says where a visitor is: who shares a match is seen', Math.hypot(P.at.x, P.at.z) > 1500 && far > 1500 && carried(P.at.x + P.radius, P.floor, P.at.z + P.radius) && carried(P.at.x - P.radius, P.floor, P.at.z - P.radius), `${Math.round(Math.hypot(P.at.x, P.at.z))} m out, ${Math.round(far)} m from the nearest stage`);
  check('what it tells has a kind of its own on the relay, and a number among the games that tell each other', P.kind >= 0 && P.kind <= 15 && ![1, 2, 3, 4, 9, 15, TABLE.kind].includes(P.kind) && GAMES.includes('paint'), `kind ${P.kind}`);
}
{
  // ---- matches
  const a = matchAt(P.round * 10 + 5), b = matchAt(P.round * 11 + P.play + 1);
  check('a match every three minutes on the clock everybody shares: played, then a breath', a.n === 10 && a.playing && Math.abs(a.left - (P.play - 5)) < 1e-9 && b.n === 11 && !b.playing && b.left === 0 && P.play < P.round - 10 && P.short >= 20 && P.short < P.play / 3, `${P.play} s of play in ${P.round}`);
  check('two teams in the even matches, three in the odd ones — a colour each', teamsOf(10) === 2 && teamsOf(11) === 3 && a.teams === 2 && b.teams === 3 && TEAMS.length === 3 && new Set(TEAMS.map((t) => t.name)).size === 3, TEAMS.map((t) => t.name).join(', '));
}
{
  // ---- the yard
  let alike = true, clear = true, wide = true, fenced = true, pieces = [], tall = 0, low = 0, differ = false;
  for (let n = 40; n < 64; n++) {
    const y = makeYard(n), t = y.teams, turn = (Math.PI * 2) / t;
    pieces.push(y.covers.length);
    if (JSON.stringify(makeYard(n)) !== JSON.stringify(y)) alike = false;
    if (n > 41 && JSON.stringify(makeYard(n - 2).covers) !== JSON.stringify(y.covers)) differ = true;
    for (const c of y.covers) {
      if (c.h > 1.5) tall++; else low++;
      // (turned round the middle by a team's share of the circle, a piece is on another piece: the same for every team)
      const x = c.x * Math.cos(turn) - c.z * Math.sin(turn), z = c.x * Math.sin(turn) + c.z * Math.cos(turn);
      if (!y.covers.some((o) => Math.hypot(o.x - x, o.z - z) < 1e-6 && o.r === c.r && o.h === c.h)) alike = false;
      for (const o of y.covers) if (o !== c && Math.hypot(o.x - c.x, o.z - c.z) < o.r + c.r + 2 * P.body + 0.6) wide = false;
      if (Math.hypot(c.x, c.z) + c.r > P.radius - 2 * P.body - 0.9) fenced = false;
      for (const sp of y.spots) for (const [sx, sz] of sp) if (Math.hypot(c.x - sx, c.z - sz) < c.r + 3) clear = false;
    }
    if (y.bases.length !== t || y.spots.some((sp) => sp.length !== P.size) || y.routes.length !== t || y.routes.some((r) => r.length !== P.size)) alike = false;
  }
  check('the yard is made from the number of the match — the same for everybody, another one each time', alike && differ, `${Math.min(...pieces)} to ${Math.max(...pieces)} pieces of cover over twenty-four matches`);
  check('every team has the same cover: what stands in one part of the yard stands in the others, turned round the middle', alike && Math.min(...pieces) >= 15, `${tall} tall pieces, ${low} low`);
  check('a robot passes between any two pieces, and between a piece and the fence; nothing stands by a base', wide && fenced && clear, `${(2 * P.body).toFixed(2)} m wide`);
}
{
  // ---- on foot
  const y = makeYard(42), c = y.covers[1], st = { x: c.x - c.r - 3, z: c.z, vx: 0, vz: 0 };
  for (let i = 0; i < 90; i++) stepWalk(st, 1 / 30, 1, 0, y);
  const stopped = Math.hypot(st.x - c.x, st.z - c.z);
  check('one walks, and cover stops one', stopped >= c.r + P.body - 1e-6 && stopped < c.r + P.body + 0.6, `${stopped.toFixed(2)} m from the middle of a piece ${c.r.toFixed(2)} m wide`);
  const run = { x: 0, z: 8, vx: 0, vz: 0 };
  let top = 0;
  for (let i = 0; i < 400; i++) { stepWalk(run, 1 / 30, 0, 1, y); top = Math.max(top, Math.hypot(run.vx, run.vz)); }
  check('…and the fence: nobody leaves the yard', Math.hypot(run.x, run.z) <= P.radius - P.body && top <= P.run + 1e-6 && top > P.run * 0.95, `${Math.hypot(run.x, run.z).toFixed(1)} m from the middle at the most; ${top.toFixed(1)} m/s`);
  let outside = true;
  for (let i = 0; i < 2000; i++) { const a = i * 2.399, d = (i % 97) / 97 * 34, [x, z] = keepOut(y, Math.cos(a) * d, Math.sin(a) * d); if (Math.hypot(x, z) > P.radius - P.body || y.covers.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + P.body - 1e-6)) outside = false; }
  check('wherever one is put, one is not in a piece of cover', outside, 'two thousand places');
}
{
  // ---- a ball of paint
  const y = { teams: 2, covers: [{ x: 10, z: 0, r: 1, h: 2.2 }, { x: -10, z: 0, r: 1, h: 0.95 }], bases: [], spots: [], routes: [] };
  const flat = fly(launch([0, 1.3, 0], [0, -0.05, 1], 0), y), dist = Math.hypot(flat.x, flat.z), level = fly(launch([0, 1.3, 0], [0, 0, 1], 0), y);
  check('a ball flies in a slight arc: fired a little down it ends on the ground, fired level it crosses the yard', flat.what === 'ground' && dist > 12 && dist < 24 && level.what === 'fence', `fired a little down from 1.3 m: ${dist.toFixed(1)} m`);
  const cover = fly(launch([0, 1.3, 0], [1, 0, 0], 0), y), over = fly(launch([0, 1.3, 0], [-1, 0, 0], 0), y), under = fly(launch([0, 0.7, 0], [-1, 0, 0], 0), y);
  check('…on a tall piece of cover; over a low piece, unless it flies low', cover.what === 'cover' && cover.cover === 0 && over.what !== 'cover' && under.what === 'cover' && under.cover === 1, `over the low one: ${over.what}`);
  const fence = fly(launch([0, 1.3, 0], [0, 0.02, -1], 0), y), over2 = fly(launch([0, 1.3, 0], [0, 0.2, -1], 0), y), up = fly(launch([0, 1.3, 0], [0, 1, 0.2], 0), y);
  check('…on the fence; one fired over it, or at the sky, is spent', fence.what === 'fence' && Math.hypot(fence.x, fence.z) <= P.radius && over2.what === 'spent' && Math.hypot(over2.x, over2.z) < P.radius + 3 && up.what === 'spent', `over the fence: gone ${Math.hypot(over2.x, over2.z).toFixed(1)} m from the middle`);
  const body = fly(launch([0, 1.3, 0], aimAt([0, 1.3, 0], [0, P.chest, 16]), 0), y, [{ x: 0, z: 16, key: 'her' }]), beside = fly(launch([0, 1.3, 0], aimAt([0, 1.3, 0], [0, P.chest, 16]), 0), y, [{ x: 1.2, z: 16, key: 'her' }]);
  check('…and on a robot, if it is there', body.what === 'body' && body.who === 'her' && body.y > 0.6 && body.y < P.tall && beside.what !== 'body', `hit at ${body.y.toFixed(2)} m`);
  let fair = true;
  for (const d of [6, 12, 20, 26]) { const e = fly(launch([0, 1.35, 0], aimAt([0, 1.35, 0], [d, P.chest, 0]), 0), { ...y, covers: [] }, [{ x: d, z: 0, key: 1 }]); if (!e || e.what !== 'body' || Math.abs(e.y - P.chest) > 0.25) fair = false; }
  check('the way to fire allows for the fall: aimed at a chest, the ball comes to the chest — at six metres as at twenty-six', fair, `${P.ball.speed} m/s, falling ${P.ball.gravity} m/s²`);
  check('tall cover hides who stands behind it; the low pieces hide nobody', !sees(y, 0, 0, 20, 0) && sees(y, 0, 0, -20, 0) && sees(y, 0, 3, 20, 3), 'a line of sight');
}
{
  // ---- the paint-bots
  let inYard = true, same = true, loops = true, moved = 0, slow = true;
  for (const n of [50, 51]) {
    const y = makeYard(n), z = makeYard(n);
    for (let k = 0; k < y.teams; k++) for (let b = 0; b < P.size; b++) {
      let last = null;
      for (let t = 0; t <= P.play; t += 0.25) {
        const p = botAt(y, k, b, t), q = botAt(z, k, b, t);
        if (p.x !== q.x || p.z !== q.z || p.yaw !== q.yaw) same = false;
        if (Math.hypot(p.x, p.z) > P.radius - P.body || y.covers.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + P.body - 1e-6)) inYard = false;
        if (last) { const step = Math.hypot(p.x - last.x, p.z - last.z); moved += step; if (step > P.bot.speed * 0.25 * 2.2 + 0.05) slow = false; }
        last = p;
      }
      const loop = y.routes[k][b].loop, a = botAt(y, k, b, 5), c = botAt(y, k, b, 5 + loop);
      if (Math.hypot(a.x - c.x, a.z - c.z) > 1e-6 || !(loop > 8)) loops = false;
    }
  }
  check('the bots walk the same on every page: where one is, is a function of the match and of the clock', same && moved > 200, `${Math.round(moved)} m walked by fifteen bots in two matches`);
  check('…never through cover, never out of the yard, at a walk', inYard && slow, `${P.bot.speed} m/s`);
  check('…and come round to where they began', loops, 'a loop each');
  check('bots make up a team: three less those who play for it', botsOf(0) === 3 && botsOf(1) === 2 && botsOf(3) === 0 && botsOf(5) === 0, `${P.size} a team`);
}
{
  // ---- the player that plays by itself: a match alone, against the bots of the other team
  let hits = 0, shots = 0, walked = 0;
  const y = makeYard(60), me = { x: y.spots[0][1][0], z: y.spots[0][1][1], vx: 0, vz: 0, team: 0 }, out = new Map(), balls = [];
  let ready = 0;
  for (let t = 0; t < P.play; t += 1 / 30) {
    const foes = [];
    for (let k = 1; k < y.teams; k++) for (let b = 0; b < P.size; b++) if (!(out.get(`${k}:${b}`) > t)) foes.push({ ...botAt(y, k, b, t), key: `${k}:${b}` });
    const want = botInput(y, me, foes, t), x0 = me.x, z0 = me.z;
    stepWalk(me, 1 / 30, want.mx, want.mz, y);
    walked += Math.hypot(me.x - x0, me.z - z0);
    if (want.aim && t >= ready) { ready = t + P.ball.every; shots++; const from = [me.x, 1.35, me.z]; balls.push(launch(from, aimAt(from, want.aim), 0)); }
    for (let i = balls.length - 1; i >= 0; i--) { const end = stepBall(balls[i], 1 / 30, y, foes); if (!end) continue; balls.splice(i, 1); if (end.what === 'body') { hits++; out.set(end.who, t + P.out); } }
  }
  check('the player that plays by itself finds the bots of the other team round the cover, and paints some', hits >= 3 && shots > hits && walked > 60, `${hits} hits with ${shots} balls, ${Math.round(walked)} m walked in a match`);
  const B = SERVER.paint;
  check('its board counts the hits of a match, the more the better; nobody paints faster than a ball can be fired', !!B && B.order === 'desc' && B.release === 'paint' && B.min === 1 && B.max >= 100 && B.each >= P.ball.every * 1000 * 0.9 && NAMES.paint === P.name, B ? `between ${B.min} and ${B.max}, ${B.each} ms a hit at the least` : 'no board');
}
done();
