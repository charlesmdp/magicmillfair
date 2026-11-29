// Still Humming: the cave under the oasis, as text — its 28 rooms, and every word they say. Nothing here draws
// or moves: rules.js reads the rooms (and Node with it, for the checks), draw.js and Under.js read the words.
//
// A room is one screen: 32 × 18 tiles of 8 px (256 × 144 px), never scrolled. The cave is one grid of 6 × 6 room
// cells; a cell without a room is solid rock. The first line of each room is machine-readable:
// `id | name | cell col,row | dark c0,r0,c1,r1` (the dark zone, inclusive, when it has one); then its 18 rows,
// top to bottom, 32 characters each, one per tile:
//
//   solid      # rock, wall (the region's style) · = slab, shelf, girder · I riveted iron (one hangs under it with
//              the magnets) · * soft soil (a vine grows from the tile above it) · x rubble (solid until dug) ·
//              h hatch, shutter, vault door (solid until cranked) · D photocell door (solid until the lamp comes
//              near) · L the lift's platform at its top stop · v a warm grating (an updraft above it, up to the
//              first solid) · s a steam jet (on the clock) · S a steam wall (until its valve)
//   not solid  . air · - a plank (a one-way floor) · H ladder (its top tile is a plank) · ~ water · a acid ·
//              ^ shards: glass, live coils, the live rail · | the lift's track (air) · w a wheel for the crank
//              (decor; ↑ by it) · c the crusher's head at rest
//   things     t b g p tin, bulb, cog, page · T B G P the same, lying in water · 1…8 the eight abilities ·
//              ? something buried (the counter) · ! a sign · C an express cage (after the end) · E the main switch
//
// The buried things are, by room: A1 a cog, A2 a tin, B1 a page (no. 5), B3 the tin opener, C3 a cog, D2 a bulb,
// E1 a tin (BURIED below). In A1 the robot comes down the ladder of column 15 (in its brick chimney, so nothing can
// be jumped to from it) and stands at column 15 on row 15. Its world: everything shown is in English.

