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
import { Fx, WHIRL } from './Fx.js';
import { Bars } from '../ui/Bars.js';
import { Bag } from '../ui/Bag.js';
import { Loot, Gear } from './Loot.js';
import { RARITIES } from '../tables/items.js';
import { itemName, itemScore, slotOf } from '../core/loot.js';
import { TUNING } from '../tables/tuning.js';
import { POWERS, CLASSES } from '../tables/powers.js';
import { MONSTERS } from '../tables/monsters.js';
import { TERRITORIES, CORES, ABILITIES } from '../tables/territories.js';
import { Lands } from './Zone.js';
import { LandMap } from '../ui/Map.js';

const RUN = 8.2; // m/s: how fast the robot runs (player/PlayerController.js)
const KEYS = { Digit1: 2, Digit2: 3, Digit3: 4, KeyF: 5 }; // (the two buttons of the mouse are 0 and 1)
const _dir = new THREE.Vector3(), _v = new THREE.Vector3(), _t = new THREE.Vector3();

export class Fight {
  /** @param app the running game (what it exposes: engine, world, input, player, rig, me, audio, hud…) @param layer where the RPG puts what it shows over the picture */
  constructor(app, { layer }) {
    const { engine, world, input, player, rig, me, audio } = app, ui = layer, canvas = engine.renderer.domElement;
    Object.assign(this, { app, engine, world, input, player, rig, me, audio });
    const scene = engine.scene, p = player.pos;
    // the lands of the machines: their rifts in the Oasis, and the one the robot is on — or was on last (the first
    // of them before it has been anywhere): its territory is `this.land`, and the link holds an instance of it
    this.lands = this._lands(layer);
    // the places of a land: its map, what was told of them this visit, those the robot has come near (by land)
    this.map = new LandMap(layer);
    this.told = new Set();
    this.seen = {};
    this.link = this._link(this.lands.cur, p);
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
    this.bag = this._bag(ui);
    this.bag.show(this.link.hero);
    this.held = [false, false, false, false, false, false];
    this.fresh = [false, false, false, false, false, false]; // pressed since the last frame
    this.aim = { dx: 0, dy: 0, dz: 1, px: 0, py: 0, pz: 0, target: null };
    this.pose = 0; this.poseYaw = 0; this.poseBoth = false;
    this.swing = null; // a swing of the hammer being shown: { n: which of the three, t }
    this.giant = null; // a surge being shown: { left: s it still lasts, of: s it lasts in all, aura, base: the size the game wants, wrote: the size written here } — the robot is larger meanwhile
    this.spin = null; // a whirlwind being shown: { left: s it still lasts } — the robot turns on itself meanwhile
    this.rushing = false; this.rush = 0; this.rushSpeed = 0; this.rushTo = [0, 0]; this.rushDir = [0, 1]; // a charge that carries the robot: how long it should still take (s), how fast (times its run), where to, which way
    this._hand = new THREE.Vector3(); this._at = [0, 0, 0];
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
    player.canFly = (pos) => !this.inside && !this.lands.inside && mayFly(pos);
    player.onRespawn = (x, z, yaw) => { up?.(x, z, yaw); if (this.link.hero.dead) this.link.revive(player.pos.x, player.pos.y, player.pos.z); };

    // the hands: the two buttons of the mouse, 1 2 3, F, Shift — while the fight is on only (out of it they are the fair's)
    const press = (slot, on) => { if (on && !this.held[slot]) this.fresh[slot] = true; this.held[slot] = on; };
    canvas.addEventListener('mousedown', (e) => {
      if (!this.on) return;
      if (e.button === 0) press(0, true); else if (e.button === 2) press(1, true);
      if (!input.locked && !input.isTouch) input.requestLock(); // (one click takes the pointer: the camera aims)
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) press(0, false); else if (e.button === 2) press(1, false); });
    // (before the game's own keys are read: F is the fair's key too — the camera that flies, for who may fly it. While
    // the fight is on it is the fight's, and the fair does not hear of it; out of the fight it is the fair's, as ever)
    window.addEventListener('keydown', (e) => {
      if (!this.on || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyF') e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.code in KEYS) press(KEYS[e.code], true);
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.wantDash = true;
    }, true);
    window.addEventListener('keyup', (e) => { if (e.code in KEYS) press(KEYS[e.code], false); });
    window.addEventListener('blur', () => this.held.fill(false));
  }

  // What a fight is made on, each made by a method of its own: a fight that is not on the lands of the machines —
  // heroes against each other, on a ground of the fair (./Brawl.js) — gives others and keeps everything else.
  /** The lands of the machines: their rifts in the Oasis, and the one the robot is on. */
  _lands(layer) {
    const lands = new Lands(this.app, TERRITORIES, layer, CORES);
    lands.onEnter = (L) => this._enter(L);
    lands.siteSays = (o) => this._siteSays(o);
    return lands;
  }
  /** The link to the rules: an instance of the land the robot is on (`first`: that land, as the lands have it), one's hero at `p`. */
  _link(first, p) {
    return new LocalLink({ ground: first.zone.ground, seed: (Math.random() * 0x7fffffff) | 0, territory: first.land, hero: { cls: 'pyro', level: 1, x: p.x, y: p.y, z: p.z } });
  }
  /** The panel of one's shell (the key I): its class, its powers, what it wears and carries. */
  _bag(ui) {
    const { app, audio, input } = this, again = () => { this.gear.show(this.link.hero.gear); this.bag.show(this.link.hero); };
    return new Bag(ui, {
      onEquip: (i) => { if (this.link.equip(i).ok) { audio.play('click', { volume: 0.6 }); again(); } },
      onUnequip: (slot) => { if (this.link.unequip(slot).ok) { audio.play('click', { volume: 0.5, rate: 0.8 }); again(); } else this.bars.say('The bag is full'); },
      onDiscard: (i) => { if (this.link.discard(i).ok) { audio.play('miss', { volume: 0.4 }); again(); } },
      onOpen: (on) => { if (on) { input.exitLock(); this.held.fill(false); } },
      classes: CLASSES, powers: POWERS, cores: CORES, abilities: ABILITIES, may: () => !!app.ready && app.input.enabled,
      onBuild: (slots) => { const r = this.link.setBuild(slots); if (r.ok) audio.play('click', { volume: 0.6 }); else { this.bars.say(r.why === 'territory' ? 'Powers are chosen in the town, not out here' : 'Not now'); audio.play('miss', { volume: 0.3 }); } },
      onClass: (cls) => { const r = this.link.setClass(cls); if (!r.ok) { this.bars.say(r.why === 'territory' ? 'A core is changed in the town, not out here' : 'Not now'); audio.play('miss', { volume: 0.3 }); } },
    });
  }

