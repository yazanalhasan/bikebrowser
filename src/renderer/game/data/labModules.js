/**
 * Jamilla's biology lab: one entry per station (card LAB-0).
 * Spec: LAB-SCENES-SPEC-20261225.md, lead notes override the spec text.
 *
 * Pure data. No Phaser, no save writes.
 *
 * How to add a rig to a station that has `rig: null`:
 *   1. Give it `sliders` ({id, label, start, good, ends?}), `indicator`
 *      ({id, label, words?: [high, middle, low]}), `predict` ({question,
 *      choices, answer, feedback?: one line per choice}) and `test`
 *      ({slider, needAtLeast, endAtLeast | endAtMost, ask, again?}).
 *   2. Set `rig` to a key and add that key to RIG_MODELS in
 *      systems/lab/labBench.js (slider values in, 0-100 out).
 *   3. Optional: draw its apparatus in BioLabScene (APPARATUS).
 *   Slider rows come from `bench_slider_0..2` in public/layouts/bio-lab.layout.json.
 *
 * `art` is the station's picture slot in the art registry.
 *
 * Child is 9: short sentences.
 * Screen text for stages 0-6: docs/bio-lab/TEXT.md (branch docs/bio-lab-text).
 *
 * The region quest ids below (andes_biology and so on) are not quests in
 * data/quests.js yet. Whoever builds a region's biology quest uses that id,
 * or changes it here.
 */