/** The 28 rooms, in the order of the wire (A1 A2 A3 A4 B1 … G4). */
export const ROOM_TEXT = `
A1 | The Lift Foot | cell 3,0
###############H################
###############H################
###############H################
#.............#H#..............#
#.............#H#..............#
#.b...........#H#..............#
#===..........#H#..............#
#.............#H#..............#
..............#H#...............
..............#H#...............
..............#H#...............
######........#H#.........######
######........#H#.........######
######.........H..........######
######...?.C...H..!..p..t.######
####################H###########
####################H###########
####################H###########

A2 | The Wishing Well | cell 3,1
####################H###########
#...................H..........#
#...................H..........#
#...................H..........#
#...................H..........#
#...................H........g.#
#...................H..........#
#.b.................H..........#
#####...............H..........#
#####...............H..........#
#####...............H..........#
....................H.........h.
....................H.........h.
........?..!........H.......w.h.
#############~~~~###############
#############~~~~~~#############
#############~~~~~P#############
################################

A3 | The Roots | cell 2,1 | dark 1,15,4,16
################################
#######.......##################
#######.......##################
#######.g.....##################
##########.#####################
#..............................#
#..............................#
#..............................#
#..............................#
...............................#
...............................#
................b...............
#####..........===..............
#####...........................
#####......................#####
#..........................#####
#p...........t.............#####
##########*############...######

A4 | The Sinkhole | cell 2,2
#######################...######
#..............................#
#..............................#
#....................=======...#
#..............................#
#..............................#
........t......................#
............................####
............................####
###.............===............#
###............................#
###......................###...#
###......................###....
###.............................
###...........p.....1...........
###aaaaaaaaaa###################
###aaaaaaaaaa###################
################################

B1 | The Bolted Door | cell 2,0
################################
################################
################################
################################
#...............b..............#
#..............................#
#..............................#
#..............................#
................................
................................
...?...p........!.........t.....
#############s######s###########
################################
################################
################################
################################
################################
################################

B2 | The Bunk Room | cell 1,0
################################
#..............................#
#.........3....................#
#........====..................#
#..............................#
#..............................#
#..............................#
#............g.................#
#........------.................
#...............................
#...........p.......######......
#........------.....D....#######
#...................D....#######
#..p................D..t.#######
####H###########################
####H###########################
####H###########################
####H###########################

B3 | The Canteen | cell 1,1
####H###########################
####H#######.....###############
####H#######.b...###############
####H#######.....###############
####H#########.#################
#...H..........................#
#...H..........................#
#...H..........................#
#...H..........................#
#...H...........................
#...H...t..........p............
....H..----......----...........
....H......................#####
....H.............?......g.#####
##############*#######h#########
######################H#########
######################H#########
######################H#########

B4 | The Generator Room | cell 0,1 | dark 1,3,24,16
################################
################################
################################
#...........t..................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#.......IIIIIIIIIIIIIIIII......#
#...............b..............#
#...............................
#...............................
#.....g....................p....
####H####^^^^^^^^^^^^^^#########
####H###########################
####H###########################
####H###########################

C1 | The Ticket Hall | cell 4,0
################################
################################
########IIIIIIIIIIIIIIIII#######
#.......g.......................
#...............................
#...............................
#................b........######
#..............######.....######
...............D....#.....######
...............D....#.....######
..........g....D..p.#..p..######
#####H##########################
#####H##########################
#####H##########################
#####H##########################
#####H##########################
#####H##########################
#####H##########################

C2 | Lost Property | cell 5,0
################################
###########....................#
###########..................b.#
............................===#
...............................#
...............................#
#########H#....................#
#........H.....................#
#........H.....................#
#........H.....................#
#........H.....................#
#........H.....................#
#........H.....................#
#........H.....................#
#........H.....................#
#..p.t...H..........2..........#
##########################vv####
################################

C3 | The Platform | cell 4,1
#####H##########################
#####H##########################
#####H##########################
#....H.........................#
#....H.........................#
#....H.........................#
#....H......b..................#
#....H.........................#
#....H.........................#
#....H.........................#
#....H.........................#
.....H.........................#
.....H.........................#
...?.H..!..w....................
############LLL#####............
############|||#####.^^^^^^..t..
############|||#################
############|||#################

C4 | The 4:12 | cell 5,1
################################
#############......#############
#############p.....#############
#............##..##..........###
#............................###
#............................###
#............................###
#............................###
#............................###
#............................###
#............................###
#.===========.....IIIIIIIII..###
#.#.......................#..###
..#p.b...................g#..###
..###########.....##^^^^^##..x.#
..###########.....#########..xt#
###############vv###############
################################

C5 | The Service Shaft | cell 4,2
############|||#################
############|||#################
############|||#################
############|||#################
############|||#################
############|||....#############
############|||....#############
############|||..p.#############
############|||#################
############|||#################
############|||#################
############|||#################
############|||....#############
############|||....#############
############|||.w..#############
#################H##############
#################H##############
#################H##############

D1 | The Glow Grotto | cell 0,2 | dark 1,1,30,16
####H###########################
#...H..........................#
#...H.................g........#
#...H...............====.......#
#...H..........................#
#.t.H..........................#
#.######.......................#
#..............................#
#..............................#
#..........p....................
#........=====..................
#...............................
#........................#######
#........................#######
#.............=====*.....#######
#........................#######
#........................#######
######################...#######

D2 | The Steam Vents | cell 1,2
######################H#########
#.....................H........#
#.....................H........#
#.....................H........#
#.....................H........#
#.....................H........#
#.....................H.........
#.....................H.........
#.....................H.........
......................H..#######
......................H..#######
......................H..#######
#####.................H........#
#####.........?...w...H......p.#
########H###s###s###s####S######
########H#######################
########H#######################
########H#######################

D3 | The Falls | cell 0,3
######################...#######
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..........................b...#
#.........................===..#
#..............................#
#...............................
#.g.............................
#.!.............................
#####~~~~~~#####################
#####G~~~~~#####################
######~~~~######################

D4 | The Pump House | cell 1,3
########H#######################
#.......H......................#
#.......H.......c..............#
#.......H......................#
#.......H......................#
#.......H......................#
#.......H......................#
#.......H......................#
#.......H......................#
#.......H......................#
#.......H......................#
#.......H......................#
........H......................#
........H......................#
........H...!...........t..4.p.#
################################
################################
################################

E1 | The Lab Landing | cell 4,3
#################H##############
#################H##############
#################H##############
#................H.............#
#................H.............#
#................H.............#
#................H.............#
#................H.............#
#................H.............#
#................H.............#
#.........b......H.............#
#.......-----....H..............
#................H..............
#..p.............H...........?..
#####H################~~~~~~####
#####H################~~~~~~####
#####H################~~G~~~####
#####H##########################

E2 | The Magnet Lab | cell 5,3
################################
################################
################################
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............t...............#
.........IIIIIIIIIIIIIIIII.....#
.................b.............#
....5.p........................#
##########aaaaaaaaaaaaaaa##H####
###########################H####
###########################H####
###########################H####

E3 | The Suit Locker | cell 4,4
#####H##########################
#####H##########################
#####H##########################
#....H.........................#
#....H.........................#
#.t..H.........................#
#....H.....................b...#
#....H....................===..#
#....H.........................#
#....H..........................
#....H..........................
#....H......g.......6.p.........
################################
################################
################################
################################
################################
################################

E4 | The Flooded Wing | cell 5,4
###########################H####
###########################H####
###########################H####
###########################H####
###########################H####
###########################H####
###########################H####
###########################H####
###IIIIIIIIIIIIIIIIIIIIIIIIH####
..............b............H...#
...........................H...#
...........................H...#
###~~~~~~~~~~~~~~~~~~~~~~~~~~~~#
###~~~~~~~~~~~~~~~~~~~~~~~~~~~~#
###~~~~~~~~~~~~~~~~~~~~~~~~~~~P#
###~~~~~~~~~~~~~~~~~~~~~~~~~~~~#
###~~~~~~~~~~~G~~~~~~~~~~~~~~~~#
################################

F1 | The Sunken Way | cell 0,4
######~~~~######################
######~~~~##...................#
######~~~~##...................#
######~~~~##...................#
######~~~~##...................#
######~~~~##...................#
######~~~~##....................
######~~~~##....................
######~~~~##..............g.....
######~~~~########~~~~##########
######~~~~########~~~~##########
######~~~~########~~~~##########
######~~~~~~~~~~~~~~~~##########
######~~~~~~P~~~~~~~~~##########
######~~~~~~~~~~~~~~~~##########
################################
################################
################################

F2 | The Vault Door | cell 1,4
################################
################################
################################
#..............................#
#..............................#
#..............................#
...............................#
...............................#
....g........w......!...b......#
###############hh###############
###############H.###############
###############H.###############
###############H.###############
###############H.###############
###############H.###############
###############H.###############
###############H.###############
###############H.###############

F3 | The Seed Hall | cell 1,5 | dark 1,9,8,14
###############H.###############
###############H.###############
#..............H...............#
#..............H...............#
#..............H...............#
#..............H............p..#
#..............H...............#
#...b..........H...............#
#########......H...............#
#..............H...............#
#..............H...............#
#..............H...............#
#..............H...............#
#..............H...............#
#..p...........H......7....t...#
################################
################################
################################

G1 | The Root Shaft | cell 3,2
################################
#######...................######
#######..............8.p..######
#######...........=======.######
#######...................######
#######...................######
#######...................######
#######...................######
#######...................######
#######...t...............######
#######..===..............######
#######...................######
..........................######
..........................######
............g.............######
#################*####xx########
######################..########
######################..########

G2 | The Long Drop | cell 3,3 | dark 1,9,30,16
######################..########
#..............................#
#..............................#
#..............................#
#.......b......................#
#..............................#
#..............................#
#........................!.....#
#...................==*===.....#
#..............................#
#..............................#
#...........................p..#
#.........................====.#
#..............................#
#.g............................#
####..aaaaaaaaaaaaa#############
####..aaaaaaaaaaaaa#############
####..##########################

G3 | The Drowned Hall | cell 3,4
####..##########################
#.........####....##############
#.........####....IIIIIIIIIIIII#
#.........####.................#
#.p.......####..........b......#
####*#....####.................#
######~~~~####~~~~##^^^^^^^^^..#
######~~~~####~~~~###########..#
######~~~~####~~~~###########..#
######~~~~####~~~~###########..#
######~~~~####~~~~###########..#
######~~~~####~~~~###########..#
######~~~~####~~~~###########..#
######~~~~~~~~~~~~###########..#
######~~~~~T~~~~~~###########..#
######~~~~~~~~~~~~###########..#
#############################..#
#############################..#

G4 | The Friendly Atom | cell 3,5
#############################..#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..C...t.......E.........p.....#
################################
################################
################################
`;

