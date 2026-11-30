/**
 * Where every loose thing in the Dry Wash goes.
 *
 * Scene content, not a system: it knows about Mr. Chen, the basin and
 * the lock marker. It is its own file, with no Phaser in it, so a
 * node test can ask it the same question the scene does.
 */
import { scatterProps } from '../systems/propScatter.js';

/** Flat things lie on the ground, under everything that stands. */
export const DECAL_DEPTH = 0.5;

const frameList = (prefix, n) => Array.from({ length: n },
  (_, i) => `${prefix}_${String(i + 1).padStart(2, '0')}`);

/**
 * Where every loose thing in the Dry Wash goes.
 *
 * Pure - layout in, positions out - so tests/act1-drywash-scatter can
 * check the brief's rules without a browser: minimum spacing, nothing
 * in an exclusion zone, at most 40 in view.
 *
 * The mix is the brief's (§4.3): creosote 25, brittlebush 15, prickly
 * pear 15, barrel cactus 10, sun-bleached rocks 15, gravel 10, dry
 * twigs 10. Shrubs, cacti and rocks keep 56 px apart; gravel and
 * twigs 20.
 */
export function dryWashScatter({
  layout, width, height, spawn = null, interactables = [],
}) {
  const wash = layout.wash_channel;
  const washTop = wash.y - wash.half_height;
  const washBottom = wash.y + wash.half_height;
  const chen = layout.mr_chen_npc;
  const lock = layout.locked_trail_lock_icon;
  const exit = layout.exit_zone_south;
  const basin = layout.living_basin;

  const exclude = [
    // The gap, and 24 px either side of it.
    { type: 'rect', x: 0, y: washTop, w: width, h: washBottom - washTop, pad: 24 },
    // The way through, 80 px wide: along the near bank from the west
    // edge to the lock marker - the line a child actually walks - with
    // a spur up to Mr. Chen. The bridge itself is inside the gap zone.
    {
      type: 'path', half: 40,
      points: [
        { x: 0, y: washBottom + 60 },
        { x: lock.x - 60, y: washBottom + 60 },
        { x: lock.x, y: lock.y },
      ],
    },
    {
      type: 'path', half: 40,
      points: [{ x: chen.x, y: washBottom + 60 }, { x: chen.x, y: chen.y }],
    },
    // And straight down to the way out.
    {
      type: 'path', half: 40,
      points: [{ x: width / 2, y: washBottom + 20 }, { x: exit.x, y: exit.y }],
    },
    { type: 'rect', x: exit.x - exit.w / 2, y: exit.y - exit.h / 2, w: exit.w, h: exit.h, pad: 16 },
    { type: 'rect', x: basin.x - basin.w / 2, y: basin.y - basin.h / 2, w: basin.w, h: basin.h, pad: 24 },
    { type: 'circle', x: chen.x, y: chen.y, r: 64 },
    // Scenery that is already standing there.
    ...['cactus_left', 'cactus_right', 'brush_left', 'brush_right', 'monsoon_sign']
      .filter((k) => layout[k]).map((k) => ({ type: 'circle', x: layout[k].x, y: layout[k].y + 16, r: 44 })),
    { type: 'circle', x: layout.locked_trail_label.x, y: layout.locked_trail_label.y, r: 40 },
    ...(spawn ? [{ type: 'circle', x: spawn.x, y: spawn.y, r: 64 }] : []),
    ...interactables.map((i) => ({ type: 'circle', x: i.x, y: i.y, r: i.r })),
    // The d-pad and the chat button sit over the bottom corners.
    { type: 'rect', x: 0, y: height - 24, w: width, h: 24 },
  ];

  const props = scatterProps({
    seed: 'dry_wash_props_v1',
    ensureEach: true,
    // The near ground, and the strip of flat behind the far bank.
    bounds: [
      { x: 16, y: washBottom + 40, w: width - 32, h: height - washBottom - 64 },
      { x: 16, y: washTop - 70, w: width - 32, h: 46 },
    ],
    exclude,
    max: 24,
    kinds: [
      { id: 'creosote', weight: 25, spacing: 56, reach: 18, frames: ['ecology_creosote'] },
      // The brittlebush slot is filled by the shipped desert shrub -
      // a low yellow-green mound, the nearest thing in the art. Eight
      // brittlebush generations were tried (sheet and single, seeds
      // 82509-82604, all in the staging log) and the best scored QA 3:
      // a cold grey-teal ball that read as a cactus beside this
      // ground. Not shipped.
      { id: 'brittlebush', weight: 15, spacing: 56, reach: 18, frames: ['desert_shrub'] },
      { id: 'prickly_pear', weight: 15, spacing: 56, reach: 18, frames: ['ecology_prickly_pear'] },
      { id: 'barrel_cactus', weight: 10, spacing: 56, reach: 14, frames: ['ecology_barrel_cactus'] },
      { id: 'rock', weight: 15, spacing: 56, reach: 12, frames: frameList('dw_stone', 9) },
      { id: 'gravel', weight: 10, spacing: 20, reach: 4, decal: true, frames: frameList('dw_gravel', 3) },
      { id: 'twigs', weight: 10, spacing: 20, reach: 4, decal: true, frames: frameList('dw_twig', 8) },
    ],
  }).map((p) => {
    const art = (p.frame.startsWith('ecology_') || p.frame === 'desert_shrub') ? p.frame : null;
    const maxPx = { creosote: 46, prickly_pear: 40, barrel_cactus: 30, brittlebush: 34 }[p.id];
    return { ...p, art, maxPx };
  });

  // Along the foot of each bank: pebble clusters and eroded clumps,
  // lying flat. They sit INSIDE the gap zone, on the wash floor, so
  // they take no exclusion but the basin, the bridge line and the
  // spacing between themselves.
  const banks = scatterProps({
    seed: 'dry_wash_banks_v1',
    bounds: [
      { x: 8, y: washTop + 8, w: width - 16, h: 10 },
      { x: 8, y: washBottom - 18, w: width - 16, h: 10 },
    ],
    exclude: [
      { type: 'rect', x: basin.x - basin.w / 2, y: basin.y - basin.h / 2, w: basin.w, h: basin.h, pad: 12 },
    ],
    max: 12,
    kinds: [
      { id: 'pebbles', weight: 5, spacing: 44, decal: true, frames: frameList('dw_pebble_cluster', 4) },
      { id: 'clump', weight: 4, spacing: 44, decal: true, frames: frameList('dw_clump', 8) },
      { id: 'pebble', weight: 3, spacing: 44, decal: true, frames: frameList('dw_pebble', 16) },
    ],
  });

  // Damp patches go where the layout marks low ground, and nowhere
  // else: never on a path, the bridge approach or beside an NPC.
  const puddleFrames = frameList('dw_puddle', 4);
  const puddles = (layout.lowspots || []).map((spot, i) => ({
    x: spot.x, y: spot.y, scale: spot.scale || 1,
    frame: puddleFrames[i % puddleFrames.length],
  }));

  return { props, banks, puddles, exclude };
}
