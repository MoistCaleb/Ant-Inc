import {
  CARRY, DIG, LAY, RANKS, SMELL, SPEED, TRAITS, VALUE, type RankId, type TraitId,
} from './abilities';
import { CFG } from './config';
import { World } from './world';

export const EGG_COST = 3;
export const HATCH_SECONDS = 14;
export const OFFLINE_CAP = 8 * 3600;
export const OFFLINE_SHARE = 0.5;
const CRUMB_CHARGES = 3;
const CRUMB_REFILL = 15;
const SAVE_VERSION = 1;

export interface Save {
  v: number;
  seed: number;
  at: number;
  ants: number;
  eggs: number;
  food: number;
  soil: number;
  earned: number;
  housing: number;
  diggers: number;
  laying: boolean;
  ranks: Record<string, number>;
  traits: string[];
  foodRate: number;
  soilRate: number;
  played: number;
}

/** The business: food, soil, eggs, housing and abilities, on top of the swarm. */
export class Colony {
  world: World;
  food = 5;
  soil = 0;
  /** All food ever delivered. */
  earned = 0;
  housing = 0;
  laying = true;
  /** Seconds until each egg hatches, oldest first. */
  eggs: number[] = [];
  readonly ranks: Record<RankId, number> = { jaws: 0, stride: 0, queen: 0, dig: 0, antennae: 0 };
  readonly traits = new Set<TraitId>();
  crumbs = CRUMB_CHARGES;
  private crumbClock = 0;
  private layClock = 0;
  foodRate = 0;
  soilRate = 0;
  played = 0;

  constructor(seed: number, ants = 1) {
    this.world = new World(seed);
    this.world.traits.diggers = 0.2;
    this.world.setPopulation(ants);
  }

  // -------------------------------------------------------------- numbers

  get capacity(): number {
    return Math.min(CFG.maxAnts, Math.floor(10 * Math.pow(1.6, this.housing) * (this.traits.has('bivouac') ? 1.4 : 1)));
  }
  get housingCost(): number {
    return Math.round(15 * Math.pow(2.4, this.housing));
  }
  get housingMaxed(): boolean {
    return this.capacity >= CFG.maxAnts;
  }
  get layRate(): number {
    return (0.12 + this.world.count * 0.004) * LAY(this.ranks.queen) * (this.traits.has('sun') ? 1.5 : 1);
  }
  get hatchSeconds(): number {
    return HATCH_SECONDS / (this.traits.has('sun') ? 2 : 1);
  }
  get full(): boolean {
    return this.world.count + this.eggs.length >= this.capacity;
  }
  rankCost(id: RankId): number {
    const r = RANKS.find((k) => k.id === id)!;
    return this.ranks[id] >= r.max ? Infinity : Math.round(r.cost * Math.pow(r.growth, this.ranks[id]));
  }

  // -------------------------------------------------------------- actions

  buyRank(id: RankId): boolean {
    const cost = this.rankCost(id);
    if (this.food < cost) return false;
    this.food -= cost;
    this.ranks[id]++;
    this.applyTraits();
    return true;
  }

  buyTrait(id: TraitId): boolean {
    const t = TRAITS.find((k) => k.id === id)!;
    if (this.traits.has(id) || this.food < t.cost) return false;
    this.food -= t.cost;
    this.traits.add(id);
    this.applyTraits();
    return true;
  }

  digChamber(): boolean {
    if (this.housingMaxed || this.soil < this.housingCost) return false;
    this.soil -= this.housingCost;
    this.housing++;
    this.applyTraits();
    return true;
  }

  set diggers(share: number) {
    this.world.traits.diggers = Math.max(0, Math.min(0.8, share));
  }
  get diggers(): number {
    return this.world.traits.diggers;
  }

  dropCrumbs(x: number, y: number): 'ok' | 'empty' | 'blocked' {
    if (this.crumbs < 1) return 'empty';
    // Worth a few seconds of income, so it helps without replacing foragers.
    if (!this.world.addFood(x, y, Math.round(10 + this.foodRate * 6))) return 'blocked';
    this.crumbs--;
    return 'ok';
  }

