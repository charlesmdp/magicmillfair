// Checks of the rules of a sponsor's link (server/links.js, as the page /rules says them), without a browser and
// without the web: what a link is (a site, an X @handle), what is taken off it (what follows a "?"), what is refused by
// its name — chats and invites, adult content, gambling — and what is not (the names that only look like it), a
// shortener replaced by where it leads — "the web" is a handful of stand-in sites handed in place of fetch —, and the
// shop's own word on it all (the holder is held to the lists, the administrator to the form of a link only).
// usage: node tools/links-test.mjs
import { check, done } from './lib/check.mjs';
import { linkOf, banOf, tidyLink, isShortener, xProfile, cleanUrl, LINK_SAYS } from '../server/links.js';
import { whereTo, needsLink, linkFound } from '../server/peek.js';
import { shopRoute } from '../server/shop.js';
import { Limiter } from '../server/api.js';
import { siteWords } from '../src/app/thanks.js';

// ---- the form of a link
{
  const t = (text) => tidyLink(text);
  check('a link is the address of a site, https — or an X @handle, which is its profile; anything else is none',
    t('https://acme.com') === 'https://acme.com/' && t('  https://www.acme.com/pricing  ') === 'https://www.acme.com/pricing' && t('@AtomicOasis') === 'https://x.com/AtomicOasis' && xProfile('@a_b_1') === 'https://x.com/a_b_1'
    && t('http://acme.com') === '' && t('acme.com') === '' && t('ftp://acme.com') === '' && t('javascript:alert(1)') === '' && t('https://user:pw@acme.com') === '' && t('https://localhost') === '' && t('@way_too_long_handle_name') === '' && t('@') === '' && t('@bad-handle') === '' && t('') === ''
    && t(`https://acme.com/${'a'.repeat(200)}`) === '' && cleanUrl('https://acme.com/?a=1') === 'https://acme.com/?a=1',
    [t('https://acme.com'), t('@AtomicOasis'), t('http://acme.com'), t('@way_too_long_handle_name')]);
  check('what follows a "?" is taken off — affiliate, referral and tracking addresses do not work —, and a "#" that carries parameters with it; an anchor stays',
    t('https://acme.com/?utm_source=x&ref=abc') === 'https://acme.com/' && t('https://acme.com/landing?aff=42#top') === 'https://acme.com/landing#top' && t('https://acme.com/#ref=abc') === 'https://acme.com/' && t('https://acme.com/p#a_aid=7&x=1') === 'https://acme.com/p'
    && t('https://acme.com/docs#install') === 'https://acme.com/docs#install' && t('https://apps.example.com/app/id123?mt=8') === 'https://apps.example.com/app/id123',
    [t('https://acme.com/?utm_source=x&ref=abc'), t('https://acme.com/landing?aff=42#top'), t('https://acme.com/#ref=abc')]);
  check('a profile on X or on Twitter is https://x.com/name and nothing more; a post or a search there is kept as the address it is',
    t('https://twitter.com/AtomicOasis?s=20') === 'https://x.com/AtomicOasis' && t('https://x.com/AtomicOasis/') === 'https://x.com/AtomicOasis' && t('https://www.x.com/@AtomicOasis') === 'https://x.com/AtomicOasis' && t('https://mobile.twitter.com/atomicoasis') === 'https://x.com/atomicoasis'
    && t('https://x.com/user/status/123?s=1') === 'https://x.com/user/status/123' && t('https://x.com/search?q=fair') === 'https://x.com/search' && t('https://x.com/home') === 'https://x.com/home',
    [t('https://twitter.com/AtomicOasis?s=20'), t('https://x.com/user/status/123?s=1')]);
  check('what the game writes of a link: the site, or the @handle of a profile on X',
    siteWords('https://www.acme.com/pricing?x=1') === 'acme.com' && siteWords('https://x.com/AtomicOasis') === '@AtomicOasis' && siteWords('https://twitter.com/atomicoasis/') === '@atomicoasis' && siteWords('https://x.com/user/status/1') === 'x.com' && siteWords('') === '',
    [siteWords('https://x.com/AtomicOasis'), siteWords('https://x.com/user/status/1')]);
}

