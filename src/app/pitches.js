// The cards that come by themselves, to make an offer in full — each six times at the most, counted from the
// first visit, each time with words of its own; who comes back after a while sees the last one that is due, and
// the earlier ones are counted as seen (main.js keeps when the first visit was, `mmf.first`, and how many of each
// were passed: `mmf.passcards`, `mmf.accountcards`).
//
//   the Game Pass, to who plays without it: fifteen minutes after the first visit, then one hour, two hours, a
//   day, two days and three days after it (what the pass gives is said by items.js: PASS)
//   an account, to who plays without one: in between — ten minutes, forty, an hour and a half, half a day, a day
//   and a half, two days and a half —; never again once they have one

const MIN = 60_000, HOUR = 60 * MIN;
/** When each card of the Game Pass is due: so long after the first visit (ms). */
export const PASS_TIMES = [15 * MIN, HOUR, 2 * HOUR, 24 * HOUR, 48 * HOUR, 72 * HOUR];

/** …and the card of whoever asks for "The weather where you are" in the settings without holding the pass (the same four lines). */
export const WEATHER_PASS = {
  eyebrow: 'The weather where you are',
  title: 'Your own sky over the valley.',
  lead: 'Rain here when it rains on you, snow when it snows, the night when yours falls — the stars, the sunrise. It comes with the Game Pass, with everything else it gives:',
  no: 'I like the afternoon',
};

/** What each says: a line over the title, the title, a sentence under it, and the button that leaves it. */
export const PASS_LINES = [
  {
    eyebrow: 'Fifteen minutes in the oasis',
    title: 'You clearly like it here.',
    lead: 'Fifteen minutes is how it starts. Next thing you know you have a favourite bench and opinions about the boulder. The Game Pass is for those who are staying:',
    no: 'Maybe later',
  },
  {
    eyebrow: 'One hour at the end of the world',
    title: 'An hour already — and still in the factory colour?',
    lead: 'Billy the AI has noticed, and he is worried about your personal brand. Sixteen more colours, four sizes, every hat: your robot deserves a glow-up.',
    no: 'I like my robot plain',
  },
  {
    eyebrow: 'Two hours!',
    title: 'Two hours. The pier knows your footsteps.',
    lead: 'At this point you are not visiting, you are commuting — and commuters deserve a jetpack. A hat for every mood comes with it:',
    no: 'Not today',
  },
  {
    eyebrow: 'You came back',
    title: 'Back the next day. The oasis noticed.',
    lead: 'Somewhere a vending machine hummed a little louder. People who come back the next day tend to stay — and the ones who stay look better in a hat:',
    no: 'Maybe tomorrow',
  },
  {
    eyebrow: 'Two days at Atomic Oasis',
    title: 'Two days in. You know the boulder’s timetable by heart.',
    lead: 'That is dedication, and dedication deserves to be seen from the island: a Titan-sized robot, in black, with a jetpack and a crown.',
    no: 'Not yet',
  },
  {
    eyebrow: 'Three days at Atomic Oasis',
    title: 'Three days. You are a local now.',
    lead: 'Locals get the good stuff — and keep the lights of the oasis on for everybody else. The guy on the couch who makes this game thanks you in advance:',
    no: 'Maybe next time',
  },
];

/** When each card of an account is due: so long after the first visit (ms) — each between two of the Game Pass. */
export const ACCOUNT_TIMES = [5 * MIN, 40 * MIN, 90 * MIN, 12 * HOUR, 36 * HOUR, 60 * HOUR]; // (the first: five minutes in — "How should we call you?", asked at once: main.js)

/** What each card of an account says (as PASS_LINES). */
export const ACCOUNT_LINES = [
  {
    eyebrow: 'Ten minutes in the oasis',
    title: 'Shall we remember you?',
    lead: 'Long enough for a best score, a favourite bench, maybe a grudge against a boulder. An account keeps all of it, wherever you play from.',
    no: 'Not now',
  },
  {
    eyebrow: 'Forty minutes, still nobody',
    title: 'Anyone could be you right now.',
    lead: 'Your name goes to whoever types it first — and your scores with it. An account locks it to you, behind a password only you know.',
    no: 'I will risk it',
  },
  {
    eyebrow: 'An hour and a half!',
    title: 'Your robot would like a passport.',
    lead: 'It has seen the pier, the big wheel, possibly the bottom of the acid pond. With an account it travels to your phone, your laptop, your cousin’s computer — and comes back.',
    no: 'It can stay home',
  },
  {
    eyebrow: 'You came back',
    title: 'Welcome back. We almost forgot you.',
    lead: 'Almost: this browser remembered. Another browser, a cleared cache, a new phone — and you are a stranger again. An account fixes that for good.',
    no: 'Maybe next time',
  },
  {
    eyebrow: 'A day and a half at Atomic Oasis',
    title: 'Your days in a row deserve a safe.',
    lead: 'The animals of light come to those who keep coming back. Keep the count in an account, and a new phone will not send you back to day one.',
    no: 'Not yet',
  },
  {
    eyebrow: 'Two and a half days',
    title: 'Last time we ask. Promise.',
    lead: 'You are practically a local, and locals get their name on the door. A name, a password, thirty seconds — and the oasis remembers you everywhere.',
    no: 'Leave me nameless',
  },
];

