/**
 * Portable Multi-Tier Vehicle Engineering Planner
 *
 * Wired directly into the canonical progression backbone:
 * - src/renderer/game/data/progression.js (ERAS, ERA_MAP)
 * - src/renderer/game/data/milestones.js (MILESTONE_MAP, read-only)
 * - src/renderer/game/systems/milestoneEngine.js (getCompletedMilestones)
 * - src/renderer/game/data/vehicleModuleSpecs.js (module certification specs)
 * - src/renderer/game/systems/vehicles/materialsCertification.js
 *
 * arc.md section 8.1 Primitive Declaration:
 * - Consults environmental primitives: biome, resolved with getBiomeAt() from a
 *   caller-supplied site (elevation, moisture); the era's authored operating
 *   medium; material physics from MATERIAL_MAP. Terrain is NOT consulted: the
 *   profile's terrainConstraints are descriptive and do not change results.
 *   Biome is reported with the simulation and does not change pass/fail.
 * - Updates progression primitives: tracks per-era module material assignments
 *   and sequential era certification state; reads milestones via milestoneEngine
 *   read-only without mutating milestones.js or duplicating discovery state (section 8.6).
 * - Knowledge State gate (section 8.5): does NOT consume knowledge-state queries.
 * - Cross-act scaling (section 8.2): zero act-specific or vehicle-specific
 *   carve-outs; every era in progression.js ERAS follows the identical sequential
 *   predecessor gate and certification pipeline.
 *
 * Before wiring this to a screen: in today's game only era_1_bikes can certify.
 * The e-bike tier needs ms_motor_integration (requires the locked
 * engineer_bacteria) and ms_ebike_complete (requires the locked
 * bio_battery_integration), so every later tier stays closed too. Tests reach
 * them with hand-made milestone lists.
 *
 * Also not enforced here: a tier's safetyFactor (descriptive, like
 * terrainConstraints) and whether the player owns an assigned material.
 */

import { MILESTONE_MAP } from '../../data/milestones.js';
import { getCompletedMilestones } from '../milestoneEngine.js';
import {
  buildGraphFromDefinition,
  getBuildOrder,
  validateGraph,
  setInstalled,
} from '../systemGraph.js';
import { MATERIAL_MAP } from '../../data/materials.js';
import { getBiomeAt } from '../ecology/speciesResolver.js';
import {
  VEHICLE_ERA_ORDER,
  VEHICLE_LADDER_SPECS,
  getVehicleTierSpec,
  getPreviousEraId,
  getNextEraId,
  getVehicleModuleSpec,
} from '../../data/vehicleModuleSpecs.js';
import {
  evaluateMaterialForModule,
  certifyTierMaterials,
} from './materialsCertification.js';

export const PRIMITIVE_DECLARATION = Object.freeze({
  system: 'vehicleEngineeringPlanner',
  consultsEnvironmental: Object.freeze(['biome', 'operating_medium']),
  updatesProgression: Object.freeze(['vehicle_certification_state', 'milestones_readonly']),
  consumesKnowledgeState: false,
  actSpecificCarveOuts: false,
  scalesAcrossActs:
    'Single sequential planner over canonical progression.js ERAS and milestoneEngine.js across Act 1, Act 2, and Act 3.',
});

const SAVE_SCHEMA_VERSION = 1;

const roundMetric = (value) => Number(value.toFixed(3));

function extractCompletedMilestoneSet(stateOrMilestones) {
  if (stateOrMilestones instanceof Set) return stateOrMilestones;
  if (Array.isArray(stateOrMilestones)) return new Set(stateOrMilestones);
  if (stateOrMilestones && typeof stateOrMilestones === 'object') {
    if (stateOrMilestones.milestones) {
      const completed = getCompletedMilestones(stateOrMilestones.milestones);
      return new Set(completed.map((ms) => ms.id));
    }
    if (Array.isArray(stateOrMilestones.completed)) {
      return new Set(stateOrMilestones.completed);
    }
  }
  return new Set();
}

// A certificate only holds while the fitted materials still pass. Keep claimed
// eras from the bottom of the ladder up and stop at the first that does not, so
// no tier stays certified on top of an uncertified predecessor.
function deriveCertifiedEras(claimed, assignments) {
  const valid = new Set();
  for (const spec of VEHICLE_LADDER_SPECS) {
    if (!claimed.has(spec.eraId)) break;
    if (!certifyTierMaterials(spec, assignments[spec.eraId] || {}).allCertified) break;
    valid.add(spec.eraId);
  }
  return valid;
}

