// Draws the corrupted machines. Each kind of part of each family is ONE instanced mesh for all the machines in
// view (a pack of forty spiders: two draw calls — their bodies, their legs), moved by a matrix per part worked out
// here: no skeleton, no mixer. Plus one mesh for the shadows under them and one for their health bars.
//
// What is drawn is what the link says of each machine (./Link.js: where it is — eased between two steps of the
// rules —, what it is doing, how much it has left): nothing here decides anything.
import * as THREE from 'three';
import { makeMaterial, GLSL_COMMON, GLSL_SHADOW, GLSL_LIGHTING } from '../../render/globals.js';
import { recipes } from './shapes.js';
import { loadRig, GLSL_RIG } from './Rigs.js';
import { STATE } from '../core/instance.js';
import { MODIFIERS } from '../tables/modifiers.js';
import { MODELS } from '../tables/models.js';

const MAX = 96; // machines of one family drawn at once
const FAR = 150; // m: further away a machine is not drawn

const VERT = /* glsl */ `
${GLSL_COMMON}
${GLSL_SHADOW}
${GLSL_LIGHTING}
in float aGlow;
in vec4 iFx; // x: the flash of a hit (0 to 1), y: how strong its glow, z: how far gone (0 whole, 1 nothing left), w: 1 on fire, -1 frozen
out vec3 vCol;
out vec3 vLight;
out float vFog;
out vec3 vFogCol;
out float vGlow;
out vec4 vFx;
void main() {
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vec3 N = normalize(mat3(instanceMatrix) * normal);
  vLight = uSunColor * max(dot(N, uSunDir), 0.0) * sunShadow(wp.xyz, vec3(0.0, 1.0, 0.0)) + hemiAmbient(N) * 1.05;
  vCol = color * instanceColor;
  vGlow = aGlow;
  vFx = iFx;
  vec3 f0 = applyFog(vec3(0.0), wp.xyz, cameraPosition), f1 = applyFog(vec3(1.0), wp.xyz, cameraPosition);
  vFog = 1.0 - (f1.r - f0.r);
  vFogCol = f0 / max(vFog, 1e-3);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
// A family that has a model (./Rigs.js): the same, each vertex first put where its pose puts it — between two
// poses, `iAnim.z` of the way from the first to the second.
const RIG_VERT = /* glsl */ `
${GLSL_COMMON}
${GLSL_SHADOW}
${GLSL_LIGHTING}
${GLSL_RIG}
in float aGlow;
in vec4 iFx;
in vec3 iAnim;
out vec3 vCol;
out vec3 vLight;
out float vFog;
out vec3 vFogCol;
out float vGlow;
out vec4 vFx;
void main() {
  mat4 pose = poseAt(iAnim.x);
  if (iAnim.z > 0.001) pose = pose * (1.0 - iAnim.z) + poseAt(iAnim.y) * iAnim.z;
  vec4 wp = modelMatrix * instanceMatrix * vec4((pose * vec4(position, 1.0)).xyz, 1.0);
  vec3 N = normalize(mat3(instanceMatrix) * (mat3(pose) * normal));
  vLight = uSunColor * max(dot(N, uSunDir), 0.0) * sunShadow(wp.xyz, vec3(0.0, 1.0, 0.0)) + hemiAmbient(N) * 1.05;
  vCol = color * instanceColor;
  vGlow = aGlow;
  vFx = iFx;
  vec3 f0 = applyFog(vec3(0.0), wp.xyz, cameraPosition), f1 = applyFog(vec3(1.0), wp.xyz, cameraPosition);
  vFog = 1.0 - (f1.r - f0.r);
  vFogCol = f0 / max(vFog, 1e-3);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHTING}
