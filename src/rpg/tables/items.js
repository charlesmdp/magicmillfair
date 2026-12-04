// The components a shell is built from, and what is found on fallen machines. Plain data.
//
// A component is a *base* (what it is: its slot, a name, what it always gives), a rarity, and *affixes* drawn when
// it drops — prefixes and suffixes, each a stat and a range (Diablo II's way). The rarest of all are *uniques*:
// made by hand, each with an effect of its own that changes how one plays (the rules know them by `fx`).
//
// The stats (what a number on a component means) are in STATS; the rules add up what is worn (core/loot.js).

/** The six slots of a shell, in the order they are shown. */
export const SLOTS = ['processor', 'memory', 'reactor', 'chassis', 'arms', 'legs'];
export const SLOT_NAMES = { processor: 'Processor', memory: 'Memory', reactor: 'Reactor', chassis: 'Chassis', arms: 'Arms', legs: 'Legs' };
/** What each place is good for, in a few words (said of a place that is empty). */
export const SLOT_SAYS = {
  processor: 'Thinks for the shell: critical hits, powers back sooner',
  memory: 'Holds energy, and brings it back',
  reactor: 'Feeds the powers: more damage',
  chassis: 'Takes the blows: integrity, shield',
  arms: 'Strike: the basic power, critical damage',
  legs: 'Carry it: speed, the shield back sooner',
};

/** Rarities, from the plainest. `affixes`: how many are drawn [at least, at most]; `weight`: how often, before luck. */
export const RARITIES = [
  { id: 'common', name: 'Common', color: 0xd8d8e0, affixes: [0, 0], weight: 100 },
  { id: 'tuned', name: 'Tuned', color: 0x5aa2ff, affixes: [1, 2], weight: 34 },
  { id: 'rare', name: 'Rare', color: 0xffd23f, affixes: [3, 4], weight: 9 },
  { id: 'legendary', name: 'Legendary', color: 0xff8a2a, affixes: [2, 2], weight: 1.1 },
  { id: 'mythic', name: 'Mythic', color: 0xff3d4f, affixes: [3, 3], weight: 0.12 },
];

/** What a number on a component means: how it reads, # being the number. (The rules know what each one does.) */
export const STATS = {
  integrity: '+# Integrity',
  shield: '+# Shield',
  energy: '+# Energy',
  regen: '+#% energy regained',
  recharge: 'Shield comes back #% faster',
  damage: '+#% damage',
  fire: '+#% fire damage',
  lightning: '+#% lightning damage',
  force: '+#% force damage',
  frost: '+#% frost damage',
  void: '+#% void damage',
  basic: '+#% damage with the basic power',
  crit: '+#% chance of a critical hit',
  critTimes: '+#% critical damage',
  haste: 'Powers come back #% sooner',
  thrift: 'Powers cost #% less energy',
  speed: '+#% running speed',
  blast: 'Bursts are #% wider',
  burn: 'Fire burns #% harder',
  xp: '+#% experience',
  luck: '+#% chance of better components',
};

/** The bases: its slot, its name, what it always gives — { stat: [at level 1, more per level] }. */
export const BASES = {
  relay: { slot: 'processor', name: 'Relay Core', gives: { crit: [2, 0.05] } },
  lattice: { slot: 'processor', name: 'Logic Lattice', gives: { haste: [3, 0.06] } },
  buffer: { slot: 'memory', name: 'Buffer Bank', gives: { energy: [10, 1] } },
  array: { slot: 'memory', name: 'Capacitor Array', gives: { regen: [6, 0.15] } },
  cell: { slot: 'reactor', name: 'Fusion Cell', gives: { damage: [4, 0.1] } },
  ember: { slot: 'reactor', name: 'Ember Cell', gives: { fire: [7, 0.15] } },
  storm: { slot: 'reactor', name: 'Storm Cell', gives: { lightning: [7, 0.15] } },
  kinetic: { slot: 'reactor', name: 'Kinetic Cell', gives: { force: [7, 0.15] } },
  rime: { slot: 'reactor', name: 'Rime Cell', gives: { frost: [7, 0.15] } },
  hollow: { slot: 'reactor', name: 'Void Cell', gives: { void: [7, 0.15] } },
  plate: { slot: 'chassis', name: 'Plated Shell', gives: { integrity: [16, 2.2] } },
  ward: { slot: 'chassis', name: 'Warded Shell', gives: { shield: [12, 1.6] } },
  emitter: { slot: 'arms', name: 'Emitter Arms', gives: { basic: [6, 0.15] } },
  grips: { slot: 'arms', name: 'Steady Grips', gives: { critTimes: [8, 0.2] } },
  striders: { slot: 'legs', name: 'Striders', gives: { speed: [4, 0.05] } },
  springs: { slot: 'legs', name: 'Springs', gives: { recharge: [8, 0.2] } },
};

/**
 * The affixes: a word before the name (pre) or after it (suf), a stat, and its range [from, to] at level 1 — more
 * with the level of the component (`per`: so much more of it per level). `slots`: where it may be found (all,
 * unless said).
 */
