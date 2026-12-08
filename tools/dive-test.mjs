// Checks of the extra `dive` (src/extras/dive.js): diving under the water, and the Diver's Rest — the secret cave
// under the sea (src/world/zones/places/deep/). First its rock alone, without a browser: the only way in is under
// the water, a diver's body goes through, there is air in the chamber and none in the passage, the game's own
// walker is shut out of it — and kept in it; and one gets onto the rock from the water: a landing a swimmer climbs,
// a flight of steps, the walk to the top, the palms. Then in the running game (a headless browser): with its switch off
// nothing of it is asked for, loaded or in the world; switched on, a bot swims out, is offered to dive, goes under
// — the camera with it —, finds the arch, swims the passage, comes up in the chamber, is told so, walks the strand,
// looks at the helmet; then swims back out and up: the ordinary swimming and camera are as before, and nothing is
// left behind. It swims to the landing, climbs out, goes up the steps and over the rock to its top, meets a palm,
// and walks off into the sea. The shark keeps its water.
// usage: node tools/dive-test.mjs
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stubOutside } from './lib/outside.mjs';
import { ground } from './lib/check.mjs';
import { DEEP, WAY, WALL, WALL_HIGH, CELL, ASHORE, PALMS, solid, hull, hollow, grid, mesh, walls, top, strand, inChamber, airOver, toWorld, toLocal, flight, ashore, fromStair } from '../src/world/zones/places/deep/plan.js';
import { BOUNDS, SEA_REACH, SHARK, PIER } from '../src/world/layout/layout.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };
const r1 = (v) => +v.toFixed(1), r2 = (v) => +v.toFixed(2);

