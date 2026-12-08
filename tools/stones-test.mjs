// Checks of the stepping stones (src/extras/stones.js), in the running game (a headless browser): as the game is
// delivered the wicket at the far end of the pier is shut and nothing of them is in the world; switched on without
// the volcano, nothing is built either; with the volcano, the wicket opens and the player — walked by the game's
// own controller, at a walk and then slowly, never jumping — goes down the stair to the low landing and from stone
// to stone to the shelf at the foot of the cone with dry feet; the game is asked for there, and one is put back
// there when the round is over (under the arch of the pier: on the pier); who is in the water climbs out on a
// stone, on the shelf, on the low landing; the rails of the stair hold, and nobody walks or swims into the cone.
// It keeps two pictures: tools/preview/stones-from-the-pier.png and stones-from-the-sea.png.
// usage: node tools/stones-test.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stubOutside } from './lib/outside.mjs';
import { PIER, WICKET, pierToWorld } from '../src/world/layout/layout.js';
import { STONES } from '../src/world/zones/places/Stones.js';
import { LAVA, CONE } from '../src/world/zones/games/lava/rules.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };
const r2 = (v) => +v.toFixed(2);

// ---- the plan alone (no browser)
check('the wicket is one bay of the railing at the far end of the pier, wide enough to walk through, before the arch of the volcano',
  WICKET.v1 - WICKET.v0 > 2.2 && WICKET.v1 - WICKET.v0 < 3.2 && WICKET.v0 > -PIER.headWidth / 2 && WICKET.v0 < -6 && WICKET.v1 > -6, { from: r2(WICKET.v0), to: r2(WICKET.v1) });
check('what one steps on stands low enough over the sea for a swimmer to climb onto it (under 0.4 m): the low landing, the stones, the shelf',
  STONES.low < 0.4 && STONES.top[1] < 0.4 && STONES.shelfTop < 0.4 && STONES.top[0] > 0.15, { landing: STONES.low, stones: STONES.top, shelf: STONES.shelfTop });
check('a hand of water shows between two stones, and the way is carried over it — a strip narrower than a stone: one walks or runs across without a jump, and off it is the sea', STONES.gap >= 0.2 && STONES.gap <= 0.32 && STONES.carry >= 0.25 && STONES.carry < STONES.r[0] * 0.866, { water: STONES.gap, strip: 2 * STONES.carry, narrowestStone: r2(2 * STONES.r[0] * 0.866) });

