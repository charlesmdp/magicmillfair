// The link of a sponsor's place: what it may be, as the page /rules says it in words (src/app/rules.js) — and as the
// server applies it each time a place is saved (shop.js):
//   - a product's website (https) or an X @handle (@name → the profile https://x.com/name);
//   - no chat or invite link — Telegram, WhatsApp, Discord, Messenger, Signal and the like;
//   - no adult content, no gambling (betting, casinos, poker);
//   - what follows a "?" is taken off (affiliate, referral and tracking addresses do not work), and so is a "#" that
//     carries parameters;
//   - no link shortener: one that is given is replaced by the address it leads to — which follows these same rules.
// Everything here goes by the NAME of the site (its host, a few paths): nothing is fetched, nothing takes time, and
// the same answer comes on both hosts. The one thing that needs the web — where a shortener leads — is found by the
// host before the place is saved (peek.js: linkFound — on Cloudflare by the Worker, never by the notebook) and handed
// over as `found`. A name is a blunt tool: a site that slips through is taken down by the administrator when it is
// seen (the back office shows every link), and a site refused by mistake is put in by the administrator by hand,
// who is not held to these lists (`bans: false`) — only to the form of a link.

/** A web address someone gave: https, nobody's name or password in it; '' otherwise. */
export function cleanUrl(text) {
  try {
    const u = new URL(String(text ?? '').trim());
    return u.protocol === 'https:' && !u.username && !u.password && u.hostname.includes('.') && u.href.length <= 200 ? u.href : '';
  } catch { return ''; }
}

/** The host of a link, in small letters, "www." aside ('' when it is no link). */
export const linkHost = (url) => { try { return new URL(url).hostname.toLowerCase().replace(/\.+$/, '').replace(/^www\./, ''); } catch { return ''; } };
const under = (host, list) => list.some((d) => host === d || host.endsWith(`.${d}`));

// ---- link shorteners: their links say nothing of where they lead
export const SHORTENERS = ['bit.ly', 'bitly.com', 'j.mp', 't.co', 'tinyurl.com', 'tiny.cc', 'tiny.one', 'goo.gl', 'goo.su', 'ow.ly', 'is.gd', 'v.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly',
  'shorturl.at', 'shorturl.asia', 'lnkd.in', 'rb.gy', 's.id', 't.ly', 'bl.ink', 'short.io', 'shorte.st', 'adf.ly', 'trib.al', 'dlvr.it', 'soo.gd', 'urlz.fr', 'clck.ru', 'x.gd', 'u.to', 'kutt.it',
  'cli.re', 'zpr.io', 'snip.ly', 't2m.io', 'tr.im', 'bit.do', 'mcaf.ee', 'hubs.ly', 'spr.ly', 'ift.tt', 'lnk.to', 'smarturl.it', 'amzn.to', 'amzn.eu', 'a.co', 'fb.me', 'qr.ae', 'surl.li', 'shorter.me', 'linklyhq.com'];
/** Is this the link of a shortener? */
export const isShortener = (url) => { const h = linkHost(url); return !!h && under(h, SHORTENERS); };

// ---- chats and invites: the fair lists products and profiles, not group chats
const CHAT = ['t.me', 'telegram.me', 'telegram.dog', 'telegram.org', 'wa.me', 'whatsapp.com', 'discord.gg', 'discord.com', 'discordapp.com', 'discord.me', 'discord.io', 'dsc.gg', 'invite.gg',
  'm.me', 'messenger.com', 'signal.group', 'signal.me', 'line.me', 'lin.ee', 'wechat.com', 'weixin.qq.com', 'viber.com', 'vb.me', 'open.kakao.com', 'join.skype.com', 'join.slack.com', 'matrix.to',
  'zalo.me', 'groupme.com', 'chat.google.com', 'teams.live.com', 'icq.im', 'threema.id', 'guilded.gg', 'rvlt.gg', 'kik.me', 'imo.im'];
// (an invitation to a workspace or a server, on a site that is otherwise a product's)
const INVITE_PATH = /^\/(join|invite|joinchat|addstickers|shared_invite)\b/i;

