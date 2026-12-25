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

  /** What the House drops on its own doorstep. */
  patioPiles: 5,
  /** Chance that a forager with nothing in mind heads for a marked pile. */
  leadChance: 0.4,
  rocks: 13,
  farRocks: 55,
} as const;

export type RegionId = 'yard' | 'kitchen' | 'pantry' | 'street';
interface Ring {
  piles: number;
  from: number;
  to: number;
  least: number;
  most: number;
}
export interface Region {
  /** What the ground is called, as in "12% of the yard". */
  name: string;
  /** Where walking stops. The nest is always at (0, 0), and north is negative. */
  north: number;
  south: number;
  west: number;
  east: number;
  /**
   * All the food there will ever be, apart from bugs: how many piles, how far out, and how many loads each holds.
   * Nothing grows back, so a growing colony has to go farther or fight.
   */
  larder: Ring[];
}
export const REGIONS: Record<RegionId, Region> = {
  yard: {
    name: 'yard', north: -282, south: 320, west: -320, east: 320,
    larder: [
      { piles: 8, from: 28, to: 64, least: 130, most: 320 },
      { piles: 13, from: 62, to: 108, least: 700, most: 1600 },
      { piles: 18, from: 108, to: 180, least: 2500, most: 5500 },
      { piles: 26, from: 180, to: 310, least: 6000, most: 14000 },
    ],
  },
  // The hole is a chipped tile just inside the back door.
  kitchen: {
    name: 'kitchen', north: -296, south: 66, west: -300, east: 300,
    larder: [
      { piles: 6, from: 30, to: 66, least: 1500, most: 3000 },
      { piles: 12, from: 66, to: 150, least: 5000, most: 10000 },
      { piles: 22, from: 150, to: 270, least: 11000, most: 22000 },
      { piles: 12, from: 270, to: 400, least: 20000, most: 36000 },
    ],
  },
  // Small, dark and very well stocked.
  pantry: {
    name: 'pantry', north: -236, south: 62, west: -200, east: 200,
    larder: [
      { piles: 6, from: 32, to: 70, least: 5000, most: 9000 },
      { piles: 14, from: 70, to: 150, least: 14000, most: 26000 },
      { piles: 18, from: 150, to: 290, least: 30000, most: 60000 },
    ],
  },
  // Nothing lies about here. Lunch has legs.
  street: { name: 'street', north: -226, south: 96, west: -300, east: 300, larder: [] },
};
/** Where things are on the Street. The road runs east to west, with a pavement on either side. */
export const STREET = {
  road: [-134, -90] as const,
  middle: -112,
  lanes: [-123, -101] as const,
  /** Middle of each pavement. */
  walks: [-148, -76] as const,
  /** Front doors. Whoever gets through one is safe, for now. */
  doors: [[-225, -221], [-75, -221], [75, -221], [225, -221], [-215, 91], [215, 91]] as const,
};
/** Where the tub that changes everything has been knocked over. */
export const TUB = { x: -112, y: -146, r: 19 };