/** What an account gives, as the tiles of its card: a few words in bold, a few more under them. */
export const ACCOUNT_PERKS = [
  ['Your name', 'nobody else can use it'],
  ['Scores that last', 'week, month and all time'],
  ['Every device', 'purchases, streak, animals'],
  ['No small print', 'a name, an e-mail — done'],
];

/** The last of `times` whose moment has come since `first` and that was not passed (`seen` passed so far): its number, or -1. */
function due(times, first, seen, now) {
  if (!Number.isFinite(first) || first <= 0 || !Number.isFinite(now)) return -1;
  let k = -1;
  for (let i = 0; i < times.length; i++) if (now - first >= times[i]) k = i;
  return k >= Math.max(0, Number(seen) || 0) ? k : -1;
}

/**
 * Which card of the Game Pass is due, `now`: its number (0 … 5), or -1 when none is. `first`: when this visitor
 * first came (ms); `seen`: how many of the six were already passed (shown, or skipped because a later one came).
 */
export const passDue = (first, seen, now) => due(PASS_TIMES, first, seen, now);

/** Which card of an account is due, `now` (as passDue). */
export const accountDue = (first, seen, now) => due(ACCOUNT_TIMES, first, seen, now);

// ---------- the cards that offer a place to a sponsor (main.js: sponsorPitch)
// Every place a sponsor can take opens with a card, as the Game Pass's does — before the form that asks what the place
// will show: a gondola of the big wheel, a beach hut, the backdrop of the shooting gallery, the panel of a game, a sky
// village. What it gives is said in tiles: a headline in capitals, a few words under it. It says what is true and no
// more: the places bought for good say LIFETIME; the panel of a game never does — it is an auction, held until
// somebody bids more, and then refunded in full; and the link on the public page of the sponsors (app/thanks.js:
// SPONSORS_PAGE, server/pages.js) is marked as paid, as search engines ask: every card says so, and that it promises
// no ranking.

const LIFETIME = ['LIFETIME', 'pay once, yours for good'];
const BACKLINK = ['BACKLINK FROM A VIRAL GAME', 'on our public sponsors page'];
const CLICKS = ['CLICKS COUNTED', 'see how many open your site'];
const STONE = ['YOUR NAME IN STONE', 'on the wall of thanks'];
/** A small number in words ("five places"), a larger one in figures; `capital`: it starts a sentence. */
const say = (n, capital = false) => { const w = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || String(n); return capital ? w[0].toUpperCase() + w.slice(1) : w; };
/** What the small print of every card says of that link. */
export const SPONSORED_LINK = 'On our public page of sponsors your link is marked "sponsored", as search engines ask of paid links: a link people can follow, not a promise of any ranking.';

/**
 * The card that offers a place: { eyebrow, title, lead, perks: [[HEADLINE, a few words]…], tag (what it costs), fine,
 * yes, no, picture: { place, sub, seal: [a big word, a small one], ribbon } — what its picture says: ui/SponsorPicture.js }.
 * `kind`: 'gondola' | 'hut' | 'tarp' (the backdrop of the shooting gallery) | 'board' (the panel of a game) | 'village'.
 * `facts`: { price (what it costs, written: "$199" — of a panel, the least bid), n (the number of a gondola, a hut),
 * of (how many there are: gondolas, villages), game (the name of the game), held (what the sponsor of a panel paid,
 * written; '' when nobody holds it), places (a big attraction: its five), free (how many of them are free), name (of
 * a village), test (nothing is really paid) }.
 */
