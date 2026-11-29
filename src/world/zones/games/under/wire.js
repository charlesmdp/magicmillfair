// Still Humming: what travels (§15.2 of the spec) — pure: no browser globals (tools/under-test.mjs reads it).
// Only the robot travels: the rooms are text in the code, what moves by itself goes by the shared clock, and every
// message is whole — one is enough to draw the player. Six whole numbers below 2²³ pass the relay untouched:
//
//   d0 d1 d2 d3   four samples, oldest first, at four consecutive ticks of 100 ms of the shared clock: x and y at
//                 half a pixel (room px), the pose, the facing                                 9 + 9 + 4 + 1 = 23 bits
//   d4 = A        the room (0–27) · its bits (what of it is taken, dug, open, grown) · the gear     5 + 10 + 8 = 23
//   d5 = B        the tick of d3 modulo 4096 · split (0–3) · found (0–100) · done · a spare bit  12 + 2 + 7 + 1 + 1
//
// Through the kit, unchanged: plug calls session.tell() every frame; mates.say() sends at most every 320 ms as
// presence.sendThing(15, run, [gameIndex, …the six]). The server's protocol does not change.
export const TICK = 100; // ms of the shared clock between two samples: ten a second
export const POSE = { STAND: 0, RUN: 1, RISE: 2, FALL: 3, GLIDE: 4, HANG: 5, HANG_MOVE: 6, SWIM: 7,
  CLIMB: 8, USE: 9, TAKE: 10, READ: 11, HURT: 12, BACK: 13, UP: 14, MAP: 15 };
const cl = (v, a, b) => Math.min(b, Math.max(a, Math.round(v)));
/** s: { x, y (room px, the feet), pose, face (1 right, -1 left) } */
export const packSample = (s) => cl(s.x * 2, 0, 511) | cl(s.y * 2, 0, 511) << 9 | (s.pose & 15) << 18 | (s.face < 0 ? 1 : 0) << 22;
export const packA = (room, bits, gear) => (room & 31) | (bits & 1023) << 5 | (gear & 255) << 15;
export const packB = (tick, split, found, done) => (tick & 4095) | (split & 3) << 12 | (Math.min(found, 127) & 127) << 14 | (done ? 1 : 0) << 21;
/**
 * The six numbers a player told (after the game's own index), or null — null too for a room the cave has not or more
 * found than it holds (`rooms`, `all`: its 28 rooms and its 100 things, given by who reads; the bits allow 32 and 127):
 * a message is anybody's to forge, and every browser near draws what it says.
 */
export function readTold(d, { rooms = 32, all = 127 } = {}) {
  if (!Array.isArray(d) || d.length < 6 || !d.slice(0, 6).every((v) => Number.isInteger(v) && v >= 0 && v < 1 << 23)) return null;
  const [A, B] = [d[4], d[5]], room = A & 31, found = (B >> 14) & 127;
  if (room >= rooms || found > all) return null;
  return { room, bits: (A >> 5) & 1023, gear: (A >> 15) & 255,
    tick: B & 4095, split: (B >> 12) & 3, found, done: (B >> 21) & 1,
    samples: d.slice(0, 4).map((v) => ({ x: (v & 511) / 2, y: ((v >> 9) & 511) / 2, pose: (v >> 18) & 15, face: (v >> 22) & 1 ? -1 : 1 })) };
}
/** The six numbers of a message: the strip of four samples ({ samples, room, split } of rules.stripOf), the room's bits, the gear, found, done. */
export const tellOf = ({ samples, room, split }, bits, gear, found, done) => [...samples.map(packSample), packA(room, bits, gear), packB(samples[3].tick, split, found, done)];
/** The relay's kind of the watchers' beacon (who watches whom): used by no game but this one (1 the boats, 9 the toy weapons, 15 who plays what). */
export const BEACON = 11;
/** The tick (a whole count of TICKs of the shared clock) nearest to `now` (ms) whose last 12 bits are `t12`. */
export const tickNear = (t12, now) => { const here = Math.floor(now / TICK); return t12 + 4096 * Math.round((here - t12) / 4096); };

