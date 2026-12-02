// The regulars: robots the fair runs itself, so that nobody arrives in an empty valley. About thirty of them walk
// the paths, sit on the benches, lie on the towels of the beach, swim, ride the big wheel, race quads round the
// fields and try the booths of the pier — none of them well enough to be on a board: they send nothing to the
// server, post no score, say nothing in the chat, and count in none of the fair's figures (visits, clicks, the
// page of the game in figures: those are the server's, and it never hears of them).
//
// They are peers like the others for whatever draws or lists the visitors (net/RemoteAvatars.js, the maps, "Who is
// here"): each is handed to the presence layer (Presence.adopt), which asks this file where it is, every frame,
// instead of asking the relay. Nothing of them crosses the network: every page works out the same robots at the
// same places from the clock everybody shares (net/api.js: sharedNow) — who each is, when it comes and goes, where
// it walks and what it does there are drawn from numbers that depend on nothing else (a seed, the robot, the time).
// Two visitors side by side see the same regular sit on the same bench.
//
// Who sees what they are: the administrator (a badge on their names, a word in "Who is here"); nobody else is
// told in the game. The owner's switch `regulars` (src/app/config.js, the page /admin) brings them or sends them
// away at once. They only come to the common rooms — never to a room a player made, a room by address or a
// private sky village: those are for who was invited — and there are fewer of them as visitors come: the room is
// kept at about TARGET in all.
//
// What it costs: nothing on the server. In the page, a robot drawn like any visitor (the nearest fourteen in
// full, the others light, none beyond 240 m: RemoteAvatars), and a few numbers a frame for each to find where it
// is on its way. Their ways are worked out once each, a couple a frame, when they first come.
import { ANIM, packLook, emoteIndex } from '../player/Character.js';
import { packKit, PAINTS, FREE_COLORS } from '../../server/items.js';
import { commonIndex } from '../../server/rooms.js';
import { Vector3 } from 'three';
import { PROMENADE, SPAWN, pierToWorld } from '../world/layout/layout.js';

export const TARGET = 30; // how many are in a common room in all at the most, visitors included: fewer regulars as visitors come
const EBB = 8; // …and how many fewer when the valley is at its quietest: the room goes between the two as the hours go
const FIRST_ID = 9_000_001; // (the relay numbers its visitors from 1: no visitor ever has such a number)
const WALK = 4.4, RUN = 8.2, SWIM = 3.1, WADE = 2.6; // m/s, as a visitor's robot (player/PlayerController.js)
const QUAD = 11.5; // …and a quad driven without hurry (a good lap is run at 17)
const STEP = 1.5; // m between two points of a way
const WHEEL_TURN = (Math.PI * 2) / 0.055; // s: one turn of the big wheel (zones/pier/PierZone.js: SPEED)
const TAU = Math.PI * 2;

// ---- numbers drawn from a seed: the same in every page ---------------------------------------------------------
const hash = (...n) => { let h = 0x811c9dc5; for (const v of n) { h ^= v | 0; h = Math.imul(h, 0x01000193); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; } return h >>> 0; };
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (r, list) => list[Math.floor(r() * list.length) % list.length];
const between = (r, a, b) => a + (b - a) * r();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---- who they are -------------------------------------------------------------------------------------------------
// Names as visitors choose them — and, for one in four, the name the game gives who chooses none ("Visitor 47").
const NAMES = ['Nova', 'Pixel', 'Moss', 'Juno', 'Tinker', 'Bolt', 'Echo', 'Sprocket', 'Luma', 'Rusty', 'Olive', 'Kiwi', 'Dash', 'Mango', 'Pebble', 'Ziggy',
  'Sunny', 'Nori', 'Cricket', 'Fable', 'Tofu', 'Wren', 'Biscuit', 'Comet', 'Mika', 'Otto', 'Pip', 'Sable', 'Tango', 'Yuzu', 'Clover', 'Gizmo'];
const CAST = 44; // those who may come: about two in three are there at any time
// One in ten wears something that is paid for (a hat, a rare paint, a size or a colour of the Game Pass); the others
// are as a newcomer is: a free colour, nothing else.
const PAID_HATS = [1, 2, 3, 5, 6, 11, 16]; // (cap, straw hat, beanie, cowboy hat, crown, propeller cap, sombrero: player/Cosmetics.js)
const PAID_PAINTS = ['gold', 'chrome', 'galaxy', 'tiger', 'frost'].map((p) => PAINTS.indexOf(p)).filter((i) => i > 0);

