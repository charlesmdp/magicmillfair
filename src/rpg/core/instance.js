// An instance: one fight ground and everything that happens on it — the heroes that are in, the machines, what
// flies, what falls, what burns. These are the rules of the game, and they have the last word: whether a power may
// be cast, what it hits, how much, who falls, what is earned.
//
// Pure JavaScript — no three.js, nothing of the browser — so that the very same file runs in the page (a game alone,
// the tests) and in a room of the server (docs/rpg/ARCHITECTURE.md §8). Its host gives it the ground (./ground.js),
// a seed and a territory (../tables); tells it what the heroes do — join, move, cast, dash —; calls step() ten times a
// second; and reads what happened (drain(): a list of plain events, as they will travel).
//
// A hero's place is its page's word (the page moves its own robot); everything else is decided here.
import { hash, rngOf } from './rng.js';
import { NONE } from './ground.js';
import { TUNING, xpFor } from '../tables/tuning.js';
import { POWERS, CLASSES } from '../tables/powers.js';
import { MONSTERS } from '../tables/monsters.js';
import { SLOTS, DROPS } from '../tables/items.js';
import { validItem, slotOf, gearTotals, dropsFor, rollItem } from './loot.js';
import { CORES, ABILITIES } from '../tables/territories.js';
import { MODIFIERS } from '../tables/modifiers.js';

/** What a machine is doing. */
export const STATE = { idle: 0, chase: 1, windup: 2, recover: 3, home: 4, rush: 5 };
const ASLEEP = 0, AWAKE = 1, CLEARED = 2; // a camp
// (the direction, as the ground counts them, of a neighbour cell from how far it is in x and z: [(dz + 1) * 3 + dx + 1])
const DIR = [7, 3, 5, 1, -1, 0, 6, 2, 4];
const TAU = Math.PI * 2;
/** An angle turned from one towards another, by `most` at the most. */
const veer = (from, to, most) => { let d = (to - from) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return Math.abs(d) <= most ? to : from + Math.sign(d) * most; };

/**
 * How far along the stretch a → b (0 to 1) something of radius `r` centred on c is first touched; 2: not at all.
 */
function sweep(ax, ay, az, bx, by, bz, cx, cy, cz, r) {
  const ux = bx - ax, uy = by - ay, uz = bz - az, len2 = ux * ux + uy * uy + uz * uz;
  let t = len2 > 1e-9 ? ((cx - ax) * ux + (cy - ay) * uy + (cz - az) * uz) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = ax + ux * t - cx, py = ay + uy * t - cy, pz = az + uz * t - cz, d2 = px * px + py * py + pz * pz;
  if (d2 > r * r) return 2;
  return len2 > 1e-9 ? Math.max(0, t - Math.sqrt((r * r - d2) / len2)) : 0;
}

export class Instance {
  /**
   * @param ground the ground (./ground.js) @param seed a number: the same seed, the same camps and packs
   * @param territory one of ../tables/territories.js (or none: an empty ground — machines are then put by hand)
   * @param tables { TUNING, POWERS, CLASSES, MONSTERS } to replace those of ../tables (the owner's tuning, a test)
   */
  constructor({ ground, seed = 1, territory = null, tables = {} }) {
    this.ground = ground;
    this.seed = seed >>> 0;
    this.land = territory;
    this.T = tables.TUNING || TUNING; this.powers = tables.POWERS || POWERS; this.classes = tables.CLASSES || CLASSES; this.families = tables.MONSTERS || MONSTERS;
    this.dt = this.T.step;
    this.t = 0; // s since it began, at the last step
    this.late = 0; // s since the last step: told by the host before it hands in what a hero does (see `now`)
    this.heroes = new Map();
    this.monsters = []; this.shots = []; this.strikes = []; this.zones = [];
    this.drops = []; // components on the ground: { id, item, x, y, z, who, until }
    this.echoes = []; // casts to be made again a moment later (a unique's doing)
    this.domes = []; // places that stop what the machines throw: { id, x, y, z, r, until, by, mend }
    this.bursts = []; // what is about to burst where a machine fell (a modifier): { at, x, y, z, r, dmg, by }
    this.storms = []; // the storms that ride over heroes: { by, power, p, r, until, next } — and those planted somewhere: with { id, x, y, z }
    this.mods = tables.MODIFIERS || MODIFIERS;
    this.lootRng = rngOf(hash(this.seed, 0x100f)); // (what falls from the machines)
    this.weak = 0; // the share of its health the land's Guardian has lost to the roots of the corruption destroyed on this visit
    this.events = [];
    this.nextId = 1;
    this.rng = rngOf(hash(this.seed, 0x51)); // (what a fight draws: how hard a hit, a critical one, a fire)
    this.camps = territory
      ? ground.spots(territory.box, territory.camps.apart, hash(this.seed, 0xca), { max: territory.camps.max, ok: (x, z) => !this._out(x, z, -(territory.camps.inside || 0)) }).map((s, i) => ({ ...s, i, visit: 0, state: ASLEEP, alive: 0, quiet: 0 }))
      : [];
    if (territory?.boss && this.camps.length) {
      const at = territory.bossAt, cell = at ? ground.cellAt(at.x, at.z) : -1;
      if (cell >= 0 && ground.walkable(cell)) {
        // (its Guardian's own ground, where the land says — a summit, an arena: its camp is there, and none stands near it)
        this.camps = this.camps.filter((k) => Math.hypot(k.x - at.x, k.z - at.z) >= territory.camps.apart * 0.8);
        this.camps.push({ x: ground.cx(cell), z: ground.cz(cell), y: ground.hgt[cell], cell, visit: 0, state: ASLEEP, alive: 0, quiet: 0, boss: true });
        this.camps.forEach((k, i) => { k.i = i; });
      } else {
        const e = territory.entry, far = this.camps.reduce((a, b) => (Math.hypot(b.x - e.x, b.z - e.z) > Math.hypot(a.x - e.x, a.z - e.z) ? b : a));
        far.boss = true;
      }
    }
    // the places of the land (../core/zone.js, `sites`): one that is held — an outpost — has a camp of its own, its
    // garrison, where the place is; none of the land's own camps stands on a place, nor near one that is held —
    // and none within sight of the fire of a camp of survivors: nothing wakes for who rests there
    this.sites = (territory?.sites || []).map((o) => ({ ...o }));
    for (const o of this.sites) {
      this.camps = this.camps.filter((k) => k.boss || Math.hypot(k.x - o.x, k.z - o.z) >= o.r + (o.kind === 'camp' ? this.T.monster.wake : o.camp ? 12 : 0));
      const cell = o.camp ? ground.cellAt(o.camp.x, o.camp.z) : -1;
      if (cell >= 0 && ground.walkable(cell)) this.camps.push({ x: ground.cx(cell), z: ground.cz(cell), y: ground.hgt[cell], cell, visit: 0, state: ASLEEP, alive: 0, quiet: 0, site: o.id });
    }
    this.camps.forEach((k, i) => { k.i = i; });
    // what is found on the land: chests, a vault where the land has something to give, the caches of its places,
    // the tops of its beacons — each opened (or lit) once a visit by who comes to it
    this.chests = (territory?.chests || []).map((c, i) => ({ ...c, i, open: false, told: -99 }));
    this._paths = 0;
  }

  /** The time it is here: the last step's, and what has gone by since. */
  get now() { return this.t + this.late; }
  /** What happened since the last call (plain objects: { e: kind, … }). */
  drain() { const out = this.events; this.events = []; return out; }

  // ------------------------------------------------------------------------------------------------ heroes
  /**
   * A hero comes in. `builds`: { class: the six powers it wears as that class } — its own choice among the powers
   * of the class (see `_build`); the class's usual six unless said. `gear`: { slot: component } — what it wears —,
   * `bag`: the components it carries. All of it is looked at, and what the tables do not know is left out.
   */
  join(id, { cls = 'pyro', level = 1, xp = 0, builds = null, gear = null, bag = null, cores = null, abilities = null, lit = null, rescued = null, x = 0, y = 0, z = 0 } = {}) {
    const c = this.classes[cls] || this.classes[(cls = Object.keys(this.classes)[0])];
    const mine = {}; // (the builds that are kept: one a class, each a build that class may wear)
    for (const k of Object.keys(this.classes)) { const b = this._build(k, builds?.[k]); if (b) mine[k] = b; }
    const h = { id, cls, level: Math.max(1, Math.min(50, Math.floor(level) || 1)), xp: Math.max(0, +xp || 0), x, y, z, yaw: 0, slots: mine[cls] || c.slots.slice(0, 6), builds: mine, cool: {}, ready: [0, 0, 0, 0, 0, 0],
      hitAt: -99, safeUntil: 0, busyUntil: 0, dashes: this.T.dash.charges, dashAt: 0, dead: false, downAt: 0, integrity: 0, shield: 0, energy: 0, integrityMax: 0, shieldMax: 0, energyMax: 0, power: 1,
      gear: {}, bag: [], mod: null, fx: new Set(), phoenixAt: 0, guard: 0, guardUntil: 0, cores: [], abilities: [], lit: [], rescued: [], beamOn: 0, beamAt: -99, beamHeat: 0, swings: 0, swungAt: -99, surgeUntil: 0, might: 1 };
    const copy = (item) => ({ b: item.b, l: item.l, r: item.r, a: item.a.map((a) => [a[0], a[1]]), ...(item.u && { u: item.u }) });
    for (const slot of SLOTS) { const item = gear?.[slot]; h.gear[slot] = validItem(item) && slotOf(item) === slot ? copy(item) : null; }
    for (const item of Array.isArray(bag) ? bag.slice(0, DROPS.bag) : []) if (validItem(item)) h.bag.push(copy(item));
    for (const core of Array.isArray(cores) ? cores : []) if (CORES[core] && !h.cores.includes(core)) h.cores.push(core);
    for (const a of Array.isArray(abilities) ? abilities : []) if (ABILITIES[a] && !h.abilities.includes(a)) h.abilities.push(a);
    // (the beacons it has lit, on whatever land: "land:place" — those of this land are alight for it)
    // (…and the survivors it has freed: their cages stand empty for it)
    const placed = (list, into) => { for (const k of Array.isArray(list) ? list.slice(0, 80) : []) if (typeof k === 'string' && /^[a-z]{1,12}:\d{1,3}$/.test(k) && !into.includes(k)) into.push(k); };
    placed(lit, h.lit); placed(rescued, h.rescued);
    for (const c of this.chests) if ((c.kind === 'beacon' && h.lit.includes(`${this.land.key}:${c.site}`)) || (c.kind === 'survivor' && h.rescued.includes(`${this.land.key}:${c.site}`))) c.open = true;
    this._stats(h);
    h.integrity = h.integrityMax; h.shield = h.shieldMax; h.energy = h.energyMax;
    this.heroes.set(id, h);
    this.events.push({ e: 'join', who: id });
    return h;
  }
  leave(id) { if (this.heroes.delete(id)) this.events.push({ e: 'leave', who: id }); }
  /** What a hero is worth: its level, and what it wears. */
  _stats(h) {
    const H = this.T.hero, L = h.level - 1, { stats: s, fx } = gearTotals(h.gear), pct = (k, cap = 1e9) => Math.min(cap, s[k] || 0) / 100;
    const C = this.classes[h.cls].stats || {}; // (what a shell of its class is made of)
    h.integrityMax = Math.round((H.integrity + H.perLevel.integrity * L) * (C.integrity || 1) + (s.integrity || 0)); h.shieldMax = Math.round((H.shield + H.perLevel.shield * L) * (C.shield || 1) + (s.shield || 0)); h.energyMax = Math.round(H.energy + H.perLevel.energy * L + (s.energy || 0));
    h.power = (1 + H.perLevel.damage * L) * (1 + pct('damage')) * (C.damage || 1);
    // (each a factor, or a chance, ready to be used)
    h.mod = { fire: 1 + pct('fire'), lightning: 1 + pct('lightning'), force: 1 + pct('force'), frost: 1 + pct('frost'), void: 1 + pct('void'), basic: 1 + pct('basic'), crit: H.crit + pct('crit'), critTimes: H.critTimes + pct('critTimes'), haste: 1 - pct('haste', 50), thrift: 1 - pct('thrift', 50),
      regen: 1 + pct('regen'), recharge: 1 + pct('recharge'), speed: (1 + pct('speed', 40)) * (C.speed || 1), blast: 1 + pct('blast'), burn: 1 + pct('burn'), xp: 1 + pct('xp'), luck: s.luck || 0 };
    h.fx = fx;
    h.integrity = Math.min(h.integrity, h.integrityMax); h.shield = Math.min(h.shield, h.shieldMax); h.energy = Math.min(h.energy, h.energyMax);
  }
  /** What is kept of a hero from one visit to the next. */
  character(id) {
    const h = this.heroes.get(id);
    return h ? JSON.parse(JSON.stringify({ cls: h.cls, level: h.level, xp: Math.round(h.xp), gear: h.gear, bag: h.bag, cores: h.cores, abilities: h.abilities, lit: h.lit, rescued: h.rescued, builds: h.builds })) : null;
  }
  /**
   * Whether six powers are a build a hero of that class may wear: six of the class's own (its `powers`), all
   * different — on the first button one that is `basic` (it costs nothing: there is always something to do), on F
   * one that is `great`, and neither sort anywhere else. → the build (a copy), or null
   */
  _build(cls, slots) {
    const c = this.classes[cls], known = c ? c.powers || c.slots : null;
    if (!known || !Array.isArray(slots) || slots.length !== 6 || new Set(slots).size !== 6) return null;
    for (let i = 0; i < 6; i++) {
      const p = known.includes(slots[i]) ? this.powers[slots[i]] : null;
      if (!p || !!p.basic !== (i === 0) || !!p.great !== (i === 5)) return null;
    }
    return slots.slice();
  }
  /** The hero wears these six from now on: each power keeps what it still has to wait, worn or not. */
  _wear(h, slots) {
    for (let i = 0; i < 6; i++) if (h.slots[i]) h.cool[h.slots[i]] = h.ready[i];
    h.slots = slots;
    for (let i = 0; i < 6; i++) h.ready[i] = h.cool[slots[i]] || 0;
  }
  /**
   * A hero chooses the six powers it wears, among those of its class (`_build` says which builds may be): in the
   * town only — never in a territory. Kept, a build a class. → { ok }
   */
  setBuild(id, slots) {
    const h = this.heroes.get(id);
    if (!h || h.dead) return { ok: false, why: h ? 'down' : 'nobody' };
    if (this.land && !this._town(h.x, h.z)) return { ok: false, why: 'territory' };
    const build = this._build(h.cls, slots);
    if (!build) return { ok: false, why: 'build' };
    this._wear(h, build);
    h.builds[h.cls] = build.slice();
    this.events.push({ e: 'build', who: id });
    return { ok: true };
  }
  /** A hero changes class: in the town only — never in a territory. Its level and what it wears stay. → { ok } */
  setClass(id, cls) {
    const h = this.heroes.get(id);
    if (!h || h.dead || !this.classes[cls]) return { ok: false, why: h && !h.dead ? 'none' : 'down' };
    if (this.land && !this._town(h.x, h.z)) return { ok: false, why: 'territory' };
    h.cls = cls;
    this._wear(h, h.builds[cls] ? h.builds[cls].slice() : this.classes[cls].slots.slice(0, 6));
    // (what the other class had going is over: the page is told, which shows it)
    if (this.now < h.surgeUntil || this.storms.some((k) => k.by === id)) { this.storms = this.storms.filter((k) => k.by !== id); this.events.push({ e: 'still', who: id }); }
    h.surgeUntil = 0;
    this._stats(h);
    h.integrity = h.integrityMax; h.shield = h.shieldMax; h.energy = h.energyMax;
    this.events.push({ e: 'class', who: id, cls });
    return { ok: true };
  }

