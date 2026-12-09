// Checks of the arrival (src/app/Arrival.js; the owner's switch `arrival`): how the camera comes to who walks in.
// First its way, without a browser: it begins where the film's opening has its widest view, ends on the camera of
// the walk, never touches the ground, never jumps — even when the visitor turns the camera meanwhile —, passes over
// the leaves of the trees that stand in its way, and is cut short at once. Then in a browser, with the game as built on its own server: as delivered the camera goes straight
// to the robot's back; switched on as the owner does, a newcomer sees the whole oasis first, the interface steps
// aside but for a line that says how to skip, and the camera comes down behind the robot; who has been here gets
// the shorter one, and a key cuts it short.
// usage: node tools/arrival-test.mjs [--no-browser] [--q=low]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { Arrival, ARRIVAL, WIDE } from '../src/app/Arrival.js';
import { RELEASE } from '../src/app/config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split(/=(.*)/s); return [k, v ?? true]; }));
const results = [], T0 = Date.now();
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}  (${Math.round((Date.now() - T0) / 1000)} s)`); };
const TAU = Math.PI * 2, deg = (r) => (r * 180) / Math.PI;

// ---------------------------------------------------------------- the way, picture after picture
{
  // a land of hills west of a sea, a robot in a hollow of it, the camera of the walk seven metres behind it
  const floorAt = (x, z) => (x > 120 ? 0 : 18 + 14 * Math.sin(x / 37) * Math.cos(z / 45) + (x < -150 ? (-150 - x) * 0.5 : 0));
  const robot = { x: -121.8, z: -60 }, focus = { x: robot.x, y: floorAt(robot.x, robot.z) + 1.45, z: robot.z };
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 4000), look = new THREE.Vector3();
  /** The camera of the walk puts the camera behind the robot: `yaw` round it, a little over it. */
  const walk = (yaw) => { const cp = Math.cos(-0.22), sp = Math.sin(-0.22); camera.position.set(focus.x + Math.sin(yaw) * cp * 7, focus.y - sp * 7, focus.z + Math.cos(yaw) * cp * 7); camera.lookAt(focus.x, focus.y + 0.1, focus.z); };
  /** A whole arrival at thirty pictures a second: → every picture of it ({ p, q, far (from the robot), over (the ground) }), and how it ended. */
  const fly = (seconds, yawAt = () => 3.21, cutAt = -1, leavesAt = null) => {
    const a = new Arrival(camera, floorAt, leavesAt), shots = [], home = new THREE.Vector3(), homeQ = new THREE.Quaternion();
    a.begin(seconds);
    let n = 0, on = true;
    for (; n < 2000 && on; n++) {
      walk(yawAt(n / 30));
      home.copy(camera.position); homeQ.copy(camera.quaternion);
      if (n === cutAt) a.end();
      on = a.update(1 / 30, focus);
      shots.push({ p: camera.position.clone(), q: camera.quaternion.clone(), far: Math.hypot(camera.position.x - focus.x, camera.position.y - focus.y, camera.position.z - focus.z), over: camera.position.y - floorAt(camera.position.x, camera.position.z), home: home.clone(), homeQ: homeQ.clone() });
    }
    return { a, shots, n };
  };
  const steps = (shots) => shots.slice(1).map((s, k) => ({ m: s.p.distanceTo(shots[k].p), turn: deg(s.q.angleTo(shots[k].q)) }));

  const { a, shots, n } = fly(ARRIVAL.seconds), first = shots[0], last = shots[shots.length - 2], end = shots[shots.length - 1];
  camera.position.copy(first.p); camera.quaternion.copy(first.q);
  const aim = camera.getWorldDirection(look).angleTo(new THREE.Vector3(WIDE.at[0] - first.p.x, WIDE.at[1] - first.p.y, WIDE.at[2] - first.p.z).normalize());
  check('it begins where the film opens: high over the sea, south of east, looking at the heart of the oasis', first.p.distanceTo(new THREE.Vector3(...WIDE.from)) < 6 && deg(aim) < 1.5 && first.p.y > 200 && first.far > 500, { from: first.p.toArray().map(Math.round), farFromTheRobot: Math.round(first.far) });
  check('…and ends on the camera of the walk, behind the robot: the last picture of the way is all but that one, and the next one is it', last.p.distanceTo(last.home) < 0.25 && deg(last.q.angleTo(last.homeQ)) < 1.5 && end.p.distanceTo(end.home) < 1e-9 && !a.on && Math.abs(n / 30 - ARRIVAL.seconds) < 0.1,
    { lastOfTheWay: `${last.p.distanceTo(last.home).toFixed(2)} m, ${deg(last.q.angleTo(last.homeQ)).toFixed(2)}° from it`, seconds: +(n / 30).toFixed(2) });
  const st = steps(shots.slice(0, -1)), lowest = Math.min(...shots.slice(0, Math.floor(shots.length * ARRIVAL.join)).map((s) => s.over));
  check('it never jumps — no picture more than twenty metres from the one before, nor turned more than six degrees — and comes nearer the robot all the way', Math.max(...st.map((s) => s.m)) < 20 && Math.max(...st.map((s) => s.turn)) < 6 && shots.slice(0, -1).every((s, k) => k === 0 || s.far <= shots[k - 1].far + 0.05),
    { longestStep: `${Math.max(...st.map((s) => s.m)).toFixed(1)} m`, sharpestTurn: `${Math.max(...st.map((s) => s.turn)).toFixed(1)}°` });
  check('it keeps over the ground: never nearer than a few metres until it eases into the camera of the walk', lowest > 3, { lowest: `${lowest.toFixed(1)} m over the ground` });
  const round = Math.abs(a.turns * TAU + Math.atan2(first.home.z - focus.z, first.home.x - focus.x) - Math.atan2(WIDE.from[2] - WIDE.at[2], WIDE.from[0] - WIDE.at[0])) / TAU;
  check('it goes round on its way down: between a quarter of a turn and a turn and a quarter, wherever the robot looks', round >= 0.25 && round <= 1.25 && [0, 1, 2, 3, 4, 5].every((k) => { const f = fly(ARRIVAL.seconds, () => k * 1.05); const r = Math.abs(f.a.turns * TAU + Math.atan2(f.shots[0].home.z - focus.z, f.shots[0].home.x - focus.x) - Math.atan2(WIDE.from[2] - WIDE.at[2], WIDE.from[0] - WIDE.at[0])) / TAU; return r >= 0.25 && r <= 1.25; }), { turns: +round.toFixed(2) });
  // the visitor turns the camera on the way
  const turned = fly(ARRIVAL.seconds, (t) => 3.21 + (t > 2 ? Math.min(1.2, (t - 2) * 0.8) : 0)), ts = steps(turned.shots.slice(0, -1)), tl = turned.shots[turned.shots.length - 2];
  check('the visitor turns the camera meanwhile: the way bends to where it is now — no jump — and still ends on it', Math.max(...ts.map((s) => s.m)) < 20 && Math.max(...ts.map((s) => s.turn)) < 6 && tl.p.distanceTo(tl.home) < 0.3, { longestStep: `${Math.max(...ts.map((s) => s.m)).toFixed(1)} m`, end: `${tl.p.distanceTo(tl.home).toFixed(2)} m from it` });
  // trees in its way: two, their crowns where the bare way passes — and five and six metres higher than it passes
  {
    const before = shots.slice(0, Math.floor(shots.length * ARRIVAL.join)), at = [before[Math.round(shots.length * 0.66)].p, before[Math.round(shots.length * 0.54)].p];
    const trees = [[at[0].x, at[0].z, at[0].y - floorAt(at[0].x, at[0].z) + 6, 9], [at[1].x, at[1].z, at[1].y - floorAt(at[1].x, at[1].z) + 5, 8]];
    const leavesAt = (x, z) => { let top = -1e9; for (const [tx, tz, h, r] of trees) { const f = Math.hypot(x - tx, z - tz) / r; if (f < 1) top = Math.max(top, floorAt(tx, tz) + h * (1 - f * f)); } return top; };
    const into = (list) => Math.max(...list.slice(0, Math.floor(list.length * ARRIVAL.join)).map((q) => leavesAt(q.p.x, q.p.z) - q.p.y)); // (how deep in the leaves it goes, at the worst, before it eases into the camera of the walk)
    const wood = fly(ARRIVAL.seconds, undefined, -1, leavesAt), ws = steps(wood.shots.slice(0, -1)), wl = wood.shots[wood.shots.length - 2];
    check('…and over the leaves: where the bare way would go metres into the crowns of two trees, it is lifted over them — never into one —, without a jolt, and still ends on the camera of the walk',
      into(shots) > 4 && into(wood.shots) < 0.5 && Math.max(...ws.map((q) => q.m)) < 20 && Math.max(...ws.map((q) => q.turn)) < 6 && wl.p.distanceTo(wl.home) < 0.3,
      { bare: `${into(shots).toFixed(1)} m into the leaves`, lifted: `${into(wood.shots).toFixed(1)} m`, longestStep: `${Math.max(...ws.map((q) => q.m)).toFixed(1)} m`, sharpestTurn: `${Math.max(...ws.map((q) => q.turn)).toFixed(1)}°` });
  }
  const again = fly(ARRIVAL.again), cut = fly(ARRIVAL.seconds, undefined, 45);
  check('who has been here gets a shorter one; cut short, it is over at once, the camera is left to the walk — and where the way last had it is kept, to ease home from', ARRIVAL.again < ARRIVAL.seconds - 1 && Math.abs(again.n / 30 - ARRIVAL.again) < 0.1 && cut.n === 46 && !cut.a.on && cut.shots[45].p.distanceTo(cut.shots[45].home) < 1e-9 && cut.shots[44].far > 100
    && cut.a.shown && cut.a.lastAt.distanceTo(cut.shots[44].p) < 1e-9 && cut.a.lastQuat.angleTo(cut.shots[44].q) < 1e-9, { again: +(again.n / 30).toFixed(2), cutAfter: `${cut.n} pictures` });
  check('as the game is delivered the switch is off', RELEASE.arrival === false);
}

// ---------------------------------------------------------------- in a browser, with the game as built on its own server
if (!opt['no-browser']) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const { build } = await import('vite');
  const { stubOutside } = await import('./lib/outside.mjs');
  const { freePort } = await import('./lib/net.mjs');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms = 20000, every = 100) => { for (const end = Date.now() + ms; ;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(every); } };
  const KEY = 'arrival-test-key';
  await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } }); // (__TEST__: the game leaves window.__mmf on the page)
  const PORT = await freePort(), store = path.join(ROOT, 'tools/preview/arrival-test-store.json');
  fs.mkdirSync(path.dirname(store), { recursive: true });
  fs.rmSync(store, { force: true });
  const server = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ADMIN_KEY: KEY, SCORES_FILE: store, FREE_ROOMS: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let serverLog = '';
  server.stdout.on('data', (d) => { serverLog += d; });
  server.stderr.on('data', (d) => { serverLog += d; });
  for (let i = 0; i < 300; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/healthz`)).ok) break; } catch { /* not up yet */ } await sleep(100); }
  const release = (set) => fetch(`http://127.0.0.1:${PORT}/api/release`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}` }, body: JSON.stringify({ set }) }); // (what the page /admin does)
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const errors = [];
  /** A page of the game, up to its door: `context` — a new browser, or one that has been here (`more`: what the address says besides). */
  const open = async (context, who, more = '') => {
    const page = await context.newPage();
    page.on('console', (m) => { if (m.type() === 'error' && !/api\/|404|Failed to load resource/.test(m.text())) errors.push(`[${who}] ${m.text().slice(0, 300)}`); });
    page.on('pageerror', (e) => errors.push(`[${who}] ${e.message}`));
    await page.goto(`http://127.0.0.1:${PORT}/?q=${opt.q || 'low'}&room=arrival${more}`);
    return page;
  };
  /** …and through it, as a newcomer: the card is filled in. */
  const walkIn = async (page, name) => {
    await page.waitForSelector('.card.ready', { timeout: 300000 });
    await page.mouse.click(5, 5); // (the story told as the page opens is cut short)
    await page.fill('#mmf-name', name, { timeout: 180000 });
    await page.click('.go');
  };
  /** What the page says of its camera, picture after picture, from the moment the visitor is in: watched in the page itself. */
  const watch = (page) => page.evaluate(() => new Promise((res) => {
    const seen = { on: false, highest: 0, farthest: 0, arriving: false, hint: '', hintShown: false, hudHidden: false, seconds: 0, T: 0, inAt: 0 }, t0 = performance.now();
    const tick = () => {
      const m = window.__mmf;
      if (m && m.input && m.input.enabled && m.player) {
        const c = m.engine.camera.position, p = m.player.pos, far = Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z), root = document.querySelector('#ui') || document.body, hint = document.querySelector('.arrive-hint');
        if (!seen.inAt) seen.inAt = performance.now();
        seen.highest = Math.max(seen.highest, c.y);
        if (m.arrival.on) { seen.on = true; seen.T = m.arrival.T; seen.farthest = Math.max(seen.farthest, far); seen.arriving = seen.arriving || root.classList.contains('arriving'); seen.hudHidden = seen.hudHidden || getComputedStyle(document.querySelector('.hud')).opacity < 0.5; if (hint) { seen.hint = hint.textContent; seen.hintShown = seen.hintShown || getComputedStyle(hint).opacity > 0.5; } }
        // (over: the camera is the walk's, and has been for a moment — or twenty seconds went by)
        const home = !m.arrival.on && far < 12;
        seen.homeFor = home ? (seen.homeFor || 0) + 1 : 0;
        if (seen.homeFor > 8 || performance.now() - seen.inAt > 40000) { res({ ...seen, far: +far.toFixed(1), seconds: +((performance.now() - seen.inAt) / 1000).toFixed(1), arrivingAfter: root.classList.contains('arriving'), hud: +getComputedStyle(document.querySelector('.hud')).opacity }); return; }
      } else if (performance.now() - t0 > 300000) { res({ ...seen, timeout: true }); return; }
      requestAnimationFrame(tick);
    };
    tick();
  }));
  try {
    // as delivered
    const one = await browser.newContext({ viewport: { width: 720, height: 420 }, deviceScaleFactor: 1 });
    await stubOutside(one);
    let page = await open(one, 'as delivered'), seen = watch(page);
    await walkIn(page, 'Ada');
    let s = await seen;
    check('as the game is delivered, the camera goes straight to the robot\'s back: nothing of the arrival, the interface there', !s.on && !s.arriving && s.highest < 120 && s.far < 12 && s.hud > 0.5 && !s.timeout, { highest: Math.round(s.highest), far: s.far, seconds: s.seconds });
    await page.close();
    // switched on, as the owner does on /admin: a newcomer
    const set = await release({ arrival: true });
    const two = await browser.newContext({ viewport: { width: 720, height: 420 }, deviceScaleFactor: 1 });
    await stubOutside(two);
    page = await open(two, 'a newcomer'); seen = watch(page);
    await walkIn(page, 'Bea');
    s = await seen;
    check('switched on by the owner, a newcomer sees the whole oasis first — the camera high over the sea, half a kilometre from the robot —, the interface steps aside but for a line that says how to skip', set.status === 200 && s.on && s.highest > 150 && s.farthest > 400 && s.arriving && s.hudHidden && s.hint === 'Any key to skip' && s.hintShown && Math.abs(s.T - ARRIVAL.seconds) < 1e-9,
      { highest: Math.round(s.highest), farthest: Math.round(s.farthest), hint: s.hint, hintShown: s.hintShown, hudHidden: s.hudHidden });
    check('…and the camera comes down behind the robot: the way over, it is the camera of the walk, the interface back', !s.timeout && s.far < 12 && !s.arrivingAfter && s.hud > 0.5 && s.seconds >= ARRIVAL.seconds - 0.5, { far: s.far, seconds: s.seconds, hud: s.hud });
    await page.close();
    // who has been here: the shorter one — and a key cuts it short
    // (?back: on the pages the tools build, the card is skipped only when the address says so — src/main.js, `returning`)
    page = await open(two, 'back again', '&back');
    const cut = page.evaluate(() => new Promise((res) => {
      const t0 = performance.now(); let onAt = 0, pressed = 0;
      const tick = () => {
        const m = window.__mmf;
        if (m && m.arrival && m.arrival.on && !onAt) { onAt = performance.now(); res.T = m.arrival.T; }
        if (onAt && !pressed && m.arrival.progress > 0.15) { pressed = performance.now(); res.at = m.arrival.progress; res.farThen = Math.hypot(m.engine.camera.position.x - m.player.pos.x, m.engine.camera.position.z - m.player.pos.z); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ', key: 'q', bubbles: true })); }
        if (pressed) {
          const c = m.engine.camera.position, p = m.player.pos, far = Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z);
          // (the first picture after the key: the way is over — and the camera is still out there; then it comes home, nearer at every picture)
          if (!m.arrival.on) { if (res.farNext === undefined) { res.farNext = far; res.worse = 0; res.last = far; } else { if (far > res.last + 0.5) res.worse++; res.last = far; } }
          if (!m.arrival.on && far < 12) { res({ T: res.T, at: +res.at.toFixed(2), farThen: Math.round(res.farThen), farNext: Math.round(res.farNext), worse: res.worse, far: +far.toFixed(1), after: +((performance.now() - pressed) / 1000).toFixed(1), arriving: (document.querySelector('#ui') || document.body).classList.contains('arriving') }); return; }
        }
        if (performance.now() - t0 > 300000) { res({ timeout: true, onAt, pressed }); return; }
        requestAnimationFrame(tick);
      };
      tick();
    }));
    const c = await cut;
    check('who has been here gets the shorter one, straight from the door — and a key cuts it short: the camera eases home from where it was — it is not thrown there —, and is behind the robot a moment later', !c.timeout && Math.abs(c.T - ARRIVAL.again) < 1e-9 && c.farThen > 60 && c.farNext > c.farThen * 0.5 && c.worse === 0 && c.far < 12 && c.after < 12 && !c.arriving, c);
    check('nothing complained in any page', errors.length === 0, [...new Set(errors)].slice(0, 4).join(' | '));
  } catch (err) {
    check('the checks ran to their end', false, err.message);
    if (serverLog) console.log(serverLog.slice(-600));
  } finally {
    await browser.close();
    try { server.kill(); } catch { /* gone */ }
    fs.rmSync(store, { force: true });
  }
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
