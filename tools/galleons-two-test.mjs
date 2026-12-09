// Checks of the galleons (src/extras/galleons.js) with two browsers in one room of the game as built: the site is
// built, the game's own server started (rooms, relay), and Alice and Bob walk to the far end of the pier. As
// delivered there is no ship. Switched on as the owner does: four galleons lie at anchor out at sea and two sail a
// round of it — in the same place on both pages, with water under them all the way. Alice takes the helm of one at
// its board on the pier — she is aboard at once, two hundred metres out —: Bob, who stayed on the pier, sees her
// ship weigh anchor and sail (the relay hands a great ship's word on that far); he takes another. She lays her guns
// on him and fires: the balls fly on both pages, his hull gives way on his own page, and she is told; he goes down,
// and is back on the pier. She fires on one of the fleet, which fires back. She leaves her ship: it lies at anchor
// again, and she stands on the pier. And she is not only at the helm: she leaves the wheel and walks her decks —
// down to the waist, up on the forecastle —, climbs the shrouds of the main mast to the top and to the nest, comes
// down and takes the wheel again; Bob sees her robot where it is on board.
// usage: node tools/galleons-two-test.mjs [--q=low] [--shots=<folder>]   (--shots: pictures of what each sees)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';
import { freePort } from './lib/net.mjs';
import { PIER } from '../src/world/layout/layout.js';
import { SHIP, FLEET, BERTHS, KIND, SEA, REEFS, fleetWay } from '../src/world/zones/games/galleons/rules.js';
import { GALLEON, CLIMB } from '../src/world/zones/games/galleons/plan.js';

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
const KEY = 'galleons-test-key';

