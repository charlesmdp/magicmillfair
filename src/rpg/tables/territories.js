// The territories: where the machines are. Plain data. `box`: [x0, z0, x1, z1] in the world; the camps are put in it
// by the rules from the seed of the instance (../core/instance.js) — never twice the same pack in the same place.
//   camps: `apart` m between two, `max` of them, none nearer than `inside` m to the edge of the box (a fight wants
//          room behind it: a few steps out of the box is the town, where everything lets go — tuning.js, `edge`)
//   packs: [[weight, [[family, at least, at most], …]], …]   what a camp may hold
//   boss: the Guardian of the territory — it holds the camp furthest from the way in; `core`: what it yields the
//         first time it falls (kept by the hero: the cores open the way to the heart of the machine)
export const TERRITORIES = {
  west: {
    name: 'The West Wilds', level: [1, 3], box: [-252, -165, -186, 165], entry: { x: -176, z: -52, yaw: 1.57 },
    camps: { apart: 36, max: 14, inside: 6 },
    packs: [
      [3, [['spider', 4, 6]]],
      [2, [['drone', 3, 4]]],
      [3, [['spider', 3, 5], ['drone', 2, 3]]],
      [1, [['spider', 8, 11]]],
      [2, [['golem', 1, 2], ['spider', 3, 4]]],
      [1, [['golem', 2, 2], ['drone', 2, 3]]],
    ],
    boss: { family: 'warden', level: 4, core: 'ember' },
  },
};

/** The cores the Guardians yield, by what they are called. */
export const CORES = { ember: 'Ember Core' };
