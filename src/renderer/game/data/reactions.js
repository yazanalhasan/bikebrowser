/**
 * Reactions for the equation-balancing station on the molecular
 * biology bench (arc.md section 4, Chemistry Lab).
 *
 * The child sets a number in front of each molecule until every
 * element has the same count of atoms on both sides. This file is the
 * chemistry; the station that draws it is a renderer.
 *
 * Each reaction:
 *   id, act, title          what it is and when it appears
 *   hook                    the thing in the game world it is about
 *   conditions              things the reaction needs that are NOT
 *                           molecules to balance (sunlight)
 *   left, right             species: { formula, name, atoms, charge,
 *                           coefficient }
 *   feedback                TTS-friendly lines
 *
 * `coefficient` is the answer. The station starts every number at 1
 * (startingCoefficients); the answer is never shown before it is found.
 *
 * Formulas here are equation notation. They are not names on the
 * ten-compound on-screen list (pharmacodynamics.js).
 *
 * Every equation is checked element by element, and for charge, by
 * tests/reaction-balance.test.mjs. Do not add one that the test has
 * not passed.
 */

const species = (formula, name, atoms, coefficient, charge = 0) => Object.freeze({
  formula, name, atoms: Object.freeze(atoms), charge, coefficient,
});

/** Plain words for an element, for feedback a child hears. */
export const ELEMENT_NAMES = Object.freeze({
  Fe: 'iron',
  O: 'oxygen',
  C: 'carbon',
  H: 'hydrogen',
  Cu: 'copper',
});

export const REACTIONS = Object.freeze({
  rust_bridge_steel: Object.freeze({
    id: 'rust_bridge_steel',
    act: 1,
    title: 'Rust on the bridge steel',
    hook: Object.freeze({ kind: 'quest', id: 'bridge_collapse', note: 'the steel sample' }),
    conditions: Object.freeze([]),
    left: Object.freeze([
      species('Fe', 'iron', { Fe: 1 }, 4),
      species('O2', 'oxygen gas', { O: 2 }, 3),
    ]),
    right: Object.freeze([
      species('Fe2O3', 'rust', { Fe: 2, O: 3 }, 2),
    ]),
    feedback: Object.freeze({
      intro: 'Iron and oxygen join to make rust. Make the atoms match on both sides.',
      balanced: 'Balanced. Every iron atom and every oxygen atom is counted on both sides.',
    }),
  }),

  fuel_fire: Object.freeze({
    id: 'fuel_fire',
    act: 1,
    title: 'A simple fuel fire',
    hook: Object.freeze({ kind: 'world', id: null, note: 'a simple fuel fire in the desert' }),
    conditions: Object.freeze([]),
    left: Object.freeze([
      species('CH4', 'methane', { C: 1, H: 4 }, 1),
      species('O2', 'oxygen gas', { O: 2 }, 2),
    ]),
    right: Object.freeze([
      species('CO2', 'carbon dioxide', { C: 1, O: 2 }, 1),
      species('H2O', 'water', { H: 2, O: 1 }, 2),
    ]),
    feedback: Object.freeze({
      intro: 'This is like a campfire, with a simple clean fuel called methane. The fuel and oxygen become carbon dioxide and water.',
      balanced: 'Balanced. The fire did not make or lose any atoms. It only moved them around.',
    }),
  }),

  photosynthesis: Object.freeze({
    id: 'photosynthesis',
    act: 1,
    title: 'How a plant makes sugar',
    hook: Object.freeze({ kind: 'world', id: null, note: 'his plants' }),
    // Needed, but not molecules: they get no number.
    conditions: Object.freeze(['sunlight', 'chlorophyll']),
    left: Object.freeze([
      species('CO2', 'carbon dioxide', { C: 1, O: 2 }, 6),
      species('H2O', 'water', { H: 2, O: 1 }, 6),
    ]),
    right: Object.freeze([
      species('C6H12O6', 'sugar', { C: 6, H: 12, O: 6 }, 1),
      species('O2', 'oxygen gas', { O: 2 }, 6),
    ]),
    feedback: Object.freeze({
      intro: 'With sunlight, a plant turns carbon dioxide and water into sugar and oxygen. Sunlight is not a molecule, so it gets no number.',
      balanced: 'Balanced. Six carbon dioxide and six water make one sugar and six oxygen.',
    }),
  }),

  copper_oxide: Object.freeze({
    id: 'copper_oxide',
    act: 1,
    title: 'Copper going dark in air',
    hook: Object.freeze({ kind: 'scene', id: 'CopperMineScene', note: 'copper from the mine' }),
    conditions: Object.freeze([]),
    left: Object.freeze([
      species('Cu', 'copper', { Cu: 1 }, 2),
      species('O2', 'oxygen gas', { O: 2 }, 1),
    ]),
    right: Object.freeze([
      species('CuO', 'copper oxide', { Cu: 1, O: 1 }, 2),
    ]),
    feedback: Object.freeze({
      intro: 'Shiny copper slowly goes dark in air. Copper and oxygen join to make copper oxide.',
      balanced: 'Balanced. Two copper and one oxygen gas make two copper oxide.',
    }),
  }),
});

