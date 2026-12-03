// Dev tool: makes the map of the regulars ahead of time — where one can stand in each cell of the world, and whether
// one gets from each to its neighbours (src/net/Regulars.js: Nav) — and writes it beside the maps of the world:
// public/assets/<world>/nav.bin. The page reads it instead of working it out at every arrival (most of a second).
//
// The map is of the world as it is delivered (what Collision.seal marks). It is made in a real browser, by the
// game's own code and collisions: the page of the game is opened without a server, the map is worked out from
// nothing, packed (packNav), deflated here, written — then read back by a second map, which must come out the same
// cell for cell, or nothing is kept.
//
// Run it again whenever the world changes — a place moved, a path, a rock, a game of the valley —: a file of another
// world is never used (its mark is no longer the world's: the page then works the map out as before), and
// `node tools/regulars-test.mjs` fails until it is made again.
// usage: node tools/bake-nav.mjs   (npm run bake:nav)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5290, strictPort: false, host: '127.0.0.1' } });
await server.listen();
const port = server.httpServer.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
let failed = '';
try {
  const page = await (await browser.newContext({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 1 })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/?q=low&shot=1&walk=1`);
  await page.waitForFunction(() => window.__mmf && window.__mmf.ready && window.__mmf.player, null, { timeout: 280000 });

  /** A map made in the page: from nothing (`file` false), or as a visitor's page makes it — read from the file. → what it holds, as text. */
  const make = (file) => page.evaluate(async (file) => {
    const m = window.__mmf, { Regulars, packNav, navUrl } = await import('/src/net/Regulars.js'), col = m.world.collision;
    const r = new Regulars({ world: m.world, presence: { peers: new Map() }, clock: () => Date.now() });
    if (!file) { r._file = null; r._got = true; } // (no file is asked for: everything is worked out)
    const t0 = performance.now();
    let work = 0;
    for (let n = 0; n < 200000 && !r.places; n++) { const a = performance.now(); r._work(50); work += performance.now() - a; if (!r.nav) await new Promise((res) => setTimeout(res, 50)); }
    if (!r.places) return { error: 'the map was not made' };
    const nav = r.nav, b64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
    // (everything a map is made of, as one number: two maps that are the same have the same)
    let sum = 0x811c9dc5;
    const mix = (v) => { sum ^= v | 0; sum = Math.imul(sum, 0x01000193); sum ^= sum >>> 13; };
    for (let i = 0; i < nav.N; i++) { mix(nav.type[i]); mix(Math.round(nav.hgt[i] * 1000)); mix(nav.to[i]); mix(nav.reach[i]); mix(Math.round(nav.px[i] * 1000)); mix(Math.round(nav.pz[i] * 1000)); mix(nav.deck[i]); mix(nav.road[i]); mix(nav.rail[i]); mix(nav.inside[i]); mix(nav.damp[i]); }
    const changes = col.changes();
    const out = { url: navUrl(), mark: col.sealed.mark, cells: nav.N, W: nav.W, H: nav.H, reach: nav.reach.reduce((s, x) => s + x, 0), sum: sum >>> 0, ms: Math.round(work), wall: Math.round(performance.now() - t0), read: !!nav.file, worked: nav.worked, tried: nav.tried,
      since: { boxes: changes.boxes.length, floors: changes.floors.length }, places: r.offers };
    if (!file) { const { head, body } = packNav(nav, col.sealed.mark); out.head = b64(head); out.body = b64(body); out.unknown = Array.from(body.subarray(nav.N * 3)).reduce((s, v) => { for (; v; v &= v - 1) s++; return s; }, 0); }
    return out;
  }, file);

  const made = await make(false);
  if (made.error) throw new Error(made.error);
  const head = Buffer.from(made.head, 'base64'), body = Buffer.from(made.body, 'base64'), packed = zlib.deflateRawSync(body, { level: 9 });
  const file = path.join(ROOT, 'public', made.url.replace(/^\//, '')), before = fs.existsSync(file) ? fs.readFileSync(file) : null;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([head, packed]));
  console.log(`the map: ${made.W} × ${made.H} cells (${made.cells}), ${made.reach} of them come to from the arrival — worked out in ${made.ms} ms (${made.worked} cells, ${made.tried} pairs tried by walking)`);
  if (made.since.boxes || made.since.floors) console.log(`  (the world of this page has ${made.since.boxes} obstacles and ${made.since.floors} floors more than the sealed one: ${made.unknown} cells round them are left for the page to work out)`);
  // read back, as a visitor's page does: the same map, cell for cell — or the file is not kept
  const again = await make(true);
  if (again.error || !again.read || again.sum !== made.sum) {
    if (before) fs.writeFileSync(file, before); else fs.rmSync(file, { force: true });
    throw new Error(`read back, the map is not the same (${JSON.stringify({ read: again.read, sum: [made.sum, again.sum], error: again.error })}): nothing was kept`);
  }
  console.log(`${path.relative(ROOT, file)}: ${(head.length + packed.length)} bytes (${body.length} before it is deflated) — read back by the page in ${again.ms} ms of work (${again.worked} cells and ${again.tried} pairs worked out there): the same map, cell for cell`);
  if (errors.length) console.log(`  (the page said: ${[...new Set(errors)].slice(0, 3).join(' | ')})`);
} catch (err) {
  failed = String(err?.message || err);
  console.error(`bake-nav: ${failed}`);
}
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
