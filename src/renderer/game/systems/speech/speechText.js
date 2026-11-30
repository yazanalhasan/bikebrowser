/**
 * What the voice says, as opposed to what the screen shows.
 *
 * Owner report, 2026-11-28: the reader says "t superscript 2" where a
 * child needs "t squared", and it reads icons aloud — an open-book
 * emoji becomes "open book" in the middle of a sentence.
 *
 * ONE normalizer, and every speak call goes through it. There were
 * three speech paths before this: `npcSpeech.speak` (which normalised
 * units and nothing else), `accessibility/speechEngine.speak` (which
 * normalised nothing) and `audioLanguageSystem` (which called
 * `synth.speak` directly). A rule that only one of three paths obeys
 * is not a rule.
 *
 * Nothing here changes what is DRAWN. `toSpeech` is called on the way
 * into the speech engine and nowhere else.
 *
 * Order matters and is deliberate:
 *   1. markup and icons go first, so later rules see plain text;
 *   2. compound units (m/s², g/cm³) before their parts;
 *   3. powers;
 *   4. bare units and symbols;
 *   5. ranges, last, so "1-5" is not eaten by a minus-sign rule.
 */

/** Pictographs, dingbats, arrows — anything that is a picture. */
const PICTOGRAPH = new RegExp(
  '[\\u{1F300}-\\u{1FAFF}\\u{2600}-\\u{27BF}\\u{1F000}-\\u{1F0FF}'
  // Regional indicators (flags) sit BELOW the pictograph block, so
  // a flag in front of a vocabulary word was read out loud.
  + '\\u{1F1E6}-\\u{1F1FF}'
  + '\\u{2B00}-\\u{2BFF}\\u{2B50}\\u{FE0F}\\u{200D}\\u{20E3}'
  + '\\u{E0020}-\\u{E007F}]',
  'gu',
);

/** Subscript digits, for "H₂O" and "CO₂". */
const SUBSCRIPT = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
};

/** Greek letters a child meets in Act 1, in words. */
const GREEK = {
  'ΔL': 'change in length',
  'ΔT': 'change in temperature',
  'ΔV': 'change in volume',
  'Δ': 'change in',
  // On its own it is the letter: "μ = 0.3" is the coefficient of
  // friction, "mu". As a unit prefix ("5 μm") it is handled before
  // this table is reached.
  'μ': 'mu',
  'Ω': 'ohms',
  'π': 'pi',
};

/** Superscript digits, for "x²" and for "10⁻⁶". */
const SUPER = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  '⁻': '-', '⁺': '+',
};

const POWER_WORD = { 2: 'squared', 3: 'cubed' };

/** Units a μ prefix is written in front of. */
const MICRO_UNIT = {
  m: 'micrometer', g: 'microgram', s: 'microsecond', L: 'microliter', l: 'microliter',
};

/** "-3.5" reads as "minus three point five", not "dash 3.5". */
export function speakSignedNumber(value) {
  const text = String(value);
  return text.startsWith('-') ? `minus ${text.slice(1)}` : text;
}

/** A unit's spoken name. */
const UNIT_WORDS = {
  mAh: 'milliamp hours',
  Ah: 'amp hours',
  Wh: 'watt hours',
  mV: 'millivolts',
  V: 'volts',
  mA: 'milliamps',
  A: 'amps',
  W: 'watts',
  Hz: 'hertz',
  mm: 'millimeters',
  cm: 'centimeters',
  km: 'kilometers',
  kg: 'kilograms',
  mg: 'milligrams',
  g: 'grams',
  mL: 'milliliters',
  ml: 'milliliters',
  L: 'liters',
  N: 'newtons',
  J: 'joules',
  MPa: 'megapascals',
  GPa: 'gigapascals',
  kPa: 'kilopascals',
  Pa: 'pascals',
};

function numberUnit(_match, value, unit) {
  return `${speakSignedNumber(value)} ${UNIT_WORDS[unit] || unit}`;
}

/** The end of a unit token: not followed by another letter or digit. */
const UNIT_END = '(?![A-Za-z0-9])';

/**
 * Turn displayed text into text a voice can read.
 *
 * @param {string} text
 * @returns {string}
 */
