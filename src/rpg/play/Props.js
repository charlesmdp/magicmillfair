// What stands on a land — trees, bushes, stumps: free models (the README's credits name them), each read once and
// made one geometry, its parts in their materials' own flat colours. A land then draws all the trees of a sort as
// ONE instanced mesh, and only those near enough to be seen (./Zone.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const kept = new Map(); // what was asked for → the promise of its geometry
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _w = new THREE.Vector3();

/**
 * Reads a model that does not move. → its geometry (position, normal, color): stood on the ground, `tall` m high,
 * each part in the colour of its material — or in `paint[the material's name]` ([r, g, b], light before the tone
 * curve) when the land paints it otherwise. A model that has a skeleton is read as it stands in `pose` — one of its
 * own animations, by its name, at `at` of its length (0: as it begins, 1: as it ends) —, or as it was made. Asked
 * twice, read once.
 */
export function loadProp(url, { tall = 1, paint = null, pose = null, at = 0 } = {}) {
  const key = `${url}|${tall}|${pose || ''}|${at}|${paint ? JSON.stringify(paint) : ''}`;
  if (!kept.has(key)) kept.set(key, read(url, tall, paint, pose, at));
  return kept.get(key);
}

async function read(url, tall, paint, pose, share) {
  const gltf = await new GLTFLoader().loadAsync(url), root = gltf.scene, parts = [];
  const clip = pose && gltf.animations.find((a) => a.name === pose);
  if (clip) { const mixer = new THREE.AnimationMixer(root), act = mixer.clipAction(clip); act.setLoop(THREE.LoopOnce); act.clampWhenFinished = true; act.play(); mixer.setTime(clip.duration * Math.min(0.999, Math.max(0, share))); }
  root.updateMatrixWorld(true);
  root.traverse((o) => { if (o.isMesh) parts.push(o); });
  if (!parts.length) throw new Error(`${url}: nothing in it to draw`);
  let count = 0, corners = 0;
  for (const m of parts) { const g = m.geometry; count += g.attributes.position.count; corners += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), index = new Uint32Array(corners);
  let at = 0, it = 0, lo = Infinity, hi = -Infinity;
  for (const m of parts) {
    const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, own = m.material.color, c = paint?.[m.material.name] || (own ? [own.r, own.g, own.b] : [0.6, 0.6, 0.6]);
    const upright = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      const o = (at + i) * 3;
      // (a part that hangs on a skeleton is read where its bones put it as the model was made: it stands still here)
      _v.fromBufferAttribute(P, i);
      if (m.isSkinnedMesh) m.applyBoneTransform(i, _v);
      _v.applyMatrix4(m.matrixWorld);
      pos[o] = _v.x; pos[o + 1] = _v.y; pos[o + 2] = _v.z;
      lo = Math.min(lo, _v.y); hi = Math.max(hi, _v.y);
      if (N) {
        _n.fromBufferAttribute(N, i);
        // (on a skeleton: where a point a little way along the normal is put says which way the normal looks now)
        if (m.isSkinnedMesh) { _w.fromBufferAttribute(P, i).add(_n); m.applyBoneTransform(i, _w); _n.subVectors(_w.applyMatrix4(m.matrixWorld), _v).normalize(); }
        else _n.applyMatrix3(upright).normalize();
        nor[o] = _n.x; nor[o + 1] = _n.y; nor[o + 2] = _n.z;
      } else nor[o + 1] = 1;
      col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2];
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) index[it++] = at + g.index.getX(i);
    else for (let i = 0; i < P.count; i++) index[it++] = at + i;
    at += P.count;
  }
  // (stood on the ground, as tall as said)
  const k = tall / Math.max(1e-6, hi - lo);
  for (let i = 0; i < count; i++) { pos[i * 3] *= k; pos[i * 3 + 1] = (pos[i * 3 + 1] - lo) * k; pos[i * 3 + 2] *= k; }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeBoundingSphere();
  geometry.userData.triangles = corners / 3;
  return geometry;
}
