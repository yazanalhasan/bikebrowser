// A correct answer that is not at the top still scores correct.
//
// The owner's MUST of 2026-11-28, point 5: "an e2e at one phone size:
// answer a quiz by tapping the correct option in a non-first position
// and confirm it scores correct."
//
// This is the end of the chain the unit tests cover in pieces: the
// bank is shuffled by quizOrder, the card renders that order, the
// child's finger lands on a button, and the scorer reads the array the
// card rendered. If any link used the file order instead, a child who
// answered correctly would be told he was wrong — which is worse than
// the always-first bug this fixes.
import { expect, test } from '../quietTest.js';

import { bootToScene, dismissDialogs } from './helpers/touchOnly.js';

const PHONE = { width: 390, height: 844 };

test('a correct answer below the top scores correct at 390x844',
  async ({ page }) => {
    await page.setViewportSize(PHONE);
    await bootToScene(page, 'ZuzuGarageScene');
    await dismissDialogs(page);

    // Ask the real system for questions until one has its correct
    // answer somewhere other than first. The shuffle is seeded, so
    // this is looking across questions, not re-rolling one.
    const staged = await page.evaluate(() => {
      const game = window.__phaserGame;
      const scene = game.scene.getScenes(true).find((s) => s.registry);
      const physEd = scene.registry.get('mcp')?.getSystem?.('physics_education');
      if (!physEd?.generateQuestion) return null;

      for (let i = 0; i < 60; i += 1) {
        const q = physEd.generateQuestion();
        if (!q || !Array.isArray(q.choices)) continue;
        const at = q.choices.findIndex((c) => c.correct);
        if (at <= 0) continue;
        // generateQuestion has already made this the active question,
        // so the scorer will read this very array.
        scene.registry.set('physicsQuestion', q);
        return {
          at,
          total: q.choices.length,
          correctLabel: q.choices[at].label,
          question: q.question,
        };
      }
      return { at: -1 };
    });

    expect(staged, 'the physics education system is running').not.toBeNull();
    expect(staged.at, 'a question whose correct answer is not first')
      .toBeGreaterThan(0);

    // The card is DOM. Tap the button that says the right words —
    // which is what a child does, and what index 0 cannot be.
    const answer = page.locator('button', { hasText: staged.correctLabel });
    await expect(answer.first()).toBeVisible();
    // The card ignores taps for a moment after it opens.
    await expect(answer.first()).toBeEnabled();
    const box = await answer.first().boundingBox();
    expect(box, 'the correct answer is on the screen').not.toBeNull();
    expect(box.height, 'and is finger-sized').toBeGreaterThanOrEqual(44);

    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(600);

    const verdict = await page.evaluate(() => {
      const alert = window.__phaserGame.registry.get('mcpAlert');
      return alert ? { message: alert.message, severity: alert.severity } : null;
    });

    expect(verdict, 'the game said something about the answer').not.toBeNull();
    expect(verdict.message,
      `tapping "${staged.correctLabel}" at position ${staged.at + 1} of `
      + `${staged.total} should be marked correct`).toMatch(/^Correct!/);
    expect(verdict.severity).toBe('info');
  });

test('a wrong answer below the top is still marked wrong at 390x844',
  async ({ page }) => {
    // The other half: a test that only checked "correct" would pass if
    // everything were marked correct.
    await page.setViewportSize(PHONE);
    await bootToScene(page, 'ZuzuGarageScene');
    await dismissDialogs(page);

    const staged = await page.evaluate(() => {
      const game = window.__phaserGame;
      const scene = game.scene.getScenes(true).find((s) => s.registry);
      const physEd = scene.registry.get('mcp')?.getSystem?.('physics_education');
      if (!physEd?.generateQuestion) return null;
      for (let i = 0; i < 60; i += 1) {
        const q = physEd.generateQuestion();
        if (!q || !Array.isArray(q.choices)) continue;
        const wrongAt = q.choices.findIndex((c, idx) => idx > 0 && !c.correct);
        if (wrongAt <= 0) continue;
        scene.registry.set('physicsQuestion', q);
        return { wrongAt, wrongLabel: q.choices[wrongAt].label };
      }
      return { wrongAt: -1 };
    });

    expect(staged, 'the physics education system is running').not.toBeNull();
    expect(staged.wrongAt).toBeGreaterThan(0);

    const answer = page.locator('button', { hasText: staged.wrongLabel });
    await expect(answer.first()).toBeEnabled();
    const box = await answer.first().boundingBox();
    expect(box).not.toBeNull();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(600);

    const verdict = await page.evaluate(() => window.__phaserGame.registry.get('mcpAlert'));
    expect(verdict).not.toBeNull();
    expect(verdict.message).toMatch(/^Not quite/);
  });
