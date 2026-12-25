import type { RankId, TraitId } from './abilities';
import type { Colony } from './colony';

export type Weather = 'clear' | 'cold' | 'heat' | 'rain' | 'flood';
export type Hat = 'crown' | 'letter' | 'hardhat' | 'shades' | 'chef' | 'helmet' | 'cap' | 'bandana' | 'scarf' | 'none';

export interface Person {
  name: string;
  job: string;
  color: string;
  hat: Hat;
}

export interface Beat {
  id: string;
  act: string;
  who: Person;
  title: string;
  memo: string;
  /** What must happen before this beat, shown to the player as the current goal. */
  goal: string;
  progress(c: Colony): [have: number, need: number];
  /** What the visitor offers. The story moves on once it is taken up. */
  offer?: { rank: RankId } | { trait: TraitId } | 'digging';
  /** Walks in from the edge of the map. Others arrive by memo. */
  walksIn?: boolean;
  /** Trouble that lasts until the offer is taken. */
  weather?: Weather;
  trouble?: string;
}

const queen: Person = { name: 'The Queen', job: 'Founder', color: '#7a2f1c', hat: 'crown' };
const ONE = 'Act one: The startup';
const TWO = 'Act two: Growing pains';
const THREE = 'Act three: The biscuit';

/** The story, in order. One beat at a time. */
export const BEATS: Beat[] = [
  {
    id: 'start', act: ONE, who: queen, title: 'Day one',
    memo: 'I flew here, snapped off my own wings and dug this hole myself. That was the easy part. We have one employee and no lunch. You are in charge of lunch.',
    goal: '', progress: () => [1, 1],
  },
  {
    id: 'aunt', act: ONE, who: { name: 'Aunt Dory', job: 'Driver ant queen, by post', color: '#3a1a14', hat: 'letter' }, title: 'A letter from family',
    memo: 'Darling, I hear you have ONE child. I had a hundred thousand before breakfast. Eat more and lay faster. Instructions enclosed.',
    goal: 'Bring home 4 food', progress: (c) => [c.earned, 4], offer: { rank: 'queen' },
  },
  {
    id: 'rooms', act: ONE, who: queen, title: 'We need a bigger hole',
    memo: 'Someone slept on my head last night. From today a few of you are on digging duty. Bring up enough soil and we can open another room.',
    goal: 'Raise a team of 4', progress: (c) => [c.world.count, 4], offer: 'digging',
  },
  {
    id: 'zinnia', act: ONE, who: { name: 'Zinnia', job: 'Leafcutter ant, cutting', color: '#a8542a', hat: 'none' }, title: 'Is that all you can carry?',
    memo: 'I watched one of yours carry a single crumb past me with real pride. Bless. I have metal in my jaws. Give me a desk and I will show them how to cut a proper load.',
    goal: 'Grow to 8 ants', progress: (c) => [c.world.count, 8], offer: { rank: 'jaws' }, walksIn: true,
  },
  {
    id: 'tandy', act: ONE, who: { name: 'Tandy', job: 'Rock ant, training', color: '#c98a3c', hat: 'cap' }, title: 'Your staff are lost',
    memo: 'I counted your people on the way in. Some of them were walking in circles, and one asked ME for directions. Nobody here gets shown the way. I teach that. One at a time, at walking pace.',
    goal: 'Grow to 14 ants', progress: (c) => [c.world.count, 14], offer: { trait: 'tandem' }, walksIn: true,
  },
  {
    id: 'sexton', act: ONE, who: { name: 'Sexton', job: 'Leafcutter ant, excavation', color: '#8a4a22', hat: 'hardhat' }, title: 'Three rooms is a hobby',
    memo: 'Cute nest. My last one had forty tonnes of soil on the roof. Your diggers are lifting with their feelings. I will teach them to lift with their heads.',
    goal: 'Dig 3 chambers', progress: (c) => [c.housing, 3], offer: { rank: 'dig' }, walksIn: true,
  },
  {
    id: 'flora', act: TWO, who: { name: 'Flora', job: 'Florida carpenter ant, quality control', color: '#c2602b', hat: 'scarf' }, title: 'I could smell you from the fence',
    memo: 'Your ants walked straight past a perfectly good berry. Twice. And the crumb you served me was stale. I can train their noses, and then we can discuss standards.',
    goal: 'Grow to 36 ants', progress: (c) => [c.world.count, 36], offer: { rank: 'antennae' }, walksIn: true,
  },
  {
    id: 'rufus', act: TWO, who: { name: 'Rufus', job: 'Red wood ant, wellness', color: '#b8361f', hat: 'shades' }, title: 'The cold snap',
    memo: 'Frost on the ground, and your eggs are down there in the dark like potatoes. Bring them up. Lay them on the mound. We are going to lie in the sun, and we are going to call it work.',
    goal: 'Grow to 60 ants', progress: (c) => [c.world.count, 60], offer: { trait: 'sun' }, walksIn: true,
    weather: 'cold', trouble: 'Cold snap: eggs hatch at half speed',
  },
  {
    id: 'laz', act: TWO, who: { name: 'Laz', job: 'Black garden ant, catering', color: '#3b3230', hat: 'chef' }, title: 'You have two stomachs. Use them',
    memo: 'All that way for one crumb in the teeth? You have a whole spare stomach for the team! Fill it, walk home, share it round. Mouth to mouth. Do not make that face, everybody does it.',
    goal: 'Bring home 2,000 food in total', progress: (c) => [c.earned, 2000], offer: { trait: 'crop' }, walksIn: true,
  },
  {
    id: 'dash', act: TWO, who: { name: 'Dash', job: 'Saharan silver ant, express delivery', color: '#aeb6c2', hat: 'shades' }, title: 'The heatwave',
    memo: 'You call this hot? Your lot are hiding under pebbles. Where I am from, lunch IS the hottest part of the day, because everything else has fainted. Long strides. Feet barely touch. Try to keep up.',
    goal: 'Grow to 100 ants', progress: (c) => [c.world.count, 100], offer: { rank: 'stride' }, walksIn: true,
    weather: 'heat', trouble: 'Heatwave: ants walk 20% slower',
  },
  {
    id: 'miles', act: TWO, who: { name: 'Miles', job: 'Leafcutter ant, roads', color: '#99602f', hat: 'hardhat' }, title: 'The rain took the roads',
    memo: 'One shower and every trail you had is soup. That is what you get for walking on dirt and hope. I build roads. Cleared, flattened, maintained. It rains, they stay.',
    goal: 'Grow to 165 ants', progress: (c) => [c.world.count, 165], offer: { trait: 'trunk' }, walksIn: true,
    weather: 'rain', trouble: 'Rain: scent washes away faster',
  },
  {
    id: 'burch', act: THREE, who: { name: 'Sergeant Burch', job: 'Army ant, accommodation', color: '#5b1f16', hat: 'helmet' }, title: 'The lower floors are gone',
    memo: 'Flooding below, I hear. Walls let you down. You know what never lets you down? Colleagues. Hook your claws into the ant above you and hold. Congratulations, you are now a bedroom.',
    goal: 'Dig 7 chambers', progress: (c) => [c.housing, 7], offer: { trait: 'bivouac' }, walksIn: true,
    weather: 'flood', trouble: 'Flooded rooms: 15% less space',
  },
  {
    id: 'lou', act: THREE, who: { name: 'Lou', job: 'Longhorn crazy ant, heavy goods', color: '#4a4350', hat: 'bandana' }, title: 'It fell from the House',
    memo: 'So I am walking over and a BISCUIT falls out of the sky. A whole one. Off a plate, from up at the House. No single ant can shift that. Six can. Everybody grab an edge, one ant shouts directions, nobody stops.',
    goal: 'Grow to 600 ants', progress: (c) => [c.world.count, 600], offer: { trait: 'team' }, walksIn: true,
  },
  {
    id: 'house', act: THREE, who: queen, title: 'Property of the House',
    memo: 'I have eaten my share of the biscuit and I have been thinking. That was one. From one plate. Somewhere up there is a place where biscuits simply sit in a tin. I want the tin. I want the House. Start planning.',
    goal: 'Carry the biscuit home', progress: (c) => [BISCUIT_CHUNKS - c.biscuitLeft, BISCUIT_CHUNKS],
  },
];

export const BISCUIT_CHUNKS = 80;
export const beatIndex = (id: string) => BEATS.findIndex((b) => b.id === id);
/** The beat that introduces something, or -1. */
export function introducedBy(id: RankId | TraitId | 'digging'): number {
  return BEATS.findIndex((b) => b.offer && (b.offer === id || (typeof b.offer === 'object' && Object.values(b.offer)[0] === id)));
}
