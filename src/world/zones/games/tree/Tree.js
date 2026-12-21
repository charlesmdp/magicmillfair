// Up the Tall Tree, as it is seen and played: an arch on the west meadow where one asks, and — on an islet far out
// at sea, where nothing of the fair is — a tree as tall as a tower. One climbs round its trunk; the camera stands
// off from the tree and goes round and up with the climber. Everything is where the rules say (./rules.js) at the
// time everybody shares: each kind of helper is one mesh with a copy for each, and nothing of the islet is drawn
// while nobody here plays.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { staticCaster } from '../../../../render/Shadows.js';
import { ANIM } from '../../../../player/Character.js';
import { formatTime } from '../course.js';
import { V, clamp, worldClock, nextStart, STARTS, gateArch, stakeSign } from '../gates.js';
import { TREE, ROUND, BRANCH, TOUCAN, MONKEY, SNAKE, SLOTH, GIRAFFE, SHELF, along, perchAt, beeAt, startRun, stepRun, botInput } from './rules.js';

const R = TREE.ring, TRUNK = 7.6; // m: the ring one climbs on; the trunk's radius (it is a little wider at its foot)
const SAYS = {
  [TOUCAN]: 'A toucan: it carries you across — step off at the right moment.',
  [MONKEY]: 'A monkey: it throws you twice as high as you jump — steer in the air.',
  [SNAKE]: 'A snake between two twigs: a step only while it is stretched out.',
  [SLOTH]: 'A sloth on its vine: it takes you up — and down again.',
};

export class Tree {
  constructor(world) {
    this.world = world;
    this.data = world.data;
    this.group = new THREE.Group();
    this.group.name = 'tree';
    this.session = null;
    this.best = 0;
    /** The clock everybody shares (ms): the starts are counted on it, and everything that moves on the tree. */
    this.clock = worldClock;
  }

