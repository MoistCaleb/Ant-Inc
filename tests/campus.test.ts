import { expect, it } from 'vitest';
import { Colony } from '../src/sim/colony';
import { beatIndex } from '../src/sim/story';
import { State } from '../src/sim/state';

const TRAITS = ['mob', 'acid', 'medics', 'snap', 'bomb', 'super', 'depot', 'counting', 'marks', 'alarm', 'grip', 'farm', 'sting', 'swarm', 'raft', 'propaganda', 'trunk', 'budding', 'bridges', 'shorts', 'candidates', 'union', 'drivers', 'bulldog'];
const first = (n: number) => Array.from({ length: 26 }, (_, k) => (k < n ? 3 : 0));
const office = (over: object = {}) => {
  const c = Colony.load({
    v: 4, seed: 5, region: 'campus', dividend: 1e8, before: 2e11, ants: 1500, food: 1e11, soil: 1e4, earned: 4e11, housing: 13, diggers: 0.1, soldiers: 0.15, chapter: beatIndex('desk'), offered: false, biscuit: 0,
    ranks: { queen: 5, jaws: 5, dig: 5, stride: 10, antennae: 5, soldier: 8, size: 5, scaffold: 6 }, traits: TRAITS, ...over,
  })!;
  c.world.reveal(0, 0, 420);
  return c;
};
const run = (c: Colony, seconds: number, done?: () => boolean) => {
  for (let k = 0; k < seconds * 30 && !done?.(); k++) c.step();
};

it('opens once 28 countries are ours, and the Earth goes on paying', () => {
  const c = office({ region: 'earth', chapter: beatIndex('upright'), offered: true, food: 2e11, foodRate: 3e8, city: Array(32).fill(3) });
  expect(c.move('upright')).toBe(true);
  expect(c.world.campus?.list).toHaveLength(26);
  expect(c.dividend).toBeGreaterThan(1e8);
  const names = c.world.campus!.list.map((a) => a.name);
  expect(new Set(names).size).toBe(26);
  for (const a of c.world.campus!.list) expect(c.world.clear(a.dx, a.dy, 1), a.name).toBe(true);
});

it('takes a department over, which then pays', () => {
  const c = office();
  const campus = c.world.campus!;
  run(c, 240, () => campus.taken > 0);
  expect(campus.taken).toBe(1);
  expect(campus.rent).toBeGreaterThan(1e7);
});

it('holds staff up in meetings, stops the department next door, and lets everybody go when it is adjourned', () => {
  const c = office({ city: first(9), chapter: beatIndex('idle') });
  const { world } = c;
  const campus = world.campus!;
  run(c, 90, () => campus.meetings.some((m) => m.seats > 8 && m.stalls >= 0));
  const m = campus.meetings.find((k) => k.seats > 8 && k.stalls >= 0)!;
  expect(m).toBeDefined();
  const stopped = campus.list[m.stalls];
  expect(campus.busy(stopped)).toBe(false);
  const inside = [...Array(world.count).keys()].filter((i) => world.wait[i] > 3 && world.state[i] !== State.Inside && Math.hypot(world.x[i] - m.x, world.y[i] - m.y) < 9);
  expect(inside.length).toBeGreaterThan(5);
  const before = campus.rent;
  expect(campus.adjourn(m)).toBeGreaterThan(5);
  if (!campus.meetings.some((k) => k.stalls === stopped.id)) expect(campus.rent).toBeGreaterThan(before);
  for (const i of inside) expect(world.wait[i]).toBeLessThan(1.6);
});

it('never holds a meeting before Greg has shown anybody how', () => {
  const c = office({ city: first(4), chapter: beatIndex('line') });
  run(c, 60);
  expect(c.world.campus!.held + c.world.campus!.meetings.length).toBe(0);
});

it('splits the day between profit and the rocket', () => {
  const c = office({ city: first(26), chapter: beatIndex('objection') });
  const campus = c.world.campus!;
  const full = campus.rent;
  campus.duty = 0.5;
  expect(campus.rent).toBeCloseTo(full / 2);
  run(c, 5);
  expect(campus.rocket).toBeGreaterThan(0);
  campus.rocket = 1;
  expect(campus.building).toBe(0);
  // There is no rocket to work on before Dr. Nova turns up.
  const early = office({ city: first(26), chapter: beatIndex('idle'), duty: 1 });
  expect(early.world.campus!.pace).toBe(0);
});

it('keeps the rocket, the split and the departments through a save', () => {
  const c = office({ city: first(12), chapter: beatIndex('email'), rocket: 0.4, duty: 0.5 });
  const d = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
  expect(d.world.campus!.taken).toBe(12);
  expect(d.world.campus!.rocket).toBeCloseTo(0.4);
  expect(d.world.campus!.duty).toBe(0.5);
  expect(d.world.campus!.launched).toBeUndefined();
});

it('leaves the last boss out of reach half the time, until somebody learns to jump', () => {
  const high = (traits: string[]) => {
    const c = office({ city: first(22), chapter: beatIndex('chute'), offered: true, traits, ants: 200 });
    const b = c.world.bugs!.list.find((k) => k.type.boss)!;
    expect(b).toBeDefined();
    let n = 0;
    run(c, 6);
    for (let k = 0; k < 28 * 30; k++) {
      c.step();
      if (b.lift > 0.8) n++;
    }
    return n / (28 * 30);
  };
  expect(high(TRAITS)).toBeGreaterThan(0.4);
  expect(high([...TRAITS, 'glide'])).toBe(0);
});

it('lights the rocket when it is finished and he is down, once', () => {
  const c = office({ city: first(24), chapter: beatIndex('liftoff'), rocket: 1, bugs: { kills: 9, eaten: 0, evicted: true, depot: 0, surveys: 1 } });
  run(c, 30, () => c.world.campus!.launched !== undefined);
  expect(c.world.campus!.launched).toBeGreaterThanOrEqual(0);
  run(c, 1);
  const again = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
  expect(again.world.campus!.launched).toBeLessThan(-100);
});

it('sees the whole of a room from the door, and nothing of one it has not reached', () => {
  const c = office();
  const w = c.world;
  const [near, far] = w.campus!.list;
  w.known.fill(0);
  w.reveal(near.dx, near.dy, 8);
  expect(w.isKnown(near.x, near.y)).toBe(false);
  run(c, 1);
  for (const [x, y] of [[0, 0], [-9, -9], [9, 9]]) expect(w.isKnown(near.x + x, near.y + y)).toBe(true);
  expect(w.isKnown(far.x, far.y)).toBe(false);
});
