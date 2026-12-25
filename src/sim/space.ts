import type { BugKind } from './bugs';
import { City, type Address, type Trade } from './city';
import { SPACE } from './config';
import type { World } from './world';

/** Planets, and the place in the queue each one has. Everything else finds the nearest free spot to its own planet. */
const PLANETS: [string, number][] = [['Mars', 0], ['Venus', 2], ['Mercury', 4], ['Jupiter', 8], ['Saturn', 13], ['Uranus', 17], ['Neptune', 21]];
const REST: [string, string, Trade?][] = [
  ['Phobos', 'Mars'], ['Deimos', 'Mars'], ['Ceres', 'Mars', 'depot'], ['Vesta', 'Venus'], ['Io', 'Jupiter'], ['Europa', 'Jupiter', 'hangar'], ['Ganymede', 'Jupiter'], ['Callisto', 'Jupiter'],
  ['Titan', 'Saturn', 'mound'], ['Enceladus', 'Saturn'], ['Mimas', 'Saturn'], ['Miranda', 'Uranus'], ['Titania', 'Uranus'], ['Triton', 'Neptune'],
  ['Pluto', 'Neptune'], ['Charon', 'Neptune'], ['Eris', 'Uranus'], ['Halley\'s Layby', 'Mercury'], ['Planet Nine', 'Uranus'],
];
/** Who else is in business out here, and where from. */
const TEAMS: [BugKind, Trade][] = [['termites', 'mound'], ['saucer', 'hangar'], ['parcels', 'depot']];

/** What a world of ours can be for. */
export const USES = ['mine', 'shipyard', 'fort'] as const;

export interface Comet {
  /** Where it comes in and goes out, and when. */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  from: number;
  until: number;
  /** When somebody caught it. */
  caught?: number;
}

/** Twenty-six worlds, folded up small by Legal, and each of them can be put to one of three uses. */
export class Space extends City {
  override readonly radius = SPACE.radius;
  /** What each world is for, by id: an index into USES. */
  readonly uses: number[] = [];
  /** Whether the player gets to say. */
  charter = false;
  /** Whether comets have been noticed. */
  comets = false;
  comet?: Comet;
  caught = 0;
  /** What came out of a comet, until the colony has put it away. */
  bounty = 0;
  /** When everybody looked back, if they have. */
  seen?: number;
  private nextComet = 20;

  constructor(world: World) {
    super(world, true);
    const spots = Array.from({ length: PLANETS.length + REST.length }, (_, id) => {
      const a = id * 2.39996 + 2.2;
      const r = SPACE.near + SPACE.step * id;
      return { id, r, x: Math.round(Math.cos(a) * r * SPACE.wide), y: Math.round(Math.sin(a) * r), name: '', trade: 'world' as Trade };
    });
    for (const [name, k] of PLANETS) Object.assign(spots[k], { name, trade: 'planet' });
    for (const [name, by, trade] of REST) {
      const home = spots.find((s) => s.name === by)!;
      const free = spots.filter((s) => !s.name).sort((p, q) => Math.hypot(p.x - home.x, p.y - home.y) - Math.hypot(q.x - home.x, q.y - home.y))[0];
      Object.assign(free, { name, trade: trade ?? 'world' });
    }
    for (const { id, r, x, y, name, trade } of spots) {
      const big = trade === 'planet';
      const door = (SPACE.door + (r - SPACE.near) * SPACE.farther) * (big ? 1.4 : 1);
      this.list.push({
        id, name, trade, x, y, tall: big ? 26 : 16, dx: Math.fround(x), dy: Math.fround(y + SPACE.radius + 3), staff: Math.round(3500 + r * 14), door, doorLeft: door,
        rent: Math.round((SPACE.rent * (0.6 + r / 220) * (big ? 2 : 1)) / 1e8) * 1e8, state: 'shut', hold: 1, threat: false, votes: 0, poll: 0, grudge: 0, cut: false,
      });
      this.uses.push(0);
    }
    this.crowd = new Int32Array(this.list.length);
    this.squad = SPACE.squad;
  }

  /** How many of the seven are ours. */
  get planets(): number {
    return this.list.filter((a) => a.trade === 'planet' && a.state === 'ours').length;
  }
  /** Worlds of ours put to one use. */
  count(use: number): number {
    return this.list.reduce((n, a) => n + (a.state === 'ours' && this.uses[a.id] === use ? 1 : 0), 0);
  }
  assign(a: Address, use: number): boolean {
    if (!this.charter || a.state !== 'ours' || !USES[use]) return false;
    this.uses[a.id] = use;
    return true;
  }