/** What is buried where (the `?` of each room): its kind. */
export const BURIED = { A1: 'g', A2: 't', B1: 'p', B3: 'o', C3: 'g', D2: 'b', E1: 't' }; // (o: the tin opener)

/** The title, and the line under it everywhere. */
export const TITLE = 'Still Humming', LINE = 'the cave under the oasis';

/** The seven regions: the card put across the top the first time one enters (3 s). */
export const REGIONS = {
  A: { name: 'THE WAY DOWN', sub: 'under the valley path' },
  B: { name: 'SHELTER No. 4', sub: 'under the Iris Pond' },
  C: { name: 'PIER ROAD', sub: 'the last station of the Coast Line' },
  D: { name: 'THE GLOW GROTTO', sub: 'where the oasis drinks' },
  E: { name: 'THE FLOODED LABORATORY', sub: 'Project Lifeboat' },
  F: { name: 'THE LONG LARDER', sub: 'the seed vault' },
  G: { name: 'THE HUM', sub: 'what still hums' },
};

/**
 * The eight abilities, by their digit in the maps (1…8; bit n−1 of the gear). Shown the first time one is found:
 * its name, its card, and a line of how-to (`how`, with the keys of a keyboard; `tap`, with the buttons of a phone).
 */
export const ABILITIES = [
  null,
  { id: 'springs', name: 'SPRING LEGS', card: 'Two springs from the Hopping Cars, the ride the ground swallowed in the fair\'s first year. They have waited to hop ever since.', how: 'Hold Space: a jump of five tiles. Tap it: a hop.', tap: 'Hold JUMP: a jump of five tiles. Tap it: a hop.' },
  { id: 'umbrella', name: 'UMBRELLA', card: 'Umbrella, black, silver handle. Left on the 4:12. Never claimed. It has been looking forward to some weather.', how: 'Hold Space while falling: it opens, and you glide. Over a warm grating, it lifts you.', tap: 'Hold JUMP while falling: it opens, and you glide. Over a warm grating, it lifts you.' },
  { id: 'lamp', name: 'HEAD LAMP', card: 'Mo\'s head lamp, left on the top bunk for whoever came next. Its battery is the kind that outlives everybody.', how: 'Dark galleries are yours now, and photocell doors open as you come near.', tap: 'Dark galleries are yours now, and photocell doors open as you come near.' },
  { id: 'crank', name: 'CRANK', card: 'The crank of Pump 2. Every machine of before has a hole for one, just in case. Just in case is now.', how: '↑ by a hatch, a wheel or the lift: crank it.', tap: '▲ by a hatch, a wheel or the lift: crank it.' },
  { id: 'magnets', name: 'MAGNET HANDS', card: 'Grips for the robots who were to paint the big wheel. They still hold on to anything iron, out of habit.', how: 'Jump up into riveted iron: you hang on. ← → along it, ↓ to let go.', tap: 'Jump up into riveted iron: you hang on. ◀ ▶ along it, ▼ to let go.' },
  { id: 'casing', name: 'SEALED CASING', card: 'MODEL W: a rubber casing for robots who wanted to swim. It fits. It squeaks a little.', how: 'Water is safe now. ↑ ↓ to swim, Space for a stroke.', tap: 'Water is safe now. ▲ ▼ to swim, JUMP for a stroke.' },
  { id: 'seeds', name: 'BEAN SEEDS', card: 'A twist of climbing beans from the Long Larder: one jar of everything that grows, kept cold for afterwards. This is afterwards.', how: '↑ by soft soil: a vine grows to the roof. Climb it.', tap: '▲ by soft soil: a vine grows to the roof. Climb it.' },
  { id: 'geiger', name: 'GEIGER COUNTER', card: 'It ticks politely, like its cousin on the post up top. Down here it ticks for what is hidden.', how: 'It ticks near what is buried. Where it buzzes, ↑ to dig.', tap: 'It ticks near what is buried. Where it buzzes, ▲ to dig.' },
];

