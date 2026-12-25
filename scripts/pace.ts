/** Plays the real game automatically, buying the cheapest thing available. Usage: vite-node scripts/pace.ts <seed> <minutes> */
import { RANKS, TRAITS } from '../src/sim/abilities';
import { Colony, EGG_COST } from '../src/sim/colony';
import { CFG } from '../src/sim/config';

const seed = Number(process.argv[2] ?? 1);
const minutes = Number(process.argv[3] ?? 35);
const c = new Colony(seed);
let last = 0;
let gap = 0;
let gapAt = 0;
let bought = 0;
const log: string[] = [`seed ${seed}`, 'min   ants   cap  food/s  soil/s  earned  bought  traits'];
const got = () => {
  bought++;
  if (c.played - last > gap) [gap, gapAt] = [c.played - last, c.played];
  last = c.played;
};
for (let s = 1; s <= minutes * 60; s++) {
  for (let i = 0; i < 1 / CFG.dt; i++) c.step();
  if (c.digChamber()) got();
  const options = [
    ...RANKS.map((r) => ({ cost: c.rankCost(r.id), buy: () => c.buyRank(r.id) })),
    ...TRAITS.filter((t) => !c.traits.has(t.id)).map((t) => ({ cost: t.cost, buy: () => c.buyTrait(t.id) })),
  ].sort((a, b) => a.cost - b.cost);
  // Keep a little back so the queen can go on laying.
  const reserve = c.full ? 0 : EGG_COST * Math.min(5, c.capacity - c.world.count);
  if (options[0] && c.food >= options[0].cost + reserve && options[0].buy()) got();
  if ([2, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60].includes(s / 60))
    log.push([s / 60, c.world.count, c.capacity, c.foodRate.toFixed(1), c.soilRate.toFixed(1), Math.round(c.earned), bought, c.traits.size].map((v) => String(v).padEnd(6)).join(' '));
}
log.push(`longest wait ${Math.round(gap)}s, ending at ${(gapAt / 60).toFixed(1)} min`);
console.log(log.join('\n'));
