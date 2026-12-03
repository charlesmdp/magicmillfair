// What is over the picture in the RPG: its own HUD, built here — the fair's (src/ui/Hud.js) is not loaded on this
// page. As it stands: a title, a line of keys that fades, the way back to the fair, the performance figures (P), and
// the two things whatever draws the other robots asks of a HUD (a name over each: `tag`; a word said: `say`).
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

export class Shell {
  constructor(root, { admin = false } = {}) {
    const h = (this.root = el('div', 'rpg-hud'));
    h.append(
      el('div', 'rpg-pill rpg-title', `Atomic <b>Oasis</b><span>RPG${admin ? ' · PREVIEW' : ''}</span>`),
      el('div', 'rpg-pill rpg-back', '<a href="./">Back to the fair</a>'),
      (this.hint = el('div', 'rpg-pill rpg-hint', 'Click to aim · WASD to run · Space to jump · <b>Shift</b> to dash<br />Left and right click, <b>1 2 3</b>: your powers · The machines are to the west')),
      (this.stats = el('pre', 'rpg-stats')),
      (this.tags = el('div', 'rpg-tags')),
    );
    root.append(h);
    setTimeout(() => this.hint.classList.add('gone'), 14000);
  }

  toggleStats() { this.stats.classList.toggle('on'); }
  setStats(text) { if (this.stats.classList.contains('on')) this.stats.textContent = text; }

  /** A name over a robot: the element whoever draws it moves about (as the fair's HUD gives). */
  tag(id, name, color) {
    const t = el('div', 'tag'), dot = el('i');
    dot.style.background = `#${(Number(color) >>> 0).toString(16).padStart(6, '0')}`;
    t.append(dot, document.createTextNode(String(name || '')));
    this.tags.append(t);
    return t;
  }
  /** A word said by who wears that tag (shown over it for a few seconds: later). */
  say() {}
}
