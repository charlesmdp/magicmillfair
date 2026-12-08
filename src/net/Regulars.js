// The regulars: robots the fair runs itself, so that nobody arrives in an empty valley. A few at night, a hundred
// or so of an evening (how many, and who: net/RegularCast.js), they walk and run about the valley, sit on the benches, lie on the towels of the beach, swim, ride the big wheel, race
// quads round the fields, try the booths of the pier, hop up the stones of the climb as far as they get, dive from
// the tower, fly in the little theatre, and go and see what there is to see — the temple, the secret cove, the
// golden statue, the falls, the clearing… They send nothing to the server: no score of theirs is kept there, they
// say nothing in the chat, and count in none of the fair's figures (visits, clicks, the page of the game in
// figures: those are the server's, and it never hears of them). Where the owner wants it, the boards of the games
// show what they scored — worked out by each page, as they are (net/RegularScores.js).
//
// They are peers like the others for whatever draws or lists the visitors (net/RemoteAvatars.js, the maps, "Who is
// here"): each is handed to the presence layer (Presence.adopt), which asks this file where it is, every frame,
// instead of asking the relay. Nothing of them crosses the network: every page works out the same robots at the
// same places from the clock everybody shares (net/api.js: sharedNow) — who each is, when it comes and goes, where
// it goes and what it does there are drawn from numbers that depend on nothing else (a seed, the robot, the time).
// Two visitors side by side see the same regular sit on the same bench.
//
// So that they do not all go the same way (the first ones followed the middle of the same paths, round and round,
// and visitors could tell): each finds its own way over a map of where one can walk and swim in the whole world
// (Nav: a grid, the paths cheaper than the grass, and every robot with its own likings for one stretch of ground
// or another), wanders a little to either side of it, is moved step by step with the game's own collisions as a
// visitor's robot is (layWay: round the trees, never through a wall, up a kerb with a hop), jumps now and then as
// those who run do, stops to look about, and never does the same round twice: its time is cut in chapters of five
// minutes, each drawn anew, each ending where the next begins.
//
// Who sees what they are: the administrator (a badge on their names, a word in "Who is here" — and the choice not
// to see them there, or on the maps); nobody else is told in the game. The owner's switch `regulars`
// (src/app/config.js, the page /admin) brings them or sends them away at once. They only come to the common rooms
// — never to a room a player made, a room by address or a private sky village: those are for who was invited —
// and there are fewer of them as visitors come: a visitor more, one of them less.
//
// What it costs: nothing on the server. In the page, a robot drawn like any visitor (the nearest fourteen in
// full, the others light, none beyond 240 m: RemoteAvatars), and a few numbers a frame for each to find where it
// is on its way. The map of the world is made once, a few milliseconds a frame for a couple of seconds, when they
// first come; their chapters are worked out a few milliseconds a frame, a little before they are needed.
import { Vector3 } from 'three';
import { ANIM, packLook, emoteIndex } from '../player/Character.js';
import { commonIndex } from '../../server/rooms.js';
import { SLOTS, CHAPTER, LEAST, MOST, hash, rng, pick, makeSlots, crowdOf, visitOf, isThere, personOf, wanted, cleanRange } from './RegularCast.js';
import { PROMENADE, SPAWN, pierToWorld, NORTH, STAIRWAY, FALLS, GLADE, VILLAGE, COVE, CAMP, ISLAND, ACID, POND_DECK, TRADING, CLIMB, WING, NOTICES, THANKS_WALL, WORLD_DIR } from '../world/layout/layout.js';

const WALK = 4.4, RUN = 8.2, SWIM = 3.1, WADE = 2.6, JUMP = 5.4, GRAVITY = 15; // as a visitor's robot (player/PlayerController.js)
const AIR = (2 * JUMP) / GRAVITY; // s: how long a jump lasts on level ground
const QUAD = 11.5; // m/s: a quad driven without hurry (a good lap is run at 17)
const CELL = 2.5; // m: the mesh of the map of where one can go
const STEP = 1.5; // m between two points kept of a way
const WHEEL_TURN = (Math.PI * 2) / 0.055; // s: one turn of the big wheel (zones/pier/PierZone.js: SPEED)
const TAU = Math.PI * 2;
const QUAD_FLAG = packLook({ quad: true }) & ~packLook({}); // (how a peer on a quad is told of: player/Character.js)
const FOLLOWS = 45; // in a hundred: how often a visitor who goes to a game is followed there
const LAG = 3; // s: an errand is taken up that long after it was thought of — from where the robot will then stand

// ---- numbers drawn from a seed: the same in every page (hash, rng, pick: net/RegularCast.js) --------------------
const between = (r, a, b) => a + (b - a) * r();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** A number between 0 and 1 that changes smoothly from place to place, another for every seed. */
function drift(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const at = (a, b) => hash(a, b, seed) / 4294967296;
  const top = at(ix, iz) + (at(ix + 1, iz) - at(ix, iz)) * sx, bot = at(ix, iz + 1) + (at(ix + 1, iz + 1) - at(ix, iz + 1)) * sx;
  return top + (bot - top) * sz;
}

// ---- where one can go: a map of the whole world, made once ----------------------------------------------------------
const LAND = 1, SWIMS = 2, WADES = 3;

// Making that map is most of a second of work — where one can stand in each of its 70,000 cells, then, the dear part,
// whether one gets from each to its neighbours, tried by walking it. So it is made ahead of time, once for everybody,
// with the game (tools/bake-nav.mjs → public/assets/<world>/nav.bin) and read by the page; what the page still does
// is cheap: the paths laid over it, what is come to from the arrival, each robot's likings.
//
// The file is of the world as it is delivered — what Collision.seal marks: the valley, its places, its games, the
// pier. What the owner's switches add to it afterwards (the sky villages and their gate, an extra and what it
// builds, the wall of the companions) or change (boards taken away) is told by Collision.changes: round each of
// those — `MARGIN` metres — the cells are made on the spot, as without a file. So the map a page ends up with is,
// cell for cell, the one it would have made from nothing — whatever is switched on — (tools/regulars-test.mjs holds
// it to that), and a file left behind by a change of the world is not used at all: its mark is no longer the world's.
const NAV_MAGIC = 0x3156414e, NAV_VERSION = 1, NAV_HEAD = 40; // ('NAV1'; the version: another one whenever what Nav works out changes)
const MARGIN = 4; // m round what has changed since the seal: within it nothing of the file is believed
/** A height as the file keeps it: to the centimetre. (The map made on the spot rounds the same way: both are one map.) */
const cm = (v) => Math.round(v * 100) / 100;
/** Where the file of this world's map is. */
export const navUrl = () => `${import.meta.env.BASE_URL}assets/${WORLD_DIR}/nav.bin`;

/**
 * The bytes of the file for a map made from nothing (`nav`: ready, made without a file): a head — what it is, of
 * which grid, of which world (`mark`: Collision.seal) — and a body, which the tool deflates: for each cell what
 * stands there before the paths are laid (kind, on a deck, inside the world), whether one gets to four of its
 * neighbours, its height in centimetres — and whether all that is to be believed (`known`: not where the tool's own
 * world had something more than the sealed one).
 */
export function packNav(nav, mark) {
  const N = nav.N, body = new Uint8Array(N * 3 + Math.ceil(N / 8)), view = new DataView(body.buffer), dirty = nav._mark(nav.col.changes() || { boxes: [], floors: [] }, true);
  for (let i = 0; i < N; i++) {
    body[i] = nav.base.type[i] | (nav.base.deck[i] << 2) | (nav.base.inside[i] << 3) | (nav.pure[i] << 4);
    view.setInt16(N + i * 2, Math.max(-32768, Math.min(32767, Math.round(nav.base.hgt[i] * 100))), true);
    if (dirty[i]) body[N * 3 + (i >> 3)] |= 1 << (i & 7); // (not to be believed: the tool's own world had something more there)
  }
  const head = new DataView(new ArrayBuffer(NAV_HEAD));
  head.setUint32(0, NAV_MAGIC, true); head.setUint32(4, NAV_VERSION, true); head.setUint32(8, nav.W, true); head.setUint32(12, nav.H, true);
  head.setFloat32(16, nav.x0, true); head.setFloat32(20, nav.z0, true); head.setFloat32(24, CELL, true); head.setUint32(28, mark >>> 0, true); head.setUint32(32, body.length, true);
  return { head: new Uint8Array(head.buffer), body };
}

/**
 * What the file says, for a grid `shape` ({ W, H, x0, z0 }) of the world marked `mark` — { type, hgt, deck, inside,
 * pure, known } — or null: no file, a file of another world or another grid, a browser that cannot open it. Never throws.
 */
