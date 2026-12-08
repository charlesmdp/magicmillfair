// Checks of The Dash (src/extras/dash.js, src/world/zones/games/dash/): a race on foot against the clock, on a
// course that is another one every ten minutes. First its rules alone, without a browser: ten courses along the
// ways of the world, each two hundred and fifty metres from mark to mark; which of them is on by the clock
// everybody shares, and that the start is somewhere else each time; how a run goes — the marks in their turn, the
// last one stops the clock, what does not count —; the shortest way there is through each course, and what the
// board of scores believes for it. Then in the running game (a headless browser): with its switch off nothing of
// it is asked for, loaded or in the world; switched on, an arch stands where the course of the moment starts, the
// star of the map with it, the butler says where, its board of scores stands on the plaza; every start and every
// mark is on dry ground; the game's own walker — in a time of its own: nothing here depends on how fast the
// machine is — is offered the run at each arch in turn, runs each of the ten courses from mark to mark and is
// given its time, never less than its course allows; a quad, a leap, a run that lasts too long end the run with
// nothing on the board; a run is one of the games that are on, and its time goes to the board.
// usage: node tools/dash-test.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { stubOutside } from './lib/outside.mjs';
import { ROOT, check, done } from './lib/check.mjs';
import { DASH, COURSES, courseAt, newRun, stepRun, shortest, board } from '../src/world/zones/games/dash/rules.js';
import { BOARDS } from '../server/scores.js';
import { BOARDS as NAMES } from '../server/catalog.js';
import { RELEASE } from '../src/app/config.js';
import { EXTRAS } from '../src/extras/index.js';

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const r1 = (v) => +v.toFixed(1), r2 = (v) => +v.toFixed(2);
const ways = COURSES.map((c) => shortest(c)); // (the shortest way through each)

