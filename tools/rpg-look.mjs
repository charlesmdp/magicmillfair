// Dev tool: looks at the RPG's powers (src/rpg/play/Fx.js) and at their icons (src/rpg/ui/Icons.js), and writes
// pictures of them. The game is opened on a development server, the robot put on open ground in the West Wilds with
// a few machines that stand still in front of it; each power is cast and pictured at a few instants, with the
// page's clock slowed down. (The engine's clock is performance.now: slowed, everything is — the rules, the effects,
// the world. It is the only way to judge something that lasts a third of a second, above all on a machine without a
// graphics card, where the game makes ten pictures a second.)
// usage: node tools/rpg-look.mjs [--only=fireball,meteor,icons,parts,machines] [--fams=sentry,ripper] [--size=960x600] [--q=low]
// Output: tools/preview/rpg-look/<power>-<n>.png, icons.png (every icon, large and at the size of the bar) and
// parts.png (the pictures of the components: every place of the shell in every rarity), machines-<family>-<n>.png
// (each family of machines coming at the robot, striking, falling: a plain one and one of each rank)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { stubOutside } from './lib/outside.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools/preview/rpg-look');
fs.mkdirSync(OUT, { recursive: true });
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2).split(/=(.*)/s).slice(0, 2)));
const only = (opt.only || '').split(',').filter(Boolean), want = (name) => !only.length || only.includes(name);
const [W, H] = (opt.size || '960x600').split('x').map(Number);

