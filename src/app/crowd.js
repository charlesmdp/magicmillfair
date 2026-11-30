// A fair gone viral, imagined: a hundred sponsors that do not exist, on every place a sponsor can hold — for the
// owner to see what the game, its wall of thanks and its page of sponsors look like full. Nothing here is real,
// and nothing of it is ever sold, kept or sent anywhere: the game shows it in one browser, the administrator's
// (?crowd=100: main.js, ui/CrowdPreview.js), and the server writes the same page of sponsors with it
// (/sponsors?preview=100: server/pages.js) — the same hundred, drawn from the same seed, on both sides.
//
// Who they are: a hundred made-up companies of the end of the world, each with a line under its name — names no
// company carries (none is a brand), no place of the real world in them. Their sites end in `.invalid`, a name the
// web keeps for what must lead nowhere: no such site can ever exist. One in nine has no site; one in thirteen no logo.
// Their logos are a shape, a colour and their initials (`marks`): the game draws them on a canvas, the page writes
// them in SVG — no picture is fetched from anywhere.
//
// What they hold: every panel of a game — the five places of each big attraction —, the backdrop of Bullseye
// Alley, every gondola, every beach hut, every sky village for sale (not the one dressed as an example: nobody pays
// for it, and the wall leaves it out); and every plaque of the companions, for imaginary pets. A place each first,
// then the rest to the most generous more than to the others. What each pays is made up as the fair would be paid:
// a bid for a panel (from $1 to some $2,400), the price for good of the others (a village at the price of its
// height). Clicks are made up too. The wall ranks them by what they put in, as it ranks real ones (app/thanks.js).
import { BOARDS, MAJOR_BOARDS, BOARD_PLACES, GONDOLAS, PRICES, describe, forLife, nextBid } from '../../server/catalog.js';
import { SPONSORS, sponsorId, HUT_COUNT, PLAQUE_COUNT, PLAQUE_WALL_COUNT } from '../world/layout/sponsors.js';
import { CROWD_MAX, crowdCount } from './config.js';

export { CROWD_MAX, crowdCount };
const SEED = 20261130;

