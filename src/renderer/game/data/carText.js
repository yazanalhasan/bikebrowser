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

const by = (speaker) => (id, text, explain = '') => Object.freeze({ speaker, id, text, explain });
// not in the script: the playtest review found a 9-year-old cannot follow these
const FAILURE = 'Failure point means: what goes wrong first.';
const START = 'Starting point means: how things are before we change them.';
const zuzu = by('Zuzu');
const jamilla = by('Jamilla');
const narrator = by('Narrator');
const draft = (text) => Object.freeze({ speaker: 'Zuzu', id: null, text });

export const CAR_UI = Object.freeze({
  thinking: 'Zuzu (thinking)',
  next: 'Next',
  close: 'Close',
  nextQuest: 'Next quest',
  testButton: 'Test',
  testHint: 'Move the slider. Then press Test.',
  unknown: '?',
  guessRight: 'Your guess was right.',
  guessWrong: 'Your guess was different. Now you know.',
  wrongName: draft('Look again at what you saw.'),
  note: 'The numbers are pretend.',
});

export const CAR_DONE_LINES = Object.freeze([
  zuzu('car.done.zuzu', 'It runs! Cool, stops, rides, protects and charges.'),
  jamilla('car.done.jamilla', "And what's the starting point next time?", START),
  zuzu('car.done.lesson', "What we need the car to do. There's no best car, only the best fit."),
  narrator('car.done.note', 'Car build complete: five tests, five trade-offs.'),
]);

