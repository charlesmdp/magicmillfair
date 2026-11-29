// Still Humming's score (§13 of its spec) — pure: the session tells it, the checks read it (src/main.js writes it on
// the board the same way, by itself, so that nothing of the cave is fetched while its switch is off; the back office
// too, public/admin/admin.js). What is scored is how much was found, then the time it took: the
// time spent below (summed over visits, counted only while the cave is open) at the moment of the last find — so
// whoever stays on to look around loses nothing. The higher the better:
//   score = found × 1 000 000 + (999 999 − min(999 999, seconds at the last find))
// 87 found, the last at 2 h 14 min 05 s → 87 991 954, written "87 of 100 · 2:14:05".

/** The score of `found` things, the last found at `secs` seconds below. */
export const scoreOf = (found, secs) => found * 1_000_000 + (999_999 - Math.min(999_999, Math.max(0, Math.floor(secs))));
/** A score read back: { found, secs }. */
export const readScore = (score) => ({ found: Math.floor(score / 1_000_000), secs: 999_999 - (score % 1_000_000) });
/** Seconds as h:mm:ss. */
export const hms = (secs) => `${Math.floor(secs / 3600)}:${String(Math.floor(secs / 60) % 60).padStart(2, '0')}:${String(Math.floor(secs % 60)).padStart(2, '0')}`;
/** A score as the board writes it: "87 of 100 · 2:14:05". */
export const formatScore = (score) => { const { found, secs } = readScore(score); return `${found} of 100 · ${hms(secs)}`; };
