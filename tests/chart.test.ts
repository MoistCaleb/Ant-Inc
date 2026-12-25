import { expect, it } from 'vitest';
import { Colony, LADDER } from '../src/sim/colony';
import { MANAGERS } from '../src/sim/managers';
import { beatIndex } from '../src/sim/story';

const base = (over: object = {}) =>
  Colony.load({
    v: 4, seed: 5, region: 'space', dividend: 5e10, before: 2e14, ants: 1200, food: 1e14, soil: 1e4, earned: 4e14, housing: 13, diggers: 0.1, soldiers: 0.15, chapter: beatIndex('termites'), offered: false, biscuit: 0, foodRate: 8e10,
    ranks: { queen: 5, jaws: 5, dig: 5, stride: 10, antennae: 5, soldier: 8, size: 5, scaffold: 6, assembly: 8, drill: 8 }, traits: ['mob', 'acid', 'medics', 'snap', 'bomb', 'counting', 'marks', 'wings', 'armour', 'budding'],
    city: Array.from({ length: 26 }, (_, k) => (k < 9 ? 3 : 0)), ...over,
  })!;
const run = (c: Colony, seconds: number) => {
  for (let k = 0; k < seconds * 30; k++) c.step();
};
const copy = (c: Colony) => Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;

it('goes back to every place there has been, and no farther', () => {
  const c = base();
  expect(c.chart).toEqual(LADDER);
  for (const to of LADDER.slice(0, -1)) {
    expect(c.visit(to), to).toBe(true);
    expect(c.world.region).toBe(to);
    expect(c.office).toBe('space');
    // Nobody wrote these down, so we must have finished with them.
    if (c.world.city) expect(c.world.city.taken, to).toBe(c.world.city.list.length);
    expect(c.world.explored, to).toBeGreaterThan(0.9);
    run(c, 2);
    expect(c.world.bugs?.list.some((b) => b.type.boss) ?? false, to).toBe(false);
    expect(c.world.count).toBeGreaterThanOrEqual(1200);
  }
  expect(c.visit('space')).toBe(true);
  expect(c.visiting).toBe(false);
  expect(c.visit('space')).toBe(false);
  const early = new Colony(3, 5);
  expect(early.chart).toEqual(['yard']);
  expect(early.visit('kitchen')).toBe(false);
});

it('leaves head office just as it was, and it goes on earning', () => {
  const c = base();
  run(c, 20);
  const office = c.world;
  const [taken, chapter, rate] = [office.city!.taken, c.chapter, c.foodRate];
  c.visit('yard');
  const had = c.earned;
  run(c, 30);
  expect((c.earned - had) / 30).toBeGreaterThan(rate * 0.95);
  expect((c.earned - had) / 30).toBeLessThan(rate * 1.2);
  expect(c.foodRate).toBeGreaterThan(rate * 0.95);
  expect(c.chapter).toBe(chapter);
  c.visit('space');
  expect(c.world).toBe(office);
  expect(c.world.city!.taken).toBe(taken);
  run(c, 30);
  expect(c.foodRate).toBeLessThan(rate * 1.6);
});

it('does not tell the story, or move house, while we are out', () => {
  // Every goal about the Moon counts as met anywhere but the Moon.
  const c = base({ region: 'moon', city: Array(24).fill(0), chapter: beatIndex('depart') });
  c.visit('yard');
  run(c, 30);
  expect(c.chapter).toBe(beatIndex('depart'));
  expect(c.offered).toBe(false);
  const d = base({ region: 'moon', city: Array(24).fill(3), chapter: beatIndex('depart'), offered: true });
  d.visit('kitchen');
  expect(d.move('depart')).toBe(false);
  d.visit('moon');
  expect(d.move('depart')).toBe(true);
});

it('remembers a place the way we left it', () => {
  const city = Array.from({ length: 24 }, (_, k) => (k < 22 ? 3 : 0));
  const c = base({ region: 'moon', city, chapter: beatIndex('depart'), offered: true, rail: 8, received: 31 });
  expect(c.move('depart')).toBe(true);
  c.visit('moon');
  expect(c.world.moon!.taken).toBe(22);
  expect([c.world.moon!.rail, c.world.moon!.received]).toEqual([8, 31]);
  const next = c.world.moon!.list.find((a) => a.state !== 'ours')!;
  next.state = 'ours';
  c.visit('yard');
  c.visit('moon');
  expect(c.world.moon!.taken).toBe(23);
});

it('can be saved while we are out, and comes back in the same place', () => {
  const c = base();
  run(c, 5);
  c.visit('earth');
  run(c, 5);
  const d = copy(c);
  expect([d.world.region, d.office, d.visiting]).toEqual(['earth', 'space', true]);
  const had = d.earned;
  run(d, 10);
  expect(d.earned - had).toBeGreaterThan(5e10 * 10);
  expect(d.visit('space')).toBe(true);
  expect(d.world.space!.taken).toBe(9);
  expect(copy(d).visiting).toBe(false);
  // It has to fit in the browser.
  expect(JSON.stringify(c.save(0)).length).toBeLessThan(1.5e6);
});

it('has everybody in the script who could run a place', () => {
  for (const id of Object.keys(MANAGERS)) expect(beatIndex(id), id).toBeGreaterThan(0);
});

it('lets people we have met run places we have left, one each', () => {
  const c = base();
  expect(c.candidates).toContain('drill');
  expect(c.candidates).not.toContain('plug');
  expect(c.appoint('moon', 'plug')).toBe(false);
  expect(c.appoint('space', 'drill')).toBe(false);
  const [paid, push, load] = [c.paid, c.world.traits.scaffold, c.world.traits.carry];
  expect(c.appoint('moon', 'drill')).toBe(true);
  expect(c.paid).toBeCloseTo(paid + c.dividend * 0.08, 0);
  expect(c.world.traits.scaffold).toBeCloseTo(push * 1.05, 5);
  // The wrong job still helps, just less.
  expect(c.appoint('yard', 'drill')).toBe(true);
  expect(c.managers).toEqual({ yard: 'drill' });
  expect(c.paid).toBeCloseTo(paid + c.dividend * 0.04, 0);
  c.appoint('kitchen', 'lou');
  expect(c.world.traits.carry).toBeCloseTo(load * 1.05, 5);
  expect(copy(c).managers).toEqual({ yard: 'drill', kitchen: 'lou' });
  c.visit('kitchen');
  expect(copy(c).managers).toEqual({ yard: 'drill', kitchen: 'lou' });
  expect(c.appoint('yard')).toBe(true);
  expect(c.managers).toEqual({ kitchen: 'lou' });
});
