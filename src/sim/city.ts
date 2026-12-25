import type { BugKind } from './bugs';
import { CITY, CFG } from './config';
import { State } from './state';
import type { Source, World } from './world';

/** Some addresses matter more than others. */
export type Trade = 'shop' | 'office' | 'fire' | 'police' | 'tv' | 'exchange' | 'hall' | 'town' | 'farm' | 'fort' | 'air' | 'land' | 'print' | 'accounts' | 'hr' | 'it' | 'legal' | 'research' | 'cheese' | 'ice' | 'lander' | 'dish' | 'garage' | 'dairy' | 'world' | 'planet' | 'mound' | 'hangar' | 'depot';

export interface Address {
  id: number;
  name: string;
  trade: Trade;
  x: number;
  y: number;
  /** Height of the roof. */
  tall: number;
  /** Where the door is. */
  dx: number;
  dy: number;
  /** Squads' worth of humans inside, in loads. */
  staff: number;
  /** What the front door can take, and what is left of it. */
  door: number;
  doorLeft: number;
  /** Food a second, once it is ours. */
  rent: number;
  state: 'shut' | 'open' | 'ours';
  /** The people still inside, once the door is down. */
  source?: Source;
  /** Our grip on it, 1 to 0, while somebody tries to take it back. */
  hold: number;
  /** Being fought over right now. */
  threat: boolean;
  /** In the country: votes, how far they are won over, how sore they are about a visit, and whether our roads miss them. */
  votes: number;
  poll: number;
  grudge: number;
  cut: boolean;
}

/** Nearest to the park first. */
const NAMES: [string, Trade][] = [
  ['Bagel & Sons', 'shop'], ['Mattress Kingdom', 'shop'], ['Just Lamps', 'shop'], ['Bean There Coffee', 'shop'], ['Fire Station 9', 'fire'],
  ['Planet Sit-Ups', 'shop'], ['Hold, Please & Co.', 'office'], ['The Meeting Rooms', 'office'], ['Police HQ', 'police'], ['Regional Paper', 'office'],
  ['Synergy House', 'office'], ['Second Synergy House', 'office'], ['Channel 6 Tower', 'tv'], ['Blank, Blank & Blank', 'office'], ['Dept. of Forms', 'office'],
  ['Dept. of Other Forms', 'office'], ['Big Spreadsheet', 'office'], ['Vague Consulting', 'office'], ['The Stock Exchange', 'exchange'], ['Cloud Storage Inc.', 'office'],
  ['Mostly Glass Plaza', 'office'], ['Circle Back Tower', 'office'], ['One Expensive Place', 'office'], ['Human Resources', 'office'], ['Ladder Industries', 'office'], ['The Penthouse', 'office'],
];
/** Who City Hall sends, and which building they are run from. */
const TEAMS: [BugKind, Trade][] = [['riot', 'police'], ['engine', 'fire'], ['copter', 'tv']];

/** Blocks, front doors, rent, and a City Hall that wants its buildings back. */
export class City {
  /** What walkers bump into, and how many staff one ant on screen stands for. */
  readonly radius: number = CITY.radius;
  squad: number = CITY.squad;
  readonly list: Address[] = [];
  /** Where new squads are being sent. The player can pick. */
  target?: Address;
  picked = false;
  /** City Hall has noticed. */
  alarm = false;
  /** Addresses taken back from us, and response teams seen off. */
  lost = 0;
  repelled = 0;
  /** Where the Mayor's boot last came down, and when. */
  readonly boot = { x: 0, y: -200, at: -9 };
  /** Something for the interface to say. */
  news = '';
  protected next = 0;
  protected crowd = new Int32Array(0);

  constructor(protected readonly world: World, empty = false) {
    if (empty) return;
    const lots: { x: number; y: number; d: number }[] = [];
    for (const y of CITY.rows) for (const x of CITY.columns) if (x || (y && y !== CITY.hall.y)) lots.push({ x, y, d: Math.hypot(x, y) + (x > 0 ? 0.1 : 0) });
    lots.sort((a, b) => a.d - b.d);
    lots.forEach(({ x, y, d }, id) => {
      const [name, trade] = NAMES[id];
      const wobble = Math.abs(Math.sin(id * 12.9898 + world.seed) * 43758.5453) % 1;
      const tall = trade === 'shop' ? 13 + wobble * 8 : trade === 'fire' ? 17 : trade === 'police' ? 30 : trade === 'tv' ? 74 : 24 + (d - 80) * 0.13 + wobble * 20;
      const door = 4000 + (d - 70) * 620;
      this.list.push({ id, name, trade, x, y, tall, dx: Math.fround(x), dy: Math.fround(y + CITY.radius + 3), staff: Math.round(3000 + (d - 70) * 95), door, doorLeft: door, rent: Math.round(2000 + d * 50), state: 'shut', hold: 1, threat: false, votes: 0, poll: 0, grudge: 0, cut: false });
    });
    this.crowd = new Int32Array(this.list.length);
  }

