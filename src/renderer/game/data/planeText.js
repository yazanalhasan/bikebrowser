/**
 * Every word the airplane scenes put on screen.
 *
 * The child is 9: short sentences, no formulas, and no real-world figures
 * until they are checked (airplane spec, lead note 6).
 */
export const PLANE_RUNWAY_TEXT = Object.freeze({
  title: 'The Runway Problem',
  close: 'X',
  story: {
    predict: 'Zuzu flies a small plane between a warm valley and a high airfield in northwest Yunnan.',
    test: 'Pick a place. Set the runway. Then take off!',
    done: 'You solved the runway problem!',
  },
  predict: {
    question: 'High in the mountains the air is thin. Does the plane need a longer or a shorter runway?',
    longer: 'Longer',
    shorter: 'Shorter',
  },
  places: { low: 'Warm low valley', high: 'High airfield' },
  runway: { label: 'Runway', shorter: '-', longer: '+' },
  cost: (terraces, days, budget) => `Takes ${terraces} farm terraces and ${days} days of work. The village can spare ${budget} terraces.`,
  field: { low: 'Thick air', high: 'Thin air' },
  takeOff: 'Take off!',
  rolling: 'Rolling...',
  again: 'Play again',
  result: {
    idle: 'Watch the plane speed up.',
    ran_off: 'The plane ran off the end. It was still too slow.',
    too_costly: 'It flies! But the runway ate too many farm terraces.',
    good: 'Lift off! And the farmers keep enough terraces.',
  },
  checklist: {
    title: 'Find out:',
    lowFlew: 'Take off in the low valley',
    highRanOff: 'Run off the end up high',
    highGood: 'Fly up high and save farms',
  },
  nameButton: 'What did I learn?',
  name: {
    title: 'Thin air needs a longer runway',
    body: 'Thin air means less lift. So you need more speed. More speed means more runway.',
    trade: 'A longer runway costs farmland. So make it long enough, not as long as you can.',
    predictedRight: 'You predicted "longer". You were right!',
    predictedWrong: 'You predicted "shorter". Your test showed "longer". That is how engineers learn.',
    gotIt: 'Got it!',
  },
});

/** Shared by quests 2-6. Lines come from docs/airplane/DIALOGUE.md. */
export const PLANE_COMMON_TEXT = Object.freeze({
  close: 'X',
  next: 'Next',
  nextLesson: 'Next lesson',
  gotIt: 'Got it!',
  nameButton: 'What did I learn?',
  findOut: 'Find out:',
  thinking: 'Zuzu (thinking)',
  notebook: 'Notebook',
  predictedRight: 'You called it!',
  complete: [
    ['Zuzu', 'Runway, stall, balance, shape, engine, turns. I did all six!'],
    ['Narrator', 'Wings need air. Space has none.'],
    ['Zuzu', 'No air? Then what holds us up? ...Okay. Now I need to know.'],
  ],
});

const GYALTHANG = ['Narrator', 'Gyalthang is the Tibetan name. It is high up. The air is thin.'];

export const PLANE_STALL_TEXT = Object.freeze({
  title: 'The Stall',
  intro: [
    GYALTHANG,
    ['Zuzu', "There's a ridge ahead. I want to get over it fast."],
    ['Zuzu', "Easy. I'll point the nose way up."],
    ['Narrator', 'The slider tips the nose. That tips the wing against the wind.'],
  ],
  again: ['Zuzu', 'Back to the valley. Careful with the nose this time.'],
  story: { test: 'Set the nose. Then fly!', done: 'You solved the stall!' },
  question: 'If I pull the nose way up, will the plane climb faster or stall?',
  choices: { faster: 'Climb faster and faster', stall: 'Stall' },
  field: 'High above the valley',
  stallWarning: 'STALL!',
  liftLabel: 'Lift',
  slider: { label: 'Nose angle', marks: ['Low', 'Low', 'Medium', 'Medium', 'High', 'Too high', 'Too high'] },
  action: 'Fly!',
  busy: 'Flying...',
  idle: 'Watch the lift bar.',
  lines: {
    slow: [['Zuzu', 'Climbing. So slow. Come on.']],
    better: [['Zuzu', "That's more like it!"]],
    stalled: [['Narrator', "Stall! The air can't follow the top of the wing."], ['Zuzu', 'Whoa! Nose down. Nose down!']],
    recovered: [['Narrator', 'Lower the nose. The air grips the wing again.']],
  },
  checklist: {
    slow: 'Climb with a low nose',
    better: 'Climb with more angle',
    stalled: 'Find where it stalls',
    recovered: 'Lower the nose after',
  },
  name: [
    ['Narrator', 'A little more angle gives more lift. Too much angle stalls the wing.'],
    ['Zuzu', 'The engine was fine. The wing quit. Weird!'],
  ],
  feedback: {
    stall: ['Zuzu', 'Yes. Pull too hard and the wing quits.'],
    faster: ['Narrator', 'It climbed better at first. Then it stalled. Too much is too much.'],
  },
  notebook: 'Stall: nose too high for the wing. Fix: lower the nose.',
  jamilla: "Yanking harder doesn't work on my buffalo either.",
});
