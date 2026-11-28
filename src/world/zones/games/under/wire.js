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
/** The six numbers a player told (after the game's own index), or null. */
export function readTold(d) {
  if (!Array.isArray(d) || d.length < 6 || !d.slice(0, 6).every((v) => Number.isInteger(v) && v >= 0 && v < 1 << 23)) return null;
  const [A, B] = [d[4], d[5]];
  return { room: A & 31, bits: (A >> 5) & 1023, gear: (A >> 15) & 255,
    tick: B & 4095, split: (B >> 12) & 3, found: (B >> 14) & 127, done: (B >> 21) & 1,
    samples: d.slice(0, 4).map((v) => ({ x: (v & 511) / 2, y: ((v >> 9) & 511) / 2, pose: (v >> 18) & 15, face: (v >> 22) & 1 ? -1 : 1 })) };
}
/** The six numbers of a message: the strip of four samples ({ samples, room, split } of rules.stripOf), the room's bits, the gear, found, done. */
export const tellOf = ({ samples, room, split }, bits, gear, found, done) => [...samples.map(packSample), packA(room, bits, gear), packB(samples[3].tick, split, found, done)];
/** The relay's kind of the watchers' beacon (who watches whom): used by no game but this one (1 the boats, 9 the toy weapons, 15 who plays what). */
export const BEACON = 11;
/** The tick (a whole count of TICKs of the shared clock) nearest to `now` (ms) whose last 12 bits are `t12`. */
export const tickNear = (t12, now) => { const here = Math.floor(now / TICK); return t12 + 4096 * Math.round((here - t12) / 4096); };
