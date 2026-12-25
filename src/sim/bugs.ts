import type { World } from './world';
import { WAR } from './war';

export type BugKind = 'headhunter' | 'hiddenfee' | 'auditor' | 'fasttrack' | 'identity' | 'consultant' | 'spy' | 'downsizer' | 'redtape' | 'landlord';

export interface BugType {
  id: BugKind;
  name: string;
  species: string;
  /** How it fights, for the player. */
  how: string;
  fact: string;
  hp: number;
  /** Damage of one bite, and seconds between bites. */
  bite: number;
  every: number;
  speed: number;
  radius: number;
  sight: number;
  /** How far from home it strays. */
  range: number;
  /** Food in the body, before the colony's size is counted. */
  food: number;
  /** Closest it lives to the nest. */
  from: number;
  /** Bugs beaten before the first of these turns up, and how many there are. */
  after: number;
  many: number;
}

const list: BugType[] = [
  {
    id: 'headhunter', name: 'Headhunter', species: 'Ant-eating spider, Zodarion',
    how: 'Bites, backs off, and comes in again.',
    fact: 'Zodarion spiders eat nothing but ants. They strike and retreat before the ant can hit back.',
    hp: 26, bite: 3, every: 2.4, speed: 8.5, radius: 1.8, sight: 13, range: 26, food: 90, from: 58, after: 0, many: 4,
  },
  {
    id: 'hiddenfee', name: 'Hidden Fee', species: 'Antlion larva',
    how: 'Never moves. Waits at the bottom of a pit.',
    fact: 'Antlions dig pits in loose soil and flick sand at ants to knock them down to the jaws at the bottom.',
    hp: 40, bite: 3, every: 2.4, speed: 0, radius: 2.6, sight: 3.6, range: 0, food: 110, from: 62, after: 0, many: 3,
  },
  {
    id: 'auditor', name: 'Auditor', species: 'Ground beetle',
    how: 'Slow and armoured. Untrained workers barely scratch it.',
    fact: 'Ground beetles are heavily armoured night hunters, with hard wing cases that shield the whole back.',
    hp: 110, bite: 4, every: 2.2, speed: 6, radius: 2.8, sight: 12, range: 30, food: 320, from: 95, after: 1, many: 3,
  },
  {
    id: 'fasttrack', name: 'Fast Track', species: 'Tiger beetle',
    how: 'Blistering dashes with pauses in between. Hit it while it is stopped.',
    fact: 'Tiger beetles run so fast that they go blind, and have to keep stopping to find their prey again.',
    hp: 60, bite: 3, every: 1.2, speed: 30, radius: 2, sight: 22, range: 44, food: 200, from: 80, after: 3, many: 2,
  },
  {
    id: 'identity', name: 'Identity Thief', species: 'Assassin bug, Acanthaspis petax',
    how: 'Wears the ants it eats. Every victim makes it tougher.',
    fact: 'Young assassin bugs pile dead ants on their backs. Jumping spiders attack the ones without a pile about ten times as often.',
    hp: 80, bite: 3, every: 2.6, speed: 4.5, radius: 2.2, sight: 11, range: 28, food: 260, from: 85, after: 6, many: 2,
  },
  {
    id: 'consultant', name: 'Consultant', species: 'Alcon blue caterpillar',
    how: 'Harmless, until it reaches the nest and eats a share of the food. Guards let it past: it smells like family.',
    fact: 'It smells so much like an ant larva that ants carry it home and feed it mouth to mouth, ahead of their own young.',
    hp: 70, bite: 0, every: 9, speed: 2.6, radius: 1.8, sight: 0, range: 999, food: 420, from: 90, after: 10, many: 1,
  },
  {
    id: 'spy', name: 'Corporate Spy', species: 'Ant-mimicking spider, Cosmophasis',
    how: 'Looks and smells like staff. Nobody notices until it bites.',
    fact: 'This jumping spider wears the scent of the green tree ants it robs, and takes larvae straight from their jaws.',
    hp: 55, bite: 3, every: 3.4, speed: 7.5, radius: 1.5, sight: 14, range: 60, food: 300, from: 60, after: 15, many: 2,
  },
  {
    id: 'downsizer', name: 'Downsizer', species: 'Ant-decapitating fly, Pseudacteon',
    how: 'Hovers out of reach and dives. Hit it when it lands, or use acid.',
    fact: 'Its larva grows inside the head of a fire ant until the head falls off. One fly can stop hundreds of ants from foraging.',
    hp: 45, bite: 3, every: 3, speed: 12, radius: 1.6, sight: 18, range: 40, food: 260, from: 75, after: 20, many: 2,
  },
  {
    id: 'redtape', name: 'Red Tape', species: 'Centipede',
    how: 'Long, quick and bites constantly. Bring soldiers.',
    fact: 'Centipedes hunt with a pair of front legs that have become venomous claws.',
    hp: 480, bite: 5, every: 0.8, speed: 9, radius: 3.2, sight: 16, range: 40, food: 1000, from: 150, after: 26, many: 2,
  },
  {
    id: 'landlord', name: 'The Landlord', species: 'Wolf spider',
    how: 'Owns the patio. Collects rent in ants.',
    fact: 'Wolf spiders build no web. They run their prey down, helped by some of the best eyesight of any spider.',
    hp: 34000, bite: 14, every: 0.28, speed: 8, radius: 7.5, sight: 24, range: 34, food: 2500, from: 0, after: Infinity, many: 0,
  },
];
export const BUGS = Object.fromEntries(list.map((t) => [t.id, t])) as Record<BugKind, BugType>;

