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
//   chain     at once: the machine aimed at (within `range` m), then up to `jumps` others, each within `reach` m of
//             the one before, each hit `fade` times as hard as the one before
//   nova      at once, all within `radius` m of the hero
//   blink     the hero is somewhere else at once: up to `reach` m where it aims, as far as the ground lets it —
//             and what was within `radius` m of where it left is hit
//   ward      the hero itself: `shield` back at once, and `guard` (a share) less of every blow for `time` s
//   dome      a place that stops what the machines throw, `radius` m round where the hero stands, for `time` s;
//             who stands in it gets `mend` shield a second
//
// damage: [from, to] at level 1. burn: the chance (0 to 1) to set on fire. gain: energy back when it hits.
// shock: s — a machine that is shocked loses the blow it was winding up and takes more from every hit meanwhile.
// slow: s — it goes slower. jump: { reach, share } — what it hits passes some of it on to the nearest other machine.
export const POWERS = {
  // ---- the Pyromancer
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
  // ---- the Stormcaller
  spark: { name: 'Spark', cls: 'storm', kind: 'bolt', element: 'lightning', cost: 0, cooldown: 0.24, damage: [8, 12], speed: 90, range: 28, radius: 0.45, gain: 2, jump: { reach: 6, share: 0.6 },
    says: 'A quick dart of lightning that leaps on to a second machine. Costs nothing.' },
  arc: { name: 'Chain Lightning', cls: 'storm', kind: 'chain', element: 'lightning', cost: 16, cooldown: 2.4, damage: [26, 34], range: 30, jumps: 4, reach: 7.5, fade: 0.8, shock: 2.5,
    says: 'Strikes what you aim at, then leaps from machine to machine — and shocks each.' },
  surge: { name: 'Static Surge', cls: 'storm', kind: 'nova', element: 'lightning', cost: 18, cooldown: 7, damage: [30, 40], radius: 6.5, push: 9, shock: 3,
    says: 'Everything round you is struck, shocked and thrown back.' },
  thunder: { name: 'Thunderbolt', cls: 'storm', kind: 'strike', element: 'lightning', cost: 30, cooldown: 10, damage: [75, 100], range: 36, blast: 4.5, delay: 0.5, shock: 4,
    says: 'Falls where you point, almost at once.' },
  flash: { name: 'Flash Step', cls: 'storm', kind: 'blink', element: 'lightning', cost: 14, cooldown: 6, damage: [22, 30], reach: 12, radius: 3.5, shock: 2,
    says: 'You are somewhere else: twelve metres where you aim. What stood round you is struck.' },
  // ---- the Guardian
  pulse: { name: 'Pulse', cls: 'guard', kind: 'bolt', element: 'force', cost: 0, cooldown: 0.42, damage: [14, 19], speed: 42, range: 32, radius: 0.55, gain: 3, push: 2,
    says: 'A heavy bolt of force that shoves what it hits. Costs nothing.' },
  bash: { name: 'Shield Bash', cls: 'guard', kind: 'cone', element: 'force', cost: 12, cooldown: 3.5, damage: [30, 40], reach: 5.5, angle: 55, push: 11, shock: 1.5,
    says: 'What is right in front of you is struck, shocked and thrown far back.' },
  bulwark: { name: 'Bulwark', cls: 'guard', kind: 'ward', element: 'force', cost: 20, cooldown: 12, shield: 60, guard: 0.4, time: 4,
    says: 'Your shield comes back at once, and for a moment every blow is weaker.' },
  aegis: { name: 'Aegis Dome', cls: 'guard', kind: 'dome', element: 'force', cost: 28, cooldown: 16, radius: 5, time: 6, mend: 14,
    says: 'A dome where you stand: nothing thrown gets in, and shields mend inside.' },
  quake: { name: 'Quake', cls: 'guard', kind: 'nova', element: 'force', cost: 22, cooldown: 9, damage: [34, 44], radius: 7, push: 6, slow: 3.5,
    says: 'The ground shakes round you: struck, thrown back, and slowed.' },
};

/**
 * The classes: the six powers a shell of that kind wears (0 and 1 the two buttons of the mouse, 2 to 4 the keys
 * 1 2 3, 5 the key F), and what it is made of (`stats`: so many times the usual integrity, shield, damage, speed).
 */
export const CLASSES = {
  pyro: { name: 'Pyromancer', color: 0xff7a2e, slots: ['ember', 'fireball', 'flamewave', 'meteor', 'combust', null], stats: {},
    says: 'Fire. Bursts from afar, ground that burns, machines that blow up. Fragile when rushed.' },
  storm: { name: 'Stormcaller', color: 0x6fd3ff, slots: ['spark', 'arc', 'surge', 'thunder', 'flash', null], stats: { speed: 1.06, integrity: 0.9 },
    says: 'Lightning. Fast, in and out: it leaps between machines, shocks them, and is gone.' },
  guard: { name: 'Guardian', color: 0xffd54a, slots: ['pulse', 'bash', 'bulwark', 'aegis', 'quake', null], stats: { integrity: 1.3, shield: 1.5, damage: 0.9 },
    says: 'Protection. Holds the line: a thick shell, a dome that stops shots, blows that throw back.' },
};
