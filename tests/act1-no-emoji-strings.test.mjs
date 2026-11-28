/**
 * No pictograph stands next to words in the game's own strings.
 *
 * arc.md §4: no emoji stand-ins. A glyph beside words inside one
 * string is a picture the game did not draw — it renders as a box on
 * any font that lacks it, it cannot be styled, and it is what the
 * review has been counting across four rounds ("129 strings left",
 * "138 strings in 32 files").
 *
 * The runtime census in tests/e2e-prod/no-glyph-stand-ins.spec.js
 * checks what a child can actually see, which is the stronger test —
 * but it can only see the states it visits. This one reads the source,
 * so a glyph in a quest the suite never opens is caught too.
 *
 * 182 mixed strings were removed on 2026-11-28. The floor is zero.
 *
 * Glyph-ONLY strings are a different thing and are counted, not
 * banned: they are `icon:` fields feeding DOM chips, and replacing
 * them needs art or an icon component rather than a deletion. The
 * count is pinned so the number cannot creep up while that is open.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const root = new URL('../', import.meta.url);

/** Where the game's own code lives. */
const GAME_DIRS = ['src/renderer/game/', 'src/game/'];

/**
 * Pictographs, arrows and dingbats — the characters that get used as
 * stand-in art. Deliberately not "every non-ASCII character": the
 * degree sign in "200 °C", the superscript in "cm³" and the en dash
 * are typography, not pictures.
 */
const GLYPH = new RegExp(
  '[\\u{1F300}-\\u{1FAFF}\\u{2600}-\\u{27BF}\\u{1F000}-\\u{1F0FF}'
  + '\\u{2190}-\\u{21FF}\\u{2B00}-\\u{2BFF}\\u{2B50}\\u{FE0F}\\u{200D}\\u{20E3}]',
  'u',
);

/** A single-quoted, double-quoted or template string on one line. */
const STRING = /('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)/g;

/** Glyph-only strings left in the game, as of 2026-11-28. */
const KNOWN_ICON_FIELDS = 418;

function sourceFiles(dir, out = []) {
  for (const name of readdirSync(new URL(dir, root))) {
    const rel = `${dir}${name}`;
    if (statSync(new URL(rel, root)).isDirectory()) sourceFiles(`${rel}/`, out);
    else if (/\.(js|jsx)$/.test(name)) out.push(rel);
  }
  return out;
}

function census() {
  const mixed = [];
  let iconOnly = 0;
  for (const dir of GAME_DIRS) {
    for (const rel of sourceFiles(dir)) {
      const src = readFileSync(new URL(rel, root), 'utf8');
      src.split('\n').forEach((line, i) => {
        const trimmed = line.trim();
        // Comments explain the rule; they are allowed to quote it.
        if (trimmed.startsWith('//') || trimmed.startsWith('*')
          || trimmed.startsWith('/*')) return;
        for (const lit of line.match(STRING) || []) {
          const body = lit.slice(1, -1);
          if (!GLYPH.test(body)) continue;
          if (/[A-Za-z]{2}/.test(body)) {
            mixed.push(`${rel}:${i + 1}  ${body.slice(0, 48)}`);
          } else {
            iconOnly += 1;
          }
        }
      });
    }
  }
  return { mixed, iconOnly };
}

test('no string mixes a pictograph with words', () => {
  const { mixed } = census();
  assert.deepEqual(mixed, [],
    `${mixed.length} strings still carry a glyph beside words (was 182)`);
});

test('the glyph-only icon fields are not growing', () => {
  const { iconOnly } = census();
  assert.ok(iconOnly <= KNOWN_ICON_FIELDS,
    `${iconOnly} glyph-only strings, up from ${KNOWN_ICON_FIELDS} — these feed `
    + 'DOM chips and need art or an icon component, not more of them');
  if (iconOnly < KNOWN_ICON_FIELDS) {
    assert.fail(`${iconOnly} glyph-only strings now (was ${KNOWN_ICON_FIELDS}) — `
      + 'lower KNOWN_ICON_FIELDS to hold the ground that was gained');
  }
});

test('the census can actually see a glyph', () => {
  // The rule reads source with a regex, and a regex that matches
  // nothing passes every file. This proves it matches.
  assert.ok(GLYPH.test('\u{1F6B2} Bike'), 'a pictograph must be caught');
  assert.ok(GLYPH.test('← Back'), 'an arrow must be caught');
  assert.ok(!GLYPH.test('200 °C'), 'the degree sign is typography');
  assert.ok(!GLYPH.test('10 cm³ uniform'), 'a superscript is typography');
  assert.ok(!GLYPH.test('Mesquite — the tough one'), 'an em dash is typography');
});