export interface Bug {
  id: number;
  type: BugType;
  x: number;
  y: number;
  px: number;
  py: number;
  h: number;
  hx: number;
  hy: number;
  hp: number;
  max: number;
  clock: number;
  goal: number;
  /** Seconds since something last hurt it. */
  calm: number;
  /** False while it passes for one of ours. */
  seen: boolean;
  /** Ants it has eaten. */
  meals: number;
  /** Height off the ground. */
  lift: number;
}

const RESPAWN = 45;

/** Predators. They hold territories, eat ants, and turn into food when they lose. */
export class Bugs {
  readonly list: Bug[] = [];
  /** Total beaten, and whether the patio boss is gone for good. */
  kills = 0;
  eaten = 0;
  evicted = false;
  private waiting: { kind: BugKind; at: number }[] = [];
  /** Kinds that have moved in so far. */
  readonly met = new Set<BugKind>();
  /** Called when a consultant gets in. */
  onFee?: () => void;
  private nextId = 1;
  private tick = 0;

  constructor(private readonly world: World) {}

  /** New kinds move in as word gets round. */
  private recruit(): void {
    for (const t of list) {
      if (this.kills < t.after || this.met.has(t.id)) continue;
      this.met.add(t.id);
      for (let n = 0; n < t.many; n++) this.settle(t.id);
    }
  }

  /** Finds a new bug somewhere to live, away from every nest of ours. */
  private settle(kind: BugKind): void {
    const w = this.world;
    const t = BUGS[kind];
    for (let n = 0; n < 60; n++) {
      const a = w.random() * Math.PI * 2;
      const d = t.from + w.random() ** 1.5 * (w.half - t.from - 12);
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      if (!w.clear(x, y, t.radius + 2) || w.bases.some((b, i) => i > 0 && Math.hypot(b.x - x, b.y - y) < 55)) continue;
      if (this.list.some((b) => Math.hypot(b.x - x, b.y - y) < 34)) continue;
      // Nobody appears out of thin air on ground we know: a bug walks in from the edge, and a pit is dug where no ant is looking.
      const seen = w.isKnown(x, y);
      if (seen && !t.speed && w.anyoneNear(x, y, 60)) continue;
      const b = this.add(t, x, y, 1 + d / 260);
      if (seen && t.speed) {
        for (let r = w.half * 1.4; r > d; r -= 6) {
          if (!w.clear(Math.cos(a) * r, Math.sin(a) * r, t.radius + 2)) continue;
          b.x = b.px = Math.cos(a) * r;
          b.y = b.py = Math.sin(a) * r;
          break;
        }
      }
      return;
    }
    this.waiting.push({ kind, at: w.time + 10 });
  }

