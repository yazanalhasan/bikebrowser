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

/** A literal newline, kept in a constant so the generators that
 * write this file cannot mangle the escape. */
const NEWLINE = String.fromCharCode(10);

/**
 * Glyph-only strings left in the game.
 *
 * 413 on 2026-11-28. 422 on 2026-11-29 (P4): the HUD buttons and toast
 * marks stopped being glyphs typed into the markup and became named
 * slots in ui/hudIcons.js (HUD_SLOTS), so 8 lines left the JSX count
 * below (71 to 63) and the same glyphs are listed here once, as the
 * stand-in each slot shows until its painted icon is approved. That is
 * a move, not growth: no new glyph reaches a child.
 *
 * 422 to 428 (Act 2 slice 1, Altiplano): 3 item `icon` stand-ins (each
 * with a painted 32x32 HUD icon already mapped in HUD_ICON_ART) and 3
 * world-map location/travel icon fields that follow the existing
 * WORLD_LOCATIONS pattern. Nothing mixes a glyph with words.
 */
const KNOWN_ICON_FIELDS = 428;

/**
 * Blank out the regex literals in a line, keeping its length.
 *
 * A glyph inside a regex is a rule ABOUT glyphs — the speech
 * normalizer is made of them — so it must not be counted. The first
 * attempt skipped the whole LINE whenever it saw `.replace(/`, which
 * let `<span>GLYPH ... .replace(/x/g, '')</span>` through (review of
 * fd194ce, item 4).
 *
 * Written as a scanner rather than a regex: a regex that matches
 * regex literals needs escaping that no generator survives, and this
 * needs none.
 */
function blankRegexLiterals(line) {
  const chars = [...line];
  const out = [...line];
  // A `/` starts a regex only where a VALUE may start.
  // No '<' or '>': in JSX a '/' after '<' is a closing tag, and
  // treating `</span>` as the start of a regex swallowed the rest
  // of the line — including the regex that was actually there.
  const opensValue = (ch) => '(,=:[!&|?{};+*%~^'.includes(ch);
  let i = 0;
  while (i < chars.length) {
    if (chars[i] !== '/') { i += 1; continue; }
    if (chars[i + 1] === '/' || chars[i + 1] === '*') break;   // a comment
    let before = i - 1;
    while (before >= 0 && chars[before] === ' ') before -= 1;
    if (before >= 0 && !opensValue(chars[before])) { i += 1; continue; }

    let j = i + 1;
    let inClass = false;
    let closed = -1;
    while (j < chars.length) {
      const c = chars[j];
      if (c === '\\') { j += 2; continue; }
      if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      else if (c === '/' && !inClass) { closed = j; break; }
      j += 1;
    }
    if (closed < 0) { i += 1; continue; }
    let end = closed + 1;
    while (end < chars.length && 'dgimsuvy'.includes(chars[end])) end += 1;
    for (let k = i; k < end; k += 1) out[k] = ' ';
    i = end;
  }
  return out.join('');
}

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

/**
 * Render sites that paste an `icon` field into a label.
 *
 * This is how "Deep Water" reached the screen as "🌊 Deep Water"
 * weeks after the label itself was cleaned: obstacleSystem drew
 * `${obs.icon} ${obs.label}`, and a census of string LITERALS cannot
 * see a template that glues two fields together at draw time.
 *
 * The icon fields themselves are counted above as debt. What this
 * forbids is gluing one onto text a child reads.
 */
const ICON_IN_TEMPLATE = /`[^`]*\$\{[^}]*icon[^}]*\}[^`]*`/;

test('no label is built by pasting an icon field onto words', () => {
  const offenders = [];
  for (const dir of GAME_DIRS) {
    for (const rel of sourceFiles(dir)) {
      const src = readFileSync(new URL(rel, root), 'utf8');
      src.split(NEWLINE).forEach((line, i) => {
        const t = line.trim();
        if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
        if (!ICON_IN_TEMPLATE.test(line)) return;
        offenders.push(`${rel}:${i + 1}  ${t.slice(0, 60)}`);
      });
    }
  }
  assert.deepEqual(offenders, [],
    'an icon field pasted into a label puts a pictograph on screen');
});

/**
 * Glyphs outside string literals — JSX text, mostly.
 *
 * `<span>🎯 Goals {done}/{total}</span>` is not a string literal, so
 * the sweep above walked straight past it while the chip sat on the
 * screen in every scene.
 */
/**
 * Glyphs in JSX markup, as of 2026-11-28.
 *
 * 71 of them, almost all inventory and shop chips in GameContainer
 * that render an `icon` field. They are real — a child sees them —
 * but they are the same debt as the icon fields themselves, and
 * replacing them needs an icon component and art rather than a
 * deletion that leaves a blank chip. The ones the owner named by
 * sight (the Goals chip, the Zuzubucks coins, the obstacle labels,
 * START TEST) are gone.
 *
 * Pinned, so the number can only come down. 71, then 63 on 2026-11-29
 * when the HUD buttons went through <HudIcon> (see KNOWN_ICON_FIELDS).
 */
const KNOWN_JSX_GLYPHS = 63;

test('no pictograph sits in JSX text', () => {
  const offenders = [];
  for (const dir of GAME_DIRS) {
    for (const rel of sourceFiles(dir)) {
      const src = readFileSync(new URL(rel, root), 'utf8');
      src.split(NEWLINE).forEach((line, i) => {
        const t = line.trim();
        if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
        if (!GLYPH.test(line)) return;
        // Blank out the string literals AND the regex literals; a
        // glyph that survives is in the markup itself. A glyph inside
        // a regex is a rule ABOUT glyphs — the speech normalizer is
        // full of them — and counting those made the rule argue with
        // its own enforcement.
        // Strings and regex literals both blanked; a glyph that
        // survives is in the markup itself.
        const rest = blankRegexLiterals(line)
          .replace(STRING, (m) => ' '.repeat(m.length));
        if (GLYPH.test(rest)) offenders.push(`${rel}:${i + 1}  ${t.slice(0, 60)}`);
      });
    }
  }
  assert.ok(offenders.length <= KNOWN_JSX_GLYPHS,
    `${offenders.length} pictographs in JSX markup, up from `
    + `${KNOWN_JSX_GLYPHS}: ${offenders.slice(0, 6).join(' | ')}`);
  if (offenders.length < KNOWN_JSX_GLYPHS) {
    assert.fail(`${offenders.length} now (was ${KNOWN_JSX_GLYPHS}) — lower `
      + 'KNOWN_JSX_GLYPHS to hold the ground that was gained');
  }
});

test('a glyph beside a regex on one line is still caught', () => {
  // The review's probe. The old rule skipped any line holding
  // `.replace(/`, so this passed with a pictograph in the markup.
  const probe = "<span>\u{1F3AF} Goals {n}</span> {x.replace(/a/g, '')}";
  const blanked = blankRegexLiterals(probe);
  assert.ok(GLYPH.test(blanked),
    'the glyph in the JSX text must survive the blanking');
  assert.ok(!/a\/g/.test(blanked), 'the regex literal must be blanked');

  // And a line that is ONLY a regex rule is still exempt.
  const rule = "    .replace(/[\u{1F300}-\u{1FAFF}]/gu, ' ')";
  assert.ok(!GLYPH.test(blankRegexLiterals(rule)),
    'a glyph inside a regex is a rule about glyphs, not a glyph on screen');
});
