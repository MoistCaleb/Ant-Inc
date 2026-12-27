/**
 * Plays the whole game in one go, from one ant to the buyouts, and reports how long each act takes and every stretch where nothing happened.
 * Usage: bundle with esbuild, then node playthrough.cjs <seed> <seconds between looks> <buyouts> <folder for saves> [save to carry on from] [place to stop at].
 * Trouble in old places is sorted out after a set time, not played.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { PERKS, RANKS } from '../src/sim/abilities';
import { Colony } from '../src/sim/colony';
import { CFG, type RegionId } from '../src/sim/config';
import { MANAGERS, WANTS } from '../src/sim/managers';
import { SUPPLY } from '../src/sim/supply';
import { autoplay } from './autoplay';

const [seed, look, rounds] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 1), Number(process.argv[4] ?? 3)];
const folder = process.argv[5] ?? '.';
const c = process.argv[6] ? Colony.load(JSON.parse(readFileSync(process.argv[6], 'utf8')))! : new Colony(seed);
const name = `${folder}/play-${seed}-${look}`;
const min = (s: number) => (s / 60).toFixed(1);
/** A stretch this long with nothing new counts as quiet. */
const QUIET = 150;

/** Puts the right people in charge, and sends goods wherever that pays more. */
function organise(): void {
  for (const at of c.chart) {
    if (at === c.office || c.managers[at]) continue;
    const id = c.candidates.find((k) => MANAGERS[k] === WANTS[at] && !Object.values(c.managers).includes(k));
    if (id) c.appoint(at, id);
  }
  if (!c.trading) return;
  for (const from of c.chart) {
    if (from === c.office) continue;
    const was = c.routes[from] ?? c.office;
    let [best, most] = [was, c.supplyWith()];
    for (const to of c.chart) {
      if (to !== c.office && !SUPPLY[to].wants.includes(from)) continue;
      if (!c.send(from, to)) continue;
      if (c.supplyWith() > most + 1e-9) [best, most] = [to, c.supplyWith()];
    }
    if ((c.routes[from] ?? c.office) !== best) c.send(from, best as RegionId);
  }
}

let act = '';
let actAt = c.played;
let bought = 0;
let last = c.played;
let what = 'start';
const quiet: { at: number; for: number; act: string; after: string; next: string; wait: string }[] = [];
const acts: string[] = [];
let waiting = '';
const log = (line: string) => console.log(`${min(c.played).padStart(6)}  ${line}`);
const news = (thing: string) => {
  const gap = c.played - last;
  if (gap > QUIET) {
    quiet.push({ at: last, for: gap, act, after: what, next: thing, wait: waiting });
    log(`    quiet for ${min(gap)} min after ${what}, until ${thing}. Waiting for: ${waiting}`);
  }
  last = c.played;
  what = thing;
};
const state = () => `${c.staff} staff, ${c.foodRate.toExponential(1)}/s, ${c.food.toExponential(1)} food`;
const close = () => {
  if (act) {
    acts.push(`${act.padEnd(34)} ${min(c.played - actAt).padStart(6)} min, ${bought} upgrades`);
    log(`== ${acts[acts.length - 1]}`);
  }
  actAt = c.played;
  bought = 0;
};

const owned = () => ({ ranks: { ...c.ranks }, traits: c.traits.size, floors: c.housing, held: c.world.city?.taken ?? 0, chapter: c.chapter * 2 + Number(c.offered), region: c.world.region, bought: c.bought });
let was = owned();
let trouble = -1;
let told = c.played;
const wall = Date.now();
while (c.bought < rounds && c.office !== process.argv[7] && c.played < 40 * 3600) {
  for (let i = 0; i < look / CFG.dt; i++) c.step();
  // A look is a look: one purchase a second at most, however long it has been.
  for (let k = 0; k < Math.min(look, 5) && autoplay(c); k++);
  organise();
  for (const id of PERKS) if (c.unlocked(id) && c.rankCost(id) < c.foodRate * 180) c.buyRank(id);
  if (c.trouble && trouble < 0) trouble = c.played;
  if (!c.trouble) trouble = -1;
  if (trouble >= 0 && c.played - trouble > 140 + look * 6) (c as unknown as { settleTrouble(ours: boolean): void }).settleTrouble(true);
  if (c.canBuyOut) c.buyOut();

  const now = owned();
  const title = c.beat?.act ?? 'Act fifteen: The offer';
  if (title !== act) {
    close();
    act = title;
    log(`${act}: ${state()}`);
    writeFileSync(`${name}-${now.region}-${c.chapter}.json`, JSON.stringify(c.save(0)));
  }
  for (const r of RANKS) if (now.ranks[r.id] > was.ranks[r.id]) {
    bought += now.ranks[r.id] - was.ranks[r.id];
    news(`${r.id} ${now.ranks[r.id]}`);
  }
  if (now.traits > was.traits) {
    bought += now.traits - was.traits;
    news(`trait ${[...c.traits].pop()}`);
  }
  if (now.floors > was.floors) news(`floor ${now.floors}`);
  if (now.held > was.held && now.region === was.region) news(`address ${now.held}`);
  if (now.bought > was.bought) {
    news(`buyout ${now.bought}`);
    log(`buyout ${now.bought}: ${state()}`);
  }
  if (now.chapter > was.chapter) {
    news(c.offered ? `memo from ${c.beat!.id}` : 'the next goal');
    if (c.offered) log(`${c.beat!.id}: ${state()}`);
  }
  was = now;
  const b = c.beat;
  waiting = b ? c.offered ? `money or an offer from ${b.id}` : `${b.goal} (${b.progress(c).map((n) => Math.round(n * 10) / 10).join(' of ')})` : c.terms.filter((t) => t.have < t.need).map((t) => t.kind).join(', ') || 'the next offer';
  if (c.played - told > 1200) {
    told = c.played;
    log(`... ${b?.id ?? 'offer'}: ${state()}, waiting for ${waiting}. ${((Date.now() - wall) / 60000).toFixed(1)} real min`);
    writeFileSync(`${name}-latest.json`, JSON.stringify(c.save(0)));
  }
}
close();
console.log(`\nSeed ${seed}, looking every ${look} s: ${(c.played / 3600).toFixed(1)} hours`);
for (const a of acts) console.log(`  ${a}`);
console.log(`\n${quiet.length} quiet stretches:`);
for (const q of quiet.sort((a, b) => b.for - a.for).slice(0, 25)) console.log(`  ${min(q.for).padStart(5)} min at ${min(q.at).padStart(6)} in ${q.act}: after ${q.after}, until ${q.next}. ${q.wait}`);
