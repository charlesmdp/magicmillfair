// Checks of Robot Empire played by two (src/world/zones/games/empire: Empire.js, Screen.js, table.js), with
// two browsers in one room of the game as built: the site is built, the game's own server started (rooms, relay),
// and Alice and Bob walk up to the map table. Switched on as the owner does, Alice opens a table and takes the
// French Empire; Bob is offered her table, joins it, finds her empire taken and takes the English; she begins:
// both have the same world, the same empires played by somebody, the same moment to begin. A season is played by
// all at once: both are asked for their orders, timed alike; the robots she raises and the attack she orders are
// in her view of the game alone — an arrow on her map —, and not on Bob's page; she says OK and waits for him; he
// says OK, and the season is played on both pages: her battle fought, the empires of the game moved, and the two
// worlds add up alike. Bob leaves: Alice is told, the game plays his empire, and nothing is timed any more. Everything is done as a visitor does it —
// the buttons of its screen clicked, its map clicked.
// usage: node tools/empire-two-test.mjs [--q=low] [--shots=<folder>]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';
import { freePort } from './lib/net.mjs';
import { LANDS } from '../src/world/zones/games/empire/map.js';
import { EMPIRE, EMPIRES, HOMES, wayBetween } from '../src/world/zones/games/empire/rules.js';
import { TABLE } from '../src/world/zones/games/empire/table.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split(/=(.*)/s); return [k, v ?? true]; }));
const SHOTS = opt.shots ? path.resolve(String(opt.shots)) : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const [W, H] = SHOTS ? [1120, 640] : [900, 560]; // (a small page draws faster: two browsers share this machine)
const results = [], T0 = Date.now();
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}  (${Math.round((Date.now() - T0) / 1000)} s)`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, every = 150) => { for (const end = Date.now() + ms; ;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(every); } };
const KEY = 'empire-test-key', FRANCE = 1, ENGLAND = 2;

await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } }); // (__TEST__: the game leaves window.__mmf on the page)
const PORT = await freePort(), store = path.join(ROOT, 'tools/preview/empire-test-store.json');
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
  await page.goto(`http://127.0.0.1:${PORT}/?q=${opt.q || 'low'}&room=empire`);
  await page.waitForSelector('.card.ready', { timeout: 300000 });
  await page.mouse.click(5, 5); // (the story told as the page opens is cut short)
  await page.fill('#mmf-name', name, { timeout: 180000 });
  await page.click(`.swatches button:nth-child(${swatch})`);
  await page.click('.go');
  await page.waitForFunction(() => window.__mmf && window.__mmf.input.enabled, null, { timeout: 120000 });
  return { name, page, context };
}
const id = (v) => v.page.evaluate(() => (window.__mmf.presence && window.__mmf.presence.id) || 0);
const knows = (v, who) => v.page.evaluate((who) => { const p = window.__mmf.presence; return p.mode === 'online' && p.peers.has(who); }, who);
/** The sheet the screen shows: { title, text, buttons: [what they say], off: [those that cannot be pressed] } — null when there is none. */
const sheet = (v) => v.page.evaluate(() => { const veil = document.querySelector('.robot-empire.on .re-veil.on'); if (!veil) return null; const s = veil.querySelector('.re-sheet'), all = [...s.querySelectorAll('button')]; return { title: (s.querySelector('h1, h2') || {}).textContent || '', text: s.textContent, buttons: all.map((b) => b.textContent), off: all.filter((b) => b.disabled).map((b) => b.textContent) }; });
const sheetOf = (v, title, ms = 30000) => until(async () => { const s = await sheet(v); return s && title.test(s.title) ? s : null; }, ms);
/** Clicks a button of the screen, as a visitor does. */
const press = (v, selector) => v.page.locator(`.robot-empire.on ${selector}`).first().click({ timeout: 20000 });
/** Clicks land `i` on the map — brought out from under the card first, as a visitor would drag it. */
const tap = async (v, i) => {
  const [x, y] = await v.page.evaluate((at) => { const s = window.__mmf.labGames.empire.game.screen; if (s.board.reveal(at[0], at[1], 40)) s.dirty = true; const [sx, sy] = s.board.toScreen(at[0], at[1]), r = s.canvas.getBoundingClientRect(); return [sx + r.left, sy + r.top]; }, LANDS[i].at);
  await sleep(250);
  await v.page.mouse.click(x, y);
};
/** What the session of the page says of itself, and what its screen shows. */
const state = (v) => v.page.evaluate(() => {
  const lab = window.__mmf.labGames.empire, run = lab.run(), S = run && run.state, t = S && S.t, g = S && S.game, q = (s) => (document.querySelector(`.robot-empire.on ${s}`) || {}).textContent || '';
  return run ? { line: run.line, phase: S.phase, kind: S.kind, me: S.me, instance: run.instance, mask: S.mask, startAt: S.startAt, turnText: q('.re-turn'), clock: q('.re-clock'), card: q('.re-card'), end: !(document.querySelector('.robot-empire.on .re-end') || {}).disabled, says: window.__says || [],
    view: g ? { gold: g.gold.slice(), arm: g.arm.slice(), plans: (g.plans || []).length } : null,
    t: t ? { tell: t.tell(), ready: t.ready, orders: t.mine.length, round: (t.g.year - 1) * 4 + t.g.season, year: t.g.year, season: t.g.season, humans: t.humans(), left: ((l) => (Number.isFinite(l) ? l : null))(t.remaining(lab.game.clock() / 1000)), gone: t.seats.map((s) => s.gone), out: t.out, level: t.g.level, whose: t.g.mask, gold: t.g.gold.slice(), own: t.g.own.slice(), arm: t.g.arm.slice() } : null } : null;
});
/** Asks at the table: the screen opens; what it says in passing is kept (a word lasts a few seconds). */
const start = (v) => v.page.evaluate(() => { const a = window.__mmf, l = a.labGames.empire, g = l.game.gate; a.player.teleport(g.x, g.z, g.yaw); a.player.grounded = true; const ok = !!l.start(), s = l.game.screen, say = s.say.bind(s); window.__says = []; s.say = (text, kind) => { window.__says.push(String(text)); return say(text, kind); }; return ok && s.isOpen; });

