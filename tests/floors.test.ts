import { expect, it } from 'vitest';
import { Colony } from '../src/sim/colony';
import { CFG } from '../src/sim/config';
import { beatIndex } from '../src/sim/story';

const full = (over: object = {}) => {
  const c = Colony.load({
    v: 4, seed: 3, region: 'kitchen', ants: CFG.maxAnts, food: 1e8, soil: 1e8, earned: 1e8, housing: 13, diggers: 0.2, soldiers: 0.1, chapter: beatIndex('posy'), offered: false, biscuit: 0,
    ranks: { queen: 10, jaws: 10, dig: 10, stride: 10, antennae: 10, soldier: 10 }, traits: ['sun', 'crop', 'bivouac'], ...over,
  })!;
  c.world.reveal(0, 0, 100);
  return c;
};
const run = (c: Colony, seconds: number) => {
  for (let k = 0; k < seconds * 30; k++) c.step();
};

it('keeps growing past the ants that fit on the map', () => {
  const c = full();
  expect(c.capacity).toBeGreaterThan(CFG.maxAnts);
  expect(c.digChamber()).toBe(true);
  expect(c.digChamber()).toBe(true);
  run(c, 40);
  expect(c.staff).toBeGreaterThan(CFG.maxAnts * 1.3);
  expect(c.staff).toBeLessThanOrEqual(c.capacity);
  expect(c.world.count).toBeLessThanOrEqual(CFG.maxAnts);
  expect(c.world.traits.crowd).toBeGreaterThan(1.1);
  const d = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
  expect(d.staff).toBe(c.staff);
  expect(d.world.traits.crowd).toBeCloseTo(c.world.traits.crowd);
});

it('hires nobody new during a hiring freeze, and never more than there is room for', () => {
  const c = full();
  c.laying = false;
  run(c, 5);
  expect(c.crowd).toBe(1);
  c.laying = true;
  run(c, 90);
  expect(c.crowd).toBeCloseTo(c.capacity / CFG.maxAnts, 2);
});

it('makes every floor dearer than the last, down to the bottom', () => {
  const c = full({ soil: 1e15 });
  let last = 0;
  while (!c.housingMaxed) {
    expect(c.housingCost).toBeGreaterThan(last);
    last = c.housingCost;
    expect(c.digChamber()).toBe(true);
  }
  expect(c.housing).toBe(CFG.maxFloors);
  expect(c.digChamber()).toBe(false);
});

it('calls off any raid still being packed when the rival nest falls', () => {
  const c = Colony.load({ v: 4, seed: 3, ants: 900, food: 1e5, housing: 10, chapter: beatIndex('boomer'), biscuit: 0, war: { health: 5, kills: 700, raids: 3 } })!;
  const war = c.war!;
  for (let k = 0; k < 60 * 30 && !war.toSend; k++) c.step();
  expect(war.underway).toBe(true);
  expect(war.toSend).toBeGreaterThan(0);
  war.hitNest(5);
  for (let k = 0; k < 200 && !war.taken; k++) {
    c.step();
    war.hitNest(5);
  }
  expect(war.taken).toBe(true);
  expect([war.underway, war.march, war.toSend]).toEqual([false, false, 0]);
});
