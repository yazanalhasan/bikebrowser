/**
 * Battery workshop — stages and copy (Act 2 Build 2, series vs parallel).
 *
 * Data only. The rules are in systems/batteryPack.js; the picture is drawn
 * by scenes/BatteryPackScene.js with positions from
 * public/layouts/battery-pack.layout.json.
 *
 * Teaching order (one new idea per stage, hold the rest steady):
 *   1 series    cells end to end    -> VOLTS add, amp-hours stay
 *   2 parallel  cells side by side  -> AMP-HOURS add, volts stay
 *   3 both      4S x 2P             -> push AND stamina
 *   4 bike      three modules in series -> a pack the e-bike bench can use
 * Every stage opens with a prediction. A wrong guess costs nothing.
 *
 * Tone: calm, specific, never scary. Real packs need a BMS and an adult;
 * that note is shown once, gently, and nothing here tells a child to
 * handle real cells.
 */

export const STAGE_IDS = Object.freeze(['series', 'parallel', 'both', 'bike']);

const nmc = (id, flipped = false) => ({ id, kind: 'cell', type: 'nmc', flipped });
const lfp = (id, flipped = false) => ({ id, kind: 'cell', type: 'lfp', flipped });
const mod = (id) => ({
  id, kind: 'module', type: 'nmc', label: '4S2P', s: 4, p: 2, v: 14.8, ah: 5, ohm: 0.12, maxA: 10, flipped: false,
});

export const STAGES = Object.freeze([
  Object.freeze({
    id: 'series',
    tab: 'Series',
    title: 'More push = more voltage',
    intro: 'One cell pushes 3.7 volts. A bulb that wants 14.8 volts barely glows on one cell. Join cells end to end: the plus of one to the minus of the next.',
    units: Object.freeze([nmc('c1'), nmc('c2'), nmc('c3', true), nmc('c4')]),
    grid: Object.freeze({ cols: 2, rows: 2 }),
    gridPortrait: Object.freeze({ cols: 2, rows: 2 }),
    target: Object.freeze({ v: 14.8, ah: 2.5, label: 'Reach 14.8 V' }),
    lamp: Object.freeze({ ratedV: 14.8, ratedW: 3, label: '14.8 V lamp' }),
    questions: Object.freeze([
      Object.freeze({
        id: 'v', metric: 'v', unit: 'V',
        text: 'Join all 4 cells end to end. What will the pack voltage read?',
        options: Object.freeze([3.7, 7.4, 14.8, 29.6]), answer: 14.8,
      }),
    ]),
    hint: 'Cell 3 was put in backwards. Tap a cell to turn it round.',
    learn: 'In series the voltages add: 4 x 3.7 V = 14.8 V. The amp-hours stay the same, 2.5 Ah, because the same current flows through every cell.',
  }),
  Object.freeze({
    id: 'parallel',
    tab: 'Parallel',
    title: 'More stamina = more amp-hours',
    intro: 'A 3.7 V lamp on one cell runs for a while, then the cell is flat. Join cells side by side, plus to plus and minus to minus, and they share the work.',
    units: Object.freeze([nmc('c1'), nmc('c2'), nmc('c3'), nmc('c4'), lfp('d1')]),
    grid: Object.freeze({ cols: 1, rows: 5 }),
    gridPortrait: Object.freeze({ cols: 1, rows: 5 }),
    target: Object.freeze({ v: 3.7, ah: 10, label: 'Reach 10 Ah at 3.7 V' }),
    lamp: Object.freeze({ ratedV: 3.7, ratedW: 1, label: '3.7 V lamp' }),
    questions: Object.freeze([
      Object.freeze({
        id: 'ah', metric: 'ah', unit: 'Ah',
        text: 'Join the 4 blue cells side by side. What will the capacity read?',
        options: Object.freeze([2.5, 5, 10, 40]), answer: 10,
      }),
    ]),
    hint: 'The green cell in the drawer is a different kind (3.2 V). Try adding it and watch the meter, then take it out again.',
    learn: 'In parallel the amp-hours add: 4 x 2.5 Ah = 10 Ah. The voltage stays at 3.7 V. Cells joined in parallel must start at the same voltage, or they push on each other.',
  }),
  Object.freeze({
    id: 'both',
    tab: 'Both',
    title: 'Push and stamina: both',
    intro: 'Now use both ideas. Build two strings of four cells in series, then join the two strings in parallel. Packs are named by this: 4S2P means 4 in series, 2 in parallel.',
    units: Object.freeze([
      nmc('a1'), nmc('a2'), nmc('a3'), nmc('a4'),
      nmc('b1'), nmc('b2'), nmc('b3'), nmc('b4'),
    ]),
    grid: Object.freeze({ cols: 4, rows: 2 }),
    gridPortrait: Object.freeze({ cols: 2, rows: 4 }),
    target: Object.freeze({ v: 14.8, ah: 5, cells: 8, label: 'Reach 14.8 V and 5 Ah' }),
    lamp: Object.freeze({ ratedV: 14.8, ratedW: 3, label: '14.8 V lamp' }),
    questions: Object.freeze([
      Object.freeze({
        id: 'v', metric: 'v', unit: 'V',
        text: 'Two strings of 4 cells, joined side by side. What will the voltage read?',
        options: Object.freeze([3.7, 7.4, 14.8, 29.6]), answer: 14.8,
      }),
      Object.freeze({
        id: 'ah', metric: 'ah', unit: 'Ah',
        text: 'And the capacity?',
        options: Object.freeze([2.5, 5, 10, 20]), answer: 5,
      }),
    ]),
    hint: 'Join each row end to end first. Then join the two rows: plus ends together, minus ends together.',
    learn: 'Series set the voltage (4 x 3.7 V = 14.8 V). Parallel set the capacity (2 x 2.5 Ah = 5 Ah). Energy is volts x amp-hours: 14.8 V x 5 Ah = 74 Wh.',
  }),
  Object.freeze({
    id: 'bike',
    tab: 'Bike pack',
    tabShort: 'Bike',
    title: 'The bike pack',
    intro: 'The e-bike wants about 48 volts. You have three finished 4S2P modules from the last stage. Join them in series, and the pack becomes 12S2P.',
    units: Object.freeze([mod('m1'), mod('m2'), mod('m3')]),
    grid: Object.freeze({ cols: 3, rows: 1 }),
    gridPortrait: Object.freeze({ cols: 2, rows: 2 }),
    target: Object.freeze({ v: 44.4, ah: 5, cells: 24, vTol: 0.2, label: 'Reach 44.4 V for the bike' }),
    lamp: null,
    questions: Object.freeze([
      Object.freeze({
        id: 'v', metric: 'v', unit: 'V',
        text: 'Join the 3 modules end to end. What will the pack voltage read?',
        options: Object.freeze([14.8, 29.6, 44.4, 133.2]), answer: 44.4,
      }),
    ]),
    hint: 'Modules join the same way cells do: plus to the next minus.',
    learn: 'A module is just a bigger cell. 3 x 14.8 V = 44.4 V, still 5 Ah. The e-bike bench can test this pack.',
  }),
]);