  private add(type: BugType, x: number, y: number, tough: number): Bug {
    const hp = type.hp * tough;
    const b: Bug = { id: this.nextId++, type, x, y, px: x, py: y, hx: x, hy: y, h: this.world.random() * 6.28, hp, max: hp, clock: 0, goal: 0, calm: 99, seen: type.id !== 'spy', meals: 0, lift: 0 };
    this.list.push(b);
    return b;
  }

  /** The boss of the patio moves in. */
  landlord(): void {
    if (this.evicted || this.list.some((b) => b.type.id === 'landlord')) return;
    this.add(BUGS.landlord, 0, -248, 1);
  }

  /** The closest bug to a point that ants can see. */
  near(x: number, y: number, range: number): Bug | undefined {
    let best: Bug | undefined;
    let bestD = range;
    for (const b of this.list) {
      // Guards wave these two through.
      if (!b.seen || b.type.id === 'consultant') continue;
      const d = Math.hypot(b.x - x, b.y - y) - b.type.radius;
      if (d < bestD) [best, bestD] = [b, d];
    }
    return best;
  }

  blast(x: number, y: number): void {
    for (const b of this.list)
      if (Math.hypot(b.x - x, b.y - y) < b.type.radius + WAR.gooRadius) b.hp -= WAR.gooBite;
  }

