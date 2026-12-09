// The plan of the third film (tools/TRAILER.md, *The blockbuster*): what tools/film3.mjs films, what
// tools/film3-music.mjs scores and what tools/film3-cut.mjs puts together — one beat grid for the three.
export const FPS = 30;
/** Pictures in a beat: 0.4 s — the music beats 150 times a minute. */
export const BEAT = 12;
/**
 * How the film opens: [shot, how many beats]. The owner, of the one opening it had — twelve seconds of a slow
 * spiral away from a robot —: "the beginning does not catch the eye enough: give me three different beginnings",
 * "the intro should take five seconds less and hit harder". So three openings of seventeen beats (6.8 s), a film
 * each: `plunge` (from the sky, down onto a robot), `broadside` (a galleon fires at the lens, which is thrown back
 * until the whole world is in the picture), `liftoff` (a robot somersaults over the lens, which takes off like a
 * rocket). `world` is the long one of before, kept: the film it opens is five seconds longer.
 */
export const OPENINGS = { plunge: 17, broadside: 17, liftoff: 17, world: 30 };
/** What follows, whatever the opening: [shot, how many beats]. (The two shots of the ships took eight beats: "the ships should take one second less".) */
export const BODY = [['crowd', 3], ['wheel', 2], ['race', 3], ['fish', 3], ['fight', 4], ['sail', 2], ['fire', 3], ['climb', 2], ['dance', 3], ['games', 6], ['together', 3], ['free', 2], ['title', 10]];
/** When a word hits the picture: [shot, picture of the shot]. The music fires a shot under each. */
const WORDS = [['plunge', 0], ['broadside', 168], ['liftoff', 168], ['crowd', 0], ['wheel', 0], ['race', 0], ['fish', 0], ['fight', 0], ['sail', 0], ['fire', 0], ['climb', 0], ['dance', 0], ['games', 0], ['games', 24], ['games', 48], ['together', 0], ['free', 0], ['free', 12], ['title', 0]];
/** When a ship fires in the picture: [shot, picture of the shot, which ship (0, 1), how near it sounds (0..1)]. */
export const GUNS = [
  ['world', 306, 0, 0.2], ['world', 322, 1, 0.22], ['world', 338, 0, 0.24], ['world', 352, 1, 0.26],
  ['broadside', 2, 0, 1], ['broadside', 14, 1, 0.95], ['broadside', 26, 0, 0.85], ['broadside', 38, 1, 0.75], ['broadside', 50, 0, 0.65], ['broadside', 64, 1, 0.55], ['broadside', 80, 0, 0.45], ['broadside', 98, 1, 0.38], ['broadside', 118, 0, 0.3], ['broadside', 140, 1, 0.24],
  ['plunge', 22, 0, 0.2], ['plunge', 40, 1, 0.22], ['liftoff', 120, 0, 0.2], ['liftoff', 138, 1, 0.22],
  ['fire', 1, 0, 1], ['fire', 13, 1, 0.9], ['fire', 25, 0, 1],
];
/** Every shot the tools know, an opening or not: [shot, how many beats]. */
export const SHOTS = [...Object.entries(OPENINGS), ...BODY];

/**
 * The plan of the film that opens with `opening`: { opening, CUT ([shot, beats], in order), WORDS, GUNS (those of
 * its shots), PICTURES (how many it has), startOf(shot) (the first picture of a shot, counted from the first of
 * the film) }.
 */
export function planOf(opening = 'plunge') {
  if (!OPENINGS[opening]) throw new Error(`no such opening: ${opening} (${Object.keys(OPENINGS).join(', ')})`);
  const CUT = [[opening, OPENINGS[opening]], ...BODY], has = (name) => CUT.some(([shot]) => shot === name);
  const startOf = (shot) => { let n = 0; for (const [name, beats] of CUT) { if (name === shot) return n * BEAT; n += beats; } return -1; };
  return { opening, CUT, WORDS: WORDS.filter(([shot]) => has(shot)), GUNS: GUNS.filter(([shot]) => has(shot)), PICTURES: CUT.reduce((n, [, beats]) => n + beats * BEAT, 0), startOf };
}
