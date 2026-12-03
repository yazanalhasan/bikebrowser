// Bio bench brief, Phase A3: plant lore the game may not get wrong.
//
// North American ephedra (Mormon tea) is not the source of the medicine
// ephedrine, and yerba mansa is a traditional wound plant whose root
// oil is a mixture, not "the desert's aspirin". The plants stay in the
// world; the claims do not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

const BANNED = [
  'Modern ephedrine comes from this plant',
  'aspirin of the desert',
  "The desert's natural antibiotic",
  "The desert's aspirin",
  "The desert\\'s aspirin",
];

function sourceFiles(dir, out = []) {
  for (const name of readdirSync(new URL(dir, root))) {
    const rel = `${dir}${name}`;
    if (statSync(new URL(rel, root)).isDirectory()) sourceFiles(`${rel}/`, out);
    else if (/\.(js|jsx|mjs|json|md)$/.test(name)) out.push(rel);
  }
  return out;
}

test('the old claims are gone from the plant data', () => {
  for (const file of ['plantEffects.js', 'foragePlants.js', 'items.js', 'quests.js']) {
    const text = read(`src/renderer/game/data/${file}`);
    for (const phrase of BANNED) {
      assert.equal(text.includes(phrase), false, `${file} still says "${phrase}"`);
    }
  }
});

test('no copy of the old claims is left anywhere under src', () => {
  const hits = [];
  for (const rel of sourceFiles('src/')) {
    const text = read(rel);
    for (const phrase of BANNED) if (text.includes(phrase)) hits.push(`${rel}: "${phrase}"`);
  }
  assert.deepEqual(hits, []);
});

test('ephedra is Mormon tea with little or no ephedrine, in both places a child reads it', async () => {
  const effects = read('src/renderer/game/data/plantEffects.js');
  assert.ok(effects.includes('A traditional desert tea plant. Its chemistry is not the same as Asian ephedra.'));
  assert.ok(effects.includes('North American Mormon tea has been used as a traditional beverage.'));
  assert.ok(effects.includes('Tests of the American plants find little or no ephedrine.'));
  // The value, not the source: the sentence may be split across lines there.
  const forage = (await import('../src/renderer/game/data/foragePlants.js')).FORAGE_PLANTS.ephedra.desc;
  assert.ok(forage.includes('Ephedra, also called Mormon tea.'));
  assert.ok(forage.includes('North American Mormon tea has little or none of that compound.'));
});

test('the tea is a mild refreshing tea, and no player-facing line makes the heart the warning', () => {
  const items = read('src/renderer/game/data/items.js');
  assert.ok(items.includes('Dried stems for Mormon tea. A traditional desert tea plant, not a source of the medicine ephedrine.'));
  assert.ok(items.includes('A mild refreshing Mormon tea brewed from North American ephedra.'));
  const crafting = read('src/renderer/game/systems/craftingSystem.js');
  assert.ok(crafting.includes('A mild refreshing tea with a small speed boost. It is not the medicine ephedrine.'));
  assert.ok(crafting.includes('A mild boost only. This tea is not ephedrine.'));
  for (const file of ['data/plantEffects.js', 'data/foragePlants.js', 'data/items.js',
    'systems/craftingSystem.js', 'systems/playerStats.js']) {
    const text = read(`src/renderer/game/${file}`);
    for (const phrase of ['stresses the heart', 'watch your heart', 'Heart strain']) {
      assert.equal(text.includes(phrase), false, `${file} still says "${phrase}"`);
    }
  }
});

test('the owner kept the speed boost: the effect numbers did not move', async () => {
  const { PLANT_EFFECTS } = await import('../src/renderer/game/data/plantEffects.js');
  assert.deepEqual(PLANT_EFFECTS.ephedra.effect, { increaseSpeed: 0.4, increaseAlertness: 0.5, reduceFatigue: 0.3 });
  assert.equal(PLANT_EFFECTS.ephedra.duration, 25);
});

test('the three ephedra quest lines carry the corrected wording', async () => {
  const { default: QUESTS } = await import('../src/renderer/game/data/quests.js');
  const step = (q, id) => QUESTS[q].steps.find((s) => s.id === id);
  assert.equal(step('medicine_balance', 'find_ephedra').text,
    'Find ephedra, also called Mormon tea, and compare it with what you already know about desert plants.');
  assert.match(step('medicine_balance', 'learn_ephedra').text, /Tests of the North American plants find little or no ephedrine\./);
  assert.match(step('medicine_balance', 'learn_ephedra').text, /Dose still matters for every plant we use\.$/);
  assert.equal(step('toxic_knowledge', 'forage_ephedra').text,
    'Find ephedra, also called Mormon tea. Notice how a related plant can be a different medicine.');
  // Structure untouched: same steps, same order, same required items.
  assert.deepEqual(QUESTS.medicine_balance.steps.map((s) => s.id).slice(0, 3).includes('find_ephedra'), true);
  assert.equal(step('medicine_balance', 'find_ephedra').requiredItem, 'ephedra_stems');
  assert.equal(step('toxic_knowledge', 'forage_ephedra').requiredItem, 'ephedra_stems');
});

test('yerba mansa is a traditional wound plant and a mixture', () => {
  assert.ok(read('src/renderer/game/data/plantEffects.js')
    .includes('A traditional wound plant. Its oils are a mixture, not a single aspirin-like compound.'));
  assert.ok(read('src/renderer/game/data/foragePlants.js')
    .includes('The root oil is a mixture of compounds, and different plants can have different mixes.'));
  assert.ok(read('src/renderer/game/data/items.js')
    .includes('A mixture, not a single medicine, and not the same thing as aspirin.'));
});

test('there is one copy of the forage text: no scene keeps its own', () => {
  for (const rel of sourceFiles('src/renderer/game/scenes/')) {
    const text = read(rel);
    assert.equal(/Ephedra \(Mormon Tea\)|powerful natural stimulant|powerful antimicrobial root/i.test(text), false,
      `${rel} carries its own plant description`);
  }
});
