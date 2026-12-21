// Checks of World in Pieces played by two (src/world/zones/games/lands: Lands.js, table.js), with two browsers in
// one room of the game as built: the site is built, the game's own server started (rooms, relay), and Alice and Bob
// go up to the planet. Switched on as the owner does, Alice opens a table and takes an empire; Bob is offered her
// table, joins it, and is not offered her empire; she begins: both have the same planet, the same empires played
// by somebody, the same moment to begin. Her turn comes on both pages, timed; the army she raises and the land she
// marches on are on Bob's page as on hers; she ends her turn and it is his; he ends his, the empires of the game
// play, and the two planets still add up alike. Bob leaves: Alice is told, the game plays his empire, and nothing
// is timed any more. Everything is done as a visitor does it — the lists of the game, clicked; its key, pressed.
// usage: node tools/lands-two-test.mjs [--q=low] [--shots=<folder>]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';
import { freePort } from './lib/net.mjs';
import { LANDS } from '../src/world/zones/games/lands/planet.js';
import { EMPIRES, HOMES, wayBetween } from '../src/world/zones/games/lands/rules.js';
import { TABLE } from '../src/world/zones/games/lands/table.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split(/=(.*)/s); return [k, v ?? true]; }));
const SHOTS = opt.shots ? path.resolve(String(opt.shots)) : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const [W, H] = SHOTS ? [960, 540] : [720, 420]; // (a small page draws faster: two browsers share this machine)
const results = [], T0 = Date.now();
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}  (${Math.round((Date.now() - T0) / 1000)} s)`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, every = 150) => { for (const end = Date.now() + ms; ;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(every); } };
const KEY = 'lands-test-key', TIDE = 1, BRASS = 2;

await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } }); // (__TEST__: the game leaves window.__mmf on the page)
const PORT = await freePort(), store = path.join(ROOT, 'tools/preview/lands-test-store.json');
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
  await page.goto(`http://127.0.0.1:${PORT}/?q=${opt.q || 'low'}&room=planet`);
  await page.waitForSelector('.card.ready', { timeout: 300000 });
  await page.mouse.click(5, 5); // (the story told as the page opens is cut short)
  await page.fill('#mmf-name', name, { timeout: 180000 });
  await page.click(`.swatches button:nth-child(${swatch})`);
  await page.click('.go');
  await page.waitForFunction(() => window.__mmf && window.__mmf.input.enabled, null, { timeout: 120000 });
  // (what the page tells its visitor is kept: a note lasts a few seconds)
  await page.evaluate(() => { const hud = window.__mmf.hud, note = hud.note.bind(hud); window.__notes = []; hud.note = (text, ms) => { window.__notes.push(String(text)); return note(text, ms); }; });
  return { name, page, context };
}
const id = (v) => v.page.evaluate(() => (window.__mmf.presence && window.__mmf.presence.id) || 0);
const knows = (v, who) => v.page.evaluate((who) => { const p = window.__mmf.presence; return p.mode === 'online' && p.peers.has(who); }, who);
/** The list the page shows: { title, lead, items: [labels] } — null when there is none. */
const list = (v) => v.page.evaluate(() => { const box = document.querySelector('.chooser.on'); return box ? { title: box.querySelector('h2').textContent, lead: box.querySelector('.lead').textContent, items: [...box.querySelectorAll('.list button b')].map((b) => b.textContent), close: box.querySelector('.close').textContent } : null; });
const listOf = (v, title, ms = 30000) => until(async () => { const l = await list(v); return l && (title instanceof RegExp ? title.test(l.title) : l.title === title) ? l : null; }, ms);
/** Clicks the row of the list that begins with `label`, as a visitor does. */
const choose = (v, label) => v.page.locator('.chooser.on .list button', { has: v.page.locator('b', { hasText: label }) }).first().click({ timeout: 20000 });
/** What the session of the page says of itself. */
const state = (v) => v.page.evaluate(() => {
  const run = window.__mmf.labGames.lands.run(), S = run && run.state, t = S && S.t, g = S && S.game;
  return run ? { line: run.line, phase: S.phase, kind: S.kind, me: S.me, instance: run.instance, mask: S.mask, startAt: S.startAt, menu: S.menu,
    t: t ? { tell: t.tell(), turn: g.turn, year: g.year, season: g.season, humans: t.humans(), left: ((l) => (Number.isFinite(l) ? l : null))(t.remaining(window.__mmf.labGames.lands.game.clock() / 1000)), gone: t.seats.map((s) => s.gone), out: t.out, gold: g.gold.slice(), own: g.own.slice(), arm: g.arm.slice() } : null } : null;
});
const start = (v) => v.page.evaluate(() => { const a = window.__mmf, l = a.labGames.lands, g = l.game.gate; a.player.teleport(g.x, g.z, g.yaw); a.player.grounded = true; return !!l.start(); });
const aimAt = (v, land) => v.page.evaluate(([lat, lon]) => { const S = window.__mmf.labGames.lands.run().state; S.lat = (lat * Math.PI) / 180; S.lon = (lon * Math.PI) / 180; }, LANDS[land].at);
const space = async (v) => { await v.page.keyboard.down('Space'); await sleep(140); await v.page.keyboard.up('Space'); };
/** Presses the key of the game until the list titled `title` is there (a key pressed between two pictures is not always seen on a machine this slow). */
const open = async (v, title) => { for (let k = 0; k < 8; k++) { await space(v); const l = await listOf(v, title, 4000); if (l) return l; } return null; };

