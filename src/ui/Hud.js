// DOM interface: welcome screen, heads-up display, settings, touch controls, name tags.
import { AVATAR_COLORS } from '../player/Character.js';
import { FREE_COLORS, SIZE_NAMES } from '../../server/items.js';
import { HATS } from '../player/Cosmetics.js';
import { TIERS, TIER_ORDER } from '../core/Quality.js';
import { assetUrl } from '../core/Assets.js';
import { WORLD_DIR } from '../world/layout/layout.js';
import { COOKIES_NOTE } from '../app/legal.js';

// (a padlock: on what comes with the Game Pass, for who does not hold it)
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none"/></svg>';

const ICON = {
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.9 2.9l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.9-2.9l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.9-2.9l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.9 2.9l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  // (a little drone: the camera that flies about)
  cam: '<svg viewBox="0 0 24 24"><path d="M1.8 12s3.7-6.6 10.2-6.6S22.2 12 22.2 12s-3.7 6.6-10.2 6.6S1.8 12 1.8 12z"/><circle cx="12" cy="12" r="3.1"/></svg>',
  smile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 14.5s1.5 2 4 2 4-2 4-2M9 9.5h.01M15 9.5h.01"/></svg>',
  jump: '<svg viewBox="0 0 24 24"><path d="M12 19V6M6 11l6-6 6 6"/></svg>',
  run: '<svg viewBox="0 0 24 24"><path d="M13 5.5a1.6 1.6 0 1 0 0-.01M6 21l3.5-6 3 2 1.5 4M9.5 15l1.5-6 4 2 3 0M11 9l-4 1-1 3"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 10l6 6 6-6"/></svg>',
  chat: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/></svg>',
  // (the four corners of the screen: pulled apart, drawn together)
  full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  unfull: '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>',
  hand: '<svg viewBox="0 0 24 24"><path d="M8 12V6a1.5 1.5 0 0 1 3 0v5V4.5a1.5 1.5 0 0 1 3 0V11V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 6.5-6 6.5S5.5 18 4 14l-1-2.6a1.4 1.4 0 0 1 2.5-1.2z"/></svg>',
};
// the emotes on the keys 1 to 0: the six gestures of the model, then cheering on (see EMOTE_LIST)
const QUICK = ['wave', 'dance', 'thumbsup', 'yes', 'no', 'punch', 'cheer', 'clap', 'hype', 'rage'];
const hex = (i) => `#${AVATAR_COLORS[((i % 16) + 16) % 16].toString(16).padStart(6, '0')}`;
/** Google's G (its own drawing and colours, as its guidelines ask), for the buttons that lead to Google. */
const GOOGLE_G = '<svg class="g" viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

// A country, as its two letters say: its flag (an emoji made of the two letters — drawn as a flag wherever
// the system has them, as the letters themselves elsewhere) and its name in English.
const FLAGS = (() => {
  // (does this system draw flags? a flag has colours; two letters in a box have none)
  try {
    const c = document.createElement('canvas'); c.width = c.height = 24;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.font = '18px sans-serif'; g.textBaseline = 'top'; g.fillStyle = '#000'; g.fillText('\u{1F1EB}\u{1F1F7}', 0, 2);
    const d = g.getImageData(0, 0, 24, 24).data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 60 && (Math.abs(d[i] - d[i + 1]) > 40 || Math.abs(d[i + 1] - d[i + 2]) > 40)) return true;
  } catch { /* no canvas */ }
  return false;
})();
const REGIONS = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; } })();
export const countryName = (cc) => { if (!/^[A-Z]{2}$/.test(cc || '')) return 'Unknown'; try { return REGIONS?.of(cc) || cc; } catch { return cc; } };
/** A small element showing the flag of a country (or its two letters in a box). */
export function flagOf(cc) {
  const ok = /^[A-Z]{2}$/.test(cc || ''), f = el('span', `flag${ok && FLAGS ? '' : ' code'}`);
  f.textContent = !ok ? '?' : FLAGS ? String.fromCodePoint(...[...cc].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65)) : cc;
  f.title = countryName(cc);
  return f;
}

// the version of this build (see vite.config.js)
const BUILD = typeof __BUILD__ !== 'undefined' ? __BUILD__ : { commit: '', date: '' };
export const VERSION = `Version ${BUILD.commit || 'local'}${BUILD.date ? ` · built ${BUILD.date} UTC` : ''}`;

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

