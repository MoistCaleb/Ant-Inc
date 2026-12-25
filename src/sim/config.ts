/** Tunable simulation values. One unit is one worker ant's body length. */
export const CFG = {
  maxAnts: 5000,
  worldSize: 640,
  /** Size of one square of the explored map. */
  mapCell: 8,
  /** How much is known on day one, and how far an ordinary ant and a surveyor see. */
  firstView: 64,
  antView: 9,
  surveyView: 17,
  /** Ants cannot walk through the wall of the House. */
  wallY: -282,
  patio: { x: 150, from: -272, to: -188 },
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

  /**
   * All the food there will ever be, apart from bugs: how many piles, how far out, and how many loads each holds.
   * Nothing grows back, so a growing colony has to go farther or fight.
   */
  larder: [
    { piles: 8, from: 28, to: 64, least: 130, most: 320 },
    { piles: 13, from: 62, to: 108, least: 700, most: 1600 },
    { piles: 18, from: 108, to: 180, least: 2500, most: 5500 },
    { piles: 26, from: 180, to: 310, least: 6000, most: 14000 },
  ],
  /** What the House drops on its own doorstep. */
  patioPiles: 5,
  /** Chance that a forager with nothing in mind heads for a marked pile. */
  leadChance: 0.4,
  rocks: 13,
  farRocks: 55,
} as const;
