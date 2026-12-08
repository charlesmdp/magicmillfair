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
  // the middle of the ring: on the slope of the north-western meadow, on the line the wall of thanks looks along —
  // seventy metres before it, past the games of the terrace. (It stood on its piles in the bay at first: the owner
  // found it in the wrong place, and wanted it before the wall of the sponsors.)
  x: -196, z: -58,
  floor: 30.9, // m over the sea: the deck — a good metre over the highest ground under it (the grass of the meadow is tall, and comes through whatever lies lower)
  ring: 11.5, // m: the floor one fights on, inside its parapet
  deck: 16, // m: the whole deck — a gallery round the ring, for who watches
  shore: [-217.5, -58], // where the walkway leaves the terrace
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

/** The floor of the ring as the RPG's rules want a ground (src/rpg/core/ground.js: `Ground`, and its LAND): flat, round, every cell linked to its neighbours. */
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
  return new Ground({ W, H: W, x0, z0, cell, type, hgt, link });
}
