// The bodies of the machines: free models (the README's credits name them), read once, then drawn — all the
// machines of a family in view — as ONE instanced mesh, skinned on the graphics card. Every pose of every
// animation is worked out here once, when the model arrives, and kept as a row of a texture (three texels a
// joint: the twelve numbers of where that joint puts what hangs on it). A machine is then nothing but a row — or
// two, and how far between them: no skeleton and no mixer for each of them, a pack of forty costs what one does.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const FPS = 30; // poses kept for a second of an animation
const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _n = new THREE.Vector3();

/**
 * Reads a model and makes of it what ./Monsters.js draws. `spec` (../tables/models.js): `clips` — which of its
 * animations is the idle one, the one it moves with, its blow, its fall (their names, after any 'Armature|') —,
 * `tall` (m: how high it stands, drawn at scale 1), `afloat` (it is hung by its middle, not stood on its feet),
 * `turn` (radians: which way the model faces), `main` ([r, g, b]: its livery, in place of the model's own), `paint`
 * (a material of the model by its name → [r, g, b] in place of its own colour, or 'eye': it glows).
 * A mesh that is one rigid piece — a model with no skeleton at all (a turret, a blade), or the turret that sits on a
 * tank whose tracks alone are skinned — is read as hanging on one joint of its own: where that mesh is. So every
 * model is drawn by the same shader; what moves one with no skeleton is where the machine is put (./Monsters.js
 * turns and rolls it).
 * → { geometry, bones (the texture of the poses), joints, frames, clips: { idle: { from, n, secs }, … }, strikeAt }
 */
