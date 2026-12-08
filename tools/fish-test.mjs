// Checks of fishing (src/extras/fish.js). First its rules, without a browser (zones/games/fish/species.js, rules.js):
// what there is to catch — fifty fish and animals and more, each with a model that is there, a name of its own —,
// what bites in each water and how often, that a better rod brings the rare ones, sizes and their words, coats,
// that a cast is the same for the same seed, and the fight: a bot lands what it hooks, slow hands land the common
// ones, and a hand that never holds — or always does — lands next to nothing.
// Then in the running game (a headless browser, the game's own controller): as delivered nothing of it is there;
// switched on, a line can be cast from the pier, the beach, the banks of the ponds and of the acid, and not on dry
// land nor from the water; a cast played by the bot goes through its states — the float on the water, the rod in
// hand — and its catch is in the book, on its card and held up over the robot; by hand: a strike on a twitch
// loses it, a bite left alone gets away, a fight never held is lost; walking away ends the stay and leaves nothing
// behind; every model there is to catch can be read and held up, and the five rods; the book lists them all.
// It keeps three pictures: tools/preview/fish-catch.png, fish-fight.png and fish-book.png.
// usage: node tools/fish-test.mjs [--rules]      (--rules: the rules alone, without a browser)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stubOutside } from './lib/outside.mjs';
import { SPECIES, RARITY, WATERS, RODS, MESSAGES, rodFor } from '../src/world/zones/games/fish/species.js';
import { FISH, cast, oddsIn, startFight, stepFight, botHold, sizeWord, lengthWords, weightWords } from '../src/world/zones/games/fish/rules.js';
import { PIER, pierToWorld, ACID } from '../src/world/layout/layout.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };
const r2 = (v) => +v.toFixed(2), pct = (a, b) => Math.round((100 * a) / Math.max(1, b));
const waters = Object.keys(WATERS);

