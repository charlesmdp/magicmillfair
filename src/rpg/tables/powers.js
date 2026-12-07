// The powers. Plain data: what each one costs, how often, what it does — the rules (../core/instance.js) know the
// kinds (`kind`), not the powers; a new power of a known kind is a new entry here and nothing else.
//
//   bolt      something thrown where one aims: `speed` m/s, up to `range` m, as wide as `radius`; `blast`: it bursts
//             and hits all within so many metres
//   cone      at once, all within `reach` m and `angle` degrees either side of where one aims; `push`: thrown back
//   strike    where one points on the ground (up to `range` m), after `delay` s: all within `blast` m; `zone`: the
//             ground then burns — { radius, time, dps }. `rain`: { n, every, spread } — it is the first of `n`
//             that fall, one every `every` s, each somewhere within `spread` m of where one points
//   detonate  every machine on fire within `range` m bursts: `damage`, and what its fire had left to do times `rest`
//   wall      a wall across the way, through where one points (up to `range` m): `length` m from end to end,
//             `width` m thick, for `time` s. Whatever goes through it catches fire, however fast it goes; what
//             stays in it takes `dps` a second besides
//
//   chain     at once: the machine aimed at (within `range` m), then up to `jumps` others, each within `reach` m of
//             the one before, each hit `fade` times as hard as the one before
//   nova      at once, all within `radius` m of the hero
//   blink     the hero is somewhere else at once: up to `reach` m where it aims, as far as the ground lets it —
//             and what was within `radius` m of where it left is hit (`arrive`: and of where it arrives)
//   ward      the hero itself: `shield` back at once, and `guard` (a share) less of every blow for `time` s
//   dome      a place that stops what the machines throw, `radius` m round where the hero stands, for `time` s;
//             who stands in it gets `mend` shield a second
//   beam      held: every `cooldown` s, at once, the machine aimed at (within `range` m) is struck. `ramp`: { step,
//             max, keep } — kept on the same machine (no more than `keep` s between two), each strike is `step`
//             harder than the one before, up to `max` more
//   melee     at once, all within `reach` m and `angle` degrees either side of where one aims. `combo`: { keep,
//             times, radius, push, shock, wave } — the third swing in a row (no more than `keep` s apart) comes
//             down on the ground in front: all within `radius` m, `times` as hard — and a wave runs on from
//             there, `wave`: { reach, width, share }: all within `width` m of its way, for `reach` m, `share` of that
//   charge    the hero rushes up to `reach` m where it aims, as far as the ground lets it, in `time` s: what is
//             within `radius` m of its way is struck; nothing touches it for `safe` s
//   orb       a ball that rolls on over the ground at `speed` m/s for `range` m, through everything: every `every` s
//             it strikes the `most` machines nearest to it within `reach` m. `seek`: it drifts towards the nearest
//             machine within so many metres, turning no faster than `turn` (radians a second)
//   storm     a storm that rides over the hero for `time` s, wherever it goes: every `every` s lightning falls on
//             `most` of the machines within `radius` m of it, drawn by lot. With `plant` it does not ride: it
//             stays where one points (up to `range` m), and strikes the machines nearest to it. `spin`: what it
//             looks like — the hero itself, turning, instead of clouds over it
//   surge     the hero itself, for `time` s: everything it strikes is struck `might` times as hard, and every
//             swing of a `melee` power is its third — it comes down on the ground, with its wave
//
// damage: [from, to] at level 1. burn: the chance (0 to 1) to set on fire. gain: energy back when it hits.
// shock: s — a machine that is shocked loses the blow it was winding up and takes more from every hit meanwhile.
// slow: s — it goes slower. freeze: s — it neither moves nor strikes, loses the blow it was winding up, and takes
// more from every hit meanwhile (a Guardian is not frozen: slowed, for as long). siphon: (a melee power's) shield
// back for each machine a swing lands on, three at the most. jump: { reach, share } — what it hits passes some of it on to the nearest other machine.
// pull: (a nova's) 0 to 1 — how much of the way to the hero what is struck is dragged. busy: s — how long before
// another power may be cast (the usual: TUNING.hero.busy).
// basic: it costs nothing and is what a class does all the time — worn on the first button, and only there.
// great: the greatest of a class, which waits the longest — worn on the key F, and only there.
export const POWERS = {
  // ---- the Pyromancer
  ember: { name: 'Ember', cls: 'pyro', kind: 'bolt', element: 'fire', basic: true, cost: 0, cooldown: 0.3, damage: [10, 14], speed: 52, range: 45, radius: 0.45, burn: 0.2, gain: 2,
    says: 'A dart of fire. Costs nothing; each hit gives a little energy back.' },
  fireball: { name: 'Fireball', cls: 'pyro', kind: 'bolt', element: 'fire', cost: 18, cooldown: 2.5, damage: [32, 42], speed: 32, range: 48, radius: 0.6, blast: 4, burn: 1, push: 3,
    says: 'Bursts where it lands and sets everything there on fire.' },
  flamewave: { name: 'Flame Wave', cls: 'pyro', kind: 'cone', element: 'fire', cost: 16, cooldown: 6, damage: [28, 38], reach: 11, angle: 40, burn: 1, push: 8,
    says: 'A sheet of flame in front of you: burns and throws back what is close.' },
  meteor: { name: 'Meteor', cls: 'pyro', kind: 'strike', element: 'fire', cost: 35, cooldown: 11, damage: [85, 115], range: 38, blast: 6.5, delay: 0.85, push: 6, burn: 1, zone: { radius: 5, time: 4, dps: 12 },
    says: 'Falls where you point, a moment later. The ground keeps burning.' },
  flamewall: { name: 'Flame Wall', cls: 'pyro', kind: 'wall', element: 'fire', cost: 24, cooldown: 14, range: 30, length: 16, width: 2.4, time: 7, dps: 16, burn: 1,
    says: 'A wall of fire across where you point, for seven seconds: whatever comes through it catches fire.' },
  wisp: { name: 'Wildfire Wisp', cls: 'pyro', kind: 'orb', element: 'fire', cost: 20, cooldown: 9, damage: [10, 14], speed: 6.5, range: 30, reach: 5.5, every: 0.4, most: 3, burn: 0.5, seek: 15, turn: 2.4,
    says: 'A slow flame that hunts: it drifts to what is near, through it, scorching it again and again.' },
  phoenixdive: { name: 'Phoenix Dive', cls: 'pyro', kind: 'blink', element: 'fire', cost: 16, cooldown: 8, damage: [24, 32], reach: 11, radius: 4, arrive: true, burn: 1,
    says: 'Gone in a burst of flame, back in another: eleven metres where you aim. What stood at either end is struck and set on fire.' },
  flashfire: { name: 'Flash Fire', cls: 'pyro', kind: 'nova', element: 'fire', cost: 18, cooldown: 9, damage: [26, 34], radius: 6.5, burn: 1, push: 8,
    says: 'A burst of flame round you: what is close is set on fire and thrown back.' },
  combust: { name: 'Combustion', cls: 'pyro', kind: 'detonate', element: 'fire', cost: 20, cooldown: 8, damage: [22, 30], range: 22, rest: 2.5, blast: 3,
    says: 'Every machine on fire near you bursts — the longer it still had to burn, the harder.' },
  firestorm: { name: 'Firestorm', cls: 'pyro', kind: 'strike', element: 'fire', great: true, cost: 50, cooldown: 50, damage: [55, 75], range: 40, blast: 5.5, delay: 1, push: 4, burn: 1, rain: { n: 8, every: 0.22, spread: 9 },
    says: 'A rain of fire where you point: eight meteors, one after the other, on everything that stands there.' },
  // ---- the Stormcaller
  lash: { name: 'Arc Lash', cls: 'storm', kind: 'beam', element: 'lightning', basic: true, cost: 0, cooldown: 0.2, busy: 0.1, damage: [5, 7], range: 24, gain: 1, ramp: { step: 0.15, max: 1.2, keep: 0.6 }, jump: { reach: 6, share: 0.5 },
    says: 'Hold it: a lash of lightning on what you aim at — harder the longer it stays on it — that leaps on to a second machine. Costs nothing.' },
  arc: { name: 'Chain Lightning', cls: 'storm', kind: 'chain', element: 'lightning', cost: 16, cooldown: 2.4, damage: [28, 37], range: 30, jumps: 4, reach: 7.5, fade: 0.8, shock: 2.5,
    says: 'Strikes what you aim at, then leaps from machine to machine — and shocks each.' },
  ball: { name: 'Ball Lightning', cls: 'storm', kind: 'orb', element: 'lightning', cost: 22, cooldown: 9, damage: [11, 15], speed: 6, range: 30, reach: 6.5, every: 0.4, most: 3, shock: 1, seek: 16, turn: 2.2,
    says: 'A slow ball of lightning that hunts: it drifts to the machines, through them, striking the nearest again and again.' },
  thunder: { name: 'Thunderbolt', cls: 'storm', kind: 'strike', element: 'lightning', cost: 30, cooldown: 10, damage: [75, 100], range: 36, blast: 4.5, delay: 0.4, shock: 4,
    says: 'Falls where you point, almost at once.' },
  flash: { name: 'Flash Step', cls: 'storm', kind: 'blink', element: 'lightning', cost: 14, cooldown: 6, damage: [22, 30], reach: 12, radius: 3.5, shock: 2,
    says: 'You are somewhere else: twelve metres where you aim. What stood round you is struck.' },
  tempest: { name: 'Tempest', cls: 'storm', kind: 'storm', element: 'lightning', great: true, cost: 50, cooldown: 55, damage: [30, 40], radius: 16, time: 8, every: 0.45, most: 2, blast: 2.6, shock: 1.5,
    says: 'A storm rides over you for eight seconds, wherever you go: lightning falls on the machines round you, again and again.' },
  rod: { name: 'Lightning Rod', cls: 'storm', kind: 'storm', element: 'lightning', plant: true, cost: 26, cooldown: 16, damage: [24, 32], range: 30, radius: 10, time: 10, every: 0.7, most: 1, blast: 2.2, shock: 1,
    says: 'A rod of lightning planted where you point, for ten seconds: it strikes the machine nearest to it, again and again.' },
  javelin: { name: 'Storm Javelin', cls: 'storm', kind: 'bolt', element: 'lightning', cost: 18, cooldown: 5, damage: [40, 52], speed: 60, range: 50, radius: 0.5, shock: 2.5,
    says: 'A spear of lightning, straight and fast: what it hits is struck hard, and shocked.' },
  staticfield: { name: 'Static Field', cls: 'storm', kind: 'nova', element: 'lightning', cost: 18, cooldown: 9, damage: [22, 30], radius: 7, shock: 3, push: 6,
    says: 'The air round you snaps: what is close is struck, shocked and thrown back.' },
  faraday: { name: 'Faraday Shell', cls: 'storm', kind: 'ward', element: 'lightning', cost: 16, cooldown: 13, shield: 40, guard: 0.5, time: 3,
    says: 'A cage of lightning round your shell: some shield back, and for three seconds every blow is half of itself.' },
  // ---- the Guardian
  hammer: { name: 'Hammer', cls: 'guard', kind: 'melee', element: 'force', basic: true, cost: 0, cooldown: 0.42, damage: [21, 28], reach: 3.8, angle: 75, gain: 4, push: 1.5, combo: { keep: 1.4, times: 2, radius: 4.5, push: 7, shock: 1, wave: { reach: 15, width: 1.8, share: 0.7 } },
    says: 'A swing at everything in front of you. Every third one comes down on the ground — twice as hard, all round — and sends a wave of force running on ahead. Costs nothing.' },
  charge: { name: 'Shield Charge', cls: 'guard', kind: 'charge', element: 'force', cost: 14, cooldown: 5, damage: [30, 40], reach: 11, radius: 2.2, time: 0.32, push: 9, shock: 2, safe: 0.5,
    says: 'You rush eleven metres where you aim: what stands in the way is struck, shocked and thrown aside. Nothing touches you meanwhile.' },
  bulwark: { name: 'Bulwark', cls: 'guard', kind: 'ward', element: 'force', cost: 20, cooldown: 12, shield: 60, guard: 0.4, time: 4,
    says: 'Your shield comes back at once, and for a moment every blow is weaker.' },
  aegis: { name: 'Aegis Dome', cls: 'guard', kind: 'dome', element: 'force', cost: 28, cooldown: 16, radius: 5, time: 6, mend: 14,
    says: 'A dome where you stand: nothing thrown gets in, and shields mend inside.' },
  quake: { name: 'Quake', cls: 'guard', kind: 'nova', element: 'force', cost: 22, cooldown: 9, damage: [34, 44], radius: 9, pull: 1, slow: 3.5,
    says: 'The ground gives way round you: machines are dragged to your feet, struck and slowed.' },
  colossus: { name: 'Colossus', cls: 'guard', kind: 'surge', element: 'force', great: true, cost: 40, cooldown: 60, time: 10, might: 1.25,
    says: 'For ten seconds your shell is a giant: every swing of the hammer comes down on the ground and sends its wave, and everything you strike is struck harder.' },
  whirl: { name: 'Whirlwind', cls: 'guard', kind: 'storm', element: 'force', spin: true, cost: 24, cooldown: 14, damage: [12, 16], radius: 4.5, time: 5, every: 0.4, most: 99, blast: 1.2,
    says: 'You spin, hammer out, for five seconds, wherever you go: everything within reach is struck, again and again.' },
  hurl: { name: 'Hammer Throw', cls: 'guard', kind: 'bolt', element: 'force', cost: 16, cooldown: 6, damage: [38, 50], speed: 36, range: 32, radius: 0.8, push: 6, shock: 1.5,
    says: 'The hammer, thrown: what it hits far off is struck, shocked and knocked back.' },
  shockwave: { name: 'Shockwave', cls: 'guard', kind: 'cone', element: 'force', cost: 18, cooldown: 8, damage: [30, 40], reach: 12, angle: 32, push: 11, slow: 2.5,
    says: 'A wave of force straight ahead: what is in its way is struck, thrown far back and slowed.' },
  leap: { name: 'Bounding Leap', cls: 'guard', kind: 'blink', element: 'force', cost: 14, cooldown: 8, damage: [30, 40], reach: 14, radius: 4.5, arrive: true, slow: 2,
    says: 'A bound of fourteen metres where you aim: what stands where you land — and where you left — is struck and slowed.' },
  // ---- the Cryomancer
  shard: { name: 'Ice Shard', cls: 'cryo', kind: 'bolt', element: 'frost', basic: true, cost: 0, cooldown: 0.34, damage: [10, 13], speed: 46, range: 42, radius: 0.45, slow: 1.5, gain: 2,
    says: 'A dart of ice: what it hits goes slower for a moment. Costs nothing; each hit gives a little energy back.' },
  spike: { name: 'Glacial Spike', cls: 'cryo', kind: 'bolt', element: 'frost', cost: 20, cooldown: 4, damage: [36, 46], speed: 30, range: 46, radius: 0.7, blast: 3.5, freeze: 2,
    says: 'A spear of ice that bursts where it lands: everything there is frozen where it stands for two seconds.' },
  coldsnap: { name: 'Cone of Cold', cls: 'cryo', kind: 'cone', element: 'frost', cost: 16, cooldown: 6, damage: [26, 34], reach: 10, angle: 45, slow: 4, push: 3,
    says: 'A breath of cold in front of you: what is close is struck, and slowed for a long while.' },
  frostnova: { name: 'Frost Nova', cls: 'cryo', kind: 'nova', element: 'frost', cost: 22, cooldown: 10, damage: [24, 32], radius: 8, freeze: 2.5,
    says: 'Everything round you freezes where it stands. A frozen machine takes more from every hit.' },
  blizzard: { name: 'Blizzard', cls: 'cryo', kind: 'storm', element: 'frost', plant: true, cost: 30, cooldown: 16, damage: [13, 18], range: 34, radius: 8, time: 8, every: 0.5, most: 99, blast: 1.4, slow: 1.5,
    says: 'A blizzard where you point, for eight seconds: everything in it is struck again and again, and slowed.' },
  zero: { name: 'Absolute Zero', cls: 'cryo', kind: 'nova', element: 'frost', great: true, cost: 50, cooldown: 55, damage: [70, 95], radius: 15, freeze: 4.5,
    says: 'Everything within fifteen metres freezes for more than four seconds: the whole pack stops where it stands.' },
  icearmor: { name: 'Ice Armour', cls: 'cryo', kind: 'ward', element: 'frost', cost: 18, cooldown: 14, shield: 50, guard: 0.35, time: 5,
    says: 'Ice closes round your shell: your shield comes back, and for five seconds every blow is weaker.' },
  froststep: { name: 'Frost Step', cls: 'cryo', kind: 'blink', element: 'frost', cost: 12, cooldown: 7, damage: [18, 24], reach: 11, radius: 3.5, slow: 3.5,
    says: 'You are somewhere else: eleven metres where you aim. What stood round you is struck, and slowed for a long while.' },
  avalanche: { name: 'Avalanche', cls: 'cryo', kind: 'strike', element: 'frost', cost: 30, cooldown: 12, damage: [34, 44], range: 36, blast: 5, delay: 0.8, slow: 3, rain: { n: 4, every: 0.3, spread: 6 },
    says: 'Ice falls where you point: four falls, one after the other, on everything that stands there — struck, and slowed.' },
  frozenorb: { name: 'Frozen Orb', cls: 'cryo', kind: 'orb', element: 'frost', cost: 22, cooldown: 10, damage: [10, 14], speed: 7, range: 30, reach: 5.5, every: 0.4, most: 4, slow: 1.5, seek: 10, turn: 1.6,
    says: 'A ball of ice that rolls on, through everything: shards fly from it at what is near, again and again, and slow it.' },
  // ---- the Voidwalker
  riftblade: { name: 'Rift Blade', cls: 'void', kind: 'melee', element: 'void', basic: true, cost: 0, cooldown: 0.3, damage: [15, 20], reach: 3.4, angle: 70, gain: 3, siphon: 4, push: 0.5, combo: { keep: 1.2, times: 1.8, radius: 3.8, push: 2, shock: 0, wave: { reach: 12, width: 1.6, share: 0.7 } },
    says: 'Quick cuts at what is in front of you: each one that lands mends your shield a little. Every third opens the ground and sends a rift running on ahead. Costs nothing.' },
  riftstep: { name: 'Rift Step', cls: 'void', kind: 'blink', element: 'void', cost: 10, cooldown: 3.5, damage: [20, 27], reach: 13, radius: 3.2, arrive: true, slow: 1.5,
    says: 'A step through the void: thirteen metres where you aim. What stood where you left — and where you arrive — is struck and slowed.' },
  entropy: { name: 'Entropy', cls: 'void', kind: 'chain', element: 'void', cost: 16, cooldown: 3, damage: [26, 34], range: 28, jumps: 5, reach: 8, fade: 0.85, slow: 2,
    says: 'Strikes what you aim at, then leaps from machine to machine: each goes slower.' },
  singularity: { name: 'Singularity', cls: 'void', kind: 'strike', element: 'void', cost: 28, cooldown: 11, damage: [48, 62], range: 34, blast: 8, delay: 0.7, pull: 1, slow: 2,
    says: 'A hole in the world where you point: everything near is dragged into it, struck and slowed.' },
  phase: { name: 'Phase', cls: 'void', kind: 'ward', element: 'void', cost: 16, cooldown: 12, shield: 30, guard: 0.75, time: 2.5,
    says: 'Half out of the world for a moment: some shield back, and for two and a half seconds blows barely reach you.' },
  horizon: { name: 'Event Horizon', cls: 'void', kind: 'strike', element: 'void', great: true, cost: 50, cooldown: 55, damage: [50, 66], range: 36, blast: 7, delay: 0.8, pull: 1, slow: 3, rain: { n: 5, every: 0.45, spread: 7 },
    says: 'Five holes in the world, one after the other, round where you point: each drags in what is near, and bursts.' },
  devourer: { name: 'Devourer', cls: 'void', kind: 'orb', element: 'void', cost: 22, cooldown: 10, damage: [12, 16], speed: 5, range: 28, reach: 6, every: 0.4, most: 4, seek: 16, turn: 2.2, slow: 1,
    says: 'A slow sphere of nothing that hunts: it drifts through the machines, gnawing at the nearest again and again.' },
  voidlance: { name: 'Void Lance', cls: 'void', kind: 'bolt', element: 'void', cost: 16, cooldown: 4, damage: [34, 44], speed: 46, range: 44, radius: 0.55, slow: 2,
    says: 'A dart of nothing, thrown far: what it hits is struck and slowed.' },
  collapse: { name: 'Collapse', cls: 'void', kind: 'nova', element: 'void', cost: 20, cooldown: 10, damage: [26, 34], radius: 8.5, pull: 1, slow: 2,
    says: 'The world folds in on you: everything near is dragged to your feet, struck and slowed — within reach of the blade.' },
  rupture: { name: 'Rupture', cls: 'void', kind: 'cone', element: 'void', cost: 16, cooldown: 7, damage: [30, 40], reach: 9, angle: 50, slow: 3, push: 2,
    says: 'A tear in the world in front of you: what is close is struck, and slowed for a long while.' },
};

