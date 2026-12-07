// The plan of the third film (tools/TRAILER.md, *The blockbuster*): what tools/film3.mjs films, what
// tools/film3-music.mjs scores and what tools/film3-cut.mjs puts together — one beat grid for the three.
export const FPS = 30;
/** Pictures in a beat: 0.4 s — the music beats 150 times a minute. */
export const BEAT = 12;
/** The cut: [shot, how many beats]. */
export const CUT = [['world', 30], ['crowd', 3], ['wheel', 2], ['race', 3], ['fish', 3], ['fight', 4], ['sail', 3], ['fire', 5], ['stones', 2], ['dance', 3], ['games', 6], ['together', 3], ['free', 2], ['title', 10]];
/** When a word hits the picture: [shot, picture of the shot]. The music fires a shot under each. */
export const WORDS = [['crowd', 0], ['wheel', 0], ['race', 0], ['fish', 0], ['fight', 0], ['sail', 0], ['fire', 0], ['stones', 0], ['dance', 0], ['games', 0], ['games', 24], ['games', 48], ['together', 0], ['free', 0], ['free', 12], ['title', 0]];
/** When a ship fires in the picture: [shot, picture of the shot, which ship (0, 1), how near it sounds (0..1)]. */
export const GUNS = [['world', 306, 0, 0.2], ['world', 322, 1, 0.22], ['world', 338, 0, 0.24], ['world', 352, 1, 0.26], ['fire', 1, 0, 1], ['fire', 13, 1, 0.9], ['fire', 25, 0, 1], ['fire', 37, 1, 0.9], ['fire', 49, 0, 1]];
/** The first picture of a shot, counted from the first of the film. */
export const startOf = (shot) => { let n = 0; for (const [name, beats] of CUT) { if (name === shot) return n * BEAT; n += beats; } return -1; };
/** How many pictures the film has. */
export const PICTURES = CUT.reduce((n, [, beats]) => n + beats * BEAT, 0);
