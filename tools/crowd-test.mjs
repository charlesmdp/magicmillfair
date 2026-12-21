// Dev tool: the preview of a fair gone viral (?crowd=100, src/app/crowd.js), from end to end, in the real game. Builds
// the site, starts the Node server with an administrator's key and the test keys of Stripe (a stand-in for it: the shop
// sells there), fills two places for real, then: a visitor with ?crowd=100 sees the fair as it is; the administrator
// sees a hundred imaginary sponsors on every place — the banner, the gondolas, the beach huts, the villages, the wall of
// thanks, its list —, can buy, fill in or count nothing, keeps them when the shop is asked again, writes nothing on the
// server; the same address without ?crowd shows the fair as it is again; the page /sponsors?preview=100 says it is a
// preview. Pictures in tools/preview/crowd-*.png.
// usage: node tools/crowd-test.mjs [--q=low]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools/preview');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const PORT = 8797, STRIPE_PORT = 8798, BASE = `http://127.0.0.1:${PORT}`;
const ADMIN_KEY = 'crowd-test-admin-key', STORE = path.join(OUT, 'crowd-test-store.json');

const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : ` — ${detail}`}`); };

// a stand-in for Stripe: the shop is open (test mode), and every payment page asked for is counted — none should be
const asked = [];
const stripe = http.createServer((req, res) => {
  req.resume();
  req.on('end', () => {
    if (req.method === 'POST' && req.url === '/v1/checkout/sessions') asked.push(req.url);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ id: `cs_test_${asked.length}`, url: `https://checkout.stripe.test/pay/${asked.length}` }));
  });
});
await new Promise((resolve) => stripe.listen(STRIPE_PORT, '127.0.0.1', resolve));

fs.mkdirSync(OUT, { recursive: true });
await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } }); // (__TEST__: the game leaves window.__mmf on the page)
fs.rmSync(STORE, { force: true });
const server = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], {
  env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ADMIN_KEY, STRIPE_SECRET_KEY: 'sk_test_crowdtest', STRIPE_WEBHOOK_SECRET: 'whsec_crowdtest', STRIPE_API: `http://127.0.0.1:${STRIPE_PORT}`, SCORES_FILE: STORE },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
