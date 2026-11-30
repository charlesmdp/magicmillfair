// A short film of the game, frame by frame: the page's clock is stopped and moved on by a thirtieth of a second between
// two pictures, so the film is smooth however slow the software GPU is (about 4 to 7 s a picture at 1280×720 here —
// run it in the background with a long time limit). Two films are kept here (tools/TRAILER.md tells both):
//   the first video (15 s)      the shots `wheel`, `arrive`, `beach`, `valley`, numbered in one folder; then, for instance:
//     ffmpeg -framerate 30 -i <out-dir>/f%05d.png -i music.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 160k -shortest -movflags +faststart film.mp4
//   the trailer of the world after (--cut=v2, 16 s)   the ruins, then the robot, then the name — cut on a beat of 14
//     pictures, each shot in a folder of its own under <out-dir> (one can be made again alone: --only=v2-quad);
//     tools/film-music.mjs makes its music and tools/film-cut.mjs puts the two together.
// usage:
//   node tools/film.mjs <out-dir> [--cut=v2] [--size=1280x720] [--q=high] [--only=a,b] [--frames=N (per shot, for a trial)]
//                                 [--color=N (the colour of the robot: 0 to 15; the trailer's is 0, orange)]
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
const CUT = opt.cut || '', COLOR = opt.color ?? (CUT === 'v2' ? '0' : null);
fs.mkdirSync(OUT, { recursive: true });
// (the files of the game may be changed while a film is made: the page is not told, and does not load itself again)
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5207, strictPort: false, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const port = server.httpServer.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-vsync'] });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await context.addInitScript((color) => { try { for (const k of ['mmf.run', 'mmf.follow']) if (localStorage.getItem(k) === null) localStorage.setItem(k, '0'); if (color !== null) localStorage.setItem('mmf.color', String(color)); } catch {} }, COLOR);
const page = await context.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 200)));
await page.clock.install();
const t0 = Date.now();
await page.goto(`http://127.0.0.1:${port}/?q=${opt.q || 'high'}&shot=1&walk=1`);
await page.waitForFunction(() => window.__mmf && window.__mmf.ready && window.__mmf.player, null, { timeout: 300000 });
console.log(`loaded in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
await page.evaluate(() => { window.__mmf.setMode('walk', true); });
await page.clock.runFor(CUT === 'v2' ? 400 : 2000); // (let what was built settle: shadows, the first frames — every picture of it is drawn: the trailer, cut in shots made one by one, waits less)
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
// ---------------------------------------------------------------------------------------------------------------
// The trailer of the world after (--cut=v2; tools/TRAILER.md): the ruins, then the robot, then the name. Cut on a
// beat of 14 pictures — the music of tools/film-music.mjs has the same beat: two beats of black ("THE WORLD ENDED."),
// eight ruins of a beat each, two beats of black ("THE FAIR DIDN'T."), five clips of the robot (three beats each, four
// for the last), and the name over the valley for six: 476 pictures, 15.9 s.
// A shot here: { frames, pre (pictures run before the first one kept: a run-up), setup(), step(i) — before each
// picture, i from -pre —, done(), words (a black card: one picture, copied), name (the card with the name: when it
// comes and when it is full, as shares of the shot) }.
const BEAT = 14;
const ev = (fn, arg) => page.evaluate(fn, arg);
const keys = page.keyboard;
// (a shot where the robot is played keeps the game's own camera on — the keys are read from where it looks —, and the
// film puts the picture's camera where it likes after it: window.__filmCam = [x, y, z, towards x, y, z], or null)
const hookCamera = () => ev(() => {
  const m = window.__mmf, rig = m.rig;
  if (rig.__film) return;
  const cam = m.engine.camera, orig = rig.update.bind(rig);
  rig.update = (dt, pos, walker) => { orig(dt, pos, walker); const c = window.__filmCam; if (c) { cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); } };
  rig.__film = true;
});
const filmCam = (c) => ev((c) => { window.__filmCam = c; }, c);
/** The robot is played: on its feet at (x, z), looking the way (dx, dz) — the keys go that way too. */
const play = (x, z, dir, y = null) => ev(([x, z, d, y]) => { const m = window.__mmf, yaw = Math.atan2(d[0], d[1]); m.setMode('walk', true); m.player.riding = false; m.player.teleport(x, z, yaw, y); m.rig.snap(m.player.pos, yaw + Math.PI); }, [x, z, dir, y]);
/** The keys go the way (dx, dz) from now on (the camera of the game is turned: nobody sees it). */
const steer = (dx, dz) => ev((yaw) => { window.__mmf.rig.yaw = yaw; }, Math.atan2(-dx, -dz));
const robot = () => ev(() => { const q = window.__mmf.player; return { x: q.pos.x, y: q.pos.y, z: q.pos.z, grounded: q.grounded, v: Math.hypot(q.vel.x, q.vel.z) }; });
const hold = async (...codes) => { for (const c of codes) await keys.down(c); };
const release = async (...codes) => { for (const c of codes) await keys.up(c); };
/** The robot is out of the picture: on the sand of the secret cove, far from every ruin. */
const park = () => ev(() => { const m = window.__mmf; window.__filmCam = null; m.player.riding = false; m.player.teleport(178, 196, 0); });
/** A ruin of the world before (a relic: src/world/zones/games/Relics.js), `d` metres before it and `side` radians round it, the camera `h` over its foot and looking `look` over it — coming a little closer as the beat goes. */
const ruin = (id, d, h, look, side) => ({
  frames: BEAT,
  setup: park,
  step: async (i) => {
    const t = Math.max(0, i) / (BEAT - 1), q = await ev((id) => { const r = window.__mmf.world.games.relics.list.find((x) => x.id === id); return r && { x: r.x, y: r.y, z: r.z, yaw: r.yaw }; }, id);
    if (!q) throw new Error(`no relic "${id}"`);
    const a = q.yaw + side + 0.04 * t, far = d * (1 - 0.08 * t);
    await cam(q.x + Math.sin(a) * far, q.y + h, q.z + Math.cos(a) * far, q.x, q.y + look, q.z);
  },
});
// (the stairs of the Golden Cove — NORTH.stairs in layout.js —, its last flight: from A up to B, where the golden dog sits)
const FLIGHT = (() => { const A = { x: 219, z: -305, y: 31.2 }, B = { x: 227, z: -322.6, y: 44.4 }, l = Math.hypot(B.x - A.x, B.z - A.z), d = [(B.x - A.x) / l, (B.z - A.z) / l]; return { A, B, d, right: [-d[1], d[0]] }; })();
const BEACH = { dir: [-0.47, -0.88], sea: [0.88, -0.47] }; // (along the water's edge towards the pier; and the side of the sea)
const SWIM = { dir: [-0.62, 0.78] }; // (towards the beach, the pier and its wheel behind)
const climb = { k: 0, jumped: false, held: 0, stones: [] }; // (Mostly Up: where the robot is on its way from stone to stone)
const v2 = {
  'v2-ended': { frames: 2 * BEAT, words: 'THE WORLD ENDED.' },
  // ---- the world after, a beat each
  'v2-billboard': ruin('billboard', 6.2, 2.1, 2.7, 0.22),
  'v2-car': ruin('car', 6.6, 2.0, 1.9, 0.75),
  'v2-trolley': ruin('trolley', 2.9, 1.0, 0.55, 0.5),
  'v2-hatch': ruin('hatch', 3.9, 1.5, 1.05, 0.2),
  'v2-scarecrow': ruin('scarecrow', 3.7, 1.75, 1.55, 0.3),
  'v2-forecast': ruin('forecast', 3.0, 1.45, 1.25, 0.2),
  'v2-news': ruin('news', 1.9, 1.05, 0.8, 0.25),
  'v2-sign': ruin('sign', 4.0, 1.85, 1.75, -0.85),
  'v2-fair': { frames: 2 * BEAT, words: 'THE FAIR DIDN’T.' },
  // ---- the robot. In a gondola of the big wheel, three quarters of the way up: boarded from the platform (PierZone:
  // `boarding`), then the clock is moved on — the wheel follows the clock, not the pictures
  'v2-wheel': {
    frames: 3 * BEAT, pre: 20,
    setup: async () => {
      // (the cars are red, yellow, teal, orange, blue and pink in turn — GONDOLA in PierZone.js —: an orange robot shows
      // best in a teal or a blue one, so the clock is moved on, a car at a time, until one of those is at the platform)
      let sat = false;
      for (let tries = 0; tries < 8 && !sat; tries++) {
        sat = await ev(() => {
          const m = window.__mmf, pier = m.world.pier, h = (6 * Math.PI) / 180;
          m.setMode('walk', true);
          for (const side of [0, 3.5, -3.5, 2, -2]) for (const along of [98.2, 101, 103.8]) {
            m.player.teleport(16 + along * Math.cos(h) - side * Math.sin(h), 6 + along * Math.sin(h) + side * Math.cos(h), 0, 4.7 + 0.9);
            const seat = pier.boarding(m.player.pos);
            if (seat && [2, 4].includes(seat.car % 6)) { m.player.sit(seat); return true; }
          }
          return false;
        });
        if (!sat) { await page.clock.fastForward(4760); await page.clock.runFor(1000 / FPS); } // (a car further: 2π / 24 at 0.055 rad a second)
      }
      if (!sat) throw new Error('no gondola to board');
      for (let i = 0; i < 12; i++) await page.clock.runFor(1000 / FPS); // (sat down)
      await page.clock.fastForward(46_000); // (the wheel turns at 0.055 rad a second: some 145° past its lowest point)
    },
    step: async (i) => {
      const t = ease(Math.max(0, i) / (3 * BEAT - 1)), o = [lerp(1.1, 1.5, t), lerp(2.0, 1.4, t), lerp(2.2, 2.6, t)];
      await filmCam(await ev((o) => { const m = window.__mmf, p = m.player.pos, v = p.clone(), piv = m.world.pier.wheelPivot, loc = piv.worldToLocal(p.clone()); v.set(loc.x + o[0], loc.y + o[1], loc.z + o[2]); piv.localToWorld(v); return [v.x, v.y, v.z, p.x, p.y + 0.8, p.z]; }, o));
    },
    done: () => ev(() => { const m = window.__mmf; m.player.seat = null; }),
  },
  // …on a quad along the water's edge, towards the pier
  'v2-quad': {
    frames: 3 * BEAT, pre: 24,
    setup: async () => { await play(58.5, 82, BEACH.dir); await ev(() => { window.__mmf.player.riding = true; }); await hold('KeyW', 'ShiftLeft'); },
    step: async () => { const p = await robot(), { dir, sea } = BEACH; await filmCam([p.x - dir[0] * 5.2 + sea[0] * 1.6, p.y + 1.7, p.z - dir[1] * 5.2 + sea[1] * 1.6, p.x + dir[0] * 9, p.y + 1.9, p.z + dir[1] * 9]); },
    done: async () => { await release('KeyW', 'ShiftLeft'); await ev(() => { window.__mmf.player.riding = false; }); },
  },
  // …from stone to stone up Mostly Up, steered as the bot of tools/walk-test.mjs is: a run to the edge of the stone, a
  // jump, then the next stone aimed at — the camera inside the ring of the stones, turning with the robot until the
  // beach, the pier and the wheel come into the picture
  'v2-climb': {
    frames: 3 * BEAT, pre: 22,
    setup: async () => {
      climb.stones = await ev(() => window.__mmf.world.games.course.slice(64, 70).map((s) => ({ x: s.x, y: s.y, z: s.z, r: s.r })));
      Object.assign(climb, { k: 0, jumped: false, held: 0 });
      const [a, b] = climb.stones, l = Math.hypot(b.x - a.x, b.z - a.z), d = [(b.x - a.x) / l, (b.z - a.z) / l];
      await play(a.x - d[0] * a.r * 0.9, a.z - d[1] * a.r * 0.9, d, a.y);
      for (let i = 0; i < 8; i++) await page.clock.runFor(1000 / FPS);
      await hold('KeyW', 'ShiftLeft');
    },
    step: async () => {
      const p = await robot(), S = climb.stones;
      if (climb.jumped && p.grounded && Math.hypot(p.x - S[climb.k + 1].x, p.z - S[climb.k + 1].z) <= S[climb.k + 1].r + 0.05 && Math.abs(p.y - S[climb.k + 1].y) < 0.1) { climb.k++; climb.jumped = false; }
      const a = S[climb.k], b = S[climb.k + 1], l = Math.hypot(b.x - a.x, b.z - a.z), goal = climb.jumped ? b : { x: a.x + ((b.x - a.x) / l) * a.r, z: a.z + ((b.z - a.z) / l) * a.r };
      const gx = goal.x - p.x, gz = goal.z - p.z, gl = Math.hypot(gx, gz) || 1;
      await steer(gx / gl, gz / gl);
      if (climb.held > 0 && --climb.held === 0) await keys.up('Space');
      if (!climb.jumped && p.grounded && gl <= 0.22 + p.v / FPS) { await keys.down('Space'); climb.held = 2; climb.jumped = true; }
      await filmCam([-2, 50.4, 78.5, p.x, p.y + 0.9, p.z]);
    },
    done: () => release('KeyW', 'ShiftLeft', 'Space'),
  },
  // …swimming towards the beach, the camera low on the water ahead of it
  'v2-swim': {
    frames: 3 * BEAT, pre: 30,
    setup: async () => { await play(84, 57, SWIM.dir); await hold('KeyW', 'ShiftLeft'); },
    step: async () => { const p = await robot(), d = SWIM.dir, side = [d[1], -d[0]]; await filmCam([p.x + d[0] * 3.6 + side[0] * 2.3, 0.78, p.z + d[1] * 3.6 + side[1] * 2.3, p.x, 0.72, p.z]); },
    done: () => release('KeyW', 'ShiftLeft'),
  },
  // …and up the stairs cut in the cliff of the Golden Cove, to the golden dog
  'v2-stairs': {
    frames: 4 * BEAT, pre: 6,
    setup: async () => { const { A, B, d } = FLIGHT, t = 0.1; await play(A.x + (B.x - A.x) * t, A.z + (B.z - A.z) * t, d, A.y + (B.y - A.y) * t + 0.4); for (let i = 0; i < 8; i++) await page.clock.runFor(1000 / FPS); await hold('KeyW', 'ShiftLeft'); },
    step: async () => { const p = await robot(), { d, right } = FLIGHT; await steer(d[0], d[1]); await filmCam([p.x - d[0] * 5.6 + right[0] * 1.0, p.y + 2.0, p.z - d[1] * 5.6 + right[1] * 1.0, p.x + d[0] * 4, p.y + 3.6, p.z + d[1] * 4]); },
    done: () => release('KeyW', 'ShiftLeft'),
  },
  // ---- the whole valley, high, towards the sea: the name
  'v2-name': { frames: 6 * BEAT, name: [0.06, 0.3], setup: park, step: async (i) => { const e = ease(Math.max(0, i) / (6 * BEAT - 1)); await cam(lerp(-150, -128, e), lerp(70, 76, e), lerp(-20, 2, e), lerp(40, 55, e), 10, lerp(20, 27, e)); } },
};
/** A black card with a few words on it (the cards of the trailer). */
const words = (text) => ev((text) => {
  let el = document.getElementById('film-words');
  if (!el) {
    el = document.createElement('div'); el.id = 'film-words';
    const st = document.createElement('style');
    st.textContent = '#film-words{position:fixed;inset:0;display:none;align-items:center;justify-content:center;z-index:100000;background:#000;color:#f4efe4;font:700 min(6.4vw,84px) Georgia,serif;letter-spacing:.14em;text-align:center;padding:0 6vw}';
    document.head.append(st); document.body.append(el);
  }
  el.textContent = text || '';
  el.style.display = text ? 'flex' : 'none';
}, text);

if (CUT === 'v2') {
  await hookCamera();
  for (const [name, s] of Object.entries(v2)) {
    if (only.length && !only.includes(name)) continue;
    const dir = path.join(OUT, name), count = Math.min(Number(opt.frames) || Infinity, s.frames), t1 = Date.now();
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const file = (i) => path.join(dir, `f${String(i).padStart(5, '0')}.png`);
    if (s.words) {
      // (a card: one picture, copied for as long as it is shown)
      await words(s.words);
      await page.clock.runFor(1000 / FPS);
      await page.screenshot({ path: file(0) });
      for (let i = 1; i < count; i++) fs.copyFileSync(file(0), file(i));
      await words('');
    } else {
      await s.setup?.();
      for (let i = -(s.pre || 0); i < count; i++) {
        await s.step?.(i);
        if (s.name && i >= 0) { const t = i / (s.frames - 1); await card(Math.max(0, Math.min(1, (t - s.name[0]) / (s.name[1] - s.name[0])))); }
        await page.clock.runFor(1000 / FPS);
        if (i >= 0) await page.screenshot({ path: file(i) });
      }
      await s.done?.();
      await filmCam(null);
      if (s.name) await card(0);
    }
    n += count;
    console.log(name, count, 'frames', `${((Date.now() - t1) / Math.max(1, count + (s.pre || 0)) / 1000).toFixed(2)} s a frame`);
  }
} else {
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
}
console.log('frames', n);
await browser.close(); await server.close();