  /** A hero puts on the component at place `index` of its bag; what it wore there goes to the bag in its place. → { ok } */
  equip(id, index) {
    const h = this.heroes.get(id), item = h?.bag[index];
    if (!h || h.dead || !item) return { ok: false, why: h ? (h.dead ? 'down' : 'none') : 'nobody' };
    const slot = slotOf(item), was = h.gear[slot];
    h.gear[slot] = item;
    if (was) h.bag[index] = was; else h.bag.splice(index, 1);
    this._stats(h);
    this.events.push({ e: 'gear', who: id, slot });
    return { ok: true };
  }
  /** …takes off what it wears in `slot` (if there is room in the bag). */
  unequip(id, slot) {
    const h = this.heroes.get(id), item = h?.gear[slot];
    if (!h || h.dead || !item) return { ok: false, why: 'none' };
    if (h.bag.length >= DROPS.bag) return { ok: false, why: 'full' };
    h.gear[slot] = null;
    h.bag.push(item);
    this._stats(h);
    this.events.push({ e: 'gear', who: id, slot });
    return { ok: true };
  }
  /** …throws away the component at place `index` of its bag. */
  discard(id, index) {
    const h = this.heroes.get(id);
    if (!h || !h.bag[index]) return { ok: false, why: 'none' };
    h.bag.splice(index, 1);
    this.events.push({ e: 'gear', who: id });
    return { ok: true };
  }
  /** Where a hero is: its page's word. */
  move(id, x, y, z, yaw = 0) {
    const h = this.heroes.get(id);
    if (!h || h.dead || !Number.isFinite(x + y + z)) return;
    h.x = x; h.y = y; h.z = z; h.yaw = yaw;
  }

