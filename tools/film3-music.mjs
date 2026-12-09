// The music of the third film (tools/TRAILER.md, *The blockbuster*), made here from arithmetic alone — no sample, no
// library, nothing borrowed: oscillators, noise and filters, written sample by sample into a WAV file. It follows
// the plan of the film (tools/lib/film3-plan.mjs), beat for beat:
//   the opening     seven seconds (the three short openings): a blow at once — the word of the plunge, the guns of
//                   the broadside, the feet of the one who runs —, then one rise to the fair: a chord that opens,
//                   bells that climb, a pulse that quickens, a held breath. (The long opening, `world`: twelve
//                   seconds of a slow, wide chord that opens up as the picture pulls back — bells far above it, a
//                   pulse far under it, guns a long way off — and a rise that ends in a held breath);
//   the fair        150 beats a minute: a kick on every beat, a bass on every half, and under every word that hits
//                   the picture a shot — a crack, a thud and a brass chord. Where the ships fire, cannon;
//   the name        two words alone, then everything at once, and a chord that is left to ring.
// usage: node tools/film3-music.mjs <out.wav> [--opening=plunge|broadside|liftoff|world]
import fs from 'node:fs';
import path from 'node:path';
import { FPS, BEAT, planOf } from './lib/film3-plan.mjs';
const args = process.argv.slice(2), OUT = args.find((a) => !a.startsWith('--')), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
if (!OUT) { console.log('usage: node tools/film3-music.mjs <out.wav> [--opening=plunge|broadside|liftoff|world]'); process.exit(1); }
const { opening, CUT, WORDS, GUNS, startOf, PICTURES } = planOf(opt.opening);

const RATE = 44100, SECONDS = PICTURES / FPS, N = Math.ceil(SECONDS * RATE), TAU = Math.PI * 2;
const L = new Float32Array(N), R = new Float32Array(N), WL = new Float32Array(N), WR = new Float32Array(N); // (W: what is sent to the hall)
const beat = BEAT / FPS, at = (b) => b * beat, beatOf = (shot, picture = 0) => (startOf(shot) + picture) / BEAT;
const DROP = beatOf('crowd'), BREAK = beatOf('free'), NAME = beatOf('title'), END = PICTURES / BEAT, LONG = opening === 'world';

// ---- the parts every sound is made of
let seed = 20261207;
const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const noise = () => rnd() * 2 - 1;
/** A saw wave without the hiss a naive one makes (its step is rounded off). `next(freq)` → a sample. */
const saw = (phase = rnd()) => (freq) => { const dt = freq / RATE; phase += dt; if (phase >= 1) phase -= 1; let v = 2 * phase - 1; if (phase < dt) { const t = phase / dt; v -= t + t - t * t - 1; } else if (phase > 1 - dt) { const t = (phase - 1) / dt; v -= t * t + t + t + 1; } return v; };
const sine = (phase = 0) => (freq) => { phase += freq / RATE; return Math.sin(TAU * phase); };
/** A filter with three ears: `f(x, cutoff, damping)` → what is under the cutoff; `.band`, `.high`: the rest. */
const filter = () => { let low = 0, band = 0; const f = (x, cut, damp = 1.2) => { const k = 2 * Math.sin((Math.PI * Math.min(cut, RATE / 7)) / RATE); low += k * band; const high = x - low - damp * band; band += k * high; f.band = band; f.high = high; return low; }; return f; };
/** A sound, written from second `t0` for `dur` seconds: `fn(t)` → a sample. `pan`: −1 left … 1 right; `wet`: how much of it the hall gets. */
function voice(t0, dur, fn, { gain = 1, pan = 0, wet = 0 } = {}) {
  const i0 = Math.round(t0 * RATE), n = Math.round(dur * RATE), gl = gain * Math.cos(((pan + 1) * Math.PI) / 4) * 1.41, gr = gain * Math.sin(((pan + 1) * Math.PI) / 4) * 1.41;
  for (let i = 0; i < n; i++) { const k = i0 + i; if (k < 0) { fn(i / RATE); continue; } if (k >= N) break; const v = fn(i / RATE); L[k] += v * gl; R[k] += v * gr; if (wet) { WL[k] += v * gl * wet; WR[k] += v * gr * wet; } }
}
const fade = (t, dur, a, r) => Math.min(1, t / a, Math.max(0, (dur - t) / r)); // (up in `a` s, down in the last `r`)
const note = (n) => 440 * 2 ** ((n - 69) / 12); // (a note by its number: 69 is the A above middle C)

