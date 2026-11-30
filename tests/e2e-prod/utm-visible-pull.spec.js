// The child can watch the pull.
//
// Review MUST 9: in portrait the UTM's crosshead and the specimen sit
// behind the chart panel. The machine is 230px of column with the
// crosshead starting 200 above its feet; in the 400x860 column the feet
// are at 660 and the chart occupies 300-530, so the crosshead rests at
// y=460 — a third of the way up, behind the chart.
//
// This samples the crosshead's screen rectangle THROUGH a running test
// and asserts that at every sample it is on screen and not behind
// anything. A still of the opening state cannot see it: the crosshead
// is only interesting while it travels.
import { expect, test } from '../quietTest.js';

import { PNG } from 'pngjs';

import { bootToScene, shot, tapWidget } from './helpers/touchOnly.js';

const SIZES = [
  { name: '390x844', width: 390, height: 844 },
  { name: '360x740', width: 360, height: 740 },
  { name: '375x667', width: 375, height: 667 },
  { name: '412x915', width: 412, height: 915 },
  { name: '844x390-landscape', width: 844, height: 390 },
  { name: '1280x720', width: 1280, height: 720 },
];

/** The crosshead's screen box, and what is drawn over it. */
const PROBE = `(scene) => {
  const cam = scene.cameras.main;
  const head = scene._crosshead;
  if (!head) return null;
  const b = head.getBounds();
  const hw = cam.width / 2;
  const hh = cam.height / 2;
  const z = cam.zoom;
  const canvas = window.__phaserGame.canvas;
  const r = canvas.getBoundingClientRect();
  const kx = r.width / canvas.width;
  const ky = r.height / canvas.height;
  const toPage = (wx, wy) => ({
    x: r.x + (((wx - cam.scrollX - hw) * z) + cam.x + hw) * kx,
    y: r.y + (((wy - cam.scrollY - hh) * z) + cam.y + hh) * ky,
  });
  const tl = toPage(b.x, b.y);
  const box = { x: tl.x, y: tl.y, w: b.width * z * kx, h: b.height * z * ky };

  // Anything painted above the crosshead's depth that overlaps it.
  let covered = 0;
  let by = null;
  const walk = (list) => {
    for (const o of list) {
      if (o === head) continue;
      if (o.visible === false) continue;
      if (o.type === 'Container' && o.list) { walk(o.list); continue; }
      if ((o.depth ?? 0) <= (head.depth ?? 0)) continue;
      if (o.type === 'Rectangle' && !(o.isFilled && (o.fillAlpha ?? 1) > 0.05)
        && !(o.isStroked && (o.strokeAlpha ?? 1) > 0.05)) continue;
      const ob = o.getBounds ? o.getBounds() : null;
      if (!ob) continue;
      const p = toPage(ob.x, ob.y);
      const r2 = { x: p.x, y: p.y, w: ob.width * z * kx, h: ob.height * z * ky };
      const ox = Math.max(0, Math.min(box.x + box.w, r2.x + r2.w) - Math.max(box.x, r2.x));
      const oy = Math.max(0, Math.min(box.y + box.h, r2.y + r2.h) - Math.max(box.y, r2.y));
      const a = ox * oy;
      if (a > covered) {
        covered = a;
        by = o.text || o.texture?.key || o.type;
      }
    }
  };
  walk(scene.children.list);

  // The chart is drawn with a Graphics object, and a Phaser Graphics
  // reports empty bounds — so walking the display list found nothing
  // over the crosshead even while the chart panel was printed across
  // it. Measure against the rig's OWN declared chart rectangle, which
  // is the thing the chart is drawn into.
  const c = scene._g?.chart;
  let chartFrac = 0;
  if (c) {
    const ctl = toPage(c.x, c.y);
    const cr = { x: ctl.x, y: ctl.y, w: c.w * z * kx, h: c.h * z * ky };
    const ox = Math.max(0, Math.min(box.x + box.w, cr.x + cr.w) - Math.max(box.x, cr.x));
    const oy = Math.max(0, Math.min(box.y + box.h, cr.y + cr.h) - Math.max(box.y, cr.y));
    chartFrac = (ox * oy) / Math.max(1, box.w * box.h);
  }

  return {
    box,
    worldY: head.y,
    chartFrac,
    coveredFrac: Math.max(covered / Math.max(1, box.w * box.h), chartFrac),
    coveredBy: chartFrac > covered / Math.max(1, box.w * box.h) ? 'the chart panel' : by,
    onScreen: box.x >= 0 && box.y >= 0
      && box.x + box.w <= window.innerWidth + 1
      && box.y + box.h <= window.innerHeight + 1,
  };
}`;

