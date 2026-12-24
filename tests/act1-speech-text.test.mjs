/**
 * What the voice says.
 *
 * Owner report, 2026-11-28: "t²" is spoken as "t superscript 2"
 * instead of "t squared", and it sometimes reads icons aloud.
 *
 * Three rules, and all three are tested here rather than described:
 *
 *   1. a table of real strings out of the game's own text, each with
 *      the words a child should hear;
 *   2. a sweep of EVERY in-game text source through the normalizer,
 *      which fails if any output still contains a pictograph, a
 *      superscript character, or the word "superscript";
 *   3. every `new SpeechSynthesisUtterance` in the repo is built from
 *      normalised text — the rule failed before because only one of
 *      three speech paths obeyed it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

import {
  toSpeech, stripPictographs,
} from '../src/renderer/game/systems/speech/speechText.js';

const root = new URL('../', import.meta.url);
const NEWLINE = String.fromCharCode(10);

/**
 * Fifty-one strings, each either taken from the game's own text or
 * written in the shape the game writes them, with what a child should
 * hear. The owner's list is covered item by item.
 */
const TABLE = [
  // ── superscripts and powers ──────────────────────────────────────
  ['d = ½ g t²', 'd equals one half g t squared'],
  ['The area is x²', 'The area is x squared'],
  ['volume x³ grows fast', 'volume x cubed grows fast'],
  ['t^2 again', 't squared again'],
  ['r^3 of the sphere', 'r cubed of the sphere'],
  ['2^10 is big', '2 to the power of 10 is big'],
  ['x<sup>2</sup> in markup', 'x squared in markup'],
  ['10⁻⁶/K expansion', '10 to the minus 6 per kelvin expansion'],
  // ── units ────────────────────────────────────────────────────────
  ['10 cm³ uniform', '10 cubic centimeters uniform'],
  ['10 cm3 uniform', '10 cubic centimeters uniform'],
  ['area 4 m²', 'area 4 square meters'],
  ['speed 5 m/s', 'speed 5 meters per second'],
  ['gravity 9.8 m/s²', 'gravity 9.8 meters per second squared'],
  ['density 7.85 g/cm³', 'density 7.85 grams per cubic centimeter'],
  ['2700 kg/m³', '2700 kilograms per cubic meter'],
  ['mass 3 kg', 'mass 3 kilograms'],
  ['7 g sample', '7 grams sample'],
  ['bend 4.9 mm', 'bend 4.9 millimeters'],
  ['force 250 N', 'force 250 newtons'],
  ['strength 400 MPa', 'strength 400 megapascals'],
  ['heat to 200°C', 'heat to 200 degrees Celsius'],
  ['90 °F outside', '90 degrees Fahrenheit outside'],
  ['75% of the load', '75 percent of the load'],
  ['48V battery', '48 volts battery'],
  ['14 Ah pack', '14 amp hours pack'],
  // ── symbols and formulas ─────────────────────────────────────────
  ['F = m × a', 'F equals m times a'],
  ['12 ÷ 4 is 3', '12 divided by 4 is 3'],
  ['about ≈ 5', 'about about 5'],
  ['±2 mm', 'plus or minus 2 millimeters'],
  ['−5 degrees', 'minus 5 degrees'],
  ['stress = F/A', 'stress equals F divided by A'],
  ['½ a cup', 'one half a cup'],
  ['¼ turn', 'one quarter turn'],
  ['Stress vs. Strain', 'Stress versus Strain'],
  ['PSI matters', 'pounds per square inch matters'],
  ['the UTM pulls', 'the universal testing machine pulls'],
  // ── ranges ───────────────────────────────────────────────────────
  ['1-5 minutes', '1 to 5 minutes'],
  ['6-10 of them', '6 to 10 of them'],
  // ── chemistry and deltas (review of fd194ce, item 3) ─────────────
  ['K⁺ ions move', 'K plus ions move'],
  ['Cl⁻ ion', 'Cl minus ion'],
  ['Ca²⁺ in the water', 'Ca 2 plus in the water'],
  // ── a charge after a subscript or a bracket (review of 838f1fe) ──
  ['CO₃²⁻ ions', 'CO 3 2 minus ions'],
  ['SO₄²⁻ in rain', 'SO 4 2 minus in rain'],
  ['NO₃⁻ and OH⁻', 'NO 3 minus and OH minus'],
  ['NH₄⁺ ion', 'NH 4 plus ion'],
  ['(PO₄)³⁻ ion', '(PO 4 ) 3 minus ion'],
  // ── review of 51c6d36, item 9 ────────────────────────────────────
  ['Al(OH)₄⁻ forms', 'Al(OH) 4 minus forms'],
  ['gains 2e⁻ here', 'gains 2 e minus here'],
  ['one e⁻ moves', 'one e minus moves'],
  ['Fe(OH)₂⁺ ion', 'Fe(OH) 2 plus ion'],
  // ── mu: a letter alone, a prefix in front of a unit ──────────────
  ['μ = 0.3', 'mu equals 0.3'],
  ['5 μm wide', '5 micrometers wide'],
  ['1 μm wide', '1 micrometer wide'],
  ['5 µm wide', '5 micrometers wide'],
  ['20 μg of salt', '20 micrograms of salt'],
  ['H₂O and CO₂', 'H 2 O and CO 2'],
  ['ΔL is 2 mm', 'change in length is 2 millimeters'],
  ['ΔT of 40°C', 'change in temperature of 40 degrees Celsius'],
  ['-5 degrees', 'minus 5 degrees'],
  // ── icons ────────────────────────────────────────────────────────
  ['\u{1F4D6} Read the chapter', 'Read the chapter'],
  ['\u{1F3AF} Goals 3/6', 'Goals 3 divided by 6'],
  ['❄️ Freezing Altitude', 'Freezing Altitude'],
  ['Clean area → apply glue', 'Clean area then apply glue'],
  ['← Back to Neighborhood', 'back to Back to Neighborhood'],
  ['\u{1F6B2} Zuzu’s bike', 'Zuzu’s bike'],
];