// [a name (at most 22 letters: the sign of a sky village), a line under it (at most 34)]
export const COMPANIES = [
  ['Glowworm Lemonade', 'Squeezed by hand, glows by night'], ['Two-Headed Turnips', 'Twice the turnip, half the price'],
  ['Mutant Marmalade', 'Spreads itself, mostly'], ['Bunker Biscuits', 'Baked forty feet down'],
  ['Geiger Gelato', 'It clicks when it is ready'], ['Lead-Lined Lunchboxes', 'Your sandwich, shielded'],
  ['Duck & Cover Brollies', 'For every kind of rain'], ['Wasteland Waffles', 'Crisp outside, crater inside'],
  ['Rattlebone Robotics', 'Robots that mostly behave'], ['Fizzwhistle Soda Works', 'Bubbles with opinions'],
  ['Cosmic Carrot Juice', 'See in the dark, they said'], ['Tin Can Telephones', 'Long distance, short string'],
  ['Mossback Mattresses', 'Sleep like a boulder'], ['Gloomberry Jam', 'Sweet, with a dark side'],
  ['Patchwork Parachutes', 'Every patch tested once'], ['Sputter & Sons Engines', 'Three generations of noise'],
  ['Lantern Fish Lamps', 'Light from the deep end'], ['Owlbright Opticians', 'Spectacles for the night shift'],
  ['Tumbleweed Taxis', 'We go where the wind goes'], ['Puddlestomp Boots', 'Dry feet since last Tuesday'],
  ['Crackglaze Pottery', 'Every pot a crack at art'], ['Snorkel & Spade', 'Treasure, above and below'],
  ['Thunderjug Cider', 'Apples with a loud finish'], ['Bumblewick Candles', 'Scented like a summer field'],
  ['Pickled Moon Deli', 'Sandwiches of lunar size'], ['Saltwind Kites', 'Up, up and slightly away'],
  ['Dandelion Dynamos', 'Power from a puff of wind'], ['Sludgepump Plumbing', 'No pipe left behind'],
  ['Wobblecart Wheels', 'Round enough, mostly'], ['Barnacle Bus Lines', 'We stick to the timetable'],
  ['Fogcatcher Water', 'Fresh from the morning mist'], ['Mushroom Cloud Muffins', 'They rise. Boy, do they rise'],
  ['Isotope Ice Rink', 'Skate on the glow'], ['Grumbling Goat Cheese', 'Aged, and still complaining'],
  ['Hollowtree Hammocks', 'Hang about, properly'], ['Clockwork Cobbler', 'Shoes wound to fit'],
  ['Breezeletter Post', 'Letters by breeze, mostly'], ['Squeaky Hinge Hardware', 'Every door a duet'],
  ['Sunspot Sunscreen', 'For a brighter tomorrow'], ['Toadstool Tours', 'Guided walks, small steps'],
  ['Clamshell Dentistry', 'Smiles washed up nicely'], ['Brambleway Books', 'Stories with thorns in'],
  ['Ninefold Noodles', 'Folded nine times by hand'], ['Pebble & Plank', 'Builders of small bridges'],
  ['Glintpane Windows', 'See the end of the world clearly'], ['Hopskip Balloons', 'Hot air, cheerfully sold'],
  ['Static Cling Laundry', 'Your socks will stick by you'], ['Vacuum Tube Vinyl', 'Records that warm up first'],
  ['Gravel Gravy Diner', 'Crunchy, comforting, ours'], ['Grizzled Gull Fish Co.', 'Caught by gulls, sold by us'],
  ['Overcast Umbrellas', 'Shade, rain or glow'], ['Teaspoon Telescopes', 'Small stars, brought closer'],
  ['Soggy Whisker Pet Spa', 'Bathtime, negotiated'], ['Sprocket & Socket', 'Spare parts, kind words'],
  ['Brass Beetle Bicycles', 'Pedal power, polished'], ['Cinderblock Cinema', 'Films under one roof'],
  ['Hush Hush Earmuffs', 'Quiet, whatever goes boom'], ['Lumpy Pillow Inn', 'Rest is relative'],
  ['Wonky Ladder Painters', 'We paint the high bits'], ['Twelve Tins Pantry', 'All peaches. Opener included'],
  ['Jellyfish Jet Skis', 'Glide, never sting'], ['Rubber Duck Rescue', 'Lifeguards of the bathtub'],
  ['Far Signal Radio', 'Tuned to the last station'], ['Moth & Lamp Printers', 'Printed by candlelight'],
  ['Ironroot Gardens', 'Plants that refuse to quit'], ['Five-Arm Swim School', 'Five arms, every stroke'],
  ['Quiet Quokka Quilts', 'Stitched with a smile'], ['Shadowstick Clocks', 'Exact on sunny days'],
  ['Puffball Pastries', 'Lighter than the air'], ['Gearwhistle Toys', 'Wind them up, watch them go'],
  ['Brinebubble Soap', 'Clean as a calm tide'], ['Grumpy Cloud Weather', 'Forecasts, reluctantly'],
  ['Spare Parts Emporium', 'Nothing matches, all fits'], ['Thimblefist Tailors', 'Mending what the world tore'],
  ['Overgrown Orchard', 'Fruit that found its way'], ['One-Sock Laundromat', 'We return one of each'],
  ['Cloudcurd Yogurt', 'Cultured, and loud about it'], ['Loopy Airships', 'The scenic route, always'],
  ['Hazmat Haberdashery', 'Suits for every spill'], ['Lucky Clover Lockers', 'Four leaves, one key'],
  ['Backfire Barbecue', 'Flame-grilled, by accident'], ['Marrowbone Soup Co.', 'Warm bowls for cold days'],
  ['Inkwell Archive', 'We kept the receipts'], ['Scrapheap Jazz Band', 'Played on what was left'],
  ['Rocket Radish Farm', 'Vegetables in a hurry'], ['Pocket Volcano Grill', 'Heat you can carry'],
  ['Copper Coil Heaters', 'Warmth with a hum'], ['Velvet Hammer Smiths', 'Gentle with the metal'],
  ['Wishbone Wagon Co.', 'Carts built to carry hope'], ['Sparkbug Fuse Co.', 'Sparks, safely sold'],
  ['Kettledrum Bakery', 'Loaves with a backbeat'], ['Crumbsucker Vacuums', 'Our dust has standards'],
  ['Snailmail Couriers', 'Late, but it arrives'], ['Tidepool Tiles', 'Floors with a sea view'],
  ['Hazelnut Hovercraft', 'Floats on a nutty idea'], ['Cranky Crane Movers', 'Heavy lifting, light mood'],
  ['Moonmoth Nightlights', 'For brave little sleepers'], ['Gumdrop Gearworks', 'Sweet little machines'],
  ['Ricochet Racquets', 'Back to you every time'], ['Lighthouse Llamas', 'Guiding you home, slowly'],
];
// The companions of the plaques (a name, at most 22 letters; a few words, at most 40): imaginary pets.
const PETS = ['Biscuit', 'Pickles', 'Captain Fluff', 'Noodle', 'Pepper', 'Ziggy', 'Waffles', 'Muffin', 'Bean', 'Pixel', 'Sprocket', 'Nugget',
  'Marble', 'Juniper', 'Rusty', 'Clover', 'Pudding', 'Scout', 'Dumpling', 'Pumpkin', 'Bramble', 'Fig', 'Socks', 'Patch', 'Bolt', 'Olive',
  'Turnip', 'Hazel', 'Crumpet', 'Gizmo', 'Domino', 'Pebble', 'Sir Barksalot', 'Lady Whiskers', 'Professor Paws', 'Admiral Meow'];
