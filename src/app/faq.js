// The questions people ask about the fair, and their answers, in plain words. The public page /faq is written from it
// (server/pages.js — no script, for people and search engines alike; FAQ_PAGE in app/thanks.js). Every price here is
// read from the catalogue (server/items.js, server/catalog.js, world/layout/sponsors.js): the page says what the
// shop sells at, whatever it becomes. The rest is words: keep them true — when the game changes what they say (a key,
// a rule of the chat, what the pass lends, what stays in the browser), change them here.
import { ITEMS, PASS, TRIAL } from '../../server/items.js';
import { PRICES, AUCTION, BOARDS, GONDOLAS } from '../../server/catalog.js';
import { VILLAGE_LIFE_PRICES, HUT_COUNT } from '../world/layout/sponsors.js';
import { LEGAL } from './legal.js';

/** $9.99, $30, $1,999 — from cents. */
const usd = (cents) => { const d = Math.floor(cents / 100), c = cents % 100, s = String(d); return `$${s.length > 3 ? `${s.slice(0, -3)},${s.slice(-3)}` : s}${c ? `.${String(c).padStart(2, '0')}` : ''}`; };
const priceOf = (id) => usd(ITEMS.find((it) => it.id === id)?.price || 0);
const range = (group) => { const p = ITEMS.filter((it) => it.group === group && !it.retired).map((it) => it.price); return p.length ? (Math.min(...p) === Math.max(...p) ? usd(p[0]) : `${usd(Math.min(...p))} to ${usd(Math.max(...p))}`) : ''; };
const count = (group) => ITEMS.filter((it) => it.group === group && !it.retired).length;