export function sponsorCard(kind, facts = {}) {
  const { price = '', n = '', of = 0, game = 'this game', held = '', places = 1, free = 1, name = '', test = false } = facts;
  const testMode = test ? ' Test mode: no real money.' : '';
  const forGood = { tag: `${price} · paid once · yours for good`, fine: `Paid once, on Stripe — the game never sees your card. ${SPONSORED_LINK}${testMode}`, yes: `Make it mine · ${price}`, no: 'Not now' };
  if (kind === 'gondola') return {
    ...forGood,
    eyebrow: `Gondola ${n} of the big wheel · for sale`,
    title: 'Your name, round and round the big wheel',
    lead: `The ${of ? `${of} ` : ''}gondolas of the wheel turn over the pier, in sight of the whole bay. This one carries your banner on both ends — for good.`,
    perks: [LIFETIME, BACKLINK, ['IN SIGHT OF THE BAY', 'turning over the pier'], ['YOUR BANNER, TWICE', 'on both ends of the car'], CLICKS, STONE],
    picture: { place: `GONDOLA ${n}`, sub: 'THE BIG WHEEL', seal: ['FOR GOOD', 'PAID ONCE'] },
  };
  if (kind === 'hut') return {
    ...forGood,
    eyebrow: `Beach hut ${n} · for sale`,
    title: 'A beach hut with your name on its roof',
    lead: 'On the sand by the pier, along the boardwalk: a panel wider than its roof, one face to the sea, one to the shore — for good.',
    perks: [LIFETIME, BACKLINK, ['FRONT ROW', 'right on the beach'], ['TWO FACES', 'seen from sea and shore'], CLICKS, STONE],
    picture: { place: `BEACH HUT ${n}`, sub: 'BY THE PIER', seal: ['FOR GOOD', 'PAID ONCE'] },
  };
  if (kind === 'tarp') return {
    ...forGood,
    eyebrow: `The backdrop of ${game} · for sale`,
    title: 'The whole wall behind the targets',
    lead: `Everybody who plays ${game} aims straight at it: your name, your line and your logo behind every target — for good.`,
    perks: [LIFETIME, BACKLINK, ['IN THEIR SIGHTS', 'behind every target'], ['ONE OF A KIND', 'one backdrop, one sponsor'], CLICKS, STONE],
    picture: { place: game.toUpperCase(), sub: 'THE BACKDROP', seal: ['FOR GOOD', 'PAID ONCE'] },
  };
  if (kind === 'board') {
    // (an auction: never "for good" — held until somebody bids more, then refunded in full)
    const five = places > 1;
    return {
      eyebrow: `Sponsor ${game} · an auction`,
      title: `Your name over the scores of ${game}`,
      lead: five
        ? `Where every player looks. ${say(places, true)} sponsors: the highest bid has the panel over the board of scores, and all ${say(places)} are on the board beside it.`
        : 'Where every player looks, before a game and after it. The highest bid holds the panel — outbid one day, you get every cent back.',
      perks: [['OVER THE SCORES', 'where every player looks'], ['NO RISK', 'outbid? fully refunded'], ['PAY ONCE', 'no subscription'], BACKLINK, CLICKS, STONE],
      tag: held ? `${five ? `The least paid for of its ${say(places)} places went for` : 'Its sponsor paid'} ${held} · bid ${price} or more` : five && free < places ? `${say(free, true)} of its ${say(places)} places free · from ${price}` : `The first bid: ${price} · the highest bid holds it`,
      fine: `An auction: you pay your bid once, on Stripe, and hold ${five ? 'your place' : 'the panel'} until somebody bids more — that day you are refunded in full, automatically. ${SPONSORED_LINK}${testMode}`,
      yes: `Place my bid · from ${price}`, no: 'Not now',
      picture: { place: game.toUpperCase(), sub: five ? `${places} SPONSORS · THE TOP BID ON THE PANEL` : 'THE PANEL OVER THE SCORES', seal: ['TOP BID', `FROM ${price}`], ribbon: 'OUR AWESOME SPONSOR' },
    };
  }
  // a sky village (who may come in — anybody, or only who has its password — is its owner's to say)
  const all = of || 50;
  return {
    ...forGood,
    eyebrow: `${name} · a village in the sky · 1 of ${all}`,
    title: 'Your name on a mountain top',
    lead: `Only ${all} villages perch on the mountains round the oasis. This one can be yours for good — named after you, with a link of its own to bring your people up.`,
    perks: [[`ONLY ${all} EXIST`, 'we ran out of mountains'], ['YOUR NAME ON THE MAP', 'and on its sign'], ['A PLACE ONLINE FOR YOUR TEAM', 'gather your company there'], ['PRIVATE IF YOU LIKE', 'a password at its door'], LIFETIME, BACKLINK],
    picture: { place: name.toUpperCase(), sub: 'A VILLAGE IN THE SKY', seal: [`1 OF ${all}`, 'FOR GOOD'] },
  };
}

// ---------- the Jetpack, offered to who flies the Jetpack Lite and finds it out of breath (main.js: jetOffer)
/**
 * What the Jetpack does better than the Lite, as its offer says it: about how high it climbs from a jump, in metres, and
 * how many times as high as the Lite at the least. (From the thrust of each — JET and JET_LITE in
 * player/PlayerController.js —: tools/walk-test.mjs measures both flights in the game, "the two jetpacks", and checks
 * that this stays true.)
 */
export const JETPACK_CLIMB = { metres: 12, times: 3 };
/** The offer: its words, its button (`cost`: the price, written), the way to leave it — and how seldom it comes (ms). */
export const JETPACK_OFFER = {
  every: 5 * MIN,
  text: `Out of breath? The Jetpack never is: it fires at every jump and climbs about ${JETPACK_CLIMB.metres} m — over three times as high as the Lite. Yours for good.`,
  yes: (cost) => `Get the Jetpack · ${cost}`,
  no: 'Not now',
};
