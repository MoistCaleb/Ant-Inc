import { Rng } from './rng';

/** A place to get across: something lying there, a ramp, the open end of a cliff, or our own staff holding hands. */
export interface Span {
  kind: 'stick' | 'stones' | 'ramp' | 'end' | 'ants';
  y: number;
  half: number;
  /** Living ones take a moment to link up. Nobody crosses before 1. */
  grown: number;
  /** When somebody last set out for it. */
  last: number;
}
const MOUTH = 2.5;
const N = 320;

/** A stream or a cliff, running roughly north to south. West and east of it are different places until somebody finds a way over. */
export class Bank {
  readonly spans: Span[] = [];
  private readonly mid = new Float32Array(N * 2 + 1);
  /** Half its width, measured east to west, since it does not run dead straight. */
  private readonly wide = new Float32Array(N * 2 + 1);

  constructor(readonly kind: 'stream' | 'cliff', readonly side: 1 | -1, readonly half: number, line: (y: number) => number) {
    for (let k = 0; k <= N * 2; k++) {
      const y = k - N;
      this.mid[k] = line(y) * side;
      const slope = (line(y + 1) - line(y - 1)) / 2;
      this.wide[k] = half * Math.hypot(1, slope);
    }
  }
  private look(a: Float32Array, y: number): number {
    const v = Math.max(0, Math.min(N * 2 - 0.001, y + N));
    const k = Math.floor(v);
    return a[k] + (a[k + 1] - a[k]) * (v - k);
  }
  at(y: number): number {
    return this.look(this.mid, y);
  }
  width(y: number): number {
    return this.look(this.wide, y);
  }
  /** East-west distance from the middle. Positive on the far side from the nest. */
  off(x: number, y: number): number {
    return (x - this.at(y)) * this.side;
  }
  /** Real distance from the middle, near enough. */
  away(x: number, y: number): number {
    return (this.off(x, y) * this.half) / this.width(y);
  }
  over(y: number): Span | undefined {
    return this.spans.find((s) => s.grown >= 1 && Math.abs(y - s.y) <= s.half);
  }
  blocks(x: number, y: number): boolean {
    return Math.abs(this.off(x, y)) < this.width(y) && !this.over(y);
  }
  /** Which way it runs here, as a unit vector going south. */
  run(y: number): [number, number] {
    const d = this.at(y + 1) - this.at(y - 1);
    const n = Math.hypot(d, 2);
    return [d / n, 2 / n];
  }
}

/** Everything in the yard that cannot simply be walked across. */
export class Banks {
  readonly list: Bank[];
  /** Living bridges formed so far. */
  built = 0;
  private readonly out = { x: 0, y: 0 };
  private wishes = new Map<string, { bank: Bank; y: number; n: number }>();
  private clock = 0;

  /** Keeps clear of `avoid`, which is where the neighbours live. */
  constructor(seed: number, avoid: { x: number; y: number }) {
    let best: Bank[] = [];
    let room = -1;
    const dice = new Rng(seed ^ 0x57e4);
    for (let k = 0; k < 16 && room < 17; k++) {
      const side = dice.next() < 0.5 ? 1 : -1;
      const [a, b, c] = [dice.range(0, 6.28), dice.range(0, 6.28), dice.range(0, 6.28)];
      const calm = (y: number) => Math.min(1, Math.abs(y) / 40);
      const stream = new Bank('stream', side, 3.6, (y) => 50 + y * y * (y < 0 ? 0.0032 : 0.0012) + (Math.sin(y * 0.045 + a) * 6 + Math.sin(y * 0.1 + b) * 2) * calm(y));
      const cliff = new Bank('cliff', side === 1 ? -1 : 1, 2.4, (y) => 84 + y * y * (y < 0 ? 0.0019 : 0.0009) + (Math.sin(y * 0.038 + c) * 7 + Math.sin(y * 0.09 + a) * 2.5) * calm(y));
      const gap = Math.min(...[stream, cliff].map((f) => Math.abs(f.away(avoid.x, avoid.y))));
      if (gap > room) [room, best] = [gap, [stream, cliff]];
    }
    const [stream, cliff] = best;
    const add = (f: Bank, kind: Span['kind'], y: number, half: number) => f.spans.push({ kind, y: y + dice.range(-7, 7), half, grown: 1, last: 0 });
    add(stream, 'stones', -118, 2.4);
    add(stream, 'stick', -56, 2.1);
    add(stream, 'stones', 66, 2.4);
    add(stream, 'stick', 148, 2.1);
    add(stream, 'stones', 236, 2.4);
    add(cliff, 'ramp', -98, 6);
    add(cliff, 'ramp', 52, 6);
    add(cliff, 'ramp', 186, 6);
    cliff.spans.push({ kind: 'end', y: -270, half: 95, grown: 1, last: 0 });
    this.list = best;
  }