// ---------------------------------------------------------------------------------------------- the rules alone
{
  check('ten courses, each with a name of its own, words for where it starts, and ten marks', COURSES.length === 10 && new Set(COURSES.map((c) => c.name)).size === 10 && COURSES.every((c) => c.marks.length === DASH.marks && c.marks.length === 10 && c.from && Number.isFinite(c.yaw)), COURSES.map((c) => c.name).join(' · '));
  const legs = COURSES.map((c) => { const pts = [c.start, ...c.marks]; return pts.slice(1).map((p, i) => far(p, pts[i])); });
  const all = legs.flat(), totals = legs.map((l) => l.reduce((a, b) => a + b, 0));
  check('every course is as long as every other: each mark twenty-five metres from the last as the crow flies, two hundred and fifty metres from mark to mark', all.every((d) => d >= DASH.leg - 1e-6 && d < DASH.leg + 0.06) && totals.every((t) => Math.abs(t - DASH.length) < 0.6) && DASH.leg * DASH.marks === DASH.length,
    `a leg: ${r2(Math.min(...all))} … ${r2(Math.max(...all))} m; a course: ${r1(Math.min(...totals))} … ${r1(Math.max(...totals))} m`);
  const gaps = COURSES.map((c, i) => far(c.start, COURSES[(i + 1) % COURSES.length].start));
  check('the start is somewhere else each time: no two courses that follow each other start within eighty metres of each other — nor the last and the first', gaps.every((d) => d > 80), `the nearest two: ${Math.round(Math.min(...gaps))} m apart`);

  // the clock everybody shares
  const E = DASH.every * 1000;
  let clock = E === 600_000;
  for (let k = 0; k < 25; k++) {
    const a = courseAt(k * E), mid = courseAt(k * E + E / 2), end = courseAt(k * E + E - 1);
    if (a.n !== k % 10 || mid.n !== a.n || end.n !== a.n || a.course !== COURSES[a.n] || Math.abs(a.left - DASH.every) > 1e-6 || Math.abs(mid.left - DASH.every / 2) > 1e-6 || end.left > 0.01 || end.left <= 0) clock = false;
  }
  check('the clock everybody shares says which course is on: ten minutes each, in their order, round again after a hundred minutes — and how long it still is', clock && courseAt(-1).n === 9 && courseAt(1_797_000_000_000).n === Math.floor(1_797_000_000_000 / E) % 10, `at this moment: ${courseAt(Date.now()).course.name}, ${Math.round(courseAt(Date.now()).left)} s more`);

  // a run
  const flat = () => 0;
  const runs = COURSES.map((c, n) => {
    const run = newRun(n, 5), dt = 1 / 60, said = [];
    let [x, z] = c.start, t = 5;
    while (!run.over && t < 200) {
      const m = c.marks[run.next], d = far([x, z], m), s = Math.min(d, DASH.pace * dt);
      x += ((m[0] - x) / d) * s; z += ((m[1] - z) / d) * s; t += dt;
      const what = stepRun(run, t, x, 0, z, flat);
      if (what) said.push(what);
    }
    return { run, said };
  });
  check('a run: the marks in their turn — nine of them, then the last, which stops the clock; who goes straight from one mark to the next takes more than the shortest way does, and less than the marks\' own line',
    runs.every(({ run, said }, i) => said.join() === [...Array(9).fill('mark'), 'done'].join() && run.over && !run.off && run.next === 10 && run.time >= (ways[i].length / DASH.pace) * 1000 - 20 && run.time <= (DASH.length / DASH.pace) * 1000 + 20),
    `${r2(Math.min(...runs.map((r) => r.run.time)) / 1000)} … ${r2(Math.max(...runs.map((r) => r.run.time)) / 1000)} s at a run on flat ground`);
  {
    const c = COURSES[0], [m0, m1] = c.marks, run = newRun(0, 0), g = () => 3;
    const second = stepRun(run, 1, m1[0], 3, m1[1], g); // (the second mark first)
    const high = stepRun(run, 2, m0[0], 3 + DASH.high + 0.5, m0[1], g), low = stepRun(run, 3, m0[0], 3 - DASH.high - 0.5, m0[1], g);
    const wide = stepRun(run, 4, m0[0] + DASH.reach + 0.1, 3, m0[1], g), still = run.next;
    const near = stepRun(run, 5, m0[0] + DASH.reach - 0.1, 3 + DASH.high - 0.5, m0[1], g);
    const late = newRun(0, 0), l1 = stepRun(late, DASH.limit - 0.1, 0, 0, 1e6, g), l2 = stepRun(late, DASH.limit + 0.1, m0[0], 3, m0[1], g), l3 = stepRun(late, DASH.limit + 1, m0[0], 3, m0[1], g);
    const over = runs[0].run, after = stepRun(over, 500, c.marks[9][0], 0, c.marks[9][1], flat);
    check('what does not count: a mark before its turn; a mark passed from too high over it, from under it, or from further than its reach; a run that lasts longer than the limit is called off; nothing counts after the end',
      second === '' && high === '' && low === '' && wide === '' && still === 0 && near === 'mark' && run.next === 1 && l1 === '' && l2 === 'off' && late.off === 'time' && late.over && l3 === '' && after === '' && over.next === 10,
      { second, high, low, wide, near, late: [l1, l2, late.off, l3], after });
  }

  // the shortest way there is through a course
  let fault = '';
  ways.forEach((w, i) => {
    const c = COURSES[i], len = (pts) => pts.reduce((s, p, k) => s + far(k ? pts[k - 1] : c.start, p), 0);
    if (w.points.some((p, k) => far(p, c.marks[k]) > DASH.reach + 1e-6)) fault ||= `${c.name}: a point out of its mark's reach`;
    if (Math.abs(len(w.points) - w.length) > 1e-6) fault ||= `${c.name}: its length is not that of its points`;
    for (let k = 0; k < w.points.length && !fault; k++) for (let a = 0; a < 6.283 && !fault; a += 0.05) for (const r of [0.02, 0.2, 1, 2, DASH.reach]) {
      const pts = w.points.map((q) => q.slice());
      pts[k] = [c.marks[k][0] + Math.cos(a) * r, c.marks[k][1] + Math.sin(a) * r];
      if (len(pts) < w.length - 1e-4) fault = `${c.name}: shorter by another point at its mark ${k + 1}`;
    }
  });
  const least = Math.min(...ways.map((w) => w.length)), most = Math.max(...ways.map((w) => w.length));
  check('the shortest way through each course — from its start into the reach of each mark in turn —: no point of it can be moved to make it shorter; none is as long as the marks\' own line, none shorter than the reach of ten marks allows',
    !fault && most < DASH.length - DASH.reach + 0.01 && least > DASH.length - 2 * DASH.reach * DASH.marks + DASH.reach, fault || `${r1(least)} … ${r1(most)} m: ${r2(least / DASH.pace)} … ${r2(most / DASH.pace)} s at a run, with nothing in the way`);

  // the board of scores, and the switch
  const B = BOARDS.dash, mine = board();
  check('the board of scores: a time, the lower the better; the server believes no time under what the shortest of the courses takes at a run — and little is left between the two —, nor one over the limit of a run; behind its switch, under the name of the game',
    !!B && B.order === 'asc' && B.release === 'dash' && B.max === mine.max && mine.max === DASH.limit * 1000 && B.min <= mine.min && mine.min - B.min < 500 && NAMES.dash === DASH.name,
    `the rules: ${mine.min} ms at the least; the server: ${B?.min} … ${B?.max} ms`);
  const admin = fs.readFileSync(path.join(ROOT, 'public/admin/admin.js'), 'utf8');
  check('behind the owner\'s switch `dash`, off as the game is delivered; the back office has its note, among the games', RELEASE.dash === false && /^The Dash — /.test(EXTRAS.dash?.name || '') && typeof EXTRAS.dash.load === 'function' && /dash: \['The Dash', '/.test(admin) && /GAME_SWITCHES = \[[^\]]*'dash'/.test(admin));
}

// ---------------------------------------------------------------------------------------------- the running game
const { chromium } = createRequire(import.meta.url)('playwright');
const { createServer } = await import('vite');
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5261, strictPort: false, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
await stubOutside(context);
const page = await context.newPage(), errors = [], asked = [];
page.on('console', (m) => { if (m.type() === 'error' && !/api\/|404|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errors.push(e.message));
page.on('request', (r) => asked.push(r.url()));
const OURS = /extras\/dash|games\/dash\//;
try {
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?q=low`);
  await page.waitForSelector('.card.ready', { timeout: 240000 });
  await page.mouse.click(5, 5);
  await page.fill('#mmf-name', 'Player', { timeout: 180000 });
  await page.click('.go', { timeout: 180000 });
  await page.waitForFunction(() => window.__mmf && window.__mmf.input.enabled, null, { timeout: 60000 });
  const frames = (n) => page.evaluate((n) => new Promise((res) => { const app = window.__mmf, t = app.frames + n; const tick = () => (app.frames >= t ? res() : requestAnimationFrame(tick)); tick(); }), n);
  await frames(4);
  const off = await page.evaluate(() => { const a = window.__mmf; return { group: !!a.world.scene.getObjectByName('dash'), app: !!a.dash, game: !!a.labGames?.dash, star: !!a.hud.attractions?.some((q) => q.id === 'dash'), stand: !!a.fair.stands.dash, zones: a.world.zones.length, sources: a.world.actionSources.length }; });
  check('with its switch off — as the game is delivered — nothing of it is in the world: no arch, no star on the map, no board; and nothing of it was asked for: not a byte of it is loaded', !off.group && !off.app && !off.game && !off.star && !off.stand && !asked.some((u) => OURS.test(u)), `${asked.length} requests, none for it`);

  await page.evaluate(() => import('/src/extras/index.js').then(({ loadExtras }) => loadExtras(window.__mmf, { dash: true })).then(() => window.__mmf.extrasBuilt()));
  await frames(4);
  const on = await page.evaluate(async () => {
    const a = window.__mmf, R = await import('/src/world/zones/games/dash/rules.js'), { sharedNow } = await import('/src/net/api.js'), guide = await import('/src/extras/guide.js');
    const d = a.dash, g = a.world.scene.getObjectByName('dash'), C = R.COURSES[d.n], stand = a.fair.stands.dash, star = a.hud.attractions.find((q) => q.id === 'dash'), at = stand?.board?.mesh?.position;
    let meshes = 0, arches = 0; g?.traverse((o) => { if (o.isMesh) meshes++; if (o.name === 'dash-arch') arches++; });
    return {
      group: !!g, meshes, arches, n: d.n, now: R.courseAt(sharedNow()).n, gate: [d.gate.x, d.gate.y, d.gate.z], start: C.start, ground: a.world.collision.groundAt(C.start[0], C.start[1], 1e4), name: C.name, from: C.from,
      star: star ? [star.x, star.z, star.name] : null, stand: at ? [at.x, at.y, at.z] : null, spot: [d.boardSpot.x, d.boardSpot.z], standGround: at ? a.world.collision.spawnHeight(at.x, at.z) : 0,
      lists: !!a.fair.boards.dash, slot: (a.world.sponsorSlots || []).some((q) => q.id === 'board:dash'), hook: a.dashRun() === null && !!a.labGames.dash, planks: (a.labSigns || []).length,
      butler: guide.openGames(a).find((q) => q.id === 'dash') || null, lit: [d.next.visible, d.beam.visible, d.after.visible, d.arrow.visible], zones: a.world.zones.length, sources: a.world.actionSources.length,
    };
  });
  check('switched on: an arch stands where the course of the moment starts — the one the clock everybody shares says —, on the ground there; with it four small things for the marks of a run, not shown while nobody runs: nine meshes at the most in all',
    on.group && on.arches === 1 && on.meshes <= 9 && (on.n === on.now || (on.n + 1) % 10 === on.now) && Math.hypot(on.gate[0] - on.start[0], on.gate[2] - on.start[1]) < 0.01 && Math.abs(on.gate[1] - on.ground) < 0.01 && on.lit.every((v) => !v) && on.zones === off.zones + 1 && on.sources === off.sources + 1,
    `${on.name}, ${on.from}; ${on.meshes} meshes`);
  check('the star of the map is at the arch; the butler says where it is in the course\'s own words; no plank of the forks points at an arch that moves', !!on.star && Math.hypot(on.star[0] - on.gate[0], on.star[1] - on.gate[2]) < 0.01 && on.star[2] === 'The Dash' && on.butler?.name === 'The Dash' && on.butler.where === on.from && on.planks === 0, on.butler);
  check('its board of scores stands on the plaza, on the ground one walks on there, as at every game of the fair — its four lists, a sponsor\'s panel over it; the game is one the page knows as a game with runs', !!on.stand && Math.hypot(on.stand[0] - on.spot[0], on.stand[2] - on.spot[1]) < 1.5 && Math.abs(on.stand[1] - 2.25 - on.standGround) < 0.8 && on.lists && on.slot && on.hook,
    on.stand ? `${Math.hypot(on.stand[0] - on.spot[0], on.stand[2] - on.spot[1]).toFixed(1)} m from its spot, its middle ${(on.stand[1] - on.standGround).toFixed(2)} m over the ground` : 'no stand');

  // ---- each course in its turn: where its arch stands, and what its marks stand on
  const places = await page.evaluate(async () => {
    const a = window.__mmf, R = await import('/src/world/zones/games/dash/rules.js'), d = a.dash, col = a.world.collision, data = a.world.data, out = [];
    for (let k = 0; k < R.COURSES.length; k++) {
      d.only = k; d.step();
      const C = R.COURSES[k], star = a.hud.attractions.find((q) => q.id === 'dash'), pts = [C.start, ...C.marks], hs = pts.map(([x, z]) => col.groundAt(x, z, 1e4));
      let arches = 0; a.world.scene.getObjectByName('dash').traverse((o) => { if (o.name === 'dash-arch') arches++; });
      // (a place is wet where the ground one stands on is under the water there; and taken where something stands that a robot walks into)
      const wet = pts.filter(([x, z], i) => { const w = data.waterAt(x, z); return w > -500 && hs[i] < w + 0.02; }).length;
      const taken = pts.filter(([x, z], i) => { const p = col.resolve({ x, z }, 0.38, hs[i]); return Math.hypot(p.x - x, p.z - z) > 0.05; }).length;
      out.push({ n: d.n, off: Math.hypot(d.gate.x - C.start[0], d.gate.z - C.start[1]) + Math.abs(d.gate.y - hs[0]), star: star ? Math.hypot(star.x - d.gate.x, star.z - d.gate.z) : 99, where: d.gate.where === C.from, arches, wet, taken, low: Math.min(...hs), high: Math.max(...hs) });
    }
    return out;
  });
  check('each course in its turn (`dash.only`, for the checks): one arch, where that course starts, the star of the map with it — the arch of the course before is gone', places.every((p, k) => p.n === k && p.off < 0.02 && p.star < 0.01 && p.where && p.arches === 1), places.map((p) => r2(p.off)).join(' '));
  check('every start and every mark of the ten courses is on dry ground — the deck of the pier, for the course round the big wheel —, and nothing stands on any of them', places.every((p) => p.wet === 0 && p.taken === 0) && Math.abs(places[0].high - 4.7) < 0.1,
    `from ${r1(Math.min(...places.map((p) => p.low)))} to ${r1(Math.max(...places.map((p) => p.high)))} m over the sea; ${places.reduce((s, p) => s + p.wet, 0)} wet, ${places.reduce((s, p) => s + p.taken, 0)} taken`);

  // ---- the walker: the game's own controller, in a time of its own (the clock of the page is held while it runs)
  await page.evaluate(async () => {
    const a = window.__mmf, R = await import('/src/world/zones/games/dash/rules.js'), { player, input } = a, col = a.world.collision, data = a.world.data, dt = 1 / 60, P = { x: 0, z: 0 };
    /** Is the way clear for `far` m from (x, z), the feet at y, along `yaw`? Nothing to walk into, no step too high, no water, no fall. */
    const clear = (x, z, y, yaw, far) => {
      let g = y;
      for (let d = 0.3; d <= far + 1e-6; d += 0.3) {
        const px = x - Math.sin(yaw) * d, pz = z - Math.cos(yaw) * d;
        P.x = px; P.z = pz; col.resolve(P, 0.38, g);
        if (Math.hypot(P.x - px, P.z - pz) > 0.02) return false;
        const h = col.groundAt(px, pz, g + 0.3), w = data.waterAt(px, pz);
        if (h - g > 0.6 || g - h > 2.5 || (w > -500 && h < w - 0.25)) return false;
        g = h;
      }
      return true;
    };
    const TURNS = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4];
    /** Runs course `k` through the extra, from the offer at its arch to the time it is given. `real`: its time goes to the board as a player's does. */
    window.__dashBot = (k, real = false) => {
      const d = a.dash, C = R.COURSES[k], tour = C.marks, out = { k, name: C.name }, got = [], was = a.dashDone;
      d.only = k; d.step();
      player.teleport(d.gate.x, d.gate.z, 0, d.gate.y); player.autoRun = true;
      a.interact.update(true);
      out.offer = a.interact.actions[0]?.label || '';
      let T = performance.now();
      performance.now = () => T;
      a.dashDone = (ms) => { got.push(ms); if (real) was(ms); };
      try {
        out.started = d.start();
        const h = a.rig.heading, m0 = C.marks[0], l0 = Math.hypot(m0[0] - C.start[0], m0[1] - C.start[1]);
        out.line = Math.hypot(player.pos.x - C.start[0], player.pos.z - C.start[1]);
        out.ahead = (-Math.sin(h) * (m0[0] - C.start[0]) - Math.cos(h) * (m0[1] - C.start[1])) / l0; // (1: the camera looks straight at the first mark)
        let side = 1, steps = 0, swum = 0, held = 0, dodge = 0, dodgeUntil = -1, mark = 0, from = [player.pos.x, player.pos.z];
        out.lit = []; out.ticks = 0;
        while (d.run() && steps < (R.DASH.limit + 5) * 60) {
          const run = d.run(), at = run.next, aim = tour[at], p = player.pos, want = Math.atan2(-(aim[0] - p.x), -(aim[1] - p.z)), ahead = Math.min(2.4, Math.hypot(aim[0] - p.x, aim[1] - p.z));
          let yaw = want;
          if (steps < dodgeUntil) yaw = want + dodge;
          else for (const o of TURNS) if (clear(p.x, p.z, p.y, want + o * side, ahead)) { yaw = want + o * side; if (o < 0) side = -side; break; }
          input.move.x = 0; input.move.y = 1; input.jump = steps < dodgeUntil && (steps >> 3) % 2 === 0;
          player.update(dt, yaw, true);
          T += 1000 * dt; steps++;
          d.step();
          if (steps === 2) out.lit = [d.next.visible, d.beam.visible, d.after.visible, Math.hypot(d.next.position.x - m0[0], d.next.position.z - m0[1]), a.hud.runEl.textContent];
          if (d.run() && d.run().next !== at) out.ticks++;
          if (player.swimming) swum += dt;
          // (held up — not three metres made in a second and a half —: a step to the side, and a hop)
          if (steps - mark >= 90) { if (Math.hypot(p.x - from[0], p.z - from[1]) < 3) { held++; dodge = (held % 2 ? 1.2 : -1.2); dodgeUntil = steps + 50; } mark = steps; from = [p.x, p.z]; }
        }
        Object.assign(out, { steps, swum, held, ran: steps * dt });
      } finally { delete performance.now; a.dashDone = was; input.move.y = 0; input.jump = false; }
      return Object.assign(out, { time: got[0] ?? null, calls: got.length, note: a.hud.noteEl.textContent, said: a.hud.runEl.textContent, over: !d.run() && !a.dashRun(), dark: !d.next.visible && !d.beam.visible && !d.after.visible && !d.arrow.visible, best: Number(localStorage.getItem('mmf.dash.best')) || 0 });
    };
  });
  const sent = await page.evaluate(() => { const a = window.__mmf, b = a.fair.boards.dash, was = b.submit.bind(b); window.__dashSent = []; b.submit = (name, score, ...rest) => { window.__dashSent.push([name, score]); return was(name, score, ...rest); }; return typeof a.dashDone; });
  const walks = [];
  for (let k = 0; k < COURSES.length; k++) walks.push(await page.evaluate((k) => window.__dashBot(k, k === 0), k));
  for (const w of walks) console.log(`      (${w.name}: ${w.time === null ? 'not finished' : (w.time / 1000).toFixed(2) + ' s'} — its shortest way ${(ways[w.k].length / DASH.pace).toFixed(2)} s${w.held ? `; held up ${w.held} time${w.held > 1 ? 's' : ''}` : ''})`);
  check('at each arch in turn one is offered the run, by its name; taken, one is on the line, the camera looking down the course', walks.every((w) => w.offer === `Run The Dash — ${w.name}: 250 m on foot, 10 marks` && w.started === true && w.line < 0.05 && w.ahead > 0.99), walks.find((w) => !(w.started === true && w.ahead > 0.99))?.offer || walks[0].offer);
  check('while one runs: the mark one runs to is lit — a ring on the ground, a shaft of light over it —, the one after it shown fainter; the line of the run says which mark, how far, and the time', walks.every((w) => w.lit[0] && w.lit[1] && w.lit[2] && w.lit[3] < 0.01 && /^The Dash — .+ · mark 1 of 10, \d+ m · \d+\.\d s$/.test(w.lit[4])), walks[0].lit[4]);
  const ran = (w) => w.time !== null && w.calls === 1 && w.ticks === 9 && w.over && w.dark && w.swum === 0 && new RegExp(`^The Dash: ${(w.time / 1000).toFixed(2)} s`).test(w.note) && w.said === `The Dash — ${w.name} · ${(w.time / 1000).toFixed(2)} s`;
  check('the game\'s own walker runs each of the ten courses, from the first mark to the last: nine marks told, then the time — once —, the marks put out, the run over; it never swims', walks.every(ran),
    walks.every(ran) ? walks.map((w) => (w.time / 1000).toFixed(1)).join(' ') : (({ name, time, calls, ticks, over, dark, swum, note, said }) => ({ name, time, calls, ticks, over, dark, swum, note, said }))(walks.find((w) => !ran(w))));
  const times = walks.map((w) => w.time ?? Infinity), best = Math.min(...times), worst = Math.max(...times);
  check('nobody is through a course in less than its shortest way takes at a run — the walker, who runs straight from mark to mark and round what stands in between, is never under it, and the time it is given is the time it ran; every course is run in thirty-six seconds at the most', walks.every((w) => w.time >= (ways[w.k].length / DASH.pace) * 1000 && Math.abs(w.time - w.ran * 1000) < 40) && worst <= 36_000,
    `${(best / 1000).toFixed(2)} … ${(worst / 1000).toFixed(2)} s; over its shortest way: ${walks.map((w) => ((w.time - (ways[w.k].length / DASH.pace) * 1000) / 1000).toFixed(1)).join(' ')} s`);
  check('so little is left between what the rules prove and the walker\'s best that the server keeps no time apart for the owner (no `fast`): under two seconds', BOARDS.dash.fast === undefined && best - BOARDS.dash.min < 2000 && best >= BOARDS.dash.min, `the walker's best: ${best} ms; the server believes nothing under ${BOARDS.dash.min} ms`);
  const kept = await page.evaluate(() => ({ best: Number(localStorage.getItem('mmf.dash.best')), sent: window.__dashSent }));
  check('one\'s best time is kept in the browser; a time goes to the board of scores as at every game of the fair', sent === 'function' && kept.best === best && walks[walks.length - 1].best === best && kept.sent.length === 1 && kept.sent[0][1] === walks[0].time, kept);

  // ---- what ends a run with nothing on the board
  const ends = await page.evaluate(async () => {
    const a = window.__mmf, R = await import('/src/world/zones/games/dash/rules.js'), d = a.dash, { player } = a, got = [], was = a.dashDone, out = {};
    let T = performance.now();
    performance.now = () => T;
    a.dashDone = (ms) => got.push(ms);
    const begin = (k) => { d.only = k; d.step(); player.teleport(d.gate.x, d.gate.z, 0, d.gate.y); return d.start(); };
    const tick = (s = 1 / 60) => { T += s * 1000; d.step(); };
    const state = () => ({ run: !!d.run(), note: a.hud.noteEl.textContent, lit: d.next.visible || d.beam.visible });
    try {
      out.a = begin(2); tick(); player.riding = true; tick(); out.quad = state(); // (a quad)
      a.interact.update(true); out.quadOffer = a.interact.actions.map((q) => q.label).filter((l) => /Dash/.test(l)).length; out.quadStart = d.start(); player.riding = false;
      out.b = begin(2); tick(); player.teleport(player.pos.x + 40, player.pos.z, 0); tick(); out.leap = state(); // (a leap of the robot)
      out.c = begin(2); tick(); tick(R.DASH.limit + 1); out.late = state(); // (too long)
      out.d = begin(2); tick(); a.interact.update(true); out.give = a.interact.actions[0]?.label || ''; a.interact.actions[0]?.run(); out.gave = state(); // (given up, by the action key)
      out.e = begin(2); out.twice = d.start(); d.leave();
      player.teleport(d.gate.x + 9, d.gate.z, 0); a.interact.update(true); out.away = { start: d.start(), offer: a.interact.actions.map((q) => q.label).filter((l) => /Dash/.test(l)).length };
      // (the course of the moment changes while one runs: the arch goes, the run goes on to its own marks)
      out.f = begin(2); tick(); d.only = 3; tick(); out.moved = { run: d.run()?.n, arch: d.n, lit: d.next.visible, at: Math.hypot(d.next.position.x - R.COURSES[2].marks[0][0], d.next.position.z - R.COURSES[2].marks[0][1]) }; d.leave();
    } finally { delete performance.now; a.dashDone = was; player.riding = false; }
    out.got = got.length;
    return out;
  });
  check('on foot: a run ends the moment one is on a quad, with a word and nothing on the board — and at the arch a rider is offered nothing; a leap of the robot ends it too', ends.a === true && !ends.quad.run && /On foot/.test(ends.quad.note) && !ends.quad.lit && ends.quadOffer === 0 && ends.quadStart === false && ends.b === true && !ends.leap.run && /The run is off/.test(ends.leap.note), { quad: ends.quad.note, leap: ends.leap.note });
  check('a run that lasts longer than the limit is called off; one gives a run up with the action key; no second run is begun over a run, nor away from the arch: nothing of all that reaches the board', ends.c === true && !ends.late.run && /Too long/.test(ends.late.note) && ends.d === true && ends.give === 'Give up the run' && !ends.gave.run && /Run left/.test(ends.gave.note) && ends.e === true && ends.twice === false && ends.away.start === false && ends.away.offer === 0 && ends.got === 0,
    { late: ends.late.note, give: ends.give, got: ends.got });
  check('the course of the moment changes while one runs: the arch is at the new start, the run goes on to the marks of its own course', ends.f === true && ends.moved.run === 2 && ends.moved.arch === 3 && ends.moved.lit && ends.moved.at < 0.01, ends.moved);

  // ---- in the game as it runs, frame after frame
  await page.evaluate(() => { const a = window.__mmf, b = a.fair.boards.dash, was = b.start.bind(b); window.__dashNotes = 0; b.start = () => { window.__dashNotes++; return was(); }; const d = a.dash; d.only = 0; d.step(); a.player.teleport(d.gate.x, d.gate.z, 0, d.gate.y); return d.start(); });
  await frames(4);
  const live = await page.evaluate(() => { const a = window.__mmf, d = a.dash, r = { run: !!d.run(), lab: !!a.dashRun(), busy: !!a.busyNow(), shown: a.hud.runEl.classList.contains('show'), said: a.hud.runEl.textContent, ring: d.next.visible, arrow: d.arrow.visible, notes: window.__dashNotes }; d.leave(); delete d.only; return r; });
  await frames(3);
  const after = await page.evaluate(() => { const a = window.__mmf, d = a.dash; return { run: !!d.run(), lab: !!a.dashRun(), lit: d.next.visible || d.beam.visible || d.after.visible || d.arrow.visible, notes: window.__dashNotes }; });
  check('in the game as it runs: a run is one of the games that are on (no new version is loaded under it), its line is on the screen, its mark is lit and the arrow points the way — and the board is told once that a run begins: the note without which no score counts', live.run && live.lab && live.busy && live.shown && /mark 1 of 10/.test(live.said) && live.ring && live.arrow && live.notes === 1, live);
  check('left, nothing of the run stays: no mark lit, no game on, no second note', !after.run && !after.lab && !after.lit && after.notes === 1, after);
  check('nothing complained', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await browser.close();
  await server.close();
}
done();
