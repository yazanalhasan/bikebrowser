/**
 * Every word the airplane scenes put on screen.
 *
 * The child is 9: short sentences, no formulas, and no real-world figures
 * until they are checked (airplane spec, lead note 6).
 */
const GYALTHANG = ['Narrator', 'Gyalthang is the Tibetan name for this place. It is high up. The air is thin.'];

/** Lines come from docs/airplane/DIALOGUE.md, quest 1. */
export const PLANE_RUNWAY_TEXT = Object.freeze({
  title: 'The Runway Problem',
  close: 'X',
  intro: [
    GYALTHANG,
    ['Zuzu', "The plane's ready. I'm ready. Let's go!"],
    ['Narrator', 'The runway is short. Farm terraces sit on both sides.'],
    ['Zuzu', "Short is fine. I'll just go really fast."],
    ['Narrator', 'A longer runway is possible. But it takes farm land and a lot of work.'],
  ],
  again: ['Zuzu', 'Runway time. Move the slider.'],
  story: { test: 'Pick a place. Set the runway. Then take off!', done: 'You solved the runway problem!' },
  warmup: {
    slider: 'Speed',
    lift: 'Lift',
    lines: [
      ['Narrator', 'Slide the speed up. Watch the lift arrow grow.'],
      ['Zuzu', 'Whoa. Twice as fast gives four times the lift.'],
      ['Zuzu', 'So the plane needs speed. Speed needs room.'],
    ],
  },
  question: 'Up here the air is thin. Do we need a longer runway or a shorter one?',
  choices: { longer: 'Longer', shorter: 'Shorter', same: 'The same as down low' },
  places: { low: 'Warm low valley', high: 'High airfield' },
  runway: { label: 'Runway', shorter: '-', longer: '+' },
  cost: (terraces, days, budget) => `Takes ${terraces} farm terraces and ${days} days of work. The village can spare ${budget} terraces.`,
  field: { low: 'Thick air', high: 'Thin air' },
  takeOff: 'Take off!',
  rolling: 'Rolling...',
  idle: 'Watch the plane speed up.',
  lines: {
    ran_off: [['Zuzu', 'Argh! Still on the ground. I ran out of runway.']],
    good: [['Zuzu', 'Up! Finally!']],
    too_costly: [
      ['Narrator', 'It flies. But the runway ate farm terraces that people need.'],
      ['Zuzu', 'Okay. Not the longest one. The right one.'],
    ],
  },
  checklist: {
    title: 'Find out:',
    lowFlew: 'Take off in the low valley',
    highRanOff: 'Run off the end up high',
    highGood: 'Fly up high and save farms',
  },
  name: [
    ['Narrator', 'Thin air means less lift. So you need more speed. More speed means more runway.'],
    ['Zuzu', 'High up, the air is lazy. I have to work harder.'],
  ],
  feedback: {
    longer: ['Zuzu', 'You called it. Thin air needs a longer runway.'],
    shorter: ['Narrator', 'Not this time. Thin air gives less lift, so the plane needs more room.'],
    same: ['Narrator', 'Close look: the air up here is not the same. It is thinner, so the plane needs more room.'],
  },
  notebook: 'High place, thin air, longer runway. Longer runway costs land.',
  jamilla: [
    "I'm down south, Zuzu. You're up north. We can still work side by side.",
    'Elephants are big engines too. Big things need a lot of fuel. Come see.',
  ],
});

