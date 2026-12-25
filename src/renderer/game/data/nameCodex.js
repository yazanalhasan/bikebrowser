/**
 * View model for the Names Book (card #400): every region, its names grouped
 * by kind. Words come only from the local-name records; nothing is added here.
 */
import REGIONS from './regions.js';
import { listLocalNames } from './localNames.js';
import { PALESTINE_NAMES } from './localNamesPalestine.js';

export const KIND_GROUPS = Object.freeze([
  Object.freeze({ kind: 'place', title: 'Places' }),
  Object.freeze({ kind: 'plant', title: 'Plants' }),
  Object.freeze({ kind: 'animal', title: 'Animals' }),
  Object.freeze({ kind: 'food', title: 'Foods' }),
  Object.freeze({ kind: 'tool', title: 'Tools' }),
]);

// Regions that have names but are not (yet) on the game map in regions.js.
const EXTRA_REGION_TITLES = Object.freeze({ palestine: 'Palestine' });

export function codexRecords() {
  return [...listLocalNames(), ...Object.values(PALESTINE_NAMES)];
}

/**
 * Ruling #393: a Palestine place whose own name is not checked is never shown
 * by that name. It appears under the regional name, with nothing else claimed.
 */
function applyPalestineRule(r) {
  if (r.regionId !== 'palestine' || r.kind !== 'place' || r.verified === 'source') return r;
  return {
    ...r,
    localName: 'Palestine',
    romanized: 'Palestine',
    language: 'en',
    meaning: 'This place’s own name is not checked yet.',
    pronunciation: null,
    ipa: null,
    alsoKnownAs: [],
    audioKey: null,
  };
}

export function buildNameCodex(records = codexRecords(), regions = REGIONS) {
  const titles = new Map(regions.map((r) => [r.id, r.name]));
  for (const { regionId } of records) {
    if (!titles.has(regionId)) titles.set(regionId, EXTRA_REGION_TITLES[regionId] ?? regionId);
  }
  return [...titles].map(([id, title]) => {
    const own = records.filter((r) => r.regionId === id).map(applyPalestineRule);
    return {
      id,
      title,
      count: own.length,
      groups: KIND_GROUPS
        .map((g) => ({ ...g, entries: own.filter((r) => r.kind === g.kind) }))
        .filter((g) => g.entries.length > 0),
    };
  });
}
