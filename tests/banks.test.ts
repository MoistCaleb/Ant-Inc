import { describe, expect, it } from 'vitest';
import { Banks } from '../src/sim/banks';
import { Colony } from '../src/sim/colony';
import { beatIndex } from '../src/sim/story';
import { State, World } from '../src/sim/world';

/** A yard with one pile, straight across a gap and well away from any crossing. */
function across(kind: 'stream' | 'cliff', links: boolean, seconds = 240) {
  const w = new World(4);
  const f = w.banks!.list.find((k) => k.kind === kind)!;
  const other = w.banks!.list.find((k) => k !== f)!;
  other.spans.length = 0;
  w.sources.length = 0;
  w.rocks.length = 0;
  (w as unknown as { rockNear: Uint8Array }).rockNear.fill(0);
  const y = kind === 'stream' ? 5 : -22;
  const x = f.at(y) + f.side * 16;
  const raw = w as unknown as { addSource(x: number, y: number, n: number): void; memX: Float32Array; memY: Float32Array };
  raw.addSource(x, y, 1e6);
  w.reveal(x, y, 40);
  w.traits.links = links;
  w.setPopulation(120);
  for (let i = 0; i < w.count; i++) {
    w.remembers[i] = 1;
    raw.memX[i] = x;
    raw.memY[i] = y;
  }
  let wet = 0;
  for (let t = 0; t < seconds * 30; t++) {
    w.step();
    if (t % 15 === 0) for (let i = 0; i < w.count; i++) if (w.state[i] !== State.Haul && w.banks!.blocks(w.x[i], w.y[i])) wet++;
  }
  return { w, wet };
}

describe('streams and cliffs', () => {
  it('leaves the rival, every pile and every crossing on dry land, in any yard', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const w = new World(seed);
      const b = w.banks!;
      const rival = (w as unknown as { neighbours: { x: number; y: number } }).neighbours;
      expect(b.near(rival.x, rival.y), `rival, seed ${seed}`).toBeGreaterThan(8);
      for (const [x, y] of [[0, 0], [0, -206]]) expect(b.near(x, y)).toBeGreaterThan(20);
      for (const s of w.sources) expect(b.near(s.x, s.y), `pile ${s.id}, seed ${seed}`).toBeGreaterThan(1);
      for (const f of b.list) for (const s of f.spans) if (s.kind !== 'end') expect(w.rocks.every((r) => Math.hypot(r.x - f.at(s.y), r.y - s.y) > r.r + 4)).toBe(true);
    }
  });
  it('lays the same water in the same yard every time', () => {
    const at = { x: 60, y: 60 };
    expect(new Banks(9, at).list.map((f) => f.at(50))).toEqual(new Banks(9, at).list.map((f) => f.at(50)));
  });
  for (const kind of ['stream', 'cliff'] as const)
    it(`is a long way round a ${kind} until somebody lies down in it`, () => {
      const [before, after] = [across(kind, false), across(kind, true)];
      expect(before.wet + after.wet).toBe(0);
      expect(before.w.delivered).toBeGreaterThan(50);
      expect(before.w.banks!.built).toBe(0);
      expect(after.w.banks!.built).toBeGreaterThan(0);
      expect(after.w.delivered).toBeGreaterThan(before.w.delivered * 1.2);
    });
  for (const kind of ['stream', 'cliff'] as const)
    it(`lets nothing worth eating lie in the ${kind}, where everybody would stand and stare at it`, () => {
      const w = new World(6);
      const f = w.banks!.list.find((k) => k.kind === kind)!;
      const raw = w as unknown as { addSource(x: number, y: number, n: number): void; memX: Float32Array; memY: Float32Array };
      const y = 12;
      const wet = Math.fround(f.at(y) + 0.3);
      w.sources.length = 0;
      raw.addSource(wet, y, 90);
      const s = w.sources[0];
      expect(w.banks!.blocks(s.x, s.y)).toBe(false);
      w.reveal(s.x, s.y, 40);
      w.setPopulation(60);
      // Everyone still has the old spot in mind, as they would in a save from before.
      for (let i = 0; i < w.count; i++) {
        w.remembers[i] = 1;
        raw.memX[i] = wet;
        raw.memY[i] = y;
      }
      for (let t = 0; t < 240 * 30 && w.sources.length; t++) w.step();
      expect(w.sources.length).toBe(0);
      for (let t = 0; t < 60 * 30; t++) w.step();
      let crowd = 0;
      for (let i = 0; i < w.count; i++) if (Math.hypot(w.x[i] - s.x, w.y[i] - s.y) < 9) crowd++;
      expect(crowd).toBeLessThan(12);
    });
  it('gets up again once nobody is using it', () => {
    const { w } = across('stream', true, 120);
    const living = () => w.banks!.list.flatMap((f) => f.spans).filter((s) => s.kind === 'ants').length;
    expect(living()).toBeGreaterThan(0);
    for (let k = 0; k < 60; k++) w.banks!.step(1, w.time + k);
    expect(living()).toBe(0);
  });
  it('opens a save from before the stream at the same place in the story', () => {
    const at = (id: string) => Colony.load({ v: 3, seed: 9, ants: 200, chapter: beatIndex(id) - (beatIndex(id) > beatIndex('link') ? 1 : 0), offered: true } as never)!.beat!.id;
    expect(at('laz')).toBe('laz');
    expect(at('miles')).toBe('miles');
    expect(at('house')).toBe('house');
  });
});