  get taken(): number {
    return this.list.filter((a) => a.state === 'ours').length;
  }
  owns(trade: Trade): boolean {
    return this.list.some((a) => a.trade === trade && a.state === 'ours');
  }
  get rent(): number {
    let sum = 0;
    for (const a of this.list) if (a.state === 'ours' && !a.threat) sum += a.rent;
    return sum * (this.owns('exchange') ? 2 : 1);
  }
  /** Share of the people still inside. */
  inside(a: Address): number {
    return a.state === 'shut' ? 1 : a.source ? a.source.amount / a.staff : 0;
  }
  at(x: number, y: number): Address | undefined {
    return this.list.find((a) => Math.abs(a.x - x) < this.radius + 8 && Math.abs(a.y - y) < this.radius + 8);
  }

  pick(a: Address): boolean {
    if (a.state === 'ours' || !this.reachable(a)) return false;
    this.target = a;
    this.picked = true;
    return true;
  }

  /** Where the next squad out of a nest should go. */
  orders(from: { x: number; y: number }): { x: number; y: number } | undefined {
    const a = this.target;
    if (!a) return undefined;
    if (a.state === 'open') return { x: a.dx, y: a.dy };
    // Stand all round it, thickest on the side they came from.
    const w = this.world;
    const turn = Math.atan2(from.y - a.y, from.x - a.x) + (w.random() + w.random() - 1) * Math.PI;
    const far = this.radius + 1.5 + w.random() * 6;
    return { x: a.x + Math.cos(turn) * far, y: a.y + Math.sin(turn) * far };
  }

  /** The address of ours most in need of guards. */
  siege(x: number, y: number): Address | undefined {
    let best: Address | undefined;
    let bestD = Infinity;
    for (const a of this.list) {
      if (!a.threat) continue;
      const d = Math.hypot(a.x - x, a.y - y);
      if (d < bestD) [best, bestD] = [a, d];
    }
    return best;
  }

  /** The nearest address we hold, for whoever wants it back. */
  prize(x: number, y: number): Address | undefined {
    let best: Address | undefined;
    let bestD = Infinity;
    for (const a of this.list) {
      if (a.state !== 'ours') continue;
      const d = Math.hypot(a.x - x, a.y - y) * (0.7 + ((a.id * 7919 + Math.floor(this.world.time / 50) * 31) % 10) * 0.06);
      if (d < bestD) [best, bestD] = [a, d];
    }
    return best;
  }

  open(a: Address, left = a.staff): void {
    a.state = 'open';
    a.doorLeft = 0;
    a.source = this.world.fillBuilding(a, left);
  }
  protected take(a: Address): void {
    a.state = 'ours';
    a.source = undefined;
    a.hold = 1;
    if (this.world.traits.budding) this.world.openOffice(a.dx, a.dy);
    if (this.target === a) {
      this.target = undefined;
      this.picked = false;
    }
  }
  protected lose(a: Address): void {
    a.state = 'shut';
    a.doorLeft = a.door * 0.5;
    a.hold = 1;
    a.threat = false;
    this.lost++;
    this.world.closeOffice(a.dx, a.dy);
    this.news = `City Hall has taken back ${a.name}.`;
  }
  /** The first so many we hold, not too close to home, shut their doors on us. Returns which. */
  walkOut(many: number, door: number): Address[] {
    const out = this.list.filter((a) => a.state === 'ours').sort((p, q) => Math.hypot(p.x, p.y) - Math.hypot(q.x, q.y)).filter((_, k) => k % 2 === 1).slice(0, many);
    for (const a of out) {
      a.state = 'shut';
      a.door = a.doorLeft = door * Math.max(0.1, this.push(a));
      // Mostly out on the pavement with a banner.
      a.staff = Math.min(a.staff, 900);
      a.hold = 1;
      a.threat = false;
      this.world.closeOffice(a.dx, a.dy);
    }
    return out;
  }
  /** Gives every address we hold a nest of its own. */
  branchOut(): void {
    for (const a of this.list) if (a.state === 'ours') this.world.openOffice(a.dx, a.dy);
  }
  /** Somebody in uniform leans on an address. */
  press(a: Address, dt: number): void {
    a.threat = true;
    a.hold -= dt / CITY.holdOut;
    if (a.hold <= 0) this.lose(a);
  }

