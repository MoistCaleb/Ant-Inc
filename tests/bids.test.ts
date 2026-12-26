import { expect, it } from 'vitest';
import { BIGGER, buyer, BUYERS, HAGGLE, HAGGLES, HEADS, NEXT_BID, terms } from '../src/sim/bids';
import { Colony, LADDER } from '../src/sim/colony';
import { MANAGERS } from '../src/sim/managers';
import { BEATS, beatIndex } from '../src/sim/story';

const routes = { yard: 'pantry', pantry: 'kitchen', city: 'yard', kitchen: 'street', street: 'country', country: 'earth', earth: 'campus', campus: 'moon' };
const managers = { yard: 'stella', kitchen: 'lou', pantry: 'mabel', street: 'heddie', city: 'sexton', country: 'paz', earth: 'magnus', campus: 'tandy', moon: 'brick' };
const base = (over: object = {}) =>
  Colony.load({
    v: 4, seed: 5, region: 'space', dividend: 5e10, before: 2e14, ants: 300, food: 1e12, soil: 1e4, earned: 4e14, housing: 13, diggers: 0.1, soldiers: 0.15, chapter: BEATS.length, offered: false, biscuit: 0, foodRate: 8e10,
    ranks: { soldier: 8 }, traits: ['mob', 'counting'], city: Array.from({ length: 26 }, () => 3), ...over,
  })!;
const run = (c: Colony, seconds: number) => {
  for (let k = 0; k < seconds * 30; k++) c.step();
};
const copy = (c: Colony, over: object = {}) => Colony.load({ ...JSON.parse(JSON.stringify(c.save(0))), ...over })!;

it('makes an offer once the story is over, and not before', () => {
  const c = base();
  let calls = 0;
  c.onBid = () => calls++;
  run(c, 40);
  expect(calls).toBe(1);
  expect(c.bid!.price).toBeGreaterThan(c.foodRate * terms(0).seconds * 0.8);
  expect(c.canBuyOut).toBe(false);
  expect(c.buyOut()).toBe(false);
  const early = base({ chapter: beatIndex('termites') });
  run(early, 40);
  expect(early.bid).toBeUndefined();
}, 60000);

it('can be turned round by a well-run chart, and makes everything bigger', () => {
  const c = base({ routes, managers, sorted: 4, bid: { price: 1e11, sorted: 4 } });
  expect(c.terms.filter((t) => t.have < t.need).map((t) => t.kind)).toEqual(['sorted']);
  c.sorted++;
  // Somewhere else is no place to sign.
  c.visit('kitchen');
  expect(c.buyOut()).toBe(false);
  c.visit('space');
  const { food, paid, foodRate, each } = c;
  const { value } = c.world.traits;
  expect(c.buyOut()).toBe(true);
  expect(c.food).toBeCloseTo(food - 1e11 * (1 - HAGGLE), -3);
  expect(c.paid).toBeCloseTo(paid * BIGGER, -3);
  expect(c.foodRate).toBeCloseTo(foodRate * BIGGER, -3);
  expect(c.world.traits.value).toBeCloseTo(value * BIGGER);
  expect(c.each).toBe(each * HEADS);
  expect(c.bid).toBeUndefined();
  // Income really is that much, and stays there.
  const from = c.earned;
  run(c, 20);
  expect((c.earned - from) / 20).toBeGreaterThan(paid * BIGGER * 0.95);
  expect(c.bid).toBeUndefined();
  run(c, NEXT_BID - 15);
  expect(c.bid).toBeDefined();
  expect(c.terms.map((t) => t.kind)).toContain('route');
}, 60000);

it('is still there after a reload, or a trip', () => {
  const c = base({ bought: 2, routes, managers, sorted: 7, bid: { price: 5e13, sorted: 6 } });
  const d = copy(c);
  expect(d.bought).toBe(2);
  expect(d.bid).toEqual(c.bid);
  expect(d.paid).toBeCloseTo(c.paid);
  expect(d.world.traits.value).toBeCloseTo(c.world.traits.value);
  c.visit('yard');
  const away = copy(c);
  expect(away.bought).toBe(2);
  expect(away.bid).toEqual(c.bid);
  expect(away.elsewhere).toBeCloseTo(c.elsewhere, -3);
  // Nobody gets to be bigger before the end of the story.
  expect(copy(c, { front: undefined, region: 'city', chapter: 80 }).bought).toBe(0);
  expect(copy(base(), { bought: -3, bid: 'x', nextBid: 'soon' }).bid).toBeUndefined();
});

it('asks for things that can be done', () => {
  // Enough of the right people for every place.
  const right = Object.entries(managers).filter(([at, id]) => LADDER.includes(at as never) && MANAGERS[id]);
  expect(right).toHaveLength(9);
  for (let n = 0; n < 12; n++) {
    const b = buyer(n);
    const t = terms(n);
    expect(t.people).toBeLessThanOrEqual(9);
    const c = base({ bought: n, routes: {}, managers, sorted: 9, bid: { price: 1, sorted: 0 } });
    // The longest line goes through eight places, starting from whoever she asks about, and still pays enough.
    const line = LONG[b.route?.from ?? 'yard']!;
    for (const [k, to] of Object.entries(line)) expect(c.send(k as never, to as never), `${k} to ${to}`).toBe(true);
    expect(c.terms.filter((x) => x.have < x.need).map((x) => x.kind), `round ${n}`).toEqual([]);
  }
  expect(new Set(BUYERS.map((b) => b.firm)).size).toBe(BUYERS.length);
});
const LONG: Partial<Record<string, Record<string, string>>> = {
  yard: { kitchen: 'street', campus: 'country', country: 'earth', earth: 'moon', pantry: 'kitchen', street: 'city', yard: 'pantry', city: 'campus' },
  country: { campus: 'moon', kitchen: 'street', street: 'country', country: 'earth', moon: 'kitchen', pantry: 'city', city: 'yard', earth: 'pantry' },
  moon: { moon: 'kitchen', earth: 'campus', street: 'country', kitchen: 'earth', campus: 'street', pantry: 'city', yard: 'pantry', country: 'yard' },
  pantry: { kitchen: 'street', pantry: 'kitchen', country: 'earth', city: 'yard', earth: 'campus', campus: 'moon', street: 'country', yard: 'pantry' },
  kitchen: { street: 'country', earth: 'campus', kitchen: 'earth', moon: 'kitchen', yard: 'pantry', campus: 'street', pantry: 'city', country: 'yard' },
};

it('gets cheaper the more trouble we sort out in person, up to a point', () => {
  const c = base({ routes, managers, sorted: 4, bid: { price: 1e12, sorted: 4 } });
  expect(c.asking).toBeCloseTo(1e12, -3);
  c.sorted += 2;
  expect(c.asking).toBeCloseTo(1e12 * (1 - 2 * HAGGLE), -3);
  c.sorted += 20;
  expect(c.asking).toBeCloseTo(1e12 * (1 - HAGGLES * HAGGLE), -3);
  c.straighten();
  expect(c.routes).toEqual({});
  expect(c.suppliersOf('space')).toHaveLength(9);
});
