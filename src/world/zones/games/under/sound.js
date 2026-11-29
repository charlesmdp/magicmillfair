// Still Humming: the cave's own sounds (§6 of its spec), made by code through the game's own sound engine — its
// voices and its "sound" bus (src/audio/Effects.js: tone, noise) — into a bus of the cave's own, which a low-pass
// muffles under water. Nothing here is a file; nothing travels (each browser hears its own cave).
//
//   the hum      everywhere below: two low tones a fifth apart (55 and 82.4 Hz) with a slow beat, louder the deeper
//                the room (0.15 + 0.17 × its row: barely there under the valley path, full by the Atom) — the thread
//                one follows down; heard faintly by the headframe too, while anybody is below
//   the beds     each region its own: a sound that never stops (a noise through a filter — the fan, the draught,
//                the falls, the tubes' buzz, a cold wind) and what comes now and then (drips with their echo, a
//                creak, a wireless with three notes of a fair tune, a two-note chime every 40 s, pigeons, a far pump,
//                ice, a thermostat, the Atom's thrum like a heartbeat); a jet that comes on hisses
//   the robot    a jump, a boing with the springs, a landing, the umbrella's whoosh and pop, a click, the crank's
//                ratchet, a splash, the magnets' clank, the counter's ticks, a tin's tonk, a bulb's ting, a cog's
//                clink, a page's rustle, four notes for each of the eight, a hazard's fizz, sparks, glass, a puff, a bang

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const jit = (t) => { const v = Math.sin(t * 12.9898) * 43758.5453; return v - Math.floor(v); }; // (a spread for the beds' moments)
/** The recipes: (s, t) — s the game's Effects (s.tone(t, wave, f0, f1, glide, level, attack, hold, release), s.noise(t, colour, filter, f0, f1, Q, level, attack, hold, release)), t when. */
const R = {
  jump: (s, t) => s.tone(t, 'sine', 300, 560, 0.1, 0.12, 0.008, 0.05, 0.03),
  boing: (s, t) => { s.tone(t, 'triangle', 170, 680, 0.16, 0.14, 0.004, 0.1, 0.07); s.tone(t + 0.04, 'sine', 340, 1000, 0.2, 0.05, 0.01, 0.08, 0.06); },
  land: (s, t) => { s.tone(t, 'sine', 140, 50, 0.08, 0.22, 0.003, 0.02, 0.05); s.noise(t, 'pink', 'lowpass', 600, 240, 0.7, 0.05, 0.002, 0.015, 0.04); },
  umbrella: (s, t) => { s.noise(t, 'white', 'bandpass', 500, 2400, 1.2, 0.06, 0.03, 0.12, 0.05); s.tone(t + 0.16, 'sine', 950, 480, 0.05, 0.1, 0.002, 0.02, 0.03); },
  click: (s, t) => { s.noise(t, 'white', 'highpass', 2800, 2800, 0.7, 0.08, 0.001, 0.006, 0.012); s.tone(t, 'square', 1800, 1800, 0, 0.03, 0.001, 0.005, 0.01); },
  ratchet: (s, t) => { for (let i = 0; i < 5; i++) s.noise(t + i * 0.09, 'white', 'bandpass', 2600, 2100, 3, 0.08, 0.001, 0.01, 0.012); },
  splash: (s, t) => { s.noise(t, 'white', 'bandpass', 2200, 600, 0.7, 0.09, 0.004, 0.05, 0.12); for (let i = 0; i < 3; i++) s.tone(t + 0.1 + i * 0.08, 'sine', 700 + i * 260, 1200 + i * 300, 0.04, 0.05, 0.002, 0.01, 0.03); },
  clank: (s, t) => { s.tone(t, 'square', 330, 300, 0.04, 0.04, 0.001, 0.02, 0.06); s.tone(t, 'sine', 1560, 1480, 0.1, 0.07, 0.001, 0.02, 0.14); },
  tick: (s, t) => s.noise(t, 'white', 'bandpass', 4200, 4200, 2, 0.07, 0.001, 0.004, 0.006),
  tonk: (s, t) => { s.tone(t, 'sine', 330, 300, 0.1, 0.16, 0.002, 0.03, 0.08); s.tone(t, 'triangle', 990, 900, 0.1, 0.05, 0.002, 0.02, 0.05); },
  ting: (s, t) => { s.tone(t, 'sine', 2093, 2093, 0, 0.09, 0.002, 0.05, 0.25); s.tone(t, 'sine', 3136, 3136, 0, 0.035, 0.002, 0.03, 0.15); },
  clink: (s, t) => { s.tone(t, 'triangle', 1319, 1250, 0.05, 0.09, 0.001, 0.02, 0.07); s.tone(t + 0.07, 'triangle', 1760, 1700, 0.05, 0.06, 0.001, 0.02, 0.06); },
  rustle: (s, t) => { for (let i = 0; i < 3; i++) s.noise(t + i * 0.06, 'white', 'bandpass', 3600 - i * 600, 2800, 1.5, 0.045, 0.01, 0.03, 0.03); },
  dig: (s, t) => { s.tone(t, 'sine', 110, 60, 0.06, 0.2, 0.002, 0.02, 0.05); s.noise(t + 0.02, 'brown', 'lowpass', 900, 400, 0.8, 0.1, 0.004, 0.08, 0.08); },
  grow: (s, t) => { for (let i = 0; i < 4; i++) s.tone(t + i * 0.12, 'triangle', hz(67 + i * 3), hz(67 + i * 3), 0, 0.06, 0.005, 0.06, 0.08); },
  clunk: (s, t) => { s.tone(t, 'sine', 90, 55, 0.1, 0.22, 0.002, 0.03, 0.08); s.noise(t, 'pink', 'bandpass', 500, 300, 1, 0.07, 0.002, 0.02, 0.05); },
  cage: (s, t) => { s.noise(t, 'brown', 'lowpass', 300, 900, 0.7, 0.08, 0.2, 3.2, 0.4); for (let i = 0; i < 8; i++) s.noise(t + 0.2 + i * 0.45, 'white', 'bandpass', 1500, 1300, 4, 0.03, 0.002, 0.01, 0.02); },
  fizz: (s, t) => s.noise(t, 'white', 'highpass', 5200, 3000, 0.7, 0.08, 0.005, 0.25, 0.1),
  zap: (s, t) => { for (let i = 0; i < 4; i++) s.noise(t + i * 0.05, 'white', 'bandpass', 3000 + i * 700, 2000, 2, 0.08, 0.001, 0.02, 0.02); s.tone(t, 'sawtooth', 120, 90, 0.2, 0.04, 0.002, 0.2, 0.05); },
  glass: (s, t) => { for (let i = 0; i < 5; i++) s.tone(t + i * 0.03, 'sine', 2600 + i * 410, 2400 + i * 400, 0.05, 0.05, 0.001, 0.01, 0.06); },
  puff: (s, t) => s.noise(t, 'white', 'highpass', 2500, 3800, 0.7, 0.09, 0.01, 0.2, 0.15),
  bang: (s, t) => { s.tone(t, 'sine', 80, 40, 0.12, 0.3, 0.002, 0.05, 0.12); s.noise(t, 'pink', 'lowpass', 1400, 300, 0.7, 0.14, 0.002, 0.04, 0.1); },
  back: (s, t) => s.tone(t, 'sine', 600, 300, 0.25, 0.05, 0.02, 0.15, 0.1),
  set: (s, t) => { for (const [i, m] of [74, 78, 81, 86, 81, 86].entries()) s.tone(t + i * 0.11, 'chime', hz(m), hz(m), 0, 0.07, 0.003, 0.05, 0.25); },
  // the beds' moments
  drip: (s, t) => { s.tone(t, 'sine', 1500, 620, 0.05, 0.06, 0.001, 0.01, 0.03); s.tone(t + 0.23, 'sine', 1500, 620, 0.05, 0.02, 0.001, 0.01, 0.03); s.tone(t + 0.46, 'sine', 1500, 620, 0.05, 0.008, 0.001, 0.01, 0.03); },
  creak: (s, t) => s.noise(t, 'brown', 'bandpass', 180, 330, 6, 0.06, 0.25, 0.35, 0.3),
  wireless: (s, t) => { s.noise(t, 'white', 'bandpass', 1900, 1900, 1, 0.015, 0.05, 1.5, 0.2); [72, 76, 79].forEach((m, i) => s.tone(t + 0.25 + i * 0.36, 'square', hz(m), hz(m), 0, 0.018, 0.01, 0.25, 0.08)); },
  chime: (s, t) => { s.tone(t, 'chime', hz(76), hz(76), 0, 0.06, 0.005, 0.3, 0.7); s.tone(t + 0.6, 'chime', hz(72), hz(72), 0, 0.06, 0.005, 0.3, 0.9); },
  coo: (s, t) => { s.tone(t, 'sine', 420, 380, 0.15, 0.035, 0.03, 0.12, 0.05); s.tone(t + 0.26, 'sine', 400, 330, 0.2, 0.035, 0.03, 0.16, 0.06); },
  pump: (s, t) => s.tone(t, 'sine', 72, 46, 0.12, 0.1, 0.01, 0.06, 0.1),
  hiss: (s, t) => s.noise(t, 'white', 'highpass', 3200, 4200, 0.7, 0.04, 0.05, 1.0, 0.2),
  ice: (s, t) => s.noise(t, 'white', 'bandpass', 900, 2600, 8, 0.045, 0.05, 0.25, 0.1),
  thrum: (s, t) => s.tone(t, 'sine', 62, 40, 0.15, 0.13, 0.01, 0.05, 0.12),
};
/** Four notes for each of the eight (MIDI), on a music box. */
const PHRASES = [null, [62, 69, 74, 81], [74, 72, 69, 74], [69, 73, 76, 81], [62, 64, 66, 69], [57, 69, 57, 69], [74, 69, 65, 62], [62, 65, 69, 72], [81, 81, 76, 81]];
/** Each region's bed: its sound that never stops (a noise: colour, filter, Hz, Q, level; `am` Hz of a slow swing), its moments ([recipe, every s, level]). */
const BEDS = {
  A: { c: 'brown', f: 'lowpass', hz: 220, q: 0.7, v: 0.02, at: [['drip', 2.8, 0.9], ['creak', 9.5, 0.6]] },
  B: { c: 'pink', f: 'lowpass', hz: 420, q: 0.7, v: 0.045, am: 1.6, at: [['drip', 3.3, 0.5], ['wireless', 23, 0.8]] },
  C: { c: 'pink', f: 'bandpass', hz: 700, q: 0.8, v: 0.03, am: 0.11, at: [['chime', 40, 0.8], ['coo', 11, 0.6]] },
  D: { c: 'white', f: 'lowpass', hz: 1300, q: 0.6, v: 0.035, at: [['pump', 1.7, 0.55], ['drip', 2.4, 0.6]] },
  E: { c: 'white', f: 'bandpass', hz: 120, q: 25, v: 0.07, at: [] },
  F: { c: 'white', f: 'bandpass', hz: 1700, q: 2.5, v: 0.025, am: 0.07, at: [['ice', 7.3, 0.7], ['tick', 2, 0.3]] },
  G: { c: 'brown', f: 'lowpass', hz: 160, q: 0.7, v: 0.015, at: [] },
};
const LOUDER = { D3: 3 }; // (the falls)
const HUM = 0.05; // the hum's tones at full (the Atom's room)

