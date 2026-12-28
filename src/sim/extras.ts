import type { Colony } from './colony';
import { CFG, type RegionId } from './config';
import { RANKS } from './abilities';
import { Rng } from './rng';

/** Seconds: a golden ant's flight, the gap between them, a rush, a side job's gap. */
export const GOLD = { flight: 13, first: 25, gap: [70, 125], rush: 20, pace: 1.4, streak: 5, more: 0.15 } as const;
export const JOB = { from: 2, first: 30, gap: [50, 90], sheets: 8, star: 0.01, most: 50 } as const;

export type Prize = 'windfall' | 'rush' | 'boom' | 'catering';
export type JobKind = 'haul' | 'dig' | 'crumbs' | 'promote' | 'squash' | 'meetings' | 'sheets';
export interface Job {
  kind: JobKind;
  title: string;
  task: string;
  need: number;
  /** Seconds it takes in all, and seconds left. */
  time: number;
  left: number;
  reward: number;
  was: number;
}
export type Extra = { kind: 'flying' | 'missed' | 'offered' | 'late' } | { kind: 'caught'; prize: Prize; food: number; streak: number } | { kind: 'done'; food: number; star: boolean } | { kind: 'sheet'; n: number };

/** What is blowing about, in each place. */
export const LITTER: Record<RegionId, string> = {
  yard: 'sweet wrappers', kitchen: 'shopping lists', pantry: 'price labels', street: 'bus tickets', city: 'parking tickets', country: 'ballot papers', earth: 'postcards', campus: 'expense forms', moon: 'cheese labels', space: 'parcel labels',
};
const TITLES: Record<JobKind, string[]> = {
  haul: ['The Queen is peckish', 'Quarterly target, moved up', 'Somebody promised a buffet'],
  dig: ['The basement needs a basement', 'Dig like nobody is invoicing'],
  crumbs: ['Working lunch', 'Morale is low, bread is cheap'],
  promote: ['Somebody deserves a badge', 'The budget must be spent today'],
  squash: ['Pest control, the other way round', 'Competitors in reception'],
  meetings: ['This could have been an email', 'Free the corridor'],
  sheets: ['It was all in one pile', 'Who opened a window?'],
};

/**
 * Treats for whoever is watching: a golden ant that flies past, and small jobs with a clock on them.
 * It only runs while somebody is looking, has dice of its own, and missing out costs nothing.
 */
export class Extras {
  /** Whether anybody is there to see it. The interface says so. */
  watched = false;
  /** Where they are looking, and how much ground they can see. */
  look = { x: 0, y: 0, wide: 24, deep: 18 };
  /** Ground the player can see and reach, if the interface knows better. */
  scatter?: (n: number) => { x: number; y: number }[];
  /** Seconds into its flight, if there is one. */
  flight?: number;
  rush = 0;
  streak = 0;
  caught = 0;
  /** Jobs done. Each one is a little more of everything for good. */
  stars = 0;
  job?: Job;
  sheets: { x: number; y: number }[] = [];
  /** For the interface to celebrate, oldest first. */
  readonly news: Extra[] = [];
  dug = 0;
  dropped = 0;
  adjourned = 0;
  private nextGold: number = GOLD.first;
  private nextJob: number = JOB.first;
  private last?: JobKind;
  private readonly rng: Rng;

  constructor(private readonly c: Colony, seed: number) {
    this.rng = new Rng(seed ^ 0x601d);
  }
  /** Extra on top of all income. */
  get boost(): number {
    return Math.min(JOB.most, this.stars) * JOB.star + (this.rush > 0 ? 1 : 0);
  }
  /** Income worth going by, for sizing prizes. Never so little that a prize is an insult. */
  private worth(seconds: number, least: number): number {
    return Math.max(least, this.c.steady * seconds);
  }
  /** A new place: whatever was going on is not going on here. */
  clear(): void {
    this.flight = this.job = undefined;
    this.sheets = [];
  }

  step(dt: number): void {
    if (this.rush > 0) {
      this.rush = Math.max(0, this.rush - dt);
      if (!this.rush) this.c.refresh();
    }
    if (this.job) {
      // Nobody can pick things up from behind a memo.
      if (this.watched || this.job.kind !== 'sheets') this.job.left -= dt;
      if (this.count(this.job) >= this.job.need) this.finish(this.job);
      else if (this.job.left <= 0) {
        this.drop();
        this.news.push({ kind: 'late' });
      }
    }
    if (!this.watched) return;
    if (this.flight !== undefined) {
      this.flight += dt;
      if (this.flight > GOLD.flight) {
        this.flight = undefined;
        this.streak = 0;
        this.news.push({ kind: 'missed' });
      }
    } else if ((this.nextGold -= dt) <= 0) {
      this.nextGold = this.rng.range(GOLD.gap[0], GOLD.gap[1]);
      this.flight = 0;
      this.news.push({ kind: 'flying' });
    }
    if (!this.job && this.c.chapter >= JOB.from && (this.nextJob -= dt) <= 0) this.offer();
  }

