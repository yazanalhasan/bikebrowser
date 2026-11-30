/**
 * Language interaction layer — Act 1 Arabic cards, Mariam's approved
 * lines, and the approved neighbourhood-Spanish street words.
 *
 * Primitive declarations (arc.md §8.1):
 * - Consults: none (no biome, no terrain). Reads canonical vocabulary rows
 *   from `data/languages.js`.
 * - Updates: state.languagePractice and, optionally, knowledge ids
 *   `language.term:<id>` via the caller. This module does not write them.
 * - Scales: the same practice record works for any later language id, so
 *   Act 2's Arabian Region and the other five languages reuse this shape.
 *
 * Dialect. Act 1 teaches **Modern Standard Arabic** (owner decision,
 * 2026-11-26). The colloquial Levantine fills that used to live here
 * (mar7aba / mayy / salli7) were never owner-authorised and have been
 * removed; the earlier comment in this file claiming they were is the
 * error that decision corrected.
 *
 * Single source of truth. Script, transliteration and English gloss are
 * read from the `ar_*` rows in `data/languages.js` — this module keeps no
 * copy of any Arabic word. Mariam's spoken line is the MSA word itself
 * plus an English caption, and every English sentence she says is copied
 * word for word from her approved brief.
 *
 * Approved briefs (Dr. Yazan Al-Hasan, 2026-11-29; both in the handoff
 * folder, bikebrowser-overnight-20261129):
 * - `mariam-brief-v2-approved.md`, 10:27 AM MST: who Mariam is and her
 *   six Act 1 lines. She is a first-generation American, born and raised
 *   on Zuzu's street, with a mixed Levantine family. English is her
 *   everyday language; Act 1 Arabic is Modern Standard.
 * - `spanish-neighbourhood-addendum-v1-approved.md`, 10:31 AM MST: seven
 *   everyday street words. Neighbourhood speech, not Mariam's family
 *   language and not a second teaching deck.
 *
 * Scope limits still in force — do NOT extend without owner sign-off:
 * - Only three taught Arabic terms (hello / water / repair). The wider
 *   21-term starter deck is not approved for Act 1.
 * - Spanish is the seven words in STREET_SPANISH and nothing more. They
 *   are not cards: nothing is recorded as practised, and no other named
 *   character says them. Jamilla does not introduce or repeat one.
 * - No Indigenous, religious or political content.
 * - No `cultural:` knowledge ids are marked from here.
 * - Nothing here is Act 2: no region data, map, scene or dialect line.
 *
 * No scene imports.
 */

import { getVocabItem } from '../data/languages.js';

/**
 * The Act 1 deck: a canonical vocabulary id plus Mariam's approved English
 * line for it (lines 1 to 3 of her brief, word for word). Everything else
 * on a card is derived from `data/languages.js`.
 */
const ACT1_DECK = [
  {
    // Approved line 1, greeting.
    id: 'ar_hello',
    mentor: 'mariam',
    caption: 'Marhaba means hello. I grew up on this street. My family still says it at the door, so I do too.',
  },
  {
    // Approved line 2, water.
    id: 'ar_water',
    mentor: 'mariam',
    caption: "Maa' means water. Here in the Sonoran, and in the dry land my family talks about, this is the word you learn first.",
  },
  {
    // Approved line 3, repair.
    id: 'ar_fix',
    mentor: 'mariam',
    caption: 'Islaah means to fix something so it works again. A bike, a gate, a loose chain — same idea.',
  },
];

/**
 * Mariam's three approved English lines (4, 5 and 6 in her brief). She
 * says them only after all three words have been taught. They are
 * foreshadowing, not vocabulary: nothing is recorded as practised, and
 * line 5 opens no travel.
 */
