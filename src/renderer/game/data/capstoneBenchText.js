/**
 * Words for the capstone bench preview (card #378).
 *
 * `REAL` holds the only lines shown as real. Each is copied word for word from
 * the allowed game text in docs/spaceship/FACTS.md s9 (branch
 * docs/ship-dialogue); add no numbers to them. Everything else is game text:
 * invented worlds, invented modules and game rules. World and module
 * descriptions come from their `kidText` in targetWorlds.js / geneModules.js;
 * their real anchor figures are deliberately not shown.
 */

export const REAL = Object.freeze({
  protect: 'Scientists protect other worlds from Earth germs, and Earth from space stuff.',
  generations: 'Scientists watch bacteria change over many generations.',
  dnaRepair: 'Some tiny living things can fix their DNA very well.',
  coral: 'Coral and tiny algae share food.',
  cellHelpers: 'Cells have helpers for heat, ways to hold water in salt, and tiny pumps.',
});

/** The real line shown under a module, where one fits. */
export const MODULE_REAL = Object.freeze({
  repair_crew: 'dnaRepair',
  reef_partner: 'coral',
  fold_keeper: 'cellHelpers',
});

export const CONDITION_WORDS = Object.freeze({
  cold: 'Cold',
  heat: 'Heat',
  thin_air: 'Thin air',
  dim_light: 'Dim light',
  radiation: 'Harsh rays',
  salt: 'Salt',
  dryness: 'Dryness',
  poor_soil: 'Poor soil',
});

export const TEXT = Object.freeze({
  title: 'Design Life Bench',
  preview: 'Preview. Everything here is a game. Nothing is saved.',
  realTag: 'Real:',
  worldHeading: 'Pick an invented world',
  levels: ['gentle', 'some', 'hard', 'very hard'],
  swing: 'It swings between hot and cold.',
  life: {
    'none-known': 'Living things there: none that we know of.',
    unknown: 'Living things there: we do not know.',
  },
  predictHeading: 'Guess first: what will be hardest for your culture?',
  designHeading: 'Build your culture',
  chassisHeading: 'Pick a starter cell',
  chassis: { bacteria: 'Bacteria (fewer slots)', yeast: 'Yeast (more slots)' },
  modulesHeading: 'Add invented gene modules',
  slots: 'Slots',
  costs: { low: 'Small upkeep', high: 'Big upkeep' },
  helps: 'Helps with',
  hurts: 'Makes worse',
  conflict: 'These two work against each other: one blocks light the other needs.',
  knobs: {
    strength: { label: 'Who has young', options: { most: 'Keep most', some: 'Keep some', few: 'Keep only the best' } },
    change: { label: 'How much the young differ', options: { little: 'A little', medium: 'Some', lots: 'A lot' } },
    time: { label: 'How long to run', options: { short: '10 generations', medium: '30 generations', long: '60 generations' } },
    ramp: { label: 'How the world gets harder', options: { steps: 'In steps', jump: 'All at once' } },
  },
  run: 'Run it',
  resultHeading: 'What happened',
  guessRight: 'Your guess was right.',
  guessWrong: 'Your guess was different. The first thing to get too hard was:',
  guessNone: 'Nothing got too hard for this design.',
  strip: 'How well the culture did, one bar for each generation',
  generationsRun: 'Generations run:',
  events: {
    bottleneck: 'Most of the culture could not cope. Only a few were left.',
    recovery: 'The culture grew back.',
    hazard_survived: 'A sudden event hit. Your culture was varied enough to get through.',
    collapse: 'The culture collapsed. Your ship is fine. Change the design and try again.',
  },
  points: 'points',
  stars: ['No stars yet', 'One star', 'Two stars', 'Three stars'],
  parts: {
    fit: 'Fit for the world',
    stability: 'Steady days and nights',
    efficiency: 'No wasted modules',
    resilience: 'Lived through the event',
    stewardship: 'Care for the other world',
  },
  notChecked: 'Not checked yet.',
  nameHeading: 'Name it: keeping the ones that do best, round after round, is called what?',
  names: { wishing: 'Wishing', selection: 'Selection', growing: 'Growing up' },
  nameRight: 'Yes. That is selection.',
  nameWrong: 'Not that one. Think about who got to have young.',
  good: 'Good.',
  toFix: 'Fix:',
  toProtect: 'Clean-room check',
  protectHeading: 'Look before you leap, and ask before you release',
  sealedOnly: 'This world is look and sample only.',
  dependencyNote: 'Imagine a microbe that cannot live without a blue sugar that only your greenhouse makes.',
  flagged: 'Flagged',
  questions: {
    know_target: 'Do we know of living things there?',
    open_or_sealed: 'Where will your culture live?',
    two_layers: 'Pick the walls that keep it in',
    landing_zone: 'Where will you land?',
    reversible: 'How will you switch it off?',
    back_contamination: 'What about things that come home?',
    ask_before_release: 'What is your plan before release?',
  },
  answers: {
    nativeLifeAnswer: { 'none-known': 'None that we know of', unknown: 'We do not know' },
    release: { sealed: 'In a sealed greenhouse', release: 'Out in the world' },
    containment: { physical_seal: 'A sealed wall', dependency: 'A food only we make', distance_from_water: 'Far from wet spots' },
    landingZone: { wet_patch_a: 'Wet patch by the ridge', wet_patch_b: 'Wet patch in the hollow', dry_flat: 'Dry flat', rocky_rim: 'Rocky rim' },
    shutdownPlan: { dependency_removal: 'Stop its special food', sealed_return: 'Seal it up and bring it back', none: 'No plan needed' },
    returnHandling: { sealed_quarantine: 'Keep it sealed and set apart', nothing_returns: 'Nothing comes back', open_it: 'Open it at home' },
    releasePlan: { test_then_ask: 'Test first, then ask', stay_sealed: 'Keep it sealed', release_now: 'Release right away' },
  },
  checkRoom: 'Check the clean room',
  fix: 'Fix this',
  passed: 'Clean room passed. This preview does not launch.',
  notPassed: 'Not ready yet. See what to fix.',
  backToResult: 'Back to the score',
  redesign: 'Change the design',
  newWorld: 'Pick another world',
  close: 'Close',
});
