import { expect, it } from 'vitest';
import { CFG } from '../src/sim/config';
import { State, World } from '../src/sim/world';
import { run } from './run';

it('replays identically from the same seed', () => {
  const a = run(7, 200, 60);
  const b = run(7, 200, 60);
  expect(a.delivered).toBe(b.delivered);
  expect(a.x).toEqual(b.x);
  expect(a.scent).toEqual(b.scent);
});

it('never creates or loses food, with every ability on', () => {
  const w = new World(3);
  Object.assign(w.traits, { carry: 2.5, team: true, tandem: true, trunk: true, diggers: 0.2 });
  w.setPopulation(250);
  const seen = new Map(w.sources.map((s) => [s.id, s]));
  let hauls = 0;
  for (let i = 0; i < 120 / CFG.dt; i++) {
    w.step();
    for (const s of w.sources) seen.set(s.id, s);
    hauls = Math.max(hauls, w.hauls.length);
  }
  let taken = 0;
  for (const s of seen.values()) taken += s.initial - s.amount;
  let carried = 0;
  for (let i = 0; i < w.count; i++) if (w.state[i] === State.CarryHome) carried += w.load[i];
  for (const g of w.hauls) carried += g.load;
  expect(hauls).toBeGreaterThan(0);
  // Piles are counted in loads, and a load is 2.5 food here.
  expect(Math.abs(taken * 2.5 - w.delivered - carried)).toBeLessThan(0.01);
});

it('changes headcount in both directions', () => {
  const w = run(2, 500, 10);
  w.setPopulation(20);
  w.step();
  expect(w.count).toBe(20);
  w.setPopulation(99999);
  expect(w.count).toBe(CFG.maxAnts);
});
