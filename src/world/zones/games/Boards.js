// Signs drawn on a canvas and hung in the world: the scoreboards of the games (four lists: today, this week,
// this month, all time — a marquee of light bulbs, medals for the first three) and the sponsor panels that go
// with them ("your brand here" until someone takes it).
import * as THREE from 'three';

const SERIF = "Georgia, 'Times New Roman', serif", SANS = 'system-ui, sans-serif';
/**
 * The owner's switch `sponsors` (app/config.js), for whatever paints a sponsor's place. Off, nothing in the world
 * speaks of sponsors: a panel is fairground stripes and no word, whoever holds it; the board of five carries the
 * fair's name alone; the board of the Trading Post lists the games; the wall of thanks is bare rock. main.js sets
 * it, then has every place painted again.
 */
export const sponsorBoards = { on: true };
export const PERIODS = [['day', 'TODAY'], ['week', 'THIS WEEK'], ['month', 'THIS MONTH'], ['all', 'ALL TIME']];

/**
 * A flat sign drawn with a canvas: { mesh, redraw(), canvas }. `draw(ctx, w, h)` paints it. `both`: it reads
 * the right way round from behind too (a second face, back to back with the first: what stands in the open
 * and is walked round — a banner over a track, a board of scores). Without it the back shows the front
 * through, as in a mirror: for what has its back to a wall.
 */
export function canvasBoard(w, h, draw, width, height, { both = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, side: both ? THREE.FrontSide : THREE.DoubleSide, toneMapped: false }));
  if (both) { const back = new THREE.Mesh(mesh.geometry, mesh.material); back.rotation.y = Math.PI; back.position.z = -0.03; mesh.add(back); }
  const redraw = () => { draw(canvas.getContext('2d'), w, h); texture.needsUpdate = true; };
  redraw();
  return { mesh, redraw, canvas };
}

const fit = (ctx, text, max) => { let s = String(text); while (s.length > 1 && ctx.measureText(s).width > max) s = s.slice(0, -1); return s; };
/** Sets the largest font up to `size` px in which `text` fits `max` px, and returns the text. */
const shrink = (ctx, text, max, size, weight, family) => {
  for (let px = size; px > 8; px -= 2) { ctx.font = `${weight} ${px}px ${family}`; if (ctx.measureText(text).width <= max) break; }
  return text;
};

const rounded = (ctx, x, y, w, h, r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); };
const MEDALS = [['#ffe27a', '#d99a12', '#5a3a00'], ['#f4f6fa', '#9aa3b2', '#2c3340'], ['#f0b98a', '#b0622a', '#42200a']]; // gold, silver, bronze: light, dark, ink
const RIBBONS = { day: ['#e9573f', '#b3261e'], week: ['#2bb3a3', '#14756b'], month: ['#8e6bd8', '#5a3aa6'], all: ['#f6c945', '#c98a10'] };

/** The night behind a board of the fair, rays fanning out from its title, a frame of gold with a bulb every few fingers. */
function marquee(ctx, w, h) {
  // the night behind, rays fanning out from the title
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1b1440'); sky.addColorStop(0.55, '#141a3a'); sky.addColorStop(1, '#0c1226');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, 70);
  for (let k = 0; k < 28; k++) { ctx.rotate((Math.PI * 2) / 28); ctx.fillStyle = k % 2 ? 'rgba(255, 214, 110, 0.055)' : 'rgba(255, 255, 255, 0.02)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-70, 1100); ctx.lineTo(70, 1100); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // the frame: gold, with a bulb every few fingers
  const gold = ctx.createLinearGradient(0, 0, w, h);
  gold.addColorStop(0, '#f9dc7c'); gold.addColorStop(0.5, '#c8901a'); gold.addColorStop(1, '#f6d266');
  ctx.strokeStyle = gold; ctx.lineWidth = 22; rounded(ctx, 13, 13, w - 26, h - 26, 26); ctx.stroke();
  ctx.strokeStyle = '#5c3a06'; ctx.lineWidth = 2; rounded(ctx, 25, 25, w - 50, h - 50, 18); ctx.stroke();
  const bulb = (x, y, k) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, 13);
    g.addColorStop(0, '#fffdf0'); g.addColorStop(0.35, k % 2 ? '#ffe9a6' : '#fff6d6'); g.addColorStop(0.6, 'rgba(255, 196, 70, 0.55)'); g.addColorStop(1, 'rgba(255, 180, 40, 0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fill();
  };
  const nx = Math.round((w - 60) / 46), ny = Math.round((h - 60) / 46);
  for (let k = 0; k <= nx; k++) { bulb(30 + (k * (w - 60)) / nx, 13, k); bulb(30 + (k * (w - 60)) / nx, h - 13, k + 1); }
  for (let k = 1; k < ny; k++) { bulb(13, 30 + (k * (h - 60)) / ny, k); bulb(w - 13, 30 + (k * (h - 60)) / ny, k + 1); }
}

