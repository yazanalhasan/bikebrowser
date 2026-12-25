/**
 * Canonical Vehicle Engineering Module Specs
 *
 * Zero duplicate tier schema: derives the sequential 7-tier vehicle ladder
 * directly from progression.js (ERAS / ERA_MAP), milestones.js (PHASE_NAMES /
 * getMilestonesByPhase / era reward targets), ebikeParts.js, and batteryParts.js.
 *
 * arc.md section 8.1 Primitive Declaration:
 * - Consults environmental primitives: none at runtime. It authors a per-era
 *   environmentProfile (operating medium, descriptive terrainConstraints, safety
 *   factor). Biome is not stored here; vehicleEngineeringPlanner resolves it with
 *   getBiomeAt(). No terrain primitive is consulted.
 * - Updates progression primitives: read-only composition over progression.js ERAS
 *   and milestones.js MILESTONE_MAP; zero parallel discovery sets (section 8.6).
 * - Knowledge State gate (section 8.5): does NOT consume knowledge-state queries.
 * - Cross-act scaling (section 8.2): zero act-specific carve-outs; every era in
 *   progression.js ERAS uses the identical module certification schema.
 */

import ERAS, { ERA_MAP } from './progression.js';
import MILESTONES, { PHASE_NAMES, getMilestonesByPhase } from './milestones.js';
import { EBIKE_PARTS } from './ebikeParts.js';
import { BATTERY_INFRASTRUCTURE } from './batteryParts.js';

export const PRIMITIVE_DECLARATION = Object.freeze({
  system: 'vehicleModuleSpecs',
  consultsEnvironmental: Object.freeze(['operating_medium']),
  updatesProgression: Object.freeze(['progression_eras_readonly', 'milestones_readonly']),
  consumesKnowledgeState: false,
  actSpecificCarveOuts: false,
  scalesAcrossActs:
    'Composes module certification specs directly over canonical progression.js ERAS and milestones.js Phases 1-7 without branching.',
});

export const VEHICLE_ERA_ORDER = Object.freeze(ERAS.map((era) => era.id));

const EBIKE_PART_IDS = new Set(EBIKE_PARTS.map((p) => p.id));
const BATTERY_PART_IDS = new Set(BATTERY_INFRASTRUCTURE.map((p) => p.id));

function findEraCompletionMilestone(eraId, phase) {
  const all = Object.values(MILESTONES);
  const direct = all.find(
    (ms) =>
      ms.phase === phase &&
      Array.isArray(ms.rewards) &&
      ms.rewards.some((r) => r.type === 'era' && r.target === eraId)
  );
  if (direct) return direct.id;
  const phaseList = getMilestonesByPhase(phase);
  return phaseList.length > 0 ? phaseList[phaseList.length - 1].id : null;
}

function findEraPrerequisiteMilestones(phase, completionMilestoneId) {
  const phaseList = getMilestonesByPhase(phase).filter((ms) => ms.id !== completionMilestoneId);
  // Keep core phase engineering/physics/chemistry milestones in canonical phase order
  const core = phaseList.filter(
    (ms) => !['ms_tool_collector', 'ms_first_mine', 'ms_copper_refiner', 'ms_material_scientist', 'ms_rare_discovery', 'ms_ecology_foundation', 'ms_chemistry_to_battery', 'ms_physics_to_flight'].includes(ms.id)
  );
  return Object.freeze((core.length >= 2 ? core : phaseList).map((ms) => ms.id));
}

function filterValidPartIds(ids) {
  return Object.freeze(ids.filter((id) => EBIKE_PART_IDS.has(id) || BATTERY_PART_IDS.has(id)));
}

