// The champions of the arena: robots of the fair one fights when nobody else is there (src/extras/arena.js). A
// champion is played by the page that fights it. Its hero lives in a link of its own (src/rpg/play/DuelLink.js:
// the very rules a visitor's hero goes by — the other is a rival in it, as a visitor is in one's own), and these
// are the few things that make a fighter of it: where it walks, when it casts, how well it aims. What its powers
// take from the other is handed to the other's page, as a visitor's blows are; what the other's take from it is
// handed here. Nothing of the page is in this file, and nothing of the RPG is fetched for it (the link is given):
// a test plays it (tools/arena-test.mjs).
import { ARENA, DUEL, FLAG, coverHeight } from './rules.js';

/** The number a champion bears among the visitors of a page (no visitor has it: the relay counts them from one). */
export const CHAMPION = 9_000_001;

/**
 * The ladder: who one fights, in this order — each of a class of its own, each better than the one before.
 * `cls`: its class, as the RPG names it; `near`: how far from the other it likes to stand (m: a blade fights
 * close, a caster from across the ring); `skill`, 0 … 1: see traits(); `hits`: what its blows take, as a share of
 * what the rules say, and `takes`: what a blow takes from it, likewise (the first of them strike softly, and are
 * taken apart sooner); `color`, `paint`: of its robot (player/Character.js: AVATAR_COLORS; server/items.js: PAINTS).
 */
export const LADDER = [
  { name: 'Rusty', cls: 'guard', near: 2.3, skill: 0.15, hits: 0.5, takes: 1.7, color: 23, paint: 'rust' },
  { name: 'Sprocket', cls: 'pyro', near: 8.5, skill: 0.36, hits: 0.6, takes: 1.3, color: 8, paint: 'lava' },
  { name: 'Piston', cls: 'cryo', near: 8, skill: 0.56, hits: 0.85, takes: 1.05, color: 13, paint: 'frost' },
  { name: 'Dynamo', cls: 'storm', near: 7, skill: 0.76, hits: 0.7, takes: 1, color: 26, paint: 'circuit' },
  { name: 'The Champion', cls: 'void', near: 2.6, skill: 1, hits: 0.9, takes: 1, color: 27, paint: 'gold' },
];

/** What a skill makes of a champion: how fast it walks, how long it waits between two casts, how far off it aims. */
export function traits(skill) {
  const k = Math.min(1, Math.max(0, skill));
  return {
    speed: 3.4 + 3.4 * k, // m/s (a visitor's robot runs 8.2)
    wait: [1.7 - 1.2 * k, 2.6 - 1.8 * k], // s between two of its powers
    basic: 1.0 - 0.6 * k, // s between two of its first power, while the others are not ready
    miss: 0.3 - 0.26 * k, // rad: the spread of its aim
    turn: [1.0, 3.0 - 1.4 * k], // s it goes the same way round the other
  };
}

const BODY = 0.45; // m: half the breadth of a robot, as the cover stops it
const rngOf = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Is a robot kept out of (x, z) — by the wall of the ring, by a stone or a trunk? */
export const shut = (cover, x, z) => Math.hypot(x - ARENA.x, z - ARENA.z) > ARENA.ring - 1.05 || coverHeight(cover, x, z, true, BODY) > 0.02;

export class Champion {
  /**
   * @param def one of the LADDER (or anything of its shape)
   * @param link a link for its hero: `new DuelLink({ x, y, z })` — no view: nothing of it is drawn by the RPG
   * @param seed what its chances are drawn from (the same seed: the same walk)
   */
  constructor(def, link, { seed = 1 } = {}) {
    this.def = def; this.link = link;
    this.T = traits(def.skill);
    this.rnd = rngOf(seed);
    this.x = ARENA.x; this.y = ARENA.floor; this.z = ARENA.z; this.yaw = 0; this.speed = 0;
    this.casts = []; // what it cast since update() was last called: [{ slot, x, y, z, dx, dy, dz, px, pz }]
    link.setClass(def.cls);
    link.onCast = (slot, aim) => this._cast(slot, aim);
    this.begin(this.x, this.z);
  }
  get hero() { return this.link.hero; }
  get dead() { return this.link.hero.dead; }
  /** What it has left: its integrity and its shield together — and of how much. */
  get left() { const h = this.link.hero; return h.dead ? 0 : h.integrity + h.shield; }
  get whole() { const h = this.link.hero; return h.integrityMax + h.shieldMax; }
  /** What it is under, as a visitor's page would say it (FLAG). */
  get flags() { const now = this.link.now; return (now < this.frozenUntil ? FLAG.frozen : 0) | (now < this.slowUntil ? FLAG.slowed : 0) | (now < this.shockUntil ? FLAG.shocked : 0); }
  _between([a, b]) { return a + (b - a) * this.rnd(); }