// ---- adult content
const ADULT = ['pornhub.com', 'pornhubpremium.com', 'xvideos.com', 'xnxx.com', 'xhamster.com', 'xhamsterlive.com', 'redtube.com', 'youporn.com', 'tube8.com', 'spankbang.com', 'eporner.com', 'beeg.com',
  'txxx.com', 'hclips.com', 'porntrex.com', 'youjizz.com', 'tnaflix.com', '4tube.com', 'motherless.com', 'erome.com', 'onlyfans.com', 'fansly.com', 'fanvue.com', 'loyalfans.com', 'justfor.fans',
  'admireme.vip', 'mym.fans', 'manyvids.com', 'clips4sale.com', 'chaturbate.com', 'stripchat.com', 'bongacams.com', 'cam4.com', 'livejasmin.com', 'myfreecams.com', 'camsoda.com', 'jerkmate.com',
  'brazzers.com', 'bangbros.com', 'realitykings.com', 'naughtyamerica.com', 'adultfriendfinder.com', 'ashleymadison.com', 'fetlife.com', 'nhentai.net', 'e-hentai.org', 'hanime.tv', 'rule34.xxx',
  'literotica.com', 'f95zone.to', 'fapello.com', 'coomer.su', 'coomer.party', 'sex.com', 'nutaku.net', 'iwara.tv', 'slushy.com', 'lovense.com', 'adam-eve.com'];
const ADULT_TLD = /\.(xxx|porn|sex|adult|sexy)$/;
const ADULT_WORD = /porn|hentai|xxx|nsfw|onlyfans|camgirl|camgirls|escort|nudes?(?![a-z])|blowjob|milf|fetish|erotic|erotik|sexy|sexcam|sexchat|sextube|sexshop|sextoy|sexdoll|sexvideo|sexdate|sexmeet|livesex|freesex|hotsex|phonesex|cybersex|hookup/;
// (what a word may begin with that holds one of those without being one — a town, a county, a tool —: it is taken off
// the word before the word is read)
const NOT_ADULT = /^(pornichet|pornic|essex|sussex|middlesex|wessex|unisex|sextant|sexton|sextet|nudge|nudibranch|escorted|escorial)/;
const adultWord = (w) => { const rest = w.replace(NOT_ADULT, ''); return rest === 'sex' || ADULT_WORD.test(rest); };

// ---- gambling: betting, casinos, poker
const GAMBLING = ['bet365.com', 'betway.com', '1xbet.com', 'stake.com', 'stake.us', 'draftkings.com', 'fanduel.com', 'pokerstars.com', 'pokerstars.fr', 'pokerstars.eu', 'pokerstars.net', '888.com',
  '888casino.com', '888poker.com', '888sport.com', 'williamhill.com', 'bwin.com', 'bwin.fr', 'unibet.com', 'unibet.fr', 'betfair.com', 'ladbrokes.com', 'paddypower.com', 'betano.com', 'winamax.fr',
  'pmu.fr', 'fdj.fr', 'betclic.com', 'betclic.fr', 'zebet.fr', 'netbet.com', 'netbet.fr', 'roobet.com', 'bc.game', 'rollbit.com', 'bovada.lv', 'betmgm.com', 'caesars.com', 'pointsbet.com', '22bet.com',
  'melbet.com', 'parimatch.com', 'leovegas.com', 'casumo.com', 'mrgreen.com', 'betsson.com', 'skybet.com', 'coral.co.uk', 'betfred.com', 'partypoker.com', 'ggpoker.com', 'cloudbet.com', 'duelbits.com',
  'csgoempire.com', 'gamdom.com', 'shuffle.com', 'bitstarz.com', '1win.pro', '1win.com', 'mostbet.com', 'pinnacle.com', 'sportsbet.com.au', 'tab.com.au', 'lottoland.com', 'jackpotcity.com',
  'betonline.ag', 'mybookie.ag', 'tipico.com', 'tipico.de', 'bet-at-home.com', 'interwetten.com', 'sportingbet.com', 'betvictor.com', 'virginbet.com', 'hardrock.bet', 'fanatics.bet', 'prizepicks.com',
  'underdogfantasy.com', 'chumbacasino.com', 'luckylandslots.com', 'wow-vegas.com', 'polymarket.com', 'kalshi.com'];
const GAMBLING_TLD = /\.(casino|bet|poker|bingo|lotto)$/;
const GAMBLING_WORD = /casino|poker|sportsbook|gambl|betting|jackpot|roulette|blackjack|bookmaker|freespins|slotmachine|parissportif|parisportif|lottery/;
// (a name that begins with "bet" and a figure — bet365 —, holds "1xbet" or the like, or ends in "bet" or "bets")
const BET_WORD = /^bet\d|\dx?bets?$|bets?$/;
const NOT_BET = /^(alphabets?|sherbets?|tibet|gibbets?|barbets?|abets?|quodlibets?)$/;

