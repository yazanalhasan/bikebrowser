// Bio bench brief, Phase B: every equation in the data really balances.
import test from 'node:test';
import assert from 'node:assert/strict';

import QUESTS from '../src/renderer/game/data/quests.js';
import {
  ACT1_REACTION_IDS, ELEMENT_NAMES, REACTIONS, answerCoefficients, balanceFeedback, checkBalance,
  countAtoms, countCharge, startingCoefficients,
} from '../src/renderer/game/data/reactions.js';

/** Atoms in a formula like C6H12O6, read independently of the data's own atom map. */
function parseFormula(formula) {
  const atoms = {};
  for (const [, element, n] of formula.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    atoms[element] = (atoms[element] || 0) + (n ? Number(n) : 1);
  }
  return atoms;
}

test('every reaction balances element by element, with its own coefficients', () => {
  for (const r of Object.values(REACTIONS)) {
    const k = answerCoefficients(r);
    const left = countAtoms(r.left, k.left);
    const right = countAtoms(r.right, k.right);
    assert.deepEqual(left, right, `${r.id}: atoms differ`);
    assert.ok(Object.keys(left).length >= 2, r.id);
    const result = checkBalance(r, k);
    assert.equal(result.balanced, true, r.id);
    assert.deepEqual(result.unbalanced, []);
  }
});

test('charge balances too, and a species with no charge field cannot slip through', () => {
  for (const r of Object.values(REACTIONS)) {
    for (const s of [...r.left, ...r.right]) {
      assert.equal(typeof s.charge, 'number', `${r.id}: ${s.formula} has no charge`);
    }
    const k = answerCoefficients(r);
    assert.equal(countCharge(r.left, k.left), countCharge(r.right, k.right), r.id);
    assert.equal(countCharge(r.left, k.left), 0, `${r.id}: Act 1 is all neutral`);
  }
  // An ion reaction with unbalanced charge fails even when its atoms match.
  const bad = {
    left: [{ formula: 'Fe', atoms: { Fe: 1 }, charge: 0, coefficient: 1 }],
    right: [{ formula: 'Fe', atoms: { Fe: 1 }, charge: 2, coefficient: 1 }],
    feedback: { balanced: 'x' },
  };
  assert.equal(checkBalance(bad, { left: [1], right: [1] }).balanced, false);
});

test("each species' atom map says what its formula says", () => {
  for (const r of Object.values(REACTIONS)) {
    for (const s of [...r.left, ...r.right]) {
      assert.deepEqual(s.atoms, parseFormula(s.formula), `${r.id}: ${s.formula}`);
    }
  }
});

test('the four Act 1 schemes are present with exactly these coefficients', () => {
  const scheme = (id) => {
    const r = REACTIONS[id];
    const side = (list) => list.map((s) => `${s.coefficient === 1 ? '' : `${s.coefficient} `}${s.formula}`).join(' + ');
    return `${side(r.left)} -> ${side(r.right)}`;
  };
  assert.equal(scheme('rust_bridge_steel'), '4 Fe + 3 O2 -> 2 Fe2O3');
  assert.equal(scheme('fuel_fire'), 'CH4 + 2 O2 -> CO2 + 2 H2O');
  assert.equal(scheme('photosynthesis'), '6 CO2 + 6 H2O -> C6H12O6 + 6 O2');
  assert.equal(scheme('copper_oxide'), '2 Cu + O2 -> 2 CuO');
  assert.deepEqual(Object.keys(REACTIONS).sort(), [...ACT1_REACTION_IDS].sort());
  for (const r of Object.values(REACTIONS)) assert.equal(r.act, 1);
  // The counts the brief wrote out.
  const total = (id) => countAtoms(REACTIONS[id].left, answerCoefficients(REACTIONS[id]).left);
  assert.deepEqual(total('rust_bridge_steel'), { Fe: 4, O: 6 });
  assert.deepEqual(total('fuel_fire'), { C: 1, H: 4, O: 4 });
  assert.deepEqual(total('photosynthesis'), { C: 6, O: 18, H: 12 });
  assert.deepEqual(total('copper_oxide'), { Cu: 2, O: 2 });
});

test('sunlight is a condition of photosynthesis, not a molecule with a number', () => {
  const r = REACTIONS.photosynthesis;
  assert.deepEqual(r.conditions, ['sunlight', 'chlorophyll']);
  for (const s of [...r.left, ...r.right]) assert.equal(/sun|light|chlorophyll/i.test(`${s.formula} ${s.name}`), false);
  // The fuel is methane, a simple fuel, not wood.
  assert.equal(REACTIONS.fuel_fire.left[0].formula, 'CH4');
});

test('every number starts at 1, the start is not the answer, and the answer is the smallest one', () => {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  for (const r of Object.values(REACTIONS)) {
    const start = startingCoefficients(r);
    assert.ok([...start.left, ...start.right].every((k) => k === 1));
    assert.equal(checkBalance(r, start).balanced, false, `${r.id} is already balanced at the start`);
    const all = [...r.left, ...r.right].map((s) => s.coefficient);
    assert.ok(all.every((k) => Number.isInteger(k) && k >= 1));
    assert.equal(all.reduce(gcd), 1, `${r.id}: the coefficients can be divided down`);
  }
  // Twice the answer balances the atoms as well: accepted, not refused.
  const r = REACTIONS.copper_oxide;
  assert.equal(checkBalance(r, { left: [4, 2], right: [4] }).balanced, true);
  // Zero and fractions are not numbers a child can set.
  assert.equal(checkBalance(r, { left: [0, 0], right: [0] }).balanced, false);
  assert.equal(checkBalance(r, { left: [1, 0.5], right: [1] }).balanced, false);
});

test('feedback names the atom that does not match, in plain words', () => {
  const rust = REACTIONS.rust_bridge_steel;
  assert.equal(balanceFeedback(rust, { left: [4, 4], right: [2] }), 'There is more oxygen on the left than on the right.');
  assert.equal(balanceFeedback(rust, { left: [1, 3], right: [2] }), 'There is more iron on the right than on the left.');
  assert.equal(balanceFeedback(rust, answerCoefficients(rust)), rust.feedback.balanced);
  for (const r of Object.values(REACTIONS)) {
    for (const s of [...r.left, ...r.right]) {
      for (const element of Object.keys(s.atoms)) assert.ok(ELEMENT_NAMES[element], `no plain name for ${element}`);
    }
  }
});

test('no line a child hears has a formula, a digit or a subscript in it', () => {
  const lines = [];
  for (const r of Object.values(REACTIONS)) {
    lines.push(r.title, r.feedback.intro, r.feedback.balanced);
    for (const s of [...r.left, ...r.right]) lines.push(s.name);
    for (let a = 1; a <= 3; a += 1) {
      lines.push(balanceFeedback(r, { left: r.left.map(() => a), right: r.right.map(() => 4 - a) }));
    }
  }
  for (const line of lines) {
    assert.equal(/[0-9₀-₉²³→]/.test(line), false, `digit, subscript or arrow in: ${line}`);
    assert.equal(/\b(CO|CH|Fe|Cu|H2O|O2)\b/.test(line), false, `formula in: ${line}`);
    assert.match(line, /^[A-Za-z' ,.-]+$/, line);
  }
});

test('world hooks point at things that exist', () => {
  assert.ok(QUESTS[REACTIONS.rust_bridge_steel.hook.id], 'bridge_collapse is a quest');
  assert.equal(REACTIONS.copper_oxide.hook.id, 'CopperMineScene');
  for (const r of Object.values(REACTIONS)) assert.ok(r.hook.note.length > 5);
});
