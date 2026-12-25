import { land } from './atlas';
import type { BugKind } from './bugs';
import { City, type Address } from './city';
import { CITY, EARTH } from './config';
import { State } from './state';
import type { World } from './world';

/** What comes with a whole continent, besides its ants. */
export const CONTINENTS = [
  { name: 'North Antmerica', perk: 'Everyone walks 15% faster' },
  { name: 'South Antmerica', perk: 'Every load is half as big again' },
  { name: 'Europe', perk: 'No more fighter jets' },
  { name: 'Africa', perk: 'Half as much pressure again on every border' },
  { name: 'Asia', perk: 'No more blimps' },
  { name: 'Oceania', perk: 'Everyone bites half as hard again' },
  { name: 'Ant-arctica', perk: 'All the penguins you can carry' },
] as const;
const [NORTH, SOUTH, EUROPE, AFRICA, ASIA, OCEANIA, ICE] = CONTINENTS.keys();

/** Name, continent, where, and people, in lots of twenty million. There are 400 lots. */
const PLACES: [string, number, number, number, number][] = [
  ['Mexicolony', NORTH, -16, 46, 8], ['Canadant', NORTH, -6, -80, 10], ['The Carib-Bean', NORTH, 68, 64, 5], ['Greenlant', NORTH, 116, -108, 4],
  ['Colombiant', SOUTH, 54, 106, 8], ['Brazilant', SOUTH, 90, 130, 20], ['The Antdes', SOUTH, 48, 144, 8], ['Antgentina', SOUTH, 62, 180, 10],
  ['The United Antdom', EUROPE, 166, -80, 14], ['Frants', EUROPE, 202, -52, 14], ['Ant-dalusia', EUROPE, 168, -30, 10], ['Scandinantvia', EUROPE, 230, -106, 10], ['The Romant Empire', EUROPE, 236, -34, 14], ['Transylvantia', EUROPE, 262, -68, 10],
  ['Antgeria', AFRICA, 184, 30, 10], ['The Pyramints', AFRICA, 246, 24, 16], ['Tanzantia', AFRICA, 250, 74, 14], ['South Antfrica', AFRICA, 242, 122, 12], ['Madagascant', AFRICA, 298, 114, 6],
  ['Siberiant', ASIA, -212, -100, 10], ['Mongoliant', ASIA, -268, -76, 8], ['The Great Wall-to-Wall', ASIA, -222, -34, 44], ['Japant', ASIA, -150, -40, 24], ['Indiant', ASIA, -264, 14, 45], ['Arabiant', ASIA, 296, -8, 14], ['Sumantra', ASIA, -200, 68, 20],
  ['The Outbackyard', OCEANIA, -206, 132, 6], ['Antstralia', OCEANIA, -164, 128, 14], ['New Zealant', OCEANIA, -106, 164, 6],
  ['Research Station Nobody', ICE, -120, 262, 2], ['The South Pole', ICE, 30, 262, 2], ['Penguin Plaza', ICE, 170, 262, 2],
];
const TEAMS: [BugKind, number][] = [['hovercraft', -1], ['jets', EUROPE], ['blimp', ASIA]];

const ease = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Countries on continents, sea in between, and a winter that swings from one end to the other. */
export class Earth extends City {
  override readonly radius = EARTH.radius;
  /** Which continent each country is on. */
  readonly on: readonly number[] = PLACES.map((p) => p[1]);
  /** Continents that are ours from coast to coast. */
  whole: boolean[] = CONTINENTS.map(() => false);
  /** Set when that changes, until somebody has looked. */
  changed = false;

  constructor(world: World) {
    super(world, true);
    PLACES.forEach(([name, , x, y, votes], id) => {
      const door = 340000 + votes * 42000;
      this.list.push({
        id, name, trade: 'land', x, y, votes, tall: 14, dx: Math.fround(x), dy: Math.fround(y + EARTH.radius + 3), staff: 2000 + votes * 200, door, doorLeft: door,
        rent: votes * EARTH.tax, state: 'shut', hold: 1, threat: false, poll: 0, grudge: 0, cut: false,
      });
    });
    this.crowd = new Int32Array(this.list.length);
    this.squad = EARTH.squads[0];
  }

