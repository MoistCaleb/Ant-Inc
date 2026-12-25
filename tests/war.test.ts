import { expect, it } from 'vitest';
import { Colony } from '../src/sim/colony';
import { CFG } from '../src/sim/config';
import { beatIndex } from '../src/sim/story';
import { WAR } from '../src/sim/war';
import { World, type Traits } from '../src/sim/world';

/** Fights raids for a few minutes on several maps. */
function fight(traits: Partial<Traits>, seconds = 150, ants = 300, march = false) {
  const sum = { lost: 0, kills: 0, stolen: 0, damage: 0 };
  for (let seed = 1; seed <= 4; seed++) {
    const w = new World(seed);
    Object.assign(w.traits, traits);
    w.setPopulation(ants);
    const war = w.startWar();
    war.raids = 8;
    war.onSteal = () => {
      sum.stolen++;
      return 1;
    };
    war.march = march;
    for (let i = 0; i < seconds / CFG.dt; i++) {
      w.step();
      // The queen replaces the fallen.
      if (i % 30 === 0 && w.count < ants) w.setPopulation(w.count + 1);
    }
    sum.lost += w.lost;
    sum.kills += war.kills;
    sum.damage += WAR.nestHealth - war.health;
    for (let i = 0; i < w.count; i++) expect(Number.isFinite(w.x[i] + w.y[i] + w.health[i])).toBe(true);
    for (const g of w.hauls) for (const m of g.members) expect(m).toBeLessThan(w.count);
  }
  return sum;
}
const GUARD = { soldiers: 0.15, team: true };

it('soldiers stop thieves', () => {
  const none = fight({});
  const some = fight(GUARD);
  console.log(none, some);
  expect(some.stolen).toBeLessThan(none.stolen * 0.7);
  expect(some.kills).toBeGreaterThan(none.kills);
});

it('every fighting ability helps', () => {
  const base = fight(GUARD);
  const ratio = (f: ReturnType<typeof fight>) => f.lost / Math.max(1, f.kills);
  const cases: Record<string, Partial<Traits>> = { strength: { power: 1.8 }, acid: { acid: true }, medics: { medics: true }, snap: { snap: true }, bomb: { bomb: true } };
  console.log('none', base);
  for (const [name, t] of Object.entries(cases)) {
    const f = fight({ ...GUARD, ...t });
    console.log(name, f);
    expect(ratio(f), name).toBeLessThan(ratio(base) * 0.95);
  }
});

it('a march by a strong army takes the nest, which then takes deliveries', () => {
  const w = new World(3);
  Object.assign(w.traits, { soldiers: 0.4, power: 2, acid: true, snap: true, medics: true, bomb: true });
  w.setPopulation(900);
  const war = w.startWar();
  war.march = true;
  for (let i = 0; i < 300 / CFG.dt && !war.taken; i++) w.step();
  expect(war.taken).toBe(true);
  expect(war.count).toBe(0);
  w.traits.soldiers = 0;
  w.openBranch();
  for (let i = 0; i < 240 / CFG.dt; i++) w.step();
  expect(w.branchDelivered).toBeGreaterThan(0);
});

it('never wipes a colony out', () => {
  const w = new World(1);
  w.setPopulation(14);
  w.startWar().raids = 20;
  for (let i = 0; i < 200 / CFG.dt; i++) w.step();
  expect(w.count).toBeGreaterThanOrEqual(10);
});

it('saves and loads the war', () => {
  const c = new Colony(4, 400);
  c.chapter = beatIndex('rivals');
  for (let i = 0; i < 100 / CFG.dt; i++) c.step();
  expect(c.war).toBeDefined();
  c.war!.health = 1234;
  c.food = 1e6;
  c.world.lost += 3;
  const d = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
  expect(d.war!.at).toEqual(c.war!.at);
  expect(d.war!.health).toBe(1234);
  expect(d.world.lost).toBe(c.world.lost);
});
