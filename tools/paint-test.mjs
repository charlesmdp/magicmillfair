// Checks of Wet Paint, without a browser: a match every three minutes on the shared clock, two teams then three; the
// field on a meadow of the valley — ground one walks, all of it, a gentle slope — and its arch just outside its
// rope; what stands on it is always the same, six parts alike round the middle, of the kinds the oasis has (trees,
// bushes, overturned quads, sheets of iron, drums, crates, tyres, a container); a robot passes everywhere between
// two pieces and never comes back onto cover; one walks, stops at cover and at the rope; a ball flies in a slight
// arc, ends on the grass — on a slope too —, on cover, and on a robot where it stands; the low pieces stop the low
// balls only, and hide nobody; the bots walk the same on every page, never through cover, and come round to where
// they began; they fight each other by the clock, the same on every page; the way to fire allows for the fall;
// bots make up a team; the player that plays by itself finds the others and paints some; the line of its board.
// usage: node tools/paint-test.mjs
import { check, done, ground } from './lib/check.mjs';
import { BOARDS as SERVER } from '../server/scores.js';
import { BOARDS as NAMES } from '../server/catalog.js';
import { BOUNDS } from '../src/world/layout/layout.js';
import { GAMES } from '../src/extras/mates.js';
import { HIGH } from '../src/world/zones/games/high/rules.js';
import { EMPIRE } from '../src/world/zones/games/empire/rules.js';
import { PAINT, TEAMS, KINDS, teamsOf, matchAt, coverOf, makeYard, keepOut, stepWalk, botAt, sees, launch, aimAt, stepBall, botsOf, botInput, duelsOf } from '../src/world/zones/games/paint/rules.js';

const P = PAINT, height = await ground();
const fly = (ball, yard, bodies = []) => { for (let i = 0; i < 400; i++) { const end = stepBall(ball, 1 / 30, yard, bodies); if (end) return end; } return null; };
const inside = (x, z) => { let c = false; for (let i = 0, j = BOUNDS.length - 1; i < BOUNDS.length; j = i++) if ((BOUNDS[j][1] > z) !== (BOUNDS[i][1] > z) && x < ((BOUNDS[i][0] - BOUNDS[j][0]) * (z - BOUNDS[j][1])) / (BOUNDS[i][1] - BOUNDS[j][1]) + BOUNDS[i][0]) c = !c; return c; };

