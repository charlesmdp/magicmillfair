// The bodies of the corrupted machines are assembled, not modelled: a few plain solids — balls, boxes, tubes,
// rings — put together by a recipe, in facets (docs/rpg/ARCHITECTURE.md §6). A recipe gives the *parts* of a family:
// each part is one geometry, drawn once for all the machines in view (./Monsters.js).
//
// Every vertex carries a colour and how much it glows (`aGlow`: the corruption shows in the seams, the eyes, the
// joints — the same violet light on every family, so that a corrupted machine is never taken for a visitor).
import * as THREE from 'three';

const ALLOY = [0.62, 0.6, 0.7], DARK = [0.34, 0.33, 0.4], GLOW = [1, 1, 1]; // (multiplied by each machine's own tint)

/** Triangles gathered one by one; build() → a geometry in facets. */
export class Solid {
  constructor() { this.p = []; this.c = []; this.g = []; }
  tri(a, b, c, col, glow) {
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    for (let k = 0; k < 3; k++) { this.c.push(col[0], col[1], col[2]); this.g.push(glow); }
  }
  quad(a, b, c, d, col, glow) { this.tri(a, b, c, col, glow); this.tri(a, c, d, col, glow); }
  /** An ellipsoid. */
  ball(cx, cy, cz, rx, ry, rz, col = ALLOY, glow = 0, sides = 7, rings = 4) {
    const at = (i, j) => { const v = (j / rings) * Math.PI, u = (i / sides) * Math.PI * 2, s = Math.sin(v); return [cx + Math.cos(u) * s * rx, cy + Math.cos(v) * ry, cz + Math.sin(u) * s * rz]; };
    for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      if (j > 0) this.tri(a, b, c, col, glow);
      if (j < rings - 1) this.tri(a, c, d, col, glow);
    }
    return this;
  }
  /** A box, its middle at (cx, cy, cz). */
  box(cx, cy, cz, sx, sy, sz, col = ALLOY, glow = 0) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    const P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    for (const [a, b, c, d] of [[1, 0, 3, 2], [4, 5, 6, 7], [0, 4, 7, 3], [5, 1, 2, 6], [3, 7, 6, 2], [0, 1, 5, 4]]) this.quad(P[a], P[b], P[c], P[d], col, glow);
    return this;
  }
  /** A tube from A to B, `r0` wide at A and `r1` at B (0: a point). */
  tube(ax, ay, az, bx, by, bz, r0, r1, col = ALLOY, glow = 0, sides = 5) {
    const d = new THREE.Vector3(bx - ax, by - ay, bz - az).normalize(), u = new THREE.Vector3(), v = new THREE.Vector3();
    u.crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
    v.crossVectors(d, u);
    const ring = (x, y, z, r, i) => { const a = (i / sides) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r; return [x + u.x * c + v.x * s, y + u.y * c + v.y * s, z + u.z * c + v.z * s]; };
    for (let i = 0; i < sides; i++) {
      const a0 = ring(ax, ay, az, r0, i), a1 = ring(ax, ay, az, r0, i + 1), b0 = ring(bx, by, bz, r1, i), b1 = ring(bx, by, bz, r1, i + 1);
      this.tri(a0, a1, b0, col, glow);
      if (r1 > 0) this.tri(a1, b1, b0, col, glow);
    }
    return this;
  }
  /** A ring lying flat (in x and z) round (cx, cy, cz): `R` wide, `r` thick. */
  torus(cx, cy, cz, R, r, col = ALLOY, glow = 0, segs = 12, sides = 5) {
    const at = (i, j) => { const u = (i / segs) * Math.PI * 2, v = (j / sides) * Math.PI * 2, w = R + Math.cos(v) * r; return [cx + Math.cos(u) * w, cy + Math.sin(v) * r, cz + Math.sin(u) * w]; };
    for (let i = 0; i < segs; i++) for (let j = 0; j < sides; j++) this.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), col, glow);
    return this;
  }
  build() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    geo.setAttribute('aGlow', new THREE.Float32BufferAttribute(this.g, 1));
    geo.computeVertexNormals(); // (no shared vertices: one normal a facet)
    return geo;
  }
}

/**
 * The recipes. For each shape: `parts` — { name: geometry } — and `count` — how many of each a machine is made of.
 * How they are put together and move is in ./Monsters.js (POSES), by the same names.
 */
