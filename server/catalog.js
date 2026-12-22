// What the game sells, and for how much. This is the only place where prices are decided: the browser is
// shown them (GET /api/shop) and never tells the server what something costs.
//
//   what a visitor owns, once and for good: the list of items.js (two jetpacks, the hats, paints, trails,
//   a box of fireworks) — 'jetpack', 'hat:crown', 'paint:gold'…
//   board:<id>      the sponsor's panel over the board of a game: an auction. A bid is paid once; whoever
//                   bids more takes the panel, and the one who held it is refunded in full (see shop.js).
//                   A big attraction has five such places ('board:<id>-2' … '-5'): see MAJOR_BOARDS
//   tarp:shoot      the backdrop of the shooting gallery: for good, paid once (see forLife)
//   gondola:<n>     a gondola of the big wheel (1 to 24): for good, paid once
//   hut:<n>         the panel on the roof of a beach hut (1 to 26, from the north to the south): for good, paid
//                   once — half what a gondola costs
//   village:<id>    a sky village, for good, paid once: ten prices, the higher the village the dearer (only those
//                   still for hire: not one a company was given in sponsors.js, nor the one dressed as an example)
//   plaque:<n>      a plaque for a companion, round the plinth of the golden dog (1 to 72) — or on the wall of the
//                   companions, in the cliff round it (73 to 396: sold only while the switch `plaqueWall` is on):
//                   paid once, for good
//   pass            the Game Pass, by the month (items.js: what it gives) — the one thing sold by the month
//   room            a room of one's own, for good, paid once (urooms.js) — sold only while the switch `userRooms`
//                   is on
//
// The first are things a visitor owns; the others are places ("slots") that one sponsor holds at a time.
// The backdrop, a gondola, a beach hut, a village and a room were sold by the month once: describe() still says so
// — what is held that way since then lasts until its subscription ends, and is counted at that price — and the
// shop sells only their for-good version (forLife; /api/checkout in shop.js). The Game Pass alone opens a subscription.
import { SPONSORS, sponsorId, VILLAGE_PRICES, VILLAGE_LIFE_PRICES, PLAQUE_COUNT, PLAQUE_WALL_COUNT, HUT_COUNT } from '../src/world/layout/sponsors.js';
import { ITEMS, itemOf, PASS } from './items.js';
import { SKY_TIERS } from './sky-tiers.js';

export const CURRENCY = 'usd';
/**
 * Prices of the places, in cents (what one owns: see items.js; the villages: sponsors.js). `…Life`: bought for good,
 * paid once — what is sold: the owner changes them here. The others (`tarp`, `gondola`, `hut`, `room`) are what each
 * cost a month when it was sold that way: what a place or a room still held by the month is counted at.
 */
export const PRICES = { tarp: 9900, gondola: 2900, hut: 1450, plaque: 2000, room: 5900, tarpLife: 69900, gondolaLife: 19900, hutLife: 9950, roomLife: 19900 };
/** The auction of the panels of the games: the first bid, the most that can be bid, and what the next bid must be. */
export const AUCTION = { start: 100, max: 1_000_000 };
/** The least that beats `bid` (cents): one dollar more, or a tenth more when that is larger (in whole dollars). */
export const nextBid = (bid = 0) => (bid > 0 ? bid + Math.max(100, Math.ceil(bid / 1000) * 100) : AUCTION.start);
export const BOARDS = {
  sky: 'Mostly Up', race: 'Quadmania', wing: 'Flappy Robot', shoot: 'Bullseye Alley', mole: 'Whack-a-Mole', milk: 'Feed the Clown', bell: 'Ring the Bell',
  hoop: 'Buzzer Beater', stack: 'Stack It', geiger: 'Geiger Says', fish: 'Hook, Line & Sinker', scram: 'SCRAM!', cups: 'Shell Shock', run: 'Meltdown Run',
  slide: 'Mostly Down', pond: 'The Endless Pond', boats: 'Harbor Heaven', hill: 'Jump the Logs', crack: 'Bouncy Rock', hollow: 'The Nuclear Cave',
  waves: 'Big Tsunami', lava: 'No Touch Lava!', hive: "Bee Fly", flip: 'Mostly Up & Down', spiral: 'Spiral of Death', cars: 'Karting Simulator', golf: 'Balthazar Golf',
  ages: "War Through the Ages", raft: "Wild River", walls: "Run the Walls", sneak: "Robots Can See You", mine: "Little Mine Train", coaster: "Hold the Rails!",
  under: 'Still Humming', dash: 'The Dash', cross: 'Look Both Ways', herd: 'The Rusty Herd', tree: 'Up the Tall Tree', high: 'Higher Ground', lands: 'World in Pieces', paint: 'Wet Paint', empire: 'Robot Empire',
};
/**
 * The big attractions: up to BOARD_PLACES sponsors each — the highest bid has the panel over the board of scores,
 * and the board beside it lists the five (src/main.js, GamesZone.scoreStand). Its places are 'board:<id>' and
 * 'board:<id>-2' … '-5': each an auction of its own. (They have a star on the map, but the golf.)
 */
