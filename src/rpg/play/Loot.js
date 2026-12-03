// What lies on the ground after a fight, and what a shell wears.
//
// Drops: a small gem that turns under a shaft of light the colour of its rarity — seen from afar, told apart at a
// glance. Two instanced meshes for all of them.
//
// Gear: each of the six slots shows on the robot — an aerial on the head (processor), fins behind it (memory), a
// core on the back (reactor), a plate on the chest (chassis), pads on the shoulders (arms), guards on the shins
// (legs) —, trimmed and lit in the colour of the component's rarity. The pieces hang from the robot's own bones.
import * as THREE from 'three';
import { makeMaterial, GLSL_COMMON, GLSL_SHADOW, GLSL_LIGHTING } from '../../render/globals.js';
import { Solid } from './shapes.js';
import { RARITIES, SLOTS } from '../tables/items.js';

const MAX = 48;
const GEM_VERT = /* glsl */ `
${GLSL_COMMON}
out vec3 vCol;
out vec3 vN;
void main() {
  vCol = instanceColor;
  vN = normalize(mat3(instanceMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
}
`;
const GEM_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHTING}
in vec3 vCol;
in vec3 vN;
void main() {
  float l = 0.55 + 0.6 * max(dot(vN, uSunDir), 0.0) + 0.25 * max(vN.y, 0.0);
  gl_FragColor = vec4(outputColor(vCol * l * 1.25), 1.0);
}
`;
const BEAM_VERT = /* glsl */ `
${GLSL_COMMON}
out vec3 vCol;
out vec2 vUv;
void main() {
  vCol = instanceColor;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
}
`;
const BEAM_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHTING}
in vec3 vCol;
in vec2 vUv;
void main() {
  float a = pow(1.0 - vUv.y, 1.6) * smoothstep(0.5, 0.05, abs(vUv.x - 0.5)) * (0.55 + 0.12 * sin(uTime * 3.0 + vUv.y * 9.0));
  if (a < 0.01) discard;
  gl_FragColor = vec4(outputColor(vCol * 1.5) * a, 0.0);
}
`;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
const colorOf = (rarity) => _c.setHex(RARITIES[rarity].color);