for (let i = 0; i < 300; i++) { try { if ((await fetch(`${BASE}/healthz`)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 100)); }
const api = async (target, { method = 'GET', body } = {}) => { const res = await fetch(`${BASE}${target}`, { method, headers: { authorization: `Bearer ${ADMIN_KEY}`, ...(body && { 'content-type': 'application/json' }) }, ...(body && { body: JSON.stringify(body) }) }); return res.json().catch(() => null); };

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const logs = [];
try {
  // two places filled for real: what the fair shows as it is (and what the preview must neither show nor change)
  await api('/api/release', { method: 'POST', body: { set: { sky: 'open' } } });
  await api('/api/sponsors', { method: 'POST', body: { slot: 'gondola:3', set: { title: 'Real Gondola Ltd', subtitle: 'filled in for real', url: 'https://real.example/' } } });
  await api('/api/sponsors', { method: 'POST', body: { slot: 'hut:4', set: { title: 'Real Hut Ltd', subtitle: '', url: '' } } });

  const context = await browser.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 });
  await context.route('https://checkout.stripe.test/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>pay</title>the payment page' }));
  await stubOutside(context);
  const popups = [];
  const page = await context.newPage();
  context.on('page', (p) => popups.push(p.url())); // (any tab opened from now on: the page of the game itself is not one)
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) logs.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => logs.push(e.message));
  const enter = async (query = '') => {
    await page.goto(`${BASE}/?q=${opt.q || 'low'}${query}`);
    await page.waitForFunction(() => document.querySelector('.card.ready') || (window.__mmf && window.__mmf.ready && document.querySelector('.splash.done')), null, { timeout: 240000 });
    if (await page.evaluate(() => !document.querySelector('.splash.done'))) await page.click('.go');
    await page.waitForFunction(() => window.__mmf && window.__mmf.ready && window.__mmf.player && window.__mmf.shop, null, { timeout: 60000 });
  };
  const frames = (n) => page.evaluate((n) => { const app = window.__mmf; const target = app.frames + n; return new Promise((res) => { const tick = () => (app.frames >= target ? res() : requestAnimationFrame(tick)); tick(); }); }, n);
  const prompts = () => page.evaluate(() => [...document.querySelectorAll('.prompt.on span')].map((e) => e.textContent));
  const shot = (name, pg = page) => pg.screenshot({ path: path.join(OUT, `crowd-${name}.png`) });
  const look = (from, at) => page.evaluate(([f, a]) => { const m = window.__mmf, dx = a[0] - f[0], dy = a[1] - f[1], dz = a[2] - f[2]; m.setCam(f[0], f[1], f[2], (Math.atan2(-dx, -dz) * 180) / Math.PI, (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI); }, [from, at]);
  /** What the page shows of the places and the preview. */
  const state = () => page.evaluate(() => {
    const m = window.__mmf, b = document.querySelector('.preview-on'), wall = m.world.games.thanks.shown, pier = m.world.pier;
    return {
      preview: m.shop.preview ? m.shop.preview.n : 0, open: m.shop.open, mode: m.shop.mode, banner: b && !b.hidden ? b.querySelector('.what').textContent : '', leave: b?.querySelector('.leave')?.getAttribute('href') || '',
      g3: m.shop.slots['gondola:3']?.title || '', h4: m.shop.slots['hut:4']?.title || '', gondolas: Array.from({ length: pier.gondolas }, (_, i) => pier.gondolaShown(i + 1)).filter(Boolean).length,
      huts: Array.from({ length: pier.huts }, (_, i) => pier.hutShown(i + 1)).filter(Boolean).length, held: m.sky.villages.filter((v) => v.held).length, villages: m.sky.villages.length, demo: m.sky.find('orka')?.name || '',
      // (the wall turns its pages every twelve seconds: on a slow machine its first face may be gone when one looks — the first of its whole list is read)
      wall: wall && { rows: wall.rows.length, pages: wall.pages, first: m.world.games.thanks.list?.[0]?.name || '' },
    };
  });

  // ---- a visitor, with ?crowd=100: nothing of it — the fair as it is, and a word that it is the administrator's
  await enter('&crowd=100&sky=1');
  await page.waitForFunction(() => /administrator alone/.test(document.querySelector('.pill.note')?.textContent || ''), null, { timeout: 30000 }).catch(() => {});
  const visitor = { ...(await state()), note: await page.evaluate(() => document.querySelector('.pill.note')?.textContent || '') };
  check('a visitor whose address asks for the preview (?crowd=100) sees the fair as it is — the real sponsors, no banner — and is told the preview is the administrator\'s alone',
    visitor.preview === 0 && !visitor.banner && visitor.g3 === 'Real Gondola Ltd' && visitor.h4 === 'Real Hut Ltd' && visitor.open === true && /to the administrator alone/.test(visitor.note), JSON.stringify(visitor));

  // ---- the administrator: the key in this browser — the preview comes at once
  await page.evaluate((key) => window.__mmf.adminKey(key), ADMIN_KEY);
  await page.waitForFunction(() => window.__mmf.shop.preview && window.__mmf.world.games.thanks.shown?.rows.length >= 28 && window.__mmf.world.pier.gondolaShown(24), null, { timeout: 60000 });
  await frames(10);
  const on = await state();
  check('the administrator, with ?crowd=100: a banner says "Preview: 100 imaginary sponsors, in this browser only — nothing is sold here", and leads back to the same address without ?crowd',
    on.preview === 100 && on.banner === 'Preview: 100 imaginary sponsors, in this browser only — nothing is sold here' && /^\/\?q=\w+&sky=1$/.test(on.leave), JSON.stringify(on));
  check('every place is held by an imaginary sponsor — the 24 gondolas, the 26 beach huts (the real ones hidden meanwhile), every sky village for sale (49; the demonstration stays as it is) — and the wall of thanks lists the hundred, the most generous first, 28 a face, on four faces',
    on.gondolas === 24 && on.huts === 26 && on.g3 && on.g3 !== 'Real Gondola Ltd' && on.h4 !== 'Real Hut Ltd' && on.held === on.villages - 1 && on.villages === 50 && on.demo === 'orka.chat'
    && on.wall?.rows === 28 && on.wall.pages === 4 && on.wall.first, JSON.stringify(on));
  await shot('banner');
  // (the wall, from the meadow in front of it)
  const wallAt = await page.evaluate(() => { const w = window.__mmf.world.games.thanks, f = w.face, c = w.points.reduce((s, p) => [s[0] + p[0] / 9, s[1] + p[1] / 9, s[2] + p[2] / 9], [0, 0, 0]); return { c, nx: Math.sin(f.yaw), nz: Math.cos(f.yaw) }; });
  await look([wallAt.c[0] + wallAt.nx * 19, wallAt.c[1] + 0.5, wallAt.c[2] + wallAt.nz * 19], wallAt.c);
  await frames(40);
  await shot('game-wall');
  // (the wheel, a gondola, the beach huts, a village at its sign)
  const g7 = await page.evaluate(() => window.__mmf.world.pier.gondolaView(7));
  await look(g7.from, g7.at); await frames(30); await shot('game-gondola');
  const hut = await page.evaluate(() => window.__mmf.world.pier.hutView(6));
  if (hut) { await look(hut.from, hut.at); await frames(30); await shot('game-hut'); }
  const v = await page.evaluate(() => { const m = window.__mmf, v = m.sky.villages.find((q) => q.held && q.y > 60) || m.sky.villages.find((q) => q.held); return { id: v.id, name: v.name, motto: v.motto, url: v.url, sign: v.sign, yaw: v.yaw, y: v.y, logo: !!v.own && !!v.held }; });
  await look([v.sign[0] + Math.sin(v.yaw) * 6, v.y + 2.6, v.sign[1] + Math.cos(v.yaw) * 6], [v.sign[0], v.y + 1.5, v.sign[1]]); await frames(40); await shot('game-village');
  const imagined = await page.evaluate((id) => window.__mmf.shop.preview.slots[`village:${id}`] || null, v.id);
  check('a sky village wears its imaginary sponsor — its name on the sign and on the map, its line, its site', !!imagined && v.name === imagined.title && v.motto === imagined.subtitle && (v.url || '') === (imagined.url || ''), JSON.stringify({ v, imagined }));
  // (a booth of the pier: its board and the panel over it, an imaginary sponsor on it)
  const booth = await page.evaluate(() => { const q = window.__mmf.world.games.booths.list.find((k) => k.id === 'mole'); return q && { x: q.x, y: q.y, z: q.z, yaw: q.yaw, side: q.side }; });
  if (booth) {
    const fx = Math.sin(booth.yaw), fz = Math.cos(booth.yaw), sx = Math.cos(booth.yaw), sz = -Math.sin(booth.yaw), [out, side, up] = Math.abs(booth.side) < 10 ? [5.5, 2.7, 2.5] : [9.5, 3.2, 2.6];
    await look([booth.x + fx * out + sx * side, booth.y + up, booth.z + fz * out + sz * side], [booth.x - fx * 0.8, booth.y + 1.9, booth.z - fz * 0.8]); await frames(30); await shot('game-panel');
  }

  // ---- nothing can be bought, filled in, approved or counted
  await page.evaluate(() => window.__mmf.setMode('walk', true));
  const climb = await page.evaluate(() => { const s = window.__mmf.world.sponsorSlots.find((q) => q.id === 'board:sky'); window.__mmf.player.teleport(s.x, s.z, 0); return s.id; });
  await frames(12);
  const atBoard = await prompts();
  const tries = await page.evaluate(async () => {
    const m = window.__mmf, s = m.shop;
    return { hat: await s.buy('hat:crown'), bid: await s.buy('board:sky', 500), gondola: await s.buy('gondola:3', 0, true), fill: await s.fill('gondola:3', { title: 'Mine now' }), set: await s.set('gondola:3', { title: 'Mine now' }, 'key'), decide: await s.decide('plaque:1', true, 'key'), all: await s.all('key'), portal: await s.portal('room') };
  });
  // (a sponsor's site opened from the game: it leads nowhere — a word says so —, and is counted here only)
  // (a gondola whose imaginary sponsor has a site: one in nine has none)
  const car = await page.evaluate(() => { const s = window.__mmf.shop.slots; return Array.from({ length: 24 }, (_, i) => `gondola:${i + 1}`).find((id) => s[id]?.url) || ''; });
  const before = await page.evaluate((id) => window.__mmf.shop.slots[id].clicks || 0, car);
  await page.evaluate((id) => { const m = window.__mmf, s = m.shop.slots[id]; m.visitSponsor(id, s.url); }, car);
  await page.waitForTimeout(600);
  const visited = await page.evaluate((id) => ({ note: document.querySelector('.pill.note')?.textContent || '', clicks: window.__mmf.shop.slots[id].clicks || 0 }), car);
  check('nothing can be bought, filled in or approved meanwhile: the shop is shut (the server sells, in test mode), its board offers no bid and no "fill in", and every way to pay or to write says it is a preview — no payment page is asked of Stripe',
    on.open === false && on.mode === 'test' && !atBoard.some((t) => /Sponsor|Outbid|Fill|Buy/.test(t)) && [tries.hat, tries.bid, tries.gondola, tries.fill, tries.set, tries.portal].every((t) => /This is a preview/.test(t || '')) && tries.decide === false && Object.keys(tries.all || { x: 1 }).length === 0 && asked.length === 0,
    JSON.stringify({ climb, atBoard, tries, asked: asked.length }));
  check('a sponsor\'s site opened in the preview leads nowhere — no tab opens, a word says the sponsor is imaginary — and its click is counted in this browser only',
    !!car && popups.length === 0 && /would open in a new tab now/.test(visited.note) && /imaginary/.test(visited.note) && visited.clicks === before + 1, JSON.stringify({ car, popups, visited, before }));
  // (the window of the villages, the Trading Post and the list at the foot of the wall: full)
  await page.evaluate(() => { const m = window.__mmf, g = m.sky.gate; m.player.teleport(g.x + 2, g.z + 2, 0); });
  await frames(6);
  await page.evaluate(() => window.__mmf.chooseVillage());
  await page.waitForSelector('.trading.villages.on', { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const vw = await page.evaluate(() => ({ lead: document.querySelector('.trading.villages.on .tp-lead')?.textContent || '', sold: [...document.querySelectorAll('.trading.villages.on .vl-mark img')].length }));
  await shot('game-villages-window');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__mmf.openTrading());
  await page.waitForSelector('.trading.on:not(.villages) .tp-car canvas', { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(4000);
  const tp = await page.evaluate(() => { const t = document.querySelector('.trading.on:not(.villages)'); return { lead: t?.querySelector('.tp-lead')?.textContent || '', cars: t?.querySelectorAll('.tp-car').length || 0, logos: t?.querySelectorAll('.tp-logo').length || 0 }; });
  await shot('game-trading-post');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__mmf.openThanks());
  await page.waitForSelector('.chooser.on .list.thanks .sp', { timeout: 20000 });
  await page.waitForFunction(() => [...document.querySelectorAll('.chooser .list.thanks .mark img')].slice(0, 12).every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 20000 }).catch(() => {});
  await shot('game-thanks-list');
  // (a picture far down a list is only fetched once the list is scrolled to it: every row is brought into view in turn)
  await page.evaluate(async () => { for (const row of document.querySelectorAll('.chooser .list.thanks .sp')) { row.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 25)); } });
  await page.waitForFunction(() => [...document.querySelectorAll('.chooser .list.thanks .mark img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 30000 }).catch(() => {});
  const list = await page.evaluate(() => ({ rows: document.querySelectorAll('.chooser .list.thanks .sp').length, pictures: [...document.querySelectorAll('.chooser .list.thanks .mark img')].filter((i) => i.complete && i.naturalWidth > 0).length }));
  await page.keyboard.press('Escape');
  check('the window of the villages and the Trading Post say it is a preview — the villages with their imaginary logos; the Trading Post shows every gondola held, with its logo; the list at the foot of the wall has the hundred, their logos drawn in this browser',
    /^Preview: 100 imaginary sponsors/.test(vw.lead) && vw.sold >= 40 && /^Preview: 100 imaginary sponsors/.test(tp.lead) && tp.cars === 24 && tp.logos >= 20 && list.rows === 100 && list.pictures >= 80, JSON.stringify({ vw, tp, list }));

  // ---- the shop asked again keeps them; and nothing was written on the server
  await api('/api/sponsors', { method: 'POST', body: { slot: 'gondola:5', set: { title: 'Real Five Ltd', subtitle: '', url: '' } } }); // (every page is told: it asks the shop again)
  await page.evaluate(() => window.__mmf.refreshShop());
  await page.waitForTimeout(12000); // (the pages ask again a few seconds apart from each other)
  const kept = await state(), g5 = await page.evaluate(() => window.__mmf.shop.slots['gondola:5']?.title || '');
  const book = await api('/api/sponsors'), villages = await (await fetch(`${BASE}/api/villages`)).json();
  await page.evaluate((v) => window.__mmf.goVillage(window.__mmf.sky.find(v)), v.id); // (arriving in a village is not counted in the preview either)
  await page.waitForTimeout(1500);
  const after = await (await fetch(`${BASE}/api/villages`)).json();
  check('the shop asked again — by the page itself, or because the server changed something — keeps the imaginary sponsors; nothing of the preview reached the server: its places are the three filled for real, no click counted, no visit, no payment page',
    kept.preview === 100 && kept.g3 === on.g3 && g5 && g5 !== 'Real Five Ltd' && Object.keys(book?.slots || {}).sort().join() === 'gondola:3,gondola:5,hut:4' && (book.slots['gondola:3'].clicks || 0) === 0
    && (after.visits?.[v.id] || 0) === (villages.visits?.[v.id] || 0) && asked.length === 0,
    JSON.stringify({ kept, g5, slots: Object.keys(book?.slots || {}), clicks: book?.slots?.['gondola:3']?.clicks, visits: [villages.visits?.[v.id], after.visits?.[v.id]] }));

  // ---- the same address without ?crowd: the fair as it is (the key is still in this browser)
  await enter('&sky=1');
  await page.waitForFunction(() => window.__mmf.who?.admin === true || window.__mmf.shop.everything === true, null, { timeout: 30000 }).catch(() => {});
  await page.waitForFunction(() => (window.__mmf.shop.slots['gondola:3']?.title || '') === 'Real Gondola Ltd', null, { timeout: 30000 }).catch(() => {});
  const off = await state();
  check('the same address without ?crowd shows the fair as it is again — the administrator\'s own browser included: no banner, the real sponsors, the shop open',
    off.preview === 0 && !off.banner && off.g3 === 'Real Gondola Ltd' && off.h4 === 'Real Hut Ltd' && off.open === true && off.gondolas === 2, JSON.stringify(off));

  // ---- the page of the sponsors with the same hundred, on a computer and on a phone
  const top = on.wall?.first || '';
  await page.goto(`${BASE}/sponsors?preview=100`);
  const pageSays = await page.evaluate(() => ({ banner: document.querySelector('.preview')?.textContent || '', rows: document.querySelectorAll('.list li').length, svgs: document.querySelectorAll('.list .mark svg').length, first: document.querySelector('.list li .name')?.textContent || '', robots: document.querySelector('meta[name="robots"]')?.content || '', links: [...document.querySelectorAll('.list a.name')].map((a) => new URL(a.href).hostname) }));
  await shot('page-desktop');
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const small = await phone.newPage();
  await small.goto(`${BASE}/sponsors?preview=100`);
  const fits = await small.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  await shot('page-phone', small);
  await phone.close();
  check('the page /sponsors?preview=100 shows the same hundred, the same one first, their logos drawn in it; it says it is a preview, asks search engines to leave it alone, links nowhere real, and fits a phone',
    /Preview/.test(pageSays.banner) && /100 imaginary sponsors/.test(pageSays.banner) && pageSays.rows === 100 && pageSays.svgs >= 85 && pageSays.first === top && pageSays.robots === 'noindex, nofollow' && pageSays.links.every((h) => h.endsWith('.invalid')) && fits,
    JSON.stringify({ ...pageSays, links: pageSays.links.length, top, fits }));
  check('no error in the page', logs.length === 0, logs.join(' | '));
} catch (err) {
  check('the test ran to its end', false, String(err && err.stack ? err.stack : err).slice(0, 600));
} finally {
  await browser.close();
  server.kill();
  stripe.close();
}
if (/error|exception/i.test(serverLog)) check('the server logged no error', false, serverLog.slice(0, 400));
const failed = results.filter((ok) => !ok).length;
console.log(failed ? `\ncrowd test FAILED (${failed} of ${results.length})` : `\ncrowd test passed (${results.length} checks)`);
process.exit(failed ? 1 : 0);
