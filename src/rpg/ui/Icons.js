// The pictures of the powers: small paintings in a frame, as on the skill bars of the games this one looks up to —
// not flat signs. Each is painted here, once, by the page itself (a canvas, then kept as an image): a dark ground
// in the colours of what the power is made of, its subject in light on it, a frame. No image file.
//
// A power is painted by its own name when it has a painting here, else by its kind.
// A component is painted by its place on the shell (PART), in the colour of its rarity.

const S = 128; // how large one is painted (it is shown smaller: it stays sharp on dense screens)
const TAU = Math.PI * 2;
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
/** The colours of an element: the ground (deep, mid), then light from its edge to its heart (hot, bright, white). */
const PAL = {
  fire: { deep: [46, 9, 6], mid: [128, 30, 8], hot: [255, 112, 18], bright: [255, 200, 64], white: [255, 247, 214] },
  lightning: { deep: [7, 12, 48], mid: [24, 52, 140], hot: [64, 146, 255], bright: [168, 220, 255], white: [240, 250, 255] },
  force: { deep: [40, 24, 6], mid: [116, 74, 14], hot: [240, 168, 36], bright: [255, 226, 122], white: [255, 251, 226] },
  frost: { deep: [8, 26, 50], mid: [36, 104, 156], hot: [118, 200, 250], bright: [204, 240, 255], white: [246, 252, 255] },
  void: { deep: [3, 28, 26], mid: [8, 92, 80], hot: [34, 214, 166], bright: [150, 255, 222], white: [236, 255, 248] },
};
const STEEL = { dark: [38, 40, 52], mid: [112, 118, 136], light: [214, 220, 232] };

/** Draws that are the same every time: a painting does not change from one visit to the next. */
const draws = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

