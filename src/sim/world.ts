import { CFG } from './config';
import { Rng } from './rng';

export const enum State {
  Search = 0,
  CarryHome = 1,
  EmptyHome = 2,
  Inside = 3,
}

export interface Source {
  id: number;
  x: number;
  y: number;
  amount: number;
  initial: number;
  radius: number;
  kind: number;
}

export interface Rock {
  x: number;
  y: number;
  r: number;
}

const TAU = Math.PI * 2;
const RATE_WINDOW = 10; // seconds

function angleDelta(from: number, to: number): number {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  else if (d < -Math.PI) d += TAU;
  return d;
}

/**
 * The colony. Knows nothing about drawing. The nest is at (0, 0).
 *
 * Ants find their own way home by dead reckoning, as real ants do, so the only
 * scent needed is "food this way". That also rules out ants circling forever
 * on a trail they reinforce themselves.
 */
export class World {
  readonly size = CFG.worldSize;
  readonly half = CFG.worldSize / 2;

  count = 0;
  readonly x = new Float32Array(CFG.maxAnts);
  readonly y = new Float32Array(CFG.maxAnts);
  readonly px = new Float32Array(CFG.maxAnts);
  readonly py = new Float32Array(CFG.maxAnts);
  readonly heading = new Float32Array(CFG.maxAnts);
  readonly state = new Uint8Array(CFG.maxAnts);
  /** Kind of food carried, meaningful only while state is CarryHome. */
  readonly cargo = new Uint8Array(CFG.maxAnts);
  readonly remembers = new Uint8Array(CFG.maxAnts);
  private readonly memX = new Float32Array(CFG.maxAnts);
  private readonly memY = new Float32Array(CFG.maxAnts);
  private readonly scout = new Uint8Array(CFG.maxAnts);
  private readonly wob = new Float32Array(CFG.maxAnts);
  private readonly pace = new Float32Array(CFG.maxAnts);
  /** Time remaining before the ant may move. */
  private readonly wait = new Float32Array(CFG.maxAnts);
  /** Time since leaving the nest, or since picking up food. */
  private readonly clock = new Float32Array(CFG.maxAnts);
  private readonly tripStart = new Float32Array(CFG.maxAnts);

  readonly scentSize = CFG.worldSize * CFG.scentRes;
  scent: Float32Array;
  private scentBack: Float32Array;
  private readonly lastInCell: Int32Array;
  private readonly rockNear: Uint8Array;

  sources: Source[] = [];
  readonly rocks: Rock[] = [];
  /** Changes whenever a source appears or disappears. */
  sourceVersion = 0;
  private respawns: number[] = [];
  private nextSourceId = 0;

  tick = 0;
  time = 0;
  delivered = 0;
  avgTrip = 0;
  private readonly buckets = new Float64Array(RATE_WINDOW);
  private bucketSecond = 0;

  private readonly rng: Rng;
  private readonly bendPhase: number[];

  constructor(readonly seed: number) {
    this.rng = new Rng(seed);
    const cells = this.size * this.size;
    this.scent = new Float32Array(this.scentSize * this.scentSize);
    this.scentBack = new Float32Array(this.scentSize * this.scentSize);
    this.bendPhase = [0, 1, 2].map(() => this.rng.range(0, TAU));
    this.lastInCell = new Int32Array(cells);
    this.rockNear = new Uint8Array(cells);
    this.placeRocks();
    // A few crumbs by the door, so even a single ant finds something soon.
    const a = this.rng.range(0, TAU);
    for (let k = 0; k < 3; k++) {
      const t = a + (k * TAU) / 3;
      const d = 13 + k * 3;
      this.clearRocksAround(Math.cos(t) * d, Math.sin(t) * d, 6);
      this.addSource(Math.cos(t) * d, Math.sin(t) * d, 30 + k * 20);
    }
    this.indexRocks();
    while (this.sources.length < CFG.sources) this.spawnSource();
  }

  // ---------------------------------------------------------------- set-up