// ---- what is refused by its name, and what only looks like it
{
  const all = (urls, why) => urls.filter((u) => banOf(u) !== why);
  const chats = all(['https://t.me/joinchat/abc', 'https://telegram.me/acme', 'https://discord.gg/abc', 'https://discord.com/invite/abc', 'https://chat.whatsapp.com/xyz', 'https://wa.me/123', 'https://api.whatsapp.com/send?phone=1', 'https://m.me/acme', 'https://www.messenger.com/t/acme',
    'https://signal.group/#abc', 'https://signal.me/#p/1', 'https://line.me/R/ti/p/x', 'https://invite.viber.com/?g2=x', 'https://open.kakao.com/o/x', 'https://join.skype.com/abc', 'https://join.slack.com/t/acme/shared_invite/x', 'https://acme.slack.com/join/shared_invite/zt-1', 'https://matrix.to/#/room', 'https://zalo.me/g/x', 'https://guilded.gg/acme'], 'chat');
  const adult = all(['https://pornhub.com', 'https://www.onlyfans.com/someone', 'https://fr.xhamster.com/x', 'https://chaturbate.com/a', 'https://bestporn.site', 'https://free-sex-cams.com', 'https://hentaiworld.tv', 'https://acme.xxx', 'https://shop.acme.porn', 'https://sexy-girls.net', 'https://escort-paris.fr',
    'https://nsfwart.com', 'https://livesexshow.tv', 'https://sex.shop.fr', 'https://sussexporn.com', 'https://middlesex-escort.com', 'https://fansly.com/x', 'https://my-erotic-stories.org'], 'adult');
  const bets = all(['https://bet365.com', 'https://www.stake.com/?c=ref', 'https://casino-royal.com', 'https://mycasino.io', 'https://pokerstars.fr', 'https://super-betting-tips.com', 'https://1xbet.com', 'https://megabet.io', 'https://bet9ja.com', 'https://lucky.casino', 'https://acme.bet', 'https://winamax.fr',
    'https://jackpotjoy.com', 'https://roulette-pro.com', 'https://draftkings.com/x', 'https://sportsbook.acme.com', 'https://online-gambling-guide.net', 'https://parissportif-gagnant.fr', 'https://polymarket.com/event/x', 'https://bestbets.co.uk'], 'gambling');
  const fine = ['https://acme.com', 'https://orka.chat', 'https://essex.ac.uk', 'https://sussex-tools.com', 'https://middlesexcounty.gov', 'https://wessexwater.co.uk', 'https://unisex-fashion.com', 'https://sextant.io', 'https://pornic.fr', 'https://pornichet.fr', 'https://popcorn.app', 'https://nudge.ai',
    'https://escortedtours.com', 'https://alphabet.xyz', 'https://tibet-travel.com', 'https://sherbet.studio', 'https://better.com', 'https://betterhelp.com', 'https://abetterplace.org', 'https://diabetes.org', 'https://slack.com', 'https://slack.com/intl/en-gb', 'https://telegraph.co.uk', 'https://discourse.org',
    'https://signal.org', 'https://bingoplus.dev', 'https://youtu.be/abc', 'https://linktr.ee/acme', 'https://github.com/acme/app', 'https://analytics.dev', 'https://x.com/AtomicOasis', 'https://essexescalators.co.uk'].filter((u) => banOf(u) !== '');
  check('refused by their name: chat and invite links (Telegram, WhatsApp, Discord, Messenger, Signal and the like — an invitation to a workspace too), adult content, gambling (betting, casinos, poker)',
    !chats.length && !adult.length && !bets.length, { chats, adult, bets });
  check('…and not what only looks like it: a county, a town, a tool, a word that ends in "bet" — nor a product\'s own site that is also a messenger\'s (slack.com, signal.org, orka.chat)', !fine.length, fine);
  check('each refusal says why, and where the rules are', /chat and invite links are not allowed/i.test(LINK_SAYS.chat) && /adult content/.test(LINK_SAYS.adult) && /betting, casino or poker/.test(LINK_SAYS.gambling) && /shorteners are not allowed/.test(LINK_SAYS.shortener) && /https:\/\//.test(LINK_SAYS.form) && /@handle/.test(LINK_SAYS.form)
    && [LINK_SAYS.chat, LINK_SAYS.adult, LINK_SAYS.gambling, LINK_SAYS.shortener].every((s) => /\/rules$/.test(s)), LINK_SAYS);
}