  step(dt: number): void {
    const w = this.world;
    this.tick++;
    this.recruit();
    for (let i = this.waiting.length - 1; i >= 0; i--)
      if (w.time >= this.waiting[i].at) this.settle(this.waiting.splice(i, 1)[0].kind);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i];
      if (b.hp <= 0) {
        this.list.splice(i, 1);
        this.kills++;
        w.effect('dead', b.x, b.y);
        if (b.type.id === 'landlord') this.evicted = true;
        else this.waiting.push({ kind: b.type.id, at: w.time + RESPAWN });
        // The body feeds a big colony for a while, and a small one for longer.
        w.addBody(b.x, b.y, Math.round(b.type.food * (b.max / b.type.hp) * (2.5 + w.count / 120)));
        continue;
      }
      this.stepBug(b, dt, (this.tick + b.id) % 3 === 0);
    }
  }

  private target = new Map<number, number>();

  private stepBug(b: Bug, dt: number, look: boolean): void {
    const w = this.world;
    const t = b.type;
    b.px = b.x;
    b.py = b.y;
    b.clock += dt;
    b.calm += dt;
    const reach = t.radius + 1.4;
    if (look) {
      let best = -1;
      let bestD = t.sight ** 2;
      let hurt = 0;
      const { traits } = w;
      const acid = traits.acid ? reach + 3.5 : reach;
      // Out of jaw range, though not always out of acid range.
      const flying = b.lift > 0.8;
      const ignored = !b.seen || t.id === 'consultant';
      const armour = t.id === 'auditor' && traits.mob === 1 ? 0.5 : 1;
      for (let i = 0; i < w.count; i++) {
        const dx = w.x[i] - b.x;
        const dy = w.y[i] - b.y;
        const d = dx * dx + dy * dy;
        if (d >= bestD && d > acid * acid) continue;
        if (!w.exposed(i)) continue;
        if (d < bestD) [best, bestD] = [i, d];
        const soldier = w.isSoldier(i);
        if (flying && !(soldier && traits.acid)) continue;
        if (ignored && w.strike !== b) continue;
        if (d < reach * reach || (soldier && d < acid * acid)) hurt += soldier ? WAR.soldierBite * traits.power * (traits.snap ? 1.8 : 1) : w.striking(i) ? traits.mob * armour : WAR.workerBite * armour;
      }
      this.target.set(b.id, best);
      if (hurt) {
        // Only so many jaws fit around one bug, so even an army needs a few seconds.
        b.hp -= Math.min(hurt * dt * 3, (b.max / 6) * dt * 3);
        b.calm = 0;
        b.seen = true;
      }
    }
    if (b.calm > 8) b.hp = Math.min(b.max, b.hp + b.max * 0.04 * dt);
    if (t.id === 'consultant') {
      this.stepConsultant(b, dt);
      return;
    }
    if (t.id === 'spy' && b.calm > 12 && b.clock > 12) b.seen = false;
    const prey = this.target.get(b.id) ?? -1;
    let want = b.h;
    let turn = 3.5;
    let pace = t.speed * (traitsSlow(w, b) ? 0.55 : 1);
    if (prey >= 0 && prey < w.count && w.exposed(prey)) {
      const dx = w.x[prey] - b.x;
      const dy = w.y[prey] - b.y;
      const d = Math.hypot(dx, dy);
      want = Math.atan2(dy, dx);
      if (d < reach) {
        pace *= 0.1;
        if (b.clock > t.every) {
          b.clock = 0;
          const before = w.health[prey];
          w.hurtAnt(prey, t.bite);
          b.seen = true;
          if (before > 0 && w.health[prey] <= 0) {
            this.eaten++;
            b.meals++;
            if (t.id === 'identity' && b.meals <= 12) {
              b.max += t.hp * 0.12;
              b.hp = Math.min(b.max, b.hp + t.hp * 0.2);
            }
          }
        }
      }
      // Bite, then back away until ready to bite again.
      if (t.id === 'headhunter' && b.clock < t.every * 0.55 && d < 7) {
        want += Math.PI;
        pace = t.speed * 0.8;
        turn = 12;
      }
    } else {
      if (w.random() < dt * 0.5) b.goal = w.random() * Math.PI * 2;
      want = b.goal;
      if (Math.hypot(b.hx - b.x, b.hy - b.y) < t.range * 1.2) pace *= 0.35;
    }
    if (t.id === 'fasttrack') {
      // Runs blind, stops to look, runs again.
      const beat = (w.time + b.id * 0.7) % 2.1;
      if (beat > 0.6) {
        pace = 0;
        turn = 9;
      } else turn = 0.8;
    }
    if (t.id === 'downsizer') {
      const diving = b.clock > t.every * 0.8 && prey >= 0;
      const down = diving || b.clock < 0.9;
      b.lift += ((down ? 0.2 : 4) - b.lift) * Math.min(1, dt * 5);
    }
    const home = Math.hypot(b.hx - b.x, b.hy - b.y);
    if (home > t.range || Math.hypot(b.x, b.y) < 40) want = Math.atan2(b.hy - b.y, b.hx - b.x);
    if (!t.speed) {
      b.h += 0.4 * dt;
      return;
    }
    this.move(b, want, pace * dt, turn * dt);
  }

  private move(b: Bug, want: number, pace: number, turn: number): void {
    const m = this.world.walk(b.x, b.y, b.h, want, pace, turn);
    b.x = m.x;
    b.y = m.y;
    b.h = m.h;
  }

  /** Strolls to the nest, helps itself, and leaves as a butterfly. */
  private stepConsultant(b: Bug, dt: number): void {
    this.move(b, Math.atan2(-b.y, -b.x) + Math.sin(this.world.time * 0.7) * 0.4, b.type.speed * dt, 3 * dt);
    if (Math.hypot(b.x, b.y) > 3) return;
    this.onFee?.();
    this.list.splice(this.list.indexOf(b), 1);
    this.waiting.push({ kind: b.type.id, at: this.world.time + RESPAWN * 2 });
  }
}

/** Mobbed bugs are held by the legs. */
const traitsSlow = (w: World, b: Bug) => w.traits.mob > 1 && b.calm < 0.5;
