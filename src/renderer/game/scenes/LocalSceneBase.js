/**
 * LocalSceneBase — common foundation for all zoomed-in local scenes.
 *
 * Provides:
 *   - World bounds and collision boundary
 *   - Player spawning with larger scale (zoomed-in feel)
 *   - Exit zone management (fade transitions to other scenes)
 *   - NPC management and interaction
 *   - Interactable prop system
 *   - Action key input (E key + touch)
 *   - Camera setup (tighter framing)
 *   - Audio transition
 *   - Save system integration
 *   - Common update loop
 *
 * Subclasses override:
 *   createWorld()    — build the scene's visual layout and props
 *   onUpdate(dt)     — optional per-frame logic
 *   getSceneKey()    — return the scene key string
 *   getWorldSize()   — return { width, height } for this scene
 */

import { isStaleInformationalDialog } from '../systems/staleDialog.js';
import Phaser from 'phaser';
import Player from '../entities/Player.js';
import Npc from '../entities/Npc.js';
import { saveGame } from '../systems/saveSystem.js';
import { transitionTo } from '../systems/sceneTransition.js';
import {
  enforceReadableText, expandSmallTapTargets,
} from '../systems/phoneReadable.js';
import { SCENE_MAP, getSpawn } from '../systems/sceneRegistry.js';
import MCPSystem from '../systems/MCPSystem.js';
import { spawnObstacles } from '../systems/obstacleSystem.js';
import { advanceQuest, getCurrentStep, syncForageStepWithInventory, syncForageStepWithInventoryDetailed } from '../systems/questSystem.js';
import ITEMS from '../data/items.js';
import { pickNearestInteractTarget } from '../systems/interactPriority.js';
import { interpolateStepText } from '../systems/questTemplating.js';
import {
  dialogForStep, listenerOpenedDialog, sfxForStep, NARRATOR,
  questOfferDialog, requiredNpcFor, resumeParkedQuest, buildQuizRetryDialog, buildQuizCorrectFeedback, shouldOfferQuestSwitch } from '../systems/questDialog.js';
import { companionTurn } from '../systems/companionQuestTurn.js';
import { getPhysicsState, wireCameraToMCP } from '../systems/physicsbridge.js';
import { localCameraFit, localCameraCenter } from '../utils/localCameraFit.js';
import { groundApron, mirrorPlacement } from '../utils/groundApron.js';
import { INTEGER_ZOOM, GROUND_APRON_PX } from '../../../game/art/artConfig.js';
import { preloadGameAssets } from '../../../game/assets/preloadGameAssets.js';
import { preloadEcologyAssets } from '../systems/ecology/ecologyAssetManifest.js';
import { addArt, addGround, addBackdrop, hasArt } from '../../../game/assets/act1Art.js';
import { mountCompanion } from '../systems/companionSystem.js';
import { startInteractiveExplainer } from '../systems/interactiveExplainerSystem.js';
import { getNpcProfile } from '../data/npcProfiles.js';
import { recordNpcTalked } from '../systems/npcKnowledge.js';
import { formatInteractPrompt } from '../ui/interactPrompt.js';
import QUESTS from '../data/quests.js';
import {
  getCompanionsForScene,
  pickCompanionLine,
  pickCompanionQuestLine,
  markCompanionMet,
} from '../data/companions.js';
import {
  PROP_CAPTION_OFFSET, PROP_PROMPT_OFFSET, PROP_CAPTION_DEPTH, PROP_PROMPT_DEPTH,
  NAME_LABEL_LEAD_PX, WORLD_SIGN_DEPTH, firstLabelClash,
} from '../systems/labelLayout.js';
import {
  registerZuzuAnimations, registerNPCAnimations,
} from '../../../game/characters/registerCharacterAnimations.js';
import { dodgeHud } from '../systems/hudDodge.js';
import { MIN_TAP_PX } from '../systems/phoneReadable.js';
import { faceTravel } from '../../../game/assets/act1Art.js';
import { hudReservedRects } from '../ui/safeZones.js';
import { relativeDelta } from '../systems/tweenDelta.js';
import { shownChoices } from '../systems/quiz/quizOrder.js';
import {
  ATMOSPHERE, applyGrade, enableLighting, lightObject, lightScene, watchFrameTime,
} from '../systems/atmosphere.js';

// Default world size for local scenes (viewport-scale, not overworld-scale)
const DEFAULT_WORLD = { width: 800, height: 600 };

// Biome-themed background fills + accent colors for the area outside a small
// scene's world bounds (when the player's window is larger than the world).
// Keyed by sceneKey to avoid touching every scene file. Edit a SCENE_BIOMES
// entry when adding a new local scene; fallback is a muted dark frame.
const SCENE_BIOMES = {
  ZuzuGarageScene:    { fill: 0x6b4423, accent: 0x8b6914, label: 'urban'     },
  StreetBlockScene:   { fill: 0xa08250, accent: 0xc4a26a, label: 'desert'    },
  DesertEdgeScene:    { fill: 0xa08250, accent: 0xc4a26a, label: 'desert'    },
  DogParkScene:       { fill: 0x4a6b3a, accent: 0x6e8a4a, label: 'grassland' },
  SportsFieldsScene:  { fill: 0x5a7a4a, accent: 0x7a9a5a, label: 'grassland' },
  CommunityPoolScene: { fill: 0x4a6680, accent: 0x6a86a0, label: 'urban'     },
  LakeEdgeScene:      { fill: 0x4a7090, accent: 0x6a90b0, label: 'water'     },
  DesertTrailScene:   { fill: 0xa08250, accent: 0xc4a26a, label: 'desert'    },
  DesertForagingScene:{ fill: 0xa68a55, accent: 0xc8aa78, label: 'desert'    },
  MountainScene:      { fill: 0x5a4a3a, accent: 0x7a6a52, label: 'mountain'  },
  CopperMineScene:    { fill: 0x3a2f25, accent: 0x6a553f, label: 'rock'      },
  SaltRiverScene:     { fill: 0x2c5577, accent: 0x4a7393, label: 'water'     },
};
const DEFAULT_BIOME = { fill: 0x2a2422, accent: 0x4a4030, label: 'unknown' };

/**
 * How much further than the interaction radius a prop's name stays
 * visible. Gives the child the name just before the interact prompt.
 */
// Label geometry lives in systems/labelLayout.js so the prop caption and
// the player's name tag cannot drift into each other again.

export default class LocalSceneBase extends Phaser.Scene {
  constructor(sceneKey) {
    super({ key: sceneKey });
    this._sceneKey = sceneKey;
  }

  // ---------------------------------------------------------------------------
  // Override points
  // ---------------------------------------------------------------------------

  // ---------------------------------------------------------------------------
  // Asset loading
  // ---------------------------------------------------------------------------

  /**
   * Load the shared Act 1 art for every local scene and sub-scene.
   *
   * Subclasses that define their own preload() call `super.preload?.()` first,
   * so every scene in the Act 1 chain gets the atlases, the Sonoran tileset,
   * the character sheets, the scene grounds, the world props and the ecology
   * sprites without repeating the list. Loads are idempotent — Phaser skips a
   * key that is already in the texture cache, so scene-to-scene transitions
   * do not re-fetch.
   */
  preload() {
    preloadGameAssets(this);
    preloadEcologyAssets(this);
  }

  /** Override to define the scene key. */
  getSceneKey() { return this._sceneKey; }

  /** Override to set world size. Larger = scrollable with camera. */
  getWorldSize() { return DEFAULT_WORLD; }

  /** Override to build the scene's visual world. Called after base setup. */
  createWorld() { /* subclass implements */ }

  /**
   * How this room should be framed: `'cover'` (fill the screen width, follow
   * Zuzu vertically) or `'contain'` (show the whole room, never follow).
   *
   * Rooms that are really a control panel want `'contain'` — see
   * `utils/localCameraFit.js`. Everything else is a place you walk around in.
   */
  getCameraFitMode() { return 'cover'; }

  /** Override for per-frame custom logic. */
  onUpdate(_dt) { /* subclass implements */ }

  // ---------------------------------------------------------------------------
  // Quest progression — default advanceFromDialog
  // ---------------------------------------------------------------------------
  // Called by GameContainer.handleDialogContinue when the player closes a
  // quest-bearing dialog. Advances the active quest if its step's requirements
  // are met (e.g. requiredItem is in inventory after a forage/grant scene).
  // Without this, scenes like CopperMineScene / MountainScene / ZuzuGarageScene
  // would grant items via dialog but never trigger the step advance — leaving
  // the player with the item but quest stuck on the prior step. OverworldScene
  // and StreetBlockScene OVERRIDE this with NPC-aware versions that emit the
  // next step's dialog inline; this default just advances + saves silently and
  // closes the dialog so the next interaction (NPC, prop, scene transition)
  // surfaces the next step.
  /**
   * True while a React dialog, modal, or panel owns the screen — or within a
   * brief grace window right after a dialog closes — so world exit zones,
   * NPCs, and props behind a dialog button cannot fire on click-through.
   */
  _isUiBlockingWorldInput() {
    if (this.registry?.get?.('dialogEvent')) return true;
    if (this.registry?.get?.('sceneModalOpen')) return true;
    if (this.registry?.get?.('uiPanelOpen')) return true;
    const closedAt = this.registry?.get?.('dialogClosedAt') || 0;
    if (closedAt && Date.now() - closedAt < 350) return true;
    return false;
  }

