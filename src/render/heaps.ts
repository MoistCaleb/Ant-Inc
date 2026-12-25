import { groundHeight } from './terrain';

/** Squares to a side of a unit of ground, in the height map of a pile. */
const FINE = 2;
/** Size of the squares that say which piles are near. */
const WIDE = 16;

interface Heap {
  key: string;
  /** Corner and width of its height map, in fine squares. */
  x: number;
  z: number;
  n: number;
  up: Float32Array;
}

/**
 * How high food is piled, so that feet go over it and not through it. Purely visual: the simulation is flat.
 * Made from the pieces that are really there, so it sinks as a pile is eaten.
 */
class Heaps {
  private readonly all = new Map<number, Heap>();
  private near = new Map<number, Heap[]>();
  private readonly spot = (x: number, z: number) => Math.floor(x / WIDE) * 4096 + Math.floor(z / WIDE);

  clear(): void {
    this.all.clear();
    this.near.clear();
  }

  /** One pile. The pieces are only asked for when it looks different from last time. */
  pile(id: number, key: string, x: number, z: number, radius: number, pieces: () => number[][]): void {
    if (this.all.get(id)?.key === key) return;
    const n = Math.ceil(radius * 2 * FINE) + 2;
    const heap: Heap = { key, x: Math.floor((x - radius) * FINE), z: Math.floor((z - radius) * FINE), n, up: new Float32Array(n * n) };
    const raw = new Float32Array(n * n);
    for (const [px, top, pz, size] of pieces()) {
      const r = size * 0.95;
      const [cx, cz, cr] = [px * FINE - heap.x, pz * FINE - heap.z, r * FINE];
      for (let j = Math.max(0, Math.floor(cz - cr)); j <= Math.min(n - 1, cz + cr); j++)
        for (let i = Math.max(0, Math.floor(cx - cr)); i <= Math.min(n - 1, cx + cr); i++) {
          const d2 = ((i - cx) ** 2 + (j - cz) ** 2) / (cr * cr);
          if (d2 < 1) raw[j * n + i] = Math.max(raw[j * n + i], top + Math.sqrt(1 - d2) * r);
        }
    }
    // Round off the corners, or everybody would jump from lump to lump.
    for (let j = 1; j < n - 1; j++)
      for (let i = 1; i < n - 1; i++) {
        let sum = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) sum += raw[(j + b) * n + i + a];
        heap.up[j * n + i] = raw[j * n + i] * 0.5 + (sum / 9) * 0.5;
      }
    this.all.set(id, heap);
  }

  /** Something round with a flat top, eaten like a pie. */
  slab(id: number, x: number, z: number, radius: number, top: number, left: number): void {
    const key = `${left} ${x} ${z}`;
    if (this.all.get(id)?.key === key) return;
    const n = Math.ceil(radius * 2 * FINE) + 4;
    const heap: Heap = { key, x: Math.floor((x - radius - 1) * FINE), z: Math.floor((z - radius - 1) * FINE), n, up: new Float32Array(n * n) };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const [dx, dz] = [(i + heap.x) / FINE - x, (j + heap.z) / FINE - z];
        const turn = (Math.atan2(dx, dz) + Math.PI * 2) % (Math.PI * 2);
        if (Math.hypot(dx, dz) < radius && turn < left * Math.PI * 2) heap.up[j * n + i] = top;
      }
    this.all.set(id, heap);
  }

  /** Forgets every pile but these, and works out which are near where. Food has ids from 0; anything else that stands about has ids below. */
  keep(ids: Set<number>, food = true): void {
    for (const id of this.all.keys()) if (id >= 0 === food && !ids.has(id)) this.all.delete(id);
    this.near = new Map();
    for (const h of this.all.values())
      for (let x = Math.floor(h.x / FINE / WIDE); x <= Math.floor((h.x + h.n) / FINE / WIDE); x++)
        for (let z = Math.floor(h.z / FINE / WIDE); z <= Math.floor((h.z + h.n) / FINE / WIDE); z++) {
          const k = this.spot(x * WIDE, z * WIDE);
          const list = this.near.get(k);
          if (list) list.push(h);
          else this.near.set(k, [h]);
        }
  }

  /** Height of the food above the ground here. */
  at(x: number, z: number): number {
    const list = this.near.get(this.spot(x, z));
    if (!list) return 0;
    let top = 0;
    for (const h of list) {
      const [fx, fz] = [x * FINE - h.x, z * FINE - h.z];
      const [i, j] = [Math.floor(fx), Math.floor(fz)];
      if (i < 0 || j < 0 || i >= h.n - 1 || j >= h.n - 1) continue;
      const [a, b] = [fx - i, fz - j];
      const k = j * h.n + i;
      top = Math.max(top, (h.up[k] * (1 - a) + h.up[k + 1] * a) * (1 - b) + (h.up[k + h.n] * (1 - a) + h.up[k + h.n + 1] * a) * b);
    }
    return top;
  }
}
export const heaps = new Heaps();

/** Where feet go, food included. */
export const footing = (x: number, z: number): number => groundHeight(x, z) + heaps.at(x, z);
/** How steeply somebody leans going that way. */
export const lean = (x: number, z: number, h: number, y: number): number => Math.max(-1.1, Math.min(1.1, Math.atan2(footing(x + Math.cos(h) * 0.5, z + Math.sin(h) * 0.5) - y, 0.5)));
