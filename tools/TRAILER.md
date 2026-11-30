# The next video: a trailer of the world after (planned, not made)

What the owner asked for: something more post-apocalyptic — a quick succession of pictures that shows one lives in the
world after (the shelter, the car with a tree through its roof, the shopping trolley by the water…) — then short clips,
about 1.5 s each, of the robot: in a gondola of the big wheel, on a quad, climbing Mostly Up, swimming, climbing stairs.
At most 20 s, a brisk rhythm, ending on the name of the game. No Spiral of Death (an extra, off by default and never
loaded by tools/film.mjs; the red and white tower seen from the valley is the diving tower — it may stay).

## A cut that fits (about 15 s)
1. Black, white words: "THE WORLD ENDED." (0.8 s) — the music muffled (a low-pass), a Geiger counter ticking.
2. The ruins, 0.4–0.5 s each, the camera close and still or drifting: the billboard "THE FUTURE IS BRIGHT" with its
   hole (relic `billboard`), the car with a tree through its roof (`car`), the trolley by the water (`trolley`), the
   shelter door (`hatch`) or the hidden mound and its periscope (`bunker`), the scarecrow in a hazmat suit
   (`scarecrow`), the weather board "radiation mild" (`forecast`), the newspaper box "EVERYTHING FINE, SAY EXPERTS"
   (`news`), the evacuation sign pointing into the sea (`sign`).
3. Black: "THE FAIR DIDN'T." (0.8 s) — the music comes in full.
4. The robot, 1.5 s each: the big wheel, the quad, Mostly Up, swimming, the stairs.
5. The valley and the name (`valley` in tools/film.mjs: ATOMIC OASIS, a line, the address), 2.5 s.

## Where things are
- The relics: RELICS in src/world/layout/layout.js (some by a path: `by: [path, along, aside]`); their real place is
  worked out in the page (src/world/zones/games/Relics.js, built by GamesZone as `world.games.relics`) — read it there.
- The quad: `player.riding = true` (src/main.js, among the secret words), then hold a key forward (Shift: faster).
- The big wheel: two seats per car, boarded from the platform while the car passes its lowest point
  (src/world/zones/pier/PierZone.js, "riding"; boarding goes through src/player/Interact.js, "Board the wheel").
- Mostly Up is the climb, south of the lane (CLIMB in layout.js); the tower of those who watch it has stairs that wind
  round it (CLIMB.tower) — good for "climbing stairs".
- Swimming: walk into the sea (the player swims by itself).

## How tools/film.mjs works (and what went wrong once)
- The page's clock is installed before the page loads and stopped; each picture moves it on by 1/30 s. `setCam(x, y,
  z, yaw, pitch)` puts the free camera somewhere (it switches to the free camera); `setMode('walk', true)` brings back
  the camera that follows the robot. A key held with Playwright (`page.keyboard.down`) moves the robot as time runs.
- About 4–7 s a picture: a 15 s film takes 40–60 minutes. A command in the background stops after 30 minutes unless it
  is given a longer time limit — render each shot on its own (`--only=`) and put them together with ffmpeg.
- Look at a few pictures of each shot before rendering it all (`--frames=1`): a camera dolly along the beach once went
  straight through the beach huts.
- Music: the game's own (the bar's tune was used: its sound engine can be rendered without ears in an
  OfflineAudioContext, as `npm run test:audio` does). For Twitter: H.264 (High), yuv420p, 30 fps, AAC, `+faststart`;
  1280×720 is fine.
