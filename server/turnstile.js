// The check that a visitor is a person, not a program: Cloudflare's Turnstile. Making an account and having the
// fair mail an address without a payment (accounts.js: create, join, mailcode, invite) are what a script would do
// a thousand times over — a page of strangers' addresses, each sent a message in the fair's name. Where the host
// has the two keys of a Turnstile widget, the card of the account shows Cloudflare's small box (src/ui/RobotCheck.js:
// most visitors only see it tick itself, a few are asked to tick it); the box hands the page a token, the page sends
// it with what it asks, and the server asks Cloudflare whether that token is good — for this site, for this very
// action, and once: Cloudflare spends a token the first time it is asked about it. All of that before anything is
// looked up, hashed or mailed.
//
// It is switched on by two keys of one widget (Cloudflare dashboard → Turnstile → Add widget): TURNSTILE_SITE_KEY,
// which is public (/api/status hands it to the page), and TURNSTILE_SECRET. Without both, nothing of this exists:
// nothing is asked of Cloudflare, the page loads nothing of it — the Node server and the tests as they always were.
//
// When Cloudflare cannot be asked (no answer within ten seconds, or Cloudflare itself in trouble), the request goes
// through, and the log says so: a check that cannot be made must not shut everybody out.

const VERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** What the host was given: { site, secret, verify } — or null: there is no check. (TURNSTILE_VERIFY: the tests' stand-in for Cloudflare.) */
export function turnstileConfig(env = {}) {
  const site = String(env.TURNSTILE_SITE_KEY || '').trim(), secret = String(env.TURNSTILE_SECRET || '').trim();
  return site && secret ? { site, secret, verify: String(env.TURNSTILE_VERIFY || VERIFY) } : null;
}

const hostOf = (site) => { try { return new URL(site).hostname.toLowerCase(); } catch { return ''; } };

/**
 * Is the token the widget gave the page good for this request? Resolves to '' when it is — or when Cloudflare could
 * not be asked —, else to why not: 'missing', 'hostname', 'action', or Cloudflare's own word for it
 * ('invalid-input-response', 'timeout-or-duplicate' — spent already, or older than five minutes —,
 * 'invalid-input-secret'…). `site`: the address the request came to; `ip`: where it came from (Cloudflare weighs it).
 */
export async function checkToken(cfg, token, { site = '', ip = '', action = '' } = {}) {
  if (typeof token !== 'string' || !token || token.length > 2048) return 'missing';
  let said = null, status = 0;
  try {
    const form = new URLSearchParams({ secret: cfg.secret, response: token });
    if (ip) form.set('remoteip', ip);
    const res = await fetch(cfg.verify, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: form.toString(), signal: AbortSignal.timeout(10_000) });
    status = res.status;
    said = res.status < 500 ? await res.json().catch(() => null) : null;
  } catch (err) {
    console.error('[turnstile] Cloudflare cannot be reached — let through:', String(err?.message || err).slice(0, 160));
    return '';
  }
  const codes = Array.isArray(said?.['error-codes']) ? said['error-codes'].map(String) : [];
  if (!said || codes.includes('internal-error')) { console.error(`[turnstile] Cloudflare could not check the token (${status}${codes.length ? ` ${codes.join(' ')}` : ''}) — let through`); return ''; }
  if (said.success !== true) {
    // (the secret of the host is not the one of the widget: every request is refused until it is put right — said in the log)
    if (codes.some((c) => c.includes('secret'))) console.error(`[turnstile] Cloudflare does not take the secret (${codes.join(' ')}): TURNSTILE_SECRET must be the Secret Key of the widget whose Site Key is TURNSTILE_SITE_KEY`);
    return codes[0] || 'refused';
  }
  // (a token made on another site — one that shows a widget with the same key — or for another action is no good here)
  const host = hostOf(site);
  if (host && String(said.hostname || '').toLowerCase() !== host) return 'hostname';
  if (action && said.action !== action) return 'action';
  return '';
}

/** What the card of the account says to a request refused for that reason (checkToken). */
export function robotSays(why) {
  if (why === 'missing') return 'First the check that you are not a robot: wait for its tick above (or tick it), then try again.';
  if (/secret/.test(why)) return 'The check that you are not a robot is not set up right on this server: nothing was done. Try again later.';
  return 'The check that you are not a robot did not pass, or ran out of time: it starts again above — try once more in a moment.';
}
