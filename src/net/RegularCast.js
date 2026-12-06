// Who the regulars are, and how many of them the valley holds at an hour (net/Regulars.js runs them; the boards of
// the games read the same people: net/RegularScores.js). Nothing here knows the world: numbers drawn from a seed, a
// place and the time everybody shares (net/api.js: sharedNow) — every page works out the same people.
//
// A room has SLOTS places for them. A place is somebody's for the time of a visit — half an hour to an hour — and
// somebody else's at the next: who that is (a name, colours, what it wears, how it likes to spend its time, how it
// moves) is drawn from the place and the visit alone. Most are seen once; some come back for a few days — two to a
// place, others every four days —, as people do: nobody is there day after day for ever, and no name either (the
// words names are made of change places every four days, and a plain one is only worn now and then). How many of
// the places are taken goes with the hour: few at night, many in the evening, never the same two days running —
// between `least` and `most`, which the owner sets (the page /admin).
import { packKit, PAINTS, FREE_COLORS } from '../../server/items.js';

export const SLOTS = 190; // the places of a room: about three in four have somebody who could be there at any time
export const LEAST = 10, MOST = 110; // as delivered: how many at the quietest hour, how many at the busiest
export const MOST_MAX = 120; // (what may be asked for at the most: there must be places enough)
export const CHAPTER = 300; // s: every so often a regular is at a place drawn for it alone (net/Regulars.js) — and it comes or goes at such a turn only
export const FIRST_ID = 9_000_001; // (the relay numbers its visitors from 1: no visitor ever has such a number)
const STAYS = 4; // days somebody who comes back keeps coming — and a word of the names stays at a place

// ---- numbers drawn from a seed: the same in every page ---------------------------------------------------------
export const hash = (...n) => { let h = 0x811c9dc5; for (const v of n) { h ^= v | 0; h = Math.imul(h, 0x01000193); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; } return h >>> 0; };
export const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const pick = (r, list) => list[Math.floor(r() * list.length) % list.length];
const unit = (...n) => hash(...n) / 4294967296;
/** A number between 0 and 1 that changes smoothly as `x` goes, another for every seed. */
function swell(x, seed) {
  const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f), a = unit(i, seed), b = unit(i + 1, seed);
  return a + (b - a) * s;
}

// ---- how many: the hours of the valley ---------------------------------------------------------------------------
// How full it is at each hour of the day (UTC), 0 … 1, as a fair known on two continents lives its days: nearly
// nobody before dawn, more and more through the afternoon, the most in the evening.
const HOURS = [0.42, 0.34, 0.26, 0.18, 0.12, 0.08, 0.07, 0.1, 0.16, 0.24, 0.33, 0.42, 0.5, 0.55, 0.6, 0.66, 0.74, 0.84, 0.94, 1, 0.97, 0.86, 0.7, 0.55];
/**
 * How full the valley is at the time `t` (s), 0 (its quietest) … 1 (its busiest): the hour of the day, a day that
 * is busier or quieter than the last (the end of the week a little busier), and a slow swell over it all — three
 * quarters of an hour, a quarter —, so that no two evenings are alike.
 */
export function tide(t) {
  const h = (((t / 3600) % 24) + 24) % 24, i = Math.floor(h), f = h - i, s = f * f * (3 - 2 * f), hour = HOURS[i] + (HOURS[(i + 1) % 24] - HOURS[i]) * s;
  const day = Math.floor(t / 86400), busy = 0.82 + 0.36 * unit(0xda7, day) + ([5, 6, 0].includes((((day + 4) % 7) + 7) % 7) ? 0.1 : 0); // (day 0 was a Thursday)
  const over = (swell(t / 2700, 0x51) - 0.5) * 0.3 + (swell(t / 900, 0x52) - 0.5) * 0.12;
  return Math.min(1, Math.max(0, hour * busy + over - 0.04));
}
/** How many of them the valley would hold at the time `t` (s), between `least` and `most`. */
export const wanted = (t, least = LEAST, most = MOST) => least + (Math.max(least, most) - least) * tide(t);
/** The owner's two numbers made clean: whole, 0 … MOST_MAX, the least never over the most. */
export function cleanRange(least, most) {
  const n = (v, d) => (Number.isFinite(v) ? Math.min(MOST_MAX, Math.max(0, Math.round(v))) : d), hi = n(most, MOST);
  return { least: Math.min(n(least, LEAST), hi), most: hi };
}