// ---- the link of a place, from what was typed
{
  const a = linkOf('https://acme.com/?ref=1'), handle = linkOf('@AtomicOasis'), none = linkOf(''), spaces = linkOf('   '), bad = linkOf('acme.com'), chat = linkOf('https://t.me/acme'), adult = linkOf('https://pornhub.com/x'), bet = linkOf('https://bet365.com');
  const admin = linkOf('https://casino-royal.com/?aff=1', null, { bans: false }), adminBad = linkOf('not a link', null, { bans: false });
  check('the link of a place: kept in its form, its "?" off; none is none; no link at all, a chat, adult content and gambling are refused, each with its words — the administrator\'s own word is held to the form of a link only',
    a.url === 'https://acme.com/' && handle.url === 'https://x.com/AtomicOasis' && none.url === '' && spaces.url === '' && bad.error === LINK_SAYS.form && chat.error === LINK_SAYS.chat && adult.error === LINK_SAYS.adult && bet.error === LINK_SAYS.gambling
    && admin.url === 'https://casino-royal.com/' && adminBad.error === LINK_SAYS.form, { a, handle, none, bad, chat, adult, bet, admin, adminBad });
}

// ---- a shortener: replaced by where it leads
{
  const sites = new Map(), asked = [];
  const web = async (url, init = {}) => { asked.push({ url, init }); const u = new URL(url), page = sites.get(`${u.origin}${u.pathname}`); return page ? page(u, init) : new Response('not found', { status: 404 }); };
  const sends = (to, status = 301) => () => new Response(null, { status, headers: { location: to } });
  const page = () => new Response('<title>Acme</title>', { headers: { 'content-type': 'text/html' } });
  sites.set('https://bit.ly/acme', sends('https://acme.com/landing?utm_source=bitly&ref=42'));
  sites.set('https://acme.com/landing', page);
  sites.set('https://tinyurl.com/chat', sends('https://t.me/joinchat/abc'));
  sites.set('https://bit.ly/two', sends('https://tinyurl.com/again', 302));
  sites.set('https://tinyurl.com/again', sends('/final?x=1', 307)); // (a relative address)
  sites.set('https://tinyurl.com/final', sends('https://example.org/shop'));
  sites.set('https://example.org/shop', () => new Response('forbidden to robots', { status: 403 })); // (it does lead there, whatever the site answers a robot)
  sites.set('https://bit.ly/loop', sends('https://bit.ly/loop'));
  sites.set('https://bit.ly/inside', sends('https://192.168.1.1/admin'));
  sites.set('https://bit.ly/local', sends('https://localhost/x'));
  sites.set('https://bit.ly/plain', sends('http://acme.com/'));
  sites.set('https://bit.ly/short', sends('https://is.gd/x'));
  sites.set('https://is.gd/x', page); // (a shortener that shows a page of its own: nowhere else to go)
  sites.set('https://bit.ly/slow', () => new Promise((resolve) => setTimeout(() => resolve(sends('https://acme.com/')()), 400)));
  const to = async (url, opts = {}) => { const u = await whereTo(url, { fetcher: web, ...opts }); return u ? u.href : null; };
  const first = await to('https://bit.ly/acme'), sent = asked[0];
  const chain = await to('https://bit.ly/two'), loop = await to('https://bit.ly/loop'), inside = await to('https://bit.ly/inside'), local = await to('https://bit.ly/local'), plain = await to('https://bit.ly/plain'), nothing = await to('https://bit.ly/unknown'), page0 = await to('https://acme.com/landing');
  const t0 = Date.now(), slow = await to('https://bit.ly/slow', { timeout: 120 }), took = Date.now() - t0, notPublic = await to('https://localhost/x'), notHttps = await to('http://bit.ly/acme');
  check('where a shortener leads: followed by hand, a relative address too, to the end of the chain — whatever the last site answers a robot —; nothing of anybody goes with the request',
    first === 'https://acme.com/landing?utm_source=bitly&ref=42' && chain === 'https://example.org/shop' && sent.init.redirect === 'manual' && sent.init.method === 'GET' && !('cookie' in (sent.init.headers || {})) && !/atomic|oasis|fair/i.test(JSON.stringify(sent.init.headers)),
    { first, chain, headers: sent.init.headers });
  check('…never further than five times, never somewhere the server may not go (a private address, a name of no public web, plain http), nowhere when the link leads nowhere else — and not for long',
    loop === null && inside === null && local === null && plain === null && nothing === null && page0 === null && slow === null && took < 1500 && notPublic === null && notHttps === null,
    { loop, inside, local, plain, nothing, page0, slow, took, notPublic, notHttps });
  const body = (url) => ({ slot: 'gondola:1', device: 'x', title: 'Acme', url });
  const found = await linkFound(body('https://bit.ly/acme'), web), foundSet = await linkFound({ slot: 'gondola:1', set: { title: 'Acme', url: ' https://tinyurl.com/chat ' } }, web), lost = await linkFound(body('https://bit.ly/unknown'), web);
  check('saving a place needs the web only when its link is a shortener\'s — POST /api/sponsor, POST /api/sponsors { set } —; the host then hands the shop what was typed and where it leads ("" when it could not be followed)',
    needsLink('/api/sponsor', 'POST', body('https://bit.ly/acme')) && needsLink('/api/sponsors', 'POST', { set: { url: 'https://tinyurl.com/x' } }) && !needsLink('/api/sponsor', 'POST', body('https://acme.com')) && !needsLink('/api/sponsor', 'POST', body('')) && !needsLink('/api/sponsor', 'GET', body('https://bit.ly/acme'))
    && !needsLink('/api/shop', 'POST', body('https://bit.ly/acme')) && !needsLink('/api/sponsor', 'POST', null) && isShortener('https://www.bit.ly/x') && !isShortener('https://bitly.example.com/x')
    && found.from === 'https://bit.ly/acme' && found.to === 'https://acme.com/landing?utm_source=bitly&ref=42' && foundSet.from === 'https://tinyurl.com/chat' && foundSet.to === 'https://t.me/joinchat/abc' && lost.to === '',
    { found, foundSet, lost });
  const replaced = linkOf('https://bit.ly/acme', found), toChat = linkOf('https://tinyurl.com/chat', foundSet), unfollowed = linkOf('https://bit.ly/unknown', lost), alone = linkOf('https://bit.ly/acme'), other = linkOf('https://bit.ly/acme', { from: 'https://bit.ly/OTHER', to: 'https://acme.com/' });
  const again = linkOf('https://bit.ly/short', { from: 'https://bit.ly/short', to: 'https://is.gd/x' }), adminToChat = linkOf('https://tinyurl.com/chat', foundSet, { bans: false });
  check('a shortener is replaced by where it leads — its "?" off, and held to the same rules: one that leads to a chat is refused —; one that could not be followed, that the host did not follow, that was followed for another link, or that leads to another shortener is refused, with words that say so',
    replaced.url === 'https://acme.com/landing' && toChat.error === LINK_SAYS.chat && unfollowed.error === LINK_SAYS.shortener && alone.error === LINK_SAYS.shortener && other.error === LINK_SAYS.shortener && again.error === LINK_SAYS.shortener && adminToChat.url === 'https://t.me/joinchat/abc',
    { replaced, toChat, unfollowed, alone, other, again, adminToChat });
}

