import { expect, it } from 'vitest';
import { autoplay } from '../scripts/autoplay';
import { PERKS, RANKS, TRAITS } from '../src/sim/abilities';
import { Colony } from '../src/sim/colony';
import { CFG } from '../src/sim/config';
import { BEATS, beatIndex, introducedBy } from '../src/sim/story';

const second = (c: Colony) => {
  for (let i = 0; i < 1 / CFG.dt; i++) c.step();
};

it('introduces every ability exactly once', () => {
  // Those that come with a company we buy have their own way in.
  for (const a of [...RANKS, ...TRAITS].filter((k) => !PERKS.includes(k.id as never))) {
    expect(introducedBy(a.id), a.id).toBeGreaterThan(0);
    expect(BEATS.filter((b) => JSON.stringify(b.offer)?.includes(`"${a.id}"`)).length, a.id).toBe(1);
  }
});

it('offers one new thing at a time, in order, with memos', () => {
  const c = new Colony(3);
  const memos: string[] = [];
  c.onMemo = (b) => memos.push(b.id);
  const all = [...RANKS, ...TRAITS];
  let known = all.filter((a) => c.unlocked(a.id)).length;
  expect(known).toBe(0);
  while (c.played < 900) {
    second(c);
    autoplay(c);
    const n = all.filter((a) => c.unlocked(a.id)).length;
    expect(n - known).toBeLessThanOrEqual(1);
    known = n;
  }
  expect(known).toBeGreaterThanOrEqual(5);
  expect(memos).toEqual(BEATS.slice(0, memos.length).map((b) => b.id));
});

it('brings trouble with a visitor and ends it when the offer is taken', () => {
  const c = new Colony(2, 60);
  c.chapter = beatIndex('rufus');
  const normal = c.hatchSeconds;
  while (!c.offered && c.played < 60) second(c);
  expect(c.weather).toBe('cold');
  expect(c.hatchSeconds).toBe(normal * 2);
  c.food = 1e4;
  expect(c.buyTrait('sun')).toBe(true);
  second(c);
  expect(c.weather).toBe('clear');
  expect(c.beat!.id).toBe('headhunters');
});

it('drops a biscuit that only teams can move, keeps its size through a save, and ends the act', () => {
  let c = new Colony(5, 700);
  c.chapter = beatIndex('lou');
  while (!c.offered && c.played < 60) second(c);
  const whole = c.biscuit!.amount;
  for (let i = 0; i < 40; i++) second(c);
  expect(c.biscuit!.amount).toBe(whole);
  c.food = 1e6;
  expect(c.buyTrait('team')).toBe(true);
  while (c.biscuitLeft > 50 && c.played < 400) second(c);
  const left = c.biscuitLeft;
  expect(left).toBeGreaterThan(40);
  expect(left).toBeLessThanOrEqual(50);
  c = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
  expect(c.biscuitLeft).toBe(left);
  while (c.beat!.id === 'house' && c.played < 1200) second(c);
  expect(c.beat!.id).toBe('rivals');
  expect(c.biscuitLeft).toBe(0);
});

it('picks the story up sensibly for saves made before it existed', () => {
  const c = Colony.load({ v: 1, ants: 90, housing: 5, ranks: { queen: 2, jaws: 2 }, traits: ['tandem'], diggers: 0.2 })!;
  expect(c.beat!.id).toBe('sexton');
  expect(c.unlocked('jaws')).toBe(true);
  expect(c.unlocked('sun')).toBe(false);
});
