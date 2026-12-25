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

  sensorDistance: 1.9,
  sensorAngle: 0.5,
  /** Ants keep this far to the right of a trail's centre, forming two loose lanes. */
  laneOffset: 0.45,
  /** How far the ground's lie bends the walk home, in radians. */
  bend: 0.8,
  /** Chance per step that two ants meeting head-on stop to touch antennae. */
  greetChance: 0.05,
  scentThreshold: 0.03,
  /** Scent cells per unit. Finer cells make narrower trails. */
  scentRes: 2,
  scentPerSecond: 2.4,
  scentHalfLife: 14,
  scentSpread: 0.03,
  /** Scent is decayed every N steps to save work. */
  scentEvery: 6,

  /** Pace to food an ant already knows, with Tandem running. In the lab, led ants took 201 s instead of 310 s. */
  taughtBonus: 1.5,

  digSeconds: 5,
  /** Extra speed on a fully worn path, with Trunk trails. */
  roadBonus: 0.4,

  teamSize: 6,
  /** Each member's share, in normal loads. */
  teamBonus: 3,
  teamSpeed: 0.65,
  teamWait: 10,

  sources: 9,
  sourceMinDistance: 32,
  sourceMaxDistance: 102,
  sourceRespawn: 4,
  rocks: 13,
} as const;