/** Shared by quests 2-6. Lines come from docs/airplane/DIALOGUE.md. */
export const PLANE_COMMON_TEXT = Object.freeze({
  close: 'X',
  next: 'Next',
  nextLesson: 'Next lesson',
  gotIt: 'Got it!',
  nameButton: 'What did I learn?',
  planButton: 'Make a plan',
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

const SIBSONGPANNA = ['Narrator', 'Sibsongpanna is warm, low and green. It is a long way south.'];

export const PLANE_BALANCE_TEXT = Object.freeze({
  title: 'The Tail-Heavy Plane',
  intro: [
    SIBSONGPANNA,
    ['Narrator', 'Tea and bamboo are waiting to be loaded.'],
    ['Zuzu', 'Just toss it all in the back. Faster that way.'],
  ],
  again: ['Zuzu', 'Cargo again. Where does it go?'],
  story: { test: 'Put the cargo somewhere. Then try it!', done: 'You balanced the plane!' },
  question: 'If all the cargo is at the back, will the plane fly straight?',
  choices: { straight: 'Yes, weight is weight', tip_up: 'No, the nose will tip up', dive: 'No, the nose will dive' },
  field: 'On the ground first',
  dotLabel: 'Balance',
  stallWarning: 'STALL!',
  stallNote: 'In the air, it stalls.',
  slider: { label: 'Cargo', marks: ['Far front', 'Front', 'Middle', 'Middle', 'Middle', 'Back', 'Far back'] },
  action: 'Try it!',
  busy: 'Rolling...',
  idle: 'Watch the balance dot.',
  lines: {
    front: [['Zuzu', 'The nose weighs a ton. Get up!']],
    back: [['Zuzu', "Nope nope nope. The tail's too heavy."]],
    middle: [['Zuzu', "Smooth. Now we're talking."]],
  },
  checklist: { front: 'Load the front', back: 'Load the back', middle: 'Fly straight and level' },
  name: [
    ['Narrator', 'Where you put the weight decides how you fly. Keep the balance dot in the green zone.'],
    ['Zuzu', 'Check the balance before you go. Fine. Worth it.'],
  ],
  feedback: {
    tip_up: ['Zuzu', 'You saw it coming. Heavy tail, nose up.'],
    straight: ['Narrator', 'The weight is the same. The spot changed. Spot matters.'],
    dive: ['Narrator', 'That is what a heavy front does. A heavy back tips the nose up.'],
  },
  notebook: 'Balance point stays in the safe zone. Check on the ground.',
  jamilla: 'Remember the camel back in Arabia? Too much load, or a load packed wrong, and it struggles. Your plane has limits too.',
});

export const PLANE_DRAG_TEXT = Object.freeze({
  title: 'Boxy or Sleek',
  intro: [
    SIBSONGPANNA,
    ['Zuzu', "This plane is a flying shoebox. It's so slow!"],
    ['Narrator', 'Rain is coming. Six crates of tea must go.'],
  ],
  again: ['Zuzu', 'Shape slider. Fast or roomy?'],
  story: { test: 'Pick a shape. Then load and fly!', done: 'The tea made it, and dry!' },
  question: 'If I make the plane sleeker, what happens?',
  choices: { same_room: 'Faster, same room', less_room: 'Faster, less room', slower: 'Slower, more room' },
  field: 'Rain is coming',
  meters: { speed: 'Speed', room: 'Room', fuel: 'Fuel used' },
  slider: { label: 'Shape', marks: ['Very boxy', 'In between', 'Sleeker', 'Sleek', 'Very sleek'] },
  action: 'Load and fly!',
  busy: 'Flying...',
  idle: 'Watch the crates.',
  lines: {
    boxy: [['Zuzu', "Everything fits. And we're crawling."]],
    sleek: [['Zuzu', "Zoom! Wait. Where's the rest of the tea?"]],
    fits: [['Zuzu', "All six, and dry. I'll take it."]],
  },
  checklist: { boxy: 'Try very boxy', sleek: 'Try a sleek shape', fits: 'Get all six there dry' },
  name: [
    ['Narrator', 'Every shape trades speed for space. Pick the shape for the job.'],
    ['Zuzu', "The wind doesn't care about my cargo."],
  ],
  feedback: {
    less_room: ['Zuzu', "Yes. Sleek slips through air, but there's less space inside."],
    same_room: ['Narrator', 'Faster, yes. But the skinny shape lost some room.'],
    slower: ['Narrator', 'Other way round. Sleek is the fast one.'],
  },
  notebook: 'Sleek: fast, small inside. Boxy: roomy, slow, thirsty.',
  jamilla: 'Big elephant, big meals. Small nose ring, big buffalo. Each has a good part and a hard part.',
});

export const PLANE_ENGINE_TEXT = Object.freeze({
  title: 'The Tired Engine',
  intro: [
    GYALTHANG,
    ['Zuzu', 'Full power. Over the high pass. No waiting.'],
    ['Narrator', 'The pass is very high. Watch the air dots spread out.'],
  ],
  again: ['Zuzu', 'Back to the pass. Watch that power bar.'],
  story: { test: 'Pick a place. Set the throttle. Then fly!', done: 'You made it over the pass!' },
  question: 'High in the mountains, will the engine make more power or less?',
  choices: { more: 'More', less: 'Less', same: 'The same, if I push full throttle' },
  toggle: { low: 'Low place', high: 'High pass' },
  powerLabel: 'Power',
  air: { low: 'Thick air', high: 'Thin air' },
  slider: { label: 'Throttle', marks: ['Off', 'Low', 'Half', 'High', 'Full'] },
  action: 'Fly!',
  busy: 'Climbing...',
  idle: 'Watch the power bar.',
  lines: {
    lowFull: [['Zuzu', 'Listen to that! Full power.']],
    highLow: [['Zuzu', "That's not going to do it."]],
    highFull: [['Zuzu', "It's all the way open! Why is it so weak?"]],
    some: [['Narrator', 'Some power. Try the throttle low and full.']],
    cleared: [['Zuzu', "Lighter. It hurts to leave stuff, but we're over."]],
    plan_push: [['Narrator', 'It is already all the way open.']],
    plan_wait: [['Narrator', 'The pass stays high. The air stays thin.']],
    plan_lighter: [['Narrator', 'Less cargo. Watch it climb.']],
  },
  plan: {
    question: "You can't thicken the air. What can you change?",
    choices: { lighter: 'Carry less cargo', push: 'Push the throttle harder', wait: 'Wait for thicker air at the pass' },
  },
  checklist: {
    lowFull: 'Full throttle down low',
    highLow: 'Low throttle up high',
    highFull: 'Full throttle up high',
    planned: 'Make a plan for the pass',
  },
  name: [
    ['Narrator', 'Engines like this lose power in thin air. The higher you go, the weaker they get.'],
    ['Narrator', 'Some engines squeeze the air first to get power back.'],
    ['Zuzu', 'Can I get one of those? No? Then I pack light.'],
  ],
  feedback: {
    less: ['Zuzu', 'Yes. Thin air, weak engine.'],
    more: ['Narrator', 'Less, not more. The engine gets less air to burn fuel with.'],
    same: ['Narrator', "Full throttle can't add air that isn't there."],
  },
  notebook: 'High up: less lift and less engine. Plan before you go.',
  jamilla: "An elephant can't fill up on a tiny meal. Your engine can't fill up on thin air.",
});

export const PLANE_CONTROLS_TEXT = Object.freeze({
  title: 'Turning',
  intro: [
    GYALTHANG,
    ['Narrator', 'The airstrip is behind the hill. You need to turn.'],
    ['Zuzu', 'Stick all the way over. Fastest turn ever.'],
    ['Narrator', 'Ailerons are small flaps on the back of each wing tip. They roll the plane.'],
  ],
  again: ['Zuzu', 'Turn practice. Gentle or big?'],
  story: { test: 'Pick a speed. Move the stick. Then turn!', done: 'You can turn the plane!' },
  question: 'If I move the stick more, what happens to the turn?',
  choices: { free: 'Faster turn, and nothing else changes', costs_speed: 'Faster turn, but I lose some speed', none: 'No change' },
  toggle: { cruise: 'Good speed', slow: 'Already slow' },
  meters: { turn: 'Turn', speed: 'Speed' },
  strip: 'Airstrip',
  stallWarning: 'STALL!',
  slider: { label: 'Stick', marks: ['Small', 'Medium', 'Large', 'All the way'] },
  action: 'Turn!',
  busy: 'Turning...',
  idle: 'Watch the speed bar.',
  lines: {
    small: [['Zuzu', "We'll be turning until dinner."]],
    neat: [['Zuzu', 'Nailed it.']],
    big: [['Zuzu', "Quick! But look, my speed's dropping."]],
    slowStall: [['Zuzu', 'Too slow for that! Ease off!'], ['Narrator', 'Lower the nose. Ease the stick.']],
    slowTurn: [['Narrator', 'Slow and gentle. The plane still turns.']],
  },
  checklist: {
    small: 'A small move at good speed',
    neat: 'A medium move at good speed',
    big: 'A large move at good speed',
    slowStall: 'A large move when slow',
  },
  name: [
    ['Narrator', 'A small part in the right place can steer a big plane.'],
    ['Narrator', 'Big moves cost speed. When you are slow, be gentle.'],
  ],
  feedback: {
    costs_speed: ['Zuzu', 'Yes. A bigger move turns faster, and it costs speed.'],
    free: ['Narrator', 'It did turn faster. It also slowed you down.'],
    none: ['Narrator', 'The stick changes the wings. The turn changed.'],
  },
  notebook: 'Small flap, big plane. Gentle when slow.',
  jamilla: "That's my buffalo's nose ring! Small spot, gentle touch, big animal.",
});
