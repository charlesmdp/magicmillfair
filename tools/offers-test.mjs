// The checks of the cards that make an offer (src/app/pitches.js), without a browser: the Game Pass's and an
// account's, which come by themselves — when each of the six is due, that a visitor who comes back after a while gets
// the last one that is due and not the others, that the two never fall at the same moment, and that each says
// something of its own —; the cards that sell a place to a sponsor — what each says, and that it is true —; and the
// offer of the Jetpack to who flies the Lite. (The cards in the running game: tools/shop-test.mjs, tools/walk-test.mjs.)
// usage: node tools/offers-test.mjs
import { check, done } from './lib/check.mjs';
import { PASS_TIMES, PASS_LINES, WEATHER_PASS, passDue, ACCOUNT_TIMES, ACCOUNT_LINES, ACCOUNT_PERKS, accountDue, sponsorCard, SPONSORED_LINK, JETPACK_OFFER, JETPACK_CLIMB } from '../src/app/pitches.js';
import { PASS, passLines, passTiles, passPerks, itemOf } from '../server/items.js';

const MIN = 60_000, HOUR = 60 * MIN, T0 = Date.UTC(2026, 10, 25, 9, 0);

check('six cards: fifteen minutes, one hour, two hours, a day, two days and three days after the first visit',
  PASS_TIMES.join() === [15 * MIN, HOUR, 2 * HOUR, 24 * HOUR, 48 * HOUR, 72 * HOUR].join() && PASS_LINES.length === PASS_TIMES.length, PASS_TIMES.map((t) => `${t / MIN} min`).join(', '));

const at = (ms, seen = 0) => passDue(T0, seen, T0 + ms);
const cases = {
  'a newcomer, ten minutes in: nothing yet': [at(10 * MIN), -1],
  'fifteen minutes in: the first': [at(15 * MIN), 0],
  'half an hour in, the first seen: nothing': [at(30 * MIN, 1), -1],
  'an hour in, the first seen: the second': [at(61 * MIN, 1), 1],
  'two hours in, two seen: the third': [at(2 * HOUR + MIN, 2), 2],
  'back the next day with one seen: the fourth — the second and the third are skipped': [at(25 * HOUR, 1), 3],
  'back after two days with four seen: the fifth': [at(49 * HOUR, 4), 4],
  'back after a week with nothing seen: the sixth, and only it': [at(7 * 24 * HOUR, 0), 5],
  'back after a week with the six seen: nothing, ever again': [at(7 * 24 * HOUR, 6), -1],
  'no first visit known: nothing': [passDue(0, 0, T0), -1],
  'a first visit in the future (a clock put back): nothing': [passDue(T0 + HOUR, 0, T0), -1],
};
const wrong = Object.entries(cases).filter(([, [got, want]]) => got !== want);
check('which card is due: the last one whose time has come and that was not passed — never one already passed', wrong.length === 0, wrong.length ? wrong.map(([k, [got, want]]) => `${k}: ${got} instead of ${want}`).join(' | ') : `${Object.keys(cases).length} cases`);

const titles = new Set(PASS_LINES.map((l) => l.title)), leads = new Set(PASS_LINES.map((l) => l.lead)), nos = new Set(PASS_LINES.map((l) => l.no));
check('each card says something of its own: a line over its title, a title, a sentence, a way to say no — six of each, all different',
  PASS_LINES.every((l) => l.eyebrow && l.title && l.lead && l.no) && titles.size === 6 && leads.size === 6 && nos.size === 6 && new Set(PASS_LINES.map((l) => l.eyebrow)).size === 6, [...titles].join(' / '));
check('they are short enough for the card: a title of 60 letters at most, a sentence of 200, a way to say no of 24',
  PASS_LINES.every((l) => l.title.length <= 60 && l.lead.length <= 200 && l.no.length <= 24 && l.eyebrow.length <= 40), PASS_LINES.map((l) => `${l.title.length}/${l.lead.length}`).join(' '));
check('what the card says the pass gives is what the pass gives: its six lines, in a few words each — a quad of one\'s own among them',
  PASS.summary.length === PASS.perks.length && PASS.perks.length === 6 && /quad of your own/i.test(PASS.perks[4]) && PASS.summary[4][0] === 'Your own quad' && PASS.summary.every(([what, more]) => what && more && what.length <= 20 && more.length <= 26), PASS.summary.map(([w]) => `${w} (${w.length})`).join(', ')); // (20 letters: "4 sizes, 16 colours" has 19 — that none is cut off on the banner is measured in the page, tools/shop-test.mjs)
