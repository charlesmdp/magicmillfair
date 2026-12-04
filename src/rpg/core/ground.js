// The ground the machines walk on, as the rules know it: the map of where one can go that is made with the world
// (public/assets/<world>/nav.bin: tools/bake-nav.mjs — its format is told in src/net/Regulars.js, packNav). A grid
// of cells 2.5 m wide; for each: what is there (nothing one can stand on, land, water one swims in, water one wades
// in), how high the feet are, and whether a walker gets from it to each of its eight neighbours — tried by walking
// when the map was made, so walls, rocks, trees, kerbs and slopes are in it.
//
// The page and the server read the same file: a machine goes the same way on both. Pure JavaScript.
import { hash } from './rng.js';

const MAGIC = 0x3156414e, VERSION = 1, HEAD = 40;
export const NONE = 0, LAND = 1, SWIMS = 2, WADES = 3;
// (the eight neighbours of a cell, as the map counts them: +x, −x, +z, −z, +x+z, +x−z, −x+z, −x−z)
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
// (the file keeps a link once, on one of its two cells: bit q of a cell is its link to the neighbour HOLD[q];
// seen from that neighbour it is the direction BACK[q])
const BIT = [0, 0, 1, 1, 2, 3, 3, 2]; // which bit says it, for each direction
const MINE = [1, 0, 1, 0, 1, 0, 1, 0]; // …kept on the cell itself (1), or on the neighbour (0)

/** The bytes of a deflated stream, inflated (a browser, Node and the Workers runtime all have DecompressionStream). */
async function inflate(bytes) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}

/** The ground told by the bytes of a nav.bin file — or null: not such a file. */
export async function readGround(bytes) {
  try {
    const head = new DataView(bytes.buffer, bytes.byteOffset, HEAD);
    if (bytes.length <= HEAD || head.getUint32(0, true) !== MAGIC || head.getUint32(4, true) !== VERSION) return null;
    const W = head.getUint32(8, true), H = head.getUint32(12, true), N = W * H, size = head.getUint32(32, true);
    if (size !== N * 3 + Math.ceil(N / 8)) return null;
    const body = await inflate(bytes.subarray(HEAD));
    if (body.length !== size) return null;
    const view = new DataView(body.buffer, body.byteOffset, body.length), type = new Uint8Array(N), hgt = new Float32Array(N), link = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const f = body[i], known = !((body[N * 3 + (i >> 3)] >> (i & 7)) & 1);
      type[i] = known ? f & 3 : NONE; link[i] = known ? f >> 4 : 0;
      hgt[i] = view.getInt16(N + i * 2, true) / 100;
    }
    return new Ground({ W, H, x0: head.getFloat32(16, true), z0: head.getFloat32(20, true), cell: head.getFloat32(24, true), mark: head.getUint32(28, true), type, hgt, link });
  } catch { return null; }
}

export class Ground {
  constructor({ W, H, x0, z0, cell, mark = 0, type, hgt, link }) {
    Object.assign(this, { W, H, N: W * H, x0, z0, cell, mark, type, hgt, link });
    this.step = [1, -1, W, -W, W + 1, -W + 1, W - 1, -W - 1];
    // (for the ways: see path)
    this._cost = new Float32Array(this.N); this._from = new Int32Array(this.N); this._seen = new Uint32Array(this.N); this._epoch = 0;
    this._heap = new Int32Array(1024); this._key = new Float32Array(1024);
  }

  /** The cell a place is in, or -1: off the map. */
  cellAt(x, z) { const cx = Math.floor((x - this.x0) / this.cell), cz = Math.floor((z - this.z0) / this.cell); return cx < 0 || cz < 0 || cx >= this.W || cz >= this.H ? -1 : cz * this.W + cx; }
  /** The middle of a cell. */
  cx(i) { return this.x0 + ((i % this.W) + 0.5) * this.cell; }
  cz(i) { return this.z0 + (Math.floor(i / this.W) + 0.5) * this.cell; }
  /** What is at a place: NONE, LAND, SWIMS, WADES. */
  kindAt(x, z) { const i = this.cellAt(x, z); return i < 0 ? NONE : this.type[i]; }
  /** Can a walker stand there (land, or water it wades in)? */
  walkable(i) { return i >= 0 && (this.type[i] === LAND || this.type[i] === WADES); }

