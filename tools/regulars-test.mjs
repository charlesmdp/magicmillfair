// Dev tool: the regulars — the robots the fair runs itself (src/net/Regulars.js) — in the real game. Builds the site,
// starts the Node server, and looks, with a visitor and then the administrator beside her:
//   · as delivered there are none; the owner's switch brings about thirty, at once, and they stay thirty in all;
//   · each is somewhere one can be — on the ground, a deck or a seat, in the water where it is deep, in a car of the
//     wheel, on a quad on its track — and nobody jumps from one place to another; most of them move; between them they
//     walk, rest, swim, ride and play; one in ten of those who may come wears something paid for, the others nothing;
//   · a visitor is told nothing of what they are (no badge, no word in "Who is here"); the administrator is;
//   · two visitors see the same ones at the same places; the server counts neither of them (its room holds two);
//   · none in a room by address; a wave near one is answered; the switch off, they are gone at once.
// Screenshots: tools/preview/regulars/*.png
// usage: node tools/regulars-test.mjs [--q=low]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools/preview/regulars');
fs.mkdirSync(OUT, { recursive: true });
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const PORT = 9020 + Math.floor(Math.random() * 30), BASE = `http://127.0.0.1:${PORT}`;
const ADMIN_KEY = 'regulars-test-admin-key';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mmf-regulars-test-')), STORE = path.join(TMP, 'store.json');

const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? ` — ${detail}` : ''}`); };
const until = async (fn, ms = 30000) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) return null; await new Promise((r) => setTimeout(r, 200)); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } }); // (__TEST__: the game leaves window.__mmf on the page)
const server = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], {
  env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ADMIN_KEY, SCORES_FILE: STORE, ADDRESS_LIMITS: '0', FREE_ROOMS: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
for (let i = 0; i < 300; i++) { try { if ((await fetch(`${BASE}/healthz`)).ok) break; } catch { /* not up yet */ } await sleep(100); }
const api = async (target, body) => { const res = await fetch(`${BASE}${target}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', authorization: `Bearer ${ADMIN_KEY}` }, ...(body && { body: JSON.stringify(body) }) }); return res.json().catch(() => null); };

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling'] });
const logs = [];
async function visitor(name) {
  const context = await browser.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 });
  await stubOutside(context);
  await context.addInitScript(() => { try { for (const k of ['mmf.run', 'mmf.follow']) if (localStorage.getItem(k) === null) localStorage.setItem(k, '0'); } catch { /* no storage */ } });
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) logs.push(`[${name}] ${m.text().slice(0, 300)}`); });
  page.on('pageerror', (e) => logs.push(`[${name}] ${e.message}`));
  const v = { name, page };
  v.enter = async (query = '') => {
    await page.goto(`${BASE}/?q=${opt.q || 'low'}${query}`);
    await page.waitForFunction(() => document.querySelector('.card.ready') || (window.__mmf && window.__mmf.ready && document.querySelector('.splash.done')), null, { timeout: 240000 });
    if (await page.evaluate(() => !document.querySelector('.splash.done'))) { await page.fill('#mmf-name', name); await page.click('.go'); }
    await page.waitForFunction(() => window.__mmf?.ready && window.__mmf.presence?.mode === 'online' && window.__mmf.presence.id > 0, null, { timeout: 60000 });
  };
  /** The regulars this page has: [{ id, name, x, y, z, anim, speed, flags, color, kit }], and the time everybody shares. */
  v.regulars = () => page.evaluate(() => { const m = window.__mmf, r1 = (n) => Math.round(n * 100) / 100; return { at: m.worldClock(), count: m.presence.count, humans: m.presence.humans, list: [...m.presence.peers.values()].filter((p) => p.regular).map((p) => ({ id: p.id, name: p.name, x: r1(p.x), y: r1(p.y), z: r1(p.z), anim: p.anim, speed: r1(p.speed), flags: p.flags, color: p.color, kit: p.kit, visible: p.visible })) }; });
  v.pill = () => page.evaluate(() => document.querySelector('.players .count')?.textContent || '');
  v.shot = (file) => page.screenshot({ path: path.join(OUT, file) });
  return v;
}

