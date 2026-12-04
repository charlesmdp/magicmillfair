// What makes a machine out of the ordinary. Plain data: a modifier is a word before the machine's name and a few
// numbers the rules know what to do with (core/instance.js) — they combine: a Rare machine has one, an Elite two,
// a Legendary three, drawn from the seed of its camp.
//
//   speed, haste   so many times as fast on its legs, and between two blows
//   hp             so many times the health
//   resist         a share less of every hit
//   regen          a share of its health back every second
//   burst          when it falls it bursts — { delay: s, with a ring on the ground meanwhile; radius: m; damage }
//   split          when it falls, so many smaller ones of its family stand where it was
export const MODIFIERS = {
  hasted: { name: 'Hasted', speed: 1.35, haste: 1.3 },
  plated: { name: 'Plated', hp: 1.4, resist: 0.25 },
  mending: { name: 'Mending', regen: 0.04 },
  volatile: { name: 'Volatile', burst: { delay: 0.9, radius: 4.2, damage: [16, 22] } },
  splitting: { name: 'Splitting', split: 2 },
};
