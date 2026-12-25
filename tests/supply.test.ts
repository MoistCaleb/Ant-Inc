import { expect, it } from 'vitest';
import { Colony, LADDER } from '../src/sim/colony';
import { beatIndex } from '../src/sim/story';
import { DOCKS, LOAD, SUPPLY, UNWANTED, WANTED } from '../src/sim/supply';

const base = (over: object = {}) =>
  Colony.load({
    v: 4, seed: 5, region: 'space', dividend: 5e10, before: 2e14, ants: 300, food: 1e14, soil: 1e4, earned: 4e14, housing: 13, diggers: 0.1, soldiers: 0.15, chapter: beatIndex('termites'), offered: false, biscuit: 0, foodRate: 8e10,
    ranks: { soldier: 8 }, traits: ['mob', 'counting'], city: Array.from({ length: 26 }, (_, k) => (k < 9 ? 3 : 0)), ...over,
  })!;
const copy = (c: Colony, over: object = {}) => Colony.load({ ...JSON.parse(JSON.stringify(c.save(0))), ...over })!;

it('makes something in every place, that somebody else wants', () => {
  for (const at of LADDER.slice(0, -1)) {
    expect(SUPPLY[at].wants).not.toContain(at);
    expect(SUPPLY[at].wants).toHaveLength(2);
    expect(LADDER.some((k) => SUPPLY[k].wants.includes(at)), at).toBe(true);
  }
});

it('sends everything to head office until told otherwise', () => {
  const c = base();
  expect(c.supply).toBeCloseTo(9 * LOAD);
  expect(c.suppliersOf('space')).toHaveLength(9);
});

it('is worth more by way of somebody who wants it, and less by way of somebody who does not', () => {
  const c = base();
  // Yard soil is worth having in the pantry.
  expect(c.send('yard', 'pantry')).toBe(true);
  expect(c.supply).toBeCloseTo((8 + WANTED) * LOAD);
  expect(c.send('yard', 'kitchen')).toBe(true);
  expect(c.supply).toBeCloseTo((8 + UNWANTED) * LOAD);
  // And again at every stop.
  c.send('yard', 'pantry');
  c.send('pantry', 'kitchen');
  c.send('kitchen', 'street');
  expect(c.supply).toBeCloseTo((6 + ((1 * WANTED + 1) * WANTED + 1) * WANTED) * LOAD);
  c.send('kitchen', 'space');
  c.send('pantry', 'space');
  c.send('yard', 'space');
  expect(c.supply).toBeCloseTo(9 * LOAD);
});

it('cannot go in circles, or through a full door, or to itself', () => {
  const c = base();
  expect(c.send('yard', 'yard')).toBe(false);
  expect(c.send('space', 'yard')).toBe(false);
  c.send('yard', 'pantry');
  c.send('pantry', 'kitchen');
  expect(c.barred('kitchen', 'yard')).toBe('circle');
  expect(c.send('kitchen', 'yard')).toBe(false);
  expect(c.send('country', 'pantry')).toBe(true);
  expect(c.suppliersOf('pantry')).toHaveLength(DOCKS);
  expect(c.barred('moon', 'pantry')).toBe('full');
  // Already in there, so it may stay.
  expect(c.barred('yard', 'pantry')).toBeUndefined();
});

it('stops at a place in trouble, with everything behind it', () => {
  const c = base();
  c.send('yard', 'pantry');
  c.send('pantry', 'kitchen');
  const whole = c.supply;
  const paid = c.paid;
  c.bother('kitchen');
  expect(c.supply).toBeCloseTo(6 * LOAD);
  expect(c.supplyWith()).toBeCloseTo(whole);
  expect(c.paid).toBeLessThan(paid * 0.9);
});

it('changes income at once, survives a reload, and shrugs off nonsense', () => {
  const c = base();
  const rate = c.foodRate;
  const paid = c.paid;
  c.send('yard', 'pantry');
  expect(c.foodRate - rate).toBeCloseTo(c.paid - paid, -2);
  c.send('pantry', 'kitchen');
  const d = copy(c);
  expect(d.routes).toEqual({ yard: 'pantry', pantry: 'kitchen' });
  expect(d.supply).toBeCloseTo(c.supply);
  const bad = copy(c, { routes: { yard: 'pantry', pantry: 'yard', kitchen: 'nowhere', moon: 'moon', space: 'yard', city: 7 } });
  expect(bad.routes).toEqual({ yard: 'pantry' });
  expect(copy(c, { routes: 'x' }).routes).toEqual({});
  // The same from out in one of them.
  c.visit('yard');
  expect(c.supply).toBeCloseTo(d.supply);
  expect(copy(c).routes).toEqual(d.routes);
});

it('starts with the third place, when there is something to arrange', () => {
  expect(base({ region: 'kitchen', city: undefined, chapter: beatIndex('paw') }).supply).toBe(0);
  expect(base({ region: 'pantry', city: undefined, chapter: beatIndex('larder') }).supply).toBeCloseTo(2 * LOAD);
});
