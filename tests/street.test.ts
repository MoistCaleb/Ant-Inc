import { expect, it } from 'vitest';
import { BUGS } from '../src/sim/bugs';
import { Colony } from '../src/sim/colony';
import { STREET } from '../src/sim/config';
import { beatIndex } from '../src/sim/story';
import { State, World } from '../src/sim/world';

const TRAITS = ['mob', 'acid', 'medics', 'snap', 'bomb', 'super', 'depot', 'counting', 'marks', 'alarm', 'grip', 'farm', 'sting'];
const street = (over: object = {}) => {
  const c = Colony.load({
    v: 4, seed: 5, region: 'street', dividend: 1000, before: 2e7, ants: 1500, food: 1e5, soil: 1e4, earned: 4e7, housing: 12, diggers: 0.1, soldiers: 0.1, chapter: beatIndex('raya'), offered: false, biscuit: 0,
    ranks: { queen: 5, jaws: 5, dig: 5, stride: 5, antennae: 5, soldier: 5, size: 5 }, traits: TRAITS, ...over,
  })!;
  c.world.reveal(0, 0, 330);
  return c;
};
const run = (c: Colony, seconds: number, each?: () => void) => {
  for (let k = 0; k < seconds * 30; k++) {
    c.step();
    each?.();
  }
};

it('has no food lying about and leaves every front door clear', () => {
  const w = new World(3, 'street');
  expect(w.sources.length).toBe(0);
  for (const [x, y] of STREET.doors) for (const r of w.rocks) expect(Math.hypot(r.x - x, r.y - y)).toBeGreaterThan(r.r + 6);
  for (const r of w.rocks) expect(r.y < STREET.road[0] || r.y > STREET.road[1]).toBe(true);
});

it('opens from the pantry once everybody has grown', () => {
  const c = street({ region: 'pantry', chapter: beatIndex('outside'), offered: true, food: 2e7 });
  expect(c.move('outside')).toBe(true);
  expect(c.world.region).toBe('street');
  expect(c.world.traffic).toBeDefined();
  expect(c.dividend).toBeGreaterThanOrEqual(1000);
});

it('staff catch humans, carry them home whole and get paid', () => {
  const c = street();
  const food = c.earned;
  let carried = 0;
  run(c, 80, () => (carried = Math.max(carried, c.world.hauls.filter((h) => h.who).length)));
  expect(carried).toBeGreaterThan(0);
  expect(c.world.bugs!.kills).toBeGreaterThan(0);
  expect(c.earned - food).toBeGreaterThan(80 * 1000 + BUGS.commuter.food);
});

it('keeps people coming for as long as it takes', () => {
  const c = street({ ants: 300 });
  run(c, 90);
  expect(c.world.bugs!.list.filter((b) => b.type.person).length).toBeGreaterThan(2);
  expect(c.world.bugs!.list.length).toBeLessThan(22);
  for (const b of c.world.bugs!.list) expect(Number.isFinite(b.x + b.y)).toBe(true);
});

it('ten staff in the road stop a car, and the driver gets out', () => {
  const c = street({ ants: 200 });
  const w = c.world;
  const { traffic } = w;
  traffic!.cars.push({ id: 99, x: -40, px: -40, y: STREET.lanes[1], dir: 1, speed: 0, color: 0, held: 0, driver: true });
  const people = w.bugs!.list.length;
  for (let k = 0; k < 120; k++) {
    for (let i = 0; i < 14; i++) {
      w.state[i] = State.Search;
      w.x[i] = -18 + i * 0.4;
      w.y[i] = STREET.lanes[1];
    }
    traffic!.step(1 / 30);
  }
  expect(traffic!.stopped).toBe(1);
  expect(w.bugs!.list.length).toBe(people + 1);
  expect(traffic!.cars.find((k) => k.id === 99)!.driver).toBe(false);
});

it('a human nobody is holding any more gets up and runs', () => {
  const c = street({ ants: 20 });
  const w = c.world;
  w.bugs!.list.length = 0;
  w.hauls.push({ who: 'jogger', x: 90, y: -60, px: 90, py: -60, h: 0, kind: 0, load: 10, base: 0, members: [], wait: 0, moving: true });
  w.step();
  expect(w.hauls.length).toBe(0);
  expect(w.bugs!.list.some((b) => b.type.id === 'jogger' && b.scared > 0)).toBe(true);
});

it('remembers the Street through a save', () => {
  const c = street({ walks: 7, ranks: { size: 5, neck: 3 }, traits: [...TRAITS, 'swarm', 'raft', 'propaganda'] });
  const again = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
  expect(again.world.region).toBe('street');
  expect(again.world.traffic!.stopped).toBe(7);
  expect(again.world.traits).toMatchObject({ swarm: true, raft: true, propaganda: true, neck: 1.75 });
});
