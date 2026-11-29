// The "Collected" toast can be read for as long as it is there, and it
// is not parked over the d-pad on a short screen.
//
// Owner screenshot (Copper Mine, 1024x486): white on see-through blue,
// 30% opacity from 4.5 s until it was removed, sitting on the scene
// just above the d-pad.
//
// The unit test holds the numbers; this measures the glass - computed
// opacity on every frame of the toast's life, the computed ground, and
// where the box actually lands against the real HUD.
import { expect, test } from 'playwright/test';

import { bootToScene, dismissDialogs, shot } from './helpers/touchOnly.js';

const SIZES = [
  { name: '1024x486', width: 1024, height: 486 },
  { name: '844x390-landscape', width: 844, height: 390 },
  { name: '667x375-landscape', width: 667, height: 375 },
  { name: '390x844', width: 390, height: 844 },
  { name: '1280x720', width: 1280, height: 720 },
];

const MESSAGE = 'Collected: Copper Ore Sample! A chunk of native copper from the mine wall.';

/** Raise the toast the way BaseSubScene does, and film its whole life. */
const FILM = `(message) => new Promise((resolve) => {
  const game = window.__phaserGame;
  const t0 = performance.now();
  const frames = [];
  let rect = null; let ground = null; let ink = null;
  game.registry.set('mcpAlert', { id: 'collect_e2e_' + Date.now(), message, severity: 'info' });
  const tick = () => {
    const age = performance.now() - t0;
    // THIS toast, by its words: an earlier one (a heat warning, a
    // first-entry hint) can still be in the DOM for a moment, already
    // faded, until React swaps it for the new one.
    const el = [...document.querySelectorAll('[data-toast]')]
      .find((n) => n.textContent.includes(message));
    if (el) {
      const cs = getComputedStyle(el);
      frames.push({ age, opacity: Number(cs.opacity) });
      if (!rect && age > 600) {
        const b = el.getBoundingClientRect();
        rect = { x: b.x, y: b.y, w: b.width, h: b.height };
        ground = cs.backgroundColor;
        ink = cs.color;
      }
    } else if (frames.length) {
      frames.push({ age, opacity: null });
    }
    if (age < 8200) { requestAnimationFrame(tick); return; }
    const hud = [];
    document.querySelectorAll('button, [role="button"]').forEach((b) => {
      const r = b.getBoundingClientRect();
      const cs = getComputedStyle(b);
      if (r.width < 8 || r.height < 8) return;
      if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') return;
      hud.push({ x: r.x, y: r.y, w: r.width, h: r.height,
        name: (b.getAttribute('aria-label') || b.textContent || 'button').trim().slice(0, 24) });
    });
    resolve({ frames, rect, ground, ink, hud });
  };
  requestAnimationFrame(tick);
})`;

function luminance([r, g, b]) {
  const ch = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

for (const vp of SIZES) {
  test(`the Collected toast is readable for its whole life at ${vp.name}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await bootToScene(page, 'CopperMineScene');
    await dismissDialogs(page);
    await page.waitForTimeout(400);

    const filming = page.evaluate(([src, m]) => {
      // eslint-disable-next-line no-new-func
      return new Function(`return (${src});`)()(m);
    }, [FILM, MESSAGE]);
    // A picture of it mid-life, for a person to look at.
    await page.waitForTimeout(1500);
    await shot(page, 'CopperMineScene', vp.name, 70, 'collected-toast');
    const film = await filming;

    const seen = film.frames.filter((f) => f.opacity != null);
    expect(seen.length, 'the toast appeared and was filmed').toBeGreaterThan(60);

    // Whole while it is there. 5.5 s is past the old 4.5 s dimming and
    // before the exit fade.
    const reading = seen.filter((f) => f.age < 5500);
    const dimmest = Math.min(...reading.map((f) => f.opacity));
    const firstDim = reading.find((f) => f.opacity < 0.99);
    expect(dimmest, `dimmed to ${dimmest} at ${firstDim ? Math.round(firstDim.age) : '-'} ms `
      + 'while a child is still reading it').toBeGreaterThanOrEqual(0.99);

    // It never rests half-faded: once it starts to go, it is gone
    // within half a second.
    const firstFade = seen.find((f) => f.opacity < 0.99);
    const last = seen[seen.length - 1];
    if (firstFade) {
      const lingering = seen.filter((f) => f.age > firstFade.age + 600 && f.opacity > 0.02);
      expect(lingering.length, `still ${lingering[0]?.opacity} visible `
        + `${lingering[0] ? Math.round(lingering[0].age - firstFade.age) : 0} ms after it began to fade`)
        .toBe(0);
    }
    expect(last.age, `still on screen at ${Math.round(last.age)} ms`).toBeLessThan(7600);

    // A solid ground the white words stand out on.
    const g = film.ground.match(/[\d.]+/g).map(Number);
    expect(g.length === 3 || g[3] === 1, `the ground is see-through: ${film.ground}`).toBe(true);
    const i = film.ink.match(/[\d.]+/g).map(Number);
    const [hi, lo] = [luminance(g), luminance(i)].sort((a, b) => b - a);
    const ratio = (hi + 0.05) / (lo + 0.05);
    expect(ratio, `${film.ink} on ${film.ground} is ${ratio.toFixed(2)}:1`)
      .toBeGreaterThanOrEqual(4.5);

    // On the screen, and not on top of anything a child presses.
    const r = film.rect;
    expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= vp.width && r.y + r.h <= vp.height,
      `the toast runs off the screen: ${JSON.stringify(r)}`).toBe(true);
    const under = film.hud.filter((b) => (
      r.x < b.x + b.w && r.x + r.w > b.x && r.y < b.y + b.h && r.y + r.h > b.y));
    expect(under.map((b) => b.name), 'the toast covers HUD controls').toEqual([]);

    if (vp.height <= 500) {
      // Short screen: top centre, out of the play area above the d-pad.
      expect(r.y + r.h, `the toast's bottom edge at ${Math.round(r.y + r.h)} of ${vp.height}`)
        .toBeLessThan(vp.height / 2);
      expect(Math.abs(r.x + r.w / 2 - vp.width / 2), 'centred').toBeLessThanOrEqual(8);
    }
  });
}
