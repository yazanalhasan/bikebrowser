/**
 * Every motorcycle bench sentence a child reads, in one place (MOTO-2/3).
 *
 * Keys match the ids in systems/motorcycleBench.js. Written for a 9-year-old:
 * short sentences, no formulas, and no angle or wheelbase figures until the
 * source table is confirmed.
 */

export const MOTORCYCLE_SYSTEM_TEXT = Object.freeze({
  steering: {
    question: 'Zuzu (thinking): I lean the fork back more. What happens?',
    predictions: {
      turns_quicker: 'It holds straight better and turns faster',
      turns_slower: 'It holds straight better, but turns slower',
      turns_same: 'Nothing changes',
    },
    // Display order, so the right sentence is not always first.
    nameOrder: ['no_change', 'stable_slower', 'stable_quicker'],
    names: {
      stable_slower: 'More stable means slower to turn',
      stable_quicker: 'More stable means quicker to turn',
      no_change: 'The fork changes nothing',
    },
  },
  clutch: {
    question: 'Zuzu (thinking): How do I start without stopping the engine?',
    predictions: {
      ease_out: 'Let the lever out slowly',
      let_go_fast: 'Let go of the lever fast',
      keep_in: 'Keep the lever pulled in the whole time',
    },
    nameOrder: ['only_on_off', 'makes_power', 'little_at_a_time'],
    names: {
      little_at_a_time: 'The clutch lets power through a little at a time',
      only_on_off: 'The clutch is only ever on or off',
      makes_power: 'The clutch makes the power',
    },
  },
  balancer: {
    question: 'Zuzu (thinking): What if I use the biggest weight I can find?',
    predictions: {
      big_shakes_again: 'Too big can shake again, and the engine gets heavy',
      bigger_smoother: 'Bigger is always smoother',
      engine_lighter: 'The engine gets lighter',
    },
    nameOrder: ['calm_and_light', 'calm_but_heavy', 'bigger_smoother'],
    names: {
      calm_but_heavy: 'Balance weights calm the shaking but add weight',
      calm_and_light: 'Balance weights calm the shaking for free',
      bigger_smoother: 'Bigger weights are always smoother',
    },
  },
  swingarm: {
    question: 'Zuzu (thinking): So should I put the hinge as high as it goes?',
    predictions: {
      middle_best: 'No. Somewhere in the middle works best',
      higher_better: 'Yes. Higher is always better',
      no_difference: 'The hinge makes no difference',
    },
    nameOrder: ['higher_better', 'lower_better', 'best_between'],
    names: {
      best_between: 'The best grip is between too low and too high',
      higher_better: 'Higher is always better',
      lower_better: 'Lower is always better',
    },
  },
  countersteer: {
    question: 'Zuzu (thinking): I want to go left. Which grip do I push forward?',
    predictions: {
      push_left: 'Push the left grip',
      push_right: 'Push the right grip',
    },
    nameOrder: ['push_right_go_left', 'bars_do_nothing', 'push_left_go_left'],
    names: {
      push_left_go_left: 'To turn left, push left. The bike leans, then turns',
      push_right_go_left: 'To turn left, push right',
      bars_do_nothing: 'The handlebar does nothing when you ride fast',
    },
  },
});

export const MOTO_STEERING_TEXT = Object.freeze({
  title: 'Steering bench',
  close: 'X',
  next: 'Next',
  // DIALOGUE.md section 3, moto.steer.need1 to need3.
  intro: [
    'Zuzu: This bike wobbles on the long road.',
    'Zuzu: And it has to make the tight bends too.',
    'Jamilla: Look at the fork. It can lean back more or less.',
  ],
  guessHeading: 'First, guess',
  testStep: 'Move the fork. Test ride it steep and laid back.',
  nameHeading: 'What did your rides show?',
  nameStep: 'You tried both ends. Now say what you found.',
  doneStep: 'You found the steering trade.',
  steep: 'Steep fork',
  laidBack: 'Laid back fork',
  less: '-',
  more: '+',
  testButton: 'Test ride',
  stability: 'Stays straight',
  agility: 'Turns quickly',
  notRidden: 'Test ride to see',
  tried: 'tried',
  notTried: 'not yet',
  outcome: {
    quick: 'Quick to turn, but it wobbles when you go fast.',
    middle: 'A bit of both. It is not the best at either one.',
    steady: 'Goes straight and calm, but it is slow to turn.',
  },
  guessFirst: 'Make a guess before you ride.',
  rideBoth: 'Try the other end too.',
  guessRight: 'Your guess was right.',
  guessOther: 'Your rides showed something else. Good thing you tested.',
  wrongName: 'Look at the two bars again. Which one went down?',
  done: 'Riders pick the setup that fits the road. Nothing wins at both.',
  partsDone: (n, total) => `Motorcycle parts done: ${n} of ${total}`,
});

