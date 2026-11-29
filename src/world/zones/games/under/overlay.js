// Still Humming: the screen of the cave, laid over the game while one is down there (or watches somebody who is)
// — the 256 × 144 picture shown large with square pixels, its frame (the room's name, what one has found, who
// watches, the buttons) in HTML, the keys, and on a phone pads of its own: a cross bottom left (◀ ▶ ▲ ▼), JUMP
// bottom right, ▦ (the map) and ✕ (back up). The pads have a *held* state (a jump one cuts short needs it; the
// game's own jump pad only says "pressed"); the game's own stick and buttons are hidden meanwhile (a class on
// <body>, and the rules of this file's <style>), its two action buttons stay.
//
// Keys: by their place (e.code — it works on AZERTY). While it is open it listens on `window` in the capture phase
// (the game's Input listens in the bubble phase) and stops M and Tab only — the island's map stays shut, the chat's
// channel unchanged —; every other key goes on as usual (E, Esc, H, T, the digits, Enter for the chat). Keys are
// ignored while a text field has the focus.

const CSS = `
.under-cave { position: absolute; inset: 0; z-index: 15; display: none; pointer-events: auto; touch-action: none; user-select: none; -webkit-user-select: none;
  background: radial-gradient(ellipse at 50% 40%, #1b1524 0%, #0b0910 70%, #050407 100%); color: #f6e7b8; font: 600 14px/1.25 system-ui, sans-serif; }
.under-cave.on { display: block; }
.under-cave .uc-top { position: absolute; left: 0; right: 0; top: 0; height: 46px; display: flex; align-items: center; gap: 10px; padding: 0 12px; padding-top: var(--safe-t, 0px); }
.under-cave .uc-room { font: 800 15px/1.1 'Courier New', monospace; letter-spacing: 0.12em; text-transform: uppercase; color: #f6e7b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; flex: 0 1 auto; }
.under-cave .uc-also { font-size: 12px; color: #cbbfa8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; flex: 0 1 auto; }
.under-cave .uc-watch { font: 800 12px/1 system-ui, sans-serif; letter-spacing: 0.06em; color: #ffd76a; white-space: nowrap; }
.under-cave .uc-gear { display: flex; gap: 3px; margin-left: auto; flex: none; }
.under-cave .uc-gear i { width: 10px; height: 10px; border: 1.5px solid #f2c14e; border-radius: 2px; }
.under-cave .uc-gear i.on { background: #f2c14e; }
.under-cave .uc-count { font: 800 13px/1 'Courier New', monospace; letter-spacing: 0.06em; white-space: nowrap; flex: none; }
.under-cave button { font: inherit; color: inherit; cursor: pointer; }
.under-cave .uc-btn { flex: none; width: 38px; height: 38px; padding: 0; display: grid; place-items: center; border-radius: 50%; border: 2px solid #f2c14e; background: rgba(12, 8, 18, 0.75); color: #f6e7c8; font: 700 16px/1 system-ui, sans-serif; }
.under-cave .uc-btn:hover:not(:disabled) { background: #f2c14e; color: #2a1d05; }
.under-cave .uc-btn:disabled { opacity: 0.35; cursor: default; }
.under-cave .uc-stage { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); border: 3px solid #f2c14e; border-radius: 6px; box-shadow: 0 18px 60px rgba(0, 0, 0, 0.6), inset 0 0 0 3px rgba(0, 0, 0, 0.4); background: #000; }
.under-cave canvas { display: block; width: 100%; height: 100%; image-rendering: pixelated; image-rendering: crisp-edges; }
.under-cave .uc-line { position: absolute; left: 50%; bottom: 6%; transform: translateX(-50%); max-width: 92%; padding: 5px 12px; border-radius: 10px; background: rgba(10, 8, 14, 0.82); border: 1px solid rgba(242, 193, 78, 0.55); font: 600 clamp(11px, 1.6vw, 15px)/1.3 system-ui, sans-serif; text-align: center; opacity: 0; transition: opacity 0.25s; pointer-events: none; }
.under-cave .uc-line.on { opacity: 1; }
.under-cave .uc-card { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(86%, 520px); max-height: 86%; overflow: hidden; padding: 12px 16px 13px; border-radius: 12px; background: #f3ead2; color: #2a2118; border: 3px solid #8a6a44; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.55); display: none; pointer-events: none; }
.under-cave .uc-card.on { display: block; }
.under-cave .uc-card b { display: block; font: 800 clamp(10px, 1.5vw, 13px)/1.2 system-ui, sans-serif; letter-spacing: 0.14em; color: #8a4b2a; margin-bottom: 6px; }
.under-cave .uc-card p { margin: 0; font: 500 clamp(12px, 1.9vw, 17px)/1.38 Georgia, 'Times New Roman', serif; }
.under-cave .uc-card small { display: block; margin-top: 8px; font: 600 clamp(10px, 1.4vw, 12.5px)/1.3 system-ui, sans-serif; color: #5a4a36; }
.under-cave .uc-card.dark { background: #15121c; color: #f6e7b8; border-color: #f2c14e; }
.under-cave .uc-card.dark b { color: #f2c14e; }
.under-cave .uc-card.dark small { color: #cbbfa8; }
.under-cave .uc-card.low { top: auto; bottom: 3%; transform: translateX(-50%); }
.under-cave .uc-card.strip { bottom: 0; width: 100%; border-radius: 0 0 3px 3px; border-width: 2px 0 0; padding: 5px 12px 7px; background: rgba(21, 18, 28, 0.9); } /* (the end's card: a strip at the foot of the night, over the valley's floor) */
.under-cave .uc-card.strip b { display: inline; margin: 0 8px 0 0; }
.under-cave .uc-card.strip p { display: inline; font-size: clamp(11px, 1.45vw, 14px); }
.under-cave .uc-card.strip small { display: inline; margin: 0 0 0 8px; }
.under-cave .uc-card.strip .uc-acts { margin-top: 5px; }
.under-cave .uc-card.strip .uc-acts button { padding: 5px 14px; font-size: 12px; }
.under-cave .uc-card.acts { pointer-events: auto; max-height: none; overflow: visible; } /* (the end's card and its buttons are never cut, on a phone held upright either) */
.under-cave .uc-acts { display: none; gap: 10px; justify-content: center; margin-top: 10px; }
.under-cave .uc-card.acts .uc-acts { display: flex; }
.under-cave .uc-acts button { padding: 8px 16px; border-radius: 999px; border: 2px solid #f2c14e; background: rgba(12, 8, 18, 0.85); color: #f6e7b8; font: 700 13px/1 system-ui, sans-serif; }
.under-cave .uc-acts button:hover { background: #f2c14e; color: #2a1d05; }
.under-cave .uc-keys { position: absolute; left: 0; right: 0; bottom: 8px; text-align: center; font: 600 12px/1.3 system-ui, sans-serif; color: #b7ab94; padding: 0 12px; }
.under-cave .uc-tabs { position: absolute; top: 4px; right: 4px; display: none; gap: 4px; z-index: 2; }
.under-cave .uc-tabs.on { display: flex; }
.under-cave .uc-tabs button, .under-cave .uc-book button { padding: 4px 10px; border-radius: 999px; border: 2px solid #f2c14e; background: rgba(12, 8, 18, 0.85); color: #f6e7b8; font: 700 clamp(10px, 1.3vw, 12px)/1.1 system-ui, sans-serif; }
.under-cave .uc-tabs button.on, .under-cave .uc-book button.sel { background: #f2c14e; color: #2a1d05; }
.under-cave .uc-book { position: absolute; inset: 0; display: none; flex-direction: column; gap: 4px; padding: 8px 12px 9px; background: #0b0910; color: #f6e7b8; overflow: hidden; }
.under-cave .uc-book.on { display: flex; }
.under-cave .uc-book h3 { margin: 0; padding-right: 130px; min-height: 23px; display: flex; align-items: center; font: 800 clamp(10px, 1.4vw, 13px)/1.2 'Courier New', monospace; letter-spacing: 0.12em; color: #f2c14e; } /* (as tall as the tabs beside it: the tally starts under them) */
.under-cave .uc-book .uc-tally { font: 700 clamp(10px, 1.4vw, 13px)/1.45 'Courier New', monospace; }
.under-cave .uc-book .uc-sets { font: italic 500 clamp(10px, 1.4vw, 13px)/1.3 Georgia, serif; color: #ffd76a; }
.under-cave .uc-book .uc-pages { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-wrap: wrap; gap: 4px; align-content: flex-start; }
.under-cave .uc-book .uc-pages button { border-width: 1px; border-color: rgba(242, 193, 78, 0.6); font-weight: 600; }
.under-cave .uc-book .uc-pages i { font: italic 500 clamp(10px, 1.4vw, 13px)/1.3 Georgia, serif; color: #b7ab94; }
.under-cave .uc-book .uc-do { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
.under-cave .uc-band { display: none; }
.under-cave.watch .uc-band { display: flex; position: absolute; left: 0; right: 0; bottom: 8px; justify-content: center; align-items: center; gap: 8px; flex-wrap: wrap; padding: 0 10px; }
.under-cave.watch .uc-gear { display: none; }
.under-cave.watch:not(.touch) .uc-band { bottom: 30px; } /* (on a computer the keys of watching are said under the band) */
.under-cave.watch.side .uc-band, .under-cave.watch.side .uc-keys { right: var(--side, 16px); } /* (beside the small map's column) */
.under-cave .uc-band button { padding: 8px 14px; border-radius: 999px; border: 2px solid #f2c14e; background: rgba(12, 8, 18, 0.8); font: 700 13px/1 system-ui, sans-serif; white-space: nowrap; }
.under-cave .uc-band button:hover { background: #f2c14e; color: #2a1d05; }
.under-cave .uc-band button[hidden] { display: none; }
.under-cave .uc-live { color: #ff5a48; font: 800 13px/1 'Courier New', monospace; letter-spacing: 0.08em; }
.under-cave .uc-mini { position: absolute; right: 10px; bottom: 10px; width: 197px; height: 113px; image-rendering: pixelated; border: 2px solid rgba(242, 193, 78, 0.7); border-radius: 4px; background: #0b0910; display: none; }
.under-cave.watch .uc-mini { display: block; }
.under-cave .uc-pads { display: none; position: absolute; inset: 0; pointer-events: none; }
.under-cave.touch .uc-pads { display: block; }
.under-cave.touch .uc-keys { display: none; }
.under-cave.watch .uc-pads { display: none; }
.under-cave .uc-pad { position: absolute; pointer-events: auto; width: 64px; height: 64px; padding: 0; border-radius: 16px; border: 2px solid rgba(246, 231, 184, 0.55); background: rgba(246, 231, 184, 0.13); color: #f6e7b8; font: 700 22px/1 system-ui, sans-serif; display: grid; place-items: center; touch-action: none; }
.under-cave .uc-pad.held { background: rgba(242, 193, 78, 0.75); color: #2a1d05; }
.under-cave .uc-pad.jump { width: 80px; height: 80px; border-radius: 50%; font-size: 15px; letter-spacing: 0.05em; }
@media (max-width: 560px) { .under-cave .uc-gear { display: none; } .under-cave .uc-room { font-size: 13px; letter-spacing: 0.06em; } }
.under-cave.watch .uc-map { display: none; }
.under-cave.watch .uc-top { flex-wrap: wrap; row-gap: 2px; height: auto; min-height: 46px; padding-top: calc(6px + var(--safe-t, 0px)); }
@media (max-width: 560px) {
  .under-cave.watch .uc-room { font-size: 12px; }
  .under-cave.watch .uc-also { flex-basis: 100%; padding-left: 48px; white-space: normal; }
  .under-cave.watch .uc-mini { right: auto; left: 50%; transform: translateX(-50%); bottom: 72px; }
}
@media (max-height: 500px) { .under-cave .uc-mini { width: 118px; height: 68px; } }
body.under-open #ui .stick-zone, body.under-open #ui .pads { display: none !important; }
body.under-open #ui .prompts, body.under-open #ui .chat, body.under-open #ui .emotes { z-index: 16; } /* (the game's notes stay under the cave: it says its own on its picture) */
body.under-open #ui .offer-bar { z-index: 14; } /* (and its offers — "create an account to keep it", after the score told at the end — wait under it, shown once one is back up) */
body.under-open #ui.touch .prompts { top: calc(54px + var(--safe-t, 0px)); bottom: auto; right: calc(10px + var(--safe-r, 0px)); left: auto; }
@media (orientation: landscape) { body.under-open #ui.touch .prompts { left: calc(10px + var(--safe-l, 0px)); right: auto; align-items: flex-start; } } /* (held sideways the top right corner is the picture's: the column over the cross is free) */
body.under-open #ui:not(.touch) .prompts { bottom: calc(26px + var(--safe-b, 0px)); }
body.under-watch #ui .prompts { display: none !important; } /* (watching: the band has the same buttons) */
body.under-open:not(.under-touch) > button[title="Show the keys of this game again"] { display: none !important; } /* (the game's button of the keys lay over the picture: on a computer the line under it and H say them) */
@media (orientation: landscape) { body.under-open.under-touch > button[title="Show the keys of this game again"] { left: auto !important; right: calc(12px + var(--safe-r, 0px)) !important; transform: none !important; } } /* (on a phone, where it is the only way to them: held sideways, in the column over JUMP or the small map) */
@media (orientation: portrait) { body.under-watch.under-touch > button[title="Show the keys of this game again"] { top: auto !important; bottom: calc(194px + var(--safe-b, 0px)) !important; } } /* (upright, watching: over the small map, under the picture — the top bar's second line and the chat are above it) */
`;

