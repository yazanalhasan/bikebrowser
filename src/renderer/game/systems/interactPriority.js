/**
 * Interaction priority — pick what pressing E targets when multiple things
 * are in range.
 *
 * Pure decision (arc.md §4, §8.1): no scene imports.
 * Nearby NPCs and world props/interactables always beat a trailing companion
 * so a follower standing behind Zuzu never hijacks E from a neighbor, bike,
 * plant, or door. Between NPCs and props, the closest one wins.
 *
 * @param {Array<{kind: 'npc'|'prop'|'exit'|'companion', target: object, dist: number}>} candidates
 * @returns {{kind: 'npc'|'prop'|'exit'|'companion', target: object, dist: number}|null}
 */
export function pickNearestInteractTarget(candidates) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const worldTargets = candidates.filter((c) => c && c.kind !== 'companion');
  const pool = worldTargets.length > 0 ? worldTargets : candidates.filter(Boolean);
  if (pool.length === 0) return null;
  return [...pool].sort((a, b) => a.dist - b.dist)[0];
}

