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
