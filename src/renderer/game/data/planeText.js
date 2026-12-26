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