/** The robot no. `i` of the cast: its name, its colours, what it wears, how it likes to spend its time. */
function castMember(i) {
  const r = rng(hash(0x5eed, i)), paid = i % 10 === 3; // (no. 3, 13, 23, 33: one in ten)
  const name = r() < 0.27 ? `Visitor ${10 + Math.floor(r() * 90)}` : `${NAMES[i % NAMES.length]}${r() < 0.22 ? String(2 + Math.floor(r() * 97)) : ''}`;
  const color = paid && r() < 0.5 ? FREE_COLORS + Math.floor(r() * 16) : Math.floor(r() * FREE_COLORS);
  const hat = paid && r() < 0.7 ? pick(r, PAID_HATS) : 0, paint = paid && (hat === 0 || r() < 0.5) && PAID_PAINTS.length ? pick(r, PAID_PAINTS) : 0;
  const size = paid && r() < 0.25 ? 1 + Math.floor(r() * 2) : 0; // (pocket, jumbo: sizes of the Game Pass)
  // what it does with its time: so many chances in ten of each (every one walks between two of them)
  const likes = [
    { rest: 4, swim: 2, wheel: 1, quad: 1, booth: 2, view: 2 },
    { rest: 2, swim: 3, wheel: 2, quad: 1, booth: 1, view: 1 },
    { rest: 2, swim: 1, wheel: 2, quad: 3, booth: 3, view: 1 },
    { rest: 3, swim: 1, wheel: 2, quad: 1, booth: 4, view: 2 },
  ][i % 4];
  return { i, id: FIRST_ID + i, name, color, kit: packKit({ paint }), look: { hat, size }, likes, runs: 0.25 + r() * 0.6, side: 0.25 + r() * 0.5, period: (46 + r() * 38) * 60, phase: r() * 7200, duty: 0.56 + r() * 0.24 };
}

// ---- where one can go: the paths of the valley, the boardwalk, the pier — tied together where they meet ----------
class Ways {
  constructor(world) {
    this.world = world;
    this.col = world.collision;
    this.data = world.data;
    this.nodes = []; // { x, z, next: [[node index, metres], …] }
    const add = (x, z) => this.nodes.push({ x, z, next: [] }) - 1;
    const link = (a, b) => { const d = Math.hypot(this.nodes[a].x - this.nodes[b].x, this.nodes[a].z - this.nodes[b].z); this.nodes[a].next.push([b, d]); this.nodes[b].next.push([a, d]); };
    const lines = [];
    const line = (pts, every = 4.5) => {
      // a line of points about `every` metres apart, each tied to the next
      const ids = [];
      let last = null;
      for (let k = 0; k < pts.length; k++) {
        const [x, z] = pts[k];
        if (last && k < pts.length - 1 && Math.hypot(x - last[0], z - last[1]) < every) continue;
        if (last) {
          const d = Math.hypot(x - last[0], z - last[1]), n = Math.max(1, Math.round(d / every));
          for (let j = 1; j < n; j++) ids.push(add(last[0] + ((x - last[0]) * j) / n, last[1] + ((z - last[1]) * j) / n));
        }
        ids.push(add(x, z));
        last = [x, z];
      }
      for (let k = 1; k < ids.length; k++) link(ids[k - 1], ids[k]);
      lines.push(ids);
      return ids;
    };
    // (the track of the quads and the path of the island are not ways to walk: one is raced on, the other has its boulder)
    for (const p of this.data.meta.paths || []) if (p.id !== 'race' && p.id !== 'island' && p.samples?.length > 1) line(p.samples.map((s) => [s[0], s[1]]));
    line(PROMENADE.points);
    // from the end of the valley path across the plaza to the foot of the pier, and along the pier as far as the wheel
    const valley = (this.data.meta.paths || []).find((p) => p.id === 'valley')?.samples.at(-1);
    line([valley ? [valley[0], valley[1]] : [-15, 5], [PROMENADE.plaza.x, PROMENADE.plaza.z], pierToWorld(2, 0)]);
    line(Array.from({ length: 19 }, (_, k) => pierToWorld(2 + k * 5, 0)));
    // …and tied where two of them come within a few steps of each other with nothing in the way
    for (let a = 0; a < lines.length; a++) {
      for (let b = a + 1; b < lines.length; b++) {
        let best = null;
        for (const i of lines[a]) for (const j of lines[b]) { const d = Math.hypot(this.nodes[i].x - this.nodes[j].x, this.nodes[i].z - this.nodes[j].z); if (d < 11 && (!best || d < best[2])) best = [i, j, d]; }
        if (best && this.clear(this.nodes[best[0]], this.nodes[best[1]])) link(best[0], best[1]);
        // (two long lines may meet twice — the boardwalk and a path at each of its ends: the far end is looked at too)
        if (best) {
          let far = null;
          for (const i of lines[a]) for (const j of lines[b]) { const d = Math.hypot(this.nodes[i].x - this.nodes[j].x, this.nodes[i].z - this.nodes[j].z); if (d < 11 && Math.hypot(this.nodes[i].x - this.nodes[best[0]].x, this.nodes[i].z - this.nodes[best[0]].z) > 60 && (!far || d < far[2])) far = [i, j, d]; }
          if (far && this.clear(this.nodes[far[0]], this.nodes[far[1]])) link(far[0], far[1]);
        }
      }
    }
    // what can be reached from where everybody arrives: the rest is left alone
    this.home = this.nearest(SPAWN.x, SPAWN.z);
    this.reach = this._from(this.home);
  }

