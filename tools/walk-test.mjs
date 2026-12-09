// Dev tool: gameplay checks in headless Chromium — walking onto the pier, crossing a footbridge, climbing the
// garden steps, being stopped by the mountains and by a wall, swimming, the stairway and the temple, the
// terraces above the waterfall, the secret cove, the sky villages and their gate, the island (its wall, its
// walkways, its boulder), sitting and lying down, the big wheel, the caves, chat and
// emotes and commands, the climb (a bot makes every jump of the course; the clock, the board), the tower from
// which it is watched, a dive, the mushrooms, the acid pond and the
// shark, changing the quality tier (page reload at the same spot) — and the download size.
// usage: node tools/walk-test.mjs [--q=low]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { stubOutside } from './lib/outside.mjs';
import { replay, agrees } from '../server/replay.js';
import { JETPACK_CLIMB } from '../src/app/pitches.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools/preview/walk');
fs.mkdirSync(OUT, { recursive: true });
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));

const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5194, strictPort: false, host: '127.0.0.1' } });
await server.listen();
const port = server.httpServer.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const context = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
// (the test runs with Shift and turns the camera itself: as when a visitor has switched both helps off)
await context.addInitScript(() => { try { for (const k of ['mmf.run', 'mmf.follow']) if (localStorage.getItem(k) === null) localStorage.setItem(k, '0'); } catch { /* no storage */ } });
const page = await context.newPage();
const errors = [];
await stubOutside(context);
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errors.push(e.message));

