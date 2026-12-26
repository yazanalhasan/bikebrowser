// flat-tire-flow.smoke.spec.js — catches the fragile early-game repair path.

import { test, expect } from '../quietTest.js';
import { waitForGameBoot } from './helpers/gameBoot.js';

function baseState() {
  return {
    version: 6,
    player: { x: 400, y: 350, scene: 'StreetBlockScene' },
    inventory: ['tire_lever', 'patch_kit', 'wrench', 'chain_lube'],
    completedQuests: [],
    activeQuest: { id: 'flat_tire_repair', stepIndex: 0 },
    upgrades: [],
    zuzubucks: 0,
    reputation: 0,
    hasSeenOnboarding: true,
    journal: [],
    gameSettings: {
      speechEnabled: false,
      autoSpeak: false,
      speechRate: 0.9,
      complexityMode: 'adaptive',
      mensaMode: false,
    },
    knownRecipes: ['healing_salve', 'energy_cake', 'hydration_jelly'],
    knownWorkbenchRecipes: [],
    solvedChallenges: [],
    solvedCognitiveQuests: [],
    cognitiveProfile: {
      patternSkill: 0.5,
      spatialSkill: 0.5,
      logicSkill: 0.5,
      optimizationSkill: 0.5,
      sequenceSkill: 0.5,
    },
    cognitiveUnlocks: [],
    cognitiveStats: { solved: 0, attempts: 0, byType: {} },
    cognitiveAnswers: [],
    observations: [],
    materialLog: [],
    derivedAnswers: {},
    sideQuests: {},
    worldMap: { lastVisited: null, visitCount: {} },
    solvedObstacles: [],
    milestones: { completed: [], completedAt: {}, unlocked: [], currentPhase: 1 },
    discovery: { tiles: [], width: 0, height: 0, tile: 32 },
    timestamp: new Date().toISOString(),
  };
}