export function recipes() {
  // ---- the spider: a body, eight legs. Forward is +z; the feet touch y = 0.
  const body = new Solid()
    .ball(0, 0.56, -0.42, 0.44, 0.36, 0.56, ALLOY, 0, 8, 5) // abdomen
    .ball(0, 0.48, 0.3, 0.3, 0.25, 0.33, DARK, 0, 7, 4) // head
    .box(0, 0.9, -0.42, 0.07, 0.06, 0.84, GLOW, 1) // the seam along its back
    .box(0, 0.6, -0.42, 0.9, 0.05, 0.07, GLOW, 1) // …and across
    .tube(0.1, 0.38, 0.56, 0.05, 0.2, 0.86, 0.055, 0, DARK) // jaws
    .tube(-0.1, 0.38, 0.56, -0.05, 0.2, 0.86, 0.055, 0, DARK)
    .tube(0, 0.86, -0.75, 0, 1.12, -1.02, 0.08, 0, DARK); // a spike behind
  for (const [x, y, z, r] of [[0.1, 0.57, 0.57, 0.065], [-0.1, 0.57, 0.57, 0.065], [0.21, 0.52, 0.48, 0.045], [-0.21, 0.52, 0.48, 0.045]]) body.ball(x, y, z, r, r, r * 0.8, GLOW, 1, 5, 3); // eyes
  // (a leg, from its hip at the origin: out along +x, up to a knee, down to a point)
  const leg = new Solid()
    .tube(0, 0, 0, 0.56, 0.42, 0, 0.075, 0.05, ALLOY)
    .ball(0.56, 0.42, 0, 0.085, 0.085, 0.085, GLOW, 1, 5, 3)
    .tube(0.56, 0.42, 0, 1.0, -0.5, 0, 0.05, 0.012, DARK);

  // ---- the drone: a core that floats, a ring that turns round it. Its middle is the origin; forward is +z.
  const core = new Solid()
    .ball(0, 0, 0, 0.42, 0.38, 0.42, ALLOY, 0, 8, 5)
    .ball(0, 0.02, 0.36, 0.2, 0.2, 0.12, GLOW, 1, 8, 4) // its eye
    .tube(0, -0.3, 0, 0, -0.78, 0, 0.1, 0, DARK) // a sting underneath
    .tube(0.16, 0.3, -0.1, 0.3, 0.68, -0.28, 0.035, 0.02, DARK).ball(0.3, 0.7, -0.28, 0.05, 0.05, 0.05, GLOW, 1, 5, 3) // two feelers
    .tube(-0.16, 0.3, -0.1, -0.3, 0.68, -0.28, 0.035, 0.02, DARK).ball(-0.3, 0.7, -0.28, 0.05, 0.05, 0.05, GLOW, 1, 5, 3);
  const ring = new Solid().torus(0, 0, 0, 0.68, 0.055, DARK, 0, 14, 4);
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2; ring.box(Math.cos(a) * 0.68, 0, Math.sin(a) * 0.68, 0.16, 0.16, 0.16, k % 2 ? GLOW : ALLOY, k % 2 ? 1 : 0); }

  // ---- the golem: blocks — a chest with its core, a head with one slit of an eye — and four limbs. Forward is +z;
  // the feet touch y = 0. (A limb hangs from its joint at the origin.)
  const torso = new Solid()
    .box(0, 1.28, 0, 1.2, 0.9, 0.76, ALLOY) // chest
    .box(0, 0.74, 0, 0.72, 0.36, 0.52, DARK) // hips
    .box(0, 1.94, 0.06, 0.52, 0.44, 0.52, DARK) // head
    .box(0, 1.96, 0.325, 0.38, 0.09, 0.03, GLOW, 1) // its eye
    .ball(0, 1.3, 0.37, 0.19, 0.19, 0.1, GLOW, 1, 7, 4) // the core in its chest
    .box(0.68, 1.62, 0, 0.36, 0.3, 0.6, DARK).box(-0.68, 1.62, 0, 0.36, 0.3, 0.6, DARK) // shoulders
    .box(0, 1.3, -0.4, 0.5, 0.5, 0.06, GLOW, 1); // a vent in its back
  const limb = new Solid()
    .box(0, -0.3, 0, 0.3, 0.6, 0.3, ALLOY)
    .box(0, -0.6, 0, 0.35, 0.07, 0.35, GLOW, 1)
    .box(0, -0.85, 0, 0.4, 0.44, 0.4, DARK);

  return {
    golem: { parts: { torso: torso.build(), limb: limb.build() }, count: { torso: 1, limb: 4 } },
    spider: { parts: { body: body.build(), leg: leg.build() }, count: { body: 1, leg: 8 } },
    drone: { parts: { core: core.build(), ring: ring.build() }, count: { core: 1, ring: 1 } },
  };
}