  blocks(x: number, y: number): boolean {
    return this.list.some((f) => f.blocks(x, y));
  }
  /** Distance to the nearest edge, crossings or not. Negative in the water. */
  near(x: number, y: number): number {
    return Math.min(...this.list.map((f) => (f.kind === 'cliff' && y < -175 ? 99 : Math.abs(f.away(x, y)) - f.half)));
  }
  apart(x: number, y: number, tx: number, ty: number): boolean {
    return this.list.some((f) => f.off(x, y) > 0 !== f.off(tx, ty) > 0);
  }

  private detour(f: Bank, x: number, y: number, tx: number, ty: number): { span?: Span; y: number; cost: number } {
    const [a, b] = [Math.abs(f.off(x, y)), Math.abs(f.off(tx, ty))];
    const straight = y + ((ty - y) * a) / (a + b || 1);
    const best: { span?: Span; y: number; cost: number } = { y: straight, cost: Infinity };
    for (const s of f.spans) {
      if (s.grown < 1) continue;
      const at = Math.max(s.y - s.half + 0.8, Math.min(s.y + s.half - 0.8, straight));
      const mx = f.at(at);
      const cost = Math.hypot(mx - x, at - y) + Math.hypot(tx - mx, ty - at);
      if (cost < best.cost) Object.assign(best, { span: s, y: at, cost });
    }
    return best;
  }

  /** Where to head for on the way to a target, if something is in between. The answer is reused, so read it at once. */
  route(x: number, y: number, tx: number, ty: number, time: number): { x: number; y: number } | undefined {
    let f: Bank | undefined;
    let reach = Infinity;
    for (const k of this.list) {
      const off = k.off(x, y);
      if (off > 0 === k.off(tx, ty) > 0 || Math.abs(off) >= reach) continue;
      [f, reach] = [k, Math.abs(off)];
    }
    if (!f) return undefined;
    const way = this.detour(f, x, y, tx, ty);
    if (!way.span) return undefined;
    way.span.last = time;
    return this.mouth(f, way.span, way.y, x, y);
  }
  /** The near side of a crossing, or the far side once standing at it. */
  private mouth(f: Bank, s: Span, at: number, x: number, y: number): { x: number; y: number } {
    const w = f.width(at);
    const here = f.off(x, y) > 0 ? 1 : -1;
    const ready = Math.abs(y - s.y) < s.half - 0.3 && reachOf(f, x, y) < w + MOUTH + 1.5;
    this.out.x = f.at(at) + f.side * here * (ready ? -1 : 1) * (w + MOUTH);
    this.out.y = at;
    return this.out;
  }
  /** Somebody with nowhere to be is standing by a crossing. Over, if they feel like it. */
  wander(x: number, y: number, far: boolean): { x: number; y: number } | undefined {
    for (const f of this.list) {
      const off = f.off(x, y);
      if (off > 0 === far || Math.abs(off) > f.width(y) + 7) continue;
      const s = f.spans.find((k) => k.grown >= 1 && k.kind !== 'end' && Math.abs(y - k.y) < k.half + 6);
      if (s) return this.mouth(f, s, Math.max(s.y - s.half + 0.8, Math.min(s.y + s.half - 0.8, y)), x, y);
    }
    return undefined;
  }