const WORDS = ['Still steals socks', 'Best nap partner ever', 'Afraid of the hoover', 'Loved the sea', 'Guardian of the sofa', 'Barks at the moon',
  'Chief of the garden', 'Always first at the door', 'A professional snorer', 'Ate the homework, twice', 'Purrs like an engine', 'Here with us, always',
  'Missed every single day', 'The bravest little heart', 'Faster than the wind', 'Never met a puddle it did not like', 'Our small, loud sunshine',
  'Thinks the postman is a threat', 'Sleeps in the laundry basket', 'Good dog. The best dog.'];

/** A rng of its own, the same everywhere (the one of the wall of thanks: mulberry32). */
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const shuffled = (list, rnd) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
/** Its site, under a name that can never exist: "Duck & Cover Brollies" → https://duck-cover-brollies.invalid/ */
const siteOf = (name) => `https://${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.invalid/`;

// ------------------------------------------------------------------------------------------------ the logos
// A logo is a shape (an SVG path in a square of 100), a colour, and the initials of the name on it — or its first
// letter alone, larger; some have a bar under the letters. The game draws the path with a Path2D, the page writes it.
/** A seal of `n` points between the radii `big` and `small`, centred in the square. */
const seal = (n, big, small) => `M${Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? small : big, a = (i * Math.PI) / n - Math.PI / 2; return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`; }).join('L')}z`;
const SHAPES = [
  'M50 4a46 46 0 1 1 0 92a46 46 0 1 1 0-92z', // a round
  'M20 6h60a14 14 0 0 1 14 14v60a14 14 0 0 1-14 14H20A14 14 0 0 1 6 80V20A14 14 0 0 1 20 6z', // a square, its corners rounded
  'M50 3 97 50 50 97 3 50z', // a diamond
  'M50 4 90 27v46L50 96 10 73V27z', // a hexagon
  'M50 4 90 15v31c0 25-16 41-40 50C26 87 10 71 10 46V15z', // a shield
  'M14 96V48a36 36 0 0 1 72 0v48z', // an arch
  'M50 5C72 30 88 47 88 64a38 38 0 0 1-76 0C12 47 28 30 50 5z', // a drop
  seal(14, 47, 40), // a seal
];
// (a colour each — those on which dark letters read better are named in LIGHT)
const COLOURS = ['#c8102e', '#1f6f8b', '#e0a526', '#2e7d4f', '#6b3fa0', '#0f8b8d', '#e26d28', '#33415c', '#d9467a', '#7a8b2b', '#1b9ad6', '#8a5a2b', '#f2c14e', '#a4161a', '#3a0ca3', '#57cc99'];
const LIGHT = new Set(['#e0a526', '#f2c14e', '#57cc99']);
export const MARK_FONTS = { serif: "Georgia, 'Times New Roman', serif", sans: "'Avenir Next', 'Segoe UI', system-ui, Arial, sans-serif" };

/** The initials of a name: the first letter of each of its first two words (as the lists do for a sponsor without a logo). */
const initialsOf = (name) => name.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).slice(0, 2).map((w) => /[A-Za-z0-9]/.exec(w)[0]).join('').toUpperCase();
/** The logo of company `k`: { d (its shape), bg, fg, letters, serif, bar }. */
export function markOf(k) {
  const name = COMPANIES[k][0], bg = COLOURS[(k * 7 + 3) % COLOURS.length];
  return { d: SHAPES[(k * 5 + 1) % SHAPES.length], bg, fg: LIGHT.has(bg) ? '#1b1340' : '#ffffff', letters: k % 5 === 0 ? initialsOf(name)[0] : initialsOf(name), serif: k % 3 === 0, bar: k % 4 === 1 };
}
/** Where the letters of a logo stand, and how large (in the square of 100): the game and the page write them alike. */
export const markText = (mark) => ({ x: 50, y: mark.bar ? 46 : 52, size: mark.letters.length > 1 ? 38 : 54 });
/** The bar under the letters: [x, y, w, h] in the square of 100. */
export const MARK_BAR = [26, 72, 48, 6];
const escAttr = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** A logo as an SVG of `px` pixels — the page of the sponsors writes it as it is, the lists of the game show it as a picture: nothing to fetch. */
export function markSvg(mark, px = 56) {
  const t = markText(mark), [bx, by, bw, bh] = MARK_BAR;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${px}" height="${px}" aria-hidden="true" focusable="false"><path d="${mark.d}" fill="${mark.bg}"/>`
    + `${mark.bar ? `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="2" fill="${mark.fg}" opacity="0.75"/>` : ''}`
    + `<text x="${t.x}" y="${t.y}" text-anchor="middle" dominant-baseline="central" font-family="${escAttr(mark.serif ? MARK_FONTS.serif : MARK_FONTS.sans)}" font-weight="800" font-size="${t.size}" fill="${mark.fg}">${escAttr(mark.letters)}</text></svg>`;
}
/** The picture of the companion `k` of the plaques (drawn by the game): a paw on a soft colour. */
export const PET_PICTURES = 12;
const PET_COLOURS = [['#f3d9b1', '#8a5a2b'], ['#cfe7d6', '#2e7d4f'], ['#d8d3f0', '#4b3b8f'], ['#f6cfd6', '#9b2d4b'], ['#cde6f2', '#1f5f7b'], ['#efe4b0', '#7a6418']];
export const petOf = (k) => { const [bg, fg] = PET_COLOURS[k % PET_COLOURS.length]; return { bg, fg, tilt: ((k * 37) % 50) - 25 }; };

