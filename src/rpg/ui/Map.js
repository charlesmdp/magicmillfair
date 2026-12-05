// The map of the land one is on: a small picture of it from above, where the fair's own map of the island is when
// one is in the Oasis. Its ground is painted once, when one arrives — the land's outline, what rises on it, its
// walls, the trails between its places —, and over it, a few times a second: its places (a square for an outpost, a
// triangle for a beacon, a diamond for a ruin, a disc for a survivor's cage, six sides for a root of the corruption:
// dim while nobody has been near, bright once known, gold once done — and a green cross for a camp of survivors,
// where one rests; how many of them are done is said beside the land's name),
// what is still to be found, the Guardian's ground, the rift home — and the robot, with the way it looks.
//
// A place is known once the robot has come near it — or all at once, when a beacon of the land is lit: that is what
// a beacon is for. Nothing here decides anything: it draws what the land (core/zone.js) and the fight say.
const SIZE = 176; // px, as it is laid out

export class LandMap {
  /** @param layer where the RPG puts what it shows over the picture */
  constructor(layer) {
    const el = (this.el = document.createElement('div'));
    el.className = 'rpg-map';
    const k = Math.min(2, window.devicePixelRatio || 1);
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = Math.round(SIZE * k);
    this.name = document.createElement('b');
    el.append(this.canvas, this.name);
    layer.append(el);
    this.ctx = this.canvas.getContext('2d');
    this.k = k;
    this.base = document.createElement('canvas'); // (the ground of the land: painted once)
    this.zone = null;
    this.last = null;
  }

  /** Another land: its ground is painted. `look`: how the land is shown (its light: `vein`); `name`: its name. */
  show(zone, look, name) {
    const N = zone.N, b = this.base, g = zone.ground;
    this.zone = zone;
    this.vein = `rgb(${look.vein.map((v) => Math.round(Math.min(1, v) * 255)).join(',')})`;
    this.title = name; this.said = '';
    this.name.textContent = name;
    b.width = b.height = N;
    const ctx = b.getContext('2d'), img = ctx.createImageData(N, N), d = img.data;
    for (let c = 0; c < N * N; c++) {
      const land = g.type[c] === 1, lift = zone.lift[c * 4], o = c * 4;
      // (land: lighter the higher it stands; what is nobody's inside the land — a rock, a tree, a wall — darker)
      let v = land ? 70 + Math.min(70, lift * 9) : zone.inside(g.cx(c), g.cz(c), 3) ? 34 : 0, a = land ? 235 : v ? 235 : 0;
      if (land && zone.trail[c]) v = 172;
      d[o] = v * 0.86; d[o + 1] = v * 0.9; d[o + 2] = v; d[o + 3] = a;
    }
    ctx.putImageData(img, 0, 0);
    // (its walls and its buildings: blocks)
    ctx.fillStyle = 'rgba(16,16,24,0.95)';
    for (const h of zone.houses) ctx.fillRect((h.x - h.hw - zone.x0) / zone.cell, (h.z - h.hl - zone.z0) / zone.cell, (h.hw * 2) / zone.cell, (h.hl * 2) / zone.cell);
  }

  /**
   * A few times a second while one is on the land. `at`: the robot ({ x, z }), `yaw`: the way it looks, `sites`: the
   * places of the land with what the fight knows of each ([{ site, known, done }]), `finds`: what is still to be
   * found and known of ([{ x, z }]), `more`: other marks ([{ x, z, kind: 'boss' | 'home' }]).
   */
  draw(at, yaw, sites, finds, more) {
    if (!this.zone) return;
    const { ctx, zone: z, k } = this, S = SIZE * k, s = S / z.size, X = (x) => (x - z.x0) * s, Z = (v) => (v - z.z0) * s;
    ctx.clearRect(0, 0, S, S);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.base, 0, 0, S, S);
    ctx.lineWidth = 1.4 * k;
    for (const m of more) {
      ctx.strokeStyle = m.kind === 'boss' ? '#ff5a6a' : this.vein;
      ctx.beginPath(); ctx.arc(X(m.x), Z(m.z), (m.kind === 'boss' ? 5 : 3.4) * k, 0, 6.2832); ctx.stroke();
      if (m.kind === 'boss') { ctx.beginPath(); ctx.arc(X(m.x), Z(m.z), 1.6 * k, 0, 6.2832); ctx.fillStyle = '#ff5a6a'; ctx.fill(); }
    }
    ctx.fillStyle = '#ffd23f';
    for (const f of finds) { ctx.beginPath(); ctx.arc(X(f.x), Z(f.z), 1.7 * k, 0, 6.2832); ctx.fill(); }
    this.last = { known: 0, done: 0, of: 0, finds: finds.length }; // (what was drawn last: how many places known, done, of how many to do; how many finds)
    for (const { site: o, known, done } of sites) {
      const x = X(o.x), y = Z(o.z), r = 4.6 * k;
      if (known) this.last.known++;
      if (done) this.last.done++;
      if (o.kind === 'camp') {
        // (a camp of survivors: a cross — nothing is to be done there)
        ctx.fillStyle = known ? '#7dffb0' : 'rgba(125,255,176,0.4)'; ctx.strokeStyle = 'rgba(8,6,20,0.9)';
        ctx.beginPath(); ctx.rect(x - r * 0.3, y - r, r * 0.6, r * 2); ctx.rect(x - r, y - r * 0.3, r * 2, r * 0.6); ctx.fill();
        continue;
      }
      this.last.of++;
      ctx.fillStyle = done ? '#ffd23f' : known ? '#f4f1ff' : 'rgba(244,241,255,0.38)';
      ctx.strokeStyle = 'rgba(8,6,20,0.9)';
      ctx.beginPath();
      if (o.kind === 'outpost') ctx.rect(x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6);
      else if (o.kind === 'cage') ctx.arc(x, y, r * 0.8, 0, 6.2832);
      else if (o.kind === 'node') { for (let q = 0; q < 6; q++) { const a = (q / 6) * 6.2832; ctx[q ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); }
      else if (o.kind === 'beacon') { ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.95, y + r * 0.75); ctx.lineTo(x - r * 0.95, y + r * 0.75); ctx.closePath(); }
      else { ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.85, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.85, y); ctx.closePath(); }
      ctx.fill(); ctx.stroke();
    }
    // (beside the land's name: how many of its places are done)
    const said = this.last.of ? `${this.title} · ${this.last.done}/${this.last.of}` : this.title;
    if (said !== this.said) { this.said = said; this.name.textContent = said; }
    // the robot: an arrow, the way it looks
    ctx.save();
    ctx.translate(X(at.x), Z(at.z)); ctx.rotate(-yaw);
    ctx.fillStyle = '#7dffb0'; ctx.strokeStyle = 'rgba(8,6,20,0.95)';
    ctx.beginPath(); ctx.moveTo(0, 6 * k); ctx.lineTo(4.2 * k, -4.5 * k); ctx.lineTo(0, -2 * k); ctx.lineTo(-4.2 * k, -4.5 * k); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}
