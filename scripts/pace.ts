/** Plays the real game automatically and prints when each story beat lands. Usage: vite-node scripts/pace.ts <seed> <minutes> */
import { Colony } from '../src/sim/colony';
import { CFG } from '../src/sim/config';
import { beatIndex } from '../src/sim/story';
import { WAR } from '../src/sim/war';
import { autoplay } from './autoplay';

const seed = Number(process.argv[2] ?? 1);
const minutes = Number(process.argv[3] ?? 40);
/** Optionally start from the end of act three, as the automatic player leaves it. */
const KITCHEN = ['tandem', 'sun', 'crop', 'trunk', 'bivouac', 'team', 'counting', 'mob', 'acid', 'medics', 'snap', 'bomb', 'super', 'depot', 'marks', 'alarm', 'grip'];
const ALL = [...KITCHEN, 'farm', 'sting', 'swarm', 'raft', 'propaganda'];
const c = process.argv[4] === 'space'
  ? Colony.load({
      v: 4, seed, region: 'moon', dividend: 1e9, before: 2e13, ants: 4950, food: 2.1e13, soil: 1e6, earned: 2e14, housing: 20, crowd: 33, diggers: 0.1, soldiers: 0.2, foodRate: 5.1e10, chapter: beatIndex('depart'), offered: true, biscuit: 0, rail: 8, received: 25, bugs: { kills: 200, eaten: 0, evicted: true, depot: 0, surveys: 9 },
      ranks: { queen: 10, jaws: 10, dig: 10, stride: 10, antennae: 10, soldier: 10, size: 5, neck: 8, scaffold: 6, honeydew: 6, freight: 8, assembly: 8, drill: 8 }, traits: [...ALL, 'links', 'budding', 'bridges', 'shorts', 'quorum', 'candidates', 'stitched', 'larder', 'union', 'gardens', 'drivers', 'bulldog', 'antifreeze', 'desk', 'reserve', 'email', 'naps', 'shredder', 'glide', 'bubble', 'hop', 'moonlight', 'armour', 'compass', 'squeak'], city: Array(24).fill(3),
    })!
  : process.argv[4] === 'moon'
  ? Colony.load({
      v: 4, seed, region: 'campus', dividend: 80000000, before: 4e11, ants: 4950, food: 2.1e12, soil: 1e6, earned: 2e13, housing: 18, crowd: 12, diggers: 0.1, soldiers: 0.2, foodRate: 9.1e9, chapter: beatIndex('launch'), offered: true, biscuit: 0, rocket: 1, bugs: { kills: 200, eaten: 0, evicted: true, depot: 0, surveys: 9 },
      ranks: { queen: 10, jaws: 10, dig: 10, stride: 10, antennae: 10, soldier: 10, size: 5, neck: 8, scaffold: 6, honeydew: 6, freight: 8, assembly: 8 }, traits: [...ALL, 'links', 'budding', 'bridges', 'shorts', 'quorum', 'candidates', 'stitched', 'larder', 'union', 'gardens', 'drivers', 'bulldog', 'antifreeze', 'desk', 'reserve', 'email', 'naps', 'shredder', 'glide'], city: Array(26).fill(3),
    })!
  : process.argv[4] === 'campus'
  ? Colony.load({
      v: 4, seed, region: 'earth', dividend: 8000000, before: 4e10, ants: 4950, food: 1.01e11, soil: 5e6, earned: 4e11, housing: 13, diggers: 0.1, soldiers: 0.2, foodRate: 350000000, chapter: beatIndex('upright'), offered: true, biscuit: 0, bugs: { kills: 230, eaten: 0, evicted: true, depot: 0, surveys: 9 },
      ranks: { queen: 10, jaws: 10, dig: 10, stride: 10, antennae: 10, soldier: 10, size: 5, neck: 8, scaffold: 6, honeydew: 6, freight: 8 }, traits: [...ALL, 'links', 'budding', 'bridges', 'shorts', 'quorum', 'candidates', 'stitched', 'larder', 'union', 'gardens', 'drivers', 'bulldog', 'antifreeze'], city: Array(32).fill(3),
    })!
  : process.argv[4] === 'earth'
  ? Colony.load({
      v: 4, seed, region: 'country', dividend: 300000, before: 4e9, ants: 4950, food: 8.1e9, soil: 5e6, earned: 4e10, housing: 13, diggers: 0.1, soldiers: 0.2, foodRate: 25000000, chapter: beatIndex('worldwide'), offered: true, biscuit: 0, bugs: { kills: 230, eaten: 0, evicted: true, depot: 0, surveys: 9 },
      ranks: { queen: 10, jaws: 10, dig: 10, stride: 10, antennae: 10, soldier: 10, size: 5, neck: 8, scaffold: 6, honeydew: 6 }, traits: [...ALL, 'budding', 'bridges', 'shorts', 'quorum', 'candidates', 'stitched', 'larder'], city: Array(25).fill(4),
    })!
  : process.argv[4] === 'country'
  ? Colony.load({
      v: 4, seed, region: 'city', dividend: 30000, before: 4e8, ants: 4950, food: 1.01e9, soil: 5e6, earned: 4e9, housing: 13, diggers: 0.1, soldiers: 0.2, foodRate: 900000, chapter: beatIndex('nationwide'), offered: true, biscuit: 0, bugs: { kills: 230, eaten: 0, evicted: true, depot: 0, surveys: 9 },
      ranks: { queen: 10, jaws: 10, dig: 10, stride: 10, antennae: 10, soldier: 10, size: 5, neck: 8, scaffold: 6 }, traits: [...ALL, 'budding', 'bridges', 'shorts'], city: Array(26).fill(3),
    })!
  : process.argv[4] === 'city'
  ? Colony.load({
      v: 4, seed, region: 'street', dividend: 5000, before: 6e7, ants: 4900, food: 1.21e8, soil: 5e6, earned: 4e8, housing: 13, diggers: 0.1, soldiers: 0.2, foodRate: 80000, chapter: beatIndex('commute'), offered: true, biscuit: 0, bugs: { kills: 130, eaten: 0, evicted: true, depot: 0, surveys: 9 },
      ranks: { queen: 10, jaws: 10, dig: 10, stride: 10, antennae: 10, soldier: 10, size: 5, neck: 8 }, traits: [...KITCHEN, 'farm', 'sting', 'swarm', 'raft', 'propaganda'],
    })!
  : process.argv[4] === 'street'
  ? Colony.load({
      v: 4, seed, region: 'pantry', dividend: 1500, before: 2e7, ants: 3900, food: 1.3e7, soil: 5e4, earned: 6e7, housing: 13, diggers: 0.2, soldiers: 0.15, foodRate: 8000, chapter: beatIndex('outside'), offered: true, biscuit: 0,
      ranks: { queen: 10, jaws: 10, dig: 10, stride: 10, antennae: 10, soldier: 10, size: 5 }, traits: [...KITCHEN, 'farm', 'sting'],
    })!
  : process.argv[4] === 'pantry'
  ? Colony.load({
      v: 4, seed, region: 'kitchen', dividend: 500, before: 8e6, ants: 3000, food: 1.5e6, soil: 2e4, earned: 1.1e7, housing: 12, diggers: 0.2, soldiers: 0.15, foodRate: 2000, chapter: beatIndex('larder'), offered: true, biscuit: 0,
      ranks: { queen: 10, jaws: 10, dig: 10, stride: 9, antennae: 10, soldier: 7 }, traits: KITCHEN,
    })!
  : process.argv[4] === 'kitchen'
  ? Colony.load({
      v: 4, seed, ants: 2100, food: 4e5, soil: 2e4, earned: 8e6, housing: 11, diggers: 0.2, soldiers: 0.15, foodRate: 1700, chapter: beatIndex('moving'), offered: true, biscuit: 0, war: { health: 0 },
      ranks: { queen: 10, jaws: 10, dig: 9, stride: 7, antennae: 7, soldier: 5 }, traits: ['tandem', 'sun', 'crop', 'trunk', 'bivouac', 'team', 'counting', 'mob', 'acid', 'medics', 'snap', 'bomb', 'super', 'depot'],
    })!
  : process.argv[4] === 'late'
  ? Colony.load({
      v: 4, seed, ants: 1539, food: 1e5, soil: 1e4, earned: 5e6, housing: 10, diggers: 0.2, soldiers: 0.15, foodRate: 1500, chapter: beatIndex('patio'), biscuit: 0, war: { health: 0 },
      ranks: { queen: 10, jaws: 10, dig: 9, stride: 7, antennae: 7, soldier: 5 }, traits: ['tandem', 'sun', 'crop', 'trunk', 'bivouac', 'team', 'counting', 'mob', 'acid', 'medics', 'snap', 'bomb', 'super'],
    })!
  : process.argv[4] === 'war'
  ? Colony.load({
      v: 4, seed, ants: 960, food: 2e4, soil: 1e4, earned: 1e6, housing: 9, diggers: 0.2, foodRate: 700, chapter: beatIndex('rivals'), biscuit: 0,
      ranks: { queen: 10, jaws: 9, dig: 8, stride: 5, antennae: 6 }, traits: ['tandem', 'sun', 'crop', 'trunk', 'bivouac', 'team', 'counting', 'mob'],
    })!
  : new Colony(seed);
