// Checks of the seven games with a gate (src/extras/plug.js), in the running game (a headless browser): with
// its switch off nothing of a game is in the world; switched on — the way the game itself does it: the extra is
// loaded, then the game dresses it (its board of scores by the gate, a sponsor's panel for sale over it, its star
// on the map) — it is built without a word of complaint and offered at its gate; played by its own bot, it lets
// the player go where it should, its score told, kept, and on its board of scores; left half-way, it leaves
// nothing behind.
// usage: node tools/play-test.mjs [id …]      (waves lava hive flip spiral cars golf… cross; all of them when none is named)
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stubOutside } from './lib/outside.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };

// For each game: what its action says at the gate; `score`: what a told score must look like; `hurry` (optional,
// run in the page, given the id): what brings the end of a run by the bot nearer, where a whole run would take
// minutes; `also` (optional): a check of its own, once it is built.
const SPECS = {
  waves: { offer: /Big Tsunami/, score: (ms) => ms > 2000 && ms < 900000 },
  lava: { offer: /No Touch Lava!/, score: (ms) => ms > 3000 && ms < 900000 },
  hive: { offer: /Bee/, score: (ms) => ms > 3000 && ms < 900000 },
  flip: { offer: /Mostly Up & Down/, score: (ms) => ms > 10000 && ms < 900000 },
  spiral: { offer: /Spiral of Death/, score: (ms) => ms > 20000 && ms < 900000, also: swimOut }, // (its gate is on the beach at the foot of the tower, out in the bay: swum to)
  cars: { offer: /Karting Simulator/, score: (ms) => ms > 5000 && ms < 900000 },
  golf: { offer: /Balthazar Golf/, score: (n) => n > 0 }, // (the golf has its star on the map again: the owner asked for it back, 2026-12-08)
  ages: { offer: /War Through the Ages/, score: (ms) => ms > 80000 && ms < 900000 }, // (a whole war by its bot: two or three minutes)
  raft: { offer: /Wild River/, score: (ms) => ms > 60000 && ms < 900000 },
  walls: { offer: /Run the Walls/, score: (ms) => ms > 38000 && ms < 900000 },
  sneak: { offer: /Robots Can See You/, score: (ms) => ms > 60000 && ms < 900000 }, // (the whole yard by its bot: two to three minutes)
  mine: { offer: /Little Mine Train/, score: (ms) => ms > 44000 && ms < 900000 }, // (the whole line by its driver: a minute and a quarter on the clock, less its nuggets)
  cross: { offer: /Look Both Ways/, score: (n) => n > 0 && n < 9999 }, // (lanes crossed by its bot: a minute or two, until a wreck or the sweeper has it)
  herd: { offer: /The Rusty Herd/, score: (m) => m > 10 && m < 99999 }, // (metres ridden by its rider: a minute or two, until the herd or a rock has it)
  tree: { offer: /Up the Tall Tree/, score: (ms) => ms > 20000 && ms < 600000 }, // (its climber: under a minute, as a rule)
  high: { offer: /Higher Ground/, score: (n) => n >= 3 && n < 999 }, // (the turns its player took to beat a careless robot)
  lands: { offer: /World in Pieces/, score: (n) => n >= 8 && n <= 200 }, // (the seasons its player took, against empires that never attack: a turn of its own every second or so)
  empire: { offer: /Robot Empire/, score: (n) => n >= 12 && n <= 240 }, // (the seasons its player took, against empires that never attack: a turn of its own every second or so)
  paint: { offer: /Wet Paint/, score: (n) => n >= 1 && n <= 400 }, // (those its player painted in a match — it waits for the next one if little is left of the one that is on)
  coaster: { offer: /Hold the Rails!/, score: (ms) => ms > 100000 && ms < 900000 }, // (the whole line by its bot: two and a half minutes)
};
const asked = process.argv.slice(2).filter((a) => SPECS[a]), ids = asked.length ? asked : Object.keys(SPECS);

