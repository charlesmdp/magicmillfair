// The bodies of the families: the free model each is drawn with (public/assets/rpg/machines/ — the README's
// credits say whose they are), read by ../play/Rigs.js. Plain data, by the `shape` of a family (./monsters.js).
//   file      the model
//   tall      m: how high it stands, for a machine whose `scale` is 1
//   afloat    it flies: it is hung by its middle, at the height it flies at
//   clips     which of the model's animations is its idle one, the one it moves with, its blow, its fall
//   strikeAt  the share of the blow's animation at which the blow lands (the wind-up of the rules is spread up to it)
//   main      its livery [r, g, b] — light before the tone curve — in place of the model's own, if it is to differ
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
};