/** What a gate says, over the robot's head, when one is turned back by it (2.5 s, once per gate and visit). */
export const GATE_LINES = {
  dark: 'Too dark to go on. I\'d need a light.',
  water: 'Water and robots do not mix. Not without a raincoat.',
  iron: 'Riveted iron. If only I could stick to it.',
  crank: 'A socket for a crank. Every machine of before has one.',
  soil: 'Soft soil. Something could grow here.',
  hollow: 'It sounds hollow.',
  high: 'Too high for these legs.',
  far: 'Too far to jump. Something to float on, perhaps.',
};

/** The signs (`!`, read with ↑, not counted), by room — each room has one at the most. */
export const SIGNS = {
  A1: 'SERVICE LIFT No. 3 · Out of order below the top: ladder provided. Mind the step. The step is the whole cave.',
  A2: 'WISHING WELL. One coin, one wish. Wishes are not guaranteed, but they are kept.',
  B1: 'SHELTER No. 4 — DECONTAMINATION. Walk briskly. Smile if you can.',
  C3: 'PIER ROAD · NEXT TRAIN: 4 MIN. (It has said so for forty years. The clock says 4:17.)',
  D3: 'THE FALLS. The oasis drinks from here. Please do not drink the oasis.',
  D4: 'PUMP 2 — KEEPS THE OASIS GREEN — DO NOT TOUCH. The power comes from further down. Nobody goes further down.',
  F2: 'THE LONG LARDER — one of everything that grows, kept cold, for afterwards. Keep closed. Keep cool. Keep calm.',
  G2: 'SURVEY LINE ENDS HERE. Rope: 40 m. Hole: more.',
};
/** Decor that speaks when one stands by it (↑): its card's name and its line — where it stands, rules.js's SPEAKERS_AT. */
export const SPEAKERS = {
  vending: { room: 'C1', name: 'A VENDING MACHINE', text: 'It hums. It wants exact change. Nobody has had exact change for forty years.' },
  news: { room: 'C1', name: 'THE NEWS STAND', text: 'EVERYTHING FINE, SAY EXPERTS' },
  switch: { room: 'G4', name: 'THE MAIN SWITCH', text: 'THE FAIR — MAIN SUPPLY · ON / OFF. The OFF has been painted over with a daisy.' },
};

