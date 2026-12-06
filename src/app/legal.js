// The small print of the fair, in plain words: the terms of use, the privacy policy and the legal notice that the
// settings open (ui/LegalView.js). Keep them true: when the game starts to use something new — a service, a
// script, a thing it remembers — say so here, and change the date.
//
// WHO: the lines below say who makes and runs the game (a company, its registration number, its address) and
// the mailbox people can write to. Left empty, the pages say how to reach the maker without them.
export const LEGAL = {
  updated: '6 December 2026',
  maker: 'MY BIG LEO',
  operator: 'It is made and run by MY BIG LEO, a SASU (a French simplified joint-stock company with a single shareholder) with a share capital of €36,000, registered in Paris (RCS Paris 880 338 827), 14 rue Charles V, 75004 Paris, France.',
  contact: 'atomicoasisgame@gmail.com',
};

// The legal notice (in France, the "mentions légales" of a company's site: law no. 2004-575, art. 1-1): who
// publishes the site and who hosts it. A line left empty is not shown. Still to be given by the owner (see
// README, "The small print"): a telephone number, the director of publication, the consumer mediator.
export const NOTICE = {
  company: 'MY BIG LEO',
  form: 'SASU (société par actions simplifiée unipersonnelle) with a share capital of €36,000',
  address: '14 rue Charles V, 75004 Paris, France (domiciled with ABC LIV)',
  registration: 'RCS Paris 880 338 827 — SIREN 880 338 827, SIRET 880 338 827 00012',
  vat: 'FR15880338827', // (its intra-community VAT number)
  phone: '',
  director: '', // (the director of publication: the company's legal representative)
  host: { name: 'Cloudflare, Inc.', address: '101 Townsend Street, San Francisco, CA 94107, United States', phone: '+1 888 993 5273' },
  mediator: '', // (the consumer mediator the company has joined: its name and its site)
};

/**
 * The word about cookies at the foot of the settings (ui/Hud.js) — the short of what PRIVACY says below: keep the two
 * true together. What it rests on: the game's server sets one cookie only (`mmf_g`, server/google.js: ten minutes, on
 * the way to Google and back), the page itself writes none (no `document.cookie` anywhere in src/); everything else it
 * remembers is in the storage of the browser.
 */
export const COOKIES_NOTE = 'The fair sets none to follow you, and shows no banner because it has nothing to ask: your robot, your settings and a random identifier stay in the storage of this browser. One cookie exists, for ten minutes, if you sign in with Google. Stripe, Google, Cloudflare and Orka may set their own on their own pages — when you pay, sign in, prove you are a person or ask for help.';

const reach = () => (LEGAL.contact ? `write to ${LEGAL.contact}` : 'ask in the chat for an administrator (their name carries a badge), or write to the address given by whoever sent you here');

/** The legal notice, as LegalView shows it (same shape as the two others). */
export const LEGAL_NOTICE = () => {
  const N = NOTICE;
  return {
    title: 'Legal notice',
    lead: 'Who publishes this site, who hosts it, and how to reach them.',
    short: [`Atomic Oasis is published by ${N.company}${N.address ? `, ${N.address}` : ''}.`, `It is hosted by ${N.host.name}${/\.$/.test(N.host.name) ? '' : '.'}`, LEGAL.contact ? `To reach the publisher: ${LEGAL.contact}.` : 'To reach the publisher: ask in the chat for an administrator.'],
    sections: [
      { icon: '🏢', title: 'The publisher', text: [[`${N.company}${N.form ? `, ${N.form}` : ''}`, N.address ? `Registered office: ${N.address}` : '', N.registration, N.vat ? `VAT number: ${N.vat}` : '', N.phone ? `Telephone: ${N.phone}` : '', LEGAL.contact ? `E-mail: ${LEGAL.contact}` : ''].filter(Boolean)] },
      ...(N.director ? [{ icon: '🖋️', title: 'Director of publication', text: [N.director] }] : []),
      { icon: '🖥️', title: 'The host', text: [[N.host.name, N.host.address, `Telephone: ${N.host.phone}`]] },
      ...(N.mediator ? [{ icon: '🤝', title: 'If something goes wrong with a purchase', text: [`Write to us first (${LEGAL.contact}). If we cannot settle it between us, you may turn, free of charge, to the consumer mediator: ${N.mediator}.`] }] : []),
    ],
  };
};

