// Dev tool: the RPG (src/rpg, docs/rpg) laid over the game, in a real browser — and the proof that who does not get
// it fetches nothing of it. Builds the site as `npm run build` does, serves it, and looks:
//   · the build: the page of /rpg is the game's own page (rpg.html, a copy); the RPG's code is in files of its own
//     (assets/rpg-*), which the page does not name: they are fetched when the game asks, never otherwise;
//   · the hosts — the Node server, Cloudflare's local runtime —: /rpg is that page, /rpg/ sends there, / is the fair;
//   · the fair at /, as delivered: one walks in; nothing of the RPG is fetched, nothing of it is there;
//   · /rpg as delivered, for a visitor: it is the fair — its HUD, its games, its room (not a room called "rpg") —
//     and nothing of the RPG; the owner's switch `rpg` on: it comes, at once, at /rpg — not at /; `rpgEverywhere`
//     on: at / too;
//   · /rpg for the administrator, before it is released: the fair with the RPG laid over it — in the town the fair's
//     keys are the fair's (a click and "2" cast nothing), the camera follows as the visitor set it, the games are
//     there; then, in the wild land:
//   · the fight (step M2 — the rules themselves have a test of their own, without a browser: rpg-sim-test.mjs):
//     nothing hunts in the town — no machine is in the Oasis: their land is one of its own, far from the island,
//     drawn, walked on, reached through a rift in the town and left through its own; the fight is on from the few
//     steps round a territory where its machines already hunt; a camp wakes when one comes near, its machines —
//     each a pose of its family's model — drawn in a handful of draw calls whatever their number; aimed at with the camera and shot with the real mouse, a machine
//     loses health and a number flies off it; brought to zero it falls and gives experience; a power costs its
//     energy and cools; Shift dashes; destroyed, the shell starts again by the rift of that land, whole;
//   · classes (step M4): the panel offers five; chosen in the town, another class wears its own six powers and
//     is kept; the six powers worn are chosen there too — a click on one, then on another, and they change places,
//     on the bar as in the panel, kept for the next visit; out in a territory the class is not changed; the sixth power of each (the key F): the Pyromancer's
//     rain of meteors falls, the Stormcaller's storm rides over the robot and strikes, the Guardian is drawn a
//     giant whose every swing is the heavy one — and is its own size again afterwards;
//   · the Guardian of the territory: come near, it is there, its health across the top of the picture; fallen, its
//     core is the hero's, and kept;
//   · the owner's bench (an administrator's): F9 opens it; machines are put round the robot by the dozen and what
//     they cost is read; a number of the game is changed there without the code, in force at once, kept in this
//     browser, and put back as delivered;
//   · components (step M3): a rare machine that falls leaves one under a shaft of light; walked over, it is in the
//     bag and kept in this browser (under a key of the RPG's own); the panel (I) shows it; a click puts it on: the
//     shell is worth more and the robot shows it; the page loaded again, the hero is as it was left;
// Screenshots: tools/preview/rpg/*.png
// usage: node tools/rpg-test.mjs [--q=low] [--no-cf]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';
import { freePort, request, sleep } from './lib/net.mjs';
import { TUNING } from '../src/rpg/tables/tuning.js';
import { POWERS } from '../src/rpg/tables/powers.js';
import { MODELS } from '../src/rpg/tables/models.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools/preview/rpg');
fs.mkdirSync(OUT, { recursive: true });
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const Q = `q=${opt.q || 'low'}`;
const ADMIN_KEY = 'rpg-test-admin-key';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mmf-rpg-test-')), DIST = path.join(TMP, 'dist'), STORE = path.join(TMP, 'store.json');

const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' && !ok ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };
const until = async (fn, ms = 30000) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(250); } };

// ------------------------------------------------------------------------------------------------ the build
// (__TEST__: the game leaves window.__mmf on the page for this tool)
await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' }, build: { outDir: DIST, emptyOutDir: true } });
const text = (f) => fs.readFileSync(path.join(DIST, f), 'utf8');
const RPG_MARKS = ['rpg-layer', 'rpg-bag', 'Corrupted machines hold']; // (what only the RPG's code says)
const assets = fs.readdirSync(path.join(DIST, 'assets')).filter((f) => /\.(js|css)$/.test(f)).map((f) => `assets/${f}`);
const rpgFiles = assets.filter((f) => RPG_MARKS.some((m) => text(f).includes(m)));
{
  const page = text('index.html'), named = [...page.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((m) => m[1]);
  check('the page of /rpg is the game\'s own page', fs.existsSync(path.join(DIST, 'rpg.html')) && text('rpg.html') === page);
  check(`the RPG's code is in files of its own (${rpgFiles.join(', ')})`, rpgFiles.length >= 1 && rpgFiles.every((f) => /^assets\/rpg-/.test(f)), rpgFiles);
  check('…which the page does not name, and which what it names does not hold: they are fetched when asked for only', named.length >= 2 && !named.some((f) => rpgFiles.includes(f)) && !named.some((f) => RPG_MARKS.some((m) => text(f).includes(m))) && !RPG_MARKS.some((m) => page.includes(m)), named);
  console.log(`      (the RPG: ${rpgFiles.map((f) => `${f} ${(fs.statSync(path.join(DIST, f)).size / 1024).toFixed(0)} kB`).join(', ')})`);
}
const isRpg = (u) => rpgFiles.some((f) => u.endsWith(`/${f}`)) || /\/assets\/rpg\//.test(u); // (its code, and what it draws with: the models of the machines)

// ------------------------------------------------------------------------------------------------ the server
const PORT = await freePort(), BASE = `http://127.0.0.1:${PORT}`;
const server = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], {
  env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ADMIN_KEY, SCORES_FILE: STORE, DIST_DIR: DIST, ADDRESS_LIMITS: '0' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
for (let i = 0; i < 300; i++) { try { if ((await fetch(`${BASE}/healthz`)).ok) break; } catch { /* not up yet */ } await sleep(100); }
const api = async (target, body) => { const res = await fetch(`${BASE}${target}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', authorization: `Bearer ${ADMIN_KEY}` }, ...(body && { body: JSON.stringify(body) }) }); return res.json().catch(() => null); };

/** What a host answers at the addresses of the RPG and of the fair (`port`: the Node server's, or the Workers runtime's). */
async function addresses(port, host) {
  const get = (target) => request(port, target, { headers: { accept: 'text/html' } });
  const page = await get('/rpg'), home = await get('/');
  check(`${host}: /rpg is the game's page, as / is`, page.status === 200 && /text\/html/.test(page.headers['content-type'] || '') && page.body.toString() === text('index.html') && home.status === 200 && home.body.toString() === text('index.html'), { status: [page.status, home.status] });
  const slash = await get('/rpg/');
  check(`${host}: /rpg/ sends to /rpg`, [301, 302, 307, 308].includes(slash.status) && /\/rpg$/.test(slash.headers.location || ''), { status: slash.status, to: slash.headers.location });
  check(`${host}: the page is asked for again at each visit`, /no-cache|no-store|must-revalidate/.test(page.headers['cache-control'] || ''), page.headers['cache-control']);
  const js = await get(`/${rpgFiles.find((f) => f.endsWith('.js'))}`);
  check(`${host}: the RPG's code is served when asked for`, js.status === 200 && /javascript/.test(js.headers['content-type'] || ''), { status: js.status });
  const lost = await get('/rpg-nothing-here');
  check(`${host}: an address of nothing is still not found`, lost.status === 404, lost.status);
  const status = JSON.parse((await request(port, '/api/status')).body.toString());
  check(`${host}: the two switches of the RPG are off as delivered`, status.release && status.release.rpg === false && status.release.rpgEverywhere === false, status.release);
}
await addresses(PORT, 'the Node server');

// ------------------------------------------------------------------------------------------------ the browser
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling'] });
const logs = [];
/** A visitor in a browser of their own. `things`: what their browser already keeps (localStorage). */
async function visitor(name, things = {}) {
  const context = await browser.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 });
  await stubOutside(context);
  await context.addInitScript((things) => { try { for (const [k, v] of Object.entries(things)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v); } catch { /* no storage */ } }, things);
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) logs.push(`[${name}] ${m.text().slice(0, 300)}`); });
  page.on('pageerror', (e) => logs.push(`[${name}] ${e.message}`));
  const v = { name, page, context, fetched: [] };
  page.on('request', (r) => v.fetched.push(new URL(r.url()).pathname));
  v.rpg = () => v.fetched.filter(isRpg); // what of the RPG this page asked for
  /** What is there of the RPG, and of the fair. */
  v.look = () => page.evaluate(() => { const a = window.__mmf; return { rpg: !!a.rpg, layer: !!document.querySelector('.rpg-layer'), mark: document.documentElement.classList.contains('rpg-on'), hud: !!document.querySelector('.hud.on'), games: !!a.world.games && !!a.fair, panel: !!document.querySelector('.panel'), room: a.presence ? a.presence.room : '', follow: a.rig.follow, keys: Object.keys(localStorage).filter((k) => k.startsWith('rpg.')) }; });
  return v;
}
/** The visitor opens an address (or is already there), and walks in. */
async function enter(v, url) {
  if (url) await v.page.goto(url);
  await v.page.waitForSelector('.card.ready', { timeout: 280000 });
  await v.page.fill('#mmf-name', v.name.slice(0, 14));
  await v.page.click('.go');
  await v.page.waitForFunction(() => window.__mmf && window.__mmf.ready && window.__mmf.input.enabled, null, { timeout: 60000 });
}

