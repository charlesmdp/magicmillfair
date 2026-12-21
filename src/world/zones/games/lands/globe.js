// The planet of World in Pieces, as a shape: a ball cut into small triangles, each of them sea or a piece of one of
// the 130 lands (./planet.js says where each land has its heart: the triangle belongs to the nearest heart, if one
// is near enough — the rest is sea). Nothing here draws anything: the tool that made the planet (tools/lands-make.mjs)
// and the page that shows it read the same few functions, so that the borders drawn are the borders played.

/** A point of the ball from its latitude and longitude (degrees): [x, y, z], y to the north pole. */
export const fromLatLon = (lat, lon) => { const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180; return [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)]; };
/** …and back: [latitude, longitude] in degrees. */
export const toLatLon = (p) => [(Math.asin(Math.max(-1, Math.min(1, p[1]))) * 180) / Math.PI, (Math.atan2(p[2], p[0]) * 180) / Math.PI];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** The angle between two points of the ball (radians). */
export const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b))));

/**
 * A ball of triangles: an icosahedron, each face cut in four `level` times. Returns { verts (three numbers a point,
 * each a metre from the middle), faces (three points a triangle), mids (the middle of each triangle, on the ball) }.
 * Level 5: 10,242 points, 20,480 triangles.
 */
export function icosphere(level = 5) {
  const t = (1 + Math.sqrt(5)) / 2, verts = [];
  const add = (x, y, z) => { const l = Math.hypot(x, y, z); verts.push(x / l, y / l, z / l); return verts.length / 3 - 1; };
  for (const [x, y, z] of [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]) add(x, y, z);
  let faces = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let l = 0; l < level; l++) {
    const next = [], half = new Map();
    const mid = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; let m = half.get(k); if (m === undefined) { m = add(verts[a * 3] + verts[b * 3], verts[a * 3 + 1] + verts[b * 3 + 1], verts[a * 3 + 2] + verts[b * 3 + 2]); half.set(k, m); } return m; };
    for (let f = 0; f < faces.length; f += 3) { const a = faces[f], b = faces[f + 1], c = faces[f + 2], ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); next.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca); }
    faces = next;
  }
  const mids = new Float32Array(faces.length);
  for (let f = 0; f < faces.length; f += 3) {
    const a = faces[f] * 3, b = faces[f + 1] * 3, c = faces[f + 2] * 3, x = verts[a] + verts[b] + verts[c], y = verts[a + 1] + verts[b + 1] + verts[c + 1], z = verts[a + 2] + verts[b + 2] + verts[c + 2], l = Math.hypot(x, y, z);
    mids[f] = x / l; mids[f + 1] = y / l; mids[f + 2] = z / l;
  }
  return { verts: new Float32Array(verts), faces: new Uint32Array(faces), mids };
}

/** How ragged a coast is at a point of the ball: 0.8 to 1.2 (a few waves laid over each other; the same everywhere it is asked). */
export const ragged = (x, y, z) => 1 + 0.09 * Math.sin(7.3 * x + 3.1 * y) + 0.07 * Math.sin(9.7 * y - 5.2 * z + 1.3) + 0.05 * Math.sin(13.1 * z + 6.4 * x + 2.2);

/**
 * Which land each triangle of a ball belongs to: an array, a number a triangle — the land whose heart is nearest,
 * or -1 (sea) when no heart is within `reach` (radians; the coast is ragged). `hearts`: [[x, y, z], …].
 */
export function landOf(ball, hearts, reach) {
  const n = ball.faces.length / 3, out = new Int16Array(n), m = ball.mids, c0 = Math.cos(reach * 1.25);
  for (let f = 0; f < n; f++) {
    const x = m[f * 3], y = m[f * 3 + 1], z = m[f * 3 + 2];
    let best = -1, bd = c0;
    for (let i = 0; i < hearts.length; i++) { const h = hearts[i], d = h[0] * x + h[1] * y + h[2] * z; if (d > bd) { bd = d; best = i; } }
    out[f] = best >= 0 && Math.acos(Math.min(1, bd)) <= reach * ragged(x, y, z) ? best : -1;
  }
  return out;
}

/**
 * The edges of a ball, each with the two triangles it lies between: a Map from "a point · another" (the smaller
 * number first: a * 65536 + b) to [triangle, triangle].
 */
export function edgesOf(ball) {
  const edges = new Map(), F = ball.faces;
  for (let f = 0; f < F.length; f += 3) for (let k = 0; k < 3; k++) {
    const a = F[f + k], b = F[f + ((k + 1) % 3)], key = a < b ? a * 65536 + b : b * 65536 + a, e = edges.get(key);
    if (e) e[1] = f / 3; else edges.set(key, [f / 3, -1]);
  }
  return edges;
}
