import { expect, it } from 'vitest';
import { State } from '../src/sim/world';
import { run } from './run';

it('keeps commuters on narrow shared trails, in both directions', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const w = run(seed, 400, 90);
    const n = w.scentSize;
    let marked = 0;
    for (const s of w.scent) if (s > 0.1) marked++;
    // Share of the whole map covered by strong scent.
    expect(marked / w.scent.length, `seed ${seed} coverage`).toBeLessThan(0.03);

    const on = { out: 0, home: 0 };
    const all = { out: 0, home: 0 };
    for (let i = 0; i < w.count; i++) {
      if (w.state[i] === State.Inside || Math.hypot(w.x[i], w.y[i]) < 8) continue;
      const way = w.state[i] === State.CarryHome ? 'home' : w.remembers[i] ? 'out' : undefined;
      if (!way) continue;
      all[way]++;
      let best = 0;
      const cx = Math.floor((w.x[i] + w.half) * 2);
      const cy = Math.floor((w.y[i] + w.half) * 2);
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) best = Math.max(best, w.scent[(cy + dy) * n + cx + dx] || 0);
      if (best > 0.1) on[way]++;
    }
    expect(on.out / all.out, `seed ${seed} outbound`).toBeGreaterThan(0.7);
    expect(on.home / all.home, `seed ${seed} homebound`).toBeGreaterThan(0.8);
  }
});