const PAD_KEYS = { left: '◀', right: '▶', up: '▲', down: '▼', jump: 'JUMP' };
const textField = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/** The screen of the cave: { el, canvas, ctx, open(mode), close(), held, take() … }. One for the whole page. */
export class Overlay {
  constructor(app) {
    this.app = app;
    if (!document.getElementById('under-style')) { const st = document.createElement('style'); st.id = 'under-style'; st.textContent = CSS; document.head.append(st); }
    const el = (this.el = document.createElement('div'));
    el.className = 'under-cave';
    el.innerHTML = `<div class="uc-top"><button type="button" class="uc-btn uc-out" title="Back up the lift" aria-label="Back up the lift">✕</button><b class="uc-room"></b><span class="uc-also"></span><span class="uc-watch"></span><span class="uc-gear"></span><b class="uc-count"></b><button type="button" class="uc-btn uc-map" title="The map (M)" aria-label="The map">▦</button></div>
<div class="uc-stage"><canvas width="256" height="144"></canvas><div class="uc-book"><h3></h3><div class="uc-tally"></div><div class="uc-sets"></div><div class="uc-pages"></div><div class="uc-do"></div></div><div class="uc-tabs"><button type="button" data-tab="map">MAP</button><button type="button" data-tab="count">COUNT</button></div><div class="uc-line"></div><div class="uc-card"><b></b><p></p><small></small><div class="uc-acts"></div></div></div>
<canvas class="uc-mini" width="197" height="113"></canvas>
<div class="uc-keys"></div>
<div class="uc-band"><span class="uc-live">● LIVE</span><button type="button" class="uc-prev">◀</button><button type="button" class="uc-cheer">👏 CHEER</button><button type="button" class="uc-stop">✕ STOP WATCHING</button><button type="button" class="uc-next">▶</button></div>
<div class="uc-pads">${Object.entries(PAD_KEYS).map(([k, v]) => `<button type="button" class="uc-pad ${k}" data-pad="${k}" aria-label="${k}">${v}</button>`).join('')}</div>`;
    (document.getElementById('ui') || document.body).append(el);
    this.canvas = el.querySelector('.uc-stage canvas');
    this.ctx = this.canvas.getContext('2d');
    this.mini = el.querySelector('.uc-mini');
    this.stage = el.querySelector('.uc-stage');
    this.q = (s) => el.querySelector(s);
    this.mode = null;
    this.held = { left: false, right: false, up: false, down: false, jump: false };
    this.pressed = { jump: false, up: false, down: false, left: false, right: false };
    this.on = {}; // what the session or the watching does: leave(), map(), tab(which), read(i), act(i), prev(), next(), cheer(), stop(), tap()
    this._lineHide = 0; this._cardHide = 0;
    // ---- the keys (by their place), while it is open
    const keyOf = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', Space: 'jump' };
    this._down = (e) => {
      if (!this.mode || textField(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Tab' || e.code === 'KeyM' || e.key === 'm' || e.key === 'M') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) this.on.map?.(); return; }
      if (e.code === 'Escape') { if (!e.repeat) (this.mode === 'watch' ? this.on.stop : this.on.esc || this.on.leave)?.(); return; }
      const k = keyOf[e.code];
      if (!k) return;
      if (this.mode === 'watch') { if (!e.repeat) { if (k === 'left') this.on.prev?.(); else if (k === 'right') this.on.next?.(); else if (k === 'jump') this.on.cheer?.(); } return; }
      if (!this.held[k] && k in this.pressed) this.pressed[k] = true;
      this.held[k] = true;
    };
    this._up = (e) => { const k = keyOf[e.code]; if (k) this.held[k] = false; };
    this._blur = () => { for (const k in this.held) this.held[k] = false; };
    // ---- the pads: a finger held on each, each its own
    el.querySelectorAll('[data-pad]').forEach((b) => {
      const k = b.dataset.pad;
      const down = (e) => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch { /* an old browser */ } if (!this.held[k] && k in this.pressed) this.pressed[k] = true; this.held[k] = true; b.classList.add('held'); };
      const up = (e) => { e.preventDefault(); this.held[k] = false; b.classList.remove('held'); };
      b.addEventListener('pointerdown', down);
      for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(kind, up);
    });
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !el.classList.contains('touch')) { el.classList.add('touch'); document.body.classList.add('under-touch'); this.layout(); } });
    const click = (sel, what) => el.querySelector(sel).addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this.on[what]?.(); e.currentTarget.blur(); });
    click('.uc-out', 'leave'); click('.uc-map', 'map'); click('.uc-prev', 'prev'); click('.uc-next', 'next'); click('.uc-cheer', 'cheer'); click('.uc-stop', 'stop');
    el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this.on.tab?.(b.dataset.tab); b.blur(); }));
    this.stage.addEventListener('pointerdown', (e) => { if (this.mode === 'watch') { e.preventDefault(); this.on.cheer?.(); } else this.on.tap?.(e); });
    this._resize = () => this.layout();
  }

  get isOpen() { return !!this.mode; }
  /** A phone or a tablet (the game's own judgement: its interface wears the class `touch`), or a finger seen. */
  get touch() { return !!document.getElementById('ui')?.classList.contains('touch') || !!this.app.input?.isTouch; }

  /** Opens it: 'play' (one's own cave) or 'watch' (somebody else's, full screen). */
  open(mode, keys = '') {
    const was = this.mode;
    this.mode = mode;
    this.el.classList.add('on');
    this.el.classList.toggle('watch', mode === 'watch');
    document.body.classList.toggle('under-watch', mode === 'watch');
    this.el.classList.toggle('touch', this.touch || this.el.classList.contains('touch'));
    document.body.classList.toggle('under-touch', this.el.classList.contains('touch'));
    this.q('.uc-keys').textContent = keys;
    for (const k in this.held) this.held[k] = false;
    for (const k in this.pressed) this.pressed[k] = false;
    if (!was) {
      window.addEventListener('keydown', this._down, { capture: true });
      window.addEventListener('keyup', this._up, { capture: true });
      window.addEventListener('blur', this._blur);
      window.addEventListener('resize', this._resize);
      document.body.classList.add('under-open');
      this.app.covered = true; // (behind it the world is drawn one frame in four: main.js)
      try { document.exitPointerLock?.(); } catch { /* not locked */ }
    }
    this.card(null); this.line('');
    this.q('.uc-out').disabled = false; // (the end held it a moment: Under.js)
    this.layout();
  }

  close() {
    if (!this.mode) return;
    this.mode = null;
    this.el.classList.remove('on', 'watch');
    window.removeEventListener('keydown', this._down, { capture: true });
    window.removeEventListener('keyup', this._up, { capture: true });
    window.removeEventListener('blur', this._blur);
    window.removeEventListener('resize', this._resize);
    document.body.classList.remove('under-open', 'under-watch', 'under-touch');
    this.app.covered = false;
    for (const k in this.held) this.held[k] = false;
    this.el.querySelectorAll('.uc-pad.held').forEach((b) => b.classList.remove('held'));
    clearTimeout(this._lineHide); clearTimeout(this._cardHide);
    this.count(null); this.tabs(null);
  }

  /** Lays the picture out: as large as fits, in whole pixels where it can; on a phone held upright, the pads under it. */
  layout() {
    const w = window.innerWidth, h = window.innerHeight, phone = this.el.classList.contains('touch'), touch = phone && this.mode === 'play', tall = h > w;
    // (watching on anything wider than a phone held upright, the small map has a column of its own on the right: the
    // picture, the band and the keys keep clear of it — upright, it sits above the band, under the picture)
    const watch = this.mode === 'watch', side = watch && w > 560, mapW = h <= 500 ? 118 : 197;
    this.el.classList.toggle('side', side);
    this.el.style.setProperty('--side', `${mapW + 26}px`);
    // (the room the picture has: under the top bar — and the game's action buttons, on a phone held upright —, above
    // the keys, the band of who watches (and on a computer its keys under it), or the pads; held sideways, between
    // the cross and JUMP)
    const top = touch && tall ? 104 : 50, bottom = watch ? (phone ? 60 : 74) : touch ? (tall ? 236 : 8) : 66;
    const left = touch && !tall ? 12 + 3 * 64 + 8 + 6 : 16, right = touch && !tall ? 12 + 80 + 8 + 6 : side ? mapW + 26 : 16;
    let k = Math.min((w - left - right) / 256, (h - top - bottom) / 144);
    if (k >= 3) k = Math.floor(k); else if (k >= 1.5) k = Math.floor(k * 4) / 4;
    const cw = Math.round(256 * k), chh = Math.round(144 * k);
    Object.assign(this.stage.style, { width: `${cw}px`, height: `${chh}px`, left: `${left + (w - left - right) / 2}px`, top: `${touch && tall ? top + chh / 2 : top + (h - top - bottom) / 2}px` });
    // the pads: the cross bottom left, JUMP bottom right — under the picture when the phone is upright
    const P = 64, gap = 4, base = h - 12 - 3 * P - 2 * gap, at = (k2, x, y) => Object.assign(this.q(`.uc-pad.${k2}`).style, { left: `${x}px`, top: `${y}px` });
    at('up', 12 + P + gap, base); at('left', 12, base + P + gap); at('right', 12 + 2 * (P + gap), base + P + gap); at('down', 12 + P + gap, base + 2 * (P + gap));
    at('jump', w - 12 - 80 - 8, h - 12 - 80 - 30);
    this.scale = k;
  }

  /** The frame: the room's name, who else is down there, who watches, the eight held, the count. */
  frame({ room = '', also = '', watch = '', gear = 0, count = '' } = {}) {
    const set = (sel, v) => { const n = this.q(sel); if (n.textContent !== v) n.textContent = v; };
    set('.uc-room', room); set('.uc-also', also); set('.uc-watch', watch); set('.uc-count', count);
    const g = this.q('.uc-gear');
    if (g.dataset.gear !== String(gear)) { g.dataset.gear = String(gear); g.innerHTML = Array.from({ length: 8 }, (_, i) => `<i class="${(gear >> i) & 1 ? 'on' : ''}"></i>`).join(''); }
  }

  /** A line at the bottom of the picture, for `ms` (a tin, a bulb, a cog; what one hears). Empty: none. */
  line(s, ms = 2000) {
    const n = this.q('.uc-line');
    clearTimeout(this._lineHide);
    if (!s) { n.classList.remove('on'); return; }
    n.textContent = s; n.classList.add('on');
    this._lineHide = setTimeout(() => n.classList.remove('on'), ms);
  }

  /** A card over the picture: { kind (small capitals), text, foot, dark, low (at the foot of the picture), acts: [{ label, on }] (its buttons) } — a page, a sign, one of the eight, the end's; null shuts it. */
  card(c, ms = 0) {
    const n = this.q('.uc-card');
    clearTimeout(this._cardHide);
    if (!c) { n.classList.remove('on'); this.cardOn = false; return; }
    n.querySelector('b').textContent = c.kind || '';
    n.querySelector('p').textContent = c.text || '';
    n.querySelector('small').textContent = c.foot || '';
    n.classList.toggle('dark', !!c.dark); n.classList.toggle('low', !!c.low); n.classList.toggle('strip', !!c.strip); n.classList.toggle('acts', !!c.acts?.length);
    const acts = n.querySelector('.uc-acts');
    acts.replaceChildren(...(c.acts || []).map((a) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = a.label; b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); a.on(); }); return b; }));
    n.classList.add('on'); this.cardOn = true;
    if (ms) this._cardHide = setTimeout(() => { n.classList.remove('on'); this.cardOn = false; }, ms);
  }

  /** What was pressed since the last step (a tap is never lost), with what is held: the input of one step of the rules. */
  input() {
    const h = this.held, p = this.pressed;
    const inp = { dir: (h.right ? 1 : 0) - (h.left ? 1 : 0), jump: h.jump || p.jump, up: h.up || p.up, down: h.down || p.down, pressUp: p.up, pressJump: p.jump, pressDown: p.down, pressLeft: p.left, pressRight: p.right };
    p.jump = p.up = p.down = p.left = p.right = false;
    return inp;
  }

  /** The keys said under the picture (a computer's). */
  hint(s) { const n = this.q('.uc-keys'); if (n.textContent !== s) n.textContent = s; }

  /** The tabs over the picture while the map is open: 'map' or 'count' (the one shown), or null (none). */
  tabs(which) { const t = this.q('.uc-tabs'); t.classList.toggle('on', !!which); t.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.tab === which)); }

  /**
   * The count page (§10) over the picture: { title, tally: [lines], sets: [lines], pages: [labels] (each read again:
   * on.read(i)), none (said when there is no page yet), acts: [labels] (its two buttons: on.act(i)), sel (the one
   * chosen with the keys: the pages, then the buttons) } — null shuts it. Built anew only when it changes.
   */
  count(c) {
    const n = this.q('.uc-book');
    if (!c) { n.classList.remove('on'); this._count = null; return; }
    const key = JSON.stringify(c);
    if (this._count === key) return;
    this._count = key;
    const div = (s) => Object.assign(document.createElement('div'), { textContent: s });
    const btn = (label, sel, on) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (sel) b.className = 'sel'; b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); on(); b.blur(); }); return b; };
    n.querySelector('h3').textContent = c.title;
    n.querySelector('.uc-tally').replaceChildren(...c.tally.map(div));
    n.querySelector('.uc-sets').replaceChildren(...c.sets.map(div));
    const pages = n.querySelector('.uc-pages'), top = pages.scrollTop;
    pages.replaceChildren(...(c.pages.length ? c.pages.map((p, i) => btn(p, i === c.sel, () => this.on.read?.(i))) : [Object.assign(document.createElement('i'), { textContent: c.none })]));
    pages.scrollTop = top;
    n.querySelector('.uc-do').replaceChildren(...c.acts.map((a, i) => btn(a, c.sel === c.pages.length + i, () => this.on.act?.(i))));
    n.classList.add('on');
    const sel = pages.querySelector('button.sel');
    if (sel) { const a = sel.offsetTop - pages.offsetTop, b = a + sel.offsetHeight; if (a < pages.scrollTop) pages.scrollTop = a; else if (b > pages.scrollTop + pages.clientHeight) pages.scrollTop = b - pages.clientHeight; } // (the one chosen kept in view)
  }
}
