// Dev tool: how hard the RPG is, in figures — without a browser. A simple player (it aims at the nearest machine,
// casts what is ready, backs away from what bites — or walks up to it, when its class fights hand to hand —, dashes
// out of a slam's ring) plays each class through camps of
// the territory, then against its Guardian, by the game's own rules (src/rpg/core) on the real ground. Printed:
// how long a camp takes (and how many it could not end in 150 s), what it costs the hero, how often the hero falls,
// how fast it gains levels, how the Guardian's fight goes. It plays worse than a person who aims and dodges well: read the figures as a floor.
// usage: node tools/rpg-balance.mjs [--runs=24] [--level=1] [--slots=6]
// (--slots=5: the player leaves its sixth power alone — what that power changes is the difference between the two)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeZone } from '../src/rpg/core/zone.js';
import { Instance, STATE } from '../src/rpg/core/instance.js';
import { TERRITORIES } from '../src/rpg/tables/territories.js';
import { TUNING } from '../src/rpg/tables/tuning.js';
import { POWERS, CLASSES } from '../src/rpg/tables/powers.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const RUNS = +(opt.runs || 24), LEVEL = +(opt.level || 1), SLOTS = +(opt.slots || 6);
// (the land of the first territory, made from its seed as the page makes it)
const ZONE = makeZone(TERRITORIES.ash.zone), ground = ZONE.ground;
const LAND = { ...TERRITORIES.ash, box: ZONE.box, entry: ZONE.entry }, RUN = 8.2;

/** One step of the simple player. → nothing (it moves and casts through the rules, like a page). */
function play(inst, h, mine, state) {
  const now = inst.now, alive = mine().filter((m) => !m.dead);
  if (!alive.length || h.dead) return;
  let target = null, near = 1e9;
  for (const m of alive) { const d = Math.hypot(m.x - h.x, m.z - h.z); if (d < near) { near = d; target = m; } }
  // moving: out of a slam's ring, away from what bites when it is close; otherwise it stands and casts
  let mx = 0, mz = 0;
  const slam = alive.find((m) => m.state === STATE.windup && (m.atk || m.def.attack).kind === 'slam' && Math.hypot(m.x - h.x, m.z - h.z) < (m.atk || m.def.attack).radius * m.size + 1);
  // (a class whose first power is a swing fights hand to hand: it walks up to the machines instead of backing away)
  const basic = POWERS[h.slots[0]], melee = basic?.kind === 'melee', reach = melee ? basic.reach - 0.8 + target.radius : Math.min(24, (basic?.range || 30) - 3);
  const threat = slam || (!melee && near < 4.5 && !target.fly ? target : null);
  if (threat) { const d = Math.hypot(h.x - threat.x, h.z - threat.z) || 1; mx = (h.x - threat.x) / d; mz = (h.z - threat.z) / d; }
  if (slam && h.dashes > 0 && now >= state.dashAt) { inst.dash(1); state.dashAt = now + 0.6; state.boost = now + TUNING.dash.time; }
  // (nothing within reach of its powers: it goes to the nearest)
  if (!threat && near > reach) { mx = (target.x - h.x) / near; mz = (target.z - h.z) / near; }
  if (mx || mz) {
    // (straight on — or, when the ground does not let it, to one side: it has no map of the ways)
    const v = RUN * h.mod.speed * (now < state.boost ? TUNING.dash.speed : 1) * inst.dt;
    const go = (ax, az) => { const x = h.x + ax * v, z = h.z + az * v; if (!ground.walkable(ground.cellAt(x, z)) || inst._out(x, z, 0)) return false; inst.move(1, x, ground.heightAt(x, z, h.y), z, 0); return true; };
    if (!go(mx, mz)) { state.side ||= 1; if (!go(-mz * state.side, mx * state.side)) state.side = -state.side; }
  }
  if (now < h.busyUntil) return;
  const aim = { dx: target.x - h.x, dy: target.y + target.height * 0.5 - (h.y + TUNING.hero.chest), dz: target.z - h.z, px: target.x, pz: target.z };
  for (let slot = SLOTS - 1; slot >= 0; slot--) {
    const p = POWERS[h.slots[slot]];
    if (!p || now < h.ready[slot] || h.energy < p.cost * h.mod.thrift) continue;
    const close = alive.filter((m) => Math.hypot(m.x - h.x, m.z - h.z) < (p.reach || p.radius || 0) + m.radius).length;
    // (a swing at nothing is not wasted when the third one sends a wave on ahead: it is wound up on the way in)
    if (p.kind === 'cone' && !close) continue;
    if (p.kind === 'melee' && !close && !(p.combo?.wave && near <= p.combo.wave.reach)) continue;
    if (p.kind === 'charge' && (near < 4 || near > p.reach + 3)) continue;
    if (p.kind === 'orb' && near > 18) continue;
    if (p.kind === 'nova' && close < 2) continue;
    if (p.kind === 'blink' || p.kind === 'dome') continue;
    if (p.kind === 'ward' && h.shield > h.shieldMax * 0.3) continue;
    if (p.kind === 'detonate' && !alive.some((m) => m.burnUntil > now)) continue;
    // (the greatest powers are kept for a fight worth them: several machines round, or one that is hard to bring down)
    const worth = alive.length >= 3 || alive.some((m) => m.rank || m.def.boss);
    if (p.kind === 'storm' && (!worth || near > p.radius * 0.6)) continue;
    if (p.kind === 'surge' && (!worth || near > 5)) continue;
    if (p.rain && !worth) continue;
    if ((p.kind === 'bolt' || p.kind === 'chain' || p.kind === 'strike' || p.kind === 'beam') && near > (p.range || 30)) continue;
    if (inst.cast(1, slot, aim).ok) return;
  }
}

