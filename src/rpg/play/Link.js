// The page's link to an instance (../core/instance.js). The page tells it what its hero does — where it is, a cast,
// a dash — and reads from it what to show: its own hero's bars, the machines (`monsters`: id → view, see
// ./Monsters.js), and what happened (events).
//
// This one keeps the instance in the page itself: a game alone, no server (step M2 of docs/rpg). The one that
// talks to a room of the server (M3) has the same face, so that nothing else in the page changes.
import { Instance } from '../core/instance.js';
import { viewOf } from './Monsters.js';

// What is kept of one's hero from one visit to the next — in this browser for now (the server's notebook later: M5
// of docs/rpg/HANDOFF.md). The rules look at it before they believe it (Instance.join).
const KEEP = 'rpg.char';
const kept = () => { try { const c = JSON.parse(localStorage.getItem(KEEP)); return c && typeof c === 'object' ? c : null; } catch { return null; } };

export class LocalLink {
  /** @param hero { cls, level, xp, x, y, z } — who comes in */
  constructor({ ground, seed, territory, hero }) {
    const inst = (this.inst = new Instance({ ground, seed, territory }));
    this.id = 1;
    this.hero = inst.join(this.id, { ...hero, ...kept(), x: hero.x, y: hero.y, z: hero.z }); // (what the rules hold of one's own hero: read, never written, by the page)
    this.drops = new Map(); // what lies on the ground for this hero: id → { item, x, y, z }
    this._dirty = false; this._saved = 0;
    this.stats = { ms: 0, worst: 0 }; // what a step of the rules takes (ms: lately, and at worst)
    window.addEventListener('pagehide', () => this.save());
    this.step = inst.dt;
    this.acc = 0;
    this.monsters = new Map();
    this.land = territory;
    this.camps = inst.camps;
  }

  /**
   * One's hero goes to another land: a new instance on that land's ground — its camps drawn afresh from `seed` —,
   * and the hero joins it as it is (its class, its level, what it wears and carries, its cores), whole, at (x, y, z).
   * What the page still showed of the instance it leaves is forgotten.
   */
  enter({ ground, seed, territory, x, y, z }) {
    const me = this.inst.character(this.id), inst = (this.inst = new Instance({ ground, seed, territory }));
    this.hero = inst.join(this.id, { ...me, x, y, z });
    this.monsters.clear(); this.drops.clear();
    this.acc = 0;
    this.land = territory;
    this.camps = inst.camps;
    this._dirty = true;
  }

  /** How far the page is between two steps of the rules (0 to 1): what is shown is eased by it. */
  get alpha() { return Math.min(1, this.acc / this.step); }
  /** The time it is in the instance (s). */
  get now() { return this.inst.now; }

  /** Each frame: where one's own robot is. → what happened since the last call (events). */
  update(dt, x, y, z, yaw) {
    const inst = this.inst;
    inst.move(this.id, x, y, z, yaw);
    this.acc += Math.min(dt, 0.3);
    while (this.acc >= this.step) {
      this.acc -= this.step;
      // (what a step of the rules takes is measured: the stress test shows it)
      const t0 = performance.now();
      inst.step();
      const took = performance.now() - t0, s = this.stats;
      s.ms += (took - s.ms) * 0.1; s.worst = Math.max(s.worst, took);
      this._mirror();
    }
    inst.late = this.acc;
    const events = inst.drain();
    for (const ev of events) {
      if (ev.e === 'drop') { if (ev.who === this.id) this.drops.set(ev.d, { item: ev.item, x: ev.x, y: ev.y, z: ev.z }); }
      else if (ev.e === 'got' || ev.e === 'gone') this.drops.delete(ev.d);
      if ((ev.e === 'got' || ev.e === 'gear' || ev.e === 'level' || ev.e === 'xp' || ev.e === 'class' || ev.e === 'build' || ev.e === 'core' || ev.e === 'vault' || ev.e === 'beacon' || ev.e === 'freed') && (ev.who === undefined || ev.who === this.id)) this._dirty = true;
    }
    // (what changed is kept — at once for a component, a core, what a vault gave, a beacon lit, a survivor freed; now and then for experience)
    if (this._dirty && (events.some((ev) => ev.e === 'got' || ev.e === 'gear' || ev.e === 'level' || ev.e === 'class' || ev.e === 'build' || ev.e === 'core' || ev.e === 'vault' || ev.e === 'beacon' || ev.e === 'freed') || inst.t - this._saved > 8)) this.save();
    return events;
  }
  /** Keeps one's hero for the next visit. */
  save() {
    this._dirty = false; this._saved = this.inst.t;
    try { localStorage.setItem(KEEP, JSON.stringify(this.inst.character(this.id))); } catch { /* no storage: it lasts the visit */ }
  }
  /** After a step: what each machine has become. */
  _mirror() {
    const inst = this.inst, now = inst.t, views = this.monsters;
    for (const v of views.values()) v.seen = false;
    for (const m of inst.monsters) {
      let v = views.get(m.id);
      if (!v) { v = viewOf(inst.brief(m), m.def, this.land.look?.tint); views.set(m.id, v); }
      v.px = v.x; v.py = v.y; v.pz = v.z; v.pyaw = v.yaw;
      v.x = m.x; v.y = m.y; v.z = m.z; v.yaw = m.yaw;
      v.hp = m.hp; v.state = m.state; v.burning = m.burnUntil > now; v.frozen = m.frozenUntil > now; v.seen = true;
    }
    // (one that is no longer there has fallen: it is shown falling apart, then forgotten)
    for (const v of views.values()) { if (!v.seen) { if (!v.dead) { v.dead = true; v.hp = 0; } else if (v.gone >= 1) views.delete(v.id); } }
  }

  cast(slot, aim) { return this.inst.cast(this.id, slot, aim); }
  dash() { return this.inst.dash(this.id); }
  revive(x, y, z) { this.inst.revive(this.id, x, y, z); }
  setClass(cls) { return this.inst.setClass(this.id, cls); }
  setBuild(slots) { return this.inst.setBuild(this.id, slots); }
  equip(index) { return this.inst.equip(this.id, index); }
  unequip(slot) { return this.inst.unequip(this.id, slot); }
  discard(index) { return this.inst.discard(this.id, index); }
}
