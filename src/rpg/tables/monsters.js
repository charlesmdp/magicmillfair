// The corrupted machines. Plain data: a family is a body (drawn by the page: ../play/Monsters.js knows the shapes
// by `shape`, drawn `scale` times the size of the recipe) and a way to fight (the rules know the kinds of `attack`).
// Numbers are those of level 1.
//
//   bite   it comes to `reach` m, winds up `windup` s (it is seen doing so), then hits who is still there
//   shot   it keeps between `min` and `max` m, winds up, then throws something: `speed` m/s, up to `range` m
//   slam   it comes to `reach` m, winds up — a ring on the ground shows where —, then strikes all within `radius` m
//   blast  it comes to `reach` m, winds up — a ring —, and bursts: all within `radius` m are struck, and it is no more
//          (one that bursts leaves nothing: neither experience nor a component)
//   mortar it throws `n` shells over whatever is in the way: they come down `delay` s later where its target stood and
//          within `scatter` m of there, each striking all within `radius` m (rings say where)
//   charge within `max` m and in sight it sets itself for `windup` s — a lane on the ground, `length` m long and
//          `width` m either side, says where —, then runs it at `speed` m/s, striking once whoever is in it; what stops
//          a walker stops it short, and then it is `dazed` s without moving; between two it keeps `keep` m off
//   leap   within `max` m and in sight it winds up, then is `air` s in the air (`high` m at the most) and comes down
//          where its target stood — or `hop` m towards it, for one that only hops —, striking all within `radius` m;
//          it leaps onto anything that is no more than `climb` m higher or lower (6 m unless said: no ledge stops it)
//   beam   it keeps between `min` and `max` m, draws a line `range` m long for `windup` s, then fires along it: who
//          still stands within `width` m of the line, in its sight, is struck
//   mend   it keeps between `min` and `max` m of who it flees, and every so often gives the worst hurt machine within
//          `range` m back `heal` of its health
//   spawn  it makes `n` machines of `family` (`small` times their size) every so often, never more than `most` at a
//          time; they are its own: they fall when it does, and leave nothing
// `from`: the share of its height what it throws leaves from (and it looks from there). `fixed`: it stands where it
// was put — nothing moves it. `turn`: radians a second — it faces where it wants to only that fast. `guard`: what
// comes from in front of it (`cos`: of the half angle) is worth only `takes` of itself — except while it winds up or
// recovers, while it is shocked, and what burns it already.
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
  // ---- ten that fight each its own way (the lands' own: tables/territories.js says which land has which)
  // (it stands where it was put: quick shots at who it sees — break its sight, or bring it down)
  sentry: { name: 'Sentry', shape: 'sentry', scale: 1, fixed: true, hp: 110, speed: 0, radius: 0.9, height: 1.2, xp: 14, aggro: 34,
    attack: { kind: 'shot', from: 0.8, min: 0, max: 30, windup: 0.3, damage: [5, 7], every: 0.45, speed: 26, range: 38, radius: 0.3 } },
  // (it stands too, far back, and throws over anything: three rings on the ground say where its shells come down)
  bombard: { name: 'Bombard', shape: 'bombard', scale: 1.15, fixed: true, hp: 130, speed: 0, radius: 1, height: 1.3, xp: 18, aggro: 40,
    attack: { kind: 'mortar', min: 0, max: 38, windup: 0.8, n: 3, scatter: 4.5, delay: 1.5, radius: 2.4, damage: [14, 19], every: 4.2 } },
  // (it stands, and makes Skitters for as long as it stands: what it made falls with it)
  fabricator: { name: 'Fabricator', shape: 'fabricator', scale: 1.5, fixed: true, hp: 260, speed: 0, radius: 1.4, height: 0.8, xp: 30, aggro: 30,
    attack: { kind: 'spawn', family: 'spider', n: 2, most: 4, small: 0.8, windup: 1.2, every: 5 } },
  // (it rolls at who it hunts and bursts — a ring says so —: bring it down first, or be elsewhere when it does)
  roller: { name: 'Roller', shape: 'roller', scale: 1, hp: 30, speed: 7.8, radius: 0.6, height: 1.1, xp: 9, aggro: 26,
    attack: { kind: 'blast', reach: 2.4, radius: 3.6, windup: 0.6, damage: [20, 26], every: 1 } },
  // (a blade on its edge: it sets itself — a lane on the ground says where it will go —, then goes, fast and
  // straight, through whoever is in the lane; what stops a walker stops it, and then it is dazed)
  ripper: { name: 'Ripper', shape: 'ripper', scale: 1, hp: 80, speed: 5.2, radius: 0.7, height: 1.5, xp: 16, aggro: 28,
    attack: { kind: 'charge', max: 15, keep: 7, windup: 0.8, length: 19, speed: 21, width: 1.1, damage: [15, 20], every: 3.4, rest: 0.5, dazed: 1.8 } },
  // (the old war's: plated in front — what comes from there is turned aside, unless it is firing —, slow to turn; its
  // gun draws a line on the ground before it fires along it)
  crawler: { name: 'Crawler', shape: 'crawler', scale: 1, hp: 260, speed: 2.8, radius: 1.5, height: 1.7, xp: 30, aggro: 30, turn: 1.1, guard: { cos: 0.35, takes: 0.3 },
    attack: { kind: 'beam', from: 0.7, min: 5, max: 24, windup: 1.2, range: 34, width: 0.9, damage: [22, 28], every: 4, rest: 1 } },
  // (they fly, they come in swarms, each sting is small: nowhere is out of their reach)
  stinger: { name: 'Stinger', shape: 'stinger', scale: 0.8, hp: 26, speed: 7.4, radius: 0.45, height: 0.7, fly: 1.5, xp: 6, aggro: 30,
    attack: { kind: 'bite', reach: 1.5, windup: 0.3, damage: [3, 5], every: 1.1 } },
  // (it leaps: a ring says where it comes down — on a shelf as well as anywhere: no ledge keeps it off)
  pouncer: { name: 'Pouncer', shape: 'pouncer', scale: 1, hp: 72, speed: 5.8, radius: 0.75, height: 0.9, xp: 15, aggro: 28,
    attack: { kind: 'leap', max: 14, keep: 6, windup: 0.45, air: 0.8, high: 3.4, radius: 2.6, damage: [13, 17], every: 3.2, rest: 0.7 } },
  // (it fights nobody: it mends the machines round it — bring it down first)
  mender: { name: 'Mender', shape: 'mender', scale: 1, hp: 54, speed: 5.4, radius: 0.55, height: 0.9, fly: 1.7, xp: 14, aggro: 30,
    attack: { kind: 'mend', min: 11, max: 20, range: 18, heal: 0.3, windup: 0.7, every: 2.6 } },
  // (a block that only gets about by throwing itself: short heavy hops, one after the other, each landing with a blow)
  thumper: { name: 'Thumper', shape: 'thumper', scale: 1, hp: 150, speed: 1, radius: 0.9, height: 1.6, xp: 22, aggro: 26,
    attack: { kind: 'leap', max: 26, hop: 6.5, climb: 1, windup: 0.35, air: 0.55, high: 2.2, radius: 2.4, damage: [10, 14], every: 1.5, rest: 0.35 } },
  // (a root of the corruption — it stands at a place of the land (zone.sites: a `node`) and makes Skitters; with it
  // falls a share of the land's Guardian's health: tables/tuning.js)
  node: { name: 'Root of the Corruption', shape: 'node', scale: 1, fixed: true, node: true, hp: 420, speed: 0, radius: 1.1, height: 3, xp: 40, aggro: 32,
    attack: { kind: 'spawn', family: 'spider', n: 2, most: 4, small: 0.8, windup: 1.4, every: 6 } },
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
