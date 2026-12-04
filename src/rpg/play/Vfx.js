// What the powers are made of, for the eye: not dots of light but surfaces — ribbons of energy swept along a
// spine (a flame that trails, a bolt of lightning, a slash, a spiral), and shells (a ball of fire that swells and
// is eaten away, a wave of pressure, a dome). Two meshes for all of them, whatever their number: every ribbon is
// a strip of one geometry rewritten each frame, every shell an instance of one sphere. Their look comes from the
// world's own noise (uNoiseTex), scrolled and worn — no texture of their own, no image.
//
// Nothing here knows a power: ./Fx.js puts these together into what each power looks like.
//
// How long one lasts: `life` s from its birth, fading all the way (or from `from` s on). One that is `held` stays as
// it is until it is let go of — release(it, out) — and then fades in `out` s.
import * as THREE from 'three';
import { makeMaterial, GLSL_COMMON, GLSL_LIGHTING } from '../../render/globals.js';

const RIBBONS = 96, POINTS = 20; // ribbons alive at once; points along each
const SHELLS = 72;

const RIBBON_VERT = /* glsl */ `
${GLSL_COMMON}
in vec2 aUv;
in vec4 aLook;  // x: how far gone (0 fresh, 1 over), y: a seed, z: kind (0 a flame · 1 a bolt · 2 a sheet of light · 3 a wall of flame · 4 a line of fire), w: how visible
in vec3 aColA;  // its edge
in vec3 aColB;  // its heart
out vec2 vUv;
out vec4 vLook;
out vec3 vColA;
out vec3 vColB;
void main() {
  vUv = aUv; vLook = aLook; vColA = aColA; vColB = aColB;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;
// (the colours are given before the picture's own tone curve: a flame goes from nearly black at its torn edge,
// through the colour of its edge, to the colour of its heart)
const RAMP = /* glsl */ `
vec3 ramp(vec3 edge, vec3 heart, float heat) {
  return heat < 0.4 ? mix(edge * 0.1, edge, heat / 0.4) : mix(edge, heart, (heat - 0.4) / 0.6);
}
`;
const RIBBON_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHTING}
${RAMP}
uniform sampler2D uNoiseTex;
in vec2 vUv;
in vec4 vLook;
in vec3 vColA;
in vec3 vColB;
void main() {
  float gone = vLook.x, seed = vLook.y, kind = vLook.z;
  float across = 1.0 - abs(vUv.y * 2.0 - 1.0);
  float ends = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
  if (kind < 0.5 || (kind > 2.5 && kind < 3.5)) {
    // fire. Its stuff is the world's noise, two layers at two paces: along it for a flame that trails, upwards for a
    // wall that stands. It is cut out of the noise, sharply — and more and more of it is eaten away as it dies.
    bool wall = kind > 2.5;
    vec2 q = wall ? vec2(vUv.x * 2.6 + seed, vUv.y * 0.8 - uTime * 1.5 + seed * 3.1) : vec2(vUv.x * 2.2 - uTime * 1.7 + seed, vUv.y * 0.6 + seed * 3.1);
    float n = texture(uNoiseTex, q).r * 0.62 + texture(uNoiseTex, q * 2.7 + vec2(0.37, uTime * (wall ? -1.1 : 0.9))).g * 0.38;
    float shape = wall ? pow(1.0 - vUv.y, 0.75) * ends : across * smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.7, vUv.x);
    float body = shape * (wall ? 0.5 + n * 1.05 : 0.3 + n * 1.4);
    float cut = 0.2 + gone * 0.72;
    float a = smoothstep(cut, cut + 0.07, body) * vLook.w;
    if (a < 0.02) discard;
    float heat = clamp((body - cut) * 1.7, 0.0, 1.0);
    gl_FragColor = vec4(outputColor(ramp(vColA, vColB, heat)) * a, a * (0.94 - 0.4 * heat));
  } else if (kind > 3.5) {
    // a line of fire that stays: tongues of all heights, that lean and change, and gaps between them. How tall it
    // is at each place along it comes from the noise, slowly; its stuff goes up through that shape. White-hot at
    // its foot, the colour of its edge at its tips.
    float tall = texture(uNoiseTex, vec2(vUv.x * 1.9 + seed, uTime * 0.21 + seed * 1.7)).r * 0.55 + texture(uNoiseTex, vec2(vUv.x * 5.3 - seed, uTime * 0.47 + seed)).g * 0.45;
    float top = (0.3 + 0.7 * clamp((tall - 0.27) / 0.52, 0.0, 1.0)) * smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
    float h = vUv.y / max(top, 0.001);
    vec2 q = vec2(vUv.x * 3.4 + seed + (vUv.y - 0.5) * 0.25 * sin(uTime * 1.3 + seed * 5.0), vUv.y * 0.9 - uTime * 1.35 + seed * 3.1);
    float n = texture(uNoiseTex, q).r * 0.6 + texture(uNoiseTex, q * 2.9 + vec2(0.37, -uTime * 1.2)).g * 0.4;
    float body = (1.0 - h) * (0.5 + n * 1.1);
    float cut = 0.16 + gone * 0.9;
    float a = smoothstep(cut, cut + 0.06, body) * vLook.w;
    if (a < 0.02) discard;
    float heat = clamp((1.0 - h) * (0.45 + n * 0.9) * 1.25 - 0.12 - gone * 0.5, 0.0, 1.0);
    gl_FragColor = vec4(outputColor(ramp(vColA, vColB, heat)) * a, a * (0.92 - 0.45 * heat));
  } else if (kind < 1.5) {
    // a bolt: a white-hot core in a band of its colour — which is what lets it be seen in broad daylight —, whole
    // from end to end
    float n = texture(uNoiseTex, vec2(vUv.x * 3.0 + seed, uTime * 2.0)).r;
    float core = smoothstep(0.5, 0.78, across), band = smoothstep(0.0, 0.3, across), along = smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x);
    float a = clamp(band * along * (1.0 - gone * gone) * (0.8 + 0.4 * n), 0.0, 1.0) * vLook.w;
    if (a < 0.02) discard;
    gl_FragColor = vec4(outputColor(mix(vColA, vColB * 1.7, core)) * a, a * mix(0.85, 0.3, core));
  } else {
    // a sheet of light: soft, brightest along its middle
    float n = texture(uNoiseTex, vec2(vUv.x * 2.0 - uTime * 1.2 + seed, vUv.y * 0.5)).r;
    float a = across * across * smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.7, vUv.x) * (1.0 - gone) * (0.5 + 0.5 * n) * vLook.w;
    if (a < 0.02) discard;
    gl_FragColor = vec4(outputColor(mix(vColA, vColB, across * across)) * a, a * 0.3);
  }
}
`;

