/**
 * Every word the child reads on the spaceship benches (SHIP-3).
 *
 * Short sentences for a nine-year-old. No formulas and no real spaceflight
 * figures: the numbers on screen are game numbers.
 */

export const SHIP_PROPELLANT_TEXT = Object.freeze({
  title: 'Rocket bench: fuel',
  close: 'X',
  // docs/spaceship/DIALOGUE.md, Q1.open, Q1.task and Q1.repeat.
  open: 'A real ship on a real pad. Can we launch it now?',
  task: 'Not yet. Pick how much fuel to load.',
  repeat: 'Fuel first. Then we fly.',
  question: 'You add more fuel. What happens to your ship?',
  testStep: 'Load fuel and launch. Try a little, a good amount, and a lot.',
  nameStep: 'What did your launches show?',
  doneStep: 'You named it.',
  guessHeading: 'Your guess. A wrong guess is fine.',
  nameHeading: 'Pick the one your launches showed.',
  predictions: Object.freeze({
    both_up: 'Faster start. Faster at the end.',
    start_down_end_up: 'Slower start. Faster at the end.',
    both_down: 'Slower start. Slower at the end.',
  }),
  names: Object.freeze({
    always_faster: 'More fuel always makes a better rocket.',
    tradeoff: 'More fuel: slow to start, fast at the end. Up to a limit.',
    only_slower: 'Fuel only slows a rocket down.',
  }),
  launchButton: 'Launch',
  less: '-',
  more: '+',
  little: 'a little fuel',
  lot: 'a lot of fuel',
  fuel: (n) => `Fuel loaded: ${n}`,
  startPush: 'Start push',
  topSpeed: 'Top speed',
  notLaunched: 'Launch to see',
  lineHint: 'Pass the white line on both.',
  outcome: Object.freeze({
    short: 'It leaps off the pad. The tank runs dry early. Not fast enough.',
    just_right: 'A lively start, and fast enough at the end!',
    slow_start: 'Very fast at the end. But it crawls off the pad.',
    too_heavy: 'Too heavy! The engine cannot lift it off the pad.',
  }),
  checklist: Object.freeze({
    short: 'Too little fuel',
    just_right: 'Good launch',
    too_heavy: 'Too heavy',
  }),
  tried: 'seen',
  notTried: 'not yet',
  lastLaunch: (start, top) => `Last time: start ${start}, top ${top}.`,
  guessFirst: 'Make your guess first.',
  wrongName: 'Think about your launches. Try another one.',
  guessRight: 'Your guess was right.',
  guessOther: 'Your guess was different. Now you know!',
  done: 'Fuel helps you fly, and drags you down.',
});

/** What every bench after quest 1 says on its controls. */
const BENCH = Object.freeze({
  close: 'X',
  less: '-',
  more: '+',
  notTested: 'Try to see',
  tried: 'seen',
  notTried: 'not yet',
  guessHeading: 'Your guess. A wrong guess is fine.',
  nameHeading: 'Pick the one your tests showed.',
  nameStep: 'What did your tests show?',
  doneStep: 'You named it.',
  guessFirst: 'Make your guess first.',
  wrongName: 'Think about your tests. Try another one.',
});

// Lines: docs/spaceship/DIALOGUE.md, Q2.
export const SHIP_OXIDIZER_TEXT = Object.freeze({
  ...BENCH,
  title: 'Bring your own',
  open: "We're in space. I'm hitting go. Why is nothing happening?",
  task: 'A plane takes oxygen from the air. There is no air here.',
  repeat: 'Come on, engine. You need something to burn with.',
  // Not in the script: a child has not met the word yet (preview review).
  explain: 'Oxidizer is the oxygen the rocket carries.',
  question: 'With no air outside, can a rocket still burn fuel?',
  testStep: 'Set the oxidizer and hit go. Try none, a good mix, and a lot.',
  testButton: 'Go',
  little: 'none',
  lot: 'too much',
  status: (n) => `Oxidizer loaded: ${n}`,
  push: 'Push',
  fuelTank: 'Fuel',
  oxidizerTank: 'Oxidizer (oxygen)',
  predictions: Object.freeze({
    own_oxidizer: 'Yes, if it brings its own oxidizer.',
    nothing_burns: 'No, nothing burns in space.',
    air_from_space: 'Yes, it pulls in air from space.',
  }),
  feedback: Object.freeze({
    own_oxidizer: "Got it. It brought what it needed, and it's burning.",
    nothing_burns: 'Watch. I put oxidizer in the tank, and it burns. No outside air needed.',
    air_from_space: "There's no air out there to pull. It has to come from our own tank.",
  }),
  outcome: Object.freeze({
    no_burn: 'Zero push. Fuel alone just sits there.',
    too_little: 'A weak push. It wants more.',
    too_much: "More was worse? Okay. There's a best mix.",
    just_right: 'Strong push. Lock it in!',
  }),
  checklist: Object.freeze({
    no_burn: 'No oxidizer',
    just_right: 'Best mix',
    too_much: 'Too much',
  }),
  names: Object.freeze({
    air_in_space: 'A rocket can use the air in space.',
    own_supply: 'A plane borrows air. A rocket brings its own. And the mix has to be right.',
    more_is_better: 'More oxidizer always pushes harder.',
  }),
  done: 'Mix saved. The ship can push in space.',
});