  // -------------------------------------------------------------- seasons

  /** How deep winter is in the north and in the south, 0 to 1. Never both. */
  get winters(): [number, number] {
    const s = Math.sin((this.world.time / EARTH.year) * Math.PI * 2);
    return [ease(0, 0.7, s), ease(0, 0.7, -s)];
  }
  /** How far down, and up, the snow comes. */
  get snow(): [number, number] {
    const [n, s] = this.winters;
    return [-150 + 136 * n, 238 - 138 * s];
  }
  cold(y: number): boolean {
    const [n, s] = this.snow;
    return y < n || y > s;
  }
  /** How well the going is: wading, sailing or skating. */
  going(x: number, y: number): number {
    const t = this.world.traits;
    return EARTH.pace * (land(x, y) ? 1 : EARTH.wade * t.freight) * (!t.antifreeze && this.cold(y) ? 0.6 : 1);
  }

  // ------------------------------------------------------------ countries

  override at(x: number, y: number): Address | undefined {
    let best: Address | undefined;
    let bestD = (this.radius + 9) ** 2;
    for (const a of this.list) {
      const d = (a.x - x) ** 2 + (a.y - y) ** 2;
      if (d < bestD) [best, bestD] = [a, d];
    }
    return best;
  }
  members(c: number): Address[] {
    return this.list.filter((a) => this.on[a.id] === c);
  }
  get signed(): number {
    return this.whole.filter(Boolean).length;
  }
  /** People on staff, in lots of twenty million. */
  get people(): number {
    return this.list.reduce((n, a) => n + (a.state === 'ours' ? a.votes : 0), 0);
  }
  get range(): number {
    return this.world.traits.freight > 1 ? EARTH.farRange : EARTH.range;
  }
  /** Close enough to somewhere of ours to land. The ice needs a coat as well. */
  override reachable(a: Address): boolean {
    if (this.on[a.id] === ICE && !this.world.traits.antifreeze) return false;
    const { range } = this;
    return Math.hypot(a.x, a.y) < range || this.list.some((k) => k.state === 'ours' && Math.hypot(a.x - k.x, a.y - k.y) < range);
  }
  override pick(a: Address): boolean {
    return this.reachable(a) && super.pick(a);
  }
  pays(a: Address): number {
    if (a.state !== 'ours' || a.threat) return 0;
    const t = this.world.traits;
    const c = this.on[a.id];
    return a.rent * t.honey * (c === NORTH ? 1 : t.freight) * (this.whole[c] ? (t.gardens ? 2 : 1.5) : 1);
  }
  override get rent(): number {
    return this.list.reduce((n, a) => n + this.pays(a), 0);
  }
  /** How hard one of ours leans on a border. */
  protected override push(a: Address): number {
    const t = this.world.traits;
    return t.scaffold * (t.union ? 1.5 : 1) * (t.drivers ? 2 : 1) * (this.whole[AFRICA] ? 1.5 : 1) * (!t.antifreeze && this.cold(a.y) ? 0.5 : 1);
  }

  /** Counts up the continents, and the ants that come with them. */
  tally(): void {
    const was = this.whole;
    this.whole = CONTINENTS.map((_, c) => this.members(c).every((a) => a.state === 'ours'));
    this.whole.forEach((now, c) => {
      if (now === was[c]) return;
      this.changed = true;
      const { name, perk } = CONTINENTS[c];
      this.news = now ? `All of ${name} is ours, ants included. ${perk}.` : `${name} is no longer whole. Its ants have gone home.`;
    });
    this.squad = EARTH.squads[Math.min(this.signed, EARTH.squads.length - 1)];
  }

  protected override lose(a: Address): void {
    super.lose(a);
    a.poll = 0;
    // Our people never really left. Getting back in is quicker than getting in.
    a.doorLeft = a.door * 0.35;
    this.news = `The humans have taken back ${a.name}.`;
    this.tally();
  }
  override press(a: Address, dt: number): void {
    a.threat = true;
    a.hold -= dt / (CITY.holdOut * (this.world.traits.gardens && this.whole[this.on[a.id]] ? 3 : 1));
    if (a.hold <= 0) this.lose(a);
  }
  /** Nobody invades anywhere in winter. They have all read a book about it. */
  override prize(x: number, y: number): Address | undefined {
    const able = this.list.filter((a) => a.state === 'ours' && !this.cold(a.y));
    return able.sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[Math.floor(this.world.random() * Math.min(5, able.length))];
  }

