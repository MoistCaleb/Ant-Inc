/** Tunable simulation values. One unit is one worker ant's body length. */
export const CFG = {
  maxAnts: 5000,
  worldSize: 240,
  dt: 1 / 30,

  nestRadius: 2,
  nestClearance: 16,

  speed: 7,
  turnRate: 7,
  wobble: 0.55,
  /** Searching ants meander less, so they cover ground instead of circling. */
  searchWobble: 0.22,
  /** Seconds an ant searches before heading home to try again. */
  patience: 40,
  /** Share of trips that ignore trails and explore. */
  scoutChance: 0.12,
  pickupTime: 0.45,
  restMin: 0.4,
  restMax: 1.6,

  sensorDistance: 2.6,
  sensorAngle: 0.6,
  scentThreshold: 0.03,
  scentPerSecond: 1.9,
  scentHalfLife: 14,
  scentSpread: 0.06,
  /** Scent is decayed every N steps to save work. */
  scentEvery: 3,

  sources: 9,
  sourceMinDistance: 32,
  sourceMaxDistance: 102,
  sourceRespawn: 4,
  rocks: 13,
} as const;
