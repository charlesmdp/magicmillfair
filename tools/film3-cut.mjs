// The third film, put together (tools/TRAILER.md, *The blockbuster*): the pictures of each shot (tools/film3.mjs: a
// folder a shot) in the order of the plan (tools/lib/film3-plan.mjs), and the music (tools/film3-music.mjs) under
// them. The result is what the networks ask for: H.264 (High), yuv420p, 30 pictures a second, AAC, the index at the
// front of the file.
// usage: node tools/film3-cut.mjs <frames-dir> <music.wav> <out.mp4> [--opening=plunge|broadside|liftoff|world] [--crf=18]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { FPS, BEAT, planOf } from './lib/film3-plan.mjs';
const args = process.argv.slice(2), [DIR, MUSIC, OUT] = args.filter((a) => !a.startsWith('--'));
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
if (!DIR || !MUSIC || !OUT) { console.log('usage: node tools/film3-cut.mjs <frames-dir> <music.wav> <out.mp4> [--opening=plunge|broadside|liftoff|world] [--crf=18]'); process.exit(1); }
const { CUT, PICTURES } = planOf(opt.opening); // (the music is to be the one of the same opening)
const missing = CUT.filter(([name, beats]) => { const d = path.join(DIR, name); return !fs.existsSync(d) || fs.readdirSync(d).filter((f) => /^f\d{5}\.png$/.test(f)).length < beats * BEAT; });
if (missing.length) { console.log(`not every shot is there (node tools/film3.mjs ${DIR} --only=${missing.map((m) => m[0]).join(',')})`); process.exit(1); }
const input = [], parts = [];
CUT.forEach(([name, beats], i) => {
  input.push('-framerate', String(FPS), '-i', path.join(DIR, name, 'f%05d.png'));
  parts.push(`[${i}:v]trim=end_frame=${beats * BEAT},setpts=PTS-STARTPTS,format=yuv420p[v${i}]`);
});
const graph = `${parts.join(';')};${CUT.map((_, i) => `[v${i}]`).join('')}concat=n=${CUT.length}:v=1:a=0[v]`;
fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });
const run = spawnSync('ffmpeg', ['-v', 'error', '-y', ...input, '-i', MUSIC, '-filter_complex', graph, '-map', '[v]', '-map', `${CUT.length}:a`,
  '-frames:v', String(PICTURES), '-r', String(FPS), '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-crf', String(opt.crf || 18), '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', String(PICTURES / FPS), '-movflags', '+faststart', OUT], { stdio: 'inherit' });
if (run.status !== 0) { console.log('ffmpeg failed'); process.exit(1); }
console.log(`${OUT}: ${PICTURES} pictures, ${(PICTURES / FPS).toFixed(2)} s, ${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB`);