export const MARIAM_LINES = Object.freeze([
  Object.freeze({
    id: 'identity',
    text: "I was born here. My family's stories come from the Levant, on the eastern Mediterranean. Two dry lands, a lot of the same problems: heat, shade, and enough water to keep going.",
  }),
  Object.freeze({
    id: 'world_map',
    text: "When your bike is ready for a bigger map, I can help you find that place. For now, this street is home — and you've already started the language they use there.",
  }),
  Object.freeze({
    id: 'plant_parallel',
    text: 'This desert saves water in its leaves. My grandmother talks about olive trees and a sour red spice called sumac the same way. Different plants, same idea.',
  }),
]);

/**
 * The approved neighbourhood-Spanish street words: the word, a
 * kid-friendly pronunciation, and the English meaning, always shown
 * together. This is the whole approved list.
 */
export const STREET_SPANISH = Object.freeze([
  Object.freeze({ id: 'es_hola', word: 'Hola', pronunciation: 'OH-lah', meaning: 'hello' }),
  Object.freeze({ id: 'es_gracias', word: 'Gracias', pronunciation: 'GRAH-syahs', meaning: 'thank you' }),
  Object.freeze({ id: 'es_por_favor', word: 'Por favor', pronunciation: 'por fah-VOR', meaning: 'please' }),
  Object.freeze({ id: 'es_agua', word: 'Agua', pronunciation: 'AH-gwah', meaning: 'water' }),
  Object.freeze({ id: 'es_sombra', word: 'Sombra', pronunciation: 'SOHM-brah', meaning: 'shade' }),
  Object.freeze({ id: 'es_bici', word: 'Bici', pronunciation: 'BEE-see', meaning: 'bike' }),
  Object.freeze({ id: 'es_adios', word: 'Adiós', pronunciation: 'ah-DYOHS', meaning: 'goodbye' }),
]);

/**
 * The street words Mariam offers. The addendum allows her "one or two";
 * these are the two. The other five are approved for ambient use and are
 * not spoken by anyone yet.
 */
export const MARIAM_STREET_WORDS = Object.freeze(['es_hola', 'es_sombra']);

/** Look up one approved street word. */
export function getStreetWord(id) {
  return STREET_SPANISH.find((w) => w.id === id) || null;
}

/**
 * What Mariam says about a street word: the word, how to say it, and what
 * it means. She presents it as a word people use on this street, never as
 * her own family's language.
 */
export function getStreetWordLine(id) {
  const w = getStreetWord(id);
  if (!w) return null;
  return {
    word: w.word,
    pronunciation: w.pronunciation,
    caption: `${w.word} means ${w.meaning}. It is a word people use on this street.`,
  };
}

/**
 * Mariam's turns once the three words are taught, in order, then round
 * again: her three English lines, then her two street words with the
 * Arabic refreshers between and after them.
 */
const MARIAM_ROUND = Object.freeze([
  { kind: 'line', id: 'identity' },
  { kind: 'line', id: 'world_map' },
  { kind: 'line', id: 'plant_parallel' },
  { kind: 'street', id: 'es_hola' },
  { kind: 'card', id: 'ar_hello' },
  { kind: 'street', id: 'es_sombra' },
  { kind: 'card', id: 'ar_water' },
  { kind: 'card', id: 'ar_fix' },
]);

/**
 * What Mariam does on the next talk.
 *
 * Until each of the three words has been practised she teaches the next
 * one, in order (hello, water, repair), and nothing else. After that she
 * goes round MARIAM_ROUND, one turn per talk.
 *
 * @returns {{kind:'card'|'line'|'street', id:string, teaching:boolean}}
 */
export function nextMariamTurn(state) {
  const practice = state?.languagePractice || {};
  const untaught = LANGUAGE_CARDS.find((card) => !practice[card.id]?.practiced);
  if (untaught) return { kind: 'card', id: untaught.id, teaching: true };
  const n = Math.max(0, Math.floor(state?.mentorTalk?.mariam || 0));
  return { ...MARIAM_ROUND[n % MARIAM_ROUND.length], teaching: false };
}