const { chromium } = createRequire(import.meta.url)('playwright');
const { createServer } = await import('vite');
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5247, strictPort: false, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const context = await browser.newContext({ viewport: { width: 1100, height: 700 } });
await stubOutside(context);
const page = await context.newPage(), errors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/api\/|404|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errors.push(e.message));
try {
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?q=low`);
  await page.waitForSelector('.card.ready', { timeout: 240000 });
  await page.mouse.click(5, 5); // (the story told as the page opens is cut short: a click reveals the gate)
  await page.fill('#mmf-name', 'Player', { timeout: 180000 });
  await page.click('.go', { timeout: 180000 });
  await page.waitForFunction(() => window.__mmf && window.__mmf.input.enabled, null, { timeout: 60000 });
  const frames = (n) => page.evaluate((n) => new Promise((res) => { const app = window.__mmf, t = app.frames + n; const tick = () => (app.frames >= t ? res() : requestAnimationFrame(tick)); tick(); }), n);
  // The player, walked by the game's own controller (as tools/walk-test.mjs does): the stick held towards each
  // point in turn, `pace` of the way down (1: a walk), never a jump. → where one ends, and what happened on the way.
  const walk = (from, points, pace = 1, near = 0.3, run = false) => page.evaluate(([from, points, pace, near, run]) => {
    const { player, input, world } = window.__mmf, dt = 1 / 60, out = { swam: false, low: Infinity, lowAt: null, high: -Infinity, frames: 0 };
    if (from) player.teleport(from[0], from[1], from[2] || 0, from[3]);
    for (const [k, [tx, tz]] of points.entries()) for (let f = 0; f < 1500; f++) {
      const dx = tx - player.pos.x, dz = tz - player.pos.z, d = Math.hypot(dx, dz);
      if (d < near) break;
      input.move.x = (dx / d) * pace; input.move.y = (-dz / d) * pace; input.run = run; input.jump = false;
      player.update(dt, 0, true);
      out.swam ||= player.swimming; out.high = Math.max(out.high, player.pos.y); out.frames++;
      if (player.pos.y < out.low) { out.low = player.pos.y; out.lowAt = [k, +player.pos.x.toFixed(2), +player.pos.z.toFixed(2)]; } // (where one was lowest: on the way to which point)
    }
    input.move.x = 0; input.move.y = 0; input.run = false;
    for (let f = 0; f < 20; f++) player.update(dt, 0, true); // (one comes to a stop)
    return { ...out, x: player.pos.x, y: player.pos.y, z: player.pos.z, grounded: player.grounded, swimming: player.swimming, sea: world.data.waterAt(player.pos.x, player.pos.z) };
  }, [from, points, pace, near, run]);
  const at = (p, [x, z], r = 0.6) => Math.hypot(p.x - x, p.z - z) < r;
  const L = PIER.length, mid = (WICKET.v0 + WICKET.v1) / 2, before = pierToWorld(L - 3, mid), beyond = pierToWorld(L + 1.2, mid);

  // ---- as the game is delivered
  const plain = await page.evaluate(() => { const a = window.__mmf, w = a.world.scene.getObjectByName('pier-wicket'); return { stones: !!a.world.scene.getObjectByName('stones'), wicket: !!w && w.visible, rail: a.world.wicketRail?.[6] }; });
  let p = await walk([before[0], before[1], 0], [beyond]);
  const edge = (q) => { const dx = q.x - PIER.rootX, dz = q.z - PIER.rootZ; return dx * Math.cos(PIER.heading) + dz * Math.sin(PIER.heading); }; // (how far along the pier)
  check('as the game is delivered nothing of them is in the world, the wicket is shut — its rails are there, and they hold: who walks at them stays on the deck',
    !plain.stones && plain.wicket && plain.rail < 1e8 && edge(p) < L - 0.3 && Math.abs(p.y - PIER.deckY) < 0.05, { ...plain, along: r2(edge(p)), end: L });

  // ---- switched on without the volcano: nothing
  await page.evaluate(() => import('/src/extras/index.js').then(({ loadExtras }) => loadExtras(window.__mmf, { stones: true })));
  await frames(90);
  const alone = await page.evaluate(() => { const a = window.__mmf, w = a.world.scene.getObjectByName('pier-wicket'); return { built: !!a.extras.stones?.built, stones: !!a.world.scene.getObjectByName('stones'), wicket: !!w && w.visible }; });
  check('switched on while the volcano is not there, nothing is built and the wicket stays shut', !alone.built && !alone.stones && alone.wicket, alone);

  // ---- with the volcano
  await page.evaluate(() => import('/src/extras/index.js').then(({ loadExtras }) => loadExtras(window.__mmf, { lava: true, stones: true })).then(() => window.__mmf.extrasBuilt()));
  await page.waitForFunction(() => !!window.__mmf.extras.stones?.built, null, { timeout: 120000 });
  await frames(6);
  const made = await page.evaluate(() => {
    const a = window.__mmf, s = a.extras.stones.built, g = a.world.scene.getObjectByName('stones'), w = a.world.scene.getObjectByName('pier-wicket');
    let tris = 0, meshes = 0; g?.traverse((o) => { if (o.isMesh) { meshes++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
    const sea = a.world.data.waterAt(s.tops[0][0], s.tops[0][1]);
    const gaps = s.tops.slice(1).map((t, k) => Math.hypot(t[0] - s.tops[k][0], t[1] - s.tops[k][1]) - (t[2] + s.tops[k][2]) * 0.866);
    const floor = (q) => a.world.collision.groundAt(q.x, q.z, s.gate.y + 1);
    return { group: !!g, tris, meshes, wicket: !!w && w.visible, rail: a.world.wicketRail[6], tops: s.tops, sea, gaps, way: s.way, gate: s.gate, gates: a.extras.lava.gates.length, moved: !!a.extras.stones.moved, pierArch: a.extras.lava.pierArch?.visible, spots: [s.boardSpot, s.rollSpot].map((q) => ({ ...q, floor: floor(q) })), depth: s.tops.map((t) => a.world.data.waterAt(t[0], t[1]) - a.world.data.heightAt(t[0], t[1])) };
  });
  check('with the volcano they are built: one group in the scene, few meshes, 12,000 triangles at the most; the wicket is open — its rails gone, and what held one behind them',
    made.group && made.meshes <= 12 && made.tris > 800 && made.tris <= 12000 && !made.wicket && made.rail > 1e8, { meshes: made.meshes, triangles: made.tris, wicket: made.wicket });
  const tops = made.tops, far = Math.hypot(made.way.on[0] - made.way.off[0], made.way.on[1] - made.way.off[1]);
  check('the causeway: six stones and more from the low landing to the shelf, each a short stride from the last — the same water between them, and before the shelf — over deep water',
    tops.length >= 6 && made.gaps.every((g) => Math.abs(g - STONES.gap) < 0.03) && made.way.left > 0.1 && made.way.left < STONES.gap + 0.1 && tops.every((t) => t[3] - made.sea < 0.4 && t[3] - made.sea > 0.15) && Math.min(...made.depth) > 1.3,
    { stones: tops.length, metres: r2(far), gaps: [r2(Math.min(...made.gaps)), r2(Math.max(...made.gaps))], lastGap: r2(made.way.left), over: [r2(Math.min(...tops.map((t) => t[3] - made.sea))), r2(Math.max(...tops.map((t) => t[3] - made.sea)))], depth: r2(Math.min(...made.depth)) });
  check('the stair: a riser of a hand and a half, from the deck to a landing just over the sea', made.way.rise > 0.14 && made.way.rise < 0.19 && made.way.lowY - made.sea < 0.4 && made.way.lowY - made.sea > 0.2, { riser: r2(made.way.rise), landingOverTheSea: r2(made.way.lowY - made.sea) });

  // ---- on foot, never a jump: through the wicket, down the stair, from stone to stone, onto the shelf
  const route = [made.way.top, made.way.foot, made.way.low, made.way.off, ...tops.map((t) => [t[0], t[1]]), [made.gate.x, made.gate.z]];
  for (const [pace, name, run] of [[1, 'at a walk', false], [0.4, 'slowly (the stick pushed less than half way)', false], [1, 'at a run', true]]) {
    p = await walk([before[0], before[1], 0], route, pace, run ? 0.55 : 0.3, run);
    check(`${name}, without a jump: through the wicket, down the stair, from stone to stone and onto the shelf — with dry feet, never under the level of the stones`,
      at(p, [made.gate.x, made.gate.z], 1.2) && !p.swam && p.grounded && Math.abs(p.y - made.gate.y) < 0.05 && p.low > made.sea + 0.2 && Math.abs(p.high - PIER.deckY) < 0.05, { at: [r2(p.x), r2(p.y), r2(p.z)], swam: p.swam, lowest: r2(p.low - made.sea), lowestAt: p.lowAt, frames: p.frames });
  }
  // (the pictures, from where one stands and from the sea)
  fs.mkdirSync(path.join(ROOT, 'tools/preview'), { recursive: true });
  const shot = async (name, cam) => { await page.evaluate((c) => window.__mmf.setCam(...c), cam); await frames(40); await page.screenshot({ path: path.join(ROOT, `tools/preview/${name}.png`) }); };
  {
    // (from the wicket, over the stair: the stones and the foot of the cone)
    const eye = pierToWorld(L - 1.6, WICKET.v0 + 0.5), k0 = Math.floor(tops.length / 2), look = tops[k0], h = PIER.deckY + 2.5, far0 = Math.hypot(look[0] - eye[0], look[1] - eye[1]);
    await shot('stones-from-the-pier', [eye[0], h, eye[1], (Math.atan2(-(look[0] - eye[0]), -(look[1] - eye[1])) * 180) / Math.PI, (Math.atan2(made.sea - h, far0) * 180) / Math.PI + 6]);
    const k = Math.floor(tops.length / 2), sx = tops[k][0] + 9, sz = tops[k][1] + 15, syaw = (Math.atan2(-(tops[k][0] - 3 - sx), -(tops[k][1] - sz)) * 180) / Math.PI;
    await shot('stones-from-the-sea', [sx, made.sea + 4.2, sz, syaw, -10]);
  }

  // ---- off the stones is the sea: a step to the side from the middle of the causeway
  {
    const k = Math.floor(tops.length / 2), t = tops[k], nx = -(tops[k + 1][1] - t[1]), nz = tops[k + 1][0] - t[0], n = Math.hypot(nx, nz);
    const off = await walk([t[0], t[1], 0, t[3]], [[t[0] + (nx / n) * 2.2, t[1] + (nz / n) * 2.2]], 1, 0.3);
    check('off the stones is the sea: who steps to the side of one is in the water, swimming', off.swimming && !off.grounded && off.y < made.sea - 0.5, { swimming: off.swimming, y: r2(off.y - made.sea) });
  }
  // ---- the game is asked for at the foot of the cone, and one is put back there
  const asked = await page.evaluate(async ([gate, arch]) => {
    const a = window.__mmf, { player, world } = a, lava = a.extras.lava, out = {};
    const offer = () => { for (const src of world.actionSources) { const o = src(player); if (o) return o.label; } return ''; };
    player.teleport(gate.x, gate.z, gate.yaw, gate.y);
    out.near = lava.near(player.pos.x, player.pos.z); out.offer = offer();
    out.started = !!a.labGames.lava.start();
    out.inside = Math.hypot(player.pos.x - 188, player.pos.z - 8) < 14;
    a.labGames.lava.leave(false);
    out.back = [player.pos.x, player.pos.y, player.pos.z]; out.driver = !!player.driver;
    // (and under the arch of the pier, as before: back on the pier)
    player.teleport(arch.x, arch.z, arch.yaw);
    out.archOffer = offer();
    a.labGames.lava.start(); a.labGames.lava.leave(false);
    out.pier = [player.pos.x, player.pos.y, player.pos.z];
    return out;
  }, [made.gate, await page.evaluate(() => window.__mmf.extras.lava.gate)]);
  const arch = await page.evaluate(() => window.__mmf.extras.lava.gate);
  {
    // (where the game's boards go when the stones are there as the page opens — tools/door-test.mjs looks at that
    // case in the running game: beside the arch of the shelf, on the shelf, looking at who comes over the stones)
    const g = made.gate, on = made.way.on, face = [on[0] - g.x, on[1] - g.z], fl = Math.hypot(...face);
    const side = made.spots.map((q) => { const dx = q.x - g.x, dz = q.z - g.z; return { along: (dx * -face[1] + dz * face[0]) / fl, out: (dx * face[0] + dz * face[1]) / fl, looks: (Math.sin(q.yaw) * face[0] + Math.cos(q.yaw) * face[1]) / fl, floor: q.floor }; });
    check('beside the arch of the shelf there is room for the board of the game and for the board of its sponsors: each on the shelf, one to each side of the arch and clear of it, looking at who comes over the stones',
      side.length === 2 && side.every((q) => Math.abs(q.floor - g.y) < 0.02 && q.looks > 0.99 && Math.abs(q.along) < STONES.shelf[0] / 2) && side[0].along * side[1].along < 0 && Math.abs(side[0].along) > 1.5 + 1.9 && Math.abs(side[1].along) > 1.5 + 1.25 && STONES.shelf[0] / 2 - Math.abs(side[0].along) > 1.9 && STONES.shelf[0] / 2 - Math.abs(side[1].along) > 1.25,
      side.map((q) => ({ along: r2(q.along), out: r2(q.out), floor: r2(q.floor - g.y) })));
  }
  check('switched on after the volcano, as here — the boards of the game already stand on the pier —, everything of the game stays there and the shelf is one more place to ask at: the game is offered on it as under the arch of the pier; the round over, one is put back where one asked — on the shelf, or on the pier',
    made.gates === 2 && !made.moved && made.pierArch === true && asked.near && asked.offer.includes(LAVA.name) && asked.started && asked.inside && !asked.driver && Math.hypot(asked.back[0] - made.gate.x, asked.back[2] - made.gate.z) < 0.05 && Math.abs(asked.back[1] - made.gate.y) < 0.05
    && asked.archOffer.includes(LAVA.name) && Math.hypot(asked.pier[0] - arch.x, asked.pier[2] - arch.z) < 0.05 && Math.abs(asked.pier[1] - PIER.deckY) < 0.05, { offer: asked.offer.slice(0, 40), back: asked.back.map(r2), pier: asked.pier.map(r2) });

  // ---- who is in the water climbs out: on a stone, on the shelf, on the low landing
  const swimTo = (from, to) => page.evaluate(([from, to]) => {
    const { player, input, world } = window.__mmf, dt = 1 / 60, sea = world.data.waterAt(from[0], from[1]);
    player.teleport(from[0], from[1], 0, sea - 1.05);
    player.grounded = false;
    for (let f = 0; f < 30; f++) player.update(dt, 0, true);
    const swam = player.swimming;
    for (let f = 0; f < 900; f++) { const dx = to[0] - player.pos.x, dz = to[1] - player.pos.z, d = Math.hypot(dx, dz); if (d < 0.25) break; input.move.x = dx / d; input.move.y = -dz / d; input.run = false; input.jump = false; player.update(dt, 0, true); }
    input.move.x = 0; input.move.y = 0;
    for (let f = 0; f < 20; f++) player.update(dt, 0, true);
    return { swam, x: player.pos.x, y: player.pos.y, z: player.pos.z, grounded: player.grounded, swimming: player.swimming };
  }, [from, to]);
  {
    const k = Math.floor(tops.length / 2), t = tops[k], nx = -(tops[k + 1][1] - t[1]), nz = tops[k + 1][0] - t[0], n = Math.hypot(nx, nz);
    const stone = await swimTo([t[0] + (nx / n) * 3, t[1] + (nz / n) * 3], [t[0], t[1]]);
    const ux = (made.way.on[0] - LAVA.at.x) / Math.hypot(made.way.on[0] - LAVA.at.x, made.way.on[1] - LAVA.at.z), uz = (made.way.on[1] - LAVA.at.z) / Math.hypot(made.way.on[0] - LAVA.at.x, made.way.on[1] - LAVA.at.z);
    const shelf = await swimTo([made.gate.x + ux * 5, made.gate.z + uz * 5 + 3], [made.gate.x, made.gate.z]);
    const low = await swimTo([made.way.low[0] + 4, made.way.low[1] + 4], made.way.low);
    check('who is in the water climbs out by swimming at it: onto a stone, onto the shelf, onto the low landing of the stair',
      stone.swam && stone.grounded && !stone.swimming && Math.abs(stone.y - t[3]) < 0.02 && shelf.swam && shelf.grounded && Math.abs(shelf.y - made.gate.y) < 0.02 && low.swam && low.grounded && Math.abs(low.y - made.way.lowY) < 0.02,
      { stone: [r2(stone.y - made.sea), stone.grounded], shelf: [r2(shelf.y - made.sea), shelf.grounded], landing: [r2(low.y - made.sea), low.grounded] });
    // ---- nobody goes into the cone: on foot from the shelf, swimming from the open sea
    const walked = await walk([made.gate.x, made.gate.z, 0, made.gate.y], [[LAVA.at.x, LAVA.at.z]], 1, 5);
    const swum = await swimTo([LAVA.at.x + 40, LAVA.at.z - 6], [LAVA.at.x, LAVA.at.z]);
    const fromMiddle = (q) => Math.hypot(q.x - LAVA.at.x, q.z - LAVA.at.z);
    check('nobody walks or swims into the cone: from the shelf and from the open sea one is stopped at its foot', fromMiddle(walked) > STONES.wall && fromMiddle(walked) < STONES.wall + 1 && fromMiddle(swum) > STONES.wall && fromMiddle(swum) < CONE.foot + 1.5,
      { walked: r2(fromMiddle(walked)), swum: r2(fromMiddle(swum)), wall: STONES.wall, foot: CONE.foot });
  }
  // ---- the rails of the stair hold
  {
    const half = [(made.way.top[0] + made.way.foot[0]) / 2, (made.way.top[1] + made.way.foot[1]) / 2];
    const out = pierToWorld(L + 8, mid + 4), under = pierToWorld(L - 6, mid + 4), north = pierToWorld(L + 1, WICKET.v0 - 6);
    const a = await walk([before[0], before[1], 0], [made.way.top, half, out], 1, 0.3);
    const b = await walk([before[0], before[1], 0], [made.way.top, half, under], 1, 0.3);
    const c = await walk([before[0], before[1], 0], [made.way.top, north], 1, 0.3);
    check('the rails of the stair hold: half way down nobody leaves it for the sea nor for the piles, and nobody walks off the end of the top landing',
      !a.swam && a.grounded && edge(a) < L + STONES.deep && !b.swam && b.grounded && edge(b) > L && !c.swam && Math.abs(c.y - PIER.deckY) < 0.05, { seaSide: r2(edge(a) - L), pileSide: r2(edge(b) - L), topLanding: r2(c.y) });
  }
  await frames(4);
  check('nothing complained', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await browser.close();
  await server.close();
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
