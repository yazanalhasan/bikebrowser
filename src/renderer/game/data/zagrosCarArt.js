/** #477 picture slots only. Index by the sum of the four installed bits. */
export const DESERT_CAR_UPGRADES = Object.freeze({
  cooling_system: 1,
  sand_tires: 2,
  water_tank: 4,
  roof_rack: 8,
});

export const DESERT_CAR_FRAMES = Object.freeze([
  'desert_car', 'desert_car_cooling_system', 'desert_car_sand_tires', 'desert_car_03',
  'desert_car_water_tank', 'desert_car_05', 'desert_car_06', 'desert_car_07',
  'desert_car_roof_rack', 'desert_car_09', 'desert_car_10', 'desert_car_11',
  'desert_car_12', 'desert_car_13', 'desert_car_14', 'desert_car_full',
]);

export const DESERT_CAR_ICONS = Object.freeze({
  cooling_system: 'desert_cooling_system',
  sand_tires: 'desert_sand_tires',
  water_tank: 'desert_water_tank',
  roof_rack: 'desert_roof_rack',
});

export const TEMPERATURE_GAUGES = Object.freeze({
  dial: 'temperature_gauge',
  cold: 'temperature_gauge_cold',
  optimal: 'temperature_gauge_optimal',
  hot: 'temperature_gauge_hot',
});

export const DESERT_CAR_ROADS = Object.freeze([
  'salt_desert', 'steep_road', 'gravel_road', 'mountain_pass',
]);