check('its last argument is asked, not given — "Help me win the hackathon!" —: last on the card and on the banner, marked as a plea, and not in what the mail of thanks lists',
  passLines().length === 7 && passLines()[6] === 'Help me win the hackathon!' && passLines().slice(0, 6).join() === PASS.perks.join() && !PASS.perks.some((p) => /hackathon/i.test(p))
  && passTiles().length === 7 && passTiles()[6].join(' ') === 'Help me win the hackathon! plea' && passTiles().slice(0, 6).every((t) => t.length === 2) && passTiles()[6][0].length <= 20 && passTiles()[6][1].length <= 26,
  JSON.stringify(passTiles()[6]));
check('the pass: its sixth line is "coming" until the owner switches the weather on — then it is given: in the shop, on the cards, in the mail (the other lines, and their number, do not change)',
  /^Coming: /.test(passLines()[5]) && passTiles()[5][1] === 'coming soon' && !/coming/i.test(passLines(true)[5]) && /weather/.test(passLines(true)[5]) && passLines(true).length === passLines().length && passLines(true).slice(0, 5).join() === passLines().slice(0, 5).join()
  && passLines(true)[6] === passLines()[6] && passPerks(true).length === 6 && passPerks().join() === PASS.perks.join() && passTiles(true).length === 7 && passTiles(true)[5].join() === 'Your own weather,rain, snow, night' && passTiles(true)[5][0].length <= 20 && passTiles(true)[5][1].length <= 26
  && WEATHER_PASS.title.length <= 60 && WEATHER_PASS.lead.length <= 200 && WEATHER_PASS.no.length <= 24 && WEATHER_PASS.eyebrow.length <= 40 && /Game Pass/.test(WEATHER_PASS.lead),
  JSON.stringify([passLines(true)[5], passTiles(true)[5], WEATHER_PASS.lead.length]));

// ---- the cards of an account: six too, each between two of the Game Pass
// (the first comes five minutes in — "au bout de 5mn de jeu", asked the owner: it is the question itself, "How should we call you?")
check('six cards of an account too, each between two of the Game Pass: five minutes, forty, an hour and a half, half a day, a day and a half, two days and a half',
  ACCOUNT_TIMES.join() === [5 * MIN, 40 * MIN, 90 * MIN, 12 * HOUR, 36 * HOUR, 60 * HOUR].join() && ACCOUNT_LINES.length === ACCOUNT_TIMES.length
  && ACCOUNT_TIMES.every((t, k) => t < PASS_TIMES[k] && (k === 0 || t > PASS_TIMES[k - 1])), ACCOUNT_TIMES.map((t) => `${t / MIN} min`).join(', '));
const acc = (ms, seen = 0) => accountDue(T0, seen, T0 + ms);
const accCases = {
  'four minutes in: nothing yet': [acc(4 * MIN), -1],
  'five minutes in: the first': [acc(5 * MIN), 0],
  'ten minutes in: the first': [acc(10 * MIN), 0],
  'forty-one minutes in, the first seen: the second': [acc(41 * MIN, 1), 1],
  'back the next morning with one seen: the fourth (half a day) — the second and the third are skipped': [acc(14 * HOUR, 1), 3],
  'back after a week with nothing seen: the sixth, and only it': [acc(7 * 24 * HOUR, 0), 5],
  'back after a week with the six seen: nothing, ever again': [acc(7 * 24 * HOUR, 6), -1],
  'no first visit known: nothing': [accountDue(0, 0, T0), -1],
};
const accWrong = Object.entries(accCases).filter(([, [got, want]]) => got !== want);
check('which card of an account is due: the last one whose time has come and that was not passed', accWrong.length === 0, accWrong.length ? accWrong.map(([k, [got, want]]) => `${k}: ${got} instead of ${want}`).join(' | ') : `${Object.keys(accCases).length} cases`);
const aTitles = new Set(ACCOUNT_LINES.map((l) => l.title)), aLeads = new Set(ACCOUNT_LINES.map((l) => l.lead));
check('each card of an account says something of its own, short enough for the card — and the first is still "Shall we remember you?"',
  ACCOUNT_LINES.every((l) => l.eyebrow && l.title && l.lead && l.no && l.title.length <= 60 && l.lead.length <= 200 && l.no.length <= 24 && l.eyebrow.length <= 40)
  && aTitles.size === 6 && aLeads.size === 6 && new Set(ACCOUNT_LINES.map((l) => l.no)).size === 6 && ACCOUNT_LINES[0].title === 'Shall we remember you?', [...aTitles].join(' / '));
check('what an account gives, as four tiles of a few words each', ACCOUNT_PERKS.length === 4 && ACCOUNT_PERKS.every(([what, more]) => what && more && what.length <= 18 && more.length <= 26), ACCOUNT_PERKS.map(([w]) => w).join(', '));

