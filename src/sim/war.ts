import { CFG } from './config';
import type { World } from './world';

export const enum Mode {
  Guard = 0,
  Raid = 1,
  Flee = 2,
}

export const WAR = {
  maxFoes: 400,
  foeHealth: 6,
  foeBite: 1.5,
  foeSpeed: 7.5,
  workerHealth: 2,
  workerBite: 0.25,
  soldierHealth: 5,
  soldierBite: 1.3,
  sight: 14,
  reach: 1.5,
  acidReach: 5.5,
  snapEvery: 3,
  snapBite: 3,
  gooRadius: 3.2,
  gooBite: 4,
  /** Chance that medics save an ant that would have died. */
  rescue: 0.65,
  nestHealth: 4500,
  /** Only so many ants fit at the entrance: most damage the nest takes per second. */
  siege: 45,
  garrison: 120,
  reserve: 380,
  raidGap: 25,
  distance: 104,
} as const;

const GRID = 4; // units per cell

/** The rival nest and everyone it sends. The colony's own ants fight from World, using the queries here. */
export class War {
  count = 0;
  readonly x = new Float32Array(WAR.maxFoes);
  readonly y = new Float32Array(WAR.maxFoes);
  readonly px = new Float32Array(WAR.maxFoes);
  readonly py = new Float32Array(WAR.maxFoes);
  readonly heading = new Float32Array(WAR.maxFoes);
  readonly hp = new Float32Array(WAR.maxFoes);
  readonly mode = new Uint8Array(WAR.maxFoes);
  readonly loot = new Float32Array(WAR.maxFoes);
  private readonly wob = new Float32Array(WAR.maxFoes);

  health: number = WAR.nestHealth;
  reserve: number = WAR.reserve;
  taken = false;
  /** Player's order: soldiers attack the rival nest. */
  march = false;
  kills = 0;
  raids = 0;
  raiders = 0;
  /** The raider closest to home, for soldiers to run at. */
  alarm = -1;
  /** Takes food from the stores and returns how much was taken. */
  onSteal: () => number = () => 0;
  /** Stolen food recovered since the last call to takeBack. */
  private recovered = 0;
  private nextRaid = 6;
  toSend = 0;
  private spawnClock = 0;
  private siegeLeft = 0;

  private readonly cells = Math.ceil(CFG.worldSize / GRID);
  private readonly head = new Int32Array(this.cells * this.cells);
  private readonly next = new Int32Array(WAR.maxFoes);
  private readonly antHead = new Int32Array(this.cells * this.cells);
  private readonly antNext = new Int32Array(CFG.maxAnts);

  constructor(private readonly world: World, readonly at: { x: number; y: number }) {
    this.head.fill(-1);
  }

  takeBack(): number {
    const r = this.recovered;
    this.recovered = 0;
    return r;
  }

  private cell(v: number): number {
    return Math.max(0, Math.min(this.cells - 1, Math.floor((v + CFG.worldSize / 2) / GRID)));
  }

  private nearest(head: Int32Array, next: Int32Array, xs: Float32Array, ys: Float32Array, x: number, y: number, range: number, skip?: (i: number) => boolean): number {
    let best = -1;
    let bestD = range * range;
    const x0 = this.cell(x - range);
    const x1 = this.cell(x + range);
    const y1 = this.cell(y + range);
    for (let cy = this.cell(y - range); cy <= y1; cy++)
      for (let cx = x0; cx <= x1; cx++)
        for (let i = head[cy * this.cells + cx]; i >= 0; i = next[i]) {
          const d = (xs[i] - x) ** 2 + (ys[i] - y) ** 2;
          if (d < bestD && !skip?.(i)) {
            bestD = d;
            best = i;
          }
        }
    return best;
  }

  nearestFoe(x: number, y: number, range: number): number {
    return this.count ? this.nearest(this.head, this.next, this.x, this.y, x, y, range, (i) => this.hp[i] <= 0) : -1;
  }

  hurt(j: number, damage: number): void {
    this.hp[j] -= damage;
  }

  /** Throws a foe away from a point. */
  fling(j: number, x: number, y: number, distance: number): void {
    const dx = this.x[j] - x;
    const dy = this.y[j] - y;
    const d = Math.hypot(dx, dy) || 1;
    this.x[j] += (dx / d) * distance;
    this.y[j] += (dy / d) * distance;
  }

  blast(x: number, y: number): void {
    for (let j = 0; j < this.count; j++)
      if (Math.hypot(this.x[j] - x, this.y[j] - y) < WAR.gooRadius) this.hp[j] -= WAR.gooBite;
  }

  hitNest(damage: number): void {
    if (this.taken) return;
    damage = Math.min(damage, this.siegeLeft);
    this.siegeLeft -= damage;
    this.health -= damage;
    if (this.health > 0) return;
    this.health = 0;
    this.taken = true;
    this.march = false;
    // Including anybody who was still packing for a raid.
    this.underway = false;
    this.toSend = 0;
    // With their nest gone, the rest give up.
    for (let j = 0; j < this.count; j++) this.recovered += this.loot[j];
    this.count = 0;
    this.raiders = 0;
    this.alarm = -1;
    this.head.fill(-1);
  }

  private spawn(mode: Mode): void {
    if (this.count >= WAR.maxFoes) return;
    const j = this.count++;
    const a = this.world.random() * Math.PI * 2;
    this.x[j] = this.px[j] = this.at.x + Math.cos(a) * 2;
    this.y[j] = this.py[j] = this.at.y + Math.sin(a) * 2;
    this.heading[j] = a;
    // Later raids send tougher ants.
    this.hp[j] = WAR.foeHealth * (1 + Math.min(1, this.raids * 0.08));
    this.mode[j] = mode;
    this.loot[j] = 0;
    this.wob[j] = 0;
  }

