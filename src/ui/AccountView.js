// The account, on a card of its own (Settings → Your account): signing in, making one, finding the way back in.
// It shows and it asks, nothing more: what is typed goes to the game (main.js), which talks to the server and
// answers with what went wrong, if anything — and the card says so where the eyes already are, under the
// field it is about. Where the server checks that who makes an account is a person, Cloudflare's box for it is
// on the faces that make an account or mail an address (ui/RobotCheck.js).
import { RobotCheck } from './RobotCheck.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

/** The same rule as the server's (server/accounts.js): 3 to 16 letters, digits, spaces, dashes or underscores. */
const NAME = /^[\p{L}\p{N}][\p{L}\p{N} _-]{1,14}[\p{L}\p{N}]$/u;
const MAIL = /^[^\s@]{1,64}@[^\s@]{1,80}\.[^\s@]{2,}$/;
/** How good a password is, 0 to 4: its length first, then what it is made of. */
const strength = (p) => (p.length < 8 ? 0 : 1 + (p.length >= 12 ? 1 : 0) + (/[a-z]/.test(p) && /[A-Z]/.test(p) || /\d/.test(p) && /[^\d\s]/.test(p) ? 1 : 0) + (/[^A-Za-z0-9]/.test(p) && p.length >= 10 ? 1 : 0));
const WORDS = ['Too short: 8 characters at least', 'It will do', 'Good', 'Strong', 'Very strong'];
const TEXT = {
  login: { tab: 'Sign in', go: 'Sign in', busy: 'Signing in…' },
  create: { tab: 'Create an account', go: 'Create my account', busy: 'Creating it…' },
  reset: { tab: '', go: 'Set the new password', busy: 'One moment…' },
  // (back from Google, the first time: only the name of the account is left to choose)
  name: { tab: '', go: 'Create my account', busy: 'Creating it…' },
  // ("How should we call you?" — a name and an address, no password yet: a link to choose one is mailed)
  join: { tab: '', go: 'Keep my name', busy: 'One moment…' },
  // (that link, opened: the password is chosen)
  setpw: { tab: '', go: 'Save my password', busy: 'Saving it…' },
  // (signed in to such an account, the link is mailed again — once the check that one is a person is done)
  invite: { tab: '', go: 'Send the link again', busy: 'Sending it…' },
};
/** The faces of the card that make an account or mail an address — where the server checks that one is a person, the action its token is for. */
const CHECKED = { create: 'create', join: 'join', invite: 'invite' };
/** What the head of the card says, and the small print under it, for each of its faces. */
const HEAD = {
  join: ['How should we call you?', 'A name of your own, kept for you — and what you earn stays yours, on every device.'],
  setpw: ['Choose your password', 'One thing was left: a password, to come back from any browser.'],
  invite: ['Your link, again', 'The link to choose your password goes to the e-mail of your account, and is good for a week.'],
};
const SMALL = {
  join: 'No password to make up now: we mail you a link to choose one. Nothing else comes — no newsletter, ever. Nobody has to make an account to play.',
  setpw: 'The password itself is never kept — only a print of it that cannot be read back.',
  name: 'Google signs you in: this account needs no password. Its name is reserved: only who is signed in to it can wear it in the oasis.',
  invite: 'The fair checks first that you are not a robot: it sends nothing to an address for a program. Nothing else comes — no newsletter, ever.',
};
const DEFAULT_HEAD = ['Your account', 'Keep what is yours, on every device you play from.'];
const DEFAULT_SMALL = 'A name and a password: nothing else is needed, and nobody has to make one to play. The name of an account is reserved: only who is signed in to it can wear it in the oasis. The password itself is never kept — only a print of it that cannot be read back.';