try {
  const [alice, bob] = await Promise.all([visitor('Alice', 2), visitor('Bob', 3)]);
  const both = await until(async () => { const [a, b] = [await id(alice), await id(bob)]; return a && b && a !== b && await knows(alice, b) && await knows(bob, a) ? [a, b] : null; }, 60000);
  check('Alice and Bob are in one room of the game as built, through its relay', !!both, both ? `visitors ${both[0]} and ${both[1]}` : 'timeout');
  const set = await release({ lands: true });
  const on = await until(async () => (await alice.page.evaluate(() => !!window.__mmf.labGames?.lands)) && (await bob.page.evaluate(() => !!window.__mmf.labGames?.lands)), 120000);
  check('switched on by the owner, both have the planet at once — no refresh', set.status === 200 && !!on);

  // ---- Alice opens a table
  await start(alice);
  const first = await listOf(alice, 'World in Pieces');
  check('asked at the arch, the game offers a conquest of one\'s own or a table to open — and no table yet', !!first && first.items.includes('A conquest of your own') && first.items.includes('Open a table') && !first.items.some((l) => /^Join/.test(l)), first ? first.items.join(' | ') : 'no list');
  await choose(alice, 'Open a table');
  const seven = await listOf(alice, /choose your empire/);
  check('…then the seven empires, each with its region, its prices and its way', !!seven && seven.items.length === 7 && seven.items.every((l, k) => l.startsWith(EMPIRES[k].name)), seven ? `${seven.items.length} to choose from` : 'no list');
  await choose(alice, EMPIRES[TIDE].name);
  const opened = await until(async () => { const s = await state(alice); return s && s.phase === 'lobby' && s.kind === 'host' && s.me === TIDE ? s : null; });
  check('she takes The Tide Wardens: her table is open, and the line says how to begin', !!opened && /your table/.test(opened.line) && /nobody else yet/.test(opened.line), opened ? opened.line : 'no table');

  // ---- Bob is offered it
  // (he hears of her table only once he is by the planet: the list comes a moment after he arrives — with it, or shown anew when he hears)
  await start(bob);
  const offered = await until(async () => { const l = await list(bob); return l && l.title === 'World in Pieces' && l.items.includes('Join Alice\'s table') ? l : null; }, 40000);
  check('Bob asks at the arch: by the planet, he is offered Alice\'s table', !!offered, offered ? offered.items.join(' | ') : JSON.stringify(await list(bob)));
  await choose(bob, 'Join Alice\'s table');
  const six = await listOf(bob, /choose your empire/);
  check('…and the empires that are left: not hers', !!six && six.items.length === 6 && !six.items.some((l) => l.startsWith(EMPIRES[TIDE].name)) && /Taken: The Tide Wardens \(Alice\)/.test(six.lead), six ? six.lead : 'no list');
  await choose(bob, EMPIRES[BRASS].name);
  const sat = await until(async () => { const s = await state(bob); return s && s.phase === 'lobby' && s.kind === 'guest' && s.me === BRASS ? s : null; });
  const seen = await until(async () => { const s = await state(alice); return s && /1 other here/.test(s.line) ? s : null; });
  check('he takes The Brass Host: he waits for her word, and she sees him there', !!sat && /Alice's table/.test(sat.line) && !!seen && sat.instance === seen.instance, sat ? `${sat.line} · ${seen ? seen.line : ''}` : 'not seated');

  // ---- she begins
  const hers = await open(alice, 'Your table');
  check('her key opens her table: who is there, and the word to begin', !!hers && hers.items.join() === 'Begin with Bob' && /Bob \(The Brass Host\)/.test(hers.lead) && hers.close === 'Wait', hers ? `${hers.lead} [${hers.items.join(' | ')}]` : 'no list');
  await choose(alice, 'Begin with Bob');
  const begun = await until(async () => { const [a, b] = [await state(alice), await state(bob)]; return a && b && a.phase === 'play' && b.phase === 'play' && a.t && b.t ? [a, b] : null; }, 40000);
  check('she begins: both are at the same planet — the same empires somebody\'s, the same moment to begin', !!begun && begun[0].mask === ((1 << TIDE) | (1 << BRASS)) && begun[1].mask === begun[0].mask && begun[0].startAt === begun[1].startAt && begun[0].instance === begun[1].instance && begun[0].t.humans === 2 && begun[1].t.humans === 2,
    begun ? { mask: begun[0].mask, startAt: [begun[0].startAt, begun[1].startAt] } : 'not begun');

  // ---- her turn, on both pages
  const turn = await until(async () => { const [a, b] = [await state(alice), await state(bob)]; return a.t.turn === TIDE && b.t.turn === TIDE && /your turn/.test(a.line) ? [a, b] : null; }, 60000);
  check('the game plays the empire before hers, then it is her turn — on her page and on his, timed alike', !!turn && /Alice \(The Tide Wardens\) plays/.test(turn[1].line) && / left/.test(turn[0].line) && / left/.test(turn[1].line) && Math.abs(turn[0].t.left - turn[1].t.left) < 8 && turn[0].t.left <= TABLE.limit && turn[0].t.left > TABLE.limit - 90,
    turn ? `${turn[0].line} · ${turn[1].line}` : 'no turn');
  if (SHOTS) await bob.page.screenshot({ path: path.join(SHOTS, 'lands-two-bob-waits.png') });
  const home = HOMES[TIDE], before = turn[0].t;
  const mine = await open(alice, new RegExp(`^${LANDS[home].name} — yours`));
  check('her key opens what may be done at her home: raise, build, fortify, march, sail, end the turn', !!mine && mine.items.includes('Raise 1 army') && mine.items.includes('End the turn') && mine.items.some((l) => l.startsWith('March from here')), mine ? mine.items.join(' | ') : 'no list');
  await choose(alice, 'Raise 1 army');
  const raised = await until(async () => { const [a, b] = [await state(alice), await state(bob)]; return a.t.arm[home] === before.arm[home] + 1 && b.t.arm[home] === a.t.arm[home] && b.t.gold[TIDE] === a.t.gold[TIDE] ? [a, b] : null; }, 30000);
  check('the army she raises is on his page as on hers, and her gold is spent there too', !!raised && raised[0].t.gold[TIDE] === before.gold[TIDE] - EMPIRES[TIDE].army, raised ? `${raised[1].t.arm[home]} armies at ${LANDS[home].name}, ${raised[1].t.gold[TIDE]} gold` : 'not told');

  // (a march on the weakest neighbour she can reach by land: whatever the battle gives, it gives it on both pages)
  const goal = LANDS[home].next.filter((b) => wayBetween(TIDE, home, b)).sort((a, b) => before.arm[a] - before.arm[b])[0];
  await open(alice, new RegExp(`^${LANDS[home].name} — yours`));
  await choose(alice, 'March from here');
  await until(async () => { const s = await state(alice); return s && !s.menu; });
  await aimAt(alice, goal);
  const march = await open(alice, new RegExp(`^March from ${LANDS[home].name} to ${LANDS[goal].name}`));
  check('she means to march: aimed at a neighbour, her key says what stands there and what her chances are', !!march && march.items.some((l) => /^All \d+ arm/.test(l)) && march.items.includes('Not now'), march ? `${march.lead} [${march.items.join(' | ')}]` : 'no list');
  await choose(alice, 'All ');
  const fought = await until(async () => { const [a, b] = [await state(alice), await state(bob)]; return a.t.tell[0] > raised[0].t.tell[0] && a.t.tell[0] === b.t.tell[0] ? [a, b] : null; }, 30000);
  check('the battle is the same on both pages: who holds the land, and how many are left', !!fought && fought[0].t.own[goal] === fought[1].t.own[goal] && fought[0].t.arm[goal] === fought[1].t.arm[goal] && fought[0].t.arm[home] === fought[1].t.arm[home] && fought[0].t.tell[1] === fought[1].t.tell[1],
    fought ? `${LANDS[goal].name}: ${fought[0].t.own[goal] === TIDE ? 'hers' : 'held'}, ${fought[1].t.arm[goal]} there` : 'not told');
  if (SHOTS) await bob.page.screenshot({ path: path.join(SHOTS, 'lands-two-bob-sees.png') });

  // ---- she ends her turn: it is his
  await aimAt(alice, home);
  await open(alice, new RegExp(`^${LANDS[home].name} — yours`));
  await choose(alice, 'End the turn');
  const his = await until(async () => { const [a, b] = [await state(alice), await state(bob)]; return a.t.turn === BRASS && b.t.turn === BRASS && /your turn/.test(b.line) ? [a, b] : null; }, 30000);
  check('she ends her turn: it is his, on both pages', !!his && /Bob \(The Brass Host\) plays/.test(his[0].line), his ? `${his[0].line} · ${his[1].line}` : 'no turn');
  const bobs = await open(bob, new RegExp(`^${LANDS[HOMES[BRASS]].name} — yours`));
  check('his key opens his home: an army costs him two gold, not three', !!bobs && bobs.items.includes('Raise 3 armies') && bobs.items.includes('End the turn'), bobs ? bobs.items.join(' | ') : 'no list');
  await choose(bob, 'End the turn');
  // the empires of the game play the rest of the season and the first of the next: it is hers again
  const round = await until(async () => { const [a, b] = [await state(alice), await state(bob)]; return a.t.turn === TIDE && b.t.turn === TIDE && a.t.season === 1 && a.t.tell[0] === b.t.tell[0] ? [a, b] : null; }, 60000);
  check('he ends his: the empires of the game play, each page for itself — and the two planets still add up alike', !!round && round[0].t.tell[1] === round[1].t.tell[1] && round[0].t.tell[0] > his[0].t.tell[0] + 4, round ? `${round[0].t.tell[0]} orders played on each, summer of the year ${round[0].t.year}` : 'apart, or not there');

  // ---- Bob leaves
  await bob.page.evaluate(() => window.__mmf.labGames.lands.leave());
  const left = await until(async () => { const a = await state(alice); return a.t.gone[BRASS] ? a : null; }, 30000);
  // (her page says it as it next draws a picture)
  const told = (await until(async () => { const n = await alice.page.evaluate(() => window.__notes.filter((t) => /has left/.test(t))); return n.length ? n : null; }, 10000)) || [];
  check('Bob leaves: Alice is told at once, and the game plays his empire from there', !!left && told.length === 1 && /Bob has left: the game plays The Brass Host/.test(told[0]), told.join(' | ') || 'no note');
  const untimed = await until(async () => { const a = await state(alice); return a.t.humans === 1 && !/ left/.test(a.line) ? a : null; }, 10000);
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