  private applyTraits(): void {
    const t = this.world.traits;
    t.carry = CARRY(this.ranks.jaws) * (this.traits.has('crop') ? 1.5 : 1);
    t.speed = SPEED(this.ranks.stride);
    t.dig = DIG(this.ranks.dig);
    t.smell = SMELL(this.ranks.antennae);
    t.value = VALUE(this.ranks.antennae);
    t.tandem = this.traits.has('tandem');
    t.trunk = this.traits.has('trunk');
    t.team = this.traits.has('team');
    t.moundRadius = 5 + this.housing * 0.35;
  }

  // ----------------------------------------------------------------- step

  step(): void {
    const dt = CFG.dt;
    const w = this.world;
    this.played += dt;
    w.step();
    const f = w.takeFood();
    const s = w.takeSoil();
    this.food += f;
    this.earned += f;
    this.soil += s;
    // Smoothed over roughly ten seconds.
    const k = dt / 10;
    this.foodRate += (f / dt - this.foodRate) * k;
    this.soilRate += (s / dt - this.soilRate) * k;

    this.layClock = Math.min(1, this.layClock + this.layRate * dt);
    while (this.layClock >= 1 && this.laying && !this.full && this.food >= EGG_COST) {
      this.layClock--;
      this.food -= EGG_COST;
      this.eggs.push(HATCH_SECONDS);
    }
    const speed = HATCH_SECONDS / this.hatchSeconds;
    let hatched = 0;
    for (let i = 0; i < this.eggs.length; i++) {
      this.eggs[i] -= dt * speed;
      if (this.eggs[i] <= 0) hatched++;
    }
    if (hatched) {
      this.eggs.splice(0, hatched);
      w.setPopulation(w.count + hatched);
    }

    if (this.crumbs < CRUMB_CHARGES) {
      this.crumbClock += dt;
      if (this.crumbClock >= CRUMB_REFILL) {
        this.crumbClock = 0;
        this.crumbs++;
      }
    }
  }

  // --------------------------------------------------------------- saving

  save(now: number): Save {
    return {
      v: SAVE_VERSION, seed: this.world.seed, at: now, ants: this.world.count, eggs: this.eggs.length,
      food: this.food, soil: this.soil, earned: this.earned, housing: this.housing, diggers: this.diggers,
      laying: this.laying, ranks: { ...this.ranks }, traits: [...this.traits],
      foodRate: this.foodRate, soilRate: this.soilRate, played: this.played,
    };
  }

  /** Rebuilds a colony. Bad or missing values fall back to safe ones; returns undefined if it is not a save at all. */
  static load(data: unknown): Colony | undefined {
    const d = data as Partial<Save> | null;
    if (!d || typeof d !== 'object' || d.v !== SAVE_VERSION) return undefined;
    const num = (v: unknown, lo: number, hi: number, or: number) =>
      typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : or;
    const c = new Colony(Math.floor(num(d.seed, 1, 2 ** 31, 7)), Math.floor(num(d.ants, 1, CFG.maxAnts, 1)));
    c.food = num(d.food, 0, 1e15, 0);
    c.soil = num(d.soil, 0, 1e15, 0);
    c.earned = num(d.earned, 0, 1e15, 0);
    c.housing = Math.floor(num(d.housing, 0, 30, 0));
    c.diggers = num(d.diggers, 0, 0.8, 0.2);
    c.laying = d.laying !== false;
    c.foodRate = num(d.foodRate, 0, 1e9, 0);
    c.soilRate = num(d.soilRate, 0, 1e9, 0);
    c.played = num(d.played, 0, 1e12, 0);
    for (const r of RANKS) c.ranks[r.id] = Math.floor(num(d.ranks?.[r.id], 0, r.max, 0));
    for (const t of TRAITS) if (Array.isArray(d.traits) && d.traits.includes(t.id)) c.traits.add(t.id);
    const eggs = Math.floor(num(d.eggs, 0, CFG.maxAnts, 0));
    for (let i = 0; i < eggs; i++) c.eggs.push(((i + 1) / eggs) * HATCH_SECONDS);
    c.applyTraits();
    return c;
  }

  /** Pays out time spent away. Returns what was earned. */
  awayFor(seconds: number): { seconds: number; food: number; soil: number } {
    const s = Math.max(0, Math.min(OFFLINE_CAP, Number.isFinite(seconds) ? seconds : 0));
    const food = this.foodRate * s * OFFLINE_SHARE;
    const soil = this.soilRate * s * OFFLINE_SHARE;
    this.food += food;
    this.earned += food;
    this.soil += soil;
    return { seconds: s, food, soil };
  }
}
