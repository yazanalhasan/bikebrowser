/**
 * A world object is art, not an emoji. Plan 2.4 and 2.7.
 *
 * Owner: "these blobs need to be substituted as well." An emoji in a
 * Text object is a different art style from everything around it, it
 * renders differently on every platform, and at a prop's size it is a
 * smudge — the wilted plant was a 28px 🥀 standing in a painted desert.
 *
 * This is a ratchet, not a cliff. Ten obstacle and puzzle icons were
 * emoji when it was written; the wilted plant is art now and the rest
 * are named below. The list may shrink and must never grow, and
 * nothing new may arrive as an emoji.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const obstacles = read('src/renderer/game/data/obstacles.js');

/**
 * Emoji still sitting in the obstacle data, and why each is allowed.
 *
 * Every PUZZLE icon is painted art now: the Broken Fence uses
 * fence_broken.png, the Dirty Spring and the Ancient Signpost were
 * generated, the Clogged Filter and the Broken Scoreboard were
 * authored (SDXL drew a games console and a barrel, twice each).
 *
 * What is left are five HAZARDS. They are zones, not objects: the
 * hazard renderer draws the area and its label, never the icon, so
 * none of these reaches the screen — tests/e2e-prod/no-glyph-stand-ins
 * walks all 19 scenes at runtime and finds no glyph at all. They are
 * data waiting for a renderer that might use them, which is exactly
 * the kind of thing that becomes a surprise later, so they are named
 * here and the list may only shrink.
 */
const KNOWN_EMOJI_ICONS = [
  '💦', // Muddy Path, Dog Park
  '🌊', // Deep Water, Lake Edge
  '🧗', // Steep Cliff, Mountain
  '🥶', // Freezing Altitude, Mountain
  '☀️', // Scorching Desert, Desert Trail
];

/** Every `icon: '...'` literal in the obstacle data. */
function iconLiterals() {
  return [...obstacles.matchAll(/\bicon:\s*'([^']*)'/g)].map((m) => m[1]);
}

test('the obstacle data is being read', () => {
  // The sentinel used to be "at least 8 emoji icon literals", which
  // was fine while there were emoji and became a failure the moment
  // the last one became art — an absence that proves nothing, read as
  // a pass. Count the obstacles themselves instead: if this file ever
  // stops parsing the way these tests assume, this is what says so.
  // Counted with plain string splits, not a regex: this assertion is
  // the one that proves the FILE is being read, so it must not be able
  // to fail for a reason of its own.
  const ids = obstacles.split("id: '").length - 1;
  assert.ok(ids >= 10, `only ${ids} obstacle ids parsed out of obstacles.js`);
  const iconLines = obstacles.split('icon:').length - 1;
  assert.ok(iconLines >= 8, `only ${iconLines} icons parsed out of obstacles.js`);
});

test('the wilted plant is painted art', () => {
  // Plan 2.4 by name: it is the first thing a child meets in the desert.
  assert.match(obstacles, /icon:\s*ART\.wilted_plant/);
  assert.match(obstacles, /solvedIcon:\s*ART\.recovered_plant/,
    'watering it has to change the plant, or the child cannot see that they fixed it');
  assert.doesNotMatch(obstacles, /icon:\s*'🥀'/);
});

test('no new emoji prop has appeared, and the old ones only go away', () => {
  const icons = iconLiterals().filter(Boolean);
  const unexpected = icons.filter((i) => !KNOWN_EMOJI_ICONS.includes(i));
  assert.deepEqual(unexpected, [],
    'an obstacle icon is a quoted glyph instead of an ART slot — every '
    + 'one of them is painted art now, and the list of exceptions is empty');
});

test('the recovered plant swaps in where the child can see it', () => {
  const system = read('src/renderer/game/systems/obstacleSystem.js');
  assert.match(system, /puzzle\.solvedIcon/);
  assert.match(system, /setTexture\(art\.key\)/);
  // And the prompt goes, so it stops inviting a press that does nothing.
  assert.match(system, /interactable\.prompt\?\.destroy\?\.\(\)/);
});

// ── and the same rule inside the scenes ───────────────────────────────────

// The rule that used to live here — "no add.text whose whole content
// is a glyph, in scenes/" — has been retired. The review got six
// different emoji past it: one held in an array variable (exactly the
// Dog Park pattern it was written for), a double-quoted literal, a
// comma inside an argument, an `icon:` handed to addInteractable,
// anything within 220 characters after a hasArt() call, and every
// file under systems/.
//
// A rule that reads source can always be written around. The
// replacement asks the running game what it is drawing:
// tests/e2e-prod/no-glyph-stand-ins.spec.js boots all 19 scenes in
// SCENE_LIST, walks each display list, and fails on any Text with no
// letter or digit in it. Mutation-checked: putting 🔨 back in
// obstacles.js fails it, and that is a data file the old rule never
// read.

test('the Dog Park uses the dog art that ships with the game', () => {
  const scene = read('src/renderer/game/scenes/DogParkScene.js');
  for (const slot of ['dog_brown', 'dog_poodle', 'dog_vest']) {
    assert.match(scene, new RegExp(`ART\.${slot}`), `${slot} is still unused`);
  }
  // And they face the way they are walking — through faceTravel, which
  // reads each picture's own `facing`. A bare setFlipX(dx < 0) is the
  // bug this test used to require: it assumes every dog is drawn
  // facing right, and the poodle is not (review MUST 10).
  assert.match(scene, /faceTravel\(sprite, art, /);
  assert.doesNotMatch(scene, /setFlipX\?\.\(dx/,
    'flipping straight from the direction ignores which way the art faces');
});
