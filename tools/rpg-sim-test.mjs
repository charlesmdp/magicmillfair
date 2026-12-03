// Dev tool: the rules of the RPG (src/rpg/core, src/rpg/tables) without a browser — the same files the page runs,
// and that the server's rooms will. On the real ground of the island (public/assets/world/nav.bin):
//   · the ground: read from the file; heights, links between cells, a way round what is in the way;
//   · the camps of a territory: drawn from the seed, inside its box, on open land — the same seed, the same camps;
//   · a pack wakes when a hero comes near, comes at it, hurts it — its shield first; the shield comes back;
//   · powers: a dart hits what it is aimed at; a power on cooldown, or that costs more than what is left, is
//     refused and nothing happens; a blast hits what is round it; fire goes on burning; a strike falls after its
//     delay where it was pointed, no further than it reaches; a dash lets nothing hit for a moment;
//   · a machine that reaches zero falls, gives its experience; enough of it is a level;
//   · the same seed and the same doings give the same fight, event for event; another seed, another one;
//   · a hero that leaves is let go of; a cleared camp left alone fills again, with another pack;
//   · components: drawn from a seed — a base, a rarity, words before and after its name, each a stat within its
//     range; the better ones rarer, less so with luck; a machine leaves some when it falls, for who was near, and
//     walking over one picks it up — unless the bag is full; put on, a component changes what the shell is worth;
//     taken off, it goes back; what a page claims to own is looked at, and what the tables do not know is left out;
//     each unique does what it says;
//   · sixty machines awake: what a step costs.
// usage: node tools/rpg-sim-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGround, LAND } from '../src/rpg/core/ground.js';
import { Instance, STATE } from '../src/rpg/core/instance.js';
import { TERRITORIES } from '../src/rpg/tables/territories.js';
import { TUNING, xpFor } from '../src/rpg/tables/tuning.js';
import { POWERS, CLASSES } from '../src/rpg/tables/powers.js';
import { MONSTERS } from '../src/rpg/tables/monsters.js';
import { SLOTS, RARITIES, BASES, AFFIXES, UNIQUES, DROPS } from '../src/rpg/tables/items.js';
import { rollItem, validItem, itemName, itemLines, itemStats, slotOf, gearTotals, dropsFor } from '../src/rpg/core/loot.js';
import { rngOf } from '../src/rpg/core/rng.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' && !ok ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };

const ground = await readGround(new Uint8Array(fs.readFileSync(path.join(ROOT, 'public/assets/world/nav.bin'))));
const WEST = TERRITORIES.west;

// ---- the ground
{
  check('the ground is read from the map made with the world', !!ground && ground.N === ground.W * ground.H && ground.cell === 2.5);
  const spawn = ground.cellAt(-121.8, -60), far = ground.cellAt(WEST.entry.x, WEST.entry.z);
  check('where everybody arrives is land, and so is the way into the West Wilds', ground.type[spawn] === LAND && ground.type[far] === LAND, { spawn: ground.type[spawn], far: ground.type[far] });
  const way = ground.path(spawn, far, 4000);
  check(`a walker finds its way from one to the other (${way ? way.length : 0} cells)`, !!way && way.length > 15 && way[way.length - 1] === far && way.every((c) => ground.walkable(c)));
  let linked = true;
  if (way) for (let k = 0, at = spawn; k < way.length; at = way[k++]) { const d = ground.step.indexOf(way[k] - at); if (d < 0 || !ground.linked(at, d)) linked = false; }
  check('…every step of it a link of the map', linked);
  const h0 = ground.heightAt(-121.8, -60), h1 = ground.heightAt(-121.8 + 1.2, -60 + 0.7);
  check('heights are told smoothly between cells', Math.abs(h0 - ground.hgt[spawn]) < 1.5 && Math.abs(h1 - h0) < 1.2, { h0, h1, cell: ground.hgt[spawn] });
  check('the middle of the Great Pond is not for walkers, and off the map there is nothing', !ground.walkable(ground.cellAt(-160, 60)) && ground.cellAt(9999, 0) === -1 && ground.heightAt(9999, 0, -77) === -77);
}

