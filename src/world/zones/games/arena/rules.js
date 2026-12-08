// The arena: robots fight each other with the powers of the RPG (docs/rpg) — a round at a time, two to five of them,
// each for itself. These are its rules, as plain JavaScript with nothing of the page in it, so that a test can play
// them (tools/arena-test.mjs): where it stands, how a round goes, what the contenders tell each other, and what
// the RPG's numbers become when the target is another hero.
//
// Nobody referees. Every page runs the RPG's own rules (src/rpg/core/instance.js) for its own hero, and tells the
// others — through the relay's small message (Presence.sendThing: the server is not changed) — what it is (its
// class, its powers, how whole it is), what it casts, and what its casts hit: who throws says what it struck, who is
// struck takes it. The contender with the lowest number keeps the time of the round (`Round`), and the others go by
// it; when it leaves, the next lowest carries on from where it was.

export const ARENA = {
  // the middle of the ring: before the wall of thanks, fifty-odd metres from it, where the terrace of the north-western
  // meadow ends — half of it on the terrace, half over the slope. (It stood on its piles in the bay at first: the
  // owner found it in the wrong place, and wanted it before the wall of the sponsors. Then on the slope, seventy
  // metres from the wall, past the games of the terrace: "make it more central in front of the wall", 2026-12-08,
  // "and 15 % larger" — the karts' table went south to let it in.)
  x: -217, z: -56,
  floor: 31.4, // m over the sea: the deck — a metre over the highest ground under it (the grass of the meadow is tall, and comes through whatever lies lower)
  ring: 13.2, // m: the floor one fights on, inside its parapet
  deck: 18.4, // m: the whole deck — a gallery round the ring, for who watches
  shore: [-236.5, -56], // where the walkway comes up to the deck, from the terrace
  most: 5, // contenders in a round
  lobby: 30, // s to choose one's class and powers, once there are two
  go: 3, // …or so long after the last of them said it was ready
  over: 7, // s the winner is cheered before the next round is called
  limit: 150, // s: a round that lasts longer goes to who is most whole
  great: 12, // s into a round before anybody's greatest power may be cast
  watch: 46, // m from the middle: nearer, a page shows the powers of a round it is not in
  beat: 0.5, // s between two words of a contender (what it is, how whole) — in the lobby and in a round alike
  silent: 3.6, // s without a word: that contender is gone
};

/** What the RPG's numbers are multiplied by between heroes: they were made for a hero against a pack of machines. */
export const DUEL = {
  integrity: 9, shield: 7.5, shieldRate: 7.5, // a hero is that much more whole — a round lasts longer than one cast
  ward: 4, dome: 3, siphon: 2, // what gives shield back gives that much more: a ward at once, a dome a second, a blade for each swing that lands
  freeze: [0.4, 1.6], slow: [0.6, 2.5], shock: [0.6, 2], // what stops a hero stops it for less: times so much, and never longer (s)
  greatWait: 30, // s: the longest any power waits
  immune: 3, // s after a freeze ends before another may take
  machines: 14, // the level of the machines one spars with, alone (a hero is sturdier here than where they come from)
};

/** The phases of a round. */
export const PHASE = { lobby: 0, fight: 1, over: 2 };
/** What a contender is at. */
export const AT = { out: 0, lobby: 1, ready: 2, fighting: 3, down: 4 };
/** What travels (the relay's `run` is `op + 16 × who it is about`). */
export const OP = { here: 1, cast: 2, hit: 3, daze: 4 };
export const KIND = 3; // (the relay's "kind" of these messages: the boats have 1, the fishing 2, the toys 9, who plays what 15)
/** What a contender may be under, told with what it is. */
export const FLAG = { frozen: 1, slowed: 2, shocked: 4 };

const WRAP = 1e6; // s: times travel as their rest by this (the relay carries numbers up to ten million, to the hundredth)
/** A time that travelled (`w`), set back on the clock of who hears it (`now`, s). 0 stays 0: no time. */
export const unwrap = (w, now) => (w ? now + ((((w - (now % WRAP)) % WRAP) + WRAP * 1.5) % WRAP) - WRAP / 2 : 0);
const wrap = (t) => (t ? Math.round((t % WRAP) * 100) / 100 || 0.01 : 0);