  /**
   * What is done at a place of the land, as the rules have it: an outpost's garrison fallen (`taken`), its cache
   * opened (`done`); a beacon lit; a ruin's cache opened; a cage's guards fallen, its survivor freed; a root of the
   * corruption destroyed.
   */
  _site(o) {
    const inst = this.link.inst, find = inst.chests.find((c) => c.site === o.id), camp = o.kind === 'outpost' ? inst.camps.find((c) => c.site === o.id) : null;
    if (o.kind === 'node') { const gone = !!inst.sites.find((s) => s.id === o.id)?.gone; return { taken: gone, done: gone }; }
    if (o.kind === 'camp') return { taken: true, done: false }; // (nothing is to be done there: one rests)
    if (o.kind === 'cage') { const guards = inst.camps.find((c) => c.site === o.id); return { taken: !guards || guards.state === 2, done: !!find?.open }; }
    return { taken: !camp || camp.state === 2, done: !!find?.open };
  }
  /** The place of the land one is on that has that number (a place keeps the number it has in the land's table), or null. */
  _siteOf(id) { return id === undefined ? null : this.lands.cur.zone.sites.find((o) => o.id === id) || null; }
  /** What is said under the name of a place. */
  _siteSays(o) {
    const s = this._site(o);
    if (o.kind === 'outpost') return s.done ? 'Outpost — taken, its cache emptied' : s.taken ? 'Outpost — taken: its cache is open' : 'Outpost — a garrison holds it';
    if (o.kind === 'beacon') return s.done ? 'Beacon — lit' : 'Beacon — climb it, and light it';
    if (o.kind === 'cage') return s.done ? 'A survivor — gone home' : s.taken ? 'A survivor — open its cage' : 'A survivor, caged — machines guard it';
    if (o.kind === 'node') return s.done ? 'A root of the corruption — destroyed' : 'A root of the corruption — destroy it: the Guardian is the weaker for it';
    if (o.kind === 'camp') return 'A camp of survivors — rest by its fire: whole again in a moment';
    return s.done ? 'Ruin — searched' : 'Ruin — something is left in it';
  }
  /**
   * The places of the land the robot is on: one it comes to is told across the picture, once a visit; one it has
   * come near is known — and all of them, with what is to be found, once a beacon of the land is lit. The land's
   * map shows them.
   */
  _places(dt, p) {
    if ((this._placesIn = (this._placesIn || 0) - dt) > 0) return; // (four times a second is plenty)
    this._placesIn = 0.25;
    const L = this.lands.cur, inst = this.link.inst, seen = (this.seen[L.key] ||= new Set()), lit = this.link.hero.lit.some((k) => k.startsWith(`${L.key}:`));
    for (const o of L.zone.sites) {
      const far = Math.hypot(o.x - p.x, o.z - p.z);
      if (far < 62) seen.add(o.id);
      if (far < o.r + 4 && !this.told.has(o.id)) { this.told.add(o.id); this.bars.banner(o.name, this._siteSays(o)); this.audio.play('checkpoint', { volume: 0.35, rate: 0.7 }); }
    }
    inst.chests.forEach((c, i) => { if (!c.open && Math.hypot(c.x - p.x, c.z - p.z) < 48) seen.add(`f${i}`); });
    const d = this.engine.camera.getWorldDirection(this._dir || (this._dir = new THREE.Vector3())), guard = inst.camps.find((c) => c.boss), back = L.view.back;
    this.map.draw(p, Math.atan2(d.x, d.z),
      L.zone.sites.map((o) => ({ site: o, known: lit || seen.has(o.id), done: this._site(o).done })),
      inst.chests.filter((c, i) => !c.open && c.site === undefined && (lit || seen.has(`f${i}`))),
      [...(guard && guard.state !== 2 ? [{ x: guard.x, z: guard.z, kind: 'boss' }] : []), { x: back.x, z: back.z, kind: 'home' }]);
  }

  /** The territory of the land the robot is on, or was on last: its name, its levels, its box, its way in. */
  get land() { return this.lands.cur.land; }