/** The Act 1 reactions, in teaching order. */
export const ACT1_REACTION_IDS = Object.freeze(['copper_oxide', 'rust_bridge_steel', 'fuel_fire', 'photosynthesis']);

/** Every number starts at 1. The answer is never pre-filled. */
export function startingCoefficients(reaction) {
  return {
    left: reaction.left.map(() => 1),
    right: reaction.right.map(() => 1),
  };
}

/** Count atoms of each element on one side, for the numbers given. */
export function countAtoms(side, coefficients) {
  const totals = {};
  side.forEach((s, i) => {
    const k = coefficients[i];
    for (const [element, n] of Object.entries(s.atoms)) {
      totals[element] = (totals[element] || 0) + k * n;
    }
  });
  return totals;
}

/** Total charge on one side, for the numbers given. */
export function countCharge(side, coefficients) {
  return side.reduce((sum, s, i) => sum + coefficients[i] * (s.charge || 0), 0);
}

/**
 * Check the child's numbers.
 * Returns { balanced, left, right, unbalanced: [{ element, left, right }], chargeLeft, chargeRight }.
 * Numbers must be whole and at least 1.
 */
export function checkBalance(reaction, coefficients) {
  const valid = [...coefficients.left, ...coefficients.right].every((k) => Number.isInteger(k) && k >= 1);
  const left = countAtoms(reaction.left, coefficients.left);
  const right = countAtoms(reaction.right, coefficients.right);
  const elements = [...new Set([...Object.keys(left), ...Object.keys(right)])];
  const unbalanced = elements
    .filter((e) => (left[e] || 0) !== (right[e] || 0))
    .map((e) => ({ element: e, left: left[e] || 0, right: right[e] || 0 }));
  const chargeLeft = countCharge(reaction.left, coefficients.left);
  const chargeRight = countCharge(reaction.right, coefficients.right);
  return {
    balanced: valid && unbalanced.length === 0 && chargeLeft === chargeRight,
    left, right, unbalanced, chargeLeft, chargeRight,
  };
}

/** The answer, in the shape checkBalance takes. For tests and for a solved save. */
export function answerCoefficients(reaction) {
  return {
    left: reaction.left.map((s) => s.coefficient),
    right: reaction.right.map((s) => s.coefficient),
  };
}

/**
 * One kid-friendly line about the first thing that does not match,
 * for example "There is more oxygen on the left than on the right."
 * No formulas and no digits, so text-to-speech reads it cleanly.
 */
export function balanceFeedback(reaction, coefficients) {
  const result = checkBalance(reaction, coefficients);
  if (result.balanced) return reaction.feedback.balanced;
  const first = result.unbalanced[0];
  if (!first) return 'Use whole numbers, one or more, in front of each molecule.';
  const name = ELEMENT_NAMES[first.element] || first.element;
  const more = first.left > first.right ? ['left', 'right'] : ['right', 'left'];
  return `There is more ${name} on the ${more[0]} than on the ${more[1]}.`;
}
