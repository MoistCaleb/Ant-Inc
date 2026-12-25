/** Plays the real game automatically and prints when each story beat lands. Usage: vite-node scripts/pace.ts <seed> <minutes> */
import { Colony } from '../src/sim/colony';
import { CFG } from '../src/sim/config';
import { autoplay } from './autoplay';

const seed = Number(process.argv[2] ?? 1);
const minutes = Number(process.argv[3] ?? 40);
const c = new Colony(seed);
const log: string[] = [`seed ${seed}   (min  ants/cap  food/s  soil/s)`];
let last = 0;
let gap = 0;
let gapAt = 0;
let at = '';
const now = () => `${(c.played / 60).toFixed(1).padStart(5)}  ${c.world.count}/${c.capacity}  ${c.foodRate.toFixed(1)}  ${c.soilRate.toFixed(1)}`;
for (let s = 1; s <= minutes * 60 && c.beat; s++) {
  for (let i = 0; i < 1 / CFG.dt; i++) c.step();
  if (autoplay(c)) {
    if (c.played - last > gap) [gap, gapAt] = [c.played - last, c.played];
    last = c.played;
  }
  const key = `${c.beat?.id}${c.offered}`;
  if (key !== at && c.offered) log.push(`${c.beat!.id.padEnd(8)} arrives ${now()}`);
  at = key;
}
log.push(`${c.beat ? `stopped at ${c.beat.id}` : 'story finished'}  ${now()}`, `longest wait ${Math.round(gap)}s, ending at ${(gapAt / 60).toFixed(1)} min`);
console.log(log.join('\n'));