/**
 * The scoreboard of a game, in the manner of a fairground marquee: a frame of light bulbs, the name of the
 * game in gold, four lists (today, this week, this month, all time) with medals for the first three.
 * `lists`: { day, week, month, all }, each [{ name, score }] best first (null while they have not been
 * fetched); `format(score)` writes a score (a time, points); `me`: the visitor's own name, picked out.
 * `room`: { name, lists } in a room a player made — the board then shows the room on the left and the world
 * on the right, each today and of all time.
 */
export function drawScores(ctx, w, h, { title, sub, lists, format, me, room = null }) {
  marquee(ctx, w, h);
  // the name of the game, in gold on its shadow, a star on either side
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  const text = shrink(ctx, title, w - 250, 66, 900, SERIF), tw = ctx.measureText(text).width;
  ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = '#5a0d16'; ctx.strokeText(text, w / 2, 76);
  const tg = ctx.createLinearGradient(0, 44, 0, 108);
  tg.addColorStop(0, '#fff3b8'); tg.addColorStop(0.5, '#f6c945'); tg.addColorStop(1, '#d08a12');
  ctx.fillStyle = tg; ctx.fillText(text, w / 2, 76);
  const star = (x, y, r) => { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, q = k % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); };
  ctx.fillStyle = '#f6c945';
  for (const g of [-1, 1]) { star(w / 2 + g * (tw / 2 + 44), 76, 20); star(w / 2 + g * (tw / 2 + 84), 82, 11); }
  ctx.fillStyle = '#d9d2f0';
  ctx.fillText(shrink(ctx, sub.toUpperCase(), w - 140, 22, 700, SANS), w / 2, 128);
  // the four lists
  const top = 152, gap = 14, pw = (w - 76 - gap) / 2, ph = (h - top - 44 - gap) / 2, rows = 5, head = 46, lh = (ph - head - 14) / rows;
  // (in a room a player made: the room and the world side by side — [which list, its title, where from, how it is dressed])
  const where = room ? String(room.name || 'This room').toUpperCase() : '';
  const panels = room ? [['day', `TODAY · ${where}`, room.lists, 'week'], ['day', 'TODAY · THE WORLD', lists, 'day'], ['all', `ALL TIME · ${where}`, room.lists, 'month'], ['all', 'ALL TIME · THE WORLD', lists, 'all']]
    : PERIODS.map(([key, label]) => [key, label, lists, key]);
  panels.forEach(([period, label, from, key], k) => {
    const x0 = 38 + (k % 2) * (pw + gap), y0 = top + Math.floor(k / 2) * (ph + gap), [c0, c1] = RIBBONS[key];
    ctx.fillStyle = key === 'all' ? 'rgba(74, 52, 8, 0.6)' : 'rgba(8, 10, 28, 0.62)'; rounded(ctx, x0, y0, pw, ph, 16); ctx.fill();
    ctx.strokeStyle = key === 'all' ? 'rgba(246, 201, 69, 0.85)' : 'rgba(255, 255, 255, 0.16)'; ctx.lineWidth = key === 'all' ? 3 : 1.5; rounded(ctx, x0, y0, pw, ph, 16); ctx.stroke();
    // its ribbon
    const rg = ctx.createLinearGradient(0, y0, 0, y0 + head);
    rg.addColorStop(0, c0); rg.addColorStop(1, c1);
    ctx.fillStyle = rg; rounded(ctx, x0 + 14, y0 - 6, pw - 28, head, 10); ctx.fill();
    ctx.fillStyle = key === 'all' ? '#3a2600' : '#fff'; ctx.textAlign = 'center';
    ctx.fillText(shrink(ctx, key === 'all' ? `♛  ${label}  ♛` : label, pw - 52, 26, 800, SANS), x0 + pw / 2, y0 - 6 + head / 2 + 1);
    const list = from ? from[period] : null;
    if (!list || !list.length) {
      // (a score made without an account is on the list of the day only — server/scores.js —: the three other
      // lists say so while they are empty, where one looks for one's score and does not find it)
      const cy = y0 + head + (ph - head) / 2, kept = !!list && period !== 'day';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'; ctx.font = `600 25px ${SANS}`;
      ctx.fillText(list ? (period === 'all' ? 'Be the first!' : 'Nobody yet — your turn') : '…', x0 + pw / 2, cy - (kept ? 15 : 0));
      if (kept) { ctx.fillStyle = 'rgba(255, 255, 255, 0.42)'; ctx.font = `600 19px ${SANS}`; ctx.fillText('with a free account, your score stays here', x0 + pw / 2, cy + 19); }
      return;
    }
    list.slice(0, rows).forEach((e, i) => {
      const y = y0 + head + 6 + lh * (i + 0.5), mine = !!me && e.name.toLowerCase() === me.toLowerCase();
      if (mine) { ctx.fillStyle = 'rgba(246, 201, 69, 0.2)'; rounded(ctx, x0 + 8, y - lh / 2 + 2, pw - 16, lh - 4, 8); ctx.fill(); ctx.strokeStyle = 'rgba(246, 201, 69, 0.7)'; ctx.lineWidth = 1.5; ctx.stroke(); }
      else if (i % 2 === 0) { ctx.fillStyle = 'rgba(255, 255, 255, 0.045)'; rounded(ctx, x0 + 8, y - lh / 2 + 2, pw - 16, lh - 4, 8); ctx.fill(); }
      // the rank: a medal for the first three
      const bx = x0 + 36;
      if (i < 3) {
        const [light, dark, ink] = MEDALS[i], mg = ctx.createRadialGradient(bx - 5, y - 6, 2, bx, y, 19);
        mg.addColorStop(0, light); mg.addColorStop(1, dark);
        ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(bx, y, 18, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = ink; ctx.font = `900 22px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), bx, y + 1);
      } else { ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'; ctx.font = `700 22px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), bx, y + 1); }
      const score = format(e.score);
      ctx.font = `800 ${i === 0 ? 31 : 28}px ${SANS}`; ctx.textAlign = 'right';
      ctx.fillStyle = i === 0 ? '#ffd95e' : mine ? '#fff3b8' : '#ffffff';
      ctx.fillText(score, x0 + pw - 20, y + 1);
      const sw = ctx.measureText(score).width;
      ctx.font = `${mine || i === 0 ? 800 : 600} ${i === 0 ? 30 : 27}px ${SANS}`; ctx.textAlign = 'left';
      ctx.fillStyle = i === 0 ? '#fff3b8' : mine ? '#ffe9a6' : '#e8e6f5';
      ctx.fillText(fit(ctx, e.name, pw - 96 - sw), x0 + 66, y + 1);
    });
  });
}