test.describe('flat tire repair flow', () => {
  test('street bike interaction reaches explainer and cognitive scene boots', async ({ page }) => {
    const runtimeErrors = [];
    page.on('pageerror', (err) => runtimeErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') runtimeErrors.push(msg.text());
    });

    await page.addInitScript((state) => {
      localStorage.setItem('bikebrowser_game_save', JSON.stringify(state));
    }, baseState());

    await waitForGameBoot(page);

    await page.evaluate(() => {
      const game = window.__phaserGame;
      game.scene.start('StreetBlockScene');
    });

    await page.waitForFunction(() => {
      const game = window.__phaserGame;
      return game?.scene?.getScene('StreetBlockScene')?.scene?.isActive();
    });

    await page.evaluate(() => {
      const scene = window.__phaserGame.scene.getScene('StreetBlockScene');
      scene._handleRamirezBikeInteract();
    });

    await expect.poll(async () => page.evaluate(() => {
      const state = window.__phaserGame.registry.get('gameState');
      return state.activeQuest?.stepIndex;
    })).toBe(1);

    await page.evaluate(() => {
      const scene = window.__phaserGame.scene.getScene('StreetBlockScene');
      scene._handleRamirezBikeInteract();
    });

    await page.waitForFunction(() => {
      const game = window.__phaserGame;
      return game?.scene?.getScene('ExplainerScene')?.scene?.isActive();
    });

    await page.evaluate(() => {
      const game = window.__phaserGame;
      const street = game.scene.getScene('StreetBlockScene');
      street.scene.stop('ExplainerScene');
      street.scene.launch('CognitiveQuestScene', {
        questId: 'flat_tire_reasoning',
        returnSceneKey: 'StreetBlockScene',
      });
    });

    await page.waitForFunction(() => {
      const game = window.__phaserGame;
      return game?.scene?.getScene('CognitiveQuestScene')?.scene?.isActive();
    });

    const relevantErrors = runtimeErrors.filter((message) =>
      !message.includes('UX audit service error'),
    );
    expect(relevantErrors).toEqual([]);
  });

  // Card #280: the question was only held in memory, so a reload on it
  // skipped to the tire lever and the 5 Zuzubucks could not be earned.
  for (const via of ['_handleNpcInteract', '_handleRamirezBikeInteract']) {
    test(`a reload on the unanswered Silent Leak asks it again (${via})`, async ({ page }) => {
      test.setTimeout(120_000); // three real page loads
      const save = baseState();
      save.activeQuest = { id: 'flat_tire_repair', stepIndex: 2 };
      // Seed once only: the reload must read what the game itself saved.
      await page.addInitScript((s) => {
        if (!localStorage.getItem('bikebrowser_game_save')) {
          localStorage.setItem('bikebrowser_game_save', JSON.stringify(s));
        }
      }, save);

      const toStreet = async () => {
        await waitForGameBoot(page);
        await page.evaluate(() => window.__phaserGame.scene.start('StreetBlockScene'));
        await page.waitForFunction(() => window.__phaserGame.scene.isActive('StreetBlockScene'));
      };
      const interact = () => page.evaluate((method) => {
        const scene = window.__phaserGame.scene.getScene('StreetBlockScene');
        scene[method]('mrs_ramirez', 'flat_tire_repair');
      }, via);
      const questionOpen = () => page.waitForFunction(() => {
        const scene = window.__phaserGame.scene.getScene('CognitiveQuestScene');
        return scene.scene.isActive() && scene.optionCards?.size === 3;
      });
      const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('bikebrowser_game_save')));

      await toStreet();
      await interact();
      await page.waitForFunction(() => window.__phaserGame.scene.isActive('ExplainerScene'));
      await page.evaluate(async () => {
        const { completeInteractiveExplainer } = await import('/src/renderer/game/systems/interactiveExplainerSystem.js');
        completeInteractiveExplainer(window.__phaserGame.scene.getScene('ExplainerScene'), {
          explainerId: 'flat_tire', returnSceneKey: 'StreetBlockScene',
        });
      });
      await questionOpen();

      await page.reload();
      await toStreet();
      await interact();
      await questionOpen();

      await page.evaluate(() => {
        const scene = window.__phaserGame.scene.getScene('CognitiveQuestScene');
        scene.optionCards.get('nail').card.emit('pointerdown');
        scene.continueButton.emit('pointerdown');
      });
      await expect.poll(async () => (await saved()).zuzubucks).toBe(5);
      expect((await saved()).pendingCognitive).toBeNull();

      // Answered: the next visit carries on with the repair.
      await page.reload();
      await toStreet();
      await interact();
      expect(await page.evaluate(() => window.__phaserGame.scene.isActive('CognitiveQuestScene'))).toBe(false);
    });
  }

  test('street bike applies tire tools after explainer', async ({ page }) => {
    const runtimeErrors = [];
    page.on('pageerror', (err) => runtimeErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') runtimeErrors.push(msg.text());
    });

    const state = baseState();
    state.activeQuest = { id: 'flat_tire_repair', stepIndex: 3 };

    await page.addInitScript((saveState) => {
      localStorage.setItem('bikebrowser_game_save', JSON.stringify(saveState));
    }, state);

    await waitForGameBoot(page);

    await page.evaluate(() => {
      const game = window.__phaserGame;
      game.scene.start('StreetBlockScene');
    });

    await page.waitForFunction(() => {
      const game = window.__phaserGame;
      return game?.scene?.getScene('StreetBlockScene')?.scene?.isActive();
    });

    await page.evaluate(() => {
      window.__phaserGame.scene.getScene('StreetBlockScene')._handleRamirezBikeInteract();
    });

    await expect.poll(async () => page.evaluate(() => {
      return window.__phaserGame.registry.get('gameState').activeQuest?.stepIndex;
    })).toBe(4);

    // By its words, not its position: answer order is shuffled per child, so
    // "choice 0" is whichever answer this save happens to show first.
    await page.getByRole('button', { name: 'A hole lets the air out', exact: true }).click();

    await expect.poll(async () => page.evaluate(() => {
      return window.__phaserGame.registry.get('gameState').activeQuest?.stepIndex;
    })).toBe(5);

    await page.evaluate(() => {
      window.__phaserGame.scene.getScene('StreetBlockScene')._handleRamirezBikeInteract();
    });

    await expect.poll(async () => page.evaluate(() => {
      return window.__phaserGame.registry.get('gameState').activeQuest?.stepIndex;
    })).toBe(6);

    const relevantErrors = runtimeErrors.filter((message) =>
      !message.includes('UX audit service error'),
    );
    expect(relevantErrors).toEqual([]);
  });

  // Card #277: a keyboard-only child stopped at the puncture. Tab walked the HUD behind the card and no key
  // could pick a part of the wheel. Nothing below touches a scene method to answer: real key presses only.
  test('leak, tube, patch and clue can be finished by keyboard alone', async ({ page }) => {
    const runtimeErrors = [];
    page.on('pageerror', (err) => runtimeErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') runtimeErrors.push(msg.text());
    });

    const state = baseState();
    state.activeQuest = { id: 'flat_tire_repair', stepIndex: 1 };
    await page.addInitScript((saveState) => {
      localStorage.setItem('bikebrowser_game_save', JSON.stringify(saveState));
    }, state);
    await waitForGameBoot(page);
    await page.evaluate(() => window.__phaserGame.scene.start('StreetBlockScene'));
    await page.waitForFunction(() => window.__phaserGame?.scene?.getScene('StreetBlockScene')?.scene?.isActive());
    await page.evaluate(() => window.__phaserGame.scene.getScene('StreetBlockScene')._handleRamirezBikeInteract());

    const overlayReady = (key) => page.waitForFunction((k) => {
      const scene = window.__phaserGame.scene.getScene(k);
      return scene.scene.isActive() && scene._keys;
    }, key);
    const scene = (fn) => page.evaluate(fn);
    const domFocus = () => page.evaluate(() => document.activeElement?.tagName);
    const stepIs = (n) => expect.poll(() => scene(() => {
      const s = window.__phaserGame.scene.getScene('ExplainerScene');
      return s._advancing ? -1 : s._stepIndex;
    })).toBe(n);

    await overlayReady('ExplainerScene');

    // Tab goes round the exercise and never leaves it for the HUD.
    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press('Tab');
      expect(await domFocus()).toBe('BODY');
    }

    // Tab to a part by the label it shows, then press it.
    const tabToLabel = async (id) => {
      for (let i = 0; i < 6; i += 1) {
        await page.keyboard.press('Tab');
        const shown = await page.evaluate(
          (wanted) => window.__phaserGame.scene.getScene('ExplainerScene')._elementLabels.has(wanted), id,
        );
        if (shown) return;
      }
      throw new Error(`Tab never reached ${id}`);
    };

    await tabToLabel('hole');
    await page.keyboard.press('Enter');
    await stepIs(1);
    await tabToLabel('tube');
    await page.keyboard.press(' ');
    await stepIs(2);

    // The patch takes the focus on its own step: pick it up, walk it to the hole, drop it.
    await page.keyboard.press('Enter');
    const moves = await scene(() => {
      const s = window.__phaserGame.scene.getScene('ExplainerScene');
      const stride = s.layout.hole.r * 3;
      return {
        x: Math.round((s.layout.hole.x - s.patch.x) / stride),
        y: Math.round((s.layout.hole.y - s.patch.y) / stride),
      };
    });
    for (let i = 0; i < Math.abs(moves.x); i += 1) await page.keyboard.press(moves.x > 0 ? 'ArrowRight' : 'ArrowLeft');
    for (let i = 0; i < Math.abs(moves.y); i += 1) await page.keyboard.press(moves.y > 0 ? 'ArrowDown' : 'ArrowUp');
    await page.keyboard.press('Enter');

    // The clue: Tab along the answers until the right one turns the card to Continue.
    await overlayReady('CognitiveQuestScene');
    const solved = () => scene(() => window.__phaserGame.scene.getScene('CognitiveQuestScene')._canContinue);
    for (let i = 0; i < 4 && !(await solved()); i += 1) {
      await page.keyboard.press('Enter');
      if (!(await solved())) await page.keyboard.press('Tab');
      expect(await domFocus()).toBe('BODY');
    }
    expect(await solved()).toBe(true);
    await page.keyboard.press('Enter'); // Continue holds the focus
    await page.waitForFunction(() => !window.__phaserGame.scene.getScene('CognitiveQuestScene').scene.isActive());

    const after = await scene(() => ({
      step: window.__phaserGame.registry.get('gameState').activeQuest?.stepIndex,
      solved: window.__phaserGame.registry.get('gameState').solvedCognitiveQuests,
    }));
    expect(after.step).toBe(3); // past the explainer: on to the tire lever
    expect(after.solved).toContain('flat_tire_reasoning');

    expect(runtimeErrors.filter((m) => !m.includes('UX audit service error'))).toEqual([]);
  });

  // Art review #636 on card #277: on a phone the keyboard hint ran into the instruction card and off the panel.
  test('on a phone the keyboard hints stay below the instruction and inside the panel', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const state = baseState();
    state.activeQuest = { id: 'flat_tire_repair', stepIndex: 1 };
    await page.addInitScript((saveState) => {
      localStorage.setItem('bikebrowser_game_save', JSON.stringify(saveState));
    }, state);
    await waitForGameBoot(page);
    await page.evaluate(() => window.__phaserGame.scene.start('StreetBlockScene'));
    await page.waitForFunction(() => window.__phaserGame?.scene?.getScene('StreetBlockScene')?.scene?.isActive());
    await page.evaluate(() => window.__phaserGame.scene.getScene('StreetBlockScene')._handleRamirezBikeInteract());
    await page.waitForFunction(() => window.__phaserGame.scene.getScene('ExplainerScene')._keys);
    // Straight to the patch step, with the keyboard in use so the hint is shown.
    await page.keyboard.press('Tab');
    await page.evaluate(() => {
      const s = window.__phaserGame.scene.getScene('ExplainerScene');
      s._stepIndex = 2;
      s._renderStep();
    });

    const measure = () => page.evaluate(() => {
      const s = window.__phaserGame.scene.getScene('ExplainerScene');
      const box = (o) => { const b = o.getBounds(); return { top: b.top, bottom: b.bottom }; };
      const { panel, patch } = s.layout;
      return {
        hint: s.feedbackText.text,
        feedback: box(s.feedbackText),
        instruction: box(s.instructionText),
        patchBottom: patch.y + patch.h / 2,
        panelBottom: panel.y + panel.h / 2,
      };
    });
    for (const key of [null, 'Enter']) {
      if (key) await page.keyboard.press(key);
      const m = await measure();
      expect(m.hint).toMatch(key ? /Arrows move/ : /Press Enter/);
      expect(m.instruction.top).toBeGreaterThan(m.patchBottom);
      expect(m.feedback.top).toBeGreaterThanOrEqual(m.instruction.bottom);
      expect(m.feedback.bottom).toBeLessThanOrEqual(m.panelBottom);
    }
    await page.screenshot({ path: 'test-results/card277-phone-hint.png' });
  });

});