uniform vec3 uGlowColor;
in vec3 vCol;
in vec3 vLight;
in float vFog;
in vec3 vFogCol;
in float vGlow;
in vec4 vFx;
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  // (falling apart: more and more of it is simply not there)
  if (vFx.z > 0.0 && grain(floor(gl_FragCoord.xy * 0.5)) < vFx.z) discard;
  vec3 c = vCol * vLight;
  c = mix(c, uGlowColor * (0.75 + vFx.y * 0.7), vGlow);               // the corruption: a light of its own in the seams
  if (vFx.w < -0.5) c = mix(c, vec3(0.55, 0.85, 1.25) * (0.75 + 0.5 * vLight.g), 0.62);               // frozen: under ice
  else c = mix(c, vec3(1.0, 0.3, 0.04), vFx.w * (0.16 + 0.1 * sin(uTime * 17.0 + gl_FragCoord.y * 0.2))); // on fire: it glows red
  c = mix(c, vec3(1.5, 1.4, 1.3), vFx.x * 0.85);                       // hit: a flash
  gl_FragColor = vec4(outputColor(mix(c, vFogCol, vFog)), 1.0);
}
`;

// The shadow under a machine: a dark round patch on the ground.
const BLOB_VERT = /* glsl */ `
${GLSL_COMMON}
out vec2 vUv;
out float vA;
in float iA;
void main() {
  vUv = position.xz * 2.0;
  vA = iA;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
}
`;
const BLOB_FRAG = /* glsl */ `
in vec2 vUv;
in float vA;
void main() {
  float a = smoothstep(1.0, 0.2, length(vUv)) * vA;
  if (a < 0.01) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.02, a);
}
`;
// The health bars: small boards that always face the camera.
const BAR_VERT = /* glsl */ `
in vec4 iBar;  // where (x, y, z) and how much is left (0 to 1)
in vec3 iLook; // how wide (m), how visible (0 to 1), its rank
out vec2 vUv;
out vec3 vLook;
out float vLeft;
void main() {
  vUv = position.xy + 0.5;
  vLook = iLook;
  vLeft = iBar.w;
  vec4 mv = viewMatrix * vec4(iBar.xyz, 1.0);
  float far = 1.0 + max(0.0, -mv.z - 12.0) * 0.035; // (a little larger far away: it stays readable)
  mv.xy += position.xy * vec2(iLook.x, 0.13) * far;
  gl_Position = projectionMatrix * mv;
}
`;
const BAR_FRAG = /* glsl */ `
in vec2 vUv;
in vec3 vLook;
in float vLeft;
void main() {
  vec2 e = min(vUv, 1.0 - vUv) * vec2(vLook.x / 0.13, 1.0);
  float edge = step(min(e.x, e.y), 0.14);
  vec3 full = vLook.z > 1.5 ? vec3(1.0, 0.62, 0.1) : vLook.z > 0.5 ? vec3(0.35, 0.65, 1.0) : vec3(0.95, 0.22, 0.3);
  vec3 c = vUv.x < vLeft ? full : vec3(0.1, 0.08, 0.14);
  c = mix(c, vec3(0.02, 0.01, 0.05), edge);
  gl_FragColor = vec4(c, vLook.y * 0.92);
}
`;

const _m = new THREE.Matrix4(), _b = new THREE.Matrix4(), _l = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
const frac = (seed, shift) => ((seed >>> shift) & 255) / 255;

/** One kind of part: an instanced mesh, filled again at every frame. */
class Part {
  constructor(geometry, material, max, scene, name) {
    this.fx = new Float32Array(max * 4);
    geometry.setAttribute('iFx', new THREE.InstancedBufferAttribute(this.fx, 4).setUsage(THREE.DynamicDrawUsage));
    const mesh = (this.mesh = new THREE.InstancedMesh(geometry, material, max));
    mesh.name = name; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, _c.setRGB(1, 1, 1));
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    this.max = max; this.n = 0;
    scene.add(mesh);
  }
  add(matrix, v) {
    if (this.n >= this.max) return;
    const i = this.n++;
    matrix.toArray(this.mesh.instanceMatrix.array, i * 16);
    const col = this.mesh.instanceColor.array;
    col[i * 3] = v.tint[0]; col[i * 3 + 1] = v.tint[1]; col[i * 3 + 2] = v.tint[2];
    const fx = this.fx;
    fx[i * 4] = v.flash; fx[i * 4 + 1] = v.glow; fx[i * 4 + 2] = v.gone; fx[i * 4 + 3] = v.frozen ? -1 : v.burning ? 1 : 0;
  }
  end() {
    const mesh = this.mesh;
    mesh.count = this.n;
    mesh.visible = this.n > 0;
    if (this.n) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; mesh.geometry.attributes.iFx.needsUpdate = true; }
    this.n = 0;
  }
}

/** A family that has a model: one instanced mesh, each machine a pose of it (two rows of the model's texture, and how far between them). */
class Rigged {
  constructor(rig, material, max, scene, name) {
    const g = rig.geometry;
    this.rig = rig;
    this.fx = new Float32Array(max * 4); this.anim = new Float32Array(max * 3);
    g.setAttribute('iFx', new THREE.InstancedBufferAttribute(this.fx, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('iAnim', new THREE.InstancedBufferAttribute(this.anim, 3).setUsage(THREE.DynamicDrawUsage));
    const mesh = (this.mesh = new THREE.InstancedMesh(g, material, max));
    mesh.name = name; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, _c.setRGB(1, 1, 1));
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    this.max = max; this.n = 0;
    scene.add(mesh);
  }
  add(matrix, v) {
    if (this.n >= this.max) return;
    const i = this.n++;
    matrix.toArray(this.mesh.instanceMatrix.array, i * 16);
    const col = this.mesh.instanceColor.array;
    col[i * 3] = v.livery[0]; col[i * 3 + 1] = v.livery[1]; col[i * 3 + 2] = v.livery[2];
    const fx = this.fx, a = this.anim;
    fx[i * 4] = v.flash; fx[i * 4 + 1] = v.glow; fx[i * 4 + 2] = v.gone; fx[i * 4 + 3] = v.frozen ? -1 : v.burning ? 1 : 0;
    a[i * 3] = v.row; a[i * 3 + 1] = v.rowB; a[i * 3 + 2] = v.mix;
  }
  end() {
    const mesh = this.mesh;
    mesh.count = this.n;
    mesh.visible = this.n > 0;
    if (this.n) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; mesh.geometry.attributes.iFx.needsUpdate = true; mesh.geometry.attributes.iAnim.needsUpdate = true; }
    this.n = 0;
  }
}

/**
 * Which pose of its model a machine is in (`v.row`, `v.rowB`, `v.mix`): standing, moving — its steps follow the
 * ground it covers —, winding up its blow so that it lands when the rules say it does, carried, falling. When what it does
 * changes, it goes from the pose it was in to the new one in a moment, not at once.
 */
function animate(v, rig, dt, time) {
  if (v.frozen && !v.dead && v.clip) return; // (frozen: it holds the pose it was caught in)
  const C = rig.clips;
  const want = v.dead ? C.fall : v.state === STATE.rush && C.rush ? C.rush : v.state === STATE.windup || v.struck > 0 ? C.strike : v.stride > 0.45 ? C.move : C.idle;
  if (want !== v.clip) { v.rowFrom = v.row; v.blend = v.clip ? 1 : 0; v.clip = want; v.clipT = 0; }
  if (v.dead || want === C.rush) v.clipT = Math.min(want.secs, v.clipT + dt); // (once, and it stays down — or holds the end of its leap)
  else if (want === C.strike) {
    // (wound up to the moment the blow lands, then the rest of it)
    if (v.state === STATE.windup) { v.clipT = Math.min(1, v.wind / v.windT) * rig.strikeAt * want.secs; v.struck = 0.5; }
    else { v.clipT = Math.min(want.secs, Math.max(v.clipT, rig.strikeAt * want.secs) + dt); v.struck = v.clipT >= want.secs ? 0 : v.struck - dt; }
  } else if (want === C.move && !v.fly) v.clipT = (((v.gait / (Math.PI * 2)) % 1) + 1) % 1 * want.secs;
  else v.clipT = (time * (want === C.move ? 1.3 : 1) + v.vary[0] * 7) % want.secs;
  const f = Math.min(want.n - 1.001, (v.clipT / want.secs) * (want.n - 1)), f0 = Math.floor(f);
  if (v.blend > 0) {
    v.blend = Math.max(0, v.blend - dt / 0.16);
    v.row = want.from + f0; v.rowB = v.rowFrom; v.mix = v.blend;
  } else { v.row = want.from + f0; v.rowB = want.from + f0 + 1; v.mix = f - f0; }
}

/**
 * How each family is put together and moves: (view, parts, body matrix, time). `_b` is the machine itself — where it
 * is, which way it faces, its size —; each part is placed in it.
 */
const POSES = {
  golem(v, parts, time) {
    const winding = v.state === STATE.windup ? Math.min(1, v.wind * 1.3) : 0, step = Math.sin(v.gait) * 0.55 * v.stride;
    // (it leans into its walk, rears back as it raises its arms, and comes down with them)
    _l.makeRotationX(0.08 * v.stride - 0.22 * winding + 0.4 * v.lunge).setPosition(0, Math.abs(Math.sin(v.gait)) * 0.05 * v.stride, 0);
    _m.multiplyMatrices(_b, _l);
    parts.torso.add(_m, v);
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? -1 : 1, arm = i < 2;
      // arms swing against the legs; before a slam they go up over its head — and come down
      const swing = arm ? -step * side - 2.7 * winding + 1.1 * v.lunge : step * side;
      _e.set(swing, 0, arm ? side * (0.12 + 0.25 * winding) : 0);
      _l.makeRotationFromEuler(_e).setPosition(side * (arm ? 0.82 : 0.3), arm ? 1.56 : 0.86, 0);
      _m.multiplyMatrices(_b, _l);
      parts.limb.add(_m, v);
    }
  },
  spider(v, parts, time) {
    const winding = v.state === STATE.windup ? Math.min(1, v.wind * 4) : 0;
    // (it rears up before it bites, and lunges as the blow lands)
    _l.makeRotationX(-0.38 * winding).setPosition(0, 0.05 * winding + Math.abs(Math.sin(v.gait * 2)) * 0.03, v.lunge * 0.7);
    _m.multiplyMatrices(_b, _l);
    parts.body.add(_m, v);
    const reach = 0.86 + v.vary[1] * 0.3;
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? 1 : -1, k = i % 4, phase = v.gait + (k + (side > 0 ? 0 : 1)) * Math.PI;
      const splay = -0.95 + k * 0.63 + Math.sin(phase) * 0.34 * v.stride, lift = Math.max(0, Math.cos(phase)) * 0.3 * v.stride + (k === 0 ? 0.75 * winding : 0);
      _e.set(0, side > 0 ? splay : Math.PI - splay, lift);
      _l.makeRotationFromEuler(_e).scale(_s.set(reach, 1, 1)).setPosition(side * 0.27, 0.47, 0.34 - k * 0.21);
      _m.multiplyMatrices(_b, _l);
      parts.leg.add(_m, v);
    }
  },
  drone(v, parts, time) {
    const bob = Math.sin(time * 2.1 + v.vary[0] * 6.28) * 0.14, winding = v.state === STATE.windup ? Math.min(1, v.wind * 3) : 0;
    _l.makeRotationX(0.22 * v.stride - 0.3 * winding).setPosition(0, bob, -0.25 * winding + v.lunge * 0.4);
    _m.multiplyMatrices(_b, _l);
    parts.core.add(_m, v);
    _e.set(0.32, time * (1.6 + 5 * winding) + v.vary[2] * 6.28, 0.12);
    _l.makeRotationFromEuler(_e).setPosition(0, bob, 0);
    _m.multiplyMatrices(_b, _l);
    parts.ring.add(_m, v);
  },
};

export class Monsters {
  constructor(scene, world) {
    this.world = world;
    this.material = makeMaterial({ uniforms: { uGlowColor: { value: new THREE.Color(0.8, 0.06, 1.0) } }, vertexShader: VERT, fragmentShader: FRAG, vertexColors: true });
    this.material.name = 'rpg-machines';
    this.kinds = {};
    for (const [shape, r] of Object.entries(recipes())) {
      const parts = {};
      for (const [name, geo] of Object.entries(r.parts)) parts[name] = new Part(geo, this.material, MAX * r.count[name], scene, `rpg-${shape}-${name}`);
      this.kinds[shape] = parts;
    }
    // the families that have a model: each is drawn with it from the moment it has come (and with its solids until then)
    this.rigs = {};
    this.asked = {}; // the models asked for, by shape: the promise of each
    this.scene = scene;
    this.loading = this.load();
    // the shadows
    const blob = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.blobA = new Float32Array(MAX * 2);
    blob.setAttribute('iA', new THREE.InstancedBufferAttribute(this.blobA, 1).setUsage(THREE.DynamicDrawUsage));
    this.blobs = new THREE.InstancedMesh(blob, makeMaterial({ vertexShader: BLOB_VERT, fragmentShader: BLOB_FRAG, transparent: true, depthWrite: false }), MAX * 2);
    this.blobs.name = 'rpg-shadows'; this.blobs.frustumCulled = false; this.blobs.matrixAutoUpdate = false; this.blobs.renderOrder = 3; this.blobs.count = 0;
    this.blobs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.blobs);
    // the health bars
    const bar = new THREE.PlaneGeometry(1, 1);
    this.barAt = new Float32Array(MAX * 4); this.barLook = new Float32Array(MAX * 3);
    bar.setAttribute('iBar', new THREE.InstancedBufferAttribute(this.barAt, 4).setUsage(THREE.DynamicDrawUsage));
    bar.setAttribute('iLook', new THREE.InstancedBufferAttribute(this.barLook, 3).setUsage(THREE.DynamicDrawUsage));
    this.bars = new THREE.InstancedMesh(bar, new THREE.ShaderMaterial({ vertexShader: BAR_VERT, fragmentShader: BAR_FRAG, transparent: true, depthWrite: false, depthTest: false }), MAX);
    this.bars.name = 'rpg-bars'; this.bars.frustumCulled = false; this.bars.matrixAutoUpdate = false; this.bars.renderOrder = 20; this.bars.count = 0;
    scene.add(this.bars);
    this.drawn = 0;
  }

  /**
   * Fetches the models of the families every land has (../tables/models.js: those that are not `late`). One that
   * does not come is told once, and its family stays as it was.
   */
  load() { return Promise.all(Object.keys(MODELS).filter((shape) => !MODELS[shape].late).map((shape) => this.want(shape))); }

  /** Asks for the model of a family, once: at the start, or when one goes to a land that has it. → the promise of it */
  want(shape) {
    const spec = MODELS[shape];
    if (!spec) return null;
    return (this.asked[shape] ||= (async () => {
      try {
        const rig = await loadRig(`${import.meta.env.BASE_URL}assets/rpg/machines/${spec.file}`, spec);
        const material = makeMaterial({ uniforms: { uGlowColor: this.material.uniforms.uGlowColor, uBones: { value: rig.bones } }, vertexShader: RIG_VERT, fragmentShader: FRAG, vertexColors: true });
        material.name = `rpg-model-${shape}`;
        this.rigs[shape] = new Rigged(rig, material, MAX, this.scene, `rpg-${shape}`);
      } catch (e) { console.warn(`the model of the ${shape} did not come (${e?.message || e}): it is drawn from solids`); }
    })());
  }

  /**
   * @param views the machines the link knows (id → view) @param alpha how far between two steps of the rules (0 to 1)
   * @param aimed the machine under the crosshair, if any (its bar is shown whole)
   */
  update(dt, time, views, alpha, camera, aimed = null) {
    const col = this.world.collision, cam = camera.position;
    let blobs = 0, bars = 0, drawn = 0;
    for (const v of views.values()) {
      // where it is shown: between where it was a step ago and where it is — its feet on the real ground
      const x = v.px + (v.x - v.px) * alpha, z = v.pz + (v.z - v.pz) * alpha, y = v.py + (v.y - v.py) * alpha;
      let dy = v.yaw - v.pyaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const moved = Math.hypot(x - v.rx, z - v.rz);
      v.rx = x; v.rz = z;
      const ground = col.groundAt(x, z, y - v.fly + 1.3), air = v.leaps && v.state === STATE.rush; // (in the air: the rules say how high)
      v.ry = !air && Number.isFinite(ground) && Math.abs(ground - (y - v.fly)) < 2.5 ? ground + v.fly : y;
      v.ryaw = v.pyaw + dy * alpha;
      // what it is doing, eased for the eye
      v.flash = Math.max(0, v.flash - dt * 7);
      v.lunge = Math.max(0, v.lunge - dt * 5);
      v.stride += ((moved > dt * 0.4 ? 1 : 0) - v.stride) * Math.min(1, dt * 10);
      v.gait += moved * (v.fly ? 0 : 3.4 / v.draw);
      if (v.state === STATE.windup) v.wind += dt; else v.wind = 0;
      v.glow += ((v.state === STATE.windup ? 2.6 : v.rank || v.boss ? 0.9 : 0.25) + 0.25 * Math.sin(time * 5 + v.vary[0] * 9) - v.glow) * Math.min(1, dt * 9);
      // (its model — or, until that has come, the solids of its own family or of the one it is like)
      const rigged = this.rigs[v.shape], solid = rigged ? null : this.kinds[v.shape] ? v.shape : MODELS[v.shape]?.like;
      if (!rigged && !this.asked[v.shape]) this.want(v.shape);
      // (a machine that has a model falls first — most of its fall is seen — and then is no more)
      if (v.dead) { v.deadFor += dt; if (!rigged || v.deadFor > rigged.rig.clips.fall.secs * 0.7) v.gone = Math.min(1, v.gone + dt * 2.6); }
      else if (v.born < 1) { v.born = Math.min(1, v.born + dt * 2.2); v.gone = 1 - v.born; } // (it comes out of nothing, the other way round)
      const dist = Math.hypot(x - cam.x, v.ry - cam.y, z - cam.z);
      if (dist > FAR || v.gone >= 1) continue;
      drawn++;
      const k = v.draw * (0.92 + v.vary[0] * 0.16) * (v.dead ? 1 + v.gone * 0.25 : 1);
      _e.set(0, v.ryaw, 0);
      if (rigged) {
        // (what flies bobs where it hangs; a ball, a blade on its edge: its middle is that high over the ground)
        const spec = MODELS[v.shape];
        _b.compose(_p.set(x, v.ry + (spec.rise || 0) * k + (v.fly && !v.dead ? Math.sin(time * 2.1 + v.vary[0] * 6.28) * 0.12 : 0), z), _q.setFromEuler(_e), _s.set(k, k, k));
        if (spec.spin) {
          // (one piece: it rolls as far as it goes — or turns round itself, faster as it winds up, faster still when it goes)
          if (!v.dead) v.turns += spec.spin === 'roll' ? moved / Math.max(0.1, (spec.rise || 0.5) * k) : dt * spec.rate * (v.state === STATE.rush ? 3.2 : v.state === STATE.windup ? 2 : 1);
          if (spec.lay !== undefined) _b.multiply(_l.makeRotationX(spec.lay)); // (a blade laid flat, leaning the way it goes)
          _b.multiply(spec.spin === 'y' ? _l.makeRotationY(v.turns) : _l.makeRotationX(v.turns));
          if (spec.lay !== undefined) _b.multiply(_l.makeRotationX(Math.PI / 2));
        }
        animate(v, rigged.rig, dt, time);
        rigged.add(_b, v);
      } else {
        _b.compose(_p.set(x, v.ry, z), _q.setFromEuler(_e), _s.set(k, k, k));
        if (solid) POSES[solid](v, this.kinds[solid], time);
      }
      if (blobs < MAX * 2 && !v.dead) {
        const w = v.radius * (v.fly ? 2.0 : 3.1);
        _m.makeScale(w, 1, w).setPosition(x, (air && Number.isFinite(ground) ? ground : v.ry - v.fly) + 0.06, z);
        _m.toArray(this.blobs.instanceMatrix.array, blobs * 16);
        this.blobA[blobs++] = (v.fly ? 0.28 : 0.42) * (1 - v.gone);
      }
      // its bar: once it has been hit, or while it is aimed at
      const show = !v.dead && !v.boss && (v.hp < v.hpMax || v === aimed) && dist < 60; // (a Guardian's is at the top of the picture)
      v.bar += ((show ? 1 : 0) - v.bar) * Math.min(1, dt * 8);
      if (v.bar > 0.03 && bars < MAX) {
        this.barAt.set([x, v.ry + (v.fly ? 0.95 : v.height + 0.75) * v.size, z, Math.max(0, v.hp / v.hpMax)], bars * 4);
        this.barLook.set([0.9 + v.rank * 0.35, v.bar, v.rank], bars * 3);
        bars++;
      }
    }
    for (const parts of Object.values(this.kinds)) for (const part of Object.values(parts)) part.end();
    for (const rig of Object.values(this.rigs)) rig.end();
    this.blobs.count = blobs; this.blobs.visible = blobs > 0;
    if (blobs) { this.blobs.instanceMatrix.needsUpdate = true; this.blobs.geometry.attributes.iA.needsUpdate = true; }
    this.bars.count = bars; this.bars.visible = bars > 0;
    if (bars) { this.bars.geometry.attributes.iBar.needsUpdate = true; this.bars.geometry.attributes.iLook.needsUpdate = true; }
    this.drawn = drawn;
  }
}

/**
 * What the page keeps of a machine to draw it (made by the link when the machine appears). `land`: what the land it
 * is on makes of the plating of its common machines ([r, g, b] times their own) — the frost's are pale and blue.
 */
export function viewOf(brief, def, land = null) {
  const seed = brief.seed >>> 0, rank = brief.rank || 0, a = frac(seed, 0), b = frac(seed, 8), c = frac(seed, 16);
  // its plating: a dark alloy of its own shade — bluer and brighter for a rare one, gold for an elite
  const tint = def.boss ? [0.34, 0.16, 0.4] : rank >= 3 ? [0.6, 0.12, 0.1] : rank === 2 ? [0.8, 0.58, 0.2] : rank === 1 ? [0.3, 0.46, 0.78] : [0.2 + a * 0.08, 0.19 + b * 0.07, 0.25 + c * 0.1];
  // (`size`: what its rank makes of it; `draw`: how large the recipe is drawn for it)
  return { id: brief.id, fam: brief.fam, shape: def.shape, name: def.name, mods: (brief.mods || []).map((id) => MODIFIERS[id]?.name || id), boss: !!def.boss, rank, level: brief.level, seed, size: brief.size || 1, draw: (def.scale || 1) * (brief.size || 1), radius: def.radius * (brief.size || 1), height: def.height, fly: def.fly || 0,
    x: brief.x, y: brief.y, z: brief.z, yaw: brief.yaw, px: brief.x, py: brief.y, pz: brief.z, pyaw: brief.yaw, rx: brief.x, ry: brief.y, rz: brief.z, ryaw: brief.yaw,
    hp: brief.hp, hpMax: brief.hpMax, state: 0, burning: false, frozen: false, dead: false,
    tint, vary: [a, b, c], flash: 0, glow: 0.3, gone: 1, born: 0, gait: a * 6, stride: 0, wind: 0, lunge: 0, bar: 0, turns: a * 6, leaps: def.attack?.kind === 'leap',
    // (for a family drawn with a model — see animate(): the model keeps its own colours, a little of its own shade on
    // each machine; a rare one is blue with it, an elite gold, a legendary red, a Guardian violet)
    livery: def.boss ? def.livery || [0.85, 0.6, 1.15] : rank >= 3 ? [1.35, 0.42, 0.36] : rank === 2 ? [1.3, 1.02, 0.42] : rank === 1 ? [0.55, 0.78, 1.3] : [(0.9 + a * 0.2) * (land?.[0] ?? 1), (0.9 + b * 0.2) * (land?.[1] ?? 1), (0.9 + c * 0.2) * (land?.[2] ?? 1)],
    windT: def.attack?.windup || 0.6, clip: null, clipT: 0, row: 0, rowB: 0, rowFrom: 0, mix: 0, blend: 0, struck: 0, deadFor: 0 };
}