  /** Is the ground dry, level enough and free of anything all the way from a to b ({x, z})? */
  clear(a, b, wet = false) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(d / 0.8)), p = { x: 0, z: 0 };
    let y = this.col.groundAt(a.x, a.z, this.col.spawnHeight(a.x, a.z) + 0.7);
    for (let k = 0; k <= n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n;
      if (!this.col.walkable(x, z)) return false;
      const g = this.col.groundAt(x, z, y + 0.7), water = this.data.waterAt(x, z);
      if (Math.abs(g - y) > 0.95) return false; // (a wall, a drop)
      if (!wet && water > -500 && water - this.data.heightAt(x, z) > 0.25 && g < water) return false;
      p.x = x; p.z = z; this.col.resolve(p, 0.4, g);
      if (Math.hypot(p.x - x, p.z - z) > 0.45) return false; // (something stands there)
      y = g;
    }
    return true;
  }

  nearest(x, z, max = Infinity, among = null) {
    let best = -1, bd = max * max;
    for (let i = 0; i < this.nodes.length; i++) {
      if (among && !Number.isFinite(among[i])) continue;
      const d = (this.nodes[i].x - x) ** 2 + (this.nodes[i].z - z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  /** How far every point is from the point `from` along the ways (Infinity: not reached), and by which point one comes. */
  _from(from) {
    const n = this.nodes.length, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    dist[from] = 0;
    for (;;) {
      let u = -1, best = Infinity;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0) break;
      done[u] = 1;
      for (const [v, d] of this.nodes[u].next) if (dist[u] + d < dist[v]) { dist[v] = dist[u] + d; prev[v] = u; }
    }
    dist.prev = prev;
    return dist;
  }

  /** The way from the point `a` to the point `b`: [[x, z], …] (a alone when there is none). */
  route(a, b) {
    this._dists ||= new Map([[this.home, this.reach]]);
    if (!this._dists.has(a)) { if (this._dists.size > 200) this._dists.clear(); this._dists.set(a, this._from(a)); }
    const dist = this._dists.get(a), out = [];
    if (!Number.isFinite(dist[b])) return [[this.nodes[a].x, this.nodes[a].z]];
    for (let i = b; i >= 0; i = dist.prev[i]) out.push([this.nodes[i].x, this.nodes[i].z]);
    return out.reverse();
  }
}

// ---- a way that is walked: points STEP apart, each with its height, when one is there and how one moves there ------
/**
 * Lays `pts` ([[x, z], …]) on the ground from the height `y0`: pushed out of what stands in the way, on the decks
 * and the steps as a walker is, swum where the water is deep. `pace`: m/s on dry ground. Returns the leg
 * { kind: 'way', n, x, z, y, yaw, at (s from its start), mode (ANIM), T } — or null when it cannot be walked.
 */
function layWay(world, pts, y0, pace, side = 0) {
  const col = world.collision, data = world.data, X = [], Z = [];
  for (let k = 0; k < pts.length; k++) {
    const [x, z] = pts[k];
    if (!k) { X.push(x); Z.push(z); continue; }
    const px = X.at(-1), pz = Z.at(-1), d = Math.hypot(x - px, z - pz), n = Math.max(1, Math.round(d / STEP));
    if (d < 0.05) continue; // (the same spot twice)
    for (let j = 1; j <= n; j++) { X.push(px + ((x - px) * j) / n); Z.push(pz + ((z - pz) * j) / n); }
  }
  const n = X.length;
  if (n < 2) return null;
  // (`side`: so many metres to the right of the way one goes — a walker keeps to its side, as people do: two of them
  // pass each other; nothing of it at either end, which is a spot of its own — a seat, a counter)
  if (side) {
    const ox = new Float32Array(n), oz = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz) || 1, f = side * Math.min(1, k / 4, (n - 1 - k) / 4);
      ox[k] = (-dz / l) * f; oz[k] = (dx / l) * f;
    }
    for (let k = 0; k < n; k++) { X[k] += ox[k]; Z[k] += oz[k]; }
  }
  const leg = { kind: 'way', n, x: new Float32Array(n), z: new Float32Array(n), y: new Float32Array(n), yaw: new Float32Array(n), at: new Float32Array(n), mode: new Uint8Array(n), T: 0 };
  const p = { x: 0, z: 0 };
  let y = y0;
  for (let k = 0; k < n; k++) {
    const terrain = data.heightAt(X[k], Z[k]), water = data.waterAt(X[k], Z[k]), depth = water > -500 ? water - terrain : -1;
    let g = col.groundAt(X[k], Z[k], y + 0.7);
    const swims = depth > 1.2 && g < water - 0.5;
    // (round what stands there — a swimmer too: the piles of the pier)
    p.x = X[k]; p.z = Z[k]; col.resolve(p, 0.42, swims ? water - 1.05 : g); X[k] = p.x; Z[k] = p.z;
    if (!swims) g = col.groundAt(p.x, p.z, y + 0.7);
    if (!swims && Math.abs(g - y) > 1.6 && k) return null; // (a cliff, a wall: not a way)
    y = swims ? water - 1.05 : g;
    leg.x[k] = X[k]; leg.z[k] = Z[k]; leg.y[k] = y;
    leg.mode[k] = swims ? ANIM.swim : depth > 0.35 && g < water ? 250 : 0; // (250: wading — walked, slowly)
  }
  for (let k = 0; k < n; k++) {
    const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1);
    leg.yaw[k] = Math.atan2(leg.x[b] - leg.x[a], leg.z[b] - leg.z[a]);
    if (k) {
      const d = Math.hypot(leg.x[k] - leg.x[k - 1], leg.z[k] - leg.z[k - 1]), m = leg.mode[k];
      leg.at[k] = leg.at[k - 1] + d / (m === ANIM.swim ? SWIM : m === 250 ? WADE : pace);
    }
    if (leg.mode[k] !== ANIM.swim) leg.mode[k] = leg.mode[k] === 250 ? ANIM.walk : pace > 5.6 ? ANIM.run : ANIM.walk;
  }
  leg.T = leg.at[n - 1];
  leg.pace = pace;
  return leg;
}
const endOf = (leg) => ({ x: leg.x[leg.n - 1], y: leg.y[leg.n - 1], z: leg.z[leg.n - 1] });
/** Staying somewhere for `T` seconds: standing, sitting, lying — `emotes`: [[s from its start, emote index], …]. */
const stay = (x, y, z, yaw, T, anim = ANIM.idle, emotes = null, flags = null) => ({ kind: 'stay', x, y, z, yaw, T, anim, emotes, flags });