  build() {
    const world = this.world, mats = world.materials, L = TREE, g = L.gate, gy = this.data.heightAt(g.x, g.z);
    this.gate = { x: g.x, y: gy, z: g.z, yaw: g.yaw };
    // ---- on the meadow: the arch, and a word about where it leads
    {
      const parts = new Parts(), paint = parts.get('paint'), wood = parts.get('woodDark');
      gateArch(this.group, paint, g.x, gy, g.z, g.yaw, L.name.toUpperCase(), 'from back to back and from branch to branch · to the nest', { tone: [0.3, 0.62, 0.22] });
      const rx = -Math.cos(g.yaw), rz = Math.sin(g.yaw), sx = g.x + rx * 2.6, sz = g.z + rz * 2.6;
      stakeSign(this.group, wood, sx, this.data.heightAt(sx, sz), sz, g.yaw, 'THE ISLET');
      // (a sprig of leaves on each post)
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = k * 2.1 + s; paint.tint(0.3 + 0.1 * k, 0.7, 0.25, 1).place(g.x + rx * s * 1.7 + Math.cos(a) * 0.25, gy + 3.25 + 0.12 * k, g.z + rz * s * 1.7 + Math.sin(a) * 0.25, a).lathe([[0.001, 0], [0.2, 0.12], [0.001, 0.5]], 5).pop(); }
      this.group.add(parts.toMeshes(mats, { name: 'tree-gate', layers: staticCaster(world.engine.tier) }));
      for (const s of [-1, 1]) world.collision.addCircle(g.x + rx * s * 1.7, g.z + rz * s * 1.7, 0.22);
      world.scatter?.keepClear?.(g.x, g.z, 3.2);
    }
    // ---- the islet and the tree — hidden until somebody here plays
    const stage = (this.stage = new THREE.Group());
    stage.name = 'tree-stage';
    stage.visible = false;
    {
      const parts = new Parts(), p = parts.get('paint'), x = L.at.x, y = L.at.z, G = L.ground;
      // the islet: a round of sand that goes down into the sea, a few stones
      p.tint(0.93, 0.82, 0.58, 1).place(x, 0, y).lathe([[0.001, G + 0.25], [R + 4, G], [R + 9, G - 0.5], [R + 15, -0.9], [R + 19, -3]], 28).pop();
      for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.3, r = R + 5.5 + (k % 3) * 2.2; p.tint(0.55, 0.53, 0.5, 1).place(x + Math.cos(a) * r, G - 0.45, y + Math.sin(a) * r, k).lathe([[0.001, 0], [0.7, 0.1], [0.6, 0.5], [0.001, 0.75]], 6).pop(); }
      // the trunk: wide at its roots, up past the nest; darker furrows down it
      p.tint(0.42, 0.29, 0.19, 1).place(x, G, y).lathe([[TRUNK + 2.2, -0.6], [TRUNK + 1.0, 1.2], [TRUNK + 0.3, 4], [TRUNK, 12], [TRUNK - 0.5, 36], [TRUNK - 1.2, L.top], [TRUNK - 1.6, L.top + 7]], 18).pop();
      for (let k = 0; k < 18; k += 2) { const a = (k / 18) * Math.PI * 2 + 0.17, c = Math.cos(a), s = Math.sin(a); p.tint(0.33, 0.22, 0.14, 1).beam(V(x + c * (TRUNK + 0.32), G + 1, y + s * (TRUNK + 0.32)), V(x + c * (TRUNK - 1.08), G + L.top, y + s * (TRUNK - 1.08)), 0.5, 0.3); }
      for (let k = 0; k < 7; k++) { const a = k * 0.9, c = Math.cos(a), s = Math.sin(a); p.tint(0.4, 0.27, 0.18, 1).beam(V(x + c * (TRUNK + 0.6), G + 0.9, y + s * (TRUNK + 0.6)), V(x + c * (TRUNK + 5.5), G - 0.3, y + s * (TRUNK + 5.5)), 1.1, 0.9); }
      // the shelves: fungus that runs all the way round, one's footing on its top; and the nest
      for (const f of L.floors.slice(1)) {
        p.tint(0.78, 0.4, 0.14, 1).place(x, G + f, y).lathe([[TRUNK - 0.9, -0.9], [R + 0.6, -0.5], [R + 1.9, -0.12], [R + 2.0, 0], [TRUNK - 0.9, 0]], 30).pop();
        p.tint(1.15, 0.8, 0.4, 1).place(x, G + f, y).lathe([[R + 1.4, 0.012], [R + 2.0, 0.012]], 30).pop();
        p.tint(0.62, 0.3, 0.1, 1).place(x, G + f, y).lathe([[TRUNK + 1.2, 0.012], [TRUNK + 1.6, 0.012]], 30).pop();
      }
      p.tint(0.5, 0.36, 0.2, 1).place(x, G + L.top, y).lathe([[TRUNK - 1.4, -1.0], [R + 0.8, -0.7], [R + 2.2, -0.1], [R + 2.3, 0.5], [R + 1.5, 0], [TRUNK - 1.4, 0]], 26).pop();
      // the crown over it: heaps of leaves
      for (let k = 0; k < 11; k++) { const a = k * 1.9, r = k % 3 ? 9 + (k % 4) : 0, h = L.top + 9 + (k % 4) * 2.4, w = 8 + (k % 3) * 2.5; p.tint(0.22 + 0.05 * (k % 3), 0.55 + 0.06 * (k % 2), 0.2, 1).place(x + Math.cos(a) * r, G + h, y + Math.sin(a) * r, k).lathe([[0.001, -w * 0.5], [w * 0.75, -w * 0.28], [w, 0.1], [w * 0.7, w * 0.4], [0.001, w * 0.55]], 9).pop(); }
      stage.add(parts.toMeshes(mats, { name: 'tree-trunk' }));
    }
    const pool = (build, n, material = 'paint') => {
      const parts = new Parts();
      build(parts.get(material));
      const mesh = new THREE.InstancedMesh(parts.get(material).build(), mats[material], n);
      mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      stage.add(mesh);
      return mesh;
    };
    // (each helper is drawn with its footing at y = 0, as wide as it is along x, the trunk towards +z)
    const limb = (p, len = 3.6) => p.tint(0.4, 0.27, 0.18, 1).beam(V(0, -0.32, 0.3), V(0, -0.5, len), 0.42, 0.36);
    const leaves = (p, x, y, z, s = 0.5) => p.tint(0.26, 0.62, 0.22, 1).place(x, y, z).lathe([[0.001, -s * 0.5], [s, -s * 0.15], [s * 0.8, s * 0.4], [0.001, s * 0.6]], 6).pop();
    this.kinds = [];
    // a branch (a copy is stretched to its width)
    this.kinds[BRANCH] = pool((p) => { p.tint(0.46, 0.32, 0.2, 1).box(-1, -0.3, -0.5, 1, 0, 0.5); p.tint(0.34, 0.6, 0.24, 1).box(-1, 0, -0.5, 1, 0.03, 0.5); limb(p); leaves(p, -1.05, 0.1, -0.2); leaves(p, 1.05, 0.05, 0.25, 0.42); }, 90);
    // a toucan: a flat black back, a white breast, a great beak
    this.kinds[TOUCAN] = pool((p) => {
      p.tint(0.08, 0.08, 0.1, 1).box(-1.0, -0.5, -0.45, 0.7, 0, 0.45).box(-1.5, -0.3, -0.3, -1.0, -0.05, 0.3);
      p.tint(1.3, 1.25, 1.1, 1).box(0.2, -0.52, -0.46, 0.72, -0.2, 0.46);
      p.tint(0.08, 0.08, 0.1, 1).box(0.6, -0.25, -0.34, 1.05, 0.25, 0.34);
      p.tint(1.4, 0.75, 0.1, 1).box(1.05, -0.18, -0.2, 1.9, 0.14, 0.2); p.tint(1.3, 0.25, 0.12, 1).box(1.7, -0.18, -0.2, 1.95, 0.02, 0.2);
      for (const s of [-1, 1]) { p.tint(1.5, 1.5, 1.4, 1).box(0.78, 0.04, s * 0.345, 0.94, 0.2, s * 0.35); p.tint(0.1, 0.1, 0.12, 1).tri(V(-0.6, -0.1, s * 0.45), V(0.3, -0.1, s * 0.45), V(-0.3, -0.25, s * 1.5)).tri(V(-0.3, -0.25, s * 1.5), V(0.3, -0.1, s * 0.45), V(-0.6, -0.1, s * 0.45)); }
    }, 20);
    // a monkey sitting on a stub of branch, its hands held up flat
    this.kinds[MONKEY] = pool((p) => {
      p.tint(0.46, 0.32, 0.2, 1).box(-0.5, -1.5, -0.25, 0.5, -1.25, 0.6); limb(p.place(0, -1.2, 0.3), 3.2); p.pop();
      p.tint(0.5, 0.3, 0.16, 1).box(-0.34, -1.25, -0.2, 0.34, -0.55, 0.3);
      p.tint(0.86, 0.66, 0.46, 1).box(-0.24, -0.6, -0.26, 0.24, -0.22, 0.14);
      p.tint(0.12, 0.1, 0.1, 1).box(-0.16, -0.46, -0.275, -0.06, -0.38, -0.26).box(0.06, -0.46, -0.275, 0.16, -0.38, -0.26);
      for (const s of [-1, 1]) { p.tint(0.5, 0.3, 0.16, 1).rod(V(s * 0.3, -0.75, 0), V(s * 0.7, -0.08, 0), 0.09, 6); p.tint(0.86, 0.66, 0.46, 1).box(s * 0.7 - 0.22, -0.08, -0.25, s * 0.7 + 0.22, 0, 0.25); }
      p.tint(0.5, 0.3, 0.16, 1).rod(V(0, -1.2, 0.3), V(0.5, -1.9, 0.5), 0.05, 5);
    }, 20);
    // a snake: stretched out between two twigs — and, another mesh, coiled up on one of them
    const twigs = (p) => { for (const s of [-1, 1]) { p.tint(0.4, 0.27, 0.18, 1).beam(V(s * 1.45, -0.12, 0), V(s * 1.45, -0.4, 3.9), 0.2, 0.2); leaves(p, s * 1.5, 0.05, -0.1, 0.3); } };
    this.kinds[SNAKE] = pool((p) => { twigs(p); for (let x = -1.4, k = 0; x < 1.39; x += 0.35, k++) p.tint(...(k % 2 ? [0.3, 0.75, 0.25] : [0.95, 0.85, 0.2]), 1).box(x, -0.2, -0.22 + 0.06 * Math.sin(k), x + 0.35, 0, 0.22 + 0.06 * Math.sin(k)); p.tint(0.3, 0.75, 0.25, 1).box(1.4, -0.22, -0.26, 1.85, 0.04, 0.26); p.tint(1.4, 0.2, 0.15, 1).box(1.85, -0.1, -0.03, 2.1, -0.06, 0.03); }, 20);
    this.coiled = pool((p) => { twigs(p); for (let k = 0; k < 4; k++) p.tint(...(k % 2 ? [0.3, 0.75, 0.25] : [0.95, 0.85, 0.2]), 1).place(1.45, -0.1 + k * 0.17, 0).lathe([[0.42 - k * 0.08, 0], [0.46 - k * 0.08, 0.09], [0.42 - k * 0.08, 0.17], [0.001, 0.17]], 8).pop(); }, 20);
    // a sloth hanging from its vine, its back to the sky
    this.kinds[SLOTH] = pool((p) => {
      p.tint(0.3, 0.5, 0.2, 1).box(-0.04, 0, 0.5, 0.04, 9, 0.58);
      p.tint(0.56, 0.5, 0.42, 1).box(-1.0, -0.6, -0.45, 1.0, 0, 0.5);
      p.tint(0.74, 0.68, 0.58, 1).box(-0.9, -0.5, -0.47, -0.4, -0.1, -0.44);
      p.tint(0.16, 0.13, 0.12, 1).box(-0.8, -0.34, -0.48, -0.72, -0.26, -0.46).box(-0.58, -0.34, -0.48, -0.5, -0.26, -0.46);
      for (const s of [-1, 1]) p.tint(0.5, 0.44, 0.38, 1).rod(V(s * 0.8, -0.2, 0.3), V(s * 0.3, 0.9, 0.54), 0.09, 5);
    }, 20);
    // a giraffe: its head is the footing; its neck (a copy is stretched to how high the head is) and its body stand outside the ring
    this.kinds[GIRAFFE] = pool((p) => {
      p.tint(1.2, 0.86, 0.36, 1).box(-1.05, -0.55, -0.5, 1.05, 0, 0.5).box(-0.5, -0.75, 0.5, 0.5, -0.25, 1.5);
      p.tint(0.5, 0.3, 0.14, 1).box(-0.52, -0.76, 1.2, 0.52, -0.5, 1.52);
      for (const s of [-1, 1]) { p.tint(0.5, 0.3, 0.14, 1).cylinder(s * 0.45, 0, -0.2, 0.07, 0.07, 0.4, 6); p.tint(0.14, 0.12, 0.1, 1).box(s * 0.5 - 0.02, -0.3, 0.58, s * 0.5 + 0.02, -0.18, 0.7); p.tint(1.2, 0.86, 0.36, 1).tri(V(s * 1.05, -0.1, -0.2), V(s * 1.5, 0.1, -0.3), V(s * 1.05, -0.35, -0.3)).tri(V(s * 1.05, -0.35, -0.3), V(s * 1.5, 0.1, -0.3), V(s * 1.05, -0.1, -0.2)); }
      for (const [bx, bz] of [[-0.6, 0.1], [0.4, -0.2], [0.1, 0.3]]) p.tint(0.62, 0.38, 0.16, 1).box(bx, 0, bz, bx + 0.4, 0.012, bz + 0.3);
    }, 4);
    this.necks = pool((p) => { p.tint(1.2, 0.86, 0.36, 1).box(-0.34, 0, -0.34, 0.34, 1, 0.34); for (let k = 0; k < 5; k++) p.tint(0.62, 0.38, 0.16, 1).box(-0.35, 0.1 + k * 0.19, -0.2 + (k % 2) * 0.2, -0.345, 0.2 + k * 0.19, 0.05 + (k % 2) * 0.2).box(0.345, 0.14 + k * 0.19, -0.1 - (k % 2) * 0.1, 0.35, 0.24 + k * 0.19, 0.12 - (k % 2) * 0.1); }, 4);
    this.bodies = pool((p) => {
      p.tint(1.2, 0.86, 0.36, 1).box(-0.7, 1.9, -1.3, 0.7, 3.0, 1.3);
      for (const [lx, lz] of [[-0.5, -1.0], [0.5, -1.0], [-0.5, 1.0], [0.5, 1.0]]) { p.tint(1.15, 0.82, 0.34, 1).box(lx - 0.14, 0.12, lz - 0.14, lx + 0.14, 1.9, lz + 0.14); p.tint(0.3, 0.22, 0.14, 1).box(lx - 0.16, 0, lz - 0.16, lx + 0.16, 0.14, lz + 0.16); }
      for (const [bx, by, bz] of [[-0.71, 2.1, -0.8], [-0.71, 2.5, 0.2], [0.7, 2.2, -0.2], [0.7, 2.6, 0.7]]) p.tint(0.62, 0.38, 0.16, 1).box(bx, by, bz, bx + 0.012, by + 0.35, bz + 0.45);
      p.tint(0.5, 0.3, 0.14, 1).rod(V(0, 2.8, 1.3), V(0, 1.7, 1.75), 0.05, 5);
    }, 4);
    // a bee, as big as a fist
    this.bees = pool((p) => { for (let k = 0; k < 4; k++) p.tint(...(k % 2 ? [0.08, 0.08, 0.08] : [2.2, 1.6, 0.2]), 1).box(-0.3 + k * 0.15, -0.14, -0.14, -0.15 + k * 0.15, 0.14, 0.14); for (const s of [-1, 1]) p.tint(1.8, 1.9, 2.0, 1).tri(V(-0.05, 0.14, 0), V(0.12, 0.14, 0), V(0.02, 0.3, s * 0.4)).tri(V(0.02, 0.3, s * 0.4), V(0.12, 0.14, 0), V(-0.05, 0.14, 0)); }, 40);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(1, 1, 1); this._p = new THREE.Vector3(); this._at = {}; this._bee = {};
    this.group.add(stage);
    this.group.updateMatrixWorld(true);
    world.scene.add(this.group);
    return this;
  }

  setBest(ms) { this.best = ms || 0; }
  near(x, z) { return (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < 3.2 * 3.2; }
  /** The start one who asks now would leave with: { n, name, at (ms), wait (s) }. */
  nextStart() { return nextStart(this.clock(), TREE.every, STARTS); }
  /** Where a place of the ring is in the world: sets out.x, out.z; returns the angle round the trunk (rad). */
  _spot(u, out, r = R) { const a = (u / ROUND) * Math.PI * 2; out.x = TREE.at.x + Math.cos(a) * r; out.z = TREE.at.z + Math.sin(a) * r; return a; }

  /** Puts every helper of the tree of the run `st` where it is at the run's own time; `time`: for what only flaps and sways. */
  _draw(st, time) {
    const L = TREE, m = this._m, e = this._e, q = this._q, sc = this._s, v = this._p, t = st.clock, at = this._at, w = {};
    const n = [0, 0, 0, 0, 0, 0, 0];
    let coiled = 0, giraffes = 0;
    // (a copy at ring-place `u`, its footing at `y` over the sand: turned to face out from the trunk, the trunk behind it)
    const put = (mesh, i, u, y, sx = 1, sy = 1, r = R, roll = 0, turn = 0) => { if (i >= mesh.instanceMatrix.count) return false; const a = this._spot(u, w, r); m.compose(v.set(w.x, L.ground + y, w.z), q.setFromEuler(e.set(0, -a - Math.PI / 2 + turn, roll, 'YXZ')), sc.set(sx, sy, 1)); mesh.setMatrixAt(i, m); return true; };
    for (const p of st.tree.perches) {
      if (p.kind === SHELF) continue;
      perchAt(p, t, at);
      if (p.kind === SNAKE && !at.on) { if (put(this.coiled, coiled, at.u, at.y)) coiled++; continue; }
      const mesh = this.kinds[p.kind];
      // (a toucan looks the way it flies, and flaps; a sloth sways a little)
      const about = p.kind === TOUCAN && at.vu < 0 ? Math.PI : 0, bob = p.kind === TOUCAN ? 0.05 * Math.sin(time * 9 + p.i) : 0;
      if (put(mesh, n[p.kind], at.u, at.y + bob, p.kind === BRANCH ? p.w : 1, 1, R, p.kind === SLOTH ? 0.04 * Math.sin(time * 1.3 + p.i) : 0, about)) n[p.kind]++;
      if (p.kind === GIRAFFE) {
        // its body stands on the sand outside the ring; its neck goes from its shoulders up to its head
        put(this.bodies, giraffes, at.u, 0, 1, 1, R + 2.4);
        put(this.necks, giraffes, at.u, 2.7, 1, Math.max(0.2, at.y - 0.55 - 2.7), R + 1.5);
        giraffes++;
      }
    }
    const flush = (mesh, count) => { mesh.count = count; mesh.instanceMatrix.needsUpdate = true; };
    this.kinds.forEach((mesh, k) => { if (mesh) flush(mesh, n[k]); });
    flush(this.coiled, coiled); flush(this.bodies, giraffes); flush(this.necks, giraffes);
    let nb = 0;
    for (const b of st.tree.bees) { beeAt(b, t, this._bee); if (put(this.bees, nb, this._bee.u + 0.12 * Math.sin(time * 23 + nb), this._bee.y + 0.9)) nb++; }
    flush(this.bees, nb);
  }

  update() {
    const s = this.session;
    this.stage.visible = !!s;
    if (s) this._draw(s.state, this.clock() / 1000);
  }

  /**
   * A climb is asked for: the player is put at the foot of the tree and may walk round it until the next start
   * leaves. `io`: { play, note, mates }. Returns the session — the driver of the player (see src/extras/plug.js):
   * step, camera, line, over (`score`: the time to the nest, ms), ended, drop, close, auto.
   */
  open(player, io) {
    const L = TREE, start = this.nextStart(), events = [], input = { x: 0, jump: false }, back = this.gate, w = {};
    // (where one stands at the foot: somewhere of one's own round the trunk — whoever leaves together is not in a heap)
    const st = startRun(start.n, Math.max(0, (start.at - this.clock()) / 1000), Math.random() * ROUND);
    const S = { gone: false, last: 9, after: 0, acc: 0, met: new Set(), ca: 0, cy: 0, set: false };
    const session = {
      game: this, over: false, ended: false, score: 0, line: '', start, riding: false, anim: ANIM.idle, state: st, auto: false,
      // (what the others are told: still climbing, at the nest, or called off; and how high)
      tell: () => [st.won ? 2 : st.over ? 0 : 1, Math.floor(st.y)],
      step: (dt, pl, control) => {
        const inp = pl.input, real = (this.clock() - start.at) / 1000;
        if (!S.gone) {
          const wait = -real;
          if (Math.ceil(wait) !== S.last && wait > 0 && wait <= 3) { S.last = Math.ceil(wait); io.play('tick'); }
          if (wait <= 0) { S.gone = true; io.play('start'); }
        }
        // (the time of the climb is the clock everybody shares: all who left with one start see the same tree move)
        const due = st.over ? 0 : clamp(real - st.clock, 0, 0.25);
        if (session.auto) {
          S.acc += due;
          while (S.acc >= L.step && !st.over) { S.acc -= L.step; botInput(st, input); stepRun(st, L.step, input, events); }
        } else if (!st.over) {
          // (the camera looks at the tree from outside: the way `u` grows is to the left of the picture)
          // (a jump is as high as its key is held long — the game's own jump key is only told when it goes down: the
          // keys themselves are read; on a screen one touches, a jump is always a whole one)
          if (inp.jump) S.hold = 0.45;
          S.hold = Math.max(0, (S.hold || 0) - dt);
          const held = inp.keys?.has('Space') || inp.move.y > 0.6 || (inp.isTouch && S.hold > 0);
          input.x = control ? -inp.move.x : 0; input.jump = control && (!!inp.jump || !!held);
          stepRun(st, due, input, events);
        }
        for (const e of events) this._tell(e, io, S, st);
        events.length = 0;
        if (st.over) {
          S.after += dt;
          if (!session.over) { session.over = true; session.score = st.won ? Math.round(st.time) : 0; }
          if (S.after > (st.won ? 3.4 : 2)) session.ended = true;
        }
        const a = this._spot(st.u, w);
        pl.pos.set(w.x, L.ground + st.y, w.z);
        // (one looks along the ring, the way one last went: a heading of the valley, 0 looks south)
        pl.yaw = st.face > 0 ? -a : Math.PI - a; pl.pitch = 0; pl.roll = 0;
        pl.speed = Math.abs(st.vu); pl.grounded = st.on >= 0;
        session.anim = st.won ? ANIM.idle : st.stun > 0 ? ANIM.sit : st.on < 0 ? ANIM.jump : pl.speed > 0.8 ? ANIM.run : ANIM.idle;
        const high = io.mates?.().reduce((b, o) => (o.d?.[1] > (b?.d?.[1] ?? -1) ? o : b), null), mine = Math.floor(st.y);
        const race = high ? (high.d[1] > mine + 1 ? ` · ${high.peer.name} is ${high.d[1] - mine} m higher` : high.d[1] < mine - 1 ? ` · you are ${mine - high.d[1]} m above the others` : ' · level with the others') : '';
        session.line = st.won ? `${L.name} · the nest in ${formatTime(session.score)}`
          : st.over ? `${L.name} · called off at ${mine} m`
            : !S.gone ? `${L.name} · ${start.name} start in ${Math.max(1, Math.ceil(-real))}…`
              : `${mine} m of ${L.top} · ${formatTime(Math.round(st.time))}${this.best ? ` · best ${formatTime(this.best)}` : ''}${race}`;
      },
      /** The camera: off from the tree, facing the climber; it goes round and up with them, a little above. */
      camera: (cam, dt) => {
        const tall = cam.aspect < 1, k = S.set ? 1 - Math.exp(-Math.min(dt, 0.1) * 5) : 1, a = (st.u / ROUND) * Math.PI * 2;
        // (the short way round to where the climber is)
        let da = a - S.ca; da = ((da + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        S.ca += da * k; S.cy += (st.y - S.cy) * k; S.set = true;
        const far = R + (tall ? 22 : 15), c = Math.cos(S.ca), s = Math.sin(S.ca);
        cam.position.set(L.at.x + c * far, L.ground + S.cy + 4.2, L.at.z + s * far);
        cam.up.set(0, 1, 0); cam.lookAt(L.at.x + c * (R - 2), L.ground + S.cy + 2.6, L.at.z + s * (R - 2));
        return tall ? 70 : 52;
      },
      /** The climb is over (or left): the player is put back before the arch, on the meadow. */
      drop: (pl) => { pl.driver = null; pl.riding = false; pl.pitch = 0; pl.roll = 0; pl.teleport(back.x, back.z, back.yaw + Math.PI, back.y); session.close(); },
      close: () => { if (this.session === session) { this.session = null; this.stage.visible = false; } },
    };
    this.session = session;
    session.step(0, player, false);
    this.stage.visible = true;
    this._draw(st, this.clock() / 1000);
    return session;
  }

  _tell(e, io, S, st) {
    if (e.type === 'jump') io.play('jump', { volume: 0.45 });
    else if (e.type === 'land') { io.play('land', { volume: 0.3 }); if (SAYS[e.kind] && !S.met.has(e.kind)) { S.met.add(e.kind); io.note(SAYS[e.kind], 3400); } }
    else if (e.type === 'toss') io.play('jump', { volume: 0.8 });
    else if (e.type === 'gone') io.play('hit', { volume: 0.35 });
    else if (e.type === 'stung') { io.play('hit', { volume: 0.6 }); if (!S.stung) { S.stung = true; io.note('Stung! Mind the bees: they go to and fro across the way.', 3000); } }
    else if (e.type === 'fell') { io.play('whack', { volume: 0.5 }); io.note(`Down ${Math.round(e.drop)} m — the shelf caught you.`, 2600); }
    else if (e.type === 'top') { io.play('bell'); io.note(`The nest! Up the tree in ${formatTime(e.time)}${st.falls ? `, ${st.falls} fall${st.falls === 1 ? '' : 's'} and all` : ' without a fall'}.`, 4200); }
    else if (e.type === 'late') { io.play('fail'); io.note('The climb is called off: ten minutes are up.', 3400); }
  }
}
