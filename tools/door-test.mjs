// The door of the fair (src/main.js: door): what the owner's switches add to the world is fetched and built before
// anybody is let in, and the graphics card is given what it will be asked to draw — the first seconds of a visit
// are not the ones in which the fair is still being put up. Here, in the running game (a headless browser), the
// server's first answer switches seven extras on and their files are held back on the way:
//  · somebody who has been here stays behind the loading screen, which says what it waits for; the files let
//    go, the screen leaves with every one of those extras built, every material of the world given its program,
//    the pictures of what is in sight on the graphics card, and the sharpness the device started with — and what
//    those switches put in the world when they are on as a page opens is where it belongs (the panels of the lava
//    at the foot of the cone, the quay of the galleons, the stars of the map);
//  · a newcomer has the card to fill in meanwhile: its button, pressed before the fair is ready, waits and says so;
//  · files that never come keep nobody outside: the door opens by itself, and they are built when they arrive.
// Nothing here measures how fast the machine is: the files are held and let go by the test, frames are counted —
// and the time the door waits at most (twenty seconds for a visitor) is set far away, or to four seconds for the
// last case (?door=seconds, which only a development page or a build for the tools hears).
// usage: node tools/door-test.mjs [--q=low]
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stubOutside } from './lib/outside.mjs';
import { RELEASE } from '../src/app/config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };

const ON = ['lava', 'stones', 'golf', 'cars', 'fish', 'arena', 'galleons'];
const release = { ...RELEASE, ...Object.fromEntries(ON.map((k) => [k, true])) };

const { chromium } = createRequire(import.meta.url)('playwright');
const { createServer } = await import('vite');
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5251, strictPort: false, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const BASE = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const errors = [];

/**
 * A visitor's page: the server's first answer says what is on, and the files of those extras wait at `gate` (a
 * promise the test keeps when it lets them go). What the page was like at the moment the loading screen left is
 * noted there and then (window.__door).
 */