// ---- the camps
const make = (seed, tables) => new Instance({ ground, seed, territory: WEST, tables });
{
  const a = make(7), b = make(7), c = make(8), box = WEST.box;
  check(`a territory has its camps (${a.camps.length}), inside its box, on land, apart`, a.camps.length >= 8 && a.camps.every((s) => s.x >= box[0] && s.x <= box[2] && s.z >= box[1] && s.z <= box[3] && ground.type[s.cell] === LAND)
    && a.camps.every((s, i) => a.camps.every((o, j) => i === j || Math.hypot(s.x - o.x, s.z - o.z) >= WEST.camps.apart)), a.camps.length);
  check('the same seed gives the same camps; another seed, others', JSON.stringify(a.camps) === JSON.stringify(b.camps) && JSON.stringify(a.camps) !== JSON.stringify(c.camps));
}

/** Steps an instance `n` times, keeping what happened. */
const run = (inst, n, log = []) => { for (let i = 0; i < n; i++) { inst.step(); log.push(...inst.drain()); } return log; };
const aimAt = (h, m, T = TUNING) => ({ dx: m.x - h.x, dy: m.y + m.height * 0.5 - (h.y + T.hero.chest), dz: m.z - h.z });

// ---- a pack wakes, comes, hurts
{
  const inst = make(7), camp = inst.camps[0];
  const h = inst.join(1, { x: camp.x + 60, y: 0, z: camp.z });
  run(inst, 5);
  check('far from every camp nothing is awake', inst.monsters.length === 0);
  inst.move(1, camp.x + 12, ground.heightAt(camp.x + 12, camp.z, 0), camp.z);
  const log = run(inst, 2), born = log.filter((e) => e.e === 'spawn');
  check(`a hero comes near: the camp wakes (${born.length} machines)`, born.length >= 2 && inst.monsters.length === born.length && born.every((e) => e.m.hp === e.m.hpMax && MONSTERS[e.m.fam]));
  const pack = inst.monsters.filter((m) => m.camp === camp.i); // (a camp next door may have woken too)
  const before = pack.map((m) => Math.hypot(m.x - h.x, m.z - h.z));
  const more = run(inst, 60);
  const after = pack.map((m) => Math.hypot(m.x - h.x, m.z - h.z));
  check('the machines of the pack come at it', pack.length >= 2 && pack.every((m) => m.target === 1) && after.reduce((s, d) => s + d, 0) < before.reduce((s, d) => s + d, 0) - 3, { before, after });
  const hurt = more.filter((e) => e.e === 'hurt' && e.who === 1);
  check(`…and hurt it: its shield first (${hurt.length} blows)`, hurt.length > 0 && hurt[0].s === hurt[0].n && h.shield < h.shieldMax && (h.shield > 0 ? h.integrity === h.integrityMax : true), { hurt: hurt.slice(0, 3), shield: h.shield, integrity: h.integrity });
  check('a blow is announced before it lands (the wind-up)', more.findIndex((e) => e.e === 'wind') >= 0 && more.findIndex((e) => e.e === 'wind') < more.findIndex((e) => e.e === 'hurt'));
  // out of reach, left alone: the shield comes back, integrity does not
  const lost = h.integrityMax - h.integrity;
  inst.move(1, camp.x + 300, 0, camp.z);
  run(inst, 120);
  check('left alone, the shield comes back — integrity does not', h.shield === h.shieldMax && h.integrityMax - h.integrity === lost, { shield: h.shield, lost });
  check('…and the machines, their target lost, have let go and walked back, whole', inst.monsters.every((m) => m.target === 0 && m.hp === m.hpMax && Math.hypot(m.x - m.homeX, m.z - m.homeZ) < 3), inst.monsters.map((m) => [m.state, Math.round(Math.hypot(m.x - m.homeX, m.z - m.homeZ))]));
}