async function probe(page) {
  return page.evaluate((src) => {
    // eslint-disable-next-line no-new-func
    const fn = new Function(`return (${src});`)();
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === 'MaterialLabScene');
    return scene ? fn(scene) : null;
  }, PROBE);
}

/**
 * What is actually drawn in a box on the screen.
 *
 * The rect-based check above is a model of the screen. This is the
 * screen: it clips a screenshot to the crosshead's own box and counts
 * how much of it is the chart panel's near-black rather than the
 * machine's steel. A Phaser Graphics reports empty bounds, which is
 * why the model was needed at all — and why it should not be the only
 * thing we trust (review item 5).
 */
async function panelDarkFraction(page, box) {
  const clip = {
    x: Math.max(0, Math.round(box.x)),
    y: Math.max(0, Math.round(box.y)),
    width: Math.max(1, Math.round(box.w)),
    height: Math.max(1, Math.round(box.h)),
  };
  const buf = await page.screenshot({ clip, animations: 'disabled' });
  const img = PNG.sync.read(buf);
  let dark = 0;
  let total = 0;
  for (let i = 0; i < img.data.length; i += 4) {
    const r = img.data[i];
    const g = img.data[i + 1];
    const b = img.data[i + 2];
    total += 1;
    // The chart panel and its plot area: near-black, slightly blue.
    if (r < 46 && g < 50 && b < 58) dark += 1;
  }
  return total ? dark / total : 0;
}

for (const vp of SIZES) {
  test(`the UTM crosshead is watchable through a pull at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await bootToScene(page, 'MaterialLabScene');

    const start = await probe(page);
    expect(start, 'the crosshead exists').not.toBeNull();

    // Start a test by touch, with the harness's checked tap helper —
    // the first version rolled its own and missed, so all six sizes
    // failed on "the crosshead never travelled", which is a broken
    // test rather than evidence of anything.
    const started = await tapWidget(page, 'MaterialLabScene',
      (o) => o.type === 'Text' && /START TEST/i.test(o.text || ''));
    expect(started, 'found START TEST to tap').toBe(true);

    // Sample WHILE it pulls. The tween runs for about a second and the
    // readout resets when it ends, so sampling every 220ms after a
    // settle caught a machine that had already finished.
    const samples = [];
    let sawRunning = false;
    for (let i = 0; i < 80; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      const [p, running] = await Promise.all([
        probe(page),
        page.evaluate(() => {
          const sc = window.__phaserGame.scene.getScenes(true)
            .find((s) => s.scene.key === 'MaterialLabScene');
          return Boolean(sc?._testInProgress);
        }),
      ]);
      if (running) {
        sawRunning = true;
        if (p) samples.push(p);
      } else if (sawRunning) {
        break;
      }
      // eslint-disable-next-line no-await-in-loop
      await page.waitForTimeout(50);
    }
    expect(sawRunning, 'the pull ran at all').toBe(true);
    expect(samples.length, 'sampled the pull while it was running')
      .toBeGreaterThan(3);

    await shot(page, 'MaterialLabScene', vp.name, 40, 'crosshead-mid-pull');

    const moved = Math.max(...samples.map((s) => s.worldY))
      - Math.min(...samples.map((s) => s.worldY));
    expect(moved, 'the crosshead actually travelled during the samples')
      .toBeGreaterThan(4);

    const offscreen = samples.filter((s) => !s.onScreen);
    expect(offscreen.length, 'the crosshead stayed on screen').toBe(0);

    // And now the pixels. Take the sample where the crosshead was
    // highest — the end of the stroke, where it used to disappear
    // behind the chart — and look at what is drawn there.
    const highest = samples.reduce((a, b) => (b.worldY < a.worldY ? b : a));
    const darkFrac = await panelDarkFraction(page, highest.box);
    expect(
      darkFrac,
      `${Math.round(darkFrac * 100)}% of the crosshead's box is chart-panel `
      + 'black — it is drawn behind the chart, whatever the rectangles say',
    ).toBeLessThan(0.55);

    const hidden = samples.filter((s) => s.coveredFrac > 0.10);
    expect(
      hidden.length,
      hidden.length
        ? `covered in ${hidden.length}/${samples.length} samples, worst `
          + `${Math.round(Math.max(...hidden.map((h) => h.coveredFrac)) * 100)}% by `
          + `"${hidden[0].coveredBy}"`
        : '',
    ).toBe(0);
  });
}