async function visit({ known, wait = 3600 }) {
  const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
  await stubOutside(context);
  let letGo; const gate = new Promise((r) => { letGo = r; });
  const held = new Set();
  await context.route('**/api/status', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, time: Date.now(), release }) }));
  await context.route(new RegExp(`/src/extras/(${ON.join('|')})\\.js`), async (route) => { held.add(/extras\/(\w+)\.js/.exec(route.request().url())[1]); await gate; await route.continue().catch(() => {}); });
  await context.addInitScript((known) => {
    try { localStorage.setItem('mmf.told', '1'); if (known) { localStorage.setItem('mmf.name', 'Ada'); localStorage.setItem('mmf.color', '2'); } } catch { /* no storage */ }
    const note = () => {
      const s = document.querySelector('.splash'), app = window.__mmf;
      if (!s || !s.classList.contains('done') || window.__door || !app || !app.engine) return;
      const r = app.engine.renderer, bare = new Set(), cold = new Set(), all = new Set();
      app.engine.scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) for (const m of [].concat(o.material || [])) { all.add(m); if (!r.properties.get(m).currentProgram) bare.add(m); } });
      app.engine.scene.traverseVisible((o) => { for (const m of [].concat(o.material || [])) for (const k in m) { const t = m[k]; if (t && t.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && t.image && t.image.complete !== false && t.version > 0 && !r.properties.get(t).__webglTexture) cold.add(t); } });
      window.__door = { built: Object.keys(app.extras || {}), open: app.doorOpen === true, materials: all.size, bare: bare.size, cold: cold.size, programs: r.info.programs.length, scale: app.engine.scale, detail: app.engine.detail, adaptive: app.engine.adaptive, frames: app.frames };
    };
    new MutationObserver(note).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] }); // (the document: its root element is not there yet when this is read)
  }, known);
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/api\/|404|Failed to load resource|WebSocket/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${BASE}/?q=${opt.q || 'low'}&door=${wait}${known ? '&back=1' : ''}`);
  const frames = (n) => page.evaluate((n) => new Promise((res) => { const app = window.__mmf, t = app.frames + n; const tick = () => (app.frames >= t ? res() : requestAnimationFrame(tick)); tick(); }), n);
  const state = () => page.evaluate(() => { const app = window.__mmf, s = document.querySelector('.splash'); return { done: s.classList.contains('done'), hud: document.querySelector('.hud').classList.contains('on'), hint: s.querySelector('.hint.load').textContent, input: app.input.enabled, built: Object.keys(app.extras || {}), open: app.doorOpen === true, scale: app.engine.scale, detail: app.engine.detail, adaptive: app.engine.adaptive, button: s.querySelector('.go').textContent, disabled: s.querySelector('.go').disabled, frames: app.frames }; });
  return { context, page, frames, state, held, letGo, door: () => page.evaluate(() => window.__door || null) };
}
const builtAll = (list) => ON.every((k) => list.includes(k)), builtNone = (list) => ON.every((k) => !list.includes(k));

try {
  // ---------------------------------------------------------------- somebody who has been here
  {
    const v = await visit({ known: true });
    await v.page.waitForFunction(() => /attractions/.test(document.querySelector('.splash .hint.load')?.textContent || '') && window.__mmf?.frames > 0, null, { timeout: 420000 });
    const start = await v.state();
    await v.frames(90); // (long enough for the engine to have judged the device by these frames, were it still judging)
    const shut = await v.state();
    check('somebody who has been here waits behind the loading screen while the files of what is switched on are on their way — it says what it waits for, and nobody is in', v.held.size === ON.length && !shut.done && !shut.hud && !shut.input && !shut.open && /attractions/.test(shut.hint) && builtNone(shut.built) && shut.frames - start.frames >= 90, { held: [...v.held].sort().join(), hint: shut.hint, built: shut.built.join() });
    check('the engine does not judge the device by the frames of a world being built: its sharpness is left alone', shut.adaptive === false && shut.scale === start.scale && shut.detail === start.detail, { scale: [start.scale, shut.scale], detail: [start.detail, shut.detail] });
    v.letGo();
    await v.page.waitForFunction(() => !!window.__door, null, { timeout: 300000 });
    const at = await v.door();
    check('the files let go, the loading screen leaves once every one of those extras is built', at.open && builtAll(at.built), at.built.sort().join());
    check('…with every material of the world given its program, and the pictures of what is in sight on the graphics card', at.materials > 200 && at.bare === 0 && at.cold === 0 && at.programs > 20, { materials: at.materials, without: at.bare, pictures: at.cold, programs: at.programs });
    check('…and with the sharpness the device started with', at.scale === start.scale && at.detail === start.detail, { scale: at.scale, detail: at.detail });
    await v.page.waitForFunction(() => window.__mmf.input.enabled, null, { timeout: 60000 });
    await v.frames(5);
    const inside = await v.state();
    check('they are in, as they were — and from there on the engine looks after the frames again', inside.done && inside.hud && inside.input && inside.adaptive === true, { adaptive: inside.adaptive });
    // ---- what stands where, with these switches on as the page opens (as online)
    const there = await v.page.evaluate(() => {
      const a = window.__mmf, lava = a.extras.lava, st = a.extras.stones, stand = a.world.games.stands?.lava, g = a.world.scene.getObjectByName('galleons');
      let boards = 0, arch = 0; g?.traverse((o) => { if (o.name === 'galleons-board') boards++; if (o.name === 'gate-board') arch++; });
      const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), shelf = [st.built.gate.x, st.built.gate.z];
      return { moved: !!st.moved, gates: lava.gates.length, pierArch: lava.pierArch.visible, gate: far([lava.gate.x, lava.gate.z], shelf), board: stand ? far([stand.board.mesh.position.x, stand.board.mesh.position.z], shelf) : -1, roll: stand?.roll ? far([stand.roll.at.x, stand.roll.at.z], shelf) : -1, level: stand?.roll ? stand.roll.at.y - st.built.gate.y : 9, stars: (a.hud.attractions || []).map((q) => q.id), star: (a.hud.attractions || []).filter((q) => q.id === 'lava').map((q) => far([q.x, q.z], shelf))[0], quay: { boards, arch } };
    });
    check('the volcano and the stepping stones on as the page opens, the game is asked for at the foot of the cone and there only: its arch on the pier is gone, its board and the board of its sponsors stand on the shelf beside the arch that is there, and its star on the map is there too',
      there.moved && there.gates === 1 && there.pierArch === false && there.gate < 0.01 && there.board > 2 && there.board < 6 && there.roll > 2 && there.roll < 6 && Math.abs(there.level) < 0.02 && there.star < 0.01, { gates: there.gates, board: +there.board.toFixed(1), sponsors: +there.roll.toFixed(1) });
    check('the galleons have their quay on the pier — an arch, a board for each of the four ships —, and the map a star for the golf, the arena and the galleons', there.quay.arch === 1 && there.quay.boards === 4 && ['golf', 'arena', 'galleons', 'lava', 'cars'].every((id) => there.stars.includes(id)), there.stars.join());
    await v.context.close();
  }

  // ---------------------------------------------------------------- a newcomer
  {
    const v = await visit({ known: false });
    await v.page.waitForSelector('.card.ready', { timeout: 420000 });
    await v.page.mouse.click(5, 5); // (the story told as the page opens is cut short)
    await v.page.fill('#mmf-name', 'Grace', { timeout: 180000 });
    const before = await v.state();
    check('a newcomer has the card to fill in while the files are on their way', v.held.size === ON.length && !before.done && builtNone(before.built), { built: before.built.join() });
    await v.page.click('.go', { timeout: 180000 });
    await v.page.waitForFunction(() => document.querySelector('.splash .go').disabled, null, { timeout: 60000 });
    await v.frames(20);
    const pressed = await v.state();
    check('its button, pressed before the fair is ready, waits — and says so', !pressed.done && !pressed.hud && !pressed.input && pressed.disabled && /Opening/.test(pressed.button), pressed.button);
    await v.page.click('.go', { force: true }).catch(() => {}); // (pressed again: once is enough)
    v.letGo();
    await v.page.waitForFunction(() => !!window.__door, null, { timeout: 300000 });
    const at = await v.door();
    await v.page.waitForFunction(() => window.__mmf.input.enabled, null, { timeout: 60000 });
    const name = await v.page.evaluate(() => localStorage.getItem('mmf.name'));
    check('the files let go, they are in with everything built and ready, under the name they gave', at.open && builtAll(at.built) && at.bare === 0 && at.cold === 0 && name === 'Grace', { built: at.built.length, without: at.bare, pictures: at.cold, name });
    await v.context.close();
  }

  // ---------------------------------------------------------------- files that never come
  {
    const v = await visit({ known: true, wait: 4 });
    await v.page.waitForFunction(() => !!window.__door, null, { timeout: 480000 });
    const at = await v.door();
    await v.page.waitForFunction(() => window.__mmf.input.enabled, null, { timeout: 60000 });
    const inside = await v.state();
    check('files that never come keep nobody outside: the door opens by itself, on the game as it stands', at.open && builtNone(at.built) && inside.done && inside.input && inside.adaptive === true, { built: at.built.join() });
    v.letGo();
    await v.page.waitForFunction((ids) => ids.every((k) => window.__mmf.extras?.[k]), ON, { timeout: 300000 });
    await v.frames(5);
    check('…and what was missing is built when it arrives, as it used to be', builtAll((await v.state()).built));
    await v.context.close();
  }
  check('nothing complained', errors.length === 0, errors.slice(0, 4).join(' | '));
} catch (err) {
  check('the test ran to its end', false, `${String(err && err.stack ? err.stack : err).slice(0, 600)}${errors.length ? ` — the page said: ${errors.slice(0, 4).join(' | ')}` : ''}`);
} finally {
  await browser.close();
  await server.close();
}
const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} checks passed`);
process.exit(passed === results.length ? 0 : 1);
