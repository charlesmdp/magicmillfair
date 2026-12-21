// Look Both Ways, as it is seen and played: an arch on the west meadow where one asks, and — far out over the sea,
// where nothing of the fair is — an old causeway that goes north for ever. Its lanes run out either side of it
// on jetties that go down into the water: the wrecks that still drive themselves come up out of the sea, cross,
// and go down again; so do the mine trains. Where the deck is gone pontoons drift through the breach. A sweeper
// comes up behind. Everything is where the rules say (./rules.js) at the time everybody shares; only the lanes in
// sight are drawn, each kind of thing one mesh with a copy for each.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { staticCaster } from '../../../../render/Shadows.js';
import { ANIM } from '../../../../player/Character.js';
import { V, clamp, worldClock, nextStart, STARTS, gateArch, stakeSign } from '../gates.js';
import { CROSS, REST, ROAD, RAIL, GAP, BELT, AHEAD, BACK, LEFT, RIGHT, rowAt, thingsAt, trainAt, startRun, stepRun, placeOf, botInput } from './rules.js';

const C = CROSS.cell, HALF = (CROSS.cols + 0.5) * C; // m: a hop; half the width of the causeway
const FAR = CROSS.reach * C, RAMP = (CROSS.reach - 4) * C; // m from the middle: where a jetty ends under the sea; where it starts to go down
const BEHIND = 8, ROWS = 46; // the lanes drawn: so many behind where one is, so many in all
const TONES = [[1.25, 0.32, 0.25], [0.3, 0.62, 1.2], [1.25, 0.95, 0.25], [0.5, 1.0, 0.45], [1.1, 1.1, 1.05], [0.95, 0.5, 1.1]]; // the paint of a wreck, under its rust
const YAW = { [AHEAD]: Math.PI, [BACK]: 0, [LEFT]: -Math.PI / 2, [RIGHT]: Math.PI / 2 }; // (a heading of the valley: 0 looks south)
const WORDS = { hit: 'Run over by a wreck', train: 'The mine train came through', splash: 'In the water', carried: 'Carried out to sea', swept: 'Swept up by the sweeper' };
const hash = (a, b) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; };

export class Cross {
  constructor(world) {
    this.world = world;
    this.data = world.data;
    this.group = new THREE.Group();
    this.group.name = 'cross';
    this.session = null;
    this.best = 0;
    /** The clock everybody shares (ms): the starts are counted on it, and what moves on the lanes. */
    this.clock = worldClock;
  }

