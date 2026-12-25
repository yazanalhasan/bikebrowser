/**
 * Picks the specialists for one board card. Pure and deterministic: the same
 * registry, routing and card always give the same plan. It never changes who
 * owns a card; it only chooses which expertise that owner applies.
 */
import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
export const registry = read('./registry.json');
export const routing = read('./routing.json');

const byId = new Map(registry.specialists.map((s) => [s.id, s]));
const REVIEW_PHASES = ['audit', 'playtest'];
const MAKE_PHASES = ['build', 'triage'];

const isReviewer = (s) => s.function === '05' || s.function === '10' || routing.reviewers.includes(s.id);

export function ownersFor(s) {
  if (isReviewer(s)) return ['bikebrowser-qa-playtester'];
  return [...new Set([s.defaultOwner, ...(routing.extraOwners[s.function] || [])])];
}

export function phasesFor(s) {
  if (isReviewer(s)) return REVIEW_PHASES;
  return s.function === '04' || s.function === '09' ? [...MAKE_PHASES, 'art'] : MAKE_PHASES;
}

function refusal(s, owner, phase) {
  if (!ownersFor(s).includes(owner)) return `owner ${owner} may not apply it (allowed: ${ownersFor(s).join(', ')})`;
  if (!phasesFor(s).includes(phase)) return `not used in a ${phase} run (used in: ${phasesFor(s).join(', ')})`;
  return null;
}

/** Ids named on a "Profiles: a, b" line of the card body, or null when there is none. */
export function explicitProfiles(body = '') {
  const line = body.match(/^\s*Profiles:\s*(.+)$/im);
  return line ? line[1].split(',').map((x) => x.trim()).filter(Boolean) : null;
}

export function resolve({ project, owner, phase, title = '', body = '', paths = [], revision = '' }) {
  const plan = { project, owner, phase, revision, registryVersion: registry.version, selected: [], excluded: [] };
  const block = (why) => ({ ...plan, selected: [], blocked: why });
  if (project !== 'bikebrowser') return block(`project ${project} has no studio profiles`);
  if (![...MAKE_PHASES, ...REVIEW_PHASES, 'art'].includes(phase)) return block(`unknown run type ${phase}`);

  const named = explicitProfiles(body);
  if (named) {
    // An explicit request is honoured exactly or refused: never silently replaced.
    for (const id of named) {
      const s = byId.get(id);
      if (!s) return block(`unknown specialist ${id}`);
      const why = refusal(s, owner, phase);
      if (why) return block(`${id}: ${why}`);
    }
    return { ...plan, selected: [...new Set(named)], basis: 'named on the card' };
  }

  const text = [title, body.replace(/^\s*(Depends-on|Verify):.*$/gim, ''), ...paths].join('\n').toLowerCase();
  const scored = [];
  for (const s of registry.specialists) {
    const hits = (routing.triggers[s.id] || []).filter((t) => new RegExp(`\\b(${t})`, 'i').test(text));
    if (!hits.length) continue;
    const why = refusal(s, owner, phase);
    if (why) plan.excluded.push({ id: s.id, why });
    else scored.push({ id: s.id, hits: hits.length });
  }
  scored.sort((a, b) => b.hits - a.hits || a.id.localeCompare(b.id));
  for (const extra of scored.slice(routing.maxProfiles)) {
    plan.excluded.push({ id: extra.id, why: `over the limit of ${routing.maxProfiles} per run` });
  }
  return { ...plan, selected: scored.slice(0, routing.maxProfiles).map((x) => x.id), basis: 'matched card text' };
}