await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } }); // (__TEST__: the game leaves window.__mmf on the page)
const PORT = await freePort(), store = path.join(ROOT, 'tools/preview/galleons-test-store.json');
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
  await context.addInitScript(() => { try { for (const k of ['mmf.run', 'mmf.follow']) if (localStorage.getItem(k) === null) localStorage.setItem(k, '0'); } catch { /* no storage */ } }); // (the camera stays where the checks turn it)
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/api\/|404|Failed to load resource/.test(m.text())) errors.push(`[${name}] ${m.text().slice(0, 300)}`); });
  page.on('pageerror', (e) => errors.push(`[${name}] ${e.message}`));
  await page.goto(`http://127.0.0.1:${PORT}/?q=${opt.q || 'low'}&room=fleet`);
  await page.waitForSelector('.card.ready', { timeout: 300000 });
  await page.mouse.click(5, 5); // (the story told as the page opens is cut short)
  await page.fill('#mmf-name', name, { timeout: 180000 });
  await page.click(`.swatches button:nth-child(${swatch})`);
  await page.click('.go');
  await page.waitForFunction(() => window.__mmf && window.__mmf.input.enabled, null, { timeout: 120000 });
  return { name, page, context };
}
const put = (v, x, z, yaw = 0, y = null) => v.page.evaluate(([x, z, yaw, y]) => { const a = window.__mmf; a.player.teleport(x, z, yaw, y); a.player.grounded = true; a.rig.snap(a.player.pos, yaw + Math.PI); }, [x, z, yaw, y]);
/** What a visitor's own browser says of the galleons. */
const state = (v) => v.page.evaluate(() => {
  const a = window.__mmf, g = a.galleons, p = a.player, m = g && g.mine();
  return { id: (a.presence && a.presence.id) || 0, built: !!g, ships: g ? [...g.view.ships.keys()].sort() : [], berths: g ? g.berth.map((b) => !!b.ship) : [], fleet: g ? g.fleet.map((f) => (f.ship ? [+f.ship.x.toFixed(1), +f.ship.z.toFixed(1), Math.round(f.hull), f.downAt ? 1 : 0] : [0, 0, 0, 1])) : [],
    mine: m ? { x: +m.s.x.toFixed(1), z: +m.s.z.toFixed(1), heading: +m.s.heading.toFixed(2), v: +m.s.v.toFixed(1), sails: m.s.sails, hull: Math.round(m.s.hull), sunk: m.sunk, down: !!m.down, berth: m.b.k, by: m.by, mode: m.mode, at: m.at ? [m.at.x, m.at.y, m.at.z].map((n) => +n.toFixed(2)) : null, climb: m.climb ? +m.climb.s.toFixed(2) : null, bob: +m.ship.group.position.y.toFixed(2) } : null,
    others: g ? [...g.others].map(([id, o]) => ({ id, x: +o.ship.x.toFixed(1), z: +o.ship.z.toFixed(1), hull: +o.ship.hull.toFixed(2), down: o.ship.down >= 0, berth: o.state.berth })) : [],
    balls: g ? g.view.balls.length : 0, theirs: g ? g.view.balls.filter((b) => !b.mine).length : 0, panel: !!document.querySelector('.ships.on'), run: document.querySelector('.hud .run')?.textContent || '', driver: !!p.driver, dead: !!p.dead,
    pos: [p.pos.x, p.pos.y, p.pos.z].map((n) => +n.toFixed(2)), notes: window.__notes ? window.__notes.slice() : [], sent: window.__sent ? window.__sent.length : 0, now: Date.now(), fleetT: g ? g.fleetT : 0 };
});
/** The action keys, where one stands: what they offer (the first thing — or, with `like`, the first whose words match) — and, with `go`, done. */
const action = (v, go = false, like = '') => v.page.evaluate(([go, like]) => { const a = window.__mmf, re = like ? new RegExp(like, 'i') : null; for (const src of a.world.actionSources) { const o = src(a.player); if (o && (!re || re.test(o.label))) { if (go) o.run(); return o.label; } } return ''; }, [go, like]);
/** Everything the two action keys offer where one stands, in their order. */
const offers = (v) => v.page.evaluate(() => { const a = window.__mmf, out = []; for (const src of a.world.actionSources) { const o = src(a.player); if (o) out.push(o.label); } return out.slice(0, 2); });
/** Where the captain `id` is on board, as that page shows it: its robot, in the frame of its ship as drawn there. */
const crewSeen = (v, id) => v.page.evaluate((id) => { const a = window.__mmf, o = a.galleons.others.get(id), peer = a.presence.peers.get(id); if (!o || !peer) return null; const s = o.ship, dx = peer.x - s.x, dz = peer.z - s.z, sn = Math.sin(s.heading), cs = Math.cos(s.heading); return [cs * dx - sn * dz, peer.y - s.group.position.y, sn * dx + cs * dz].map((n) => +n.toFixed(2)); }, id);
/** From now on, on that page: what it sends of the galleons is counted, and what it is told is kept. */
const listen = (v) => v.page.evaluate((KIND) => {
  const a = window.__mmf, p = a.presence, send = p.sendThing.bind(p), note = a.hud.note.bind(a.hud);
  window.__sent = []; window.__notes = [];
  p.sendThing = (kind, run, d) => { if (kind === KIND) window.__sent.push([performance.now(), run & 15]); return send(kind, run, d); };
  a.hud.note = (text, ms) => { window.__notes.push(String(text)); return note(text, ms); };
}, KIND);
/** The captain of that page looks at a place on the sea, from its ship: the guns of that side are laid for it. */
const lookAt = (v, x, z) => v.page.evaluate(([x, z]) => {
  const a = window.__mmf, m = a.galleons.mine(), d = Math.hypot(x - m.s.x, z - m.s.z), dist = 44 * Math.max(0.55, Math.min(1.8, a.rig.distance / 7));
  // (the pitch at which the middle of the picture meets the sea that far from the ship)
  let lo = -1.1, hi = -0.06;
  for (let k = 0; k < 30; k++) { const p = (lo + hi) / 2, far = 7.5 / Math.tan(-p) - dist * Math.cos(p); if (far < d) lo = p; else hi = p; }
  a.rig.yaw = Math.atan2(x - m.s.x, z - m.s.z) + Math.PI; a.rig.pitch = (lo + hi) / 2;
}, [x, z]);
const frames = (v, n) => v.page.evaluate((n) => new Promise((res) => { const app = window.__mmf, t = app.frames + n; const tick = () => (app.frames >= t ? res() : requestAnimationFrame(tick)); tick(); }), n);

