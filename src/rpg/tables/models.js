// The bodies of the families: the free model each is drawn with (public/assets/rpg/machines/ — the README's
// credits say whose they are), read by ../play/Rigs.js. Plain data, by the `shape` of a family (./monsters.js).
//   file      the model
//   tall      m: how high it stands, for a machine whose `scale` is 1
//   afloat    it flies: it is hung by its middle, at the height it flies at
//   clips     which of the model's animations is its idle one, the one it moves with, its blow, its fall — and, if
//             it has one, the one it is carried in (`rush`: a leap, a charge); one it has not is its idle one
//   strikeAt  the share of the blow's animation at which the blow lands (the wind-up of the rules is spread up to it)
//   main      its livery [r, g, b] — light before the tone curve — in place of the model's own, if it is to differ
//   paint     a material of the model, by its name → [r, g, b] in place of its own colour, or 'eye': it glows
//   turn      radians: which way the model faces, when it is not the way the machines do
//   rise      m: how high its middle is drawn over the ground (a ball, a blade on its edge: with `afloat`)
//   spin      what turns it: 'roll' (it rolls as far as it goes), 'y' (round itself, `rate` radians a second —
//             faster as it winds up, faster still while it is carried)
//   lay       the model stands on its edge and is to lie flat (a blade): it is laid down, leaning that many
//             radians towards where it goes
//   late      it is fetched when one first goes to a land that has it, not at the start (the families of the later lands)
//   like      the family whose solids it is drawn with until its model has come — or if it never does
// A family without a line here — or whose model has not come yet, or never does — is drawn as it always was:
// assembled from plain solids (../play/shapes.js).
export const MODELS = {
  spider: { file: 'skitter.glb', tall: 1.35, clips: { idle: 'Idle', move: 'Run', strike: 'Attack', fall: 'Death' }, strikeAt: 0.27 },
  drone: { file: 'watcher.glb', tall: 1.2, afloat: true, clips: { idle: 'Idle', move: 'Walk', strike: 'Attack', fall: 'Dead' }, strikeAt: 0.45 },
  golem: { file: 'crusher.glb', tall: 2.4, clips: { idle: 'Idle', move: 'Walk', strike: 'Attack', fall: 'Death' }, strikeAt: 0.3 },
  gunner: { file: 'stalker.glb', tall: 1.35, clips: { idle: 'Idle', move: 'Run', strike: 'Shoot', fall: 'Death' }, strikeAt: 0.3, late: true, like: 'spider' },
  raider: { file: 'raider.glb', tall: 1.2, afloat: true, clips: { idle: 'Idle', move: 'Walk', strike: 'Shoot', fall: 'Dead' }, strikeAt: 0.3, late: true, like: 'drone' },
  brute: { file: 'brute.glb', tall: 2.4, clips: { idle: 'Idle', move: 'Walk', strike: 'Attack', fall: 'Death' }, strikeAt: 0.3, late: true, like: 'golem' },
  // ---- the ten that fight each its own way (../tables/monsters.js). Seven are one piece — no skeleton: what moves
  // them is where they are put (`spin`, `rise`) —, three have their own animations.
  sentry: { file: 'sentry.glb', tall: 1.2, paint: { Black: 'eye' }, late: true, like: 'drone' },
  bombard: { file: 'bombard.glb', tall: 1.25, paint: { Black: 'eye' }, late: true, like: 'drone' },
  fabricator: { file: 'fabricator.glb', tall: 0.45, paint: { Black: 'eye' }, late: true, like: 'drone' },
  roller: { file: 'roller.glb', tall: 1.1, afloat: true, rise: 0.55, spin: 'roll', paint: { Black: [0.1, 0.09, 0.14], Metal: 'eye' }, late: true, like: 'spider' },
  ripper: { file: 'ripper.glb', tall: 1.7, afloat: true, rise: 0.75, spin: 'y', rate: 11, lay: 0.3, paint: { Metal: [0.34, 0.34, 0.38] }, late: true, like: 'spider' },
  crawler: { file: 'crawler.glb', tall: 2.4, turn: Math.PI / 2, clips: { move: 'Tank_Forward' }, late: true, like: 'golem',
    paint: { Main: [0.2, 0.2, 0.25], Main_Dark: [0.11, 0.11, 0.14], Main_Light: [0.42, 0.2, 0.07], Main_Details: [0.07, 0.07, 0.09], Wheels: [0.07, 0.07, 0.08] } },
  stinger: { file: 'stinger.glb', tall: 1, afloat: true, clips: { idle: 'Wasp_Flying', move: 'Wasp_Flying', strike: 'Wasp_Attack', fall: 'Wasp_Death' }, strikeAt: 0.4, late: true, like: 'drone',
    paint: { Black: [0.06, 0.06, 0.08], Yellow: [0.62, 0.42, 0.06], Orange: 'eye', LightBlue: [0.3, 0.6, 0.75] } },
  pouncer: { file: 'pouncer.glb', tall: 0.9, clips: { idle: 'Spider_Idle', move: 'Spider_Walk', strike: 'Spider_Attack', fall: 'Spider_Death', rush: 'Spider_Jump' }, strikeAt: 0.4, late: true, like: 'spider',
    paint: { Material: [0.17, 0.16, 0.2], 'Material.001': 'eye' } },
  mender: { file: 'mender.glb', tall: 1, afloat: true, spin: 'y', rate: 1.3, paint: { LightGreen: [0.25, 1.1, 0.2] }, late: true, like: 'drone' },
  node: { file: 'node.glb', tall: 3.4, paint: { Black: [0.05, 0.03, 0.09], DarkMetal: [0.17, 0.07, 0.27], Metal: 'eye' }, late: true, like: 'golem' },
  thumper: { file: 'thumper.glb', tall: 1.7, paint: { Red: [0.3, 0.08, 0.07], Red_Dark: [0.14, 0.04, 0.04], Metal: [0.3, 0.3, 0.34] }, late: true, like: 'golem' },
};