export class AccountView {
  /** @param root where the card is laid (the interface of the game) */
  constructor(root) {
    this.handlers = {};
    this.mode = 'login';
    this.mail = false;
    this.el = el('div', 'account');
    this.el.innerHTML = `
      <div class="sheet" role="dialog" aria-modal="true" aria-label="Your account">
        <button type="button" class="x" aria-label="Close">×</button>
        <div class="head"><div class="badge" aria-hidden="true"></div><div><h2>Your account</h2><p class="lead">Keep what is yours, on every device you play from.</p></div></div>
        <ul class="perks"><li>Your name, reserved</li><li>What you bought</li><li>Your days in a row</li><li>Your robot</li></ul>
        <div class="tabs" role="tablist"><button type="button" role="tab" data-mode="login">Sign in</button><button type="button" role="tab" data-mode="create">Create an account</button></div>
        <form novalidate>
          <h3 class="card-title"></h3>
          <label class="f f-name"><span>Account name</span><input name="name" maxlength="16" autocomplete="username" autocapitalize="off" spellcheck="false"><small></small></label>
          <label class="f f-code"><span>Recovery code</span><input name="code" maxlength="20" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX"><small></small></label>
          <label class="f f-password"><span class="what">Password</span><span class="pw"><input name="password" type="password" maxlength="100"><button type="button" class="eye" aria-label="Show the password">Show</button></span><i class="meter" aria-hidden="true"><b></b></i><small></small></label>
          <label class="f f-again"><span>The password again</span><input name="again" type="password" maxlength="100" autocomplete="new-password"><small></small></label>
          <label class="f f-email"><span>E-mail <em>(optional)</em></span><input name="email" type="email" maxlength="120" autocomplete="email" spellcheck="false"><small>Only to send you a code if you forget the password.</small></label>
          <div class="robot"></div>
          <p class="error" role="alert"></p>
          <button class="submit" type="submit"></button>
          <div class="or" aria-hidden="true"><span>or</span></div>
          <button type="button" class="google"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span>Continue with Google</span></button>
          <p class="links"><button type="button" class="link forgot">Forgot the password?</button><button type="button" class="link mailcode">Send me a code by e-mail</button><button type="button" class="link back">Back to signing in</button><button type="button" class="link have">I already have an account</button><button type="button" class="link later">Not now</button></p>
        </form>
        <div class="done">
          <h3>Write this down</h3>
          <p class="why"></p>
          <code></code>
          <div class="done-row"><button type="button" class="copy">Copy it</button><button type="button" class="ok">I have written it down</button></div>
        </div>
        <p class="small"></p>
      </div>`;
    root.append(this.el);
    const $ = (s) => this.el.querySelector(s);
    this.form = $('form');
    this.inputs = Object.fromEntries(['name', 'code', 'password', 'again', 'email'].map((k) => [k, this.form.elements[k]]));
    this.error = $('.error');
    this.go = $('.submit');
    this.sheet = $('.sheet');
    this.check = new RobotCheck($('.robot'));
    // nothing typed here reaches the game behind; Escape closes
    this.sheet.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') this.close(); });
    this.sheet.addEventListener('keyup', (e) => e.stopPropagation());
    this.el.addEventListener('pointerdown', (e) => { if (e.target === this.el) this.close(); });
    $('.x').onclick = () => this.close();
    for (const b of this.el.querySelectorAll('.tabs button')) b.onclick = () => this.show(b.dataset.mode);
    $('.forgot').onclick = () => this.show('reset');
    // (signing in with Google: the game leaves for Google's page — with the name typed here, should this make a new account)
    $('.google').onclick = () => { this._say('One moment: off to Google…', true); this.handlers.google?.(this.inputs.name.value.trim()); };
    $('.back').onclick = () => this.show('login');
    $('.have').onclick = () => this.show('login');
    $('.later').onclick = () => this.close();
    $('.eye').onclick = (e) => { const p = this.inputs.password, on = p.type === 'password'; p.type = on ? 'text' : 'password'; this.inputs.again.type = p.type; e.currentTarget.textContent = on ? 'Hide' : 'Show'; p.focus(); };
    $('.mailcode').onclick = async (e) => {
      const name = this.inputs.name.value.trim();
      if (!NAME.test(name)) { this._hint('name', 'Type the name of the account first.'); this.inputs.name.focus(); return; }
      const b = e.currentTarget;
      b.disabled = true;
      // (where the server asks for it: first the check that one is a person — its box appears above)
      let robot = '';
      if (this.check.on) {
        this.check.show('mailcode');
        this._say('One moment: the check that you are not a robot…', true);
        robot = await this.check.take();
        if (!robot) { b.disabled = false; this._say(this.check.why); return; }
      }
      const res = (await this.handlers.mailcode?.(name, robot)) || {};
      if (robot) this.check.reset();
      b.disabled = false;
      // (an address gets three welcomes, links and codes a day at the most — server/mails.js: a fourth code is not sent,
      // and the last one that came still works)
      this._say(res.error || 'If that account has an e-mail, a code is on its way to it, good for half an hour. Nothing comes? Look in the spam folder: an address gets three messages from the fair a day at the most, and the last code that came still works.', !res.error);
      if (!res.error) this.inputs.code.focus();
    };
    for (const k of Object.keys(this.inputs)) this.inputs[k].addEventListener('input', () => this._check(k));
    this.form.addEventListener('submit', (e) => { e.preventDefault(); this._submit(); });
    $('.copy').onclick = async (e) => { try { await navigator.clipboard.writeText($('.done code').textContent); e.currentTarget.textContent = 'Copied'; } catch { e.currentTarget.textContent = 'Select it and copy'; } };
    $('.ok').onclick = () => this.close();
  }