// ---- the places ---------------------------------------------------------------------------------------------------
/**
 * The places of a room: for each when somebody is there (a visit every `period` s, which lasts `duty` of it), its
 * rank among them (a device that draws only a share of them draws those under that share), a seed for its ways.
 */
export function makeSlots() {
  const slots = [];
  for (let i = 0; i < SLOTS; i++) {
    const r = rng(hash(0x5eed, i));
    slots.push({ i, id: FIRST_ID + i, seed: hash(0xbeef, i), period: (46 + r() * 38) * 60, phase: r() * 7200, duty: 0.62 + r() * 0.24, rank: unit(0x7151, i) });
  }
  return slots;
}
/** How many of the places have somebody who could be there, on the average (the sum of their `duty`). */
export const crowdOf = (slots) => slots.reduce((n, s) => n + s.duty, 0);
/** The visit the place `slot` is on at the time `t` (s): { visit, since (s it has lasted) } — or null: between two. */
export function visitOf(slot, t) {
  const u = t + slot.phase, k = Math.floor(u / slot.period), since = u - k * slot.period;
  return since < slot.period * slot.duty ? { visit: k, since } : null;
}
/**
 * Is whoever has the place `slot` for the visit `v` in the room at the time `t`? Each visit has its number, drawn
 * once (0 … 1): it is there while that number is under the share of the places the hour fills — as the hour stood
 * when its chapter began: somebody comes, or goes, at the turn of a chapter, never in the middle of what it does.
 * `humans`: the visitors in the room — as many fewer of them are wanted (at once: a visitor comes, one of them goes).
 */
export function isThere(slot, v, t, { least = LEAST, most = MOST, crowd, humans = 0 }) {
  const c = Math.floor(v.since / CHAPTER), t0 = t - (v.since - c * CHAPTER);
  return unit(0x9f10, slot.i, v.visit) * crowd < wanted(t0, least, most) - humans;
}

// ---- who they are -------------------------------------------------------------------------------------------------
// Names as visitors choose them. The words they are made of are dealt between the places — a word is one place's
// at a time, whatever is written after it —, so that no two of them ever bear the same name at once; every four
// days (an `era`) the words change places, and a word may be worn plain one era in four only: the rest of the time
// it comes with something more, as the names of those who found theirs taken do. So a name is there for a few days,
// and then is not. One in five keeps the name the game gives who chooses none ("Visitor 47": two of those may meet, as two
// visitors may).
const FIRST = ('Emma Liam Noah Olivia Lucas Mia Leo Chloe Hugo Lea Louis Jade Jules Lina Arthur Alice Adam Ines Nathan Sarah Tom Zoe Theo Eva Enzo Nina Paul Lola Max Anna Ben Julia Sam Clara '
  + 'Felix Maya Oscar Elise Victor Margot Simon Agathe Martin Elsa Axel Nora Marco Sofia Diego Carla Pablo Elena Mateo Lucia Luca Giulia Matteo Chiara Jonas Hanna Lukas Lena Finn Mila Emil Ida '
  + 'Nils Freya Erik Astrid Lars Saga Mikkel Signe Jack Lily Harry Grace Oliver Ella Charlie Ruby George Isla Jacob Evie Ethan Ava Mason Harper Logan Aria Owen Abby Caleb Naomi Dylan Piper '
  + 'Yuki Haru Sora Ren Aiko Kenji Mei Hana Riku Daichi Arjun Priya Rohan Anya Kiran Dev Omar Leila Karim Yara Amir Nour Zara Tariq Ivan Dasha Dmitri Katya Nikola Petra Marek Zofia Jan Ola '
  + 'Tiago Bruna Rafael Camila Thiago Luiza Kofi Ama Tunde Zuri Amara Kwame Nia Jabari Malik Imani Andre Bianca Cedric Dalia Edgar Fiona Gabin Helga Ismael Joana Kasper Lotte Milan Nadia '
  + 'Otis Paloma Quentin Rosa Stefan Talia Ulysse Vera Wilma Xavier Yann Zelda Alba Bastien Celia Dorian Esme Florian Greta Henri Ilona Joris Klara Lorenzo Maelle Noe Odile Pierre Romy '
  + 'Soren Tessa Uma Valentin Wendy Yasmin Zack Amelie Basile Colette Damien Edith').split(' ');
