// Checks of the arena (src/extras/arena.js) with two browsers in one room of the game as built: the site is built,
// the game's own server started (rooms, relay), and Alice and Bob walk in. As delivered there is no arena and
// nothing of the RPG is fetched. Switched on as the owner does: the ring stands before the wall of thanks; Alice walks in under
// the arch — the RPG's files are fetched then, in her browser only. Alone, she is offered the first champion of the
// fair: it steps in, comes for her and strikes, she strikes back, it falls, the next one is offered; that one is
// called and given up (and at the end: one is called, and goes the moment Bob walks in). She spars with machines
// while Bob watches from the gallery (he sees her powers); Bob walks in: both choose, both say ready, and the round begins three seconds
// later, not thirty. Alice's casts take Bob's shield on Bob's own page, her ice stops him where he stands, his fire
// reaches her; she takes him down: he is put on the gallery, out of the round, and she has won it.
// usage: node tools/arena-two-test.mjs [--q=low] [--shots=<folder>]   (--shots: pictures of what each sees)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';
import { freePort } from './lib/net.mjs';
import { ARENA, AT, PHASE, KIND } from '../src/world/zones/games/arena/rules.js';
import { CHAMPION, LADDER } from '../src/world/zones/games/arena/champion.js';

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
const KEY = 'arena-test-key', GATE = [ARENA.x - 13.8, ARENA.z]; // (where one asks: on the gallery, before the arch — world/zones/games/arena/Ring.js)

