/**
 * Portable Multi-Tier Vehicle Materials Certification Engine
 *
 * arc.md section 8.1 Primitive Declaration:
 * - Consults environmental primitives: operating medium and material physics
 *   properties from MATERIAL_MAP (src/renderer/game/data/materials.js, read-only).
 * - Updates progression primitives: returns pure certification verdicts consumed
 *   by the Vehicle Engineering Planner; does not mutate MATERIAL_MAP or store
 *   parallel discovery state (section 8.6).
 * - Knowledge State gate (section 8.5): does NOT consume knowledge-state queries.
 * - Cross-act scaling (section 8.2): zero act-specific or tier-specific carve-outs;
 *   every module in every era is evaluated through the same property-test kernel.
 */

import { MATERIAL_MAP } from '../../data/materials.js';

export const PRIMITIVE_DECLARATION = Object.freeze({
  system: 'materialsCertification',
  consultsEnvironmental: Object.freeze(['biome', 'terrain', 'material_physics']),
  updatesProgression: Object.freeze(['module_certification_verdict']),
  consumesKnowledgeState: false,
  actSpecificCarveOuts: false,
  scalesAcrossActs:
    'Identical property-threshold certification kernel across all vehicle eras in Act 1, Act 2, and Act 3.',
});

export function getMaterialProperty(material, propertyPath) {
  if (!material || typeof propertyPath !== 'string') return undefined;
  const parts = propertyPath.split('.');
  let current = material;
  for (const part of parts) {
    if (current == null || typeof current !== 'object') return undefined;
    current = current[part];
  }
  return typeof current === 'number' ? current : undefined;
}

export function evaluateMaterialForModule(materialId, moduleSpec) {
  if (!moduleSpec || typeof moduleSpec !== 'object') {
    return {
      passed: false,
      score: 0,
      materialId,
      moduleId: null,
      eraId: null,
      passedTests: [],
      failedTests: [
        {
          testId: 'module_exists',
          label: 'Module Specification',
          propertyPath: null,
          actual: null,
          min: null,
          max: null,
          reason: 'Module specification is missing.',
        },
      ],
      summary: 'Module specification is missing.',
    };
  }

  const material = MATERIAL_MAP[materialId];
  if (!material) {
    return {
      passed: false,
      score: 0,
      materialId,
      moduleId: moduleSpec.id,
      eraId: moduleSpec.eraId || null,
      passedTests: [],
      failedTests: [
        {
          testId: 'material_exists',
          label: 'Material Registry Lookup',
          propertyPath: 'id',
          actual: materialId,
          min: null,
          max: null,
          reason: `Unknown material "${materialId}".`,
        },
      ],
      summary: `Unknown material "${materialId}".`,
    };
  }

  const passedTests = [];
  const failedTests = [];

  if (Array.isArray(moduleSpec.allowedCategories) && moduleSpec.allowedCategories.length > 0) {
    const categoryOk = moduleSpec.allowedCategories.includes(material.category);
    const entry = {
      testId: 'material_category',
      label: 'Physical Material Class',
      propertyPath: 'category',
      actual: material.category,
      allowedCategories: [...moduleSpec.allowedCategories],
      min: null,
      max: null,
      reason: categoryOk
        ? `Category "${material.category}" is suitable for ${moduleSpec.label}.`
        : `Category "${material.category}" is not suitable for ${moduleSpec.label} (expected: ${moduleSpec.allowedCategories.join(', ')}).`,
    };
    if (categoryOk) {
      passedTests.push(entry);
    } else {
      failedTests.push(entry);
    }
  }

  const tests = Array.isArray(moduleSpec.tests) ? moduleSpec.tests : [];
  for (const spec of tests) {
    const actual = getMaterialProperty(material, spec.propertyPath);
    const hasMin = typeof spec.min === 'number';
    const hasMax = typeof spec.max === 'number';

    let ok = typeof actual === 'number';
    if (ok && hasMin && actual < spec.min) ok = false;
    if (ok && hasMax && actual > spec.max) ok = false;

    let reason;
    if (typeof actual !== 'number') {
      reason = `Missing property ${spec.propertyPath} on ${material.label}.`;
    } else if (ok) {
      reason = `${spec.label} passed (${actual}).`;
    } else if (hasMin && actual < spec.min) {
      reason = `${spec.label} too low (${actual} < required minimum ${spec.min}).`;
    } else {
      reason = `${spec.label} too high (${actual} > allowed maximum ${spec.max}).`;
    }

    const entry = {
      testId: spec.id,
      label: spec.label,
      propertyPath: spec.propertyPath,
      actual: actual ?? null,
      min: hasMin ? spec.min : null,
      max: hasMax ? spec.max : null,
      reason,
    };

    if (ok) {
      passedTests.push(entry);
    } else {
      failedTests.push(entry);
    }
  }

  const totalChecks = passedTests.length + failedTests.length;
  const passed = totalChecks > 0 && failedTests.length === 0;
  const score = totalChecks > 0 ? Number((passedTests.length / totalChecks).toFixed(3)) : 0;

  return {
    passed,
    score,
    materialId: material.id,
    materialLabel: material.label,
    moduleId: moduleSpec.id,
    eraId: moduleSpec.eraId || null,
    passedTests,
    failedTests,
    summary: passed
      ? `${material.label} certified for ${moduleSpec.label} (${passedTests.length}/${totalChecks} tests passed).`
      : `${material.label} failed ${failedTests.length}/${totalChecks} tests for ${moduleSpec.label}.`,
  };
}

export function listQualifyingMaterials(moduleSpec) {
  if (!moduleSpec) return [];
  const qualifying = [];
  for (const materialId of Object.keys(MATERIAL_MAP)) {
    const result = evaluateMaterialForModule(materialId, moduleSpec);
    if (result.passed) {
      qualifying.push(materialId);
    }
  }
  return qualifying;
}

export function certifyTierMaterials(tierSpec, materialAssignments = {}) {
  if (!tierSpec || !Array.isArray(tierSpec.modules)) {
    return {
      eraId: null,
      allCertified: false,
      certifiedCount: 0,
      totalModules: 0,
      moduleResults: {},
      missingModuleIds: [],
      failedModuleIds: [],
    };
  }

  const moduleResults = {};
  const missingModuleIds = [];
  const failedModuleIds = [];
  let certifiedCount = 0;

  for (const mod of tierSpec.modules) {
    const assignedId = materialAssignments[mod.id];
    if (!assignedId) {
      missingModuleIds.push(mod.id);
      continue;
    }
    const result = evaluateMaterialForModule(assignedId, mod);
    moduleResults[mod.id] = result;
    if (result.passed) {
      certifiedCount += 1;
    } else {
      failedModuleIds.push(mod.id);
    }
  }

  const totalModules = tierSpec.modules.length;
  const allCertified =
    totalModules > 0 &&
    certifiedCount === totalModules &&
    missingModuleIds.length === 0 &&
    failedModuleIds.length === 0;

  return {
    eraId: tierSpec.eraId,
    allCertified,
    certifiedCount,
    totalModules,
    moduleResults,
    missingModuleIds,
    failedModuleIds,
  };
}
