// What a fight looks like besides the machines themselves: what is thrown and what it leaves behind it, what bursts,
// lightning, blows, domes, ground that burns, the numbers that fly off a hit. Each is put together here from a few
// plain things: ribbons and shells (./Vfx.js: two meshes, whatever their number), the world's own pool of sparks
// (world/effects/Sparks.js — its `_spawn` is used as it is), marks on the ground (one instanced mesh), and for the
// numbers a few elements of the page, reused. Nothing here decides anything: it is told what happened.
import * as THREE from 'three';
import { Vfx, trail, jagged } from './Vfx.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
/**
 * The colours of what a power is made of: [r, g, b] of its heart, of its edge, of what is left when it cools — as
 * light, before the picture's own tone curve (which is why they look so strong here: a red of 1.2 with a tenth of
 * green is the orange of a flame once drawn).
 */
const ELEMENT = {
  fire: { core: [1.7, 0.85, 0.14], edge: [1.25, 0.13, 0.006], dark: [0.2, 0.02, 0.005] },
  burn: { core: [1.5, 0.5, 0.05], edge: [1.0, 0.1, 0.005], dark: [0.2, 0.02, 0.005] },
  corrupt: { core: [1.5, 0.5, 1.7], edge: [0.5, 0.03, 1.25], dark: [0.09, 0.0, 0.24] },
  lightning: { core: [0.8, 1.2, 1.8], edge: [0.04, 0.24, 1.6], dark: [0.02, 0.05, 0.45] },
  force: { core: [1.7, 1.3, 0.45], edge: [1.3, 0.45, 0.02], dark: [0.3, 0.1, 0.01] },
  mend: { core: [0.7, 1.7, 0.6], edge: [0.06, 1.1, 0.16], dark: [0.0, 0.22, 0.04] },
  frost: { core: [1.5, 1.75, 1.9], edge: [0.3, 0.8, 1.55], dark: [0.05, 0.16, 0.42] },
  void: { core: [0.55, 1.75, 1.25], edge: [0.02, 0.75, 0.55], dark: [0.0, 0.14, 0.11] },
};
export const WHIRL = 13; // how fast who turns on itself turns, radians a second (its blades of light, and the robot: see Fight)
const CLOUD = { edge: [0.008, 0.01, 0.02], heart: [0.042, 0.05, 0.088] }; // a storm cloud: slate, nearly black where it is torn (light before the tone curve, like every colour here)

const RING_VERT = /* glsl */ `
in vec4 iRing; // rgb, and how visible
in vec2 iKind; // x: 0 a ring that closes in (what is about to fall), 1 ground that burns, 2 a wave going out, 3 a lane something will come down; y: its progress (0 to 1)
out vec2 vUv;
out vec4 vRing;
out vec2 vKind;
void main() {
  vUv = position.xz * 2.0;
  vRing = iRing;
  vKind = iKind;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
}
`;
const RING_FRAG = /* glsl */ `
uniform float uTime;
in vec2 vUv;
in vec4 vRing;
in vec2 vKind;
void main() {
  float d = length(vUv), a = 0.0;
  if (vKind.x > 2.5) {
    // a lane: its two sides, its far end, and a front that runs down it as the moment comes
    vec2 q = abs(vUv);
    float along = vUv.y * 0.5 + 0.5;
    a = smoothstep(0.8, 0.95, q.x) * 0.85 + smoothstep(0.97, 0.995, along) * 0.8 + smoothstep(0.035, 0.0, abs(along - vKind.y)) * 0.9 + 0.1 + 0.14 * step(along, vKind.y);
  } else if (d > 1.0) discard;
  else if (vKind.x < 0.5) {
    // the edge of where it will fall, and a second ring closing in on it as the moment comes
    float inner = 1.0 - vKind.y;
    a = smoothstep(0.9, 0.96, d) + smoothstep(0.05, 0.0, abs(d - inner)) * 0.9 + 0.12;
  } else if (vKind.x < 1.5) {
    float flick = 0.6 + 0.4 * sin(uTime * 9.0 + atan(vUv.y, vUv.x) * 5.0 + d * 7.0);
    a = (smoothstep(1.0, 0.75, d) * 0.35 + smoothstep(0.86, 0.97, d) * 0.6) * flick * (1.0 - smoothstep(0.8, 1.0, vKind.y));
  } else {
    a = smoothstep(0.08, 0.0, abs(d - vKind.y)) * (1.0 - vKind.y);
  }
  a *= vRing.a;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vRing.rgb * a, a * 0.6);
}
`;

const MAX_RINGS = 24, MAX_NUMBERS = 28;
const _m = new THREE.Matrix4();