/**
 * The classes: the powers a shell of that kind knows (`powers`), the six of them it wears until its owner chooses
 * others (`slots`: 0 and 1 the two buttons of the mouse, 2 to 4 the keys 1 2 3, 5 the key F — its greatest, which
 * waits the longest), and what it is made of (`stats`: so many times the usual integrity, shield, damage, speed).
 */
export const CLASSES = {
  pyro: { name: 'Pyromancer', color: 0xff7a2e, powers: ['ember', 'fireball', 'flamewave', 'meteor', 'combust', 'firestorm', 'flamewall', 'wisp', 'phoenixdive', 'flashfire'], slots: ['ember', 'fireball', 'flamewave', 'meteor', 'combust', 'firestorm'], stats: {},
    says: 'Fire. From afar: balls of fire that burst, ground that burns, machines that blow up. Fragile when rushed.' },
  storm: { name: 'Stormcaller', color: 0x6fd3ff, powers: ['lash', 'arc', 'ball', 'thunder', 'flash', 'tempest', 'rod', 'javelin', 'staticfield', 'faraday'], slots: ['lash', 'arc', 'ball', 'thunder', 'flash', 'tempest'], stats: { speed: 1.06, integrity: 0.9 },
    says: 'Lightning. No waiting: a lash held on its target, bolts that leap from machine to machine — and gone in a flash.' },
  guard: { name: 'Guardian', color: 0xffd54a, powers: ['hammer', 'charge', 'bulwark', 'aegis', 'quake', 'colossus', 'whirl', 'hurl', 'shockwave', 'leap'], slots: ['hammer', 'charge', 'bulwark', 'aegis', 'quake', 'colossus'], stats: { integrity: 1.3, shield: 1.5, damage: 0.9 },
    says: 'Force. In the thick of it: a hammer, a charge through the pack, a thick shell and a dome that stops shots.' },
  cryo: { name: 'Cryomancer', color: 0xc8f4ff, powers: ['shard', 'spike', 'coldsnap', 'frostnova', 'blizzard', 'zero', 'icearmor', 'froststep', 'avalanche', 'frozenorb'], slots: ['shard', 'spike', 'coldsnap', 'frostnova', 'blizzard', 'zero'], stats: { shield: 1.15 },
    says: 'Ice. The one who decides who moves: machines slowed, machines frozen where they stand — and a frozen machine takes more.' },
  void: { name: 'Voidwalker', color: 0x35e0b0, powers: ['riftblade', 'riftstep', 'entropy', 'singularity', 'phase', 'horizon', 'devourer', 'voidlance', 'collapse', 'rupture'], slots: ['riftblade', 'riftstep', 'entropy', 'singularity', 'phase', 'horizon'], stats: { speed: 1.08, integrity: 0.95, shield: 1.1 },
    says: 'The void. In and out: a blade that mends your shield as it cuts, a step through nothing, holes in the world that drag the pack together.' },
};
