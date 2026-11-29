// The rock before the mouth of The Velvet Gasket, as shapes alone (three's geometry; nothing is drawn here): the
// slab fallen from the face, the blocks beside it and a boulder — a screen with one way in, from the east, along the
// foot of the face — and over the mouth a brow of rock and the rubble on its porch, which break the outline of a
// cave. Bar.js builds them into the world; the checks (tools/bar-test.mjs) look at the mouth through the very same
// shapes from all round it, without a browser.
import * as THREE from 'three';
import { BAR, AX } from './plan.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** A lump of rock: a faceted ball pushed about by a few planes, stretched (sx, sy, sz). 80 triangles. */
export function lump(seed, sx, sy, sz) {
  const geo = new THREE.IcosahedronGeometry(1, 1), pos = geo.attributes.position, v = new THREE.Vector3(), planes = [];
  for (let k = 0; k < 7; k++) { const u = hash(seed + k * 3.1) * 2 - 1, a = hash(seed + k * 7.7) * Math.PI * 2, r = Math.sqrt(1 - u * u); planes.push({ n: V(r * Math.cos(a), u * 0.7, r * Math.sin(a)).normalize(), d: 0.5 + hash(seed + k * 1.9) * 0.4 }); }
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    for (const p of planes) { const over = v.dot(p.n) - p.d; if (over > 0) v.addScaledVector(p.n, -over * 0.85); }
    pos.setXYZ(i, v.x * sx, v.y * sy, v.z * sz);
  }
  geo.computeVertexNormals();
  const uv = geo.attributes.uv, n = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, pos.getX(i), pos.getZ(i)); else if (ax >= az) uv.setXY(i, pos.getZ(i), pos.getY(i)); else uv.setXY(i, pos.getX(i), pos.getY(i));
  }
  return geo;
}

/**
 * Every rock before the mouth, set on the ground `ground(x, z)`: [{ geo, matrix (where it stands, how it is turned),
 * shade ([from, to]: the heights over which it goes from dark underneath to its full tone), tone, collider }].
 * `collider`: what stops one there, as Bar.js hands it to the collision — { box: true, x, z, hw, hl, yaw } or
 * { x, z, r } —, or null for the rock overhead (nobody walks up there: the slope is out of bounds; and what stops one
 * would push the camera that follows a visitor out of the passage under it).
 */
export function rocks(ground) {
  const out = [];
  const add = (geo, x, y, z, yaw, lean, tone, collider, roll = 0, shade = [y - 0.2, y + 1.6]) => out.push({ geo, matrix: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lean, yaw, roll, 'YXZ')).setPosition(x, y, z), shade, tone, collider });
  const S = BAR.slab;
  add(lump(5, S.w / 2, S.h / 2 + 0.35, S.t / 2), S.x, ground(S.x, S.z) + S.h / 2 - 0.45, S.z, S.yaw, S.lean, 0.94, { box: true, x: S.x, z: S.z, hw: S.w * 0.4, hl: S.t * 0.36, yaw: S.yaw });
  for (const b of BAR.blocks) {
    const over = b.y !== undefined, y = over ? b.y : ground(b.x, b.z) + b.h / 2 - 0.4;
    // (one that lies overhead is dark only underneath: its top takes the light as the face round it does)
    add(lump(b.seed, b.w / 2, b.h / 2, b.t / 2), b.x, y, b.z, b.yaw, b.lean || 0, b.tone ?? 0.92, over ? null : { box: true, x: b.x, z: b.z, hw: b.w * 0.4, hl: b.t * 0.36, yaw: b.yaw }, b.roll || 0, over ? [y - b.h / 2, y] : undefined);
  }
  for (const [x, z, size, seed] of BAR.rocks) add(lump(seed, size, size * 0.8, size * 0.95), x, ground(x, z) - size * 0.25, z, seed, 0, 0.9, { x, z, r: size * 0.78 });
  return out;
}

/**
 * What the mouth does to a boulder of the valley (props/Rocks.js: they were laid before there was a mouth here)
 * standing at (x, z), `reach` m round: null, it stays; 'gone', it stood in the mouth; or the x it is pushed to, up
 * the slope beside the mouth.
 */
export function aside(x, z, reach) {
  const M = BAR.mouth, half = BAR.cave.nodes[0][2];
  if (z < M.z - 1.5 || z > M.z + 5 || Math.abs(x - AX) - reach > half + 0.3) return null;
  if (Math.abs(x - AX) < half + 0.4) return 'gone';
  return AX + Math.sign(x - AX) * (half + 0.35 + reach);
}
