import { packBytes, packGrid, unpackBytes, unpackGrid } from './pack';
import { CFG, CITY, COUNTRY, REGIONS, STREET, TUB, type Region, type RegionId } from './config';
import { Human } from './human';
import { Traffic } from './traffic';
import { City, type Address } from './city';
import { Banks } from './banks';
import { land } from './atlas';
import { Country } from './country';
import { Earth } from './earth';
import { Campus, TEST } from './campus';
import { Moon } from './moon';
import { Space } from './space';
import { Rng } from './rng';
import { State } from './state';
import { Bugs, type Bug, type BugKind } from './bugs';
import { War, WAR } from './war';


export { State };

/** Something worth drawing that happened in a fight. */
export interface Effect {
  kind: 'acid' | 'goo' | 'snap' | 'dead' | 'saved' | 'stomp' | 'spray' | 'scream' | 'caught';
  x: number;
  y: number;
  tx: number;
  ty: number;
}

/** What evolution has changed. Colony sets these; defaults are a plain ant. */
export interface Traits {
  carry: number;
  speed: number;
  dig: number;
  smell: number;
  /** How fast scent fades. Rain speeds it up. */
  washout: number;
  /** Food value per unit delivered. */
  value: number;
  tandem: boolean;
  trunk: boolean;
  team: boolean;
  /** Share of ants that dig, and that fight. */
  diggers: number;
  soldiers: number;
  /** Soldier strength: health and bite. */
  power: number;
  acid: boolean;
  snap: boolean;
  medics: boolean;
  bomb: boolean;
  /** How well workers fight bugs together. 1 is untrained. */
  mob: number;
  /** Surveyors walk faster and see further. */
  counting: boolean;
  /** Trails that cleaning cannot remove. */
  marks: boolean;
  /** Ants run from under a falling shoe. */
  alarm: boolean;
  /** How much harder a strike team bites, thanks to better footing. */
  grip: number;
  /** The same, for venom. */
  sting: number;
  /** How big an ant is. An ordinary one is 1. */
  size: number;
  /** How much of a human makes it home. */
  neck: number;
  /** Hunts farther and faster. */
  swarm: boolean;
  /** Water and soap do not wash anybody away. */
  raft: boolean;
  /** One person's panic no longer spreads. */
  propaganda: boolean;
  /** Food per load, for everybody one ant on screen stands for. */
  squad: number;
  /** How hard a crowd leans on a door. */
  scaffold: number;
  /** Every address we take is a nest. */
  budding: boolean;
  /** City Hall's switchboard is full of ants. */
  shorts: boolean;
  /** Cities sign up once six in ten agree, our own people stand for office next door, and cut-off cities still pay half. */
  quorum: boolean;
  candidates: boolean;
  stitched: boolean;
  /** Staff lie down in gaps. */
  links: boolean;
  union: boolean;
  gardens: boolean;
  drivers: boolean;
  antifreeze: boolean;
  /** In the office: what a department gets done, and everything that keeps people out of meetings. */
  assembly: number;
  reserve: boolean;
  email: boolean;
  naps: boolean;
  shredder: boolean;
  glide: boolean;
  /** On the Moon: drilling, air, legs, the dark, armour, aim, and hearing. */
  drill: number;
  bubble: boolean;
  hop: boolean;
  moonlight: boolean;
  armour: boolean;
  compass: boolean;
  squeak: boolean;
  /** Among the planets: gardens, wings, comet traps, queens, doors, and being hard to swallow. */
  garden: number;
  wings: boolean;
  trap: boolean;
  queens: boolean;
  plug: boolean;
  thorns: boolean;
  /** Pace at sea, and what overseas pays. */
  freight: number;
  /** What a city pays. */
  honey: number;
  moundRadius: number;
  /** What the ants that are not shown add to every load. */
  crowd: number;
}

/** A chunk of food carried by several ants. */
export interface Haul {
  /** Set when it is not a chunk of food but a person. */
  who?: BugKind;
  x: number;
  y: number;
  px: number;
  py: number;
  h: number;
  kind: number;
  load: number;
  base: number;
  members: number[];
  /** Seconds left to wait for helpers. */
  wait: number;
  moving: boolean;
}

export interface Source {
  id: number;
  x: number;
  y: number;
  amount: number;
  initial: number;
  radius: number;
  kind: number;
  /** Too big for one ant: only teams can take pieces. */
  giant?: boolean;
  /** The people inside a building. Not a pile anybody can see. */
  address?: number;
  /** On the company map, so foragers can be sent straight to it. */
  charted?: boolean;
}

/** Everything needed to pick up mid-stride after a reload. */
export interface Crew {
  scent: string;
  wear: string;
  ants: string;
}
/** Bytes per saved ant. */
const ANT_BYTES = 16;

export type Thing = 'stone' | 'table' | 'chair' | 'bowl' | 'grape' | 'cap' | 'brick' | 'coin' | 'pea' | 'shelf' | 'can' | 'jar' | 'box' | 'sack' | 'potato' | 'tub' | 'tree' | 'bush' | 'bin' | 'hydrant' | 'postbox' | 'building' | 'mountain' | 'lake' | 'mesa' | 'wood';
export interface Rock {
  /** What it looks like. Stones, unless it says otherwise. */
  thing?: Thing;
  x: number;
  y: number;
  r: number;
}