// ---- the instruments
function kick(t0, gain = 1) { const s = sine(), k = sine(), f = filter(); voice(t0, 0.36, (t) => { f(noise(), 3200, 0.8); return Math.tanh((s(54 + 150 * Math.exp(-t / 0.03)) * Math.exp(-t / 0.125) + k(210 - 300 * t) * Math.exp(-t / 0.022) * 0.7 + f.band * Math.exp(-t / 0.004) * 1.1) * 1.6); }, { gain: gain * 0.66 }); }
function thump(t0, gain = 1) { const s = sine(), k = sine(), f = filter(); voice(t0, 0.7, (t) => f(s(48 + 40 * Math.exp(-t / 0.06)) * Math.exp(-t / 0.25) + k(150) * Math.exp(-t / 0.03) * 0.6, 300), { gain, wet: 0.5 }); }
function snare(t0, gain = 1, pan = 0) { const f = filter(), s = sine(); voice(t0, 0.26, (t) => { f(noise(), 2600, 0.9); return (f.band * 0.9 + f.high * 0.35) * Math.exp(-t / 0.075) + s(196 - 40 * t) * Math.exp(-t / 0.045) * 0.55; }, { gain: gain * 0.72, pan, wet: 0.22 }); }
function clap(t0, gain = 1) { const f = filter(); voice(t0, 0.3, (t) => { f(noise(), 1500, 0.7); const a = t < 0.03 ? [1, 0.2, 0.9, 0.2, 0.8, 0.3][Math.floor(t / 0.005)] : Math.exp(-(t - 0.03) / 0.085); return f.band * a; }, { gain: gain * 0.85, wet: 0.3 }); }
function hat(t0, gain = 1, open = false, pan = 0.25) { const f = filter(); voice(t0, open ? 0.3 : 0.07, (t) => { f(noise(), 7600, 0.8); return f.high * Math.exp(-t / (open ? 0.085 : 0.016)); }, { gain: gain * 0.105, pan }); }
function crash(t0, gain = 1) { const f = filter(); voice(t0, 2.4, (t) => { f(noise(), 5200, 1); return (f.high + f.band * 0.5) * Math.exp(-t / 0.7) * Math.min(1, t / 0.002); }, { gain: gain * 0.25, wet: 0.5 }); }
function bass(t0, dur, freq, gain = 1) { const a = saw(), b = saw(), c = saw(), f = filter(); voice(t0, dur, (t) => Math.tanh(f(a(freq) * 0.7 + b(freq * 1.006) * 0.5 + c(freq * 2.003) * 0.5, 280 + 2600 * Math.exp(-t / 0.09), 0.55) * 1.5) * fade(t, dur, 0.004, 0.03), { gain: gain * 0.34 }); }
function pluck(t0, freq, gain = 1, pan = 0) { const a = saw(), f = filter(); voice(t0, 0.22, (t) => f(a(freq), 700 + 5200 * Math.exp(-t / 0.04), 0.7) * Math.exp(-t / 0.08), { gain: gain * 0.26, pan, wet: 0.25 }); }
/** The tune: three saws a hair apart, bright, each note struck and let go. */
function lead(t0, dur, freq, gain = 1) { [-1, 0, 1].forEach((d) => { const a = saw(), f = filter(); voice(t0, dur + 0.12, (t) => f(a(freq * (1 + d * 0.006)), 900 + 5200 * Math.exp(-t / 0.16), 0.75) * Math.min(1, t / 0.006) * (t < dur ? 0.55 + 0.45 * Math.exp(-t / 0.12) : 0.55 * Math.max(0, 1 - (t - dur) / 0.12)), { gain: gain * 0.21, pan: d * 0.6, wet: 0.4 }); }); }
/** Brass, all at once: the notes `freqs`, struck hard and let go. */
function stab(t0, freqs, gain = 1, dur = 0.8, ring = 0.3) {
  freqs.forEach((fr, k) => { const a = saw(), b = saw(), c = saw(), f = filter(); voice(t0, dur, (t) => f(a(fr * 0.994) + b(fr) + c(fr * 1.007), 420 + 6800 * Math.exp(-t / (ring * 0.8)), 0.8) * Math.exp(-t / ring) * Math.min(1, t / 0.004) * Math.min(1, (dur - t) / 0.05), { gain: (gain * 0.3) / Math.sqrt(freqs.length), pan: ((k % 3) - 1) * 0.5, wet: 0.45 }); });
}
/** The shot under a word: a crack, the body of it, a thud in the chest and what the walls give back. */
function shot(t0, gain = 1) {
  const f1 = filter(), f2 = filter(), f3 = filter(), s = sine();
  voice(t0, 1.1, (t) => { f1(noise(), 1400, 1); const crack = f1.high * Math.exp(-t / 0.011) * 1.1, body = f2(noise(), 950, 0.9) * Math.exp(-t / 0.085) * 1.3, low = s(52 + 50 * Math.exp(-t / 0.05)) * Math.exp(-t / 0.17) * 0.85, tail = f3(noise(), 2400, 1.1) * Math.exp(-t / 0.3) * 0.16; return Math.tanh((crack + body + low + tail) * 1.25); }, { gain: gain * 0.85, wet: 0.55 });
}
/** A broadside: `near` 1 alongside … 0 over the horizon (duller, later, quieter). */
function cannon(t0, near = 1) {
  for (let k = 0; k < 3; k++) { const f1 = filter(), f2 = filter(), s = sine(), cut = 250 + 1500 * near; voice(t0 + k * 0.07 + (1 - near) * 0.35, 1.6, (t) => { const boom = s(42 + 50 * Math.exp(-t / 0.07)) * Math.exp(-t / 0.33), air = f1(noise(), cut, 1) * Math.exp(-t / 0.2) * 1.1, crack = (f2(noise(), 3000, 1), f2.high) * Math.exp(-t / 0.009) * near; return Math.tanh((boom + air + crack) * 1.3); }, { gain: 0.5 * near * (k ? 0.6 : 1), pan: (k - 1) * 0.5, wet: 0.7 }); }
}
/** A wide, slow chord: saws a hair apart, behind a filter that opens from `cut0` to `cut1`. */
function pad(t0, dur, freqs, gain, { up = 1.5, down = 1.5, cut0 = 300, cut1 = 1500 } = {}) {
  freqs.forEach((fr) => { [-1, 0, 1].forEach((d) => { const a = saw(), f = filter(), drift = sine(rnd()); voice(t0, dur, (t) => f(a(fr * (1 + d * 0.0045) * (1 + drift(0.17 + d * 0.05) * 0.0012)), cut0 * (cut1 / cut0) ** (t / dur), 1.1) * fade(t, dur, up, down), { gain: (gain * 0.11) / Math.sqrt(freqs.length), pan: d * 0.7, wet: 0.6 }); }); });
}
function bell(t0, freq, gain = 1, pan = 0) { const a = sine(), b = sine(), c = sine(); voice(t0, 2.6, (t) => (a(freq) + b(freq * 2.76) * 0.3 * Math.exp(-t / 0.3) + c(freq * 5.4) * 0.12 * Math.exp(-t / 0.08)) * Math.exp(-t / 0.85) * Math.min(1, t / 0.003), { gain: gain * 0.07, pan, wet: 0.9 }); }
function sub(t0, dur, freq, gain, up = 1.2, down = 1.2) { const s = sine(); voice(t0, dur, (t) => s(freq) * fade(t, dur, up, down), { gain }); }
/** What rises before something happens: air swept upwards, and a note climbing under it. */
function riser(t0, dur, gain = 1) { const f = filter(), a = saw(); voice(t0, dur, (t) => { const k = t / dur; f(noise(), 300 * 24 ** k, 0.5); return (f.band * 0.55 * k ** 2.4 + a(98 * 8 ** (k * k)) * 0.1 * k ** 3) * Math.min(1, (dur - t) / 0.012); }, { gain, wet: 0.35 }); }
/** A cymbal played backwards: it arrives. */
function swell(t0, dur, gain = 1) { const f = filter(); voice(t0, dur, (t) => { f(noise(), 4200, 1); return f.high * (t / dur) ** 3 * Math.min(1, (dur - t) / 0.01); }, { gain: gain * 0.4, wet: 0.4 }); }

