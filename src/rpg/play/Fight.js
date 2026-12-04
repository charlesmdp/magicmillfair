// The fight, in the page: reads the hands (the mouse, the keys), aims with the camera, hands the casts to the rules
// through the link, and shows what the rules say happened — the machines, what flies and bursts, the numbers, the
// bars. Nothing is decided here: a cast the rules refuse does not happen.
//
// Mounted on the running game by ../rpg.js, which calls, each frame: before() — before the robot moves —, focus() —
// where the camera is to look —, then update() once the world has turned. Out of a territory, and whenever something
// of the fair has the hands (a menu, a game, a seat), the fight is off: nothing here reads a key or moves the robot.
import * as THREE from 'three';
import { LocalLink } from './Link.js';
import { Monsters } from './Monsters.js';
import { Fx } from './Fx.js';
import { Bars } from '../ui/Bars.js';
import { Bag } from '../ui/Bag.js';
import { Loot, Gear } from './Loot.js';
import { RARITIES } from '../tables/items.js';
import { itemName, itemScore, slotOf } from '../core/loot.js';
import { TUNING } from '../tables/tuning.js';
import { POWERS, CLASSES } from '../tables/powers.js';
import { TERRITORIES, CORES } from '../tables/territories.js';

const RUN = 8.2; // m/s: how fast the robot runs (player/PlayerController.js)
const KEYS = { Digit1: 2, Digit2: 3, Digit3: 4, KeyF: 5 }; // (the two buttons of the mouse are 0 and 1)
const _dir = new THREE.Vector3(), _v = new THREE.Vector3(), _t = new THREE.Vector3();

