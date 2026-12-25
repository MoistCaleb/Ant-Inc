import type { BugKind } from './bugs';
import { City, type Address, type Trade } from './city';
import { COUNTRY } from './config';
import { State } from './state';
import type { World } from './world';

/** Name, what it is known for, where, and how many votes it has. There are 538, and nobody remembers why. */
const PLACES: [string, Trade, number, number, number][] = [
  ['Corn Dog', 'farm', -64, 14, 9], ['Middling', 'town', 56, -38, 16], ['Gravy Boat', 'town', 22, 74, 16], ['Mile Up', 'town', -122, -30, 14], ['Big Sky', 'town', -100, -112, 8],
  ['Cold Snap', 'town', 14, -128, 15], ['Deep Dish', 'town', 112, -92, 28], ['Twang', 'town', 112, 30, 16], ['Barbecue', 'town', -20, 150, 54], ['Fort Enormous', 'fort', -92, 92, 12],
  ['Swamp Jazz', 'town', 86, 132, 13], ['Motor Works', 'town', 176, -138, 22], ['Cheesesteak', 'town', 222, -62, 27], ['Old Harbour', 'town', 270, -158, 17], ['The Big Crumb', 'exchange', 280, -92, 42],
  ['Peach Street', 'town', 180, 84, 23], ['Retirement', 'town', 238, 160, 42], ['Gerrymander', 'town', 168, -20, 22], ['Saltwater', 'town', -186, -78, 10], ['Lost Wages', 'town', -200, 30, 10],
  ['Cactus', 'town', -160, 148, 16], ['Area Fifty-Something', 'air', -148, 60, 8], ['Tinseltown', 'tv', -270, 92, 62], ['Fog Hills', 'town', -278, -14, 24], ['Drizzle', 'town', -262, -146, 12],
];
/** The capital comes after all the others. */
export const CAPITAL = PLACES.length;
const ROADS: [number, number][] = [
  [0, 2], [0, 3], [0, 4], [0, 9], [1, 5], [1, 6], [1, 7], [2, 7], [2, 8], [3, 4], [3, 18], [3, 19], [3, 21], [4, 5], [4, 18], [5, 6], [6, 11], [6, 17], [7, 10], [7, 15], [7, 17], [8, 9], [8, 10], [8, 20], [9, 21],
  [10, 16], [11, 12], [11, 13], [12, 13], [12, 14], [12, 17], [12, CAPITAL], [13, 14], [15, 16], [15, CAPITAL], [17, CAPITAL], [18, 23], [18, 24], [19, 21], [19, 22], [19, 23], [20, 21], [20, 22], [22, 23], [23, 24],
];
/** Places that head office has a road to on day one. */
const DOORSTEP = [0, 1, 2];
const TEAMS: [BugKind, Trade | undefined][] = [['convoy', undefined], ['tanks', 'fort'], ['duster', 'air']];

export type Approach = 'march' | 'campaign';

/** A map of cities joined by roads. Each can be marched on or won over, and pays while a road of ours reaches it. */
export class Country extends City {
  override readonly radius: number = COUNTRY.radius;
  override squad: number = COUNTRY.squad;
  /** Everywhere a road goes: the cities, then the capital. */
  readonly nodes: { x: number; y: number }[];
  /** Every stretch of road. -1 is head office. */
  readonly roads: [number, number][] = [...DOORSTEP.map((k): [number, number] => [-1, k]), ...ROADS];
  /** How we go about it: in through the door, or with free lunch. */
  approach: Approach = 'march';
  /** What the country thinks of us, 0 to 1. */
  approval = 0.6;
  /** Food in the bank, and what the free lunches have cost since the last look. */
  purse = 0;
  bill = 0;
  /** Votes in cities that our roads reach. */
  private readonly near: number[][];
  /** Where to turn next: from, then to. */
  private readonly way: number[][];

