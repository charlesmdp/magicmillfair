// The corrupted machines. Plain data: a family is a body (drawn by the page: ../play/Monsters.js knows the shapes
// by `shape`, drawn `scale` times the size of the recipe) and a way to fight (the rules know the kinds of `attack`).
// Numbers are those of level 1.
//
//   bite   it comes to `reach` m, winds up `windup` s (it is seen doing so), then hits who is still there
//   shot   it keeps between `min` and `max` m, winds up, then throws something: `speed` m/s, up to `range` m
export const MONSTERS = {
  spider: { name: 'Skitter', shape: 'spider', scale: 0.68, hp: 30, speed: 6.4, radius: 0.6, height: 0.62, xp: 8, aggro: 24,
    attack: { kind: 'bite', reach: 1.7, windup: 0.45, damage: [5, 8], every: 1.5 } },
  drone: { name: 'Watcher', shape: 'drone', scale: 0.9, hp: 24, speed: 5.2, radius: 0.55, height: 0.8, fly: 2.1, xp: 10, aggro: 28,
    attack: { kind: 'shot', min: 9, max: 16, windup: 0.65, damage: [8, 11], every: 2.8, speed: 17, range: 32, radius: 0.35 } },
};