// ---- the town is safe
{
  const inst = make(7), box = WEST.box, edge = TUNING.monster.edge;
  // the camp nearest the eastern edge of the territory (the town is east of it)
  const camp = [...inst.camps].sort((a, b) => b.x - a.x)[0];
  const h = inst.join(1, { x: camp.x - 6, y: ground.heightAt(camp.x - 6, camp.z, 0), z: camp.z });
  run(inst, 3);
  const pack = inst.monsters.filter((m) => m.camp === camp.i);
  // the hero runs east, into the town, the pack behind it
  let out = 0, x = h.x;
  for (let i = 0; i < 200; i++) {
    x = Math.min(box[2] + 60, x + 0.82);
    inst.move(1, x, ground.heightAt(x, camp.z, h.y), camp.z);
    inst.step(); inst.drain();
    for (const m of pack) if (!m.dead && m.x > box[2] + edge + 2.5) out++;
  }
  check('a hero runs into the town, a pack behind it: no machine follows further than the edge of its territory', pack.length >= 2 && out === 0 && pack.every((m) => m.dead || m.target === 0), { out, at: pack.map((m) => Math.round(m.x)), edge: box[2] });
  inst.move(1, box[2] + edge + 4, ground.heightAt(box[2] + edge + 4, camp.z, 0), camp.z);
  run(inst, 40);
  check('…and nothing wakes for somebody who stands in the town, however near', inst.monsters.every((m) => m.target === 0), inst.monsters.map((m) => m.target));
}

