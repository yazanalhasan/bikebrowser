// The physics quiz fits the screen, and waits its turn.
//
// Review item 1. At 844x390 the card came to 473px in a 390px
// viewport and the container centred it, so the heading and the first
// part of the question were off the top with no way to scroll to
// them — while the answers below stayed tappable, which is worse than
// unreachable: a child could answer a question they could not finish
// reading. It also opened on top of the lab's takeaway modal, hiding
// both that card's "Got it" and the Leave control.
//
// The question is raised the way the game raises it — through the
// physics education system's own generateQuestion, published on the
// registry key the HUD listens to — rather than by poking a shape
// into React's state.
import { expect, test } from '../quietTest.js';

import {
  MIN_BODY_CSS_PX, MIN_TAP_CSS_PX, VIEWPORTS, bootToScene, dismissDialogs,
  shot, tapAt,
} from './helpers/touchOnly.js';

/** Ask the game for a real question, the way MCPSystem does. */
async function raiseQuestion(page) {
  return page.evaluate(() => {
    const game = window.__phaserGame;
    const scene = game.scene.getScenes(true).find((s) => s.registry);
    const mcp = scene.registry.get('mcp');
    const physEd = mcp?.getSystem?.('physics_education');
    if (!physEd?.generateQuestion) return null;

    // The WORST question the bank can produce, not a random one.
    // Sampling one made this test a coin toss: a short question fits
    // a 390px-tall screen even with the bug, and the first mutation
    // run passed for that reason alone.
    let worst = null;
    let worstLen = -1;
    for (let i = 0; i < 40; i += 1) {
      const q = physEd.generateQuestion();
      if (!q) continue;
      const len = q.question.length
        + q.choices.reduce((n, c) => n + String(c.label).length, 0);
      if (len > worstLen) { worstLen = len; worst = q; }
    }
    if (!worst) return null;
    // ONE write, with no null before it. The first write to a key is
    // a `setdata` event, not `changedata`, and that difference is
    // what kept the quiz from ever appearing in a fresh session. A
    // test that nulls the key first quietly repairs the bug it is
    // supposed to be guarding (review item 4).
    scene.registry.set('physicsQuestion', worst);
    return {
      question: worst.question,
      choices: worst.choices.length,
      length: worstLen,
    };
  });
}

for (const vp of VIEWPORTS) {
  test(`the quiz fits and can be answered at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await bootToScene(page, 'StreetBlockScene');
    await dismissDialogs(page);

    const asked = await raiseQuestion(page);
    expect(asked, 'the physics system produced a question').not.toBeNull();
    await page.waitForTimeout(400);

    const card = page.locator('.bg-white.rounded-2xl.shadow-2xl').first();
    await expect(card).toBeVisible();
    await shot(page, 'quiz', vp.name, 90, 'quiz-open');

    // Every part of it is on the screen. The failure this replaces is
    // "the top 82px are off the viewport and cannot be scrolled to".
    const box = await card.boundingBox();
    expect(box.y, 'the card starts on the screen').toBeGreaterThanOrEqual(-1);
    expect(box.y + box.height, 'and ends on it')
      .toBeLessThanOrEqual(vp.height + 1);

    // The question is readable AND not clipped. Measuring the card's
    // outer box said "it fits" while the question's own scroll box
    // held 85px of text in 66px of space and the fourth answer was
    // cut off below it (review item 4).
    const question = card.locator('div').filter({ hasText: asked.question }).last();
    const qSize = await question.evaluate(
      (el) => parseFloat(window.getComputedStyle(el).fontSize));
    expect(qSize, 'question text size').toBeGreaterThanOrEqual(MIN_BODY_CSS_PX);

    const clipped = await card.evaluate((root) => {
      const out = [];
      const walk = (el) => {
        const cs = window.getComputedStyle(el);
        const scrolls = /auto|scroll/.test(cs.overflowY);
        if (!scrolls && el.scrollHeight > el.clientHeight + 1) {
          out.push(`${el.className.toString().slice(0, 40)}: `
            + `${el.scrollHeight} of content in ${el.clientHeight}`);
        }
        for (const child of el.children) walk(child);
      };
      walk(root);
      return out;
    });
    expect(clipped, 'content hidden with no way to scroll to it').toEqual([]);

    // Every answer is inside the card's visible rectangle.
    const cardBox = await card.boundingBox();

    // Every answer is a finger-sized control with readable text.
    const answers = card.getByRole('button');
    const count = await answers.count();
    expect(count, 'answers plus Skip').toBeGreaterThan(1);
    for (let i = 0; i < count; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      const b = await answers.nth(i).boundingBox();
      // eslint-disable-next-line no-await-in-loop
      const fs = await answers.nth(i).evaluate(
        (el) => parseFloat(window.getComputedStyle(el).fontSize));
      // eslint-disable-next-line no-await-in-loop
      const label = (await answers.nth(i).innerText()).trim().slice(0, 32);
      expect(b.height, `"${label}" is ${b.height}px tall`)
        .toBeGreaterThanOrEqual(MIN_TAP_CSS_PX);
      expect(fs, `"${label}" is ${fs}px`).toBeGreaterThanOrEqual(MIN_BODY_CSS_PX);
      expect(b.y, `"${label}" starts on screen`).toBeGreaterThanOrEqual(-1);
      expect(b.y + b.height, `"${label}" ends on screen`)
        .toBeLessThanOrEqual(vp.height + 1);
      // And inside the card, not spilling past its edge.
      expect(b.y + b.height, `"${label}" is inside the card`)
        .toBeLessThanOrEqual(cardBox.y + cardBox.height + 1);
    }

    // Answer it by touch, once the card takes taps.
    await expect(answers.first()).toBeEnabled();
    const first = await answers.first().boundingBox();
    await tapAt(page, first.x + first.width / 2, first.y + first.height / 2);
    await page.waitForTimeout(500);
    await expect(card, 'answering closes the quiz').toBeHidden();
    await shot(page, 'quiz', vp.name, 91, 'quiz-answered');
  });
}

test('the quiz waits while a scene modal is up', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await bootToScene(page, 'MaterialLabScene');
  await dismissDialogs(page);

  // Put the lab's own modal on the screen.
  await page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === 'MaterialLabScene');
    scene._showComparisonPanel();
  });
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => {
    const scene = window.__phaserGame.scene.getScenes(true)
      .find((s) => s.scene.key === 'MaterialLabScene');
    return Boolean(scene.registry.get('sceneModalOpen'));
  }), 'the scene says it has a modal open').toBe(true);

  const asked = await raiseQuestion(page);
  test.skip(!asked, 'no question available in this scene');
  await page.waitForTimeout(500);

  const card = page.locator('.bg-white.rounded-2xl.shadow-2xl').first();
  await expect(card,
    'the quiz must not open over a scene modal — it hid the takeaway\'s '
    + '"Got it" and the Leave control').toBeHidden();
  await shot(page, 'quiz', '844x390-landscape', 92, 'quiz-held-behind-modal');
});
