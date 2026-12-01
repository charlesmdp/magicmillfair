// Checks of Bee Fly, without a browser: the combs hang where their owner drew a green cross, on the wooded slope
// south of the Great Pond, over a net that is level and over the ground everywhere under it, clear of Jump the Logs
// and of the paths, nothing of it over the sea any more; the trees in its way are few and near, and the camera of a
// run never goes into the ground; the arch is on the slope below the net, looking up at it, a short walk up from
// the path round the pond; every tall post of the net is braced, each brace on free ground, out of the boulders,
// the trunks and the net; a comb is round and whole and nobody leaves it sideways; a cell one touches drops after
// its time and not before, whoever is still on it, and does not come back; one falls from comb to comb and into
// the net; a jump, a jump granted a moment late; the royal jelly throws one back up, once; the bees take the wax
// apart on paths drawn from the seed; a player that plays by itself holds a good while, the same run for the same
// seed and at any frame rate.
// usage: node tools/hive-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import * as THREE from 'three';
import { check, done, ground, ROOT } from './lib/check.mjs';
import { BOARDS as SERVER } from '../server/scores.js';
import { PATHS, LEVELS, GAME_SIGNPOSTS } from '../src/world/layout/layout.js';
import { HILL, slopeAt } from '../src/world/zones/games/hill/slope.js';
import { SPECIES, SPECIES_ORDER } from '../src/world/vegetation/TreeBuilder.js';
import { Rocks } from '../src/world/props/Rocks.js';
import { HIVE, BOARD, BOUND, CELLS, KIND, NEAR, START, APOTHEM, PITCH, holds, cellAt, startRun, stepRun, gone, standing, droneAt, botInput, botRun, idleInput, hammerInput, runnerInput, inTheWay, netPosts } from '../src/world/zones/games/hive/rules.js';

const H = HIVE, C = H.at, N = CELLS.length, B = H.floor, RIM = H.net + 0.12; // (the ring of the net, the widest of it)
const FX = Math.sin(H.view), FZ = Math.cos(H.view), RX = -FZ, RZ = FX;
/** The stick that pushes towards (dx, dz) of the world (the rules read it along the camera). */
const towards = (dx, dz, out) => { const l = Math.hypot(dx, dz) || 1; out.y = (dx * FX + dz * FZ) / l; out.x = (dx * RX + dz * RZ) / l; return out; };
/** Runs `st` for `secs` (or until `stop(st, seen)`); `drive(st, input, t)` pushes the stick. Returns the events, each with its second. */
const run = (st, secs, drive, stop) => {
  const input = { x: 0, y: 0, jump: false }, events = [], seen = [];
  for (let t = 0; t < secs && !st.over; t += H.step) { input.jump = false; drive?.(st, input, t); stepRun(st, H.step, input, events); for (const e of events) seen.push({ ...e, at: st.clock }); events.length = 0; if (stop?.(st, seen)) break; }
  return seen;
};
/** A run begun standing on cell `i` of comb `c`. */
const standOn = (c, i, seed = 1) => { const st = startRun(seed); Object.assign(st, { x: CELLS[i].x, z: CELLS[i].z, y: H.levels[c], on: c, cell: i }); return st; };
const fmt = (ms) => `${(ms / 1000).toFixed(1)} s`;
/** A cell of plain wax of comb `c`, next to the middle; and a plain one next to it. */
const plain = (c) => NEAR[START].find((i) => KIND[c][i] === 0), beside = (c, i) => NEAR[i].find((j) => j !== START && KIND[c][j] === 0);
/** The nearest point of a line of points to (x, z): [distance, x, z]. */
const nearest = (P, x, z) => { let best = [Infinity, 0, 0]; for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))), px = ax + vx * t, pz = az + vz * t, d = Math.hypot(x - px, z - pz); if (d < best[0]) best = [d, px, pz]; } return best; };