export const CAR_QUEST_TEXT = Object.freeze({
  cooling: {
    title: 'Too Hot, Too Cold',
    offer: zuzu('car.q1.offer', "Look at that needle! The engine is too hot. What's the failure point?", FAILURE),
    again: zuzu('car.q1.again', "Still hot. Let's test it."),
    safety: narrator('car.q1.safety', 'Hot engine water can burn you. Never open a hot radiator cap.'),
    jamilla: jamilla('car.q1.jamilla', "What's the starting point? Look at the needle before we change anything.", START),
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
  braking: {
    title: 'The Downhill Stop',
    offer: zuzu('car.q2.offer', "I braked and the back wheels skidded first. What's the failure point?", FAILURE),
    again: zuzu('car.q2.again', "Skid marks. Let's test the brakes."),
    safety: narrator('car.q2.safety', 'This is a closed test road. No people, no animals on it.'),
    jamilla: jamilla('car.q2.jamilla', "What's the starting point? Where is the weight before you brake?", START),
    predict: {
      question: 'When a car brakes, which end gets more weight?',
      options: [
        { id: 'front', label: 'The front.' },
        { id: 'rear', label: 'The back.' },
        { id: 'same', label: 'Both stay the same.' },
      ],
      feedback: {
        front: zuzu('car.q2.a', 'Yes. Watch the nose dip. Now test the brakes.'),
        rear: zuzu('car.q2.b', 'Not quite. Watch the nose of the car when I brake. It dips.'),
        same: zuzu('car.q2.c', "Not quite. When you stop on a bike, you lean forward. So does the car's weight."),
      },
    },
    name: {
      question: 'What did you find?',
      options: [
        { id: 'right', label: 'Weight shifts forward when you brake. The front brakes do more work, but not all of it.' },
        { id: 'wrong', label: 'The back brakes should do all the work.' },
      ],
    },
    parallel: [jamilla('car.q2.parallel', "Before we walk downhill, I check the camel's bags. I want both sides even.")],
    close: zuzu('car.q2.close', 'So first we find where the weight goes. Stops great. Next!'),
  },
  suspension: {
    title: 'The Bumpy Road',
    offer: zuzu('car.q3.offer', "This road is shaking my teeth loose! What's the failure point?", FAILURE),
    again: zuzu('car.q3.again', "Still shaking. Let's test it."),
    jamilla: jamilla('car.q3.jamilla', "What's the starting point? Drive it once and watch the cup.", START),
    predict: {
      question: 'Can one spring setting be the softest ride and the best turning?',
      options: [
        { id: 'yes', label: 'Yes. Just find the magic setting.' },
        { id: 'no', label: 'No. We have to trade.' },
        { id: 'stiff', label: 'Only stiff matters.' },
      ],
      feedback: {
        yes: zuzu('car.q3.a', 'I wish. Move the slider and watch both meters.'),
        no: zuzu('car.q3.b', "I think so too. Let's see how much we trade."),
        stiff: zuzu('car.q3.c', 'Try full stiff on the bumps. Watch the tires.'),
      },
    },
    name: {
      question: 'What did you find?',
      options: [
        { id: 'wrong', label: 'Harder springs are always better.' },
        { id: 'right', label: 'Comfort and handling pull different ways. Soft rides nice. Firm turns nice. Pick your fight.' },
      ],
    },
    parallel: [jamilla('car.q3.parallel', 'What a sheep eats matters. Poor pasture, and even a good sheep grows less.')],
    close: zuzu('car.q3.close', "So the road and the grass both set limits. Good enough. Let's go!"),
  },

  stiffness: {
    title: 'The Narrow Pass',
    offer: zuzu('car.q4.offer', "Tight pass, big rocks. If we crash, what's the failure point?", FAILURE),
    again: zuzu('car.q4.again', "The dummy is ready. Let's test it."),
    safety: narrator('car.q4.safety', 'Only the dummy rides in crash tests. Real people wear seat belts on every trip.'),
    jamilla: jamilla('car.q4.jamilla', "What's the starting point? Where do the people sit?", START),
    predict: {
      question: 'How should we build the car?',
      options: [
        { id: 'all', label: 'Stiff everywhere.' },
        { id: 'soft', label: 'Soft everywhere.' },
        { id: 'parts', label: 'Soft front, strong cabin.' },
      ],
      feedback: {
        all: zuzu('car.q4.a', 'Test it. The cabin holds, but watch how hard the dummy jolts.'),
        soft: zuzu('car.q4.b', 'Test it. The jolt is gentle at first, then the cabin crushes.'),
        parts: zuzu('car.q4.c', "Smart. Let's crash it and check."),
      },
    },
    name: {
      question: 'What did you find?',
      options: [
        { id: 'right', label: 'Soft parts soak up the hit. Strong parts protect. One car needs both.' },
        { id: 'wrong', label: 'The stiffest car is the safest car.' },
      ],
    },
    parallel: [jamilla('car.q4.parallel', 'A camel has parts with different jobs, too. Strong legs carry. The hump saves food for later.')],
    close: zuzu('car.q4.close', 'Front squishy, middle tough. Done!'),
  },
  voltage: {
    title: 'Electric Heart',
    offer: zuzu('car.q5.offer', "This old engine wastes so much. Let's make the car electric!"),
    again: zuzu('car.q5.again', "Two battery packs on the bench. Let's test them."),
    safety: narrator('car.q5.safety', 'Car batteries can give a deadly shock. Only a trained adult touches them. You test on the screen.'),
    jamilla: jamilla('car.q5.jamilla', "What's the starting point? Where do you drive, and how often?", START),
    power: zuzu('car.q5.power', 'Volts are the push. Amps are the flow. Push times flow is power.'),
    predict: {
      question: 'Same charging power, double the voltage. What happens to the heat in the wire?',
      options: [
        { id: 'double', label: 'It doubles.' },
        { id: 'same', label: 'It stays the same.' },
        { id: 'quarter', label: 'It drops to one quarter.' },
      ],
      feedback: {
        double: zuzu('car.q5.a', 'Not quite. Look at the flow. Double the push means half the flow.'),
        same: zuzu('car.q5.b', 'Not quite. The flow drops by half, so the heat drops too.'),
        quarter: zuzu('car.q5.c', 'Yes! Half the flow, and only a quarter of the heat.'),
      },
    },
    name: {
      question: 'What did you find?',
      options: [
        { id: 'wrong', label: 'More volts is free and always better.' },
        { id: 'right', label: 'Same power, double the voltage, one quarter the wire heat. But it costs more.' },
      ],
    },
    parallel: [jamilla('car.q5.parallel', 'A bigger animal may carry more, but you must care for more. Ask what the trip needs.')],
    close: zuzu('car.q5.space', "One day I'll need this for something that flies really high."),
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
  explain: START,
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

export const BRAKING_TEXT = Object.freeze({
  sliderTitle: 'Brake share',
  sliderLow: 'more front',
  sliderHigh: 'more back',
  gaugeTitle: 'Stopping distance',
  captions: { weightName: 'weight' },
  metres: 'm',
  status: { front_locks: 'Front wheels locked.', rear_locks: 'Back wheels locked.', just_right: 'No skid.' },
  rear: zuzu('car.q2.rear', 'Back wheels locked! The car wants to spin. Move some braking forward.'),
  front: zuzu('car.q2.front', "Front wheels locked. It slides, and I can't steer. Give the back some work."),
  good: zuzu('car.q2.good', 'Short stop, no skid. The front does more, and the back still helps.'),
  real: zuzu('car.q2.real', 'Many real cars have a helper called ABS. It stops the wheels from locking.'),
});

export const SUSPENSION_TEXT = Object.freeze({
  sliderTitle: 'Suspension',
  sliderLow: 'soft',
  sliderHigh: 'stiff',
  bumps: { title: 'Ride: watch the water cup', hint: 'The rippled road. Set the springs. Then press Test.' },
  bend: { title: 'Grip: watch the tire', hint: 'Now the bend. Set the springs. Then press Test.' },
  soft: zuzu('car.q3.soft', 'Soft and comfy. The cup is calm.'),
  softTurn: zuzu('car.q3.softturn', 'Whoa, it leans way over in the turn.'),
  stiff: zuzu('car.q3.stiff', "Too stiff! The tires hop off the bumps. A tire in the air can't grip."),
  good: zuzu('car.q3.good', 'A little shake, a little lean. Tires stay down.'),
});

export const DREAM_TEXT = Object.freeze({
  title: 'The Dream Frame',
  intro: [
    zuzu('car.dream.offer', 'Look at my drawing! The lightest frame ever. Let\'s build it!'),
    jamilla('car.dream.jamilla', "What's the starting point? What tools are on the wall?", START),
    narrator('car.dream.tools', 'The dream frame needs a giant oven. The garage has a saw, a drill, bolts and a welder.'),
    zuzu('car.dream.failure', "What's the failure point? ...Oh. We don't have the oven.", FAILURE),
  ],
  question: 'We leave in three days. Which frame gets us there?',
  options: [
    { id: 'ideal', label: 'The dream frame. It is the best design.' },
    { id: 'buildable', label: 'The steel tube frame we can make here.' },
    { id: 'wait', label: 'Wait until someone gives us an oven.' },
  ],
  again: zuzu('car.dream.again', 'I still love that drawing. Which one can we build?'),
  feedback: {
    ideal: [zuzu('car.dream.a', "I tried. Without the oven, it stays a drawing. A drawing can't drive.")],
    wait: [jamilla('car.dream.c', 'Three days go by, and we still have no car.')],
    buildable: [
      zuzu('car.dream.b', 'Yes. Heavier, but real. We can fix it here, too.'),
      narrator('car.dream.safety', 'A trained grown-up does the welding.'),
      zuzu('car.dream.name', 'The best design is one we can really build, in time.'),
      zuzu('car.dream.keep', "I'm keeping the drawing. One day, with an oven."),
    ],
  },
  tools: [['saw', 'Saw'], ['drill', 'Drill'], ['bolts', 'Bolts'], ['welder', 'Welder'], ['giant_oven', 'Giant oven']],
  captions: { frameDrawName: "Zuzu's drawing", frameSteelName: 'Steel tube frame' },
  have: 'on the wall',
  missing: 'not here',
});

export const STIFFNESS_TEXT = Object.freeze({
  front: { title: 'Front zone', low: 'soft', high: 'stiff' },
  cabin: { title: 'Cabin', low: 'soft', high: 'strong' },
  readTitle: 'The jolt, and the cabin',
  captions: { hitName: 'the jolt', cabinName: 'dummy in cabin' },
  crashButton: 'Crash test',
  hint: 'Set the front and the cabin. Then crash the dummy.',
  allStiff: zuzu('car.q4.allstiff', "It stopped all at once. That's a big jolt for the dummy."),
  allSoft: zuzu('car.q4.allsoft', "The cabin folded! There's no room left for the dummy."),
  backward: zuzu('car.q4.backward', 'Worst one. A hard jolt and a bent cabin.'),
  good: zuzu('car.q4.good', 'The front squished. The cabin kept its shape. The stop took longer.'),
  tooSoftFront: draft('The front squashed flat too soon. Then we still hit hard.'),
  tooHeavy: draft('That cabin is very heavy now. Strong enough is enough.'),
});

export const VOLTAGE_TEXT = Object.freeze({
  captions: { chargerName: 'charger', wireName: 'wire', packName: 'battery' },
  heatTitle: 'Wire heat, out of 100',
  priceTitle: 'Price (400 pack is 100)',
  pack: { 400: '400 volt pack', 800: '800 volt pack' },
  packHint: 'Tap each pack. Same charging power. Watch the wire heat.',
  goalHint: 'Which trip is on your card?',
  choose: 'Pick a pack for the goal on the card. Both can be right.',
  goals: { village: 'Card: village trips', long: 'Card: long road' },
  tried: {
    400: zuzu('car.q5.v400', "Wire heat: 100. That's our 400 pack."),
    800: zuzu('car.q5.v800', 'Wire heat: 25! Same power, half the flow.'),
  },
  cost: zuzu('car.q5.cost', 'Wait. The 800 pack costs more. Its parts are harder to find.'),
  cells: zuzu('car.q5.cells', 'It has more cells in a row. Each one has to be good.'),
  sameFlow: zuzu('car.q5.sameflow', 'Same flow, double push: double the power. The wire heat stays the same.'),
  goalLine: {
    village: jamilla('car.q5.goal1', 'Short trips, and we charge all night. Do we need the costly one?'),
    long: jamilla('car.q5.goal2', 'A long road, with fast stops to charge. What matters now?'),
  },
  fit: {
    village: {
      400: zuzu('car.q5.g1.400', 'Good fit. Cheaper, easy parts, and all night to charge.'),
      800: zuzu('car.q5.g1.800', "It works. But we paid for speed we don't use."),
    },
    long: {
      800: zuzu('car.q5.g2.800', 'Good fit, if the charger can do it. Less heat on fast stops.'),
      400: zuzu('car.q5.g2.400', 'It works. But fast charging needs a big flow, so more heat.'),
    },
  },
});

// No written lines for the body shape yet: all of these are drafts.
export const AERO_TEXT = Object.freeze({
  title: 'The Shape Choice',
  sliderTitle: 'Body shape',
  sliderLow: 'boxy',
  sliderHigh: 'streamlined',
  gaugeTitle: 'Air drag, out of 100',
  useButton: 'Use this shape',
  offer: draft('The wind pushes hard on a box. But we have bags to carry. Pick a shape.'),
  hint: 'Move the slider. The blue boxes are your cargo.',
  status: { too_draggy: 'Too much drag.', no_room: 'No room for the bags.', just_right: 'Drag and room both work.' },
  tooDraggy: draft('Too boxy. The wind fights us all the way.'),
  noRoom: draft('So sleek! But where do the bags go?'),
  good: draft('Less drag, and the bags still fit.'),
  name: draft('Every shape is a trade between speed and space.'),
  wind: draft("The wind doesn't care about your cargo."),
});
