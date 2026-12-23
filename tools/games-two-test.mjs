// Checks of five games played by two — Look Both Ways, The Rusty Herd, Up the Tall Tree, Higher Ground, Wet Paint —
// with two browsers in one room of the game as built, on the game's own server (rooms, relay): what one browser
// alone cannot show. Switched on as the owner does, Alice and Bob ask together at each arch, and each game is
// played by its own player on both pages. In the three races they leave with the same start, each page counts the
// other in its run, and sees the other's robot where the other's page has it. At the board game they sit at one
// table, a seat each; the turns one page makes are played by the other, to the end: the same board, the same
// winner, and no robot had to stand in. In the yard of the paintball — they come as a match ends, and play the
// whole of the next — they are in the same match, in two teams; the
// balls of one fly on the other's page, a bot one of them paints is out on both, and who is painted is counted by
// who fired.
// (the board game stands in the valley: a third thing is checked of it — who only stands by the board sees the game
// it plays by itself, then the table of whoever plays)
// usage: node tools/games-two-test.mjs [id …] [--q=low] [--shots=<folder>]   (cross herd tree high paint; all when none is named)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';
import { freePort } from './lib/net.mjs';
import { PAINT } from '../src/world/zones/games/paint/rules.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split(/=(.*)/s); return [k, v ?? true]; }));
const ALL = ['cross', 'herd', 'tree', 'high', 'paint'], named = process.argv.slice(2).filter((a) => !a.startsWith('--')), GAMES = named.length ? ALL.filter((id) => named.includes(id)) : ALL;
const SHOTS = opt.shots ? path.resolve(String(opt.shots)) : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const [W, H] = SHOTS ? [960, 540] : [720, 420]; // (a small page draws faster: two browsers share this machine)
const results = [], T0 = Date.now();
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}  (${Math.round((Date.now() - T0) / 1000)} s)`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, every = 200) => { for (const end = Date.now() + ms; ;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await sleep(every); } };
const KEY = 'games-two-key';
const NAMES = { cross: 'Look Both Ways', herd: 'The Rusty Herd', tree: 'Up the Tall Tree', high: 'Higher Ground', paint: 'Wet Paint' };

await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } }); // (__TEST__: the game leaves window.__mmf on the page)
const PORT = await freePort(), store = path.join(ROOT, 'tools/preview/games-two-store.json');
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
  await page.goto(`http://127.0.0.1:${PORT}/?q=${opt.q || 'low'}&room=pair`);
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
/** Asks at the arch of game `game`; the game's own player plays from then on unless `hands` is true. Returns the number of the start one left with. */
const start = (v, game, hands = false) => v.page.evaluate(([game, hands]) => { const a = window.__mmf, l = a.labGames[game], g = l.game.gate; a.player.teleport(g.x, g.z, g.yaw); a.player.grounded = true; const run = l.start(); if (run && !hands) run.auto = true; return run ? (Number.isFinite(run.instance) ? run.instance : run.start.n) : null; }, [game, hands]);
const leave = (v, game) => v.page.evaluate((game) => { const l = window.__mmf.labGames[game]; if (l.run()) l.leave(); }, game);
/** Who the page counts in its own run of `game`, and where it sees them: [{ id, name, x, y, z }]. */
const mates = (v, game) => v.page.evaluate((game) => window.__mmf.labGames[game].game.crowd.of().filter((m) => m.mine).map((m) => ({ id: m.id, name: m.peer.name, x: m.peer.x, y: m.peer.y, z: m.peer.z, visible: !!m.peer.visible })), game);
const where = (v) => v.page.evaluate(() => { const p = window.__mmf.player.pos; return { x: p.x, y: p.y, z: p.z }; });
/** Waits until the next start of `game` is a few seconds off — so that two who ask one after the other leave together. */
const together = async (v, game) => { for (let k = 0; k < 60; k++) { const wait = await v.page.evaluate((game) => window.__mmf.labGames[game].game.nextStart().wait, game); if (wait > 5) return wait; await sleep(700); } return 0; };

