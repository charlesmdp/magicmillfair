// Wet Paint as an extra: plugged into the running game from outside, through what the game exposes (plug.js), so
// that the game without it is exactly the game as it was. Its switch: RELEASE in src/app/config.js (off as it is
// delivered); its board of scores: main.js (LAB_GAMES, LAB_BOARD) and server/scores.js.
import { plug } from './plug.js';
import { Paint } from '../world/zones/games/paint/Paint.js';
import * as rules from '../world/zones/games/paint/rules.js';

const { PAINT, matchAt } = rules;

/** Ropes the field off on its meadow of `app` (the game, once it runs), with all that stands on it, and plants its arch. Returns it. */
export function attach(app) {
  const paint = new Paint(app.world);
  paint.app = app; // (the sight is the interface's; one aims with the camera of the walk)
  paint.build();
  app.world.bakeShadows(); // (the arch was not there when the shadows of what never moves were drawn)
  return plug(app, paint, {
    id: 'paint', rules, more: true, // (the score is one's hits in a match: the more the better)
    // (a match every three minutes, two teams then three: whoever comes walks into the one that is on)
    label: (game) => {
      const m = matchAt(game.clock() / 1000), there = game.crowd?.of().length || 0, with_ = there ? ` — ${there} there now` : '';
      return m.playing && m.left > PAINT.short ? `Play ${PAINT.name} — paintball, ${m.teams === 2 ? 'two teams' : 'three teams'}: a match is on, ${Math.ceil(m.left)} s left${with_}`
        : `Play ${PAINT.name} — paintball, ${((m.n + 1) % 2) ? 'three teams' : 'two teams'}: the next match begins in ${Math.max(1, Math.ceil(PAINT.round - m.t))} s${with_}`;
    },
    leave: 'Leave the field', left: 'Field left.',
    quietKeys: false,
    keys: (touch) => (touch
      ? 'Paintball: a match every three minutes — two teams, then three; bots make up a team of three, and fight each other · stick: run · a finger dragged: look, and aim — the sight is where the ball goes · the arrow: fire · twelve balls, then you reload · cover stops balls; the low pieces — a bush, a quad, tyres — only the low ones · painted, you are out for four seconds and come back at your flag · before a match, stand by another flag to play for it · the score: those you painted in a match'
      : 'Paintball: a match every three minutes — two teams, then three; bots make up a team of three · W A S D or the arrows: run · the mouse: look, and aim — the sight is where the ball goes (it is held while you play: Esc frees it, a double click holds it again) · a click (held: again and again) or Space: fire · twelve balls, then you reload (R: before that) · cover stops balls; the low pieces — a bush, a quad, tyres — only the low ones · painted, you are out for four seconds and come back at your flag · before a match, stand by another flag to play for it · the score: those you painted in a match · E: leave · H: these keys again'),
  });
}