  /**
   * In the dark of a crossing, before the robot is put on a land: the fight takes up that land's machines — an
   * instance of it made afresh, its camps never where they were —, and the hero is there as it is.
   */
  _enter(L) {
    const e = L.zone.entry;
    this.link.enter({ ground: L.zone.ground, seed: (Math.random() * 0x7fffffff) | 0, territory: L.land, x: e.x, y: e.y, z: e.z });
    this.gear.show(this.link.hero.gear);
    this.bag.show(this.link.hero);
    this.aim.target = null;
    this._level = this.link.hero.level;
    // (the models of the machines that land has, asked for now: they are there before the first camp wakes)
    const T = L.land, boss = MONSTERS[T.boss.family], fams = new Set([T.boss.family, ...T.packs.flatMap(([, pack]) => pack.map(([fam]) => fam)), ...(T.garrison || []).map(([fam]) => fam), ...(L.zone.sites.some((o) => o.kind === 'node') ? ['node'] : []), ...(boss?.phases || []).flatMap((p) => p.adds.filter((a) => typeof a === 'string'))]);
    for (const fam of fams) this.monsters.want(MONSTERS[fam]?.shape);
    // (what this hero lit on an earlier visit is alight; the map is the land's; no place of it has been told yet)
    for (const c of this.link.inst.chests) if (c.open) L.view.found(c.i, true);
    this.map.show(L.zone, T.look, T.name);
    this.told = new Set();
    this._placesIn = 0;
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
    const input = this.input, player = this.player, D = TUNING.dash, p = player.pos, b = this.land.box, E = TUNING.monster.edge;
    // (a territory is its box and `edge` m round it: where its machines hunt, the fight is on — the rules' own line, Instance._town)
    this.inside = p.x >= b[0] - E && p.x <= b[2] + E && p.z >= b[1] - E && p.z <= b[3] + E;
    // (on a land the legs are the hero's own: the Spring Legs, once a vault has given them — in the Oasis the fair's)
    if (this.lands.inside) player.hop = this.link.hero.abilities.reduce((k, a) => Math.max(k, ABILITIES[a]?.hop || 1), 1);
    const on = control && !this.quiet();
    if (on !== this.on) { this.on = on; document.documentElement.classList.toggle('rpg-aiming', on); if (!on) { this.held.fill(false); this.fresh.fill(false); this.wantDash = false; this.dashT = 0; this.rushing = false; } }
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
        this.fx.dash(() => player.pos, this.dashT, POWERS[this.link.hero.slots[0]]?.element || 'force');
      } else if (!player.dead) this.bars.deny('dash');
    }
    if (this.rushing) {
      // (a charge carries the robot to where the rules found it could go — there and no further, whatever the pace
      // of the pictures: the keys wait)
      const left = (this.rushTo[0] - p.x) * this.rushDir[0] + (this.rushTo[1] - p.z) * this.rushDir[1];
      this.rush -= dt;
      if (left > 0.25 && this.rush > -0.3) { input.move.x = this.dashX; input.move.y = this.dashY; player.boost = Math.min(this.rushSpeed, left / Math.max(1e-3, dt * RUN)); }
      else {
        this.rushing = false;
        const v = Math.hypot(player.vel.x, player.vel.z);
        if (v > RUN) { player.vel.x *= RUN / v; player.vel.z *= RUN / v; } // (it does not slide on)
        player.boost = this.link.hero.mod.speed;
      }
    } else if (this.dashT > 0) {
      this.dashT -= dt;
      input.move.x = this.dashX; input.move.y = this.dashY;
      player.boost = D.speed * this.link.hero.mod.speed;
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
    const cam = this.engine.camera, a = this.aim, p = this.player.pos, chest = TUNING.hero.chest, data = this.world.data, lands = this.lands;
    // (what the line meets: on a land of the machines its own ground — the fair's map knows nothing of it —, else the island or the water)
    const floor = (x, z) => lands.floorAt(x, z) ?? Math.max(data.heightAt(x, z), data.waterAt(x, z));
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
        if (c.y + _dir.y * t < floor(gx, gz)) { hit = true; break; }
      }
      if (hit) { let lo = t - 1.5, hi = t; for (let k = 0; k < 5; k++) { const mid = (lo + hi) / 2, gx = c.x + _dir.x * mid, gz = c.z + _dir.z * mid; if (c.y + _dir.y * mid < floor(gx, gz)) hi = mid; else lo = mid; } t = hi; }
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
    if (!this._told) {
      this._told = true;
      this.app.hud.note('Corrupted machines hold the lands beyond the rifts — follow the marker to them.  I: your shell, its class, its bag', 11000);
      // (a page that comes back with its robot where a land is — the game puts a visitor back where they stood when
      // it loads a new version of itself, and no land is there yet: through that land's rift again, to its way in)
      const back = this.lands.over(p.x, p.z);
      if (back) this.lands.cross(back);
    }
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
        if (link.cast(slot, this.aim).ok) { this.pose = 0.3; this.poseYaw = Math.atan2(this.aim.dx, this.aim.dz); this.poseBoth = !(power.kind === 'bolt' || power.kind === 'beam' || power.kind === 'melee') || slot > 0; break; }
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
      const k = Math.min(1, this.pose / 0.12), up = 1.0 + this.aim.dy * 0.5, sw = this.swing;
      if (sw && (sw.t += dt) < 0.3) {
        // a swing of the hammer: the arm goes across, one way then the other — and the third time down from above, both arms
        const u = Math.min(1, sw.t / 0.16), e = 1 - (1 - u) ** 2;
        if (sw.n === 3) { const a = -0.5 + 2.1 * e; for (const side of [-1, 1]) me._reach?.(side < 0 ? 'R' : 'L', _t.set(side * 0.16, 0.95 + Math.cos(a) * 0.62, 0.12 + Math.sin(a) * 0.58)); }
        else { const way = sw.n === 1 ? 1 : -1, x = way * (-0.62 + 1.24 * e); me._reach?.('R', _t.set(x, 1.0 + 0.12 * way * (e - 0.5), 0.3 + 0.36 * Math.sin(e * Math.PI))); }
      } else {
        me._reach?.('R', _t.set(-0.2, 0.74 + (up - 0.74) * k, 0.04 + 0.58 * k));
        if (this.poseBoth) me._reach?.('L', _t.set(0.2, 0.74 + (up - 0.74) * k, 0.04 + 0.58 * k));
      }
    }

    // a whirlwind: the robot is drawn turning on itself, both arms out, whatever way it walks or casts
    if (this.spin) {
      if ((this.spin.left -= dt) <= 0 || h.dead || !this.on) this.spin = null;
      else { me.root.rotation.y = -fx.time * WHIRL; me.root.updateMatrixWorld(true); me._reach?.('R', _t.set(-0.66, 1.0, 0.06)); me._reach?.('L', _t.set(0.66, 1.0, 0.06)); }
    }

    // a surge: the robot is a giant for as long as it lasts (growing in a third of a second, shrinking back at the
    // end). The game sets the size of its robot every frame, and this is laid over it — over the size the game
    // wants, never over what was written here the frame before
    if (this.giant) {
      const G = this.giant;
      G.left -= dt;
      if (me.size !== G.wrote) G.base = me.size;
      if (G.left <= 0 || h.dead) { me.size = G.base; G.aura.until = 0; this.giant = null; }
      else me.size = G.wrote = G.base * (1 + 0.5 * Math.min(1, (G.of - G.left) / 0.3, G.left / 0.4));
    }

    // machines on fire flame
    for (const v of link.monsters.values()) {
      if (!v.burning || v.dead) continue;
      if (Math.random() < dt * 5) fx._flame(v.rx + (Math.random() - 0.5) * v.radius, v.ry - (v.fly ? 0.3 : 0) + v.height * 0.3, v.rz + (Math.random() - 0.5) * v.radius, (0.9 + Math.random() * 0.8) * v.size);
      if (Math.random() < dt * 10) fx.spark({ x: v.rx + (Math.random() - 0.5) * v.radius, y: v.ry + Math.random() * v.height * 0.7, z: v.rz + (Math.random() - 0.5) * v.radius, vx: 0, vy: 1.5 + Math.random() * 1.5, vz: 0, life: 0.3 + Math.random() * 0.3, r: 1, g: 0.4 + Math.random() * 0.35, b: 0.1, glow: 1.8, size: 0.1 + Math.random() * 0.15, drag: 0.5 });
    }
    this.loot.update(time, link.drops);
    this.monsters.update(dt, time, link.monsters, link.alpha, this.engine.camera, this.aim.target);
    fx.update(dt, time);
    // (a burst near by shakes the picture a little)
    if (fx.shake > 0.01) { const c = this.engine.camera, s = fx.shake * 0.35; c.position.x += (Math.random() - 0.5) * s; c.position.y += (Math.random() - 0.5) * s; c.position.z += (Math.random() - 0.5) * s; }

    // the lands of the machines: their rifts, their own air — and what is said on the way through one
    const lands = this.lands;
    lands.cores = h.cores;
    const went = lands.update(dt);
    if (went === 'sealed') { bars.say(`Sealed — ${lands.asks.asks} open${lands.asks.needs.length > 1 ? '' : 's'} it`); audio.play('miss', { volume: 0.4 }); }
    if (went === 'crossed') {
      audio.play('teleport', { volume: 0.6 });
      bars.banner(lands.inside ? this.land.name : 'The Oasis', lands.inside ? 'The rift behind you leads home — nothing hunts on its ground' : 'Nothing hunts here');
    }
    if (lands.inside) this._places(dt, p);
    // the territory: said when one walks in or out; where the rifts are, shown until one has been
    if (this.inside !== this._was) { this._was = this.inside; if (this.inside || this.been) bars.banner(this.inside ? this.land.name : lands.inside ? 'The rift' : 'The Oasis', this.inside ? 'Corrupted machines hunt here' : 'Nothing hunts here'); if (this.inside) this.been = true; }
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
      // (which way: in the Oasis, the rifts — the first land's — until one has been; on a land, the nearest camp
      // the machines still hold — the Guardian's last —, then the rift home)
      let to = null;
      if (lands.inside) {
        let near = Infinity;
        for (const c of link.camps) { if (c.state !== 0) continue; const d = Math.hypot(c.x - p.x, c.z - p.z) + (c.boss ? 1e5 : 0); if (d < near) { near = d; to = { name: c.boss ? 'The Guardian' : c.site !== undefined ? this._siteOf(c.site)?.name || 'A place' : 'Machines', x: c.x, y: c.y + 2, z: c.z, far: Math.hypot(c.x - p.x, c.z - p.z) }; } }
        if (!to && !link.camps.some((c) => c.state === 1)) { const g = lands.cur.view.back; to = { name: 'The Oasis', x: g.x, y: g.y + 2, z: g.z, far: Math.hypot(g.x - p.x, g.z - p.z) }; }
        if (to && to.far < 22) to = null; // (once there, it is in the way)
      } else if (!this.been) { const e = lands.rifts.list[0].at; to = { name: 'The rifts', x: e.x, y: p.y + 1.5, z: e.z, far: Math.hypot(e.x - p.x, e.z - p.z) }; if (to.far < 30) to = null; } // (near them their own names are read)
      if (to?.name !== this._to) { this._to = to?.name; bars.way(null, this.engine.camera, this.engine.width, this.engine.height); } // (another name: the marker is made again)
      bars.way(to, this.engine.camera, this.engine.width, this.engine.height);
    }
  }

  /** Something happened in the instance. */
  _heard(ev) {
    const { link, fx, bars, audio, player } = this, views = link.monsters, me = link.id, p = player.pos;
    const near = (x, z) => Math.max(0.15, 1 - Math.hypot(x - p.x, z - p.z) / 60);
    switch (ev.e) {
      case 'cast': {
        const power = POWERS[ev.power], el = power.element, mine = ev.who === me;
        if (power.kind === 'orb') { fx.orb(ev.shot, ev.x + ev.dx, ev.y, ev.z + ev.dz, el); audio.play('teleport', { volume: 0.6, rate: 0.6 }); }
        else if (ev.shots) {
          // (one, or several in a fan: a unique's doing)
          for (const [id, fx2, fz2] of ev.shots) fx.shot(id, ev.x + fx2 * 0.6, ev.y + ev.dy * 0.6, ev.z + fz2 * 0.6, fx2, ev.dy, fz2, power.speed, power.range, el, power.blast ? 0.62 : 0.34);
          audio.play('shot', { volume: power.blast ? 0.6 : 0.32, rate: power.blast ? 0.7 : 1.3 + Math.random() * 0.2 });
        } else if (power.kind === 'cone') { fx.fan(ev.x, ev.y, ev.z, Math.atan2(ev.dx, ev.dz), (power.angle * Math.PI) / 180, power.reach, el); audio.play('jet', { volume: 0.7, rate: 1.3 }); }
        else if (power.kind === 'strike') {
          const edge = fx.colors(el).edge, fall = (x, y, z, t) => { fx.mark(0, x, y, z, ev.r, t, edge); if (el === 'fire') fx.meteor(x, y, z, t); };
          fall(ev.px, ev.py, ev.pz, ev.delay);
          // (a rain: the others, each when its turn comes — every one seen coming for as long as the first)
          for (const [x, y, z, t] of ev.rain || []) fx._after(t - ev.delay, () => { fall(x, y, z, ev.delay); audio.play('rocket', { volume: 0.3 * near(x, z), rate: 0.5 + Math.random() * 0.25 }); });
          audio.play('rocket', { volume: 0.6, rate: el === 'fire' ? 0.6 : 1.5 });
          if (ev.rain) audio.play('rage', { volume: 0.5, rate: 0.6 });
        } else if (power.kind === 'wall') { fx.wall(ev.wall[0], ev.wall[1], ev.wall[2], ev.wall[3], ev.py, ev.t, el); audio.play('jet', { volume: 0.8, rate: 0.7 }); audio.play('rage', { volume: 0.35, rate: 0.8 }); }
        else if (power.kind === 'storm' && power.spin) {
          // (who turns on itself: blades of light round it — and one's own robot is drawn turning: see update)
          fx.whirl(ev.who, this._feet(ev, mine), ev.t, ev.r, el);
          if (mine) this.spin = { left: ev.t };
          audio.play('jet', { volume: 0.6, rate: 1.3 });
        } else if (power.kind === 'storm' && ev.rod && el === 'frost') {
          // (planted, and of frost: a blizzard — clouds that stay over the place, and snow driven out of them)
          fx.blizzard(`rod${ev.rod}`, ev.px, ev.py, ev.pz, ev.t, ev.r);
          audio.play('jet', { volume: 0.6 * near(ev.px, ev.pz), rate: 0.5 }); audio.play('teleport', { volume: 0.4, rate: 0.5 });
        } else if (power.kind === 'storm' && ev.rod) {
          // (planted: it stays where it was put)
          fx.rod(ev.rod, ev.who, ev.px, ev.py, ev.pz, ev.t, ev.r, el);
          audio.play('bang', { volume: 0.7 * near(ev.px, ev.pz), rate: 0.8 }); audio.play('teleport', { volume: 0.4, rate: 0.7 });
        } else if (power.kind === 'storm') {
          fx.storm(ev.who, this._feet(ev, mine), ev.t, ev.r, el);
          audio.play('boom', { volume: 0.8, rate: 0.5 }); audio.play('teleport', { volume: 0.5, rate: 0.5 });
        } else if (power.kind === 'surge') {
          const aura = fx.surge(this._feet(ev, mine), ev.t, el);
          // (one's own robot is drawn a giant: see update — a surge cast over another takes its place, at the size it has)
          if (mine) { const was = this.giant; if (was) was.aura.until = 0; this.giant = { left: ev.t, of: was ? ev.t + 0.3 : ev.t, aura, base: was ? was.base : this.me.size, wrote: was ? was.wrote : NaN }; }
          audio.play('rage', { volume: 0.8, rate: 0.75 }); audio.play('rank', { volume: 0.6, rate: 0.7 });
        } else if (power.kind === 'detonate') audio.play('press', { volume: 0.5 });
        else if (power.kind === 'chain') audio.play('boost', { volume: 0.6, rate: 2 });
        else if (power.kind === 'beam') {
          // a lash, held: from the hand to what it is on (where that is drawn), and on to what it leaps to
          const on = views.get(ev.m), next = views.get(ev.m2), to = ev.to, middle = (v) => () => { const a = this._at; a[0] = v.rx; a[1] = v.ry + (v.fly ? 0 : v.height * 0.5 * v.size); a[2] = v.rz; return a; };
          fx.beam(ev.who, mine ? () => this._palm() : () => [ev.x, ev.y, ev.z], on ? middle(on) : mine ? () => this._far(power.range) : () => to, ev.heat || 0, next ? middle(next) : null);
          if (!this._hum || this.engine.time - this._hum > 0.33) { this._hum = this.engine.time; audio.play('squirt', { volume: 0.3, rate: 1.7 + (ev.heat || 0) * 0.9 }); }
        } else if (power.kind === 'melee') {
          const yaw = Math.atan2(ev.dx, ev.dz);
          if (mine) this.swing = { n: ev.n, t: 0 };
          if (ev.n === 3) { fx.slam(ev.x, ev.y, ev.z, yaw, ev.at, ev.r, ev.wave, el); audio.play('boom', { volume: 0.7, rate: 1.3 }); }
          else { fx.slash(ev.x, ev.y - 0.1, ev.z, yaw, power.reach, (power.angle * Math.PI) / 180, ev.n === 1 ? 1 : -1, el); audio.play('whack', { volume: 0.45, rate: 1.25 + ev.n * 0.15 }); }
        } else if (power.kind === 'charge') {
          if (mine && ev.to) {
            // (the robot is carried there: as a dash is, but where it aimed, and as far as the rules found it could go)
            const far = Math.hypot(ev.to[0] - p.x, ev.to[2] - p.z), yaw = this.rig.heading, sin = Math.sin(yaw), cos = Math.cos(yaw), wx = far > 0.1 ? (ev.to[0] - p.x) / far : ev.dx, wz = far > 0.1 ? (ev.to[2] - p.z) / far : ev.dz;
            this.dashX = cos * wx - sin * wz; this.dashY = -sin * wx - cos * wz; this.rush = Math.max(0.08, ev.t); this.rushSpeed = Math.max(1, far / this.rush / RUN);
            this.rushing = far > 0.3; this.rushTo[0] = ev.to[0]; this.rushTo[1] = ev.to[2]; this.rushDir[0] = wx; this.rushDir[1] = wz;
            player.vel.x = wx * RUN * this.rushSpeed; player.vel.z = wz * RUN * this.rushSpeed;
            fx.rush(() => player.pos, () => player.yaw, this.rush, el);
          }
          audio.play('boost', { volume: 0.7, rate: 0.8 });
        } else if (power.kind === 'nova') {
          if (power.pull) fx.quake(ev.x, ev.y - TUNING.hero.chest, ev.z, ev.r, el); else fx.ring(ev.x, ev.y - 0.5, ev.z, ev.r, el);
          // (a cold that freezes: a second wave behind the first, and frost rising where one stands)
          if (power.freeze) { fx._after(0.12, () => fx.ring(ev.x, ev.y - 0.5, ev.z, ev.r * 0.7, el)); fx.rise(ev.x, ev.y - TUNING.hero.chest, ev.z, el, 3.2); fx.shake = Math.max(fx.shake, power.great ? 0.5 : 0.25); }
          audio.play(power.pull ? 'boom' : 'bang', { volume: 0.7, rate: power.pull ? 0.7 : 1.4 });
        } else if (power.kind === 'blink') {
          fx.ring(ev.x, ev.y - 0.5, ev.z, ev.r, el);
          if (ev.both) fx.ring(ev.to[0], ev.to[1] + 0.6, ev.to[2], ev.r, el); // (it strikes where it arrives too)
          if (ev.to) fx.streak([ev.x, ev.y - TUNING.hero.chest, ev.z], ev.to, el);
          if (mine && ev.to) player.teleport(ev.to[0], ev.to[2], player.yaw);
          audio.play('teleport', { volume: 0.7 });
        } else if (power.kind === 'ward') { fx.ward(this._feet(ev, mine), ev.t, el); audio.play('respawn', { volume: 0.5, rate: 1.4 }); }
        else if (power.kind === 'dome') { fx.dome(ev.x, ev.y - TUNING.hero.chest, ev.z, ev.r, ev.t, el); audio.play('rank', { volume: 0.6 }); }
        break;
      }
      case 'roll': fx.roll(ev.s, ev.x, ev.y, ev.z); break;
      case 'arc':
        if (ev.who === me && !ev.s) ev.pts[0] = this._palm(); // (one's own leaves from the hand, not from the chest)
        fx.arc(ev.pts, POWERS[ev.power]?.element || 'lightning', ev.s ? 0.5 : 0.75);
        audio.play('squirt', { volume: 0.35 * near(ev.pts[0][0], ev.pts[0][2]), rate: 2.2 });
        break;
      case 'build': {
        // (the six powers worn were chosen again: the bar and the panel follow)
        if (ev.who !== me) break;
        const h = link.hero;
        bars.setClass(h.slots.map((id) => (id ? { id, ...POWERS[id] } : null)), CLASSES[h.cls]);
        this.bag.show(h);
        break;
      }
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
        else if (ev.m || ev.who) fx.pop(ev.x, ev.y, ev.z, el, 0.34);
        break;
      }
      case 'boom': {
        const el = POWERS[ev.power]?.element || 'fire';
        if (el === 'lightning') fx.thunder(ev.x, ev.y, ev.z, ev.r, el); // (it comes down from the sky)
        else if (POWERS[ev.power]?.pull) { fx.quake(ev.x, ev.y, ev.z, ev.r, el); fx.burst(ev.x, ev.y + 0.6, ev.z, Math.min(3, ev.r * 0.4), el); } // (a hole in the world: everything is drawn in)
        else fx.burst(ev.x, ev.y + 0.4, ev.z, ev.r, el);
        audio.play(ev.r > 5 ? 'boom' : 'bang', { volume: near(ev.x, ev.z), rate: ev.r > 5 ? 1 : 0.85 });
        break;
      }
      case 'bolt': {
        // (struck by who turns on itself: a clash of light — the blow itself is told, and heard, as any other)
        if (POWERS[ev.power]?.spin) { fx.clang(ev.x, ev.y, ev.z, ev.r, POWERS[ev.power].element); break; }
        // (out of a blizzard: ice bursts on the machine — no thunder)
        if (POWERS[ev.power]?.element === 'frost') { fx.pop(ev.x, ev.y + 0.7, ev.z, 'frost', 0.5); fx.chip(ev.x, ev.y + 0.7, ev.z, 'frost', 3); break; }
        // lightning out of a storm, on a machine: it leaves from the clouds over who the storm rides — or from the
        // rod, when the storm was planted
        fx.thunder(ev.x, ev.y, ev.z, ev.r, POWERS[ev.power]?.element || 'lightning', ev.rod ? fx.rodAt(ev.rod) : fx.stormAt(ev.who));
        audio.play('bang', { volume: 0.45 * near(ev.x, ev.z), rate: 1.25 + Math.random() * 0.5 });
        break;
      }
      case 'still': fx.calm(ev.who); if (ev.who === me) { this.spin = null; if (this.giant) this.giant.left = Math.min(this.giant.left, 0.4); } break;
      case 'zone': fx.mark(1, ev.x, ev.y, ev.z, ev.r, ev.t); break;
      case 'hit': {
        const v = views.get(ev.m);
        if (!v) break;
        const burn = ev.k === 'burn';
        v.flash = Math.max(v.flash, burn ? 0.12 : ev.g ? 0.3 : 1);
        // (what its plating turned aside is small and grey — and rings on it: one is told to strike it elsewhere, or when it fires)
        fx.number(String(ev.n), v.rx, v.ry + (v.fly ? 0.6 : v.height * v.size + 0.3), v.rz, burn ? 'burn' : ev.g ? 'turned' : ev.c ? 'crit' : 'hit');
        if (ev.g) { audio.play('tick', { volume: 0.5 * near(v.rx, v.rz), rate: 1.7 }); if (fx.time - (this._toldPlating ?? -99) > 6) { this._toldPlating = fx.time; fx.number('plated in front', v.rx, v.ry + v.height * v.size + 0.9, v.rz, 'found'); } }
        else if (!burn) audio.play('hit', { volume: (ev.c ? 0.7 : 0.4) * near(v.rx, v.rz), rate: ev.c ? 0.8 : 1 + Math.random() * 0.3 });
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
        // (a charge, a ray: the lane it will come down)
        if (ev.line) { fx.lane(ev.line[0], ev.y, ev.line[1], ev.line[2], ev.y1, ev.line[3], ev.w, ev.t, fx.colors('corrupt').edge); audio.play('tick', { volume: 0.7 * near(ev.line[0], ev.line[1]), rate: 0.5 }); }
        break;
      }
      case 'lob': {
        // (a shell thrown high: it is seen coming, and a ring says where it comes down)
        const v = views.get(ev.m);
        if (v) fx.lob(v.rx, v.ry + v.height * v.size, v.rz, ev.x, ev.y, ev.z, ev.t);
        fx.mark(0, ev.x, ev.y, ev.z, ev.r, ev.t, fx.colors('corrupt').edge);
        audio.play('rocket', { volume: 0.45 * near(ev.x, ev.z), rate: 0.7 });
        break;
      }
      case 'ray': fx.ray([ev.x, ev.y, ev.z], [ev.x1, ev.y, ev.z1]); fx.shake = Math.max(fx.shake, 0.3 * near(ev.x, ev.z)); audio.play('bang', { volume: 0.8 * near(ev.x, ev.z), rate: 1.5 }); break;
      case 'mend': {
        // (a machine mends another: a green light from the one to the other, and what it gave back)
        const a = views.get(ev.m), b = views.get(ev.to);
        if (!a || !b) break;
        fx.ray([a.rx, a.ry, a.rz], [b.rx, b.ry + (b.fly ? 0 : b.height * b.size * 0.5), b.rz], 'mend', 0.6);
        fx.rise(b.rx, b.ry - b.fly, b.rz, 'mend', b.height * b.size + 0.6);
        if (ev.n) fx.number(`+${ev.n}`, b.rx, b.ry + (b.fly ? 0.6 : b.height * b.size + 0.3), b.rz, 'mend');
        audio.play('boost', { volume: 0.5 * near(b.rx, b.rz), rate: 1.4 });
        break;
      }
      case 'frozen': {
        // (a machine freezes where it stands: frost closes on it — the link says for how long it is drawn so)
        const v = views.get(ev.m);
        if (v) { fx.rise(v.rx, v.ry - v.fly, v.rz, 'frost', v.height * v.size + 0.5); audio.play('tick', { volume: 0.5 * near(v.rx, v.rz), rate: 2.4 }); }
        break;
      }
      case 'rush': { const v = views.get(ev.m); if (v) audio.play('jet', { volume: 0.7 * near(v.rx, v.rz), rate: 1.3 }); break; }
      case 'leap': { const v = views.get(ev.m); if (v) audio.play('jet', { volume: 0.5 * near(v.rx, v.rz), rate: 0.8 }); break; }
      case 'crash': {
        // (a charge that met something: it is dazed — that is when to strike it)
        fx.chip(ev.x, ev.y + 0.6, ev.z, 'force', 12);
        fx.number('dazed', ev.x, ev.y + 2, ev.z, 'found');
        fx.shake = Math.max(fx.shake, 0.3 * near(ev.x, ev.z));
        audio.play('whack', { volume: 0.8 * near(ev.x, ev.z), rate: 0.6 });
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
      // what is found: a chest opened, a vault — and what it gives —, a vault its Guardian still holds
      case 'chest': this.lands.cur.view.found(ev.chest); if (ev.who === me) { audio.play('teleport', { volume: 0.5, rate: 1.5 }); bars.say('A cache of the machines — components'); } break;
      case 'vault':
        this.lands.cur.view.found(ev.chest);
        if (ev.who !== me) break;
        audio.play('rage', { volume: 0.5, rate: 1.2 });
        if (ev.gift) { const A = ABILITIES[ev.gift]; bars.banner(A.name, A.says); this.bag.found(); this.bag.show(link.hero); }
        else bars.say('The vault is empty: what it held is yours already');
        break;
      case 'sealed': if (ev.who === me) { const kind = link.inst.chests[ev.chest]?.kind; bars.say(kind === 'vault' ? 'The vault is sealed: its Guardian still stands' : kind === 'survivor' ? 'The cage is locked: its guards still stand' : 'The cache is sealed: the garrison still stands'); audio.play('miss', { volume: 0.35 }); } break;
      case 'freed': {
        // (a survivor is free: it is gone in a streak of light — home, to the Oasis)
        const c = link.inst.chests[ev.chest], o = this._siteOf(ev.site);
        this.lands.cur.view.found(ev.chest);
        if (c) { fx.rise(c.x, c.y, c.z, 'mend', 4); fx.streak([c.x, c.y + 0.6, c.z], [c.x, c.y + 40, c.z], 'mend'); }
        if (ev.who === me) { bars.banner(`${o?.name || 'A survivor'} is free`, ev.first ? 'It is gone home, to the Oasis — and leaves you what it had' : 'It is gone home, to the Oasis'); audio.play('victory', { volume: 0.6, rate: 1.4 }); this.bag.show(link.hero); }
        break;
      }
      case 'node': bars.banner('A root of the corruption is destroyed', `The Guardian of this land has ${Math.round(ev.weak * 100)} % less health`); fx.burst(ev.x, ev.y + 1.2, ev.z, 5, 'corrupt'); audio.play('rage', { volume: 0.7, rate: 0.6 }); break;
      case 'rest': if (ev.who === me && ev.on) { bars.say('By the fire: your shell mends', 'mend'); audio.play('checkpoint', { volume: 0.4, rate: 1.2 }); } break;
      case 'beacon': {
        // (a beacon is lit: its light stays — and the land is on the map of who lit it)
        const c = link.inst.chests[ev.chest], o = this._siteOf(ev.site);
        this.lands.cur.view.found(ev.chest);
        if (c) { fx.rise(c.x, c.y, c.z, 'frost', 9); fx.ring(c.x, c.y + 0.3, c.z, 7, 'frost'); }
        if (ev.who === me) { bars.banner(o?.name || 'A beacon', ev.first ? 'Lit: every place of this land is on your map' : 'Lit'); audio.play('victory', { volume: 0.6, rate: 1.2 }); }
        break;
      }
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
        player.die('Shell destroyed', [this.land.entry.x - 3, this.land.entry.z, this.land.entry.yaw]); // (the game says so, and puts the robot back — by the rift, where nothing hunts: its own way)
        break;
      case 'xp': if (ev.who === me) bars.gain(ev.n); break;
      case 'level':
        if (ev.who !== me) break;
        bars.level(ev.level);
        audio.play('victory', { volume: 0.7 });
        fx.rise(p.x, p.y, p.z, 'force', 3.4); fx.ring(p.x, p.y + 0.4, p.z, 3, 'force');
        for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; fx.spark({ x: p.x + Math.cos(a) * 0.8, y: p.y + 0.2, z: p.z + Math.sin(a) * 0.8, vx: Math.cos(a) * 1.5, vy: 3 + Math.random() * 2, vz: Math.sin(a) * 1.5, life: 0.9, r: 1, g: 0.85, b: 0.4, glow: 2.4, size: 0.2, drag: 1 }); }
        break;
      case 'cleared': {
        // (the camp of a place: the place is taken)
        const site = link.inst.camps[ev.camp]?.site, o = this._siteOf(site);
        fx.number(o?.kind === 'outpost' ? 'Outpost taken' : o?.kind === 'node' ? 'Root destroyed' : 'Camp cleared', ev.x, ev.y + 2.5, ev.z, 'cleared');
        if (o?.kind === 'outpost') bars.banner(o.name, 'Taken: its cache is open');
        else if (o?.kind === 'cage') bars.say(`${o.name}'s guards have fallen: open the cage`);
        audio.play('checkpoint', { volume: 0.6 });
        break;
      }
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

  /** Where the feet of who cast are, each time it is asked: one's own robot's — another hero's, where it stood when it cast (./Brawl.js: where its robot is). */
  _feet(ev, mine) { return mine ? () => this.player.pos : () => ({ x: ev.x, y: ev.y - TUNING.hero.chest, z: ev.z }); }
  /** Where one's own robot holds out its hand (the right one), in the world: where what it casts leaves from. → [x, y, z] */
  _palm() {
    const h = this.me.root.localToWorld(this._hand.set(-0.2, 1.0 + this.aim.dy * 0.5, 0.66));
    return [h.x, h.y, h.z];
  }
  /** Where a lash that is on nothing ends: `range` m along the aim, from the chest. → [x, y, z] */
  _far(range) { const p = this.player.pos, a = this.aim; return [p.x + a.dx * range, p.y + TUNING.hero.chest + a.dy * range, p.z + a.dz * range]; }
}