// ------------------------------------------------------------------------------------------------------ the film
// §15.4: a player's samples played back about 0.65 s late — where the robot was, never guessed ahead (a platformer's
// robot changes its mind too often). Pure: `now` is the shared clock (ms); nothing here reads a browser.
const AT_HEAD = [POSE.TAKE, POSE.USE, POSE.READ];
/** The film of one player: push(message, now) what is heard; at(now, dt) where to draw the robot. */
export class Film {
  constructor() {
    this.samples = new Map(); // absolute tick → { tick, room, x, y, pose, face }
    this.heads = []; // [{ tick, room, bits, gear, found, done }] in the order of their ticks: what of it is taken, held, found
    this.t = null; // the playback clock (ms of the shared clock)
    this.delay = 650;
    this.newest = -Infinity; // the newest tick held
    this.grew = false; // (the delay grows at most once per message)
    this.aheadSince = null;
    this.heardAt = -Infinity; // (shared ms) when the last message came
    this.lastPose = null;
  }

  /**
   * A message heard (readTold's), at shared time `now` (ms) → whether it was taken. Not taken: one whose newest sample
   * lies further behind than the playback keeps (a tick far from the shared clock — a forged one): it would be
   * forgotten as it came, and leave a player with nothing to draw.
   */
  push(m, now) {
    if (!m) return false;
    const abs = tickNear(m.tick, now);
    if (abs * TICK < now - this.delay - 5000) return false;
    this.heardAt = now; this.grew = false;
    for (let i = 0; i < 4; i++) {
      const tick = abs - 3 + i, s = m.samples[i];
      let room = m.room;
      if (i < m.split) {
        // (before the split: the room of the newest sample already held before it — none: it is dropped)
        let before = null;
        for (const [k, q] of this.samples) if (k < tick && (!before || k > before.tick)) before = q;
        if (!before || before.room === m.room) continue;
        room = before.room;
      }
      this.samples.set(tick, { tick, room, x: s.x, y: s.y, pose: s.pose, face: s.face });
      if (tick > this.newest) this.newest = tick;
    }
    // (the headers take effect at the gesture that caused them — a TAKE, a USE, a READ — else at the newest sample)
    let at = abs;
    for (let i = 0; i < 4; i++) if (AT_HEAD.includes(m.samples[i].pose)) { at = abs - 3 + i; break; }
    const head = { tick: at, room: m.room, bits: m.bits, gear: m.gear, found: m.found, done: m.done };
    const j = this.heads.findIndex((h) => h.tick > at);
    if (j < 0) this.heads.push(head); else this.heads.splice(j, 0, head);
    this.lastPose = m.samples[3].pose;
    return true;
  }

  /** The header in force at tick `k` (the latest at or before it; the first of all if none). */
  headAt(k) {
    let h = this.heads[0] || null;
    for (const q of this.heads) { if (q.tick <= k) h = q; else break; }
    return h;
  }

  /**
   * Where to draw the robot at shared time `now` (ms), `dt` (s) of real time after the last call: { room, x, y,
   * pose, face, bits, gear, found, done, t (the playback clock, ms), dry (ms with nothing newer), tick }, or null.
   */
  at(now, dt = 0) {
    if (this.newest === -Infinity) return null;
    // ---- the playback clock: real speed, steered within ±10 % towards now − delay; it jumps only when more than
    // 1.5 s behind; it never runs backwards
    const target = now - this.delay;
    if (this.t === null) this.t = target;
    else {
      const step = Math.max(0, dt) * 1000, err = target - (this.t + step);
      if (err > 1500) this.t = target;
      else this.t += step + Math.max(-0.1 * step, Math.min(0.1 * step, err));
    }
    // ---- the delay: longer when the playback comes within 30 ms of the newest sample (once a message); shorter by
    // 1 % of real time while for 3 s the newest stayed 250 ms ahead; between 450 ms and 2 s
    const ahead = this.newest * TICK - this.t;
    if (ahead < 30 && !this.grew) { this.delay += 60; this.grew = true; }
    if (ahead > 250) { if (this.aheadSince === null) this.aheadSince = now; else if (now - this.aheadSince > 3000) this.delay -= 0.01 * Math.max(0, dt) * 1000; } else this.aheadSince = null;
    this.delay = Math.min(2000, Math.max(450, this.delay));
    // ---- forget what is more than 5 s behind the playback
    const old = Math.floor((this.t - 5000) / TICK);
    for (const k of this.samples.keys()) if (k < old) this.samples.delete(k);
    while (this.heads.length > 1 && this.heads[1].tick < old) this.heads.shift();
    // ---- the two samples about the playback clock
    const kf = this.t / TICK, k0 = Math.floor(kf);
    let a = null, b = null;
    for (const [k, q] of this.samples) { if (k <= k0 && (!a || k > a.tick)) a = q; if (k > k0 && (!b || k < b.tick)) b = q; }
    if (!a) a = b; // (the playback is earlier than anything held: the first sample, held)
    if (!a) return null;
    let x = a.x, y = a.y, pose = a.pose, face = a.face, room = a.room, tick = a.tick;
    const dry = b ? 0 : Math.max(0, this.t - this.newest * TICK);
    if (b && a !== b) {
      const span = b.tick - a.tick, f = Math.min(1, Math.max(0, (kf - a.tick) / span));
      const glide = a.room === b.room && Math.hypot(b.x - a.x, b.y - a.y) <= 40 * span && !(a.pose === POSE.HURT && b.pose === POSE.BACK);
      if (glide) { x = a.x + (b.x - a.x) * f; y = a.y + (b.y - a.y) * f; if (f >= 0.5) { pose = b.pose; face = b.face; tick = b.tick; } }
      else if (span === 1 && f >= 0.5) { x = b.x; y = b.y; pose = b.pose; face = b.face; room = b.room; tick = b.tick; } // (another room, or put back: the second from half-way)
      // (a hole that cannot be bridged: the robot holds)
    }
    const h = this.headAt(Math.floor(kf)) || {};
    return { room, x, y, pose, face, bits: h.bits ?? 0, gear: h.gear ?? 0, found: h.found ?? 0, done: h.done ?? 0, t: this.t, dry, tick };
  }
}