// ---- the harmony: D minor, four beats a chord — D minor, B flat, C, then D minor and A (two beats each)
const CHORDS = { Dm: [38, [50, 53, 57, 62]], Bb: [34, [46, 50, 53, 58]], C: [36, [48, 52, 55, 60]], A: [33, [45, 49, 52, 57]], D: [38, [50, 54, 57, 62]] };
/** The tune over them: eight notes a chord (0: a rest) — it climbs a little higher each time, and the last bar hands it back. */
const TUNE = [[74, 0, 69, 74, 0, 77, 76, 74], [74, 0, 70, 74, 0, 77, 76, 74], [76, 0, 72, 76, 0, 79, 77, 76], [77, 76, 74, 69, 73, 0, 76, 81]];
const chordAt = (b) => { const k = Math.floor((b - DROP) / 4) % 4, in4 = (b - DROP) % 4; return CHORDS[k === 0 ? 'Dm' : k === 1 ? 'Bb' : k === 2 ? 'C' : in4 < 2 ? 'Dm' : 'A']; };

// ================================================================= the opening
const dropAt = at(DROP);
if (LONG) {
  // the world: twelve seconds
  pad(0, 5.4, [38, 45, 50, 54, 57, 64].map(note), 0.62, { up: 2.2, down: 1.6, cut0: 240, cut1: 900 }); // D, with its ninth
  pad(4.4, 5, [31, 43, 50, 55, 59, 62].map(note), 0.68, { up: 1.5, down: 1.5, cut0: 500, cut1: 1500 }); // G
  pad(8.3, dropAt - 8.3 - 0.07, [33, 45, 52, 57, 61, 64, 69].map(note), 0.8, { up: 1.3, down: 0.02, cut0: 800, cut1: 3800 }); // A: it wants to go home
  sub(0, 5.2, note(38), 0.05, 2.5, 1.4); sub(4.5, 4.8, note(31), 0.07, 1.2, 1.2); sub(8.4, dropAt - 8.4 - 0.07, note(33), 0.09, 1, 0.02);
  [[0.9, 78], [1.7, 81], [2.5, 88], [3.3, 86], [4.1, 81], [4.9, 79], [5.7, 83], [6.5, 86], [7.3, 91], [8.1, 86], [8.7, 81], [9.1, 85], [9.5, 88], [9.9, 93], [10.3, 88], [10.6, 85], [10.9, 93], [11.2, 88]].forEach(([t, n], k) => bell(t, note(n), 0.75 + (k % 3) * 0.2, k % 2 ? 0.6 : -0.6));
  for (const b of [0, 6, 12, 18, 22, 24, 26, 27, 28, 28.5, 29, 29.5]) thump(at(b), 0.2 + (b / DROP) * 0.3); // (a pulse, far under it; quicker towards the end)
  riser(at(22), dropAt - at(22) - 0.06, 0.9);
  for (let b = 28; b < DROP - 0.1; b += b < 29 ? 0.25 : 0.125) snare(at(b), 0.25 + ((b - 28) / 2) ** 1.6 * 0.75, ((b * 8) % 2) - 0.5);
} else {
  // seven seconds: a blow, and one rise
  const half = dropAt * 0.52;
  { const s = sine(); voice(0, 2.4, (t) => s(36 + 95 * Math.exp(-t / 0.26)) * Math.exp(-t / 0.8), { gain: 0.62, wet: 0.3 }); } // (the floor, gone at once)
  pad(0, half + 0.9, [38, 45, 50, 54, 57, 64].map(note), 0.74, { up: 0.04, down: 1.3, cut0: 420, cut1: 1500 }); // D, with its ninth
  pad(half, dropAt - half - 0.07, [33, 45, 52, 57, 61, 64, 69].map(note), 0.88, { up: 0.9, down: 0.02, cut0: 800, cut1: 4200 }); // A: it wants to go home
  sub(0, half + 0.6, note(38), 0.07, 0.04, 1.2); sub(half, dropAt - half - 0.07, note(33), 0.09, 0.8, 0.02);
  [[0.6, 81], [1.1, 86], [1.6, 88], [2.1, 93], [2.7, 88], [3.2, 85], [3.7, 88], [4.2, 93], [4.7, 97], [5.2, 93], [5.6, 97], [6.0, 100], [6.3, 105]].forEach(([t, n], k) => bell(t, note(n), 0.8 + (k % 3) * 0.2, k % 2 ? 0.6 : -0.6));
  for (const b of [2, 4, 6, 8, 9, 10, 11, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 16.25, 16.5, 16.75]) if (b < DROP - 0.1) thump(at(b), 0.22 + (b / DROP) * 0.36); // (a pulse, far under it; quicker towards the end)
  riser(at(4), dropAt - at(4) - 0.06, 1);
  for (let b = DROP - 2; b < DROP - 0.1; b += b < DROP - 1 ? 0.25 : 0.125) snare(at(b), 0.25 + ((b - (DROP - 2)) / 2) ** 1.6 * 0.75, ((b * 8) % 2) - 0.5);
  if (opening === 'liftoff') {
    // (the one who runs: its feet, a breath drawn as it leaves the boards, and the blow as the lens goes up after it)
    for (let b = 0; b < 2; b += 0.25) kick(at(b), 0.55 + b * 0.2);
    swell(at(1), beat - 0.02, 0.9);
    shot(at(2.67), 1.1); crash(at(2.67), 1); riser(at(2.67), at(4) - at(2.67), 0.5);
  } else if (opening === 'plunge') {
    // (the fall: a note that comes down all the way, under the rise)
    const s = sine(), f = filter(); voice(0.2, dropAt - 0.5, (t) => { const k = t / (dropAt - 0.5); return f(s(880 * 0.12 ** k) + noise() * 0.25, 2600 * 0.2 ** k + 200, 0.9) * fade(t, dropAt - 0.5, 0.3, 0.5) * (0.4 + 0.6 * k); }, { gain: 0.1, wet: 0.5 });
  }
}

