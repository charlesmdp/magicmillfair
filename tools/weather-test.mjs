// Dev tool: "The weather where you are" (src/weather/, server/weather.js) in the real game. Builds the site, starts
// the Node server beside a stand-in for MET Norway — heavy rain, a west wind, 9 °C, for a made-up place — and looks:
//   · as the fair is delivered: the settings offer nothing, and a visitor's page fetches nothing of the weather —
//     neither its code nor /api/weather —; none of its code is in what every visitor downloads;
//   · no weather to be had (the server cannot say): told once in plain words — with what went wrong, for the
//     administrator —, and the fair keeps its afternoon;
//   · the administrator is offered it before it is released: switching it on fetches the code then, and only then;
//     the server is asked with their key, MET by the server — once, for the place rounded, saying who asks — and
//     it rains in the valley: the light dims, the haze thickens, drops fall and are heard, the settings say what
//     was found;
//   · told to (force), the hours and the skies: noon under a clear sky is the fair's own afternoon, nearly; the
//     night is dark and its stars are out; snow falls in flakes and whitens the far ground; a storm strikes; fog
//     fills the valley; the wind bends the trees more as it blows harder;
//   · switched off, the afternoon comes back by itself, exactly as it was — the light and where it comes from, the
//     haze, the sky, the wind, the ground, the water — and nothing of the weather is left in the scene or the frame;
//   · released, it is a thing of the Game Pass: every visitor is shown the setting, marked so for who does not hold
//     the pass, its switch off; pressed without the pass, the pass is shown (a card of its own) and nothing is
//     fetched — the server would not answer that browser; the pass given, the setting is hers: switched on, the
//     server answers her browser; it remembers the choice at the next visit; the owner's switch off takes it back.
// Screenshots: tools/preview/weather/*.png
// usage: node tools/weather-test.mjs [--q=low]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools/preview/weather');
fs.mkdirSync(OUT, { recursive: true });
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const PORT = 9060 + Math.floor(Math.random() * 30), MET_PORT = PORT + 40, BASE = `http://127.0.0.1:${PORT}`;
const ADMIN_KEY = 'weather-test-admin-key';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mmf-weather-test-')), STORE = path.join(TMP, 'store.json');

const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? ` — ${detail}` : ''}`); };
const until = async (fn, ms = 30000) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) return null; await new Promise((r) => setTimeout(r, 250)); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// ---- the stand-in for MET Norway: the same weather for every hour, and a note of who asked what
const met = { asked: [], symbol: 'heavyrain', rain: 4.2, wind: 6.5, from: 270, cloud: 100, temp: 9.4 };
const stand = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://met.test');
  met.asked.push({ path: u.pathname, lat: u.searchParams.get('lat'), lon: u.searchParams.get('lon'), agent: req.headers['user-agent'] || '' });
  const t0 = Math.floor(Date.now() / 3600_000) * 3600_000, iso = (t) => new Date(t).toISOString().replace('.000Z', 'Z');
  const hour = (i) => ({ time: iso(t0 + i * 3600_000), data: { instant: { details: { air_temperature: met.temp, cloud_area_fraction: met.cloud, wind_from_direction: met.from, wind_speed: met.wind } }, next_1_hours: { summary: { symbol_code: met.symbol }, details: { precipitation_amount: met.rain } } } });
  res.writeHead(200, { 'Content-Type': 'application/json', Expires: new Date(Date.now() + 1800_000).toUTCString(), 'Last-Modified': new Date(Date.now() - 60_000).toUTCString() });
  res.end(JSON.stringify({ type: 'Feature', properties: { timeseries: Array.from({ length: 16 }, (_, i) => hour(i - 1)) } }));
});
await new Promise((resolve) => stand.listen(MET_PORT, '127.0.0.1', resolve));

await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } }); // (__TEST__: the game leaves window.__mmf on the page)
// (which files of the build hold the weather: told by words only its code has)
const ASSETS = path.join(ROOT, 'dist/assets');
const MARKS = ['weather:fall', 'as where you are', 'weather:stars'];
const holds = (file) => { const text = fs.readFileSync(path.join(ASSETS, file), 'utf8'); return MARKS.some((m) => text.includes(m)); };
const weatherFiles = fs.readdirSync(ASSETS).filter((f) => f.endsWith('.js') && holds(f));
const weatherBytes = weatherFiles.reduce((n, f) => n + fs.statSync(path.join(ASSETS, f)).size, 0);

const server = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], {
  env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ADMIN_KEY, SCORES_FILE: STORE, ADDRESS_LIMITS: '0', FREE_ROOMS: '1', WEATHER_API: `http://127.0.0.1:${MET_PORT}`, WEATHER_PLACE: '10.04,20.06',
    // (things are sold here — a payment key, which nothing in this test spends —: the weather is then a thing of the Game Pass)
    STRIPE_SECRET_KEY: 'sk_test_weathertest', STRIPE_WEBHOOK_SECRET: 'whsec_weathertest', STRIPE_API: 'http://127.0.0.1:9' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