// ---- the cards that sell a place to a sponsor: one for each kind of place, filled in as the game fills them
const facts = { price: '$199', n: 7, of: 24, game: 'Bullseye Alley', name: 'Eagle Rest' };
const cards = Object.fromEntries(['gondola', 'hut', 'tarp', 'board', 'village'].map((k) => [k, sponsorCard(k, facts)]));
const five = sponsorCard('board', { ...facts, price: '$13', game: 'Mostly Up', places: 5, free: 0, held: '$12' });
const all = [...Object.values(cards), five];
check('a card for each place a sponsor can take — a gondola, a beach hut, the backdrop, the panel of a game, a sky village —: a line over its title, a title, a sentence, what it costs, the small print, its button, its picture; six tiles, each a headline in capitals over a few words, short enough for the card',
  all.every((c) => c.eyebrow && c.title && c.lead && c.tag && c.fine && c.yes && c.no && c.title.length <= 48 && c.lead.length <= 170 && c.eyebrow.length <= 48 && c.perks.length === 6
    && c.perks.every(([what, more]) => what && more && what === what.toUpperCase() && what.length <= 28 && more.length <= 28) && new Set(c.perks.map(([w]) => w)).size === 6
    && c.picture?.place && c.picture.seal?.length === 2)
  && new Set(all.map((c) => c.title)).size === all.length,
  all.map((c) => `${c.title} [${c.perks.map(([w]) => w).join(', ')}]`).join(' | '));
const words = (c) => [c.eyebrow, c.title, c.lead, c.tag, c.fine, c.yes, ...c.perks.flat(), ...c.picture.seal].join(' ');
check('a place bought for good says so — LIFETIME, paid once, yours for good —; the panel of a game is an auction and never says it: held until somebody bids more, then refunded in full, automatically',
  ['gondola', 'hut', 'tarp', 'village'].every((k) => cards[k].perks.some(([w]) => w === 'LIFETIME') && /paid once · yours for good/.test(cards[k].tag) && cards[k].yes === 'Make it mine · $199')
  && [cards.board, five].every((c) => !/lifetime|for good|forever/i.test(words(c)) && /auction/.test(c.eyebrow) && /refunded in full, automatically/.test(c.fine) && c.perks.some(([w, more]) => w === 'NO RISK' && /refunded/.test(more)) && /^Place my bid · from /.test(c.yes))
  && /^The first bid: \$199/.test(cards.board.tag) && five.tag === 'The least paid for of its five places went for $12 · bid $13 or more' && /Five sponsors/.test(five.lead),
  JSON.stringify({ board: cards.board.tag, five: five.tag }));
check('every card says where the link of its sponsor goes — a public page of sponsors, a backlink — and, in its small print, that the link is marked "sponsored", as search engines ask of paid links, and promises no ranking: nothing else speaks of SEO, of Google or of a ranking',
  all.every((c) => c.perks.some(([w]) => w === 'BACKLINK FROM A VIRAL GAME') && c.fine.includes(SPONSORED_LINK) && !/\bseo\b|google|rank|first page/i.test(words(c).replace(SPONSORED_LINK, '')))
  && /marked "sponsored", as search engines ask of paid links/.test(SPONSORED_LINK) && /not a promise of any ranking/.test(SPONSORED_LINK), SPONSORED_LINK);
check('a sky village: one of so many (fifty unless told), the name of its buyer on the map, a place online to gather one\'s company, private with a password if one likes, for good',
  cards.village.perks.map(([w]) => w).join() === 'ONLY 24 EXIST,YOUR NAME ON THE MAP,A PLACE ONLINE FOR YOUR TEAM,PRIVATE IF YOU LIKE,LIFETIME,BACKLINK FROM A VIRAL GAME' && /^Eagle Rest · .* · 1 of 24$/.test(cards.village.eyebrow)
  && sponsorCard('village', { price: '$49', name: 'Larkrise' }).perks[0][0] === 'ONLY 50 EXIST', cards.village.perks.map(([w, more]) => `${w} — ${more}`).join(' | '));

// ---- the Jetpack, offered to who flies the Lite and finds it out of breath
check('the offer of the Jetpack has words of its own — not the breath of the Lite —: about 12 m, over three times as high as the Lite (what the walk test measures), yours for good; its button says its price; it comes once in five minutes at the most',
  JETPACK_OFFER.text.includes(`about ${JETPACK_CLIMB.metres} m`) && JETPACK_CLIMB.times === 3 && /over three times as high as the Lite/.test(JETPACK_OFFER.text) && /Yours for good/.test(JETPACK_OFFER.text) && !/breath back|unlimited/i.test(JETPACK_OFFER.text)
  && JETPACK_OFFER.text.length <= 150 && JETPACK_OFFER.yes(`$${itemOf('jetpack').price / 100}`) === 'Get the Jetpack · $30' && JETPACK_OFFER.no === 'Not now' && JETPACK_OFFER.every === 5 * MIN, JETPACK_OFFER.text);

done();
