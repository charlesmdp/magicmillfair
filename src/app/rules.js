// The rules for sponsors, in plain words: what a place at the fair may show and link to, what happens once it is paid,
// and the small print that goes with it. The public page /rules is written from it (server/pages.js — no script, for
// people and search engines alike; RULES_PAGE in app/thanks.js), and the cards that sell a place link to it. The rules
// of a link said here are the ones the server applies (server/links.js): change the two together. Keep it true, and
// change the date (LEGAL.updated, in legal.js: these rules are part of the terms).
import { LEGAL } from './legal.js';

export const RULES = () => {
  const who = LEGAL.maker || 'the maker of the game', mail = LEGAL.contact;
  const write = mail ? `write to ${mail}` : 'write to us from Help & support, in the settings of the game';
  return {
    updated: LEGAL.updated,
    title: 'The rules for sponsors',
    lead: 'A place at the fair shows your name, a line, your logo and a link — in the game, and on the public page of the sponsors. This is what may go there, what happens once you have paid, and what you agree to by paying.',
    // ---- what a place may link to (the server applies these when a place is saved)
    links: {
      title: 'What you can link to',
      rules: [
        ['A product website, or an X @handle.', 'The address of your product\'s site, starting with https:// — or your handle on X (@yourname), which opens your profile there.'],
        ['No chat or invite links.', 'Telegram, WhatsApp, Discord, Messenger, Signal and the like are not allowed. The fair lists products and profiles, not group chats.'],
        ['No adult content.', 'If it is porn, NSFW or an adult platform, it does not belong at the fair.'],
        ['No gambling.', 'No betting sites, no casinos, no poker rooms — with money or with crypto.'],
        ['Query parameters are stripped.', 'Whatever follows a "?" is removed from your link. Affiliate, referral and tracking addresses will not work.'],
        ['No link shorteners.', 'If you give one, it is replaced by the address it leads to — and that address follows these same rules.'],
      ],
      note: 'The fair checks a link when it is saved, and refuses what breaks these rules. What slips through is taken down when it is seen.',
    },
    // ---- once the payment is made
    after: {
      title: 'After you pay',
      rules: [
        'Your place is public: your name, your line and your logo are shown in the game and on the page of the sponsors, and a click opens the address or the profile you gave — without its query parameters. What you paid for your place is public too — the wall of thanks and the page of the sponsors list the most generous first, each with its amount — and so is the number of times your link was opened.',
        'A completed payment is what makes a place yours. The panel of a game goes to the highest bid that has been paid; a place sold for good is yours once it is paid.',
        'On the panel of a game, a bid that is outbid is refunded in full, automatically. Apart from that, payments are not refundable.',
        'By paying you agree to these rules, to the Terms of use and to the Privacy policy of the game — including the requirement that what you list shows valid company details.',
      ],
    },
    // ---- the small print
    terms: [
      { title: 'No refunds', text: [
        'Payments for a place are final. A place is a digital service that starts the moment your payment completes — your name goes up at once —, so you ask for it to start at once and, where the law allows it, you give up the right to change your mind within 14 days.',
        'Being outranked later on a board, fewer clicks than you hoped for, the game being unavailable for a while, or a listing removed because it broke these rules: none of these gives a right to a refund.',
        'Two things stay true whatever is written here. The auction refunds by itself: on the panel of a game, a bid that is outbid — or that arrives after a higher one — is given back in full, automatically. And if you paid and your place never came, ' + write + ': we put it right or give the money back.',
        'Nothing here takes away a right that the consumer law of your country gives you and that cannot be given up. A chargeback with no legal ground is a breach of these rules: the place is taken down.',
      ] },
      { title: 'Listings must show valid company details', text: [
        'List only a website or an X profile that is yours, or that you are authorised to represent.',
        'The site you link to must say who is behind it, as the law asks of it: a legal name and, where required, a postal address, a contact that works, and its imprint, register or tax details. A listing whose details are missing or false can be removed, without a refund.',
      ] },
      { title: 'What you promise', text: [
        ['you have the right to list what you list, and to show its name, its logo and its pictures;', 'it obeys the laws that apply to you and to it;', 'you are not passing yourself off as somebody else;', 'it is not malware, phishing or a scam;', 'what you tell us is accurate.'],
      ] },
      { title: 'What is not allowed', text: [
        ['sexual or adult content;', 'gambling: betting, casinos, poker and the like;', 'chat, invite or messaging-group links;', 'link shorteners, or anything else that hides where a link leads;', 'anything illegal, fraudulent, defamatory, harassing, hateful or violent — and anything that exploits children;', 'counterfeit goods, unauthorised streaming, anything that infringes somebody\'s rights;', 'offers that need a licence you do not hold (financial, medical, weapons…);', 'meddling with the fair itself: scraping it, inflating the clicks of a place, getting round its limits, bidding or buying by program, tampering with the game or its servers.'],
      ] },
      { title: 'Our right to remove a listing', text: [
        'We may refuse, delay, edit, move, hide or remove a listing — with or without notice — when it breaks these rules or the law, or puts the fair or its visitors at risk. A listing removed for that reason is not refunded.',
      ] },
      { title: 'What we show of you, and of others', text: [
        'When you press "Fill it in from my site", the fair reads what your site says publicly of itself — its name, its title, its description, its icon and the picture it shares — and shows it on your place. Names and marks are used to name their owners, and for nothing else.',
        'Being listed is not an endorsement: neither of you by us, nor of us by you.',
      ] },
      { title: 'The licence you give us', text: [
        'You give us a worldwide, non-exclusive, royalty-free licence to host, copy, resize, adapt and show what you send — name, line, logo, picture, link — in the game, on the page of the sponsors and in pictures and videos of the game, for as long as the place is yours; pictures and videos already made may stay.',
        `To have something taken down, ${write}. A takedown does not undo a payment.`,
      ] },
      { title: 'Complaints and rights notices', text: [
        `If a listing infringes your rights or breaks these rules, ${write} with:`,
        ['your name and how to reach you;', 'the listing: the place, and the name it shows;', 'the address it leads to;', 'what the problem is;', 'a statement that what you say is accurate, and that you are entitled to act.'],
      ] },
      { title: 'No endorsement, no promise of results', text: [
        'A place is a place: we promise no number of visitors, clicks, sign-ups or sales, and no ranking anywhere. On the page of the sponsors your link is marked as a paid one (rel="sponsored"), as search engines ask. The clicks shown on a place are those counted in the game and on the page of the sponsors.',
      ] },
      { title: 'Availability and changes', text: [
        'The game changes: a place may be redrawn, moved or renamed, and the game may be unavailable for a while. "For good" means for as long as the game exists. If a kind of place is closed, we move your listing to a comparable one where we can.',
        'These rules may change as the fair grows; the date at the bottom says when they last did. A place bought before a change keeps what it was sold with, unless the law or the safety of the fair asks otherwise.',
      ] },
      { title: 'E-mails about your place', text: [
        'We write to the address you paid with about your place only: its receipt or its invoice, a bid that was outbid, a refund, a listing taken down. No newsletter.',
      ] },
      { title: 'No guarantees', text: [
        'The game and its places are offered as they are, without any guarantee that they will always work or suit a particular purpose.',
      ] },
      { title: 'Limit of liability', text: [
        'To the extent the law allows, what we may owe you about a place is limited to what you paid for that place in the three months before your claim. Nothing limits what the law does not let anybody limit — fraud, gross negligence, harm to a person — nor the rights of consumers.',
      ] },
      { title: 'If your listing gets us into trouble', text: [
        `You cover ${who} against the claims of others that come from what you listed, or from a breach of these rules.`,
      ] },
      { title: 'Which law', text: [
        'French law applies. Between businesses, the courts of Paris decide. A consumer keeps the protection of the mandatory laws of the country they live in, and may go to its courts.',
      ] },
      { title: 'The rest', text: [
        'If a part of these rules cannot be applied, the rest still stands. Not acting on a breach once does not mean giving up the right to act later. We may hand these rules over with the game; a place is not resold or passed on without our agreement. These rules, the Terms of use and the Privacy policy are the whole agreement about a place. Payments are handled by Stripe; the game is hosted by Cloudflare.',
      ] },
    ],
  };
};
