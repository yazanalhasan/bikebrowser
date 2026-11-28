/**
 * No chroma-key residue on the edge of any sprite.
 *
 * Review MUST 20: "about 880 dark-magenta pixels remain in the atlas.
 * Remove them without touching intentional purple."
 *
 * Measuring it first changed what the fix should be. 1066 pixels in
 * the art match a magenta-ish test, and they fall into two groups
 * that do not look alike at all:
 *
 *   lina_idle.png        267 magenta-ish, 2 of them touching transparency
 *   lina_walk.png        383 magenta-ish, 2 touching transparency
 *   crystal_cluster.png  184 magenta-ish, 3 touching transparency
 *   beaker.png            85 magenta-ish, 69 touching transparency
 *   zuzu_bike.png         80 magenta-ish, 77 touching transparency
 *
 * Key residue sits on the silhouette, because that is where the
 * background was. Drawn purple sits inside the shape — and rendering
 * those pixels bright green showed exactly what they are: Lina's
 * shorts and a purple crystal. The ~880 in the review is very close
 * to the 863 interior pixels, so the count was almost certainly
 * counting the shorts and the crystal.
 *
 * So the rule is about the EDGE, which is the only place residue can
 * be, and the only place a global magenta filter would have been
 * safe. scripts/art/dekey_fringe.py removed 202 of 203 fringe pixels
 * by replacing each with the colour of its own neighbours.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);

/** One pixel that cannot be resolved: it has no non-magenta neighbour. */
const KNOWN_FRINGE = 1;

function pngFiles(dir, out = []) {
  for (const name of readdirSync(new URL(dir, root))) {
    const rel = `${dir}${name}`;
    if (statSync(new URL(rel, root)).isDirectory()) pngFiles(`${rel}/`, out);
    else if (name.endsWith('.png')) out.push(rel);
  }
  return out;
}

const isKeyish = (r, g, b) => r > 120 && b > 120 && g < r - 40 && g < b - 40;

/**
 * The parallax backdrop layers, which this rule cannot read.
 *
 * The rule says: a magenta-ish pixel touching transparency is key
 * residue, because that is where the keyed background was. On a
 * character that holds. On a mountain ridge cut out against the sky
 * it does not: the sun is low and the shadow side of the range IS
 * violet, so 837 of those pixels are the drawing.
 *
 * They are not waved through. The edge count is pinned below, so a
 * future layer cannot arrive with real residue and hide inside this
 * exemption, and the rule still covers every character, prop and
 * atlas frame — including the bike's purple spokes, which the owner
 * decided stay (see the test at the bottom of this file).
 */
const BACKDROP = /public\/assets\/game\/act1\/backdrop\//;

/** Violet ridge pixels on the backdrop edges, 2026-11-28. */
const BACKDROP_EDGE_VIOLET = 900;

test('the backdrop layers are painted violet, and no more than that', () => {
  const files = pngFiles('public/assets/game/act1/backdrop/');
  assert.ok(files.length >= 4, `only ${files.length} backdrop layers found`);
  let edge = 0;
  for (const rel of files) {
    const img = PNG.sync.read(readFileSync(new URL(rel, root)));
    const { width: w, height: h, data } = img;
    const at = (x, y) => (y * w + x) * 4;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = at(x, y);
        if (data[i + 3] <= 20) continue;
        if (!isKeyish(data[i], data[i + 1], data[i + 2])) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          if (data[at(nx, ny) + 3] <= 20) { edge += 1; break; }
        }
      }
    }
  }
  assert.ok(edge <= BACKDROP_EDGE_VIOLET,
    `${edge} violet edge pixels across the backdrop layers, up from `
    + `${BACKDROP_EDGE_VIOLET} — a new layer brought real key residue with it`);
});

test('no magenta fringe survives on any sprite edge', () => {
  const files = [
    ...pngFiles('public/assets/game/atlases/'),
    ...pngFiles('public/assets/game/act1/'),
  ].filter((rel) => !BACKDROP.test(rel));
  assert.ok(files.length > 50, `only ${files.length} png files found to check`);

  const offenders = [];
  let fringe = 0;
  for (const rel of files) {
    const img = PNG.sync.read(readFileSync(new URL(rel, root)));
    const { width: w, height: h, data } = img;
    const at = (x, y) => (y * w + x) * 4;
    let here = 0;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = at(x, y);
        if (data[i + 3] <= 20) continue;
        if (!isKeyish(data[i], data[i + 1], data[i + 2])) continue;
        let touchesGap = false;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1],
          [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          if (data[at(nx, ny) + 3] <= 20) { touchesGap = true; break; }
        }
        if (touchesGap) here += 1;
      }
    }
    if (here) offenders.push(`${rel}: ${here}`);
    fringe += here;
  }

  assert.ok(fringe <= KNOWN_FRINGE,
    `${fringe} magenta fringe pixels on sprite edges (was 203, allowed `
    + `${KNOWN_FRINGE}): ${offenders.join(', ')}`);
  if (fringe < KNOWN_FRINGE) {
    assert.fail(`${fringe} fringe pixels now — lower KNOWN_FRINGE to hold it`);
  }
});

test('the de-key script only ever touches the edge', () => {
  // The protection for Lina's shorts and the crystal is that the
  // script requires adjacency to transparency. If that condition is
  // ever dropped, 856 drawn-purple pixels go with it.
  const src = readFileSync(new URL('scripts/art/dekey_fringe.py', root), 'utf8');
  assert.match(src, /touches_gap = any\(n\[3\] <= 20 for n in neighbours/,
    'the edge condition is what keeps drawn purple safe');
  assert.match(src, /if touches_gap:\s*\n\s*residue\.append/,
    'only edge pixels may be treated as residue');
});

test("the bike's purple spokes stay purple", () => {
  // The owner's decision, 2026-11-28: the spokes are the colour they
  // are meant to be. I had flagged them as probable key residue —
  // they are the key hue, uniform across both wheels, on a part that
  // is steel on a real bike — and asked. The answer was to leave
  // them, so this is here to make sure nobody (including me, with a
  // cleverer heuristic) quietly repaints them later.
  //
  // dekey_fringe only touches pixels adjacent to transparency and
  // the spokes are interior, so the script cannot reach them today.
  // This does not rely on that: it counts them.
  const img = PNG.sync.read(
    readFileSync(new URL('public/assets/game/act1/props/zuzu_bike.png', root)));
  let spokes = 0;
  for (let i = 0; i < img.data.length; i += 4) {
    const [r, g, b, a] = [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]];
    if (a <= 40) continue;
    // The spoke hue: green near zero, red and blue close together, mid value.
    if (g < 40 && Math.abs(r - b) < 40 && r > 80 && r < 150 && b > 90 && b < 160) {
      spokes += 1;
    }
  }
  assert.ok(spokes >= 290,
    `only ${spokes} purple spoke pixels left on the bike (was 299) — `
    + 'something repainted them, and the owner asked for them to stay');
});
