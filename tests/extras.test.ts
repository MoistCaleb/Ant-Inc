import { expect, it } from 'vitest';
import { Colony } from '../src/sim/colony';
import { CFG } from '../src/sim/config';
import { GOLD, JOB } from '../src/sim/extras';

const run = (c: Colony, seconds: number, done = () => false) => {
  for (let k = 0; k < seconds / CFG.dt && !done(); k++) c.step();
};
const small = () => {
  const c = Colony.load({ v: 4, seed: 7, ants: 60, food: 500, housing: 8, chapter: 3, offered: false, played: 900, traits: [], ranks: { stride: 1 }, foodRate: 4, steady: 4 })!;
  c.extras.watched = true;
  return c;
};

it('leaves a colony nobody is watching alone', () => {
  const c = small();
  c.extras.watched = false;
  run(c, 200);
  expect(c.extras.news).toHaveLength(0);
});

it('sends a golden ant past, which pays out if caught and costs nothing if missed', () => {
  const c = small();
  run(c, 60, () => c.extras.flight !== undefined);
  expect(c.extras.flight).toBeDefined();
  const { food } = c;
  expect(c.extras.catch()).toBe(true);
  expect(c.food - food).toBeGreaterThan(100);
  expect(c.extras.catch()).toBe(false);
  expect(c.extras.streak).toBe(1);
  run(c, 200, () => c.extras.flight !== undefined);
  run(c, GOLD.flight + 1);
  expect(c.extras.streak).toBe(0);
  expect(c.extras.flight).toBeUndefined();
});

it('makes everybody run for a while in a rush, then lets them walk', () => {
  const c = small();
  const usual = c.world.traits.speed;
  c.extras.rush = 5;
  c.refresh();
  expect(c.world.traits.speed).toBeCloseTo(usual * GOLD.pace);
  run(c, 6);
  expect(c.world.traits.speed).toBeCloseTo(usual);
});

it('pays for a side job and keeps the star through a save', () => {
  const c = small();
  c.extras.start('sheets');
  expect(c.extras.sheets).toHaveLength(JOB.sheets);
  const { food } = c;
  while (c.extras.sheets.length) c.extras.pick(0);
  c.step();
  expect(c.extras.job).toBeUndefined();
  expect(c.food).toBeGreaterThan(food + 100);
  expect(c.extras.boost).toBeCloseTo(JOB.star);
  expect(Colony.load(c.save(0))!.extras.stars).toBe(1);
  // Too late is only too late.
  c.extras.start('promote');
  run(c, 61);
  expect(c.extras.job).toBeUndefined();
  expect(c.extras.stars).toBe(1);
});

it('lays on lunch and babies', () => {
  const c = small();
  const eggs = c.eggs.length;
  c.boom(6);
  expect(c.eggs.length).toBeGreaterThan(eggs);
  const piles = c.world.sources.length;
  c.cater(5);
  expect(c.world.sources.length).toBeGreaterThan(piles);
});
