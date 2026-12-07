// The link of a fight between heroes (./Brawl.js says what that is): the instance, in the page, holding one's own hero
// and — for each of the others in the round — a ghost that casts what its page says it cast, and a rival that
// stands where its robot is drawn and takes what one's own powers give. Nothing of the page is in this file: a test
// plays it without a browser (tools/arena-test.mjs).
import { Instance, STATE } from '../core/instance.js';
import { Ground, LAND } from '../core/ground.js';
import { TUNING } from '../tables/tuning.js';
import { POWERS, CLASSES } from '../tables/powers.js';
import { MONSTERS } from '../tables/monsters.js';
import { ARENA, DUEL, FLAG, duelTables, ringGround } from '../../world/zones/games/arena/rules.js';

export const GHOST = 1000; // (a ghost's number in the instance: this, and its visitor's)
const SLIDE = 0.2222; // m a machine slides for each m/s it is thrown back at (Instance._think: a tenth of it a step, 0.55 of it left each time)
const EDGE = TUNING.monster.edge;
// (the ground the fight is on, as the Fight asks its lands for it: the ring — or nowhere, for who is not in a round)
export const RING = { key: 'arena', name: 'The Arena', box: [ARENA.x - ARENA.ring + EDGE, ARENA.z - ARENA.ring + EDGE, ARENA.x + ARENA.ring - EDGE, ARENA.z + ARENA.ring - EDGE], entry: { x: ARENA.x, z: ARENA.z, yaw: 0 }, look: {} };
export const NOWHERE = { ...RING, box: [1e9, 1e9, 1e9, 1e9] };

/**
 * The same face as ./Link.js, and what the others are (`rival`, `drop`, `ghostCast`, `take`, `tell`).
 * `viewOf`: what the page keeps of a machine to draw it (./Monsters.js) — none: nothing is drawn (a test).
 */
export class DuelLink {
  constructor({ x, y, z, viewOf = null }) {
    this.viewOf = viewOf;
    this.tables = duelTables({ TUNING, POWERS, CLASSES, MONSTERS });
    this.ground = ringGround(Ground, LAND);
    this.id = 1;
    this.monsters = new Map(); this.drops = new Map(); this.camps = []; this.land = RING;
    this.rivals = new Map(); // visitor → { id, name, cls, slots, flags, hp, at(), ghost, dummy, owed, crit, daze, base }
    this.stats = { ms: 0, worst: 0 };
    this.onCast = null; // (slot, aim): one's own cast was taken by the rules
    this._read = 0;
    this.fresh({ cls: 'pyro', x, y, z });
  }

  /** A new instance — one comes in, a round begins —: one's hero whole, of the class and with the powers it had; the others as they are. */
  fresh({ cls = this.hero?.cls, builds = this.hero?.builds, x = this.hero?.x, y = this.hero?.y, z = this.hero?.z } = {}) {
    const inst = (this.inst = new Instance({ ground: this.ground, seed: (Math.random() * 0x7fffffff) | 0, tables: this.tables }));
    this.hero = inst.join(this.id, { cls, level: 1, builds, x, y, z });
    this.step = inst.dt; this.acc = 0; this._read = 0;
    this.monsters.clear();
    for (const r of this.rivals.values()) this._put(r);
    inst.drain();
  }
  _put(r) {
    const inst = this.inst, p = r.at() || { x: ARENA.x, y: ARENA.floor, z: ARENA.z };
    r.ghost = inst.join(GHOST + r.id, { cls: r.cls, level: 1, builds: r.slots ? { [r.cls]: r.slots } : null, x: p.x, y: p.y, z: p.z });
    const m = (r.dummy = inst.spawn('rival', p.x, p.z));
    m.hp = m.hpMax = 1e9; m.y = p.y;
    r.owed = 0; r.crit = 0; r.daze = null; r.base = [0, 0, 0];
  }