  /** Whether anybody of ours can get there yet. */
  reachable(_a: Address): boolean {
    return true;
  }
  /** How hard one of ours leans on a door. */
  protected push(_a: Address): number {
    return this.world.traits.scaffold;
  }

  step(dt: number): void {
    const w = this.world;
    for (const a of this.list) if (a.source && a.source.amount <= 1e-6) {
      this.take(a);
      this.news = `${a.name} is now a Queen & Co. company.`;
    }
    if (w.tick % 10) return;
    // Whoever is at a shut door pushes on it, ordered there or not.
    this.crowd.fill(0);
    for (let i = 0; i < w.count; i++) {
      if (w.state[i] !== State.Search && w.state[i] !== State.Strike) continue;
      const a = this.at(w.x[i], w.y[i]);
      if (a?.state === 'shut' && Math.hypot(a.x - w.x[i], a.y - w.y[i]) < this.radius + 9) this.crowd[a.id]++;
    }
    const enemies = w.bugs?.list ?? [];
    for (const a of this.list) {
      if (a.state === 'shut') {
        const n = this.crowd[a.id];
        if (n && this.reachable(a)) a.doorLeft -= n * this.push(a) * dt * 10;
        else a.doorLeft = Math.min(a.door, a.doorLeft + a.door * 0.004 * dt * 10);
        if (a.doorLeft <= 0) {
          this.open(a);
          w.effect('caught', a.dx, a.dy);
          this.news = `The doors of ${a.name} are open.`;
        }
      } else if (a.state === 'ours') {
        a.threat = enemies.some((b) => b.type.city === 'team' && b.goal === a.id && Math.hypot(b.x - a.x, b.y - a.y) < this.radius + 25);
        if (!a.threat) a.hold = Math.min(1, a.hold + dt * 0.4);
      }
    }
    if (!this.target || this.target.state === 'ours' || !this.reachable(this.target)) {
      this.picked = false;
      this.target = this.list.filter((a) => a.state !== 'ours' && this.reachable(a) && w.isKnown(a.dx, a.dy)).sort((p, q) => Number(q.state === 'open') - Number(p.state === 'open') || Math.hypot(p.x, p.y) - Math.hypot(q.x, q.y))[0];
    }
    this.respond();
  }

  /** City Hall sends whoever still answers the phone. */
  protected respond(): void {
    const w = this.world;
    if (!this.alarm || !w.bugs || w.time < this.next) return;
    const wait = (this.next ? 45 : 8) + w.random() * 25;
    this.next = w.time + wait * (w.traits.shorts ? 2 : 1);
    if (!this.taken || w.bugs.evicted || w.bugs.list.filter((b) => b.type.city === 'team').length >= 4) return;
    const able = TEAMS.filter(([, trade]) => !this.owns(trade));
    // Nobody left to call? Then City Hall pays somebody, by the hour.
    const [kind, trade] = able.length ? able[Math.floor(w.random() * able.length)] : (['security', 'hall'] as const);
    const from = this.list.find((a) => a.trade === trade) ?? CITY.hall;
    w.bugs.dispatch(kind, from.x, from.y + CFG.mapCell * 5);
  }

  /** For saving: 0 to 1 for a door, 1 to 2 for the people inside, 3 for ours. */
  pack(): number[] {
    return this.list.map((a) => (a.state === 'ours' ? 3 : a.state === 'open' ? 1 + this.inside(a) : 1 - a.doorLeft / a.door));
  }
  unpack(d: unknown): void {
    if (!Array.isArray(d)) return;
    this.list.forEach((a, k) => {
      const v = d[k];
      if (typeof v !== 'number' || !(v >= 0)) return;
      if (v >= 3) {
        a.state = 'ours';
        a.doorLeft = 0;
      } else if (v > 1) this.open(a, Math.max(1, Math.min(1, v - 1) * a.staff));
      else a.doorLeft = a.door * Math.max(0.001, 1 - v);
    });
  }
}
