/** Everything the colony can evolve. Each one is a real ant trait. Data only: effects live in Colony.applyTraits. */

export type RankId = 'jaws' | 'stride' | 'queen' | 'dig' | 'antennae';
export type TraitId = 'tandem' | 'sun' | 'crop' | 'trunk' | 'bivouac' | 'team';

export interface Rank {
  id: RankId;
  name: string;
  species: string;
  fact: string;
  cost: number;
  growth: number;
  max: number;
  /** Describes the effect at a given rank. */
  effect(rank: number): string;
}

export interface Trait {
  id: TraitId;
  name: string;
  species: string;
  fact: string;
  cost: number;
  effect: string;
}

export const CARRY = (r: number) => 1 + 0.25 * r;
export const SPEED = (r: number) => 1 + 0.1 * r;
export const LAY = (r: number) => 1 + 0.25 * r;
export const DIG = (r: number) => 1 + 0.25 * r;
export const VALUE = (r: number) => 1 + 0.08 * r;
export const SMELL = (r: number) => 1 + 0.35 * r;

const times = (n: number) => `${n.toFixed(2).replace(/0$/, '')}×`;

export const RANKS: Rank[] = [
  {
    id: 'queen', name: 'Driver queen', species: 'Driver ant, Dorylus',
    fact: 'A driver ant queen can lay 3 to 4 million eggs in about 25 days.',
    cost: 6, growth: 2.3, max: 10, effect: (r) => `${times(LAY(r))} egg laying`,
  },
  {
    id: 'jaws', name: 'Zinc-edged jaws', species: 'Leafcutter ant, Atta',
    fact: 'Leafcutters harden their jaws with zinc, which keeps the cutting edge sharp.',
    cost: 12, growth: 2.5, max: 10, effect: (r) => `${times(CARRY(r))} food per load`,
  },
  {
    id: 'dig', name: 'Mega-nest diggers', species: 'Leafcutter ant, Atta sexdens',
    fact: 'One leafcutter nest can throw up a mound of around 40 tonnes of soil.',
    cost: 50, growth: 2.4, max: 10, effect: (r) => `${times(DIG(r))} soil per load`,
  },
  {
    id: 'stride', name: 'Silver stride', species: 'Saharan silver ant, Cataglyphis bombycina',
    fact: 'The fastest ant known. It covers about 108 body lengths every second.',
    cost: 900, growth: 2.3, max: 8, effect: (r) => `${times(SPEED(r))} walking speed`,
  },
  {
    id: 'antennae', name: 'High-definition antennae', species: 'Florida carpenter ant, Camponotus floridanus',
    fact: 'Ants have around 400 smell receptors, four to five times more than most insects.',
    cost: 200, growth: 2.4, max: 8, effect: (r) => `${times(SMELL(r))} smell range, ${times(VALUE(r))} food quality`,
  },
];

export const TRAITS: Trait[] = [
  {
    id: 'tandem', name: 'Tandem running', species: 'Rock ant, Temnothorax albipennis',
    fact: 'A leader walks a nestmate to food, waiting whenever it falls behind. Led ants got to food in 201 seconds instead of 310.',
    cost: 60, effect: 'Foragers lead nestmates to their find. Ants that know the way walk there 50% faster.',
  },
  {
    id: 'sun', name: 'Sunbathing', species: 'Red wood ant, Formica',
    fact: 'In spring, wood ants bask in crowds on their mound, which is built to soak up the sun.',
    cost: 500, effect: 'Brood is brought up to the warm mound. Eggs hatch twice as fast and the queen lays 50% more.',
  },
  {
    id: 'crop', name: 'Social stomach', species: 'Most ants, including Lasius',
    fact: 'Ants have a second stomach just for sharing. They carry food home in it and feed it to nestmates mouth to mouth.',
    cost: 1200, effect: 'Foragers fill up on the way: 50% more food per trip. Watch for swollen amber bellies.',
  },
  {
    id: 'trunk', name: 'Trunk trails', species: 'Leafcutter ant, Atta',
    fact: 'Leafcutters clear real roads. One colony clears about 2.7 km of trail a year.',
    cost: 5000, effect: 'Worn paths become roads. Ants move up to 40% faster on them.',
  },
  {
    id: 'bivouac', name: 'Living bivouac', species: 'Army ant, Eciton burchellii',
    fact: 'Army ants build their nest out of themselves: hundreds of thousands of workers linked claw to claw.',
    cost: 25000, effect: 'Ants hang in living curtains inside the nest. 40% more room.',
  },
  {
    id: 'team', name: 'Team haul', species: 'Longhorn crazy ant, Paratrechina longicornis',
    fact: 'Crazy ants carry huge loads together. The crowd supplies the muscle while one informed ant steers.',
    cost: 45000, effect: 'Six ants carry a giant chunk home, worth three loads each.',
  },
];