  /**
   * One of the others in the round: who it is (`cls`, `slots`: the six powers it wears), where its robot is drawn
   * (`at()` → { x, y, z, yaw } or null), what it is under (`flags`) and what it has left (`left`: its integrity and
   * its shield together; none said: all of it) — its own page's word, said again whenever it changes.
   */
  rival(id, { name = '', cls, slots = null, flags = 0, left = -1, at }) {
    let r = this.rivals.get(id);
    if (!r) { this.rivals.set(id, (r = { id, name, cls, slots, flags, hp: 1, at })); this._put(r); }
    else {
      r.name = name; r.flags = flags; r.at = at;
      const key = (s) => (s ? s.join() : '');
      if (r.cls !== cls || key(r.slots) !== key(slots)) {
        r.cls = cls; r.slots = slots;
        this.inst.setClass(GHOST + id, cls);
        if (slots) this.inst.setBuild(GHOST + id, slots);
      }
    }
    r.hp = left < 0 ? 1 : left / (r.ghost.integrityMax + r.ghost.shieldMax);
    return r;
  }
  /** One of the others is no longer in the round. */
  drop(id) {
    const r = this.rivals.get(id);
    if (!r) return;
    this.rivals.delete(id);
    this.inst.leave(GHOST + id);
    r.dummy.dead = true; // (the instance forgets it at its next step, and what was drawn of it goes)
  }

  get alpha() { return Math.min(1, this.acc / this.step); }
  get now() { return this.inst.now; }

  /** What one's own casts did to the others since the last step: kept for their pages (`tell`). */
  _reap() {
    const inst = this.inst, ev = inst.events, now = inst.now;
    let struck = null;
    for (; this._read < ev.length; this._read++) {
      const e = ev[this._read];
      if (e.e !== 'hit' || e.by !== this.id) continue;
      for (const r of this.rivals.values()) if (r.dummy.id === e.m) { r.owed += e.n; if (e.c) r.crit = 1; if (e.k !== 'burn') (struck ||= new Set()).add(r); }
    }
    for (const r of this.rivals.values()) {
      const m = r.dummy, b = r.base;
      if (struck?.has(r)) {
        // (what stops it, as far as one's own cast just set it — and how far it was thrown)
        const freeze = m.frozenUntil > b[0] + 0.05 ? m.frozenUntil - now : 0, slow = m.slowUntil > b[1] + 0.05 ? m.slowUntil - now : 0, shock = m.shockUntil > b[2] + 0.05 ? m.shockUntil - now : 0;
        if (freeze > 0 || slow > 0 || shock > 0 || m.pushX || m.pushZ) {
          const d = (r.daze ||= { freeze: 0, slow: 0, shock: 0, dx: 0, dz: 0 });
          d.freeze = Math.max(d.freeze, freeze); d.slow = Math.max(d.slow, slow); d.shock = Math.max(d.shock, shock);
          d.dx += m.pushX * SLIDE; d.dz += m.pushZ * SLIDE;
        }
      }
      m.pushX = m.pushZ = 0;
      b[0] = m.frozenUntil; b[1] = m.slowUntil; b[2] = m.shockUntil;
    }
  }
  /** Before a step: the others are where their robots are drawn, whole, at rest — and under what their pages say. */
  _place() {
    const inst = this.inst, now = inst.now;
    for (const r of this.rivals.values()) {
      const p = r.at(), m = r.dummy;
      if (p) { m.x = p.x; m.y = p.y; m.z = p.z; m.yaw = p.yaw || 0; inst.move(GHOST + r.id, p.x, p.y, p.z, p.yaw || 0); }
      m.hp = m.hpMax; m.target = 0; m.state = STATE.idle;
      if (r.flags & FLAG.frozen) m.frozenUntil = Math.max(m.frozenUntil, now + 0.25);
      if (r.flags & FLAG.slowed) m.slowUntil = Math.max(m.slowUntil, now + 0.25);
      if (r.flags & FLAG.shocked) m.shockUntil = Math.max(m.shockUntil, now + 0.25);
      r.base[0] = m.frozenUntil; r.base[1] = m.slowUntil; r.base[2] = m.shockUntil;
    }
  }
  /** After a step: nothing is earned here — a hero stays what it came in as, and what the machines one spars with drop is not there. */
  _keep() {
    const inst = this.inst, h = this.hero;
    h.xp = 0;
    if (h.level !== 1) { h.level = 1; inst._stats(h); }
    if (inst.drops.length) inst.drops.length = 0;
    if (h.bag.length) h.bag.length = 0;
  }

