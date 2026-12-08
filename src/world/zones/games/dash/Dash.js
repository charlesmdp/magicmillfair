// The Dash, as it stands in the world (rules.js says what it is): an arch where the course of the moment starts —
// it is somewhere else every ten minutes —, and, for who runs, the mark to run to: a ring on the ground and a
// shaft of light over it, the next one fainter behind, and an arrow before the runner that points the way.
// Nothing else is built for it: its courses are ways the world already has.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { gateArch } from '../gates.js';
import { DASH, COURSES } from './rules.js';

export class Dash {
  constructor(world) {
    this.world = world;
    this.group = new THREE.Group();
    this.group.name = 'dash';
    this.n = -1; // the course whose start the arch stands at
    /** Where one asks to run — the arch of the moment: the map's star is there (`where`: in words, for who asks the butler). */
    this.gate = { x: 0, y: 0, z: 0, yaw: 0, where: '' };
    /** Where the board of its scores stands, whatever the course: on the plaza, by the way to the pier, facing the middle. */
    this.boardSpot = { x: 9.5, z: 14.5, yaw: -2.39 };
  }

  build() {
    const ring = new THREE.CylinderGeometry(DASH.reach, DASH.reach, 0.55, 30, 1, true), shaft = new THREE.CylinderGeometry(0.3, 0.3, 36, 8, 1, true);
    const lit = (opacity, add) => new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, ...(add && { blending: THREE.AdditiveBlending }) });
    this.next = new THREE.Mesh(ring, lit(0.6)); this.beam = new THREE.Mesh(shaft, lit(0.32, true)); this.after = new THREE.Mesh(ring, lit(0.2));
    const tip = new THREE.BufferGeometry();
    tip.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.9, -0.45, 0, -0.3, 0.45, 0, -0.3], 3));
    this.arrow = new THREE.Mesh(tip, lit(0.9));
    for (const m of [this.next, this.beam, this.after, this.arrow]) { m.visible = false; m.renderOrder = 12; m.frustumCulled = false; this.group.add(m); }
    this.world.scene.add(this.group);
    return this;
  }
  /** How high the ground one runs on is at (x, z): the top of whatever stands there — the deck of the pier, where there is one. */
  groundAt(x, z) { return this.world.collision.groundAt(x, z, 1e4); }

  /** The arch stands where course `n` starts, from now on: its name on it. */
  place(n) {
    if (n === this.n) return;
    this.n = n;
    if (this.arch) { this.arch.removeFromParent(); this.arch.traverse((o) => { o.geometry?.dispose(); if (o.name === 'gate-board') { o.material.map?.dispose(); o.material.dispose(); } }); }
    const C = COURSES[n], [x, z] = C.start, y = this.groundAt(x, z), parts = new Parts(), arch = (this.arch = new THREE.Group());
    arch.name = 'dash-arch';
    gateArch(arch, parts.get('paint'), x, y, z, C.yaw, DASH.name.toUpperCase(), `${C.name.toUpperCase()} · ${DASH.length} M ON FOOT`, { tone: [0.98, 0.62, 0.08], ink: '#2b1a05', width: 3.6, height: 3.3 });
    arch.add(parts.toMeshes(this.world.materials, { name: 'dash-arch-posts' }));
    this.group.add(arch);
    Object.assign(this.gate, { x, y, z, yaw: C.yaw, where: C.from });
  }
  /** Is who stands at (x, y, z) at the arch? */
  near(x, y, z) { return this.n >= 0 && (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < DASH.arch * DASH.arch && Math.abs(y - this.gate.y) < 2.5; }

  /** What a runner sees: the mark it runs to (`run`: rules.js, newRun), the one after it, an arrow before it — at (x, y, z). null: nothing. */
  show(run, x = 0, y = 0, z = 0) {
    const on = !!run && !run.over, C = on ? COURSES[run.n] : null, m = on ? C.marks[run.next] : null, m2 = on ? C.marks[run.next + 1] : null;
    this.next.visible = this.beam.visible = this.arrow.visible = !!m;
    this.after.visible = !!m2;
    if (m) {
      const g = this.groundAt(m[0], m[1]), d = Math.hypot(m[0] - x, m[1] - z) || 1;
      this.next.position.set(m[0], g + 0.28, m[1]); this.beam.position.set(m[0], g + 18, m[1]);
      this.arrow.position.set(x + ((m[0] - x) / d) * 2.2, y + 2.25, z + ((m[1] - z) / d) * 2.2);
      this.arrow.rotation.y = Math.atan2(m[0] - x, m[1] - z);
      this.arrow.visible = d > 6;
    }
    if (m2) this.after.position.set(m2[0], this.groundAt(m2[0], m2[1]) + 0.28, m2[1]);
  }
}
