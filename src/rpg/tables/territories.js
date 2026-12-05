// The territories: where the machines are. Plain data. None is in the Oasis: each is a land of its own, away from
// the island, made from a seed (`zone`: ../core/zone.js — its `box`, where the machines hunt, and its `entry`, where
// one arrives, come from the land), reached through its own rift in the town. The camps are put on it by the rules
// from the seed of the instance (../core/instance.js) — never twice the same pack in the same place.
//   zone:  `seed`, `size` (m: the side of the land), `at` ([x, z]: its middle — far out over the sea, east of the
//          island: nothing of the fair is there, and no land shows from another), `floor` (m: how high its ground
//          lies), `dunes` (m: how much it rolls), `hills` (how many; `high`, `wide`: how high and how wide, m),
//          `rocks` (how many clusters of them), `lake` (a frozen one: `r` m), `trees` (`groves` of `each` [least,
//          most], `spread` m wide, of `kinds` sorts), `decor` (`n` small things of `kinds` sorts, only looked at),
//          `city` (streets `street` cells wide round blocks of `block` cells; `open`: the share of the blocks left
//          bare; `plaza`: m of open ground round the middle; `high`: its buildings, from and to, m)
//   look:  how the page shows it (../play/Zone.js) — `palette` (colours of its ground and its stone, as light before
//          the tone curve: `sand` the ground, `pale` its crests, `ash` its patches, `rock` where it is steep, `stone`
//          its rocks, `cap` what lies on top of them, `lake` its ice, `top` what lies on its heights — snow — from
//          `crest` [from, to] m above its floor, `walls` the colours of its buildings), `fog` ([r, g, b, how many times as thick as
//          the Oasis's]), `vein` (the corruption in its ground, and the light of its rift), `gate` ({ x, z }: where
//          its rift stands in the Oasis — the rifts are in a row, west of the mill), `trees` and `decor` (the models
//          of each sort the land has, in public/assets/rpg/lands: `file`, `tall` m), `paint` (a material of those
//          models by its name → another colour), `tint` (its machines' plating is that much of each colour), `far`
//          ({ trees, decor }: m — how far what stands on it is drawn, where its haze is thick enough to hide more)
//   camps: `apart` m between two, `max` of them, none nearer than `inside` m to the edge of the box
//   packs: [[weight, [[family, at least, at most], …]], …]   what a camp may hold
//   garrison: what holds an outpost of the land ([family, at least, at most], …) — a camp of its own, in its yard
//   boss: the Guardian of the territory — it holds the camp furthest from the way in; `core`: what it yields the
//         first time it falls (kept by the hero: the cores open the way to the heart of the machine)
//   needs: the cores that open its rift — the Guardians' of other lands: a land is not reached by being strong
//          enough but by having been elsewhere first (none: its rift is open from the start). `level` is what its
//          machines are worth, not a door: nothing shows it.
//   zone.relief: what one climbs there (../core/zone.js) — `mesas` (table rocks: `n` of them, `wide` m, `rise` m
//          high, each with one of the `ways` up: a ramp, shelves one hops, shelves that want the Spring Legs), a
//          `peak` (terraces one inside the other, of those `radii`, each `rise` m over the one below, a way up
//          each) — and zone.gift: what its vault gives (ABILITIES), by its Guardian
//   zone.sites: its places ([{ kind, name }, …] — ../core/zone.js puts each where there is room, in this order):
//          an `outpost` (a walled yard held by the land's `garrison`, a cache in it), a `beacon` (a stepped tower
//          to climb and light), a `ruin` (what is left of walls, a cache among them), a `cage` (a survivor held
//          by a pack of the land: its name is the survivor's), a `node` (a root of the corruption — a machine that
//          stands there with a pack round it: destroyed, the Guardian is the weaker), a `camp` (survivors hold out
//          there: one rests by its fire — written last, it is put near the way in without moving the others).
//          Trails join them.
// The order they are written in is the order of their rifts.
export const TERRITORIES = {
  ash: {
    name: 'The Ash Flats', says: 'A desert of table rocks', level: [1, 3],
    zone: { seed: 7, size: 400, at: [6000, 0], floor: 12, dunes: 2.6, hills: 7, rocks: 26, trees: { groves: 22, each: [1, 4], spread: 22, kinds: 4 }, decor: { n: 120, kinds: 4 },
      relief: { kind: 'mesas', n: 6, wide: [13, 20], rise: 4.8, ways: ['hop', 'ramp', 'spring', 'hop', 'ramp', 'spring'] }, gift: 'spring',
      sites: [{ kind: 'outpost', name: 'Cinder Redoubt' }, { kind: 'beacon', name: 'The Ember Relay' }, { kind: 'ruin', name: 'The Glass Works' }, { kind: 'outpost', name: 'Slagwatch' }, { kind: 'beacon', name: 'The Ashfall Mast' }, { kind: 'ruin', name: 'The Dry Cistern' },
        { kind: 'cage', name: 'Pim' }, { kind: 'node', name: 'The Cinder Root' }, { kind: 'cage', name: 'Old Rivet' }, { kind: 'camp', name: 'Shade Camp' }] },
    look: {
      palette: { sand: [0.34, 0.2, 0.1], pale: [0.5, 0.36, 0.2], ash: [0.14, 0.13, 0.14], rock: [0.2, 0.12, 0.09], stone: [0.22, 0.13, 0.1] },
      fog: [0.6, 0.44, 0.33, 1.3], vein: [0.75, 0.12, 1], gate: { x: -176, z: -52 },
      trees: [{ file: 'cactus-a.glb', tall: 3.6 }, { file: 'cactus-b.glb', tall: 2.8 }, { file: 'tree-bare-a.glb', tall: 6.5 }, { file: 'tree-bare-b.glb', tall: 5 }],
      decor: [{ file: 'rock-a.glb', tall: 0.8 }, { file: 'rock-b.glb', tall: 1.2 }, { file: 'cactus-c.glb', tall: 1 }, { file: 'log.glb', tall: 0.55 }],
      paint: { Green: [0.13, 0.2, 0.08], LightOrange: [0.6, 0.2, 0.08], Wood: [0.07, 0.05, 0.05], Rock: [0.2, 0.12, 0.09], Mushroom_Top: [0.3, 0.08, 0.05], Mushroom_Bottom: [0.3, 0.21, 0.19] },
    },
    camps: { apart: 36, max: 16, inside: 6 },
    packs: [
      [2, [['spider', 4, 6]]],
      [1, [['drone', 3, 4]]],
      [3, [['spider', 3, 5], ['drone', 2, 3]]],
      [1, [['spider', 8, 11]]],
      [2, [['golem', 1, 2], ['spider', 3, 4]]],
      [1, [['golem', 2, 2], ['drone', 2, 3]]],
      [2, [['roller', 3, 5]]],
      [2, [['roller', 2, 3], ['spider', 3, 4]]],
      [2, [['sentry', 1, 2], ['spider', 3, 5]]],
      [2, [['stinger', 4, 6]]],
      [2, [['thumper', 1, 2], ['drone', 2, 3]]],
      [1, [['sentry', 2, 2], ['roller', 2, 3]]],
    ],
    garrison: [['sentry', 2, 2], ['spider', 3, 4]],
    boss: { family: 'warden', level: 4, core: 'ember' },
  },
  peaks: {
    name: 'The Shattered Peaks', says: 'A mountain to climb', level: [2, 5],
    zone: { seed: 43, size: 400, at: [8600, 0], floor: 14, dunes: 1.1, hills: 0, rocks: 44, trees: { groves: 18, each: [2, 5], spread: 18, kinds: 3 }, decor: { n: 110, kinds: 4 },
      relief: { kind: 'peak', at: [-66, 0], radii: [88, 66, 45, 25], rise: 4.8, ways: ['ramp', 'hop', 'spring', 'spring'] },
      sites: [{ kind: 'outpost', name: 'Scree Gate' }, { kind: 'beacon', name: 'The Windward Mast' }, { kind: 'ruin', name: "Miners' Rest" }, { kind: 'outpost', name: 'The Quarry Fort' }, { kind: 'beacon', name: 'The High Relay' }, { kind: 'ruin', name: 'The Broken Lift' },
        { kind: 'cage', name: 'Tock' }, { kind: 'node', name: 'The Stone Root' }, { kind: 'cage', name: 'Pebble' }, { kind: 'camp', name: 'Cairn Camp' }] },
    look: {
      palette: { sand: [0.1, 0.09, 0.09], pale: [0.19, 0.17, 0.16], ash: [0.055, 0.055, 0.065], rock: [0.085, 0.08, 0.095], stone: [0.15, 0.14, 0.16], cap: [0.6, 0.63, 0.7], top: [0.64, 0.67, 0.74], crest: [7, 13] },
      fog: [0.5, 0.56, 0.68, 0.9], vein: [1, 0.35, 0.08], gate: { x: -176, z: -62 }, tint: [1.2, 0.8, 0.7],
      trees: [{ file: 'pine-a.glb', tall: 8 }, { file: 'pine-b.glb', tall: 9.5 }, { file: 'birch-bare.glb', tall: 7 }],
      decor: [{ file: 'rock-a.glb', tall: 0.9 }, { file: 'rock-b.glb', tall: 1.4 }, { file: 'bush-b.glb', tall: 1 }, { file: 'stump.glb', tall: 0.6 }],
      paint: { Rock: [0.2, 0.2, 0.24] },
    },
    camps: { apart: 36, max: 16, inside: 6 },
    packs: [
      [2, [['golem', 2, 3]]],
      [2, [['golem', 1, 2], ['drone', 3, 4]]],
      [1, [['drone', 4, 6]]],
      [2, [['spider', 6, 8], ['golem', 1, 1]]],
      [1, [['golem', 3, 4]]],
      [2, [['raider', 3, 4]]],
      [2, [['raider', 2, 3], ['golem', 1, 2]]],
      [2, [['bombard', 1, 2], ['spider', 4, 6]]],
      [2, [['pouncer', 2, 3]]],
      [2, [['pouncer', 1, 2], ['drone', 2, 3]]],
      [2, [['ripper', 2, 3]]],
      [2, [['roller', 3, 5], ['golem', 1, 1]]],
      [1, [['bombard', 2, 2], ['ripper', 1, 2]]],
    ],
    garrison: [['sentry', 1, 2], ['bombard', 1, 1], ['spider', 3, 4]],
    boss: { family: 'quarrymaster', level: 6, core: 'stone' },
  },
  frost: {
    name: 'The Frost Hollow', says: 'Snow, and a lake of ice', level: [4, 6], needs: ['ember'],
    zone: { seed: 19, size: 400, at: [6000, 2600], floor: 12, dunes: 1.7, hills: 5, high: [4, 9], rocks: 12, lake: { r: 44 }, trees: { groves: 40, each: [3, 7], spread: 26, kinds: 4 }, decor: { n: 130, kinds: 5 },
      sites: [{ kind: 'outpost', name: 'Rimewatch' }, { kind: 'beacon', name: 'The Lake Relay' }, { kind: 'ruin', name: 'The Sunken Depot' }, { kind: 'outpost', name: 'The Cold Stockade' }, { kind: 'beacon', name: 'The Whiteout Mast' }, { kind: 'ruin', name: 'The Frozen Pumps' },
        { kind: 'cage', name: 'Flake' }, { kind: 'node', name: 'The Rime Root' }, { kind: 'cage', name: 'Mitten' }, { kind: 'camp', name: 'Hearth Camp' }] },
    look: {
      palette: { sand: [0.5, 0.54, 0.62], pale: [0.72, 0.75, 0.8], ash: [0.24, 0.27, 0.34], rock: [0.2, 0.22, 0.28], stone: [0.2, 0.23, 0.3], cap: [0.66, 0.7, 0.78], lake: [0.2, 0.4, 0.52] },
      fog: [0.62, 0.7, 0.8, 1.7], vein: [0.15, 0.8, 1], gate: { x: -176, z: -72 }, tint: [0.6, 0.9, 1.4],
      trees: [{ file: 'pine-snow-a.glb', tall: 9.5 }, { file: 'pine-snow-b.glb', tall: 8 }, { file: 'birch-bare-snow-a.glb', tall: 7.5 }, { file: 'birch-bare-snow-b.glb', tall: 6.5 }],
      decor: [{ file: 'bush-snow.glb', tall: 1.1 }, { file: 'rock-snow-a.glb', tall: 0.9 }, { file: 'rock-snow-b.glb', tall: 1.3 }, { file: 'stump-snow.glb', tall: 0.7 }, { file: 'log-snow.glb', tall: 0.6 }],
      paint: { Snow: [0.7, 0.74, 0.82], Green: [0.06, 0.16, 0.12] },
    },
    camps: { apart: 36, max: 16, inside: 6 },
    packs: [
      [2, [['drone', 3, 5]]],
      [2, [['spider', 5, 7], ['drone', 1, 2]]],
      [2, [['golem', 1, 2], ['drone', 2, 3]]],
      [1, [['golem', 2, 3]]],
      [1, [['spider', 9, 12]]],
      [2, [['gunner', 3, 4]]],
      [2, [['gunner', 2, 3], ['spider', 3, 4]]],
      [2, [['ripper', 2, 4]]],
      [2, [['crawler', 1, 1], ['gunner', 2, 3]]],
      [2, [['mender', 1, 1], ['golem', 2, 3]]],
      [2, [['stinger', 5, 7]]],
      [1, [['crawler', 1, 2], ['mender', 1, 1]]],
      [2, [['ripper', 1, 2], ['stinger', 3, 4]]],
    ],
    garrison: [['sentry', 2, 2], ['gunner', 2, 3], ['mender', 1, 1]],
    boss: { family: 'icebreaker', level: 7, core: 'frost' },
  },
  wilds: {
    name: 'The Overgrowth', says: 'A jungle in the haze', level: [6, 8], needs: ['stone'],
    zone: { seed: 31, size: 400, at: [6000, -2600], floor: 12, dunes: 3, hills: 8, high: [4, 9], rocks: 14, trees: { groves: 54, each: [4, 8], spread: 28, kinds: 5 }, decor: { n: 240, kinds: 6 },
      sites: [{ kind: 'outpost', name: 'Thornwall' }, { kind: 'beacon', name: 'The Canopy Relay' }, { kind: 'ruin', name: 'The Greenhouse' }, { kind: 'outpost', name: 'The Mossed Bastion' }, { kind: 'beacon', name: 'The Vine Mast' }, { kind: 'ruin', name: 'Rootbound Hall' },
        { kind: 'cage', name: 'Sprout' }, { kind: 'node', name: 'The Thorn Root' }, { kind: 'cage', name: 'Tendril' }, { kind: 'camp', name: 'Canopy Camp' }] },
    look: {
      palette: { sand: [0.09, 0.16, 0.06], pale: [0.17, 0.27, 0.08], ash: [0.13, 0.1, 0.06], rock: [0.11, 0.12, 0.09], stone: [0.15, 0.17, 0.14], cap: [0.1, 0.24, 0.07] },
      fog: [0.34, 0.48, 0.34, 5], vein: [0.55, 1, 0.1], gate: { x: -176, z: -82 }, tint: [0.6, 1.15, 0.5], far: { trees: 125, decor: 65 },
      trees: [{ file: 'palm-a.glb', tall: 8 }, { file: 'palm-b.glb', tall: 7 }, { file: 'willow-a.glb', tall: 7.5 }, { file: 'tree-a.glb', tall: 8.5 }, { file: 'willow-b.glb', tall: 7 }],
      decor: [{ file: 'plant-a.glb', tall: 0.7 }, { file: 'plant-b.glb', tall: 1.6 }, { file: 'plant-c.glb', tall: 1.3 }, { file: 'bush-a.glb', tall: 1.2 }, { file: 'rock-moss.glb', tall: 0.9 }, { file: 'log-moss.glb', tall: 0.6 }],
    },
    camps: { apart: 32, max: 20, inside: 6 },
    packs: [
      [2, [['spider', 7, 10]]],
      [2, [['spider', 4, 6], ['drone', 2, 4]]],
      [1, [['drone', 4, 6]]],
      [2, [['golem', 1, 2], ['spider', 5, 7]]],
      [1, [['golem', 2, 3], ['drone', 2, 3]]],
      [2, [['gunner', 3, 5], ['spider', 4, 6]]],
      [3, [['stinger', 6, 9]]],
      [2, [['pouncer', 2, 4]]],
      [2, [['fabricator', 1, 1], ['stinger', 3, 5]]],
      [2, [['mender', 1, 1], ['pouncer', 2, 3]]],
      [2, [['thumper', 2, 3], ['spider', 4, 6]]],
      [1, [['fabricator', 2, 2], ['mender', 1, 1]]],
    ],
    garrison: [['sentry', 2, 2], ['fabricator', 1, 1], ['stinger', 3, 4]],
    boss: { family: 'gardener', level: 9, core: 'bloom' },
  },
  city: {
    name: 'The Silent City', says: 'A city nobody lives in', level: [8, 11], needs: ['frost', 'bloom'],
    zone: { seed: 59, size: 400, at: [8600, 2600], floor: 12, dunes: 0.5, hills: 0, rocks: 0, city: { block: 6, street: 4, open: 0.2, plaza: 30, high: [9, 34] }, decor: { n: 150, kinds: 4 },
      sites: [{ kind: 'outpost', name: 'The Barricade' }, { kind: 'beacon', name: 'The Signal Tower' }, { kind: 'ruin', name: 'The Old Arcade' }, { kind: 'outpost', name: 'The Transit Guard' }, { kind: 'beacon', name: 'The Rooftop Relay' }, { kind: 'ruin', name: 'The Fallen Hall' },
        { kind: 'cage', name: 'Dot' }, { kind: 'node', name: 'The Signal Root' }, { kind: 'cage', name: 'Widget' }, { kind: 'camp', name: 'Lantern Camp' }] },
    look: {
      palette: { sand: [0.045, 0.045, 0.055], pale: [0.1, 0.1, 0.12], ash: [0.022, 0.022, 0.028], rock: [0.08, 0.075, 0.09], stone: [0.14, 0.14, 0.16], walls: [[0.14, 0.14, 0.17], [0.18, 0.14, 0.12], [0.1, 0.13, 0.16], [0.16, 0.16, 0.14]] },
      fog: [0.42, 0.38, 0.5, 2.4], vein: [1, 0.12, 0.6], gate: { x: -176, z: -92 }, tint: [1.1, 0.6, 1.2],
      decor: [{ file: 'street-light.glb', tall: 5.2 }, { file: 'traffic-light.glb', tall: 3.4 }, { file: 'stop-sign.glb', tall: 2.5 }, { file: 'fence.glb', tall: 1.5 }],
    },
    camps: { apart: 34, max: 18, inside: 6 },
    packs: [
      [2, [['spider', 6, 9], ['drone', 2, 3]]],
      [1, [['drone', 5, 7]]],
      [2, [['golem', 2, 3], ['drone', 2, 3]]],
      [2, [['golem', 2, 2], ['spider', 6, 8]]],
      [1, [['golem', 3, 4], ['drone', 3, 4]]],
      [3, [['gunner', 4, 6], ['raider', 2, 3]]],
      [2, [['raider', 4, 5]]],
      [2, [['sentry', 2, 3], ['gunner', 2, 4]]],
      [2, [['crawler', 1, 2], ['raider', 2, 3]]],
      [2, [['bombard', 1, 2], ['sentry', 1, 2], ['spider', 4, 6]]],
      [2, [['fabricator', 1, 1], ['mender', 1, 1], ['gunner', 2, 3]]],
      [2, [['ripper', 3, 4]]],
      [1, [['crawler', 2, 2], ['mender', 1, 2]]],
      [2, [['golem', 2, 2], ['gunner', 3, 4]]],
    ],
    garrison: [['sentry', 2, 3], ['bombard', 1, 1], ['gunner', 3, 4]],
    boss: { family: 'overseer', level: 12, core: 'signal' },
  },
};

/**
 * What a land's vault gives, and the hero keeps: by what it is called — its name, what it does (a line), and what
 * it changes: `hop`, how many times as strong its legs push off (the page's walker: ../play/Fight.js).
 */
export const ABILITIES = {
  spring: { name: 'Spring Legs', says: 'You jump three times as high, and further: the tall ledges of the lands are yours', hop: 1.75 },
};

/** The cores the Guardians yield, by what they are called. */
export const CORES = { ember: 'Ember Core', frost: 'Frost Core', bloom: 'Bloom Core', stone: 'Stone Core', signal: 'Signal Core' };
