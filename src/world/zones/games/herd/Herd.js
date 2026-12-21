// The Rusty Herd, as it is seen and played: an arch on the west meadow where one asks, and — far out west, where
// nothing of the fair is — a canyon of red rock that never ends, a herd of machines that were beasts of burden
// thundering down it. One rides one of them, the camera behind and above. Everything is where the rules say
// (./rules.js) at the time everybody shares: only the stretch of canyon in sight is drawn — slices of floor and of
// wall, each kind of thing one mesh with a copy for each —, and nothing at all while nobody here plays.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { staticCaster } from '../../../../render/Shadows.js';
import { ANIM } from '../../../../player/Character.js';
import { V, clamp, worldClock, nextStart, STARTS, gateArch, stakeSign } from '../gates.js';
import { HERD, KINDS, middleAt, halfAt, rocksBetween, beastOf, herdBetween, startRun, stepRun, placeOfBeast, botInput } from './rules.js';

const SLICE = 8, BACK = 5, SLICES = 40; // m: a slice of canyon; how many are drawn behind the rider, and in all
const WALL = 24; // m: how high the walls stand over the bed
// What a beast looks like, by kind (as KINDS): where one sits (m over the bed), its hips ([x, y, z] from its middle,
// one a leg), how long a stride is (m), and the paint of its body.
const LOOK = [
  { seat: 1.66, hips: [[-0.45, 0.78, -0.85], [0.45, 0.78, -0.85], [-0.45, 0.78, 0.85], [0.45, 0.78, 0.85]], stride: 2.6 },
  { seat: 2.34, hips: [[-0.3, 1.72, 0.05], [0.3, 1.72, 0.05]], stride: 3.4 },
  { seat: 1.2, hips: [[-0.42, 0.52, -0.7], [0.42, 0.52, -0.7], [-0.42, 0.52, 0.7], [0.42, 0.52, 0.7]], stride: 1.9 },
  { seat: 3.1, hips: [[-0.8, 1.45, -1.3], [0.8, 1.45, -1.3], [-0.8, 1.45, 1.3], [0.8, 1.45, 1.3]], stride: 4.2 },
];
const SAYS = { ox: 'A plough ox: steady, and patient.', strider: 'A strider: fast and quick on its feet — and soon fed up.', boar: 'A drill boar: low, and nervous.', mammoth: 'A crane mammoth: slow, patient — and it goes straight through the rocks.' };
const WORDS = { crash: 'Straight into a rock', trampled: 'Under the herd' };
const hash = (a, b) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; };

export class Herd {
  constructor(world) {
    this.world = world;
    this.data = world.data;
    this.group = new THREE.Group();
    this.group.name = 'herd';
    this.session = null;
    this.best = 0;
    /** The clock everybody shares (ms): the starts are counted on it, and the herd runs by it. */
    this.clock = worldClock;
  }