  /**
   * A hero casts the power it wears in `slot` (0 to 5). `aim`: { dx, dy, dz } — where it aims, from its chest — and,
   * for what falls on the ground, { px, pz }. → { ok: true }, or { ok: false, why } and nothing happened.
   */
  cast(id, slot, aim) {
    const h = this.heroes.get(id), now = this.now, no = (why) => ({ ok: false, why });
    if (!h) return no('nobody');
    if (h.dead) return no('down');
    const pid = h.slots[slot], p = pid ? this.powers[pid] : null;
    if (!p) return no('none');
    if (now < h.busyUntil - 0.02) return no('busy');
    if (now < h.ready[slot] - 0.02) return no('cooldown');
    const cost = p.cost * h.mod.thrift;
    if (h.energy < cost) return no('energy');
    let dx = +aim?.dx || 0, dy = +aim?.dy || 0, dz = +aim?.dz || 0;
    const l = Math.hypot(dx, dy, dz);
    if (!(l > 1e-6) || !Number.isFinite(l)) return no('aim');
    dx /= l; dy /= l; dz /= l;
    h.energy -= cost;
    h.ready[slot] = now + p.cooldown * h.mod.haste;
    h.busyUntil = now + (p.busy ?? this.T.hero.busy);
    this._do(h, pid, slot, { dx, dy, dz, px: +aim.px, pz: +aim.pz });
    // (a unique: one power in four is cast a second time, a moment later, for nothing)
    if (h.fx.has('echo') && this.rng.chance(0.25)) this.echoes.push({ at: now + 0.28, who: id, pid, slot, dx, dy, dz, px: +aim.px, pz: +aim.pz });
    return { ok: true };
  }
  /** What a cast does, once it is allowed (`aim`: a unit direction, and a point on the ground for what falls). */
  _do(h, pid, slot, aim, echo = false) {
    const p = this.powers[pid], now = this.now, id = h.id, { dx, dy, dz } = aim;
    const ox = h.x, oy = h.y + this.T.hero.chest, oz = h.z;
    const ev = { e: 'cast', who: id, power: pid, slot, x: ox, y: oy, z: oz, dx, dy, dz };
    if (echo) ev.echo = 1;
    this.events.push(ev);
    if (p.kind === 'bolt') {
      // (a unique: the fireball leaves as three, in a fan, each a little weaker)
      const fan = pid === 'fireball' && h.fx.has('trident') ? [-0.16, 0, 0.16] : [0];
      ev.shots = [];
      for (const turn of fan) {
        const c = Math.cos(turn), s2 = Math.sin(turn), fx = dx * c - dz * s2, fz = dx * s2 + dz * c;
        const s = { id: this.nextId++, team: 0, by: id, power: pid, p, slot, share: fan.length > 1 ? 0.62 : 1, x: ox + fx * 0.6, y: oy + dy * 0.6, z: oz + fz * 0.6, dx: fx, dy, dz: fz, speed: p.speed, left: p.range, r: p.radius, t: now };
        this.shots.push(s);
        ev.shots.push([s.id, fx, fz]);
      }
      ev.shot = ev.shots[0][0];
    } else if (p.kind === 'cone') this._cone(h, p, dx, dz);
    else if (p.kind === 'wall') {
      // through the point asked for — no further than the power reaches —, from side to side of the way there
      let px = aim.px, pz = aim.pz;
      if (!Number.isFinite(px) || !Number.isFinite(pz)) { px = h.x + dx * p.range; pz = h.z + dz * p.range; }
      let ux = px - h.x, uz = pz - h.z, d = Math.hypot(ux, uz);
      if (d > p.range) { px = h.x + (ux * p.range) / d; pz = h.z + (uz * p.range) / d; }
      if (d < 0.5) { ux = dx; uz = dz; d = Math.hypot(ux, uz) || 1; } // (asked for at its own feet: across where it looks)
      ux /= d; uz /= d;
      const half = p.length / 2, y = this.ground.heightAt(px, pz, h.y);
      const z = { id: this.nextId++, wall: true, x: px + uz * half, z: pz - ux * half, x2: px - uz * half, z2: pz + ux * half, y, r: p.width / 2, until: now + p.time, dps: p.dps * h.power * h.mod.fire, by: id, tick: now + this.T.burn.tick, p };
      this.zones.push(z);
      ev.wall = [z.x, z.z, z.x2, z.z2]; ev.py = y; ev.r = z.r; ev.t = p.time; ev.zone = z.id;
    }
    else if (p.kind === 'strike') {
      // where it falls: the point asked for — no further than the power reaches —, on the ground
      let px = aim.px, pz = aim.pz;
      if (!Number.isFinite(px) || !Number.isFinite(pz)) { px = h.x + dx * p.range; pz = h.z + dz * p.range; }
      const d = Math.hypot(px - h.x, pz - h.z);
      if (d > p.range) { px = h.x + ((px - h.x) * p.range) / d; pz = h.z + ((pz - h.z) * p.range) / d; }
      const k = { id: this.nextId++, by: id, power: pid, p, x: px, y: this.ground.heightAt(px, pz, h.y), z: pz, at: now + p.delay };
      this.strikes.push(k);
      ev.px = k.x; ev.py = k.y; ev.pz = k.z; ev.delay = p.delay; ev.r = p.blast * h.mod.blast;
      if (p.rain) {
        // (a rain: the others fall round the first, one after the other — the page is told where and when)
        ev.rain = [];
        for (let n = 1; n < p.rain.n; n++) {
          const a = this.rng() * TAU, far = Math.sqrt(this.rng()) * p.rain.spread, x = k.x + Math.cos(a) * far, z = k.z + Math.sin(a) * far;
          const o = { id: this.nextId++, by: id, power: pid, p, x, y: this.ground.heightAt(x, z, k.y), z, at: now + p.delay + n * p.rain.every };
          this.strikes.push(o);
          ev.rain.push([o.x, o.y, o.z, o.at - now]);
        }
      }
    } else if (p.kind === 'detonate') this._detonate(h, p, pid);
    else if (p.kind === 'chain') this._chain(h, p, pid, ox, oy, oz, dx, dy, dz);
    else if (p.kind === 'beam') this._beam(h, p, slot, ev, ox, oy, oz, dx, dy, dz);
    else if (p.kind === 'melee') {
      // a swing at what is in front — and every third in a row comes down on the ground, all round where it lands
      const C = p.combo;
      h.swings = C && now - h.swungAt <= C.keep ? (h.swings % 3) + 1 : 1;
      h.swungAt = now;
      const heavyNow = !!C && (h.swings === 3 || now < h.surgeUntil); // (a giant's every swing comes down on the ground: a surge)
      ev.n = heavyNow ? 3 : h.swings;
      let struck, landed;
      if (heavyNow) {
        let hx = dx, hz = dz, l = Math.hypot(hx, hz);
        if (l < 0.05) { hx = Math.sin(h.yaw); hz = Math.cos(h.yaw); l = 1; }
        hx /= l; hz /= l;
        ev.r = C.radius * h.mod.blast; ev.at = [h.x + hx * 1.6, h.y, h.z + hz * 1.6];
        const heavy = { ...p, push: C.push, shock: C.shock }, W = C.wave, g = this.ground, chest = this.T.hero.chest;
        // (the wave first — what stands further along its way, not what the blow itself is about to strike)
        if (W) {
          ev.wave = [hx, hz, W.reach];
          for (const m of this.monsters) {
            if (m.dead || Math.abs(m.y - h.y) > 6) continue;
            const vx = m.x - h.x, vz = m.z - h.z, along = vx * hx + vz * hz;
            if (along < 0 || along > W.reach + m.radius || Math.abs(vx * hz - vz * hx) > W.width + m.radius) continue;
            if (Math.hypot(m.x - ev.at[0], m.y + m.height * 0.5 - (h.y + 0.6), m.z - ev.at[2]) - m.radius <= ev.r) continue;
            if (!g.sees(h.x, h.y + chest, h.z, m.x, m.y + m.height * 0.5, m.z)) continue;
            const roll = this._roll(h, p, m, C.times * W.share, slot === 0);
            this._shock(m, C.shock);
            this._cold(m, p);
            this._hurt(m, roll.n, id, p.element, roll.crit);
            this._push(m, h.x, h.z, C.push * 0.6);
          }
        }
        landed = this._blast(ev.at[0], h.y + 0.6, ev.at[2], ev.r, h, heavy, null, C.times, slot === 0);
        struck = landed + (W ? 1 : 0);
      } else struck = landed = this._cone(h, p, dx, dz, slot === 0);
      if (struck && p.gain) h.energy = Math.min(h.energyMax, h.energy + p.gain);
      if (landed && p.siphon) h.shield = Math.min(h.shieldMax, h.shield + p.siphon * Math.min(3, landed)); // (a blade that mends the shell as it cuts — on what it cuts)
    } else if (p.kind === 'charge') {
      // the hero rushes where it aims, as far as the ground lets it: what stands in its way is struck and thrown aside
      let hx = dx, hz = dz, l = Math.hypot(hx, hz);
      if (l < 0.05) { hx = Math.sin(h.yaw); hz = Math.cos(h.yaw); l = 1; }
      hx /= l; hz /= l;
      const g = this.ground;
      let far = 0;
      for (let d = 1; d <= p.reach; d += 1) { if (!g.walks(h.x, h.z, h.x + hx * d, h.z + hz * d)) break; far = d; }
      for (const m of this.monsters) {
        if (m.dead || Math.abs(m.y - h.y) > 6) continue;
        const vx = m.x - h.x, vz = m.z - h.z, along = Math.max(0, Math.min(far, vx * hx + vz * hz)); // (how far along the way it stands)
        if (Math.hypot(vx - hx * along, vz - hz * along) > p.radius + m.radius) continue;
        const roll = this._roll(h, p, m);
        this._shock(m, p.shock);
        this._cold(m, p);
        this._hurt(m, roll.n, id, p.element, roll.crit);
        if (p.push) this._push(m, h.x + hx * (along - 2), h.z + hz * (along - 2), p.push); // (aside, and on)
      }
      h.x += hx * far; h.z += hz * far; h.y = g.heightAt(h.x, h.z, h.y);
      h.safeUntil = Math.max(h.safeUntil, now + p.safe);
      ev.to = [h.x, h.y, h.z]; ev.r = p.radius; ev.t = p.time * (far / p.reach);
    } else if (p.kind === 'orb') {
      let hx = dx, hz = dz, l = Math.hypot(hx, hz);
      if (l < 0.05) { hx = Math.sin(h.yaw); hz = Math.cos(h.yaw); l = 1; }
      hx /= l; hz /= l;
      const s = { id: this.nextId++, team: 0, by: id, power: pid, p, slot, orb: true, zapAt: now + 0.15, x: ox + hx, y: oy, z: oz + hz, dx: hx, dy: 0, dz: hz, speed: p.speed, left: p.range, r: 0, t: now };
      this.shots.push(s);
      ev.shots = [[s.id, hx, hz]]; ev.shot = s.id; ev.dy = 0;
    } else if (p.kind === 'nova') {
      ev.r = p.radius * h.mod.blast;
      this._blast(h.x, h.y + 0.6, h.z, ev.r, h, p);
    } else if (p.kind === 'blink') {
      // the hero is somewhere else: as far as it asks, as far as the ground lets it — and what stood round it is struck
      let hx = dx, hz = dz, l = Math.hypot(hx, hz);
      if (l < 0.05) { hx = Math.sin(h.yaw); hz = Math.cos(h.yaw); l = 1; }
      hx /= l; hz /= l;
      const g = this.ground;
      let far = 0;
      for (let d = 1; d <= p.reach; d += 1) { if (!g.walks(h.x, h.z, h.x + hx * d, h.z + hz * d)) break; far = d; }
      ev.r = p.radius * h.mod.blast;
      this._blast(h.x, h.y + 0.6, h.z, ev.r, h, p);
      h.x += hx * far; h.z += hz * far; h.y = g.heightAt(h.x, h.z, h.y);
      h.safeUntil = Math.max(h.safeUntil, now + 0.3);
      ev.to = [h.x, h.y, h.z];
      // (…and what stands where it arrives — if that is somewhere else)
      if (p.arrive && far > ev.r) { ev.both = 1; this._blast(h.x, h.y + 0.6, h.z, ev.r, h, p); }
    } else if (p.kind === 'ward') {
      h.shield = Math.min(h.shieldMax, h.shield + p.shield);
      h.guard = p.guard; h.guardUntil = now + p.time;
      ev.t = p.time;
    } else if (p.kind === 'dome') {
      const d = { id: this.nextId++, x: h.x, y: h.y, z: h.z, r: p.radius * h.mod.blast, until: now + p.time, by: id, mend: p.mend };
      this.domes.push(d);
      ev.dome = d.id; ev.r = d.r; ev.t = p.time;
    } else if (p.kind === 'storm') {
      // a storm rides over the hero from now on — or, planted, stays where it was asked for, no further than the
      // power reaches (one of each power at a time: a second one takes the place of the first)
      this.storms = this.storms.filter((k) => k.by !== id || k.power !== pid);
      const k = { by: id, power: pid, p, r: p.radius * h.mod.blast, until: now + p.time, next: now + 0.3 };
      if (p.plant) {
        let px = aim.px, pz = aim.pz;
        if (!Number.isFinite(px) || !Number.isFinite(pz)) { px = h.x + dx * p.range; pz = h.z + dz * p.range; }
        const d = Math.hypot(px - h.x, pz - h.z);
        if (d > p.range) { px = h.x + ((px - h.x) * p.range) / d; pz = h.z + ((pz - h.z) * p.range) / d; }
        // (not inside a machine that stands there: beside it, on the side of who plants it — where it is seen)
        for (const m of this.monsters) {
          if (m.dead || m.fly || Math.hypot(px - m.x, pz - m.z) >= m.radius + 0.5) continue;
          const far = Math.hypot(h.x - m.x, h.z - m.z) || 1;
          px = m.x + ((h.x - m.x) / far) * (m.radius + 1); pz = m.z + ((h.z - m.z) / far) * (m.radius + 1);
          break;
        }
        k.id = this.nextId++; k.x = px; k.y = this.ground.heightAt(px, pz, h.y); k.z = pz;
        ev.rod = k.id; ev.px = k.x; ev.py = k.y; ev.pz = k.z;
      }
      this.storms.push(k);
      ev.r = k.r; ev.t = p.time;
    } else if (p.kind === 'surge') {
      h.surgeUntil = now + p.time; h.might = p.might || 1;
      ev.t = p.time;
    }
  }
  /** Lightning that leaps: the machine aimed at, then the nearest other one, and so on. */
  _chain(h, p, pid, ox, oy, oz, dx, dy, dz) {
    const pts = [[ox, oy, oz]], first = this._aimed(ox, oy, oz, dx, dy, dz, p.range);
    const hit = new Set();
    let at = first, share = 1;
    for (let k = 0; at && k <= p.jumps; k++) {
      hit.add(at);
      pts.push([at.x, at.y + at.height * 0.5, at.z]);
      const roll = this._roll(h, p, at, share);
      this._shock(at, p.shock);
      this._cold(at, p);
      this._hurt(at, roll.n, h.id, p.element, roll.crit);
      share *= p.fade;
      // the nearest that was not struck yet
      let next = null, near = p.reach;
      for (const m of this.monsters) {
        if (m.dead || hit.has(m)) continue;
        const d = Math.hypot(m.x - at.x, m.y - at.y, m.z - at.z);
        if (d < near) { near = d; next = m; }
      }
      at = next;
    }
    if (!first) pts.push([ox + dx * 12, oy + dy * 12, oz + dz * 12]); // (into the air)
    this.events.push({ e: 'arc', who: h.id, power: pid, pts });
  }
  /** What is aimed at from a point: the machine nearest to the line, no further than `range`, in sight. → it, or null */
  _aimed(ox, oy, oz, dx, dy, dz, range) {
    const g = this.ground;
    let first = null, best = Infinity;
    for (const m of this.monsters) {
      if (m.dead) continue;
      const cx = m.x - ox, cy = m.y + m.height * 0.5 - oy, cz = m.z - oz, along = cx * dx + cy * dy + cz * dz;
      if (along < 0 || along > range) continue;
      const off = Math.sqrt(Math.max(0, cx * cx + cy * cy + cz * cz - along * along));
      if (off > m.radius + 1.2 + along * 0.06 || along + off * 3 >= best) continue;
      if (!g.sees(ox, oy, oz, m.x, m.y + m.height * 0.5, m.z)) continue;
      best = along + off * 3; first = m;
    }
    return first;
  }
  /** A lash of lightning, held: the machine aimed at is struck — harder each time it stays on the same one — and it leaps on to another. */
  _beam(h, p, slot, ev, ox, oy, oz, dx, dy, dz) {
    const now = this.now, R = p.ramp, m = this._aimed(ox, oy, oz, dx, dy, dz, p.range);
    if (!m) { h.beamOn = 0; ev.to = [ox + dx * p.range, oy + dy * p.range, oz + dz * p.range]; return; } // (into the air)
    h.beamHeat = R && h.beamOn === m.id && now - h.beamAt <= R.keep ? Math.min(R.max, h.beamHeat + R.step) : 0;
    h.beamOn = m.id; h.beamAt = now;
    ev.m = m.id; ev.to = [m.x, m.y + m.height * 0.5, m.z]; ev.heat = R ? h.beamHeat / R.max : 0;
    const roll = this._roll(h, p, m, 1 + h.beamHeat, slot === 0);
    this._shock(m, p.shock);
    this._hurt(m, roll.n, h.id, p.element, roll.crit);
    if (p.gain) h.energy = Math.min(h.energyMax, h.energy + p.gain);
    if (!p.jump) return;
    let next = null, near = p.jump.reach;
    for (const o of this.monsters) { if (o.dead || o === m) continue; const d = Math.hypot(o.x - m.x, o.y - m.y, o.z - m.z); if (d < near) { near = d; next = o; } }
    if (!next) return;
    const more = this._roll(h, p, next, p.jump.share * (1 + h.beamHeat), slot === 0);
    ev.m2 = next.id; ev.also = [next.x, next.y + next.height * 0.5, next.z];
    this._hurt(next, more.n, h.id, p.element, more.crit);
  }
  /** A machine is shocked for `s` seconds: the blow it was winding up is lost, and it takes more meanwhile. */
  _shock(m, s) {
    if (!s || m.dead) return;
    const now = this.now;
    m.shockUntil = Math.max(m.shockUntil, now + s);
    if (m.state === STATE.windup && !m.def.boss) { m.state = STATE.recover; m.until = now + 0.6; m.next = now + 0.6 + m.def.attack.every * 0.5; m.aim = null; this.events.push({ e: 'stun', m: m.id }); }
  }

  /**
   * What the cold of a power does to a machine: slower for `p.slow` s — or, for `p.freeze` s, it neither moves nor
   * strikes, and the blow it was winding up is lost. (A Guardian is not frozen, nor a machine in the middle of its
   * charge or its leap: slowed, for as long.)
   */
  _cold(m, p) {
    if (m.dead || !(p.slow || p.freeze)) return;
    const now = this.now;
    if (p.slow) m.slowUntil = Math.max(m.slowUntil, now + p.slow);
    if (!p.freeze) return;
    if (m.def.boss || m.state === STATE.rush) { m.slowUntil = Math.max(m.slowUntil, now + p.freeze); return; }
    if (!(m.frozenUntil > now)) this.events.push({ e: 'frozen', m: m.id, t: p.freeze });
    m.frozenUntil = Math.max(m.frozenUntil, now + p.freeze);
    if (m.state === STATE.windup) { m.state = STATE.recover; m.until = m.frozenUntil; m.next = m.frozenUntil + m.def.attack.every * 0.5; m.aim = null; m.atk = null; }
  }

  /** A hero dashes: nothing hits it for a moment. (The move itself is its page's.) → { ok } */
  dash(id) {
    const h = this.heroes.get(id), D = this.T.dash, now = this.now;
    if (!h || h.dead || h.dashes <= 0) return { ok: false, why: h && !h.dead ? 'spent' : 'down' };
    if (h.dashes === D.charges) h.dashAt = now + D.recharge;
    h.dashes--;
    h.safeUntil = now + D.safe;
    this.events.push({ e: 'dash', who: id });
    // (a unique: the ground burns where the dash began)
    if (h.fx.has('blink')) this._burnGround(h, h.x, h.y, h.z, 3, 3, 10);
    return { ok: true };
  }

  /** A hero that fell stands again, whole, where its page puts it; the machines let go of it. */
  revive(id, x, y, z) {
    const h = this.heroes.get(id);
    if (!h || !h.dead) return;
    h.dead = false; h.x = x; h.y = y; h.z = z;
    h.integrity = h.integrityMax; h.shield = h.shieldMax; h.energy = h.energyMax; h.hitAt = -99;
    for (const m of this.monsters) if (m.target === id) this._release(m);
    this.events.push({ e: 'up', who: id });
  }

