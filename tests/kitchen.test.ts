import { describe, expect, it } from 'vitest';
import { Colony, MOVE_COST } from '../src/sim/colony';
import { BUGS } from '../src/sim/bugs';
import { REGIONS } from '../src/sim/config';
import { WARNING } from '../src/sim/human';
import { beatIndex } from '../src/sim/story';
import { World } from '../src/sim/world';

const traits = ['tandem', 'sun', 'crop', 'trunk', 'bivouac', 'team', 'counting', 'mob', 'acid', 'medics', 'snap', 'bomb', 'super', 'depot'];
const packed = (more = {}) =>
  Colony.load({ v: 3, seed: 5, ants: 1500, food: 4e5, soil: 1e4, earned: 8e6, housing: 11, foodRate: 1000, chapter: beatIndex('moving'), offered: true, biscuit: 0, war: { health: 0 }, ranks: { queen: 5, jaws: 5, dig: 5, stride: 5, antennae: 5, soldier: 3 }, traits, ...more })!;
const settled = (more = {}) => {
  const c = packed();
  c.move();
  return Colony.load({ ...JSON.parse(JSON.stringify(c.save(0))), ...more })!;
};
const room = (seed = 3) => {
  const w = new World(seed, 'kitchen');
  w.setPopulation(200);
  return w;
};
const run = (w: World, seconds: number) => {
  for (let i = 0; i < seconds * 30; i++) w.step();
};

describe('the move', () => {
  it('takes everyone, costs food and leaves an income behind', () => {
    const c = packed();
    let told = 0;
    c.onMove = () => told++;
    expect(c.move()).toBe(true);
    expect(told).toBe(1);
    expect(c.food).toBeCloseTo(4e5 - MOVE_COST.kitchen);
    expect(c.world.region).toBe('kitchen');
    expect(c.world.count).toBe(1500);
    expect(c.world.bases).toHaveLength(1);
    expect(c.war).toBeUndefined();
    expect(c.dividend).toBeCloseTo(300);
    expect(c.move()).toBe(false);
  });
  it('cannot happen early or on credit', () => {
    expect(new Colony(1).move()).toBe(false);
    expect(packed({ food: MOVE_COST.kitchen - 1 }).move()).toBe(false);
    expect(packed({ chapter: beatIndex('landlord') }).move()).toBe(false);
  });
  it('is remembered by a save, income and all', () => {
    const c = settled({ chapter: beatIndex('automation'), offered: true, walks: 4 });
    expect(c.world.region).toBe('kitchen');
    expect(c.world.bases).toHaveLength(1);
    expect(c.war).toBeUndefined();
    expect(c.dividend).toBeCloseTo(300);
    expect(c.world.human?.walks).toBe(4);
    expect(c.world.bugs?.list.map((b) => b.type.id)).toContain('automation');
    const again = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
    expect(again.world.sources.map((s) => [s.x, s.y])).toEqual(c.world.sources.map((s) => [s.x, s.y]));
  });
  it('leaves saves from the yard in the yard', () => {
    const c = packed();
    expect(c.world.region).toBe('yard');
    expect(c.dividend).toBe(0);
    expect(c.war).toBeDefined();
  });
});

describe('the kitchen', () => {
  it('keeps food and ants between its walls', () => {
    const p = REGIONS.kitchen;
    for (const seed of [1, 2, 3]) {
      const w = room(seed);
      expect(w.sources.length).toBeGreaterThan(45);
      for (const s of w.sources) expect(s.x > p.west && s.x < p.east && s.y > p.north && s.y < p.south).toBe(true);
    }
    const w = room();
    run(w, 60);
    for (let i = 0; i < w.count; i++) expect(w.x[i] > p.west && w.x[i] < p.east && w.y[i] > p.north && w.y[i] < p.south).toBe(true);
  });
  it('has its own bugs, and the yard keeps its own', () => {
    for (const region of ['yard', 'kitchen'] as const) {
      const w = new World(4, region);
      w.setPopulation(100);
      const bugs = w.startBugs();
      bugs.kills = 40;
      w.reveal(0, 0, 200);
      run(w, 60);
      expect(bugs.list.length).toBeGreaterThan(0);
      for (const b of bugs.list) expect(BUGS[b.type.id].region ?? 'yard').toBe(region);
    }
  });
});

describe('the Human', () => {
  const under = (alarm: boolean) => {
    const w = room();
    w.traits.alarm = alarm;
    run(w, 5);
    w.startHuman();
    const h = w.human!;
    // Everybody stands where the shoe will come down.
    for (let i = 0; i < w.count; i++) {
      w.state[i] = 1;
      w.x[i] = w.px[i] = 60 + (i % 20) - 10;
      w.y[i] = w.py[i] = -30 + Math.floor(i / 20) - 5;
    }
    h.steps.push({ x: 60, y: -30, h: 0, left: true, at: w.time + WARNING, landed: false });
    run(w, WARNING + 0.2);
    return h.crushed;
  };
  it('flattens whoever is underneath, and the alarm saves most of them', () => {
    const slow = under(false);
    const quick = under(true);
    expect(slow).toBeGreaterThan(20);
    expect(quick).toBeLessThan(slow * 0.5);
  });
  it('comes back again and again, but never treads on the nest', () => {
    const w = room();
    w.startHuman();
    const h = w.human!;
    let seen = 0;
    for (let i = 0; i < 400 * 30; i++) {
      w.step();
      for (const s of h.steps) {
        seen++;
        expect(Math.hypot(s.x, s.y)).toBeGreaterThan(50);
      }
    }
    expect(seen).toBeGreaterThan(0);
    expect(h.walks).toBeGreaterThanOrEqual(3);
  });
});

describe('cleaning', () => {
  it('wipes scent, unless the marks are permanent', () => {
    const w = room();
    const at = w.scentCell(100, -100);
    w.scent[at] = 1;
    w.traits.marks = true;
    w.mop(100, -100, 8);
    expect(w.scent[at]).toBe(1);
    w.traits.marks = false;
    w.mop(100, -100, 8);
    expect(w.scent[at]).toBe(0);
  });
  it('is done by a robot that stays indoors, off the hole and on the move', () => {
    const w = room();
    const bugs = w.startBugs();
    bugs.openBoss();
    const b = bugs.list.find((k) => k.type.id === 'automation')!;
    const [x, y] = [b.x, b.y];
    let far = 0;
    for (let i = 0; i < 120 * 30; i++) {
      w.step();
      far = Math.max(far, Math.hypot(b.x - x, b.y - y));
      expect(Math.hypot(b.x, b.y)).toBeGreaterThan(27);
    }
    expect(far).toBeGreaterThan(80);
    b.hp = 0;
    run(w, 0.2);
    expect(bugs.evicted).toBe(true);
    expect(bugs.bossDown).toBe(100);
  });
  it('a Middle Manager eats a pile down', () => {
    const w = room();
    const s = [...w.sources].sort((a, b) => b.amount - a.amount)[0];
    const had = s.amount;
    for (let k = 0; k < 10; k++) w.graze(s.x, s.y, 5);
    expect(s.amount).toBeCloseTo(had - 50);
  });
});