// ---- powers
{
  const inst = new Instance({ ground, seed: 3 }), x = -200, z = -40, y = ground.heightAt(x, z, 0);
  const h = inst.join(1, { x, y, z });
  const m = inst.spawn('spider', x + 14, z, { level: 1 });
  inst.drain();
  // a dart
  const r = inst.cast(1, 0, aimAt(h, m));
  const log = run(inst, 6), hit = log.find((e) => e.e === 'hit' && e.m === m.id);
  check('a dart hits what it is aimed at', r.ok && !!hit && hit.n >= 10 && hit.n <= Math.ceil(14 * TUNING.hero.critTimes * TUNING.hero.highTimes) && m.hp === m.hpMax - hit.n, { r, hit });
  check('…the page is told where it left from and where it ended', log.some((e) => e.e === 'pop' && e.m === m.id) && inst.shots.length === 0);
  // the time of the gesture, cooldown, energy
  inst.cast(1, 0, aimAt(h, m));
  const hasty = inst.cast(1, 1, aimAt(h, m));
  check('a second power cast in the same breath is refused (the gesture takes a moment)', hasty.ok === false && hasty.why === 'busy' && inst.shots.length === 1, hasty);
  run(inst, 3);
  inst.cast(1, 1, aimAt(h, m));
  run(inst, 3);
  const again = inst.cast(1, 1, aimAt(h, m));
  check('a power still cooling is refused, and nothing happens', again.ok === false && again.why === 'cooldown', again);
  run(inst, 3);
  h.energy = 3;
  const poor = inst.cast(1, 2, aimAt(h, m));
  check('a power that costs more than what is left is refused', poor.ok === false && poor.why === 'energy' && h.energy === 3);
  check('an aim that is no direction is refused; so is a slot that wears nothing', inst.cast(1, 0, { dx: 0, dy: 0, dz: 0 }).why === 'aim' && inst.cast(1, 5, aimAt(h, m)).why === 'none' && inst.cast(9, 0, aimAt(h, m)).why === 'nobody');
  run(inst, 30);
  // a blast: two machines side by side, one aimed at
  const put = (fam, px, pz, hp = 999) => { const o = inst.spawn(fam, px, pz, {}); o.hp = o.hpMax = hp; o.target = 0; o.next = 1e9; return o; };
  for (const o of inst.monsters) inst._hurt(o, 1e6, 0);
  run(inst, 1);
  const aimed = put('spider', x + 12, z), beside = put('spider', x + 12.5, z + 2.2), far = put('spider', x + 30, z + 40);
  h.energy = h.energyMax; h.ready.fill(0); h.busyUntil = 0;
  inst.drain();
  inst.cast(1, 1, aimAt(h, aimed));
  const boom = run(inst, 8);
  const hits = boom.filter((e) => e.e === 'hit' && e.k === 'fire');
  check('a fireball bursts: what is beside its target is hit too, what is far is not', hits.some((e) => e.m === aimed.id) && hits.some((e) => e.m === beside.id) && !hits.some((e) => e.m === far.id), hits);
  check('…and both are on fire', boom.filter((e) => e.e === 'lit').length === 2 && aimed.burnUntil > inst.t && beside.burnUntil > inst.t);
  const fire = run(inst, 45).filter((e) => e.e === 'hit' && e.k === 'burn');
  check(`fire goes on burning (${fire.length} bites), then goes out`, fire.length >= 6 && !(aimed.burnUntil > 0), fire.length);
  // a strike: after its delay, where it was pointed — no further than it reaches
  const inst2 = new Instance({ ground, seed: 4 }), h2 = inst2.join(1, { x, y, z }), t2 = inst2.spawn('spider', x + 20, z, {});
  t2.target = 0; inst2.drain();
  const cast = inst2.cast(1, 3, { dx: 1, dy: 0, dz: 0, px: t2.x, pz: t2.z });
  const first = run(inst2, 7), then = run(inst2, 4);
  check('a meteor falls after its delay, where it was pointed', cast.ok && !first.some((e) => e.e === 'boom') && then.some((e) => e.e === 'boom' && Math.hypot(e.x - (x + 20), e.z - z) < 0.01) && then.some((e) => e.e === 'hit' && e.m === t2.id), { first: first.map((e) => e.e), then: then.map((e) => e.e) });
  check('…and the ground goes on burning there', then.some((e) => e.e === 'zone') && inst2.zones.length === 1);
  h2.ready.fill(0); h2.energy = h2.energyMax; h2.busyUntil = 0;
  inst2.cast(1, 3, { dx: 1, dy: 0, dz: 0, px: x + 500, pz: z });
  const farCast = inst2.drain().find((e) => e.e === 'cast' && e.power === 'meteor');
  check('pointed further than it reaches, it falls at the end of its reach', !!farCast && Math.abs(Math.hypot(farCast.px - x, farCast.pz - z) - POWERS.meteor.range) < 0.01, farCast);
  // a wave: in front, not behind
  const inst3 = new Instance({ ground, seed: 5 }), h3 = inst3.join(1, { x, y, z });
  const front = inst3.spawn('spider', x + 6, z, {}), back = inst3.spawn('spider', x - 6, z, {});
  front.hp = front.hpMax = 999;
  inst3.drain();
  inst3.cast(1, 2, { dx: 1, dy: 0, dz: 0 });
  const wave = inst3.drain().filter((e) => e.e === 'hit');
  check('a wave of flame hits what is in front, not what is behind — and throws it back', wave.some((e) => e.m === front.id) && !wave.some((e) => e.m === back.id) && front.pushX > 2, wave);
  // combustion: what burns bursts
  h3.ready.fill(0); h3.energy = h3.energyMax; h3.busyUntil = 0;
  const lit0 = front.burnUntil > inst3.now;
  inst3.cast(1, 4, { dx: 1, dy: 0, dz: 0 });
  const burst = inst3.drain();
  check('combustion: a machine on fire bursts, harder for the fire it had left — and is no longer on fire', lit0 && burst.some((e) => e.e === 'boom') && burst.some((e) => e.e === 'hit' && e.m === front.id && e.n > 30) && !(front.burnUntil > 0), burst.filter((e) => e.e === 'hit'));
  // a dash
  const inst4 = new Instance({ ground, seed: 6 }), h4 = inst4.join(1, { x, y, z }), biter = inst4.spawn('spider', x + 1.2, z, {});
  biter.target = 1; biter.next = 0;
  let dodged = 0, taken = 0;
  for (let i = 0; i < 40; i++) {
    const evs = run(inst4, 1);
    if (evs.some((e) => e.e === 'wind')) { inst4.late = 0.05; }
    if (biter.state === STATE.windup && inst4.t >= biter.until - 0.15 && h4.dashes > 0 && !(inst4.now < h4.safeUntil)) inst4.dash(1);
    dodged += evs.filter((e) => e.e === 'dodge').length; taken += evs.filter((e) => e.e === 'hurt').length;
  }
  check(`a dash at the right moment: the blow does not land (${dodged} dodged)`, dodged >= 1, { dodged, taken });
  check('there are two dashes, and they come back', h4.dashes < TUNING.dash.charges || dodged >= 2 ? (run(inst4, 80), h4.dashes === TUNING.dash.charges) : true, h4.dashes);
  check('with none left, a dash is refused', (() => { h4.dashes = 0; return inst4.dash(1).ok === false; })());
}