export async function loadNav(url, shape, mark) {
  try {
    if (typeof DecompressionStream !== 'function') return null;
    const res = await fetch(url);
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer()), head = new DataView(bytes.buffer, bytes.byteOffset, NAV_HEAD);
    if (bytes.length <= NAV_HEAD || head.getUint32(0, true) !== NAV_MAGIC || head.getUint32(4, true) !== NAV_VERSION) return null;
    const W = head.getUint32(8, true), H = head.getUint32(12, true), N = W * H, size = head.getUint32(32, true);
    if (W !== shape.W || H !== shape.H || head.getFloat32(16, true) !== Math.fround(shape.x0) || head.getFloat32(20, true) !== Math.fround(shape.z0) || head.getFloat32(24, true) !== CELL) return null;
    if (head.getUint32(28, true) !== (mark >>> 0) || size !== N * 3 + Math.ceil(N / 8)) return null;
    const body = new Uint8Array(await new Response(new Blob([bytes.subarray(NAV_HEAD)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    if (body.length !== size) return null;
    const view = new DataView(body.buffer, body.byteOffset, body.length);
    const out = { type: new Uint8Array(N), hgt: new Float32Array(N), deck: new Uint8Array(N), inside: new Uint8Array(N), pure: new Uint8Array(N), known: new Uint8Array(N) };
    for (let i = 0; i < N; i++) {
      const f = body[i];
      out.type[i] = f & 3; out.deck[i] = (f >> 2) & 1; out.inside[i] = (f >> 3) & 1; out.pure[i] = f >> 4;
      out.hgt[i] = view.getInt16(N + i * 2, true) / 100;
      out.known[i] = (body[N * 3 + (i >> 3)] >> (i & 7)) & 1 ? 0 : 1;
    }
    return out;
  } catch { return null; }
}
const PAIRS = [[0, 1], [2, 3], [4, 7], [6, 5]]; // (four of the eight neighbours of a cell, as Nav.next counts them — and what the cell is to each of them)
// (near where visitors are — where they arrive, the valley path, the plaza, the boardwalk, the pier — things are
// chosen far more often than up in the hills, which still have their walker now and then)
const HEART = [[SPAWN.x, SPAWN.z], [-62, -10], [PROMENADE.plaza.x, PROMENADE.plaza.z], [22, -40], [24, 40], pierToWorld(45, 0), pierToWorld(95, 0)];
const nearHeart = (x, z) => { let w = 0.04; for (const [hx, hz] of HEART) w = Math.max(w, Math.exp(-(((x - hx) ** 2 + (z - hz) ** 2) / (75 * 75)))); return w; };

class Nav {
  /** `file`: what the map made ahead of time says (loadNav), or null: everything is then worked out here. */
  constructor(world, file = null) {
    this.world = world; this.col = world.collision; this.data = world.data;
    Object.assign(this, Nav.shape(world));
    const N = (this.N = this.W * this.H), W = this.W;
    this.type = new Uint8Array(N); // 0: nobody goes there; LAND, SWIMS, WADES
    this.hgt = new Float32Array(N); // where the feet are there (a swimmer's: under the water)
    this.px = new Float32Array(N); this.pz = new Float32Array(N); // the spot of the cell one goes through (its middle — or, on a stair, the stair)
    this.road = new Uint8Array(N); // 1: a path, the boardwalk, the pier; 2: a narrow one (a stair, a gangway)
    this.to = new Uint8Array(N); // which of its eight neighbours one can go to from it (a bit each)
    this.reach = new Uint8Array(N); // can be come to from where everybody arrives
    this.inside = new Uint8Array(N); // within the world one may be in (asked of the map, not of the world, by who is moved along a way)
    this.damp = new Uint8Array(N); // water there, or nearly: only there is the water looked at
    this.deck = new Uint8Array(N); // one stands on something there — planks, a stone, a floor —, not on the ground itself
    this.rail = new Int32Array(N).fill(-1); // on a stair, a gangway: the point of it (in `rails`) the cell is gone through at
    this.rails = []; // the points of the narrow ways, a metre apart, one way after the other ([x, z]; null where one stops)
    this.plat = new Uint8Array(N); this.corner = new Uint8Array((this.W + 1) * (this.H + 1)); // (see built: 0 not looked at yet, 1 no, 2 yes)
    this.all = new Uint8Array(N); this.cornerIn = new Uint8Array((this.W + 1) * (this.H + 1)); // (see whole: the same)
    this._P = { x: 0, z: 0 }; this._s = { x: 0, z: 0, y: 0, swam: false, mode: 0, kerb: false, plain: false };
    // three patterns over the world, smooth and unlike each other: a robot's likings for one stretch of ground or
    // another are its own mix of them (see search)
    this.like = [new Uint8Array(N), new Uint8Array(N), new Uint8Array(N)];
    this.step = [1, -1, W, -W, W + 1, -W + 1, W - 1, -W - 1]; // (the eight neighbours, as next() counts them)
    this.links = []; // (cells a way goes through one after the other: tied whatever the slope between them)
    this.cost = new Float32Array(N); this.from = new Int32Array(N); this.seen = new Uint32Array(N); this.done = new Uint32Array(N); this.epoch = 0;
    this.heap = new Int32Array(N + 8); this.key = new Float32Array(N + 8);
    this.ways = [0, 0, 0]; // (for who looks into it: how many ways were gone along as first laid, cell by cell instead, not at all)
    this._i = 0; this.phase = 0; this.ready = false;
    // What is kept for the file (packNav): what stands in each cell before the paths are laid, and whether one gets
    // from it to four of its neighbours (a bit each, as PAIRS counts them) before the ways tie any.
    this.base = null; this.pure = new Uint8Array(N);
    // With a file: the cells where it is not believed — round what has changed in the world since it was sealed
    // (Collision.changes: `stamp` says which state of it this map is of), and where the file itself does not know.
    const changes = this.col.changes?.() || null;
    this.stamp = changes ? changes.stamp : '';
    this.file = file && changes ? file : null;
    this.dirty = null; this._floors = [];
    if (this.file) { this.dirty = this._mark(changes, false); for (let i = 0; i < N; i++) if (!this.file.known[i]) this.dirty[i] = 1; this.phase = -1; }
    this.worked = 0; // (how many cells, and how many pairs of them, were worked out here rather than read: for who looks into it)
    this.tried = 0;
  }

  /**
   * The cells within MARGIN metres of what has changed in the world since it was sealed (1 each). A floor that says
   * where it is (`bounds`) is as an obstacle; a floor or an area that does not is asked at the middle and at the
   * corners of every cell — at once (`now`: the tool), or one at a time as the map is made (work: `_floors`).
   */
  _mark(changes, now) {
    const dirty = new Uint8Array(this.N);
    for (const b of changes.boxes) this._round(dirty, b[0], b[1], b[2], b[3]);
    const asked = [];
    for (const p of changes.floors) { if (p.bounds) this._round(dirty, p.bounds[0], p.bounds[1], p.bounds[2], p.bounds[3]); else asked.push((x, z) => p.heightAt(x, z) != null); }
    for (const a of changes.areas || []) asked.push((x, z) => !!a.contains(x, z));
    for (const is of asked) { if (now) this._under(dirty, is); else this._floors.push({ is, row: 0 }); }
    return dirty;
  }
  _round(dirty, x0, z0, x1, z1) {
    const W = this.W, H = this.H;
    const a = Math.max(0, Math.floor((x0 - MARGIN - this.x0) / CELL)), b = Math.min(W - 1, Math.floor((x1 + MARGIN - this.x0) / CELL));
    const c = Math.max(0, Math.floor((z0 - MARGIN - this.z0) / CELL)), d = Math.min(H - 1, Math.floor((z1 + MARGIN - this.z0) / CELL));
    for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) dirty[z * W + x] = 1;
  }
  /**
   * …round the cells a floor or an area is over (`is(x, z)`: asked at their middles and at their corners: nothing as
   * wide as a cell goes unseen). `from`, `until`: the rows looked at this time (all of them unless said).
   */
  _under(dirty, is, from = 0, until = this.H) {
    const W = this.W, x0 = this.x0, z0 = this.z0, h = CELL / 2;
    for (let cz = from; cz < until; cz++) {
      for (let cx = 0; cx < W; cx++) {
        const x = x0 + cx * CELL, z = z0 + cz * CELL;
        if (is(x + h, z + h) || is(x, z)) this._round(dirty, x, z, x + CELL, z + CELL);
      }
    }
  }

  /** The grid of the map of a world: { x0, z0 (its corner), W, H (how many cells each way) }. */
  static shape(world) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    // (the valley, and what is reached from it beyond its edge: the stairway and the temple, the falls and the high
    // clearing, the golden cove and its ledge, the secret cove)
    const far = [...VILLAGE.outline, ...STAIRWAY.points, ...FALLS.stairs.flatMap((s) => s.points), [GLADE.x - GLADE.rx, GLADE.z - GLADE.rz], [GLADE.x + GLADE.rx, GLADE.z + GLADE.rz],
      [NORTH.cove.x, NORTH.cove.z], [NORTH.ledge.x + NORTH.ledge.rx, NORTH.ledge.z - NORTH.ledge.rz], [NORTH.ledge.x - NORTH.ledge.rx, NORTH.ledge.z + NORTH.ledge.rz], ...NORTH.stairs.flatMap((s) => s.points), [COVE.x, COVE.z]];
    for (const p of [...(world.data.meta.bounds || []), ...far]) { if (!Array.isArray(p)) continue; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    if (!(x1 > x0)) { x0 = z0 = -300; x1 = z1 = 300; }
    x0 -= 10; z0 -= 10; x1 += 10; z1 += 10;
    return { x0: x0 - CELL, z0: z0 - CELL, W: Math.ceil((x1 - x0) / CELL) + 3, H: Math.ceil((z1 - z0) / CELL) + 3 };
  }

  cell(x, z) { const cx = Math.floor((x - this.x0) / CELL), cz = Math.floor((z - this.z0) / CELL); return cx < 0 || cz < 0 || cx >= this.W || cz >= this.H ? -1 : cz * this.W + cx; }

  /** Made a few milliseconds at a time: true once it is ready. */
  work(ms) {
    const t0 = performance.now(), { col, data, W, N } = this, p = { x: 0, z: 0 }, file = this.file, dirty = this.dirty;
    if (this.phase === -1) {
      // (with a file: the floors and the areas added since the seal that do not say where they are — a few rows at a time)
      while (this._floors.length) {
        const f = this._floors[this._floors.length - 1];
        for (; f.row < this.H; f.row += 8) { if (performance.now() - t0 > ms) return false; this._under(dirty, f.is, f.row, Math.min(this.H, f.row + 8)); }
        this._floors.pop();
      }
      this.phase = 0;
    }
    if (this.phase === 0) {
      for (; this._i < N; this._i++) {
        if ((this._i & 63) === 0 && performance.now() - t0 > ms) return false;
        const i = this._i, x = this.x0 + ((i % W) + 0.5) * CELL, z = this.z0 + (Math.floor(i / W) + 0.5) * CELL;
        this.px[i] = x; this.pz[i] = z;
        const terrain = data.heightAt(x, z), water = data.waterAt(x, z), depth = water > -500 ? water - terrain : -1;
        if (water > -500 && depth > -1.5) this.damp[i] = 1; // (asked of every cell: who swims along the edge of the world is in one that is not `inside`)
        // (read from the file made ahead of time — where nothing has changed since)
        if (file && !dirty[i]) { this.type[i] = file.type[i]; this.hgt[i] = file.hgt[i]; this.deck[i] = file.deck[i]; this.inside[i] = file.inside[i]; continue; }
        this.worked++;
        if (!col.walkable(x, z)) continue;
        this.inside[i] = 1;
        if (col.inCave(x, z)) continue;
        // (not the pond of acid, nor the island where the boulder rolls)
        if ((x - ACID.x) ** 2 + (z - ACID.z) ** 2 < (ACID.r + 5) ** 2 || (x - ISLAND.x) ** 2 + (z - ISLAND.z) ** 2 < (ISLAND.r0 + 12) ** 2) continue;
        const g = col.spawnHeight(x, z);
        if (depth > 1.2 && g < water - 0.5) { this.type[i] = SWIMS; this.hgt[i] = cm(water - 1.05); continue; }
        p.x = x; p.z = z; col.resolve(p, 0.5, g);
        if (Math.hypot(p.x - x, p.z - z) > 0.6) continue; // (something stands there)
        this.type[i] = depth > 0.35 && g < water ? WADES : LAND; this.hgt[i] = cm(g);
        if (Math.abs(g - terrain) > 0.25) this.deck[i] = 1;
      }
      // (what stands in each cell before the paths are laid: what the file keeps)
      if (!file) this.base = { type: this.type.slice(), hgt: this.hgt.slice(), deck: this.deck.slice(), inside: this.inside.slice() };
      // (…and of the cells beside one that has water: the rim of a pool, the bank of a stream cross them)
      const wet = this.damp.slice();
      for (let i = 0; i < N; i++) if (wet[i]) for (let k = 0; k < 8; k++) { const b = this.next(i, k); if (b >= 0) this.damp[b] = 1; }
      this.phase = 1;
    }
    if (this.phase === 1) {
      // The ways that are narrower than the mesh — a stair up a cliff, a gangway, a footbridge — and those one would
      // rather take — the paths, the boardwalk, the pier — are laid on the map point by point: a cell they cross is
      // gone through at the spot where they cross it, and two cells they cross one after the other are tied.
      const centre = (q, x, z) => (x - (this.x0 + ((q % W) + 0.5) * CELL)) ** 2 + (z - (this.z0 + (Math.floor(q / W) + 0.5) * CELL)) ** 2;
      const lay = (pts, kind) => {
        let y = null, prev = -1;
        if (kind === 2) this.rails.push(null);
        for (let k = 1; k < pts.length; k++) {
          const a = pts[k - 1], b = pts[k], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 1.0));
          for (let j = k === 1 ? 0 : 1; j <= n; j++) {
            const f = j / n, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, i = this.cell(x, z);
            const hint = Number.isFinite(a[2]) && Number.isFinite(b[2]) ? a[2] + (b[2] - a[2]) * f : y ?? col.spawnHeight(x, z);
            y = col.groundAt(x, z, hint + 1.0);
            const water = data.waterAt(x, z);
            // (not where the way itself is under water — a ford —, nor off the world)
            if (i < 0 || !col.walkable(x, z) || (water > -500 && y < water - 0.5)) { prev = -1; if (kind === 2) this.rails.push(null); continue; }
            if (kind === 2) this.rails.push([x, z]);
            if (prev >= 0 && prev !== i) this.links.push(prev, i);
            prev = i;
            if (this.road[i] >= kind && centre(i, this.px[i], this.pz[i]) <= centre(i, x, z)) continue; // (another point of a way is nearer its middle)
            this.type[i] = water > -500 && water - data.heightAt(x, z) > 0.35 && y < water ? WADES : LAND;
            this.px[i] = x; this.pz[i] = z; this.hgt[i] = y; this.road[i] = Math.max(this.road[i], kind); this.inside[i] = 1;
            this.rail[i] = kind === 2 ? this.rails.length - 1 : -1;
            this.deck[i] = Math.abs(y - data.heightAt(x, z)) > 0.25 ? 1 : 0;
          }
        }
      };
      for (const path of data.meta.paths || []) if (path.id !== 'race' && path.id !== 'island' && path.samples?.length > 1) lay(path.samples, 1);
      lay(PROMENADE.points, 1);
      const valley = (data.meta.paths || []).find((q) => q.id === 'valley')?.samples.at(-1);
      lay([valley ? [valley[0], valley[1]] : [-15, 5], [PROMENADE.plaza.x, PROMENADE.plaza.z], pierToWorld(2, 0)], 1);
      lay(Array.from({ length: 19 }, (_, k) => pierToWorld(2 + k * 5, 0)), 1);
      for (const s of [...(NORTH.stairs || []), ...(FALLS.stairs || [])]) lay(s.points, 2);
      lay(STAIRWAY.points, 2);
      lay([...POND_DECK.gangway, [POND_DECK.x, POND_DECK.z]], 2);
      this.phase = 2; this._i = 0;
      return false;
    }
    if (this.phase === 2) {
      // from each cell, which of its neighbours one can go to (each pair is asked once, for both: one goes from
      // one to the other and back, or neither way)
      for (; this._i < N; this._i++) {
        if ((this._i & 31) === 0 && performance.now() - t0 > ms) return false;
        const i = this._i;
        if (!this.type[i]) continue;
        for (let q = 0; q < 4; q++) {
          const k = PAIRS[q][0], b = this.next(i, k);
          if (b < 0 || !this.type[b]) continue;
          // (read from the file — where nothing has changed round either of the two —, or tried by walking it)
          let goes;
          if (file && !dirty[i] && !dirty[b]) goes = (file.pure[i] >> q) & 1;
          else { this.tried++; goes = this.open(i, b); }
          if (goes) { this.pure[i] |= 1 << q; this.to[i] |= 1 << k; this.to[b] |= 1 << PAIRS[q][1]; }
        }
      }
      for (let k = 0; k < this.links.length; k += 2) {
        const a = this.links[k], b = this.links[k + 1];
        if (!this.type[a] || !this.type[b]) continue;
        for (let q = 0; q < 8; q++) { if (this.next(a, q) === b) this.to[a] |= 1 << q; if (this.next(b, q) === a) this.to[b] |= 1 << q; }
      }
      this.links = [];
      // what can be come to from where everybody arrives
      const start = this.nearest(SPAWN.x, SPAWN.z, 12, false), queue = this.from;
      if (start >= 0) {
        let head = 0, tail = 0;
        queue[tail++] = start; this.reach[start] = 1;
        while (head < tail) {
          const a = queue[head++], bits = this.to[a];
          for (let k = 0; k < 8; k++) { if (!(bits & (1 << k))) continue; const b = a + this.step[k]; if (!this.reach[b]) { this.reach[b] = 1; queue[tail++] = b; } }
        }
      }
      this.phase = 3; this._i = 0;
      return false;
    }
    if (this.phase === 3) {
      for (; this._i < N; this._i++) {
        if ((this._i & 127) === 0 && performance.now() - t0 > ms) return false;
        const i = this._i;
        if (!this.reach[i]) continue;
        this.like[0][i] = 255 * drift(this.px[i] / 46, this.pz[i] / 46, 0x11);
        this.like[1][i] = 255 * drift(this.px[i] / 27, this.pz[i] / 27, 0x22);
        this.like[2][i] = 255 * drift(this.px[i] / 14, this.pz[i] / 14, 0x33);
      }
      this.phase = 4; this.ready = true;
    }
    return true;
  }

  /** The cell beside `a` in the direction `k` (0 … 7), or -1. */
  next(a, k) {
    const W = this.W, ax = a % W, az = (a - ax) / W, dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dz = [0, 0, 1, -1, 1, -1, 1, -1][k], bx = ax + dx, bz = az + dz;
    return bx < 0 || bz < 0 || bx >= W || bz >= this.H ? -1 : bz * W + bx;
  }

  /**
   * Is the whole of the cell `i` within the world one may be in — its middle and its four corners? (Looked at once.
   * Where it is not, the world itself is asked at every step of who is moved through that cell: tread.)
   */
  whole(i) {
    let v = this.all[i];
    if (v) return v === 2;
    const W = this.W, cx = i % W, cz = (i - cx) / W, col = this.col;
    v = col.walkable(this.x0 + (cx + 0.5) * CELL, this.z0 + (cz + 0.5) * CELL) ? 2 : 1;
    for (let k = 0; k < 4 && v === 2; k++) {
      const kx = cx + (k & 1), kz = cz + (k >> 1), q = kz * (W + 1) + kx;
      let c = this.cornerIn[q];
      if (!c) c = this.cornerIn[q] = col.walkable(this.x0 + kx * CELL, this.z0 + kz * CELL) ? 2 : 1;
      if (c === 1) v = 1;
    }
    this.all[i] = v;
    return v === 2;
  }

  /**
   * Is there anything but the ground itself to stand on in the cell `i` or at its corners — planks, a floor, a
   * stair —, or a cave under it? (Looked at once. Where there is not, the ground is asked of the heights of the
   * world alone when the map is made, which is some twenty times quicker.)
   */
  built(i) {
    let v = this.plat[i];
    if (v) return v === 2;
    v = this.deck[i] || this.road[i] === 2 ? 2 : 1;
    const W = this.W, cx = i % W, cz = (i - cx) / W;
    for (let k = 0; k < 4 && v === 1; k++) {
      const kx = cx + (k & 1), kz = cz + (k >> 1), q = kz * (W + 1) + kx;
      let c = this.corner[q];
      if (!c) { const x = this.x0 + kx * CELL, z = this.z0 + kz * CELL; c = this.corner[q] = this.col.inCave(x, z) || Math.abs(this.col.spawnHeight(x, z) - this.data.heightAt(x, z)) > 0.25 ? 2 : 1; }
      if (c === 2) v = 2;
    }
    this.plat[i] = v;
    return v === 2;
  }

  /** Can one go from the cell `a` to its neighbour `b`, and back? (Asked once of each pair, when the map is made.) */
  open(a, b) {
    const ta = this.type[a], tb = this.type[b];
    if (!ta || !tb) return false;
    const ax = this.px[a], az = this.pz[a], bx = this.px[b], bz = this.pz[b], ha = this.hgt[a], hb = this.hgt[b], P = this._P;
    if (ta !== SWIMS && tb !== SWIMS && Math.abs(hb - ha) > 0.9 * Math.hypot(bx - ax, bz - az) + 0.3) return false; // (too steep)
    if (ta === SWIMS && tb === SWIMS && Math.abs(hb - ha) > 0.6) return false; // (two waters at two heights: a fall between them)
    // (does anything stand on the line between the two — a tree, a rock, a post, a wall?)
    let clear = true;
    for (let k = 1; k <= 3 && clear; k++) { const f = k / 4, x = ax + (bx - ax) * f, z = az + (bz - az) * f; P.x = x; P.z = z; this.col.resolve(P, 0.4, ha + (hb - ha) * f); if (Math.abs(P.x - x) + Math.abs(P.z - z) > 0.04) clear = false; }
    const plain = !this.built(a) && !this.built(b);
    // (nothing in the way, and the ground itself on both sides — or water on both: one goes)
    if (clear && ta === tb && ta !== WADES && (plain || ta === SWIMS)) return true;
    // …otherwise it is tried, a foot at a time, as a regular will be moved along it (tread): there, and back
    return this.walks(a, b, plain) && this.walks(b, a, plain);
  }
  /** Does who is moved from the spot of the cell `a` straight to that of its neighbour `b` get there? (`plain`: nothing but the ground itself under either.) */
  walks(a, b, plain) {
    const s = this._s, tx = this.px[b], tz = this.pz[b], wet = this.type[a] !== LAND || this.type[b] !== LAND;
    s.x = this.px[a]; s.z = this.pz[a]; s.y = this.hgt[a]; s.swam = this.type[a] === SWIMS; s.plain = plain;
    let best = Infinity, stale = 0;
    for (let n = 0; n < 48; n++) {
      const d = Math.hypot(tx - s.x, tz - s.z);
      if (d < 0.25) return Math.abs(s.y - this.hgt[b]) < 0.5;
      if (d < best - 0.02) { best = d; stale = 0; } else if (++stale > 6) return false;
      if (tread(this.col, this.data, this, s, tx, tz, wet, this._P)) return false;
    }
    return false;
  }

  /** The cell one can stand in — or, `water`, swim in — nearest to (x, z) within `max` metres (one that can be come to, unless `reached` is false; `dry`: not one where one wades), or -1. */
  nearest(x, z, max = 8, reached = true, water = false, dry = false) {
    const c = this.cell(x, z), W = this.W, R = Math.ceil(max / CELL);
    if (c < 0) return -1;
    let best = -1, bd = max * max;
    const cx = c % W, cz = (c - cx) / W;
    for (let dz = -R; dz <= R; dz++) {
      for (let dx = -R; dx <= R; dx++) {
        const bx = cx + dx, bz = cz + dz;
        if (bx < 0 || bz < 0 || bx >= W || bz >= this.H) continue;
        const i = bz * W + bx;
        if (!this.type[i] || (reached && !this.reach[i]) || (this.type[i] === SWIMS) !== water || (dry && this.type[i] !== LAND)) continue;
        const d = (this.px[i] - x) ** 2 + (this.pz[i] - z) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
    }
    return best;
  }

  /**
   * The way from the cell `a` to the cell `b` for a robot whose likings are drawn from `seed`: the cells gone
   * through, or null. The paths cost less than the grass (`road`: what a metre of path costs that robot), the water
   * much more; each robot finds some stretches of ground more to its liking than others — its own mix of the three
   * patterns of the map — and so they do not all go the same way.
   */
  route(a, b, seed, road = 0.6) { const search = this.search(a, b, seed, road); for (;;) { const got = search.next(); if (got.done) return got.value; } }
  /**
   * …found a little at a time (a generator: it gives the hand back every couple of thousand cells looked at). The
   * searches share the map's tables: one that takes the hand again after another was made — a route asked for in
   * one go, meanwhile — begins again, or it would follow the other's steps back, round and round. (Two of them
   * given the hand in turn would begin again for ever: the plans are worked out one at a time — see _work.)
   */
  * search(a, b, seed, road = 0.6) {
    if (a < 0 || b < 0) return null;
    if (a === b) return [a];
    const { cost, from, seen, done, heap, key, px, pz, hgt, type, to, step } = this, epoch = ++this.epoch, tx = px[b], tz = pz[b];
    const [L0, L1, L2] = this.like, r = rng(seed), m0 = (r() * 2 - 1) / 255, m1 = (r() * 2 - 1) / 255, m2 = (r() * 2 - 1) / 255, DIAG = CELL * Math.SQRT2;
    let n = 0;
    const push = (node, f) => { let i = n++; while (i > 0) { const up = (i - 1) >> 1; if (key[up] <= f) break; heap[i] = heap[up]; key[i] = key[up]; i = up; } heap[i] = node; key[i] = f; };
    const pop = () => {
      const top = heap[0], node = heap[--n], f = key[n];
      let i = 0;
      for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && key[c + 1] < key[c]) c++; if (key[c] >= f) break; heap[i] = heap[c]; key[i] = key[c]; i = c; }
      heap[i] = node; key[i] = f;
      return top;
    };
    cost[a] = 0; from[a] = -1; seen[a] = epoch;
    push(a, 0);
    let found = false, turns = 0;
    while (n > 0) {
      const u = pop();
      if (u === b) { found = true; break; }
      if (done[u] === epoch) continue; // (looked at already, from a cheaper side)
      done[u] = epoch;
      if (++turns % 2500 === 0) { yield; if (this.epoch !== epoch) return yield* this.search(a, b, seed, road); }
      const cu = cost[u], bits = to[u], hu = hgt[u];
      for (let k = 0; k < 8; k++) {
        if (!(bits & (1 << k))) continue;
        const v = u + step[k], d = k < 4 ? CELL : DIAG;
        if (done[v] === epoch) continue;
        // (a stair is taken by everybody; a path, more or less gladly)
        const kind = type[v] === SWIMS ? 2.6 : type[v] === WADES ? 1.5 : this.road[v] === 2 ? 0.5 : this.road[v] ? road : 1;
        // (its liking for that spot: between a half and two and a half — the three patterns, each as much, or as little, as that robot cares for it)
        let liking = 1.5 + 1.25 * ((L0[v] - 127) * m0 + (L1[v] - 127) * m1 + (L2[v] - 127) * m2) * 2.2;
        liking = liking < 0.55 ? 0.55 : liking > 2.45 ? 2.45 : liking;
        const c = cu + d * kind * liking * (1 + Math.abs(hgt[v] - hu) / d);
        if (seen[v] === epoch && cost[v] <= c) continue;
        cost[v] = c; from[v] = u; seen[v] = epoch;
        push(v, c + Math.hypot(tx - px[v], tz - pz[v]) * 0.34); // (hardly more than the least that is left to go: the way found is the one that robot likes best, or nearly)
      }
    }
    if (!found) return null;
    const out = [];
    for (let i = b; i >= 0; i = from[i]) out.push(i);
    return out.reverse();
  }

  /** Is the straight line from the cell `a` to the cell `b` one that can be gone along? (By the map alone.) */
  sight(a, b) {
    const ax = this.px[a], az = this.pz[a], bx = this.px[b], bz = this.pz[b], d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 1.25);
    const water = this.type[a] === SWIMS;
    if ((this.type[b] === SWIMS) !== water) return false;
    if (this.road[a] === 2 || this.road[b] === 2) return d < CELL * 1.6; // (a stair is gone up step by step)
    for (let k = 1; k < n; k++) {
      const f = k / n, x = ax + (bx - ax) * f, z = az + (bz - az) * f, i = this.cell(x, z);
      if (i < 0 || !this.type[i] || this.road[i] === 2 || (this.type[i] === SWIMS) !== water) return false;
      if (!water && Math.abs(this.hgt[i] - (this.hgt[a] + (this.hgt[b] - this.hgt[a]) * f)) > 0.9) return false; // (a dip, a bank, a wall between the two)
    }
    return true;
  }

  /** The points of the stair (or the gangway) between two of its cells that follow each other, added to `out` — none when the two are not of one and the same. */
  stairs(a, b, out) {
    const ia = this.rail[a], ib = this.rail[b];
    if (ia < 0 || ib < 0 || Math.abs(ib - ia) < 2 || Math.abs(ib - ia) > 8) return;
    const s = ib > ia ? 1 : -1;
    for (let q = ia + s; q !== ib; q += s) if (!this.rails[q]) return;
    for (let q = ia + s; q !== ib; q += s) out.push(this.rails[q]);
  }
  /** The points to go by, cell by cell, from the cell no. `i` of a way to its cell no. `j` (the first left out): [[x, z], …]. */
  points(cells, i = 0, j = cells.length - 1) {
    const out = [];
    for (let k = i + 1; k <= j; k++) { this.stairs(cells[k - 1], cells[k], out); out.push([this.px[cells[k]], this.pz[cells[k]]]); }
    return out;
  }
  /**
   * The points to go through along the cells of a way: [points, others]. The corners are cut where the map sees
   * nothing in the way (points: [[x, z], …]) — and for each stretch so cut, others[k] holds the points to go by cell
   * by cell to points[k] instead, should the straight line not do after all (layWay tries it first).
   */
  way(cells) {
    const pts = [[this.px[cells[0]], this.pz[cells[0]]]], alt = [null];
    let i = 0;
    while (i < cells.length - 1) {
      let j = Math.min(cells.length - 1, i + 14);
      while (j > i + 1 && !this.sight(cells[i], cells[j])) j--;
      if (j === i + 1) for (const q of this.points(cells, i, j)) { pts.push(q); alt.push(null); }
      else { pts.push([this.px[cells[j]], this.pz[cells[j]]]); alt.push(this.points(cells, i, j)); }
      i = j;
    }
    return [pts, alt];
  }
}

