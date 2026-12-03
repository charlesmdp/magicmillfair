// What falls from the sky: rain as streaks, snow as flakes — one mesh, one draw call, in a box of air before the
// camera — and the rings the rain makes on the ponds — another. Everything is placed by the graphics card from a
// few numbers: a drop that leaves the box by one side comes back in by the other, so the same few thousand serve
// wherever the visitor goes, and the processor only says, each frame, how far it has all fallen.
import * as THREE from 'three';
import { makeMaterial, GLSL_COMMON, GLSL_LIGHTING } from '../render/globals.js';

const BOX = [26, 15, 26]; // m: the air that is filled, round a point a little before the camera
const SNOW_BOX = [19, 13, 19]; // …a smaller one for snow: the flakes are slow, it takes more of them near by
const AHEAD = 8; // m: how far before the camera that point is
const DROPS = 4600; // how many at the "High" quality (× the tier's share of particles; fewer on a phone)
const FIELD = 44, RINGS = 420; // the rings: the square of water they are spread over (m), how many

const VERT = /* glsl */ `
${GLSL_COMMON}
in vec4 aSeed;   // where in the box (0..1 each way), and a number of its own
in vec2 aCorner; // the corner of its small sheet: -1..1 across, 0..1 along
uniform vec3 uBox;
uniform vec3 uMid;    // the middle of the box
uniform vec3 uGone;   // how far the rain has fallen and drifted so far (m, kept within the box)
uniform vec3 uGoneB;  // …and the snow, which falls slower
uniform vec3 uVel;    // m/s: the way a drop goes (its streak lies along it)
uniform vec4 uDrop;   // a drop: width, length (m) — a flake: its size (m) — the share that is snow
uniform float uPixel; // the height of the picture in pixels (nothing is drawn thinner than one)
out vec2 vUv;
out float vFade;
out float vSnow;
out vec3 vWorld;
void main() {
  float snow = step(aSeed.w, uDrop.w - 0.0001);
  vec3 p = aSeed.xyz * uBox + mix(uGone, uGoneB, snow);
  p = mod(p - uMid + 0.5 * uBox, uBox) - 0.5 * uBox + uMid;
  // (a flake wanders as it falls)
  float w = aSeed.w * 37.0;
  p.xz += snow * 0.22 * vec2(sin(uTime * (0.7 + aSeed.x) + w), cos(uTime * (0.6 + aSeed.z) + w * 1.3));
  vec2 hw = worldHeights(p.xz);
  vec3 toCam = cameraPosition - p;
  float dist = length(toCam);
  // towards the sides of the box it thins out (nothing pops in or out), and so it does right against the eye
  vec3 e = abs(p - uMid) / (0.5 * uBox);
  vFade = (1.0 - smoothstep(0.6, 1.0, max(e.x, max(e.y, e.z)))) * smoothstep(mix(0.6, 0.25, snow), mix(3.2, 1.1, snow), dist);
  // (under the ground, under the water: not there)
  if (p.y < max(hw.x, hw.y) - 0.05 || vFade < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float thin = 2.0 * dist / (uPixel * projectionMatrix[1][1]); // one pixel, in metres, at that distance
  vec3 at;
  if (snow > 0.5) {
    float s = max(uDrop.z * (0.55 + 0.9 * fract(w)), 1.7 * thin);
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    at = p + (right * aCorner.x + up * (aCorner.y * 2.0 - 1.0)) * s * 0.5;
  } else {
    vec3 along = normalize(uVel), side = normalize(cross(along, toCam));
    at = p + side * aCorner.x * 0.5 * max(uDrop.x, 1.25 * thin) - along * aCorner.y * uDrop.y * (0.7 + 0.6 * fract(w));
  }
  vUv = aCorner;
  vSnow = snow;
  vWorld = at;
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}
`;