  // ------------------------------------------------------------------------------------------------ hits
  /** How hard a power of hero `h` hits machine `m` this time. */
  _roll(h, p, m, share = 1, basic = false) {
    const H = this.T.hero, crit = this.rng.chance(h.mod.crit);
    let n = this.rng.range(p.damage[0], p.damage[1]) * h.power * share * (h.mod[p.element] || 1) * (basic ? h.mod.basic : 1);
    if (crit) n *= h.mod.critTimes;
    if (m && h.y - m.y > H.high) n *= H.highTimes;
    if (this.now < h.surgeUntil) n *= h.might; // (a surge: everything it strikes is struck harder)
    return { n, crit };
  }
  /** A machine loses `n`. `by`: the hero who did it. `kind`: what with (for the page: the colour of the number). */
  _hurt(m, n, by, kind = '', crit = false) {
    if (m.dead) return;
    if (m.shockUntil > this.now) n *= this.T.shock.times; // (shocked: it takes more)
    if (m.frozenUntil > this.now) n *= this.T.freeze.times; // (frozen: more still)
    if (m.resist) n *= 1 - m.resist; // (plated: it takes less)
    // (a shell in front: what comes from where it faces is turned aside — but not while it strikes or is shocked:
    // then it is open; and what burns it already burns on)
    const G = m.def.guard, from = G && kind !== 'burn' && m.state !== STATE.windup && m.state !== STATE.recover && !(m.shockUntil > this.now) ? this.heroes.get(by) : null;
    let turned = 0;
    if (from) {
      const dx = from.x - m.x, dz = from.z - m.z, d = Math.hypot(dx, dz) || 1;
      if ((dx * Math.sin(m.yaw) + dz * Math.cos(m.yaw)) / d > G.cos) { n *= G.takes; turned = 1; }
    }
    n = Math.max(1, Math.round(n));
    m.hp -= n;
    this.events.push(turned ? { e: 'hit', m: m.id, n, k: kind, c: crit ? 1 : 0, by, g: 1 } : { e: 'hit', m: m.id, n, k: kind, c: crit ? 1 : 0, by });
    if (!m.target && by && m.state !== STATE.home) m.target = by; // (hit from afar: it comes)
    if (m.hp <= 0) { this._kill(m, by); return; }
    const def = m.def;
    if (!def.boss) return;
    // a Guardian: at shares of its health it calls other machines to it; under the last it rages
    while (def.phases && m.phase < def.phases.length && m.hp / m.hpMax <= def.phases[m.phase].at) {
      const adds = def.phases[m.phase].adds;
      for (let k = 0; k < adds.length; k += 2) for (let n = adds[k + 1]; n > 0; n--) { const add = this.spawn(adds[k], m.x, m.z, { level: Math.max(1, m.level - 1), camp: m.camp, spread: 7 }); add.target = by || m.target; }
      this.events.push({ e: 'phase', m: m.id, n: ++m.phase });
    }
    if (def.enrage && !m.enraged && m.hp / m.hpMax <= def.enrage.at) { m.enraged = true; m.haste = def.enrage.times; this.events.push({ e: 'enrage', m: m.id }); }
  }
  _kill(m, by) {
    m.dead = true; m.hp = 0;
    const camp = this.camps[m.camp];
    if (camp) camp.alive--;
    this.events.push({ e: 'die', m: m.id, by, x: m.x, y: m.y, z: m.z });
    // what its modifiers make of its fall: it bursts a moment later — a ring on the ground says where —, or smaller ones stand where it was
    for (const id of m.mods) {
      const o = this.mods[id];
      if (o.burst) {
        const r = o.burst.radius * m.size;
        this.bursts.push({ at: this.now + o.burst.delay, x: m.x, y: m.y - m.fly, z: m.z, r, dmg: this.rng.range(o.burst.damage[0], o.burst.damage[1]) * m.dmg, by: m.id });
        this.events.push({ e: 'wind', m: m.id, t: o.burst.delay, r, x: m.x, y: m.y - m.fly, z: m.z });
      }
      if (o.split && m.size >= 1) for (let k = 0; k < o.split; k++) { const child = this.spawn(m.fam, m.x, m.z, { level: m.level, camp: m.camp, spread: 1.6, mods: [], small: 0.72 }); child.target = by || m.target; }
    }
    // (what a maker made falls with it)
    if (m.def.attack.kind === 'spawn') for (const o of this.monsters) if (!o.dead && o.maker === m.id) this._kill(o, 0);
    // (a root of the corruption: the land's Guardian is the weaker for its fall — the one that stands, and the one to come)
    if (m.def.node) {
      const o = camp && this.sites.find((s) => s.id === camp.site);
      if (o) o.gone = true;
      this.weak = Math.min(this.T.node.most, this.weak + this.T.node.weak);
      for (const b of this.monsters) if (b.def.boss && !b.dead && b.hpFull) { const max = Math.round(b.hpFull * (1 - this.weak)); b.hp = Math.min(b.hp, max); b.hpMax = max; }
      this.events.push({ e: 'node', m: m.id, site: o ? o.id : -1, weak: this.weak, x: m.x, y: m.y, z: m.z });
    }
    // (one that burst by itself, and one that was made on the spot, leave nothing: no experience, no component)
    if (m.spent || m.maker) return;
    // (a unique: a machine that falls while on fire bursts)
    const killer = this.heroes.get(by);
    if (killer && killer.fx.has('detonator') && m.burnUntil > this.now) {
      this.events.push({ e: 'boom', x: m.x, y: m.y + m.height * 0.5, z: m.z, r: 3.5, power: 'combust' });
      this._blast(m.x, m.y + m.height * 0.5, m.z, 3.5, killer, { damage: [14, 20], element: 'fire', burn: 1 }, m);
    }
    // the experience goes to everybody near — and each finds what the machine leaves for them
    const X = this.T.xp, g = this.ground, boss = m.def.boss ? this.land?.boss : null;
    if (m.def.boss) this.events.push({ e: 'boss', m: m.id, x: m.x, y: m.y, z: m.z });
    for (const h of this.heroes.values()) {
      if (h.dead || Math.hypot(h.x - m.x, h.z - m.z) > X.share) continue;
      // (a Guardian: its core the first time — with a Legendary component —, a Rare one at least afterwards)
      const first = boss && boss.core && !h.cores.includes(boss.core);
      if (first) { h.cores.push(boss.core); this.events.push({ e: 'core', who: h.id, core: boss.core }); }
      const left = m.def.boss ? [rollItem(this.lootRng, m.level + 1, h.mod.luck + 200, first ? 3 : 2), rollItem(this.lootRng, m.level + 1, h.mod.luck + 100, 1)] : dropsFor(this.lootRng, m.level, m.rank, h.mod.luck);
      for (const item of left) {
        const a = this.lootRng() * TAU, r = 0.4 + this.lootRng() * 1.1, x = m.x + Math.cos(a) * r, z = m.z + Math.sin(a) * r;
        const d = { id: this.nextId++, item, x, y: g.heightAt(x, z, m.y - m.fly), z, who: h.id, until: this.now + DROPS.lasts, told: false };
        this.drops.push(d);
        this.events.push({ e: 'drop', d: d.id, who: h.id, item, x: d.x, y: d.y, z: d.z });
      }
      this._gain(h, m.xp);
    }
  }
  /** A hero gains experience — and, with enough of it, levels: whole again each time. */
  _gain(h, xp) {
    const gain = Math.round(xp * h.mod.xp);
    h.xp += gain;
    this.events.push({ e: 'xp', who: h.id, n: gain });
    while (h.level < 50 && h.xp >= xpFor(h.level, this.T)) {
      h.xp -= xpFor(h.level, this.T);
      h.level++;
      this._stats(h);
      h.integrity = h.integrityMax; h.shield = h.shieldMax; h.energy = h.energyMax;
      this.events.push({ e: 'level', who: h.id, level: h.level });
    }
  }
  /** A power that burns may set a machine on fire. */
  _lit(m, h, p, sure = false) {
    if (m.dead || !p.burn || !(sure || this.rng.chance(p.burn))) return;
    const B = this.T.burn, now = this.now;
    if (!(m.burnUntil > now)) { m.burnTick = now + B.tick; this.events.push({ e: 'lit', m: m.id }); }
    m.burnUntil = now + B.time; m.burnDps = Math.max(m.burnDps, B.dps * h.power * h.mod.fire * h.mod.burn); m.burnBy = h.id;
  }
  _push(m, fromX, fromZ, force) {
    if (m.def.boss || m.def.fixed) return;
    const dx = m.x - fromX, dz = m.z - fromZ, d = Math.hypot(dx, dz) || 1;
    m.pushX += (dx / d) * force; m.pushZ += (dz / d) * force;
  }
  /** Everything within `r` of a point is hit by power `p` of hero `h` — less at the edge; `except`: already hit. → how many */
  _blast(x, y, z, r, h, p, except = null, share = 1, basic = false) {
    let struck = 0;
    for (const m of this.monsters) {
      if (m.dead || m === except) continue;
      const d = Math.hypot(m.x - x, m.y + m.height * 0.5 - y, m.z - z) - m.radius;
      if (d > r) continue;
      struck++;
      const roll = this._roll(h, p, m, share * (1 - 0.5 * Math.max(0, d) / r), basic);
      this._shock(m, p.shock);
      this._cold(m, p);
      this._hurt(m, roll.n, h.id, p.element, roll.crit);
      this._lit(m, h, p);
      if (p.push) this._push(m, x, z, p.push * (1 - 0.5 * Math.max(0, d) / r));
      // (dragged to the middle: a push the other way, just hard enough to stop short of it — see how a push fades in _think)
      if (p.pull) { const flat = Math.hypot(m.x - x, m.z - z); if (flat > 2.2) this._push(m, x, z, -Math.min(45, ((flat - 2) / 0.2222) * p.pull)); }
    }
    return struck;
  }
  /** Everything in front of the hero, within the reach and the angle of power `p`, is hit. → how many */
  _cone(h, p, dx, dz, basic = false) {
    let l = Math.hypot(dx, dz);
    if (l < 0.05) { dx = Math.sin(h.yaw); dz = Math.cos(h.yaw); l = 1; } // (aimed straight up or down: where the robot faces)
    dx /= l; dz /= l;
    const cos = Math.cos((p.angle * Math.PI) / 180), g = this.ground, chest = this.T.hero.chest;
    let struck = 0;
    for (const m of this.monsters) {
      if (m.dead) continue;
      const vx = m.x - h.x, vz = m.z - h.z, d = Math.hypot(vx, vz);
      if (d - m.radius > p.reach || Math.abs(m.y - h.y) > 6) continue;
      // (what is right against the robot is hit whatever the angle says)
      if (d > m.radius + 1 && (vx * dx + vz * dz) / d < cos - m.radius / d) continue;
      if (!g.sees(h.x, h.y + chest, h.z, m.x, m.y + m.height * 0.5, m.z)) continue;
      struck++;
      const roll = this._roll(h, p, m, 1, basic);
      this._shock(m, p.shock);
      this._cold(m, p);
      this._hurt(m, roll.n, h.id, p.element, roll.crit);
      this._lit(m, h, p);
      if (p.push) this._push(m, h.x, h.z, p.push);
    }
    return struck;
  }
  _detonate(h, p, pid) {
    const now = this.now, lit = this.monsters.filter((m) => !m.dead && m.burnUntil > now && Math.hypot(m.x - h.x, m.z - h.z) <= p.range);
    for (const m of lit) {
      const rest = Math.max(0, m.burnUntil - now) * m.burnDps * p.rest, roll = this._roll(h, p, m);
      m.burnUntil = 0;
      this.events.push({ e: 'boom', x: m.x, y: m.y + m.height * 0.5, z: m.z, r: p.blast, power: pid });
      this._hurt(m, roll.n + rest, h.id, p.element, roll.crit);
      this._blast(m.x, m.y + m.height * 0.5, m.z, p.blast, h, p, m, 0.5);
    }
  }
  /** A hero loses `n` — its shield first. Nothing while it dashes. */
  _harm(h, n, by = 0) {
    if (h.dead) return;
    const now = this.now;
    if (now < h.safeUntil) { this.events.push({ e: 'dodge', who: h.id }); return; }
    if (now < h.guardUntil) n *= 1 - h.guard; // (a ward: every blow is weaker)
    n = Math.max(1, Math.round(n));
    const s = Math.min(h.shield, n);
    h.shield -= s; h.integrity -= n - s; h.hitAt = now;
    this.events.push({ e: 'hurt', who: h.id, n, s, by });
    if (h.integrity > 0) return;
    if (h.fx.has('phoenix') && now >= h.phoenixAt) {
      // (a unique: destroyed, the shell starts again at once in a burst of fire — once a minute)
      h.phoenixAt = now + 60;
      h.integrity = Math.round(h.integrityMax * 0.4); h.shield = h.shieldMax; h.safeUntil = now + 1;
      this.events.push({ e: 'phoenix', who: h.id }, { e: 'boom', x: h.x, y: h.y + 0.6, z: h.z, r: 6, power: 'meteor' });
      this._blast(h.x, h.y + 0.6, h.z, 6, h, { damage: [40, 60], element: 'fire', burn: 1, push: 8 });
      return;
    }
    h.integrity = 0; h.dead = true; h.downAt = now; h.surgeUntil = 0;
    this.events.push({ e: 'down', who: h.id });
  }
  /** The ground burns round a point for a while: `r` m, `time` s, `dps` a second (at level 1). */
  _burnGround(h, x, y, z, r, time, dps) {
    const now = this.now, zone = { id: this.nextId++, x, y, z, r, until: now + time, dps: dps * h.power * h.mod.fire, by: h.id, tick: now + this.T.burn.tick, p: { burn: 1 } };
    this.zones.push(zone);
    this.events.push({ e: 'zone', id: zone.id, x, y, z, r, t: time });
  }