// ---------------------------------------------------------------------------------------------- the rock alone
{
  const bed = await ground(), [cx, cz] = [DEEP.at.x, DEEP.at.z];
  let lo = Infinity, hi = -Infinity;
  for (let a = 0; a < 6.28; a += 0.3) for (const r of [0, 6, 12, 16]) { const h = bed(cx + Math.cos(a) * r, cz + Math.sin(a) * r); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  check('it stands in deep water: the bed of the bay is nearly seven metres down, or more, all round it', hi < -6.7 && lo > -8.5, `${r1(lo)} … ${r1(hi)} m`);
  // (the open sea is the shark's: the rock and the water before its arch are out of its reach)
  const within = (bd, x, z) => { let inside = false; for (let i = 0, j = bd.length - 1; i < bd.length; j = i++) if ((bd[j][1] > z) !== (bd[i][1] > z) && x < ((bd[i][0] - bd[j][0]) * (z - bd[j][1])) / (bd[i][1] - bd[j][1]) + bd[j][0]) inside = !inside; return inside; };
  const edges = [];
  for (const bd of [BOUNDS, ...SEA_REACH]) {
    let area = 0;
    for (let i = 0; i < bd.length; i++) { const a = bd[i], c = bd[(i + 1) % bd.length]; area += a[0] * c[1] - c[0] * a[1]; }
    for (let i = 0; i < bd.length; i++) {
      const a = bd[i], c = bd[(i + 1) % bd.length], mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, t = area > 0 ? 1 : -1, nx = ((c[1] - a[1]) / l) * t, nz = (-(c[0] - a[0]) / l) * t;
      if ([BOUNDS, ...SEA_REACH].some((o) => o !== bd && within(o, mx + nx * 2, mz + nz * 2))) continue;
      if (bed(mx, mz) < -2 && bed(mx + nx * 20, mz + nz * 20) < -3 && bed(mx + nx * 42, mz + nz * 42) < -3) edges.push([a[0], a[1], c[0], c[1]]);
    }
  }
  const toEdge = (x, z) => { let best = Infinity; for (const [ax, az, bx, bz] of edges) { const dx = bx - ax, dz = bz - az; let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };
  const before = toWorld(DEEP.mouth.u + 8, DEEP.mouth.w);
  check('the rock, and the water eight metres before its arch, are out of the shark\'s reach — and inside the sea one may swim', toEdge(cx, cz) > SHARK.far + DEEP.r && toEdge(...before) > SHARK.far + 3 && within(BOUNDS, ...before), `the middle ${r1(toEdge(cx, cz))} m from the open sea, before the arch ${r1(toEdge(...before))} (the shark: ${SHARK.far})`);

  // the hollow, flooded from the air of the chamber on a grid of half a metre: where does it lead?
  const S = 0.5, R = DEEP.r, n = Math.round((2 * R) / S) + 1, ny = Math.round((DEEP.high - DEEP.low) / S) + 1;
  const flood = (seed, pass, lid) => {
    const seen = new Uint8Array(n * ny * n), at = (i, j, k) => (k * ny + j) * n + i, start = [Math.round((seed[0] + R) / S), Math.round((seed[1] - DEEP.low) / S), Math.round((seed[2] + R) / S)], stack = [start];
    let out = false, count = 0;
    seen[at(...start)] = 1;
    while (stack.length) {
      const [i, j, k] = stack.pop(), u = -R + i * S, y = DEEP.low + j * S, w = -R + k * S;
      count++;
      if (hull(u, y, w) > 1.5) { out = true; continue; } // (clear of the stack: the open sea, the sky)
      for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const p = i + a, q = j + b, r = k + c;
        if (p < 0 || q < 0 || r < 0 || p >= n || q >= ny || r >= n || seen[at(p, q, r)]) continue;
        const yy = DEEP.low + q * S;
        if (yy > lid.hi || yy < (lid.lo ?? -Infinity)) continue;
        seen[at(p, q, r)] = 1;
        if (pass(-R + p * S, yy, -R + r * S)) stack.push([p, q, r]);
      }
    }
    return { out, count };
  };
  const air = [DEEP.pool.u, 1.5, DEEP.pool.w], open = (u, y, w) => solid(u, y, w) > 0;
  check('from the air of the chamber one gets out to the sea …', flood(air, open, { hi: Infinity }).out);
  const dry = flood(air, open, { hi: Infinity, lo: -4 });
  check('… but not without going more than four metres under the water: nothing of the cave opens at the surface, or above it', !dry.out, `${dry.count} cells of air and water reached over -4 m, all of them inside`);
  check('a diver\'s body goes all the way through: the passage is wide enough everywhere', flood([DEEP.pool.u, -1.4, DEEP.pool.w], (u, y, w) => solid(u, y, w) >= 0.75 && y < -0.2, { hi: Infinity }).out);
  // (the arch: where the hollow comes out through the face of the stack)
  let crown = -Infinity;
  for (let u = DEEP.mouth.u - 4; u <= DEEP.mouth.u + 3; u += 0.25) for (let w = -4; w <= 4; w += 0.25) for (let y = -8; y <= -1; y += 0.1) if (hollow(u, y, w) < 0 && Math.abs(hull(u, y, w)) < 0.3) crown = Math.max(crown, y);
  const sill = bed(...toWorld(DEEP.mouth.u, DEEP.mouth.w));
  check('its arch is at the foot of the rock: it stands on the bed, and its crown is some four metres under the waterline', crown < -3.6 && crown - sill > 2.6 && sill < -6.7, `from the bed (${r1(sill)} m) to ${r1(crown)} m`);
  const airs = { pool: airOver(DEEP.pool.u, -1.2, DEEP.pool.w), passage: WAY.slice(1, 3).map(([u, y, w]) => airOver(u, y, w)), chimney: airOver(WAY[3][0], WAY[3][1], WAY[3][2]), sea: airOver(20, -3, 0), head: solid(DEEP.rest.u, strand(DEEP.rest.u, DEEP.rest.w) + 1.8, DEEP.rest.w) };
  check('air over the pool — and over the chimney that comes up into it —, none over the passage, the open sea beyond; and room to stand on the strand', airs.pool && airs.chimney && airs.passage.every((v) => !v) && airs.sea && airs.head > 0.6, { ...airs, head: r2(airs.head) });
  check('the strand is dry sand at its middle, the pool is deep where the chimney comes up', strand(DEEP.rest.u, DEEP.rest.w) > 0.3 && strand(DEEP.pool.u, DEEP.pool.w) < -2 && inChamber(DEEP.rest.u, DEEP.rest.w) && inChamber(DEEP.pool.u, DEEP.pool.w), `strand ${r2(strand(DEEP.rest.u, DEEP.rest.w))} m, pool ${r2(strand(DEEP.pool.u, DEEP.pool.w))} m`);

  // the game's own walker and swimmer: a ring of obstacles shuts the chamber, from both sides
  // (of the walls, those that stand as high as somebody on the strand may be: the others are the cliff outside)
  const ring = walls().filter((c) => WALL_HIGH[c[2]] > 1.6), free = (u, w) => { for (const [a, b] of ring) if ((u - a) ** 2 + (w - b) ** 2 < (WALL + 0.38) ** 2) return false; return true; };
  const walk = (seed) => { const g = 0.25, m = Math.round((2 * R + 6) / g) + 1, seen = new Uint8Array(m * m), stack = [[Math.round((seed[0] + R + 3) / g), Math.round((seed[1] + R + 3) / g)]]; let out = false, cells = 0; seen[stack[0][1] * m + stack[0][0]] = 1; while (stack.length) { const [i, k] = stack.pop(), u = -R - 3 + i * g, w = -R - 3 + k * g; cells++; if (u * u + w * w > (R + 1) ** 2) { out = true; continue; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + a, q = k + b; if (p < 0 || q < 0 || p >= m || q >= m || seen[q * m + p]) continue; seen[q * m + p] = 1; if (free(-R - 3 + p * g, -R - 3 + q * g)) stack.push([p, q]); } } return { out, area: cells * g * g }; };
  const inside = walk([DEEP.rest.u, DEEP.rest.w]);
  check('a walker on the strand cannot walk out through the rock, a swimmer outside cannot swim in', !inside.out && inside.area > 45, `${ring.length} obstacles; ${r1(inside.area)} m² of pool and strand to be in`);
  check('who drops onto the rock stands on it: it has a top over its hollow, and none out at sea', top(0, 0) > 5 && top(DEEP.rest.u, DEEP.rest.w) > 3.5 && top(DEEP.r - 0.6, 0) === null, `${r1(top(0, 0))} m over the middle`);
  // ---- the way onto it: a landing, a flight of steps, the rock itself to its top — and the palms
  {
    const A = ASHORE, F = flight(), all = walls(), STEP = 0.62, BODY = 0.38; // (the game's walker: PlayerController)
    const head = (c) => Math.min((top(c[0], c[1]) ?? 1.3) - 0.3, WALL_HIGH[c[2]]); // how high a wall stands (Deep._solid)
    const floor = (u, w) => { const a = ashore(u, w), b = top(u, w); return a === null ? b : b === null ? a : Math.max(a, b); }; // what one stands on
    const stopped = (u, w, feet) => all.some((c) => (u - c[0]) ** 2 + (w - c[1]) ** 2 < (WALL + BODY) ** 2 && feet <= head(c));
    // the landing: in open water, low, on the side of the pier
    let open = true;
    for (let st = F.foot + 0.2; st <= F.end; st += 0.3) for (const t of [-A.landing[1] / 2, 0, A.landing[1] / 2]) { const [u, w] = fromStair(st, t); if (solid(u, 0.05, w) < 0.3 || solid(u, -0.9, w) < 0.3 || stopped(u, w, -1.05)) open = false; }
    const pier = toLocal(PIER.rootX + Math.cos(PIER.heading) * PIER.length, PIER.rootZ + Math.sin(PIER.heading) * PIER.length);
    const turn = Math.abs(((Math.atan2(pier[1], pier[0]) - A.yaw + 9.4248) % 6.2832) - 3.1416);
    check('a landing of planks stands in open water, on the side of the pier — low enough for a swimmer to climb onto', A.low < 0.4 && A.low >= 0.2 && open && turn < 0.3 && ashore(...fromStair(F.foot + 1, 0)) === A.low && ashore(...fromStair(F.end + 0.3, 0)) === null && ashore(...fromStair(F.foot + 1, A.landing[1] / 2 + 0.2)) === null, `${A.low} m over the sea, ${r1(F.end)} m from the middle of the rock, ${r2(turn)} rad off the line to the end of the pier`);
    // the flight: every step can be walked, its head is on the rock, no stone comes through its treads
    let riser = 0, poke = -9, onto = 0;
    for (const t of [-0.7, -0.35, 0, 0.35, 0.7]) {
      for (let st = F.end - 0.1; st > A.head + 0.04; st -= 0.02) { const [u, w] = fromStair(st, t), [u2, w2] = fromStair(st - 0.02, t); riser = Math.max(riser, Math.abs(floor(u2, w2) - floor(u, w))); const a = ashore(u, w), b = top(u, w); if (a !== null && b !== null) poke = Math.max(poke, b - a); }
      onto = Math.max(onto, Math.abs(F.high - top(...fromStair(A.head - 0.03, t)))); // (the step between its head and the rock, across its width)
    }
    check(`a flight of ${A.steps} steps goes up from it onto the shoulder of the rock: each can be walked, the stone stays under the treads, and one steps off its head onto the rock`, riser <= 0.2 && riser > 0.15 && Math.abs(F.high - top(...fromStair(A.head, 0)) - A.over) < 1e-9 && F.high > WALL_HIGH[1] + 0.5 && poke <= 0.02 && onto < 0.5 && F.rise / A.tread < 0.66, `${r1(F.high)} m up, risers of ${r2(F.rise)} m, the stone ${r2(-poke)} m under the treads at the nearest, ${r2(onto)} m between its head and the rock at the most`);
    // from the head of the flight the rock is walked: to its top, and to every palm
    const gr = 0.25, n = Math.round(40 / gr) + 1, seen = new Uint8Array(n * n), at = (i) => -20 + i * gr, first = fromStair(F.end - 1, 0);
    const stack = [[Math.round((first[0] + 20) / gr), Math.round((first[1] + 20) / gr)]];
    let summit = -9, area = 0;
    seen[stack[0][1] * n + stack[0][0]] = 1;
    while (stack.length) {
      const [i, k] = stack.pop(), u = at(i), w = at(k), f = floor(u, w);
      area += gr * gr; summit = Math.max(summit, f);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const p = i + a, q = k + b;
        if (p < 0 || q < 0 || p >= n || q >= n || seen[q * n + p]) continue;
        const g2 = floor(at(p), at(q));
        if (g2 === null || g2 - f > STEP || stopped(at(p), at(q), f)) continue; // (the sea, a step too high, a wall as high as the feet)
        seen[q * n + p] = 1; stack.push([p, q]);
      }
    }
    const reached = (u, w, r) => { for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (seen[k * n + i] && Math.hypot(at(i) - u, at(k) - w) < r) return true; return false; };
    let peak = -9;
    for (let u = -DEEP.r; u <= DEEP.r; u += 0.5) for (let w = -DEEP.r; w <= DEEP.r; w += 0.5) peak = Math.max(peak, top(u, w) ?? -9);
    check('from the head of the flight the rock itself is walked, to its very top: no wall of it stands as high as the feet of who climbs', summit > peak - 0.2 && area > 150, `${r1(area)} m² of rock and planks to walk on, up to ${r1(summit)} m (the top: ${r1(peak)} m)`);
    // the palms: each on a level place of the top, apart from the others, reached on foot, clear of the way up
    const lean = PALMS.map(([u, w]) => Math.hypot((top(u + 0.6, w) - top(u - 0.6, w)) / 1.2, (top(u, w + 0.6) - top(u, w - 0.6)) / 1.2));
    const apart = Math.min(...PALMS.flatMap((p, i) => PALMS.slice(i + 1).map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));
    const way = Math.min(...PALMS.map(([u, w]) => { const [hu, hw] = fromStair(A.head, 0), l = Math.hypot(hu, hw), along = -((u - hu) * hu + (w - hw) * hw) / l, off = Math.abs((u - hu) * hw - (w - hw) * hu) / l; return along > -1.5 && along < 9 ? off : 9; }));
    check(`${PALMS.length} palms grow on its top: each on a level place, apart from the others, clear of the way up — and one walks up to every one`, PALMS.length >= 5 && Math.max(...lean) < 0.5 && apart > 3 && way > 1.3 && PALMS.every(([u, w]) => top(u, w) > 2.9 && reached(u, w, 1)) && PALMS.every((p) => p[2] > 0.4 && p[2] < 0.8), `the steepest place ${r2(Math.max(...lean))}, the nearest two ${r1(apart)} m apart, ${r1(way)} m from the way up`);
    // the cliff still holds everywhere else: a swimmer gets out of the water at the landing and nowhere on the rock
    const wetSeen = new Uint8Array(n * n), sea = [[0, 0]], out = [];
    wetSeen[0] = 1;
    while (sea.length) {
      const [i, k] = sea.pop();
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const p = i + a, q = k + b;
        if (p < 0 || q < 0 || p >= n || q >= n || wetSeen[q * n + p]) continue;
        const u = at(p), w = at(q), g2 = floor(u, w);
        if (stopped(u, w, -1.05)) continue;
        if (g2 !== null && g2 > -1.05) { if (g2 < 0.4) out.push([u, w, ashore(u, w) !== null]); continue; } // (ground: a swimmer gets onto what is lower than 0.4 m over the sea)
        wetSeen[q * n + p] = 1; sea.push([p, q]);
      }
    }
    check('a swimmer gets out of the water at the landing, and nowhere else on the rock: its cliff holds all round', out.length > 20 && out.every((c) => c[2]), `${out.length} places to climb out at, ${out.filter((c) => !c[2]).length} of them off the landing${out.find((c) => !c[2]) ? ` (${out.find((c) => !c[2]).slice(0, 2).map(r1)})` : ''}`);
  }
  const m = mesh(), g = grid();
  check('what is drawn of it: one mesh outside, one inside, 24,000 triangles at the most together', m.rock.length / 3 > 6000 && (m.rock.length + m.cave.length) / 3 <= 24000 && m.cave.length / 3 > 2500, `${m.rock.length / 3} outside, ${m.cave.length / 3} inside, on a grid of ${g.nx} × ${g.ny} × ${g.nz} (${CELL} m)`);
}

