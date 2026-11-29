// The check that a visitor is a person, on the card of the account (ui/AccountView.js): Cloudflare's Turnstile, where
// the server has it (its site key comes with /api/status; server/turnstile.js). Cloudflare's script is fetched the
// first time the card opens — never with the page, never where the check is off. Its box is Cloudflare's own, laid in
// the card on the faces that make an account or mail an address: most visitors only see it tick itself, a few are
// asked to tick it. It hands over a token, good for one request: the box starts again after a refusal, and is taken
// away after a yes and when the card closes (it would otherwise go on renewing its token, every five minutes, for nobody).
// (The page of the game sends no Content-Security-Policy — public/_headers, index.html. Should it ever, it must let
// https://challenges.cloudflare.com in, as a script and as a frame.)
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading = null;
/** Cloudflare's script, fetched once: resolves to its `turnstile` — or null when it cannot be had (blocked, offline). */
function load() {
  loading ||= new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => resolve(window.turnstile || null);
    s.onerror = () => { s.remove(); loading = null; resolve(null); }; // (asked again the next time the card opens)
    document.head.append(s);
  });
  return loading;
}

export class RobotCheck {
  /** @param box where the widget goes, in the card */
  constructor(box) {
    this.box = box;
    this.key = ''; // the site key: '' where there is no check
    this.want = ''; // the action of the widget being made (Cloudflare's script may still be on its way)
    this.action = ''; // what the widget on show is for ('create', 'join', 'mailcode', 'invite'), '' when there is none
    this.id = null; // …and its number, for Cloudflare's script
    this.token = '';
    this.waits = []; // (who waits for a token)
    this.broken = false; // the script could not be had
    box.hidden = true;
  }

  get on() { return !!this.key; }

  /** The card opens: the site key (or ''), and Cloudflare's script is fetched if it was not yet — nothing is shown. */
  prepare(key) { this.key = key || ''; if (this.key) load(); }

  /** The widget for this action, in its box — or (action '') none. */
  async show(action) {
    if (!this.key || !action) { this.hide(); return; }
    if (this.id !== null && this.action === action) { this.box.hidden = false; return; }
    this.hide();
    this.want = action;
    this.box.hidden = false;
    const ts = await load();
    if (this.want !== action || this.id !== null) return; // (another face meanwhile)
    this.broken = !ts;
    if (!ts) { this.box.hidden = true; this._give(''); return; }
    // (its width: the whole width of the card where there is room — it is at least 300 pixels wide —, else the square one)
    const w = this.box.clientWidth;
    this.action = action;
    try {
      this.id = ts.render(this.box, {
        sitekey: this.key, action, theme: 'dark', language: 'en', 'response-field': false,
        size: w >= 300 ? 'flexible' : w >= 284 ? 'normal' : 'compact', // (300 wide: a little into the margin of the card)
        callback: (token) => { this.token = token; this._give(token); },
        'expired-callback': () => { this.token = ''; }, // (a new one follows by itself)
        'error-callback': () => { this.token = ''; }, // (it tries again by itself)
      }) ?? null;
    } catch { this.id = null; }
    if (this.id === null) { this.broken = true; this.action = ''; this.box.hidden = true; this._give(''); }
  }

  /** The card closes, or shows a face without the check: the widget goes. */
  hide() {
    this.want = '';
    if (this.id !== null) { try { window.turnstile?.remove(this.id); } catch { /* gone already */ } }
    this.id = null; this.action = ''; this.token = '';
    this.box.replaceChildren();
    this.box.hidden = true;
  }

  /**
   * The token for one request: at once when the widget has one, else as soon as it has (`ms` at the most) — '' when
   * none came. It is handed over once.
   */
  async take(ms = 6000) {
    if (!this.key) return '';
    let t = this.token;
    if (!t && !this.broken) {
      t = await new Promise((resolve) => {
        const done = (v) => { clearTimeout(timer); this.waits = this.waits.filter((w) => w !== done); resolve(v); };
        const timer = setTimeout(() => done(''), ms);
        this.waits.push(done);
      });
    }
    this.token = '';
    return t;
  }

  /** An answer came: the token was spent — the widget asks Cloudflare for another. */
  reset() {
    this.token = '';
    if (this.id !== null) { try { window.turnstile?.reset(this.id); } catch { /* gone */ } }
  }

  /** Why there is no token: what the card says. */
  get why() {
    return this.broken ? 'The check that you are not a robot cannot load: something in this browser stops challenges.cloudflare.com (a blocker?). Allow it, or try another browser.'
      : 'One moment: the check that you are not a robot is not done. Tick its box above if it asks you to, then try again.';
  }

  _give(token) { const w = this.waits; this.waits = []; for (const f of w) f(token); }
}
