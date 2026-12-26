/**
 * Region phrases (first part of board #256): what a line in a region says, read
 * from the region data, with the words held once in data/languages.js.
 */

import { getRegion } from '../data/regions.js';
import { getVocabItem } from '../data/languages.js';

/** { text, sound, meaning, needsNativeReview } for a region phrase key, or null. */
export function getPhrase(regionId, key) {
  const phrases = getRegion(regionId)?.languages?.phrases;
  const row = phrases && Object.hasOwn(phrases, key) ? getVocabItem(phrases[key]) : null;
  if (!row) return null;
  return {
    text: row.script,
    sound: row.pronunciation,
    meaning: row.englishGloss,
    needsNativeReview: row.needsNativeReview === true,
  };
}

/** The greeting of the region's first language, or null. */
export function getGreeting(regionId) {
  const region = getRegion(regionId);
  return region?.languages ? getPhrase(regionId, `greeting_${region.languages.primary}`) : null;
}