function camps(cls, level) {
  const out = { time: 0, lost: 0, falls: 0, kills: 0, xp: 0, n: 0, worst: 0, left: 0 };
  for (let run = 0; run < RUNS; run++) {
    const inst = new Instance({ ground, seed: 1000 + run, territory: LAND }), camp = inst.camps.filter((c) => !c.boss)[run % (inst.camps.length - 1)];
    // (it comes from the east, the gate's side — or from the nearest side it can stand on)
    let x = Math.min(camp.x + 14, LAND.box[2] - 1), z = camp.z;
    for (let k = 0; k < 12 && !ground.walkable(ground.cellAt(x, z)); k++) { const a = Math.ceil((k + 1) / 2) * (k % 2 ? -1 : 1) * (Math.PI / 6); x = Math.min(camp.x + Math.cos(a) * 14, LAND.box[2] - 1); z = camp.z + Math.sin(a) * 14; }
    const h = inst.join(1, { cls, level, x, y: 0, z });
    h.y = ground.heightAt(h.x, h.z, 0);
    inst.step();
    const mine = () => inst.monsters.filter((m) => m.camp === camp.i), state = { dashAt: 0, boost: 0 }, xp0 = h.xp + 0, pack = mine().length;
    let t = 0, lost = 0;
    for (; t < 150 && mine().some((m) => !m.dead) && !h.dead; t += inst.dt) {
      play(inst, h, mine, state);
      inst.step();
      for (const e of inst.drain()) if (e.e === 'hurt') lost += e.n - e.s;
    }
    out.n++; out.lost += lost / h.integrityMax; out.falls += h.dead ? 1 : 0; out.kills += pack;
    // (a camp this player cannot end in that time — it has no map of the ways — is counted apart, not in the mean)
    if (t >= 150) out.left++; else { out.time += t; out.worst = Math.max(out.worst, t); }
    out.xp += (h.level - level) * 1000 + h.xp - xp0; // (levels gained count for a great deal: only told apart below)
    out.levels = (out.levels || 0) + (h.level - level);
  }
  return out;
}

function guardian(cls, level) {
  const out = { wins: 0, time: 0, n: 0, lost: 0 };
  for (let run = 0; run < Math.max(6, RUNS / 3); run++) {
    const inst = new Instance({ ground, seed: 5000 + run, territory: LAND }), camp = inst.camps.find((c) => c.boss);
    const h = inst.join(1, { cls, level, x: camp.x + 10, y: 0, z: camp.z });
    h.y = ground.heightAt(h.x, h.z, 0);
    inst.step();
    const mine = () => inst.monsters.filter((m) => m.camp === camp.i), state = { dashAt: 0, boost: 0 };
    let t = 0;
    for (; t < 400 && mine().some((m) => !m.dead && m.def.boss) && !h.dead; t += inst.dt) { play(inst, h, mine, state); inst.step(); inst.drain(); }
    out.n++; out.wins += h.dead ? 0 : 1; out.time += t;
  }
  return out;
}

console.log(`The RPG in figures — a simple player, ${RUNS} camps a class (it plays worse than a person: a floor)\n`);
for (const level of [LEVEL, LEVEL + 2]) {
  console.log(`At level ${level}, bare (no component):`);
  for (const cls of Object.keys(CLASSES)) {
    const c = camps(cls, level);
    console.log(`  ${CLASSES[cls].name.padEnd(12)} a camp (${(c.kills / c.n).toFixed(1)} machines): ${(c.time / Math.max(1, c.n - c.left)).toFixed(1)} s (worst ${c.worst.toFixed(0)} s${c.left ? `, and ${c.left} it could not end` : ''}) · integrity lost ${(100 * c.lost / c.n).toFixed(0)} % · falls ${(100 * c.falls / c.n).toFixed(0)} % · levels gained in ${c.n} camps: ${c.levels}`);
  }
}
console.log(`\nThe Guardian (level ${LAND.boss.level}), a hero of level 4 and of level 6, bare:`);
for (const level of [4, 6]) for (const cls of Object.keys(CLASSES)) {
  const g = guardian(cls, level);
  console.log(`  ${CLASSES[cls].name.padEnd(12)} level ${level}: wins ${(100 * g.wins / g.n).toFixed(0)} % · the fight lasts ${(g.time / g.n).toFixed(0)} s`);
}
