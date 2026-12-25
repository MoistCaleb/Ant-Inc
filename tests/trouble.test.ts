import { expect, it } from 'vitest';
import { Colony, LADDER } from '../src/sim/colony';
import { beatIndex } from '../src/sim/story';
import { LOAD } from '../src/sim/supply';
import { LESSON, REWARD, TROUBLE_COST, TROUBLES } from '../src/sim/trouble';
import type { RegionId } from '../src/sim/config';

const base = (over: object = {}) =>
  Colony.load({
    v: 4, seed: 5, region: 'space', dividend: 5e10, before: 2e14, ants: 1200, food: 1e14, soil: 1e4, earned: 4e14, housing: 13, diggers: 0.1, soldiers: 0.15, chapter: beatIndex('termites'), offered: false, biscuit: 0, foodRate: 8e10,
    ranks: { queen: 5, jaws: 5, dig: 5, stride: 10, antennae: 5, soldier: 8, size: 5, scaffold: 6, assembly: 8, drill: 8 }, traits: ['mob', 'acid', 'medics', 'snap', 'bomb', 'counting', 'marks', 'wings', 'armour', 'budding', 'bubble'],
    city: Array.from({ length: 26 }, (_, k) => (k < 9 ? 3 : 0)), ...over,
  })!;
const run = (c: Colony, seconds: number) => {
  for (let k = 0; k < seconds * 30; k++) c.step();
};
const copy = (c: Colony) => Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
/** Plays it the way a player would: send everybody after whoever is left. */
const sort = (c: Colony, at: RegionId, most = 420) => {
  let t = 0;
  for (; t < most && c.trouble; t += 5) {
    const { who } = TROUBLES[at]!;
    const list = c.world.bugs!.list.filter((b) => b.type.id === who);
    if (list.length && !c.world.strike) c.world.sendStrike(list.sort((p, q) => Math.hypot(p.x, p.y) - Math.hypot(q.x, q.y))[0]);
    run(c, 5);
  }
  return t;
};

const places = Object.keys(TROUBLES) as RegionId[];
it.each(places)('can be sorted out in a few minutes, and not at once: %s', (at) => {
  const c = base();
  const paid = c.paid;
  expect(c.bother(at)).toBe(true);
  // Its own goods stop as well.
  expect(c.paid).toBeCloseTo((paid - c.dividend * LOAD) * (1 - TROUBLE_COST), 0);
  expect(c.visit(at)).toBe(true);
  expect(c.scene).toBeDefined();
  const took = sort(c, at);
  expect(c.trouble).toBeUndefined();
  expect(took).toBeGreaterThan(15);
  expect(c.sorted).toBe(1);
  expect(c.paid).toBeCloseTo(paid + c.dividend * LESSON, 0);
  if (c.world.city) expect(c.world.city.taken).toBe(c.world.city.list.length);
}, 120000);

it('has something for every place we have left', () => {
  for (const at of LADDER.slice(0, -1)) expect(TROUBLES[at], at).toBeDefined();
});

it('turns up by itself, one at a time, and never where we are', () => {
  const c = base();
  const calls: string[] = [];
  c.onTrouble = (at) => calls.push(at);
  run(c, 245);
  expect(calls).toHaveLength(1);
  expect(c.trouble!.at).not.toBe('space');
  expect(c.bother('yard')).toBe(false);
  // Too early to have anything worth going back for.
  const early = base({ region: 'pantry', city: undefined, chapter: beatIndex('larder') });
  run(early, 260);
  expect(early.trouble).toBeUndefined();
}, 120000);

it('is dealt with by a manager, sooner by the right one, and without the bonus', () => {
  const time = (id: string) => {
    const c = base();
    c.appoint('yard', id);
    c.bother('yard');
    c.trouble!.work = 0.95;
    const had = c.sorted;
    let t = 0;
    for (; t < 100 && c.trouble; t++) run(c, 1);
    expect(c.sorted).toBe(had);
    return t;
  };
  const [right, wrong] = [time('stella'), time('zinnia')];
  expect(right).toBeLessThan(30);
  expect(wrong).toBeGreaterThan(right * 1.7);
  // Nobody there, nobody on it.
  const c = base();
  c.bother('yard');
  run(c, 20);
  expect(c.trouble!.work).toBe(0);
  // Overnight counts.
  c.appoint('yard', 'stella');
  c.awayFor(3600);
  run(c, 1);
  expect(c.trouble).toBeUndefined();
}, 120000);

it('pays a bonus and keeps income steady', () => {
  const c = base();
  c.bother('kitchen');
  c.visit('kitchen');
  c.world.bugs!.list.length = 0;
  const [food, rate] = [c.food, c.elsewhere];
  run(c, 0.1);
  expect(c.trouble).toBeUndefined();
  expect(c.food - food).toBeGreaterThan(rate * REWARD * 0.95);
  expect(c.foodRate).toBeLessThan(rate * 1.5);
});

it('survives a reload, half done, with no address lost for good', () => {
  const c = base();
  c.bother('moon');
  c.visit('moon');
  const { moon } = c.world;
  expect(moon!.taken).toBe(moon!.list.length - 5);
  for (const a of moon!.list.filter((k) => k.state === 'shut').slice(0, 2)) a.state = 'ours';
  run(c, 0.1);
  const d = copy(c);
  expect(d.trouble!.at).toBe('moon');
  expect(d.world.moon!.taken).toBe(moon!.list.length - 3);
  // Going home and back does not lose the ground we made, or the craters.
  d.visit('space');
  expect(d.divisions.moon!.city!.every((v) => v >= 3)).toBe(true);
  d.visit('moon');
  expect(d.world.moon!.taken).toBe(moon!.list.length - 3);
  // The same with somebody to see off.
  const e = base();
  e.bother('campus');
  e.visit('campus');
  e.world.bugs!.list.splice(0, 2);
  run(e, 0.1);
  const f = copy(e);
  expect(f.world.bugs!.list.filter((b) => b.type.id === 'replyall')).toHaveLength(4);
  // Nonsense in a save is ignored.
  const bad = JSON.parse(JSON.stringify(base().save(0)));
  for (const t of [{ at: 'space', left: 1 }, { at: 'nowhere' }, 7, null]) expect(Colony.load({ ...bad, trouble: t })!.trouble).toBeUndefined();
});