export class Loot {
  constructor(scene) {
    const gem = new THREE.OctahedronGeometry(0.2, 0);
    this.gems = new THREE.InstancedMesh(gem, makeMaterial({ vertexShader: GEM_VERT, fragmentShader: GEM_FRAG }), MAX);
    // (a shaft: two upright sheets crossed, their foot at the origin)
    const a = new THREE.PlaneGeometry(0.7, 5).translate(0, 2.5, 0), b = a.clone().rotateY(Math.PI / 2);
    const beam = new THREE.BufferGeometry();
    beam.setAttribute('position', new THREE.Float32BufferAttribute([...a.attributes.position.array, ...b.attributes.position.array], 3));
    beam.setAttribute('uv', new THREE.Float32BufferAttribute([...a.attributes.uv.array, ...b.attributes.uv.array], 2));
    beam.setIndex([...a.index.array, ...Array.from(b.index.array, (i) => i + 4)]);
    this.beams = new THREE.InstancedMesh(beam, makeMaterial({ vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), MAX);
    for (const [mesh, name] of [[this.gems, 'rpg-gems'], [this.beams, 'rpg-beams']]) {
      mesh.name = name; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.count = 0; mesh.visible = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.setColorAt(0, _c.setRGB(1, 1, 1));
      mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      scene.add(mesh);
    }
    this.beams.renderOrder = 6;
  }

  /** @param drops what lies there: id → { item, x, y, z } */
  update(time, drops) {
    let n = 0;
    for (const d of drops.values()) {
      if (n >= MAX) break;
      const r = d.item.r, tall = 0.55 + r * 0.32;
      _e.set(0, time * 1.8 + d.x, 0);
      _m.compose(_p.set(d.x, d.y + 0.55 + Math.sin(time * 2.4 + d.z) * 0.08, d.z), _q.setFromEuler(_e), _s.set(1 + r * 0.14, 1.3 + r * 0.16, 1 + r * 0.14));
      _m.toArray(this.gems.instanceMatrix.array, n * 16);
      _m.compose(_p.set(d.x, d.y + 0.05, d.z), _q.setFromEuler(_e), _s.set(0.7 + r * 0.25, tall, 0.7 + r * 0.25));
      _m.toArray(this.beams.instanceMatrix.array, n * 16);
      colorOf(r).toArray(this.gems.instanceColor.array, n * 3);
      _c.toArray(this.beams.instanceColor.array, n * 3);
      n++;
    }
    for (const mesh of [this.gems, this.beams]) {
      mesh.count = n; mesh.visible = n > 0;
      if (n) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
    }
  }
}

// ---------------------------------------------------------------------------------------------------- the gear
const GEAR_VERT = /* glsl */ `
${GLSL_COMMON}
${GLSL_SHADOW}
${GLSL_LIGHTING}
in float aGlow;
out vec3 vCol;
out vec3 vLight;
out float vGlow;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec3 N = normalize(mat3(modelMatrix) * normal);
  vLight = uSunColor * max(dot(N, uSunDir), 0.0) * sunShadow(wp.xyz, vec3(0.0, 1.0, 0.0)) + hemiAmbient(N) * 1.05;
  vCol = color;
  vGlow = aGlow;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
const GEAR_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHTING}
uniform vec3 uTrim;
uniform float uLit;
in vec3 vCol;
in vec3 vLight;
in float vGlow;
void main() {
  vec3 c = mix(vCol * vLight, uTrim * (0.35 + uLit), vGlow);
  gl_FragColor = vec4(outputColor(c), 1.0);
}
`;
const STEEL = [0.5, 0.52, 0.58], DARK = [0.2, 0.21, 0.26], TRIM = [1, 1, 1];
/** The piece of each slot, in the robot's own frame (metres: x to its left, y up, z forward; feet at 0): [bone, how it is made]. */
const PIECES = {
  processor: ['Head', (s) => s.tube(0.24, 1.5, -0.16, 0.33, 1.92, -0.3, 0.035, 0.018, STEEL).ball(0.33, 1.95, -0.3, 0.07, 0.07, 0.07, TRIM, 1, 6, 4).box(0.24, 1.5, -0.16, 0.14, 0.08, 0.14, DARK)],
  memory: ['Head', (s) => s.box(0.2, 1.3, -0.5, 0.07, 0.3, 0.2, DARK).box(-0.2, 1.3, -0.5, 0.07, 0.3, 0.2, DARK).box(0.2, 1.3, -0.61, 0.03, 0.22, 0.03, TRIM, 1).box(-0.2, 1.3, -0.61, 0.03, 0.22, 0.03, TRIM, 1)],
  reactor: ['Torso_1', (s) => s.box(0, 0.76, -0.27, 0.32, 0.34, 0.18, STEEL).ball(0, 0.78, -0.39, 0.11, 0.11, 0.08, TRIM, 1, 7, 4).tube(0.11, 0.9, -0.3, 0.14, 1.04, -0.36, 0.04, 0.03, DARK).tube(-0.11, 0.9, -0.3, -0.14, 1.04, -0.36, 0.04, 0.03, DARK)],
  chassis: ['Torso_1', (s) => s.box(0, 0.76, 0.2, 0.36, 0.26, 0.07, STEEL).box(0, 0.76, 0.245, 0.24, 0.04, 0.02, TRIM, 1)],
  arms: ['Torso_1', (s) => s.ball(0.31, 0.9, 0, 0.13, 0.09, 0.13, STEEL, 0, 6, 3).ball(-0.31, 0.9, 0, 0.13, 0.09, 0.13, STEEL, 0, 6, 3).box(0.31, 0.97, 0, 0.05, 0.04, 0.16, TRIM, 1).box(-0.31, 0.97, 0, 0.05, 0.04, 0.16, TRIM, 1)],
  legs: ['Hips', (s) => s.box(0.24, 0.45, 0.02, 0.13, 0.1, 0.16, STEEL).box(-0.24, 0.45, 0.02, 0.13, 0.1, 0.16, STEEL).box(0.31, 0.45, 0.02, 0.02, 0.06, 0.1, TRIM, 1).box(-0.31, 0.45, 0.02, 0.02, 0.06, 0.1, TRIM, 1)],
};

export class Gear {
  /** @param character the robot (player/Character.js) */
  constructor(character) {
    this.character = character;
    this.groups = {}; // a place on each bone used, in the robot's own frame
    this.meshes = {};
    this.worn = {}; // slot → what is shown ('' or 'base:rarity')
  }
  _group(bone) {
    if (this.groups[bone]) return this.groups[bone];
    const c = this.character, g = new THREE.Group();
    c.root.add(g);
    g.updateMatrixWorld(true);
    (c.bones[bone] || c.root).attach(g); // (kept where it is, now carried by the bone)
    return (this.groups[bone] = g);
  }
  /** Shows what is worn: { slot: component or null }. Only what changed is made again. */
  show(gear) {
    for (const slot of SLOTS) {
      const item = gear[slot], key = item ? `${item.b}:${item.r}` : '';
      if (key === this.worn[slot]) continue;
      this.worn[slot] = key;
      const old = this.meshes[slot];
      if (old) { old.parent.remove(old); old.geometry.dispose(); old.material.dispose(); this.meshes[slot] = null; }
      if (!item) continue;
      const [bone, make] = PIECES[slot], geo = make(new Solid()).build();
      const mesh = new THREE.Mesh(geo, makeMaterial({ uniforms: { uTrim: { value: new THREE.Color(RARITIES[item.r].color) }, uLit: { value: item.r ? 0.5 + item.r * 0.3 : 0.1 } }, vertexShader: GEAR_VERT, fragmentShader: GEAR_FRAG, vertexColors: true }));
      mesh.name = `rpg-gear-${slot}`;
      mesh.frustumCulled = false;
      this._group(bone).add(mesh);
      this.meshes[slot] = mesh;
    }
  }
}