// ---- a way that is gone along: points STEP apart, each with its height, when one is there and how one moves there ---
/**
 * A step of who is moved over the world as a visitor's robot is: `s` { x, z, y, swam, plain (nothing but the
 * ground itself to stand on thereabouts: see Nav.built) } goes a foot (0.3 m at the most) towards (tx, tz) with the game's own collisions and heights — round what stands in the way, on the decks
 * and the steps, swum where the water is deep. `wet`: the way goes into the water there (one does not step off a
 * deck or a bank into deep water otherwise). Returns 0 when the step is made — s.mode then tells how (0: on its
 * feet, 250: wading, ANIM.swim), s.kerb that it went up a kerb — or why not: 1 the edge of the world, 2 a wall or
 * the edge of a height, 3 deep water the way does not go into.
 */
function tread(col, data, nav, s, tx, tz, wet, P) {
  const dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz) || 1, step = Math.min(0.3, d);
  P.x = s.x + (dx / d) * step; P.z = s.z + (dz / d) * step;
  col.resolve(P, 0.38, s.y);
  const here = nav ? nav.cell(P.x, P.z) : -1;
  if (!(nav && here >= 0 && nav.whole(here)) && !col.walkable(P.x, P.z)) return 1; // (asked of the world itself where the map is not sure)
  const damp = !nav || (here >= 0 && nav.damp[here]), water = damp ? data.waterAt(P.x, P.z) : -1000;
  const terrain = s.plain || water > -500 ? data.heightAt(P.x, P.z) : 0, depth = water > -500 ? water - terrain : -1;
  const g = s.plain ? terrain : col.groundAt(P.x, P.z, s.y + 0.7), swims = depth > 1.2 && g < water - 0.5;
  s.kerb = false;
  if (swims) {
    if (!s.swam && !wet && s.y > water - 0.35) return 3;
    // (the water of a fall: its surface is metres over who stands at its foot, and it drops under who swims at its
    // top — nobody swims up it, nor down)
    const level = water - 1.05;
    if (s.swam ? Math.abs(level - s.y) > 0.6 : level - s.y > 1.0) return 2;
    s.y = level; s.mode = ANIM.swim;
  } else {
    const rise = g - s.y;
    if (s.swam ? rise > 1.5 || rise < -2.4 : rise > 0.95 || rise < -2.4) return 2; // (out of the water where it shelves, never up a quay — nor over the lip of a fall)
    s.kerb = rise > 0.5 && !s.swam;
    s.y = g; s.mode = depth > 0.35 && g < water ? 250 : 0;
  }
  s.swam = swims; s.x = P.x; s.z = P.z;
  return 0;
}
const WHY = ['', 'the edge of the world', 'a wall or a drop', 'deep water']; // (for who looks into a way that cannot be gone along)

/**
 * Moves a robot from point to point of `pts` ([[x, z], …]) from the height `y0`, a foot at a time (tread) — as a
 * visitor's robot is moved: round what stands in the way, never through a wall, on the decks and the steps, swum
 * where the water is deep, up a kerb with a hop. `o`: { pace (m/s on dry ground), seed, sway (m it wanders to
 * either side), hops (how fond of jumping), stops (how often it stops to look about), near (m: how near the last
 * point is near enough), endY (the height it should end at), alt (for a point of `pts`, the points to go by to it
 * instead, should the straight line not do: Nav.way) }.
 * Returns the leg { kind: 'way', n, x, z, y, yaw, at (s from its start), mode (ANIM), hops: [s…], T } — or null when
 * the way cannot be gone along.
 */
