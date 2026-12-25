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
 * Child is 9: short sentences.
 * Screen text for stages 1-3: docs/bio-lab/TEXT.md (branch docs/bio-lab-text).
 *
 * The region quest ids below (andes_biology and so on) are not quests in
 * data/quests.js yet. Whoever builds a region's biology quest uses that id,
 * or changes it here.
 */

export const LAB_MODULES = [
  {
    id: 'life_needs',
    stage: 0,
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
      question: 'What happens if you give too much water?',
      choices: ['It grows more and more', 'It gets sick', 'Nothing changes'],
      answer: 1,
    },
    test: {
      slider: 'water',
      needAtLeast: 90,
      endAtLeast: 95,
      ask: 'Slide Water slowly all the way up. Watch the plant.',
      again: 'Go back to the middle. Watch the plant there. Then go to the top.',
    },
    concept: 'Too much and too little both hurt. Life needs balance.',
    notebook: 'Every living thing needs a window, not a maximum. Too little is death. Too much is death too.',
    garage: 'A bike chain needs oil. Too little and it grinds. Too much and it grabs dirt.',
  },
  {
    id: 'alpine_microbes',
    stage: 1,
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
    region: 'Arabia',
    title: 'Membrane Bench',
    unlock: { type: 'quest', questId: 'arabia_biology' },
    hint: 'Complete the Arabia biology quest to unlock this module.',
    rig: null,
    sliders: [{ id: 'difference', label: 'Difference' }],
    indicator: { id: 'diffusion', label: 'Speed across' },
    concept: 'A bigger difference pushes faster. Channels help, until they are all busy.',
    notebook: 'Simple diffusion speeds up in step with the difference. Through channel proteins it levels off once the channels are busy.',
    garage: 'Air rushes out of a tire faster when the pressure inside is much higher than outside.',
  },
  {
    id: 'coral_reef',
    stage: 5,
    region: 'Swahili Coast',
    title: 'Coral Reef Tank',
    unlock: { type: 'quest', questId: 'swahili_biology' },
    hint: 'Complete the Swahili Coast biology quest to unlock this module.',
    rig: null,
    sliders: [{ id: 'temperature', label: 'Water heat' }, { id: 'light', label: 'Light' }, { id: 'pollution', label: 'Pollution' }],
    indicator: { id: 'bleaching', label: 'Bleaching' },
    concept: 'Coral needs tiny algae living inside it. Stress breaks the team.',
    notebook: 'The reef boat threads between reefs. The coral and its algae hold on to each other. That bond can break.',
    garage: 'A bike needs chain and gear to work together. Break the team and it stops.',
  },
  {
    id: 'low_pressure_plant',
    stage: 6,
    region: 'Yunnan',
    title: 'Thin Air Plant Chamber',
    unlock: { type: 'quest', questId: 'yunnan_biology' },
    hint: 'Complete the Yunnan biology quest to unlock this module.',
    rig: null,
    // Lead note 1: say "thin air". The extra red pigment in the lettuce
    // study came from low oxygen. No percentages on screen.
    sliders: [{ id: 'air', label: 'Thin air' }],
    indicator: { id: 'growth', label: 'Growth and red color' },
    concept: 'Thin air slows growth. With little oxygen, the plant makes more red protector color.',
    notebook: 'The plane needs a longer runway up high. The plant grows slower in thin air but makes more defense.',
    garage: 'Thin air gives wings less to push on, so a plane needs a longer runway.',
  },
  {
    id: 'design_extremophile',
    stage: 7,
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