// ---- what there is to do, found once in the world as it stands ------------------------------------------------------
function findPlaces(world, ways) {
  const col = world.collision, data = world.data, near = (x, z, max) => ways.nearest(x, z, max, ways.reach);
  const places = { rest: [], swim: [], wheel: [], quad: [], booth: [], view: [] };
  // a bench, a chair, a towel, a hammock within a few steps of a way, on the ground, with nothing in between
  for (const s of world.seats || []) {
    if (s.at || s.locked || !Number.isFinite(s.x) || !Number.isFinite(s.y)) continue;
    const e = Array.isArray(s.exit) ? s.exit : [s.x, s.z], node = near(e[0], e[1], 22); // (the towels of the beach are twenty steps from the boardwalk)
    if (node < 0 || col.caveAt(s.x, s.z, s.y) || Math.abs(col.groundAt(e[0], e[1], s.y + 1.4) - s.y) > 1.3) continue;
    if (!ways.clear(ways.nodes[node], { x: e[0], z: e[1] })) continue;
    places.rest.push({ kind: 'rest', node, seat: s, x: e[0], z: e[1] });
  }
  // the sea, off the boardwalk: straight out from it until the water is deep, then along the shore and back
  for (const i of ways.nodes.keys()) {
    const a = ways.nodes[i];
    if (!Number.isFinite(ways.reach[i]) || a.x < 10 || a.x > 60 || i % 3) continue;
    let deep = null;
    for (let d = 6; d <= 70 && !deep; d += 2) {
      const x = a.x + d, w = data.waterAt(x, a.z);
      if (!col.walkable(x, a.z)) break;
      if (w > -500 && w - data.heightAt(x, a.z) > 1.6) deep = { x: x + 7, z: a.z };
    }
    if (!deep || !ways.clear(a, deep, true)) continue;
    const wet = (x, z) => { const w = data.waterAt(x, z); return col.walkable(x, z) && w > -500 && w - data.heightAt(x, z) > 1.5; };
    const lap = [[deep.x, deep.z]];
    for (const [dx, dz] of [[6, 26], [22, 30], [30, 4], [18, -24], [4, -14], [0, 0]]) { const x = deep.x + dx, z = deep.z + dz; if (wet(x, z)) lap.push([x, z]); }
    if (lap.length >= 5) places.swim.push({ kind: 'swim', node: i, x: a.x, z: a.z, lap });
  }
  // the big wheel: from the planks under it, where its cars pass
  const pier = world.pier;
  if (pier?.rideSeats?.length && pier.wheelPivot) {
    const v = pier.wheelPivot.localToWorld(pier.wheelPivot.position.clone().set(-2.8, 0, 0)), node = near(v.x, v.z, 30);
    if (node >= 0) places.wheel.push({ kind: 'wheel', node, x: v.x, z: v.z });
  }
  // the quads: from their paddock, round the track
  const race = world.games?.race;
  if (race?.paddock && race.length > 50 && typeof race.at === 'function') {
    const node = near(race.paddock.x, race.paddock.z, 40);
    if (node >= 0 && ways.clear(ways.nodes[node], race.paddock)) places.quad.push({ kind: 'quad', node, x: race.paddock.x, z: race.paddock.z });
  }
  // the booths of the pier: at their counters
  for (const b of world.games?.booths?.list || []) {
    if (!Array.isArray(b.stand)) continue;
    const node = near(b.stand[0], b.stand[1], 24);
    if (node >= 0 && ways.clear(ways.nodes[node], { x: b.stand[0], z: b.stand[1] })) places.booth.push({ kind: 'booth', node, x: b.stand[0], z: b.stand[1], yaw: b.stand[2] });
  }
  // somewhere to stop and look: the end of a way, the plaza, the pier
  for (const i of ways.nodes.keys()) if (Number.isFinite(ways.reach[i]) && (ways.nodes[i].next.length === 1 || i % 23 === 0)) places.view.push({ kind: 'view', node: i, x: ways.nodes[i].x, z: ways.nodes[i].z });
  // How often each is chosen: the regulars are there for the visitors to meet, so what is near where visitors are —
  // where they arrive, the valley path, the plaza, the boardwalk, the pier — is chosen far more often than a bench up
  // in the hills (which still has its walker now and then).
  const heart = [[SPAWN.x, SPAWN.z], [-62, -10], [PROMENADE.plaza.x, PROMENADE.plaza.z], [22, -40], [24, 40], pierToWorld(45, 0), pierToWorld(95, 0)];
  for (const list of Object.values(places)) {
    let total = 0;
    for (const p of list) { let w = 0.05; for (const [hx, hz] of heart) w = Math.max(w, Math.exp(-(((p.x - hx) ** 2 + (p.z - hz) ** 2) / (75 * 75)))); p.w = w; total += w; }
    list.total = total;
  }
  // …and so that no two of them ever sit on the same seat, each seat has its regular: dealt round the cast from the
  // best placed down — everyone has a seat or two near where visitors are, and one or two further off.
  places.rest.sort((a, b) => b.w - a.w);
  places.rest.forEach((p, rank) => { p.owner = rank % CAST; });
  return places;
}