export function layWay(world, pts, y0, o = {}) {
  const col = world.collision, data = world.data, nav = o.nav || null, pace = o.pace || WALK, r = rng(hash(0x1eb, o.seed | 0, Math.round(pts[0][0] * 7), Math.round(pts.at(-1)[1] * 7)));
  const dry = (q) => { const i = nav ? nav.cell(q[0], q[1]) : -1; return i >= 0 && nav.type[i] === LAND; };
  // the points to aim for between two points of the way, a couple of metres apart: [x, z, how far along the way,
  // which way is its left (x, z), may one take to the water to get to it]
  let run = 0;
  const aims = (a, b) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 2.2)), wet = !nav || !dry(a) || !dry(b), list = [];
    for (let j = 1; j <= n; j++) list.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n, (run += d / n), -(b[1] - a[1]) / (d || 1), (b[0] - a[0]) / (d || 1), wet]);
    return list;
  };
  const segs = [];
  for (let k = 1; k < pts.length; k++) segs.push(aims(pts[k - 1], pts[k]));
  if (!segs.length) return null;
  // …a little to either side of the line, as one who walks wanders (less on a path, hardly at all on a stair)
  const total = run, sway = o.sway || 0, phase = r() * 100;
  if (sway) for (const list of segs) for (const q of list) { const road = nav ? nav.road[nav.cell(q[0], q[1])] || 0 : 0, f = sway * (road === 2 ? 0.1 : road === 1 ? 0.55 : 1) * Math.min(1, q[2] / 6, (total - q[2]) / 6) * (drift(q[2] / 17 + phase, 0.5, o.seed | 0) * 2 - 1); q[0] += q[3] * f; q[1] += q[4] * f; }
  const X = [pts[0][0]], Z = [pts[0][1]], Y = [y0], M = [0], hop = [], P = { x: 0, z: 0 };
  const s = { x: pts[0][0], z: pts[0][1], y: y0, swam: false, mode: 0, kerb: false, plain: false };
  let kept = 0, gone = 0, why = '';
  /** Goes towards the point `q` until it is within `tol` metres of it (true) — or gets no nearer for `patience` steps, or cannot go on (false). */
  const reach = (q, tol, patience) => {
    let best = Infinity, stale = 0;
    for (let guard = 0; guard < 400; guard++) {
      const d = Math.hypot(q[0] - s.x, q[1] - s.z);
      if (d < tol) return true;
      if (d < best - 0.02) { best = d; stale = 0; } else if (++stale > patience) { why = 'something in the way'; return false; }
      const x0 = s.x, z0 = s.z, y0 = s.y, m0 = s.mode, no = tread(col, data, nav, s, q[0], q[1], q[5], P);
      if (no) { why = WHY[no]; return false; }
      // (a drop, a kerb, into the water or out of it: where it is left is kept, and where it is come to — nobody
      // glides from one height to another, nor swims on the sand)
      const edge = Math.abs(s.y - y0) > 0.45 || (s.mode === ANIM.swim) !== (m0 === ANIM.swim);
      if (edge && gone - kept > 0.05) { X.push(x0); Z.push(z0); Y.push(y0); M.push(m0); }
      if (s.kerb) hop.push(-(X.length)); // (a kerb, a low wall: with a hop — when, is worked out with the times)
      gone += Math.hypot(s.x - x0, s.z - z0);
      if (edge || gone - kept >= STEP) { kept = gone; X.push(s.x); Z.push(s.z); Y.push(s.y); M.push(s.mode); }
    }
    return false;
  };
  /** Goes by the points of `list` one after the other, from the point `from`; true when it has come to the last (to within `close` metres). */
  const go = (list, from, close, exact) => {
    for (let k = 0; k < list.length; k++) {
      const q = list[k], last = exact && k === list.length - 1, tol = last ? 0.25 : 0.7, patience = last ? 40 : 14;
      if (reach(q, tol, patience)) continue;
      // (not getting there: back to the very spot it was sent on from, and once more from there — the line between
      // the two is one the map has tried, which the line from a step to one side of it is not; on to the next
      // point if that does not do either)
      const back = k ? list[k - 1] : from;
      if (back && Math.hypot(back[0] - s.x, back[1] - s.z) < 3.6 && reach([back[0], back[1], 0, 0, 0, q[5]], 0.15, 10)) reach(q, tol, patience);
    }
    const q = list[list.length - 1];
    return Math.hypot(q[0] - s.x, q[1] - s.z) < close;
  };
  for (let k = 0; k < segs.length; k++) {
    const final = k === segs.length - 1, close = final ? o.near || 1.2 : 0.95;
    const snap = [s.x, s.z, s.y, s.swam, kept, gone, X.length, hop.length];
    if (go(segs[k], pts[k], close, final)) continue;
    const other = o.alt?.[k + 1];
    if (!other) continue; // (nothing else to try: on to what follows — how near the end was come to is looked at below)
    // (the straight line would not do: back to where that stretch began, and cell by cell)
    [s.x, s.z, s.y, s.swam, kept, gone] = snap; X.length = Z.length = Y.length = M.length = snap[6]; hop.length = snap[7];
    const list = [];
    let a = [s.x, s.z];
    for (const b of other) { for (const q of aims(a, b)) list.push(q); a = b; }
    go(list, null, close, final);
  }
  X.push(s.x); Z.push(s.z); Y.push(s.y); M.push(M.at(-1));
  const n = X.length, end = pts.at(-1);
  if (o.trace) Object.assign(o.trace, { x: s.x, y: s.y, z: s.z, gone, want: [end[0], end[1]], why }); // (for who looks into a way that cannot be gone along: how far it was)
  if (n < 2 || Math.hypot(s.x - end[0], s.z - end[1]) > (o.near || 1.2) || (Number.isFinite(o.endY) && Math.abs(s.y - o.endY) > 1.6)) return null;
  // when one is where: at one's pace on dry ground, slower in the water — and, now and then, a stop to look about
  // (the same spot, a few seconds later: a point more) and, for who runs, a jump (never on a stair, nor in the water)
  const kerbs = new Set(hop.map((h) => -h)), gait = pace > 5.6 ? ANIM.run : ANIM.walk;
  const OX = [], OZ = [], OY = [], OT = [], OM = [], hops = [];
  let stopAt = o.stops ? 25 + (r() * 90) / o.stops : Infinity, nextHop = o.hops && pace > 5.6 ? (2 + r() * 12) / o.hops : Infinity;
  let t = 0, dist = 0;
  for (let k = 0; k < n; k++) {
    const m = M[k];
    if (k) {
      const d = Math.hypot(X[k] - X[k - 1], Z[k] - Z[k - 1]);
      t += d / (m === ANIM.swim ? SWIM : m === 250 ? WADE : pace);
      dist += d;
      const stair = nav ? nav.road[nav.cell(X[k], Z[k])] === 2 : false;
      if (kerbs.has(k)) hops.push(Math.max(0, t - 0.3));
      else if (m === 0 && !stair && t > nextHop && k < n - 3) { hops.push(t); nextHop = t + AIR + 0.3 + (r() * r() * 26) / o.hops; }
    }
    const mode = m === ANIM.swim ? ANIM.swim : m === 250 ? ANIM.walk : gait;
    OX.push(X[k]); OZ.push(Z[k]); OY.push(Y[k]); OT.push(t); OM.push(mode);
    if (m === 0 && dist > stopAt && k < n - 4 && k > 2) { stopAt = dist + 30 + (r() * 140) / o.stops; t += 1.5 + r() * r() * 9; OX.push(X[k]); OZ.push(Z[k]); OY.push(Y[k]); OT.push(t); OM.push(mode); }
  }
  const N = OX.length, leg = { kind: 'way', n: N, x: Float32Array.from(OX), z: Float32Array.from(OZ), y: Float32Array.from(OY), yaw: new Float32Array(N), at: Float32Array.from(OT), mode: Uint8Array.from(OM), hops, T: t };
  // (each looks the way it goes — through a stop, the way it went)
  let yaw = 0;
  for (let k = 0; k < N; k++) {
    let a = k, b = k;
    while (a > 0 && Math.hypot(leg.x[k] - leg.x[a], leg.z[k] - leg.z[a]) < 0.4) a--;
    while (b < N - 1 && Math.hypot(leg.x[b] - leg.x[k], leg.z[b] - leg.z[k]) < 0.4) b++;
    if (Math.hypot(leg.x[b] - leg.x[a], leg.z[b] - leg.z[a]) > 0.2) yaw = Math.atan2(leg.x[b] - leg.x[a], leg.z[b] - leg.z[a]);
    leg.yaw[k] = yaw;
  }
  return leg;
}
const endOf = (leg) => ({ x: leg.x[leg.n - 1], y: leg.y[leg.n - 1], z: leg.z[leg.n - 1] });
/** A leg from points worked out one by one: [[x, y, z, s (from its start), ANIM], …]. */
function track(points) {
  const n = points.length, leg = { kind: 'way', n, x: new Float32Array(n), z: new Float32Array(n), y: new Float32Array(n), yaw: new Float32Array(n), at: new Float32Array(n), mode: new Uint8Array(n), hops: [], T: points[n - 1][3] };
  for (let k = 0; k < n; k++) { leg.x[k] = points[k][0]; leg.y[k] = points[k][1]; leg.z[k] = points[k][2]; leg.at[k] = points[k][3]; leg.mode[k] = points[k][4]; }
  // (each looks the way it goes next — and, while it stands, the way it went last, or will go first)
  let yaw = NaN;
  for (let k = 0; k < n; k++) { const b = Math.min(n - 1, k + 1), dx = leg.x[b] - leg.x[k], dz = leg.z[b] - leg.z[k]; if (dx * dx + dz * dz > 0.0004) yaw = Math.atan2(dx, dz); leg.yaw[k] = yaw; }
  let first = 0;
  while (first < n && Number.isNaN(leg.yaw[first])) first++;
  for (let k = 0; k < first; k++) leg.yaw[k] = first < n ? leg.yaw[first] : 0;
  return leg;
}
/** Staying somewhere for `T` seconds: standing, sitting, lying — `emotes`: [[s from its start, emote index], …]; `turn`: it looks about. */
const stay = (x, y, z, yaw, T, anim = ANIM.idle, emotes = null, turn = 0) => ({ kind: 'stay', x, y, z, yaw, T, anim, emotes, turn });

// ---- what there is to do and to see, found once in the world as it stands ------------------------------------------
function findPlaces(world, nav) {
  const col = world.collision, places = { rest: [], booth: [], wheel: [], quad: [], wing: [], climb: [], dive: [], visit: [] };
  const spot = (x, z, max = 7) => nav.nearest(x, z, max);
  // a bench, a chair, a towel, a hammock one can walk up to
  for (const s of world.seats || []) {
    if (s.at || s.locked || !Number.isFinite(s.x) || !Number.isFinite(s.y) || col.caveAt(s.x, s.z, s.y)) continue;
    const e = Array.isArray(s.exit) ? s.exit : [s.x, s.z], cell = spot(e[0], e[1], 5);
    if (cell < 0 || Math.abs(nav.hgt[cell] - s.y) > 1.5) continue;
    if (Math.hypot(nav.px[cell] - e[0], nav.pz[cell] - e[1]) > 0.5 && !layWay(world, [[nav.px[cell], nav.pz[cell]], e], nav.hgt[cell], { nav })) continue; // (something stands between it and where one can walk)
    places.rest.push({ kind: 'rest', cell, seat: s, x: e[0], z: e[1], w: nearHeart(s.x, s.z) });
  }
  // (so that no two of them ever sit on the same seat, each seat is one place's — whoever has that place: dealt round
  // the places of the room from the best placed down)
  places.rest.sort((a, b) => b.w - a.w || a.cell - b.cell);
  places.rest.forEach((p, rank) => { p.owner = rank % SLOTS; });
  // the booths of the pier: at their counters
  for (const b of world.games?.booths?.list || []) { const cell = Array.isArray(b.stand) ? spot(b.stand[0], b.stand[1], 6) : -1; if (cell >= 0) places.booth.push({ kind: 'booth', cell, x: b.stand[0], z: b.stand[1], yaw: b.stand[2] }); }
  // the big wheel: from the planks under it, where its cars pass
  const pier = world.pier;
  if (pier?.rideSeats?.length && pier.wheelPivot) { const v = pier.wheelPivot.localToWorld(new Vector3(-2.8, 0, 0)), cell = spot(v.x, v.z, 9); if (cell >= 0) places.wheel.push({ kind: 'wheel', cell, x: v.x, z: v.z }); }
  // the quads: from their paddock, round the track
  const race = world.games?.race;
  if (race?.paddock && race.length > 50 && typeof race.at === 'function') { const cell = spot(race.paddock.x, race.paddock.z, 10); if (cell >= 0) places.quad.push({ kind: 'quad', cell, x: race.paddock.x, z: race.paddock.z }); }
  // the little theatre where one flies: from where a flight is asked for
  const wing = world.games?.wing;
  if (wing?.spot && typeof wing.at === 'function') { const cell = spot(wing.spot.x, wing.spot.z, 6); if (cell >= 0) places.wing.push({ kind: 'wing', cell, x: wing.spot.x, z: wing.spot.z }); }
  // the stones of the climb: from its start
  const games = world.games;
  if (games?.course?.length > 20 && games.start) { const cell = spot(games.start.x, games.start.z, 8); if (cell >= 0) places.climb.push({ kind: 'climb', cell, x: games.start.x, z: games.start.z }); }
  // the tower and its diving boards: from its door, on the side of the lawn
  const tw = games?.tower;
  if (tw?.stair && games.dive?.boards?.length) {
    const door = [tw.x + Math.sin(tw.face) * (tw.r + 2.2), tw.z + Math.cos(tw.face) * (tw.r + 2.2)], cell = spot(door[0], door[1], 9);
    if (cell >= 0) places.dive.push({ kind: 'dive', cell, x: door[0], z: door[1] });
  }
  // what there is to see: where one stands, and what one looks at — ([x, z, towards x, towards z, a gesture or two])
  const sights = [
    ['temple', 3, [[VILLAGE.square.x + 4, VILLAGE.square.z, VILLAGE.temple.hall.x, VILLAGE.temple.hall.z, 'bow'], [VILLAGE.temple.bell.x - 1.6, VILLAGE.temple.bell.z + 2.2, VILLAGE.temple.bell.x, VILLAGE.temple.bell.z, ''], [-356.2, 42, -300, 42, 'wave'], [VILLAGE.fountain.x + 3, VILLAGE.fountain.z + 1, VILLAGE.fountain.x, VILLAGE.fountain.z, '']]],
    ['cove', 3, [[COVE.x, COVE.z, COVE.x + COVE.sea[0] * 30, COVE.z + COVE.sea[1] * 30, ''], [COVE.x + COVE.sea[0] * 5, COVE.z + COVE.sea[1] * 5, COVE.x + COVE.sea[0] * 30, COVE.z + COVE.sea[1] * 30, 'cheer'], [COVE.x - COVE.sea[1] * 5, COVE.z + COVE.sea[0] * 5, COVE.x, COVE.z, 'dance']]],
    ['statue', 3, [[NORTH.statue.x + 1.2, NORTH.statue.z + 7.5, NORTH.statue.x, NORTH.statue.z, 'bow'], [NORTH.statue.x - 4.5, NORTH.statue.z + 6, NORTH.statue.x, NORTH.statue.z, 'clap'], [NORTH.ledge.x - 3, NORTH.ledge.z + 8.5, NORTH.cove.x, NORTH.cove.z, '']]],
    ['golden cove', 2, [[NORTH.cove.x, NORTH.cove.z + 1, NORTH.cove.x - 20, NORTH.cove.z + 20, '']]],
    ['clearing', 2, [[GLADE.fire[0] + 2.4, GLADE.fire[1] + 1.2, GLADE.fire[0], GLADE.fire[1], 'dance'], [GLADE.x, GLADE.z, GLADE.fire[0], GLADE.fire[1], '']]],
    ['falls', 3, [[-276.6, 112.5, -287, 124, 'cheer'], [FALLS.seat.x + 1.5, FALLS.seat.z + 1.5, -290, 124, '']]],
    ['camp', 2, [[CAMP.x + 3, CAMP.z + 2, CAMP.x, CAMP.z, '']]],
    ['old tree', 2, [[-104, 132, -110, 138, 'bow']]],
    ['lookout', 2, [[-2, -88, 60, -88, 'wave']]],
    ['pond deck', 2, [[POND_DECK.x, POND_DECK.z + 3, POND_DECK.x, POND_DECK.z + 40, '']]],
    ['trading post', 2, [[TRADING.x + 1, TRADING.z + 4.5, TRADING.x, TRADING.z, '']]],
    ['wall of thanks', 2, [[THANKS_WALL.x + 8.5, THANKS_WALL.z + 3.1, THANKS_WALL.x, THANKS_WALL.z, 'clap']]],
    ['news', 2, [[NOTICES.news.x + 3.6, NOTICES.news.z + 2.1, NOTICES.news.x, NOTICES.news.z, '']]],
    ['welcome', 2, [[NOTICES.rules.x - 2.2, NOTICES.rules.z + 2.6, NOTICES.rules.x, NOTICES.rules.z, ''], [NOTICES.welcome.x, NOTICES.welcome.z - 5, NOTICES.welcome.x, NOTICES.welcome.z + 4, 'wave']]],
    ['climb', 2, [[CLIMB.gate[0] - 3.5, CLIMB.gate[1] - 2.5, CLIMB.x, CLIMB.z + 3, 'cheer']]],
    ['wheel', 2, [[...pierToWorld(86, -5), ...pierToWorld(101, 0), '']]],
  ];
  for (const [name, w, spots] of sights) {
    const stand = [];
    for (const [x, z, tx, tz, emote] of spots) { const cell = nav.nearest(x, z, 9, true, false, true); if (cell >= 0) stand.push({ cell, x: nav.px[cell], z: nav.pz[cell], yaw: Math.atan2(tx - nav.px[cell], tz - nav.pz[cell]), emote }); }
    if (stand.length) places.visit.push({ kind: 'visit', name, w, stand, cell: stand[0].cell, x: stand[0].x, z: stand[0].z });
  }
  // anywhere one may stop, look, sit down on the ground — and where one may swim: a cell in ten, those near where
  // visitors are far more often
  const views = [], swims = [];
  for (let i = 0; i < nav.N; i += 1) {
    if (!nav.reach[i]) continue;
    if (nav.type[i] === LAND && hash(i, 0x51e) % 9 === 0) views.push(i);
    else if (nav.type[i] === SWIMS && hash(i, 0x5a1) % 7 === 0 && nearHeart(nav.px[i], nav.pz[i]) > 0.12) swims.push(i);
  }
  const weigh = (cells) => { const cum = new Float64Array(cells.length); let t = 0; cells.forEach((i, k) => { t += nearHeart(nav.px[i], nav.pz[i]); cum[k] = t; }); return { cells, cum, total: t }; };
  places.view = weigh(views);
  places.swim = weigh(swims);
  return places;
}
/** One of the cells of `set` ({ cells, cum, total }), those that weigh more more often. */
function drawCell(r, set) {
  if (!set.cells.length) return -1;
  const w = r() * set.total;
  let lo = 0, hi = set.cells.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (set.cum[mid] < w) lo = mid + 1; else hi = mid; }
  return set.cells[lo];
}

