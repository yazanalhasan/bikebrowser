/**
 * A parallax layer covers what the camera shows, at any window size.
 *
 * Review of 537f25b, MUST 3: "Backdrop layers stop short: at 1920x1080
 * the peaks end 182 world-px short and the foothills 99 (vertical cut,
 * sky beyond); 2560x1440 gaps 239/422/259/19; 844x390 left gaps 7-25
 * px. Make the layers cover any camera."
 *
 * The layers were parked at x = 0, which is right only for a camera
 * at zoom 1. seatLayers() places them from the camera instead. This
 * is the arithmetic; tests/e2e-prod/drywash-parallax.spec.js measures
 * the running scene at seven window sizes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// parallax.js imports the art registry and uses Phaser's globals; the
// one pure function is lifted out of the source so it can run here.
const src = readFileSync(new URL('../src/renderer/game/systems/parallax.js', import.meta.url), 'utf8')
  .split(String.fromCharCode(13)).join('');
const start = src.indexOf('export function seatLayers');
const end = src.indexOf('\n}\n', start) + 3;
// eslint-disable-next-line no-new-func
const seatLayers = new Function(`${src.slice(start, end).replace('export function', 'return function')}`)();

const LAYERS = [
  { name: 'sky', f: 0.10, width: 1408 },
  { name: 'peaks', f: 0.25, width: 1100 },
  { name: 'foothills', f: 0.50, width: 1056 },
  { name: 'flat', f: 0.75, width: 1088 },
];
const WORLD = 900;

/** Every scroll this camera can be at, and what it then shows. */
function views(camWidth, zoom) {
  const view = camWidth / zoom;
  const c = (camWidth * (1 - 1 / zoom)) / 2;
  const spare = WORLD - view;
  const starts = spare > 0 ? [0, spare / 3, spare] : [spare / 2];
  return starts.map((p) => ({ scrollX: p - c, left: p, right: p + view, c }));
}

// The cover-fit camera fills the width until the room's height runs
// out; these are the zooms the game uses at each size.
const CAMERAS = [
  ['390x844', 390, 1],
  ['1280x720', 1280, 1280 / 900],
  ['1920x1080', 1920, 1920 / 900],
  ['844x390', 844, 844 / 900],
  ['1024x486', 1024, 1024 / 900],
  ['768x1024', 768, 1.2],
  ['2560x1440 (zoom capped)', 2560, 1.55],
];

for (const [name, camWidth, zoom] of CAMERAS) {
  test(`every layer covers the view at ${name}, wherever the camera is`, () => {
    for (const v of views(camWidth, zoom)) {
      const seat = seatLayers({ camWidth, zoom, scrollX: v.scrollX, worldWidth: WORLD }, LAYERS);
      LAYERS.forEach((layer, i) => {
        const left = seat.x[i] + v.scrollX * (1 - layer.f);
        const right = left + layer.width * seat.scale;
        assert.ok(left <= v.left + 0.5, `${layer.name} starts at ${left.toFixed(1)}, the view at ${v.left.toFixed(1)}`);
        assert.ok(right >= v.right - 0.5, `${layer.name} ends at ${right.toFixed(1)}, the view at ${v.right.toFixed(1)}`);
      });
    }
  });
}

test('parked at x = 0, as they were, the layers do not cover a zoomed camera', () => {
  // The fault itself, so this file fails if the placement is taken out.
  const [v] = views(1920, 1920 / 900);
  const peaks = LAYERS[1];
  const right = 0 + v.scrollX * (1 - peaks.f) + peaks.width;
  assert.ok(right < v.right - 150, `at x = 0 the peaks end at ${right.toFixed(0)} of ${v.right.toFixed(0)}`);
});

test('the art is not rescaled when it is already long enough', () => {
  for (const [, camWidth, zoom] of CAMERAS.slice(0, 6)) {
    const [v] = views(camWidth, zoom);
    const seat = seatLayers({ camWidth, zoom, scrollX: v.scrollX, worldWidth: WORLD }, LAYERS);
    assert.equal(seat.scale, 1, `scaled to ${seat.scale} at ${camWidth} wide`);
  }
});

test('a layer still moves by its own factor as the camera pans', () => {
  const zoom = 1; const camWidth = 390;
  const a = seatLayers({ camWidth, zoom, scrollX: 0, worldWidth: WORLD }, LAYERS);
  const b = seatLayers({ camWidth, zoom, scrollX: 300, worldWidth: WORLD }, LAYERS);
  assert.deepEqual(a.x, b.x, 'x does not depend on where the camera is, only on what it can reach');
});
