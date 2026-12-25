/**
 * Every word the car build puts on screen (board #474), in one place so the
 * dialogue writer's lines can replace these drafts. Short sentences, for a
 * 9-year-old. Text only: nothing here is spoken aloud.
 *
 * `predict.options` ids match PREDICTION_ANSWERS in systems/carModel.js.
 * `name.options` id 'right' is the true sentence.
 */

export const CAR_QUEST_TEXT = Object.freeze({
  cooling: {
    title: 'The overheating engine',
    problem: 'Zuzu: The engine boils on this climb. What is the failure point?',
    predict: {
      question: 'More cooling is always better. True or false?',
      options: [{ id: 'true', label: 'True' }, { id: 'false', label: 'False' }],
    },
    name: {
      question: 'What did you find?',
      options: [
        { id: 'wrong', label: 'The coldest engine runs best.' },
        { id: 'right', label: 'Cooling has a best window. Too cold is bad too.' },
      ],
    },
  },
  braking: {
    title: 'The braking puzzle',
    problem: 'Zuzu: The back wheels lock first. That is the failure point.',
    predict: {
      question: 'When you brake, which end carries more weight?',
      options: [{ id: 'front', label: 'Front' }, { id: 'rear', label: 'Rear' }],
    },
    name: {
      question: 'What did you find?',
      options: [
        { id: 'right', label: 'Weight moves forward. Front brakes do more, not all.' },
        { id: 'wrong', label: 'Back brakes should do all the work.' },
      ],
    },
  },
  suspension: {
    title: 'The wobbly ride',
    problem: 'Zuzu: Soft springs wobble. Hard springs shake. Let us test it.',
    predict: {
      question: 'Can you get the most comfort and the most grip at once?',
      options: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }],
    },
    name: {
      question: 'What did you find?',
      options: [
        { id: 'wrong', label: 'Harder springs are always better.' },
        { id: 'right', label: 'Soft rides nice. Hard turns nice. Pick your fight.' },
      ],
    },
  },
  stiffness: {
    title: 'The crash test',
    problem: 'Zuzu: A stiff car sounds safe. Let us test it.',
    predict: {
      question: 'All of the car stiff, or some parts soft?',
      options: [{ id: 'all', label: 'All stiff' }, { id: 'parts', label: 'Some soft' }],
    },
    name: {
      question: 'What did you find?',
      options: [
        { id: 'right', label: 'Soft ends soak up the hit. A hard cabin protects.' },
        { id: 'wrong', label: 'The stiffest car is the safest car.' },
      ],
    },
  },
  voltage: {
    title: 'The electric swap',
    problem: 'Zuzu: Charging warms the cables. Let us test more volts.',
    predict: {
      question: 'Same charging power, double the volts. The cable heat will...',
      options: [
        { id: 'double', label: 'Double' },
        { id: 'same', label: 'Stay the same' },
        { id: 'quarter', label: 'Drop to a quarter' },
      ],
    },
    name: {
      question: 'What did you find?',
      options: [
        { id: 'wrong', label: 'More volts is free and always better.' },
        { id: 'right', label: 'Double volts, quarter heat. But parts cost more.' },
      ],
    },
  },
});

export const COOLING_SCENE_TEXT = Object.freeze({
  sliderTitle: 'Cooling strength',
  sliderLow: 'weak',
  sliderHigh: 'strong',
  gaugeTitle: 'Engine temperature',
  gaugeUnknown: '?',
  degrees: '°C',
  status: {
    too_hot: 'Too hot!',
    too_cold: 'Too cold. Fuel does not burn well.',
    just_right: 'Just right.',
  },
  predictFirst: 'Guess first. A wrong guess is fine.',
  testHint: 'Move the slider. Then press Test.',
  testButton: 'Test',
  testFail: {
    too_hot: 'The engine boils. Try stronger cooling.',
    too_cold: 'The engine runs cold. Try weaker cooling.',
  },
  testPass: 'It holds on the climb!',
  wrongName: 'Look at the gauge again.',
  done: 'Quest done. Zuzu: It climbs!',
  guessRight: 'Your guess was right.',
  guessWrong: 'Your guess was different. Now you know.',
  note: 'Game numbers, made simple.',
});

export const CAMEL_TEXT = Object.freeze({
  line: 'Jamilla: What is the starting point? How long until the camel drinks?',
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