  /** A bout begins: put on the floor of the ring at (x, z), whole. `wait`: s before its greatest power may be cast. */
  begin(x, z, wait = 0) {
    const link = this.link;
    this.x = x; this.y = ARENA.floor; this.z = z; this.speed = 0;
    link.fresh({ x, y: this.y, z });
    if (wait) link.hero.ready[5] = link.now + wait;
    this.t = 0;
    this.side = this.rnd() < 0.5 ? 1 : -1; this.turnAt = 0; this.want = this.def.near;
    this.castAt = link.now + 1.2; this.basicAt = link.now + 0.6; this.thinkAt = 0; // (a breath before the first blow)
    this.frozenUntil = this.slowUntil = this.shockUntil = this.immuneUntil = 0; // (the time of its own rules: link.now)
    this.carry = null; // a charge carries it: { x, z, speed }
    this.casts.length = 0;
  }

  /**
   * A moment of the bout. `me`: the other, as its page knows it — { x, y, z, yaw, cls, slots, flags, left } (its
   * class and the six powers it wears, what it is under, what it has left) —; `cover`: what stands on the floor
   * (rules.js, coverAt). → what its powers took from the other and did to it since the last call: [{ n, daze }]
   * (as DuelLink.tell says it); what it cast meanwhile is in `casts`, to be shown — and emptied by who shows it.
   */
  update(dt, me, cover) {
    const link = this.link, out = [];
    link.ground.cover = cover;
    link.rival(1, { cls: me.cls, slots: me.slots, flags: me.flags || 0, left: me.left ?? -1, at: () => me });
    if (!link.hero.dead) this._walk(dt, me, cover);
    link.update(dt, this.x, this.y, this.z, this.yaw);
    if (!link.hero.dead) this._hands(me, cover);
    const hits = this.def.hits ?? 1;
    for (const w of link.tell()) out.push({ n: w.n * hits, daze: w.daze });
    return out;
  }

  /**
   * It keeps its distance and goes round the other, one way then the other; it does not walk into the wall, a
   * stone or a trunk; frozen it stands, slowed it drags; a charge of its own carries it where the rules said.
   */
  _walk(dt, me, cover) {
    this.t += dt;
    const T = this.T, now = this.link.now, dx = me.x - this.x, dz = me.z - this.z, d = Math.hypot(dx, dz) || 1e-6, ux = dx / d, uz = dz / d;
    const from = [this.x, this.z];
    if (this.carry) {
      const c = this.carry, cx = c.x - this.x, cz = c.z - this.z, left = Math.hypot(cx, cz), go = c.speed * dt;
      if (left <= go || left < 0.05) { this.x = c.x; this.z = c.z; this.carry = null; }
      else {
        const x = this.x + (cx / left) * go, z = this.z + (cz / left) * go;
        if (shut(cover, x, z)) this.carry = null; else { this.x = x; this.z = z; }
      }
    } else if (now >= this.frozenUntil) {
      this.yaw = Math.atan2(dx, dz); // (it faces who it fights)
      if (this.t >= this.turnAt) { if (this.rnd() < 0.7) this.side = -this.side; this.turnAt = this.t + this._between(T.turn); this.want = this.def.near * (0.8 + 0.45 * this.rnd()); }
      const most = T.speed * (now < this.slowUntil ? 0.5 : 1), along = Math.max(-most, Math.min(most, (d - this.want) * 1.6));
      let vx = ux * along - uz * this.side * most * 0.75, vz = uz * along + ux * this.side * most * 0.75;
      const v = Math.hypot(vx, vz);
      if (v > most) { vx *= most / v; vz *= most / v; }
      const inside = shut(cover, this.x, this.z); // (a stone rose under it, or it was thrown against the wall: it may walk off)
      let x = this.x + vx * dt, z = this.z + vz * dt;
      if (inside) {
        // (out of there by the shortest way that is not the wall: towards the middle of the ring, or away from the stone)
        const mx = ARENA.x - this.x, mz = ARENA.z - this.z, m = Math.hypot(mx, mz) || 1;
        let ox = mx / m, oz = mz / m;
        for (const c of cover) if (c.up > 0 && c.kind !== 'mound' && Math.hypot(this.x - c.x, this.z - c.z) < c.r + BODY) { const ax = this.x - c.x, az = this.z - c.z, a = Math.hypot(ax, az); if (a > 0.01) { ox = ax / a; oz = az / a; } }
        x = this.x + ox * most * dt; z = this.z + oz * most * dt;
      } else if (shut(cover, x, z)) {
        // (the way is shut: round it, the way it was going — or the other way)
        x = this.x - uz * this.side * most * dt; z = this.z + ux * this.side * most * dt;
        if (shut(cover, x, z)) { this.side = -this.side; this.turnAt = this.t + 0.6; x = this.x; z = this.z; }
      }
      this.x = x; this.z = z;
    }
    this.y = ARENA.floor + coverHeight(cover, this.x, this.z);
    this.speed = Math.hypot(this.x - from[0], this.z - from[1]) / Math.max(dt, 1e-4);
  }

