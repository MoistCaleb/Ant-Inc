import type { BugKind } from './bugs';
import { City, type Address, type Trade } from './city';
import { MOON } from './config';
import type { World } from './world';

/** Craters, nearest first, and the few with something left in them. */
const CRATERS: [string, Trade][] = [
  ['The Sea of Tranquilant', 'cheese'], ['Crater & Barrel', 'cheese'], ['One Small Step', 'cheese'], ['Brie Point', 'cheese'], ['The Ice Box', 'ice'],
  ['Mare Cheddar', 'cheese'], ['The Crash Site', 'lander'], ['Edam Hollow', 'cheese'], ['Lost Golf Ball', 'cheese'], ['The Old Dish', 'dish'],
  ['Gouda Heights', 'cheese'], ['The Dairy', 'dairy'], ['Plan B', 'cheese'], ['Parking, Long Stay', 'garage'], ['The Sea of Tuesdays', 'cheese'],
  ['Stilton Rise', 'cheese'], ['No Atmosphere Bar', 'cheese'], ['Feta Flats', 'cheese'], ['The Rind', 'cheese'], ['Camembert Crescent', 'cheese'],
  ['Flag, Slightly Bent', 'cheese'], ['Halloumi Ridge', 'cheese'], ['The Dark Side', 'cheese'], ['The Far Side Annexe', 'cheese'],
];
/** Who minds, and the crater they come out of. */
const TEAMS: [BugKind, Trade][] = [['tenants', 'lander'], ['rover', 'garage'], ['satellite', 'dish']];

/** What a capsule can bring. */
export const CARGO = ['staff', 'food', 'rail'] as const;
export interface Capsule {
  x: number;
  y: number;
  /** When it lets go of the station, and when it lands. */
  from: number;
  at: number;
  /** Index into CARGO. */
  cargo: number;
  landed: boolean;
}

/** Twenty-four craters full of cheese, a night that comes round, and a station of ours that passes over with deliveries. */
export class Moon extends City {
  override readonly radius = MOON.radius;
  /** Whether capsules come at all, and whether there is a rail to bring lengths of. */
  shuttle = false;
  track = false;
  /** What the player has asked the station to send next. */
  manifest = 0;
  /** When the station is next straight overhead, and how long between passes. */
  due = 12;
  /** The last few capsules, newest last. Landed ones stay where they fell. */
  readonly capsules: Capsule[] = [];
  received = 0;
  /** Lengths of launch rail laid, up to MOON.rails. */
  rail = 0;
  /** When the first crate was thrown at another planet, if it has been. */
  fired?: number;
  /** Food out of a capsule, until the colony has put it away. */
  bounty = 0;

  constructor(world: World) {
    super(world, true);
    CRATERS.forEach(([name, trade], id) => {
      const a = id * 2.39996 + 0.9;
      const r = MOON.near + MOON.step * id;
      const [x, y] = [Math.round(Math.cos(a) * r * MOON.wide), Math.round(Math.sin(a) * r)];
      const door = MOON.door + (r - MOON.near) * MOON.farther;
      this.list.push({
        id, name, trade, x, y, tall: 8, dx: Math.fround(x), dy: Math.fround(y + MOON.radius + 3), staff: Math.round(3500 + r * 14), door, doorLeft: door,
        rent: Math.round((MOON.rent * (0.6 + r / 220)) / 1e7) * 1e7, state: 'shut', hold: 1, threat: false, votes: 0, poll: 0, grudge: 0, cut: false,
      });
    });
    this.crowd = new Int32Array(this.list.length);
    this.squad = MOON.squad;
  }

  // ---------------------------------------------------------------- night

  /** Above 0 in sunlight, below 0 at night. The renderer draws exactly this. */
  sun(x: number): number {
    return Math.sin(Math.PI * 2 * (this.world.time / MOON.day + x / MOON.wave) + 1) + 0.25;
  }
  dark(a: Address): boolean {
    return this.sun(a.x) < 0;
  }

  // ----------------------------------------------------------------- work