  override step(dt: number): void {
    const w = this.world;
    for (const a of this.list) if (a.source && a.source.amount <= 1e-6) {
      this.take(a);
      this.news = `${a.name} is a Queen & Co. company.`;
      this.tally();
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
        const near = this.reachable(a);
        if (n && near) a.doorLeft -= n * this.push(a) * pass;
        else a.doorLeft = Math.min(a.door, a.doorLeft + a.door * 0.004 * pass);
        // The candidates did so well at home that they went on tour.
        if (w.traits.candidates && near) a.poll = Math.min(1, a.poll + pass / 900);
        if (a.poll >= (w.traits.quorum ? 0.6 : 1)) {
          this.take(a);
          a.doorLeft = a.poll = 0;
          w.effect('caught', a.dx, a.dy);
          this.news = `${a.name} has voted to join, without being asked.`;
          this.tally();
        } else if (a.doorLeft <= 0) {
          this.open(a);
          w.effect('caught', a.dx, a.dy);
          this.news = `${a.name} has opened its borders.`;
        }
      } else if (a.state === 'ours') {
        a.threat = enemies.some((b) => b.type.city === 'team' && b.goal === a.id && Math.hypot(b.x - a.x, b.y - a.y) < 24);
        if (!a.threat) a.hold = Math.min(1, a.hold + pass * 0.04);
      }
    }
    if (!this.target || this.target.state === 'ours' || !this.reachable(this.target)) {
      this.picked = false;
      // Finish a continent before starting the next, and stay out of the snow.
      const cost = (a: Address) => {
        const c = this.on[a.id];
        const near = Math.min(Math.hypot(a.x, a.y), ...this.list.filter((k) => k.state === 'ours').map((k) => Math.hypot(a.x - k.x, a.y - k.y)));
        return near - (this.members(c).some((k) => k.state === 'ours') ? 70 : 0) + (this.cold(a.y) && !w.traits.antifreeze ? 80 : 0) - (a.state === 'open' ? 500 : 0);
      };
      this.target = this.list.filter((a) => a.state !== 'ours' && this.reachable(a) && w.isKnown(a.dx, a.dy)).sort((p, q) => cost(p) - cost(q))[0];
    }
    this.object();
  }

  /** The humans agree on something, for once. */
  private object(): void {
    const w = this.world;
    if (!this.alarm || !w.bugs || w.time < this.next) return;
    const busy = w.bugs.list.some((b) => b.type.boss);
    this.next = w.time + ((this.next ? 48 : 8) + w.random() * 30) * (busy ? 2 : 1);
    if (!this.taken || w.bugs.evicted || w.bugs.list.filter((b) => b.type.city === 'team').length >= (busy ? 1 : Math.min(4, 1 + Math.floor(this.taken / 8)))) return;
    const able = TEAMS.filter(([, c]) => c < 0 || !this.whole[c]);
    const [kind] = able[Math.floor(w.random() * able.length)];
    const free = this.list.filter((a) => a.state !== 'ours');
    const from = free[Math.floor(w.random() * free.length)] ?? this.list[this.list.length - 2];
    w.bugs.dispatch(kind, from.x, from.y + EARTH.radius + 6);
  }

  /** For saving: like the City, and minus the poll for one that is coming round. */
  override pack(): number[] {
    const doors = super.pack();
    return this.list.map((a, k) => (a.state === 'shut' && a.poll > 0 && doors[k] < 0.02 ? -a.poll : doors[k]));
  }
  override unpack(d: unknown): void {
    if (!Array.isArray(d)) return;
    super.unpack(d);
    this.list.forEach((a, k) => {
      if (typeof d[k] === 'number' && d[k] < 0) a.poll = Math.min(0.59, -d[k]);
    });
    this.tally();
    this.news = '';
  }
}