const WORDS = ('Nova Pixel Moss Juno Tinker Bolt Echo Sprocket Luma Rusty Olive Kiwi Dash Mango Pebble Ziggy Sunny Nori Cricket Fable Tofu Wren Biscuit Comet Mika Otto Pip Sable Tango Yuzu Clover Gizmo '
  + 'Atlas Bean Cosmo Dottie Ember Fig Gus Hazel Indy Jinx Koda Lark Milo Noodle Onyx Peach Quill Remy Scout Taro Vega Waffle Xan Zuzu Archie Birdie Chip Dune Goose Hopper Iggy Jelly '
  + 'Rocket Pickle Mochi Pepper Ginger Cocoa Maple Willow Aspen Birch Cedar Fern Sage Basil Plum Cherry Lemon Peanut Cashew Pretzel Bagel Muffin Crumpet Toast Sprinkle Marble Button Zipper '
  + 'Bubble Fizz Spark Flash Blip Glitch Widget Gadget Doodle Scribble Sketch Inky Smudge Boulder Cobble Flint Slate Quartz Opal Jasper Amber Coral Pearl Reef Tide Drift Breeze Gale Thunder '
  + 'Misty Frosty Snowy Icicle Dawn Dusk Twilight Midnight Shadow Eclipse Meteor Orbit Nebula Astro Stella Solar Photon Quark Neutron Proton Isotope Fusion Circuit Diode Vector Byte Kilo Giga '
  + 'Nitro Diesel Piston Cog Rivet Washer Spanner Anvil Dusty Sandy Rocky Mossy Leafy Twiggy Acorn Chestnut Walnut Pecan Ferret Weasel Lynx Puma Koala Lemur Tadpole Minnow Guppy Kraken '
  + 'Narwhal Orca Pelican Heron Sparrow Finch Magpie Falcon Osprey Tumble Wobble Zigzag Pogo Yoyo Bingo Domino Jigsaw Kazoo Banjo Bongo Tuba Fiddle Waltz Jazzy Disco Mambo Samba Polka').split(' ');
const ADJS = ('Silent Lazy Happy Sleepy Grumpy Sneaky Speedy Turbo Mega Tiny Mighty Lucky Fuzzy Dizzy Jolly Brave Clever Witty Rustic Shiny Golden Silver Crimson Azure Cosmic Atomic Electric Frozen '
  + 'Burning Wild Calm Swift Slow Loud Quiet Hungry Royal Funky Groovy Salty Spicy Sweet Sour Chill Epic Hyper Mellow Cheeky').split(' ');
const NOUNS = ('Fox Wolf Bear Panda Tiger Lion Otter Badger Owl Hawk Raven Crow Duck Gander Swan Frog Toad Newt Gecko Turtle Snail Crab Shrimp Squid Whale Shark Dolphin Seal Penguin Puffin '
  + 'Robot Droid Rider Racer Star Moon Cloud Storm Wind Wave Gear Wrench Taco Cookie Donut Melon Wizard Knight Pirate Ninja Ranger Pilot Captain Baker Gamer Diver Climber Walker Dancer Drummer '
  + 'Sailor Farmer Hiker Skater').split(' ');
// (what is written before or after a word by who found it taken)
const BEFORE = ['Its', 'Mr', 'The', 'Lil', 'Just', 'Not', 'Sir', 'Dr'], AFTER = ['x', '_', 'XD', 'Jr', 'Pro', 'Plays', 'Wins', 'Here', 'Vibes', 'Fan'];
// One in ten wears something that is paid for (a hat, a rare paint, a size or a colour of the Game Pass); the others
// are as a newcomer is: a free colour, nothing else.
const PAID_HATS = [1, 2, 3, 5, 6, 11, 16]; // (cap, straw hat, beanie, cowboy hat, crown, propeller cap, sombrero: player/Cosmetics.js)
const PAID_PAINTS = ['gold', 'chrome', 'galaxy', 'tiger', 'frost'].map((p) => PAINTS.indexOf(p)).filter((i) => i > 0);
// What one does with one's time: so many chances of each (every one walks between two of them). Some rest and
// look, some swim, some are there for the games, some to see the whole valley.
export const LIKES = [
  { rest: 5, view: 3, swim: 1, wheel: 1, booth: 1, visit: 1 },
  { swim: 4, rest: 2, wheel: 1, view: 1, visit: 1, dive: 2 },
  { quad: 2, booth: 3, climb: 3, wing: 2, dive: 1, wheel: 1, rest: 1 },
  { booth: 3, wheel: 2, climb: 2, quad: 1, wing: 2, rest: 2, view: 1 },
  { visit: 5, view: 3, rest: 2, swim: 1, climb: 1, booth: 1 },
  { visit: 4, dive: 1, swim: 2, view: 2, wheel: 1, booth: 1, rest: 2 },
];
/**
 * A name for somebody at the place `i` in the era `era`, drawn with `r`: as visitors write theirs — sixteen letters
 * at the most. (FIRST and WORDS have more words than there are places: each place has one of each in an era, no two
 * places the same.)
 */