/**
 * The thirty pages of the world before, in the order of the rooms and of reading (the `p`, `P` and the buried `?`
 * of B1): where each lies, its kind (in small capitals on its card) and its line. ⚑ Two of them (E1, E2) make new
 * canon: the fair's robots were made down here.
 */
export const PAGES = [
  { at: 'A1', c: 21, r: 14, kind: 'SERVICE LIFT No. 3 — LOGBOOK', line: 'Last trip down: the last afternoon, 4:12. Passengers: one (Mo). Purpose of the visit: "the humming". Back up: —' },
  { at: 'A2', c: 18, r: 16, kind: 'A JAR ON A STRING, IN THE WELL', line: '"I wish the water would never stop." It never has. Somebody down here takes wishes seriously.' },
  { at: 'A3', c: 1, r: 16, kind: 'SCRATCHED AMONG THE ROOTS', line: '"The palms drink from somewhere down here. Nobody has ever come down to say thank you."' },
  { at: 'A4', c: 14, r: 14, kind: 'LOGBOOK OF THE FAIR, YEAR ONE', line: '"Lost one ride — the Hopping Cars — to a hole in the ground. Nobody hurt. The hole looked pleased."' },
  { at: 'B1', c: 3, r: 10, kind: 'SHELTER RULE 7', line: 'No running, no shouting, no hope before the all-clear. Under it, in pencil: "The all-clear never came. We went up anyway."' },
  { at: 'B1', c: 7, r: 10, kind: 'A NOTE ON THE INSIDE OF THE BOLTED DOOR', line: '"Gone down to see about the humming. Back in 5 minutes. — Mo"' },
  { at: 'B2', c: 12, r: 10, kind: 'BUNK 7', line: 'A list of everything to do once outside. The last line, "build a fair", is ticked.' },
  { at: 'B2', c: 3, r: 13, kind: 'THE ROTA', line: 'BUNKS: 40. SHIFTS: 3. SNORING: TOLERATED. At the bottom, in pencil: "Whoever is humming, please stop." Under it, in another hand: "It isn\'t us."' },
  { at: 'B3', c: 19, r: 10, kind: 'FOR THE SHELTER', line: 'Peaches, 500 tins; tin opener, 1. Only the first line is ticked.' },
  { at: 'B4', c: 27, r: 13, kind: 'PEDAL FOR LIGHT', line: 'Ten minutes of pedalling, one hour of light. We are the fittest people who ever lived, and the most bored.' },
  { at: 'C1', c: 18, r: 10, kind: 'TIMETABLE', line: 'The 4:12 to the City is delayed. Reason for the delay: the City. The Coast Line apologises for any inconvenience.' },
  { at: 'C1', c: 23, r: 10, kind: 'A POSTER', line: 'THE GRAND PIER! Ten booths, one wheel, and the sea for nothing. Under it, in pencil: "still true".' },
  { at: 'C2', c: 3, r: 15, kind: 'LOST PROPERTY LEDGER', line: 'Umbrellas: 3,418. Gloves, left: 2,207. Gloves, right: 2,206. One right glove was claimed. We think about it often.' },
  { at: 'C4', c: 13, r: 2, kind: 'A TICKET', line: 'SINGLE, ZONE 1 TO ZONE 6, punched once. Zone 6 is under the sea now. The ticket is still valid.' },
  { at: 'C4', c: 3, r: 13, kind: 'THE DRIVER\'S LOG', line: '"4:12 to the City: held at the platform. Reason: no City. Awaiting instructions."' },
  { at: 'C5', c: 17, r: 7, kind: 'LIFT INSPECTION CERTIFICATE', line: 'Next inspection due: forty years ago. The lift has decided to go on working out of politeness.' },
  { at: 'D1', c: 11, r: 9, kind: 'A DRAWING OF MUSHROOMS', line: 'Each one labelled: edible, edible, glows, edible (glows), do NOT, sings?' },
  { at: 'D2', c: 29, r: 13, kind: 'PUMP LOG', line: '"Steam off for the summer, on for the winter. There are no seasons any more. Left it on, to be safe."' },
  { at: 'D4', c: 29, r: 14, kind: 'MO\'S NOTE', line: '"Shift 3,000. The lights of the pier came on by themselves again tonight. They do it every night. I still clap. — Mo"' },
  { at: 'E1', c: 3, r: 13, kind: 'A PLAQUE', line: 'PROJECT LIFEBOAT — Robot No. 1: one mind, one body, one hat. The hat was not in the plan. Everybody insisted.' },
  { at: 'E2', c: 6, r: 13, kind: 'THE WORKS LEDGER', line: 'Robots made: 4,112. Went out to look for somewhere else: 4,112. Came back: 4,112. There is no somewhere else.' },
  { at: 'E3', c: 22, r: 11, kind: 'A TAG ON AN EMPTY HOOK', line: 'MODEL W (waterproof), for those who wanted to swim. Most of them wanted to swim.' },
  { at: 'E4', c: 30, r: 14, kind: 'A SODDEN PAGE OF THE LAB DIARY', line: '"The sea came in on a Thursday. The fish seemed pleased. We moved upstairs."' },
  { at: 'F1', c: 12, r: 13, kind: 'A WATERPROOF NOTEBOOK', line: '"Day 1 of the flood: the seeds are safe. Day 2: the seeds are safe. Day 3: we are not, but the seeds are safe."' },
  { at: 'F3', c: 28, r: 5, kind: 'A LABEL', line: 'SUNFLOWER (ONE HEAD). Jar No. 4,113: opened. The label is wrong now.' },
  { at: 'F3', c: 3, r: 14, kind: 'INDEX CARD', line: 'Climbing bean. Hardy, fast, grows on anything at any hour. Do not plant indoors. (Somebody did.)' },
  { at: 'G1', c: 23, r: 2, kind: 'SURVEY NOTE', line: '"Something at the bottom hums. It is not on the map. It is not on any map. It is, however, in tune."' },
  { at: 'G2', c: 28, r: 11, kind: 'THE SURVEY\'S LAST LINE', line: '"Lowered the counter on a rope. It ticked, then it purred. Going down to see. Back for tea."' },
  { at: 'G3', c: 2, r: 4, kind: 'MO\'S NOTE', line: '"Shift 9,999. The Atom hums a little lower every year. So do I. We get on. — Mo"' },
  { at: 'G4', c: 25, r: 14, kind: 'A CARD', line: 'VISITORS TO THE FRIENDLY ATOM are asked not to tap on the glass. It is shy.' },
];