const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHTING}
uniform float uShow;
in vec2 vUv;
in float vFade;
in float vSnow;
in vec3 vWorld;
void main() {
  // a drop: a thin line, soft at its sides and its ends; a flake: a soft round
  float line = (1.0 - abs(vUv.x)) * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
  float round = 1.0 - smoothstep(0.3, 1.0, length(vec2(vUv.x, vUv.y * 2.0 - 1.0)));
  float a = mix(line * 0.5, round * 0.9, vSnow) * vFade * uShow;
  if (a < 0.004) discard;
  // lit by the sky all round, a little by the sun or the moon
  vec3 light = hemiAmbient(vec3(0.0, 1.0, 0.0)) * mix(1.5, 2.3, vSnow) + uSunColor * mix(0.1, 0.22, vSnow);
  vec3 col = applyFog(mix(vec3(0.8, 0.86, 0.94), vec3(1.0), vSnow) * light, vWorld, cameraPosition);
  gl_FragColor = vec4(outputColor(col) * a, a);
}
`;

const RING_VERT = /* glsl */ `
${GLSL_COMMON}
in vec4 aSeed;
in vec2 aCorner; // -1..1
uniform vec3 uMid;
uniform vec3 uField; // the side of the square of water (m), how long a ring lasts (s), how wide it grows (m)
out vec2 vP;
out float vAge;
out vec3 vWorld;
void main() {
  // each ring is born again somewhere else when it has faded
  float life = uField.y * (0.7 + 0.6 * aSeed.z), turn = uTime / life + aSeed.w, born = floor(turn);
  vAge = turn - born;
  vec2 h = fract(sin(vec2(dot(aSeed.xy + born * 0.137, vec2(127.1, 311.7)), dot(aSeed.xy + born * 0.137, vec2(269.5, 183.3)))) * 43758.5453);
  vec2 xz = mod(h * uField.x - uMid.xz + 0.5 * uField.x, uField.x) - 0.5 * uField.x + uMid.xz;
  vec2 hw = worldHeights(xz);
  float depth = hw.y - hw.x;
  // (only on still water: a pond, a pool, the edge of the sea where no swell reaches)
  if (hw.y < -30.0 || depth < 0.03 || (abs(hw.y) < 0.05 && depth > 0.5)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float r = uField.z * (0.5 + aSeed.z) * (0.12 + 0.88 * sqrt(vAge));
  vP = aCorner;
  vWorld = vec3(xz.x + aCorner.x * r, hw.y + 0.03, xz.y + aCorner.y * r);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
`;

const RING_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHTING}
uniform float uShow;
in vec2 vP;
in float vAge;
in vec3 vWorld;
void main() {
  float r = length(vP);
  float a = exp(-pow((r - 0.82) / 0.1, 2.0)) * (1.0 - vAge) * (1.0 - vAge) * uShow * (1.0 - smoothstep(30.0, 60.0, distance(vWorld, cameraPosition)));
  if (a < 0.01) discard;
  vec3 col = applyFog((hemiAmbient(vec3(0.0, 1.0, 0.0)) * 1.3 + uSunColor * 0.3) * vec3(0.92, 0.97, 1.0), vWorld, cameraPosition);
  a = min(a * 0.7, 0.7);
  gl_FragColor = vec4(outputColor(col) * a, a);
}
`;

/** `count` small sheets — four corners each — with a random seed of four numbers; `across`: the corners go -1..1 both ways (a square) or 0..1 along. */
function sheets(count, square) {
  const seed = new Float32Array(count * 16), corner = new Float32Array(count * 8), index = new Uint32Array(count * 6);
  let s = 0x9e3779b9;
  const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  const C = square ? [-1, -1, 1, -1, 1, 1, -1, 1] : [-1, 0, 1, 0, 1, 1, -1, 1];
  for (let i = 0; i < count; i++) {
    const r = [rnd(), rnd(), rnd(), rnd()];
    for (let k = 0; k < 4; k++) seed.set(r, i * 16 + k * 4);
    corner.set(C, i * 8);
    index.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  geo.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.setDrawRange(0, 0);
  return geo;
}

const BLEND = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

export class Fall {
  /** `tier`: the quality of this device (core/Quality.js): how many drops it is given. */
  constructor(tier) {
    this.count = Math.round(DROPS * (tier.particles || 1) * (tier.phone ? 0.6 : 1));
    this.rings = Math.round(RINGS * (tier.particles || 1) * (tier.phone ? 0.6 : 1));
    this.uniforms = {
      uBox: { value: new THREE.Vector3(...BOX) }, uMid: { value: new THREE.Vector3() }, uGone: { value: new THREE.Vector3() }, uGoneB: { value: new THREE.Vector3() },
      uVel: { value: new THREE.Vector3(0, -10, 0) }, uDrop: { value: new THREE.Vector4(0.012, 0.5, 0.05, 0) }, uPixel: { value: 600 }, uShow: { value: 0 },
    };
    this.mesh = new THREE.Mesh(sheets(this.count, false), makeMaterial({ uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, ...BLEND }));
    this.ringUniforms = { uMid: this.uniforms.uMid, uField: { value: new THREE.Vector3(FIELD, 0.9, 0.34) }, uShow: { value: 0 } };
    this.ring = new THREE.Mesh(sheets(this.rings, true), makeMaterial({ uniforms: this.ringUniforms, vertexShader: RING_VERT, fragmentShader: RING_FRAG, side: THREE.DoubleSide, ...BLEND }));
    for (const m of [this.mesh, this.ring]) { m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; }
    this.mesh.renderOrder = 1003; this.mesh.name = 'weather:fall'; // (after the world, the sky and the water)
    this.ring.renderOrder = 12; this.ring.name = 'weather:rings'; // (with the rings of the swimmers)
    this.group = new THREE.Group();
    this.group.name = 'weather';
    this.group.add(this.ring, this.mesh);
    this.amount = 0; // 0..1: how hard it falls now (eased)
    this.snow = 0; // 0..1: the share of it that is snow (eased)
    this.want = { amount: 0, snow: 0 };
    this.wind = [0, 0]; // m/s along x and z
    this._f = new THREE.Vector3();
    this._drawn = -1;
  }

  /** What should fall: `amount` 0…1 (0: nothing), `snow` 0…1 (the share of flakes), the wind (m/s, along x and z). */
  set(amount, snow, windX, windZ) {
    this.want.amount = amount;
    if (amount > 0) this.want.snow = snow; // (when it stops, it stops as what it was)
    this.wind[0] = windX; this.wind[1] = windZ;
  }

  /** Is there anything to do each frame? (while something falls, is about to — or has just stopped and is still shown) */
  get busy() { return this.amount > 0 || this.want.amount > 0 || this.mesh.visible || this.ring.visible; }

  /** Every frame while something falls (or is about to). `cover`: 0 under a roof of rock, where nothing does. */
  update(dt, camera, height, cover = 1) {
    const w = this.want, k = Math.min(1, dt * 0.9), u = this.uniforms;
    this.amount += (w.amount - this.amount) * k;
    if (w.amount <= 0 && this.amount < 0.004) this.amount = 0;
    this.snow += (w.snow - this.snow) * Math.min(1, dt * 0.5);
    const on = this.amount > 0;
    this.mesh.visible = on && cover > 0.01;
    this.ring.visible = on && this.snow < 0.6 && cover > 0.01;
    if (!on) return;
    // how many are drawn follows how hard it falls (they are in no order: the first ones are as good as any)
    const n = Math.round(this.count * Math.min(1, 0.25 + 0.75 * this.amount));
    if (n !== this._drawn) { this._drawn = n; this.mesh.geometry.setDrawRange(0, n * 6); this.ring.geometry.setDrawRange(0, Math.round(this.rings * Math.min(1, 0.2 + 0.8 * this.amount)) * 6); }
    // the box: a little before the camera, on the level
    const f = this._f.set(0, 0, -1).applyQuaternion(camera.quaternion);
    f.y = 0;
    if (f.lengthSq() > 1e-6) f.normalize();
    u.uMid.value.copy(camera.position).addScaledVector(f, AHEAD);
    // rain falls at ten metres a second, slanted by the wind; sleet slower; a flake drifts down and goes with the wind
    const s = this.snow, fall = 10 - 3.5 * Math.min(1, s * 2), vx = this.wind[0] * 0.55, vz = this.wind[1] * 0.55;
    u.uVel.value.set(vx, -fall, vz);
    const g = u.uGone.value, b = u.uGoneB.value, flake = 1.3 + 1.6 * (1 - s), box = u.uBox.value;
    box.set(BOX[0] + (SNOW_BOX[0] - BOX[0]) * s, BOX[1] + (SNOW_BOX[1] - BOX[1]) * s, BOX[2] + (SNOW_BOX[2] - BOX[2]) * s);
    g.x = (g.x + vx * dt) % box.x; g.y = (g.y - fall * dt) % box.y; g.z = (g.z + vz * dt) % box.z;
    b.x = (b.x + this.wind[0] * 0.8 * dt) % box.x; b.y = (b.y - flake * dt) % box.y; b.z = (b.z + this.wind[1] * 0.8 * dt) % box.z;
    u.uDrop.value.set(0.012, 0.36 + 0.3 * this.amount, 0.07, s);
    u.uPixel.value = height;
    u.uShow.value = cover * Math.min(1, this.amount * 4);
    this.ringUniforms.uShow.value = cover * Math.min(1, this.amount * 3) * (1 - s);
  }

  dispose() {
    for (const m of [this.mesh, this.ring]) { m.geometry.dispose(); m.material.dispose(); }
    this.group.removeFromParent();
  }
}
