// The corrupted machines. Plain data: a family is a body (drawn by the page: ../play/Monsters.js knows the shapes
// by `shape`, drawn `scale` times the size of the recipe) and a way to fight (the rules know the kinds of `attack`).
// Numbers are those of level 1.
//
//   bite   it comes to `reach` m, winds up `windup` s (it is seen doing so), then hits who is still there
//   shot   it keeps between `min` and `max` m, winds up, then throws something: `speed` m/s, up to `range` m
//   slam   it comes to `reach` m, winds up — a ring on the ground shows where —, then strikes all within `radius` m
//
// A Guardian (`boss`) is one of a kind: besides its `attack` it throws a `volley` (`n` shots in a fan) at who keeps
// away; at shares of its health (`phases`) it calls other machines to it (`adds`: [family, how many, …]); under a
// last share (`enrage`) everything it does comes `times` as fast. It is not thrown back, and shock does not stop it.
// `livery`: the colour of its plating ([r, g, b] times the model's own), when it is not the Guardians' violet.
export const MONSTERS = {
  spider: { name: 'Skitter', shape: 'spider', scale: 0.68, hp: 52, speed: 6.4, radius: 0.6, height: 0.62, xp: 8, aggro: 24,
    attack: { kind: 'bite', reach: 1.7, windup: 0.45, damage: [5, 8], every: 1.5 } },
  drone: { name: 'Watcher', shape: 'drone', scale: 0.9, hp: 44, speed: 5.2, radius: 0.55, height: 0.8, fly: 2.1, xp: 10, aggro: 28,
    attack: { kind: 'shot', min: 9, max: 16, windup: 0.65, damage: [8, 11], every: 2.8, speed: 17, range: 32, radius: 0.35 } },
  golem: { name: 'Crusher', shape: 'golem', scale: 1, hp: 190, speed: 3.6, radius: 0.95, height: 1.9, xp: 24, aggro: 22,
    attack: { kind: 'slam', reach: 3, radius: 3.8, windup: 0.95, damage: [16, 22], every: 2.8 } },
  // (the later lands' own: a walker that shoots — it keeps its distance on foot —, and a flier with a gun: two quick shots)
  gunner: { name: 'Stalker', shape: 'gunner', scale: 0.8, hp: 58, speed: 5.4, radius: 0.6, height: 0.9, xp: 12, aggro: 30,
    attack: { kind: 'shot', min: 8, max: 15, windup: 0.55, damage: [9, 12], every: 2.4, speed: 20, range: 34, radius: 0.35 } },
  raider: { name: 'Raider', shape: 'raider', scale: 0.95, hp: 56, speed: 6, radius: 0.6, height: 0.8, fly: 2.4, xp: 14, aggro: 30,
    attack: { kind: 'shot', min: 10, max: 18, windup: 0.5, damage: [6, 8], every: 1.6, speed: 22, range: 36, radius: 0.3 } },
  warden: { name: 'The Warden', shape: 'golem', scale: 2.3, boss: true, hp: 3000, speed: 3.2, radius: 2, height: 4.2, xp: 420, aggro: 30,
    attack: { kind: 'slam', reach: 5.5, radius: 7.5, windup: 1.3, damage: [28, 36], every: 3.6 },
    volley: { kind: 'volley', n: 5, spread: 0.6, min: 8, windup: 1, damage: [8, 11], every: 5.5, speed: 16, range: 42, radius: 0.45 },
    phases: [{ at: 0.66, adds: ['spider', 3] }, { at: 0.33, adds: ['spider', 2, 'drone', 2] }], enrage: { at: 0.25, times: 1.35 } },
  // (the Frost Hollow's: slower, its blow wider, more of what it throws — and what it calls flies)
  icebreaker: { name: 'The Icebreaker', shape: 'brute', scale: 2.5, boss: true, hp: 3200, speed: 3, radius: 2.1, height: 4.5, xp: 520, aggro: 32, livery: [0.5, 0.95, 1.4],
    attack: { kind: 'slam', reach: 5.8, radius: 8.5, windup: 1.45, damage: [30, 38], every: 3.9 },
    volley: { kind: 'volley', n: 7, spread: 0.9, min: 8, windup: 1.1, damage: [8, 11], every: 5, speed: 14, range: 44, radius: 0.45 },
    phases: [{ at: 0.7, adds: ['gunner', 3] }, { at: 0.4, adds: ['golem', 1, 'drone', 2] }], enrage: { at: 0.25, times: 1.35 } },
  // (the Overgrowth's: quicker, and it calls swarms)
  gardener: { name: 'The Gardener', shape: 'golem', scale: 2.2, boss: true, hp: 3000, speed: 3.9, radius: 1.9, height: 4, xp: 640, aggro: 30, livery: [0.6, 1.3, 0.45],
    attack: { kind: 'slam', reach: 5.2, radius: 7, windup: 1.1, damage: [26, 34], every: 3 },
    volley: { kind: 'volley', n: 5, spread: 0.5, min: 8, windup: 0.9, damage: [8, 11], every: 4.5, speed: 17, range: 40, radius: 0.45 },
    phases: [{ at: 0.75, adds: ['spider', 5] }, { at: 0.5, adds: ['spider', 5] }, { at: 0.25, adds: ['spider', 4, 'drone', 2] }], enrage: { at: 0.2, times: 1.4 } },
  // (the Shattered Peaks': the largest, the slowest — its blow reaches far)
  quarrymaster: { name: 'The Quarrymaster', shape: 'golem', scale: 2.9, boss: true, hp: 3800, speed: 2.7, radius: 2.4, height: 5.2, xp: 780, aggro: 32, livery: [1.35, 0.75, 0.35],
    attack: { kind: 'slam', reach: 6.5, radius: 10, windup: 1.6, damage: [34, 44], every: 4.2 },
    volley: { kind: 'volley', n: 3, spread: 0.3, min: 10, windup: 1.2, damage: [12, 16], every: 4.5, speed: 20, range: 48, radius: 0.6 },
    phases: [{ at: 0.6, adds: ['golem', 2] }, { at: 0.3, adds: ['golem', 2, 'drone', 2] }], enrage: { at: 0.25, times: 1.3 } },
  // (the Silent City's: it fights from afar — a wide fan, often — and never alone)
  overseer: { name: 'The Overseer', shape: 'brute', scale: 2.5, boss: true, hp: 3400, speed: 3.3, radius: 2.1, height: 4.5, xp: 950, aggro: 36, livery: [1.4, 0.45, 1.05],
    attack: { kind: 'slam', reach: 5.5, radius: 8, windup: 1.25, damage: [30, 38], every: 3.6 },
    volley: { kind: 'volley', n: 9, spread: 1.2, min: 7, windup: 0.95, damage: [9, 12], every: 3.8, speed: 17, range: 46, radius: 0.45 },
    phases: [{ at: 0.75, adds: ['raider', 3] }, { at: 0.5, adds: ['golem', 1, 'gunner', 2] }, { at: 0.25, adds: ['spider', 5, 'raider', 2] }], enrage: { at: 0.25, times: 1.35 } },
};