// Lines: docs/spaceship/DIALOGUE.md, Q3.
export const SHIP_STAGING_TEXT = Object.freeze({
  ...BENCH,
  title: 'Drop the empty tank',
  open: "One big tank, and we still fall short. Ugh. What's slowing us?",
  task: 'Choose how many stages the ship has.',
  repeat: 'That empty tank is just dead weight.',
  question: 'If the ship drops an empty tank, what happens?',
  testStep: 'Pick the stages and launch. Try one, two and three.',
  testButton: 'Launch',
  little: 'one stage',
  lot: 'three stages',
  status: (n) => `Stages: ${n}`,
  speed: 'Speed reached',
  breaks: 'Things that can break',
  lineHint: 'Get your speed past the white line.',
  predictions: Object.freeze({
    lighter: 'It gets lighter and speeds up easier.',
    heavier: 'It gets heavier.',
    no_change: 'Nothing changes, it was empty.',
  }),
  feedback: Object.freeze({
    lighter: 'Yep. Bye, empty tank! The rest of us zoomed.',
    heavier: "Other way. That tank is gone, so there's less to push.",
    no_change: 'Empty still weighs something. Drop it and see us jump.',
  }),
  outcome: Object.freeze({
    short: 'One stage. Dragging that empty tank all the way. Not enough.',
    just_right: "Two stages made it. One drop, and we're up.",
    extra_parts: "Three made it too. But that's one more thing that can jam.",
  }),
  checklist: Object.freeze({
    short: 'One stage',
    just_right: 'Two stages',
    extra_parts: 'Three stages',
  }),
  names: Object.freeze({
    always_more: 'More stages are always better.',
    drop_empty: "Drop what's empty. It isn't waste. But every drop can go wrong.",
    empty_weighs_nothing: 'An empty tank weighs nothing.',
  }),
  done: 'Stages saved.',
});

// Lines: docs/spaceship/DIALOGUE.md, Q4.
export const SHIP_HEAT_SHIELD_TEXT = Object.freeze({
  ...BENCH,
  title: 'The hot way home',
  open: 'Heading home! Wait. Why is the front glowing?',
  task: 'The ship hits the air very fast. Choose a heat shield.',
  repeat: "Pick a shield. I don't want toast.",
  question: 'A thicker shield is safer. What else does it do?',
  testStep: 'Pick a shield and come home. Try thin, thick and between.',
  testButton: 'Come home',
  little: 'thin',
  lot: 'thick',
  status: (n) => `Shield thickness: ${n}`,
  shieldLabel: 'Heat shield',
  heat: 'Heat inside',
  weight: 'Launch weight',
  lineHint: 'Keep both bars under the white line.',
  predictions: Object.freeze({
    heavier: 'Makes the ship heavier, so launch needs more fuel.',
    lighter: 'Makes the ship lighter.',
    only_home: 'Nothing, it only matters coming home.',
  }),
  feedback: Object.freeze({
    heavier: 'Right. Safe coming home, but we paid for it going up.',
    lighter: 'Nope. Thicker means more stuff. More stuff weighs more.',
    only_home: 'We carry it the whole trip. Check the launch weight.',
  }),
  outcome: Object.freeze({
    burns_through: 'Too thin! It wore right through. Run it again.',
    too_heavy: 'Super safe. And super heavy. We can barely lift off.',
    just_right: 'A bit of shield left over, and still light enough. Nice.',
  }),
  checklist: Object.freeze({
    burns_through: 'Too thin',
    just_right: 'Just enough',
    too_heavy: 'Too heavy',
  }),
  names: Object.freeze({
    thicker_better: 'A thicker shield is always better.',
    wears_away: "This shield wears away so the ship doesn't.",
    stays_new: 'This shield stays just like new.',
  }),
  doneExtra: "Not all shields do this. The Space Shuttle's tiles were made to be used again.",
  done: 'Shield saved.',
});

// Lines: docs/spaceship/DIALOGUE.md, Q6. No month or year numbers on screen
// (spec lead note 6), so Q6.fact stays off.
export const SHIP_LAUNCH_WINDOW_TEXT = Object.freeze({
  ...BENCH,
  title: 'Wait for Mars',
  open: "Ship's ready. I'm ready. Go!",
  task: 'Mars is moving. So is Earth. Pick your launch day.',
  repeat: 'Still waiting on a planet. Unbelievable.',
  question: 'If we miss the good time, what then?',
  testStep: 'Pick a day and launch. Try early, late and between.',
  testButton: 'Launch',
  little: 'early',
  lot: 'late',
  status: (n) => `Launch day: ${n + 1}`,
  shipKey: 'Our ship',
  pathKey: 'Our path',
  reach: 'Can we reach Mars?',
  yes: 'Yes',
  no: 'No',
  earth: 'Earth',
  mars: 'Mars',
  predictions: Object.freeze({
    wait_long: 'We wait a long time for the next one.',
    go_tomorrow: 'We can just go tomorrow.',
    catch_up: 'We fly a bit faster and catch up.',
  }),
  feedback: Object.freeze({
    wait_long: "Yeah. A really long wait. So let's not miss it.",
    go_tomorrow: 'Tomorrow is still the wrong spot. Watch where Mars ends up.',
    catch_up: "With what fuel? This ship can't. We wait for the next window.",
  }),
  outcome: Object.freeze({
    too_early: "Too soon. We get there and Mars isn't there.",
    too_late: 'Too late. Mars has moved on.',
    just_right: 'The paths meet! Go, go, go!',
  }),
  checklist: Object.freeze({
    too_early: 'Early launch',
    just_right: 'Paths meet',
    too_late: 'Late launch',
  }),
  names: Object.freeze({
    any_day: 'We can fly to Mars any day we like.',
    aim_ahead: 'You aim where Mars will be. Miss the day, and you wait.',
    aim_at_now: 'Aim at where Mars is right now.',
  }),
  done: 'Launch day saved.',
});
