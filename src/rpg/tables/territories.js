// The territories: where the machines are. Plain data. `box`: [x0, z0, x1, z1] in the world; the camps are put in it
// by the rules from the seed of the instance (../core/instance.js) — never twice the same pack in the same place.
//   packs: [[weight, [[family, at least, at most], …]], …]   what a camp may hold
//   boss: the Guardian of the territory — it holds the camp furthest from the way in; `core`: what it yields the
//         first time it falls (kept by the hero: the cores open the way to the heart of the machine)
export const TERRITORIES = {
  west: {
    name: 'The West Wilds', level: [1, 3], box: [-252, -165, -186, 165], entry: { x: -176, z: -52, yaw: 1.57 },
    camps: { apart: 36, max: 14 },
    packs: [
      [3, [['spider', 3, 5]]],
      [2, [['drone', 2, 3]]],
      [3, [['spider', 2, 4], ['drone', 1, 2]]],
      [1, [['spider', 6, 8]]],
      [2, [['golem', 1, 2], ['spider', 1, 3]]],
      [1, [['golem', 1, 1], ['drone', 2, 2]]],
    ],
    boss: { family: 'warden', level: 4, core: 'ember' },
  },
};

/** The cores the Guardians yield, by what they are called. */
export const CORES = { ember: 'Ember Core' };
