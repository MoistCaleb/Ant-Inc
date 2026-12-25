/** Simulation cost and foraging performance at several colony sizes. */
import { CFG } from '../src/sim/config';
import { World } from '../src/sim/world';

console.log('ants   ms/step  worst  food/s  food/s/ant  productive  trip(s)');
for (const n of [1, 10, 100, 500, 1000, 2500, 5000]) {
  let rate = 0, prod = 0, trip = 0, total = 0, worst = 0, steps = 0, samples = 0;
  const seeds = 2;
  for (let seed = 1; seed <= seeds; seed++) {
    const w = new World(seed);
    w.setPopulation(n);
    for (let i = 0; i < 60 / CFG.dt; i++) w.step();
    const before = w.delivered;
    for (let i = 0; i < 60 / CFG.dt; i++) {
      const t = performance.now();
      w.step();
      const d = performance.now() - t;
      total += d; worst = Math.max(worst, d); steps++;
      if (i % 30 === 0) { prod += w.productive; samples++; }
    }
    rate += (w.delivered - before) / 60 / seeds;
    trip += w.avgTrip / seeds;
  }
  console.log(
    String(n).padEnd(6), (total / steps).toFixed(3).padStart(7), worst.toFixed(1).padStart(6),
    rate.toFixed(2).padStart(7), (rate / n).toFixed(4).padStart(11),
    ((prod / samples) * 100).toFixed(0).padStart(10) + '%', trip.toFixed(1).padStart(8));
}
