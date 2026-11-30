// The trailer of the world after, put together (tools/TRAILER.md): the pictures of each shot (tools/film.mjs --cut=v2:
// a folder a shot) in their order, the ruins drained of some of their colour — the world before the fair comes in —,
// and the music (tools/film-music.mjs) under it all. The result is what Twitter asks for: H.264 (High), yuv420p,
// 30 pictures a second, AAC, the index at the front of the file.
// usage: node tools/film-cut.mjs <frames-dir> <music.wav> <out.mp4> [--crf=18]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const args = process.argv.slice(2), [DIR, MUSIC, OUT] = args.filter((a) => !a.startsWith('--'));
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
if (!DIR || !MUSIC || !OUT) { console.log('usage: node tools/film-cut.mjs <frames-dir> <music.wav> <out.mp4> [--crf=18]'); process.exit(1); }
const BEAT = 14, FPS = 30;
// [the folder of a shot, how many beats it lasts, is it of the world before (drained of colour)]
const CUT = [
  ['v2-ended', 2, false],
  ['v2-billboard', 1, true], ['v2-car', 1, true], ['v2-trolley', 1, true], ['v2-hatch', 1, true], ['v2-scarecrow', 1, true], ['v2-forecast', 1, true], ['v2-news', 1, true], ['v2-sign', 1, true],
  ['v2-fair', 2, false],
  ['v2-wheel', 3, false], ['v2-quad', 3, false], ['v2-climb', 3, false], ['v2-swim', 3, false], ['v2-stairs', 4, false],
  ['v2-name', 6, false],
];
const missing = CUT.filter(([name, beats]) => { const d = path.join(DIR, name); return !fs.existsSync(d) || fs.readdirSync(d).filter((f) => /^f\d{5}\.png$/.test(f)).length < beats * BEAT; });
if (missing.length) { console.log(`not every shot is there (node tools/film.mjs ${DIR} --cut=v2 --only=${missing.map((m) => m[0]).join(',')})`); process.exit(1); }
const input = [], parts = [];
CUT.forEach(([name, beats, before], i) => {
  input.push('-framerate', String(FPS), '-i', path.join(DIR, name, 'f%05d.png'));
  // (the world before: less colour, a little darker, the corners darker still, a grain — the fair, as it is)
  const look = before ? 'eq=saturation=0.5:contrast=1.06:brightness=-0.01,colorbalance=rs=0.04:bs=-0.05,vignette=PI/5,noise=alls=6:allf=t' : 'null';
  parts.push(`[${i}:v]trim=end_frame=${beats * BEAT},setpts=PTS-STARTPTS,${look},format=yuv420p[v${i}]`);
});
const graph = `${parts.join(';')};${CUT.map((_, i) => `[v${i}]`).join('')}concat=n=${CUT.length}:v=1:a=0[v]`;
const total = CUT.reduce((s, c) => s + c[1], 0) * BEAT;
fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });
const run = spawnSync('ffmpeg', ['-v', 'error', '-y', ...input, '-i', MUSIC, '-filter_complex', graph, '-map', '[v]', '-map', `${CUT.length}:a`,
  '-frames:v', String(total), '-r', String(FPS), '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-crf', String(opt.crf || 18), '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', String(total / FPS), '-movflags', '+faststart', OUT], { stdio: 'inherit' });
if (run.status !== 0) { console.log('ffmpeg failed'); process.exit(1); }
console.log(`${OUT}: ${total} pictures, ${(total / FPS).toFixed(2)} s, ${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB`);