/** Each: { title, lead, short: [the short version], sections: [{ icon, title, text: [a paragraph | [a list]] }] } */
export const TERMS = () => ({
  title: 'Terms of use',
  lead: 'The rules of the fair. There are hardly any, but here they are.',
  short: ['Wander, play, talk: it is free, and nobody needs an account.', 'Be kind. Whoever spoils the fair for the others is shown the door.', 'What you buy is a digital extra for this game — nothing else, nowhere else.'],
  sections: [
    { icon: '🎡', title: 'What this is', text: [
      `Atomic Oasis is a small world to walk about in with other people, in a web browser. ${LEGAL.operator || 'It is made and run by an independent maker — one person, not a company with a legal department.'} By playing you agree to these terms; if you do not, simply close the page.`,
      'You must be old enough to use online services on your own in your country (13 in many places, 15 or 16 in others) — or have the say-so of a parent or guardian, who then agrees to these terms for you. Buying anything needs an adult.',
    ] },
    { icon: '🤝', title: 'Behave like a guest', text: [
      'Other visitors are real people (the regulars of the fair aside: robots it runs itself, some of whose scores may be on the boards — see the questions people ask). In the chat, with your name, with what you put on a panel or a plaque:',
      ['no harassment, hate, threats or sexual content;', 'nothing illegal, no spam, no advertising outside the places sold for it;', 'no cheating at the games, no tampering with the game or its servers, no pretending to be somebody else.'],
      'Administrators can remove a line from a board, put somebody out of a room, or keep them out — for an hour, a day or for good — when they judge it necessary. The chat masks web addresses, slurs and threats by itself — plain swearing is left alone —, and nobody reads it as it goes by. What is said in it is kept for fourteen days, for the administrators to read and act on abuse (see Privacy): say hello before you say anything else.',
    ] },
    { icon: '🛍️', title: 'The shop', text: [
      'Everything can be visited for free. The shop sells extras: hats, paints, trails, jetpacks, fireworks, the Game Pass, places for sponsors, plaques. They are digital items that exist in this game only; they cannot be exchanged, resold or turned back into money.',
      'Payments are made on Stripe: the game never sees your card. Prices are in US dollars, any VAT included; your bank may add its own fees. An item is yours as soon as the payment is confirmed — it is delivered at once, at your request, which in many countries means the usual right to change your mind within 14 days no longer applies once it is delivered. If something went wrong — paid and nothing arrived, bought by mistake — ' + reach() + ': a fair request gets a refund.',
      'A room of your own, where that is sold, is paid once and kept for good: it never falls asleep. One held by the month since before is paid until you stop it; when it is no longer paid for it falls asleep — nobody can enter it — and is kept for thirty days; after that it is freed, with its name and its boards of scores.',
      'The Game Pass is the one thing paid by the month, until you stop it (from the shop: "Look after it, or stop it"); it then lasts to the end of the month already paid, and you are told so by e-mail when the fair has your address — until then you can keep it after all. What it lends — hats, sizes, colours — goes back when it ends; what you bought separately stays.',
    ] },
    { icon: '📣', title: 'Sponsors and plaques', text: [
      'The panel of a game goes to the highest bid, paid once; whoever is outbid is refunded in full, automatically. Other places (a gondola, a beach hut, the backdrop, a sky village) are bought once and kept for good. A place held by the month since before keeps its subscription until it is stopped.',
      'A sponsor\'s place follows the rules for sponsors, which are part of these terms and are published on the site, at /rules. In short: its link is the address of a product\'s site or an X @handle — no chat or invite link, no adult content, no gambling, no link shortener, and nothing after a "?" —; a completed payment is what makes a place yours; and, apart from the automatic refund of a bid that is outbid, payments for a place are not refundable.',
      'A plaque for a companion is paid once and stays for as long as the game exists. What a sponsor sends — words, a picture, a link — is shown at once; a plaque is engraved once an administrator has looked at it. Either can be taken down at any time if it breaks these terms or those rules; a place taken down for that reason is owed no refund (the fair may still give one), and one still held by the month then stops being charged. Send only what you have the right to show.',
      'What a sponsor shows — a name, a line, a picture, a link — is shown in the game and also, for every place but a plaque, on the public page of the sponsors of the site (/sponsors), which anybody and any search engine can read. The link there is marked as a paid one, as search engines ask; being listed promises no place in their results. What a sponsor paid for a place and the number of times its link was opened are shown there too, and on the wall of thanks in the game.',
    ] },
    { icon: '🧾', title: 'Accounts', text: [
      'An account is optional: a name and a password that keep what is yours on every device. Choose a password you use nowhere else, and keep the recovery code that is shown once — passwords are never stored in a readable form, so nobody can read yours back to you. Where the fair offers it, you can sign in with Google instead: the account is then opened by Google, and has no password of its own.',
    ] },
    { icon: '🌦️', title: 'No promises about the weather', text: [
      'The game is offered as it is. It may change, break, lose a score, be unavailable for a while or, one day, close. It is made with care, but without any guarantee that it will always work or that it suits a particular purpose; to the extent the law allows, its maker is not liable for losses that follow from using it. Nothing here takes away rights that the consumer law of your country gives you and that cannot be waived.',
    ] },
    { icon: '✏️', title: 'Changes, and who to talk to', text: [
      'These terms may be updated as the game grows; the date below says when they last were. Carrying on playing after a change means accepting it.',
      `A question, a complaint, a request? You can ${reach()}, or use Help & support, in the settings.`,
    ] },
  ],
});

