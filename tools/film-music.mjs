// The music of the trailer (tools/TRAILER.md): the tune of the bar — the game's own, src/extras/tunes.js —, rendered
// without ears through the game's sound engine (an OfflineAudioContext in headless Chromium), on the beat grid of the
// film: one beat is 14 pictures at 30 a second. Two passes, put together here:
//   the world after   `--intro` beats of the tune played softly, heard as through a wall (a low-pass), a Geiger
//                     counter ticking over it and a low wind under it;
//   a held breath     `--hold` beats of near silence, opened by one deep thud (the second card);
//   the fair          the tune again from its first bar, in full (its brass, its cymbal on the first beat and on every
//                     fourth bar after it), for `--full` beats, the last one fading.
// usage: node tools/film-music.mjs <out.wav> [--intro=10] [--hold=2] [--full=22] [--frames=14 (pictures a beat)]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(HERE, 'package.json'));
const { chromium } = require('playwright');
const args = process.argv.slice(2), OUT = args.find((a) => !a.startsWith('--'));
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
if (!OUT) { console.log('usage: node tools/film-music.mjs <out.wav> [--intro=10] [--hold=2] [--full=22] [--frames=14]'); process.exit(1); }
const server = await createServer({
  root: HERE, logLevel: 'error', cacheDir: path.join(HERE, 'node_modules/.vite-film'),
  server: { port: 5211, strictPort: false, host: '127.0.0.1' },
  plugins: [{ name: 'film-music-page', configureServer(s) { s.middlewares.use('/film-music.html', (req, res) => { res.setHeader('Content-Type', 'text/html'); res.end('<!doctype html><meta charset="utf-8"><title>film music</title>'); }); } }],
});
await server.listen();
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
let failed = 0;
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => { failed++; console.log('[page]', e.message.slice(0, 300)); });
  await page.exposeFunction('saveWav', (base64) => { fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true }); fs.writeFileSync(OUT, Buffer.from(base64, 'base64')); });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/film-music.html`);
  const said = await page.evaluate(pageMain, { intro: +(opt.intro || 10), hold: +(opt.hold || 2), full: +(opt.full || 22), beat: (+(opt.frames || 14)) / 30 });
  console.log(`${OUT}: ${said.seconds.toFixed(2)} s — the fair comes in at ${said.at.toFixed(2)} s, peak ${said.peak.toFixed(2)}`);
} catch (err) { failed++; console.log('FAILED:', err.message); }
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);

// ---------------------------------------------------------------------------
// Everything below runs in the page.
async function pageMain({ intro, hold, full, beat }) {
  const { Soundscape } = await import('/src/audio/Soundscape.js');
  const { TUNES, tunePlayer, LEAD } = await import('/src/extras/tunes.js');
  const RATE = 48000, FPS = 60;
  // (the bar's tune, at the pace of the film: a beat of the music is a beat of the cut)
  TUNES.film = { ...TUNES.bar, bpm: 60 / beat };
  /** `seconds` of the tune at `heat`, as the game would play it for somebody standing in the middle of the bar. */
  const render = async (seconds, heat) => {
    const ctx = new OfflineAudioContext(2, Math.ceil((seconds + LEAD) * RATE), RATE);
    const audio = new Soundscape({ context: ctx, seed: 7, ambience: false });
    audio.setLevels({ sound: 0, music: 1 });
    audio.unlock();
    const tune = tunePlayer({ audio });
    tune.play('film', { state: { inside: 1.34, heat } });
    tune.tick();
    // (the world's own music is never asked for: audio.update() is not called — only the tune writes its notes)
    for (let k = 1; k < Math.floor((seconds + LEAD) * FPS); k++) ctx.suspend(k / FPS).then(() => { tune.tick(); ctx.resume(); });
    const buffer = await ctx.startRendering(), skip = Math.round(LEAD * RATE); // (its first note falls on the first sample)
    return [0, 1].map((c) => buffer.getChannelData(c).slice(skip));
  };
  const tA = intro * beat, tB = (intro + hold) * beat, total = (intro + hold + full) * beat, N = Math.ceil(total * RATE);
  const [soft, loud] = [await render(tA + 0.5, 0.3), await render(full * beat + 0.5, 1)];
  const out = [new Float32Array(N), new Float32Array(N)];
  let seed = 20261130;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  // ---- the world after: the tune through a wall (two low-passes in a row, 420 Hz), ending short on the second card
  const lowpass = (x, hz) => { const a = 1 - Math.exp((-2 * Math.PI * hz) / RATE); let y1 = 0, y2 = 0; const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { y1 += a * (x[i] - y1); y2 += a * (y1 - y2); y[i] = y2; } return y; };
  const nA = Math.round(tA * RATE);
  for (let c = 0; c < 2; c++) {
    const dull = lowpass(soft[c], 420);
    for (let i = 0; i < nA; i++) { const t = i / RATE, env = Math.min(1, t / 0.25) * Math.min(1, (tA - t) / 0.03); out[c][i] += dull[i] * 1.5 * env; }
  }
  // …a low wind under it (brown noise, slowly breathing)
  { let b = 0; const wind = new Float32Array(nA); for (let i = 0; i < nA; i++) { b = (b + (rand() * 2 - 1) * 0.02) * 0.998; wind[i] = b; } const w = lowpass(wind, 260); for (let i = 0; i < nA; i++) { const t = i / RATE, env = Math.min(1, t / 0.4) * Math.min(1, (tA - t) / 0.05) * (0.75 + 0.25 * Math.sin(t * 1.7)); out[0][i] += w[i] * 0.9 * env; out[1][i] += w[(i + 4801) % nA] * 0.9 * env; } }
  // …and the Geiger counter: clicks at random, more of them as the pictures go by — a few trail into the silence
  const click = (at, level, pan) => { const i0 = Math.round(at * RATE); let lp = 0; for (let k = 0; k < 220 && i0 + k < N; k++) { const n = rand() * 2 - 1; lp += 0.55 * (n - lp); const v = (n - lp) * Math.exp(-k / 26) * level; out[0][i0 + k] += v * (1 - pan); out[1][i0 + k] += v * pan; } };
  for (let t = 0.12; t < tB - 0.08;) {
    const rate = t < tA ? 5 + 13 * (t / tA) ** 1.5 : 3.5; // (clicks a second)
    click(t, 0.5 + 0.35 * rand(), 0.3 + 0.4 * rand());
    if (rand() < 0.22) click(t + 0.012 + 0.02 * rand(), 0.4, 0.3 + 0.4 * rand());
    t += -Math.log(1 - rand() * 0.999) / rate;
  }
  // ---- the held breath: one deep thud as the second card comes
  { const i0 = Math.round(tA * RATE), n = Math.round(1.1 * RATE); let ph = 0; for (let k = 0; k < n && i0 + k < N; k++) { const t = k / RATE, hz = 38 + 44 * Math.exp(-t / 0.06); ph += (2 * Math.PI * hz) / RATE; const v = Math.sin(ph) * Math.exp(-t / 0.28) * 0.85 + (rand() * 2 - 1) * Math.exp(-t / 0.012) * 0.25; out[0][i0 + k] += v; out[1][i0 + k] += v; } }
  // ---- the fair: the tune from its first bar, in full
  const nB = Math.round(tB * RATE);
  for (let c = 0; c < 2; c++) for (let i = 0; nB + i < N && i < loud[c].length; i++) out[c][nB + i] += loud[c][i];
  // (each part brought to the same loudness — the tune is written quiet, for a room —, then the end fades)
  const peakOf = (a, b) => { let p = 0; for (let c = 0; c < 2; c++) for (let i = a; i < b; i++) p = Math.max(p, Math.abs(out[c][i])); return p || 1; };
  const gA = 0.5 / peakOf(0, nA), gB = 0.89 / peakOf(nB, N), fade = 0.9 * beat;
  let peak = 0;
  for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) {
    const t = i / RATE;
    let v = out[c][i] * (i < nA ? gA : i < nB ? Math.min(gA * 1.2, 0.8) : gB) * Math.min(1, (total - t) / fade);
    v = Math.max(-0.98, Math.min(0.98, v));
    out[c][i] = v; peak = Math.max(peak, Math.abs(v));
  }
  // ---- a WAV: 16 bits, two channels
  const bytes = new Uint8Array(44 + N * 4), view = new DataView(bytes.buffer), text = (o, s) => { for (let i = 0; i < s.length; i++) bytes[o + i] = s.charCodeAt(i); };
  text(0, 'RIFF'); view.setUint32(4, 36 + N * 4, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 2, true);
  view.setUint32(24, RATE, true); view.setUint32(28, RATE * 4, true); view.setUint16(32, 4, true); view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, N * 4, true);
  for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) view.setInt16(44 + i * 4 + c * 2, Math.round(out[c][i] * 32767), true);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  await window.saveWav(btoa(s));
  return { seconds: total, at: tB, peak };
}