const SHELL_VERT = /* glsl */ `
${GLSL_COMMON}
uniform sampler2D uNoiseTex;
in vec4 iLook;  // x: how far gone, y: a seed, z: kind (0 a ball of fire · 1 a wave of pressure · 2 a dome · 3 a glow · 4 a cloud), w: how visible
in vec3 iColA;
in vec3 iColB;
out vec3 vN;
out vec3 vView;
out vec3 vLocal;
out vec4 vLook;
out vec3 vColA;
out vec3 vColB;
out float vAbove;
void main() {
  vLook = iLook; vColA = iColA; vColB = iColB;
  vec3 p = position;
  // (a ball of fire boils, and so does a cloud: its skin is pushed in and out by the noise)
  if (iLook.z < 0.5 || iLook.z > 3.5) { float n = texture(uNoiseTex, position.xy * 0.31 + position.z * 0.17 + vec2(iLook.y, uTime * 0.35)).r; p *= 0.8 + n * 0.45; }
  vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vAbove = wp.y - (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).y;
  vN = normalize(mat3(instanceMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  vLocal = position;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
const SHELL_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHTING}
${RAMP}
uniform sampler2D uNoiseTex;
in vec3 vN;
in vec3 vView;
in vec3 vLocal;
in vec4 vLook;
in vec3 vColA;
in vec3 vColB;
in float vAbove;
void main() {
  float gone = vLook.x, seed = vLook.y, kind = vLook.z;
  float rim = 1.0 - abs(dot(normalize(vN), normalize(vView))); // 0 facing the eye, 1 at the edge of the shape
  vec2 q = vLocal.xy * 0.45 + vLocal.z * 0.23 + seed;
  float n = texture(uNoiseTex, q + vec2(0.0, uTime * 0.5)).r * 0.6 + texture(uNoiseTex, q * 2.4 - vec2(uTime * 0.7, 0.0)).g * 0.4;
  if (kind < 0.5) {
    // a ball of fire: hot inside, torn at its edge, eaten away from the edge inwards as it goes
    float body = (1.0 - rim * 0.7) * (0.42 + n * 1.05);
    float cut = 0.18 + gone * 1.0;
    float a = smoothstep(cut, cut + 0.07, body) * vLook.w;
    if (a < 0.02) discard;
    float heat = clamp((body - cut) * 1.5, 0.0, 1.0);
    gl_FragColor = vec4(outputColor(ramp(vColA, vColB, heat)) * a, a * (0.96 - 0.4 * heat));
    return;
  }
  if (kind > 3.5) {
    // a cloud: torn at its edge like the ball of fire, but it hides what is behind it and gives no light — dark at
    // its edge (its first colour), paler where it swells towards the eye (its second)
    float body = (1.0 - rim * 0.7) * (0.42 + n * 1.05);
    float cut = 0.18 + gone * 1.0;
    float a = smoothstep(cut, cut + 0.12, body) * vLook.w;
    if (a < 0.02) discard;
    gl_FragColor = vec4(outputColor(mix(vColA, vColB, clamp((body - cut) * 1.3, 0.0, 1.0))) * a, a);
    return;
  }
  float a;
  vec3 col;
  if (kind < 1.5) {
    // a wave of pressure: seen at its edge only
    a = pow(rim, 3.0) * (1.0 - gone) * (0.6 + 0.5 * n);
    col = mix(vColA, vColB, rim);
  } else if (kind < 2.5) {
    // a dome: its rim, and lines of force that crawl over it — nothing of it under the ground
    if (vAbove < 0.0) discard;
    float lat = abs(fract(vLocal.y * 5.0 + uTime * 0.12) - 0.5), lon = abs(fract(atan(vLocal.z, vLocal.x) * 1.9099 + vLocal.y * 1.5) - 0.5);
    float lines = smoothstep(0.46, 0.5, max(lat, lon));
    a = (pow(rim, 2.2) * 0.6 + lines * 0.2 + 0.03 + 0.06 * n) * (1.0 - gone * gone);
    col = mix(vColA, vColB, lines * 0.7 + rim * 0.3);
  } else {
    // a glow: brightest at its heart, nothing at its edge
    a = pow(1.0 - rim, 2.6) * (1.0 - gone) * 0.55;
    col = mix(vColA, vColB, pow(1.0 - rim, 4.0));
  }
  a = clamp(a, 0.0, 1.0) * vLook.w;
  if (a < 0.02) discard;
  gl_FragColor = vec4(outputColor(col) * a, a * 0.1);
}
`;

