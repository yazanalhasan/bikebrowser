// No emoji or glyph standing in for art, in any scene, at runtime.
//
// This replaces the source-text rule, which the review walked past
// five different ways: an emoji held in an array variable (exactly the
// Dog Park pattern, so it would not have caught the bug it was written
// for), a double-quoted literal, a comma inside an argument, an
// `icon:` passed to addInteractable, anything within 220 characters
// after a hasArt() call, and the whole systems/ folder.
//
// A rule that reads source can always be written around. This asks the
// running game what it is actually drawing: boot every scene in
// SCENE_LIST, walk its display list, and fail on any Text whose
// content has no letter or digit in it.
import { expect, test } from 'playwright/test';

import { SCENE_KEYS } from './helpers/sceneKeys.js';
import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

// Text that is legitimately a symbol, with the reason it is not art.
// Anything not on this list has to be a picture.
const ALLOWED = [
  { text: '—', why: 'an em dash in a readout placeholder' },
  { text: '–', why: 'an en dash' },
  { text: '-', why: 'a hyphen placeholder' },
  { text: '_______', why: 'a fill-in-the-blank rule on the density slate' },
  { text: '×', why: 'a multiplication sign in a measurement' },
  { text: '%', why: 'a unit' },
  { text: '...', why: 'an ellipsis' },
  { text: '…', why: 'an ellipsis' },
  { text: '✓', why: 'a tick inside a control, drawn as text at 10px' },
  { text: 'X', why: 'a close control' },
  { text: '>', why: 'a disclosure arrow' },
  { text: '<', why: 'a disclosure arrow' },
  { text: '+', why: 'a place-here mark on a construction slot' },
  { text: '⬅', why: 'a direction arrow inside a labelled control' },
  { text: '➡', why: 'a direction arrow inside a labelled control' },
  { text: '↺', why: 'a reset arrow inside a labelled control' },
];

const ALLOWED_SET = new Set(ALLOWED.map((a) => a.text));

/** Every Text in the scene that is pure symbol, with where it is. */
const CENSUS = `(scene) => {
  const out = [];
  const walk = (list) => {
    for (const o of list) {
      if (o.type === 'Container' && o.list) { walk(o.list); continue; }
      if (o.type !== 'Text') continue;
      const t = (o.text ?? '').trim();
      if (!t) continue;
      if (/[A-Za-z0-9]/.test(t)) continue;      // it is words, not a glyph
      out.push({
        text: t,
        depth: o.depth ?? 0,
        visible: o.visible !== false,
        x: Math.round(o.x),
        y: Math.round(o.y),
        font: o.style?.fontSize || '',
      });
    }
  };
  walk(scene.children.list);
  return out;
}`;

for (const key of SCENE_KEYS) {
  test(`${key} draws no glyph where art belongs`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await bootToScene(page, key);
    await dismissDialogs(page);

    const found = await page.evaluate(([k, src]) => {
      // eslint-disable-next-line no-new-func
      const fn = new Function(`return (${src});`)();
      const scene = window.__phaserGame.scene.getScenes(true)
        .find((s) => s.scene.key === k);
      return scene ? fn(scene) : null;
    }, [key, CENSUS]);

    expect(found, `${key} is running`).not.toBeNull();

    const bad = found.filter((g) => !ALLOWED_SET.has(g.text));
    expect(
      bad.map((g) => `"${g.text}" at (${g.x},${g.y}) depth ${g.depth}`),
      `${key} draws ${bad.length} glyph(s) that should be art`,
    ).toEqual([]);
  });
}
