// Dev tool: the RPG's page (/rpg — rpg.html, src/rpg, docs/rpg) in a real browser, and the proof that the fair
// knows nothing of it. Builds the site as `npm run build` does — the fair, then the RPG on top —, serves it, and looks:
//   · the builds: the RPG's adds its own files (rpg.html, assets/rpg-*) and writes none of the fair's — every file
//     the fair's build made is there after, byte for byte, not written again —; no file of the fair holds or names
//     anything of the RPG; the RPG's bundle does not carry the fair's own page;
//   · the fair, as delivered: its page loads, one walks in, and it has fetched nothing of the RPG;
//   · /rpg on the Node server: the page of the RPG (and /rpg/ sends there); as delivered — the switch off — a
//     visitor is told the expeditions have not set out and is sent back to the fair, having fetched the door only:
//     neither the game nor the world;
//   · the administrator gets in before it is released: the island loads, the robot stands on it in the visitor's
//     own colour, runs when told to, the picture is drawn; nothing of the visitor's things at the fair is written;
//   · the fight (step M2 — the rules themselves have a test of their own, without a browser: rpg-sim-test.mjs):
//     nothing hunts in the town; west of the valley a camp wakes when one comes near, its machines drawn in a
//     handful of draw calls whatever their number; aimed at with the camera and shot with the real mouse, a machine
//     loses health and a number flies off it; brought to zero it falls and gives experience; a power costs its
//     energy and cools; Shift dashes; destroyed, the shell starts again at the edge of the territory, whole;
//   · classes (step M4): the panel offers three; chosen in the town, another class wears its own five powers and
//     is kept; out in a territory the class is not changed;
//   · the Guardian of the territory: come near, it is there, its health across the top of the picture; fallen, its
//     core is the hero's, and kept;
//   · the owner's bench (an administrator's): F9 opens it; machines are put round the robot by the dozen and what
//     they cost is read; a number of the game is changed there without the code, in force at once, kept in this
//     browser, and put back as delivered;
//   · components (step M3): a rare machine that falls leaves one under a shaft of light; walked over, it is in the
//     bag and kept in this browser (under a key of the RPG's own); the panel (I) shows it; a click puts it on: the
//     shell is worth more and the robot shows it; the page loaded again, the hero is as it was left;
//   · the owner's switch: on, any visitor gets in; off again, nobody but the administrator;
//   · on Cloudflare (the local Workers runtime, the settings of wrangler.jsonc): the same addresses.
// Screenshots: tools/preview/rpg/*.png
// usage: node tools/rpg-test.mjs [--q=low] [--no-cf]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';
import { freePort, request, sleep } from './lib/net.mjs';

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

// ------------------------------------------------------------------------------------------------ the builds
/** Every file under `dir`: its path from there → what it holds (a hash), and when it was last written. */
const filesOf = (dir, base = dir, out = new Map()) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) filesOf(full, base, out);
    else out.set(path.relative(base, full).split(path.sep).join('/'), { sum: crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex'), at: fs.statSync(full).mtimeMs });
  }
  return out;
};
const isRpg = (f) => f === 'rpg.html' || /^assets\/rpg-[^/]+$/.test(f);

