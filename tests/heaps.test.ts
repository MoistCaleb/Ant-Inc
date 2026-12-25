import { expect, it } from 'vitest';
import { heaps } from '../src/render/heaps';

it('knows how high food is piled, and forgets it once it is eaten', () => {
  heaps.clear();
  const pieces = [[-40, 1.5, 30, 2], [-37, 0.8, 30, 1.5]];
  heaps.pile(1, 'full', -40, 30, 6, () => pieces);
  heaps.keep(new Set([1]));
  // On top of the lump, down to nothing at the edge, and no step anywhere that an ant would jump up.
  expect(heaps.at(-40, 30)).toBeGreaterThan(3);
  expect(heaps.at(-40, 30)).toBeLessThan(3.6);
  expect(heaps.at(-40, 35)).toBe(0);
  expect(heaps.at(0, 0)).toBe(0);
  for (let x = -45; x < -33; x += 0.05) expect(Math.abs(heaps.at(x + 0.05, 30) - heaps.at(x, 30))).toBeLessThan(0.25);
  // Lower once the top piece has gone.
  heaps.pile(1, 'less', -40, 30, 6, () => pieces.slice(1));
  heaps.keep(new Set([1]));
  expect(heaps.at(-40, 30)).toBe(0);
  expect(heaps.at(-37, 30)).toBeGreaterThan(1.5);
  heaps.keep(new Set());
  expect(heaps.at(-37, 30)).toBe(0);
});

it('has a biscuit that is flat on top and missing where it has been eaten', () => {
  heaps.clear();
  heaps.slab(2, 50, 0, 8, 1.6, 0.5);
  heaps.keep(new Set([2]));
  expect(heaps.at(54, 1)).toBeCloseTo(1.6);
  expect(heaps.at(46, 1)).toBe(0);
  expect(heaps.at(60, 0)).toBe(0);
});