// ---- what there is to catch
{
  const animals = SPECIES.filter((s) => s.kind !== 'thing'), files = [...new Set(SPECIES.map((s) => s.model)), ...RODS.map((r) => r[1])];
  const missing = files.filter((f) => !fs.existsSync(path.join(ROOT, 'public/assets/fish', `${f}.glb`)));
  check('fifty fish and animals to catch, and more, and things somebody lost: each has a name of its own, short enough for its card, and a model that is there',
    animals.length >= 50 && SPECIES.length - animals.length >= 12 && new Set(SPECIES.map((s) => s.name)).size === SPECIES.length && new Set(SPECIES.map((s) => s.id)).size === SPECIES.length && SPECIES.every((s) => s.name.length >= 3 && s.name.length <= 28 && (s.line.length > 3 || s.id === 'message') && s.line.length <= 64) && missing.length === 0 && SPECIES.every((s, n) => s.n === n),
    { fishAndAnimals: animals.length, things: SPECIES.length - animals.length, models: files.length, missing });
  check('each has a length that makes sense — the least under the usual, the usual under the most —, a rarity, and waters that exist; a message in a bottle has something to say',
    SPECIES.every((s) => s.size[0] > 0 && s.size[0] < s.size[1] && s.size[1] < s.size[2] && s.rarity >= 1 && s.rarity <= 5 && s.waters.length && s.waters.every((w) => WATERS[w]) && s.pull >= 0 && s.pull <= 1 && s.temper >= 0 && s.temper <= 1) && MESSAGES.length >= 8 && MESSAGES.every((m) => m.length <= 72));
  const per = waters.map((w) => SPECIES.filter((s) => s.waters.includes(w)));
  check('every water has its own: common ones to begin with, rare ones to hope for — a dozen and more in each', per.every((l) => l.length >= 12 && l.filter((s) => s.rarity === 1 && s.kind !== 'thing').length >= 2 && l.some((s) => s.rarity >= 3)), Object.fromEntries(waters.map((w, k) => [w, per[k].length])));
}
// ---- what bites
{
  const sum = waters.map((w) => oddsIn(w, 0).reduce((a, o) => a + o.w, 0)), things = waters.map((w) => oddsIn(w, 0).filter((o) => o.s.kind === 'thing').reduce((a, o) => a + o.w, 0));
  const rare = (w, rod) => oddsIn(w, rod).filter((o) => o.s.rarity >= 3).reduce((a, o) => a + o.w, 0), worm = waters.map((w) => oddsIn(w, 0).find((o) => o.s.id === 'bait').w);
  check('in every water the odds add up; fish bite more than lost things, the worm seldom; the rare ones are rare — and less so with each better rod',
    sum.every((v) => Math.abs(v - 1) < 1e-9) && things.every((v) => v < 0.4) && worm.every((v) => v < 0.08) && waters.every((w) => rare(w, 0) < 0.16 && [1, 2, 3, 4].every((rod) => rare(w, rod) > rare(w, rod - 1))),
    { things: things.map((v) => `${pct(v, 1)}%`), rareOnes: waters.map((w) => `${pct(rare(w, 0), 1)}% → ${pct(rare(w, 4), 1)}%`) });
  const N = 30000, seen = new Set(), tally = { tiny: 0, big: 0, giant: 0, gold: 0, atomic: 0, out: 0, coatOnThing: 0, nibbled: 0, twice: 0 };
  let waitLo = 1e9, waitHi = 0;
  for (let seed = 1; seed <= N; seed++) {
    const h = cast(seed, waters[seed % 4], seed % 5), s = SPECIES[h.catch.n], word = sizeWord(s, h.catch.cm);
    seen.add(s.id);
    if (h.catch.cm < s.size[0] || h.catch.cm > s.size[2] || !s.waters.includes(h.water)) tally.out++;
    if (word === 'Tiny') tally.tiny++; else if (word === 'Big') tally.big++; else if (word === 'Giant') tally.giant++;
    if (h.catch.coat === 'gold') tally.gold++; else if (h.catch.coat === 'atomic') tally.atomic++;
    if (h.catch.coat && s.kind === 'thing') tally.coatOnThing++;
    if (h.nibbles.length) tally.nibbled++; if (h.nibbles.length === 2) tally.twice++;
    if (h.nibbles.some((t) => t >= h.wait)) tally.out++;
    waitLo = Math.min(waitLo, h.wait); waitHi = Math.max(waitHi, h.wait);
  }
  const same = JSON.stringify(cast(777, 'deep', 2)) === JSON.stringify(cast(777, 'deep', 2)) && JSON.stringify(cast(777, 'deep', 2)) !== JSON.stringify(cast(778, 'deep', 2));
  check('thirty thousand casts: everything there is gets caught, in its own waters, within its sizes — most of the usual size, some tiny, some big, a few giants; one in forty or so golden, fewer atomic, never a lost thing; a cast is told whole by its seed',
    seen.size === SPECIES.length && tally.out === 0 && tally.coatOnThing === 0 && tally.tiny > N * 0.02 && tally.big > N * 0.04 && tally.giant > N * 0.005 && tally.giant < N * 0.06 && tally.gold > N / 90 && tally.gold < N / 30 && tally.atomic > N / 140 && tally.atomic < N / 45 && same,
    { caught: seen.size, tiny: `${pct(tally.tiny, N)}%`, big: `${pct(tally.big, N)}%`, giant: `${r2((100 * tally.giant) / N)}%`, golden: `1 in ${Math.round(N / tally.gold)}`, atomic: `1 in ${Math.round(N / tally.atomic)}` });
  check('the float goes under after a few seconds — never at once, never after ten —, and one cast in three or so twitches first: a nibble, before the bite',
    waitLo > 1.5 && waitHi <= FISH.wait[1] && tally.nibbled > N * 0.25 && tally.nibbled < N * 0.5 && tally.twice > 0, { wait: [r2(waitLo), r2(waitHi)], nibbles: `${pct(tally.nibbled, N)}%`, two: `${pct(tally.twice, N)}%` });
  check('lengths and weights are said as one says them', lengthWords(4.26) === '4.3 cm' && lengthWords(62.4) === '62 cm' && lengthWords(312) === '3.1 m' && lengthWords(1240) === '12 m' && weightWords(0.04) === '40 g' && weightWords(3.31) === '3.3 kg' && weightWords(417) === '417 kg' && weightWords(24000) === '24 t',
    [lengthWords(4.26), lengthWords(62.4), lengthWords(312), lengthWords(1240), weightWords(0.04), weightWords(3.31), weightWords(417), weightWords(24000)].join(' · '));
  check('a better rod is handed over as the book fills: the stick to begin with, the last one at forty-five different catches', rodFor(0) === 0 && rodFor(5) === 0 && rodFor(6) === 1 && rodFor(15) === 2 && rodFor(28) === 3 && rodFor(44) === 3 && rodFor(45) === 4 && rodFor(75) === 4 && RODS.length === 5);
}
// ---- the fight
const fightOf = (hook, hand) => { const f = startFight(hook); while (!f.won && !f.lost) stepFight(f, FISH.step, hand(f)); return f; };
{
  const slow = (lag) => () => { const past = []; return (f) => { past.push(botHold(f)); return past.length > lag ? past[past.length - 1 - lag] : false; }; };
  const run = (mk, rod, n = 6000) => { const by = [0, 0, 0, 0, 0, 0].map(() => [0, 0, 0]); for (let seed = 1; seed <= n; seed++) { const hook = cast(seed, waters[seed % 4], rod), s = SPECIES[hook.catch.n], f = fightOf(hook, mk()); by[s.rarity][0]++; if (f.won) { by[s.rarity][1]++; by[s.rarity][2] += f.t; } } return by; };
  const bot = run(() => botHold, 0), hands = run(slow(12), 0), best = run(slow(12), 4), idle = run(() => () => false, 0, 2500), held = run(() => () => true, 0, 2500);
  const share = (by, r) => by[r][1] / Math.max(1, by[r][0]), all = (by) => by.reduce((a, b) => a + b[1], 0) / by.reduce((a, b) => a + b[0], 0), time = (by, r) => by[r][2] / Math.max(1, by[r][1]);
  check('the fight can be won: a bot that holds when what is on the hook is above its bar lands all it hooks, in a few seconds — longer for the rare ones', [1, 2, 3, 4].every((r) => share(bot, r) > 0.97) && time(bot, 1) > 2.5 && time(bot, 1) < 7 && time(bot, 4) > time(bot, 1),
    { landed: [1, 2, 3, 4].map((r) => `${pct(bot[r][1], bot[r][0])}%`), seconds: [1, 2, 3, 4].map((r) => r2(time(bot, r))) });
  check('…and it is a fight: slow hands (a fifth of a second late) land the common ones and lose some of the rare — fewer with the best rod; a hand that never holds, or always does, lands next to nothing',
    share(hands, 1) > 0.95 && share(hands, 2) > 0.9 && share(hands, 4) < 0.92 && share(best, 4) > share(hands, 4) && share(best, 3) >= share(hands, 3) && all(idle) < 0.15 && all(held) < 0.3,
    { slowHands: [1, 2, 3, 4].map((r) => `${pct(hands[r][1], hands[r][0])}%`), withTheBestRod: [1, 2, 3, 4].map((r) => `${pct(best[r][1], best[r][0])}%`), neverHolding: `${pct(all(idle) * 100, 100)}%`, alwaysHolding: `${pct(all(held) * 100, 100)}%` });
}
const done = () => { const failed = results.filter((r) => !r).length; console.log(`\n${results.length - failed}/${results.length} checks passed`); process.exit(failed ? 1 : 0); };
if (process.argv.includes('--rules')) done();