export const MAJOR_BOARDS = ['sky', 'race', 'wing', 'slide', 'pond', 'boats', 'hill', 'crack', 'hollow', 'waves', 'lava', 'hive', 'flip', 'spiral', 'cars', 'golf', 'ages', 'raft', 'walls', 'sneak', 'mine', 'coaster', 'cross', 'herd', 'tree', 'high', 'lands', 'paint', 'empire'], BOARD_PLACES = 5;
/** The place of a panel: 'slide-3' → ['slide', 3], 'slide' → ['slide', 1]; null when there is no such place. */
export const boardPlace = (id) => {
  const m = /^([a-z]+)(?:-([2-9]))?$/.exec(typeof id === 'string' ? id : '');
  if (!m || !Object.hasOwn(BOARDS, m[1])) return null;
  const n = m[2] ? Number(m[2]) : 1;
  return n === 1 || (MAJOR_BOARDS.includes(m[1]) && n <= BOARD_PLACES) ? [m[1], n] : null;
};
// (Every game has a panel for a sponsor over its board — those of the games that wait for a switch are sold
// once their game is on: shop.js asks.)
export const GONDOLAS = 24;
const VILLAGES = new Map(SPONSORS.map((s, i) => [sponsorId(s), { name: s.name, tier: SKY_TIERS[i] ?? 0, forHire: !!s.forHire }]));

/**
 * What an item is, or null when nothing of that name is sold:
 * { item, kind: 'own' | 'pass' | 'room' | 'slot', amount (cents), monthly, name (what the buyer reads on the payment
 * page) } — a village says whether it is for hire (`forHire`). What was sold by the month is described so (the price
 * of a month): its for-good version, the one sold, is forLife's.
 */
export function describe(item) {
  if (typeof item !== 'string' || item.length > 60) return null;
  const [type, id, more] = item.split(':');
  if (more !== undefined) return null;
  const own = itemOf(item);
  if (own) return { item, kind: 'own', amount: own.price, monthly: false, name: `Atomic Oasis — ${own.name}` };
  if (item === PASS.id) return { item, kind: 'pass', amount: PASS.price, monthly: true, name: `Atomic Oasis — ${PASS.name}` };
  if (item === 'room') return { item, kind: 'room', amount: PRICES.room, monthly: true, name: 'Atomic Oasis — a room of your own' };
  if (type === 'board') {
    const at = boardPlace(id);
    if (at) { const [game, n] = at, label = n > 1 ? `${BOARDS[game]} (place ${n})` : BOARDS[game]; return { item, kind: 'slot', auction: true, amount: AUCTION.start, monthly: false, label, game, name: `Atomic Oasis — sponsor of ${label} (your bid)` }; }
  }
  if (item === 'tarp:shoot') return { item, kind: 'slot', amount: PRICES.tarp, monthly: true, name: 'Atomic Oasis — the backdrop of Bullseye Alley' };
  if (type === 'gondola' && /^[1-9]\d?$/.test(id || '') && +id <= GONDOLAS) return { item, kind: 'slot', amount: PRICES.gondola, monthly: true, name: `Atomic Oasis — gondola ${id} of the big wheel` };
  if (type === 'hut' && /^[1-9]\d?$/.test(id || '') && +id <= HUT_COUNT) return { item, kind: 'slot', amount: PRICES.hut, monthly: true, name: `Atomic Oasis — beach hut ${id} by the pier` };
  if (type === 'plaque' && /^[1-9]\d{0,2}$/.test(id || '') && +id <= PLAQUE_COUNT + PLAQUE_WALL_COUNT) {
    // (after the plinth, the wall of the companions: `wall`, sold only while its switch is on — shop.js)
    const wall = +id > PLAQUE_COUNT;
    return { item, kind: 'slot', plaque: true, ...(wall && { wall: true }), amount: PRICES.plaque, monthly: false, name: wall ? `Atomic Oasis — a plaque for a companion, on the wall of the companions by the golden dog (no. ${id})` : `Atomic Oasis — a plaque for a companion, at the feet of the golden dog (no. ${id})` };
  }
  if (type === 'village' && VILLAGES.has(id)) { const v = VILLAGES.get(id); return { item, kind: 'slot', amount: VILLAGE_PRICES[v.tier] * 100, monthly: true, forHire: v.forHire, name: `Atomic Oasis — the sky village ${v.name}` }; }
  return null;
}

/**
 * The same thing, bought for good instead of by the month — the backdrop of the shooting gallery, a gondola of the big
 * wheel, a beach hut, a sky village, a room of one's own: what the shop sells of them (a checkout says `life: true`;
 * by the month, only the Game Pass is sold). Paid once: nothing ends it, as nothing ends a plaque. Null for what has no
 * such version: the Game Pass, a thing to own, a bid, a plaque. (`item` stays what it was: the place is the same
 * place, however it is paid for — and a payment page of before, without `life`, is the month it was.)
 */
export function forLife(what) {
  if (!what) return null;
  const [type, id] = what.item.split(':'), slot = what.kind === 'slot';
  const life = what.kind === 'room' ? PRICES.roomLife : !slot ? 0 : what.item === 'tarp:shoot' ? PRICES.tarpLife : type === 'gondola' ? PRICES.gondolaLife : type === 'hut' ? PRICES.hutLife
    : type === 'village' && VILLAGES.has(id) ? VILLAGE_LIFE_PRICES[VILLAGES.get(id).tier] * 100 : 0;
  return life > 0 ? { ...what, amount: life, monthly: false, life: true, name: `${what.name}, for good` } : null;
}

/**
 * The prices, as the game shows them (in cents). `…Life`, `villageLife` (by tier): what is sold — the others are the
 * prices of a month of before (what a place still held that way is counted at), kept for the pages of before.
 */
export const publicPrices = () => ({
  currency: CURRENCY, tarp: PRICES.tarp, tarpLife: PRICES.tarpLife, gondola: PRICES.gondola, gondolaLife: PRICES.gondolaLife, hut: PRICES.hut, hutLife: PRICES.hutLife, plaque: PRICES.plaque, pass: PASS.price, auction: AUCTION,
  village: VILLAGE_PRICES.map((p) => p * 100), villageLife: VILLAGE_LIFE_PRICES.map((p) => p * 100), items: Object.fromEntries(ITEMS.map((it) => [it.id, it.price])),
});