// Later starts have eaten everything close to home, and know the ground they ate it from.
if (process.argv[4]) {
  c.world.reveal(0, 0, 125);
  const { piles } = c.world.larder;
  for (const s of c.world.sources) if (!s.giant && Math.hypot(s.x, s.y) < 108) piles[s.id] = 0;
  c.world.restoreLarder(piles, []);
}
const log = { push: (...lines: string[]) => lines.forEach((l) => console.log(l)) };
log.push(`seed ${seed}   (min  ants/cap  food/s  soil/s)`);
let last = 0;
let gap = 0;
let gapAt = 0;
let at = '';
const now = () => `${(c.played / 60).toFixed(1).padStart(5)}  ${c.staff}/${c.capacity} floors ${c.housing}  ${c.foodRate.toFixed(1)}  ${c.soilRate.toFixed(1)}${c.ranks.size ? `  size ${c.ranks.size}${c.world.traffic ? ` cars ${c.world.traffic.stopped} flat ${c.world.traffic.flattened} escaped ${c.world.bugs?.escaped}` : ''}` : ''}${c.world.city ? `  held ${c.world.city.taken} rent ${c.world.city.rent} lost ${c.world.city.lost} repelled ${c.world.city.repelled} boss ${c.world.bugs?.bossDown}` : ''}${c.world.moon ? ` rail ${c.world.moon.rail} caps ${c.world.moon.received}` : ''}${c.world.earth ? ` signed ${c.world.earth.signed} people ${c.world.earth.people}` : ''}${c.world.country ? ` votes ${c.world.country.votes} liked ${c.world.country.approval.toFixed(2)} cut ${c.world.country.list.filter((a) => a.cut).length}` : ''}${c.world.bugs ? `  map ${Math.round(c.world.explored * 100)}% bugs ${c.world.bugs.kills} eaten ${c.world.bugs.eaten} lost ${c.world.lost}${c.world.human ? ` walks ${c.world.human.walks} crushed ${c.world.human.crushed}` : ''}` : ''}${c.war ? `  raids ${c.war.raids} kills ${c.war.kills} rival ${Math.round((c.war.health / WAR.nestHealth) * 100)}%` : ''}`;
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
