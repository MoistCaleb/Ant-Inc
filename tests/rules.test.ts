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

it('never creates or loses food', () => {
  const w = new World(3);
  w.setPopulation(150);
  const start = new Map(w.sources.map((s) => [s.id, s]));
  for (let i = 0; i < 90 / CFG.dt; i++) {
    w.step();
    for (const s of w.sources) start.set(s.id, s);
  }
  let taken = 0;
  for (const s of start.values()) taken += s.initial - s.amount;
  let carried = 0;
  for (let i = 0; i < w.count; i++) if (w.state[i] === State.CarryHome) carried++;
  expect(taken).toBe(w.delivered + carried);
});

it('changes headcount in both directions', () => {
  const w = run(2, 500, 10);
  w.setPopulation(20);
  w.step();
  expect(w.count).toBe(20);
  w.setPopulation(99999);
  expect(w.count).toBe(CFG.maxAnts);
});