  advanceFromDialog(choiceIndex) {
    if (!this.scene?.isActive?.()) return;

    let state = this.registry.get('gameState');
    if (!state?.activeQuest?.id) {
      // No active quest — just close the dialog
      this.registry.set('dialogEvent', null);
      return;
    }

    const audioMgr = this.registry.get('audioManager');
    const answeredStep = getCurrentStep(state);
    const result = advanceQuest(state, choiceIndex);

    if (!result.ok) {
      audioMgr?.playSfx?.('ui_error');
      const step = getCurrentStep(state);
      if (step?.type === 'quiz') {
        const attemptKey = `${state?.activeQuest?.id}:${state?.activeQuest?.stepIndex}`;
        const prevCount = this._quizAttempts?.key === attemptKey ? this._quizAttempts.count : 0;
        const count = prevCount + 1;
        this._quizAttempts = { key: attemptKey, count };
        this.registry.set(
          'dialogEvent',
          buildQuizRetryDialog(step, state, result.message, count),
        );
        return;
      }
      this.registry.set('dialogEvent', {
        speaker: NARRATOR,
        text: result.message,
        choices: null,
        step: getCurrentStep(state),
      });
      return;
    }

    this._quizAttempts = null;

    const zuzubucksBefore = state?.zuzubucks || 0;
    const syncRes = syncForageStepWithInventoryDetailed(result.state);
    state = syncRes.state;
    if (syncRes.autoCompleted.length > 0) {
      const names = syncRes.autoCompleted.map((e) => ITEMS[e.itemId]?.name || e.itemId.replace(/_/g, ' ')).join(', ');
      this.registry.set('mcpAlert', {
        id: `already_have_${syncRes.autoCompleted[0].itemId}`,
        message: `Already have ${names}! Moving to the next step.`,
        severity: 'info',
      });
    }
    const zuzubucksGained = (state?.zuzubucks || 0) - zuzubucksBefore;

    // Writing gameState runs every `changedata-gameState` listener
    // SYNCHRONOUSLY, and one of them (the end-of-Act-1 celebration in
    // GameContainer) opens a dialog. This method used to fall through and
    // null `dialogEvent` immediately afterwards, wiping it — and because the
    // celebration only fires once, it never came back. Remember what was
    // there before so we can tell a listener's dialog from a stale one.
    const dialogBeforeWrite = this.registry.get('dialogEvent');
    this.registry.set('gameState', state);
    saveGame(state);
    const listenerKeptDialog = listenerOpenedDialog(
      dialogBeforeWrite, this.registry.get('dialogEvent'),
    );

    const nextStep = getCurrentStep(state);
    if (!nextStep) {
      // Quest completed
      audioMgr?.playStinger?.('reward_stinger');
      if (typeof this._showRewardCelebration === 'function') {
        // Hand over what was actually earned. The celebration used to
        // hard-code "+25 Zuzubucks!" whatever the quest paid.
        this._showRewardCelebration(state, { zuzubucks: zuzubucksGained });
      }
    } else {
      const sfx = sfxForStep(nextStep);
      if (sfx) audioMgr?.playSfx?.(sfx.key, sfx.opts);
    }
    // An explainer step opens its own overlay rather than a dialog box.
    if (nextStep?.type === 'explainer' && nextStep.explainerId) {
      startInteractiveExplainer(this, nextStep.explainerId);
      return;
    }

    const correctQuizFeedback = answeredStep?.type === 'quiz'
      ? buildQuizCorrectFeedback(answeredStep, state)
      : null;

    // Carry the conversation on. `systems/questDialog.js` decides what the
    // box should say; this method only writes it.
    const followOn = dialogForStep(nextStep, state, this._activeQuestGiverName(state),
      this._stepPeople(state, nextStep));
    if (followOn) {
      this.registry.set('dialogEvent', correctQuizFeedback
        ? { ...followOn, ...correctQuizFeedback }
        : followOn);
      return;
    }

    // Nothing follows. Leave a dialog a listener opened during the state
    // write above rather than wiping it.
    if (listenerKeptDialog) return;
    if (correctQuizFeedback) {
      this.registry.set('dialogEvent', {
        speaker: 'Zuzu',
        text: answeredStep?.explanation || 'You got it right!',
        ...correctQuizFeedback,
        choices: null,
        step: null,
      });
      return;
    }
    this.registry.set('dialogEvent', null);
  }

  /**
   * Display name of the NPC who gave the active quest, for dialog speakers.
   * Reads `data/npcProfiles.js` rather than a per-scene name map, so a new
   * quest giver needs no scene edit.
   */
  _activeQuestGiverName(state) {
    const giver = QUESTS[state?.activeQuest?.id]?.giver;
    return (giver && getNpcProfile(giver)?.name) || null;
  }

  /**
   * Is the active quest's giver standing in this scene?
   *
   * Asks the scene's own NPCs rather than a fixed home-scene map, so the
   * Dry Wash Mr. Chen counts for his quests exactly like the Home Street one
   * does. A quest with no giver counts as present — nobody has to be found.
   * @private
   */
  _isQuestGiverHere(state) {
    const giver = QUESTS[state?.activeQuest?.id]?.giver;
    if (!giver) return true;
    // A giver can be a neighbour standing in the scene or a companion
    // walking with Zuzu (Jamilla gives the biology quests).
    return Boolean(this._npcs?.[giver])
      || Boolean(this._companions?.some((c) => c.id === giver));
  }

  /**
   * Who is here for this step: the giver, and the person a `requiresNpc`
   * step has to happen beside (a patient). The options `dialogForStep`
   * wants.
   * @private
   */
  _stepPeople(state, step) {
    const npcId = requiredNpcFor(step);
    return {
      giverPresent: this._isQuestGiverHere(state),
      npcPresent: npcId ? Boolean(this._npcs?.[npcId]) : true,
      npcName: npcId ? (getNpcProfile(npcId)?.name || null) : null,
    };
  }

  /**
   * The child talked to a companion.
   *
   * She says hello the first time. After that, if she gives quests
   * (`giver` in data/quests.js), she carries on the one that is running,
   * picks up one that was parked, or offers her next one; otherwise, and
   * every other time after an offer was turned down, she says one of her
   * lines. What to do is decided in `systems/companionQuestTurn.js`.
   * @private
   */
  _handleCompanionInteract(def) {
    let state = this.registry.get('gameState') || {};
    const offeredMap = this.registry.get('companionOffered') || {};
    const turn = companionTurn({
      companionId: def.id, state, justOffered: Boolean(offeredMap[def.id]),
    });
    this.registry.set('companionOffered', { ...offeredMap, [def.id]: turn.kind === 'offer' });
    const talkedMap = this.registry.get('companionTalkedAt') || {};
    this.registry.set('companionTalkedAt', { ...talkedMap, [def.id]: Date.now() });

    // Meeting her is what lets her follow Zuzu out of the neighborhood, and
    // unlocks her knowledge card in Zuzu's Notebook.
    const met = recordNpcTalked(markCompanionMet(state, def.id), def.id);
    if (met !== state) {
      state = met;
      this.registry.set('gameState', state);
      saveGame(state);
    }

    if (turn.kind === 'resume') {
      state = resumeParkedQuest(state, turn.questId);
      this.registry.set('gameState', state);
      saveGame(state);
    }
    if (turn.kind === 'step' || turn.kind === 'resume') {
      const step = getCurrentStep(state);
      if (step?.type === 'explainer' && step.explainerId) {
        startInteractiveExplainer(this, step.explainerId);
        return;
      }
      const line = dialogForStep(step, state, def.name, {
        ...this._stepPeople(state, step), giverPresent: true,
      });
      if (line) {
        this.registry.set('dialogEvent', turn.kind === 'resume'
          ? { ...line, text: `Back to it, then.\n\n${line.text}` }
          : line);
        return;
      }
    }
    const declinedOffers = this.registry.get('declinedQuestOffers') || null;
    if (
      turn.kind === 'offer'
      && shouldOfferQuestSwitch({
        npcId: def.id,
        offerQuestId: turn.questId,
        activeQuestId: turn.activeId || null,
        declinedOffers,
      })
    ) {
      const quest = QUESTS[turn.questId];
      const active = turn.activeId ? QUESTS[turn.activeId] : null;
      if (quest) {
        this.registry.set('dialogEvent', questOfferDialog(
          { id: turn.questId, title: quest.title },
          def.name,
          active ? { id: turn.activeId, title: active.title || turn.activeId } : null,
          def.id,
        ));
        return;
      }
    }

    const line = pickCompanionQuestLine(def, state);
    if (!line) return;
    this.registry.set('dialogEvent', {
      speaker: def.name,
      text: line.text,
      choices: null,
      step: null,
    });
  }

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------

