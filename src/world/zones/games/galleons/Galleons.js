// The galleons, as they are drawn (rules.js says how they sail and fight; Galleon.js builds one): the ships at
// their berths along the head of the pier, with a board on the quay for each; a ship wherever its captain's page —
// or the clock, for the two of the fleet — says it is, riding the swell, heeling as it turns, going down by the
// stern when it has nothing left; the balls of a broadside in the air, the smoke of the guns, the white water where
// a ball falls, the splinters where one strikes; and, for who lays the guns, the marks on the sea where the balls
// would fall.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { staticCaster } from '../../../../render/Shadows.js';
import { PIER } from '../../../layout/layout.js';
import { stakeSign } from '../gates.js';
import { buildGalleon, GALLEON, LIVERIES } from './Galleon.js';
import { SHIP, BERTHS, broadside, fly, fall, strikes } from './rules.js';

const BALLS = 96;
const rnd = (a, b) => a + Math.random() * (b - a);

export class Galleons {
  /** `play(name, options)`: a sound of the game. */
  constructor(world, play = null) {
    this.world = world;
    this.play = play || (() => {});
    this.group = new THREE.Group();
    this.group.name = 'galleons';
    this.ships = new Map(); // key → { key, group, livery, x, z, heading, v, heel, hull, down (s it has been going down, or -1), wake, name }
    this.balls = []; // in the air: { x, y, z, vx, vy, vz, t, mine, by }
    this.models = [];
  }