  /** Each frame: where one's own robot is. → what happened since the last call (events). */
  update(dt, x, y, z, yaw) {
    const inst = this.inst;
    inst.move(this.id, x, y, z, yaw);
    this.acc += Math.min(dt, 0.3);
    while (this.acc >= this.step) {
      this.acc -= this.step;
      this._reap();
      this._place();
      const t0 = performance.now();
      inst.step();
      this._keep();
      const took = performance.now() - t0, s = this.stats;
      s.ms += (took - s.ms) * 0.1; s.worst = Math.max(s.worst, took);
      this._mirror();
    }
    this._reap();
    inst.late = this.acc;
    this._read = 0;
    return inst.drain();
  }
  /** After a step: what each machine has become — a rival is as whole as its page says. */
  _mirror() {
    const inst = this.inst, now = inst.t, views = this.monsters, viewOf = this.viewOf;
    if (!viewOf) return;
    for (const v of views.values()) v.seen = false;
    for (const m of inst.monsters) {
      let v = views.get(m.id);
      if (!v) { v = viewOf(inst.brief(m), m.def); views.set(m.id, v); }
      v.px = v.x; v.py = v.y; v.pz = v.z; v.pyaw = v.yaw;
      v.x = m.x; v.y = m.y; v.z = m.z; v.yaw = m.yaw;
      v.hp = m.hp; v.state = m.state; v.burning = m.burnUntil > now; v.frozen = m.frozenUntil > now; v.seen = true;
    }
    for (const r of this.rivals.values()) {
      const v = views.get(r.dummy.id);
      if (!v) continue;
      v.rival = r.id; v.name = r.name || 'Rival'; v.hpMax = 1000; v.hp = Math.round(1000 * Math.max(0, Math.min(1, r.hp)));
      v.born = 1; v.gone = 0; // (it does not come out of nothing: its robot is there)
    }
    for (const v of views.values()) { if (!v.seen) { if (!v.dead) { v.dead = true; v.hp = 0; if (v.rival) v.gone = 1; } else if (v.gone >= 1) views.delete(v.id); } }
  }

  cast(slot, aim) {
    const r = this.inst.cast(this.id, slot, aim);
    if (r.ok) this.onCast?.(slot, aim);
    return r;
  }
  dash() { return this.inst.dash(this.id); }
  revive(x, y, z) { this.inst.revive(this.id, x, y, z); }
  setClass(cls) { return this.inst.setClass(this.id, cls); }
  setBuild(slots) { return this.inst.setBuild(this.id, slots); }
  save() {}

  /** One of the others cast: its ghost does, from where its page says it stood. */
  ghostCast(id, slot, { x, y, z, dx, dy, dz, px, pz }) {
    const r = this.rivals.get(id), h = r?.ghost;
    if (!h || !(slot >= 0 && slot < 6)) return false;
    this.inst.move(GHOST + id, x, y, z, Math.atan2(dx, dz));
    h.dead = false; h.energy = h.energyMax; h.ready[slot] = 0; h.busyUntil = 0; // (its own page allowed it: nothing here refuses it)
    return this.inst.cast(GHOST + id, slot, { dx, dy, dz, px, pz }).ok;
  }
  /** One's own hero loses `n`, by the cast of one of the others (its shield first; nothing while it dashes — the rules' own way). */
  take(from, n) { const r = this.rivals.get(from); this.inst._harm(this.hero, n, r ? r.dummy.id : 0); }
  /** What one's own casts took from the others, and what they did to them, since it was last asked: [{ id, n, crit, daze }]. */
  tell() {
    const out = [];
    for (const r of this.rivals.values()) if (r.owed > 0 || r.daze) { out.push({ id: r.id, n: r.owed, crit: r.crit, daze: r.daze }); r.owed = 0; r.crit = 0; r.daze = null; }
    return out;
  }
  /** Machines to spar with, alone: `n` of family `fam`, awake and after one's hero. */
  spar(fam, n, level = DUEL.machines) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, d = ARENA.ring * (0.45 + Math.random() * 0.3), m = this.inst.spawn(fam, ARENA.x + Math.cos(a) * d, ARENA.z + Math.sin(a) * d, { level });
      m.target = this.id; m.homeX = ARENA.x; m.homeZ = ARENA.z;
      out.push(m);
    }
    return out;
  }
  /** How many machines one spars with still stand. */
  get sparring() { let n = 0; for (const m of this.inst.monsters) if (!m.dead && m.fam !== 'rival') n++; return n; }
}