export const VEHICLE_MODULE_SPECS = Object.freeze({
  era_1_bikes: Object.freeze({
    primaryVehicle: 'bicycle',
    environmentProfile: Object.freeze({
      medium: 'land_local',
      terrainConstraints: Object.freeze(['sand', 'packed_dirt', 'pavement']),
      safetyFactor: 1.2,
    }),
    modules: Object.freeze([
      Object.freeze({
        id: 'bike_frame',
        eraId: 'era_1_bikes',
        label: 'Primary Frame',
        role: 'structural',
        allowedCategories: Object.freeze(['metal', 'wood']),
        tests: Object.freeze([
          Object.freeze({ id: 'frame_strength', label: 'Tensile & Bending Strength', propertyPath: 'structural.strength', min: 0.5 }),
          Object.freeze({ id: 'frame_fatigue', label: 'Cyclic Fatigue Resistance', propertyPath: 'structural.fatigueResistance', min: 0.35 }),
        ]),
      }),
      Object.freeze({
        id: 'bike_tires',
        eraId: 'era_1_bikes',
        label: 'Tires & Surface Grip',
        role: 'traction',
        allowedCategories: Object.freeze(['polymer']),
        tests: Object.freeze([
          Object.freeze({ id: 'tire_fatigue', label: 'Flex Fatigue Resistance', propertyPath: 'structural.fatigueResistance', min: 0.7 }),
          Object.freeze({ id: 'tire_weather', label: 'Surface Contamination Resistance', propertyPath: 'chemical.contaminationResistance', min: 0.75 }),
        ]),
      }),
      Object.freeze({
        id: 'bike_drivetrain',
        eraId: 'era_1_bikes',
        label: 'Chain & Drivetrain',
        role: 'mechanical',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'drivetrain_strength', label: 'High-Torque Strength', propertyPath: 'structural.strength', min: 0.7 }),
          Object.freeze({ id: 'drivetrain_fatigue', label: 'Drive Cycle Fatigue Resistance', propertyPath: 'structural.fatigueResistance', min: 0.6 }),
        ]),
      }),
    ]),
  }),

  era_3_ebikes: Object.freeze({
    primaryVehicle: 'ebike',
    environmentProfile: Object.freeze({
      medium: 'land_regional',
      terrainConstraints: Object.freeze(['sand', 'gravel', 'trail_incline']),
      safetyFactor: 1.35,
    }),
    modules: Object.freeze([
      Object.freeze({
        id: 'ebike_frame',
        eraId: 'era_3_ebikes',
        label: 'Reinforced E-Bike Frame',
        role: 'structural',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'ebike_frame_strength', label: 'Reinforced Frame Strength', propertyPath: 'structural.strength', min: 0.55 }),
          Object.freeze({ id: 'ebike_frame_fatigue', label: 'Vibration Fatigue Resistance', propertyPath: 'structural.fatigueResistance', min: 0.45 }),
          Object.freeze({ id: 'ebike_frame_density', label: 'Practical Frame Density', propertyPath: 'physical.density', max: 0.85 }),
        ]),
      }),
      Object.freeze({
        id: 'ebike_battery_bus',
        eraId: 'era_3_ebikes',
        label: 'Battery Wiring & Power Bus',
        role: 'power',
        linkedPartIds: filterValidPartIds(['bms', 'battery_config']),
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'ebike_bus_econd', label: 'Electrical Conductivity', propertyPath: 'electrical.conductivity', min: 0.6 }),
          Object.freeze({ id: 'ebike_bus_strength', label: 'Wire Mechanical Integrity', propertyPath: 'structural.strength', min: 0.3 }),
          Object.freeze({ id: 'ebike_bus_stability', label: 'Chemical Stability', propertyPath: 'chemical.reactivity', max: 0.55 }),
        ]),
      }),
      Object.freeze({
        id: 'ebike_motor_housing',
        eraId: 'era_3_ebikes',
        label: 'Motor Housing & Heat Sink',
        role: 'thermal',
        linkedPartIds: filterValidPartIds(['motor', 'controller']),
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'motor_tcond', label: 'Thermal Dissipation', propertyPath: 'thermal.conductivity', min: 0.5 }),
          Object.freeze({ id: 'motor_strength', label: 'Casing Structural Strength', propertyPath: 'structural.strength', min: 0.5 }),
          Object.freeze({ id: 'motor_contam', label: 'Dust & Moisture Resistance', propertyPath: 'chemical.contaminationResistance', min: 0.55 }),
        ]),
      }),
      Object.freeze({
        id: 'ebike_insulation',
        eraId: 'era_3_ebikes',
        label: 'Electrical Insulation & Battery Casing Seal',
        role: 'insulation',
        linkedPartIds: filterValidPartIds(['battery_casing']),
        allowedCategories: Object.freeze(['polymer', 'resin', 'coating']),
        tests: Object.freeze([
          Object.freeze({ id: 'insul_econd', label: 'Electrical Isolation', propertyPath: 'electrical.conductivity', max: 0.05 }),
          Object.freeze({ id: 'insul_contam', label: 'Moisture Barrier Resistance', propertyPath: 'chemical.contaminationResistance', min: 0.75 }),
        ]),
      }),
    ]),
  }),

  era_4_motorcycles: Object.freeze({
    primaryVehicle: 'motorcycle',
    environmentProfile: Object.freeze({
      medium: 'land_highway',
      terrainConstraints: Object.freeze(['asphalt', 'rock', 'desert_heat']),
      safetyFactor: 1.5,
    }),
    modules: Object.freeze([
      Object.freeze({
        id: 'moto_chassis',
        eraId: 'era_4_motorcycles',
        label: 'High-Load Chassis',
        role: 'structural',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'moto_chassis_strength', label: 'High-Speed Structural Strength', propertyPath: 'structural.strength', min: 0.8 }),
          Object.freeze({ id: 'moto_chassis_fatigue', label: 'Road Vibration Fatigue Resistance', propertyPath: 'structural.fatigueResistance', min: 0.65 }),
        ]),
      }),
      Object.freeze({
        id: 'moto_engine_block',
        eraId: 'era_4_motorcycles',
        label: 'Engine Block & Thermal Core',
        role: 'thermal',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'moto_engine_melt', label: 'Combustion Heat Tolerance', propertyPath: 'thermal.meltingPoint', min: 0.4 }),
          Object.freeze({ id: 'moto_engine_tcond', label: 'Heat Transfer Rate', propertyPath: 'thermal.conductivity', min: 0.5 }),
          Object.freeze({ id: 'moto_engine_strength', label: 'Cylinder Wall Strength', propertyPath: 'structural.strength', min: 0.55 }),
        ]),
      }),
      Object.freeze({
        id: 'moto_ignition_harness',
        eraId: 'era_4_motorcycles',
        label: 'Ignition & Electrical Harness',
        role: 'power',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'moto_harness_econd', label: 'High Electrical Conductivity', propertyPath: 'electrical.conductivity', min: 0.85 }),
          Object.freeze({ id: 'moto_harness_strength', label: 'Harness Mechanical Strength', propertyPath: 'structural.strength', min: 0.3 }),
          Object.freeze({ id: 'moto_harness_reactivity', label: 'Corrosion Stability', propertyPath: 'chemical.reactivity', max: 0.55 }),
        ]),
      }),
      Object.freeze({
        id: 'moto_tires',
        eraId: 'era_4_motorcycles',
        label: 'High-Fatigue Road Tires',
        role: 'traction',
        allowedCategories: Object.freeze(['polymer']),
        tests: Object.freeze([
          Object.freeze({ id: 'moto_tire_fatigue', label: 'High-RPM Flex Resistance', propertyPath: 'structural.fatigueResistance', min: 0.75 }),
          Object.freeze({ id: 'moto_tire_contam', label: 'Road Chemical Resistance', propertyPath: 'chemical.contaminationResistance', min: 0.8 }),
          Object.freeze({ id: 'moto_tire_melt', label: 'Friction Heat Margin', propertyPath: 'thermal.meltingPoint', min: 0.08 }),
        ]),
      }),
    ]),
  }),

  era_5_cars: Object.freeze({
    primaryVehicle: 'car',
    environmentProfile: Object.freeze({
      medium: 'land_continental',
      terrainConstraints: Object.freeze(['highway', 'mountain_pass', 'all_weather']),
      safetyFactor: 1.65,
    }),
    modules: Object.freeze([
      Object.freeze({
        id: 'car_chassis',
        eraId: 'era_5_cars',
        label: 'Safety Frame & Roll Structure',
        role: 'structural',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'car_chassis_strength', label: 'Crash Cage Strength', propertyPath: 'structural.strength', min: 0.8 }),
          Object.freeze({ id: 'car_chassis_fatigue', label: 'Long-Haul Fatigue Resistance', propertyPath: 'structural.fatigueResistance', min: 0.65 }),
          Object.freeze({ id: 'car_chassis_melt', label: 'Thermal Margin', propertyPath: 'thermal.meltingPoint', min: 0.7 }),
        ]),
      }),
      Object.freeze({
        id: 'car_suspension',
        eraId: 'era_5_cars',
        label: 'Suspension & Damping Mounts',
        role: 'mechanical',
        allowedCategories: Object.freeze(['metal', 'polymer']),
        tests: Object.freeze([
          Object.freeze({ id: 'car_susp_fatigue', label: 'Repeated Shock Fatigue Resistance', propertyPath: 'structural.fatigueResistance', min: 0.7 }),
          Object.freeze({ id: 'car_susp_contam', label: 'Undercarriage Weather Resistance', propertyPath: 'chemical.contaminationResistance', min: 0.6 }),
        ]),
      }),
      Object.freeze({
        id: 'car_body_shell',
        eraId: 'era_5_cars',
        label: 'Lightweight Aerodynamic Shell',
        role: 'aerodynamics',
        allowedCategories: Object.freeze(['metal', 'polymer']),
        tests: Object.freeze([
          Object.freeze({ id: 'car_shell_density', label: 'Low Panel Density', propertyPath: 'physical.density', max: 0.4 }),
          Object.freeze({ id: 'car_shell_strength', label: 'Panel Stiffness', propertyPath: 'structural.strength', min: 0.35 }),
          Object.freeze({ id: 'car_shell_contam', label: 'Exterior Weather Resistance', propertyPath: 'chemical.contaminationResistance', min: 0.75 }),
        ]),
      }),
      Object.freeze({
        id: 'car_electrical_bus',
        eraId: 'era_5_cars',
        label: 'Vehicle Electrical System',
        role: 'power',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'car_bus_econd', label: 'Primary Bus Conductivity', propertyPath: 'electrical.conductivity', min: 0.85 }),
          Object.freeze({ id: 'car_bus_melt', label: 'Under-Hood Thermal Margin', propertyPath: 'thermal.meltingPoint', min: 0.6 }),
          Object.freeze({ id: 'car_bus_reactivity', label: 'Chemical Stability', propertyPath: 'chemical.reactivity', max: 0.55 }),
        ]),
      }),
    ]),
  }),

  era_2_boats: Object.freeze({
    primaryVehicle: 'boat',
    environmentProfile: Object.freeze({
      medium: 'marine',
      terrainConstraints: Object.freeze(['freshwater', 'saltwater', 'wave_load']),
      safetyFactor: 1.8,
    }),
    modules: Object.freeze([
      Object.freeze({
        id: 'boat_hull',
        eraId: 'era_2_boats',
        // Flotation depends on the whole boat's loaded mass and displaced volume
        // (arc.md: steel ships float). It is not modeled here, so no material
        // density test claims to decide it.
        label: 'Corrosion-Resistant Hull',
        role: 'structural',
        allowedCategories: Object.freeze(['metal', 'polymer', 'wood']),
        tests: Object.freeze([
          Object.freeze({ id: 'boat_hull_strength', label: 'Wave Impact Strength', propertyPath: 'structural.strength', min: 0.35 }),
          Object.freeze({ id: 'boat_hull_contam', label: 'Marine Corrosion Resistance', propertyPath: 'chemical.contaminationResistance', min: 0.7 }),
        ]),
      }),
      Object.freeze({
        id: 'boat_waterproof_seal',
        eraId: 'era_2_boats',
        label: 'Marine Waterproofing & Hull Seal',
        role: 'sealing',
        allowedCategories: Object.freeze(['polymer', 'resin', 'coating']),
        tests: Object.freeze([
          Object.freeze({ id: 'boat_seal_contam', label: 'Hydrophobic Barrier Resistance', propertyPath: 'chemical.contaminationResistance', min: 0.85 }),
          Object.freeze({ id: 'boat_seal_reactivity', label: 'Marine Chemical Stability', propertyPath: 'chemical.reactivity', max: 0.6 }),
        ]),
      }),
      Object.freeze({
        id: 'boat_propulsion_shaft',
        eraId: 'era_2_boats',
        label: 'Marine Drive Shaft & Propeller',
        role: 'propulsion',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'boat_shaft_strength', label: 'Torsional Drive Strength', propertyPath: 'structural.strength', min: 0.55 }),
          Object.freeze({ id: 'boat_shaft_contam', label: 'Water Corrosion Resistance', propertyPath: 'chemical.contaminationResistance', min: 0.6 }),
          Object.freeze({ id: 'boat_shaft_fatigue', label: 'Continuous Rotation Fatigue', propertyPath: 'structural.fatigueResistance', min: 0.45 }),
        ]),
      }),
      Object.freeze({
        id: 'boat_navigation_wiring',
        eraId: 'era_2_boats',
        label: 'Marine Navigation & Power Conduit',
        role: 'navigation',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'boat_nav_econd', label: 'Signal & Power Conductivity', propertyPath: 'electrical.conductivity', min: 0.6 }),
          Object.freeze({ id: 'boat_nav_strength', label: 'Conduit Mechanical Strength', propertyPath: 'structural.strength', min: 0.3 }),
          Object.freeze({ id: 'boat_nav_reactivity', label: 'Salt-Air Stability', propertyPath: 'chemical.reactivity', max: 0.55 }),
        ]),
      }),
    ]),
  }),

  era_6_planes: Object.freeze({
    primaryVehicle: 'plane',
    environmentProfile: Object.freeze({
      medium: 'atmosphere',
      terrainConstraints: Object.freeze(['turbulence', 'altitude_cold', 'runway_impact']),
      safetyFactor: 2.0,
    }),
    modules: Object.freeze([
      Object.freeze({
        id: 'plane_airframe',
        eraId: 'era_6_planes',
        label: 'Lightweight Airframe & Wing Spars',
        role: 'structural',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'plane_frame_strength', label: 'Aerodynamic Load Strength', propertyPath: 'structural.strength', min: 0.5 }),
          Object.freeze({ id: 'plane_frame_density', label: 'Flight-Weight Density Limit', propertyPath: 'physical.density', max: 0.4 }),
          Object.freeze({ id: 'plane_frame_fatigue', label: 'Wing Flex Fatigue Resistance', propertyPath: 'structural.fatigueResistance', min: 0.45 }),
          Object.freeze({ id: 'plane_frame_contam', label: 'High-Altitude Corrosion Resistance', propertyPath: 'chemical.contaminationResistance', min: 0.75 }),
        ]),
      }),
      Object.freeze({
        id: 'plane_landing_gear',
        eraId: 'era_6_planes',
        label: 'High-Impact Landing Gear',
        role: 'mechanical',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'plane_gear_strength', label: 'Touchdown Shock Strength', propertyPath: 'structural.strength', min: 0.8 }),
          Object.freeze({ id: 'plane_gear_fatigue', label: 'Repeated Landing Fatigue', propertyPath: 'structural.fatigueResistance', min: 0.65 }),
        ]),
      }),
      Object.freeze({
        id: 'plane_avionics_bus',
        eraId: 'era_6_planes',
        label: 'Avionics & Flight Control Wiring',
        role: 'navigation',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'plane_avionics_econd', label: 'Avionics Signal Conductivity', propertyPath: 'electrical.conductivity', min: 0.85 }),
          Object.freeze({ id: 'plane_avionics_strength', label: 'Harness Structural Integrity', propertyPath: 'structural.strength', min: 0.3 }),
          Object.freeze({ id: 'plane_avionics_melt', label: 'Thermal Safety Margin', propertyPath: 'thermal.meltingPoint', min: 0.6 }),
          Object.freeze({ id: 'plane_avionics_reactivity', label: 'Chemical Stability', propertyPath: 'chemical.reactivity', max: 0.55 }),
        ]),
      }),
      Object.freeze({
        id: 'plane_cabin_seal',
        eraId: 'era_6_planes',
        label: 'Pressurized Cabin & Weather Seal',
        role: 'life_support',
        allowedCategories: Object.freeze(['polymer', 'coating']),
        tests: Object.freeze([
          Object.freeze({ id: 'plane_seal_contam', label: 'Pressure & Moisture Seal Integrity', propertyPath: 'chemical.contaminationResistance', min: 0.8 }),
          Object.freeze({ id: 'plane_seal_fatigue', label: 'Pressurization Cycle Fatigue', propertyPath: 'structural.fatigueResistance', min: 0.4 }),
          Object.freeze({ id: 'plane_seal_reactivity', label: 'Low Cabin Outgassing Reactivity', propertyPath: 'chemical.reactivity', max: 0.25 }),
        ]),
      }),
    ]),
  }),

  era_7_space: Object.freeze({
    primaryVehicle: 'spacecraft',
    environmentProfile: Object.freeze({
      medium: 'vacuum_and_reentry',
      terrainConstraints: Object.freeze(['launch_g_load', 'vacuum', 'reentry_thermal']),
      safetyFactor: 2.5,
    }),
    modules: Object.freeze([
      Object.freeze({
        id: 'spacecraft_hull',
        eraId: 'era_7_space',
        label: 'Pressure Hull & Primary Structure',
        role: 'structural',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'sc_hull_strength', label: 'Launch Load Structural Strength', propertyPath: 'structural.strength', min: 0.8 }),
          Object.freeze({ id: 'sc_hull_fatigue', label: 'Acoustic & Launch Fatigue Resistance', propertyPath: 'structural.fatigueResistance', min: 0.65 }),
          Object.freeze({ id: 'sc_hull_melt', label: 'High-Temperature Hull Margin', propertyPath: 'thermal.meltingPoint', min: 0.8 }),
        ]),
      }),
      Object.freeze({
        id: 'spacecraft_power',
        eraId: 'era_7_space',
        label: 'Orbital Power Bus & Conductors',
        role: 'power',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'sc_power_econd', label: 'High-Efficiency Electrical Conductivity', propertyPath: 'electrical.conductivity', min: 0.85 }),
          Object.freeze({ id: 'sc_power_tcond', label: 'Conductor Thermal Dissipation', propertyPath: 'thermal.conductivity', min: 0.85 }),
          Object.freeze({ id: 'sc_power_strength', label: 'Bus Mechanical Integrity', propertyPath: 'structural.strength', min: 0.3 }),
          Object.freeze({ id: 'sc_power_melt', label: 'High-Load Thermal Margin', propertyPath: 'thermal.meltingPoint', min: 0.6 }),
          Object.freeze({ id: 'sc_power_reactivity', label: 'Chemical Stability', propertyPath: 'chemical.reactivity', max: 0.55 }),
        ]),
      }),
      Object.freeze({
        id: 'spacecraft_thermal',
        eraId: 'era_7_space',
        // Not a heat shield: a real one relies on ablation or insulating tiles,
        // and materials.js has neither. This screens only the structure behind
        // one and certifies nothing about surviving re-entry.
        label: 'Simplified Hot Structure (not a heat shield)',
        role: 'thermal',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'sc_thermal_melt', label: 'High Melting Point', propertyPath: 'thermal.meltingPoint', min: 0.85 }),
          Object.freeze({ id: 'sc_thermal_tcond', label: 'Limited Heat Conduction', propertyPath: 'thermal.conductivity', max: 0.55 }),
          Object.freeze({ id: 'sc_thermal_strength', label: 'Hot Structure Strength', propertyPath: 'structural.strength', min: 0.8 }),
        ]),
      }),
      Object.freeze({
        id: 'spacecraft_propulsion',
        eraId: 'era_7_space',
        label: 'Rocket Propulsion Chamber & Nozzle',
        role: 'propulsion',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'sc_prop_strength', label: 'Chamber Pressure Strength', propertyPath: 'structural.strength', min: 0.8 }),
          Object.freeze({ id: 'sc_prop_melt', label: 'Exhaust Thermal Tolerance', propertyPath: 'thermal.meltingPoint', min: 0.8 }),
          Object.freeze({ id: 'sc_prop_contam', label: 'Propellant Corrosion Resistance', propertyPath: 'chemical.contaminationResistance', min: 0.55 }),
        ]),
      }),
      Object.freeze({
        id: 'spacecraft_life_support',
        eraId: 'era_7_space',
        label: 'Life Support Seals & Contamination Barrier',
        role: 'life_support',
        allowedCategories: Object.freeze(['polymer', 'coating']),
        tests: Object.freeze([
          Object.freeze({ id: 'sc_life_contam', label: 'Hermetic Contamination Resistance', propertyPath: 'chemical.contaminationResistance', min: 0.8 }),
          Object.freeze({ id: 'sc_life_fatigue', label: 'Seal Cycle Fatigue Resistance', propertyPath: 'structural.fatigueResistance', min: 0.4 }),
          Object.freeze({ id: 'sc_life_reactivity', label: 'Zero-Toxic Outgassing Stability', propertyPath: 'chemical.reactivity', max: 0.25 }),
        ]),
      }),
      Object.freeze({
        id: 'spacecraft_navigation',
        eraId: 'era_7_space',
        label: 'Guidance & Sensor Shielding',
        role: 'navigation',
        allowedCategories: Object.freeze(['metal']),
        tests: Object.freeze([
          Object.freeze({ id: 'sc_nav_econd', label: 'Sensor Signal Conductivity', propertyPath: 'electrical.conductivity', min: 0.6 }),
          Object.freeze({ id: 'sc_nav_refl', label: 'Radiation & Optical Reflectivity', propertyPath: 'coating.reflectivity', min: 0.8 }),
          Object.freeze({ id: 'sc_nav_strength', label: 'Mount Structural Strength', propertyPath: 'structural.strength', min: 0.3 }),
          Object.freeze({ id: 'sc_nav_reactivity', label: 'Chemical Stability', propertyPath: 'chemical.reactivity', max: 0.55 }),
        ]),
      }),
    ]),
  }),
});