await build({ root: ROOT, logLevel: 'error', build: { outDir: DIST, emptyOutDir: true } }); // the fair, as it is delivered
const before = filesOf(DIST);
await sleep(1100); // (so that a file written again shows by its date, whatever the file system keeps of it)
// (__TEST__: the RPG leaves window.__rpg on the page for this tool — the fair's files are the delivered ones)
await build({ root: ROOT, configFile: path.join(ROOT, 'vite.rpg.config.js'), logLevel: 'error', define: { __TEST__: 'true' }, build: { outDir: DIST } });
const after = filesOf(DIST);
{
  const added = [...after.keys()].filter((f) => !before.has(f)), gone = [...before.keys()].filter((f) => !after.has(f));
  const changed = [...before.keys()].filter((f) => after.has(f) && (after.get(f).sum !== before.get(f).sum || after.get(f).at !== before.get(f).at));
  check(`the RPG's build adds its own files to the fair's (${added.length}: rpg.html, assets/rpg-*)`, added.length >= 3 && added.includes('rpg.html') && added.every(isRpg), added.filter((f) => !isRpg(f)));
  check(`…and writes none of the fair's: its ${before.size} files are there after, byte for byte, not written again`, !gone.length && !changed.length, { gone: gone.slice(0, 5), changed: changed.slice(0, 5) });
  check('the fair\'s build makes nothing that could be taken for the RPG\'s', ![...before.keys()].some(isRpg));
  // what only the RPG's code says, and what only the fair's own page says
  const RPG_MARKS = ['rpg-gate', 'rpg-hud', 'Waking the shell', 'expeditions have not set out'], FAIR_MARKS = ['mmf-name', 'Step right up!'];
  const text = (f) => fs.readFileSync(path.join(DIST, f), 'utf8'), code = (f) => /\.(js|css|html)$/.test(f);
  // (the back office — the owner's page, not the fair's — describes the switch in words: it is looked at for the files only)
  const fair = [...before.keys()].filter(code), rpg = added.filter(code);
  const told = fair.filter((f) => (!f.startsWith('admin/') && RPG_MARKS.some((m) => text(f).includes(m))) || /assets\/rpg-|rpg\.html/.test(text(f)));
  check(`no file of the fair (${fair.length} of code) holds or names anything of the RPG`, !told.length, told);
  check('the RPG\'s code is in its own bundle', RPG_MARKS.every((m) => rpg.some((f) => text(f).includes(m))));
  const carried = rpg.filter((f) => FAIR_MARKS.some((m) => text(f).includes(m)));
  check('…which does not carry the fair\'s own page (its welcome card, its HUD)', !carried.length && FAIR_MARKS.every((m) => fair.some((f) => text(f).includes(m))), carried);
  const page = text('rpg.html'), names = [...page.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((m) => m[1]);
  check('the RPG\'s page names its own bundle only', names.length >= 1 && names.every(isRpg), names);
  const size = (list) => list.reduce((n, f) => n + fs.statSync(path.join(DIST, f)).size, 0);
  console.log(`      (the RPG's files: ${added.map((f) => `${f} ${(fs.statSync(path.join(DIST, f)).size / 1024).toFixed(0)} kB`).join(', ')} — ${(size(added) / 1024).toFixed(0)} kB in all)`);
}

// ------------------------------------------------------------------------------------------------ the server
const PORT = await freePort(), BASE = `http://127.0.0.1:${PORT}`;
const server = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], {
  env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ADMIN_KEY, SCORES_FILE: STORE, DIST_DIR: DIST, ADDRESS_LIMITS: '0', FREE_ROOMS: '1' },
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
  const page = await get('/rpg'), body = page.body.toString();
  check(`${host}: /rpg is the page of the RPG`, page.status === 200 && /text\/html/.test(page.headers['content-type'] || '') && body.includes('rpg-gate') && !body.includes('id="ui"'), { status: page.status, type: page.headers['content-type'] });
  const slash = await get('/rpg/');
  check(`${host}: /rpg/ sends to /rpg`, [301, 302, 307, 308].includes(slash.status) && /\/rpg$/.test(slash.headers.location || ''), { status: slash.status, to: slash.headers.location });
  const home = await get('/'), fair = home.body.toString();
  check(`${host}: / is the fair, as it was`, home.status === 200 && fair.includes('id="ui"') && fair === fs.readFileSync(path.join(DIST, 'index.html'), 'utf8'), { status: home.status });
  const name = /src="\.\/(assets\/rpg-[^"]+\.js)"/.exec(body)?.[1], js = name ? await get(`/${name}`) : null;
  check(`${host}: the RPG's bundle is served, to be kept for good (its name says what it holds)`, !!js && js.status === 200 && /javascript/.test(js.headers['content-type'] || '') && /immutable/.test(js.headers['cache-control'] || ''), { name, status: js?.status, cache: js?.headers['cache-control'] });
  check(`${host}: the page itself is asked for again at each visit`, /no-cache|no-store|must-revalidate/.test(page.headers['cache-control'] || ''), page.headers['cache-control']);
  const lost = await get('/rpg-nothing-here');
  check(`${host}: an address of nothing is still not found`, lost.status === 404, lost.status);
  const status = JSON.parse((await request(port, '/api/status')).body.toString());
  check(`${host}: the switch "rpg" is off as delivered`, status.release && status.release.rpg === false, status.release?.rpg);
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
  v.rpg = () => v.fetched.filter((u) => /^\/rpg|\/assets\/rpg-/.test(u)); // what of the RPG this page asked for
  v.gate = () => page.evaluate(() => document.documentElement.dataset.rpg || '');
  v.keys = () => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
  return v;
}
const game = (v) => v.fetched.filter((u) => /\/assets\/rpg-main-|\/assets\/world\/|\/assets\/models\//.test(u)); // the RPG itself, and the world

try {
  // ---- the fair, as delivered: nothing of the RPG
  {
    const v = await visitor('at the fair', { 'mmf.run': '0', 'mmf.follow': '0' });
    await v.page.goto(`${BASE}/?${Q}`);
    await v.page.waitForSelector('.card.ready', { timeout: 280000 });
    await v.page.fill('#mmf-name', 'Fairgoer');
    await v.page.click('.go');
    await v.page.keyboard.down('KeyW');
    await sleep(4000);
    await v.page.keyboard.up('KeyW');
    await sleep(1500);
    check(`the fair's page loads and one walks in (${v.fetched.length} files fetched)…`, v.fetched.length > 20 && v.fetched.some((u) => /\/assets\/index-.*\.js$/.test(u)));
    check('…having fetched nothing of the RPG', v.rpg().length === 0, v.rpg());
    check('…and holding nothing of it', await v.page.evaluate(() => !window.__rpg && !document.querySelector('[class^="rpg-"], #rpg') && !Object.keys(localStorage).some((k) => k.startsWith('rpg.'))));
    await v.page.screenshot({ path: path.join(OUT, '1-fair.png') });
    await v.context.close();
  }

  // ---- a visitor at /rpg, as delivered: not open yet
  {
    const v = await visitor('visitor');
    await v.page.goto(`${BASE}/rpg?${Q}`);
    const shut = await until(async () => (await v.gate()) === 'shut', 20000);
    check('as delivered, a visitor at /rpg is told the expeditions have not set out…', !!shut && /not set out/.test(await v.page.textContent('.rpg-gate')), await v.gate());
    check('…with the way back to the fair', await v.page.evaluate(() => { const a = document.querySelector('.rpg-gate a'); return !!a && new URL(a.href).pathname === '/'; }));
    await sleep(800);
    check('…having fetched the door only: neither the game nor the world', game(v).length === 0 && v.rpg().length >= 2, { game: game(v), all: v.fetched });
    await v.page.screenshot({ path: path.join(OUT, '2-not-yet.png') });
    await v.context.close();
  }

  // ---- the administrator gets in before it is released
  {
    const v = await visitor('administrator', { 'mmf.admin': ADMIN_KEY, 'mmf.color': '5', 'mmf.name': 'Owner' });
    await v.page.goto(`${BASE}/rpg?${Q}`);
    const ready = await v.page.waitForFunction(() => window.__rpg && window.__rpg.ready, null, { timeout: 280000 }).then(() => true, () => false);
    check('the administrator gets in before it is released: the island loads', ready && (await v.gate()) === 'open', await v.gate());
    if (ready) {
      const frames = (n) => v.page.evaluate((n) => { const app = window.__rpg, target = app.frames + n; return new Promise((res) => { const tick = () => (app.frames >= target ? res() : requestAnimationFrame(tick)); tick(); }); }, n);
      const where = () => v.page.evaluate(() => { const a = window.__rpg, p = a.player.pos; return { x: p.x, y: p.y, z: p.z, ground: a.world.data.heightAt(p.x, p.z), grounded: a.player.grounded, speed: a.player.speed, frames: a.frames, calls: a.engine.perf.calls, color: a.me.colorIndex, admin: a.admin, hud: !!document.querySelector('.rpg-hud'), fairHud: !!document.querySelector('#ui, .card, .hud') }; });
      await frames(20);
      const a = await where();
      check('the robot stands on the island, in the visitor\'s own colour', a.grounded && Math.abs(a.y - a.ground) < 0.6 && a.color === 5, a);
      check('the picture is drawn, with the RPG\'s own HUD — not the fair\'s', a.calls > 20 && a.hud && !a.fairHud && a.admin === true, a);
      await v.page.screenshot({ path: path.join(OUT, '3-arrived.png') });
      await v.page.keyboard.down('KeyW');
      await frames(45);
      const mid = await where();
      await v.page.keyboard.up('KeyW');
      await frames(30);
      const b = await where(), went = Math.hypot(b.x - a.x, b.z - a.z);
      check(`told to, it runs (${went.toFixed(1)} m, ${mid.speed.toFixed(1)} m/s) and stops`, went > 3 && mid.speed > 6 && b.speed < 0.5 && b.frames > a.frames, { went, mid: mid.speed, end: b.speed });
      await v.page.keyboard.press('KeyP');
      await frames(40);
      check('P shows the figures (frames a second, draw calls)', /fps[\s\S]*Draw calls \d+/.test(await v.page.textContent('.rpg-stats')), await v.page.textContent('.rpg-stats'));
      await v.page.screenshot({ path: path.join(OUT, '4-ran.png') });
      // ---- the fight
      const state = () => v.page.evaluate(() => {
        const a = window.__rpg, f = a.fight;
        if (!f) return null;
        const h = f.link.hero, ms = [...f.link.monsters.values()];
        return { camps: f.link.camps.length, monsters: ms.length, alive: ms.filter((m) => !m.dead).length, hurt: ms.filter((m) => m.hp < m.hpMax).length, drawn: f.monsters.drawn,
          hero: { integrity: h.integrity, shield: h.shield, energy: h.energy, xp: h.xp, level: h.level, dashes: h.dashes, dead: h.dead }, aim: f.aim.target ? f.aim.target.id : 0, inside: f.inside,
          slots: document.querySelectorAll('.rpg-slot:not(.empty) svg').length, cooling: [...document.querySelectorAll('.rpg-slot')].map((s) => s.classList.contains('cooling')), bars: document.querySelectorAll('.rpg-bar').length,
          meshes: a.engine.scene.children.filter((o) => /^rpg-/.test(o.name) && o.visible).length, numbers: [...document.querySelectorAll('.rpg-numbers b')].filter((e) => e.style.display !== 'none').length,
          down: document.querySelector('.rpg-down').classList.contains('on'), at: [a.player.pos.x, a.player.pos.z], calls: a.engine.perf.calls, script: a.engine.perf.cpuMs };
      });
      /** Turns the camera so that the middle of the picture is on the nearest machine. → its id (0: none) */
      const look = () => v.page.evaluate(() => {
        const a = window.__rpg, f = a.fight, p = a.player.pos;
        let best = null, near = 1e9;
        for (const m of f.link.monsters.values()) { const d = Math.hypot(m.rx - p.x, m.rz - p.z); if (!m.dead && d < near) { near = d; best = m; } }
        if (!best) return 0;
        const o = f.focus(), dx = best.rx - o.x, dz = best.rz - o.z;
        a.rig.yaw = Math.atan2(-dx, -dz);
        a.rig.pitch = Math.max(-1.2, Math.min(0.45, Math.atan((best.ry + (best.fly ? 0 : 0.3) - (o.y + 1.55)) / Math.max(1, Math.hypot(dx, dz)))));
        return best.id;
      });
      const f0 = await state();
      check('the fight is there: five powers worn, the three bars, a territory with its camps', !!f0 && f0.slots === 5 && f0.bars === 3 && f0.camps >= 8, f0);
      check('nothing hunts in the town', !!f0 && f0.monsters === 0 && !f0.inside, f0);
      if (f0) {
        // ---- classes: chosen in the town
        const who = () => v.page.evaluate(() => { const h = window.__rpg.fight.link.hero; return { cls: h.cls, slots: h.slots.filter(Boolean), titles: [...document.querySelectorAll('.rpg-slot:not(.empty)')].map((s) => s.title.split(' — ')[0]), chips: document.querySelectorAll('.rpg-class').length, kept: (() => { try { return JSON.parse(localStorage.getItem('rpg.char'))?.cls; } catch { return null; } })() }; });
        const c0 = await who();
        await v.page.keyboard.press('KeyI');
        await frames(2);
        const chips = (await who()).chips;
        await v.page.click('.rpg-class:not(.on)');
        await frames(3);
        const c1 = await who();
        await v.page.keyboard.press('KeyI');
        check(`the shell's panel offers the classes (${chips}); chosen in the town, another wears its own five powers — and is kept`, chips === 3 && c1.cls !== c0.cls && c1.slots.length === 5 && c1.slots.every((id) => !c0.slots.includes(id)) && c1.titles.join() !== c0.titles.join() && c1.kept === c1.cls, { c0, c1 });
        // to the camp nearest the way in, a sturdy shell for the time of the checks
        await v.page.evaluate(() => {
          const a = window.__rpg, f = a.fight, e = f.land.entry, c = [...f.link.camps].sort((p, q) => Math.hypot(p.x - e.x, p.z - e.z) - Math.hypot(q.x - e.x, q.z - e.z))[0], h = f.link.hero;
          h.integrityMax = h.integrity = 1e6;
          a.player.teleport(Math.min(c.x + 15, f.land.box[2] - 1), c.z, 0); // (in the territory: nothing wakes for who stands in the town)
          a.rig.snap(a.player.pos, Math.PI / 2);
        });
        const woke = await until(async () => { const s = await state(); return s.alive >= 2 && s.drawn >= 2 ? s : null; }, 30000);
        check(`west of the valley a camp wakes when one comes near (${woke?.alive} machines)`, !!woke, woke);
        check(`…drawn in a handful of draw calls whatever their number (${woke?.meshes} meshes of the RPG in the picture)`, !!woke && woke.meshes >= 2 && woke.meshes <= 8, woke?.meshes);
        const refused = await v.page.evaluate(() => { const f = window.__rpg.fight, was = f.link.hero.cls, r = f.link.setClass(was === 'pyro' ? 'guard' : 'pyro'); return { ok: r.ok, why: r.why, same: f.link.hero.cls === was }; });
        check('out in a territory the class is not changed', refused.ok === false && refused.why === 'territory' && refused.same, refused);
        await v.page.screenshot({ path: path.join(OUT, '5-camp.png') });
        // the real mouse: the camera on a machine, the left button held
        await v.page.mouse.move(480, 300);
        let aimed = 0, seen = 0;
        await v.page.mouse.down();
        const hit = await until(async () => { aimed = (await look()) || aimed; await frames(2); const s = await state(); seen = Math.max(seen, s.numbers); return s.hurt > 0 || s.hero.xp > 0 ? s : null; }, 40000);
        check('aimed at with the camera, the left button held: a machine is hit and loses health', !!hit && aimed > 0, hit);
        check('…and a number flies off it', seen > 0, seen);
        await v.page.screenshot({ path: path.join(OUT, '6-fight.png') });
        const fell = await until(async () => { await look(); await frames(2); const s = await state(); return s.hero.xp > 0 || s.hero.level > 1 ? s : null; }, 90000);
        await v.page.mouse.up();
        check('brought to zero, a machine falls and gives its experience', !!fell, await state());
        // a power that costs: the meteor (key 2)
        await v.page.evaluate(() => { const h = window.__rpg.fight.link.hero; h.energy = h.energyMax; h.ready.fill(0); h.busyUntil = 0; });
        await frames(2);
        const e0 = (await state()).hero.energy;
        await v.page.keyboard.press('Digit2');
        await frames(3);
        const cast = await state();
        check('a power costs its energy and cools (the key 2)', cast.hero.energy < e0 - 15 && cast.cooling[3] === true, { e0, now: cast.hero.energy, cooling: cast.cooling });
        // a dash
        const d0 = await state();
        await v.page.keyboard.press('ShiftLeft');
        await frames(5);
        const d1 = await state();
        check(`Shift dashes (${Math.hypot(d1.at[0] - d0.at[0], d1.at[1] - d0.at[1]).toFixed(1)} m in a moment), and a dash is spent`, Math.hypot(d1.at[0] - d0.at[0], d1.at[1] - d0.at[1]) > 2.5 && d1.hero.dashes === d0.hero.dashes - 1, { d0: d0.at, d1: d1.at, dashes: [d0.hero.dashes, d1.hero.dashes] });
        console.log(`      (with ${d1.alive} machines round the robot: ${d1.calls} draw calls, ${d1.script.toFixed(1)} ms of script a frame)`);
        // ---- components
        const loot = () => v.page.evaluate(() => {
          const a = window.__rpg, f = a.fight, h = f.link.hero;
          return { drops: f.link.drops.size, gems: !!a.engine.scene.children.find((o) => o.name === 'rpg-gems' && o.visible), bag: h.bag.length, worn: Object.values(h.gear).filter(Boolean).length, worth: JSON.stringify([h.cls, h.integrityMax, h.shieldMax, h.energyMax, h.power, h.mod]), level: h.level, xp: Math.round(h.xp),
            pieces: Object.values(f.gear.meshes).filter(Boolean).length, panel: document.querySelector('.rpg-bag').classList.contains('on'), cells: document.querySelectorAll('.rpg-carried .rpg-item:not(.none)').length,
            kept: (() => { try { return JSON.parse(localStorage.getItem('rpg.char')); } catch { return null; } })(), keys: Object.keys(localStorage).filter((k) => k.startsWith('rpg.')) };
        });
        // (back in the town, where nothing hunts, the shell as the rules make it; a rare machine is put beside the
        // robot and brought down: it always leaves something)
        await v.page.evaluate(() => { const a = window.__rpg, f = a.fight, inst = f.link.inst, h = f.link.hero; a.player.teleport(-121.8, -60, 0); inst.move(1, a.player.pos.x, a.player.pos.y, a.player.pos.z, 0); inst._stats(h); h.integrity = h.integrityMax; });
        await frames(3);
        await v.page.evaluate(() => { const a = window.__rpg, f = a.fight, inst = f.link.inst, p = a.player.pos, m = inst.spawn('spider', p.x + 4, p.z, { rank: 1, mods: [] }); inst._hurt(m, 1e6, 1); });
        const dropped = await until(async () => { const s = await loot(); return s.drops >= 1 && s.gems ? s : null; }, 15000);
        check('a rare machine that falls leaves a component on the ground, under its shaft of light', !!dropped, await loot());
        await v.page.screenshot({ path: path.join(OUT, '7-drop.png') });
        const b0 = (await loot()).bag;
        await v.page.evaluate(() => { const a = window.__rpg, d = [...a.fight.link.drops.values()][0]; a.player.teleport(d.x, d.z, 0); });
        const picked = await until(async () => { const s = await loot(); return s.bag > b0 ? s : null; }, 15000);
        check('walked over, it is in the bag — and kept in this browser, under a key of the RPG\'s own', !!picked && picked.kept && picked.kept.bag.length === picked.bag && picked.keys.length === 1, picked);
        await v.page.keyboard.press('KeyI');
        await frames(2);
        const opened = await loot();
        check('the key I opens the shell and its bag: the component is there', opened.panel && opened.cells === opened.bag, opened);
        await v.page.click('.rpg-carried .rpg-item:not(.none)');
        await frames(2);
        const wore = await loot();
        check('a click puts it on: the shell is worth what it gives, and the robot shows it', wore.worn === opened.worn + 1 && wore.worth !== opened.worth && wore.pieces === wore.worn, { before: opened, after: wore });
        await v.page.screenshot({ path: path.join(OUT, '8-shell.png') });
        await v.page.keyboard.press('KeyI');
        // the page loaded again: the hero is as it was left
        await v.page.reload();
        const back = await v.page.waitForFunction(() => window.__rpg && window.__rpg.ready, null, { timeout: 280000 }).then(() => true, () => false);
        const after = back ? await loot() : null;
        check('the page loaded again, the hero is as it was left: its class, what it wears, what it carries, its experience', !!after && after.worn === wore.worn && after.bag === wore.bag && after.worth === wore.worth && after.xp === wore.xp && after.level === wore.level && after.pieces === wore.worn, { before: wore, after });
        await v.page.evaluate(() => { const a = window.__rpg, c = a.fight.link.camps[0]; a.player.teleport(Math.min(c.x + 15, a.fight.land.box[2] - 1), c.z, 0); });
        await frames(5);
        // ---- the Guardian of the territory
        await v.page.evaluate(() => { const a = window.__rpg, f = a.fight, c = f.link.camps.find((k) => k.boss), b = f.land.box; a.player.teleport(Math.max(b[0] + 2, Math.min(b[2] - 2, c.x + 12)), Math.max(b[1] + 2, Math.min(b[3] - 2, c.z - 12)), 0); });
        const guardian = () => v.page.evaluate(() => { const f = window.__rpg.fight, h = f.link.hero, b = [...f.link.monsters.values()].find((m) => m.boss && !m.dead); return { there: !!b, name: b ? b.name : '', bar: document.querySelector('.rpg-boss').classList.contains('on'), title: document.querySelector('.rpg-boss b').textContent, cores: h.cores.slice(), kept: (() => { try { return JSON.parse(localStorage.getItem('rpg.char')).cores; } catch { return null; } })(), golem: !!window.__rpg.engine.scene.children.find((o) => o.name === 'rpg-golem-torso' && o.visible) }; });
        const met = await until(async () => { const s = await guardian(); return s.there && s.bar ? s : null; }, 30000);
        check(`the Guardian of the territory is there (${met?.name}), drawn, its health across the top of the picture`, !!met && met.title === met.name && met.golem && met.cores.length === 0, await guardian());
        await v.page.screenshot({ path: path.join(OUT, '9-guardian.png') });
        await v.page.evaluate(() => { const inst = window.__rpg.fight.link.inst, b = inst.monsters.find((m) => m.def.boss); inst._hurt(b, 1e9, 1); });
        const won = await until(async () => { const s = await guardian(); return s.cores.length ? s : null; }, 15000);
        check('fallen, its core is the hero\'s — and kept', !!won && won.cores.join() === 'ember' && won.kept && won.kept.join() === 'ember' && !won.there, await guardian());
        await frames(8);
        check('…and its health is no longer shown', !(await guardian()).bar);
        // ---- the owner's bench: the stress test, the tuning
        const bench = () => v.page.evaluate(() => { const a = window.__rpg, inst = a.fight.link.inst; return { panel: document.querySelector('.rpg-bench')?.classList.contains('on') || false, button: !!document.querySelector('.rpg-bench-button'), machines: inst.monsters.filter((m) => !m.dead).length, camps: inst.camps.length, out: document.querySelector('.rpg-bench .out')?.textContent || '', said: document.querySelector('.rpg-bench .said')?.textContent || '', integrity: inst.T.hero.integrity, max: a.fight.link.hero.integrityMax, kept: localStorage.getItem('rpg.tuning') }; });
        await v.page.keyboard.press('F9');
        await frames(2);
        const opened0 = await bench();
        await v.page.selectOption('.rpg-bench .n', '20');
        await v.page.click('.rpg-bench .go');
        const crowd = await until(async () => { const s = await bench(); return s.machines >= 20 && /pictures a second[\s\S]*draw calls/.test(s.out) ? s : null; }, 30000);
        check(`the administrator's bench (F9): twenty machines put round the robot, and what they cost is read`, opened0.panel && opened0.button && !!crowd, crowd || (await bench()));
        if (crowd) console.log(`      (${crowd.out.replace(/\n/g, ' | ')})`);
        await v.page.click('.rpg-bench .clear');
        const emptied = await until(async () => { const s = await bench(); return s.machines === 0 && s.camps >= 8 ? s : null; }, 15000);
        check('…cleared, the ground is as it was', !!emptied, await bench());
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
        await v.page.evaluate(() => { const f = window.__rpg.fight, h = f.link.hero; h.integrity = 1; h.shield = 0; f.link.inst._harm(h, 99999, 0); });
        const down = await until(async () => ((await state()).down ? true : null), 10000);
        const up = await until(async () => { const s = await state(); return !s.hero.dead && !s.down ? s : null; }, 30000);
        const entry = await v.page.evaluate(() => window.__rpg.fight.land.entry);
        check('destroyed, the shell says so — and starts again at the edge of the territory, whole', !!down && !!up && up.hero.integrity > 0 && up.hero.shield > 0 && Math.hypot(up.at[0] - entry.x, up.at[1] - entry.z) < 12, up);
      }
      const kept = await v.keys();
      check('nothing of the visitor\'s things at the fair was written (their name, their colour, their key)', kept['mmf.admin'] === ADMIN_KEY && kept['mmf.color'] === '5' && kept['mmf.name'] === 'Owner' && Object.keys(kept).filter((k) => k.startsWith('mmf.')).length === 3, Object.keys(kept));
    }
    await v.context.close();
  }

  // ---- the owner's switch
  {
    const on = await api('/api/release', { set: { rpg: true } });
    check('the owner switches the RPG on', on?.release?.rpg === true, on);
    const v = await visitor('visitor, released');
    await v.page.goto(`${BASE}/rpg?${Q}`);
    const inside = await until(async () => game(v).some((u) => /\/assets\/world\//.test(u)), 30000);
    check('released, any visitor is let in (the game and the world are fetched)', !!inside && (await v.gate()) !== 'shut', { gate: await v.gate(), game: game(v).slice(0, 4) });
    await v.context.close();
    const off = await api('/api/release', { set: { rpg: false } });
    const w = await visitor('visitor, taken back');
    await w.page.goto(`${BASE}/rpg?${Q}`);
    const shut = await until(async () => (await w.gate()) === 'shut', 20000);
    check('switched off again, nobody but the administrator', off?.release?.rpg === false && !!shut && game(w).length === 0, { gate: await w.gate() });
    await w.context.close();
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
