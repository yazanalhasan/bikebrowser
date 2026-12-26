import type { ProjectItem } from '../types/project';

export type CompatibilityRuleResult = {
  type: 'error' | 'warning';
  message: string;
};

type CompatibilityRule = {
  name: string;
  pair: 'battery-controller' | 'motor-controller';
  check: (a?: ProjectItem, b?: ProjectItem) => CompatibilityRuleResult | null;
};

function missingSpec(value: unknown): boolean {
  return value == null || value === '';
}

export const compatibilityRules: CompatibilityRule[] = [
  {
    name: 'Voltage Match',
    pair: 'battery-controller',
    check: (battery, controller) => {
      if (!battery && !controller) return null;
      if (!battery || !controller) {
        return {
          type: 'error',
          message: 'Voltage cannot be checked because the battery or the controller is missing.',
        };
      }
      if (missingSpec(battery.specs?.voltage) || missingSpec(controller.specs?.voltage)) {
        return {
          type: 'error',
          message: 'Voltage cannot be checked because a voltage number is missing. Missing data does not pass.',
        };
      }

      return battery.specs.voltage === controller.specs.voltage
        ? null
        : {
            type: 'error',
            message: `Voltage mismatch: Battery (${battery.specs.voltage}V) vs Controller (${controller.specs.voltage}V)`,
          };
    },
  },
  {
    name: 'Controller Current Limit',
    pair: 'battery-controller',
    check: (battery, controller) => {
      if (!battery && !controller) return null;
      if (!battery || !controller) {
        return {
          type: 'error',
          message: 'Battery current cannot be checked because the battery or the controller is missing.',
        };
      }
      if (missingSpec(battery.specs?.maxCurrent) || missingSpec(controller.specs?.maxCurrent)) {
        return {
          type: 'error',
          message: 'Battery current cannot be checked because a current number is missing. Missing data does not pass.',
        };
      }

      return battery.specs.maxCurrent >= controller.specs.maxCurrent
        ? null
        : {
            type: 'error',
            message: 'Battery current too low for controller',
          };
    },
  },
  {
    name: 'Motor Power Compatibility',
    pair: 'motor-controller',
    check: (motor, controller) => {
      if (!motor && !controller) return null;
      if (!motor || !controller) {
        return {
          type: 'warning',
          message: 'Motor power cannot be checked because the motor or the controller is missing.',
        };
      }
      if (missingSpec(motor.specs?.power) || missingSpec(controller.specs?.power)) {
        return {
          type: 'warning',
          message: 'Motor power cannot be checked because a power number is missing. Missing data does not pass.',
        };
      }

      return controller.specs.power >= motor.specs.power
        ? null
        : {
            type: 'warning',
            message: 'Controller underpowered for motor',
          };
    },
  },
];

export default compatibilityRules;
