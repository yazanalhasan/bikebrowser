import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const { default: ERAS, ERA_MAP, SKILLS, getCurrentEra, getNextEra } = await import(pathToFileURL(path.join(ROOT, 'src/renderer/game/data/progression.js')).href);
const { MILESTONE_MAP, PHASE_NAMES } = await import(pathToFileURL(path.join(ROOT, 'src/renderer/game/data/milestones.js')).href);
const { MATERIAL_MAP } = await import(pathToFileURL(path.join(ROOT, 'src/renderer/game/data/materials.js')).href);
const { EBIKE_PARTS } = await import(pathToFileURL(path.join(ROOT, 'src/renderer/game/data/ebikeParts.js')).href);
const { BATTERY_INFRASTRUCTURE } = await import(pathToFileURL(path.join(ROOT, 'src/renderer/game/data/batteryParts.js')).href);
const { defaultMilestoneState } = await import(pathToFileURL(path.join(ROOT, 'src/renderer/game/systems/milestoneEngine.js')).href);

const EXPECTED_ERA_ORDER = [
  'era_1_bikes',
  'era_3_ebikes',
  'era_4_motorcycles',
  'era_5_cars',
  'era_2_boats',
  'era_6_planes',
  'era_7_space',
];

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;

test('1. progression.js ERAS aligns strictly with milestones.js Phases 1-7 (ebikes Phase 2 before boats Phase 5)', () => {
  assert.deepEqual(ERAS.map((e) => e.id), EXPECTED_ERA_ORDER);
  assert.deepEqual(ERAS.map((e) => e.phase), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(ERA_MAP.era_3_ebikes.unlockReq.era, 'era_1_bikes');
  assert.equal(ERA_MAP.era_4_motorcycles.unlockReq.era, 'era_3_ebikes');
  assert.equal(ERA_MAP.era_5_cars.unlockReq.era, 'era_4_motorcycles');
  assert.equal(ERA_MAP.era_2_boats.unlockReq.era, 'era_5_cars');
  assert.equal(ERA_MAP.era_6_planes.unlockReq.era, 'era_2_boats');
  assert.equal(ERA_MAP.era_7_space.unlockReq.era, 'era_6_planes');
  assert.ok(ERA_MAP.era_6_planes.vehicles.includes('boat'), 'planes era must retain boat vehicle');
  assert.ok(ERA_MAP.era_7_space.vehicles.includes('boat'), 'space era must retain boat vehicle');

  // Verify getCurrentEra / getNextEra walk the fixed order cleanly
  const startState = { milestones: defaultMilestoneState() };
  assert.equal(getCurrentEra(startState).id, 'era_1_bikes');
  assert.equal(getNextEra(startState).id, 'era_3_ebikes');
  const carState = { milestones: { ...defaultMilestoneState(), unlocked: ['era_1_bikes', 'era_3_ebikes', 'era_4_motorcycles', 'era_5_cars'] } };
  assert.equal(getCurrentEra(carState).id, 'era_5_cars');
  assert.equal(getNextEra(carState).id, 'era_2_boats');
});

test('2. progression.js has zero raw emoji pictographs in ERAS and SKILLS icons', () => {
  const progSrc = fs.readFileSync(path.join(ROOT, 'src/renderer/game/data/progression.js'), 'utf8');
  assert.equal(EMOJI_RE.test(progSrc), false, 'progression.js must not contain raw emoji characters');
  for (const era of ERAS) {
    assert.ok(typeof era.icon === 'string' && /^[a-z0-9_]+$/.test(era.icon), 'era icon must be clean ASCII key: ' + era.id);
  }
  for (const skill of Object.values(SKILLS)) {
    assert.ok(typeof skill.icon === 'string' && /^[a-z0-9_]+$/.test(skill.icon), 'skill icon must be clean ASCII key: ' + skill.id);
  }
});

let specsMod;
let certMod;
let plannerMod;

try {
  specsMod = await import(pathToFileURL(path.join(ROOT, 'src/renderer/game/data/vehicleModuleSpecs.js')).href);
  certMod = await import(pathToFileURL(path.join(ROOT, 'src/renderer/game/systems/vehicles/materialsCertification.js')).href);
  plannerMod = await import(pathToFileURL(path.join(ROOT, 'src/renderer/game/systems/vehicles/vehicleEngineeringPlanner.js')).href);
} catch (err) {
  test('0. planner modules exist and load cleanly', () => {
    assert.fail('Failed to import reconciled vehicle planner modules: ' + (err?.message || err));
  });
}

if (specsMod && certMod && plannerMod) {
  const {
    VEHICLE_ERA_ORDER,
    VEHICLE_LADDER_SPECS,
    getVehicleTierSpec,
    getPreviousEraId,
    getNextEraId,
    resolveEraId,
    PRIMITIVE_DECLARATION: SPECS_PRIMITIVES,
  } = specsMod;

  const {
    evaluateMaterialForModule,
    listQualifyingMaterials,
    certifyTierMaterials,
    PRIMITIVE_DECLARATION: CERT_PRIMITIVES,
  } = certMod;

  const {
    createVehicleEngineeringPlanner,
    PRIMITIVE_DECLARATION: PLANNER_PRIMITIVES,
  } = plannerMod;

  test('3. Vehicle ladder derives directly from canonical progression.js ERAS & milestones.js Phases 1-7 (zero duplicate tier schema)', () => {
    assert.deepEqual([...VEHICLE_ERA_ORDER], EXPECTED_ERA_ORDER);
    assert.equal(VEHICLE_LADDER_SPECS.length, 7);
    assert.equal(getPreviousEraId('era_1_bikes'), null);
    assert.equal(getPreviousEraId('era_7_space'), 'era_6_planes');
    assert.equal(getNextEraId('era_5_cars'), 'era_2_boats');
    assert.equal(getNextEraId('era_6_planes'), 'era_7_space');
    assert.equal(getNextEraId('era_7_space'), null);

    // Friendly vehicle alias resolution maps directly to canonical era IDs
    assert.equal(resolveEraId('bicycle'), 'era_1_bikes');
    assert.equal(resolveEraId('ebike'), 'era_3_ebikes');
    assert.equal(resolveEraId('boat'), 'era_2_boats');
    assert.equal(resolveEraId('spacecraft'), 'era_7_space');

    for (let i = 0; i < EXPECTED_ERA_ORDER.length; i += 1) {
      const eraId = EXPECTED_ERA_ORDER[i];
      const spec = getVehicleTierSpec(eraId);
      assert.ok(spec, 'spec must exist for ' + eraId);
      assert.equal(spec.eraId, eraId);
      assert.equal(spec.phase, i + 1);
      assert.equal(spec.title, ERA_MAP[eraId].title);
      assert.ok(PHASE_NAMES[spec.phase], 'PHASE_NAMES must include phase ' + spec.phase);
      assert.ok(
        MILESTONE_MAP[spec.completionMilestoneId],
        'completionMilestoneId must exist in MILESTONE_MAP: ' + spec.completionMilestoneId
      );
      assert.ok(spec.prerequisiteMilestones.length >= 2);
      for (const msId of spec.prerequisiteMilestones) {
        assert.ok(MILESTONE_MAP[msId], 'prereq milestone must exist in MILESTONE_MAP: ' + msId);
      }
    }
    assert.equal(getVehicleTierSpec('era_7_space').completionMilestoneId, 'ms_spacecraft_complete');
  });

  test('4. E-Bike era modules bind directly to canonical ebikeParts.js & batteryParts.js IDs', () => {
    const ebikePartIds = new Set(EBIKE_PARTS.map((p) => p.id));
    const batteryPartIds = new Set(BATTERY_INFRASTRUCTURE.map((p) => p.id));
    const ebikeSpec = getVehicleTierSpec('era_3_ebikes');
    const allLinked = ebikeSpec.modules.flatMap((m) => m.linkedPartIds || []);
    assert.ok(allLinked.includes('motor'), 'ebike modules must bind canonical motor part');
    assert.ok(allLinked.includes('controller'), 'ebike modules must bind canonical controller part');
    assert.ok(allLinked.includes('bms'), 'ebike modules must bind canonical bms part');
    for (const pid of allLinked) {
      assert.ok(
        ebikePartIds.has(pid) || batteryPartIds.has(pid),
        'linkedPartId must exist in ebikeParts.js or batteryParts.js: ' + pid
      );
    }
  });

  test('5. arc.md section 8.1 primitive declarations & section 8.2 zero act-specific carve-outs', () => {
    for (const decl of [SPECS_PRIMITIVES, CERT_PRIMITIVES, PLANNER_PRIMITIVES]) {
      assert.ok(decl && typeof decl === 'object');
      assert.ok(Array.isArray(decl.consultsEnvironmental) && decl.consultsEnvironmental.length > 0);
      assert.ok(Array.isArray(decl.updatesProgression) && decl.updatesProgression.length > 0);
      assert.equal(decl.consumesKnowledgeState, false);
      assert.equal(decl.actSpecificCarveOuts, false);
      assert.ok(typeof decl.scalesAcrossActs === 'string' && decl.scalesAcrossActs.length > 10);
    }

    const plannerSrc = fs.readFileSync(
      path.join(ROOT, 'src/renderer/game/systems/vehicles/vehicleEngineeringPlanner.js'),
      'utf8'
    );
    const certSrc = fs.readFileSync(
      path.join(ROOT, 'src/renderer/game/systems/vehicles/materialsCertification.js'),
      'utf8'
    );
    for (const src of [plannerSrc, certSrc]) {
      assert.equal(/===\s*['"](spacecraft|era_7_space)['"]/.test(src), false, 'zero spacecraft-only branches');
      assert.equal(/act\s*===\s*[123]/i.test(src), false, 'zero act-specific branches');
    }
  });

  test('6. Hard culture gate & zero-emoji gate across all new Wave 1 files', () => {
    const files = [
      'src/renderer/game/data/progression.js',
      'src/renderer/game/data/vehicleModuleSpecs.js',
      'src/renderer/game/systems/vehicles/materialsCertification.js',
      'src/renderer/game/systems/vehicles/vehicleEngineeringPlanner.js',
    ];
    const forbidden = /\b(pakistan|malay|urdu|bahasa|arabic|islam|mosque|ramadan|eid)\b/i;
    for (const rel of files) {
      const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      assert.equal(forbidden.test(content), false, 'forbidden cultural term in ' + rel);
      assert.equal(EMOJI_RE.test(content), false, 'forbidden emoji in ' + rel);
    }
  });

  test('7. Every module across all 7 eras has >=1 qualifying material from MATERIAL_MAP', () => {
    for (const tier of VEHICLE_LADDER_SPECS) {
      assert.ok(tier.modules.length >= 3);
      for (const mod of tier.modules) {
        const qualifying = listQualifyingMaterials(mod);
        assert.ok(qualifying.length >= 1, tier.eraId + '.' + mod.id + ' must have >=1 qualifying material');
        for (const matId of qualifying) {
          assert.ok(MATERIAL_MAP[matId]);
        }
      }
    }
  });

  test('8. Unsuitable materials (potassium_ash, cactus_mucilage, yucca_surfactant, jojoba_wax, desert_clay) fail all modules', () => {
    const unsuitable = [
      'potassium_ash',
      'cactus_mucilage',
      'yucca_surfactant',
      'jojoba_wax',
      'desert_clay',
    ];
    for (const tier of VEHICLE_LADDER_SPECS) {
      for (const mod of tier.modules) {
        for (const matId of unsuitable) {
          const res = evaluateMaterialForModule(matId, mod);
          assert.equal(res.passed, false, matId + ' must NOT pass ' + tier.eraId + '.' + mod.id);
          assert.ok(res.failedTests.length >= 1);
        }
      }
    }
  });

  test('9. Scientific certification checks enforce category, min, and max bounds', () => {
    const scSpec = getVehicleTierSpec('era_7_space');
    const scPower = scSpec.modules.find((m) => m.id === 'spacecraft_power');
    assert.equal(evaluateMaterialForModule('copper', scPower).passed, true);
    assert.equal(evaluateMaterialForModule('potassium_ash', scPower).passed, false);

    const scThermal = scSpec.modules.find((m) => m.id === 'spacecraft_thermal');
    assert.equal(evaluateMaterialForModule('steel', scThermal).passed, true);
    assert.equal(evaluateMaterialForModule('potassium_ash', scThermal).passed, false);

    // Same-category min-only failure (copper is metal, fails bike_drivetrain min strength)
    const bikeSpec = getVehicleTierSpec('era_1_bikes');
    const copperDrive = evaluateMaterialForModule(
      'copper',
      bikeSpec.modules.find((m) => m.id === 'bike_drivetrain')
    );
    assert.equal(copperDrive.passed, false);
    assert.ok(copperDrive.failedTests.some((t) => t.propertyPath === 'structural.strength'));

    // Same-category max-only failure (steel passes category + strength, fails ONLY max density)
    const maxDensityRes = evaluateMaterialForModule('steel', {
      id: 'lightweight_spar_probe',
      eraId: 'era_6_planes',
      label: 'Lightweight Spar Probe',
      allowedCategories: ['metal'],
      tests: [
        { id: 'probe_str', label: 'Strength', propertyPath: 'structural.strength', min: 0.5 },
        { id: 'probe_dens', label: 'Max Density', propertyPath: 'physical.density', max: 0.45 },
      ],
    });
    assert.equal(maxDensityRes.passed, false);
    assert.deepEqual(maxDensityRes.failedTests.map((t) => t.testId), ['probe_dens']);
  });

  test('10. Strict sequential ladder gating blocks skipping eras (cannot unlock era_7_space early)', () => {
    const planner = createVehicleEngineeringPlanner();
    const fullGameState = {
      milestones: {
        ...defaultMilestoneState(),
        completed: Object.keys(MILESTONE_MAP),
        unlocked: [...EXPECTED_ERA_ORDER],
      },
    };

    assert.equal(planner.getTierUnlockStatus('era_1_bikes', fullGameState).unlocked, true);
    assert.equal(planner.getTierUnlockStatus('era_3_ebikes', fullGameState).unlocked, false);
    assert.equal(planner.getTierUnlockStatus('era_7_space', fullGameState).unlocked, false);

    const blockedAssign = planner.assignMaterial('era_7_space', 'spacecraft_hull', 'steel', fullGameState);
    assert.equal(blockedAssign.accepted, false);
    assert.equal(blockedAssign.reason, 'tier_locked');

    const blockedCert = planner.certifyTier('era_7_space', fullGameState);
    assert.equal(blockedCert.certified, false);
    assert.equal(blockedCert.reason, 'tier_locked');
  });

  test('11. Milestone gating via milestoneEngine blocks certification when prerequisite milestones are missing', () => {
    const planner = createVehicleEngineeringPlanner();
    const emptyGameState = { milestones: defaultMilestoneState() };
    const bikeSpec = getVehicleTierSpec('era_1_bikes');

    for (const mod of bikeSpec.modules) {
      const [matId] = listQualifyingMaterials(mod);
      const res = planner.assignMaterial('era_1_bikes', mod.id, matId, emptyGameState);
      assert.equal(res.accepted, true);
      assert.equal(res.certification.passed, true);
    }

    const blocked = planner.certifyTier('era_1_bikes', emptyGameState);
    assert.equal(blocked.certified, false);
    assert.equal(blocked.reason, 'missing_milestones');
    assert.ok(blocked.missingMilestones.length >= 1);
  });

  test('12. Full 7-era progression via milestoneEngine game state: bikes -> ebikes -> motorcycles -> cars -> boats -> planes -> space', () => {
    const planner = createVehicleEngineeringPlanner();
    const gameState = { milestones: defaultMilestoneState() };

    for (let i = 0; i < VEHICLE_LADDER_SPECS.length; i += 1) {
      const spec = VEHICLE_LADDER_SPECS[i];
      assert.equal(
        planner.getTierUnlockStatus(spec.eraId, gameState).unlocked,
        true,
        spec.eraId + ' should unlock after certifying predecessor'
      );

      if (i + 1 < VEHICLE_LADDER_SPECS.length) {
        const nextSpec = VEHICLE_LADDER_SPECS[i + 1];
        assert.equal(
          planner.getTierUnlockStatus(nextSpec.eraId, gameState).unlocked,
          false,
          nextSpec.eraId + ' must stay locked before ' + spec.eraId + ' is certified'
        );
      }

      for (const msId of spec.prerequisiteMilestones) {
        if (!gameState.milestones.completed.includes(msId)) {
          gameState.milestones.completed.push(msId);
        }
      }

      for (const mod of spec.modules) {
        const [matId] = listQualifyingMaterials(mod);
        const assignRes = planner.assignMaterial(spec.eraId, mod.id, matId, gameState);
        assert.equal(assignRes.accepted, true);
        assert.equal(assignRes.certification.passed, true);
      }

      const certRes = planner.certifyTier(spec.eraId, gameState);
      assert.equal(certRes.certified, true, spec.eraId + ' should certify cleanly');
      assert.equal(certRes.completionMilestoneId, spec.completionMilestoneId);
      assert.deepEqual(certRes.unlockedZones, spec.zones);

      if (!gameState.milestones.completed.includes(spec.completionMilestoneId)) {
        gameState.milestones.completed.push(spec.completionMilestoneId);
      }
      if (!gameState.milestones.unlocked.includes(spec.eraId)) {
        gameState.milestones.unlocked.push(spec.eraId);
      }
    }

    const progress = planner.getLadderProgress(gameState);
    assert.equal(progress.highestCertifiedEraId, 'era_7_space');
    assert.equal(progress.certifiedCount, 7);
    assert.equal(progress.totalTiers, 7);
    assert.equal(progress.allCertified, true);
    assert.equal(getCurrentEra(gameState).id, 'era_7_space');
  });

  test('13. Failure-as-curriculum records failed test diagnostics and blocks certification', () => {
    const planner = createVehicleEngineeringPlanner();
    const bikeSpec = getVehicleTierSpec('era_1_bikes');
    const gameState = {
      milestones: {
        ...defaultMilestoneState(),
        completed: [...bikeSpec.prerequisiteMilestones],
      },
    };

    const badRes = planner.assignMaterial('era_1_bikes', 'bike_frame', 'potassium_ash', gameState);
    assert.equal(badRes.accepted, true);
    assert.equal(badRes.certification.passed, false);
    assert.ok(badRes.certification.failedTests.length >= 1);

    const certAttempt = planner.certifyTier('era_1_bikes', gameState);
    assert.equal(certAttempt.certified, false);
    assert.equal(certAttempt.reason, 'uncertified_modules');
    assert.ok(certAttempt.failedModuleIds.includes('bike_frame'));
  });

  test('14. Save/load serialize & deserialize round-trip + out-of-order tamper protection', () => {
    const planner = createVehicleEngineeringPlanner();
    const bikeSpec = getVehicleTierSpec('era_1_bikes');
    const gameState = {
      milestones: {
        ...defaultMilestoneState(),
        completed: [...bikeSpec.prerequisiteMilestones, bikeSpec.completionMilestoneId],
        unlocked: ['era_1_bikes'],
      },
    };

    for (const mod of bikeSpec.modules) {
      const [matId] = listQualifyingMaterials(mod);
      planner.assignMaterial('era_1_bikes', mod.id, matId, gameState);
    }
    assert.equal(planner.certifyTier('era_1_bikes', gameState).certified, true);

    const saved = planner.serialize();
    const restored = createVehicleEngineeringPlanner(saved);
    assert.deepEqual(restored.serialize().certifiedEras, ['era_1_bikes']);
    assert.equal(restored.getTierUnlockStatus('era_3_ebikes', gameState).unlocked, true);
    assert.equal(restored.getTierUnlockStatus('era_4_motorcycles', gameState).unlocked, false);

    const tampered = {
      ...saved,
      certifiedEras: ['era_1_bikes', 'era_7_space'],
    };
    const sanitized = createVehicleEngineeringPlanner(tampered);
    assert.deepEqual(sanitized.serialize().certifiedEras, ['era_1_bikes']);
  });

  test('15. certifyTierMaterials & defensive unknown ID handling', () => {
    const boatSpec = getVehicleTierSpec('era_2_boats');
    const summary = certifyTierMaterials(boatSpec, {
      boat_hull: 'aluminum',
      boat_waterproof_seal: 'potassium_ash',
    });
    assert.equal(summary.allCertified, false);
    assert.equal(summary.certifiedCount, 1);
    assert.ok(summary.failedModuleIds.includes('boat_waterproof_seal'));
    assert.ok(summary.missingModuleIds.includes('boat_propulsion_shaft'));

    const planner = createVehicleEngineeringPlanner();
    assert.equal(planner.assignMaterial('era_99_hover', 'm1', 'steel').reason, 'unknown_tier');
    assert.equal(planner.assignMaterial('era_1_bikes', 'warp_core', 'steel').reason, 'unknown_module');
    const badMat = evaluateMaterialForModule('unobtainium', boatSpec.modules[0]);
    assert.equal(badMat.passed, false);
    assert.ok(badMat.failedTests.some((t) => t.testId === 'material_exists'));
  });

  test('16. Planner reuses canonical systemGraph.js for build order and validation across all 7 eras', () => {
    const planner = createVehicleEngineeringPlanner();
    for (const spec of VEHICLE_LADDER_SPECS) {
      const bg = planner.getTierBuildGraph(spec.eraId);
      assert.ok(bg, 'build graph must exist for ' + spec.eraId);
      assert.equal(bg.eraId, spec.eraId);
      assert.equal(bg.buildOrder.length, spec.modules.length);
      assert.ok(Array.isArray(bg.validation.errors));
    }
  });

  const qualifiedAssignments = () =>
    Object.fromEntries(
      VEHICLE_LADDER_SPECS.map((spec) => [
        spec.eraId,
        Object.fromEntries(spec.modules.map((mod) => [mod.id, listQualifyingMaterials(mod)[0]])),
      ])
    );
  const simulate = (assignments, eraId) =>
    createVehicleEngineeringPlanner({ assignments }).runTierSystemSimulation(eraId);

  test('17. Every era simulates the assigned modules, not a pre-installed reference vehicle', () => {
    for (const spec of VEHICLE_LADDER_SPECS) {
      const empty = simulate({}, spec.eraId).systemSimulation;
      assert.equal(empty.operational, false, spec.eraId + ' must not run with nothing fitted');
      assert.deepEqual(empty.installedModuleIds, []);
      assert.deepEqual(empty.missingModuleIds, spec.modules.map((m) => m.id));

      const full = simulate(qualifiedAssignments(), spec.eraId);
      assert.equal(full.systemSimulation.operational, true, spec.eraId);
      assert.equal(full.graphValid, true);
      assert.equal(full.systemSimulation.installedModuleIds.length, spec.modules.length);
    }
  });

  test('18. Changing an assigned material changes the simulated result in every era', () => {
    for (const spec of VEHICLE_LADDER_SPECS) {
      const moduleId = spec.modules[0].id;
      const before = simulate(qualifiedAssignments(), spec.eraId).systemSimulation;
      const changed = qualifiedAssignments();
      changed[spec.eraId][moduleId] = 'potassium_ash';
      const after = simulate(changed, spec.eraId).systemSimulation;

      assert.equal(after.operational, false, spec.eraId);
      assert.ok(after.failedModuleIds.includes(moduleId));
      assert.equal(after.modules[0].materialId, 'potassium_ash');
      assert.notDeepEqual(after.modules[0].margins, before.modules[0].margins);
    }
  });

  test('19. Swapping between two passing materials changes the simulated metrics', () => {
    const boat = getVehicleTierSpec('era_2_boats');
    const [first, second] = listQualifyingMaterials(boat.modules[0]);
    assert.ok(second, 'boat hull needs two qualifying materials for this check');
    const run = (materialId) => {
      const assignments = qualifiedAssignments();
      assignments.era_2_boats[boat.modules[0].id] = materialId;
      return simulate(assignments, 'era_2_boats').systemSimulation;
    };
    assert.equal(run(first).operational, true);
    assert.equal(run(second).operational, true);
    assert.notDeepEqual(run(first).modules[0], run(second).modules[0]);
    assert.notEqual(run(first).meanDensity, run(second).meanDensity);
  });

  test('20. Simulation has no vehicle- or tier-keyed adapters', () => {
    const src = fs.readFileSync(
      path.join(ROOT, 'src/renderer/game/systems/vehicles/vehicleEngineeringPlanner.js'),
      'utf8'
    );
    assert.equal(/ebikeSystem\.js'|batterySystem\.js'|simulationEngine\.js'/.test(src), false);
    assert.equal(/^\s*(bicycle|ebike|motorcycle|car|boat|plane|spacecraft)\s*:/m.test(src), false);
    assert.equal(/['"]era_\d_/.test(src), false);

    const shapes = VEHICLE_LADDER_SPECS.map((spec) => {
      const sim = simulate(qualifiedAssignments(), spec.eraId).systemSimulation;
      return sim.adapter + ':' + Object.keys(sim).join(',');
    });
    assert.equal(new Set(shapes).size, 1);
  });

  test('21. Biome comes from the getBiomeAt() primitive for the supplied site', async () => {
    const { getBiomeAt } = await import(
      pathToFileURL(path.join(ROOT, 'src/renderer/game/systems/ecology/speciesResolver.js')).href
    );
    const planner = createVehicleEngineeringPlanner();
    const dry = { elevation: 1000, moisture: 0.1 };
    const wet = { elevation: 1000, moisture: 0.8 };
    const biomeAt = (site) => planner.runTierSystemSimulation('era_2_boats', { site }).environment.biome;

    assert.equal(biomeAt(dry), getBiomeAt(dry.elevation, dry.moisture).id);
    assert.equal(biomeAt(wet), getBiomeAt(wet.elevation, wet.moisture).id);
    assert.notEqual(biomeAt(dry), biomeAt(wet));
    assert.equal(planner.runTierSystemSimulation('era_2_boats').environment.biome, null);
  });

  test('22. No module declares a terrain consultation it does not perform', () => {
    for (const decl of [SPECS_PRIMITIVES, CERT_PRIMITIVES, PLANNER_PRIMITIVES]) {
      assert.equal(decl.consultsEnvironmental.includes('terrain'), false, decl.system);
    }
    assert.equal(SPECS_PRIMITIVES.consultsEnvironmental.includes('biome'), false);
    assert.equal(CERT_PRIMITIVES.consultsEnvironmental.includes('biome'), false);
  });

  // A planner with the first `count` tiers certified through the public API.
  const certifiedPlanner = (count) => {
    const planner = createVehicleEngineeringPlanner();
    const gameState = {
      milestones: { ...defaultMilestoneState(), completed: Object.keys(MILESTONE_MAP) },
    };
    const assignments = qualifiedAssignments();
    for (const spec of VEHICLE_LADDER_SPECS.slice(0, count)) {
      for (const [moduleId, materialId] of Object.entries(assignments[spec.eraId])) {
        planner.assignMaterial(spec.eraId, moduleId, materialId, gameState);
      }
      assert.equal(planner.certifyTier(spec.eraId, gameState).certified, true, spec.eraId);
    }
    return { planner, gameState };
  };

  test('23. Fitting a failing material revokes that certification and every tier built on it', () => {
    const total = VEHICLE_LADDER_SPECS.length;
    for (let i = 0; i < total; i += 1) {
      const spec = VEHICLE_LADDER_SPECS[i];
      const { planner, gameState } = certifiedPlanner(total);
      const res = planner.assignMaterial(spec.eraId, spec.modules[0].id, 'potassium_ash', gameState);

      assert.equal(res.accepted, true, spec.eraId);
      assert.deepEqual(res.revokedEraIds, VEHICLE_ERA_ORDER.slice(i), spec.eraId);
      assert.deepEqual(planner.serialize().certifiedEras, VEHICLE_ERA_ORDER.slice(0, i), spec.eraId);
      assert.equal(planner.getTierSummary(spec.eraId, gameState).certified, false);
      const next = VEHICLE_LADDER_SPECS[i + 1];
      if (next) {
        assert.equal(planner.getTierUnlockStatus(next.eraId, gameState).unlocked, false, next.eraId);
      }
    }
  });

  test('24. Swapping to another passing material keeps the certification', () => {
    const { planner, gameState } = certifiedPlanner(3);
    const first = VEHICLE_LADDER_SPECS[0];
    const module = first.modules.find((m) => listQualifyingMaterials(m).length > 1);
    assert.ok(module, 'first tier needs a module with two qualifying materials');
    const res = planner.assignMaterial(first.eraId, module.id, listQualifyingMaterials(module)[1], gameState);

    assert.deepEqual(res.revokedEraIds, []);
    assert.deepEqual(planner.serialize().certifiedEras, VEHICLE_ERA_ORDER.slice(0, 3));
  });

  test('25. Loading a save re-derives certification from the saved materials', () => {
    const forged = createVehicleEngineeringPlanner({ certifiedEras: [...VEHICLE_ERA_ORDER] });
    assert.deepEqual(forged.serialize().certifiedEras, []);
    assert.equal(forged.getLadderProgress().allCertified, false);

    const assignments = qualifiedAssignments();
    const third = VEHICLE_LADDER_SPECS[2];
    assignments[third.eraId][third.modules[0].id] = 'potassium_ash';
    const stale = createVehicleEngineeringPlanner({
      certifiedEras: [...VEHICLE_ERA_ORDER],
      assignments,
    });
    assert.deepEqual(stale.serialize().certifiedEras, VEHICLE_ERA_ORDER.slice(0, 2));

    const honest = certifiedPlanner(VEHICLE_LADDER_SPECS.length).planner.serialize();
    assert.deepEqual(createVehicleEngineeringPlanner(honest).serialize(), honest);
  });

  // Buoyancy depends on the loaded mass and displaced volume of the whole boat,
  // so a material's own density must not decide whether it can be a hull.
  test('26. The boat hull is screened for strength and corrosion, not material density', () => {
    const hull = getVehicleTierSpec('era_2_boats').modules.find((m) => m.id === 'boat_hull');
    assert.deepEqual(
      hull.tests.map((t) => [t.propertyPath, t.min ?? null, t.max ?? null]),
      [
        ['structural.strength', 0.35, null],
        ['chemical.contaminationResistance', 0.7, null],
      ]
    );
    assert.equal(/buoyan/i.test(hull.label), false, 'no buoyancy claim without a displacement model');
    assert.deepEqual(
      evaluateMaterialForModule('steel', hull).failedTests.map((t) => t.testId),
      ['boat_hull_contam']
    );
    assert.deepEqual(listQualifyingMaterials(hull), ['aluminum', 'abs_plastic']);
  });

  // No material in materials.js represents an ablator or insulating tile, so
  // this module is a simplified hot structure and must not claim more.
  test('27. The spacecraft thermal module is an honest hot structure, not a re-entry shield', () => {
    const mod = getVehicleTierSpec('era_7_space').modules.find((m) => m.id === 'spacecraft_thermal');
    const claims = [mod.label, ...mod.tests.map((t) => t.label)].join(' | ');
    assert.match(mod.label, /simplified hot structure.*not a heat shield/i);
    assert.equal(/re-?entry|ablat|oxidation/i.test(claims), false, claims);
    assert.deepEqual(
      mod.tests.map((t) => [t.propertyPath, t.min ?? null, t.max ?? null]),
      [
        ['thermal.meltingPoint', 0.85, null],
        ['thermal.conductivity', null, 0.55],
        ['structural.strength', 0.8, null],
      ]
    );
    assert.equal(evaluateMaterialForModule('bio_carbon', mod).passed, false, 'charcoal burns in hot air');
    assert.deepEqual(listQualifyingMaterials(mod), ['steel']);
  });

  test('28. A certified predecessor still needs its completion milestone', () => {
    const assignments = qualifiedAssignments();
    for (let i = 0; i + 1 < VEHICLE_LADDER_SPECS.length; i += 1) {
      const spec = VEHICLE_LADDER_SPECS[i];
      const next = VEHICLE_LADDER_SPECS[i + 1];
      const { planner, gameState } = certifiedPlanner(i + 1);
      gameState.milestones.completed = Object.keys(MILESTONE_MAP).filter(
        (id) => id !== spec.completionMilestoneId
      );

      const status = planner.getTierUnlockStatus(next.eraId, gameState);
      assert.equal(status.unlocked, false, next.eraId);
      assert.equal(status.reason, 'previous_tier_milestone_missing', next.eraId);
      assert.deepEqual(status.missingMilestones, [spec.completionMilestoneId]);

      const [moduleId, materialId] = Object.entries(assignments[next.eraId])[0];
      assert.equal(planner.assignMaterial(next.eraId, moduleId, materialId, gameState).reason, 'tier_locked');
      assert.equal(planner.certifyTier(next.eraId, gameState).reason, 'tier_locked');
    }
  });

  test('29. Object prototype keys are unknown tiers, not a crash', () => {
    const planner = createVehicleEngineeringPlanner();
    for (const key of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
      assert.equal(resolveEraId(key), null, key);
      assert.equal(planner.getTierSummary(key), null, key);
      assert.equal(planner.certifyTier(key).reason, 'unknown_tier', key);
    }
  });

  test('30. No test claims that optical reflectivity stops radiation', () => {
    for (const spec of VEHICLE_LADDER_SPECS) {
      for (const mod of spec.modules) {
        for (const t of mod.tests.filter((x) => x.propertyPath === 'coating.reflectivity')) {
          assert.equal(/radiation|shield/i.test(t.label + ' ' + mod.label), false, mod.id);
        }
      }
    }
  });
}