/**
 * Spiral of Death: its gate is on the beach at the foot of the tower, out in the bay — one swims there. A swimmer
 * from the south beach, and from out at sea all round it, finds the bottom under its sand, walks out of the sea
 * and is offered the run (the shark stays away); the stone of the plinth stops who walks or swims into it; who is
 * let go after a run stands on the sand at the gate, out of the sea. (The player is moved by its own controller,
 * the stick held towards the gate, the shark ticked with it.)
 */
async function swimOut(page, check) {
  const got = await page.evaluate(async () => {
    const a = window.__mmf, { player, input, world } = a, g = world.games, game = a.labGames.spiral.game, gate = game.gate, dt = 1 / 30;
    const { SPIRAL } = await import('/src/world/zones/games/spiral/rules.js');
    const C = SPIRAL.at, r2 = (v) => +v.toFixed(2);
    a.setMode?.('walk', true);
    const step = (dx, dz, f) => { input.move.x = dx; input.move.y = -dz; input.run = false; input.jump = false; player.update(dt, 0, true); g._tickShark(dt, f * dt, player); };
    const rest = () => { for (let f = 0; f < 15; f++) step(0, 0, f); };
    const offer = () => world.actionSources.map((f) => f(player)).filter(Boolean).map((x) => x.label).join(' | ');
    const towards = (x, z, n, o) => { for (let f = 0; f < n && Math.hypot(x - player.pos.x, z - player.pos.z) > 0.5; f++) { const dx = x - player.pos.x, dz = z - player.pos.z, l = Math.hypot(dx, dz); step(dx / l, dz / l, f); o?.(f); } };
    const swim = (x, z, y) => {
      player.teleport(x, z, 0, y);
      rest();
      const o = { from: [x, z], swam: false, landed: null, far: 1e9, modes: new Set(), t: 0 };
      towards(gate.x, gate.z, 3000, () => {
        o.t += dt; if (player.swimming) o.swam = true;
        o.far = Math.min(o.far, g.seaEdgeDistance(player.pos.x, player.pos.z)); o.modes.add(g.sharkState.mode);
        // (where the swimmer finds the bottom and walks: on the sand of the beach — the bed of the bay is 6 m down)
        if (o.swam && !o.landed && !player.swimming && player.grounded) o.landed = { x: +player.pos.x.toFixed(1), z: +player.pos.z.toFixed(1), y: r2(player.pos.y) };
      });
      rest();
      return { from: o.from, swam: o.swam, landed: o.landed, far: Math.round(o.far), modes: [...o.modes].join(), t: +o.t.toFixed(1), y: r2(player.pos.y), d: r2(Math.hypot(gate.x - player.pos.x, gate.z - player.pos.z)), swimming: player.swimming, grounded: player.grounded, dead: !!player.dead, offer: offer() };
    };
    const south = swim(52, 71); // (the old gate, on the sand of the south beach)
    const round = [[150, 55], [152, 108], [165, 69.5], [166, 98.5]].map(([x, z]) => swim(x, z, -1.05)); // (out at sea north and south of it; along the stone from the north-east and the south-east)
    // (into the stone: walked from the gate, swum from the far side)
    player.teleport(gate.x, gate.z, gate.yaw);
    towards(C.x, C.z, 120);
    const walked = { r: r2(Math.hypot(player.pos.x - C.x, player.pos.z - C.z)), y: r2(player.pos.y), grounded: player.grounded, swimming: player.swimming };
    player.teleport(C.x + 24, C.z, 0, -1.05);
    towards(C.x, C.z, 360);
    const swum = { r: r2(Math.hypot(player.pos.x - C.x, player.pos.z - C.z)), swimming: player.swimming };
    // (a run, opened and let go: the player is put back at the gate, on the sand)
    player.teleport(gate.x, gate.z, gate.yaw);
    const run = game.open(player, { play() {}, note() {} }), foot = r2(player.pos.y);
    run.drop(player);
    rest();
    const back = { foot, y: r2(player.pos.y), d: r2(Math.hypot(gate.x - player.pos.x, gate.z - player.pos.z)), swimming: player.swimming, grounded: player.grounded, offer: offer() };
    input.move.x = 0; input.move.y = 0;
    return { gate: { x: r2(gate.x), y: r2(gate.y), z: r2(gate.z) }, south, round, walked, swum, back };
  });
  const out = (s) => s.swam && !!s.landed && s.landed.y > -1.1 && !s.dead && !s.swimming && s.grounded && s.d < 0.6 && Math.abs(s.y - got.gate.y) < 0.1 && /Run up Spiral of Death/.test(s.offer);
  check('spiral: its gate is on the beach at the foot of the tower, out in the bay: who swims there from the south beach finds the bottom under its sand, walks out of the sea and is offered the run — the shark stays away',
    out(got.south) && got.south.t > 10 && got.south.far > 30 && got.south.modes === 'patrol', JSON.stringify({ gate: got.gate, ...got.south })); // (some 100 m: 19 s at the least, at the pace one swims by default)
  check('spiral: so does who swims to it from out at sea, north and south of it, or along the stone of the plinth from either side', got.round.every(out), JSON.stringify(got.round.map((s) => ({ from: s.from, landed: s.landed, t: s.t, y: s.y, d: s.d, swimming: s.swimming, offer: s.offer }))));
  check('spiral: the stone of the plinth stops who walks into it, and who swims: nobody goes through it; and who is let go after a run stands on the sand at the gate, out of the sea',
    got.walked.r > 13 && got.walked.grounded && !got.walked.swimming && Math.abs(got.walked.y - got.gate.y) < 0.1 && got.swum.r > 13 && got.back.foot > 3 && got.back.d < 0.1 && Math.abs(got.back.y - got.gate.y) < 0.1 && !got.back.swimming && got.back.grounded && /Run up Spiral of Death/.test(got.back.offer),
    JSON.stringify({ walked: got.walked, swum: got.swum, back: got.back }));
}

