import { CFG } from '../src/sim/config';
import { World } from '../src/sim/world';

export function run(seed: number, ants: number, seconds: number): World {
  const w = new World(seed);
  w.setPopulation(ants);
  for (let i = 0; i < seconds / CFG.dt; i++) w.step();
  return w;
}
