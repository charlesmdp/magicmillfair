// The third film (tools/TRAILER.md, *The blockbuster*): an opening of seven seconds — there are three, a film each:
// a plunge from the sky onto a robot on the pier, a galleon that fires at the lens and throws it back until the
// whole world is in the picture, a robot that somersaults over the lens, which takes off like a rocket (and the
// long one of the first cut, `world`: twelve seconds of a spiral away from a robot) —, then fast: a crowd,
// a race, a catch, a fight in the arena, galleons and their broadsides, a dance under fireworks, game after game —
// each shot a beat or a few, with words that hit the picture. Frame by frame, as tools/film.mjs does it: the page's
// clock is stopped and moved on by a thirtieth of a second between two pictures; each shot goes into a folder of its
// own under <out-dir>, so that one can be made again alone, and several commands can share the work.
// The robots of the crowd are robots of the game (player/Character.js), made here and put where each shot wants
// them: nobody plays them. tools/film3-music.mjs makes the music; tools/film3-cut.mjs puts the two together.
// usage:
//   node tools/film3.mjs <out-dir> [--size=1280x720] [--q=high] [--only=a,b] [--frames=N (per shot, for a trial)] [--every=K (one picture in K, for a trial)]
//   (every shot but `world`, unless --only names it: the three openings and what follows them)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { FPS, BEAT, SHOTS, GUNS } from './lib/film3-plan.mjs';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(HERE, 'package.json'));
const { chromium } = require('playwright');
const args = process.argv.slice(2), OUT = args.find((a) => !a.startsWith('--'));
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
if (!OUT) { console.log('usage: node tools/film3.mjs <out-dir> [--size=1280x720] [--q=high] [--only=a,b] [--frames=N] [--every=K]'); process.exit(1); }
const [W, H] = (opt.size || '1280x720').split('x').map(Number), only = (opt.only || '').split(',').filter(Boolean), EVERY = Math.max(1, Number(opt.every) || 1);
await film();

async function film() {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await createServer({ root: HERE, logLevel: 'error', server: { port: 5217, strictPort: false, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-vsync'] });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await context.addInitScript(() => { try { for (const k of ['mmf.run', 'mmf.follow']) if (localStorage.getItem(k) === null) localStorage.setItem(k, '0'); localStorage.setItem('mmf.color', '0'); } catch { /* no storage */ } });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error' && !/api\/|404|Failed to load resource/.test(m.text())) console.log('[console]', m.text().slice(0, 300)); });
  await page.clock.install();
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?q=${opt.q || 'high'}&shot=1&walk=1`);
  await page.waitForFunction(() => window.__mmf && window.__mmf.ready && window.__mmf.player, null, { timeout: 300000 });
  await page.evaluate(() => import('/src/extras/index.js').then(({ loadExtras }) => loadExtras(window.__mmf, { lava: true, stones: true, fish: true, arena: true, galleons: true, slide: true, hill: true, hive: true, flip: true, spiral: true, cars: true, golf: true, raft: true, walls: true, sneak: true, coaster: true, waves: true, crack: true, hollow: true, mine: true })).then(() => window.__mmf.extrasBuilt()));
  await page.clock.runFor(900);
  await page.evaluate(stage, { BEAT, GUNS });
  await page.clock.runFor(300);
  await page.clock.pauseAt(Date.now() + 60_000);
  console.log(`ready in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  let total = 0;
  for (const [name, beats] of SHOTS) {
    if (only.length ? !only.includes(name) : name === 'world') continue;
    const n = beats * BEAT, count = Math.min(Number(opt.frames) || Infinity, n), dir = path.join(OUT, name), t1 = Date.now();
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const pre = await page.evaluate(([name, n]) => window.__film.begin(name, n), [name, n]);
    for (let i = -(pre || 0); i < count; i++) {
      const err = await page.evaluate(([name, i, n]) => window.__film.frame(name, i, n), [name, i, n]);
      if (err) { console.log(`${name} ${i}: ${err}`); break; }
      await page.clock.runFor(1000 / FPS);
      if (i >= 0 && i % EVERY === 0) await page.screenshot({ path: path.join(dir, `f${String(i).padStart(5, '0')}.png`) });
    }
    await page.evaluate((name) => window.__film.end(name), name);
    total += count;
    console.log(name, count, 'pictures', `${((Date.now() - t1) / Math.max(1, count + (pre || 0)) / 1000).toFixed(2)} s each`);
  }
  console.log('pictures', total);
  await browser.close(); await server.close();
}

