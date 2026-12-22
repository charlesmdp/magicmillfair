// Switches of the game that are decided here, not by the visitor.
export const FEATURES = {
  // Who may leave their avatar and fly the camera about: 'everyone', or 'admin' (the administrator alone —
  // the button and the F key are then hidden from everybody else).
  freeCamera: 'admin',
  // What a village costs, written by its name on the large map (false: its name alone).
  mapPrices: false,
};

// What is released. The code of a novelty is delivered switched off; the owner switches it on from the page
// /admin, the server keeps the switch (server/release.js) and every browser is told at once — no new delivery.
// Below: what each switch is worth where nobody has decided anything yet. A browser with no server behind it
// (plain files, a development page) has nothing switched on: the game as it was. Every future switch goes here.
export const RELEASE = {
  slide: false, // Mostly Down, the water slide (an extra: src/extras)
  pond: false, // The Endless Pond: three circuits on the Great Pond, run for as long as one can (an extra)
  boats: false, // Harbor Heaven: radio-controlled boats racing on the Great Pond (an extra)
  hill: false, // Jump the Logs: up a long slope while logs, barrels and boulders roll down it (an extra)
  crack: false, // Bouncy Rock: up a cleft between two needles of rock, from wall to wall (an extra)
  hollow: false, // The Nuclear Cave (it was The Hollow Hill): a race flown under the ground, one lap against the clock (an extra)
  waves: false, // Big Tsunami: on a bank of sand off the north beach the sea comes in — one holds as long as one can (an extra)
  lava: false, // No Touch Lava!: basalt columns in the crater of a volcano off the pier head, and lava that only rises (an extra)
  stones: false, // the stepping stones: a stair down from the far end of the pier, behind the big wheel, and a causeway of basalt to the foot of the volcano, where one asks to play: the arch and the boards of the game stand there then, not on the pier — built only while `lava` is on (an extra; a place, not a game)
  hive: false, // Bee Fly: four combs over a net in the wood south of the Great Pond, and the wax one stands on gives way (an extra)
  flip: false, // Mostly Up & Down: one runs by oneself in a machine along the pier, and turns gravity over (an extra)
  spiral: false, // Spiral of Death: a track wound round a tower in the bay, up to its bell (an extra)
  cars: false, // Karting Simulator: radio-controlled cars raced on a table, seen from above (an extra)
  golf: false, // Balthazar Golf: nine holes of crazy golf round the acid pond (an extra)
  ages: false, // War Through the Ages: two armies on one road, from the stone age to the atom: units, turrets, and an age to reach before the other does (an extra)
  raft: false, // Wild River: a raft down a river in its own canyon, on a headland north of the golden dog, to the sea (an extra)
  walls: false, // Run the Walls: a ruin one crosses by running along its walls, from wall to wall, and winding time back after a fall (an extra)
  sneak: false, // Robots Can See You: alleys patrolled by robots that see: one slips through unseen (an extra)
  mine: false, // Little Mine Train: a mine cart through the mountains: lean, brake, jump the gaps (an extra)
  coaster: false, // Hold the Rails!: a roller coaster one drives oneself through every mountain: stray from the rails and one falls (an extra)
  dash: false, // The Dash: a race on foot against the clock — ten courses along the ways of the world, another one every ten minutes: the arch one starts under is somewhere else each time (an extra)
  cross: false, // Look Both Ways: an old causeway that goes on for ever, far out over the sea — one hops from lane to lane among wrecks that still drive themselves, mine trains, pontoons where the deck is gone and belts, a sweeper behind; its arch stands in the south-west corner of the west meadow (an extra)
  herd: false, // The Rusty Herd: a herd of machines that were beasts of burden thunders down a canyon that never ends, far out west — one rides one of them, steers it between the walls and round the rocks, and leaps from back to back before each has had enough; its arch stands in the south-west corner of the west meadow, by that of the causeway (an extra)
  tree: false, // Up the Tall Tree: a tree as tall as a tower on an islet far out at sea — one climbs round its trunk from back to back and from branch to branch, helped by a giraffe, toucans, sloths, monkeys and snakes, to the nest at the top; a race for those who leave together; its arch is the third of the row in the south-west corner of the west meadow (an extra)
  high: false, // Higher Ground: a board game played life-size on an old platform far out at sea, for one (against a robot), two or three — two robots each, in a toga and a laurel wreath; a turn is a step, then a storey (a reactor drum; on the third, a glowing core that seals the tower); whoever steps up onto a third storey wins; played with the pointer alone — a robot, a green square, an orange square —, what is to be done written on the screen at every step; its arch stands on the grass south-west of the mouth of The Nuclear Cave (an extra)
  lands: false, // World in Pieces: a planet of 130 lands in seven regions, seen from above, and seven empires that differ — one plays one of them, alone against the six others or at a table with other visitors (the game plays the empires nobody took): a year is four seasons, gold comes in spring, armies march and ships carry them, spies and forts; a conquest played alone is kept from one visit to the next; its arch stands on the grass south-west of the mouth of The Nuclear Cave (an extra)
  empire: false, // Robot Empire: a large conquest game on the map of the world, flat like a page of an atlas — the real continents, 130 lands in seven regions, mountain ranges that shut borders — and seven empires of robots that differ (the Russian, the French, the English, the Japanese, the American, the Brazilian, the African): a year is four seasons, money comes in spring, robots are raised in cities and march from land to land, galleons carry them from coast to coast and fight nobody, forts, spies; one plays with the pointer on a screen of its own, alone against the six others (the conquest is kept) or at a table with other visitors (the game plays the empires nobody took); its arch and its map table stand in the west meadow (an extra)
  paint: false, // Wet Paint: paintball in two or three teams, in a round yard of its own far out at sea — a match every three minutes, cover laid out anew each time, paint-bots that make up the teams; its arch stands on the grass south-west of the mouth of The Nuclear Cave (an extra)
  sanctuary: false, // The Sanctuary: a great hall of stone in the mountain — a church, a mosque and a synagogue under one roof, and its deep music (an extra; a place, not a game)
  guide: true, // Barnaby the butler: a robot in a dinner suit and a top hat by the carport of the mill, who sends whoever arrives to the games — "free to try" (an extra; the owner asked for him to be there)
  plane: true, // a plane in the sky: it crosses high over the oasis every five minutes, and whoever looks at it is told what their robot thinks of it (an extra; the owner asked for it to be there)
  caves: true, // the caves are safe places: only those nearby hear what is said there (an extra)
  stats: true, // the game in figures: the counters and the page /opendata (an extra)
  stars: true, // the stars of the big attractions on the map, with their names (off: the map names its places only)
  newsBoards: true, // the three wooden boards of what is new, by the poppy field (off: taken away at once, in every browser — no refresh)
  arrival: false, // the arrival as the film opens: for who walks in, the whole oasis in the picture, then the camera comes down and round onto their robot — five seconds and a half, four for who has been here; a key, a click or a finger cuts it short (off: straight to the robot's back, as ever)
  sponsors: true, // the sponsors: their panels over the boards of the games, on the gondolas, the beach huts and the backdrop of the shooting gallery, the boards of five, the Trading Post, the wall of thanks, their cards in the shop, the page /sponsors (off: all of it gone at once, in every browser, no refresh — every panel painted plain, nothing of theirs said or sold; what they hold is kept, and is back with the switch. The plaques of the companions and the sky villages are not theirs: they have switches of their own)
  plaqueWall: false, // the wall of the companions: 324 more plaques (no. 73 to 396) on four galleries in the cliff round the golden dog, and the stair up to them — shown and sold only while on (off: gone at once, no refresh)
  sky: 'hidden', // the sky villages: 'hidden' (nothing of them), 'soon' (their gate, closed), 'open'
  userRooms: false, // rooms that players make for themselves
  // any name written in the address (?room=a-name) is a room of its own, free. Off — as the fair is delivered —
  // only the common rooms exist, for everybody but the owner. (A server started with FREE_ROOMS=1 has it on
  // where nobody decided: the tests and the development server are.)
  freeRooms: false,
  fish: false, // fishing: by any water one casts a line, strikes when the float goes under, and fights what is on the hook — fifty-five fish and animals and twenty lost things, kept in a book of one's own; the others see the rod, the float and the catch (an extra; not a game with a board)
  arena: false, // the arena: a ring on piles on the slope of the north-western meadow, before the wall of thanks, where two to five robots fight each other with the powers of the RPG — each chooses a class and four of its powers, the last one standing wins the round; alone one spars with machines, or fights the five champions of the fair one after the other; the RPG's files are fetched when somebody walks in, never before (an extra)
  galleons: false, // the galleons: four great ships at anchor out at sea that one takes at the far end of the pier and sails on the open water, their broadsides, hulls that give way and ships that go down — and two that sail a round of that sea by themselves and fire back (an extra)
  dive: false, // diving under the water — where it is deep one goes under and swims in three dimensions — and a secret cave under the sea, to be found (an extra; a place, not a game)
  weapons: false, // toy weapons: a cork gun and a spark zapper anybody can draw (C) — a robot that is hit falls as after a strange mushroom, and stands again where it fell (an extra; not a game)
  bar: false, // The Velvet Gasket: a hidden cabaret of robots in a cave of its own under the southern slopes — one pays in flowers, one drinks "Alcooil", and what comes off on the stage is hardware (an extra; a place, not a game)
  // The regulars: robots the fair runs itself in the common rooms — they walk, sit, swim, ride the wheel, race quads,
  // try the booths, climb, dive, see the sights, each its own way —, so that nobody arrives in an empty valley; fewer
  // as visitors come; never in a room a player made nor in a private village; the administrator is shown which they
  // are (net/Regulars.js)
  regulars: false,
  // …how many of them: at the quietest hour of the valley, and at its busiest — the room goes between the two as the
  // hours go, a few at night, the most of an evening, and who they are changes all the time (net/RegularCast.js).
  // Two numbers (RELEASE_NUMBERS: what each may be)
  regularsLeast: 10,
  regularsMost: 110,
  // …the boards of the games show what they scored — nothing anybody would envy — among the visitors' scores: worked
  // out by each page (net/RegularScores.js), never kept by the server, whose own lists (the page /admin) hold the
  // visitors' alone
  regularScores: false,
  // …and now and then one of them — one, never a band — follows a visitor to the game the visitor goes to play, and
  // plays it too
  regularsFollow: false,
  under: false, // Still Humming: a cave under the oasis in two dimensions, down Service Lift No. 3 by the valley path — what one finds opens new ways — and a big screen by the lift where the others watch it live (an extra)
  // The weather where one is: a setting each visitor may switch on for themselves — the valley under the weather and
  // the hour of their own place (MET Norway's forecast, asked by the server: server/weather.js; the light, the rain,
  // the snow, the night: src/weather/, fetched only by who switches it on). This switch says whether the setting is
  // offered at all — a thing of the Game Pass: who holds the pass switches it on, the others are shown the pass —;
  // the administrator is offered it either way, to try it first.
  weather: false,
  // The RPG (src/rpg, docs/rpg): machines to fight west of the valley, components to find, a shell to build — laid
  // over the game like an extra, its code fetched only by who gets it. `rpg`: everybody who opens the address /rpg
  // gets it (off — as delivered —: the administrator alone, there, to try it first). `rpgEverywhere`: it is part of
  // the fair — everybody gets it, at / too. With both off the fair fetches nothing of it and does nothing for it.
  rpg: false,
  rpgEverywhere: false,
};
export const SKY_STAGES = ['hidden', 'soon', 'open'];
/** The switches that are numbers: [the least, the most] each may be — whole numbers. */
export const RELEASE_NUMBERS = { regularsLeast: [0, 120], regularsMost: [0, 120] };
/** Switches made clean: only those above, each of its kind; what is missing or wrong is as in `base`. */
export function cleanRelease(given, base = RELEASE) {
  const out = { ...base };
  if (!given || typeof given !== 'object') return out;
  for (const k of Object.keys(RELEASE)) {
    if (k === 'sky') { if (SKY_STAGES.includes(given[k])) out[k] = given[k]; }
    else if (RELEASE_NUMBERS[k]) { const [least, most] = RELEASE_NUMBERS[k]; if (Number.isInteger(given[k]) && given[k] >= least && given[k] <= most) out[k] = given[k]; }
    else if (typeof given[k] === 'boolean') out[k] = given[k];
  }
  return out;
}

/**
 * Does the address ask to see the sky villages ahead of everybody (?sky=1)? Granted to the administrator only —
 * and on a development page (see main.js): for everybody else the switch `sky` above decides.
 */
export const skyAsked = () => typeof location !== 'undefined' && /[?&]sky=1\b/.test(location.search);

/**
 * The preview of a fair gone viral (app/crowd.js): how many imaginary sponsors are asked for — `?crowd=100` in the
 * address of the game, `?preview=100` in that of the page of the sponsors —, from 1 to CROWD_MAX; anything else
 * (nothing, a word) is CROWD_MAX.
 */
export const CROWD_MAX = 100;
export const crowdCount = (asked) => { const n = Math.floor(Number(asked)); return n >= 1 ? Math.min(CROWD_MAX, n) : CROWD_MAX; };
/** Does the address of the game ask for that preview (`?crowd`, `?crowd=100`)? How many sponsors — 0: it does not. Granted to the administrator only (main.js). */
export const crowdAsked = () => { const m = typeof location !== 'undefined' && /[?&]crowd(?:=([^&#]*))?(?:[&#]|$)/.exec(location.search); return m ? crowdCount(m[1]) : 0; };
