// Dev tool: the regulars — the robots the fair runs itself (src/net/Regulars.js) — in the real game. Builds the site,
// starts the Node server, and looks, with a visitor and then the administrator beside her:
//   · as delivered there are none; the owner's switch brings about sixty, and they stay sixty in all at the most;
//   · they are all in the room at once — the head count is said in one go, it does not climb as each of them is worked
//     out and shown — also when the tab is looked at again after a while; a device that draws the game light draws
//     fewer of them: the same head count, the same ones at the same places;
//   · each is somewhere one can be — on the ground, a deck or a seat, in the water where it is deep, in a car of the
//     wheel, on a quad on its track, over the stage of the theatre, on or between the stones of the climb, on the stair
//     of the tower or between its board and the pool — and nobody is thrown from one place to another; most of them
//     move; no two rest on the same seat;
//   · the world offers them everything they are said to do — the seats, the sea, the wheel, the quads, the booths, the
//     stones, the tower, the theatre, and what there is to see: the temple, the secret cove, the golden statue… —, and
//     between them they do it; no two go the same way between the same two places; no chapter of one is its last one
//     again; one in ten of those who may come wears something paid for, the others nothing;
//   · a visitor is told nothing of what they are (no badge, no word in "Who is here"); the administrator is — and may
//     choose not to see them in that list, nor on the maps;
//   · two visitors see the same ones at the same places; the server counts neither of them (its room holds two);
//   · none in a room by address; a wave near one is answered; the switch off, they are gone at once;
//   · the map of the world they find their ways on is read from the file made ahead of time (npm run bake:nav), and
//     is cell for cell the one made from nothing in the same world — as delivered, with a dozen extras switched on
//     while the game runs, and in a world built with the sky open.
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
const until = async (fn, ms = 30000) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) return null; await new Promise((r) => setTimeout(r, 250)); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Are they all there — in the room, their ways worked out, shown (but for one at the most whose way could not be found)? */
const settled = (r, least = 35) => r.list.length >= least && !r.waiting && r.list.filter((p) => p.visible).length >= r.drawn - 1 && r.drawn >= 1;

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
/** A visitor in a browser of their own. `share`: how many of the regulars their page draws (1: all of them, for the test to look at each; null: as the device can — here the Light quality). */
async function visitor(name, share = 1) {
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
    if (share !== null) await page.evaluate((s) => { window.__mmf.regulars.most = s; }, share);
  };
  /** Notes, frame after frame, how many the room is said to hold and how many of the regulars are shown: [[ms, count, shown]…], a line when either changes. */
  v.record = () => page.evaluate(() => { const m = window.__mmf, rec = (window.__rec = []); let on = (window.__recOn = {}); const t0 = performance.now(); const tick = () => { if (window.__recOn !== on) return; let shown = 0; for (const p of m.presence.peers.values()) if (p.regular && p.visible) shown++; const last = rec[rec.length - 1]; if (!last || last[1] !== m.presence.count || last[2] !== shown) rec.push([Math.round(performance.now() - t0), m.presence.count, shown]); requestAnimationFrame(tick); }; tick(); });
  v.recorded = () => page.evaluate(() => { window.__recOn = null; return window.__rec || []; });
  /** The regulars this page has: [{ id, name, x, y, z, anim, speed, flags, color, kit }], and the time everybody shares. */
  v.regulars = () => page.evaluate(() => { const m = window.__mmf, r1 = (n) => Math.round(n * 100) / 100; return { at: m.worldClock(), count: m.presence.count, humans: m.presence.humans, waiting: m.regulars.jobs.length, drawn: m.regulars.drawn, list: [...m.presence.peers.values()].filter((p) => p.regular).map((p) => ({ id: p.id, name: p.name, x: r1(p.x), y: r1(p.y), z: r1(p.z), anim: p.anim, speed: r1(p.speed), flags: p.flags, color: p.color, kit: p.kit, visible: p.visible })) }; });
  v.pill = () => page.evaluate(() => document.querySelector('.players .count')?.textContent || '');
  /**
   * The map of the world this page works with, held against one made from nothing, here, in the very same world:
   * { read (from the file made ahead of time?), worked, tried (cells and pairs it worked out all the same), cells,
   *   off: { what: how many cells differ } (none: the same map), since: what the world has more than the sealed one }.
   */
  v.map = () => page.evaluate(async () => {
    const m = window.__mmf, r = m.regulars, nav = r.nav, Nav = nav.constructor, col = m.world.collision;
    const fresh = new Nav(m.world), t0 = performance.now();
    while (!fresh.work(40)) await new Promise((res) => setTimeout(res, 0));
    const off = {};
    for (const k of ['type', 'hgt', 'to', 'reach', 'px', 'pz', 'deck', 'road', 'rail', 'inside', 'damp']) { let n = 0; for (let i = 0; i < nav.N; i++) if (nav[k][i] !== fresh[k][i]) n++; if (n) off[k] = n; }
    for (let q = 0; q < 3; q++) { let n = 0; for (let i = 0; i < nav.N; i++) if (nav.like[q][i] !== fresh.like[q][i]) n++; if (n) off[`like${q}`] = n; }
    const ch = col.changes();
    return { read: !!nav.file, worked: nav.worked, tried: nav.tried, cells: nav.N, off, ms: Math.round(performance.now() - t0), current: nav.stamp === ch.stamp && !r._again, since: { boxes: ch.boxes.length, floors: ch.floors.length } };
  });
  v.shot = (file) => page.screenshot({ path: path.join(OUT, file) });
  return v;
}

