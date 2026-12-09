// The galleons, as they are drawn (rules.js says how they sail and fight; Galleon.js builds one): the ships at
// anchor out at sea, with a board for each at the far end of the pier; the reefs that stand out of their sea, and
// islands far beyond it; a ship wherever its captain's page —
// or the clock, for the two of the fleet — says it is, riding the swell, heeling as it turns, going down by the
// stern when it has nothing left; the balls of a broadside in the air, the smoke of the guns, the white water where
// a ball falls, the splinters where one strikes; and, for who lays the guns, the marks on the sea where the balls
// would fall.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { boulder } from '../../../props/Rocks.js';
import { staticCaster } from '../../../../render/Shadows.js';
import { PIER } from '../../../layout/layout.js';
import { V, gateArch } from '../gates.js';
import { canvasBoard } from '../Boards.js';
import { buildGalleon, GALLEON, LIVERIES, NEAR_SHIP } from './Galleon.js';
import { SHIP, BERTHS, BOARD_YAW, QUAY, QUAY_ROW, REEFS, SEA, broadside, fly, fall, strikes, inReef } from './rules.js';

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
    // ---- the quay, at the far end of the pier. An arch like every game's, across the way of who walks up: what
    // is asked for behind it is said on it…
    const Y = PIER.deckY, wood = parts.get('woodDark'), paint = parts.get('paint');
    gateArch(this.group, paint, QUAY.x, Y, QUAY.z, QUAY.yaw, 'THE GALLEONS', 'TAKE THE HELM OF A GREAT SHIP · ASK AT HER BOARD', { tone: [0.1, 0.2, 0.5], ink: '#0e1630', width: 4.2, height: 3.7 });
    this.gate = { x: QUAY.x, y: Y, z: QUAY.z, yaw: QUAY.yaw };
    // …a board for each ship by the rail, from where one sees them at anchor: her name, in her colours, and what
    // one does there…
    const css = (c) => `rgb(${c.map((v) => Math.round(Math.min(1, v) * 255)).join()})`;
    BERTHS.forEach((b) => {
      const L = LIVERIES[b.k], [x, z] = b.quay, rx = Math.cos(BOARD_YAW), rz = -Math.sin(BOARD_YAW);
      // (narrow and tall: four of them in seven metres — her name on two lines)
      const wide = QUAY_ROW.wide, words = L.name.toUpperCase().replace(/^THE /, '').split(' ');
      for (const side of [-1, 1]) wood.tint(0.9, 0.85, 0.8, 1).cylinder(x + rx * side * (wide / 2 - 0.07), Y - 0.4, z + rz * side * (wide / 2 - 0.07), 0.06, 0.05, 2.75, 6);
      const board = canvasBoard(384, 300, (ctx, w, h) => {
        ctx.fillStyle = '#0e1630'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = css(L.hull); ctx.fillRect(0, 0, w, 30); ctx.fillStyle = css(L.trim); ctx.fillRect(0, 30, w, 8);
        ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 7; ctx.strokeRect(6, 6, w - 12, h - 12);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#f2c14e'; ctx.font = "600 26px Georgia, 'Times New Roman', serif"; ctx.fillText('THE', w / 2, 66);
        ctx.fillStyle = '#f6e7b8'; ctx.font = "700 62px Georgia, 'Times New Roman', serif";
        words.forEach((word, i) => ctx.fillText(word, w / 2, 118 + i * 62, w * 0.86));
        ctx.fillStyle = '#f2c14e'; ctx.font = '700 25px system-ui, sans-serif'; ctx.fillText('TAKE HER HELM HERE', w / 2, 258, w * 0.86);
      }, wide, wide * (300 / 384), { both: true });
      board.mesh.position.set(x, Y + 1.72, z); board.mesh.rotation.y = BOARD_YAW; board.mesh.name = 'galleons-board';
      this.group.add(board.mesh);
    });
    // …and a mast behind the middle of the row — it stands in the sea, just beyond the rail —, a long pennant at
    // its head: the place is seen from the deck, over the boards, and from the beach
    {
      const [mx, mz] = QUAY.mast, top = Y + 14, ux = Math.sin(QUAY.yaw), uz = Math.cos(QUAY.yaw);
      wood.tint(0.82, 0.74, 0.62, 1).cylinder(mx, -9, mz, 0.2, 0.08, top + 9, 8);
      paint.tint(1.5, 1.05, 0.2, 1).place(mx, top, mz).lathe([[0.001, 0.3], [0.12, 0.25], [0.17, 0.13], [0.12, 0.02], [0.001, 0]], 8).pop();
      wood.tint(0.82, 0.74, 0.62, 1).rod(V(mx - ux * 1.9, Y + 9.6, mz - uz * 1.9), V(mx + ux * 1.9, Y + 9.6, mz + uz * 1.9), 0.05, 6); // (a yard, as on a ship's mast)
      // (the pennant streams back along the pier, towards the beach: two colours, a forked tail — drawn on both
      // of its faces)
      const at = (d, h) => V(mx - ux * d * 1.4, top - 0.35 - h * 1.5, mz - uz * d * 1.4);
      const red = [at(0, 0), at(3.4, 0.25), at(3.4, 0.65), at(0, 0.9)], tails = [[at(3.4, 0.25), at(5.2, 0.1), at(3.4, 0.45)], [at(3.4, 0.45), at(5.2, 0.8), at(3.4, 0.65)]];
      paint.tint(0.86, 0.1, 0.1, 1).quad(...red).quad(...red.slice().reverse());
      paint.tint(1.25, 1.1, 0.8, 1);
      for (const t of tails) paint.tri(...t).tri(...t.slice().reverse());
    }
    this.group.add(parts.toMeshes(world.materials, { name: 'galleons-quay', layers: staticCaster(world.engine.tier) }));
    this._sea();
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

  /**
   * What stands in their sea, and beyond it. The reefs (REEFS in rules.js): a stack of rock each, with smaller
   * rocks round it, as wide and as high as the rules have it — a hull goes round it, a ball stops in it —, and a
   * beacon on top. And three islands far off to the east, beyond where anybody sails: rock, a green back — they
   * are scenery, to give that horizon something to sail towards.
   */
  _sea() {
    const world = this.world, parts = new Parts(), rock = parts.get('rock'), green = parts.get('matte'), wood = parts.get('woodWet'), lamp = parts.get('glow');
    const lumps = [boulder(11), boulder(47), boulder(83)], rnd = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    const lump = (b, k, x, y, z, sx, sy, sz, yaw, c) => b.add(lumps[k % 3], new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(sx, sy, sz)), c);
    REEFS.forEach(([x, z, r, h], i) => {
      // (a lump of the game's own rocks is about 0.6 high and 0.8 wide: the middle one is as high as the reef, the others lean on it)
      lump(rock, i, x, -h * 0.25, z, r * 0.62, h * 2.05, r * 0.55, rnd(i) * 6, [0.86, 0.84, 0.8, 1]);
      const n = 6 + (i % 2);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + rnd(i * 7 + k) * 0.7, d = r * (0.42 + 0.3 * rnd(i * 13 + k)), s = r * (0.22 + 0.16 * rnd(i * 5 + k * 3)), tall = h * (0.5 + 0.7 * rnd(i * 3 + k * 11));
        lump(rock, i + k + 1, x + Math.cos(a) * d, -tall * 0.3, z + Math.sin(a) * d, s, tall * 1.6, s * (0.8 + 0.4 * rnd(k + i)), rnd(k * 9 + i) * 6, [0.8 + 0.12 * rnd(k), 0.78 + 0.12 * rnd(k), 0.74 + 0.1 * rnd(k), 1]);
      }
      // the beacon: a post on the rock, a light at its head
      wood.tint(0.8, 0.72, 0.6, 1).cylinder(x, h * 0.9, z, 0.14, 0.1, 2.6, 6);
      lamp.tint(1, 0.62, 0.25, 1).cylinder(x, h * 0.9 + 2.6, z, 0.2, 0.26, 0.45, 6);
      wood.tint(0.5, 0.42, 0.32, 1).cylinder(x, h * 0.9 + 3.05, z, 0.34, 0.03, 0.3, 6);
    });
    // the islands, far beyond the edge of their sea: [x, z, how wide, how high] — a strand, rocks round a green
    // back, a bare summit
    const far = SEA.x[1], sand = parts.get('paint');
    [[far + 190, -170, 78, 40], [far + 320, 210, 120, 58], [far + 160, 470, 64, 32]].forEach(([x, z, r, h], i) => {
      lump(sand, i, x, -1.2, z, r * 1.12, 4.2, r * 0.92, rnd(i + 30) * 6, [0.9, 0.8, 0.56, 1]);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + rnd(i * 9 + k) * 0.8, d = r * (0.45 + 0.25 * rnd(i * 5 + k)), w = r * (0.3 + 0.2 * rnd(i * 3 + k * 7)), tall = h * (0.35 + 0.45 * rnd(i * 11 + k));
        lump(rock, i + k, x + Math.cos(a) * d, -tall * 0.2, z + Math.sin(a) * d * 0.8, w, tall * 1.6, w * 0.85, rnd(k + i * 17) * 6, [0.76 + 0.08 * rnd(k), 0.72 + 0.08 * rnd(k), 0.66 + 0.08 * rnd(k), 1]);
      }
      // (its green back: low lumps that lie over the rocks; its summit, bare)
      lump(green, i + 1, x, h * 0.12, z, r * 0.74, h * 0.9, r * 0.58, rnd(i + 70) * 6, [0.11, 0.3, 0.08, 1]);
      lump(green, i, x + r * 0.34, h * 0.08, z - r * 0.2, r * 0.46, h * 0.7, r * 0.4, rnd(i + 80) * 6, [0.14, 0.34, 0.1, 1]);
      lump(green, i + 2, x - r * 0.36, h * 0.06, z + r * 0.18, r * 0.42, h * 0.62, r * 0.36, rnd(i + 90) * 6, [0.09, 0.27, 0.09, 1]);
      lump(rock, i + 2, x - r * 0.06, h * 0.35, z + r * 0.04, r * 0.3, h * 1.15, r * 0.26, rnd(i + 60) * 6, [0.8, 0.77, 0.72, 1]);
    });
    const group = parts.toMeshes(world.materials, { name: 'galleons-sea', layers: staticCaster(world.engine.tier) });
    this.group.add(group);
    this.reefs = group;
  }

  /** A ship of that livery (0 to 5), at (x, z, heading): drawn from now on, under `key`. */
  add(key, livery, x, z, heading) {
    let s = this.ships.get(key);
    if (s) return s;
    const model = (this.models[livery] ||= buildGalleon(this.world, LIVERIES[livery])), group = model.clone();
    this.group.add(group);
    // (her meshes: those of the ship seen from near, those of the ship seen from afar — Galleon.js)
    const afar = group.children.filter((m) => m.name.includes('-far:')), near = group.children.filter((m) => !m.name.includes('-far:'));
    s = { key, group, near, afar, far: false, livery, name: LIVERIES[livery].name, x, z, heading, v: 0, heel: 0, hull: 1, down: -1, wake: 0, phase: Math.random() * 6 };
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
        // (…or into the rock of a reef: it goes no further — who lies behind is sheltered)
        else if (inReef(b, dt)) { gone = true; this.dust(b.x, b.y, b.z); }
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
  /** Where a point of a ship's own frame is in the world, as she is drawn now — the swell, her heel and all. → a vector (`out`, or one of its own) */
  where(s, x, y, z, out = (this._w ||= new THREE.Vector3())) {
    s.group.updateMatrix();
    return out.set(x, y, z).applyMatrix4(s.group.matrix);
  }
  /** Where a ship is drawn: riding the swell, heeling, down by the stern as it sinks. */
  _place(s, time) {
    const g = s.group, sunk = s.down >= 0 ? Math.min(1, s.down / SHIP.sink) : 0, e = sunk * sunk;
    g.position.set(s.x, Math.sin(time * 0.9 + s.phase) * 0.14 - e * (GALLEON.poop[2] + 5.5), s.z);
    g.rotation.set(Math.sin(time * 0.7 + s.phase * 1.7) * 0.012 - sunk * 0.42, s.heading, s.heel + Math.sin(time * 1.1 + s.phase) * 0.022 + sunk * 0.3, 'YXZ');
    g.visible = sunk < 1;
    // from afar: two meshes for her instead of ten
    const lens = this.world.engine.camera.position, far = Math.hypot(lens.x - s.x, lens.z - s.z) > NEAR_SHIP[s.far ? 1 : 0];
    if (far !== s.far) { s.far = far; for (const m of s.near) m.visible = !far; for (const m of s.afar) m.visible = far; }
  }

  /** Wood flies where a ball strikes a hull. */
  splinters(x, y, z) {
    const world = this.world, cam = world.engine.camera.position;
    for (let k = 0; k < 9; k++) world.sparks?._spawn({ x, y, z, vx: rnd(-4, 4), vy: rnd(1, 6), vz: rnd(-4, 4), life: rnd(0.5, 1), r: 0.62, g: 0.42, b: 0.22, glow: 0.7, size: rnd(0.15, 0.32), grav: 12 });
    for (let k = 0; k < 3; k++) world.sparks?._spawn({ x, y, z, vx: rnd(-1, 1), vy: rnd(0.5, 1.5), vz: rnd(-1, 1), life: rnd(0.8, 1.4), r: 0.5, g: 0.5, b: 0.5, glow: 0.4, size: rnd(0.7, 1.2), drag: 1.5 });
    this.play('whack', { volume: Math.max(0.1, 0.9 - Math.hypot(x - cam.x, z - cam.z) / 160), rate: rnd(0.55, 0.75) });
  }

  /** Stone flies where a ball strikes a reef. */
  dust(x, y, z) {
    const world = this.world, cam = world.engine.camera.position;
    for (let k = 0; k < 7; k++) world.sparks?._spawn({ x, y, z, vx: rnd(-3, 3), vy: rnd(1, 5), vz: rnd(-3, 3), life: rnd(0.5, 1), r: 0.62, g: 0.6, b: 0.56, glow: 0.7, size: rnd(0.15, 0.35), grav: 12 });
    for (let k = 0; k < 3; k++) world.sparks?._spawn({ x, y, z, vx: rnd(-1, 1), vy: rnd(0.5, 1.5), vz: rnd(-1, 1), life: rnd(0.9, 1.5), r: 0.7, g: 0.68, b: 0.64, glow: 0.5, size: rnd(0.8, 1.4), drag: 1.5 });
    this.play('whack', { volume: Math.max(0.08, 0.7 - Math.hypot(x - cam.x, z - cam.z) / 160), rate: rnd(0.9, 1.1) });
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