export const PRIVACY = () => ({
  title: 'Privacy',
  lead: 'What the fair knows about you, why, and for how long. No advertising, no selling of data, no tracking across other sites by the game itself.',
  short: ['You can play without giving your name, an e-mail or anything else.', 'Your browser gives itself a random name; that is how the game knows what is yours.', 'A few outside services are used. They are all listed below.'],
  sections: [
    ...(LEGAL.operator ? [{ icon: '🏠', title: 'Who is behind the game', text: [
      `Atomic Oasis — ${LEGAL.operator.replace(/^It is /, 'it is ')} It is that company which decides what the game keeps and why, and which answers for it. To reach it: ${reach()}.`,
    ] }] : []),
    { icon: '🗂️', title: 'What stays in your browser', text: [
      'The game keeps a few things in the storage of your browser (not cookies): a random identifier it made up for this browser, the name and the look of your robot, your settings, whether you have heard the opening story, the relics you found and your best at a few games, how many times an offer was shown to you, your own figures (keys pressed, distance walked, time played) and the site that first sent you here, what you typed for a sponsor\'s place while you pay for it (a day at the most), the pass of a private village (twelve hours), a score the server was too busy to take (until it is sent, for as long as the tab is open) — and, for an administrator, their key. Clearing the data of the site in your browser removes all of it.',
      'Cookies: the game\'s own server sets one, and only if you sign in with Google — it goes with you to Google\'s page and back, and is gone within ten minutes. The page itself writes none, so there is nothing to accept or refuse here. The outside services listed below may set cookies of their own on their own pages and frames (Stripe\'s payment form, Google\'s sign-in page, Cloudflare\'s check that you are a person, Orka\'s help form): the game neither reads nor controls them.',
    ] },
    { icon: '📡', title: 'What the server sees while you play', text: [
      ['Where your robot is, what it looks like, what it does, what you say in the chat: passed on to the visitors of your room so that they can see you.', 'What you say in the chat is also kept for the administrators to read: the line, the name over your robot, the room and the time — the last 5,000 lines at the most, for 14 days at the most, then deleted. With each line the server also keeps, apart, the IP address and the random identifier of the browser that said it: they are never shown, not even to the administrators, and serve only if an administrator decides to put the author of that line out, or to keep them out; they are deleted with the line — or, when its author is kept out, kept with that ban, still unseen, until it is lifted. What you say to Billy the AI is not chat: it is not there.', 'Your IP address, your browser and system, the random identifier of your browser and, roughly, where you connect from (country, region, town — told by the host, Cloudflare): shown to the administrators while you are connected, so that they can keep the place safe.'],
    ] },
    { icon: '💾', title: 'What is kept', text: [
      ['Scores: your score on the public boards of the games — under the name of your account when you have one, under the name you chose (and for the day only) when you have not. With a score at a booth, in the flying theatre or at the arcade, the page sends what you did in the game — where the pointer went, when you clicked or pressed a key — so that the server can play a great score again before it believes it; that is read once and not kept.', 'Visits: counts by day and by country for 90 days, and the last 300 visits (time, name, country and town, the first characters of the browser identifier) — to know whether anybody comes.', 'Days in a row: one counter per browser, for the animals of light.', 'The links of the sponsors: when you open the site of a sponsor — from the game, or from the page of the sponsors — the place you opened it from counts one more. Only that number is kept, and it is public. So that the same visitor counts once in ten minutes, the server holds your IP address in its memory for that long; it is written nowhere.', 'The game in figures: about once a minute the page tells the server what was added — keys pressed, metres walked, seconds played, presses of the big red button — with the colour of your robot, the kind of device and its system, and the site that first sent you here. Only sums are kept, and they are public (the page /opendata); beside them, against the random identifier of your browser, the day it was last counted and what it was counted as, so that nobody is counted twice.', 'Purchases: what your browser or your account owns; for the Game Pass and the bids, the references Stripe gives (never a card number). When you pay for something without an account that has an address, the game writes to the address you gave Stripe at the payment — a word of thanks, and later a word if something happens to what you paid for (outbid, refunded, taken down; the Game Pass stopped, or ended): it asks Stripe for it each time, and does not keep it. Whoever buys a sky village gets one message — how to invite people to it and to set it up — at the address they gave Stripe at the payment (or, when Stripe has none, at their account\'s), which is not kept either.', 'Accounts, if you make one: its name, a salted hash of the password and of the recovery code, the browsers signed in, the look of your robot — and an e-mail address only if you gave one, used only to write to you about that account: a welcome when you make it, a word of thanks for what you pay for, a word if something happens to it (outbid, refunded, taken down; the Game Pass stopped, or ended), and a code when you forget the password. No newsletter, and nothing in those messages counts whether you opened them.', 'Sponsors and plaques: the words, the link and the picture you sent. What a sponsor pays is public: it is written next to their name on the wall of thanks. A sponsor\'s name, line, picture and link are also on the public page of the sponsors (/sponsors), outside the game.', 'E-mails sent: a line for each message the game sent — or did not send: switched off, held back, refused by the mail service —, with when, what kind, its subject and the name of the account it was for (or that it was for a buyer without an account); never an address. It is kept for the month it was sent in and the twelve after, then deleted, so that the owner can see what left and when.', 'A room of your own, if you have one: its name, the account that pays for it, a salted hash of its password (never the password), and the scores made in it.', 'A sky village kept private by its holder: that it is private, and a salted hash of its password (never the password). Whoever gives that password gets a pass, kept by their own browser for twelve hours so that it is not asked again; the password itself is kept nowhere.', 'Bans: the address, the browser identifier, the account and the name of somebody who was kept out — or kept out in silence, which they are not told — until the ban is lifted.'],
      'All of this is stored with the host of the game (Cloudflare). It is kept for as long as the game needs it — a score while its board exists, an account until you ask for it to be deleted.',
    ] },
    { icon: '🧩', title: 'The outside services', text: [
      ['Cloudflare — hosts the site, runs the server of the game and its storage, and (where e-mails are switched on) sends them. It sees every request, as any host does.', 'Cloudflare Turnstile — where it is switched on, the check that you are a person and not a program, when you make an account or ask the fair for an e-mail: a small box of Cloudflare\'s on the card of the account, fetched from Cloudflare only once that card is opened. It looks at your browser (it may ask you to tick it) and gives a one-time answer, which the game\'s server checks with Cloudflare, with your IP address; the game keeps nothing of it. Cloudflare applies its own privacy policy.', 'Stripe — takes the payments, on its own form. It receives what you type there and applies its own privacy policy.', 'Google — only if you choose “Continue with Google”. You say who you are on Google\'s own page; the game receives from Google the number that stands for your Google account on this site and your e-mail address, and nothing else: no name, no picture, no contacts, never a password. The number is kept with your account, to know you next time; the address is kept only where the fair sends e-mails, as for any account. Google learns that you signed in to this game, and applies its own privacy policy.', 'Anthropic — when you talk to Billy the AI (the alligator), the line you said is sent to its Claude API to write his answer — with the few lines of your own conversation with him just before it (the last three exchanges, which your browser keeps for ten minutes at the most), so that he can follow. Nothing else goes with it, nobody else\'s words ever do, and the game\'s server does not keep the conversation.', 'Orka (orka.chat) — the help form (Help & support, in the settings). It is fetched from Orka only when you open it, and the game sends it nothing about you: what you write in it — with a name and an address, if you give them — goes to Orka, which brings it to the fair\'s team and applies its own privacy policy. Like any page from another site, it lets Orka see your IP address and your browser.', 'MET Norway (the Norwegian Meteorological Institute) — only if you switch on “The weather where you are” in the settings (it comes with the Game Pass), and for as long as it is on. The page then tells the game\'s server which browser asks — the identifier it gave itself —, so that the server can see that the pass is yours; the server then asks MET Norway for the forecast of the place your connection comes from — the one the host tells it, rounded to a tenth of a degree, some eleven kilometres: a town, never a street — and tells it nothing else: it is the server that asks, so MET Norway sees neither your IP address nor your browser. The game writes nothing of that place down, and no address beside it: the forecast is held in the server\'s memory under the rounded place for as long as it holds, for whoever asks from there next. The hour it is — night, sunrise, sunset — is worked out by your own browser, from its own clock. Switched off, nothing is asked.', 'Ship or Die (ship-or-die.com) — a small script from the hackathon the game takes part in, loaded with the page to count its visits. Like any script fetched from another site, it lets that site see your IP address, your browser and the address of the page.'],
      'There are no advertising networks and no social-network buttons.',
    ] },
    { icon: '⚖️', title: 'Why the game is allowed to', text: [
      'To make the game work at all (showing you to the others, keeping what you bought: the performance of a contract with you), to keep it safe and to know roughly how many people visit (a legitimate interest), and to meet legal duties about payments. Nothing is used to build a profile of you. One thing is decided by a program: a great score is played again by the server before it goes on a board, and one that does not come out of its game waits until a person has looked at it.',
    ] },
    { icon: '🙋', title: 'Your rights', text: [
      `You can ask what is held about you, have it corrected or deleted, or object to its use — ${reach()}. Give the name of your account, or the identifier of your browser (it is written at the bottom of this page), so that the right records can be found. If you live in the European Union or the United Kingdom you can also complain to your data-protection authority.`,
      'Some of the services above are based in the United States; data sent to them leaves your country under the safeguards those companies provide.',
    ] },
    { icon: '🧒', title: 'Children', text: [
      'The game is not aimed at young children and does not knowingly keep personal data about them. A parent who believes their child gave some can ask for it to be removed.',
    ] },
  ],
});
