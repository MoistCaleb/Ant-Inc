/** Measures what traits are worth in the real swarm. Usage: vite-node scripts/abilities.ts <ants> <seeds> <first seed> */
import { CFG } from '../src/sim/config';
import { World, type Traits } from '../src/sim/world';

const [ants, seeds, first] = [40, 12, 1].map((d, i) => Number(process.argv[i + 2] ?? d));
const cases: Record<string, Partial<Traits>> = { tandem: { tandem: true } };

function play(seed: number, traits: Partial<Traits>): number {
  const w = new World(seed);
  Object.assign(w.traits, traits);
  w.setPopulation(ants);
  for (let i = 0; i < 180 / CFG.dt; i++) w.step();
  return w.delivered;
}
const base = Array.from({ length: seeds }, (_, k) => play(first + k, {}));
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const out = Object.entries(cases).map(([name, traits]) => {
  const gain = base.map((b, k) => (play(first + k, traits) - b) / mean(base));
  const m = mean(gain);
  const err = Math.sqrt(mean(gain.map((g) => (g - m) ** 2)) / (seeds - 1));
  return `${name} ${m >= 0 ? '+' : ''}${(m * 100).toFixed(0)}% (give or take ${(err * 100).toFixed(0)})`;
});
console.log(ants, 'ants:', out.join(', '));