  private remove(j: number): void {
    const last = --this.count;
    for (const a of [this.x, this.y, this.px, this.py, this.heading, this.hp, this.mode, this.loot, this.wob]) a[j] = a[last];
  }

  /** Call before the ants move, so that they see where foes are now. */
  index(): void {
    this.head.fill(-1);
    this.alarm = -1;
    let near = 60 * 60;
    for (let j = 0; j < this.count; j++) {
      const c = this.cell(this.y[j]) * this.cells + this.cell(this.x[j]);
      this.next[j] = this.head[c];
      this.head[c] = j;
      if (this.mode[j] === Mode.Guard) continue;
      const d = this.x[j] ** 2 + this.y[j] ** 2;
      if (d < near) {
        near = d;
        this.alarm = j;
      }
    }
  }

  step(dt: number): void {
    if (this.taken) return;
    this.siegeLeft = WAR.siege * dt;
    const w = this.world;
    this.px.set(this.x);
    this.py.set(this.y);
    this.recruit(dt);

    this.antHead.fill(-1);
    if (this.count)
      for (let i = 0; i < w.count; i++) {
        if (!w.exposed(i)) continue;
        const c = this.cell(w.y[i]) * this.cells + this.cell(w.x[i]);
        this.antNext[i] = this.antHead[c];
        this.antHead[c] = i;
      }

    this.raiders = 0;
    for (let j = this.count - 1; j >= 0; j--) {
      if (this.hp[j] <= 0) {
        this.kills++;
        this.recovered += this.loot[j];
        w.effect('dead', this.x[j], this.y[j]);
        this.remove(j);
        continue;
      }
      if (this.mode[j] !== Mode.Guard) this.raiders++;
      this.stepFoe(j, dt);
    }
  }

  private recruit(dt: number): void {
    this.spawnClock += dt;
    const guards = this.count - this.raiders;
    if (this.march) {
      // Under siege they keep coming, but slowly once the reserve is gone.
      this.reserve = Math.min(WAR.reserve, this.reserve + dt * 1.5);
      if (this.spawnClock > 0.18 && this.reserve >= 1 && guards < WAR.garrison) {
        this.spawnClock = 0;
        this.reserve--;
        this.spawn(Mode.Guard);
      }
      return;
    }
    this.reserve = Math.min(WAR.reserve, this.reserve + dt * 0.4);
    if (this.toSend > 0) {
      if (this.spawnClock > 0.12) {
        this.spawnClock = 0;
        this.toSend--;
        this.spawn(Mode.Raid);
        if (!this.toSend) this.nextRaid = WAR.raidGap;
      }
    } else if (this.raiders === 0) {
      if (this.underway) {
        this.underway = false;
        this.raids++;
      }
      this.nextRaid -= dt;
      if (this.nextRaid <= 0) {
        const might = Math.max(0.4, Math.min(2.2, this.world.count / 900));
        this.toSend = Math.round(Math.min(130, 16 + this.raids * 8) * might);
        this.underway = true;
      }
    }
    if (guards < 14 && this.spawnClock > 1) {
      this.spawnClock = 0;
      this.spawn(Mode.Guard);
    }
  }
  /** A raid is on its way or under attack. */
  underway = false;

  private stepFoe(j: number, dt: number): void {
    const w = this.world;
    const x = this.x[j];
    const y = this.y[j];
    const mode = this.mode[j];
    const homeX = this.at.x - x;
    const homeY = this.at.y - y;
    const fromHome = Math.hypot(homeX, homeY);
    this.wob[j] = this.wob[j] * 0.94 + (w.random() - 0.5) * 0.5;
    let want = this.heading[j] + this.wob[j] * 0.4;
    let pace = WAR.foeSpeed;

    const near = this.nearest(this.antHead, this.antNext, w.x, w.y, x, y, mode === Mode.Guard ? 10 : 2.2);
    if (near >= 0) {
      const dx = w.x[near] - x;
      const dy = w.y[near] - y;
      if (dx * dx + dy * dy < WAR.reach * WAR.reach) {
        w.hurtAnt(near, WAR.foeBite * dt);
        // Workers nip back. Soldiers do their own fighting.
        if (!w.isSoldier(near)) this.hp[j] -= WAR.workerBite * dt;
        // A soldier pins its opponent. Raiders push past workers.
        pace *= w.isSoldier(near) || mode === Mode.Guard ? 0.15 : 0.6;
      }
      if (mode === Mode.Guard || w.isSoldier(near)) want = Math.atan2(dy, dx);
    }
    if (mode === Mode.Guard) {
      if (fromHome > 22 || (near < 0 && fromHome > 12)) want = w.aim(x, y, this.at.x, this.at.y) + this.wob[j];
      if (near < 0) pace *= 0.5;
    } else if (mode === Mode.Raid) {
      if (near < 0 || !w.isSoldier(near)) want = w.aim(x, y, 0, 0) + this.wob[j];
      if (x * x + y * y < 9) {
        this.loot[j] = this.onSteal();
        this.mode[j] = Mode.Flee;
      }
    } else {
      if (near < 0 || !w.isSoldier(near)) want = w.aim(x, y, this.at.x, this.at.y) + this.wob[j];
      pace *= 0.9;
      if (fromHome < 3) {
        this.remove(j);
        return;
      }
    }
    const m = w.walk(x, y, this.heading[j], want, pace * dt, 7 * dt);
    this.x[j] = m.x;
    this.y[j] = m.y;
    this.heading[j] = m.h;
  }
}