const { chromium } = createRequire(import.meta.url)('playwright');
const { createServer } = await import('vite');
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5240, strictPort: false, host: '127.0.0.1', hmr: false, watch: null } }); // (nothing is watched: a file saved meanwhile does not load the page again)
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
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
  const offered = () => page.evaluate(() => { const a = window.__mmf; return a.world.actionSources.map((f) => f(a.player)).filter(Boolean).map((x) => x.label); });
  const world = () => page.evaluate((ids) => { const a = window.__mmf; return { groups: ids.filter((id) => a.world.scene.getObjectByName(id)).length, games: Object.keys(a.labGames || {}).length, sources: a.world.actionSources.length, zones: a.world.zones.length, stands: ids.filter((id) => a.fair.stands[id]).length, stars: ids.filter((id) => a.hud.attractions?.some((q) => q.id === id)).length, slots: ids.filter((id) => (a.world.sponsorSlots || []).some((q) => q.id === `board:${id}`)).length, release: ids.filter((id) => a.updates?.release?.[id] === true).length }; }, ids);
  // (what a game tells the board of scores is noted on its way there: app.<id>Done, as the game made it)
  await page.evaluate((ids) => { window.__told = {}; const a = window.__mmf; for (const id of ids) { const put = a[`${id}Done`]; a[`${id}Done`] = (score, state) => { window.__told[id] = Math.round(score); return put(score, state); }; } }, ids);

  const before = await world();
  check('with every switch off — as the game is delivered — nothing of them is in the world: no group, no board, no star, no panel', before.groups === 0 && before.games === 0 && before.stands === 0 && before.stars === 0 && before.slots === 0 && before.release === 0, before);
  for (const id of ids) {
    const spec = SPECS[id];
    // (switched on as the game does when the owner throws the switch: main.js, applyRelease)
    const built = await page.evaluate((id) => import('/src/extras/index.js').then(({ loadExtras }) => loadExtras(window.__mmf, { [id]: true })).then((all) => { const a = window.__mmf, g = all[id]; a.extrasBuilt(); const stand = a.fair.stands[id]; return { gate: g.gate, group: !!a.world.scene.getObjectByName(id), game: !!a.labGames[id], hook: typeof a[`${id}Run`] === 'function' && a[`${id}Run`]() === null, stand: !!stand && !!stand.board?.mesh?.parent, at: stand ? [stand.board.mesh.position.x, stand.board.mesh.position.y, stand.board.mesh.position.z] : null, lists: !!a.fair.boards[id], slot: (a.world.sponsorSlots || []).some((q) => q.id === `board:${id}`), star: !!a.hud.attractions?.some((q) => q.id === id), ground: stand ? a.world.collision.spawnHeight(stand.board.mesh.position.x, stand.board.mesh.position.z) : 0,
      // (the board of its five sponsors, beside the board of scores)
      roll: stand?.roll ? { parent: !!stand.roll.mesh.parent, at: [stand.roll.at.x, stand.roll.at.y, stand.roll.at.z], dyaw: Math.abs(stand.roll.mesh.rotation.y - stand.board.mesh.rotation.y), rows: stand.roll.rows.length, free: stand.roll.rows.filter((r) => r.state === 'free').length, box: a.world.collision.boxes.some((b) => Math.abs(b[0] - stand.roll.at.x) < 1e-6 && Math.abs(b[1] - stand.roll.at.z) < 1e-6), hw: stand.roll.at.hw, feet: [-1, 1].map((s) => a.world.data.heightAt(stand.roll.at.x + Math.cos(stand.roll.mesh.rotation.y) * s * (stand.roll.at.hw - 0.11), stand.roll.at.z - Math.sin(stand.roll.mesh.rotation.y) * s * (stand.roll.at.hw - 0.11))) } : null }; }).catch((e) => ({ error: String(e && e.stack || e).slice(0, 400) })), id);
    await frames(4);
    check(`${id}: built in the running game — one group named after it, a gate, and what tells the game that a run is on`, !built.error && built.group && built.game && built.hook && Number.isFinite(built.gate?.x), built.error || `gate at (${built.gate.x.toFixed(1)}, ${built.gate.z.toFixed(1)})`);
    if (built.error) continue;
    // (the board is 3 m high and stands 0.75 m off the ground: its middle is 2.25 m over what one walks on there)
    check(`${id}: its board of scores stands by the gate, on the ground one walks on there, as at every game of the fair — a sponsor's panel over it, a star on the map${spec.star === false ? ' (not the golf: no star)' : ''}`, built.stand && built.lists && built.slot && (spec.star === false ? !built.star : built.star) && Math.hypot(built.at[0] - built.gate.x, built.at[2] - built.gate.z) < 12 && Math.abs(built.at[1] - 2.25 - built.ground) < 0.8, built.at ? `${Math.hypot(built.at[0] - built.gate.x, built.at[2] - built.gate.z).toFixed(1)} m from the gate, its middle ${(built.at[1] - built.ground).toFixed(2)} m over the ground` : 'no stand');
    {
      const r = built.roll, far = r ? Math.hypot(r.at[0] - built.at[0], r.at[2] - built.at[2]) : 0, gap = r ? Math.hypot(r.at[0] - built.gate.x, r.at[2] - built.gate.z) : 0;
      check(`${id}: beside its board, the board of its five sponsors — the same way round, clear of the gate, its feet on what is under it, a wall one does not walk through; all five places free here (the shop is closed)`,
        !!r && r.parent && r.dyaw < 1e-6 && far > 2.3 && far < 9 && gap > r.hw + 1.5 && r.box && r.rows === 5 && r.free === 5 && r.feet.every((g) => g <= r.at[1] + 0.05),
        r ? `${far.toFixed(1)} m from the board, ${gap.toFixed(1)} m from the gate, at (${r.at.map((v) => v.toFixed(1)).join(', ')})` : 'none');
    }
    if (spec.also) await spec.also(page, check);
    // ---- at its gate: offered; on ground one can stand on
    const stand = await page.evaluate((id) => { const a = window.__mmf, g = a.labGames[id].game.gate; a.setMode?.('walk', true); a.player.teleport(g.x, g.z, g.yaw); return { y: a.player.pos.y, gate: g.y }; }, id);
    await frames(3);
    const labels = (await offered()).join(' | ');
    check(`${id}: offered at its gate, which is on ground one stands on`, spec.offer.test(labels) && Math.abs(stand.y - stand.gate) < 0.6 && stand.y > 0.1, `"${labels}" · ${stand.y.toFixed(2)} m over the sea`);
    // ---- left half-way: nothing stays
    const left = await page.evaluate(async (id) => {
      const a = window.__mmf, g = a.labGames[id];
      g.start();
      await new Promise((res) => { const t = a.frames + 12; const tick = () => (a.frames >= t ? res() : requestAnimationFrame(tick)); tick(); });
      const during = { driven: a.player.driver === g.run(), line: g.run()?.line || '', keys: [...document.querySelectorAll('button')].some((b) => /keys/.test(b.textContent) && b.style.display !== 'none') };
      g.leave(false);
      return { during, run: !!g.run(), driver: !!a.player.driver, fov: a.fair.fov, up: a.engine.camera ? a.engine.camera.up.y : 1, told: window.__told[id] ?? null, x: a.player.pos.x, z: a.player.pos.z, keys: [...document.querySelectorAll('button')].some((b) => /keys/.test(b.textContent) && b.style.display !== 'none') };
    }, id);
    check(`${id}: while it is played the player is driven, the line of the run and the keys are shown`, left.during.driven && left.during.line.length > 3 && left.during.keys, left.during.line);
    check(`${id}: left half-way it leaves nothing behind: the player free at the gate, the camera given back and upright, no score told`, !left.run && !left.driver && left.fov === null && left.up > 0.999 && left.told === null && !left.keys && Math.hypot(left.x - built.gate.x, left.z - built.gate.z) < 1.5, left.up > 0.999 ? '' : 'the camera is left on its side');
    // ---- played by its own bot to the end
    const again = await page.evaluate((id) => {
      const a = window.__mmf, g = a.labGames[id]; a.player.teleport(g.game.gate.x, g.game.gate.z, g.game.gate.yaw); g.start(); g.run().auto = true;
      return { panel: [...document.querySelectorAll('div')].some((d) => d.style.top === '84px' && d.style.display === 'block'), button: [...document.querySelectorAll('button')].some((b) => /keys/.test(b.textContent) && b.style.display !== 'none') };
    }, id);
    check(`${id}: the second time one plays, the keys are not put in the way again: only their small button is there`, !again.panel && again.button);
    if (spec.hurry) await page.evaluate(spec.hurry, id);
    await page.waitForFunction((id) => !window.__mmf.labGames[id].run(), id, { timeout: 900000, polling: 250 });
    await page.waitForFunction((id) => window.__told[id] === undefined || !!window.__mmf.fair.tops[id]?.day?.length, id, { timeout: 20000 }).catch(() => {});
    const done = await page.evaluate((id) => { const a = window.__mmf, p = a.player.pos, day = a.fair.tops[id]?.day || []; return { told: window.__told[id] ?? null, best: Number(localStorage.getItem(`mmf.${id}.best`)), driver: !!a.player.driver, x: p.x, z: p.z, fov: a.fair.fov, first: day[0] || null }; }, id);
    check(`${id}: played by its own bot to the end, its score told and kept as one's best`, done.told !== null && spec.score(done.told) && done.best === done.told, done.told === null ? 'no score told' : `${done.told}`);
    check(`${id}: and the score is on its board, under the name of who made it`, !!done.first && done.first.score === done.told && done.first.name === 'Player', done.first ? `${done.first.name}: ${done.first.score}` : 'nothing on the board');
    check(`${id}: and the player is let go at the gate, the camera given back`, !done.driver && done.fov === null && Math.hypot(done.x - built.gate.x, done.z - built.gate.z) < 1.5);
  }
  const after = await world();
  check('each adds one group to the world, one action and one thing that goes by the clock (and, once for them all, what tells who shares a run with whom: src/extras/mates.js); each has its board, its panel and its star', after.groups === ids.length && after.games === ids.length && after.sources === before.sources + ids.length && after.zones === before.zones + ids.length + 1 && after.stands === ids.length && after.slots === ids.length && after.stars === ids.filter((id) => SPECS[id].star !== false).length, after);
  check('nothing was reported wrong by the browser', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await browser.close();
  await server.close();
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed} of ${results.length} checks pass.`);
process.exit(failed ? 1 : 0);