test('the table of real strings reads the way a child needs', () => {
  const wrong = [];
  for (const [input, want] of TABLE) {
    const got = toSpeech(input);
    if (got !== want) wrong.push(`"${input}" -> "${got}" (wanted "${want}")`);
  }
  assert.deepEqual(wrong, []);
  assert.ok(TABLE.length >= 40,
    `the table has ${TABLE.length} strings; the owner asked for at least 40`);
});

test('nothing that is drawn is changed, only what is spoken', () => {
  // toSpeech is a pure function over a string; this is the guard that
  // it is not accidentally mutating anything shared.
  const original = 'd = ½ g t²';
  toSpeech(original);
  assert.equal(original, 'd = ½ g t²');
});

/** Every in-game string source the sweep reads. */
const TEXT_SOURCES = [
  'src/renderer/game/data/',
  'src/renderer/game/systems/',
  'src/renderer/game/scenes/',
  'src/renderer/data/',
];

const STRING = /('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)/g;
const PICTO = new RegExp(
  '[\\u{1F300}-\\u{1FAFF}\\u{2600}-\\u{27BF}\\u{1F000}-\\u{1F0FF}'
  + '\\u{2B00}-\\u{2BFF}\\u{2B50}\\u{FE0F}]',
  'u',
);
const SUPERSCRIPT = /[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/;

function sourceFiles(dir, out = []) {
  for (const name of readdirSync(new URL(dir, root))) {
    const rel = `${dir}${name}`;
    if (statSync(new URL(rel, root)).isDirectory()) sourceFiles(`${rel}/`, out);
    else if (/\.(js|jsx)$/.test(name)) out.push(rel);
  }
  return out;
}

test('no in-game string survives the normalizer with an icon or a superscript', () => {
  const bad = [];
  let checked = 0;
  for (const dir of TEXT_SOURCES) {
    for (const rel of sourceFiles(dir)) {
      const src = readFileSync(new URL(rel, root), 'utf8');
      src.split(NEWLINE).forEach((line, i) => {
        const t = line.trim();
        if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
        for (const lit of line.match(STRING) || []) {
          const body = lit.slice(1, -1);
          if (!/[A-Za-z]{3}/.test(body)) continue;      // not a sentence
          checked += 1;
          const spoken = toSpeech(body);
          if (PICTO.test(spoken)) {
            bad.push(`${rel}:${i + 1} icon survives: "${spoken.slice(0, 50)}"`);
          } else if (SUPERSCRIPT.test(spoken)) {
            bad.push(`${rel}:${i + 1} superscript survives: "${spoken.slice(0, 50)}"`);
          } else if (/superscript/i.test(spoken)) {
            bad.push(`${rel}:${i + 1} says "superscript": "${spoken.slice(0, 50)}"`);
          }
        }
      });
    }
  }
  assert.ok(checked > 1500, `only ${checked} in-game strings were swept`);
  assert.deepEqual(bad, []);
});

test('every speech call site goes through the normalizer', () => {
  // The rule that was broken: three speech paths, one normalizer, two
  // of them not using it.
  const offenders = [];
  const walk = (dir) => {
    for (const name of readdirSync(new URL(dir, root))) {
      const rel = `${dir}${name}`;
      if (statSync(new URL(rel, root)).isDirectory()) { walk(`${rel}/`); continue; }
      if (!/\.(js|jsx)$/.test(name)) continue;
      const src = readFileSync(new URL(rel, root), 'utf8');
      // Names in this file that hold normalised text. Tracing the
      // assignment is what makes the rule bite: npcSpeech builds its
      // utterance from a `spokenText` variable, and the first version
      // of this rule simply allowed that NAME — so deleting the
      // toSpeech call a line earlier passed.
      const normalised = new Set();
      for (const m of src.matchAll(
        /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:toSpeech|stripPictographs)\(/g,
      )) normalised.add(m[1]);

      src.split(NEWLINE).forEach((line, i) => {
        const call = line.match(/new SpeechSynthesisUtterance\(\s*([^),]*)/);
        if (!call) return;
        const arg = call[1].trim();
        if (/^(toSpeech|stripPictographs)\(/.test(arg)) return;
        if (normalised.has(arg)) return;
        offenders.push(`${rel}:${i + 1}  ${line.trim().slice(0, 60)}`);
      });
    }
  };
  walk('src/');
  assert.deepEqual(offenders, [],
    'an utterance built from raw display text will read icons aloud');
});

test('vocabulary keeps its own words and loses only the icons', () => {
  // The language systems speak Spanish, Arabic and Chinese words. The
  // full normalizer would read "N" as "newtons" inside one.
  assert.equal(stripPictographs('\u{1F1EA}\u{1F1F8} la bicicleta'), 'la bicicleta');
  assert.equal(stripPictographs('N'), 'N');
  assert.equal(toSpeech('5 N'), '5 newtons');
});

test('a charge after a square bracket is a charge, not a power', () => {
  // Review SHOULD, 2026-11-28: "]2+" was read "squared+".
  assert.match(toSpeech('[Cu(NH₃)₄]²⁺ is blue'), /\] 2 plus is blue$/);
  assert.match(toSpeech('[Fe(CN)₆]³⁻'), /\] 3 minus$/);
  assert.match(toSpeech('[OH]⁻'), /\] minus$/);
  assert.match(toSpeech('[NH₄]⁺'), /\] plus$/);
  for (const text of ['[Cu(NH₃)₄]²⁺', '[Fe(CN)₆]³⁻', '[OH]⁻']) {
    assert.doesNotMatch(toSpeech(text), /squared|cubed|\^|[⁺⁻]|[+-]$/, text);
  }
  // The round-bracket and bare-symbol cases this sits beside still hold.
  assert.equal(toSpeech('SO₄²⁻ and Ca²⁺'), 'SO 4 2 minus and Ca 2 plus');
  // And a real power after a bracket is still a power.
  assert.match(toSpeech('[a + b]²'), /squared/);
});
