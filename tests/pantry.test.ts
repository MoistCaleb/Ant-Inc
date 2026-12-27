import { describe, expect, it } from 'vitest';
import { BUGS } from '../src/sim/bugs';
import { Colony, MOVE_COST } from '../src/sim/colony';
import { CFG, REGIONS, TUB } from '../src/sim/config';
import { WARNING } from '../src/sim/human';
import { beatIndex } from '../src/sim/story';
import { State, World } from '../src/sim/world';

const run = (w: World, seconds: number) => {
  for (let i = 0; i < seconds / CFG.dt; i++) w.step();
};
const room = (seed = 3, size = 1) => {
  const w = new World(seed, 'pantry');
  w.traits.size = size;
  w.setPopulation(200);
  return w;
};
const ranks = { queen: 5, jaws: 5, dig: 5, stride: 5, antennae: 5, soldier: 3 };
const ready = (more = {}) =>
  Colony.load({ v: 4, seed: 5, region: 'kitchen', dividend: 400, before: 1e6, ants: 2500, food: 3e6, soil: 1e4, earned: 2e7, housing: 12, foodRate: 2400, chapter: beatIndex('larder'), offered: true, biscuit: 0, ranks, traits: ['counting', 'mob', 'grip'], ...more })!;

describe('moving into the pantry', () => {
  it('adds the kitchen to the divisions that pay', () => {
    const c = ready();
    expect(c.move('enter')).toBe(true);
    expect(c.world.region).toBe('pantry');
    expect(c.world.count).toBe(2500);
    expect(c.food).toBeCloseTo(3e6 - MOVE_COST.pantry);
    expect(c.dividend).toBeCloseTo(400 + 2000 * 0.3);
    expect(c.move('enter')).toBe(false);
    const again = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
    expect(again.world.region).toBe('pantry');
    expect(again.dividend).toBeCloseTo(c.dividend);
  });
  it('cannot be done from the yard, or by the wrong door', () => {
    expect(ready({ region: 'yard' }).move('move')).toBe(false);
    expect(ready({ food: MOVE_COST.pantry - 1 }).move('enter')).toBe(false);
    expect(ready({ chapter: beatIndex('human') }).move('enter')).toBe(false);
  });
  it('keeps food between its walls and leaves the tub alone', () => {
    const p = REGIONS.pantry;
    for (const seed of [1, 2, 3]) {
      const w = room(seed);
      expect(w.sources.length).toBeGreaterThan(30);
      for (const s of w.sources) {
        expect(s.x > p.west && s.x < p.east && s.y > p.north && s.y < p.south).toBe(true);
        expect(Math.hypot(s.x - TUB.x, s.y - TUB.y)).toBeGreaterThan(TUB.r);
      }
    }
  });
});

describe('growing', () => {
  it('makes ants bigger, stronger and harder to hurt, and is saved', () => {
    const c = ready({ region: 'pantry', chapter: beatIndex('magnus'), food: 1e8 });
    const { carry } = c.world.traits;
    for (let k = 0; k < 5; k++) expect(c.buyRank('size')).toBe(true);
    expect(c.buyRank('size')).toBe(false);
    expect(c.world.traits.size).toBeCloseTo(2.5);
    expect(c.world.traits.carry).toBeCloseTo(carry * 2.5);
    expect(Colony.load(JSON.parse(JSON.stringify(c.save(0))))!.world.traits.size).toBeCloseTo(2.5);
  });
  it('lets staff get up again after the paw', () => {
    const under = (size: number) => {
      const w = room(3, size);
      run(w, 3);
      w.startHuman();
      const h = w.human!;
      expect(h.paw).toBe(true);
      for (let i = 0; i < w.count; i++) {
        w.state[i] = State.CarryHome;
        w.x[i] = w.px[i] = 60 + (i % 20) * 0.2;
        w.y[i] = w.py[i] = -30;
      }
      h.steps.push({ x: 60, y: -30, h: 0, left: true, at: w.time + WARNING, landed: false });
      run(w, WARNING + 0.2);
      return h.crushed;
    };
    expect(under(1)).toBeGreaterThan(20);
    expect(under(2.2)).toBe(0);
  });
});

describe('the locals', () => {
  it('are all pantry pests', () => {
    const w = room();
    const bugs = w.startBugs();
    bugs.kills = 40;
    w.reveal(0, 0, 200);
    run(w, 40);
    expect(bugs.list.length).toBeGreaterThan(3);
    for (const b of bugs.list) expect(BUGS[b.type.id].region).toBe('pantry');
  });
  it('include a Chairman that naps, wakes, and can be unseated', () => {
    const w = room();
    const bugs = w.startBugs();
    bugs.openBoss();
    const b = bugs.list.find((k) => k.type.id === 'chairman')!;
    let [slept, awake] = [0, 0];
    for (let i = 0; i < 60 / CFG.dt; i++) {
      const at = [b.x, b.y];
      w.step();
      if (b.asleep) {
        slept++;
        expect([b.x, b.y]).toEqual(at);
      } else awake++;
    }
    expect(slept).toBeGreaterThan(300);
    expect(awake).toBeGreaterThan(300);
    b.hp = 0;
    run(w, 0.2);
    expect(bugs.bossDown).toBe(100);
  });
  it('sends the paw away once the whole cat turns up', () => {
    const at = (id: string) => Colony.load({ ...JSON.parse(JSON.stringify(ready().save(0))), region: 'pantry', chapter: beatIndex(id), offered: true })!;
    expect(at('paz').world.human?.paw).toBe(true);
    expect(at('chairman').world.human).toBeUndefined();
    expect(at('chairman').world.bugs!.list.some((b) => b.type.id === 'chairman')).toBe(true);
  });
});
