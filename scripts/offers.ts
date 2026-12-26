/**
 * Plays from the end of the story through the buyouts and prints how long each one takes.
 * Usage: bundle with esbuild, then node offers.cjs <save.json> <active|casual|idle> <buyouts>. scripts/pace.ts gets a colony to the end of the story.
 * The ants themselves are played for a few minutes to see what they bring in, and after that only the money, the trouble and the offers are.
 */
import { readFileSync } from 'node:fs';
import { PERKS } from '../src/sim/abilities';
import { buyer } from '../src/sim/bids';
import { Colony } from '../src/sim/colony';
import { CFG, type RegionId } from '../src/sim/config';
import { autoplay } from './autoplay';

const c = Colony.load(JSON.parse(readFileSync(process.argv[2], 'utf8')))!;
const how = (process.argv[3] ?? 'active') as 'active' | 'casual' | 'idle';
const rounds = Number(process.argv[4] ?? 7);
/** Seconds to notice trouble, go there and sort it out, or 0 for never; and to read an offer and move people and goods about. */
const { sort, plan } = { active: { sort: 150, plan: 120 }, casual: { sort: 330, plan: 420 }, idle: { sort: 0, plan: 420 } }[how];

const RIGHT: Partial<Record<RegionId, string>> = { yard: 'stella', kitchen: 'lou', pantry: 'mabel', street: 'heddie', city: 'sexton', country: 'paz', earth: 'magnus', campus: 'tandy', moon: 'brick' };
const LINES: Partial<Record<RegionId, Partial<Record<RegionId, RegionId>>>> = {
  yard: { kitchen: 'street', campus: 'country', country: 'earth', earth: 'moon', pantry: 'kitchen', street: 'city', yard: 'pantry', city: 'campus' },
  country: { campus: 'moon', kitchen: 'street', street: 'country', country: 'earth', moon: 'kitchen', pantry: 'city', city: 'yard', earth: 'pantry' },
  moon: { moon: 'kitchen', earth: 'campus', street: 'country', kitchen: 'earth', campus: 'street', pantry: 'city', yard: 'pantry', country: 'yard' },
  pantry: { kitchen: 'street', pantry: 'kitchen', country: 'earth', city: 'yard', earth: 'campus', campus: 'moon', street: 'country', yard: 'pantry' },
  kitchen: { street: 'country', earth: 'campus', kitchen: 'earth', moon: 'kitchen', yard: 'pantry', campus: 'street', pantry: 'city', country: 'yard' },
};
const steps = 1 / CFG.dt;
const min = (s: number) => (s / 60).toFixed(1);

// What really comes in, with comets apart, because the counter leaves those out and so does the price.
const w = c.world;
const take = w.takeFood.bind(w);
let fetched = 0;
w.takeFood = () => {
  const f = take();
  fetched += f;
  return f;
};
const secs = 200;
const e0 = c.earned;
let paid = 0;
for (let s = 0; s < secs; s++) {
  if (how !== 'idle') autoplay(c);
  for (let i = 0; i < steps; i++) {
    c.step();
    paid += (c.elsewhere + w.city!.rent * c.grown) * CFG.dt;
  }
}
const start = c.grown;
const ants = fetched / secs / start;
const comets = Math.max(0, (c.earned - e0 - fetched - paid) / secs / start);
const all = (c.earned - e0) / secs;
console.log(`${how}: counter ${c.foodRate.toExponential(2)}/s, really ${all.toExponential(2)}/s: ants ${((ants * start) / all * 100).toFixed(0)}%, comets ${((comets * start) / all * 100).toFixed(0)}%, food ${c.food.toExponential(2)}`);

// From here on those are averages, and nobody has to walk anywhere.
w.step = () => {};
w.takeFood = () => ants * c.grown * CFG.dt;
const settle = () => (c as unknown as { settleTrouble(ours: boolean): void }).settleTrouble(true);
let seen = -1;
let came = c.played;
/** Seconds of income this player will spend on one lesson. */
const SPLURGE = Number(process.argv[5] ?? 300);
let learned = 0;
let tidy = 0;
let done = c.sorted;
let bids = 0;
const met: Record<string, number> = {};
c.onBid = () => {
  bids++;
  came = c.played;
  done = c.sorted;
  tidy = c.played + plan;
  for (const k of Object.keys(met)) delete met[k];
};
if (c.bid) c.onBid();
const from = c.played;
for (let s = 0; s < 12 * 3600 && c.bought < rounds; s++) {
  for (let i = 0; i < steps; i++) {
    c.step();
    if (i === 0) w.space!.bounty += comets;
  }
  // Whatever pays for itself quickly, whether or not there is an offer on.
  for (const id of PERKS) if (c.unlocked(id) && c.rankCost(id) < c.foodRate * SPLURGE && c.buyRank(id)) learned++;
  if (c.trouble && seen < 0) seen = c.played;
  if (!c.trouble) seen = -1;
  if (sort && c.trouble && c.played - seen >= sort) settle();
  if (c.bid && tidy && c.played >= tidy) {
    tidy = 0;
    for (const [at, id] of Object.entries(RIGHT)) c.appoint(at as RegionId, id);
    const line = LINES[buyer(c.bought).route?.from ?? 'yard']!;
    c.straighten();
    for (const [k, to] of Object.entries(line)) if (!c.send(k as RegionId, to)) throw new Error(`${k} cannot send to ${to}`);
  }
  for (const t of c.terms) if (t.have >= t.need - 1e-9) met[t.kind] ??= c.played - came;
    else delete met[t.kind];
  if (c.canBuyOut) {
    const n = c.bought + 1;
    const last = Math.max(...Object.entries(met).filter(([k]) => k !== 'price').map(([, v]) => v));
    const price = c.asking;
    c.buyOut();
    console.log(`  ${n}. ${buyer(n - 1).firm.padEnd(24)} took ${min(c.played - came).padStart(5)} min: terms met at ${min(last)}, price at ${min(met.price)}, ${c.sorted - done} troubles, price ${price.toExponential(1)}`);
  }
}
console.log(`  ${c.bought} buyouts in ${((c.played - from) / 3600).toFixed(1)} hours, ${learned} upgrades bought in between, ${PERKS.map((k) => `${k} ${c.ranks[k]}`).join(', ')}${c.bid ? `, still waiting for ${c.terms.filter((t) => t.have < t.need).map((t) => t.kind).join(', ')}` : ''}`);
