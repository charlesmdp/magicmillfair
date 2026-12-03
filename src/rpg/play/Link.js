// The page's link to an instance (../core/instance.js). The page tells it what its hero does — where it is, a cast,
// a dash — and reads from it what to show: its own hero's bars, the machines (`monsters`: id → view, see
// ./Monsters.js), and what happened (events).
//
// This one keeps the instance in the page itself: a game alone, no server (step M2 of docs/rpg). The one that
// talks to a room of the server (M3) has the same face, so that nothing else in the page changes.
import { Instance } from '../core/instance.js';
import { viewOf } from './Monsters.js';

export class LocalLink {
  /** @param hero { cls, level, xp, x, y, z } — who comes in */
  constructor({ ground, seed, territory, hero }) {
    const inst = (this.inst = new Instance({ ground, seed, territory }));
    this.id = 1;
    this.hero = inst.join(this.id, hero); // (what the rules hold of one's own hero: read, never written, by the page)
    this.step = inst.dt;
    this.acc = 0;
    this.monsters = new Map();
    this.land = territory;
    this.camps = inst.camps;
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
    while (this.acc >= this.step) { this.acc -= this.step; inst.step(); this._mirror(); }
    inst.late = this.acc;
    return inst.drain();
  }
  /** After a step: what each machine has become. */
  _mirror() {
    const inst = this.inst, now = inst.t, views = this.monsters;
    for (const v of views.values()) v.seen = false;
    for (const m of inst.monsters) {
      let v = views.get(m.id);
      if (!v) { v = viewOf(inst.brief(m), m.def); views.set(m.id, v); }
      v.px = v.x; v.py = v.y; v.pz = v.z; v.pyaw = v.yaw;
      v.x = m.x; v.y = m.y; v.z = m.z; v.yaw = m.yaw;
      v.hp = m.hp; v.state = m.state; v.burning = m.burnUntil > now; v.seen = true;
    }
    // (one that is no longer there has fallen: it is shown falling apart, then forgotten)
    for (const v of views.values()) { if (!v.seen) { if (!v.dead) { v.dead = true; v.hp = 0; } else if (v.gone >= 1) views.delete(v.id); } }
  }

  cast(slot, aim) { return this.inst.cast(this.id, slot, aim); }
  dash() { return this.inst.dash(this.id); }
  revive(x, y, z) { this.inst.revive(this.id, x, y, z); }
}