// ---- the time of one of them: chapters of five minutes, each from one place of its own to the next -----------------
/** Where the robot `who` is at the turn of the chapter `c` of its visit `visit`: { x, z, cell, seat? } — the first, where everybody arrives. */
function anchorOf(nav, places, who, visit, c, memo) {
  const key = `${who.i}:${visit}:${c}`;
  if (memo.has(key)) return memo.get(key);
  let out;
  if (c <= 0) {
    // (not all on one spot: somewhere on the lane within a few steps of where one arrives)
    const r = rng(hash(0xa0c, who.i, visit)), a = r() * TAU, d = Math.sqrt(r());
    const cell = nav.nearest(SPAWN.x + Math.cos(a) * d * 3.2, SPAWN.z + Math.sin(a) * d * 5.5, 8);
    out = { cell, x: nav.px[cell], z: nav.pz[cell] };
  } else {
    const prev = anchorOf(nav, places, who, visit, c - 1, memo), r = rng(hash(0xa0c, who.i, visit, c)), mine = places.rest.filter((p) => p.owner === who.i);
    for (let tries = 0; tries < 12 && !out; tries++) {
      const what = r();
      let cand = null;
      if (what < 0.3 && mine.length) { const s = pick(r, mine); cand = { cell: s.cell, x: s.x, z: s.z, seat: s.seat }; }
      else if (what < 0.3 + 0.04 * (who.likes.visit || 0) && places.visit.length) { const v = pick(r, places.visit), s = pick(r, v.stand); cand = { cell: s.cell, x: s.x, z: s.z, yaw: s.yaw }; }
      else { const cell = drawCell(r, places.view); if (cell >= 0) cand = { cell, x: nav.px[cell], z: nav.pz[cell] }; }
      // (not so far from the last one that the five minutes would not be enough to get there)
      if (cand && Math.hypot(cand.x - prev.x, cand.z - prev.z) < 420) out = cand;
    }
    out ||= prev;
  }
  if (memo.size > 4000) memo.clear();
  memo.set(key, out);
  return out;
}

/**
 * The chapter `c` of the visit `visit` of the robot `who`, worked out a step at a time (a generator: it gives the
 * hand back after each way it has found): from its place at the turn of the chapter to the next one's, by a few
 * things to do drawn anew — and what is left of the five minutes is spent at that next place. Returns
 * { legs: [{ …, t0 }], flags } — null when the world offers nothing.
 *
 * `lead`: it follows a visitor to a game instead ({ kind, place, from: { x, y, z, cell }, t0, n }): from where it
 * stands `t0` s into the chapter it runs to that place, plays there as the visitor does, and only then goes on as
 * above — to the place where the chapter `c + span` begins (`span`: one chapter, or two when the first is nearly
 * over). Null when there is no time for it, or no way.
 */
function* planChapter(world, nav, places, who, visit, c, memo, lead = null, span = 1) {
  const r = rng(lead ? hash(0xf011, who.i, visit, c, lead.n) : hash(0xfa1, who.i, visit, c)), col = world.collision, END = CHAPTER * span;
  const A = lead ? lead.from : anchorOf(nav, places, who, visit, c, memo), B = anchorOf(nav, places, who, visit, c + span, memo);
  if (!A || !B || A.cell < 0 || B.cell < 0) return null;
  const look = (flags = {}) => packLook({ ...who.look, ...flags }), E = (id) => emoteIndex(id);
  const mine = places.rest.filter((p) => p.owner === who.i);
  const legs = [];
  let at = { x: A.x, z: A.z, cell: A.cell, y: A.seat ? A.seat.y : lead ? A.y : nav.hgt[A.cell] }, t = lead ? lead.t0 : 0, why = '';
  if (!A.seat) at.y = col.groundAt(at.x, at.z, at.y + 0.9);
  const pace = () => (r() < who.runs ? RUN : WALK);
  const push = (leg) => { leg.t0 = t; t += leg.T; legs.push(leg); };
  /** …on a seat: where it stood before it sat down is kept (it stands there, should a visitor be on that seat: Regulars._place). */
  const seated = (leg) => { leg.back = { x: at.x, y: at.y, z: at.z }; return leg; };
  /** Goes from where it is to (x, z) by the cell `cell` (a generator: the way is found a little at a time). False when it cannot. */
  const goTo = function* (cell, x, z, o = {}) {
    const cells = yield* nav.search(at.cell, cell, who.seed, who.road);
    if (!cells) { why = 'no route'; return false; }
    // (`near`: how near (x, z) is near enough — one stops, or sits down, from where one is)
    const how = { nav, near: o.near ?? 2.6, pace: o.pace || pace(), seed: hash(who.seed, c, legs.length), sway: o.sway ?? who.sway, hops: who.hops, stops: o.stops ?? who.stops };
    // (the corners cut where nothing is in the way — cell by cell where that cannot be gone along after all —, from
    // where it stands, not from the middle of its cell, and to the very spot)
    const [pts, alt] = nav.way(cells);
    if (alt[1]) alt[1] = [pts[0], ...alt[1]];
    let leg = layWay(world, [[at.x, at.z], ...pts.slice(1), [x, z]], at.y, { ...how, alt: [...alt, null], endY: nav.hgt[cell] });
    if (leg) nav.ways[0]++;
    else { yield; leg = layWay(world, [[at.x, at.z], pts[0], ...nav.points(cells), [x, z]], at.y, { ...how, sway: 0, endY: nav.hgt[cell] }); nav.ways[leg ? 1 : 2]++; } // (…or cell by cell all the way)
    if (!leg) { why = 'no way on foot'; return false; }
    push(leg);
    at = { ...endOf(leg), cell };
    return true;
  };
  const walkOn = (pts, o = {}) => { const leg = layWay(world, [[at.x, at.z], ...pts], at.y, { nav, pace: o.pace || WALK, seed: hash(who.seed, c, legs.length) }); if (!leg) return false; push(leg); at = { ...endOf(leg), cell: at.cell }; return true; };
  const kinds = Object.keys(who.likes).filter((k) => (k === 'rest' ? mine.length : k === 'view' || k === 'swim' ? places[k].cells.length : places[k].length));
  const drawKind = (not) => { let total = 0; for (const k of kinds) if (k !== not) total += who.likes[k]; let x = r() * total; for (const k of kinds) { if (k === not) continue; x -= who.likes[k]; if (x <= 0) return k; } return kinds[0]; };
  // how long is left once one is at the next place, were one to go there now (s, roughly: as the crow runs)
  const left = (x, z) => END - t - (Math.hypot(B.x - x, B.z - z) * 1.5) / RUN - 12;
  let lastKind = '';
  const marks = []; // (before each thing done: how far the chapter had got — to undo it, should the time run short)
  for (let tries = 0; tries < 11 && (kinds.length || (lead && !tries)) && left(at.x, at.z) > 26; tries++) {
    const mark = { n: legs.length, t, at: { ...at }, lastKind };
    // (following somebody: the game they went to first, whatever one likes oneself)
    const led = !!lead && tries === 0, kind = led ? lead.kind : drawKind(lastKind);
    let p = null;
    if (led) p = lead.place;
    else if (kind === 'rest') p = pick(r, mine);
    else if (kind === 'view' || kind === 'swim') { const cell = drawCell(r, places[kind]); if (cell >= 0) p = { kind, cell, x: nav.px[cell], z: nav.pz[cell] }; }
    else if (kind === 'visit') { let w = r() * places.visit.reduce((s, v) => s + v.w, 0); for (const v of places.visit) { w -= v.w; p = v; if (w <= 0) break; } }
    else p = pick(r, places[kind]);
    if (!p) continue;
    // (is there time to go there, do it, and still be at the next place when the chapter turns? If not: a stroll — a
    // few dozen steps one way or another, to look at something)
    const need = (Math.hypot(p.x - at.x, p.z - at.z) * 1.6) / (WALK + (RUN - WALK) * who.runs) + { rest: 45, view: 12, swim: 40, visit: 30, booth: 35, wheel: WHEEL_TURN + 25, quad: 80, wing: 25, climb: 30, dive: 45 }[kind];
    let stroll = false;
    if (led && left(p.x, p.z) < need) return null; // (no time to follow)
    if (left(p.x, p.z) < need) {
      const a = r() * TAU, d = between(r, 18, 60), cell = nav.nearest(at.x + Math.sin(a) * d, at.z + Math.cos(a) * d, 9, true, false, true);
      if (cell < 0 || left(nav.px[cell], nav.pz[cell]) < d / WALK + 12) continue;
      p = { kind: 'view', cell, x: nav.px[cell], z: nav.pz[cell] }; stroll = true;
    }
    if (!(yield* goTo(p.cell, p.x, p.z, led ? { pace: RUN, stops: 0 } : {}))) { yield; if (led) return null; continue; }
    yield;
    lastKind = stroll ? lastKind : kind;
    marks.push(mark);
    if (stroll) { push(stay(at.x, at.y, at.z, between(r, -Math.PI, Math.PI), between(r, 2, 9), ANIM.idle, null, 0.7)); continue; }
    const room = Math.max(8, left(at.x, at.z)); // (what it may take, at the most)
    if (kind === 'rest') {
      const s = p.seat, T = Math.min(room, between(r, 35, 140));
      push(seated(stay(s.x, s.y, s.z, s.yaw || 0, T, s.work && r() < 0.7 ? ANIM.work : s.pose ?? ANIM.sit, r() < 0.3 ? [[T * 0.5, E('wave')]] : null)));
    } else if (kind === 'view') {
      const T = Math.min(room, between(r, 6, 40)), yaw = between(r, -Math.PI, Math.PI), what = r();
      if (what < 0.14) push(stay(at.x, at.y, at.z, yaw, T + 15, ANIM.cross));
      else push(stay(at.x, at.y, at.z, yaw, T, ANIM.idle, what < 0.4 ? [[2 + r() * 3, E('dance')], [9, E('dance')]] : what < 0.55 ? [[2, E('wave')]] : what < 0.62 ? [[1.5, E('hype')]] : null, 0.6));
    } else if (kind === 'swim') {
      // a few lengths: from one spot of deep water to another, not far
      for (let lap = 0, laps = 1 + Math.floor(r() * 3); lap < laps; lap++) {
        const cell = nav.nearest(at.x + between(r, -34, 34), at.z + between(r, -34, 34), 12, true, true);
        if (cell >= 0 && nav.type[cell] === SWIMS) { yield* goTo(cell, nav.px[cell], nav.pz[cell], { sway: 1.5 }); yield; }
      }
    } else if (kind === 'visit') {
      // a look at each thing there is to see there — a bow to the golden dog, a wave from the wall of the temple…
      const order = p.stand.slice().sort(() => r() - 0.5).slice(0, 1 + Math.floor(r() * p.stand.length));
      for (const s of order) {
        if (s.cell !== at.cell && !(yield* goTo(s.cell, s.x, s.z, { pace: WALK }))) continue;
        yield;
        const T = Math.min(Math.max(6, left(at.x, at.z)), between(r, 8, 30)), sits = r() < 0.2;
        push(stay(at.x, at.y, at.z, s.yaw, T, sits ? ANIM.cross : ANIM.idle, !sits && s.emote && r() < 0.75 ? [[between(r, 1.5, 5), E(s.emote)]] : null, sits ? 0 : 0.25));
      }
    } else if (kind === 'booth') {
      // (the middle of a counter is the visitor's: a game is played from there, and seen from just behind it — none of
      // them stands in it. Each has its place along the counter, two on either side, so that who plays the same game
      // stand side by side)
      const slot = [-2.1, -1.1, 1.1, 2.1][who.i % 4]; // (a good step from the visitor, and from each other: nobody plays shoulder to shoulder with a stranger)
      walkOn([[p.x + Math.cos(p.yaw) * slot, p.z - Math.sin(p.yaw) * slot]]); // (from the middle itself, not from where the walk there ended)
      const T = Math.min(room, between(r, 28, 55)), emotes = [];
      // at the counter, looking in: a throw now and then, and what one thinks of one's score at the end (seldom much)
      for (let s = 4; s < T - 6; s += between(r, 4, 8)) emotes.push([s, E('punch')]);
      emotes.push([T - 3, E(pick(r, ['no', 'no', 'rage', 'thumbsup', 'clap']))]);
      push(stay(at.x, at.y, at.z, p.yaw, T, ANIM.idle, emotes));
    } else if (kind === 'wheel') {
      // a turn of the wheel: on the planks until a car with a free seat is there (which car, which of its two seats
      // and how long that takes is found when the time comes — Regulars._board: the first three that pass are looked
      // at), a whole turn in it, and off where one stepped on
      const cars = world.pier.rideSeats.length / 2, hub = world.pier.wheelPivot.getWorldPosition(new Vector3());
      push({ kind: 'wheel', T: WHEEL_TURN + (3 * WHEEL_TURN) / cars + 1, ride: WHEEL_TURN, side: r() < 0.5 ? 0 : 1, seat: 0, x: at.x, y: at.y, z: at.z, yaw: Math.atan2(hub.x - at.x, hub.z - at.z), car: -1, from: 0, on: 0 });
    } else if (kind === 'quad') {
      // a lap or two, never fast: walked to from the paddock to the line, and left there
      // (…or the three of a race, as time allows, when it has followed somebody there)
      const race = world.games.race, speed = QUAD * between(r, 0.82, 1.12), laps = led ? Math.max(1, Math.min(3, Math.floor(((left(at.x, at.z) - 15) * speed) / race.length))) : left(at.x, at.z) > 130 && r() < 0.5 ? 2 : 1;
      const s0 = race.length * (0.012 + 0.002 * (who.i % 5)), p0 = race.at(s0), side = race.lineAt(s0), on = race.at(race.locate(p.x, p.z, p0.i).s);
      // from the middle of the mat onto the track, abreast of it, then along the track to one's place on the line:
      // straight there, one place in five is behind a post of the arch. (No way to the line all the same — something
      // stands there today: no race; and nobody runs there after a visitor to stand by)
      if (walkOn([[p.x, p.z], [on.x, on.z], [p0.x + p0.nx * side, p0.z + p0.nz * side]])) push({ kind: 'quad', T: (race.length * laps) / speed, speed, s0, flags: look({ quad: true }), x: at.x, y: at.y, z: at.z });
      else if (led) return null;
    } else if (kind === 'wing') {
      // a flight in the little theatre: up and down on the spot for as long as one lasts (never long)
      const wing = world.games.wing, sx = Math.cos(wing.yaw), sz = -Math.sin(wing.yaw), lx = (wing.spot.x - WING.x) * sx + (wing.spot.z - WING.z) * sz - 1.0, q = wing.at(lx + ((who.i % 3) - 1) * 1.5, 0, -1.2 - ((who.i >> 2) % 2) * 0.9); // (each its own place over the stage: two who fly at once do not fly in each other)
      push({ kind: 'fly', T: Math.min(room, between(r, 9, 34)), x: q.x, y: wing.y0, z: q.z, yaw: wing.yaw + Math.PI / 2, beat: between(r, 2.2, 3.1), back: { ...at } });
    } else if (kind === 'climb') {
      const leg = climbLeg(world, r, at, who);
      if (leg) { push(leg); at = { ...endOf(leg), cell: p.cell }; }
    } else if (kind === 'dive') {
      const got = diveLegs(world, nav, r, at, who);
      if (got) { for (const leg of got.legs) push(leg); at = { ...got.at }; }
    }
  }
  // …and on to where the chapter ends, in time: at its own pace if that will do, at a run without a stop otherwise —
  // and, should the five minutes still be too short, without the last thing it did (then the one before…)
  let there = false;
  for (;;) {
    const mark = { n: legs.length, t, at: { ...at } };
    for (const how of [{}, { pace: RUN, stops: 0 }]) {
      if ((yield* goTo(B.cell, B.x, B.z, how)) && t <= END - 0.5) { there = true; break; }
      if (legs.length > mark.n) why = 'too late';
      legs.length = mark.n; t = mark.t; at = mark.at;
      yield;
    }
    const undo = there ? null : marks.pop();
    if (!undo) break;
    if (lead && !marks.length) return null; // (the game it was going to for somebody is what would be left out: it does not go)
    legs.length = undo.n; t = undo.t; at = undo.at;
  }
  // what is left of the chapter is spent there (in the water, should no way out of it have been found: afloat)
  const rest = Math.max(0.5, END - t), afloat = nav.type[nav.cell(at.x, at.z)] === SWIMS && at.y < world.data.waterAt(at.x, at.z) - 0.5;
  if (there && B.seat) push(seated(stay(B.seat.x, B.seat.y, B.seat.z, B.seat.yaw || 0, rest, B.seat.work ? ANIM.work : B.seat.pose ?? ANIM.sit)));
  else push(stay(at.x, at.y, at.z, B.yaw ?? between(r, -Math.PI, Math.PI), rest, afloat ? ANIM.swim : rest > 40 && r() < 0.3 ? ANIM.cross : ANIM.idle, !afloat && rest > 12 && r() < 0.3 ? [[rest * 0.4, E(pick(r, ['wave', 'dance', 'yes']))]] : null, afloat ? 0 : 0.5));
  return { legs, flags: look(), T: t, lost: there ? null : [Math.round(A.x), Math.round(A.z), Math.round(B.x), Math.round(B.z), B.seat ? 'seat' : 'spot', why] };
}