// ---------------------------------------------------------------------------------------------------- the director
// §15.5: which player the big screen shows — a pure function, the same for everybody standing there.
export const SLOT = 20000; // ms: each in turn, twenty seconds
/**
 * players: [{ id, state ('live' | 'away' | 'up'), onMap (ms on the map), still (ms standing still), dark (in a dark
 * zone without the lamp) }]; events: [{ id, at (shared ms), what }] — one of the eight found, or the switch; `now`
 * shared ms. → the id featured, or null. 1. who found one of the eight (or the switch) less than 15 s ago — the
 * latest such — if still live; 2. else, by visitor id, the live ones worth looking at (all of them if none is),
 * each in turn: eligible[floor(now / 20 s) mod n].
 */
export function featured(players, now, events = []) {
  const live = players.filter((p) => p.state === 'live').sort((a, b) => a.id - b.id);
  if (!live.length) return null;
  let best = null;
  for (const e of events) if (now - e.at < 15000 && e.at <= now && live.some((p) => p.id === e.id) && (!best || e.at > best.at || (e.at === best.at && e.id > best.id))) best = e;
  if (best) return best.id;
  const worth = live.filter((p) => !(p.onMap > 5000) && !(p.still > 20000) && !p.dark), list = worth.length ? worth : live;
  return list[Math.floor(now / SLOT) % list.length].id;
}

/** How long everybody near says who left it on (ms): the marquee, the screen's banner, the headframe's bulbs (§12). */
export const LEFT_ON = 60000;
/**
 * Who left it on (§12): a player whose messages turned `done` to 1 — known from the ear's events, kept the minute
 * though the ear lets go of the headers that brought it after a few seconds. Pure: `prev` what it said last ({ key,
 * id, at (shared ms) } or null), `events` the ear's, `now` shared ms → { key, id, at } or null.
 */
export function leftOnOf(prev, events, now) {
  let cur = prev;
  for (const e of events) if (e.what === 'switch' && now - e.at < LEFT_ON && e.at <= now + 5000 && (!cur || e.at > cur.at)) cur = { key: `${e.id}:${e.at}`, id: e.id, at: e.at };
  return cur && now - cur.at < LEFT_ON && now >= cur.at - 5000 ? cur : null;
}

// ------------------------------------------------------------------------------------------------------ the ear
// §15.3: what every browser with the switch on hears of those down there — a film for each player, who watches
// whom (the beacons), what was found (one of the eight, the switch). Pure: the page feeds it from its presence
// (Under.js); `now` is the shared clock (ms).
export const LIVE = 2500, GONE = 15000;
/** The watched visitor a beacon names, or null. */
export const readBeacon = (d) => (Array.isArray(d) && d.length >= 1 && Number.isInteger(d[0]) && d[0] > 0 ? d[0] : null);
export class Ear {
  /**
   * `darkAt(room, x, y)`: is that point in a dark zone (rules.js)? — for whom the screen would show only the dark;
   * `rooms`, `all`: how many rooms and things the cave has (readTold: a message that says more is not heard).
   */
  constructor({ darkAt = () => false, rooms = 32, all = 127 } = {}) {
    this.films = new Map(); // visitor id → { film, lastMove, mapFrom, kept: Map(what → at), events: [{ id, at, what }] }
    this.beacons = new Map(); // watcher id → { watched, at }
    this.darkAt = darkAt;
    this.limits = { rooms, all };
  }