  constructor(world: World) {
    super(world, true);
    PLACES.forEach(([name, trade, x, y, votes], id) => {
      const door = 90000 + votes * 15000;
      this.list.push({
        id, name, trade, x, y, votes, tall: 9 + votes * 0.22, dx: Math.fround(x), dy: Math.fround(y + COUNTRY.radius + 3), staff: 1500 + votes * 150, door, doorLeft: door,
        rent: votes * COUNTRY.tax, state: 'shut', hold: 1, threat: false, poll: 0, grudge: 0, cut: false,
      });
    });
    this.crowd = new Int32Array(this.list.length);
    this.nodes = [...this.list, COUNTRY.capital].map(({ x, y }) => ({ x, y }));
    this.near = this.nodes.map((_, k) => ROADS.filter((r) => r.includes(k)).map(([a, b]) => (a === k ? b : a)));
    this.way = this.nodes.map((_, to) => this.routes(to));
  }

  /** The next turning from everywhere, on the shortest road to one place. */
  private routes(to: number): number[] {
    const far = this.nodes.map((_, k) => (k === to ? 0 : Infinity));
    const next = this.nodes.map(() => to);
    const todo = new Set(this.nodes.keys());
    while (todo.size) {
      const at = [...todo].reduce((p, q) => (far[q] < far[p] ? q : p));
      todo.delete(at);
      for (const k of this.near[at]) {
        const d = far[at] + Math.hypot(this.nodes[k].x - this.nodes[at].x, this.nodes[k].y - this.nodes[at].y);
        if (d < far[k]) [far[k], next[k]] = [d, at];
      }
    }
    return next;
  }
  turning(from: number, to: number): number {
    return this.way[to][from];
  }
  neighbours(k: number): readonly number[] {
    return this.near[k];
  }

  /** Can we get there? Only from next door. */
  override reachable(a: Address): boolean {
    return DOORSTEP.includes(a.id) || this.near[a.id].some((k) => this.list[k]?.state === 'ours');
  }
  get votes(): number {
    return this.list.reduce((n, a) => n + (a.state === 'ours' ? a.votes : 0), 0);
  }
  /** How far a campaign has to get before a city signs. */
  get quorum(): number {
    return this.world.traits.quorum ? 0.6 : 1;
  }
  /** What free lunch for a whole city costs. */
  lunch(a: Address): number {
    return a.votes * COUNTRY.lunch * (this.owns('farm') ? 0.5 : 1);
  }
  /** Food a second from one city. */
  pays(a: Address): number {
    if (a.state !== 'ours' || a.threat) return 0;
    return a.rent * (1 - a.grudge * 0.5) * (a.cut ? (this.world.traits.stitched ? 0.5 : 0) : 1) * this.world.traits.honey * (this.owns('exchange') ? 1.5 : 1);
  }
  override get rent(): number {
    return this.list.reduce((n, a) => n + this.pays(a), 0);
  }

  override pick(a: Address): boolean {
    return this.reachable(a) && super.pick(a);
  }

  /** Follows our roads out from head office. Whatever they miss is cut off. */
  private wire(): void {
    const seen = new Set<number>();
    const go = (k: number) => {
      if (seen.has(k) || this.list[k]?.state !== 'ours') return;
      seen.add(k);
      this.near[k].forEach(go);
    };
    DOORSTEP.forEach(go);
    for (const a of this.list) a.cut = a.state === 'ours' && !seen.has(a.id);
  }

  protected override lose(a: Address): void {
    super.lose(a);
    a.poll = 0;
    this.news = `The government has taken back ${a.name}.`;
    this.wire();
    const cut = this.list.filter((k) => k.cut).length;
    if (cut) this.news += ` ${cut} ${cut === 1 ? 'city is' : 'cities are'} cut off.`;
  }
  private swing(by: number): void {
    this.approval = Math.max(0, Math.min(1, this.approval + by));
  }

