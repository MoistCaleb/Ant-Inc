import { expect, it } from 'vitest';
import { Colony } from '../src/sim/colony';
import { MOON } from '../src/sim/config';
import { beatIndex } from '../src/sim/story';

const TRAITS = ['mob', 'acid', 'medics', 'snap', 'bomb', 'super', 'depot', 'counting', 'marks', 'alarm', 'grip', 'farm', 'sting', 'swarm', 'raft', 'propaganda', 'trunk', 'budding', 'bridges', 'shorts', 'candidates', 'union', 'drivers', 'bulldog', 'naps', 'glide'];
const first = (n: number) => Array.from({ length: 24 }, (_, k) => (k < n ? 3 : 0));
const base = (over: object = {}) => {
  const c = Colony.load({
    v: 4, seed: 5, region: 'moon', dividend: 1e9, before: 2e13, ants: 1500, food: 1e13, soil: 1e4, earned: 4e13, housing: 13, diggers: 0.1, soldiers: 0.15, chapter: beatIndex('bubble'), offered: false, biscuit: 0,
    ranks: { queen: 5, jaws: 5, dig: 5, stride: 10, antennae: 5, soldier: 8, size: 5, scaffold: 6, assembly: 8 }, traits: TRAITS, ...over,
  })!;
  c.world.reveal(0, 0, 420);
  return c;
};
const run = (c: Colony, seconds: number, done?: () => boolean) => {
  for (let k = 0; k < seconds * 30 && !done?.(); k++) c.step();
};

it('is reached from the office, which goes on paying, and every crater can be walked to', () => {
  const c = base({ region: 'campus', chapter: beatIndex('launch'), offered: true, rocket: 1, foodRate: 9e9, city: Array(26).fill(3) });
  expect(c.move('launch')).toBe(true);
  const moon = c.world.moon!;
  expect(moon.list).toHaveLength(24);
  expect(c.dividend).toBeGreaterThan(1e9);
  expect(new Set(moon.list.map((a) => a.name)).size).toBe(24);
  for (const a of moon.list) expect(c.world.clear(a.dx, a.dy, 1), a.name).toBe(true);
});

it('only goes as far as one breath, and farther with a bubble', () => {
  const near = base({ city: first(3) }).world.moon!;
  const far = base({ city: first(3), traits: [...TRAITS, 'bubble'] }).world.moon!;
  const n = (m: typeof near) => m.list.filter((a) => m.reachable(a)).length;
  expect(n(near)).toBeLessThan(24);
  expect(n(far)).toBeGreaterThan(n(near));
  const out = near.list.find((a) => !near.reachable(a))!;
  expect(near.pick(out)).toBe(false);
  // Taking them in order never runs out of somewhere to go.
  const all = base().world.moon!;
  for (let k = 0; k < 24; k++) {
    const next = all.list.find((a) => a.state !== 'ours' && all.reachable(a));
    expect(next, `after ${k}`).toBeDefined();
    next!.state = 'ours';
  }
});

it('takes a crater over, which then pays', () => {
  const c = base();
  const moon = c.world.moon!;
  run(c, 300, () => moon.taken > 0);
  expect(moon.taken).toBe(1);
  expect(moon.rent).toBeGreaterThan(1e8);
});

it('pays less at night, until somebody can see in the dark', () => {
  const c = base({ city: first(24) });
  const moon = c.world.moon!;
  const dark = moon.list.filter((a) => moon.dark(a));
  expect(dark.length).toBeGreaterThan(0);
  expect(dark.length).toBeLessThan(24);
  const before = moon.worth(dark[0]);
  c.world.traits.moonlight = true;
  expect(moon.worth(dark[0])).toBeCloseTo(before / 0.4, 0);
  // Night comes round to everybody.
  const seen = new Set<number>();
  for (let t = 0; t < MOON.day; t += 5) {
    c.world.time = t;
    for (const a of moon.list) if (moon.dark(a)) seen.add(a.id);
  }
  expect(seen.size).toBe(24);
});

it('drops whatever was asked for', () => {
  const catchOne = (manifest: number, over: object = {}) => {
    const c = base({ city: first(6), chapter: beatIndex('compass'), manifest, ants: 60, bugs: { kills: 0, eaten: 0, evicted: true, depot: 0, surveys: 0 }, ...over });
    run(c, 60, () => c.world.moon!.received > 0);
    expect(c.world.moon!.received).toBe(1);
    return c;
  };
  const staff = catchOne(0).world.moon!;
  expect(Math.min(...staff.list.filter((a) => a.state === 'shut').map((a) => a.doorLeft / a.door))).toBeLessThan(0.75);
  const rail = catchOne(2).world.moon!;
  expect(rail.rail).toBe(1);
  const lunch = catchOne(1);
  expect(lunch.world.moon!.capsules[0].cargo).toBe(1);
  // No rail to lay yet: it brings lunch instead.
  expect(catchOne(2, { chapter: beatIndex('hop') }).world.moon!.capsules[0].cargo).toBe(1);
});

it('sends nothing before Houston has been in touch', () => {
  const c = base({ city: first(2), chapter: beatIndex('drill') });
  run(c, 40);
  expect(c.world.moon!.received + c.world.moon!.capsules.length).toBe(0);
});

it('lets the Big Cheese hide under the floor, until somebody listens', () => {
  const under = (traits: string[]) => {
    const c = base({ city: first(19), chapter: beatIndex('cheese'), offered: true, traits, ants: 200 });
    const b = c.world.bugs!.list.find((k) => k.type.boss)!;
    expect(b).toBeDefined();
    run(c, 6);
    let n = 0;
    for (let k = 0; k < 32 * 30; k++) {
      c.step();
      if (b.lift < -0.8) n++;
    }
    return n / (32 * 30);
  };
  expect(under(TRAITS)).toBeGreaterThan(0.4);
  expect(under([...TRAITS, 'squeak'])).toBe(0);
});

it('keeps the rail, the manifest and the craters through a save, and fires the rail only once', () => {
  const c = base({ city: first(12), chapter: beatIndex('track'), offered: true, rail: 4, received: 9, manifest: 2 });
  const d = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
  expect([d.world.moon!.taken, d.world.moon!.rail, d.world.moon!.received, d.world.moon!.manifest]).toEqual([12, 4, 9, 2]);
  expect(d.world.moon!.fired).toBeUndefined();
  const e = base({ city: first(24), chapter: beatIndex('mooned'), rail: 8, bugs: { kills: 9, eaten: 0, evicted: true, depot: 0, surveys: 1 } });
  run(e, 30, () => e.world.moon!.fired !== undefined);
  expect(e.world.moon!.fired).toBeGreaterThanOrEqual(0);
  expect(Colony.load(JSON.parse(JSON.stringify(e.save(0))))!.world.moon!.fired).toBeLessThan(-100);
});