// ================================================================= the fair
for (let b = DROP; b < BREAK; b++) {
  kick(at(b), 1);
  if ((b - DROP) % 2 === 1) clap(at(b), 1);
  for (let k = 0; k < 4; k++) hat(at(b + k / 4), [0.55, 0.3, 1, 0.3][k], k === 2, k % 2 ? 0.4 : 0.15);
  const [root, tones] = chordAt(b);
  for (let k = 0; k < 2; k++) bass(at(b + k / 2), beat * 0.46, note(root + (k ? 12 : 0)), 1); // (the note, then its octave: it gallops)
  for (let k = 0; k < 2; k++) { const n = TUNE[Math.floor((b - DROP) / 4) % 4][((b - DROP) % 4) * 2 + k]; if (n) lead(at(b + k / 2), beat * 0.42, note(n), 1); }
  if (b >= DROP + 3) for (let k = 0; k < 4; k++) { const n = tones[[0, 2, 1, 3, 2, 3, 1, 2][((b - DROP) * 4 + k) % 8]] + 12; pluck(at(b + k / 4), note(n), 0.6 + (k === 0) * 0.3, k % 2 ? 0.7 : -0.7); }
}
// (under each word, a shot and the chord of the moment, in brass; a cymbal where a new chapter opens)
const words = WORDS.map(([name, picture]) => beatOf(name, picture)), big = new Set([beatOf('crowd'), beatOf('fight'), beatOf('fire'), beatOf('games'), beatOf('together'), ...WORDS.filter(([name]) => name === opening).map(([name, picture]) => beatOf(name, picture))]);
for (const b of words) {
  if (b >= NAME) continue;
  const [root, tones] = b < DROP ? (b < DROP / 2 ? CHORDS.D : CHORDS.A) : b >= BREAK ? (b === BREAK ? CHORDS.Bb : CHORDS.A) : chordAt(b); // (a word of the opening: on the chord of its rise)
  shot(at(b), b === DROP ? 1.25 : 1);
  stab(at(b), [root + 12, ...tones.map((n) => n + 12), tones[0] + 24].map(note), b >= BREAK ? 1.5 : 1.15, b >= BREAK ? 1.1 : 0.8, b >= BREAK ? 0.42 : 0.3);
  if (big.has(b)) crash(at(b), 1);
  if (b > DROP && b < BREAK) { snare(at(b - 0.5), 0.6, -0.3); snare(at(b - 0.25), 0.85, 0.3); } // (two strokes that lean into it)
}
{ const s = sine(); voice(dropAt, 1.6, (t) => s(40 + 70 * Math.exp(-t / 0.28)) * Math.exp(-t / 0.55), { gain: 0.5, wet: 0.3 }); } // (the floor drops out)
for (let k = 0; k < 8; k++) snare(at(BREAK - 1 + k / 8), 0.35 + k * 0.09, k % 2 ? 0.4 : -0.4); // (a roll into the two last words)
for (const [name, picture, , near] of GUNS) cannon(at(beatOf(name, picture)), near);

