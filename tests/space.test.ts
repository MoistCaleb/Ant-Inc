import { expect, it } from 'vitest';
import { Colony } from '../src/sim/colony';
import { SPACE } from '../src/sim/config';
import { beatIndex } from '../src/sim/story';

const TRAITS = ['mob', 'acid', 'medics', 'snap', 'bomb', 'super', 'depot', 'counting', 'marks', 'alarm', 'grip', 'farm', 'sting', 'swarm', 'raft', 'propaganda', 'trunk', 'budding', 'bridges', 'shorts', 'candidates', 'union', 'drivers', 'bulldog', 'naps', 'glide', 'bubble', 'hop', 'moonlight', 'armour', 'compass', 'squeak'];
const first = (n: number) => Array.from({ length: 26 }, (_, k) => (k < n ? 3 : 0));
const base = (over: object = {}) => {
  const c = Colony.load({
    v: 4, seed: 5, region: 'space', dividend: 5e10, before: 2e14, ants: 1500, food: 1e14, soil: 1e4, earned: 4e14, housing: 13, diggers: 0.1, soldiers: 0.15, chapter: beatIndex('wings'), offered: false, biscuit: 0,
    ranks: { queen: 5, jaws: 5, dig: 5, stride: 10, antennae: 5, soldier: 8, size: 5, scaffold: 6, assembly: 8, drill: 8 }, traits: TRAITS, ...over,
  })!;
  c.world.reveal(0, 0, 420);
  return c;
};
const run = (c: Colony, seconds: number, done?: () => boolean) => {
  for (let k = 0; k < seconds * 30 && !done?.(); k++) c.step();
};

it('is reached from the Moon, which goes on paying, and every world can be walked to', () => {
  const c = base({ region: 'moon', chapter: beatIndex('depart'), offered: true, foodRate: 5e10, city: Array(24).fill(3) });
  expect(c.move('depart')).toBe(true);
  const space = c.world.space!;
  expect(c.world.moon).toBeUndefined();
  expect(c.dividend).toBeGreaterThan(5e10);
  expect(space.list).toHaveLength(26);
  expect(new Set(space.list.map((a) => a.name)).size).toBe(26);
  expect(space.list.filter((a) => a.trade === 'planet')).toHaveLength(7);
  for (const a of space.list) {
    expect(c.world.clear(a.dx, a.dy, 1), a.name).toBe(true);
    for (const b of space.list) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.name} ${b.name}`).toBeGreaterThan(50);
  }
});

it('always has somewhere in reach, and more of it with wings', () => {
  const all = base().world.space!;
  const far = base({ traits: [...TRAITS, 'wings'] }).world.space!;
  const n = (s: typeof all) => s.list.filter((a) => s.reachable(a)).length;
  expect(n(far)).toBeGreaterThan(n(all));
  expect(all.pick(all.list.find((a) => !all.reachable(a))!)).toBe(false);
  for (let k = 0; k < 26; k++) {
    const next = all.list.find((a) => a.state !== 'ours' && all.reachable(a));
    expect(next, `after ${k}`).toBeDefined();
    next!.state = 'ours';
  }
});

it('lands on a world, which then pays', () => {
  const c = base();
  const space = c.world.space!;
  run(c, 300, () => space.taken > 0);
  expect(space.taken).toBe(1);
  expect(space.rent).toBeGreaterThan(1e9);
});

it('puts a world to one use at a time, once there is a form for it', () => {
  const early = base({ city: first(6), chapter: beatIndex('garden') }).world.space!;
  expect(early.assign(early.list[0], 1)).toBe(false);
  const c = base({ city: first(6), chapter: beatIndex('comet') });
  const space = c.world.space!;
  const [a, b] = space.list;
  const pay = space.worth(a);
  expect(space.assign(space.list[20], 1)).toBe(false);
  expect(space.assign(a, 7)).toBe(false);
  expect(space.assign(a, 1)).toBe(true);
  expect(space.worth(a)).toBeCloseTo(pay / 2, 0);
  expect(space.count(1)).toBe(1);
  // A fort looks after itself and its neighbours.
  const held = () => {
    b.hold = 1;
    space.press(b, 1);
    return 1 - b.hold;
  };
  const before = held();
  space.assign(b, 2);
  expect(held()).toBeCloseTo(before / 3, 5);
});

it('lands faster with a shipyard', () => {
  const left = (use: number) => {
    const c = base({ city: first(6), chapter: beatIndex('comet'), uses: Array(26).fill(use) });
    run(c, 90);
    return c.world.space!.list.filter((a) => a.state === 'shut').reduce((n, a) => n + a.doorLeft, 0);
  };
  expect(left(1)).toBeLessThan(left(0));
});

it('sends comets past, for whoever is quick, or has laid a trap', () => {
  const none = base({ city: first(3), chapter: beatIndex('garden') });
  run(none, 40);
  expect(none.world.space!.comet).toBeUndefined();
  const c = base({ city: first(7), chapter: beatIndex('termites') });
  const space = c.world.space!;
  run(c, 60, () => !!space.streak);
  expect(space.streak).toBeDefined();
  const had = c.food;
  expect(space.grab()).toBe(true);
  expect(space.grab()).toBe(false);
  c.step();
  expect(c.food - had).toBeGreaterThan(SPACE.rent * SPACE.catch * 0.9);
  const lazy = base({ city: first(7), chapter: beatIndex('termites'), traits: [...TRAITS, 'trap'] });
  run(lazy, 60, () => lazy.world.space!.caught > 0);
  expect(lazy.world.space!.caught).toBe(1);
});

it('has an anteater that steps out to recover, until it swallows something spiky', () => {
  const away = (traits: string[]) => {
    const c = base({ city: first(20), chapter: beatIndex('anteater'), offered: true, traits, ants: 200 });
    const b = c.world.bugs!.list.find((k) => k.type.boss)!;
    expect(b).toBeDefined();
    let n = 0;
    for (let k = 0; k < 40 * 30; k++) {
      c.step();
      if (b.lift > 4) n++;
    }
    return n / (40 * 30);
  };
  expect(away(TRAITS)).toBeGreaterThan(0.25);
  expect(away([...TRAITS, 'thorns'])).toBe(0);
});

it('keeps worlds, uses and comets through a save, and looks back only once', () => {
  const c = base({ city: first(12), chapter: beatIndex('termites'), comets: 4 });
  const space = c.world.space!;
  space.assign(space.list[3], 1);
  space.assign(space.list[4], 2);
  const d = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!.world.space!;
  expect([d.taken, d.caught, d.uses[3], d.uses[4], d.uses[5], d.seen]).toEqual([12, 4, 1, 2, 0, undefined]);
  const e = base({ city: first(26), chapter: beatIndex('home'), bugs: { kills: 9, eaten: 0, evicted: true, depot: 0, surveys: 1 } });
  run(e, 30, () => e.world.space!.seen !== undefined);
  expect(e.world.space!.seen).toBeGreaterThanOrEqual(0);
  expect(Colony.load(JSON.parse(JSON.stringify(e.save(0))))!.world.space!.seen).toBeLessThan(-100);
});