// ---- the shop's own word: the holder of a place is held to the lists, the administrator to the form of a link
{
  const store = new Map([['slots', { 'gondola:1': { by: 'dev-holder-0123456789ab', sub: null, at: 1, logo: 0, state: 'paid' } }]]);
  const ctx = { store: { get: async (k) => store.get(k), put: async (k, v) => { store.set(k, v); }, delete: async (k) => { store.delete(k); } }, now: () => 1_800_000_000_000, limiter: new Limiter(), later: (p) => p };
  const post = async (path, body, more = {}) => { const out = await shopRoute({ method: 'POST', path, query: new URLSearchParams(), body, client: '127.0.0.9', site: 'https://fair.example', ...more }, ctx); return { status: out?.status, error: out?.body?.error || '', url: store.get('slots')['gondola:1']?.url }; };
  const mine = (url) => ({ slot: 'gondola:1', device: 'dev-holder-0123456789ab', title: 'Acme', subtitle: 'Rockets', url });
  const ok = await post('/api/sponsor', mine('https://acme.com/?ref=7')), handle = await post('/api/sponsor', mine('@AcmeRockets')), chat = await post('/api/sponsor', mine('https://discord.gg/acme')), adult = await post('/api/sponsor', mine('https://onlyfans.com/acme'));
  const bet = await post('/api/sponsor', mine('https://acme-casino.com')), bad = await post('/api/sponsor', mine('acme.com')), short = await post('/api/sponsor', mine('https://bit.ly/acme'));
  const followed = await post('/api/sponsor', mine('https://bit.ly/acme'), { link: { from: 'https://bit.ly/acme', to: 'https://acme.com/landing?utm=1' } }), none = await post('/api/sponsor', mine(''));
  const set = (url) => ({ slot: 'gondola:1', set: { title: 'Acme', subtitle: '', url } });
  const adminBet = await post('/api/sponsors', set('https://acme-casino.com/?aff=1'), { admin: true }), adminBad = await post('/api/sponsors', set('acme.com'), { admin: true }), adminHandle = await post('/api/sponsors', set('@Acme'), { admin: true });
  const adminShort = await post('/api/sponsors', set('https://bit.ly/acme'), { admin: true }), adminAsHolder = await post('/api/sponsor', mine('https://acme-casino.com'), { admin: true });
  check('the shop, saving a place: the link is kept in its form (a "?" off, an @handle as its profile on X, none as none); a chat, adult content, gambling, no link at all and a shortener nobody followed are refused, and what the place showed stays; a shortener the host followed is replaced by where it leads',
    ok.status === 200 && ok.url === 'https://acme.com/' && handle.status === 200 && handle.url === 'https://x.com/AcmeRockets' && chat.status === 400 && chat.error === LINK_SAYS.chat && chat.url === 'https://x.com/AcmeRockets' && adult.status === 400 && adult.error === LINK_SAYS.adult
    && bet.status === 400 && bet.error === LINK_SAYS.gambling && bad.status === 400 && bad.error === LINK_SAYS.form && short.status === 400 && short.error === LINK_SAYS.shortener && followed.status === 200 && followed.url === 'https://acme.com/landing' && none.status === 200 && none.url === '',
    { ok, handle, chat, adult, bet, bad, short, followed, none });
  check('…the administrator\'s word is held to the form of a link only: what the lists refuse is kept (a "?" still off), an @handle is its profile, what is no link is refused, and so is a shortener nobody followed',
    adminBet.status === 200 && adminBet.url === 'https://acme-casino.com/' && adminBad.status === 400 && adminBad.error === LINK_SAYS.form && adminHandle.status === 200 && adminHandle.url === 'https://x.com/Acme' && adminShort.status === 400 && adminShort.error === LINK_SAYS.shortener
    && adminAsHolder.status === 200 && adminAsHolder.url === 'https://acme-casino.com/',
    { adminBet, adminBad, adminHandle, adminShort, adminAsHolder });
}

done();
