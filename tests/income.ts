import { expect } from 'vitest';
import type { Traits } from '../src/sim/world';
import { World } from '../src/sim/world';
import { CFG } from '../src/sim/config';

/** Food value brought home in three minutes, summed over many maps to drown out luck. */
function income(traits: Partial<Traits>, ants: number): number {
  let sum = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const w = new World(seed);
    Object.assign(w.traits, traits);
    w.setPopulation(ants);
    for (let i = 0; i < 180 / CFG.dt; i++) w.step();
    sum += w.takeFood();
  }
  return sum;
}

/** An ability must pay off in the real swarm, not just on its label. */
export function expectWorthIt(cases: Record<string, Partial<Traits>>, ants = 120): void {
  const base = income({}, ants);
  for (const [name, traits] of Object.entries(cases)) {
    const gain = income(traits, ants) / base;
    console.log(`${name}: ${gain.toFixed(2)}x`);
    expect(gain, name).toBeGreaterThan(1.05);
  }
}