  /**
   * Is this a phone-sized screen?
   *
   * By the camera, not by a user-agent string: the floors exist
   * because of how many pixels the text gets, and a small window on a
   * desktop has the same problem.
   */
  /**
   * The zoom _fitLocalCamera will settle on, computed before it runs.
   *
   * Same inputs, same function, so the two cannot drift.
   */
  _predictedZoom() {
    const cam = this.cameras?.main;
    if (!cam) return 1;
    try {
      const world = this.getWorldSize();
      const fit = localCameraFit({
        camWidth: cam.width,
        camHeight: cam.height,
        worldWidth: world.width,
        worldHeight: world.height,
        mode: this.getCameraFitMode?.() || 'cover',
      });
      return fit.zoom || cam.zoom || 1;
    } catch {
      return cam.zoom || 1;
    }
  }

  _isSmallScreen() {
    const cam = this.cameras?.main;
    if (!cam) return false;
    return Math.min(cam.width, cam.height) < 500;
  }

  create() {
    // On a phone, nothing may be drawn under the readable floor or
    // smaller than a finger. This was installed in the lab rigs only
    // (plan 0.5), so every other scene kept whatever it asked for:
    // hazard labels came out at 10-11 CSS px on a 390px screen
    // (review item 2 / MUST 5). The text factory has to be patched
    // before the world is built; the hit areas are grown after.
    // No scene modal is open in a scene that has just started. The
    // flag gates the physics quiz, and a scene left through
    // scene.start() — which is every transition — never runs a
    // modal's close handler, so a stale `true` meant no quiz ever
    // appeared again for the rest of the session (review item 5).
    this.registry.set('sceneModalOpen', false);
    // An informational line left by the scene the child just came from does not follow them here
    // (the garage welcome used to sit on top of the Altiplano). See systems/staleDialog.js.
    if (isStaleInformationalDialog(this.registry.get('dialogEvent'))) this.registry.set('dialogEvent', null);
    this.events.once('shutdown', () => {
      this.registry.set('sceneModalOpen', false);
    });

    if (this._isSmallScreen()) {
      // The zoom this scene will END AT, not the one it has now. The
      // camera is fitted after create(), so reading cam.zoom here
      // gives 1 — and a 12px font on a landscape phone then renders
      // at 8.4 CSS px, which is what shipped (review item 2 / MUST 5).
      enforceReadableText(this, this._predictedZoom());
    }

    // Phaser reuses the scene *object* across visits, so every per-visit
    // field has to be cleared here or it carries the last visit's destroyed
    // objects into this one.
    //
    // `this.player` matters most. `createWorld()` runs before the new Player
    // is constructed, and `systems/ecology` takes a fast path when
    // `scene.player` already exists at registration time — on a revisit that
    // was the *previous*, destroyed sprite, so every animal's proximity
    // overlap was wired to an inactive object and observations silently
    // stopped counting. That is what blocked "Follow the Food Chain" after
    // the first visit to a scene. Clearing it forces the deferred path,
    // which wires to the real player on the first update tick.
    //
    // `_collisionBodies` is the same bug with a smaller blast radius: it grew
    // 7 -> 14 -> 21 across visits and re-added colliders for destroyed walls.
    this.player = null;
    this._companions = [];
    this._collisionBodies = null;
    this._obstacles = null;
    this._ecologyEntityIndex = null;
    this._transitioning = false;
    this._npcs = {};
    this._exits = [];
    this._interactables = [];

    // The walk cycles live in the atlas and `playWalk` asks for them, but
    // nothing ever registered them, so `anims.exists` was always false and
    // Zuzu slid around on one idle frame. Registering is idempotent and
    // skips quietly when a frame is missing.
    registerZuzuAnimations(this);
    registerNPCAnimations(this);

    const state = this.registry.get('gameState');
    const sceneKey = this.getSceneKey();
    const world = this.getWorldSize();

    // Publish which scene is on screen so the React HUD can scene-gate its
    // hints. `gameState.player.scene` is not usable for that: it is only
    // rewritten by `_savePosition`, so it still names the previous scene
    // until the child moves.
    this.registry.set('activeSceneKey', sceneKey);

    // --- Physics world bounds ---
    this.physics.world.setBounds(0, 0, world.width, world.height);

    // --- Lighting (P3) ---
    // Before the world is built, so every prop placed through addProp
    // can be lit as it is made. A scene that is not in ATMOSPHERE, or a
    // Canvas renderer, gets none and looks as it always did.
    this._atmosphereLit = false;
    const atmosphere = ATMOSPHERE[sceneKey];
    if (atmosphere && typeof atmosphere.ambient === 'number') {
      enableLighting(this, atmosphere.ambient, atmosphere.ground);
    }

    // --- Build the scene (subclass) ---
    this.createWorld();
    this.time.delayedCall(0, () => {
      const live = this.registry.get('gameState') || state;
      const liveStep = getCurrentStep(live);
      if (liveStep?.type !== 'quiz') return;
      const text = liveStep.templateVars
        ? interpolateStepText(liveStep.text, liveStep.templateVars, live)
        : liveStep.text;
      this.registry.set('dialogEvent', {
        speaker: 'Zuzu (thinking)',
        text,
        choices: liveStep.choices ? shownChoices(liveStep) : null,
        step: liveStep,
        questId: live?.activeQuest?.id,
      });
    });

    // --- Player ---
    const spawnName = this._resolveSpawnName(state);
    const spawn = getSpawn(sceneKey, spawnName);
    const px = state?.player?.scene === sceneKey ? state.player.x : spawn.x;
    const py = state?.player?.scene === sceneKey ? state.player.y : spawn.y;

    this.player = new Player(this, px, py);

    // A scene can say it is an instrument, not a room. A lab rig hides
    // the d-pad because there is nothing to walk to — but the player
    // was still spawned on the bench, and with a keyboard he walked
    // over the controls: 100% of "Run the test", 83% of START, 92% of
    // "Slow replay" (review MUST 9).
    if (this.hidesPlayer?.()) this.player.setHidden(true);

    // --- Companions (Jamilla in the neighborhood and the desert) ---
    this._mountCompanions(px, py);

    // Everything painted that is in the room by now takes the room's
    // light: the floor, the props, Zuzu. Text and the sky do not.
    lightScene(this);

    // --- Wire exit zones ---
    for (const exit of this._exits) {
      this.physics.add.overlap(this.player.sprite, exit.zone, () => {
        transitionTo(this, exit.targetScene, exit.targetSpawn, { sfx: exit.sfx || 'door_interact' });
        exit.onAfterTransition?.();
      });
    }

    // --- Wire collision bodies ---
    if (this._collisionBodies) {
      for (const body of this._collisionBodies) {
        this.physics.add.collider(this.player.sprite, body);
      }
    }

    // --- Camera ---
    // Fit single-screen rooms (and any room that already fits) so a phone
    // shows the whole garage instead of cropping it to the top, and a large
    // window scales the room up. Bigger maps still follow the player.
    this._fitLocalCamera();
    this.scale.on('resize', this._fitLocalCamera, this);

    if (this._isSmallScreen()) {
      const grown = expandSmallTapTargets(this, this.cameras.main.zoom || 1);
      if (grown) {
        // eslint-disable-next-line no-console
        console.info(`[${this.scene.key}] grew ${grown} tap targets for touch`);
      }
    }
    this.events.once('shutdown', () => {
      this.scale.off('resize', this._fitLocalCamera, this);
    });
    this._atmosphereGrade = null;
    applyGrade(this, atmosphere?.grade);
    // Lights and the grade come off by themselves if this device
    // cannot keep up with them (see systems/atmosphere.js).
    watchFrameTime(this);
    this.cameras.main.fadeIn(350, 0, 0, 0);

    // --- Input ---
    this.actionKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);

    this.input.on('pointerdown', (pointer) => {
      this._handlePointerInteract(pointer);
    });

    // --- Audio ---
    const audioMgr = this.registry.get('audioManager');
    const sceneDef = SCENE_MAP[sceneKey];
    if (audioMgr && sceneDef?.defaultMusic) {
      audioMgr.transitionToScene(sceneKey);
    }

    // --- MCP (Master Control Program) ---
    this.mcp = new MCPSystem(this);
    this.mcp.init({ sceneKey });
    this.registry.set('mcp', this.mcp);

    // --- Obstacles (Zelda-style progression gates) ---
    this._obstacles = spawnObstacles(this);

    // --- Camera effects wired to MCP events ---
    wireCameraToMCP(this, this.mcp);