  /**
   * How high the feet are at a place — smoothed between the cells around it, so that a machine does not go up and
   * down by steps —, or `none` where nobody stands (and no cell beside it says better).
   */
  heightAt(x, z, none = -1000) {
    const c = this.cell, fx = (x - this.x0) / c - 0.5, fz = (z - this.z0) / c - 0.5, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    let sum = 0, weight = 0;
    for (let k = 0; k < 4; k++) {
      const cx = ix + (k & 1), cz = iz + (k >> 1);
      if (cx < 0 || cz < 0 || cx >= this.W || cz >= this.H) continue;
      const i = cz * this.W + cx;
      if (!this.type[i]) continue;
      const w = ((k & 1) ? tx : 1 - tx) * ((k >> 1) ? tz : 1 - tz);
      sum += this.hgt[i] * w; weight += w;
    }
    return weight > 1e-4 ? sum / weight : none;
  }

  /** Does a walker get from cell `i` to its neighbour in direction `d` (0 to 7)? */
  linked(i, d) {
    if (MINE[d]) return ((this.link[i] >> BIT[d]) & 1) === 1;
    const j = i + this.step[d];
    return j >= 0 && j < this.N && ((this.link[j] >> BIT[d]) & 1) === 1;
  }

  /**
   * Can a walker go straight from a to b? Cell after cell along the line, each step a link of the map. (Coarse: a
   * line that only brushes a corner is taken through one of the two cells beside it.)
   */
  walks(ax, az, bx, bz) {
    let i = this.cellAt(ax, az);
    const goal = this.cellAt(bx, bz);
    if (i < 0 || goal < 0 || !this.walkable(i) || !this.walkable(goal)) return false;
    const W = this.W;
    for (let guard = 0; i !== goal && guard < 400; guard++) {
      const dx = Math.sign((goal % W) - (i % W)), dz = Math.sign(Math.floor(goal / W) - Math.floor(i / W));
      // the neighbour nearest to the line, then the two beside it
      const want = this._dir(bx - this.cx(i), bz - this.cz(i));
      let went = false;
      for (const d of [want, this._dir(dx, 0), this._dir(0, dz)]) {
        if (d < 0) continue;
        const j = i + this.step[d];
        if (!this.walkable(j) || !this.linked(i, d)) continue;
        // (never away from the goal)
        if (Math.abs((goal % W) - (j % W)) > Math.abs((goal % W) - (i % W)) || Math.abs(Math.floor(goal / W) - Math.floor(j / W)) > Math.abs(Math.floor(goal / W) - Math.floor(i / W))) continue;
        i = j; went = true; break;
      }
      if (!went) return false;
    }
    return i === goal;
  }
  /** The direction (0 to 7) nearest to a vector, or -1 for none. */
  _dir(x, z) {
    if (!x && !z) return -1;
    const a = Math.atan2(z, x), o = Math.round(a / (Math.PI / 4)) & 7; // 0: +x, 1: +x+z, 2: +z, 3: −x+z, 4: −x, 5: −x−z, 6: −z, 7: +x−z
    return [0, 4, 2, 6, 1, 7, 3, 5][o];
  }