// ---- the time of one of them: from where everybody arrives to a first thing to do, then round a few of them --------
/**
 * What the robot `who` does during its visit no. `visit`: { intro: legs walked once from the arrival, loop: legs
 * gone round for as long as it stays, T0 (s the intro takes), T (s a round takes) }. Null when the world offers nothing.
 */
function planVisit(world, ways, places, who, visit) {
  const r = rng(hash(0xfa1, who.i, visit)), col = world.collision;
  const mine = places.rest.filter((p) => p.owner === who.i), mineTotal = mine.reduce((sum, p) => sum + p.w, 0); // (the seats that are its own)
  const kinds = Object.keys(who.likes).filter((k) => (k === 'rest' ? mine.length : places[k].length));
  if (!kinds.length) return null;
  // four to six things to do, drawn as it likes them — not twice the same one, never two of the same kind in a row
  const want = 4 + Math.floor(r() * 3), stops = [];
  for (let tries = 0; stops.length < want && tries < 60; tries++) {
    let total = 0;
    for (const k of kinds) total += who.likes[k];
    let x = r() * total, kind = kinds[0];
    for (const k of kinds) { x -= who.likes[k]; if (x <= 0) { kind = k; break; } }
    // (one of that kind, those near where visitors are far more often — a seat: one of its own: findPlaces)
    const among = kind === 'rest' ? mine : places[kind];
    let place = among[0], w = r() * (kind === 'rest' ? mineTotal : places[kind].total);
    for (const p of among) { w -= p.w; if (w <= 0) { place = p; break; } }
    if (stops.includes(place) || (stops.length && stops.at(-1).kind === kind && kinds.length > 1)) continue;
    stops.push(place);
  }
  if (stops.length < 2) return null;
  // (in an order that does not cross the valley for nothing: each time, the nearest that is left)
  const order = [stops.shift()];
  while (stops.length) { const last = order.at(-1); let b = 0; for (let k = 1; k < stops.length; k++) if (Math.hypot(stops[k].x - last.x, stops[k].z - last.z) < Math.hypot(stops[b].x - last.x, stops[b].z - last.z)) b = k; order.push(stops.splice(b, 1)[0]); }
  const pace = () => (r() < who.runs ? RUN : WALK);
  const legs = [];
  let at = { x: ways.nodes[ways.home].x, z: ways.nodes[ways.home].z, node: ways.home };
  at.y = col.groundAt(at.x, at.z, col.spawnHeight(at.x, at.z) + 0.7);
  /** Walks from where it is to the place `p` (to its spot, by the ways). False when it cannot. */
  const walkTo = (p) => {
    const pts = [[at.x, at.z], ...ways.route(at.node, p.node), [p.x, p.z]];
    const leg = layWay(world, pts, at.y, pace(), who.side);
    if (!leg) return false;
    legs.push(leg);
    at = { ...endOf(leg), node: p.node };
    return true;
  };
  const look = (flags = {}) => packLook({ ...who.look, ...flags });
  const E = (id) => emoteIndex(id);
  /** What is done at the place `p`, once there. */
  const doIt = (p) => {
    if (p.kind === 'rest') {
      const s = p.seat, T = between(r, 45, 150);
      // (a chair with a laptop: at work for most of it)
      legs.push(stay(s.x, s.y, s.z, s.yaw || 0, T, s.work && r() < 0.7 ? ANIM.work : s.pose ?? ANIM.sit, r() < 0.3 ? [[T * 0.5, E('wave')]] : null));
    } else if (p.kind === 'view') {
      const T = between(r, 10, 34), yaw = between(r, -Math.PI, Math.PI), what = r();
      // (a step or two aside, each its own way: two of them who stop at the same place stand side by side)
      const a = (who.i * 2.399) % TAU, aside = { x: at.x + Math.sin(a) * 1.3, z: at.z + Math.cos(a) * 1.3 };
      if (ways.clear(at, aside)) { const step = layWay(world, [[at.x, at.z], [aside.x, aside.z]], at.y, WALK); if (step) { legs.push(step); at = { ...endOf(step), node: at.node }; } }
      // standing there, looking — a wave, a few steps of a dance, or sitting down on the ground for a while
      if (what < 0.25) legs.push(stay(at.x, at.y, at.z, yaw, T + 20, ANIM.cross));
      else legs.push(stay(at.x, at.y, at.z, yaw, T, ANIM.idle, what < 0.5 ? [[3, E('dance')], [9, E('dance')]] : what < 0.7 ? [[2, E('wave')]] : null));
    } else if (p.kind === 'booth') {
      const T = between(r, 28, 55), emotes = [];
      // (three can stand at a counter: each has its place along it, so that two who play the same game stand side by side)
      const slot = ((who.i % 3) - 1) * 0.85, spot = { x: at.x + Math.cos(p.yaw) * slot, z: at.z - Math.sin(p.yaw) * slot };
      if (slot && ways.clear(at, spot)) { const step = layWay(world, [[at.x, at.z], [spot.x, spot.z]], at.y, WALK); if (step) { legs.push(step); at = { ...endOf(step), node: at.node }; } }
      // at the counter, looking in: a throw now and then, and what one thinks of one's score at the end (seldom much)
      for (let t = 4; t < T - 6; t += between(r, 4, 8)) emotes.push([t, E('punch')]);
      emotes.push([T - 3, E(pick(r, ['no', 'no', 'rage', 'thumbsup', 'clap']))]);
      legs.push(stay(at.x, at.y, at.z, p.yaw, T, ANIM.idle, emotes));
    } else if (p.kind === 'swim') {
      const out = layWay(world, [[at.x, at.z], ...p.lap, [p.x, p.z]], at.y, WALK);
      if (out) { legs.push(out); at = { ...endOf(out), node: p.node }; }
    } else if (p.kind === 'wheel') {
      // a turn of the wheel, or two: on the planks until the next car is there (`wait`: the longest that takes — which
      // car, and how long, is found when the time comes: Regulars._place), whole turns in it, and off where one stepped on
      const cars = world.pier.rideSeats.length / 2, ride = WHEEL_TURN * (r() < 0.3 ? 2 : 1), wait = WHEEL_TURN / cars;
      const hub = world.pier.wheelPivot.getWorldPosition(new Vector3());
      legs.push({ kind: 'wheel', T: ride + wait, ride, side: r() < 0.5 ? 0 : 1, x: at.x, y: at.y, z: at.z, yaw: Math.atan2(hub.x - at.x, hub.z - at.z), car: -1, from: 0 });
    } else if (p.kind === 'quad') {
      const race = world.games.race, laps = 2 + Math.floor(r() * 2), speed = QUAD * between(r, 0.82, 1.12);
      // two or three laps, never fast: walked to from the paddock to the line, and left there
      const s0 = race.length * (0.012 + 0.002 * (who.i % 5)), p0 = race.at(s0), side = race.lineAt(s0);
      const up = layWay(world, [[at.x, at.z], [p0.x + p0.nx * side, p0.z + p0.nz * side]], at.y, WALK);
      if (up) { legs.push(up); at = { ...endOf(up), node: p.node }; }
      legs.push({ kind: 'quad', T: (race.length * laps) / speed, speed, s0, flags: look({ quad: true }), x: at.x, y: at.y, z: at.z });
    }
  };
  // the first thing to do is walked to from where everybody arrives; then round the others and back to it
  if (!walkTo(order[0])) return null;
  const intro = legs.splice(0);
  const first = { ...at };
  for (let k = 0; k < order.length; k++) {
    doIt(order[k]);
    const next = order[(k + 1) % order.length];
    if (!walkTo(next)) return null; // (no way there: another draw is tried — see Regulars._plan)
  }
  // (the round ends where it began: at the spot of its first thing to do)
  if (Math.hypot(at.x - first.x, at.z - first.z) > 3) return null;
  const sum = (list) => { let t = 0; for (const l of list) { l.t0 = t; t += l.T; } return t; };
  const T0 = sum(intro), T = sum(legs);
  if (!(T > 30)) return null;
  return { intro, loop: legs, T0, T, flags: look() };
}