try {
  const [alice, bob] = await Promise.all([visitor('Alice', 2), visitor('Bob', 3)]);
  const knows = (v, id) => v.page.evaluate((id) => { const p = window.__mmf.presence; return p.mode === 'online' && p.peers.has(id); }, id);
  const both = await until(async () => { const [a, b] = [await state(alice).catch(() => ({})), await state(bob).catch(() => ({}))]; const ia = await alice.page.evaluate(() => window.__mmf.presence.id || 0), ib = await bob.page.evaluate(() => window.__mmf.presence.id || 0); return ia && ib && ia !== ib && await knows(alice, ib) && await knows(bob, ia) ? [ia, ib] : null; }, 60000);
  check('Alice and Bob are in one room of the game as built, through its relay', !!both, both ? `visitors ${both[0]} and ${both[1]}` : 'timeout');
  // (where one stands to ask for a ship: a step before its board, on the deck side)
  const A = both[0], B = both[1], quay = (k) => [BERTHS[k].quay[0] - Math.cos(PIER.heading) * 1.3, BERTHS[k].quay[1] - Math.sin(PIER.heading) * 1.3];
  await put(alice, quay(0)[0], quay(0)[1], 0, PIER.deckY);
  await put(bob, quay(1)[0], quay(1)[1], 0, PIER.deckY); // (the relay hands a great ship's word on far — THING_FAR, server/protocol.js: from the pier Bob hears of all that happens out at sea)
  const off = await alice.page.evaluate(() => ({ built: !!window.__mmf.galleons, group: !!window.__mmf.world.scene.getObjectByName('galleons') })), offer0 = await action(alice);
  check('as the game is delivered there is no ship out at sea, and nothing to ask on the pier', !off.built && !off.group && !/helm/i.test(offer0), { offer: offer0 });

  // ---------------------------------------------------------------- switched on, as the owner does on /admin
  const set = await release({ lava: true, stones: true, galleons: true });
  const on = await until(async () => (await alice.page.evaluate(() => !!window.__mmf.galleons)) && (await bob.page.evaluate(() => !!window.__mmf.galleons)), 90000);
  await sleep(1500);
  let a = await state(alice), b = await state(bob);
  // (each page is asked where the fleet was at the last picture it drew, and for which moment of the clock they share:
  // what the ships sailed between the two moments is taken off — however slowly the pages draw)
  const fleetApart = Math.max(...a.fleet.map((f, k) => Math.hypot(f[0] - b.fleet[k][0], f[1] - b.fleet[k][1]) - Math.abs(a.fleetT - b.fleetT) * FLEET.speed));
  check('switched on by the owner, four galleons lie at anchor out at sea in every browser, and two more sail a round of it — where the clock says: in the same place on both pages', set.status === 200 && !!on && a.berths.join() === 'true,true,true,true' && b.berths.join() === 'true,true,true,true' && a.ships.join() === 'berth0,berth1,berth2,berth3,fleet0,fleet1' && fleetApart < 3, { ships: a.ships, fleet: a.fleet, apart: +fleetApart.toFixed(1) });
  // (in the world as it is: water under every hull, at the berths and all along the fleet's round)
  const way = fleetWay(), pts = [];
  for (let s = 0; s < way.length; s += 3) pts.push(way.at(s));
  const dry = await alice.page.evaluate(([pts, berths]) => { const g = window.__mmf.galleons, bad = []; const pointsOf = (x, z, h) => { const s = Math.sin(h), c = Math.cos(h), L = 12, Bm = 3.4; return [[x, z], [x + s * L, z + c * L], [x - s * L, z - c * L], [x + c * Bm, z - s * Bm], [x - c * Bm, z + s * Bm]]; }; for (const [x, z, h] of pts) if (!pointsOf(x, z, h).every(([px, pz]) => g.free(px, pz))) bad.push(`the round at ${Math.round(x)}, ${Math.round(z)}`); for (const b of berths) if (!pointsOf(b.x, b.z, b.heading).every(([px, pz]) => g.free(px, pz))) bad.push(`berth ${b.k}`); return bad; }, [pts, BERTHS]);
  // (their sea goes a hundred metres beyond the edge of the map of the world: there is water for a hull out there, in the
  // world as it is — and none on a reef)
  const beyond = await alice.page.evaluate(([sea, reefs]) => { const g = window.__mmf.galleons, wet = []; for (let x = 520; x <= sea.x[1] - 14; x += 18) for (let z = sea.z[0] + 14; z <= sea.z[1] - 14; z += 28) if (!reefs.some(([rx, rz, r]) => Math.hypot(x - rx, z - rz) < r + 14)) wet.push(g.free(x, z)); return { places: wet.length, dry: wet.filter((w) => !w).length, onReefs: reefs.filter(([rx, rz]) => g.free(rx, rz)).length, built: !!window.__mmf.world.scene.getObjectByName('galleons-sea') }; }, [SEA, REEFS]);
  check('there is water for a hull at every anchorage and all along the round the fleet sails, in the world as it is — and none of it is in the bay; their sea goes on a hundred metres beyond the edge of the map, with water everywhere but on its reefs, which stand out of it', dry.length === 0 && beyond.places > 60 && beyond.dry === 0 && beyond.onReefs === 0 && beyond.built, dry.slice(0, 5).join(' | ') || { places: pts.length, beyondTheMap: beyond });
  await listen(alice); await listen(bob);

  // ---------------------------------------------------------------- Alice takes a ship, and sails
  const offer = await action(alice, true);
  a = await until(async () => { const s = await state(alice); return s.mine ? s : null; }, 20000);
  b = await until(async () => { const s = await state(bob); return s.others.some((o) => o.id === A) && !s.berths[0] ? s : null; }, 20000);
  const out = a ? Math.round(Math.hypot(a.pos[0] - quay(0)[0], a.pos[2] - quay(0)[1])) : 0;
  check('on the pier, by its board, the action key gives Alice the helm of The Scarlet Gull: she is aboard at once, at the wheel, out at sea — and Bob, who stayed on the pier, sees the ship taken', /^Take the helm of The Scarlet Gull/.test(offer) && !!a && a.driver && a.panel && !a.berths[0] && a.pos[1] > 3.5 && Math.hypot(a.pos[0] - BERTHS[0].x, a.pos[2] - BERTHS[0].z) < 16 && out > 150 && !!b && b.ships.includes(`peer${A}`), a ? { helm: a.pos, fromThePier: out, run: a.run } : 'not taken');
  await put(bob, quay(0)[0], quay(0)[1], 0, PIER.deckY);
  const gone = await action(bob);
  for (let k = 0; k < 3; k++) { await alice.page.keyboard.down('KeyW'); await frames(alice, 3); await alice.page.keyboard.up('KeyW'); await frames(alice, 3); }
  // (straight ahead from where she lay — away from the others at anchor —, then the rudder over for a moment: all of
  // it well short of the round of the fleet, which is where the clock says and no test's to choose)
  const way0 = await until(async () => { const s = await state(alice); return s.mine.v > 4 && Math.hypot(s.mine.x - BERTHS[0].x, s.mine.z - BERTHS[0].z) > 22 ? s : null; }, 120000, 200);
  await alice.page.keyboard.down('KeyD');
  const under = await until(async () => { const s = await state(alice); return way0 && s.mine.heading < way0.mine.heading - 0.2 ? s : null; }, 60000, 150);
  await alice.page.keyboard.up('KeyD');
  await alice.page.keyboard.down('KeyS'); await frames(alice, 3); await alice.page.keyboard.up('KeyS');
  b = await until(async () => { const s = await state(bob), me = await state(alice), o = s.others.find((q) => q.id === A); return o && Math.hypot(o.x - me.mine.x, o.z - me.mine.z) < 9 ? { o, me: me.mine } : null; }, 20000);
  check('W sets more sail, D puts the rudder over: she gathers way and sails off, clear of the ships at anchor — and on Bob\'s page, on the pier, her ship is where she is; at her board the key says she is at sea', !!way0 && Math.abs(way0.mine.heading - BERTHS[0].heading) < 0.02 && !!under && under.mine.sails === 3 && under.mine.hull === 100 && !!b && /at sea/.test(gone), under && b ? { alice: [under.mine.x, under.mine.z, under.mine.v], heading: [way0.mine.heading, under.mine.heading], hull: under.mine.hull, bobSees: [b.o.x, b.o.z], asked: gone } : 'did not sail');

  // ---------------------------------------------------------------- not only at the helm: her decks, her mast
  {
    const G = GALLEON, m = G.masts.main, near = (p, q, by) => !!p && !!q && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < by;
    const atWheel = await offers(alice), before = await state(alice);
    await action(alice, true, 'Leave the wheel');
    await sleep(1500);
    const left = await state(alice), onDeck = await offers(alice);
    check('at the wheel the action keys offer to leave it, and to go back to the pier; she leaves it: she stands beside it on the quarterdeck, the wheel is hers to take again — and the ship sails on as she was set',
      /^Leave the wheel/.test(atWheel[0]) && /pier/.test(atWheel[1] || '') && left.mine.mode === 'deck' && near(left.mine.at, G.aside, 0.05) && /^Take the wheel/.test(onDeck[0]) && /pier/.test(onDeck[1] || '') && before.mine.v > 3 && left.mine.v > before.mine.v * 0.85 && Math.hypot(left.mine.x - before.mine.x, left.mine.z - before.mine.z) > 3,
      { offers: atWheel, onDeck, at: left.mine.at, way: [before.mine.v, left.mine.v] });
    // (the rest lying still: where each page has her ship is then the same to the centimetre)
    await alice.page.evaluate(() => { const s = window.__mmf.galleons.mine().s; s.sails = 0; s.v = 0; });
    // straight ahead from where she stands: down the stair, along the waist, up the stair of the forecastle
    await alice.page.keyboard.down('KeyW');
    const fore = await until(async () => { const st = await state(alice); return st.mine.at && st.mine.at[2] > 8.5 ? st : null; }, 90000, 150);
    await alice.page.keyboard.up('KeyW');
    const seenFore = await until(async () => { const c = await crewSeen(bob, A), st = await state(alice); return near(c, st.mine.at, 0.7) ? { c, at: st.mine.at } : null; }, 20000);
    check('W walks her forward as on land: down the stair to the waist, along it, up the stair of the forecastle — and Bob\'s page has her robot there, on the deck of her ship as he sees her',
      !!fore && fore.mine.at[1] === G.fore[2] && Math.abs(fore.pos[1] - (G.fore[2] + fore.mine.bob)) < 0.5 && !!seenFore, fore ? { at: fore.mine.at, bobSees: seenFore && seenFore.c } : 'she did not get there');
    // the shrouds of the main mast: to the top, to the nest, and down again
    await alice.page.evaluate(([x, y, z]) => { const mm = window.__mmf.galleons.mine(); mm.at = { x, y, z, vy: 0, on: true }; }, [CLIMB.ask[0], G.deck, CLIMB.ask[1]]);
    await frames(alice, 3);
    const byShrouds = await offers(alice);
    await action(alice, true, 'Climb');
    await alice.page.keyboard.down('KeyW');
    const top = await until(async () => { const st = await state(alice); return st.mine.climb >= CLIMB.top - 0.02 ? st : null; }, 120000, 80);
    await alice.page.keyboard.up('KeyW');
    const seenTop = await until(async () => { const c = await crewSeen(bob, A); return c && Math.abs(c[1] - m.top) < 0.8 && Math.hypot(c[0], c[2] - m.z) < 1.6 ? c : null; }, 20000);
    await alice.page.keyboard.down('KeyW');
    const nest = await until(async () => { const st = await state(alice); return st.mine.climb >= CLIMB.nest - 0.01 ? st : null; }, 120000, 150);
    await alice.page.keyboard.up('KeyW');
    const seenNest = await until(async () => { const c = await crewSeen(bob, A); return c && Math.abs(c[1] - m.head) < 0.8 ? c : null; }, 20000);
    check('by the shrouds of the main mast the action key climbs: W takes her up the ratlines to the top, and on to the nest at the head of the topmast, twenty-two metres over the deck — where Bob sees her too',
      /^Climb the shrouds/.test(byShrouds[0]) && !!top && top.mine.mode === 'climb' && !!seenTop && !!nest && Math.abs(nest.pos[1] - (m.head + nest.mine.bob)) < 0.6 && nest.notes.some((n) => /The nest/.test(n)) && !!seenNest,
      { offer: byShrouds[0], top: top ? top.pos : null, nest: nest ? nest.pos : null, bobSees: [seenTop, seenNest] });
    await alice.page.keyboard.down('KeyS');
    const down = await until(async () => { const st = await state(alice); return st.mine.mode === 'deck' ? st : null; }, 180000, 150);
    await alice.page.keyboard.up('KeyS');
    await alice.page.evaluate(([x, y, z]) => { const mm = window.__mmf.galleons.mine(); if (mm.mode === 'deck') mm.at = { x: x + 0.9, y, z, vy: 0, on: true }; }, G.helm);
    await frames(alice, 3);
    const byWheel = await offers(alice);
    await action(alice, true, 'Take the wheel');
    const again = await state(alice);
    check('S brings her down to the deck, at the foot of the shrouds; at the wheel the action key takes it: she has the helm again', !!down && Math.abs(down.mine.at[1] - G.deck) < 0.01 && Math.abs(Math.abs(down.mine.at[0]) - CLIMB.ask[0]) < 0.3 && /^Take the wheel/.test(byWheel[0]) && again.mine.mode === 'wheel' && Math.hypot(again.pos[0] - again.mine.x, again.pos[2] - again.mine.z) < 8,
      { down: down ? down.mine.at : null, offer: byWheel[0], mode: again.mine.mode });
  }

  // ---------------------------------------------------------------- Bob takes another; a broadside
  await put(bob, quay(1)[0], quay(1)[1], 0, PIER.deckY);
  const offerB = await action(bob, true);
  b = await until(async () => { const s = await state(bob); return s.mine ? s : null; }, 20000);
  // (the two are put where a broadside tells: Bob lying still in the north of their sea, Alice abeam of him fifty-five
  // metres off — and the fleet is kept from firing meanwhile: this is between the two of them)
  for (const v of [alice, bob]) await v.page.evaluate(() => { for (const f of window.__mmf.galleons.fleet) f.firedAt = Infinity; });
  await bob.page.evaluate(() => { const m = window.__mmf.galleons.mine(); Object.assign(m.s, { x: 330, z: -120, heading: 0, v: 0, sails: 0 }); });
  await alice.page.evaluate(() => { const m = window.__mmf.galleons.mine(); Object.assign(m.s, { x: 385, z: -120, heading: 0, v: 0, sails: 0 }); });
  const seen = await until(async () => { const s = await state(alice), o = s.others.find((q) => q.id === B); return o && Math.hypot(o.x - 330, o.z + 120) < 4 ? s : null; }, 20000);
  await lookAt(alice, 330, -120);
  await frames(alice, 4);
  const marks = await alice.page.evaluate(() => { const g = window.__mmf.galleons; return g.view.marks.filter((m) => m.visible).map((m) => [+m.position.x.toFixed(0), +m.position.z.toFixed(0)]); });
  const hullB = (await state(bob)).mine.hull;
  await alice.page.mouse.click(W / 2, H / 2);
  const flew = await until(async () => { const s = await state(bob); return s.theirs >= 4 ? s : null; }, 10000, 30);
  const struck = await until(async () => { const s = await state(bob); return s.mine && s.mine.hull < hullB ? s : null; }, 15000, 60);
  a = await until(async () => { const s = await state(alice), o = s.others.find((q) => q.id === B); return o && o.hull < 0.999 && s.notes.some((n) => /A hit on Bob/.test(n)) ? s : null; }, 15000);
  check('Bob takes The Azure Wake. Alice looks at him over her side — six marks lie on the sea where he is — and fires: her balls fly on his page too, his hull gives way on his own page, and she is told she hit',
    /^Take the helm of The Azure Wake/.test(offerB) && !!seen && marks.length === SHIP.guns && marks.every(([x, z]) => Math.hypot(x - 330, z + 120) < 16) && !!flew && !!struck && struck.mine.hull <= hullB - SHIP.harm && !!a, { marks: marks.slice(0, 2), bobHull: [hullB, struck ? struck.mine.hull : null], balls: flew ? flew.theirs : 0 });
  if (SHOTS) { await until(() => alice.page.evaluate(() => window.__mmf.galleons.mine().s.loaded.every((v) => v <= 0)), 60000); await lookAt(alice, 330, -120); await alice.page.mouse.click(W / 2, H / 2); await frames(alice, 3); await bob.page.screenshot({ path: path.join(SHOTS, 'galleons-under-fire.png') }); await alice.page.screenshot({ path: path.join(SHOTS, 'galleons-broadside.png') }); }
  // …again and again, until he goes down
  const down = await until(async () => { await lookAt(alice, 330, -120); await alice.page.mouse.click(W / 2, H / 2); const s = await state(bob); return !s.mine || s.mine.down ? s : null; }, 180000, 900);
  const ashore = await until(async () => { const s = await state(bob); return !s.mine && !s.driver ? s : null; }, 40000);
  a = await until(async () => { const s = await state(alice); return s.mine && s.mine.sunk === 1 ? s : null; }, 20000);
  check('broadside after broadside, his ship goes down: he is back on the pier, by his quay, his berth empty for a while — and the sinking is Alice\'s', !!down && !!ashore && Math.abs(ashore.pos[1] - PIER.deckY) < 0.3 && Math.hypot(ashore.pos[0] - quay(1)[0], ashore.pos[2] - quay(1)[1]) < 2 && !ashore.berths[1] && !!a && a.notes.some((n) => /goes down — yours/.test(n)), { bob: ashore ? ashore.pos : 'still at sea', aliceSunk: a ? a.mine.sunk : 0 });

  // ---------------------------------------------------------------- the fleet: she fires on it, it fires back
  for (const v of [alice, bob]) await v.page.evaluate(() => { for (const f of window.__mmf.galleons.fleet) f.firedAt = 0; });
  // (she is put where the Goose will be in a few seconds, some fifty metres to one side of its way, lying still along
  // it: it sails past her. The two ships of the fleet are where the clock says, which no test chooses — so the place is
  // one that suits whatever the hour: water for a hull, away from every other stretch of the round and from the ships
  // at anchor, where the other ship of the fleet does not come within its guns' reach before this is over, and
  // near enough to Bob, on the pier, for the relay to hand him her word. If there is none at this moment of their
  // round: a little later.)
  const bobAt = (await state(bob)).pos;
  const ahead = await until(() => alice.page.evaluate(([speed, round, table, reach, bx, bz]) => {
    const g = window.__mmf.galleons, f = g.fleet[0].ship, m = g.mine();
    if (!f || !m) return null;
    // (along its round from where it is: the place of the table nearest to it, then so many metres on)
    let k = 0, best = 1e9;
    table.forEach((p, i) => { const d = Math.hypot(p[0] - f.x, p[1] - f.z); if (d < best) { best = d; k = i; } });
    const where = (far) => { far = ((far % round) + round) % round; let lo = 0, hi = table.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (table[mid][2] < far) lo = mid + 1; else hi = mid; } return table[lo]; };
    const quiet = (x, z, lead) => {
      if (Math.hypot(x - bx, z - bz) > 520) return false;
      for (const b of g.berth) if (Math.hypot(b.x - x, b.z - z) < 32) return false;
      for (const p of table) if (Math.hypot(p[0] - x, p[1] - z) < 38) return false;
      for (let dt = 0; dt <= lead + 22; dt += 1) { const p = where(table[k][2] + round / 2 + speed * dt); if (Math.hypot(p[0] - x, p[1] - z) < reach + 12) return false; }
      return true;
    };
    for (const lead of [14, 18, 22, 10, 26, 30, 34, 38]) {
      const at = where(table[k][2] + speed * lead), next = table[(table.indexOf(at) + 1) % table.length], h = Math.atan2(next[0] - at[0], next[1] - at[1]);
      for (const side of [1, -1]) for (const off of [50, 42, 58]) { const x = at[0] + Math.cos(h) * off * side, z = at[1] - Math.sin(h) * off * side; if (quiet(x, z, lead) && [[x, z], [x + Math.sin(h) * 12, z + Math.cos(h) * 12], [x - Math.sin(h) * 12, z - Math.cos(h) * 12], [x + Math.cos(h) * 3.4, z - Math.sin(h) * 3.4], [x - Math.cos(h) * 3.4, z + Math.sin(h) * 3.4]].every(([px, pz]) => g.free(px, pz))) { Object.assign(m.s, { x, z, heading: h, v: 0, sails: 0, hull: 100 }); return { x: Math.round(x), z: Math.round(z), lead, off }; } }
    }
    return null;
  }, [FLEET.speed, way.length, way.table, FLEET.range, bobAt[0], bobAt[2]]), 110000, 2500);
  // (what she has taken is mended as soon as it is seen, and the fleet forgets her: the checks that follow want her afloat)
  const fired = await until(async () => {
    const lost = await alice.page.evaluate(() => { const a = window.__mmf, g = a.galleons, f = g.fleet[0].ship, m = g.mine(); if (!m || !f) return true; const tx = f.x + Math.sin(f.heading) * 6, tz = f.z + Math.cos(f.heading) * 6, d = Math.hypot(tx - m.s.x, tz - m.s.z), dist = 44 * Math.max(0.55, Math.min(1.8, a.rig.distance / 7)); let lo = -1.1, hi = -0.06; for (let k = 0; k < 30; k++) { const p = (lo + hi) / 2, far = 7.5 / Math.tan(-p) - dist * Math.cos(p); if (far < d) lo = p; else hi = p; } a.rig.yaw = Math.atan2(tx - m.s.x, tz - m.s.z) + Math.PI; a.rig.pitch = (lo + hi) / 2; return false; });
    if (lost) return { lost: true, ...(await state(alice)) }; // (she has no ship any more: said, and the check fails)
    await frames(alice, 2);
    await alice.page.mouse.click(W / 2, H / 2);
    const s = await state(alice), k = s.fleet.findIndex((f) => f[2] < FLEET.hull);
    if (k < 0 || !s.mine || s.mine.hull >= 100) return null;
    await alice.page.evaluate(() => { const m = window.__mmf.galleons.mine(); if (m && !m.down) { m.foe = -1e9; m.s.hull = 100; } });
    return { ...s, k };
  }, 150000, 500);
  b = fired && !fired.lost ? await until(async () => { const s = await state(bob); return s.fleet[fired.k][2] < FLEET.hull ? s : null; }, 20000) : null;
  check('Alice lies beside the way of the fleet and fires on a ship of it as she sails past: her hull gives way — on Bob\'s page too, who only watches from the pier —, and the fleet fires back: Alice\'s own hull takes it', !!ahead && !!fired && !fired.lost && !!b && fired.mine.by >= 100 && !fired.mine.down,
    fired && !fired.lost && b ? { at: [ahead.x, ahead.z], ship: ['The Golden Goose', 'The Plum Duchess'][fired.k], hull: [FLEET.hull, fired.fleet[fired.k][2]], bobKnows: b.fleet[fired.k][2], aliceHull: fired.mine.hull, by: fired.mine.by } : { ahead, lost: !!(fired && fired.lost), notes: fired ? fired.notes.slice(-4) : [], fleet: fired ? fired.fleet : [], bobKnows: !!b });

  // ---------------------------------------------------------------- she leaves her ship
  await action(alice, true, 'back to the pier');
  a = await until(async () => { const s = await state(alice); return !s.mine && !s.driver && s.berths[0] ? s : null; }, 20000);
  b = await until(async () => { const s = await state(bob); return !s.others.some((o) => o.id === A) && s.berths[0] ? s : null; }, 20000);
  check('the action key takes her off her ship: she stands on the pier again, before her board, and The Scarlet Gull lies at anchor — on both pages', !!a && Math.abs(a.pos[1] - PIER.deckY) < 0.3 && !a.panel && !!b, a ? { pos: a.pos } : 'still aboard');
  // (counted as the relay counts — server/protocol.js: eight in a row at the most, eight a second after that; what is over is not handed on)
  const sent = await Promise.all([alice, bob].map((v) => v.page.evaluate(() => { const s = window.__sent; let tokens = 8, at = s.length ? s[0][0] : 0, lost = 0, low = 8; for (const [t] of s) { tokens = Math.min(8, tokens + ((t - at) * 8) / 1000); at = t; if (tokens < 1) lost++; else tokens -= 1; low = Math.min(low, tokens); } return { n: s.length, lost, low: +low.toFixed(1), ops: [...new Set(s.map((e) => e[1]))].sort() }; })));
  check('what each told the others is little: the relay hands on every word of it', sent.every((s) => s.lost === 0 && s.n > 10) && sent[0].ops.includes(1) && sent[0].ops.includes(2), sent);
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