export function toSpeech(text) {
  if (text == null) return '';
  let out = String(text);

  // ── 1. markup, icons and separators ──────────────────────────────
  out = out
    .replace(/<sup>\s*([^<]*?)\s*<\/sup>/gi, (_, inner) => `^${inner}`)
    .replace(/<\/?[a-z][^>]*>/gi, ' ')
    .replace(PICTOGRAPH, ' ')
    // Arrows read as words; a bare bullet is a pause, not a word.
    .replace(/[→➡⇒]/g, ' then ')
    .replace(/[←⬅⇐]/g, ' back to ')
    .replace(/↔/g, ' and ')
    .replace(/[•·‣▪]/g, ', ');

  // ── chemistry, before the power rule ────────────────────────────
  //
  // A charge is not a power: K⁺ is "K plus", not "K to the power of".
  // Ca²⁺ is "Ca 2 plus" — the owner asked for kid-friendly, so the
  // symbol is read as it is written rather than expanded to
  // "calcium". Subscripts are just digits: H₂O is "H 2 O".
  //
  // The charge can follow a subscript or a bracket as well as a bare
  // symbol: CO₃²⁻ is "CO 3 2 minus". Without that the ²⁻ fell through
  // to the power rule and a child heard "CO 3 squared-".
  // The electron first. It is a lowercase e, so the element rule below
  // (which wants a capital) never saw it and "2e⁻" came out "2e^-".
  out = out.replace(/(^|[^A-Za-z])(\d?)\s*e\s*⁻/g,
    (_, pre, n) => `${pre}${n ? `${n} ` : ''}e minus`);
  // A square bracket closes a complex ion the way a round one closes a
  // group: [Cu(NH₃)₄]²⁺ ends "2 plus". It used to fall through to the
  // power rule and be read "squared+" (review SHOULD, 2026-11-28).
  // A bracket can carry its own subscript before the charge:
  // Al(OH)₄⁻ is "Al(OH) 4 minus", not "Al(OH) 4 ^-".
  out = out
    .replace(/([A-Z][a-z]?[₀-₉]*|[)\]][₀-₉]*)\s*([²³¹⁴-⁹]?)\s*⁺/g,
      (_, el, n) => `${el} ${n ? `${SUPER[n]} ` : ''}plus`)
    .replace(/([A-Z][a-z]?[₀-₉]*|[)\]][₀-₉]*)\s*([²³¹⁴-⁹]?)\s*⁻(?![¹²³⁰⁴-⁹])/g,
      (_, el, n) => `${el} ${n ? `${SUPER[n]} ` : ''}minus`)
    .replace(/([A-Za-z)])([₀-₉]+)/g,
      (_, before, digits) => `${before} ${[...digits]
        .map((d) => SUBSCRIPT[d]).join('')} `);

  // μ in front of a unit is a prefix, not a letter: "5 μm" is "5
  // micrometers", not "5 micro m". U+00B5 (the micro sign) and U+03BC
  // (Greek mu) look identical and both turn up.
  out = out
    .replace(/µ/g, 'μ')
    .replace(/(\d+(?:\.\d+)?)\s*μ(m|g|s|L|l)(?![A-Za-z])/g,
      (_, n, u) => `${n} ${MICRO_UNIT[u]}${Number(n) === 1 ? '' : 's'}`);

  // Greek letters, longest first so ΔL beats Δ.
  for (const [sym, words] of Object.entries(GREEK)) {
    out = out.split(sym).join(` ${words} `);
  }

  // Superscript characters become ^n so one power rule handles both.
  out = out.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (run) => `^${
    [...run].map((ch) => SUPER[ch] ?? ch).join('')}`);

  // ── 2. compound units, before their parts ────────────────────────
  out = out
    .replace(new RegExp(`\\bkg\\s*/\\s*m\\^?3${UNIT_END}`, 'gi'),
      'kilograms per cubic meter')
    .replace(new RegExp(`\\bg\\s*/\\s*cm\\^?3${UNIT_END}`, 'gi'),
      'grams per cubic centimeter')
    .replace(new RegExp(`\\bm\\s*/\\s*s\\^?2${UNIT_END}`, 'gi'),
      'meters per second squared')
    .replace(new RegExp(`\\bm\\s*/\\s*s${UNIT_END}`, 'gi'), 'meters per second')
    .replace(new RegExp(`\\bkm\\s*/\\s*h${UNIT_END}`, 'gi'),
      'kilometers per hour')
    .replace(new RegExp(`\\bN\\s*/\\s*m\\^?2${UNIT_END}`, 'g'),
      'newtons per square meter')
    .replace(new RegExp(`\\bper\\s+cm\\^?3${UNIT_END}`, 'gi'),
      'per cubic centimeter')
    .replace(new RegExp(`\\bper\\s+m\\^?3${UNIT_END}`, 'gi'), 'per cubic meter')
    .replace(new RegExp(`\\bcm\\^?3${UNIT_END}`, 'gi'), 'cubic centimeters')
    .replace(new RegExp(`\\bm\\^?3${UNIT_END}`, 'gi'), 'cubic meters')
    .replace(new RegExp(`\\bmm\\^?2${UNIT_END}`, 'gi'), 'square millimeters')
    .replace(new RegExp(`\\bcm\\^?2${UNIT_END}`, 'gi'), 'square centimeters')
    .replace(new RegExp(`\\bm\\^?2${UNIT_END}`, 'gi'), 'square meters')
    .replace(/\b10\s*\^\s*-\s*6\s*\/\s*K\b/gi, '10 to the minus 6 per kelvin');

  // ── 3. powers on anything else: t^2, x^3, 5^4 ────────────────────
  out = out.replace(/([A-Za-z0-9)\]])\s*\^\s*(-?\d+)/g, (_, base, exp) => {
    const n = Number(exp);
    if (POWER_WORD[n]) return `${base} ${POWER_WORD[n]}`;
    return `${base} to the power of ${speakSignedNumber(exp)}`;
  });

  // ── 4. symbols, fractions and bare units ─────────────────────────
  out = out
    .replace(/½/g, ' one half ')
    .replace(/¼/g, ' one quarter ')
    .replace(/¾/g, ' three quarters ')
    .replace(/⅓/g, ' one third ')
    .replace(/⅔/g, ' two thirds ')
    .replace(/×/g, ' times ')
    .replace(/÷/g, ' divided by ')
    .replace(/≈|~/g, ' about ')
    .replace(/≥/g, ' greater than or equal to ')
    .replace(/≤/g, ' less than or equal to ')
    .replace(/±/g, ' plus or minus ')
    .replace(/−/g, ' minus ')
    .replace(/\s=\s/g, ' equals ')
    // A fraction inside a formula: "F/A", "1/2 g t^2".
    .replace(/(\b[A-Za-z0-9]+)\s*\/\s*([A-Za-z0-9]+\b)/g,
      (m, a, b) => ((UNIT_WORDS[a] && UNIT_WORDS[b]) ? m : `${a} divided by ${b}`))
    // The trailing stop goes with it: `\\bvs\\.?\\b` left "versus."
    .replace(/\bvs\.(?=\s|$)|\bvs\b/gi, 'versus')
    .replace(/\bBMS\b/g, 'battery management system')
    .replace(/\bPSI\b/g, 'pounds per square inch')
    .replace(/\bUTM\b/g, 'universal testing machine')
    .replace(/\bpH\b/g, 'p H')
    .replace(/(^|[^\w])(-?\d+(?:\.\d+)?)\s*°\s*C\b/g,
      (_, pre, v) => `${pre}${speakSignedNumber(v)} degrees Celsius`)
    .replace(/(^|[^\w])(-?\d+(?:\.\d+)?)\s*°\s*F\b/g,
      (_, pre, v) => `${pre}${speakSignedNumber(v)} degrees Fahrenheit`)
    .replace(/°\s*C\b/g, ' degrees Celsius')
    .replace(/°\s*F\b/g, ' degrees Fahrenheit')
    .replace(/\b(-?\d+(?:\.\d+)?)\s*%/g, (_, v) => `${speakSignedNumber(v)} percent`)
    .replace(/%/g, ' percent ')
    .replace(new RegExp(
      `\\b(-?\\d+(?:\\.\\d+)?)\\s*(${Object.keys(UNIT_WORDS).join('|')})${UNIT_END}`,
      'g',
    ), numberUnit);

  // ── 5. ranges, last ──────────────────────────────────────────────
  // "1-5" is a range a child hears as "one to five". Done after the
  // minus rules so a real minus sign is not swallowed.
  out = out.replace(/(\d)\s*[-–]\s*(\d)/g, '$1 to $2');

  // A leading ASCII "-5" is a sign, and a voice reads a bare hyphen
  // as nothing at all. After the range rule, so "1-5" is safe.
  out = out.replace(/(^|[\s(])-(\d)/g, '$1minus $2');

  return out.replace(/\s{2,}/g, ' ').trim();
}

/**
 * Icons out, nothing else touched.
 *
 * For vocabulary in another language: the full normalizer would read
 * "N" as "newtons" and "g" as "grams" in the middle of a Spanish or
 * Arabic word, so the language system gets this instead. The owner's
 * first rule — never read an icon aloud — still applies to it.
 *
 * @param {string} text
 * @returns {string}
 */
export function stripPictographs(text) {
  if (text == null) return '';
  return String(text).replace(PICTOGRAPH, ' ').replace(/\s{2,}/g, ' ').trim();
}

/** The old name, kept so existing imports keep working. */
export const normalizeSpeechText = toSpeech;