  /**
   * 'submit': (mode, { name, password, code, email, robot }) → { error, field? } | { recovery } | {} ; 'mailcode':
   * (name, robot) → { error } | {} ; 'google': (name) ; 'free': (name) → { ok, free } | null (is that name free? asked
   * as it is typed) ; 'close'. (`robot`: the token of the check that one is a person — '' where there is none.)
   */
  on(name, fn) { this.handlers[name] = fn; return this; }
  get isOpen() { return this.el.classList.contains('on'); }

  /**
   * Opens the card. mode: 'login' | 'create' | 'reset' — or 'name' (back from Google: the name of a new account is
   * chosen), 'join' ("How should we call you?": a name and an address), 'setpw' (the link that was mailed: the
   * password of the account `name` is chosen), 'invite' (that link mailed again, to the account `name`); name: what
   * to put in the first field; mail: can the server send e-mails? google: can one sign in with Google? robot: the
   * site key of the check that one is a person, where the server has it ('' elsewhere); say: a word to begin with
   * (why a name is asked for); warn: that word says something is wrong.
   */
  open({ mode = 'login', name = '', mail = false, google = false, robot = '', say = '', warn = false } = {}) {
    this.mail = mail;
    this.google = google;
    this.check.prepare(robot); // (Cloudflare's script is fetched now, the first time: never before the card opens)
    this.whose = mode === 'setpw' || mode === 'invite' ? name : '';
    for (const k of Object.keys(this.inputs)) { this.inputs[k].value = ''; this._hint(k, ''); }
    this.inputs.name.value = name;
    this.inputs.password.type = 'password'; this.inputs.again.type = 'password';
    this.el.querySelector('.eye').textContent = 'Show';
    this.sheet.classList.remove('is-done');
    this.el.classList.add('on');
    this.show(mode);
    if (say) this._say(say, !warn);
  }

  close() {
    if (!this.isOpen) return;
    this.el.classList.remove('on');
    for (const k of ['password', 'again', 'code']) this.inputs[k].value = '';
    this.check.hide();
    this.handlers.close?.();
  }