await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } }); // (__TEST__: the game leaves window.__mmf on the page)
const PORT = await freePort(), store = path.join(ROOT, 'tools/preview/arena-test-store.json');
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
  await page.goto(`http://127.0.0.1:${PORT}/?q=${opt.q || 'low'}&room=ring`);
  await page.waitForSelector('.card.ready', { timeout: 300000 });
  await page.mouse.click(5, 5); // (the story told as the page opens is cut short)
  await page.fill('#mmf-name', name, { timeout: 180000 });
  await page.click(`.swatches button:nth-child(${swatch})`);
  await page.click('.go');
  await page.waitForFunction(() => window.__mmf && window.__mmf.input.enabled, null, { timeout: 120000 });
  return { name, page, context };
}
const put = (v, x, z, yaw = 0, y = null) => v.page.evaluate(([x, z, yaw, y]) => { const a = window.__mmf; a.player.teleport(x, z, yaw, y); a.player.grounded = true; a.rig.snap(a.player.pos, yaw + Math.PI); }, [x, z, yaw, y]);
/** What a visitor's own browser says of it. */
const state = (v) => v.page.evaluate(() => {
  const a = window.__mmf, r = a.arena, b = r && r.brawl, p = a.player, h = b && b.link.hero;
  return { id: (a.presence && a.presence.id) || 0, built: !!r, ring: !!a.world.scene.getObjectByName('arena'), rpg: performance.getEntriesByType('resource').filter((e) => /assets\/rpg-/.test(e.name)).length, at: r ? r.round.mine.at : -1, phase: r ? r.round.phase : -1, round: r ? r.round.round : 0, t0: r ? r.round.t0 : 0,
    n: r ? r.round.list().length : 0, lobby: !!document.querySelector('.arena-lobby.on'), readyText: document.querySelector('.arena-ready')?.textContent || '', who: [...document.querySelectorAll('.arena-who span')].map((s) => s.textContent), head: document.querySelector('.arena-lobby header span')?.textContent || '',
    cls: h ? h.cls : '', slots: h ? h.slots.slice() : [], hero: h ? [Math.round(h.integrity), Math.round(h.shield), h.integrityMax, h.shieldMax] : null, live: !!(b && b.live), on: !!(b && b.on), frozen: !!(b && b.link.now < b.frozenUntil), frost: document.documentElement.classList.contains('arena-frozen'),
    bars: document.documentElement.classList.contains('rpg-fighting'), rivals: b ? [...b.link.rivals.values()].map((q) => ({ id: q.id, cls: q.cls, hp: +q.hp.toFixed(3) })) : [], dead: p.dead ? p.dead.cause : '', pos: [p.pos.x, p.pos.y, p.pos.z].map((n) => +n.toFixed(2)), inside: r ? r.ring.inside(p.pos.x, p.pos.z) : false,
    sparring: r ? r.sparring() : false, won: r ? r.won : 0, run: document.querySelector('.hud .run')?.textContent || '', sent: window.__sent ? window.__sent.length : 0, heard: window.__heard ? { ...window.__heard } : null, now: Date.now() };
});
/** The action key, where one stands: what it offers — and, with `go`, done. */
const action = (v, go = false) => v.page.evaluate((go) => { const a = window.__mmf; for (const src of a.world.actionSources) { const o = src(a.player); if (o) { if (go) o.run(); return o.label; } } return ''; }, go);
/** From now on, on that page: what it sends of the arena is counted, and what its fight is told is kept by sort. */
const listen = (v) => v.page.evaluate((KIND) => {
  const a = window.__mmf, p = a.presence, send = p.sendThing.bind(p);
  window.__sent = [];
  p.sendThing = (kind, run, d) => { if (kind === KIND) window.__sent.push([performance.now(), run & 15]); return send(kind, run, d); };
}, KIND);
const tap = (v) => v.page.evaluate(() => { const b = window.__mmf.arena.brawl; if (!b || window.__heard) return; window.__heard = { ghostCasts: 0, hurt: 0, hits: 0 }; const heard = b._heard.bind(b); b._heard = (ev) => { if (ev.e === 'cast' && ev.who >= 1000) window.__heard.ghostCasts++; if (ev.e === 'hurt' && ev.who === 1) window.__heard.hurt++; if (ev.e === 'hit' && ev.by === 1) window.__heard.hits++; return heard(ev); }; });
/** A hand at the keys of that page, frame after frame: it looks at the nearest of the others (or of the machines) and holds these powers down. `slots` empty: it lets go. */
const hands = (v, slots) => v.page.evaluate((slots) => {
  const a = window.__mmf, b = a.arena.brawl;
  window.__hands = slots;
  if (window.__handsOn) return;
  window.__handsOn = true;
  const tick = () => {
    const want = window.__hands;
    if (want && want.length && b.live) {
      let best = null, d = 1e9;
      for (const q of b.link.monsters.values()) { if (q.dead) continue; const k = Math.hypot(q.x - a.player.pos.x, q.z - a.player.pos.z); if (k < d) { d = k; best = q; } }
      if (best) { const yaw = Math.atan2(best.x - a.player.pos.x, best.z - a.player.pos.z); a.rig.yaw = yaw + Math.PI; a.rig.pitch = -0.1; a.player.yaw = yaw; }
      for (let i = 0; i < 6; i++) { const on = want.includes(i); if (on && !b.held[i]) b.fresh[i] = true; b.held[i] = on; }
    } else if (b.held.some(Boolean)) b.held.fill(false);
    requestAnimationFrame(tick);
  };
  tick();
}, slots);