export function nameOf(i, era, r) {
  const what = r();
  if (what < 0.2) return `Visitor ${10 + Math.floor(r() * 90)}`;
  const number = () => (r() < 0.25 ? String(Math.floor(r() * 10)).padStart(2, '0') : String(2 + Math.floor(r() * 97)));
  let name;
  if (what < 0.76) {
    // one word — a first name, or a word one took for a name: this place's, in this era
    const first = what < 0.5, list = first ? FIRST : WORDS, k = (i + era * (first ? 37 : 53)) % list.length, plain = ((hash(first ? 0x91a : 0x91b, k) + era) & 3) === 0;
    name = list[k];
    // (worn plain where it may be, and then mostly; else with something to tell it from the others who bear it)
    if (!plain || r() < 0.3) {
      const how = r(), dressed = how < 0.5 ? name + number() : how < 0.72 ? pick(r, BEFORE) + name : name + pick(r, AFTER);
      name = dressed.length <= 16 ? dressed : name + number();
    }
  } else {
    // two words: those whose number, counted by the places, is this place's — a quarter of them in an era
    const all = Math.ceil((ADJS.length * NOUNS.length - i) / SLOTS), turn = (4 - (era % 4)) % 4, g = i + (turn + 4 * Math.floor(r() * Math.ceil((all - turn) / 4))) * SLOTS;
    name = `${ADJS[Math.floor(g / NOUNS.length)]}${r() < 0.25 ? '_' : ''}${NOUNS[g % NOUNS.length]}`;
    if (r() < 0.25 && name.length <= 14) name += number();
  }
  // (…no capital, as those write who do not bother)
  return r() < 0.28 ? name.toLowerCase() : name;
}

/**
 * Who has the place `slot` for its visit number `visit`: { key (who it is, a number: the same one comes back with
 * the same), name, guest (it bears the name the game gives), color, kit, look: { hat, size }, likes, and how it
 * moves — runs, hops, stops, sway, road }. Four visits in ten are of somebody who comes back.
 */
export function personOf(slot, visit) {
  const era = Math.floor((visit * slot.period - slot.phase) / 86400 / STAYS), u = unit(0x9e1, slot.i, visit);
  const key = u < 0.4 ? hash(0xfa7, slot.i, era, u < 0.2 ? 0 : 1) : hash(0x0ff, slot.i, visit);
  const r = rng(key), name = nameOf(slot.i, era, r), paid = r() < 0.1;
  const color = paid && r() < 0.5 ? FREE_COLORS + Math.floor(r() * 16) : Math.floor(r() * FREE_COLORS);
  const hat = paid && r() < 0.7 ? pick(r, PAID_HATS) : 0, paint = paid && (hat === 0 || r() < 0.5) && PAID_PAINTS.length ? pick(r, PAID_PAINTS) : 0;
  const size = paid && r() < 0.25 ? 1 + Math.floor(r() * 2) : 0; // (pocket, jumbo: sizes of the Game Pass)
  return {
    key, name, guest: name.startsWith('Visitor '), paid, color, kit: packKit({ paint }), look: { hat, size }, likes: pick(r, LIKES),
    runs: 0.45 + r() * 0.5, // how often it runs rather than walks (most visitors run nearly all the time)
    hops: 0.45 + r() * 1.2, // how fond it is of jumping as it runs
    stops: 0.3 + r() * 1.2, // how often it stops on its way to look about
    sway: 0.4 + r() * 1.0, // how far it wanders to either side of its way (m)
    road: 0.5 + r() * 0.55, // what a metre of path costs it, when a metre of grass costs 1: some keep to the paths, some cut across
  };
}
/** The words names are made of (for who checks them: tools/regulars-test.mjs). */
export const NAME_WORDS = { FIRST, WORDS, ADJS, NOUNS, BEFORE, AFTER };