function sanitizeAssignments(rawAssignments) {
  const cleaned = {};
  if (!rawAssignments || typeof rawAssignments !== 'object') return cleaned;

  for (const spec of VEHICLE_LADDER_SPECS) {
    const sourceEra = rawAssignments[spec.eraId];
    if (!sourceEra || typeof sourceEra !== 'object') continue;

    const eraMap = {};
    for (const mod of spec.modules) {
      const matId = sourceEra[mod.id];
      if (typeof matId === 'string' && matId.length > 0) {
        eraMap[mod.id] = matId;
      }
    }
    if (Object.keys(eraMap).length > 0) {
      cleaned[spec.eraId] = eraMap;
    }
  }
  return cleaned;
}

export function createVehicleEngineeringPlanner(initialState = null) {
  const assignments = sanitizeAssignments(initialState?.assignments);
  // A save's certified list is only a claim; it is re-checked against its materials.
  const certifiedEras = deriveCertifiedEras(
    new Set(Array.isArray(initialState?.certifiedEras) ? initialState.certifiedEras : []),
    assignments,
  );

  function revokeStaleCertifications() {
    const stillValid = deriveCertifiedEras(certifiedEras, assignments);
    const revoked = VEHICLE_ERA_ORDER.filter((id) => certifiedEras.has(id) && !stillValid.has(id));
    for (const eraId of revoked) certifiedEras.delete(eraId);
    return revoked;
  }

  function getLadderOrder() {
    return [...VEHICLE_ERA_ORDER];
  }

  function getTierUnlockStatus(eraOrVehicleId, stateOrMilestones = null) {
    const spec = getVehicleTierSpec(eraOrVehicleId);
    if (!spec) {
      return {
        unlocked: false,
        reason: 'unknown_tier',
        eraId: eraOrVehicleId,
        missingPrerequisiteEraId: null,
        missingMilestones: [],
      };
    }

    const prevEraId = getPreviousEraId(spec.eraId);
    if (!prevEraId) {
      return {
        unlocked: true,
        reason: 'base_era',
        eraId: spec.eraId,
        missingPrerequisiteEraId: null,
        missingMilestones: [],
      };
    }

    if (!certifiedEras.has(prevEraId)) {
      return {
        unlocked: false,
        reason: 'previous_tier_uncertified',
        eraId: spec.eraId,
        missingPrerequisiteEraId: prevEraId,
        missingMilestones: [],
      };
    }

    const prevSpec = getVehicleTierSpec(prevEraId);
    const msSet = extractCompletedMilestoneSet(stateOrMilestones);
    const prevCompletionMs = prevSpec?.completionMilestoneId;
    if (prevCompletionMs && MILESTONE_MAP[prevCompletionMs] && !msSet.has(prevCompletionMs)) {
      return {
        unlocked: false,
        reason: 'previous_tier_milestone_missing',
        eraId: spec.eraId,
        missingPrerequisiteEraId: prevEraId,
        missingMilestones: [prevCompletionMs],
      };
    }

    return {
      unlocked: true,
      reason: 'predecessor_certified',
      eraId: spec.eraId,
      missingPrerequisiteEraId: null,
      missingMilestones: [],
    };
  }

  function assignMaterial(eraOrVehicleId, moduleId, materialId, stateOrMilestones = null) {
    const spec = getVehicleTierSpec(eraOrVehicleId);
    if (!spec) {
      return {
        accepted: false,
        reason: 'unknown_tier',
        eraId: eraOrVehicleId,
        moduleId,
        materialId,
        certification: null,
      };
    }

    const mod = getVehicleModuleSpec(spec.eraId, moduleId);
    if (!mod) {
      return {
        accepted: false,
        reason: 'unknown_module',
        eraId: spec.eraId,
        moduleId,
        materialId,
        certification: null,
      };
    }

    const unlock = getTierUnlockStatus(spec.eraId, stateOrMilestones);
    if (!unlock.unlocked) {
      return {
        accepted: false,
        reason: 'tier_locked',
        eraId: spec.eraId,
        moduleId,
        materialId,
        unlockStatus: unlock,
        certification: null,
      };
    }

    const certification = evaluateMaterialForModule(materialId, mod);
    if (!assignments[spec.eraId]) {
      assignments[spec.eraId] = {};
    }
    assignments[spec.eraId][moduleId] = materialId;
    const revokedEraIds = revokeStaleCertifications();

    return {
      accepted: true,
      reason: certification.passed ? 'certified' : 'material_failed_tests',
      eraId: spec.eraId,
      moduleId,
      materialId,
      certification,
      revokedEraIds,
    };
  }

  function certifyTier(eraOrVehicleId, stateOrMilestones = null) {
    const spec = getVehicleTierSpec(eraOrVehicleId);
    if (!spec) {
      return {
        certified: false,
        reason: 'unknown_tier',
        eraId: eraOrVehicleId,
      };
    }

    const unlock = getTierUnlockStatus(spec.eraId, stateOrMilestones);
    if (!unlock.unlocked) {
      return {
        certified: false,
        reason: 'tier_locked',
        eraId: spec.eraId,
        unlockStatus: unlock,
      };
    }

    const msSet = extractCompletedMilestoneSet(stateOrMilestones);
    const missingMilestones = spec.prerequisiteMilestones.filter(
      (msId) => !MILESTONE_MAP[msId] || !msSet.has(msId)
    );
    if (missingMilestones.length > 0) {
      return {
        certified: false,
        reason: 'missing_milestones',
        eraId: spec.eraId,
        missingMilestones,
      };
    }

    const materialCheck = certifyTierMaterials(spec, assignments[spec.eraId] || {});
    if (!materialCheck.allCertified) {
      return {
        certified: false,
        reason: 'uncertified_modules',
        eraId: spec.eraId,
        missingModuleIds: materialCheck.missingModuleIds,
        failedModuleIds: materialCheck.failedModuleIds,
        materialCheck,
      };
    }

    certifiedEras.add(spec.eraId);
    const nextEraId = getNextEraId(spec.eraId);

    return {
      certified: true,
      reason: 'tier_certified',
      eraId: spec.eraId,
      phase: spec.phase,
      completionMilestoneId: spec.completionMilestoneId,
      unlockedZones: [...spec.zones],
      unlockedVehicles: [...spec.vehicles],
      nextEraId,
      materialCheck,
    };
  }

  function getTierSummary(eraOrVehicleId, stateOrMilestones = null) {
    const spec = getVehicleTierSpec(eraOrVehicleId);
    if (!spec) return null;

    const unlock = getTierUnlockStatus(spec.eraId, stateOrMilestones);
    const msSet = extractCompletedMilestoneSet(stateOrMilestones);
    const missingMilestones = spec.prerequisiteMilestones.filter((msId) => !msSet.has(msId));
    const materialCheck = certifyTierMaterials(spec, assignments[spec.eraId] || {});

    return {
      eraId: spec.eraId,
      tierNumber: spec.tierNumber,
      phase: spec.phase,
      title: spec.title,
      primaryVehicle: spec.primaryVehicle,
      unlocked: unlock.unlocked,
      unlockReason: unlock.reason,
      certified: certifiedEras.has(spec.eraId),
      completionMilestoneId: spec.completionMilestoneId,
      missingMilestones,
      certifiedModules: materialCheck.certifiedCount,
      totalModules: materialCheck.totalModules,
      missingModuleIds: materialCheck.missingModuleIds,
      failedModuleIds: materialCheck.failedModuleIds,
    };
  }

  function getLadderProgress(stateOrMilestones = null) {
    const tiers = VEHICLE_LADDER_SPECS.map((spec) => getTierSummary(spec.eraId, stateOrMilestones));
    const certifiedList = tiers.filter((t) => t.certified);
    const highestCertified = certifiedList.length > 0 ? certifiedList[certifiedList.length - 1] : null;
    const nextActive = tiers.find((t) => !t.certified) || null;

    return {
      ladderOrder: getLadderOrder(),
      certifiedCount: certifiedList.length,
      totalTiers: tiers.length,
      allCertified: certifiedList.length === tiers.length,
      highestCertifiedEraId: highestCertified ? highestCertified.eraId : null,
      currentEraId: nextActive ? nextActive.eraId : highestCertified?.eraId || null,
      tiers,
    };
  }

  function buildTierGraph(spec, isInstalled) {
    const nodes = spec.modules.map((mod) => ({
      id: mod.id,
      type: 'module',
      properties: { label: mod.label, role: mod.role, eraId: spec.eraId },
    }));
    const edges = [];
    for (let i = 1; i < spec.modules.length; i += 1) {
      edges.push({
        from: spec.modules[i].id,
        to: spec.modules[i - 1].id,
        relation: 'requires',
      });
    }

    let graph = buildGraphFromDefinition(nodes, edges);
    for (const mod of spec.modules) {
      if (isInstalled(mod)) {
        graph = setInstalled(graph, mod.id, true);
      }
    }

    return {
      eraId: spec.eraId,
      graph,
      buildOrder: getBuildOrder(graph),
      validation: validateGraph(graph),
    };
  }

  function getTierBuildGraph(eraOrVehicleId) {
    const spec = getVehicleTierSpec(eraOrVehicleId);
    if (!spec) return null;

    const materialCheck = certifyTierMaterials(spec, assignments[spec.eraId] || {});
    return buildTierGraph(spec, (mod) => Boolean(materialCheck.moduleResults[mod.id]?.passed));
  }

  // Simulates what the player has actually fitted. Every tier runs through this
  // one path; a module is installed once a known material is assigned to it,
  // whether or not that material passes its tests.
  function runTierSystemSimulation(eraOrVehicleId, { site = null } = {}) {
    const spec = getVehicleTierSpec(eraOrVehicleId);
    if (!spec) return null;

    const assigned = assignments[spec.eraId] || {};
    const materialCheck = certifyTierMaterials(spec, assigned);
    const modules = spec.modules.map((mod) => {
      const materialId = assigned[mod.id] || null;
      const result = materialCheck.moduleResults[mod.id];
      const tests = result ? [...result.passedTests, ...result.failedTests] : [];
      const margins = {};
      for (const test of tests) {
        if (typeof test.actual !== 'number') continue;
        const headroom = [];
        if (test.min !== null) headroom.push(test.actual - test.min);
        if (test.max !== null) headroom.push(test.max - test.actual);
        if (headroom.length > 0) margins[test.testId] = roundMetric(Math.min(...headroom));
      }
      return {
        moduleId: mod.id,
        materialId,
        installed: Boolean(MATERIAL_MAP[materialId]),
        passed: Boolean(result?.passed),
        failedTestIds: result ? result.failedTests.map((test) => test.testId) : [],
        margins,
      };
    });

    const installed = modules.filter((m) => m.installed);
    const installedIds = new Set(installed.map((m) => m.moduleId));
    const assembly = buildTierGraph(spec, (mod) => installedIds.has(mod.id));
    const allMargins = installed.flatMap((m) => Object.values(m.margins));
    const densities = installed
      .map((m) => MATERIAL_MAP[m.materialId].physical?.density)
      .filter((density) => typeof density === 'number');
    const graphValid = assembly.validation.errors.length === 0;
    const hasSite = Number.isFinite(site?.elevation) && Number.isFinite(site?.moisture);

    return {
      eraId: spec.eraId,
      primaryVehicle: spec.primaryVehicle,
      buildOrder: assembly.buildOrder,
      graphValid,
      environment: {
        ...spec.environmentProfile,
        biome: hasSite ? getBiomeAt(site.elevation, site.moisture).id : null,
      },
      systemSimulation: {
        adapter: 'assignedMaterials+systemGraph',
        operational: graphValid && materialCheck.allCertified,
        installedModuleIds: installed.map((m) => m.moduleId),
        passedModuleIds: modules.filter((m) => m.passed).map((m) => m.moduleId),
        failedModuleIds: materialCheck.failedModuleIds,
        missingModuleIds: materialCheck.missingModuleIds,
        weakestMargin: allMargins.length > 0 ? Math.min(...allMargins) : null,
        meanDensity:
          densities.length > 0
            ? roundMetric(densities.reduce((sum, d) => sum + d, 0) / densities.length)
            : null,
        assemblyErrors: assembly.validation.errors,
        modules,
      },
    };
  }

  function serialize() {
    const orderedCertified = VEHICLE_ERA_ORDER.filter((id) => certifiedEras.has(id));
    const serializedAssignments = {};
    for (const eraId of VEHICLE_ERA_ORDER) {
      if (assignments[eraId]) {
        serializedAssignments[eraId] = { ...assignments[eraId] };
      }
    }
    return {
      version: SAVE_SCHEMA_VERSION,
      certifiedEras: orderedCertified,
      assignments: serializedAssignments,
    };
  }

  return {
    getLadderOrder,
    getTierUnlockStatus,
    assignMaterial,
    certifyTier,
    getTierSummary,
    getLadderProgress,
    getTierBuildGraph,
    runTierSystemSimulation,
    serialize,
  };
}