const height = await ground();
{
  // ---- where it stands: on the green cross, over the wooded slope south of the Great Pond
  check('the combs hang where their owner drew a green cross: their middle within three metres of (-213, 174)', Math.hypot(C.x + 213, C.z - 174) < 3, `(${C.x}, ${C.z}), the ground ${height(C.x, C.z).toFixed(1)} m over the sea there`);
  // the net: level, over the ground everywhere under it — a head over it at its uphill rim — seven metres under the last comb, as the sea was
  let low = Infinity, high = -Infinity, dry = Infinity;
  for (let k = 0; k < 72; k++) for (const r of [0, 2, 4, 6, 7.6, RIM]) { const a = (k / 72) * Math.PI * 2, g = height(C.x + Math.sin(a) * r, C.z + Math.cos(a) * r); low = Math.min(low, B - g); high = Math.max(high, B - g); dry = Math.min(dry, g); }
  check('the net is slung level over the slope: over the ground everywhere under it, a head over it at its uphill rim, seven metres under the last comb', low > 2 && high < 12 && H.levels.at(-1) === 7 && H.levels[0] === 25, `${B} m over the sea; the ground ${low.toFixed(1)} to ${high.toFixed(1)} m under it; the combs ${H.levels.map((l) => (B + l).toFixed(1)).join(', ')} m over the sea`);
  const pole = [C.x + FX * H.pole, C.z + FZ * H.pole], arch = H.gate;
  const under = Math.min(dry, height(...pole), height(arch.x, arch.z));
  check('nothing of it over the sea, nor over the water of the Great Pond: dry ground under the net, the crook and the arch', under > LEVELS.pondBig + 5, `the lowest ground under them ${under.toFixed(1)} m over the sea (the pond: ${LEVELS.pondBig} m)`);
  // the slope of the logs, its bench and the hollow of the old tree; the paths
  const logs = Math.min(...Array.from({ length: 23 }, (_, k) => { const p = slopeAt(k * 4.2 - 4, 0); return Math.hypot(C.x - p.x, C.z - p.z) - HILL.half; }), Math.hypot(C.x + 124, C.z - 184)) - Math.max(H.pole, RIM);
  const paths = Math.min(...PATHS.map((p) => nearest(p.points, C.x, C.z)[0] - p.width / 2)) - RIM;
  check('clear of Jump the Logs (its slope, its bench, the Hollow of the Old Tree) and of every path', logs > 60 && paths > 30, `${logs.toFixed(0)} m from the logs' ground, ${paths.toFixed(0)} m from the nearest path`);
  // the trees in the way: taken out while the game is on — those of the net, of the pole, of the camera's room
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/world/world.json'), 'utf8')), T = new Float32Array(fs.readFileSync(path.join(ROOT, 'public/assets/world/trees.bin')).buffer.slice(0));
  const out = [];
  for (let i = 0; i < meta.treeCount; i++) { const x = T[i * 6], z = T[i * 6 + 1], tall = SPECIES[SPECIES_ORDER[T[i * 6 + 4]]].height * T[i * 6 + 2]; if (inTheWay(x, z, height(x, z), tall, [[arch.x, arch.z, 2.6]])) out.push(Math.hypot(x - C.x, z - C.z)); }
  check('the trees in its way are taken out — a clearing, not a hole in the wood: a few, all near', out.length >= 6 && out.length <= 30 && Math.max(...out) < 26 && !inTheWay(C.x + 60, C.z, height(C.x + 60, C.z), 30) && inTheWay(C.x + 3, C.z, height(C.x + 3, C.z), 15), `${out.length} trees, all within ${Math.max(...out).toFixed(1)} m of the middle`);
  // the camera of a run: never in the ground, wherever one is on the combs or in the net
  let room = Infinity;
  for (let k = 0; k < 36; k++) for (const r of [0, 3.5, 7.6]) for (const y of [0, ...H.levels]) { const a = (k / 36) * Math.PI * 2, x = C.x + Math.sin(a) * r - FX * H.eye.back, z = C.z + Math.cos(a) * r - FZ * H.eye.back; room = Math.min(room, B + y + H.eye.up - height(x, z)); }
  check('the camera of a run stays well over the slope, on its downhill side', room > 12, `${room.toFixed(1)} m over the ground at the least`);
  // the arch: on the slope below the net, looking up at the combs, a short walk up from the path round the pond
  const hg = height(arch.x, arch.z), tilt = Math.max(...[[1.7, 0], [-1.7, 0]].map(([ax, az]) => Math.abs(height(arch.x + ax * Math.cos(arch.yaw), arch.z - ax * Math.sin(arch.yaw)) - hg)));
  const looks = Math.atan2(C.x - arch.x, C.z - arch.z), apart = Math.hypot(arch.x - C.x, arch.z - C.z);
  const loop = PATHS.find((p) => p.id === 'pondloop'), [walk, wx, wz] = nearest(loop.points, arch.x, arch.z);
  let steep = 0, wet = Infinity; for (let k = 0; k <= 60; k++) { const t = k / 60, x = wx + (arch.x - wx) * t, z = wz + (arch.z - wz) * t, s = Math.hypot(height(x + 0.5, z) - height(x - 0.5, z), height(x, z + 0.5) - height(x, z - 0.5)); steep = Math.max(steep, s); wet = Math.min(wet, height(x, z) - LEVELS.pondBig); }
  check('the arch stands on the slope below the net, its posts level, looking up at the combs', apart > RIM + 3 && apart < 22 && tilt < 0.5 && Math.abs(looks - arch.yaw) < 0.1, `${apart.toFixed(1)} m from the middle, ${(B - hg).toFixed(1)} m under the net`);
  check('one walks up to it from the path round the pond: a short way, never steeper than one can walk, no water', walk < 45 && steep < 0.9 && wet > 0.5, `${walk.toFixed(0)} m from the path, at most ${steep.toFixed(2)} m up per metre`);
  const post = GAME_SIGNPOSTS.filter((p) => p.to.includes('hive')), at = post.map((p) => Math.hypot(p.x - wx, p.z - wz));
  check('a signpost of the games by the path names it where the way up leaves it — and none on the beach any more', post.length >= 1 && Math.min(...at) < 6 && post.every((p) => p.x < -100), post.map((p) => p.id).join(', '));
}
{
  // ---- the posts of the net and their braces, as the view draws them (rules.js: netPosts), among the boulders of the
  // slope as props/Rocks.js lays them — the very class, on the baked maps (no water near the net: none of them is
  // left out there) — and the ground as the game reads it (bilinear). A brace is scenery: out of every boulder as
  // drawn (a boulder is within the unit ball of its own frame), of every trunk, of the other posts and braces, and
  // never in under the net.
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/world/world.json'), 'utf8')), T = new Float32Array(fs.readFileSync(path.join(ROOT, 'public/assets/world/trees.bin')).buffer.slice(0));
  const { data, info } = await sharp(path.join(ROOT, 'public/assets/world/height.png')).raw().toBuffer({ resolveWithObject: true }), [lo, hi] = meta.heightRange, n = info.width, half = n / 2;
  const texel = (i, j) => { const p = (Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))) * info.channels; return ((data[p] * 256 + data[p + 1]) / 65535) * (hi - lo) + lo; };
  const heightAt = (x, z) => { const u = x + half - 0.5, v = z + half - 0.5, i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j, a = texel(i, j), b = texel(i + 1, j), c = texel(i, j + 1), d = texel(i + 1, j + 1); return (a + (b - a) * fx) * (1 - fz) + (c + (d - c) * fx) * fz; };
  const rocks = new Rocks({ data: { meta, heightAt, waterAt: () => -1000, inside: (x, z, m = 0) => Math.abs(x) < half - m && Math.abs(z) < half - m }, materials: {} });
  const posts = netPosts(heightAt, rocks.colliders), tall = posts.filter((p) => B - p.y > 6), deg = (t) => Math.round((t * 180) / Math.PI);
  check('every post of the net taller than six metres is braced out to the slope', tall.length >= 5 && tall.every((p) => p.brace), tall.map((p) => `post ${posts.indexOf(p)}: ${(B - p.y).toFixed(1)} m, ${p.brace ? `braced${p.brace.turn ? ` ${deg(p.brace.turn)}° aside` : ''}` : 'NOT BRACED'}`).join(' · '));
  const lumps = [], m = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  for (const mesh of rocks.group.children) for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); m.decompose(v, q, s); if (Math.hypot(v.x - C.x, v.z - C.z) < RIM + 12) lumps.push([m.clone().invert(), Math.min(s.x, s.y, s.z)]); }
  const trunks = []; for (let i = 0; i < meta.treeCount; i++) { const x = T[i * 6], z = T[i * 6 + 1], sp = SPECIES[SPECIES_ORDER[T[i * 6 + 4]]], k = T[i * 6 + 2]; if (Math.hypot(x - C.x, z - C.z) < RIM + 12) trunks.push([x, z, sp.shrub ? sp.shrub * k : sp.trunk.radius * k * 1.15 + 0.1]); } // (every one round it, even those the game takes out: which of them stay is only known for sure in the running game)
  const braced = posts.filter((p) => p.brace), rod = (p) => Array.from({ length: 41 }, (_, k) => [p.x + (p.brace.x - p.x) * (k / 40), B - 2.2 + (p.brace.y - 0.3 - B + 2.2) * (k / 40), p.z + (p.brace.z - p.z) * (k / 40)]);
  let rock = Infinity, wood = Infinity, other = Infinity, cross = Infinity, under = Infinity;
  for (const p of braced) {
    const pts = rod(p), plan = [[p.x, p.z], [p.brace.x, p.brace.z]];
    for (const [x, y, z] of pts) { under = Math.min(under, Math.hypot(x - C.x, z - C.z) - RIM); for (const [inv, least] of lumps) rock = Math.min(rock, (v.set(x, y, z).applyMatrix4(inv).length() - 1) * least - 0.11); } // (its room at the least: a unit of a boulder's own frame is never shorter in the world than its smallest scale)
    for (const [x, z, r] of trunks) wood = Math.min(wood, nearest(plan, x, z)[0] - r - 0.11);
    for (const o of posts) if (o !== p) other = Math.min(other, nearest(plan, o.x, o.z)[0] - 0.2 - 0.11);
    for (const o of braced) if (o !== p) { const its = rod(o); for (const a of pts) for (const b of its) cross = Math.min(cross, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 0.22); }
  }
  check('each brace stands on free ground: out of every boulder as drawn, of every trunk, of the other posts and braces — and never in under the net', braced.length >= tall.length && rock > 0 && wood > 0 && other > 0 && cross > 0 && under >= 0, `${braced.length} braces (posts ${braced.map((p) => posts.indexOf(p)).join(', ')}); the least room: ${rock.toFixed(2)} m to a boulder, ${wood.toFixed(2)} m to a trunk, ${other.toFixed(2)} m to another post, ${cross.toFixed(2)} m from brace to brace; ${under.toFixed(2)} m outside the ring at the nearest`);
}
{
  // ---- the combs
  const count = (c, k) => KIND[c].filter((v) => v === k).length, caps = [0, 1, 2, 3].map((c) => count(c, 1) / N);
  check('four combs alike, round: every cell within reach of the middle, six neighbours unless on the rim', H.levels.length === 4 && N >= 50 && CELLS.every((c) => Math.hypot(c.x, c.z) <= H.radius + 1e-6) && NEAR.every((n, i) => n.length >= 3 && n.length <= 6 && n.every((j) => NEAR[j].includes(i) && Math.abs(Math.hypot(CELLS[i].x - CELLS[j].x, CELLS[i].z - CELLS[j].z) - PITCH) < 1e-9)), `${N} cells a comb, ${PITCH.toFixed(2)} m from one to the next`);
  let holes = 0, n = 0; for (let x = -H.radius; x <= H.radius; x += 0.17) for (let z = -H.radius; z <= H.radius; z += 0.17) { if (Math.hypot(x, z) > H.radius - H.cell) continue; n++; const i = cellAt(x, z); if (i < 0 || Math.max(Math.abs(x - CELLS[i].x), 0) > H.cell) holes++; }
  check('a comb is whole: no gap in it before one has run on it', holes === 0 && cellAt(H.radius + 3, 0) < 0, `${n} places tried`);
  const apart = [1, 2, 3].every((c) => { const j = CELLS.map((_, i) => i).filter((i) => KIND[c][i] === 2); return j.every((a) => j.every((b) => a === b || Math.hypot(CELLS[a].x - CELLS[b].x, CELLS[a].z - CELLS[b].z) > 5)); });
  check('capped cells on every comb, royal jelly on the three lower ones only, well apart; one begins on a capped cell', count(0, 2) === 0 && count(1, 2) === H.jelly && count(2, 2) === H.jelly && count(3, 2) === H.jelly && apart && caps.every((s) => s > 0.07 && s < 0.22) && KIND[0][START] === 1 && KIND[1][START] === 0 && KIND[2][START] === 0 && KIND[3][START] === 0, `${[0, 1, 2, 3].map((c) => `${count(c, 1)} capped${c ? `, ${count(c, 2)} of jelly` : ''}`).join(' · ')}`);
  // nobody leaves a comb sideways
  let out = 0, far = 0;
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, st = startRun(3); run(st, 4, (q, i) => { towards(Math.sin(a), Math.cos(a), i); i.jump = q.ground && Math.floor(q.clock * 3) % 2 === 0; if (cellAt(q.x, q.z) < 0) out++; far = Math.max(far, Math.hypot(q.x, q.z)); }); }
  check('nobody leaves a comb sideways: who runs at its edge is kept on its outer cells', out === 0 && far > H.radius && far < H.radius + H.cell, `${far.toFixed(2)} m from the middle at most`);
}
{
  // ---- a cell gives way: after its time, not before
  const fell = [];
  for (let c = 0; c < 4; c++) { const st = standOn(c, plain(c)), seen = run(st, 3, null, (q) => !q.ground); fell.push(seen.find((e) => e.type === 'fall')?.at ?? 0); }
  check('a cell one stands on drops after its time and not before: less on each comb down', fell.every((t, c) => t >= H.delay[c] && t < H.delay[c] + 2.5 * H.step), fell.map((t) => `${t.toFixed(3)} s`).join(' · '));
  const capped = KIND[0].findIndex((k) => k === 1), st = standOn(0, capped), seen = run(st, 3, null, (q) => !q.ground);
  check('a capped cell holds much longer', Math.abs(seen.find((e) => e.type === 'fall').at - H.capped) < 2.5 * H.step && holds(0, capped) === H.capped, `${seen.find((e) => e.type === 'fall').at.toFixed(3)} s`);
  // touched, then left: it drops all the same, and stays dropped; the next one drops in its turn
  const from = plain(0), next = beside(0, from), walk = standOn(0, from), when = [];
  run(walk, 2.2, (q, i) => { towards(CELLS[next].x - q.x, CELLS[next].z - q.z, i); if (Math.hypot(CELLS[next].x - q.x, CELLS[next].z - q.z) < 0.15) { i.x = 0; i.y = 0; } if (gone(q, 0, from) && !when[0]) when[0] = q.clock; if (gone(q, 0, next) && !when[1]) when[1] = q.clock; }, (q) => q.on !== 0 && q.ground);
  check('whether one is still on it or not: a cell touched and left drops at its time — and the one run on to, at its own', when[0] >= H.delay[0] && when[0] < H.delay[0] + 2.5 * H.step && when[1] > when[0] && when[1] < when[0] + 0.5 && walk.on === 1, `${when.map((t) => t.toFixed(2)).join(' s, then ')} s`);
  const long = botRun(5).state, back = []; for (let c = 0; c < 4; c++) for (let i = 0; i < N; i++) if (long.drop[c][i] < long.clock && !gone(long, c, i)) back.push(i);
  check('a cell that dropped does not come back', back.length === 0 && [0, 1, 2, 3].every((c) => standing(long, c) < N));
}
{
  // ---- from comb to comb, and into the net
  const st = startRun(1), seen = run(st, 20, null), order = seen.filter((e) => e.type !== 'touch' && e.type !== 'bee').map((e) => `${e.type}${e.comb ?? ''}`).join(' ');
  check('who stands still falls from comb to comb and is in the net within eight seconds', order === 'fall0 land1 fall1 land2 fall2 land3 fall3 net' && st.over && st.time < 8000 && st.time === seen.at(-1).time, `${fmt(st.time)}: ${order}`);
  // a jump
  const up = standOn(0, KIND[0].findIndex((k) => k === 1)); let top = 0; const air = run(up, 2, (q, i, t) => { i.jump = t === 0; top = Math.max(top, q.y - H.levels[0]); }, (q, ev) => ev.some((e) => e.type === 'land')); // (off a capped cell: it is still there when one comes down)
  const flight = air.find((e) => e.type === 'land').at - air.find((e) => e.type === 'jump').at;
  check('a jump: a little over a metre, two thirds of a second', top > 1.1 && top < 1.35 && flight > 0.6 && flight < 0.72, `${top.toFixed(2)} m up, ${flight.toFixed(2)} s`);
  const off = plain(0), to = beside(0, off), hop = standOn(0, off);
  run(hop, 3, (q, i) => { if (q.clock > 0.5 || !q.ground) towards(CELLS[to].x - q.x, CELLS[to].z - q.z, i); i.jump = q.ground && q.on === 0 && q.clock > 0.5 && q.clock < 0.6; }, (q, ev) => ev.some((e) => e.type === 'land'));
  check('off a cell about to drop, a jump lands on the next one', hop.ground && hop.on === 0 && hop.cell === to && hop.jumps === 1 && gone(hop, 0, off), `on it at ${hop.clock.toFixed(2)} s`);
  const late = (after) => { const q = standOn(0, off); let asked = false; run(q, 1.2, (s, i) => { i.jump = !asked && !s.ground && s.clock > H.delay[0] + after; asked ||= i.jump; }); return q.jumps; };
  check('a jump is still granted a moment after the wax has gone — not later', late(0.05) === 1 && late(0.25) === 0);
}
{
  // ---- royal jelly
  const j = KIND[1].findIndex((k) => k === 2), st = standOn(1, j), seen = run(st, 4, null, (q, ev) => ev.some((e) => e.type === 'land'));
  check('the first foot on royal jelly is thrown back up, through the wax, onto the comb above', seen[0]?.type === 'throw' && st.on === 0 && st.ground && st.throws === 1 && Math.hypot(st.x - CELLS[j].x, st.z - CELLS[j].z) < 0.01, `up from the ${H.levels[1]} m comb to the ${H.levels[0]} m one in ${seen.at(-1).at.toFixed(2)} s`);
  const again = standOn(1, j); again.drop[1][j] = 0.4; const second = run(again, 1, null, (q) => !q.ground);
  check('once: jelly that a foot — or a bee — has had is a cell like another, and gives way', again.throws === 0 && !second.some((e) => e.type === 'throw') && second.some((e) => e.type === 'fall'));
}
{
  // ---- the bees
  const st = startRun(7), input = { x: 0, y: 0, jump: false }, events = [], bees = [[], [], [], []];
  for (let t = 0; t < 600 && !st.over; t += H.step) { botInput(st, input); stepRun(st, H.step, input, events); for (const e of events) if (e.type === 'bee') bees[e.comb].push({ cell: e.cell, at: st.clock }); events.length = 0; }
  const onTime = bees.every((list, c) => list.every((b) => { const k = (b.at - H.drone.first[c]) / H.drone.every; return Math.abs(k - Math.round(k)) < 0.02; }));
  const hops = bees.map((list) => list.filter((b, k) => k && NEAR[list[k - 1].cell].includes(b.cell)).length / Math.max(1, list.length - 1));
  check('on each comb a bee takes the wax apart by itself: a cell every so often, most often the one next to the last', onTime && bees.every((l) => l.length > 8) && hops.every((s) => s > 0.5), bees.map((l, c) => `${l.length} cells on comb ${c + 1}`).join(' · '));
  const path = (seed) => { const q = startRun(seed), list = []; run(q, 3.7, (s, i) => { towards(1, 0, i); }, null).forEach((e) => { if (e.type === 'bee') list.push(e.cell); }); return [q.drone.map((d) => d.to).join(','), ...list].join(' '); };
  check('their paths are drawn from the seed of the run: the same for the same seed, others for another', path(4) === path(4) && path(4) !== path(5) && path(5) !== path(6));
  const d = droneAt(startRun(2), 0), q2 = startRun(2); run(q2, 2.5, null); const landed = droneAt(q2, 0);
  check('a bee comes in from beyond the rim, and is seen on the cell it eats', Math.hypot(d.x, d.z) > H.radius && cellAt(landed.x, landed.z) === q2.drone[0].at && landed.up < 0.6, `${Math.hypot(d.x, d.z).toFixed(1)} m out at first`);
}
{
  // ---- a player that plays by itself, and those that do not think
  const runs = []; for (let seed = 1; seed <= 12; seed++) runs.push(botRun(seed));
  const least = Math.min(...runs.map((r) => r.time)), most = Math.max(...runs.map((r) => r.time));
  check('a player that plays by itself holds fifty-five seconds and more, whatever the seed', runs.every((r) => r.over && r.time >= 55000), runs.map((r) => (r.time / 1000).toFixed(0)).join(' · ') + ' s');
  const last = runs.filter((r) => r.state.low === 3).length;
  check('it runs on the four combs — when the bees have left it any of the last —, and takes the jelly now and then', runs.every((r) => r.state.low >= 1 && r.mine > 25) && last >= 5 && runs.some((r) => r.throws > 0), `${Math.round(runs.reduce((a, r) => a + r.mine, 0) / runs.length)} cells of its own a run; on the last comb in ${last} runs of twelve; ${runs.reduce((a, r) => a + r.throws, 0)} throws`);
  const a = botRun(9), b = botRun(9), same = (x, y) => x.time === y.time && x.mine === y.mine && [0, 1, 2, 3].every((c) => x.state.drop[c].every((v, i) => v === y.state.drop[c][i]));
  check('the same run for the same seed', same(a, b) && !same(a, botRun(10)));
  const at = (dt) => { const st = startRun(11), input = { x: 0, y: 0, jump: false }; let acc = 0; for (let t = 0; t < 600 && !st.over; t += dt) { acc += dt; while (acc >= H.step && !st.over) { acc -= H.step; botInput(st, input); stepRun(st, H.step, input, null); } } return st.time; };
  check('the same run at 30 and at 144 frames a second', at(1 / 30) === at(1 / 144) && at(1 / 30) > 0);
  const idle = botRun(1, 600, idleInput).time, hammer = botRun(1, 600, hammerInput).time, wild = [1, 2, 3, 4, 5, 6].map((s) => botRun(s, 600, runnerInput).time);
  check('who only hammers the jump is in the net at once; who runs round without looking, long before the one who thinks', hammer < 8000 && idle < 7500 && Math.max(...wild) < least * 0.8 && Math.min(...wild) > idle, `still: ${fmt(idle)} · hammering: ${fmt(hammer)} · running round: ${wild.map(fmt).join(', ')}`);
  // what nobody can pass: a bee lands on a cell nothing has touched every so often for as long as its comb has one,
  // so there comes a second when every cell of the four combs has been touched; a capped one holds longest; then
  // nothing is left to stand on, and one is in the net a throw and a fall later
  const eaten = Math.max(...H.drone.first) + (N - 1) * H.drone.every, bound = BOUND;
  const greedy = botRun(3, 600, (st, out) => { botInput(st, out); return out; }).state;
  check('a run has an end, whatever one does: the bees have landed on every cell in time, and nobody holds longer than that', bound < 90 && most / 1000 < bound - 5 && [0, 1, 2, 3].every((c) => greedy.drop[c].every((t) => t <= eaten + H.capped + 1e-6 || t === Infinity) && standing(greedy, c) < N), `every cell touched by ${eaten.toFixed(0)} s, in the net by ${bound.toFixed(0)} s at the very latest; the best of the twelve runs: ${fmt(most)}`);
  // (and players that push the stick and the jump at random: none passes that second, none is ever off the wax sideways)
  const rnd = (n, k) => { const v = Math.sin(n * 127.1 + k * 311.7 + 74.7) * 43758.5453; return v - Math.floor(v); };
  let longest = 0, astray = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const st = startRun(seed), input = { x: 0, y: 0, jump: false };
    for (let k = 0; !st.over && k < 120 * 120; k++) { const beat = Math.floor(st.clock * (1 + (seed % 4))); input.x = rnd(seed, beat) * 2 - 1; input.y = rnd(seed, beat + 0.5) * 2 - 1; input.jump = rnd(seed, k) < 0.02 * (seed % 3); stepRun(st, H.step, input, null); if (cellAt(st.x, st.z) < 0 || !Number.isFinite(st.y)) astray++; }
    if (!st.over) astray++;
    longest = Math.max(longest, st.time);
  }
  check('sixty players that push the stick and the jump at random: all in the net before that second, none ever off the wax sideways', astray === 0 && longest > 5000 && longest / 1000 < bound, `the luckiest held ${fmt(longest)}`);
  const line = { order: 'desc', min: Math.floor(Math.min(idle, hammer) / 1000) * 1000, max: Math.ceil(bound) * 1000 };
  check('the board of scores in rules.js is the one these runs give: its least what one gets by not playing, its most the bound of a run', BOARD.order === line.order && BOARD.min === line.min && BOARD.max === line.max && BOARD.max > most, JSON.stringify(BOARD));
  { const S = SERVER.hive || {}; check('the server keeps its board by the same line (server/scores.js), behind its switch', S.order === BOARD.order && S.min === BOARD.min && S.max === BOARD.max && S.release === 'hive' && S.each === 1 && S.unit === 'time', JSON.stringify(S)); }
  console.log(`      for the board of scores: hive: { order: 'desc', min: ${line.min}, max: ${String(line.max).replace(/000$/, '_000')} }`);
}
done();