/** Words shared by the benches built on MotoBenchScene. */
export const MOTO_BENCH_TEXT = Object.freeze({
  close: 'X',
  next: 'Next',
  guessHeading: 'First, guess',
  nameHeading: 'What did your tests show?',
  less: '-',
  more: '+',
  notTested: 'Test it',
  tried: 'tried',
  notTried: 'not yet',
  guessFirst: 'Make a guess first.',
  wrongName: 'Think about what you saw. Try another one.',
  partsDone: (n, total) => `Motorcycle parts done: ${n} of ${total}`,
});

/** Lines from docs/motorcycle/DIALOGUE.md section 4. */
export const MOTO_CLUTCH_TEXT = Object.freeze({
  title: 'Clutch bench',
  intro: [
    "Zuzu: Engine's on. In gear. Here we go!",
    'Notebook: The engine stopped.',
    'Zuzu: What? I only let go of the lever!',
    "Jamilla: All at once. Let's think before round two.",
  ],
  replies: {
    ease_out: 'Jamilla: Yes. Now try it. Slow hand.',
    let_go_fast: 'Jamilla: That is what just happened. The wheel asked for too much, too soon.',
    keep_in: 'Jamilla: The engine stays on, but no power gets to the wheel.',
  },
  hint: 'Notebook: Find the spot where the bike starts to creep.',
  testStep: 'Move the lever. Try in, a little out, and all the way out.',
  nameStep: 'You tried the lever. Now say what you found.',
  doneStep: 'You found how the clutch works.',
  testButton: 'Try it',
  parts: { engine: 'Engine', stopped: 'Engine stopped', plates: 'Plates', spring: 'Spring', wheel: 'Wheel', lever: 'Lever' },
  sliderLow: 'Pulled in',
  sliderHigh: 'Let out',
  meters: ['Power to wheel', 'Stall danger'],
  tried: { still: 'Lever in', smooth: 'Eased out', stall: 'All the way out' },
  outcome: {
    still: "Zuzu: It's running, but we're just sitting here.",
    smooth: "Zuzu: It's creeping... it's moving!",
    stall: 'Zuzu: Stalled again. Okay, okay. Slower.',
  },
  done: [
    'Notebook: This is the clutch. It lets the power through a little at a time.',
    'Jamilla: Inside are flat plates. Springs squeeze them together.',
    'Jamilla: Pull the lever and the squeeze lets up. The plates can slip.',
    'Zuzu: Slow hand, then go. Got it.',
  ],
  again: 'Zuzu: I can feel the spot now.',
});

/** Lines from docs/motorcycle/DIALOGUE.md section 5. */
export const MOTO_BALANCER_TEXT = Object.freeze({
  title: 'Engine balance bench',
  intro: [
    'Zuzu: My hands are buzzing. The mirror is a blur.',
    'Jamilla: Parts inside move back and forth very fast. That shakes.',
    'Jamilla: A spinning weight can push back against the shake.',
  ],
  replies: {
    big_shakes_again: 'Jamilla: Good thinking. Now find the weight that fits.',
    bigger_smoother: 'Jamilla: A push back must be the right size. Try the biggest one.',
    engine_lighter: 'Jamilla: You are adding metal. Watch the weight meter.',
  },
  hint: 'Notebook: Go up slowly. Stop where the shake is smallest.',
  testStep: 'Change the weight. Try light, middle and heavy.',
  nameStep: 'You tried the weights. Now say what you found.',
  doneStep: 'You found the balance trade.',
  testButton: 'Run engine',
  sliderLow: 'Light weight',
  sliderHigh: 'Heavy weight',
  meters: ['Shake', 'Engine weight'],
  tried: { shaky: 'Light', middle: 'Middle', heavy: 'Heavy' },
  outcome: {
    shaky: 'Zuzu: Still buzzing. My teeth are buzzing!',
    middle: 'Zuzu: Smooth. I can see the mirror.',
    heavy: "Zuzu: It's shaking again, and it's heavy. Too much.",
  },
  done: [
    'Notebook: This is balancing. It cuts the shake, but it adds weight.',
    'Jamilla: Some shake is left. That is normal for an engine.',
  ],
  again: "Zuzu: Smooth costs weight. I'll take a little of both.",
});

