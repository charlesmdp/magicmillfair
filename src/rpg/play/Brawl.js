// A fight between heroes: the arena of the fair (src/extras/arena.js; its rules, and how a round goes, are in
// src/world/zones/games/arena/rules.js). It is the Fight as it is (./Fight.js: the hands, the aim, what every power
// looks and sounds like) on a ground that is no land of the machines, with a link of its own.
//
// The instance is in the page, as ever, and holds one's own hero. For each of the others in the round it holds two
// things besides: a hero that casts what its page says it cast (a ghost: what it throws is drawn here, and nothing
// it strikes counts), and something that stands where its robot is drawn, which one's own powers strike (a rival —
// a machine of a family of its own, that does nothing and cannot fall: what one's casts take from it is told to its
// page, which takes it from its own hero). So every power of the RPG works between heroes without the rules knowing.
import { Fight } from './Fight.js';
import { DuelLink, GHOST, RING, NOWHERE } from './DuelLink.js';
import { viewOf } from './Monsters.js';
import { TUNING } from '../tables/tuning.js';
import { CLASSES } from '../tables/powers.js';
import { DUEL, FLAG } from '../../world/zones/games/arena/rules.js';

const RUN = 8.2; // m/s: how fast the robot runs (player/PlayerController.js)

export class Brawl extends Fight {
  /**
   * @param app the running game @param layer where the RPG puts what it shows over the picture
   * @param where (visitor) → { x, y, z, yaw } — where the robot of one of the others is drawn —, or null
   */
  constructor(app, { layer, where }) {
    super(app, { layer });
    this.where = where;
    this.here = false; // in the ring, a contender: one's bars show — the lobby
    this.live = false; // …and the round is on: the hands are the fight's
    this.frozenUntil = 0; this.slowUntil = 0; this.shockUntil = 0; this.immuneUntil = 0; // (what one's own hero is under: the time of the rules)
    this.onDown = null; // (by: the visitor whose cast it was, or 0): one's hero has fallen
    this.lastBy = 0;
    this._told = true; this.been = true; // (nothing of the lands is said here)
    this.root = document.documentElement;
    // (what one of the others throws is seen to stop on one's own robot)
    const stops = this.fx.stops, me = this.player;
    this.fx.stops = (s, adv) => (s.rival ? this._near(s, adv, me.pos.x, me.pos.y + TUNING.hero.chest * 0.8, me.pos.z, TUNING.hero.radius + 0.3) : false) || stops(s, adv);
    this._taps();
  }
  _lands() {
    const self = this;
    return { cur: { get land() { return self.here ? RING : NOWHERE; }, zone: null, view: { back: RING.entry, found() {} } }, inside: false, cores: null, rifts: { list: [] }, floorAt: () => undefined, over: () => null, cross() {}, update: () => '' };
  }
  _link(first, p) { return new DuelLink({ x: p.x, y: p.y, z: p.z, viewOf }); }
  _bag() { return { open: false, show() {}, found() {} }; }

