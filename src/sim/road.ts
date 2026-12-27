import type { Colony } from './colony';
import type { RegionId } from './config';
import { BEATS, type Door } from './story';

/** A place on the way: which acts it covers, the door that leads into it, what is said once it is ours, and what is let slip before. */
export interface Stop {
  at: RegionId | 'offers';
  name: string;
  acts: string;
  door?: Door;
  done: string;
  hint: string;
}
export const ROAD: Stop[] = [
  { at: 'yard', name: 'The yard', acts: 'Acts 1 to 5', done: 'One ant, one hole, no lunch. Look at us now.', hint: '' },
  { at: 'kitchen', name: 'The kitchen', acts: 'Act 6', door: 'move', done: 'Ours, including the fridge. Mostly the fridge.', hint: 'Somewhere indoors. It hums.' },
  { at: 'pantry', name: 'The pantry', acts: 'Act 7', door: 'enter', done: 'Where some of us got a great deal bigger.', hint: 'Behind a small door. It smells of vanilla.' },
  { at: 'street', name: 'The Street', acts: 'Act 8', door: 'outside', done: 'Where lunch learned to run.', hint: 'Lunch will have legs.' },
  { at: 'city', name: 'The City', acts: 'Act 9', door: 'commute', done: 'It pays rent now. All of it.', hint: 'We will stop counting ants and start counting squads.' },
  { at: 'country', name: 'Antmerica', acts: 'Act 10', door: 'nationwide', done: 'A landslide. We carried the voters in ourselves.', hint: 'There will be an election. We have a lot of voters.' },
  { at: 'earth', name: 'The Earth', acts: 'Act 11', door: 'worldwide', done: 'Signed for, wet parts included.', hint: 'All of it. Even the wet parts.' },
  { at: 'campus', name: 'The office', acts: 'Act 12', door: 'upright', done: 'Everybody stood up, put on a suit and built a rocket.', hint: 'Everybody gets a suit. Nobody asked for one.' },
  { at: 'moon', name: 'The Moon', acts: 'Act 13', door: 'launch', done: 'It was cheese. We have the paperwork.', hint: 'It is made of what you think it is made of.' },
  { at: 'space', name: 'The planets', acts: 'Act 14', door: 'depart', done: 'All of them, and what goes round them.', hint: 'There are 26 of these, and none of them keep still.' },
  { at: 'offers', name: 'The offers', acts: 'Act 15', done: 'Somebody bigger always turns up.', hint: 'Somebody very big is going to read our accounts.' },
];

/** The first beat in a place: the one after its door. */
const first = (s?: Stop) => (s?.door ? BEATS.findIndex((b) => b.offer === s.door) + 1 : undefined);

export type Leg = Stop & { state: 'done' | 'here' | 'next' | 'far'; have: number; need: number };

/** Where the company has got to. Only the place after this one has its name on it. */
export function road(c: Colony): Leg[] {
  const here = c.chapter >= BEATS.length ? ROAD.length - 1 : ROAD.findIndex((s) => s.at === c.office);
  const from = first(ROAD[here]) ?? 0;
  const to = first(ROAD[here + 1]) ?? BEATS.length;
  return ROAD.map((s, k) => ({
    ...s,
    state: k < here ? 'done' : k === here ? 'here' : k === here + 1 ? 'next' : 'far',
    have: k === here && s.at !== 'offers' ? Math.max(0, Math.min(to - from, c.chapter - from)) : 0,
    need: k === here && s.at !== 'offers' ? to - from : 0,
  }));
}