// ---- falling, experience, levels
{
  const inst = new Instance({ ground, seed: 9 }), x = -200, z = -40, h = inst.join(1, { x, y: ground.heightAt(x, z, 0), z });
  const m = inst.spawn('spider', x + 10, z, {});
  m.target = 0;
  inst.drain();
  const log = [];
  for (let i = 0; i < 80 && !m.dead; i++) { if (inst.now >= h.ready[0]) inst.cast(1, 0, aimAt(h, m)); log.push(...run(inst, 1)); }
  check('a machine brought to zero falls, once', m.dead && log.filter((e) => e.e === 'die' && e.m === m.id).length === 1 && !inst.monsters.includes(m));
  check('…and gives its experience', log.some((e) => e.e === 'xp' && e.who === 1 && e.n === MONSTERS.spider.xp) && h.xp === MONSTERS.spider.xp);
  h.xp = xpFor(1) - 1;
  const m2 = inst.spawn('spider', x + 10, z, {});
  m2.hp = 1; m2.target = 0;
  h.ready.fill(0); h.busyUntil = 0;
  inst.cast(1, 0, aimAt(h, m2));
  const up = run(inst, 5);
  check('enough experience is a level: more integrity, shield and energy, and whole again', up.some((e) => e.e === 'level' && e.level === 2) && h.level === 2 && h.integrityMax === TUNING.hero.integrity + TUNING.hero.perLevel.integrity && h.integrity === h.integrityMax, { level: h.level, xp: h.xp });
  // a hero that falls, and stands again
  const biter = inst.spawn('spider', x + 1, z, {});
  biter.dmg = 500; biter.target = 1;
  const fall = run(inst, 30);
  check('a hero brought to zero falls; the machines turn away', fall.some((e) => e.e === 'down' && e.who === 1) && h.dead && inst.cast(1, 0, { dx: 1, dy: 0, dz: 0 }).why === 'down' && biter.target === 0);
  inst.revive(1, x - 30, ground.heightAt(x - 30, z, 0), z);
  check('…it stands again, whole', !h.dead && h.integrity === h.integrityMax && h.shield === h.shieldMax);
}

// ---- the same seed, the same doings: the same fight
{
  const play = (seed) => {
    const inst = make(seed), camp = inst.camps[2], h = inst.join(1, { x: camp.x + 14, y: ground.heightAt(camp.x + 14, camp.z, 0), z: camp.z }), log = [];
    for (let i = 0; i < 150; i++) {
      const m = inst.monsters[0];
      if (m && i % 3 === 0) inst.cast(1, i % 9 === 0 ? 1 : 0, aimAt(h, m));
      if (i % 40 === 20) inst.dash(1);
      inst.step(); log.push(...inst.drain());
    }
    return JSON.stringify(log);
  };
  const a = play(11), b = play(11), c = play(12);
  check('the same seed and the same doings give the same fight, event for event', a === b && a.length > 2000, a.length);
  check('another seed gives another fight', a !== c);
}

// ---- a cleared camp fills again, with another pack
{
  const quick = { ...TUNING, monster: { ...TUNING.monster, respawn: 2 } };
  const inst = make(21, { TUNING: quick }), camp = inst.camps[1], h = inst.join(1, { x: camp.x + 10, y: 0, z: camp.z });
  const first = run(inst, 2).filter((e) => e.e === 'spawn').map((e) => `${e.m.fam}@${e.m.x.toFixed(1)},${e.m.z.toFixed(1)}`);
  for (const m of inst.monsters) inst._hurt(m, 1e6, 1);
  const cleared = run(inst, 2);
  check('a camp whose machines have all fallen is cleared', cleared.some((e) => e.e === 'cleared' && e.camp === camp.i) && inst.monsters.length === 0);
  run(inst, 30);
  check('while somebody stays, it stays empty', inst.monsters.length === 0);
  inst.move(1, camp.x + 400, 0, camp.z);
  run(inst, 30);
  inst.move(1, camp.x + 10, 0, camp.z);
  const second = run(inst, 2).filter((e) => e.e === 'spawn').map((e) => `${e.m.fam}@${e.m.x.toFixed(1)},${e.m.z.toFixed(1)}`);
  check('left alone long enough it fills again — never the same pack in the same places', second.length >= 2 && JSON.stringify(first) !== JSON.stringify(second), { first, second });
}