  /**
   * Its powers: its greatest when it may, else one of the four it wears, else its first — aimed at the other, more
   * or less, and only while it sees it (who stands behind a stone is not shot at: one goes round).
   */
  _hands(me, cover) {
    const link = this.link, now = link.now, T = this.T;
    if (now < this.thinkAt || now < this.frozenUntil || this.carry) return;
    this.thinkAt = now + 0.1;
    const dx = me.x - this.x, dz = me.z - this.z, d = Math.hypot(dx, dz) || 1e-6;
    if (cover.length && !link.ground.sees(this.x, this.y + 1.2, this.z, me.x, (me.y ?? ARENA.floor) + 1.2, me.z)) return;
    // (the sum of three draws: off by a little most of the time, by much now and then)
    const a = Math.atan2(dx, dz) + (this.rnd() + this.rnd() + this.rnd() - 1.5) * 1.15 * T.miss, aim = { dx: Math.sin(a), dy: 0, dz: Math.cos(a), px: this.x + Math.sin(a) * d, pz: this.z + Math.cos(a) * d };
    if (now >= this.castAt) {
      const four = [1, 2, 3, 4].sort(() => this.rnd() - 0.5);
      for (const slot of [5, ...four]) if (link.cast(slot, aim).ok) { this.castAt = now + this._between(T.wait); this.basicAt = Math.max(this.basicAt, now + 0.35); return; }
    }
    // (its first power: when the other is within its reach — a blade is not swung at the air)
    if (now >= this.basicAt && d < Math.max(3.4, this.def.near * 1.8) && link.cast(0, aim).ok) this.basicAt = now + T.basic;
  }
  /**
   * How far towards (x, z) a robot may go from where it stands: → [x, z]. `over`: it need not walk there (a step
   * through nothing): the furthest free place on the way; otherwise the last one before what stops it.
   */
  _reach(x, z, cover, over = false) {
    const dx = x - this.x, dz = z - this.z, far = Math.hypot(dx, dz), n = Math.ceil(far / 0.25);
    let at = [this.x, this.z];
    for (let k = 1; k <= n; k++) {
      const f = Math.min(1, (k * 0.25) / far), px = this.x + dx * f, pz = this.z + dz * f;
      if (!shut(cover, px, pz)) at = [px, pz]; else if (!over) break;
    }
    return at;
  }
  /** Its rules took a cast (DuelLink.onCast): kept to be shown — and where the rules moved its hero, it goes. */
  _cast(slot, aim) {
    const link = this.link, h = link.hero, far = Math.hypot(h.x - this.x, h.z - this.z);
    this.casts.push({ slot, x: this.x, y: this.y, z: this.z, dx: aim.dx, dy: aim.dy, dz: aim.dz, px: aim.px, pz: aim.pz });
    if (far > 0.3) {
      // (a step through nothing: there at once; a charge: carried there, fast — as far as the cover lets it)
      const blink = link.tables.POWERS[h.slots[slot]]?.kind === 'blink', [x, z] = this._reach(h.x, h.z, link.ground.cover, blink);
      if (blink) { this.x = x; this.z = z; } else this.carry = { x, z, speed: 30 };
    }
  }

  /**
   * The other struck it: `n` taken by its hero, and what stops it or throws it (`daze`: { freeze, slow, shock,
   * dx, dz }) — as a visitor's page takes it (src/rpg/play/Brawl.js, struck).
   */
  struck(n, daze, cover) {
    const link = this.link, h = link.hero, now = link.now;
    if (h.dead) return;
    if (n > 0) link.take(1, n * (this.def.takes ?? 1));
    if (!daze || h.dead || now < h.safeUntil) return;
    if (daze.freeze > 0 && now >= this.immuneUntil) { this.frozenUntil = now + Math.min(DUEL.freeze[1], daze.freeze); this.immuneUntil = this.frozenUntil + DUEL.immune; this.carry = null; }
    if (daze.slow > 0) this.slowUntil = Math.max(this.slowUntil, now + Math.min(DUEL.slow[1], daze.slow));
    if (daze.shock > 0) this.shockUntil = Math.max(this.shockUntil, now + Math.min(DUEL.shock[1], daze.shock));
    // thrown: as far as the floor lets it
    const far = Math.hypot(daze.dx || 0, daze.dz || 0);
    if (far > 0.3 && now >= this.frozenUntil) {
      const most = Math.min(far, 9), [x, z] = this._reach(this.x + (daze.dx / far) * most, this.z + (daze.dz / far) * most, cover);
      if (x !== this.x || z !== this.z) this.carry = { x, z, speed: Math.max(12, Math.hypot(x - this.x, z - this.z) / 0.3) };
    }
  }
}