// ---------------------------------------------------------------------------------------------- the running game
const { chromium } = createRequire(import.meta.url)('playwright');
const { createServer } = await import('vite');
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5247, strictPort: false, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
await stubOutside(context);
const page = await context.newPage(), errors = [], asked = [];
page.on('console', (m) => { if (m.type() === 'error' && !/api\/|404|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errors.push(e.message));
page.on('request', (r) => asked.push(r.url()));
const OURS = /extras\/dive|places\/deep\//;
try {
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?q=low`);
  await page.waitForSelector('.card.ready', { timeout: 240000 });
  await page.mouse.click(5, 5);
  await page.fill('#mmf-name', 'Player', { timeout: 180000 });
  await page.click('.go', { timeout: 180000 });
  await page.waitForFunction(() => window.__mmf && window.__mmf.input.enabled, null, { timeout: 60000 });
  const frames = (n) => page.evaluate((n) => new Promise((res) => { const app = window.__mmf, t = app.frames + n; const tick = () => (app.frames >= t ? res() : requestAnimationFrame(tick)); tick(); }), n);
  await frames(4);
  const off = await page.evaluate(() => { const a = window.__mmf, u = a.world.water.materials.sea.uniforms; return { group: !!a.world.scene.getObjectByName('dive'), app: !!a.dive, wrapped: Object.hasOwn(a.interact, 'update') || Object.hasOwn(a.rig, 'update') || Object.hasOwn(a.world.ripples, 'trail'), zones: a.world.zones.length, circles: a.world.collision.circles.length, platforms: a.world.collision.platforms.length, seats: a.world.seats.length, noFly: a.world.noFly.length, fog: [u.uFogParams.value.x, u.uFogParams.value.y, u.uFogColor.value.r, u.uFogColor.value.g, u.uFogColor.value.b], relics: a.world.games.relics.list.length, count: document.querySelector('.pill.relics .n')?.textContent }; });
  check('with its switch off — as the game is delivered — nothing of it is in the world, and nothing of the game is wrapped', !off.group && !off.app && !off.wrapped);
  check('off: the relics of the world before are the thirty, the helmet is not among them', off.relics === 30 && off.count === '0 / 30', { relics: off.relics, count: off.count });
  check('… and nothing of it was asked for: not a byte of it is loaded', !asked.some((u) => OURS.test(u)), `${asked.length} requests, none for it`);
  // (a swimmer in deep water is not offered anything, as ever)
  const plain = await page.evaluate(() => { const a = window.__mmf, { player, input } = a; player.teleport(170, 40, 0); for (let f = 0; f < 240; f++) player.update(1 / 60, 0, true); a.interact.update(true); return { swimming: player.swimming, y: player.pos.y, actions: a.interact.actions.length, prompt: a.hud.prompts[0]._text || null }; });
  check('off: a swimmer in deep water is offered nothing', plain.swimming && plain.actions === 0 && !plain.prompt, plain);

  await page.evaluate(() => import('/src/extras/index.js').then(({ loadExtras }) => loadExtras(window.__mmf, { dive: true })).then(() => window.__mmf.extrasBuilt()));
  await frames(6);
  const on = await page.evaluate(() => {
    const a = window.__mmf, g = a.world.scene.getObjectByName('dive'), d = a.dive, c = a.world.collision;
    let meshes = 0; g?.traverse((o) => { if (o.isMesh || o.isPoints) meshes++; });
    const count = (o) => { let k = 0; o?.traverse((c) => { if (c.isMesh) k++; }); return k; };
    return { group: !!g, meshes, shore: count(d?.place.shore), palms: count(d?.place.palms), triangles: d?.place.triangles, zones: a.world.zones.length, circles: c.circles.length, platforms: c.platforms.length, seats: a.world.seats.length, noFly: a.world.noFly.length, rock: d?.place.rock.visible, cave: d?.place.cave.visible, sea: d?.place.sea.visible, under: d?.place.under, found: d?.found() };
  });
  check('switched on, it is in the scene: one group, eighteen meshes at the most — the landing and the palms among them —, the rock in view, its cave and the sea from under not drawn', on.group && on.meshes <= 18 && on.shore === 2 && on.palms === 4 && on.rock && !on.cave && !on.sea && !on.under, { meshes: on.meshes, triangles: on.triangles });
  check('the game knows its rock: the obstacles of its walls and the trunks of its palms, three floors (its top, its strand, the flight and its landing), a seat, no jetpack over it', on.circles - off.circles === walls().length + PALMS.length && on.platforms - off.platforms === 3 && on.seats - off.seats === 1 && on.noFly - off.noFly === 1 && on.zones - off.zones === 1, { obstacles: on.circles - off.circles });
  check('nothing was found yet', on.found === false);

  // ---- the bots. Both go by the game's own controller; what they meet on the way is measured at every step.
  await page.evaluate(async () => {
    const a = window.__mmf, plan = await import('/src/world/zones/places/deep/plan.js'), { player, input, rig } = a, dt = 1 / 60;
    const log = () => ({ steps: 0, body: 9, room: 9, eyeOver: 0, deep: 0, notSwim: 0 });
    const note = (m) => {
      const p = player.pos, c = rig.camera.position, [u, w] = plan.toLocal(p.x, p.z), [cu, cw] = plan.toLocal(c.x, c.z), near = Math.hypot(p.x - plan.DEEP.at.x, p.z - plan.DEEP.at.z) < plan.DEEP.r + 4;
      m.steps++;
      if (near) { m.body = Math.min(m.body, plan.solid(u, p.y + 0.9, w)); m.room = Math.min(m.room, plan.solid(cu, c.y, cw)); }
      if (a.dive.diving()) { m.deep = Math.max(m.deep, -p.y); if (p.y < -2.6 && c.y > -0.02 && a.dive.view.mix >= 1 && rig.pitch > -0.5) m.eyeOver++; /* (unless one looks down at oneself from high up) */ if (player.anim !== 4) m.notSwim++; }
    };
    const state = (m) => { const p = player.pos, c = rig.camera.position; return { at: [p.x, p.y, p.z], eye: [c.x, c.y, c.z], swimming: player.swimming, grounded: player.grounded, diving: !!a.dive.diving(), driver: !!player.driver, pitch: player.pitch, ...m }; };
    const still = () => { input.move.x = 0; input.move.y = 0; input.rise = 0; input.run = false; input.jump = false; };
    window.bot = {
      /** At the surface, or on foot: the stick held towards each point in turn. */
      walk(points, { run = true, reach = 0.6, steps = 2400 } = {}) {
        const m = log();
        for (const [tx, tz] of points) for (let f = 0; f < steps; f++) { const dx = tx - player.pos.x, dz = tz - player.pos.z, d = Math.hypot(dx, dz); if (d < reach) break; input.move.x = dx / d; input.move.y = -dz / d; input.run = run; input.jump = false; rig.yaw = 0; player.update(dt, 0, true); rig.update(dt, player.pos, player); note(m); }
        still();
        return state(m);
      },
      /** Under the water: the look turned to each point in turn, the stick forward — and Space or C when it is straight up or down. */
      swim(points, { reach = 0.8, steps = 1500 } = {}) {
        const m = log();
        for (const [tx, ty, tz] of points) for (let f = 0; f < steps && a.dive.diving() && !a.dive.diving().done; f++) {
          const p = player.pos, dx = tx - p.x, dy = ty - p.y, dz = tz - p.z, h = Math.hypot(dx, dz);
          if (Math.hypot(dx, dy, dz) < reach) break;
          rig.yaw = Math.atan2(-dx, -dz); rig.pitch = Math.max(-1.2, Math.min(0.45, Math.atan2(dy, h)));
          input.move.x = 0; input.move.y = h > 0.4 ? 1 : 0; input.rise = Math.abs(dy) > h ? Math.sign(dy) : 0; input.run = false; input.jump = false;
          player.update(dt, rig.yaw, true); rig.update(dt, player.pos, player); note(m);
        }
        still();
        return state(m);
      },
      /** Straight up (Space held) until the dive is over, or so many steps. */
      up(steps = 900) { const m = log(); for (let f = 0; f < steps && a.dive.diving() && !a.dive.diving().done; f++) { input.rise = 1; player.update(dt, rig.yaw, true); rig.update(dt, player.pos, player); note(m); } still(); return state(m); },
      /** What the E key — or a tap — would do now. */
      offered() { a.interact.update(true); return { label: a.interact.actions[0]?.label || null, prompt: a.hud.prompts[0]._text || null }; },
      press() { a.interact.update(true); a.interact.press(0); return state({}); },
      state: () => state({}),
    };
  });
  const B = (fn, ...args) => page.evaluate(([fn, args]) => window.bot[fn](...args), [fn, args]);
  const way = await page.evaluate(() => window.__mmf.dive.way), [ax, , az] = way[0];
  // 1. out to sea, at the surface
  await page.evaluate(() => window.__mmf.player.teleport(150, 46, 0));
  let s = await B('walk', [[ax + 6, az + 2]]);
  check('a bot swims out from the bay to the rock, at the surface: the ordinary swimming', s.swimming && !s.diving && Math.abs(s.at[1] + 1.05) < 0.08 && Math.hypot(s.at[0] - ax - 6, s.at[2] - az - 2) < 1 && s.eye[1] > 0.2, { at: s.at.map(r1), eye: r1(s.eye[1]) });
  let o = await B('offered');
  check('there the prompt says "Dive" (the E key, or a tap)', o.label === 'Dive' && o.prompt === 'Dive', o);
  // 2. under
  s = await B('press');
  check('pressed: the bot is a diver — driven, as in the games — and the keys are said', s.diving && s.driver && await page.evaluate(() => { const b = document.querySelector('button[title="Show the keys of this game again"]'); return !!b && b.style.display !== 'none'; }));
  s = await B('swim', [way[0]]);
  check('it goes down to the foot of the rock, before the arch — six metres under — and the camera goes under with it', s.diving && Math.hypot(s.at[0] - way[0][0], s.at[1] - way[0][1], s.at[2] - way[0][2]) < 1 && s.deep > 6 && s.eyeOver === 0 && s.eye[1] < -1, { at: s.at.map(r1), eye: s.eye.map(r1), framesWithTheEyeOverTheWater: s.eyeOver });
  await frames(5);
  const look = await page.evaluate(() => { const a = window.__mmf, d = a.dive.place, u = a.world.water.materials.sea.uniforms; return { under: d.under, sea: d.sea.visible, cave: d.cave.visible, weed: d.weed.geometry.instanceCount, shoal: d.shoal.geometry.instanceCount, density: u.uFogParams.value.x, fall: u.uFogParams.value.y, blue: u.uFogColor.value.b > u.uFogColor.value.r * 3, bubbles: d.bub.live, calls: a.engine.perf.calls }; });
  check('under the water it looks like under the water: the veil has the colour of the sea, the surface from below, weed, a shoal and bubbles are drawn — and the cave', look.under && look.sea && look.cave && look.density > off.fog[0] * 20 && look.fall === 0 && look.blue && look.weed > 200 && look.shoal > 40 && look.bubbles > 0, { haze: r2(look.density), weed: look.weed, fish: look.shoal, bubbles: look.bubbles, drawCalls: look.calls });
  // 3. through the arch, the passage, up the chimney, into the pool
  s = await B('swim', way.slice(1));
  check('it swims in through the arch, along the passage and up the chimney, into the pool — never in the rock, the camera neither', s.diving && s.body > 0.35 && s.room > 0.2 && s.notSwim === 0 && Math.hypot(s.at[0] - way[way.length - 1][0], s.at[2] - way[way.length - 1][2]) < 1.2 && s.at[1] > -3.2 && s.at[1] < -1.2, { at: s.at.map(r1), nearestTheRock: { body: r2(s.body), eye: r2(s.room) }, steps: s.steps });
  o = await B('offered');
  check('there is air over it there: the prompt says so', o.label === 'Back up to the surface', o);
  s = await B('up');
  await frames(4);
  s = await B('state');
  check('it comes up in the chamber: a swimmer again, in the pool, in the pocket of air', !s.diving && !s.driver && s.swimming && Math.abs(s.at[1] + 1.05) < 0.1 && s.pitch === 0 && inChamber(...toLocal(s.at[0], s.at[2])), { at: s.at.map(r1) });
  const told = await page.evaluate(() => ({ note: window.__mmf.hud.noteEl.textContent, shown: window.__mmf.hud.noteEl.classList.contains('show'), found: window.__mmf.dive.found(), kept: localStorage.getItem('mmf.dive.found') }));
  check('the line shows: the Diver\'s Rest is found — kept in this browser', /You have found The Diver's Rest/.test(told.note) && told.shown && told.found && told.kept === '1', told.note);
  // 4. on the strand
  const rest = toWorld(DEEP.rest.u, DEEP.rest.w);
  s = await B('walk', [rest], { run: false, reach: 0.4 });
  check('it swims to the strand and walks out onto the sand, on its feet', s.grounded && !s.swimming && Math.abs(s.at[1] - strand(DEEP.rest.u, DEEP.rest.w)) < 0.12 && Math.hypot(s.at[0] - rest[0], s.at[2] - rest[1]) < 0.6 && s.room > 0.2, { at: s.at.map(r1), eyeFromTheRock: r2(s.room) });
  await frames(4);
  const inside = await page.evaluate(() => { const a = window.__mmf, d = a.dive.place; return { cave: d.cave.visible, things: d.things.visible, sea: d.sea.visible, under: d.under, veil: d.veil.visible }; });
  check('in the chamber the cave and what is in it are drawn, the sea from under is not', inside.cave && inside.things && !inside.sea && !inside.under && !inside.veil, inside);
  const helmet = await page.evaluate(() => { const a = window.__mmf, h = a.dive.place.helmet; return h; });
  s = await B('walk', [toWorld(helmet.u + 0.9, helmet.w - 0.9)], { run: false, reach: 0.5 });
  o = await B('offered');
  await B('press');
  const said = await page.evaluate(() => window.__mmf.hud.noteEl.textContent);
  check('by the helmet the prompt says "Look at the diving helmet", and it has its word to say', o.label === 'Look at the diving helmet' && /A diving helmet, from before/.test(said), said.slice(0, 60) + '…');
  // (the owner's wish: the helmet is the thirty-first relic of the world before, while the dive is on)
  const relic = await page.evaluate(() => ({ all: window.__mmf.world.games.relics.list.length, kept: (localStorage.getItem('mmf.relics') || '').split(','), count: document.querySelector('.pill.relics .n')?.textContent, card: document.querySelector('.relic-card .pips')?.children.length ?? null }));
  check('… and it is the thirty-first relic of the world before: counted with the thirty ("Relic 1 of 31"), kept in this browser', relic.all === 31 && relic.kept.includes('helmet') && / — Relic 1 of 31\.$/.test(said) && relic.count === '1 / 31', { ...relic, tail: said.slice(-22) });
  // (the log: a seat of the game)
  const log = await page.evaluate(() => { const a = window.__mmf, s = a.world.seats[a.world.seats.length - 1]; return [s.x, s.z]; });
  s = await B('walk', [log], { run: false, reach: 0.9 });
  const sat = await page.evaluate(() => { const a = window.__mmf; a.interact.update(true); const label = a.interact.target?.label || null; a.interact.press(0); const seated = !!a.player.seat; for (let f = 0; f < 40; f++) a.player.update(1 / 60, 0, false); const y = a.player.pos.y; a.player.stand(); return { label, seated, y }; });
  check('by the log the prompt says "Sit on the log", and one sits', sat.label === 'Sit on the log' && sat.seated, sat);
  s = await B('walk', [toWorld(DEEP.rest.u - 1, DEEP.rest.w + 9)], { run: false, steps: 500 });
  check('the wall behind the strand stops it: it stays in the chamber', inChamber(...toLocal(s.at[0], s.at[2])) && s.grounded && s.room > 0.2, { at: s.at.map(r1), eyeFromTheRock: r2(s.room) });
  // 5. back out, and up
  const pool = toWorld(DEEP.pool.u, DEEP.pool.w);
  s = await B('walk', [pool], { run: false, reach: 0.7 });
  o = await B('offered');
  check('back in the pool it swims, and is offered to dive again', s.swimming && o.label === 'Dive', { at: s.at.map(r1) });
  // (a telephone: the prompt is a button one taps, and the arrow — "jump" — kicks one up)
  await frames(3);
  await page.click('.prompt[data-prompt="0"]');
  s = await B('state');
  const kick = await page.evaluate(() => {
    const a = window.__mmf, { player, input, rig } = a, dt = 1 / 60, was = input.isTouch;
    for (let f = 0; f < 45; f++) player.update(dt, rig.yaw, true);
    const y0 = player.pos.y;
    input.isTouch = true; input.jump = true; player.update(dt, rig.yaw, true); input.jump = false;
    for (let f = 0; f < 18; f++) player.update(dt, rig.yaw, true);
    input.isTouch = was;
    return { y0, y1: player.pos.y, diving: !!a.dive.diving() };
  });
  check('on a telephone: a tap on the prompt starts the dive, and the arrow kicks the diver up', s.diving && kick.diving && kick.y1 > kick.y0 + 0.2, { sankTo: r2(kick.y0), kickedUpTo: r2(kick.y1) });
  s = await B('swim', [...way].reverse());
  check('it dives, and swims back down the chimney, along the passage and out through the arch', s.diving && s.body > 0.35 && s.room > 0.2 && Math.hypot(s.at[0] - way[0][0], s.at[1] - way[0][1], s.at[2] - way[0][2]) < 1.2, { at: s.at.map(r1), nearestTheRock: { body: r2(s.body), eye: r2(s.room) } });
  s = await B('up');
  await frames(6);
  s = await B('walk', [[s.at[0] + 6, s.at[2] + 3]]);
  await frames(4);
  const after = await page.evaluate(() => {
    const a = window.__mmf, d = a.dive.place, u = a.world.water.materials.sea.uniforms, b = document.querySelector('button[title="Show the keys of this game again"]');
    return { diving: !!a.dive.diving(), driver: !!a.player.driver, swimming: a.player.swimming, y: a.player.pos.y, pitch: a.player.pitch, eye: a.rig.camera.position.y, under: d.under, sea: d.sea.visible, cave: d.cave.visible, fog: [u.uFogParams.value.x, u.uFogParams.value.y, u.uFogColor.value.r, u.uFogColor.value.g, u.uFogColor.value.b], keys: b ? b.style.display : 'none', mix: a.dive.view.mix, trail: a.kit ? a.kit.trail : null };
  });
  check('up at the surface the ordinary swimming and the ordinary camera are as before', !after.diving && !after.driver && after.swimming && Math.abs(after.y + 1.05) < 0.08 && after.pitch === 0 && after.eye > 0.25 && after.mix === 0, { y: r2(after.y), eye: r2(after.eye) });
  check('nothing is left behind: the haze of the world is given back as it was, the sea from under and the cave are not drawn, the keys are put away', !after.under && !after.sea && !after.cave && after.fog.every((v, i) => Math.abs(v - off.fog[i]) < 1e-6) && after.keys === 'none', { haze: after.fog.map((v) => +v.toFixed(4)) });
  o = await B('offered');
  check('and the prompt says "Dive" again', o.label === 'Dive');
  // 5b. onto the rock: the landing, the flight, the top, a palm — and off again
  const spots = await page.evaluate(async () => {
    const plan = await import('/src/world/zones/places/deep/plan.js'), F = plan.flight(), A = plan.ASHORE, at = (st, t) => plan.toWorld(...plan.fromStair(st, t));
    const palm = plan.PALMS[0];
    return { sea: at(F.end + 7, 0.4), landing: at(F.end - 0.9, 0), foot: at(F.foot + 0.5, 0), head: at(A.head - 1.3, 0), top: plan.toWorld(1.5, 0), topY: plan.top(1.5, 0), palm: plan.toWorld(palm[0], palm[1]), trunk: 0.12 + 0.24 * palm[2], high: F.high, low: A.low, off: at(F.end + 9, 9) };
  });
  await page.evaluate(([x, z]) => { const a = window.__mmf; a.player.teleport(x, z, 0); for (let f = 0; f < 200; f++) a.player.update(1 / 60, 0, true); }, spots.sea);
  s = await B('walk', [spots.landing]);
  check('a bot swims to the landing and climbs out of the water onto its planks', s.grounded && !s.swimming && Math.abs(s.at[1] - spots.low) < 0.03 && Math.hypot(s.at[0] - spots.landing[0], s.at[2] - spots.landing[1]) < 0.7, { at: s.at.map(r2) });
  s = await B('walk', [spots.foot, spots.head]);
  check('it walks up the flight and steps onto the rock', s.grounded && !s.swimming && s.at[1] > spots.high - 0.5 && s.at[1] < spots.high + 0.6 && Math.hypot(s.at[0] - spots.head[0], s.at[2] - spots.head[1]) < 0.7, { at: s.at.map(r2), headOfTheFlight: r2(spots.high) });
  s = await B('walk', [spots.top]);
  check('… and on over the rock to its top, with nothing in its way — the camera never in the stone', s.grounded && Math.abs(s.at[1] - spots.topY) < 0.25 && s.at[1] > 7.5 && s.room > 0.2, { at: s.at.map(r2), eyeFromTheRock: r2(s.room) });
  s = await B('walk', [spots.palm], { steps: 500, reach: 0.1 });
  const toPalm = Math.hypot(s.at[0] - spots.palm[0], s.at[2] - spots.palm[1]);
  check('a palm stands in its way: it walks up against the trunk, not through it', s.grounded && toPalm > spots.trunk + 0.3 && toPalm < spots.trunk + 0.6, { fromTheTrunk: r2(toPalm) });
  s = await B('walk', [spots.head, spots.foot, spots.landing, spots.off], { reach: 0.5 });
  check('back down the flight, and off the landing: it swims again', s.swimming && !s.grounded && Math.abs(s.at[1] + 1.05) < 0.08, { at: s.at.map(r2) });
  // 6. the shark keeps its water
  const shark = await page.evaluate(() => {
    const a = window.__mmf, { player, input, rig } = a, g = a.world.games, dt = 1 / 60;
    player.teleport(236, 0, 0); for (let f = 0; f < 200; f++) player.update(dt, 0, true);
    const near = { edge: g.seaEdgeDistance(player.pos.x, player.pos.z), swimming: player.swimming, can: a.dive.canDive() };
    a.dive.put(196, -4, -30, -Math.PI / 2, 0);
    for (let f = 0; f < 1200; f++) { rig.yaw = -Math.PI / 2; rig.pitch = 0; input.move.y = 1; player.update(dt, rig.yaw, true); }
    input.move.y = 0;
    const held = { edge: g.seaEdgeDistance(player.pos.x, player.pos.z), x: player.pos.x, note: a.hud.noteEl.textContent };
    a.dive.rise();
    return { near, held };
  });
  check('within the shark\'s reach one is not offered to dive; a diver who swims at the open sea is held at its edge, and told why', shark.near.swimming && shark.near.edge < SHARK.far && !shark.near.can && shark.held.edge > SHARK.far - 0.2 && shark.held.edge < SHARK.far + 1.5 && /shark/.test(shark.held.note), { offTheEdge: r1(shark.near.edge), heldAt: r1(shark.held.edge), note: shark.held.note });
  await frames(4);
  check('nothing complained', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await browser.close();
  await server.close();
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