// ---- components
{
  const rng = rngOf(77), count = [0, 0, 0, 0, 0], lucky = [0, 0, 0, 0, 0];
  let valid = true, named = true, inRange = true, slotsOk = true;
  const seen = new Set();
  for (let i = 0; i < 6000; i++) {
    const item = rollItem(rng, 1 + (i % 12), 0);
    count[item.r]++;
    if (!validItem(item)) valid = false;
    if (!itemName(item).includes(item.u ? UNIQUES[item.u].name : BASES[item.b].name) || itemLines(item).length < 1) named = false;
    const [lo, hi] = RARITIES[item.r].affixes;
    if (item.a.length < lo || item.a.length > hi) inRange = false;
    for (const [id, v] of item.a) { const A = AFFIXES[id], k = 1 + A.per * (item.l - 1); if (v < Math.floor(A.range[0] * k) || v > Math.ceil(A.range[1] * k) || (A.slots && !A.slots.includes(slotOf(item)))) inRange = false; }
    if (new Set(item.a.map(([id]) => AFFIXES[id].stat)).size !== item.a.length) slotsOk = false;
    seen.add(slotOf(item));
    lucky[rollItem(rng, 5, 300).r]++;
  }
  check('a component is drawn from a seed: one the tables know, with a name and its lines', valid && named);
  check('…as many words as its rarity says, each a stat within its range, on a slot that takes it, never the same stat twice', inRange && slotsOk);
  check(`…of every slot; the better ones rarer (of 6000: ${count.join(', ')})`, seen.size === SLOTS.length && count[0] > count[1] && count[1] > count[2] && count[2] > count[3] && count[3] > count[4] && count[3] > 0);
  check(`…less so with luck (${lucky.join(', ')})`, lucky[2] + lucky[3] + lucky[4] > (count[2] + count[3] + count[4]) * 2);
  const a = rollItem(rngOf(5), 7, 50), b = rollItem(rngOf(5), 7, 50);
  check('the same seed draws the same component', JSON.stringify(a) === JSON.stringify(b));
  // what a page may claim: only what the tables know
  const good = { b: 'plate', l: 5, r: 1, a: [['reinforced', 12]] };
  const forged = [{ b: 'plate', l: 5, r: 1, a: [['reinforced', 9999]] }, { b: 'nothing', l: 1, r: 0, a: [] }, { b: 'plate', l: 5, r: 3, a: [] }, { b: 'plate', l: 5, r: 1, a: [['swift', 4]] }, { b: 'plate', l: 500, r: 0, a: [] }, { b: 'ember', l: 5, r: 3, a: [], u: 'phoenix' }, null, 'plate'];
  check('a component with a number out of range, an unknown base, a word its slot does not take, a unique on the wrong base… is not one', validItem(good) && forged.every((f) => !validItem(f)), forged.map((f) => validItem(f)));

  // a machine leaves some; walking over one picks it up
  const x = -200, z = -40, y = ground.heightAt(x, z, 0);
  const inst = new Instance({ ground, seed: 41 }), h = inst.join(1, { x, y, z });
  const m = inst.spawn('spider', x + 8, z, { rank: 1 });
  inst.drain();
  inst._hurt(m, 1e6, 1);
  const fell = inst.drain(), left = fell.filter((e) => e.e === 'drop');
  check('a rare machine always leaves a component, for who was near', left.length >= 1 && left.every((e) => e.who === 1 && validItem(e.item)) && inst.drops.length === left.length, fell.map((e) => e.e));
  run(inst, 5);
  check('…which stays on the ground while nobody walks over it', inst.drops.length === left.length && h.bag.length === 0);
  inst.move(1, left[0].x + 0.5, left[0].y, left[0].z);
  const got = run(inst, 2);
  check('walked over, it is picked up: it is in the bag', got.some((e) => e.e === 'got' && e.who === 1) && h.bag.length >= 1 && inst.drops.length < left.length, got.map((e) => e.e));
  // a full bag
  const inst2 = new Instance({ ground, seed: 42 }), h2 = inst2.join(1, { x, y, z, bag: Array.from({ length: DROPS.bag }, () => good) });
  inst2.drops.push({ id: 999, item: good, x, y, z, who: 1, until: 1e9, told: false });
  const full = run(inst2, 3);
  check('a full bag takes nothing more — said once —, and the component stays there', h2.bag.length === DROPS.bag && inst2.drops.length === 1 && full.filter((e) => e.e === 'full').length === 1, full.map((e) => e.e));
  inst2.drops[0].until = inst2.t;
  check('left too long, a component is gone', run(inst2, 2).some((e) => e.e === 'gone') && inst2.drops.length === 0);

  // put on, taken off
  const inst3 = new Instance({ ground, seed: 43 });
  const plate = { b: 'plate', l: 5, r: 2, a: [['reinforced', 14], ['shielded', 9], ['bulwark', 10]] }, ward = { b: 'ward', l: 3, r: 0, a: [] };
  const h3 = inst3.join(1, { x, y, z, bag: [plate, ward], gear: { legs: good } }); // (a chassis claimed as legs: left out)
  const base = { i: h3.integrityMax, s: h3.shieldMax };
  check('what is claimed for the wrong slot is not worn', h3.gear.legs === null && h3.bag.length === 2);
  const on = inst3.equip(1, 0), worth = itemStats(plate);
  check('put on, a component gives what it says', on.ok && h3.gear.chassis && h3.integrityMax === base.i + worth.integrity && h3.shieldMax === base.s + worth.shield && h3.bag.length === 1, { max: h3.integrityMax, worth });
  inst3.equip(1, 0);
  check('another put on in its place: the first goes back to the bag', h3.gear.chassis.b === 'ward' && h3.bag.length === 1 && h3.bag[0].b === 'plate' && h3.integrityMax === base.i && h3.shieldMax === base.s + itemStats(ward).shield);
  check('taken off, it goes back to the bag and the shell is what it was', inst3.unequip(1, 'chassis').ok && h3.gear.chassis === null && h3.bag.length === 2 && h3.shieldMax === base.s && h3.shield <= h3.shieldMax);
  check('thrown away, it is gone; what is not there cannot be put on, taken off or thrown away', inst3.discard(1, 0).ok && h3.bag.length === 1 && !inst3.equip(1, 7).ok && !inst3.unequip(1, 'arms').ok && !inst3.discard(1, 7).ok);
  // what is kept from one visit to the next gives the same shell
  inst3.equip(1, 0);
  const kept = inst3.character(1), again = new Instance({ ground, seed: 44 }).join(1, { ...kept, x, y, z });
  check('what is kept of a hero gives the same shell at the next visit', JSON.stringify(again.gear) === JSON.stringify(h3.gear) && JSON.stringify(again.bag) === JSON.stringify(h3.bag) && again.integrityMax === h3.integrityMax && again.level === h3.level);

  // what the numbers do
  const wear = (gear) => { const i = new Instance({ ground, seed: 45 }), hero = i.join(1, { x, y, z, gear }); return { i, hero }; };
  const fast = wear({ processor: { b: 'lattice', l: 1, r: 1, a: [['overclocked', 6]] }, memory: { b: 'buffer', l: 1, r: 1, a: [['thrift', 6]] }, reactor: { b: 'ember', l: 1, r: 1, a: [['searing', 10]] } });
  const t0 = fast.i.spawn('spider', x + 10, z, {});
  t0.hp = t0.hpMax = 1e6;
  fast.i.cast(1, 1, aimAt(fast.hero, t0));
  check('powers come back sooner, cost less, and fire hits harder, by what is worn', Math.abs(fast.hero.ready[1] - POWERS.fireball.cooldown * 0.91) < 1e-6 && Math.abs(fast.hero.energy - (fast.hero.energyMax - POWERS.fireball.cost * 0.94)) < 1e-6 && Math.abs(fast.hero.mod.fire - 1.17) < 1e-9, { ready: fast.hero.ready[1], energy: fast.hero.energy, fire: fast.hero.mod.fire });

  // the uniques
  const unique = (id, slot) => ({ [slot]: { b: UNIQUES[id].base, l: 3, r: UNIQUES[id].rarity, a: [], u: id } });
  const tri = wear(unique('trident', 'reactor')), tm = tri.i.spawn('spider', x + 12, z, {});
  tm.hp = tm.hpMax = 1e6; tri.i.drain();
  tri.i.cast(1, 1, aimAt(tri.hero, tm));
  check('Trident Cell: the fireball leaves as three, in a fan', tri.i.shots.length === 3 && tri.i.drain().find((e) => e.e === 'cast').shots.length === 3 && new Set(tri.i.shots.map((s) => `${s.dx.toFixed(3)} ${s.dz.toFixed(3)}`)).size === 3);
  const pil = wear(unique('pilot', 'memory')), pm = pil.i.spawn('spider', x + 10, z, {});
  pm.hp = pm.hpMax = 1e6; pm.next = 1e9;
  let lit = 0;
  for (let i = 0; i < 8; i++) { pm.burnUntil = 0; pil.hero.ready.fill(0); pil.hero.busyUntil = 0; pil.i.cast(1, 0, aimAt(pil.hero, pm)); if (run(pil.i, 4).some((e) => e.e === 'lit')) lit++; pm.x = x + 10; pm.z = z; pm.target = 0; pm.state = STATE.idle; }
  check(`Pilot Light: Ember sets its target on fire every time (${lit} of 8)`, lit === 8, lit);
  const det = wear(unique('detonator', 'arms')), dm = det.i.spawn('spider', x + 10, z, {}), near = det.i.spawn('spider', x + 11.5, z + 1, {});
  near.hp = near.hpMax = 1e6; dm.burnUntil = 1e9; dm.burnDps = 1; dm.burnBy = 1; dm.burnTick = 1e9; det.i.drain();
  det.i._hurt(dm, 1e6, 1);
  const burst = det.i.drain();
  check('Detonator Arms: a machine that falls on fire bursts, and what is near is hit', burst.some((e) => e.e === 'boom') && burst.some((e) => e.e === 'hit' && e.m === near.id), burst.map((e) => e.e));
  const pho = wear(unique('phoenix', 'chassis'));
  pho.i.drain();
  pho.i._harm(pho.hero, 1e6, 0);
  const risen = pho.i.drain();
  check('Phoenix Shell: destroyed, the shell starts again at once', !pho.hero.dead && risen.some((e) => e.e === 'phoenix') && !risen.some((e) => e.e === 'down') && pho.hero.integrity > 0 && pho.hero.shield === pho.hero.shieldMax);
  run(pho.i, 15);
  pho.i._harm(pho.hero, 1e6, 0);
  check('…once a minute: the second time, it falls', pho.hero.dead && pho.i.drain().some((e) => e.e === 'down'));
  const blk = wear(unique('blinkers', 'legs'));
  blk.i.drain(); blk.i.dash(1);
  check('Blinkers: the ground burns where the dash began', blk.i.drain().some((e) => e.e === 'zone') && blk.i.zones.length === 1 && blk.hero.fx.has('blink'));
  const ech = wear(unique('echo', 'processor'));
  let twice = 0;
  for (let i = 0; i < 300; i++) { ech.hero.ready.fill(0); ech.hero.busyUntil = 0; ech.hero.energy = ech.hero.energyMax; ech.i.cast(1, 0, { dx: 1, dy: 0.5, dz: 0 }); twice += run(ech.i, 4).filter((e) => e.e === 'cast' && e.echo).length; }
  check(`Echo Lattice: about one power in four is cast a second time (${twice} of 300)`, twice > 45 && twice < 110, twice);
  check('a shell with no unique has none of their effects', gearTotals({ chassis: good }).fx.size === 0 && wear({ chassis: good }).hero.fx.size === 0);
}

// ---- what a step costs
{
  const inst = new Instance({ ground, seed: 31 }), x = -215, z = 60, h = inst.join(1, { x, y: ground.heightAt(x, z, 0), z });
  for (let i = 0; i < 60; i++) inst.spawn(i % 3 ? 'spider' : 'drone', x + 18, z, { spread: 16 });
  inst.drain();
  for (let i = 0; i < 20; i++) inst.step(); // (warming up)
  const t0 = performance.now(), steps = 300;
  for (let i = 0; i < steps; i++) {
    inst.move(1, x + Math.sin(i / 20) * 12, h.y, z + Math.cos(i / 20) * 12);
    if (i % 3 === 0 && inst.monsters.length) { h.energy = h.energyMax; inst.cast(1, 0, aimAt(h, inst.monsters[i % inst.monsters.length])); }
    h.integrity = h.integrityMax; h.dead = false;
    inst.step(); inst.drain();
  }
  const ms = (performance.now() - t0) / steps;
  check(`sixty machines awake round a hero: a step takes ${ms.toFixed(2)} ms (ten a second: ${(ms * 10).toFixed(1)} ms of work a second)`, ms < 2, ms);
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
