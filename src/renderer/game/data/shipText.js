/**
 * Every word the child reads on the spaceship benches (SHIP-3).
 *
 * Short sentences for a nine-year-old. No formulas and no real spaceflight
 * figures: the numbers on screen are game numbers.
 */

export const SHIP_PROPELLANT_TEXT = Object.freeze({
  title: 'Rocket bench: fuel',
  close: 'X',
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