const TAU = Math.PI * 2;
/** Where the third nest opens, under the patio stones. */
const DEPOT = { x: 0, y: -206 };
/** What stands round it: the loading bay behind the hole, and the crates on either side. */
const DEPOT_WALLS = [{ x: 0, y: -216.2, r: 7.5 }, { x: -16, y: -207, r: 3.6 }, { x: 16, y: -207, r: 3.6 }];
const RATE_WINDOW = 10; // seconds
const TILE = 16; // scent cells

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
  readonly wait = new Float32Array(CFG.maxAnts);
  /** Time since leaving the nest, or since picking up food. */
  private readonly clock = new Float32Array(CFG.maxAnts);
  private readonly tripStart = new Float32Array(CFG.maxAnts);

  readonly scentSize = CFG.worldSize * CFG.scentRes;
  scent: Float32Array;
  private scentBack: Float32Array;
  private readonly tiles = Math.ceil((CFG.worldSize * CFG.scentRes) / TILE);
  /** Tiles with any scent or wear on them. */
  readonly awake = new Uint8Array(this.tiles * this.tiles);
  private readonly lastInCell: Int32Array;
  private readonly rockNear: Uint8Array;

  sources: Source[] = [];
  readonly rocks: Rock[] = [];
  readonly hauls: Haul[] = [];
  readonly traits: Traits = {
    assembly: 1, reserve: false, email: false, naps: false, shredder: false, glide: false, drill: 1, bubble: false, hop: false, moonlight: false, armour: false, compass: false, squeak: false, garden: 1, wings: false, trap: false, queens: false, plug: false, thorns: false, carry: 1, speed: 1, dig: 1, smell: 1, washout: 1, value: 1, tandem: false, trunk: false, team: false, diggers: 0, soldiers: 0, power: 1, acid: false, snap: false, medics: false, bomb: false, mob: 1, counting: false, marks: false, alarm: false, grip: 1, sting: 1, size: 1, neck: 1, swarm: false, raft: false, propaganda: false, squad: 1, scaffold: 1, budding: false, shorts: false, quorum: false, candidates: false, stitched: false, links: false, union: false, gardens: false, drivers: false, antifreeze: false, freight: 1, honey: 1,
    moundRadius: 5,
    crowd: 1,
  };
  /** How worn the ground is, 0 to 1, on the scent grid. */
  readonly wear: Float32Array;
  readonly load = new Float32Array(CFG.maxAnts);
  /** Nests that ants can bring food to. The first is home. */
  readonly bases = [{ x: 0, y: 0 }];
  readonly base = new Uint8Array(CFG.maxAnts);
  /** 0 to 1. */
  readonly health = new Float32Array(CFG.maxAnts).fill(1);
  /** Rescued by medics and on the way home. Nobody attacks them. */
  readonly wounded = new Uint8Array(CFG.maxAnts);
  war?: War;
  /** Ants killed so far. */
  lost = 0;
  private readonly dead = new Set<number>();
  /** Fight effects since the view last looked. */
  readonly effects: Effect[] = [];
  bugs?: Bugs;
  /** Explored squares of the map, 1 or 0. */
  readonly mapSize = Math.ceil(CFG.worldSize / CFG.mapCell);
  readonly known = new Uint8Array(this.mapSize * this.mapSize);
  knownCount = 0;
  /** Furthest explored point from home, and how far north. */
  knownReach = 0;
  knownNorth = 0;
  /** Where the current survey party is going. */
  survey?: { x: number; y: number; until: number };
  surveys = 0;
  strike?: Bug;
  private strikeUntil = 0;
  /** Food delivered to nests other than the first, and to the depot alone. */
  branchDelivered = 0;
  depotDelivered = 0;
  private foodIn = 0;
  private soilIn = 0;
  /** The latest find that nestmates can be led to. */
  private tip = { x: 0, y: 0, until: 0, seats: 0 };
  /** Changes whenever a source appears or disappears. */
  sourceVersion = 0;
  private nextSourceId = 0;

  tick = 0;
  time = 0;
  delivered = 0;
  avgTrip = 0;
  private readonly buckets = new Float64Array(RATE_WINDOW);
  private bucketSecond = 0;

  private readonly rng: Rng;
  private readonly bendPhase: number[];

  readonly place: Region;
  human?: Human;
  traffic?: Traffic;
  city?: City;
  /** The same thing, when it is a whole country. */
  get country(): Country | undefined {
    return this.city instanceof Country ? this.city : undefined;
  }

  /** Or a whole planet. */
  get earth(): Earth | undefined {
    return this.city instanceof Earth ? this.city : undefined;
  }

  /** Or an office with a rocket in it. */
  get campus(): Campus | undefined {
    return this.city instanceof Campus ? this.city : undefined;
  }

  /** Or everything else. */
  get space(): Space | undefined {
    return this.city instanceof Space ? this.city : undefined;
  }
  /** Or the Moon. */
  get moon(): Moon | undefined {
    return this.city instanceof Moon ? this.city : undefined;
  }

  constructor(readonly seed: number, readonly region: RegionId = 'yard') {
    this.place = REGIONS[region];
    this.rng = new Rng(seed);
    const cells = this.size * this.size;
    this.scent = new Float32Array(this.scentSize * this.scentSize);
    this.scentBack = new Float32Array(this.scentSize * this.scentSize);
    this.wear = new Float32Array(this.scentSize * this.scentSize);
    this.bendPhase = [0, 1, 2].map(() => this.rng.range(0, TAU));
    this.lastInCell = new Int32Array(cells);
    this.rockNear = new Uint8Array(cells);
    if (region === 'kitchen') this.furnish();
    else if (region === 'pantry') this.shelve();
    else if (region === 'street') this.pave();
    else if (region === 'city' || region === 'campus') {
      this.city = region === 'city' ? new City(this) : new Campus(this);
      for (const a of [...this.city.list, CITY.hall]) this.rocks.push({ x: a.x, y: a.y, r: CITY.radius, thing: 'building' });
    }
    else if (region === 'country') this.chartLand();
    else if (region === 'earth') this.chartEarth();
    else if (region === 'moon') this.chartMoon(new Moon(this));
    else if (region === 'space') this.chartMoon(new Space(this));
    else this.placeRocks();
    this.reveal(0, 0, CFG.firstView);
    // A few crumbs by the door, so even a single ant finds something soon.
    const a = this.rng.range(0, TAU);
    for (let k = 0; k < (region === 'street' || this.city ? 0 : 3); k++) {
      const t = a + (k * TAU) / 3;
      const d = 13 + k * 3;
      this.clearRocksAround(Math.cos(t) * d, Math.sin(t) * d, 6);
      this.addSource(Math.cos(t) * d, Math.sin(t) * d, 30 + k * 20);
    }
    this.stock();
    if (region === 'yard') this.carve();
    this.indexRocks();
  }

  // ---------------------------------------------------------------- set-up

  /** Streams and cliffs, in the yard. */
  banks?: Banks;
  /**
   * Runs a stream and a cliff through a yard that is already laid out, so old saves keep their map.
   * Whatever was standing in the way moves to the side.
   */
  private carve(): void {
    const banks = new Banks(this.seed, (this.neighbours = this.rivalSpot()));
    const mouths = banks.list.flatMap((f) => f.spans.filter((s) => s.kind !== 'end').flatMap((s) => [-1, 1].map((k) => ({ x: f.at(s.y) + k * (f.width(s.y) + 4), y: s.y }))));
    const stay = this.rocks.filter((k) => banks.near(k.x, k.y) > k.r + 1.5 && !mouths.some((m) => Math.hypot(k.x - m.x, k.y - m.y) < k.r + 7));
    this.rocks.splice(0, this.rocks.length, ...stay);
    this.banks = banks;
    for (const s of this.sources) {
      if (banks.near(s.x, s.y) > s.radius + 5) continue;
      const f = banks.list.reduce((p, q) => (Math.abs(p.away(s.x, s.y)) < Math.abs(q.away(s.x, s.y)) ? p : q));
      const way = (f.off(s.x, s.y) > 0 ? 1 : -1) * f.side;
      for (let k = 0; k < 60 && !(banks.near(s.x, s.y) > s.radius + 5 && this.clear(s.x, s.y, s.radius)); k++) s.x += way;
    }
  }
  /** Which way to walk to get somewhere, over whatever is in between. */
  aim(x: number, y: number, tx: number, ty: number): number {
    const by = this.banks?.route(x, y, tx, ty, this.time);
    return by ? Math.atan2(by.y - y, by.x - x) : Math.atan2(ty - y, tx - x);
  }

  /** Where each ant on the attack is steering, looked at again a few times a second. */
  private readonly viaX = new Float32Array(CFG.maxAnts);
  private readonly viaY = new Float32Array(CFG.maxAnts);
  /**
   * Which way to walk to get at somebody: to where they are going to be, over rivers, round whatever stands in between, and to
   * a place of one's own around them. Sets `atPost` once there.
   */
  private hunt(i: number, b: { x: number; y: number; px: number; py: number; type: { radius: number } }): number {
    const x = this.x[i];
    const y = this.y[i];
    const r = b.type.radius;
    const gap = Math.hypot(b.x - x, b.y - y);
    // Everybody has a side of their own, and half of them stand a little closer in. Not the golden angle: that picks the guards.
    const side = i * Math.SQRT2 * Math.PI * 2;
    const out = r + ((i >> 1) & 1 ? 0.2 : 1);
    const sx = b.x + Math.cos(side) * out;
    const sy = b.y + Math.sin(side) * out;
    this.atPost = gap < r + 1.3 && Math.hypot(sx - x, sy - y) < 1.2 + r * 0.25;
    if (this.atPost) return Math.atan2(b.y - y, b.x - x);
    if ((this.tick + i) % 6 === 0 || (this.viaX[i] === 0 && this.viaY[i] === 0) || gap < r + 4) {
      // Head them off, but do not guess more than two seconds ahead.
      const ahead = Math.min(2, Math.max(0, gap - r) / (CFG.speed * this.traits.speed)) / CFG.dt;
      let tx = sx + (b.x - b.px) * ahead;
      let ty = sy + (b.y - b.py) * ahead;
      const by = this.banks?.route(x, y, tx, ty, this.time);
      if (by) [tx, ty] = [by.x, by.y];
      const way = this.round(x, y, tx, ty, by ? undefined : b);
      this.viaX[i] = way.x;
      this.viaY[i] = way.y;
    }
    return Math.atan2(this.viaY[i] - y, this.viaX[i] - x);
  }
  private atPost = false;
  private readonly way = { x: 0, y: 0 };
  /** The next point to walk to on the way somewhere, past the first thing in between. The answer is reused, so read it at once. */
  private round(x: number, y: number, tx: number, ty: number, foe?: { x: number; y: number; type: { radius: number } }): { x: number; y: number } {
    const { way } = this;
    way.x = tx;
    way.y = ty;
    const d = Math.hypot(tx - x, ty - y);
    if (d < 0.5) return way;
    const ux = (tx - x) / d;
    const uy = (ty - y) / d;
    let first = d;
    const block = (kx: number, ky: number, r: number) => {
      const along = (kx - x) * ux + (ky - y) * uy;
      const off = (kx - x) * uy - (ky - y) * ux;
      // Behind us, past the target, or not in the way.
      if (along <= 0 || along - r > first || Math.abs(off) >= r) return;
      if (Math.hypot(kx - tx, ky - ty) < r) return;
      first = Math.max(0, along - r);
      // Touch it on the nearer side: straight along the edge once close, and past the shoulder of it from farther out.
      const far = Math.hypot(kx - x, ky - y);
      const hand = off > 0 ? -1 : 1;
      const bend = far <= r + 0.3 ? Math.PI / 2 : Math.asin(Math.min(1, (r + 0.4) / far));
      const to = Math.atan2(ky - y, kx - x) - hand * bend;
      const reach = far <= r + 0.3 ? 4 : Math.sqrt(Math.max(4, far * far - r * r)) + 1;
      way.x = x + Math.cos(to) * reach;
      way.y = y + Math.sin(to) * reach;
    };
    for (const k of this.rocks) if (Math.abs(k.x - x) < d + k.r && Math.abs(k.y - y) < d + k.r) block(k.x, k.y, k.r + 1);
    if (foe) block(foe.x, foe.y, Math.max(1, foe.type.radius - 0.4));
    return way;
  }

  private placeRocks(): void {
    for (let tries = 0; tries < 2000 && this.rocks.length < CFG.rocks; tries++) {
      const r = this.rng.range(2.5, 8);
      const a = this.rng.range(0, TAU);
      const d = this.rng.range(CFG.nestClearance + r, 114 - r);
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      // A gap between rocks means ants can always slide around one.
      if (this.rocks.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + r + 6)) continue;
      this.rocks.push({ x, y, r });
    }
    // Beyond the first clearing. Their own dice, so they never disturb the rest of the map.
    const far = new Rng(this.seed ^ 0xfa7);
    for (let tries = 0; tries < 3000 && this.rocks.length < CFG.rocks + CFG.farRocks; tries++) {
      const r = far.range(3, 12);
      const x = far.range(-this.half + 16, this.half - 16);
      const y = far.range(this.place.north + 16, this.half - 16);
      if (Math.hypot(x, y) < 122 || this.onPatio(x, y, r + 4)) continue;
      if (this.rocks.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + r + 6)) continue;
      this.rocks.push({ x, y, r });
    }
  }

  /** Front gardens on both sides, and the things that stand along a pavement. */
  private pave(): void {
    const dice = new Rng(this.seed ^ 0x57ee7);
    const put = (x: number, y: number, r: number, thing: Thing) => {
      if (Math.hypot(x, y) < 42 || this.rocks.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + r + 9)) return;
      if (STREET.doors.some(([a, b]) => Math.abs(a - x) < 14 && Math.abs(b - y) < 75)) return;
      this.rocks.push({ x, y, r, thing });
    };
    const [far, near] = STREET.walks;
    for (let x = -270; x <= 270; x += 60) {
      put(x + dice.range(-10, 10), far - 14, dice.next() < 0.6 ? 2.6 : 3.4, dice.next() < 0.6 ? 'postbox' : 'bin');
      put(x + dice.range(-10, 10), near + 13, 2.4, dice.next() < 0.4 ? 'hydrant' : 'postbox');
    }
    for (let k = 0; k < 90; k++) {
      const south = dice.next() < 0.5;
      const x = dice.range(this.place.west + 14, this.place.east - 14);
      const y = south ? dice.range(-50, 82) : dice.range(-210, -174);
      if (dice.next() < 0.3) put(x, y, 5, 'tree');
      else put(x, y, dice.range(4, 7), 'bush');
    }
  }

  /** Craters or planets, with ridges and boulders, or asteroids, between them. */
  private chartMoon(moon: Moon | Space): void {
    this.city = moon;
    for (const a of moon.list) this.rocks.push({ x: a.x, y: a.y, r: moon.radius, thing: 'building' });
    const dice = new Rng(this.seed ^ 0x1007);
    for (let tries = 0, left = 58; tries < 4000 && left > 0; tries++) {
      const hill = left > 40;
      const r = hill ? dice.range(7, 12) : dice.range(2, 5);
      const x = dice.range(this.place.west, this.place.east);
      const y = dice.range(this.place.north, this.place.south);
      if (Math.hypot(x, y) < 46 + r || this.rocks.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + r + (k.thing === 'building' ? 10 : 6))) continue;
      this.rocks.push({ x, y, r, thing: hill ? 'mountain' : 'stone' });
      left--;
    }
  }

  /** Countries where the map says, with mountains and woods on dry land between them. */
  private chartEarth(): void {
    const earth = new Earth(this);
    this.city = earth;
    for (const a of earth.list) this.rocks.push({ x: a.x, y: a.y, r: earth.radius, thing: 'building' });
    const dice = new Rng(this.seed ^ 0xea7);
    for (let tries = 0, left = 64; tries < 4000 && left > 0; tries++) {
      const r = dice.range(4, 8);
      const x = dice.range(this.place.west, this.place.east);
      const y = dice.range(this.place.north, 226);
      if (Math.hypot(x, y) < 30 + r || ![[r, r], [-r, r], [r, -r], [-r, -r]].every(([a, b]) => land(x + a, y + b)) || this.rocks.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + r + (k.thing === 'building' ? 7 : 5))) continue;
      this.rocks.push({ x, y, r, thing: dice.next() < 0.45 ? 'mountain' : 'wood' });
      left--;
    }
  }

  /** Cities where the map says, then mountains in the west, lakes in the north and woods, all clear of the roads. */
  private chartLand(): void {
    const country = new Country(this);
    this.city = country;
    for (const n of country.nodes) this.rocks.push({ ...n, r: COUNTRY.radius, thing: 'building' });
    const dice = new Rng(this.seed ^ 0xa57);
    const ends = (k: number) => country.nodes[k] ?? { x: 0, y: 0 };
    const road = (x: number, y: number) =>
      Math.min(...country.roads.map(([p, q]) => {
        const [a, b] = [ends(p), ends(q)];
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
        return Math.hypot(a.x + dx * t - x, a.y + dy * t - y);
      }));
    const put = (thing: Thing, many: number, r0: number, r1: number, west: number, east: number, north: number, south: number) => {
      for (let tries = 0; tries < 500 && many > 0; tries++) {
        const r = dice.range(r0, r1);
        const x = dice.range(west, east);
        const y = dice.range(north, south);
        if (Math.hypot(x, y) < 40 + r || road(x, y) < r + 7 || this.rocks.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + r + (k.thing === 'building' ? 11 : 5))) continue;
        this.rocks.push({ x, y, r, thing });
        many--;
      }
    };
    put('lake', 5, 13, 20, 40, 230, -190, -80);
    put('lake', 2, 9, 13, -240, 140, -60, 180);
    put('mountain', 24, 7, 15, -250, -76, -190, 60);
    put('mountain', 7, 6, 10, 140, 225, -120, 60);
    put('mesa', 9, 5, 10, -290, -70, 40, 190);
    put('wood', 26, 6, 11, -60, 290, -190, 190);
    put('wood', 8, 6, 10, -290, -190, -190, -40);
  }

  /** Shelf posts, sacks, tins and jars, and one tub on its side. */
  private shelve(): void {
    this.rocks.push({ ...TUB, thing: 'tub' });
    for (const x of [-150, -50, 50, 150]) for (const y of [-206, -90]) this.rocks.push({ x, y, r: 4, thing: 'shelf' });
    const dice = new Rng(this.seed ^ 0x7a4);
    const things: [Thing, number][] = [['can', 9], ['jar', 8], ['box', 12], ['sack', 14], ['potato', 7], ['can', 9]];
    for (let tries = 0; tries < 3000 && this.rocks.length < 36; tries++) {
      const [thing, r] = things[dice.int(things.length)];
      const x = dice.range(this.place.west + 20, this.place.east - 20);
      const y = dice.range(this.place.north + 20, this.place.south - 18);
      if (Math.hypot(x, y) < 50 || this.rocks.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + r + 15)) continue;
      this.rocks.push({ x, y, r, thing });
    }
  }

  /** Table and chair legs, the cat's bowl, and what has been dropped on the floor. */
  private furnish(): void {
    const put = (x: number, y: number, r: number, thing: Thing) => this.rocks.push({ x, y, r, thing });
    for (const [x, y] of [[-5, -120], [135, -120], [-5, -210], [135, -210]]) put(x, y, 6, 'table');
    for (const [cx, cy] of [[30, -88], [104, -84], [20, -246], [112, -243], [182, -160]])
      for (const [dx, dy] of [[-14, -13], [14, -13], [-14, 13], [14, 13]]) put(cx + dx, cy + dy, 2.6, 'chair');
    put(-205, -70, 17, 'bowl');
    const dice = new Rng(this.seed ^ 0xfa7);
    const things: [Thing, number][] = [['grape', 5], ['cap', 5.5], ['brick', 6], ['coin', 4], ['pea', 2.6]];
    for (let tries = 0; tries < 3000 && this.rocks.length < 62; tries++) {
      const [thing, r] = things[dice.int(things.length)];
      const x = dice.range(this.place.west + 14, this.place.east - 14);
      const y = dice.range(this.place.north + 14, this.place.south - 12);
      if (Math.hypot(x, y) < 40 || this.rocks.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + r + 9)) continue;
      put(x, y, r, thing);
    }
  }

  onPatio(x: number, y: number, margin = 0): boolean {
    if (this.region !== 'yard') return false;
    const p = CFG.patio;
    return Math.abs(x) < p.x + margin && y > p.from - 20 - margin && y < p.to + margin;
  }

  // ------------------------------------------------------------ exploring

  private mapIndex(x: number, y: number): number {
    const n = this.mapSize;
    const cx = Math.max(0, Math.min(n - 1, Math.floor((x + this.half) / CFG.mapCell)));
    const cy = Math.max(0, Math.min(n - 1, Math.floor((y + this.half) / CFG.mapCell)));
    return cy * n + cx;
  }
  isKnown(x: number, y: number): boolean {
    return this.known[this.mapIndex(x, y)] === 1;
  }
  /** Marks everything within a distance as explored. */
  reveal(x: number, y: number, radius: number): void {
    const c = CFG.mapCell;
    const n = this.mapSize;
    for (let cy = Math.max(0, Math.floor((y - radius + this.half) / c)); cy < n && cy * c - this.half <= y + radius; cy++)
      for (let cx = Math.max(0, Math.floor((x - radius + this.half) / c)); cx < n && cx * c - this.half <= x + radius; cx++) {
        const k = cy * n + cx;
        if (this.known[k]) continue;
        const mx = (cx + 0.5) * c - this.half;
        const my = (cy + 0.5) * c - this.half;
        if (Math.hypot(mx - x, my - y) > radius) continue;
        this.setKnown(k);
      }
  }
  setKnown(k: number): void {
    if (this.known[k]) return;
    this.known[k] = 1;
    this.knownCount++;
    const mx = ((k % this.mapSize) + 0.5) * CFG.mapCell - this.half;
    const my = (Math.floor(k / this.mapSize) + 0.5) * CFG.mapCell - this.half;
    this.knownReach = Math.max(this.knownReach, Math.hypot(mx, my));
    if (Math.abs(mx) < CFG.patio.x) this.knownNorth = Math.max(this.knownNorth, -my);
  }
  /** Share of the reachable map that has been explored, 0 to 1. */
  get explored(): number {
    const p = this.place;
    return Math.min(1, this.knownCount / (((p.east - p.west) * (p.south - p.north)) / CFG.mapCell ** 2));
  }

  /** Ground that is not a rock and not outside the map. */
  clear(x: number, y: number, margin: number): boolean {
    const p = this.place;
    if (x < p.west + margin + 2 || x > p.east - margin - 2 || y > p.south - margin - 2 || y < p.north + margin) return false;
    if (this.banks && this.banks.near(x, y) < margin) return false;
    return !this.rocks.some((k) => Math.hypot(k.x - x, k.y - y) < k.r + margin);
  }

  /** Picks workers near a nest for a job away from the trails. */
  private enlist(state: State, want: number, x: number, y: number): number {
    const near = this.nearestBase(x, y);
    let n = 0;
    for (const pass of [0, 1])
      for (let i = 0; i < this.count && n < want; i++) {
        if (this.isDigger(i) || this.isSoldier(i) || this.wounded[i]) continue;
        const st = this.state[i];
        // First whoever is resting at the closest nest, then anyone with empty jaws.
        if (pass === 0 ? st !== State.Inside || this.base[i] !== near : st !== State.Search && st !== State.EmptyHome) continue;
        if (st === State.Inside) {
          const b = this.bases[this.base[i]];
          const h = Math.atan2(y - b.y, x - b.x) + this.rng.range(-0.3, 0.3);
          this.x[i] = this.px[i] = b.x + Math.cos(h) * CFG.nestRadius * 1.05;
          this.y[i] = this.py[i] = b.y + Math.sin(h) * CFG.nestRadius * 1.05;
          this.heading[i] = h;
          this.wait[i] = n * 0.08;
        }
        this.state[i] = state;
        this.remembers[i] = 0;
        this.clock[i] = 0;
        n++;
      }
    return n;
  }

  /** Sends a small party to map somewhere. Returns false if nobody can go. */
  sendSurvey(x: number, y: number): boolean {
    if (this.survey) return false;
    const p = this.place;
    x = Math.max(p.west + 6, Math.min(p.east - 6, x));
    y = Math.max(p.north + 4, Math.min(p.south - 6, y));
    if (!this.enlist(State.Survey, Math.max(1, Math.min(8, Math.floor(this.count * 0.25))), x, y)) return false;
    const b = this.bases[this.nearestBase(x, y)];
    this.survey = { x, y, until: this.time + 25 + Math.hypot(x - b.x, y - b.y) / 4 };
    return true;
  }

  /** Sends a mob, and every soldier, after a bug. */
  sendStrike(b: Bug): number {
    this.callOffStrike();
    const n = this.enlist(State.Strike, Math.max(3, Math.min(this.city ? 500 : 90, Math.floor(this.count * 0.3))), b.x, b.y);
    this.strike = b;
    this.strikeUntil = this.time + 100;
    return n;
  }
  callOffStrike(): void {
    this.strike = undefined;
  }
  striking(i: number): boolean {
    return this.state[i] === State.Strike;
  }

  private stepErrand(i: number, dt: number): void {
    const survey = this.state[i] === State.Survey;
    const x = this.x[i];
    const y = this.y[i];
    const to = survey ? this.survey : this.strike;
    if (!to || this.health[i] < 0.3) {
      this.state[i] = State.EmptyHome;
      this.clock[i] = 0;
      this.base[i] = this.nearestBase(x, y);
      return;
    }
    this.wob[i] = this.wob[i] * 0.94 + (this.rng.next() - 0.5) * CFG.wobble;
    const dx = to.x - x;
    const dy = to.y - y;
    const d = Math.hypot(dx, dy);
    let want = (survey ? this.aim(x, y, to.x, to.y) : this.hunt(i, this.strike!)) + this.wob[i] * (survey ? 0.7 : 0.4);
    let pace = CFG.speed * this.traits.speed * this.pace[i] * (survey && this.traits.counting ? 1.6 : 1.1) * (this.earth?.going(x, y) ?? 1);
    if (survey) {
      if ((this.tick + i) % 10 === 0) {
        const range = CFG.surveyView * (this.traits.counting ? 1.5 : 1);
        this.reveal(x, y, range);
        this.chart(x, y, range);
      }
      // Fan out on the way, and look around on arrival.
      if (d > 20) want += ((i % 5) - 2) * 0.13;
      if (d < 5 && this.survey) this.survey.until = Math.min(this.survey.until, this.time + 2);
    } else if (this.atPost) pace *= 0.1;
    const m = this.walk(x, y, this.heading[i], want, pace * dt, CFG.turnRate * dt);
    this.spread(i, m);
  }

  /** Moves an ant to where walk() put it, keeping a little space, so a squad does not pile into one ant. */
  private spread(i: number, m: { x: number; y: number; h: number }): void {
    const c = this.cell(m.x, m.y);
    const j = this.lastInCell[c];
    if (j >= 0) {
      const dx = m.x - this.x[j];
      const dy = m.y - this.y[j];
      const q = Math.hypot(dx, dy);
      if (q > 1e-3 && q < 1.3) {
        const [fx, fy] = [m.x, m.y];
        m.x += (dx / q) * 0.15;
        m.y += (dy / q) * 0.15;
        this.banks?.hold(fx, fy, m);
      }
    }
    this.lastInCell[c] = i;
    this.x[i] = m.x;
    this.y[i] = m.y;
    this.heading[i] = m.h;
  }

  startBugs(): Bugs {
    this.bugs ??= new Bugs(this);
    return this.bugs;
  }
  startTraffic(stopped = 0): void {
    this.traffic ??= new Traffic(this);
    this.traffic.stopped = stopped;
  }
  /** Six of the nearest staff pick somebody up and set off home with them. */
  carryOff(b: Bug, load: number): void {
    const near: [number, number][] = [];
    for (let i = 0; i < this.count; i++) {
      if (!this.exposed(i) || this.state[i] === State.Haul || this.isDigger(i) || this.isSoldier(i)) continue;
      const d = Math.hypot(this.x[i] - b.x, this.y[i] - b.y);
      if (d < 40) near.push([d, i]);
    }
    const base = this.nearestBase(b.x, b.y);
    const members = near.sort((p, q) => p[0] - q[0]).slice(0, CFG.teamSize).map(([, i]) => i);
    for (const i of members) {
      this.state[i] = State.Haul;
      this.remembers[i] = 0;
      this.load[i] = 0;
    }
    const at = this.bases[base];
    this.hauls.push({ who: b.type.id, x: b.x, y: b.y, px: b.x, py: b.y, h: Math.atan2(at.y - b.y, at.x - b.x), kind: 0, load, base, members, wait: CFG.teamWait, moving: false });
  }

  /** The Human starts using the kitchen, or a paw starts reaching into the pantry. */
  startHuman(walks = 0): void {
    this.human ??= new Human(this, this.region === 'pantry');
    this.human.walks = walks;
  }
  /** Something eats from the nearest pile. Returns which way it is, or undefined once there is none. */
  graze(x: number, y: number, bite: number): { x: number; y: number; eating: boolean } | undefined {
    let best: Source | undefined;
    let bestD = Infinity;
    for (const s of this.sources) {
      const d = Math.hypot(s.x - x, s.y - y) - s.radius;
      if (!s.giant && d < bestD) [best, bestD] = [s, d];
    }
    if (!best) return undefined;
    const eating = bestD < 1.5;
    if (eating) {
      best.amount = Math.max(0, best.amount - bite);
      this.checkEmpty(best);
    }
    return { x: best.x, y: best.y, eating };
  }
  /** Cleans the floor. Scent goes with the dirt, unless it has soaked in. */
  mop(x: number, y: number, radius: number): void {
    if (this.traits.marks) return;
    const n = this.scentSize;
    const r = Math.ceil(radius * CFG.scentRes);
    const at = this.scentCell(x, y);
    const cx = at % n;
    const cy = Math.floor(at / n);
    for (let j = Math.max(1, cy - r); j <= Math.min(n - 2, cy + r); j++)
      for (let i = Math.max(1, cx - r); i <= Math.min(n - 2, cx + r); i++)
        if ((i - cx) ** 2 + (j - cy) ** 2 < r * r) this.scent[j * n + i] = 0;
  }

  /** What is left of a bug. */
  addBody(x: number, y: number, amount: number): void {
    this.addSource(x, y, amount, 3);
    this.sources[this.sources.length - 1].charted = true;
  }

  /** A third nest, under the patio stones. */
  /** The depot on the patio, once it is open. */
  get depot(): { x: number; y: number } | undefined {
    return this.region === 'yard' ? this.bases[2] : undefined;
  }
  openDepot(): void {
    if (this.bases.length !== 2) return;
    this.bases.push({ ...DEPOT });
    for (const k of DEPOT_WALLS) this.rocks.push({ ...k, thing: 'building' });
    this.indexRocks();
    // The builders shift whatever was lying there.
    for (const s of this.sources) this.offDepot(s);
    this.sourceVersion++;
    this.reveal(DEPOT.x, DEPOT.y, 34);
    this.chart(DEPOT.x, DEPOT.y, 60);
  }
  /** Food under the depot's walls could never be fetched, so it goes next to them. */
  private offDepot(s: { x: number; y: number; radius: number }): void {
    for (const k of this.depot ? DEPOT_WALLS : []) {
      const d = Math.hypot(s.x - k.x, s.y - k.y) || 1;
      const out = k.r + Math.max(2.5, s.radius);
      if (d >= out) continue;
      // Straight back for the loading bay, outwards for the crates: never onto the doorstep.
      if (k.x) s.x = k.x + Math.sign(k.x) * out;
      else s.y = k.y - out;
    }
    // Ants remember places in single precision, so piles have to match it exactly.
    s.x = Math.fround(s.x);
    s.y = Math.fround(s.y);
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

  /** Lays out every pile on the map. The dice depend only on the seed, so a loaded game finds the same ones. */
  private stock(): void {
    const dice = new Rng(this.seed ^ 0xf00d);
    const rival = this.rivalSpot();
    const yard = this.region === 'yard';
    const place = (cx: number, cy: number, from: number, to: number, amount: number) => {
      for (let t = 0; t < 150; t++) {
        const a = dice.range(0, TAU);
        const d = dice.range(from, to);
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d;
        // Nothing worth eating grows on a rival's doorstep, or in the way of our own branches.
        if (!this.isFree(x, y, 9) || (yard && (Math.hypot(x - rival.x, y - rival.y) < 30 || Math.hypot(x - DEPOT.x, y - DEPOT.y) < 14))) continue;
        this.addSource(x, y, Math.round(amount), dice.int(3));
        return;
      }
    };
    for (const ring of this.place.larder) for (let k = 0; k < ring.piles; k++) place(0, 0, ring.from, ring.to, dice.range(ring.least, ring.most));
    if (yard) for (let k = 0; k < CFG.patioPiles; k++) place(DEPOT.x, DEPOT.y, 18, 60, dice.range(5000, 9000));
    this.stocked = this.nextSourceId;
  }
  /** Piles laid out at the start have ids below this. */
  private stocked = 0;

  /** Loads left in every pile, and the bodies lying about, for saving. */
  get larder(): { piles: number[]; bodies: number[][] } {
    const piles = new Array<number>(this.stocked).fill(0);
    const bodies: number[][] = [];
    for (const s of this.sources) {
      if (s.giant || s.address !== undefined) continue;
      if (s.id < this.stocked) piles[s.id] = (s.charted ? -1 : 1) * Math.ceil(s.amount);
      else bodies.push([Math.round(s.x * 100) / 100, Math.round(s.y * 100) / 100, Math.ceil(s.amount), s.kind]);
    }
    return { piles, bodies };
  }
  restoreLarder(piles: number[], bodies: number[][]): void {
    this.sources = this.sources.filter((s) => {
      const left = piles[s.id];
      if (!Number.isFinite(left)) return true;
      s.amount = Math.min(s.initial, Math.abs(left));
      s.charted = left < 0;
      return s.amount > 0;
    });
    for (const b of bodies) {
      if (!Array.isArray(b) || b.length < 4 || !b.every(Number.isFinite) || b[2] <= 0) continue;
      const p = this.place;
      this.addSource(Math.max(p.west + 6, Math.min(p.east - 6, b[0])), Math.max(p.north + 4, Math.min(p.south - 6, b[1])), Math.min(1e6, b[2]), Math.abs(Math.floor(b[3])) % 4);
      this.sources[this.sources.length - 1].charted = true;
    }
    this.sourceVersion++;
  }

  packCrew(): Crew {
    const n = this.count;
    const out = new DataView(new ArrayBuffer(n * ANT_BYTES));
    const place = (v: number) => Math.max(0, Math.min(65534, Math.round((v + this.half) * 100)));
    // A team on its way home is saved as single ants sharing the load, so nothing it carries is lost.
    const share = new Map<number, Haul>();
    for (const g of this.hauls) for (const i of g.members) share.set(i, g);
    for (let i = 0; i < n; i++) {
      const o = i * ANT_BYTES;
      const g = share.get(i);
      let state = this.state[i] as State;
      if (g) state = State.CarryHome;
      else if (state === State.Survey || state === State.Strike) state = State.EmptyHome;
      out.setUint16(o, place(this.x[i]));
      out.setUint16(o + 2, place(this.y[i]));
      out.setUint16(o + 4, this.remembers[i] ? place(this.memX[i]) : 65535);
      out.setUint16(o + 6, this.remembers[i] ? place(this.memY[i]) : 65535);
      out.setFloat32(o + 8, g ? g.load / g.members.length : this.load[i]);
      const turn = this.heading[i] / TAU;
      out.setUint8(o + 12, Math.round((turn - Math.floor(turn)) * 256) % 256);
      out.setUint8(o + 13, state | ((g ? g.kind : this.cargo[i]) << 4));
      out.setUint8(o + 14, g ? g.base : this.base[i]);
      out.setUint8(o + 15, Math.round(((this.pace[i] - 0.85) / 0.3) * 255));
    }
    const grid = (a: Float32Array) => packGrid(a, this.scentSize, TILE, this.awake);
    return { scent: grid(this.scent), wear: grid(this.wear), ants: packBytes(new Uint8Array(out.buffer)) };
  }
  /** Puts trails and ants back where they were. Anything damaged is skipped, and those ants start from the nest. */
  restoreCrew(crew: Partial<Crew> | undefined): void {
    if (!crew || typeof crew !== 'object') return;
    if (typeof crew.scent === 'string') unpackGrid(crew.scent, this.scent, this.scentSize, TILE, this.awake);
    if (typeof crew.wear === 'string') unpackGrid(crew.wear, this.wear, this.scentSize, TILE, this.awake);
    if (typeof crew.ants !== 'string') return;
    const bytes = unpackBytes(crew.ants);
    const from = new DataView(bytes.buffer);
    const place = (v: number) => v / 100 - this.half;
    for (let i = 0; i < Math.min(this.count, Math.floor(bytes.length / ANT_BYTES)); i++) {
      const o = i * ANT_BYTES;
      const job = from.getUint8(o + 13);
      const state = job & 15;
      const load = from.getFloat32(o + 8);
      const base = from.getUint8(o + 14);
      if (state > State.Patrol || state === State.Haul || base >= this.bases.length || !(load >= 0 && load < 1e12)) continue;
      this.x[i] = this.px[i] = place(from.getUint16(o));
      this.y[i] = this.py[i] = place(from.getUint16(o + 2));
      this.heading[i] = (from.getUint8(o + 12) / 256) * TAU;
      this.pace[i] = 0.85 + (from.getUint8(o + 15) / 255) * 0.3;
      this.state[i] = state;
      this.cargo[i] = Math.min(4, job >> 4);
      this.load[i] = load;
      this.base[i] = base;
      this.clock[i] = 0;
      if (state !== State.Inside) this.wait[i] = 0;
      if (from.getUint16(o + 4) === 65535) continue;
      const mx = place(from.getUint16(o + 4));
      const my = place(from.getUint16(o + 6));
      const pile = this.sources.find((s) => Math.abs(s.x - mx) < 0.02 && Math.abs(s.y - my) < 0.02);
      this.remembers[i] = 1;
      this.memX[i] = pile?.x ?? mx;
      this.memY[i] = pile?.y ?? my;
    }
  }

  /** Piles on ground we know. */
  get foodInSight(): number {
    return this.sources.filter((s) => !s.giant && this.isKnown(s.x, s.y)).length;
  }

  private isFree(x: number, y: number, margin: number): boolean {
    if (!this.clear(x, y, margin)) return false;
    if (this.bases.some((b, i) => i > 0 && Math.hypot(b.x - x, b.y - y) < 10)) return false;
    if (Math.hypot(x, y) < CFG.nestClearance - 4) return false;
    // Nothing worth eating grows on a rival's doorstep.
    if (this.war && Math.hypot(x - this.war.at.x, y - this.war.at.y) < (this.war.taken ? 12 : 28)) return false;
    return !this.sources.some((s) => Math.hypot(s.x - x, s.y - y) < s.radius + margin);
  }

  private addSource(x: number, y: number, amount: number, kind = this.rng.int(3)): void {
    const radius = Math.min(9, 1.8 + Math.sqrt(amount) / 11);
    // Things die in awkward places. Whatever lands in a stream or on a cliff rolls out on our side.
    if (this.banks && this.banks.near(x, y) < 2) {
      const f = this.banks.list.reduce((p, q) => (Math.abs(p.away(x, y)) < Math.abs(q.away(x, y)) ? p : q));
      for (let k = 0; k < 30 && this.banks.near(x, y) < 2; k++) x -= f.side;
    }
    const s = { id: this.nextSourceId++, x, y, amount, initial: amount, radius, kind };
    this.offDepot(s);
    this.sources.push(s);
    this.sourceVersion++;
  }

  /** The door is down, and there are people inside. */
  fillBuilding(a: Address, amount: number): Source {
    this.addSource(a.dx, a.dy, amount, 0);
    const s = this.sources[this.sources.length - 1];
    s.address = a.id;
    s.radius = 4;
    return s;
  }
  openOffice(x: number, y: number): void {
    if (!this.bases.some((b) => b.x === x && b.y === y)) this.bases.push({ x, y });
  }
  /** Whoever worked there goes back to head office. */
  closeOffice(x: number, y: number): void {
    const k = this.bases.findIndex((b, n) => n > 0 && b.x === x && b.y === y);
    if (k < 0) return;
    this.bases.splice(k, 1);
    const moved = (b: number) => (b === k ? 0 : b > k ? b - 1 : b);
    for (let i = 0; i < this.count; i++) {
      if (this.base[i] === k && this.state[i] === State.Inside) this.x[i] = this.px[i] = this.y[i] = this.py[i] = 0;
      this.base[i] = moved(this.base[i]);
    }
    for (const g of this.hauls) g.base = moved(g.base);
  }
  /** Squads near a catch take a load each. Returns how many loads were left behind. */
  scoop(x: number, y: number, loads: number): number {
    const near: [number, number][] = [];
    for (let i = 0; i < this.count; i++) {
      const st = this.state[i];
      if (st !== State.Search && st !== State.Strike && st !== State.EmptyHome) continue;
      const d = Math.hypot(this.x[i] - x, this.y[i] - y);
      if (d < 45 && !this.wounded[i]) near.push([d, i]);
    }
    near.sort((p, q) => p[0] - q[0]).length = Math.min(near.length, Math.ceil(loads));
    // Few hands carry more each: nobody is left on the pavement.
    const each = near.length ? loads / near.length : 0;
    for (const [, i] of near) {
      this.state[i] = State.CarryHome;
      this.load[i] = each * this.traits.carry * this.traits.squad * this.traits.crowd;
      this.cargo[i] = 0;
      this.base[i] = this.nearestBase(this.x[i], this.y[i]);
      this.remembers[i] = 0;
      this.clock[i] = 0;
    }
    return near.length ? 0 : loads;
  }

  /** Player drops food. Returns false if there is no room there. */
  addFood(x: number, y: number, amount: number): boolean {
    if (this.sources.length >= 105 || !this.isFree(x, y, 2)) return false;
    this.addSource(x, y, amount);
    return true;
  }

  /** A biscuit lands. Returns the source. */
  addGiant(amount: number): Source {
    let x = 45;
    let y = 0;
    for (let t = 0; t < 400; t++) {
      const a = this.rng.range(0, TAU);
      const d = this.rng.range(42, 72);
      x = Math.cos(a) * d;
      y = Math.sin(a) * d;
      // On the level: not on the slope up to a ramp.
      if (this.isFree(x, y, 11) && !this.banks?.list.some((f) => Math.abs(f.away(x, y)) < 38 && f.spans.some((s) => s.kind === 'ramp' && Math.abs(s.y - y) < 20))) break;
    }
    this.addSource(x, y, amount);
    const s = this.sources[this.sources.length - 1];
    s.giant = true;
    s.radius = 8;
    s.kind = 1;
    return s;
  }

  /** A direction with a clear walk from the edge of the map to the nest. */
  clearApproach(): number {
    const start = this.rng.range(0, TAU);
    for (let k = 0; k < 64; k++) {
      const a = start + (k / 64) * TAU;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      // Dry feet, if there is a way in that has them.
      if (this.banks && k < 60) {
        let wet = false;
        for (let d = 10; d < 100 && !wet; d += 2) wet = this.banks.blocks(cos * d, sin * d);
        if (wet) continue;
      }
      if (!this.rocks.some((r) => r.x * cos + r.y * sin > 0 && Math.abs(r.y * cos - r.x * sin) < r.r + 2)) return a;
    }
    return start;
  }

  /** Food delivered since the last call. */
  takeFood(): number {
    const f = this.foodIn;
    this.foodIn = 0;
    return f;
  }
  takeSoil(): number {
    const s = this.soilIn;
    this.soilIn = 0;
    return s;
  }

  /** Jobs are spread evenly by index, so an ant keeps its job until the split changes. */
  isDigger(i: number): boolean {
    return ((i + 1) * 0.6180339887) % 1 < this.traits.diggers;
  }
  isSoldier(i: number): boolean {
    const f = ((i + 1) * 0.6180339887) % 1;
    return f >= this.traits.diggers && f < this.traits.diggers + this.traits.soldiers;
  }
  /** Can be attacked. */
  exposed(i: number): boolean {
    return this.state[i] !== State.Inside && !this.wounded[i];
  }
  anyoneNear(x: number, y: number, range: number): boolean {
    for (let i = 0; i < this.count; i++) if (this.exposed(i) && Math.hypot(this.x[i] - x, this.y[i] - y) < range) return true;
    return false;
  }
  random(): number {
    return this.rng.next();
  }
  effect(kind: Effect['kind'], x: number, y: number, tx = x, ty = y): void {
    if (this.effects.length < 150) this.effects.push({ kind, x, y, tx, ty });
  }

  /** Where the rivals live. It depends only on the map, so a loaded game finds them again. */
  private neighbours?: { x: number; y: number };
  private rivalSpot(): { x: number; y: number } {
    let at: { x: number; y: number } = { x: WAR.distance, y: 0 };
    let room = -Infinity;
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * TAU + this.seed;
      const p = { x: Math.cos(a) * WAR.distance, y: Math.sin(a) * WAR.distance };
      // The way north is for the House.
      if (p.y < -WAR.distance * 0.35) continue;
      const gap = Math.min(20, ...this.rocks.map((r) => Math.hypot(r.x - p.x, r.y - p.y) - r.r));
      if (gap > room) [room, at] = [gap, p];
    }
    return at;
  }

  /** A rival nest appears. */
  startWar(): War {
    if (this.war) return this.war;
    const at = this.neighbours ?? this.rivalSpot();
    this.war = new War(this, at);
    this.reveal(at.x, at.y, 26);
    return this.war;
  }

  /** The rival nest starts working for us. */
  openBranch(): void {
    if (this.war && this.bases.length === 1) this.bases.push(this.war.at);
  }

  private nearestBase(x: number, y: number): number {
    let best = 0;
    this.bases.forEach((b, k) => {
      const c = this.bases[best];
      if (Math.hypot(b.x - x, b.y - y) < Math.hypot(c.x - x, c.y - y)) best = k;
    });
    return best;
  }

  setPopulation(n: number): void {
    const target = Math.max(1, Math.min(CFG.maxAnts, Math.round(n)));
    if (target < this.count) {
      for (const g of this.hauls) for (const i of g.members) this.state[i] = State.Search;
      this.hauls.length = 0;
    }
    const added = target - this.count;
    // New hires file out over a few seconds instead of appearing at once.
    const stagger = Math.min(8, added / 60);
    for (let i = this.count; i < target; i++) {
      this.x[i] = this.px[i] = 0;
      this.y[i] = this.py[i] = 0;
      this.state[i] = State.Inside;
      this.wait[i] = this.rng.range(0, stagger);
      this.remembers[i] = this.base[i] = this.wounded[i] = this.load[i] = 0;
      this.health[i] = 1;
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
    this.war?.index();
    for (let i = 0; i < this.count; i++) this.stepAnt(i, dt);
    this.stepHauls(dt);
    this.war?.step(dt);
    this.bugs?.step(dt);
    this.human?.step();
    this.traffic?.step(dt);
    this.city?.step(dt);
    this.banks?.step(dt, this.time);
    this.bury();
    if (this.survey && this.time > this.survey.until) {
      this.survey = undefined;
      this.surveys++;
    }
    if (this.strike && (this.strike.hp <= 0 || this.time > this.strikeUntil)) this.strike = undefined;
    if (this.tick % CFG.scentEvery === 0) this.fadeScent(dt * CFG.scentEvery);
  }

  private stepAnt(i: number, dt: number): void {
    if (this.state[i] === State.Haul) return;
    if (this.wait[i] > 0) {
      this.wait[i] -= dt;
      return;
    }
    if (this.state[i] === State.Inside) this.leaveNest(i);
    if (this.traits.alarm && this.human?.walking) {
      const out = this.human.escape(this.x[i], this.y[i]);
      if (out !== undefined) {
        const m = this.walk(this.x[i], this.y[i], this.heading[i], out, CFG.speed * this.traits.speed * 2.4 * dt, 14 * dt);
        this.x[i] = m.x;
        this.y[i] = m.y;
        this.heading[i] = m.h;
        return;
      }
    }
    if (this.state[i] === State.Patrol) {
      this.stepSoldier(i, dt);
      return;
    }
    if (this.state[i] === State.Survey || this.state[i] === State.Strike) {
      this.stepErrand(i, dt);
      return;
    }
    if (this.state[i] === State.Dump) {
      this.stepDigger(i, dt);
      return;
    }

    this.clock[i] += dt;
    const x = this.x[i];
    const y = this.y[i];
    const h = this.heading[i];
    const st = this.state[i];
    // Everything about going home is measured from this ant's own nest.
    const nest = this.bases[this.base[i]];
    const hx = x - nest.x;
    const hy = y - nest.y;

    this.wob[i] = this.wob[i] * 0.94 + (this.rng.next() - 0.5) * CFG.wobble;
    let want = h + this.wob[i] * CFG.searchWobble;
    let quarry: Bug | undefined;
    let stroll: { x: number; y: number } | undefined;
    let chase = 1;

    if (st === State.Search) {
      const src = this.smellFood(x, y);
      const across = !!src && !!this.banks?.apart(x, y, src.x, src.y);
      if (src && across) {
        // Smells it on the other side. Worth going round for.
        this.remembers[i] = 1;
        this.memX[i] = src.x;
        this.memY[i] = src.y;
      }
      if (src && !across) {
        if (this.traits.team && this.joinHaul(i, src)) return;
        const dx = src.x - x;
        const dy = src.y - y;
        const reach = src.radius * Math.sqrt(src.amount / src.initial) + 0.6;
        if (dx * dx + dy * dy < reach * reach) {
          // A giant's edge is for teams. Lone ants wait there for a place.
          if (src.giant) {
            this.wait[i] = 0.3;
            this.remembers[i] = 1;
            this.memX[i] = src.x;
            this.memY[i] = src.y;
            return;
          }
          this.pickUp(i, src);
          return;
        }
        want = Math.atan2(dy, dx) + this.wob[i] * 0.5;
      } else if ((this.region === 'street' || (this.city && !this.remembers[i])) && (quarry = this.bugs?.quarry(x, y, this.traits.swarm ? 34 : 20))) {
        this.remembers[i] = 0;
        want = Math.atan2(quarry.y - y, quarry.x - x) + this.wob[i] * 0.3;
        this.clock[i] = Math.min(this.clock[i], CFG.patience * 0.5);
        // In range: hold on. Otherwise: run.
        chase = Math.hypot(quarry.x - x, quarry.y - y) < quarry.type.radius + 0.6 ? 0.15 : this.traits.swarm ? 1.9 : 1.5;
      } else if (this.remembers[i]) {
        const dx = this.memX[i] - x;
        const dy = this.memY[i] - y;
        const post = dx * dx + dy * dy < 4 ? this.city?.at(this.memX[i], this.memY[i]) : undefined;
        if (post && post.state !== 'ours') {
          if (post.state === 'open') {
            // In through the front, like customers.
            this.memX[i] = post.dx;
            this.memY[i] = post.dy;
          } else {
            this.heading[i] = Math.atan2(post.y - y, post.x - x);
            this.wait[i] = 0.4 + this.rng.next() * 0.5;
          }
          return;
        }
        if (dx * dx + dy * dy < 4 || this.banks?.blocks(this.memX[i], this.memY[i])) {
          // The pile is gone. Search nearby instead.
          this.remembers[i] = 0;
          this.clock[i] = CFG.patience * 0.6;
        } else {
          want = this.followTrail(x, y, h, this.aim(x, y, this.memX[i], this.memY[i]), dx * dx + dy * dy < 80) + this.wob[i] * 0.4;
        }
      } else if (this.clock[i] > CFG.patience) {
        this.state[i] = State.EmptyHome;
      } else if ((stroll = this.banks?.wander(x, y, ((i + Math.floor(this.time / 15)) & 1) === 1))) {
        want = Math.atan2(stroll.y - y, stroll.x - x) + this.wob[i] * 0.3;
      } else if (!this.scout[i]) {
        const turn = this.senseTrail(x, y, h);
        if (this.onTrail) {
          want = h + turn + this.wob[i] * 0.3;
          // Trails lead away from home, so never follow one backwards.
          const away = Math.atan2(hy, hx);
          const d = angleDelta(h, away);
          if (Math.abs(d) > 1.9) want = h + Math.sign(d) * 1.2;
        }
      }
    } else {
      const d2 = hx * hx + hy * hy;
      if (d2 < CFG.nestRadius * CFG.nestRadius) {
        this.enterNest(i);
        return;
      }
      const by = this.banks?.route(x, y, nest.x, nest.y, this.time);
      want = this.followTrail(x, y, h, by ? Math.atan2(by.y - y, by.x - x) : Math.atan2(-hy, -hx) + this.lie(x, y, hx, hy), d2 < 30) + this.wob[i] * 0.4;
      if (st === State.CarryHome) {
        const fresh = Math.max(0.3, 1 - this.clock[i] / 60);
        // Mark the middle of the trail, not this ant's own lane, or the trail would creep sideways.
        this.mark(x + Math.sin(h) * CFG.laneOffset, y - Math.cos(h) * CFG.laneOffset, CFG.scentPerSecond * dt * fresh);
      }
    }

    // Turn back before the edge of the map.
    const p = this.place;
    if (x > p.east - 4 || x < p.west + 4 || y > p.south - 4 || y < p.north + 4) want = Math.atan2(-y, -x) + this.wob[i];
    if ((this.tick + i) % 30 === 0) {
      // Only scouts push into the unknown. Everyone else turns back at the edge of the map they have.
      if (st === State.Search && !this.scout[i] && !this.remembers[i] && !this.isKnown(x, y)) this.state[i] = State.EmptyHome;
      else this.reveal(x, y, CFG.antView);
    }

    // Nobody has to be told twice when the engines light.
    const pad = this.campus?.hot && Math.hypot(x - CITY.hall.x, y - CITY.hall.y) < TEST.reach;
    if (pad) want = Math.atan2(y - CITY.hall.y, x - CITY.hall.x) + this.wob[i] * 0.4;

    // Slide around rocks.
    const rockId = this.rockNear[this.cell(x, y)];
    const rock = rockId ? this.rocks[rockId - 1] : undefined;
    if (rock) {
      const toRock = Math.atan2(rock.y - y, rock.x - x);
      const off = angleDelta(toRock, want);
      if (Math.abs(off) < Math.PI / 2) want = toRock + (off >= 0 ? 1 : -1) * (Math.PI / 2 + 0.05);
    }

    if (this.banks) want = this.banks.shy(x, y, want);

    const maxTurn = CFG.turnRate * dt;
    const turn = Math.max(-maxTurn, Math.min(maxTurn, angleDelta(h, want)));
    const nh = h + turn;
    let v = CFG.speed * this.pace[i] * this.traits.speed * (st === State.CarryHome ? 0.85 : this.traits.tandem && this.remembers[i] ? CFG.taughtBonus : 1) * this.road(x, y) * (this.wounded[i] ? 0.5 : 1) * chase * (pad ? 2.6 : 1) * dt;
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
    const m = this.step2;
    m.x = Math.max(p.west + 1, Math.min(p.east - 1, nx));
    m.y = Math.max(p.north, Math.min(p.south - 1, ny));
    this.banks?.hold(x, y, m);
    this.x[i] = m.x;
    this.y[i] = m.y;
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
  private lie(x: number, y: number, hx: number, hy: number): number {
    const [a, b, c] = this.bendPhase;
    const calm = Math.min(1, Math.hypot(hx, hy) / 25);
    return CFG.bend * calm * Math.sin(x * 0.085 + a + 1.6 * Math.sin(y * 0.05 + b)) * Math.cos(y * 0.075 + c);
  }

  scentCell(x: number, y: number): number {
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
      if (s.giant && !this.traits.team) continue;
      const dx = s.x - x;
      const dy = s.y - y;
      const range = s.radius + 4 * this.traits.smell;
      if (dx * dx + dy * dy < range * range) return s;
    }
    return undefined;
  }

  private pickUp(i: number, src: Source): void {
    // Piles are counted in loads, so better jaws and stomachs make every pile go further.
    const share = Math.min(src.amount, 1);
    src.amount -= share;
    this.load[i] = share * this.traits.carry * this.traits.squad * this.traits.crowd;
    if (src.x * src.x + src.y * src.y > CFG.firstView ** 2) src.charted = true;
    this.state[i] = State.CarryHome;
    this.cargo[i] = src.kind;
    this.base[i] = this.nearestBase(src.x, src.y);
    this.remembers[i] = 1;
    this.memX[i] = src.x;
    this.memY[i] = src.y;
    if (this.traits.links) this.banks?.wish(src.x, src.y, this.bases[this.base[i]].x, this.bases[this.base[i]].y);
    this.clock[i] = 0;
    this.wait[i] = CFG.pickupTime * this.rng.range(0.6, 1.4);
    this.checkEmpty(src);
  }

  private checkEmpty(src: Source): void {
    if (src.amount > 1e-6) return;
    this.sources.splice(this.sources.indexOf(src), 1);
    this.sourceVersion++;
  }

  private road(x: number, y: number): number {
    return (this.traits.trunk ? 1 + CFG.roadBonus * this.wear[this.scentCell(x, y)] : 1) * (this.earth?.going(x, y) ?? 1);
  }

  // -------------------------------------------------------------- digging

  /** Diggers walk a pellet of soil to the rim of the mound, drop it, and go back in. */
  private stepDigger(i: number, dt: number): void {
    const x = this.x[i];
    const y = this.y[i];
    const out = this.load[i] > 0;
    const d = Math.hypot(x, y);
    if (out && d > this.traits.moundRadius + 2.5 * this.pace[i]) {
      this.soilIn += this.load[i];
      this.load[i] = 0;
      this.wait[i] = 0.25;
      return;
    }
    if (!out && d < CFG.nestRadius) {
      this.enterNest(i);
      return;
    }
    this.wob[i] = this.wob[i] * 0.94 + (this.rng.next() - 0.5) * CFG.wobble;
    const want = (out ? Math.atan2(y, x) : Math.atan2(-y, -x)) + this.wob[i] * 0.6;
    const maxTurn = CFG.turnRate * dt;
    const h = this.heading[i] + Math.max(-maxTurn, Math.min(maxTurn, angleDelta(this.heading[i], want)));
    const v = CFG.speed * 0.8 * this.traits.speed * this.pace[i] * dt;
    this.heading[i] = h;
    this.x[i] = x + Math.cos(h) * v;
    this.y[i] = y + Math.sin(h) * v;
  }

  // ------------------------------------------------------------- fighting

  private readonly step2 = { x: 0, y: 0, h: 0 };
  /** One pace for anything that is not on a trail: turns, goes around rocks, stays on the map. */
  walk(x: number, y: number, h: number, want: number, pace: number, maxTurn: number, flies = false): { x: number; y: number; h: number } {
    const id = this.rockNear[this.cell(x, y)];
    const rock = id ? this.rocks[id - 1] : undefined;
    if (rock) {
      const to = Math.atan2(rock.y - y, rock.x - x);
      const off = angleDelta(to, want);
      if (Math.abs(off) < Math.PI / 2) want = to + (off >= 0 ? 1 : -1) * (Math.PI / 2 + 0.05);
    }
    const [fx, fy] = [x, y];
    if (this.banks && !flies) want = this.banks.shy(x, y, want);
    h += Math.max(-maxTurn, Math.min(maxTurn, angleDelta(h, want)));
    x += Math.cos(h) * pace;
    y += Math.sin(h) * pace;
    if (rock) {
      const d = Math.hypot(x - rock.x, y - rock.y) || 1;
      const min = rock.r + 0.5;
      if (d < min) {
        x = rock.x + ((x - rock.x) / d) * min;
        y = rock.y + ((y - rock.y) / d) * min;
      }
    }
    const p = this.place;
    const m = this.step2;
    m.x = Math.max(p.west + 1, Math.min(p.east - 1, x));
    m.y = Math.max(p.north, Math.min(p.south - 1, y));
    m.h = h;
    if (!flies) this.banks?.hold(fx, fy, m);
    return m;
  }

  /** Soldiers circle the nest, run at raiders, and march on the rival when ordered. */
  private stepSoldier(i: number, dt: number): void {
    const { traits, war } = this;
    const x = this.x[i];
    const y = this.y[i];
    const d = Math.hypot(x, y);
    // Badly hurt, or given another job: go in.
    if (this.health[i] < 0.3 || !this.isSoldier(i)) {
      this.state[i] = State.EmptyHome;
      this.base[i] = this.nearestBase(x, y);
      return;
    }
    this.clock[i] += dt;
    this.wob[i] = this.wob[i] * 0.94 + (this.rng.next() - 0.5) * CFG.wobble;
    let pace = CFG.speed * 1.1 * traits.speed * (this.earth?.going(x, y) ?? 1);
    let want = this.heading[i] + this.wob[i] * 0.5;
    const foe = war ? war.nearestFoe(x, y, WAR.sight) : -1;
    // On a march, soldiers stand in rings around the entrance and let the enemy come out to them.
    const atGate = !!war && war.march && Math.hypot(war.at.x - x, war.at.y - y) < 4 + (i % 12) * 0.7;
    const siege = this.city?.siege(x, y);
    // Whoever the player pointed at, then anybody close by, then whoever is leaning on something of ours.
    const near = foe >= 0 ? undefined : this.bugs && ((war && war.alarm >= 0 ? undefined : this.strike) ?? this.bugs.near(x, y, WAR.sight, !!siege));
    const bug = near ?? (foe < 0 && siege ? this.bugs?.besieger(siege.id, x, y) : undefined);
    if (war && foe >= 0) {
      const dx = war.x[foe] - x;
      const dy = war.y[foe] - y;
      const far = Math.hypot(dx, dy);
      want = Math.atan2(dy, dx);
      const bite = WAR.soldierBite * traits.power;
      if (atGate) {
        pace *= 0.1;
        war.hitNest(bite * 0.5 * dt);
      }
      if (far < WAR.reach) {
        pace *= 0.1;
        war.hurt(foe, bite * dt);
        if (traits.snap && this.clock[i] > WAR.snapEvery) {
          this.clock[i] = 0;
          war.hurt(foe, WAR.snapBite * traits.power);
          war.fling(foe, x, y, 4);
          this.effect('snap', x, y, war.x[foe], war.y[foe]);
        }
      } else if (traits.acid && far < WAR.acidReach) {
        pace *= 0.75;
        war.hurt(foe, bite * dt);
        if (this.rng.next() < 0.06) this.effect('acid', x, y, war.x[foe], war.y[foe]);
      }
    } else if (bug) {
      const far = Math.hypot(bug.x - x, bug.y - y) - bug.type.radius;
      want = this.hunt(i, bug) + this.wob[i] * (far < 3 ? 0.15 : 0.4);
      if (far > WAR.sight) pace *= 1.4;
      if (this.atPost) pace *= 0.1;
      if (traits.acid && far > 1 && far < 4 && this.rng.next() < 0.04) this.effect('acid', x, y, bug.x, bug.y);
      if (traits.snap && far < 1.2 && this.clock[i] > WAR.snapEvery) {
        this.clock[i] = 0;
        this.effect('snap', x, y, bug.x, bug.y);
      }
    } else if (war && war.march && !war.taken) {
      const dx = war.at.x - x;
      const dy = war.at.y - y;
      want = this.aim(x, y, war.at.x, war.at.y) + this.wob[i] * 0.8;
      if (atGate) {
        want = Math.atan2(dy, dx);
        pace *= 0.02;
        war.hitNest(WAR.soldierBite * traits.power * dt);
      }
    } else if (siege) {
      // One of our addresses is being taken back.
      want = Math.atan2(siege.y - y, siege.x - x) + this.wob[i] * 0.5;
      pace *= 1.4;
    } else if (war && war.alarm >= 0) {
      want = this.aim(x, y, war.x[war.alarm], war.y[war.alarm]) + this.wob[i] * 0.5;
    } else {
      pace *= 0.5;
      this.health[i] = Math.min(1, this.health[i] + dt * 0.03);
      const beat = traits.moundRadius + 9 + (i % 9) * 1.4;
      // Walk around the nest, half each way.
      const around = Math.atan2(y, x) + (i & 1 ? 1 : -1) * (Math.PI / 2);
      want = around + Math.max(-1.2, Math.min(1.2, (d - beat) * 0.15)) * (i & 1 ? 1 : -1) + this.wob[i] * 0.4;
    }
    this.spread(i, this.walk(x, y, this.heading[i], want, pace * this.pace[i] * dt, CFG.turnRate * dt));
  }

  hurtAnt(i: number, damage: number): void {
    if (this.traits.armour) damage /= 1.5;
    if (this.health[i] <= 0) return;
    const soldier = this.isSoldier(i);
    this.health[i] -= damage / this.traits.size / (soldier ? WAR.soldierHealth * this.traits.power : WAR.workerHealth);
    if (this.health[i] > 0) return;
    // War never finishes a colony off.
    const spared = this.count - this.dead.size <= 10;
    if (spared || (this.traits.medics && this.rng.next() < WAR.rescue)) {
      this.health[i] = 0.05;
      if (this.state[i] === State.Haul) return;
      this.wounded[i] = 1;
      this.state[i] = State.EmptyHome;
      this.base[i] = this.nearestBase(this.x[i], this.y[i]);
      this.effect('saved', this.x[i], this.y[i]);
      return;
    }
    this.dead.add(i);
    // As in the real species, only the small workers burst.
    if (this.traits.bomb && !soldier) {
      this.effect('goo', this.x[i], this.y[i]);
      this.war?.blast(this.x[i], this.y[i]);
      this.bugs?.blast(this.x[i], this.y[i]);
    } else this.effect('dead', this.x[i], this.y[i]);
  }

  /** Removes the dead, filling each gap with the last ant. */
  private bury(): void {
    if (!this.dead.size) return;
    this.lost += this.dead.size;
    for (const i of [...this.dead].sort((a, b) => b - a)) {
      const last = --this.count;
      for (const g of this.hauls) {
        g.members = g.members.filter((m) => m !== i).map((m) => (m === last ? i : m));
      }
      for (const a of [
        this.x, this.y, this.px, this.py, this.heading, this.state, this.cargo, this.remembers, this.memX, this.memY, this.scout,
        this.wob, this.pace, this.wait, this.clock, this.tripStart, this.load, this.base, this.health, this.wounded,
      ]) a[i] = a[last];
    }
    this.dead.clear();
  }

  // ----------------------------------------------------------- team hauls

  /** Helps with a chunk being lifted nearby, or starts lifting one. */
  private joinHaul(i: number, src: Source): boolean {
    const dx = src.x - this.x[i];
    const dy = src.y - this.y[i];
    if (dx * dx + dy * dy > (src.radius + 2.5) ** 2) return false;
    let g = this.hauls.find((k) => !k.moving && k.members.length < CFG.teamSize && Math.hypot(k.x - src.x, k.y - src.y) < src.radius + 3);
    if (!g) {
      // Loads for a pile. A giant is counted in food.
      let taken = CFG.teamSize * CFG.teamBonus * (src.giant ? this.traits.carry : 1);
      if (src.giant) taken = Math.min(taken, src.amount);
      if (this.hauls.length >= 48 || (src.giant ? src.amount <= 0 : src.amount < taken * 2 || this.rng.next() > 0.12)) return false;
      src.amount -= taken;
      const load = src.giant ? taken : taken * this.traits.carry * this.traits.squad * this.traits.crowd;
      const to = this.bases[this.nearestBase(src.x, src.y)];
      const a = Math.atan2(to.y - src.y, to.x - src.x) + this.rng.range(-0.9, 0.9);
      const r = src.radius + 1.8;
      const x = src.x + Math.cos(a) * r;
      const y = src.y + Math.sin(a) * r;
      g = { x, y, px: x, py: y, h: a, kind: src.kind, load, base: this.nearestBase(src.x, src.y), members: [], wait: CFG.teamWait, moving: false };
      this.hauls.push(g);
      this.checkEmpty(src);
    }
    g.members.push(i);
    this.state[i] = State.Haul;
    this.remembers[i] = 1;
    this.memX[i] = src.x;
    this.memY[i] = src.y;
    return true;
  }

  private stepHauls(dt: number): void {
    for (let n = this.hauls.length - 1; n >= 0; n--) {
      const g = this.hauls[n];
      g.px = g.x;
      g.py = g.y;
      if (!g.members.length) {
        // Everybody carrying it is gone. Food stays where it fell. People do not.
        this.hauls.splice(n, 1);
        if (g.who) this.bugs?.bail(g.x, g.y, g.who);
        // Piles are counted in loads. In the City, whoever was dropped walks off.
        else if (!this.city) this.addSource(g.x, g.y, g.load / this.traits.carry, g.kind);
        continue;
      }
      if (!g.moving) {
        g.wait -= dt;
        g.moving = g.members.length === CFG.teamSize || g.wait <= 0;
      } else {
        const nest = this.bases[g.base];
        const hx = g.x - nest.x;
        const hy = g.y - nest.y;
        const d2 = hx * hx + hy * hy;
        if (d2 < 9) {
          this.arrive(g.load, g.base);
          for (const i of g.members) {
            this.base[i] = g.base;
            this.state[i] = State.Haul;
            this.enterNest(i);
          }
          this.hauls.splice(n, 1);
          continue;
        }
        const [fx, fy] = [g.x, g.y];
        let want = this.followTrail(g.x, g.y, g.h, this.banks?.apart(g.x, g.y, nest.x, nest.y) ? this.aim(g.x, g.y, nest.x, nest.y) : Math.atan2(-hy, -hx) + this.lie(g.x, g.y, hx, hy), d2 < 60);
        const rockId = this.rockNear[this.cell(g.x, g.y)];
        const rock = rockId ? this.rocks[rockId - 1] : undefined;
        if (rock) {
          const to = Math.atan2(rock.y - g.y, rock.x - g.x);
          const off = angleDelta(to, want);
          if (Math.abs(off) < Math.PI / 2) want = to + (off >= 0 ? 1 : -1) * (Math.PI / 2 + 0.1);
        }
        g.h += Math.max(-3 * dt, Math.min(3 * dt, angleDelta(g.h, want)));
        const muscle = 0.5 + (0.5 * g.members.length) / CFG.teamSize;
        const v = CFG.speed * CFG.teamSpeed * muscle * this.traits.speed * this.road(g.x, g.y) * dt;
        g.x += Math.cos(g.h) * v;
        g.y += Math.sin(g.h) * v;
        if (rock) {
          const dx = g.x - rock.x;
          const dy = g.y - rock.y;
          const d = Math.hypot(dx, dy) || 1;
          const min = rock.r + 2.2;
          if (d < min) {
            g.x = rock.x + (dx / d) * min;
            g.y = rock.y + (dy / d) * min;
          }
        }
        this.banks?.hold(fx, fy, g);
        this.mark(g.x, g.y, CFG.scentPerSecond * 2 * dt);
      }
      // Members hold on around the chunk, walking up to their place first.
      g.members.forEach((i, k) => {
        const a = g.h + ((k + 0.5) / CFG.teamSize) * TAU;
        let tx = g.x + Math.cos(a) * 1.35;
        let ty = g.y + Math.sin(a) * 1.35;
        // Nobody holds on from the water: close in on a narrow crossing.
        if (this.banks?.blocks(tx, ty)) [tx, ty] = [g.x + Math.cos(a) * 1.35, g.y + Math.sin(a) * 0.5];
        const dx = tx - this.x[i];
        const dy = ty - this.y[i];
        const d = Math.hypot(dx, dy);
        const v = Math.min(d, CFG.speed * 1.3 * this.traits.speed * (1 + CFG.roadBonus) * dt);
        if (d > 1e-4) {
          this.x[i] += (dx / d) * v;
          this.y[i] += (dy / d) * v;
        }
        const face = g.moving ? g.h : a + Math.PI;
        this.heading[i] += angleDelta(this.heading[i], face) * Math.min(1, dt * 8);
      });
    }
  }

  private arrive(amount: number, base: number): void {
    if (base) this.branchDelivered += amount;
    if (base === 2) this.depotDelivered += amount;
    this.foodIn += amount * this.traits.value;
    this.delivered += amount;
    this.buckets[this.bucketSecond] += amount;
  }

  private enterNest(i: number): void {
    if (this.state[i] === State.CarryHome) {
      this.arrive(this.load[i], this.base[i]);
      this.load[i] = 0;
      if (this.traits.tandem) this.offerTip(i);
      const trip = this.time - this.tripStart[i];
      this.avgTrip = this.avgTrip ? this.avgTrip + (trip - this.avgTrip) * 0.02 : trip;
    }
    this.state[i] = State.Inside;
    const hurt = 1 - this.health[i];
    this.health[i] = 1;
    this.wounded[i] = 0;
    this.wait[i] = hurt > 0.3 ? 6 : this.isDigger(i) ? CFG.digSeconds * this.rng.range(0.7, 1.3) : this.rng.range(CFG.restMin, CFG.restMax);
  }

  /** A returning forager offers to lead others, if its pile will still be there when they arrive. */
  private offerTip(i: number): void {
    const x = this.memX[i];
    const y = this.memY[i];
    const src = this.sources.find((s) => s.x === x && s.y === y);
    if (src && src.amount > (src.giant ? this.traits.carry : 1) * 12) this.tip = { x, y, until: this.time + 4, seats: 2 };
  }

  /** Marks piles near a point on the company map. */
  private chart(x: number, y: number, range: number): void {
    for (const s of this.sources) if (!s.charted && Math.hypot(s.x - x, s.y - y) < range + s.radius) s.charted = true;
  }

  /** A marked pile to walk to, usually one of the closer ones. */
  private lead(from: { x: number; y: number }): Source | undefined {
    let best: Source | undefined;
    let bestD = Infinity;
    for (const s of this.sources) {
      if (!s.charted || s.giant) continue;
      const d = Math.hypot(s.x - from.x, s.y - from.y) * (0.5 + this.rng.next());
      if (d < bestD) [best, bestD] = [s, d];
    }
    return best;
  }

  private leaveNest(i: number): void {
    this.state[i] = State.Search;
    this.clock[i] = 0;
    this.tripStart[i] = this.time;
    this.scout[i] = this.rng.next() < CFG.scoutChance ? 1 : 0;
    let h = this.rng.range(0, TAU);
    const nest = this.bases[this.base[i]];
    if (this.isSoldier(i)) {
      this.state[i] = State.Patrol;
      this.remembers[i] = 0;
    } else if (this.isDigger(i) && this.base[i]) {
      // Digging happens at head office.
      this.base[i] = 0;
      this.remembers[i] = 0;
      this.state[i] = State.EmptyHome;
      h = Math.atan2(-nest.y, -nest.x);
    } else if (this.isDigger(i)) {
      this.state[i] = State.Dump;
      this.remembers[i] = 0;
      this.load[i] = this.traits.dig * this.traits.crowd;
    } else if (this.city) {
      // Four squads in five go where they are told. The rest look around for whoever is out on the pavement.
      const to = this.rng.next() < 0.8 ? this.city.orders(nest) : undefined;
      this.remembers[i] = to ? 1 : 0;
      if (to) [this.memX[i], this.memY[i]] = [to.x, to.y];
    } else if (this.region === 'street') {
      // Head for where somebody was last seen, a little ahead of them if they are walking.
      const b = this.bugs?.lead(nest);
      this.remembers[i] = b && this.rng.next() < 0.8 ? 1 : 0;
      if (b) {
        this.memX[i] = b.x + Math.cos(b.h) * 12 + this.rng.range(-9, 9);
        this.memY[i] = b.y + Math.sin(b.h) * 12 + this.rng.range(-9, 9);
      }
    } else if (!this.remembers[i] && this.tip.seats > 0 && this.time < this.tip.until) {
      this.tip.seats--;
      this.remembers[i] = 1;
      this.memX[i] = this.tip.x;
      this.memY[i] = this.tip.y;
    } else if (!this.remembers[i] && !this.scout[i] && this.rng.next() < CFG.leadChance) {
      const s = this.lead(nest);
      if (s) {
        this.remembers[i] = 1;
        this.memX[i] = s.x;
        this.memY[i] = s.y;
      }
    }
    if (this.state[i] !== State.Search) {
      // Any direction will do.
    } else if (this.remembers[i]) h = Math.atan2(this.memY[i] - nest.y, this.memX[i] - nest.x);
    else if (!this.scout[i]) h = this.chooseTrail(h, nest.x, nest.y);
    this.heading[i] = h;
    this.x[i] = this.px[i] = nest.x + Math.cos(h) * CFG.nestRadius * 1.05;
    this.y[i] = this.py[i] = nest.y + Math.sin(h) * CFG.nestRadius * 1.05;
  }

  /** Stronger trails out of the nest attract proportionally more ants. */
  private chooseTrail(fallback: number, x: number, y: number): number {
    const spokes = 64;
    let total = 0;
    for (let k = 0; k < spokes; k++) total += this.spokeScent(k, spokes, x, y);
    if (total < 0.15) return fallback;
    let pick = this.rng.next() * total;
    for (let k = 0; k < spokes; k++) {
      pick -= this.spokeScent(k, spokes, x, y);
      if (pick <= 0) return (k / spokes) * TAU;
    }
    return fallback;
  }

  private spokeScent(k: number, spokes: number, x: number, y: number): number {
    const a = (k / spokes) * TAU;
    return this.scent[this.scentCell(x + Math.cos(a) * 6, y + Math.sin(a) * 6)];
  }

  /** Lays scent and wakes the tile it lands on. */
  private mark(x: number, y: number, amount: number): void {
    const c = this.scentCell(x, y);
    this.scent[c] = Math.min(1, this.scent[c] + amount);
    const n = this.scentSize;
    this.awake[Math.floor(Math.floor(c / n) / TILE) * this.tiles + Math.floor((c % n) / TILE)] = 2;
  }

  /** Fades and spreads scent, and wears the ground under it. Tiles with nothing in them are skipped. */
  private fadeScent(dt: number): void {
    const n = this.scentSize;
    const T = this.tiles;
    const keep = Math.pow(0.5, (dt * this.traits.washout) / CFG.scentHalfLife);
    const spread = CFG.scentSpread;
    const own = keep * (1 - spread);
    const share = (keep * spread) / 4;
    const wearKeep = Math.pow(0.5, dt / 60);
    const wearGain = dt * 0.25;
    const a = this.scent;
    const b = this.scentBack;
    const wear = this.wear;
    const was = this.awake.slice();
    for (let ty = 0; ty < T; ty++)
      for (let tx = 0; tx < T; tx++) {
        const t = ty * T + tx;
        // Scent can spread in from the tile next door.
        if (!(was[t] || (tx > 0 && was[t - 1]) || (tx < T - 1 && was[t + 1]) || (ty > 0 && was[t - T]) || (ty < T - 1 && was[t + T]))) continue;
        let any = false;
        const x0 = Math.max(1, tx * TILE);
        const x1 = Math.min(n - 1, (tx + 1) * TILE);
        const y1 = Math.min(n - 1, (ty + 1) * TILE);
        for (let y = Math.max(1, ty * TILE); y < y1; y++)
          for (let c = y * n + x0, end = y * n + x1; c < end; c++) {
            const v = a[c] * own + (a[c - 1] + a[c + 1] + a[c - n] + a[c + n]) * share;
            const s = v < 0.002 ? 0 : v;
            const w = wear[c] * wearKeep + s * wearGain;
            b[c] = s;
            wear[c] = w > 1 ? 1 : w < 0.002 ? 0 : w;
            if (s > 0 || wear[c] > 0) any = true;
          }
        // Stay awake one extra pass after emptying, so both buffers end up clear.
        this.awake[t] = any ? 2 : Math.max(0, was[t] - 1);
      }
    this.scent = b;
    this.scentBack = a;
  }
}
