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

    // The quiz answers are shown in a seeded shuffle, so button 0 is not always the right one (this test failed
    // about two runs in three when it assumed so). Press the right answer where the child is actually shown it.
    const answer = await page.waitForFunction(() => {
      const choices = window.__phaserGame.registry.get('dialogEvent')?.choices || [];
      const index = choices.findIndex((c) => /A hole lets the air out/.test(c?.label ?? c));
      return index < 0 ? null : { index };
    });
    const { index } = await answer.jsonValue();

    await page.evaluate((i) => {
      window.__phaserGame.scene.getScene('StreetBlockScene').advanceFromDialog(i);
    }, index);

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
});