export async function loadRig(url, spec) {
  const gltf = await new GLTFLoader().loadAsync(url), root = gltf.scene;
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  if (!meshes.length) throw new Error(`${url}: nothing in it to draw`);
  // the joints of every mesh, one after the other (two meshes on one skeleton are still each bound to it their own
  // way; a rigid mesh has one joint: itself)
  let joints = 0;
  const base = meshes.map((m) => { const b = joints; joints += m.isSkinnedMesh ? m.skeleton.bones.length : 1; return b; });

  // ---- one geometry: where each vertex is in the model's own space, its colour, how much it glows, what it hangs on
  let count = 0, corners = 0;
  for (const m of meshes) { const g = m.geometry; count += g.attributes.position.count; corners += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), glow = new Float32Array(count);
  const si = new Float32Array(count * 4), sw = new Float32Array(count * 4), index = new Uint32Array(corners);
  let at = 0, it = 0;
  meshes.forEach((m, k) => {
    const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, J = g.attributes.skinIndex, W = g.attributes.skinWeight, c = m.material.color || { r: 0.6, g: 0.6, b: 0.6 };
    // (these models are painted in flat colours: what is red is an eye — it glows —, what is orange is the livery;
    // or the table says, material by material, what each is to be)
    const how = spec.paint?.[m.material.name];
    const eye = how ? how === 'eye' : c.r > 0.3 && c.g < c.r * 0.25 && c.b < c.r * 0.25, livery = !how && !eye && c.r > 0.3 && c.g > c.r * 0.25 && c.g < c.r * 0.75 && c.b < c.r * 0.35;
    const paint = eye ? [1, 1, 1] : Array.isArray(how) ? how : livery && spec.main ? spec.main : [c.r, c.g, c.b], rigid = !m.isSkinnedMesh;
    const bind = rigid ? new THREE.Matrix4() : m.bindMatrix, upright = new THREE.Matrix3().getNormalMatrix(bind);
    for (let i = 0; i < P.count; i++) {
      const o = at + i;
      _v.fromBufferAttribute(P, i).applyMatrix4(bind);
      pos[o * 3] = _v.x; pos[o * 3 + 1] = _v.y; pos[o * 3 + 2] = _v.z;
      if (N) { _n.fromBufferAttribute(N, i).applyMatrix3(upright).normalize(); nor[o * 3] = _n.x; nor[o * 3 + 1] = _n.y; nor[o * 3 + 2] = _n.z; } else nor[o * 3 + 1] = 1;
      col[o * 3] = paint[0]; col[o * 3 + 1] = paint[1]; col[o * 3 + 2] = paint[2];
      glow[o] = eye ? 1 : 0;
      if (rigid) { si[o * 4] = base[k]; sw[o * 4] = 1; continue; }
      let sum = 0;
      for (let q = 0; q < 4; q++) { const w = W.getComponent(i, q); si[o * 4 + q] = base[k] + J.getComponent(i, q); sw[o * 4 + q] = w; sum += w; }
      if (sum > 0) for (let q = 0; q < 4; q++) sw[o * 4 + q] /= sum; else sw[o * 4] = 1;
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) index[it++] = at + g.index.getX(i);
    else for (let i = 0; i < P.count; i++) index[it++] = at + i;
    at += P.count;
  });

  // ---- every pose of the animations that are used, a row each
  const rows = [], clips = {}, mixer = new THREE.AnimationMixer(root);
  /** The pose the model is in: for each joint, the twelve numbers of where it puts what hangs on it (three rows of four). */
  const pose = () => {
    const row = new Float32Array(joints * 12);
    root.updateMatrixWorld(true);
    const put = (e, joint) => {
      const o = joint * 12;
      row[o] = e[0]; row[o + 1] = e[4]; row[o + 2] = e[8]; row[o + 3] = e[12];
      row[o + 4] = e[1]; row[o + 5] = e[5]; row[o + 6] = e[9]; row[o + 7] = e[13];
      row[o + 8] = e[2]; row[o + 9] = e[6]; row[o + 10] = e[10]; row[o + 11] = e[14];
    };
    meshes.forEach((m, k) => {
      if (!m.isSkinnedMesh) { put(m.matrixWorld.elements, base[k]); return; } // (a rigid piece: where it is)
      m.skeleton.bones.forEach((bone, j) => put(_m.multiplyMatrices(m.matrixWorld, m.bindMatrixInverse).multiply(bone.matrixWorld).multiply(m.skeleton.boneInverses[j]).elements, base[k] + j));
    });
    return row;
  };
  const done = new Map(); // (an animation asked for twice is kept once)
  for (const [as, name] of Object.entries(spec.clips || {})) {
    const clip = gltf.animations.find((a) => a.name.split('|').pop().toLowerCase() === String(name).toLowerCase());
    if (!clip) continue;
    if (done.has(clip)) { clips[as] = done.get(clip); continue; }
    const action = mixer.clipAction(clip), n = Math.max(2, Math.round(clip.duration * FPS) + 1);
    action.play();
    clips[as] = { from: rows.length, n, secs: (n - 1) / FPS };
    done.set(clip, clips[as]);
    for (let f = 0; f < n; f++) { mixer.setTime(Math.min(clip.duration - 1e-4, f / FPS)); rows.push(pose()); }
    action.stop();
    mixer.uncacheClip(clip);
  }
  if (!clips.idle) { clips.idle = { from: rows.length, n: 2, secs: 1 / FPS }; rows.push(pose(), pose()); } // (a model that does not move)
  for (const as of ['move', 'strike', 'fall']) clips[as] ||= clips.idle;

  // ---- its size: `tall` m high at scale 1, standing on the ground — or hung by its middle, when it flies —, facing
  // the way the machines face. Worked out on the first pose of its idle animation, then folded into every pose.
  const first = rows[clips.idle.from];
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i < count; i++) {
    let y = 0;
    for (let q = 0; q < 4; q++) { const w = sw[i * 4 + q]; if (w) { const o = si[i * 4 + q] * 12 + 4; y += w * (first[o] * pos[i * 3] + first[o + 1] * pos[i * 3 + 1] + first[o + 2] * pos[i * 3 + 2] + first[o + 3]); } }
    if (y < lo) lo = y;
    if (y > hi) hi = y;
  }
  const k = (spec.tall || 1) / Math.max(1e-6, hi - lo), lift = spec.afloat ? -(lo + hi) / 2 : -lo, cos = Math.cos(spec.turn || 0), sin = Math.sin(spec.turn || 0);
  for (const row of rows) for (let o = 0; o < row.length; o += 12) {
    row[o + 7] += lift;
    for (let c = 0; c < 4; c++) { const x = row[o + c] * k, y = row[o + 4 + c] * k, z = row[o + 8 + c] * k; row[o + c] = cos * x + sin * z; row[o + 4 + c] = y; row[o + 8 + c] = cos * z - sin * x; }
  }

  const wide = joints * 3, data = new Float32Array(wide * rows.length * 4);
  rows.forEach((row, f) => data.set(row, f * wide * 4));
  const bones = new THREE.DataTexture(data, wide, rows.length, THREE.RGBAFormat, THREE.FloatType);
  bones.magFilter = bones.minFilter = THREE.NearestFilter; bones.generateMipmaps = false; bones.needsUpdate = true;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geometry.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1));
  geometry.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geometry.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return { geometry, bones, joints, frames: rows.length, clips, strikeAt: spec.strikeAt ?? 0.5, triangles: corners / 3 };
}

/** The part of the vertex shader that poses a vertex: `uBones` holds the poses, a row each; → mat4 pose(row). */
export const GLSL_RIG = /* glsl */ `
uniform sampler2D uBones;
in vec4 skinIndex;
in vec4 skinWeight;
mat4 jointAt(float j, float row) {
  ivec2 at = ivec2(int(j + 0.5) * 3, int(row + 0.5));
  vec4 a = texelFetch(uBones, at, 0), b = texelFetch(uBones, at + ivec2(1, 0), 0), c = texelFetch(uBones, at + ivec2(2, 0), 0);
  return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0);
}
mat4 poseAt(float row) {
  return jointAt(skinIndex.x, row) * skinWeight.x + jointAt(skinIndex.y, row) * skinWeight.y + jointAt(skinIndex.z, row) * skinWeight.z + jointAt(skinIndex.w, row) * skinWeight.w;
}
`;
