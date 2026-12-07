// Checks of what the others see of somebody who fishes (src/extras/fish.js: `others`), with two browsers in one room
// of the game as built: the site is built, the game's own server started (rooms, relay), and Alice and Bob walk
// onto the pier. Switched on as the owner does, Alice casts a line and a bot holds it: Bob sees her rod in her
// hand, her float on the sea where she threw it, the fight, then what she holds up — its model, over her head —,
// and is told when it is worth telling. She walks away, and nothing of it is left on Bob's page; she casts again,
// her page goes without a word, and nothing is left either.
// usage: node tools/fish-two-test.mjs [--q=low] [--shots=<folder>]   (--shots: a picture of what Bob sees)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';
import { freePort } from './lib/net.mjs';
import { PIER, pierToWorld } from '../src/world/layout/layout.js';
import { SPECIES } from '../src/world/zones/games/fish/species.js';
import { cast } from '../src/world/zones/games/fish/rules.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split(/=(.*)/s); return [k, v ?? true]; }));
const SHOTS = opt.shots ? path.resolve(String(opt.shots)) : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const [W, H] = SHOTS ? [960, 540] : [720, 420]; // (a small page draws faster: two browsers share this machine)
const results = [], T0 = Date.now();
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}  (${Math.round((Date.now() - T0) / 1000)} s)`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 20000, every = 120) => { for (const end = Date.now() + ms; ;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(every); } };
const KEY = 'fish-test-key', KIND = 2; // (the kind of what a fisher tells, on the wire: see src/extras/fish.js)

// (a cast worth telling the others of — an epic one, or one in a coat —, and soon bitten: its seed is looked for)
let SEED = 0;
for (let s = 1; s < 200000 && !SEED; s++) { const c = cast(s, 'deep', 0); if (c.wait < 4 && c.catch.coat && SPECIES[c.catch.n].kind !== 'thing') SEED = s; }
const WANT = cast(SEED, 'deep', 0).catch;

await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } }); // (__TEST__: the game leaves window.__mmf on the page)
const PORT = await freePort(), store = path.join(ROOT, 'tools/preview/fish-test-store.json');
fs.mkdirSync(path.dirname(store), { recursive: true });
fs.rmSync(store, { force: true });
const server = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ADMIN_KEY: KEY, SCORES_FILE: store, FREE_ROOMS: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
for (let i = 0; i < 300; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/healthz`)).ok) break; } catch { /* not up yet */ } await sleep(100); }
const release = (set) => fetch(`http://127.0.0.1:${PORT}/api/release`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}` }, body: JSON.stringify({ set }) }); // (what the page /admin does)
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling'] });
const errors = [];

async function visitor(name, swatch) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await stubOutside(context);
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/api\/|404|Failed to load resource/.test(m.text())) errors.push(`[${name}] ${m.text().slice(0, 300)}`); });
  page.on('pageerror', (e) => errors.push(`[${name}] ${e.message}`));
  await page.goto(`http://127.0.0.1:${PORT}/?q=${opt.q || 'low'}&room=anglers`);
  await page.waitForSelector('.card.ready', { timeout: 300000 });
  await page.mouse.click(5, 5); // (the story told as the page opens is cut short)
  await page.fill('#mmf-name', name, { timeout: 180000 });
  await page.click(`.swatches button:nth-child(${swatch})`);
  await page.click('.go');
  await page.waitForFunction(() => window.__mmf && window.__mmf.input.enabled, null, { timeout: 120000 });
  return { name, page, context };
}
const put = (v, x, z, yaw = 0) => v.page.evaluate(([x, z, yaw]) => { const a = window.__mmf; a.player.teleport(x, z, yaw); a.player.grounded = true; a.rig.snap(a.player.pos, yaw + Math.PI); }, [x, z, yaw]);
const id = (v) => v.page.evaluate(() => (window.__mmf.presence && window.__mmf.presence.id) || 0);
const knows = (v, who) => v.page.evaluate((who) => { const p = window.__mmf.presence; return p.mode === 'online' && p.peers.has(who); }, who);
/** Does `v` see visitor `who` within a metre of (x, z)? (what the relay has handed on) */
const seesAt = (v, who, x, z) => until(() => v.page.evaluate(([who, x, z]) => { const q = window.__mmf.presence.peers.get(who); return !!q && q.visible && Math.hypot(q.x - x, q.z - z) < 1; }, [who, x, z]), 30000);
/** What Bob's page draws of the fisher `who`: null while there is nothing. */
const drawn = (v, who) => v.page.evaluate((who) => {
  const a = window.__mmf, o = a.fishing && a.fishing.others.get(who), root = a.avatars.items.get(who)?.character?.root;
  if (!o || !root) return null;
  const g = o.gear, V = g.at.constructor, feet = root.getWorldPosition(new V()), up = g.catch ? g.catch.spin.getWorldPosition(new V()) : null;
  let meshes = 0;
  if (g.catch) g.catch.spin.traverse((m) => { if (m.isMesh) meshes++; });
  window.__gear = g;
  return { state: o.state, held: o.held, rod: !!g.rod && g.rod.parent === root, level: g.level, float: g.float.visible && g.line.visible, at: [g.at.x, g.at.y, g.at.z].map((n) => +n.toFixed(2)), meshes,
    over: up ? { aside: +Math.hypot(up.x - feet.x, up.z - feet.z).toFixed(2), high: +(up.y - feet.y).toFixed(2) } : null, note: document.querySelector('.hud .note')?.textContent || '' };
}, who);