  override step(dt: number): void {
    const w = this.world;
    for (const a of this.list) if (a.source && a.source.amount <= 1e-6) {
      this.take(a);
      a.grudge = 1;
      this.swing(-COUNTRY.outrage);
      this.wire();
      this.news = `${a.name} is ours, and not happy about it.`;
    }
    if (w.tick % 10) return;
    const pass = dt * 10;
    this.crowd.fill(0);
    for (let i = 0; i < w.count; i++) {
      if (w.state[i] !== State.Search && w.state[i] !== State.Strike) continue;
      const a = this.at(w.x[i], w.y[i]);
      if (a?.state === 'shut') this.crowd[a.id]++;
    }
    const enemies = w.bugs?.list ?? [];
    for (const a of this.list) {
      if (a.state === 'shut') {
        const n = this.crowd[a.id];
        const mood = 0.4 + this.approval;
        const near = this.reachable(a);
        let poll = 0;
        if (this.approach === 'campaign' && a === this.target && n) {
          poll = (n * COUNTRY.pitch * mood * pass) / (a.door * 1.5);
          const cost = poll * this.lunch(a);
          if (cost + this.bill > this.purse) poll = 0;
          else this.bill += cost;
        } else if (n && near) a.doorLeft -= n * w.traits.scaffold * pass;
        if (!n) a.doorLeft = Math.min(a.door, a.doorLeft + a.door * 0.004 * pass);
        // Our own people, standing for office next door.
        if (w.traits.candidates && near) poll += (mood * pass) / 420;
        a.poll = Math.min(1, a.poll + poll);
        if (a.poll >= this.quorum) {
          this.take(a);
          a.doorLeft = a.poll = 0;
          this.swing(COUNTRY.goodwill);
          this.wire();
          w.effect('caught', a.dx, a.dy);
          this.news = `${a.name} has voted to join. ${a.votes} votes.`;
        } else if (a.doorLeft <= 0) {
          this.open(a);
          w.effect('caught', a.dx, a.dy);
          this.news = `${a.name} has opened its gates.`;
        }
      } else if (a.state === 'ours') {
        a.grudge = Math.max(0, a.grudge - pass / COUNTRY.sulk);
        a.threat = enemies.some((b) => b.type.city === 'team' && b.goal === a.id && Math.hypot(b.x - a.x, b.y - a.y) < COUNTRY.ring + 7);
        if (!a.threat) a.hold = Math.min(1, a.hold + pass * 0.04);
      }
    }
    // Feelings settle by themselves. Whoever owns the films decides where.
    this.approval += ((this.owns('tv') ? 0.85 : 0.5) - this.approval) * Math.min(1, pass / 400);
    if (!this.target || this.target.state === 'ours' || !this.reachable(this.target)) {
      this.picked = false;
      this.target = this.list
        .filter((a) => a.state !== 'ours' && this.reachable(a) && w.isKnown(a.dx, a.dy))
        .sort((p, q) => Number(q.state === 'open') - Number(p.state === 'open') || p.votes * 4 + Math.hypot(p.x, p.y) - q.votes * 4 - Math.hypot(q.x, q.y))[0];
    }
    this.answer();
  }

  /** The more they like us, the longer the government thinks about it. */
  private answer(): void {
    const w = this.world;
    if (!this.alarm || !w.bugs || w.time < this.next) return;
    // With the House itself on the road, there is hardly anybody left to send.
    const busy = w.bugs.list.some((b) => b.type.boss);
    this.next = w.time + ((this.next ? 30 + this.approval * 75 : 8) + w.random() * 25) * (busy ? 2 : 1);
    if (!this.taken || w.bugs.evicted || w.bugs.list.filter((b) => b.type.city === 'team').length >= (busy ? 1 : 4)) return;
    const able = TEAMS.filter(([, trade]) => !trade || !this.owns(trade));
    const [kind, trade] = able[Math.floor(w.random() * able.length)];
    w.bugs.dispatch(kind, 0, 0, trade ? this.list.findIndex((a) => a.trade === trade) : CAPITAL);
  }

  /** For saving: like the City, with 4 to 5 for ours and how sore it is, and minus the poll for one being won over. */
  override pack(): number[] {
    return this.list.map((a, k) => (a.state === 'ours' ? 4 + a.grudge * 0.999 : a.state === 'shut' && a.poll > 0 ? -a.poll : super.pack()[k]));
  }
  override unpack(d: unknown): void {
    if (!Array.isArray(d)) return;
    super.unpack(d);
    this.list.forEach((a, k) => {
      const v = d[k];
      if (typeof v !== 'number') return;
      if (v >= 4) a.grudge = Math.min(1, v - 4);
      else if (v < 0) a.poll = Math.min(0.99, -v);
    });
    this.wire();
  }
}
