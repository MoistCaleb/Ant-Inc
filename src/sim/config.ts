/** Tunable simulation values. One unit is one worker ant's body length. */
export const CFG = {
  /** Most ants walking about at once. A nest with room for more has every one of them stand for a few. */
  maxAnts: 5000,
  maxFloors: 35,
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

export type RegionId = 'yard' | 'kitchen' | 'pantry' | 'street' | 'city' | 'country' | 'earth' | 'campus' | 'moon' | 'space';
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
  // From here on everybody on screen is a squad of a hundred. Lunch is behind glass doors.
  city: { name: 'city', north: -292, south: 60, west: -296, east: 296, larder: [] },
  // Head office is in the exact middle, where nobody looks. Everybody on screen is now a whole colony.
  country: { name: 'country', north: -200, south: 200, west: -304, east: 304, larder: [] },
  // The whole thing. Head office stays where it was, and the map moves.
  earth: { name: 'Earth', north: -134, south: 286, west: -308, east: 308, larder: [] },
  // The same Earth, carpeted.
  campus: { name: 'office', north: -292, south: 60, west: -296, east: 296, larder: [] },
  // It is made of what everybody hoped.
  space: { name: 'Space', north: -238, south: 238, west: -304, east: 304, larder: [] },
  moon: { name: 'Moon', north: -238, south: 238, west: -304, east: 304, larder: [] },
};
/** Blocks 80 apart, with a park in the middle for head office. */
export const CITY = {
  columns: [-240, -160, -80, 0, 80, 160, 240] as const,
  rows: [0, -80, -160, -240] as const,
  hall: { x: 0, y: -240 },
  /** Streets run half way between the blocks. */
  avenues: [-280, -200, -120, -40, 40, 120, 200, 280] as const,
  streets: [40, -40, -120, -200, -280] as const,
  /** Half a block, pavement included, and half a street. */
  block: 29,
  lane: 11,
  /** What walkers bump into. */
  radius: 21,
  /** How many staff one ant on screen stands for. */
  squad: 100,
  /** Seconds we can hang on to an address with a response team at the door. */
  holdOut: 60,
};
/** A country, seen from far enough up that a city is something you walk round. */
export const COUNTRY = {
  capital: { x: 248, y: 18 },
  /** What walkers bump into, and how far out the ring road runs. */
  radius: 12,
  ring: 19,
  /** How many staff one ant on screen stands for. */
  squad: 100000,
  /** Food a second for each vote, and what it costs to buy lunch for one. */
  tax: 15000,
  lunch: 1200000,
  /** How convincing one of ours is. */
  pitch: 4,
  /** What taking a city by force does to our name, and what being asked in does. */
  outrage: 0.07,
  goodwill: 0.05,
  /** Seconds until a city taken by force pays in full. */
  sulk: 420,
  /** Votes needed to win. */
  win: 270,
};
/** The world, from far enough up that a country is a dot. */
export const EARTH = {
  radius: 10,
  /** How many staff one ant on screen stands for, by whole continents. Full house, that is every ant alive: 20 quadrillion. */
  squads: [1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 4e12, 4e12] as const,
  /** Food a second for every twenty million people. */
  tax: 75000,
  /** Everybody is smaller on a map this big, so everywhere is further. */
  pace: 0.72,
  /** Walking pace on water, how far a landing party will go, and how far with a ship to hide in. */
  wade: 0.55,
  range: 125,
  farRange: 180,
  /** Seconds from one summer to the next. */
  year: 400,
};
/** One floor, laid out like the City: 26 departments, and a launch pad where City Hall would be. */
export const CAMPUS = {
  /** How many of us each suit speaks for. Five thousand of them make 20 quadrillion. */
  squad: 4e12,
  /** What a department's door can take, and how much more for each step farther out. */
  door: 500000,
  farther: 6500,
  /** Food a second from a middling department. */
  rent: 55000000,
  /** Seconds of everybody's work in one rocket. */
  rocket: 1500,
  /** Seconds a meeting lasts, and how big the table is. */
  meeting: 75,
  table: 5.5,
};
/** The Moon: craters all the way round head office, half of them in the dark. */
export const MOON = {
  radius: 12,
  /** How many of us each suit speaks for. Most of them came up after the first rocket. */
  squad: 1e13,
  /** How far out the first crater is, how much farther each one is, and how much wider than tall the map is. */
  near: 62,
  step: 6.6,
  wide: 1.3,
  /** What a crust can take, and how much more for each step farther out. */
  door: 2200000,
  farther: 26000,
  /** Food a second from a middling crater. */
  rent: 400000000,
  /** How far staff can go on one breath, and with a bubble. */
  range: 112,
  farRange: 160,
  /** Seconds from one sunrise to the next, and how far apart two sunrises are on the ground. */
  day: 360,
  wave: 900,
  /** Seconds between passes of the station, and how long a capsule falls. */
  gap: 105,
  fall: 7,
  /** What a capsule of staff takes off a crust, and seconds of profit in one of lunch. */
  drop: 0.3,
  lunch: 45,
  /** Lengths of launch rail. */
  rails: 8,
};
/** The planets, and everything round them, folded up small. */
export const SPACE = {
  radius: 12,
  /** How many of us each suit speaks for. */
  squad: 1e16,
  near: 62,
  step: 6.2,
  wide: 1.3,
  /** What it takes to land on a world, and how much more for each step farther out. */
  door: 6500000,
  farther: 85000,
  /** Food a second from a middling world. Planets pay double. */
  rent: 2500000000,
  /** How far a crate can be thrown, and how far a queen can fly. */
  range: 112,
  farRange: 160,
  /** Faster landings for each shipyard, and for each world with a queen of its own. */
  yard: 0.12,
  crew: 0.04,
  /** How far a fort looks after its neighbours. */
  cover: 95,
  /** Seconds between comets, how long one takes to cross, and how many seconds of profit are in it. */
  comet: 80,
  pass: 22,
  catch: 40,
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
