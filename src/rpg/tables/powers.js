// The powers. Plain data: what each one costs, how often, what it does — the rules (../core/instance.js) know the
// kinds (`kind`), not the powers; a new power of a known kind is a new entry here and nothing else.
//
//   bolt      something thrown where one aims: `speed` m/s, up to `range` m, as wide as `radius`; `blast`: it bursts
//             and hits all within so many metres
//   cone      at once, all within `reach` m and `angle` degrees either side of where one aims; `push`: thrown back
//   strike    where one points on the ground (up to `range` m), after `delay` s: all within `blast` m; `zone`: the
//             ground then burns — { radius, time, dps }
//   detonate  every machine on fire within `range` m bursts: `damage`, and what its fire had left to do times `rest`
//
// damage: [from, to] at level 1. burn: the chance (0 to 1) to set on fire. gain: energy back when it hits.
export const POWERS = {
  ember: { name: 'Ember', cls: 'pyro', kind: 'bolt', element: 'fire', cost: 0, cooldown: 0.3, damage: [10, 14], speed: 52, range: 45, radius: 0.45, burn: 0.2, gain: 2,
    says: 'A dart of fire. Costs nothing; each hit gives a little energy back.' },
  fireball: { name: 'Fireball', cls: 'pyro', kind: 'bolt', element: 'fire', cost: 18, cooldown: 2.5, damage: [34, 46], speed: 32, range: 48, radius: 0.6, blast: 4.5, burn: 1, push: 3,
    says: 'Bursts where it lands and sets everything there on fire.' },
  flamewave: { name: 'Flame Wave', cls: 'pyro', kind: 'cone', element: 'fire', cost: 16, cooldown: 6, damage: [28, 38], reach: 11, angle: 40, burn: 1, push: 8,
    says: 'A sheet of flame in front of you: burns and throws back what is close.' },
  meteor: { name: 'Meteor', cls: 'pyro', kind: 'strike', element: 'fire', cost: 35, cooldown: 11, damage: [85, 115], range: 38, blast: 6.5, delay: 0.85, push: 6, burn: 1, zone: { radius: 5, time: 4, dps: 12 },
    says: 'Falls where you point, a moment later. The ground keeps burning.' },
  combust: { name: 'Combustion', cls: 'pyro', kind: 'detonate', element: 'fire', cost: 20, cooldown: 8, damage: [22, 30], range: 22, rest: 2.5, blast: 3,
    says: 'Every machine on fire near you bursts — the longer it still had to burn, the harder.' },
};

/** The classes: what a shell of that kind starts with, in which hand. (Six powers are worn: 0 and 1 the two buttons of the mouse, 2 to 4 the keys 1 2 3, 5 the key F.) */
export const CLASSES = {
  pyro: { name: 'Pyromancer', color: 0xff7a2e, slots: ['ember', 'fireball', 'flamewave', 'meteor', 'combust', null] },
};