// ---- what a painting is made of
function blotch(ctx, x, y, r, col, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgb(col, a)); g.addColorStop(1, rgb(col, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
/** The ground: dark, lit from where the subject will be, laid on in large soft touches. */
function ground(ctx, P, rnd, lx = 50, ly = 50) {
  const g = ctx.createRadialGradient(lx, ly, 4, 50, 50, 78);
  g.addColorStop(0, rgb(P.mid)); g.addColorStop(0.55, rgb(P.deep)); g.addColorStop(1, 'rgb(5,3,9)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 100, 100);
  for (let k = 0; k < 16; k++) blotch(ctx, rnd() * 100, rnd() * 100, 9 + rnd() * 24, k % 3 ? P.deep : P.mid, 0.2 + rnd() * 0.18);
}
/** A flame: its foot at (x, y), `h` tall, `w` wide, its tip leaning by `lean` — painted from its edge to its heart. */
function flame(ctx, x, y, w, h, lean, P, glow = 7) {
  const pass = (k, col, blur) => {
    const ww = w * k, hh = h * (0.5 + 0.5 * k), ty = y - hh, tx = x + lean * (0.35 + 0.65 * k);
    ctx.beginPath();
    ctx.moveTo(x - ww / 2, y - ww * 0.15);
    ctx.bezierCurveTo(x - ww * 0.64, y - hh * 0.45, tx - ww * 0.14, ty + hh * 0.3, tx, ty);
    ctx.bezierCurveTo(tx + ww * 0.1, ty + hh * 0.38, x + ww * 0.68, y - hh * 0.4, x + ww / 2, y - ww * 0.15);
    ctx.quadraticCurveTo(x, y + ww * 0.34, x - ww / 2, y - ww * 0.15);
    ctx.shadowColor = rgb(col, 0.95); ctx.shadowBlur = blur; ctx.fillStyle = rgb(col); ctx.fill();
  };
  pass(1, P.hot, glow); pass(0.64, P.bright, 2); pass(0.32, P.white, 0);
  ctx.shadowBlur = 0;
}
/** …the same, pointing along `angle` (0: up; clockwise) from (x, y). */
function flameAt(ctx, x, y, angle, w, h, P, lean = 0, glow = 7) { ctx.save(); ctx.translate(x, y); ctx.rotate(angle); flame(ctx, 0, 0, w, h, lean, P, glow); ctx.restore(); }
/** A ball of light: white at its heart, its colour at its edge, a glow round it. */
function orb(ctx, x, y, r, P, halo = 1.9) {
  blotch(ctx, x, y, r * halo, P.hot, 0.55);
  const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.05, x, y, r);
  g.addColorStop(0, rgb(P.white)); g.addColorStop(0.45, rgb(P.bright)); g.addColorStop(0.85, rgb(P.hot)); g.addColorStop(1, rgb(P.mid, 0.9));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
/** The way of a bolt of lightning from a to b: broken again and again, each time less. → [[x, y], …] */
function way(ax, ay, bx, by, rnd, rough = 0.28, depth = 3) {
  let pts = [[ax, ay], [bx, by]];
  for (let d = 0; d < depth; d++) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], k = (rnd() - 0.5) * rough * 2;
      out.push([(p[0] + q[0]) / 2 - dy * k, (p[1] + q[1]) / 2 + dx * k], q);
    }
    pts = out; rough *= 0.62;
  }
  return pts;
}
/** A bolt of lightning along a way: a glow, its colour, a white core. `w`: how thick. */
function bolt(ctx, pts, w, P) {
  ctx.lineJoin = 'miter'; ctx.lineCap = 'round'; ctx.miterLimit = 4;
  const line = (width, col, blur) => {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = blur; ctx.strokeStyle = col; ctx.lineWidth = width; ctx.stroke();
  };
  line(w * 2.1, rgb(P.hot, 0.55), 9); line(w, rgb(P.bright), 4); line(w * 0.42, rgb(P.white), 0);
  ctx.shadowBlur = 0;
}
/** …with smaller ones leaving it. */
function forked(ctx, ax, ay, bx, by, w, P, rnd, forks = 2, rough = 0.28) {
  const pts = way(ax, ay, bx, by, rnd, rough);
  for (let k = 0; k < forks; k++) {
    const i = 1 + Math.floor(rnd() * (pts.length - 3)), p = pts[i], a = Math.atan2(by - ay, bx - ax) + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6), len = 12 + rnd() * 16;
    bolt(ctx, way(p[0], p[1], p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len, rnd, 0.3, 2), w * 0.45, P);
  }
  bolt(ctx, pts, w, P);
}
/** A crescent, as a blade leaves in the air: round (cx, cy), from angle a0 to a1, thick where it leads. */
function crescent(ctx, cx, cy, r, a0, a1, w, P) {
  const n = 22, outer = [], inner = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, k = Math.sin(Math.min(1, t * 1.25) * Math.PI) ** 0.7 * (0.35 + 0.65 * t); outer.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); inner.push([cx + Math.cos(a) * (r - w * k), cy + Math.sin(a) * (r - w * k)]); }
  const shape = (pts2, col, blur) => { ctx.beginPath(); ctx.moveTo(outer[0][0], outer[0][1]); for (const p of outer) ctx.lineTo(p[0], p[1]); for (let i = pts2.length - 1; i >= 0; i--) ctx.lineTo(pts2[i][0], pts2[i][1]); ctx.closePath(); ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = blur; ctx.fillStyle = col; ctx.fill(); };
  shape(inner, rgb(P.hot), 8);
  shape(inner.map((p, i) => [(p[0] + outer[i][0] * 1.4) / 2.4, (p[1] + outer[i][1] * 1.4) / 2.4]), rgb(P.bright), 2);
  shape(inner.map((p, i) => [(p[0] + outer[i][0] * 5) / 6, (p[1] + outer[i][1] * 5) / 6]), rgb(P.white), 0);
  ctx.shadowBlur = 0;
}
/** A ring lying on the ground, seen from the side. */
function ring(ctx, cx, cy, rx, ry, w, col, a = 1, blur = 5) {
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  ctx.shadowColor = rgb(col); ctx.shadowBlur = blur; ctx.strokeStyle = rgb(col, a); ctx.lineWidth = w; ctx.stroke(); ctx.shadowBlur = 0;
}
/** A crystal of frost: six arms, each with its two barbs. */
function flake(ctx, x, y, r, P, w = 3) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = rgb(P.white); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 2 + w * 2;
  for (let k = 0; k < 6; k++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r); ctx.moveTo(0, -r * 0.55); ctx.lineTo(-r * 0.24, -r * 0.8); ctx.moveTo(0, -r * 0.55); ctx.lineTo(r * 0.24, -r * 0.8); ctx.stroke();
  }
  ctx.restore(); ctx.shadowBlur = 0;
}
/** A hole in the world: nothing in the middle, a rim of light round it, brighter on one side. */
function hole(ctx, x, y, r, P) {
  const g = ctx.createRadialGradient(x, y, r * 0.7, x, y, r * 1.9);
  g.addColorStop(0, rgb(P.hot, 0.75)); g.addColorStop(1, rgb(P.hot, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
  ctx.fillStyle = 'rgb(2,3,4)'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ring(ctx, x, y, r, r, Math.max(1.2, r * 0.16), P.bright, 1, 6);
  ctx.strokeStyle = rgb(P.white); ctx.lineWidth = Math.max(1, r * 0.12); ctx.beginPath(); ctx.arc(x, y, r, 3.4, 4.9); ctx.stroke();
}
/** Sparks. */
function sparks(ctx, rnd, n, x, y, r, P) {
  for (let k = 0; k < n; k++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r, s = 0.7 + rnd() * 1.4; ctx.fillStyle = rgb(k % 2 ? P.bright : P.white, 0.9); ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 3; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, s, 0, TAU); ctx.fill(); }
  ctx.shadowBlur = 0;
}
/** A shield, its top at y: seen from the front. */
function shield(ctx, cx, y, w, h, P) {
  const path = (k) => { const ww = w * k, hh = h * k, x = cx, t = y + (h - hh) * 0.42; ctx.beginPath(); ctx.moveTo(x - ww / 2, t); ctx.quadraticCurveTo(x, t - hh * 0.12, x + ww / 2, t); ctx.lineTo(x + ww / 2, t + hh * 0.5); ctx.quadraticCurveTo(x + ww * 0.42, t + hh * 0.86, x, t + hh); ctx.quadraticCurveTo(x - ww * 0.42, t + hh * 0.86, x - ww / 2, t + hh * 0.5); ctx.closePath(); };
  path(1); ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 9;
  let g = ctx.createLinearGradient(cx - w / 2, y, cx + w / 2, y + h); g.addColorStop(0, rgb(P.white)); g.addColorStop(0.35, rgb(P.bright)); g.addColorStop(1, rgb(P.mid));
  ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0;
  path(0.8); g = ctx.createLinearGradient(cx - w / 2, y, cx + w / 2, y + h); g.addColorStop(0, rgb(STEEL.light)); g.addColorStop(0.5, rgb(STEEL.mid)); g.addColorStop(1, rgb(STEEL.dark));
  ctx.fillStyle = g; ctx.fill();
  // (its boss, and a light across it)
  orb(ctx, cx, y + h * 0.45, w * 0.13, P, 1.5);
  ctx.save(); path(0.8); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.moveTo(cx - w, y); ctx.lineTo(cx - w * 0.05, y); ctx.lineTo(cx - w * 0.45, y + h); ctx.lineTo(cx - w, y + h); ctx.fill(); ctx.restore();
}
/** A small robot, seen as a shape only: a round head on a body. */
function robot(ctx, x, y, s, col, a = 1) {
  ctx.fillStyle = rgb(col, a);
  ctx.beginPath(); ctx.arc(x, y - s * 1.25, s * 0.78, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - s * 0.55, y - s * 0.6); ctx.lineTo(x + s * 0.55, y - s * 0.6); ctx.lineTo(x + s * 0.4, y + s * 0.5); ctx.lineTo(x - s * 0.4, y + s * 0.5); ctx.closePath(); ctx.fill();
}

// ---- the paintings
const PAINT = {
  // a dart of fire, thrown
  ember(ctx, P, rnd) {
    ground(ctx, P, rnd, 62, 38);
    ctx.strokeStyle = rgb(P.hot, 0.5); ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (const [a, b] of [[10, 70], [26, 88], [8, 48]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a + 22, b - 20); ctx.stroke(); }
    flameAt(ctx, 66, 34, 3.93, 30, 78, P, 0, 9); // (its head leads, up and to the right; its flame trails behind)
    sparks(ctx, rnd, 9, 44, 58, 34, P);
  },
  // a ball of fire, and the flames it leaves behind it
  fireball(ctx, P, rnd) {
    ground(ctx, P, rnd, 60, 40);
    for (const [turn, w, h] of [[-0.5, 26, 50], [0.5, 26, 50], [0, 36, 74]]) flameAt(ctx, 58, 42, Math.PI * 1.25 + turn * 0.6, w, h, P, turn * 8);
    orb(ctx, 60, 40, 23, P);
    ctx.strokeStyle = rgb(P.white, 0.6); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(60, 40, 15, 3.5, 5.3); ctx.stroke();
    sparks(ctx, rnd, 8, 34, 70, 26, P);
  },
  // flames thrown out in a fan
  flamewave(ctx, P, rnd) {
    ground(ctx, P, rnd, 30, 70);
    for (let k = 0; k < 6; k++) flameAt(ctx, 10, 92, 0.12 + k * 0.27, 20 + (k % 2) * 6, 70 + (k % 3) * 9, P, (k - 2.5) * 3);
    for (const r of [56, 82]) { ctx.beginPath(); ctx.arc(8, 94, r, -1.5, -0.08); ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 6; ctx.strokeStyle = rgb(P.white, 0.75); ctx.lineWidth = 2.6; ctx.stroke(); ctx.shadowBlur = 0; }
    sparks(ctx, rnd, 10, 62, 44, 34, P);
  },
  // a burning rock out of the sky
  meteor(ctx, P, rnd) {
    ground(ctx, P, rnd, 36, 66);
    blotch(ctx, 30, 92, 34, P.hot, 0.5);
    flameAt(ctx, 40, 60, 0.82, 40, 96, P, 0, 10);
    ctx.beginPath(); ctx.arc(36, 64, 16, 0, TAU);
    const g = ctx.createRadialGradient(30, 70, 2, 36, 64, 17); g.addColorStop(0, rgb(P.bright)); g.addColorStop(0.35, 'rgb(96,40,20)'); g.addColorStop(1, 'rgb(30,14,12)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = rgb(P.bright); ctx.lineWidth = 1.6; ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 4;
    for (const pts of [[[27, 58], [35, 64], [33, 72]], [[35, 64], [45, 62]], [[38, 54], [40, 60]]]) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.stroke(); }
    ctx.shadowBlur = 0;
    sparks(ctx, rnd, 9, 62, 34, 30, P);
  },
  // a wall of fire across the way: flames side by side from one edge of the picture to the other, on a foot of white heat
  flamewall(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 80);
    blotch(ctx, 50, 86, 56, P.hot, 0.55);
    for (let k = 0; k < 6; k++) flame(ctx, 9 + k * 16.5, 76 - Math.sin((k / 5) * Math.PI) * 5, 19, 40 + ((k * 7) % 3) * 7, ((k % 3) - 1) * 3, P, 4); // (the row behind)
    for (let k = 0; k < 5; k++) flame(ctx, 14 + k * 18, 88 - Math.sin((k / 4) * Math.PI) * 4, 25, 60 + ((k * 5) % 3) * 9, ((k % 2) - 0.5) * 7, P, 8);
    ctx.beginPath(); ctx.moveTo(2, 90); ctx.quadraticCurveTo(50, 80, 98, 90);
    ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 7; ctx.strokeStyle = rgb(P.white, 0.9); ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke(); ctx.shadowBlur = 0;
    sparks(ctx, rnd, 11, 50, 22, 40, P);
  },
  // everything that burns bursts
  combust(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 52);
    blotch(ctx, 50, 52, 48, P.hot, 0.55);
    for (let k = 0; k < 11; k++) flameAt(ctx, 50, 52, (k / 11) * TAU + 0.2, 15 + (k % 2) * 5, 34 + (k % 3) * 8, P, 0, 5);
    orb(ctx, 50, 52, 14, P, 2.2);
    ring(ctx, 50, 52, 30, 30, 1.6, P.white, 0.5);
    sparks(ctx, rnd, 12, 50, 52, 46, P);
  },
  // a lash of lightning, held on its target
  lash(ctx, P, rnd) {
    ground(ctx, P, rnd, 70, 30);
    forked(ctx, 8, 92, 68, 32, 6.5, P, rnd, 3, 0.22);
    orb(ctx, 72, 28, 15, P, 2.2);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.4; bolt(ctx, way(72, 28, 72 + Math.cos(a) * 24, 28 + Math.sin(a) * 24, rnd, 0.35, 2), 1.5, P); }
  },
  // lightning that leaps from one to the next
  chain(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 40);
    const nodes = [[4, 96], [24, 66], [52, 26], [82, 58]];
    for (let i = 1; i < nodes.length; i++) forked(ctx, nodes[i - 1][0], nodes[i - 1][1], nodes[i][0], nodes[i][1], 4.6, P, rnd, 1, 0.3);
    for (const [x, y] of nodes.slice(1)) orb(ctx, x, y, 7.5, P, 2.4);
  },
  // a ball of lightning
  ball(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 50);
    ring(ctx, 50, 50, 36, 36, 1.4, P.hot, 0.5);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + rnd() * 0.5, len = 30 + rnd() * 14; bolt(ctx, way(50, 50, 50 + Math.cos(a) * len, 50 + Math.sin(a) * len, rnd, 0.4, 3), 2.2, P); }
    orb(ctx, 50, 50, 20, P, 2);
    ctx.strokeStyle = rgb(P.white, 0.7); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(50, 50, 13, 3.3, 5.2); ctx.stroke();
  },
  // a bolt out of the clouds
  strike(ctx, P, rnd) {
    ground(ctx, P, rnd, 46, 80);
    for (const [x, y, r] of [[26, 12, 24], [56, 6, 28], [84, 14, 22], [44, 18, 18]]) { blotch(ctx, x, y, r, [12, 16, 40], 0.95); blotch(ctx, x + 3, y + 9, r * 0.6, P.mid, 0.6); }
    blotch(ctx, 44, 88, 34, P.hot, 0.7);
    forked(ctx, 56, 12, 44, 86, 6.5, P, rnd, 3, 0.3);
    orb(ctx, 44, 88, 9, P, 2.6);
    for (let k = 0; k < 6; k++) { const a = Math.PI + (k / 5) * Math.PI; ctx.strokeStyle = rgb(P.white, 0.8); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(44 + Math.cos(a) * 10, 88 + Math.sin(a) * 6); ctx.lineTo(44 + Math.cos(a) * 26, 88 + Math.sin(a) * 15); ctx.stroke(); }
  },
  // gone from here, there at once
  blink(ctx, P, rnd) {
    ground(ctx, P, rnd, 70, 50);
    for (const [x, a] of [[18, 0.16], [36, 0.34], [54, 0.6]]) robot(ctx, x, 60, 14, P.hot, a);
    ctx.lineCap = 'round';
    for (let k = 0; k < 7; k++) { const y = 26 + k * 8 + rnd() * 3, x0 = 6 + rnd() * 20; ctx.strokeStyle = rgb(P.bright, 0.35 + rnd() * 0.4); ctx.lineWidth = 1.2 + rnd() * 1.6; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(60 + rnd() * 8, y); ctx.stroke(); }
    blotch(ctx, 76, 50, 30, P.hot, 0.7);
    robot(ctx, 76, 60, 15, P.white);
    bolt(ctx, way(60, 14, 90, 92, rnd, 0.3, 3), 2.2, P);
  },
  // a hammer of light, coming down
  melee(ctx, P, rnd) {
    ground(ctx, P, rnd, 66, 34);
    crescent(ctx, 46, 62, 44, -2.5, -0.35, 15, P);
    ctx.save(); ctx.translate(60, 40); ctx.rotate(0.72);
    // (its handle, then its head)
    let g = ctx.createLinearGradient(-3, 0, 3, 0); g.addColorStop(0, rgb(STEEL.dark)); g.addColorStop(0.5, rgb(STEEL.mid)); g.addColorStop(1, rgb(STEEL.dark));
    ctx.fillStyle = g; ctx.fillRect(-3, 0, 6, 58);
    ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 10;
    g = ctx.createLinearGradient(0, -14, 0, 12); g.addColorStop(0, rgb(P.white)); g.addColorStop(0.4, rgb(P.bright)); g.addColorStop(1, rgb(P.mid));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-23, -12); ctx.lineTo(23, -12); ctx.lineTo(26, -6); ctx.lineTo(26, 6); ctx.lineTo(23, 12); ctx.lineTo(-23, 12); ctx.lineTo(-26, 6); ctx.lineTo(-26, -6); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = rgb(STEEL.dark, 0.55); ctx.fillRect(-7, -12, 14, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(-22, -10, 44, 3);
    ctx.restore();
    sparks(ctx, rnd, 10, 30, 30, 26, P);
  },
  // a shield, rushing
  charge(ctx, P, rnd) {
    ground(ctx, P, rnd, 64, 48);
    ctx.lineCap = 'round';
    for (let k = 0; k < 9; k++) { const y = 18 + k * 8 + rnd() * 3; ctx.strokeStyle = rgb(P.bright, 0.3 + rnd() * 0.45); ctx.lineWidth = 1.4 + rnd() * 2; ctx.beginPath(); ctx.moveTo(4 + rnd() * 16, y); ctx.lineTo(46 + rnd() * 8, y); ctx.stroke(); }
    ctx.save(); ctx.translate(64, 50); ctx.rotate(0.3); shield(ctx, 0, -30, 44, 58, P); ctx.restore();
    crescent(ctx, 46, 50, 50, -0.9, 0.9, 9, P);
  },
  // a shield of light round oneself
  ward(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 48);
    blotch(ctx, 50, 50, 50, P.hot, 0.6);
    ring(ctx, 50, 50, 40, 40, 2, P.bright, 0.7);
    shield(ctx, 50, 16, 52, 68, P);
    sparks(ctx, rnd, 10, 50, 50, 46, P);
  },
  // a dome over a place
  dome(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 70);
    ring(ctx, 50, 82, 42, 9, 2.4, P.hot, 0.9);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(50, 82, 42, 60, 0, Math.PI, TAU); ctx.closePath();
    const g = ctx.createRadialGradient(50, 70, 6, 50, 62, 58); g.addColorStop(0, rgb(P.bright, 0.1)); g.addColorStop(0.8, rgb(P.hot, 0.36)); g.addColorStop(1, rgb(P.bright, 0.7));
    ctx.fillStyle = g; ctx.fill(); ctx.clip();
    ctx.strokeStyle = rgb(P.white, 0.7); ctx.lineWidth = 1.3; ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 4;
    for (const k of [-0.78, -0.4, 0, 0.4, 0.78]) { ctx.beginPath(); ctx.ellipse(50, 82, Math.abs(k) * 42 + 0.01, 60, 0, Math.PI, TAU); ctx.stroke(); }
    for (const h of [0.3, 0.58, 0.82]) { const y = 82 - 60 * h, rx = 42 * Math.sqrt(1 - h * h); ctx.beginPath(); ctx.ellipse(50, y, rx, rx * 0.2, 0, 0, Math.PI); ctx.stroke(); }
    ctx.restore(); ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.ellipse(50, 82, 42, 60, 0, Math.PI, TAU); ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 8; ctx.strokeStyle = rgb(P.white, 0.95); ctx.lineWidth = 2.4; ctx.stroke(); ctx.shadowBlur = 0;
    robot(ctx, 50, 76, 9, [20, 12, 6], 0.9);
  },
  // the ground gives way
  nova(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 64);
    ctx.fillStyle = 'rgba(8,5,3,0.55)'; ctx.fillRect(0, 56, 100, 44);
    for (const [rx, a] of [[46, 0.5], [30, 0.8]]) ring(ctx, 50, 68, rx, rx * 0.36, 2, P.bright, a);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + rnd() * 0.4, len = 30 + rnd() * 18; bolt(ctx, way(50, 68, 50 + Math.cos(a) * len, 68 + Math.sin(a) * len * 0.5, rnd, 0.45, 3), 2.4, P); }
    orb(ctx, 50, 68, 9, P, 3);
    // (pieces of the ground thrown up)
    for (const [x, y, s, t] of [[24, 40, 9, 0.4], [50, 26, 12, -0.3], [76, 38, 8, 0.9], [38, 16, 5, 0.2], [66, 14, 6, -0.6]]) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(t);
      const g = ctx.createLinearGradient(0, -s, 0, s); g.addColorStop(0, 'rgb(96,74,52)'); g.addColorStop(1, 'rgb(34,24,16)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-s, -s * 0.3); ctx.lineTo(-s * 0.2, -s); ctx.lineTo(s, -s * 0.5); ctx.lineTo(s * 0.7, s * 0.7); ctx.lineTo(-s * 0.6, s); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rgb(P.bright, 0.8); ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    }
  },
  // a rain of burning rocks
  firestorm(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 84);
    blotch(ctx, 50, 98, 48, P.hot, 0.6);
    for (const rx of [44, 26]) ring(ctx, 50, 93, rx, rx * 0.17, 1.5, P.bright, 0.55);
    // (three of them, the nearest the largest: each a rock, and the flame it trails up and away)
    for (const [x, y, k] of [[72, 26, 0.5], [26, 40, 0.68], [56, 66, 1]]) {
      flameAt(ctx, x + 3 * k, y - 3 * k, 0.82, 36 * k, 84 * k, P, 0, 8);
      const g = ctx.createRadialGradient(x - 5 * k, y + 5 * k, 1, x, y, 15 * k);
      g.addColorStop(0, rgb(P.bright)); g.addColorStop(0.35, 'rgb(96,40,20)'); g.addColorStop(1, 'rgb(30,14,12)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 14 * k, 0, TAU); ctx.fill();
    }
    sparks(ctx, rnd, 12, 48, 58, 44, P);
  },
  // a storm overhead, lightning falling all round
  storm(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 46);
    blotch(ctx, 50, 96, 46, P.hot, 0.4);
    // (the bolts first: they leave the clouds, which are painted over their heads)
    forked(ctx, 25, 32, 13, 88, 4.4, P, rnd, 1, 0.3);
    forked(ctx, 73, 32, 85, 86, 4.4, P, rnd, 1, 0.3);
    bolt(ctx, way(50, 34, 57, 60, rnd, 0.35, 2), 2, P);
    for (const [x, y] of [[13, 88], [85, 86]]) orb(ctx, x, y, 5.5, P, 2.6);
    // (the clouds: one bank across the top, dark — its underside in billows, the furthest first, each lit from under
    // by what it throws)
    ctx.fillStyle = 'rgb(12,16,44)'; ctx.fillRect(0, 0, 100, 20);
    for (const [x, y, r] of [[70, 15, 15], [28, 16, 15], [50, 19, 16], [8, 21, 13], [91, 21, 13], [39, 27, 10], [61, 27, 11], [80, 27, 9], [19, 28, 9]]) {
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
      const g = ctx.createLinearGradient(0, y - r, 0, y + r);
      g.addColorStop(0, 'rgb(12,16,44)'); g.addColorStop(0.55, 'rgb(22,30,72)'); g.addColorStop(1, 'rgb(58,80,150)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      blotch(ctx, x, y + r * 1.1, r * 0.8, P.bright, 0.75);
      ctx.restore();
    }
    blotch(ctx, 50, 80, 20, P.bright, 0.5);
    robot(ctx, 50, 84, 10, P.white);
  },
  // a rod planted in the ground: lightning at its top, thrown to the ground either side of it
  rod(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 30);
    blotch(ctx, 50, 86, 42, P.hot, 0.55);
    ring(ctx, 50, 87, 40, 8.5, 1.6, P.bright, 0.6);
    ring(ctx, 50, 87, 23, 5, 1.2, P.white, 0.5);
    forked(ctx, 50, 24, 13, 82, 3.8, P, rnd, 1, 0.32);
    forked(ctx, 50, 24, 88, 78, 3.8, P, rnd, 1, 0.32);
    for (const [x, y] of [[13, 82], [88, 78]]) orb(ctx, x, y, 5.5, P, 2.6);
    // (the rod itself: steel, lit along one side — a spike, wider at its foot)
    const spike = (w, col) => { ctx.fillStyle = rgb(col); ctx.beginPath(); ctx.moveTo(50 - w, 90); ctx.lineTo(50 - w * 0.35, 28); ctx.lineTo(50 + w * 0.35, 28); ctx.lineTo(50 + w, 90); ctx.closePath(); ctx.fill(); };
    ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 9; spike(5.2, STEEL.dark); ctx.shadowBlur = 0;
    spike(3.6, STEEL.mid);
    ctx.fillStyle = rgb(STEEL.light); ctx.beginPath(); ctx.moveTo(48.2, 88); ctx.lineTo(49.4, 30); ctx.lineTo(50.4, 30); ctx.lineTo(50, 88); ctx.closePath(); ctx.fill();
    bolt(ctx, way(50, 30, 50, 84, rnd, 0.1, 3), 1.3, P);
    orb(ctx, 50, 22, 13, P, 2.3);
    sparks(ctx, rnd, 10, 50, 44, 42, P);
  },
  // who turns on itself, striking all round: blades of light going round it
  whirl(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 54);
    blotch(ctx, 50, 54, 50, P.hot, 0.6);
    ring(ctx, 50, 80, 40, 9, 1.6, P.bright, 0.55);
    // (three blades, each a third of a turn behind the one before, the nearest the widest — then who turns, dark
    // against them, an arm out either side)
    for (let k = 0; k < 3; k++) { const a = -2.5 + k * (TAU / 3); crescent(ctx, 50, 54, 42 - k * 3, a, a + 1.75, 13 - k * 1.5, P); }
    ctx.shadowColor = rgb(P.white); ctx.shadowBlur = 6;
    robot(ctx, 50, 62, 13, P.deep);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = rgb(P.deep); ctx.lineWidth = 4.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(43, 56); ctx.lineTo(27, 50); ctx.moveTo(57, 56); ctx.lineTo(73, 50); ctx.stroke();
    ctx.strokeStyle = rgb(P.bright, 0.9); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(43, 54.5); ctx.lineTo(27, 48.5); ctx.moveTo(57, 54.5); ctx.lineTo(73, 48.5); ctx.stroke();
    sparks(ctx, rnd, 14, 50, 54, 46, P);
  },
  // a giant
  surge(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 44);
    blotch(ctx, 50, 48, 54, P.hot, 0.7);
    // (light behind it, in rays)
    ctx.lineCap = 'round'; ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 5;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU + 0.12, r0 = 31 + (k % 2) * 5, r1 = 52 + (k % 3) * 8;
      ctx.strokeStyle = rgb(P.bright, 0.45 + 0.35 * (k % 2)); ctx.lineWidth = 1.8 + (k % 2) * 1.8;
      ctx.beginPath(); ctx.moveTo(50 + Math.cos(a) * r0, 46 + Math.sin(a) * r0); ctx.lineTo(50 + Math.cos(a) * r1, 46 + Math.sin(a) * r1); ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ring(ctx, 50, 87, 42, 8, 2.2, P.bright, 0.9);
    // (the giant: edged with light, gold where the light falls and dark on its other side — and, at its feet, a shell
    // of the usual size)
    ctx.shadowColor = rgb(P.bright); ctx.shadowBlur = 12; robot(ctx, 50, 70, 27.5, P.white); ctx.shadowBlur = 0;
    robot(ctx, 50, 70.5, 25, [52, 30, 8]);
    ctx.save();
    ctx.beginPath(); ctx.arc(50, 39.25, 19.5, 0, TAU); ctx.closePath();
    ctx.moveTo(36.25, 55.5); ctx.lineTo(63.75, 55.5); ctx.lineTo(60, 83); ctx.lineTo(40, 83); ctx.closePath(); ctx.clip();
    const g = ctx.createLinearGradient(30, 0, 66, 0);
    g.addColorStop(0, rgb(P.bright, 0.95)); g.addColorStop(0.5, rgb(P.hot, 0.75)); g.addColorStop(1, rgb(P.hot, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, 100, 100);
    ctx.restore();
    // (its visor, and the two lights in it)
    ctx.fillStyle = 'rgb(30,17,5)'; ctx.fillRect(34, 36.5, 32, 6);
    for (const x of [42, 58]) orb(ctx, x, 39.5, 2.6, P, 2.2);
    robot(ctx, 86, 90, 5.5, P.white, 0.95);
    sparks(ctx, rnd, 10, 50, 50, 46, P);
  },
  // ---- the Cryomancer's and the Voidwalker's own (their other powers take the painting of their kind, in their colours)
  // a spear of ice: a long crystal, thrown
  spike(ctx, P, rnd) {
    ground(ctx, P, rnd, 62, 38);
    ctx.save(); ctx.translate(52, 50); ctx.rotate(-Math.PI / 4);
    const g = ctx.createLinearGradient(-36, 0, 40, 0);
    g.addColorStop(0, rgb(P.hot, 0.15)); g.addColorStop(0.55, rgb(P.bright)); g.addColorStop(1, rgb(P.white));
    ctx.fillStyle = g; ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.moveTo(42, 0); ctx.lineTo(10, -10); ctx.lineTo(-34, -5); ctx.lineTo(-40, 0); ctx.lineTo(-34, 5); ctx.lineTo(10, 10); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = rgb(P.white, 0.85); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(-32, 0); ctx.moveTo(10, -10); ctx.lineTo(18, 0); ctx.lineTo(10, 10); ctx.stroke();
    ctx.restore();
    sparks(ctx, rnd, 9, 36, 66, 28, P);
  },
  // everything round the robot freezes: a crystal of frost, a wave on the ground
  frostnova(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 54);
    ring(ctx, 50, 66, 40, 13, 3, P.hot, 0.9); ring(ctx, 50, 66, 27, 8.5, 2, P.bright, 0.8);
    flake(ctx, 50, 46, 26, P, 3.2);
    sparks(ctx, rnd, 10, 50, 50, 44, P);
  },
  // the whole pack stops where it stands: a great crystal of frost, a machine caught in it
  zero(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 50);
    ring(ctx, 50, 76, 44, 12, 3, P.hot, 0.9);
    flake(ctx, 50, 46, 38, P, 4);
    robot(ctx, 50, 60, 7, P.deep, 0.9);
    ring(ctx, 50, 46, 14, 14, 2, P.white, 0.9, 6);
    sparks(ctx, rnd, 12, 50, 50, 46, P);
  },
  // clouds that stay over a place, and snow driven out of them
  blizzard(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 70);
    for (const [x, y, r] of [[22, 20, 20], [48, 14, 24], [76, 20, 20], [36, 26, 16], [64, 27, 16]]) blotch(ctx, x, y, r, P.mid, 0.95);
    for (const [x, y, r] of [[30, 22, 12], [56, 18, 14], [74, 24, 10]]) blotch(ctx, x, y, r, P.hot, 0.35);
    ctx.strokeStyle = rgb(P.white, 0.85); ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let k = 0; k < 16; k++) { const x = 8 + rnd() * 84, y = 36 + rnd() * 50, l = 4 + rnd() * 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y + l * 1.5); ctx.stroke(); }
    ring(ctx, 50, 84, 40, 9, 2.4, P.hot, 0.85);
    for (const [x, y, r] of [[28, 62, 5], [62, 54, 6.5], [76, 72, 4.5]]) flake(ctx, x, y, r, P, 1.3);
  },
  // quick cuts of a blade of nothing: two of them, crossing
  riftblade(ctx, P, rnd) {
    ground(ctx, P, rnd, 52, 50);
    crescent(ctx, 30, 78, 52, -1.45, -0.1, 15, P);
    crescent(ctx, 78, 84, 50, -3.0, -1.75, 13, P);
    sparks(ctx, rnd, 10, 54, 46, 34, P);
  },
  // a hole in the world: nothing in the middle, light bent round it, everything drawn in
  singularity(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 50);
    ctx.strokeStyle = rgb(P.bright, 0.7); ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + rnd() * 0.3, r0 = 30 + rnd() * 6, r1 = 43 + rnd() * 6; ctx.beginPath(); ctx.moveTo(50 + Math.cos(a) * r1, 50 + Math.sin(a) * r1); ctx.lineTo(50 + Math.cos(a + 0.35) * r0, 50 + Math.sin(a + 0.35) * r0); ctx.stroke(); }
    hole(ctx, 50, 50, 21, P);
    sparks(ctx, rnd, 8, 50, 50, 44, P);
  },
  // five of them, one after the other
  horizon(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 46);
    for (const [x, y, r] of [[24, 30, 9], [76, 28, 10], [20, 72, 8], [80, 72, 9]]) hole(ctx, x, y, r, P);
    hole(ctx, 50, 50, 19, P);
    sparks(ctx, rnd, 10, 50, 50, 46, P);
  },
};
// (which painting a kind of power takes when the power has none of its own)
const KIND = { bolt: 'ember', cone: 'flamewave', detonate: 'combust', beam: 'lash', orb: 'ball' };

