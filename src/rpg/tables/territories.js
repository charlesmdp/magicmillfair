// The territories: where the machines are. Plain data. None is in the Oasis: each is a land of its own, away from
// the island, made from a seed (`zone`: ../core/zone.js — its `box`, where the machines hunt, and its `entry`, where
// one arrives, come from the land), reached through a rift in the town. The camps are put on it by the rules from
// the seed of the instance (../core/instance.js) — never twice the same pack in the same place.
//   zone:  `seed`, `size` (m: the side of the land), `at` ([x, z]: its middle — far out over the sea, east of the
//          island: nothing of the fair is there), `floor` (m: how high its ground lies), `dunes` (m: how much it
//          rolls), `hills` (how many), `rocks` (how many clusters of them)
//   look:  how the page shows it (../play/Zone.js) — `palette` (colours of its ground and its stone, as light before
//          the tone curve), `fog` ([r, g, b, how many times as thick as the Oasis's]), `vein` (the corruption in its
//          ground), `gate` ({ x, z }: where its rift stands in the Oasis)
//   camps: `apart` m between two, `max` of them, none nearer than `inside` m to the edge of the box
//   packs: [[weight, [[family, at least, at most], …]], …]   what a camp may hold
//   boss: the Guardian of the territory — it holds the camp furthest from the way in; `core`: what it yields the
//         first time it falls (kept by the hero: the cores open the way to the heart of the machine)
export const TERRITORIES = {
  ash: {
    name: 'The Ash Flats', level: [1, 3],
    zone: { seed: 7, size: 400, at: [6000, 0], floor: 12, dunes: 2.6, hills: 7, rocks: 26 },
    look: {
      palette: { sand: [0.34, 0.2, 0.1], pale: [0.5, 0.36, 0.2], ash: [0.14, 0.13, 0.14], rock: [0.2, 0.12, 0.09], stone: [0.22, 0.13, 0.1] },
      fog: [0.6, 0.44, 0.33, 1.3], vein: [0.75, 0.12, 1], gate: { x: -176, z: -52 },
    },
    camps: { apart: 36, max: 16, inside: 6 },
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