/**
 * The six powers a hero wears, as two numbers (each power by its place among its class's): three to a number.
 * `known`: the class's powers, in the order of the table.
 */
export function packBuild(slots, known) {
  const i = slots.map((id) => Math.max(0, known.indexOf(id)));
  return [i[0] + 16 * i[1] + 256 * i[2], i[3] + 16 * i[4] + 256 * i[5]];
}
export function readBuild(a, b, known) {
  const at = (n, k) => known[(n >> (4 * k)) & 15];
  const slots = [at(a, 0), at(a, 1), at(a, 2), at(b, 0), at(b, 1), at(b, 2)];
  return slots.every(Boolean) ? slots : null;
}

/** What a contender tells of itself, as the eight numbers of a message. `host`: what the keeper of the round adds (its phase, its round, its time, who won). */
export function packHere({ at, cls, flags = 0, build = [0, 0], integrity = 0, shield = 0 }, host = null) {
  return [at + 8 * cls + 64 * (flags & 7) + 512 * (host ? host.phase + 1 : 0), build[0], build[1], host ? host.round : 0, host ? wrap(host.t0) : 0, Math.round(integrity), Math.round(shield), host ? host.winner : 0];
}
export function readHere(d, now) {
  if (!Array.isArray(d) || d.length < 8) return null;
  const a = d[0] | 0, phase = (a >> 9) & 3;
  return { at: a & 7, cls: (a >> 3) & 7, flags: (a >> 6) & 7, build: [d[1] | 0, d[2] | 0], integrity: +d[5] || 0, shield: +d[6] || 0,
    host: phase ? { phase: phase - 1, round: d[3] | 0, t0: unwrap(+d[4] || 0, now), winner: d[7] | 0 } : null };
}

/**
 * A round, as one page knows it: who is in (itself, and those it hears), who keeps the time, and what the time is.
 *   me        this page's number among the visitors (0: not known yet — it is then alone)
 *   mine      what this page's own contender is at: { at, cls, build: [a, b] }
 *   seen      the others: number → what they last said (readHere), and when
 * `tick(now)` (the clock everybody shares, s) moves it on and → what happened: '' or 'go' (the round begins),
 * 'over' (it ends: `winner`), 'lobby' (the next one is called).
 */
export class Round {
  constructor() {
    this.me = 0;
    this.mine = { at: AT.out, cls: 0, build: [0, 0], flags: 0, integrity: 0, shield: 0 };
    this.seen = new Map();
    this.phase = PHASE.lobby; this.round = 0; this.t0 = 0; this.winner = 0;
  }
  /** Somebody said what it is. */
  hear(id, here, now) { if (id && id !== this.me && here) this.seen.set(id, { ...here, heard: now }); }
  /** Somebody is gone (it said so, or left the room). */
  forget(id) { this.seen.delete(id); }
  /** Those in the round, lowest number first: { id, at, cls, build, flags, integrity, shield }. */
  list() {
    const out = [];
    for (const [id, s] of this.seen) if (s.at !== AT.out) out.push({ id, ...s });
    if (this.mine.at !== AT.out) out.push({ id: this.me, ...this.mine });
    return out.sort((a, b) => a.id - b.id);
  }
  /** Who keeps the time: the contender with the lowest number (0: nobody is in). */
  host() { const l = this.list(); return l.length ? l[0].id : 0; }
  /** May one come in? '' or why not. */
  shut() { return this.phase === PHASE.fight ? 'fight' : this.list().length >= ARENA.most ? 'full' : ''; }

