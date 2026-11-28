// Checks of Still Humming, the cave under the oasis (src/extras/under.js; its rules, rooms and wire in
// src/world/zones/games/under/). Without a browser (§16.1 of its spec): the 28 rooms hold together — each 32 × 18,
// every exit open on both sides at the same rows or columns, a hundred things (20 tins, 20 bulbs, 20 cogs, 30
// pages, the opener, the eight, the switch), seven of them buried, no room with more than ten objects; the rules —
// a full jump rises 27.8 px, 43.8 with the spring legs, a step of four tiles cannot be climbed without them and one
// of five can with them, the coyote time and the jump kept a moment; climbing; a hazard sends one back to the last
// safe spot and what one touched goes back to its place; the save is read back as it was written, and one that
// cannot be read starts the cave anew; the cave's own player goes down to the spring legs and back out of the cave.
// Then in the running game (a headless browser): with its switch off nothing of it is in the world; switched on,
// the headframe stands by the valley path, its cage says "Take the lift down", a run starts, the bot plays the
// first stretch, what it found is kept when it comes back up and down again, and the world is left as it was.
// usage: node tools/under-test.mjs [--no-browser]
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, done } from './lib/check.mjs';
import { stubOutside } from './lib/outside.mjs';
import * as R from '../src/world/zones/games/under/rules.js';
import { PAGES, SIGNS, ABILITIES } from '../src/world/zones/games/under/rooms.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const { UNDER: U, ROOMS, ROOM, OBJECTS, THINGS, RW, RH } = R;
const TS = U.tile;

// ------------------------------------------------------------------------------------------------- the rooms
{
  check('28 rooms, each 32 × 18 tiles, each in its own cell of the 6 × 6 grid', ROOMS.length === 28 && ROOMS.every((r) => r.rows.length === RH && r.rows.every((row) => row.length === RW)) && new Set(ROOMS.map((r) => `${r.cell.c},${r.cell.r}`)).size === 28);
  // every exit open on both sides: a side opening meets the same rows of the neighbour; a floor opening the same
  // columns of the ceiling below — ladder to ladder, water to water; an edge with rock beyond it is shut
  const shut = (k) => '#=I*vsSL'.includes(k), wrong = []; // (what is solid for good: a hatch, rubble, a photocell door open)
  for (const A of ROOMS) {
    const east = R.roomAtCell(A.cell.c + 1, A.cell.r), south = R.roomAtCell(A.cell.c, A.cell.r + 1);
    for (let r = 0; r < RH; r++) {
      const a = A.rows[r][RW - 1], b = east >= 0 ? ROOMS[east].rows[r][0] : '#';
      if (shut(a) !== shut(b)) wrong.push(`${A.id}|${east >= 0 ? ROOMS[east].id : 'rock'} r${r}`);
      const w = A.rows[r][0], west = R.roomAtCell(A.cell.c - 1, A.cell.r);
      if (west < 0 && !shut(w)) wrong.push(`${A.id} west r${r} into rock`);
    }
    for (let c = 0; c < RW; c++) {
      const a = A.rows[RH - 1][c], b = south >= 0 ? ROOMS[south].rows[0][c] : '#';
      if (shut(a) !== shut(b) || (a === 'H') !== (b === 'H') || ('~TBGP'.includes(a) && !'~TBGP'.includes(b))) wrong.push(`${A.id}/${south >= 0 ? ROOMS[south].id : 'rock'} c${c}`);
      const n = A.rows[0][c], north = R.roomAtCell(A.cell.c, A.cell.r - 1);
      if (north < 0 && !shut(n) && !(A.id === 'A1' && c === 15)) wrong.push(`${A.id} north c${c} into rock`);
    }
  }
  check('every exit is open on both sides at the same rows or columns (ladder to ladder, water to water); no edge opens into rock but the ladder out of A1', wrong.length === 0, wrong.slice(0, 8).join(', '));
  const count = {};
  for (const t of THINGS) count[t.kind] = (count[t.kind] || 0) + 1;
  const abilities = THINGS.filter((t) => t.kind >= '1' && t.kind <= '8').map((t) => t.kind).sort().join('');
  check('a hundred things: 20 tins, 20 bulbs, 20 cogs, 30 pages, the tin opener, the eight, the switch — seven of them buried', THINGS.length === 100 && count.t === 20 && count.b === 20 && count.g === 20 && count.p === 30 && count.o === 1 && abilities === '12345678' && count.E === 1 && THINGS.filter((t) => t.buried).length === 7, JSON.stringify(count));
  const most = Math.max(...OBJECTS.map((o) => o.length));
  check('no room has more than ten objects (the wire carries ten bits a room); the most are B3 and G1, with seven', most <= 10 && OBJECTS[ROOM.B3.n].length === 7 && OBJECTS[ROOM.G1.n].length === 7, `${most} at the most`);
  check('every room has at least one thing to find', ROOMS.every((r) => THINGS.some((t) => t.room === r.n)));
  const pagesAt = THINGS.filter((t) => t.kind === 'p').map((t) => `${ROOMS[t.room].id},${t.c},${t.r}`);
  check('each of the thirty pages has its line, where the maps put it; each sign its words; each of the eight its card', PAGES.length === 30 && PAGES.every((p) => pagesAt.includes(`${p.at},${p.c},${p.r}`)) && ROOMS.filter((r) => r.rows.some((row) => row.includes('!'))).every((r) => SIGNS[r.id]) && ABILITIES.slice(1).every((a) => a.name && a.card && a.how));
}