  // ----------------------------------------------------------------- work

  /** Food a second, given what it is for. */
  worth(a: Address, use = this.uses[a.id]): number {
    const t = this.world.traits;
    return a.rent * t.assembly * t.garden * (use ? 0.5 : 1);
  }
  override get rent(): number {
    return this.list.reduce((n, a) => n + (a.state === 'ours' && !a.threat ? this.worth(a) : 0), 0);
  }
  get range(): number {
    return this.world.traits.wings ? SPACE.farRange : SPACE.range;
  }
  /** As far as a crate can be thrown, from the nest or any world of ours. */
  override reachable(a: Address): boolean {
    const { range } = this;
    return Math.hypot(a.x, a.y) < range || this.list.some((k) => k.state === 'ours' && Math.hypot(a.x - k.x, a.y - k.y) < range);
  }
  protected override push(_a: Address): number {
    const t = this.world.traits;
    return t.scaffold * t.drill * (t.union ? 1.5 : 1) * (t.drivers ? 2 : 1) * (t.naps ? 1.5 : 1) * (1 + SPACE.yard * this.count(1)) * (t.queens ? 1 + SPACE.crew * this.taken : 1);
  }
  /** Whether a fort of ours is close enough to help. */
  guarded(a: Address): boolean {
    return this.list.some((k) => k.state === 'ours' && this.uses[k.id] === 2 && Math.hypot(k.x - a.x, k.y - a.y) < SPACE.cover);
  }
  override press(a: Address, dt: number): void {
    const t = this.world.traits;
    super.press(a, dt / ((t.armour ? 2 : 1) * (t.plug ? 2 : 1) * (this.guarded(a) ? 3 : 1)));
  }
  protected override lose(a: Address): void {
    super.lose(a);
    a.doorLeft = a.door * 0.35;
    this.uses[a.id] = 0;
    this.news = `Somebody else has opened on ${a.name}.`;
  }

  // --------------------------------------------------------------- comets

  /** Where the comet is now, if there is one. */
  get streak(): { x: number; y: number } | undefined {
    const c = this.comet;
    if (!c || c.caught !== undefined) return undefined;
    const t = (this.world.time - c.from) / (c.until - c.from);
    return { x: c.x0 + (c.x1 - c.x0) * t, y: c.y0 + (c.y1 - c.y0) * t };
  }
  /** Somebody grabs it as it goes past. */
  grab(): boolean {
    const c = this.comet;
    if (!c || c.caught !== undefined) return false;
    c.caught = this.world.time;
    this.caught++;
    this.bounty += Math.max(this.rent, SPACE.rent) * SPACE.catch;
    this.news = 'Caught a comet. It is mostly ice, and it was somebody\'s lunch.';
    return true;
  }
  private sky(): void {
    const w = this.world;
    const c = this.comet;
    if (c && (w.time > c.until || (c.caught !== undefined && w.time > c.caught + 3))) this.comet = undefined;
    // The traps are quick, but not as quick as a finger.
    if (this.comet && this.comet.caught === undefined && w.traits.trap && w.time > this.comet.from + SPACE.pass * 0.6) this.grab();
    if (!this.comets || w.time < this.nextComet) return;
    this.nextComet = w.time + SPACE.comet;
    const side = w.random() < 0.5 ? -1 : 1;
    const y = () => (w.random() - 0.5) * 180;
    this.comet = { x0: side * 330, y0: y(), x1: -side * 330, y1: y(), from: w.time, until: w.time + SPACE.pass };
  }

  override step(dt: number): void {
    super.step(dt);
    this.sky();
  }

  /** Whoever else is in business. */
  protected override respond(): void {
    const w = this.world;
    if (!this.alarm || !w.bugs || w.time < this.next) return;
    const busy = w.bugs.list.some((b) => b.type.boss);
    this.next = w.time + ((this.next ? 44 : 8) + w.random() * 28) * (busy ? 2 : 1);
    if (!this.taken || w.bugs.evicted || w.bugs.list.filter((b) => b.type.city === 'team').length >= (busy ? 1 : Math.min(3, Math.ceil(this.taken / 9)))) return;
    // Termites never stop. The other two have a front door.
    const able = TEAMS.filter(([kind, trade]) => kind === 'termites' || !this.owns(trade));
    const [kind, trade] = able[Math.floor(w.random() * able.length)];
    const from = this.list.find((a) => a.trade === trade)!;
    w.bugs.dispatch(kind, from.x, from.y + SPACE.radius + 8);
  }
}
