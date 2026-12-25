import { expect, it } from 'vitest';
import { Colony } from '../src/sim/colony';
import type { BugKind } from '../src/sim/bugs';
import type { RegionId } from '../src/sim/config';
import { beatIndex } from '../src/sim/story';

const TRAITS = ['mob', 'medics', 'snap', 'bomb', 'counting', 'marks', 'grip', 'bubble', 'wings'];
const base = (region: RegionId, chapter: string, city: number, over: object = {}) => {
  const c = Colony.load({
    v: 4, seed: 5, region, ants: 700, food: 1e9, earned: 1e9, housing: 12, diggers: 0, soldiers: 0.4, chapter: beatIndex(chapter), offered: false, biscuit: 0,
    ranks: { stride: 6, soldier: 4 }, traits: TRAITS, city: Array(city).fill(3), ...over,
  })!;
  c.world.reveal(0, 0, 400);
  for (let k = 0; k < 20 * 30; k++) c.step();
  return c;
};

/** Leans somebody unbeatable on an address, and sees how the guards get on. */
const siege = (region: RegionId, chapter: string, city: number, kind: BugKind) => {
  const c = base(region, chapter, city);
  const w = c.world;
  w.city!.alarm = false;
  // The far side of the building from the nest: the front door faces south, so something to the north.
  const a = w.city!.list.filter((k) => Math.abs(k.x) < 60 && k.y < -40).sort((p, q) => q.y - p.y)[0] ?? w.city!.list[0];
  // Nobody else to chase.
  w.bugs!.list.length = 0;
  w.bugs!.dispatch(kind, a.x, a.y - w.city!.radius - 12);
  const b = w.bugs!.list.at(-1)!;
  b.goal = a.id;
  let close = 0;
  let all = 0;
  let stuck = 0;
  const from = new Float32Array(w.count * 2);
  for (let k = 0; k < 45 * 30; k++) {
    b.hp = b.max;
    w.health.fill(1);
    a.hold = 1;
    // Stays round the back, whatever it would rather do.
    b.x = a.x;
    b.y = a.y - w.city!.radius - 8;
    c.step();
    if (k < 35 * 30 || k % 15) continue;
    for (let i = 0; i < w.count; i++) {
      if (!w.isSoldier(i) || !w.exposed(i)) continue;
      const d = Math.hypot(w.x[i] - b.x, w.y[i] - b.y) - b.type.radius;
      all++;
      if (d < 3) close++;
      else if (Math.hypot(w.x[i] - from[i * 2], w.y[i] - from[i * 2 + 1]) < 0.3) stuck++;
      from[i * 2] = w.x[i];
      from[i * 2 + 1] = w.y[i];
    }
  }
  return { close: close / all, stuck: stuck / all };
};

it('gets guards round a building to whoever is behind it', () => {
  for (const s of [siege('moon', 'compass', 24, 'tenants'), siege('space', 'queens', 26, 'termites'), siege('city', 'mayor', 26, 'riot')]) {
    expect(s.close).toBeGreaterThan(0.6);
    expect(s.stuck).toBeLessThan(0.1);
  }
});

it('surrounds an enemy instead of queueing up on one side', () => {
  const c = base('moon', 'compass', 0);
  const w = c.world;
  w.bugs!.dispatch('tenants', 0, 0);
  const b = w.bugs!.list.at(-1)!;
  for (let k = 0; k < 14 * 30; k++) {
    b.hp = b.max;
    w.health.fill(1);
    b.x = 34;
    b.y = 0;
    c.step();
  }
  const sides = Array(8).fill(0);
  for (let i = 0; i < w.count; i++) {
    if (!w.isSoldier(i) || !w.exposed(i) || Math.hypot(w.x[i] - b.x, w.y[i] - b.y) > b.type.radius + 3) continue;
    sides[Math.floor(((Math.atan2(w.y[i] - b.y, w.x[i] - b.x) + Math.PI) / (Math.PI * 2)) * 8) % 8]++;
  }
  const n = sides.reduce((p, q) => p + q, 0);
  expect(n).toBeGreaterThan(40);
  expect(Math.min(...sides), sides.join()).toBeGreaterThan(n * 0.05);
});

it('puts up a depot that staff walk round, with no food stuck under it', () => {
  const c = Colony.load({
    v: 4, seed: 5, region: 'yard', ants: 1500, food: 1e6, earned: 1e6, housing: 12, diggers: 0, soldiers: 0, chapter: beatIndex('landlord'), offered: false, biscuit: 0,
    ranks: { stride: 6 }, traits: ['team', 'super', 'counting', 'depot'],
  })!;
  const w = c.world;
  expect(w.depot).toBeDefined();
  const walls = w.rocks.filter((k) => k.thing === 'building');
  expect(walls).toHaveLength(3);
  // A crumb dropped on the roof is still there for somebody to fetch.
  (w as unknown as { addSource(x: number, y: number, n: number): void }).addSource(0, -214, 300);
  for (const s of w.sources) for (const k of walls) expect(Math.hypot(s.x - k.x, s.y - k.y)).toBeGreaterThan(k.r + 1);
  let inside = 0;
  for (let k = 0; k < 150 * 30; k++) {
    c.step();
    if (k % 30) continue;
    for (let i = 0; i < w.count; i++) if (w.exposed(i) && walls.some((r) => Math.hypot(w.x[i] - r.x, w.y[i] - r.y) < r.r - 0.5)) inside++;
  }
  expect(inside).toBeLessThan(5);
  expect(w.depotDelivered).toBeGreaterThan(0);
});

it('knows what is closest and dangerous, everywhere', () => {
  for (const [region, chapter] of [['kitchen', 'paw'], ['street', 'agency']] as [RegionId, string][]) {
    const c = base(region, chapter, 0, { bugs: { kills: 50, eaten: 0, evicted: false, depot: 0, surveys: 0 } });
    const w = c.world;
    c.soldiers = 0.6;
    expect(c.soldiers, region).toBeGreaterThan(0.5);
    for (const b of w.bugs!.list) w.reveal(b.x, b.y, 10);
    const foe = w.bugs!.threat(0, 0);
    expect(foe, region).toBeDefined();
    expect(foe!.type.bite).toBeGreaterThan(0);
  }
});
