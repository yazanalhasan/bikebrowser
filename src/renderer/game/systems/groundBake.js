/**
 * The Dry Wash ground, baked once into a single texture.
 *
 * Bridge-test brief §4.1.4: "bake the ground layer once at scene
 * creation into a single canvas texture / RenderTexture at integer
 * pixels and show that as one Image. No tileSprite of a sub-frame and
 * no per-tile quads at runtime. This removes the fractional-zoom
 * seams for good."
 *
 * What it bakes, top to bottom:
 *
 *   wash floor  128 px  two rows of mud tiles, underneath
 *   foreground   rest   cracked-earth tiles, from 112 px down
 *   far bank     32 px  `sand_to_mud` strips laid over the top of the mud
 *   near bank    32 px  `mud_to_sand` strips laid over the join
 *
 * The strips are overlays - sand and a lip, see-through where the wash
 * floor shows - so any mud tile can lie under any strip.
 *
 * All of it painted art from the `drywash` atlas (ComfyUI + the Act 1
 * LoRA, brought down and seam-matched by scripts/art/drywash_ground_*,
 * ring-copied in Aseprite, packed by TexturePacker). The wash used to
 * be three Graphics rectangles with a stepped fillRect edge.
 *
 * The layout is SEEDED, not random: the same ground every visit and
 * in every test run.
 *
 * No scene imports. World-model primitives (arc.md §8.1): consults
 * none yet - this is the surface terrain will later be read from - and
 * it updates no progression state. Nothing here is act-specific: a
 * caller names its own atlas and seed.
 */