  build() {
    const world = this.world, mats = world.materials, L = HERD, g = L.gate, gy = this.data.heightAt(g.x, g.z);
    this.gate = { x: g.x, y: gy, z: g.z, yaw: g.yaw };
    // ---- on the meadow: the arch, and a word about where it leads
    {
      const parts = new Parts(), paint = parts.get('paint'), wood = parts.get('woodDark');
      gateArch(this.group, paint, g.x, gy, g.z, g.yaw, L.name.toUpperCase(), 'ride the herd down the canyon · leap from back to back', { tone: [0.78, 0.3, 0.14] });
      const rx = -Math.cos(g.yaw), rz = Math.sin(g.yaw), sx = g.x + rx * 2.6, sz = g.z + rz * 2.6;
      stakeSign(this.group, wood, sx, this.data.heightAt(sx, sz), sz, g.yaw, 'WAY OUT WEST');
      // (a pair of horns over the board of the arch)
      for (const s of [-1, 1]) paint.tint(1.3, 1.2, 1.0, 1).rod(V(g.x + rx * s * 0.2, gy + 3.5, g.z + rz * s * 0.2), V(g.x + rx * s * 1.0, gy + 4.05, g.z + rz * s * 1.0), 0.07, 6).rod(V(g.x + rx * s * 1.0, gy + 4.05, g.z + rz * s * 1.0), V(g.x + rx * s * 1.25, gy + 4.5, g.z + rz * s * 1.25), 0.045, 6);
      this.group.add(parts.toMeshes(mats, { name: 'herd-gate', layers: staticCaster(world.engine.tier) }));
      for (const s of [-1, 1]) world.collision.addCircle(g.x + rx * s * 1.7, g.z + rz * s * 1.7, 0.22);
      world.scatter?.keepClear?.(g.x, g.z, 3.2);
    }
    // ---- the canyon — hidden until somebody here plays
    const stage = (this.stage = new THREE.Group());
    stage.name = 'herd-stage';
    stage.visible = false;
    const pool = (build, n, tones = false) => {
      const parts = new Parts();
      build(parts.get('paint'));
      const mesh = new THREE.InstancedMesh(parts.get('paint').build(), mats.paint, n);
      mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (tones) { mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      stage.add(mesh);
      return mesh;
    };
    // a slice of the bed: a unit of sand, stretched from wall to wall (a copy is given its tone: the bands go by)
    this.bed = pool((p) => { p.tint(1, 1, 1, 1).box(-0.5, -1, -0.5, 0.5, 0, 0.5); }, SLICES, true);
    // a slice of wall, its foot on the bed and its face at x = 0, the rock behind it (x > 0): three beds of rock, each set back
    const wall = (jut) => pool((p) => {
      const h = SLICE / 2 + 0.9;
      p.tint(0.6, 0.29, 0.19, 1).box(0, -2, -h, 6, 9, h);
      p.tint(0.73, 0.39, 0.23, 1).box(0.7, 9, -h, 6, 16.5, h);
      p.tint(0.84, 0.51, 0.31, 1).box(1.6, 16.5, -h, 6, WALL, h);
      p.tint(0.5, 0.24, 0.16, 1).box(0, 8.6, -h, 0.75, 9, h).box(0.7, 16.1, -h, 1.65, 16.5, h); // (the shade under each ledge)
      for (const [x0, y0, z0, x1, y1, z1] of jut) p.tint(0.66, 0.33, 0.21, 1).box(x0, y0, z0, x1, y1, z1);
    }, SLICES, true);
    this.walls = [
      wall([[-0.5, 0, -2.6, 0.3, 4.2, -0.4], [-0.25, 4.2, -2.2, 0.3, 6.4, -0.9], [-0.3, 0, 1.2, 0.3, 2.1, 3.4]]),
      wall([[-0.6, 0, 0.6, 0.3, 5.6, 2.8], [-0.3, 0, -3.6, 0.3, 1.5, -1.6], [0.4, 9, -1.4, 1.0, 12.5, 0.8]]),
    ];
    // a rock in the way: a pillar the wind has worn (a unit wide: a copy is as big as its rock)
    this.rocks = pool((p) => {
      p.tint(0.58, 0.28, 0.18, 1).place(0, 0, 0).lathe([[1.05, 0], [1.0, 0.6], [0.8, 1.3], [0.86, 2.0], [0.62, 2.9], [0.7, 3.6], [0.4, 4.3], [0.001, 4.6]], 9).pop();
      p.tint(0.76, 0.42, 0.25, 1).place(0, 1.3, 0).lathe([[0.83, 0], [0.9, 0.35], [0.88, 0.7]], 9).pop();
    }, 24);
    // (the rubble a mammoth leaves of one)
    this.rubble = pool((p) => { for (let k = 0; k < 7; k++) { const a = k * 0.9; p.tint(0.6, 0.3, 0.19, 1).place(Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7, a).box(-0.3, 0, -0.25, 0.3, 0.3 + 0.1 * (k % 3), 0.25).pop(); } }, 12);
    // ---- the beasts (each drawn running north: its head at -z), and a leg of each
    const wheelEye = (p, x, y, z) => p.tint(2.2, 1.6, 0.4, 1).box(x - 0.07, y - 0.07, z - 0.02, x + 0.07, y + 0.07, z + 0.02);
    this.bodies = [
      pool((p) => { // the plough ox
        p.tint(0.66, 0.37, 0.2, 1).box(-0.65, 0.78, -1.2, 0.65, 1.55, 1.25);
        p.tint(0.5, 0.52, 0.56, 1).box(-0.7, 1.55, -0.85, 0.7, 1.64, 0.95);
        p.tint(0.58, 0.31, 0.17, 1).box(-0.42, 0.95, -1.95, 0.42, 1.52, -1.2);
        p.tint(0.24, 0.2, 0.18, 1).box(-0.3, 0.98, -2.02, 0.3, 1.2, -1.95);
        for (const s of [-1, 1]) { p.tint(1.25, 1.15, 0.95, 1).rod(V(s * 0.4, 1.46, -1.6), V(s * 0.86, 1.72, -1.72), 0.07, 6).rod(V(s * 0.86, 1.72, -1.72), V(s * 0.98, 2.02, -1.9), 0.045, 6); wheelEye(p, s * 0.26, 1.34, -1.96); }
        p.tint(0.2, 0.2, 0.22, 1).cylinder(0.36, 1.64, 0.9, 0.08, 0.1, 0.55, 6);
      }, 30),
      pool((p) => { // the strider: a body on two long legs, a long neck
        p.tint(0.25, 0.62, 0.62, 1).box(-0.42, 1.7, -0.75, 0.42, 2.3, 0.75);
        p.tint(1.2, 1.15, 1.0, 1).box(-0.46, 2.3, -0.5, 0.46, 2.36, 0.6);
        p.tint(0.2, 0.5, 0.5, 1).rod(V(0, 2.15, -0.65), V(0, 3.15, -1.25), 0.11, 6);
        p.tint(0.22, 0.56, 0.56, 1).box(-0.17, 3.05, -1.62, 0.17, 3.36, -1.12);
        p.tint(1.3, 0.8, 0.15, 1).box(-0.08, 3.1, -1.92, 0.08, 3.22, -1.62);
        for (const s of [-1, 1]) wheelEye(p, s * 0.18, 3.26, -1.4);
        for (let k = -1; k <= 1; k++) p.tint(1.2, 1.15, 1.0, 1).tri(V(k * 0.22, 2.15, 0.75), V(k * 0.5, 2.75, 1.5), V(k * 0.22 + 0.12, 2.15, 0.75)).tri(V(k * 0.22 + 0.12, 2.15, 0.75), V(k * 0.5, 2.75, 1.5), V(k * 0.22, 2.15, 0.75));
      }, 30),
      pool((p) => { // the drill boar: low, a drill for a snout
        p.tint(0.5, 0.16, 0.14, 1).box(-0.6, 0.5, -0.95, 0.6, 1.14, 1.1);
        p.tint(0.36, 0.38, 0.42, 1).box(-0.64, 1.14, -0.6, 0.64, 1.2, 0.8);
        p.tint(0.42, 0.14, 0.12, 1).box(-0.42, 0.56, -1.4, 0.42, 1.06, -0.95);
        const tip = V(0, 0.8, -2.15);
        for (let k = 0; k < 6; k++) { const a0 = (k / 6) * 6.283, a1 = ((k + 1) / 6) * 6.283, q0 = V(Math.cos(a0) * 0.3, 0.8 + Math.sin(a0) * 0.3, -1.4), q1 = V(Math.cos(a1) * 0.3, 0.8 + Math.sin(a1) * 0.3, -1.4); p.tint(...(k % 2 ? [0.7, 0.72, 0.76] : [0.46, 0.48, 0.52]), 1).tri(q0, tip, q1).tri(q1, tip, q0); }
        for (const s of [-1, 1]) { wheelEye(p, s * 0.3, 0.98, -1.41); p.tint(1.25, 1.15, 0.95, 1).rod(V(s * 0.36, 0.66, -1.38), V(s * 0.56, 0.92, -1.6), 0.05, 5); }
        for (let z = -0.4; z < 0.9; z += 0.42) p.tint(0.24, 0.2, 0.18, 1).tri(V(-0.1, 1.2, z), V(0, 1.5, z + 0.16), V(0.1, 1.2, z)).tri(V(0.1, 1.2, z), V(0, 1.5, z + 0.16), V(-0.1, 1.2, z));
      }, 30),
      pool((p) => { // the crane mammoth: a machine of a building site, on four legs
        p.tint(1.2, 0.86, 0.12, 1).box(-1.2, 1.45, -2.0, 1.2, 3.0, 2.0);
        for (let z = -2.0, k = 0; z < 1.99; z += 0.8, k++) p.tint(...(k % 2 ? [0.08, 0.08, 0.09] : [1.25, 0.95, 0.1]), 1).box(-1.22, 1.45, z, 1.22, 1.7, Math.min(2.0, z + 0.8));
        p.tint(0.3, 0.32, 0.36, 1).box(-1.26, 3.0, -1.4, 1.26, 3.1, 1.6);
        p.tint(1.1, 0.78, 0.1, 1).box(-0.8, 1.9, -3.0, 0.8, 3.1, -2.0);
        p.tint(0.1, 0.14, 0.2, 1).box(-0.6, 2.5, -3.03, 0.6, 2.95, -3.0);
        p.tint(0.3, 0.32, 0.36, 1).rod(V(0, 2.1, -2.95), V(0, 1.3, -3.9), 0.2, 7).rod(V(0, 1.3, -3.9), V(0, 0.5, -4.0), 0.15, 7);
        for (const s of [-1, 1]) { p.tint(1.3, 1.25, 1.1, 1).rod(V(s * 0.6, 2.0, -2.95), V(s * 0.9, 1.5, -3.9), 0.1, 6).rod(V(s * 0.9, 1.5, -3.9), V(s * 0.8, 1.75, -4.5), 0.06, 6); wheelEye(p, s * 0.5, 2.3, -3.02); }
        p.tint(0.2, 0.2, 0.22, 1).cylinder(0.8, 3.1, 1.2, 0.12, 0.16, 0.9, 6);
      }, 14),
    ];
    const leg = (w, len, tone) => pool((p) => { p.tint(...tone, 1).box(-w, -len, -w, w, 0.1, w); p.tint(0.14, 0.14, 0.16, 1).box(-w * 1.25, -len, -w * 1.5, w * 1.25, -len + 0.16, w * 1.25); }, 124);
    this.legs = [leg(0.15, 0.78, [0.5, 0.28, 0.16]), leg(0.09, 1.72, [0.2, 0.5, 0.5]), leg(0.14, 0.52, [0.38, 0.13, 0.11]), leg(0.3, 1.45, [0.95, 0.68, 0.1])];
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(1, 1, 1); this._p = new THREE.Vector3(); this._place = {}; this._rocks = [];
    this.group.add(stage);
    this.group.updateMatrixWorld(true);
    world.scene.add(this.group);
    return this;
  }

  setBest(m) { this.best = m || 0; }
  near(x, z) { return (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < 3.2 * 3.2; }
  /** The start one who asks now would leave with: { n, name, at (ms), wait (s) }. */
  nextStart() { return nextStart(this.clock(), HERD.every, STARTS); }

  /**
   * Puts the canyon and the herd where the run `st` has them. `others`: the riders who share the run, as their own
   * pages say them — [{ x, y, z (where their robot is shown), kind (-1: in the air), beast }]: a beast is drawn
   * under each, and the herd's own copy of it left out.
   */
  _draw(st, others = []) {
    const L = HERD, c = st.canyon, m = this._m, e = this._e, q = this._q, sc = this._s, v = this._p, t = st.clock;
    const put = (mesh, i, x, y, z, yaw = 0, pitch = 0, sx = 1, sy = 1, sz = 1) => { if (i >= mesh.instanceMatrix.count) return false; m.compose(v.set(x, y, z), q.setFromEuler(e.set(pitch, yaw, 0, 'YXZ')), sc.set(sx, sy, sz)); mesh.setMatrixAt(i, m); return true; };
    // ---- the canyon: slices of bed and of wall, from a little behind the rider to far ahead
    const first = Math.floor(st.s / SLICE) - BACK;
    let nw = [0, 0];
    for (let k = 0; k < SLICES; k++) {
      const n = first + k, s = (n + 0.5) * SLICE, mid = middleAt(c, s), half = halfAt(c, s), x = L.at.x + mid, z = L.at.z - s, bend = Math.atan2(middleAt(c, s + SLICE / 2) - middleAt(c, s - SLICE / 2), SLICE);
      // (the canyon runs north: where its middle goes east as it goes on, a slice is turned that way)
      put(this.bed, k, x, L.floor, z, -bend, 0, 2 * half + 14, 1, SLICE + 2.4);
      const tone = 0.92 + 0.1 * (((n % 2) + 2) % 2) + 0.05 * hash(n, 3);
      this.bed.instanceColor.setXYZ(k, 0.88 * tone, 0.68 * tone, 0.43 * tone);
      for (const side of [-1, 1]) {
        const w = hash(n, side + 7) < 0.5 ? 0 : 1, i = nw[w]++, shade = 0.86 + 0.28 * hash(n, side + 11);
        put(this.walls[w], i, x + side * (half + 0.2), L.floor, z, -bend + (side > 0 ? 0 : Math.PI), 0, 1, 0.9 + 0.25 * hash(n, side + 5), 1);
        this.walls[w].instanceColor.setXYZ(i, shade, shade, shade);
      }
    }
    const flush = (mesh, count) => { mesh.count = count; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
    flush(this.bed, SLICES); flush(this.walls[0], nw[0]); flush(this.walls[1], nw[1]);
    // ---- the rocks (and what is left of those a mammoth went through)
    let nr = 0, nb = 0;
    for (const rock of rocksBetween(c, st.s - 40, st.s + 270, this._rocks)) {
      const x = L.at.x + middleAt(c, rock.s) + rock.l, z = L.at.z - rock.s;
      if (st.smashed.has(rock.i)) { if (put(this.rubble, nb, x, L.floor, z, rock.i, 0, rock.r, 1, rock.r)) nb++; } else if (put(this.rocks, nr, x, L.floor, z, rock.i * 1.7, 0, rock.r, 0.8 + 0.5 * hash(rock.i, 2), rock.r)) nr++;
    }
    flush(this.rocks, nr); flush(this.rubble, nb);
    // ---- the herd: every beast in sight, its legs at the gallop — the one ridden under its rider
    const nbody = [0, 0, 0, 0], nleg = [0, 0, 0, 0], taken = new Set(others.map((o) => o.beast));
    const beast = (kind, x, z, yaw, along, wild) => {
      const K = LOOK[kind], phase = (along / K.stride) * Math.PI * 2, bob = 0.07 * Math.abs(Math.sin(phase)), pitch = wild ? 0.22 * Math.sin(t * 13) : 0.035 * Math.sin(phase);
      if (!put(this.bodies[kind], nbody[kind], x, L.floor + bob, z, yaw, pitch)) return;
      nbody[kind]++;
      K.hips.forEach(([hx, hy, hz], j) => {
        // (opposite corners swing together; a leg swings about its hip, across the way it runs)
        const swing = 0.75 * Math.sin(phase + (j % 2 ? Math.PI : 0) + (j > 1 ? Math.PI : 0)), cy = Math.cos(yaw), sy = Math.sin(yaw);
        if (put(this.legs[kind], nleg[kind], x + hx * cy + hz * sy, L.floor + hy + bob, z - hx * sy + hz * cy, yaw, swing)) nleg[kind]++;
      });
    };
    const [a, b] = herdBetween(c, st.s - 45, st.s + 270, t), seen = new Set();
    const one = (i) => {
      if (seen.has(i) || taken.has(i)) return;
      seen.add(i);
      const p = placeOfBeast(st, i, this._place);
      if (p.s < st.s - 45 || p.s > st.s + 270) return;
      const mine = st.mode === 'ride' && st.on === i, x = L.at.x + middleAt(c, p.s) + p.l, bend = Math.atan2(middleAt(c, p.s + 2) - middleAt(c, p.s - 2), 4);
      beast(beastOf(c, i).kind, x, L.at.z - p.s, -bend - (mine ? clamp(this._lean || 0, -1, 1) * 0.25 : 0), p.s, mine && st.mood >= 1);
    };
    for (let i = a; i <= b; i++) one(i);
    for (const i of st.left.keys()) one(i); // (those one rode and left: they are where one left them, not where the herd would have them)
    if (st.mode !== 'ride') { /* (in the air, or out: no beast under one) */ }
    for (const o of others) if (o.kind >= 0 && o.kind < LOOK.length) beast(o.kind, o.x, o.z, 0, -o.z, false);
    this.bodies.forEach((mesh, k) => flush(mesh, nbody[k]));
    this.legs.forEach((mesh, k) => flush(mesh, nleg[k]));
  }

  update() {
    const s = this.session;
    this.stage.visible = !!s;
    if (s) this._draw(s.state, s.others());
  }

  /**
   * A run is asked for: the player is put on the back of the first ox, at the mouth of the canyon, and waits there
   * with the herd until the next start leaves. `io`: { play, note, mates }. Returns the session — the driver of the
   * player (see src/extras/plug.js): step, camera, line, over (`score`: the metres ridden), ended, drop, close, auto.
   */
  open(player, io) {
    const L = HERD, start = this.nextStart(), events = [], input = { x: 0, jump: false }, back = this.gate;
    const st = startRun(start.n, Math.max(0, (start.at - this.clock()) / 1000)), c = st.canyon;
    const S = { gone: false, last: 9, after: 0, acc: 0, met: new Set(['ox']), cam: V(0, 0, 0), look: V(0, 0, 0), set: false, fov: 62 };
    const session = {
      game: this, over: false, ended: false, score: 0, line: '', start, riding: false, anim: ANIM.sit, state: st, auto: false,
      // (what the others are told: still riding or out, how far, the kind of beast one is on — 0 in the air — and which)
      tell: () => [st.over ? 0 : 1, Math.floor(st.s), st.mode === 'ride' ? beastOf(c, st.on).kind + 1 : 0, st.mode === 'ride' ? st.on : -1],
      /** The riders who share this run, as their pages say them (for the picture). */
      others: () => (io.mates?.() || []).filter((o) => o.d?.[0]).map((o) => { const kind = (o.d[2] | 0) - 1; return { x: o.peer.x, y: o.peer.y, z: o.peer.z, kind, beast: o.d[3] | 0 }; }),
      step: (dt, pl, control) => {
        const inp = pl.input, real = (this.clock() - start.at) / 1000;
        if (!S.gone) {
          const wait = -real;
          if (Math.ceil(wait) !== S.last && wait > 0 && wait <= 3) { S.last = Math.ceil(wait); io.play('tick'); }
          if (wait <= 0) { S.gone = true; io.play('start'); }
        }
        // (the time of the run is the clock everybody shares: all who left with one start ride the same herd)
        const due = st.over ? 0 : clamp(real - st.clock, 0, 0.25);
        if (session.auto) {
          S.acc += due;
          while (S.acc >= L.step && !st.over) { S.acc -= L.step; botInput(st, input); stepRun(st, L.step, input, events); }
        } else if (!st.over) {
          input.x = control ? inp.move.x : 0; input.jump = control && (!!inp.jump || inp.move.y > 0.6);
          stepRun(st, due, input, events);
        }
        this._lean = input.x;
        for (const e of events) this._tell(e, io, S);
        events.length = 0;
        if (st.over) {
          S.after += dt;
          if (!session.over) { session.over = true; session.score = Math.floor(st.s); }
          if (S.after > 2.6) session.ended = true;
        }
        const kind = beastOf(c, st.on).kind, K = LOOK[kind], phase = (st.s / K.stride) * Math.PI * 2, riding = st.mode === 'ride';
        const x = L.at.x + middleAt(c, st.s) + st.l, bend = Math.atan2(middleAt(c, st.s + 2) - middleAt(c, st.s - 2), 4);
        pl.pos.set(x, L.floor + (riding ? K.seat + 0.07 * Math.abs(Math.sin(phase)) : st.mode === 'air' ? LOOK[beastOf(c, Math.max(0, st.was)).kind].seat * (1 - st.air) + st.up + 0.3 * st.air : 0.1), L.at.z - st.s);
        pl.yaw = Math.PI - bend; pl.pitch = 0; pl.roll = 0;
        pl.speed = st.v; pl.grounded = riding;
        session.anim = st.over ? ANIM.dead : riding ? ANIM.sit : ANIM.jump;
        const mood = clamp(st.mood, 0, 1), bar = '■'.repeat(Math.round(mood * 5)) + '□'.repeat(5 - Math.round(mood * 5));
        const ahead = io.mates?.().reduce((a, o) => (o.d?.[1] > (a?.d?.[1] ?? -1) ? o : a), null), far = Math.floor(st.s);
        const race = ahead ? (ahead.d[1] > far + 5 ? ` · ${ahead.peer.name} is ${ahead.d[1] - far} m ahead` : ahead.d[1] < far - 5 ? ` · you lead by ${far - ahead.d[1]} m` : ' · neck and neck') : '';
        session.line = st.over ? `${L.name} · ${far} m · ${WORDS[st.why] || 'over'}`
          : !S.gone ? `${L.name} · ${start.name} start in ${Math.max(1, Math.ceil(-real))}…`
            : `${far} m · ${riding ? `${KINDS[kind].name} ${bar}${st.mood >= 1 ? ' it bucks — leap!' : ''}` : 'in the air'}${this.best ? ` · best ${this.best} m` : ''}${race}`;
      },
      /** The camera: behind the rider and above, looking down the canyon to where it bends; wider as the herd runs faster. */
      camera: (cam, dt) => {
        // (further back and higher behind a bigger beast: a mammoth would fill the picture)
        const tall = cam.aspect < 1, k = S.set ? 1 - Math.exp(-Math.min(dt, 0.1) * 6) : 1, big = LOOK[beastOf(c, st.on).kind].seat - 1.66;
        S.big = (S.big ?? big) + (big - (S.big ?? big)) * Math.min(1, dt * 3);
        const behind = (tall ? 11 : 8.2) + S.big * 3.2, up = (tall ? 7.5 : 5.2) + S.big * 1.9;
        const sx = L.at.x + middleAt(c, st.s - behind) + st.l * 0.82, ahead = st.s + 17;
        S.set = true;
        S.cam.x += (sx - S.cam.x) * k; S.cam.y += (L.floor + up + (st.mode === 'air' ? st.up * 0.35 : 0) - S.cam.y) * k; S.cam.z = L.at.z - (st.s - behind);
        S.look.x += (L.at.x + middleAt(c, ahead) + st.l * 0.5 - S.look.x) * k; S.look.y = L.floor + 1.6; S.look.z = L.at.z - ahead;
        cam.position.copy(S.cam); cam.up.set(0, 1, 0); cam.lookAt(S.look);
        S.fov += ((tall ? 80 : 60) + (st.v - 13) * 0.9 - S.fov) * k;
        return S.fov;
      },
      /** The run is over (or left): the player is put back before the arch, on the meadow. */
      drop: (pl) => { pl.driver = null; pl.riding = false; pl.pitch = 0; pl.roll = 0; pl.teleport(back.x, back.z, back.yaw + Math.PI, back.y); session.close(); },
      close: () => { if (this.session === session) { this.session = null; this.stage.visible = false; } },
    };
    this.session = session;
    session.step(0, player, false);
    this.stage.visible = true;
    this._draw(st, []);
    return session;
  }

  _tell(e, io, S) {
    if (e.type === 'leap') io.play('jump', { volume: 0.5 });
    else if (e.type === 'thrown') { io.play('whack', { volume: 0.6 }); io.note('Thrown! Steer for a back to land on.', 2200); }
    else if (e.type === 'bucks') { io.play('bell', { volume: 0.6 }); if (!S.bucked) { S.bucked = true; io.note('It has had enough of you and bucks: leap onto another before it throws you.', 3600); } }
    else if (e.type === 'mount') { io.play('land', { volume: 0.5 }); if (!S.met.has(e.kind)) { S.met.add(e.kind); io.note(SAYS[e.kind] || '', 3200); } }
    else if (e.type === 'scrape') io.play('hit', { volume: 0.35 });
    else if (e.type === 'smash') io.play('whack', { volume: 0.8 });
    else if (e.type === 'out') { io.play('whack'); io.play('fail'); io.note(`${WORDS[e.why] || 'Out'}! ${e.s} m down the canyon.`, 3400); }
  }
}