export class Fx {
  constructor({ scene, world, ui, camera, engine }) {
    this.world = world; this.camera = camera; this.engine = engine;
    this.sparks = world.sparks;
    this.vfx = new Vfx(scene);
    this.time = 0;
    this.shots = new Map(); // what is in flight: id → { x, y, z, dx, dy, dz, speed, left, el, size, ball, glow, tail }
    this.orbs = new Map(); // balls that roll, told where they are at each step of the rules: id → { … }
    this.beams = new Map(); // lashes held: who → { … }
    this.auras = []; // what stays with somebody for a while: { until, tick(dt), end() }
    this.storms = new Map(); // the storms that ride over somebody: who → its aura (see storm)
    this.rods = new Map(); // the rods of lightning planted in the ground: its own name → its aura (see rod)
    this.whirls = new Map(); // who is turning, blades of light round it: who → its aura (see whirl)
    this.soon = []; // what is to happen in a moment: { at, fn }
    this.stops = null; // (s, how far it goes this frame) → does it meet something on the way? Given by the fight.
    // marks on the ground
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.ringCol = new Float32Array(MAX_RINGS * 4); this.ringKind = new Float32Array(MAX_RINGS * 2);
    geo.setAttribute('iRing', new THREE.InstancedBufferAttribute(this.ringCol, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('iKind', new THREE.InstancedBufferAttribute(this.ringKind, 2).setUsage(THREE.DynamicDrawUsage));
    this.uniforms = { uTime: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: RING_VERT, fragmentShader: RING_FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.rings = new THREE.InstancedMesh(geo, mat, MAX_RINGS);
    this.rings.name = 'rpg-rings'; this.rings.frustumCulled = false; this.rings.matrixAutoUpdate = false; this.rings.renderOrder = 4; this.rings.count = 0;
    this.rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.rings);
    this.marks = []; // { kind, x, y, z, r, t, T, col }
    // numbers
    this.layer = document.createElement('div');
    this.layer.className = 'rpg-numbers';
    ui.append(this.layer);
    this.numbers = Array.from({ length: MAX_NUMBERS }, () => { const el = document.createElement('b'); el.style.display = 'none'; this.layer.append(el); return { el, on: false, t: 0, T: 0.9, x: 0, y: 0, z: 0, vx: 0 }; });
    this.nextNumber = 0;
    this.shake = 0;
    this._v = new THREE.Vector3();
  }

  spark(o) { return this.sparks._spawn(o); }
  /** The colours of an element, for who draws something of its own. */
  colors(el) { return ELEMENT[el] || ELEMENT.fire; }
  /** In `s` seconds, `fn`. */
  _after(s, fn) { this.soon.push({ at: this.time + s, fn }); }
  _ground(x, z, y) { const g = this.world.data.heightAt(x, z); return Math.abs(g - y) < 6 ? g : y; }
  _near(x, z) { return Math.max(0, 1 - Math.hypot(x - this.camera.position.x, z - this.camera.position.z) / 45); }

  // ------------------------------------------------------------------------------------------------ what is thrown
  /** Something is thrown: a ball of what it is made of, and what it leaves behind it — drawn flying until the rules say where it ended (end). */
  shot(id, x, y, z, dx, dy, dz, speed, range, el = 'fire', size = 0.5) {
    const c = ELEMENT[el] || ELEMENT.fire, v = this.vfx;
    this.shots.set(id, { x, y, z, dx, dy, dz, speed, left: range, el, size,
      ball: v.shell({ x, y, z, r0: size * 0.5, r1: size, grow: 0.08, kind: 0, colA: c.edge, colB: c.core, held: true }),
      glow: v.shell({ x, y, z, r0: size * 2.6, r1: size * 2.6, kind: 3, colA: c.edge, colB: c.core, held: true, alpha: 0.5 }),
      tail: v.ribbon({ n: 14, width: size * 2.2, taper: [0.85, 0.04], kind: 0, colA: c.edge, colB: c.core, held: true }) });
    for (let k = 0; k < 5; k++) this.spark({ x, y, z, vx: dx * 4 + rnd(-2, 2), vy: dy * 4 + rnd(-1, 2), vz: dz * 4 + rnd(-2, 2), life: rnd(0.12, 0.25), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2.6, size: rnd(0.12, 0.3), drag: 3 });
  }
  /** …it ended there (or was never seen leaving: nothing happens). */
  end(id) {
    const s = this.shots.get(id), o = this.orbs.get(id);
    if (s) { this._drop(s); this.shots.delete(id); }
    if (o) {
      this.orbs.delete(id);
      for (const k of [o.ball, o.glow]) this.vfx.release(k, 0.2);
      for (const a of o.arcs) for (const r of a.bolt) this.vfx.release(r, 0.1);
      this.vfx.shell({ x: o.x, y: o.y, z: o.z, r0: 0.6, r1: 3, kind: 1, colA: o.c.edge, colB: o.c.core, life: 0.3, ease: 0.7 });
      this.chip(o.x, o.y, o.z, 'lightning', 10);
    }
  }
  _drop(s) { if (s.ball) s.ball.dead = true; if (s.glow) s.glow.dead = true; this.vfx.release(s.tail, 0.3); }

  /** A ball that rolls on, slowly: a heart that boils, and small lightning crawling round it. roll() says where it is, at each step of the rules. */
  orb(id, x, y, z, el = 'lightning') {
    const c = ELEMENT[el] || ELEMENT.lightning, v = this.vfx;
    const o = { x, y, z, fx: x, fy: y, fz: z, tx: x, ty: y, tz: z, k: 1, c, at: [x, y, z], arcs: [],
      ball: v.shell({ x, y, z, r0: 0.3, r1: 0.95, grow: 0.3, kind: 0, colA: c.dark, colB: c.core, held: true }),
      glow: v.shell({ x, y, z, r0: 1.9, r1: 1.9, kind: 3, colA: c.edge, colB: c.edge, held: true, alpha: 0.45 }) };
    for (let k = 0; k < 3; k++) { const a = { end: [x, y, z], off: [0, 0, 0], next: 0 }; a.bolt = this._bolt(o.at, a.end, 0.4, 0.4, c, 9, true); o.arcs.push(a); }
    this.orbs.set(id, o);
  }
  roll(id, x, y, z) { const o = this.orbs.get(id); if (!o) return; o.fx = o.x; o.fy = o.y; o.fz = o.z; o.tx = x; o.ty = y; o.tz = z; o.k = 0; }

  // ------------------------------------------------------------------------------------------------ what bursts
  /** A flame thrown out from a point along (dx, dy, dz): its tip flies `len` m and slows, its foot stays. */
  _tongue(x, y, z, dx, dy, dz, len, width, c, life, late = 0) {
    const n = 8, bend = rnd(-0.5, 0.5);
    return this.vfx.ribbon({ n, width, taper: [0.3, 1], kind: 0, colA: c.edge, colB: c.core, life: life + late,
      step: (r, dt, t) => {
        const k = 1 - (1 - Math.min(1, Math.max(0, t - late) / (life * 0.7))) ** 2, p = r.pts;
        for (let i = 0; i < n; i++) { const u = k * (1 - i / (n - 1)) * len, w = Math.sin((u / len) * Math.PI) * bend; p[i * 3] = x + dx * u - dz * w; p[i * 3 + 1] = y + dy * u + (u / len) * (u / len) * 0.6; p[i * 3 + 2] = z + dz * u + dx * w; }
      } });
  }
  /** A burst: `r` m wide — a ball of fire that swells and is eaten away, the wave it pushes, flames thrown out of it. */
  burst(x, y, z, r, el = 'fire') {
    const c = ELEMENT[el] || ELEMENT.fire, v = this.vfx, big = r >= 5;
    v.shell({ x, y, z, r0: r * 0.3, r1: r * 0.92, kind: 0, colA: c.edge, colB: c.core, life: 0.42 + r * 0.035, ease: 0.42 });
    v.shell({ x, y: y + r * 0.12, z, r0: r * 0.25, r1: r * 1.05, kind: 0, colA: c.dark, colB: c.edge, life: 0.65 + r * 0.05, ease: 0.6, alpha: 0.85, step: (s, dt) => { s.y += dt * (0.5 + r * 0.22); } });
    v.shell({ x, y, z, r0: r * 0.3, r1: r * 1.5, kind: 1, colA: c.edge, colB: c.core, life: 0.3, ease: 0.7 });
    v.shell({ x, y, z, r0: r * 0.9, r1: r * 0.4, kind: 3, colA: c.edge, colB: c.core, life: 0.14, ease: 1 });
    const n = Math.min(10, Math.round(4 + r));
    for (let k = 0; k < n; k++) { const a = rnd(0, TAU), up = rnd(0.1, 1.2), h = Math.cos(up); this._tongue(x, y, z, Math.cos(a) * h, Math.sin(up), Math.sin(a) * h, r * rnd(0.8, 1.35), r * 0.34, c, rnd(0.3, 0.5)); }
    if (big) {
      // (a large one: a column of fire stands up out of it, and its wave runs along the ground)
      for (let k = 0; k < 5; k++) { const a = rnd(0, TAU); this._tongue(x + Math.cos(a) * r * 0.15, y, z + Math.sin(a) * r * 0.15, Math.cos(a) * 0.12, 1, Math.sin(a) * 0.12, r * rnd(1.1, 1.7), r * 0.3, c, rnd(0.55, 0.8), rnd(0, 0.12)); }
      v.shell({ x, y, z, r0: r * 0.5, r1: r * 2.2, kind: 1, sy: 0.28, colA: c.edge, colB: c.core, life: 0.45, ease: 0.7 });
    }
    const m = Math.round(6 + r * 4);
    for (let k = 0; k < m; k++) {
      const a = rnd(0, TAU), u = rnd(-0.2, 1), s = Math.sqrt(1 - Math.min(1, u * u)), sp = rnd(0.4, 1) * (2 + r * 2.4), hot = Math.random();
      this.spark({ x, y, z, vx: Math.cos(a) * s * sp, vy: u * sp * 0.8 + 1, vz: Math.sin(a) * s * sp, life: rnd(0.3, 0.7), r: c.edge[0] + (c.core[0] - c.edge[0]) * hot, g: c.edge[1] + (c.core[1] - c.edge[1]) * hot, b: c.edge[2] + (c.core[2] - c.edge[2]) * hot, glow: 1.4 + hot * 0.8, size: rnd(0.1, 0.26) * (0.8 + r * 0.1), drag: 1.6, grav: 5 });
    }
    if (r >= 3) for (let k = 0; k < 8; k++) { const a = rnd(0, TAU), d = rnd(0, r * 0.4); this.spark({ x: x + Math.cos(a) * d, y: y + rnd(0, 0.6), z: z + Math.sin(a) * d, vx: Math.cos(a) * 0.6, vy: rnd(1.2, 2.4), vz: Math.sin(a) * 0.6, life: rnd(0.7, 1.2), r: 0.2, g: 0.18, b: 0.18, glow: 0.85, size: rnd(0.8, 1.5), drag: 1 }); }
    if (r >= 1.5) this.mark(2, x, y - 0.3, z, r * 1.15, 0.35, c.edge);
    this.shake = Math.max(this.shake, Math.min(0.5, r * 0.05) * this._near(x, z));
  }
  /** A small hit on something: a few sparks thrown off it. */
  chip(x, y, z, el = 'fire', n = 5) {
    const c = ELEMENT[el] || ELEMENT.fire;
    for (let k = 0; k < n; k++) this.spark({ x, y, z, vx: rnd(-3, 3), vy: rnd(0.5, 4), vz: rnd(-3, 3), life: rnd(0.15, 0.35), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2.2, size: rnd(0.08, 0.2), grav: 9, drag: 1 });
  }
  /** What is thrown lands on something: a small burst of what it is made of. */
  pop(x, y, z, el = 'fire', size = 0.4) {
    const c = ELEMENT[el] || ELEMENT.fire;
    this.vfx.shell({ x, y, z, r0: size * 0.6, r1: size * 2.6, kind: 0, colA: c.edge, colB: c.core, life: 0.26, ease: 0.5 });
    this.vfx.shell({ x, y, z, r0: size, r1: size * 4, kind: 1, colA: c.edge, colB: c.core, life: 0.2, ease: 0.7 });
    this.chip(x, y, z, el, 6);
  }
  /** A machine falls apart: its light goes out in a burst, scraps of it fly. */
  wreck(x, y, z, size = 1) {
    const c = ELEMENT.corrupt, v = this.vfx;
    v.shell({ x, y, z, r0: 0.35 * size, r1: 1.5 * size, kind: 0, colA: c.dark, colB: c.core, life: 0.36, ease: 0.5 });
    v.shell({ x, y, z, r0: 0.5 * size, r1: 2.6 * size, kind: 1, colA: c.edge, colB: c.core, life: 0.26, ease: 0.7 });
    for (let k = 0; k < 4; k++) { const a = rnd(0, TAU), up = rnd(0.3, 1.2), h = Math.cos(up); this._tongue(x, y, z, Math.cos(a) * h, Math.sin(up), Math.sin(a) * h, rnd(1.2, 2.2) * size, 0.5 * size, c, rnd(0.25, 0.4)); }
    for (let k = 0; k < 10; k++) { const a = rnd(0, TAU), sp = rnd(1.5, 5) * size; this.spark({ x, y, z, vx: Math.cos(a) * sp, vy: rnd(1.5, 5), vz: Math.sin(a) * sp, life: rnd(0.35, 0.8), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2.4, size: rnd(0.1, 0.3) * size, grav: 7, drag: 0.8 }); }
    for (let k = 0; k < 9; k++) { const a = rnd(0, TAU), sp = rnd(1, 3.5) * size; this.spark({ x, y, z, vx: Math.cos(a) * sp, vy: rnd(2, 5.5), vz: Math.sin(a) * sp, life: rnd(0.6, 1.1), r: 0.16, g: 0.15, b: 0.2, glow: 0.95, size: rnd(0.14, 0.3) * size, kind: 1, grav: 11, drag: 0.4 }); }
  }
  /** A wave thrown out along the ground round a point: `r` m. */
  ring(x, y, z, r, el = 'lightning') {
    const c = ELEMENT[el] || ELEMENT.lightning, n = Math.round(10 + r * 3);
    this.vfx.shell({ x, y, z, r0: 0.4, r1: r, kind: 1, sy: 0.3, colA: c.edge, colB: c.core, life: 0.36, ease: 0.6 });
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU + rnd(-0.1, 0.1), sp = r * rnd(2.2, 3.2); this.spark({ x, y: y + rnd(0, 0.5), z, vx: Math.cos(a) * sp, vy: rnd(0, 1.5), vz: Math.sin(a) * sp, life: rnd(0.25, 0.4), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2, size: rnd(0.14, 0.3), drag: 2.6 }); }
    this.mark(2, x, y - 0.3, z, r, 0.4, c.edge);
  }

  // ------------------------------------------------------------------------------------------------ fire
  /** A sheet of flame thrown out in front: `half` radians either side of `yaw`, as far as `reach` m — walls of it that run out along the ground, one behind the other. */
  fan(x, y, z, yaw, half, reach, el = 'fire') {
    const c = ELEMENT[el] || ELEMENT.fire, n = 16, foot = y - 1.1;
    for (let k = 0; k < 3; k++) {
      const late = k * 0.07, tall = 2.6 - k * 0.5;
      this.vfx.ribbon({ n, width: tall, taper: [1, 1], kind: 3, stand: true, colA: c.edge, colB: c.core, life: 0.52 + late, from: 0.2 + late,
        step: (r, dt, t) => {
          const u = Math.min(1, Math.max(0, t - late) / 0.36), d = 0.8 + (reach - 0.8) * (1 - (1 - u) ** 2), p = r.pts;
          r.width = tall * (0.35 + u * 0.65);
          for (let i = 0; i < n; i++) { const a = yaw - half * 1.1 + (2.2 * half * i) / (n - 1), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; p[i * 3] = px; p[i * 3 + 1] = this._ground(px, pz, foot) - 0.1; p[i * 3 + 2] = pz; }
        } });
    }
    for (let k = 0; k < 7; k++) { const a = yaw + rnd(-half, half), up = rnd(0.05, 0.3), h = Math.cos(up); this._tongue(x, y - 0.3, z, Math.sin(a) * h, Math.sin(up), Math.cos(a) * h, reach * rnd(0.6, 1.05), 1.2, c, rnd(0.32, 0.5), rnd(0, 0.08)); }
    for (let k = 0; k < 18; k++) { const a = yaw + rnd(-half, half), sp = reach * rnd(1.6, 3.2), hot = Math.random(); this.spark({ x, y: y - 0.3 + rnd(0, 0.5), z, vx: Math.sin(a) * sp, vy: rnd(0, 1.5), vz: Math.cos(a) * sp, life: rnd(0.3, 0.55), r: 1, g: 0.25 + hot * 0.45, b: 0.03 + hot * 0.15, glow: 1.5 + hot * 0.6, size: rnd(0.12, 0.3), drag: 2.2 }); }
  }
  /** A ball of fire comes down out of the sky on (x, y, z), in `T` s: burst() is told when it lands. */
  meteor(x, y, z, T) {
    const c = ELEMENT.fire, v = this.vfx, fx = x - 10, fy = y + 30, fz = z - 6;
    const head = v.shell({ x: fx, y: fy, z: fz, r0: 1.1, r1: 1.1, kind: 0, colA: c.edge, colB: c.core, held: true });
    if (!head) return;
    const glow = v.shell({ x: fx, y: fy, z: fz, r0: 3, r1: 3, kind: 3, colA: c.edge, colB: c.core, held: true, alpha: 0.6 });
    const tail = v.ribbon({ n: 18, width: 2.6, taper: [0.9, 0.04], kind: 0, colA: c.edge, colB: c.core, held: true });
    const heart = v.ribbon({ n: 12, width: 0.9, taper: [1, 0], kind: 2, colA: c.core, colB: c.core, held: true });
    head.step = (s) => {
      const k = Math.min(1, s.t / T);
      s.x = fx + (x - fx) * k; s.y = fy + (y - fy) * k; s.z = fz + (z - fz) * k;
      if (glow) { glow.x = s.x; glow.y = s.y; glow.z = s.z; }
      if (tail) trail(tail, s.x, s.y, s.z, 1.4);
      if (heart) trail(heart, s.x, s.y, s.z, 1.1);
      if (Math.random() < 0.6) this.spark({ x: s.x + rnd(-0.5, 0.5), y: s.y + rnd(-0.5, 0.5), z: s.z + rnd(-0.5, 0.5), vx: rnd(-1, 1), vy: rnd(0, 2), vz: rnd(-1, 1), life: rnd(0.3, 0.6), r: 1, g: rnd(0.5, 0.9), b: 0.15, glow: 2.4, size: rnd(0.15, 0.4), drag: 1 });
      if (k >= 1) { s.dead = true; if (glow) glow.dead = true; v.release(tail, 0.4); v.release(heart, 0.2); }
    };
  }
  /** A flame that stands on the ground for a moment (ground that burns is many of these). */
  _flame(x, y, z, tall) {
    const c = ELEMENT.fire, n = 6, lean = rnd(-0.4, 0.4), turn = rnd(0, TAU);
    this.vfx.ribbon({ n, width: tall * 0.8, taper: [0.1, 1], kind: 0, colA: c.edge, colB: c.core, life: rnd(0.45, 0.7),
      step: (r, dt, t) => { const k = Math.min(1, t / 0.18), p = r.pts; for (let i = 0; i < n; i++) { const u = 1 - i / (n - 1), sway = Math.sin(t * 7 + u * 2.5 + turn) * 0.18 * u + lean * u * u; p[i * 3] = x + Math.cos(turn) * sway; p[i * 3 + 1] = y + u * tall * k; p[i * 3 + 2] = z + Math.sin(turn) * sway; } } });
  }

  /**
   * A wall of fire between two places on the ground, for `T` s. It runs out from its middle to its two ends as it
   * rises: two lines of fire, a tall one of deep orange behind a lower, hotter one, on a foot of white heat. Flames
   * leap out of it, embers go up.
   */
  wall(x1, z1, x2, z2, y, T, el = 'fire') {
    const c = ELEMENT[el] || ELEMENT.fire, deep = el === 'fire' ? ELEMENT.burn : c, v = this.vfx, n = 18, len = Math.hypot(x2 - x1, z2 - z1) || 1, nx = (z2 - z1) / len, nz = -(x2 - x1) / len;
    const at = (u, off) => { const px = x1 + (x2 - x1) * u + nx * off, pz = z1 + (z2 - z1) * u + nz * off; return [px, this._ground(px, pz, y), pz]; };
    const made = [];
    // (its points, once it has run out to its ends, are where they stay: the ground is not asked again)
    const laid = (r, off, lift, tall) => {
      if (!r) return;
      let whole = false;
      r.step = (q, dt, t) => {
        if (tall) q.width = tall * Math.min(1, t / 0.45) * (1 + 0.04 * Math.sin(t * 7 + q.seed));
        if (whole) return;
        const run = Math.min(1, t / 0.28), p = q.pts;
        for (let i = 0; i < n; i++) { const a = at(0.5 + (i / (n - 1) - 0.5) * run, off); p[i * 3] = a[0]; p[i * 3 + 1] = a[1] + lift; p[i * 3 + 2] = a[2]; }
        whole = run >= 1;
      };
      r.step(r, 0, 0);
      made.push(r);
    };
    laid(v.ribbon({ n, width: 0.1, taper: [1, 1], kind: 4, stand: true, colA: deep.edge, colB: deep.core, held: true }), -0.3, -0.2, 5.2);
    laid(v.ribbon({ n, width: 0.1, taper: [1, 1], kind: 4, stand: true, colA: c.edge, colB: c.core, held: true }), 0.25, -0.2, 3.7);
    laid(v.ribbon({ n, width: 1.3, taper: [1, 1], kind: 2, flat: true, colA: c.core, colB: [2.4, 1.9, 0.9], held: true, alpha: 0.9 }), 0, 0.14, 0);
    let next = 0.3;
    this.auras.push({ until: this.time + T,
      tick: (dt) => {
        if ((next -= dt) > 0) return;
        next = 0.14;
        // (a flame leaps out of it somewhere along it, embers go up)
        const a = at(rnd(0.06, 0.94), rnd(-0.3, 0.3));
        this._flame(a[0], a[1], a[2], rnd(2.6, 4.6));
        for (let k = 0; k < 3; k++) { const b = at(Math.random(), rnd(-0.4, 0.4)), hot = Math.random(); this.spark({ x: b[0], y: b[1] + rnd(0.5, 3), z: b[2], vx: rnd(-0.6, 0.6), vy: rnd(2, 5.5), vz: rnd(-0.6, 0.6), life: rnd(0.5, 1.1), r: 1, g: 0.3 + hot * 0.45, b: 0.03 + hot * 0.15, glow: 1.6 + hot * 0.6, size: rnd(0.07, 0.15), drag: 0.7 }); }
      },
      end: () => { for (const r of made) v.release(r, 0.6); } });
    // (it catches: a burst of flames all along it)
    for (let k = 0; k < 7; k++) { const a = at((k + 0.5) / 7, 0); this._after(0.03 * Math.abs(k - 3), () => this._flame(a[0], a[1], a[2], rnd(3, 4.6))); }
  }

  // ------------------------------------------------------------------------------------------------ lightning
  /**
   * A bolt between two points, that writhes for as long as it lasts — a thick one and a thin one. `a`, `b`: [x, y, z],
   * read again and again: they may move. `amp`: how far it strays, m. → the two ribbons
   */
  _bolt(a, b, width, amp, c, life = 0.28, held = false) {
    const one = (w, k, n) => this.vfx.ribbon({ n, width: w, taper: [1, 1], kind: 1, colA: c.edge, colB: c.core, life, held, last: -1,
      step: (r) => {
        if (r.t - r.last >= 0.045) { r.last = r.t; jagged(r, a[0], a[1], a[2], b[0], b[1], b[2], amp * k); return; }
        const p = r.pts, e = (r.n - 1) * 3; // (between two writhings, its ends still follow)
        p[0] = a[0]; p[1] = a[1]; p[2] = a[2]; p[e] = b[0]; p[e + 1] = b[1]; p[e + 2] = b[2];
      } });
    return [one(width, 1, 14), one(width * 0.55, 1.6, 10)].filter(Boolean);
  }
  /** Lightning along a way: from point to point (`pts`: [[x, y, z], …]), gone in a blink. */
  arc(pts, el = 'lightning', width = 0.75) {
    const c = ELEMENT[el] || ELEMENT.lightning;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      this._bolt(a, b, width, Math.min(0.8, 0.15 + d * 0.04), c);
      this.vfx.shell({ x: b[0], y: b[1], z: b[2], r0: 0.4, r1: 1.1, kind: 0, colA: c.dark, colB: c.core, life: 0.26, ease: 0.5 });
      this.vfx.shell({ x: b[0], y: b[1], z: b[2], r0: 1.4, r1: 0.5, kind: 3, colA: c.edge, colB: c.edge, life: 0.22, ease: 1 });
      this.chip(b[0], b[1], b[2], el, 4);
    }
  }
  /**
   * Lightning out of the sky on (x, y, z): the bolt, its branches, and what it does to the ground — `r` m. `from`:
   * [x, y, z] — it leaves from there instead (the cloud of a storm: a shorter bolt, one of many — the picture
   * shakes less).
   */
  thunder(x, y, z, r, el = 'lightning', from = null) {
    const c = ELEMENT[el] || ELEMENT.lightning, v = this.vfx, top = from || [x + rnd(-5, 5), y + 34, z + rnd(-5, 5)], foot = [x, y, z];
    const tall = Math.min(1, Math.hypot(top[0] - x, top[1] - y, top[2] - z) / 34), k0 = 0.35 + 0.65 * tall; // (a short bolt strays less)
    this._bolt(top, foot, from ? 1.1 : 1.6, 2.4 * k0, c, from ? 0.3 : 0.42);
    for (let k = 0; k < (from ? 2 : 3); k++) {
      const u = rnd(0.25, 0.7), a = [top[0] + (x - top[0]) * u, top[1] + (y - top[1]) * u, top[2] + (z - top[2]) * u];
      this._bolt(a, [a[0] + rnd(-7, 7) * k0, a[1] - rnd(3, 8) * k0, a[2] + rnd(-7, 7) * k0], 0.5, k0, c, 0.3);
    }
    v.shell({ x, y, z, r0: r * 1.3, r1: r * 0.6, kind: 3, colA: c.edge, colB: c.core, life: 0.22, ease: 1 });
    v.shell({ x, y, z, r0: 0.5, r1: r * 0.8, kind: 0, colA: c.dark, colB: c.core, life: 0.4, ease: 0.45 });
    v.shell({ x, y, z, r0: 0.5, r1: r * 1.7, kind: 1, sy: 0.4, colA: c.edge, colB: c.core, life: 0.32, ease: 0.7 });
    for (let k = 0; k < (from ? 3 : 6); k++) { const a = rnd(0, TAU); this._bolt([x, y + 0.3, z], [x + Math.cos(a) * r * rnd(0.6, 1.1), y + rnd(0.1, 1.2), z + Math.sin(a) * r * rnd(0.6, 1.1)], 0.3, 0.5, c, rnd(0.2, 0.36)); } // (it runs along the ground)
    this.ring(x, y + 0.3, z, r, el);
    this.shake = Math.max(this.shake, (from ? 0.14 : 0.4) * this._near(x, z));
  }
  /**
   * A lash held: from `from` to `to` (each a function → [x, y, z], asked every frame), and on to `also` when it leaps.
   * Told again at every strike (`heat`: 0 to 1, how hard it bites by now); gone a moment after the last.
   */
  beam(key, from, to, heat = 0, also = null) {
    const c = ELEMENT.lightning, v = this.vfx;
    let b = this.beams.get(key);
    if (!b) {
      b = { a: [0, 0, 0], b: [0, 0, 0], c: [0, 0, 0], more: null };
      b.main = this._bolt(b.a, b.b, 0.7, 0.5, c, 9, true);
      b.tip = v.shell({ r0: 0.6, r1: 0.6, kind: 0, colA: c.dark, colB: c.core, held: true });
      b.hand = v.shell({ r0: 0.3, r1: 0.3, kind: 0, colA: c.dark, colB: c.core, held: true });
      this.beams.set(key, b);
    }
    b.from = from; b.to = to; b.also = also; b.heat = heat; b.until = this.time + 0.34;
    if (also && !b.more) b.more = this._bolt(b.b, b.c, 0.5, 0.4, c, 9, true);
    else if (!also && b.more) { for (const r of b.more) v.release(r, 0.1); b.more = null; }
    this._aim(b);
  }
  _aim(b) {
    const set = (to, p) => { to[0] = p[0]; to[1] = p[1]; to[2] = p[2]; };
    set(b.a, b.from()); set(b.b, b.to());
    if (b.also) set(b.c, b.also());
    if (b.tip) { b.tip.x = b.b[0]; b.tip.y = b.b[1]; b.tip.z = b.b[2]; b.tip.r0 = b.tip.r1 = 0.55 + b.heat * 0.6; }
    if (b.hand) { b.hand.x = b.a[0]; b.hand.y = b.a[1]; b.hand.z = b.a[2]; }
    if (b.main[0]) b.main[0].width = 0.6 + b.heat * 0.7;
  }
  /** Somebody is gone from here and is there at once: what is left of the way between. `a`, `b`: [x, y, z] of the feet. */
  streak(a, b, el = 'lightning') {
    const c = ELEMENT[el] || ELEMENT.lightning, v = this.vfx, n = 8;
    for (const tall of [0.35, 1.0, 1.6]) {
      const wob = rnd(0, TAU);
      v.ribbon({ n, width: 0.75, taper: [0.5, 1], kind: 2, colA: c.edge, colB: c.core, life: 0.42,
        step: (r) => { if (r.begun) return; r.begun = true; const p = r.pts; for (let i = 0; i < n; i++) { const u = i / (n - 1); p[i * 3] = a[0] + (b[0] - a[0]) * u; p[i * 3 + 1] = a[1] + (b[1] - a[1]) * u + tall + Math.sin(u * 5 + wob) * 0.12; p[i * 3 + 2] = a[2] + (b[2] - a[2]) * u; } } });
    }
    this._bolt([a[0], a[1] + 1, a[2]], [b[0], b[1] + 1, b[2]], 0.5, 0.7, c, 0.3);
    for (const p of [a, b]) v.shell({ x: p[0], y: p[1] + 1, z: p[2], r0: 1.8, r1: 0.5, kind: 3, colA: c.edge, colB: c.core, life: 0.3, ease: 1 });
  }