// ================================================================= the name
swell(at(NAME - 1), beat - 0.03, 1.1);
shot(at(NAME), 1.45); crash(at(NAME), 1.3); kick(at(NAME), 1.2);
{ const s = sine(); voice(at(NAME), 2.2, (t) => s(40 + 80 * Math.exp(-t / 0.3)) * Math.exp(-t / 0.75), { gain: 0.8, wet: 0.3 }); }
stab(at(NAME), [38, 45, 50, 54, 57, 62, 66, 69, 74].map(note), 2.1, 3.9, 1.5); // D major: home, and the sun out
pad(at(NAME), at(END) - at(NAME), [38, 50, 57, 62, 66, 69].map(note), 2.6, { up: 0.05, down: 1.7, cut0: 3000, cut1: 900 });
sub(at(NAME), 3.6, note(38), 0.16, 0.02, 2.4);
[[0, 74], [0.5, 78], [1, 81], [1.5, 86], [2.5, 90], [4, 93]].forEach(([b, n], k) => bell(at(NAME + b), note(n), 1.5, k % 2 ? 0.5 : -0.5));
thump(at(NAME + 3), 0.6); thump(at(NAME + 6), 0.45);

// ---- the hall: what was sent to it comes back late and soft (four echoes that feed themselves, then two that smear)
function hall(x, shift) {
  const out = new Float32Array(N);
  for (const [len, back] of [[1557, 0.83], [1617, 0.825], [1491, 0.835], [1422, 0.84]]) { const buf = new Float32Array(len + shift), m = buf.length; let k = 0, damp = 0; for (let i = 0; i < N; i++) { const y = buf[k]; damp += (y - damp) * 0.42; buf[k] = x[i] + damp * back; out[i] += y; if (++k === m) k = 0; } }
  for (const len of [225 + shift, 556 + shift]) { const buf = new Float32Array(len); let k = 0; for (let i = 0; i < N; i++) { const b = buf[k], y = -0.5 * out[i] + b; buf[k] = out[i] + 0.5 * y; out[i] = y; if (++k === len) k = 0; } }
  return out;
}
const HL = hall(WL, 0), HR = hall(WR, 23);
for (let i = 0; i < N; i++) { L[i] += HL[i] * 0.2; R[i] += HR[i] * 0.2; }