/** Up the stones of the climb as far as one gets — never far —, a jump at a time, and down again the short way. */
function climbLeg(world, r, at, who) {
  const course = world.games.course, col = world.collision, pts = [], top = 4 + Math.floor(r() * r() * 34);
  let x = at.x, y = at.y, z = at.z, t = 0;
  pts.push([x, y, z, t, ANIM.idle]);
  const hopTo = (tx, ty, tz) => {
    // (a jump as the robot jumps: up at JUMP, down under GRAVITY, as long as it takes to land `ty` high)
    const disc = JUMP * JUMP - 2 * GRAVITY * (ty - y), T = disc > 0 ? (JUMP + Math.sqrt(disc)) / GRAVITY : AIR;
    for (let k = 1, n = 7; k <= n; k++) { const s = (T * k) / n; pts.push([x + ((tx - x) * k) / n, k === n ? ty : y + JUMP * s - 0.5 * GRAVITY * s * s, z + ((tz - z) * k) / n, t + s, k === n ? ANIM.run : ANIM.jump]); }
    t += T; x = tx; y = ty; z = tz;
  };
  for (let k = 0; k <= top && k < course.length; k++) {
    const st = course[k], dx = st.x - x, dz = st.z - z, d = Math.hypot(dx, dz) || 1, edge = Math.min(d - 0.2, (st.beam ? 0.6 : st.r) * 0.55);
    if (st.y - y > JUMP * JUMP / (2 * GRAVITY) - 0.03) break; // (out of reach from here)
    hopTo(st.x - (dx / d) * edge, st.y, st.z - (dz / d) * edge);
    // a few steps on the stone towards the next, and a moment to judge the jump — longer as it gets harder
    const nx = course[k + 1];
    if (nx) { const ex = nx.x - st.x, ez = nx.z - st.z, el = Math.hypot(ex, ez) || 1, run = (st.beam ? 0.6 : st.r) * 0.5; const wx = st.x + (ex / el) * run, wz = st.z + (ez / el) * run; t += Math.hypot(wx - x, wz - z) / WALK; x = wx; z = wz; pts.push([x, y, z, t, ANIM.walk]); }
    t += 0.15 + r() * r() * (1.2 + k * 0.08);
    pts.push([x, y, z, t, ANIM.idle]);
  }
  // …and the jump that falls short: down to the lawn
  const ground = col.groundAt(x + 1.2, z + 1.2, world.games.start.y + 1.5), fall = Math.sqrt((2 * Math.max(0.2, y - ground + 0.6)) / GRAVITY) + 0.35;
  for (let k = 1, n = 8; k <= n; k++) { const s = (fall * k) / n, up = y + 2.2 * s - 0.5 * GRAVITY * s * s; pts.push([x + (1.4 * k) / n, k === n ? ground : Math.max(ground, up), z + (1.4 * k) / n, t + s, k === n ? ANIM.idle : ANIM.jump]); }
  t += fall;
  pts.push([x + 1.4, ground, z + 1.4, t + 1.6 + r() * 2, ANIM.idle]);
  const leg = track(pts);
  leg.emotes = [[t + 0.5, emoteIndex(pick(r, ['no', 'rage', 'no', 'thumbsup']))]];
  return pts.length > 12 ? leg : null;
}

/** Up the stair of the tower to one of its boards — the lowest, more often than not —, out along it, off its end into the pool, and out of the water. */
function diveLegs(world, nav, r, at, who) {
  const games = world.games, tw = games.tower, col = world.collision, boards = games.dive.boards, pool = games.dive.pool, legs = [];
  // (the lowest board, three times in four; the middle one otherwise — the top one is for visitors)
  const board = boards[r() < 0.75 || boards.length < 2 ? 0 : 1];
  const [r0, r1] = tw.stair, rad = (r0 + r1) / 2 + 0.25;
  const uOf = (x, z) => { const u = (Math.atan2(x - tw.x, z - tw.z) - tw.face + tw.land / 2) % TAU; return u < 0 ? u + TAU : u; };
  const pt = (u, rr) => [tw.x + Math.sin(tw.face + u - tw.land / 2) * rr, tw.z + Math.cos(tw.face + u - tw.land / 2) * rr];
  // in by the door, round and round up the stair to the height of the board, and out along its plank
  const ub = uOf(board.x, board.z), turns = Math.max(0, Math.round((board.y - tw.base - (ub < tw.land ? 0 : (tw.pitch * (ub - tw.land)) / (TAU - tw.land))) / tw.pitch));
  const pts = [pt(tw.land / 2, tw.r + 0.6), pt(tw.land / 2, rad)];
  for (let u = tw.land / 2 + 0.2; u < turns * TAU + ub - 0.05; u += 0.2) pts.push(pt(u % TAU, rad));
  pts.push(pt(ub, rad), pt(ub, Math.hypot(board.x - tw.x, board.z - tw.z) - 0.4));
  const up = layWay(world, [[at.x, at.z], ...pts], at.y, { nav, pace: r() < 0.6 ? RUN : WALK, seed: who.seed });
  if (!up || Math.abs(up.y[up.n - 1] - board.y) > 1.2) return null;
  legs.push(up);
  const tip = endOf(up);
  // a moment at the end of the plank (it is high), then off: head first, as a swan, into the ring of floats
  legs.push(stay(tip.x, tip.y, tip.z, Math.atan2(pool.x - tip.x, pool.z - tip.z), 1.5 + r() * r() * 9, ANIM.idle, r() < 0.4 ? [[0.8, emoteIndex('wave')]] : null));
  const drop = tip.y - pool.y, v0 = 3.2, T = (v0 + Math.sqrt(v0 * v0 + 2 * GRAVITY * drop)) / GRAVITY, arc = [];
  for (let k = 0, n = 14; k <= n; k++) { const s = (T * k) / n; arc.push([tip.x + ((pool.x - tip.x) * k) / n, Math.max(pool.y - 1.05, tip.y + v0 * s - 0.5 * GRAVITY * s * s), tip.z + ((pool.z - tip.z) * k) / n, s, k < 2 ? ANIM.jump : ANIM.dive]); }
  // (under for a moment, as deep as the dive carries, and up again)
  arc.push([pool.x, pool.y - 2.6, pool.z, T + 0.45, ANIM.dive], [pool.x, pool.y - 1.05, pool.z, T + 1.5, ANIM.swim]);
  legs.push(track(arc));
  // …and out of the pool by the nearest bank
  const bank = nav.nearest(pool.x, pool.z, 18);
  if (bank < 0) return null;
  const out = layWay(world, [[pool.x, pool.z], [nav.px[bank], nav.pz[bank]]], pool.y - 1.05, { nav, pace: WALK, seed: who.seed });
  if (!out) return null;
  legs.push(out);
  return { legs, at: { ...endOf(out), cell: bank } };
}