try {
  const ada = await visitor('Ada');
  await ada.enter();
  await sleep(1500);
  const before = await ada.regulars();
  check('as the fair is delivered there are none: a visitor alone is on her own', before.list.length === 0 && before.count === 1 && /on your own/i.test(await ada.pill()), JSON.stringify([before.list.length, before.count, await ada.pill()]));

  // ---- the owner's switch: they come, about thirty, and the room holds thirty in all
  const set = await api('/api/release', { set: { regulars: true } });
  const came = await until(async () => { const r = await ada.regulars(); return r.list.length >= 18 ? r : null; }, 60000);
  await sleep(4000); // (their ways are worked out a couple a frame: the last ones)
  const now = await ada.regulars();
  check('the owner\'s switch brings them at once: about thirty, visitors included — never more', !!set && !!came && now.list.length >= 18 && now.count <= 30 && now.humans === 1 && now.list.every((p) => p.visible && typeof p.name === 'string' && p.name.length > 1),
    JSON.stringify({ set: !!set, n: now.list.length, count: now.count, humans: now.humans }));
  check('the pill counts them as it counts everybody, and says nothing of what they are to a visitor', new RegExp(`^${now.count} visitors$`).test((await ada.pill()).replace(/^Room \d+ · /, '')), await ada.pill());

  // ---- where each is, frame after frame for a while: somewhere one can be, and never thrown from one place to another
  const watched = await ada.page.evaluate(() => new Promise((resolve) => {
    const m = window.__mmf, w = m.world, col = w.collision, data = w.data, seen = new Map(), bad = [], t0 = performance.now();
    const seatNear = (p) => (w.seats || []).some((s) => !s.at && (s.x - p.x) ** 2 + (s.z - p.z) ** 2 + (s.y - p.y) ** 2 < 0.3);
    const kinds = { walk: 0, idle: 0, sit: 0, lie: 0, work: 0, cross: 0, swim: 0, wheel: 0, quad: 0 };
    const stacked = [];
    const tmp = {};
    let frames = 0;
    const tick = () => {
      frames++;
      const now = performance.now();
      for (const p of m.presence.peers.values()) {
        if (!p.regular) continue;
        const was = seen.get(p.id), quad = !!(p.flags & 64);
        let ok = [p.x, p.y, p.z, p.yaw].every(Number.isFinite), what = '';
        if (ok) {
          const water = data.waterAt(p.x, p.z), terrain = data.heightAt(p.x, p.z), ground = col.groundAt(p.x, p.z, p.y + 0.7);
          if (quad) { what = 'quad'; ok = p.anim === 5 && Math.abs(p.y - ground) < 3.2 && col.walkable(p.x, p.z); }
          else if (p.anim === 4) { what = 'swim'; ok = water > -500 && water - terrain > 0.9 && Math.abs(p.y - (water - 1.05)) < 0.4; } // (in the water up to the neck — a little higher on the last stroke before the feet touch)
          else if (p.anim === 5 && w.pier.rideSeats.some((s) => { s.at(tmp); return Math.hypot(tmp.x - p.x, tmp.y - p.y, tmp.z - p.z) < 2.5; })) { what = 'wheel'; ok = true; } // (in a car of the wheel, where its seat is — the wheel has turned a little since the robot was put there, a frame ago)
          else if (p.anim === 5 || p.anim === 6 || p.anim === 7) { what = p.anim === 5 ? 'sit' : p.anim === 6 ? 'lie' : 'work'; ok = seatNear(p); }
          else { what = p.anim === 10 ? 'cross' : p.anim === 0 ? 'idle' : 'walk'; ok = col.walkable(p.x, p.z) && Math.abs(p.y - ground) < 0.45 && !(water > -500 && water - terrain > 1.25 && ground < water - 0.5); }
        }
        if (what && (frames % 20 === 0 || !was)) kinds[what]++;
        if (!ok && bad.length < 12) bad.push(`${p.name}: ${what || 'nowhere'} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)} (anim ${p.anim})`);
        if (was) {
          const dt = (now - was.t) / 1000, d = Math.hypot(p.x - was.x, p.z - was.z);
          // (a walker, a swimmer, a quad: no faster than it goes; sitting down, getting up, boarding, mounting: a few steps at once)
          const far = d - (quad || (was.flags & 64) ? 16 : 9) * dt;
          if (far > was.jump) was.jump = far;
          was.moved += d;
        }
        seen.set(p.id, { t: now, x: p.x, z: p.z, flags: p.flags, jump: was ? was.jump : 0, moved: was ? was.moved : 0, name: p.name });
      }
      // (two of them sitting or lying at the very same spot)
      if (frames % 15 === 0) { const rest = [...m.presence.peers.values()].filter((p) => p.regular && (p.anim === 5 || p.anim === 6 || p.anim === 7) && !(p.flags & 64)); for (let a = 0; a < rest.length; a++) for (let b = a + 1; b < rest.length; b++) if (Math.hypot(rest[a].x - rest[b].x, rest[a].y - rest[b].y, rest[a].z - rest[b].z) < 0.3 && rest[a].y < 9 && stacked.length < 8 && !stacked.includes(`${rest[a].name} and ${rest[b].name}`)) stacked.push(`${rest[a].name} and ${rest[b].name}`); }
      if (now - t0 < 30000) requestAnimationFrame(tick);
      else resolve({ frames, bad, kinds, stacked, where: (() => { const out = {}; for (const p of m.presence.peers.values()) if (p.regular) { const d = [['arrival', -122, -60], ['valley path', -62, -10], ['plaza', 0, 4], ['boardwalk north', 22, -40], ['boardwalk south', 24, 40], ['pier', 61, 11], ['wheel', 110, 16], ['track', -50, -102]].map(([n, x, z]) => [n, Math.hypot(p.x - x, p.z - z)]).sort((a, b) => a[1] - b[1])[0]; const k = d[1] < 70 ? d[0] : 'elsewhere'; out[k] = (out[k] || 0) + 1; } return out; })(), jumps: [...seen.values()].filter((s) => s.jump > 4.5).map((s) => `${s.name}: ${s.jump.toFixed(1)} m`), moved: [...seen.values()].filter((s) => s.moved > 3).length, n: seen.size });
    };
    requestAnimationFrame(tick);
  }));
  check('no two of them rest on the same seat', watched.stacked.length === 0, JSON.stringify(watched.stacked.slice(0, 5)));
  check('each is somewhere one can be: on the ground or a deck, on a seat, in deep water, in a car of the wheel, on a quad on its track', watched.bad.length === 0 && watched.n >= 18, JSON.stringify(watched.bad.slice(0, 6)));
  check('nobody is thrown from one place to another (sitting down, boarding, mounting: a few steps at the most)', watched.jumps.length === 0, JSON.stringify(watched.jumps.slice(0, 8)));
  check('most of them move in half a minute; the others rest', watched.moved >= watched.n * 0.4 && watched.moved < watched.n, JSON.stringify({ moved: watched.moved, of: watched.n, frames: watched.frames, kinds: watched.kinds }));
  console.log(`      (where they were: ${JSON.stringify(watched.where)}; doing: ${JSON.stringify(watched.kinds)})`);

  // ---- what they do with their time, and what they wear
  const plans = await ada.page.evaluate(() => {
    const r = window.__mmf.regulars, places = Object.fromEntries(Object.entries(r.places).map(([k, v]) => [k, v.length])), kinds = {}, each = [];
    for (const it of r.here.values()) { const mine = new Set(); for (const l of [...it.plan.intro, ...it.plan.loop]) { const k = l.kind === 'stay' ? (l.anim === 0 && l.emotes?.some((e) => e[1] === 5) ? 'booth' : l.anim === 0 || l.anim === 10 ? 'stand' : 'rest') : l.kind === 'way' ? (l.mode.includes(4) ? 'swim' : 'walk') : l.kind; kinds[k] = (kinds[k] || 0) + 1; mine.add(k); } each.push([...mine]); }
    const cast = r.cast.map((c) => ({ i: c.i, name: c.name, color: c.color, kit: c.kit, hat: c.look.hat, size: c.look.size }));
    return { places, kinds, each, cast, rounds: [...r.here.values()].map((it) => Math.round(it.plan.T)) };
  });
  const paid = plans.cast.filter((c) => c.color >= 16 || c.kit || c.hat || c.size);
  console.log(`      (what the world offers them: ${JSON.stringify(plans.places)}; their rounds last ${Math.min(...plans.rounds)} to ${Math.max(...plans.rounds)} s)`);
  check('the world offers them what to do: seats, the sea, the wheel, the quads, the booths, places to stop', plans.places.rest >= 10 && plans.places.swim >= 2 && plans.places.wheel === 1 && plans.places.quad === 1 && plans.places.booth >= 4 && plans.places.view >= 5, JSON.stringify(plans.places));
  check('between them they walk, rest, swim, ride the wheel, race quads and try the booths — each does several things', ['walk', 'rest', 'swim', 'wheel', 'quad', 'booth', 'stand'].every((k) => plans.kinds[k] > 0) && plans.each.every((e) => e.length >= 3) && plans.rounds.every((t) => t > 60),
    JSON.stringify({ kinds: plans.kinds, fewest: Math.min(...plans.each.map((e) => e.length)), rounds: [Math.min(...plans.rounds), Math.max(...plans.rounds)] }));
  check('one in ten of those who may come wears something paid for; the others a free colour and nothing else; names as visitors have', paid.length >= 3 && paid.length <= 6 && paid.every((c) => c.i % 10 === 3) && plans.cast.some((c) => /^Visitor \d\d$/.test(c.name)) && plans.cast.some((c) => !/^Visitor/.test(c.name)) && plans.cast.every((c) => /^[\w ]{2,16}$/.test(c.name)),
    JSON.stringify({ paid: paid.map((c) => c.i), of: plans.cast.length }));

  // ---- a visitor is told nothing of what they are
  const told = await ada.page.evaluate(async () => {
    const m = window.__mmf;
    document.querySelector('.players')?.click();
    await new Promise((r) => setTimeout(r, 400));
    const rows = [...document.querySelectorAll('.roster .who.visitor')];
    const out = { tags: document.querySelectorAll('.tag.is-bot').length, badges: [...document.querySelectorAll('.tag .badge')].map((b) => b.textContent), rows: rows.length, ranks: rows.filter((r) => r.querySelector('.rank')).length, title: document.querySelector('.roster h2')?.textContent || '', open: !!m.hud?.rosterOpen };
    return out;
  });
  await ada.shot('who-is-here-visitor.png');
  await ada.page.keyboard.press('Escape');
  check('a visitor is told nothing: no badge over their names, no word in "Who is here", which lists them with everybody', told.tags === 0 && !told.badges.includes('Bot') && told.ranks === 0 && told.rows === now.count && new RegExp(`${now.count} visitors`).test(told.title), JSON.stringify(told));

  // ---- the administrator, beside her: shown which they are; the room still holds thirty; the same ones at the same places
  const bob = await visitor('Bob');
  await bob.enter(`#admin=${ADMIN_KEY}`);
  await bob.page.waitForFunction(() => window.__mmf.who.admin, null, { timeout: 30000 });
  await until(async () => (await bob.regulars()).list.length >= 17, 60000);
  await sleep(4000);
  const two = await until(async () => { const [a, b] = await Promise.all([ada.regulars(), bob.regulars()]); return a.humans === 2 && b.humans === 2 && a.list.length === b.list.length ? [a, b] : null; }, 30000);
  const [a2, b2] = two || [await ada.regulars(), await bob.regulars()];
  check('fewer of them as visitors come: two visitors, thirty in all for each', !!two && a2.count <= 30 && b2.count <= 30 && a2.list.length <= 28 && a2.list.length >= 17, JSON.stringify({ ada: [a2.list.length, a2.count, a2.humans], bob: [b2.list.length, b2.count, b2.humans] }));
  // (asked of both pages one after the other: a tenth of a second apart, in which a quad goes a metre or two)
  const far = a2.list.map((p) => { const q = b2.list.find((o) => o.id === p.id); return q ? Math.hypot(p.x - q.x, p.z - q.z) - Math.abs(a2.at - b2.at) / 1000 * 16 : 999; });
  check('two visitors see the same ones, with the same names, at the same places', a2.list.every((p) => b2.list.some((q) => q.id === p.id && q.name === p.name)) && far.filter((d) => d > 2.5).length <= 1, JSON.stringify({ worst: Math.max(...far).toFixed(1), apart: Math.abs(a2.at - b2.at) }));
  const seen = await bob.page.evaluate(async () => {
    document.querySelector('.players')?.click();
    await new Promise((r) => setTimeout(r, 500));
    const rows = [...document.querySelectorAll('.roster .who.visitor')];
    return { tags: document.querySelectorAll('.tag.is-bot').length, badges: [...document.querySelectorAll('.tag.is-bot .badge')].filter((b) => b.textContent === 'Bot').length, bots: rows.filter((r) => r.querySelector('.rank')?.textContent === 'bot').length, pill: document.querySelector('.players .count')?.textContent || '' };
  });
  await bob.shot('who-is-here-administrator.png');
  await bob.page.keyboard.press('Escape');
  check('the administrator is shown which they are: a badge over each, "bot" in "Who is here", how many in the pill', seen.tags === b2.list.length && seen.badges === b2.list.length && seen.bots === b2.list.length && new RegExp(`${b2.count} visitors · ${b2.list.length} bots`).test(seen.pill), JSON.stringify(seen));
  const adaStill = await ada.page.evaluate(() => document.querySelectorAll('.tag.is-bot').length);
  check('…and the visitor beside him still is not', adaStill === 0, String(adaStill));
  const room = await api('/api/presence?room=main');
  check('the server knows nothing of them: its room holds the two visitors', room?.players === 2, JSON.stringify(room));

  // ---- a wave near one of them is answered
  const waved = await ada.page.evaluate(async () => {
    const m = window.__mmf, heard = [];
    m.presence.on('emote', (e) => heard.push(e));
    const still = [...m.presence.peers.values()].find((p) => p.regular && p.speed === 0 && p.anim !== 4 && !(p.flags & 64) && !(p.anim === 5 && p.y > 9));
    if (!still) return { none: true };
    m.player.teleport(still.x + 1.5, still.z + 1.5, 0, still.y);
    m.regulars.greeted(m.player.pos.x, m.player.pos.y, m.player.pos.z);
    await new Promise((r) => setTimeout(r, 2500));
    return { id: still.id, heard: heard.filter((e) => e.id === still.id).map((e) => e.emote) };
  });
  check('a wave near one who stands or sits is waved back', !!waved.none || (waved.heard || []).includes(0), JSON.stringify(waved));

  // ---- pictures to look at: the pier, the beach, the track (the administrator's view: with their badges)
  for (const [file, x, y, z, yaw, pitch] of [['pier.png', 52, 12, 11, -95, -10], ['beach.png', 20, 9, -60, -150, -12], ['track.png', -28, 26, -78, 34, -28], ['arrival.png', -121, 6, -78, 180, -6], ['plaza.png', -22, 11, 6, -86, -14]]) {
    await bob.page.evaluate(([x, y, z, yaw, pitch]) => window.__mmf.setCam(x, y, z, yaw, pitch), [x, y, z, yaw, pitch]);
    await sleep(2500);
    await bob.shot(file);
  }
  await bob.page.evaluate(() => window.__mmf.setMode('walk', true));

  // ---- a room by address is for who was invited: none there
  await ada.enter('&room=friends');
  await sleep(6000);
  const own = await ada.regulars(), where = await ada.page.evaluate(() => window.__mmf.presence.room);
  check('none in a room by address', where === 'friends' && own.list.length === 0 && own.count === 1, JSON.stringify([where, own.list.length, own.count]));

  // ---- the switch off: gone at once
  await api('/api/release', { set: { regulars: false } });
  const gone = await until(async () => { const r = await bob.regulars(); return r.list.length === 0 ? r : null; }, 20000);
  check('the switch off, they are gone at once: the administrator is on his own', !!gone && gone.count === 1 && /on your own/i.test(await bob.pill()), JSON.stringify([gone?.count, await bob.pill()]));
} catch (err) {
  check('scenario ran to the end', false, err.stack || err.message);
} finally {
  check('no error in the pages', !logs.length, logs.slice(0, 5).join(' | '));
  await browser.close();
  server.kill();
  fs.rmSync(TMP, { recursive: true, force: true });
}
if (/Error|at /.test(serverLog) && results.includes(false)) console.log(serverLog.slice(-3000));
console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`);
process.exit(results.every(Boolean) ? 0 : 1);
