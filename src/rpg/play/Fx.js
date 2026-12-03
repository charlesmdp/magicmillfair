// What a fight looks like besides the machines themselves: what is thrown, what bursts, what burns on the ground,
// the numbers that fly off a hit. Everything bright is a point of the world's own pool of sparks (one draw call,
// already there: world/effects/Sparks.js — its `_spawn` is used as it is); the marks on the ground are one instanced
// mesh; the numbers are a few elements of the page, reused.
import * as THREE from 'three';

const rnd = (a, b) => a + Math.random() * (b - a);
/** The colours of what a power is made of: [r, g, b] of its heart, of its edge. */
const ELEMENT = {
  fire: { core: [1.0, 0.72, 0.22], edge: [1.0, 0.27, 0.03] },
  burn: { core: [1.0, 0.5, 0.12], edge: [0.9, 0.2, 0.03] },
  corrupt: { core: [1.0, 0.4, 1.0], edge: [0.62, 0.08, 0.95] },
  lightning: { core: [0.82, 0.94, 1.0], edge: [0.3, 0.6, 1.0] },
  force: { core: [1.0, 0.9, 0.55], edge: [1.0, 0.7, 0.15] },
};

const RING_VERT = /* glsl */ `
in vec4 iRing; // rgb, and how visible
in vec2 iKind; // x: 0 a ring that closes in (what is about to fall), 1 ground that burns, 2 a wave going out; y: its progress (0 to 1)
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
  if (d > 1.0) discard;
  if (vKind.x < 0.5) {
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
    this.shots = new Map(); // what is in flight: id → { x, y, z, dx, dy, dz, speed, left, el, size }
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

  /** Something is thrown: it is drawn flying until the rules say where it ended (end). */
  shot(id, x, y, z, dx, dy, dz, speed, range, el = 'fire', size = 0.5) {
    this.shots.set(id, { x, y, z, dx, dy, dz, speed, left: range, el, size });
    const c = ELEMENT[el] || ELEMENT.fire;
    for (let k = 0; k < 6; k++) this.spark({ x, y, z, vx: dx * 4 + rnd(-2, 2), vy: dy * 4 + rnd(-1, 2), vz: dz * 4 + rnd(-2, 2), life: rnd(0.12, 0.25), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2.6, size: rnd(0.12, 0.3), drag: 3 });
  }
  /** …it ended there (or was never seen leaving: nothing happens). */
  end(id) { this.shots.delete(id); }

  /** A burst: `r` m wide. */
  burst(x, y, z, r, el = 'fire') {
    const c = ELEMENT[el] || ELEMENT.fire, n = Math.round(10 + r * 9);
    for (let k = 0; k < n; k++) {
      const a = rnd(0, 6.283), u = rnd(-0.2, 1), s = Math.sqrt(1 - Math.min(1, u * u)), v = rnd(0.4, 1) * (2 + r * 2.4), hot = Math.random();
      this.spark({ x, y, z, vx: Math.cos(a) * s * v, vy: u * v * 0.8 + 1, vz: Math.sin(a) * s * v, life: rnd(0.25, 0.6), r: c.edge[0] + (c.core[0] - c.edge[0]) * hot, g: c.edge[1] + (c.core[1] - c.edge[1]) * hot, b: c.edge[2] + (c.core[2] - c.edge[2]) * hot, glow: 1.25 + hot * 0.7, size: rnd(0.25, 0.6) * (0.7 + r * 0.16), drag: 2.4, grav: -1.5 });
    }
    // (its heart, for an instant; then smoke, when it was a large one)
    this.spark({ x, y, z, vx: 0, vy: 0.5, vz: 0, life: 0.14, r: c.core[0], g: c.core[1], b: c.core[2], glow: 2.2, size: 0.9 + r * 0.75 });
    if (r >= 3) for (let k = 0; k < 8; k++) { const a = rnd(0, 6.283), d = rnd(0, r * 0.4); this.spark({ x: x + Math.cos(a) * d, y: y + rnd(0, 0.6), z: z + Math.sin(a) * d, vx: Math.cos(a) * 0.6, vy: rnd(1.2, 2.4), vz: Math.sin(a) * 0.6, life: rnd(0.7, 1.2), r: 0.2, g: 0.18, b: 0.18, glow: 0.85, size: rnd(0.8, 1.5), drag: 1 }); }
    if (r >= 1.5) this.mark(2, x, y - 0.3, z, r * 1.15, 0.35, c.edge);
    this.shake = Math.max(this.shake, Math.min(0.5, r * 0.05) * Math.max(0, 1 - Math.hypot(x - this.camera.position.x, z - this.camera.position.z) / 45));
  }
  /** Lightning along a way: from point to point (`pts`: [[x, y, z], …]), jagged, gone in a blink. */
  arc(pts, el = 'lightning') {
    const c = ELEMENT[el] || ELEMENT.lightning;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(3, Math.round(d * 2.2));
      for (let k = 0; k <= n; k++) {
        const t = k / n, j = Math.sin(t * Math.PI) * 0.45; // (it strays most half way)
        this.spark({ x: a[0] + (b[0] - a[0]) * t + rnd(-j, j), y: a[1] + (b[1] - a[1]) * t + rnd(-j, j), z: a[2] + (b[2] - a[2]) * t + rnd(-j, j), vx: 0, vy: 0, vz: 0, life: rnd(0.1, 0.2), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2.4, size: rnd(0.14, 0.3) });
      }
      this.chip(b[0], b[1], b[2], el, 4);
    }
  }
  /** A ring of sparks thrown out round a point: `r` m. */
  ring(x, y, z, r, el = 'lightning') {
    const c = ELEMENT[el] || ELEMENT.lightning, n = Math.round(18 + r * 5);
    for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 + rnd(-0.1, 0.1), v = r * rnd(2.2, 3.2); this.spark({ x, y: y + rnd(0, 0.5), z, vx: Math.cos(a) * v, vy: rnd(0, 1.5), vz: Math.sin(a) * v, life: rnd(0.25, 0.4), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2, size: rnd(0.2, 0.45), drag: 2.6 }); }
    this.mark(2, x, y - 0.3, z, r, 0.4, c.edge);
  }
  /** The colours of an element, for who draws something of its own. */
  colors(el) { return ELEMENT[el] || ELEMENT.fire; }
  /** A small hit on something: a few sparks thrown off it. */
  chip(x, y, z, el = 'fire', n = 5) {
    const c = ELEMENT[el] || ELEMENT.fire;
    for (let k = 0; k < n; k++) this.spark({ x, y, z, vx: rnd(-3, 3), vy: rnd(0.5, 4), vz: rnd(-3, 3), life: rnd(0.15, 0.35), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2.2, size: rnd(0.08, 0.2), grav: 9, drag: 1 });
  }
  /** A machine falls apart: its light goes out in sparks, scraps of it fly. */
  wreck(x, y, z, size = 1) {
    const c = ELEMENT.corrupt;
    for (let k = 0; k < 16; k++) { const a = rnd(0, 6.283), v = rnd(1.5, 5) * size; this.spark({ x, y, z, vx: Math.cos(a) * v, vy: rnd(1.5, 5), vz: Math.sin(a) * v, life: rnd(0.35, 0.8), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2.4, size: rnd(0.1, 0.3) * size, grav: 7, drag: 0.8 }); }
    for (let k = 0; k < 9; k++) { const a = rnd(0, 6.283), v = rnd(1, 3.5) * size; this.spark({ x, y, z, vx: Math.cos(a) * v, vy: rnd(2, 5.5), vz: Math.sin(a) * v, life: rnd(0.6, 1.1), r: 0.16, g: 0.15, b: 0.2, glow: 0.95, size: rnd(0.14, 0.3) * size, kind: 1, grav: 11, drag: 0.4 }); }
    this.spark({ x, y, z, vx: 0, vy: 0, vz: 0, life: 0.12, r: c.core[0], g: c.core[1], b: c.core[2], glow: 3, size: 1.6 * size });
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
    const sparks = this.sparks;
    // what is in flight: a bright head, and what it leaves behind
    for (const [id, s] of this.shots) {
      let adv = Math.min(s.left, s.speed * dt);
      // (it stops where it is seen to hit — a machine, or one's own robot —: the rules say what it did a moment later)
      if (s.held) { if ((s.held -= dt) <= 0) { this.shots.delete(id); continue; } adv = 0; }
      else if (this.stops && this.stops(s, adv)) { s.held = 0.25; adv = 0; }
      s.x += s.dx * adv; s.y += s.dy * adv; s.z += s.dz * adv; s.left -= adv;
      const c = ELEMENT[s.el] || ELEMENT.fire;
      sparks._spawn({ x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, life: Math.max(0.06, dt * 1.6), r: c.core[0], g: c.core[1], b: c.core[2], glow: 2.2, size: s.size * 1.5 });
      for (let k = 0; k < 2; k++) { const back = Math.random() * adv; sparks._spawn({ x: s.x - s.dx * back + rnd(-0.08, 0.08), y: s.y - s.dy * back + rnd(-0.08, 0.08), z: s.z - s.dz * back + rnd(-0.08, 0.08), vx: rnd(-0.5, 0.5), vy: rnd(0, 0.9), vz: rnd(-0.5, 0.5), life: rnd(0.18, 0.34), r: c.edge[0], g: c.edge[1], b: c.edge[2], glow: 1.4, size: s.size * rnd(0.5, 0.95), drag: 1.5 }); }
      if (s.left <= 0 && !s.held) this.shots.delete(id);
    }
    // the marks on the ground
    this.uniforms.uTime.value = time;
    let n = 0;
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const k = this.marks[i];
      k.t += dt;
      if (k.t >= k.T) { this.marks.splice(i, 1); continue; }
      const d = k.r * 2;
      _m.makeScale(d, 1, d).setPosition(k.x, k.y + 0.12, k.z);
      _m.toArray(this.rings.instanceMatrix.array, n * 16);
      this.ringCol.set([k.col[0], k.col[1], k.col[2], k.kind === 0 ? 1 : 0.9], n * 4);
      this.ringKind.set([k.kind, k.t / k.T], n * 2);
      n++;
      // (ground that burns: flames rise from it)
      if (k.kind === 1 && Math.random() < dt * 26) { const a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * k.r; sparks._spawn({ x: k.x + Math.cos(a) * r, y: k.y + 0.1, z: k.z + Math.sin(a) * r, vx: 0, vy: rnd(1.2, 2.6), vz: 0, life: rnd(0.3, 0.6), r: 1, g: rnd(0.25, 0.55), b: 0.05, glow: 1.5, size: rnd(0.25, 0.55), drag: 0.6 }); }
    }
    this.rings.count = n; this.rings.visible = n > 0;
    if (n) { this.rings.instanceMatrix.needsUpdate = true; this.rings.geometry.attributes.iRing.needsUpdate = true; this.rings.geometry.attributes.iKind.needsUpdate = true; }
    // the numbers
    const w = this.engine.width, h = this.engine.height, v = this._v;
    for (const num of this.numbers) {
      if (!num.on) continue;
      num.t += dt;
      if (num.t > num.T) { num.on = false; num.el.style.display = 'none'; continue; }
      v.set(num.x, num.y + Math.min(num.t, 0.9) * 1.6, num.z).project(this.camera);
      if (v.z < -1 || v.z > 1) { num.el.style.display = 'none'; continue; }
      num.el.style.display = '';
      num.el.style.transform = `translate(${((v.x * 0.5 + 0.5) * w + num.vx * num.t).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%, -50%) scale(${(1 + Math.max(0, 0.18 - num.t) * 3).toFixed(2)})`;
      num.el.style.opacity = Math.min(1, (num.T - num.t) * 3).toFixed(2);
    }
    this.shake = Math.max(0, this.shake - dt * 1.6);
  }
}