  // ------------------------------------------------------------------------------------------------ force
  /**
   * A swing: a crescent of light in front of somebody, swept across from one side to the other, on a slant — from
   * high on one side to low on the other. `side`: 1 from its right to its left, -1 the other way. `yaw`: where it
   * faces; `reach` m; `half`: radians either side. (It faces the eye, as the trail of a blade does: a swing seen
   * from behind would be seen edge on otherwise.)
   */
  slash(x, y, z, yaw, reach, half, side, el = 'force') {
    const c = ELEMENT[el] || ELEMENT.force, n = 14, R = reach * 0.8, tilt = 0.3 * side;
    // (the plane of the swing: forward, and a side that leans — up on the side it starts from)
    const fx = Math.sin(yaw), fz = Math.cos(yaw), sx = -Math.cos(yaw) * Math.cos(tilt), sy = Math.sin(tilt), sz = Math.sin(yaw) * Math.cos(tilt);
    const a0 = half * side, a1 = -half * side, way = Math.sign(a1 - a0);
    const one = (kind, width, R2, colA, colB) => this.vfx.ribbon({ n, width, taper: [1, 0.05], kind, colA, colB, life: 0.36, from: 0.13,
      step: (r, dt, t) => {
        const u = Math.min(1, t / 0.15), head = a0 + (a1 - a0) * (1 - (1 - u) ** 2), span = Math.min(Math.abs(head - a0), 1.8), p = r.pts;
        for (let i = 0; i < n; i++) { const a = head - way * span * (i / (n - 1)), cs = Math.cos(a) * R2, sn = Math.sin(a) * R2; p[i * 3] = x + fx * cs + sx * sn; p[i * 3 + 1] = y + 0.2 + sy * sn; p[i * 3 + 2] = z + fz * cs + sz * sn; }
      } });
    one(0, 1.5, R, c.edge, c.core);
    one(2, 0.5, R + 0.25, c.core, c.core); // (its bright edge)
  }
  /**
   * The third swing: down from above, on to the ground at `at` ([x, y, z]) — the wave it throws all round, `r` m —
   * and, when there is one, the wave that runs on ahead: `wave`: [dx, dz, how far].
   */
  slam(x, y, z, yaw, at, r, wave = null, el = 'force') {
    const c = ELEMENT[el] || ELEMENT.force, v = this.vfx, n = 12, fx = Math.sin(yaw), fz = Math.cos(yaw), L = 2.5;
    v.ribbon({ n, width: 1.8, taper: [1, 0.05], kind: 0, colA: c.edge, colB: c.core, life: 0.32, from: 0.12,
      step: (r2, dt, t) => {
        const u = Math.min(1, t / 0.13), head = -0.7 + 2.45 * u * u, span = Math.min(head + 0.7, 1.7), p = r2.pts; // (an angle from straight up: behind, over, down in front)
        for (let i = 0; i < n; i++) { const a = head - span * (i / (n - 1)); p[i * 3] = x + fx * Math.sin(a) * L; p[i * 3 + 1] = y - 0.3 + Math.cos(a) * L; p[i * 3 + 2] = z + fz * Math.sin(a) * L; }
      } });
    this._after(0.1, () => {
      const gx = at[0], gy = at[1] + 0.2, gz = at[2];
      v.shell({ x: gx, y: gy, z: gz, r0: 0.5, r1: r * 0.6, kind: 0, colA: c.edge, colB: c.core, life: 0.36, ease: 0.45 });
      v.shell({ x: gx, y: gy, z: gz, r0: 0.6, r1: r * 1.1, kind: 1, sy: 0.32, colA: c.edge, colB: c.core, life: 0.32, ease: 0.6 });
      v.shell({ x: gx, y: gy, z: gz, r0: r * 0.7, r1: r * 0.3, kind: 3, colA: c.edge, colB: c.core, life: 0.14, ease: 1 });
      for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + rnd(-0.2, 0.2), up = rnd(0.25, 0.7), h = Math.cos(up); this._tongue(gx, gy, gz, Math.cos(a) * h, Math.sin(up), Math.sin(a) * h, r * rnd(0.6, 1), r * 0.26, c, rnd(0.3, 0.45)); }
      for (let k = 0; k < 14; k++) { const a = rnd(0, TAU), sp = rnd(2, 6); this.spark({ x: gx, y: gy, z: gz, vx: Math.cos(a) * sp, vy: rnd(2, 6), vz: Math.sin(a) * sp, life: rnd(0.5, 0.9), r: 0.3, g: 0.26, b: 0.2, glow: 0.95, size: rnd(0.12, 0.3), kind: 1, grav: 12, drag: 0.4 }); }
      this.mark(2, gx, gy - 0.2, gz, r, 0.4, c.edge);
      this.shake = Math.max(this.shake, 0.35 * this._near(gx, gz));
      if (wave) this.ridge(gx, gy, gz, wave[0], wave[1], wave[2], el);
    });
  }
  /** A wave of force that runs along the ground from a point, along (dx, dz), for `reach` m. */
  ridge(x, y, z, dx, dz, reach, el = 'force') {
    const c = ELEMENT[el] || ELEMENT.force, n = 12, yaw = Math.atan2(dx, dz), T = 0.42;
    this.vfx.ribbon({ n, width: 2.4, taper: [1, 1], kind: 3, stand: true, colA: c.edge, colB: c.core, life: T + 0.14, from: T - 0.05,
      step: (r, dt, t) => {
        const d = 1.5 + (reach - 1.5) * Math.min(1, t / T), half = Math.min(1.2, 1.9 / d), p = r.pts, cx = x + dx * d, cz = z + dz * d, gy = this._ground(cx, cz, y);
        for (let i = 0; i < n; i++) { const a = yaw - half + (2 * half * i) / (n - 1); p[i * 3] = x + Math.sin(a) * d; p[i * 3 + 1] = gy - 0.1; p[i * 3 + 2] = z + Math.cos(a) * d; }
        if (Math.random() < 0.7) this.spark({ x: cx + rnd(-1, 1), y: gy + 0.2, z: cz + rnd(-1, 1), vx: rnd(-1.5, 1.5), vy: rnd(2, 5), vz: rnd(-1.5, 1.5), life: rnd(0.4, 0.7), r: 0.3, g: 0.26, b: 0.2, glow: 0.95, size: rnd(0.12, 0.26), kind: 1, grav: 11, drag: 0.4 });
      } });
    // (what it leaves on the ground behind it)
    this.vfx.ribbon({ n: 10, width: 1.7, taper: [0.3, 1], kind: 2, colA: c.edge, colB: c.core, life: T + 0.4, from: T * 0.6, flat: true,
      step: (r, dt, t) => { const d = 1.5 + (reach - 1.5) * Math.min(1, t / T), p = r.pts; for (let i = 0; i < 10; i++) { const u = d * (1 - i / 9), px = x + dx * u, pz = z + dz * u; p[i * 3] = px; p[i * 3 + 1] = this._ground(px, pz, y) + 0.18; p[i * 3 + 2] = pz; } } });
  }
  /** Somebody rushes for `T` s: a shield of light before it, light streaming behind. `pos`: () → its place (a Vector3), `yaw`: () → where it goes. */
  rush(pos, yaw, T, el = 'force') {
    const c = ELEMENT[el] || ELEMENT.force, v = this.vfx, p0 = pos();
    const shield = v.shell({ x: p0.x, y: p0.y + 1, z: p0.z, r0: 0.6, r1: 1.45, grow: 0.1, kind: 2, colA: c.edge, colB: c.core, held: true });
    const tails = [-1, 0, 1].map((k) => v.ribbon({ n: 12, width: k ? 0.7 : 1.3, taper: [1, 0.1], kind: 2, colA: c.edge, colB: c.core, held: true, side: k }));
    this.auras.push({ until: this.time + T,
      tick: () => {
        const p = pos(), a = yaw(), fx = Math.sin(a), fz = Math.cos(a);
        if (shield) { shield.x = p.x + fx * 0.5; shield.y = p.y + 1; shield.z = p.z + fz * 0.5; }
        for (const r of tails) if (r) trail(r, p.x + fz * r.side * 0.5, p.y + (r.side ? 1.25 : 0.7), p.z - fx * r.side * 0.5, 0.55);
      },
      end: () => {
        const p = pos();
        v.release(shield, 0.25); for (const r of tails) v.release(r, 0.35);
        v.shell({ x: p.x, y: p.y + 0.8, z: p.z, r0: 0.8, r1: 3.2, kind: 1, sy: 0.5, colA: c.edge, colB: c.core, life: 0.3, ease: 0.6 });
      } });
  }
  /**
   * A storm rides over somebody for `T` s: dark clouds that boil over its head and go where it goes, small lightning
   * crawling down from them to the ground round it (`r` m). `key`: whose it is; `pos`: () → its place. What falls
   * out of it on the machines is thunder(), told to leave from stormAt(key).
   */
  storm(key, pos, T, r, el = 'lightning') {
    this.calm(key);
    const c = ELEMENT[el] || ELEMENT.lightning, v = this.vfx, p0 = pos(), up = 7, puffs = [];
    for (let k = 0; k < 8; k++) {
      // (one in the middle, the others round it — each turning slowly about the middle, each its own size and height;
      // each its own second colour: lightning shows in it)
      const s = v.shell({ x: p0.x, y: p0.y + up, z: p0.z, r0: 0.6, r1: k ? rnd(3, 4.2) : 4.6, grow: 0.8, sy: 0.5, kind: 4, colA: CLOUD.edge, colB: [...CLOUD.heart], held: true });
      if (s) puffs.push({ s, a: (k / 7) * TAU, far: k ? rnd(3.6, 6.4) : 0, lift: rnd(-0.6, 0.6), lit: 0 });
    }
    const glow = v.shell({ x: p0.x, y: p0.y + up - 1, z: p0.z, r0: 2, r1: 8, grow: 0.7, sy: 0.4, kind: 3, colA: c.edge, colB: c.core, held: true, alpha: 0.3 });
    const aura = { until: this.time + T, at: [p0.x, p0.y + up, p0.z], next: 0, puffs,
      tick: (dt) => {
        const p = pos(), t = this.time, at = aura.at;
        at[0] = p.x; at[1] = p.y + up; at[2] = p.z;
        for (const q of puffs) {
          const a = q.a + t * 0.25, B = q.s.colB;
          q.s.x = p.x + Math.cos(a) * q.far; q.s.y = at[1] + q.lift + Math.sin(t * 0.8 + q.a) * 0.25; q.s.z = p.z + Math.sin(a) * q.far;
          q.lit = Math.max(0, q.lit - (dt || 0.016) * 5);
          for (let k = 0; k < 3; k++) B[k] = CLOUD.heart[k] + (c.core[k] * 0.5 - CLOUD.heart[k]) * q.lit * q.lit;
        }
        if (glow) { glow.x = p.x; glow.y = at[1] - 1; glow.z = p.z; glow.alpha = 0.2 + 0.2 * Math.random(); }
        if (t < aura.next) return;
        // (now and then a thread of lightning from the clouds to the ground somewhere under them: it strikes nothing)
        aura.next = t + rnd(0.12, 0.3);
        const a = rnd(0, TAU), d = rnd(1.5, Math.max(3, r * 0.5)), gx = p.x + Math.cos(a) * d, gz = p.z + Math.sin(a) * d, from = this.stormAt(key);
        if (from) this._bolt(from, [gx, this._ground(gx, gz, p.y), gz], 0.2, 0.8, c, rnd(0.1, 0.18));
      },
      end: () => { for (const q of puffs) v.release(q.s, 0.9); v.release(glow, 0.5); if (this.storms.get(key) === aura) this.storms.delete(key); } };
    this.auras.push(aura);
    this.storms.set(key, aura);
    this.rise(p0.x, p0.y, p0.z, el, 4.5);
    this.ring(p0.x, p0.y + 0.4, p0.z, Math.min(r, 8), el);
  }
  /**
   * A blizzard over a place for `T` s, `r` m round it: the clouds of a storm that stays where it is, the edge of it
   * on the ground, and snow driven down out of it. `key`: its own name.
   */
  blizzard(key, x, y, z, T, r) {
    const c = ELEMENT.frost, at = { x, y, z };
    this.storm(key, () => at, T, r, 'frost');
    if (this.marks.length < MAX_RINGS) this.marks.push({ kind: 1, x, y, z, r, t: 0, T, col: c.edge, cold: true });
    const aura = { until: this.time + T, tick: (dt) => {
      for (let n = Math.random() < (dt || 0.016) * 60 ? 2 : 0; n > 0; n--) {
        const a = rnd(0, TAU), d = Math.sqrt(Math.random()) * r;
        this.spark({ x: x + Math.cos(a) * d, y: y + rnd(3, 6.5), z: z + Math.sin(a) * d, vx: rnd(2, 5), vy: rnd(-9, -5), vz: rnd(-1, 1), life: rnd(0.5, 0.9), r: c.core[0], g: c.core[1], b: c.core[2], glow: 1.5, size: rnd(0.07, 0.18), drag: 0.2 });
      }
    }, end: () => {} };
    this.auras.push(aura);
  }
  /** Where what falls out of the storm over `key` leaves from: a place in its clouds. → [x, y, z], or null when it has none */
  stormAt(key) {
    const a = this.storms.get(key), q = a && a.puffs.length ? a.puffs[Math.floor(Math.random() * a.puffs.length)] : null;
    if (!q) return a ? [a.at[0], a.at[1] - 0.7, a.at[2]] : null;
    q.lit = 1; // (the cloud it leaves is lit by it for an instant)
    return [q.s.x + rnd(-1, 1), q.s.y - 0.9, q.s.z + rnd(-1, 1)];
  }
  /** The storm over `key` is over before its time — and what it had planted with it, and its turning. */
  calm(key) { for (const a of [this.storms.get(key), this.whirls.get(key)]) if (a) a.until = 0; for (const q of this.rods.values()) if (q.who === key) q.until = 0; }
  /**
   * Somebody turns on itself for `T` s, striking all round (`r` m): three blades of light go round it, one above
   * the other, each trailing behind its head; sparks fly off them the way they turn. `key`: who; `pos`: () → its
   * place. What it strikes is clang().
   */
  whirl(key, pos, T, r, el = 'force') {
    const c = ELEMENT[el] || ELEMENT.force, v = this.vfx, n = 16, blades = [], p0 = pos();
    const was = this.whirls.get(key);
    if (was) was.until = 0;
    for (let k = 0; k < 3; k++) {
      // (each as the trail of the hammer is: a band of its stuff, and a bright edge a little further out)
      const far = r * (0.95 - k * 0.14), band = v.ribbon({ n, width: 1.25 - k * 0.2, taper: [1, 0.05], kind: 0, colA: c.edge, colB: c.core, held: true }), edge = v.ribbon({ n, width: 0.45, taper: [1, 0.05], kind: 2, colA: c.core, colB: c.core, held: true });
      blades.push({ a: (k / 3) * TAU, up: 0.65 + k * 0.5, parts: [[band, far], [edge, far + 0.22]].filter((q) => q[0]) });
    }
    const aura = { until: this.time + T, next: 0,
      tick: () => {
        const p = pos(), t = this.time;
        for (const b of blades) {
          const head = b.a + t * WHIRL;
          for (const [rb, far] of b.parts) { const q = rb.pts; for (let i = 0; i < n; i++) { const a = head - (i / (n - 1)) * 2.6; q[i * 3] = p.x + Math.cos(a) * far; q[i * 3 + 1] = p.y + b.up + Math.sin(a * 2 + b.a) * 0.14; q[i * 3 + 2] = p.z + Math.sin(a) * far; } }
        }
        if (t < aura.next) return;
        aura.next = t + 0.04;
        const a = rnd(0, TAU), sp = rnd(5, 10);
        this.spark({ x: p.x + Math.cos(a) * r * 0.9, y: p.y + rnd(0.2, 1.7), z: p.z + Math.sin(a) * r * 0.9, vx: -Math.sin(a) * sp + Math.cos(a) * 2, vy: rnd(0.5, 2.5), vz: Math.cos(a) * sp + Math.sin(a) * 2, life: rnd(0.25, 0.45), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2, size: rnd(0.1, 0.22), drag: 2 });
      },
      end: () => { for (const b of blades) for (const [rb] of b.parts) v.release(rb, 0.25); if (this.whirls.get(key) === aura) this.whirls.delete(key); } };
    aura.tick();
    this.auras.push(aura);
    this.whirls.set(key, aura);
    this.ring(p0.x, p0.y + 0.4, p0.z, r, el);
  }
  /** Something is struck by who turns: a clash of light on it. */
  clang(x, y, z, r, el = 'force') {
    const c = ELEMENT[el] || ELEMENT.force;
    this.vfx.shell({ x, y: y + 0.8, z, r0: r, r1: r * 0.4, kind: 3, colA: c.edge, colB: c.core, life: 0.16, ease: 1 });
    for (let k = 0; k < 5; k++) { const a = rnd(0, TAU), sp = rnd(3, 7); this.spark({ x, y: y + rnd(0.5, 1.2), z, vx: Math.cos(a) * sp, vy: rnd(1, 4), vz: Math.sin(a) * sp, life: rnd(0.2, 0.4), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2.2, size: rnd(0.1, 0.2), drag: 2.5 }); }
  }
  /**
   * A rod of lightning planted in the ground at (x, y, z) for `T` s: a shaft of lightning that writhes, a ball of it
   * at its top, threads that crawl from it to the ground round it (`r` m: how far it strikes). `key`: its own name;
   * `who`: whose it is (one each: a second takes the place of the first). What it strikes with is thunder(), told
   * to leave from rodAt(key).
   */
  rod(key, who, x, y, z, T, r, el = 'lightning') {
    const c = ELEMENT[el] || ELEMENT.lightning, v = this.vfx, tall = 5.5, top = [x, y + tall, z];
    for (const q of this.rods.values()) if (q.who === who) q.until = 0;
    const shaft = this._bolt(top, [x, y, z], 0.55, 0.22, c, 9, true);
    const ball = v.shell({ x, y: top[1], z, r0: 0.2, r1: 0.75, grow: 0.3, kind: 0, colA: c.dark, colB: c.core, held: true });
    const glow = v.shell({ x, y: top[1], z, r0: 1.7, r1: 1.7, kind: 3, colA: c.edge, colB: c.edge, held: true, alpha: 0.45 });
    const aura = { until: this.time + T, who, top, lit: 0, next: 0,
      tick: (dt) => {
        // (its head flares each time it strikes: see rodAt)
        aura.lit = Math.max(0, aura.lit - (dt || 0.016) * 4);
        if (glow) { glow.alpha = 0.35 + 0.15 * Math.random() + 0.5 * aura.lit; glow.r0 = glow.r1 = 1.7 + aura.lit * 1.5; }
        if (this.time < aura.next) return;
        // (now and then a thread of lightning from it to the ground somewhere round it: it strikes nothing)
        aura.next = this.time + rnd(0.15, 0.35);
        const a = rnd(0, TAU), d = rnd(1, Math.max(2, r * 0.45)), gx = x + Math.cos(a) * d, gz = z + Math.sin(a) * d;
        this._bolt([x, y + rnd(1.2, tall), z], [gx, this._ground(gx, gz, y), gz], 0.18, 0.6, c, rnd(0.1, 0.18));
      },
      end: () => { for (const q of shaft) v.release(q, 0.3); v.release(ball, 0.3); v.release(glow, 0.4); if (this.rods.get(key) === aura) this.rods.delete(key); } };
    this.auras.push(aura);
    this.rods.set(key, aura);
    // (it comes down out of the sky into the ground, and the ground answers)
    this._bolt([x + rnd(-3, 3), y + 30, z + rnd(-3, 3)], top, 1.2, 1.6, c, 0.3);
    v.shell({ x, y: y + 0.4, z, r0: 2.6, r1: 0.8, kind: 3, colA: c.edge, colB: c.core, life: 0.3, ease: 1 });
    this.ring(x, y + 0.3, z, Math.min(r, 6), el);
    this.shake = Math.max(this.shake, 0.2 * this._near(x, z));
  }
  /** Where what the rod `key` strikes with leaves from: its top. → [x, y, z], or null when there is no such rod */
  rodAt(key) { const a = this.rods.get(key); if (!a) return null; a.lit = 1; return a.top; }
  /**
   * Somebody is a giant for `T` s (a surge): light winds up round it, a glow stays with it, embers rise from under
   * its feet. `pos`: () → its place. → what was made: setting its `until` to 0 ends it before its time.
   */
  surge(pos, T, el = 'force') {
    const c = ELEMENT[el] || ELEMENT.force, p0 = pos();
    this.rise(p0.x, p0.y, p0.z, el, 4.4);
    this.ring(p0.x, p0.y + 0.4, p0.z, 4.5, el);
    const glow = this.vfx.shell({ x: p0.x, y: p0.y + 1.7, z: p0.z, r0: 1, r1: 2.7, grow: 0.3, kind: 3, colA: c.edge, colB: c.core, held: true, alpha: 0.28 });
    const aura = { until: this.time + T, next: 0,
      tick: () => {
        const p = pos(), t = this.time;
        if (glow) { glow.x = p.x; glow.y = p.y + 1.7; glow.z = p.z; }
        if (t < aura.next) return;
        aura.next = t + 0.05;
        const a = rnd(0, TAU), d = rnd(0.3, 1.5);
        this.spark({ x: p.x + Math.cos(a) * d, y: p.y + 0.1, z: p.z + Math.sin(a) * d, vx: 0, vy: rnd(2, 4.8), vz: 0, life: rnd(0.5, 0.9), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2.2, size: rnd(0.1, 0.24), drag: 0.6 });
      },
      end: () => { this.vfx.release(glow, 0.5); const p = pos(); this.ring(p.x, p.y + 0.4, p.z, 3, el); } };
    this.auras.push(aura);
    return aura;
  }
  /** Light that winds up round somebody (a ward that closes, a level gained). */
  rise(x, y, z, el = 'force', tall = 2.6) {
    const c = ELEMENT[el] || ELEMENT.force, n = 14;
    for (let k = 0; k < 4; k++) {
      const turn = (k / 4) * TAU;
      this.vfx.ribbon({ n, width: 0.5, taper: [1, 0.1], kind: 2, colA: c.edge, colB: c.core, life: 0.6, from: 0.3,
        step: (r, dt, t) => { const p = r.pts; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = turn + t * 10 - u * 2.6, h = Math.max(0, (t / 0.45) * tall - u * 1.1); p[i * 3] = x + Math.cos(a) * 0.95; p[i * 3 + 1] = y + h; p[i * 3 + 2] = z + Math.sin(a) * 0.95; } } });
    }
    this.vfx.shell({ x, y: y + 1, z, r0: 2.2, r1: 0.8, kind: 3, colA: c.edge, colB: c.core, life: 0.35, ease: 1 });
  }
  /** A shell of light round somebody for `T` s (a ward). `pos`: () → its place. */
  ward(pos, T, el = 'force') {
    const c = ELEMENT[el] || ELEMENT.force, p0 = pos();
    this.rise(p0.x, p0.y, p0.z, el);
    const shell = this.vfx.shell({ x: p0.x, y: p0.y + 0.2, z: p0.z, r0: 2.4, r1: 1.4, grow: 0.25, sy: 1.3, kind: 2, colA: c.edge, colB: c.core, held: true, alpha: 0.8 });
    this.auras.push({ until: this.time + T, tick: () => { const p = pos(); if (shell) { shell.x = p.x; shell.y = p.y + 0.2; shell.z = p.z; } }, end: () => this.vfx.release(shell, 0.4) });
    this.ring(p0.x, p0.y + 0.4, p0.z, 1.8, el);
  }
  /** A dome over a place for `T` s: `r` m. (On the ground, a ring that closes in tells how long it has left.) */
  dome(x, y, z, r, T, el = 'force') {
    const c = ELEMENT[el] || ELEMENT.force;
    this.vfx.shell({ x, y, z, r0: r * 0.25, r1: r, grow: 0.3, kind: 2, colA: c.edge, colB: c.core, life: T, from: T - 0.6 });
    this.vfx.shell({ x, y: y + 0.3, z, r0: 0.5, r1: r * 1.15, kind: 1, sy: 0.4, colA: c.edge, colB: c.core, life: 0.35, ease: 0.6 });
    this.mark(0, x, y, z, r, T, c.edge);
  }
  /** The ground gives way round a point, `r` m: cracks of light run out from it, and everything is drawn in. */
  quake(x, y, z, r, el = 'force') {
    const c = ELEMENT[el] || ELEMENT.force, v = this.vfx;
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU + rnd(-0.25, 0.25), len = r * rnd(0.7, 1.05), n = 12;
      v.ribbon({ n, width: 0.55, taper: [1, 0.1], kind: 1, colA: c.edge, colB: c.core, life: 0.75, from: 0.3, flat: true,
        step: (rb, dt, t) => {
          // (a crack does not writhe: it is drawn once, and runs out from the middle)
          if (!rb.way) { rb.way = []; for (let i = 0; i < n; i++) rb.way.push(i === 0 ? 0 : rnd(-0.5, 0.5)); }
          const run = Math.min(1, t / 0.16), p = rb.pts;
          for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * len * run, px = x + Math.cos(a) * u - Math.sin(a) * rb.way[i], pz = z + Math.sin(a) * u + Math.cos(a) * rb.way[i]; p[i * 3] = px; p[i * 3 + 1] = this._ground(px, pz, y) + 0.2; p[i * 3 + 2] = pz; }
        } });
    }
    // (drawn in: dust and light from the edge to the middle, and the wave closing)
    for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU + rnd(-0.2, 0.2), px = x + Math.cos(a) * r * 0.95, pz = z + Math.sin(a) * r * 0.95; this._tongue(px, this._ground(px, pz, y) + 0.3, pz, -Math.cos(a) * 0.96, 0.25, -Math.sin(a) * 0.96, r * 0.8, 1.0, c, rnd(0.34, 0.46)); }
    v.shell({ x, y: y + 0.3, z, r0: r, r1: 1, kind: 1, sy: 0.3, colA: c.edge, colB: c.core, life: 0.34, ease: 1 });
    this._after(0.3, () => {
      v.shell({ x, y: y + 0.4, z, r0: 0.5, r1: 2.6, kind: 0, colA: c.dark, colB: c.core, life: 0.38, ease: 0.45 });
      v.shell({ x, y: y + 0.4, z, r0: 0.6, r1: r * 0.7, kind: 1, sy: 0.35, colA: c.edge, colB: c.core, life: 0.3, ease: 0.6 });
      this.mark(2, x, y, z, r, 0.45, c.edge);
    });
    for (let k = 0; k < 18; k++) { const a = rnd(0, TAU), d = rnd(1, r); this.spark({ x: x + Math.cos(a) * d, y: y + 0.2, z: z + Math.sin(a) * d, vx: -Math.cos(a) * 2, vy: rnd(2, 6), vz: -Math.sin(a) * 2, life: rnd(0.5, 0.9), r: 0.3, g: 0.26, b: 0.2, glow: 0.95, size: rnd(0.12, 0.3), kind: 1, grav: 12, drag: 0.4 }); }
    this.shake = Math.max(this.shake, 0.4 * this._near(x, z));
  }
  /** Light streams behind somebody for `T` s (a dash). `pos`: () → its place. */
  dash(pos, T, el = 'force') {
    const c = ELEMENT[el] || ELEMENT.force, tail = this.vfx.ribbon({ n: 12, width: 1.3, taper: [1, 0.1], kind: 2, colA: c.edge, colB: c.core, held: true });
    this.auras.push({ until: this.time + T, tick: () => { const p = pos(); if (tail) trail(tail, p.x, p.y + 0.9, p.z, 0.5); }, end: () => this.vfx.release(tail, 0.3) });
  }

  // ------------------------------------------------------------------------------------------------ marks, numbers
  /**
   * A lane on the ground, from (x0, y0, z0) to (x1, y1, z1), `w` m either side: something will come down it in `T` s
   * (a charge, a ray) — a front runs along it as the moment comes.
   */
  lane(x0, y0, z0, x1, y1, z1, w, T, col = ELEMENT.corrupt.edge) { if (this.marks.length < MAX_RINGS) this.marks.push({ kind: 3, x: x0, y: y0, z: z0, x1, y1, z1, r: w, t: 0, T, col }); }
  /** Something is lobbed from one place to another, in `T` s, high over what is between. (Where it comes down, the rules say: a ring, then a burst.) */
  lob(x0, y0, z0, x1, y1, z1, T, el = 'corrupt') {
    const c = ELEMENT[el] || ELEMENT.corrupt, v = this.vfx, high = Math.max(5, Math.hypot(x1 - x0, z1 - z0) * 0.3);
    const head = v.shell({ x: x0, y: y0, z: z0, r0: 0.5, r1: 0.5, kind: 0, colA: c.edge, colB: c.core, held: true });
    if (!head) return;
    const glow = v.shell({ x: x0, y: y0, z: z0, r0: 1.6, r1: 1.6, kind: 3, colA: c.edge, colB: c.core, held: true, alpha: 0.5 });
    const tail = v.ribbon({ n: 16, width: 1.1, taper: [0.9, 0.04], kind: 0, colA: c.edge, colB: c.core, held: true });
    head.step = (s) => {
      const k = Math.min(1, s.t / T);
      s.x = x0 + (x1 - x0) * k; s.y = y0 + (y1 - y0) * k + 4 * high * k * (1 - k); s.z = z0 + (z1 - z0) * k;
      if (glow) { glow.x = s.x; glow.y = s.y; glow.z = s.z; }
      if (tail) trail(tail, s.x, s.y, s.z, 0.7);
      if (k >= 1) { s.dead = true; if (glow) glow.dead = true; v.release(tail, 0.3); }
    };
  }
  /** A ray from one point to another (`a`, `b`: [x, y, z]): straight, thick, gone in a moment. */
  ray(a, b, el = 'corrupt', width = 1.2) {
    const c = ELEMENT[el] || ELEMENT.corrupt, v = this.vfx;
    this._bolt(a, b, width, 0.05, c, 0.34);
    v.shell({ x: a[0], y: a[1], z: a[2], r0: 0.5, r1: 1.4, kind: 0, colA: c.dark, colB: c.core, life: 0.3, ease: 0.5 });
    v.shell({ x: b[0], y: b[1], z: b[2], r0: 0.4, r1: 1.2, kind: 0, colA: c.dark, colB: c.core, life: 0.3, ease: 0.5 });
    this.chip(b[0], b[1], b[2], el, 5);
  }
  /** A mark on the ground. kind 0: where something will fall in `T` s; 1: ground that burns for `T` s; 2: a wave going out. */
  mark(kind, x, y, z, r, T, col = ELEMENT.fire.edge) { if (this.marks.length < MAX_RINGS) this.marks.push({ kind, x, y, z, r, t: 0, T, col }); }

  /** A number flies off (x, y, z). `cls`: how it looks (rpg.css: .hit, .crit, .burn, .hurt, .xp…). */
  number(text, x, y, z, cls = 'hit', color = null) {
    const n = this.numbers[this.nextNumber];
    this.nextNumber = (this.nextNumber + 1) % MAX_NUMBERS;
    n.on = true; n.t = 0; n.x = x + rnd(-0.3, 0.3); n.y = y; n.z = z + rnd(-0.3, 0.3); n.vx = rnd(-22, 22);
    n.T = cls === 'found' ? 2.2 : 0.9; // (a name is read; a number is glimpsed)
    n.el.textContent = text; n.el.className = cls; n.el.style.display = '';
    n.el.style.color = color === null ? '' : `#${(color >>> 0).toString(16).padStart(6, '0')}`;
  }

  update(dt, time) {
    const sparks = this.sparks, v = this.vfx;
    this.time = time;
    for (let i = this.soon.length - 1; i >= 0; i--) if (time >= this.soon[i].at) this.soon.splice(i, 1)[0].fn();
    // what is in flight
    for (const [id, s] of this.shots) {
      let adv = Math.min(s.left, s.speed * dt);
      // (it stops where it is seen to hit — a machine, or one's own robot —: the rules say what it did a moment later)
      if (s.held) { if ((s.held -= dt) <= 0) { this._drop(s); this.shots.delete(id); continue; } adv = 0; }
      else if (this.stops && this.stops(s, adv)) { s.held = 0.25; adv = 0; }
      s.x += s.dx * adv; s.y += s.dy * adv; s.z += s.dz * adv; s.left -= adv;
      const c = ELEMENT[s.el] || ELEMENT.fire;
      if (s.ball) { s.ball.x = s.x; s.ball.y = s.y; s.ball.z = s.z; }
      if (s.glow) { s.glow.x = s.x; s.glow.y = s.y; s.glow.z = s.z; }
      if (s.tail) trail(s.tail, s.x, s.y, s.z, s.size * 0.85);
      if (Math.random() < dt * 40) sparks._spawn({ x: s.x + rnd(-0.1, 0.1), y: s.y + rnd(-0.1, 0.1), z: s.z + rnd(-0.1, 0.1), vx: rnd(-0.8, 0.8), vy: rnd(0, 1.2), vz: rnd(-0.8, 0.8), life: rnd(0.25, 0.5), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2, size: s.size * rnd(0.2, 0.4), drag: 1.5, grav: 2 });
      if (s.left <= 0 && !s.held) { this._drop(s); this.shots.delete(id); }
    }
    // the balls that roll: eased from where the rules had them to where they have them now
    for (const o of this.orbs.values()) {
      o.k = Math.min(1, o.k + dt / 0.1);
      o.x = o.fx + (o.tx - o.fx) * o.k; o.y = o.fy + (o.ty - o.fy) * o.k; o.z = o.fz + (o.tz - o.fz) * o.k;
      o.at[0] = o.x; o.at[1] = o.y; o.at[2] = o.z;
      for (const k of [o.ball, o.glow]) if (k) { k.x = o.x; k.y = o.y; k.z = o.z; }
      for (const a of o.arcs) {
        if (time >= a.next) { a.next = time + rnd(0.08, 0.2); const th = rnd(0, TAU), up = rnd(-0.7, 1), h = Math.sqrt(1 - up * up) * 1.5; a.off[0] = Math.cos(th) * h; a.off[1] = up * 1.5; a.off[2] = Math.sin(th) * h; }
        a.end[0] = o.x + a.off[0]; a.end[1] = o.y + a.off[1]; a.end[2] = o.z + a.off[2];
      }
    }
    // the lashes held: they follow the hand and what they are on — and go a moment after the last strike
    for (const [key, b] of this.beams) {
      if (time > b.until) {
        this.beams.delete(key);
        for (const r of b.main) v.release(r, 0.12);
        if (b.more) for (const r of b.more) v.release(r, 0.12);
        if (b.tip) b.tip.dead = true; if (b.hand) b.hand.dead = true;
        continue;
      }
      this._aim(b);
      if (Math.random() < dt * 30) this.chip(b.b[0], b.b[1], b.b[2], 'lightning', 1);
    }
    for (let i = this.auras.length - 1; i >= 0; i--) { const a = this.auras[i]; if (time >= a.until) { this.auras.splice(i, 1); a.end(); } else a.tick(dt); }
    // the marks on the ground
    this.uniforms.uTime.value = time;
    let n = 0;
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const k = this.marks[i];
      k.t += dt;
      if (k.t >= k.T) { this.marks.splice(i, 1); continue; }
      const d = k.r * 2;
      if (k.kind === 3) {
        // (a lane: a sheet laid from its near end to its far end — it follows the slope between the two)
        const ux = k.x1 - k.x, uy = k.y1 - k.y, uz = k.z1 - k.z, l = Math.hypot(ux, uz) || 1;
        _m.set((uz / l) * d, 0, ux, (k.x + k.x1) / 2, 0, 1, uy, (k.y + k.y1) / 2 + 0.14, -(ux / l) * d, 0, uz, (k.z + k.z1) / 2, 0, 0, 0, 1);
      } else _m.makeScale(d, 1, d).setPosition(k.x, k.y + 0.12, k.z);
      _m.toArray(this.rings.instanceMatrix.array, n * 16);
      this.ringCol.set([k.col[0], k.col[1], k.col[2], k.kind === 0 ? 1 : 0.9], n * 4);
      this.ringKind.set([k.kind, k.t / k.T], n * 2);
      n++;
      // (ground that burns: flames stand on it, embers rise from it)
      if (k.kind === 1 && !k.cold && k.T - k.t > 0.5) {
        if (Math.random() < dt * 16) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * k.r * 0.92, px = k.x + Math.cos(a) * r, pz = k.z + Math.sin(a) * r; this._flame(px, this._ground(px, pz, k.y), pz, rnd(1.2, 2.4)); }
        if (Math.random() < dt * 9) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * k.r; sparks._spawn({ x: k.x + Math.cos(a) * r, y: k.y + 0.3, z: k.z + Math.sin(a) * r, vx: 0, vy: rnd(1.5, 3.2), vz: 0, life: rnd(0.5, 0.9), r: 1, g: rnd(0.4, 0.7), b: 0.08, glow: 2, size: rnd(0.08, 0.2), drag: 0.4 }); }
      }
    }
    this.rings.count = n; this.rings.visible = n > 0;
    if (n) { this.rings.instanceMatrix.needsUpdate = true; this.rings.geometry.attributes.iRing.needsUpdate = true; this.rings.geometry.attributes.iKind.needsUpdate = true; }
    v.update(dt, this.camera);
    // the numbers
    const w = this.engine.width, h = this.engine.height, vec = this._v;
    for (const num of this.numbers) {
      if (!num.on) continue;
      num.t += dt;
      if (num.t > num.T) { num.on = false; num.el.style.display = 'none'; continue; }
      vec.set(num.x, num.y + Math.min(num.t, 0.9) * 1.6, num.z).project(this.camera);
      if (vec.z < -1 || vec.z > 1) { num.el.style.display = 'none'; continue; }
      num.el.style.display = '';
      num.el.style.transform = `translate(${((vec.x * 0.5 + 0.5) * w + num.vx * num.t).toFixed(1)}px, ${((-vec.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%, -50%) scale(${(1 + Math.max(0, 0.18 - num.t) * 3).toFixed(2)})`;
      num.el.style.opacity = Math.min(1, (num.T - num.t) * 3).toFixed(2);
    }
    this.shake = Math.max(0, this.shake - dt * 1.6);
  }
}
