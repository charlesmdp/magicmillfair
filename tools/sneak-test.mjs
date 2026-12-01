// Checks of Robots Can See You, without a browser: its yard stands on a shelf cut out of the northern mountains,
// beyond where one walks and clear of everything else there (each distance measured), its gate at the foot by paths;
// the yard holds together — everything inside its fence, five rooms, three cores each behind what it opens, a way
// through that can be walked; the cones stop at what hides (and at what is low for who crouches); the meter fills
// in half a second in plain sight, slower far away, at once at arm's length, and empties out of sight; a run is
// heard and a robot turns to look, crouching is not; a bolt thrown past the nearest robot clanks on its far side and
// it turns to look there — two a room, given back at each save; it is Shift on every keyboard and each touch of the
// small button on a telephone, and goes to a robot of one's room or in sight, never over a wall; seen and not
// caught, a close call is counted;
// caught, one is put back at the last save with ten seconds
// more; the gates open with their cores; the hiding places of the way are never seen, whatever the clock; the
// player that plays by itself gets through unseen from any moment of the rounds, a clumsy one that runs everywhere
// is caught again and again and still ends at the door, standing still wins nothing; the same at 30 and 144 frames.
// usage: node tools/sneak-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { check, done, ground, ROOT } from './lib/check.mjs';
import { BOARDS as SERVER } from '../server/scores.js';
import { CAVES, STAIRWAY, VILLAGE, NORTH, SKY } from '../src/world/layout/layout.js';
import { course as mineCourse, railAt as mineRail } from '../src/world/zones/games/mine/rules.js';
import { course as coasterCourse, railAt as coasterRail } from '../src/world/zones/games/coaster/rules.js';
import { course as hollowCourse, tunnelAt } from '../src/world/zones/games/hollow/tunnel.js';
import { BAR } from '../src/world/zones/places/bar/plan.js';
import { toWorld as hallAt, room as hallRoom, inCourt } from '../src/world/zones/places/sanctuary/plan.js';
import { HIVE } from '../src/world/zones/games/hive/rules.js';
import { CLEFT } from '../src/world/zones/games/crack/cleft.js';
import { HILL } from '../src/world/zones/games/hill/slope.js';
import { SNEAK, BOXES, CORES, NEED, opened, GATES, SAVES, ROOMS, DOOR, TOWER, VIEWERS, ROBOTS, ROUTE, SHORTEST, BOARD, SHELF, STAIR, poseAt, sight, clear, rateAt, seeRate, reach, stairOf, startRun, stepRun, askBolt, timeOf, coresOf, progressOf, heatOf, botInput, botRun, rnd } from '../src/world/zones/games/sneak/rules.js';

const S = SNEAK, STEP = S.step, TAU = Math.PI * 2, ALL = (1 << CORES.length) - 1; // (every core held)
const fmt = (ms) => `${(ms / 1000).toFixed(1)} s`;
const wrap = (a) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
/** The yard's frame → the world's (as Sneak.js does). */
const toWorld = (x, z) => [S.at.x + x * Math.cos(S.yaw) + z * Math.sin(S.yaw), S.at.z - x * Math.sin(S.yaw) + z * Math.cos(S.yaw)];
/** Runs `st` for `secs` with what `drive(st, input, t)` holds; → the events, each with its second. */
const run = (st, secs, drive, stop) => {
  const input = { x: 0, y: 0, jump: false }, events = [], seen = [];
  for (let t = 0; t < secs - 1e-9; t += STEP) { input.jump = false; drive?.(st, input, t); stepRun(st, STEP, input, events); for (const e of events) seen.push({ ...e, at: st.now }); events.length = 0; if (stop?.(st, seen)) break; }
  return seen;
};
/** A run with one put at (x, z), all cores held or none. */
const put = (x, z, { now = 0, crouch = false, cores = 0 } = {}) => { const st = startRun(now); st.x = x; st.z = z; st.crouch = crouch; st.cores = cores; return st; };
const solidAt = (x, z, r, cores = ALL) => BOXES.some((b) => (b.gate ? !opened(cores, b.gate) : b.k !== 'grass') && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && Math.hypot(x - Math.min(b.x1, Math.max(b.x0, x)), z - Math.min(b.z1, Math.max(b.z0, z))) < r);

