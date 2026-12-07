// Fishing: what there is to catch — fifty-five fish and other animals, and twenty things somebody lost. Each has a
// model (a free one: the README's credits name them all; public/assets/fish), a name, the waters it lives in, how
// rare it is, how long it runs — the least, the usual, the most, in centimetres —, how it fights, and what its card
// says. Nothing here draws anything: the rules (rules.js) and the test read it without a browser.

export const RARITY = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];

/**
 * The waters. `shore`: the sea where it is shallow — off the beach, by the stones; `deep`: the sea where it is deep —
 * off the pier; `fresh`: the ponds, the pools, the lake of the mountain; `acid`: the pond of acid in the woods.
 */
export const WATERS = { shore: 'the shallows', deep: 'deep water', fresh: 'fresh water', acid: 'the acid pond' };

// [id, model, name, kind, waters, rarity, [least, usual, most] cm, [pull, temper] (0 to 1: how hard it drags, how
// suddenly it turns), what its card says, more (optional — { paint: [r, g, b] another coat on the same model: the colour
// its main coat is turned to; glow: how much of it shines by itself; often: how much more or less often it bites than
// the others of its rarity })]
const ALL = 'shore deep fresh acid', SEA = 'shore deep';
const TABLE = [
  // ---- the shallows
  ['clown', 'cute/Clownfish', 'Class Clown', 'fish', 'shore', 1, [6, 11, 18], [0.2, 0.6], 'It has been practising one joke all week.'],
  ['bluetang', 'cute/BlueTang', 'Blue Monday', 'fish', 'shore', 1, [12, 25, 38], [0.3, 0.4], 'It was having a bad week already.'],
  ['lemon', 'cute/YellowTang', 'Lemon Drop', 'fish', 'shore', 1, [10, 18, 25], [0.25, 0.5], 'Sour for about a second.'],
  ['tang', 'cute/Tang', 'Tangy Tang', 'fish', 'shore', 2, [12, 20, 30], [0.3, 0.5], 'Its parents had run out of names.'],
  ['flutter', 'cute/ButterflyFish', 'Flutterby', 'fish', 'shore', 1, [8, 14, 22], [0.2, 0.7], 'It never did become a caterpillar.'],
  ['cardinal', 'cute/CardinalFish', 'His Eminence', 'fish', 'shore', 2, [4, 8, 12], [0.15, 0.3], 'Blesses the bait before eating it.'],
  ['grandma', 'cute/RoyalGramma', 'Royal Grandma', 'fish', 'shore', 2, [5, 8, 11], [0.15, 0.3], 'She knitted this reef herself.'],
  ['lavalamp', 'cute/MandarinFish', 'Lava Lamp', 'fish', 'shore', 3, [4, 6, 8], [0.2, 0.5], 'Do not stare. You will lose an afternoon.'],
  ['idol', 'cute/MoorishIdol', 'Pop Idol', 'fish', 'shore', 2, [12, 18, 24], [0.3, 0.6], 'Only swims on its good side.'],
  ['referee', 'cute/ZebraClownFish', 'The Referee', 'fish', 'shore', 2, [7, 12, 17], [0.25, 0.6], 'It saw the whole thing. No goal.'],
  ['pancake', 'cute/Flatfish', 'Pancake', 'fish', 'shore', 1, [20, 35, 60], [0.35, 0.1], 'Best served with syrup. Please do not.'],
  ['turbot', 'cute/Turbot', 'Turbo Turbot', 'fish', SEA, 1, [30, 55, 100], [0.45, 0.2], 'The fastest thing that has ever lain perfectly still.'],
  ['stressball', 'cute/Puffer', 'Stress Ball', 'fish', 'shore', 2, [10, 20, 40], [0.3, 0.8], 'Squeeze in case of Monday.'],
  ['seacow', 'cute/Cowfish', 'Sea Cow, Small', 'fish', 'shore', 3, [15, 25, 45], [0.35, 0.4], 'It moos. Nobody knows why.'],
  ['polly', 'cute/ParrotFish', 'Polly', 'fish', 'shore', 2, [30, 45, 90], [0.45, 0.5], 'Repeats everything the gulls say.'],
  ['polkadot', 'cute/CoralGrouper', 'Polka Dot', 'fish', SEA, 1, [30, 50, 100], [0.5, 0.3], 'Dressed for a party that was last week.'],
  ['donotpet', 'cute/Lionfish', 'Do Not Pet', 'fish', 'shore', 3, [20, 30, 45], [0.4, 0.6], 'The name is the whole manual.'],
  ['goth', 'cute/BlackLionFish', 'Goth Phase', 'fish', 'shore', 4, [20, 30, 45], [0.45, 0.7], 'It is not a phase.'],
  ['thinker', 'cute/Humphead', 'Big Thinker', 'fish', SEA, 3, [60, 100, 200], [0.6, 0.3], 'All that forehead, and it still took the bait.'],
  ['steve', 'others/Crab', 'Sideways Steve', 'animal', 'shore', 1, [6, 12, 25], [0.3, 0.9], 'He was on his way somewhere. Not this way.'],
  // ---- deep water
  ['paparazzo', 'cute/RedSnapper', 'Paparazzo', 'fish', 'deep', 1, [30, 60, 100], [0.5, 0.5], 'Snaps first, asks later.'],
  ['tuna', 'cute/Tuna', 'Canned Ambition', 'fish', 'deep', 1, [60, 120, 250], [0.7, 0.4], 'It always dreamed of making it big.'],
  ['engarde', 'cute/Swordfish', 'En Garde', 'fish', 'deep', 3, [150, 250, 450], [0.85, 0.7], 'Challenges the pier to a duel. Loses.'],
  ['loanshark', 'cute/Shark', 'Loan Shark', 'fish', 'deep', 3, [150, 300, 500], [0.9, 0.5], 'You owe it one worm. With interest.'],
  ['nosy', 'cute/GoblinShark', 'Nosy Neighbour', 'fish', 'deep', 4, [200, 350, 600], [0.9, 0.6], 'It only came up to see what you were doing.'],
  ['whitelie', 'sea/Shark', 'Great White Lie', 'fish', 'deep', 4, [300, 450, 650], [1, 0.5], 'It was THIS big. No, really, this time.'],
  ['sunday', 'cute/Sunfish', 'Sunday Driver', 'fish', 'deep', 3, [100, 180, 330], [0.8, 0.05], 'In no hurry. Indicator still on.'],
  ['lamp', 'cute/Anglerfish', 'Bedside Lamp', 'fish', 'deep acid', 4, [20, 60, 120], [0.6, 0.8], 'It was fishing too. Awkward.'],
  ['monday', 'cute/Blobfish', 'Monday Morning', 'fish', 'deep acid', 3, [20, 30, 40], [0.3, 0.05], 'Same.'],
  ['carpet', 'sea/Manta_ray', 'Flying Carpet', 'fish', 'deep', 4, [300, 450, 700], [0.9, 0.3], 'No refunds on wishes.'],
  ['clogs', 'sea/Dolphin', 'Clever Clogs', 'animal', 'deep', 4, [180, 250, 400], [0.8, 0.9], 'It let you win. It wants you to know that.'],
  ['whale', 'sea/Whale', 'Pocket Whale', 'animal', 'deep', 5, [600, 1200, 2500], [1, 0.2], 'Does not fit in the pocket.'],
  ['wharfrat', 'others/Rat', 'Wharf Rat', 'animal', SEA, 2, [18, 25, 35], [0.3, 1], 'He lives under the pier. You are in his garden.'],
  // ---- fresh water
  ['goldfish', 'cute/Goldfish', 'Three-Second Memory', 'fish', 'fresh', 1, [8, 15, 30], [0.2, 0.5], 'It has already forgiven you.'],
  ['bluegold', 'cute/BlueGoldfish', 'Goldfish, Feeling Blue', 'fish', 'fresh', 3, [8, 15, 30], [0.2, 0.3], 'It is fine. Really. Do not ask.'],
  ['koi', 'cute/Koi', 'Lucky Koi', 'fish', 'fresh', 2, [30, 60, 95], [0.5, 0.4], 'Lucky for you. Less so for the koi.'],
  ['drama', 'cute/Betta', 'Drama Queen', 'fish', 'fresh', 2, [4, 6, 8], [0.25, 1], 'The fight was mostly for show.'],
  ['change', 'cute/Tetra', 'Small Change', 'fish', 'fresh', 1, [2, 4, 6], [0.1, 0.6], 'Keep it.'],
  ['nibbles', 'cute/Piranha', 'Nibbles', 'fish', 'fresh acid', 3, [15, 25, 50], [0.55, 0.9], 'Count your fingers. You do have fingers?'],
  ['whiskers', 'cute/ArmoredCatfish', 'Sir Whiskers', 'fish', 'fresh', 2, [10, 30, 55], [0.45, 0.2], 'Knighted for services to the mud.'],
  ['idea', 'cute/FlowerHorn', 'Bright Idea', 'fish', 'fresh', 3, [20, 30, 42], [0.4, 0.5], 'The bump is where it keeps it.'],
  ['jane', 'sea/Fish1', 'Plain Jane', 'fish', 'fresh', 1, [15, 25, 40], [0.3, 0.3], 'A fish. That is the whole fish.'],
  ['guy', 'sea/Fish2', 'Regular Guy', 'fish', 'fresh', 1, [15, 28, 45], [0.3, 0.3], 'Has opinions about lawns.'],
  ['suspect', 'sea/Fish3', 'Usual Suspect', 'fish', 'fresh', 1, [18, 30, 50], [0.35, 0.4], 'It was at the pond all night. Ask anyone.'],
  ['mint', 'sea/Fish1', 'Mint Condition', 'fish', 'fresh', 2, [15, 25, 40], [0.3, 0.4], 'Never been caught. Until now.', { paint: [0.1, 0.62, 0.48] }],
  ['tomato', 'sea/Fish2', 'Tomato Soup', 'fish', 'fresh', 2, [15, 28, 45], [0.35, 0.4], 'Best not served cold.', { paint: [0.72, 0.07, 0.04] }],
  ['plum', 'sea/Fish3', 'Plum Job', 'fish', 'fresh', 2, [18, 30, 50], [0.35, 0.3], 'Does very little. Gets paid in worms.', { paint: [0.33, 0.08, 0.5] }],
  ['prince', 'others/Frog', 'Prince, Allegedly', 'animal', 'fresh', 1, [5, 9, 15], [0.2, 1], 'You may kiss it. We take no responsibility.'],
  ['hose', 'others/Snake', 'Garden Hose', 'animal', 'fresh', 2, [60, 100, 180], [0.4, 0.7], 'Somebody left it running.'],
  ['kinked', 'others/Snake_angry', 'Garden Hose, Kinked', 'animal', 'fresh', 3, [60, 110, 200], [0.55, 0.9], 'It has a complaint, and it is you.'],
  ['thing', 'others/Apatosaurus', 'The Thing in the Pond', 'animal', 'fresh', 5, [400, 700, 1200], [1, 0.4], 'Nobody will believe you. Good.', { paint: [0.16, 0.4, 0.3] }],
  // ---- the acid pond
  ['glowstick', 'cute/Tetra', 'Glow Stick', 'fish', 'acid', 1, [2, 4, 7], [0.15, 0.8], 'Shake before use.', { paint: [0.25, 1.0, 0.2], glow: 0.9 }],
  ['halflife', 'cute/Goldfish', 'Half-Life Goldfish', 'fish', 'acid', 1, [8, 15, 30], [0.3, 0.6], 'Half as lively every eight days.', { paint: [0.45, 0.95, 0.1], glow: 0.6 }],
  ['meltdown', 'cute/Koi', 'Meltdown Koi', 'fish', 'acid', 3, [30, 60, 95], [0.6, 0.6], 'Warm to the touch. Do not touch.', { paint: [1.0, 0.32, 0.03], glow: 0.7 }],
  // ---- anywhere
  ['bait', 'cute/Worm', 'Your Own Bait', 'animal', ALL, 1, [6, 9, 14], [0.05, 0.3], 'You have caught the worm. The worm is unimpressed.', { often: 0.25 }],
  // ---- things somebody lost (they do not fight: they are heavy)
  ['lunch', 'things/FishBone', "Yesterday's Lunch", 'thing', ALL, 1, [12, 18, 25], [0.1, 0], 'Somebody got here before you.'],
  ['bone', 'things/Bone', 'A Bone to Pick', 'thing', ALL, 1, [15, 22, 30], [0.15, 0], 'With whoever threw it in.'],
  ['glove', 'things/Glove', 'The Other Glove', 'thing', ALL, 1, [18, 22, 26], [0.1, 0], 'The first one is still missing.'],
  ['bottle', 'things/Potion1_Empty', 'Bottle, No Message', 'thing', ALL, 1, [14, 20, 28], [0.1, 0], 'Somebody had nothing to say.'],
  ['message', 'things/Potion3_Filled', 'Message in a Bottle', 'thing', SEA, 2, [14, 20, 28], [0.1, 0], ''], // (its card says one of MESSAGES)
  ['map', 'things/Parchment', 'Soggy Treasure Map', 'thing', SEA, 2, [20, 30, 40], [0.05, 0], 'X marks a spot. The ink marks all the others.'],
  ['book', 'things/Book2_Closed', 'Swimming for Robots, Vol. 1', 'thing', 'fresh shore', 2, [18, 24, 30], [0.2, 0], 'Chapter one: do not.'],
  ['homework', 'things/Backpack', "Somebody's Homework", 'thing', 'fresh', 2, [30, 40, 50], [0.35, 0], 'The pond ate it. This time it is true.'],
  ['seachicken', 'things/ChickenLeg', 'Sea Chicken', 'thing', ALL, 2, [12, 16, 22], [0.1, 0], 'Technically seafood now.'],
  ['heart', 'things/Heart_Broken', 'A Broken Heart', 'thing', ALL, 3, [10, 14, 18], [0.1, 0], 'Somebody threw it away. Be gentle with it.'],
  ['padlock', 'things/Padlock', 'Lock, No Key', 'thing', 'fresh acid', 2, [6, 9, 12], [0.15, 0], 'The key is in another pond.'],
  ['key', 'things/Key2', 'Key, No Lock', 'thing', SEA, 2, [6, 9, 12], [0.05, 0], 'The lock is in another pond.'],
  ['coin', 'things/Coin_Skull', "Pirate's Loose Change", 'thing', SEA, 3, [3, 4, 5], [0.05, 0], 'Not legal tender. Not legal anything.'],
  ['necklace', 'things/Necklace1', 'Lost Necklace', 'thing', ALL, 3, [20, 28, 36], [0.05, 0], 'Somebody is still looking for it. Finders keepers.'],
  ['goblet', 'things/Chalice', 'Suspicious Goblet', 'thing', ALL, 3, [16, 22, 28], [0.2, 0], 'Do not drink from it.'],
  ['armour', 'things/Armor_Metal', 'Rusty Breastplate', 'thing', 'fresh deep', 3, [45, 55, 65], [0.6, 0], 'A knight went swimming once.'],
  ['crown', 'things/Crown', 'The Crown of the Deep', 'thing', 'deep', 4, [18, 24, 30], [0.3, 0], 'Heavy is the hook that lifts the crown.'],
  ['gold', 'things/Gold_Ingots', 'Gold Bars, Wet', 'thing', SEA, 4, [20, 30, 40], [0.8, 0], 'Still gold.'],
  ['chest', 'things/Chest_Closed', 'Treasure Chest', 'thing', SEA, 4, [50, 70, 90], [0.9, 0], 'Locked. Of course it is locked.'],
  ['openchest', 'things/Chest_Ingots', 'Treasure Chest, Open', 'thing', 'deep', 5, [50, 70, 90], [1, 0], 'Somebody found the key after all.'],
];