// What is looked at: a class, one of its powers (0 and 1: the two buttons of the mouse; 2 to 4: the keys 1 2 3; 5:
// the key F), the machines put in front of the robot (how far, how many), how slow the clock (a share of real time),
// and the pictures: `shots` of them, one every `each` frames. `again`: the power is cast so many times in a row,
// pictured each time (a lash that is held, the three swings of the hammer — with `rest` frames at full speed between
// two). `first`: powers cast before, at full speed (a fire to set, for what makes burning machines burst). `then`:
// powers cast after, each [slot, slow, shots, each] and pictured too (what a power that lasts does to the others).
// `back`: the camera stands that much further behind (what is tall, or wide). `power`: one the class knows and does
// not wear as delivered — it is put in that slot.
let SPOT = [0, 0]; // where the robot stands: open ground on the land of the machines, nothing in the way of the camera (found once the game is there)
const LOOKS = [
  { cls: 'pyro', slot: 0, far: 9, n: 3, slow: 0.12, again: 3, shots: 1, each: 2 },
  { cls: 'pyro', slot: 1, far: 9, n: 3, slow: 0.1, shots: 6, each: 2 },
  { cls: 'pyro', slot: 2, far: 6, n: 3, slow: 0.1, shots: 4, each: 1 },
  { cls: 'pyro', slot: 3, far: 9, n: 3, slow: 0.12, shots: 8, each: 2 },
  { cls: 'pyro', slot: 4, far: 7, n: 4, slow: 0.1, shots: 4, each: 2, first: [1] },
  { cls: 'pyro', slot: 5, far: 11, n: 5, slow: 0.25, shots: 12, each: 3, back: 4 },
  { cls: 'pyro', slot: 2, power: 'flamewall', far: 9, n: 5, slow: 0.25, shots: 10, each: 3, back: 3 },
  { cls: 'storm', slot: 0, far: 9, n: 3, slow: 0.15, again: 6, shots: 1, each: 3 },
  { cls: 'storm', slot: 1, far: 9, n: 5, slow: 0.1, shots: 3, each: 1 },
  { cls: 'storm', slot: 2, far: 7, n: 4, slow: 0.3, shots: 3, each: 7 },
  { cls: 'storm', slot: 3, far: 9, n: 3, slow: 0.1, shots: 7, each: 2 },
  { cls: 'storm', slot: 4, far: 9, n: 3, slow: 0.1, shots: 3, each: 1 },
  { cls: 'storm', slot: 5, far: 7, n: 5, slow: 0.3, shots: 8, each: 2 },
  { cls: 'storm', slot: 2, power: 'rod', far: 9, n: 4, slow: 0.3, shots: 8, each: 3, back: 3 },
  { cls: 'guard', slot: 0, far: 2.6, n: 3, slow: 0.025, again: 3, rest: 4, shots: 4, each: 1 },
  { cls: 'guard', slot: 1, far: 6, n: 3, slow: 0.12, shots: 4, each: 1 },
  { cls: 'guard', slot: 2, far: 6, n: 2, slow: 0.15, shots: 3, each: 2 },
  { cls: 'guard', slot: 3, far: 6, n: 2, slow: 0.2, shots: 3, each: 3 },
  { cls: 'guard', slot: 4, far: 6, n: 4, slow: 0.1, shots: 6, each: 2 },
  { cls: 'guard', slot: 5, far: 2.6, n: 3, slow: 0.1, shots: 5, each: 2, then: [[0, 0.025, 4, 1], [0, 0.025, 4, 1]] },
  { cls: 'guard', slot: 2, power: 'whirl', far: 3, n: 5, slow: 0.25, shots: 8, each: 2 },
  { cls: 'cryo', slot: 0, far: 9, n: 3, slow: 0.12, again: 3, shots: 1, each: 2 },
  { cls: 'cryo', slot: 1, far: 9, n: 3, slow: 0.1, shots: 6, each: 2 },
  { cls: 'cryo', slot: 2, far: 6, n: 3, slow: 0.1, shots: 4, each: 1 },
  { cls: 'cryo', slot: 3, far: 5, n: 4, slow: 0.15, shots: 5, each: 2 },
  { cls: 'cryo', slot: 4, far: 9, n: 5, slow: 0.3, shots: 8, each: 3, back: 3 },
  { cls: 'cryo', slot: 5, far: 6, n: 5, slow: 0.2, shots: 6, each: 2, back: 3 },
  { cls: 'void', slot: 0, far: 2.6, n: 3, slow: 0.025, again: 3, rest: 4, shots: 4, each: 1 },
  { cls: 'void', slot: 1, far: 8, n: 3, slow: 0.12, shots: 4, each: 1 },
  { cls: 'void', slot: 2, far: 9, n: 5, slow: 0.1, shots: 3, each: 1 },
  { cls: 'void', slot: 3, far: 10, n: 5, slow: 0.2, shots: 7, each: 2, back: 3 },
  { cls: 'void', slot: 5, far: 11, n: 5, slow: 0.25, shots: 12, each: 3, back: 4 },
  { cls: 'void', slot: 4, power: 'devourer', far: 9, n: 4, slow: 0.3, shots: 6, each: 5 },
];

const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5216, strictPort: false, host: '127.0.0.1' } });
await server.listen();
const port = server.httpServer.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-vsync'] });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await stubOutside(context);
const page = await context.newPage();
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|GPU stall|GL Driver/.test(m.text())) logs.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => logs.push(`${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' ')}`));
// (a development page gets the RPG at /rpg whatever the owner's switches say; shot=1 hides the HUD)
await page.goto(`http://127.0.0.1:${port}/rpg?shot=1&walk=1&q=${opt.q || 'low'}`);
const ok = await page.waitForFunction(() => window.__mmf && window.__mmf.ready && window.__mmf.player && window.__mmf.rpg, null, { timeout: 280000 }).then(() => true, () => false);
if (!ok) console.log('the game did not load');