const height = await ground();
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/world/world.json'), 'utf8'));
/** Is (x, z) inside the polygon P — the playable bounds (as the collision keeps them: world.json)? */
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
{
  // ---- where it stands: a shelf cut for it in the northern mountains, over the race
  const { hx: HX, hz: HZ, he: HE } = SHELF, c = Math.cos(S.yaw), s = Math.sin(S.yaw); // (the shelf: -HZ … HE along the yard, its bay past the near end)
  /** How far (x, z) of the world is from the shelf, in plan (0: on it). */
  const off = (x, z) => { const a = (x - S.at.x) * c - (z - S.at.z) * s, b = (x - S.at.x) * s + (z - S.at.z) * c; return Math.hypot(Math.max(0, Math.abs(a) - HX), Math.max(0, -HZ - b, b - HE)); };
  let lo = 1e9, hi = -1e9, out = 0, n = 0, fx = [1e9, -1e9], fz = [1e9, -1e9];
  for (let x = -HX; x <= HX; x += 1) for (let z = -HZ; z <= HE; z += 1) { const [wx, wz] = toWorld(x, z), y = height(wx, wz); lo = Math.min(lo, y); hi = Math.max(hi, y); n++; if (!inside(meta.bounds, wx, wz)) out++; fx = [Math.min(fx[0], wx), Math.max(fx[1], wx)]; fz = [Math.min(fz[0], wz), Math.max(fz[1], wz)]; }
  check('the yard stands on a shelf cut for it out of the northern mountains, over the race: all of it beyond where one walks; behind it the rock cut down to its floor (a quarry face), in front a wall down to the slope — neither floating nor sunk',
    out === n && lo < S.deck - 3 && hi > S.deck + 8 && hi - S.deck < 22 && S.deck - lo < 12 && S.at.z < -180,
    `x ${fx[0].toFixed(0)} … ${fx[1].toFixed(0)}, z ${fz[0].toFixed(0)} … ${fz[1].toFixed(0)}; the ground under it ${lo.toFixed(1)} … ${hi.toFixed(1)} m, its floor at ${S.deck} m: a face of ${(hi - S.deck).toFixed(1)} m cut behind it, a wall of ${(S.deck - lo).toFixed(1)} m in front at the most`);
  // what else stands in the mountains — whether its switch is on or off: the lines of the mine train, of the coaster
  // and of the race under the ground; the caves and the hidden bar; The Sanctuary; the stairway and its village; the
  // sky villages on their shelves; Bee Fly where it goes now (-213, 174: a circle of 30 m round it kept clear), Jump the
  // Logs (its slope from x -133 z 89 up to x -121 z 172, its bench and let-go line to z 175, the mouth of the Hollow of
  // the Old Tree at x -124 z 184), Bouncy Rock's needles (x 106 … 123, z 101 … 114), the golden dog and its cove
  const along = (L, at) => { const pts = []; for (let t = 0; t <= L; t += 2) { const p = at(t); pts.push([p.x, p.z]); } return pts; };
  const mc = mineCourse(), cc = coasterCourse(), hc = hollowCourse();
  const hall = []; for (let x = -45; x <= 45; x += 1.5) for (let z = -70; z <= 70; z += 1.5) if (hallRoom(x, z, 0) || inCourt(x, z, 0)) hall.push(hallAt(x, z));
  const near = (pts) => Math.min(...pts.map((p) => off(p[0], p[1])));
  const box = (x0, z0, x1, z1) => { let d = 1e9; for (let x = x0; x <= x1; x += 0.5) for (let z = z0; z <= z1; z += 0.5) d = Math.min(d, off(x, z)); return d; };
  const d = {
    'the mine train': near(along(mc.length ?? mc.total, (t) => mineRail(t, 0, {}))), 'the coaster': near(along(cc.length, (t) => coasterRail(cc, t, {}))), 'the race under the ground': near(along(hc.length ?? hc.total, (t) => tunnelAt(t, {}))),
    'the caves': near(CAVES.flatMap((q) => q.nodes)), 'the hidden bar': near(BAR.cave.nodes), 'The Sanctuary': near(hall), 'the stairway to the village': near(STAIRWAY.points), 'the village': near(VILLAGE.outline),
    'the sky villages, from the edge of their shelves': near(meta.sky.map((q) => [q.x, q.z])) - SKY.pad, 'the circle of 30 m round Bee Fly': off(-213, 174) - 30, 'Bee Fly where it stands today': off(HIVE.at.x, HIVE.at.z),
    'Jump the Logs and the Hollow of the Old Tree': Math.min(box(-136, 86, -118, 176), off(-124, 184), off(HILL.from.x, HILL.from.z)), "Bouncy Rock's needles": Math.min(box(106, 101, 123, 114), off(CLEFT.at.x, CLEFT.at.z)), 'the golden dog and its cove': Math.min(off(NORTH.cove.x, NORTH.cove.z), off(NORTH.ledge.x, NORTH.ledge.z)),
  };
  const least = { 'the mine train': 40, 'the coaster': 60, 'The Sanctuary': 30, 'the sky villages, from the edge of their shelves': 15, 'the caves': 40 };
  check('clear of everything else in the mountains, the switches of the others on or off: tens of metres from the nearest in plan',
    Object.entries(d).every(([k, v]) => v > (least[k] ?? 50)),
    Object.entries(d).sort((p, q) => p[1] - q[1]).map(([k, v]) => `${k} ${v.toFixed(0)} m`).join(', '));
  // the gate: at the foot of the mountain, where one walks — by the track of the race and the lane
  const g = S.gate, hg = height(g.x, g.z), tilt = Math.max(...[[1.7, 0], [-1.7, 0], [0, 1.7], [0, -1.7]].map(([ax, az]) => Math.abs(height(g.x + ax, g.z + az) - hg)));
  const pathOff = (id) => { const P = meta.paths.find((q) => q.id === id); return Math.min(...P.samples.map((q) => Math.hypot(q[0] - g.x, q[1] - g.z))) - P.width / 2; };
  const [sx, sz] = toWorld(SAVES[0].x, SAVES[0].z), race = pathOff('race'), lane = pathOff('lane');
  check('its gate is at the foot of the mountain, on level ground one walks on, a few steps from the track of the race and from the lane — paths that exist —, off both, below where one starts',
    inside(meta.bounds, g.x, g.z) && tilt < 0.6 && race > 3 && race < 15 && lane > 3 && lane < 15 && Math.hypot(g.x - sx, g.z - sz) < 50 && off(g.x, g.z) > 20,
    `(${g.x}, ${g.z}) at ${hg.toFixed(1)} m, ${tilt.toFixed(2)} m of tilt; ${race.toFixed(1)} m from the edge of the race's track, ${lane.toFixed(1)} m from the lane; ${Math.hypot(g.x - sx, g.z - sz).toFixed(0)} m from where one starts, ${(S.deck - hg).toFixed(0)} m below it`);
  // the stair from the arch, made by stairOf as Sneak.js draws it, on the ground as the game reads it (WorldData.heightAt:
  // between the four points of the map round each place), measured on 9 × 25 points of each tread
  const smooth = (x, z) => { const u = x - 0.5, v = z - 0.5, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, at = (a, b) => height(a + 0.5, b + 0.5); return (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv; };
  const yardGround = (x, z) => { const [wx, wz] = toWorld(x, z); return smooth(wx, wz) - S.deck; };
  const st = stairOf(yardGround), W = STAIR.half, L = st.land, last = st.treads[st.treads.length - 1], on = (x, z) => Math.abs(x) < HX && z > -HZ && z < HE;
  let under = 1e9, worst = -1, onShelf = 0, rmin = 1e9, rmax = -1e9, landed = 0;
  st.treads.forEach((t, i) => {
    for (let j = 0; j <= 8; j++) for (let k = 0; k <= 24; k++) { const a = t.a0 + ((t.a1 - t.a0) * j) / 8, w = -W + (2 * W * k) / 24, x = st.foot.x + st.ux * a + st.uz * w, z = st.foot.z + st.uz * a - st.ux * w, d = t.y - yardGround(x, z); if (d < under) { under = d; worst = i; } if (on(x, z)) onShelf++; }
    if (i) { const r = t.y - st.treads[i - 1].y; rmin = Math.min(rmin, r); rmax = Math.max(rmax, r); }
  });
  for (const w of [-W, 0, W]) { const x = st.foot.x + st.ux * st.run + st.uz * w, z = st.foot.z + st.uz * st.run - st.ux * w; if (x >= L.x0 && x <= L.x1 && z >= L.z0 && z <= L.z1) landed++; }
  const wf = toWorld(st.foot.x, st.foot.z), deg = (Math.atan2(st.rise, st.run) * 180) / Math.PI;
  check('the stair from the arch climbs to the shelf in the open: every tread over the ground across all its width and outside the shelf (not under its floor, behind its wall); no step over half a metre; it ends on a landing against the front of the shelf, at the height of its floor',
    under >= 0 && onShelf === 0 && rmin >= 0 && rmax < 0.5 && Math.hypot(wf[0] - g.x, wf[1] - g.z) < 3 && Math.abs(last.y) < 1e-9 && landed === 3 && L.x1 <= -HX && L.x0 < L.x1 && L.z0 > HZ && L.z1 < HE && Math.abs(st.treads[0].y - yardGround(st.foot.x, st.foot.z) - STAIR.step) < 0.1,
    `${st.treads.length} treads over ${st.run.toFixed(1)} m, ${st.rise.toFixed(1)} m up (${deg.toFixed(0)}°): the lowest point ${under.toFixed(2)} m over the ground (tread ${worst}), ${onShelf} points on the shelf; steps of ${rmin.toFixed(2)} to ${rmax.toFixed(2)} m; the landing x ${L.x0.toFixed(1)} … ${L.x1.toFixed(1)}, z ${L.z0.toFixed(1)} … ${L.z1.toFixed(1)}, its top the floor's`);
}
{
  // ---- the yard
  const inside = BOXES.every((b) => b.x0 < b.x1 && b.z0 < b.z1 && b.x0 >= -15.4 - 1e-9 && b.x1 <= 15.4 + 1e-9 && b.z0 >= -32.4 - 1e-9 && b.z1 <= 32.4 + 1e-9);
  const kinds = { tall: 0, low: 0, grass: 0 }; for (const b of BOXES) kinds[b.k]++;
  check('a yard of 30 × 64 m inside its fence: containers and walls that hide, crates and sandbags that hide who crouches, tall grass one hides in', inside && kinds.tall > 30 && kinds.low >= 6 && kinds.grass >= 2 && S.half.x === 15 && S.half.z === 32, `${BOXES.length} boxes: ${kinds.tall} tall, ${kinds.low} low, ${kinds.grass} of grass`);
  const robots = VIEWERS.filter((v) => v.kind === 'robot'), cams = VIEWERS.filter((v) => v.kind === 'cam'), lights = VIEWERS.filter((v) => v.kind === 'light'), beams = VIEWERS.filter((v) => v.kind === 'beam');
  const rooms = new Set(VIEWERS.map((v) => v.room));
  check('what watches it: robots on their rounds (one turns on the spot, one stands and listens), cameras, one searchlight, beams — something in each of its five rooms', robots.length >= 5 && ROBOTS === robots.length && VIEWERS.slice(0, ROBOTS).every((v) => v.kind === 'robot') && cams.length >= 2 && lights.length === 1 && beams.length >= 2 && rooms.size === 5 && ROOMS.length === 5 && robots.some((v) => v.spins) && robots.some((v) => v.still), `${robots.length} robots, ${cams.length} cameras, ${lights.length} searchlight, ${beams.length} beams`);
  // the rounds are the clock's: the same for everybody, and each comes back to where it began
  const back = VIEWERS.filter((v) => v.kind === 'robot').every((v) => { const a = poseAt(v, 12.3, {}), b = poseAt(v, 12.3 + v.period, {}), c = poseAt(v, 12.3 - 3 * v.period, {}); return Math.hypot(a.x - b.x, a.z - b.z) < 1e-6 && Math.abs(wrap(a.yaw - b.yaw)) < 1e-6 && Math.hypot(a.x - c.x, a.z - c.z) < 1e-6; });
  let jump = 0, inBox = 0; for (const v of VIEWERS.slice(0, ROBOTS)) { let was = poseAt(v, 0, {}); for (let t = 0.05; t < v.period + 0.1; t += 0.05) { const p = poseAt(v, t, {}); jump = Math.max(jump, Math.hypot(p.x - was.x, p.z - was.z) / 0.05); if (solidAt(p.x, p.z, 0.3, 0)) inBox++; was = p; } }
  check('the rounds go by the clock alone: each comes back to where it began, no robot ever jumps or walks through anything', back && jump < 2.6 && inBox === 0, `periods ${VIEWERS.slice(0, ROBOTS).map((v) => v.period.toFixed(1)).join(', ')} s; the fastest ${jump.toFixed(1)} m/s`);
  // the way through: every stretch can be walked (the gates open: one holds their cores by then)
  let blocked = 0, length = 0;
  for (let i = 1; i < ROUTE.length; i++) { const a = ROUTE[i - 1], b = ROUTE[i], len = Math.hypot(b.x - a.x, b.z - a.z); length += len; for (let s = 0; s <= len; s += 0.05) if (solidAt(a.x + (b.x - a.x) * s / len, a.z + (b.z - a.z) * s / len, S.body - 0.02)) { blocked++; if (process.env.DEBUG) console.log('blocked', i, a, b, s); } }
  const nearCore = CORES.every((c) => ROUTE.some((n) => Math.hypot(n.x - c.x, n.z - c.z) < S.grab - 0.2)), savesOn = SAVES.every((s) => s.node >= 0 && ROUTE[s.node].h);
  check('a way through that can be walked from the start to the door: past every core and every save, never through anything', blocked === 0 && nearCore && savesOn && ROUTE[ROUTE.length - 1].z < -S.half.z - 0.6 && length > 150, `${ROUTE.length} points, ${length.toFixed(0)} m; as the crow flies ${SHORTEST.toFixed(0)} m`);
  const order = CORES.every((c) => { const g = GATES.find((q) => q.n === c.gate); return g && c.z > g.z; }) && GATES[2].box.z0 < -32 && SAVES.every((s, k) => !k || s.z < SAVES[k - 1].z);
  const door = !opened(1 | 2 | 4, 3) && !opened(1 | 2 | 8, 3) && opened(ALL, 3) && opened(1, 1) && opened(2, 2);
  check('four cores, each on the near side of the gate it opens — the door out wants the last two: the one at the far end of the last alley and the one in its far corner —; five saves, one at the door of each room', order && door && CORES.length === 4 && GATES.length === 3 && SAVES.length === 5, CORES.map((c, k) => `core ${k + 1} at z ${c.z} opens the gate at z ${GATES.find((q) => q.n === c.gate).z.toFixed(1)}`).join('; '));
}
{
  // ---- what hides: the cones stop at it
  const v = VIEWERS[0], p = { x: -13, z: 25.5, yaw: Math.PI / 2 };
  const open = seeRate(v, p, -9, 25.5, false, 0), behind = seeRate(v, p, -9, 28.4, false, 0), back = seeRate(v, p, -14.5, 25.5, false, 0), far = seeRate(v, p, -4.5, 25.5, false, 0), side = seeRate(v, p, -11, 26.9, false, 0);
  check('a robot sees what is in its cone — in front of it, within 8 m, 29° to each side — and not through a container', open > 0 && behind === 0 && back === 0 && far === 0 && side === 0 && Math.abs(reach(-13, 25.5, 0, 8) - 1.6) < 1e-6 && Math.abs(reach(-13, 25.5, Math.PI / 2, 8) - 8) < 1e-6, `in the alley ${open.toFixed(1)}/s; behind the container, behind its back, beyond its reach, beside it: ${behind}, ${back}, ${far}, ${side}`);
  // crates of room A at x -1.2 … 0.2, z 26.3 … 27.1: seen over them standing, hidden behind them crouched
  const q = { x: -6, z: 25.5, yaw: Math.PI / 2 }, stand = seeRate(v, q, 0.7, 26.7, false, 0), low = seeRate(v, q, 0.7, 26.7, true, 0), front = seeRate(v, q, -2, 26.5, true, 0);
  // the tall grass of room C (x -14.6 … -12.2, z -2.6 … 2.2): crouched in it one is not seen, standing one is; it is walked through
  const cam = VIEWERS.find((w) => w.kind === 'cam'), c0 = { x: cam.x, z: cam.z, yaw: Math.atan2(-13.4 - cam.x, 0 - cam.z) }, gs = seeRate(cam, c0, -13.4, 0, false, 0), gl = seeRate(cam, c0, -13.4, 0, true, 0);
  const walk = put(-13.4, 3.4, { cores: ALL }); run(walk, 1.2, (st, i) => { i.y = 1; });
  check('what is low hides who crouches behind it, not who stands; crouched in front of it one is seen; tall grass hides who crouches in it, and is walked through', stand > 0 && low === 0 && front > 0 && gs > 0 && gl === 0 && walk.z < 1.5, `behind the crates: standing ${stand.toFixed(1)}/s, crouched ${low}; in the grass: standing ${gs.toFixed(1)}/s, crouched ${gl}; walked into it to z ${walk.z.toFixed(1)}`);
  // the searchlight is seen from its tower: a crate in its lane casts a shadow for who crouches
  const light = VIEWERS.find((w) => w.kind === 'light'), lp = { x: 7, z: -9.2 }, lit = seeRate(light, lp, 5.7, -8.9, false, 0), shade = seeRate(light, lp, 5.7, -8.9, true, 0), outside = seeRate(light, lp, 7, -14, false, 0);
  const beam = VIEWERS.find((w) => w.kind === 'beam'), on = seeRate(beam, { on: true }, 4.5, 0.4, true, 0), off = seeRate(beam, { on: false }, 4.5, 0.4, true, 0), beside = seeRate(beam, { on: true }, 5.3, 0.4, true, 0);
  check('the searchlight sees who is in its pool of light, but not who crouches in the shadow of a crate; a beam catches at once who crosses it while it is on, crouched or not', lit > 0 && shade === 0 && outside === 0 && on === Infinity && off === 0 && beside === 0 && TOWER.x > 13, `in the pool ${lit.toFixed(1)}/s, in the shadow ${shade}, out of it ${outside}`);
}
{
  // ---- the meter
  const filled = (d, crouch = false) => { const st = put(-13 + d, 25.5, { now: 0, crouch }); const v = VIEWERS[0]; v.phase = 0; let t = 0; const ev = []; const p0 = poseAt(v, 0, {}); for (; t < 3 && !st.caught; t += STEP) { st.now = 1 - STEP; stepRun(st, STEP, { x: 0, y: 0 }, ev); } return { t, p0 }; };
  // (robot 0 at 1 s into its round: it has left (-13, 25.5) eastwards 1 s ago; one stands `d` m ahead of where it is then)
  const at1 = poseAt(VIEWERS[0], 1, {}), near = filled(at1.x + 13 + 1.0).t, mid = filled(at1.x + 13 + 3.5).t, far = filled(at1.x + 13 + 7.6).t;
  check('the meter: full at once at arm\'s length, after half a second in plain sight, after more than a second at the far end of the cone', near <= STEP + 1e-9 && Math.abs(mid - S.see.fill) < 0.03 && far > 0.95 && far < 1.3 && rateAt(1, 8) === Infinity && Math.abs(1 / rateAt(4, 8) - 0.5) < 1e-9, `at 1 m: ${near.toFixed(3)} s; at 3.5 m: ${mid.toFixed(2)} s; at 7.6 m: ${far.toFixed(2)} s`);
  // seen for a quarter of a second, then out of sight: it empties, and one is not caught
  const st = put(at1.x + 3.5, 25.5); let peak = 0; for (let t = 0; t < 0.25; t += STEP) { st.now = 1 - STEP; stepRun(st, STEP, { x: 0, y: 0 }, null); peak = Math.max(peak, st.meter); }
  st.x = -5.25; st.z = 30.8; let empty = 0; for (let t = 0; t < 2 && st.meter > 0; t += STEP) { stepRun(st, STEP, { x: 0, y: 0 }, null); empty = t; }
  check('seen for a moment and gone again: the meter empties, nobody is caught', peak > 0.4 && peak < 0.6 && st.meter === 0 && st.caught === 0 && empty < S.see.drain && heatOf(st) > 0.3, `it rose to ${peak.toFixed(2)}, empty ${empty.toFixed(2)} s later; the music still tense (${heatOf(st).toFixed(2)})`);
}
{
  // ---- the moves: the stick, the button
  const speedOf = (drive, crouch) => { const st = put(-11, 30.8, { crouch }); run(st, 0.8, drive); return st; };
  const ran = speedOf((s, i) => { i.x = 1; }), walked = speedOf((s, i) => { i.x = 0.5; }), crept = speedOf((s, i) => { i.x = 1; }, true), up = speedOf((s, i) => { i.y = 1; });
  check('the stick: pushed fully one runs, gently one walks, crouched one creeps; right is right and up is the way one goes', Math.abs(ran.speed - S.run) < 1e-6 && Math.abs(walked.speed - S.walk * 0.5 / 0.6) < 1e-6 && Math.abs(crept.speed - S.crouch) < 1e-6 && ran.x > -8 && up.z < 30.8 && Math.abs(up.x + 11) < 1e-9 && ran.noise === S.noise && walked.noise === 0 && crept.noise === 0, `${ran.speed.toFixed(1)}, ${walked.speed.toFixed(1)} and ${crept.speed.toFixed(1)} m/s; only the run is heard (${ran.noise} m)`);
  const st = put(-11, 30.8), ev = run(st, 1, (s, i, t) => { i.jump = Math.abs(t - 0.2) < STEP / 2 || Math.abs(t - 0.6) < STEP / 2; }), held = put(-11, 30.8); run(held, 0.5, (s, i, t) => { i.jump = t < STEP; });
  check('the button is pressed, never held: once down, once more up again', ev.filter((e) => e.type === 'crouch').length === 1 && ev.filter((e) => e.type === 'stand').length === 1 && !st.crouch && held.crouch && !st.started, ev.map((e) => e.type).join(', '));
  // a wall stops one; nothing is walked through
  const wall = put(-11, 30.8); run(wall, 3, (s, i) => { i.y = 1; });
  check('a container stops one who walks into it', Math.abs(wall.z - (29.5 + S.body)) < 1e-6 && !solidAt(wall.x, wall.z, S.body - 1e-6, 0), `stopped at z ${wall.z.toFixed(2)}, the container at 29.5`);
}
{
  // ---- noise: a run is heard, and the robot turns to look
  // (the guard of the last room stands at (-1, -21.1) and looks east; one comes from the west, behind its back)
  const g = VIEWERS.findIndex((v) => v.still), from = (drive, crouch) => { const st = put(-9, -21.5, { crouch, cores: ALL }); st.save = 4; const ev = run(st, 2.2, (q, i) => { i.x = 0; if (q.x < -4.6) drive(q, i); }); return { st, ev }; };
  const ranAt = from((s, i) => { i.x = 1; }), crept = from((s, i) => { i.x = 1; }, true), soft = from((s, i) => { i.x = 0.5; });
  const turned = Math.abs(wrap(ranAt.st.look[g] - Math.PI / 2));
  check('a run within 5 m of a robot is heard: it turns to look, and sees; crouched or walking gently, one passes behind its back', ranAt.ev.some((e) => e.type === 'heard' && e.by === g) && turned > 2 && (ranAt.st.caught > 0 || ranAt.st.meter > 0.3) && !crept.ev.some((e) => e.type === 'heard') && crept.st.meter === 0 && !soft.ev.some((e) => e.type === 'heard') && Math.abs(wrap(crept.st.look[g] - Math.PI / 2)) < 1e-6, `at a run: heard, its head turned ${(turned * 57.3).toFixed(0)}°, the meter at ${ranAt.st.meter.toFixed(2)}${ranAt.st.caught ? ' (caught)' : ''}; crouched: ${crept.st.meter}`);
  // … and when the noise stops it turns back to its round
  const st = ranAt.st; run(st, 6, null);
  check('the noise over, the robot turns back to where its round has it', Math.abs(wrap(st.look[g] - Math.PI / 2)) < 1e-6 && st.alert[g] === 0, `${(wrap(st.look[g]) * 57.3).toFixed(0)}°`);
}
{
  // ---- the bolts: thrown past the nearest robot, it clanks on the far side and the robot turns to look there
  // (the patrol of the first alley comes west along it; one waits in the gap at (-5.25, 28.4) — the alley in front of
  // the gap is in its cone, until a bolt makes it look over its shoulder)
  const r = VIEWERS[0];
  let t1 = 0; for (let t = 0; t < r.period; t += 0.005) { const p = poseAt(r, t, {}); if (p.moving && Math.abs(wrap(p.yaw + Math.PI / 2)) < 0.01 && Math.abs(p.x - 0.7) < 0.02) { t1 = t; break; } }
  const spot = [-5.25, 26.3], pt = poseAt(r, t1, {}), seenThen = seeRate(r, pt, spot[0], spot[1], false, 0);
  const st = put(-5.25, 28.4, { now: t1 - 1.8 }), ev = run(st, 1.8, (q, i, t) => { i.toss = t < STEP / 2; });
  const toss = ev.find((e) => e.type === 'toss'), clank = ev.find((e) => e.type === 'clank'), heard = ev.find((e) => e.type === 'heard' && e.by === 0 && e.bolt);
  const p1 = poseAt(r, st.now, {}), looking = Math.abs(wrap(st.look[0] - Math.atan2(st.bx - p1.x, st.bz - p1.z))), seenNow = seeRate(r, { x: p1.x, z: p1.z, yaw: st.look[0] }, spot[0], spot[1], false, 0);
  const past = Math.hypot(st.bx - st.fx, st.bz - st.fz) - Math.hypot(toss ? poseAt(r, t1 - 1.8, {}).x - st.fx : 0, toss ? poseAt(r, t1 - 1.8, {}).z - st.fz : 0);
  check('a bolt is thrown past the nearest robot and clanks just beyond it, half a second later: the robot hears it and turns to look there — the stretch of alley it watched is free for a moment',
    toss?.by === 0 && !!clank && Math.abs(clank.at - toss.at - S.bolt.flight) < 0.02 && !!heard && looking < 0.25 && seenThen > 0 && seenNow === 0 && past > 1.5 && st.bolts === S.bolt.carry - 1 && st.meter === 0,
    `landed ${past.toFixed(1)} m past the robot; ${(clank ? st.now - clank.at : 0).toFixed(1)} s after the clank it looks ${(looking * 57.3).toFixed(0)}° off the bolt; the alley in front of the gap: ${seenThen.toFixed(1)}/s by its round, ${seenNow} now; ${st.bolts} bolt left`);
  run(st, 5, null);
  check('…for two seconds and a half: then it turns back to its round', Math.abs(wrap(st.look[0] - poseAt(r, st.now, {}).yaw)) < 1e-6 && st.alert[0] === 0 && S.bolt.hold >= 2 && S.bolt.hold <= 3.5, `back on its round ${(st.now - clank.at).toFixed(1)} s after the clank at the latest`);
  // one at a time, two a room; none to throw at, none thrown; a save, or being put back, gives them back
  const many = put(-5.25, 28.4, { now: t1 - 1.8 }), ev2 = run(many, 3, (q, i, t) => { i.toss = [0, 0.2, 1.0, 2.0].some((u) => Math.abs(t - u) < STEP / 2); });
  const thrown = ev2.filter((e) => e.type === 'toss' && e.by >= 0).length, empty = ev2.filter((e) => e.type === 'toss' && e.by < 0 && e.left === 0).length;
  const far = put(-11, 30.8, { now: (() => { for (let t = 0; t < r.period; t += 0.05) if (poseAt(r, t, {}).x > 6) return t; return 0; })() }), ev3 = run(far, 0.3, (q, i, t) => { i.toss = t < STEP / 2; });
  const refill = put(11, 19.6); refill.bolts = 0; run(refill, 1, (q, i) => { i.y = 1; });
  const back = put(11, 16.6); back.save = 1; back.bolts = 0; back.now = (() => { for (let t = 0; t < VIEWERS[1].period; t += 0.05) { const p = poseAt(VIEWERS[1], t, {}); if (Math.abs(p.z - 16.4) < 0.01 && p.x > 2 && p.x < 3) return t; } return 0; })(); run(back, 4, null, (q, seen) => seen.some((e) => e.type === 'back'));
  check('one bolt in the air at a time, two a room: a third is not there; with no robot within 12 m nothing is thrown; the next save gives two back, and so does being put back after being caught',
    thrown === 2 && empty === 1 && many.bolts === 0 && ev3.some((e) => e.type === 'toss' && e.by < 0) && far.bolts === S.bolt.carry && refill.save === 1 && refill.bolts === S.bolt.carry && back.backs === 1 && back.bolts === S.bolt.carry,
    `${thrown} thrown of four presses, then "${empty ? 'none left' : '?'}"; far from every robot: ${far.bolts} kept; after the save: ${refill.bolts}; put back: ${back.bolts}`);
  // a close call: seen, the meter well up, and out of sight before it is full
  const close = (secs) => { const q = put(-13 + poseAt(VIEWERS[0], 1, {}).x + 13 + 6, 25.5), seen = []; for (let t = 0; t < secs; t += STEP) { q.now = 1 - STEP; stepRun(q, STEP, { x: 0, y: 0 }, seen); } const peak = q.meter; q.x = -5.25; q.z = 30.8; for (let t = 0; t < 2; t += STEP) { q.now = 1 - STEP; stepRun(q, STEP, { x: 0, y: 0 }, seen); } return { q, peak, ev: seen.filter((e) => e.type === 'close') }; };
  const near = close(0.55), glimpse = close(0.2);
  check('seen until the meter is well up, and out of sight in time: a close call, counted; a mere glimpse is not one', near.ev.length === 1 && near.q.close === 1 && near.q.caught === 0 && near.peak >= S.close && glimpse.ev.length === 0 && glimpse.peak < S.close, `the meter at ${near.peak.toFixed(2)}: close call; at ${glimpse.peak.toFixed(2)}: nothing`);
}
{
  // ---- the second button, as the game reads it (askBolt, once a frame after Input.update(), as main.js and the
  // session do): the real Input of the game (src/core/Input.js), fed what a browser sends — the keys by their place
  // and their letter, the stick and the small button as the HUD sets them (Hud.js, _touch)
  const on = {};
  globalThis.window = { addEventListener: (type, fn) => (on[type] ||= []).push(fn), innerWidth: 800, innerHeight: 600 };
  globalThis.document ??= { addEventListener() {}, pointerLockElement: null };
  globalThis.HTMLInputElement ??= class {}; globalThis.HTMLTextAreaElement ??= class {};
  const { Input } = await import('../src/core/Input.js');
  const inp = new Input({ addEventListener() {} });
  const key = (type, code, k) => on[type]?.forEach((fn) => fn({ code, key: k, repeat: false, ctrlKey: false, metaKey: false, altKey: false, target: {}, preventDefault() {} }));
  const tap = () => { inp.touch.run = !inp.touch.run; }, thumb = (down) => { inp.touch.active = down; inp.touch.y = down ? 1 : 0; if (down) inp.isTouch = true; };
  /** A run begins (its first read, without control, as open() does), then `acts` are played, half a second apart: → how many bolts were asked for. */
  const play = (acts, { toggled = false, touch = false } = {}) => {
    inp.touch.run = toggled; thumb(false); inp.isTouch = touch; inp.keys.clear(); inp.update();
    const was = { held: false, pad: false }; askBolt(inp, was);
    let n = 0; for (const act of acts) { act?.(); for (let f = 0; f < 30; f++) { inp.update(); if (askBolt(inp, was)) n++; } }
    return n;
  };
  const off = play([tap, null, () => thumb(true), () => thumb(false), () => thumb(true), () => thumb(false)], { touch: true });
  const onStick = play([() => thumb(true), tap, () => thumb(false), () => thumb(true), tap, tap, () => thumb(false)], { touch: true });
  const left = play([() => thumb(true), () => thumb(false), () => thumb(true), () => thumb(false), tap], { toggled: true, touch: true });
  const shift = play([() => key('keydown', 'ShiftLeft', 'Shift'), null, () => key('keyup', 'ShiftLeft', 'Shift'), () => key('keydown', 'ShiftRight', 'Shift'), () => key('keyup', 'ShiftRight', 'Shift')]);
  const laptop = play([() => thumb(true), () => thumb(false), () => key('keydown', 'ShiftLeft', 'Shift'), null, () => key('keyup', 'ShiftLeft', 'Shift')], { touch: true });
  // (every letter key, by its place, as a QWERTY and as a French keyboard send it: none throws — among them the keys one walks with on one or the other)
  let letters = 0;
  for (let k = 0; k < 26; k++) { const code = `Key${String.fromCharCode(65 + k)}`, fr = { KeyA: 'q', KeyQ: 'a', KeyZ: 'w', KeyW: 'z', KeyM: ',' }[code] || code[3].toLowerCase(); for (const ch of [code[3].toLowerCase(), fr]) letters += play([() => key('keydown', code, ch), () => key('keyup', code, ch)]); }
  inp.keys.clear(); key('keydown', 'KeyA', 'q'); inp.update(); const frQ = inp.move.x; key('keyup', 'KeyA', 'q'); inp.update();
  check('the bolt on a telephone: each touch of the small button throws one, the thumb on the stick or not; touching or letting go of the stick never throws — nor does a toggle left on from walking about the fair',
    off === 1 && onStick === 3 && left === 1, `thumb off the stick: ${off} for 1 touch; on it: ${onStick} for 3; toggle left on: ${left} for 1 (the stick touched and let go twice in each)`);
  check('the bolt on a keyboard: Shift, once a press however long it is held (on a laptop with a touch screen too); no letter key throws, on a QWERTY or a French keyboard — the key printed Q there is where the others have A, and walks left',
    shift === 2 && laptop === 1 && letters === 0 && frQ === -1, `Shift: ${shift} for 2 presses; with a touch screen: ${laptop} for 1; the 26 letters on both: ${letters}; the French Q walks ${frQ > 0 ? 'right' : 'left'}`);
  // …and the keys the game shows say so, true on both keyboards (src/extras/sneak.js: what plug.js shows, through help.js)
  const said = [...fs.readFileSync(path.join(ROOT, 'src/extras/sneak.js'), 'utf8').matchAll(/'([^']*throw a bolt[^']*)'/g)].map((m) => m[1].split(' · '));
  const board = said.find((l) => l.some((p) => p.includes('W A S D'))) || [], phone = said.find((l) => l !== board) || [], throwBy = (l) => l.find((p) => p.includes('throw a bolt')) || '';
  check('the keys shown say the same: Shift on a keyboard (the same key on every layout), the small button on a telephone; walking, by the keys of a QWERTY and of a French keyboard',
    said.length === 2 && throwBy(board).startsWith('Shift: ') && !/\b[A-Z]\b/.test(throwBy(board).split(':')[0]) && throwBy(phone).startsWith('Small button: ') && board.some((p) => p.includes('W A S D') && p.includes('Z Q S D')), `"${throwBy(board).split(':')[0]}" · "${throwBy(phone).split(':')[0]}" · "${board[0]?.split(':')[0]}"`);
}
{
  // ---- the bolt's robot: the nearest within 12 m of one's own room — behind a container or not: the bolt flies
  // high —, or of another room if one sees it, through its door; never one behind a wall, which would look for nobody
  const room = (z) => (z >= 19 ? 0 : z >= 6 ? 1 : z >= -6 ? 2 : z >= -19 ? 3 : 4), p = {};
  const press = (x, z, now, cores = 0) => { const st = put(x, z, { now: now - STEP, cores }), ev = []; stepRun(st, STEP, { x: 0, y: 0, toss: true }, ev); return { st, e: ev.find((q) => q.type === 'toss') }; }; // (thrown at `now`: the first step of the clock)
  /** Who the bolt went to before: the nearest robot within 12 m, wherever it was. */
  const nearest = (x, z, now) => { let best = -1, bd = S.bolt.reach; for (let i = 0; i < ROBOTS; i++) { poseAt(VIEWERS[i], now, p); const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = i; } } return best; };
  const hidden = (x, z, i, now, cores) => { poseAt(VIEWERS[i], now, p); return VIEWERS[i].room !== room(z) && !clear(x, z, p.x, p.z, false, cores); };
  let presses = 0, over = 0, before = 0, kept = 0, none = 0;
  for (let x = -14.5; x <= 14.5; x += 1) for (let z = -31.5; z <= 31.5; z += 1) {
    if (solidAt(x, z, S.body, ALL)) continue;
    for (let now = 0; now < 30; now += 0.5) {
      const { st, e } = press(x, z, now, ALL); presses++;
      if (e.by >= 0 && hidden(x, z, e.by, now, ALL)) over++;
      const was = nearest(x, z, now); if (was >= 0 && hidden(x, z, was, now, ALL)) { before++; if (e.by < 0) { none++; if (st.bolts === S.bolt.carry && e.left === S.bolt.carry) kept++; } }
    }
  }
  // where the player that plays by itself waits at (4.25, 22.5), the patrol of the first alley walking in, and a robot of the next room, behind the wall, nearer
  let cases = 0, mine = 0, turned = 0;
  for (let now = 0; now < VIEWERS[0].period; now += 0.25) {
    if (nearest(4.25, 22.5, now) < 1 || Math.hypot(poseAt(VIEWERS[0], now, p).x - 4.25, p.z - 22.5) > S.bolt.reach) continue;
    cases++; const st = put(4.25, 22.5, { now }), ev = run(st, 1.2, (q, i, t) => { i.toss = t < STEP / 2; });
    if (ev.find((q) => q.type === 'toss')?.by === 0) mine++; if (ev.some((q) => q.type === 'heard' && q.bolt && q.by === 0)) turned++;
  }
  // under gate 1, open, on the porch of the third room: a robot of the second that one sees through it takes the bolt
  let seenThrough = 0, gotIt = 0;
  for (let now = 0; now < VIEWERS[1].period; now += 0.25) { const b = [1, 2].find((i) => { poseAt(VIEWERS[i], now, p); return Math.hypot(p.x + 11.75, p.z - 5.25) < S.bolt.reach && clear(-11.75, 5.25, p.x, p.z, false, 1); }); if (b === undefined) continue; seenThrough++; const { e } = press(-11.75, 5.25, now, 1); if (e.by >= 0 && VIEWERS[e.by].room === 1) gotIt++; }
  check('a bolt goes to the nearest robot of one\'s room, or of another room seen through its door — never over a wall to one that would look for nobody: from every metre of the yard, every half second of the rounds; with none, nothing is thrown, the bolt kept',
    over === 0 && before > 1000 && none > 0 && kept === none && seenThrough > 4 && gotIt === seenThrough,
    `${presses} presses: ${over} over a wall (before: ${before}); ${none} with no robot of one's room nor in sight, the bolt kept in ${kept}; through the open gate 1: ${gotIt} of ${seenThrough}`);
  check('…so the patrol of the first alley, walking at who waits at (4.25, 22.5), gets the bolt and turns — where a robot of the next room, behind the wall, is nearer',
    cases > 4 && mine === cases && turned === cases, `${cases} moments of its round: the patrol got it ${mine} times and heard it ${turned} times`);
}
{
  // ---- caught: back to the last save, ten seconds more
  const st = put(11, 16.6); st.save = 1; st.started = true; st.clock = 30;
  const r = VIEWERS[1], t0 = (() => { for (let t = 0; t < r.period; t += 0.05) { const p = poseAt(r, t, {}); if (Math.abs(p.z - 16.4) < 0.01 && p.x > 2 && p.x < 3) return t; } return 0; })();
  st.now = t0; const ev = run(st, 4, null, (s, seen) => seen.some((e) => e.type === 'back'));
  const caught = ev.find((e) => e.type === 'caught'), back = ev.find((e) => e.type === 'back');
  check('caught: one stands a moment, is put back at the last save, and ten seconds are added', !!caught && !!back && Math.abs(back.at - caught.at - S.freeze) < 0.02 && st.x === SAVES[1].x && st.z === SAVES[1].z && st.caught === 1 && st.meter === 0 && Math.abs(timeOf(st) - Math.round((st.clock + S.penalty) * 1000)) < 1 && st.backs === 1, caught ? `caught ${(caught.at - t0).toFixed(2)} s after the robot came in sight, back ${(back.at - caught.at).toFixed(2)} s later; ${fmt(timeOf(st))} on the clock` : 'never caught');
  // the gates
  const shut = put(-11, 7.5); run(shut, 1.5, (s, i) => { i.y = 1; });
  const open = put(-11, 7.5, { cores: 1 }); run(open, 1.5, (s, i) => { i.y = 1; });
  const grab = put(-10.8, 12.25); const got = run(grab, 1.5, (s, i) => { i.x = 1; });
  check('a gate stays shut until one holds its core — picked up by walking to it —, then it is walked through; it hides what is behind it while shut', shut.z > 6.3 && open.z < 5.2 && open.save === 2 && got.some((e) => e.type === 'core' && e.n === 1 && e.gate === 1) && grab.cores === 1 && coresOf(grab) === 1 && !clear(-11, 8, -11, 4, false, 0) && clear(-11, 8, -11, 4, false, 1), `shut: stopped at z ${shut.z.toFixed(2)}; open: through to z ${open.z.toFixed(2)}, the save of the next room reached`);
}
{
  // ---- the hiding places of the way: never seen, whatever the clock
  let seen = 0, worst = '';
  for (let k = 0; k < ROUTE.length; k++) {
    const n = ROUTE[k]; if (!n.h) continue;
    for (let t = 0; t < 400; t += 0.07) for (const v of VIEWERS) if (seeRate(v, poseAt(v, t, {}), n.x, n.z, !!n.low, ALL) > 0) { seen++; worst = `point ${k} (${n.x}, ${n.z}) by watcher ${v.i} at ${t.toFixed(1)} s`; }
  }
  check('nothing ever sees the hiding places of the way — the saves among them — at any moment of the rounds', seen === 0, seen ? `${seen} times: ${worst}` : `${ROUTE.filter((n) => n.h).length} places, 400 s of the rounds`);
}
let bots = [];
{
  // ---- the player that plays by itself: from any moment of the rounds
  const starts = [0, 3.7, 8.1, 13.3, 17.9, 23, 31.4, 47.7, 64.2, 101.5, 333.3, 7777.7];
  let reacted = Infinity;
  bots = starts.map((now) => { let sawAt = -1; const st = botRun(now, {}, (s, ev) => { for (const e of ev) if (e.type === 'seen') sawAt = s.now; }); return { now, st, time: st.time, caught: st.caught, tense: st.tense }; });
  void reacted;
  const times = bots.map((b) => b.time), ok = bots.every((b) => b.st.over && !b.st.out && b.time > 0);
  const caught = bots.reduce((a, b) => a + b.caught, 0);
  check('the player that plays by itself gets through from twelve different moments of the rounds: four cores, the door — caught once at the very most in all of them', ok && caught <= 1 && bots.every((b) => coresOf(b.st) === CORES.length && b.st.save === 4 && progressOf(b.st) === 1), `${fmt(Math.min(...times))} to ${fmt(Math.max(...times))}; caught ${caught} times in ${bots.length} runs`);
  check('a run takes two to four minutes of sneaking: long enough, and never the same wait twice', Math.min(...times) > 100_000 && Math.max(...times) < 260_000 && new Set(times).size > 8, times.map(fmt).join(', '));
  // its limits: it never leaves a hiding place less than a quarter of a second after the moment came (it is written so: S.react), and what it does is a person's — the stick and one button
  const st = startRun(5), input = { x: 0, y: 0, jump: false }; let presses = 0, most = 0, steps = 0;
  for (let k = 0; !st.over && k < 400 * 120; k++) { botInput(st, input); if (input.jump) presses++; most = Math.max(most, Math.hypot(input.x, input.y)); stepRun(st, STEP, input, null); steps++; }
  check('it plays with what a person has: a stick never pushed beyond its rim, one button pressed now and then', st.over && most <= 1 + 1e-9 && presses > 4 && presses < 80 && S.react >= 0.25, `${presses} presses of the button in ${fmt(st.time)}`);
}
{
  // ---- a clumsy one, and one who does nothing
  const clumsy = [1, 2, 3, 5, 8, 10].map((seed) => botRun(seed * 11.3, { clumsy: true, seed })); // (one in twelve gets through by luck, never caught: seed 3 here)
  const best = Math.max(...bots.map((b) => b.time));
  check('a clumsy player — it runs everywhere, never crouches, never waits — is caught again and again (five times in six, twice or more), and still ends at the door: a mistake costs seconds, not the run', clumsy.every((st) => st.over && !st.out) && clumsy.filter((st) => st.caught >= 2 && st.time > best + 30_000).length >= 5 && clumsy.reduce((a, st) => a + st.caught, 0) >= 30, clumsy.map((st) => `${fmt(st.time)} (caught ${st.caught} times)`).join(', '));
  const idle = startRun(0); run(idle, 120, null);
  const dither = startRun(0); run(dither, 120, (s, i, t) => { i.x = Math.sin(t * 2) > 0 ? 1 : -1; });
  check('standing still wins nothing: no time runs, nothing is reached; nor does walking up and down at the start', !idle.over && !idle.started && idle.clock === 0 && timeOf(idle) === 0 && !dither.over && dither.save === 0 && dither.started, `idle: ${idle.clock} s; up and down: ${dither.clock.toFixed(0)} s on the clock, still in the first room`);
  // forty that push the stick and the button at random: none ever out of the yard or inside anything, none at the door
  let astray = 0, home = 0, caught = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const st = startRun(seed * 3.1), input = { x: 0, y: 0, jump: false };
    for (let k = 0; k < 60 * 120 && !st.over; k++) { const beat = Math.floor(k / 40); input.x = rnd(seed, beat) * 2 - 1; input.y = rnd(seed, beat + 7777) * 2 - 0.6; input.jump = rnd(seed, k + 99999) < 0.004; stepRun(st, STEP, input, null); if (!(Math.abs(st.x) <= 15) || !(st.z <= 32) || solidAt(st.x, st.z, S.body - 0.01, st.cores) || !Number.isFinite(st.x + st.z + st.meter)) astray++; }
    if (st.over) home++; caught += st.caught;
  }
  check('forty players who push the stick and the button at random: never out of the yard, never inside anything, none gets to the door', astray === 0 && home === 0 && caught > 20, `caught ${caught} times between them`);
}
{
  // ---- the same at any number of frames; the music
  const at = (fps) => { const st = startRun(10), input = { x: 0, y: 0, jump: false }; let t = 0; for (let f = 0; f < 6 * fps; f++) { t = f / fps; input.x = t < 1.1 ? 1 : 0; input.y = t >= 1.1 && t < 1.4 ? 1 : 0; input.jump = Math.abs(t - 2) < 0.5 / fps; stepRun(st, 1 / fps, input, null); } return st; };
  const a = at(120), b = at(30), c = at(144);
  check('the same run at 30, 120 and 144 frames a second', Math.hypot(a.x - b.x, a.z - b.z) < 0.25 && Math.hypot(a.x - c.x, a.z - c.z) < 0.25 && a.crouch && b.crouch && c.crouch && Math.abs(a.clock - b.clock) < 0.05 && Math.abs(a.clock - c.clock) < 0.05, `(${a.x.toFixed(2)}, ${a.z.toFixed(2)}), (${b.x.toFixed(2)}, ${b.z.toFixed(2)}), (${c.x.toFixed(2)}, ${c.z.toFixed(2)})`);
  const fresh = startRun(0), tense = startRun(0); tense.meter = 0.9; const far = startRun(0); far.save = 4; far.cores = ALL;
  check('for its music: calm at the start, tense when nearly seen, a little more as one gets on — always between 0 and 1', heatOf(fresh) < 0.2 && heatOf(tense) > 0.65 && heatOf(far) > heatOf(fresh) + 0.15 && heatOf(far) < 0.5 && [fresh, tense, far].every((s) => heatOf(s) >= 0 && heatOf(s) <= 1), `${heatOf(fresh).toFixed(2)}, ${heatOf(tense).toFixed(2)}, ${heatOf(far).toFixed(2)}`);
}
{
  // ---- its board
  const least = Math.floor(SHORTEST / S.run) * 1000, best = Math.min(...bots.map((b) => b.time));
  const line = { order: 'asc', min: 26_000, max: 1800_000 };
  check('the board of scores in rules.js: its least under what the shortest way takes at a run, its most over the limit of a run', BOARD.order === line.order && BOARD.min === line.min && BOARD.max === line.max && BOARD.min < least && BOARD.min < best * 0.5 && BOARD.max >= S.limit * 1000, `${SHORTEST.toFixed(0)} m as the crow flies: ${fmt(least)} at a run; ${JSON.stringify(BOARD)}`);
  { const B = SERVER.sneak || {}; check('the server keeps its board by the same line (server/scores.js), behind its switch', B.order === BOARD.order && B.min === BOARD.min && B.max === BOARD.max && B.release === 'sneak', JSON.stringify(B)); }
  console.log(`      for the board of scores: sneak: { order: 'asc', min: 26_000, max: 1800_000 }`);
}
void sight; void DOOR;
done();