  worth(a: Address): number {
    const t = this.world.traits;
    return a.rent * t.assembly * (this.owns('dairy') ? 1.5 : 1) * (this.dark(a) && !t.moonlight ? 0.4 : 1);
  }
  override get rent(): number {
    return this.list.reduce((n, a) => n + (a.state === 'ours' && !a.threat ? this.worth(a) : 0), 0);
  }
  get range(): number {
    return this.world.traits.bubble ? MOON.farRange : MOON.range;
  }
  /** As far as one breath goes, from the nest or anywhere of ours. */
  override reachable(a: Address): boolean {
    const { range } = this;
    return Math.hypot(a.x, a.y) < range || this.list.some((k) => k.state === 'ours' && Math.hypot(a.x - k.x, a.y - k.y) < range);
  }
  protected override push(a: Address): number {
    const t = this.world.traits;
    return t.scaffold * t.drill * (t.union ? 1.5 : 1) * (t.drivers ? 2 : 1) * (t.naps ? 1.5 : 1) * (this.owns('ice') ? 1.25 : 1) * (this.dark(a) && !t.moonlight ? 0.6 : 1);
  }
  protected override lose(a: Address): void {
    super.lose(a);
    a.doorLeft = a.door * 0.35;
    this.news = `The old tenants have moved back into ${a.name}.`;
  }
  override press(a: Address, dt: number): void {
    super.press(a, this.world.traits.armour ? dt / 2 : dt);
  }

  // ------------------------------------------------------------- the station

  get gap(): number {
    return MOON.gap * (this.world.traits.compass ? 2 / 3 : 1);
  }
  /** Seconds until the station is overhead. */
  get wait(): number {
    return Math.max(0, this.due - this.world.time);
  }
  /** Lets one go, a little way from the nest, or on top of whoever will not open the door. */
  private release(): void {
    const w = this.world;
    let cargo = this.manifest === 2 && (!this.track || this.rail >= MOON.rails) ? 1 : this.manifest;
    const t = this.target;
    if (cargo === 0 && t?.state !== 'shut') cargo = 1;
    let [x, y] = cargo === 0 ? [t!.x, t!.y - MOON.radius - 6] : [40, 20];
    for (let k = 0; k < 60 && cargo; k++) {
      const a = w.random() * Math.PI * 2;
      const r = 24 + w.random() * 16;
      [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
      if (w.clear(x, y, 5) && !this.capsules.some((c) => Math.hypot(c.x - x, c.y - y) < 9)) break;
    }
    this.capsules.push({ x, y, from: w.time, at: w.time + MOON.fall, cargo, landed: false });
    if (this.capsules.length > 6) this.capsules.shift();
  }
  private land(c: Capsule): void {
    c.landed = true;
    this.received++;
    this.world.effect('stomp', c.x, c.y);
    if (c.cargo === 0) {
      const a = this.list.reduce((p, q) => (Math.hypot(p.x - c.x, p.y - c.y) < Math.hypot(q.x - c.x, q.y - c.y) ? p : q));
      if (a.state === 'shut') a.doorLeft = Math.max(1, a.doorLeft - a.door * MOON.drop);
      this.news = `A capsule of staff has landed on ${a.name}. They have brought their own drills.`;
    } else if (c.cargo === 1) {
      this.bounty += Math.max(this.rent, MOON.rent) * MOON.lunch;
      this.news = 'A capsule of packed lunches has landed. Twenty quadrillion of them say "cheese".';
    } else {
      this.rail = Math.min(MOON.rails, this.rail + 1);
      this.news = this.rail < MOON.rails ? `Another length of rail is down. ${MOON.rails - this.rail} to go.` : 'The rail is finished. It points at everything else.';
    }
  }

  override step(dt: number): void {
    super.step(dt);
    const w = this.world;
    for (const c of this.capsules) if (!c.landed && w.time >= c.at) this.land(c);
    if (w.time < this.due) return;
    this.due = w.time + this.gap;
    if (this.shuttle) this.release();
  }

  /** Whoever was here first, and whatever got left running. */
  protected override respond(): void {
    const w = this.world;
    if (!this.alarm || !w.bugs || w.time < this.next) return;
    const busy = w.bugs.list.some((b) => b.type.boss);
    this.next = w.time + ((this.next ? 46 : 8) + w.random() * 28) * (busy ? 2 : 1);
    if (!this.taken || w.bugs.evicted || w.bugs.list.filter((b) => b.type.city === 'team').length >= (busy ? 1 : Math.min(3, Math.ceil(this.taken / 9)))) return;
    // The tenants never run out. The machines stop once we hold the switch.
    const able = TEAMS.filter(([kind, trade]) => kind === 'tenants' || !this.owns(trade));
    const [kind, trade] = able[Math.floor(w.random() * able.length)];
    const from = this.list.find((a) => a.trade === trade)!;
    w.bugs.dispatch(kind, from.x, from.y + MOON.radius + 8);
  }
}