/** Where a leg has its robot `t` seconds after its start: fills `o` { x, y, z, yaw, anim, speed, flags? }. */
function poseOf(world, leg, t, o) {
  if (leg.kind === 'way') {
    let lo = 0, hi = leg.n - 1;
    while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (leg.at[mid] <= t) lo = mid; else hi = mid; }
    const span = leg.at[hi] - leg.at[lo], f = span > 0 ? Math.min(1, Math.max(0, (t - leg.at[lo]) / span)) : 0;
    o.x = leg.x[lo] + (leg.x[hi] - leg.x[lo]) * f; o.y = leg.y[lo] + (leg.y[hi] - leg.y[lo]) * f; o.z = leg.z[lo] + (leg.z[hi] - leg.z[lo]) * f;
    o.yaw = leg.yaw[lo] + wrap(leg.yaw[hi] - leg.yaw[lo]) * f;
    o.anim = leg.mode[lo] === ANIM.swim && leg.mode[hi] !== ANIM.dive ? ANIM.swim : leg.mode[hi]; // (out of the water: afloat until the feet touch)
    o.speed = span > 0 ? Math.hypot(leg.x[hi] - leg.x[lo], leg.z[hi] - leg.z[lo]) / span : 0;
    // (stopped on its way: it stands and looks about; in the water it treads it)
    if (o.speed < 0.3 && (o.anim === ANIM.walk || o.anim === ANIM.run)) { o.anim = ANIM.idle; o.yaw += 0.7 * Math.sin((t - leg.at[lo]) * 1.3); }
    for (const h of leg.hops) if (t >= h && t < h + AIR) { const s = t - h; o.y += JUMP * s - 0.5 * GRAVITY * s * s; o.anim = ANIM.jump; break; }
  } else if (leg.kind === 'stay' && leg.shy) {
    // (a visitor is on that seat: it stands where it came to, and looks at something else)
    o.x = leg.back.x; o.y = leg.back.y; o.z = leg.back.z; o.anim = ANIM.idle; o.speed = 0;
    o.yaw = Math.atan2(leg.x - leg.back.x, leg.z - leg.back.z) + 2.2 + 0.6 * Math.sin(t * 0.31 + leg.x);
  } else if (leg.kind === 'stay') {
    o.x = leg.x; o.y = leg.y; o.z = leg.z; o.anim = leg.anim; o.speed = 0;
    o.yaw = leg.yaw + (leg.turn ? leg.turn * Math.sin(t * 0.37 + leg.x) * Math.sin(t * 0.11 + leg.z) : 0); // (it looks about)
  } else if (leg.kind === 'fly') {
    // in the little theatre: up with every beat of its wings, down between two — and down for good at the end
    const end = leg.T - t;
    if (end < 0.9) { o.x = leg.back.x; o.y = leg.back.y; o.z = leg.back.z; o.yaw = leg.yaw; o.anim = ANIM.idle; o.speed = 0; }
    else { o.x = leg.x; o.z = leg.z; o.yaw = leg.yaw; o.anim = ANIM.swim; o.speed = 3; o.y = leg.y + 1.5 + 0.9 * Math.sin(t * leg.beat) * Math.sin(t * 0.7 + 1) + 0.35 * Math.abs(Math.sin(t * leg.beat * 2.3)) + Math.min(0, end - 2.2) * 0.9; }
  } else if (leg.kind === 'wheel') {
    const seats = world.pier?.rideSeats;
    // (on the planks until its car is there, in it for a whole turn, and on the planks again: the car is back
    // where it was boarded)
    if (seats?.length && leg.car >= 0 && t >= leg.from && t < leg.from + leg.ride) { const s = seats[(leg.car * 2 + leg.seat) % seats.length]; s.at(o); o.anim = ANIM.sit; o.speed = 0; }
    else { o.x = leg.x; o.y = leg.y; o.z = leg.z; o.yaw = leg.yaw; o.anim = ANIM.idle; o.speed = 0; }
  } else if (leg.kind === 'quad') {
    const race = world.games.race, s = leg.s0 + leg.speed * t, p = race.at(s), side = race.lineAt(s);
    const x = p.x + p.nx * side, z = p.z + p.nz * side, ramp = race.rampAt?.(x, z);
    let y = Math.max(world.collision.groundAt(x, z, p.y + 1.5), ramp ?? -1e9);
    // (off the end of the ramp: through the air, as fast as it was climbing, until the track is under it again)
    const rp = race.ramp;
    if (rp && ramp == null) {
      const u = (x - rp.ax) * rp.tx + (z - rp.az) * rp.tz - 7, v = Math.abs((x - rp.ax) * rp.tz - (z - rp.az) * rp.tx);
      if (u > 0 && u < 26 && v < 4) { const dt = u / leg.speed, fly = rp.y1 + leg.speed * ((rp.y1 - rp.y0) / 7) * dt - 12 * dt * dt; if (fly > y) y = fly; }
    }
    const q = race.at(s + 2.5), side2 = race.lineAt(s + 2.5);
    o.x = x; o.y = y; o.z = z; o.yaw = Math.atan2(q.x + q.nx * side2 - x, q.z + q.nz * side2 - z); o.anim = ANIM.sit; o.speed = leg.speed; o.flags = leg.flags;
  }
}

/**
 * The share of them a device draws: all of them where the game is drawn in full, three in four on the Balanced
 * quality, half on Light, two in five on a telephone — and a third at the most once the page has shed all the detail
 * it could and still struggles (`weak`). The others are in the room all the same — counted, listed — but neither
 * worked out nor drawn there: each robot has a rank of its own (`who.rank`), so what a telephone draws is among what
 * a computer draws, at the same places.
 */
export function shareFor(engine, weak = false) {
  const tier = engine?.tier;
  if (!tier) return 1;
  const share = tier.phone ? 0.4 : tier.quality === 0 ? 0.5 : tier.quality === 1 ? 0.75 : 1;
  return weak ? Math.min(share, 0.34) : share;
}

export class Regulars {
  /**
   * @param {{ world: object, presence: import('./Presence.js').Presence, clock: () => number }} o
   * `clock`: the time everybody shares (ms). Nothing happens until set(true).
   */
  constructor({ world, presence, clock = () => Date.now(), settled = () => true }) {
    this.world = world;
    this.presence = presence;
    this.clock = clock;
    this.settled = settled; // () => is the world all there for now? (false while an extra is being fetched and built: the map waits for it)
    this._file = undefined; // what the map made ahead of time says (loadNav): undefined until asked for, null when there is none to use
    this._again = null; // the map being made again, when the world has changed since the one in use
    this.on = false;
    this.slots = makeSlots(); // the places of a room (net/RegularCast.js): who has each changes with every visit
    this.crowd = crowdOf(this.slots);
    this.range = { least: LEAST, most: MOST }; // how many of them at the quietest hour, at the busiest: the owner's (tune())
    this.people = new Map(); // `${place}:${visit}` → who has it: the place and the person in one ({ i, id, seed, …, name, likes, … })
    this.nav = null; this.places = null;
    this.chapters = new Map(); // `${i}:${visit}:${chapter}` → its chapter (null: none could be made), or the work in hand
    this.anchors = new Map();
    this.jobs = []; // the chapters being worked out: [key, generator]
    this.made = this.lost = 0; // how many were worked out — and how many of them found no way to where they should end
    this.lostWays = []; // (…from where to where, for who looks into it)
    this.here = new Map(); // id → { who, peer, visit, last, leg, bouquet, drawn, at }
    this.most = null; // the share of them this page draws (0…1), when a tool says so; null: as the device can (shareFor)
    this._weak = false; this._low = 0; // (the page has struggled, with nothing left to shed, for long enough: fewer are drawn from then on)
    this._pose = { x: 0, y: 0, z: 0, yaw: 0, anim: 0, speed: 0, flags: undefined };
    this._next = 0;
    // (following a visitor to a game — see _leads)
    this.follows = false; // the owner's switch
    this.self = null; // () => what the visitor whose page this is is at: 'quad', 'booth', 'wheel', 'wing', 'climb' — or null (the page says)
    this.doing = new Map(); // a visitor's id (0: this page's) → { kind, since, last, asked }
    this.followed = new Map(); // …→ when it was last followed (s)
    this.known = new Map(); // …→ since when this page has had it in sight (s)
    this.led = 0; // how many times one of them set off after a visitor
    this.often = FOLLOWS; // in a hundred: how often a visitor who goes to a game is followed there (a tool may say otherwise)
    this._serial = 0;
  }

  /** The owner's switch: on, they come (to a common room); off, they are gone at once. */
  set(on) {
    this.on = !!on;
    if (!this.on) this._dismiss();
  }
  /** The owner's two numbers (the page /admin): how many of them at the quietest hour, how many at the busiest. */
  tune(least, most) { this.range = cleanRange(least, most); }
  /** How many of them the hour asks for now (before the visitors are taken off it). */
  get wanted() { return wanted(this.clock() / 1000, this.range.least, this.range.most); }
  /** Who has the place `slot` for its visit `visit`: the place and the person in one — what the ways are planned with. */
  _who(slot, visit) {
    const key = `${slot.i}:${visit}`;
    let who = this.people.get(key);
    if (!who) {
      if (this.people.size > 900) for (const k of [...this.people.keys()].slice(0, 400)) this.people.delete(k);
      this.people.set(key, (who = { ...slot, ...personOf(slot, visit), visit }));
    }
    return who;
  }
  /** Those who are in the room now, as tools ask: [{ i, id, name, guest, color, kit, look, likes, visit, … }]. */
  get cast() { return [...this.here.values()].map((it) => it.who); }

  /** How many of them are in the room now — drawn by this page or not. */
  get count() { return this.here.size; }
  /** …and how many of those this page draws (all of them, on a device that can: see shareFor). */
  get drawn() { let n = 0; for (const it of this.here.values()) if (it.drawn) n++; return n; }
  /** The share of them this page draws (0…1). */
  get share() { return this.most ?? shareFor(this.world.engine, this._weak); }
  /** What the world offers them (how many of each), once it has been looked at. */
  get offers() { const p = this.places; return p ? { rest: p.rest.length, view: p.view.cells.length, swim: p.swim.cells.length, booth: p.booth.length, wheel: p.wheel.length, quad: p.quad.length, wing: p.wing.length, climb: p.climb.length, dive: p.dive.length, visit: p.visit.map((v) => v.name) } : null; }

  _dismiss() {
    this.presence.together(() => { for (const id of [...this.here.keys()]) this.presence.disown(id); });
    this.here.clear();
  }

  /** The chapter `c` of that visit: what it holds once worked out, null when it cannot be, undefined while it is being (asked for, if it was not). */
  _chapter(who, visit, c) {
    const key = `${who.i}:${visit}:${c}`;
    if (!this.chapters.has(key)) {
      if (this.chapters.size > 700) for (const k of [...this.chapters.keys()].slice(0, 300)) if (this.chapters.get(k) !== undefined) this.chapters.delete(k);
      this.chapters.set(key, undefined);
      // (those whose chapter begins near the visitor first: they are the ones the visitor will see come)
      const from = anchorOf(this.nav, this.places, who, visit, c, this.anchors), me = this.world.playerPos, d = me && from.cell >= 0 ? Math.hypot(from.x - me.x, from.z - me.z) : 0;
      this.jobs.push([key, planChapter(this.world, this.nav, this.places, who, visit, c, this.anchors), d]);
      if (this.jobs.length > 2) { const first = this.jobs.shift(); this.jobs.sort((a, b) => a[2] - b[2]); this.jobs.unshift(first); } // (the one in hand stays in hand)
    }
    return this.chapters.get(key);
  }

  /** A few milliseconds of what there is to work out: the map of the world first, then the chapters asked for. */
  _work(ms) {
    const t0 = performance.now();
    if (!this._map(ms)) return;
    while (this.jobs.length && performance.now() - t0 < ms) {
      const [key, job] = this.jobs[0];
      let step;
      try { step = job.next(); } catch (err) { console.error('[regulars]', err); step = { done: true, value: null }; }
      if (step.done) { this.chapters.set(key, step.value || null); this.jobs.shift(); this.made++; if (!step.value || step.value.lost) { this.lost++; if (this.lostWays.length < 40) this.lostWays.push(step.value?.lost || key); } }
    }
  }

  /**
   * The map of the world, a little at a time: read from the file made ahead of time where there is one of this world
   * (asked for once: five seconds are waited for it at the most), worked out otherwise — and made again when the
   * world has changed since (an extra built, the wall of the companions shown or taken away: Collision.changes), the
   * one in use serving meanwhile. Nothing is begun while the world is still being added to (`settled`). True when
   * there is a map to work with and nothing else to do about it.
   */
  _map(ms) {
    const col = this.world.collision, now = performance.now();
    if (!this.nav) {
      // (the file is asked for at once; it comes while the world settles)
      if (this._file === undefined) {
        this._file = null; this._got = !col.sealed;
        if (col.sealed) loadNav(navUrl(), Nav.shape(this.world), col.sealed.mark).then((file) => { this._file = file; this._got = true; }, () => { this._got = true; });
      }
      // (the world is still being added to — an extra is on its way —: waited for, twenty seconds at the most; then
      // the file, eight more at the most)
      if (!this.settled() && now - (this._since ||= now) < 20000) return false;
      if (!this._got && now - (this._asked ||= now) < 8000) return false;
      this.nav = new Nav(this.world, this._file);
    }
    if (!this.nav.ready) { if (this.nav.work(ms)) this.places = findPlaces(this.world, this.nav); return false; }
    if (this._again) {
      if (this._again.work(ms)) { this.nav = this._again; this._again = null; this.places = findPlaces(this.world, this.nav); }
      return false;
    }
    // (has the world changed? Looked at once a second; the change must have stopped — the same twice — before a map is made of it)
    if (now - (this._looked || 0) > 1000 && col.changes) {
      this._looked = now;
      const stamp = col.changes()?.stamp ?? '';
      if (stamp !== this.nav.stamp && stamp === this._stamp && this.settled()) this._again = new Nav(this.world, this._file);
      this._stamp = stamp;
    }
    return true;
  }

  /**
   * Every frame: who of them is there is brought, who is not is let go — and a little of what is to be worked out is.
   * Who is there is known from the clock alone: they are all in the room at once — counted, listed — as soon as it is
   * entered, or the tab looked at again; each is drawn once its way is worked out (the nearest first), a moment later.
   */
  update() {
    const p = this.presence;
    // only where everybody may come: a common room, on line — not a room a player made, one by address, a private village
    if (!this.on || !p || p.mode !== 'online' || !commonIndex(p.room)) { if (this.here.size) this._dismiss(); return; }
    // (a share of the time the page has: an eighth of it while they are still to come — the map of the world, the
    // first chapters: it was over a fifth, and a page felt it —, a twelfth after; never much at once, however slowly
    // the page draws)
    const now = performance.now(), frame = Math.min(250, now - (this._frame || now));
    this._frame = now;
    this._work(Math.max(2, Math.min(40, frame * (this.jobs.length > 4 || !this.places ? 0.12 : 0.08))));
    // (a page that has shed all the detail it could — Engine._adapt — and has stayed there for twenty seconds draws
    // fewer of them from then on: those it no longer draws go at the end of what they were doing)
    const e = this.world.engine;
    if (!this._weak && e && e.adaptive && e.tier && e.scale <= e.tier.minScale + 0.01 && e.detail <= 0.5) { if ((this._low += frame) > 20000) this._weak = true; } else this._low = 0;
    const t = this.clock() / 1000;
    if (t < this._next && t > this._next - 1) return;
    this._next = t + 0.25;
    // (the room was left, or the relay lost: the presence layer has let everybody go — so have we)
    for (const [id, it] of this.here) if (p.peers.get(id) !== it.peer) this.here.delete(id);
    // who is there: whoever has a place whose visit the hour lets in — few at night, many of an evening, between the
    // owner's two numbers (net/RegularCast.js: isThere) —, and one fewer for every visitor in the room
    const share = this.share, how = { least: this.range.least, most: this.range.most, crowd: this.crowd, humans: p.humans };
    // (they come and go together: the head count is told once)
    p.together(() => {
      for (const slot of this.slots) {
        const v = visitOf(slot, t);
        let it = this.here.get(slot.id);
        const stays = !!v && isThere(slot, v, t, how);
        if (it && (!stays || it.visit !== v.visit)) { p.disown(slot.id); this.here.delete(slot.id); it = null; }
        if (!stays) continue;
        const who = this._who(slot, v.visit);
        if (!it) {
          // in the room at once — as a visitor whose whereabouts the page has not been told yet: neither drawn nor on the maps
          const peer = { id: who.id, name: who.name, color: who.color, kit: who.kit, admin: false, regular: true, x: 0, y: 0, z: 0, yaw: 0, anim: 0, flags: 0, speed: 0, visible: false, far: false };
          const item = (it = { who, slot, peer, visit: v.visit, last: -1, leg: null, bouquet: 0, drawn: false, at: -1e9 });
          this.here.set(who.id, item);
          p.adopt(peer, () => this._place(item, this.clock() / 1000));
        }
        it.drawn = share >= 1 || who.rank < share;
        if (!it.drawn || !this.places) continue;
        // (its chapter is asked for — and the next one a little before it is needed; not while it follows somebody:
        // that errand is its chapter, until the turn where its own round takes up again)
        const c = Math.floor(v.since / CHAPTER), L = it.lead, own = !L || L.visit !== v.visit ? c : Math.max(c, L.c + L.span);
        if (own === c) this._chapter(who, v.visit, c);
        if (own > c ? v.since > own * CHAPTER - 45 : v.since - c * CHAPTER > CHAPTER - 45) this._chapter(who, v.visit, own > c ? own : c + 1);
      }
    });
    this._leads(t);
  }