  /**
   * Is b seen from a? The ground between them does not rise over the line. (Only the relief is asked: what stands
   * on the ground — a tree, a wall — is not in this map.)
   */
  sees(ax, ay, az, bx, by, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (this.cell * 0.5));
    for (let k = 1; k < n; k++) {
      const t = k / n, g = this.heightAt(ax + (bx - ax) * t, az + (bz - az) * t, -1000);
      if (g > ay + (by - ay) * t + 0.2) return false;
    }
    return true;
  }

  /**
   * A way for a walker from cell `a` to cell `b`: the cells to go through, the first one after `a` first — or null:
   * none within `limit` cells looked at. (A* over the links of the map.)
   */
  path(a, b, limit = 1500) {
    if (a < 0 || b < 0 || !this.walkable(a) || !this.walkable(b)) return null;
    if (a === b) return [];
    const W = this.W, cost = this._cost, from = this._from, seen = this._seen, epoch = ++this._epoch, bx = b % W, bz = Math.floor(b / W);
    const h = (i) => { const dx = Math.abs((i % W) - bx), dz = Math.abs(Math.floor(i / W) - bz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    let n = 0;
    const push = (i, k) => { if (n >= this._heap.length) { const hp = new Int32Array(n * 2), ky = new Float32Array(n * 2); hp.set(this._heap); ky.set(this._key); this._heap = hp; this._key = ky; } let c = n++; const heap = this._heap, key = this._key; while (c > 0) { const p = (c - 1) >> 1; if (key[p] <= k) break; heap[c] = heap[p]; key[c] = key[p]; c = p; } heap[c] = i; key[c] = k; };
    const pop = () => { const heap = this._heap, key = this._key, top = heap[0], li = heap[--n], lk = key[n]; let c = 0; for (;;) { let s = c * 2 + 1; if (s >= n) break; if (s + 1 < n && key[s + 1] < key[s]) s++; if (key[s] >= lk) break; heap[c] = heap[s]; key[c] = key[s]; c = s; } heap[c] = li; key[c] = lk; return top; };
    seen[a] = epoch; cost[a] = 0; from[a] = -1;
    push(a, h(a));
    for (let looked = 0; n && looked < limit; looked++) {
      const i = pop();
      if (i === b) {
        const way = [];
        for (let c = b; c !== a; c = from[c]) way.push(c);
        return way.reverse();
      }
      for (let d = 0; d < 8; d++) {
        const j = i + this.step[d];
        if (j < 0 || j >= this.N || !this.walkable(j) || !this.linked(i, d)) continue;
        const g = cost[i] + (d < 4 ? 1 : 1.414) * (this.type[j] === WADES ? 1.6 : 1);
        // (what is kept of a cost is rounded: a hair's breadth is given, or two cells would send each other the same
        // cost back and forth for ever — a long way round was never found)
        if (seen[j] === epoch && cost[j] <= g + 1e-3) continue;
        seen[j] = epoch; cost[j] = g; from[j] = i;
        push(j, g + h(j));
      }
    }
    return null;
  }

  /**
   * Places to stand in a part of the world — `box`: [x0, z0, x1, z1] — at least `apart` metres from each other, each
   * with open ground around it (`room` cells of the nine there), drawn from a seed: the same seed, the same places.
   * `ok(x, z)`: an optional further say.
   */
  spots(box, apart, seed, { room = 9, max = 64, ok = null } = {}) {
    const out = [], c = this.cell;
    const a = Math.max(1, Math.floor((box[0] - this.x0) / c)), b = Math.min(this.W - 2, Math.floor((box[2] - this.x0) / c));
    const e = Math.max(1, Math.floor((box[1] - this.z0) / c)), f = Math.min(this.H - 2, Math.floor((box[3] - this.z0) / c));
    const cells = [];
    for (let cz = e; cz <= f; cz++) for (let cx = a; cx <= b; cx++) {
      const i = cz * this.W + cx;
      if (this.type[i] !== LAND) continue;
      let open = 0;
      for (let d = 0; d < 8; d++) if (this.type[i + this.step[d]] === LAND && this.linked(i, d)) open++;
      if (open + 1 >= room) cells.push(i);
    }
    // (in an order drawn from the seed; the first that fits is kept)
    cells.sort((p, q) => hash(seed, p) - hash(seed, q));
    for (const i of cells) {
      const x = this.cx(i), z = this.cz(i);
      if (ok && !ok(x, z)) continue;
      if (out.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < apart * apart)) continue;
      out.push({ x, z, y: this.hgt[i], cell: i });
      if (out.length >= max) break;
    }
    return out;
  }
}