  /** One of the three faces of the card. */
  show(mode) {
    this.mode = mode;
    const t = TEXT[mode];
    this.sheet.dataset.mode = mode;
    this.sheet.classList.toggle('has-mail', this.mail);
    this.sheet.classList.toggle('has-google', !!this.google && (mode === 'login' || mode === 'create' || mode === 'join'));
    const [h2, lead] = HEAD[mode] || DEFAULT_HEAD;
    this.el.querySelector('.head h2').textContent = h2;
    this.el.querySelector('.head .lead').textContent = lead;
    this.el.querySelector('.small').textContent = SMALL[mode] || DEFAULT_SMALL;
    for (const b of this.el.querySelectorAll('.tabs button')) { const on = b.dataset.mode === mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); }
    this.el.querySelector('.card-title').textContent = mode === 'reset' ? 'A new password' : mode === 'name' ? 'Choose the name of your account' : (mode === 'setpw' || mode === 'invite') && this.whose ? `For your account “${this.whose}”` : '';
    this.el.querySelector('.f-password .what').textContent = mode === 'reset' ? 'New password' : 'Password';
    this.el.querySelector('.f-code small').textContent = mode === 'reset' ? (this.mail ? 'The code you wrote down when the account was made — or the one sent to your e-mail.' : 'The code you wrote down when the account was made.') : '';
    this.inputs.password.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    this.go.textContent = t.go;
    this.go.disabled = false;
    this._say('');
    for (const k of ['name', 'password', 'again', 'email']) this._check(k, true);
    // (the check that one is a person, on the faces that make an account or mail an address — on that of a new
    // password, once a code is asked for)
    this.check.show(CHECKED[mode] || '');
    (mode === 'invite' ? this.go : mode === 'setpw' ? this.inputs.password : mode === 'join' ? (this.inputs.name.value ? this.inputs.email : this.inputs.name) : this.inputs.name.value && mode !== 'name' ? this.inputs.password : this.inputs.name).focus();
    // (a name that is already in the field — the one the robot wears, the one Google suggests — is asked about at once)
    if ((mode === 'name' || mode === 'join' || mode === 'create') && this.inputs.name.value) this._check('name');
  }

  _hint(key, text, good = false) {
    const row = this.inputs[key].closest('.f'), small = row.querySelector('small');
    if (key === 'email' && !text) { small.textContent = this.mode === 'join' ? 'We send you a link to choose your password. Nothing else, ever.' : 'Only to send you a code if you forget the password.'; row.classList.remove('bad', 'good'); return; }
    if (key === 'code' && !text) { row.classList.remove('bad', 'good'); return; }
    small.textContent = text;
    row.classList.toggle('bad', !!text && !good);
    row.classList.toggle('good', !!text && good);
  }
  _say(text, good = false) { this.error.textContent = text; this.error.classList.toggle('good', good); }

  /** Looks at one field as it is typed (quiet: nothing is said of a field that is still empty). Returns whether it is right. */
  _check(key, quiet = false) {
    const v = this.inputs[key].value, making = this.mode !== 'login', choosing = this.mode === 'create' || this.mode === 'name' || this.mode === 'join';
    if (key === 'name') {
      // (only a name that is being chosen is weighed: one that exists already is whatever it is)
      const ok = NAME.test(v.trim());
      clearTimeout(this._asking);
      // (making an account reserves its name: said before anything is typed, and again once the name will do)
      if (choosing && !v) { const row = this.inputs.name.closest('.f'); row.querySelector('small').textContent = 'It becomes yours alone: nobody else can play, chat or score under it.'; row.classList.remove('bad', 'good'); return false; }
      this._hint('name', !v || !choosing ? '' : ok ? 'That will do — if it is free, it is yours alone from now on.' : '3 to 16 letters or digits (spaces, - and _ in the middle).', ok);
      // (…and whether it is free is asked, a moment after the last key: "that will do nicely" was said of names
      // somebody had — the owner's own —, and the refusal only came with the button)
      if (ok && choosing && this.handlers.free) {
        const name = v.trim();
        this._asking = setTimeout(async () => {
          const said = await this.handlers.free(name).catch(() => null);
          if (!said || !this.isOpen || this.inputs.name.value.trim() !== name || !(this.mode === 'create' || this.mode === 'name' || this.mode === 'join')) return;
          this.taken = said.free ? '' : name.toLowerCase();
          this._hint('name', said.free ? `“${name}” is free: it is yours alone from now on.` : said.ok ? `“${name}” is taken — if it is yours, sign in. Otherwise pick another.` : 'That name cannot be worn here: pick another.', !!said.free);
        }, quiet ? 0 : 380);
      }
      return ok;
    }
    if (key === 'password') {
      const s = strength(v), meter = this.el.querySelector('.meter');
      meter.dataset.level = String(making && v ? s : -1);
      this._hint('password', !v || !making ? '' : WORDS[s], s > 0);
      if (this.inputs.again.value) this._check('again', quiet);
      return v.length >= 8;
    }
    if (key === 'again') {
      const ok = v === this.inputs.password.value;
      this._hint('again', !v || (this.mode !== 'create' && this.mode !== 'setpw') ? '' : ok ? 'The same: good.' : 'Not the same as above.', ok);
      return ok;
    }
    if (key === 'email') {
      // (with a name alone, the address is what makes the account: it is needed)
      const ok = (!v.trim() && this.mode !== 'join') || MAIL.test(v.trim());
      this._hint('email', ok || (!v.trim() && quiet) ? '' : 'That does not look like an e-mail address.');
      return ok;
    }
    return true;
  }

  async _submit() {
    if (this.go.disabled) return;
    const mode = this.mode, I = this.inputs, name = I.name.value.trim();
    // what is plainly wrong is said at once, in its place
    if (mode !== 'setpw' && mode !== 'invite' && !NAME.test(name)) { this._hint('name', mode === 'login' ? 'The name of your account, as you chose it.' : '3 to 16 letters or digits (spaces, - and _ in the middle).'); I.name.focus(); return; }
    if (mode === 'reset' && I.code.value.replace(/[^A-Za-z0-9]/g, '').length < 6) { this._hint('code', 'The code is needed.'); I.code.focus(); return; }
    if (mode !== 'name' && mode !== 'join' && mode !== 'invite' && I.password.value.length < 8) { this._hint('password', mode === 'login' ? 'Your password has 8 characters at least.' : WORDS[0]); I.password.focus(); return; }
    if ((mode === 'create' || mode === 'setpw') && I.again.value !== I.password.value) { this._hint('again', 'Not the same as above.'); I.again.focus(); return; }
    if (mode === 'create' && this.mail && !this._check('email')) { I.email.focus(); return; }
    if (mode === 'join' && !this._check('email')) { I.email.focus(); return; }
    this._say('');
    this.go.disabled = true; this.go.textContent = TEXT[mode].busy;
    // (where the server asks for it: the token of the check that one is a person — waited for a moment if the box is not done)
    const robot = this.check.on && CHECKED[mode] ? await this.check.take() : '';
    if (this.check.on && CHECKED[mode] && !robot) { this.go.disabled = false; this.go.textContent = TEXT[mode].go; this._say(this.check.why); return; }
    let res;
    try { res = (await this.handlers.submit?.(mode, { name, password: I.password.value, code: I.code.value.trim(), email: this.mail || mode === 'join' ? I.email.value.trim() : '', robot })) || {}; } catch { res = { error: 'It did not work. Try again.' }; }
    // (a token serves once: after a refusal the box starts again, for the next try — after a yes it goes with the card)
    if (robot && res.error) this.check.reset(); else if (robot) this.check.hide();
    this.go.disabled = false; this.go.textContent = TEXT[mode].go;
    // (what is wrong with one field is said under that field)
    if (res.error && (res.field === 'name' || res.field === 'email')) { this._hint(res.field, res.error); I[res.field].focus(); return; }
    if (res.error) { this._say(res.error); return; }
    if (res.recovery) {
      // the code to keep: shown once, on its own
      this.el.querySelector('.done .why').textContent = `Your account "${res.name || name}" is made, and this browser is signed in. If you ever forget the password, this recovery code is the way back in. It is shown once: keep it somewhere safe.`;
      this.el.querySelector('.done code').textContent = res.recovery;
      this.el.querySelector('.copy').textContent = 'Copy it';
      this.sheet.classList.add('is-done');
      this.el.querySelector('.ok').focus();
      return;
    }
    this.close();
  }
}