  /** Stops a step at the edge, and turns what is left of it along the bank. */
  hold(x: number, y: number, m: { x: number; y: number }): void {
    if (!this.blocks(m.x, m.y) || this.blocks(x, y)) return;
    const [dx, dy] = [m.x - x, m.y - y];
    const f = this.list.find((k) => k.blocks(m.x, m.y))!;
    const [rx, ry] = f.run(y);
    const along = dx * rx + dy * ry;
    // Halfway over, keep going over. On the bank, follow the bank.
    const on = Math.abs(f.off(x, y)) < f.width(y);
    const tries = [[x + rx * along, y + ry * along], [m.x, y], [x, m.y]];
    for (const [px, py] of on ? [tries[1], tries[2]] : tries) {
      if (this.blocks(px, py)) continue;
      m.x = px;
      m.y = py;
      return;
    }
    m.x = x;
    m.y = y;
  }
  /** Bends a heading along the bank when it points into it. */
  shy(x: number, y: number, want: number): number {
    for (const f of this.list) {
      const off = f.off(x, y);
      if (Math.abs(off) > f.width(y) + 1.6 || f.over(y)) continue;
      const [rx, ry] = f.run(y);
      const [wx, wy] = [Math.cos(want), Math.sin(want)];
      // The way out of it is square to the way it runs.
      const out = (off > 0 ? 1 : -1) * f.side;
      if ((wx * ry - wy * rx) * out >= 0) continue;
      const s = wx * rx + wy * ry >= 0 ? 1 : -1;
      return Math.atan2(s * ry - rx * out * 0.12, s * rx + ry * out * 0.12);
    }
    return want;
  }

  // ------------------------------------------------------- living bridges

  /** A trip somebody is about to make. Enough of the same kind, and it is worth lying down for. */
  wish(x: number, y: number, tx: number, ty: number): void {
    for (const f of this.list) {
      if (f.off(x, y) > 0 === f.off(tx, ty) > 0) continue;
      const now = this.detour(f, x, y, tx, ty);
      let best = { y: 0, cost: Infinity };
      const [lo, hi] = [Math.min(y, ty) - 8, Math.max(y, ty) + 8];
      for (let k = 0; k <= 24; k++) {
        const at = lo + ((hi - lo) * k) / 24;
        const cost = Math.hypot(f.at(at) - x, at - y) + Math.hypot(tx - f.at(at), ty - at);
        if (cost < best.cost) best = { y: at, cost };
      }
      if (now.cost - best.cost < Math.max(5, best.cost * 0.06) || Math.abs(best.y) > 290) continue;
      const key = `${f.kind}${Math.round(best.y / 7)}`;
      const w = this.wishes.get(key) ?? { bank: f, y: best.y, n: 0 };
      w.n++;
      w.y += (best.y - w.y) * 0.2;
      this.wishes.set(key, w);
    }
  }
  step(dt: number, time: number): void {
    for (const f of this.list)
      for (let k = f.spans.length - 1; k >= 0; k--) {
        const s = f.spans[k];
        if (s.kind !== 'ants') continue;
        // Nobody has come by for a while: everybody lets go, from the middle.
        const idle = time - s.last > 40;
        s.grown = Math.max(0, Math.min(1, s.grown + (idle ? -dt / 2 : dt / 3)));
        if (idle && !s.grown) f.spans.splice(k, 1);
      }
    this.clock += dt;
    if (this.clock < 1) return;
    this.clock = 0;
    const live = this.list.reduce((n, f) => n + f.spans.filter((s) => s.kind === 'ants').length, 0);
    for (const [key, w] of this.wishes) {
      w.n *= 0.965;
      if (w.n < 0.3) this.wishes.delete(key);
      if (w.n < 4 || live >= MOST) continue;
      this.wishes.delete(key);
      if (w.bank.spans.some((s) => Math.abs(s.y - w.y) < s.half + 5)) continue;
      w.bank.spans.push({ kind: 'ants', y: w.y, half: 1.8, grown: 0.01, last: time });
      this.built++;
      return;
    }
  }
}
const reachOf = (f: Bank, x: number, y: number) => Math.abs(f.off(x, y));
/** Living bridges at any one time. Somebody has to do the walking. */
const MOST = 5;
