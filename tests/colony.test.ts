import { expect, it } from 'vitest';
import { PERKS, RANKS, TRAITS } from '../src/sim/abilities';
import { Colony, OFFLINE_CAP } from '../src/sim/colony';
import { BEATS } from '../src/sim/story';
import { CFG } from '../src/sim/config';

const play = (c: Colony, seconds: number) => {
  for (let i = 0; i < seconds / CFG.dt; i++) c.step();
};

it('grows from one ant to a full nest, then stops at the housing cap', () => {
  const c = new Colony(7);
  while (!c.unlocked('digging') && c.played < 300) {
    play(c, 1);
    c.buyRank('queen');
  }
  expect(c.unlocked('digging')).toBe(true);
  play(c, 240);
  expect(c.world.count).toBe(10);
  expect(c.eggs.length).toBe(0);
  expect(c.digChamber()).toBe(true);
  play(c, 60);
  expect(c.world.count).toBeGreaterThan(10);
});

it('charges for things once, and refuses what it cannot afford', () => {
  const c = new Colony(1);
  c.chapter = BEATS.length;
  c.food = 7;
  expect(c.buyRank('jaws')).toBe(false);
  expect(c.buyRank('queen')).toBe(true);
  expect(c.food).toBe(1);
  expect(c.digChamber()).toBe(false);
  c.food = 1e16;
  for (const t of TRAITS) {
    expect(c.buyTrait(t.id)).toBe(true);
    expect(c.buyTrait(t.id)).toBe(false);
  }
  for (const r of RANKS) {
    while (c.buyRank(r.id));
    // Nobody has sold us the companies that these come with.
    expect(c.ranks[r.id]).toBe(PERKS.includes(r.id as never) ? 0 : r.max);
  }
  expect(c.food).toBeGreaterThanOrEqual(0);
});

it('survives a save and load, including after abilities are bought', () => {
  // Start from a loaded game at the end of the story, so everything the story opens is open.
  const c = Colony.load({ ...new Colony(4, 60).save(0), chapter: BEATS.length })!;
  c.food = 1e5;
  c.soil = 200;
  c.digChamber();
  c.buyRank('jaws');
  c.buyTrait('crop');
  c.diggers = 0.4;
  play(c, 20);
  const d = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
  expect(d.save(0)).toEqual(c.save(0));
  expect(d.world.traits).toEqual(c.world.traits);
});

it('rejects junk and repairs damaged saves', () => {
  for (const junk of [null, 5, 'x', {}, { v: 99 }]) expect(Colony.load(junk)).toBeUndefined();
  const c = Colony.load({ v: 1, food: 'lots', ants: -5, ranks: { jaws: 999 }, traits: ['laser'] })!;
  expect(c.food).toBe(0);
  expect(c.world.count).toBe(1);
  expect(c.ranks.jaws).toBe(10);
  expect(c.traits.size).toBe(0);
});

it('caps offline earnings and ignores clocks that ran backwards', () => {
  const c = new Colony(1);
  c.foodRate = 2;
  expect(c.awayFor(100).food).toBe(100);
  expect(c.awayFor(1e9).seconds).toBe(OFFLINE_CAP);
  expect(c.awayFor(-50).food).toBe(0);
  expect(c.awayFor(NaN).food).toBe(0);
});