/** Lines from docs/motorcycle/DIALOGUE.md section 6. */
export const MOTO_CHAIN_TEXT = Object.freeze({
  title: 'Chain bench',
  intro: [
    'Zuzu: I give it gas and the back end drops!',
    'Jamilla: Speeding up pushes weight onto the back wheel.',
    'Jamilla: The chain pulls too. It can help hold the back up.',
    'Jamilla: How much help depends on where this hinge sits.',
  ],
  replies: {
    middle_best: 'Jamilla: Yes. Now find that middle spot.',
    higher_better: 'Jamilla: Too much help lifts the back and makes it stiff. Try it.',
    no_difference: 'Jamilla: Move the hinge, then give it gas. Watch the back.',
  },
  hint: 'Notebook: Change the hinge. Then press Go and watch.',
  testStep: 'Move the hinge. Press Go with it low, middle and high.',
  nameStep: 'You tried the hinge. Now say what you found.',
  doneStep: 'You found the hinge sweet spot.',
  testButton: 'Go',
  sliderLow: 'Low hinge',
  sliderHigh: 'High hinge',
  meters: ['Back sinks', 'Rear grip'],
  tried: { squat: 'Low', sweet: 'Middle', lift: 'High' },
  outcome: {
    squat: 'Zuzu: The back sinks and the front feels floaty.',
    sweet: 'Zuzu: It stays put. The tire holds on.',
    lift: 'Zuzu: Now the back pops up and feels stiff. The tire slips!',
  },
  done: [
    'Notebook: Sinking is called squat. The chain can fight squat. The hinge sets how much.',
    'Zuzu: Not too low, not too high. Good.',
  ],
  again: "Zuzu: Gas on, back steady. That's the one.",
});

/** Lines from docs/motorcycle/DIALOGUE.md section 7. */
export const MOTO_COUNTERSTEER_TEXT = Object.freeze({
  title: 'Countersteering',
  intro: [
    'Zuzu: Left bend coming. Easy. I turn left.',
    'Jamilla: At speed there is a trick. Guess first.',
  ],
  safety: 'Jamilla: Try this in the game only, not on your real bike.',
  replies: {
    push_left: 'Jamilla: Yes! Now watch the tires.',
    push_right: 'Jamilla: Most people guess that. Try it and watch.',
  },
  testStep: 'Left bend. Push a grip and watch.',
  round2Step: 'Zuzu (thinking): Right bend now. Which grip?',
  nameStep: 'You rode both bends. Now say what you found.',
  doneStep: 'You found the trick.',
  gripLeft: 'Push left grip',
  gripRight: 'Push right grip',
  viewAbove: 'From above',
  viewBehind: 'From behind',
  steps: [
    'Notebook: Push left. The front wheel points a tiny bit right.',
    'Notebook: The tires roll out to the right, from under you.',
    'Notebook: So the bike leans left.',
    'Notebook: Now it turns left.',
  ],
  wrong: ['Zuzu: Hey! I went right!', 'Notebook: To go left, push left.'],
  round2Right: "Jamilla: Push right. You've got the pattern.",
  round2Wrong: 'Jamilla: Think of the tires. Which way must the bike lean?',
  done: [
    'Notebook: This is countersteering. Push left, lean left, go left.',
    'Zuzu: Weird. But it works. Again!',
  ],
  again: "Zuzu: Push left, go left. I've got it.",
});