const _t = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Vector3(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _one = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export class Vfx {
  constructor(scene) {
    // ---- the ribbons: one geometry, a strip each
    const verts = RIBBONS * POINTS * 2;
    this.pos = new Float32Array(verts * 3); this.uv = new Float32Array(verts * 2); this.look = new Float32Array(verts * 4); this.colA = new Float32Array(verts * 3); this.colB = new Float32Array(verts * 3);
    const index = new Uint16Array(RIBBONS * (POINTS - 1) * 6);
    for (let r = 0, k = 0; r < RIBBONS; r++) for (let i = 0; i < POINTS - 1; i++) { const a = (r * POINTS + i) * 2; index[k++] = a; index[k++] = a + 1; index[k++] = a + 2; index[k++] = a + 1; index[k++] = a + 3; index[k++] = a + 2; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aUv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aLook', new THREE.BufferAttribute(this.look, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColA', new THREE.BufferAttribute(this.colA, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColB', new THREE.BufferAttribute(this.colB, 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.setDrawRange(0, 0);
    const blend = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
    this.ribbonMesh = new THREE.Mesh(g, makeMaterial({ vertexShader: RIBBON_VERT, fragmentShader: RIBBON_FRAG, ...blend }));
    this.ribbonMesh.name = 'rpg-ribbons'; this.ribbonMesh.frustumCulled = false; this.ribbonMesh.matrixAutoUpdate = false; this.ribbonMesh.renderOrder = 12; this.ribbonMesh.visible = false;
    scene.add(this.ribbonMesh);
    this.ribbons = []; // those alive: { pts: Float32Array(POINTS * 3), n, width, taper, kind, colA, colB, t, life, alpha, seed, flat, step(r, dt, t) }
    this._free = []; // (their points, kept to be used again)
    // ---- the shells: one sphere, an instance each
    const ball = new THREE.IcosahedronGeometry(1, 3);
    this.sLook = new Float32Array(SHELLS * 4); this.sColA = new Float32Array(SHELLS * 3); this.sColB = new Float32Array(SHELLS * 3);
    ball.setAttribute('iLook', new THREE.InstancedBufferAttribute(this.sLook, 4).setUsage(THREE.DynamicDrawUsage));
    ball.setAttribute('iColA', new THREE.InstancedBufferAttribute(this.sColA, 3).setUsage(THREE.DynamicDrawUsage));
    ball.setAttribute('iColB', new THREE.InstancedBufferAttribute(this.sColB, 3).setUsage(THREE.DynamicDrawUsage));
    this.shellMesh = new THREE.InstancedMesh(ball, makeMaterial({ vertexShader: SHELL_VERT, fragmentShader: SHELL_FRAG, ...blend }), SHELLS);
    this.shellMesh.name = 'rpg-shells'; this.shellMesh.frustumCulled = false; this.shellMesh.matrixAutoUpdate = false; this.shellMesh.renderOrder = 11; this.shellMesh.count = 0; this.shellMesh.visible = false;
    this.shellMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.shellMesh);
    this.shells = []; // those alive: { x, y, z, r0, r1, kind, colA, colB, t, life, alpha, seed, ease, sy, step(s, dt) }
  }

  /**
   * A ribbon. `o`: { n: points (2 to 20), width (m), taper: [at its head, at its tail] (shares of the width), kind: 0 a
   * flame · 1 a bolt · 2 a sheet of light · 3 a wall of flame, that is thrown · 4 a line of fire, that stays, colA: its edge [r, g, b], colB: its heart, life (s) —
   * or held —, from, alpha, flat: it lies flat (seen from above) instead of facing the eye — or stand: it stands
   * upright on the line of its points, like a curtain —, step(r, dt, t): called each frame to put its points
   * (r.pts: x, y, z each, head first) }. → the ribbon (its points can be written at once), or null when all are
   * taken.
   */
  ribbon(o) {
    if (this.ribbons.length >= RIBBONS) return null;
    const r = { n: POINTS, width: 0.5, taper: [1, 0.2], kind: 0, colA: [1, 0.3, 0.05], colB: [1, 0.8, 0.3], t: 0, life: 0.4, from: 0, held: false, alpha: 1, seed: Math.random() * 7, flat: false, stand: false, step: null, ...o };
    r.n = Math.max(2, Math.min(POINTS, r.n | 0));
    r.pts = this._free.pop() || new Float32Array(POINTS * 3);
    this.ribbons.push(r);
    return r;
  }
  /**
   * A shell. `o`: { x, y, z, r0: its radius at first, r1: at last, grow: in so many s (its whole life unless said), kind:
   * 0 a ball of fire · 1 a wave of pressure · 2 a dome · 3 a glow · 4 a cloud, colA, colB, life (s) — or held —, from, alpha, sy:
   * how tall for how wide (1: a ball), ease: how it swells (1 evenly, less: fast then slow), step(s, dt): called
   * each frame (to move it) }. → the shell, or null.
   */
  shell(o) {
    if (this.shells.length >= SHELLS) return null;
    const s = { x: 0, y: 0, z: 0, r0: 0.3, r1: 1, grow: 0, kind: 0, colA: [1, 0.3, 0.05], colB: [1, 0.8, 0.3], t: 0, life: 0.4, from: 0, held: false, alpha: 1, seed: Math.random() * 7, sy: 1, ease: 0.5, step: null, ...o };
    this.shells.push(s);
    return s;
  }
  /** Lets go of something that was held: it fades in `out` s. (Something that was not held just goes sooner.) */
  release(o, out = 0.25) { if (!o || o.dead) return; o.held = false; o.from = o.t; o.life = o.t + out; }
  /** How far gone one is (0 fresh, 1 over). */
  _gone(o) { return o.held ? 0 : Math.min(1, Math.max(0, (o.t - o.from) / Math.max(1e-3, o.life - o.from))); }

  update(dt, camera) {
    const cam = camera.position, P = this.pos, U = this.uv, L = this.look, A = this.colA, B = this.colB;
    let n = 0;
    for (let k = this.ribbons.length - 1; k >= 0; k--) {
      const r = this.ribbons[k];
      r.t += dt;
      if ((!r.held && r.t >= r.life) || r.dead) { r.dead = true; this._free.push(r.pts); this.ribbons.splice(k, 1); continue; }
      if (r.step) r.step(r, dt, r.t);
    }
    for (const r of this.ribbons) {
      const pts = r.pts, m = r.n, gone = this._gone(r), base = n * POINTS * 2;
      for (let i = 0; i < POINTS; i++) {
        // (a ribbon of fewer points than a strip holds ends where its last point is: the rest of the strip is nothing)
        const j = Math.min(i, m - 1), a = Math.max(0, j - 1), b = Math.min(m - 1, j + 1);
        _p.set(pts[j * 3], pts[j * 3 + 1], pts[j * 3 + 2]);
        _t.set(pts[b * 3] - pts[a * 3], pts[b * 3 + 1] - pts[a * 3 + 1], pts[b * 3 + 2] - pts[a * 3 + 2]);
        if (r.stand) _s.set(0, 1, 0); else if (r.flat) _s.crossVectors(_t, UP); else _s.crossVectors(_t, _c.subVectors(cam, _p));
        const len = _s.length();
        if (len > 1e-6) _s.multiplyScalar(1 / len); else _s.set(1, 0, 0);
        const u = m > 1 ? j / (m - 1) : 0, w = i >= m ? 0 : r.width * 0.5 * (r.taper[0] + (r.taper[1] - r.taper[0]) * u);
        const v = (base + i * 2) * 3;
        // (one that stands has its points along its foot: all of it is above them)
        if (r.stand) { P[v] = _p.x; P[v + 1] = _p.y; P[v + 2] = _p.z; P[v + 3] = _p.x; P[v + 4] = _p.y + w * 2; P[v + 5] = _p.z; }
        else { P[v] = _p.x - _s.x * w; P[v + 1] = _p.y - _s.y * w; P[v + 2] = _p.z - _s.z * w; P[v + 3] = _p.x + _s.x * w; P[v + 4] = _p.y + _s.y * w; P[v + 5] = _p.z + _s.z * w; }
        const q = (base + i * 2) * 2;
        U[q] = u; U[q + 1] = 0; U[q + 2] = u; U[q + 3] = 1;
        for (let side = 0; side < 2; side++) {
          const o4 = (base + i * 2 + side) * 4, o3 = (base + i * 2 + side) * 3;
          L[o4] = gone; L[o4 + 1] = r.seed; L[o4 + 2] = r.kind; L[o4 + 3] = r.alpha;
          A[o3] = r.colA[0]; A[o3 + 1] = r.colA[1]; A[o3 + 2] = r.colA[2];
          B[o3] = r.colB[0]; B[o3 + 1] = r.colB[1]; B[o3 + 2] = r.colB[2];
        }
      }
      n++;
    }
    const g = this.ribbonMesh.geometry;
    this.ribbonMesh.visible = n > 0;
    g.setDrawRange(0, n * (POINTS - 1) * 6);
    if (n) for (const k of ['position', 'aUv', 'aLook', 'aColA', 'aColB']) g.attributes[k].needsUpdate = true;

    let c = 0;
    for (let k = this.shells.length - 1; k >= 0; k--) {
      const s = this.shells[k];
      s.t += dt;
      if ((!s.held && s.t >= s.life) || s.dead) { s.dead = true; this.shells.splice(k, 1); continue; }
      if (s.step) s.step(s, dt);
    }
    for (const s of this.shells) {
      const f = Math.min(1, s.t / (s.grow || (s.held ? 0.3 : s.life))), r = s.r0 + (s.r1 - s.r0) * (s.ease === 1 ? f : 1 - (1 - f) ** (1 / s.ease));
      _m.compose(_p.set(s.x, s.y, s.z), _q.identity(), _one.set(r, r * s.sy, r));
      _m.toArray(this.shellMesh.instanceMatrix.array, c * 16);
      const L = this.sLook, o = c * 4;
      L[o] = this._gone(s); L[o + 1] = s.seed; L[o + 2] = s.kind; L[o + 3] = s.alpha;
      this.sColA.set(s.colA, c * 3); this.sColB.set(s.colB, c * 3);
      c++;
    }
    this.shellMesh.count = c; this.shellMesh.visible = c > 0;
    if (c) { this.shellMesh.instanceMatrix.needsUpdate = true; const sg = this.shellMesh.geometry; sg.attributes.iLook.needsUpdate = true; sg.attributes.iColA.needsUpdate = true; sg.attributes.iColB.needsUpdate = true; }
  }
}

/** A ribbon that follows something: its head is where the thing is now, the points behind it `gap` m from one another along where it has been. */
export function trail(r, x, y, z, gap) {
  const p = r.pts, n = r.n;
  if (!r.begun) { r.begun = true; for (let i = 0; i < n; i++) { p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; } return; }
  if (Math.hypot(x - p[3], y - p[4], z - p[5]) >= gap) p.copyWithin(3, 0, (n - 1) * 3);
  p[0] = x; p[1] = y; p[2] = z;
}

/** Puts `n` points of a ribbon along a straight line from a to b, strayed from it by up to `amp` m — most half way — (a bolt of lightning). */
export function jagged(r, ax, ay, az, bx, by, bz, amp) {
  const n = r.n, pts = r.pts;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), k = Math.sin(t * Math.PI) * amp, e = i === 0 || i === n - 1 ? 0 : 1;
    pts[i * 3] = ax + (bx - ax) * t + (Math.random() * 2 - 1) * k * e;
    pts[i * 3 + 1] = ay + (by - ay) * t + (Math.random() * 2 - 1) * k * e;
    pts[i * 3 + 2] = az + (bz - az) * t + (Math.random() * 2 - 1) * k * e;
  }
}
