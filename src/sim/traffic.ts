import { STREET } from './config';
import type { World } from './world';

export interface Car {
  id: number;
  x: number;
  px: number;
  y: number;
  /** 1 drives east, -1 west. */
  dir: 1 | -1;
  speed: number;
  color: number;
  /** Seconds it has been held up. */
  held: number;
  /** False once the driver has given up and run for it. */
  driver: boolean;
}

/** Half the length and width of a car. */
export const CAR = { long: 13, wide: 6 };
const CRUISE = 46;
/** This many staff in the road stop a car. */
const BLOCKADE = 10;

/** Two lanes of people going to work. Block one long enough and the driver gets out. */
export class Traffic {
  readonly cars: Car[] = [];
  /** Cars abandoned to us so far. */
  stopped = 0;
  /** Staff run over. */
  flattened = 0;
  private next = 6;
  private nextId = 0;

  constructor(private readonly world: World) {
    this.next += world.time;
  }

  step(dt: number): void {
    const w = this.world;
    const { place } = w;
    if (w.time > this.next && this.cars.length < 7) {
      this.next = w.time + 5 + w.random() * 7;
      const dir = w.random() < 0.5 ? 1 : -1;
      const x = dir > 0 ? place.west - 40 : place.east + 40;
      const y = dir > 0 ? STREET.lanes[1] : STREET.lanes[0];
      if (!this.cars.some((c) => c.dir === dir && Math.abs(c.x - x) < 60)) this.cars.push({ id: this.nextId++, x, px: x, y, dir, speed: CRUISE, color: Math.floor(w.random() * 6), held: 0, driver: true });
    }
    // Who is in the road, counted once for every car.
    const ahead = new Array<number>(this.cars.length).fill(0);
    for (let i = 0; i < w.count; i++) {
      const y = w.y[i];
      if (y < STREET.road[0] || y > STREET.road[1] || !w.exposed(i)) continue;
      for (let k = 0; k < this.cars.length; k++) {
        const c = this.cars[k];
        if (Math.abs(y - c.y) > CAR.wide + 1) continue;
        const d = (w.x[i] - c.x) * c.dir;
        if (d > CAR.long && d < CAR.long + 34) ahead[k]++;
        else if (c.speed > 8 && Math.abs(d) <= CAR.long) {
          // Quick feet and a good alarm save most of them.
          if (w.random() < (w.traits.alarm ? 0.012 : 0.05)) {
            w.hurtAnt(i, 1e6);
            this.flattened++;
          }
        }
      }
    }
    for (let k = this.cars.length - 1; k >= 0; k--) {
      const c = this.cars[k];
      c.px = c.x;
      const queue = this.cars.some((o) => o !== c && o.dir === c.dir && (o.x - c.x) * c.dir > 0 && (o.x - c.x) * c.dir < CAR.long * 2 + 16);
      const blocked = c.driver && ahead[k] >= BLOCKADE;
      const want = queue || blocked ? 0 : CRUISE;
      c.speed += Math.max(-70 * dt, Math.min(22 * dt, want - c.speed));
      c.x += c.speed * c.dir * dt;
      if (blocked && c.speed < 4) c.held += dt;
      if (c.held > 2.5 && c.driver) {
        // It is a very modern car. It goes on to work by itself.
        c.driver = false;
        this.stopped++;
        w.bugs?.bail(c.x, c.y + (c.y < STREET.middle ? -CAR.wide - 3 : CAR.wide + 3));
      }
      if (c.x * c.dir > place.east + 60) this.cars.splice(k, 1);
    }
  }
}