  // ------------------------------------------------------------------------------------------------ machines
  /** What the page (or the wire) is told of a machine when it appears. */
  brief(m) { return { id: m.id, fam: m.fam, rank: m.rank, level: m.level, seed: m.seed, x: m.x, y: m.y, z: m.z, yaw: m.yaw, hp: m.hp, hpMax: m.hpMax, size: m.size, mods: m.mods }; }

  /** Puts a machine of family `fam` near (x, z). `rng`: what draws it. → the machine */
  spawn(fam, x, z, { level = 1, rank = 0, camp = -1, rng = this.rng, spread = 0, mods = null, small = 1 } = {}) {
    const def = this.families[fam], g = this.ground, M = this.T.monster, R = M.ranks[rank] || M.ranks[0], L = level - 1;
    // its modifiers: as many as its rank, all different, drawn — unless said (`mods`); a Guardian has none
    if (!mods) {
      mods = [];
      const all = Object.keys(this.mods);
      for (let tries = 0; mods.length < Math.min(rank, all.length) && !def.boss && tries < 40; tries++) { const id = rng.pick(all); if (!mods.includes(id)) mods.push(id); }
    }
    let hpTimes = 1, speedTimes = 1, haste = 1, resist = 0, regen = 0;
    for (const id of mods) { const o = this.mods[id]; hpTimes *= o.hp || 1; speedTimes *= o.speed || 1; haste *= o.haste || 1; resist = Math.max(resist, o.resist || 0); regen += o.regen || 0; }
    const size = R.size * small; // (`small`: one of those a larger one split into)
    // (on ground it can stand on — and, where there is a territory, inside it)
    const fits = (px, pz) => !this._out(px, pz, 0) && (def.fly ? g.kindAt(px, pz) !== NONE : g.walkable(g.cellAt(px, pz)));
    let px = x, pz = z;
    for (let tries = 0; tries < 14; tries++) {
      const a = rng() * TAU, r = spread ? 1.5 + rng() * spread : 0;
      px = x + Math.cos(a) * r; pz = z + Math.sin(a) * r;
      if (fits(px, pz)) break;
      px = x; pz = z;
    }
    const m = { id: this.nextId++, fam, def, rank, level, seed: rng.int(0, 0x7fffffff), camp, x: px, y: 0, z: pz, yaw: rng() * TAU, homeX: px, homeZ: pz, size,
      hpMax: Math.round(def.hp * (1 + M.perLevel.hp * L) * R.hp * hpTimes * (small < 1 ? 0.5 : 1)), hp: 0, dmg: (1 + M.perLevel.damage * L) * R.damage, xp: Math.round(def.xp * (1 + M.perLevel.xp * L) * R.xp),
      radius: def.radius * size, height: def.height * size, fly: def.fly || 0, mods, speedTimes, resist, regen, haste0: haste,
      state: STATE.idle, until: 0, next: 0, target: 0, dead: false, pushX: 0, pushZ: 0, burnUntil: 0, burnDps: 0, burnBy: 0, burnTick: 0,
      way: null, wayAt: -9, wayI: 0, side: rng.chance(0.5) ? 1 : -1, turn: 0, stuck: 0, shockUntil: 0, slowUntil: 0, atk: null, phase: 0, enraged: false, haste, volleyAt: 0, homeAt: 0,
      aim: null, rush: null, maker: 0, mendTo: 0, spent: false, short: 0, frozenUntil: 0 };
    m.hp = m.hpMax;
    m.y = g.heightAt(px, pz, 0) + m.fly;
    this.monsters.push(m);
    if (this.camps[camp]) this.camps[camp].alive++;
    this.events.push({ e: 'spawn', m: this.brief(m) });
    return m;
  }