try {
  const [alice, bob] = await Promise.all([visitor('Alice', 2), visitor('Bob', 3)]);
  const knows = (v, id) => v.page.evaluate((id) => { const p = window.__mmf.presence; return p.mode === 'online' && p.peers.has(id); }, id);
  const both = await until(async () => { const [a, b] = [await state(alice), await state(bob)]; return a.id && b.id && a.id !== b.id && await knows(alice, b.id) && await knows(bob, a.id) ? [a, b] : null; }, 60000);
  check('Alice and Bob are in one room of the game as built, through its relay', !!both, both ? `visitors ${both[0].id} and ${both[1].id}` : 'timeout');
  const A = both[0].id, B = both[1].id;

  // ---------------------------------------------------------------- off, as the game is delivered
  await put(alice, GATE[0], GATE[1], Math.PI / 2);
  const off = await state(alice), offer0 = await action(alice);
  check('as the game is delivered there is no arena: nothing on the slope before the wall, nothing to ask, nothing of the RPG fetched', !off.built && !off.ring && off.rpg === 0 && !/arena/i.test(offer0), { offer: offer0, rpg: off.rpg, y: off.pos[1] });

  // ---------------------------------------------------------------- switched on, as the owner does on /admin
  const set = await release({ arena: true });
  const on = await until(async () => (await state(alice)).ring && (await state(bob)).ring, 90000);
  await put(alice, GATE[0], GATE[1], Math.PI / 2, ARENA.floor);
  await put(bob, GATE[0] - 0.5, GATE[1] + 4, Math.PI / 2, ARENA.floor);
  let a = await state(alice), b = await state(bob);
  check('switched on by the owner, the ring stands before the wall of thanks in every browser at once — and still nothing of the RPG is fetched', set.status === 200 && !!on && a.built && b.built && a.rpg === 0 && b.rpg === 0 && Math.abs(a.pos[1] - ARENA.floor) < 0.05, { y: a.pos[1] });
  await listen(alice); await listen(bob);

  // ---------------------------------------------------------------- Alice walks in, alone
  const offer = await action(alice, true);
  a = await until(async () => { const s = await state(alice); return s.at === AT.lobby && s.lobby ? s : null; }, 90000);
  b = await state(bob);
  check('under the arch the action key lets Alice into the ring: she stands on its floor, the panel is open — and the RPG\'s files are fetched now, in her browser only', offer === 'Enter the arena' && !!a && a.inside && a.rpg > 0 && b.rpg === 0 && a.hero && a.hero[2] === 900, a ? { rpgFiles: a.rpg, hero: a.hero, head: a.head } : 'not in');
  await tap(alice);

  // ---------------------------------------------------------------- alone: the champions of the fair
  // (the floor is kept bare meanwhile — `arena.bare` —: whether a champion gets round a stone in time is the clock's doing)
  await alice.page.evaluate(() => { window.__mmf.arena.bare = true; });
  /** What a page knows of the champions: the bout that is on, what its panel offers, how far up the ladder it is. */
  const champ = (v) => v.page.evaluate((ID) => {
    const m = window.__mmf, r = m.arena, k = r && r.bout(), q = (sel) => document.querySelector(sel);
    return { on: !!k, name: k ? k.def.name : '', robot: !!(k && k.robot && k.robot.root.parent), tag: k ? k.tag.textContent : '', left: k ? k.champ.left : 0, whole: k ? k.champ.whole : 0, far: k ? Math.hypot(k.at.x - m.player.pos.x, k.at.z - m.player.pos.z) : 0,
      seen: r && r.brawl && r.brawl.link.rivals.has(ID) ? +r.brawl.link.rivals.get(ID).hp.toFixed(3) : -1, button: q('.arena-champ') ? `${q('.arena-champ').textContent}${q('.arena-champ').hidden ? ' (hidden)' : ''}` : '',
      ladder: [...document.querySelectorAll('.arena-ladder button')].map((e) => `${e.textContent}${e.disabled ? ' (shut)' : ''}`), beat: r ? r.beat : 0, rung: r ? r.ladder() : null, stored: localStorage.getItem('mmf.arena.rung') };
  }, CHAMPION);
  const offered = await champ(alice);
  await alice.page.click('.arena-champ');
  const met = await until(async () => { const s = await champ(alice); return s.on && s.robot ? s : null; }, 30000);
  a = await state(alice);
  check('alone, the panel offers the first of the champions of the fair, and none of those after it; asked for, it steps into the ring — its robot on the floor, its name over it — and the bout is on: the bars up, the hands on the powers',
    offered.button === `Fight ${LADDER[0].name}` && offered.ladder.length === LADDER.length && !/shut/.test(offered.ladder[0]) && offered.ladder.slice(1).every((l) => /shut/.test(l)) && !!met && met.name === LADDER[0].name && met.tag === LADDER[0].name && met.far > 4
    && a.live && a.bars && !a.lobby && a.at === AT.lobby && a.rivals.length === 1 && a.rivals[0].id === CHAMPION && a.run.includes(LADDER[0].name), { offered: offered.button, ladder: offered.ladder, met: met ? { name: met.name, far: +met.far.toFixed(1) } : 'nobody came', run: a.run });
  // it comes for her and strikes
  const hit = await until(async () => { const s = await state(alice); return s.heard.ghostCasts > 0 && s.heard.hurt > 0 && s.hero[0] + s.hero[1] < s.hero[2] + s.hero[3] - 5 ? s : null; }, 120000);
  check('it comes for her and strikes: she sees its powers, and her own hero takes what they take', !!hit, hit ? { itsCasts: hit.heard.ghostCasts, hero: hit.hero } : 'nothing reached her');
  // she strikes back
  await hands(alice, [0, 1, 2, 3, 4]);
  const struck = await until(async () => { const s = await champ(alice); return s.on && s.left < s.whole - 30 && s.seen >= 0 && s.seen < 0.99 ? s : null; }, 120000);
  const bobs = await champ(bob);
  b = await state(bob);
  check('she strikes back: what her powers take is taken from the champion\'s own hero, and her page shows what it has left — a bout of her own page: Bob\'s knows no champion',
    !!struck && !bobs.on && b.rivals.every((q) => q.id !== CHAMPION), struck ? { left: Math.round(struck.left), of: struck.whole, shown: struck.seen } : 'nothing struck it');
  // (the checks do not wait for the end of a bout: the champion is left with next to nothing)
  await alice.page.evaluate(() => { const h = window.__mmf.arena.bout().champ.hero; h.shield = 0; h.integrity = 1; });
  const fallen = await until(async () => { const s = await champ(alice); return s.beat === 1 ? s : null; }, 60000);
  await hands(alice, []);
  const next = await until(async () => { const s = await champ(alice); return !s.on && (await state(alice)).lobby ? s : null; }, 30000);
  check('the champion falls: the panel comes back and offers the next one — and the browser remembers how far up the ladder she is', !!fallen && fallen.stored === '1' && !!next && next.button === `Fight ${LADDER[1].name}` && /✓/.test(next.ladder[0]) && !/shut/.test(next.ladder[1]) && /shut/.test(next.ladder[2]) && next.rung.beaten === 1 && next.rung.offered === 1,
    next ? { offered: next.button, ladder: next.ladder, stored: next.stored } : 'it did not fall');
  // the next one: called, and given up
  await alice.page.click('.arena-champ');
  const second = await until(async () => { const s = await champ(alice); return s.on ? s : null; }, 30000);
  const giveUp = await action(alice, true);
  const gone = await until(async () => { const s = await champ(alice); return !s.on && (await state(alice)).lobby ? s : null; }, 30000);
  a = await state(alice);
  check('she calls the next one, and gives the bout up with the action key: the champion goes, the panel is back, her hero whole again', !!second && second.name === LADDER[1].name && giveUp === 'Give up the bout' && !!gone && !a.live && a.hero[0] === a.hero[2] && a.hero[1] === a.hero[3] && a.rivals.length === 0 && a.at === AT.lobby,
    { second: second ? second.name : 'nobody came', key: giveUp, hero: a.hero });
  await alice.page.evaluate(() => { window.__mmf.arena.bare = false; });

  // she spars with machines; Bob, on the gallery, sees her powers
  await alice.page.click('.arena-spar');
  await hands(alice, [0, 1, 2, 3, 4]);
  const sparred = await until(async () => { const s = await state(alice); return s.sparring && s.heard && s.heard.hits > 3 ? s : null; }, 90000);
  const watching = await until(async () => { await tap(bob); const s = await state(bob); return s.rpg > 0 && s.heard && s.heard.ghostCasts > 0 ? s : null; }, 90000);
  check('alone, she spars with machines: the round is not called, her powers strike them', !!sparred && sparred.live && sparred.phase === PHASE.lobby && !sparred.lobby, sparred ? { hits: sparred.heard.hits, run: sparred.run } : 'no spar');
  check('Bob, on the gallery, is shown her powers — the RPG is fetched for him then — without being in the round: no bars, no hands on the powers', !!watching && watching.at === AT.out && !watching.on && !watching.bars && watching.rivals.length === 1 && watching.rivals[0].id === A, watching ? { casts: watching.heard.ghostCasts, rivals: watching.rivals } : 'saw nothing');

  // ---------------------------------------------------------------- Bob walks in: the lobby
  await put(bob, GATE[0], GATE[1], Math.PI / 2, ARENA.floor);
  await action(bob, true);
  b = await until(async () => { const s = await state(bob); return s.at === AT.lobby && s.lobby && s.n === 2 ? s : null; }, 60000);
  a = await until(async () => { const s = await state(alice); return !s.sparring && s.lobby && s.n === 2 && s.t0 > 0 ? s : null; }, 60000);
  await hands(alice, []);
  const left = a ? a.t0 - a.now / 1000 : 0;
  check('Bob walks in: Alice\'s spar stops, both are in the lobby, each sees the other in its panel — and thirty seconds are counted', !!a && !!b && a.who.length === 2 && b.who.length === 2 && left > 12 && left <= 30.5 && /begins in/.test(a.head), a ? { left: +left.toFixed(1), alice: a.who, bob: b ? b.who : [] } : 'no lobby');
  // Alice chooses with the mouse: another class, and one power for another
  await alice.page.click('.arena-classes button[data-cls="cryo"]');
  await alice.page.click('.arena-tile[data-power="coldsnap"]'); // (one power off…)
  const three = await state(alice);
  await alice.page.click('.arena-tile[data-power="icearmor"]'); // (…another on)
  a = await state(alice);
  b = await until(async () => { const s = await state(bob); return s.rivals.some((q) => q.id === A && q.cls === 'cryo') && s.who.some((w) => /Alice · Cryomancer/.test(w)) ? s : null; }, 20000);
  check('Alice takes another class with the mouse, one power off and another on (with three, she cannot say she is ready) — and Bob\'s page knows what she is', a.cls === 'cryo' && /Choose four/.test(three.readyText) && a.slots.join() === 'shard,spike,frostnova,blizzard,icearmor,zero' && a.readyText === 'Ready' && !!b, { slots: a.slots, bobSees: b ? b.who : 'nothing' });
  // the cover of the ring: the same things at the same places in both browsers, as the clock they share says. Then
  // the ring is kept bare for the fight that follows (`arena.bare`): what stands between two robots is the clock's
  // doing, and whether a dart gets through must not be a matter of the minute the checks are run at
  const coverOf = (v) => v.page.evaluate(() => window.__mmf.arena.cover().map((c) => [c.k, c.n, c.kind, +c.x.toFixed(2), +c.z.toFixed(2)]));
  const [ca, cb] = [await coverOf(alice), await coverOf(bob)], same = ca.filter((c) => cb.some((d) => d.join() === c.join())).length;
  check('what stands on the floor of the ring is the same in both browsers: the same stones, mounds and trees at the same places, by the clock they share', ca.length === 9 && cb.length === 9 && same >= 7, `${same} of ${ca.length} the same at that moment: ${ca.map((c) => c[2]).join(' ')}`);
  for (const v of [alice, bob]) await v.page.evaluate(() => { window.__mmf.arena.bare = true; });
  await alice.page.click('.arena-ready');
  await sleep(1500);
  const one = await state(alice);
  await bob.page.click('.arena-ready');
  const t1 = Date.now();
  a = await until(async () => { const s = await state(alice); return s.at === AT.fighting ? s : null; }, 20000, 60);
  b = await until(async () => { const s = await state(bob); return s.at === AT.fighting ? s : null; }, 20000, 60);
  const waited = (Date.now() - t1) / 1000, apart = a && b ? Math.hypot(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2]) : 0;
  check('one is ready: nothing yet; both are: the round begins three seconds later, not thirty — each on its side of the ring, the bars up, the hands on the powers', one.at === AT.ready && one.phase === PHASE.lobby && !!a && !!b && waited < 9 && apart > 10 && a.live && b.live && a.bars && !a.lobby && a.round === 1 && b.round === 1, { waited: +waited.toFixed(1), apart: +apart.toFixed(1) });
  await tap(bob);

  // ---------------------------------------------------------------- the round
  // (Bob looks at Alice — and stands there)
  await bob.page.evaluate((A) => { const a = window.__mmf, q = a.arena.brawl.link.rivals.get(A).dummy, yaw = Math.atan2(q.x - a.player.pos.x, q.z - a.player.pos.z); a.rig.yaw = yaw + Math.PI; a.rig.pitch = -0.1; a.player.yaw = yaw; }, A);
  const whole = (await state(bob)).hero;
  await hands(alice, [0]);
  b = await until(async () => { const s = await state(bob); return s.hero[1] < whole[1] - 20 && s.heard.ghostCasts > 1 ? s : null; }, 60000);
  a = await until(async () => { const s = await state(alice); return s.rivals[0] && s.rivals[0].hp < 0.995 ? s : null; }, 20000);
  check('Alice holds her first power on Bob: his shield goes down on his own page, he sees her darts come, and her page shows what he has left', !!b && !!a && b.hero[0] === whole[0] && b.heard.hurt > 0, b && a ? { bobShield: [whole[1], b.hero[1]], dartsSeen: b.heard.ghostCasts, aliceSees: a.rivals[0].hp } : 'nothing struck');
  // her spear of ice stops him where he stands
  // (it lasts under a second: Bob's own page waits for it, and pushes the stick while it lasts)
  const iced = bob.page.evaluate(() => new Promise((res) => {
    const a = window.__mmf, b = a.arena.brawl, p = a.player, t0 = performance.now();
    let from = null, frost = false, frames = 0;
    const tick = () => {
      const frozen = b.link.now < b.frozenUntil;
      if (frozen && !from) from = [p.pos.x, p.pos.z, b.frozenUntil - b.link.now];
      if (frozen) { a.input.move.y = 1; frames++; frost = frost || document.documentElement.classList.contains('arena-frozen'); }
      else if (from) { a.input.move.y = 0; res({ frozen: true, secs: +from[2].toFixed(2), frames, frost, walked: +Math.hypot(p.pos.x - from[0], p.pos.z - from[1]).toFixed(2), on: b.on }); return; }
      if (performance.now() - t0 > 40000) { res({ frozen: false }); return; }
      requestAnimationFrame(tick);
    };
    tick();
  }));
  await hands(alice, [1]);
  const froze = await iced;
  await hands(alice, []);
  const thawed = await until(async () => { const s = await state(bob); return !s.frozen && !s.frost ? s : null; }, 15000, 60);
  check('her spear of ice stops him where he stands — the stick does nothing while it lasts, under two seconds —, and he thaws', froze.frozen && froze.frost && froze.frames > 0 && froze.secs > 0.3 && froze.secs <= 1.61 && froze.walked < 0.25 && !!thawed, froze);
  // Bob answers: a fireball, with the key
  const before = (await state(alice)).hero, hurtBefore = (await state(alice)).heard.hurt;
  await bob.page.evaluate((A) => { const a = window.__mmf, q = a.arena.brawl.link.rivals.get(A).dummy, yaw = Math.atan2(q.x - a.player.pos.x, q.z - a.player.pos.z); a.rig.yaw = yaw + Math.PI; a.rig.pitch = -0.1; a.player.yaw = yaw; }, A);
  await bob.page.mouse.click(W / 2, H / 2, { button: 'right' });
  a = await until(async () => { const s = await state(alice); return s.hero[1] < before[1] && s.heard.hurt > hurtBefore ? s : null; }, 30000);
  check('Bob answers with the right button of his mouse: his fireball takes Alice\'s shield on her page', !!a, a ? { aliceShield: [before[1], a.hero[1]] } : 'nothing reached her');
  // she takes him down
  await hands(alice, [0, 1, 2, 3, 4, 5]);
  const down = await until(async () => { const s = await state(bob); return s.dead ? s : null; }, 240000, 100);
  a = await until(async () => { const s = await state(alice); return s.won === A && s.at === AT.lobby ? s : null; }, 30000);
  await hands(alice, []);
  check('she takes him down: his robot falls — "Knocked out by Alice" —, the round is over, and she has won it', !!down && down.dead === 'Knocked out by Alice' && !!a && !a.live && a.hero[0] === a.hero[2] && a.hero[1] === a.hero[3], { bob: down ? down.dead : 'still up', aliceWon: !!a });
  if (SHOTS) await alice.page.screenshot({ path: path.join(SHOTS, 'arena-won.png') });
  b = await until(async () => { const s = await state(bob); return !s.dead && s.at === AT.out && !s.bars ? s : null; }, 30000);
  check('Bob stands again on the gallery, out of the ring and out of the round: no bars, no panel — and may ask to come in again', !!b && !b.inside && !b.bars && !b.lobby && Math.abs(b.pos[1] - ARENA.floor) < 0.1 && Math.hypot(b.pos[0] - ARENA.x, b.pos[2] - ARENA.z) < ARENA.deck, b ? { pos: b.pos } : 'not up');
  a = await until(async () => { const s = await state(alice); return s.lobby && s.phase === PHASE.lobby && s.n === 1 && /Waiting/.test(s.head) ? s : null; }, 30000);
  check('…and Alice is in the lobby again, alone, the panel back: the next round waits for somebody', !!a && /Waiting for an opponent/.test(a.head), a ? a.head : 'no panel');
  // a champion is for who is alone
  await alice.page.click('.arena-champ');
  const third = await until(async () => { const s = await champ(alice); return s.on ? s : null; }, 30000);
  await put(bob, GATE[0], GATE[1], Math.PI / 2, ARENA.floor);
  await action(bob, true);
  const two = await until(async () => { const s = await state(alice), k = await champ(alice); return !k.on && s.lobby && s.n === 2 ? s : null; }, 60000);
  check('a champion is for who is alone: Alice calls one, Bob walks in — it goes at once, and the two of them choose their powers', !!third && !!two && !two.live && two.who.length === 2 && two.rivals.every((q) => q.id !== CHAMPION), two ? { who: two.who, head: two.head } : third ? 'it stayed' : 'nobody came');
  // what went over the relay
  // (counted as the relay counts — server/protocol.js: eight in a row at the most, eight a second after that; what is over is not handed on)
  const sent = await Promise.all([alice, bob].map((v) => v.page.evaluate(() => { const s = window.__sent; let tokens = 8, at = s.length ? s[0][0] : 0, lost = 0, low = 8; for (const [t] of s) { tokens = Math.min(8, tokens + ((t - at) * 8) / 1000); at = t; if (tokens < 1) lost++; else tokens -= 1; low = Math.min(low, tokens); } return { n: s.length, secs: s.length ? Math.round((s[s.length - 1][0] - s[0][0]) / 1000) : 0, lost, low: +low.toFixed(1), ops: [...new Set(s.map((e) => e[1]))].sort() }; })));
  check('what each told the others is little: the relay hands on every word of it — never more than it takes from one visitor', sent.every((s) => s.lost === 0 && s.low >= 1 && s.n > 10) && sent[0].ops.join() === '1,2,3,4', sent);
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
