import { expect, it } from 'vitest';
import { CFG } from '../src/sim/config';
import { run } from './run';

it('lets a lone ant feed the nest on every map tried', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const w = run(seed, 1, 0);
    while (!w.delivered && w.time < 120) w.step();
    expect(w.delivered, `seed ${seed}`).toBeGreaterThan(0);
  }
});

it('organises: on average most ants are productive in the second minute', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const w = run(seed, 300, 60);
    let sum = 0;
    for (let s = 0; s < 60; s++) {
      for (let i = 0; i < 1 / CFG.dt; i++) w.step();
      sum += w.productive;
    }
    expect(sum / 60, `seed ${seed}`).toBeGreaterThan(0.5);
  }
});