try {
  const [alice, bob] = await Promise.all([visitor('Alice', 2), visitor('Bob', 3)]);
  const both = await until(async () => { const [a, b] = [await id(alice), await id(bob)]; return a && b && a !== b && await knows(alice, b) && await knows(bob, a) ? [a, b] : null; }, 60000);
  check('Alice and Bob are in one room of the game as built, through its relay', !!both, both ? `visitors ${both[0]} and ${both[1]}` : 'timeout');
  const A = both[0];
  const set = await release({ fish: true });
  const on = await until(async () => (await alice.page.evaluate(() => !!window.__mmf.fishing)) && (await bob.page.evaluate(() => !!window.__mmf.fishing)), 90000);
  check('switched on by the owner, both have the fishing at once — no refresh', set.status === 200 && !!on);

  // Alice at the rail of the far end of the pier, looking out to sea; Bob a few steps to her side, looking at her
  const head = pierToWorld(PIER.length - 1.4, 3), side = pierToWorld(PIER.length - 5, 7.5), yaw = Math.PI / 2 - PIER.heading;
  await put(alice, head[0], head[1], yaw);
  await put(bob, side[0], side[1], Math.atan2(head[0] - side[0], head[1] - side[1]));
  const met = (await seesAt(bob, A, head[0], head[1])) && (await seesAt(alice, both[1], side[0], side[1]));
  check('they stand at the end of the pier, and each sees the other there', !!met);

  // (what Bob's page tells him is kept: a note lasts a few seconds)
  await bob.page.evaluate(() => { const hud = window.__mmf.hud, note = hud.note.bind(hud); window.__notes = []; hud.note = (text, ms) => { window.__notes.push(String(text)); return note(text, ms); }; });
  // Alice casts: a bot holds her line until the catch is landed — then she holds it up as anybody would
  const began = await alice.page.evaluate(([seed, KIND]) => {
    const a = window.__mmf, f = a.fishing, p = a.presence, send = p.sendThing.bind(p);
    window.__sent = [];
    p.sendThing = (kind, run, d) => { window.__sent.push([performance.now(), kind, run, d.length]); return send(kind, run, d); };
    f.wipe(); f.seeds.length = 0; f.seeds.push(seed);
    const run = f.start();
    if (!run) return null;
    window.__log = [];
    run.auto = true;
    const step = run.step;
    run.step = (dt, pl, control) => { step(dt, pl, control); if (run.state === 'show') run.auto = false; if (window.__log[window.__log.length - 1] !== run.state) window.__log.push(run.state); };
    return { spot: [run.spot.x, run.spot.y, run.spot.z], water: run.spot.water, rod: f.view.shown.size };
  }, [SEED, KIND]);
  check('Alice casts a line from the pier', !!began && began.water === 'deep', began);

  // (the float is told while it flies, too: it is looked for where it lands)
  let last = null;
  const waiting = await until(async () => { const d = (last = await drawn(bob, A)); return d && d.state === 1 && d.float && d.rod && Math.hypot(d.at[0] - began.spot[0], d.at[2] - began.spot[2]) < 0.6 && Math.abs(d.at[1] - began.spot[1]) < 0.4 ? d : null; }, 30000, 60);
  check('Bob sees her rod in her hand, and her float on the sea where she threw it', !!waiting && waiting.level === 0, waiting || last || 'nothing drawn');
  const fighting = await until(async () => { const d = await drawn(bob, A); return d && (d.state === 2 || d.state === 3) ? d : null; }, 90000, 60);
  check('…then the fight: the float runs about, the line taut', !!fighting && (fighting.state === 3 || fighting.float), fighting ? { state: fighting.state, at: fighting.at } : 'not seen');
  const key = `${WANT.n}:${WANT.cm}:${['', 'gold', 'atomic'].indexOf(WANT.coat)}`;
  const holding = await until(async () => { const d = await drawn(bob, A); return d && d.state === 3 && d.meshes > 0 ? d : null; }, 120000, 60);
  if (SHOTS && holding) {
    await bob.page.addStyleTag({ content: '.hud .note{visibility:hidden}' }); // (what the camera says of itself is not what the picture is of)
    await bob.page.evaluate(([head, yaw]) => { const eye = [head[0] + Math.sin(yaw) * 5.5 + Math.cos(yaw) * 2.6, head[1] + Math.cos(yaw) * 5.5 - Math.sin(yaw) * 2.6]; window.__mmf.setCam(eye[0], 7.4, eye[1], (Math.atan2(-(head[0] - eye[0]), -(head[1] - eye[1])) * 180) / Math.PI, -8); }, [head, yaw]);
    await sleep(700);
    await bob.page.screenshot({ path: path.join(SHOTS, 'fish-two.png') });
    await bob.page.evaluate(() => window.__mmf.input.emit('camera'));
  }
  check(`…then what she landed — ${WANT.coat ? `${WANT.coat} ` : ''}${SPECIES[WANT.n].name}, ${WANT.cm} cm —: its model, held up over her head, the line reeled in`,
    !!holding && holding.held === key && !holding.float && holding.over.aside < 1 && holding.over.high > 2, holding ? { held: holding.held, want: key, meshes: holding.meshes, over: holding.over } : 'not seen');
  const told = await bob.page.evaluate(() => window.__notes.filter((t) => /landed/.test(t)));
  check('…and he is told, for it is worth telling', told.length === 1 && told[0].startsWith('Alice landed') && told[0].includes(SPECIES[WANT.n].name), told.join(' | ') || 'no note');

  // she walks away
  const sent = await alice.page.evaluate(() => { const f = window.__mmf.fishing, s = window.__sent.slice(), log = window.__log.slice(), won = f.run() ? f.run().won : 0; f.leave(); return { n: s.length, kinds: [...new Set(s.map((e) => e[1]))], numbers: [...new Set(s.map((e) => e[3]))], seconds: s.length ? (s[s.length - 1][0] - s[0][0]) / 1000 : 0, log, won, last: window.__sent[window.__sent.length - 1][2] }; });
  check('what she told the others is little: a few numbers, twice a second or so — far under what the relay takes from one visitor',
    sent.n > 4 && sent.kinds.join() === String(KIND) && sent.numbers.join() === '7' && sent.n / Math.max(1, sent.seconds) < 4 && sent.last === 0 && sent.won === 1, { messages: sent.n, seconds: +sent.seconds.toFixed(1), states: sent.log.join(' → ') });
  const left = await until(() => bob.page.evaluate((who) => { const a = window.__mmf, g = window.__gear; return !a.fishing.others.has(who) && !!g && !g.float.parent && !g.line.parent && (!g.rod || !g.rod.parent) && !g.catch && a.fishing.view.shown.size === 0; }, A), 15000);
  check('she walks away: nothing of it is left on Bob\'s page — no rod, no float, no line, no catch', !!left);

  // she casts again, and her page goes without a word
  await alice.page.evaluate(() => { window.__mmf.fishing.start(); });
  const again = await until(async () => { const d = await drawn(bob, A); return d && d.state === 1 && d.float ? d : null; }, 60000);
  await alice.context.close();
  const gone = await until(() => bob.page.evaluate((who) => { const a = window.__mmf, g = window.__gear; return !a.fishing.others.has(who) && !!g && !g.float.parent && a.fishing.view.shown.size === 0; }, A), 30000);
  check('she casts again and her page goes without a word: nothing is left either', !!again && !!gone, { seenAgain: !!again, gone: !!gone });
  check('nothing complained in any browser', errors.length === 0, [...new Set(errors)].slice(0, 4).join(' | '));
} catch (err) {
  check('the checks ran to their end', false, err.message);
  if (serverLog) console.log(serverLog.slice(-600));
} finally {
  await browser.close();
  try { server.kill(); } catch { /* gone */ }
  fs.rmSync(store, { force: true });
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
