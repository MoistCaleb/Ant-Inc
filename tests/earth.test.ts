import { expect, it } from 'vitest';
import { BUOYS, land, LANES } from '../src/sim/atlas';
import { Colony } from '../src/sim/colony';
import { EARTH } from '../src/sim/config';
import { beatIndex } from '../src/sim/story';
import { World } from '../src/sim/world';

const TRAITS = ['mob', 'acid', 'medics', 'snap', 'bomb', 'super', 'depot', 'counting', 'marks', 'alarm', 'grip', 'farm', 'sting', 'swarm', 'raft', 'propaganda', 'trunk', 'bridges', 'candidates', 'stitched', 'larder'];
const ours = (...ids: number[]) => Array.from({ length: 32 }, (_, k) => (ids.includes(k) ? 3 : 0));
const span = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
const globe = (over: object = {}) => {
  const c = Colony.load({
    v: 4, seed: 5, region: 'earth', dividend: 1e7, before: 2e10, ants: 1500, food: 1e10, soil: 1e4, earned: 4e10, housing: 13, diggers: 0.1, soldiers: 0.15, chapter: beatIndex('stowaway'), offered: false, biscuit: 0,
    ranks: { queen: 5, jaws: 5, dig: 5, stride: 10, antennae: 5, soldier: 8, size: 5, scaffold: 6, honeydew: 4 }, traits: TRAITS, ...over,
  })!;
  c.world.reveal(0, 0, 420);
  return c;
};
const run = (c: Colony, seconds: number, done?: () => boolean) => {
  for (let k = 0; k < seconds * 30 && !done?.(); k++) c.step();
};

it('has eight billion people, every country on dry land, and every shipping lane at sea', () => {
  const w = new World(3, 'earth');
  const e = w.earth!;
  expect(e.list.reduce((n, a) => n + a.votes, 0) * 20e6).toBe(8e9);
  for (const a of e.list) {
    expect(land(a.x, a.y), a.name).toBe(true);
    expect(w.clear(a.dx, a.dy, 1), a.name).toBe(true);
  }
  for (const [p, q] of LANES)
    for (let k = 0; k <= 40; k++) expect(land(BUOYS[p][0] + ((BUOYS[q][0] - BUOYS[p][0]) * k) / 40, BUOYS[p][1] + ((BUOYS[q][1] - BUOYS[p][1]) * k) / 40), `lane ${p}-${q}`).toBe(false);
});

it('opens from Antmerica, after 18 cities, and pays what came before', () => {
  const c = globe({ region: 'country', chapter: beatIndex('worldwide'), offered: true, foodRate: 2e7, city: Array(25).fill(3) });
  expect(c.world.earth).toBeUndefined();
  expect(c.move('worldwide')).toBe(true);
  expect(c.world.earth).toBeDefined();
  expect(c.dividend).toBeGreaterThan(5e6);
});

it('needs ships for the far side of the world and coats for the bottom of it, and nothing else', () => {
  for (const freight of [0, 1]) {
    const c = globe({ ranks: { stride: 10, freight }, traits: [...TRAITS, 'antifreeze'] });
    const e = c.world.earth!;
    for (let more = true; more; ) {
      more = false;
      for (const a of e.list) if (a.state !== 'ours' && e.reachable(a)) {
        a.state = 'ours';
        more = true;
      }
    }
    const left = e.list.filter((a) => a.state !== 'ours').map((a) => a.name);
    if (freight) expect(left).toEqual([]);
    else expect(left).toContain('Japant');
  }
  const bare = globe({ city: ours(...span(0, 28)) }).world.earth!;
  expect(bare.pick(bare.list[30])).toBe(false);
});

it('leans on a border until it opens, then carries everybody home', () => {
  const c = globe();
  const a = c.world.earth!.list[0];
  a.door = a.doorLeft = 3000;
  a.staff = 200;
  expect(c.world.earth!.pick(a)).toBe(true);
  run(c, 150, () => a.state === 'ours');
  expect(a.state).toBe('ours');
  expect(c.world.earth!.rent).toBeGreaterThan(0);
});

it('gives the ants that come with a whole continent, and takes them back with it', () => {
  const e = globe({ city: ours(...span(0, 3)) }).world.earth!;
  expect(e.signed).toBe(1);
  expect(e.squad).toBe(EARTH.squads[1]);
  const rent = e.rent;
  e.press(e.list[1], 1e6);
  expect(e.signed).toBe(0);
  expect(e.squad).toBe(EARTH.squads[0]);
  expect(e.rent).toBeLessThan(rent);
});

it('ends with every ant alive on the payroll: twenty quadrillion', () => {
  expect(EARTH.squads[6] * 5000).toBe(2e16);
});

it('is slow at sea and in the snow, until somebody finds a ship and a coat', () => {
  const [bare, kitted] = [globe(), globe({ ranks: { stride: 10, freight: 4 }, traits: [...TRAITS, 'antifreeze'] })].map((c) => c.world.earth!);
  const { world } = bare as unknown as { world: World };
  const [sea, shore] = [[-90, 60], [0, 20]] as const;
  expect(bare.going(...sea)).toBeLessThan(bare.going(...shore));
  expect(kitted.going(...sea)).toBeGreaterThan(bare.going(...sea));
  // Sometime in the year it snows up north, and never at both ends at once.
  let snowed = false;
  for (let t = 0; t < EARTH.year; t += 5) {
    world.time = t;
    const [n, s] = bare.winters;
    expect(n * s).toBe(0);
    if (!bare.cold(-80)) continue;
    snowed = true;
    expect(bare.going(0, -80)).toBeLessThan(bare.going(0, 20));
  }
  expect(snowed).toBe(true);
});

it('is remembered by a save: countries, continents and people', () => {
  const c = globe({ city: ours(0, 1, 2, 3, 4, 8), repelled: 4 });
  const d = Colony.load(JSON.parse(JSON.stringify(c.save(0))))!;
  expect(d.world.region).toBe('earth');
  expect(d.world.earth!.people).toBe(c.world.earth!.people);
  expect(d.world.earth!.signed).toBe(1);
  expect(d.world.earth!.repelled).toBe(4);
});

it('sends coalitions once the letter has arrived, and a summit at the end', () => {
  const c = globe({ chapter: beatIndex('lemon'), city: ours(...span(0, 7)), bugs: { kills: 230, eaten: 0, evicted: false, depot: 0, surveys: 4 } });
  run(c, 60, () => c.world.bugs!.list.some((b) => b.type.city === 'team'));
  expect(c.world.bugs!.list.some((b) => b.type.city === 'team')).toBe(true);
  const last = globe({ chapter: beatIndex('summit'), city: ours(...span(0, 28)), bugs: { kills: 230, eaten: 0, evicted: false, depot: 0, surveys: 4 } });
  run(last, 30, () => last.world.bugs!.list.some((b) => b.type.boss));
  expect(last.world.bugs!.list.find((b) => b.type.boss)?.type.id).toBe('summit');
});
