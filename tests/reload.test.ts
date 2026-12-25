import { expect, it } from 'vitest';
import { Colony } from '../src/sim/colony';
import { CFG } from '../src/sim/config';
import { State, World } from '../src/sim/world';

const steps = (w: World, seconds: number) => {
  for (let i = 0; i < seconds / CFG.dt; i++) w.step();
};
const reload = (c: Colony) => Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;

it('keeps trails and everyone on them through a reload', () => {
  const c = new Colony(6, 200);
  steps(c.world, 60);
  const before = c.world.delivered;
  const d = reload(c);
  expect(d.save(0)).toEqual(c.save(0));
  const cold = reload(c);
  // The same colony without its trails, as saves used to be.
  const old = Colony.load({ ...JSON.parse(JSON.stringify(c.save(0))), crew: undefined })!;
  steps(c.world, 25);
  steps(cold.world, 25);
  steps(old.world, 25);
  const stayed = c.world.delivered - before;
  console.log(`25 s of food: stayed ${stayed}, reloaded ${cold.world.delivered}, without trails ${old.world.delivered}`);
  expect(cold.world.delivered).toBeGreaterThan(stayed * 0.85);
  expect(old.world.delivered).toBeLessThan(stayed * 0.7);
});

it('shrugs off damaged trails', () => {
  const c = new Colony(6, 20);
  steps(c.world, 10);
  const save = JSON.parse(JSON.stringify(c.save(0)));
  for (const crew of [5, { ants: '%%%', scent: '.zz', wear: '*' }, { ants: 'AAAA', scent: '.___***', wear: 7 }, { ants: btoa('\xff'.repeat(320)) }]) {
    const d = Colony.load({ ...save, crew })!;
    steps(d.world, 2);
    expect(d.world.x.slice(0, 20).every(Number.isFinite)).toBe(true);
  }
});

it('lets returning ants lead others once they learn tandem running', () => {
  const w = new World(3);
  w.traits.tandem = true;
  w.setPopulation(100);
  let led = 0;
  for (let i = 0; i < 40 / CFG.dt; i++) {
    const had = w.remembers.slice(0, 100);
    w.step();
    for (let k = 0; k < 100; k++) if (!had[k] && w.remembers[k] && w.state[k] === State.Search) led++;
  }
  expect(led).toBeGreaterThan(5);
});