try {
  const [alice, bob] = await Promise.all([visitor('Alice', 2), visitor('Bob', 3)]);
  const both = await until(async () => { const [a, b] = [await id(alice), await id(bob)]; return a && b && a !== b && await knows(alice, b) && await knows(bob, a) ? [a, b] : null; }, 60000);
  check('Alice and Bob are in one room of the game as built, through its relay', !!both, both ? `visitors ${both[0]} and ${both[1]}` : 'timeout');
  const set = await release({ empire: true });
  const on = await until(async () => (await alice.page.evaluate(() => !!window.__mmf.labGames?.empire)) && (await bob.page.evaluate(() => !!window.__mmf.labGames?.empire)), 120000);
  check('switched on by the owner, both have the map table at once — no refresh', set.status === 200 && !!on);

  // ---- Alice opens a table
  const opened0 = await start(alice);
  const first = await sheetOf(alice, /ROBOT EMPIRE/);
  check('asked at the table, the map opens over the screen: play alone, or open a table — and no table to join yet', opened0 && !!first && first.buttons.some((b) => /^Play alone/.test(b)) && first.buttons.some((b) => /^Open a table/.test(b)) && !first.buttons.some((b) => /^Join/.test(b)), first ? first.buttons.map((b) => b.slice(0, 24)).join(' | ') : 'no sheet');
  await press(alice, '[data-do="host"]');
  const seven = await sheetOf(alice, /Choose your empire/);
  check('…then the seven empires, each with its capital, its prices and its way', !!seven && EMPIRES.every((e) => seven.text.includes(e.name)) && seven.off.length === 0 && /Paris/.test(seven.text) && /robot \$35/.test(seven.text), seven ? `${seven.buttons.length - 1} to choose from` : 'no sheet');
  await press(alice, '[data-do="level"][data-k="2"]'); // (how hard the others are: she chooses the third level — her table is played at it)
  await press(alice, `[data-do="pick"][data-e="${FRANCE}"]`);
  const opened = await until(async () => { const s = await state(alice); return s && s.phase === 'lobby' && s.kind === 'host' && s.me === FRANCE ? s : null; });
  const hers0 = await sheetOf(alice, /Your table/);
  check('she takes the French Empire: her table is open, and nobody has joined yet', !!opened && !!hers0 && /Nobody has joined yet/.test(hers0.text) && hers0.buttons.includes('Begin alone'), opened ? opened.line : 'no table');

  // ---- Bob is offered it
  // (he hears of her table only a moment after he has asked: the first page shows it as soon as he does)
  await start(bob);
  const offered = await until(async () => { const s = await sheet(bob); return s && s.buttons.some((b) => /^Join Alice's table/.test(b)) ? s : null; }, 40000);
  check('Bob asks at the table: he is offered Alice\'s', !!offered, offered ? offered.buttons.map((b) => b.slice(0, 24)).join(' | ') : JSON.stringify(await sheet(bob)));
  await press(bob, '[data-do="join"]');
  const six = await until(async () => { const s = await sheet(bob); return s && /Choose your empire/.test(s.title) && s.off.length === 1 ? s : null; }, 30000);
  check('…and the empires that are left: hers is taken, and says by whom — and how hard her table is played', !!six && /^The French Empire/.test(six.off[0]) && /taken by Alice/.test(six.off[0]) && /joining Alice's table/.test(six.text) && /level Emperor/.test(six.text), six ? six.off[0].slice(0, 44) : 'no sheet');
  await press(bob, `[data-do="pick"][data-e="${ENGLAND}"]`);
  const sat = await until(async () => { const s = await state(bob); return s && s.phase === 'lobby' && s.kind === 'guest' && s.me === ENGLAND ? s : null; });
  const seen = await until(async () => { const s = await sheet(alice); return s && /Bob — The English Empire/.test(s.text) && s.buttons.includes('Begin with Bob') ? s : null; });
  const waits = await sheetOf(bob, /Alice's table/);
  check('he takes the English Empire: he waits for her word, and she sees him at her table', !!sat && !!seen && !!waits && /begins when Alice says so/.test(waits.text) && /Alice — The French Empire/.test(waits.text), sat ? sat.line : 'not seated');
  if (SHOTS) await alice.page.screenshot({ path: path.join(SHOTS, 'empire-two-alice-table.png') });

  // ---- she begins
  await press(alice, '[data-do="begin"]');
  const begun = await until(async () => { const [a, b] = [await state(alice), await state(bob)]; return a && b && a.phase === 'play' && b.phase === 'play' && a.t && b.t ? [a, b] : null; }, 40000);
  check('she begins: both are at the same world — the same empires somebody\'s, the same moment to begin, as hard on both pages', !!begun && begun[0].mask === ((1 << FRANCE) | (1 << ENGLAND)) && begun[1].mask === begun[0].mask && begun[0].startAt === begun[1].startAt && begun[0].instance === begun[1].instance && begun[0].t.humans === 2 && begun[1].t.humans === 2 && begun[0].t.level === 2 && begun[1].t.level === 2 && begun[0].t.whose === begun[0].mask && begun[1].t.whose === begun[0].mask,
    begun ? { mask: begun[0].mask, startAt: [begun[0].startAt, begun[1].startAt] } : 'not begun');

  // ---- a season begins: both are asked for their orders, at once
  const turn = await until(async () => { const [a, b] = [await state(alice), await state(bob)]; return /Your orders/.test(a.turnText) && /Your orders/.test(b.turnText) ? [a, b] : null; }, 60000);
  check('a season is played by all at once: both are asked for their orders — on her page and on his, timed alike', !!turn && turn[0].t.round === 0 && turn[1].t.round === 0 && /^\d:\d\d$/.test(turn[0].clock) && /^\d:\d\d$/.test(turn[1].clock) && Math.abs(turn[0].t.left - turn[1].t.left) < 8 && turn[0].t.left <= TABLE.limit && turn[0].t.left > TABLE.limit - 90 && turn[0].end && turn[1].end,
    turn ? `${turn[0].turnText} ${turn[0].clock} · ${turn[1].turnText} ${turn[1].clock}` : 'no season');
  if (SHOTS) await bob.page.screenshot({ path: path.join(SHOTS, 'empire-two-bob-orders.png') });
  const home = HOMES[FRANCE], before = turn[0].t;
  await tap(alice, home);
  const mine = await until(async () => { const s = await state(alice); return /Raise 10 robots/.test(s.card) ? s : null; }, 20000);
  check('she clicks her home on the map: its card says what stands there, what may be bought, where its robots may go', !!mine && /France/.test(mine.card) && /60\s*robots/.test(mine.card) && /Build 5 galleons/.test(mine.card) && /Attack/.test(mine.card), mine ? mine.card.replace(/\s+/g, ' ').slice(0, 90) : 'no card');
  await press(alice, '[data-do="raise"]');
  const raised = await until(async () => { const a = await state(alice); return a.view.arm[home] === before.arm[home] + EMPIRE.lot.army ? [a, await state(bob)] : null; }, 30000);
  check('the robots she raises are in her view of the game at once, her money spent there — and not yet in the world the two share: his page knows nothing of them', !!raised && raised[0].view.gold[FRANCE] === before.gold[FRANCE] - EMPIRE.lot.army * EMPIRES[FRANCE].army && raised[0].t.arm[home] === before.arm[home] && raised[1].t.arm[home] === before.arm[home] && raised[1].t.gold[FRANCE] === before.gold[FRANCE] && raised[0].t.orders === 1,
    raised ? `she sees ${raised[0].view.arm[home]} robots in ${LANDS[home].name} and $${raised[0].view.gold[FRANCE]}; he sees ${raised[1].t.arm[home]} and $${raised[1].t.gold[FRANCE]}` : 'not raised');

  // (an attack on the weakest neighbour she can reach by land: her land, then that land — a sheet asks how many)
  const goal = LANDS[home].next.filter((b) => wayBetween(FRANCE, home, b)).sort((a, b) => before.arm[a] - before.arm[b])[0];
  await tap(alice, goal);
  const move = await sheetOf(alice, new RegExp(`^Attack ${LANDS[goal].name}`), 20000);
  check('her land is chosen; she clicks a neighbour: a sheet says how many robots go, and what her chances are', !!move && /Robots to send/.test(move.text) && /%/.test(move.text) && move.buttons.some((b) => /^Attack with 60 robots/.test(b)), move ? move.text.replace(/\s+/g, ' ').slice(0, 120) : 'no sheet');
  await press(alice, '[data-do="go"]');
  const planned = await until(async () => { const a = await state(alice); return a.view.plans === 1 ? [a, await state(bob)] : null; }, 30000);
  check('her order waits: an arrow on her map, her robots gone from her view of France — nothing is fought, and on his page they stand where they stood', !!planned && planned[0].t.orders === 2 && planned[0].view.arm[home] === before.arm[home] + EMPIRE.lot.army - 60 && planned[0].t.arm[home] === before.arm[home] && planned[0].t.own[goal] === -1 && planned[1].t.arm[home] === before.arm[home] && planned[1].t.own[goal] === -1 && planned[0].t.round === 0,
    planned ? `she sees ${planned[0].view.arm[home]} robots stay in ${LANDS[home].name}; the world still has ${planned[1].t.arm[home]} there` : 'no order');
  if (SHOTS) { await sleep(400); await alice.page.screenshot({ path: path.join(SHOTS, 'empire-two-alice-planned.png') }); }

  // ---- she says OK: she waits for him
  await press(alice, '.re-end');
  const hers = await until(async () => { const [a, b] = [await state(alice), await state(bob)]; return a.t.ready && /Waiting for Bob/.test(a.turnText) ? [a, b] : null; }, 30000);
  check('she says OK: her page waits for Bob, and gives no more orders — nothing has moved, on either page', !!hers && !hers[0].end && hers[1].end && /Your orders/.test(hers[1].turnText) && hers[0].t.round === 0 && hers[1].t.round === 0 && hers[1].t.own[goal] === -1, hers ? `${hers[0].turnText} · ${hers[1].turnText}` : 'not waiting');
  await tap(bob, HOMES[ENGLAND]);
  const bobs = await until(async () => { const s = await state(bob); return /Raise 10 robots/.test(s.card) ? s : null; }, 20000);
  check('his home has its own prices: an English robot costs $45, a galleon $50 and carries two', !!bobs && /\$45 each/.test(bobs.card) && /\$50 each/.test(bobs.card) && /carries 2 robots/.test(bobs.card), bobs ? bobs.card.replace(/\s+/g, ' ').slice(0, 100) : 'no card');
  // ---- he says OK: the season is played, on both pages at once
  await press(bob, '.re-end');
  const round = await until(async () => { const [a, b] = [await state(alice), await state(bob)]; return a.t.round === 1 && b.t.round === 1 && a.t.tell[0] === b.t.tell[0] ? [a, b] : null; }, 90000);
  check('he says OK: the season is played on both pages — her robots raised and her battle fought, the same on both, the empires of the game moved; the two worlds add up alike', !!round && round[0].t.tell[1] === round[1].t.tell[1] && round[0].t.own[goal] === round[1].t.own[goal] && round[0].t.arm[goal] === round[1].t.arm[goal] && round[1].t.arm[home] === before.arm[home] + EMPIRE.lot.army - 60 && round[1].t.gold[FRANCE] === before.gold[FRANCE] - EMPIRE.lot.army * EMPIRES[FRANCE].army && round[0].t.own.filter((o) => o >= 0).length > 7,
    round ? `${LANDS[goal].name}: ${round[0].t.own[goal] === FRANCE ? 'hers' : 'held'}, ${round[1].t.arm[goal]} there; ${round[0].t.own.filter((o) => o >= 0).length} lands are somebody's now` : 'apart, or not played');
  const again = await until(async () => { const [a, b] = [await state(alice), await state(bob)]; return /Your orders/.test(a.turnText) && /Your orders/.test(b.turnText) && !a.t.ready && a.end && b.end && a.t.orders === 0 ? [a, b] : null; }, 30000);
  check('…and summer begins for both: each is asked for their orders again', !!again && again[0].t.season === 1 && again[1].t.season === 1 && again[0].view.plans === 0, again ? `${again[0].line}` : 'no summer');
  if (SHOTS) { await sleep(600); await alice.page.screenshot({ path: path.join(SHOTS, 'empire-two-alice-played.png') }); await bob.page.screenshot({ path: path.join(SHOTS, 'empire-two-bob-played.png') }); }

  // ---- Bob leaves
  await bob.page.evaluate(() => window.__mmf.labGames.empire.leave());
  const left = await until(async () => { const a = await state(alice); return a.t.gone[ENGLAND] ? a : null; }, 30000);
  const told = (await until(async () => { const a = await state(alice); const n = a.says.filter((t) => /has left/.test(t)); return n.length ? n : null; }, 10000)) || [];
  check('Bob leaves: Alice is told at once, and the game plays his empire from there', !!left && told.length === 1 && /Bob has left: the game plays The English Empire/.test(told[0]) && !(await bob.page.evaluate(() => document.querySelector('.robot-empire.on'))), told.join(' | ') || 'no word');
  const untimed = await until(async () => { const a = await state(alice); return a.t.humans === 1 && a.clock === '' ? a : null; }, 10000);
  check('…alone at her table, nothing is timed any more', !!untimed && untimed.t.left === null, untimed ? untimed.line : 'still timed');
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