// ------------------------------------------------------------------------------------------------- the rules
const withGear = (...kinds) => { const p = R.freshProgress(); for (const k of kinds) { const t = THINGS.find((q) => q.kind === k); R.setObject(p, t.room, t.k); } return p; };
/** A body put at room px (x, y) of a room, and stepped with `drive(i, b) → input` for at most `n` steps, or until `stop`. */
const play = (room, x, y, p, drive, n = 600, stop = null) => {
  const o = R.originOf(ROOM[room].n), env = R.envOf(p), b = R.bodyAt(o.x + x, o.y + y);
  let top = b.y, hurt = 0;
  for (let i = 0; i < n; i++) { const h = R.step(b, { dir: 0, jump: false, up: false, down: false, ...drive(i, b) }, env); top = Math.min(top, b.y); if (h) { hurt = h; break; } if (stop?.(b, i)) break; }
  return { b, rise: o.y + y - top, x: b.x - o.x, y: b.y - o.y, hurt };
};
{
  const plain = play('A1', 8 * 8 + 4, 120, R.freshProgress(), () => ({ jump: true }), 300, (b, i) => i > 3 && b.ground);
  const spring = play('A1', 8 * 8 + 4, 120, withGear('1'), () => ({ jump: true }), 300, (b, i) => i > 3 && b.ground);
  check('a full jump rises 27.8 px (3.47 tiles); with the spring legs, 43.8 (5.48 tiles)', Math.abs(plain.rise - 27.8) <= 0.2 && Math.abs(spring.rise - 43.8) <= 0.2, `${plain.rise.toFixed(2)} px, ${spring.rise.toFixed(2)} px`);
  const tap = play('A1', 8 * 8 + 4, 120, withGear('1'), (i) => ({ jump: i === 0 }), 300, (b, i) => i > 3 && b.ground);
  check('a tap, with the springs: a hop of about a tile and a half', tap.rise > 10 && tap.rise < 14, `${tap.rise.toFixed(2)} px`);
  // a step of four tiles: A1's west wall (c0–5, its top on r11) from the floor of r15, with a running start
  const up = (p) => { let best = 999; for (let x = 52; x <= 76; x += 1.5) for (const hold of [60, 200]) { const r = play('A1', x, 120, p, (i) => ({ dir: -1, jump: i >= 6 && i < 6 + hold }), 260, (b, i) => i > 12 && b.ground); best = Math.min(best, r.y); } return best; };
  const plainBest = up(R.freshProgress()), springBest = up(withGear('1'));
  check('a step of four tiles cannot be climbed without the springs, and can with them (A1\'s west doorway)', plainBest === 120 && springBest === 88, `the highest floor reached: ${plainBest} without, ${springBest} with (the step's top: 88)`);
  // a step of five tiles with the springs: B2's top shelf, from the bunks? — A1's shelf over its west wall (r6) from the wall's top (r11)
  const five = (() => { let best = 999; for (let x = 28; x <= 46; x += 1) { const r = play('A1', x, 88, withGear('1'), (i) => ({ dir: -1, jump: i < 200 }), 260, (b, i) => i > 12 && b.ground); best = Math.min(best, r.y); } return best; })();
  check('a step of five tiles can be climbed with the springs (A1\'s shelf, 3.8 px to spare)', five === 48, `the highest floor reached: ${five} (the shelf: 48)`);
  // the coyote time: a jump pressed 11 steps after walking off an edge still jumps; 13 steps after, it does not
  const coyote = (late) => { let off = -1; const r = play('A1', 232, 88, R.freshProgress(), (i, b) => { if (off < 0 && !b.ground) off = i; return { dir: -1, jump: off >= 0 && i - off >= late }; }, 120, (b, i) => off >= 0 && i - off > late + 2); return r.b.vy < -100; };
  check('the coyote time: for 12 steps after walking off an edge one can still jump (the 12th: yes; the 13th: no)', coyote(11) && !coyote(12), `${coyote(11)} / ${coyote(12)}`);
  // the buffer: a jump pressed 14 steps before landing jumps on landing; 17 before, it does not
  const buffer = (early) => { let landed = -1, jumped = false; const o = R.originOf(ROOM.A1.n), env = R.envOf(R.freshProgress()), b = R.bodyAt(o.x + 68, o.y + 100, 'free'); b.ground = false; let land = -1; { const c = { ...b }; for (let i = 0; i < 200; i++) { R.step(c, { dir: 0, jump: false, up: false, down: false }, env); if (c.ground) { land = i; break; } } } for (let i = 0; i < 200; i++) { const press = i === land - early; R.step(b, { dir: 0, jump: press, up: false, down: false }, env); if (b.ground && landed < 0) landed = i; if (landed >= 0 && b.vy < -50) { jumped = true; break; } if (landed >= 0 && i > landed + 4) break; } return jumped; };
  check('a press of jump is kept 15 steps: pressed 13 steps before the step that lands, it jumps as the feet touch (a hop: it was let go); 14 before, not', buffer(13) && !buffer(14), `${buffer(13)} / ${buffer(14)}`);
  // climbing: 48 px/s
  const climb = (() => { const o = R.originOf(ROOM.A2.n), env = R.envOf(R.freshProgress()), b = R.bodyAt(o.x + 164, o.y + 80, 'ladder'); for (let i = 0; i < 120; i++) R.step(b, { dir: 0, jump: false, up: true, down: false }, env); return o.y + 80 - b.y; })();
  check('a ladder is climbed at 48 px/s', Math.abs(climb - 48) < 0.1, `${climb.toFixed(2)} px in a second`);
}
{
  // a hazard: A4's acid sends one back to the last safe spot, in 0.7 s, and what was touched goes back to its place
  const save = R.freshSave(), a4 = R.originOf(ROOM.A4.n);
  save.at = { room: 'A4', x: 15 * 8 + 4, y: 120 };
  const page = THINGS.find((t) => t.kind === 'p' && ROOMS[t.room].id === 'A4'); save.rooms[page.room] |= 1 << page.k; // (the page by the wreck already read)
  const run = R.newRun(save, 100);
  let t = 100, hurt = null, back = null;
  const evs = [];
  for (let i = 0; i < 400 && !back; i++) { t += 1 / 120; for (const e of R.advance(run, t, () => ({ dir: -1, jump: false, up: false, down: false }))) { evs.push(e.type); if (e.type === 'hurt') hurt = t; if (e.type === 'back') back = t; } }
  const fresh = R.newRun(save, 100);
  check('acid sends the robot back to its last safe spot, frozen 0.35 s, faded out, put back at 0.5 s; a slip is counted', hurt && back && Math.abs(back - hurt - 0.5) < 0.02 && run.slips === 1 && Math.abs(run.b.x - (a4.x + fresh.safe.x - R.originOf(ROOM.A4.n).x)) < 30 && run.b.ground, { hurt: hurt && (hurt - 100).toFixed(2), back: back && (back - 100).toFixed(2), at: [(run.b.x - a4.x).toFixed(1), (run.b.y - a4.y).toFixed(1)] });
  const safeOk = run.safe.x - a4.x >= 13 * 8 + 3 + 8;
  check('the safe spot is never within a tile of the acid', safeOk, `${(run.safe.x - a4.x).toFixed(1)} px (the acid ends at ${13 * 8})`);
}
{
  // the save: written and read back identical; an unreadable one starts anew
  const run = R.newRun(null, 50), bot = R.routeBot();
  let t = 50;
  for (let i = 0; i < 120 * 16; i++) { t += 1 / 120; R.advance(run, t, (r) => bot.input(r)); }
  const s = R.saveOf(run), back = R.readSave(JSON.stringify(s));
  check('the save is read back as it was written (what was found, the rooms seen, where one was, the time)', back.ok && JSON.stringify(back.save) === JSON.stringify({ ...s, rooms: s.rooms.map((v) => v >>> 0) }) && R.foundOf({ rooms: back.save.rooms, seen: 0 }) === R.foundOf(run.p) && R.foundOf(run.p) >= 2, `${R.foundOf(run.p)} found, in ${s.at.room}`);
  const bad = ['{', '{"v":2}', JSON.stringify({ ...s, rooms: [1, 2] }), JSON.stringify({ ...s, at: { room: 'Z9', x: 1, y: 1 } })].map((text) => R.readSave(text));
  check('a save that cannot be read starts the cave anew (and says so); none at all starts it too', bad.every((r) => !r.ok && R.foundOf({ rooms: r.save.rooms }) === 0 && r.save.at === null) && R.readSave(null).ok);
  const again = R.newRun(back.save, 900);
  check('coming back, one starts at one\'s last safe spot', Math.abs(again.b.x - run.safe.x) < 0.01 && Math.abs(again.b.y - run.safe.y) < 0.01 && !again.first);
}
{
  // the cave's own player: the first stretch — down to the spring legs and back out by the ladder of A1
  const run = R.newRun(null, 1000), bot = R.routeBot(), found = [];
  let t = 1000;
  for (let i = 0; i < 120 * 90 && !run.up; i++) { t += 1 / 120; for (const e of R.advance(run, t, (r) => bot.input(r))) if (e.type === 'take') found.push(e.kind); }
  const rooms = ROOMS.filter((r) => (run.p.seen >> r.n) & 1).map((r) => r.id).join(' ');
  check('the bot goes down A1 to A4, takes the spring legs, climbs the Sinkhole\'s three steps and its hole, and leaves by the ladder of A1 — without a slip', run.up && found.includes('1') && run.slips === 0 && rooms === 'A1 A2 A3 A4', { seconds: (t - 1000).toFixed(1), found: found.join(''), rooms, slips: run.slips });
}

