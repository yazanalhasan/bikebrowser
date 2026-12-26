/**
 * labBench — the biology lab's rules: what is unlocked, what each rig
 * reads, and the predict, test, name loop.
 *
 * Pure functions over data/labModules.js. No Phaser, no save writes.
 */

/** One need: rises to a wide best window in the middle, falls after it. */
export function needScore(value) {
  const v = Math.min(100, Math.max(0, value));
  if (v < 45) return (v / 45) * 100;
  if (v <= 65) return 100;
  return ((100 - v) / 35) * 100;
}

/** Full up to `knee`, then a straight fall to `floor` at 100. */
export function fallsAfter(value, knee, floor) {
  const v = Math.min(100, Math.max(0, value));
  if (v <= knee) return 100;
  return 100 - ((v - knee) / (100 - knee)) * (100 - floor);
}

/** Rig key -> (slider values) -> indicator reading, 0-100. */
export const RIG_MODELS = {
  // The worst-off need sets the health: extra light cannot replace water.
  'life-needs': (v) => Math.round(Math.min(
    needScore(v.water), needScore(v.light), needScore(v.nutrient),
  )),
  // A model microbe that needs oxygen. It likes a middle warmth, and
  // strong UV hurts it.
  'alpine-microbes': (v) => Math.round(Math.min(
    needScore(v.temperature), v.oxygen, fallsAfter(v.uv, 55, 20),
  )),
  // Through the wall, speed stays in step with the difference. The helper
  // doors are much faster, until they are all busy.
  membrane: (v) => Math.round(v.doorsOpen ? Math.min(v.difference * 1.8, 85) : v.difference * 0.5),
  // Coral colour: the algae leave in warm water, and also in too much light
  // or dirty water.
  'coral-reef': (v) => Math.round(Math.min(
    fallsAfter(v.temperature, 55, 5), fallsAfter(v.light, 60, 35), fallsAfter(v.pollution, 10, 25),
  )),
  // Lettuce in thinner air: smaller leaves, more red. Game scales only.
  'thin-air': (v) => Math.round(100 - v.air * 0.55),
  'thin-air-red': (v) => Math.round(20 + v.air * 0.7),
  // A cell stays full in a little salt and shrinks as salt goes up outside.
  'cell-water': (v) => Math.round(fallsAfter(v.salt, 25, 10)),
  // Folded through ordinary warmth, then it comes loose.
  'protein-folding': (v) => Math.round(fallsAfter(v.temperature, 50, 0)),
};

export function isLabModuleUnlocked(module, state, modules) {
  const unlock = module.unlock;
  if (unlock.type === 'always') return true;
  const done = new Set(state?.completedQuests || []);
  const labDone = state?.bioLab?.completed || {};
  // Andes engineering finishes the region and opens the alpine bench.
  // Llama husbandry is optional and is not required for this unlock (#296).
  if (module.stage === 1) {
    return done.has('andes_biology')
      || state?.regionProgress?.regions?.andes?.completed === true;
  }
  // Later benches open when the one before them is finished, so the six
  // modules can be played from /play before Wave 4 regions ship.
  if (module.stage >= 2 && module.stage <= 6) {
    const prev = modules.find((m) => m.stage === module.stage - 1);
    return Boolean(prev && labDone[prev.id] === true);
  }
  const named = state?.shipBuild?.quests || {};
  const shipDone = done.has('spaceship_engineering') || Boolean(state?.builds?.spacecraft)
    || ['propellant', 'oxidizer', 'staging', 'heatShield', 'launchWindow'].every((id) => named[id]?.named === true);
  if (!shipDone && unlock.questId === 'spaceship_engineering') return false;
  if (unlock.questId && unlock.questId !== 'spaceship_engineering' && !done.has(unlock.questId)) return false;
  if (!unlock.allEarlierStages) return true;
  return modules
    .filter((m) => m.stage < module.stage)
    .every((m) => labDone[m.id] === true || m.unlock?.type === 'always');
}

/** A fresh visit to a bench. */
export function startBench(module) {
  const values = Object.fromEntries(module.sliders.map((s) => [s.id, s.start]));
  return {
    step: 'predict', // predict -> test -> name
    guess: null,
    values,
    switchOn: false,
    active: module.test.slider,
    // A rig that starts at its best has already shown it.
    sawBest: RIG_MODELS[module.rig](values) >= module.test.needAtLeast,
    missedBest: false,
  };
}

export function reading(module, bench) {
  return RIG_MODELS[module.rig]({ ...bench.values, doorsOpen: bench.switchOn });
}

/** Flip a bench's switch. It only works after the naming line. */
export function toggleSwitch(module, bench) {
  if (!module.toggle || bench.step !== 'name') return bench;
  return { ...bench, switchOn: !bench.switchOn };
}

export function makeGuess(module, bench, index) {
  if (bench.step !== 'predict' || !module.predict.choices[index]) return bench;
  return { ...bench, step: 'test', guess: index };
}

/** May the child move this slider now? */
export function canMoveSlider(module, bench, id) {
  if (bench.step === 'predict') return false;
  if (bench.step === 'test') return id === module.test.slider;
  return module.sliders.some((s) => s.id === id);
}

/**
 * Move one slider. Only one thing changes at a time: picking a different
 * slider puts all the others back to their good value.
 */
export function setSlider(module, bench, id, value) {
  if (!canMoveSlider(module, bench, id)) return bench;
  const values = {};
  for (const s of module.sliders) {
    values[s.id] = id === bench.active ? bench.values[s.id] : s.good;
  }
  values[id] = Math.round(Math.min(100, Math.max(0, value)));
  const next = { ...bench, values, active: id };
  if (next.step !== 'test') return next;

  const { needAtLeast, endAtLeast, endAtMost } = module.test;
  next.sawBest = bench.sawBest || reading(module, next) >= needAtLeast;
  const atEnd = endAtLeast !== undefined ? values[id] >= endAtLeast : values[id] <= endAtMost;
  if (atEnd && next.sawBest) next.step = 'name';
  next.missedBest = atEnd && !next.sawBest;
  return next;
}