try {
  const ada = await visitor('Ada');
  await ada.enter();
  await sleep(1500);
  const before = await ada.regulars();
  check('as the fair is delivered there are none: a visitor alone is on her own', before.list.length === 0 && before.count === 1 && /on your own/i.test(await ada.pill()), JSON.stringify([before.list.length, before.count, await ada.pill()]));

  // ---- the owner's switch: they come, about sixty, and the room holds sixty in all at the most
  await ada.record();
  const t0 = Date.now(), set = await api('/api/release', { set: { regulars: true } });
  // (the map of the world is made first, then a chapter for each: a few seconds on a real graphics card, longer here)
  const came = await until(async () => { const r = await ada.regulars(); return settled(r, 36) ? r : null; }, 240000);
  const rec = await ada.recorded();
  console.log(`      (they were all there ${Math.round((Date.now() - t0) / 1000)} s after the switch — this page draws ${await ada.page.evaluate(() => new Promise((res) => { const f0 = window.__mmf.frames; setTimeout(() => res(((window.__mmf.frames - f0) / 3).toFixed(1)), 3000); }))} pictures a second)`);
  const now = await ada.regulars();
  check('the owner\'s switch brings them: about sixty, visitors included — never more', !!set && !!came && now.list.length >= 36 && now.count <= 60 && now.humans === 1 && now.list.filter((p) => p.visible).length >= now.list.length - 2 && now.list.every((p) => typeof p.name === 'string' && p.name.length > 1),
    JSON.stringify({ set: !!set, n: now.list.length, count: now.count, humans: now.humans, waiting: now.waiting }));
  check('the pill counts them as it counts everybody, and says nothing of what they are to a visitor', new RegExp(`^${now.count} visitors$`).test((await ada.pill()).replace(/^Room \d+ · /, '')), await ada.pill());
  // (the map they find their ways on)
  const map = await ada.map();
  console.log(`      (the map: ${map.cells} cells, ${map.read ? 'read from the file made ahead of time' : 'worked out here'} — ${map.worked} cells and ${map.tried} pairs worked out in the page; made from nothing here: ${map.ms} ms)`);
  check('the map of the world is not worked out on arriving: it is read from the file made ahead of time (npm run bake:nav) — which is of this very world: made from nothing here, the map is the same, cell for cell',
    map.read && map.current && Object.keys(map.off).length === 0 && map.worked <= map.cells * 0.02 && map.tried <= map.cells * 0.02, JSON.stringify(map));
  // (the head count: said once — not climbing one by one as each of them is worked out; they are shown one after the other)
  const counts = rec.map((r) => r[1]), first = counts.findIndex((c) => c > 1), climbs = counts.slice(first + 1).filter((c, i) => c > counts[first + i]).length;
  check('they are all in the room at once: the head count is said in one go — it does not climb as they are worked out, one after the other, and shown',
    first >= 0 && Math.abs(counts[first] - now.count) <= 2 && climbs <= 2 && rec[first][2] <= 3 && rec.some((r) => r[2] > 0 && r[2] < now.list.length - 5),
    JSON.stringify({ counts: [...new Set(counts)], at: rec[first], shown: rec.filter((_, i) => i % Math.ceil(rec.length / 8) === 0).map((r) => [r[0], r[2]]) }));

  // ---- where each is, frame after frame for a while: somewhere one can be, and never thrown from one place to another
  const watched = await ada.page.evaluate(() => new Promise((resolve) => {
    const m = window.__mmf, w = m.world, col = w.collision, data = w.data, seen = new Map(), bad = [], t0 = performance.now(), tmp = {}, stacked = [];
    const seatNear = (p) => (w.seats || []).some((s) => !s.at && (s.x - p.x) ** 2 + (s.z - p.z) ** 2 + (s.y - p.y) ** 2 < 0.3);
    const kinds = { walk: 0, idle: 0, jump: 0, sit: 0, lie: 0, work: 0, cross: 0, swim: 0, wheel: 0, quad: 0, fly: 0, dive: 0 };
    // (within the world one may be in — or half a metre from it: between two points of a narrow stair the line is straight)
    const within = (x, z) => col.walkable(x, z) || col.walkable(x + 0.5, z) || col.walkable(x - 0.5, z) || col.walkable(x, z + 0.5) || col.walkable(x, z - 0.5);
    const g = w.games, tower = g.tower, pool = g.dive.pool, climb = g.start, nav = m.regulars.nav;
    let frames = 0;
    const tick = () => {
      frames++;
      const now = performance.now();
      for (const p of m.presence.peers.values()) {
        if (!p.regular || !p.visible) continue;
        const was = seen.get(p.id), quad = !!(p.flags & 64);
        let ok = [p.x, p.y, p.z, p.yaw].every(Number.isFinite), what = '';
        if (ok) {
          const water = data.waterAt(p.x, p.z), terrain = data.heightAt(p.x, p.z), ground = col.groundAt(p.x, p.z, p.y + 0.7);
          const atTower = Math.hypot(p.x - tower.x, p.z - tower.z) < 22 || Math.hypot(p.x - pool.x, p.z - pool.z) < 14, atClimb = Math.hypot(p.x - climb.x, p.z - climb.z) < 34;
          if (quad) { what = 'quad'; ok = p.anim === 5 && Math.abs(p.y - ground) < 3.2 && col.walkable(p.x, p.z); }
          else if (p.anim === 9) { what = 'dive'; ok = atTower; } // (head first, between a board of the tower and its pool)
          else if (p.anim === 4 && g.wing.inside(p.x, p.y, p.z)) { what = 'fly'; ok = true; } // (over the stage of the little theatre)
          else if (p.anim === 4) { what = 'swim'; ok = water > -500 && water - terrain > 0.9 && (Math.abs(p.y - (water - 1.05)) < 0.4 || (atTower && p.y < water)); } // (in the water up to the neck — a little higher on the last stroke before the feet touch)
          else if (p.anim === 5 && w.pier.rideSeats.some((s) => { s.at(tmp); return Math.hypot(tmp.x - p.x, tmp.y - p.y, tmp.z - p.z) < 2.5; })) { what = 'wheel'; ok = true; } // (in a car of the wheel, where its seat is — the wheel has turned a little since the robot was put there, a frame ago)
          else if (p.anim === 5 || p.anim === 6 || p.anim === 7) { what = p.anim === 5 ? 'sit' : p.anim === 6 ? 'lie' : 'work'; ok = seatNear(p); }
          else if (p.anim === 3) { what = 'jump'; ok = within(p.x, p.z) && (atClimb || atTower || (p.y > ground - 0.5 && p.y < ground + 1.5)); if (!ok) what += ` (ground ${ground.toFixed(1)}, within ${within(p.x, p.z)})`; } // (a hop as one runs: no higher than a jump — but for who falls from the stones, or steps off a board)
          else {
            // (on its feet: on the ground under it — to within a step on a stair, whose steps the robot goes up as a slope —, within the world, and not at the bottom of the water)
            const cell = nav.cell(p.x, p.z), stair = cell >= 0 && nav.road[cell] === 2;
            what = p.anim === 10 ? 'cross' : p.anim === 0 ? 'idle' : 'walk';
            ok = within(p.x, p.z) && (Math.abs(p.y - ground) < (stair ? 1.0 : 0.7) || atClimb) && !(water > -500 && water - terrain > 1.45 && ground < water - 0.5);
            if (!ok) what += ` (ground ${ground.toFixed(1)}, water ${water.toFixed(1)}, within ${within(p.x, p.z)}, stair ${stair})`;
          }
        }
        if (what && (frames % 20 === 0 || !was)) kinds[what]++;
        if (!ok && bad.length < 12) bad.push(`${p.name}: ${what || 'nowhere'} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)} (anim ${p.anim})`);
        if (was) {
          const dt = (now - was.t) / 1000, d = Math.hypot(p.x - was.x, p.z - was.z);
          // (a walker, a swimmer, a quad: no faster than it goes; sitting down, getting up, boarding, mounting, taking the stage: a few steps at once)
          const far = d - (quad || (was.flags & 64) ? 16 : 9) * dt;
          if (far > was.jump) { was.jump = far; was.where = `${was.x.toFixed(0)}, ${was.z.toFixed(0)} → ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`; }
          was.moved += d;
        }
        seen.set(p.id, { t: now, x: p.x, z: p.z, flags: p.flags, jump: was ? was.jump : 0, where: was ? was.where : '', moved: was ? was.moved : 0, name: p.name });
      }
      // (two of them sitting or lying at the very same spot: a bench, a towel — or a seat of the wheel)
      if (frames % 15 === 0) { const rest = [...m.presence.peers.values()].filter((p) => p.regular && p.visible && (p.anim === 5 || p.anim === 6 || p.anim === 7) && !(p.flags & 64)); for (let a = 0; a < rest.length; a++) for (let b = a + 1; b < rest.length; b++) if (Math.hypot(rest[a].x - rest[b].x, rest[a].y - rest[b].y, rest[a].z - rest[b].z) < 0.3 && stacked.length < 8 && !stacked.includes(`${rest[a].name} and ${rest[b].name}`)) stacked.push(`${rest[a].name} and ${rest[b].name}`); }
      if (now - t0 < 40000) requestAnimationFrame(tick);
      else {
        const where = {};
        for (const p of m.presence.peers.values()) if (p.regular && p.visible) { const d = [['arrival', -122, -60], ['valley path', -62, -10], ['plaza', 0, 4], ['boardwalk north', 22, -40], ['boardwalk south', 24, 40], ['pier', 61, 11], ['wheel', 110, 16], ['track', -50, -102], ['climb and tower', -4, 90], ['temple', -378, 37], ['secret cove', 178, 196], ['golden statue', 215, -300], ['falls', -290, 125], ['great pond', -165, 60]].map(([n, x, z]) => [n, Math.hypot(p.x - x, p.z - z)]).sort((a, b) => a[1] - b[1])[0]; const k = d[1] < 70 ? d[0] : 'elsewhere'; where[k] = (where[k] || 0) + 1; }
        resolve({ frames, bad, kinds, stacked, where, jumps: [...seen.values()].filter((s) => s.jump > 6).map((s) => `${s.name}: ${s.jump.toFixed(1)} m (${s.where})`), moved: [...seen.values()].filter((s) => s.moved > 3).length, n: seen.size });
      }
    };
    requestAnimationFrame(tick);
  }));
  check('no two of them rest on the same seat, nor ride in the same seat of the wheel', watched.stacked.length === 0, JSON.stringify(watched.stacked.slice(0, 5)));
  check('each is somewhere one can be: the ground or a deck, a seat, deep water, a car of the wheel, a quad on its track, the stage, the stones, the tower and its pool', watched.bad.length === 0 && watched.n >= 36, JSON.stringify(watched.bad.slice(0, 6)));
  check('nobody is thrown from one place to another (sitting down, boarding, mounting, taking the stage: a few steps at the most)', watched.jumps.length === 0, JSON.stringify(watched.jumps.slice(0, 8)));
  check('most of them move in forty seconds; the others rest', watched.moved >= watched.n * 0.4 && watched.moved < watched.n, JSON.stringify({ moved: watched.moved, of: watched.n, frames: watched.frames, kinds: watched.kinds }));
  console.log(`      (where they were: ${JSON.stringify(watched.where)}; doing: ${JSON.stringify(watched.kinds)})`);

  // ---- what the world offers them, what they do with their time, and what they wear
  const plans = await ada.page.evaluate(async () => {
    const m = window.__mmf, r = m.regulars, nav = r.nav, kinds = {}, each = new Map();
    const kindOf = (l) => (l.kind === 'stay' ? (l.anim === 0 && l.emotes?.some((e) => e[1] === 5) ? 'booth' : l.anim === 0 || l.anim === 10 ? 'stand' : 'rest') : l.kind === 'way' ? (l.mode.includes(9) ? 'dive' : l.mode.includes(4) ? 'swim' : l.mode.filter((a) => a === 3).length > 12 ? 'climb' : 'walk') : l.kind);
    for (const [key, ch] of r.chapters) { if (!ch) continue; const who = key.split(':')[0]; if (!each.has(who)) each.set(who, new Set()); for (const l of ch.legs) { const k = kindOf(l); kinds[k] = (kinds[k] || 0) + 1; each.get(who).add(k); } }
    // two of them, between the same two places: not the same way
    const a = nav.nearest(-121.8, -60, 12), b = nav.nearest(16, 6, 12), one = nav.route(a, b, r.cast[0].seed), two = nav.route(a, b, r.cast[1].seed), length = (cells) => cells.reduce((s, c, k) => s + (k ? Math.hypot(nav.px[c] - nav.px[cells[k - 1]], nav.pz[c] - nav.pz[cells[k - 1]]) : 0), 0);
    const shared = one && two ? one.filter((c) => two.includes(c)).length / Math.max(one.length, two.length) : 1;
    // a chapter of one of them, and the next: not the same places
    const it = [...r.here.values()][0], v = r._visit(it.who, m.worldClock() / 1000), c = Math.floor(v.since / 300);
    r._chapter(it.who, v.visit, c + 1); r._chapter(it.who, v.visit, c + 2);
    for (let k = 0; k < 600 && (r._chapter(it.who, v.visit, c + 1) === undefined || r._chapter(it.who, v.visit, c + 2) === undefined); k++) await new Promise((res) => setTimeout(res, 100));
    const stops = (ch) => (ch ? ch.legs.filter((l) => l.kind !== 'way').map((l) => `${Math.round(l.x)},${Math.round(l.z)}`) : []);
    const s1 = stops(r._chapter(it.who, v.visit, c + 1)), s2 = stops(r._chapter(it.who, v.visit, c + 2)), same = s1.filter((s) => s2.includes(s)).length;
    // (a chapter ends where the next begins)
    const end = (ch) => { const l = ch.legs.at(-1); return [l.x, l.z]; }, begin = (ch) => { const l = ch.legs[0]; return l.kind === 'way' ? [l.x[0], l.z[0]] : [l.x, l.z]; };
    const c1 = r._chapter(it.who, v.visit, c + 1), c2 = r._chapter(it.who, v.visit, c + 2), gap = c1 && c2 ? Math.hypot(end(c1)[0] - begin(c2)[0], end(c1)[1] - begin(c2)[1]) : 999;
    const cast = r.cast.map((q) => ({ i: q.i, name: q.name, color: q.color, kit: q.kit, hat: q.look.hat, size: q.look.size }));
    return { gone: nav.ways, made: r.made, lost: r.lost, lostWays: r.lostWays.slice(0, 12), offers: r.offers, kinds, fewest: Math.min(...[...each.values()].map((s) => s.size)), cast, cells: nav.N, reach: nav.reach.reduce((s, x) => s + x, 0), ways: { one: one ? Math.round(length(one)) : 0, two: two ? Math.round(length(two)) : 0, shared: +shared.toFixed(2) }, chapters: { s1, s2, same, gap: +gap.toFixed(1), T1: c1 ? Math.round(c1.legs.at(-1).t0 + c1.legs.at(-1).T) : 0 } };
  });
  check('nearly every chapter finds its way to where it must end', plans.made > 50 && plans.lost <= plans.made * 0.04, JSON.stringify({ made: plans.made, lost: plans.lost, ways: plans.lostWays }));
  console.log(`      (${plans.made} chapters worked out, ${plans.lost} of them without a way to their end; of their ways, ${plans.gone[0]} gone along as first laid, ${plans.gone[1]} cell by cell instead, ${plans.gone[2]} given up)`);
  console.log(`      (the map: ${plans.cells} cells, ${plans.reach} one can come to; what the world offers: ${JSON.stringify(plans.offers)}; what they do: ${JSON.stringify(plans.kinds)})`);
  const offers = plans.offers, paid = plans.cast.filter((c) => c.color >= 16 || c.kit || c.hat || c.size);
  check('the world offers them what to do: seats, the sea, the wheel, the quads, the booths, the stones of the climb, the tower, the theatre — and what there is to see: the temple, the secret cove, the golden statue, and more',
    offers.rest >= 40 && offers.view > 100 && offers.swim > 20 && offers.wheel === 1 && offers.quad === 1 && offers.booth >= 6 && offers.climb === 1 && offers.dive === 1 && offers.wing === 1 && ['temple', 'cove', 'statue'].every((n) => offers.visit.includes(n)) && offers.visit.length >= 8, JSON.stringify(offers));
  check('between them they walk, rest, swim, stop, see the sights and play — each does several things', ['walk', 'rest', 'swim', 'stand', 'booth'].every((k) => plans.kinds[k] > 0) && ['wheel', 'quad', 'climb', 'dive', 'fly'].filter((k) => plans.kinds[k] > 0).length >= 3 && plans.fewest >= 2,
    JSON.stringify({ kinds: plans.kinds, fewest: plans.fewest }));
  check('two of them do not go the same way between the same two places', plans.ways.one > 100 && plans.ways.two > 100 && plans.ways.shared < 0.85, JSON.stringify(plans.ways));
  check('a chapter is not the last one again — and ends where the next begins, after its five minutes', plans.chapters.s1.length > 0 && plans.chapters.same < Math.max(2, plans.chapters.s1.length) && plans.chapters.gap < 1.6 && Math.abs(plans.chapters.T1 - 300) <= 2, JSON.stringify(plans.chapters));
  check('one in ten of those who may come wears something paid for; the others a free colour and nothing else; names as visitors have, no two alike', paid.length >= 6 && paid.length <= 10 && paid.every((c) => c.i % 10 === 3) && plans.cast.some((c) => /^Visitor \d\d$/.test(c.name)) && plans.cast.some((c) => !/^Visitor/.test(c.name)) && plans.cast.every((c) => /^[\w ]{2,16}$/.test(c.name)) && new Set(plans.cast.map((c) => c.name)).size === plans.cast.length,
    JSON.stringify({ paid: paid.map((c) => c.i), of: plans.cast.length }));

  // ---- a visitor is told nothing of what they are
  const told = await ada.page.evaluate(async () => {
    document.querySelector('.players')?.click();
    await new Promise((r) => setTimeout(r, 500));
    const rows = [...document.querySelectorAll('.roster .who.visitor')];
    return { tags: document.querySelectorAll('.tag.is-bot').length, badges: [...document.querySelectorAll('.tag .badge')].map((b) => b.textContent), rows: rows.length, ranks: rows.filter((r) => r.querySelector('.rank')).length, title: document.querySelector('.roster h2')?.textContent || '', buttons: [...document.querySelectorAll('.roster .bots-list, .roster .bots-map')].filter((b) => !b.hidden).length };
  });
  await ada.shot('who-is-here-visitor.png');
  await ada.page.keyboard.press('Escape');
  const count1 = (await ada.regulars()).count;
  check('a visitor is told nothing: no badge over their names, no word in "Who is here", which lists them with everybody', told.tags === 0 && !told.badges.includes('Bot') && told.ranks === 0 && told.buttons === 0 && Math.abs(told.rows - count1) <= 2 && /\d+ visitors/.test(told.title), JSON.stringify({ ...told, badges: told.badges.length, count1 }));

  // ---- the tab looked at again after a quarter of an hour: who is there has changed, and every way is to be worked out anew
  await ada.record();
  await ada.page.evaluate(() => { const r = window.__mmf.regulars; r._clock = r.clock; r.clock = () => r._clock() + 14 * 60_000; });
  const backAt = Date.now();
  const back = await until(async () => { const r = await ada.regulars(); return Date.now() - backAt > 3000 && settled(r) ? r : null; }, 240000);
  const rec2 = await ada.recorded();
  await ada.page.evaluate(() => { const r = window.__mmf.regulars; r.clock = r._clock; });
  await until(async () => settled(await ada.regulars()), 120000);
  const counts2 = rec2.map((r) => r[1]), shown2 = rec2.map((r) => r[2]);
  check('the tab looked at again after a quarter of an hour: the head count is right at once — it neither falls nor climbs back one by one — while they come back into view, one after the other, where they are by then',
    !!back && Math.min(...counts2) >= back.count - 3 && Math.max(...counts2) <= back.count + 3 && Math.min(...shown2) < back.list.length / 2 && shown2[shown2.length - 1] >= back.drawn - 1,
    JSON.stringify({ counts: [...new Set(counts2)], now: back && back.count, shown: rec2.filter((_, i) => i % Math.ceil(rec2.length / 8) === 0).map((r) => [r[0], r[2]]) }));

  // ---- the administrator, beside her: shown which they are; the room still holds sixty; the same ones at the same places
  const bob = await visitor('Bob');
  await bob.enter(`#admin=${ADMIN_KEY}`);
  await bob.page.waitForFunction(() => window.__mmf.who.admin, null, { timeout: 30000 });
  await until(async () => settled(await bob.regulars()), 240000);
  const two = await until(async () => { const [a, b] = await Promise.all([ada.regulars(), bob.regulars()]); return a.humans === 2 && b.humans === 2 && a.list.length === b.list.length && settled(a) && settled(b) ? [a, b] : null; }, 60000);
  const [a2, b2] = two || [await ada.regulars(), await bob.regulars()];
  check('fewer of them as visitors come: two visitors, sixty in all at the most for each', !!two && a2.count <= 60 && b2.count <= 60 && a2.list.length <= 58 && a2.list.length >= 35, JSON.stringify({ ada: [a2.list.length, a2.count, a2.humans], bob: [b2.list.length, b2.count, b2.humans] }));
  // (asked of both pages one after the other: a tenth of a second apart, in which a quad goes a metre or two)
  const far = a2.list.map((p) => { const q = b2.list.find((o) => o.id === p.id); return q ? Math.hypot(p.x - q.x, p.z - q.z) - Math.abs(a2.at - b2.at) / 1000 * 16 : 999; });
  check('two visitors see the same ones, with the same names, at the same places', a2.list.every((p) => b2.list.some((q) => q.id === p.id && q.name === p.name)) && far.filter((d) => d > 2.5).length <= 2, JSON.stringify({ worst: Math.max(...far).toFixed(1), apart: Math.abs(a2.at - b2.at), off: far.filter((d) => d > 2.5).length }));
  const seen = await bob.page.evaluate(async () => {
    document.querySelector('.players')?.click();
    await new Promise((r) => setTimeout(r, 600));
    const rows = () => [...document.querySelectorAll('.roster .who.visitor')];
    const out = { n: [...window.__mmf.presence.peers.values()].filter((p) => p.regular).length, tags: document.querySelectorAll('.tag.is-bot').length, badges: [...document.querySelectorAll('.tag.is-bot .badge')].filter((b) => b.textContent === 'Bot').length, bots: rows().filter((r) => r.querySelector('.rank')?.textContent === 'bot').length, pill: document.querySelector('.players .count')?.textContent || '', buttons: [...document.querySelectorAll('.roster .bots-list, .roster .bots-map')].filter((b) => !b.hidden).map((b) => b.textContent) };
    // "Hide the bots from this list": the visitors alone; "…from the maps": kept by this browser, and the maps follow
    document.querySelector('.roster .bots-list').click();
    await new Promise((r) => setTimeout(r, 300));
    out.hidden = { rows: rows().length, bots: rows().filter((r) => r.querySelector('.rank')?.textContent === 'bot').length, title: document.querySelector('.roster h2')?.textContent || '', button: document.querySelector('.roster .bots-list').textContent, kept: localStorage.getItem('mmf.bots.list') };
    document.querySelector('.roster .bots-map').click();
    await new Promise((r) => setTimeout(r, 300));
    out.map = { button: document.querySelector('.roster .bots-map').textContent, kept: localStorage.getItem('mmf.bots.map') };
    return out;
  });
  await bob.shot('who-is-here-administrator.png');
  check('the administrator is shown which they are: a badge over each, "bot" in "Who is here", how many in the pill', seen.tags === seen.n && seen.badges === seen.n && seen.bots === seen.n && /\d+ visitors · \d+ bots/.test(seen.pill), JSON.stringify({ ...seen, hidden: 0, map: 0 }));
  check('…and may choose not to see them in that list — the two visitors alone — nor on the maps (kept by the browser)', seen.buttons.length === 2 && seen.hidden.rows === 2 && seen.hidden.bots === 0 && /2 visitors/.test(seen.hidden.title) && /^Show the \d+ bots in this list$/.test(seen.hidden.button) && seen.hidden.kept === '0' && seen.map.kept === '0' && seen.map.button === 'Show the bots on the maps', JSON.stringify({ buttons: seen.buttons, hidden: seen.hidden, map: seen.map }));
  // (the map of the administrator: the dots of the visitors alone — one, here: Ada)
  const dots = await bob.page.evaluate(async () => { const m = window.__mmf, all = m.avatars.everyone; await new Promise((r) => setTimeout(r, 300)); return { all: all.length, shown: all.filter((o) => !o.regular).length }; });
  await bob.page.evaluate(() => { document.querySelector('.roster .bots-list').click(); document.querySelector('.roster .bots-map').click(); });
  await bob.page.keyboard.press('Escape');
  check('(the maps then draw the visitors alone)', dots.all > 30 && dots.shown === 1, JSON.stringify(dots));
  const adaStill = await ada.page.evaluate(() => document.querySelectorAll('.tag.is-bot').length);
  check('…and the visitor beside him still is told nothing', adaStill === 0, String(adaStill));
  const room = await api('/api/presence?room=main');
  check('the server knows nothing of them: its room holds the two visitors', room?.players === 2, JSON.stringify(room));

  // ---- a wave near one of them is answered
  const waved = await ada.page.evaluate(async () => {
    const m = window.__mmf, heard = [];
    m.presence.on('emote', (e) => heard.push(e));
    const still = [...m.presence.peers.values()].find((p) => p.regular && p.visible && p.speed === 0 && (p.anim === 0 || p.anim === 5 || p.anim === 10) && !(p.flags & 64) && p.y < 9);
    if (!still) return { none: true };
    m.player.teleport(still.x + 1.5, still.z + 1.5, 0, still.y);
    m.regulars.greeted(m.player.pos.x, m.player.pos.y, m.player.pos.z);
    await new Promise((r) => setTimeout(r, 2500));
    return { id: still.id, heard: heard.filter((e) => e.id === still.id).map((e) => e.emote) };
  });
  check('a wave near one who stands or sits is waved back', !!waved.none || (waved.heard || []).includes(0), JSON.stringify(waved));

  // ---- a seat a visitor is on is the visitor's; a seat of the wheel holds one of them at a time
  const manners = await ada.page.evaluate(async () => {
    const m = window.__mmf, r = m.regulars, p = m.player, now = () => r.clock() / 1000, out = {};
    const home = [p.pos.x, p.pos.z, p.pos.y], back = () => { p.teleport(home[0], home[1], 0, home[2]); };
    let it = null;
    for (let k = 0; k < 120 && !it; k++) { it = [...r.here.values()].find((q) => q.leg && q.leg.kind === 'stay' && q.leg.back && !q.leg.shy && q.peer.anim !== 0); if (!it) await new Promise((res) => setTimeout(res, 500)); }
    if (it) {
      // the visitor sits where one of them is about to: it stands where it came to — and sits down once the seat is free
      const leg = it.leg, sat = it.peer.anim;
      p.teleport(leg.x, leg.z, 0, leg.y); p.pos.set(leg.x, leg.y, leg.z); // (on the seat itself, as who sits is — not pushed off it by what the seat is made of)
      it.leg = null; r._place(it, now());
      out.shy = !!leg.shy; out.stands = it.peer.anim === 0 && Math.hypot(it.peer.x - leg.back.x, it.peer.z - leg.back.z) < 0.05;
      back();
      it.leg = null; r._place(it, now());
      out.again = !leg.shy && it.peer.anim === sat;
    } else out.none = true;
    // two who come to the wheel at the same moment: not the same seat; and not a seat a visitor is in
    const seats = m.world.pier.rideSeats, mk = () => ({ kind: 'wheel', T: 130, ride: (Math.PI * 2) / 0.055, side: 0, seat: 0, car: -1, from: 0, on: 0 }), o = {};
    const A = { leg: mk() }, B = { leg: mk() }, C = { leg: mk() };
    r._board(A, A.leg, 0); r.here.set(-1, A);
    r._board(B, B.leg, 0); r.here.set(-2, B);
    r._board(C, C.leg, 0);
    const first = [C.leg.car, C.leg.seat];
    seats[first[0] * 2 + first[1]].at(o);
    p.teleport(o.x, o.z, 0, o.y); p.pos.y = o.y;
    r._board(C, C.leg, 0);
    r.here.delete(-1); r.here.delete(-2);
    back();
    out.wheel = { a: [A.leg.car, A.leg.seat], b: [B.leg.car, B.leg.seat], c: first, moved: [C.leg.car, C.leg.seat], seats: seats.length };
    return out;
  });
  check('a seat a visitor is on is left to the visitor: the regular stands by it — and sits down once it is free', !!manners.none || (manners.shy && manners.stands && manners.again), JSON.stringify(manners));
  const wh = manners.wheel, same = (a, b) => a[0] === b[0] && a[1] === b[1];
  check('a seat of the wheel holds one of them at a time — and never one a visitor is in', wh.a[0] >= 0 && wh.b[0] >= 0 && wh.c[0] >= 0 && wh.moved[0] >= 0 && !same(wh.a, wh.b) && !same(wh.a, wh.c) && !same(wh.b, wh.c) && !same(wh.c, wh.moved), JSON.stringify(wh));

  // ---- a device that draws the game light: fewer of them drawn — the same head count, the same ones at the same places
  const cy = await visitor('Cy', null);
  await cy.enter();
  const light = await until(async () => { const r = await cy.regulars(); return settled(r) ? r : null; }, 240000);
  const [a3, c3] = await Promise.all([ada.regulars(), cy.regulars()]);
  const cyShown = c3.list.filter((p) => p.visible), off3 = cyShown.filter((p) => { const q = a3.list.find((o) => o.id === p.id); return !q || !q.visible || Math.hypot(p.x - q.x, p.z - q.z) - Math.abs(a3.at - c3.at) / 1000 * 16 > 2.5; }).length;
  const shares = await cy.page.evaluate(() => { const m = window.__mmf, r = m.regulars, e = m.world.engine, tier = e.tier, at = (o) => { e.tier = { ...tier, ...o }; const s = r.share; e.tier = tier; return s; }; return { here: r.share, phone: at({ phone: true, quality: 2 }), light: at({ phone: false, quality: 0 }), balanced: at({ phone: false, quality: 1 }), full: at({ phone: false, quality: 2 }) }; });
  const pills = [await ada.pill(), await cy.pill()];
  check('a device that draws the game light draws fewer of them — half on the Light quality, two in five on a telephone, three in four on Balanced, all of them where the game is drawn in full —: the head count is the same for everybody, and those it draws are among the others\', at the same places',
    !!light && shares.here === 0.5 && shares.phone === 0.4 && shares.light === 0.5 && shares.balanced === 0.75 && shares.full === 1 && Math.abs(c3.count - a3.count) <= 1 && pills[0] === pills[1]
    && c3.drawn >= c3.list.length * 0.3 && c3.drawn <= c3.list.length * 0.7 && cyShown.length >= c3.drawn - 1 && cyShown.length <= c3.drawn && off3 <= 2,
    JSON.stringify({ shares, counts: [a3.count, c3.count], pills, drawn: c3.drawn, of: c3.list.length, shown: cyShown.length, off: off3 }));
  await cy.page.context().close();
  await until(async () => (await ada.regulars()).humans === 2, 20000);

  // ---- pictures to look at (the administrator's view: with their badges)
  for (const [file, x, y, z, yaw, pitch] of [['pier.png', 52, 12, 11, -95, -10], ['beach.png', 20, 9, -60, -150, -12], ['plaza.png', -22, 11, 6, -86, -14], ['arrival.png', -121, 6, -78, 180, -6], ['valley.png', -100, 40, -40, -110, -28]]) {
    await bob.page.evaluate(([x, y, z, yaw, pitch]) => window.__mmf.setCam(x, y, z, yaw, pitch), [x, y, z, yaw, pitch]);
    await sleep(2500);
    await bob.shot(file);
  }
  // …and those who play, looked at closely: a few of them are told to like nothing but the stones, the tower, the theatre
  await bob.page.evaluate(() => { const r = window.__mmf.regulars; r.cast.forEach((c, i) => { c.likes = [{ climb: 1 }, { dive: 1 }, { wing: 1 }, { visit: 1 }][i % 4]; }); r.chapters.clear(); r.jobs.length = 0; });
  await sleep(1500);
  await until(async () => settled(await bob.regulars()), 240000);
  await sleep(20000);
  for (const [file, x, y, z, yaw, pitch] of [['climb.png', 3, 13, 46, 176, 6], ['tower.png', -27, 22, 135, -27, 10], ['theatre.png', 1.3, 4, 4.1, 135, -2]]) {
    await bob.page.evaluate(([x, y, z, yaw, pitch]) => window.__mmf.setCam(x, y, z, yaw, pitch), [x, y, z, yaw, pitch]);
    for (let k = 0; k < 3; k++) { await sleep(2500); await bob.shot(file.replace('.png', `-${k + 1}.png`)); }
  }
  const played = await bob.page.evaluate(() => { const r = window.__mmf.regulars, kinds = {}; for (const ch of r.chapters.values()) if (ch) for (const l of ch.legs) { const k = l.kind === 'way' ? (l.mode.includes(9) ? 'dive' : l.mode.filter((a) => a === 3).length > 12 ? 'climb' : 'way') : l.kind; kinds[k] = (kinds[k] || 0) + 1; } return kinds; });
  check('told to, they hop up the stones, dive from the tower and fly in the theatre', played.climb > 0 && played.dive > 0 && played.fly > 0, JSON.stringify(played));
  await bob.page.evaluate(() => window.__mmf.setMode('walk', true));

  // ---- a room by address is for who was invited: none there
  await ada.enter('&room=friends');
  await sleep(8000);
  const own = await ada.regulars(), where = await ada.page.evaluate(() => window.__mmf.presence.room);
  check('none in a room by address', where === 'friends' && own.list.length === 0 && own.count === 1, JSON.stringify([where, own.list.length, own.count]));

  // ---- the switch off: gone at once
  await api('/api/release', { set: { regulars: false } });
  const gone = await until(async () => { const r = await bob.regulars(); return r.list.length === 0 ? r : null; }, 20000);
  check('the switch off, they are gone at once: the administrator is on his own', !!gone && gone.count === 1 && /on your own/i.test(await bob.pill()), JSON.stringify([gone?.count, await bob.pill()]));

  // ---- the world is added to — a dozen extras and the wall of the companions switched on, in the running game —: the
  // map is made again, read from the file but for what stands round what was added: still the one made from nothing
  const more = { sanctuary: true, dive: true, bar: true, crack: true, hive: true, spiral: true, walls: true, waves: true, under: true, ages: true, hollow: true, guide: true, plaqueWall: true };
  await api('/api/release', { set: { regulars: true, ...more } });
  const grown = await until(async () => { const got = await bob.page.evaluate(() => { const m = window.__mmf, r = m.regulars, ch = m.world.collision.changes(); return { boxes: ch.boxes.length, floors: ch.floors.length, current: !!r.nav && r.nav.stamp === ch.stamp && !r._again && r.nav.ready }; }); return got.boxes > 150 && got.floors >= 6 && got.current ? got : null; }, 240000);
  await sleep(3000);
  const map2 = await bob.map();
  console.log(`      (with ${map2.since.boxes} obstacles and ${map2.since.floors} floors more than the sealed world: ${map2.worked} cells and ${map2.tried} pairs worked out in the page, the rest read; made from nothing here: ${map2.ms} ms)`);
  check('the world added to while the game runs (a dozen extras, the wall of the companions): the map is made again — read from the file but round what was added, worked out there — and is still, cell for cell, the one made from nothing',
    !!grown && map2.read && map2.current && Object.keys(map2.off).length === 0 && map2.worked > 100 && map2.worked < map2.cells * 0.25 && map2.since.boxes > 150, JSON.stringify({ grown, ...map2 }));
  // …and with the sky open — another world, built with its villages on the mountains and their gate in the meadow
  await api('/api/release', { set: { sky: 'open' } });
  const eve = await visitor('Eve');
  await eve.enter();
  const sky = await until(async () => { const r = await eve.regulars(); return settled(r, 30) ? r : null; }, 300000);
  const map3 = await eve.map();
  console.log(`      (the sky open, the extras on: ${map3.since.boxes} obstacles and ${map3.since.floors} floors more than the sealed world — ${map3.worked} cells and ${map3.tried} pairs worked out in the page; made from nothing here: ${map3.ms} ms)`);
  check('…and in a world built with the sky open and the extras on: read from the same file, worked out round what that world has more — the same map as made from nothing; the regulars are there',
    !!sky && map3.read && map3.current && Object.keys(map3.off).length === 0 && map3.since.floors > map2.since.floors && map3.worked < map3.cells * 0.5, JSON.stringify({ sky: !!sky, ...map3 }));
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