  /** A player's message (the six numbers after the game's index), heard at `now`. */
  hear(id, d, now) {
    const m = readTold(d, this.limits);
    if (!m) return null;
    let p = this.films.get(id);
    if (!p) p = { film: new Film(), lastMove: -Infinity, mapFrom: null, kept: new Map(), events: [] };
    if (!p.film.push(m, now)) return null; // (too old to be drawn: not heard — nor its player, if it has nothing else)
    this.films.set(id, p);
    // (what it does, from its samples in their order: when it last moved, since when it looks at its map)
    const ticks = [...p.film.samples.keys()].sort((a, b) => a - b);
    let prev = null;
    p.mapFrom = null;
    for (const k of ticks) {
      const s = p.film.samples.get(k);
      if (prev && prev.tick === k - 1 && (Math.abs(s.x - prev.x) > 0.5 || Math.abs(s.y - prev.y) > 0.5 || s.room !== prev.room)) p.lastMove = Math.max(p.lastMove, k * TICK);
      if (s.pose === POSE.MAP) { if (p.mapFrom === null) p.mapFrom = k * TICK; } else p.mapFrom = null;
      prev = s;
    }
    if (p.lastMove === -Infinity && ticks.length) p.lastMove = ticks[0] * TICK;
    // (one of the eight found, or the switch: from its headers in the order of their ticks — whatever the order they
    // came in —, each kept a minute here, whatever the film forgets: it lets go of its headers 5 s behind its playback,
    // and the screen features a finder 15 s. Heard again — a header that came late, earlier than those around it —, a
    // find keeps its earliest moment; 5 s later or more, it is found anew: the cave started over)
    const kept = p.kept, mark = (what, at) => { const was = kept.get(what); if (was === undefined || at < was || at - was >= 5000) kept.set(what, at); };
    for (let i = 1; i < p.film.heads.length; i++) {
      const a = p.film.heads[i - 1], b = p.film.heads[i], got = b.gear & ~a.gear;
      if (got) for (let n = 0; n < 8; n++) if ((got >> n) & 1) mark(n + 1, b.tick * TICK);
      if (b.done && !a.done) mark('switch', b.tick * TICK);
    }
    for (const [what, at] of kept) if (now - at >= LEFT_ON) kept.delete(what);
    p.events = [...kept].map(([what, at]) => ({ id, at, what }));
    return m;
  }

  /** A watcher's beacon: `watcher` watches the visitor `d[0]`. */
  beacon(watcher, d, now) { const w = readBeacon(d); if (w) this.beacons.set(watcher, { watched: w, at: now }); }

  /** A visitor left the room (or the page): its film is dropped, its beacon too. */
  leave(id) { this.films.delete(id); this.beacons.delete(id); }

  /** Those down there: [{ id, film, room, found, gear, done, state ('live' | 'away' | 'up'), onMap, still, dark }], by visitor id. */
  players(now) {
    const out = [];
    for (const [id, p] of this.films) {
      const f = p.film, silent = now - f.heardAt;
      if (silent > GONE) { this.films.delete(id); continue; }
      const newest = f.samples.get(f.newest), h = f.heads[f.heads.length - 1] || {};
      // (live: heard lately, and something to draw — a message whose tick lay far behind the shared clock has its
      // samples forgotten at once: no room, nothing to show)
      const state = f.lastPose === POSE.UP ? 'up' : silent <= LIVE && newest ? 'live' : 'away';
      out.push({ id, film: f, room: newest ? newest.room : -1, found: h.found ?? 0, gear: h.gear ?? 0, done: h.done ?? 0, state,
        onMap: p.mapFrom === null ? 0 : f.newest * TICK - p.mapFrom, still: f.newest * TICK - p.lastMove, dark: !!newest && !(h.gear & 4) && this.darkAt(newest.room, newest.x, newest.y), events: p.events });
    }
    return out.sort((a, b) => a.id - b.id);
  }

  /** What was found lately by those down there: [{ id, at, what }]. */
  events() { const list = []; for (const p of this.films.values()) list.push(...p.events); return list; }

  /** Who watches the visitor `id` (heard within 2.5 s): their ids. */
  watchers(id, now) { const list = []; for (const [w, b] of this.beacons) { if (now - b.at > LIVE) { if (now - b.at > GONE) this.beacons.delete(w); continue; } if (b.watched === id) list.push(w); } return list.sort((a, b) => a - b); }
}
