// What stands on a land — trees, bushes, stumps: free models (the README's credits name them), each read once and
// made one geometry, its parts in their materials' own flat colours. A land then draws all the trees of a sort as
// ONE instanced mesh, and only those near enough to be seen (./Zone.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const kept = new Map(); // what was asked for → the promise of its geometry
const _v = new THREE.Vector3(), _n = new THREE.Vector3();

/**
 * Reads a model that does not move. → its geometry (position, normal, color): stood on the ground, `tall` m high,
 * each part in the colour of its material — or in `paint[the material's name]` ([r, g, b], light before the tone
 * curve) when the land paints it otherwise. Asked twice, read once.
 */
export function loadProp(url, { tall = 1, paint = null } = {}) {
  const key = `${url}|${tall}|${paint ? JSON.stringify(paint) : ''}`;
  if (!kept.has(key)) kept.set(key, read(url, tall, paint));
  return kept.get(key);
}

async function read(url, tall, paint) {
  const gltf = await new GLTFLoader().loadAsync(url), root = gltf.scene, parts = [];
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
      _v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
      pos[o] = _v.x; pos[o + 1] = _v.y; pos[o + 2] = _v.z;
      lo = Math.min(lo, _v.y); hi = Math.max(hi, _v.y);
      if (N) { _n.fromBufferAttribute(N, i).applyMatrix3(upright).normalize(); nor[o] = _n.x; nor[o + 1] = _n.y; nor[o + 2] = _n.z; } else nor[o + 1] = 1;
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