/** Count one talk with Mariam after the deck, so the next one moves on. */
export function advanceMariamRound(state) {
  const talk = { ...(state?.mentorTalk || {}) };
  talk.mariam = Math.max(0, Math.floor(talk.mariam || 0)) + 1;
  return { ...state, mentorTalk: talk };
}

/** Sentence-case a transliteration so it can open a spoken line. */
function openingForm(transliteration) {
  if (!transliteration) return '';
  return transliteration.charAt(0).toUpperCase() + transliteration.slice(1);
}

/** The approved caption, refused if it does not open with the row's word. */
function captionFor(entry, spoken) {
  if (!entry.caption.startsWith(`${spoken} means `)) {
    throw new Error(
      `languageLayer: the caption for "${entry.id}" must open with "${spoken} means"`,
    );
  }
  return entry.caption;
}

/**
 * Build one card from its canonical row.
 *
 * Throws rather than dropping the card: a missing row is a data-integrity
 * error, and a short deck would otherwise fail silently (the deck-size
 * sentinel in `tests/act1-progress.test.mjs` is the executable half of this
 * rule). The throw is deterministic — if a row is gone, every test and
 * every build-time import fails before anything ships.
 */
function buildCard(entry) {
  const row = getVocabItem(entry.id);
  if (!row) {
    throw new Error(
      `languageLayer: no vocabulary row for "${entry.id}" in data/languages.js`,
    );
  }
  const spoken = openingForm(row.transliteration);
  return {
    id: row.id,
    languageSlot: row.languageCode,
    english: row.englishGloss,
    script: row.script,
    transliteration: row.transliteration,
    // Mariam says the word itself, then her approved English line for it.
    // That line opens with the word as it is written in the row, so the
    // caption cannot drift from the vocabulary (checked at build time).
    spokenScript: row.script,
    spokenTransliteration: spoken,
    caption: captionFor(entry, spoken),
    mentor: entry.mentor,
  };
}

/**
 * Act 1 language cards. `id` is the term id; `spoken*` is the line Mariam
 * says; `script`/`transliteration`/`english` are the word she teaches.
 */
export const LANGUAGE_CARDS = ACT1_DECK.map(buildCard);

/**
 * Ids used while these three cards were English placeholders. Kept so saved
 * practice records and older callers still resolve to the right card.
 */
const LEGACY_CARD_IDS = {
  placeholder_hello: 'ar_hello',
  placeholder_water: 'ar_water',
  placeholder_repair: 'ar_fix',
};

/** Resolve a card by its id (or the placeholder id it used to have). */
export function getLanguageCard(id) {
  const resolved = LEGACY_CARD_IDS[id] || id;
  return LANGUAGE_CARDS.find((card) => card.id === resolved) || null;
}

/**
 * Record one practice of a term.
 *
 * The returned `message` is what the dialog shows: Arabic script, the
 * transliteration, then the English caption — rank 1 never hides the script.
 */
export function practiceLanguageTerm(state, id) {
  const card = getLanguageCard(id);
  if (!card) return { state, ok: false, message: 'That word card is not in the practice deck.' };
  const practice = { ...(state?.languagePractice || {}) };
  const prev = practice[card.id] || { seen: 0, practiced: 0 };
  practice[card.id] = {
    seen: prev.seen + 1,
    practiced: prev.practiced + 1,
    languageSlot: card.languageSlot,
  };
  return {
    state: { ...state, languagePractice: practice },
    ok: true,
    card,
    message: `${card.script} — ${card.transliteration} — ${card.english}. ${card.caption}`,
  };
}

/** The line Mariam speaks for a card, with transliteration and caption. */
export function getMentorLine(id) {
  const card = getLanguageCard(id);
  if (!card) return null;
  return {
    script: card.spokenScript,
    transliteration: card.spokenTransliteration,
    caption: card.caption,
    languageSlot: card.languageSlot,
  };
}
