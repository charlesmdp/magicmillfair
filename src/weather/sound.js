// The sounds of the weather: the rain, the wind when it blows hard, thunder. Synthesised like every sound of the
// game (src/audio/): the looped noises of its bank through a few filters — no file. They are plugged in where the
// game's outdoor sounds are (muffled under the rock, governed by the "Sounds" slider), made the first time it
// rains or blows, and taken away with the weather.
import { noiseGain, blockRate } from '../audio/synth.js';

// How loud each is at its loudest (RMS; 1 = full scale), next to the sea (0.12) and the wind of the game (0.08).
const LEVEL = { hiss: 0.075, body: 0.06, wind: 0.11, whistle: 0.03, thunder: 0.3 };

export class WeatherSound {
  /** `audio`: the Soundscape of the game. */
  constructor(audio) {
    this.audio = audio;
    this.n = null; // the nodes, once made
    this.want = { rain: 0, wind: 0 };
    this.said = { rain: -1, wind: -1 };
  }

  /** Can anything be heard just now? (not before the first gesture, nor with the sounds switched off) — makes the nodes when it can. */
  _ready() {
    const a = this.audio;
    if (!a || !a.master || !a.bank || !(a.levels.sound > 0) || a.ctx.state !== 'running') return false;
    if (!this.n) this._build();
    return true;
  }

  _build() {
    const a = this.audio, ctx = a.ctx, rate = ctx.sampleRate, t = ctx.currentTime;
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const filter = (type, hz, q, to) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; f.connect(to); return f; };
    const out = gain(1, a.ambience?.outdoor || a.soundBus);
    const loop = (color, to) => { const s = ctx.createBufferSource(), b = a.bank.get(color); s.buffer = b; s.loop = true; s.connect(to); s.start(t, Math.random() * (b.duration - 0.05)); return s; };
    // the rain: its hiss on the leaves and the ground, and a duller body under it when it pours
    const hiss = gain(0, out), body = gain(0, out), wind = gain(0, out), whistle = gain(0, out);
    const windBand = filter('bandpass', 420, 1.1, wind), whistleBand = filter('bandpass', 980, 4, whistle);
    const sources = [
      loop('white', filter('highpass', 2200, 0.6, filter('lowpass', 9000, 0.5, hiss))),
      loop('pink', filter('bandpass', 620, 0.5, body)),
      loop('pink', windBand), loop('pink', whistleBand),
    ];
    blockRate(windBand.frequency); blockRate(whistleBand.frequency);
    this.n = {
      ctx, out, hiss, body, wind, whistle, windBand, whistleBand, sources,
      unit: { hiss: noiseGain('white', 'highpass', 2200, 0.6, rate), body: noiseGain('pink', 'bandpass', 620, 0.5, rate), wind: noiseGain('pink', 'bandpass', 420, 1.1, rate), whistle: noiseGain('pink', 'bandpass', 980, 4, rate) },
    };
    this.said.rain = this.said.wind = -1;
  }

  /** `rain` 0…1: how hard it rains (snow makes no sound); `wind`: m/s. */
  set(rain, wind) { this.want.rain = rain; this.want.wind = wind; }

  /** A few times a second: the levels follow what was asked; the wind comes in gusts. `gust`: 0…1, as the trees feel it. */
  tick(gust = 0.5) {
    const w = this.want;
    if (!(w.rain > 0 || w.wind > 6) && !this.n) return;
    if (!this._ready()) return;
    const n = this.n, t = n.ctx.currentTime, s = this.said;
    if (Math.abs(w.rain - s.rain) > 0.01) {
      s.rain = w.rain;
      n.hiss.gain.setTargetAtTime(LEVEL.hiss * n.unit.hiss * Math.min(1, w.rain * 1.6), t, 0.8);
      n.body.gain.setTargetAtTime(LEVEL.body * n.unit.body * Math.max(0, w.rain - 0.3) / 0.7, t, 0.8);
    }
    // (the wind of the game is heard already — src/audio/Ambience.js —: this one is what a strong wind adds to it)
    const blow = Math.min(1, Math.max(0, (w.wind - 6) / 14)), level = blow * (0.45 + 0.55 * gust);
    if (blow > 0 || s.wind > 0) {
      s.wind = level;
      n.wind.gain.setTargetAtTime(LEVEL.wind * n.unit.wind * level, t, 0.5);
      n.whistle.gain.setTargetAtTime(LEVEL.whistle * n.unit.whistle * level * blow, t, 0.5);
      n.windBand.frequency.setTargetAtTime(320 + 380 * gust, t, 0.6);
      n.whistleBand.frequency.setTargetAtTime(760 + 520 * gust, t, 0.7);
    }
  }

  /**
   * Thunder, `delay` seconds from now (the light comes first). `near` 0…1: how close it struck — close by, a crack
   * and a roll that shakes; far off, a long rumble.
   */
  thunder(delay, near) {
    if (!this._ready()) return;
    const n = this.n, ctx = n.ctx, rate = ctx.sampleRate, bank = this.audio.bank, t = ctx.currentTime + delay, volume = 0.45 + 0.55 * near;
    const burst = (at, color, type, f0, f1, q, level, attack, hold, release, rolls = 0) => {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), buffer = bank.get(color), end = at + hold + release * 6;
      s.buffer = buffer; s.loop = true;
      f.type = type; f.Q.value = q;
      blockRate(f.frequency).setValueAtTime(f0, at);
      f.frequency.exponentialRampToValueAtTime(f1, at + hold + release * 2);
      const peak = level * volume * noiseGain(color, type, Math.sqrt(f0 * f1), q, rate);
      g.gain.value = 0;
      g.gain.setTargetAtTime(peak, at, attack);
      // (it rolls: it swells and sinks a few times before it dies away)
      for (let i = 1; i <= rolls; i++) g.gain.setTargetAtTime(peak * (0.35 + 0.65 * Math.random()), at + (hold * i) / (rolls + 1), 0.12 + 0.2 * Math.random());
      g.gain.setTargetAtTime(0, at + hold, release);
      s.connect(f); f.connect(g); g.connect(n.out);
      s.start(at, Math.random() * (buffer.duration - 0.05)); s.stop(end);
    };
    if (near > 0.55) burst(t, 'white', 'highpass', 1700, 600, 0.7, 0.16 * near, 0.003, 0.07, 0.2); // the crack
    burst(t + 0.02, 'brown', 'lowpass', 520 - 300 * (1 - near), 80, 0.7, LEVEL.thunder, 0.02 + 0.2 * (1 - near), 1.6 + 1.6 * Math.random(), 0.9, 4);
    burst(t + 0.5, 'pink', 'lowpass', 190, 55, 0.7, LEVEL.thunder * 0.55, 0.5, 3 + 2.5 * Math.random(), 1.2, 3); // …rolling away over the hills
  }

  /** The weather is switched off: everything fades and is unplugged. */
  stop() {
    const n = this.n;
    if (!n) return;
    this.n = null;
    try {
      const t = n.ctx.currentTime;
      n.out.gain.setTargetAtTime(0, t, 0.25);
      setTimeout(() => { for (const s of n.sources) { try { s.stop(); } catch { /* never started */ } s.disconnect(); } n.out.disconnect(); }, 1600);
    } catch { /* the sound is gone already */ }
  }
}