export class Fight {
  /** @param app the running game (what it exposes: engine, world, input, player, rig, me, audio, hud…) @param layer where the RPG puts what it shows over the picture */
  constructor(app, { ground, layer }) {
    const { engine, world, input, player, rig, me, audio } = app, ui = layer, canvas = engine.renderer.domElement;
    Object.assign(this, { app, engine, world, input, player, rig, me, audio, ground });
    const scene = engine.scene, p = player.pos;
    this.land = TERRITORIES.west;
    this.link = new LocalLink({ ground, seed: (Math.random() * 0x7fffffff) | 0, territory: this.land, hero: { cls: 'pyro', level: 1, x: p.x, y: p.y, z: p.z } });
    this.monsters = new Monsters(scene, world);
    this.fx = new Fx({ scene, world, ui, camera: engine.camera, engine });
    // (what is thrown is seen to stop on what it meets: a machine for one's own, one's own robot for theirs)
    this.fx.stops = (s, adv) => {
      if (s.el === 'corrupt') { const q = player.pos; return this._near(s, adv, q.x, q.y + TUNING.hero.chest * 0.8, q.z, TUNING.hero.radius + 0.3); }
      for (const v of this.link.monsters.values()) if (!v.dead && this._near(s, adv, v.rx, v.ry + (v.fly ? 0 : v.height * 0.5), v.rz, v.radius + s.size * 0.5)) return true;
      return false;
    };
    this.bars = new Bars(ui, { powers: this.link.hero.slots.map((id) => (id ? { id, ...POWERS[id] } : null)), cls: CLASSES[this.link.hero.cls] });
    // components: on the ground, on the robot, in the bag
    this.loot = new Loot(scene);
    this.gear = new Gear(me);
    this.gear.show(this.link.hero.gear);
    const again = () => { this.gear.show(this.link.hero.gear); this.bag.show(this.link.hero); };
    this.bag = new Bag(ui, {
      onEquip: (i) => { if (this.link.equip(i).ok) { audio.play('click', { volume: 0.6 }); again(); } },
      onUnequip: (slot) => { if (this.link.unequip(slot).ok) { audio.play('click', { volume: 0.5, rate: 0.8 }); again(); } else this.bars.say('The bag is full'); },
      onDiscard: (i) => { if (this.link.discard(i).ok) { audio.play('miss', { volume: 0.4 }); again(); } },
      onOpen: (on) => { if (on) { input.exitLock(); this.held.fill(false); } },
      classes: CLASSES, cores: CORES, may: () => !!app.ready && app.input.enabled,
      onClass: (cls) => { const r = this.link.setClass(cls); if (!r.ok) { this.bars.say(r.why === 'territory' ? 'A core is changed in the town, not out here' : 'Not now'); audio.play('miss', { volume: 0.3 }); } },
    });
    this.bag.show(this.link.hero);
    this.held = [false, false, false, false, false, false];
    this.fresh = [false, false, false, false, false, false]; // pressed since the last frame
    this.aim = { dx: 0, dy: 0, dz: 1, px: 0, py: 0, pz: 0, target: null };
    this.pose = 0; this.poseYaw = 0; this.poseBoth = false;
    this.dashT = 0; this.dashX = 0; this.dashY = 1; this.wantDash = false;
    this.inside = false; // in the territory?
    this._focus = new THREE.Vector3();
    this._slow = 0;
    this.on = false; // is the fight on just now? (in a territory, and nothing in the way: see quiet)
    this.shift = 0; // how far the camera has moved to the robot's shoulder (0 to 1)
    this.been = false;
    // (what the game already does with its walker is kept, and added to: no jetpack in a territory — one runs, jumps
    // and dashes —; a hero that fell stands again where the game puts its robot)
    const mayFly = player.canFly, up = player.onRespawn;
    player.canFly = (pos) => !this.inside && mayFly(pos);
    player.onRespawn = (x, z, yaw) => { up?.(x, z, yaw); if (this.link.hero.dead) this.link.revive(player.pos.x, player.pos.y, player.pos.z); };

    // the hands: the two buttons of the mouse, 1 2 3, Shift — while the fight is on only (out of it they are the fair's)
    const press = (slot, on) => { if (on && !this.held[slot]) this.fresh[slot] = true; this.held[slot] = on; };
    canvas.addEventListener('mousedown', (e) => {
      if (!this.on) return;
      if (e.button === 0) press(0, true); else if (e.button === 2) press(1, true);
      if (!input.locked && !input.isTouch) input.requestLock(); // (one click takes the pointer: the camera aims)
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) press(0, false); else if (e.button === 2) press(1, false); });
    window.addEventListener('keydown', (e) => {
      if (!this.on || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code in KEYS) press(KEYS[e.code], true);
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.wantDash = true;
    });
    window.addEventListener('keyup', (e) => { if (e.code in KEYS) press(KEYS[e.code], false); });
    window.addEventListener('blur', () => this.held.fill(false));
  }

  /** Does what is thrown (`s`), going `adv` m further this frame, come within `r` of a point? */
  _near(s, adv, x, y, z, r) {
    const t = Math.max(0, Math.min(adv, (x - s.x) * s.dx + (y - s.y) * s.dy + (z - s.z) * s.dz));
    return (s.x + s.dx * t - x) ** 2 + (s.y + s.dy * t - y) ** 2 + (s.z + s.dz * t - z) ** 2 < r * r;
  }

  /**
   * Why the fight is not on just now — or '' when it is. It is on in a territory only, and not while something
   * else has the hands: a menu, the chat, a game of the fair, a seat… (as the fair's own toys say: extras/weapons.js).
   */
  quiet() {
    const { app, player } = this, hud = app.hud;
    if (!this.inside) return 'town';
    if (player.dead) return 'down';
    if (!app.ready || !app.input.enabled || hud.root.classList.contains('free')) return 'menu';
    if (app.fair?.session || player.driver || app.world.games?.run?.state === 'running') return 'game';
    if (player.seat || player.riding || player.cross) return 'seat';
    if (hud.chatOpen || hud.bigMapOpen || hud.rosterOpen || hud.panel?.classList.contains('on') || hud.emotes?.classList.contains('on') || app.busyNow?.() || this.bag.open) return 'menu';
    return '';
  }

  /** Before the robot moves (`control`: the keys are the walker's just now): in a fight one always runs; a dash carries it for a moment. */
  before(dt, control = true) {
    const input = this.input, player = this.player, D = TUNING.dash, p = player.pos, b = this.land.box;
    this.inside = p.x >= b[0] && p.x <= b[2] && p.z >= b[1] && p.z <= b[3];
    const on = control && !this.quiet();
    if (on !== this.on) { this.on = on; document.documentElement.classList.toggle('rpg-aiming', on); if (!on) { this.held.fill(false); this.fresh.fill(false); this.wantDash = false; this.dashT = 0; } }
    this.shift += ((on ? 1 : 0) - this.shift) * Math.min(1, dt * 5);
    if (!on) return; // (out of the fight the walker is the fair's: its keys, its pace, its jetpack)
    input.run = !player.autoRun; // (running, whichever way the visitor has set Shift)
    if (this.wantDash) {
      this.wantDash = false;
      if (!player.dead && !player.swimming && this.link.dash().ok) {
        // (where the keys point — straight ahead when they point nowhere)
        let x = input.move.x, y = input.move.y;
        if (Math.hypot(x, y) < 0.2) { x = 0; y = 1; }
        const l = Math.hypot(x, y), yaw = this.rig.heading, sin = Math.sin(yaw), cos = Math.cos(yaw);
        this.dashX = x / l; this.dashY = y / l; this.dashT = D.time * (this.link.hero.fx.has('blink') ? 2 : 1);
        player.vel.x = (-sin * this.dashY + cos * this.dashX) * RUN * D.speed; player.vel.z = (-cos * this.dashY - sin * this.dashX) * RUN * D.speed;
        this.audio.play('boost', { volume: 0.5, rate: 1.5 });
      } else if (!player.dead) this.bars.deny('dash');
    }
    if (this.dashT > 0) {
      this.dashT -= dt;
      input.move.x = this.dashX; input.move.y = this.dashY;
      player.boost = D.speed * this.link.hero.mod.speed;
      const p = player.pos;
      for (let k = 0; k < 3; k++) this.fx.spark({ x: p.x + (Math.random() - 0.5) * 0.5, y: p.y + 0.3 + Math.random() * 1.2, z: p.z + (Math.random() - 0.5) * 0.5, vx: 0, vy: 0.3, vz: 0, life: 0.3, r: 1, g: 0.75, b: 0.35, glow: 2, size: 0.25 });
    } else player.boost = this.link.hero.mod.speed; // (what the legs give)
  }

  /** Where the camera is to look: a little to the right of the robot, so that it does not stand in the way of the aim. */
  focus(target) {
    if (this.shift < 0.01) return target; // (out of a fight: where the game looks, as it is)
    const yaw = this.rig.yaw, k = 0.72 * this.shift;
    return this._focus.set(target.x + Math.cos(yaw) * k, target.y + 0.12 * this.shift, target.z - Math.sin(yaw) * k);
  }

  /** What the middle of the screen points at: a machine near the line, else the ground, else far ahead. */
  _aim() {
    const cam = this.engine.camera, a = this.aim, p = this.player.pos, chest = TUNING.hero.chest, data = this.world.data;
    cam.getWorldDirection(_dir);
    const c = cam.position, own = Math.hypot(p.x - c.x, p.y + chest - c.y, p.z - c.z);
    let best = Infinity, target = null;
    for (const v of this.link.monsters.values()) {
      if (v.dead || v.born < 0.5) continue;
      const cx = v.rx - c.x, cy = v.ry + (v.fly ? 0 : v.height * 0.5 * v.size) - c.y, cz = v.rz - c.z, t = cx * _dir.x + cy * _dir.y + cz * _dir.z;
      if (t < own * 0.6 || t > 70 + own || t >= best) continue; // (behind the robot, too far, or behind a nearer one)
      const d2 = cx * cx + cy * cy + cz * cz - t * t, r = v.radius * 1.3 + 0.35 + t * 0.014; // (the further, the kinder)
      if (d2 < r * r) { best = t; target = v; }
    }
    let x, y, z;
    if (target) { x = target.x; y = target.y + (target.fly ? 0 : target.height * 0.5 * target.size); z = target.z; } // (where the rules have it now, not where it is drawn)
    else {
      // the ground along the line (or the water), else a point far ahead
      let t = own + 1, hit = false;
      for (; t < own + 90; t += 1.5) {
        const gx = c.x + _dir.x * t, gz = c.z + _dir.z * t;
        if (c.y + _dir.y * t < Math.max(data.heightAt(gx, gz), data.waterAt(gx, gz))) { hit = true; break; }
      }
      if (hit) { let lo = t - 1.5, hi = t; for (let k = 0; k < 5; k++) { const mid = (lo + hi) / 2, gx = c.x + _dir.x * mid, gz = c.z + _dir.z * mid; if (c.y + _dir.y * mid < Math.max(data.heightAt(gx, gz), data.waterAt(gx, gz))) hi = mid; else lo = mid; } t = hi; }
      else t = own + 60;
      x = c.x + _dir.x * t; y = c.y + _dir.y * t; z = c.z + _dir.z * t;
    }
    let dx = x - p.x, dy = y - (p.y + chest), dz = z - p.z;
    if (Math.hypot(dx, dz) < 1.2) { dx = _dir.x; dy = _dir.y; dz = _dir.z; } // (aimed at one's own feet: straight ahead)
    const l = Math.hypot(dx, dy, dz) || 1;
    a.dx = dx / l; a.dy = dy / l; a.dz = dz / l; a.px = x; a.py = y; a.pz = z; a.target = target;
  }

  update(dt) {
    const { link, fx, bars, player, me, audio } = this, h = link.hero, p = player.pos, time = this.engine.time;
    if (!this.app.ready || !this.input.enabled && !this._told) return; // (the visitor has not walked in yet)
    if (!this._told) { this._told = true; this.app.hud.note('Corrupted machines hold the wild land to the west — follow the marker.  I: your shell, its class, its bag', 11000); }
    if (h.level !== this._level) { this._level = h.level; this.bag.show(h); }
    if (this.on) this._aim(); else this.aim.target = null;
    // the casts: what is held is cast as soon as it may be (the strongest first)
    if (this.on && !h.dead) {
      const now = link.now;
      for (let slot = 5; slot >= 0; slot--) {
        const fresh = this.fresh[slot];
        if (!this.held[slot] && !fresh) continue;
        const pid = h.slots[slot], power = pid ? POWERS[pid] : null;
        if (!power) continue;
        if (now < h.busyUntil) break;
        if (now < h.ready[slot] || h.energy < power.cost) { if (fresh) { bars.deny(slot, h.energy < power.cost ? 'energy' : 'cooldown'); audio.play('miss', { volume: 0.25 }); } continue; }
        if (link.cast(slot, this.aim).ok) { this.pose = 0.3; this.poseYaw = Math.atan2(this.aim.dx, this.aim.dz); this.poseBoth = power.kind !== 'bolt' || slot > 0; break; }
      }
    }
    this.fresh.fill(false);

    for (const ev of link.update(dt, p.x, p.y, p.z, player.yaw)) this._heard(ev);

    // the robot turns to where it casts, an arm out — both for the large powers
    if (this.pose > 0 && this.on) {
      this.pose -= dt;
      player.yaw = this.poseYaw;
      me.root.rotation.y = this.poseYaw;
      me.root.updateMatrixWorld(true);
      const k = Math.min(1, this.pose / 0.12), up = 1.0 + this.aim.dy * 0.5;
      me._reach?.('R', _t.set(-0.2, 0.74 + (up - 0.74) * k, 0.04 + 0.58 * k));
      if (this.poseBoth) me._reach?.('L', _t.set(0.2, 0.74 + (up - 0.74) * k, 0.04 + 0.58 * k));
    }

    // machines on fire flame
    for (const v of link.monsters.values()) {
      if (!v.burning || v.dead || Math.random() > dt * 22) continue;
      fx.spark({ x: v.rx + (Math.random() - 0.5) * v.radius, y: v.ry + Math.random() * v.height * 0.7, z: v.rz + (Math.random() - 0.5) * v.radius, vx: 0, vy: 1.5 + Math.random() * 1.5, vz: 0, life: 0.3 + Math.random() * 0.3, r: 1, g: 0.4 + Math.random() * 0.35, b: 0.1, glow: 1.5, size: 0.2 + Math.random() * 0.3, drag: 0.5 });
    }
    this._rain(dt);
    this.loot.update(time, link.drops);
    this.monsters.update(dt, time, link.monsters, link.alpha, this.engine.camera, this.aim.target);
    fx.update(dt, time);
    // (a burst near by shakes the picture a little)
    if (fx.shake > 0.01) { const c = this.engine.camera, s = fx.shake * 0.35; c.position.x += (Math.random() - 0.5) * s; c.position.y += (Math.random() - 0.5) * s; c.position.z += (Math.random() - 0.5) * s; }

    // the territory: said when one walks in or out; where it is, shown until one has been
    if (this.inside !== this._was) { this._was = this.inside; if (this.inside || this.been) bars.banner(this.inside ? this.land.name : 'The Oasis', this.inside ? `Corrupted machines — level ${this.land.level[0]} to ${this.land.level[1]}` : 'Nothing hunts here'); if (this.inside) this.been = true; }
    // (the bars of the fight show in a territory — and for as long as the hero is not whole)
    const show = this.inside || h.integrity < h.integrityMax || h.shield < h.shieldMax - 0.5;
    if (show !== this._shown) { this._shown = show; document.documentElement.classList.toggle('rpg-fighting', show); }
    bars.set(h, link.now, this.aim.target);
    // (a Guardian near by: its health across the top)
    let guardian = null;
    for (const v of link.monsters.values()) if (v.boss && !v.dead && Math.hypot(v.rx - p.x, v.rz - p.z) < 75) guardian = v;
    bars.boss(guardian);
    if ((this._slow += dt) > 0.2) {
      this._slow = 0;
      const e = this.land.entry;
      bars.way(this.been ? null : { name: this.land.name, x: e.x, y: p.y + 1.5, z: e.z, far: Math.hypot(e.x - p.x, e.z - p.z) }, this.engine.camera, this.engine.width, this.engine.height);
    }
  }

  /** Something happened in the instance. */
  _heard(ev) {
    const { link, fx, bars, audio, player } = this, views = link.monsters, me = link.id, p = player.pos;
    const near = (x, z) => Math.max(0.15, 1 - Math.hypot(x - p.x, z - p.z) / 60);
    switch (ev.e) {
      case 'cast': {
        const power = POWERS[ev.power];
        if (ev.shots) {
          // (one, or several in a fan: a unique's doing)
          for (const [id, fx2, fz2] of ev.shots) fx.shot(id, ev.x + fx2 * 0.6, ev.y + ev.dy * 0.6, ev.z + fz2 * 0.6, fx2, ev.dy, fz2, power.speed, power.range, power.element, power.blast ? 0.62 : 0.34);
          audio.play('shot', { volume: power.blast ? 0.6 : 0.32, rate: power.blast ? 0.7 : 1.3 + Math.random() * 0.2 });
        }
        else if (power.kind === 'cone') {
          // a sheet of flame thrown out in front
          const yaw = Math.atan2(ev.dx, ev.dz), half = (power.angle * Math.PI) / 180;
          for (let k = 0; k < 46; k++) { const a = yaw + (Math.random() * 2 - 1) * half, v = power.reach * (1.6 + Math.random() * 1.6), hot = Math.random(); fx.spark({ x: ev.x, y: ev.y - 0.3 + Math.random() * 0.5, z: ev.z, vx: Math.sin(a) * v, vy: Math.random() * 1.5, vz: Math.cos(a) * v, life: 0.3 + Math.random() * 0.25, r: 1, g: 0.25 + hot * 0.45, b: 0.03 + hot * 0.15, glow: 1.3 + hot * 0.6, size: 0.35 + Math.random() * 0.6, drag: 2.2 }); }
          audio.play('jet', { volume: 0.7, rate: 1.3 });
        } else if (power.kind === 'strike') { fx.mark(0, ev.px, ev.py, ev.pz, ev.r, ev.delay, fx.colors(power.element).edge); if (power.element === 'fire') this.falling = { x: ev.px, y: ev.py, z: ev.pz, t: ev.delay }; audio.play('rocket', { volume: 0.6, rate: power.element === 'fire' ? 0.6 : 1.5 }); }
        else if (power.kind === 'detonate') audio.play('press', { volume: 0.5 });
        else if (power.kind === 'chain') audio.play('boost', { volume: 0.6, rate: 2 });
        else if (power.kind === 'nova') { fx.ring(ev.x, ev.y - 0.5, ev.z, ev.r, power.element); audio.play('bang', { volume: 0.7, rate: 1.4 }); }
        else if (power.kind === 'blink') {
          fx.ring(ev.x, ev.y - 0.5, ev.z, ev.r, power.element);
          if (ev.who === me && ev.to) { player.teleport(ev.to[0], ev.to[2], player.yaw); fx.ring(ev.to[0], ev.to[1] + 0.6, ev.to[2], 1.5, power.element); }
          audio.play('teleport', { volume: 0.7 });
        } else if (power.kind === 'ward') { fx.ring(ev.x, ev.y - 0.4, ev.z, 1.6, power.element); audio.play('respawn', { volume: 0.5, rate: 1.4 }); }
        else if (power.kind === 'dome') { fx.mark(1, ev.x, ev.y - TUNING.hero.chest, ev.z, ev.r, ev.t, fx.colors(power.element).edge); fx.ring(ev.x, ev.y - 0.5, ev.z, ev.r, power.element); audio.play('rank', { volume: 0.6 }); }
        break;
      }
      case 'arc': fx.arc(ev.pts, POWERS[ev.power]?.element || 'lightning'); audio.play('squirt', { volume: 0.35 * near(ev.pts[0][0], ev.pts[0][2]), rate: 2.2 }); break;
      case 'class': {
        if (ev.who !== me) break;
        const h = link.hero;
        bars.setClass(h.slots.map((id) => (id ? { id, ...POWERS[id] } : null)), CLASSES[h.cls]);
        bars.banner(CLASSES[h.cls].name, CLASSES[h.cls].says);
        this.bag.show(h);
        audio.play('rank', { volume: 0.7 });
        break;
      }
      case 'shot': fx.shot(ev.s, ev.x, ev.y, ev.z, ev.dx, ev.dy, ev.dz, ev.speed, ev.range, 'corrupt', 0.36); audio.play('squirt', { volume: 0.5 * near(ev.x, ev.z), rate: 0.7 }); break;
      case 'pop': {
        fx.end(ev.s);
        const el = ev.power ? POWERS[ev.power].element : 'corrupt';
        if (ev.r) { fx.burst(ev.x, ev.y, ev.z, ev.r, el); audio.play('bang', { volume: 0.8 * near(ev.x, ev.z), rate: 1.1 }); }
        else if (ev.m || ev.who) fx.chip(ev.x, ev.y, ev.z, el, 6);
        break;
      }
      case 'boom': {
        const el = POWERS[ev.power]?.element || 'fire';
        fx.burst(ev.x, ev.y + 0.4, ev.z, ev.r, el);
        if (el === 'lightning') fx.arc([[ev.x, ev.y + 22, ev.z], [ev.x, ev.y, ev.z]], el); // (it comes down from the sky)
        audio.play(ev.r > 5 ? 'boom' : 'bang', { volume: near(ev.x, ev.z), rate: ev.r > 5 ? 1 : 0.85 });
        break;
      }
      case 'zone': fx.mark(1, ev.x, ev.y, ev.z, ev.r, ev.t); break;
      case 'hit': {
        const v = views.get(ev.m);
        if (!v) break;
        const burn = ev.k === 'burn';
        v.flash = Math.max(v.flash, burn ? 0.12 : 1);
        fx.number(String(ev.n), v.rx, v.ry + (v.fly ? 0.6 : v.height * v.size + 0.3), v.rz, burn ? 'burn' : ev.c ? 'crit' : 'hit');
        if (!burn) audio.play('hit', { volume: (ev.c ? 0.7 : 0.4) * near(v.rx, v.rz), rate: ev.c ? 0.8 : 1 + Math.random() * 0.3 });
        break;
      }
      case 'die': {
        const v = views.get(ev.m);
        if (v) { v.dead = true; v.hp = 0; fx.wreck(v.rx, v.ry + (v.fly ? 0 : 0.45 * v.size), v.rz, v.size); }
        audio.play('whack', { volume: 0.7 * near(ev.x, ev.z), rate: 0.75 + Math.random() * 0.2 });
        break;
      }
      case 'wind': {
        const v = views.get(ev.m);
        if (v) { v.wind = 0; v.state = 2; if (v.fly) audio.play('tick', { volume: 0.4 * near(v.rx, v.rz), rate: 0.6 }); }
        // (a slam: where it will land is drawn on the ground, closing in as the moment comes)
        if (ev.r) { fx.mark(0, ev.x, ev.y, ev.z, ev.r, ev.t, fx.colors('corrupt').edge); audio.play('tick', { volume: 0.6 * near(ev.x, ev.z), rate: 0.4 }); }
        break;
      }
      case 'slam': {
        const v = views.get(ev.m);
        if (v) v.lunge = 1;
        fx.ring(ev.x, ev.y + 0.2, ev.z, ev.r, 'corrupt');
        fx.burst(ev.x, ev.y + 0.3, ev.z, Math.min(5, ev.r * 0.6), 'corrupt');
        fx.shake = Math.max(fx.shake, 0.45 * near(ev.x, ev.z));
        audio.play('boom', { volume: near(ev.x, ev.z), rate: 0.8 });
        break;
      }
      case 'phase': { const v = views.get(ev.m); bars.banner(v ? v.name : 'The Guardian', 'calls its machines to it'); audio.play('rage', { volume: 0.8 }); break; }
      case 'enrage': { const v = views.get(ev.m); bars.banner(v ? v.name : 'The Guardian', 'rages'); audio.play('rage', { volume: 0.9, rate: 0.8 }); break; }
      case 'boss': { const v = views.get(ev.m); bars.banner(`${v ? v.name : 'The Guardian'} has fallen`, ''); audio.play('victory', { volume: 0.9, rate: 0.8 }); for (let k = 0; k < 4; k++) fx.wreck(ev.x + (Math.random() - 0.5) * 3, ev.y + 1 + Math.random() * 3, ev.z + (Math.random() - 0.5) * 3, 2); break; }
      case 'core': if (ev.who === me) { setTimeout(() => bars.banner(CORES[ev.core] || 'A core', 'A core of the machine is yours'), 2600); this.bag.found(); this.bag.show(link.hero); } break;
      case 'miss': { const v = views.get(ev.m); if (v) v.lunge = 1; break; }
      case 'hurt':
        if (ev.who !== me) break;
        { const v = views.get(ev.by); if (v) v.lunge = 1; }
        bars.hurt(ev.n, ev.s);
        fx.number(`-${ev.n}`, p.x, p.y + 2.1, p.z, ev.s >= ev.n ? 'shielded' : 'hurt');
        fx.shake = Math.max(fx.shake, 0.25);
        audio.play(ev.s >= ev.n ? 'press' : 'hit', { volume: 0.7, rate: 0.6 });
        break;
      case 'dodge': if (ev.who === me) fx.number('dodged', p.x, p.y + 2.1, p.z, 'dodge'); break;
      case 'down':
        if (ev.who !== me) break;
        player.die('Shell destroyed', [this.land.entry.x + 6, this.land.entry.z, this.land.entry.yaw]); // (the game says so, and puts the robot back: its own way)
        break;
      case 'xp': if (ev.who === me) bars.gain(ev.n); break;
      case 'level':
        if (ev.who !== me) break;
        bars.level(ev.level);
        audio.play('victory', { volume: 0.7 });
        for (let k = 0; k < 40; k++) { const a = (k / 40) * 6.283; fx.spark({ x: p.x + Math.cos(a) * 0.8, y: p.y + 0.2, z: p.z + Math.sin(a) * 0.8, vx: Math.cos(a) * 1.5, vy: 3 + Math.random() * 2, vz: Math.sin(a) * 1.5, life: 0.9, r: 1, g: 0.85, b: 0.4, glow: 2.4, size: 0.3, drag: 1 }); }
        break;
      case 'cleared': fx.number('Camp cleared', ev.x, ev.y + 2.5, ev.z, 'cleared'); audio.play('checkpoint', { volume: 0.6 }); break;
      case 'drop': {
        if (ev.who !== me) break;
        // a component falls: its name over it when it is worth a look, and a sound that says how rare
        const r = ev.item.r;
        if (r > 0) fx.number(itemName(ev.item), ev.x, ev.y + 1.2, ev.z, 'found', RARITIES[r].color);
        audio.play(r >= 3 ? 'victory' : r === 2 ? 'checkpoint' : 'coin', { volume: r >= 2 ? 0.8 : 0.4, rate: r >= 3 ? 1.2 : 1 });
        for (let k = 0; k < 6 + r * 6; k++) { const c = RARITIES[r].color; fx.spark({ x: ev.x, y: ev.y + 0.3, z: ev.z, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, vz: (Math.random() - 0.5) * 3, life: 0.6 + Math.random() * 0.4, r: ((c >> 16) & 255) / 255, g: ((c >> 8) & 255) / 255, b: (c & 255) / 255, glow: 1.8, size: 0.14 + Math.random() * 0.14, grav: 6, drag: 0.6 }); }
        break;
      }
      case 'got': {
        if (ev.who !== me) break;
        const worn = this.link.hero.gear[slotOf(ev.item)], better = !worn || itemScore(ev.item) > itemScore(worn);
        bars.say(`${better ? '▲ ' : ''}${itemName(ev.item)}`, 'got', RARITIES[ev.item.r].color);
        audio.play('pick', { volume: 0.6 });
        this.bag.found(); this.bag.show(this.link.hero);
        break;
      }
      case 'full': if (ev.who === me) { bars.say('The bag is full (I)'); audio.play('miss', { volume: 0.3 }); } break;
      case 'gear': if (ev.who === me) { this.gear.show(this.link.hero.gear); this.bag.show(this.link.hero); } break;
      case 'phoenix': if (ev.who === me) { bars.banner('Phoenix Shell', 'The shell starts again'); audio.play('respawn', { volume: 0.8 }); } break;
      default:
    }
  }

  /** What falls from the sky before a strike lands. */
  _rain(dt) {
    const f = this.falling;
    if (!f) return;
    f.t -= dt;
    if (f.t <= 0) { this.falling = null; return; }
    // a ball of fire coming down along a slant, on time
    const k = f.t / 0.85, x = f.x - 9 * k, y = f.y + 26 * k, z = f.z - 5 * k;
    for (let n = 0; n < 3; n++) this.fx.spark({ x: x + (Math.random() - 0.5) * 0.6, y: y + (Math.random() - 0.5) * 0.6, z: z + (Math.random() - 0.5) * 0.6, vx: 0, vy: 1, vz: 0, life: 0.25 + Math.random() * 0.3, r: 1, g: 0.5 + Math.random() * 0.4, b: 0.15, glow: 2.6, size: 0.6 + Math.random() * 0.9, drag: 1 });
  }
}