  /**
   * By the fire of a camp of survivors a hero is whole again in a few seconds — its integrity, its shield, its
   * energy —, unless something has just hurt it: one does not rest in a fight.
   */
  _rest() {
    const R = this.T.rest;
    for (const o of this.sites) {
      if (o.kind !== 'camp') continue;
      for (const h of this.heroes.values()) {
        const by = !h.dead && Math.hypot(h.x - o.x, h.z - o.z) <= R.reach && this.t - h.hitAt >= R.calm;
        if (by !== (h.rest === o.id)) { h.rest = by ? o.id : -1; this.events.push({ e: 'rest', who: h.id, site: o.id, on: by ? 1 : 0 }); }
        if (!by) continue;
        h.integrity = Math.min(h.integrityMax, h.integrity + h.integrityMax * R.rate * this.dt);
        h.shield = Math.min(h.shieldMax, h.shield + h.shieldMax * R.rate * this.dt);
        h.energy = Math.min(h.energyMax, h.energy + h.energyMax * R.rate * this.dt);
      }
    }
  }
  _camps() {
    const M = this.T.monster;
    for (const c of this.camps) {
      let near = Infinity;
      for (const h of this.heroes.values()) if (!h.dead) near = Math.min(near, Math.hypot(h.x - c.x, h.z - c.z));
      if (c.state === ASLEEP) { if (near < M.wake) this._fill(c); }
      else if (c.state === AWAKE) { if (c.alive <= 0) { c.state = CLEARED; c.quiet = 0; this.events.push({ e: 'cleared', camp: c.i, x: c.x, y: c.y, z: c.z }); } }
      else {
        // cleared: filled again — with another pack — once it has been left alone long enough. Not the camp of a
        // place: an outpost taken, a cage's guards fallen, a root destroyed stay so for as long as the visit lasts
        if (c.site !== undefined) continue;
        c.quiet = near > M.sleep ? c.quiet + this.dt : 0;
        if (c.quiet >= M.respawn * (c.boss ? 6 : 1)) { c.state = ASLEEP; c.visit++; }
      }
    }
  }
  /**
   * A hero that comes to a chest opens it: components fall out of it. A vault is its Guardian's: sealed for as long
   * as the Guardian stands (unless the hero holds its core already) — then it gives what the land has to give, an
   * ability the hero keeps (../tables/territories.js, ABILITIES), and more components.
   */
  _finds() {
    for (const c of this.chests) {
      if (c.open) continue;
      for (const h of this.heroes.values()) {
        // (beside it — or, where the find says how `wide` its place is, anywhere on that square: the top of a beacon)
        if (h.dead || Math.abs(h.y - c.y) > 2.2 || (c.wide ? Math.max(Math.abs(h.x - c.x), Math.abs(h.z - c.z)) > c.wide : Math.hypot(h.x - c.x, h.z - c.z) > 2)) continue;
        const vault = c.kind === 'vault';
        if (vault || c.sealed) {
          // (sealed: a vault while its Guardian stands — unless its core is the hero's already —, the cache of an
          // outpost while its garrison does)
          const guard = this.camps.find((k) => (vault ? k.boss : k.site === c.site));
          if (guard && guard.state !== CLEARED && !(vault && h.cores.includes(this.land.boss.core))) {
            if (this.t - c.told > 4) { c.told = this.t; this.events.push({ e: 'sealed', who: h.id, chest: c.i }); }
            continue;
          }
        }
        c.open = true;
        if (c.kind === 'survivor') {
          // a survivor is freed by who opens its cage: it goes home — kept with the hero, and thanked for once
          const key = `${this.land.key}:${c.site}`, first = !h.rescued.includes(key);
          if (first) h.rescued.push(key);
          this.events.push({ e: 'freed', who: h.id, chest: c.i, site: c.site, first: first ? 1 : 0 });
          if (first) {
            this._gain(h, xpFor(h.level, this.T) * this.T.rescue.xp);
            for (let n = 0; n < 2; n++) {
              const item = rollItem(this.lootRng, (this.land?.level?.[0] || 1) + 1, h.mod.luck + 140, 1), a = this.lootRng() * TAU, d = { id: this.nextId++, item, x: c.x + Math.cos(a) * 1.6, y: c.y, z: c.z + Math.sin(a) * 1.6, who: h.id, until: this.now + DROPS.lasts, told: false };
              this.drops.push(d);
              this.events.push({ e: 'drop', d: d.id, who: h.id, item, x: d.x, y: d.y, z: d.z });
            }
          }
          break;
        }
        if (c.kind === 'beacon') {
          // a beacon is lit by who stands at its top: kept with the hero — the first time is worth something
          const key = `${this.land.key}:${c.site}`, first = !h.lit.includes(key);
          if (first) h.lit.push(key);
          this.events.push({ e: 'beacon', who: h.id, chest: c.i, site: c.site, first: first ? 1 : 0 });
          if (first) {
            this._gain(h, xpFor(h.level, this.T) * this.T.beacon.xp);
            const item = rollItem(this.lootRng, (this.land?.level?.[0] || 1) + 1, h.mod.luck + 120, 1);
            const d = { id: this.nextId++, item, x: c.x + 1.2, y: c.y, z: c.z, who: h.id, until: this.now + DROPS.lasts, told: false };
            this.drops.push(d);
            this.events.push({ e: 'drop', d: d.id, who: h.id, item, x: d.x, y: d.y, z: d.z });
          }
          break;
        }
        const fresh = vault && c.gift && ABILITIES[c.gift] && !h.abilities.includes(c.gift);
        if (fresh) h.abilities.push(c.gift);
        this.events.push({ e: vault ? 'vault' : 'chest', who: h.id, chest: c.i, ...(vault && { gift: fresh ? c.gift : null }) });
        const level = (this.land?.level?.[0] || 1) + (vault ? 2 : 1);
        // (a vault that has given already holds nothing more)
        for (let n = vault ? (fresh ? 3 : 0) : 2; n > 0; n--) {
          const item = rollItem(this.lootRng, level, h.mod.luck + (vault ? 200 : 120), vault && n === 3 ? 2 : 1), a = this.lootRng() * TAU, r = 1.3 + this.lootRng() * 0.9, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
          const d = { id: this.nextId++, item, x, y: this.ground.heightAt(x, z, c.y), z, who: h.id, until: this.now + DROPS.lasts, told: false };
          this.drops.push(d);
          this.events.push({ e: 'drop', d: d.id, who: h.id, item, x: d.x, y: d.y, z: d.z });
        }
        break;
      }
    }
  }
  /** The pack of a camp, drawn from the seed of the instance, the camp and how many times it was filled. */
  _fill(c) {
    const land = this.land, M = this.T.monster, rng = rngOf(hash(this.seed, 0x9ac, c.i, c.visit));
    if (c.boss) {
      // (the Guardian, alone — weaker by what the roots of the corruption destroyed on this visit took from it)
      c.state = AWAKE;
      const b = this.spawn(land.boss.family, c.x, c.z, { level: land.boss.level, camp: c.i, rng });
      b.hpFull = b.hpMax;
      if (this.weak) { b.hpMax = Math.round(b.hpFull * (1 - this.weak)); b.hp = b.hpMax; }
      return;
    }
    // (a place that is held — an outpost: its garrison, as the land's table has it; a root of the corruption: the
    // root itself, and one of the land's packs round it — else one of the land's packs)
    const site = c.site !== undefined ? this.sites.find((o) => o.id === c.site) : null, drawn = rng.weighted(land.packs.map(([w, of]) => [of, w]));
    const pack = site?.kind === 'outpost' && land.garrison ? land.garrison : drawn;
    // (further into the territory, higher levels)
    const far = land.depth ? Math.min(1, land.depth(c.x, c.z)) : Math.min(1, Math.hypot(c.x - land.entry.x, c.z - land.entry.z) / 220); // (a land of terraces says: the higher, the deeper)
    const level = land.level[0] + Math.round((land.level[1] - land.level[0]) * Math.min(1, far * 0.8 + rng() * 0.35));
    c.state = AWAKE;
    // (most are ordinary; now and then a Rare, an Elite, a Legendary one)
    const O = M.odds, rank = () => { const r = rng(); return r < O[3] ? 3 : r < O[3] + O[2] ? 2 : r < O[3] + O[2] + O[1] ? 1 : 0; };
    for (const [fam, a, b] of pack) for (let n = rng.int(a, b); n > 0; n--) this.spawn(fam, c.x, c.z, { level, rank: rank(), camp: c.i, rng, spread: site ? 6 : 10 });
    if (site?.kind === 'node') this.spawn('node', c.x, c.z, { level, camp: c.i, rng, mods: [] });
  }
  /** How far a place is from the stretch between two others (on the map: heights are left out). */
  _off(x, z, ax, az, bx, bz) {
    const ux = bx - ax, uz = bz - az, l = ux * ux + uz * uz, t = l ? Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / l)) : 0;
    return Math.hypot(x - ax - ux * t, z - az - uz * t);
  }
  /** Is a place out of the territory by more than `by` m? (never, on a ground with no territory) */
  _out(x, z, by) { const b = this.land?.box; return !!b && (x < b[0] - by || x > b[2] + by || z < b[1] - by || z > b[3] + by); }
  /**
   * Is a place the town: out of the territory's box by more than `edge` m? (never, on a ground with no territory)
   * Short of that line the territory's machines hunt and a hero fights — one line for both (the page draws the
   * same one: Fight.before), or there is a strip where one is shot at and cannot answer. Beyond it nothing wakes
   * for who stands there, what hunted them lets go, and a hero changes class and build.
   */
  _town(x, z) { return this._out(x, z, this.T.monster.edge); }
  /** A machine lets go: it walks back to where it was put, whole again. */
  _release(m) {
    if (m.rush && m.rush.t1) { m.x = m.rush.x1; m.z = m.rush.z1; m.y = m.rush.y1; } // (in the air: it comes down where it was going)
    m.target = 0; m.state = STATE.home; m.homeAt = this.t; m.hp = m.hpMax; m.burnUntil = 0; m.way = null; m.wayAt = -9; m.stuck = 0; m.phase = 0; m.enraged = false; m.haste = m.haste0; m.atk = null; m.aim = null; m.rush = null; m.short = 0;
    this.events.push({ e: 'calm', m: m.id, hp: m.hp });
  }

  /** Moves a machine by (sx, sz) if the ground lets it — along one of the two otherwise (unless `strict`). → did it move? */
  _shift(m, sx, sz, strict = false) {
    const g = this.ground;
    const from = g.cellAt(m.x, m.z);
    const ok = (x, z) => {
      if (m.fly) return g.kindAt(x, z) !== NONE;
      const to = g.cellAt(x, z);
      if (to < 0 || !g.walkable(to)) return false;
      if (to === from || from < 0) return true;
      const ddx = (to % g.W) - (from % g.W), ddz = Math.floor(to / g.W) - Math.floor(from / g.W);
      return Math.abs(ddx) <= 1 && Math.abs(ddz) <= 1 && g.linked(from, DIR[(ddz + 1) * 3 + ddx + 1]);
    };
    if (ok(m.x + sx, m.z + sz)) { m.x += sx; m.z += sz; }
    else if (strict) return false;
    else if (sx && ok(m.x + sx, m.z)) m.x += sx;
    else if (sz && ok(m.x, m.z + sz)) m.z += sz;
    else return false;
    m.y = g.heightAt(m.x, m.z, m.y - m.fly) + m.fly;
    return true;
  }
  /** A machine goes towards (tx, tz) at `speed`: straight where the map lets a walker through, else along a way. → did it move? */
  _go(m, tx, tz, speed) {
    if (m.def.fixed) return false; // (it stands where it was put)
    const g = this.ground, now = this.t;
    let gx = tx, gz = tz;
    if (!m.fly) {
      if (now - m.wayAt > 0.7) {
        // (thought over now and then, not at every step — and only a few ways are looked for in one step)
        if (g.walks(m.x, m.z, tx, tz)) { m.way = null; m.wayAt = now; }
        else if (this._paths > 0) { this._paths--; m.way = g.path(g.cellAt(m.x, m.z), g.cellAt(tx, tz), 900); m.wayI = 0; m.wayAt = now; }
      }
      if (m.way && m.way.length) {
        while (m.wayI < m.way.length - 1 && Math.hypot(g.cx(m.way[m.wayI]) - m.x, g.cz(m.way[m.wayI]) - m.z) < 1.5) m.wayI++;
        gx = g.cx(m.way[m.wayI]); gz = g.cz(m.way[m.wayI]);
      }
    }
    const dx = gx - m.x, dz = gz - m.z, d = Math.hypot(dx, dz);
    if (d < 1e-3) return true;
    const len = Math.min(d, speed * this.dt);
    m.yaw = Math.atan2(dx, dz);
    return this._shift(m, (dx / d) * len, (dz / d) * len);
  }

  _think() {
    const now = this.t, M = this.T.monster, g = this.ground, chest = this.T.hero.chest, list = this.monsters;
    this._paths = 4;
    for (const m of list) {
      if (m.dead) continue;
      // (carried — a charge, a leap —: nothing else happens to it until that is over)
      if (m.state === STATE.rush) { this._rush(m, m.def.attack); m.pushX = m.pushZ = 0; continue; }
      // (frozen: it neither moves nor strikes — nor is thrown back — until it thaws)
      if (m.frozenUntil > now) { m.pushX = m.pushZ = 0; continue; }
      const A = m.atk || m.def.attack, speed = m.def.speed * m.speedTimes * (m.slowUntil > now ? this.T.slow.times : 1) * (m.enraged ? 1.15 : 1), yaw0 = m.yaw;
      let h = m.target ? this.heroes.get(m.target) : null;
      if (h && h.dead) h = null;
      const fromHome = Math.hypot(m.x - m.homeX, m.z - m.homeZ);
      // it lets go: too far from where it was put, its target lost or gone into the town — and it goes no further
      // out of its territory itself (the town is safe: nothing is thrown at who stands there, from however near)
      if (h && (fromHome > M.leash || Math.hypot(h.x - m.x, h.z - m.z) > M.lose || this._town(m.x, m.z) || this._town(h.x, h.z))) { this._release(m); h = null; }
      if (m.state === STATE.home) {
        if (fromHome < 1.6) m.state = STATE.idle;
        else if (now - m.homeAt > M.back) {
          // (it does not find its way back — a pocket of ground, something in the way —: it is put back where it was)
          m.x = m.homeX; m.z = m.homeZ; m.y = g.heightAt(m.x, m.z, m.y - m.fly) + m.fly; m.state = STATE.idle;
        } else this._go(m, m.homeX, m.homeZ, speed);
      } else {
        if (!h) {
          // who comes near wakes it
          let best = m.def.aggro;
          for (const o of this.heroes.values()) {
            if (o.dead) continue;
            const d = Math.hypot(o.x - m.x, o.z - m.z);
            if (d < best && Math.abs(o.y - m.y) < 14 && !this._town(o.x, o.z)) { best = d; h = o; }
          }
          if (h && !m.target) {
            m.next = now + 0.3 + this.rng() * 0.9; // (it does not strike the moment it wakes)
            // (a pack is one: when one of a camp wakes, the others of that camp come too)
            if (m.camp >= 0) for (const o of list) if (o !== m && o.camp === m.camp && !o.dead && !o.target && o.state !== STATE.home) { o.target = h.id; o.next = now + 0.4 + this.rng() * 1.2; }
          }
        }
        m.target = h ? h.id : 0;
        if (!h) { m.state = STATE.idle; m.aim = null; }
        else {
          const dx = h.x - m.x, dz = h.z - m.z, d = Math.hypot(dx, dz);
          if (m.state === STATE.windup) {
            if (!m.aim) m.yaw = Math.atan2(dx, dz); // (a charge, a ray: its line is chosen, and it holds it)
            if (now >= m.until) {
              const carried = A.kind === 'charge' || A.kind === 'leap';
              if (carried) this._launch(m, A); else this._strike(m, h, A);
              if (m.dead) continue; // (it burst)
              if (!carried) { m.state = STATE.recover; m.until = now + (A.rest || 0.35); }
              const every = (A.every * (0.85 + this.rng() * 0.35)) / m.haste;
              if (A.kind === 'volley') { m.volleyAt = now + every; m.next = Math.max(m.next, now + 1.2); } else m.next = now + every;
              m.atk = null; m.aim = null;
            }
          } else if (m.state === STATE.recover) {
            if (now >= m.until) m.state = STATE.chase;
          } else {
            m.state = STATE.chase;
            const V = m.def.volley;
            if (V && d > V.min && now >= m.volleyAt && g.sees(m.x, m.y + m.height * 0.6, m.z, h.x, h.y + chest, h.z)) {
              // (a Guardian throws a volley at who keeps away)
              m.atk = V; m.state = STATE.windup; m.until = now + V.windup / m.haste; m.yaw = Math.atan2(dx, dz);
              this.events.push({ e: 'wind', m: m.id, t: V.windup / m.haste });
            } else if (A.kind === 'bite' || A.kind === 'slam' || A.kind === 'blast') {
              if (d <= A.reach + m.radius - m.def.radius) {
                m.yaw = Math.atan2(dx, dz);
                if (now >= m.next && (m.def.boss || !(m.shockUntil > now))) {
                  m.state = STATE.windup; m.until = now + A.windup / m.haste;
                  // (a slam is seen coming: where it will land is told — and so is one that is about to burst)
                  this.events.push(A.kind !== 'bite' ? { e: 'wind', m: m.id, t: A.windup / m.haste, r: A.radius * m.size, x: m.x, y: m.y - m.fly, z: m.z } : { e: 'wind', m: m.id, t: A.windup });
                }
                m.stuck = 0;
              } else if (this._go(m, h.x, h.z, speed)) m.stuck = 0;
              else if ((m.stuck += this.dt) > M.stuck) this._release(m); // (it cannot get there: a ledge, water — it gives up)
            } else if (A.kind === 'charge' || A.kind === 'leap') {
              // it wants its run: its target in sight and near enough, it sets itself — and where it will go is told
              // (a lane for a charge, a ring where a leap comes down); between two it keeps a little way off
              const sees = g.sees(m.x, m.y + m.height * 0.5, m.z, h.x, h.y + chest, h.z), ready = now >= m.next && !(m.shockUntil > now);
              m.yaw = Math.atan2(dx, dz);
              if (d > A.max || !sees) { if (this._go(m, h.x, h.z, speed)) m.stuck = 0; else if ((m.stuck += this.dt) > M.stuck) this._release(m); }
              else if (ready && (A.kind === 'charge' ? d > 0.5 : this._lands(m, h, A, dx, dz, d))) {
                const t = A.windup / m.haste;
                m.state = STATE.windup; m.until = now + t; m.stuck = 0;
                if (A.kind === 'charge') { m.aim = { ux: dx / d, uz: dz / d, need: d }; this.events.push(this._lane(m, t, dx / d, dz / d, A.length, A.width)); }
                else this.events.push({ e: 'wind', m: m.id, t: t + A.air, r: A.radius * m.size, x: m.aim.x, y: m.aim.y, z: m.aim.z });
              } else if (ready && A.kind === 'leap' && (m.stuck += this.dt) > M.stuck) this._release(m); // (nowhere to come down where its target is: it gives up)
              else if (d < A.keep) {
                // (too near for its run: it backs off — from right on top of its target, the way it faces)
                const k = d > 0.5 ? 4 / d : 0;
                this._go(m, m.x - (k ? dx * k : Math.sin(m.yaw) * 4), m.z - (k ? dz * k : Math.cos(m.yaw) * 4), speed * 0.6);
                if (k) m.yaw = Math.atan2(dx, dz);
              } else {
                if (now >= m.turn) { m.turn = now + 1.5 + this.rng() * 2.5; if (this.rng.chance(0.4)) m.side = -m.side; }
                this._go(m, m.x - dz * m.side, m.z + dx * m.side, speed * 0.5);
                if (d > 0.5) m.yaw = Math.atan2(dx, dz);
              }
            } else if (A.kind === 'mend') {
              // it keeps out of the fight, and now and then mends the worst hurt of the machines near it
              if (d < A.min) this._go(m, m.x - dx, m.z - dz, speed);
              else if (d > A.max) this._go(m, h.x, h.z, speed * 0.8);
              else {
                if (now >= m.turn) { m.turn = now + 1.5 + this.rng() * 2.5; if (this.rng.chance(0.4)) m.side = -m.side; }
                this._go(m, m.x - dz * m.side, m.z + dx * m.side, speed * 0.4);
              }
              if (now >= m.next && !(m.shockUntil > now)) {
                let worst = null, share = 0.97;
                for (const o of list) {
                  if (o === m || o.dead || o.def.attack.kind === 'mend' || Math.hypot(o.x - m.x, o.z - m.z) > A.range) continue;
                  const s = o.hp / o.hpMax;
                  if (s < share) { share = s; worst = o; }
                }
                if (worst) { m.state = STATE.windup; m.until = now + A.windup; m.mendTo = worst.id; m.yaw = Math.atan2(worst.x - m.x, worst.z - m.z); m.aim = { hold: true }; this.events.push({ e: 'wind', m: m.id, t: A.windup, to: worst.id }); }
                else m.next = now + 0.5;
              }
            } else if (A.kind === 'spawn') {
              // it stands where it is and makes others, for as long as fewer than `most` of its own are about
              m.yaw = Math.atan2(dx, dz);
              if (now >= m.next) {
                let mine = 0;
                for (const o of list) if (!o.dead && o.maker === m.id) mine++;
                if (mine < A.most) { m.state = STATE.windup; m.until = now + A.windup; this.events.push({ e: 'wind', m: m.id, t: A.windup }); }
                else m.next = now + 1;
              }
            } else {
              // keeps its distance, and throws when it sees its target (a mortar throws over what is in the way)
              const sees = A.kind === 'mortar' || g.sees(m.x, m.y + (A.from ? m.height * A.from : 0), m.z, h.x, h.y + chest, h.z);
              if (d > A.max || !sees) this._go(m, h.x, h.z, speed);
              else if (d < A.min) this._go(m, m.x - dx, m.z - dz, speed * 0.8);
              else {
                if (now >= m.turn) { m.turn = now + 1.5 + this.rng() * 2.5; if (this.rng.chance(0.4)) m.side = -m.side; }
                this._go(m, m.x - dz * m.side, m.z + dx * m.side, speed * 0.45);
              }
              m.yaw = Math.atan2(dx, dz);
              if (sees && d <= A.max + 2 && now >= m.next && !(m.shockUntil > now)) {
                m.state = STATE.windup; m.until = now + A.windup;
                // (a ray: its line is chosen now, and shown — who steps off it is not struck)
                if (A.kind === 'beam' && d > 0.5) { m.aim = { ux: dx / d, uz: dz / d }; this.events.push(this._lane(m, A.windup, dx / d, dz / d, A.range, A.width)); }
                else this.events.push({ e: 'wind', m: m.id, t: A.windup });
              }
            }
          }
        }
      }
      // thrown back by a blast: it slides, less and less
      if (m.pushX || m.pushZ) {
        this._shift(m, m.pushX * this.dt, m.pushZ * this.dt);
        m.pushX *= 0.55; m.pushZ *= 0.55;
        if (Math.abs(m.pushX) + Math.abs(m.pushZ) < 0.3) m.pushX = m.pushZ = 0;
      }
      // (one that is slow to turn: it faces where it wants to only little by little — one can get round it)
      if (m.def.turn) m.yaw = veer(yaw0, m.yaw, m.def.turn * this.dt);
    }
    // two machines are never in the same place (one that stands fast, or is carried, is not the one that gives way)
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.dead) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.dead || !a.fly !== !b.fly) continue;
        const dx = b.x - a.x, dz = b.z - a.z, min = (a.radius + b.radius) * 0.9;
        if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
        const d = Math.hypot(dx, dz);
        if (d >= min) continue;
        const fa = a.def.fixed || a.state === STATE.rush || a.frozenUntil > now, fb = b.def.fixed || b.state === STATE.rush || b.frozenUntil > now;
        if (fa && fb) continue;
        const k = ((min - d) * (fa || fb ? 1 : 0.5)) / (d || 1), ux = d ? dx : 1, uz = d ? dz : 0;
        if (!fa) this._shift(a, -ux * k, -uz * k);
        if (!fb) this._shift(b, ux * k, uz * k);
      }
    }
  }
  /** What is told of a wind-up whose blow will go along a line: from the machine, `len` m along (ux, uz), `w` m either side — and how high the ground is at both ends. */
  _lane(m, t, ux, uz, len, w) {
    const x1 = m.x + ux * len, z1 = m.z + uz * len, y = m.y - m.fly;
    return { e: 'wind', m: m.id, t, line: [m.x, m.z, x1, z1], w, y, y1: this.ground.heightAt(x1, z1, y) };
  }
  /**
   * Where a leap at hero `h` would come down: its place — or, for one that only hops so far (`hop` m), that far
   * towards it. → true, and `m.aim` is that place, if it is ground one can stand on, on the territory, and no more
   * than `climb` m higher or lower than where the machine stands.
   */
  _lands(m, h, A, dx, dz, d) {
    const g = this.ground, k = A.hop && d > A.hop ? A.hop / d : 1, x = m.x + dx * k, z = m.z + dz * k;
    if (!g.walkable(g.cellAt(x, z)) || this._out(x, z, 0)) return false;
    const y = g.heightAt(x, z, h.y);
    if (Math.abs(y - (m.y - m.fly)) > (A.climb ?? 6)) return false;
    m.aim = { x, y, z };
    return true;
  }
  /** A charge or a leap begins: the machine is carried — along the line it chose, or through the air to where its target stood. */
  _launch(m, A) {
    const now = this.t;
    m.state = STATE.rush;
    if (A.kind === 'charge') {
      m.rush = { ux: m.aim.ux, uz: m.aim.uz, left: A.length, hit: [], need: m.aim.need };
      m.yaw = Math.atan2(m.aim.ux, m.aim.uz);
      this.events.push({ e: 'rush', m: m.id });
      return;
    }
    const x1 = m.aim.x, z1 = m.aim.z;
    m.rush = { x0: m.x, z0: m.z, y0: m.y, x1, z1, y1: m.aim.y + m.fly, t0: now, t1: now + A.air };
    if (Math.hypot(x1 - m.x, z1 - m.z) > 0.1) m.yaw = Math.atan2(x1 - m.x, z1 - m.z);
    this.events.push({ e: 'leap', m: m.id, t: A.air });
  }
  /**
   * A machine that is carried. A charge strikes who is in its lane, once each, and ends at the end of its line — or
   * where the ground stops it (what stops a walker stops it: a rock, a ledge, water), and then it is dazed for a
   * moment: that is when to strike it. A leap comes down where it was aimed, and strikes all round.
   */
  _rush(m, A) {
    const R = m.rush, now = this.t;
    const over = (rest) => { m.state = STATE.recover; m.until = now + rest; m.rush = null; };
    if (A.kind === 'charge') {
      const step = Math.min(R.left, A.speed * this.dt), x = m.x, z = m.z, went = this._shift(m, R.ux * step, R.uz * step, true);
      if (went) R.left -= step;
      for (const o of this.heroes.values()) {
        if (o.dead || R.hit.includes(o.id) || Math.abs(o.y - (m.y - m.fly)) > 2.6 || this._off(o.x, o.z, x, z, m.x, m.z) > A.width + this.T.hero.radius) continue;
        R.hit.push(o.id);
        this._harm(o, this.rng.range(A.damage[0], A.damage[1]) * m.dmg, m.id);
      }
      if (!went) {
        this.events.push({ e: 'crash', m: m.id, x: m.x, y: m.y, z: m.z, t: A.dazed || 1.2 });
        // (stopped short of where its target stood, twice running: there is no getting at it — a shelf, a wall —, it gives up)
        const short = !R.hit.length && A.length - R.left < R.need - 0.5;
        over(A.dazed || 1.2);
        m.short = short ? m.short + 1 : 0;
        if (m.short >= 2) this._release(m);
      } else if (R.left <= 1e-6) { m.short = 0; over(A.rest || 0.5); }
      return;
    }
    const t = Math.min(1, (now - R.t0) / (R.t1 - R.t0));
    m.x = R.x0 + (R.x1 - R.x0) * t; m.z = R.z0 + (R.z1 - R.z0) * t; m.y = R.y0 + (R.y1 - R.y0) * t + 4 * A.high * t * (1 - t);
    if (t < 1) return;
    const r = A.radius * m.size;
    this.events.push({ e: 'slam', m: m.id, x: m.x, y: m.y - m.fly, z: m.z, r });
    for (const o of this.heroes.values()) if (!o.dead && Math.hypot(o.x - m.x, o.z - m.z) <= r && Math.abs(o.y - m.y) < 3) this._harm(o, this.rng.range(A.damage[0], A.damage[1]) * m.dmg, m.id);
    over(A.rest || 0.6);
  }
  /** The end of a wind-up: the blow lands — if its target is still there — or the shot leaves. */
  _strike(m, h, A) {
    const amount = A.damage ? this.rng.range(A.damage[0], A.damage[1]) * m.dmg : 0;
    if (A.kind === 'bite') {
      if (Math.hypot(h.x - m.x, h.z - m.z) <= A.reach + m.radius - m.def.radius + 1.2 && Math.abs(h.y - m.y) < 3) this._harm(h, amount, m.id);
      else this.events.push({ e: 'miss', m: m.id });
      return;
    }
    if (A.kind === 'slam' || A.kind === 'blast') {
      // everybody still within its ring is struck (one that bursts is no more — and leaves nothing)
      const r = A.radius * m.size;
      this.events.push({ e: 'slam', m: m.id, x: m.x, y: m.y - m.fly, z: m.z, r });
      for (const o of this.heroes.values()) if (!o.dead && Math.hypot(o.x - m.x, o.z - m.z) <= r && Math.abs(o.y - m.y) < 4) this._harm(o, this.rng.range(A.damage[0], A.damage[1]) * m.dmg, m.id);
      if (A.kind === 'blast') { m.spent = true; this._kill(m, 0); }
      return;
    }
    if (A.kind === 'mortar') {
      // what it throws comes down a moment later where its target stands now — and round there: rings say where
      for (let k = 0; k < (A.n || 1); k++) {
        const a = this.rng() * TAU, off = k ? A.scatter * (0.5 + 0.5 * this.rng()) : 0, x = h.x + Math.cos(a) * off, z = h.z + Math.sin(a) * off;
        const y = this.ground.heightAt(x, z, h.y), t = A.delay + k * 0.25;
        this.bursts.push({ at: this.t + t, x, y, z, r: A.radius, dmg: k ? this.rng.range(A.damage[0], A.damage[1]) * m.dmg : amount, by: m.id });
        this.events.push({ e: 'lob', m: m.id, x, y, z, r: A.radius, t });
      }
      return;
    }
    if (A.kind === 'beam') {
      // a ray along the line it chose: who still stands in it — and in its sight — is struck
      const x1 = m.x + m.aim.ux * A.range, z1 = m.z + m.aim.uz * A.range, oy = m.y + m.height * 0.6;
      this.events.push({ e: 'ray', m: m.id, x: m.x, y: oy, z: m.z, x1, z1 });
      for (const o of this.heroes.values()) {
        if (o.dead || this._off(o.x, o.z, m.x, m.z, x1, z1) > A.width + this.T.hero.radius || !this.ground.sees(m.x, oy, m.z, o.x, o.y + this.T.hero.chest, o.z)) continue;
        this._harm(o, amount, m.id);
      }
      return;
    }
    if (A.kind === 'mend') {
      const o = this.monsters.find((k) => k.id === m.mendTo && !k.dead);
      if (o) { const n = Math.min(o.hpMax - o.hp, Math.round(o.hpMax * A.heal)); o.hp += n; this.events.push({ e: 'mend', m: m.id, to: o.id, n, hp: o.hp }); }
      return;
    }
    if (A.kind === 'spawn') {
      // (what it makes is small, plain, and its own: it falls with its maker)
      for (let n = A.n || 1; n > 0; n--) {
        const c = this.spawn(A.family, m.x, m.z, { level: m.level, camp: m.camp, spread: 3.5, mods: [], small: A.small || 1 });
        c.maker = m.id; c.target = h.id; c.next = this.t + 0.6;
      }
      return;
    }
    const oy = m.y + (A.kind === 'volley' ? m.height * 0.6 : A.from ? m.height * A.from : 0.2), tx = h.x - m.x, ty = h.y + this.T.hero.chest * 0.8 - oy, tz = h.z - m.z, l = Math.hypot(tx, ty, tz) || 1;
    // (one shot — or several, in a fan)
    const n = A.kind === 'volley' ? A.n : 1;
    for (let k = 0; k < n; k++) {
      const turn = n > 1 ? (k / (n - 1) - 0.5) * A.spread : 0, c = Math.cos(turn), q = Math.sin(turn), dx = (tx * c - tz * q) / l, dz = (tx * q + tz * c) / l;
      const s = { id: this.nextId++, team: 1, by: m.id, dmg: k ? this.rng.range(A.damage[0], A.damage[1]) * m.dmg : amount, x: m.x, y: oy, z: m.z, dx, dy: ty / l, dz, speed: A.speed, left: A.range, r: A.radius, t: this.t };
      this.shots.push(s);
      this.events.push({ e: 'shot', s: s.id, m: m.id, x: s.x, y: s.y, z: s.z, dx: s.dx, dy: s.dy, dz: s.dz, speed: s.speed, range: A.range });
    }
  }

  // ------------------------------------------------------------------------------------------------ what flies, falls and burns
  _fly() {
    const now = this.t, g = this.ground, H = this.T.hero, shots = this.shots;
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], adv = Math.min(s.left, s.speed * Math.max(0, now - s.t));
      s.t = now;
      if (s.orb) {
        // a ball that rolls on over the ground, through everything: now and then it strikes the nearest few
        const p = s.p, h = this.heroes.get(s.by);
        if (p.seek) {
          // (it hunts: it turns, no faster than it can, towards the nearest machine)
          let near = null, best = p.seek;
          for (const m of this.monsters) { if (m.dead) continue; const d = Math.hypot(m.x - s.x, m.z - s.z); if (d < best) { best = d; near = m; } }
          if (near && best > 1.5) {
            const have = Math.atan2(s.dx, s.dz);
            let turn = Math.atan2(near.x - s.x, near.z - s.z) - have;
            if (turn > Math.PI) turn -= TAU; else if (turn < -Math.PI) turn += TAU;
            const a = have + Math.max(-p.turn * this.dt, Math.min(p.turn * this.dt, turn));
            s.dx = Math.sin(a); s.dz = Math.cos(a);
          }
        }
        s.x += s.dx * adv; s.z += s.dz * adv; s.left -= adv;
        s.y = g.heightAt(s.x, s.z, s.y - 1.3) + 1.3;
        this.events.push({ e: 'roll', s: s.id, x: s.x, y: s.y, z: s.z });
        if (h && now >= s.zapAt) {
          s.zapAt = now + p.every;
          const near = [];
          for (const m of this.monsters) { if (m.dead) continue; const d = Math.hypot(m.x - s.x, m.y + m.height * 0.5 - s.y, m.z - s.z) - m.radius; if (d <= p.reach) near.push([d, m]); }
          near.sort((a, b) => a[0] - b[0]);
          for (let k = 0; k < near.length && k < p.most; k++) {
            const m = near[k][1], roll = this._roll(h, p, m);
            this.events.push({ e: 'arc', who: h.id, power: s.power, s: s.id, pts: [[s.x, s.y, s.z], [m.x, m.y + m.height * 0.5, m.z]] });
            this._shock(m, p.shock);
            this._cold(m, p);
            this._hurt(m, roll.n, h.id, p.element, roll.crit);
          }
        }
        if (s.left <= 1e-6 || !h) { shots[i] = shots[shots.length - 1]; shots.pop(); this.events.push({ e: 'pop', s: s.id, x: s.x, y: s.y, z: s.z, power: s.power, m: 0, r: 0 }); }
        continue;
      }
      const x1 = s.x + s.dx * adv, y1 = s.y + s.dy * adv, z1 = s.z + s.dz * adv;
      let best = 2, hit = null;
      if (s.team === 0) {
        for (const m of this.monsters) {
          if (m.dead) continue;
          const k = sweep(s.x, s.y, s.z, x1, y1, z1, m.x, m.y + (m.fly ? 0 : m.height * 0.5), m.z, m.radius + s.r);
          if (k < best) { best = k; hit = m; }
        }
      } else {
        for (const h of this.heroes.values()) {
          if (h.dead) continue;
          const k = sweep(s.x, s.y, s.z, x1, y1, z1, h.x, h.y + H.chest * 0.8, h.z, H.radius + s.r);
          if (k < best) { best = k; hit = h; }
        }
      }
      let ground = false, dome = false;
      if (s.team === 1) {
        // (a dome stops it where it comes in)
        for (const d of this.domes) {
          if (Math.hypot(s.x - d.x, s.y - d.y, s.z - d.z) < d.r) continue; // (thrown from inside: it goes out)
          const k = sweep(s.x, s.y, s.z, x1, y1, z1, d.x, d.y, d.z, d.r);
          if (k < best) { best = k; hit = null; dome = true; }
        }
      }
      // (what stands on the ground, where the ground knows of it — the cover of the arena —: met before whatever is behind it)
      if (g.stops) { const k = g.stops(s.x, s.y, s.z, x1, y1, z1); if (k < best) { best = k; hit = null; dome = false; ground = true; } }
      if (!hit && !dome && !ground) {
        for (const k of [0.5, 1]) {
          if (g.heightAt(s.x + (x1 - s.x) * k, s.z + (z1 - s.z) * k, -1000) > s.y + (y1 - s.y) * k) { best = k; ground = true; break; }
        }
      }
      if (!hit && !ground && !dome && s.left - adv > 1e-6) { s.x = x1; s.y = y1; s.z = z1; s.left -= adv; continue; }
      const k = Math.min(1, best), px = s.x + (x1 - s.x) * k, py = s.y + (y1 - s.y) * k, pz = s.z + (z1 - s.z) * k;
      shots[i] = shots[shots.length - 1]; shots.pop();
      if (s.team === 0) {
        const h = this.heroes.get(s.by), p = s.p;
        this.events.push({ e: 'pop', s: s.id, x: px, y: py, z: pz, power: s.power, m: hit ? hit.id : 0, r: (p.blast || 0) * (h ? h.mod.blast : 1) });
        if (!h) continue;
        if (hit) {
          const roll = this._roll(h, p, hit, s.share || 1, s.slot === 0);
          this._shock(hit, p.shock); // (what bursts shocks and chills all it reaches, a few lines below — all but the one it hit: that one here)
          this._cold(hit, p);
          this._hurt(hit, roll.n, h.id, p.element, roll.crit);
          this._lit(hit, h, p, s.power === 'ember' && h.fx.has('pilot'));
          if (p.push) this._push(hit, s.x, s.z, p.push);
          if (p.gain) h.energy = Math.min(h.energyMax, h.energy + p.gain);
          if (p.jump) {
            // (it leaps on to the nearest other machine)
            let next = null, near = p.jump.reach;
            for (const m of this.monsters) { if (m.dead || m === hit) continue; const d = Math.hypot(m.x - hit.x, m.y - hit.y, m.z - hit.z); if (d < near) { near = d; next = m; } }
            if (next) {
              const more = this._roll(h, p, next, p.jump.share * (s.share || 1), s.slot === 0);
              this.events.push({ e: 'arc', who: h.id, power: s.power, pts: [[px, py, pz], [next.x, next.y + next.height * 0.5, next.z]] });
              this._hurt(next, more.n, h.id, p.element, more.crit);
            }
          }
        }
        if (p.blast) this._blast(px, py, pz, p.blast * h.mod.blast, h, p, hit, s.share || 1);
      } else {
        this.events.push({ e: 'pop', s: s.id, x: px, y: py, z: pz, m: 0, who: hit ? hit.id : 0, r: 0 });
        if (hit) this._harm(hit, s.dmg, s.by);
      }
    }
  }
  _fall() {
    const now = this.t, B = this.T.burn;
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const k = this.strikes[i];
      if (now < k.at) continue;
      this.strikes.splice(i, 1);
      const h = this.heroes.get(k.by), p = k.p;
      if (!h) continue;
      this.events.push({ e: 'boom', x: k.x, y: k.y, z: k.z, r: p.blast * h.mod.blast, power: k.power });
      this._blast(k.x, k.y + 0.5, k.z, p.blast * h.mod.blast, h, p);
      if (p.zone) {
        const z = { id: this.nextId++, x: k.x, y: k.y, z: k.z, r: p.zone.radius, until: now + p.zone.time, dps: p.zone.dps * h.power * h.mod.fire, by: k.by, tick: now + B.tick, p };
        this.zones.push(z);
        this.events.push({ e: 'zone', id: z.id, x: z.x, y: z.y, z: z.z, r: z.r, t: p.zone.time, power: k.power });
      }
    }
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i], bite = now >= z.tick;
      if (bite) z.tick += B.tick;
      // (ground that burns bites now and then; a wall is looked at at every step: whatever goes through it catches
      // fire, however fast it goes — between two bites as well)
      if (bite || z.wall) {
        const h = this.heroes.get(z.by);
        for (const m of this.monsters) {
          if (m.dead || m.fly > 3 || (z.wall ? this._off(m.x, m.z, z.x, z.z, z.x2, z.z2) : Math.hypot(m.x - z.x, m.z - z.z)) > z.r + m.radius) continue;
          if (bite) this._hurt(m, z.dps * B.tick, z.by, 'burn');
          if (h) this._lit(m, h, z.p, true);
        }
      }
      if (now >= z.until) this.zones.splice(i, 1);
    }
    for (const m of this.monsters) {
      if (m.dead || !(m.burnUntil > 0)) continue;
      if (now >= m.burnTick) { m.burnTick += B.tick; this._hurt(m, m.burnDps * B.tick, m.burnBy, 'burn'); }
      if (now >= m.burnUntil && !m.dead) { m.burnUntil = 0; m.burnDps = 0; this.events.push({ e: 'out', m: m.id }); }
    }
  }

  /**
   * The storms that ride over heroes: now and then lightning falls on some of the machines round them, drawn by lot.
   * One that was planted stays where it is, and strikes the machines nearest to it.
   */
  _storms() {
    const now = this.t;
    for (let i = this.storms.length - 1; i >= 0; i--) {
      const k = this.storms[i], h = this.heroes.get(k.by), p = k.p, at = k.id ? k : h;
      if (!h || h.dead || now >= k.until) {
        this.storms.splice(i, 1);
        if (now < k.until) this.events.push({ e: 'still', who: k.by }); // (over before its time: who it rode over fell, or left)
        continue;
      }
      if (now < k.next) continue;
      k.next += p.every;
      const near = [];
      for (const m of this.monsters) if (!m.dead && Math.hypot(m.x - at.x, m.z - at.z) - m.radius <= k.r && Math.abs(m.y - m.fly - at.y) < 14) near.push(m);
      if (k.id) near.sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z) || a.id - b.id);
      for (let n = 0; n < p.most && near.length; n++) {
        const m = k.id ? near.shift() : near.splice(this.rng.int(0, near.length - 1), 1)[0], roll = this._roll(h, p, m);
        this.events.push({ e: 'bolt', who: h.id, power: k.power, m: m.id, x: m.x, y: m.y - m.fly, z: m.z, r: p.blast || 2, ...(k.id ? { rod: k.id } : null) });
        this._shock(m, p.shock);
        this._cold(m, p);
        this._hurt(m, roll.n, h.id, p.element, roll.crit);
      }
    }
  }

  /** What lies on the ground: picked up by who it is for when they walk over it (if their bag has room); gone after a while. */
  _loot() {
    const now = this.t, drops = this.drops;
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i], h = this.heroes.get(d.who);
      if (now >= d.until || !h) { drops.splice(i, 1); this.events.push({ e: 'gone', d: d.id }); continue; }
      if (h.dead || Math.hypot(h.x - d.x, h.z - d.z) > DROPS.reach || Math.abs(h.y - d.y) > 3) { d.told = false; continue; }
      if (h.bag.length >= DROPS.bag) { if (!d.told) { d.told = true; this.events.push({ e: 'full', who: h.id }); } continue; }
      h.bag.push(d.item);
      drops.splice(i, 1);
      this.events.push({ e: 'got', who: h.id, d: d.id, item: d.item });
    }
  }

  /** One step: a tenth of a second goes by. */
  step() {
    const H = this.T.hero, D = this.T.dash, dt = this.dt;
    this.t = Math.round((this.t + dt) * 1000) / 1000;
    this.late = 0;
    const now = this.t;
    for (const h of this.heroes.values()) {
      if (h.dead) continue;
      h.energy = Math.min(h.energyMax, h.energy + H.energyRate * h.mod.regen * dt);
      if (now - h.hitAt >= H.shieldDelay && h.shield < h.shieldMax) h.shield = Math.min(h.shieldMax, h.shield + H.shieldRate * h.mod.recharge * dt);
      if (h.dashes < D.charges && now >= h.dashAt) { h.dashes++; h.dashAt = now + D.recharge; }
    }
    this._rest();
    this._camps();
    this._finds();
    this._think();
    this._fly();
    this._fall();
    this._storms();
    this._loot();
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      if (now < b.at) continue;
      this.bursts.splice(i, 1);
      this.events.push({ e: 'slam', m: b.by, x: b.x, y: b.y, z: b.z, r: b.r });
      for (const h of this.heroes.values()) if (!h.dead && Math.hypot(h.x - b.x, h.z - b.z) <= b.r && Math.abs(h.y - b.y) < 4) this._harm(h, b.dmg, b.by);
    }
    // (mending machines get some of their health back)
    for (const m of this.monsters) if (m.regen && !m.dead && m.hp < m.hpMax) m.hp = Math.min(m.hpMax, m.hp + m.hpMax * m.regen * dt);
    for (let i = this.domes.length - 1; i >= 0; i--) {
      const d = this.domes[i];
      if (now >= d.until) { this.domes.splice(i, 1); continue; }
      for (const h of this.heroes.values()) if (!h.dead && Math.hypot(h.x - d.x, h.z - d.z) < d.r) h.shield = Math.min(h.shieldMax, h.shield + d.mend * dt);
    }
    // casts to be made again (a unique)
    for (let i = this.echoes.length - 1; i >= 0; i--) {
      const k = this.echoes[i];
      if (now < k.at) continue;
      this.echoes.splice(i, 1);
      const h = this.heroes.get(k.who);
      if (h && !h.dead) this._do(h, k.pid, k.slot, k, true);
    }
    if (this.monsters.some((m) => m.dead)) this.monsters = this.monsters.filter((m) => !m.dead);
  }
}
