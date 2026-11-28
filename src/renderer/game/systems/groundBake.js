/**
 * The Dry Wash ground, baked once into a single texture.
 *
 * Bridge-test brief §4.1.4: "bake the ground layer once at scene
 * creation into a single canvas texture / RenderTexture at integer
 * pixels and show that as one Image. No tileSprite of a sub-frame and
 * no per-tile quads at runtime. This removes the fractional-zoom
 * seams for good."
 *
 * What it replaces: one 82x92 trimmed tile repeated as a tileSprite,
 * with puddles and a grass tuft baked into it, so the same puddle
 * appeared eleven times across the screen and the tile boundaries
 * showed as dark lines whenever the camera zoom was not a whole
 * number.
 *
 * The layout is SEEDED, not random: the same ground every visit and
 * in every test run. `Math.random` in a scene is why the old wash
 * channel looked different on every entry and could not be tested.
 */

/** Seeded PRNG — the same one the quiz shuffle uses. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6D2B79F5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable 32-bit hash, so a name can seed a layout. */
export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text ?? '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** The variants and their weights, from the brief: 70 / 20 / 10. */
export const GROUND_VARIANTS = [
  { slot: 'drywash_plain_1', kind: 'plain', weight: 17.5, flipXOk: true },
  { slot: 'drywash_plain_2', kind: 'plain', weight: 17.5, flipXOk: true },
  { slot: 'drywash_plain_3', kind: 'plain', weight: 17.5, flipXOk: true },
  { slot: 'drywash_plain_4', kind: 'plain', weight: 17.5, flipXOk: true },
  { slot: 'drywash_pebbles_1', kind: 'pebbles', weight: 10, flipXOk: true },
  { slot: 'drywash_pebbles_2', kind: 'pebbles', weight: 10, flipXOk: true },
  { slot: 'drywash_cracks_1', kind: 'cracks', weight: 5, flipXOk: false },
  { slot: 'drywash_cracks_2', kind: 'cracks', weight: 5, flipXOk: false },
];

export const TILE = 64;

/** Phaser.Textures.FilterMode.NEAREST. */
const NEAREST = 1;

/**
 * Choose a variant for every cell, under the brief's constraints.
 *
 *   * no 4-neighbour gets the same variant AND flip as its neighbour;
 *   * no repeat of the same variant within 2 cells along a row;
 *   * horizontal flip only where the variant allows it (the light
 *     comes from the upper left, so a flipped crack lights wrongly).
 *
 * Pure: give it the same seed and size and it returns the same grid,
 * which is what lets a test assert the layout without running Phaser.
 *
 * @param {number} cols
 * @param {number} rows
 * @param {string} seedText
 * @returns {Array<Array<{slot:string, flipX:boolean}>>}
 */
export function planGround(cols, rows, seedText = 'dry_wash_fg_v1') {
  const rand = mulberry32(hashSeed(seedText));
  const total = GROUND_VARIANTS.reduce((n, v) => n + v.weight, 0);
  const grid = [];

  const pick = (banned) => {
    // Weighted choice, retried a few times against the constraints,
    // then relaxed rather than looping forever on a tight corner.
    for (let attempt = 0; attempt < 24; attempt += 1) {
      let roll = rand() * total;
      let chosen = GROUND_VARIANTS[0];
      for (const v of GROUND_VARIANTS) {
        roll -= v.weight;
        if (roll <= 0) { chosen = v; break; }
      }
      const flipX = chosen.flipXOk ? rand() < 0.5 : false;
      const key = `${chosen.slot}:${flipX}`;
      if (!banned.has(key) && !banned.has(chosen.slot)) {
        return { slot: chosen.slot, flipX };
      }
    }
    return { slot: GROUND_VARIANTS[0].slot, flipX: false };
  };

  for (let y = 0; y < rows; y += 1) {
    const row = [];
    for (let x = 0; x < cols; x += 1) {
      const banned = new Set();
      if (x > 0) {
        banned.add(`${row[x - 1].slot}:${row[x - 1].flipX}`);
        banned.add(row[x - 1].slot);                 // distance 1
      }
      if (x > 1) banned.add(row[x - 2].slot);        // distance 2
      if (y > 0) {
        const up = grid[y - 1][x];
        banned.add(`${up.slot}:${up.flipX}`);
      }
      row.push(pick(banned));
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Bake the plan into one texture and return the Image showing it.
 *
 * @param {Phaser.Scene} scene
 * @param {{x:number, y:number, w:number, h:number}} area world rect
 * @param {object} [opts]
 * @returns {Phaser.GameObjects.Image|null}
 */
export function bakeGround(scene, area, opts = {}) {
  const { seed = 'dry_wash_fg_v1', depth = 0, key = 'drywash_ground_bake' } = opts;
  const ART = opts.art;
  if (!ART) return null;

  const cols = Math.ceil(area.w / TILE) + 1;
  const rows = Math.ceil(area.h / TILE) + 1;
  const plan = planGround(cols, rows, seed);

  // Every tile must be loaded, or the bake would have holes in it.
  for (const v of GROUND_VARIANTS) {
    const texKey = ART[v.slot];
    if (!texKey || !scene.textures.exists(texKey)) return null;
  }

  if (scene.textures.exists(key)) scene.textures.remove(key);
  const rt = scene.make.renderTexture({
    width: cols * TILE, height: rows * TILE, add: false,
  });

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const cell = plan[y][x];
      const img = scene.make.image({
        key: ART[cell.slot], add: false,
      }).setOrigin(0, 0);
      if (cell.flipX) img.setFlipX(true);
      // Integer positions: a tile on a half pixel is where the dark
      // seams at fractional zoom come from.
      rt.draw(img, Math.round(x * TILE), Math.round(y * TILE));
      img.destroy();
    }
  }

  rt.saveTexture(key);
  const texture = scene.textures.get(key);
  // Phaser.Textures.FilterMode.NEAREST, by value. Importing Phaser
  // here would pull a DOM into every unit test that wants to check
  // the PLAN, which is the part worth testing.
  texture.setFilter(NEAREST);

  const shown = scene.add.image(Math.round(area.x), Math.round(area.y), key)
    .setOrigin(0, 0)
    .setDepth(depth)
    .setName('ground:drywash-bake');
  // Crop to the area asked for; the bake is a tile wider and taller
  // so the right and bottom edges are never short.
  shown.setCrop(0, 0, area.w, area.h);
  rt.destroy();
  return shown;
}