/** Seeded PRNG — the same one the quiz shuffle uses. */
export function mulberry32(seed) {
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

/**
 * The texture the Dry Wash ground is baked into at run time.
 *
 * It is not a file, so it is not in the art manifest - and the legacy-art
 * audit (tests/e2e/no-legacy-art.smoke.spec.js) therefore reported the Dry
 * Wash as drawing "textures outside the approved manifest" in three tests.
 * It is made here, from approved frames only (every tile, strip and patch
 * drawn into it comes from the act1 atlas by slot), so it is declared
 * approved by name where the audit's list is built (GameContainer).
 */
export const GROUND_BAKE_KEY = 'drywash_ground_bake';
/** Every run-time texture baked from approved art. */
export const BAKED_TEXTURE_KEYS = Object.freeze([GROUND_BAKE_KEY]);

export const TILE = 64;
export const STRIP_H = 32;
/** Clear mud between the two bank strips. */
export const MUD_H = 48;

/** The brief's weights by kind: plain 70, pebbles 20, cracks 10. */
export const KIND_WEIGHTS = { plain: 70, pebbles: 20, cracks: 10 };

const frames = (kind, prefix, count) => Array.from({ length: count }, (_, i) => ({
  slot: `${prefix}_${i + 1}`, kind, flipXOk: false,
}));

/**
 * Eighteen earth tiles, none of them flippable.
 *
 * Twelve plain, not the brief's four, because of the brief's own
 * repetition test: no 64x64 window more than three times on screen.
 * A 1280x720 view shows 45 ground cells, 70% of them plain - 31 -
 * and four tiles cannot cover 31 cells three at a time.
 *
 * Not flipped, because a flipped tile does not butt against the
 * unflipped tile above it. Every tile carries the same outer ring,
 * whose top row continues its bottom row at the same x; mirror one
 * and the cracks stop meeting. (`flipX_ok` is written by the Aseprite
 * ring script's report, and it is false for all of them.)
 */
export const GROUND_VARIANTS = [
  ...frames('plain', 'drywash_plain', 12),
  ...frames('pebbles', 'drywash_pebbles', 4),
  ...frames('cracks', 'drywash_cracks', 2),
];

export const FAR_BANK = frames('far', 'drywash_sand_to_mud', 6).map((v) => v.slot);
export const NEAR_BANK = frames('near', 'drywash_mud_to_sand', 6).map((v) => v.slot);
/**
 * Six mud tiles. One was not enough: the wash floor is deep enough to
 * hold a 64x64 window, and one tile repeated put the same window on
 * screen five times.
 */
export const MUD_VARIANTS = frames('mud', 'drywash_mud', 6).map((v) => v.slot);

/** No tile, strip or strip pair more than this many times in a plan. */
export const MAX_REPEATS = 3;

/** Roll a kind by the brief's weights. */
export function rollKind(rand) {
  const total = Object.values(KIND_WEIGHTS).reduce((n, w) => n + w, 0);
  let roll = rand() * total;
  for (const [kind, weight] of Object.entries(KIND_WEIGHTS)) {
    roll -= weight;
    if (roll <= 0) return kind;
  }
  return 'plain';
}

/**
 * Choose a tile for every cell.
 *
 *   * kind by weight (70 / 20 / 10);
 *   * no 4-neighbour is the same tile;
 *   * no repeat of the same tile within 2 cells along a row;
 *   * no tile more than MAX_REPEATS times in the plan, while the set
 *     can still cover it - the brief's "no window more than 3 times".
 *
 * Pure: the same seed and size give the same grid.
 *
 * @returns {Array<Array<{slot:string, flipX:boolean}>>}
 */
export function planGround(cols, rows, seedText = 'dry_wash_fg_v1') {
  const rand = mulberry32(hashSeed(seedText));
  const used = new Map();
  const grid = [];

  const candidates = (kind, banned, cap) => GROUND_VARIANTS
    .filter((v) => v.kind === kind && !banned.has(v.slot)
      && (used.get(v.slot) || 0) < cap);

  const pick = (banned) => {
    const wanted = rollKind(rand);
    // The rolled kind first; if every tile of it is spent or banned
    // here, the other kinds; and only if the whole set is spent does
    // the cap give way, a step at a time.
    for (let cap = MAX_REPEATS; cap < MAX_REPEATS + 400; cap += 1) {
      for (const kind of [wanted, 'plain', 'pebbles', 'cracks']) {
        const pool = candidates(kind, banned, cap);
        if (!pool.length) continue;
        // Least used first, so the set is spread before it repeats.
        const least = Math.min(...pool.map((v) => used.get(v.slot) || 0));
        const fresh = pool.filter((v) => (used.get(v.slot) || 0) === least);
        return fresh[Math.floor(rand() * fresh.length)];
      }
    }
    return GROUND_VARIANTS[0];
  };

  for (let y = 0; y < rows; y += 1) {
    const row = [];
    for (let x = 0; x < cols; x += 1) {
      const banned = new Set();
      if (x > 0) banned.add(row[x - 1].slot);
      if (x > 1) banned.add(row[x - 2].slot);
      if (y > 0) banned.add(grid[y - 1][x].slot);
      const chosen = pick(banned);
      used.set(chosen.slot, (used.get(chosen.slot) || 0) + 1);
      row.push({ slot: chosen.slot, flipX: false });
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Choose the two rows of bank strips.
 *
 * No strip beside itself, none more than MAX_REPEATS times, and no
 * far/near PAIR in the same column more than MAX_REPEATS times - a
 * window over the wash sees both banks at once, so it is the pair
 * that repeats or does not.
 *
 * @returns {{far:string[], near:string[]}}
 */
export function planBanks(cols, seedText = 'dry_wash_fg_v1') {
  const rand = mulberry32(hashSeed(`${seedText}:banks`));
  const row = (set, veto) => {
    const used = new Map();
    const out = [];
    for (let x = 0; x < cols; x += 1) {
      for (let cap = MAX_REPEATS; cap < MAX_REPEATS + 400; cap += 1) {
        const pool = set.filter((slot) => slot !== out[x - 1]
          && (used.get(slot) || 0) < cap && !veto(x, slot));
        if (!pool.length) continue;
        const least = Math.min(...pool.map((slot) => used.get(slot) || 0));
        const fresh = pool.filter((slot) => (used.get(slot) || 0) === least);
        const slot = fresh[Math.floor(rand() * fresh.length)];
        used.set(slot, (used.get(slot) || 0) + 1);
        out.push(slot);
        break;
      }
    }
    return out;
  };
  const far = row(FAR_BANK, () => false);
  const pairs = new Map();
  const near = [];
  const nearRow = row(NEAR_BANK, (x, slot) => (
    (pairs.get(`${far[x]}|${slot}`) || 0) >= MAX_REPEATS));
  nearRow.forEach((slot, x) => {
    const key = `${far[x]}|${slot}`;
    pairs.set(key, (pairs.get(key) || 0) + 1);
    near.push(slot);
  });
  return { far, near };
}

/**
 * Choose the two rows of mud under the wash.
 *
 * A window in the wash floor straddles both rows, so what must not
 * repeat is the PAIR in a column: none beside itself, no pair more
 * than MAX_REPEATS times.
 *
 * @returns {{upper:string[], lower:string[]}}
 */
export function planMud(cols, seedText = 'dry_wash_fg_v1') {
  const rand = mulberry32(hashSeed(`${seedText}:mud`));
  const pick = (pool) => pool[Math.floor(rand() * pool.length)];
  const upper = [];
  const lower = [];
  const pairs = new Map();
  for (let x = 0; x < cols; x += 1) {
    const up = pick(MUD_VARIANTS.filter((v) => v !== upper[x - 1]));
    let pool = MUD_VARIANTS.filter((v) => v !== lower[x - 1] && v !== up
      && (pairs.get(`${up}|${v}`) || 0) < MAX_REPEATS);
    if (!pool.length) pool = MUD_VARIANTS.filter((v) => v !== lower[x - 1]);
    const low = pick(pool);
    pairs.set(`${up}|${low}`, (pairs.get(`${up}|${low}`) || 0) + 1);
    upper.push(up);
    lower.push(low);
  }
  return { upper, lower };
}

/**
 * Everything the bake draws, as a list of frame placements, in order.
 *
 * Pure, and the single source for both the Phaser bake and the tests
 * that render the same ground in node to measure it.
 *
 * @param {number} width  world px to cover
 * @param {number} height world px to cover, from the top of the far bank
 */
export function planDryWash(width, height, seedText = 'dry_wash_fg_v1') {
  const cols = Math.ceil(width / TILE) + 1;
  const sandTop = STRIP_H + MUD_H + STRIP_H;
  const rows = Math.max(1, Math.ceil((height - sandTop) / TILE) + 1);
  const banks = planBanks(cols, seedText);
  const mud = planMud(cols, seedText);
  const sand = planGround(cols, rows, seedText);
  const draws = [];
  // Underneath: the wash floor.
  for (let x = 0; x < cols; x += 1) {
    draws.push({ slot: mud.upper[x], x: x * TILE, y: 0 });
    draws.push({ slot: mud.lower[x], x: x * TILE, y: TILE });
  }
  // The foreground ground.
  for (let x = 0; x < cols; x += 1) {
    for (let y = 0; y < rows; y += 1) {
      draws.push({ slot: sand[y][x].slot, x: x * TILE, y: sandTop + y * TILE });
    }
  }
  // On top: the two banks.
  for (let x = 0; x < cols; x += 1) {
    draws.push({ slot: banks.far[x], x: x * TILE, y: 0 });
    draws.push({ slot: banks.near[x], x: x * TILE, y: STRIP_H + MUD_H });
  }
  return {
    cols, rows, banks, mud, sand, sandTop,
    width: cols * TILE, height: sandTop + rows * TILE, draws,
  };
}


/**
 * Bake the plan into one texture and return the Image showing it.
 *
 * @param {Phaser.Scene} scene
 * @param {{x:number, y:number, w:number, h:number}} area world rect,
 *   its top edge the top of the far bank strip
 * @param {{atlas:string, seed?:string, depth?:number, key?:string}} opts
 * @returns {Phaser.GameObjects.Image|null} null if the atlas is missing
 */
export function bakeDryWash(scene, area, opts = {}) {
  const {
    atlas, seed = 'dry_wash_fg_v1', depth = 0, key = GROUND_BAKE_KEY,
  } = opts;
  if (!atlas || !scene.textures.exists(atlas)) return null;
  const plan = planDryWash(area.w, area.h, seed);

  // Every frame must be there, or the bake would have holes in it.
  const texture = scene.textures.get(atlas);
  for (const d of plan.draws) {
    if (!texture.has(d.slot)) return null;
  }

  if (scene.textures.exists(key)) scene.textures.remove(key);
  const rt = scene.make.renderTexture({
    width: plan.width, height: plan.height, add: false,
  });
  // The stamps are kept until the texture has been rendered: in
  // Phaser 4 draw() only queues the stamp, so destroying it straight
  // away (as the Phaser 3 code did) leaves the queue pointing at nothing.
  const stamps = [];
  for (const d of plan.draws) {
    const img = scene.make.image({ key: atlas, frame: d.slot, add: false })
      .setOrigin(0, 0);
    // Integer positions: a tile on a half pixel is where the dark
    // seams at fractional zoom come from.
    rt.draw(img, Math.round(d.x), Math.round(d.y));
    stamps.push(img);
  }

  // Phaser 4 buffers draw commands; nothing is in the texture until
  // render() runs them. Without this the saved texture is blank and the
  // Dry Wash has no ground. (Phaser 3 drew at once and has no render().)
  if (typeof rt.render === 'function') rt.render();
  for (const img of stamps) img.destroy();
  rt.saveTexture(key);
  // No setFilter() here. In Phaser 4, setting a filter on a texture that
  // was rendered into (a DynamicTexture) leaves it blank: the Dry Wash had
  // no ground at all after the upgrade, and taking this one call away
  // brought it back (probed 2026-11-29: same bake, with and without).
  // The game config sets pixelArt, so the texture samples NEAREST anyway;
  // tests/e2e-prod/drywash-ground.spec.js looks at the pixels on screen.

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