try {
  const [alice, bob] = await Promise.all([visitor('Alice', 2), visitor('Bob', 3)]);
  const both = await until(async () => { const [a, b] = [await id(alice), await id(bob)]; return a && b && a !== b && await knows(alice, b) && await knows(bob, a) ? [a, b] : null; }, 60000);
  check('Alice and Bob are in one room of the game as built, through its relay', !!both, both ? `visitors ${both[0]} and ${both[1]}` : 'timeout');
  const [A, B] = both;
  const set = await release(Object.fromEntries(GAMES.map((g) => [g, true])));
  const on = await until(async () => { for (const v of [alice, bob]) if (!(await v.page.evaluate((games) => games.every((g) => !!window.__mmf.labGames?.[g]), GAMES))) return false; return true; }, 180000);
  check(`switched on by the owner, both have ${GAMES.length === 1 ? 'the game' : `the ${GAMES.length} games`} at once — no refresh`, set.status === 200 && !!on, GAMES.join(', '));

  // ---- the three races: the same start, each in the other's run, each seen where the other's page has them
  for (const game of GAMES.filter((g) => ['cross', 'herd', 'tree'].includes(g))) {
    await together(alice, game);
    const [na, nb] = [await start(alice, game), await start(bob, game)];
    const seen = await until(async () => {
      const [ma, mb, pa, pb] = [await mates(alice, game), await mates(bob, game), await where(alice), await where(bob)];
      const b = ma.find((m) => m.id === B), a = mb.find((m) => m.id === A);
      // (each page puts the other's robot where the relay last said it was: a moment behind — a few metres, at a run)
      return a && b && a.visible && b.visible && Math.hypot(b.x - pb.x, b.z - pb.z) < 14 && Math.hypot(a.x - pa.x, a.z - pa.z) < 14 ? { ab: Math.hypot(b.x - pb.x, b.z - pb.z), ba: Math.hypot(a.x - pa.x, a.z - pa.z), far: Math.hypot(pa.x, pa.z) } : null;
    }, 60000);
    check(`${NAMES[game]}: they ask together and leave with the same start; each page counts the other in its run, and sees the other's robot where the other's page has it`, na !== null && na === nb && !!seen,
      seen ? `start ${na}; each sees the other within ${Math.max(seen.ab, seen.ba).toFixed(1)} m of where they are, ${Math.round(seen.far)} m out at sea` : `starts ${na} and ${nb}; ${JSON.stringify([await mates(alice, game), await mates(bob, game)])}`);
    if (SHOTS) await alice.page.screenshot({ path: path.join(SHOTS, `two-${game}.png`) });
    await leave(alice, game); await leave(bob, game);
    await sleep(600);
  }

  // ---- the board game: one table, a seat each; the turns of one page are played by the other, to the end
  if (GAMES.includes('high')) {
    await together(alice, 'high');
    const [na, nb] = [await start(alice, 'high'), await start(bob, 'high')];
    const table = (v) => v.page.evaluate(() => { const run = window.__mmf.labGames.high.run(), S = run && run.state, g = S && S.game; return run && g ? { me: S.me, seats: S.seats.map((s) => ({ name: s.name, robot: !!s.robot })), n: g.n, turn: g.turn, winner: g.winner, h: g.h.join(''), made: g.made.slice(), over: run.over } : null; });
    const sat = await until(async () => { const [a, b] = [await table(alice), await table(bob)]; return a && b ? [a, b] : null; }, 60000);
    check('Higher Ground: they ask together and sit at one table — a seat each, and no robot', na === nb && !!sat && sat[0].n === 2 && sat[1].n === 2 && sat[0].me !== sat[1].me && sat[0].seats.every((s) => !s.robot) && sat[0].seats[sat[1].me].name === 'Bob' && sat[1].seats[sat[0].me].name === 'Alice',
      sat ? `Alice sits at ${sat[0].me}, Bob at ${sat[1].me}` : `tables ${na} and ${nb}`);
    // (the two pages may hold the end of the game for a few seconds only: it is read as soon as both have it)
    let last = null;
    const ended = await until(async () => { const [a, b] = [await table(alice), await table(bob)]; if (a && b) last = [a, b]; return a && b && a.winner >= 0 && b.winner >= 0 ? [a, b] : null; }, 420000, 300);
    check('…the turns one page makes are played by the other, to the end: the same board, the same winner', !!ended && ended[0].winner === ended[1].winner && ended[0].h === ended[1].h && ended[0].made.join() === ended[1].made.join(),
      ended ? `${ended[0].seats[ended[0].winner].name === 'You' ? 'Alice' : 'Bob'} wins after ${ended[0].made.join(' and ')} turns` : `not ended: ${JSON.stringify(last)}`);
    check('…and no robot had to stand in for either of them', !!ended && ended[0].seats.every((s) => !s.robot) && ended[1].seats.every((s) => !s.robot), ended ? 'both there to the end' : '');
    if (SHOTS) await bob.page.screenshot({ path: path.join(SHOTS, 'two-high.png') });
    await leave(alice, 'high'); await leave(bob, 'high');
    // ---- the board stands in the valley: who only stands by it sees what is played on it
    const seen = (v) => v.page.evaluate(() => { const g = window.__mmf.labGames.high.game, W = g.watching; return W && W.game ? { live: W.live, h: W.game.h.join(''), n: W.game.n, names: W.names.slice(), robots: (g.robots || []).filter((r) => r.c.root.visible).length } : null; });
    await bob.page.evaluate(() => { const a = window.__mmf, g = a.labGames.high.game.gate; a.player.teleport(g.x + 7, g.z + 1.5, g.yaw); a.player.grounded = true; });
    const idle = await until(async () => { const w = await seen(bob); return w && !w.live ? w : null; }, 40000, 300);
    check('Higher Ground: nobody plays — who stands by the board sees the game it plays by itself, two robots a side', !!idle && idle.n === 2 && idle.robots === 4, idle ? `its towers: ${idle.h}` : 'nothing shown');
    await start(alice, 'high');
    let lastSeen = null;
    const live = await until(async () => { const [w, t] = [await seen(bob), await table(alice)]; lastSeen = [w, t]; return w && w.live && t && /[1-9]/.test(t.h) && w.h === t.h ? [w, t] : null; }, 150000, 250);
    const her = live ? await bob.page.evaluate(() => window.__mmf.labGames.high.game.crowd.of().map((m) => ({ name: m.peer.name, visible: !!m.peer.visible && !m.peer.hidden }))) : [];
    check('…somebody plays — who stands by sees their table: the same towers, and the player at their side of the board', !!live && live[0].names.includes('Alice') && her.some((m) => m.name === 'Alice' && m.visible),
      live ? `Alice's towers ${live[1].h}, as Bob sees them ${live[0].h}` : `not seen: ${JSON.stringify(lastSeen)}`);
    await leave(alice, 'high');
    await sleep(600);
  }

  // ---- the paintball: one match, two teams; balls, bots and hits from page to page
  if (GAMES.includes('paint')) {
    const yard = (v) => v.page.evaluate(() => { const run = window.__mmf.labGames.paint.run(), S = run && run.state; return run ? { n: S.n, team: S.team, phase: S.phase, hits: S.hits, botHits: S.botHits, outs: S.outs.slice(), heard: S.heard || 0, botOut: [...S.botOut].filter(([, o]) => o.told).map(([k]) => k), scores: S.scores.slice(), teams: S.yard.teams, line: run.line } : null; });
    // (a whole match is wanted, whatever the time is: they come as one ends — the yard keeps whoever comes then for the next)
    await until(() => alice.page.evaluate(([round, play]) => { const t = (window.__mmf.labGames.paint.game.clock() / 1000) % round; return t > play - 16 && t < round - 14; }, [PAINT.round, PAINT.play]), PAINT.round * 1000 + 20000, 500);
    // (they come by their own hands, so that each hears the other before a team is taken; then their players play)
    await start(alice, 'paint', true);
    await until(async () => (await yard(alice))?.team >= 0, 20000);
    await start(bob, 'paint', true);
    const teams = await until(async () => { const [a, b] = [await yard(alice), await yard(bob)]; return a && b && a.team >= 0 && b.team >= 0 ? [a, b] : null; }, 30000);
    check('Wet Paint: they come to the yard one after the other — the same match, and the second on the team that has the fewest', !!teams && teams[0].n === teams[1].n && teams[0].team !== teams[1].team, teams ? `match ${teams[0].n}, ${teams[0].teams} teams: Alice ${teams[0].team}, Bob ${teams[1].team}` : 'no teams');
    for (const v of [alice, bob]) await v.page.evaluate(() => { window.__mmf.labGames.paint.run().auto = true; });
    const played = await until(async () => {
      const [a, b] = [await yard(alice), await yard(bob)];
      if (!a || !b) return null;
      // (a bot of one's own team that another page says it painted — the bots' own fight, which every page plays by the clock, is not told)
      const told = a.botOut.some((k) => Math.floor(k / 8) === a.team) || b.botOut.some((k) => Math.floor(k / 8) === b.team);
      return a.heard > 0 && b.heard > 0 && told ? [a, b] : null;
    }, (PAINT.round + 60) * 1000, 400);
    check('…the balls of one fly on the other\'s page, and a bot one of them paints is out on both', !!played, played ? `Alice heard ${played[0].heard} balls, Bob ${played[1].heard}; ${played[0].line}` : JSON.stringify([await yard(alice), await yard(bob)]));
    if (SHOTS) await bob.page.screenshot({ path: path.join(SHOTS, 'two-paint.png') });
    // (who is painted says so, and who fired counts it: one's hits on players are never more than the other was painted by one's team)
    const hit = await until(async () => { const [a, b] = [await yard(alice), await yard(bob)]; return a && b && (a.hits > 0 || b.hits > 0 || a.phase === 'over') ? [a, b] : null; }, 200000, 400);
    check('…who is painted says so, and who fired counts it — never more than the other says', !!hit && hit[0].hits <= hit[1].outs[hit[0].team] && hit[1].hits <= hit[0].outs[hit[1].team], hit ? `Alice painted Bob ${hit[0].hits} time(s), Bob says the ${['Red', 'Blue', 'Yellow'][hit[0].team]}s painted him ${hit[1].outs[hit[0].team]}; Bob painted Alice ${hit[1].hits}` : 'nothing told');
    await leave(alice, 'paint'); await leave(bob, 'paint');
  }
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