/** Where a leg has its robot `t` seconds after its start: fills `o` { x, y, z, yaw, anim, speed, flags? }. */
function poseOf(world, leg, t, o) {
  if (leg.kind === 'way') {
    let lo = 0, hi = leg.n - 1;
    while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (leg.at[mid] <= t) lo = mid; else hi = mid; }
    const span = leg.at[hi] - leg.at[lo], f = span > 0 ? Math.min(1, Math.max(0, (t - leg.at[lo]) / span)) : 0;
    o.x = leg.x[lo] + (leg.x[hi] - leg.x[lo]) * f; o.y = leg.y[lo] + (leg.y[hi] - leg.y[lo]) * f; o.z = leg.z[lo] + (leg.z[hi] - leg.z[lo]) * f;
    o.yaw = leg.yaw[lo] + wrap(leg.yaw[hi] - leg.yaw[lo]) * f;
    o.anim = leg.mode[hi];
    o.speed = o.anim === ANIM.swim ? SWIM : span > 0 ? Math.hypot(leg.x[hi] - leg.x[lo], leg.z[hi] - leg.z[lo]) / span : 0;
  } else if (leg.kind === 'stay') {
    o.x = leg.x; o.y = leg.y; o.z = leg.z; o.yaw = leg.yaw; o.anim = leg.anim; o.speed = 0;
  } else if (leg.kind === 'wheel') {
    const seats = world.pier?.rideSeats;
    // (on the planks until its car is there — the next to pass when it came, by the clock the wheel itself follows —,
    // in it for whole turns, and on the planks again: the car is back where it was boarded)
    if (seats?.length && leg.car >= 0 && t >= leg.from && t < leg.from + leg.ride) { const s = seats[(leg.car * 2 + leg.side) % seats.length]; s.at(o); o.anim = ANIM.sit; o.speed = 0; }
    else { o.x = leg.x; o.y = leg.y; o.z = leg.z; o.yaw = leg.yaw; o.anim = ANIM.idle; o.speed = 0; }
  } else if (leg.kind === 'quad') {
    const race = world.games.race, s = leg.s0 + leg.speed * t, p = race.at(s), side = race.lineAt(s);
    const x = p.x + p.nx * side, z = p.z + p.nz * side, ramp = race.rampAt?.(x, z);
    let y = Math.max(world.collision.groundAt(x, z, p.y + 1.5), ramp ?? -1e9);
    // (off the end of the ramp: through the air, as fast as it was climbing, until the track is under it again)
    const r = race.ramp;
    if (r && ramp == null) {
      const u = (x - r.ax) * r.tx + (z - r.az) * r.tz - 7, v = Math.abs((x - r.ax) * r.tz - (z - r.az) * r.tx);
      if (u > 0 && u < 26 && v < 4) { const dt = u / leg.speed, fly = r.y1 + leg.speed * ((r.y1 - r.y0) / 7) * dt - 12 * dt * dt; if (fly > y) y = fly; }
    }
    const q = race.at(s + 2.5), side2 = race.lineAt(s + 2.5);
    o.x = x; o.y = y; o.z = z; o.yaw = Math.atan2(q.x + q.nx * side2 - x, q.z + q.nz * side2 - z); o.anim = ANIM.sit; o.speed = leg.speed; o.flags = leg.flags;
  }
}