  // ---- now and then one of them follows a visitor to a game (the owner's switch `regularsFollow`) --------------------
  // A visitor goes to race the quads, steps up to a booth, boards the wheel, flies in the theatre, takes the stones
  // of the climb: one of them who was near — one, never a band: a visitor is followed by one at a time, seldom, and
  // the page never has more than two on such an errand — leaves what it was doing, runs there, and plays too (the
  // three laps of a race, a game at the same counter…), then goes back to its own round. It is planned as a chapter
  // of its own (planChapter: `lead`), taken up three seconds on from where the robot then stands: nobody is thrown
  // anywhere. Each page sees for itself what a visitor does, so two pages may not agree to the second — a robot
  // sets off a moment later on one of them, or another one does. What can be the same is: whether that visitor is
  // followed this time (drawn from the visitor's number in the room and the time), and what the one who goes does
  // there.

  /** The owner's switch: on, one of them may follow a visitor to a game; off, each keeps to its own round. */
  follow(on) { this.follows = !!on; if (!this.follows) { this.doing.clear(); this.known.clear(); } }

  /**
   * What a visitor is at, of the things the regulars do too — { kind, place } or null. `p`: where it is and how it
   * holds itself ({ x, y, z, anim, flags, speed }: a peer as the relay tells of it). A quad near the track is a race;
   * standing at a counter is a game of that booth; seated high over the pier is a turn of the wheel; afloat over the
   * stage is a flight.
   */
  _atWhat(p) {
    const P = this.places, near = (list, r) => { let best = null, d = r * r; for (const q of list) { const e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (e < d) { d = e; best = q; } } return best; };
    if (p.flags & QUAD_FLAG) { const q = near(P.quad, 170); return q ? { kind: 'quad', place: q } : null; }
    if (p.anim === ANIM.swim) { const q = near(P.wing, 14), wing = this.world.games?.wing; return q && wing && p.y > wing.y0 + 0.4 ? { kind: 'wing', place: q } : null; }
    if (p.anim === ANIM.sit) { const q = near(P.wheel, 34); return q && p.y > this.nav.hgt[q.cell] + 3 ? { kind: 'wheel', place: q } : null; }
    if (p.speed < 0.4 && p.anim === ANIM.idle) { const q = near(P.booth, 2.4); return q ? { kind: 'booth', place: q } : null; }
    return null;
  }

  /**
   * Looked at four times a second: what each visitor is at — the one whose page this is says so itself (`self`: the
   * page knows its own games), the others are read from how they stand. Somebody who has been at a game for a
   * moment, and was seen to begin, may be followed: once, by the one of them who stood nearest.
   */
  _leads(t) {
    if (!this.follows || !this.places) return;
    const seen = new Set(), look = (id, what, x, z) => {
      if (!what) return;
      seen.add(id);
      let d = this.doing.get(id);
      if (!d || d.kind !== what.kind) this.doing.set(id, (d = { kind: what.kind, since: t, asked: false }));
      d.last = t;
      // (at it for a moment — not somebody who walked past a counter —, and seen to begin: a page that has just come
      // in follows nobody who was at it already)
      if (d.asked || t - d.since < 1.5) return;
      d.asked = true;
      if (d.since - (this.known.get(id) ?? t) < 6 || (this.followed.get(id) || -1e9) > t - 480) return;
      // (the same draw in every page: by the visitor's number in the room — this page's own too, not its "0")
      if (hash(0xf0110, id || this.presence.id || 0, Math.floor(t / 600), what.kind.length) % 100 >= this.often) return;
      if ([...this.here.values()].filter((it) => it.lead || it.asked).length >= 2) return;
      this._send(what, x, z, t, id);
    };
    const me = this.world.playerPos, mine = this.self?.();
    // (who has been in sight for a while: only they can be seen to begin something)
    if (this.known.size > 600) this.known.clear();
    if (!this.known.has(0)) this.known.set(0, t);
    for (const p of this.presence.peers.values()) if (!p.regular && !this.known.has(p.id)) this.known.set(p.id, t);
    if (me && mine) { const list = this.places[mine] || []; let best = null, far = 1e9; for (const q of list) { const e = Math.hypot(q.x - me.x, q.z - me.z); if (e < far) { far = e; best = q; } } if (best && far < 220) look(0, { kind: mine, place: best }, me.x, me.z); }
    for (const p of this.presence.peers.values()) if (!p.regular && p.visible !== false) look(p.id, this._atWhat(p), p.x, p.z);
    // (no longer at it: forgotten a few seconds later — so that a pause is not a new beginning)
    for (const [id, d] of this.doing) if (!seen.has(id) && t - d.last > 6) this.doing.delete(id);
  }

  /**
   * One of them is sent after the visitor at (x, z): the nearest who walks or stands within sight of the visitor —
   * and who can: the nearest of all may be about to leave, or to sit down; the next one goes then.
   */
  _send(what, x, z, t, id) {
    const near = [];
    for (const it of this.here.values()) {
      const p = it.peer, l = it.leg;
      if (!it.drawn || !p.visible || it.lead || it.asked || !l || (l.kind !== 'way' && l.kind !== 'stay') || (l.kind === 'stay' && l.back)) continue;
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < 150 * 150) near.push([d, it]);
    }
    near.sort((a, b) => a[0] - b[0]);
    for (const [, item] of near) {
      const v = visitOf(item.slot, t);
      if (!v) continue;
      const c = Math.floor(v.since / CHAPTER), u = v.since - c * CHAPTER + LAG, chapter = this._chapter(item.who, v.visit, c);
      // (taken up where it will stand in three seconds, on a leg it walks or stands on — and with time left in its visit)
      if (!chapter || u > CHAPTER - 8 || v.since + 2 * CHAPTER > item.slot.period * item.slot.duty) continue;
      const leg = chapter.legs.find((l) => u < l.t0 + l.T), o = this._pose;
      if (!leg || (leg.kind !== 'way' && leg.kind !== 'stay') || leg.back) continue;
      poseOf(this.world, leg, Math.max(0, u - leg.t0), o);
      const cell = this.nav.nearest(o.x, o.z, 5);
      if (cell < 0) continue;
      const span = CHAPTER - u > 170 ? 1 : 2, key = `lead:${item.who.i}:${v.visit}:${++this._serial}`;
      // (`n`: what the errand is drawn from — the visitor and the ten minutes, so that two pages that send the same
      // one after the same visitor have it do the same there, and after)
      const lead = { kind: what.kind, place: what.place, from: { x: o.x, y: o.y, z: o.z, cell }, t0: u, n: hash(0xf012, id || this.presence.id || 0, Math.floor(t / 600)) };
      this.chapters.set(key, undefined);
      this.jobs.splice(Math.min(1, this.jobs.length), 0, [key, planChapter(this.world, this.nav, this.places, item.who, v.visit, c, this.anchors, lead, span), 0]); // (next in hand: it is wanted in three seconds)
      item.asked = { key, c, span, t0: u, visit: v.visit, by: t + LAG };
      this.followed.set(id, t);
      return;
    }
  }

  /** The chapter a regular is on at the time `t`, `u` seconds into it: its own, or the one it follows a visitor by. */
  _on(item, v) {
    const c = Math.floor(v.since / CHAPTER), A = item.asked, t = v.since;
    if (A) {
      // (the errand asked for: taken up at its moment if it was worked out in time — given up otherwise)
      const got = this.chapters.get(A.key);
      if (got !== undefined || t > A.c * CHAPTER + A.t0 + 1 || A.visit !== v.visit) {
        this.chapters.delete(A.key);
        item.asked = null;
        if (got && A.visit === v.visit && t <= A.c * CHAPTER + A.t0) { item.lead = { ...A, chapter: got }; this.led++; }
      }
    }
    const L = item.lead;
    if (L && (L.visit !== v.visit || c >= L.c + L.span)) item.lead = null;
    else if (L && t >= L.c * CHAPTER + L.t0) return { chapter: L.chapter, u: t - L.c * CHAPTER };
    return { chapter: item.drawn && this.places ? this._chapter(item.who, v.visit, c) : null, u: t - c * CHAPTER };
  }

  /** Puts a regular where it is on its way at the time `t` (s) — and has it make the gestures it passed since the last frame. */
  _place(item, t) {
    const { peer } = item, v = visitOf(item.slot, t), on = v ? this._on(item, v) : null, chapter = on ? on.chapter : null;
    if (!chapter) {
      // Not worked out yet: it stays where it is for a moment — the next chapter is a little late — but does not
      // stand there frozen: after that, as for one this page does not draw or whose way cannot be found, it is in
      // the room without being shown (when the tab is looked at again after a while, they come back one after the
      // other, where they are by then, instead of being thrown there).
      if (peer.visible && (chapter === null || t - item.at > 2.5 || t < item.at)) { peer.visible = false; item.leg = null; }
      return;
    }
    const u = on.u, legs = chapter.legs;
    let leg = legs[legs.length - 1];
    for (const l of legs) if (u < l.t0 + l.T) { leg = l; break; }
    const tl = Math.min(leg.T, Math.max(0, u - leg.t0)), o = this._pose;
    if (leg !== item.leg) {
      item.leg = leg; item.last = tl;
      if (leg.kind === 'wheel') this._board(item, leg, tl);
      // (a seat a visitor is on is the visitor's: the regular stands by)
      else if (leg.kind === 'stay' && leg.back) leg.shy = this._visitorAt(leg.x, leg.y, leg.z, 0.9);
    }
    o.flags = undefined;
    poseOf(this.world, leg, tl, o);
    peer.x = o.x; peer.y = o.y; peer.z = o.z; peer.yaw = o.yaw; peer.anim = o.anim; peer.speed = o.speed;
    peer.flags = (o.flags ?? leg.flags ?? chapter.flags) | (item.bouquet > t ? 32 : 0); // (32: a bouquet in hand — see given())
    if (leg.emotes) for (const [at, emote] of leg.emotes) if (at > item.last && at <= tl && emote >= 0) this.presence.gesture(peer.id, emote);
    item.last = tl; item.at = t;
    peer.visible = true;
  }

  /**
   * The wheel: which car a regular who has come to the planks gets into, which of its two seats, and when — the
   * first car to pass (by the clock of this page, which the wheel itself follows) with a seat nobody is in, neither
   * another regular nor a visitor. None free among those that pass while it waits: it stays on the planks and looks.
   */
  _board(item, leg, tl) {
    const seats = this.world.pier?.rideSeats, n = seats ? seats.length >> 1 : 0, o = this._pose;
    leg.car = -1; leg.from = 0; leg.on = 0;
    if (!n) return;
    const began = Date.now() / 1000 - tl, gap = TAU / n / 0.055; // (s between two cars)
    const q = ((((1.5 * Math.PI - began * 0.055) % TAU) + TAU) % TAU) / (TAU / n), first = Math.floor(q), wait = (q - first) * gap;
    for (let j = 0; wait + j * gap + leg.ride <= leg.T; j++) {
      const car = (((first - j) % n) + n) % n, on = began + wait + j * gap;
      for (const side of [leg.side, 1 - leg.side]) {
        let free = true;
        for (const it of this.here.values()) { const l = it.leg; if (it !== item && l && l.kind === 'wheel' && l.car === car && l.seat === side && Math.abs(l.on - on) < leg.ride * 0.5) { free = false; break; } }
        if (free) { seats[car * 2 + side].at(o); free = !this._visitorAt(o.x, o.y, o.z, 1.4); }
        if (free) { leg.car = car; leg.seat = side; leg.from = wait + j * gap; leg.on = on; return; }
      }
    }
  }

  /** Is a visitor within `r` metres of (x, y, z)? (The one whose page this is, and those the relay tells of.) */
  _visitorAt(x, y, z, r) {
    const me = this.world.playerPos;
    if (me && (me.x - x) ** 2 + (me.y - y) ** 2 + (me.z - z) ** 2 < r * r) return true;
    for (const p of this.presence.peers.values()) if (!p.regular && (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2 < r * r) return true;
    return false;
  }

  /** A bouquet was held out to one of them: it takes it, says thanks, and keeps it for a few minutes. */
  given(id) {
    const item = this.here.get(id);
    if (!item) return;
    item.bouquet = this.clock() / 1000 + 240;
    setTimeout(() => { if (this.here.has(id)) this.presence.gesture(id, emoteIndex('thumbsup')); }, 700);
  }

  /** Whoever draws their names is asked to draw them again (the administrator's badge on them comes or goes). */
  retag() { for (const id of this.here.keys()) this.presence.touch(id); }

  /** Somebody waves near them: those within a few steps who stand or sit wave back, a moment later. */
  greeted(x, y, z) {
    for (const { peer } of this.here.values()) {
      if (!peer.visible || (peer.x - x) ** 2 + (peer.z - z) ** 2 > 49 || Math.abs(peer.y - y) > 3 || peer.anim === ANIM.swim || peer.speed > 0.5) continue;
      setTimeout(() => { if (this.here.has(peer.id)) this.presence.gesture(peer.id, emoteIndex('wave')); }, 500 + (peer.id % 7) * 130);
    }
  }
}