/**
 * The board of the five sponsors of a big attraction, beside its board of scores, in the same manner: who they
 * are, the one who put in the most first — the one whose panel is over the board of scores is marked —, and the
 * places still free. `rows`: up to five, in that order: { state: 'live' | 'pending' | 'taken' | 'free', title,
 * subtitle, logo (an image ready to be drawn, or null), figure (what was bid: "$12", or ''), mine (the visitor's
 * own), top (on the panel), offer (what a free place goes for: "from $1 · step up and bid", or '') }.
 * Drawn on a sheet of 640 × 904 (scale it for another size).
 */
export function drawSponsorList(ctx, w, h, rows = []) {
  marquee(ctx, w, h);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  if (!sponsorBoards.on) {
    // (the sponsors are switched off: the fair's own name under a big star, and nobody's)
    const star = (x, y, r) => { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, q = k % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); };
    const sg = ctx.createLinearGradient(0, h * 0.2, 0, h * 0.52);
    sg.addColorStop(0, '#fff3b8'); sg.addColorStop(0.5, '#f6c945'); sg.addColorStop(1, '#d08a12');
    ctx.fillStyle = sg; star(w / 2, h * 0.36, 150);
    for (const [word, y, size] of [['ATOMIC', h * 0.62, 96], ['OASIS', h * 0.74, 96]]) {
      const text = shrink(ctx, word, w - 150, size, 900, SERIF);
      ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = '#5a0d16'; ctx.strokeText(text, w / 2, y);
      ctx.fillStyle = '#f6c945'; ctx.fillText(text, w / 2, y);
    }
    ctx.fillStyle = '#d9d2f0';
    ctx.fillText(shrink(ctx, 'A FAIR AT THE END OF THE WORLD', w - 130, 24, 700, SANS), w / 2, h * 0.84);
    return;
  }
  const head = shrink(ctx, 'OUR SPONSORS', w - 170, 56, 900, SERIF), tw = ctx.measureText(head).width;
  ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#5a0d16'; ctx.strokeText(head, w / 2, 76);
  const tg = ctx.createLinearGradient(0, 48, 0, 104);
  tg.addColorStop(0, '#fff3b8'); tg.addColorStop(0.5, '#f6c945'); tg.addColorStop(1, '#d08a12');
  ctx.fillStyle = tg; ctx.fillText(head, w / 2, 76);
  const star = (x, y, r) => { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, q = k % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); };
  ctx.fillStyle = '#f6c945';
  for (const g of [-1, 1]) star(w / 2 + g * (tw / 2 + 34), 76, 16);
  ctx.fillStyle = '#d9d2f0';
  ctx.fillText(shrink(ctx, 'THE HIGHEST BID IS ON THE PANEL ABOVE', w - 110, 18, 700, SANS), w / 2, 122);
  const N = 5, top = 146, gap = 10, rh = (h - 40 - top - gap * (N - 1)) / N, x0 = 34, x1 = w - 34;
  for (let i = 0; i < N; i++) {
    const r = rows[i] || { state: 'free', offer: '' }, y0 = top + i * (rh + gap), cy = y0 + rh / 2, free = r.state === 'free';
    // the row: gold for the one on the panel, dark for the others, dashed for a free place
    if (r.top) { ctx.fillStyle = 'rgba(74, 52, 8, 0.62)'; rounded(ctx, x0, y0, x1 - x0, rh, 16); ctx.fill(); ctx.strokeStyle = '#f6c945'; ctx.lineWidth = 3; ctx.stroke(); }
    else if (!free) { ctx.fillStyle = 'rgba(8, 10, 28, 0.62)'; rounded(ctx, x0, y0, x1 - x0, rh, 16); ctx.fill(); ctx.strokeStyle = r.mine ? 'rgba(110, 240, 140, 0.8)' : 'rgba(255, 255, 255, 0.18)'; ctx.lineWidth = r.mine ? 2.5 : 1.5; ctx.stroke(); }
    else { ctx.save(); ctx.setLineDash([10, 8]); ctx.strokeStyle = 'rgba(255, 233, 166, 0.45)'; ctx.lineWidth = 2; rounded(ctx, x0, y0, x1 - x0, rh, 16); ctx.stroke(); ctx.restore(); }
    // its rank: a medal for the first three that are held
    const bx = x0 + 34;
    if (!free && i < 3) {
      const [light, dark, ink] = MEDALS[i], mg = ctx.createRadialGradient(bx - 5, cy - 6, 2, bx, cy, 21);
      mg.addColorStop(0, light); mg.addColorStop(1, dark);
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(bx, cy, 20, 0, 7); ctx.fill();
      ctx.fillStyle = ink; ctx.font = `900 22px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), bx, cy + 1);
    } else { ctx.fillStyle = free ? 'rgba(255, 255, 255, 0.35)' : 'rgba(255, 255, 255, 0.6)'; ctx.font = `700 22px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), bx, cy + 1); }
    // its logo, or its initials, or a plus for a free place
    const S = Math.min(84, rh - 26), lx = x0 + 70, ly = cy - S / 2;
    if (free) {
      ctx.save(); ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(255, 233, 166, 0.5)'; ctx.lineWidth = 2; rounded(ctx, lx, ly, S, S, 12); ctx.stroke(); ctx.restore();
      ctx.fillStyle = 'rgba(255, 233, 166, 0.7)'; ctx.font = `300 54px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText('+', lx + S / 2, cy + 2);
    } else if (r.logo) {
      ctx.fillStyle = '#f6f1e6'; rounded(ctx, lx, ly, S, S, 12); ctx.fill();
      const iw = r.logo.width || 1, ih = r.logo.height || 1, q = Math.min((S * 0.86) / iw, (S * 0.86) / ih);
      try { ctx.drawImage(r.logo, lx + (S - iw * q) / 2, ly + (S - ih * q) / 2, iw * q, ih * q); } catch { /* a broken picture: the frame alone */ }
    } else {
      let hh = 0;
      for (const c of String(r.title || '?')) hh = (hh * 31 + c.charCodeAt(0)) >>> 0;
      ctx.fillStyle = `hsl(${hh % 360}, 52%, 40%)`; rounded(ctx, lx, ly, S, S, 12); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `800 32px ${SANS}`; ctx.textAlign = 'center';
      ctx.fillText(String(r.title || '?').trim().split(/\s+/).slice(0, 2).map((w2) => [...w2][0] || '').join('').toUpperCase(), lx + S / 2, cy + 1);
    }
    // its words, and on the right what it put in
    const tx = lx + S + 18;
    let right = x1 - 18;
    if (r.figure) {
      ctx.font = `800 28px ${SANS}`; ctx.textAlign = 'right'; ctx.fillStyle = '#ffd95e';
      ctx.fillText(r.figure, right, r.top || r.mine ? cy - 12 : cy);
      if (r.top || r.mine) { ctx.font = `800 13px ${SANS}`; ctx.fillStyle = r.mine ? '#6ef08c' : '#f6c945'; ctx.fillText(r.mine ? 'YOURS' : '★ ON THE PANEL', right, cy + 20); }
      right -= Math.max(ctx.measureText(r.figure).width, 96) + 16;
    }
    ctx.textAlign = 'left';
    const name = free ? 'Your brand here' : r.state === 'taken' ? 'A new sponsor' : r.title || '';
    const line = free ? r.offer || 'a place for a sponsor' : r.state === 'taken' ? 'coming soon' : r.state === 'pending' ? `${r.subtitle ? `${r.subtitle} · ` : ''}awaiting approval` : r.subtitle || '';
    ctx.font = `800 30px ${SANS}`; ctx.fillStyle = free ? 'rgba(255, 243, 184, 0.75)' : r.top ? '#fff3b8' : '#ffffff';
    ctx.fillText(fit(ctx, name, right - tx), tx, line ? cy - 14 : cy);
    if (line) { ctx.font = `600 20px ${SANS}`; ctx.fillStyle = free ? 'rgba(217, 210, 240, 0.7)' : '#d9d2f0'; ctx.fillText(fit(ctx, line, right - tx), tx, cy + 20); }
  }
}

/** Is this colour (#rrggbb) a dark one? (what is written on it is then written in a light ink) */
const dark = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) < 140; };

/**
 * A sponsor panel. `sponsor`: null (the panel is for hire) or { title, subtitle, logo: an image ready to be
 * drawn, bg: the colour behind it (#rrggbb, the administrator's choice; cream without) }. `what` says what
 * is sponsored ("this game", "this gondola"…), `price` what it costs; `label`: a word written in a ribbon
 * along the top of a panel that has a sponsor ("OUR AWESOME SPONSOR", over the board of a game).
 */
export function drawSponsor(ctx, w, h, sponsor, { what = 'this game', price = '', label = '' } = {}) {
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  if (!sponsor || !sponsorBoards.on) {
    // for hire: fairground stripes, an invitation
    for (let x = -h, i = 0; x < w; x += 46, i++) {
      ctx.fillStyle = i % 2 ? '#f6e7b8' : '#f2c14e';
      ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + h, 0); ctx.lineTo(x + h + 46, 0); ctx.lineTo(x + 46, h); ctx.closePath(); ctx.fill();
    }
    // (the sponsors are switched off: the stripes and a rim, no word — whoever holds the place)
    if (!sponsorBoards.on) { ctx.strokeStyle = '#7a1420'; ctx.lineWidth = Math.max(4, h * 0.05); ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth); return; }
    ctx.fillStyle = 'rgba(122, 20, 32, 0.93)'; ctx.fillRect(w * 0.06, h * 0.14, w * 0.88, h * 0.72);
    ctx.strokeStyle = '#f6e7b8'; ctx.lineWidth = Math.max(3, h * 0.022); ctx.strokeRect(w * 0.06, h * 0.14, w * 0.88, h * 0.72);
    ctx.fillStyle = '#f6e7b8';
    ctx.fillText(shrink(ctx, 'YOUR BRAND HERE', w * 0.8, Math.round(h * 0.3), 700, SERIF), w / 2, h * 0.42);
    ctx.fillStyle = '#f2c14e';
    ctx.fillText(shrink(ctx, `Sponsor ${what}${price ? ` · ${price}` : ''}`, w * 0.8, Math.round(h * 0.13), 600, SANS), w / 2, h * 0.7);
    return;
  }
  const bg = /^#[0-9a-f]{6}$/.test(sponsor.bg || '') ? sponsor.bg : '#fbf7ec', night = dark(bg);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = Math.max(4, h * 0.03); ctx.strokeRect(4, 4, w - 8, h - 8);
  // (over the board of a game: a ribbon along the top says whose panel this is)
  const top = label ? h * 0.22 : 0, body = h - top;
  if (label) {
    const g = ctx.createLinearGradient(0, 0, 0, top);
    g.addColorStop(0, '#8a1826'); g.addColorStop(1, '#5d0f1a');
    ctx.fillStyle = g; ctx.fillRect(4, 4, w - 8, top);
    ctx.fillStyle = '#f2c14e'; ctx.fillRect(4, top + 2, w - 8, Math.max(2, h * 0.012));
    ctx.fillStyle = '#ffe9a6';
    ctx.fillText(shrink(ctx, `★  ${label}  ★`, w * 0.86, Math.round(top * 0.62), 800, SANS), w / 2, 4 + top / 2 + 1);
  }
  let x0 = w * 0.06;
  if (sponsor.logo) {
    const s = body * 0.76, iw = sponsor.logo.width || 1, ih = sponsor.logo.height || 1, k = Math.min(s / iw, s / ih);
    try { ctx.drawImage(sponsor.logo, x0 + (s - iw * k) / 2, top + (body - ih * k) / 2, iw * k, ih * k); } catch { /* a broken picture: the text alone */ }
    x0 += s + w * 0.04;
  }
  const tw = w - x0 - w * 0.05, cx = x0 + tw / 2;
  ctx.fillStyle = night ? '#fdf8ea' : '#1c2a22';
  ctx.fillText(shrink(ctx, sponsor.title || '', tw, Math.round(body * (sponsor.subtitle ? 0.3 : 0.38)), 700, SERIF), cx, top + body * (sponsor.subtitle ? 0.4 : 0.5));
  if (sponsor.subtitle) { ctx.fillStyle = night ? '#c9d2cb' : '#5b6b5f'; ctx.fillText(shrink(ctx, sponsor.subtitle, tw, Math.round(body * 0.15), 500, SANS), cx, top + body * 0.72); }
  // (how many times visitors opened this sponsor's site from the game — counted by the server, for a place that
  // has a site: a small plate in the corner, for the sponsor to see what its panel brings, and for who would
  // take the next one)
  if (Number.isInteger(sponsor.clicks)) {
    const n = sponsor.clicks, words = `↗ ${n.toLocaleString('en-US')} click${n === 1 ? '' : 's'}`, fh = Math.max(13, Math.round(body * 0.105));
    ctx.font = `700 ${fh}px ${SANS}`;
    const pw = ctx.measureText(words).width + fh * 1.3, ph = fh * 1.7, px = w - pw - Math.max(10, h * 0.045), py = h - ph - Math.max(10, h * 0.05);
    ctx.fillStyle = night ? 'rgba(253, 248, 234, 0.16)' : 'rgba(28, 42, 34, 0.9)'; rounded(ctx, px, py, pw, ph, ph / 2); ctx.fill();
    ctx.fillStyle = night ? '#fdf8ea' : '#ffe9a6'; ctx.textAlign = 'center'; ctx.fillText(words, px + pw / 2, py + ph / 2 + 1);
  }
}