/** The words of a host, one by one: "sex-cams.example.com" → sex, cams, example (its last label, the TLD, aside). */
const wordsOf = (host) => host.split('.').slice(0, -1).flatMap((label) => label.split('-')).filter(Boolean);

/**
 * Why a link may not be a sponsor's, by its name alone: 'chat', 'adult', 'gambling' — or '' when nothing is against it.
 * (A shortener is told apart by isShortener: it is not refused, it is replaced.)
 */
export function banOf(url) {
  const host = linkHost(url);
  if (!host) return '';
  let path = '/';
  try { path = new URL(url).pathname; } catch { /* no path */ }
  if (under(host, CHAT) || (INVITE_PATH.test(path) && /(^|\.)(slack\.com|skype\.com|telegram\.org|kakao\.com|teams\.microsoft\.com)$/.test(host))) return 'chat';
  const words = wordsOf(host), whole = words.join('');
  if (under(host, ADULT) || ADULT_TLD.test(host) || words.some(adultWord) || adultWord(whole)) return 'adult';
  if (under(host, GAMBLING) || GAMBLING_TLD.test(host) || words.some((w) => GAMBLING_WORD.test(w) || (BET_WORD.test(w) && !NOT_BET.test(w))) || GAMBLING_WORD.test(whole)) return 'gambling';
  return '';
}

/** What a refusal says (the form shows it as it is). */
export const LINK_SAYS = {
  form: 'The link must be the address of your site (https://…) or your X @handle.',
  chat: 'Chat and invite links are not allowed (Telegram, WhatsApp, Discord, Messenger, Signal…): give the address of your product\'s site, or your X @handle. The rules for sponsors: /rules',
  adult: 'Links to adult content are not allowed at the fair. The rules for sponsors: /rules',
  gambling: 'Links to betting, casino or poker sites are not allowed at the fair. The rules for sponsors: /rules',
  shortener: 'Link shorteners are not allowed, and this one could not be followed: give the address it leads to. The rules for sponsors: /rules',
};

const HANDLE = /^@?([A-Za-z0-9_]{1,15})$/;
/** The profile of an X handle: "@AtomicOasis" → https://x.com/AtomicOasis ('' when it is no handle). */
export const xProfile = (text) => { const m = /^@([A-Za-z0-9_]{1,15})$/.exec(String(text ?? '').trim()); return m ? `https://x.com/${m[1]}` : ''; };

/**
 * A link as it is kept: an X @handle is its profile; an address is https, its "?…" taken off, and its "#…" too when
 * that carries parameters (an anchor stays); a profile on X or Twitter is https://x.com/name and nothing more. '' for
 * what is no link at all.
 */
export function tidyLink(text) {
  const typed = String(text ?? '').trim();
  const profile = xProfile(typed);
  if (profile) return profile;
  const url = cleanUrl(typed);
  if (!url) return '';
  const u = new URL(url), host = linkHost(url);
  u.search = '';
  if (/[=&]/.test(u.hash)) u.hash = '';
  if (host === 'x.com' || host === 'twitter.com' || host === 'mobile.twitter.com') {
    // (a profile: its name, nothing after it — a post, a search, an intent are not a profile)
    const m = /^\/@?([A-Za-z0-9_]{1,15})\/?$/.exec(u.pathname);
    if (m && !/^(home|explore|search|i|intent|share|hashtag|settings|messages|notifications|login|signup|compose)$/i.test(m[1])) return `https://x.com/${m[1]}`;
  }
  return u.href.length <= 200 ? u.href : '';
}
export { HANDLE };

/**
 * The link of a sponsor's place, from what was typed: → { url } (the link to keep: '' for none) or { error } (what to
 * tell them). `found`: where the host found a shortener to lead — { from: what was typed, to: the address in the end,
 * '' when it could not be followed } —, or nothing. `bans: false`: the administrator's own word — the form of a link
 * is still asked, the lists are not.
 */
export function linkOf(text, found = null, { bans = true } = {}) {
  const typed = String(text ?? '').trim();
  if (!typed) return { url: '' };
  let url = tidyLink(typed);
  if (!url) return { error: LINK_SAYS.form };
  if (isShortener(url)) {
    // (replaced by where it leads — when the host could follow it, and it leads to something that is no shortener)
    const to = found && typeof found.to === 'string' && String(found.from ?? '').trim() === typed ? tidyLink(found.to) : '';
    if (!to || isShortener(to)) return { error: LINK_SAYS.shortener };
    url = to;
  }
  const ban = bans ? banOf(url) : '';
  return ban ? { error: LINK_SAYS[ban] } : { url };
}