const results = [];
const keysSeen = {}; // (game by game: was the button of its keys there while it was played, and gone once it closed)
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`); };
const frames = (n) => page.evaluate((n) => { const app = window.__mmf; const target = app.frames + n; return new Promise((res) => { const tick = () => (app.frames >= target ? res() : requestAnimationFrame(tick)); tick(); }); }, n);
const state = () => page.evaluate(() => { const p = window.__mmf.player; return { x: p.pos.x, y: p.pos.y, z: p.pos.z, swimming: p.swimming, grounded: p.grounded, anim: p.anim }; });
/** Put the player somewhere, facing `heading` degrees (0 = north, 90 = west, 180 = south, 270 = east). */
const place = (x, z, heading) => page.evaluate(([x, z, h]) => {
  const app = window.__mmf, yaw = (h * Math.PI) / 180;
  app.player.teleport(x, z, yaw + Math.PI);
  app.rig.snap(app.player.pos, yaw);
}, [x, z, heading]);
const walk = async (n, run = false) => {
  if (run) await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  await frames(n);
  await page.keyboard.up('KeyW');
  if (run) await page.keyboard.up('ShiftLeft');
  await frames(2);
};

try {
  await page.goto(`http://127.0.0.1:${port}/?q=${opt.q || 'low'}&sky=1`); // (sky=1: the Sky Gate, which is not shown to visitors for now)
  await page.waitForSelector('.card.ready', { timeout: 240000 });
  const dl = await page.evaluate(() => {
    const list = performance.getEntriesByType('resource').filter((e) => e.name.includes('/assets/'));
    return { files: list.length, bytes: list.reduce((n, e) => n + (e.encodedBodySize || 0), 0) };
  });
  console.log(`download: ${(dl.bytes / 1048576).toFixed(1)} MB in ${dl.files} asset files (tier ${opt.q || 'low'})`);
  await page.click('.go');
  await frames(30); // the opening camera glide
  const layout = await page.evaluate(async () => {
    const L = await import('/src/world/layout/layout.js');
    const w = window.__mmf.world;
    const decks = (w.mill.platforms || []).filter((p) => p.type === 'deck').map((p) => ({ a: p.a, b: p.b, width: p.width, camber: p.camber }));
    return { pier: L.PIER, decks: decks.filter((p) => p.camber > 0), stairs: decks.filter((p) => p.camber === 0), pondBig: L.LEVELS.pondBig, bounds: w.data.meta.bounds };
  });

  // --- the pier: from the plaza, run along its axis
  const P = layout.pier, ch = Math.cos(P.heading), sh = Math.sin(P.heading);
  const heading = ((Math.atan2(-ch, -sh) * 180) / Math.PI + 360) % 360; // camera yaw whose forward is the pier axis
  await place(P.rootX - ch * 8, P.rootZ - sh * 8, heading);
  await frames(3);
  const p0 = await state();
  await walk(46, true);
  const p1 = await state();
  const along = (p1.x - P.rootX) * ch + (p1.z - P.rootZ) * sh;
  check('walks from the plaza onto the pier deck', along > 12 && Math.abs(p1.y - P.deckY) < 0.5, `along the pier ${along.toFixed(1)} m, height ${p1.y.toFixed(2)} (deck ${P.deckY}), started at ${p0.y.toFixed(2)}`);
  await page.screenshot({ path: path.join(OUT, 'pier.png') });
  // the railing stops a walker heading sideways
  await place(P.rootX + ch * 60, P.rootZ + sh * 60, (heading + 90) % 360);
  await frames(3);
  await walk(40, true);
  const p2 = await state();
  const across = -(p2.x - P.rootX) * sh + (p2.z - P.rootZ) * ch;
  check('the pier railing holds', Math.abs(across) < P.width / 2 && Math.abs(p2.y - P.deckY) < 0.6, `offset from the axis ${across.toFixed(2)} m (half width ${P.width / 2})`);

  // --- a footbridge
  if (layout.decks.length) {
    const d = layout.decks[0];
    const dx = d.b.x - d.a.x, dz = d.b.z - d.a.z, len = Math.hypot(dx, dz);
    const h = ((Math.atan2(-dx / len, -dz / len) * 180) / Math.PI + 360) % 360;
    await place(d.a.x - (dx / len) * 1.6, d.a.z - (dz / len) * 1.6, h);
    await frames(3);
    let top = -1e9;
    await page.keyboard.down('KeyW');
    for (let i = 0; i < 14; i++) { await frames(2); top = Math.max(top, (await state()).y); }
    await page.keyboard.up('KeyW');
    const p3 = await state();
    const t = ((p3.x - d.a.x) * dx + (p3.z - d.a.z) * dz) / (len * len);
    check('crosses a footbridge on its deck', t > 0.9 && top > Math.min(d.a.y, d.b.y) - 0.1, `progress ${(t * 100).toFixed(0)} %, highest point ${top.toFixed(2)} (deck ends ${d.a.y.toFixed(2)} / ${d.b.y.toFixed(2)})`);
    await page.screenshot({ path: path.join(OUT, 'bridge.png') });
  }

  // --- garden steps: climbed on their treads, from the foot to the upper terrace
  if (layout.stairs.length) {
    const d = layout.stairs[0];
    const dx = d.b.x - d.a.x, dz = d.b.z - d.a.z, len = Math.hypot(dx, dz);
    const h = ((Math.atan2(-dx / len, -dz / len) * 180) / Math.PI + 360) % 360;
    await place(d.a.x - (dx / len) * 1.2, d.a.z - (dz / len) * 1.2, h);
    await frames(3);
    const y0 = (await state()).y;
    let mid = null;
    await page.keyboard.down('KeyW');
    for (let i = 0; i < 12; i++) { await frames(2); const st = await state(); const t = ((st.x - d.a.x) * dx + (st.z - d.a.z) * dz) / (len * len); if (t > 0.35 && t < 0.65 && !mid) mid = { t, y: st.y }; }
    await page.keyboard.up('KeyW');
    const st = await state();
    const expected = mid ? d.a.y + (d.b.y - d.a.y) * mid.t : 0;
    check('climbs the garden steps on their treads', st.y > d.b.y - 0.25 && !!mid && Math.abs(mid.y - expected) < 0.3, `from ${y0.toFixed(2)} to ${st.y.toFixed(2)} (top ${d.b.y.toFixed(2)})${mid ? `, half way ${mid.y.toFixed(2)} for ${expected.toFixed(2)}` : ''}`);
  }

  // --- the mountains: the valley cannot be left
  const inside = (x, z) => { let inn = false; const b = layout.bounds; for (let i = 0, j = b.length - 1; i < b.length; j = i++) { if ((b[j][1] > z) !== (b[i][1] > z) && x < ((b[i][0] - b[j][0]) * (z - b[j][1])) / (b[i][1] - b[j][1]) + b[j][0]) inn = !inn; } return inn; };
  await place(-88, -168, 0); // on the lane, facing the mountains to the north
  await frames(3);
  await walk(50, true);
  const m1 = await state();
  await place(-262, 20, 90); // at the foot of the western crags, facing them
  await frames(3);
  await walk(50, true);
  const m2 = await state();
  const near = (x, z) => inside(x, z) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => inside(x + a * 0.6, z + c * 0.6));
  check('the mountains cannot be crossed', near(m1.x, m1.z) && near(m2.x, m2.z) && m1.z > -186 && m2.x > -292, `north: ${m1.x.toFixed(1)}, ${m1.z.toFixed(1)} · west: ${m2.x.toFixed(1)}, ${m2.z.toFixed(1)}`);

  // --- swimming in the big pond
  await place(-170, 62, 200);
  await frames(8);
  const s0 = await state();
  await walk(12);
  const s1 = await state();
  check('swims in the pond', s0.swimming && s1.swimming && Math.abs(s1.y - (layout.pondBig - 1.05)) < 0.25 && Math.hypot(s1.x - s0.x, s1.z - s0.z) > 1, `depth of the body ${(layout.pondBig - s1.y).toFixed(2)} m under the surface, moved ${Math.hypot(s1.x - s0.x, s1.z - s0.z).toFixed(1)} m`);
  await page.screenshot({ path: path.join(OUT, 'swim.png') });

  // --- walls: walking into the house does not go through
  const house = await page.evaluate(async () => (await import('/src/world/layout/layout.js')).MILL.house);
  await place(house.x + 14, house.z - 4, 90); // east of the house, facing west
  await frames(3);
  await walk(40, true);
  const w1 = await state();
  const lx = (w1.x - house.x) * Math.cos(house.yaw) - (w1.z - house.z) * Math.sin(house.yaw);
  const lz = (w1.x - house.x) * Math.sin(house.yaw) + (w1.z - house.z) * Math.cos(house.yaw);
  check('the house walls stop the walker', !(Math.abs(lx) < house.width / 2 && Math.abs(lz) < house.length / 2), `position in the house frame ${lx.toFixed(1)}, ${lz.toFixed(1)}`);

  // --- the stairway: a flight climbed on its steps, then the village and its lookout wall
  const places = await page.evaluate(async () => {
    const L = await import('/src/world/layout/layout.js');
    return { stairs: L.STAIRWAY.points, village: L.VILLAGE, beam: L.islandPath(L.ISLAND.beams[2]), islandY: L.ISLAND.y1, caves: L.CAVES.map((c) => ({ id: c.id, nodes: c.nodes })), wheel: L.pierToWorld(L.PIER.wheel.along - 2.8, 0.5) };
  });
  const prompt = () => page.evaluate(() => [...document.querySelectorAll('.prompt.on span')].map((e) => e.textContent));
  const toward = (ax, az, bx, bz) => ((Math.atan2(-(bx - ax), -(bz - az)) * 180) / Math.PI + 360) % 360; // camera heading to walk from a to b
  {
    const [a, b2] = places.stairs;
    await place(a[0], a[1], toward(a[0], a[1], b2[0], b2[1]));
    await frames(3);
    const y0 = (await state()).y;
    // (run up it until the corner — within five seconds of the game's own time: so many frames were a different
    // stretch of time from one machine, or one run, to the next, and the robot stopped short or not)
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    const took = await page.evaluate(([bx, bz]) => new Promise((res) => {
      const app = window.__mmf, t0 = app.engine.time;
      const tick = () => { const p = app.player.pos, t = app.engine.time - t0; if (Math.hypot(p.x - bx, p.z - bz) < 1.2 || t > 5) res(+t.toFixed(2)); else requestAnimationFrame(tick); };
      tick();
    }), [b2[0], b2[1]]);
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ShiftLeft');
    await frames(2);
    const s1 = await state();
    check('climbs a flight of the stairway', Math.abs(y0 - a[2]) < 0.3 && Math.abs(s1.y - b2[2]) < 0.4 && Math.hypot(s1.x - b2[0], s1.z - b2[1]) < 2.5 && took <= 5, `from ${y0.toFixed(1)} to ${s1.y.toFixed(1)} (corner at ${b2[2]}) in ${took} s`);
    const top = places.stairs.at(-1), V = places.village;
    await place(top[0], top[1], 90); // from the top of the steps, west into the village
    await frames(3);
    await walk(24, true);
    const v1 = await state();
    await place(-357.5, 42, 270); // then east, into the wall of the lookout
    await frames(3);
    await walk(30, true);
    const v2 = await state();
    check('reaches the temple through its gate; the wall of the lookout holds', Math.abs(v1.y - V.y) < 0.3 && v1.x < top[0] - 8 && v2.x < -353.6 && Math.abs(v2.y - V.y) < 0.3, `walked to x ${v1.x.toFixed(1)} at ${v1.y.toFixed(1)} m; stopped at x ${v2.x.toFixed(1)}`);
    // up the steps of the great hall, onto its plinth; its walls hold
    const hall = await page.evaluate(() => {
      const app = window.__mmf, { player, input } = app, dt = 1 / 60;
      const go = (dx, dz, n) => { for (let f = 0; f < n; f++) { input.move.x = dx; input.move.y = -dz; input.run = false; input.jump = false; player.update(dt, 0, true); } input.move.x = 0; input.move.y = 0; };
      return import('/src/world/layout/layout.js').then((L) => {
        const H = L.VILLAGE.temple.hall, c = Math.cos(H.yaw), sn = Math.sin(H.yaw);
        const W = (lx, lz) => [H.x + lx * c + lz * sn, H.z - lx * sn + lz * c];
        const [sx, sz] = W(H.plinth + 4.5, 0.9), [tx, tz] = W(0, 0.9);
        player.teleport(sx, sz, 0);
        const y0 = player.pos.y;
        const l = Math.hypot(tx - sx, tz - sz);
        go((tx - sx) / l, (tz - sz) / l, 200);
        const lx = (player.pos.x - H.x) * c - (player.pos.z - H.z) * sn;
        return { y0, y: player.pos.y, want: L.VILLAGE.y + 0.94, front: lx, plinth: H.plinth };
      });
    });
    check('climbs the steps of the great hall and stops at its wall', Math.abs(hall.y0 - (hall.want - 0.9)) < 0.3 && Math.abs(hall.y - hall.want) < 0.12 && hall.front > 4.6 && hall.front < hall.plinth, `from ${hall.y0.toFixed(2)} up to ${hall.y.toFixed(2)} (plinth ${hall.want.toFixed(2)}), ${hall.front.toFixed(2)} m in front of the middle`);
  }

  // --- above the great waterfall: up the steps beside it, from terrace to terrace, then off the brink
  {
    const up = await page.evaluate(() => {
      const app = window.__mmf, { player, input, world } = app, dt = 1 / 60;
      const go = (dx, dz, n, run = true) => { for (let f = 0; f < n; f++) { input.move.x = dx; input.move.y = -dz; input.run = run; input.jump = false; player.update(dt, 0, true); } input.move.x = 0; input.move.y = 0; input.run = false; };
      return import('/src/world/layout/layout.js').then((L) => {
        const F = L.FALLS, out = { flights: [], levels: F.levels.map((t) => t.y) };
        for (const st of F.stairs) {
          const [a] = st.points;
          player.teleport(a[0], a[1], 0);
          const start = player.pos.y;
          for (let k = 0; k + 1 < st.points.length; k++) {
            const p = st.points[k], q = st.points[k + 1];
            for (let f = 0; f < 400 && Math.hypot(q[0] - player.pos.x, q[1] - player.pos.z) > 0.5; f++) { const dx = q[0] - player.pos.x, dz = q[1] - player.pos.z, l = Math.hypot(dx, dz); go(dx / l, dz / l, 1); }
            void p;
          }
          const end = st.points.at(-1);
          out.flights.push({ from: start, want0: st.points[0][2], to: player.pos.y, want: end[2], off: Math.hypot(end[0] - player.pos.x, end[1] - player.pos.z) });
        }
        // from the last flight, into the high clearing: its meadow, its lake (shallow), its fire
        {
          const G = L.GLADE, legs = [];
          for (const q of [[G.fire[0] - 3, G.fire[1] - 3], [-362.5, 189], [G.x + G.rx + 12, G.z]]) { for (let f = 0; f < 700 && Math.hypot(q[0] - player.pos.x, q[1] - player.pos.z) > 0.7; f++) { const dx = q[0] - player.pos.x, dz = q[1] - player.pos.z, l = Math.hypot(dx, dz); go(dx / l, dz / l, 1); } legs.push({ x: player.pos.x, y: player.pos.y, z: player.pos.z, swimming: player.swimming, wading: !!player.wading }); }
          out.glade = { legs, y: G.y, edge: Math.hypot((player.pos.x - G.x) / G.rx, (player.pos.z - G.z) / G.rz), seats: world.seats.filter((s) => Math.hypot(s.x - G.x, s.z - G.z) < 32).length, zone: L.ZONES.find((z) => z.id === 'glade')?.name, torrents: world.sky.torrents || 0 };
        }
        // wading in the top pool
        const pool = world.data.meta.streams.find((s) => s.id === 'torrent').samples.find((q) => Math.abs(q[2] - 46.25) < 0.12 && q[3] > 7);
        player.teleport(pool[0], pool[1], 0);
        for (let f = 0; f < 30; f++) go(0, 0, 1);
        out.pool = { y: player.pos.y, water: world.data.waterAt(pool[0], pool[1]), wading: player.wading, swimming: player.swimming };
        // from the lowest terrace, east over the brink of the great fall
        const lip = world.data.meta.streams.find((s) => s.id === 'torrent');
        void lip;
        player.teleport(-296, 123.2, 0);
        const y0 = player.pos.y;
        let dived = false, swam = false;
        for (let f = 0; f < 150; f++) { go(1, 0.08, 1); dived ||= player.diving; swam ||= player.swimming; }
        for (let f = 0; f < 200; f++) { go(0, 0, 1); swam ||= player.swimming; }
        out.leap = { y0, y: player.pos.y, x: player.pos.x, z: player.pos.z, walkable: world.collision.walkable(player.pos.x, player.pos.z), cave: !!player.cave, dived, swam, water: world.data.waterAt(player.pos.x, player.pos.z) };
        // …and out of the pool on foot, to the shore where the steps start
        for (let f = 0; f < 600 && Math.hypot(-277.5 - player.pos.x, 114.6 - player.pos.z) > 0.7; f++) { const dx = -277.5 - player.pos.x, dz = 114.6 - player.pos.z, l = Math.hypot(dx, dz); go(dx / l, dz / l, 1); }
        out.ashore = { x: player.pos.x, y: player.pos.y, z: player.pos.z, swimming: player.swimming };
        return out;
      });
    });
    const okFlights = up.flights.every((f) => Math.abs(f.from - f.want0) < 0.35 && Math.abs(f.to - f.want) < 0.35 && f.off < 1.2);
    check('climbs the steps beside the falls, from terrace to terrace', okFlights && up.flights.length === 4 && Math.abs(up.flights[2].to - up.levels[2]) < 0.4, up.flights.map((f) => `${f.from.toFixed(1)} → ${f.to.toFixed(1)} (${f.want})`).join(', '));
    check('the last flight leads to the high clearing: a meadow to walk, a lake to wade in, a wood that holds one in, places to sit', Math.abs(up.glade.legs[0].y - up.glade.y) < 0.9 && !up.glade.legs[0].swimming && up.glade.legs[1].wading && !up.glade.legs[1].swimming && up.glade.edge < 1.02 && up.glade.edge > 0.8 && up.glade.seats >= 14 && up.glade.zone === 'The High Clearing' && up.glade.torrents > 100, JSON.stringify(up.glade));
    check('wades in the top pool, leaps from the lowest terrace into the pool of the great fall', up.pool.water > 45.5 && up.pool.y < up.pool.water && (up.pool.wading || up.pool.swimming) && Math.abs(up.leap.y0 - up.levels[0]) < 0.3 && up.leap.y < 13.5 && up.leap.x > -288 && up.leap.walkable && !up.leap.cave, JSON.stringify({ pool: up.pool, leap: up.leap }));
    check('the leap ends in a swan dive into deep water; one walks out of the pool where the steps start', up.leap.dived && up.leap.swam && up.leap.y < up.leap.water && !up.ashore.swimming && up.ashore.y > 12.3 && Math.hypot(up.ashore.x + 277.5, up.ashore.z - 114.6) < 1, JSON.stringify({ leap: up.leap, ashore: up.ashore }));
  }

  // --- the secret cove: swum to along the foot of the cliffs, without waking the shark
  {
    const cove = await page.evaluate(() => {
      const app = window.__mmf, { player, input, world } = app, g = world.games, dt = 1 / 30;
      const go = (dx, dz, n) => { for (let f = 0; f < n; f++) { input.move.x = dx; input.move.y = -dz; input.run = true; input.jump = false; player.update(dt, 0, true); g._tickShark(dt, f * dt, player); } input.move.x = 0; input.move.y = 0; input.run = false; };
      return import('/src/world/layout/layout.js').then((L) => {
        const route = [[150, 100], [176, 118], [200, 140], [214, 160], [213, 174], [203, 184], [193, 190], [184, 194], [179, 196]];
        player.teleport(route[0][0], route[0][1], 0);
        for (let f = 0; f < 60; f++) go(0, 0, 1);
        const out = { swam: player.swimming, minFar: 1e9, modes: new Set() };
        for (const q of route.slice(1)) {
          for (let f = 0; f < 600 && Math.hypot(q[0] - player.pos.x, q[1] - player.pos.z) > 1.2; f++) { const dx = q[0] - player.pos.x, dz = q[1] - player.pos.z, l = Math.hypot(dx, dz); go(dx / l, dz / l, 1); out.minFar = Math.min(out.minFar, g.seaEdgeDistance(player.pos.x, player.pos.z)); out.modes.add(g.sharkState.mode); }
        }
        for (let f = 0; f < 30; f++) go(0, 0, 1);
        const zone = L.ZONES.find((z) => z.id === 'cove');
        return { swam: out.swam, minFar: out.minFar, modes: [...out.modes], dead: !!player.dead, x: player.pos.x, y: player.pos.y, z: player.pos.z, swimming: player.swimming, d: Math.hypot(player.pos.x - L.COVE.x, player.pos.z - L.COVE.z), hidden: zone.hidden === true, seats: world.seats.filter((s) => Math.hypot(s.x - L.COVE.x, s.z - L.COVE.z) < 14).length };
      });
    });
    await frames(30);
    const named = await page.evaluate(() => document.querySelector('.hud .zone').textContent);
    check('swims round the cape to the secret cove and lands on its beach; the shark stays away', cove.swam && !cove.dead && !cove.swimming && cove.y > 0.3 && cove.d < 9 && cove.minFar > 30 && cove.modes.join() === 'patrol' && cove.hidden && cove.seats >= 18 && named === 'The Secret Cove', JSON.stringify({ ...cove, named }));
  }

  // --- the cave behind the fall that drops into the sea: only a swimmer finds it, along the foot of the cliffs
  {
    const den = await page.evaluate(() => {
      const app = window.__mmf, { player, input, world } = app, g = world.games, dt = 1 / 30;
      const go = (dx, dz, n) => { for (let f = 0; f < n; f++) { input.move.x = dx; input.move.y = -dz; input.run = true; input.jump = false; player.update(dt, 0, true); g._tickShark(dt, f * dt, player); } input.move.x = 0; input.move.y = 0; input.run = false; };
      const to = (q, max = 900) => { for (let f = 0; f < max && Math.hypot(q[0] - player.pos.x, q[1] - player.pos.z) > 0.8; f++) { const dx = q[0] - player.pos.x, dz = q[1] - player.pos.z, l = Math.hypot(dx, dz); go(dx / l, dz / l, 1); out.minFar = Math.min(out.minFar, g.seaEdgeDistance(player.pos.x, player.pos.z)); out.modes.add(g.sharkState.mode); } };
      const out = { minFar: 1e9, modes: new Set() };
      return import('/src/world/layout/layout.js').then((L) => {
        const cave = L.CAVES.find((c) => c.id === 'sea'), [mx, mz] = cave.nodes[0], [nx, nz] = cave.nodes[1], l = Math.hypot(nx - mx, nz - mz), ox = (mx - nx) / l, oz = (mz - nz) / l; // out of the mouth
        player.teleport(95, -122, 0);
        for (let f = 0; f < 60; f++) go(0, 0, 1);
        out.swam = player.swimming;
        // elsewhere the foot of the cliffs cannot be reached
        for (const q of [[105, -140], [128, -152], [150, -172]]) to(q);
        for (let f = 0; f < 200; f++) go(-0.7, -0.7, 1);
        out.wall = { x: player.pos.x, z: player.pos.z, h: world.data.heightAt(player.pos.x, player.pos.z), swimming: player.swimming };
        for (const q of [[152, -173], [166, -190], [mx + ox * 13, mz + oz * 13], [mx + ox * 6, mz + oz * 6]]) to(q);
        out.before = { swimming: player.swimming, cave: !!player.cave };
        for (const q of [[mx + ox * 0.5, mz + oz * 0.5], [nx, nz], ...cave.nodes.slice(2, 5).map((n) => [n[0], n[1]])]) to(q);
        const room = cave.nodes[4], zone = L.ZONES.find((z) => z.id === 'sea');
        Object.assign(out, { x: player.pos.x, y: player.pos.y, z: player.pos.z, cave: player.cave?.name || null, floor: room[3], d: Math.hypot(player.pos.x - room[0], player.pos.z - room[1]), dead: !!player.dead, swimming: player.swimming, hidden: zone.hidden === true, modes: [...out.modes], seats: world.seats.filter((s) => Math.hypot(s.x - room[0], s.z - room[1]) < 8).length });
        return out;
      });
    });
    await frames(30);
    const named = await page.evaluate(() => document.querySelector('.hud .zone').textContent);
    check('swims along the northern cliffs, through the fall into the cave behind it; the shark stays away', den.swam && den.wall.swimming && den.wall.h < -1 && den.before.swimming && !den.before.cave && den.cave === 'sea' && !den.dead && !den.swimming && Math.abs(den.y - den.floor) < 0.3 && den.d < 2 && den.minFar > 30 && den.modes.join() === 'patrol' && den.hidden && den.seats >= 3 && named === "The Smugglers' Den", JSON.stringify({ ...den, named }));
  }

  // --- the golden cove: swum to along the same cliffs, further up; its beach shelves into the sea, so that
  // one walks out of the water; the stair across the face of the cliff climbs to the ledge of the golden dog
  {
    const gold = await page.evaluate(() => {
      const app = window.__mmf, { player, input, world } = app, g = world.games, dt = 1 / 30;
      const go = (dx, dz, n) => { for (let f = 0; f < n; f++) { input.move.x = dx; input.move.y = -dz; input.run = true; input.jump = false; player.update(dt, 0, true); g._tickShark(dt, f * dt, player); } input.move.x = 0; input.move.y = 0; input.run = false; };
      const out = { minFar: 1e9, modes: new Set(), landed: null };
      const to = (q, max = 1500, sea = true) => {
        for (let f = 0; f < max && Math.hypot(q[0] - player.pos.x, q[1] - player.pos.z) > 0.8; f++) {
          const dx = q[0] - player.pos.x, dz = q[1] - player.pos.z, l = Math.hypot(dx, dz);
          go(dx / l, dz / l, 1);
          if (sea) { out.minFar = Math.min(out.minFar, g.seaEdgeDistance(player.pos.x, player.pos.z)); out.modes.add(g.sharkState.mode); }
          // (where the swimmer finds the bottom and walks: on the beach, well outside the pocket of sand)
          if (!out.landed && !player.swimming && player.pos.y > 0.3) out.landed = { x: +player.pos.x.toFixed(1), z: +player.pos.z.toFixed(1), y: +player.pos.y.toFixed(2) };
        }
      };
      return import('/src/world/layout/layout.js').then((L) => {
        const N = L.NORTH, C = N.cove, st = N.stairs[0].points, dog = world.places.crokmou;
        player.teleport(178, -200, 0);
        for (let f = 0; f < 60; f++) go(0, 0, 1);
        out.swam = player.swimming;
        for (const q of [[192, -215], [203, -232]]) to(q);
        out.offshore = { swimming: player.swimming, far: +g.seaEdgeDistance(player.pos.x, player.pos.z).toFixed(1) };
        for (const q of [[210, -246], [215, -256]]) to(q);
        to([C.x, C.z]);
        out.sand = { y: +player.pos.y.toFixed(2), swimming: player.swimming, d: +Math.hypot(player.pos.x - C.x, player.pos.z - C.z).toFixed(1) };
        out.beach = out.landed ? +(Math.hypot((out.landed.x - C.x) / C.rx, (out.landed.z - C.z) / C.rz)).toFixed(2) : 0; // > 1: outside the pocket
        for (const q of st) to([q[0], q[1]], 1500, false);
        out.top = { y: +player.pos.y.toFixed(2), want: N.ledge.y };
        // up to the plinth, as near as it lets one
        for (let f = 0; f < 300 && Math.hypot(dog.x - player.pos.x, dog.z - player.pos.z) > dog.reach - 0.6; f++) { const dx = dog.x - player.pos.x, dz = dog.z - player.pos.z, l = Math.hypot(dx, dz); go(dx / l, dz / l, 1); }
        Object.assign(out, { dead: !!player.dead, modes: [...out.modes], minFar: +out.minFar.toFixed(1), dog: +Math.hypot(dog.x - player.pos.x, dog.z - player.pos.z).toFixed(1), reach: dog.reach });
        return out;
      });
    });
    await frames(30);
    const seen = await page.evaluate(() => ({ zone: document.querySelector('.hud .zone').textContent, prompts: [...document.querySelectorAll('.prompt.on span')].map((e) => e.textContent) }));
    check('swims on along the cliffs to the golden cove (the shark stays away), walks out of the sea on its beach, climbs the stair to the golden dog',
      gold.swam && gold.offshore.swimming && gold.minFar > 30 && gold.modes.join() === 'patrol' && !gold.dead && !!gold.landed && gold.beach > 1.3 && gold.landed.y < 1.0
      && !gold.sand.swimming && gold.sand.d < 1.5 && Math.abs(gold.sand.y - 1.15) < 0.2 && Math.abs(gold.top.y - gold.top.want) < 0.5 && gold.dog < gold.reach && seen.zone === 'The Golden Cove' && seen.prompts.some((t) => /CROKMOU|Crokmou/.test(t)),
      JSON.stringify({ ...gold, ...seen }));
    // the dog is not alone up there: a cat at its right, a snake at its left, a bird on its head — sculpted with
    // it (one mesh), in tones of its gold; and the tablet of the plinth is for every pet, the dog named on it
    {
      const pets = await page.evaluate(async () => {
        const m = window.__mmf, L = await import('/src/world/layout/layout.js'), h = L.NORTH.statue.height, d = m.world.places.group.getObjectByName('golden-dog'), p = d.geometry.attributes.position, c = d.geometry.attributes.color;
        const out = { one: d.isMesh && !Array.isArray(d.material), v: p.count, cat: 0, catTop: 0, snake: 0, bird: 0, top: 0, tones: new Set(), tablet: m.world.places.crokmou.tablet.join(' | ') };
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i) / h, y = p.getY(i) / h; // (x is the dog's left; the heights are in heights of the statue)
          if (x < -0.33 && y < 0.4) { out.cat++; out.catTop = Math.max(out.catTop, y); }
          if (x > 0.32 && y < 0.3) out.snake++;
          if (y > 0.985) out.bird++;
          out.top = Math.max(out.top, y);
          out.tones.add(Math.round(c.getY(i) * 5));
        }
        out.tones = out.tones.size; out.catTop = +out.catTop.toFixed(2); out.top = +out.top.toFixed(2);
        return out;
      });
      check('the golden dog is not alone: a cat sits at its right, a snake is coiled at its left, a bird is perched on its head — one mesh with it, in several tones of its gold; the tablet of the plinth is for every pet, and names the dog',
        pets.one && pets.v > 9000 && pets.v < 20000 && pets.cat > 150 && pets.catTop > 0.24 && pets.snake > 150 && pets.bird > 40 && pets.top > 1.02 && pets.top < 1.1 && pets.tones >= 4
        && /EVERY PET/.test(pets.tablet) && /LOVED/.test(pets.tablet) && /CROKMOU, BEST DOG EVER/.test(pets.tablet), JSON.stringify(pets));
    }
    // round the drum of the plinth: the plaques of the companions. Their picture exists because somebody is up
    // here; in front of whoever stands by the drum is a column of two plates (none in front of the tablet)
    const plates = await page.evaluate(() => {
      const m = window.__mmf, q = m.world.places.plaques, dog = m.world.places.crokmou, w = q.where(10), g = m.world.places.group;
      const out = { count: q.count, painted: q.painted, tablet: q.columnAt(dog.x, dog.z), column: q.columnAt(w.sx, w.sz), ids: q.ids(q.columnAt(w.sx, w.sz) ?? 0).map((p) => `${p.id} ${p.row}`).join(), mesh: !!g.getObjectByName('golden:plaques')?.visible, sign: !!g.getObjectByName('golden:companions'), away: q.columnAt(w.sx + (w.sx - w.x) * 3, w.sz + (w.sz - w.z) * 3) };
      m.player.teleport(w.sx, w.sz, 0);
      out.stands = { walkable: m.world.collision.walkable(w.sx, w.sz), y: +m.player.pos.y.toFixed(1) };
      return out;
    });
    await frames(6);
    await page.evaluate(() => window.__mmf.player.teleport(98, 0, 0));
    await frames(8);
    const platesGone = await page.evaluate(() => { const m = window.__mmf, q = m.world.places.plaques; return { painted: q.painted, mesh: !!m.world.places.group.getObjectByName('golden:plaques')?.visible }; });
    check('round the plinth of the golden dog, the plaques of the companions: seventy-two plates in two rows, a column of two in front of whoever stands by the drum; their picture is made for who climbs up there and thrown away behind them',
      plates.count === 72 && plates.painted && plates.mesh && plates.sign && plates.tablet === null && plates.column === 9 && plates.ids === 'plaque:10 upper,plaque:46 lower' && plates.away === null && plates.stands.walkable && Math.abs(plates.stands.y - gold.top.want) < 0.5
      && !platesGone.painted && !platesGone.mesh, JSON.stringify({ plates, platesGone }));
  }

  // --- the wall of the companions (switch plaqueWall, off as the fair is delivered): built — and loaded — once it is
  // on; then, from the ledge, a walker climbs its library stair flight after flight to the highest gallery and walks
  // along it to its last column, at any frame rate; in front of each column, its two plates; their picture is made
  // for who comes near and thrown away behind them; off, it goes at once, and whoever stood on it is put back at
  // the foot of its stair
  {
    const before = await page.evaluate(() => ({ wall: !!window.__mmf.world.places.wall, built: !!window.__mmf.world.places.group.getObjectByName('companions') }));
    await page.evaluate(() => window.__mmf.plaqueWall(true));
    const climb = await page.evaluate(async () => {
      const app = window.__mmf, { player, input, world } = app, P = await import('/src/world/layout/plaquewall.js'), wall = world.places.wall;
      const out = { on: wall.on, count: wall.count, first: wall.first, runs: [] };
      const mid = (f) => (f.lo + f.hi) / 2, along = (e, a0, a1) => { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0))); return Array.from({ length: n + 1 }, (_, i) => P.point(a0 + ((a1 - a0) * i) / n, e)); };
      const last = P.WALL.to - (0.5 * (P.WALL.to - P.WALL.from)) / P.COLUMNS[3], path = [...along(0.86, 100, P.FLIGHTS[0].a0 - 1)];
      for (const f of P.FLIGHTS) {
        const L = P.LANDINGS[f.g], next = P.FLIGHTS[f.g + 1], a = (L.a0 + L.a1) / 2;
        path.push(...along(mid(f), f.a0 - 0.5, f.a1 + 1), P.point(a, mid(f)), P.point(a, next ? mid(next) : mid(P.DECKS[f.g])));
        if (next) path.push(...along(mid(next), a, L.a1 - 0.5)); else path.push(...along(mid(P.DECKS[f.g]), a, last));
      }
      for (const dt of [1 / 30, 1 / 60]) {
        const go = (dx, dz) => { input.move.x = dx; input.move.y = -dz; input.run = false; input.jump = false; player.update(dt, 0, true); };
        const [sx, sz] = path[0];
        player.teleport(sx, sz, 0);
        for (let f = 0; f < 20; f++) go(0, 0);
        let top = player.pos.y, fell = 0, frames = 0;
        for (const q of path) {
          for (let f = 0; f < 400 && Math.hypot(q[0] - player.pos.x, q[1] - player.pos.z) > 0.45; f++, frames++) {
            const dx = q[0] - player.pos.x, dz = q[1] - player.pos.z, l = Math.hypot(dx, dz);
            go(dx / l, dz / l);
            top = Math.max(top, player.pos.y); fell = Math.max(fell, top - player.pos.y);
          }
        }
        input.move.x = 0; input.move.y = 0;
        for (let f = 0; f < 10; f++) go(0, 0);
        const end = path[path.length - 1], col = wall.columnAt(player.pos.x, player.pos.z, player.pos.y);
        out.runs.push({ dt: Math.round(1 / dt), y: +player.pos.y.toFixed(2), left: +Math.hypot(end[0] - player.pos.x, end[1] - player.pos.z).toFixed(2), fell: +fell.toFixed(2), secs: +(frames * dt).toFixed(1), col, ids: col ? wall.ids(col).map((q) => `${q.id} ${q.row}`).join() : '' });
      }
      // in front of plate 200: its column, its two plates; the picture made, the plates drawn
      const w = wall.where(200);
      player.teleport(w.sx, w.sz, 0);
      const col = wall.columnAt(player.pos.x, player.pos.z, player.pos.y);
      out.at200 = { y: +player.pos.y.toFixed(2), want: w.sy, ids: col ? wall.ids(col).map((q) => q.n).join() : '' };
      return out;
    });
    await frames(12);
    const near = await page.evaluate(() => { const m = window.__mmf, w = m.world.places.wall, g = m.world.places.group; return { painted: w.painted, plates: !!g.getObjectByName('companions:plates')?.visible, shown: w.group.visible }; });
    await page.evaluate(() => window.__mmf.player.teleport(98, 0, 0));
    await frames(8);
    const far = await page.evaluate(() => { const w = window.__mmf.world.places.wall; return { painted: w.painted }; });
    // off, with somebody on a gallery: put back at the foot of the stair; nothing of it is there any more
    const off = await page.evaluate(async () => {
      const m = window.__mmf, w = m.world.places.wall, p = w.where(150);
      m.player.teleport(p.sx, p.sz, 0);
      const on = +m.player.pos.y.toFixed(2);
      await m.plaqueWall(false);
      const out = { on, at: [+m.player.pos.x.toFixed(2), +m.player.pos.y.toFixed(2), +m.player.pos.z.toFixed(2)], foot: [+w.foot.x.toFixed(2), +w.foot.z.toFixed(2)], shown: w.group.visible, walkable: m.world.collision.walkable(p.sx, p.sz), ground: +m.world.collision.groundAt(p.sx, p.sz, 60).toFixed(2), column: w.columnAt(p.sx, p.sz, p.sy) };
      m.player.teleport(98, 0, 0);
      return out;
    });
    check('the wall of the companions comes when its switch is on (not before): from the ledge a walker climbs its stair, flight after flight, to the highest gallery and along it to its last column — at 30 and at 60 frames a second, never falling —; in front of each column, its two plates; its picture made near it, thrown away far from it',
      !before.wall && !before.built && climb.on && climb.count === 324 && climb.first === 73
      && climb.runs.length === 2 && climb.runs.every((r) => Math.abs(r.y - 58.2) < 0.05 && r.left < 0.6 && r.fell < 0.5 && r.col?.g === 3 && /plaque:3\d\d upper,plaque:3\d\d lower/.test(r.ids))
      && Math.abs(climb.at200.y - climb.at200.want) < 0.05 && climb.at200.ids.split(',').includes('200') && near.painted && near.plates && near.shown && !far.painted,
      JSON.stringify({ before, climb, near, far }));
    check('switched off as the game runs: whoever stood on a gallery is put back at the foot of the stair; the wall is no longer drawn, walked on or offered',
      Math.abs(off.on - 51.6) < 0.05 && Math.hypot(off.at[0] - off.foot[0], off.at[2] - off.foot[1]) < 0.5 && off.at[1] < 45.2 && !off.shown && !off.walkable && off.ground < 51 && off.column === null,
      JSON.stringify(off));
  }

  // --- the sky villages: carried there from the Sky Gate, and back through the ring
  {
    const g = await page.evaluate(() => {
      const s = window.__mmf.sky, seats = window.__mmf.world.seats, prices = {};
      for (const v of s.villages) (prices[v.life] ||= []).push(v.y); // (what each costs: once, for good)
      const tiers = Object.keys(prices).map(Number).sort((a, b) => a - b);
      return {
        gate: s.gate, n: s.villages.length, names: s.villages.map((v) => v.name), tiers, each: tiers.map((t) => prices[t].length),
        rising: tiers.every((t, k) => k === 0 || Math.min(...prices[t]) >= Math.max(...prices[tiers[k - 1]])),
        seats: Math.min(...s.villages.map((v) => seats.filter((q) => Math.hypot(q.x - v.x, q.z - v.z) < 12.5).length)), hire: s.villages.filter((v) => v.forHire).length,
      };
    });
    await place(g.gate.arrive[0], g.gate.arrive[1], 0);
    await frames(4);
    const offered = await prompt();
    await page.keyboard.press('KeyE');
    await page.waitForSelector('.villages.on', { timeout: 5000 });
    // (the window of the villages: a card each — its name, its price or that it is not for sale, its height, its visits, the way there)
    const panel = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.villages .vl-card')];
      return { cards: cards.length, tags: [...new Set(cards.map((c) => c.querySelector('.vl-tag').textContent))], prices: cards.map((c) => c.querySelector('.vl-price').textContent), go: cards.filter((c) => [...c.querySelectorAll('button')].some((b) => b.textContent === 'Go there')).length, visits: cards.filter((c) => /visits?$/.test(c.querySelector('.vl-stats').textContent)).length, steps: cards.every((c) => c.querySelectorAll('.vl-steps i').length === 10), demo: cards.find((c) => c.classList.contains('is-demo'))?.querySelector('h3').textContent };
    });
    const listed = await page.evaluate(() => [...document.querySelectorAll('.villages .vl-card h3')].map((b) => b.textContent));
    await page.evaluate(() => [...document.querySelectorAll('.villages .vl-card')][7].querySelector('.vl-go').click());
    await frames(30);
    const there = await page.evaluate(() => {
      const m = window.__mmf, p = m.player.pos, v = m.sky.villageAt(p.x, p.z);
      // which way the camera looks: at the valley?
      const f = new m.THREE.Vector3(); m.engine.camera.getWorldDirection(f);
      const toValley = v ? Math.hypot(-60 - p.x, 10 - p.z) : 1;
      return { village: v && v.name, y: p.y, want: v && v.y, grounded: m.player.grounded, zone: document.querySelector('.hud .zone').textContent, open: document.querySelector('.villages').classList.contains('on'), facing: v ? (f.x * (-60 - p.x) + f.z * (10 - p.z)) / toValley : 0, walkable: m.world.collision.walkable(p.x, p.z) };
    });
    // the edge of the shelf holds; then back through the ring
    const back = await page.evaluate(() => {
      const m = window.__mmf, { player, input } = m, dt = 1 / 60, v = m.sky.villageAt(player.pos.x, player.pos.z);
      const go = (dx, dz, n) => { for (let f = 0; f < n; f++) { input.move.x = dx; input.move.y = -dz; input.run = true; input.jump = false; player.update(dt, 0, true); } input.move.x = 0; input.move.y = 0; input.run = false; };
      go(Math.sin(v.yaw + 0.7), Math.cos(v.yaw + 0.7), 240); // towards the valley, a little to the side of the bench
      const edge = Math.hypot(player.pos.x - v.x, player.pos.z - v.z), y = player.pos.y;
      player.teleport(v.ring[0] + Math.sin(v.yaw) * 1.6, v.ring[1] + Math.cos(v.yaw) * 1.6, 0);
      return { edge, y, vy: v.y };
    });
    // at the board of a village for hire: what it costs
    const hire = await page.evaluate(() => {
      const m = window.__mmf, v = m.sky.villageAt(m.player.pos.x, m.player.pos.z) || m.sky.villages[7];
      m.player.teleport(v.board[0] - Math.sin(v.yaw) * 1.6, v.board[1] - Math.cos(v.yaw) * 1.6, v.yaw);
      return { name: v.name, life: v.life, motto: v.motto };
    });
    await frames(6);
    const board = await prompt();
    await page.evaluate(() => { const m = window.__mmf, v = m.sky.villageAt(m.player.pos.x, m.player.pos.z); m.player.teleport(v.ring[0] + Math.sin(v.yaw) * 1.6, v.ring[1] + Math.cos(v.yaw) * 1.6, 0); });
    await frames(4);
    const ring = await prompt();
    await page.keyboard.press('KeyE');
    await frames(20);
    const home = await page.evaluate(() => { const m = window.__mmf, p = m.player.pos; return { d: Math.hypot(p.x - m.sky.gate.x, p.z - m.sky.gate.z), village: m.sky.villageAt(p.x, p.z), byId: m.sky.find('eagle-rest')?.name, byNumber: m.sky.find('50')?.name }; });
    check('fifty villages: ten prices, five villages at each, the higher the dearer; twenty places to sit in each; the board of one for hire says what it costs — once, for good —, and so does its sign', g.n === 50 && g.tiers.join() === '49,99,199,399,799,1599,3199,6399,12799,25599' && g.each.every((k) => k === 5) && g.rising && g.seats >= 20 && g.hire === 49 && board.some((b) => b.startsWith(`Buy ${hire.name}`) && b.endsWith(', for good')) && /^For sale · \$[\d,]+, for good$/.test(hire.motto), JSON.stringify({ tiers: g.tiers, each: g.each, rising: g.rising, seats: g.seats, hire, board }));
    // a village that has been taken (the demonstration one): its name and its emblem, its link at the sign and at its board
    const taken = await page.evaluate(() => {
      const m = window.__mmf, v = m.sky.find('orka');
      if (!v) return null;
      m.player.teleport(v.sign[0] + Math.sin(v.yaw) * 1.5, v.sign[1] + Math.cos(v.yaw) * 1.5, v.yaw);
      return { name: v.name, motto: v.motto, url: v.url, forHire: v.forHire, emblem: v.emblem, pitch: (v.pitch || []).length, board: v.board, yaw: v.yaw, brand: !!m.world.sky.group.getObjectByName('sky-brand') };
    });
    await frames(6);
    const atSign = await prompt();
    await page.evaluate((v) => { const m = window.__mmf; m.player.teleport(v.board[0] + Math.sin(v.yaw) * 1.5, v.board[1] + Math.cos(v.yaw) * 1.5, v.yaw); }, taken);
    await frames(6);
    const atBoard = await prompt();
    check('a village that has been taken: its name, its emblem and its board; its link is offered at the sign and at the board; it is not for sale',
      taken && taken.name === 'orka.chat' && taken.url === 'https://orka.chat' && !taken.forHire && taken.emblem === 'orca' && taken.pitch >= 3 && taken.brand && atSign.includes('Visit orka.chat') && atBoard.includes('Visit orka.chat') && !atBoard.some((b) => b.startsWith('Buy')), JSON.stringify({ taken, atSign, atBoard }));
    await page.evaluate(() => { const m = window.__mmf; m.player.teleport(m.sky.gate.x + 2, m.sky.gate.z + 2, 0); });
    await frames(4);
    check('the Sky Gate offers fifty villages in a window — a card each, with its price ("$49, for good" and up) or the demonstration, its height, its visits, the way there —; one is carried to the one chosen, facing the valley', offered.includes('Travel to a sky village') && g.n === 50 && listed.length === 50 && there.village === listed[7] && Math.abs(there.y - there.want) < 0.5 && there.grounded && there.zone === there.village && !there.open && there.facing > 0.5 && there.walkable
      && panel.cards === 50 && panel.go === 50 && panel.visits === 50 && panel.steps && panel.demo === 'orka.chat' && panel.tags.join() === 'For sale,Demo' && panel.prices.filter((t) => /^\$[\d,]+, for good$/.test(t)).length === 49 && panel.prices[0] === '$49, for good' && panel.prices.includes('A demonstration'), JSON.stringify({ offered, there, panel }));
    check('nobody walks off a village; its ring leads back to the valley', back.edge < 12.6 && Math.abs(back.y - back.vy) < 0.6 && ring.includes('Back to the valley') && ring.includes('Another village') && home.d < 4 && !home.village && home.byId === 'Eagle Rest' && home.byNumber === g.names[49], JSON.stringify({ back, ring, home }));
  }

  // --- the island: its wall is not climbed, its walkways hold, and the boulder flattens whoever stays on the path
  {
    const isl = await page.evaluate(async () => {
      const L = await import('/src/world/layout/layout.js');
      const app = window.__mmf, { player, input, world } = app, g = world.games, dt = 1 / 60;
      const out = {};
      const at = (u) => L.islandPath(u);
      const still = (n) => { for (let f = 0; f < n; f++) { input.move.x = 0; input.move.y = 0; input.jump = false; player.update(dt, 0, true); } };
      const go = (dx, dz, n, run = false) => { for (let f = 0; f < n; f++) { input.move.x = dx; input.move.y = -dz; input.run = run; input.jump = false; player.update(dt, 0, true); } input.move.x = 0; input.move.y = 0; input.run = false; };
      // the wall, between two hollows: walking and hopping into it leads nowhere
      const w = at(0.45);
      player.teleport(w.x, w.z, 0); still(5);
      out.pathY = player.pos.y; out.pathWant = w.y;
      for (let k = 0; k < 6; k++) { go(-w.nx, -w.nz, 40, true); input.jump = true; player.update(dt, 0, true); go(-w.nx, -w.nz, 40, true); }
      still(60);
      out.wall = { up: player.pos.y - w.y, inward: (w.x - player.pos.x) * w.nx + (w.z - player.pos.z) * w.nz };
      // out on a walkway (the first station: two walkways joined by a third along the cliff)
      const slabs = world.places.platforms.filter((q) => q.type === 'slab' && q.hw === 0.3);
      const outer = slabs[2]; // the one along the cliff
      const s0 = slabs[0];
      player.teleport(s0.x, s0.z, 0); still(5);
      out.walkway = { y: player.pos.y, want: s0.y, grounded: player.grounded };
      // walk along it to its far end, then onto the outer one
      const yaw = s0.yaw, ox = Math.sin(yaw), oz = Math.cos(yaw);
      const sign = Math.sign((outer.x - s0.x) * ox + (outer.z - s0.z) * oz) || 1;
      go(ox * sign, oz * sign, 70);
      still(10);
      out.outer = { y: player.pos.y, want: outer.y, d: Math.hypot(player.pos.x - outer.x, player.pos.z - outer.z), grounded: player.grounded };
      // the rope on the sea side holds: keep walking out
      go(ox * sign, oz * sign, 90, true);
      still(10);
      out.rope = { y: player.pos.y, grounded: player.grounded };
      // the boulder: frozen where it passes that station (its clock is the time of day)
      const station = at(L.ISLAND.beams[0]);
      const travel = L.ISLAND_LENGTH / L.BOULDER.speed, when = (1 - L.ISLAND.beams[0]) * travel * 1000;
      const left = g.boulderState(when), c = g.boulderAt;
      out.boulder = { left, off: Math.hypot(c.x - station.x, c.z - station.z), y: c.y - station.y };
      const deaths = [];
      const died = (x, y, z) => { player.dead = null; player.pos.set(x, y, z); player.grounded = true; g._tickBoulder(player, when); const d = player.dead ? player.dead.cause : null; if (player.dead) { deaths.push(player.dead.respawn); player.dead = null; document.body.classList.remove('dead'); } return d; };
      out.safeOuter = died(player.pos.x, player.pos.y, player.pos.z);
      // in the hollow nearest to it (inside the rock, off the path)
      const hollow = at(0.1), HW = L.ISLAND.width / 2;
      const whenH = (1 - 0.1) * travel * 1000;
      g.boulderState(whenH);
      const hx = hollow.x - hollow.nx * (HW + 1.6), hz = hollow.z - hollow.nz * (HW + 1.6);
      player.dead = null; player.pos.set(hx, hollow.y, hz); g._tickBoulder(player, whenH);
      out.safeHollow = player.dead ? player.dead.cause : null; player.dead = null;
      // on the path itself
      g.boulderState(when);
      out.onPath = died(station.x, station.y, station.z);
      out.respawn = deaths[0] ? { x: deaths[0][0], z: deaths[0][1], walkable: world.collision.walkable(deaths[0][0], deaths[0][1]), y: world.collision.spawnHeight(deaths[0][0], deaths[0][1]) } : null;
      player.teleport(-100, -40, 0);
      return out;
    });
    check('the island wall is not climbed, by walking or by hopping', Math.abs(isl.pathY - isl.pathWant) < 0.25 && isl.wall.up < 0.9 && isl.wall.inward < 6, `ended ${isl.wall.up.toFixed(2)} m above the path, ${isl.wall.inward.toFixed(2)} m into the rock side`);
    check('walks out on a walkway over the drop; the rope on the sea side holds', Math.abs(isl.walkway.y - isl.walkway.want) < 0.05 && isl.walkway.grounded && Math.abs(isl.outer.y - isl.outer.want) < 0.05 && isl.outer.grounded && isl.rope.grounded && Math.abs(isl.rope.y - isl.outer.want) < 0.05, JSON.stringify({ walkway: isl.walkway, outer: isl.outer, rope: isl.rope }));
    check('the boulder flattens whoever stands on the path, spares the walkway and the hollow', isl.onPath === 'Flattened by the boulder' && isl.safeOuter === null && isl.safeHollow === null && isl.boulder.off < 0.5 && !!isl.respawn && isl.respawn.walkable && isl.respawn.y > 0.3, JSON.stringify({ onPath: isl.onPath, outer: isl.safeOuter, hollow: isl.safeHollow, boulder: isl.boulder, respawn: isl.respawn }));
  }

  // --- sitting down to work on a beanbag, lying in a hammock
  {
    const spot = await page.evaluate(() => { const w = window.__mmf.world, s = w.seats.find((q) => q.work), h = w.seats.find((q) => q.pose === 6 && !/towel/.test(q.label || '')), t = w.seats.find((q) => /towel/.test(q.label || '')); return { s: [s.x, s.z], h: [h.x, h.z], t: t ? [t.x, t.z] : null }; });
    await place(spot.s[0] + 0.5, spot.s[1] + 0.9, 0);
    await frames(3);
    const offered = await prompt();
    await page.keyboard.press('KeyE');
    await frames(10);
    const sat = await page.evaluate(() => { const a = window.__mmf; return { anim: a.player.anim, seat: !!a.player.seat, laptop: !!a.me.laptop?.visible }; });
    await page.keyboard.press('KeyL');
    await frames(4);
    const closed = await page.evaluate(() => ({ anim: window.__mmf.player.anim, laptop: !!window.__mmf.me.laptop?.visible }));
    await page.keyboard.press('KeyE');
    await frames(6);
    const up = await page.evaluate(() => !!window.__mmf.player.seat);
    check('sits on a beanbag with a laptop, closes it, gets up', offered.includes('Sit down') && sat.seat && sat.anim === 7 && sat.laptop && closed.anim === 5 && !closed.laptop && !up, `${JSON.stringify(offered)} → ${JSON.stringify(sat)} → ${JSON.stringify(closed)}`);
    await place(spot.h[0] + 1.1, spot.h[1] + 0.3, 0);
    await frames(3);
    const offer2 = await prompt();
    await page.keyboard.press('KeyE');
    await frames(10);
    const lying = await page.evaluate(() => window.__mmf.player.anim);
    await page.keyboard.press('Space');
    await frames(6);
    check('lies down in a hammock, jumps out of it', offer2.includes('Lie down') && lying === 6 && !(await page.evaluate(() => !!window.__mmf.player.seat)), `${JSON.stringify(offer2)}, pose ${lying}`);
    await place(spot.t[0] + 1.1, spot.t[1] + 0.3, 0);
    await frames(3);
    const offer3 = await prompt();
    await page.keyboard.press('KeyE');
    await frames(10);
    const towel = await page.evaluate(() => window.__mmf.player.anim);
    await page.keyboard.press('Space');
    await frames(6);
    check('lies down on a towel of the beach, and is up again with a jump', offer3.includes('Lie down on the towel') && towel === 6 && !(await page.evaluate(() => !!window.__mmf.player.seat)), `${JSON.stringify(offer3)}, pose ${towel}`);
  }

  // --- the big wheel: boarded from the platform when a car comes by
  {
    await place(places.wheel[0], places.wheel[1], 270);
    await frames(3);
    // (a car is only at the platform for a moment: it is boarded the very frame it is offered, and followed up)
    const ride = await page.evaluate(() => new Promise((res) => {
      const app = window.__mmf, t0 = performance.now(), out = { offered: false, y0: app.player.pos.y };
      const tick = () => {
        const p = [...document.querySelectorAll('.prompt.on span')].map((e) => e.textContent);
        if (!app.player.seat && p.includes('Board the wheel')) { out.offered = true; out.y0 = app.player.pos.y; app.hud.emit('interact'); }
        const up = !!app.player.seat && app.player.pos.y > out.y0 + 0.35;
        if (up || performance.now() - t0 > 120000) return res({ ...out, seat: !!app.player.seat, y: app.player.pos.y, anim: app.player.anim });
        requestAnimationFrame(tick);
      };
      tick();
    }));
    check('boards a car of the big wheel and goes up with it', ride.offered && ride.seat && ride.anim === 5 && ride.y > ride.y0 + 0.3, `from ${ride.y0.toFixed(2)} to ${ride.y.toFixed(2)} m`);
    await page.evaluate(() => window.__mmf.player.teleport(0, 4.3, 0)); // (down again)
  }

  // --- caves: into one of them from the field, stopped by its wall; through the waterfall into the grotto
  {
    await place(-32, -164, 0);
    await frames(3);
    // (in at a run until well inside — so many frames carried one less far on a page that drew them faster, and
    // the walker stopped short of the chamber now and then: it walks until it is in, or for twenty seconds)
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    await page.waitForFunction(() => window.__mmf.player.pos.z < -187, null, { timeout: 20000, polling: 'raf' }).catch(() => {});
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ShiftLeft');
    await frames(2);
    const c1 = await page.evaluate(() => { const p = window.__mmf.player; return { x: p.pos.x, y: p.pos.y, z: p.pos.z, cave: p.cave?.name || null, cam: window.__mmf.engine.camera.position.y }; });
    await page.evaluate(() => { window.__mmf.rig.yaw += Math.PI / 2; });
    await walk(34, true);
    const c2 = await state();
    const north = places.caves.find((c) => c.id === 'north').nodes;
    const room = north[3];
    check('walks into a cave; its walls and its roof hold', c1.cave === 'north' && c1.z < -186 && Math.abs(c1.y - room[3]) < 0.4 && c1.cam < room[3] + room[4] + 0.2 && Math.hypot(c2.x - room[0], c2.z - room[1]) < room[2] + 0.6, `at z ${c1.z.toFixed(1)}, floor ${c1.y.toFixed(2)}, camera ${c1.cam.toFixed(1)}; ${Math.hypot(c2.x - room[0], c2.z - room[1]).toFixed(1)} m from the middle of a ${room[2]} m room`);
    await place(-280.5, 122.4, 90);
    await frames(3);
    const pool = await state();
    await walk(70, true);
    const g = await page.evaluate(() => { const p = window.__mmf.player; return { x: p.pos.x, y: p.pos.y, cave: p.cave?.name || null, wading: !!p.wading, swimming: p.swimming }; });
    check('swims across the pool and walks through the waterfall into the grotto', pool.swimming && g.cave === 'grotto' && g.x < -292 && !g.wading && !g.swimming, `x ${g.x.toFixed(1)}, y ${g.y.toFixed(2)}`);
  }

  // --- chat and the animals of light
  {
    await place(0, 4.3, 90);
    await frames(3);
    await page.keyboard.press('Enter');
    await frames(3);
    const typing = await page.evaluate(() => document.activeElement === document.querySelector('.chat input'));
    await page.keyboard.type('Hello valley');
    await page.keyboard.press('Enter');
    await frames(4);
    const said = await page.evaluate(() => ({ log: [...document.querySelectorAll('.chat .log p')].map((e) => e.textContent), bubble: document.querySelector('.tag.self .bubble')?.textContent, focus: document.activeElement === document.querySelector('.chat input') }));
    check('Enter opens the chat, the line shows in the log and over the avatar', typing && said.log.some((l) => l.endsWith('Hello valley')) && said.bubble === 'Hello valley' && !said.focus, JSON.stringify(said));
    // who hears: the chat opens on "Everyone" and says so above the box; Tab (or the button) switches to "Nearby",
    // whose first three lines are told how to talk to the whole oasis; the choice is this browser's from then on;
    // every line says when it was said, in the reader's time
    {
      const hints = () => page.evaluate(() => [...document.querySelectorAll('.chat .log p')].filter((e) => /Only people close to you \(20 m\) can read what you say\. Switch to "Everyone"/.test(e.textContent)).length);
      const box = () => page.evaluate(() => ({ button: document.querySelector('.chat .chan').textContent, heard: document.querySelector('.chat .heard').textContent, shown: getComputedStyle(document.querySelector('.chat .heard')).display !== 'none', kept: localStorage.getItem('mmf.chan') }));
      const line = async (text, keys = []) => { await page.keyboard.press('Enter'); await frames(2); for (const k of keys) await page.keyboard.press(k); const b = await box(); await page.keyboard.type(text); await page.keyboard.press('Enter'); await frames(3); return b; };
      const first = await page.evaluate(() => { const p = [...document.querySelectorAll('.chat .log p')].find((e) => /Hello valley$/.test(e.textContent)), want = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date());
        return { unmarked: !!p && !p.classList.contains('near') && !/nearby/.test(p.textContent), time: p?.dataset.time || '', drawn: p ? getComputedStyle(p, '::before').content : '', want }; });
      first.hints = await hints();
      const near = await line('one', ['Tab']);
      await line('two'); await line('three');
      const total = await hints();
      const marked = await page.evaluate(() => [...document.querySelectorAll('.chat .log p.near')].filter((e) => /(one|two|three)$/.test(e.textContent)).length);
      const wide = await line('Hello everyone', ['Tab']);
      const unmarked = await page.evaluate(() => { const p = [...document.querySelectorAll('.chat .log p')].find((e) => /Hello everyone$/.test(e.textContent)); return !!p && !p.classList.contains('near'); });
      const stays = await line('still everyone');
      const afterAll = await hints();
      check('the chat opens on "Everyone" and says who hears; Tab switches to "Nearby", whose first three lines are told how to reach the whole oasis; the choice is kept; each line says the time it was said, in the reader\'s time',
        first.unmarked && first.hints === 0 && /^\d{1,2}\D\d{2}/.test(first.time) && first.time.slice(0, 2) === first.want.slice(0, 2) && first.drawn.includes(first.time)
        && near.button === 'Nearby' && /within 20 m/.test(near.heard) && near.kept === 'near' && marked === 3 && total === 3
        && wide.button === 'Everyone' && wide.shown && /whole oasis/.test(wide.heard) && wide.kept === 'all' && unmarked && stays.button === 'Everyone' && afterAll === 3, JSON.stringify({ first, near, marked, total, wide, unmarked, stays, afterAll }));
    }
    // a gesture on a key, an emote by its name; the animals of light are earned by coming back day after day
    await page.keyboard.press('Digit7');
    await frames(3);
    const cheer = await page.evaluate(() => !!window.__mmf.me.move);
    const command = async (text) => { await page.keyboard.press('Enter'); await frames(2); await page.keyboard.type(text); await page.keyboard.press('Enter'); await frames(4); };
    await command('/tiger');
    const locked = await page.evaluate(() => ({ active: window.__mmf.rank.active.length, note: document.querySelector('.hud .note').textContent }));
    await page.evaluate(() => { window.__mmf.who.days = 30; });
    await command('/tiger');
    const emote = await page.evaluate(() => { const r = window.__mmf.rank; return { active: r.active.length, kind: r.active[0]?.kind }; });
    await command('/help');
    const unknown = await page.evaluate(() => [...document.querySelectorAll('.chat .log p')].pop()?.textContent || '');
    check('a key cheers; an animal of light is summoned by name once enough days in a row have earned it', cheer && locked.active === 0 && /day 30 in a row/.test(locked.note) && /29 more days/.test(locked.note) && emote.active === 1 && emote.kind === 'tiger', JSON.stringify({ cheer, locked, emote }));
    check('an unknown command says nothing of the secret ones', /Unknown command\.$/.test(unknown), unknown);
    // stuck somewhere: /kill, then back on one's feet at the mill
    await command('/kill');
    const gone = await page.evaluate(() => ({ dead: window.__mmf.player.dead?.cause, screen: document.body.classList.contains('dead') }));
    await page.evaluate(() => { const p = window.__mmf.player; for (let i = 0; i < 300 && p.dead; i++) p.update(1 / 30, 0, true); });
    await frames(3);
    const back = await page.evaluate(async () => { const L = await import('/src/world/layout/layout.js'), p = window.__mmf.player; return { alive: !p.dead, d: Math.hypot(p.pos.x - L.SPAWN.x, p.pos.z - L.SPAWN.z), screen: document.body.classList.contains('dead') }; });
    check('/kill is the way out when stuck: WASTED, then back at the mill', !!gone.dead && gone.screen && back.alive && back.d < 1 && !back.screen, JSON.stringify({ gone, back }));
  }

  // --- the climb: a bot takes every jump of the course with the real controller; the clock, the board
  {
    const climb = await page.evaluate(() => {
      const app = window.__mmf, { player, input, world } = app, g = world.games, c = g.course, dt = 1 / 60;
      const step = (dx, dz, jump) => { input.move.x = dx; input.move.y = -dz; input.run = true; input.jump = !!jump; player.update(dt, 0, true); g._tickClimb(dt, player); };
      const onStone = (st) => {
        if (!player.grounded || Math.abs(player.pos.y - st.y) > 0.02) return false;
        if (st.beam) { const cs = Math.cos(st.beam.yaw), sn = Math.sin(st.beam.yaw), dx = player.pos.x - st.x, dz = player.pos.z - st.z; return Math.abs(dx * cs - dz * sn) <= st.beam.hw + 1e-3 && Math.abs(dx * sn + dz * cs) <= st.beam.half + 1e-3; }
        return (player.pos.x - st.x) ** 2 + (player.pos.z - st.z) ** 2 <= st.r * st.r + 1e-3;
      };
      const putOn = (st, x, z) => { player.pos.set(x, st.y, z); player.vel.set(0, 0, 0); player.grounded = true; player.swimming = false; player.jet = 0; player.seat = null; };
      // one jump from a to b: `margin` before the edge, using `share` of the room there is to run
      const jump = (a, b, margin, share) => {
        const tx = b.beam ? b.x - Math.sin(b.beam.yaw) * (b.beam.half - 0.5) : b.x, tz = b.beam ? b.z - Math.cos(b.beam.yaw) * (b.beam.half - 0.5) : b.z;
        let sx, sz, ex, ez;
        if (a.beam) {
          const hx = Math.sin(a.beam.yaw), hz = Math.cos(a.beam.yaw);
          sx = a.x - hx * a.beam.half * (2 * share - 1); sz = a.z - hz * a.beam.half * (2 * share - 1);
          ex = a.x + hx * a.beam.half; ez = a.z + hz * a.beam.half;
        } else {
          const dx = tx - a.x, dz = tz - a.z, l = Math.hypot(dx, dz);
          sx = a.x - (dx / l) * a.r * (2 * share - 1) * 0.98; sz = a.z - (dz / l) * a.r * (2 * share - 1) * 0.98;
          ex = a.x + (dx / l) * a.r; ez = a.z + (dz / l) * a.r;
        }
        putOn(a, sx, sz);
        let jumped = false;
        for (let f = 0; f < 900; f++) {
          const p = player.pos, gx = jumped ? tx : ex, gz = jumped ? tz : ez;
          const dx = gx - p.x, dz = gz - p.z, l = Math.hypot(dx, dz) || 1;
          const doJump = !jumped && player.grounded && l <= margin + Math.hypot(player.vel.x, player.vel.z) * dt;
          if (jumped && player.grounded) return onStone(b);
          step(l > 0.05 ? dx / l : 0, l > 0.05 ? dz / l : 0, doJump);
          if (doJump) jumped = true;
          if (p.y < Math.min(a.y, b.y) - 4) return false;
        }
        return false;
      };
      const ways = [];
      for (const m of [0.08, 0.2, 0.35, 0.5, 0.7, 1.0]) for (const s of [1, 0.85, 0.7, 0.5]) ways.push([m, s]);
      const out = { stones: c.length, height: c[c.length - 1].y - g.start.y, stuck: [], firstTry: 0 };
      // the jetpack is refused all around the lawn
      out.noFly = !player.canFly({ x: g.start.x, y: 20, z: g.start.z });
      player.teleport(g.start.x, g.start.z, 0);
      player.pos.y = g.start.y; // (on the lawn: a stone hangs over the plate)
      for (let f = 0; f < 20; f++) step(0, 0, false);
      out.ready = g.run.state;
      out.line0 = document.querySelector('.hud .run').textContent;
      for (let f = 0; f < 600 && !onStone(c[0]); f++) { const dx = c[0].x - player.pos.x, dz = c[0].z - player.pos.z, l = Math.hypot(dx, dz) || 1; step(dx / l, dz / l, false); }
      out.running = g.run.state;
      out.keys = [...document.querySelectorAll('button')].some((b) => /keys$/.test(b.textContent) && b.style.display !== 'none'); // (the keys of the climb are said when one leaves the plate)
      for (let i = 1; i < c.length; i++) {
        let ok = false, n = 0;
        for (const [m, s] of ways) { n++; if ((ok = jump(c[i - 1], c[i], m, s))) break; }
        if (!ok) { out.stuck.push(i); putOn(c[i], c[i].x, c[i].z); } else if (n === 1) out.firstTry++;
      }
      for (let f = 0; f < 10; f++) step(0, 0, false);
      out.state = g.run.state; out.clock = g.run.t; out.clean = g.run.clean;
      out.line = document.querySelector('.hud .run').textContent;
      out.name = app.presence ? app.presence.name : null;
      return out;
    });
    await frames(6); // the time goes to the board (kept in this browser: the test has no server)
    keysSeen.climb = [climb.keys, true]; // (they are taken back when one walks away from the course)
    const board = await page.evaluate(() => { const g = window.__mmf.world.games; return { top: g.scores, note: document.querySelector('.hud .note').textContent }; });
    check('the climb can be done: a bot makes every jump', climb.stuck.length === 0 && climb.stones > 140 && climb.height > 85, `${climb.stones} stones, ${climb.height.toFixed(1)} m, ${climb.firstTry} jumps at the first try, stuck at [${climb.stuck.join(', ')}]`);
    check('the clock starts on leaving the plate and stops at the top; no jetpack there', climb.noFly && climb.ready === 'ready' && /^Ready/.test(climb.line0) && climb.running === 'running' && climb.state === 'done' && climb.clean && /^Top reached in \d+:\d\d\.\d\d!$/.test(climb.line), JSON.stringify({ ready: climb.ready, running: climb.running, state: climb.state, line: climb.line, noFly: climb.noFly }));
    check('the time is written on the board at the gate, in its four lists', ['day', 'week', 'month', 'all'].every((p) => board.top?.[p]?.length === 1 && Math.abs(board.top[p][0].score - climb.clock * 1000) < 2) && /#1 of all time/.test(board.note), JSON.stringify(board));
  }

  // --- what kills: the acid pond, the shark; the end-of-the-road screen
  {
    const acid = await page.evaluate(() => {
      const app = window.__mmf, { player, input, world } = app, g = world.games, dt = 1 / 60;
      const quiet = () => { input.move.x = 0; input.move.y = 0; input.run = false; input.jump = false; };
      player.teleport(g.acid.x + 9, g.acid.z, 0);
      const rim = player.pos.y - g.acid.y;
      player.pos.set(g.acid.x, g.acid.y + 1.5, g.acid.z); player.grounded = false; player.vel.set(0, 0, 0);
      for (let f = 0; f < 120 && !player.dead; f++) { quiet(); player.update(dt, 0, true); g.update(dt, f * dt, null); }
      return { rim, cause: player.dead ? player.dead.cause : null, screen: document.body.classList.contains('dead'), text: document.querySelector('.wasted span').textContent, word: document.querySelector('.wasted b').textContent };
    });
    await frames(3);
    const back = await page.evaluate(() => {
      const app = window.__mmf, { player, input, world } = app, g = world.games, dt = 1 / 60;
      for (let f = 0; f < 260; f++) { input.move.x = 0; input.move.y = 0; input.jump = false; player.update(dt, 0, true); }
      return { alive: !player.dead, screen: document.body.classList.contains('dead'), away: Math.hypot(player.pos.x - g.acid.x, player.pos.z - g.acid.z), walkable: world.collision.walkable(player.pos.x, player.pos.z), anim: player.anim };
    });
    check('falling into the acid pond is the end: WASTED, then back on one\'s feet nearby', acid.cause === 'Dissolved in acid' && acid.screen && acid.word === 'WASTED' && acid.text === 'Dissolved in acid' && back.alive && !back.screen && back.away > 6 && back.away < 20 && back.walkable, JSON.stringify({ acid, back }));
    const shark = await page.evaluate(() => {
      const app = window.__mmf, { player, input, world } = app, g = world.games, dt = 1 / 30;
      const quiet = () => { input.move.x = 0; input.move.y = 0; input.run = false; input.jump = false; };
      // deep water, twelve metres inside the line where the sea ends for swimmers
      const e = g.seaEdges[Math.floor(g.seaEdges.length / 2)], mx = (e[0] + e[2]) / 2, mz = (e[1] + e[3]) / 2;
      let nx = -(e[3] - e[1]), nz = e[2] - e[0];
      const nl = Math.hypot(nx, nz); nx /= nl; nz /= nl;
      if (!world.collision.walkable(mx + nx * 12, mz + nz * 12)) { nx = -nx; nz = -nz; }
      const x = mx + nx * 12, z = mz + nz * 12;
      player.teleport(x, z, 0);
      for (let f = 0; f < 90; f++) { quiet(); player.update(dt, 0, true); }
      const out = { swimming: player.swimming, depth: world.data.waterAt(x, z) - world.data.heightAt(x, z), far: g.seaEdgeDistance(x, z), t: 0 };
      const notes = [], ev = g.events;
      g.events = { ...ev, note: (t) => notes.push(t) };
      for (let f = 0; f < 30 * 40 && !player.dead; f++) { quiet(); player.update(dt, 0, true); g._tickShark(dt, f * dt, player); out.t += dt; }
      g.events = ev;
      out.cause = player.dead ? player.dead.cause : null; out.warned = notes[0] || null;
      // and the line itself cannot be swum across
      const respawn = player.dead ? player.dead.respawn : null;
      out.respawn = respawn ? { walkable: world.collision.walkable(respawn[0], respawn[1]), y: world.collision.spawnHeight(respawn[0], respawn[1]) } : null;
      for (let f = 0; f < 240; f++) { quiet(); player.update(dt, 0, true); }
      out.alive = !player.dead;
      return out;
    });
    check('swimming out to where the sea ends brings the shark', shark.swimming && shark.far < 30 && /fin/.test(shark.warned || '') && shark.cause === 'Eaten by the shark' && shark.t < 15 && !!shark.respawn && shark.respawn.walkable && shark.respawn.y > 0.2 && shark.alive, JSON.stringify(shark));
  }

  // --- where one arrives: a banner across the lane and the rules to the left are what is seen first; the boards
  // of what is new stand by the poppies, behind — one for each of the latest days something changed
  {
    const arrive = await page.evaluate(async () => {
      const L = await import('/src/world/layout/layout.js'), N = await import('/src/app/news.js');
      const m = window.__mmf, n = m.world.games.notices, g = m.world.games.group, s = L.SPAWN;
      m.player.teleport(s.x, s.z, s.yaw + Math.PI);
      // (which way a newcomer looks, and how far to the side of that a thing stands: 0 straight ahead, 180 behind)
      const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw), off = (x, z) => Math.round((Math.acos(((x - s.x) * fx + (z - s.z) * fz) / Math.hypot(x - s.x, z - s.z)) * 180) / Math.PI);
      const inside = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
      // (the little clouds take a new picture seven times a second of the game's clock: forty frames drawn fast are less
      // than that — they are watched until they move, for three seconds at the most)
      const puff = g.getObjectByName('notice-puff0'), before = puff.material.map.offset.x;
      let moved = false;
      await new Promise((r) => { const t0 = performance.now(); let k = 0; const tick = () => { if (puff.material.map.offset.x !== before) moved = true; return ++k > 40 && (moved || performance.now() - t0 > 3000) ? r() : requestAnimationFrame(tick); }; tick(); });
      const flowers = n.news.map((b) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => /poppy|cornflower/.test(m.world.scatter.flowerNear(b.x - 9 + (k % 4) * 3, b.z - 14 + Math.floor(k / 4) * 5, 6) || '')));
      return {
        banner: { there: !!g.getObjectByName('notice-welcome'), ahead: off(n.welcome.x, n.welcome.z), far: +Math.hypot(n.welcome.x - s.x, n.welcome.z - s.z).toFixed(1) },
        rules: { there: !!g.getObjectByName('notice-rules'), ahead: off(L.NOTICES.rules.x, L.NOTICES.rules.z), left: (L.NOTICES.rules.x - s.x) * fz - (L.NOTICES.rules.z - s.z) * fx > 0 },
        story: { there: !!g.getObjectByName('notice-story'), ahead: off(L.NOTICES.story.x, L.NOTICES.story.z), left: (L.NOTICES.story.x - s.x) * fz - (L.NOTICES.story.z - s.z) * fx > 0, far: +Math.hypot(L.NOTICES.story.x - s.x, L.NOTICES.story.z - s.z).toFixed(1) },
        // (the easel beside whoever arrives sends them to the beach; the one of the life coach stands in a flower bed of the rock garden)
        beach: { there: !!g.getObjectByName('notice-beach'), words: g.getObjectByName('notice-beach')?.userData.words || '', turns: g.getObjectByName('notice-beach')?.userData.turns || [], left: (L.NOTICES.beach.x - s.x) * fz - (L.NOTICES.beach.z - s.z) * fx > 0, far: +Math.hypot(L.NOTICES.beach.x - s.x, L.NOTICES.beach.z - s.z).toFixed(1) },
        advice: { there: !!g.getObjectByName('notice-advice'), words: g.getObjectByName('notice-advice')?.userData.words || '', turns: g.getObjectByName('notice-advice')?.userData.turns || [], garden: inside(L.ROCK_GARDEN.outline, L.NOTICES.advice.x, L.NOTICES.advice.z), path: +Math.min(...L.PATHS.find((q) => q.id === 'garden').points.map(([qx, qz]) => Math.hypot(qx - L.NOTICES.advice.x, qz - L.NOTICES.advice.z))).toFixed(1), billy: Math.round(Math.hypot(L.WAYS.billy.at[0] - L.POND_DECK.x, L.WAYS.billy.at[1] - L.POND_DECK.z)) },
        planks: n.signposts.filter((p) => p.arms.some((a) => a.to === 'billy')).map((p) => `${p.id}: ${p.arms.find((a) => a.to === 'billy').text}`),
        puffs: { moved, frames: Math.round(1 / puff.material.map.repeat.x) },
        news: n.news.map((b) => ({ date: b.date, behind: off(b.x, b.z), far: Math.round(Math.hypot(b.x - s.x, b.z - s.z)) })), boards: [0, 1, 2].map((k) => !!g.getObjectByName(`notice-news${k}`)), days: N.NEWS.slice(0, 3).map((d) => d.date), old: !!g.getObjectByName('notice-news'), flowers,
      };
    });
    check('where one arrives: a banner of welcome across the lane (little mushroom clouds puffing over its posts) and the rules to the left are what is seen first; the boards of what is new stand by the poppies, out of that first look — one for each of the three latest days',
      arrive.banner.there && arrive.banner.ahead < 12 && arrive.banner.far > 7 && arrive.banner.far < 16 && arrive.rules.there && arrive.rules.ahead < 48 && arrive.rules.left && arrive.puffs.moved && arrive.puffs.frames === 12
      && arrive.news.length === 3 && arrive.boards.every(Boolean) && !arrive.old && arrive.news.every((b, k) => b.date === arrive.days[k] && b.behind > 75 && b.far > 18 && b.far < 45) && arrive.flowers.some(Boolean), JSON.stringify(arrive));
    // (the boards of what is new can be taken away while the game runs — the switch `newsBoards` of /admin —, posts
    // and roofs with them, and nothing left to bump into; and put back. Here, with no server, by hand)
    const newsAway = await page.evaluate(() => {
      const m = window.__mmf, n = m.world.games.notices, g = m.world.games.group.getObjectByName('notice-news-boards'), col = m.world.collision;
      // (a walker who steps right where a post stands: pushed off it, or not)
      const pushed = () => n.newsPosts.map((q) => { const p = { x: q.x + 0.05, z: q.z }; col.resolve(p, 0.35, m.world.data.heightAt(q.x, q.z)); return +Math.hypot(p.x - q.x, p.z - q.z).toFixed(2); });
      const before = { up: n.newsUp, shown: g.visible, pushed: pushed() };
      n.setNews(false);
      const away = { up: n.newsUp, shown: g.visible, pushed: pushed(), boards: [0, 1, 2].map((k) => !!g.getObjectByName(`notice-news${k}`)) };
      n.setNews(false); // (said again: nothing changes)
      n.setNews(true);
      return { posts: n.newsPosts.length, before, away, back: { up: n.newsUp, shown: g.visible, pushed: pushed() } };
    });
    check('the boards of what is new can be taken away while the game runs (the switch of /admin), their posts and roofs with them and nothing left to bump into — and put back as they were',
      newsAway.posts === 6 && newsAway.before.up && newsAway.before.shown && newsAway.before.pushed.every((d) => d >= 0.5)
      && !newsAway.away.up && !newsAway.away.shown && newsAway.away.pushed.every((d) => d < 0.1) && newsAway.back.up && newsAway.back.shown && newsAway.back.pushed.every((d) => d >= 0.5), JSON.stringify(newsAway));
    check('…and, on arriving: to the right, a board tells how it all came to this (the story of the opening, another way); beside one, an easel sends everybody to the beach — PLAY ON THE BEACH!, an arrow up the lane on its front —; the easel of the life coach stands in a flower bed of the rock garden, by its path, an arrow on each face — and planks at the mill and by the pond point the rest of the way to Billy',
      arrive.story.there && !arrive.story.left && arrive.story.ahead < 48 && arrive.story.far > 5 && arrive.story.far < 14
      && arrive.beach.there && arrive.beach.left && arrive.beach.far < 3.5 && /^PLAY ON THE BEACH! · GAMES · THE PIER · \d+0 M$/.test(arrive.beach.words) && typeof arrive.beach.turns[0] === 'number' && Math.abs(arrive.beach.turns[0]) < 0.9
      && arrive.advice.there && arrive.advice.garden && arrive.advice.path < 6 && /^GET LIFE ADVICE · ASK BILLY THE AI · \d+0 M$/.test(arrive.advice.words) && arrive.advice.turns.some((t) => typeof t === 'number') && arrive.advice.billy < 20
      && arrive.planks.join() === 'mill: GET LIFE ADVICE,pondside: GET LIFE ADVICE', JSON.stringify({ story: arrive.story, beach: arrive.beach, advice: arrive.advice, planks: arrive.planks }));
  }
  // --- the wooden signposts at the forks of the paths, and the Trading Post: the booth of the sponsors, on the
  // plaza at the foot of the pier, a long way from the arrival; its window shows every game with a photograph
  {
    const signs = await page.evaluate(async () => {
      const L = await import('/src/world/layout/layout.js');
      const m = window.__mmf, n = m.world.games.notices, g = m.world.games.group, s = L.SPAWN, pd = m.world.games.race.paddock;
      const deg = (r) => Math.round((r * 180) / Math.PI);
      // how far a post stands from the middle of a path, less half the width of that path (what is left of clear ground)
      const clear = (p) => {
        let least = 99;
        for (const path of L.PATHS) {
          if (path.id === 'island') continue;
          for (let i = 1; i < path.points.length; i++) {
            const [ax, az] = path.points[i - 1], [bx, bz] = path.points[i], dx = bx - ax, dz = bz - az;
            const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz)));
            least = Math.min(least, Math.hypot(p.x - ax - dx * t, p.z - az - dz * t) - path.width / 2);
          }
        }
        return +least.toFixed(2);
      };
      const posts = n.signposts.map((p) => ({
        id: p.id, clear: clear(p),
        arms: p.arms.map((a) => {
          // (which way the plank points, and which way the thing really is: the angle between the two)
          const at = a.to === 'race' ? [pd.x, pd.z] : L.WAYS[a.to].at, dx = Math.cos(a.yaw), dz = -Math.sin(a.yaw), tx = at[0] - p.x, tz = at[1] - p.z;
          return { to: a.to, text: a.text, under: a.under, off: deg(Math.acos(Math.max(-1, Math.min(1, (dx * tx + dz * tz) / Math.hypot(tx, tz))))), far: Math.round(Math.hypot(tx, tz)) };
        }),
      }));
      const mesh = g.getObjectByName('signposts'), ads = n.ads;
      const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
      m.player.teleport(ads.x, ads.z, Math.PI);
      return {
        posts, planks: mesh ? mesh.geometry.index.count / 18 : 0, picture: mesh ? [mesh.material.map.image.width, mesh.material.map.image.height] : null,
        first: n.signposts[0] && { far: Math.round(Math.hypot(n.signposts[0].x - s.x, n.signposts[0].z - s.z)), ahead: deg(Math.acos(((n.signposts[0].x - s.x) * fx + (n.signposts[0].z - s.z) * fz) / Math.hypot(n.signposts[0].x - s.x, n.signposts[0].z - s.z))) },
        booth: { far: Math.round(Math.hypot(ads.x - s.x, ads.z - s.z)), name: !!g.getObjectByName('notice-trading'), board: !!g.getObjectByName('notice-ads'), plaza: +Math.hypot(ads.x - L.PROMENADE.plaza.x, ads.z - L.PROMENADE.plaza.z).toFixed(1) },
      };
    });
    await frames(12);
    const atBooth = { ask: await prompt(), zone: await page.evaluate(() => document.querySelector('.zone')?.textContent || '') };
    await page.keyboard.press('KeyE');
    await page.waitForSelector('.trading.on', { timeout: 20000 });
    await page.waitForFunction(() => document.querySelectorAll('.tp-card canvas').length >= 14, null, { timeout: 120000 });
    const win = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.tp-card')];
      // (a photograph is a picture of something: not one flat colour)
      const lively = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lo = 255, hi = 0; for (let i = 0; i < d.length; i += 4 * 97) { const v = d[i] + d[i + 1] + d[i + 2]; lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo > 120; };
      return { cards: cards.map((c) => c.querySelector('h3').textContent), tags: [...new Set(cards.map((c) => c.querySelector('.tp-tag').textContent))], photos: cards.filter((c) => { const p = c.querySelector('canvas'); return p && lively(p); }).length, extras: [...document.querySelectorAll('.tp-extra b')].map((b) => b.textContent), count: document.querySelector('.tp-count').textContent, sky: /sky|village/i.test(document.querySelector('.trading').textContent) };
    });
    await page.screenshot({ path: path.join(OUT, 'trading-post.png') });
    await page.keyboard.press('Escape');
    await frames(3);
    const shut = await page.evaluate(() => !document.querySelector('.trading.on'));
    const arms = signs.posts.flatMap((p) => p.arms.map((a) => ({ ...a, post: p.id })));
    check('wooden signposts stand at the forks of the paths (beside them, never on them): each plank names a game, points its way — never more than 70° off where the thing is — and says how far',
      signs.posts.length >= 8 && signs.planks === arms.length && arms.length >= 24 && signs.picture && signs.picture[0] <= 1024 && signs.posts.every((p) => p.clear > 0.25)
      && arms.every((a) => a.off <= 70 && a.text.length > 3) && arms.filter((a) => a.far >= 35).every((a) => /\d+0 M$/.test(a.under)) && ['pier', 'flappy', 'climb', 'race'].every((to) => arms.filter((a) => a.to === to).length >= 3)
      && signs.first.far > 12 && signs.first.far < 30 && signs.first.ahead < 30, JSON.stringify(signs.posts.map((p) => [p.id, p.clear, p.arms.map((a) => `${a.to}:${a.off}°${a.under ? ` ${a.under}` : ''}`).join(' ')])));
    check('the Trading Post: the booth of the sponsors stands on the plaza at the foot of the pier, a long way from the arrival; its window shows every game on a card with a photograph taken on the spot, and what else a sponsor can have (nothing of what is not open yet)',
      signs.booth.far > 100 && signs.booth.name && signs.booth.board && signs.booth.plaza < 15 && atBooth.ask.includes('The games and their sponsors') && atBooth.zone === 'The Trading Post'
      && win.cards.length === 14 && win.cards.includes('Mostly Up') && win.cards.includes('Meltdown Run') && win.photos === 14 && win.tags.join() === 'Free' && win.extras.includes('The big wheel') && /of 14 games sponsored/.test(win.count) && !win.sky && shut,
      JSON.stringify({ booth: signs.booth, atBooth, win, shut }));
  }
  // --- the big attractions of the fair — the climb, the race, the flying theatre — have the board of their five
  // sponsors beside their board of scores: the same way round, a wall one does not walk through; the stalls have none
  {
    const fives = await page.evaluate(() => {
      const m = window.__mmf, S = m.world.games.stands, out = {};
      for (const id of ['sky', 'race', 'wing']) {
        const st = S[id], r = st?.roll, b = st?.board.mesh.position;
        out[id] = r ? { dyaw: Math.abs(r.mesh.rotation.y - st.board.mesh.rotation.y), far: +Math.hypot(r.at.x - b.x, r.at.z - b.z).toFixed(2), rows: r.rows.length, free: r.rows.filter((q) => q.state === 'free').length, box: m.world.collision.boxes.some((q) => Math.abs(q[0] - r.at.x) < 1e-6 && Math.abs(q[1] - r.at.z) < 1e-6), slot: !!(m.world.sponsorSlots || []).find((q) => q.id === `board:${id}`)?.rollAt } : null;
      }
      out.stalls = Object.keys(S).filter((id) => !['sky', 'race', 'wing'].includes(id) && S[id].roll).length;
      return out;
    });
    check('the big attractions have the board of their five sponsors beside their board of scores (the climb, the race, the flying theatre): the same way round, a wall one does not walk through, five places — free here —, a spot to read them from; the stalls have none',
      ['sky', 'race', 'wing'].every((id) => { const f = fives[id]; return f && f.dyaw < 1e-6 && f.far > 2.3 && f.far < 4 && f.rows === 5 && f.free === 5 && f.box && f.slot; }) && fives.stalls === 0, JSON.stringify(fives));
  }
  // --- the wall of thanks: a tablet cut into the cliff west of the meadow of the acid pond, facing the meadow. Nobody
  // sponsors anything in this world: it says its title, and invites
  {
    const wall = await page.evaluate(async () => {
      const m = window.__mmf, L = await import('/src/world/layout/layout.js'), w = m.world.games.thanks, f = w.face, g = (x, z) => m.world.groundAt(x, z);
      const mesh = m.world.games.group.getObjectByName('notice-thanks');
      const nx = Math.sin(f.yaw), nz = Math.cos(f.yaw);
      // (its corners, the middles of its sides and its middle: how far above the rock each is)
      const above = w.points.map(([x, y, z]) => +(y - g(x, z)).toFixed(2));
      const far = Math.hypot(L.ACID.x - f.x, L.ACID.z - f.z);
      return {
        shown: w.shown, above, lean: +((f.tilt * 180) / Math.PI).toFixed(1), foot: +(Math.min(...w.points.map((q) => q[1])) - g(w.x, w.z)).toFixed(2), size: [f.width, f.height],
        faces: +(((L.ACID.x - f.x) * nx + (L.ACID.z - f.z) * nz) / far).toFixed(2), pond: Math.round(far), sheet: mesh ? [mesh.material.map.image.width, mesh.material.map.image.height] : null,
      };
    });
    check('the wall of thanks is cut into the cliff by the acid pond: it lies on the rock — no corner under it, none far off it — and leans back with it, its foot above the grass, facing the meadow; nobody sponsoring yet, it says its title and invites',
      !!wall.sheet && wall.sheet[0] <= 2048 && wall.above.length === 9 && wall.above.every((d) => d > 0.2 && d < 3) && wall.lean > 15 && wall.lean < 40 && wall.foot > 0.8 && wall.foot < 3 && wall.faces > 0.85 && wall.pond > 15 && wall.pond < 45
      && wall.shown?.title === 'THANKS TO THOSE COMPANIES, THE GAME IS FREE FOR YOU!' && wall.shown.rows.length === 0 && wall.shown.ghosts === 3 && wall.shown.cols === 1, JSON.stringify(wall));
  }
  // --- the relics of the world before: thirty things all over the valley — twenty by the paths and in the
  // woods, five where one has to go and look (the top of the tower of those who watch the climb, a hollow of the
  // island, the secret cove, the beach of the golden statues, the grotto behind the waterfall). Each is walked up
  // to: the game offers to look at it, looking says its line — and the last, that they were all found: a
  // mushroom cloud goes up, and is theirs to raise from then on; the browser remembers which were found
  {
    const relics = await page.evaluate(async () => {
      const m = window.__mmf, R = m.world.games.relics, d = m.world.data, trees = m.world.forest.colliders();
      const out = { ids: R.list.map((q) => q.id).sort().join(','), bad: [], looks: [], quads: 0, off: [] };
      // (where one stands to look at a relic: before it — or behind it, when before it there is nothing to stand
      // on at its height: the telescope at the rail of the tower looks out over the drop)
      // (what one walks on at (x, z), about the height y: the floor of a cave when one is under the rock there —
      // the hill over it is another place —, else the ground or the deck)
      // (…and under the deck of the pier — the jukebox is on the sand there — it is the sand, not the planks over it:
      // what one stands on at that height)
      const col = m.world.collision, standAt = (x, z, y) => { const c = col.caveAt(x, z, y + 0.5); return c ? c.floorAt(x, z) : col.groundAt(x, z, y + 0.5); };
      const spot = (q) => { for (const k of [1, -1]) { const x = q.x + k * Math.sin(q.yaw) * (q.r + 1), z = q.z + k * Math.cos(q.yaw) * (q.r + 1); if (Math.abs(standAt(x, z, q.y) - q.y) < 1) return [x, z, k]; } return [q.x + Math.sin(q.yaw) * (q.r + 1), q.z + Math.cos(q.yaw) * (q.r + 1), 1]; };
      const cloud = () => document.querySelector('.emotes [data-mushroom]').textContent;
      const frames = (n) => new Promise((res) => { const target = m.frames + n, tick = () => (m.frames >= target ? res() : requestAnimationFrame(tick)); tick(); });
      for (const q of R.list) {
        // (one that is under a roof — of cloth, at the top of the tower; of rock, in the grotto — is not under the
        // trees and the water of the map: those are over the roof)
        const wet = !q.under && d.waterAt(q.x, q.z) > q.y - 0.2, tree = !q.under && trees.some(([x, z, r]) => Math.hypot(x - q.x, z - q.z) < r + 0.3), close = R.list.some((o) => o !== q && Math.hypot(o.x - q.x, o.z - q.z) < 15);
        // (each stands on what one walks on there: the ground, the deck of the tower, the floor of the cave)
        if (Math.abs(standAt(q.x, q.z, q.y) - q.y) > 0.2) out.off.push([q.id, +(standAt(q.x, q.z, q.y) - q.y).toFixed(2)]);
        let road = false;
        for (const p of d.meta.paths) if (p.kind === 'asphalt' || p.id === 'race') for (const s of p.samples) if (Math.hypot(s[0] - q.x, s[1] - q.z) < p.width / 2) road = true;
        if (!q.settled || wet || tree || road || close) out.bad.push([q.id, q.settled, wet, tree, road, close]);
      }
      // …and each can be seen: nothing built stands over it, nor between it and who stands before it (one of them
      // stood behind a wall once). A relic is made of the same meshes as the rest of the fair: what is hit of the
      // fair within its own reach is itself.
      {
        const T = m.THREE, rc = new T.Raycaster(), groups = ['mill', 'pier', 'places', 'games'].map((k) => m.world[k]?.group).filter(Boolean);
        const ofFair = (o) => { for (let p = o; p; p = p.parent) if (p === m.world.games.group) return true; return false; };
        rc.camera = m.engine.camera;
        out.hidden = [];
        for (const q of R.list) {
          const first = (from, to) => { const dir = to.clone().sub(from), far = dir.length(); rc.set(from, dir.normalize()); rc.near = 0; rc.far = far; const h = rc.intersectObjects(groups, true).find((k) => k.object.visible && k.object.isMesh && !(ofFair(k.object) && Math.hypot(k.point.x - q.x, k.point.z - q.z) < q.r + 1.6 && k.point.y < q.y + 7)); return h ? [h.distance, far] : null; };
          const [ex, ez] = spot(q);
          const over = q.under ? null : first(new T.Vector3(q.x, q.y + 0.6, q.z), new T.Vector3(q.x, q.y + 40, q.z)), sight = first(new T.Vector3(ex, standAt(ex, ez, q.y) + 1.5, ez), new T.Vector3(q.x, q.y + 0.9, q.z));
          if (over || (sight && sight[0] < sight[1] - q.r - 0.3)) out.hidden.push(q.id);
        }
      }
      const mesh = m.world.games.group.getObjectByName('relics-faces');
      out.quads = mesh ? mesh.geometry.index.count / 6 : 0;
      localStorage.removeItem('mmf.relics');
      const note = document.querySelector('.note'), look = async (q) => {
        const [sx, sz, side] = spot(q);
        m.player.teleport(sx, sz, side > 0 ? q.yaw + Math.PI : q.yaw);
        if (Math.abs(m.player.pos.y - q.y) > 1) m.player.pos.y = standAt(sx, sz, q.y); // (under the rock: on the floor of the cave, not on the hill over it)
        m.player.vel.set(0, 0, 0);
        await frames(4);
        const asked = [...document.querySelectorAll('.prompt.on span')].map((e) => e.textContent)[0] || '';
        m.interact.press(0);
        return { id: q.id, asked: asked === `Look at ${q.label}`, said: note.textContent.startsWith(q.text) && note.classList.contains('show') && note.classList.contains('long'), tail: note.textContent.slice(q.text.length) };
      };
      out.locked = cloud(); out.card = document.querySelector('.emotes .zoo .beast.cloud')?.className || ''; m.mushroom(); out.refused = m.rank.active.filter((e) => e.kind === 'mushroom').length;
      for (const q of R.list) out.looks.push(await look(q));
      out.clouds = m.rank.active.filter((e) => e.kind === 'mushroom').length; out.unlocked = cloud(); out.cardAfter = document.querySelector('.emotes .zoo .beast.cloud')?.className || '';
      // (the periscope of the hidden shelter looks at who stands by it)
      { const b = R.list.find((q) => q.id === 'bunker'); m.player.teleport(b.x + 3, b.z + 3, 0); await frames(3); const h = R.head, want = Math.atan2(m.player.pos.x - h.position.x, m.player.pos.z - h.position.z); out.scope = Math.abs(Math.atan2(Math.sin(h.rotation.y - want), Math.cos(h.rotation.y - want))); }
      out.again = await look(R.list[0]);
      out.kept = (localStorage.getItem('mmf.relics') || '').split(',').sort().join(',');
      return out;
    });
    check('thirty relics of the world before stand all over the valley — on dry ground, off the road, out of the trees, far from one another, none behind a wall, each on what one walks on there (the top of the tower and the grotto among them); walked up to, each is offered to be looked at and says its line, counting; the last says they were all found — a mushroom cloud goes up, and the emote that was locked is theirs —, the browser remembers which, one looked at again says its line and no more; the periscope of the hidden shelter looks at who comes',
      relics.ids === 'barrel,billboard,bottle,bunker,busstop,car,clock,dish,forecast,fortune,geiger,gnome,hatch,jukebox,light,mailbox,meter,news,phone,photobooth,postcards,scarecrow,sign,sunflower,tally,telescope,television,tins,trolley,vendor' && relics.bad.length === 0 && relics.hidden.length === 0 && relics.off.length === 0 && relics.quads === 16
      && relics.looks.length === 30 && relics.looks.every((l, i) => l.asked && l.said && (i < 29 ? l.tail === ` — Relic ${i + 1} of 30.` : /the last of the 30 relics/.test(l.tail) && /mushroom cloud is yours/.test(l.tail)))
      && /find the 30 relics \(0 found\)/.test(relics.locked) && relics.refused === 0 && relics.clouds === 1 && relics.unlocked === '☢ Mushroom cloud' && /locked/.test(relics.card) && /owned/.test(relics.cardAfter) && relics.scope < 0.05
      && relics.again.asked && relics.again.said && relics.again.tail === '' && relics.kept === relics.ids, JSON.stringify(relics));
  }
  // --- the fair: the four booths of the pier, played by a bot through the pointer; the race, driven by a bot
  {
    await place(98, 0, 0);
    await frames(3);
    const offered = await page.evaluate(() => { const m = window.__mmf, b = m.world.games.booths.list[0]; m.player.teleport(b.stand[0], b.stand[1], b.stand[2]); return b.name; });
    await frames(6);
    const ask = await prompt();
    const fair = await page.evaluate(async () => {
      const app = window.__mmf, { input, world, engine } = app, cam = engine.camera, T = app.THREE, g = world.games, out = {};
      // ---- the bots of the six booths of the walk: each does what a visitor would, from what is seen on the stage
      const stall = async (booth, s, n, bot, dyn, point) => {
        const G = booth.game, M = booth.group.matrixWorld, at = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(M);
        const named = (re) => dyn.children.filter((c) => re.test(c.name));
        if (booth.id === 'hoop') {
          // the hoop rests a moment at each end: from the last rests, when and where the next one will be;
          // wind up so as to let go half a second before it gets there (the ball takes a second)
          const hoop = named(/:hoop$/)[0], x = G.at, v = bot.x === undefined ? 0 : x - bot.x, still = Math.abs(v) < 1e-5 && Math.abs(x) > 0.2;
          bot.x = x;
          if (still && !bot.still) { if (bot.left !== undefined) bot.travel = n - bot.left; bot.ends = [...(bot.ends || []), x].slice(-2); bot.stopped = n; bot.plan = null; }
          if (!still && bot.still) { bot.dwell = n - bot.stopped; bot.left = n; }
          bot.still = still;
          if (still && !bot.plan && bot.dwell && bot.travel && bot.ends.length === 2) {
            const [was, now] = bot.ends, grow = Math.max(0, Math.abs(now) - Math.abs(was));
            bot.plan = { press: bot.stopped + bot.dwell + bot.travel - 15 - Math.round((G.sweet / 0.8) * 30), x: -Math.sign(now) * (Math.abs(now) + grow), held: false, done: false };
          }
          const P = bot.plan;
          if (P && !P.done && n >= P.press) {
            point(at(P.x, hoop.position.y, hoop.position.z));
            if (!P.held || s.gauge === null || s.gauge < G.sweet) { input.pointer.down = true; P.held = true; } else P.done = true; // (let go at the green)
          }
        } else if (booth.id === 'stack') {
          // twelve floors dropped just right, then one beside the tower
          const v = bot.at === undefined ? 0 : G.at - bot.at, floors = +(s.line.match(/(\d+) floor/) || [0, 0])[1];
          bot.at = G.at;
          // (not on the first two steps: until the game has moved, what it says of the floor is where the one that slides
          // while nobody plays happened to be — a drop then would be a drop beside the tower)
          if (n > 1 && (floors < 12 ? Math.abs(G.at + v - G.goal) < 0.04 : Math.abs(G.at - G.goal) > 2.05)) input._clicks++;
        } else if (booth.id === 'geiger') {
          // the lamps that light while the sequence is shown are written down, then clicked in that order; after six rounds, the wrong ones
          const lit = [0, 1, 2, 3].map((k) => named(new RegExp(`:lit${k}$`))[0]), stage = +(s.line.match(/round (\d+)/) || [0, 1])[1];
          if (G.phase === 'show') { if (bot.phase !== 'show') bot.seq = []; lit.forEach((m, k) => { if (m.visible && !bot.was?.[k]) bot.seq.push(k); }); }
          if (G.phase === 'input') {
            if (bot.phase !== 'input') bot.i = 0;
            if (n % 5 === 0 && bot.seq && bot.i < bot.seq.length) { const k = stage <= 6 ? bot.seq[bot.i] : (bot.seq[bot.i] + 1) % 4; point(at(lit[k].position.x, lit[k].position.y, lit[k].position.z)); input._clicks++; bot.i++; }
          }
          bot.phase = G.phase; bot.was = lit.map((m) => m.visible);
        } else if (booth.id === 'fish') {
          // to the nearest fish; once one is on the hook, straight up
          const hook = named(/:hook$/)[0], fish = named(/:f\d$/).filter((c) => c.visible);
          bot.prev ||= new Map();
          if (G.carry) point(at(hook.position.x, 2.9, hook.position.z));
          else {
            let best = null, bd = 99;
            for (const f of fish) { const d = Math.hypot(f.position.x - hook.position.x, (f.position.y - hook.position.y) * 1.4); if (d < bd && Math.abs(f.position.x) < 2.5) { bd = d; best = f; } }
            if (best) { const vx = (best.position.x - (bot.prev.get(best) ?? best.position.x)) * 30; point(at(best.position.x + vx * 0.25, best.position.y + 0.12, best.position.z)); }
          }
          for (const f of fish) bot.prev.set(f, f.position.x);
        } else if (booth.id === 'scram') {
          // the red: a fifth of a second by the clock of the game — six steps of this bot —, then the click (never on the blue, never before)
          if (G.phase === 'alarm') { bot.red = (bot.red || 0) + 1; if (bot.red === 6) input._clicks++; } else bot.red = 0;
        } else if (booth.id === 'cups') {
          // the cup that was lifted is followed with the eyes (it is the same cup all along); after five rounds, another one
          const cups = named(/:cup\d$/).filter((c) => c.visible), stage = +(s.line.match(/round (\d+)/) || [0, 1])[1];
          if (G.phase === 'reveal') { const up = cups.reduce((a, b) => (b.position.y > a.position.y ? b : a)); if (up.position.y > 1.2) bot.mine = up; }
          if (G.phase === 'pick' && n % 6 === 0 && bot.mine) { const c = stage <= 5 ? bot.mine : cups.find((q) => q !== bot.mine); point(at(c.position.x, c.position.y + 0.3, c.position.z)); input._clicks++; }
        }
      };
      const v = new T.Vector3(), m = new T.Matrix4(), dt = 1 / 30;
      const keysOn = () => [...document.querySelectorAll('button')].some((b) => /keys$/.test(b.textContent) && b.style.display !== 'none'); // (the small button that shows the keys of the game again)
      const point = (w) => { v.copy(w).project(cam); input.pointer.x = (v.x * 0.5 + 0.5) * window.innerWidth; input.pointer.y = (-v.y * 0.5 + 0.5) * window.innerHeight; };
      for (const booth of g.booths.list) {
        // (a rehearsal: the game is played with a seed, as when a server draws one — what is written down of it can then be played again)
        const seed = (Math.random() * 4294967296) >>> 0;
        input._clicks = 0; input.pointer.down = false; // (a click of the bot of the booth before, made as its game ended, is not the first of this one)
        app.fair.seed = seed; app.playBooth(booth); app.fair.seed = undefined;
        const s = app.fair.session, dyn = booth.dyn, keys = keysOn();
        let n = 0, sight = false, hidden = false;
        const bot = {};
        for (; n < 30 * 150 && app.fair.session === s && !s.over; n++) {
          input.pointer.down = false;
          if (s.t >= 0) {
            if (booth.id === 'shoot') {
              const mesh = dyn.children.find((c) => c.isInstancedMesh);
              let best = null, bd = 9; // a target that stands, the nearest to the middle
              for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); const e = m.elements; if (Math.hypot(e[0], e[1], e[2]) < 0.05 || Math.abs(e[9]) > 0.3 * Math.hypot(e[8], e[9], e[10])) continue; if (Math.abs(e[12]) < bd) { bd = Math.abs(e[12]); best = new T.Vector3(e[12], e[13], e[14]); } }
              if (best && n % 12 === 0) { point(best.applyMatrix4(booth.group.matrixWorld)); input._clicks++; }
            } else if (booth.id === 'mole') {
              const t = dyn.children.find((c) => c.name.endsWith(':mole') && c.visible && c.scale.y > 0.99 && c.geometry.attributes.position.count < 150); // (not a rabbit: its ears make it a bigger mesh)
              if (t && n % 8 === 0) { point(new T.Vector3(t.position.x, t.position.y + 0.35, t.position.z).applyMatrix4(booth.group.matrixWorld)); input._clicks++; }
            } else if (booth.id === 'milk') {
              const clown = dyn.children.find((c) => c.name.endsWith(':clown'));
              point(new T.Vector3(clown.position.x, clown.position.y - 0.3, clown.position.z).applyMatrix4(booth.group.matrixWorld));
              input.pointer.down = true;
            } else if (booth.id === 'bell') { if (s.gauge !== null && s.gauge > 0.9) input._clicks++; }
            else await stall(booth, s, n, bot, dyn, point);
          }
          app.fairStep(dt);
          if (n === 150) { sight = document.querySelector('.sight').classList.contains('on'); hidden = !app.me.root.visible; }
        }
        const line = s.line, score = s.score, over = s.over, log = s.log();
        for (let k = 0; k < 80 && app.fair.session; k++) app.fairStep(dt);
        out[booth.id] = { score, over, line, sight, hidden, seconds: n * dt, closed: !app.fair.session, shown: app.me.root.visible, seed, log, keys, keysGone: !keysOn() };
      }
      input.pointer.down = false;
      return out;
    });
    await frames(20);
    // (what each game wrote down, set apart: tens of kilobytes that no message needs to show)
    const written = Object.fromEntries(Object.entries(fair).map(([id, f]) => { const w = { seed: f.seed, log: f.log }; delete f.log; return [id, w]; }));
    const boards = await page.evaluate(() => Object.fromEntries(Object.entries(window.__mmf.fair.boards).map(([k, b]) => [k, b._local().all[0]?.score || 0])));
    check('the four booths of the pier are offered at their counters and played with the pointer: targets, moles, the clown, the bell', ask.includes(`Play ${offered}`) && fair.shoot.score > 300 && fair.mole.score > 100 && fair.milk.score > 150 && fair.bell.score >= 4000 && fair.bell.score <= 9999 && ['shoot', 'mole', 'milk'].every((id) => fair[id].over && fair[id].sight && fair[id].hidden && fair[id].seconds > 47 && fair[id].closed && fair[id].shown) && fair.bell.over && !fair.bell.sight && fair.bell.closed, JSON.stringify(fair));
    check('each score goes on the board of its booth', ['shoot', 'mole', 'milk', 'bell', 'hoop', 'stack', 'geiger', 'fish', 'scram', 'cups'].every((id) => boards[id] === fair[id].score), JSON.stringify(boards));
    const walk6 = Object.fromEntries(['hoop', 'stack', 'geiger', 'fish', 'scram', 'cups'].map((id) => [id, { score: fair[id].score, over: fair[id].over, closed: fair[id].closed, seconds: +fair[id].seconds.toFixed(1), line: fair[id].line }]));
    check('the six booths along the walk of the pier, each played by a bot that does what a visitor would: baskets shot where the hoop is going to be, twelve floors stacked just right, a sequence of lamps remembered for six rounds, fish brought up, five alarms answered in about a fifth of a second, the cup followed for five rounds',
      fair.hoop.score >= 20 && fair.hoop.over && fair.hoop.seconds > 47 && fair.stack.score >= 300 && fair.stack.over && fair.geiger.score >= 270 && fair.geiger.over && fair.fish.score >= 40 && fair.fish.over && fair.fish.seconds > 47
      && fair.scram.over && fair.scram.score >= 150 && fair.scram.score <= 300 && fair.cups.over && fair.cups.score >= 150 && ['hoop', 'stack', 'geiger', 'fish', 'scram', 'cups'].every((id) => fair[id].closed && fair[id].shown), JSON.stringify(walk6));
    // the referee (server/replay.js): each of those ten games is played again, where nothing is shown, from what the page
    // wrote down of it — its seed, every step of the pointer — and must end with the very score the page counted
    {
      const again = Object.fromEntries(Object.entries(written).map(([id, w]) => [id, replay(id, w.seed, w.log)]));
      check('the referee of the server plays each of the ten games again from what the page wrote down of it (the seed, every step of the pointer) and ends with the very same score',
        Object.keys(again).length === 10 && Object.entries(again).every(([id, r]) => agrees(id, fair[id].score, r)),
        JSON.stringify(Object.fromEntries(Object.entries(again).map(([id, r]) => [id, `${fair[id].score} → ${r ? `${r.score}${r.over ? '' : ' (not over)'}` : 'no log'} · seed ${written[id].seed} · ${Math.round((written[id].log || '').length / 1024)} KB`]))));
    }
    // the arcade cabinet at the top of the ramp of the pier: a bot runs — over what stands on the road, under what flies low
    {
      await page.evaluate(() => { const m = window.__mmf, c = m.world.games.notices.arcade; m.player.teleport(c.x, c.z, c.yaw); });
      await frames(6);
      const askRun = await prompt();
      const run = await page.evaluate(() => {
        const app = window.__mmf, { input } = app, K = input.keys, dt = 1 / 60, screen = document.querySelector('.arcade');
        const seed = (Math.random() * 4294967296) >>> 0;
        app.fair.seed = seed; app.playArcade(); app.fair.seed = undefined;
        const keysOn = () => [...document.querySelectorAll('button')].some((b) => /keys$/.test(b.textContent) && b.style.display !== 'none');
        const s = app.fair.session, open = screen.classList.contains('on'), noPill = !keysOn();
        let n = 0, jumps = 0, ducks = 0, wasJump = false, wasDuck = false;
        for (; n < 60 * 120 && app.fair.session === s && !s.over; n++) {
          const { speed, things } = s.peek(), next = things.filter((o) => o.gap + o.wide > -20).sort((a, b) => a.gap - b.gap)[0];
          let jump = false, duck = false;
          if (next && s.score < 320) { // (after that it runs on without a thought, and meets what comes)
            if (next.kind === 'drone') duck = next.gap < 40 && next.gap + next.wide > -24;
            else if (next.kind !== 'high') jump = next.gap < speed * 0.27 - next.wide / 2 - 9 && next.gap > -4; // (a hop whose top is over the thing, let go once over it)
          }
          if (jump) K.add('Space'); else K.delete('Space');
          if (duck) K.add('ArrowDown'); else K.delete('ArrowDown');
          if (jump && !wasJump) jumps++;
          if (duck && !wasDuck) ducks++;
          wasJump = jump; wasDuck = duck;
          app.fairStep(dt);
        }
        K.delete('Space'); K.delete('ArrowDown');
        const out = { open, score: s.score, over: s.over, seconds: +(n * dt).toFixed(1), jumps, ducks, line: s.line, seed, log: s.log() };
        for (let k = 0; k < 20; k++) app.fairStep(dt);
        out.still = !!app.fair.session; // (a run that is over leaves the screen up: another go is one jump away)
        app.endGame();
        out.closed = !app.fair.session && !screen.classList.contains('on');
        out.noPill = noPill; out.own = screen.querySelector('.keys').textContent;
        // with a finger (the screen of the cabinet lies over the canvas of the game, which hears nothing meanwhile:
        // the cabinet listens itself): a press on the top of the picture, one on the bottom, then the cross of the frame
        app.fair.seed = 20240607; app.playArcade(); app.fair.seed = undefined;
        {
          const s2 = app.fair.session, r = screen.querySelector('canvas').getBoundingClientRect();
          const finger = (type, share) => screen.dispatchEvent(new PointerEvent(type, { clientX: r.left + r.width / 2, clientY: r.top + r.height * share, bubbles: true }));
          for (let k = 0; k < 10; k++) app.fairStep(dt);
          finger('pointerdown', 0.85);
          for (let k = 0; k < 6; k++) app.fairStep(dt);
          const duck = s2.peek().duck;
          finger('pointerup', 0.85);
          for (let k = 0; k < 6; k++) app.fairStep(dt);
          const up = !s2.peek().duck;
          finger('pointerdown', 0.3);
          for (let k = 0; k < 6; k++) app.fairStep(dt);
          const jump = s2.peek().air, alive = !s2.over;
          finger('pointerup', 0.3);
          screen.querySelector('.out').click();
          out.finger = { jump, duck, up, alive, left: !app.fair.session && !screen.classList.contains('on') };
        }
        return out;
      });
      await frames(12);
      const kept = await page.evaluate(() => window.__mmf.fair.boards.run._local().all[0]?.score || 0);
      const ranAgain = replay('run', run.seed, run.log);
      check('the cabinet says its keys under its own picture all along, the way out with them — the small button is not put over its title — and it is played with a finger: a press on the top of the picture is a jump, on the bottom a duck, and the cross in its frame walks away',
        run.noPill && /JUMP/.test(run.own) && /DUCK/.test(run.own) && /LEAVE · E, Esc or the ✕/.test(run.own) && run.finger.jump && run.finger.duck && run.finger.up && run.finger.alive && run.finger.left, JSON.stringify({ noPill: run.noPill, own: run.own, finger: run.finger }));
      check('the arcade cabinet of the pier: Meltdown Run is played on a screen of its own — a bot jumps what stands on the road and ducks what flies low for three hundred metres —, the run goes on its board, and one walks away; the referee, given which keys were down and when, runs the same run to the same metre',
        askRun.includes('Play Meltdown Run') && run.open && run.over && run.score >= 300 && run.score < 900 && run.jumps > 5 && run.still && run.closed && kept === run.score && agrees('run', run.score, ranAgain) && run.log.length < 4000, JSON.stringify({ askRun, run, kept, ranAgain }));
    }
    // the race
    const race = await page.evaluate(() => {
      const app = window.__mmf, { input, world, player } = app, r = world.games.race, dt = 1 / 60;
      player.teleport(r.paddock.x, r.paddock.z, 0);
      return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => {
        const ask = [...document.querySelectorAll('.prompt.on span')].map((e) => e.textContent);
        app.playRace();
        const keysOn = () => [...document.querySelectorAll('button')].some((b) => /keys$/.test(b.textContent) && b.style.display !== 'none');
        const s = app.fair.session, S = s.state, laps = [], keys = keysOn();
        let n = 0, air = 0, boost = 0, top = 0, still = 0, flight = 0, run = 0, lamps = 0, slowest = 99, widest = 0, off = 0;
        for (; n < 60 * 200 && app.fair.session === s && !s.over; n++) {
          // it aims at the clear line the track gives (through the chicanes, onto the ramp) and never lifts:
          // the track is drawn to be driven flat out
          const v = Math.hypot(S.vx, S.vz), look = 6 + v * 0.36, ahead = r.at(S.s + look), line = r.lineAt(S.s + look);
          const want = Math.atan2(ahead.x + ahead.nx * line - S.x, ahead.z + ahead.nz * line - S.z), err = Math.atan2(Math.sin(want - S.yaw), Math.cos(want - S.yaw));
          input.move.x = Math.max(-1, Math.min(1, -err * 4)); input.move.y = 1; input.run = false; input.jump = false; // (a heading grows turning left)
          app.fairStep(dt);
          if (S.clock > 3) {
            slowest = Math.min(slowest, Math.hypot(S.vx, S.vz));
            if (S.grounded) { const side = Math.abs(r.locate(S.x, S.z, S.i, {}).side); widest = Math.max(widest, side); if (side > r.width / 2 + 0.5) off++; }
          }
          if (S.count > 0 && Math.hypot(S.vx, S.vz) < 0.01) still++;
          if (S.count > 0 && S.count < 1 && r.lamps.filter((m) => m.visible).length === 3) lamps++;
          if (!S.grounded) { air++; run++; flight = Math.max(flight, run); } else run = 0;
          if (S.boost > 0) boost++; top = Math.max(top, Math.hypot(S.vx, S.vz));
          if (s.laps !== laps.length) laps.push(+S.clock.toFixed(2));
        }
        input.move.x = 0; input.move.y = 0;
        const out = { ask, start: /^(Red|Blue|Green|Yellow|Purple|Orange)$/.test(s.start.name) && s.start.wait >= 0.55 && s.start.wait <= 5.7, over: s.over, time: s.time, wait: +s.start.wait.toFixed(2), laps, air, boost, top, still, flight, lamps, slowest: +slowest.toFixed(1), widest: +widest.toFixed(2), off, riding: player.riding, quad: !!player.driver };
        for (let k = 0; k < 60 * 4 && app.fair.session; k++) app.fairStep(dt);
        out.after = { closed: !app.fair.session, riding: player.riding, driver: !!player.driver, d: Math.hypot(player.pos.x - r.start.x, player.pos.z - r.start.z) };
        out.keys = keys; out.keysGone = !keysOn();
        res(out);
      })));
    });
    await frames(20);
    // the flying theatre: wings on, a bot flaps through the gaps, then lets itself fall; the flight goes on the board
    const wing = await page.evaluate(() => {
      const app = window.__mmf, g = app.world.games.wing, { player } = app, dt = 1 / 60, real = app.input.consumeClicks.bind(app.input);
      player.teleport(g.spot.x, g.spot.z, g.spot.yaw);
      return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => {
        const ask = [...document.querySelectorAll('.prompt.on span')].map((e) => e.textContent);
        app.fair.seed = 20240607; app.playWing(); app.fair.seed = undefined; // (a rehearsal: those gaps and no others)
        const keysOn = () => [...document.querySelectorAll('button')].some((b) => /keys$/.test(b.textContent) && b.style.display !== 'none');
        const s = app.fair.session, S = s.state, goal = 9, keys = keysOn();
        let k = 0, flaps = 0, top = 0, low = 99, waited = 0;
        // (before the first flap: it hovers, and no column is on the stage)
        for (let q = 0; q < 30; q++) { app.input.consumeClicks = () => 0; app.fairStep(dt); if (!S.flying && g.pairs.every((p) => p.x > 5.4)) waited++; }
        for (; k < 60 * 120 && app.fair.session === s && !s.over; k++) {
          const ahead = g.pairs.filter((p) => p.x > -3.3).sort((a, b) => a.x - b.x)[0], target = (ahead && ahead.x < 6 ? ahead.y : 3.3) - 0.3;
          const flap = S.fallen || s.score >= goal ? 0 : (!S.flying || (S.y < target && S.vy < 1.2) ? 1 : 0);
          app.input.consumeClicks = () => flap;
          app.fairStep(dt);
          flaps += flap; top = Math.max(top, S.y); if (!S.fallen) low = Math.min(low, S.y);
        }
        app.input.consumeClicks = real;
        const out = { ask, score: s.score, over: s.over, flaps, frames: k, top, low, waited, wings: !!player.character.wings?.visible, anim: player.anim, flyer: g.inside(player.pos.x, player.pos.y + 1, player.pos.z), line: s.line, log: s.log() };
        for (let q = 0; q < 60 * 4 && app.fair.session; q++) app.fairStep(dt);
        out.after = { closed: !app.fair.session, driver: !!player.driver, wings: !!player.character.wings?.visible, d: Math.hypot(player.pos.x - g.spot.x, player.pos.z - g.spot.z), pitch: player.pitch };
        out.keys = keys; out.keysGone = !keysOn();
        res(out);
      })));
    });
    await frames(20);
    const flown = await page.evaluate(() => window.__mmf.fair.boards.wing._local().all[0]?.score || 0);
    const flownAgain = replay('wing', 20240607, wing.log);
    check('the flying theatre: asked for before the stage; wings on, a bot flaps through nine pairs of columns, falls into the waves, and the flight goes on the board; the referee, given when it flapped, flies the same flight',
      wing.ask.includes('Play Flappy Robot') && wing.waited === 30 && wing.score === 9 && wing.over && wing.flaps > 12 && wing.top < 5.9 && wing.low > 1.0 && wing.wings && wing.anim === 4 && wing.flyer && wing.line === 'Flappy Robot · 9'
      && wing.after.closed && !wing.after.driver && !wing.after.wings && wing.after.d < 0.5 && wing.after.pitch === 0 && flown === 9 && agrees('wing', 9, flownAgain) && wing.log.length < 400, JSON.stringify({ ...wing, flownAgain }));
    const best = await page.evaluate(() => window.__mmf.fair.boards.race._local().all[0]?.score || 0);
    for (const [id, f] of Object.entries(fair)) keysSeen[id] = [f.keys, f.keysGone];
    keysSeen.race = [race.keys, race.keysGone]; keysSeen.wing = [wing.keys, wing.keysGone];
    check('every game says its keys and keeps them for the asking: while a booth, the race, the flying theatre or the climb is on, the small button that shows them again is under the line of the game (the H key does the same); it is gone when the game closes',
      Object.keys(keysSeen).length === 13 && Object.values(keysSeen).every(([on, gone]) => on === true && gone === true), JSON.stringify(keysSeen));
    check('the quad race: asked for in the paddock, it leaves with the next start (they have names, one every five seconds), the lights, three laps flat out — the bot never lifts, never leaves the track, never drops under 18 m/s — through the chicanes, the pads, a real flight off the ramp, the time on the board', race.ask.some((t) => /^Race: 3 laps on a quad · (Red|Blue|Green|Yellow|Purple|Orange) start in \d s$/.test(t)) && race.start && race.over && race.laps.length === 3 && race.time > 46000 && race.time < 62000 && race.slowest >= 18 && race.off === 0 && race.widest < 3.75 && race.still > 30 && race.still >= race.wait * 60 - 4 && race.lamps > 20 && race.air > 120 && race.flight > 45 && race.boost > 100 && race.top > 24 && race.riding && race.quad && race.after.closed && !race.after.riding && !race.after.driver && best === race.time, JSON.stringify(race));
  }

  // --- sitting down on the ground, anywhere: X; the first step gets up again
  {
    await place(-40, 6, 90);
    await frames(6);
    await page.keyboard.press('KeyX');
    await frames(24);
    const sat = await page.evaluate(() => { const a = window.__mmf; return { cross: a.player.cross, anim: a.player.anim, legs: +a.me.cross.toFixed(2), y: a.player.pos.y }; });
    await walk(14);
    const up = await page.evaluate(() => { const a = window.__mmf; return { cross: a.player.cross, anim: a.player.anim }; });
    check('X sits down on the ground, legs crossed, wherever one stands; the first step gets up again', sat.cross && sat.anim === 10 && sat.legs > 0.5 && !up.cross && up.anim !== 10, JSON.stringify({ sat, up }));
  }

  // --- the two jetpacks: who has both chooses which is on; the light one lifts three metres or so, then needs
  // fifteen seconds before it lights again (nothing is sold here: both are everybody's)
  {
    await place(-40, 6, 90);
    await frames(4);
    const jets = await page.evaluate(() => {
      const a = window.__mmf, { player: p, input } = a, dt = 1 / 60;
      // a jump from the ground, the jetpack asked for at once in the air: did it light, how high did it carry
      const flight = () => {
        const y0 = p.pos.y;
        let top = y0;
        input.move.x = 0; input.move.y = 0; input.jump = true; p.update(dt, 0, true);
        input.jump = false; p.update(dt, 0, true);
        input.jump = true; p.update(dt, 0, true);
        const lit = p.jet > 0, wait = p.jetWait;
        p.jetWait = 0; input.jump = false;
        for (let k = 0; k < 900 && !p.grounded; k++) { p.update(dt, 0, true); top = Math.max(top, p.pos.y); }
        for (let k = 0; k < 10; k++) p.update(dt, 0, true);
        return { lit, rise: +(top - y0).toFixed(2), wait: +wait.toFixed(1) };
      };
      // a jump, and "jump" pressed again in the air or not: was a somersault turned, for how long, how far round did
      // the robot go — and what was the jump
      const leap = (again) => {
        const y0 = p.pos.y, seen = { frames: 0, air: 0, round: 0 };
        let top = y0;
        input.move.x = 0; input.move.y = 0; input.jump = true; p.update(dt, 0, true);
        input.jump = false; p.update(dt, 0, true);
        if (again) { input.jump = true; p.update(dt, 0, true); input.jump = false; Object.assign(seen, { began: p.flip > 0 && p.flipped, lit: p.jet > 0, wait: p.jetWait > 0, none: p.noJet }); p.jetWait = 0; p.noJet = false; p.flipped = false; }
        for (let k = 0; k < 900 && !p.grounded; k++) { p.update(dt, 0, true); seen.air++; top = Math.max(top, p.pos.y); if (p.anim === 11) seen.frames++; seen.round = Math.max(seen.round, a.me.flipT); }
        for (let k = 0; k < 10; k++) p.update(dt, 0, true);
        return { ...seen, rise: +(top - y0).toFixed(4), left: a.me.flipT, lean: +Math.abs(a.me.model.rotation.x).toFixed(3) };
      };
      const out = {};
      a.equip('jetpack', true); out.real = { tank: p.tank, every: p.jetEvery, ...flight() }; out.real2 = flight();
      out.fired = leap(true); // (the jetpack lights: no somersault)
      a.equip('jetlite', true); out.lite = { tank: p.tank, every: p.jetEvery, ...flight() }; out.lite2 = flight();
      out.tired = leap(true); // (the light one is out of breath)
      for (let k = 0; k < 60 * 15.5; k++) p.update(dt, 0, true);
      out.lite3 = flight();
      a.equip('jetlite', false); out.none = p.canFly(p.pos);
      out.bare = leap(true); out.plain = leap(false); // (no jetpack at all; and a jump with nothing asked of it)
      a.equip('jetpack', true); out.back = { tank: p.tank, every: p.jetEvery, can: p.canFly(p.pos) };
      return out;
    });
    check('"jump" pressed again in the air when no jetpack lights — the light one out of breath, none at all — turns a somersault, forwards: for six tenths of a second or so the state says it, the robot goes once round and stands straight again; the jump is what it was, as high and as long; a jetpack that lights turns none',
      jets.tired.began && jets.tired.wait && !jets.tired.lit && jets.bare.began && jets.bare.none && !jets.fired.began && jets.fired.lit && jets.fired.frames === 0 && jets.plain.frames === 0
      && [jets.tired, jets.bare].every((f) => f.frames > 30 && f.frames < 42 && f.round > 0.9 && f.left === 0 && f.lean < 0.01 && f.rise === jets.plain.rise && f.air === jets.plain.air - 1), JSON.stringify({ tired: jets.tired, bare: jets.bare, plain: jets.plain, fired: jets.fired }));
    // (…and what the offer of the Jetpack says of it is true: about 12 m, over three times as high as the Lite — JETPACK_CLIMB)
    check('the two jetpacks: the one that is on is chosen (or none); the light one lifts three metres or so and lights again only fifteen seconds later, the real one whenever one likes — and climbs about 12 m, over three times as high, as its offer says',
      jets.real.lit && jets.real2.lit && jets.real.every === 0 && jets.real.rise > 9 && jets.lite.lit && Math.abs(jets.lite.tank - 0.3) < 0.01 && jets.lite.every === 15 && jets.lite.rise > 2.4 && jets.lite.rise < 4.3
      && Math.abs(jets.real.rise - JETPACK_CLIMB.metres) < 0.75 && jets.real.rise > JETPACK_CLIMB.times * jets.lite.rise
      && !jets.lite2.lit && jets.lite2.wait > 10 && jets.lite2.rise < 1.3 && jets.lite3.lit && jets.none === false && jets.back.every === 0 && Math.abs(jets.back.tank - 1.5) < 0.01 && jets.back.can, JSON.stringify(jets));
  }

  // --- what is offered for money, as a visitor meets it: a place for a sponsor opens with a card that sells it — its
  // button leads to the form of what the place will show —; the Jetpack Lite out of breath offers the Jetpack. (Nothing
  // is sold here: the shop is opened in the page, as the game opens it when the server says so, and closed again after.)
  {
    const prompts = () => page.evaluate(() => [...document.querySelectorAll('.prompt.on span')].map((e) => e.textContent));
    const card = () => page.evaluate(() => {
      const b = document.querySelector('.pitch.on');
      return b && { kind: b.dataset.kind, eyebrow: b.querySelector('.eyebrow').textContent, title: b.querySelector('h2').textContent, perks: [...b.querySelectorAll('.perks li b')].map((e) => e.textContent), tag: b.querySelector('.cost').textContent, fine: b.querySelector('.fine').textContent, yes: b.querySelector('.yes').textContent, picture: !!b.querySelector('.art canvas') };
    });
    const form = () => page.evaluate(() => { const c = document.querySelector('.chooser.on'); return c?.querySelector('.fields') ? { title: c.querySelector('h2').textContent, lead: c.querySelector('.lead').textContent, fields: c.querySelectorAll('.fields input').length, save: c.querySelector('.fields .save').textContent } : null; });
    const take = async () => { await page.waitForSelector('.pitch.on:not(.arming)', { timeout: 10000 }); await page.click('.pitch .yes'); await page.waitForSelector('.chooser.on .fields', { timeout: 10000 }); };
    const shut = async () => { await page.keyboard.press('Escape'); await frames(3); return page.evaluate(() => !document.querySelector('.pitch.on, .chooser.on')); };
    await page.evaluate(() => { window.__mmf.shop.mode = 'test'; });
    // a beach hut, on the sand in front of it: its card, its button, the form
    await page.evaluate(() => { const m = window.__mmf, s = m.world.pier.hutSpots[4]; m.player.teleport(s.x - Math.sin(s.yaw) * 2.1, s.z - Math.cos(s.yaw) * 2.1, s.yaw); });
    await frames(8);
    const atHut = await prompts();
    await page.keyboard.press('KeyE');
    await page.waitForSelector('.pitch.on', { timeout: 10000 });
    const hut = await card();
    await page.screenshot({ path: path.join(OUT, 'offers-hut.png') });
    await take();
    const hutForm = await form();
    const hutShut = await shut();
    // …and on a phone the card holds in the screen, its button in sight, without its picture
    await page.setViewportSize({ width: 390, height: 844 });
    await frames(4);
    await page.evaluate(() => { window.__mmf.sponsorPitch('hut', { price: '$99.50', n: 5, of: 26 }); });
    await page.waitForSelector('.pitch.on:not(.arming)', { timeout: 10000 });
    const phone = await page.evaluate(() => {
      const sheet = document.querySelector('.pitch .sheet'), s = sheet.getBoundingClientRect(), y = document.querySelector('.pitch .yes').getBoundingClientRect();
      return { inside: s.left >= 0 && s.right <= innerWidth && s.top >= 0 && s.bottom <= innerHeight, yes: y.top >= 0 && y.bottom <= innerHeight, wide: sheet.scrollWidth <= sheet.clientWidth, art: getComputedStyle(document.querySelector('.pitch .art')).display };
    });
    await page.screenshot({ path: path.join(OUT, 'offers-phone.png') });
    await shut();
    await page.setViewportSize({ width: 960, height: 540 });
    await frames(4);
    check('a place for a sponsor opens with a card that sells it — a beach hut, on the sand by it: LIFETIME, a backlink, what it shows, its price paid once, the small print (its link marked "sponsored", no ranking promised), a picture —; its button leads to the form of what it will show, in a few words now, then the payment; on a phone the card holds in the screen, its button in sight',
      atHut.includes('Buy beach hut 5 for good · $99.50, once') && hut?.kind === 'sponsor' && hut.eyebrow === 'Beach hut 5 · for sale' && hut.perks.length === 6 && hut.perks[0] === 'LIFETIME' && hut.perks.includes('BACKLINK FROM A VIRAL GAME')
      && hut.tag === '$99.50 · paid once · yours for good' && /marked "sponsored"/.test(hut.fine) && /not a promise of any ranking/.test(hut.fine) && /Test mode/.test(hut.fine) && hut.yes === 'Make it mine · $99.50' && hut.picture
      && hutForm?.title === 'Buy beach hut 5' && hutForm.fields === 4 && hutForm.lead.length < 260 && /^What should it show\?/.test(hutForm.lead) && hutForm.save === 'Go to payment · $99.50, once' && hutShut
      && phone.inside && phone.yes && phone.wide && phone.art === 'none', JSON.stringify({ atHut, hut, hutForm, phone }));
    // the panel of a game: an auction — "Not now" leaves it; its button leads to the form, the bid with it
    await page.evaluate(() => { const m = window.__mmf, s = m.world.sponsorSlots.find((q) => q.id === 'board:shoot'); m.player.teleport(s.x, s.z, 0); });
    await frames(8);
    const atBoard = await prompts();
    await page.keyboard.press('KeyE');
    await page.waitForSelector('.pitch.on:not(.arming)', { timeout: 10000 });
    const board = await card();
    await page.click('.pitch .no');
    await frames(3);
    const left = await page.evaluate(() => !document.querySelector('.pitch.on, .chooser.on'));
    await page.keyboard.press('KeyE');
    await take();
    const bidForm = await form();
    const boardShut = await shut();
    check('the panel of a game has its card too, an auction — never "lifetime": the first bid, refunded in full when outbid —; "Not now" leaves it, and nothing opens after it; its button leads to the form, the bid with it',
      atBoard.includes('Sponsor this game · from $1') && board?.eyebrow === 'Sponsor Bullseye Alley · an auction' && board.title === 'Your name over the scores of Bullseye Alley' && !board.perks.includes('LIFETIME') && !/lifetime|for good/i.test(`${board.tag} ${board.fine} ${board.perks.join(' ')}`)
      && board.perks.includes('NO RISK') && /refunded in full, automatically/.test(board.fine) && board.tag === 'The first bid: $1 · the highest bid holds it' && board.yes === 'Place my bid · from $1' && left
      && bidForm?.title === 'Sponsor Bullseye Alley' && bidForm.fields === 5 && /refunded in full/.test(bidForm.lead) && bidForm.save === 'Go to payment' && boardShut, JSON.stringify({ atBoard, board, left, bidForm }));
    // a sky village, from the window of the villages: its card, its button, the form
    await page.evaluate(() => window.__mmf.chooseVillage());
    await page.waitForSelector('.villages.on .vl-card .tp-go', { timeout: 20000 });
    const chosen = await page.evaluate(() => { const b = document.querySelector('.villages .vl-card .tp-go'); b.click(); return { name: b.closest('.vl-card').querySelector('h3').textContent, label: b.textContent }; });
    await page.waitForSelector('.pitch.on', { timeout: 10000 });
    const village = await card();
    await page.screenshot({ path: path.join(OUT, 'offers-village.png') });
    await take();
    const villageForm = await form();
    const villageShut = await shut();
    check('a sky village for sale, bought from the window of the villages: its card — one of fifty, the name of its buyer on the map, a place online for a team, private if they like, for good — and its button leads to the form: its name, its line, its site, its logo — and a picture of its site, for its computer',
      /^Buy it · \$\d+$/.test(chosen.label) && village?.eyebrow === `${chosen.name} · a village in the sky · 1 of 50` && village.perks.join() === 'ONLY 50 EXIST,YOUR NAME ON THE MAP,A PLACE ONLINE FOR YOUR TEAM,PRIVATE IF YOU LIKE,LIFETIME,BACKLINK FROM A VIRAL GAME'
      && village.tag === `${chosen.label.split('· ')[1]} · paid once · yours for good` && villageForm?.title === `Buy ${chosen.name} · ${chosen.label.split('· ')[1]}` && villageForm.fields === 5 && /a picture of it for the computer/.test(villageForm.lead) && villageShut, JSON.stringify({ chosen, village, villageForm }));
    // the Jetpack Lite out of breath: the robot turns a somersault, and the gauge of its breath says how long it still
    // needs — no words; the Jetpack is offered on its own, at the bottom of the screen — its button opens the payment
    // at once (here it only says which: nothing is sold) —, then not again for five minutes; never to who has the
    // Jetpack, never while a window is open, never while the shop is closed
    await place(-40, 6, 90);
    await frames(4);
    const jet = await page.evaluate(async () => {
      const a = window.__mmf, { player: p, input, shop } = a, dt = 1 / 60, out = {};
      const frames = (n) => new Promise((res) => { const t = a.frames + n, tick = () => (a.frames >= t ? res() : requestAnimationFrame(tick)); tick(); });
      const bar = () => { const b = document.querySelector('.offer-bar.on'); return b && { text: b.querySelector('.offer-text').textContent, yes: b.querySelector('.offer-yes').textContent, no: b.querySelector('.offer-no').textContent, gold: b.classList.contains('buy'), low: b.classList.contains('low') }; };
      // (a jump and the jetpack at once, twice: the second finds the light one out of breath — the game sees it at its next frame)
      const flight = () => { input.move.x = 0; input.move.y = 0; input.jump = true; p.update(dt, 0, true); input.jump = false; p.update(dt, 0, true); input.jump = true; p.update(dt, 0, true); input.jump = false; for (let k = 0; k < 900 && !p.grounded; k++) p.update(dt, 0, true); };
      const tired = async () => { a.hud.offer(null); p.jetCool = 0; a.toldWait = -99; flight(); flight(); const flip = p.flipped; await frames(4); return { flip, gauge: document.querySelector('.jetbar.show .jet-left')?.textContent || '', bar: bar() }; };
      const buy = shop.buy;
      shop.buy = async (...args) => { out.bought = args; return null; };
      shop.owned = new Set(['jetlite']);
      localStorage.removeItem('mmf.jetoffer');
      a.equip('jetlite', true);
      out.first = await tired();
      document.querySelector('.offer-bar.on .offer-yes')?.click();
      await frames(2);
      out.paying = document.querySelector('.hud .note').textContent;
      out.again = await tired();
      localStorage.removeItem('mmf.jetoffer');
      a.openShop();
      out.window = await tired();
      a.shopView.close();
      shop.owned = new Set(['jetlite', 'jetpack']);
      localStorage.setItem('mmf.jet', 'jetlite');
      a.equip('jetlite', true);
      out.owned = await tired();
      shop.owned = new Set();
      shop.mode = null;
      out.closed = await tired();
      shop.buy = buy;
      a.equip('jetpack', true);
      return out;
    });
    check('the Jetpack Lite out of breath: the robot turns a somersault and the gauge of its breath says how long it still needs, without a word; the Jetpack is offered on its own at the bottom of the screen — about 12 m, over three times as high, yours for good —, a gold button with its price that opens its payment at once, and "Not now"; not again within five minutes, never over a window, never to who has it, never while nothing is sold',
      jet.first.flip && /^\d+ s$/.test(jet.first.gauge) && jet.first.bar?.low && jet.first.bar.gold && /^Out of breath\? The Jetpack never is/.test(jet.first.bar.text) && /about 12 m — over three times as high as the Lite/.test(jet.first.bar.text)
      && jet.first.bar.yes === 'Get the Jetpack · $30' && jet.first.bar.no === 'Not now' && jet.bought?.[0] === 'jetpack' && !jet.bought[1] && !jet.bought[2] && /Opening the payment page/.test(jet.paying)
      && /^\d+ s$/.test(jet.again.gauge) && !jet.again.bar && /^\d+ s$/.test(jet.window.gauge) && !jet.window.bar && /^\d+ s$/.test(jet.owned.gauge) && !jet.owned.bar && jet.closed.flip && !jet.closed.bar, JSON.stringify(jet));
  }

  // --- the big red button at the top of the island: a show far out at sea, then a quarter of an hour of patience
  {
    const red = await page.evaluate(() => new Promise((res) => {
      const app = window.__mmf, { player, hud, blast, world } = app, b = world.places.button, out = {};
      const prompts = () => [...document.querySelectorAll('.prompt.on span')].map((e) => e.textContent);
      localStorage.removeItem('mmf.blast'); app.bomb.readyAt = 0;
      player.teleport(b.x - 1.3, b.z + 0.2, Math.PI / 2);
      app.rig.snap(player.pos, -Math.PI / 2);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        out.ask = prompts();
        out.height = player.pos.y;
        app.input.emit?.('interact');
        if (!app.bomb.fuse) app.pressButton();
        out.fuse = app.bomb.fuse;
        out.said = [...document.querySelectorAll('.chat .log p')].map((p) => p.textContent).slice(-1)[0];
        const t0 = performance.now();
        const wait = () => {
          if (blast.active && blast.t > 0.2) {
            out.active = true; out.t = blast.t; out.visible = blast.group.visible;
            out.flash = Number(document.querySelector('.flash').style.opacity) || 0;
            out.again = prompts();
            // (the rest of the show is not waited for: it is cut short here)
            blast.t = 61.9;
            requestAnimationFrame(() => requestAnimationFrame(() => { out.over = !blast.active && !blast.group.visible; out.exposure = app.blast._exposure; res(out); }));
          } else if (performance.now() - t0 > 20000) res(out);
          else requestAnimationFrame(wait);
        };
        wait();
      }));
    }));
    check('the big red button: asked for at the top of the island, a siren, then the show; no other for a quarter of an hour',
      red.ask?.includes('Press the big red button') && red.height > 30 && red.fuse > 0 && /pressed the big red button/.test(red.said || '') && red.active && red.visible && red.flash > 0.05 && /recharging · 1[45]:\d\d/.test((red.again || []).join()) && red.over,
      JSON.stringify(red));
  }

  // --- quality change: the page reloads and resumes where we were
  await place(-121.8, -40, 184);
  await frames(3);
  const before = await state();
  await page.click('[data-act="settings"]');
  await Promise.all([page.waitForNavigation({ timeout: 240000 }), page.click('.quality [data-q="medium"]')]);
  await page.waitForFunction(() => window.__mmf && window.__mmf.ready && window.__mmf.player, null, { timeout: 240000 });
  // (the door opens once what is released stands and the graphics card is warm — a matter of seconds, more or fewer
  // by the machine: the page is asked when it has let its visitor in, not after so many pictures)
  await page.waitForFunction(() => window.__mmf.input.enabled, null, { timeout: 240000 });
  await frames(4);
  const after = await state();
  const tier = await page.evaluate(() => window.__mmf.engine.tierId);
  const welcome = await page.evaluate(() => document.querySelector('.splash').classList.contains('done'));
  check('changing the quality resumes at the same spot, without the welcome screen', tier === 'medium' && welcome && Math.hypot(after.x - before.x, after.z - before.z) < 0.5, `tier ${tier}, moved ${Math.hypot(after.x - before.x, after.z - before.z).toFixed(2)} m`);
} catch (err) {
  check('scenario ran to the end', false, err.message.split('\n')[0]);
  await page.screenshot({ path: path.join(OUT, 'error.png') }).catch(() => {});
}
if (errors.length) console.log([...new Set(errors)].slice(0, 12).join('\n'));
await browser.close();
await server.close();
const ok = !results.includes(false) && !errors.length;
console.log(ok ? `walk test passed (${results.length} checks)` : 'walk test FAILED');
process.exit(ok ? 0 : 1);
