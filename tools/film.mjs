// A short film of the game, frame by frame: the page's clock is stopped and moved on by a thirtieth of a second between
// two pictures, so the film is smooth however slow the software GPU is (about 4 to 7 s a picture at 1280×720 here —
// run it in the background with a long time limit). The shots below made the first video (15 s); tools/TRAILER.md
// says how the next one was planned. Then, for instance:
//   ffmpeg -framerate 30 -i <out-dir>/f%05d.png -i music.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 160k -shortest -movflags +faststart film.mp4
// usage:
//   node tools/film.mjs <out-dir> [--size=1280x720] [--q=high] [--only=a,b] [--frames=N (per shot, for a trial)]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(HERE, 'package.json'));
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const ROOT = process.env.MMF_ROOT || HERE;
const args = process.argv.slice(2), OUT = args.find((a) => !a.startsWith('--'));
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [W, H] = (opt.size || '1280x720').split('x').map(Number), FPS = 30, only = (opt.only || '').split(',').filter(Boolean);
fs.mkdirSync(OUT, { recursive: true });
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5207, strictPort: false, host: '127.0.0.1' } });
await server.listen();
const port = server.httpServer.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-vsync'] });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await context.addInitScript(() => { try { for (const k of ['mmf.run', 'mmf.follow']) if (localStorage.getItem(k) === null) localStorage.setItem(k, '0'); } catch {} });
const page = await context.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 200)));
await page.clock.install();
const t0 = Date.now();
await page.goto(`http://127.0.0.1:${port}/?q=${opt.q || 'high'}&shot=1&walk=1`);
await page.waitForFunction(() => window.__mmf && window.__mmf.ready && window.__mmf.player, null, { timeout: 300000 });
console.log(`loaded in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
await page.evaluate(() => { window.__mmf.setMode('walk', true); });
await page.clock.runFor(2000); // (let what was built settle: shadows, the first frames)
await page.clock.pauseAt(Date.now() + 60_000);
let n = 0;
const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const cam = (x, y, z, tx, ty, tz) => page.evaluate(([x, y, z, tx, ty, tz]) => { const d = Math.hypot(tx - x, tz - z); window.__mmf.setCam(x, y, z, (Math.atan2(-(tx - x), -(tz - z)) * 180) / Math.PI, (Math.atan2(ty - y, d) * 180) / Math.PI); }, [x, y, z, tx, ty, tz]);
const frame = async () => { await page.clock.runFor(1000 / FPS); await page.screenshot({ path: path.join(OUT, `f${String(n++).padStart(5, '0')}.png`) }); };
const shots = {
  // the bay at the end of the afternoon: over the sea towards the pier and its big wheel
  wheel: { secs: 4, run: async (t) => { const e = ease(t); await cam(lerp(232, 178, e), lerp(34, 26, e), lerp(-58, -22, e), lerp(118, 116, e), lerp(30, 34, e), lerp(14, 17, e)); } },
  // the arrival: a robot runs up the lane and under the banner of welcome
  arrive: { secs: 3.5, setup: async () => { await page.evaluate(() => { const m = window.__mmf; m.player.teleport(-121.3, -51.4, Math.PI); try { m.me.emote(Number(window.__wave ?? 0)); } catch {} }); },
    run: async (t) => { const e = ease(t); await cam(lerp(-121.7, -121.3, e), lerp(2.6, 3.9, e), lerp(-75, -58.5, e), -121.1, lerp(3.5, 4.1, e), -49); } },
  // the beach: low along the sand, the umbrellas and the huts, the pier and its wheel ahead
  // (further on, this line passes through the huts: the camera must stay clear of them)
  beach: { secs: 1.93, run: async (t) => { const e = ease(t), B = (process.env.BEACH || '20,3,62,26.9,3.35,51.6,116,32,17').split(',').map(Number); await cam(lerp(B[0], B[3], e), lerp(B[1], B[4], e), lerp(B[2], B[5], e), B[6], B[7], B[8]); } },
  // the whole valley, high, towards the sea: the name comes up
  valley: { secs: 4, card: true, run: async (t) => { const e = ease(t); await cam(lerp(-150, -120, e), lerp(70, 78, e), lerp(-20, 10, e), lerp(40, 60, e), 10, lerp(20, 30, e)); } },
};
const card = (o) => page.evaluate((o) => {
  let el = document.getElementById('film-card');
  if (!el) {
    el = document.createElement('div'); el.id = 'film-card';
    el.innerHTML = '<div class="t">ATOMIC OASIS</div><div class="s">A world to wander, together — free in your browser</div><div class="u">atomicoasis.io</div>';
    const st = document.createElement('style');
    st.textContent = '#film-card{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;pointer-events:none;z-index:99999;background:radial-gradient(ellipse at center,rgba(8,10,14,.45),rgba(8,10,14,.05) 70%);font-family:Georgia,serif;color:#ffe9a6;text-shadow:0 3px 14px rgba(0,0,0,.65)}#film-card .t{font-size:min(9vw,120px);font-weight:700;letter-spacing:.06em}#film-card .s{font:600 min(2.6vw,34px) system-ui,sans-serif;color:#fff}#film-card .u{font:700 min(2.8vw,36px) system-ui,sans-serif;color:#f2c14e;letter-spacing:.04em}';
    document.head.append(st); document.body.append(el);
  }
  el.style.opacity = String(o);
}, o);
for (const [name, s] of Object.entries(shots)) {
  if (only.length && !only.includes(name)) continue;
  const count = Math.min(Number(opt.frames) || Infinity, Math.round(s.secs * FPS));
  await s.setup?.();
  const t1 = Date.now();
  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, Math.round(s.secs * FPS) - 1);
    await s.run?.(t);
    if (s.card) await card(Math.max(0, Math.min(1, (t - 0.25) / 0.35)));
    await frame();
  }
  await s.done?.();
  if (s.card) await card(0);
  console.log(name, count, 'frames', `${((Date.now() - t1) / count / 1000).toFixed(2)} s a frame`);
}
console.log('frames', n);
await browser.close(); await server.close();