{
  // ---- where it stands
  const g = P.gate, hs = [];
  for (let dx = -3; dx <= 3; dx += 1.5) for (let dz = -3; dz <= 3; dz += 1.5) hs.push(height(g.x + dx, g.z + dz));
  const rx = -Math.cos(g.yaw), rz = Math.sin(g.yaw), posts = [-1, 1].map((s) => height(g.x + rx * s * 1.7, g.z + rz * s * 1.7));
  const apart = Math.min(...[HIGH, EMPIRE].map((o) => Math.hypot(g.x - o.gate.x, g.z - o.gate.z))), out = Math.hypot(g.x - P.at.x, g.z - P.at.z) - P.radius;
  // (through the arch one looks at the field: the way it faces is the way to its middle)
  const faces = Math.cos(Math.atan2(P.at.x - g.x, P.at.z - g.z) - g.yaw);
  check('one asks at an arch just outside the rope of the field, looking at it, on ground one can walk — a gentle slope', inside(g.x, g.z) && Math.min(...hs) > 1 && Math.max(...hs) - Math.min(...hs) < 3.2 && Math.abs(posts[0] - posts[1]) < 0.8 && apart > 8 && out > 1.5 && out < 9 && faces > 0.95, `at ${g.x}, ${g.z}: ${out.toFixed(1)} m outside the rope, the ground between ${Math.min(...hs).toFixed(1)} and ${Math.max(...hs).toFixed(1)} m`);
  let walk = 0, all = 0, lo = 1e9, hi = -1e9, steep = 0;
  for (let a = 0; a < 48; a++) for (const f of [0.2, 0.4, 0.6, 0.8, 1]) {
    const x = P.at.x + Math.cos((a / 48) * Math.PI * 2) * P.radius * f, z = P.at.z + Math.sin((a / 48) * Math.PI * 2) * P.radius * f, h = height(x, z);
    all++; if (inside(x, z)) walk++; lo = Math.min(lo, h); hi = Math.max(hi, h);
    steep = Math.max(steep, Math.hypot(height(x + 1, z) - h, height(x, z + 1) - h));
  }
  // (its north-west edge runs a few metres up the foot of the mountain, past where a visitor walks: those who play are inside its rope)
  check('the field is on our terrain: a meadow of the valley, well above the sea, a slope a robot runs up — nearly all of it ground a visitor may walk, its middle and its arch too', inside(P.at.x, P.at.z) && walk / all > 0.88 && lo > 8 && hi - lo < 10 && steep < 0.32 && Math.hypot(P.at.x, P.at.z) < 400, `${(hi - lo).toFixed(1)} m between its lowest and its highest, ${Math.round(steep * 100)}% at its steepest; ${Math.round((walk / all) * 100)}% of it where a visitor walks`);
  check('what it tells has a kind of its own on the relay, and a number among the games that tell each other', P.kind >= 0 && P.kind <= 15 && ![1, 2, 3, 4, 6, 8, 9, 15].includes(P.kind) && P.kind !== EMPIRE.kind && GAMES.includes('paint'), `kind ${P.kind}`);
}
{
  // ---- matches
  const a = matchAt(P.round * 10 + 5), b = matchAt(P.round * 11 + P.play + 1);
  check('a match every three minutes on the clock everybody shares: played, then a breath', a.n === 10 && a.playing && Math.abs(a.left - (P.play - 5)) < 1e-9 && b.n === 11 && !b.playing && b.left === 0 && P.play < P.round - 10 && P.short >= 20 && P.short < P.play / 3, `${P.play} s of play in ${P.round}`);
  check('two teams in the even matches, three in the odd ones — a colour each', teamsOf(10) === 2 && teamsOf(11) === 3 && a.teams === 2 && b.teams === 3 && TEAMS.length === 3 && new Set(TEAMS.map((t) => t.name)).size === 3, TEAMS.map((t) => t.name).join(', '));
}
{
  // ---- the field
  const cover = coverOf(), sixth = Math.PI / 3, kinds = {};
  for (const c of cover) if (c.part === 0) kinds[c.kind] = (kinds[c.kind] || 0) + 1;
  let alike = true, same = true, clear = true, wide = true, roped = true, based = true;
  for (const c of cover) {
    if (c.kind === 'box') continue;
    // (turned a sixth of a turn round the middle, a piece is on another piece of its kind: the same for every team, wherever its base is)
    const x = c.x * Math.cos(sixth) - c.z * Math.sin(sixth), z = c.x * Math.sin(sixth) + c.z * Math.cos(sixth);
    if (!cover.some((o) => Math.hypot(o.x - x, o.z - z) < 1e-6 && o.kind === c.kind)) alike = false;
  }
  for (const c of cover) {
    for (const o of cover) if (o.piece !== c.piece && Math.hypot(o.x - c.x, o.z - c.z) < o.r + c.r + 2 * P.body + 0.6) wide = false;
    if (Math.hypot(c.x, c.z) + c.r > P.radius - 2 * P.body - 0.9) roped = false;
    if (c.r !== KINDS[c.kind].r || c.h !== KINDS[c.kind].h) alike = false;
  }
  for (let n = 40; n < 46; n++) {
    const y = makeYard(n, height), t = y.teams;
    if (JSON.stringify(y.covers.map((c) => [c.x, c.z, c.kind])) !== JSON.stringify(cover.map((c) => [c.x, c.z, c.kind]))) same = false;
    if (y.covers.some((c) => Math.abs(c.y - height(P.at.x + c.x, P.at.z + c.z)) > 1e-9) || Math.abs(y.h(3, -4) - height(P.at.x + 3, P.at.z - 4)) > 1e-9) same = false;
    for (const c of y.covers) for (const sp of y.spots) for (const [sx, sz] of sp) if (Math.hypot(c.x - sx, c.z - sz) < c.r + 3) clear = false;
    if (y.bases.length !== t || y.spots.some((sp) => sp.length !== P.size) || y.routes.length !== t || y.routes.some((r) => r.length !== P.size)) based = false;
    // (two teams stand as high as each other: their bases are set across the slope)
    if (t === 2 && Math.abs(y.h(y.bases[0].x, y.bases[0].z) - y.h(y.bases[1].x, y.bases[1].z)) > 1.5) based = false;
  }
  check('what stands on the field is of the oasis: trees and bushes, overturned quads, sheets of corrugated iron, drums, crates, tyres — and a container in the middle', ['tree', 'bush', 'quad', 'sheet', 'drums', 'crates', 'tyres'].every((k) => kinds[k] >= 6) && kinds.tree >= 12 && kinds.box === 1 && cover.length >= 55, Object.entries(kinds).map(([k, n]) => `${n} ${k}`).join(', '));
  check('the field is always the same — it stands in the valley for all to see —, on the ground as it is; only the bases change with the number of teams', same && based, `${cover.length} circles of cover`);
  check('every team has the same cover: six parts alike, a sixth of a turn apart — whether two play or three', alike, 'turned round the middle, a piece is on a piece of its kind');
  check('a robot passes between any two pieces, and between a piece and the rope; nothing stands by a base', wide && roped && clear, `${(2 * P.body).toFixed(2)} m wide`);
}
{
  // ---- on foot
  const y = makeYard(42, height), c = y.covers.find((q) => q.kind === 'crates'), st = { x: c.x - c.r - 3, z: c.z, vx: 0, vz: 0 };
  for (let i = 0; i < 90; i++) stepWalk(st, 1 / 30, 1, 0, y);
  const stopped = Math.hypot(st.x - c.x, st.z - c.z);
  check('one walks, and cover stops one', stopped >= c.r + P.body - 1e-6 && stopped < c.r + P.body + 0.6, `${stopped.toFixed(2)} m from the middle of a piece ${c.r.toFixed(2)} m wide`);
  const run = { x: 0, z: 8, vx: 0, vz: 0 };
  let top = 0;
  for (let i = 0; i < 400; i++) { stepWalk(run, 1 / 30, 0, 1, y); top = Math.max(top, Math.hypot(run.vx, run.vz)); }
  check('…and the rope: nobody leaves the field', Math.hypot(run.x, run.z) <= P.radius - P.body && top <= P.run + 1e-6 && top > P.run * 0.95, `${Math.hypot(run.x, run.z).toFixed(1)} m from the middle at the most; ${top.toFixed(1)} m/s`);
  let outside = true;
  for (let i = 0; i < 2000; i++) { const a = i * 2.399, d = (i % 97) / 97 * 34, [x, z] = keepOut(y, Math.cos(a) * d, Math.sin(a) * d); if (Math.hypot(x, z) > P.radius - P.body || y.covers.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + P.body - 1e-6)) outside = false; }
  check('wherever one is put, one is not in a piece of cover', outside, 'two thousand places');
}
{
  // ---- a ball of paint
  const y = { teams: 2, h: () => 0, covers: [{ x: 10, z: 0, y: 0, r: 1, h: 2.2 }, { x: -10, z: 0, y: 0, r: 1, h: 0.95 }], bases: [], spots: [], routes: [] };
  const flat = fly(launch([0, 1.3, 0], [0, -0.05, 1], 0), y), dist = Math.hypot(flat.x, flat.z), level = fly(launch([0, 1.3, 0], [0, 0.03, 1], 0), y);
  check('a ball flies in a slight arc: fired a little down it ends on the grass; fired a little up it flies over the rope, and is spent', flat.what === 'ground' && dist > 12 && dist < 24 && level.what !== 'cover' && Math.hypot(level.x, level.z) > P.radius, `fired a little down from 1.3 m: ${dist.toFixed(1)} m`);
  const cover = fly(launch([0, 1.3, 0], [1, 0, 0], 0), y), over = fly(launch([0, 1.3, 0], [-1, 0, 0], 0), y), under = fly(launch([0, 0.7, 0], [-1, 0, 0], 0), y);
  check('…on a tall piece of cover; over a low piece, unless it flies low', cover.what === 'cover' && cover.cover === 0 && over.what !== 'cover' && under.what === 'cover' && under.cover === 1, `over the low one: ${over.what}`);
  const up = fly(launch([0, 1.3, 0], [0, 1, 0.2], 0), y);
  check('…and one fired at the sky is spent', up.what === 'spent', 'after a while');
  const body = fly(launch([0, 1.3, 0], aimAt([0, 1.3, 0], [0, P.chest, 16]), 0), y, [{ x: 0, z: 16, key: 'her' }]), beside = fly(launch([0, 1.3, 0], aimAt([0, 1.3, 0], [0, P.chest, 16]), 0), y, [{ x: 1.2, z: 16, key: 'her' }]);
  check('…and on a robot, if it is there', body.what === 'body' && body.who === 'her' && body.y > 0.6 && body.y < P.tall && beside.what !== 'body', `hit at ${body.y.toFixed(2)} m`);
  // (on a slope: the grass rises to meet the ball; a robot is hit where it stands, higher up)
  const hill = { ...y, covers: [], h: (x, z) => 0.2 * z };
  const rise = fly(launch([0, 1.3, 0], [0, 0, 1], 0), hill), high = fly(launch([0, 1.3, 0], aimAt([0, 1.3, 0], [0, 0.2 * 16 + P.chest, 16]), 0), hill, [{ x: 0, z: 16, key: 'up' }]), low = fly(launch([0, 1.3, 0], aimAt([0, 1.3, 0], [0, P.chest, 16]), 0), hill, [{ x: 0, z: 16, key: 'up' }]);
  check('on a slope the grass rises to meet the ball, and a robot is hit where it stands: aimed at where it would stand on flat ground, the ball ends in the hill before it', rise.what === 'ground' && rise.z > 4 && rise.z < 9 && Math.abs(rise.y - 0.2 * rise.z) < 1e-9 && high.what === 'body' && high.y > 3.2 && high.y < 3.2 + P.tall && low.what === 'ground', `level along a rise of one in five: the grass after ${rise.z.toFixed(1)} m; a robot sixteen metres up it, hit at ${high.y.toFixed(2)} m`);
  let fair = true;
  for (const d of [6, 12, 20, 26]) { const e = fly(launch([0, 1.35, 0], aimAt([0, 1.35, 0], [d, P.chest, 0]), 0), { ...y, covers: [] }, [{ x: d, z: 0, key: 1 }]); if (!e || e.what !== 'body' || Math.abs(e.y - P.chest) > 0.25) fair = false; }
  check('the way to fire allows for the fall: aimed at a chest, the ball comes to the chest — at six metres as at twenty-six', fair, `${P.ball.speed} m/s, falling ${P.ball.gravity} m/s²`);
  check('tall cover hides who stands behind it; the low pieces hide nobody', !sees(y, 0, 0, 20, 0) && sees(y, 0, 0, -20, 0) && sees(y, 0, 3, 20, 3), 'a line of sight');
  check('twelve balls, then one reloads — and nobody fires faster than the board of scores believes', P.clip === 12 && P.reload > 0.8 && P.reload < 2.5 && P.ball.every >= 0.3, `${P.clip} balls, ${P.reload} s to reload`);
}
{
  // ---- the paint-bots
  let inYard = true, same = true, loops = true, moved = 0, slow = true, reach = 1e9;
  for (const n of [50, 51]) {
    const y = makeYard(n, height), z = makeYard(n, height);
    for (let k = 0; k < y.teams; k++) for (let b = 0; b < P.size; b++) {
      let last = null;
      for (let t = 0; t <= P.play; t += 0.25) {
        const p = botAt(y, k, b, t), q = botAt(z, k, b, t);
        if (p.x !== q.x || p.z !== q.z || p.yaw !== q.yaw) same = false;
        if (Math.hypot(p.x, p.z) > P.radius - P.body || y.covers.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + P.body - 1e-6)) inYard = false;
        if (last) { const step = Math.hypot(p.x - last.x, p.z - last.z); moved += step; if (step > P.bot.speed * 0.25 * 2.2 + 0.05) slow = false; }
        reach = Math.min(reach, Math.hypot(p.x, p.z));
        last = p;
      }
      const loop = y.routes[k][b].loop, a = botAt(y, k, b, 5), c = botAt(y, k, b, 5 + loop);
      if (Math.hypot(a.x - c.x, a.z - c.z) > 1e-6 || !(loop > 8)) loops = false;
    }
  }
  check('the bots walk the same on every page: where one is, is a function of the match and of the clock', same && moved > 200, `${Math.round(moved)} m walked by fifteen bots in two matches`);
  check('…never through cover, never out of the field, at a walk — and as far as its middle, where the others come from', inYard && slow && reach < 12, `${P.bot.speed} m/s; ${reach.toFixed(1)} m from the middle at the nearest`);
  check('…and come round to where they began', loops, 'a loop each');
  check('bots make up a team: three less those who play for it', botsOf(0) === 3 && botsOf(1) === 2 && botsOf(3) === 0 && botsOf(5) === 0, `${P.size} a team`);
  // (their own fight: by the clock, the same on every page)
  let alike = true, fairShots = true, shots = 0, hits = 0; const by = [0, 0, 0];
  for (const n of [50, 51]) {
    const y = makeYard(n, height), z = makeYard(n, height);
    for (let s = 0; s < Math.floor(P.play / P.bot.slot); s++) {
      const d = duelsOf(y, s);
      if (JSON.stringify(d) !== JSON.stringify(duelsOf(z, s))) alike = false;
      for (const q of d) {
        shots++; if (q.hit) { hits++; by[q.team]++; }
        const a = botAt(y, q.from >> 3, q.from & 7, q.at), b = botAt(y, q.to >> 3, q.to & 7, q.at), far = Math.hypot(a.x - b.x, a.z - b.z);
        if (q.from >> 3 === q.to >> 3 || q.team !== q.from >> 3 || far > P.bot.sight || !sees(y, a.x, a.z, b.x, b.z) || q.at < s * P.bot.slot || q.at >= (s + 1) * P.bot.slot || !(q.land > q.at)) fairShots = false;
      }
    }
  }
  check('the paint-bots fight each other by the clock, the same on every page: each fires, in its turn, at a bot of another team that it sees — and paints it now and then', alike && fairShots && shots > 150 && hits >= 8 && hits < shots * 0.3 && by[0] > 0 && by[1] > 0, `${shots} balls in two matches, ${hits} of them hits (${by.join(' / ')})`);
}
{
  // ---- the player that plays by itself: a match alone, against the bots of the other team
  let hits = 0, shots = 0, walked = 0;
  const y = makeYard(60, height), me = { x: y.spots[0][1][0], z: y.spots[0][1][1], vx: 0, vz: 0, team: 0 }, out = new Map(), balls = [];
  let ready = 0;
  for (let t = 0; t < P.play; t += 1 / 30) {
    const foes = [];
    for (let k = 1; k < y.teams; k++) for (let b = 0; b < P.size; b++) if (!(out.get(`${k}:${b}`) > t)) foes.push({ ...botAt(y, k, b, t), key: `${k}:${b}` });
    const want = botInput(y, me, foes, t), x0 = me.x, z0 = me.z;
    stepWalk(me, 1 / 30, want.mx, want.mz, y);
    walked += Math.hypot(me.x - x0, me.z - z0);
    if (want.aim && t >= ready) { ready = t + P.ball.every; shots++; const from = [me.x, y.h(me.x, me.z) + 1.35, me.z]; balls.push(launch(from, aimAt(from, want.aim), 0)); }
    for (let i = balls.length - 1; i >= 0; i--) { const end = stepBall(balls[i], 1 / 30, y, foes); if (!end) continue; balls.splice(i, 1); if (end.what === 'body') { hits++; out.set(end.who, t + P.out); } }
  }
  check('the player that plays by itself finds the bots of the other team round the cover, on the slope, and paints some', hits >= 3 && shots > hits && walked > 60, `${hits} hits with ${shots} balls, ${Math.round(walked)} m walked in a match`);
  const B = SERVER.paint;
  check('its board counts the hits of a match, the more the better; nobody paints faster than a ball can be fired', !!B && B.order === 'desc' && B.release === 'paint' && B.min === 1 && B.max >= 100 && B.each >= P.ball.every * 1000 * 0.9 && NAMES.paint === P.name, B ? `between ${B.min} and ${B.max}, ${B.each} ms a hit at the least` : 'no board');
}
done();
