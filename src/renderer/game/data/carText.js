/**
 * Every word the car build puts on screen (board #474), in one place. Short
 * sentences, for a 9-year-old. Text only: nothing here is spoken aloud.
 *
 * Lines with an id (`car.q1.offer`) are copied from docs/car/DIALOGUE.md
 * (branch docs/car-dialogue). Lines without one are drafts for the dialogue
 * writer: button labels, short status words, and cases it does not cover.
 *
 * `predict.options` ids include PREDICTION_ANSWERS in systems/carModel.js.
 * `name.options` id 'right' is the true sentence.
 */

const by = (speaker) => (id, text) => Object.freeze({ speaker, id, text });
const zuzu = by('Zuzu');
const jamilla = by('Jamilla');
const narrator = by('Narrator');
const draft = (text) => Object.freeze({ speaker: 'Zuzu', id: null, text });

export const CAR_UI = Object.freeze({
  thinking: 'Zuzu (thinking)',
  next: 'Next',
  nextQuest: 'Next quest',
  testButton: 'Test',
  testHint: 'Move the slider. Then press Test.',
  unknown: '?',
  guessRight: 'Your guess was right.',
  guessWrong: 'Your guess was different. Now you know.',
  wrongName: draft('Look again at what you saw.'),
  note: 'Game numbers, made simple.',
});

export const CAR_DONE_LINES = Object.freeze([
  zuzu('car.done.zuzu', 'It runs! Cool, stops, rides, protects and charges.'),
  jamilla('car.done.jamilla', "And what's the starting point next time?"),
  zuzu('car.done.lesson', "What we need the car to do. There's no best car, only the best fit."),
  narrator('car.done.note', 'Car build complete: five tests, five trade-offs.'),
]);

export const CAR_QUEST_TEXT = Object.freeze({
  cooling: {
    title: 'Too Hot, Too Cold',
    offer: zuzu('car.q1.offer', "Look at that needle! The engine is too hot. What's the failure point?"),
    again: zuzu('car.q1.again', "Still hot. Let's test it."),
    safety: narrator('car.q1.safety', 'Hot engine water can burn you. Never open a hot radiator cap.'),
    jamilla: jamilla('car.q1.jamilla', "What's the starting point? Look at the needle before we change anything."),
    predict: {
      question: 'Is more cooling always better?',
      options: [
        { id: 'true', label: 'Yes. Colder is always better.' },
        { id: 'false', label: 'No. There is a best middle.' },
        { id: 'none', label: 'Cooling does not matter.' },
      ],
      feedback: {
        true: zuzu('car.q1.a', "Let's test it. Push cooling all the way up and watch."),
        false: zuzu('car.q1.b', 'Good guess. Now prove it. Where is the middle?'),
        none: zuzu('car.q1.c', 'Hmm. Turn it way down and watch the needle.'),
      },
    },
    name: {
      question: 'What did you find?',
      options: [
        { id: 'wrong', label: 'The coldest engine runs best.' },
        { id: 'right', label: 'Cooling has a best window. Too cold is bad, and too hot is bad.' },
      ],
    },
    parallel: [
      jamilla('car.q1.parallel', 'A camel has limits too. It can go a long time without water, but not forever.'),
      jamilla('car.q1.hump', 'The hump is not a water tank. It is mostly fat.'),
    ],
    close: zuzu('car.q1.close', 'So we both ask how much it can take. Engine fixed. Next!'),
  },
});

export const COOLING_TEXT = Object.freeze({
  sliderTitle: 'Cooling strength',
  sliderLow: 'weak',
  sliderHigh: 'strong',
  gaugeTitle: 'Engine temperature',
  degrees: '°C',
  status: { too_hot: 'Too hot!', too_cold: 'Too cold.', just_right: 'Just right.' },
  low: zuzu('car.q1.low', 'Too hot! Parts can get damaged. More cooling.'),
  high: zuzu('car.q1.high', "Now it's too cold. Some fuel doesn't burn. It can wash into the oil."),
  good: zuzu('car.q1.good', 'There! The needle sits in the middle. The engine likes that.'),
  real: zuzu('car.q1.real', 'A real car does this by itself. A part called a thermostat opens and closes.'),
});

export const CAMEL_TEXT = Object.freeze({
  line: "Jamilla: What's the starting point? How long until the camel drinks?",
  sliderLow: 'drink soon',
  sliderHigh: 'drink late',
  reserveTitle: 'Camel reserve',
  status: {
    too_many_stops: 'So many stops. The trip is slow.',
    too_thirsty: 'Too thirsty. The camel needs water sooner.',
    just_right: 'Good. Some reserve is left.',
  },
  fact: 'A camel can go thirsty for a while. Its hump holds fat, not water.',
});