export const LAB_MODULES = [
  {
    id: 'life_needs',
    stage: 0,
    art: 'lab_life_needs',
    region: 'Neighborhood',
    title: 'Life Needs Bench',
    unlock: { type: 'always' },
    hint: null,
    rig: 'life-needs',
    sliders: [
      { id: 'water', label: 'Water', start: 20, good: 55 },
      { id: 'light', label: 'Light', start: 55, good: 55 },
      { id: 'nutrient', label: 'Plant food', start: 55, good: 55 },
    ],
    indicator: { id: 'health', label: 'Plant health' },
    predict: {
      question: 'You give the plant way too much water. What happens?',
      choices: ['It gets sick', 'It grows bigger and bigger', 'Nothing changes'],
      answer: 0,
      feedback: [
        'Yes! The roots need air too. Too much water pushes the air out.',
        'Not quite. Some water helps. Too much leaves no air for the roots. Try the slider.',
        'Not quite. The plant can feel it. Slide the water up and watch.',
      ],
    },
    test: {
      slider: 'water',
      needAtLeast: 90,
      endAtLeast: 95,
      ask: 'Slide Water slowly all the way up. Watch the plant.',
      again: 'Go back to the middle. Watch the plant there. Then go to the top.',
    },
    concept: 'Too little hurts. Too much hurts too. Life needs balance.',
    notebook: 'A plant needs water, light, air and plant food. It needs enough of each. More is not always better.',
    garage: 'Bike tires need balance too. Too little air, and riding is hard work. Too much air, and the ride gets very bumpy.',
  },
  {
    id: 'alpine_microbes',
    stage: 1,
    art: 'lab_alpine',
    region: 'Andes',
    title: 'Alpine Microbe Chamber',
    unlock: { type: 'quest', questId: 'andes_biology' },
    hint: 'Complete the Andes biology quest to unlock this module.',
    rig: 'alpine-microbes',
    // Oxygen starts at the normal amount; the others sit in the middle.
    sliders: [
      { id: 'temperature', label: 'Warmth', start: 55, good: 55, ends: ['colder', 'warmer'] },
      { id: 'oxygen', label: 'Oxygen', start: 100, good: 100 },
      { id: 'uv', label: 'UV light', start: 55, good: 55 },
    ],
    indicator: { id: 'survival', label: 'Microbes alive', words: ['most', 'some', 'few'] },
    predict: {
      question: 'Our model microbe needs oxygen. We give it half as much. What happens?',
      choices: ['More microbes stay alive', 'Nothing changes', 'Fewer microbes stay alive'],
      answer: 2,
      feedback: [
        'Not quite. This one needs oxygen. Some other microbes do not! Slide and watch.',
        'Not quite. Watch the line when the oxygen goes down.',
        'Yes! This microbe uses oxygen to get energy. With less, more of them struggle.',
      ],
    },
    test: { slider: 'oxygen', needAtLeast: 90, endAtMost: 50, ask: 'Slide Oxygen down to the middle.' },
    concept: 'Living in a hard place takes special tricks to get and save energy.',
    notebook: 'Llama blood grabs oxygen very well. Some tiny microbes keep their outer skin bendy in the cold. High mountains, different tricks.',
    garage: 'A gas engine needs air to burn fuel. High up, the air is thin, so the engine gets weaker. A turbo pushes more air in.',
  },
  {
    id: 'protein_folding',
    stage: 2,
    art: 'lab_folding',
    region: 'Anatolia',
    title: 'Protein Folding Bench',
    unlock: { type: 'quest', questId: 'anatolia_biology' },
    hint: 'Complete the Anatolia biology quest to unlock this module.',
    rig: 'protein-folding',
    sliders: [{ id: 'temperature', label: 'Temperature', start: 30, good: 30, ends: ['cooler', 'hotter'] }],
    indicator: { id: 'folding', label: 'Protein shape', words: ['folded', 'coming loose', 'unfolded'] },
    predict: {
      question: 'A protein is a tiny folded chain. We make it much hotter. What happens?',
      choices: ['It comes unfolded', 'It folds up tighter', 'It stays the same'],
      answer: 0,
      feedback: [
        'Yes! Too much heat shakes the folds loose.',
        'Not quite. Heat shakes it harder, and the folds come loose. Slide and watch.',
        'Not quite. A little warmth may be fine. A lot of heat is not. Watch the chain.',
      ],
    },
    test: { slider: 'temperature', needAtLeast: 90, endAtLeast: 95, ask: 'Slide Temperature all the way up. Watch the chain.' },
    concept: 'Heat-shock proteins are helpers. They help other proteins keep their shape.',
    notebook: 'Cells make helper proteins when they get too hot. The helpers can fix some bent shapes. Very strong heat can still win.',
    garage: "Motorcycle oil carries heat away from moving parts. A cell's helpers work another way. They fix what heat bends.",
  },
  {
    id: 'water_retention',
    stage: 3,
    art: 'lab_cell',
    region: 'Zagros',
    title: 'Cell Water Chamber',
    unlock: { type: 'quest', questId: 'zagros_biology' },
    hint: 'Complete the Zagros biology quest to unlock this module.',
    rig: 'cell-water',
    sliders: [{ id: 'salt', label: 'Salt outside', start: 20, good: 20 }],
    indicator: { id: 'hydration', label: 'Water in the cell', words: ['full', 'losing water', 'shrunken'] },
    predict: {
      question: 'We add lots of salt outside the cell. Will water go in or out?',
      choices: ['Water goes in', 'Water goes out', 'Water stays put'],
      answer: 1,
      feedback: [
        'Not quite. Water moves toward the salt, and the salt is outside. Slide and watch.',
        'Yes! Water moves toward the saltier side. The cell shrinks.',
        "Not quite. Water can cross the cell's outer skin. Watch the cell.",
      ],
    },
    test: { slider: 'salt', needAtLeast: 90, endAtLeast: 95, ask: 'Slide Salt outside all the way up. Watch the cell.' },
    concept: 'Some cells make safe, sweet-like stuff inside. It helps them hold on to water.',
    notebook: "Salt is the problem here, not heat. A salty outside pulls water out. A camel's hump holds fat, not water.",
    garage: 'Some machines make salty water safe to drink. A pump pushes water through a very fine filter. The salt stays behind.',
  },
  {
    id: 'membrane_transport',
    stage: 4,
    art: 'lab_membrane',
    region: 'Arabia',
    title: 'Membrane Bench',
    unlock: { type: 'quest', questId: 'arabia_biology' },
    hint: 'Complete the Arabia biology quest to unlock this module.',
    rig: 'membrane',
    sliders: [{ id: 'difference', label: 'Difference', start: 50, good: 50, ends: ['small', 'big'] }],
    // markStart keeps a line on the meter, so "twice as fast" can be seen.
    indicator: { id: 'diffusion', label: 'Speed across', words: ['fast', 'medium', 'slow'], color: 0x3b82c4, markStart: true },
    predict: {
      question: 'One side is crowded with tiny pieces. We make the difference twice as big. How fast do they cross now?',
      choices: ['The same speed', 'About twice as fast', 'Slower'],
      answer: 1,
      feedback: [
        'Not quite. More pieces on one side means more of them bump across. Try it.',
        'Yes! A bigger difference means faster crossing.',
        'Not quite. A bigger difference pushes things along faster. Watch the meter.',
      ],
    },
    // The test starts with the helper doors closed.
    test: { slider: 'difference', needAtLeast: 0, endAtLeast: 95, ask: 'Slide Difference all the way up. That is twice as big.' },
    // A switch that appears after the naming line; secondLook shows while on.
    toggle: { off: 'Open the helper doors', on: 'Close the helper doors' },
    secondLook: 'Helper doors let some pieces cross much faster. But when all the doors are busy, the speed stops going up.',
    concept: 'A difference in crowding drives diffusion. Diffusion means spreading out. "Drives" means "makes it happen."',
    notebook: 'Things spread from crowded places to less crowded places. Cells have doors to help. To push the other way, a cell must spend energy.',
    garage: 'Wind is air moving too. Air pushes from high pressure toward low pressure. Sailors use that wind.',
  },
  {
    id: 'coral_reef',
    stage: 5,
    art: 'lab_reef',
    region: 'Swahili Coast',
    title: 'Coral Reef Tank',
    unlock: { type: 'quest', questId: 'swahili_biology' },
    hint: 'Complete the Swahili Coast biology quest to unlock this module.',
    rig: 'coral-reef',
    // Warmth starts at the usual sea, light in the middle, the water clean.
    sliders: [
      { id: 'temperature', label: 'Water warmth', start: 45, good: 45, ends: ['cooler', 'warmer'] },
      { id: 'light', label: 'Light', start: 55, good: 55 },
      { id: 'pollution', label: 'Dirty water', start: 0, good: 0, ends: ['clean', 'dirty'] },
    ],
    // Bleaching shows as colour lost, so a full bar is a healthy coral.
    indicator: { id: 'bleaching', label: 'Coral color', words: ['colorful', 'fading', 'white'] },
    predict: {
      question: 'The sea gets warmer than usual and stays warm for weeks. What happens to the coral?',
      choices: ['It turns bright green', 'It stays the same', 'It turns white'],
      answer: 2,
      feedback: [
        'Not quite. The coral loses its algae, so it loses color. Slide and watch.',
        'Not quite. Coral is picky about warmth. Watch it closely.',
        'Yes! The stressed coral pushes out its tiny algae. They gave it color and food.',
      ],
    },
    test: { slider: 'temperature', needAtLeast: 90, endAtLeast: 95, ask: 'Slide Water warmth all the way up. Watch the coral.' },
    concept: 'Coral and tiny algae are partners. Stress can break the team.',
    notebook: 'Algae live inside coral and share food. A white coral is not dead yet. If things cool down soon, it can get its partners back.',
    garage: 'A sailboat is a team too. The sail catches wind, and the mast holds the sail up. If one breaks, the boat is in trouble.',
  },
  {
    id: 'low_pressure_plant',
    stage: 6,
    art: 'lab_thin_air',
    region: 'Yunnan',
    title: 'Thin Air Plant Chamber',
    unlock: { type: 'quest', questId: 'yunnan_biology' },
    hint: 'Complete the Yunnan biology quest to unlock this module.',
    rig: 'thin-air',
    // Lead note 1: say "thin air". The extra red pigment in the lettuce
    // study came from low oxygen. No percentages on screen.
    sliders: [{ id: 'air', label: 'Air', start: 0, good: 0, ends: ['normal', 'thin'] }],
    indicator: { id: 'leaf_size', label: 'Leaf size', words: ['big', 'smaller', 'small'], color: 0x3f9142 },
    secondIndicator: { id: 'red', label: 'Red color', words: ['very red', 'some red', 'a little red'], color: 0xa3324b, model: 'thin-air-red' },
    predict: {
      question: 'We pump out air until it is thin. Will the lettuce leaves grow bigger or smaller?',
      choices: ['Bigger', 'Smaller', 'Just the same'],
      answer: 1,
      feedback: [
        'Good guess, but this lettuce grew smaller leaves. Slide and watch.',
        'Yes! In thin air, this lettuce grew smaller leaves. It also got redder.',
        'Not quite. The thin air changed this lettuce. Watch the leaves.',
      ],
    },
    test: { slider: 'air', needAtLeast: 90, endAtLeast: 95, ask: 'Slide Air all the way to thin. Watch the leaves.' },
    concept: 'In thin air, this lettuce grew smaller. It also made more red stuff that helps protect it.',
    notebook: 'Scientists grew red lettuce in thin air. The leaves were smaller and redder. Other plants and other air mixes may act differently.',
    garage: 'A plane feels thin air too. It speeds up more slowly, so it may need more runway to take off.',
  },
  {
    id: 'design_extremophile',
    stage: 7,
    art: 'lab_capstone_link',
    region: 'Space',
    title: 'Design-a-Microbe Bench',
    unlock: { type: 'quest', questId: 'spaceship_engineering', allEarlierStages: true },
    hint: 'Finish the spaceship quest and every lab stage to unlock this module.',
    // Lead note 4: station 7 opens the space capstone bench (#378). Do not
    // build a second one here.
    rig: null,
    opens: 'design-life-bench',
    sliders: [],
    indicator: { id: 'survival', label: 'Survival' },
    concept: 'To live somewhere extreme, many systems must work at once.',
    notebook: 'I have watched life beat heat, salt and thin air. Now I design it. Zuzu builds the ship. I design what lives in it.',
    garage: 'A spaceship needs air, heat, power and a shield. One part is not enough.',
  },
];
