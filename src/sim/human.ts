import { WAR } from './war';
import type { World } from './world';

/** One footfall. The shadow comes first. */
export interface Step {
  x: number;
  y: number;
  /** Way the shoe points. */
  h: number;
  left: boolean;
  /** World time at which it lands. */
  at: number;
  landed: boolean;
}

/** Half the length and width of a shoe, in ant lengths. */
export const SHOE = { long: 21, wide: 8.5 };
export const PAW = { long: 12, wide: 10 };
/** Seconds of shadow before a shoe lands, and seconds it then stands there. */
export const WARNING = 1.7;
export const STANDS = 0.8;
const STRIDE = 56;
/** Nobody treads this close to the hole. */
const SPARED = 32;

/** The Human crosses the kitchen now and then, on the way to the fridge. In the pantry a cat reaches in instead. */
export class Human {
  readonly steps: Step[] = [];
  /** Times it has crossed so far. */
  walks = 0;
  /** Staff trodden on. */
  crushed = 0;
  private next: number;

  constructor(private readonly world: World, readonly paw = false, first = 25) {
    this.next = world.time + first;
  }

  get walking(): boolean {
    return this.steps.length > 0;
  }

  /** How far inside a coming footprint a point is: 0 at the middle, 1 at the edge. */
  private depth(s: Step, x: number, y: number): number {
    const foot = this.paw ? PAW : SHOE;
    const dx = x - s.x;
    const dy = y - s.y;
    const along = dx * Math.cos(s.h) + dy * Math.sin(s.h);
    const across = dy * Math.cos(s.h) - dx * Math.sin(s.h);
    return Math.hypot(along / foot.long, across / foot.wide);
  }

  /** The way out from under a falling shoe, if there is one overhead. */
  escape(x: number, y: number): number | undefined {
    const { time } = this.world;
    for (const s of this.steps) {
      if (s.landed || s.at - time > WARNING || this.depth(s, x, y) > 1.25) continue;
      const across = (y - s.y) * Math.cos(s.h) - (x - s.x) * Math.sin(s.h);
      return s.h + (across >= 0 ? Math.PI / 2 : -Math.PI / 2);
    }
    return undefined;
  }

  /** Six swats, each at wherever somebody is standing. */
  private swat(): void {
    const w = this.world;
    for (let k = 0, at = w.time + 3.5; k < 6; k++, at += 1.2)
      for (let t = 0; t < 40; t++) {
        const i = Math.floor(w.random() * w.count);
        const x = w.x[i];
        const y = w.y[i];
        if (!w.exposed(i) || Math.hypot(x, y) < SPARED + 2 || !w.clear(x, y, 5)) continue;
        this.steps.push({ x, y, h: Math.PI / 2 + (w.random() - 0.5), left: k % 2 === 1, at, landed: false });
        break;
      }
  }

  private plan(): void {
    const w = this.world;
    if (this.paw) {
      this.swat();
      // Nobody out there to play with.
      if (!this.steps.length) this.next = w.time + 10;
      return;
    }
    // Doors, sink, stove and fridge.
    const spots = [[-296, -190], [-60, -290], [120, -290], [296, -70], [296, -230], [-296, -20]];
    const a = Math.floor(w.random() * spots.length);
    const b = (a + 1 + Math.floor(w.random() * (spots.length - 1))) % spots.length;
    const [x0, y0] = spots[a];
    const [x1, y1] = spots[b];
    const far = Math.hypot(x1 - x0, y1 - y0);
    const h = Math.atan2(y1 - y0, x1 - x0);
    let at = w.time + 3.5;
    for (let k = 0; k * STRIDE < far - 30; k++) {
      const d = 28 + k * STRIDE;
      const side = k % 2 ? 11 : -11;
      const x = x0 + Math.cos(h) * d - Math.sin(h) * side;
      const y = y0 + Math.sin(h) * d + Math.cos(h) * side;
      at += 1.15;
      if (Math.hypot(x, y) < SPARED + SHOE.long || !w.clear(x, y, 10)) continue;
      this.steps.push({ x, y, h, left: k % 2 === 1, at, landed: false });
    }
  }

  step(): void {
    const w = this.world;
    if (!this.steps.length) {
      if (w.time < this.next) return;
      this.plan();
      return;
    }
    for (const s of this.steps) {
      if (s.landed || w.time < s.at) continue;
      s.landed = true;
      w.effect('stomp', s.x, s.y);
      for (let i = 0; i < w.count; i++) {
        if (!w.exposed(i) || this.depth(s, w.x[i], w.y[i]) > 1) continue;
        // Paws are soft. Big enough staff walk it off.
        if (this.paw) w.hurtAnt(i, WAR.workerHealth * 1.95);
        else w.hurtAnt(i, 1e6);
        if (w.health[i] > 0 && !w.wounded[i]) continue;
        this.crushed++;
      }
      // Shoes are not on anybody's side.
      for (const b of w.bugs?.list ?? []) if (!b.type.boss && this.depth(s, b.x, b.y) < 1.1) b.hp -= b.max * 0.4;
    }
    while (this.steps.length && this.steps[0].landed && w.time > this.steps[0].at + STANDS + 0.6) this.steps.shift();
    if (this.steps.length) return;
    this.walks++;
    this.next = w.time + 55 + w.random() * 50;
  }
}