export const STAGE_BY_ID = Object.freeze(Object.fromEntries(STAGES.map((s) => [s.id, s])));

/** What the meters and the lamp say about the wiring (calm, specific). */
export const ISSUE_COPY = Object.freeze({
  reversed: (i) => `${i.ids.length === 1 ? 'One cell is' : `${i.ids.length} cells are`} facing the wrong way. A backwards cell takes its voltage away instead of adding it. Tap it to turn it round.`,
  leads_swapped: () => 'The pack leads are the wrong way round, so the meter reads below zero. Swap the red and black leads.',
  leads_touching: () => 'The two pack leads are joined to each other. Nothing is left to measure.',
  cell_shorted: () => 'One cell has its own plus and minus joined together, so nothing is left for the pack. That is a short circuit: a real cell would heat up fast. Remove that wire.',
  closed_loop: () => 'Some cells are wired in a closed ring that does not reach the pack leads.',
  parallel_mismatch: (i) => `These branches push at different voltages (${i.deltaV} V apart), so about ${i.equalizeA} A would flow between them even with nothing connected. Disconnect the odd cell or match voltages first: cells in parallel must start at the same voltage. Until then the pack is switched off.`,
  parallel_reversed: (i) => `One cell is facing backwards, so these branches push against each other (${i.deltaV} V apart). Turn the marked cell around. Until then the pack is switched off.`,
  loose: (i) => `${i.ids.length} ${i.ids.length === 1 ? 'cell is' : 'cells are'} not connected to anything useful yet.`,
  tangled: () => 'These wires cross in a way this workshop cannot read as series or parallel. Try joining cells in simple strings first.',
});

export const STATUS_COPY = Object.freeze({
  empty: 'No wires yet. Join two terminals to start.',
  open: 'The circuit is not complete. Join both pack leads to the cells.',
  short: 'The pack leads touch each other.',
  tangled: 'The wiring cannot be read as series or parallel.',
});

export const SAFETY_NOTE = 'This is a workshop model. A real pack needs a battery management system (a BMS) and an adult who knows how to build it.';

export const LAMP_LEVEL_COPY = Object.freeze({
  off: 'Lamp: dark',
  blocked: 'Lamp: OFF',
  dim: 'Lamp: dim',
  half: 'Lamp: half bright',
  bright: 'Lamp: full brightness',
  glare: 'Lamp: glaring (more push than it was made for)',
});

/** Shown the first time a stage is passed, after the child's own prediction is compared. */
export function predictionFeedback(correctAll) {
  return correctAll
    ? 'Your prediction matched the meter.'
    : 'The meter read differently from your prediction. That is useful: now you know why.';
}

/** What the units mean, said where the numbers first appear (the meters' small print). */
export const UNIT_WORDS = Object.freeze({
  v: 'volts (V) = how hard it pushes',
  vShort: 'V = the push',
  ahShort: 'Ah = stamina',
  ah: 'amp-hours (Ah) = how long it lasts',
  wh: 'watt-hours (Wh) = V x Ah = total energy',
  a: 'amps (A) = how much flows at once',
  define: 'V (volts) is the push. Ah (amp-hours) is the stamina: how long it can keep pushing. Wh (watt-hours) is V x Ah: the total energy stored.',
});

/** The series-vs-parallel comparison card. */
export const COMPARE_COPY = Object.freeze({
  title: 'Same four cells, wired two ways',
  locked: 'Next lesson: build the series pack and the parallel pack first, then compare them here.',
  series: Object.freeze({ name: 'In series', short: 'end to end', effect: 'brighter', sub: 'Volts add. Amp-hours stay.' }),
  parallel: Object.freeze({ name: 'In parallel', short: 'side by side', effect: 'lasts longer', sub: 'Amp-hours add. Volts stay.' }),
  lampNote: 'Same lamp, same scale for both packs.',
});
