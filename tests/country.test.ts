import { expect, it } from 'vitest';
import { Colony } from '../src/sim/colony';
import { CITY } from '../src/sim/config';
import { CAPITAL } from '../src/sim/country';
import { beatIndex } from '../src/sim/story';
import { World } from '../src/sim/world';

const TRAITS = ['mob', 'acid', 'medics', 'snap', 'bomb', 'super', 'depot', 'counting', 'marks', 'alarm', 'grip', 'farm', 'sting', 'swarm', 'raft', 'propaganda', 'trunk', 'bridges'];
const ours = (...ids: number[]) => Array.from({ length: 25 }, (_, k) => (ids.includes(k) ? 4 : 0));
const nation = (over: object = {}) => {
  const c = Colony.load({
    v: 4, seed: 5, region: 'country', dividend: 1000, before: 2e7, ants: 1500, food: 1e9, soil: 1e4, earned: 4e9, housing: 13, diggers: 0.1, soldiers: 0.15, chapter: beatIndex('dusty'), offered: false, biscuit: 0,
    ranks: { queen: 5, jaws: 5, dig: 5, stride: 10, antennae: 5, soldier: 8, size: 5, scaffold: 3 }, traits: TRAITS, ...over,
  })!;
  c.world.reveal(0, 0, 420);
  return c;
};
const run = (c: Colony, seconds: number, done?: () => boolean) => {
  for (let k = 0; k < seconds * 30 && !done?.(); k++) c.step();
};

it('has 538 votes, roads that miss other towns, and clear ground at every gate', () => {
  const w = new World(3, 'country');
  const y = w.country!;
  expect(y.list.reduce((n, a) => n + a.votes, 0)).toBe(538);
  for (const a of y.list) expect(w.clear(a.dx, a.dy, 1), a.name).toBe(true);
  const at = (k: number) => y.nodes[k] ?? { x: 0, y: 0 };
  for (const [p, q] of y.roads) {
    const [a, b] = [at(p), at(q)];
    for (const r of w.rocks) {
      if ([a, b].some((n) => n.x === r.x && n.y === r.y)) continue;
      const t = Math.max(0, Math.min(1, ((r.x - a.x) * (b.x - a.x) + (r.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2)));
      expect(Math.hypot(a.x + (b.x - a.x) * t - r.x, a.y + (b.y - a.y) * t - r.y), `${p}-${q} and a ${r.thing}`).toBeGreaterThan(r.r + 6);
    }
  }
});

it('opens from the City, after 22 addresses', () => {
  const c = nation({ region: 'city', chapter: beatIndex('nationwide'), offered: true, food: 1.2e9, foodRate: 900000, city: Array(26).fill(3) });
  expect(c.world.country).toBeUndefined();
  expect(c.move('nationwide')).toBe(true);
  expect(c.world.country).toBeDefined();
  expect(c.dividend).toBeGreaterThan(200000);
});

it('only goes next door', () => {
  const y = nation().world.country!;
  expect(y.pick(y.list[8])).toBe(false);
  expect(y.pick(y.list[2])).toBe(true);
  y.list[2].state = 'ours';
  expect(y.pick(y.list[8])).toBe(true);
});

it('takes a city by force: quick, unpopular, and paid at half to begin with', () => {
  const c = nation();
  const y = c.world.country!;
  const a = y.list[0];
  a.door = a.doorLeft = 3000;
  a.staff = 200;
  y.pick(a);
  const liked = y.approval;
  run(c, 90, () => a.state === 'ours');
  expect(a.state).toBe('ours');
  expect(y.approval).toBeLessThan(liked - 0.04);
  expect(y.pays(a)).toBeCloseTo(a.rent / 2, -2);
});

it('wins a city over: it costs food, pays in full, and people like it', () => {
  const c = nation();
  const y = c.world.country!;
  const a = y.list[0];
  a.door = a.doorLeft = 3000;
  y.approach = 'campaign';
  y.pick(a);
  const [liked, food] = [y.approval, c.food];
  run(c, 90, () => a.state === 'ours');
  expect(a.state).toBe('ours');
  expect(y.approval).toBeGreaterThan(liked);
  expect(c.food).toBeLessThan(food);
  expect(y.pays(a)).toBe(a.rent);
});

it('runs no campaign without food for lunch', () => {
  const c = nation({ food: 0, dividend: 0 });
  const y = c.world.country!;
  y.approach = 'campaign';
  y.pick(y.list[0]);
  run(c, 20);
  expect(y.list[0].poll).toBeLessThan(0.05);
  expect(c.food).toBeGreaterThanOrEqual(0);
});

it('pays nothing from cities our roads miss, unless they are sewn on', () => {
  const y = nation({ city: ours(2, 8, 20) }).world.country!;
  const before = y.rent;
  y.press(y.list[2], CITY.holdOut + 1);
  expect(y.list[8].cut && y.list[20].cut).toBe(true);
  expect(y.rent).toBe(0);
  y['world'].traits.stitched = true;
  expect(y.rent).toBeCloseTo((before - y.list[2].rent) / 2, 0);
});

it('the government gets from any base to any city, by road', () => {
  const c = nation({ ants: 1, traits: [], ranks: {}, city: ours(...Array(25).keys()) });
  const y = c.world.country!;
  const bugs = c.world.bugs!;
  for (const from of [CAPITAL, 9])
    for (const to of y.list) {
      bugs.list.length = 0;
      bugs.dispatch('convoy', 0, 0, from);
      const b = bugs.list[0];
      b.goal = to.id;
      to.hold = 1;
      for (let k = 0; k < 90 * 30 && to.hold === 1; k++) bugs['stepCity'](b, 1 / 30);
      expect(to.hold, `${from} to ${to.name}`).toBeLessThan(1);
    }
});

it('the Big White House stays near the capital', () => {
  const c = nation({ ants: 1, chapter: beatIndex('inauguration') });
  const b = c.world.bugs!.list.find((k) => k.type.boss)!;
  const home = c.world.country!.nodes[CAPITAL];
  run(c, 90, () => {
    expect(Math.hypot(b.x - home.x, b.y - home.y)).toBeLessThan(115);
    return false;
  });
});

it('candidates win over the neighbours by themselves, and a quorum is enough', () => {
  const c = nation({ ants: 1, city: ours(2), traits: ['candidates', 'quorum'], ranks: {} });
  const y = c.world.country!;
  run(c, 300, () => y.taken > 1);
  expect(y.taken).toBeGreaterThan(1);
});

it('remembers everything, and pays in full for time away with a living larder', () => {
  const c = nation({ city: [4.5, 0.25, 1.5, -0.3], approval: 0.31, campaign: true, repelled: 4, chapter: beatIndex('harper'), foodRate: 1000 });
  const y = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!.world.country!;
  expect(y.taken).toBe(1);
  expect(y.list[0].grudge).toBeCloseTo(0.5, 1);
  expect(y.list[2].state).toBe('open');
  expect(y.list[3].poll).toBeCloseTo(0.3, 2);
  expect([y.approval, y.approach, y.repelled, y.alarm]).toEqual([0.31, 'campaign', 4, true]);
  const half = c.awayFor(100).food;
  c.traits.add('larder');
  expect(c.awayFor(100).food).toBeCloseTo(half * 2, 0);
});