/** What the bottle says (one of them, drawn with the catch). */
export const MESSAGES = [
  'It says: "Send more bottles."',
  'It says: "If you can read this, the cork worked."',
  'It says: "Help. I am stuck on a beautiful island. Do not hurry."',
  'It says: "Wish you were here. — The Sea"',
  'It says: "To whom it may concern: I was not concerned."',
  'It says: "Day 412. The crab still will not talk to me."',
  'It says: "This bottle is the third of three. Read them in order."',
  'It says: "Buy milk."',
  'It is a receipt. For one bottle.',
  'It says: "Return to sender." There is no sender.',
  'It says: "Dear diary." The rest got wet.',
  'It says: "You are doing fine." That is all it says.',
];

/** Every catch: { id, n (its number, never to change: what is kept and what is told goes by it), model, name, kind, waters [..], rarity, size [..], pull, temper, line, tint, often }. */
export const SPECIES = TABLE.map(([id, model, name, kind, waters, rarity, size, [pull, temper], line, more = null], n) => ({ id, n, model, name, kind, waters: waters.split(' '), rarity, size, pull, temper, line, tint: more?.paint ? { paint: more.paint, glow: more.glow || 0 } : null, often: more?.often ?? 1 }));
export const BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

/** The rods: one is handed a better one as the book fills. [name, a model of public/assets/fish/gear, how many different catches earn it] */
export const RODS = [
  ['The Stick', 'gear/FishingRod_Lvl1', 0],
  ['The Decent Rod', 'gear/FishingRod_Lvl2', 6],
  ['The Good Rod', 'gear/FishingRod_Lvl3', 15],
  ['The Serious Rod', 'gear/FishingRod_Lvl4', 28],
  ['The Overkill', 'gear/FishingRod_Lvl5', 45],
];
/** Which rod (0 to 4) one holds with so many different catches in the book. */
export const rodFor = (kinds) => { let r = 0; for (let k = 0; k < RODS.length; k++) if (kinds >= RODS[k][2]) r = k; return r; };