  build() {
    const world = this.world, mats = world.materials, L = CROSS, g = L.gate, gy = this.data.heightAt(g.x, g.z);
    this.gate = { x: g.x, y: gy, z: g.z, yaw: g.yaw };
    // ---- on the meadow: the arch, and a word about where it leads
    {
      const parts = new Parts(), paint = parts.get('paint'), wood = parts.get('woodDark');
      gateArch(this.group, paint, g.x, gy, g.z, g.yaw, L.name.toUpperCase(), 'hop from lane to lane · as far as you can', { tone: [1.0, 0.62, 0.08] });
      const rx = -Math.cos(g.yaw), rz = Math.sin(g.yaw), sx = g.x + rx * 2.6, sz = g.z + rz * 2.6, sy = this.data.heightAt(sx, sz);
      stakeSign(this.group, wood, sx, sy, sz, g.yaw, 'OUT AT SEA');
      // (two cones before it, as before any road works)
      for (const s of [-1, 1]) {
        const cx = g.x + rx * s * 1.1 - Math.sin(g.yaw) * 1.3, cz = g.z + rz * s * 1.1 - Math.cos(g.yaw) * 1.3, cy = this.data.heightAt(cx, cz);
        paint.tint(1.3, 0.45, 0.08, 1).place(cx, cy, cz).lathe([[0.2, 0], [0.2, 0.04], [0.11, 0.05], [0.03, 0.52], [0.001, 0.53]], 10).pop();
        paint.tint(1.3, 1.25, 1.1, 1).place(cx, cy + 0.2, cz).lathe([[0.088, 0], [0.066, 0.12]], 10).pop();
      }
      this.group.add(parts.toMeshes(mats, { name: 'cross-gate', layers: staticCaster(world.engine.tier) }));
      for (const s of [-1, 1]) world.collision.addCircle(g.x + rx * s * 1.7, g.z + rz * s * 1.7, 0.22);
      world.scatter?.keepClear?.(g.x, g.z, 3.2);
    }
    // ---- out at sea: the causeway — hidden until somebody here plays
    const stage = (this.stage = new THREE.Group());
    stage.name = 'cross-stage';
    stage.visible = false;
    const pool = (build, n, material = 'paint', tones = false) => {
      const parts = new Parts();
      build(parts.get(material));
      const mesh = new THREE.InstancedMesh(parts.get(material).build(), mats[material], n);
      mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (tones) { mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      stage.add(mesh);
      return mesh;
    };
    const slab = (p, tone, x0, x1) => p.tint(...tone, 1).box(x0, -3.4, -C / 2, x1, 0, C / 2);
    // (a jetty: the lane runs out either side of the causeway, then goes down into the sea)
    const jetty = (p, tone) => {
      slab(p, tone, -RAMP, RAMP);
      for (const s of [-1, 1]) {
        const a = V(s * RAMP, 0, -C / 2), b = V(s * RAMP, 0, C / 2), c = V(s * FAR, -2.4, C / 2), d = V(s * FAR, -2.4, -C / 2);
        p.tint(tone[0] * 0.9, tone[1] * 0.9, tone[2] * 0.9, 1).quad(a, b, c, d).quad(d, c, b, a);
      }
      // (a yellow line where the causeway ends: nobody walks out on a jetty)
      for (const s of [-1, 1]) p.tint(1.25, 0.95, 0.1, 1).box(s * (HALF + 0.16) - 0.07, 0, -C / 2, s * (HALF + 0.16) + 0.07, 0.014, C / 2);
    };
    this.tiles = [];
    // a strip to breathe on: moss over old concrete, a parapet either side
    this.tiles[REST] = pool((p) => {
      slab(p, [0.4, 0.56, 0.3], -HALF - 0.5, HALF + 0.5);
      for (const s of [-1, 1]) {
        p.tint(0.74, 0.72, 0.66, 1).box(s * (HALF + 0.3) - 0.2, 0, -C / 2, s * (HALF + 0.3) + 0.2, 0.42, C / 2);
        p.tint(1.25, 0.95, 0.1, 1).box(s * (HALF + 0.3) - 0.21, 0.3, -C / 2 + 0.2, s * (HALF + 0.3) + 0.21, 0.36, C / 2 - 0.2);
      }
      for (let k = 0; k < 7; k++) p.tint(0.34 + 0.05 * (k % 3), 0.5 + 0.04 * (k % 2), 0.26, 1).box(-HALF + 1 + k * 2.9, 0, -0.5 + (k % 3) * 0.3, -HALF + 1.5 + k * 2.9, 0.03, -0.1 + (k % 3) * 0.3);
    }, ROWS);
    // a road: asphalt, a broken white line along both edges of the lane
    this.tiles[ROAD] = pool((p) => {
      jetty(p, [0.19, 0.19, 0.21]);
      for (const z of [-C / 2, C / 2 - 0.06]) for (let x = -RAMP + 0.4; x < RAMP - 1; x += 2.4) p.tint(0.92, 0.92, 0.86, 1).box(x, 0, z, x + 1.1, 0.012, z + 0.06);
    }, ROWS);
    // a rail: ballast, sleepers, two rails, and a signal post either side of the causeway
    this.tiles[RAIL] = pool((p) => {
      jetty(p, [0.37, 0.32, 0.27]);
      for (let x = -RAMP + 0.3; x < RAMP; x += 0.9) p.tint(0.2, 0.15, 0.11, 1).box(x, 0, -0.56, x + 0.22, 0.05, 0.56);
      for (const z of [-0.4, 0.4]) p.tint(0.66, 0.67, 0.7, 1).box(-RAMP, 0.05, z - 0.04, RAMP, 0.13, z + 0.04);
      for (const s of [-1, 1]) {
        p.tint(0.78, 0.78, 0.74, 1).cylinder(s * (HALF + 0.9), 0, -C / 2 + 0.14, 0.05, 0.05, 1.5, 6);
        p.tint(0.1, 0.1, 0.11, 1).box(s * (HALF + 0.9) - 0.16, 1.5, -C / 2 + 0.02, s * (HALF + 0.9) + 0.16, 1.82, -C / 2 + 0.26);
      }
    }, ROWS);
    // a gap: no deck at all — a buoy either side marks where the causeway would be
    this.tiles[GAP] = pool((p) => {
      for (const s of [-1, 1]) {
        p.tint(1.2, 0.2, 0.14, 1).place(s * (HALF + 0.7), -CROSS.deck - 0.12, 0).lathe([[0.001, 0], [0.26, 0.05], [0.3, 0.26], [0.16, 0.5], [0.05, 0.54], [0.05, 0.9], [0.001, 0.92]], 8).pop();
        p.tint(1.3, 1.25, 1.1, 1).place(s * (HALF + 0.7), -CROSS.deck + 0.14, 0).lathe([[0.31, 0], [0.31, 0.08]], 8).pop();
      }
    }, ROWS);
    // a belt: a bed of steel between two guards, a drum at each end
    this.tiles[BELT] = pool((p) => {
      slab(p, [0.27, 0.3, 0.35], -HALF - 0.5, HALF + 0.5);
      for (const z of [-C / 2, C / 2 - 0.09]) for (let x = -HALF - 0.5, k = 0; x < HALF + 0.5; x += 0.8, k++) p.tint(...(k % 2 ? [0.08, 0.08, 0.09] : [1.25, 0.95, 0.1]), 1).box(x, 0, z, Math.min(HALF + 0.5, x + 0.8), 0.1, z + 0.09);
      for (const s of [-1, 1]) p.tint(0.5, 0.52, 0.56, 1).rod(V(s * (HALF + 0.5), -0.16, -C / 2 + 0.1), V(s * (HALF + 0.5), -0.16, C / 2 - 0.1), 0.2, 10);
    }, ROWS);
    // (an arrow on a belt: they go by with it, and say which way it runs — drawn pointing east)
    this.arrows = pool((p) => {
      const a = V(0.42, 0.02, 0), y = 0.02;
      p.tint(1.2, 1.15, 1.0, 1).tri(V(-0.1, y, -0.42), V(-0.1, y, 0.42), a).tri(a, V(-0.1, y, 0.42), V(-0.1, y, -0.42));
      p.tint(0.27, 0.3, 0.35, 1).tri(V(-0.34, y + 0.004, -0.42), V(-0.34, y + 0.004, 0.42), V(0.18, y + 0.004, 0)).tri(V(0.18, y + 0.004, 0), V(-0.34, y + 0.004, 0.42), V(-0.34, y + 0.004, -0.42));
    }, 120);
    // ---- the wrecks (each drawn driving east: its front at +x), white under the paint a copy is given
    const wheels = (p, xs, w, r = 0.2) => { for (const x of xs) for (const s of [-1, 1]) p.tint(0.06, 0.06, 0.07, 1).rod(V(x, r, s * (w - 0.1)), V(x, r, s * (w + 0.04)), r, 8); };
    const lamps = (p, x, w, y) => { for (const s of [-1, 1]) p.tint(1.7, 1.55, 0.9, 1).box(x - 0.02, y, s * (w - 0.22) - 0.1, x + 0.03, y + 0.12, s * (w - 0.22) + 0.1); };
    this.wrecks = [
      pool((p) => { // a small car
        p.tint(1, 1, 1, 1).box(-0.66, 0.2, -0.5, 0.66, 0.56, 0.5).box(-0.4, 0.56, -0.45, 0.22, 0.9, 0.45);
        p.tint(0.1, 0.14, 0.2, 1).box(-0.36, 0.62, -0.46, 0.18, 0.84, 0.46).box(0.2, 0.62, -0.4, 0.235, 0.84, 0.4);
        p.tint(0.45, 0.24, 0.12, 1).box(-0.67, 0.2, -0.51, -0.3, 0.33, 0.51); // (rust along its sill)
        wheels(p, [-0.4, 0.4], 0.5); lamps(p, 0.66, 0.5, 0.36);
      }, 70, 'paint', true),
      pool((p) => { // a pick-up, two columns long
        p.tint(1, 1, 1, 1).box(-1.42, 0.24, -0.55, 1.42, 0.62, 0.55).box(0.2, 0.62, -0.5, 1.0, 1.08, 0.5);
        p.tint(0.1, 0.14, 0.2, 1).box(0.24, 0.7, -0.51, 0.96, 1.0, 0.51).box(0.98, 0.7, -0.44, 1.015, 1.0, 0.44);
        p.tint(0.45, 0.24, 0.12, 1).box(-1.43, 0.62, -0.56, 0.18, 0.74, -0.48).box(-1.43, 0.62, 0.48, 0.18, 0.74, 0.56).box(-1.43, 0.62, -0.56, -1.36, 0.74, 0.56);
        p.tint(0.5, 0.36, 0.2, 1).box(-1.2, 0.62, -0.36, -0.2, 0.95, 0.3); // (a crate nobody ever delivered)
        wheels(p, [-0.9, 0.9], 0.55, 0.24); lamps(p, 1.42, 0.55, 0.4);
      }, 50, 'paint', true),
      pool((p) => { // a lorry, three columns long
        p.tint(1, 1, 1, 1).box(1.3, 0.3, -0.58, 2.2, 1.35, 0.58);
        p.tint(0.1, 0.14, 0.2, 1).box(1.7, 0.86, -0.59, 2.1, 1.24, 0.59).box(2.18, 0.86, -0.5, 2.215, 1.24, 0.5);
        p.tint(0.62, 0.6, 0.56, 1).box(-2.2, 0.42, -0.6, 1.2, 1.7, 0.6);
        p.tint(0.45, 0.24, 0.12, 1).box(-2.21, 0.42, -0.61, 1.21, 0.6, 0.61);
        p.tint(0.16, 0.16, 0.18, 1).box(-2.2, 0.26, -0.5, 2.2, 0.42, 0.5);
        wheels(p, [-1.7, -1.0, 1.7], 0.6, 0.27); lamps(p, 2.2, 0.58, 0.46);
      }, 36, 'paint', true),
    ];
    // ---- the mine train: an engine, and carts behind it (drawn running east)
    this.engine = pool((p) => {
      p.tint(0.16, 0.2, 0.24, 1).box(-0.74, 0.3, -0.5, 0.74, 0.95, 0.5);
      p.tint(1.2, 0.3, 0.16, 1).box(-0.74, 0.95, -0.52, -0.05, 1.55, 0.52);
      p.tint(0.1, 0.14, 0.2, 1).box(-0.6, 1.1, -0.53, -0.2, 1.42, 0.53);
      p.tint(0.12, 0.12, 0.13, 1).cylinder(0.42, 0.95, 0, 0.13, 0.17, 0.5, 8);
      p.tint(1.25, 0.95, 0.1, 1).box(0.74, 0.3, -0.5, 0.8, 0.5, 0.5);
      p.tint(1.8, 1.6, 0.9, 1).box(0.74, 0.62, -0.14, 0.8, 0.84, 0.14);
      wheels(p, [-0.45, 0.45], 0.5, 0.2);
    }, 12);
    this.carts = pool((p) => {
      p.tint(0.42, 0.3, 0.2, 1).box(-0.7, 0.34, -0.46, 0.7, 0.92, 0.46);
      p.tint(0.24, 0.17, 0.12, 1).box(-0.72, 0.84, -0.48, 0.72, 0.94, 0.48);
      p.tint(0.5, 0.5, 0.54, 1).box(-0.5, 0.92, -0.3, 0.5, 1.08, 0.3); // (ore, heaped)
      p.tint(0.12, 0.12, 0.13, 1).box(-0.8, 0.4, -0.06, -0.7, 0.5, 0.06).box(0.7, 0.4, -0.06, 0.8, 0.5, 0.06);
      wheels(p, [-0.45, 0.45], 0.46, 0.18);
    }, 110);
    // (the lamp of a signal, lit: drawn only while the lights of its rail flash)
    this.lamps = pool((p) => { p.tint(2.6, 0.25, 0.15, 1).place(0, 0, 0).lathe([[0.001, -0.13], [0.11, -0.08], [0.13, 0], [0.11, 0.08], [0.001, 0.13]], 8).pop(); }, 40, 'glow');
    // ---- the pontoons, two to four columns long: planks on drums (the top of the planks is the height of the deck)
    this.rafts = [2, 3, 4].map((len) => pool((p) => {
      const w = len * C;
      for (let x = -w / 2, k = 0; x < w / 2 - 0.01; x += 0.4, k++) p.tint(0.58 + 0.06 * (k % 3), 0.42 + 0.04 * (k % 2), 0.26, 1).box(x + 0.02, -0.12, -0.62, x + 0.38, 0, 0.62);
      p.tint(0.3, 0.2, 0.12, 1).box(-w / 2, -0.2, -0.56, w / 2, -0.12, -0.44).box(-w / 2, -0.2, 0.44, w / 2, -0.12, 0.56);
      for (let x = -w / 2 + 0.5; x <= w / 2 - 0.45; x += 1.1) for (const z of [-0.36, 0.36]) p.tint(0.2, 0.42, 0.62, 1).rod(V(x - 0.4, -0.55, z), V(x + 0.4, -0.55, z), 0.34, 8);
    }, 40));
    // ---- scrap on the strips: a crate, a drum, a tyre
    this.scrap = pool((p) => {
      p.tint(0.55, 0.4, 0.24, 1).place(-0.2, 0, -0.1, 0.4).box(-0.36, 0, -0.36, 0.36, 0.7, 0.36).pop();
      p.tint(0.25, 0.5, 0.55, 1).cylinder(0.34, 0, 0.26, 0.26, 0.26, 0.82, 10);
      p.tint(0.5, 0.28, 0.14, 1).cylinder(0.34, 0.3, 0.26, 0.275, 0.275, 0.08, 10);
      p.tint(0.07, 0.07, 0.08, 1).place(-0.3, 0.7, -0.14).lathe([[0.12, 0], [0.3, 0.02], [0.33, 0.1], [0.3, 0.18], [0.12, 0.2]], 10).pop();
    }, 200);
    // ---- a spare battery, lying on a lane
    this.atoms = pool((p) => {
      p.tint(2.2, 1.7, 0.3, 1).cylinder(0, 0.16, 0, 0.2, 0.2, 0.5, 10);
      p.tint(1.4, 1.4, 1.5, 1).cylinder(0, 0.66, 0, 0.09, 0.09, 0.1, 8);
      p.tint(0.4, 2.4, 1.0, 1).place(0, 0.4, 0).lathe([[0.215, -0.06], [0.215, 0.06]], 10).pop();
    }, 12, 'glow');
    // ---- the sweeper: as wide as the causeway, a brush before it that never stops turning
    {
      const body = new Parts(), p = body.get('paint'), gl = body.get('glow');
      p.tint(1.2, 0.85, 0.1, 1).box(-HALF, 0.5, 0.3, HALF, 1.9, 2.4);
      p.tint(0.14, 0.14, 0.16, 1).box(-HALF - 0.1, 0.1, 0.2, HALF + 0.1, 0.5, 2.5);
      for (let x = -HALF, k = 0; x < HALF - 0.01; x += 1.3, k++) p.tint(...(k % 2 ? [0.08, 0.08, 0.09] : [1.25, 0.95, 0.1]), 1).box(x, 0.5, 0.26, Math.min(HALF, x + 1.3), 0.9, 0.3);
      p.tint(0.2, 0.24, 0.3, 1).box(-2.2, 1.9, 0.9, 2.2, 2.9, 2.3);
      p.tint(0.1, 0.14, 0.2, 1).box(-2.0, 2.15, 0.88, 2.0, 2.75, 0.9);
      for (const x of [-HALF + 0.7, HALF - 0.7]) gl.tint(2.6, 1.0, 0.1, 1).place(x, 1.9, 1.2).lathe([[0.001, 0.34], [0.14, 0.3], [0.2, 0.16], [0.2, 0], [0.001, 0]], 8).pop();
      this.sweeper = body.toMeshes(mats, { name: 'cross-sweeper' });
      this.sweeper.matrixAutoUpdate = false;
      stage.add(this.sweeper);
      const brush = new Parts(), b = brush.get('paint');
      b.tint(0.5, 0.12, 0.1, 1).rod(V(-HALF, 0, 0), V(HALF, 0, 0), 0.5, 9);
      for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; b.tint(0.72, 0.2, 0.14, 1).box(-HALF, Math.sin(a) * 0.44, Math.cos(a) * 0.44 - 0.03, HALF, Math.sin(a) * 0.44 + 0.2 * Math.sin(a), Math.cos(a) * 0.44 + 0.2 * Math.cos(a) + 0.03); }
      this.brush = brush.toMeshes(mats, { name: 'cross-brush' });
      this.brush.matrixAutoUpdate = false;
      stage.add(this.brush);
    }
    // ---- the line of the start: squares across the causeway, a post either side with a lamp — red, then green
    {
      const z = L.at.z - (L.pad - 0.5) * C, parts = new Parts(), p = parts.get('paint');
      for (const s of [-1, 1]) {
        p.tint(0.78, 0.78, 0.74, 1).cylinder(L.at.x + s * (HALF + 0.3), L.deck, z, 0.1, 0.08, 2.5, 8);
        p.tint(0.1, 0.1, 0.11, 1).box(L.at.x + s * (HALF + 0.3) - 0.24, L.deck + 2.5, z - 0.24, L.at.x + s * (HALF + 0.3) + 0.24, L.deck + 3.1, z + 0.24);
      }
      for (let x = -HALF, k = 0; x < HALF - 0.01; x += 0.8, k++) p.tint(...(k % 2 ? [0.08, 0.08, 0.09] : [1.3, 1.25, 1.1]), 1).box(L.at.x + x, L.deck, z - 0.2, L.at.x + Math.min(HALF, x + 0.8), L.deck + 0.014, z + 0.2);
      stage.add(parts.toMeshes(mats, { name: 'cross-line' }));
      const lamp = (tone) => { const q = new Parts(); for (const s of [-1, 1]) q.get('glow').tint(...tone, 1).place(L.at.x + s * (HALF + 0.3), L.deck + 2.8, z).lathe([[0.001, -0.36], [0.28, -0.24], [0.36, 0], [0.28, 0.24], [0.001, 0.36]], 10).pop(); const m = q.toMeshes(mats, { name: 'cross-lamp' }); stage.add(m); return m; };
      this.red = lamp([3.2, 0.2, 0.12]); this.green = lamp([0.2, 3.0, 0.5]);
    }
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(1, 1, 1); this._p = new THREE.Vector3(); this._train = {}; this._place = {};
    this.group.add(stage);
    this.group.updateMatrixWorld(true);
    world.scene.add(this.group);
    return this;
  }

