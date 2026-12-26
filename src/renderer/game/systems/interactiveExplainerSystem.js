import { getCurrentStep, getActiveQuest, advanceQuest } from './questSystem.js';
import { saveGame } from './saveSystem.js';
import { getExplainer } from '../data/explainers/index.js';
import { getCognitiveQuest } from '../data/cognitiveQuests/index.js';
import { shownChoices } from './quiz/quizOrder.js';

const EXPLAINER_SCENE_KEY = 'ExplainerScene';
const COGNITIVE_SCENE_KEY = 'CognitiveQuestScene';

export function startInteractiveExplainer(scene, explainerId) {
  const explainer = getExplainer(explainerId);
  if (!scene || !explainer) return false;

  const returnSceneKey = scene.scene.key;
  scene.registry.set('dialogEvent', null);
  scene.scene.pause(returnSceneKey);
  scene.scene.launch(EXPLAINER_SCENE_KEY, {
    explainerId,
    returnSceneKey,
  });
  return true;
}

export function completeInteractiveExplainer(scene, data = {}) {
  const explainer = getExplainer(data.explainerId);
  let state = scene.registry.get('gameState');
  const currentStep = getCurrentStep(state);

  if (currentStep?.type === 'explainer' && currentStep.explainerId === data.explainerId) {
    const result = advanceQuest(state);
    if (result.ok) {
      state = result.state;
      scene.registry.set('gameState', state);
      saveGame(state);
    }
  }

  const returnSceneKey = data.returnSceneKey;
  scene.scene.stop(EXPLAINER_SCENE_KEY);
  if (returnSceneKey) {
    scene.scene.resume(returnSceneKey);
  }

  const completionDialog = dialogAfterExplainer(state, explainer);

  if (explainer?.cognitiveQuestId && getCognitiveQuest(explainer.cognitiveQuestId) && returnSceneKey) {
    // The repair step is already saved, so the unanswered question has to be
    // saved too or a reload skips it and its reward.
    state = {
      ...state,
      pendingCognitive: {
        questId: explainer.cognitiveQuestId,
        explainerId: explainer.id,
        jobQuestId: state.activeQuest?.id || null,
      },
    };
    scene.registry.set('gameState', state);
    saveGame(state);
    scene.scene.pause(returnSceneKey);
    scene.scene.launch(COGNITIVE_SCENE_KEY, {
      questId: explainer.cognitiveQuestId,
      returnSceneKey,
      completionDialog,
    });
    return state;
  }

  if (completionDialog) {
    scene.registry.set('dialogEvent', completionDialog);
  } else {
    scene.registry.set('dialogEvent', null);
  }

  return state;
}

function dialogAfterExplainer(state, explainer) {
  const nextStep = getCurrentStep(state);
  if (!nextStep) return null;
  return {
    speaker: nextStep.type === 'quiz' ? 'Zuzu (thinking)' : explainer?.speaker || getActiveQuest(state)?.giver || 'Guide',
    text: nextStep.text,
    choices: nextStep.type === 'quiz' ? shownChoices(nextStep) : null,
    step: nextStep,
  };
}

/**
 * Reopen the question a reload interrupted, when the child comes back to the
 * job it belongs to. Returns true when it did.
 */
export function resumePendingCognitive(scene) {
  const state = scene.registry.get('gameState');
  const pending = state?.pendingCognitive;
  if (!pending || state.activeQuest?.id !== pending.jobQuestId) return false;
  if (!getCognitiveQuest(pending.questId)) return false;

  const returnSceneKey = scene.scene.key;
  scene.registry.set('dialogEvent', null);
  scene.scene.pause(returnSceneKey);
  scene.scene.launch(COGNITIVE_SCENE_KEY, {
    questId: pending.questId,
    returnSceneKey,
    completionDialog: dialogAfterExplainer(state, getExplainer(pending.explainerId)),
  });
  return true;
}

export function cancelInteractiveExplainer(scene, data = {}) {
  const returnSceneKey = data.returnSceneKey;
  scene.scene.stop(EXPLAINER_SCENE_KEY);
  if (returnSceneKey) {
    scene.scene.resume(returnSceneKey);
  }
}