/** What a tin, a bulb, a cog says at the bottom of the picture (2 s): each takes the next line of its list, in turn. */
export const TINS = [
  'PEACHES. In syrup.',
  'PEACHES (halves). The other halves are in another tin, somewhere.',
  'PEACHES. Best before: the end of the world. (It was.)',
  'PEACHES. Serving suggestion: with a tin opener.',
  'PEACHES. Now with more peach.',
  'PEACHES. Packed by hand, in a hurry.',
  'PEACHES. Shelter ration No. 4,217.',
  'PEACHES (slices). Somebody has written "again?" on the lid.',
  'PEACHES. A robot cannot eat them. It is the thought that counts.',
  'PEACHES. Still heavy, still sealed, still peaches.',
  'PEACHES. Gold medal at the fair, the year before the last one.',
  'PEACHES. The label has been read so often it has gone soft.',
];
export const BULBS = [
  'A bulb for the pier: forty watts of fair.',
  'A red one. The wheel is short of reds.',
  'A bulb that still works. Probably. Bulbs are optimists.',
  'A big one, for the sign over the arcade.',
  'A spare for the string over the wheel.',
  '"LONG LIFE", says the box. It was right.',
  'A green bulb. Green is for "go", or for acid.',
  'The bulb that lit the station clock at 4:17.',
  'A tiny one, for a birthday cake nobody baked.',
  'A bulb with its filament bent into a heart. Somebody was bored.',
];
export const COGS = [
  'A cog from a clock that stopped at 4:17.',
  'A cog from a turnstile. It still wants a ticket.',
  'Twelve teeth, all there. A proud cog.',
  'A cog with one tooth missing. It still counts.',
  'A cog from the big wheel. The wheel has managed without.',
  'A cog from a music box. It hums when you turn it.',
  'A tiny cog, for a robot\'s knee.',
  'A cog from the mill. How did it get down here?',
  'A cog from a vending machine. It wanted exact change too.',
  'Perfectly round. Somebody\'s pride and joy.',
];
export const OPENER = 'THE TIN OPENER. The only one Shelter No. 4 ever had, bricked into the canteen floor by mistake when the shelter was built. Five hundred tins of peaches have waited forty years for this.';
/** A set completed: said once, and shown on the count page. */
export const SETS = {
  tins: 'Peaches for everybody, at last.',
  bulbs: 'Twenty bulbs: the string over the big wheel is whole again.',
  cogs: 'Twenty cogs: enough to build a small friend.',
  pages: 'You have read everything the world before left lying about.',
  all: 'Everything. Mo would clap.',
};