  tick(now) {
    for (const [id, s] of this.seen) if (now - s.heard > ARENA.silent) this.seen.delete(id);
    const list = this.list(), host = list.length ? list[0].id : 0, was = this.phase, round = this.round;
    if (host && host !== this.me) {
      // (somebody else keeps the time: what it says is so)
      const h = this.seen.get(host).host;
      if (h) { this.phase = h.phase; this.round = h.round; this.t0 = h.t0; this.winner = h.winner; }
    } else if (host) {
      if (this.phase === PHASE.lobby) {
        // (who still lies where the last round left it is not counted: it is on its way out)
        const up = list.filter((c) => c.at !== AT.down);
        if (up.length < 2) this.t0 = 0;
        else {
          if (!this.t0) this.t0 = now + ARENA.lobby;
          if (up.every((c) => c.at === AT.ready)) this.t0 = Math.min(this.t0, now + ARENA.go);
          if (now >= this.t0) { this.phase = PHASE.fight; this.round++; this.t0 = now; this.winner = 0; }
        }
      } else if (this.phase === PHASE.fight) {
        const up = list.filter((c) => c.at === AT.fighting || (now - this.t0 < 2 && c.at !== AT.down));
        if (up.length <= 1 && now - this.t0 > 1) { this.phase = PHASE.over; this.winner = up.length ? up[0].id : 0; this.t0 = now + ARENA.over; }
        else if (now - this.t0 > ARENA.limit) {
          // (too long: to who is most whole)
          up.sort((a, b) => b.integrity + b.shield - (a.integrity + a.shield));
          this.phase = PHASE.over; this.winner = up[0].id; this.t0 = now + ARENA.over;
        }
      } else if (now >= this.t0) { this.phase = PHASE.lobby; this.t0 = 0; }
    } else { this.phase = PHASE.lobby; this.t0 = 0; }
    if (this.phase === was && this.round === round) return '';
    return this.phase === PHASE.fight ? 'go' : this.phase === PHASE.over ? 'over' : 'lobby';
  }
  /** What the keeper of the time adds to its word — or null, for who is not it. */
  word() { return this.host() === this.me && this.mine.at !== AT.out ? { phase: this.phase, round: this.round, t0: this.t0, winner: this.winner } : null; }
}

/**
 * The cover: stones, trees and small mounds that stand on the floor of the ring, and change all the time (the
 * owner, 2026-12-08: "generate stones, trees, small hills on it all the time, so that people can hide from the
 * spells"). Each of `slots` places — three round the middle, six further out — has a thing of its own: it rises
 * out of the floor, stands a while, sinks again, and after a moment another rises a few steps from there. What
 * stands where is told by the clock everybody shares: the same on every page, with nothing said. A stone and the
 * trunk of a tree stop who walks and what flies; a mound is walked over, and hides who is behind it.
 */