const ev = (fn, arg) => page.evaluate(fn, arg);
// (the flattest place of the land's middle that is furthest from its rocks — looking west from it, the way the camera does)
if (ok) SPOT = await ev(() => {
  const z = window.__mmf.rpg.fight.lands.cur.zone;
  let best = [z.cx, z.cz], most = -1e9;
  for (let x = z.cx - 60; x <= z.cx + 80; x += 10) for (let q = z.cz - 80; q <= z.cz + 80; q += 10) {
    const rock = Math.min(...z.rocks.map((r) => Math.hypot(r.x - x - -14, r.z - q) - r.r)), h = z.heightAt(x, q);
    let rough = 0;
    for (let d = 4; d <= 24; d += 4) rough = Math.max(rough, Math.abs(z.heightAt(x - d, q) - h), Math.abs(z.heightAt(x, q + d * 0.5) - h), Math.abs(z.heightAt(x, q - d * 0.5) - h), Math.abs(z.heightAt(x + d * 0.4, q) - h));
    const score = Math.min(rock, 30) - rough * 9;
    if (score > most) { most = score; best = [x, q]; }
  }
  return best;
});
const frames = (n) => ev((n) => { const app = window.__mmf, target = app.frames + n; return new Promise((res) => { const tick = () => (app.frames >= target ? res() : requestAnimationFrame(tick)); tick(); }); }, n);
const shot = async (name) => { await page.screenshot({ path: path.join(OUT, `${name}.png`) }); };
const slow = (k) => ev((k) => { window.__k = k; }, k);
/** The robot of that class on the spot, the camera behind it, and `n` machines that stand still `far` m in front. → the names of its powers */
const stand = async (cls, far, n, back = 0, slot = 0, power = null) => {
  await ev(([cls, spot, back, slot, power]) => {
    const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, h = f.link.hero;
    inst.camps.splice(0); // (the territory's own camps are put away: nothing else comes)
    for (const m of inst.monsters) m.dead = true;
    inst.shots.length = 0; inst.zones.length = 0; inst.strikes.length = 0; inst.domes.length = 0;
    for (const held of f.fx.auras) held.until = 0; // (and what a power that lasts still draws: the next one is pictured alone)
    a.player.teleport(spot[0], spot[1], 0);
    const land = inst.land; inst.land = null; inst.setClass(1, cls); inst.land = land; // (out here the rules would refuse: by hand)
    if (power) h.slots[slot] = power;
    h.integrityMax = h.integrity = 1e6; h.swings = 0;
    a.rig.snap(a.player.pos, Math.PI / 2); a.rig.pitch = -0.22; a.rig.distance = 7.5 + back;
  }, [cls, SPOT, back, slot, power]);
  await frames(5); // (the camera settles: the machines are put where it looks)
  return ev(([far, n]) => {
    const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, p = a.player.pos, d = a.engine.camera.getWorldDirection(a.engine.camera.position.clone());
    const l = Math.hypot(d.x, d.z), fx = d.x / l, fz = d.z / l;
    for (let k = 0; k < n; k++) {
      const side = (k - (n - 1) / 2) * 2.6, m = inst.spawn('spider', p.x + fx * (far + (k % 2) * 1.5) - fz * side, p.z + fz * (far + (k % 2) * 1.5) + fx * side, {});
      m.hp = m.hpMax = 1e6; m.target = 0; m.next = 1e9; m.def = { ...m.def, aggro: 0, speed: 0 };
    }
    return f.link.hero.slots;
  }, [far, n]);
};
/** Casts the power of that slot at the machine in the middle. → what the rules answered */
const cast = (slot) => ev((slot) => {
  const a = window.__mmf, f = a.rpg.fight, h = f.link.hero, p = a.player.pos, ms = f.link.inst.monsters.filter((m) => !m.dead), m = ms[Math.floor(ms.length / 2)];
  h.ready.fill(0); h.busyUntil = 0; h.energy = h.energyMax;
  f._aim();
  if (m) { const dx = m.x - p.x, dy = m.y + m.height * 0.5 - (p.y + 1.15), dz = m.z - p.z, l = Math.hypot(dx, dy, dz); Object.assign(f.aim, { dx: dx / l, dy: dy / l, dz: dz / l, px: m.x, pz: m.z }); }
  const r = f.link.cast(slot, f.aim);
  if (r.ok) { f.pose = 0.3; f.poseYaw = Math.atan2(f.aim.dx, f.aim.dz); }
  return r;
}, slot);