try {
  // ---- as delivered: the fair at /, and /rpg — which is the fair
  const home = await visitor('Fairgoer'), there = await visitor('Curious');
  await enter(home, `${BASE}/?${Q}`);
  await home.page.keyboard.down('KeyW');
  await sleep(3000);
  await home.page.keyboard.up('KeyW');
  const h0 = await home.look();
  check(`the fair's page loads and one walks in (${home.fetched.length} files fetched)…`, home.fetched.length > 20 && h0.hud && h0.games);
  check('…having fetched nothing of the RPG, and holding nothing of it', home.rpg().length === 0 && !h0.rpg && !h0.layer && !h0.mark && h0.keys.length === 0, { fetched: home.rpg(), h0 });
  await enter(there, `${BASE}/rpg?${Q}`);
  await sleep(2500);
  const t0 = await there.look();
  check('as delivered, /rpg is the fair for a visitor: its HUD, its games, its settings…', t0.hud && t0.games && t0.panel, t0);
  check('…in the fair\'s own rooms — not a room called "rpg"', /^main/.test(t0.room) && t0.room === h0.room, { there: t0.room, home: h0.room });
  check('…and nothing of the RPG: not a byte fetched', there.rpg().length === 0 && !t0.rpg && !t0.layer, { fetched: there.rpg(), t0 });
  await there.page.screenshot({ path: path.join(OUT, '1-rpg-as-delivered.png') });
  // ---- the owner's switches, live
  const on = await api('/api/release', { set: { rpg: true } });
  const came = await until(async () => ((await there.look()).rpg ? true : null), 40000);
  check('the owner switches the RPG on at /rpg: a visitor there gets it at once, without loading the page again', on?.release?.rpg === true && !!came && there.rpg().length >= 1, { on: on?.release?.rpg, fetched: there.rpg() });
  await sleep(4000);
  check('…a visitor of the fair at / does not', home.rpg().length === 0 && !(await home.look()).rpg);
  const all = await api('/api/release', { set: { rpgEverywhere: true } });
  const everywhere = await until(async () => ((await home.look()).rpg ? true : null), 40000);
  check('made part of the fair (the second switch), it comes at / too', all?.release?.rpgEverywhere === true && !!everywhere && home.rpg().length >= 1, { fetched: home.rpg() });
  await home.page.screenshot({ path: path.join(OUT, '2-part-of-the-fair.png') });
  await home.context.close(); await there.context.close();
  const off = await api('/api/release', { set: { rpg: false, rpgEverywhere: false } });
  check('both switched off again', off?.release?.rpg === false && off?.release?.rpgEverywhere === false);

  // ---- the administrator at /rpg, before it is released
  {
    const v = await visitor('Owner', { 'mmf.admin': ADMIN_KEY, 'mmf.color': '5' });
    await enter(v, `${BASE}/rpg?${Q}`);
    const ready = await v.page.waitForFunction(() => window.__mmf && window.__mmf.rpg, null, { timeout: 60000 }).then(() => true, () => false);
    const a0 = ready ? await v.look() : null;
    check('the administrator gets the RPG at /rpg before it is released: laid over the fair', ready && a0.rpg && a0.layer && a0.hud && a0.games && v.rpg().length >= 1, a0);
    if (ready) {
      const frames = (n) => v.page.evaluate((n) => { const app = window.__mmf, target = app.frames + n; return new Promise((res) => { const tick = () => (app.frames >= target ? res() : requestAnimationFrame(tick)); tick(); }); }, n);
      check('the fair\'s settings are the visitor\'s as ever: the camera follows the robot', a0.follow === true, a0);
      // in the town the keys are the fair's
      await v.page.mouse.move(480, 300); await v.page.mouse.down(); await frames(3); await v.page.mouse.up();
      await v.page.keyboard.press('Digit2');
      await frames(3);
      const town = await v.page.evaluate(() => { const a = window.__mmf, f = a.rpg.fight, h = f.link.hero; return { on: f.on, quiet: f.quiet(), energy: h.energy, max: h.energyMax, shots: f.link.inst.shots.length, strikes: f.link.inst.strikes.length, bars: document.documentElement.classList.contains('rpg-fighting') }; });
      check('in the town the fight is off: a click and "2" cast nothing, the bars of the fight are not shown', !town.on && town.quiet === 'town' && town.energy === town.max && town.shots === 0 && town.strikes === 0 && !town.bars, town);
      // (…and F is the fair's there, as ever: the camera that flies, which an administrator may — in a fight it is the fight's)
      await v.page.keyboard.press('KeyF'); await frames(3);
      const flew = await v.page.evaluate(() => window.__mmf.hud.root.classList.contains('free'));
      await v.page.keyboard.press('KeyF'); await frames(3);
      const landed = await v.page.evaluate(() => !window.__mmf.hud.root.classList.contains('free'));
      check('…and F is the fair\'s own key there, as ever: its camera takes off, and comes back', flew && landed, { flew, landed });
      await v.page.screenshot({ path: path.join(OUT, '3-town.png') });
      // ---- the fight
      const state = () => v.page.evaluate(() => {
        const a = window.__mmf, f = a.rpg.fight;
        if (!f) return null;
        const h = f.link.hero, ms = [...f.link.monsters.values()];
        return { camps: f.link.camps.length, monsters: ms.length, alive: ms.filter((m) => !m.dead).length, hurt: ms.filter((m) => m.hp < m.hpMax).length, drawn: f.monsters.drawn,
          hero: { integrity: h.integrity, shield: h.shield, energy: h.energy, xp: h.xp, level: h.level, dashes: h.dashes, dead: h.dead }, aim: f.aim.target ? f.aim.target.id : 0, inside: f.inside, quiet: f.quiet(),
          slots: [...document.querySelectorAll('.rpg-slot:not(.empty) .rpg-icon')].filter((i) => i.complete && i.naturalWidth >= 96).length, beams: f.fx.beams.size, drawn2: f.fx.vfx.ribbons.length + f.fx.vfx.shells.length, flying: f.link.inst.shots.filter((k) => k.team === 0).length, swings: h.swings, ready: h.ready.map((t) => t > f.link.now), cooling: [...document.querySelectorAll('.rpg-slot')].map((s) => s.classList.contains('cooling')), bars: document.querySelectorAll('.rpg-bar').length,
          meshes: a.engine.scene.children.filter((o) => /^rpg-(?!zone|gate)/.test(o.name) && o.visible).length, /* (what the machines and the fight are drawn with: the land and its rift are counted apart) */ numbers: [...document.querySelectorAll('.rpg-numbers b')].filter((e) => e.style.display !== 'none').length,
          down: !!a.player.dead, at: [a.player.pos.x, a.player.pos.z], calls: a.engine.perf.calls, script: a.engine.perf.cpuMs };
      });
      /** Turns the camera so that the middle of the picture is on the nearest machine. → its id (0: none) */
      const look = () => v.page.evaluate(() => {
        const a = window.__mmf, f = a.rpg.fight, p = a.player.pos;
        let best = null, near = 1e9;
        for (const m of f.link.monsters.values()) { const d = Math.hypot(m.rx - p.x, m.rz - p.z); if (!m.dead && d < near) { near = d; best = m; } }
        if (!best) return 0;
        const o = f.focus(p), dx = best.rx - o.x, dz = best.rz - o.z;
        a.rig.yaw = Math.atan2(-dx, -dz);
        a.rig.pitch = Math.max(-1.2, Math.min(0.45, Math.atan((best.ry + (best.fly ? 0 : 0.3) - (o.y + 1.55)) / Math.max(1, Math.hypot(dx, dz)))));
        return best.id;
      });
      const f0 = await state();
      check('the fight is there: six powers worn — each with its painting —, the three bars, a territory with its camps', !!f0 && f0.slots === 6 && f0.bars === 3 && f0.camps >= 8, f0);
      check('nothing hunts in the town', !!f0 && f0.monsters === 0 && !f0.inside, f0);
      if (f0) {
        // ---- classes: chosen in the town
        const who = () => v.page.evaluate(() => { const h = window.__mmf.rpg.fight.link.hero; return { cls: h.cls, slots: h.slots.filter(Boolean), titles: [...document.querySelectorAll('.rpg-slot:not(.empty)')].map((s) => s.dataset.name), chips: document.querySelectorAll('.rpg-class').length, kept: (() => { try { return JSON.parse(localStorage.getItem('rpg.char'))?.cls; } catch { return null; } })() }; });
        const c0 = await who();
        await v.page.keyboard.press('KeyI');
        await frames(2);
        const chips = (await who()).chips;
        // ---- more powers than keys: what the class knows and does not wear is shown beside the six. A worn one is
        // clicked, then that one: it takes its key (the Pyromancer's Flame Wall, on the key 2 — cast further down)
        const spare = () => v.page.evaluate(() => {
          const h = window.__mmf.rpg.fight.link.hero, panel = document.querySelector('.rpg-bag').getBoundingClientRect(), tiles = [...document.querySelectorAll('.rpg-build-spare .rpg-power')];
          const clear = (e) => { let o = 1; for (; e && e.nodeType === 1; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
          return { cls: h.cls, slots: h.slots.slice(), spare: tiles.map((t) => t.dataset.power), names: tiles.map((t) => t.dataset.name),
            seen: tiles.length > 0 && tiles.every((t) => { const r = t.getBoundingClientRect(); return clear(t) > 0.9 && r.width >= 40 && r.left >= panel.left && r.right <= panel.right && r.top >= panel.top && r.bottom <= panel.bottom; }),
            bar: [...document.querySelectorAll('.rpg-slot:not(.empty)')].map((e) => e.dataset.name), kept: (() => { try { return JSON.parse(localStorage.getItem('rpg.char'))?.builds?.[h.cls] || null; } catch { return null; } })() };
        });
        const s0 = await spare();
        // ---- every power has its card: what it does, what it costs, how long it waits — read by pointing at it
        const card = (sel = '.rpg-bag .rpg-card') => v.page.evaluate((sel) => {
          const c = document.querySelector(sel), r = c.getBoundingClientRect(), h = window.__mmf.rpg.fight.link.hero;
          // (seen: the whole of it in the picture — on a low screen it stands beside the panel, not cut by it — and what is at its middle is itself)
          const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return { leaf: document.querySelector('.rpg-leaf.on')?.dataset.tab, tabs: [...document.querySelectorAll('.rpg-tabs button')].map((b) => b.dataset.tab).join(), power: c.dataset.power || '', text: c.innerText, on: c.classList.contains('on'),
            seen: r.height > 60 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && !!top && c.contains(top), box: [r.left, r.top, r.right, r.bottom].map(Math.round), thrift: h.mod.thrift, haste: h.mod.haste };
        }, sel);
        // (as the rules have them for this hero: what it costs and how long it waits, written the way the card writes them)
        const says = (k, id) => k.text.includes(POWERS[id].name) && k.text.includes(POWERS[id].says) && new RegExp(`Energy\\s*${Math.round(POWERS[id].cost * k.thrift)}\\b`).test(k.text) && k.text.includes(`in ${+(POWERS[id].cooldown * k.haste).toFixed(2)} s`);
        await v.page.hover(`.rpg-build-worn .rpg-power[data-power="${s0.slots[3]}"]`);
        await frames(2);
        const k1 = await card();
        await v.page.hover('.rpg-build-spare .rpg-power[data-power="flamewall"]');
        await frames(2);
        const k2 = await card();
        check('the panel has two leaves, the powers first; a power pointed at has its card — what it does, its energy and its wait as the rules have them, the key it is on — and one that is not worn says so',
          k1.leaf === 'powers' && k1.tabs === 'powers,items' && k1.seen && k1.power === s0.slots[3] && says(k1, s0.slots[3]) && k1.text.includes('on 2') && k2.power === 'flamewall' && says(k2, 'flamewall') && k2.text.includes('not worn'), { k1, k2 });
        await v.page.click(`.rpg-build-worn .rpg-power[data-power="${s0.slots[3]}"]`);
        await frames(2);
        await v.page.click('.rpg-build-spare .rpg-power[data-power="flamewall"]', { timeout: 5000 }).catch(() => {});
        await frames(3);
        const s1 = await spare();
        check('a class knows more powers than it has keys: the others are shown beside the six; a worn one clicked, then one of those — it takes its key, on the bar too, and is kept', s0.cls === 'pyro' && s0.spare.join() === 'flamewall,wisp,phoenixdive,flashfire' && s0.names[0] === 'Flame Wall' && s0.seen && s1.slots[3] === 'flamewall' && s1.spare.length === 4 && s1.spare.includes(s0.slots[3]) && !s1.spare.includes('flamewall') && s1.seen && s1.bar[3] === 'Flame Wall' && s1.kept?.[3] === 'flamewall', { s0, s1 });
        await v.page.click('.rpg-class:not(.on)');
        await frames(3);
        const c1 = await who();
        await v.page.keyboard.press('KeyI');
        check(`the shell's panel offers the classes (${chips}); chosen in the town, another wears its own six powers — and is kept`, chips === 5 && c1.cls !== c0.cls && c1.slots.length === 6 && c1.slots.every((id) => !c0.slots.includes(id)) && c1.titles.join() !== c0.titles.join() && c1.kept === c1.cls, { c0, c1 });
        // ---- the build: the six powers worn are chosen among those of the class, in the town
        const build = () => v.page.evaluate(() => {
          const a = window.__mmf, h = a.rpg.fight.link.hero;
          // (seen: each tile drawn — nothing above it makes it clear as glass —, the six in a row inside the panel, in the order of the keys)
          const panel = document.querySelector('.rpg-bag').getBoundingClientRect(), worn = [...document.querySelectorAll('.rpg-build-worn .rpg-power')], at = worn.map((b) => b.getBoundingClientRect());
          const clear = (e) => { let o = 1; for (; e && e.nodeType === 1; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
          return { slots: h.slots.slice(), bar: [...document.querySelectorAll('.rpg-slot:not(.empty)')].map((s) => s.dataset.name), tiles: worn.map((b) => b.dataset.power),
            seen: worn.length === 6 && worn.every((b, i) => clear(b) > 0.9 && at[i].width >= 40 && at[i].left >= panel.left && at[i].right <= panel.right && at[i].top >= panel.top && at[i].bottom <= panel.bottom && Math.abs(at[i].top - at[0].top) < 2 && (!i || at[i].left > at[i - 1].right - 1)),
            alone: [...document.querySelectorAll('.rpg-power.alone')].map((b) => b.dataset.power), cannot: document.querySelectorAll('.rpg-power.cannot').length, pick: document.querySelectorAll('.rpg-power.pick').length,
            kept: (() => { try { return JSON.parse(localStorage.getItem('rpg.char'))?.builds?.[h.cls] || null; } catch { return null; } })() };
        });
        await v.page.keyboard.press('KeyI');
        await frames(2);
        // (the powers on the keys 1 and 3 change places: those the rest of this test does not cast)
        const w0 = await build();
        await v.page.click(`.rpg-power[data-power="${w0.slots[2]}"]`);
        await frames(2);
        const w1 = await build();
        await v.page.click(`.rpg-power[data-power="${w0.slots[4]}"]`);
        await frames(3);
        const w2 = await build();
        // (and a power this class knows besides its six — the Lightning Rod — on the key 3: cast further down)
        await v.page.click(`.rpg-build-worn .rpg-power[data-power="${w2.slots[4]}"]`);
        await frames(2);
        await v.page.click('.rpg-build-spare .rpg-power[data-power="rod"]', { timeout: 5000 }).catch(() => {});
        await frames(3);
        const w3 = await build();
        await v.page.keyboard.press('KeyI');
        check('the panel shows the six powers worn, each under what casts it; a click on one, then on another: they change places — on the bar too —, and the choice is kept', w0.seen && w2.seen && w0.tiles.join() === w0.slots.join() && w1.pick === 1 && w1.cannot === 2 && w2.pick === 0 && w2.slots[2] === w0.slots[4] && w2.slots[4] === w0.slots[2] && w2.slots[3] === w0.slots[3] && w2.bar[2] === w0.bar[4] && w2.bar[4] === w0.bar[2] && !!w2.kept && w2.kept.join() === w2.slots.join(), { w0, w1, w2 });
        check('…the basic power and the greatest stay where they are, while the class knows no other of their kind', w0.alone.join() === [w0.slots[0], w0.slots[5]].join(), w0.alone);
        check('…and another class has its own to choose from: the Stormcaller puts its Lightning Rod on a key', w3.seen && w3.slots[4] === 'rod' && w3.slots.filter((id, i) => i !== 4).join() === w2.slots.filter((id, i) => i !== 4).join() && w3.bar[4] === 'Lightning Rod' && w3.kept?.[4] === 'rod', { w2: w2.slots, w3 });
        // ---- the machines are not in the Oasis: their lands are lands of their own, far from the island, each reached
        // through its rift — the rifts stand in a row in the town
        const where = () => v.page.evaluate(() => {
          const a = window.__mmf, f = a.rpg.fight, L = f.lands, view = L.cur.view, p = a.player.pos, h = f.link.hero;
          return { x: +p.x.toFixed(1), y: +p.y.toFixed(2), z: +p.z.toFixed(1), onLand: L.inside, on: L.cur.key, made: [...L.made.keys()], name: f.land.name, level: f.land.level, inside: f.inside, quiet: f.quiet(),
            mark: document.documentElement.classList.contains('rpg-zone'), map: getComputedStyle(document.querySelector('.minimap')).visibility, pill: a.hud.root.querySelector('.pill.zone')?.textContent,
            ground: +a.world.collision.groundAt(p.x, p.z, p.y + 0.3).toFixed(2), grounded: a.player.grounded, swimming: a.player.swimming, island: a.world.data.half, camps: f.link.camps.length, far: Math.min(...f.link.camps.map((c) => Math.hypot(c.x, c.z))),
            campsOn: f.link.camps.filter((c) => view.holds(c.x, c.z)).length, rifts: L.rifts.list.map((g) => ({ key: g.key, x: +g.at.x.toFixed(1), z: +g.at.z.toFixed(1), seen: g.mesh.visible && !!g.mesh.parent, says: g.label.textContent, sealed: !!g.sealed })),
            entry: [f.land.entry.x, f.land.entry.z].map((n) => +n.toFixed(1)), shown: [...L.made.values()].filter((m) => m.view.group.visible).map((m) => m.key),
            land: !!view.group.getObjectByName('rpg-land'), rocks: view.group.getObjectByName('rpg-rocks')?.count || 0, trees: view.zone.trees.length, standing: view.props.reduce((n, P) => n + (P.near?.count || 0) + P.rest.count, 0), lake: !!view.zone.lake,
            tiered: view.zone.tiered, lift: (() => { const c = view.zone.ground.cellAt(p.x, p.z); return c >= 0 ? +view.zone.lift[c * 4].toFixed(2) : -1; })(), finds: view.finds.map((q) => (q.open ? 1 : 0)).join(''), beams: view.finds.filter((q) => q.beam.visible).length,
            drops: f.link.drops.size, bag: h.bag.length, said: [...document.querySelectorAll('.rpg-note > div')].map((e) => e.textContent).join(' | '), abilities: h.abilities.join(), cores: h.cores.join(),
            hero: JSON.stringify([h.cls, h.level, h.gear, h.bag.length]), models: Object.keys(f.monsters.rigs).sort().join() };
        });
        const t0 = await where();
        check(`no machine is in the Oasis: every camp (${t0.camps}) is on a land of its own, far out from the island, which is not drawn from here — a rift for each land (${t0.rifts.length}) stands in the town, in a row, its land's name over it and what it is — or what seals it: no level opens a rift, the cores of the Guardians do (${t0.rifts.filter((r) => r.sealed).length} are sealed)`,
          t0.camps >= 10 && t0.far > t0.island * 3 && !t0.onLand && !t0.mark && t0.map === 'visible' && t0.land && t0.rocks >= 30 && t0.shown.length === 0 && t0.rifts.length >= 2 && t0.rifts.every((r) => r.seen && Math.hypot(r.x, r.z) < t0.island && !/level/i.test(r.says))
          && t0.rifts[0].says.startsWith('The Ash Flats') && !t0.rifts[0].sealed && !t0.rifts[1].sealed && t0.rifts.slice(2).every((r) => r.sealed && /Sealed — the .+ Core.* opens? it$/.test(r.says)) && new Set(t0.rifts.map((r) => r.says)).size === t0.rifts.length && t0.rifts.every((r, i) => !i || Math.hypot(r.x - t0.rifts[i - 1].x, r.z - t0.rifts[i - 1].z) > 6), t0);
        // (standing in the first rift: a moment later the robot is on that land, at its way in)
        await v.page.evaluate(() => { const a = window.__mmf, g = a.rpg.fight.lands.rifts.list[0].at; a.player.teleport(g.x, g.z, 0); });
        const there = await until(async () => { const s = await where(); return s.onLand && s.grounded && s.mark ? s : null; }, 30000);
        await frames(12);
        const t1 = await where();
        check('standing in the rift, the robot is on that land a moment later — at its way in, on its ground, where nothing hunts; the fair\'s map of the island is put away there',
          !!there && t1.onLand && t1.mark && t1.map === 'hidden' && Math.hypot(t1.x - t1.entry[0], t1.z - t1.entry[1]) < 3 && t1.grounded && !t1.swimming && Math.abs(t1.y - t1.ground) < 0.3 && !t1.inside && t1.quiet === 'town', { there, t1 });
        await v.page.screenshot({ path: path.join(OUT, '4-land.png') });
        // (one walks on it as on the island: west, towards the territory — until a few steps are made, however fast the computer)
        await v.page.keyboard.down('KeyW');
        const walked = await until(async () => { const s = await where(); return s.x < t1.x - 4 ? s : null; }, 30000);
        await v.page.keyboard.up('KeyW');
        check('…one walks on it as on the island: the ground of that land under the feet', !!walked && walked.onLand && walked.grounded && Math.abs(walked.y - walked.ground) < 0.3, { t1, walked });
        // (what the middle of the picture points at, no machine near: the ground of that land — the fair's map knows
        // nothing of it. The camera is put above the robot, looking down ahead of it, for the time of the question)
        const pointed = await v.page.evaluate(() => {
          const a = window.__mmf, f = a.rpg.fight, cam = a.engine.camera, p = a.player.pos, was = [cam.position.clone(), cam.quaternion.clone()];
          cam.position.set(p.x + 6, p.y + 5, p.z); cam.lookAt(p.x - 14, p.y, p.z); cam.updateMatrixWorld(true);
          f._aim();
          const at = f.aim, out = { y: +at.py.toFixed(2), ground: +f.lands.cur.zone.heightAt(at.px, at.pz).toFixed(2), far: +Math.hypot(at.px - p.x, at.pz - p.z).toFixed(1), target: !!at.target };
          cam.position.copy(was[0]); cam.quaternion.copy(was[1]); cam.updateMatrixWorld(true);
          return out;
        });
        check('…and what the middle of the picture points at there is the ground of that land: where a power called down from the sky will fall', !pointed.target && Math.abs(pointed.y - pointed.ground) < 0.6 && pointed.far > 4 && pointed.far < 40, pointed);
        // (and back: the rift that stands on the land leads home)
        const goHome = async () => {
          await v.page.evaluate(() => { const a = window.__mmf, g = a.rpg.fight.lands.cur.view.back; a.player.teleport(g.x, g.z, 0); });
          const back = await until(async () => { const s = await where(); return !s.onLand && !s.mark ? s : null; }, 30000);
          await frames(12);
          return back;
        };
        const home = await goHome();
        const t3 = await where(), fromGate = Math.hypot(t3.x - t3.rifts[0].x, t3.z - t3.rifts[0].z);
        check('…and its own rift leads home: the robot stands by that land\'s rift of the Oasis again, a few steps from it, the map back — and the land is no longer drawn', !!home && !t3.onLand && !t3.mark && t3.map === 'visible' && fromGate > 2.5 && fromGate < 9 && t3.quiet === 'town' && t3.shown.length === 0 && t3.pill !== t1.name, { t3, fromGate });
        // (a sealed rift lets nobody through: standing in it, one is told what opens it — and stays in the Oasis)
        await v.page.evaluate(() => { const a = window.__mmf, g = a.rpg.fight.lands.rifts.list[2].at; a.player.teleport(g.x, g.z, 0); });
        const told = await until(async () => { const s = await where(); return /Sealed/.test(s.said) ? s : null; }, 30000);
        await frames(20);
        const t3b = await where();
        check(`a sealed rift lets nobody through: who stands in it is told what opens it ("${told?.said}") and stays in the Oasis`, !!told && /Sealed — the .+ Core opens it/.test(told.said) && !t3b.onLand && t3b.made.join() === 'ash' && t3b.quiet === 'town', { told: told?.said, t3b });
        // (the second rift: another land, made when one first goes there — and the hero comes as it is)
        await v.page.evaluate(() => { const a = window.__mmf, g = a.rpg.fight.lands.rifts.list[1].at; a.player.teleport(g.x, g.z, 0); });
        const other = await until(async () => { const s = await where(); return s.onLand && s.on !== 'ash' && s.grounded && s.mark ? s : null; }, 30000);
        await v.page.evaluate(() => window.__mmf.rpg.fight.lands.cur.view.ready);
        await frames(14);
        const t4 = await where();
        check(`the second rift leads to another land, made when one first goes there (${t4.name}): its own ground — in terraces —, what is to be found on it under beams of light (${t4.beams}), its own machines — and the hero comes as it is`,
          !!other && t3.made.join() === 'ash' && t4.made.join() === 'ash,peaks' && t4.on === 'peaks' && t4.name !== t1.name && t4.pill === t4.name && t4.shown.join() === 'peaks' && t4.land && t4.tiered && t4.finds.length >= 4 && t4.beams === t4.finds.length && !t4.finds.includes('1')
          && Math.hypot(t4.x - t4.entry[0], t4.z - t4.entry[1]) < 3 && Math.abs(t4.y - t4.ground) < 0.3 && t4.camps >= 10 && t4.campsOn === t4.camps && Math.hypot(t4.x - t1.x, t4.z - t1.z) > 1000 && t4.hero === t3.hero && t4.quiet === 'town', { t3, t4 });
        await v.page.screenshot({ path: path.join(OUT, '4-land-2.png') });
        // ---- the relief one climbs. At the foot of a way up the robot runs at it, jumping all the way: a ramp is
        // walked, low ledges are hopped, tall ones stop who has no Spring Legs. (The machines are put away meanwhile.
        // However slow the pictures: what is asked is where the robot stands in the end, after as many tries as it takes.)
        const climb = async (n, tries = 44) => {
          await v.page.evaluate((n) => {
            const a = window.__mmf, f = a.rpg.fight, z = f.lands.cur.zone, w = z.ways[n], out = w.len * z.cell + 7;
            f.link.inst.camps.splice(0); for (const m of f.link.inst.monsters) { m.dead = true; m.hp = 0; }
            f.link.hero.integrityMax = f.link.hero.integrity = 1e6;
            a.player.teleport(z.x0 + (w.i + 0.5) * z.cell + w.di * out, z.z0 + (w.j + 0.5) * z.cell + w.dj * out, 0); a.rig.snap(a.player.pos, Math.atan2(w.di, w.dj));
          }, n);
          await frames(6);
          const from = (await where()).lift;
          let s = null, top = -1e9;
          await v.page.keyboard.down('KeyW');
          for (let k = 0; k < tries; k++) { await v.page.keyboard.press('Space'); await frames(3); s = await where(); top = Math.max(top, s.y); if (s.lift >= from + 4.7 && s.grounded) break; }
          await v.page.keyboard.up('KeyW');
          await frames(4);
          return { from, to: s.lift, rose: +(top - (await where()).y).toFixed(2) };
        };
        const kinds = await v.page.evaluate(() => window.__mmf.rpg.fight.lands.cur.zone.ways.map((w) => w.kind));
        const up0 = await climb(kinds.indexOf('ramp')), up1 = await climb(kinds.indexOf('hop'));
        check(`on that land one climbs: a ramp is walked up (from ${up0.from} to ${up0.to} m over the floor), and low ledges are hopped, one after the other (from ${up1.from} to ${up1.to} m)`,
          kinds.join() === 'ramp,hop,spring,spring' && up0.from === 0 && Math.abs(up0.to - 4.8) < 0.01 && Math.abs(up1.from - 4.8) < 0.01 && Math.abs(up1.to - 9.6) < 0.01, { kinds, up0, up1 });
        const no = await climb(kinds.indexOf('spring'), 30);
        await v.page.evaluate(() => { window.__mmf.rpg.fight.link.hero.abilities.push('spring'); });
        const yes = await climb(kinds.indexOf('spring'));
        await v.page.evaluate(() => { window.__mmf.rpg.fight.link.hero.abilities.length = 0; });
        check(`…the tall ledges stop who has no stronger legs (still at ${no.to} m after thirty jumps at them) — and the Spring Legs take them (to ${yes.to} m)`,
          Math.abs(no.from - 9.6) < 0.01 && Math.abs(no.to - 9.6) < 0.01 && Math.abs(yes.from - 9.6) < 0.01 && Math.abs(yes.to - 14.4) < 0.01, { no, yes });
        // (what is found: the robot comes to a chest — it opens, its beam goes out, components lie round it)
        const cz0 = await where();
        await v.page.evaluate(() => { const a = window.__mmf, z = a.rpg.fight.lands.cur.zone, c = z.chests.find((q) => q.kind === 'chest' && q.needs === 1 && q.site === undefined); a.player.teleport(c.x + 1, c.z, 0); a.rig.snap(a.player.pos, Math.PI / 2); });
        const pried = await until(async () => { const s = await where(); return s.finds.includes('1') && s.drops + s.bag >= cz0.drops + cz0.bag + 2 ? s : null; }, 30000);
        await v.page.screenshot({ path: path.join(OUT, '4-chest.png') });
        check('…and what is found there: who comes to a chest opens it — its beam goes out, two components fall out of it (and are picked up by who stands there)', !!pried && pried.beams === cz0.beams - 1 && pried.finds.split('').filter((q) => q === '1').length === 1, { before: { finds: cz0.finds, beams: cz0.beams, drops: cz0.drops, bag: cz0.bag }, pried });
        const home2 = await goHome();
        const t5 = await where(), from2 = Math.hypot(t5.x - t5.rifts[1].x, t5.z - t5.rifts[1].z);
        check('…and from there one comes home by that land\'s own rift in the row', !!home2 && !t5.onLand && t5.map === 'visible' && from2 > 2.5 && from2 < 9 && t5.shown.length === 0 && t5.pill !== t4.name, { t5, from2 });
        // (the other rifts open to who holds the cores they ask for — given here for the time of the visit, and taken
        // back —, each leads to its own land: what the page draws of each is made and shown — a land whose shader did
        // not compile, or whose models did not arrive, is seen here)
        await v.page.evaluate(() => { window.__mmf.rpg.fight.link.hero.cores.push('ember', 'stone', 'frost', 'bloom'); });
        await frames(4);
        const unsealed = await where();
        const others = [];
        for (let k = 2; k < t0.rifts.length; k++) {
          await v.page.evaluate((k) => { const a = window.__mmf, g = a.rpg.fight.lands.rifts.list[k].at; a.player.teleport(g.x, g.z, 0); }, k);
          const got = await until(async () => { const s = await where(); return s.onLand && s.on === t0.rifts[k].key && s.grounded ? s : null; }, 30000);
          await v.page.evaluate(() => window.__mmf.rpg.fight.lands.cur.view.ready);
          await v.page.evaluate(() => Promise.all(Object.values(window.__mmf.rpg.fight.monsters.asked))); // (the models of that land's own machines: asked for on the way in)
          await frames(14);
          const s = await where(), more = await v.page.evaluate(() => { const view = window.__mmf.rpg.fight.lands.cur.view, h = view.group.getObjectByName('rpg-houses'); return { houses: h?.count || 0, built: view.zone.houses.length, sorts: view.props.length, asked: (view.look.trees?.length || 0) + (view.look.decor?.length || 0) + new Set(view.zone.dress.map((t) => `${t.kind}:${t.v}`)).size }; }); // (its trees, what is only looked at, and what dresses its places: a sort of each drawn)
          await v.page.screenshot({ path: path.join(OUT, `4-land-${k + 1}.png`) });
          const back = await goHome(), after = await where();
          others.push({ key: t0.rifts[k].key, name: s.name, ok: !!got && s.pill === s.name && t0.rifts[k].says.startsWith(s.name) && s.shown.join() === s.on && s.land && s.camps >= 10 && s.campsOn === s.camps && Math.hypot(s.x - s.entry[0], s.z - s.entry[1]) < 3
            && Math.abs(s.y - s.ground) < 0.3 && s.hero === t5.hero && more.sorts === more.asked && more.houses === more.built && (s.trees === 0 || s.standing > 0) && !!back && Math.hypot(after.x - after.rifts[k].x, after.z - after.rifts[k].z) < 9
            && (s.on !== 'frost' || (!/gunner|brute/.test(t3.models) && /brute/.test(s.models) && /gunner/.test(s.models))), ...more, trees: s.trees, standing: s.standing, models: s.models });
        }
        await v.page.evaluate(() => { const f = window.__mmf.rpg.fight; f.link.hero.cores.length = 0; f.link.save(); });
        check(`…and the rifts that were sealed open to who holds the cores they ask for, each to its own land (${others.map((o) => o.name).join('; ')}): its ground, what stands on it — the trees of one, the buildings of another —, its machines, their models fetched on the way in; and home again by its own rift`,
          unsealed.rifts.every((r) => !r.sealed) && others.length === t0.rifts.length - 2 && others.every((o) => o.ok) && others.some((o) => o.houses >= 60) && others.some((o) => o.trees >= 200), { others, rifts: unsealed.rifts });
        // (the rest of this test is played on the first land: through its rift again — a new instance of it)
        await v.page.evaluate(() => { const a = window.__mmf, g = a.rpg.fight.lands.rifts.list[0].at; a.player.teleport(g.x, g.z, 0); });
        const again = await until(async () => { const s = await where(); return s.onLand && s.on === 'ash' && s.grounded ? s : null; }, 30000);
        check('…and the first land again: its machines are there afresh', !!again && again.camps >= 10 && again.campsOn === again.camps && again.hero === t5.hero, again);
        // ---- the places of a land (core/zone.js, `sites`): named places to go to, each with something of its own to do
        // — an outpost to take, a beacon to climb and light, a ruin to search, a survivor to free, a root of the
        // corruption to destroy —, trails between them, and a map of the land where the fair's map of the island is.
        // (How each is made and ruled is the rules test's: here, that the page shows them, tells them, and keeps what
        // is to be kept. What the hero gains meanwhile is taken back, so that the checks below start as they did.)
        {
        const place = () => v.page.evaluate(() => {
          const a = window.__mmf, f = a.rpg.fight, L = f.lands.cur, z = L.zone, inst = f.link.inst, h = f.link.hero, map = document.querySelector('.rpg-map'), cv = map?.querySelector('canvas'), p = a.player.pos;
          let inked = 0;
          if (cv) { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < d.length; i += 4 * 97) if (d[i] > 0) inked++; }
          return { kinds: z.sites.map((o) => o.kind).sort().join(), map: map ? getComputedStyle(map).display : '', title: map?.querySelector('b')?.textContent || '', inked, known: f.map.last?.known ?? -1, done: f.map.last?.done ?? -1,
            labels: [...document.querySelectorAll('.rpg-place.on')].map((e) => e.textContent), told: (window.__told || []).slice(), walls: z.houses.filter((o) => o.wall).length, built: z.houses.length, drawn: L.view.group.getObjectByName('rpg-houses')?.count || 0,
            trail: z.trail.reduce((n, t) => n + t, 0), lit: h.lit.join(), rescued: h.rescued.join(), weak: inst.weak, gone: inst.sites.filter((s) => s.gone).map((s) => s.name).join(), kept: JSON.parse(localStorage.getItem('rpg.char') || 'null'),
            said: [...document.querySelectorAll('.rpg-note > div')].map((e) => e.textContent).join(' | '), finds: L.view.finds.map((q) => (q.open ? 1 : 0)).join(''), y: +p.y.toFixed(2),
            lift: (() => { const c = z.ground.cellAt(p.x, p.z); return c >= 0 ? +z.lift[c * 4].toFixed(2) : -1; })(), grounded: a.player.grounded, rig: Object.keys(f.monsters.rigs).includes('node') ? f.monsters.rigs.node.mesh.count : -1 };
        });
        // (what is said across the picture is kept as it comes: a level gained may be said over it a moment later)
        const was = await v.page.evaluate(() => { const f = window.__mmf.rpg.fight, b = f.bars, h = f.link.hero; window.__banner = b.banner; window.__told = []; b.banner = function (t, l) { window.__told.push(`${t}: ${l || ''}`); return window.__banner.call(b, t, l); }; return { level: h.level, xp: h.xp, bag: h.bag.length, pitch: window.__mmf.rig.pitch }; });
        /** The robot is put before a place of the land — `far` m out from its way in, looking at it —, its shell sturdy. → what the place is */
        const toPlace = (kind, far = 0, nth = 0) => v.page.evaluate(([kind, far, nth]) => {
          const a = window.__mmf, f = a.rpg.fight, o = f.lands.cur.zone.sites.filter((q) => q.kind === kind)[nth], d = Math.hypot(o.gate.x - o.x, o.gate.z - o.z), ux = d ? (o.gate.x - o.x) / d : 1, uz = d ? (o.gate.z - o.z) / d : 0;
          f.link.hero.integrityMax = f.link.hero.integrity = 1e6;
          a.player.teleport(o.gate.x + ux * far, o.gate.z + uz * far, 0); a.rig.snap(a.player.pos, Math.atan2(ux, uz)); a.rig.pitch = -0.12;
          const find = f.link.inst.chests.find((c) => c.site === o.id), camp = f.link.inst.camps.find((c) => c.site === o.id);
          return { id: o.id, name: o.name, level: o.level, find: find ? find.i : -1, camp: camp ? camp.i : -1, foot: +a.player.pos.y.toFixed(2), top: find ? +find.y.toFixed(2) : 0 };
        }, [kind, far, nth]);
        /** …and by what is to be found there (its cache, its cage, the top of its tower). */
        const toFind = (i) => v.page.evaluate((i) => { const a = window.__mmf, c = a.rpg.fight.link.inst.chests[i]; a.player.teleport(c.x + (c.kind === 'survivor' ? 1.6 : c.kind === 'chest' ? 1 : 0.5), c.z, 0); }, i);
        /** The machines of a camp, as the rules have them — `fell`: they fall, by the hero's hand. */
        const held = (camp, fell = false, only = '') => v.page.evaluate(([camp, fell, only]) => {
          const f = window.__mmf.rpg.fight, inst = f.link.inst, c = inst.camps[camp], list = inst.monsters.filter((m) => !m.dead && m.camp === camp && (!only || m.fam === only));
          if (fell) for (const m of list) inst._kill(m, f.link.id);
          return { state: c.state, fams: [...new Set(list.map((m) => m.fam))].sort().join(), n: list.length };
        }, [camp, fell, only]);
        await frames(4);
        const p0 = await place();
        // an outpost: its walls, its name over it — and across the picture as one comes to it —, its garrison awake
        const fort = await toPlace('outpost', 10);
        const seenFort = await until(async () => { const s = await place(), g = await held(fort.camp); return g.state === 1 && s.labels.some((t) => t.startsWith(fort.name)) && s.known >= 1 ? { ...s, garrison: g } : null; }, 30000);
        await v.page.screenshot({ path: path.join(OUT, '4-outpost.png') });
        await toPlace('outpost');
        const atFort = seenFort && (await until(async () => { const s = await place(); return s.told.some((t) => t.startsWith(fort.name)) ? { ...s, garrison: seenFort.garrison } : null; }, 30000));
        await toFind(fort.find);
        const shutCache = await until(async () => { const s = await place(); return /cache is sealed/.test(s.said) ? s : null; }, 30000);
        await held(fort.camp, true);
        const taken = await until(async () => { const s = await place(); return s.finds[fort.find] === '1' && s.told.some((t) => /Taken/.test(t)) ? s : null; }, 30000);
        check(`a land has places to go to (${p0.kinds.split(',').length}: outposts, beacons, ruins, survivors, a root of the corruption, a camp), trails between them, and its own map where the fair's is — the land painted on it, its places marked as one comes to know them`,
          p0.kinds === 'beacon,beacon,cage,cage,camp,node,outpost,outpost,ruin,ruin' && p0.map !== 'none' && p0.title.startsWith(again.name) && p0.inked > 100 && p0.known <= 2 && p0.trail > 150 && !!atFort && atFort.known >= 1 && atFort.known < 10, { ...p0, kept: undefined, after: atFort && { known: atFort.known } });
        check(`…an outpost (${fort.name}): walls round a yard (${p0.walls} runs of wall on that land, each drawn), its name over it and across the picture as one comes to it, a garrison that wakes (${atFort?.garrison.fams}) — its cache sealed while the garrison stands, open once it has fallen`,
          !!atFort && p0.walls >= 12 && p0.drawn === p0.built && /sentry/.test(atFort.garrison.fams) && atFort.told.some((t) => t === `${fort.name}: Outpost — a garrison holds it`) && !!shutCache && shutCache.finds[fort.find] === '0' && !!taken, { fort, garrison: atFort?.garrison, told: (taken || atFort)?.told, said: shutCache?.said });
        // a beacon: a tower of five steps — the first climbed here as a player does, running at it and jumping (its
        // shelf is that of a mountain's low ledges, half as deep) —, lit by who stands at its top: every place of the
        // land is on the map from then on, and the hero keeps that
        const mast = await toPlace('beacon', 3);
        await frames(6);
        let up = null;
        await v.page.keyboard.down('KeyW');
        for (let k = 0; k < 44; k++) { await v.page.keyboard.press('Space'); await frames(3); up = await place(); if (up.lift >= mast.level + 1.59 && up.grounded) break; }
        await v.page.keyboard.up('KeyW');
        await toFind(mast.find);
        const litUp = await until(async () => { const s = await place(); return s.lit === `ash:${mast.id}` && s.known === 10 && s.finds[mast.find] === '1' && s.kept?.lit?.join() === s.lit ? s : null; }, 30000);
        await v.page.screenshot({ path: path.join(OUT, '4-beacon.png') });
        check(`…a beacon (${mast.name}): its first step is climbed by its shelf, jumping (to ${up && (up.lift - mast.level).toFixed(1)} m); who stands at its top (${litUp && (litUp.lift - mast.level).toFixed(1)} m up) lights it — said across the picture, every place of the land on the map (${litUp?.known}), kept`,
          !!up && Math.abs(up.lift - mast.level - 1.6) < 0.01 && !!litUp && Math.abs(litUp.y - mast.top) < 0.3 && Math.abs(litUp.lift - mast.level - 8) < 0.01 && litUp.told.some((t) => t.startsWith(`${mast.name}: Lit`)), { mast, up: up && { lift: up.lift, grounded: up.grounded }, lit: litUp && { y: litUp.y, lift: litUp.lift, lit: litUp.lit, known: litUp.known, told: litUp.told } });
        // a ruin: what is left of walls, a cache among them — open to who comes
        const ruin = await toPlace('ruin');
        const searched = await until(async () => { const s = await place(); return s.finds[ruin.find] === '1' ? s : null; }, 30000);
        // a survivor: caged, guarded — the cage locked while its guards stand; freed, it is gone home, and counted
        const cage = await toPlace('cage', 2);
        const guarded = await until(async () => { const g = await held(cage.camp); return g.state === 1 && g.n > 0 ? g : null; }, 30000);
        const caged = await v.page.evaluate((i) => { const q = window.__mmf.rpg.fight.lands.cur.view.finds[i]; return { robot: q.mesh.visible && q.mesh.geometry.attributes.position.count > 500, bars: !!q.bars && q.bars.visible && q.bars.scale.y === 1 }; }, cage.find);
        await v.page.screenshot({ path: path.join(OUT, '4-cage.png') });
        await toFind(cage.find);
        const locked = await until(async () => { const s = await place(); return /cage is locked/.test(s.said) ? s : null; }, 30000);
        await held(cage.camp, true);
        const freed = await until(async () => { const s = await place(); return s.rescued === `ash:${cage.id}` && s.kept?.rescued?.join() === s.rescued && s.told.some((t) => t.startsWith(`${cage.name} is free`)) ? s : null; }, 30000);
        const gone = await v.page.evaluate((i) => { const q = window.__mmf.rpg.fight.lands.cur.view.finds[i]; return { robot: q.mesh.visible, bars: q.bars.scale.y }; }, cage.find);
        await v.page.keyboard.press('KeyI');
        await frames(4);
        const counted = await v.page.evaluate(() => document.querySelector('.rpg-totals .home')?.textContent || '');
        await v.page.keyboard.press('KeyI');
        await frames(2);
        check(`…a ruin (${ruin.name}): its cache opens to who comes; a survivor (${cage.name}): a small robot in a cage, guarded (${guarded?.fams}) — the cage locked while its guards stand; they fallen, it is free: said across the picture, gone from its cage, counted in the panel ("${counted}"), kept`,
          !!searched && !!guarded && caged.robot && caged.bars && !!locked && locked.rescued === '' && !!freed && !gone.robot && gone.bars < 0.5 && /1 survivor brought home/.test(counted), { ruin, cage, guarded, caged, locked: locked?.said, freed: freed && { rescued: freed.rescued, told: freed.told }, gone, counted });
        // a root of the corruption: a machine that stands there, with its own model; destroyed, the land's Guardian is the weaker
        const root = await toPlace('node', 2);
        const rooted = await until(async () => { const g = await held(root.camp, false, 'node'), s = await place(); return g.n === 1 && s.rig >= 1 ? { ...g, rig: s.rig } : null; }, 40000);
        await v.page.screenshot({ path: path.join(OUT, '4-root.png') });
        await held(root.camp, true, 'node');
        const uprooted = await until(async () => { const s = await place(); return s.weak > 0 && s.gone === root.name && s.done === 5 && s.told.some((t) => /root of the corruption is destroyed/.test(t)) ? s : null; }, 30000);
        check(`…and a root of the corruption (${root.name}): it stands there, drawn with its own model; destroyed, the Guardian of the land is the weaker for it (${uprooted && Math.round(uprooted.weak * 100)} % of its health) — said across the picture, marked on the map, which counts the places done ("${uprooted?.title}")`,
          !!rooted && !!uprooted && Math.abs(uprooted.weak - TUNING.node.weak) < 1e-9 && uprooted.told.some((t) => t.includes(`${Math.round(TUNING.node.weak * 100)} % less health`)) && uprooted.done === 5 && / · 5\/9$/.test(uprooted.title), { root, rooted, uprooted: uprooted && { weak: uprooted.weak, gone: uprooted.gone, done: uprooted.done, told: uprooted.told } });
        // a camp of survivors: a fire, a tent — nothing to fight there: by the fire the shell mends
        const rest = await toPlace('camp');
        const atCamp = await until(async () => { const s = await place(); return s.told.some((t) => t.startsWith(`${rest.name}: A camp of survivors`)) ? s : null; }, 30000);
        await v.page.screenshot({ path: path.join(OUT, '4-camp.png') });
        const mended = await v.page.evaluate(async () => {
          const a = window.__mmf, f = a.rpg.fight, h = f.link.hero, z = f.lands.cur.zone, o = z.sites.find((q) => q.kind === 'camp'), kinds = (list) => [...new Set(list.map((t) => t.kind))].sort().join();
          h.integrityMax = 200; h.integrity = 30; h.hitAt = -99;
          a.player.teleport(o.x + 2, o.z + 1, 0);
          const t0 = performance.now();
          let said = false;
          while (performance.now() - t0 < 25000 && h.integrity < h.integrityMax) { said ||= [...document.querySelectorAll('.rpg-note > div')].some((e) => /By the fire/.test(e.textContent)); await new Promise((r) => setTimeout(r, 100)); }
          return { integrity: Math.round(h.integrity), max: h.integrityMax, said, awake: f.link.inst.monsters.filter((m) => !m.dead && Math.hypot(m.x - o.x, m.z - o.z) < 30).length, here: kinds(z.dress.filter((t) => Math.hypot(t.x - o.x, t.z - o.z) < 16)), all: kinds(z.dress) };
        });
        check(`…and a camp of survivors (${rest.name}): a fire, a tent, a lamp — nothing hunts there; by the fire the shell mends (from 30 to ${mended.integrity} of ${mended.max}) and says so — and every place is dressed: ${mended.all}`,
          !!atCamp && mended.integrity === mended.max && mended.said && mended.awake === 0 && /fire/.test(mended.here) && /tent/.test(mended.here) && ['console', 'cooler', 'crystal', 'lamp', 'tower'].every((k) => mended.all.includes(k)), { rest, mended });
        // (as it was: the hero's level, its experience, its bag — what it lit and whom it freed it keeps)
        await v.page.evaluate((was) => { const f = window.__mmf.rpg.fight, inst = f.link.inst, h = f.link.hero; f.bars.banner = window.__banner; window.__mmf.rig.pitch = was.pitch; h.level = was.level; h.xp = was.xp; h.bag.length = Math.min(h.bag.length, was.bag); inst._stats(h); f.link.save(); f.bag.show(h); }, was);
        }
        // (the checks of the fight, below, were written for the three first families — a camp that wakes comes at the
        // robot, is aimed at, falls, gives its experience: on this visit the camps hold those, whatever the seed drew.
        // The ten others have a check of their own, a little further down.)
        const classic = () => v.page.evaluate(() => {
          const inst = window.__mmf.rpg.fight.link.inst;
          inst.land = { ...inst.land, packs: [[2, [['spider', 3, 5], ['drone', 2, 3]]], [1, [['golem', 1, 2], ['spider', 3, 4]]], [1, [['spider', 4, 6]]]] };
          for (const m of inst.monsters) { m.dead = true; m.hp = 0; }
          // (…and no place of the land holds a camp of its own on such a visit: the camps are the land's own)
          inst.camps.splice(0, inst.camps.length, ...inst.camps.filter((c) => c.site === undefined));
          inst.camps.forEach((c, i) => { c.i = i; });
          for (const c of inst.camps) if (!c.boss && c.state === 1) { c.state = 0; c.alive = 0; }
        });
        await classic();
        // (its vault, behind its Guardian's ground: sealed for as long as the Guardian stands — then it gives what the
        // land has to give, and the hero keeps it)
        const toVault = () => v.page.evaluate(() => { const a = window.__mmf, f = a.rpg.fight, c = f.lands.cur.zone.chests.find((q) => q.kind === 'vault'); f.link.hero.integrityMax = f.link.hero.integrity = 1e6; a.player.teleport(c.x + 1, c.z, 0); a.rig.snap(a.player.pos, Math.PI / 2); });
        await toVault();
        const shut = await until(async () => { const s = await where(); return /sealed/.test(s.said) ? s : null; }, 30000);
        await v.page.evaluate(() => { const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, e = f.land.entry; inst.camps.find((c) => c.boss).state = 2; for (const m of inst.monsters) { m.dead = true; m.hp = 0; } a.player.teleport(e.x - 40, e.z, 0); });
        await frames(8);
        await toVault();
        const given = await until(async () => { const s = await where(); return s.abilities === 'spring' ? s : null; }, 30000);
        await frames(6);
        const banner = await v.page.evaluate(() => document.querySelector('.rpg-banner')?.textContent || '');
        await v.page.keyboard.press('KeyI'); // (the panel opens on the components: something new is in it)
        await frames(4);
        const gift = await v.page.evaluate((banner) => ({ banner, panel: document.querySelector('.rpg-totals .gift')?.textContent || '', kept: JSON.parse(localStorage.getItem('rpg.char') || 'null')?.abilities || null }), banner);
        await v.page.keyboard.press('KeyI');
        await frames(2);
        await v.page.screenshot({ path: path.join(OUT, '4-vault.png') });
        check(`…its Guardian's vault is sealed while the Guardian stands ("${shut?.said}"); once it has fallen the vault gives the Spring Legs — said across the picture, shown in the panel, kept`,
          !!shut && shut.abilities === '' && !!given && /Spring Legs/.test(gift.banner) && /Spring Legs/.test(gift.panel) && gift.kept?.join() === 'spring' && given.finds.includes('1'), { shut: shut?.said, gift, given });
        // ---- the ten machines that fight each their own way (tables/monsters.js): put round the robot by hand, on open
        // ground away from every camp — each is drawn with its own model, and what it is about to do is told before it
        // does it: a lane on the ground, rings where shells will come down, a leap seen in the air, a mending, plating
        // that turns a blow aside. (How each fights is the rules test's: here, that the page shows it.)
        const TEN = ['sentry', 'bombard', 'fabricator', 'roller', 'ripper', 'crawler', 'stinger', 'pouncer', 'mender', 'thumper'];
        const ten = await v.page.evaluate(async (TEN) => {
          const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, h = f.link.hero, z = f.lands.cur.zone, g = z.ground, b = f.land.box, fx = f.fx;
          h.integrityMax = h.integrity = 1e6;
          await Promise.all(TEN.map((fam) => f.monsters.want(inst.families[fam].shape)));
          // (open ground: one walks there and all round it, on the floor of the land, no camp near enough to wake)
          const open = (x, q) => { const c = g.cellAt(x, q); return c >= 0 && g.walkable(c) && z.reach[c] === 1 && z.lift[c * 4] === 0; };
          let spot = null;
          for (let x = b[2] - 40; x > b[0] + 40 && !spot; x -= 6) for (let q = b[1] + 40; q < b[3] - 40 && !spot; q += 6) {
            if (inst.camps.some((c) => Math.hypot(c.x - x, c.z - q) < 52)) continue;
            let ok = open(x, q);
            for (let k = 0; k < 12 && ok; k++) ok = open(x + Math.cos(k * 0.5236) * 12, q + Math.sin(k * 0.5236) * 12) && open(x + Math.cos(k * 0.5236) * 6, q + Math.sin(k * 0.5236) * 6);
            if (ok) spot = [x, q];
          }
          if (!spot) return { spot };
          a.player.teleport(spot[0], spot[1], 0); a.rig.snap(a.player.pos, Math.PI / 2);
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const round = ['sentry', 'fabricator', 'roller', 'ripper', 'thumper', 'crawler', 'mender', 'pouncer', 'stinger', 'bombard']; // (the Mender next to the Crawler it is to mend)
          const made = TEN.map((fam) => { const far = fam === 'bombard' ? 20 : 12, ang = Math.PI + (round.indexOf(fam) - 4.5) * 0.5; return inst.spawn(fam, spot[0] + Math.cos(ang) * far, spot[1] + Math.sin(ang) * far, { level: 1, spread: 2, mods: [] }); });
          for (const m of made) m.hp = m.hpMax = m.def.attack.kind === 'blast' ? m.hpMax : 1e6; // (they last the time of the look — but for the one that is to burst)
          const crawler = made[TEN.indexOf('crawler')], out = { spot, lane: false, rings: 0, air: 0, mended: false, turned: false, plated: false, burst: false, brood: 0, posed: Object.fromEntries(TEN.map((k) => [k, 0])), shapes: Object.keys(f.monsters.rigs).length };
          const t0 = inst.t;
          await new Promise((done) => {
            const tick = () => {
              if (inst.t - t0 > 1.5 && !crawler.dead && crawler.state === 1 && inst.t - (out.struck || 0) > 1.2) { out.struck = inst.t; crawler.hp = Math.round(crawler.hpMax * 0.5); inst._hurt(crawler, 50, 1); } // (a blow on its plating — and something for the Mender to mend)
              out.lane ||= fx.marks.some((k) => k.kind === 3);
              out.rings = Math.max(out.rings, fx.marks.filter((k) => k.kind === 0).length);
              for (const view of f.link.monsters.values()) if (view.leaps && !view.dead) out.air = Math.max(out.air, view.ry - z.heightAt(view.rx, view.rz));
              for (const el of document.querySelectorAll('.rpg-numbers b')) { if (el.style.display === 'none') continue; if (el.className === 'mend') out.mended = true; if (el.className === 'turned') out.turned = true; if (el.textContent === 'plated in front') out.plated = true; }
              for (const fam of TEN) out.posed[fam] = Math.max(out.posed[fam], f.monsters.rigs[inst.families[fam].shape]?.mesh.count || 0);
              out.burst ||= made[TEN.indexOf('roller')].dead;
              out.brood = Math.max(out.brood, inst.monsters.filter((m) => !m.dead && m.maker).length);
              if (inst.t - t0 > 13) done(); else requestAnimationFrame(tick);
            };
            tick();
          });
          return out;
        }, TEN);
        await v.page.screenshot({ path: path.join(OUT, '4-ten.png') });
        // (put away again — those that were put here, and what one of them made: a camp that woke meanwhile keeps its
        // own, or it would stand awake and empty for the checks below)
        await v.page.evaluate(() => { const inst = window.__mmf.rpg.fight.link.inst; for (const m of inst.monsters) if (m.camp < 0) { m.dead = true; m.hp = 0; } inst.shots.length = 0; inst.bursts.length = 0; });
        await frames(8);
        check(`ten more machines, each drawn with its own model (${Object.entries(ten.posed || {}).filter(([, n]) => n > 0).length} of ten seen), and what each is about to do is told: a lane on the ground before a charge or a ray, rings where shells will come down (${ten.rings}), a leap seen in the air (${(ten.air || 0).toFixed(1)} m up), a mending, plating that turns a blow aside`,
          !!ten.spot && TEN.every((fam) => ten.posed[fam] >= 1) && ten.lane && ten.rings >= 3 && ten.air > 1.5 && ten.mended && ten.turned && ten.plated && ten.burst && ten.brood >= 2, ten);
        // ---- the edge: a territory is its box and the few steps round it where its machines already hunt — there the
        // fight is on, or one would be shot at and could not answer (on the way in, where nothing but the path is)
        const stood = async (out) => {
          await v.page.evaluate((out) => { const a = window.__mmf, f = a.rpg.fight; f.link.hero.integrityMax = f.link.hero.integrity = 1e6; a.player.teleport(f.land.box[2] + out, f.land.entry.z, 0); }, out);
          await frames(4);
          return v.page.evaluate(() => { const a = window.__mmf, f = a.rpg.fight; return { out: +(a.player.pos.x - f.land.box[2]).toFixed(1), inside: f.inside, on: f.on, quiet: f.quiet(), bars: document.documentElement.classList.contains('rpg-fighting') }; });
        };
        const lastSteps = await stood(TUNING.monster.edge - 2), pastThem = await stood(TUNING.monster.edge + 2);
        check('a few steps short of the territory, where its machines already hunt, the fight is on — the bars, the hands; a few steps further out it is the town', lastSteps.inside && lastSteps.on && lastSteps.quiet === '' && lastSteps.bars && !pastThem.inside && !pastThem.on && pastThem.quiet === 'town', { lastSteps, pastThem });
        // to the camp nearest the way in, a sturdy shell for the time of the checks
        await v.page.evaluate(() => {
          const a = window.__mmf, f = a.rpg.fight, e = f.land.entry, c = [...f.link.camps].sort((p, q) => Math.hypot(p.x - e.x, p.z - e.z) - Math.hypot(q.x - e.x, q.z - e.z))[0], h = f.link.hero;
          h.integrityMax = h.integrity = 1e6;
          a.player.teleport(Math.min(c.x + 15, f.land.box[2] - 1), c.z, 0); // (in the territory: nothing wakes for who stands in the town)
          a.rig.snap(a.player.pos, Math.PI / 2);
        });
        const woke = await until(async () => { const s = await state(); return s.alive >= 2 && s.drawn >= 2 ? s : null; }, 30000);
        check(`on that land a camp wakes when one comes near (${woke?.alive} machines)`, !!woke, woke);
        check(`…drawn in a handful of draw calls whatever their number (${woke?.meshes} meshes of the RPG in the picture)`, !!woke && woke.meshes >= 2 && woke.meshes <= 8, woke?.meshes);
        // their bodies are models (tables/models.js), fetched with the RPG: a family is one mesh, a machine a pose of it
        const bodies = await v.page.evaluate(async () => {
          const f = window.__mmf.rpg.fight;
          await f.monsters.loading;
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const alive = [...f.link.monsters.values()].filter((m) => !m.dead), shapes = [...new Set(alive.map((m) => m.shape))];
          return { models: Object.keys(f.monsters.rigs).sort().join(), shapes, posed: shapes.map((s) => f.monsters.rigs[s]?.mesh.count || 0), solids: shapes.map((s) => Object.values(f.monsters.kinds[s] || {}).reduce((n, p) => n + p.mesh.count, 0)),
            rows: alive.slice(0, 4).map((m) => m.row), frames: shapes.map((s) => f.monsters.rigs[s]?.rig.frames || 0) };
        });
        const glbs = [...new Set(v.fetched.filter((u) => /\/assets\/rpg\/machines\/[a-z]+\.glb$/.test(u)))];
        // (every land has been visited by now: the models of the later lands' families have come too — a file a family)
        check(`the machines wear their models (${bodies.models}), fetched with the RPG: one mesh a family, each machine a pose of it, none left in solids`, Object.keys(MODELS).every((m) => bodies.models.split(',').includes(m)) && glbs.length === bodies.models.split(',').length && bodies.shapes.length >= 1 && bodies.posed.every((n) => n >= 1) && bodies.solids.every((n) => n === 0) && bodies.frames.every((n) => n > 30), { bodies, glbs });
        const refused = await v.page.evaluate(() => { const f = window.__mmf.rpg.fight, was = f.link.hero.cls, r = f.link.setClass(was === 'pyro' ? 'guard' : 'pyro'); return { ok: r.ok, why: r.why, same: f.link.hero.cls === was }; });
        check('out in a territory the class is not changed', refused.ok === false && refused.why === 'territory' && refused.same, refused);
        await v.page.screenshot({ path: path.join(OUT, '5-camp.png') });
        // the real mouse: the camera on a machine, the left button held
        await v.page.mouse.move(480, 300);
        let aimed = 0, seen = 0, lash = 0, flew = 0;
        await v.page.mouse.down();
        const hit = await until(async () => { aimed = (await look()) || aimed; await frames(2); const s = await state(); seen = Math.max(seen, s.numbers); lash = Math.max(lash, s.beams && s.drawn2 >= 2 ? 1 : 0); flew = Math.max(flew, s.flying); return (s.hurt > 0 || s.hero.xp > 0) && lash ? s : null; }, 40000);
        check('aimed at with the camera, the left button held: a machine is hit and loses health', !!hit && aimed > 0, hit);
        check('…and a number flies off it', seen > 0, seen);
        // (the hero is a Stormcaller by now: its first power is a lash, held — nothing is thrown)
        check('the Stormcaller\'s lash is held on its target, drawn from the hand to the machine: nothing flies', lash === 1 && flew === 0, { lash, flew });
        await v.page.screenshot({ path: path.join(OUT, '6-fight.png') });
        const fell = await until(async () => { await look(); await frames(2); const s = await state(); return s.hero.xp > 0 || s.hero.level > 1 ? s : null; }, 90000);
        await v.page.mouse.up();
        check('brought to zero, a machine falls and gives its experience', !!fell, await state());
        // a power that costs: the meteor (key 2)
        await v.page.evaluate(() => { const h = window.__mmf.rpg.fight.link.hero; h.energy = h.energyMax; h.ready.fill(0); h.busyUntil = 0; });
        await frames(2);
        const { energy: e0, level: l0 } = (await state()).hero;
        await v.page.keyboard.press('Digit2');
        await frames(3);
        const cast = await state();
        // (a machine that falls in those same frames — still burning from before — can raise the robot a level, which
        // fills its energy again: the power was paid for all the same, and the rules test checks the price to the unit)
        check('a power costs its energy and cools (the key 2)', (cast.hero.energy < e0 - 15 || cast.hero.level > l0) && cast.cooling[3] === true, { e0, l0, now: cast.hero.energy, level: cast.hero.level, cooling: cast.cooling });
        // a dash
        const d0 = await state();
        await v.page.keyboard.press('ShiftLeft');
        await frames(5);
        const d1 = await state();
        check(`Shift dashes (${Math.hypot(d1.at[0] - d0.at[0], d1.at[1] - d0.at[1]).toFixed(1)} m in a moment), and a dash is spent`, Math.hypot(d1.at[0] - d0.at[0], d1.at[1] - d0.at[1]) > 2.5 && d1.hero.dashes === d0.hero.dashes - 1, { d0: d0.at, d1: d1.at, dashes: [d0.hero.dashes, d1.hero.dashes] });
        console.log(`      (with ${d1.alive} machines round the robot: ${d1.calls} draw calls, ${d1.script.toFixed(1)} ms of script a frame)`);
        // ---- another class plays another way: the Guardian fights hand to hand
        // (its class is put on by hand — out here the panel would refuse —, a machine that stands still is put in front of it)
        // (from here to the components the robot is put by hand where nothing else comes into it: at the camp deepest
        // in the territory — the camps are drawn afresh at each visit, and the one nearest the way in may lie on its
        // very edge, where a dash or a charge carries the robot out: out of a territory nothing fights —, the camps
        // that sleep left asleep, the machines that are up put away)
        await v.page.evaluate(() => {
          window.__alone = () => {
            const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, b = f.land.box, deep = (c) => Math.min(c.x - b[0], b[2] - c.x, c.z - b[1], b[3] - c.z);
            const c = inst.camps.filter((k) => !k.boss).sort((u, w) => deep(w) - deep(u))[0];
            for (const k of inst.camps) if (k.state === 0) k.state = 2; // (asleep → cleared: not filled while somebody is about)
            for (const m of inst.monsters) m.dead = true;
            inst.shots.length = 0; inst.zones.length = 0; inst.strikes.length = 0;
            a.player.teleport(c.x, c.z, 0); a.rig.snap(a.player.pos, Math.PI / 2);
          };
        });
        await v.page.evaluate(() => {
          const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, h = f.link.hero, land = inst.land, p = a.player.pos;
          window.__alone();
          inst.land = null; inst.setClass(1, 'guard'); inst.land = land;
          h.integrityMax = h.integrity = 1e6; h.mod.crit = 0; h.swings = 0; h.swungAt = -99; // (no lucky blow: the three are compared)
          const yaw = a.rig.heading, m = inst.spawn('golem', p.x - Math.sin(yaw) * 3, p.z - Math.cos(yaw) * 3, {});
          m.hp = m.hpMax = 1e6; m.next = 1e9; m.def = { ...m.def, speed: 0 };
          window.__dummy = m;
        });
        await frames(6);
        const g0 = await state();
        // (each blow is noted as the page hears of it: which of the three it is, and what the machine has left)
        const hp0 = await v.page.evaluate(() => {
          const f = window.__mmf.rpg.fight, heard = f._heard.bind(f);
          window.__blows = [];
          f._heard = (ev) => { if (ev.e === 'cast' && ev.n) window.__blows.push([ev.n, window.__dummy.hp]); heard(ev); };
          return window.__dummy.hp;
        });
        await look();
        await v.page.mouse.down();
        const blows = await until(async () => { await look(); const b = await v.page.evaluate(() => window.__blows); return b.length >= 3 ? b.slice(0, 3) : null; }, 25000);
        await v.page.mouse.up();
        const lost = blows ? blows.map((b, k) => (k ? blows[k - 1][1] : hp0) - b[1]) : [];
        const g1 = await state();
        check('the Guardian swings a hammer at what stands before it: the button held, blow after blow — the third the heaviest', !!blows && blows.map((b) => b[0]).join() === '1,2,3' && lost.every((x) => x > 0) && lost[2] > lost[0] && g1.flying === 0, { blows, lost, quiet: g1.quiet, inside: g1.inside });
        check('…wearing its own six powers, each with its painting', g0.slots === 6 && (await who()).cls === 'guard' && (await who()).titles[0] === 'Hammer', await who());
        await v.page.screenshot({ path: path.join(OUT, '6b-hammer.png') });
        // its charge: the right button
        await v.page.evaluate(() => { const a = window.__mmf, m = window.__dummy; m.dead = true; const h = a.rpg.fight.link.hero; h.energy = h.energyMax; h.ready.fill(0); h.busyUntil = 0; a.rig.pitch = -0.2; });
        await frames(3);
        const r0 = await state();
        await v.page.mouse.down({ button: 'right' }); await frames(2); await v.page.mouse.up({ button: 'right' });
        await frames(8);
        const r1 = await state(), ran = Math.hypot(r1.at[0] - r0.at[0], r1.at[1] - r0.at[1]);
        // (no further than the power reaches — and what one picture more carries the robot, at the pace of the
        // pictures here: a tenth of a second of it is three metres)
        check(`…and charges where it aims with the right button (${ran.toFixed(1)} m in a moment)`, ran > 3 && ran < 15.5 && r1.ready[1] === true, { ran, ready: r1.ready, quiet: r1.quiet });
        // ---- the sixth power of each class: the key F
        // (each class is put on by hand, as above, with a machine that stands still in front of the robot; what the
        // rules said happened is noted as the page hears of it — nothing here is timed by the pace of this machine)
        const sixth = (cls) => v.page.evaluate((cls) => {
          const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, h = f.link.hero, land = inst.land, p = a.player.pos;
          window.__alone(); // (back where the block began: the charge above took the robot some way, and which way is the camera's)
          inst.land = null; inst.setClass(1, cls); inst.land = land;
          h.integrityMax = h.integrity = 1e6; h.energy = h.energyMax; h.ready.fill(0); h.busyUntil = 0; h.swings = 0; h.swungAt = -99;
          const yaw = a.rig.heading, m = inst.spawn('golem', p.x - Math.sin(yaw) * 3, p.z - Math.cos(yaw) * 3, {});
          m.hp = m.hpMax = 1e6; m.next = 1e9; m.def = { ...m.def, speed: 0 };
          window.__dummy = m;
          if (!window.__heard) {
            const heard = f._heard.bind(f);
            window.__heard = {};
            f._heard = (ev) => {
              const H = window.__heard;
              if (ev.e === 'cast') H.casts.push({ power: ev.power, n: ev.n || 0, t: ev.t || 0, rain: ev.rain ? ev.rain.length : 0, wall: ev.wall || null, rod: ev.rod || 0, giant: h.surgeUntil > inst.now });
              else if (ev.e === 'boom') H.booms++;
              else if (ev.e === 'bolt') H.bolts++;
              heard(ev);
            };
          }
          Object.assign(window.__heard, { casts: [], booms: 0, bolts: 0 });
          return m.hp;
        }, cls);
        const great = () => v.page.evaluate(() => {
          const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, h = f.link.hero, slot = document.querySelectorAll('.rpg-slot')[5], H = window.__heard;
          return { cls: h.cls, power: h.slots[5], key: slot.querySelector('kbd').textContent, great: slot.classList.contains('great'), cooling: slot.classList.contains('cooling'), left: +slot.querySelector('.left').textContent || 0,
            casts: H.casts.slice(), booms: H.booms, bolts: H.bolts, marks: f.fx.marks.length, storms: inst.storms.length, over: f.fx.storms.size, clouds: f.fx.vfx.shells.filter((s) => s.kind === 4).length,
            surge: h.surgeUntil > inst.now, giant: !!f.giant, size: a.me.root.scale.x, hp: window.__dummy.hp, free: a.hud.root.classList.contains('free'), quiet: f.quiet() };
        });
        // the Pyromancer's Firestorm
        const hpP = await sixth('pyro');
        await frames(4); await look(); await frames(2);
        await v.page.keyboard.press('KeyF');
        let marks = 0;
        const rained = await until(async () => { const s = await great(); marks = Math.max(marks, s.marks); return s.booms >= 8 ? s : null; }, 90000);
        check('the key F casts the sixth power of the class — the Pyromancer\'s Firestorm: eight meteors, each marked on the ground then fallen, on what stands there', !!rained && rained.power === 'firestorm' && rained.key === 'F' && rained.great && rained.casts.length === 1 && rained.casts[0].power === 'firestorm' && rained.casts[0].rain === 7 && marks >= 1 && rained.hp < hpP, { marks, ...(rained || (await great())) });
        // (F is the fair's key too — the camera that flies, which an administrator may: in a fight the fair does not hear of it)
        check('…and the fair\'s camera does not take off at that key while the fight is on', !!rained && !rained.free && rained.quiet === '', rained && { free: rained.free, quiet: rained.quiet });
        check('…a power that waits long: its slot counts the seconds left', !!rained && rained.cooling && rained.left > 0 && rained.left <= 50, rained && { cooling: rained.cooling, left: rained.left });
        await v.page.screenshot({ path: path.join(OUT, '6c-firestorm.png') });
        // the Stormcaller's Tempest
        const hpS = await sixth('storm');
        await frames(4); await look(); await frames(2);
        await v.page.keyboard.press('KeyF');
        const stormy = await until(async () => { const s = await great(); return s.bolts >= 2 && s.clouds >= 6 ? s : null; }, 90000);
        check('…the Stormcaller\'s Tempest: a storm rides over the robot, its clouds drawn, and its lightning falls on the machine near it', !!stormy && stormy.power === 'tempest' && stormy.casts[0]?.power === 'tempest' && stormy.casts[0].t === 8 && stormy.storms === 1 && stormy.over === 1 && stormy.hp < hpS, stormy || (await great()));
        await v.page.screenshot({ path: path.join(OUT, '6d-tempest.png') });
        // the Guardian's Colossus (the class changed, the storm is over: the page is told, and its clouds go)
        const hpG = await sixth('guard');
        const cleared = await until(async () => { const s = await great(); return s.over === 0 && s.clouds === 0 ? s : null; }, 30000);
        await look(); await frames(2);
        const size0 = (await great()).size;
        await v.page.keyboard.press('KeyF');
        const grown = await until(async () => { const s = await great(); return s.giant && s.size > size0 * 1.3 ? s : null; }, 30000);
        await v.page.mouse.down();
        const swung = await until(async () => { await look(); const s = await great(); return s.casts.filter((c) => c.power === 'hammer').length >= 2 || !s.surge ? s : null; }, 30000);
        await v.page.mouse.up();
        await v.page.screenshot({ path: path.join(OUT, '6e-colossus.png') });
        const heavy = swung ? swung.casts.filter((c) => c.power === 'hammer' && c.giant) : [];
        check('…the Guardian\'s Colossus: the robot is drawn a giant, and while it is one every swing of its hammer is the heavy one', !!cleared && !!grown && grown.power === 'colossus' && grown.casts[0]?.power === 'colossus' && grown.surge && heavy.length >= 1 && heavy.every((c) => c.n === 3) && swung.hp < hpG, { cleared: !!cleared, size0, grown, swung });
        const shrunk = await until(async () => { const s = await great(); return !s.giant && !s.surge && s.size === size0 ? s : null; }, 120000);
        check('…and its own size again once that is over', !!shrunk, await great());
        // ---- the two later classes. The Cryomancer's Absolute Zero: what stands near freezes where it is, and is
        // drawn under ice; the Voidwalker's Event Horizon: five holes in the world, one after the other, where one points
        const hpC = await sixth('cryo');
        await frames(4); await look(); await frames(2);
        await v.page.keyboard.press('KeyF');
        const cold = () => v.page.evaluate(() => { const f = window.__mmf.rpg.fight, m = window.__dummy, view = f.link.monsters.get(m.id); return { cls: f.link.hero.cls, power: f.link.hero.slots[5], frozen: m.frozenUntil > f.link.inst.t, drawn: !!view?.frozen, hp: m.hp, casts: window.__heard.casts.map((c) => c.power), bar: [...document.querySelectorAll('.rpg-slot:not(.empty)')].map((s) => s.dataset.name) }; });
        const iced = await until(async () => { const s = await cold(); return s.frozen && s.drawn ? s : null; }, 60000);
        await v.page.screenshot({ path: path.join(OUT, '6f-zero.png') });
        check('…the Cryomancer\'s Absolute Zero: the machine near the robot freezes where it stands, and is drawn under ice', !!iced && iced.cls === 'cryo' && iced.power === 'zero' && iced.casts[0] === 'zero' && iced.hp < hpC && iced.bar.length === 6 && iced.bar[0] === 'Ice Shard', iced || (await cold()));
        const hpV = await sixth('void');
        await frames(4); await look(); await frames(2);
        await v.page.keyboard.press('KeyF');
        const holes = await until(async () => { const s = await great(); return s.booms >= 5 ? s : null; }, 90000);
        await v.page.screenshot({ path: path.join(OUT, '6g-horizon.png') });
        check('…the Voidwalker\'s Event Horizon: five holes in the world, one after the other, on what stands where one points', !!holes && holes.cls === 'void' && holes.power === 'horizon' && holes.casts[0]?.power === 'horizon' && holes.casts[0].rain === 4 && holes.hp < hpV, holes || (await great()));
        // ---- a power that is not among the usual six: the Pyromancer's Flame Wall, put on the key 2 in the town above
        const hpW = await sixth('pyro');
        await frames(4); await look(); await frames(2);
        const walled = () => v.page.evaluate(() => {
          const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, h = f.link.hero, m = window.__dummy, slot = document.querySelectorAll('.rpg-slot')[3];
          const cast = window.__heard.casts.find((c) => c.power === 'flamewall'), w = cast?.wall, long = w ? Math.hypot(w[2] - w[0], w[3] - w[1]) : 0;
          // (off: how far the machine stands from the line of the wall)
          return { power: h.slots[3], key: slot.querySelector('kbd').textContent, title: slot.dataset.name, cast: !!cast, long: +long.toFixed(1), off: w ? +(Math.abs((w[2] - w[0]) * (m.z - w[1]) - (w[3] - w[1]) * (m.x - w[0])) / long).toFixed(2) : -1,
            zones: inst.zones.filter((z) => z.wall).length, fire: f.fx.vfx.ribbons.filter((r) => r.kind === 4 && r.held).length, burning: m.burnUntil > inst.now, hp: m.hp };
        });
        await v.page.keyboard.press('Digit2');
        const wall = await until(async () => { const s = await walled(); return s.cast && s.burning && s.hp < hpW ? s : null; }, 60000);
        check('…a power chosen in the town is cast by the key it was put on — the Flame Wall: a wall of fire drawn across where one points, as long as the rules say, and what stands in it burns', !!wall && wall.power === 'flamewall' && wall.key === '2' && wall.title === 'Flame Wall' && wall.long === POWERS.flamewall.length && wall.zones === 1 && wall.fire === 2 && wall.off <= POWERS.flamewall.width / 2 + 0.01, wall || (await walled()));
        await v.page.screenshot({ path: path.join(OUT, '6f-flamewall.png') });
        const out = await until(async () => { const s = await walled(); return s.zones === 0 && s.fire === 0 ? s : null; }, 120000);
        check('…and it is gone when its time is up', !!out, await walled());
        // the Stormcaller's Lightning Rod, put on the key 3 in the town above
        const hpR = await sixth('storm');
        await frames(4); await look(); await frames(2);
        const rodded = () => v.page.evaluate(() => {
          const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, h = f.link.hero, m = window.__dummy, slot = document.querySelectorAll('.rpg-slot')[4], H = window.__heard;
          const cast = H.casts.find((c) => c.power === 'rod'), k = inst.storms.find((q) => q.id);
          return { power: h.slots[4], key: slot.querySelector('kbd').textContent, title: slot.dataset.name, cast: !!cast, rod: cast?.rod || 0, planted: inst.storms.filter((q) => q.id).length, far: k ? +Math.hypot(k.x - m.x, k.z - m.z).toFixed(1) : -1,
            drawn: f.fx.rods.size, bolts: H.bolts, clouds: f.fx.storms.size, hp: m.hp };
        });
        await v.page.keyboard.press('Digit3');
        const rod = await until(async () => { const s = await rodded(); return s.cast && s.bolts >= 2 && s.hp < hpR ? s : null; }, 60000);
        check('…the Lightning Rod: planted where one points, drawn there, it strikes the machine beside it again and again — no storm rides over the robot', !!rod && rod.power === 'rod' && rod.key === '3' && rod.title === 'Lightning Rod' && rod.rod > 0 && rod.planted === 1 && rod.drawn === 1 && rod.far >= 0 && rod.far <= POWERS.rod.radius && rod.clouds === 0, rod || (await rodded()));
        await v.page.screenshot({ path: path.join(OUT, '6g-rod.png') });
        const pulled = await until(async () => { const s = await rodded(); return s.planted === 0 && s.drawn === 0 ? s : null; }, 120000);
        check('…and it is gone when its time is up', !!pulled, await rodded());
        // the Guardian's Whirlwind (its build made by hand, as its class is: the panel was used for the two others)
        const hpH = await sixth('guard');
        await v.page.evaluate(() => { const inst = window.__mmf.rpg.fight.link.inst, land = inst.land; inst.land = null; inst.setBuild(1, ['hammer', 'charge', 'whirl', 'aegis', 'quake', 'colossus']); inst.land = land; });
        await frames(4); await look(); await frames(2);
        const spinning = () => v.page.evaluate(() => {
          const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, h = f.link.hero, slot = document.querySelectorAll('.rpg-slot')[2], H = window.__heard;
          return { power: h.slots[2], key: slot.querySelector('kbd').textContent, title: slot.dataset.name, cast: H.casts.some((c) => c.power === 'whirl'), riding: inst.storms.length, blades: f.fx.whirls.size, spin: !!f.spin, rot: a.me.root.rotation.y,
            bolts: H.bolts, clouds: f.fx.storms.size, hp: window.__dummy.hp };
        });
        await v.page.keyboard.press('Digit1');
        let rot = null, turned = false;
        const whirled = await until(async () => { const s = await spinning(); if (rot !== null && s.spin && s.rot !== rot) turned = true; rot = s.rot; return s.cast && s.bolts >= 2 && s.hp < hpH && turned ? s : null; }, 60000);
        check('…the Whirlwind: the robot is drawn turning on itself, blades of light round it, and what stands within its reach is struck again and again', !!whirled && whirled.power === 'whirl' && whirled.key === '1' && whirled.title === 'Whirlwind' && whirled.riding === 1 && whirled.blades === 1 && whirled.spin && whirled.clouds === 0, whirled || { turned, ...(await spinning()) });
        await v.page.screenshot({ path: path.join(OUT, '6h-whirlwind.png') });
        const stopped = await until(async () => { const s = await spinning(); return s.riding === 0 && s.blades === 0 && !s.spin ? s : null; }, 120000);
        check('…and it stands still again when that is over', !!stopped, await spinning());
        // out here too a power says what it is. In a fight the pointer is the camera's (the first cast took it): the
        // panel gives it back — and then, on a power of the bar, its card stands over it
        await v.page.keyboard.press('KeyI');
        await frames(3);
        const free = await v.page.evaluate(() => ({ locked: !!document.pointerLockElement, panel: document.querySelector('.rpg-bag').classList.contains('on'), leaf: document.querySelector('.rpg-leaf.on')?.dataset.tab }));
        const at = await v.page.evaluate(() => { const r = document.querySelectorAll('.rpg-slot')[2].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
        await v.page.mouse.move(at[0], at[1]);
        await frames(3);
        const over = await card('.rpg-slot-card');
        await v.page.mouse.move(480, 300);
        await frames(2);
        const off = await card('.rpg-slot-card');
        await v.page.keyboard.press('KeyI');
        await frames(2);
        check('…in a territory the panel opens too, and frees the pointer: on a power of the bar, its card stands over it — and goes when the pointer does', free.panel && !free.locked && over.on && says(over, 'whirl') && over.text.includes('on 1') && !off.on, { free, over, off: off.on });
        await v.page.evaluate(() => { window.__dummy.dead = true; });
        // ---- components
        const loot = () => v.page.evaluate(() => {
          const a = window.__mmf, f = a.rpg.fight, h = f.link.hero;
          return { drops: f.link.drops.size, gems: !!a.engine.scene.children.find((o) => o.name === 'rpg-gems' && o.visible), bag: h.bag.length, worn: Object.values(h.gear).filter(Boolean).length, worth: JSON.stringify([h.cls, h.slots, h.builds, h.integrityMax, h.shieldMax, h.energyMax, h.power, h.mod]), level: h.level, xp: Math.round(h.xp),
            pieces: Object.values(f.gear.meshes).filter(Boolean).length, panel: document.querySelector('.rpg-bag').classList.contains('on'), leaf: document.querySelector('.rpg-leaf.on')?.dataset.tab || '', cells: document.querySelectorAll('.rpg-carried .rpg-item:not(.none)').length,
            kept: (() => { try { return JSON.parse(localStorage.getItem('rpg.char')); } catch { return null; } })(), keys: Object.keys(localStorage).filter((k) => k.startsWith('rpg.')) };
        });
        // (deep in the territory, its camps put away — nothing hunts —, the shell as the rules make it; a rare machine
        // is put beside the robot and brought down: it always leaves something)
        await v.page.evaluate(() => { const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, h = f.link.hero; window.__alone(); inst.move(1, a.player.pos.x, a.player.pos.y, a.player.pos.z, 0); inst._stats(h); h.integrity = h.integrityMax; });
        await frames(3);
        await v.page.evaluate(() => { const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, p = a.player.pos, m = inst.spawn('spider', p.x + 4, p.z, { rank: 1, mods: [] }); inst._hurt(m, 1e6, 1); });
        const dropped = await until(async () => { const s = await loot(); return s.drops >= 1 && s.gems ? s : null; }, 15000);
        check('a rare machine that falls leaves a component on the ground, under its shaft of light', !!dropped, await loot());
        await v.page.screenshot({ path: path.join(OUT, '7-drop.png') });
        const b0 = (await loot()).bag;
        await v.page.evaluate(() => { const a = window.__mmf, d = [...a.rpg.fight.link.drops.values()][0]; a.player.teleport(d.x, d.z, 0); });
        const picked = await until(async () => { const s = await loot(); return s.bag > b0 ? s : null; }, 15000);
        check('walked over, it is in the bag — and kept in this browser, under a key of the RPG\'s own', !!picked && picked.kept && picked.kept.bag.length === picked.bag && picked.keys.length === 1, picked);
        await v.page.keyboard.press('KeyI');
        await frames(2);
        const opened = await loot();
        check('the key I opens the shell — on its components, since there is a new one: it is there', opened.panel && opened.leaf === 'items' && opened.cells === opened.bag, opened);
        // the leaf of the components says what one is looking at: the six places — an empty one, what goes there —, what the shell is worth, the bag and what its colours mean; each component is a painting
        const leafOf = () => v.page.evaluate(() => {
          const h = window.__mmf.rpg.fight.link.hero, q = (s) => [...document.querySelectorAll(s)], tip = document.querySelector('.rpg-tip');
          return { how: (document.querySelector('.rpg-items-how')?.innerText || '').length, places: q('.rpg-worn-row').map((r) => r.dataset.slot).join(), empty: q('.rpg-worn-row.none .rpg-worn-name i').map((e) => e.innerText.length), ghosts: q('.rpg-worn-row.none .rpg-item svg').length,
            painted: q('.rpg-carried .rpg-item:not(.none) img, .rpg-worn .rpg-item:not(.none) img').map((i) => i.complete && i.naturalWidth > 0), worth: document.querySelector('.rpg-totals').innerText, vitals: [h.integrityMax, h.shieldMax, h.energyMax],
            head: document.querySelector('.rpg-bag-head').innerText, bag: h.bag.length, tip: tip.classList.contains('on'), said: tip.innerText };
        });
        const lf0 = await leafOf();
        await v.page.hover('.rpg-carried .rpg-item:not(.none)');
        await frames(2);
        const lf1 = await leafOf();
        check('…that leaf shows the six places of the shell — an empty one says what goes there —, what the shell is worth, how full the bag is and what the colours of rarity mean; every component is a painting',
          lf0.how > 40 && lf0.places === 'processor,memory,reactor,chassis,arms,legs' && lf0.empty.length + opened.worn === 6 && lf0.empty.every((n) => n > 10) && lf0.ghosts === lf0.empty.length && lf0.painted.length === opened.bag + opened.worn && lf0.painted.every(Boolean)
          && lf0.vitals.every((n) => lf0.worth.includes(String(n))) && lf0.head.includes(`${lf0.bag} / `) && ['Common', 'Tuned', 'Rare', 'Legendary', 'Mythic'].every((r) => lf0.head.includes(r)), lf0);
        check('…and a component pointed at has its card: its name, what it gives, against what is worn in its place, and what a click does', !lf0.tip && lf1.tip && lf1.said.length > 40 && /Click: put it on/.test(lf1.said) && /(Nothing worn in that place yet|Against what you wear there)/.test(lf1.said), { before: lf0.tip, said: lf1.said });
        await v.page.click('.rpg-carried .rpg-item:not(.none)');
        await frames(2);
        const wore = await loot();
        await v.page.hover('.rpg-worn-row:not(.none)');
        await frames(2);
        const lf2 = await leafOf();
        check('a click puts it on: the shell is worth what it gives, the robot shows it — and its place in the panel holds it, and says a click takes it off', wore.worn === opened.worn + 1 && wore.worth !== opened.worth && wore.pieces === wore.worn && lf2.tip && /Click: take it off/.test(lf2.said) && lf2.empty.length === lf0.empty.length - 1, { before: opened, after: wore, said: lf2.said });
        await v.page.screenshot({ path: path.join(OUT, '8-shell.png') });
        await v.page.keyboard.press('KeyI');
        // the page loaded again: the hero is as it was left — and, loaded again while its robot stood on a land (the
        // game does so by itself when a new version of it is published, and puts its visitor back where they stood:
        // here as if they had stood on the second land), one is at that land's way in, not in the sea under it
        await v.page.evaluate(() => { const z = window.__mmf.rpg.fight.lands.tables.frost.zone; sessionStorage.setItem('mmf.resume', JSON.stringify({ x: z.at[0] - 40, y: 12, z: z.at[1] + 25, yaw: 0 })); });
        await v.page.reload();
        // (no card this time: a page that comes back so walks straight into the world)
        const back = await v.page.waitForFunction(() => window.__mmf && window.__mmf.ready && window.__mmf.input.enabled && window.__mmf.rpg, null, { timeout: 280000 }).then(() => true, () => false);
        const after = back ? await loot() : null;
        check('the page loaded again, the hero is as it was left: its class, the powers it chose, what it wears, what it carries, its experience', !!after && after.worn === wore.worn && after.bag === wore.bag && after.worth === wore.worth && after.xp === wore.xp && after.level === wore.level && after.pieces === wore.worn, { before: wore, after });
        const resumed = await until(async () => { const s = await where(); return s.onLand && s.on === 'frost' && s.grounded ? s : null; }, 40000);
        await frames(10);
        const rs = await where();
        check('…and a page that comes back with its robot where a land is puts it at that land\'s way in: on its ground, its machines there', !!resumed && rs.on === 'frost' && rs.made.includes('frost') && Math.hypot(rs.x - rs.entry[0], rs.z - rs.entry[1]) < 3 && Math.abs(rs.y - rs.ground) < 0.3 && !rs.swimming && rs.camps >= 10 && rs.campsOn === rs.camps && rs.mark, rs);
        // (home, and through the first rift: what follows is played on the first land)
        await goHome();
        await v.page.evaluate(() => { const a = window.__mmf, g = a.rpg.fight.lands.rifts.list[0].at; a.player.teleport(g.x, g.z, 0); });
        await until(async () => { const s = await where(); return s.onLand && s.on === 'ash' && s.grounded ? s : null; }, 30000);
        await classic(); // (a new visit: its camps hold the three first families again, as the checks below expect)
        // (to a camp of it — the camera with the robot: a machine the camera is far from is not drawn)
        await v.page.evaluate(() => { const a = window.__mmf, f = a.rpg.fight, c = f.link.camps[0]; a.player.teleport(Math.min(c.x + 15, f.land.box[2] - 1), c.z, 0); a.rig.snap(a.player.pos, Math.PI / 2); });
        await frames(5);
        // ---- the Guardian of the territory
        await v.page.evaluate(() => { const a = window.__mmf, f = a.rpg.fight, c = f.link.camps.find((k) => k.boss), b = f.land.box; a.player.teleport(Math.max(b[0] + 2, Math.min(b[2] - 2, c.x + 12)), Math.max(b[1] + 2, Math.min(b[3] - 2, c.z - 12)), 0); a.rig.snap(a.player.pos, Math.PI / 2); });
        const guardian = () => v.page.evaluate(() => { const f = window.__mmf.rpg.fight, h = f.link.hero, b = [...f.link.monsters.values()].find((m) => m.boss && !m.dead); return { there: !!b, name: b ? b.name : '', bar: document.querySelector('.rpg-boss').classList.contains('on'), title: document.querySelector('.rpg-boss b').textContent, cores: h.cores.slice(), kept: (() => { try { return JSON.parse(localStorage.getItem('rpg.char')).cores; } catch { return null; } })(), golem: !!window.__mmf.engine.scene.children.find((o) => (o.name === 'rpg-golem' || o.name === 'rpg-golem-torso') && o.visible && o.count > 0) }; }); // (drawn: with its model — or, had the model not come, from solids)
        const met = await until(async () => { const s = await guardian(); return s.there && s.bar && s.golem ? s : null; }, 30000);
        check(`the Guardian of the territory is there (${met?.name}), drawn, its health across the top of the picture`, !!met && met.title === met.name && met.golem && met.cores.length === 0, await guardian());
        await v.page.screenshot({ path: path.join(OUT, '9-guardian.png') });
        await v.page.evaluate(() => { const inst = window.__mmf.rpg.fight.link.inst, b = inst.monsters.find((m) => m.def.boss); inst._hurt(b, 1e9, 1); });
        const won = await until(async () => { const s = await guardian(); return s.cores.length ? s : null; }, 15000);
        check('fallen, its core is the hero\'s — and kept', !!won && won.cores.join() === 'ember' && won.kept && won.kept.join() === 'ember' && !won.there, await guardian());
        await frames(8);
        check('…and its health is no longer shown', !(await guardian()).bar);
        // ---- the owner's bench: the stress test, the tuning
        const bench = () => v.page.evaluate(() => { const a = window.__mmf, inst = a.rpg.fight.link.inst; return { panel: document.querySelector('.rpg-bench')?.classList.contains('on') || false, button: !!document.querySelector('.rpg-bench-button'), machines: inst.monsters.filter((m) => !m.dead).length, camps: inst.camps.length, out: document.querySelector('.rpg-bench .out')?.textContent || '', said: document.querySelector('.rpg-bench .said')?.textContent || '', integrity: inst.T.hero.integrity, max: a.rpg.fight.link.hero.integrityMax, kept: localStorage.getItem('rpg.tuning') }; });
        await v.page.keyboard.press('F9');
        await frames(2);
        const opened0 = await bench();
        await v.page.selectOption('.rpg-bench .n', '20');
        await v.page.click('.rpg-bench .put');
        const crowd = await until(async () => { const s = await bench(); return s.machines >= 20 && /pictures a second[\s\S]*draw calls/.test(s.out) ? s : null; }, 30000);
        check(`the administrator's bench (F9): twenty machines put round the robot, and what they cost is read`, opened0.panel && opened0.button && !!crowd, crowd || (await bench()));
        if (crowd) console.log(`      (${crowd.out.replace(/\n/g, ' | ')})`);
        await v.page.click('.rpg-bench .clear');
        const emptied = await until(async () => { const s = await bench(); return s.machines === 0 && s.camps >= 8 ? s : null; }, 15000);
        check('…cleared, the ground is as it was', !!emptied, await bench());
        // (the owner's shortcut: the hero made fit for the land it is on — asked here as if this land were of level
        // 6 to 8, and the hero put back as it was for what follows)
        const fitted = await v.page.evaluate(() => {
          const a = window.__mmf, f = a.rpg.fight, h = f.link.hero, inst = f.link.inst, was = { level: h.level, xp: h.xp, gear: JSON.stringify(h.gear), levels: f.land.level.slice() };
          f.land.level[0] = 6; f.land.level[1] = 8;
          document.querySelector('.rpg-bench .fit').click();
          // (a place keeps what it wore when that was better than what the shortcut drew: said apart)
          const before = JSON.parse(was.gear), out = { level: h.level, worn: Object.entries(h.gear).filter(([, i]) => i).map(([slot, i]) => [i.l, i.r, JSON.stringify(i) === JSON.stringify(before[slot]) ? 1 : 0]), whole: h.integrity === h.integrityMax && h.integrityMax > 0, kept: JSON.parse(localStorage.getItem('rpg.char') || 'null')?.level, was: was.level };
          f.land.level[0] = was.levels[0]; f.land.level[1] = was.levels[1];
          h.level = was.level; h.xp = was.xp; h.gear = JSON.parse(was.gear); inst._stats(h); h.integrity = h.integrityMax; f.link.save(); f.gear.show(h.gear); f.bag.show(h);
          return out;
        });
        check('…and the owner\'s shortcut fits the hero for a land: its level, a rare component of that level in every place — unless what was worn there was better —, whole, and kept', fitted.level === 6 && fitted.was < 6 && fitted.worn.length === 6 && fitted.worn.every(([l, r, same]) => (l === 6 && r >= 1) || same === 1) && fitted.worn.filter(([, , same]) => !same).length >= 4 && fitted.whole && fitted.kept === 6, fitted);
        // (the other shortcut: every core and every ability — every rift opens; the hero put back as it was afterwards)
        const granted = await v.page.evaluate(async () => {
          const a = window.__mmf, f = a.rpg.fight, h = f.link.hero, was = [h.cores.slice(), h.abilities.slice()];
          document.querySelector('.rpg-bench .grant').click();
          await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
          const out = { cores: h.cores.length, abilities: h.abilities.join(), sealed: f.lands.rifts.list.filter((g) => f.lands.rifts.sealed(g.key, h.cores)).length, kept: JSON.parse(localStorage.getItem('rpg.char') || 'null')?.cores?.length, was: was[0].length };
          h.cores.length = 0; h.cores.push(...was[0]); h.abilities.length = 0; h.abilities.push(...was[1]); f.link.save(); f.bag.show(h);
          return out;
        });
        check('…and the other one opens every rift: every core, every ability the vaults give', granted.cores === 5 && /spring/.test(granted.abilities) && granted.sealed === 0 && granted.kept === 5 && granted.was < 5, granted);
        // a number of the game, changed without the code
        const base = (await bench()).max;
        await v.page.selectOption('.rpg-bench .table', 'TUNING');
        await v.page.fill('.rpg-bench .tune', JSON.stringify({ hero: { integrity: 137 } }));
        await v.page.click('.rpg-bench .apply');
        const tuned = await bench();
        check('a number of the game is changed there without the code: in force at once, kept in this browser', tuned.integrity === 137 && tuned.max > base && /1 number changed/.test(tuned.said) && JSON.parse(tuned.kept).TUNING.hero.integrity === 137, tuned);
        await v.page.click('.rpg-bench .reset');
        const reset = await bench();
        check('…and put back as the game is delivered', reset.integrity === 100 && reset.max === base && reset.kept === null, reset);
        await v.page.keyboard.press('F9');
        // destroyed: back at the edge of the territory, whole
        await v.page.evaluate(() => { const f = window.__mmf.rpg.fight, h = f.link.hero; h.integrity = 1; h.shield = 0; f.link.inst._harm(h, 99999, 0); });
        const down = await until(async () => ((await state()).down ? true : null), 10000);
        const up = await until(async () => { const s = await state(); return !s.hero.dead && !s.down ? s : null; }, 30000);
        const entry = await v.page.evaluate(() => window.__mmf.rpg.fight.land.entry);
        check('destroyed, the shell says so — and starts again by the rift of that land, whole', !!down && !!up && up.hero.integrity > 0 && up.hero.shield > 0 && Math.hypot(up.at[0] - entry.x, up.at[1] - entry.z) < 12, up);
      }
    }
    await v.context.close();
  }
  check('no error in any page', logs.length === 0, logs.slice(0, 6));
} catch (err) {
  check('the test ran to its end', false, String(err?.stack || err));
}
await browser.close();
server.kill('SIGTERM');
if (/\[error\]|Unhandled|TypeError|ReferenceError/i.test(serverLog)) check('the server reported no error', false, serverLog.split('\n').filter((l) => /error/i.test(l)).slice(0, 4));

// ------------------------------------------------------------------------------------------------ Cloudflare
// The real Worker in the local Workers runtime, with the settings of wrangler.jsonc (minus the build step): the
// site's files are served by Cloudflare itself there — what it does of /rpg is what it does online.
if (!opt['no-cf']) {
  const port = await freePort(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mmf-rpg-cf-'));
  const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf8').replace(/("(?:[^"\\]|\\.)*")|\/\/[^\n]*/g, (m, str) => str || ''));
  delete config.build;
  delete config.$schema;
  config.main = path.join(ROOT, config.main);
  config.assets.directory = DIST;
  config.vars = { ...config.vars, ADMIN_KEY, ADDRESS_LIMITS: '0' };
  fs.writeFileSync(path.join(dir, 'wrangler.json'), JSON.stringify(config));
  const proc = spawn(process.execPath, [path.join(ROOT, 'node_modules/wrangler/bin/wrangler.js'), 'dev', '--config', path.join(dir, 'wrangler.json'), '--port', String(port), '--ip', '127.0.0.1',
    '--inspector-port', String(await freePort()), '--persist-to', path.join(dir, 'state'), '--show-interactive-dev-session=false'], { env: { ...process.env, WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  let log = '';
  proc.stdout.on('data', (d) => { log += d; });
  proc.stderr.on('data', (d) => { log += d; });
  const exited = new Promise((resolve) => proc.once('exit', resolve));
  const kill = (signal) => { try { process.kill(-proc.pid, signal); } catch { /* gone */ } };
  let up = false;
  for (let i = 0; i < 600 && proc.exitCode === null && !up; i++) { up = await request(port, '/healthz').then((r) => r.status === 200, () => false); if (!up) await sleep(100); }
  if (!up) check('Cloudflare: the Worker starts', false, log.slice(-600));
  else try { await addresses(port, 'Cloudflare'); } catch (err) { check('Cloudflare: the addresses were asked', false, String(err?.stack || err)); }
  kill('SIGTERM');
  await Promise.race([exited, sleep(4000).then(() => kill('SIGKILL'))]);
  fs.rmSync(dir, { recursive: true, force: true });
}

fs.rmSync(TMP, { recursive: true, force: true });
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