export class Regulars {
  /**
   * @param {{ world: object, presence: import('./Presence.js').Presence, clock: () => number }} o
   * `clock`: the time everybody shares (ms). Nothing happens until set(true).
   */
  constructor({ world, presence, clock = () => Date.now() }) {
    this.world = world;
    this.presence = presence;
    this.clock = clock;
    this.on = false;
    this.cast = Array.from({ length: CAST }, (_, i) => castMember(i));
    this.plans = new Map(); // `${i}:${visit}` → the plan of that visit (null: none could be made)
    this.here = new Map(); // id → { who, peer, visit, plan, last (s: where it was on its way at the last frame) }
    this._pose = { x: 0, y: 0, z: 0, yaw: 0, anim: 0, speed: 0, flags: undefined };
    this._next = 0;
  }

  /** The owner's switch: on, they come (to a common room); off, they are gone at once. */
  set(on) {
    this.on = !!on;
    if (!this.on) this._dismiss();
  }

  /** How many of them are in the room now. */
  get count() { return this.here.size; }

  _dismiss() {
    for (const id of [...this.here.keys()]) this.presence.disown(id);
    this.here.clear();
  }

  /** The visit the robot `who` is on at the time `t` (s): { visit, since (s it has been there) } — or null: away. */
  _visit(who, t) {
    const u = t + who.phase, k = Math.floor(u / who.period), since = u - k * who.period;
    return since < who.period * who.duty ? { visit: k, since } : null;
  }