/** The frame: a dark edge, a bevel — lit from above, in shade below —, a thin line in the power's colour, a gloss. */
function frame(ctx, P) {
  const v = ctx.createRadialGradient(50, 50, 30, 50, 50, 74); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.62)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, 100, 100);
  const gloss = ctx.createLinearGradient(0, 0, 0, 46); gloss.addColorStop(0, 'rgba(255,255,255,0.16)'); gloss.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gloss; ctx.fillRect(0, 0, 100, 46);
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = 'rgb(10,9,14)'; ctx.lineWidth = 7; ctx.strokeRect(0, 0, 100, 100);
  const metal = ctx.createLinearGradient(0, 0, 100, 100); metal.addColorStop(0, 'rgb(214,198,160)'); metal.addColorStop(0.5, 'rgb(120,104,76)'); metal.addColorStop(1, 'rgb(52,44,34)');
  ctx.strokeStyle = metal; ctx.lineWidth = 2.6; ctx.strokeRect(4.6, 4.6, 90.8, 90.8);
  ctx.strokeStyle = rgb(P.hot, 0.7); ctx.lineWidth = 0.9; ctx.strokeRect(7, 7, 86, 86);
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(8.2, 8.2, 83.6, 83.6);
}

// ---- the components: the six places of a shell, each a thing of steel with a light of its own in it. The light —
// and the thin line of the frame — is the colour of its rarity (or of what it is made for: fire, lightning, force).
const rr = (x, y, w, h, r) => { const p = new Path2D(); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return p; };
/** Steel: a shape lit from above, edged in dark. */
function steel(ctx, path, y0 = 14, y1 = 90) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, rgb(STEEL.light)); g.addColorStop(0.42, rgb(STEEL.mid)); g.addColorStop(1, rgb(STEEL.dark));
  ctx.fillStyle = g; ctx.fill(path);
  ctx.strokeStyle = 'rgba(8,8,14,0.9)'; ctx.lineWidth = 1.5; ctx.stroke(path);
}
/** A limb of steel from one joint to the next, `w` thick. */
function limb(ctx, x1, y1, x2, y2, w) {
  ctx.save(); ctx.translate(x1, y1); ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
  steel(ctx, rr(-w * 0.3, -w / 2, Math.hypot(x2 - x1, y2 - y1) + w * 0.6, w, w * 0.4), -w / 2, w / 2);
  ctx.restore();
}
/** A joint: a disc of dark steel with the light of the component in it. */
function joint(ctx, x, y, r, P) {
  ctx.fillStyle = rgb(STEEL.dark); ctx.strokeStyle = rgb(STEEL.light); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
  orb(ctx, x, y, r * 0.48, P, 2.4);
}
const PART = {
  /** A chip: its pins all round, a dark die, traces of light to its heart. */
  processor(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 50);
    ctx.fillStyle = rgb(STEEL.light, 0.92);
    for (let k = 0; k < 5; k++) { const t = 28 + k * 11; ctx.fillRect(t - 2, 13, 4, 12); ctx.fillRect(t - 2, 75, 4, 12); ctx.fillRect(13, t - 2, 12, 4); ctx.fillRect(75, t - 2, 12, 4); }
    steel(ctx, rr(22, 22, 56, 56, 7), 22, 78);
    ctx.fillStyle = 'rgb(15,15,25)'; ctx.fill(rr(30, 30, 40, 40, 4));
    ctx.strokeStyle = rgb(P.hot, 0.95); ctx.lineWidth = 1.3; ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 4;
    ctx.beginPath();
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(50, 50); ctx.lineTo(50 + sx * 8, 50 + sy * 8); ctx.lineTo(50 + sx * 8, 50 + sy * 15); ctx.lineTo(50 + sx * 15, 50 + sy * 15); }
    ctx.moveTo(34, 50); ctx.lineTo(66, 50); ctx.moveTo(50, 34); ctx.lineTo(50, 66);
    ctx.stroke(); ctx.shadowBlur = 0;
    orb(ctx, 50, 50, 6.5, P, 2.6);
  },
  /** A bank of memory: three sticks, their chips, their contacts of gold — some of the chips alight. */
  memory(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 46);
    for (let k = 0; k < 3; k++) {
      const y = 19 + k * 21;
      steel(ctx, rr(15, y, 70, 15, 3), y, y + 15);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = 'rgb(15,15,25)'; ctx.fillRect(21 + i * 15.5, y + 3.5, 11, 8);
        if (rnd() < 0.7) { ctx.fillStyle = rgb(P.bright); ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 5; ctx.fillRect(24.5 + i * 15.5, y + 6, 4, 3); ctx.shadowBlur = 0; }
      }
      ctx.fillStyle = 'rgb(222,178,64)';
      for (let i = 0; i < 9; i++) ctx.fillRect(19.5 + i * 7.2, y + 15, 4.2, 3.4);
    }
  },
  /** A reactor: a heart of light held in two rings of steel. */
  reactor(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 50);
    blotch(ctx, 50, 50, 46, P.hot, 0.5);
    const hoop = (tilt, from, to, col, w) => { ctx.beginPath(); ctx.ellipse(50, 50, 34, 12, tilt, from, to); ctx.strokeStyle = 'rgba(8,8,14,0.9)'; ctx.lineWidth = w + 2.4; ctx.stroke(); ctx.strokeStyle = rgb(col); ctx.lineWidth = w; ctx.stroke(); };
    hoop(0.62, Math.PI, TAU, STEEL.mid, 4.5); hoop(-0.62, Math.PI, TAU, STEEL.mid, 4.5); // (behind the heart)
    orb(ctx, 50, 50, 15, P, 2.2);
    hoop(0.62, 0, Math.PI, STEEL.light, 4.5); hoop(-0.62, 0, Math.PI, STEEL.light, 4.5); // (before it)
    sparks(ctx, rnd, 9, 50, 50, 36, P);
  },
  /** A chassis: a breastplate, a seam down it, rivets, and the heart's light behind a small window. */
  chassis(ctx, P, rnd) {
    ground(ctx, P, rnd, 50, 38);
    const p = new Path2D();
    p.moveTo(50, 11); p.lineTo(83, 23); p.lineTo(79, 58); p.quadraticCurveTo(71, 80, 50, 91); p.quadraticCurveTo(29, 80, 21, 58); p.lineTo(17, 23); p.closePath();
    steel(ctx, p, 11, 91);
    ctx.strokeStyle = 'rgba(8,8,14,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(50, 46); ctx.lineTo(50, 89); ctx.moveTo(20, 46); ctx.quadraticCurveTo(50, 56, 80, 46); ctx.stroke();
    ctx.fillStyle = rgb(STEEL.light);
    for (const [x, y] of [[27, 28], [73, 28], [30, 64], [70, 64], [50, 80]]) { ctx.beginPath(); ctx.arc(x, y, 1.9, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgb(15,15,25)'; ctx.beginPath(); ctx.arc(50, 31, 10, 0, TAU); ctx.fill();
    orb(ctx, 50, 31, 7, P, 2.4);
  },
  /** An arm: shoulder, elbow, wrist — and a claw open on a light. */
  arms(ctx, P, rnd) {
    ground(ctx, P, rnd, 66, 32);
    limb(ctx, 22, 78, 45, 47, 15); limb(ctx, 45, 47, 70, 33, 12);
    joint(ctx, 22, 78, 8.5, P); joint(ctx, 45, 47, 7.5, P);
    ctx.lineCap = 'round';
    for (const [w, col] of [[6.6, 'rgba(8,8,14,0.9)'], [4.2, rgb(STEEL.light)]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(70, 33); ctx.quadraticCurveTo(80, 16, 90, 22); ctx.moveTo(70, 33); ctx.quadraticCurveTo(90, 34, 88, 46); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    orb(ctx, 83, 31, 4.6, P, 2.8);
    sparks(ctx, rnd, 5, 83, 31, 11, P);
  },
  /** A leg: hip, knee, a spring along the shin, a foot flat on the ground. */
  legs(ctx, P, rnd) {
    ground(ctx, P, rnd, 46, 42);
    limb(ctx, 40, 16, 56, 44, 15); limb(ctx, 56, 44, 44, 72, 11);
    steel(ctx, rr(29, 73, 38, 12, 4), 73, 85);
    ctx.strokeStyle = rgb(P.bright); ctx.lineWidth = 1.8; ctx.shadowColor = rgb(P.hot); ctx.shadowBlur = 4;
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) { const t = k / 8, x = 62 - t * 12 + (k % 2 ? 5 : -5) * 0.9, y = 47 + t * 23; if (k) ctx.lineTo(x + 8, y); else ctx.moveTo(x + 8, y); }
    ctx.stroke(); ctx.shadowBlur = 0;
    joint(ctx, 40, 16, 8.5, P); joint(ctx, 56, 44, 7.5, P);
  },
};
/** The colours of a painting from one colour (a number): its light, and the ground that goes with it. */
function paletteOf(color) {
  const c = [(color >> 16) & 255, (color >> 8) & 255, color & 255], mix = (k, w) => c.map((v) => Math.round(v * k + 255 * w));
  return { deep: mix(0.13, 0.01), mid: mix(0.36, 0.02), hot: c, bright: mix(0.55, 0.45), white: mix(0.12, 0.88) };
}

const made = new Map();
/**
 * The picture of a component: `slot` (one of the six places), the colour of its rarity (a number), `better`: how
 * much is made of it (0 a plain one … 4 the rarest: more light round it), `element`: what it is made for, if anything
 * ('fire' | 'lightning' | 'force': its light is of that colour, its frame still of its rarity).
 */
export function partIconOf(slot, color, better = 0, element = '') {
  const name = `part/${slot}/${color}/${better}/${element}`;
  if (made.has(name)) return made.get(name);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext('2d'), R = paletteOf(color), P = PAL[element] || R;
  let seed = 11;
  for (const ch of name) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  ctx.scale(S / 100, S / 100);
  ctx.save();
  (PART[slot] || PART.processor)(ctx, { ...P, deep: R.deep, mid: R.mid }, draws(seed));
  ctx.restore();
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  // (the better it is, the more light: a glow from below, then rays)
  if (better >= 2) { const g = ctx.createLinearGradient(0, 100, 0, 40); g.addColorStop(0, rgb(R.hot, 0.16 + better * 0.07)); g.addColorStop(1, rgb(R.hot, 0)); ctx.fillStyle = g; ctx.fillRect(0, 40, 100, 60); }
  if (better >= 3) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgb(R.bright, 0.22); ctx.lineWidth = 2.2; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU + 0.2; ctx.moveTo(50 + Math.cos(a) * 30, 50 + Math.sin(a) * 30); ctx.lineTo(50 + Math.cos(a) * 70, 50 + Math.sin(a) * 70); } ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
  frame(ctx, R);
  const url = canvas.toDataURL('image/png');
  made.set(name, url);
  return url;
}
/** The picture of a power ({ id, kind, element }): an address to give an image (it is painted the first time it is asked for). */
export function iconOf(power) {
  const key = PAINT[power.id] ? power.id : PAINT[power.kind] ? power.kind : KIND[power.kind] || 'ember', name = `${key}/${power.element}`;
  if (made.has(name)) return made.get(name);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext('2d'), P = PAL[power.element] || PAL.fire;
  let seed = 7;
  for (const ch of name) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  ctx.scale(S / 100, S / 100);
  ctx.save(); PAINT[key](ctx, P, draws(seed)); ctx.restore();
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  frame(ctx, P);
  const url = canvas.toDataURL('image/png');
  made.set(name, url);
  return url;
}