    // Expose to devtools
    if (typeof window !== 'undefined') {
      window.mcp = this.mcp;
    }
  }

  update(_time, delta) {
    // The dodge runs at the END of the tick now, not the start.
    //
    // A name tag is repositioned from its character every frame by
    // that character's own update, so dodging first and moving the
    // player second undid the dodge before it was ever drawn —
    // "Zuzu" sat 100% under the Talk-or-use button at 844x390 while
    // the dodge ran faithfully every frame.
    if (!this.player) { dodgeHud(this); return; }
    // Skip the whole tick if the player's sprite was torn down by a
    // pause/unmount race — entities downstream (NPCs, MCP, save) all
    // read this.player.sprite and would crash on a destroyed body.
    if (!this.player.sprite || !this.player.sprite.active || !this.player.sprite.body) return;

    const pos = this.player.update();
    if (this._cameraMode === 'follow') this._frameFollowCamera();

    // Update NPCs
    // Who is speaking right now, so a character with a talk sheet uses
    // it while they talk (plan 2.1). The dialog event carries the
    // speaker's display name.
    const speaking = this.registry.get('dialogEvent')?.speaker || null;
    Object.values(this._npcs).forEach((npc) => {
      npc.update(this.player.sprite);
      npc.setTalking?.(Boolean(speaking) && speaking === npc.name);
    });

    // Decides who gets a chip this frame and publishes it for the
    // companion, which updates just below and would otherwise read a
    // frame-old answer and flicker.
    this._updateInteractablePrompts();

    // Walk companions along behind the player, keeping clear of interactables & exits
    const avoidHotspots = [];
    for (const prop of this._interactables || []) {
      if (typeof prop?.x === 'number' && typeof prop?.y === 'number') {
        avoidHotspots.push({ x: prop.x, y: prop.y, radius: Math.min(82, Math.max(58, (prop.radius || 65) * 0.85)) });
      }
    }
    for (const exit of this._exits || []) {
      if (typeof exit?.x === 'number' && typeof exit?.y === 'number') {
        avoidHotspots.push({ x: exit.x, y: exit.y, radius: 64 });
      }
    }
    if (this.layout?.street_sign && typeof this.layout.street_sign.x === 'number') {
      avoidHotspots.push({ x: this.layout.street_sign.x, y: this.layout.street_sign.y + 30, radius: 68 });
    }
    for (const companion of this._companions || []) {
      companion.update(this.player.sprite, this.game.loop.delta, avoidHotspots,
        this.getCompanionHold?.() || null);
    }

    const liveState = this.registry.get('gameState');
    const liveStep = getCurrentStep(liveState);
    const autoQuizKey = liveStep?.type === 'quiz'
      ? `${liveState?.activeQuest?.id}:${liveState?.activeQuest?.stepIndex}`
      : null;
    if (autoQuizKey && !this.registry.get('dialogEvent') && this._lastAutoQuizKey !== autoQuizKey) {
      this._lastAutoQuizKey = autoQuizKey;
      const text = liveStep.templateVars
        ? interpolateStepText(liveStep.text, liveStep.templateVars, liveState)
        : liveStep.text;
      this.registry.set('dialogEvent', {
        speaker: 'Zuzu (thinking)',
        text,
        choices: liveStep.choices ? shownChoices(liveStep) : null,
        step: liveStep,
        questId: liveState?.activeQuest?.id,
      });
    }

    // Action key interaction
    if (Phaser.Input.Keyboard.JustDown(this.actionKey)) {
      this._handleActionKey();
    }

    // MCP orchestration tick
    if (this.mcp) {
      this.mcp.update(delta, _time);
    }

    // Periodic save
    if (this.game.getFrame() % 120 === 0) {
      this._savePosition(pos);
    }

    // Subclass update
    this.onUpdate(delta);

    // Last, after every character has placed its own name tag:
    // labels step out from under the HUD's rail, d-pad and chat
    // button, because nothing in Phaser can draw above the page
    // (plan 0.12).
    dodgeHud(this);
  }

  // ---------------------------------------------------------------------------
  // Scene building helpers (call from createWorld)
  // ---------------------------------------------------------------------------

  /**
   * Place an Act 1 art sprite by texture key. Thin pass-through to the art
   * helper so scenes never touch sprite origins or file paths directly.
   * @see src/game/assets/act1Art.js
   */
  addProp(key, x, y, opts = {}) {
    return lightObject(this, addArt(this, key, x, y, opts));
  }

  /**
   * Tile a seamless scene-ground texture over a rectangle (top-left anchored).
   *
   * A rectangle that reaches an edge of the room is carried on past that
   * edge (see `groundApron`): at a whole-number zoom the window is
   * usually wider than the room, and what shows beside it has to be the
   * room's own ground, not a flat band. Pass `apron: false` for a patch
   * that must stop where it was drawn.
   */
  addGroundTexture(key, x, y, w, h, opts = {}) {
    const world = this.getWorldSize();
    const grown = (INTEGER_ZOOM && opts.apron !== false && this.usesGroundApron())
      ? groundApron({ x, y, w, h }, world, GROUND_APRON_PX)
      : null;
    if (!grown || (!grown.padLeft && !grown.padTop && grown.w === w && grown.h === h)) {
      return addGround(this, key, x, y, w, h, opts);
    }
    const tile = addGround(this, key, grown.x, grown.y, grown.w, grown.h, opts);
    // Keep the pattern where it was: the tile under world (x, y) must be
    // the same tile as before the rectangle grew up and to the left.
    if (tile) {
      tile.tilePositionX -= grown.padLeft;
      tile.tilePositionY -= grown.padTop;
      this._hasGroundApron = true;
    }
    return tile;
  }

  /** Whether this room's ground carries on past its edges. */
  usesGroundApron() {
    return true;
  }

  /**
   * Carry a painted image on past the room's edges by mirroring it.
   *
   * A painting cannot be tiled the way a ground texture can, but its
   * mirror image meets it without a seam: the column of pixels either
   * side of the join is the same column. So on each edge of the room the
   * image touches, a flipped copy is laid beside it (and in the corner
   * between two such edges). Used for the lake's water plate and the Dry
   * Wash's baked ground. The copies are the same production art; nothing
   * is drawn.
   *
   * Above the room is the exception. The top of a painting is sky, and
   * sky mirrored upward is a landscape hanging upside down over the
   * lake. There the painting's top row of pixels is carried straight up
   * instead, which is just more of the same sky.
   *
   * @param {Phaser.GameObjects.Image} img origin (0, 0)
   * @returns {Phaser.GameObjects.Image[]} the copies
   */
  addMirrorApron(img) {
    if (!INTEGER_ZOOM || !img || !this.usesGroundApron()) return [];
    const world = this.getWorldSize();
    const sx = img.scaleX; const sy = img.scaleY;
    const texW = img.frame.width; const texH = img.frame.height;
    const crop = img.isCropped
      ? { x: img._crop.x, y: img._crop.y, w: img._crop.width, h: img._crop.height }
      : { x: 0, y: 0, w: texW, h: texH };
    // What the image actually shows, in world space.
    const shown = {
      x: img.x + crop.x * sx, y: img.y + crop.y * sy, w: crop.w * sx, h: crop.h * sy,
    };
    const grown = groundApron(shown, world, 1);
    const xs = [grown.padLeft ? -1 : null, 0, grown.padRight ? 1 : null];
    const ys = [grown.padTop ? -1 : null, 0, grown.padBottom ? 1 : null];

    // A cropped image shows part of its texture. The copies use a frame
    // that IS that part, so they need no crop of their own: a crop on a
    // flipped image is measured from the other end, and the left-hand
    // copies simply did not draw.
    let frameName = img.frame.name;
    if (img.isCropped) {
      frameName = `apron:${crop.x},${crop.y},${crop.w},${crop.h}`;
      if (!img.texture.has(frameName)) {
        img.texture.add(
          frameName, img.frame.sourceIndex,
          img.frame.cutX + crop.x, img.frame.cutY + crop.y, crop.w, crop.h,
        );
      }
    }

    // The top row of the painting, as a frame of its own (see above).
    const topRow = `apron-top:${crop.x},${crop.y},${crop.w}`;
    if (grown.padTop && !img.texture.has(topRow)) {
      img.texture.add(
        topRow, img.frame.sourceIndex,
        img.frame.cutX + crop.x, img.frame.cutY + crop.y, crop.w, 1,
      );
    }

    const copies = [];
    for (const dx of xs) {
      for (const dy of ys) {
        if (dx === null || dy === null || (dx === 0 && dy === 0)) continue;
        const place = mirrorPlacement(shown, dx, dy);
        const above = dy < 0;
        const copy = this.add.image(
          place.x, above ? shown.y - GROUND_APRON_PX : place.y,
          img.texture.key, above ? topRow : frameName,
        )
          .setOrigin(0, 0).setScale(sx, above ? GROUND_APRON_PX : sy).setDepth(img.depth)
          .setScrollFactor(img.scrollFactorX, img.scrollFactorY)
          .setAlpha(img.alpha).setName(above ? 'apron:sky' : 'apron:mirror');
        copy.setFlip(place.flipX, above ? false : place.flipY);
        copies.push(copy);
      }
    }
    if (copies.length) this._hasGroundApron = true;
    return copies;
  }

  /** Stretch a painted backdrop plate over a rectangle (top-left anchored). */
  addBackdropTexture(key, x, y, w, h, opts = {}) {
    const img = addBackdrop(this, key, x, y, w, h, opts);
    if (img && opts.apron !== false) this.addMirrorApron(img);
    return img;
  }

  /** True when an Act 1 texture is loaded in this scene. */
  hasArtTexture(key) {
    return hasArt(this, key);
  }

  /**
   * Add a rectangular collision wall.
   * @returns {Phaser.GameObjects.Rectangle}
   */
  addWall(x, y, w, h, color = 0x000000, alpha = 0) {
    const wall = this.add.rectangle(x, y, w, h, color, alpha);
    this.physics.add.existing(wall, true);
    if (!this._collisionBodies) this._collisionBodies = [];
    this._collisionBodies.push(wall);
    return wall;
  }

  /**
   * Add a visible wall.
   *
   * Pass `textureKey` to surface the wall with a tiled Act 1 texture instead
   * of a flat fill — a cliff face reads as rock, not as a grey box. The flat
   * colour stays as the fallback for walls that have no art (fences, mine
   * timbers), and as the backing behind a texture with any transparency.
   *
   * @param {string} [textureKey] Act 1 tile texture to face the wall with
   */
  addVisibleWall(x, y, w, h, color, strokeColor, textureKey = null) {
    const wall = this.add.rectangle(x, y, w, h, color);
    if (strokeColor) wall.setStrokeStyle(2, strokeColor);
    this.physics.add.existing(wall, true);
    if (!this._collisionBodies) this._collisionBodies = [];
    this._collisionBodies.push(wall);

    if (textureKey && hasArt(this, textureKey)) {
      wall.setFillStyle(color, 0);
      const face = addGround(this, textureKey, x - w / 2, y - h / 2, w, h,
        { depth: wall.depth });
      if (face && strokeColor) {
        this.add.rectangle(x, y, w, h)
          .setStrokeStyle(2, strokeColor)
          .setDepth(wall.depth + 0.1);
      }
      if (!face) wall.setFillStyle(color, 1);
    }
    return wall;
  }

  /**
   * Add an exit zone that transitions to another scene.
   * @param {object} config
   * @param {number} config.x
   * @param {number} config.y
   * @param {number} config.width
   * @param {number} config.height
   * @param {string} config.targetScene — scene key
   * @param {string} [config.targetSpawn='default'] — spawn name
   * @param {string} [config.label] — visible label
   * @param {string} [config.sfx] — transition sound
   * @param {number} [config.labelColor=0x92400e]
   */
  addExit(config) {
    const { x, y, width, height, targetScene, targetSpawn = 'default', label, sfx, onAfterTransition } = config;

    // Invisible trigger
    const zone = this.add.rectangle(x, y, width, height, 0x000000, 0);
    // Named, so a test can tell what a control does. The HUD's Leave
    // button overlaps the walk-out strip at the bottom of the lab
    // bench, and that overlap is harmless: both of them leave the
    // scene. A test cannot know that from a bare Rectangle.
    zone.setName(`exit:${targetScene}`);
    this.physics.add.existing(zone, true);

    // Visual marker
    this.add.rectangle(x, y, width, height, 0xf59e0b, 0.18).setDepth(1);

    // Label. In the sign band: at depth 2 the child covered the way out
    // by standing on it, which is exactly where they stand (plan 0.12).
    let labelText = null;
    if (label) {
      // Smaller on a phone. At 14px "🗺️ Leave Fields ⬇" is 122px wide and
      // the clear gap along the bottom of a 390px screen — between the
      // d-pad and the chat button — is 120px, so the label could not be
      // placed anywhere and sat under the chat button whatever the dodge
      // tried (plan 0.12).
      const narrow = (this.cameras?.main?.width ?? 1280) < 600;
      labelText = this.add.text(x, y, label, {
        fontSize: narrow ? '12px' : '14px',
        fontFamily: 'sans-serif', color: '#92400e',
        fontStyle: 'bold', stroke: '#fef3c7', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(WORLD_SIGN_DEPTH);
    }

    const entry = { zone, x, y, width, height, targetScene, targetSpawn, sfx, onAfterTransition, onInteract: null };
    this._exits.push(entry);

    // Tappable, not only walk-into. A child on a phone reaches for the
    // thing that says "Back to Garage" before they reach for the d-pad,
    // and in a lab rig there IS no d-pad — hiding it (plan 0.5) left
    // the rigs with no touch-only way out at all.
    //
    // The hit area is never smaller than a finger: these zones are as
    // little as 28px tall, and the camera can be zoomed below 1.
    const takeExit = () => {
      if (this._transitioning || this._isUiBlockingWorldInput()) return;
      transitionTo(this, entry.targetScene, entry.targetSpawn,
        { sfx: entry.sfx || 'door_interact' });
      entry.onAfterTransition?.();
    };
    entry.onInteract = takeExit;
    const zoom = this.cameras?.main?.zoom || 1;
    const needed = MIN_TAP_PX / zoom;
    const hitW = Math.max(width, needed);
    const hitH = Math.max(height, needed);
    zone.setInteractive(
      new Phaser.Geom.Rectangle((width - hitW) / 2, (height - hitH) / 2, hitW, hitH),
      Phaser.Geom.Rectangle.Contains,
    );
    zone.on('pointerdown', takeExit);
    if (labelText) {
      // Out from under the HUD. The d-pad owns the bottom-left corner
      // and the action button the bottom-right, both DOM and both on
      // top of the canvas, and exit signs are drawn at the bottom of
      // a room — so in eight scenes the left half of the sign could
      // be seen and not pressed (MUST 22).
      this._keepLabelClearOfHud(labelText);

      // A hit area, not just "interactive". Left to itself the label's
      // hit area is the text's own box — 98x17 CSS px on a phone, and
      // the words are the part a child aims at (review item 2 / MUST
      // 22). Centred on the text, so the sign still looks the same.
      const lw = Math.max(labelText.width, needed);
      const lh = Math.max(labelText.height, needed);
      labelText.setInteractive(
        new Phaser.Geom.Rectangle(
          (labelText.width - lw) / 2, (labelText.height - lh) / 2, lw, lh,
        ),
        Phaser.Geom.Rectangle.Contains,
      );
      labelText.input.cursor = 'pointer';
      labelText.on('pointerdown', takeExit);
    }

    // Wire the overlap immediately if the player has already been created.
    // Exits added in createWorld() run before the player exists and get wired
    // by the loop in create(); exits added after super.create() (e.g. from
    // BaseSubScene._registerExitPoint) need to be wired here or they'll
    // never trigger a transition.
    if (this.player?.sprite) {
      this.physics.add.overlap(this.player.sprite, zone, () => {
        transitionTo(this, entry.targetScene, entry.targetSpawn,
          { sfx: entry.sfx || 'door_interact' });
      });
    }

    return zone;
  }

  /**
   * Mount every companion whose data lists this scene, a short way behind
   * the player's spawn. What talking to one does is
   * `_handleCompanionInteract`.
   * @private
   */
  _mountCompanions(px, py) {
    this._companions = [];
    const state = this.registry.get('gameState');
    for (const def of getCompanionsForScene(this.getSceneKey(), state)) {
      const companion = mountCompanion(this, {
        id: def.id,
        name: def.name,
        walkSheet: def.walkSheet,
        idleSheet: def.idleSheet,
        // Clear of the spawn point: at (-44, +10) she overlapped Zuzu on
        // arrival, which on Home Street put her on top of him and the
        // flat-tyre bike at once.
        x: px - 80,
        y: py + 24,
        onInteract: () => this._handleCompanionInteract(def),
      });
      if (companion) this._companions.push(companion);
    }
  }

  /**
   * Slide a world label out of the HUD's reserved corners.
   *
   * The zones come from ui/safeZones.js, which has described them
   * since it was written; nothing enforced them. Screen space, because
   * that is where the HUD is: the label's world position is converted
   * with the zoom the camera will settle at.
   *
   * Only the label moves. The exit's trigger zone stays where it is —
   * where a child walks is gameplay, not layout.
   *
   * @param {Phaser.GameObjects.Text} label
   */
  _keepLabelClearOfHud(label) {
    const cam = this.cameras?.main;
    if (!cam || !label) return;
    const zoom = this._predictedZoom?.() || cam.zoom || 1;
    const zones = hudReservedRects(cam.width, cam.height, this.game?.canvas);
    if (!zones?.length) return;

    // Where the label will be on the screen. Scroll is not known yet
    // for a following camera, so this uses the centred view the fit
    // gives, which is where a label near the room's edge ends up.
    const half = { w: (label.width * zoom) / 2, h: (label.height * zoom) / 2 };
    const toScreen = (wx, wy) => ({
      x: (wx - cam.scrollX - cam.width / 2) * zoom + cam.x + cam.width / 2,
      y: (wy - cam.scrollY - cam.height / 2) * zoom + cam.y + cam.height / 2,
    });

    const hits = (sx, sy) => zones.some((z) => (
      sx + half.w > z.x && sx - half.w < z.x + z.w
      && sy + half.h > z.y && sy - half.h < z.y + z.h));

    const start = toScreen(label.x, label.y);
    if (!hits(start.x, start.y)) return;

    // Up, in world units, until it clears. A sign belongs near its
    // doorway, so this moves the smallest distance that works and
    // gives up rather than wandering across the room.
    for (let lift = 12; lift <= 140; lift += 12) {
      const p = toScreen(label.x, label.y - lift);
      if (!hits(p.x, p.y)) {
        label.setY(label.y - lift);
        return;
      }
    }
    // eslint-disable-next-line no-console
    console.warn(`[${this.scene.key}] exit sign "${label.text}" cannot clear `
      + 'the HUD by lifting; its placement needs to move');
  }

  /**
   * Tween a sprite somewhere and keep it facing where it is going.
   *
   * Every yoyo tween in the game had the same bug in turn: the sprite
   * was pointed once, at the start, and then travelled backwards on
   * every return leg. Writing the onYoyo/onRepeat pair out by hand at
   * each site is what kept missing it, so this does it.
   *
   * @param {Phaser.GameObjects.GameObject} sprite
   * @param {string} artKey the registry key, for its drawn facing
   * @param {object} config a Phaser tween config, minus `targets`
   */
  tweenFacing(sprite, artKey, config) {
    if (!sprite) return null;
    // Phaser accepts a target as a number (x: 480), a relative string
    // ('+=80', '-=40') or a function. Subtracting a string from a
    // number gives NaN, faceTravel then sees neither a positive nor a
    // negative dx and the sprite keeps whatever way it was drawn - so
    // a '+=80' hop looked correct by luck for the sprites drawn
    // rightwards and was silently wrong for the rest (review item 4).
    const dx = relativeDelta(config.x, sprite.x);
    faceTravel(sprite, artKey, dx);
    return this.tweens.add({
      ...config,
      targets: sprite,
      onYoyo: (...args) => {
        faceTravel(sprite, artKey, -dx);
        config.onYoyo?.(...args);
      },
      onRepeat: (...args) => {
        faceTravel(sprite, artKey, dx);
        config.onRepeat?.(...args);
      },
    });
  }

  /**
   * Add an NPC to the scene.
   * @param {object} config — same as Npc constructor config + questId
   * @returns {Npc}
   */
  _wrapNpcInteract(config) {
    const rawOnInteract = config.onInteract;
    return {
      ...config,
      onInteract: () => {
        const cur = this.registry?.get?.('gameState');
        const next = recordNpcTalked(cur, config.id);
        if (next && next !== cur) {
          this.registry.set('gameState', next);
          saveGame(next);
        }
        return rawOnInteract?.();
      },
    };
  }

  addNpc(config) {
    const npc = new Npc(this, this._wrapNpcInteract(config));
    this._npcs[config.id] = npc;

    // Tappable. No NPC in the game was interactive at all: on a phone
    // the only way to talk to somebody was to walk into range with
    // the d-pad and then press the action button, when the obvious
    // gesture is to touch the person (found while writing the touch
    // dialog test, review item 5).
    //
    // The proximity rule does not change — this runs the same
    // handler the action button runs, so a child who taps someone
    // across the street still gets told to walk up to them.
    const onNpcPointerDown = () => {
      if (this._isUiBlockingWorldInput()) return;
      this._npcPointerHandledAt = this.time?.now ?? Date.now();
      // If the player is within interaction range of this NPC, start the
      // conversation directly even when a nearby bike/prop is slightly closer.
      if (npc.isNearby()) {
        npc.onInteract?.();
        return;
      }
      // Out of range: show a clear hint with a unique id so consecutive taps
      // on different NPCs always surface the toast.
      this.registry.set('mcpAlert', {
        id: `npc_too_far_${npc.id}_${Date.now()}`,
        message: `Walk closer to ${npc.name} to talk.`,
        severity: 'info',
      });
    };

    const target = npc.container || npc.sprite;
    if (target?.setInteractive) {
      const zoom = this.cameras?.main?.zoom || 1;
      const hitW = Math.max(72, MIN_TAP_PX / zoom);
      // Painted NPCs anchor at their feet (origin 0.5, 1), so extend the hit
      // rect upward to cover the full head and torso, and downward to feet.
      const hitTop = -Math.max(88, MIN_TAP_PX / zoom);
      const hitBottom = Math.max(40, (MIN_TAP_PX / zoom) * 0.5);
      target.setInteractive(
        new Phaser.Geom.Rectangle(-hitW / 2, hitTop, hitW, hitBottom - hitTop),
        Phaser.Geom.Rectangle.Contains,
      );
      if (target.input) target.input.cursor = 'pointer';
      target.on('pointerdown', onNpcPointerDown);
    }
    if (npc.label?.setInteractive) {
      npc.label.setInteractive({ useHandCursor: true });
      npc.label.on('pointerdown', onNpcPointerDown);
    }

    return npc;
  }

  /**
   * Add an interactable prop (non-NPC object the player can interact with).
   *
   * `icon` is an Act 1 art texture key (see src/game/assets/act1ArtRegistry.js).
   * A string that is not a known art key is drawn as text, which keeps
   * non-Act-1 callers working; for Act 1 that path is a bug, so it warns.
   *
   * @param {object} config
   * @param {number} config.x
   * @param {number} config.y
   * @param {string} config.label — display name
   * @param {string|null} config.icon — art texture key, or null when the
   *   scene has already drawn the prop (legacy: an emoji glyph)
   * @param {number} [config.iconMaxPx] — cap the icon's longest side
   * @param {number} [config.radius=60] — interaction radius
   * @param {boolean} [config.showNameLabel=true] — set false when the scene
   *   has already drawn a visible name for this object, so the hotspot does
   *   not print the same name a second time on top of it
   * @param {function} config.onInteract — called when player interacts
   */
  addInteractable(config) {
    const {
      x, y, label, icon, radius = 60, onInteract, showNameLabel = true,
      // A prop can say when its own UI owns the screen: the lab scale's
      // RECORD button sits exactly where the prompt goes.
      promptSuppressed = null,
      // Above the prop by default. A station that already prints its own
      // sign there (the lab's SCALE) passes a positive offset to put the
      // prompt underneath instead.
      promptOffset = PROP_PROMPT_OFFSET,
      // Where the caption goes, when "just above the prop" is taken: a
      // point from the scene's layout.
      captionAt = { x, y: y + PROP_CAPTION_OFFSET },
    } = config;

    // Three cases:
    //  - an art key      -> draw the sprite
    //  - null/'' icon    -> draw nothing, because the scene already drew the
    //                       prop this hotspot sits on (no doubled art)
    //  - any other string -> legacy text glyph
    let text = null;
    if (hasArt(this, icon)) {
      text = addArt(this, icon, x, y, {
        anchor: 'icon',
        depth: 4,
        maxPx: config.iconMaxPx,
      });
    } else if (icon) {
      text = this.add.text(x, y, icon, { fontSize: '28px' }).setOrigin(0.5).setDepth(4);
    }
    // Object caption. Hidden until Zuzu is near it: a scene that names every
    // prop at once is unreadable for a young child (owner request
    // 2026-11-26). `_updateInteractablePrompts` drives the visibility, using
    // a slightly wider radius than the interact prompt so the name arrives
    // first and the child knows what they are walking up to.
    // Above the prop, stacked over the interact prompt. Below it is where
    // Zuzu's own name tag lands when he walks up, and the two collided:
    // "Flat Tire" sat across "Zuzu" the moment the caption appeared.
    const nameLabel = showNameLabel
      ? this.add.text(captionAt.x, captionAt.y, label, {
        fontSize: '11px', fontFamily: 'sans-serif', color: '#374151',
        fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 2,
      }).setOrigin(0.5).setDepth(PROP_CAPTION_DEPTH).setVisible(false)
      : null;

    // Prompt (hidden by default)
    const prompt = this.add.text(x, y + promptOffset, formatInteractPrompt('Interact', { scene: this }), {
      fontSize: '12px', fontFamily: 'sans-serif', color: '#ffffff',
      backgroundColor: '#1e293b', padding: { x: 4, y: 2 },
      // Above the characters (depth 6). At depth 5 the child's own sprite
      // covered the prompt for the thing they were standing at — the
      // wilted plant most of all.
    }).setOrigin(0.5).setDepth(PROP_PROMPT_DEPTH).setVisible(false);

    const interactable = {
      x,
      y,
      radius,
      label,
      grantsItems: config.grantsItems || [],
      metadata: config.metadata || {},
      onInteract,
      promptSuppressed,
      text,
      nameLabel,
      prompt,
      _nearby: false,
      _distanceToPlayer: Infinity,
    };
    this._interactables.push(interactable);
    return interactable;
  }

  /**
   * Remove an interactable and its on-screen parts.
   *
   * Used when a hotspot is spent — a solved puzzle, for instance — so the
   * prompt stops inviting a press that no longer does anything.
   */
  removeInteractable(interactable) {
    if (!interactable) return;
    const at = this._interactables.indexOf(interactable);
    if (at !== -1) this._interactables.splice(at, 1);
    interactable.prompt?.destroy?.();
    interactable.nameLabel?.destroy?.();
    interactable.text?.destroy?.();
  }

  // ---------------------------------------------------------------------------
  // Internal logic
  // ---------------------------------------------------------------------------

  _resolveSpawnName(state) {
    // If the player was in this scene, use their saved position
    if (state?.player?.scene === this.getSceneKey()) return null;
    // Otherwise try to figure out where they came from
    return 'default';
  }

  /**
   * What pressing E would use right now: the closest NPC, prop or
   * companion in range, or null.
   *
   * It used to be a fixed order — NPC, then prop, then companion — while
   * all three showed a chip. Standing between Mr. Chen and his bike put
   * two chips on screen and E took Chen even when the bike was nearer.
   *
   * A quest-priority prop still wins outright: when a step says to use a
   * particular thing, that is what the child means.
   *
   * @returns {{kind: 'prop'|'npc'|'companion', target: object, dist: number}|null}
   */
  _nearestTarget() {
    const priorityProp = this._getQuestPriorityInteractable();
    if (priorityProp) return { kind: 'prop', target: priorityProp, dist: -1 };

    const px = this.player?.sprite?.x;
    const py = this.player?.sprite?.y;
    if (typeof px !== 'number') return null;

    const candidates = [];
    for (const npc of Object.values(this._npcs || {})) {
      if (!npc.isNearby?.()) continue;
      const nx = npc.container?.x ?? npc.x;
      const ny = npc.container?.y ?? npc.y;
      candidates.push({ kind: 'npc', target: npc, dist: Math.hypot(px - nx, py - ny) });
    }
    const prop = this._getNearbyInteractables()[0];
    if (prop) candidates.push({ kind: 'prop', target: prop, dist: prop._distanceToPlayer });
    for (const exit of this._exits || []) {
      if (typeof exit.x !== 'number' || typeof exit.y !== 'number') continue;
      const hw = (exit.width || 40) / 2;
      const hh = (exit.height || 40) / 2;
      const dx = Math.max(0, Math.abs(px - exit.x) - hw);
      const dy = Math.max(0, Math.abs(py - exit.y) - hh);
      const dist = Math.hypot(dx, dy);
      if (dist <= 75) {
        candidates.push({ kind: 'exit', target: exit, dist });
      }
    }
    for (const companion of this._companions || []) {
      if (!companion.isNearby?.()) continue;
      const cx = companion.sprite?.x ?? px;
      const cy = companion.sprite?.y ?? py;
      candidates.push({
        kind: 'companion', target: companion, dist: Math.hypot(px - cx, py - cy),
      });
    }
    return pickNearestInteractTarget(candidates);
  }

  _handleActionKey() {
    const nearest = this._nearestTarget();
    if (!nearest) return false;
    if (nearest.kind === 'companion') nearest.target.interact();
    else nearest.target.onInteract();
    return true;
  }

  _handlePointerInteract(pointer) {
    if (this._isUiBlockingWorldInput()) return;
    const now = this.time?.now ?? Date.now();
    if (Math.abs(now - (this._npcPointerHandledAt || -9999)) < 50) return;
    const priorityProp = this._getQuestPriorityInteractable();
    if (priorityProp) {
      const dx = pointer.worldX - priorityProp.x;
      const dy = pointer.worldY - priorityProp.y;
      if (Math.sqrt(dx * dx + dy * dy) < priorityProp.radius && priorityProp._nearby) {
        priorityProp.onInteract();
        return;
      }
    }

    // NPCs
    for (const npc of Object.values(this._npcs)) {
      const dx = pointer.worldX - npc.circle.x;
      const dy = pointer.worldY - npc.circle.y;
      if (Math.sqrt(dx * dx + dy * dy) < 70 && npc.isNearby()) {
        npc.onInteract();
        return;
      }
    }
    // Interactable props
    for (const prop of this._getNearbyInteractables()) {
      const dx = pointer.worldX - prop.x;
      const dy = pointer.worldY - prop.y;
      if (Math.sqrt(dx * dx + dy * dy) < prop.radius && prop._nearby) {
        prop.onInteract();
        return;
      }
    }
  }

  _getNearbyInteractables() {
    return this._interactables
      .filter((prop) => prop._nearby)
      .sort((a, b) => a._distanceToPlayer - b._distanceToPlayer);
  }

  _getQuestPriorityInteractable() {
    const state = this.registry.get('gameState');
    const step = getCurrentStep(state);
    if (step?.type === 'observe' && step.requiredObservation) {
      return this._interactables
        .filter((prop) => {
          const matchesSingle = prop.metadata?.questObservation === step.requiredObservation;
          const matchesList = Array.isArray(prop.metadata?.questObservations)
            && prop.metadata.questObservations.includes(step.requiredObservation);
          return (matchesSingle || matchesList)
            && prop._distanceToPlayer < prop.radius + 80;
        })
        .sort((a, b) => a._distanceToPlayer - b._distanceToPlayer)[0] || null;
    }

    if (step?.type !== 'forage' || !step.requiredItem) return null;

    return this._interactables
      .filter((prop) =>
        prop.grantsItems?.includes(step.requiredItem)
        && prop._distanceToPlayer < prop.radius + 80,
      )
      .sort((a, b) => a._distanceToPlayer - b._distanceToPlayer)[0] || null;
  }

  _isQuestForageTarget(prop) {
    const state = this.registry?.get?.('gameState');
    const step = getCurrentStep(state);
    if (!step || step.type !== 'forage' || !step.requiredItem) return false;
    return Array.isArray(prop?.grantsItems) && prop.grantsItems.includes(step.requiredItem);
  }

  _updateInteractablePrompts() {
    if (!this.player) return;
    const px = this.player.sprite.x;
    const py = this.player.sprite.y;

    // Measure everything first: only the closest prop in range gets the
    // prompt. Two "💬 Interact" chips side by side at the lab doors told
    // the child they could press E on either, and E only ever uses one.
    let nearest = null;
    for (const prop of this._interactables) {
      const dx = px - prop.x;
      const dy = py - prop.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      prop._nearby = dist < prop.radius;
      prop._distanceToPlayer = dist;
      if (prop._nearby && (!nearest || dist < nearest._distanceToPlayer)) nearest = prop;
    }

    // Only what E would actually use gets a chip — see `_nearestTarget`.
    // An NPC standing closer than the prop takes it instead, and the
    // companion yields to both, so the child never sees a chip that the
    // key will not honour.
    const winner = this._nearestTarget();
    const propWins = winner?.kind === 'prop' ? winner.target : null;
    for (const npc of Object.values(this._npcs || {})) {
      npc.prompt?.setVisible?.(winner?.kind === 'npc' && winner.target === npc);
    }
    this.registry.set('npcPromptVisible', winner?.kind === 'npc');
    const anyPrompting = Boolean(propWins)
      && !(typeof propWins.promptSuppressed === 'function' && propWins.promptSuppressed());
    for (const prop of this._interactables) {
      const dist = prop._distanceToPlayer;
      const suppressed = typeof prop.promptSuppressed === 'function'
        && prop.promptSuppressed();
      prop.prompt.setVisible(prop === propWins && !suppressed);
      // The name shows a little before the prompt does, and only if the
      // prop actually has a name.
      if (prop.nameLabel) {
        const questForage = this._isQuestForageTarget(prop);
        prop.nameLabel.setVisible(Boolean(prop.label) && (questForage || dist < prop.radius + NAME_LABEL_LEAD_PX));
      }
    }

    // A companion's "Talk" chip hides while a prop or exit is prompting:
    // she walks with Zuzu, so her chip sat on every prop/door prompt, and E
    // would have used the prop/exit anyway.
    this.registry.set('propPromptVisible', anyPrompting);
    this.registry.set('exitPromptVisible', winner?.kind === 'exit');
    this.registry.set('worldTargetNearby', Boolean(winner && winner.kind !== 'companion'));

    this._keepNameTagsClear();
  }

  /**
   * Hide a walking name tag when it lands on another label.
   *
   * Signs stay where they are drawn and the child walks wherever they like,
   * so sooner or later a tag crosses one — "Workshop" and "E Trailside"
   * both ended up with "Zuzu" printed through them, and Jamilla parks next to
   * whatever Zuzu is looking at. A sign is telling the child something;
   * whose feet they belong to is already obvious from the sprite, so the
   * walking tag is what gives way. Checked a few times a second.
   */
  _keepNameTagsClear() {
    const now = this.time.now;
    if (now - (this._lastTagClearanceCheck || 0) < 50) return;
    this._lastTagClearanceCheck = now;

    // Zuzu's tag yields first, then the companions': two tags that land on
    // each other should not both vanish.
    // A hidden player has no name tag to place. This routine shows every
    // tag to measure it and then hides the ones that clash, which turned
    // a hidden Zuzu's label back on every 120ms — it was the one thing
    // still floating over the lab bench after the player came off it.
    if (this.player?.hidden) return;
    const yielding = [this.player?.label, ...(this._companions || []).map((c) => c.label)]
      .filter((tag) => tag && tag.scene);
    if (!yielding.length) return;

    // Measure every tag as if shown, so one can come back when it clears.
    for (const tag of yielding) tag.setVisible(true);

    const fixed = [];
    const collect = (list) => {
      for (const obj of list) {
        if (obj.list) collect(obj.list);
        if (obj.type !== 'Text' || !obj.visible || !obj.text) continue;
        if (yielding.includes(obj)) continue;
        // Screen-space HUD text has no meaningful world box.
        if (obj.scrollFactorX === 0 && obj.scrollFactorY === 0) continue;
        fixed.push(obj.getBounds());
      }
    };
    collect(this.children.list);

    const shown = [];
    for (const tag of yielding) {
      const box = tag.getBounds();
      const clear = !firstLabelClash(box, fixed) && !firstLabelClash(box, shown);
      tag.setVisible(clear);
      if (clear) shown.push(box);
    }
    for (const comp of (this._companions || [])) {
      if (comp?.prompt?.visible && comp.prompt.scene) {
        const pBox = comp.prompt.getBounds();
        if (firstLabelClash(pBox, fixed)) {
          comp.prompt.setVisible(false);
        }
      }
    }
  }

  /**
   * Render a biome-themed frame + vignette over the viewport area outside
   * the world bounds. Only visible when the window is larger than the
   * world (the same condition that triggers camera centering). Idempotent:
   * destroys the previous frame on each call so resize handlers can simply
   * call this without leaking Graphics objects.
   *
   * Layout:
   *   - 4 biome-fill rects in the empty bands around the world.
   *   - 1 accent line at each world edge (subtle parchment-like border).
   *   - 4 trapezoidal vignette gradients over the full viewport.
   *
   * All graphics are pinned via setScrollFactor(0) and rendered at depth
   * 2000 (above scene content but below React-side HUD overlays which are
   * outside the canvas entirely). Input passes through (Graphics has no
   * default hit area).
   */
  /**
   * Outline the room, and nothing else.
   *
   * This used to paint biome-coloured letterbox bands and a vignette with
   * `setScrollFactor(0)`, on the assumption that scroll-factor-0 means screen
   * coordinates. It does not: Phaser still scales those objects by the camera
   * zoom, about the viewport centre. Above zoom 1 the bands drifted outward
   * harmlessly, but a phone fits a 1000px room into 390px — zoom 0.39 — and
   * the bands shrank inward into a solid block over the middle of the room,
   * hiding Zuzu, Mrs. Ramirez and the whole street centre. Unplayable.
   *
   * The bands are gone. `_fitLocalCamera` sets the camera's own background to
   * the biome colour, which fills every uncovered pixel correctly at any zoom
   * and needs no geometry at all. What is left is a one-pixel accent edge
   * drawn in WORLD space, so it scales with the room the way everything else
   * in the scene does.
   * @private
   */
  _renderViewportFrame() {
    if (!this.cameras?.main) return;
    const world = this.getWorldSize();

    if (this._viewportFrame) {
      this._viewportFrame.destroy();
      this._viewportFrame = null;
    }
    if (this._viewportVignette) {
      this._viewportVignette.destroy();
      this._viewportVignette = null;
    }

    const biome = SCENE_BIOMES[this.getSceneKey()] || DEFAULT_BIOME;

    // No outline round a room whose ground carries on past its edges:
    // it would be a box drawn across open grass.
    if (this._hasGroundApron) return;

    // World-space edge: scrollFactor stays 1, so zoom moves it with the room.
    const frame = this.add.graphics();
    frame.setDepth(2000);
    frame.lineStyle(2, biome.accent, 0.85);
    // One line per edge, so a scene can leave an edge open. The Dry
    // Wash's painted sky carries on above the top of the world, and on
    // a tall phone - where the camera sees past that edge - the
    // outline drew a hard line straight across the sunset. That was
    // the "sky seam at 390x844".
    const open = new Set(this.getOpenWorldEdges?.() || []);
    const x0 = -1; const y0 = -1;
    const x1 = world.width + 1; const y1 = world.height + 1;
    const edges = {
      top: [x0, y0, x1, y0], bottom: [x0, y1, x1, y1],
      left: [x0, y0, x0, y1], right: [x1, y0, x1, y1],
    };
    for (const [side, [ax, ay, bx, by]] of Object.entries(edges)) {
      if (open.has(side)) continue;
      frame.lineBetween(ax, ay, bx, by);
    }
    this._viewportFrame = frame;
  }

  /**
   * Follow Zuzu on axes that are tighter than the room, and center the room
   * on axes where the window is taller or wider. Keeps a phone from pinning
   * the garage to the top of a tall screen.
   */
  /**
   * Scroll the camera for the current fit.
   *
   * The room always fills the screen width, so this is mostly about the
   * vertical axis: follow Zuzu when the room is taller than the view, centre
   * it when it is not. Falls back to the room centre before the player
   * exists (a resize can land during `createWorld`).
   * @private
   */
  _frameFollowCamera() {
    const cam = this.cameras?.main;
    if (!cam || !this._cameraFit) return;
    const world = this.getWorldSize();
    const sprite = this.player?.sprite;
    const { centerX, centerY } = localCameraCenter({
      fit: this._cameraFit,
      worldWidth: world.width,
      worldHeight: world.height,
      focusX: sprite?.x ?? world.width / 2,
      focusY: sprite?.y ?? world.height / 2,
    });
    // centerOn, not setScroll — see localCameraCenter for why.
    cam.centerOn(centerX, centerY);
  }

  /**
   * Frame the room for the current viewport. Wired to `scale.resize` so a
   * phone rotation or a devtools dock does not leave the garage cropped.
   */
  /**
   * Size the camera to the room.
   *
   * One rule: fill the screen width (see `utils/localCameraFit.js`). The old
   * contain-fit left side bands on every landscape window and cropped the
   * room on phones, which is what the owner asked to have fixed.
   * @private
   */
  _fitLocalCamera() {
    const cam = this.cameras?.main;
    if (!cam) return;
    const world = this.getWorldSize();

    const fit = localCameraFit({
      camWidth: cam.width,
      camHeight: cam.height,
      worldWidth: world.width,
      worldHeight: world.height,
      mode: this.getCameraFitMode?.() || 'cover',
    });
    this._cameraFit = fit;
    // `follow` means the update loop keeps re-framing as Zuzu walks.
    //
    // Must consider BOTH axes. A portrait phone zooms in and overflows
    // horizontally, so it has followX true and followY false — testing only
    // followY left the camera pinned and Zuzu walked straight off the side
    // of the screen, with the lab doors, the workbench, the GPS and the
    // Desert Edge exit all out of sight while walking to them.
    this._cameraMode = (fit.followX || fit.followY) ? 'follow' : 'fit';

    // Safety net: paint the camera's own background in this scene's biome
    // colour. Anything the room does not cover then reads as a themed
    // letterbox instead of the renderer's raw dark grey. The band graphics
    // below still draw the accent edge; this just means a child never sees
    // bare #333 if the drawn area and the camera ever disagree about size.
    const biome = SCENE_BIOMES[this.getSceneKey()] || DEFAULT_BIOME;
    cam.setBackgroundColor(biome.fill);

    cam.stopFollow();
    if (cam.useBounds) cam.removeBounds();
    cam.setZoom(fit.zoom);
    this._frameFollowCamera();
    this._renderViewportFrame();
  }

  _savePosition(pos) {
    // Not while leaving. `transitionTo` writes the destination's named spawn
    // into `state.player` and then fades out — during which this scene is
    // still updating, and one more autosave would stamp the OLD scene and
    // the OLD position straight over it. The target then sees
    // `player.scene !== its own key`, falls back to `default`, and the child
    // arrives in the middle of the street instead of at the garage door.
    if (this._transitioning) return;
    const state = this.registry.get('gameState');
    if (!state) return;
    const updated = {
      ...state,
      player: { x: Math.round(pos.x), y: Math.round(pos.y), scene: this.getSceneKey() },
    };
    this.registry.set('gameState', updated);
    saveGame(updated);
  }
}