// ------------------------------------------------------------------------------------------------- in the game
if (!opt['no-browser']) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const { createServer } = await import('vite');
  const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5252, strictPort: false, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const context = await browser.newContext({ viewport: { width: 1000, height: 640 } });
  await stubOutside(context);
  const page = await context.newPage(), errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/api\/|404|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?q=low`);
    await page.waitForSelector('.card.ready', { timeout: 240000 });
    await page.mouse.click(5, 5);
    await page.fill('#mmf-name', 'Player', { timeout: 180000 });
    await page.click('.go', { timeout: 180000 });
    await page.waitForFunction(() => window.__mmf && window.__mmf.input.enabled, null, { timeout: 60000 });
    const frames = (n) => page.evaluate((n) => new Promise((res) => { const app = window.__mmf, t = app.frames + n; const tick = () => (app.frames >= t ? res() : requestAnimationFrame(tick)); tick(); }), n);
    const sent = () => page.evaluate(() => (window.__sentUnder || []).length);
    await page.evaluate(() => { const p = window.__mmf.presence; if (p && !p.__spied) { p.__spied = true; const send = p.sendThing.bind(p); p.sendThing = (k, n, d) => { if (k === 15 || k === 11) (window.__sentUnder ||= []).push([k, n, d]); return send(k, n, d); }; } });

    const off = await page.evaluate(() => ({ group: !!window.__mmf.world.scene.getObjectByName('under'), overlay: !!document.querySelector('.under-cave'), run: !!window.__mmf.underRun }));
    await frames(30);
    check('with its switch off — as the game is delivered — nothing of it is in the world, and nothing is sent', !off.group && !off.overlay && !off.run && (await sent()) === 0, off);

    await page.evaluate(() => import('/src/extras/index.js').then(({ loadExtras }) => loadExtras(window.__mmf, { under: true })).then(() => window.__mmf.extrasBuilt()));
    await frames(6);
    const on = await page.evaluate(() => { const a = window.__mmf, g = a.world.scene.getObjectByName('under'); let tris = 0, meshes = 0; g?.traverse((o) => { if (o.isMesh) { meshes++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); return { group: !!g, meshes, tris: Math.round(tris), gate: a.under?.gate, pad: a.under?.padY }; });
    check('switched on, the headframe and its cage stand by the valley path: one group, few meshes, a few thousand triangles', on.group && on.meshes <= 12 && on.tris < 30000 && Math.abs(on.gate.x + 47) < 0.01 && on.gate.z > -20 && on.gate.z < -18, on);
    // ---- the cage: walked to by the game's own controller, up the steps from the path
    const walk = (from, points) => page.evaluate(([from, points]) => {
      const a = window.__mmf, { player, input } = a, dt = 1 / 60;
      if (from) player.teleport(from[0], from[1], from[2]);
      for (const [tx, tz] of points) for (let f = 0; f < 900; f++) { const dx = tx - player.pos.x, dz = tz - player.pos.z, d = Math.hypot(dx, dz); if (d < 0.3) break; input.move.x = dx / d; input.move.y = -dz / d; input.run = false; input.jump = false; player.update(dt, 0, true); }
      input.move.x = 0; input.move.y = 0;
      return { x: player.pos.x, y: player.pos.y, z: player.pos.z };
    }, [from, points]);
    let p = await walk([-47, -24, Math.PI], [[-47, -21], [on.gate.x, on.gate.z]]);
    await frames(4);
    const asked = await page.evaluate(() => document.querySelector('.prompt[data-prompt="0"] span')?.textContent || '');
    check('from the path one walks up the steps onto the collar, before the cage: "Take the lift down"', Math.abs(p.y - on.pad) < 0.12 && asked === 'Take the lift down', { at: [p.x, p.y, p.z].map((v) => +v.toFixed(2)), collar: +on.pad.toFixed(2), asked });
    // ---- down: the cave opens, the robot is held in the shaft; the bot plays the first stretch
    await page.evaluate(() => { localStorage.removeItem('mmf.under.save'); window.__mmf.labGames.under.start(); window.__mmf.labGames.under.run().auto = true; });
    await frames(10);
    const down = await page.evaluate(() => { const a = window.__mmf, r = a.underRun(), q = a.player.pos; return { run: !!r, overlay: document.querySelector('.under-cave')?.classList.contains('on'), body: document.body.classList.contains('under-open'), stick: getComputedStyle(document.querySelector('.stick-zone')).display, covered: a.covered, at: [q.x, q.y, q.z], line: r?.line, room: r?.state.room }; });
    check('down the lift: the cave\'s screen is open, the robot held in the shaft under the cage, the run\'s line said', down.run && down.overlay && down.body && down.covered && Math.abs(down.at[0] + 47) < 0.01 && down.at[1] < on.pad - 2 && /^Still Humming · The Lift Foot · 0 of 100/.test(down.line), down);
    const tell = await page.evaluate(() => window.__mmf.underRun().tell());
    check('what the others are told: six whole numbers under 2²³ (four samples, the room, the tick)', tell.length === 6 && tell.every((v) => Number.isInteger(v) && v >= 0 && v < 1 << 23), tell);
    const deadline = Date.now() + 120000;
    let state = null;
    while (Date.now() < deadline) { state = await page.evaluate(() => { const a = window.__mmf, r = a.underRun(); return r ? { room: r.state.room, found: r.state.p.rooms.reduce((n, v) => n + v.toString(2).split('1').length - 1, 0), up: r.state.up } : { left: true }; }); if (state.left) break; await page.waitForTimeout(1000); }
    const save = await page.evaluate(() => JSON.parse(localStorage.getItem('mmf.under.save') || 'null'));
    const kept = save ? R.foundOf({ rooms: save.rooms }) : 0, gear = save ? R.gearOf({ rooms: save.rooms }) : 0;
    const out = await page.evaluate(() => { const a = window.__mmf, q = a.player.pos; return { run: !!a.underRun(), overlay: document.querySelector('.under-cave')?.classList.contains('on'), body: document.body.classList.contains('under-open'), covered: !!a.covered, driver: !!a.player.driver, at: [q.x, q.y, q.z], visible: a.me.root.visible }; });
    check('the bot plays down to the spring legs in A4 and back up, and leaves by the ladder of A1: everything it found is kept in the browser', state?.left && kept >= 4 && gear === 1 && save.at?.room === 'A1', { found: kept, gear, at: save?.at, time: save?.time });
    check('…and the robot steps out of the cage onto the collar: the screen gone, the game\'s buttons back, the robot seen', !out.run && !out.overlay && !out.body && !out.covered && !out.driver && out.visible && Math.abs(out.at[1] - on.pad) < 0.2 && Math.hypot(out.at[0] + 47, out.at[2] - on.gate.z) < 1.5, out);
    const msgs = await page.evaluate(() => (window.__sentUnder || []).map(([k, n, d]) => [k, n, d.length, d[0]]));
    const idx = await page.evaluate(() => import('/src/extras/mates.js').then((m) => m.GAMES.indexOf('under')));
    const last = await page.evaluate(() => { const l = window.__sentUnder || []; return l.length ? l[l.length - 1] : null; });
    const lastPose = last ? (last[2][4] >> 18) & 15 : -1;
    check('while it played, the others were told a few times a second (kind 15, its own number, six numbers); the last word is the robot pulled up', msgs.length > 40 && msgs.every((m) => m[0] === 15 && m[1] === 0 && m[2] === 7 && m[3] === idx) && lastPose === 14, { messages: msgs.length, index: idx, lastPose });
    // ---- back down: everything kept, the robot where it was safe; then up again by E
    await page.evaluate(() => window.__mmf.player.teleport(window.__mmf.under.gate.x, window.__mmf.under.gate.z, 0, window.__mmf.under.padY));
    await frames(4);
    const asked2 = await page.evaluate(() => document.querySelector('.prompt[data-prompt="0"] span')?.textContent || '');
    await page.evaluate(() => window.__mmf.labGames.under.start());
    await frames(10);
    const again = await page.evaluate(() => { const r = window.__mmf.underRun(), b = r.state.b, o = { x: 3 * 256, y: 0 }; return { room: r.state.room, x: b.x - o.x, y: b.y - o.y, found: r.line }; });
    check('coming back ("Back down the lift"), the cave is as it was left: what was found, and the robot at its last safe spot', asked2 === 'Back down the lift' && again.room === 0 && Math.abs(again.x - save.at.x) < 0.01 && Math.abs(again.y - save.at.y) < 0.01 && again.found.includes(`${kept} of 100`), { asked2, again });
    await page.keyboard.press('KeyE');
    await frames(10);
    const left = await page.evaluate(() => ({ run: !!window.__mmf.underRun(), overlay: document.querySelector('.under-cave')?.classList.contains('on'), body: document.body.classList.contains('under-open'), note: document.querySelector('.note')?.textContent || '' }));
    check('E: back up the lift, "Back in the oasis. The cave keeps your place." — the world left as it was', !left.run && !left.overlay && !left.body && /keeps your place/.test(left.note), left);
    await frames(4);
    check('nothing complained', errors.length === 0, errors.slice(0, 3).join(' | '));
  } finally {
    await browser.close();
    await server.close();
  }
}
console.log("      for the board of scores (step 8 of the spec): under: { order: 'desc', min: 1_000_000, max: 100_999_999, unit: 'found', release: 'under' }");
done();
