import { expect, it } from 'vitest';
import { Colony } from '../src/sim/colony';
import { REGIONS } from '../src/sim/config';
import { ROAD, road } from '../src/sim/road';
import { BEATS, beatIndex } from '../src/sim/story';

const at = (region: string, chapter: number) => Colony.load({ v: 4, seed: 3, region, ants: 50, chapter })!;

it('passes through every place there is, by the right door', () => {
  expect(ROAD.slice(0, -1).map((s) => s.at).sort()).toEqual(Object.keys(REGIONS).sort());
  // The doors come in the same order as the places.
  const doors = ROAD.flatMap((s) => s.door ?? []);
  expect(doors).toHaveLength(9);
  const order = doors.map((d) => BEATS.findIndex((b) => b.offer === d));
  expect(order[0]).toBeGreaterThan(0);
  expect(order).toEqual([...order].sort((a, b) => a - b));
});

it('names where we are and what comes next, and keeps the rest quiet', () => {
  const r = road(at('campus', beatIndex('upright') + 3));
  expect(r.map((s) => s.state)).toEqual([...Array(7).fill('done'), 'here', 'next', 'far', 'far']);
  expect(r[8].name).toBe('The Moon');
  expect([r[7].have, r[7].need]).toEqual([2, beatIndex('launch') - beatIndex('upright')]);
});

it('starts in the yard and ends with the offers', () => {
  const first = road(at('yard', 1));
  expect(first[0].state).toBe('here');
  expect(first[1].state).toBe('next');
  const last = road(at('space', BEATS.length));
  expect(last.at(-1)!.state).toBe('here');
  expect(last.filter((s) => s.state === 'done')).toHaveLength(ROAD.length - 1);
});