for (let i = 0; i < 300; i++) { try { if ((await fetch(`${BASE}/healthz`)).ok) break; } catch { /* not up yet */ } await sleep(100); }
const api = async (target, body) => { const res = await fetch(`${BASE}${target}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', authorization: `Bearer ${ADMIN_KEY}` }, ...(body && { body: JSON.stringify(body) }) }); return res.json().catch(() => null); };

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling'] });
const logs = [];
/** A visitor in a browser of their own. `locale`: what their browser says it speaks (en-US counts in Fahrenheit). */
async function visitor(name, locale = 'en-GB') {
  const context = await browser.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1, locale });
  await stubOutside(context);
  await context.addInitScript(() => { try { for (const k of ['mmf.run', 'mmf.follow']) if (localStorage.getItem(k) === null) localStorage.setItem(k, '0'); } catch { /* no storage */ } });
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) logs.push(`[${name}] ${m.text().slice(0, 300)}`); });
  page.on('pageerror', (e) => logs.push(`[${name}] ${e.message}`));
  const v = { name, page, fetched: [] };
  page.on('request', (r) => v.fetched.push({ url: r.url(), key: /^Bearer /.test(r.headers().authorization || '') }));
  /** What of the weather this page has fetched so far: its code (files), and how often it asked the server (with a key?). */
  v.weather = () => ({
    code: v.fetched.filter((f) => weatherFiles.some((w) => f.url.endsWith(`/assets/${w}`))).length,
    asked: v.fetched.filter((f) => /\/api\/weather(\?|$)/.test(f.url)).length,
    named: v.fetched.filter((f) => /\/api\/weather\?device=[A-Za-z0-9_-]{16,}$/.test(f.url)).length, // (…saying which browser asks)
    keyed: v.fetched.filter((f) => /\/api\/weather(\?|$)/.test(f.url) && f.key).length,
    files: [...new Set(v.fetched.map((f) => f.url).filter((u) => /\/assets\/[^/]+\.js$/.test(u)).map((u) => u.split('/').pop()))],
  });
  v.enter = async (query = '') => {
    await page.goto(`${BASE}/?q=${opt.q || 'low'}${query}`);
    await page.waitForFunction(() => document.querySelector('.card.ready') || (window.__mmf && window.__mmf.ready && document.querySelector('.splash.done')), null, { timeout: 240000 });
    if (await page.evaluate(() => !document.querySelector('.splash.done'))) { await page.fill('#mmf-name', name); await page.click('.go'); }
    await page.waitForFunction(() => window.__mmf?.ready && window.__mmf.presence?.mode === 'online' && window.__mmf.presence.id > 0, null, { timeout: 60000 });
  };
  /** The settings: is the weather offered, is its switch on, what the line under it says. */
  v.offer = () => page.evaluate(() => { const box = document.querySelector('.weather-box'), sw = box?.querySelector('[data-set="weather"]'); return { there: !!box, shown: !!box && getComputedStyle(box).display !== 'none', locked: !!box && box.classList.contains('locked') && !box.querySelector('.pass-only').hidden, on: sw?.getAttribute('aria-pressed') === 'true', says: box?.querySelector('.weather-say b')?.textContent || '', note: document.querySelector('.note.show')?.textContent || '' }; });
  /** Opens the settings and presses the switch, as a visitor does. */
  v.press = async () => {
    if (!(await page.evaluate(() => { const p = document.querySelector('.panel'); return !!p && p.classList.contains('on'); }))) await page.click('button[data-act="settings"]');
    const sw = page.locator('.weather-box [data-set="weather"]');
    await sw.scrollIntoViewIfNeeded();
    await sw.click();
  };
  /** The light of the valley as the page has it now, to five decimals: the shared uniforms, the far colours of the ground, the ripples of the waters — and what of the weather is in the scene and in the frame. */
  v.look = () => page.evaluate(() => {
    const m = window.__mmf, u = m.world.terrain.material.uniforms, r5 = (x) => Math.round(x * 1e5) / 1e5, arr = (v) => v.toArray().map(r5);
    const keys = ['uSunDir', 'uSunColor', 'uSkyColor', 'uGroundColor', 'uFogColor', 'uFogSunColor', 'uFogParams', 'uSkyZenith', 'uSkyHorizon', 'uCloudParams', 'uCloudColor', 'uCloudShade', 'uWind'];
    return {
      ...Object.fromEntries(keys.map((k) => [k, arr(u[k].value)])), layers: u.uLayerColor.value.map(arr),
      ripples: Object.values(m.world.water.materials).map((w) => r5(w.uniforms.uRippleParams.value.z)),
      zones: m.world.zones.length, inScene: ['weather', 'weather:sky'].filter((n) => m.engine.scene.getObjectByName(n)).length,
    };
  });
  /** What the weather says it is doing (null while its code is not there). */
  v.state = () => page.evaluate(() => { const w = window.__mmf.weather; if (!w) return null; const s = w.state(); return { ...s, bolt: w.night.bolt.visible, rings: w.fall.ring.visible, drawn: w.fall.mesh.geometry.drawRange.count / 6 }; });
  /** Says the hour and the sky instead of the real ones, at once (src/weather/index.js: force) → the look and the state then. */
  v.force = async (what) => { await page.evaluate((w) => { window.__mmf.weather.force(w && { ...w, now: true }); }, what); await sleep(700); return { look: await v.look(), state: await v.state() }; };
  /** What of the weather can be heard: is the sound of the page running, are the weather's own sounds made, how loud it was last told to rain. */
  v.ears = () => page.evaluate(() => { const a = window.__mmf.audio, w = window.__mmf.weather; return { running: !!(a && a.master && a.ctx && a.ctx.state === 'running'), made: !!w?.sound.n, rain: w ? w.sound.said.rain : -1 }; });
  /** The card that offers the Game Pass, when it is shown: what it says. */
  v.card = () => page.evaluate(() => { const b = document.querySelector('.pitch.on'); return b ? { kind: b.dataset.kind, armed: !b.classList.contains('arming'), eyebrow: b.querySelector('.eyebrow').textContent, title: b.querySelector('h2').textContent, lead: b.querySelector('.lead').textContent, tiles: [...b.querySelectorAll('.perks li')].map((li) => li.textContent), yes: b.querySelector('.yes').textContent, no: b.querySelector('.no').textContent } : null; });
  v.shot = (file) => page.screenshot({ path: path.join(OUT, file) });
  return v;
}

try {
  // ---------------------------------------------------------------- as delivered: nothing for anybody
  const ada = await visitor('Ada', 'en-US');
  await ada.enter();
  await sleep(2500);
  const status = await api('/api/status'), a0 = ada.weather(), offer0 = await ada.offer();
  const everybody = a0.files; // (the code a visitor's page fetches to play)
  check('the weather is its own file of the build, fetched apart from the game', weatherFiles.length >= 1 && weatherBytes > 8000 && weatherBytes < 120_000, JSON.stringify([weatherFiles, weatherBytes]));
  console.log(`      (the weather: ${weatherFiles.join(', ')} — ${(weatherBytes / 1024).toFixed(1)} kB before compression; a visitor's page fetched ${everybody.length} files of code to play)`);
  check('as the fair is delivered the settings offer nothing, and a visitor\'s page fetches nothing of the weather: neither its code nor the server\'s answer',
    status?.release?.weather === false && offer0.there && !offer0.shown && !offer0.on && a0.code === 0 && a0.asked === 0 && (await ada.state()) === null && met.asked.length === 0, JSON.stringify([status?.release?.weather, offer0, a0.code, a0.asked, met.asked.length]));
  check('none of its code is in what every visitor downloads', everybody.length >= 1 && !everybody.some((f) => weatherFiles.includes(f)) && !everybody.some(holds), JSON.stringify(everybody.filter((f) => weatherFiles.includes(f) || holds(f))));
  const fair = await ada.look();
  await ada.shot('1-the-fair-afternoon.png');

  // ---------------------------------------------------------------- the administrator, before it is released
  const bob = await visitor('Bob');
  await bob.enter(`#admin=${ADMIN_KEY}`);
  await bob.page.waitForFunction(() => window.__mmf.who.admin, null, { timeout: 30000 });
  await sleep(1500);
  const offerB = await bob.offer(), b0 = bob.weather(), fairB = await bob.look();
  check('the administrator is offered it before it is released — off, and nothing fetched yet', offerB.shown && !offerB.on && b0.code === 0 && b0.asked === 0, JSON.stringify([offerB, b0.code, b0.asked]));

  // (first, a server that cannot say: the answer is put in its place for this page)
  await bob.page.route(/\/api\/weather(\?|$)/, (route) => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'MET Norway could not be reached. Try again in a moment.', detail: 'MET answered 403' }) }));
  await bob.press();
  const none = await until(async () => { const o = await bob.offer(); return /not to be had/.test(o.says) ? o : null; }, 60000);
  await sleep(1500);
  const lookNone = await bob.look(), stNone = await bob.state();
  check('no weather to be had: said in plain words — with what the server says went wrong, for the administrator — and the fair keeps its own afternoon',
    !!none && /^The weather where you are is not to be had just now \(MET Norway cannot be asked just now — MET answered 403\): the fair keeps its own afternoon\. It will be asked again\.\s*$/.test(none.says) && none.on && !!stNone && stNone.on && !stNone.place
    && JSON.stringify({ ...lookNone, zones: 0, inScene: 0 }) === JSON.stringify({ ...fairB, zones: 0, inScene: 0 }) && met.asked.length === 0, JSON.stringify([none, stNone && { on: stNone.on, place: stNone.place }, met.asked.length]));
  await bob.page.unroute(/\/api\/weather(\?|$)/);
  await bob.press(); // (off again)
  const gone0 = await until(async () => { const s = await bob.state(); return s && !s.live ? s : null; }, 120000);
  const asked0 = bob.weather().asked;

  // (then the real thing)
  await bob.press();
  const rain = await until(async () => { const s = await bob.state(); return s && s.place && s.sense.wet > 0 ? s : null; }, 60000);
  await bob.page.evaluate(() => window.__mmf.weather.settle());
  await sleep(1500);
  const b1 = bob.weather(), wet = await bob.look(), stWet = await bob.state(), offerWet = await bob.offer();
  await bob.shot('2-heavy-rain-where-the-administrator-is.png');
  check('switched on, its code is fetched — then, and only then — and the server is asked, with the administrator\'s key while it is not released',
    !!gone0 && b1.code >= 1 && b1.asked === asked0 + 1 && b1.keyed === b1.asked && offerWet.on, JSON.stringify([!!gone0, b1.code, b1.asked, asked0, b1.keyed, offerWet.on]));
  const sent = met.asked[0];
  check('the server asks MET Norway — once, for the place rounded to a tenth of a degree, saying who asks; the page is told that place and nothing nearer',
    met.asked.length === 1 && sent.path === '/weatherapi/locationforecast/2.0/compact' && sent.lat === '10' && sent.lon === '20.1' && sent.agent === `AtomicOasis/1.0 ${BASE}`
    && !!rain && rain.place.lat === 10 && rain.place.lon === 20.1, JSON.stringify([met.asked, rain?.place]));
  check('it rains in the valley as MET says it does where one is: drops fall, rings on the ponds, the light dims, the haze thickens — and the settings say what was found',
    !!stWet && stWet.live && stWet.sense.falls === 'rain' && stWet.sense.power === 2 && stWet.falling.drawn && stWet.falling.amount > 0.9 && stWet.falling.snow < 0.05 && stWet.drawn > 500 && stWet.rings
    && lum(wet.uSunColor) < 0.25 * lum(fairB.uSunColor) && wet.uFogParams[0] > 1.5 * fairB.uFogParams[0] && wet.inScene === 2 && wet.zones === fairB.zones + 1
    && /^Heavy rain, 9 °C, a west wind\.\s*$/.test(offerWet.says) && /Heavy rain, 9 °C, a west wind — as where you are\./.test(stWet.note),
    JSON.stringify([stWet && { live: stWet.live, sense: stWet.sense, falling: stWet.falling, drawn: stWet.drawn, rings: stWet.rings, note: stWet.note }, lum(wet.uSunColor) / lum(fairB.uSunColor), wet.uFogParams[0] / fairB.uFogParams[0], wet.inScene, wet.zones - fairB.zones, offerWet.says]));
  const ears = (await until(async () => { const e = await bob.ears(); return e.made && e.rain > 0.9 ? e : null; }, 30000)) || (await bob.ears());
  check('the rain is heard: its sounds are made the first time it rains, plugged in with the sounds of the game', ears.running && ears.made && ears.rain > 0.9, JSON.stringify(ears));
  const unseen = ada.weather(), lookAda = await ada.look();
  check('…for who asked alone: the visitor beside sees the fair\'s afternoon, and her page has still fetched nothing', unseen.code === 0 && unseen.asked === 0 && JSON.stringify(lookAda) === JSON.stringify(fair), JSON.stringify([unseen.code, unseen.asked]));

  // ---------------------------------------------------------------- the hours and the skies, told to
  const place = { lat: 10, lon: 20.1 };
  const noon = await bob.force({ ...place, hour: 12, symbol: 'clearsky_day', cloud: 0, wind: 3, from: 250, temp: 24 });
  await bob.shot('3-noon-clear.png');
  const near = (a, b, tol) => a.every((x, i) => Math.abs(x - b[i]) <= tol * Math.max(0.05, Math.abs(b[i])));
  check('noon under a clear sky is the fair\'s own afternoon, nearly: its light, its sky, its haze — nothing falls, no star',
    noon.state.phase === 'day' && noon.state.key === 'sun' && !noon.state.falling.drawn && !noon.state.stars && near(noon.look.uSunColor, fairB.uSunColor, 0.02) && near(noon.look.uSkyZenith, fairB.uSkyZenith, 0.02)
    && near(noon.look.uSkyHorizon, fairB.uSkyHorizon, 0.02) && near(noon.look.uFogColor, fairB.uFogColor, 0.02) && near(noon.look.uFogParams.slice(0, 3), fairB.uFogParams.slice(0, 3), 0.02) && noon.look.uSunDir[1] > 0.7,
    JSON.stringify([noon.state.phase, noon.state.key, noon.look.uSunColor, fairB.uSunColor, noon.look.uSkyZenith, fairB.uSkyZenith, noon.look.uFogParams, fairB.uFogParams, noon.look.uSunDir]));
  const dusk = await bob.force({ ...place, sun: { alt: 2, az: 262 }, moon: { alt: -30, az: 80, lit: 0.5 }, symbol: 'fair_day', cloud: 20, wind: 3 });
  await bob.shot('4-sunset.png');
  check('at sunset the light is low, warm and comes from the west', dusk.state.key === 'sun' && /sunset/.test(dusk.state.phase) && dusk.look.uSunDir[1] > 0 && dusk.look.uSunDir[1] < 0.12 && dusk.look.uSunDir[0] < -0.9
    && dusk.look.uSunColor[0] > 2.2 * dusk.look.uSunColor[2] && lum(dusk.look.uSkyHorizon) > 0.2, JSON.stringify([dusk.state.phase, dusk.state.key, dusk.look.uSunDir, dusk.look.uSunColor, dusk.look.uSkyHorizon]));
  const night = await bob.force({ ...place, sun: { alt: -40, az: 10 }, moon: { alt: 50, az: 140, lit: 0.9 }, symbol: 'clearsky_night', cloud: 0, wind: 2 });
  await bob.shot('5-a-clear-night-under-the-moon.png');
  const dark = await bob.force({ ...place, sun: { alt: -40, az: 10 }, moon: { alt: -40, az: 140, lit: 0.1 }, symbol: 'clearsky_night', cloud: 0, wind: 2 });
  check('the night is dark — never black —, its stars are out, and the moon lights the valley when it is up',
    night.state.phase === 'night' && night.state.key === 'moon' && night.state.stars && lum(night.look.uSkyZenith) < 0.04 * lum(fairB.uSkyZenith) + 0.02 && lum(night.look.uSunColor) > 0.05 && lum(night.look.uSunColor) < 0.5
    && night.look.uSunColor[2] > night.look.uSunColor[0] && night.look.uSunDir[1] > 0.5 && dark.state.key === '' && dark.state.stars && lum(dark.look.uSunColor) < 0.01 && lum(dark.look.uSkyColor) > 0.04,
    JSON.stringify([night.state.phase, night.state.key, night.state.stars, night.look.uSkyZenith, night.look.uSunColor, night.look.uSunDir, dark.state.key, dark.look.uSunColor, dark.look.uSkyColor]));
  const snow = await bob.force({ ...place, hour: 11, symbol: 'heavysnow', cloud: 100, wind: 4, temp: -3 });
  await bob.shot('6-heavy-snow.png');
  const whiter = snow.look.layers.filter((c, i) => lum(c) > lum(fairB.layers[i]) + 0.05).length;
  check('snow falls in flakes, without a sound, and whitens the ground far off', snow.state.sense.falls === 'snow' && snow.state.falling.drawn && snow.state.falling.snow > 0.95 && !snow.state.rings && whiter >= Math.min(4, fairB.layers.length)
    && /^Heavy snow, -3 °C/.test((await bob.offer()).says), JSON.stringify([snow.state.sense.falls, snow.state.falling, snow.state.rings, whiter, fairB.layers.length, (await bob.offer()).says]));
  const storm = await bob.force({ ...place, hour: 15, symbol: 'heavyrainandthunder', cloud: 100, wind: 14, from: 200 });
  const strikes0 = storm.state.strikes;
  await bob.page.evaluate(() => window.__mmf.weather.strike(1));
  const struck = await until(async () => { const s = await bob.state(); return s.strikes > strikes0 && s.bolt ? s : null; }, 20000);
  await bob.shot('7-a-thunderstorm.png');
  const calm = await bob.force({ ...place, hour: 15, symbol: 'cloudy', cloud: 100, wind: 1 });
  check('a storm: darker than rain alone, a bolt strikes, the wind bends the trees far more than a calm day does',
    storm.state.sense.storm === 1 && storm.state.sense.thunder && !!struck && lum(storm.look.uSkyHorizon) < lum(calm.look.uSkyHorizon) && storm.look.uWind[2] > 1.4 * calm.look.uWind[2] && calm.look.uWind[2] < fairB.uWind[2],
    JSON.stringify([storm.state.sense, !!struck, storm.look.uSkyHorizon, calm.look.uSkyHorizon, storm.look.uWind, calm.look.uWind, fairB.uWind]));
  const fog = await bob.force({ ...place, hour: 9, symbol: 'fog', cloud: 100, wind: 1 });
  await bob.shot('8-fog.png');
  check('fog fills the valley: one sees far less far', fog.state.sense.sky === 'fog' && fog.look.uFogParams[0] > 5 * fairB.uFogParams[0], JSON.stringify([fog.state.sense.sky, fog.look.uFogParams, fairB.uFogParams]));

  // ---------------------------------------------------------------- switched off: the afternoon again, by itself
  await bob.page.evaluate(() => window.__mmf.weather.force(null));
  await sleep(600);
  await bob.press();
  const t0 = Date.now();
  const left = await until(async () => { const s = await bob.state(); return s && !s.on && !s.live ? s : null; }, 240000);
  const back = await bob.look(), offerOff = await bob.offer();
  console.log(`      (the afternoon was back ${Math.round((Date.now() - t0) / 1000)} s after the switch went off)`);
  await bob.shot('9-the-afternoon-again.png');
  check('switched off, the fair\'s afternoon comes back by itself, exactly as it was: the light and where it comes from, the haze, the sky, the wind, the ground, the water',
    !!left && JSON.stringify(back) === JSON.stringify(fairB) && !offerOff.on && offerOff.says === '', JSON.stringify([!!left, Object.keys(back).filter((k) => JSON.stringify(back[k]) !== JSON.stringify(fairB[k])).map((k) => [k, back[k], fairB[k]]), offerOff]));
  const earsOff = await bob.ears();
  check('…and nothing of the weather is left in the scene, in what runs each frame, nor in what is heard', back.inScene === 0 && back.zones === fairB.zones && !earsOff.made, JSON.stringify([back.inScene, back.zones, fairB.zones, earsOff]));

  // ---------------------------------------------------------------- released: each visitor's own choice — with the Game Pass
  const set = await api('/api/release', { set: { weather: true } });
  const offered = await until(async () => { const o = await ada.offer(); return o.shown ? o : null; }, 30000);
  await sleep(1500);
  const a1 = ada.weather();
  check('released, every visitor is shown the setting — a thing of the Game Pass: marked so for who does not hold it, its switch off; nothing is fetched',
    set?.release?.weather === true && !!offered && !offered.on && offered.locked && /^It comes with the Game Pass\.\s*$/.test(offered.says) && a1.code === 0 && a1.asked === 0 && (await ada.state()) === null, JSON.stringify([set?.release?.weather, offered, a1.code, a1.asked]));
  // (she presses it all the same: she is shown the pass, and nothing else happens)
  await ada.press();
  const card = await until(async () => { const c = await ada.card(); return c && c.armed ? c : null; }, 20000);
  await ada.shot('10-the-pass-is-shown-to-who-asks-without-it.png');
  await ada.page.click('.pitch.on .no');
  await sleep(800);
  const adaDevice = await ada.page.evaluate(() => localStorage.getItem('mmf.device'));
  const a1b = ada.weather(), offer1b = await ada.offer(), refusedHer = await fetch(`${BASE}/api/weather?device=${adaDevice}`).then(async (r) => [r.status, (await r.json().catch(() => null))?.pass]);
  check('she presses it without the pass: she is shown the pass — a card of its own, the weather among what it gives, no longer "coming" —; the switch stays off, nothing is fetched, and the server would not answer her browser',
    !!card && card.kind === 'pass' && card.eyebrow === 'The weather where you are' && /Your own sky over the valley/.test(card.title) && card.tiles.some((x) => /your own weather/i.test(x) && /rain, snow, night/i.test(x)) && !card.tiles.some((x) => /coming soon/i.test(x))
    && /Game Pass/.test(card.yes) && !offer1b.on && offer1b.locked && a1b.code === 0 && a1b.asked === 0 && (await ada.state()) === null && refusedHer[0] === 403 && refusedHer[1] === true && met.asked.length === 1,
    JSON.stringify([card, offer1b, a1b.code, a1b.asked, refusedHer, met.asked.length]));
  // (the pass is given to her — the administrator's present —: the setting is hers)
  const gift = await api('/api/gift', { device: adaDevice, pass: 30 });
  // (…and her game is told, as when the administrator gives it from "Who is here": it asks the shop again)
  await bob.page.evaluate(() => { const m = window.__mmf, her = [...m.presence.peers.values()].find((q) => q.name === 'Ada'); if (her) m.presence.gifted(her.id); });
  const hers0 = await until(async () => { const o = await ada.offer(); return o.shown && !o.locked ? o : null; }, 40000);
  await sleep(600);
  await ada.press();
  const hers = await until(async () => { const s = await ada.state(); return s && s.place && s.sense.wet > 0 ? s : null; }, 60000);
  await ada.page.evaluate(() => window.__mmf.weather?.settle());
  await sleep(1200);
  const a2 = ada.weather(), wetA = await ada.look(), kept = await ada.page.evaluate(() => localStorage.getItem('mmf.weather'));
  const saysA = (await ada.offer()).says;
  check('the pass is hers: the setting is no longer marked; she switches it on: the code comes, the server answers her browser without a key — from what it kept: MET is not asked again — and it rains for her (in Fahrenheit: her browser is from where they count so)',
    gift?.ok === true && !!hers0 && !hers0.on && !!hers && a2.code >= 1 && a2.asked === 1 && a2.named === 1 && a2.keyed === 0 && met.asked.length === 1 && lum(wetA.uSunColor) < 0.25 * lum(fair.uSunColor) && hers.place.lat === 10 && kept === '1' && /^Heavy rain, 49 °F, a west wind\.\s*$/.test(saysA),
    JSON.stringify([gift, !!hers0, !!hers, a2.code, a2.asked, a2.named, a2.keyed, met.asked.length, kept, saysA]));
  // (her next visit: the browser remembers)
  ada.fetched.length = 0;
  await ada.enter();
  const again = await until(async () => { const s = await ada.state(); return s && s.on && s.place && s.sense.wet > 0 ? s : null; }, 90000);
  const offerAgain = await ada.offer();
  check('at her next visit the browser remembers: it is on by itself, and it rains', !!again && offerAgain.shown && offerAgain.on, JSON.stringify([!!again, offerAgain]));
  // (the owner takes it back)
  const fair2 = await (async () => { await ada.page.evaluate(() => window.__mmf.weather?.settle()); return ada.look(); })();
  const unset = await api('/api/release', { set: { weather: false } });
  const taken = await until(async () => { const o = await ada.offer(), s = await ada.state(); return !o.shown && s && !s.on ? s : null; }, 30000);
  await ada.page.evaluate(() => window.__mmf.weather?.settle());
  await sleep(1200);
  const after = await ada.look(), refused = await fetch(`${BASE}/api/weather`).then((r) => r.status);
  check('the owner\'s switch off takes it back at once: the setting is gone, the afternoon is back, and the server answers visitors no more',
    unset?.release?.weather === false && !!taken && lum(fair2.uSunColor) < 0.25 * lum(fair.uSunColor) && JSON.stringify(after) === JSON.stringify(fair) && refused === 404,
    JSON.stringify([unset?.release?.weather, !!taken, Object.keys(after).filter((k) => JSON.stringify(after[k]) !== JSON.stringify(fair[k])), refused]));

  check('nothing went wrong in the pages', logs.length === 0, logs.slice(0, 6).join(' | '));
  check('the server is still running, nothing on its error output but what MET\'s stand-in was asked to fail', server.exitCode === null && !/error|exception/i.test(serverLog), serverLog.slice(-400));
} catch (err) {
  check('the test ran to its end', false, String(err?.stack || err).slice(0, 900));
} finally {
  await browser.close().catch(() => {});
  server.kill();
  await new Promise((resolve) => stand.close(resolve));
  fs.rmSync(TMP, { recursive: true, force: true });
}
const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
