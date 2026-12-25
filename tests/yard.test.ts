import { expect, it } from 'vitest';
import { BUGS, type BugKind } from '../src/sim/bugs';
import { Colony } from '../src/sim/colony';
import { CFG } from '../src/sim/config';
import { beatIndex } from '../src/sim/story';
import { World, type Traits } from '../src/sim/world';

const steps = (w: World, seconds: number) => {
  for (let i = 0; i < seconds / CFG.dt; i++) w.step();
};

it('hides most of the map at first, and ants uncover it', () => {
  const w = new World(3);
  expect(w.explored).toBeLessThan(0.06);
  w.setPopulation(80);
  const start = w.knownCount;
  steps(w, 60);
  expect(w.knownCount).toBeGreaterThan(start);
});

it('charts where a survey is sent, one at a time', () => {
  const w = new World(3);
  w.setPopulation(30);
  steps(w, 5);
  expect(w.isKnown(30, -140)).toBe(false);
  expect(w.sendSurvey(30, -140)).toBe(true);
  expect(w.sendSurvey(100, 100)).toBe(false);
  steps(w, 75);
  expect(w.isKnown(30, -140)).toBe(true);
  expect(w.survey).toBeUndefined();
  expect(w.surveys).toBe(1);
});

/** Puts one bug near the nest and sends a strike team. */
function hunt(kind: BugKind, ants: number, traits: Partial<Traits> = {}, seconds = 90) {
  const w = new World(5);
  w.setPopulation(ants);
  Object.assign(w.traits, traits);
  steps(w, 8);
  const bugs = w.startBugs();
  steps(w, 0.1);
  bugs.list.length = 0;
  const type = BUGS[kind];
  const bug = { id: 1, type, x: 45, y: 10, px: 45, py: 10, hx: 45, hy: 10, h: 0, hp: type.hp, max: type.hp, clock: 0, goal: 0, calm: 9, seen: true, meals: 0, lift: 0, clock2: 0, asleep: false, scared: 0, puff: 1, node: 0, next: -1 };
  bugs.list.push(bug);
  const strike = () => w.strike || bug.hp <= 0 || w.sendStrike(bug);
  let took = 0;
  for (; took < seconds && bugs.kills === 0; took++) {
    strike();
    steps(w, 1);
  }
  return { w, bugs, took };
}

it.each(['headhunter', 'hiddenfee', 'auditor', 'fasttrack', 'identity', 'spy', 'downsizer'] as BugKind[])('a mid-size colony can bring down: %s', (kind) => {
  const { w, bugs, took } = hunt(kind, 120, { mob: 2.5 });
  console.log(kind, `${took}s, lost ${w.lost}`);
  expect(bugs.kills).toBe(1);
  expect(w.lost).toBeLessThan(45);
  expect(w.sources.some((s) => s.kind === 3)).toBe(true);
});

it('mob tactics save lives', () => {
  const plain = hunt('auditor', 120);
  const mob = hunt('auditor', 120, { mob: 2.5 });
  expect(mob.took).toBeLessThan(plain.took);
});

it('an army can evict the Landlord, slowly', () => {
  const { w, bugs, took } = hunt('landlord', 1500, { mob: 2.5, soldiers: 0.25, power: 1.8, acid: true, snap: true, medics: true, bomb: true }, 240);
  console.log('landlord', `${took}s, lost ${w.lost}`);
  expect(bugs.evicted).toBe(true);
  expect(took).toBeGreaterThan(12);
});

it('a consultant that gets in bills the colony', () => {
  const c = new Colony(4, 60);
  c.chapter = beatIndex('vic');
  c.offered = false;
  const d = Colony.load({ ...c.save(0), bugs: { kills: 12, eaten: 0, evicted: false, depot: 0, surveys: 0 } })!;
  d.step();
  const b = d.world.bugs!.list.find((k) => k.type.id === 'consultant')!;
  b.x = b.y = 5;
  d.food = 1000;
  d.foodRate = 100;
  for (let i = 0; i < 6 / CFG.dt && !d.fee; i++) d.step();
  expect(d.fee).toBeGreaterThan(10);
});

it('saves the charted map, and moves older saves along to the same place in the story', () => {
  const c = new Colony(9, 50);
  c.world.reveal(150, 60, 30);
  const d = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
  expect([...d.world.known]).toEqual([...c.world.known]);
  const old = Colony.load({ v: 2, seed: 9, ants: 200, chapter: 9, offered: true, housing: 6, ranks: { queen: 2 }, traits: [] })!;
  expect(old.beat!.id).toBe('dash');
});

it('never adds food by itself, and remembers what was eaten', () => {
  const c = new Colony(6, 150);
  const w = c.world;
  const start = new Set(w.sources.map((s) => s.id));
  const total = w.sources.reduce((n, s) => n + s.amount, 0);
  for (let i = 0; i < 90 / CFG.dt; i++) w.step();
  expect(w.sources.every((s) => start.has(s.id))).toBe(true);
  const left = w.sources.reduce((n, s) => n + s.amount, 0);
  expect(left).toBeLessThan(total);
  expect(w.sources.length).toBeLessThan(start.size);
  const d = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
  expect(d.world.sources.map((s) => s.id)).toEqual(w.sources.map((s) => s.id));
  expect(Math.abs(d.world.sources.reduce((n, s) => n + s.amount, 0) - left)).toBeLessThan(5);
});

it('has bigger piles farther out', () => {
  const w = new World(8);
  const mean = (from: number, to: number) => {
    const s = w.sources.filter((k) => Math.hypot(k.x, k.y) >= from && Math.hypot(k.x, k.y) < to);
    return s.reduce((n, k) => n + k.amount, 0) / s.length;
  };
  expect(w.sources.length).toBeGreaterThan(55);
  expect(mean(180, 320)).toBeGreaterThan(mean(20, 63) * 10);
});

it('sends foragers straight to a pile a survey marked', () => {
  const w = new World(3);
  w.setPopulation(60);
  steps(w, 5);
  const far = w.sources.filter((s) => Math.hypot(s.x, s.y) > 100 && Math.hypot(s.x, s.y) < 170 && s.y > -80)[0];
  // Nothing closer to tempt them.
  w.sources = [far];
  w.sendSurvey(far.x, far.y);
  steps(w, 170);
  expect(far.charted).toBe(true);
  expect(far.amount).toBeLessThan(far.initial);
});