  // ------------------------------------------------------------ the golden ant
  catch(): boolean {
    if (this.flight === undefined) return false;
    this.flight = undefined;
    this.streak = Math.min(GOLD.streak, this.streak + 1);
    const { c } = this;
    const choices: Prize[] = ['windfall', 'rush', 'catering'];
    if (c.laying && !c.full && c.world.count < CFG.maxAnts - 40) choices.push('boom');
    // The first one ought to be easy to understand.
    const prize = this.caught++ ? choices[this.rng.int(choices.length)] : 'windfall';
    const more = 1 + (this.streak - 1) * GOLD.more;
    let food = 0;
    if (prize === 'windfall') c.treat((food = this.worth(30, 25) * more));
    else if (prize === 'rush') {
      this.rush = GOLD.rush * more;
      c.refresh();
    } else if (prize === 'boom') c.boom(Math.ceil(Math.min(40, Math.max(5, c.world.count * 0.06)) * more));
    else c.cater(Math.round(4 * more));
    this.news.push({ kind: 'caught', prize, food, streak: this.streak });
    return true;
  }

  // ----------------------------------------------------------------- side jobs
  private total(kind: JobKind): number {
    const { c } = this;
    if (kind === 'haul') return c.earned;
    if (kind === 'dig') return this.dug;
    if (kind === 'crumbs') return this.dropped;
    if (kind === 'promote') return Object.values(c.ranks).reduce((a, b) => a + b, 0);
    if (kind === 'squash') return c.world.bugs?.kills ?? 0;
    if (kind === 'meetings') return this.adjourned;
    return JOB.sheets - this.sheets.length;
  }
  count(j: Job): number {
    return Math.max(0, this.total(j.kind) - j.was);
  }
  /** What could be asked for here and now, so that nothing is ever impossible. */
  possible(): JobKind[] {
    const { c } = this;
    const w = c.world;
    const out: JobKind[] = ['sheets', 'crumbs'];
    if (c.steady > 0.2) out.push('haul');
    if (c.diggers > 0 && c.soilRate > 0.05) out.push('dig');
    if (RANKS.some((r) => c.unlocked(r.id) && c.rankCost(r.id) <= c.food)) out.push('promote');
    if (c.soldiers > 0 && (w.bugs?.list.filter((b) => b.seen && !b.type.boss && b.hp > 0).length ?? 0) >= 3) out.push('squash');
    if ((w.campus?.meetings.length ?? 0) >= 2) out.push('meetings');
    return out;
  }
  private offer(): void {
    const kinds = this.possible().filter((k) => k !== this.last);
    this.start(kinds[this.rng.int(kinds.length)]);
  }
  start(kind: JobKind): void {
    const { c, rng } = this;
    const litter = LITTER[c.world.region];
    const [task, need, time] = ({
      haul: ['Bring in food', Math.ceil(c.steady * 50 * 1.2), 50],
      dig: ['Dig up soil. More diggers would help', Math.ceil(c.soilRate * 60 * 1.25), 60],
      crumbs: ['Drop crumbs near a trail', 4, 45],
      promote: ['Give any department head a raise', 1, 60],
      squash: ['Tap competitors and see them off', 2, 120],
      meetings: ['Tap meetings to break them up', 2, 45],
      sheets: [`Tap the ${litter} before they blow away`, JOB.sheets, 30],
    } as const)[kind];
    this.sheets = [];
    if (kind === 'sheets') {
      const p = c.world.place;
      const seen = this.scatter?.(JOB.sheets) ?? [];
      for (let k = 0; k < JOB.sheets; k++) {
        const a = (k / JOB.sheets) * Math.PI * 2 + rng.range(-0.3, 0.3);
        const r = rng.range(0.35, 1);
        const at = seen[k] ?? { x: this.look.x + Math.cos(a) * r * this.look.wide, y: this.look.y + Math.sin(a) * r * this.look.deep };
        this.sheets.push({ x: Math.max(p.west + 5, Math.min(p.east - 5, at.x)), y: Math.max(p.north + 5, Math.min(p.south - 5, at.y)) });
      }
    }
    this.last = kind;
    this.job = { kind, title: TITLES[kind][rng.int(TITLES[kind].length)], task, need, time, left: time, reward: this.worth(35, 30), was: this.total(kind) };
    this.news.push({ kind: 'offered' });
  }
  /** Picks a sheet up off the ground. */
  pick(k: number): boolean {
    if (this.job?.kind !== 'sheets' || !this.sheets[k]) return false;
    this.sheets.splice(k, 1);
    this.news.push({ kind: 'sheet', n: JOB.sheets - this.sheets.length });
    return true;
  }
  private drop(): void {
    this.job = undefined;
    this.sheets = [];
    this.nextJob = this.rng.range(JOB.gap[0], JOB.gap[1]);
  }
  private finish(j: Job): void {
    this.drop();
    this.stars++;
    this.c.treat(j.reward);
    this.news.push({ kind: 'done', food: j.reward, star: this.stars <= JOB.most });
  }
}