export const AFFIXES = {
  // before the name
  searing: { pre: 'Searing', stat: 'fire', range: [5, 10], per: 0.05 },
  crackling: { pre: 'Crackling', stat: 'lightning', range: [5, 10], per: 0.05 },
  pounding: { pre: 'Pounding', stat: 'force', range: [5, 10], per: 0.05 },
  freezing: { pre: 'Freezing', stat: 'frost', range: [5, 10], per: 0.05 },
  abyssal: { pre: 'Abyssal', stat: 'void', range: [5, 10], per: 0.05 },
  brutal: { pre: 'Brutal', stat: 'damage', range: [3, 7], per: 0.05, slots: ['reactor', 'arms', 'processor'] },
  keen: { pre: 'Keen', stat: 'crit', range: [2, 4], per: 0.03, slots: ['processor', 'arms'] },
  savage: { pre: 'Savage', stat: 'critTimes', range: [8, 16], per: 0.05, slots: ['processor', 'arms', 'reactor'] },
  reinforced: { pre: 'Reinforced', stat: 'integrity', range: [8, 16], per: 0.12, slots: ['chassis', 'legs', 'arms'] },
  shielded: { pre: 'Shielded', stat: 'shield', range: [6, 12], per: 0.12, slots: ['chassis', 'memory', 'legs'] },
  charged: { pre: 'Charged', stat: 'energy', range: [6, 12], per: 0.08, slots: ['memory', 'reactor', 'processor'] },
  overclocked: { pre: 'Overclocked', stat: 'haste', range: [3, 6], per: 0.03, slots: ['processor', 'memory'] },
  swift: { pre: 'Swift', stat: 'speed', range: [3, 6], per: 0.02, slots: ['legs'] },
  rapid: { pre: 'Rapid', stat: 'basic', range: [5, 10], per: 0.05, slots: ['arms'] },
  // after the name
  embers: { suf: 'of Embers', stat: 'burn', range: [10, 20], per: 0.05 },
  furnace: { suf: 'of the Furnace', stat: 'fire', range: [4, 8], per: 0.05, slots: ['reactor', 'arms', 'processor'] },
  impact: { suf: 'of Impact', stat: 'blast', range: [6, 12], per: 0.03, slots: ['reactor', 'arms'] },
  plenty: { suf: 'of Plenty', stat: 'regen', range: [5, 10], per: 0.04, slots: ['memory', 'reactor', 'chassis'] },
  recovery: { suf: 'of Recovery', stat: 'recharge', range: [8, 16], per: 0.04, slots: ['chassis', 'legs', 'memory'] },
  thrift: { suf: 'of Thrift', stat: 'thrift', range: [3, 6], per: 0.02, slots: ['memory', 'processor'] },
  gale: { suf: 'of the Gale', stat: 'speed', range: [2, 5], per: 0.02, slots: ['legs', 'chassis'] },
  scholar: { suf: 'of the Scholar', stat: 'xp', range: [4, 8], per: 0.02 },
  fortune: { suf: 'of Fortune', stat: 'luck', range: [6, 12], per: 0.03 },
  bulwark: { suf: 'of the Bulwark', stat: 'integrity', range: [6, 12], per: 0.12, slots: ['chassis', 'arms', 'legs'] },
};

/**
 * The uniques: found as Legendary (rarity 3) or Mythic (4). `base`: what it is made on; `gives`: fixed stats; `fx`:
 * the effect the rules know it by (core/instance.js looks for it where it matters); `says`: what it does, in words.
 */
export const UNIQUES = {
  trident: { name: 'Trident Cell', base: 'ember', rarity: 3, gives: { fire: 12 }, fx: 'trident', says: 'Fireball leaves as three, in a fan — each a little weaker.' },
  pilot: { name: 'Pilot Light', base: 'buffer', rarity: 3, gives: { energy: 15 }, fx: 'pilot', says: 'Ember always sets its target on fire.' },
  echo: { name: 'Echo Lattice', base: 'lattice', rarity: 3, gives: { haste: 6 }, fx: 'echo', says: 'One power in four is cast a second time, for nothing.' },
  detonator: { name: 'Detonator Arms', base: 'emitter', rarity: 3, gives: { basic: 10 }, fx: 'detonator', says: 'A machine that falls while on fire bursts, and burns what is near.' },
  blinkers: { name: 'Blinkers', base: 'striders', rarity: 3, gives: { speed: 6 }, fx: 'blink', says: 'Your dash goes twice as far and leaves the ground burning behind you.' },
  phoenix: { name: 'Phoenix Shell', base: 'plate', rarity: 4, gives: { integrity: 40, shield: 20 }, fx: 'phoenix', says: 'Destroyed, the shell starts again at once in a burst of fire — once a minute.' },
};

/**
 * What a fallen machine leaves. By its rank (normal, rare, elite, legendary): `chance` of leaving anything, how
 * many (`count`), and the luck it brings. `bag`: how many components a shell carries besides those it wears;
 * `reach`: m — walking that near picks one up; `lasts`: s on the ground.
 */
export const DROPS = { chance: [0.16, 1, 1, 1], count: [1, 1, 2, 3], luck: [0, 60, 150, 400], bag: 24, reach: 1.9, lasts: 120 };
