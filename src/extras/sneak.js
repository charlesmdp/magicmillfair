// Robots Can See You as an extra: plugged into the running game from outside, through what the game exposes
// (plug.js), so that the game without it is exactly the game as it was. Its switch: RELEASE in src/app/config.js
// (off as it is delivered); its board of scores: main.js (LAB_GAMES, LAB_BOARD) and server/scores.js.
import { plug } from './plug.js';
import { Sneak } from '../world/zones/games/sneak/Sneak.js';
import * as rules from '../world/zones/games/sneak/rules.js';

const { SNEAK } = rules;

/** Builds the yard on its shelf in the northern mountains, over the race (the game, once it runs), and lets the player slip through it. Returns the game. */
export function attach(app) {
  const sneak = new Sneak(app.world).build();
  app.world.bakeShadows(); // (the shelf was not cut, nor its yard there, when the shadows of what never moves were drawn)
  return plug(app, sneak, {
    id: 'sneak', rules,
    label: () => `Play ${SNEAK.name}`,
    leave: 'Leave the yard',
    left: 'You left the yard.',
    keys: (touch) => (touch
      ? 'Stick: walk — pushed all the way: run (fast, but robots hear it) · Arrow button: crouch / stand up — slow, silent, hidden behind crates, sandbags and tall grass · Small button: throw a bolt past the nearest robot in the room or in sight — it turns to look where it clanks (2 a room) · Stay out of the cones of light · Pick up the 4 cores, reach the door'
      : 'W A S D (Z Q S D on a French keyboard) or the arrows: run (fast, but robots hear it) · Space: crouch / stand up — slow, silent, hidden behind crates, sandbags and tall grass · Shift: throw a bolt past the nearest robot in the room or in sight — it turns to look where it clanks (2 a room) · Stay out of the cones of light · Pick up the 4 cores, reach the door · E: leave · H: these keys again'),
  });
}