export const COVER = {
  slots: 9,
  life: [24, 38], // s from one thing to the next, in a place (each place has its own, so that they do not change together) …
  gap: 3.5, // … of which so long with nothing there
  rise: 2.4, // s a thing takes to come out of the floor, and to go back into it
  roam: 2.6, // m round its place: where the next thing rises
  kinds: { rock: { r: [1.1, 1.7], h: [2.0, 2.7] }, mound: { r: [2.5, 3.2], h: [1.6, 2.0] }, tree: { r: [0.42, 0.5], h: [5.2, 6.2] } },
  crown: 2.3, // m: how wide the head of a tree is, as it is drawn
  shade: 0.3, // m round its trunk: what flies that near a tree stops in it (its low branches: a trunk alone hides nobody)
};
const hash = (a, b, c = 0) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(c + 1, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ease = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
/** Where the place `k` of the cover is: [x, z]. (None on the spokes the contenders start from, a round of two or of three.) */
export function coverHome(k) {
  const inner = k < 3, a = inner ? (k / 3) * Math.PI * 2 + Math.PI / 6 : ((k - 3) / 6) * Math.PI * 2, r = ARENA.ring * (inner ? 0.3 : 0.68);
  return [ARENA.x + Math.cos(a) * r, ARENA.z + Math.sin(a) * r];
}
/**
 * The cover as it stands at `t` (the clock everybody shares, s): one entry for each place — { k, n: which of its
 * things, kind, x, z, r: how wide, h: how high, up: 0 (nothing there) to 1 (all of it out of the floor), yaw }.
 * `out`: the list to write into (it is given back).
 */
export function coverAt(t, out = []) {
  const C = COVER;
  for (let k = 0; k < C.slots; k++) {
    const P = C.life[0] + (C.life[1] - C.life[0]) * hash(k, 77), T = t + hash(k, 91) * P, n = Math.floor(T / P), u = T - n * P;
    const o = out[k] || (out[k] = { k });
    o.up = u < C.gap ? 0 : ease(Math.min((u - C.gap) / C.rise, (P - u) / C.rise));
    if (o.n === n && o.kind) continue;
    const pick = hash(k, n, 1), kind = pick < 0.4 ? 'rock' : pick < 0.72 ? 'mound' : 'tree', K = C.kinds[kind], [hx, hz] = coverHome(k), a = hash(k, n, 2) * Math.PI * 2, d = C.roam * Math.sqrt(hash(k, n, 3));
    o.n = n; o.kind = kind;
    o.r = K.r[0] + (K.r[1] - K.r[0]) * hash(k, n, 4); o.h = K.h[0] + (K.h[1] - K.h[0]) * hash(k, n, 5); o.yaw = hash(k, n, 6) * Math.PI * 2;
    // (a few steps from its place — and all of it on the floor, clear of the parapet)
    const x = hx + Math.cos(a) * d - ARENA.x, z = hz + Math.sin(a) * d - ARENA.z, far = Math.hypot(x, z), most = ARENA.ring - 0.5 - (kind === 'tree' ? C.crown / 2 : o.r), pull = far > most ? most / far : 1;
    o.x = ARENA.x + x * pull; o.z = ARENA.z + z * pull;
  }
  out.length = C.slots;
  return out;
}
/**
 * How high the cover stands over the floor at (x, z). `solid`: only what stops a walker — the stones and the
 * trunks, `pad` m wider than they are (half the breadth of who walks); otherwise all of it, as the rules of the
 * fight feel it (a tree: its trunk and what is round it, COVER.shade).
 */
export function coverHeight(list, x, z, solid = false, pad = 0) {
  let top = 0;
  for (const c of list) {
    if (!(c.up > 0) || (solid && c.kind === 'mound')) continue;
    const R = c.r + (c.kind === 'mound' ? 0 : pad) + (c.kind === 'tree' && !solid ? COVER.shade : 0), d = Math.hypot(x - c.x, z - c.z);
    if (d >= R) continue;
    const f = d / R, shape = c.kind === 'mound' ? (1 - f * f) ** 2 : c.kind === 'rock' && f > 0.7 ? 1 - ((f - 0.7) / 0.3) ** 2 : 1, h = shape * c.h * c.up;
    if (h > top) top = h;
  }
  return top;
}
/** A place to stand near (x, z) where no cover is: that very spot — or the nearest free one round it, on the floor of the ring. → [x, z] */
export function clearSpot(list, x, z) {
  const free = (px, pz) => coverHeight(list, px, pz, false, 0.5) < 0.15 && Math.hypot(px - ARENA.x, pz - ARENA.z) < ARENA.ring - 1.2;
  if (free(x, z)) return [x, z];
  for (let r = 1.2; r <= 7.2; r += 1.2) for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (free(px, pz)) return [px, pz]; }
  return [x, z];
}

/** Where the contenders stand when a round begins: spread round the ring, each facing its middle. → [x, z, yaw] */
export function corner(i, n) {
  const a = (i / Math.max(1, n)) * Math.PI * 2 + Math.PI / 2, r = ARENA.ring * 0.7;
  return [ARENA.x + Math.cos(a) * r, ARENA.z + Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a))];
}

/**
 * The RPG's tables as they are between heroes (given: { TUNING, POWERS, CLASSES, MONSTERS }): heroes more whole,
 * what stops one shorter, no power that waits a minute — and a family of its own for the others, as one's own rules
 * know them: something that does nothing and cannot fall (what it has left is its own page's word). It is not
 * `fixed`: the rules throw it back as they throw a machine — that is how one's page learns which way, and how far,
 * the other is to be thrown — and who holds it is put back where its robot is before every step.
 */