// ------------------------------------------------------------------------------------------------ the places
/** Every place a sponsor can hold, as the shop names them (server/catalog.js) — the village dressed as an example aside. */
export function crowdPlaces() {
  const boards = Object.keys(BOARDS).flatMap((g) => (MAJOR_BOARDS.includes(g) ? Array.from({ length: BOARD_PLACES }, (_, i) => (i ? `board:${g}-${i + 1}` : `board:${g}`)) : [`board:${g}`]));
  return [
    ...boards, 'tarp:shoot',
    ...Array.from({ length: GONDOLAS }, (_, i) => `gondola:${i + 1}`),
    ...Array.from({ length: HUT_COUNT }, (_, i) => `hut:${i + 1}`),
    ...SPONSORS.filter((s) => s.forHire && !s.demo).map((s) => `village:${sponsorId(s)}`),
  ];
}

/**
 * The fair gone viral, with `n` imaginary sponsors (1 to CROWD_MAX): { n, sponsors: [{ name, line, url, logo, places }],
 * slots, marks, pets } — `slots` as GET /api/shop tells them to a visitor who holds none (server/shop.js: state, title,
 * subtitle, url, logo, clicks, pays — and bid and next for a panel), a logo named `crowd:<k>` (a key of `marks`: the
 * logo of company k) or `crowd:pet:<k>` (of `pets`) — the game and the page turn those into pictures of their own.
 * The same `n`, the same fair, everywhere.
 */