/** The other words of the cave. */
export const WORDS = {
  arrive: 'SERVICE LIFT No. 3. The cage stops with a clank, well short of the bottom. A ladder goes on down. Somewhere far below, something hums.',
  down: 'Take the lift down',
  back: 'Back down the lift',
  leave: 'Back up the lift',
  left: 'Back in the oasis. The cave keeps your place.',
  lost: 'Your notes of the cave could not be read: it starts again.',
  sideways: 'Turn your phone sideways for a bigger cave.',
  marquee: 'SOMETHING STILL HUMS DOWN THERE',
  short: 'Short circuit!', // (water, without the casing: §9)
  openerKind: 'THE TIN OPENER',
  // the end (§12)
  heart: 'You haven\'t the heart. Nobody ever had.',
  mo: 'If you have come this far, you have found the switch. I couldn\'t do it either. Gone up to see the lights; it must look lovely by now. Back in 5 minutes. — Mo',
  still: 'THE FAIR IS STILL ON.',
  ask: 'Switch the fair off?',
  heartLines: ['YOU HAVEN\'T THE HEART.', 'NOBODY EVER HAD.'], // (in the middle of the picture: the words of `heart`, in its letters)
  moKind: 'MO\'S LAST NOTE',
  endKind: 'STILL HUMMING',
  /** The end's card (§12): what was found, in how long, with how many slips. */
  endCard: (found, secs, slips) => `You found ${found} of 100 things, in ${secs >= 3600 ? `${Math.floor(secs / 3600)} h ${Math.floor(secs / 60) % 60} min` : `${Math.max(1, Math.floor(secs / 60))} min`}, with ${slips} slip${slips === 1 ? '' : 's'}. Mo's chair is empty. The kettle sits on the Atom: it has been warm for forty years.`,
  backDown: 'Back down', upLift: 'Up the lift',
};