  setBest(rows) { this.best = rows || 0; }
  near(x, z) { return (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < 3.2 * 3.2; }
  /** The start one who asks now would leave with: { n, name, at (ms), wait (s) }. */
  nextStart() { return nextStart(this.clock(), CROSS.every, STARTS); }

  /** Puts everything of the lanes in sight where the run `st` has it at its own time; `time`: for what only bobs and turns. */
  _draw(st, time) {
    const L = CROSS, m = this._m, e = this._e, q = this._q, s = this._s, v = this._p, t = st.clock, here = placeOf(st, this._place);
    const base = Math.floor(here.r) - BEHIND, n = { tiles: [0, 0, 0, 0, 0], wrecks: [0, 0, 0], rafts: [0, 0, 0], engine: 0, carts: 0, lamps: 0, scrap: 0, atoms: 0, arrows: 0 };
    const put = (mesh, i, x, y, z, yaw = 0, pitch = 0) => { if (i >= mesh.instanceMatrix.count) return false; m.compose(v.set(x, y, z), q.setFromEuler(e.set(0, yaw, pitch, 'YXZ')), s); mesh.setMatrixAt(i, m); return true; };
    // (on a jetty, past where it starts to go down: how far under the height of the deck)
    const dip = (x) => { const far = Math.abs(x) * C - RAMP; return far > 0 ? (far / (FAR - RAMP)) * 2.4 : 0; }, slope = Math.atan2(2.4, FAR - RAMP);
    for (let r = base; r < base + ROWS; r++) {
      const row = rowAt(st.course, r), z = L.at.z - r * C, k = row.kind;
      put(this.tiles[k], n.tiles[k]++, L.at.x, L.deck, z, k === BELT && row.dir < 0 ? Math.PI : 0);
      if (k === REST) { for (const b of row.blocks) if (put(this.scrap, n.scrap, L.at.x + b * C, L.deck, z, hash(r, b) * 6.28)) n.scrap++; }
      else if (k === ROAD) {
        thingsAt(row, t, L.reach + 0.5, (a, b, car) => {
          const mesh = this.wrecks[car.len - 1], i = n.wrecks[car.len - 1], x = (a + b) / 2, d = dip(x);
          // (it comes up out of the sea, crosses, and goes down again: nose up on one ramp, nose down on the other)
          if (!put(mesh, i, L.at.x + x * C, L.deck - d, z, row.dir > 0 ? 0 : Math.PI, d > 0 ? (x * row.dir < 0 ? slope : -slope) : 0)) return;
          const tone = TONES[car.tone % TONES.length], rust = 0.72 + 0.28 * hash(r, car.tone + car.len);
          mesh.instanceColor.setXYZ(i, tone[0] * rust, tone[1] * rust, tone[2] * rust);
          n.wrecks[car.len - 1]++;
        });
        if (row.atom !== null && !st.got.has(r) && put(this.atoms, n.atoms, L.at.x + row.atom * C, L.deck + 0.14 + 0.08 * Math.sin(time * 3 + r), z, time * 2.2 + r)) n.atoms++;
      } else if (k === RAIL) {
        const tr = trainAt(row, t, this._train);
        if (tr.warn && Math.sin(time * 16) > 0) for (const side of [-1, 1]) if (put(this.lamps, n.lamps, L.at.x + side * (HALF + 0.9), L.deck + 1.66, z - C / 2 + 0.3)) n.lamps++;
        if (tr.on) for (let i = 0; i < row.len; i++) {
          const along = tr.head - 0.5 - i, x = row.dir * along;
          if (Math.abs(x) > L.reach + 0.5) continue;
          const d = dip(x), tilt = d > 0 ? (along < 0 ? slope : -slope) : 0;
          if (i === 0) { if (put(this.engine, n.engine, L.at.x + x * C, L.deck + 0.08 - d, z, row.dir > 0 ? 0 : Math.PI, tilt)) n.engine++; }
          else if (put(this.carts, n.carts, L.at.x + x * C, L.deck + 0.08 - d, z, row.dir > 0 ? 0 : Math.PI, tilt)) n.carts++;
        }
      } else if (k === GAP) {
        thingsAt(row, t, L.reach + 6, (a, b, raft, i) => { const mesh = this.rafts[raft.len - 2]; if (put(mesh, n.rafts[raft.len - 2], L.at.x + ((a + b) / 2) * C, L.deck + 0.035 * Math.sin(time * 1.7 + r + i * 2.1), z, 0, 0.012 * Math.sin(time * 1.3 + r * 1.7 + i))) n.rafts[raft.len - 2]++; });
      } else {
        const span = L.cols + 0.9, run = row.dir * row.speed * t;
        for (let j = 0; j < 9; j++) { const x = ((((j * (2 * span)) / 9 + run) % (2 * span)) + 2 * span) % (2 * span) - span; if (put(this.arrows, n.arrows, L.at.x + x * C, L.deck, z, row.dir > 0 ? 0 : Math.PI)) n.arrows++; }
      }
    }
    const flush = (mesh, count) => { mesh.count = count; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
    this.tiles.forEach((mesh, k) => flush(mesh, n.tiles[k]));
    this.wrecks.forEach((mesh, k) => flush(mesh, n.wrecks[k]));
    this.rafts.forEach((mesh, k) => flush(mesh, n.rafts[k]));
    flush(this.engine, n.engine); flush(this.carts, n.carts); flush(this.lamps, n.lamps); flush(this.scrap, n.scrap); flush(this.atoms, n.atoms); flush(this.arrows, n.arrows);
    // the sweeper, and its brush
    const sz = L.at.z - st.sweep * C;
    this.sweeper.matrix.makeTranslation(L.at.x, L.deck, sz); this.sweeper.matrixWorldNeedsUpdate = true;
    this.brush.matrix.makeRotationX(-time * 9).setPosition(L.at.x, L.deck + 0.5, sz - 0.25); this.brush.matrixWorldNeedsUpdate = true;
    this.red.visible = t < 0; this.green.visible = t >= 0;
  }

  update() {
    const s = this.session;
    this.stage.visible = !!s;
    if (s) this._draw(s.state, this.clock() / 1000);
  }

  /**
   * A run is asked for: the player is put on the first rows of the causeway and may hop about them until the next
   * start leaves. `io`: { play, note, splash, mates }. Returns the session — the driver of the player (see
   * src/extras/plug.js): step, camera, line, over (`score`: the lanes crossed), ended, drop, close, auto.
   */
  open(player, io) {
    const L = CROSS, start = this.nextStart(), events = [], input = { dir: 0 }, back = this.gate;
    const st = startRun(start.n, Math.max(0, (start.at - this.clock()) / 1000));
    const S = { gone: false, last: 9, after: 0, acc: 0, sunk: 0, cr: 0, cx: 0, near: false, told: 0, place: {} };
    const session = {
      game: this, over: false, ended: false, score: 0, line: '', start, riding: false, anim: ANIM.idle, state: st, auto: false,
      // (what the others are told of this run, with its start: still going, or out; and how far one has come)
      tell: () => [st.over ? 0 : 1, st.best],
      step: (dt, pl, control) => {
        const inp = pl.input, real = (this.clock() - start.at) / 1000;
        if (!S.gone) {
          const wait = -real;
          if (Math.ceil(wait) !== S.last && wait > 0 && wait <= 3) { S.last = Math.ceil(wait); io.play('tick'); }
          if (wait <= 0) { S.gone = true; io.play('start'); }
        }
        // (the time of the run is the clock everybody shares, not a count of this browser's frames: all who left
        // with one start see the same traffic at the same moment, and a browser that stutters catches up)
        const due = st.over ? 0 : clamp(real - st.clock, 0, 0.25);
        if (session.auto) {
          S.acc += due;
          while (S.acc >= L.step && !st.over) { S.acc -= L.step; botInput(st, input); stepRun(st, L.step, input, events); }
        } else if (!st.over) {
          const mx = control ? inp.move.x : 0, my = control ? inp.move.y : 0, ax = Math.abs(mx), ay = Math.abs(my);
          input.dir = control && inp.jump ? AHEAD : Math.max(ax, ay) < 0.45 ? 0 : ay >= ax ? (my > 0 ? AHEAD : BACK) : mx > 0 ? RIGHT : LEFT;
          stepRun(st, due, input, events);
        }
        for (const e of events) this._tell(e, io, st);
        events.length = 0;
        // (the sweeper right behind: said once each time it comes close)
        const close = !st.over && S.gone && st.r - st.sweep < 3.5;
        if (close && !S.near) { io.play('bell', { volume: 0.7 }); io.note('The sweeper is right behind you: move on!', 2200); }
        S.near = close;
        if (st.over) {
          S.after += dt;
          if (st.why === 'splash' || st.why === 'carried') S.sunk = Math.min(1.9, S.sunk + dt * 1.6);
          if (!session.over) { session.over = true; session.score = st.best; }
          if (S.after > 2.4) session.ended = true;
        }
        const P = placeOf(st, S.place), row = rowAt(st.course, st.r);
        // (on a pontoon one stands on its planks, which bob; in a hop one is in the air)
        const bob = !st.hop && row.kind === GAP ? 0.035 * Math.sin((this.clock() / 1000) * 1.7 + st.r) : 0;
        pl.pos.set(L.at.x + P.x * C, L.deck + 0.55 * P.up + bob - S.sunk, L.at.z - P.r * C);
        pl.yaw = YAW[st.face] ?? Math.PI; pl.pitch = 0; pl.roll = 0;
        pl.speed = st.hop ? C / L.hop : 0; pl.grounded = !st.hop;
        session.anim = st.over ? (S.sunk > 0 ? ANIM.swim : ANIM.dead) : st.hop ? ANIM.jump : ANIM.idle;
        // (while nothing touches one after a battery was spent, one's robot blinks)
        session.unseen = st.safe > 0 && Math.sin((this.clock() / 1000) * 30) > 0.2;
        const ahead = io.mates?.().reduce((a, o) => (o.d?.[1] > (a?.d?.[1] ?? -1) ? o : a), null);
        const race = ahead ? (ahead.d[1] > st.best ? ` · ${ahead.peer.name} is ${ahead.d[1] - st.best} ahead` : ahead.d[1] < st.best ? ` · you lead by ${st.best - ahead.d[1]}` : ' · level with the others') : '';
        session.line = st.over ? `${L.name} · ${st.best} lane${st.best === 1 ? '' : 's'} · ${WORDS[st.why] || 'over'}`
          : !S.gone ? `${L.name} · ${start.name} start in ${Math.max(1, Math.ceil(-real))}…`
            : `${st.best} lane${st.best === 1 ? '' : 's'}${st.spare ? ' · a spare battery' : ''}${this.best ? ` · best ${this.best}` : ''}${race}`;
      },
      /** The camera: behind the robot and high over the causeway, a dozen lanes ahead in view; it follows smoothly, and leans a little after the robot. */
      camera: (cam, dt) => {
        const tall = cam.aspect < 1, P = placeOf(st, S.place), k = 1 - Math.exp(-Math.min(dt, 0.1) * 7);
        S.cr += (P.r - S.cr) * k; S.cx += (P.x * (tall ? 0.8 : 0.5) - S.cx) * k;
        const lx = L.at.x + S.cx * C, lz = L.at.z - (S.cr + (tall ? 3.4 : 2.6)) * C;
        cam.position.set(lx + (tall ? 0 : 2.4), L.deck + (tall ? 21 : 17), lz + (tall ? 14 : 13.5));
        cam.up.set(0, 1, 0); cam.lookAt(lx, L.deck, lz);
        return tall ? 62 : 44;
      },
      /** The run is over (or left): the player is put back before the arch, on the meadow. */
      drop: (pl) => { pl.driver = null; pl.riding = false; pl.pitch = 0; pl.roll = 0; pl.teleport(back.x, back.z, back.yaw + Math.PI, back.y); session.close(); },
      close: () => { if (this.session === session) { this.session = null; this.stage.visible = false; } },
    };
    this.session = session;
    session.step(0, player, false);
    S.cr = st.r; S.cx = 0;
    this.stage.visible = true;
    this._draw(st, this.clock() / 1000);
    return session;
  }

  _tell(e, io, st) {
    const L = CROSS;
    if (e.type === 'hop') io.play('jump', { volume: 0.32 });
    else if (e.type === 'bump') io.play('land', { volume: 0.3 });
    else if (e.type === 'atom') { io.play('pick'); io.note('A spare battery: the next mishap sets you back on the last strip instead of ending the run.', 3600); }
    else if (e.type === 'saved') { io.play('whack', { volume: 0.7 }); io.note(`${WORDS[e.why] || 'Out'} — your spare battery puts you back on your feet.`, 3000); }
    else if (e.type === 'row' && e.row > 0 && e.row % 25 === 0) io.play('bell', { volume: 0.5 });
    else if (e.type === 'out') {
      io.play(e.why === 'splash' || e.why === 'carried' ? 'land' : 'whack');
      io.play('fail');
      if (e.why === 'splash' || e.why === 'carried') io.splash?.(L.at.x + st.x * C, 0, L.at.z - st.r * C, 1.2);
      io.note(`${WORDS[e.why] || 'Out'}! ${e.best} lane${e.best === 1 ? '' : 's'} crossed.`, 3400);
    }
  }
}