  build() {
    const world = this.world, parts = new Parts();
    // a board on the quay for each berth: the name of the ship that lies there
    BERTHS.forEach((b) => stakeSign(this.group, parts.get('woodDark'), b.quay[0], PIER.deckY, b.quay[1], b.side > 0 ? Math.PI - PIER.heading : -PIER.heading, LIVERIES[b.k].name.toUpperCase(), { w: 2.3, h: 0.44, up: 1.5 }));
    this.group.add(parts.toMeshes(world.materials, { name: 'galleons-quay', layers: staticCaster(world.engine.tier) }));
    // the balls: small dark spheres, as many as may be in the air
    const ball = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshBasicMaterial({ color: 0x18181c }), BALLS);
    ball.count = 0; ball.frustumCulled = false; ball.name = 'galleons-balls';
    this.ballMesh = ball;
    this.group.add(ball);
    // the marks on the sea, for who lays the guns: a ring where each ball would fall
    const ring = new THREE.RingGeometry(0.75, 1.05, 20).rotateX(-Math.PI / 2);
    this.marks = Array.from({ length: SHIP.guns }, () => { const m = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.85, depthWrite: false })); m.visible = false; m.renderOrder = 12; this.group.add(m); return m; });
    world.scene.add(this.group);
    return this;
  }

  /** A ship of that livery (0 to 5), at (x, z, heading): drawn from now on, under `key`. */
  add(key, livery, x, z, heading) {
    let s = this.ships.get(key);
    if (s) return s;
    const model = (this.models[livery] ||= buildGalleon(this.world, LIVERIES[livery])), group = model.clone();
    this.group.add(group);
    s = { key, group, livery, name: LIVERIES[livery].name, x, z, heading, v: 0, heel: 0, hull: 1, down: -1, wake: 0, phase: Math.random() * 6 };
    this.ships.set(key, s);
    this._place(s, 0);
    return s;
  }
  remove(key) {
    const s = this.ships.get(key);
    if (!s) return;
    s.group.removeFromParent();
    this.ships.delete(key);
  }

  /** A broadside leaves a ship: its balls fly from now on; smoke and thunder at its guns. `mine`: thrown by this page's own ship. `by`: whose they are (as the pages tell it). */
  fire(x, z, heading, side, up, seed, { mine = false, by = 0 } = {}) {
    const world = this.world, time = world.engine.time, cam = world.engine.camera.position, far = Math.hypot(x - cam.x, z - cam.z);
    for (const b of broadside(x, z, heading, side, up, seed)) {
      this.balls.push({ ...b, mine, by });
      // (the flash, and smoke that drifts and thins)
      const k = 1 / Math.hypot(b.vx, b.vz);
      for (let n = 0; n < 5; n++) world.sparks?._spawn({ x: b.x, y: b.y, z: b.z, vx: b.vx * k * rnd(6, 18), vy: rnd(0, 2), vz: b.vz * k * rnd(6, 18), life: rnd(0.14, 0.3), r: 1, g: 0.78, b: 0.32, glow: 3.2, size: rnd(0.5, 1.1), drag: 4 });
      // (a cloud that rolls out from the muzzle, hangs over the water and thins as it climbs: white at first, then grey)
      for (let n = 0; n < 9; n++) { const out = rnd(0.6, 7), grey = rnd(0.72, 0.95); world.sparks?._spawn({ x: b.x + b.vx * k * out, y: b.y + rnd(-0.3, 0.9), z: b.z + b.vz * k * out, vx: b.vx * k * rnd(0.6, 3.2) + rnd(-0.6, 0.6), vy: rnd(0.25, 1.1), vz: b.vz * k * rnd(0.6, 3.2) + rnd(-0.6, 0.6), life: rnd(2.2, 4.4), r: grey, g: grey, b: grey * 0.98, glow: rnd(0.7, 0.95), size: rnd(1.6, 3.6), drag: 1.3 }); }
    }
    this.play('boom', { volume: Math.max(0.12, 1 - far / 260), rate: rnd(0.8, 0.95) });
    world.ripples?.spawn(time, x, 0, z, 9, 1.6, 0.5);
  }

  /**
   * Every frame. `mine`: this page's own ship (its key), or null. → what its balls and the others' did:
   * [{ what: 'struck' (a ball in one's own hull: `by`), 'hit' (one's own ball in the hull of ship `key`) , x, y, z }]
   */
  update(dt, mine = null) {
    const world = this.world, time = world.engine.time, out = [], own = mine ? this.ships.get(mine) : null;
    // the balls: each flies on; into a hull, or into the sea
    let n = 0;
    const m4 = this._m4 ||= new THREE.Matrix4();
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i], afloat = fly(b, dt);
      let gone = !afloat;
      if (afloat && b.t > 0.12) {
        // (a page says what strikes its own ship; of its own balls, what they strike of the fleet — and it sees them strike the others')
        if (own && !b.mine && own.down < 0 && strikes(b, dt, own.x, own.z, own.heading)) { out.push({ what: 'struck', by: b.by, x: b.x, y: b.y, z: b.z }); gone = true; }
        else for (const s of this.ships.values()) {
          if (s === own || s.down >= 0 || s.berthed || !strikes(b, dt, s.x, s.z, s.heading)) continue;
          if (b.mine) out.push({ what: 'hit', key: s.key, x: b.x, y: b.y, z: b.z });
          gone = true;
          break;
        }
        if (gone) this.splinters(b.x, b.y, b.z);
      }
      if (!afloat) {
        // white water where it falls
        world.ripples?.splash(time, b.x, 0, b.z, 1.4);
        for (let k = 0; k < 7; k++) world.sparks?._spawn({ x: b.x + rnd(-0.3, 0.3), y: 0.1, z: b.z + rnd(-0.3, 0.3), vx: rnd(-1.2, 1.2), vy: rnd(4, 9), vz: rnd(-1.2, 1.2), life: rnd(0.5, 0.9), r: 0.9, g: 0.97, b: 1, glow: 0.9, size: rnd(0.25, 0.5), grav: 14 });
        const cam = world.engine.camera.position;
        if (Math.hypot(b.x - cam.x, b.z - cam.z) < 90 && Math.random() < 0.5) this.play('splash', { volume: 0.35, rate: rnd(0.7, 0.9) });
      }
      if (gone) { this.balls[i] = this.balls[this.balls.length - 1]; this.balls.pop(); continue; }
      if (n < BALLS) { m4.makeTranslation(b.x, b.y, b.z); this.ballMesh.setMatrixAt(n++, m4); }
    }
    this.ballMesh.count = n;
    if (n) this.ballMesh.instanceMatrix.needsUpdate = true;
    // the ships
    for (const s of this.ships.values()) {
      if (s.down >= 0) s.down += dt;
      this._place(s, time);
      // its wake, and the water at its bow
      const speed = Math.abs(s.v);
      if (speed > 0.8 && s.down < 0 && (s.wake -= dt) <= 0) {
        s.wake = 0.42 - 0.02 * speed;
        const sn = Math.sin(s.heading), cs = Math.cos(s.heading);
        world.ripples?.spawn(time, s.x - sn * 12, 0, s.z - cs * 12, 2.6 + speed * 0.3, 2.2, 0.45 + speed * 0.03);
        world.ripples?.spawn(time, s.x + sn * 12.5, 0, s.z + cs * 12.5, 1.6 + speed * 0.2, 1.3, 0.5);
      }
    }
    return out;
  }
  /** Where a ship is drawn: riding the swell, heeling, down by the stern as it sinks. */
  _place(s, time) {
    const g = s.group, sunk = s.down >= 0 ? Math.min(1, s.down / SHIP.sink) : 0, e = sunk * sunk;
    g.position.set(s.x, Math.sin(time * 0.9 + s.phase) * 0.14 - e * (GALLEON.poop[2] + 5.5), s.z);
    g.rotation.set(Math.sin(time * 0.7 + s.phase * 1.7) * 0.012 - sunk * 0.42, s.heading, s.heel + Math.sin(time * 1.1 + s.phase) * 0.022 + sunk * 0.3, 'YXZ');
    g.visible = sunk < 1;
  }

  /** Wood flies where a ball strikes a hull. */
  splinters(x, y, z) {
    const world = this.world, cam = world.engine.camera.position;
    for (let k = 0; k < 9; k++) world.sparks?._spawn({ x, y, z, vx: rnd(-4, 4), vy: rnd(1, 6), vz: rnd(-4, 4), life: rnd(0.5, 1), r: 0.62, g: 0.42, b: 0.22, glow: 0.7, size: rnd(0.15, 0.32), grav: 12 });
    for (let k = 0; k < 3; k++) world.sparks?._spawn({ x, y, z, vx: rnd(-1, 1), vy: rnd(0.5, 1.5), vz: rnd(-1, 1), life: rnd(0.8, 1.4), r: 0.5, g: 0.5, b: 0.5, glow: 0.4, size: rnd(0.7, 1.2), drag: 1.5 });
    this.play('whack', { volume: Math.max(0.1, 0.9 - Math.hypot(x - cam.x, z - cam.z) / 160), rate: rnd(0.55, 0.75) });
  }

  /** The marks on the sea: where the balls of that side would fall, the guns laid `up`. `ready`: 0 to 1 — the side is loaded at 1. null: none shown. */
  aim(s, side, up, ready = 1) {
    if (!s) { for (const m of this.marks) m.visible = false; return; }
    const [far] = fall(up), sn = Math.sin(s.heading), cs = Math.cos(s.heading), yaw = s.heading + (side * Math.PI) / 2;
    this.marks.forEach((m, k) => {
      const lz = -7.2 + k * 2.55, lx = side * (SHIP.beam / 2 + 0.5);
      m.visible = true;
      m.position.set(s.x + cs * lx + sn * lz + Math.sin(yaw) * far, 0.12, s.z - sn * lx + cs * lz + Math.cos(yaw) * far);
      m.material.opacity = ready >= 1 ? 0.9 : 0.3;
      m.material.color.setHex(ready >= 1 ? 0xffe08a : 0xff8a70);
    });
  }
}