export class CaveSound {
  constructor(app) { this.app = app; this.n = null; this.next = {}; this.bed = null; this.ph = 0; }
  /** The game's sound engine, while it can be heard; null otherwise. */
  get fx() { const a = this.app.audio; return a && a.live && a.levels?.sound > 0 && a.effects && (a.offline || a.ctx.state === 'running') ? a : null; }
  /** The cave's own nodes: its bus (a gain, a low-pass) into the sound bus, the hum's two tones and its slow beat, the bed's noise. */
  nodes() {
    const a = this.fx;
    if (!a) return null;
    if (this.n?.ctx === a.ctx) return this.n;
    const ctx = a.ctx, n = { ctx }, osc = (type, f) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; };
    n.lp = ctx.createBiquadFilter(); n.lp.type = 'lowpass'; n.lp.frequency.value = 18000; n.lp.connect(a.soundBus);
    n.bus = ctx.createGain(); n.bus.connect(n.lp);
    n.hum = ctx.createGain(); n.hum.gain.value = 0; n.hum.connect(n.bus);
    n.tones = [osc('sine', 55), osc('triangle', 82.4)]; n.tones.forEach((o) => o.connect(n.hum));
    n.lfo = osc('sine', 0.31); n.depth = ctx.createGain(); n.depth.gain.value = 0; n.lfo.connect(n.depth); n.depth.connect(n.hum.gain);
    n.bedF = ctx.createBiquadFilter(); n.bedG = ctx.createGain(); n.bedG.gain.value = 0; n.bedF.connect(n.bedG); n.bedG.connect(n.bus);
    this.n = n; this.bed = null;
    return n;
  }
  /** A sound of the cave (a recipe's name, or 'phrase' with the digit of one of the eight), through its bus. */
  play(name, vol = 1, k = 0) {
    const a = this.fx, n = this.nodes(), s = a?.effects;
    if (!n || !s) return;
    const t = a.ctx.currentTime + 0.005, out = s.out;
    s.out = n.bus; s.volume = vol; s.rate = 1;
    try { if (name === 'phrase') PHRASES[k]?.forEach((m, i) => s.tone(t + i * 0.13, 'chime', hz(m), hz(m), 0, 0.09, 0.003, 0.08, 0.3)); else R[name]?.(s, t); } finally { s.out = out; }
  }
  /** Every frame below: `room` (rules' ROOMS entry), `wet` (under water: muffled), `t` the shared clock (s), `jets` (rules' movingAt jets of the room), `swell` (the end: the hum in full). */
  below(room, wet, t, jets = [], swell = false) {
    const n = this.nodes();
    if (!n || !room) return;
    const now = n.ctx.currentTime, B = BEDS[room.region];
    n.hum.gain.setTargetAtTime(swell ? HUM * 1.3 : HUM * (0.15 + 0.17 * room.cell.r), now, 0.6);
    n.depth.gain.setTargetAtTime(swell ? 0 : HUM * 0.25 * (0.15 + 0.17 * room.cell.r), now, 0.6);
    n.lp.frequency.setTargetAtTime(wet ? 520 : 18000, now, 0.08);
    const key = room.id;
    if (this.bed !== key) {
      this.bed = key;
      try { n.src?.stop(); } catch { /* gone */ }
      const s = n.ctx.createBufferSource(); s.buffer = this.app.audio.bank.get(B.c); s.loop = true; s.connect(n.bedF); s.start(); n.src = s;
      n.bedF.type = B.f; n.bedF.frequency.value = B.hz; n.bedF.Q.value = B.q;
      this.next = {};
    }
    const swing = B.am ? 0.65 + 0.35 * Math.sin(t * 2 * Math.PI * B.am) : 1;
    n.bedG.gain.setTargetAtTime(B.v * (LOUDER[key] || 1) * swing, now, 0.3);
    for (const [name, every, v] of B.at) { const due = this.next[name] ?? t + every * jit(t + every); if (t >= due) { this.play(name, v); this.next[name] = t + every * (0.7 + 0.6 * jit(t)); } else this.next[name] = due; }
    if (room.region === 'G') { const u = (((t % 1.6) + 1.6) % 1.6) / 1.6; if ((this.ph < 0.1 && u >= 0.1) || (this.ph < 0.32 && u >= 0.32)) this.play('thrum', room.cell.r >= 5 ? 0.9 : 0.5); this.ph = u; } // (the Atom's heartbeat, as its glow beats: dress.js's hum)
    for (const j of jets) { const was = this.next[`j${j.c},${j.r}`]; if (j.on && !was) this.play('hiss', 0.7); this.next[`j${j.c},${j.r}`] = j.on; }
  }
  /** In the world, by the headframe: the hum heard faintly (`level` 0 … 1), or nothing. */
  world(level) {
    const n = level > 0 ? this.nodes() : this.n;
    if (!n) return;
    const now = n.ctx.currentTime;
    n.hum.gain.setTargetAtTime(HUM * 0.15 * level, now, 0.5); n.depth.gain.setTargetAtTime(0, now, 0.5); n.bedG.gain.setTargetAtTime(0, now, 0.3); n.lp.frequency.setTargetAtTime(18000, now, 0.1);
    this.bed = null;
  }
  /** Leaving the cave: the beds stop; the hum falls away (the world asks for it again by the headframe). */
  stop() { const n = this.n; if (!n) return; const now = n.ctx.currentTime; n.hum.gain.setTargetAtTime(0, now, 0.3); n.bedG.gain.setTargetAtTime(0, now, 0.2); try { n.src?.stop(); } catch { /* gone */ } n.src = null; this.bed = null; }
}