  /** The powers of the bar take a finger (a phone has no button of the mouse, no key). */
  _taps() {
    this.bars.slots.forEach((s, i) => {
      if (s.el.dataset.tap) return;
      s.el.dataset.tap = '1';
      const press = (on) => { if (on && !this.held[i]) this.fresh[i] = true; this.held[i] = on; };
      s.el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && this.on) { e.preventDefault(); press(true); } });
      for (const name of ['pointerup', 'pointercancel', 'pointerleave']) s.el.addEventListener(name, (e) => { if (e.pointerType !== 'mouse') press(false); });
    });
  }

  /** Why the hands are not the fight's just now — or '': they are while a round is on, unless one is frozen, down, or has a menu open. */
  quiet() {
    const { app, player } = this, hud = app.hud;
    if (!this.live) return 'idle';
    if (player.dead) return 'down';
    if (this.link.now < this.frozenUntil) return 'frozen';
    if (!app.ready || !app.input.enabled || hud.root.classList.contains('free')) return 'menu';
    if (hud.chatOpen || hud.bigMapOpen || hud.rosterOpen || hud.panel?.classList.contains('on') || hud.emotes?.classList.contains('on')) return 'menu';
    return '';
  }
  before(dt, control = true) {
    super.before(dt, control);
    const now = this.link.now, input = this.input, player = this.player;
    if (!this.live) { if (this._mine) { this._mine = false; player.boost = 1; } return; }
    this._mine = true;
    if (now < this.frozenUntil) { input.move.x = input.move.y = 0; input.jump = false; player.vel.x = player.vel.z = 0; }
    else if (now < this.slowUntil && !this.rushing && this.dashT <= 0) player.boost = this.link.hero.mod.speed * this.link.tables.TUNING.slow.times;
  }
  update(dt) {
    this._was = this.inside; // (no word of a territory entered or left: the arena says its own)
    super.update(dt);
    const now = this.link.now, froze = now < this.frozenUntil;
    if (froze !== this._froze) { this._froze = froze; this.root.classList.toggle('arena-frozen', froze); }
    // (frozen: frost on one's own robot, as on a machine)
    if (froze && Math.random() < dt * 6) { const p = this.player.pos; this.fx.chip(p.x, p.y + 1, p.z, 'frost', 2); }
  }

  /** What one's own hero is under, as the others are told (FLAG). */
  get flags() { const now = this.link.now; return (now < this.frozenUntil ? FLAG.frozen : 0) | (now < this.slowUntil ? FLAG.slowed : 0) | (now < this.shockUntil ? FLAG.shocked : 0); }
  /** One of the others struck one's hero: `n` taken (what stops it and how far it is thrown: `daze`). */
  struck(from, n, daze = null) {
    const h = this.link.hero, now = this.link.now;
    if (!this.live || h.dead) return;
    this.lastBy = from;
    if (n > 0) this.link.take(from, n);
    if (!daze || h.dead || now < h.safeUntil) return;
    if (daze.freeze > 0 && now >= this.immuneUntil) {
      this.frozenUntil = now + Math.min(DUEL.freeze[1], daze.freeze); this.immuneUntil = this.frozenUntil + DUEL.immune;
      this.held.fill(false); this.rushing = false; this.dashT = 0;
      const p = this.player.pos;
      this.fx.rise(p.x, p.y, p.z, 'frost', 2.4); this.audio.play('tick', { volume: 0.6, rate: 2.4 }); this.bars.say('Frozen!', 'mend');
    }
    if (daze.slow > 0) this.slowUntil = Math.max(this.slowUntil, now + Math.min(DUEL.slow[1], daze.slow));
    if (daze.shock > 0) this.shockUntil = Math.max(this.shockUntil, now + Math.min(DUEL.shock[1], daze.shock));
    const far = Math.hypot(daze.dx || 0, daze.dz || 0);
    if (far > 0.3 && now >= this.frozenUntil && this.on) {
      // (thrown: carried there as a charge carries one — as far as the ground lets it)
      const p = this.player.pos, most = Math.min(far, 9), wx = daze.dx / far, wz = daze.dz / far, yaw = this.rig.heading, sin = Math.sin(yaw), cos = Math.cos(yaw);
      this.dashX = cos * wx - sin * wz; this.dashY = -sin * wx - cos * wz; this.rush = 0.3; this.rushSpeed = Math.max(1, most / this.rush / RUN);
      this.rushing = true; this.rushTo[0] = p.x + wx * most; this.rushTo[1] = p.z + wz * most; this.rushDir[0] = wx; this.rushDir[1] = wz;
      this.player.vel.x = wx * RUN * this.rushSpeed; this.player.vel.z = wz * RUN * this.rushSpeed;
    }
  }
  /** A round begins — or one comes into the ring: one's hero whole, nothing held over from before. `wait`: s before the greatest power may be cast. */
  begin(wait = 0) {
    const p = this.player.pos;
    this.link.fresh({ x: p.x, y: p.y, z: p.z });
    if (wait) this.link.hero.ready[5] = this.link.now + wait;
    this.frozenUntil = this.slowUntil = this.shockUntil = this.immuneUntil = 0;
    this.spin = null; if (this.giant) this.giant.left = 0;
    this.held.fill(false); this.fresh.fill(false);
    this.lastBy = 0;
    const h = this.link.hero;
    this.bars.setClass(h.slots.map((id) => (id ? { id, ...this.link.tables.POWERS[id] } : null)), CLASSES[h.cls]);
    this._taps();
  }

  _feet(ev, mine) {
    if (mine || ev.who < GHOST) return super._feet(ev, mine);
    const id = ev.who - GHOST, still = { x: ev.x, y: ev.y - TUNING.hero.chest, z: ev.z };
    return () => this.where(id) || still; // (where its robot is)
  }
  _heard(ev) {
    const me = this.link.id;
    switch (ev.e) {
      case 'down': if (ev.who === me) this.onDown?.(this.lastBy); return;
      // (nothing is earned, found or kept here)
      case 'xp': case 'level': case 'drop': case 'got': case 'gone': case 'full': case 'join': case 'leave': case 'up': return;
      case 'build': case 'class': {
        if (ev.who !== me) return;
        // (the bar shows the powers as they are between heroes: what they wait, what they cost)
        const h = this.link.hero;
        this.bars.setClass(h.slots.map((id) => (id ? { id, ...this.link.tables.POWERS[id] } : null)), CLASSES[h.cls]);
        this._taps();
        return;
      }
      default:
    }
    super._heard(ev);
    // (what one of the others throws: marked, so that it is seen to stop on one's own robot)
    if (ev.e === 'cast' && ev.who !== me && ev.shots) for (const [id] of ev.shots) { const s = this.fx.shots.get(id); if (s) s.rival = true; }
  }
}
