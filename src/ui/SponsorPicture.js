// The picture of the card that offers a place to a sponsor (main.js: sponsorPitch): the name of the place in large
// letters, the panel it would carry — painted the way the game paints a sponsor's panel (drawSponsor, in
// world/zones/games/Boards.js), with a stand-in name, line and logo on it — and a gold seal that says how it is sold
// ("FOR GOOD", "TOP BID", "1 OF 50"). Drawn here on a canvas, with nothing fetched: a few milliseconds when a card
// opens, and nothing for the graphics card (on a phone the card has no picture at all: styles.css).
import { drawSponsor } from '../world/zones/games/Boards.js';

const SERIF = "Georgia, 'Times New Roman', serif", SANS = 'system-ui, sans-serif';
/** The largest font up to `size` px in which `text` fits `max` px (it is set on the context). */
const fit = (ctx, text, max, size, weight, family) => { for (let px = size; px > 8; px -= 1) { ctx.font = `${weight} ${px}px ${family}`; if (ctx.measureText(text).width <= max) break; } return text; };

/** A stand-in for the sponsor's logo: a dashed ring that says where theirs goes. */
function standInLogo() {
  const c = document.createElement('canvas'), s = 160;
  c.width = s; c.height = s;
  const g = c.getContext('2d');
  g.strokeStyle = '#7a1420'; g.lineWidth = 7; g.setLineDash([15, 10]);
  g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 8, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#7a1420'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 30px ${SANS}`; g.fillText('YOUR', s / 2, s / 2 - 17);
  g.font = `800 34px ${SANS}`; g.fillText('LOGO', s / 2, s / 2 + 19);
  return c;
}

/** A gold seal with a serrated edge round a dark ring: `big` (one or two words) over `small`. */
function seal(ctx, x, y, r, big, small) {
  const teeth = 22;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(0.12);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)'; ctx.shadowBlur = r * 0.25; ctx.shadowOffsetY = r * 0.1;
  const gold = ctx.createLinearGradient(-r, -r, r, r);
  gold.addColorStop(0, '#ffe08a'); gold.addColorStop(0.5, '#f2c14e'); gold.addColorStop(1, '#c98d1f');
  ctx.fillStyle = gold;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * Math.PI * 2, k = i % 2 ? 0.88 : 1; ctx.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k); }
  ctx.closePath(); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#7a1420'; ctx.beginPath(); ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = Math.max(1.5, r * 0.035); ctx.beginPath(); ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffe9a6';
  // (words that do not fit side by side go one over the other: the last on a line of its own)
  const words = String(big).split(' '), w = r * 1.12, size = Math.round(r * 0.36);
  ctx.font = `900 ${size}px ${SERIF}`;
  if (words.length > 1 && ctx.measureText(big).width > w) {
    const top = words.slice(0, -1).join(' '), low = words[words.length - 1], two = Math.round(r * 0.3);
    ctx.fillText(fit(ctx, top, w, two, 900, SERIF), 0, -r * 0.24);
    ctx.fillText(fit(ctx, low, w, two, 900, SERIF), 0, r * 0.06);
  } else ctx.fillText(fit(ctx, big, w, size, 900, SERIF), 0, -r * 0.1);
  ctx.fillStyle = '#f2c14e';
  fit(ctx, small, r * 1.08, Math.round(r * 0.15), 800, SANS);
  ctx.fillText(small, 0, r * 0.36);
  ctx.restore();
}

/**
 * The picture, `w` by `h` pixels (taller than wide reads best: the card gives it a third of its width). `place`: the
 * big words over the panel; `sub`: a line under them; `seal`: [a big word, a small one]; `ribbon`: a word along the
 * top of the panel, as over the board of a game ("OUR AWESOME SPONSOR").
 */
export function sponsorPicture(w, h, { place = '', sub = '', seal: words = null, ribbon = '' } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // the name of the place, large, and what it is under it
  ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0, 0, 0, 0.45)'; ctx.shadowOffsetY = 3;
  ctx.fillText(fit(ctx, place, w * 0.92, Math.round(h * 0.1), 'italic 900', "'Arial Black', Impact, Arial, sans-serif"), w / 2, h * 0.14);
  ctx.shadowColor = 'transparent';
  if (sub) { ctx.fillStyle = '#f2c14e'; ctx.fillText(fit(ctx, sub, w * 0.9, Math.round(h * 0.042), 800, SANS), w / 2, h * 0.225); }
  // the panel, as the game paints it, with a stand-in sponsor on it
  const pw = w * 0.9, ph = pw * (ribbon ? 0.44 : 0.36);
  ctx.save();
  ctx.translate(w / 2, h * 0.47); ctx.rotate(-0.05);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.4)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#000'; ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
  ctx.shadowColor = 'transparent';
  ctx.translate(-pw / 2, -ph / 2);
  ctx.beginPath(); ctx.rect(0, 0, pw, ph); ctx.clip();
  drawSponsor(ctx, pw, ph, { title: 'Your name here', subtitle: 'your line · your link', logo: standInLogo() }, { label: ribbon });
  ctx.restore();
  if (words) seal(ctx, w * 0.73, h * 0.76, Math.min(w, h) * 0.2, words[0], words[1] || '');
  return c;
}
