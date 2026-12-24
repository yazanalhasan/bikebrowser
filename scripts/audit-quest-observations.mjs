// Every observation a quest step waits for, and whether anything records it.
//
//   node scripts/audit-quest-observations.mjs          # table
//   node scripts/audit-quest-observations.mjs --json
//
// Owner playtest, 2026-11-29: the Mobius Cave quest (one_sided_forest)
// was unwinnable. Two of its steps wait for observations -
// topology_zone_entered and topology_loop_completed - that nothing
// outside quests.js ever writes. This looks for the same fault in
// every quest: a `requiredObservation` whose name appears nowhere else
// in the game's source or layouts.
//
// "Appears nowhere else" is a text search, so it can be fooled by a
// name built at run time - which is why a hit is reported as
// "no writer found", for a person to confirm, and the test that runs
// this keeps an explicit list.
import { readdirSync, readFileSync, statSync } from 'node:fs';

const root = new URL('../', import.meta.url);

function files(dir, out = []) {
  for (const name of readdirSync(new URL(dir, root))) {
    const rel = `${dir}${name}`;
    if (statSync(new URL(rel, root)).isDirectory()) files(`${rel}/`, out);
    else if (/\.(js|jsx|json|mjs)$/.test(name)) out.push(rel);
  }
  return out;
}

export async function auditQuestObservations() {
  const { default: QUESTS } = await import('../src/renderer/game/data/quests.js');
  const all = QUESTS.default || QUESTS;
  const sources = [...files('src/'), ...files('public/layouts/')]
    .filter((rel) => !rel.endsWith('data/quests.js'))
    .map((rel) => [rel, readFileSync(new URL(rel, root), 'utf8')]);
  const rows = [];
  for (const quest of Object.values(all)) {
    (quest.steps || []).forEach((step, index) => {
      const wanted = [step.requiredObservation, ...(step.requiredObservations || [])].filter(Boolean);
      for (const observation of wanted) {
        const writers = sources.filter(([, text]) => text.includes(observation)).map(([rel]) => rel);
        rows.push({ quest: quest.id, step: step.id, index, observation, writers });
      }
    });
  }
  return rows;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  const rows = await auditQuestObservations();
  const orphans = rows.filter((r) => r.writers.length === 0);
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(orphans, null, 1));
  } else {
    console.log(`${rows.length} observation steps in ${new Set(rows.map((r) => r.quest)).size} quests; `
      + `${orphans.length} wait for an observation with no writer found:`);
    for (const r of orphans) console.log(`  ${r.quest} / ${r.step} (step ${r.index + 1}) waits for ${r.observation}`);
  }
}
