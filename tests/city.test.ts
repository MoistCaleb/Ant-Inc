import { expect, it } from 'vitest';
import { Colony } from '../src/sim/colony';
import { CITY } from '../src/sim/config';
import { beatIndex } from '../src/sim/story';
import { World } from '../src/sim/world';

const TRAITS = ['mob', 'acid', 'medics', 'snap', 'bomb', 'super', 'depot', 'counting', 'marks', 'alarm', 'grip', 'farm', 'sting', 'swarm', 'raft', 'propaganda', 'trunk'];
const held = (n: number) => Array.from({ length: 26 }, (_, k) => (k < n ? 3 : 0));
const city = (over: object = {}) => {
  const c = Colony.load({
    v: 3, seed: 5, region: 'city', dividend: 1000, before: 2e7, ants: 1500, food: 1e5, soil: 1e4, earned: 4e8, housing: 13, diggers: 0.1, soldiers: 0.15, chapter: beatIndex('brick'), offered: false, biscuit: 0,
    ranks: { queen: 5, jaws: 5, dig: 5, stride: 10, antennae: 5, soldier: 8, size: 5, scaffold: 3 }, traits: TRAITS, ...over,
  })!;
  c.world.reveal(0, 0, 420);
  return c;
};
const run = (c: Colony, seconds: number, done?: () => boolean) => {
  for (let k = 0; k < seconds * 30 && !done?.(); k++) c.step();
};

it('has 26 addresses, each with a clear door, and one of each that matters', () => {
  const w = new World(3, 'city');
  expect(w.city!.list.length).toBe(26);
  expect(w.sources.length).toBe(0);
  for (const a of w.city!.list) {
    expect(w.clear(a.dx, a.dy, 1)).toBe(true);
    expect(a.name).toBeTruthy();
  }
  for (const t of ['fire', 'police', 'tv', 'exchange'] as const) expect(w.city!.list.filter((a) => a.trade === t).length).toBe(1);
});

it('opens from the Street and pays what came before', () => {
  const c = city({ region: 'street', chapter: beatIndex('commute'), offered: true, food: 2e8, foodRate: 50000 });
  expect(c.move('commute')).toBe(true);
  expect(c.world.city).toBeDefined();
  expect(c.dividend).toBeGreaterThan(1000);
});

it('squads break the door, empty the building and keep it', () => {
  const c = city();
  const y = c.world.city!;
  const a = y.list[0];
  a.door = a.doorLeft = 3000;
  a.staff = 300;
  y.pick(a);
  run(c, 30, () => a.state === 'open');
  expect(a.state).toBe('open');
  run(c, 50, () => a.state === 'ours');
  expect(a.state).toBe('ours');
  expect(y.taken).toBe(1);
  expect(y.rent).toBe(a.rent);
  expect(y.target).not.toBe(a);
});

it('the Stock Exchange doubles the rent', () => {
  const y = city({ city: held(4) }).world.city!;
  const before = y.rent;
  const x = y.list.find((a) => a.trade === 'exchange')!;
  x.state = 'ours';
  expect(y.rent).toBe((before + x.rent) * 2);
});

it('City Hall only sends teams whose building it still has', () => {
  const c = city({ city: held(5), chapter: beatIndex('span') });
  const y = c.world.city!;
  expect(y.alarm).toBe(true);
  expect(y.owns('fire')).toBe(true);
  for (const a of y.list) if (a.trade === 'tv') a.state = 'ours';
  const seen = new Set<string>();
  run(c, 70, () => {
    for (const b of c.world.bugs!.list) if (b.type.city === 'team') seen.add(b.type.id);
    return seen.size > 0;
  });
  expect([...seen]).toEqual(['riot']);
});

it('a team gets to any address from any other', () => {
  const c = city({ ants: 1, city: held(26), traits: [], ranks: {} });
  const y = c.world.city!;
  const bugs = c.world.bugs!;
  for (const from of [CITY.hall, ...y.list.filter((a) => a.trade === 'fire' || a.trade === 'police')]) {
    for (const to of y.list) {
      bugs.list.length = 0;
      bugs.dispatch('riot', from.x, from.y + 40);
      const b = bugs.list[0];
      b.goal = to.id;
      to.hold = 1;
      // The longest way across is under 900 units at 12 to 20 a second.
      for (let k = 0; k < 60 * 30 && to.hold === 1; k++) bugs['stepCity'](b, 1 / 30);
      expect(to.hold, `${from.x},${from.y} to ${to.name}`).toBeLessThan(1);
    }
  }
});

it('hires security once nobody else is left, so the story can always go on', () => {
  const c = city({ ants: 4000, housing: 40, city: held(13), chapter: beatIndex('span') });
  const y = c.world.city!;
  for (const t of ['fire', 'police', 'tv'] as const) expect(y.owns(t)).toBe(true);
  run(c, 120, () => y.repelled > 0);
  expect(c.world.bugs!.met.has('security')).toBe(true);
  expect(y.repelled).toBeGreaterThan(0);
});

it('an unguarded address is lost, and its branch closes without losing anybody', () => {
  const c = city({ city: held(3), traits: [...TRAITS, 'budding'] });
  const w = c.world;
  expect(w.bases.length).toBe(4);
  run(c, 5);
  const a = w.city!.list[1];
  const last = w.bases[3];
  w.city!.press(a, CITY.holdOut + 1);
  expect(a.state).toBe('shut');
  expect(w.bases.length).toBe(3);
  expect(w.bases[2]).toBe(last);
  for (let i = 0; i < w.count; i++) expect(w.base[i]).toBeLessThan(3);
  run(c, 5);
  for (let i = 0; i < w.count; i++) expect(Number.isFinite(w.x[i] + w.y[i])).toBe(true);
});

it('everything on wheels keeps to the streets', () => {
  const c = city({ ants: 50 });
  const lane = (v: number) => Math.abs(((((v % 80) + 80) % 80) - 40));
  let seen = 0;
  run(c, 40, () => {
    for (const b of c.world.bugs!.list) {
      seen++;
      expect(Math.min(lane(b.x), lane(b.y))).toBeLessThan(1);
    }
    return false;
  });
  expect(seen).toBeGreaterThan(1000);
});

it('remembers doors, people inside, and who holds what', () => {
  const c = city({ city: [3, 1.5, 0.25, 3], repelled: 6, chapter: beatIndex('span') });
  const again = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
  const y = again.world.city!;
  expect(y.taken).toBe(2);
  expect(y.list[1].state).toBe('open');
  expect(y.inside(y.list[1])).toBeCloseTo(0.5, 2);
  expect(y.list[2].doorLeft / y.list[2].door).toBeCloseTo(0.75, 2);
  expect(y.repelled).toBe(6);
  expect(y.alarm).toBe(true);
});