// What a visitor connects with, as small pictures (the administrator's list): browsers, systems, kinds of device.
const A = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`, RING = '<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.8"/>';
const AGENT = {
  chrome: A(`${RING}<circle cx="12" cy="12" r="3.6" fill="currentColor"/><path d="M12 8.4h8.3M8.9 13.8 4.7 6.6M15.1 13.8l-4.2 7.3" fill="none" stroke="currentColor" stroke-width="1.8"/>`),
  safari: A(`${RING}<path d="m16.4 7.6-2.7 6.1-6.1 2.7 2.7-6.1z" fill="currentColor"/>`),
  firefox: A(`${RING}<path d="M7.2 13.7c0-3.4 2.6-3.9 2.6-6.7 1.9.9 2.9 2.3 3 3.9.9-.5 1.3-1.3 1.4-2.3 1.8 1.7 2.6 3.4 2.6 5.1a4.8 4.8 0 0 1-9.6 0z" fill="currentColor"/>`),
  edge: A('<path d="M3.2 12.7A8.9 8.9 0 0 1 20.9 11c.3 3-1.7 4.8-4.4 4.8-1.9 0-3.1-.9-3.1-2.1 0-.9.6-1.5.9-1.9H7.9c-.2 4.6 3.3 7.6 7.4 7.8-6 2.6-12.1-.9-12.1-6.9z" fill="currentColor"/>'),
  opera: A(`${RING}<ellipse cx="12" cy="12" rx="3.6" ry="6" fill="none" stroke="currentColor" stroke-width="2.2"/>`),
  browser: A(`${RING}<path d="M2.8 12h18.4M12 2.8c3 3.2 3 15.2 0 18.4M12 2.8c-3 3.2-3 15.2 0 18.4" fill="none" stroke="currentColor" stroke-width="1.5"/>`),
  apple: A('<path d="M15.9 2.8c.1 1.2-.4 2.3-1.1 3.1-.8.8-1.9 1.4-3 1.3-.1-1.1.4-2.3 1.1-3 .8-.9 2-1.4 3-1.4zM19.3 16.9c-.5 1.2-.8 1.7-1.4 2.7-.9 1.4-2.2 3.1-3.8 3.1-1.4 0-1.8-.9-3.7-.9s-2.3.9-3.7.9c-1.6 0-2.8-1.5-3.7-2.9-2.5-3.9-2.8-8.5-1.2-10.9 1.1-1.7 2.9-2.7 4.5-2.7 1.7 0 2.7.9 4.1.9 1.3 0 2.2-.9 4.1-.9 1.5 0 3 .8 4.1 2.2-3.6 2-3 7.1.7 8.5z" fill="currentColor"/>'),
  windows: A('<path d="M3 5.1 10.8 4v7.4H3zM11.8 3.9 21 2.6v8.8h-9.2zM3 12.4h7.8v7.5L3 18.8zM11.8 12.4H21v9l-9.2-1.3z" fill="currentColor"/>'),
  android: A('<path d="M4 17.5a8 8 0 0 1 16 0z" fill="currentColor"/><path d="M7.3 6.8 5.7 4M16.7 6.8 18.3 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="8.6" cy="13.3" r="1.1" fill="#16211b"/><circle cx="15.4" cy="13.3" r="1.1" fill="#16211b"/>'),
  linux: A('<path d="M12 2.5c2.3 0 3.4 1.9 3.4 4.3 0 2.1 1.5 3.6 2.6 6 1 2.1 1.4 4.3.6 6.2-.5 1.3-3.4 2.5-6.6 2.5s-6.1-1.2-6.6-2.5c-.8-1.9-.4-4.1.6-6.2 1.1-2.4 2.6-3.9 2.6-6 0-2.4 1.1-4.3 3.4-4.3z" fill="currentColor"/><ellipse cx="12" cy="15.5" rx="3.2" ry="4.4" fill="#16211b" opacity=".5"/>'),
  system: A('<rect x="3.5" y="4.5" width="17" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 20h6M12 16.5V20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  computer: A('<rect x="4" y="5" width="16" height="10.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2 18.5h20" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  phone: A('<rect x="7.5" y="2.5" width="9" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11 18.5h2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  tablet: A('<rect x="4.5" y="3" width="15" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11 18h2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
};
/** Which pictures say what a browser says of itself: { browser, os, device } (names of AGENT). */
export function agentKinds(ua) {
  ua = String(ua || '');
  const browser = /Edg\w*\//.test(ua) ? 'edge' : /OPR\//.test(ua) ? 'opera' : /Firefox\//.test(ua) ? 'firefox' : /(?:Chrome|CriOS)\//.test(ua) ? 'chrome' : /Version\/\d+[\d.]* .*Safari/.test(ua) ? 'safari' : 'browser';
  const os = /Windows/.test(ua) ? 'windows' : /iPhone|iPad|iPod|Mac OS X/.test(ua) ? 'apple' : /Android/.test(ua) ? 'android' : /CrOS/.test(ua) ? 'chrome' : /Linux/.test(ua) ? 'linux' : 'system';
  const device = /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? 'tablet' : /Mobi|iPhone|iPod|Android/.test(ua) ? 'phone' : 'computer';
  return { browser, os, device };
}

/** "Chrome 141 · Windows · computer" out of what a browser says of itself. */
export function describeAgent(ua) {
  ua = String(ua || '');
  if (!ua) return 'unknown browser';
  const os = /Windows/.test(ua) ? 'Windows' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'macOS' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : 'unknown system';
  const hit = (re) => re.exec(ua)?.[1];
  const browser = hit(/Edg\w*\/(\d+)/) ? `Edge ${hit(/Edg\w*\/(\d+)/)}` : hit(/OPR\/(\d+)/) ? `Opera ${hit(/OPR\/(\d+)/)}` : hit(/Firefox\/(\d+)/) ? `Firefox ${hit(/Firefox\/(\d+)/)}`
    : hit(/(?:Chrome|CriOS)\/(\d+)/) ? `Chrome ${hit(/(?:Chrome|CriOS)\/(\d+)/)}` : hit(/Version\/(\d+)[\d.]* .*Safari/) ? `Safari ${hit(/Version\/(\d+)[\d.]* .*Safari/)}` : ua.split(/[ /]/)[0].slice(0, 24);
  const device = /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? 'tablet' : /Mobi|iPhone|iPod|Android/.test(ua) ? 'phone' : 'computer';
  return `${browser} · ${os} · ${device}`;
}

export class Hud {
  constructor(root, { input, isTouch }) {
    this.root = root;
    this.input = input;
    this.handlers = {};
    if (isTouch) root.classList.add('touch');
    root.append(el('div', 'vignette'));
    this._splash();
    this._hud();
    this._touch();
  }

  on(name, fn) { this.handlers[name] = fn; return this; }
  emit(name, ...a) { this.handlers[name]?.(...a); }

  // ---------- welcome
  _splash() {
    // the page carries its own loading screen (index.html), shown before any script: it is taken over here
    let s = this.root.querySelector('.splash');
    if (!s) {
      s = el('div', 'splash');
      s.innerHTML = '<div class="card"><h1 class="title">Atomic <em>Oasis</em></h1><div class="bar"><i></i></div><div class="hint load"></div><div class="form"><label for="mmf-name">Your name</label><input id="mmf-name" type="text" maxlength="16" autocomplete="off" spellcheck="false" /><label>Colour</label><div class="swatches"></div><label>Size <small class="passtag">Game Pass</small></label><div class="sizes"></div><p class="passhint" hidden></p><button class="go" type="button">Step right up!</button><div class="keys"></div></div><div class="version"></div></div>';
      this.root.append(s);
    }
    this.splash = s;
    s.querySelector('.version').textContent = VERSION;
    this.bar = s.querySelector('.bar i');
    this.loadHint = s.querySelector('.hint.load');
  }

  setProgress(p, label) {
    this.bar.style.width = `${Math.round(Math.min(1, p) * 100)}%`;
    if (label) this.loadHint.textContent = label;
  }

  fail(message) {
    this.loadHint.textContent = message;
    this.loadHint.style.color = '#ffb4a2';
  }

  /**
   * The colours and the sizes a robot can have, as buttons in `colours` and `sizes` (two elements): the first
   * sixteen colours are everybody's; the two rows after them, and the sizes other than the usual one, come
   * with the Game Pass — without it they are shown with a padlock and cannot be picked (`hint` then says why).
   * `plain`: what is not theirs is not shown at all — neither the colours of the pass nor the sizes (the card
   * of the first visit: nothing on it looks like something to sell). Emits 'color' (its number) and 'size' (its
   * number: see SIZES in items.js). Kept in step by setRobot().
   */
  _robotUI(colours, sizes, hint, plain = false) {
    const ui = { colours: [], sizes: [], hint, plain, row: null, box: sizes, label: sizes.previousElementSibling?.tagName === 'LABEL' ? sizes.previousElementSibling : null };
    const locked = (b) => b.classList.contains('locked');
    const why = () => { if (hint) { hint.hidden = false; hint.textContent = 'That comes with the Game Pass ($19 a month, in the item shop): two more rows of colours, four sizes, every hat, every rare paint job, the Jetpack.'; } this.emit('wantpass'); };
    colours.textContent = '';
    AVATAR_COLORS.forEach((c, i) => {
      const b = el('button');
      b.type = 'button';
      b.style.background = `#${c.toString(16).padStart(6, '0')}`;
      b.setAttribute('aria-label', `Colour ${i + 1}${i >= FREE_COLORS ? ' (Game Pass)' : ''}`);
      if (i >= FREE_COLORS) { b.classList.add('extra'); b.innerHTML = LOCK; }
      if (i === FREE_COLORS) { ui.row = el('small', 'passrow', 'With the Game Pass'); colours.append(ui.row); }
      b.onclick = () => { if (locked(b)) { why(); return; } this.setRobot({ color: i }); this.emit('color', i); };
      colours.append(b);
      ui.colours.push(b);
    });
    sizes.textContent = '';
    // (from the smallest to the largest: Pocket, Classic — everybody's —, Jumbo, Titan)
    for (const i of [1, 0, 2, 3]) {
      const b = el('button');
      b.type = 'button';
      b.innerHTML = i ? `${LOCK}<span>${SIZE_NAMES[i]}</span>` : `<span>${SIZE_NAMES[i]}</span>`;
      b.title = ['The size of everybody', 'A tenth smaller', 'A tenth bigger', 'A fifth bigger'][i];
      b.onclick = () => { if (locked(b)) { why(); return; } this.setRobot({ size: i }); this.emit('size', i); };
      sizes.append(b);
      ui.sizes[i] = b;
    }
    (this._robotUIs ||= []).push(ui);
    this.setRobot({});
  }

  /** What the robot of this visitor is like — { color, size } — and whether the Game Pass is theirs (`pass`): any of them. */
  setRobot({ color, size, pass } = {}) {
    const r = (this._robot ||= { color: 0, size: 0, pass: false });
    if (color !== undefined) r.color = color;
    if (size !== undefined) r.size = size;
    if (pass !== undefined) r.pass = !!pass;
    for (const ui of this._robotUIs || []) {
      ui.colours.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === r.color)); b.classList.toggle('locked', i >= FREE_COLORS && !r.pass); });
      ui.sizes.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === r.size)); b.classList.toggle('locked', i > 0 && !r.pass); });
      if (ui.hint && r.pass) ui.hint.hidden = true;
      // (plain: without the pass, its colours and the sizes are not there at all — the robot is of the usual size)
      if (ui.plain) {
        const off = !r.pass;
        ui.colours.forEach((b, i) => { b.hidden = off && i >= FREE_COLORS; });
        if (ui.row) ui.row.hidden = off;
        ui.box.hidden = off;
        if (ui.label) ui.label.hidden = off;
        if (off && ui.hint) ui.hint.hidden = true;
      }
    }
  }

  /** Show name / colour form; resolves when the visitor presses "Explore". */
  welcome({ name, color, touch, size = 0, pass = false, run = true, ready = null }) {
    const s = this.splash;
    s.classList.add('glass');
    s.querySelector('.card').classList.add('ready');
    const input = s.querySelector('#mmf-name');
    input.value = name;
    // (the first card shows only what is everybody's: no colour, no size of the Game Pass — nothing to sell here)
    this._robotUI(s.querySelector('.swatches'), s.querySelector('.sizes'), s.querySelector('.passhint'), true);
    this.setRobot({ color, size, pass });
    s.querySelector('.keys').innerHTML = touch
      ? 'Drag on the left to walk, on the right to look around.'
      : `<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / <kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> or arrows · <kbd>Shift</kbd> ${run ? 'walk' : 'run'} · <kbd>Space</kbd> jump · <kbd>E</kbd> sit, board · <kbd>Enter</kbd> chat · <kbd>T</kbd> emotes · <kbd>X</kbd> sit down · <kbd>M</kbd> map`; // (the robot runs by itself unless the setting says otherwise: Shift then walks)
    return new Promise((resolve) => {
      // (`ready`: a promise kept when the fair may be entered — the button that is pressed before waits for it,
      // and says so)
      const button = s.querySelector('.go');
      let going = false;
      const go = async () => {
        if (going) return;
        going = true;
        const n = input.value.trim().slice(0, 16) || name;
        if (ready) {
          const words = button.textContent, wait = setTimeout(() => { button.textContent = 'Opening the gates…'; button.disabled = true; }, 150);
          try { await ready; } catch { /* the door opens all the same */ }
          clearTimeout(wait); button.textContent = words; button.disabled = false;
        }
        s.classList.add('done');
        this.hud.classList.add('on');
        resolve({ name: n, color: this._robot.color, size: this._robot.size });
      };
      button.onclick = go;
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); e.stopPropagation(); });
    });
  }

  // ---------- heads-up display
  _hud() {
    const h = (this.hud = el('div', 'hud'));
    h.innerHTML = `
      <div class="top-left">
        <div class="pill zone">The Mill</div>
        <button class="pill players" type="button" title="Who is here"><span class="dot"></span><span class="count">On your own</span></button>
        <button class="pill relics" type="button" title="The relics of the world before: how many you have found" hidden><span class="rad" aria-hidden="true">☢</span><span class="n">0 / 30</span></button>
        <button class="pill as-visitor" type="button" title="Back to the administrator's view" hidden>${ICON.cam}<span>Visitor's view · back to admin</span></button>
        <div class="pill preview-on" role="status" hidden><span class="what"></span> <a class="leave" href="./">Leave the preview</a></div>
      </div>
      <div class="top-right">
        <button class="icon shop-icon" data-act="shop" title="Item shop (O)" aria-label="Item shop">${ICON.bag}</button>
        <button class="icon" data-act="chat" title="Chat (Enter)" aria-label="Chat">${ICON.chat}</button>
        <button class="icon" data-act="emote" title="Emotes (T)" aria-label="Emotes">${ICON.smile}</button>
        <button class="icon" data-act="camera" title="Free view (F)" aria-label="Free view" aria-pressed="false">${ICON.cam}</button>
        <button class="icon" data-act="fullscreen" title="Full screen" aria-label="Full screen" aria-pressed="false" hidden>${ICON.full}</button>
        <button class="icon" data-act="settings" title="Settings" aria-label="Settings">${ICON.gear}</button>
      </div>
      <div class="toast"><small>Now entering</small><span></span></div>
      <div class="relic-card" role="status"><small>Relic found</small><b></b><div class="pips"></div></div>
      <div class="pill note"></div>
      <div class="pill run" aria-live="off"></div>
      <div class="tags"></div>
      <button class="minimap" type="button" title="Open the map (M)" aria-label="Open the map"><canvas width="192" height="192"></canvas></button>
      <div class="bigmap" role="dialog" aria-label="Map">
        <div class="sheet"><canvas></canvas><div class="legend"><b>Map</b><button class="mega" type="button" aria-pressed="false" title="The whole country, with the fifty sky villages">Mega map</button><span>Click anywhere to close</span></div></div>
      </div>
      <div class="stats"></div>
      <div class="emotes" role="dialog" aria-label="Emotes">
        <div class="acts"><b class="title">Emotes</b><span class="sit"><button data-sit>Sit on the ground (X)</button><button data-lie>Lie down (hold X)</button></span><span class="held"><button data-drop>Put the bouquet down (B)</button></span><span class="boom"><button data-firework>Light a firework (V)</button></span><span class="ride"><button data-quad>Ride your quad (K)</button></span><span class="cloud"><button data-mushroom>☢ Mushroom cloud</button></span></div>
      </div>
      <div class="wasted" aria-live="assertive"><div class="band"><b>WASTED</b><span></span></div></div>
      <div class="sight" aria-hidden="true"></div>
      <div class="gauge" aria-hidden="true"><i></i><b></b></div>
      <div class="prompts">
        <button class="prompt" type="button" data-prompt="0"><kbd>E</kbd><span></span></button>
        <button class="prompt" type="button" data-prompt="1"><kbd>L</kbd><span></span></button>
      </div>
      <div class="chat">
        <div class="log" aria-live="polite"></div>
        <form class="say"><div class="heard" aria-live="polite"></div><div class="line"><button type="button" class="chan" title="Who hears you: click to change (or press Tab)">Everyone</button><input type="text" maxlength="200" placeholder="Say something…" autocomplete="off" spellcheck="false" enterkeyhint="send" aria-label="Chat message" /></div><small class="tip">Stuck somewhere? Type <b>/kill</b> · an emote by its name: <b>/wave</b>, <b>/cheer</b>…</small></form>
      </div>
      <div class="chooser" role="dialog" aria-label="Choose">
        <div class="sheet"><h2></h2><p class="lead"></p><div class="list"></div><button class="close" type="button">Stay here</button></div>
      </div>
      <div class="roster" role="dialog" aria-label="Visitors">
        <div class="sheet"><h2>Who is here</h2><p class="lead"></p><button class="see-as" type="button" hidden>See the game as a visitor does</button><button class="see-as wear" type="button" hidden></button><button class="see-as bots-list" type="button" hidden></button><button class="see-as bots-map" type="button" hidden></button><div class="body"><div class="rooms"></div><div class="list"></div><div class="admins"></div><div class="bans"></div><div class="visitors"></div></div><button class="close" type="button">Close</button></div>
      </div>
      <div class="flash" aria-hidden="true"></div>
      <div class="banner" role="alert"></div>
      <div class="elsewhere" hidden><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="elsewhere-title"><h2 id="elsewhere-title">Open in another tab</h2><p>Atomic Oasis is open in another tab of this browser: you are playing there. One of you is enough — here, everything is paused.</p><button class="play-here" type="button">Play here</button></div></div>
      <div class="panel" role="dialog" aria-label="Settings">
        <div class="panel-top"><h2>Settings</h2><button class="open-help" type="button"><i aria-hidden="true">?</i>Help &amp; support</button></div>
        <div class="room-box" hidden>
          <h3>Your room</h3>
          <div class="room-list" role="list" aria-label="The rooms of the fair: the one you are in, and the others"></div>
          <p class="room-say"></p>
          <button type="button" class="room-ad" hidden><span class="art" aria-hidden="true"></span><span class="txt"><b>A room of your own</b><small>Your team, your friends, your community: the whole oasis to yourselves, with boards of scores of your own.</small></span><span class="room-price"></span></button>
        </div>
        <h3>Graphics quality</h3>
        <div class="seg quality"><button data-q="auto">Auto</button>${TIER_ORDER.map((q) => `<button data-q="${q}">${TIERS[q].label}</button>`).join('')}</div>
        <p class="q-info"></p>
        <h3>Display</h3>
        <div class="row"><span>Minimap</span><button class="switch" data-sw="map" aria-pressed="true" aria-label="Minimap"></button></div>
        <div class="row"><span>Performance figures</span><button class="switch" data-sw="stats" aria-pressed="false" aria-label="Performance figures"></button></div>
        <div class="row full-row" hidden><span>Full screen</span><button class="switch" data-fs aria-pressed="false" aria-label="Full screen"></button></div>
        <div class="weather-box" style="display: none">
          <div class="row"><span>The weather where you are <small>(and the hour it is there)</small> <em class="pass-only" hidden>Game Pass</em></span><button class="switch" data-set="weather" aria-pressed="false" aria-label="The weather where you are"></button></div>
          <p class="weather-say"><b></b>Rain, snow, fog, wind, night, sunrise: the valley as the sky is over you. The server works out roughly where you are from your connection — as near as a town — and keeps nothing of it. Weather data from MET Norway.</p>
        </div>
        <h3>Sound</h3>
        <div class="row"><span>Sounds</span><input type="range" class="vol" data-vol="sound" min="0" max="100" step="5" aria-label="Volume of the sounds" /></div>
        <div class="row"><span>Music</span><input type="range" class="vol" data-vol="music" min="0" max="100" step="5" aria-label="Volume of the music" /></div>
        <h3>Controls</h3>
        <div class="row"><span>Run by default <small>(Shift walks)</small></span><button class="switch" data-set="run" aria-pressed="false" aria-label="Run by default"></button></div>
        <div class="row"><span>The camera always stays behind the character <small>(it turns as fast as they do)</small></span><button class="switch" data-set="behind" aria-pressed="false" aria-label="The camera always stays behind the character"></button></div>
        <h3>Hats, jetpacks, paint</h3>
        <button class="open-shop" type="button">Open the item shop</button>
        <h3>Your robot</h3>
        <div class="swatches robot"></div>
        <div class="sizes robot"></div>
        <p class="passhint" hidden></p>
        <h3>Your name</h3>
        <input type="text" maxlength="16" class="name" autocomplete="off" spellcheck="false" />
        <div class="acct" hidden><h3>Account</h3><p class="acct-info"></p><div class="acct-acts"></div></div>
        <p class="net-info"></p>
        <p class="legal-links"><button type="button" data-legal="terms">Terms of use</button><span aria-hidden="true">·</span><button type="button" data-legal="privacy">Privacy</button><span aria-hidden="true">·</span><button type="button" data-legal="notice">Legal notice</button></p>
        <p class="cookie-note"><b>Cookies.</b> ${COOKIES_NOTE} <button type="button" data-legal="privacy">All of it, in Privacy</button></p>
        <p class="admin-shows" hidden>Administrator — see a card as visitors do: <button type="button" data-show="account">the account</button><span aria-hidden="true">·</span><button type="button" data-show="pass">the Game Pass</button><span aria-hidden="true">·</span><button type="button" data-show="room">a room of one's own</button><span aria-hidden="true">·</span><button type="button" data-show="sponsor">a place for a sponsor</button></p>
        <p class="version">${VERSION}</p>
      </div>`;
    this.root.append(h);
    this.zoneEl = h.querySelector('.zone');
    this.toastEl = h.querySelector('.toast');
    this.noteEl = h.querySelector('.note');
    this.runEl = h.querySelector('.run');
    this.tagsEl = h.querySelector('.tags');
    this.statsEl = h.querySelector('.stats');
    this.panel = h.querySelector('.panel');
    this.emotes = h.querySelector('.emotes');
    this.mapEl = h.querySelector('.minimap');
    this.mapCtx = this.mapEl.querySelector('canvas').getContext('2d');
    this.bigEl = h.querySelector('.bigmap');
    this.bigCanvas = this.bigEl.querySelector('canvas');
    this.mapEl.onclick = () => { this.toggleBigMap(true); this.mapEl.blur(); };
    // (a click closes it; an administrator's click on the map itself carries them to that spot first)
    this.bigEl.onclick = (e) => {
      const v = this._bigView;
      if (this._admin && v && e.target === this.bigCanvas) {
        const r = this.bigCanvas.getBoundingClientRect();
        this.emit('goto', { x: v.x0 + ((e.clientX - r.left) / r.width) * (v.x1 - v.x0), z: v.z0 + ((e.clientY - r.top) / r.height) * (v.z1 - v.z0) });
      }
      this.toggleBigMap(false);
    };
    // the mega map: the whole square kilometre, mountains included, with every sky village (loaded when asked for)
    this.megaBtn = this.bigEl.querySelector('.mega');
    this.megaBtn.onclick = (e) => { e.stopPropagation(); this.setMega(!this.mega); this.megaBtn.blur(); };
    for (const ev of ['mousedown', 'touchstart', 'wheel']) this.bigEl.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    this.mapImg = new Image();
    this.mapImg.src = assetUrl(`${WORLD_DIR}/map.jpg`);
    h.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => {
      const act = b.dataset.act;
      if (act === 'settings') this.panel.classList.toggle('on');
      else if (act === 'fullscreen') this.toggleFullscreen();
      else if (act === 'emote') this.toggleEmotes(); // (which draws the pictures of the animals of light the first time)
      else if (act === 'chat') this.toggleChat();
      else this.emit(act);
      b.blur();
    }));
    // what can be done here (sit, board…): shown when there is something, pressed or tapped
    this.prompts = [...h.querySelectorAll('.prompt')];
    this.prompts.forEach((b, i) => {
      b.onclick = () => { this.emit(i ? 'interact2' : 'interact'); b.blur(); };
      for (const ev of ['mousedown', 'touchstart']) b.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    });
    // chat
    this.chatEl = h.querySelector('.chat');
    this.chatLog = this.chatEl.querySelector('.log');
    this.chatForm = this.chatEl.querySelector('.say');
    this.chatInput = this.chatForm.querySelector('input');
    // who hears a line: those within twenty metres ("Nearby") or everyone in the room — the button, or Tab,
    // switches, and a line above the box says which it is. The chat opens on Everyone, unless the visitor chose
    // Nearby themselves (their choice is kept by this browser); in a cave it is Nearby (the caves' own rule, an
    // extra: src/extras/caves.js).
    this.chatChannel = 'all';
    this._chanPick = (() => { try { const kept = localStorage.getItem('mmf.chan'); return kept === 'all' || kept === 'near' ? kept : ''; } catch { return ''; } })(); // ('': never chose)
    this.chanBtn = this.chatForm.querySelector('.chan');
    const heard = this.chatForm.querySelector('.heard');
    const channel = (to) => {
      if (to === 'important' && !this._admin) to = 'all';
      this.chatChannel = to;
      this.chanBtn.textContent = to === 'near' ? 'Nearby' : to === 'important' ? 'Important' : 'Everyone';
      this.chanBtn.classList.toggle('near', to === 'near');
      this.chanBtn.classList.toggle('important', to === 'important');
      heard.className = `heard ${to}`;
      heard.textContent = to === 'near' ? 'Only visitors within 20 m hear you. The green button (or Tab) switches to the whole oasis.'
        : to === 'important' ? 'An announcement: everyone reads it, in red.' : 'The whole oasis hears you. The button (or Tab) switches to those nearby only.';
      if (!this._chatTo) this.chatInput.placeholder = to === 'near' ? 'Say something to those within 20 m…' : to === 'important' ? 'An announcement to everyone, in red…' : 'Say something to everyone…';
    };
    // (an administrator has a third channel: "important", shown to all in another colour)
    const nextChannel = () => {
      channel(this.chatChannel === 'all' ? 'near' : this.chatChannel === 'near' && this._admin ? 'important' : 'all');
      // (the visitor's own choice: the chat opens on it from now on)
      if (this.chatChannel !== 'important') { this._chanPick = this.chatChannel; try { localStorage.setItem('mmf.chan', this.chatChannel); } catch { /* private mode */ } }
    };
    this.chanBtn.onclick = () => { nextChannel(); this.chatInput.focus({ preventScroll: true }); };
    this.chanBtn.addEventListener('mousedown', (e) => e.preventDefault()); // (the field keeps the focus)
    this._channel = channel;
    this.chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.chatInput.value;
      this.chatInput.value = '';
      this.toggleChat(false);
      if (text.trim()) this.emit('say', text, this.chatChannel);
    });
    // what was said earlier: the wheel with the pointer over the log (it opens up for a while), or, while
    // typing, the wheel, the scroll bar, a finger, Page Up and Page Down
    window.addEventListener('wheel', (e) => {
      if (document.pointerLockElement || !this.chatLog.childElementCount || this.root.querySelector('.chooser.on, .roster.on, .bigmap.on')) return;
      const r = this.chatLog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom + 4 || e.clientY < r.bottom - Math.max(r.height, 150)) return;
      e.preventDefault(); e.stopPropagation();
      if (!this.chatEl.classList.contains('peek') && !this.chatOpen) { this.chatEl.classList.add('peek'); this.chatLog.scrollTop = this.chatLog.scrollHeight; }
      this.chatLog.scrollTop += e.deltaY;
      clearTimeout(this._tp);
      this._tp = setTimeout(() => { this.chatEl.classList.remove('peek'); this.chatLog.scrollTop = this.chatLog.scrollHeight; }, 7000);
    }, { capture: true, passive: false });
    this.chatLog.addEventListener('mousedown', (e) => e.preventDefault()); // (the scroll bar must not take the line being typed away)
    this.chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'PageUp' || e.key === 'PageDown') { this.chatLog.scrollTop += (e.key === 'PageUp' ? -1 : 1) * this.chatLog.clientHeight * 0.8; e.preventDefault(); }
      if (e.key === 'Escape') { this.chatInput.value = ''; this.toggleChat(false); }
      else if (e.key === 'Tab' && !this._chatTo) { e.preventDefault(); nextChannel(); }
      e.stopPropagation();
    });
    this.chatInput.addEventListener('blur', () => { if (!this.chatInput.value) this.toggleChat(false); });
    for (const ev of ['mousedown', 'touchstart', 'wheel']) this.chatEl.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    this.cameraBtn = h.querySelector('[data-act="camera"]');
    this.emotes.querySelector('[data-drop]').onclick = () => { this.emit('drop'); this.emotes.classList.remove('on'); };
    this.emotes.querySelector('[data-sit]').onclick = () => { this.emit('sit'); this.emotes.classList.remove('on'); };
    this.emotes.querySelector('[data-lie]').onclick = () => { this.emit('lie'); this.emotes.classList.remove('on'); };
    this.emotes.querySelector('[data-firework]').onclick = () => { this.emit('firework'); this.emotes.classList.remove('on'); };
    this.emotes.querySelector('[data-quad]').onclick = () => { this.emit('quad'); this.emotes.classList.remove('on'); };
    this.emotes.querySelector('[data-mushroom]').onclick = () => { this.emit('mushroom'); this.emotes.classList.remove('on'); };
    h.querySelector('.open-shop').onclick = () => { this.panel.classList.remove('on'); this.emit('shop'); };
    h.querySelector('.open-help').onclick = () => { this.panel.classList.remove('on'); this.emit('help'); }; // (help and support: ui/HelpView.js)
    this._robotUI(h.querySelector('.swatches.robot'), h.querySelector('.sizes.robot'), h.querySelector('.panel .passhint'));
    this.wastedEl = h.querySelector('.wasted');
    h.querySelectorAll('.quality button').forEach((b) => (b.onclick = () => this.emit('quality', b.dataset.q)));
    h.querySelectorAll('[data-vol]').forEach((r) => {
      r.addEventListener('input', () => this.emit('volume', r.dataset.vol, +r.value / 100));
      r.addEventListener('keydown', (e) => e.stopPropagation());
    });
    h.querySelectorAll('[data-set]').forEach((b) => (b.onclick = () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      this.emit('setting', b.dataset.set, on);
    }));
    // full screen, where the browser lets a page ask for it (an iPhone does not): a button at the top, a switch in the settings
    {
      const page = document.documentElement, ask = page.requestFullscreen || page.webkitRequestFullscreen, leave = document.exitFullscreen || document.webkitExitFullscreen;
      const can = !!ask && !!leave && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true), isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
      const btn = h.querySelector('[data-act="fullscreen"]'), row = h.querySelector('.full-row'), sw = h.querySelector('[data-fs]');
      btn.hidden = !can; row.hidden = !can;
      this.toggleFullscreen = () => {
        if (!can) return;
        try { const done = isFull() ? leave.call(document) : ask.call(page, { navigationUI: 'hide' }); done?.catch?.(() => {}); } catch { /* refused: nothing changes */ }
      };
      const show = () => { const on = isFull(); btn.setAttribute('aria-pressed', String(on)); sw.setAttribute('aria-pressed', String(on)); btn.innerHTML = on ? ICON.unfull : ICON.full; btn.title = on ? 'Leave full screen' : 'Full screen'; };
      sw.onclick = () => this.toggleFullscreen();
      for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, show);
    }
    // the small print (ui/LegalView.js)
    h.querySelectorAll('[data-legal]').forEach((b) => (b.onclick = () => { this.panel.classList.remove('on'); this.emit('legal', b.dataset.legal); }));
    h.querySelectorAll('[data-show]').forEach((b) => (b.onclick = () => { this.panel.classList.remove('on'); this.emit('show', b.dataset.show); }));
    h.querySelectorAll('[data-sw]').forEach((b) => (b.onclick = () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      if (b.dataset.sw === 'map') this.mapEl.style.display = on ? '' : 'none';
      else this.setStatsVisible(on);
    }));
    const name = h.querySelector('.name');
    name.addEventListener('keydown', (e) => e.stopPropagation());
    name.addEventListener('change', () => this.emit('name', name.value.trim().slice(0, 16)));
    this.nameInput = name;
    // who is here: opened from the head count
    this.rosterEl = h.querySelector('.roster');
    this.rosterOpen_ = new Set(); // (the visitors whose every detail is unfolded: "See more")
    h.querySelector('.players').onclick = (e) => { e.currentTarget.blur(); this.emit('roster'); };
    // (the count of the relics found, always in sight: pressed, it says what they are and what finding them all gives)
    this.relicsEl = h.querySelector('.relics'); this.relicCard = h.querySelector('.relic-card');
    this.relicsEl.onclick = (e) => { e.currentTarget.blur(); this.emit('relics'); };
    for (const ev of ['mousedown', 'touchstart']) this.relicsEl.addEventListener(ev, (e) => e.stopPropagation());
    this.rosterEl.querySelector('.close').onclick = () => this.closeRoster();
    this.rosterEl.querySelector('.see-as').onclick = () => { this.closeRoster(); this.emit('visitorview', true); };
    this.rosterEl.querySelector('.wear').onclick = () => this.emit('badge');
    // (the administrator's alone: the robots the fair runs itself — net/Regulars.js — listed here or not, drawn on the maps or not)
    this.rosterEl.querySelector('.bots-list').onclick = () => this.emit('bots', 'list');
    this.rosterEl.querySelector('.bots-map').onclick = () => this.emit('bots', 'map');
    h.querySelector('.as-visitor').onclick = (e) => { e.currentTarget.blur(); this.emit('visitorview', false); };
    // what is said while the page is in the background is still received: the title of the tab counts it, and
    // a line in the log marks where one had stopped reading
    this._away = 0;
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { this._away = 0; document.title = this._title || document.title; } });
    this.rosterEl.onclick = (e) => { if (e.target === this.rosterEl) this.closeRoster(); };
    this.bannerEl = h.querySelector('.banner');
    // (another tab of this browser plays: this one says so, and takes the game back on a click — app/OneTab.js)
    this.elsewhereEl = h.querySelector('.elsewhere');
    this.elsewhereEl.querySelector('.play-here').onclick = () => this.emit('playhere');
    // (while it is shown, the keys are its own: Enter or Space play here, the others do nothing to the paused game —
    // nor to the shop or a card left open under it. Listened to from the start, before any of theirs, so that it is
    // the first to hear a key and the others never do)
    this._elsewhereKeys = (e) => {
      if (this.elsewhereEl.hidden) return;
      if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return; // (the browser's own: reload, full screen…)
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.type === 'keydown' && (e.key === 'Enter' || e.key === ' ') && !e.repeat) this.emit('playhere');
    };
    for (const type of ['keydown', 'keyup']) addEventListener(type, this._elsewhereKeys, true);
    this.sightEl = h.querySelector('.sight');
    this.gaugeEl = h.querySelector('.gauge');
    // prevent clicks on the interface from reaching the 3D view
    for (const n of [this.panel, this.emotes, h.querySelector('.chooser'), this.rosterEl, h.querySelector('.players')]) for (const ev of ['mousedown', 'touchstart', 'wheel']) n.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    // the visitor's own speech bubble (the others have their name tag)
    this.selfTag = el('div', 'tag self');
    this.selfTag.style.display = 'none';
    this.tagsEl.append(this.selfTag);
  }

  // ---------- the shop: what the hats and the jetpack cost, while they are sold
  /**
   * The account, in the settings: for a guest, what an account is for and the buttons to make one or sign
   * in; for who is signed in, their name and the way out. `available`: is there a server to keep accounts?
   * 'account' is emitted with 'create', 'login', 'reset', 'logout' — or 'email' (`mail`: the server can send
   * e-mails; `email`: the address of the account, most of it hidden).
   */
  setAccount({ name = null, available = false, mail = false, email = '', google = false, viaGoogle = false, passwordless = false, invited = false } = {}) {
    const box = this.hud.querySelector('.acct'), info = box.querySelector('.acct-info'), acts = box.querySelector('.acct-acts');
    box.hidden = !available;
    acts.textContent = '';
    const act = (label, what, cls = '') => { const b = el('button', cls); b.type = 'button'; b.textContent = label; b.onclick = () => { this.panel.classList.remove('on'); this.emit('account', what); }; acts.append(b); return b; };
    // (Google's own G, in its four colours, before the words of a button that leads to Google)
    const withG = (b) => { b.classList.add('with-g'); b.insertAdjacentHTML('afterbegin', GOOGLE_G); return b; };
    info.textContent = '';
    if (name) {
      info.append('Signed in as ', el('b', '', ''), '. What you buy, your days in a row and the look of your robot follow you to any browser you sign in from.');
      info.querySelector('b').textContent = name;
      act('Sign out', 'logout');
      // (an account Google opens, without a password of its own: there is no password to forget, and none to ask
      // for before its address is changed)
      if (viaGoogle) info.append(passwordless ? ' You sign in to it with Google: it has no password.' : ' You can also sign in to it with Google.');
      // (made with a name and an address: its password is still to be chosen, with the link that was mailed)
      if (!viaGoogle && passwordless && email) { info.append(invited ? ` It has no password yet: a link to choose one was mailed to ${email}.` : ` It has no password yet: "Forgot the password" mails a code to ${email}.`); act('Send the link again', 'invite', 'quiet'); }
      if (mail && !passwordless) {
        info.append(email ? ` If you forget the password, a code can be mailed to ${email}.` : ' No e-mail is kept for it: with one, a code can be mailed to you if you forget the password.');
        act(email ? 'Change the e-mail' : 'Add an e-mail', 'email', 'quiet');
      }
      if (google && !viaGoogle) withG(act('Sign in with Google too', 'google', 'quiet'));
    } else {
      info.textContent = mail ? 'You are playing as a guest: what you buy and earn is kept in this browser only. An account — a name and an e-mail, nothing else — keeps it wherever you sign in.' : 'You are playing as a guest: what you buy and earn is kept in this browser only. An account — a name and a password, nothing else — keeps it wherever you sign in.';
      act('Create an account', 'create', 'main');
      act('Sign in', 'login');
      if (google) withG(act('Continue with Google', 'google', 'google'));
      act('Forgot the password', 'reset', 'quiet');
    }
  }
  /** Everything that opens over the game is closed (something else is about to take the screen). */
  closeAll() { this.panel.classList.remove('on'); this.emotes.classList.remove('on'); this.toggleBigMap(false); this.closeRoster(); this.toggleChat(false); this._lowGoes(); }
  /** Whoever has the box of fireworks gets a button for it in the emotes. */
  setFireworks(on) { this.emotes.classList.toggle('fireworks', !!on); }
  /** Whoever holds the Game Pass gets a button for their quad there. */
  setQuad(on) { this.emotes.classList.toggle('quad', !!on); }
  /** The mushroom cloud of those who found every relic: how many they found, of how many (it says so until they have them all). */
  setMushroom(found, total) {
    const b = this.emotes.querySelector('[data-mushroom]');
    b.textContent = found >= total ? '☢ Mushroom cloud' : `☢ Mushroom cloud — find the ${total} relics (${found} found)`;
    b.classList.toggle('locked', found < total);
    this._relics = { found, total };
    if (this.relicsEl) { this.relicsEl.hidden = !(total > 0); this.relicsEl.querySelector('.n').textContent = `${found} / ${total}`; this.relicsEl.classList.toggle('done', total > 0 && found >= total); }
    const card = this.emotes.querySelector('.zoo .beast.cloud');
    if (card) this._cloudCard(card);
  }
  /**
   * A relic was found for the first time: the count, large, in the middle of the screen for a few seconds — one
   * dot for each relic there is, those found filled — and the small count at the top left gives a start.
   */
  relicFound(found, total) {
    const c = this.relicCard, pips = c.querySelector('.pips');
    c.querySelector('small').textContent = found >= total ? 'The last relic — you found them all' : 'Relic found';
    c.querySelector('b').textContent = `${found} of ${total}`;
    pips.textContent = '';
    for (let i = 0; i < total; i++) pips.append(el('i', i < found ? (i === found - 1 ? 'on new' : 'on') : ''));
    c.classList.add('show');
    clearTimeout(this._trc);
    this._trc = setTimeout(() => c.classList.remove('show'), 9000);
    this.relicsEl.classList.remove('bump'); void this.relicsEl.offsetWidth; this.relicsEl.classList.add('bump');
  }
  /** The tile of the mushroom cloud, after the animals of light: locked — its picture greyed — until every relic is found. */
  _cloudCard(c) {
    const { found = 0, total = 0 } = this._relics || {}, mine = total > 0 && found >= total;
    c.className = `beast cloud ${mine ? 'owned' : 'locked next'}`;
    c.querySelector('small').textContent = mine ? 'Yours · play it' : `${found} of ${total} relics`;
    c.title = mine ? '/mushroom' : `The mushroom cloud is for those who find the ${total} relics of the world before: ${found} found, ${total - found} to go. Look for what does not belong here.`;
  }
  /** A dot on the icon of the shop while something is sold there. */
  setShop(open) { this.hud.querySelector('.shop-icon').classList.toggle('selling', !!open); }

  /**
   * A few things to fill in. `fields`: [{ key, label, value, max, hint, type: 'text' | 'file' }]. Resolves to
   * { key: text (a File, or null, for a file) }, or to null when the visitor gives up.
   *
   * A text field may be a first step that fills the others in — `fill: { label, hint, busy, enter, run }`: its row is
   * shown first, set apart, with a button (`label`) and a line under it (`hint`, then what `run` says). `run(text)`
   * resolves to { error } or to { say, value (what the field itself should read), values: { key: text }, files:
   * { key: File }, from: { key: a word for where it was found } }: the fields named are filled — each still the
   * visitor's to change, each saying where what it holds came from until it is touched —, a file as if it had been
   * chosen by hand, with a look at it. Pressed again, it takes back what it had put there and nobody touched, where
   * it finds nothing this time. Nothing leaves the form before it is saved. (`enter`: the Enter key in that field
   * presses the button rather than saving, while what it holds has not been read yet.) The fields keep their order
   * in the page whichever is shown first: what fills a form in by their place — the tests — is not disturbed.
   */
  form(title, lead, fields, save = 'Save') {
    const box = this.hud.querySelector('.chooser'), list = box.querySelector('.list'), close = box.querySelector('.close');
    this._choice?.(null);
    this._lowGoes(); // (a proposal at the bottom would lie over its fields)
    box.querySelector('h2').textContent = title;
    box.querySelector('.lead').textContent = lead || '';
    list.textContent = '';
    list.classList.add('fields');
    close.textContent = 'Cancel';
    this.panel.classList.remove('on'); this.emotes.classList.remove('on'); this.toggleBigMap(false);
    this.input.exitLock();
    return new Promise((resolve) => {
      const inputs = {}, names = {}, found = {}, given = new Set(), looks = [], steps = [];
      const done = (v) => { this._choice = null; box.classList.remove('on'); list.classList.remove('fields'); close.textContent = 'Stay here'; box.onclick = null; for (const u of looks.splice(0)) URL.revokeObjectURL(u); resolve(v); };
      this._choice = done;
      /** Where what a field holds came from, said beside its name ('': it says nothing any more). */
      const tag = (key, word) => { names[key].querySelector('.from')?.remove(); if (word) { const t = el('em', 'from'); t.textContent = word; names[key].append(t); } };
      /** A field touched by hand is the visitor's own: no longer what a first step put there. */
      const own = (key) => { given.delete(key); tag(key, ''); };
      const unlook = (row) => { row.querySelector('.found')?.remove(); row.classList.remove('looked'); };
      /** A picture put in a file field as if it had been chosen — or kept beside it, where a browser will not have that —, with a look at it (null: it is taken back). */
      const give = (key, file) => {
        const input = inputs[key], row = input.parentNode;
        found[key] = file;
        unlook(row);
        if (!file) { input.value = ''; return; }
        try { const hold = new DataTransfer(); hold.items.add(file); input.files = hold.files; } catch { /* kept beside the field */ }
        const pic = el('img', 'found'), src = URL.createObjectURL(file);
        looks.push(src);
        pic.alt = ''; pic.src = src;
        row.classList.add('looked');
        row.append(pic);
      };
      for (const f of fields) {
        const row = el('label'), name = el('span'), input = el('input');
        name.textContent = f.label;
        if (f.type === 'file') { input.type = 'file'; input.accept = 'image/png,image/jpeg,image/webp'; input.addEventListener('change', () => { found[f.key] = null; unlook(row); own(f.key); }); }
        else if (f.type === 'color') { input.type = 'color'; input.value = /^#[0-9a-f]{6}$/i.test(f.value || '') ? f.value : '#fbf7ec'; }
        else if (f.type === 'password') { input.type = 'password'; input.maxLength = 100; input.autocomplete = f.fresh ? 'new-password' : 'current-password'; }
        else { input.type = 'text'; input.maxLength = f.max || 60; input.value = f.value || ''; input.autocomplete = 'off'; input.spellcheck = false; if (f.hint) input.placeholder = f.hint; input.addEventListener('input', () => own(f.key)); }
        row.append(name, input);
        inputs[f.key] = input; names[f.key] = name;
        if (!f.fill || input.type !== 'text') { list.append(row); continue; }
        // the first step: this field, a button, and a line that says what the button does — then what it found
        const step = el('div', 'fill'), go = el('button', 'pull'), said = el('p', 'said');
        go.type = 'button'; go.textContent = f.fill.label;
        said.setAttribute('aria-live', 'polite'); said.textContent = f.fill.hint || '';
        step.append(row, go, said);
        list.append(step);
        const first = { key: f.key, go, enter: !!f.fill.enter, read: null, busy: false };
        first.press = async () => {
          if (first.busy) return;
          // (the button is not switched off while it works: it would let go of the keyboard, and the keys would go to the game)
          first.busy = true; go.classList.add('busy'); go.setAttribute('aria-busy', 'true'); said.className = 'said'; said.textContent = f.fill.busy || '…';
          let got = null;
          try { got = await f.fill.run(input.value.trim()); } catch { got = null; }
          if (this._choice !== done) return; // (the form was closed meanwhile)
          first.busy = false; go.classList.remove('busy'); go.removeAttribute('aria-busy');
          if (!got || got.error) { said.classList.add('wrong'); said.textContent = got?.error || 'That did not work. Fill it in by hand.'; return; }
          if (typeof got.value === 'string' && got.value) input.value = got.value.slice(0, input.maxLength);
          first.read = input.value.trim();
          const values = got.values || {}, files = got.files || {};
          // (what an earlier press put there, and nobody touched since, goes when this one found nothing for it)
          for (const k of [...given]) if (!(inputs[k].type === 'file' ? files[k] : values[k])) { if (inputs[k].type === 'file') give(k, null); else inputs[k].value = ''; own(k); }
          for (const [k, v] of Object.entries(values)) if (inputs[k] && inputs[k].type === 'text' && k !== f.key && v) { inputs[k].value = String(v).slice(0, inputs[k].maxLength); given.add(k); tag(k, got.from?.[k]); }
          for (const [k, file] of Object.entries(files)) if (inputs[k] && inputs[k].type === 'file' && file) { give(k, file); given.add(k); tag(k, got.from?.[k]); }
          said.textContent = got.say || '';
        };
        go.onclick = (e) => { e.stopPropagation(); first.press(); };
        steps.push(first);
      }
      const ok = el('button', 'save');
      ok.type = 'button'; ok.textContent = save;
      const send = () => done(Object.fromEntries(fields.map((f) => [f.key, f.type === 'file' ? inputs[f.key].files[0] || found[f.key] || null : f.type === 'password' ? inputs[f.key].value : inputs[f.key].value.trim()])));
      ok.onclick = (e) => { e.stopPropagation(); send(); };
      for (const f of fields) if (f.type !== 'file') inputs[f.key].addEventListener('keydown', (e) => {
        const first = steps.find((st) => st.key === f.key), text = inputs[f.key].value.trim();
        if (e.key === 'Enter') { e.preventDefault(); if (first?.enter && text && text !== first.read) first.press(); else send(); } else if (e.key === 'Escape') { e.preventDefault(); done(null); }
        e.stopPropagation();
      });
      list.append(ok);
      // (a first step is shown first but stands where its field does: the Tab key is made to follow what is seen)
      if (steps.length) { let n = 1; for (const st of steps) { inputs[st.key].tabIndex = n++; st.go.tabIndex = n++; } for (const f of fields) if (!steps.some((st) => st.key === f.key)) inputs[f.key].tabIndex = n++; ok.tabIndex = n; }
      close.onclick = (e) => { e.stopPropagation(); done(null); };
      box.onclick = (e) => { if (e.target === box) done(null); };
      box.classList.add('on');
      inputs[(steps[0] || fields[0]).key]?.focus();
    });
  }

  // ---------- a list to choose from (the sky villages)
  /**
   * Shows `items` ([{ label, note, color: [r, g, b] }]) under a title; resolves to the index chosen, or to
   * null when the visitor closes the list (button, Escape, click outside). `o.rows`: one under the other, each
   * saying all it has to say (the orders of a game: their notes are sentences); `o.close`: what the button that
   * closes the list says.
   */
  choose(title, lead, items, o = {}) {
    const box = this.hud.querySelector('.chooser'), list = box.querySelector('.list'), close = box.querySelector('.close');
    this._choice?.(null);
    this._lowGoes();
    box.querySelector('h2').textContent = title;
    box.querySelector('.lead').textContent = lead || '';
    list.textContent = '';
    list.classList.toggle('rows', !!o.rows);
    if (o.close) close.textContent = o.close;
    this.panel.classList.remove('on'); this.emotes.classList.remove('on'); this.toggleBigMap(false);
    this.input.exitLock(); // the list is clicked: the pointer must be free
    return new Promise((resolve) => {
      const done = (i) => { this._choice = null; box.classList.remove('on'); list.classList.remove('rows'); close.textContent = 'Stay here'; box.onclick = null; resolve(i); };
      this._choice = done;
      items.forEach((it, i) => {
        const b = el('button');
        b.type = 'button';
        const dot = el('i');
        if (it.color) dot.style.background = `rgb(${it.color.map((c) => Math.round(Math.min(1, c * 1.2) * 255)).join(',')})`;
        const text = el('span');
        text.append(el('b', '', ''), el('small', '', ''));
        text.firstChild.textContent = it.label;
        text.lastChild.textContent = it.note || '';
        b.append(dot, text);
        b.onclick = (e) => { e.stopPropagation(); done(i); };
        list.append(b);
      });
      box.querySelector('.close').onclick = (e) => { e.stopPropagation(); done(null); };
      box.onclick = (e) => { if (e.target === box) done(null); };
      box.classList.add('on');
      list.scrollTop = 0;
    });
  }
  get choosing() { return !!this._choice; }
  closeChoice() { this._choice?.(null); }

  /**
   * The sponsors of the fair, one under the other, as one reads a list of thanks: their rank (the first three
   * in gold, silver and bronze), their logo — or their initials, on a colour of their own —, their name, the line
   * under it, where they are and their site, and what they put in. `rows`: what app/thanks.js ranks — [{ name,
   * tagline, logo, where, site, clicks, url, figure, unit, note }]. Resolves to the index of the one picked (its
   * site is then opened), or to null when the list is closed (button, Escape, click outside). Nothing a sponsor
   * wrote is read as HTML.
   */
  thanks(title, lead, rows) {
    const box = this.hud.querySelector('.chooser'), list = box.querySelector('.list'), close = box.querySelector('.close');
    this._choice?.(null);
    this._lowGoes();
    box.querySelector('h2').textContent = title;
    box.querySelector('.lead').textContent = lead || '';
    list.textContent = '';
    list.classList.add('thanks');
    close.textContent = 'Close';
    this.panel.classList.remove('on'); this.emotes.classList.remove('on'); this.toggleBigMap(false);
    this.input.exitLock(); // the list is clicked: the pointer must be free
    const words = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
    return new Promise((resolve) => {
      const done = (i) => { this._choice = null; box.classList.remove('on'); list.classList.remove('thanks'); close.textContent = 'Stay here'; box.onclick = null; resolve(i); };
      this._choice = done;
      rows.forEach((r, i) => {
        const b = el('button', `sp${i < 3 ? ` top top${i + 1}` : ''}${r.url ? '' : ' nosite'}`);
        b.type = 'button';
        b.title = r.url ? `Open ${r.site || 'their site'}` : 'No site given';
        // (the logo; or the initials, on a colour drawn from the name, when there is none or it does not load)
        const mark = el('span', 'mark');
        const initials = () => {
          let h = 0;
          for (const c of String(r.name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
          mark.textContent = '';
          mark.classList.add('mono');
          mark.style.background = `hsl(${h % 360} 52% 40%)`;
          mark.append(words('span', '', String(r.name).trim().split(/\s+/).slice(0, 2).map((w) => [...w][0] || '').join('').toUpperCase()));
        };
        if (r.logo) { const img = document.createElement('img'); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer'; img.src = r.logo; img.onerror = initials; mark.append(img); } else initials();
        const who = el('span', 'who');
        who.append(words('span', 'name', r.name));
        if (r.tagline) who.append(words('span', 'line', r.tagline));
        const meta = [r.where, r.url ? `${r.site} ↗${r.clicks ? ` · ${r.clicks} click${r.clicks === 1 ? '' : 's'}` : ''}` : ''].filter(Boolean).join(' · ');
        if (meta) who.append(words('span', 'meta', meta));
        const gives = el('span', 'gives');
        if (r.figure) gives.append(words('span', 'figure', r.figure));
        if (r.unit || r.note) gives.append(words('span', 'unit', r.figure ? [r.unit, r.note].filter(Boolean).join(' · ') : r.note));
        b.append(words('span', 'rank', String(i + 1)), mark, who, gives);
        b.onclick = (e) => { e.stopPropagation(); done(i); };
        list.append(b);
      });
      close.onclick = (e) => { e.stopPropagation(); done(null); };
      box.onclick = (e) => { if (e.target === box) done(null); };
      box.classList.add('on');
      list.scrollTop = 0;
    });
  }

  // ---------- emotes, settings
  /**
   * The emotes offered: [{ index, id, label, clip | move | rank, days, locked }] (see EMOTE_LIST). The animals of
   * light are shown with the number of days in a row that earns them; `days`: where the visitor stands.
   */
  setEmotes(list, days = 1) {
    this._emoteIds = Object.fromEntries(list.map((e) => [e.id, e.index]));
    const box = this.emotes;
    box.querySelectorAll('.group').forEach((n) => n.remove());
    const ranks = list.filter((e) => e.rank).sort((a, b) => a.days - b.days);
    // (what one reaches for most comes first: a wave, a dance; then the cheers; the animals of light under them)
    const groups = [
      ['Say it with a gesture', list.filter((e) => e.clip)],
      ['Cheer on', list.filter((e) => e.move)],
    ];
    for (const [title, items] of groups) {
      if (!items.length) continue;
      const g = el('div', `group${items[0].rank ? ' rank' : ''}`);
      if (title) g.append(el('h4', '', title));
      const row = el('div', 'set');
      for (const e of items) {
        const b = el('button');
        b.type = 'button';
        b.textContent = e.label;
        b.title = e.rank ? (e.locked ? `Comes on day ${e.days} in a row: ${Math.max(1, e.days - days)} more to go` : `/${e.id} — yours`) : `/${e.id}`;
        if (e.rank) b.append(el('small', '', e.locked ? `Day ${e.days}` : '✓ yours'));
        if (e.locked) b.classList.add('locked');
        b.onclick = () => { this.emit('emote', e.index); box.classList.remove('on'); };
        row.append(b);
      }
      g.append(row);
      box.append(g);
    }
    if (ranks.length) box.append(this._zoo(ranks, days));
  }
  /**
   * The animals of light: what they are, where the visitor stands, and a tile for each — a picture of those
   * that are theirs and of the next one to come (still locked); the others are not shown before their day.
   */
  _zoo(ranks, days) {
    const g = el('div', 'group rank'), zoo = el('div', 'zoo');
    g.append(this._streak(ranks, days));
    const next = ranks.find((e) => e.locked);
    this._zooTiles = [];
    for (const e of ranks) {
      const known = !e.locked || e === next, b = el('button', `beast${e.locked ? ' locked' : ' owned'}${e === next ? ' next' : ''}${known ? '' : ' unknown'}`);
      b.type = 'button';
      const pic = el('span', 'pic');
      if (!known) pic.textContent = '?';
      b.append(pic, el('b', '', known ? e.label : '???'), el('small', '', e.locked ? (e === next ? `Day ${e.days} · ${Math.max(1, e.days - days)} to go` : `Day ${e.days}`) : 'Yours · play it'));
      b.title = e.locked ? (e === next ? `The ${e.label.toLowerCase()} comes on day ${e.days} in a row: ${Math.max(1, e.days - days)} more to go` : `Comes on day ${e.days} in a row`) : `/${e.id}`;
      b.onclick = () => { this.emit('emote', e.index); this.emotes.classList.remove('on'); };
      zoo.append(b);
      if (known) this._zooTiles.push({ kind: e.rank, pic });
    }
    // after the animals, the mushroom cloud, of light too: earned by finding every relic of the world before, not by
    // days in a row (its picture is shown, greyed, until then: one sees what one is looking for)
    const cloud = el('button', 'beast cloud'), cpic = el('span', 'pic');
    cloud.type = 'button';
    cloud.append(cpic, el('b', '', 'Mushroom'), el('small'));
    cloud.onclick = () => { this.emit('mushroom'); this.emotes.classList.remove('on'); };
    this._cloudCard(cloud);
    zoo.append(cloud);
    this._zooTiles.push({ kind: 'mushroom', pic: cpic });
    g.append(zoo);
    if (this.emotes.classList.contains('on')) this._zooPictures();
    return g;
  }
  /** The pictures of the tiles, drawn the first time the panel is looked at (the game says how: setRankPicture). */
  _zooPictures() {
    if (!this._rankPicture) return;
    this._rankCanvas ||= new Map();
    for (const t of this._zooTiles || []) {
      if (t.pic.firstChild) continue;
      if (!this._rankCanvas.has(t.kind)) { let c = null; try { c = this._rankPicture(t.kind); } catch { c = null; } this._rankCanvas.set(t.kind, c); }
      const c = this._rankCanvas.get(t.kind);
      if (!c) continue;
      const copy = document.createElement('canvas');
      copy.width = c.width; copy.height = c.height;
      copy.getContext('2d').drawImage(c, 0, 0);
      t.pic.append(copy);
    }
  }
  /** How a picture of an animal of light is had: fn(kind) → a canvas (or null). */
  setRankPicture(fn) { this._rankPicture = fn; }

  // What the animals of light are and how one earns them: the days in a row so far, the next animal, how far along.
  _streak(ranks, days) {
    const box = el('div', 'streak'), count = el('div', 'count'), about = el('div', 'about');
    count.append(el('b', '', String(days)), el('span', '', days === 1 ? 'day in a row' : 'days in a row'));
    const next = ranks.find((e) => e.locked), last = [...ranks].reverse().find((e) => !e.locked);
    const from = last ? Math.min(days, last.days) : 1, to = next ? next.days : from;
    const bar = el('div', 'bar'), fill = el('i');
    fill.style.width = `${next ? Math.round(100 * Math.min(1, Math.max(0.04, (days - from) / Math.max(1, to - from)))) : 100}%`;
    bar.append(fill);
    const line = el('p', 'next');
    if (next) { const left = Math.max(1, next.days - days); line.append('Next: the ', el('b', '', next.label), ` on day ${next.days} — come back `, el('b', '', left === 1 ? 'tomorrow' : `${left} more days`), left === 1 ? '' : ' in a row'); }
    else line.append('Every animal is yours. Show them off!');
    about.append(el('h4', '', 'Animals of light'), el('p', '', 'The most beautiful emotes of the fair: a ring of light opens above you and the animal comes alive in it for a few seconds, for everybody around to see. Visit every day: each day in a row calls a new one. Miss a day and the count starts again at 1.'), bar, line);
    box.append(count, about);
    return box;
  }
  /** The emote on key `i` (0 = the key 1): its number, or -1. */
  quickEmote(i) { return this._emoteIds?.[QUICK[i]] ?? -1; }

  /** { sound, music }, each 0..1. */
  setVolume(volume) { this.hud.querySelectorAll('[data-vol]').forEach((r) => { r.value = String(Math.round((volume[r.dataset.vol] ?? 0) * 100)); }); }
  setSettings(settings) {
    // (the weather where one is: its switch is off for who may not have it — a thing of the Game Pass: setWeather)
    this.hud.querySelectorAll('[data-set]').forEach((b) => b.setAttribute('aria-pressed', String(!!settings[b.dataset.set] && !(b.dataset.set === 'weather' && this._weatherShut))));
    this._settings = settings;
  }
  /** The screen whitens (0: not at all, 1: wholly): the flash of the big red button. */
  setFlash(v) {
    v = v < 0.01 ? 0 : Math.min(1, v);
    if (v === this._flash) return;
    this._flash = v;
    const f = (this._flashEl ||= this.root.querySelector('.flash'));
    f.style.opacity = String(v);
    f.style.display = v ? 'block' : 'none';
  }
  /** An administrator has the "important" channel of the chat. */
  setAdmin(on) {
    this._admin = !!on;
    if (!on && this.chatChannel === 'important') this._channel('all');
    this.bigEl.querySelector('.legend span').textContent = on ? 'Administrator: click a spot to go there · outside the map to close' : 'Click anywhere to close';
    this.bigEl.classList.toggle('goto', !!on);
    this.panel.querySelector('.admin-shows').hidden = !on;
  }
  /** The administrator is looking at the game as a visitor sees it: a pill says so, and brings them back. */
  setVisitorView(on) { this.hud.querySelector('.as-visitor').hidden = !on; }
  /**
   * The preview of a fair gone viral is on (main.js): a striped banner at the top left says so — `text` ('' takes it
   * away) — with the way out, `leave` (the same address without ?crowd).
   */
  setPreview(text, leave = './') {
    const b = this.hud.querySelector('.preview-on');
    b.hidden = !text;
    b.querySelector('.what').textContent = text;
    b.querySelector('.leave').setAttribute('href', leave);
  }
  /**
   * "The weather where you are", in the settings: offered or not (the owner's switch, or an administrator: main.js) —
   * and `may` this visitor switch it on? It comes with the Game Pass: who does not hold it sees the setting, marked
   * so, its switch off; pressing it shows the pass (main.js: 'setting').
   */
  setWeather(offered, may = offered) {
    const box = this.panel.querySelector('.weather-box'), shut = offered && !may;
    box.style.display = offered ? '' : 'none';
    box.classList.toggle('locked', shut);
    box.querySelector('.pass-only').hidden = !shut;
    if (shut !== !!this._weatherShut) {
      this._weatherShut = shut;
      this.weatherSay(shut ? 'It comes with the Game Pass.' : '');
      if (this._settings) this.setSettings(this._settings);
    }
  }
  /** …and, while it is on, what it found ("Light rain, 9 °C, a west wind."): said before the line that explains it. */
  weatherSay(now) { this.panel.querySelector('.weather-say b').textContent = now ? `${now} ` : ''; }
  /** May the visitor fly the camera about? (the button disappears otherwise) */
  setFreeCamera(on) { this.cameraBtn.style.display = on ? '' : 'none'; }

  // ---------- who is here
  get rosterOpen() { return this.rosterEl.classList.contains('on'); }
  closeRoster() { this.rosterEl.classList.remove('on'); }
  /**
   * The list of the visitors of the room. people: [{ id, name, color, me, where (a few words) }]; for an
   * administrator, `details` (id → { ip, ua, dev, since, cc, city, admin }), `bans` ([{ kind, key, name,
   * until }]), `admins` ([{ id, name, by, at }]: those who were named) and `visitors` (where people come
   * from: see server/visitors.js) add what only they may see and do: 'kick' (id), 'ban' (id, hours), 'unban'
   * ({ kind, key }), 'promote' (id) and — the owner only — 'demote' (the id of a named administrator) are emitted.
   * `room` ({ name, label }: the one one is in) and `rooms` ([{ name, label, players, quiet }]: the common rooms)
   * list the rooms above the visitors: 'room' (a name) asks to change to it, 'roomlink' (a name) for a link to it.
   */
  showRoster({ people, mode, admin = false, owner = false, details = null, bans = null, admins = null, visitors = null, now = 0, rooms = null, room = null, badge = false, own = null, bots = null }) {
    const box = this.rosterEl, list = box.querySelector('.list'), bansEl = box.querySelector('.bans'), adminsEl = box.querySelector('.admins'), visitorsEl = box.querySelector('.visitors');
    if (!this.rosterOpen) { this.panel.classList.remove('on'); this.emotes.classList.remove('on'); this.toggleBigMap(false); this._lowGoes(); this.input.exitLock(); }
    box.querySelector('h2').textContent = people.length > 1 ? `Who is here — ${people.length} visitors` : 'Who is here';
    box.querySelector('.see-as').hidden = !admin;
    // (an administrator may let it be known: a badge on their name, for everybody around — 'badge' is emitted)
    const wear = box.querySelector('.wear');
    wear.hidden = !admin;
    wear.textContent = badge ? 'Take my ADMIN badge off' : 'Wear the ADMIN badge (everybody around sees it)';
    wear.classList.toggle('on', badge);
    // (`bots`: { n: how many robots of the fair's own are in the room, list, map: are they listed here, drawn on the
    // maps } — for the administrator, while there are any: two buttons to see the visitors alone)
    const botsList = box.querySelector('.bots-list'), botsMap = box.querySelector('.bots-map');
    botsList.hidden = botsMap.hidden = !(admin && bots && bots.n > 0);
    if (bots) {
      botsList.textContent = bots.list ? `Hide the ${bots.n} bots from this list` : `Show the ${bots.n} bots in this list`;
      botsMap.textContent = bots.map ? 'Hide the bots from the maps' : 'Show the bots on the maps';
      botsList.classList.toggle('on', !bots.list); botsMap.classList.toggle('on', !bots.map);
    }
    box.querySelector('.lead').textContent = mode === 'online' ? (admin ? `You are ${owner ? 'the owner' : 'an administrator'}: you also see where each visitor connects from, can put them out, and can name other administrators.` : 'Everyone in this room.')
      : mode === 'local' ? 'No server here: nobody else can be seen.' : 'Offline: nobody else can be seen.';
    list.textContent = '';
    // the rooms: the one one is in, and those one may change to (a click — the page is not loaded again)
    const roomsEl = box.querySelector('.rooms');
    roomsEl.textContent = '';
    if (mode === 'online' && room) {
      const others = (rooms || []).filter((r) => r.name !== room.name);
      const head = el('h3'); head.textContent = others.length ? 'The rooms' : 'Your room';
      roomsEl.append(head);
      const line = (r, here) => {
        const row = el('div', `who room${here ? ' here' : ''}${r.quiet ? ' quiet' : ''}`);
        const text = el('span', 'id'), name = el('b'), small = el('small'), acts = el('span', 'acts'), b = el('button');
        name.textContent = r.label;
        small.textContent = `${r.players === 1 ? '1 visitor' : `${r.players} visitors`}${here ? ' · you are here' : r.quiet ? ' · quiet' : ''}`;
        text.append(name, small);
        b.type = 'button';
        if (here) { b.textContent = 'Copy a link for a friend'; b.title = 'Whoever opens it joins you in this room, if it has room'; b.onclick = () => this.emit('roomlink', r.name); }
        else { b.className = 'good'; b.textContent = 'Go there'; b.title = `Change to ${r.label}: you stay where you stand`; b.onclick = () => { this.closeRoster(); this.emit('room', r.name); }; }
        acts.append(b);
        row.append(text, acts);
        return row;
      };
      roomsEl.append(line({ name: room.name, label: room.label, players: people.length }, true));
      for (const r of others) roomsEl.append(line(r, false));
      if (others.length) { const note = el('p', 'rooms-note'); note.textContent = 'Each room has its own visitors, its own chat and its own big red button. The scores, the shop and the news of the fair are the same in all of them.'; roomsEl.append(note); }
    }
    // A room of one's own (`own`: only while such rooms are switched on — { room: the one this visitor pays for,
    // life (what one costs: for good, once), here: { host } when the room one is in is such a room }): its link and
    // its settings, or — for who has none — a card that says what it is and what it gives; and the way back to the
    // rooms of the fair ('myroom' is emitted with what was asked).
    if (own && mode === 'online') {
      const act = (acts, label, title, what, cls = '') => { const b = el('button', cls); b.type = 'button'; b.textContent = label; b.title = title; b.onclick = () => this.emit('myroom', what); acts.append(b); };
      const line = (title, sub, fill) => { const row = el('div', 'who room mine'), text = el('span', 'id'), name = el('b'), small = el('small'), acts = el('span', 'acts'); name.textContent = title; small.textContent = sub; text.append(name, small); fill(acts); row.append(text, acts); return row; };
      if (own.here) roomsEl.append(line('The rooms of the fair', 'Leave this room for the common ones (the page loads again)', (acts) => act(acts, 'Go back', 'To the rooms everybody shares', 'leave')));
      const head = el('h3'); head.textContent = 'A room of your own';
      roomsEl.append(head);
      const dollars = (cents) => `$${(cents / 100).toFixed(2).replace(/\.00$/, '')}`;
      const r = own.room, good = own.life ? `${dollars(own.life)} once` : '';
      if (r && r.state === 'live') {
        roomsEl.append(line(r.name, `Yours${r.life ? ' for good' : ''} · reached by its link only · up to 50 visitors · ${r.locked ? 'has a password' : 'no password'}`, (acts) => {
          if (!(own.here && own.here.host)) act(acts, 'Go there', 'Opens your room (the page loads again)', 'go', 'good');
          act(acts, 'Copy its link', 'Whoever opens it comes to your room', 'link');
          act(acts, 'Name, password', 'Rename it, or give it a password', 'edit');
          if (r.locked) act(acts, 'No password', 'Take its password away: whoever has the link comes in', 'open');
          act(acts, 'Empty its boards', 'Every score made in your room goes (the world keeps its own)', 'reset');
          if (r.managed) act(acts, 'Subscription', 'Look after what you pay for it — or stop it', 'manage'); // (held by the month since before)
        }));
      } else if (r) {
        roomsEl.append(line(r.name, `Asleep: nobody can enter it. It is kept until ${new Date(r.until).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, then freed.`, (acts) => act(acts, 'Wake it', `Pay for it again${good ? ` (${good}: for good)` : ''}: it wakes as it was`, 'buy', 'good')));
      } else {
        // (none yet: a card — its picture, what it is, what it gives, what it costs)
        const card = el('div', 'room-offer'), art = el('span', 'art'), words = el('div', 'words'), put = (tag, cls, text) => { const e = el(tag, cls); e.textContent = text; return e; };
        art.setAttribute('aria-hidden', 'true');
        if (this.roomArt) { try { art.append(this.roomArt(168, 196)); } catch { /* no picture: the words do */ } }
        const perks = el('ul');
        for (const p of ['Your own high scores: boards that only know your names', 'Up to 50 of you at once — your own chat, your own big red button', 'A password if you want one, and a name of your choice']) perks.append(put('li', '', p));
        const prices = el('p', 'prices');
        if (good) prices.append(put('span', 'good', `${good} — yours for good`));
        const acts = el('span', 'acts');
        act(acts, 'See it in the shop', 'A room of your own: paid once, yours for good', 'buy', 'good');
        words.append(put('b', '', 'Friends only'), put('p', 'lead', 'The whole oasis for your people — friends, a team, the viewers of a stream. Nobody walks in: you give its link to whoever you like.'), perks, prices, acts);
        card.append(art, words);
        roomsEl.append(card);
      }
    }
    const ago = (t) => { const m = Math.max(0, Math.round((now - t) / 60000)); return m < 1 ? 'just arrived' : m < 60 ? `here for ${m} min` : `here for ${Math.floor(m / 60)} h ${m % 60} min`; };
    for (const p of people) {
      const row = el('div', `who visitor${p.me ? ' me' : ''}`);
      const line = el('div', 'line');
      const dot = el('i'); dot.style.background = hex(p.color);
      const text = el('span', 'id');
      const name = el('b'); name.textContent = p.me ? `${p.name} (you)` : p.name;
      // (a robot the fair runs itself — net/Regulars.js: said to the administrator alone)
      if (p.bot) { const badge = el('em', 'rank'); badge.textContent = 'bot'; badge.title = 'One of the regulars: a robot the fair runs itself (the switch "The regulars")'; name.append(' ', badge); }
      const where = el('small'); where.textContent = p.where || '';
      text.append(name, where);
      line.append(dot, text);
      row.append(line);
      const d = details?.get(p.id);
      if (admin && d) {
        if (d.cc) name.prepend(flagOf(d.cc), ' ');
        if (d.admin) { const badge = el('em', 'rank'); badge.textContent = d.admin === 'owner' ? 'owner' : 'admin'; name.append(' ', badge); }
        if (d.muted) { const hush = el('em', 'rank muted'); hush.textContent = 'muted'; hush.title = 'Kept out in silence: nobody hears them, and they do not know'; name.append(' ', hush); }
        const place = d.cc ? `${d.city ? `${d.city}, ` : ''}${countryName(d.cc)}` : '';
        if (place) where.textContent = `${p.where ? `${p.where} · ` : ''}${place}`;
        // what they connect with, as three small pictures: the browser, the system, the kind of device
        const kinds = agentKinds(d.ua), agent = el('span', 'agent');
        agent.title = describeAgent(d.ua);
        agent.innerHTML = `${AGENT[kinds.browser]}${AGENT[kinds.os]}${AGENT[kinds.device]}`;
        // …and everything that is known, to the letter, unfolded by "See more"
        const open = this.rosterOpen_.has(p.id), see = el('button', 'seemore');
        see.type = 'button'; see.textContent = open ? 'See less' : 'See more'; see.setAttribute('aria-expanded', String(open));
        line.append(agent, see);
        const more = el('small', 'more');
        more.hidden = !open;
        more.textContent = `${place ? `${place} · ` : ''}${d.ip || 'address unknown'} · ${describeAgent(d.ua)}${d.dev ? ` · device ${d.dev.slice(0, 8)}…` : ''} · ${ago(d.since)}`;
        const facts = el('span', 'facts');
        for (const [label, value] of [['Address', d.ip], ['Browser says', d.ua], ['Browser identifier', d.dev], ['In this room', ago(d.since)]]) {
          if (!value) continue;
          const fact = el('span'); const what = el('em'); what.textContent = label;
          fact.append(what, String(value));
          facts.append(fact);
        }
        more.append(facts);
        see.onclick = () => {
          const on = more.hidden;
          more.hidden = !on; row.classList.toggle('open', on);
          if (on) this.rosterOpen_.add(p.id); else this.rosterOpen_.delete(p.id);
          see.textContent = on ? 'See less' : 'See more'; see.setAttribute('aria-expanded', String(on));
        };
        row.classList.toggle('open', open);
        if (!p.me) {
          const acts = el('span', 'acts');
          const act = (label, title, fn, cls = '') => { const b = el('button', cls); b.type = 'button'; b.textContent = label; b.title = title; b.onclick = fn; acts.append(b); };
          act('Go to', 'Be carried next to them', () => { this.closeRoster(); this.emit('goto', { id: p.id }); }, 'good');
          if (d.dev) act('Gift', 'Give them something from the shop, or the Game Pass for a while', () => { this.closeRoster(); this.emit('gift', { id: p.id, name: p.name, dev: d.dev }); }, 'good');
          if (!d.admin) act('Make admin', 'Name them an administrator: their browser keeps a key of its own', () => this.emit('promote', p.id), 'good');
          if (d.admin !== 'owner' || owner) { // (nobody but the owner puts the owner out)
            // (in silence: they stay and notice nothing — nobody reads them, their scores and what they sponsor show to them alone)
            if (!d.muted) act('Mute', 'Keep out in silence, for good: they play on and notice nothing, but nobody hears them (lift it under "Kept out")', () => this.emit('ban', p.id, 0, true));
            act('Kick', 'Put out of the room (they can come back)', () => this.emit('kick', p.id));
            act('Ban 1 h', 'Keep out for an hour (address and device)', () => this.emit('ban', p.id, 1));
            act('Ban 1 day', 'Keep out for a day', () => this.emit('ban', p.id, 24));
            act('Ban for good', 'Keep out until the ban is lifted', () => this.emit('ban', p.id, 0));
          }
          row.append(acts);
        }
        row.append(more);
      } else if (own?.here?.host && !p.me) {
        // (the owner of a room of their own puts a visitor out — an administrator has more than that, above)
        const acts = el('span', 'acts'), b = el('button');
        b.type = 'button'; b.textContent = 'Put out'; b.title = 'Out of your room — and not back for an hour'; b.onclick = () => this.emit('putout', p.id);
        acts.append(b);
        row.append(acts);
      }
      list.append(row);
    }
    // the administrators who were named (the owner takes the title away)
    adminsEl.textContent = '';
    if (admin && admins && admins.length) {
      adminsEl.append(el('h3', '', `Administrators — ${admins.length} named`));
      for (const a of admins) {
        const row = el('div', 'who');
        const text = el('span');
        const name = el('b'); name.textContent = a.name || '?';
        const what = el('small'); what.textContent = `named by ${a.by || '?'} · ${new Date(a.at).toLocaleDateString()}`;
        text.append(name, what);
        row.append(text);
        if (owner) {
          const off = el('button'); off.type = 'button'; off.textContent = 'Remove'; off.title = 'They are an administrator no more'; off.onclick = () => this.emit('demote', a.id);
          const acts = el('span', 'acts'); acts.append(off);
          row.append(acts);
        }
        adminsEl.append(row);
      }
    }
    // where the visitors come from
    visitorsEl.textContent = '';
    if (admin && visitors && visitors.days) {
      const sum = (n) => visitors.days.slice(0, n).reduce((t, d) => t + (d.u || 0), 0), today = visitors.days.find((d) => d.day === visitors.today);
      visitorsEl.append(el('h3', '', 'Visitors'));
      const tiles = el('div', 'tiles');
      for (const [label, value] of [['Today', today?.u || 0], ['7 days', sum(7)], ['30 days', sum(30)], ['Page loads today', today?.n || 0]]) { const t = el('div', 'tile'); t.append(el('b', '', String(value)), el('small', '', label)); tiles.append(t); }
      visitorsEl.append(tiles);
      if (visitors.countries?.length) {
        const top = visitors.countries[0].n || 1, grid = el('div', 'countries');
        for (const c of visitors.countries.slice(0, 12)) {
          const row = el('div', 'country'), bar = el('i'), label = el('span');
          bar.style.width = `${Math.max(3, Math.round((100 * c.n) / top))}%`;
          label.append(flagOf(c.cc), ` ${countryName(c.cc)}`);
          row.append(label, el('b', '', String(c.n)), bar);
          grid.append(row);
        }
        visitorsEl.append(el('h3', '', 'Where from (30 days)'), grid);
      }
      if (visitors.recent?.length) {
        visitorsEl.append(el('h3', '', 'Latest visits'));
        const since = (t) => { const m = Math.max(0, Math.round((visitors.now - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`; };
        for (const r of visitors.recent.slice(0, 40)) {
          const row = el('div', 'who'), text = el('span'), name = el('b'), what = el('small');
          name.append(flagOf(r.cc), ` ${r.name || 'Visitor'}`);
          what.textContent = `${r.cc ? `${r.city ? `${r.city}, ` : ''}${countryName(r.cc)}` : 'place unknown'} · ${since(r.at)}${r.n > 1 ? ` · ${r.n} page loads` : ''} · device ${r.dev}…`;
          text.append(name, what);
          row.append(text);
          visitorsEl.append(row);
        }
      }
    }
    bansEl.textContent = '';
    if (admin && bans && bans.length) {
      bansEl.append(el('h3', '', 'Kept out'));
      for (const b of bans) {
        const row = el('div', 'who');
        const text = el('span');
        const name = el('b'); name.textContent = b.name || '?';
        // (a ban made from a line of the chat: what it holds is never shown, and it is lifted as one, by its line)
        const what = el('small'); what.textContent = `${b.quiet ? 'in silence · ' : ''}${b.line ? (b.kind === 'acct' ? `account ${b.key}, from a line of the chat` : `${b.kind === 'ip' ? 'address' : 'device'} from a line of the chat`) : b.kind === 'ip' ? `address ${b.key}` : b.kind === 'acct' ? `account ${b.key}` : `device ${String(b.key).slice(0, 8)}…`} · ${b.until ? `until ${new Date(b.until).toLocaleString()}` : 'for good'}`;
        text.append(name, what);
        const lift = el('button'); lift.type = 'button'; lift.textContent = 'Lift'; lift.onclick = () => this.emit('unban', b.line ? { kind: 'line', key: b.line } : { kind: b.kind, key: b.key });
        const acts = el('span', 'acts'); acts.append(lift);
        row.append(text, acts);
        bansEl.append(row);
      }
    }
    box.classList.add('on');
  }

  /**
   * A proposal one may take or leave (a room gone quiet offers another): `text`, a button `yes` that calls
   * `fn`, another (`no`) to leave things as they are; it goes away by itself after `ms`. Null takes it away.
   * `low`: at the bottom of the screen, over the prompts, rather than at the top (on a screen too short for it, at
   * the top all the same); it gives way to whatever opens over it — a card, the shop, the emotes, the chat. `buy`: its
   * button opens a payment (it is gold, as the buttons that buy are).
   */
  offer(text, yes = '', fn = () => {}, ms = 40000, no = 'Stay here', { low = false, buy = false } = {}) {
    if (!this.offerEl) {
      if (!text) return;
      this.offerEl = el('div', 'offer-bar', '<span class="update-dot" aria-hidden="true"></span><span class="offer-text"></span><button type="button" class="offer-yes"></button><button type="button" class="offer-no">Stay here</button>');
      this.offerEl.setAttribute('role', 'status');
      for (const ev of ['mousedown', 'touchstart', 'wheel']) this.offerEl.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
      this.root.append(this.offerEl);
    }
    const bar = this.offerEl, hide = () => { bar.classList.remove('on'); this.root.classList.remove('offer-low'); };
    clearTimeout(this._offer);
    if (!text) { hide(); return; }
    bar.querySelector('.offer-text').textContent = text;
    bar.classList.toggle('long', text.length > 120); // (a long one: its words on a line of their own, over the buttons)
    if (bar.classList.contains('low') !== !!low) {
      // (from the top to the bottom, or back: put in its new place at once, hidden — not slid across the screen —, then shown)
      bar.style.transition = 'none';
      bar.classList.remove('on');
      bar.classList.toggle('low', !!low);
      void bar.offsetWidth;
      bar.style.transition = '';
    }
    this.root.classList.toggle('offer-low', !!low); // (the long notes stand above it meanwhile: styles.css)
    bar.classList.toggle('buy', !!buy);
    const y = bar.querySelector('.offer-yes');
    y.textContent = yes;
    y.onclick = () => { hide(); fn(); };
    bar.querySelector('.offer-no').textContent = no;
    bar.querySelector('.offer-no').onclick = hide;
    requestAnimationFrame(() => bar.classList.add('on'));
    this._offer = setTimeout(hide, ms);
  }
  /** Is a proposal on the screen? */
  get offering() { return !!this.offerEl?.classList.contains('on'); }
  /** A proposal at the bottom of the screen gives way to what opens over it (a card, the shop, the emotes, the chat). */
  _lowGoes() { if (this.offerEl?.classList.contains('low') && this.offerEl.classList.contains('on')) this.offer(null); }

  /**
   * A card that makes an offer in full — what it is, what it gives, a picture, a button to take it and another to
   * leave it: { kind, eyebrow, title, lead, perks: [a line, or [what, a word more]], tag (what it costs, over the
   * buttons), fine, yes, no, picture (a canvas, or nothing) }.
   * Resolves to true when it is taken. (Nothing is in focus and the buttons wake up after a moment: whoever was
   * jumping or clicking when it came does not take it by accident.)
   */
  pitch(o) {
    if (!this.pitchEl) {
      this.pitchEl = el('div', 'pitch', '<div class="sheet"><div class="art"></div><div class="words"><p class="eyebrow"></p><h2></h2><p class="lead"></p><div class="cases"></div><ul class="perks"></ul><p class="cost"></p><div class="acts"><button type="button" class="yes"></button><button type="button" class="no"></button></div><p class="fine"></p></div></div>');
      this.pitchEl.setAttribute('role', 'dialog');
      this.pitchEl.setAttribute('aria-modal', 'true');
      for (const ev of ['mousedown', 'touchstart', 'wheel']) this.pitchEl.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
      this.root.append(this.pitchEl);
    }
    const box = this.pitchEl, q = (s) => box.querySelector(s);
    this._pitched?.(false);
    box.dataset.kind = o.kind || '';
    q('.eyebrow').textContent = o.eyebrow || '';
    q('h2').textContent = o.title;
    q('.lead').textContent = o.lead || '';
    // (`cases`: what it is for, a small card each — [[title, a sentence], …])
    q('.cases').textContent = '';
    for (const [title, text] of o.cases || []) { const c = el('div', 'case'), b = el('b'), s = el('span'); b.textContent = title; s.textContent = text; c.append(b, s); q('.cases').append(c); }
    q('.cases').hidden = !(o.cases || []).length;
    q('.perks').textContent = '';
    for (const line of o.perks || []) {
      const li = el('li');
      if (Array.isArray(line)) { const b = el('b'), s = el('span'); b.textContent = line[0]; s.textContent = line[1] || ''; li.append(b, s); if (line[2]) li.classList.add(line[2]); } else li.textContent = line;
      q('.perks').append(li);
    }
    q('.cost').textContent = o.tag || '';
    q('.cost').hidden = !o.tag;
    q('.fine').textContent = o.fine || '';
    // (a sponsor's card: the rules a payment agrees to — `rules`: { words, label, href } —, a link that opens beside the game)
    if (o.rules) { const a = document.createElement('a'); a.href = o.rules.href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = o.rules.label; q('.fine').append(` ${o.rules.words} `, a, '.'); }
    q('.art').textContent = '';
    if (o.picture) q('.art').append(o.picture);
    q('.art').hidden = !o.picture;
    q('.yes').textContent = o.yes;
    q('.no').textContent = o.no || 'Not now';
    this.closeAll();
    this.input.exitLock();
    document.activeElement?.blur?.();
    return new Promise((resolve) => {
      const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } };
      const done = (taken) => { this._pitched = null; clearTimeout(arm); box.classList.remove('on', 'arming'); box.onclick = null; window.removeEventListener('keydown', key, true); resolve(taken); };
      this._pitched = done;
      q('.yes').onclick = (e) => { e.stopPropagation(); done(true); };
      q('.no').onclick = (e) => { e.stopPropagation(); done(false); };
      box.onclick = (e) => { if (e.target === box && !box.classList.contains('arming')) done(false); };
      window.addEventListener('keydown', key, true);
      box.classList.add('on', 'arming');
      const arm = setTimeout(() => box.classList.remove('arming'), 900);
    });
  }
  get pitching() { return !!this._pitched; }

  /** A message that stays (put out by the administrator, for instance); null takes it away. */
  banner(text) {
    this.bannerEl.textContent = text || '';
    this.bannerEl.classList.toggle('on', !!text);
  }

  /**
   * Another tab of this browser plays (on) — or this one does again: the card that says so, over everything.
   * `what`: 'playing' (another tab plays) or 'closed' (the tab that played was closed).
   */
  elsewhere(on, what = 'playing') {
    const card = this.elsewhereEl, was = !card.hidden;
    card.querySelector('p').textContent = what === 'closed'
      ? 'Atomic Oasis was closed in the other tab of this browser. Here, everything is paused: carry on from this tab.'
      : 'Atomic Oasis is open in another tab of this browser: you are playing there. One of you is enough — here, everything is paused.';
    card.hidden = !on;
    if (on && !was) {
      this.input.exitLock(); // (the pointer is let go: the card is to be clicked — and the keys are its own: see _elsewhereKeys)
      card.querySelector('.play-here').focus({ preventScroll: true });
    }
  }
  get away() { return !this.elsewhereEl.hidden; }

  // ---------- hats, the bouquet, dying
  setHat() { /* (the hats are in the shop now: see ShopView.js) */ }
  setHolding(on) { if (on !== this._holding) { this._holding = on; this.emotes.classList.toggle('holding', on); } }

  /** The end-of-the-road screen: `cause` is the line under the big word; null takes it away. */
  wasted(cause) {
    document.body.classList.toggle('dead', !!cause);
    if (cause) this.wastedEl.querySelector('span').textContent = cause;
  }

  // ---------- what can be done here
  /** Up to two actions: setPrompt(0, 'Sit') shows the first button, setPrompt(0, null) hides it. */
  setPrompt(i, text) {
    const b = this.prompts[i];
    if (b._text === text) return;
    b._text = text;
    if (text) b.lastElementChild.textContent = text;
    b.classList.toggle('on', !!text);
  }

  // ---------- chat
  get chatOpen() { return this.chatEl.classList.contains('typing'); }
  /** `to`: the placeholder when the line goes to a character (then nobody else hears it); else to the room. */
  toggleChat(open = !this.chatOpen, to = '') {
    if (open) {
      this._lowGoes(); // (a proposal at the bottom would hide the lines of the chat)
      this._chatTo = to;
      this.chanBtn.style.display = to ? 'none' : '';
      this.chatForm.querySelector('.heard').style.display = to ? 'none' : '';
      // (the chat opens on Everyone — unless "Nearby" is what the visitor chose themselves)
      if (!to && this.chatChannel === 'all' && this._chanPick === 'near') this.chatChannel = 'near';
      if (to) this.chatInput.placeholder = to; else this._channel(this.chatChannel);
    }
    this.chatEl.classList.toggle('typing', open);
    this.chatEl.classList.remove('peek');
    this.chatLog.scrollTop = this.chatLog.scrollHeight;
    if (open) { this.panel.classList.remove('on'); this.emotes.classList.remove('on'); this.chatInput.focus({ preventScroll: true }); }
    else if (document.activeElement === this.chatInput) this.chatInput.blur();
  }

  /**
   * A line in the chat log. `kind`: 'near' (said to those nearby only), 'important' (an administrator's
   * announcement), 'private' (between the visitor and a character: nobody else sees it), or nothing.
   * Lines fade away after a while; the log shows again whenever one comes in. Each says when it was said, in
   * the reader's own time (the hour and the minute their browser keeps, in their time zone and their way of
   * writing it: 14:05, 2:05 PM…) — a line is relayed at once and nobody is shown what was said before they came,
   * so when it reached this page is when it was said. The time is drawn by the style sheet (data-time), outside
   * the line's text; the whole date is in its title.
   */
  addChat(name, color, text, self = false, kind = '') {
    if (kind === true) kind = 'near';
    const line = el('p', `${self ? 'self' : ''}${kind ? ` ${kind}` : ''}`), now = new Date();
    try { line.dataset.time = (Hud._clock ||= new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })).format(now); line.title = now.toLocaleString(); } catch { /* an old browser: no time */ }
    const who = el('b');
    who.style.color = hex(color);
    who.textContent = name;
    line.append(who);
    if (kind) { const tag = el('i'); tag.textContent = kind === 'near' ? 'nearby' : kind === 'important' ? 'important' : 'only you'; line.append(tag); }
    line.append(document.createTextNode(` ${text}`));
    // (someone reading further up is left where they are)
    const reading = (this.chatOpen || this.chatEl.classList.contains('peek')) && this.chatLog.scrollHeight - this.chatLog.scrollTop - this.chatLog.clientHeight > 40;
    if (document.hidden && !self) {
      // (the page is in the background: a mark where the reading stopped, a count in the title of the tab)
      if (!this._away) { this._title = this._title || document.title; const mark = el('p', 'away'); mark.textContent = 'while you were away'; this.chatLog.append(mark); }
      this._away++;
      document.title = `(${this._away}) ${this._title}`;
    }
    this.chatLog.append(line);
    while (this.chatLog.childElementCount > 200) this.chatLog.firstElementChild.remove();
    if (!reading) this.chatLog.scrollTop = this.chatLog.scrollHeight;
    this.chatEl.classList.add('fresh');
    clearTimeout(this._tc);
    this._tc = setTimeout(() => this.chatEl.classList.remove('fresh'), 14000);
  }

  /** Speech bubble over a name tag (see tag()), for a few seconds. */
  say(tag, text) {
    let b = tag.querySelector('.bubble');
    if (!b) { b = el('div', 'bubble'); tag.append(b); }
    b.textContent = text;
    tag.classList.add('saying');
    clearTimeout(tag._ts);
    tag._ts = setTimeout(() => tag.classList.remove('saying'), Math.min(9000, 3200 + text.length * 60));
  }

  setQuality(choice, tier, scale, detail = 1, phone = false) {
    this.hud.querySelectorAll('.quality button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.q === choice)));
    this.hud.querySelector('.q-info').textContent = `Running: ${TIERS[tier].label}${phone ? ' (phone profile)' : ''} · resolution ${Math.round(scale * 100)} % · detail ${Math.round(detail * 100)} %. The game lowers resolution and detail by itself whenever needed to stay smooth.`;
  }
  setName(n) { this.nameInput.value = n; }
  setCameraMode(free) { this.cameraBtn.setAttribute('aria-pressed', String(free)); this.root.classList.toggle('free', free); }
  /** The arrival is on (app/Arrival.js: the camera comes down onto the robot): the interface steps aside — but for a line that says how to cut it short. */
  setArriving(on) {
    if (on && !this.arriveEl) { this.arriveEl = el('div', 'arrive-hint'); this.arriveEl.textContent = this.root.classList.contains('touch') ? 'Tap to skip' : 'Any key to skip'; this.root.append(this.arriveEl); }
    this.root.classList.toggle('arriving', on);
  }
  toggleEmotes() { this.emotes.classList.toggle('on'); if (this.emotes.classList.contains('on')) { this._lowGoes(); this._zooPictures(); } }
  toggleStats() { const b = this.hud.querySelector('[data-sw="stats"]'); b.click(); }
  setStatsVisible(on) { this.statsOn = on; this.statsEl.classList.toggle('on', on); this.hud.querySelector('[data-sw="stats"]').setAttribute('aria-pressed', String(on)); }
  setStats(text) { if (this.statsOn) this.statsEl.textContent = text; }

  setZone(name) {
    if (name === this._zone) return;
    this._zone = name;
    this.zoneEl.textContent = name;
    this.toastEl.querySelector('span').textContent = name;
    this.toastEl.classList.add('show');
    clearTimeout(this._tz);
    this._tz = setTimeout(() => this.toastEl.classList.remove('show'), 3200);
  }

  /** The line of a game in progress (a clock, a score), under the place name; null takes it away. */
  /** The sight of the games one aims in: at (x, y) on the page, or hidden (null). */
  setSight(x, y) {
    const on = x !== null && x !== undefined;
    if (on !== this._sight) { this._sight = on; this.sightEl.classList.toggle('on', on); }
    if (on) this.sightEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }

  /** The gauge of the high striker: its needle at `v` (0 at the bottom, 1 at the top), or hidden (null). */
  setGauge(v) {
    const on = v !== null && v !== undefined;
    if (on !== this._gauge) { this._gauge = on; this.gaugeEl.classList.toggle('on', on); }
    if (on) this.gaugeEl.lastElementChild.style.bottom = `${(v * 100).toFixed(1)}%`;
  }

  setRun(text) {
    if (text === this._run) return;
    this._run = text;
    if (text) this.runEl.textContent = text;
    this.runEl.classList.toggle('show', !!text);
  }

  /**
   * The breath of the light jetpack: a small bar that fills while it waits between two goes. `k`: how full (0 … 1;
   * 1: ready — said for a moment, then the bar goes; null: gone at once), `secs`: how long is left, `nudge`: it
   * was asked for too soon — the bar gives a start.
   */
  setJet(k, secs = 0, nudge = false) {
    if (!this.jetEl) {
      if (k === null) return;
      this.jetEl = el('div', 'jetbar', '<span>Jetpack Lite</span><span class="jet-tank"><i></i></span><span class="jet-left"></span>');
      this.jetEl.setAttribute('aria-hidden', 'true');
      this.hud.append(this.jetEl); // (with the rest of what one reads while walking: gone with it behind a card)
    }
    const bar = this.jetEl;
    if (k === null) { clearTimeout(this._jet); bar.classList.remove('show', 'ready'); return; }
    const full = k >= 1, pct = full ? 100 : Math.round(Math.max(0, k) * 100), left = full ? 'ready' : `${Math.ceil(secs)} s`;
    if (pct !== this._jetPct) { this._jetPct = pct; bar.querySelector('i').style.width = `${pct}%`; }
    if (left !== this._jetLeft) { this._jetLeft = left; bar.querySelector('.jet-left').textContent = left; }
    if (full !== bar.classList.contains('ready')) {
      bar.classList.toggle('ready', full);
      clearTimeout(this._jet);
      if (full) this._jet = setTimeout(() => bar.classList.remove('show'), 1100);
    }
    if (!full) bar.classList.add('show');
    if (nudge) { bar.classList.remove('nudge'); void bar.offsetWidth; bar.classList.add('nudge'); }
  }

  note(text, ms = 2600) {
    this.noteEl.textContent = text;
    this.noteEl.classList.toggle('long', String(text).length > 64); // (a few lines to read: it wraps)
    this.noteEl.classList.add('show');
    clearTimeout(this._tn);
    this._tn = setTimeout(() => this.noteEl.classList.remove('show'), ms);
  }

  /** `room` ({ label, several }): the room one is in, named when the fair has several of them. */
  setPresence(mode, count, room = null) {
    this._roomBox(mode, count, room);
    const dot = this.hud.querySelector('.players .dot');
    dot.className = `dot ${mode === 'online' ? 'online' : mode === 'local' ? 'local' : ''}`;
    const where = mode === 'online' && room && room.several ? `${room.label} · ` : '';
    // (`room.bots`: how many of them are robots the fair runs itself — net/Regulars.js —, told to the administrator alone)
    this.hud.querySelector('.players .count').textContent = count <= 1 ? (mode === 'online' ? (where ? `${where}on your own` : 'Online · on your own') : 'On your own') : `${where}${count} visitors${room?.bots ? ` · ${room.bots} bots` : ''}`;
    this.hud.querySelector('.net-info').textContent = mode === 'online'
      ? (where ? `Connected, in ${room.label}: the fair has several rooms just now. "Who is here" lists them — you change with a click, or copy a link for a friend to join you.` : 'Connected: everyone who opens this address sees each other.')
      : mode === 'local'
        ? 'Local mode: no presence server found, so nobody else can be seen.'
        : mode === 'away' ? 'Paused: you are playing in another tab of this browser.' : 'Offline.';
  }

  /**
   * The room one is in, in the settings: its name first in a list of the rooms one may go to (`room`: { name,
   * label, rooms: [{ name, label, players, quiet }], own: { on, room, price, here, host } | null }) — the common
   * rooms, and, where rooms are sold, one's own (or the way to buy one). Choosing a line goes there.
   */
  /**
   * The rooms, in the settings: the one the visitor is in, a line for each other with a button that goes there —
   * and, where rooms of one's own are sold to who has none yet, the card that offers one.
   */
  _roomBox(mode, count, room) {
    const box = this.panel.querySelector('.room-box'), list = box.querySelector('.room-list'), say = box.querySelector('.room-say'), ad = box.querySelector('.room-ad');
    box.hidden = !(mode === 'online' && room);
    if (box.hidden) { this._roomKey = ''; return; }
    const key = JSON.stringify([count, room]);
    if (key === this._roomKey) return; // (nothing changed: the lines stay as they are under the pointer)
    this._roomKey = key;
    list.textContent = '';
    const line = (cls, title, sub, label, run) => {
      const r = el('div', `room-row${cls ? ` ${cls}` : ''}`), text = el('span', 'room-id'), b = el('b'), s = el('small');
      r.setAttribute('role', 'listitem');
      b.textContent = title; s.textContent = sub; text.append(b, s); r.append(text);
      if (label) { const go = el('button', 'room-go'); go.type = 'button'; go.textContent = label; go.onclick = () => { this.panel.classList.remove('on'); run(); }; r.append(go); }
      else { const here = el('span', 'room-here'); here.textContent = 'You are here'; r.append(here); }
      list.append(r);
    };
    line('here', room.label, count > 1 ? `${count} visitors, you included` : 'Nobody else just now', '', null);
    for (const r of room.rooms || []) if (r.name !== room.name) line('', r.label, `${r.players} visitor${r.players === 1 ? '' : 's'}${r.quiet ? ' · quiet' : ''}`, 'Go there', () => this.emit('room', r.name));
    const own = room.own;
    if (own?.here) line('', 'The rooms of the fair', 'Back among everybody (the page loads again)', 'Go back', () => this.emit('myroom', 'leave'));
    if (own?.room && !own.here?.host) line('mine', `★ ${own.room.name}`, 'Your own room', 'Go there', () => this.emit('myroom', 'go'));
    say.textContent = own?.here ? 'A room of its own: only those who were given its link are here.' : list.children.length > 1 ? 'Changing room leaves you where you stand: only the company changes.' : 'The only room open just now: everybody is here.';
    // (a room of one's own, where they are sold and this visitor has none: the card that offers it)
    ad.hidden = !(own && !own.room);
    if (!ad.hidden) {
      ad.querySelector('.room-price').textContent = own.life ? `${own.life} for good` : '';
      const art = ad.querySelector('.art');
      if (!art.firstChild && this.roomArt) { try { art.append(this.roomArt(144, 168)); } catch { /* no picture: the words do */ } }
      ad.onclick = () => { this.panel.classList.remove('on'); this.emit('myroom', 'offer'); };
    }
  }

  // ---------- name tags
  tag(id, name, color, badge = '') {
    const t = el('div', 'tag');
    if (badge) { const b = el('em', 'badge'); b.textContent = badge; t.append(b); t.classList.add('badged'); }
    const dot = el('i'); dot.style.background = hex(color);
    t.append(dot, document.createTextNode(name));
    this.tagsEl.append(t);
    return t;
  }

  // ---------- maps (north up). `view` is the window of the world drawn in map.jpg: { x0, z0, x1, z1 }.
  setMap(view, zones) { this.mapView = view; this.zones = zones; }

  /** The sky villages, for the mega map: [{ name, x, z, color, forHire, life }], and how big the country is. */
  setVillages(villages, size, label = (v) => v.name) {
    this.villages = villages; this._villageLabel = label;
    // (no village — they are hidden, or only announced —: no mega map either, which is the map of the villages)
    this.megaView = villages.length ? { x0: -size / 2, z0: -size / 2, x1: size / 2, z1: size / 2 } : null;
    this.megaBtn.hidden = !villages.length;
    if (!villages.length && this.mega) this.setMega(false);
  }

  setMega(on) {
    this.mega = !!on && !!this.megaView;
    this.megaBtn.setAttribute('aria-pressed', this.mega ? 'true' : 'false');
    this.megaBtn.textContent = this.mega ? 'Valley map' : 'Mega map';
    this.bigEl.querySelector('.legend b').textContent = this.mega ? 'Mega map' : 'Map';
    if (this.mega && !this.megaImg) { this.megaImg = new Image(); this.megaImg.src = assetUrl(`${WORLD_DIR}/megamap.jpg`); }
    this._bigSize = '';
  }

  _marker(ctx, px, pz, heading, size) {
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-heading);
    ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(size * 0.72, size * 0.78); ctx.lineTo(0, size * 0.4); ctx.lineTo(-size * 0.72, size * 0.78); ctx.closePath();
    ctx.fillStyle = '#f2c14e'; ctx.fill(); ctx.lineWidth = Math.max(1.5, size * 0.16); ctx.strokeStyle = '#1b2a22'; ctx.stroke();
    ctx.restore();
  }

  /** The round minimap, centred on the viewer. */
  drawMap(x, z, heading, others) {
    const v = this.mapView, img = this.mapImg;
    if (!v || this.mapEl.style.display === 'none' || !img.complete || !img.width) return;
    const ctx = this.mapCtx, S = 192, view = 130; // metres across
    const k = S / view, ppm = img.width / (v.x1 - v.x0);
    ctx.clearRect(0, 0, S, S);
    ctx.drawImage(img, (x - view / 2 - v.x0) * ppm, (z - view / 2 - v.z0) * ppm, view * ppm, view * ppm, 0, 0, S, S);
    for (const o of others) {
      const px = S / 2 + (o.x - x) * k, pz = S / 2 + (o.z - z) * k;
      if (px < 0 || pz < 0 || px > S || pz > S) continue;
      ctx.beginPath(); ctx.arc(px, pz, o.far ? 3 : 4, 0, 7); ctx.fillStyle = `#${AVATAR_COLORS[o.color % 16].toString(16).padStart(6, '0')}`; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
    this._marker(ctx, S / 2, S / 2, heading, 9);
  }

  get bigMapOpen() { return this.bigEl.classList.contains('on'); }
  toggleBigMap(open = !this.bigMapOpen) {
    this.bigEl.classList.toggle('on', open);
    if (open) { this.panel.classList.remove('on'); this.emotes.classList.remove('on'); this._lowGoes(); this._bigSize = ''; }
  }

  /**
   * The big attractions, for the map: [{ id, name, x, z, line: [[x, z], …] | undefined }] — a red star edged with
   * gold and the name of each; `line`: what is drawn of it on the ground (the slide: a ribbon of red and white).
   */
  setAttractions(list) { this.attractions = list || []; }
  /** The stars and their names, shown or not (the owner's switch): what is drawn on the ground stays. */
  setStars(on) { this.starsOff = !on; }

  /** The whole valley, with the places, the big attractions, the other visitors and oneself. */
  drawBigMap(x, z, heading, others) {
    const mega = this.mega && this.megaImg.complete && this.megaImg.width > 0;
    const v = mega ? this.megaView : this.mapView, img = mega ? this.megaImg : this.mapImg;
    if (!v || !this.bigMapOpen || !img.complete || !img.width) return;
    this._bigView = v; // (what a click on it means)
    const cv = this.bigCanvas;
    // as large as the window allows, at the density of the screen
    const aspect = (v.x1 - v.x0) / (v.z1 - v.z0);
    const w = Math.round(Math.min(window.innerWidth * 0.94, (window.innerHeight * 0.84 - 34) * aspect, 1180)), h = Math.round(w / aspect);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (this._bigSize !== `${w}x${h}`) { this._bigSize = `${w}x${h}`; cv.width = w * dpr; cv.height = h * dpr; cv.style.width = `${w}px`; cv.style.height = `${h}px`; }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(img, 0, 0, w, h);
    const k = w / (v.x1 - v.x0), X = (wx) => (wx - v.x0) * k, Z = (wz) => (wz - v.z0) * k;
    // place names
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (mega) {
      // the sky villages: a mark in the colours of each; the name of those that are taken, the price of the others
      ctx.font = `600 ${Math.max(9, Math.round(w / 92))}px system-ui, sans-serif`;
      for (const sv of this.villages || []) {
        const px = X(sv.x), pz = Z(sv.z), rgb = sv.color.map((c) => Math.round(Math.min(1, c * 1.25) * 255)).join(',');
        ctx.beginPath(); ctx.moveTo(px, pz - 7); ctx.lineTo(px + 6.5, pz + 4.5); ctx.lineTo(px - 6.5, pz + 4.5); ctx.closePath();
        ctx.fillStyle = `rgb(${rgb})`; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = sv.forHire ? 'rgba(255, 255, 255, 0.75)' : '#f2c14e'; ctx.stroke();
        const text = this._villageLabel(sv), half = ctx.measureText(text).width / 2 + 4, tx = Math.min(w - half, Math.max(half, px));
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(14, 22, 17, 0.85)'; ctx.strokeText(text, tx, pz + 13);
        ctx.fillStyle = sv.forHire ? '#e6dfcc' : '#f2c14e'; ctx.fillText(text, tx, pz + 13);
      }
    }
    ctx.font = `600 ${Math.max(mega ? 9 : 11, Math.round(w / (mega ? 86 : 62)))}px Georgia, 'Times New Roman', serif`;
    // (names never lie on one another: the larger places are written first, where they are; a name that would
    // cover another is moved up or down by a line or two — or left out, if there is no room at all)
    const size = Math.max(mega ? 9 : 11, Math.round(w / (mega ? 86 : 62))), placed = [];
    // the big attractions (the map of the valley only): what is drawn of them on the ground, a red star edged
    // with gold, their name in gold beside it — written first: the names of the places make room for them
    const drawn = mega ? [] : this.attractions || [], stars = this.starsOff ? [] : drawn, starred = new Set(stars.map((s) => s.id));
    if (drawn.length) {
      const R = Math.max(7, Math.round(w / 105));
      for (const s of drawn) {
        if (!s.line || s.line.length < 2) continue;
        // (the slide: a ribbon striped red and white, like its flume, with a dark edge so that it reads on the sand)
        const wide = Math.max(5, R * 0.74), path = () => { ctx.beginPath(); s.line.forEach(([lx, lz], i) => (i ? ctx.lineTo(X(lx), Z(lz)) : ctx.moveTo(X(lx), Z(lz)))); };
        ctx.lineCap = 'round';
        path(); ctx.lineWidth = wide + 3; ctx.strokeStyle = 'rgba(46, 14, 10, 0.9)'; ctx.stroke();
        path(); ctx.lineWidth = wide; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        ctx.lineCap = 'butt'; ctx.setLineDash([wide * 1.15, wide * 1.15]);
        path(); ctx.lineWidth = wide; ctx.strokeStyle = '#e0252b'; ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.lineCap = 'round';
      ctx.font = `700 ${size}px Georgia, 'Times New Roman', serif`;
      for (const s of stars) {
        const px = X(s.x), pz = Z(s.z);
        ctx.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? R * 0.45 : R; if (i) ctx.lineTo(px + Math.cos(a) * r, pz + Math.sin(a) * r); else ctx.moveTo(px + Math.cos(a) * r, pz + Math.sin(a) * r); }
        ctx.closePath();
        // (red, with a border of gold — and a dark line round the gold, so that it stands out on any ground)
        ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(40, 14, 4, 0.92)'; ctx.stroke();
        ctx.lineWidth = 3.6; ctx.strokeStyle = '#ffd24a'; ctx.stroke();
        ctx.fillStyle = '#e0252b'; ctx.fill();
        // its name: to the right of the star — to the left when the edge is near —, moved by a line if another is there
        const half = ctx.measureText(s.name).width / 2 + 5, right = px + R + 4 + half * 2 < w - 4;
        const tx = right ? px + R + 4 + half : px - R - 4 - half;
        let ty = null;
        for (const k of [0, 1, -1, 2, -2]) { const y = pz + k * size * 1.15; if (placed.every((q) => Math.abs(q.x - tx) > q.half + half || Math.abs(q.y - y) > size * 1.05)) { ty = y; break; } }
        placed.push({ x: px, y: pz, half: R + 2 });
        if (ty === null) continue;
        placed.push({ x: tx, y: ty, half });
        ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(14, 22, 17, 0.85)'; ctx.strokeText(s.name, tx, ty);
        ctx.fillStyle = '#ffd76a'; ctx.fillText(s.name, tx, ty);
      }
      ctx.font = `600 ${size}px Georgia, 'Times New Roman', serif`;
    }
    // (a place that is an attraction has its name already, by its star)
    const places = (this.zones || []).filter((zone) => !(zone.hidden || starred.has(zone.id) || (mega && zone.r < 30))).sort((a, b) => b.r - a.r); // (some places are for those who find them; the mega map only names the large ones)
    for (const zone of places) {
      const half = ctx.measureText(zone.name).width / 2 + 6;
      const tx = Math.min(w - half, Math.max(half, X(zone.x))); // never cut by the edge
      let tz = null;
      for (const k of [0, 1, -1, 2, -2]) {
        const y = Z(zone.z) + k * size * 1.15;
        if (placed.every((q) => Math.abs(q.x - tx) > q.half + half || Math.abs(q.y - y) > size * 1.05)) { tz = y; break; }
      }
      if (tz === null) continue;
      placed.push({ x: tx, y: tz, half });
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(14, 22, 17, 0.8)'; ctx.strokeText(zone.name, tx, tz);
      ctx.fillStyle = '#f6f1e4'; ctx.fillText(zone.name, tx, tz);
    }
    // the others, with their names
    ctx.font = `600 ${Math.max(10, Math.round(w / 80))}px system-ui, sans-serif`;
    const named = others.length <= 40; // (in a crowd, only those close by are named)
    for (const o of others) {
      const px = X(o.x), pz = Z(o.z);
      ctx.beginPath(); ctx.arc(px, pz, o.far ? 4 : 5.5, 0, 7); ctx.fillStyle = `#${AVATAR_COLORS[o.color % 16].toString(16).padStart(6, '0')}`; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
      if (!named && o.far) continue;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(14, 22, 17, 0.8)'; ctx.strokeText(o.name, px, pz - 14);
      ctx.fillStyle = '#fff'; ctx.fillText(o.name, px, pz - 14);
    }
    // oneself: a pulsing ring so that the arrow is found at once
    const px = X(x), pz = Z(z), pulse = (performance.now() / 1400) % 1;
    ctx.beginPath(); ctx.arc(px, pz, 10 + pulse * 16, 0, 7); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(242, 193, 78, ${(1 - pulse) * 0.9})`; ctx.stroke();
    this._marker(ctx, px, pz, heading, 12);
  }

  // ---------- touch controls
  _touch() {
    const zone = el('div', 'stick-zone');
    const stick = el('div', 'stick', '<b></b>');
    zone.append(stick);
    const knob = stick.firstChild;
    const pads = el('div', 'pads');
    pads.innerHTML = `
      <button class="pad walk-only" data-pad="run" aria-label="Run" aria-pressed="false">${ICON.run}</button>
      <button class="pad big walk-only" data-pad="jump" aria-label="Jump">${ICON.jump}</button>
      <button class="pad free-only" data-pad="down" aria-label="Down">${ICON.down}</button>
      <button class="pad big free-only" data-pad="up" aria-label="Up">${ICON.up}</button>`;
    this.hud.append(zone, pads);
    const inp = this.input;
    let id = null, ox = 0, oy = 0;
    const R = 52;
    const place = (x, y) => { stick.style.left = `${x}px`; stick.style.top = `${y}px`; };
    const reset = () => { id = null; inp.touch.active = false; inp.touch.x = 0; inp.touch.y = 0; knob.style.transform = ''; stick.style.left = ''; stick.style.top = ''; };
    zone.addEventListener('touchstart', (e) => {
      if (id !== null) return;
      const t = e.changedTouches[0];
      id = t.identifier;
      const r = zone.getBoundingClientRect();
      ox = t.clientX; oy = t.clientY;
      place(ox - r.left, oy - r.top);
      inp.touch.active = true;
      inp.isTouch = true;
      e.preventDefault(); e.stopPropagation();
    }, { passive: false });
    zone.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== id) continue;
        let dx = t.clientX - ox, dy = t.clientY - oy;
        const d = Math.hypot(dx, dy);
        if (d > R) { dx *= R / d; dy *= R / d; }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        // small dead zone, full tilt = run
        const m = Math.min(1, d / R);
        inp.touch.x = m < 0.12 ? 0 : dx / R; inp.touch.y = m < 0.12 ? 0 : -dy / R;
      }
      e.preventDefault(); e.stopPropagation();
    }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) if (t.identifier === id) reset(); e.stopPropagation(); };
    zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
    pads.querySelectorAll('[data-pad]').forEach((b) => {
      const k = b.dataset.pad;
      const down = (e) => {
        e.preventDefault(); e.stopPropagation();
        if (k === 'jump') inp.touchJump();
        else if (k === 'run') { inp.touch.run = !inp.touch.run; b.setAttribute('aria-pressed', String(inp.touch.run)); }
        else inp.touchRise = k === 'up' ? 1 : -1;
      };
      const up = (e) => { e.preventDefault(); e.stopPropagation(); if (k === 'up' || k === 'down') inp.touchRise = 0; };
      b.addEventListener('touchstart', down, { passive: false });
      b.addEventListener('touchend', up, { passive: false });
      b.addEventListener('touchcancel', up, { passive: false });
      b.addEventListener('mousedown', down); b.addEventListener('mouseup', up); b.addEventListener('mouseleave', up);
    });
  }
}
