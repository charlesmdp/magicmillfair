// The numbers of the game that belong to no power and no machine in particular. Plain data: the rules (../core)
// read them, the page shows them; the owner's tuning (later) is a layer of the same shape laid over them.
export const TUNING = {
  step: 0.1, // s: one step of an instance (ten a second)
  hero: {
    integrity: 100, shield: 60, energy: 100, // at level 1
    perLevel: { integrity: 12, shield: 5, energy: 3, damage: 0.06 }, // more of each at every level (damage: a share)
    shieldDelay: 4.5, // s without being hit before the shield comes back
    shieldRate: 20, // …and how fast (a second)
    energyRate: 10, // energy back a second
    radius: 0.55, chest: 1.15, // m: what is hit, and where the powers leave from
    crit: 0.06, critTimes: 1.6, // a hit in so many is a critical one, worth so much
    high: 2, highTimes: 1.15, // from so many metres above its target a hit is worth more (the high ground)
    busy: 0.2, // s after a cast before the next one (the time of the gesture)
  },
  dash: { charges: 2, recharge: 3.2, time: 0.2, speed: 3.1, safe: 0.34 }, // (time, speed: the page's; safe: s during which nothing hits)
  // experience to go from a level to the next: base × level ^ power
  xp: { base: 60, power: 1.5, share: 45 }, // (share: m — who is that near a machine that falls gets its experience)
  monster: {
    perLevel: { hp: 0.14, damage: 0.08, xp: 0.12 }, // more of each at every level (shares)
    leash: 58, // m from where it was put: further, it lets go and walks back, whole again
    lose: 62, // m: a target further away than that is lost
    edge: 7, // m: a territory is its box and that much round it — there its machines hunt and a hero fights; further out is the town: no machine goes there, wakes for who is there, or keeps after them
    stuck: 3, // s without being able to come any nearer its target: it gives up (and is whole again)
    back: 12, // s walking back to where it was put: after that it is simply put back there
    wake: 30, // m: a camp wakes when somebody comes that near
    sleep: 80, respawn: 40, // a cleared camp is filled again once nobody has been within `sleep` m for `respawn` s
    ranks: [
      { name: '', hp: 1, damage: 1, xp: 1, size: 1 },
      { name: 'Rare', hp: 2.4, damage: 1.3, xp: 3.5, size: 1.22 },
      { name: 'Elite', hp: 4.5, damage: 1.6, xp: 8, size: 1.4 },
      { name: 'Legendary', hp: 9, damage: 2, xp: 20, size: 1.65 },
    ],
    odds: [0, 0.07, 0.02, 0.004], // how often a machine of a camp is of each rank (the rest are ordinary); a rank has as many modifiers as its number (tables/modifiers.js)
  },
  shock: { times: 1.15 }, // a machine that is shocked takes so many times what it would
  slow: { times: 0.55 }, // a machine that is slowed goes so many times as fast
  freeze: { times: 1.25 }, // a machine that is frozen takes so many times what it would
  beacon: { xp: 0.3 }, // a beacon lit for the first time: that share of what the hero's level asks
  rescue: { xp: 0.4 }, // a survivor freed for the first time: that share too
  rest: { reach: 6, calm: 4, rate: 0.25 }, // by the fire of a camp of survivors, within `reach` m, `calm` s after the last blow taken: that share of integrity, shield and energy a second
  node: { weak: 0.12, most: 0.4 }, // a root of the corruption destroyed: the land's Guardian has that share less health on this visit — `most` at the most
  burn: { time: 4, tick: 0.5, dps: 6 }, // s a fire lasts, s between two bites of it, and what it takes a second (at level 1)
};

/** Experience needed to leave level `level`. */
export const xpFor = (level, T = TUNING) => Math.round(T.xp.base * level ** T.xp.power);