export function duelTables({ TUNING, POWERS, CLASSES, MONSTERS }) {
  const T = JSON.parse(JSON.stringify(TUNING)), cut = (v, [times, most]) => Math.min(most, Math.round(v * times * 100) / 100);
  T.hero.integrity *= DUEL.integrity; T.hero.shield *= DUEL.shield; T.hero.shieldRate *= DUEL.shieldRate;
  const P = {};
  for (const [id, p] of Object.entries(POWERS)) {
    const q = (P[id] = { ...p });
    if (q.freeze) q.freeze = cut(q.freeze, DUEL.freeze);
    if (q.slow) q.slow = cut(q.slow, DUEL.slow);
    if (q.shock) q.shock = cut(q.shock, DUEL.shock);
    if (q.kind === 'ward') q.shield = Math.round(q.shield * DUEL.ward);
    if (q.kind === 'dome') q.mend = Math.round(q.mend * DUEL.dome);
    if (q.siphon) q.siphon = Math.round(q.siphon * DUEL.siphon);
    if (q.cooldown > DUEL.greatWait) q.cooldown = DUEL.greatWait;
  }
  const M = { ...MONSTERS, rival: { name: 'Rival', shape: 'rival', scale: 1, hp: 1e9, speed: 0, radius: 0.55, height: 1.75, xp: 0, aggro: 0, attack: { kind: 'bite', reach: 0.01, windup: 9, damage: [0, 0], every: 1e9 } } };
  return { TUNING: T, POWERS: P, CLASSES, MONSTERS: M };
}

/**
 * The floor of the ring as the RPG's rules want a ground (src/rpg/core/ground.js: `Ground`, and its LAND): flat,
 * round, every cell linked to its neighbours — and the cover on it: `ground.cover` is the list of what stands now
 * (coverAt: who runs the fight keeps it up to date); the ground is as high as the cover where it stands, so that
 * what the rules ask of a ground — does a shot meet it, is one seen from the other — is asked of the cover too.
 */
export function ringGround(Ground, LAND) {
  const cell = 2.5, W = Math.ceil((ARENA.ring * 2 + 10) / cell), x0 = ARENA.x - (W * cell) / 2, z0 = ARENA.z - (W * cell) / 2, N = W * W;
  const type = new Uint8Array(N), hgt = new Float32Array(N).fill(ARENA.floor), link = new Uint8Array(N);
  const on = (cx, cz) => cx >= 0 && cz >= 0 && cx < W && cz < W && Math.hypot(x0 + (cx + 0.5) * cell - ARENA.x, z0 + (cz + 0.5) * cell - ARENA.z) < ARENA.ring + cell * 0.4;
  // (a link is kept once, on one of its two cells: +x, +z, +x+z and −x+z on the cell itself — bits 0 to 3)
  const MINE = [[1, 0, 0], [0, 1, 1], [1, 1, 2], [-1, 1, 3]];
  for (let cz = 0; cz < W; cz++) for (let cx = 0; cx < W; cx++) {
    if (!on(cx, cz)) continue;
    const i = cz * W + cx;
    type[i] = LAND;
    for (const [dx, dz, bit] of MINE) if (on(cx + dx, cz + dz)) link[i] |= 1 << bit;
  }
  const g = new Ground({ W, H: W, x0, z0, cell, type, hgt, link }), flat = g.heightAt.bind(g);
  g.cover = [];
  g.heightAt = (x, z, none = -1000) => { const h = flat(x, z, none); return h === none || !g.cover.length ? h : h + coverHeight(g.cover, x, z); };
  // (a trunk is thinner than a cell of this ground: the line of sight is walked in short steps)
  g.sees = (ax, ay, az, bx, by, bz) => {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.35);
    for (let k = 1; k < n; k++) { const f = k / n; if (g.heightAt(ax + (bx - ax) * f, az + (bz - az) * f, -1000) > ay + (by - ay) * f + 0.2) return false; }
    return true;
  };
  // (…and so is the way of what flies: a dart makes five metres in a step of the rules, which ask the ground twice
  // in it — it would pass through a stone. The rules ask this first, where a ground has it: how far along its way,
  // 0 to 1, a shot meets what stands on the ground — 2: it does not)
  g.stops = (ax, ay, az, bx, by, bz) => {
    if (!g.cover.length) return 2;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25));
    for (let k = 1; k <= n; k++) { const f = k / n, c = coverHeight(g.cover, ax + (bx - ax) * f, az + (bz - az) * f); if (c > 0 && ARENA.floor + c > ay + (by - ay) * f) return f; }
    return 2;
  };
  return g;
}