// ------------------------------------------------------------------------- what the screens write, laid out to fit
// The pictures of the cave are 256 px wide (one's own, the watching view, the big screen by the lift), written in
// 5 × 7 letters, 6 px a letter (draw.js writes them). A name is 16 letters at the most (the game's own limit): every
// line below fits with such a name — tools/under-test.mjs holds them to it.
/** How wide a line is, in px, at a scale. */
export const lineWidth = (s, k = 1) => Math.max(0, [...String(s)].length * 6 - 1) * k;
/** The line, cut with "…" where it would pass `px`. */
export const fitLine = (s, px) => { const c = [...String(s)]; if (lineWidth(s) <= px) return String(s); return `${c.slice(0, Math.max(0, Math.floor((px + 1) / 6) - 1)).join('').trimEnd()}…`; };
/** Cuts a text into lines of at most `n` letters, at spaces. */
export function wrap(s, n) {
  const out = [];
  let line = '';
  for (const word of String(s).split(/\s+/)) {
    if (!word) continue;
    if (line && line.length + 1 + word.length > n) { out.push(line); line = word; } else line = line ? `${line} ${word}` : word;
    while (line.length > n) { out.push(line.slice(0, n)); line = line.slice(n); }
  }
  if (line) out.push(line);
  return out;
}
/** The widest line a picture takes (2 px left free on either side), in letters. */
export const LINE_PX = 252, LINE_N = Math.floor((LINE_PX + 1) / 6);
/** The words of the big screen and of the watching (§15.5, §15.6): each a line, or lines, that fit. */
export const SCREEN = {
  /** Nobody down there: under the map, the invitation; `you` ({ found, of8 }) for who has been down before. */
  idle: (you, touch) => ['NOBODY IS DOWN THERE RIGHT NOW', 'SOMETHING STILL HUMS', ...(you ? [`YOU: ${you.found} FOUND · ${you.of8} OF 8`] : []), touch ? 'TAP GO DOWN AT THE CAGE' : 'STEP INTO THE CAGE: E'],
  demo: ['THAT COULD BE YOU', 'THE CAVE UNDER THE OASIS · TAKE THE LIFT'],
  board: { title: 'MOST FOUND THIS WEEK', none: 'NOBODY YET · BE THE FIRST', foot: 'STILL HUMMING · THE CAVE UNDER THE OASIS', row: (i, name, found) => [`${i}. ${String(name).toUpperCase().slice(0, 14)}`, `${found} OF 100`] },
  /**
   * The band under a live picture, in two rows: `live` from x 10 (after the ●) and `count` against the right edge;
   * the eight from x 2 to 49, `more` from x 54 and `right` against the right edge. Each left part is cut to leave
   * its right part 6 px.
   */
  band: ({ name, room, found, also = [], watchers = 0, near = '' }) => {
    const count = `${found} OF 100`, right = [watchers ? `${watchers} WATCHING` : '', near].filter(Boolean).join(' · ');
    const live = fitLine(`LIVE ${name} · ${room}`.toUpperCase(), 254 - lineWidth(count) - 6 - 10);
    const more = also.length ? fitLine(`ALSO: ${also.join(' · ')}`.toUpperCase(), 254 - (right ? lineWidth(right) + 6 : 0) - 54) : '';
    return { live, count, more, right };
  },
  found: (name, what) => wrap(`${name} FOUND THE ${what}!`, LINE_N),
  leftOn: (name) => wrap(`${name} LEFT IT ON!`, LINE_N),
  reading: (name) => `${name} IS READING`,
  wentUp: (name) => wrap(`${name} WENT BACK UP TO THE OASIS.`, LINE_N),
  away: (name) => `${name} HAS STEPPED AWAY…`,
  cheer: (name) => `${name} 👏`,
  said: (name, text) => fitLine(`${name} (WATCHING): ${text}`.toUpperCase(), LINE_PX),
};

/** The map page and its count page (§10): what they say. */
export const MAP = {
  foot: (found, time, touch) => `${found} OF 100 · ${time} · ${touch ? 'COUNT: TOP RIGHT' : '→ COUNT · M: BACK'}`,
  down: (list) => `DOWN HERE: ${list.join(' · ')}`, here: 'HERE',
  title: 'WHAT YOU FOUND',
  tally: (n) => [`TINS ${n.t}/20 · BULBS ${n.b}/20 · COGS ${n.g}/20 · PAGES ${n.p}/30 · THINGS ${n.a}/8 · OPENER ${n.o}/1`, `FOUND ${n.found} OF 100 · ${n.time} BELOW`],
  none: 'No page found yet. The world before left them lying about everywhere.',
  lift: 'Back to the lift', over: 'Start over', sure: (what) => `${what}? Press again`,
  keys: '↑ ↓ choose · Space: read it again, or press · ← the map · M: back to the cave',
  lifted: 'Back at the foot of the lift. Everything you found is kept.',
  started: 'The cave starts again, from the top of the ladder. Your best stays on the board.',
};

/** The keys, for plug (help.js): a keyboard, then a phone. */
export const KEYS = {
  computer: 'A D or ← →: run · Space: jump — hold it to go higher; held while falling: the umbrella · W or ↑: climb, use, dig, plant, read · S or ↓: climb down, let go · M: the map · E: back up the lift — everything you found is kept · H: these keys again',
  phone: '◀ ▶: run · JUMP: jump — hold it to go higher; held while falling: the umbrella · ▲: climb, use, dig, plant, read · ▼: climb down, let go · ▦: the map · ✕: back up the lift — everything you found is kept',
  hint: '← → run · Space jump (hold it: higher) · ↑ ↓ climb · ↑ read, use · M map · E back up · H keys',
  watch: '← → or A D: the previous / next player down there · Space or a tap on the picture: cheer · E or Esc: stop watching · H: these keys again',
  watchHint: '← → the others · Space cheer · E or Esc stop watching',
  watchPhone: '◀ ▶: the previous / next player down there · 👏 or a tap on the picture: cheer · ✕: stop watching',
};