const VEHICLE_ALIAS_TO_ERA = Object.freeze({
  bike: 'era_1_bikes',
  bicycle: 'era_1_bikes',
  ebike: 'era_3_ebikes',
  motorcycle: 'era_4_motorcycles',
  car: 'era_5_cars',
  boat: 'era_2_boats',
  plane: 'era_6_planes',
  spacecraft: 'era_7_space',
});

export function resolveEraId(eraOrVehicleId) {
  if (typeof eraOrVehicleId !== 'string') return null;
  if (Object.hasOwn(ERA_MAP, eraOrVehicleId)) return eraOrVehicleId;
  return Object.hasOwn(VEHICLE_ALIAS_TO_ERA, eraOrVehicleId) ? VEHICLE_ALIAS_TO_ERA[eraOrVehicleId] : null;
}

export const VEHICLE_LADDER_SPECS = Object.freeze(
  ERAS.map((era, idx) => {
    const moduleBundle = VEHICLE_MODULE_SPECS[era.id];
    const completionMilestoneId = findEraCompletionMilestone(era.id, era.phase);
    const prerequisiteMilestones = findEraPrerequisiteMilestones(era.phase, completionMilestoneId);
    return Object.freeze({
      eraId: era.id,
      tierNumber: idx + 1,
      phase: era.phase,
      phaseName: PHASE_NAMES[era.phase] || era.title,
      title: era.title,
      icon: era.icon,
      primaryVehicle: moduleBundle.primaryVehicle,
      vehicles: era.vehicles,
      zones: era.zones,
      skills: era.skills,
      prerequisiteEraId: idx > 0 ? ERAS[idx - 1].id : null,
      prerequisiteMilestones,
      completionMilestoneId,
      environmentProfile: moduleBundle.environmentProfile,
      modules: moduleBundle.modules,
    });
  })
);

const TIER_SPEC_MAP = Object.freeze(
  Object.fromEntries(VEHICLE_LADDER_SPECS.map((spec) => [spec.eraId, spec]))
);

export function getVehicleTierSpec(eraOrVehicleId) {
  const eraId = resolveEraId(eraOrVehicleId);
  return eraId ? TIER_SPEC_MAP[eraId] || null : null;
}

export function getPreviousEraId(eraOrVehicleId) {
  const eraId = resolveEraId(eraOrVehicleId);
  const idx = VEHICLE_ERA_ORDER.indexOf(eraId);
  return idx > 0 ? VEHICLE_ERA_ORDER[idx - 1] : null;
}

export function getNextEraId(eraOrVehicleId) {
  const eraId = resolveEraId(eraOrVehicleId);
  const idx = VEHICLE_ERA_ORDER.indexOf(eraId);
  return idx >= 0 && idx < VEHICLE_ERA_ORDER.length - 1 ? VEHICLE_ERA_ORDER[idx + 1] : null;
}

export function getVehicleModuleSpec(eraOrVehicleId, moduleId) {
  const spec = getVehicleTierSpec(eraOrVehicleId);
  if (!spec) return null;
  return spec.modules.find((m) => m.id === moduleId) || null;
}