if (ok) {
  // the clock of the page, slowed at will
  await ev(() => {
    const real = performance.now.bind(performance);
    let base = real(), virt = base;
    window.__k = 1;
    performance.now = () => { const r = real(); virt += (r - base) * window.__k; base = r; return virt; };
  });
  if (want('icons')) {
    const { n, tall } = await ev(async () => {
      const { iconOf } = await import('/src/rpg/ui/Icons.js'), { POWERS } = await import('/src/rpg/tables/powers.js');
      const sheet = document.createElement('div');
      sheet.id = 'icons-sheet';
      sheet.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#2a2d3a;display:flex;flex-wrap:wrap;gap:10px;padding:14px;align-content:flex-start';
      for (const [id, p] of Object.entries(POWERS)) {
        const box = document.createElement('div'), src = iconOf({ id, ...p });
        box.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px;color:#fff;font:11px system-ui';
        box.innerHTML = `<img src="${src}" width="128" height="128"><div style="display:flex;gap:6px;align-items:center"><img src="${src}" width="60" height="60"><span>${p.name}</span></div>`;
        sheet.append(box);
      }
      document.body.append(sheet);
      return { n: sheet.children.length, tall: sheet.scrollHeight };
    });
    // (there are more of them than a picture of the game holds: this one is as tall as they need)
    if (tall > H) await page.setViewportSize({ width: W, height: tall });
    await frames(2);
    await shot('icons');
    await ev(() => document.getElementById('icons-sheet').remove());
    if (tall > H) { await page.setViewportSize({ width: W, height: H }); await frames(2); }
    console.log(`icons: ${n} of them → icons.png`);
  }
  // the components: each place of the shell in each rarity, large and at the size of the bag — then what is made for fire, lightning, force
  if (want('parts')) {
    const { n, tall } = await ev(async () => {
      const { partIconOf } = await import('/src/rpg/ui/Icons.js'), { SLOTS, SLOT_NAMES, RARITIES } = await import('/src/rpg/tables/items.js');
      const sheet = document.createElement('div');
      sheet.id = 'parts-sheet';
      sheet.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#2a2d3a;display:grid;grid-template-columns:repeat(6,1fr);gap:8px 6px;padding:8px;align-content:start;color:#fff;font:10.5px system-ui';
      const cell = (src, label) => { const box = document.createElement('div'); box.style.cssText = 'display:flex;gap:6px;align-items:flex-end'; box.innerHTML = `<img src="${src}" width="84" height="84"><div><img src="${src}" width="44" height="44"><br>${label}</div>`; sheet.append(box); };
      RARITIES.forEach((r, i) => { for (const slot of SLOTS) cell(partIconOf(slot, r.color, i), `${r.name}<br>${SLOT_NAMES[slot]}`); });
      for (const element of ['fire', 'lightning', 'force']) for (const slot of ['reactor', 'arms']) cell(partIconOf(slot, RARITIES[2].color, 2, element), `Rare, ${element}<br>${SLOT_NAMES[slot]}`);
      document.body.append(sheet);
      return { n: sheet.children.length, tall: sheet.scrollHeight };
    });
    if (tall > H) await page.setViewportSize({ width: W, height: tall });
    await frames(2);
    await shot('parts');
    await ev(() => document.getElementById('parts-sheet').remove());
    if (tall > H) { await page.setViewportSize({ width: W, height: H }); await frames(2); }
    console.log(`parts: ${n} of them → parts.png`);
  }
  // the machines themselves: each family, a plain one and one of each rank, come at the robot, strike it, and fall
  if (want('machines')) {
    const fams = (opt.fams || '').split(',').filter(Boolean);
    for (const [fam, far, back] of [['spider', 8, 0], ['drone', 11, 1], ['golem', 9, 2], ['warden', 14, 6], ['gunner', 12, 0], ['raider', 13, 1], ['icebreaker', 15, 6],
      ['sentry', 12, 1], ['bombard', 16, 3], ['fabricator', 12, 2], ['roller', 12, 0], ['ripper', 13, 2], ['crawler', 14, 3], ['stinger', 10, 0], ['pouncer', 12, 1], ['mender', 12, 1], ['thumper', 13, 1]]) {
      if (fams.length && !fams.includes(fam)) continue;
      await stand('guard', 0, 0, back);
      await slow(1); await frames(4);
      await ev(async (fam) => { const f = window.__mmf.rpg.fight; await f.monsters.loading; await f.monsters.want(f.link.inst.families[fam].shape); }, fam); // (a later land's family: its model is asked for)
      const put = await ev(([fam, far]) => {
        const a = window.__mmf, f = a.rpg.fight, inst = f.link.inst, p = a.player.pos, d = a.engine.camera.getWorldDirection(a.engine.camera.position.clone());
        const l = Math.hypot(d.x, d.z), fx = d.x / l, fz = d.z / l, n = inst.families[fam].boss ? 1 : 4;
        for (let k = 0; k < n; k++) {
          const side = (k - (n - 1) / 2) * 3.2, m = inst.spawn(fam, p.x + fx * far - fz * side, p.z + fz * far + fx * side, n > 1 ? { rank: k, mods: [] } : {});
          m.hp = m.hpMax = 1e6;
        }
        return { rigs: Object.keys(f.monsters.rigs).join(), n };
      }, [fam, far]);
      await slow(0.3);
      let k = 0;
      for (let n = 0; n < 12; n++) { await frames(4); await shot(`machines-${fam}-${k++}`); }
      await ev(() => { const inst = window.__mmf.rpg.fight.link.inst; for (const m of inst.monsters) if (!m.dead) inst._hurt(m, 1e9, 1); });
      for (let n = 0; n < 5; n++) { await frames(2); await shot(`machines-${fam}-${k++}`); }
      await slow(1);
      console.log(`machines, ${fam}: ${k} pictures (models: ${put.rigs || 'none'})`);
    }
  }
  // (which power is which is read in the game's own tables: this follows them when they change)
  const kits = await ev(async () => { const { CLASSES } = await import('/src/rpg/tables/powers.js'); return Object.fromEntries(Object.entries(CLASSES).map(([k, c]) => [k, c.slots])); });
  for (const look of LOOKS) {
    const name = look.power || kits[look.cls]?.[look.slot];
    if (!name || !want(name)) continue;
    await stand(look.cls, look.far, look.n, look.back, look.slot, look.power);
    await slow(1); await frames(10);
    for (const before of look.first || []) { await cast(before); await frames(14); }
    let k = 0, last = null;
    for (let c = 0; c < (look.again || 1); c++) {
      await slow(look.slow);
      last = await cast(look.slot);
      for (let n = 0; n < look.shots; n++) { await frames(look.each); await shot(`${name}-${k++}`); }
      if (look.rest) { await slow(1); await frames(look.rest); } // (the next one: once this one is over)
    }
    for (const [slot, k2, shots, each] of look.then || []) {
      await slow(1); await frames(4);
      await slow(k2);
      await cast(slot);
      for (let n = 0; n < shots; n++) { await frames(each); await shot(`${name}-${k++}`); }
    }
    await slow(1);
    console.log(`${name}: ${last.ok ? `${k} pictures` : `refused (${last.why})`}`);
  }
}
if (logs.length) console.log([...new Set(logs)].slice(0, 10).join('\n'));
console.log(`→ ${path.relative(ROOT, OUT)}/`);
await browser.close();
await server.close();
process.exit(0);