// ---- what no loudspeaker plays (under some thirty hertz) taken out; as loud as it may be without breaking; the ends
// eased in and out — and written down
let peak = 0;
{ const a = 1 - Math.exp((-TAU * 32) / RATE); let l1 = 0, l2 = 0, r1 = 0, r2 = 0; for (let i = 0; i < N; i++) { l1 += (L[i] - l1) * a; l2 += (l1 - l2) * a; r1 += (R[i] - r1) * a; r2 += (r1 - r2) * a; L[i] -= l2; R[i] -= r2; } }
for (let i = 0; i < N; i++) { const t = i / RATE, e = Math.min(1, t / 0.5, (SECONDS - t) / 0.9); L[i] = Math.tanh(L[i] * 1.15) * e; R[i] = Math.tanh(R[i] * 1.15) * e; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
const k = 0.94 / peak, pcm = Buffer.alloc(44 + N * 4);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + N * 4, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22); pcm.writeUInt32LE(RATE, 24); pcm.writeUInt32LE(RATE * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * k)) * 32767), 44 + i * 4); pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * k)) * 32767), 46 + i * 4); }
fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });
fs.writeFileSync(OUT, pcm);
// (how loud each second is: the quiet opening and the loud fair can be read off it)
const loud = [];
for (let s = 0; s < SECONDS; s++) { let sum = 0, n = 0; for (let i = s * RATE; i < Math.min(N, (s + 1) * RATE); i++) { sum += (L[i] * k) ** 2 + (R[i] * k) ** 2; n += 2; } loud.push(Math.round(20 * Math.log10(Math.sqrt(sum / n) + 1e-9))); }
console.log(`${OUT}: ${SECONDS.toFixed(2)} s, ${CUT.length} shots, opening with ${opening} — the fair comes in at ${dropAt.toFixed(2)} s, the name at ${at(NAME).toFixed(2)} s`);
console.log(`loudness of each second (dB): ${loud.join(' ')}`);