  _plan(who, visit) {
    const key = `${who.i}:${visit}`;
    if (!this.plans.has(key)) {
      if (this.plans.size > 400) this.plans.clear(); // (visits long over)
      this.ways ||= new Ways(this.world);
      this.places ||= findPlaces(this.world, this.ways);
      let plan = null;
      // (a draw whose round cannot be walked — a seat behind a wall — gives way to the next one: five at the most)
      try { for (let k = 0; k < 5 && !plan; k++) plan = planVisit(this.world, this.ways, this.places, who, visit + k * 100_003); } catch (err) { console.error('[regulars]', err); }
      this.plans.set(key, plan);
    }
    return this.plans.get(key);
  }

  /** Every frame: who of them is there is brought (a couple of new ones a frame at the most), who is not is let go. */
  update() {
    const p = this.presence;
    // only where everybody may come: a common room, on line — not a room a player made, one by address, a private village
    if (!this.on || !p || p.mode !== 'online' || !commonIndex(p.room)) { if (this.here.size) this._dismiss(); return; }
    const t = this.clock() / 1000;
    if (t < this._next) return;
    this._next = t + 0.5;
    // (the room was left, or the relay lost: the presence layer has let everybody go — so have we)
    for (const [id, it] of this.here) if (p.peers.get(id) !== it.peer) this.here.delete(id);
    // how many of them the room has room for: thirty in all at the most, a few fewer at times (a slow tide, the same
    // for everybody: a room that held exactly thirty at every hour of the day and of the night would not ring true)
    const room = Math.round(TARGET - EBB * (0.5 + 0.5 * Math.sin(t / 1900) * Math.cos(t / 7300))) - p.humans;
    let made = 0, kept = 0;
    for (const who of this.cast) {
      const v = this._visit(who, t), it = this.here.get(who.id);
      const stays = !!v && kept < room;
      if (it && (!stays || it.visit !== v.visit)) { p.disown(who.id); this.here.delete(who.id); }
      if (!stays) continue;
      kept++;
      if (this.here.has(who.id)) continue;
      if (made >= 2) continue; // (their ways are worked out a couple a frame: the others at the next turn)
      made++;
      const plan = this._plan(who, v.visit);
      if (!plan) continue;
      const peer = { id: who.id, name: who.name, color: who.color, kit: who.kit, admin: false, regular: true, x: 0, y: 0, z: 0, yaw: 0, anim: 0, flags: plan.flags, speed: 0, visible: true, far: false };
      const item = { who, peer, visit: v.visit, plan, last: -1, leg: null, bouquet: 0 };
      this.here.set(who.id, item);
      this._place(item, t);
      p.adopt(peer, () => this._place(item, this.clock() / 1000));
    }
    if (made) this._next = t + 0.05;
  }

  /** Puts a regular where it is on its way at the time `t` (s) — and has it make the gestures it passed since the last frame. */
  _place(item, t) {
    const { who, plan, peer } = item, v = this._visit(who, t);
    if (!v) return;
    let u = v.since, legs = plan.intro;
    if (u >= plan.T0) { u = (u - plan.T0) % plan.T; legs = plan.loop; }
    let leg = legs[legs.length - 1];
    for (const l of legs) if (u < l.t0 + l.T) { leg = l; break; }
    const tl = Math.min(leg.T, Math.max(0, u - leg.t0)), o = this._pose;
    if (leg !== item.leg) {
      item.leg = leg; item.last = tl;
      // (the wheel: the car that is next at the planks when the robot gets there — by the wheel's own clock —, and how
      // long it is waited for)
      if (leg.kind === 'wheel') {
        const seats = this.world.pier?.rideSeats, n = seats ? seats.length / 2 : 0, began = Date.now() / 1000 - tl, angle = (began * 0.055) % TAU;
        const q = n ? ((((1.5 * Math.PI - angle) % TAU) + TAU) % TAU) / (TAU / n) : 0;
        leg.car = n ? Math.floor(q) % n : -1;
        leg.from = n ? ((q - Math.floor(q)) * (TAU / n)) / 0.055 : 0;
      }
    }
    o.flags = undefined;
    poseOf(this.world, leg, tl, o);
    peer.x = o.x; peer.y = o.y; peer.z = o.z; peer.yaw = o.yaw; peer.anim = o.anim; peer.speed = o.speed;
    peer.flags = (o.flags ?? leg.flags ?? plan.flags) | (item.bouquet > t ? 32 : 0); // (32: a bouquet in hand — see given())
    if (leg.emotes) for (const [at, emote] of leg.emotes) if (at > item.last && at <= tl && emote >= 0) this.presence.gesture(peer.id, emote);
    item.last = tl;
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
      if ((peer.x - x) ** 2 + (peer.z - z) ** 2 > 49 || Math.abs(peer.y - y) > 3 || peer.anim === ANIM.swim || peer.speed > 0.5) continue;
      setTimeout(() => { if (this.here.has(peer.id)) this.presence.gesture(peer.id, emoteIndex('wave')); }, 500 + (peer.id % 7) * 130);
    }
  }
}
