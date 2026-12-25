import { expect, it } from 'vitest';
import { CFG } from '../src/sim/config';
import { State, World } from '../src/sim/world';

it('keeps ants on the map and out of rocks', () => {
  const w = new World(11);
  Object.assign(w.traits, { team: true, speed: 2, trunk: true, diggers: 0.2 });
  w.setPopulation(800);
  for (let s = 0; s < 60 / CFG.dt; s++) {
    w.step();
    if (s % 30) continue;
    for (let i = 0; i < w.count; i++) {
      expect(Math.abs(w.x[i]) < w.half && Math.abs(w.y[i]) < w.half).toBe(true);
      for (const k of w.rocks) expect(Math.hypot(w.x[i] - k.x, w.y[i] - k.y)).toBeGreaterThan(k.r);
    }
  }
});

it('lets no ant get stuck away from home', () => {
  const w = new World(5);
  Object.assign(w.traits, { team: true, diggers: 0.2 });
  w.setPopulation(400);
  const away = new Float32Array(w.count);
  let worst = 0;
  for (let s = 0; s < 300 / CFG.dt; s++) {
    w.step();
    for (let i = 0; i < w.count; i++) {
      away[i] = w.state[i] === State.Inside ? 0 : away[i] + CFG.dt;
      worst = Math.max(worst, away[i]);
    }
  }
  expect(worst).toBeLessThan(120);
});