/** What runs in the page: the robots of the crowd, the camera, the words, and every shot (begin, a frame, end). */
async function stage({ BEAT, GUNS }) {
  const m = window.__mmf, { world, engine, player } = m, scene = engine.scene, col = world.collision;
  const { CharacterFactory, ANIM } = await import('/src/player/Character.js');
  const { PIER, pierToWorld, CLIMB } = await import('/src/world/layout/layout.js');
  const { ARENA, corner, coverAt, coverHeight, clearSpot } = await import('/src/world/zones/games/arena/rules.js');
  const { sharedNow } = await import('/src/net/api.js');
  const { layFor: lay } = await import('/src/world/zones/games/galleons/rules.js');
  const factory = await new CharacterFactory({ blobShadow: !engine.tier.shadowDynamic }).load();
  await m.arena.need(); // (the arena's fight is the RPG's: fetched when first wanted)
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
  // (numbers drawn from whole numbers: the same film every time it is made)
  const rnd = (a, b = 0) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; h = Math.imul(h, 0x297A2D39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
  const F = (window.__film = { actors: [], shots: {}, cur: null });

  // ---- the robots of the crowd
  const cast = (n) => { while (F.actors.length < n) { const c = factory.create((F.actors.length * 7 + 1) % 16); c.root.visible = false; scene.add(c.root); F.actors.push({ c, on: false, anim: ANIM.idle, speed: 0 }); } };
  const ground = (x, z) => col.groundAt(x, z, 1e4);
  /** Robot `i` stands at (x, z), looking `yaw`: `anim` (ANIM), at `speed`; `y`: on that floor. */
  const put = (i, x, z, yaw, anim = ANIM.idle, speed = 0, y = null) => { const a = F.actors[i]; if (!a) return; if (!a.on) { a.on = true; a.c.root.visible = true; a.c.setLight(false); a.c.setAmbient(1); } a.c.root.position.set(x, y ?? ground(x, z), z); a.c.root.rotation.y = yaw; a.anim = anim; a.speed = speed; };
  const emote = (i, k) => { const a = F.actors[i]; if (a && a.on) a.c.emote(k); };
  const clear = () => { for (const a of F.actors) { a.on = false; a.c.root.visible = false; a.anim = ANIM.idle; a.speed = 0; } };
  world.zones.push({ update: (dt) => { for (const a of F.actors) if (a.on) { a.c.setAnim(a.anim, a.speed); a.c.update(dt); } } });
  /** One's own robot, at (x, z) on floor `y`. */
  const hero = (x, z, yaw, y = null) => { player.teleport(x, z, yaw, y); player.grounded = true; player.vel.set(0, 0, 0); m.me.root.visible = true; };
  const away = () => { player.teleport(178, 196, 0); };
  const CAST = 84;

  // ---- the camera, and the words
  const cam = (x, y, z, tx, ty, tz) => { const d = Math.hypot(tx - x, tz - z); m.setCam(x, y, z, (Math.atan2(-(tx - x), -(tz - z)) * 180) / Math.PI, (Math.atan2(ty - y, d) * 180) / Math.PI); };
  const style = document.createElement('style');
  style.textContent = `
#film3{position:fixed;inset:0;z-index:100000;pointer-events:none;overflow:hidden;font-family:'Inter Display','Inter',system-ui,sans-serif}
#film3 .f3-flash{position:absolute;inset:0;background:#fff;opacity:0}
#film3 .f3-hit{position:absolute;left:0;right:0;top:50%;text-align:center;font-weight:900;font-style:italic;line-height:.86;letter-spacing:-.035em;color:#fff;text-transform:uppercase;white-space:nowrap;transform-origin:50% 50%;-webkit-text-stroke:.012em #0a0a0c;text-shadow:.03em .035em 0 #0a0a0c,.06em .07em 0 rgba(0,0,0,.45);display:none}
#film3 .f3-hit.gold{color:#ffcf33}
#film3 .f3-hit small{display:block;font-size:.3em;letter-spacing:.02em;margin-top:.14em;color:#ffcf33;-webkit-text-stroke:.02em #0a0a0c}
#film3 .f3-hit.gold small{color:#fff}
#film3 .f3-cap{position:absolute;left:0;right:0;bottom:9%;text-align:center;font:800 2.5vw/1.3 'Inter','Inter Display',system-ui,sans-serif;letter-spacing:.42em;padding-left:.42em;color:#fff;text-shadow:0 2px 16px rgba(0,0,0,.8),0 0 2px rgba(0,0,0,.6);opacity:0;text-transform:uppercase}
#film3 .f3-veil{position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,8,12,.5),rgba(6,8,12,.28) 45%,rgba(6,8,12,0) 62%,rgba(6,8,12,.3));opacity:0}
#film3 .f3-title{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:6vw;gap:1.5vw;opacity:0;transform-origin:50% 30%}
#film3 .f3-title b{font-weight:900;font-style:italic;font-size:12.5vw;line-height:.9;letter-spacing:-.035em;color:#fff;-webkit-text-stroke:.012em #0a0a0c;text-shadow:.03em .035em 0 #0a0a0c,.06em .07em 0 rgba(0,0,0,.45);white-space:nowrap}
#film3 .f3-title b em{font-style:italic;color:#ffcf33}
#film3 .f3-title i{font:800 2.2vw/1 'Inter','Inter Display',system-ui,sans-serif;font-style:normal;letter-spacing:.3em;padding-left:.3em;color:#fff;text-transform:uppercase;text-shadow:0 2px 10px rgba(0,0,0,.85)}
#film3 .f3-title u{font:900 3.7vw/1 'Inter Display','Inter',system-ui,sans-serif;text-decoration:none;color:#0a0a0c;background:#ffcf33;padding:.55vw 1.8vw .65vw;border-radius:.5vw;letter-spacing:-.01em;margin-top:.6vw;box-shadow:.25vw .3vw 0 #0a0a0c}
`;
  document.head.append(style);
  const ui = document.createElement('div');
  ui.id = 'film3';
  ui.innerHTML = '<div class="f3-veil"></div><div class="f3-hit"></div><div class="f3-cap"></div><div class="f3-title"><b>ATOMIC <em>OASIS</em></b><i>A whole world · Free · In your browser</i><u>atomicoasis.io</u></div><div class="f3-flash"></div>';
  document.body.append(ui);
  const el = (c) => ui.querySelector(c);
  /**
   * A word that hits the picture: `k` pictures after it struck (under 0: not there). It comes in huge and is its
   * size two pictures later, with a white flash and a shake that dies away; `hold` pictures on, it is thrown at the
   * lens and gone — what it named is left to be seen. `sub`: a line under it; `gold`.
   */
  const hit = (text, k, { sub = '', gold = false, shake = 1, hold = 11, big = false } = {}) => {
    const e = el('.f3-hit'), flash = el('.f3-flash');
    if (k < 0 || !text || k >= hold + 3) { e.style.display = 'none'; flash.style.opacity = '0'; return; }
    e.style.display = 'block';
    e.className = `f3-hit${gold ? ' gold' : ''}`;
    const html = `${text}${sub ? `<small${big ? ' style="font-size:.52em"' : ''}>${sub}</small>` : ''}`;
    if (e.dataset.t !== html) { e.dataset.t = html; e.innerHTML = html; }
    e.style.fontSize = `${Math.min(19, 135 / Math.max(4, text.length)).toFixed(2)}vw`;
    const out = Math.max(0, k - hold + 1), s = out ? 1 + out * 0.55 : [2.7, 1.22, 0.95, 1.03, 1][Math.min(4, k)], a = Math.max(0, 1 - k / 7) * shake, dx = (rnd(k, 3) - 0.5) * 34 * a, dy = (rnd(k, 5) - 0.5) * 26 * a, rot = (rnd(k, 7) - 0.5) * 3.2 * a - 2;
    e.style.opacity = String(out ? Math.max(0, 1 - out / 3) : 1);
    e.style.transform = `translate(${dx.toFixed(1)}px, calc(-50% + ${dy.toFixed(1)}px)) rotate(${rot.toFixed(2)}deg) scale(${s})`;
    flash.style.opacity = String([0.9, 0.4, 0.12, 0][Math.min(3, k)]);
  };
  const caption = (text, o) => { const e = el('.f3-cap'); if (e.textContent !== text) e.textContent = text; e.style.opacity = String(clamp(o)); };
  const title = (o, k = 99) => { const e = el('.f3-title'); e.style.opacity = String(clamp(o)); e.style.transform = `scale(${[2.2, 1.14, 0.97, 1.02, 1][Math.min(4, Math.max(0, k))]})`; el('.f3-veil').style.opacity = String(clamp(o)); };
  const plain = () => { hit('', -1); caption('', 0); title(0); };

  // ---- places (the pier: so far along it from the shore, so far to one side — its north is under 0)
  const deckY = PIER.deckY, onPier = (along, side) => pierToWorld(along, side), U = [Math.cos(PIER.heading), Math.sin(PIER.heading)], V = [-U[1], U[0]];
  const EAST = Math.atan2(U[0], U[1]), NORTH = Math.atan2(-V[0], -V[1]);
  // (what stands on the head of the pier, as [along from, to, side from, to]: nobody is put there)
  const STANDS = [[86, 107.5, -6, 14], [95, 107, -19, 19], [120.5, 132, -24, -15.5], [115, 125, 17, 24], [125.5, 131.5, -6, 8.5], [72, 84, -24, -12], [72, 80, 14, 24]];
  const open = (al, sd) => !STANDS.some(([a0, a1, s0, s1]) => al > a0 - 1 && al < a1 + 1 && sd > s0 - 1 && sd < s1 + 1);
  /** `n` robots about the head of the pier (from robot `from` on): standing, or strolling in a small round. `t`: seconds. */
  const deckCrowd = (from, n, t = 0, seed = 1, keep = null, clear = 2.6) => {
    for (let k = 0, put1 = 0, tries = 0; put1 < n && tries < n * 9; k++, tries++) {
      const al = 74 + rnd(k, seed) * 56, sd = (rnd(k, seed + 1) - 0.5) * 44;
      if (!open(al, sd) || (keep && Math.hypot(...[0, 1].map((q) => onPier(al, sd)[q] - keep[q])) < clear)) continue;
      const stroll = rnd(k, seed + 2) < 0.45, a = rnd(k, seed + 3) * TAU + (stroll ? t * 0.5 * (rnd(k, seed + 5) < 0.5 ? 1 : -1) : 0), r = stroll ? 2.2 : 0, [x, z] = onPier(al, sd), turn = rnd(k, seed + 5) < 0.5 ? 1 : -1;
      put(from + put1++, x + Math.cos(a) * r, z + Math.sin(a) * r, stroll ? Math.atan2(-Math.sin(a) * turn, Math.cos(a) * turn) : rnd(k, seed + 4) * TAU, stroll ? ANIM.walk : ANIM.idle, stroll ? 1.1 : 0, deckY);
    }
  };
  const ships = () => m.galleons.view;
  const stageShip = (key, livery, x, z, heading, v = 0) => { const s = ships().add(key, livery, x, z, heading); s.berthed = false; Object.assign(s, { x, z, heading, v }); return s; };
  const dropShip = (key) => ships().remove(key);
  const sailOn = (s, v) => { s.x += Math.sin(s.heading) * v / 30; s.z += Math.cos(s.heading) * v / 30; s.v = v; };
  /** The guns the plan fires at picture `i` of `shot` (the music has a gun there too), or nothing. */
  const gun = (shot, i) => GUNS.find((g) => g[0] === shot && g[1] === i);

  // ================================================================= the shots: { pre (pictures run before the first kept), begin(), frame(i, n), end() }
  const S = F.shots;

  // ---- the world: from the face of a robot at the rail of the pier, a spiral — fast, once round and more, wider and
  // higher all the way: round the head of the pier, out over the sea and the volcano, north over the bay and the
  // Golden Cove, west over the mountains (the whole valley and the sea beyond it), south over the Secret Cove, and
  // round to the south-east, where everything is in the picture. (The owner found the first opening, one straight
  // pull-back, short of a "wow".)
  const H0 = onPier(112, -1.5), EYE = deckY + 1.14, END = [116, 6, 14]; // (the robot: in the open of the deck and in the sun, out of the shadow of the wheel's leg — a rail between the lens and it hides it)
  const SPIRAL = { from: 0.4 + TAU * 1.14, to: 0.4, r: [2.3, 470], up: [0.03, 0.44, 0.06], heart: [-30, 12, -30] }; // (from, to: where the lens is, round what it looks at — 0 east, a quarter turn south; up: how high it looks from, radians — at the start, a second and a half later, and what the rest of the shot adds; heart: the middle of the oasis)
  /** Where the spiral has the lens, `t` of the way out — 0: before the robot's face, 1: the whole world in the picture —, and what it looks at: [x, y, z, x, y, z]. */
  const spiralAt = (t) => {
    const Z = SPIRAL;
    // (how far round: slow for a breath on the robot's wave, then all but even to the end, which eases in; how far
    // out: quickly at first; how high: up at once — over the boards and the rails of the deck before it is as far
    // out as they stand, so that nothing ever comes between the lens and the robot — then a little more)
    const t1 = 0.07, t2 = 0.88, v = 2 / (1 + t2 - t1), turn = t < t1 ? (v * t * t) / (2 * t1) : t > t2 ? 1 - (v * (1 - t) ** 2) / (2 * (1 - t2)) : v * (t - t1 / 2);
    const wide = 1 - (1 - t) ** 2.3, d = Z.r[0] * (Z.r[1] / Z.r[0]) ** wide, a = lerp(Z.from, Z.to, clamp(turn)), up = lerp(Z.up[0], Z.up[1], ease(t / 0.17)) + Z.up[2] * ease((t - 0.17) / 0.6), k = ease((t - 0.12) / 0.62);
    // (what it looks at, and goes round: the robot, then the heart of the oasis — and at the very end, the fair)
    const e = ease((t - 0.86) / 0.14), cx = lerp(lerp(H0[0], Z.heart[0], k), END[0], e * 0.6), cy = lerp(lerp(EYE - 0.04, Z.heart[1], k), END[1], e * 0.6), cz = lerp(lerp(H0[1], Z.heart[2], k), END[2], e * 0.6);
    const x = cx + d * Math.cos(up) * Math.cos(a), z = cz + d * Math.cos(up) * Math.sin(a);
    // (never into a mountain: thirty metres over whatever lies under the lens)
    return [x, Math.max(cy + d * Math.sin(up), d > 40 ? world.data.heightAt(x, z) + 30 : -1e9), z, cx, cy, cz];
  };
  /** The far end of the spiral — the whole world in the picture: where the three short openings begin or end. */
  const WIDE = spiralAt(1);
  /** Who is about, seen from afar: the head of the pier (`keep`, `clear`: nobody within so far of that spot), its stem, the beach — and two ships out at sea, on opposite courses, that have words. */
  const people = (keep = null, clear = 2.6) => {
    deckCrowd(0, 46, 0, 11, keep, clear);
    for (let k = 0; k < 10; k++) { const [x, z] = onPier(12 + rnd(k, 21) * 56, (rnd(k, 22) - 0.5) * 5); put(46 + k, x, z, rnd(k, 23) < 0.5 ? EAST : EAST + Math.PI, ANIM.walk, 1.3, deckY); }
    for (let k = 0; k < 14; k++) put(56 + k, 43 + rnd(k, 31) * 6, -84 + rnd(k, 32) * 70, rnd(k, 33) * TAU, ANIM.idle);
  };
  const duel = () => { F.A = stageShip('filmA', 2, 256, -52, 0, 3.4); F.B = stageShip('filmB', 3, 292, 22, Math.PI, 3.4); };
  /** …and what they do, picture after picture: the strollers of the deck and of the stem walk on, the two ships sail on — and fire when the plan says (`shot`). */
  const peopleOn = (shot, i, keep = null, clear = 2.6) => {
    deckCrowd(0, 46, Math.max(0, i) / 30, 11, keep, clear);
    for (let q = 0; q < 10; q++) { const r = F.actors[46 + q].c.root, dir = Math.cos(r.rotation.y - EAST) > 0 ? 1 : -1; r.position.x += (U[0] * dir * 1.3) / 30; r.position.z += (U[1] * dir * 1.3) / 30; }
    if (!F.A || !F.B) return;
    sailOn(F.A, 3.4); sailOn(F.B, 3.4);
    const g = gun(shot, i);
    if (g) { const s = g[2] ? F.B : F.A; ships().fire(s.x, s.z, s.heading, 1, lay(34), 311 + i, { by: 1 + g[2] }); }
  };
  S.world = {
    begin() {
      plain(); clear(); cast(CAST);
      hero(H0[0], H0[1], Math.atan2(Math.cos(SPIRAL.from), Math.sin(SPIRAL.from)), deckY);
      people(H0, 5.2); // (nobody strolls between the lens and the robot)
      duel();
    },
    frame(i, n) {
      const t = Math.max(0, i) / (n - 1);
      cam(...spiralAt(t));
      if (i === 3) m.me.emote(0);
      if (i === 30 || i === 90) for (let q = 0; q < 46; q += 2) emote(q, (q / 2) % 2 ? 0 : 1);
      peopleOn('world', i, H0, 5.2);
      caption('One world · Open to all', (t - 0.84) / 0.07);
    },
    end() { dropShip('filmA'); dropShip('filmB'); F.A = F.B = null; plain(); },
  };

  // ---- the plunge (an opening of seven seconds): the same spiral the other way, nearly twice as fast — the whole
  // world in the picture, a word, and the lens falls round and down onto a robot on the pier, who waves as it comes
  S.plunge = {
    begin() {
      plain(); clear(); cast(CAST);
      hero(H0[0], H0[1], Math.atan2(Math.cos(SPIRAL.from), Math.sin(SPIRAL.from)), deckY);
      people(H0, 5.2);
      duel();
    },
    frame(i, n) {
      // (down in nine tenths of the shot, a little quicker at first than at the end; the rest of it on the robot)
      const t = clamp(Math.max(0, i) / (n - 1)), p = Math.min(1, (t / 0.9) ** 0.85);
      cam(...spiralAt(1 - p));
      if (i === n - 50) m.me.emote(0); // (its wave is on as the lens arrives)
      if (i === 24 || i === 96) for (let q = 0; q < 46; q += 2) emote(q, (q / 2) % 2 ? 0 : 1);
      peopleOn('plunge', i, H0, 5.2);
      hit('DROP IN', i, { gold: true });
    },
    end() { dropShip('filmA'); dropShip('filmB'); F.A = F.B = null; plain(); },
  };

  // ---- the broadside (an opening of seven seconds): between two galleons that sail west abreast, under the guns of
  // one — she fires at the lens, which is thrown back: out astern of the two as they hammer each other, then up
  // and away over the sea until the bay, the valley and the mountains are all in the picture
  S.broadside = {
    begin() {
      plain(); clear(); cast(CAST); away();
      people();
      F.A = stageShip('filmA', 0, 286, -50, -Math.PI / 2, 2.4); F.B = stageShip('filmB', 3, 286, -8, -Math.PI / 2, 2.4);
    },
    frame(i, n) {
      const A = F.A, B = F.B, t = clamp(Math.max(0, i) / (n - 1));
      sailOn(A, 2.4); sailOn(B, 2.4);
      const g = gun('broadside', i);
      if (g) { const s = g[2] ? B : A; ships().fire(s.x, s.z, s.heading, g[2] ? -1 : 1, lay(38), 500 + i, { by: 1 + g[2] }); }
      peopleOn('', i);
      // (the way of the lens: from under her guns — a kick back in the first second —, by a point astern of the two,
      // to where the whole world is in the picture; it looks at her side, then down the water between them, then
      // at the heart of the oasis)
      const q = clamp((t - 0.02) / 0.98), u = 0.1 * (1 - (1 - clamp(q / 0.12)) ** 2) + 0.9 * ease(q);
      // (her guns are a row a metre over the water, on her side: the lens is before the middle of it, low, and looks at it)
      const P0 = [A.x + 0.8, 1.9, A.z + 13.8], P1 = [A.x + 36, 9, A.z + 21], P2 = WIDE, B2 = (k) => (1 - u) ** 2 * P0[k] + 2 * u * (1 - u) * P1[k] + u * u * P2[k];
      const near = ease(u / 0.2), far = ease((u - 0.24) / 0.5), look = (a, b, c) => lerp(lerp(a, b, near), c, far);
      cam(B2(0), Math.max(1.4, B2(1)), B2(2), look(A.x + 0.8, A.x - 14, WIDE[3]), look(3.4, 5, WIDE[4]), look(A.z + 4.3, A.z + 21, WIDE[5]));
      hit('ONE WORLD', i - 168, { sub: 'open to all', gold: true });
    },
    end() { dropShip('filmA'); dropShip('filmB'); F.A = F.B = null; plain(); },
  };

  // ---- the lift-off (an opening of seven seconds): on the head of the pier, between two rows of robots, one runs at
  // the lens — the big wheel behind it —, somersaults over it, and the lens goes up after it like a rocket: the
  // pier, the bay, the valley fall away under it, rockets bursting on its way, until the whole world is in the picture
  const RUN = { side: -1.5, from: 109.9, off: 118.6, land: 123.2, lens: 120.9, speed: 9.4, jump: 18, high: 2.5 };
  S.liftoff = {
    pre: 4,
    begin() {
      plain(); clear(); cast(CAST); away();
      people(onPier(116, RUN.side), 7.6); // (the run is kept free)
      duel();
      // the two rows it runs between
      for (let k = 0; k < 16; k++) { const row = k % 2 ? 1 : -1, [x, z] = onPier(110.6 + Math.floor(k / 2) * 1.5, RUN.side + row * (3.0 + rnd(k, 71) * 0.5)); put(60 + k, x, z, NORTH + (row > 0 ? 0 : Math.PI), ANIM.idle, 0, deckY); }
      F.actors[83].c.setPaint(1); // (the one who runs: in gold)
    },
    frame(i, n) {
      const R = RUN, T0 = 24, t = clamp(Math.max(0, i) / (n - 1));
      // the runner: at the lens, off the deck at the second beat, once round in the air, down behind the lens — its arms up
      const k = i - T0, f = clamp(k / R.jump), al = k < 0 ? R.off + (k * R.speed) / 30 : lerp(R.off, R.land, f), [rx, rz] = onPier(al, R.side), ry = deckY + (k > 0 && k < R.jump ? Math.sin(f * Math.PI) * R.high : 0);
      put(83, rx, rz, EAST, k < 0 ? ANIM.run : k < R.jump ? ANIM.flip : ANIM.idle, k < 0 ? R.speed : 0, ry);
      if (k === R.jump + 2) emote(83, 11);
      for (let q = 0; q < 16; q++) if (i === Math.floor(q / 2) * 3 - 2) emote(60 + q, q % 3 ? 11 : 13); // (the rows cheer as it passes)
      if (i === 40 || i === 110) for (let q = 0; q < 46; q += 2) emote(q, (q / 2) % 2 ? 0 : 1);
      peopleOn('liftoff', i, onPier(116, R.side), 7.6);
      // rockets, from about the head of the pier: they burst round the lens on its way up
      if (i >= 16 && i <= 124 && i % 9 === 7) { const [x, z] = onPier(96 + rnd(i, 81) * 34, (rnd(i, 82) - 0.5) * 40); world.sparks.firework(x, deckY, z); }
      // the lens: low on the boards a little to one side of its way, looking at it come — and up at it as it goes
      // over —; from the moment it is over, up and away: straight up at first, then out over the sea
      const [lx, lz] = onPier(R.lens, R.side - 0.9), L = [lx, deckY + 0.42, lz], q = clamp((i - (T0 + 8)) / (n - 1 - (T0 + 8) - 14)), v = Math.sin((Math.PI / 2) * q) ** 1.5, h = v ** 1.7;
      const x = lerp(L[0], WIDE[0], h), y = lerp(L[1], WIDE[1], v), z = lerp(L[2], WIDE[2], h);
      const [wx, wz] = onPier(110, 0), far = ease((q - 0.05) / 0.6), up = Math.min(ry + 1.1, L[1] + Math.hypot(rx - lx, rz - lz) * 1.35 + 0.4); // (it does not look straight up: the robot leaves by the top of the picture)
      cam(x, y, z, lerp(lerp(rx, wx, ease(q / 0.06)), WIDE[3], far), lerp(lerp(up, deckY + 9, ease(q / 0.06)), WIDE[4], far), lerp(lerp(rz, wz, ease(q / 0.06)), WIDE[5], far));
      hit('ONE WORLD', i - 168, { sub: 'open to all', gold: true });
    },
    end() { F.actors[83]?.c.setPaint(0); dropShip('filmA'); dropShip('filmB'); F.A = F.B = null; plain(); },
  };

  // ---- a crowd runs down the pier, between the stalls, at the lens
  S.crowd = {
    pre: 8,
    begin() { plain(); clear(); cast(CAST); away(); },
    frame(i) {
      const t = (i + 8) / 30, front = 34 + t * 7.6;
      for (let k = 0; k < 70; k++) { const row = Math.floor(k / 5), c = k % 5, al = front - row * 1.75 - rnd(k, 41) * 0.8, sd = (c - 2) * 1.25 + (rnd(k, 42) - 0.5) * 0.5 + (row % 2) * 0.5, [x, z] = onPier(al, sd); put(k, x, z, EAST, ANIM.run, 7.6, deckY); }
      const [cx, cz] = onPier(front + 4.6 - t * 1.5, 0.7), [tx, tz] = onPier(front - 3, 0);
      cam(cx, deckY + 0.62, cz, tx, deckY + 1.25, tz);
      hit('UP TO 200', i, { sub: 'live players', big: true });
    },
    end() { plain(); },
  };

  // ---- the big wheel, from under it
  S.wheel = {
    begin() { plain(); clear(); cast(CAST); away(); },
    frame(i, n) { const t = clamp(i / (n - 1)), [wx, wz] = onPier(101, 0); cam(wx - 23 + t * 2.5, deckY + 1.0, wz + 9 - t * 3, wx + 2, deckY + 24 + t * 4, wz); hit('RIDE', i, { gold: true }); },
    end() { plain(); },
  };

  // ---- a race along the water's edge, the lens running beside it in the shallows
  S.race = {
    pre: 10,
    begin() { plain(); clear(); cast(CAST); away(); },
    frame(i) {
      const t = (i + 10) / 30, z0 = -84;
      for (let k = 0; k < 16; k++) { const lane = k % 8, go = 8.7 + rnd(k, 61) * 1.9, back = Math.floor(k / 8) * 3 + rnd(k, 62) * 2.4, x = 43 + lane * 0.8 + (rnd(k, 63) - 0.5) * 0.25, z = z0 + go * t - back; put(k, x, z, 0, ANIM.run, go); }
      const lead = z0 + 9.6 * t;
      cam(51.4, Math.max(0, ground(51.4, lead + 1.9)) + 0.45, lead + 1.9, 46, Math.max(0, ground(46, lead)) + 0.95, lead - 0.9);
      hit('RACE', i);
    },
    end() { plain(); },
  };

  // ---- a catch: something golden, far too big, held up at the rail — the sea it came from, and the island, behind it
  const FISHER = onPier(112, -22.6);
  S.fish = {
    pre: 60,
    begin() {
      plain(); clear(); cast(CAST);
      hero(FISHER[0], FISHER[1], NORTH + Math.PI, deckY);
      for (let k = 0; k < 8; k++) { const [ax, az] = onPier(112 + (k < 4 ? -1 : 1) * (1.9 + (k % 4) * 1.3), -22.4 + (k % 2) * 1.0); put(k, ax, az, NORTH + Math.PI + (k < 4 ? -0.35 : 0.35), ANIM.idle, 0, deckY); }
      const view = m.fishing.view;
      F.gear = view.gear(m.me.root, 4);
      view.hold(F.gear, 25, 339, 'gold');
    },
    frame(i, n) {
      const t = clamp(i / (n - 1)), sw = -1.3 + t * 2.6;
      if (i === -6) { m.me.emote(2); for (let k = 0; k < 8; k++) emote(k, k % 2 ? 0 : 2); }
      const [cx, cz] = onPier(112 + sw, -18.8);
      cam(cx, deckY + 0.7, cz, FISHER[0], deckY + 1.95, FISHER[1]);
      hit('FISH', i, { sub: '75 things to catch', gold: true });
    },
    end() { if (F.gear) m.fishing.view.remove(F.gear); F.gear = null; plain(); },
  };

  // ---- the arena, on its piles before the wall of thanks: fire, ice and lightning between four robots
  S.fight = {
    pre: 26,
    begin() {
      plain(); clear(); cast(CAST);
      // (what stands on the floor of the ring is the clock's doing — stones, trees, mounds: the four are put clear of
      // it; and for its second half the lens, which is in the ring then, looks from where the least stands about it
      // and nobody stands before it)
      const b = m.arena.brawl, list = coverAt(sharedNow() / 1000, []), spots = [0, 1, 2, 3].map((k) => { const [x, z, yaw] = corner(k, 4), [px, pz] = clearSpot(list, x, z); return [px, pz, yaw]; });
      // (how clear a place is to look from: how far from the lens, and from the first metres of what it looks
      // along, the nearest thing stands — a stone, a trunk, a mound, now or in the two seconds to come —, or a fighter)
      const soon = coverAt(sharedNow() / 1000 + 2.6, []);
      const clearOf = (a, d) => {
        const x = ARENA.x + Math.cos(a) * d, z = ARENA.z + Math.sin(a) * d, ux = -Math.cos(a), uz = -Math.sin(a);
        let least = 99;
        for (const c of [...list, ...soon]) { if (!(c.up > 0.15)) continue; const px = c.x - x, pz = c.z - z, along = Math.max(0, Math.min(9, px * ux + pz * uz)); least = Math.min(least, Math.hypot(px - ux * along, pz - uz * along) - c.r - (c.kind === 'tree' ? 0.7 : 0) + along * 0.25); }
        for (const [sx, sz] of spots) { const px = sx - x, pz = sz - z, along = Math.max(0, Math.min(6, px * ux + pz * uz)); least = Math.min(least, Math.hypot(px - ux * along, pz - uz * along) - 0.9 + along * 0.3); }
        return least;
      };
      const pick = (from, to, d) => { let best = from, most = -1e9; for (let a = from; a <= to; a += 0.1) { const v = Math.min(clearOf(a, d), clearOf(a + 0.35, d), clearOf(a + 0.7, d)); if (v > most + 1e-6) { most = v; best = a; } } return best; };
      F.look = [Math.PI + 0.62, pick(0.3, 0.3 + TAU - 0.8, 11.6)]; // (the first half from over the gate, to one side: the whole ring, and the benches across it)
      hero(spots[0][0], spots[0][1], spots[0][2], ARENA.floor);
      F.rivals = [[1, 'storm'], [2, 'cryo'], [3, 'guard']].map(([k, cls]) => { put(k, spots[k][0], spots[k][1], spots[k][2], ANIM.idle, 0, ARENA.floor); const p = F.actors[k].c.root.position, at = { x: p.x, y: p.y, z: p.z, yaw: spots[k][2] }; b.link.rival(100 + k, { name: '', cls, at: () => at }); return { id: 100 + k, at }; });
      // the gallery: the benches full — two seats in three —, the others standing behind the wall, on the side of the gate
      let k = 8;
      world.seats.filter((s) => Math.hypot(s.x - ARENA.x, s.z - ARENA.z) < ARENA.deck + 1 && Math.abs(s.y - ARENA.floor) < 2.5).forEach((s, q) => { if (q % 3 !== 2 && k < 48) put(k++, s.x, s.z, s.yaw, ANIM.sit, 0, s.y); });
      for (let q = 0; q < 16 && k < 64; q++) { const a = Math.PI - 1.15 + (q / 15) * 2.3; put(k++, ARENA.x + Math.cos(a) * 14.7, ARENA.z + Math.sin(a) * 14.7, Math.atan2(-Math.cos(a), -Math.sin(a)), ANIM.idle, 0, ARENA.floor); }
      F.crowd = [8, k];
      b.here = true; b.live = false; b.begin();
      b.link.setClass('pyro');
    },
    frame(i, n) {
      const b = m.arena.brawl, link = b.link, h = link.hero, p = player.pos, R = F.rivals, to = (a, c) => { const dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz) || 1; return { x: a.x, y: a.y + 1.15, z: a.z, dx: dx / d, dy: 0, dz: dz / d, px: c.x, pz: c.z }; };
      const mine = (slot, c) => { h.ready.fill(0); h.busyUntil = 0; h.energy = h.energyMax; link.cast(slot, to(p, c)); };
      const theirs = (k, slot, c) => link.ghostCast(R[k].id, slot, to(R[k].at, c));
      const me = { x: p.x, y: p.y, z: p.z }, mid = { x: ARENA.x, y: ARENA.floor, z: ARENA.z };
      // (what is cast, and when: so that there is always something in the air)
      const plan = { '-24': () => mine(5, mid), '-14': () => theirs(0, 5, mid), '-6': () => theirs(1, 4, mid), 0: () => { mine(3, R[1].at); theirs(2, 1, me); }, 4: () => theirs(0, 1, R[2].at), 9: () => mine(1, R[0].at), 12: () => theirs(1, 1, me), 16: () => theirs(2, 4, mid), 20: () => { mine(2, R[2].at); theirs(0, 3, mid); }, 24: () => theirs(1, 3, mid), 28: () => mine(1, R[1].at), 32: () => theirs(0, 1, me), 36: () => { mine(3, R[0].at); theirs(1, 5, mid); }, 42: () => theirs(2, 5, mid) };
      plan[i]?.();
      if (i % 5 === 0 && i >= 0) mine(0, R[(i / 5) % 3].at);
      for (let k = F.crowd[0]; k < F.crowd[1]; k++) if (F.actors[k].anim !== ANIM.sit && (i + 26 + k * 3) % 40 === 0) emote(k, k % 3 === 0 ? 5 : 0); // (those who stand; who sits, watches)
      // (first the arena as it is dressed, from over the gallery: its floor of sand, its fires, its benches full; then from inside the ring, by its wall, low)
      const t = clamp(i / (n - 1)), second = i >= n / 2, a = second ? F.look[1] + (t - 0.5) * 1.4 : F.look[0] - t * 0.7, d = second ? 11.6 : 21.5;
      cam(ARENA.x + Math.cos(a) * d, ARENA.floor + (second ? 1.9 : 8.8), ARENA.z + Math.sin(a) * d, ARENA.x - Math.cos(a) * (second ? 1.5 : 2.5), ARENA.floor + (second ? 1.5 : 0.6), ARENA.z - Math.sin(a) * (second ? 1.5 : 2.5));
      hit('FIGHT', i, { gold: true });
    },
    end() { const b = m.arena.brawl; for (const r of F.rivals || []) b.link.drop(r.id); F.rivals = null; b.here = false; b.live = false; b.begin(); plain(); },
  };

  // ---- under sail: one of the fleet, all of her, from the water off her bow
  S.sail = {
    begin() { plain(); clear(); away(); },
    frame(i, n) { const t = clamp(i / (n - 1)), f = m.galleons.fleet[0].ship, s = Math.sin(f.heading), c = Math.cos(f.heading), side = 30 - t * 5, ahead = 30 - t * 14; cam(f.x + s * ahead + c * side, 1.6 + t * 1.6, f.z + c * ahead - s * side, f.x + s * 1, 12.5, f.z + c * 1); hit('SAIL', i); },
    end() { plain(); },
  };

  // ---- broadsides, out at sea: two ships abreast, the guns of each in turn — the one seen from the water between
  // them (the fair behind her), then the other (the open sea behind her), then both from above as the second goes down
  S.fire = {
    begin() { plain(); clear(); away(); F.A = stageShip('filmA', 2, 272, -34, 0, 2.4); F.B = stageShip('filmB', 1, 314, -34, 0, 2.4); },
    frame(i, n) {
      const A = F.A, B = F.B, one = Math.round(n / 3), two = Math.round((2 * n) / 3); // (a third of the shot each: the one, the other, both from above)
      sailOn(A, 2.4); sailOn(B, i >= two ? 0.8 : 2.4);
      const g = gun('fire', i);
      if (g) { const s = g[2] ? B : A; ships().fire(s.x, s.z, s.heading, g[2] ? -1 : 1, lay(38), 900 + i, { by: 1 + g[2] }); }
      if (i === two) B.down = 0;
      const t = clamp(i / (n - 1));
      if (i < one) cam(A.x + 30, 2.0, A.z + 13 - i * 0.14, A.x, 7.5, A.z + 1);
      else if (i < two) cam(B.x - 28, 3.0, B.z - 13 + (i - one) * 0.12, B.x, 7, B.z + 1);
      else cam(B.x + 32 - t * 6, 23 - t * 4, B.z - 30, (A.x + B.x) / 2 + 6, 3, (A.z + B.z) / 2 + 4);
      hit('FIRE!', i, { gold: true });
    },
    end() { dropShip('filmA'); dropShip('filmB'); plain(); },
  };

  // ---- Mostly Up: robots hop from stone to stone, fifty metres over the valley — the beach, the pier and the sea far below
  S.climb = {
    begin() { plain(); clear(); cast(CAST); away(); F.course = world.games.course || []; },
    frame(i, n) {
      const C = F.course, N = C.length, t = (i + 30) / 30, k0 = Math.floor(N * 0.58);
      if (N < 12) return;
      for (let q = 0; q < 7; q++) { const u = k0 + ((t * 2.3 + q * 1.25) % 9), a = C[Math.min(N - 1, Math.floor(u))], b = C[Math.min(N - 1, Math.floor(u) + 1)], f = u % 1, hop = Math.sin(f * Math.PI) * 0.9; put(q, lerp(a.x, b.x, f), lerp(a.z, b.z, f), Math.atan2(b.x - a.x, b.z - a.z), f > 0.1 && f < 0.9 ? ANIM.jump : ANIM.idle, 3, lerp(a.y, b.y, f) + hop); }
      // (from beside the stones, a little over them and further from the middle of the climb: they hop past, the valley below)
      const s0 = C[k0 + 2], s1 = C[k0 + 7], mx = (s0.x + s1.x) / 2, mz = (s0.z + s1.z) / 2, ox = mx - CLIMB.x, oz = mz - CLIMB.z, ol = Math.hypot(ox, oz) || 1, k = clamp(i / (n - 1));
      cam(mx + (ox / ol) * (7.5 - k * 1.5) - (oz / ol) * 5, (s0.y + s1.y) / 2 + 2.6, mz + (oz / ol) * (7.5 - k * 1.5) + (ox / ol) * 5, mx + (oz / ol) * 3, (s0.y + s1.y) / 2 + 0.4, mz - (ox / ol) * 3);
      hit('JUMP', i);
    },
    end() { plain(); },
  };

  // ---- a dance on the pier, under fireworks — and a cloud that should not be there
  const FLOOR = onPier(116, 1);
  S.dance = {
    pre: 62, // (a rocket takes a second and a half to climb: the first ones leave before the picture is kept)
    begin() { plain(); clear(); cast(CAST); away(); for (let k = 0; k < 40; k++) { const row = Math.floor(k / 8), c = k % 8, [x, z] = onPier(118.5 - row * 2.0, (c - 3.5) * 1.75 + (row % 2) * 0.85 + 1); put(k, x, z, EAST, ANIM.idle, 0, deckY); } },
    frame(i, n) {
      const t = clamp(i / (n - 1));
      if (i === -22 || i === 14) for (let k = 0; k < 40; k++) emote(k, 1);
      if (i <= 6 && (i + 62) % 3 === 0) { const [x, z] = onPier(58 + rnd(i + 99, 81) * 26, (rnd(i + 99, 82) - 0.5) * 34); world.sparks.firework(x, deckY, z); }
      if (i === -10) { const [x, z] = onPier(64, -30); world.sparks.mushroom(x, 0.5, z); }
      const [cx, cz] = onPier(124.2 - t * 0.8, 3.2 - t * 5);
      cam(cx, deckY + 0.7, cz, FLOOR[0], deckY + 2.5, FLOOR[1]);
      hit('DANCE', i, { gold: true });
    },
    end() { plain(); },
  };

  // ---- game after game: the arch of each, half a beat, robots running in under it
  S.games = {
    begin() { plain(); clear(); cast(CAST); away(); F.gates = Object.entries(m.extras || {}).filter(([, g]) => g && g.gate && Number.isFinite(g.gate.x)).map(([id, g]) => ({ id, ...g.gate })); },
    frame(i, n) {
      const each = BEAT / 2, k = Math.floor(Math.max(0, i) / each), g = F.gates[(k * 5) % Math.max(1, F.gates.length)], f = (Math.max(0, i) % each) / each;
      if (g) {
        const yaw = g.yaw || 0, y = g.y ?? ground(g.x, g.z), bx = -Math.sin(yaw), bz = -Math.cos(yaw), side = (k % 2 ? 1 : -1) * 2.6;
        if (i % each === 0) { clear(); for (let q = 0; q < 5; q++) put(q, g.x + bx * (2.4 + q * 0.9) + Math.cos(yaw) * (q - 2) * 1.1, g.z + bz * (2.4 + q * 0.9) - Math.sin(yaw) * (q - 2) * 1.1, yaw, ANIM.run, 6, null); }
        for (let q = 0; q < 5; q++) { const a = F.actors[q].c.root.position; a.x += Math.sin(yaw) * 0.2; a.z += Math.cos(yaw) * 0.2; a.y = ground(a.x, a.z); }
        cam(g.x + bx * (9 - f * 2.2) + Math.cos(yaw) * side, y + 1.5, g.z + bz * (9 - f * 2.2) - Math.sin(yaw) * side, g.x, y + 2.5, g.z);
      }
      hit(i < 2 * BEAT ? 'GAMES' : i < 4 * BEAT ? 'AND GAMES' : 'AND MORE', i % (2 * BEAT), { shake: 0.7, hold: 9 });
    },
    end() { plain(); },
  };

  // ---- everybody, in the shape of a heart on the planks of the pier, waving at the lens as it lifts away
  const HEART = onPier(116.5, 0.5);
  S.together = {
    pre: 10,
    begin() {
      plain(); clear(); cast(CAST); away();
      const s = 0.47;
      for (let k = 0; k < CAST; k++) { const inner = k >= 48, a = ((inner ? k - 48 : k) / (inner ? CAST - 48 : 48)) * TAU, ring = inner ? 0.7 : 1, hx = 16 * Math.sin(a) ** 3, hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a), [x, z] = onPier(116.5 - (hy + 2.5) * s * ring, 0.5 + hx * s * ring); put(k, x, z, EAST, ANIM.idle, 0, deckY); }
    },
    frame(i, n) {
      const t = clamp(i / (n - 1)), e = ease(t), h = lerp(8.5, 27, e);
      if (i === -8 || i === 16) for (let k = 0; k < CAST; k++) emote(k, k % 5 === 0 ? 2 : 0);
      const [cx, cz] = onPier(116.5 + h * 0.2, 0.5 + (t - 0.5) * 1.5);
      cam(cx, deckY + h, cz, HEART[0], deckY + 0.5, HEART[1]);
      hit('TOGETHER', i);
    },
    end() { plain(); },
  };

  // ---- two last words, from the air out at sea: the galleons at anchor under the lens, the bay beyond
  S.free = {
    begin() { plain(); clear(); cast(CAST); away(); deckCrowd(0, 46, 2, 11); },
    frame(i, n) { const t = clamp(i / (n - 1)); cam(452 - t * 26, 84 - t * 6, 196 - t * 18, 150, 8, 10); hit(i < BEAT ? 'FREE' : 'NOW', i % BEAT, { gold: i >= BEAT, hold: 10 }); },
    end() { plain(); },
  };

  // ---- the name, over the whole of it (the lens looks over the fair: the name is above it, the fair under the name)
  S.title = {
    begin() { plain(); clear(); cast(CAST); away(); deckCrowd(0, 46, 3, 11); },
    frame(i, n) { const t = clamp(i / (n - 1)); cam(438 + t * 12, 234 + t * 6, 157 + t * 8, END[0], END[1] + 80, END[2]); title(1, i); el('.f3-flash').style.opacity = String([0.9, 0.4, 0.12, 0][Math.min(3, Math.max(0, i))]); },
    end() { plain(); },
  };

  F.begin = (name) => { F.cur = S[name]; try { F.cur.begin?.(); } catch (e) { console.error(`[film] ${name} begin: ${e.message}`); } return F.cur.pre || 0; };
  F.frame = (name, i, n) => { try { S[name].frame(i, n); return ''; } catch (e) { return `${e.message} ${(e.stack || '').split('\n')[1] || ''}`; } };
  F.end = (name) => { try { S[name].end?.(); } catch (e) { console.error(`[film] ${name} end: ${e.message}`); } };
}