/** [{ title, id, questions: [{ q, a: [a paragraph | [a list]] }] }] */
export const FAQ = () => {
  const mail = LEGAL.contact, hours = Math.round(TRIAL.ms / 3600_000), rare = ITEMS.filter((it) => it.group === 'paint' && it.rarity === 'rare').length;
  const write = mail ? `write to ${mail}` : 'write to us from Help & support';
  const g = (id) => BOARDS[id] || id;
  return [
    { title: 'The game', id: 'the-game', questions: [
      { q: 'What is Atomic Oasis?', a: [
        'A small 3D world to wander in with other people, in your web browser. The world ended; the fair did not: a valley, a beach, a grand pier and its big wheel are all that is left of the planet — and they are a fairground. You are a small robot. Walk, swim, ride, play the games, talk to whoever is there.',
      ] },
      { q: 'Is it free?', a: [
        'Yes. Everything can be visited and every game played for free, and nobody needs an account. The shop sells extras for show — hats, paint jobs, a jetpack, fireworks — and the Game Pass; sponsors pay for their places. Nothing that is sold makes anybody better at a game.',
      ] },
      { q: 'Do I need to install anything, or to make an account?', a: [
        'No. Open the page and press "Step right up!". An account is optional: a name and a password — or Google, where the fair offers it — that keep what is yours on every device: your name, what you bought, your days in a row, and scores that count for the week, the month and all time.',
      ] },
      { q: 'What do I need to play?', a: [
        'A recent browser on a computer, a tablet or a phone — one that can draw 3D (WebGL 2: every browser of the last few years). A gamepad works too. If the game is slow, see "The game is slow on my machine" below.',
      ] },
      { q: 'Which languages does it speak?', a: ['English only, for now.'] },
      { q: 'Who makes it?', a: [
        `${LEGAL.maker || 'An independent maker'}, a small French company — in truth, one person on a couch. ${mail ? `To reach them: Help & support, in the settings of the game, or ${mail}.` : 'To reach them: Help & support, in the settings of the game.'}`,
      ] },
    ] },
    { title: 'Playing', id: 'playing', questions: [
      { q: 'How do I move?', a: [
        'On a computer:',
        ['W A S D (Z Q S D on a French keyboard), or the arrows: walk — your robot runs; hold Shift to walk (the settings can turn that round);', 'Space: jump;', 'E: do what the prompt on the screen says — sit, board, play;', 'the mouse: drag to look around (double-click to capture the pointer), the wheel to come closer or further;', 'Enter: the chat · T: the emotes (1 to 0 for the quick ones) · M: the map · X: sit down · O: the item shop · R: back to the mill.'],
        'On a phone or a tablet: drag on the left to walk, on the right to look around; the buttons on the right jump and act. A gamepad: the left stick walks, the right one looks.',
      ] },
      { q: 'What is there to do?', a: [
        `Fourteen games, each with its boards of scores: ${g('sky')}, a ninety-metre climb from floating stone to floating stone; ${g('race')}, a quad race; ${g('wing')}, the flying theatre on the plaza; the booths of the pier (${['shoot', 'mole', 'milk', 'bell'].map(g).join(', ')}) and of the walk (${['hoop', 'stack', 'geiger', 'fish', 'scram', 'cups'].map(g).join(', ')}); and ${g('run')}, an arcade cabinet.`,
        `And around them: the big wheel and its ${GONDOLAS} gondolas, the sea to swim in, an island, diving boards, thirty relics of the world before to find, a big red button nobody should press — and whoever is there to talk to. More attractions open from time to time.`,
      ] },
      { q: 'Can I fly?', a: [
        `With a jetpack: jump, then press jump again in the air. Everybody has the Jetpack Lite for the ${hours} hours that follow their first visit. After that: the Jetpack Lite (${priceOf('jetlite')}), the Jetpack (${priceOf('jetpack')}) — or the ${PASS.name}, which comes with the Jetpack. No jetpack works in the caves, on the island, nor around ${g('sky')}: that climb is done on foot.`,
      ] },
      { q: 'Can my robot die?', a: [
        'For a few seconds: a shark far out at sea, the acid pond, a rolling boulder, the red mushrooms… You are back on your feet at once. If your robot is stuck somewhere, type /kill in the chat (nobody sees it): it brings you back.',
      ] },
      { q: 'Are there secrets?', a: [
        'Thirty relics of the world before are hidden all over the oasis — things that do not belong here. Find them all and a mushroom cloud joins your emotes. Come several days in a row and animals of light join them too, one after the other.',
      ] },
      { q: 'How do the scores work?', a: [
        'Each game has four lists: today, this week, this month and all time. Without an account your score goes on the list of the day, under the name you chose; with an account it counts for all four. A score much better than what our own robots manage waits until a person has looked at it.',
      ] },
      { q: 'Does it ever rain in the valley? Is there a night?', a: [
        'The fair keeps its own sunny afternoon — unless you ask otherwise. Where the settings (the cog) offer "The weather where you are" — it comes with the Game Pass —, switching it on shows the valley under the sky of your own place, at the hour it is there: rain, snow, fog, wind, a thunderstorm, the night and its stars, sunrise, sunset. It is yours alone — everybody else keeps seeing their own sky — and what it takes is only fetched once you ask for it: nobody else\'s game is any heavier for it. Switch it off and the afternoon is back.',
        'The game\'s server works out roughly where you are from your connection — as near as a town —, asks the forecast of MET Norway for that place and keeps nothing of it.',
      ] },
      { q: 'The game is slow on my machine', a: [
        'Open the settings (the cog) and pick the "Light" quality — or add ?q=low to the address. The game also lowers its own detail by itself when it struggles. Closing other tabs helps more than one would think.',
      ] },
    ] },
    { title: 'With other people', id: 'together', questions: [
      { q: 'Who are the other robots?', a: [
        'Other visitors, live — and regulars of the fair\'s own: robots it runs itself, who walk, swim, play the games and go to see the sights so that nobody arrives in an empty place. They write nothing in the chat. Some of the scores on the boards may be theirs — modest ones: nothing that somebody who has played a game a few times cannot beat —, and now and then one of them goes and plays where a visitor has just gone to play. There is one fewer of them for each visitor who comes. A room holds up to two hundred visitors; when rooms fill, another opens. To be with your friends, open "Who is here" (the pill at the top left), copy the link of your room and send it to them.',
      ] },
      { q: 'How does the chat work?', a: [
        'Enter opens it. "Everyone" speaks to the whole room, "Nearby" to those within twenty metres (Tab switches); in a cave it is always "Nearby". A line holds 200 characters.',
        'Web addresses, slurs, threats and the like are masked by the fair itself (plain swearing is not). What is said is kept fourteen days for the administrators to read, and they can put somebody out — for an hour, a day or for good. Say hello before you say anything else.',
      ] },
      { q: 'Who is Billy the AI?', a: [
        'An alligator who took up life coaching, on a beanbag on the deck of the great pond. Walk up and talk to him: he answers in a sentence, through an AI model (Claude, by Anthropic), to which what you say to him is sent to be answered. Nobody else at the fair sees it, and the fair does not keep it.',
      ] },
      { q: 'Is it for children?', a: [
        'It is made to be friendly, but it is a place online with a live chat. You must be old enough to use online services on your own in your country (13 in many places, 15 or 16 in others), or have the say-so of a parent or guardian. Buying anything needs an adult.',
      ] },
    ] },
    { title: 'The shop and the Game Pass', id: 'the-shop', questions: [
      { q: 'What does the shop sell?', a: [
        `Things for show, paid once and yours for good: ${count('hats')} hats (${range('hats')} each), ${count('paint')} paint jobs for your robot (${range('paint')}), the Jetpack (${priceOf('jetpack')}) and the Jetpack Lite (${priceOf('jetlite')}), a box of fireworks that is never empty (${priceOf('fireworks')}). Press O, or the bag at the top right.`,
      ] },
      { q: `What is the ${PASS.name}?`, a: [
        `${usd(PASS.price)} a month — the one thing paid by the month —, stopped whenever you like. While you hold it you have every hat, every rare paint job (${rare} of them), the Jetpack, four sizes for your robot and sixteen more colours, black included — and, where the settings offer it, the weather of where you live over the valley.`,
        PASS.why,
      ] },
      { q: 'How do I pay? Is it safe?', a: [
        'On Stripe, a payment company: the game never sees your card. Prices are in US dollars, any VAT included; your bank may add its own fees.',
      ] },
      { q: 'Can I get my money back?', a: [
        `What you buy is delivered the moment it is paid, at your request — which in many countries means the usual fourteen days to change your mind no longer apply once it is delivered. But if something went wrong — paid and nothing came, bought by mistake — ${write}: a fair request gets a refund.`,
      ] },
      { q: `How do I stop the ${PASS.name}?`, a: [
        'In the item shop, on the pass: "Look after it, or stop it" opens Stripe\'s page. The pass then lasts to the end of the month already paid. What it lent goes back; what you bought yourself stays yours.',
      ] },
      { q: 'I changed device, or cleared my browser: where are my things?', a: [
        'Without an account, what is yours is tied to the browser you were in. With an account, sign in on the new device and it is all there: what you bought, the pass, your days in a row, the look of your robot. The relics you found and a few personal bests stay in the browser where you made them.',
        `Something you paid for is missing? ${write[0].toUpperCase()}${write.slice(1)} with the e-mail address you paid with: a payment can be found again.`,
      ] },
    ] },
    { title: 'Sponsors', id: 'sponsors', questions: [
      { q: 'How do I sponsor the fair?', a: [
        'In the game, walk to the Trading Post at the foot of the pier — or step up to any place that is for sale. There are two ways:',
        [`the panel over the scores of a game is an auction, from ${usd(AUCTION.start)}: the highest bid holds it, and whoever is outbid is refunded in full, automatically;`,
          `everything else is paid once and kept for good: a gondola of the big wheel (${usd(PRICES.gondolaLife)}), a beach hut (${usd(PRICES.hutLife)}; there are ${HUT_COUNT}), the backdrop of ${g('shoot')} (${usd(PRICES.tarpLife)}), and, when the Sky Gate is open, a village in the sky (from ${usd(VILLAGE_LIFE_PRICES[0] * 100)}).`],
      ] },
      { q: 'What do I get?', a: [
        'Your name, a line, your logo and a link at your place, in sight of everybody who plays; your name on the wall of thanks; a line on the public page of the sponsors, with a link to your site that anybody — and any search engine — can follow (it is marked "sponsored", as search engines ask of paid links: no ranking is promised); and the count of the clicks on your link, from the game and from that page. What you put in and that count are shown beside your name, on the wall of thanks and on the page of the sponsors.',
      ] },
      { q: 'What can my place link to?', a: [
        'The address of your product\'s site, or your X @handle. No chat or invite links, no adult content, no gambling, no link shorteners — and whatever follows a "?" is taken off. The rules for sponsors say it all: they are at /rules.',
      ] },
      { q: 'Can I change what my place shows?', a: [
        'Whenever you like, from your place in the game: its name, its line, its logo, its link. It is shown to everybody at once.',
      ] },
      { q: 'Can I have a receipt, or an invoice?', a: [
        `Yes: ${write}, with the e-mail address you paid with and, for an invoice, the details of your company. Every payment is kept by Stripe and can be found again.`,
      ] },
    ] },
    { title: 'Privacy', id: 'privacy', questions: [
      { q: 'What do you know about me?', a: [
        'As little as the fair can manage: you play without giving a name, an e-mail or anything else. Your browser gives itself a random identifier — that is how the game knows what is yours. While you play, the server passes on where your robot is and what you say to those in your room. The whole of it is in "Privacy", in the settings of the game.',
      ] },
      { q: 'Do you use cookies?', a: [
        'Hardly. The game keeps its things — your robot, your settings, a random identifier — in the storage of your browser, not in cookies, and nothing of it follows you to other sites. One cookie exists, and only if you sign in with Google: it goes with you to Google\'s page and back, and is gone within ten minutes.',
        'A few outside services are fetched when you use them and may keep cookies of their own: Stripe when you pay, Google when you sign in with it, Cloudflare when it checks that you are a person, the form of Help & support. A small script counts the visits for the hackathon the game takes part in. The settings of the game say this at their foot, and "Privacy", there too, lists every one of them.',
      ] },
      { q: 'Is there advertising? Am I tracked?', a: [
        'No advertising network, no social-network button, no selling of data. The sponsors are part of the fair: names painted on panels, not trackers.',
      ] },
    ] },
    { title: 'Help', id: 'help', questions: [
      { q: 'Something went wrong, or I have an idea', a: [
        `In the game: Settings (the cog), then "Help & support". A person reads every message and answers by e-mail.${mail ? ` You can also write to ${mail}.` : ''}`,
      ] },
      { q: 'The page looks stuck', a: [
        'Load it again: nothing of yours is lost. A new version of the game may have come out while you played — the page says so when it has. If the game will not start at all, your browser may not draw 3D: try another one, or update it.',
      ] },
    ] },
  ];
};