export function crowd(n = CROWD_MAX) {
  n = crowdCount(n);
  const rnd = rng(SEED);
  // (who they are — the first is the most generous, who holds the most —, and the places, in an order of their own)
  const sponsors = shuffled([...COMPANIES.keys()], rnd).slice(0, n).map((k, i) => ({ k, name: COMPANIES[k][0], line: COMPANIES[k][1], url: k % 9 === 4 ? '' : siteOf(COMPANIES[k][0]), logo: k % 13 === 6 ? null : `crowd:${k}`, weight: (i + 1) ** -0.8, places: [] }));
  const places = shuffled(crowdPlaces(), rnd), total = sponsors.reduce((s, p) => s + p.weight, 0);
  // (a place each first; the others go more to the most generous: the first holds a dozen or so, most one or two)
  places.forEach((id, i) => {
    let who = sponsors[i];
    if (!who) { let r = rnd() * total; who = sponsors.find((p) => (r -= p.weight) <= 0) || sponsors[sponsors.length - 1]; }
    who.places.push(id);
  });
  const slots = {}, marks = {}, pets = {};
  for (const s of sponsors) {
    if (s.logo) marks[s.logo] = markOf(s.k);
    for (const id of s.places) {
      const what = describe(id), auction = !!what?.auction;
      // (a bid, from $1, most of them small; or what the place costs for good — a village, the price of its height)
      const amount = auction ? 100 * (1 + Math.round(2400 * rnd() ** 3)) : forLife(what)?.amount || PRICES.gondolaLife;
      const clicks = s.url ? Math.round(rnd() ** 1.6 * (40 + 900 * s.weight)) : 0;
      slots[id] = { state: 'live', title: s.name, subtitle: s.line, url: s.url, logo: s.logo, ...(s.url && { clicks }), pays: { amount, monthly: false, total: amount }, ...(auction && { bid: amount, next: nextBid(amount) }) };
    }
  }
  // the plaques of the companions: every plate, for an imaginary pet (two in three with a picture)
  for (let p = 1; p <= PLAQUE_COUNT + PLAQUE_WALL_COUNT; p++) {
    const k = Math.floor(rnd() * PETS.length), picture = rnd() < 2 / 3 ? `crowd:pet:${p % PET_PICTURES}` : null;
    if (picture) pets[picture] = petOf(p % PET_PICTURES);
    slots[`plaque:${p}`] = { state: 'live', title: PETS[k], subtitle: WORDS[Math.floor(rnd() * WORDS.length)], url: '', logo: picture };
  }
  return { n, sponsors: sponsors.map(({ name, line, url, logo, places: held }) => ({ name, line, url, logo, places: held })), slots, marks, pets };
}
