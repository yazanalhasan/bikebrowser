// Card #203: the Materials Lab at 390x844, measured as page rectangles.
//
// WOOD ran off the left edge, the status banner sat on the testing
// machine, SAMPLES sat under the force readout and the canvas heading sat
// under the HUD's zone pill. `lab-overlaps.spec.js` did not see the
// banner: it skips a shape that lies under a higher depth, and scenery
// sprites are not widgets to it.
import { expect, test } from '../quietTest.js';
import {
  WORLD_TO_PAGE, bootToScene, dismissDialogs, tapAt,
} from './helpers/touchOnly.js';

const KEY = 'MaterialLabScene';

async function measure(page) {
  return page.evaluate(([key, w2p]) => {
    const sc = window.__phaserGame.scene.getScenes(true).find((s) => s.scene.key === key);
    const cam = sc.cameras.main;
    // eslint-disable-next-line no-new-func
    const toPage = new Function(`return (${w2p});`)()(sc, cam);
    const rect = (o) => {
      const b = o.getBounds();
      const sfx = o.scrollFactorX ?? 1;
      const sfy = o.scrollFactorY ?? 1;
      const a = toPage(b.x, b.y, sfx, sfy);
      const z = toPage(b.right, b.bottom, sfx, sfy);
      return { left: a.x, top: a.y, right: z.x, bottom: z.y };
    };
    const all = [];
    const walk = (list) => {
      for (const o of list) {
        if (o.visible === false || o.alpha < 0.05) continue;
        if (o.type === 'Container') { walk(o.list); continue; }
        if (o.getBounds) all.push(o);
      }
    };
    walk(sc.children.list);
    const text = (s) => all.find((o) => o.type === 'Text' && o.text === s);
    const named = (o) => ({
      name: o.text || o.texture?.key || o.type, ...rect(o),
    });
    // Each scale button is its label plus the rectangle drawn around it.
    const buttons = ['WOOD', 'STEEL', 'COPPER'].map((word) => {
      const lbl = text(word);
      const bg = all.find((o) => o.type === 'Rectangle' && o.depth === 3
        && Math.abs(o.x - lbl.x) < 1 && Math.abs(o.y - lbl.y) < 1);
      return { name: word, ...rect(bg) };
    });
    const banner = sc._teachingCalloutBg;
    const samples = text('SAMPLES');
    const heading = text('MATERIALS LAB');
    const frame = all.find((o) => o.texture?.key === 'act1.props.utm_frame');
    const crosshead = all.find((o) => o.texture?.key === 'act1.props.utm_crosshead');
    // Scenery and the faint grid are meant to be drawn over.
    const solid = all.filter((o) => o.depth > 0 && o.type !== 'Graphics');
    const others = (skip) => solid.filter((o) => !skip.includes(o)).map(named);
    const dom = [...document.querySelectorAll('button, [data-hud-card], [data-toast]')]
      .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          name: el.dataset.testid || el.textContent.trim(),
          toast: el.hasAttribute('data-toast'),
          left: r.x, top: r.y, right: r.x + r.width, bottom: r.y + r.height,
        };
      })
      .filter((r) => r.right > r.left);
    return {
      buttons,
      machine: [named(frame), named(crosshead)],
      banner: banner.visible ? named(banner) : null,
      bannerOthers: [...others([banner, sc._teachingCalloutText]), ...dom],
      samples: named(samples),
      samplesOthers: [...others([samples]), ...dom],
      toasts: dom.filter((r) => r.toast),
      // Not the 200x28 walk-in exit strip: it has no label, there is no
      // way to walk here, the toast passes taps through, and the HUD's
      // Leave button (in `dom`) is the way out.
      controls: [
        ...solid.filter((o) => !(o.width === 200 && o.height === 28)).map(named),
        ...dom.filter((r) => !r.toast),
      ],
      heading: heading && heading.alpha > 0.05 && heading.visible ? named(heading) : null,
      dom,
    };
  }, [KEY, WORLD_TO_PAGE]);
}

const hits = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5
  && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
const hitting = (a, list) => list.filter((b) => hits(a, b)).map((b) => `${a.name} / ${b.name}`);

// The longest line the game raises outdoors, and the one in the review shot.
const TOASTS = [
  'Continue your adventure.',
  'Extreme heat (80% water)! Step into tree shade, go indoors, or use Prickly Pear / Hydration Jelly in Pack.',
];

/** Raise a toast through the registry key the game itself writes. */
async function raiseToast(page, message, id) {
  await page.evaluate(([text, key]) => {
    window.__phaserGame.registry.set('mcpAlert', { id: key, message: text, severity: 'info' });
  }, [message, id]);
  await expect(page.locator('[data-toast]')).toContainText(message);
}

function check(m, when) {
  for (const t of m.toasts) {
    expect(hitting(t, m.controls), `toast ${when}`).toEqual([]);
    expect(t.left, `toast left edge ${when}`).toBeGreaterThanOrEqual(0);
    expect(t.right, `toast right edge ${when}`).toBeLessThanOrEqual(390);
    expect(t.bottom, `toast bottom edge ${when}`).toBeLessThanOrEqual(844);
  }
  for (const b of m.buttons) {
    expect(b.left, `${b.name} left edge ${when}`).toBeGreaterThanOrEqual(0);
    expect(b.right, `${b.name} right edge ${when}`).toBeLessThanOrEqual(390);
    expect(b.bottom, `${b.name} bottom edge ${when}`).toBeLessThanOrEqual(844);
    expect(hitting(b, [...m.machine, ...m.dom]), `${b.name} is clear ${when}`).toEqual([]);
  }
  if (m.banner) expect(hitting(m.banner, m.bannerOthers), `banner ${when}`).toEqual([]);
  expect(hitting(m.samples, m.samplesOthers), `SAMPLES ${when}`).toEqual([]);
  if (m.heading) expect(hitting(m.heading, m.dom), `heading ${when}`).toEqual([]);
}

test('Materials Lab fits a 390x844 phone: buttons, banner, SAMPLES, heading', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await bootToScene(page, KEY);
  await dismissDialogs(page);
  await page.waitForTimeout(1200);

  const idle = await measure(page);
  await page.screenshot({ path: testInfo.outputPath('390x844-idle.png') });
  expect(idle.banner, 'the status banner is up').not.toBeNull();
  check(idle, 'at rest');

  for (const [i, message] of TOASTS.entries()) {
    await raiseToast(page, message, `bounds_${i}`);
    const toasted = await measure(page);
    await page.screenshot({ path: testInfo.outputPath(`390x844-toast-${i}.png`) });
    expect(toasted.toasts, 'the toast is measured').toHaveLength(1);
    check(toasted, `with toast ${i}`);
  }

  // The readout grows to two rows once the numbers are live.
  const start = await page.evaluate(([key, w2p]) => {
    const sc = window.__phaserGame.scene.getScenes(true).find((s) => s.scene.key === key);
    // eslint-disable-next-line no-new-func
    const toPage = new Function(`return (${w2p});`)()(sc, sc.cameras.main);
    return toPage(sc._startBtnBg.x, sc._startBtnBg.y, 1, 1);
  }, [KEY, WORLD_TO_PAGE]);
  await tapAt(page, start.x, start.y);
  await page.waitForTimeout(2200);
  const running = await measure(page);
  await page.screenshot({ path: testInfo.outputPath('390x844-running.png') });
  check(running, 'during a pull');
});