  private placeRocks(): void {
    for (let tries = 0; tries < 2000 && this.rocks.length < CFG.rocks; tries++) {
      const r = this.rng.range(2.5, 8);
      const a = this.rng.range(0, TAU);
      const d = this.rng.range(CFG.nestClearance + r, this.half - r - 6);
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      // A gap between rocks means ants can always slide around one.
      if (this.rocks.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + r + 6)) continue;
      this.rocks.push({ x, y, r });
    }
  }

  private clearRocksAround(x: number, y: number, radius: number): void {
    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const k = this.rocks[i];
      if (Math.hypot(k.x - x, k.y - y) < k.r + radius) this.rocks.splice(i, 1);
    }
  }

  private indexRocks(): void {
    this.rocks.forEach((k, i) => {
      const reach = k.r + 3.5;
      for (let y = Math.floor(k.y - reach); y <= k.y + reach; y++)
        for (let x = Math.floor(k.x - reach); x <= k.x + reach; x++)
          if (Math.hypot(x + 0.5 - k.x, y + 0.5 - k.y) < reach) this.rockNear[this.cell(x, y)] = i + 1;
    });
  }

  private spawnSource(): void {
    for (let t = 0; t < 200; t++) {
      const a = this.rng.range(0, TAU);
      const d = this.rng.range(CFG.sourceMinDistance, CFG.sourceMaxDistance);
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      if (!this.isFree(x, y, 6)) continue;
      // Bigger colonies get bigger finds, or piles would vanish in seconds.
      this.addSource(x, y, Math.round(this.rng.range(150, 400) + this.count * this.rng.range(2, 5)));
      return;
    }
  }

  private isFree(x: number, y: number, margin: number): boolean {
    if (Math.max(Math.abs(x), Math.abs(y)) > this.half - margin - 2) return false;
    if (Math.hypot(x, y) < CFG.nestClearance - 4) return false;
    if (this.rocks.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + margin)) return false;
    return !this.sources.some((s) => Math.hypot(s.x - x, s.y - y) < s.radius + margin);
  }

  private addSource(x: number, y: number, amount: number): void {
    const radius = Math.min(6, 1.8 + Math.sqrt(amount) / 14);
    this.sources.push({ id: this.nextSourceId++, x, y, amount, initial: amount, radius, kind: this.rng.int(3) });
    this.sourceVersion++;
  }

  /** Player drops food. Returns false if there is no room there. */
  dropFood(x: number, y: number): boolean {
    if (this.sources.length >= 24 || !this.isFree(x, y, 3)) return false;
    this.addSource(x, y, 200 + this.count * 2);
    return true;
  }

  setPopulation(n: number): void {
    const target = Math.max(1, Math.min(CFG.maxAnts, Math.round(n)));
    const added = target - this.count;
    // New hires file out over a few seconds instead of appearing at once.
    const stagger = Math.min(8, added / 60);
    for (let i = this.count; i < target; i++) {
      this.x[i] = this.px[i] = 0;
      this.y[i] = this.py[i] = 0;
      this.state[i] = State.Inside;
      this.wait[i] = this.rng.range(0, stagger);
      this.remembers[i] = 0;
      this.wob[i] = 0;
      this.pace[i] = this.rng.range(0.85, 1.15);
      this.tripStart[i] = this.time;
    }
    this.count = target;
  }

  // -------------------------------------------------------------- queries

  /** Food delivered per second, averaged over the last few whole seconds. */
  get rate(): number {
    const seconds = Math.min(RATE_WINDOW - 1, Math.floor(this.time));
    if (seconds < 1) return 0;
    let sum = 0;
    for (let i = 1; i <= seconds; i++) sum += this.buckets[(this.bucketSecond - i + RATE_WINDOW * 2) % RATE_WINDOW];
    return sum / seconds;
  }

  /** Share of ants hauling food or walking back to a known source. */
  get productive(): number {
    let n = 0;
    for (let i = 0; i < this.count; i++) if (this.state[i] === State.CarryHome || this.remembers[i]) n++;
    return this.count ? n / this.count : 0;
  }

  private cell(x: number, y: number): number {
    const n = this.size;
    const cx = Math.min(n - 1, Math.max(0, Math.floor(x + this.half)));
    const cy = Math.min(n - 1, Math.max(0, Math.floor(y + this.half)));
    return cy * n + cx;
  }

  // ----------------------------------------------------------------- step

  step(): void {
    const dt = CFG.dt;
    this.tick++;
    this.time = this.tick * dt;
    const second = Math.floor(this.time) % RATE_WINDOW;
    if (second !== this.bucketSecond) {
      this.bucketSecond = second;
      this.buckets[second] = 0;
    }

    this.px.set(this.x);
    this.py.set(this.y);
    this.lastInCell.fill(-1);
    for (let i = 0; i < this.count; i++) this.stepAnt(i, dt);
    if (this.tick % CFG.scentEvery === 0) this.fadeScent(dt * CFG.scentEvery);

    for (let i = this.respawns.length - 1; i >= 0; i--) {
      if (this.time < this.respawns[i]) continue;
      this.respawns.splice(i, 1);
      if (this.sources.length < CFG.sources) this.spawnSource();
    }
  }

  private stepAnt(i: number, dt: number): void {
    if (this.wait[i] > 0) {
      this.wait[i] -= dt;
      return;
    }
    if (this.state[i] === State.Inside) this.leaveNest(i);

    this.clock[i] += dt;
    const x = this.x[i];
    const y = this.y[i];
    const h = this.heading[i];
    const st = this.state[i];

    this.wob[i] = this.wob[i] * 0.94 + (this.rng.next() - 0.5) * CFG.wobble;
    let want = h + this.wob[i] * CFG.searchWobble;

    if (st === State.Search) {
      const src = this.smellFood(x, y);
      if (src) {
        const dx = src.x - x;
        const dy = src.y - y;
        const reach = src.radius * Math.sqrt(src.amount / src.initial) + 0.6;
        if (dx * dx + dy * dy < reach * reach) {
          this.pickUp(i, src);
          return;
        }
        want = Math.atan2(dy, dx) + this.wob[i] * 0.5;
      } else if (this.remembers[i]) {
        const dx = this.memX[i] - x;
        const dy = this.memY[i] - y;
        if (dx * dx + dy * dy < 4) {
          // The pile is gone. Search nearby instead.
          this.remembers[i] = 0;
          this.clock[i] = CFG.patience * 0.6;
        } else {
          want = this.followTrail(x, y, h, Math.atan2(dy, dx), dx * dx + dy * dy < 80) + this.wob[i] * 0.4;
        }
      } else if (this.clock[i] > CFG.patience) {
        this.state[i] = State.EmptyHome;
      } else if (!this.scout[i]) {
        const turn = this.senseTrail(x, y, h);
        if (this.onTrail) {
          want = h + turn + this.wob[i] * 0.3;
          // Trails lead away from home, so never follow one backwards.
          const away = Math.atan2(y, x);
          const d = angleDelta(h, away);
          if (Math.abs(d) > 1.9) want = h + Math.sign(d) * 1.2;
        }
      }
    } else {
      const d2 = x * x + y * y;
      if (d2 < CFG.nestRadius * CFG.nestRadius) {
        this.enterNest(i);
        return;
      }
      want = this.followTrail(x, y, h, Math.atan2(-y, -x) + this.lie(x, y), d2 < 30) + this.wob[i] * 0.4;
      if (st === State.CarryHome) {
        const fresh = Math.max(0.3, 1 - this.clock[i] / 60);
        // Mark the middle of the trail, not this ant's own lane, or the trail would creep sideways.
        const c = this.scentCell(x + Math.sin(h) * CFG.laneOffset, y - Math.cos(h) * CFG.laneOffset);
        this.scent[c] = Math.min(1, this.scent[c] + CFG.scentPerSecond * dt * fresh);
      }
    }

    // Turn back before the edge of the map.
    const edge = this.half - 4;
    if (x > edge || x < -edge || y > edge || y < -edge) want = Math.atan2(-y, -x) + this.wob[i];

    // Slide around rocks.
    const rockId = this.rockNear[this.cell(x, y)];
    const rock = rockId ? this.rocks[rockId - 1] : undefined;
    if (rock) {
      const toRock = Math.atan2(rock.y - y, rock.x - x);
      const off = angleDelta(toRock, want);
      if (Math.abs(off) < Math.PI / 2) want = toRock + (off >= 0 ? 1 : -1) * (Math.PI / 2 + 0.05);
    }

    const maxTurn = CFG.turnRate * dt;
    const turn = Math.max(-maxTurn, Math.min(maxTurn, angleDelta(h, want)));
    const nh = h + turn;
    let v = CFG.speed * this.pace[i] * (st === State.CarryHome ? 0.85 : 1) * dt;
    const cos = Math.cos(nh);
    const sin = Math.sin(nh);

    // The ant just ahead: fall in behind it, or stop to greet it if it is coming the other way.
    const ahead = this.lastInCell[this.cell(x + cos, y + sin)];
    if (ahead >= 0 && ahead !== i) {
      const dx = this.x[ahead] - x;
      const dy = this.y[ahead] - y;
      if (dx * cos + dy * sin > 0 && dx * dx + dy * dy < 1.7) {
        const facing = Math.cos(this.heading[ahead] - nh);
        if (facing > 0.5) v *= 0.7;
        else if (facing < -0.7 && this.rng.next() < CFG.greetChance) this.wait[i] = this.rng.range(0.12, 0.35);
      }
    }
    let nx = x + cos * v;
    let ny = y + sin * v;

    // Nudge apart from the last ant seen in this cell: cheap personal space.
    const c = this.cell(nx, ny);
    const j = this.lastInCell[c];
    if (j >= 0) {
      const dx = nx - this.x[j];
      const dy = ny - this.y[j];
      const d2 = dx * dx + dy * dy;
      if (d2 < 1 && d2 > 1e-6) {
        const push = 0.08 / Math.sqrt(d2);
        nx += dx * push;
        ny += dy * push;
      }
    }
    this.lastInCell[c] = i;

    if (rock) {
      const dx = nx - rock.x;
      const dy = ny - rock.y;
      const d = Math.hypot(dx, dy) || 1;
      const min = rock.r + 0.5;
      if (d < min) {
        nx = rock.x + (dx / d) * min;
        ny = rock.y + (dy / d) * min;
      }
    }
    const lim = this.half - 1;
    this.x[i] = Math.max(-lim, Math.min(lim, nx));
    this.y[i] = Math.max(-lim, Math.min(lim, ny));
    this.heading[i] = nh;
  }

  private onTrail = false;

  /** Walks along a trail while it leads roughly toward the goal, otherwise straight for the goal. */
  private followTrail(x: number, y: number, h: number, goal: number, close: boolean): number {
    if (close) return goal;
    const off = angleDelta(h, goal);
    if (Math.abs(off) > 1.3) return goal;
    const turn = this.senseTrail(x, y, h);
    return this.onTrail ? h + turn + off * 0.22 : goal;
  }

  /**
   * How the lie of the land bends a walk home. It is the same for every ant passing a spot,
   * so trails wind gently, and routes from neighbouring food tend to join.
   */
  private lie(x: number, y: number): number {
    const [a, b, c] = this.bendPhase;
    const calm = Math.min(1, Math.hypot(x, y) / 25);
    return CFG.bend * calm * Math.sin(x * 0.085 + a + 1.6 * Math.sin(y * 0.05 + b)) * Math.cos(y * 0.075 + c);
  }

  private scentCell(x: number, y: number): number {
    const n = this.scentSize;
    const cx = Math.min(n - 1, Math.max(0, Math.floor((x + this.half) * CFG.scentRes)));
    const cy = Math.min(n - 1, Math.max(0, Math.floor((y + this.half) * CFG.scentRes)));
    return cy * n + cx;
  }

  /** Which way the scent ahead pulls, as a turn in radians. */
  private senseTrail(x: number, y: number, h: number): number {
    // Smell from the trail's side of the body, which settles the ant into its own lane.
    x += Math.sin(h) * CFG.laneOffset;
    y -= Math.cos(h) * CFG.laneOffset;
    const d = CFG.sensorDistance;
    const a = CFG.sensorAngle;
    const c = this.scent[this.scentCell(x + Math.cos(h) * d, y + Math.sin(h) * d)];
    const l = this.scent[this.scentCell(x + Math.cos(h - a) * d, y + Math.sin(h - a) * d)];
    const r = this.scent[this.scentCell(x + Math.cos(h + a) * d, y + Math.sin(h + a) * d)];
    const best = Math.max(c, l, r);
    this.onTrail = best > CFG.scentThreshold;
    if (!this.onTrail) return 0;
    return ((r - l) / best) * a * (c >= l && c >= r ? 0.6 : 1.1);
  }

  private smellFood(x: number, y: number): Source | undefined {
    for (const s of this.sources) {
      const dx = s.x - x;
      const dy = s.y - y;
      const range = s.radius + 4;
      if (dx * dx + dy * dy < range * range) return s;
    }
    return undefined;
  }

  private pickUp(i: number, src: Source): void {
    src.amount--;
    this.state[i] = State.CarryHome;
    this.cargo[i] = src.kind;
    this.remembers[i] = 1;
    this.memX[i] = src.x;
    this.memY[i] = src.y;
    this.clock[i] = 0;
    this.wait[i] = CFG.pickupTime * this.rng.range(0.6, 1.4);
    if (src.amount <= 0) {
      this.sources.splice(this.sources.indexOf(src), 1);
      this.sourceVersion++;
      this.respawns.push(this.time + CFG.sourceRespawn);
    }
  }

  private enterNest(i: number): void {
    if (this.state[i] === State.CarryHome) {
      this.delivered++;
      this.buckets[this.bucketSecond]++;
      const trip = this.time - this.tripStart[i];
      this.avgTrip = this.avgTrip ? this.avgTrip + (trip - this.avgTrip) * 0.02 : trip;
    }
    this.state[i] = State.Inside;
    this.wait[i] = this.rng.range(CFG.restMin, CFG.restMax);
  }

  private leaveNest(i: number): void {
    this.state[i] = State.Search;
    this.clock[i] = 0;
    this.tripStart[i] = this.time;
    this.scout[i] = this.rng.next() < CFG.scoutChance ? 1 : 0;
    let h = this.rng.range(0, TAU);
    if (this.remembers[i]) h = Math.atan2(this.memY[i], this.memX[i]);
    else if (!this.scout[i]) h = this.chooseTrail(h);
    this.heading[i] = h;
    this.x[i] = this.px[i] = Math.cos(h) * CFG.nestRadius * 1.05;
    this.y[i] = this.py[i] = Math.sin(h) * CFG.nestRadius * 1.05;
  }

  /** Stronger trails out of the nest attract proportionally more ants. */
  private chooseTrail(fallback: number): number {
    const spokes = 64;
    let total = 0;
    for (let k = 0; k < spokes; k++) total += this.spokeScent(k, spokes);
    if (total < 0.15) return fallback;
    let pick = this.rng.next() * total;
    for (let k = 0; k < spokes; k++) {
      pick -= this.spokeScent(k, spokes);
      if (pick <= 0) return (k / spokes) * TAU;
    }
    return fallback;
  }

  private spokeScent(k: number, spokes: number): number {
    const a = (k / spokes) * TAU;
    return this.scent[this.scentCell(Math.cos(a) * 6, Math.sin(a) * 6)];
  }

  private fadeScent(dt: number): void {
    const n = this.scentSize;
    const keep = Math.pow(0.5, dt / CFG.scentHalfLife);
    const spread = CFG.scentSpread;
    const own = keep * (1 - spread);
    const share = (keep * spread) / 4;
    const a = this.scent;
    const b = this.scentBack;
    for (let y = 1; y < n - 1; y++) {
      const row = y * n;
      for (let c = row + 1; c < row + n - 1; c++) {
        const v = a[c] * own + (a[c - 1] + a[c + 1] + a[c - n] + a[c + n]) * share;
        b[c] = v < 0.002 ? 0 : v;
      }
    }
    this.scent = b;
    this.scentBack = a;
  }
}