// ---- in the running game
// (seeds looked for here, so that the page fishes what the check is about: a shark from the pier, a cast that
// twitches first, something strong)
const seedFor = (water, rod, ok) => { for (let seed = 1; seed < 400000; seed++) { const h = cast(seed, water, rod); if (ok(h, SPECIES[h.catch.n])) return seed; } throw new Error('no such cast'); };
const SHARK = seedFor('deep', 0, (h, s) => s.id === 'loanshark' && h.catch.cm > 330 && !h.catch.coat), TWITCH = seedFor('deep', 0, (h) => h.nibbles.length > 0 && h.nibbles[0] > 1.2), PLAIN = seedFor('deep', 0, (h, s) => s.id === 'paparazzo' && !h.nibbles.length), STRONG = seedFor('deep', 0, (h, s) => s.id === 'engarde');
const { chromium } = createRequire(import.meta.url)('playwright');
const { createServer } = await import('vite');
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5248, strictPort: false, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const context = await browser.newContext({ viewport: { width: 1100, height: 700 } });
await stubOutside(context);
const page = await context.newPage(), errors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/api\/|404|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errors.push(e.message));
try {
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?q=low`);
  await page.waitForSelector('.card.ready', { timeout: 240000 });
  await page.mouse.click(5, 5); // (the story told as the page opens is cut short: a click reveals the gate)
  await page.fill('#mmf-name', 'Player', { timeout: 180000 });
  await page.click('.go', { timeout: 180000 });
  await page.waitForFunction(() => window.__mmf && window.__mmf.input.enabled, null, { timeout: 60000 });
  const frames = (n) => page.evaluate((n) => new Promise((res) => { const app = window.__mmf, t = app.frames + n; const tick = () => (app.frames >= t ? res() : requestAnimationFrame(tick)); tick(); }), n);
  const head = pierToWorld(PIER.length - 1.4, 3), headYaw = Math.PI / 2 - PIER.heading; // (at the rail of the far end, looking out to sea)
  // what the action key offers where one stands
  const offer = (x, z, yaw) => page.evaluate(([x, z, yaw]) => { const { player, world } = window.__mmf; player.teleport(x, z, yaw); for (const src of world.actionSources) { const o = src(player); if (o) return o.label; } return ''; }, [x, z, yaw]);

  check('as the game is delivered nothing of it is there: no line to cast at the rail of the pier, nothing of its own on the page',
    !(await offer(head[0], head[1], headYaw)).includes('Cast') && await page.evaluate(() => !document.querySelector('.fishing') && !window.__mmf.fishing && !window.__mmf.world.scene.getObjectByName('fishing')));
  await page.evaluate(() => { try { localStorage.removeItem('mmf.fish.book'); } catch { /* no storage */ } return import('/src/extras/index.js').then(({ loadExtras }) => loadExtras(window.__mmf, { fish: true })); });
  await frames(4);

  // ---- where a line can be cast
  const places = await page.evaluate(([head, headYaw, acid]) => {
    const a = window.__mmf, { player, world } = a, d = world.data, v = a.fishing.view, out = {};
    const at = (x, z, yaw) => { const y = world.collision.spawnHeight(x, z), s = v.spot(x, y, z, yaw); return s ? s.water : null; };
    out.pier = at(head[0], head[1], headYaw);
    out.inland = at(head[0], head[1], headYaw + Math.PI); // (the back to the sea: the deck)
    let bx = 30; while (d.depthAt(bx, 60) < 0.05 && bx < 120) bx += 0.5;
    out.beach = at(bx - 3, 60, Math.PI / 2);
    out.wading = at(bx + 4, 60, Math.PI / 2); // (in the sea up to the knees and more)
    out.ponds = d.meta.ponds.map((pond) => { const o = pond.outline, cx = o.reduce((s, q) => s + q[0], 0) / o.length, cz = o.reduce((s, q) => s + q[1], 0) / o.length, q = o[0], l = Math.hypot(q[0] - cx, q[1] - cz), x = q[0] + ((q[0] - cx) / l) * 2.5, z = q[1] + ((q[1] - cz) / l) * 2.5; return at(x, z, Math.atan2(cx - x, cz - z)); });
    out.acid = at(acid.x + 7.5, acid.z, -Math.PI / 2);
    out.land = at(-60, 60, 0);
    return out;
  }, [head, headYaw, ACID]);
  check('switched on, a line can be cast into deep water from the pier, into the shallows from the beach, into the ponds from their banks and into the acid from its rim — not on dry land, not with one\'s back to the water, not from the water',
    places.pier === 'deep' && places.beach === 'shore' && places.ponds.length >= 3 && places.ponds.every((w) => w === 'fresh') && places.acid === 'acid' && places.land === null && places.inland === null && places.wading === null, places);
  const label = await offer(head[0], head[1], headYaw);
  check('at the rail of the pier the action key says so', label === `Cast a line — ${WATERS.deep}`, label);

  // ---- a stay by the water: the player stood at the rail, the game's own controller stepped, the session read
  // `how`: 'bot' (it plays by itself), 'hand' (strikes at the bite, holds as a bot would), 'early' (strikes at the first
  // twitch), 'late' (never strikes), 'limp' (strikes, never holds); `until`: the state to stop at
  const stay = (seeds, how, until, most = 60 * 60) => page.evaluate(([head, headYaw, seeds, how, until, most]) => {
    const a = window.__mmf, f = a.fishing, { player, input } = a, dt = 1 / 60, log = [];
    player.teleport(head[0], head[1], headYaw);
    f.seeds.length = 0; f.seeds.push(...seeds);
    const run = f.start();
    if (!run) return { started: false };
    run.auto = how === 'bot';
    let last = '', float = null, struck = false, waited = 0;
    const twitched = (nibbles) => nibbles.some((t) => waited - t > 0.08 && waited - t < 0.3); // (a moment after the float has twitched)
    const hand = (g) => g.fish > g.bar + g.v * 0.16;
    for (let i = 0; i < most; i++) {
      input.move.x = 0; input.move.y = 0; input.jump = false;
      if (how === 'hand' || how === 'limp') { if (run.state === 'bite') run.strike(); run.held = how === 'hand' && !!run.fight && hand(run.fight); }
      if (how === 'early' && run.state === 'wait' && !struck && twitched(run.hook.nibbles)) { run.strike(); struck = true; }
      player.update(dt, 0, true);
      waited = run.state === 'wait' ? waited + dt : 0;
      if (run.state !== last) { log.push(run.state); last = run.state; }
      if (run.state === 'wait' && !float) { const g = [...f.view.shown][0]; float = { x: g.float.position.x, y: g.float.position.y, z: g.float.position.z, seen: g.float.visible && g.line.visible }; }
      if (run.state === until && (until !== 'wait' || run.won + run.lost > 0 || struck)) break;
    }
    const g = [...f.view.shown][0], hook = run.hook;
    if (until === 'show' && run.state === 'show') run.still = true; // (held up until it has been looked at)
    return { started: true, log, won: run.won, lost: run.lost, state: run.state, float, spot: run.spot, driver: player.driver === run, hookId: hook?.catch.id, note: document.querySelector('.hud .note')?.textContent || '',
      card: { on: document.querySelector('.fish-card').classList.contains('on'), name: document.querySelector('.fish-card h3').textContent, size: document.querySelector('.fish-card .fish-size').textContent, says: document.querySelector('.fish-card .fish-says').textContent, rare: document.querySelector('.fish-card .fish-rare').textContent, tags: [...document.querySelectorAll('.fish-card .fish-tags b')].map((b) => b.textContent) },
      book: f.book(), kinds: f.kinds(), holding: !!g?.wanted, ui: { reel: document.querySelector('.fish-reel').classList.contains('on'), bar: document.querySelector('.fish-bar').classList.contains('on') } };
  }, [head, headYaw, seeds, how, until, most]);
  const leave = () => page.evaluate(() => { const a = window.__mmf; a.fishing.leave(); return { run: !!a.fishing.run(), driver: !!a.player.driver }; });

  const shark = cast(SHARK, 'deep', 0), sharkS = SPECIES[shark.catch.n];
  let s = await stay([SHARK], 'bot', 'show');
  check('a cast from the pier, played by the bot: the float flies out and lands on the sea where one looked; it waits, bites, fights — and the catch is landed',
    s.started && s.driver && s.log.join() === 'cast,wait,fight,show' && s.won === 1 && s.float && s.float.seen && Math.abs(s.float.y) < 0.2 && Math.hypot(s.float.x - s.spot.x, s.float.z - s.spot.z) < 0.3 && s.spot.water === 'deep',
    { states: s.log.join(' → '), float: s.float && [r2(s.float.x), r2(s.float.y), r2(s.float.z)], water: s.spot?.water });
  const want = `${sizeWord(sharkS, shark.catch.cm)} ${sharkS.name}`.trim();
  check('…it is on its card — its name, how big, how rare, what it has to say, and that it is new —, in the book, and held up over the robot',
    s.card.on && s.card.name === want && s.card.size === `${lengthWords(shark.catch.cm)} · ${weightWords(shark.catch.kg)}` && s.card.rare === RARITY[sharkS.rarity] && s.card.says === sharkS.line && s.card.tags.join() === `NEW — 1 of ${SPECIES.length}` && s.kinds === 1 && s.book[sharkS.n]?.[0] === 1 && s.book[sharkS.n][1] === Math.round(shark.catch.cm * 10) && s.holding,
    { card: `${s.card.name} | ${s.card.size} | ${s.card.rare} | ${s.card.says}`, tags: s.card.tags });
  // (the picture: from the side, the catch over the robot, its card)
  fs.mkdirSync(path.join(ROOT, 'tools/preview'), { recursive: true });
  const look = async (name, back, up, wait = 10) => { await page.evaluate(([head, headYaw, back, up]) => { const eye = [head[0] - Math.sin(headYaw) * back + Math.cos(headYaw) * 3.2, head[1] - Math.cos(headYaw) * back - Math.sin(headYaw) * 3.2]; window.__mmf.setCam(eye[0], 4.7 + up, eye[1], (Math.atan2(-(head[0] - eye[0]), -(head[1] - eye[1])) * 180) / Math.PI, -4); }, [head, headYaw, back, up]); await frames(wait); await page.screenshot({ path: path.join(ROOT, `tools/preview/${name}.png`) }); await page.evaluate(() => window.__mmf.input.emit('camera')); await frames(2); }; // (…and back to one's own eyes)
  await page.waitForFunction(() => { const g = [...window.__mmf.fishing.view.shown][0]; return !!g?.catch && !!g.rod; }, null, { timeout: 60000 });
  const held = await page.evaluate(() => { const a = window.__mmf, g = [...a.fishing.view.shown][0], c = g.catch; let meshes = 0; c.spin.traverse((o) => { if (o.isMesh) meshes++; }); return { meshes, over: c.spin.parent === a.me.root && c.spin.position.y > 2, rod: g.rod.parent === a.me.root }; });
  check('what is held up is its model, over the robot\'s own head, and the rod is in its hand', held.meshes >= 1 && held.over && held.rod, held);
  await look('fish-catch', 10.5, 3.6);
  await leave();

  // ---- by hand
  s = await stay([PLAIN], 'hand', 'show');
  check('by hand: one strikes when the float goes under, holds the bar round what is on the hook, and lands it', s.started && s.won === 1 && s.log.join() === 'cast,wait,bite,fight,show' && s.hookId === 'paparazzo', { states: s.log.join(' → '), caught: s.card.name });
  await leave();
  // ---- a catch is there to be looked at, and what to do is said
  const kept = await page.evaluate(([head, headYaw, seed]) => {
    const a = window.__mmf, f = a.fishing, { player, input } = a, dt = 1 / 60;
    f.leave(); player.teleport(head[0], head[1], headYaw);
    f.seeds.length = 0; f.seeds.push(seed, seed, seed);
    const run = f.start();
    if (!run) return null;
    const hand = (g) => g.fish > g.bar + g.v * 0.16, step = () => { input.move.x = 0; input.move.y = 0; input.jump = false; player.update(dt, 0, true); };
    const land = () => { for (let i = 0; i < 3600 && run.state !== 'show'; i++) { if (run.state === 'bite') run.strike(); run.held = !!run.fight && hand(run.fight); step(); } };
    land();
    const out = { landed: run.state === 'show' };
    // (the hand that was reeling presses again at once, and again: nothing puts the catch away yet)
    let early = 0;
    for (let i = 0; i < 80; i++) { run.strike(); step(); if (run.state !== 'show') early++; }
    Object.assign(out, { early, readyEarly: run.ready, held: !![...f.view.shown][0]?.wanted });
    for (let i = 0; i < 30; i++) step();
    out.ready = run.ready;
    run.strike(); step();
    out.after = run.state;
    // (left alone, it is held up nine seconds)
    land();
    let stayed = 0;
    for (let i = 0; i < 60 * 14 && run.state === 'show'; i++) { step(); stayed += dt; }
    Object.assign(out, { stayed: +stayed.toFixed(1), then: run.state });
    f.leave();
    return out;
  }, [head, headYaw, PLAIN]);
  check('a catch is there to be looked at: a key pressed at once — the hand was still reeling — does not put it away; a second and a half later one press casts again; left alone it is held up nine seconds', !!kept && kept.landed && kept.early === 0 && !kept.readyEarly && kept.held && kept.ready && kept.after === 'cast' && kept.stayed > 8.5 && kept.stayed < 9.6 && kept.then === 'cast', kept);
  // (what the middle of the picture says at each step — to who has not caught much yet: the book is nearly empty here)
  const said = {};
  for (const [at, seed] of [['wait', PLAIN], ['nibble', TWITCH], ['bite', PLAIN], ['fight', PLAIN], ['show', PLAIN], ['ready', PLAIN]]) {
    const reached = await page.evaluate(([head, headYaw, seed, at]) => {
      const a = window.__mmf, f = a.fishing, { player, input } = a, dt = 1 / 60;
      f.leave(); player.teleport(head[0], head[1], headYaw);
      f.seeds.length = 0; f.seeds.push(seed, seed);
      const run = f.start();
      if (!run) return false;
      const hand = (g) => g.fish > g.bar + g.v * 0.16, step = () => { input.move.x = 0; input.move.y = 0; input.jump = false; player.update(dt, 0, true); };
      const there = () => (at === 'nibble' ? run.nibble : at === 'ready' ? run.ready : run.state === at);
      for (let i = 0; i < 3600 && !there(); i++) { if (run.state === 'bite' && at !== 'bite') run.strike(); run.held = !!run.fight && hand(run.fight); step(); }
      run.still = true; // (held as it is, for the page to say its word)
      return there();
    }, [head, headYaw, seed, at]);
    await frames(4);
    said[at] = await page.evaluate((reached) => { const c = document.querySelector('.fish-coach'), q = (sel) => document.querySelector(sel); return { reached, on: c.classList.contains('on'), now: c.classList.contains('now'), big: c.firstChild.textContent, small: c.lastChild.textContent, card: q('.fish-card').classList.contains('on'), next: q('.fish-next').classList.contains('on'), nextText: q('.fish-next').textContent, reel: q('.fish-reel').textContent, action: (() => { for (const src of window.__mmf.world.actionSources) { const o = src(window.__mmf.player); if (o) return o.label; } return ''; })() }; }, reached);
  }
  await leave();
  const cardGone = await page.evaluate(() => !document.querySelector('.fish-card').classList.contains('on') && !document.querySelector('.fish-coach').classList.contains('on'));
  check('what to do is said in the middle of the picture, step by step: wait for a bite — not yet, on a nibble — NOW, when it bites — hold to reel in, in the fight; then the card of the catch alone, and how to cast again once it has been looked at; nothing of it is left when one goes',
    Object.values(said).every((v) => v.reached) && said.wait.on && !said.wait.now && /Wait for a bite/.test(said.wait.big) && /press Space at once/.test(said.wait.small) && /Not yet/.test(said.nibble.big) && said.bite.on && said.bite.now && said.bite.big === 'NOW!' && /press Space/.test(said.bite.small) && /Hold Space/.test(said.fight.big) && /green/.test(said.fight.small)
    && !said.show.on && said.show.card && !said.show.next && said.show.action !== 'Cast again' && said.ready.card && said.ready.next && /cast again/.test(said.ready.nextText) && said.ready.action === 'Cast again' && cardGone,
    { wait: said.wait.big, nibble: said.nibble.big, bite: `${said.bite.big} ${said.bite.small}`, fight: said.fight.big, show: [said.show.on, said.show.card, said.show.next, said.show.reel], ready: [said.ready.next, said.ready.reel, said.ready.action], cardGone });
  s = await stay([TWITCH, PLAIN], 'early', 'wait');
  check('a twitch is not a bite: who strikes at it has lost what was nosing at the hook, and is told', s.started && s.won === 0 && /Too soon/.test(s.note) && s.state === 'wait' && s.hookId === 'paparazzo', { note: s.note, next: s.hookId });
  await leave();
  s = await stay([PLAIN, PLAIN], 'late', 'wait');
  check('a bite left alone gets away', s.started && s.won === 0 && s.lost === 1 && /Too late/.test(s.note) && s.log.join() === 'cast,wait,bite,wait', { note: s.note, states: s.log.join(' → ') });
  await leave();
  s = await stay([STRONG, PLAIN], 'limp', 'wait');
  check('a fight never held is lost: what was on the hook gets away, and one waits again', s.started && s.won === 0 && s.lost === 1 && /got away/.test(s.note) && s.log.join() === 'cast,wait,bite,fight,wait', { note: s.note, states: s.log.join(' → ') });
  // (the picture of a fight: the bar, the round button)
  await page.evaluate(([seed]) => { const a = window.__mmf, f = a.fishing, { player, input } = a; f.seeds.length = 0; f.seeds.push(seed); const run = f.run(); for (let i = 0; i < 60 * 20 && run.state !== 'fight'; i++) { input.move.x = 0; input.move.y = 0; if (run.state === 'bite') run.strike(); player.update(1 / 60, 0, true); } run.auto = true; for (let i = 0; i < 70; i++) player.update(1 / 60, 0, true); run.still = true; }, [STRONG]);
  await frames(3);
  await page.screenshot({ path: path.join(ROOT, 'tools/preview/fish-fight.png') });

  // ---- walking away
  const gone = await page.evaluate(() => {
    const a = window.__mmf, f = a.fishing, { player, input } = a, run = f.run();
    run.auto = false; run.still = false;
    for (let i = 0; i < 60 * 30 && run.state === 'fight'; i++) { run.held = run.fight && run.fight.fish > run.fight.bar; player.update(1 / 60, 0, true); } // (the fight is seen to its end first: one does not walk away from it)
    for (let i = 0; i < 40; i++) { input.move.x = 0; input.move.y = 1; player.update(1 / 60, 0, true); if (!player.driver || run.ended) break; }
    input.move.y = 0;
    return { ended: run.ended };
  });
  await frames(3);
  const after = await page.evaluate(() => { const a = window.__mmf, f = a.fishing; let seen = 0; a.world.scene.getObjectByName('fishing').traverse((o) => { if ((o.isLine || o.isMesh) && o.visible) seen++; }); return { run: !!f.run(), driver: !!a.player.driver, seen, gear: f.view.shown.size, reel: document.querySelector('.fish-reel').classList.contains('on'), rodLeft: a.me.root.children.some((c) => c.userData?.fishing) }; });
  check('pushing the stick walks one away from the water: the stay is over, the player is let go, and nothing of it is left — no float, no line, no rod, no button', gone.ended && !after.run && !after.driver && after.seen === 0 && after.gear === 0 && !after.reel, { ...gone, ...after });

  // ---- every model, held up once
  const all = await page.evaluate(async () => {
    const a = window.__mmf, v = a.fishing.view, T = a.THREE, root = new T.Group(), out = { bad: [], n: 0, least: 9, most: 0, rods: 0 };
    a.world.scene.add(root);
    const g = v.gear(root, 0);
    const species = (await import('/src/world/zones/games/fish/species.js')).SPECIES;
    const { measure } = await import('/src/world/zones/games/fish/Fishing.js');
    for (const s of species) {
      v.hold(g, s.n, s.size[1], s.n % 7 === 0 ? 'gold' : s.n % 11 === 0 ? 'atomic' : '');
      for (let i = 0; i < 600 && !g.catch; i++) await new Promise((res) => setTimeout(res, 10));
      if (!g.catch) { out.bad.push(`${s.id}: not read`); continue; }
      let meshes = 0; g.catch.spin.traverse((o) => { if (o.isMesh) meshes++; });
      g.catch.spin.scale.setScalar(1);
      // (measured as the game measures: point by point, where its bones put each — and none of its points nowhere)
      const m = measure(g.catch.spin), size = m.box.getSize(new T.Vector3()), long = Math.max(size.x, size.y, size.z);
      if (!meshes || !(long > 0.05 && long < 9) || m.lost > 0.02) out.bad.push(`${s.id}: ${meshes} meshes, ${long.toFixed(2)} m, ${(m.lost * 100).toFixed(0)}% of its points nowhere`);
      out.n++; out.least = Math.min(out.least, long); out.most = Math.max(out.most, long);
    }
    for (let k = 0; k < 5; k++) { if (g.rod) g.rod.removeFromParent(); g.rod = null; g.level = -1; v.setRod(g, k); for (let i = 0; i < 600 && !g.rod; i++) await new Promise((res) => setTimeout(res, 10)); if (g.rod) out.rods++; }
    v.remove(g); root.removeFromParent();
    return out;
  });
  check('every model there is to catch can be read and held up — none too small to be seen, none longer than a whale may be drawn — and the five rods', all.bad.length === 0 && all.n === SPECIES.length && all.rods === 5 && all.least >= 0.1 && all.most <= 8, { held: all.n, rods: all.rods, shortest: r2(all.least), longest: r2(all.most), bad: all.bad.slice(0, 5) });

  // ---- the book
  const book = await page.evaluate(([n]) => {
    const a = window.__mmf, f = a.fishing;
    a.player.teleport(...n);
    f.start();
    document.querySelector('.fish-open').click();
    const cells = [...document.querySelectorAll('.fish-book .fish-cell')];
    return { open: document.querySelector('.fish-book').classList.contains('on'), cells: cells.length, known: cells.filter((c) => !c.classList.contains('none')).map((c) => c.querySelector('b').textContent), unknown: cells.filter((c) => c.classList.contains('none')).every((c) => c.querySelector('b').textContent === '? ? ?'), head: document.querySelector('.fish-book header p').textContent, kinds: f.kinds() };
  }, [[head[0], head[1], headYaw]]);
  await frames(3);
  await page.screenshot({ path: path.join(ROOT, 'tools/preview/fish-book.png') });
  check('the book lists everything there is to catch: what was caught by its name, with the longest and how many; the rest unnamed, with its rarity and its waters; and which rod one holds', book.open && book.cells === SPECIES.length && book.known.length === book.kinds && book.kinds >= 2 && book.known.includes(sharkS.name) && book.unknown && book.head.startsWith(`${book.kinds} of ${SPECIES.length} caught · your rod: ${RODS[0][0]}`), { known: book.known, head: book.head });
  await page.evaluate(() => { document.querySelector('.fish-book header button').click(); window.__mmf.fishing.leave(); });
  await frames(4);
  check('nothing complained', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await browser.close();
  await server.close();
}
done();
