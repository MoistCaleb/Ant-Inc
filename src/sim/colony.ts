import { packBits, unpackBits } from './pack';
import {
  ASSEMBLY, DRILL, GARDEN, FREIGHT, HONEY, NECK, SCAFFOLD, SIZE, CARRY, DIG, LAY, POWER, RANKS, SMELL, SPEED, TRAITS, VALUE, type RankId, type TraitId, AMBUSH, LADDER_UP, PERKS, REIGN, REMEDY, SCENT, SHARED, TONIC, type PerkId,
} from './abilities';
import type { Bugs } from './bugs';
import { MANAGERS, PERK, SUITED, UNSUITED, WANTS, type Craft } from './managers';
import { CFG, type RegionId, REGIONS, MOON } from './config';
import type { Address } from './city';
import { BIGGER, buyer, FIRST_BID, FIRST_DAY, HAGGLE, HAGGLES, HEADS, NEXT_BID, PRYING, terms } from './bids';
import { blocked, LOAD, loads, suppliers, type Routes } from './supply';
import { LESSON, LESSONS, REWARD, TROUBLE_AGAIN, TROUBLE_COST, TROUBLE_FIRST, TROUBLE_FROM, TROUBLE_REST, TROUBLE_SUITED, TROUBLE_UNSUITED, TROUBLES } from './trouble';
import { ADDED_IN_3, ADDED_IN_4, BEATS, BISCUIT_CHUNKS, beatIndex, introducedBy, type Beat, type Door, type Weather } from './story';
import { Extras, GOLD } from './extras';
import { WAR, type War } from './war';
import { World, type Source, type Crew } from './world';

export const EGG_COST = 3;
/** Bigger diggers and bigger squads shift more soil. */
const DEEP: Record<RegionId, number> = { yard: 1, kitchen: 1, pantry: 1.5, street: 2, city: 3, country: 4, earth: 5, campus: 6, moon: 7, space: 8 };
/** What a squad brings home, in single ants' loads. */
const HAUL = { city: 60, country: 400, earth: 4000, campus: 40000, moon: 200000, space: 1000000 };
/** What it costs to move head office into each place. */
export const MOVE_COST = { kitchen: 300000, pantry: 900000, street: 5000000, city: 55000000, country: 500000000, earth: 8000000000, campus: 100000000000, moon: 2000000000000, space: 20000000000000 };
const DOORS = { move: 'kitchen', enter: 'pantry', outside: 'street', commute: 'city', nationwide: 'country', worldwide: 'earth', upright: 'campus', launch: 'moon', depart: 'space' } as const satisfies Record<Door, RegionId>;
export const isDoor = (offer: Beat['offer']): offer is Door => typeof offer === 'string' && offer !== 'digging';
/** Who runs each place, and when they turn up. */
const BOSS: Record<RegionId, string> = { yard: 'landlord', kitchen: 'automation', pantry: 'chairman', street: 'agency', city: 'mayor', country: 'president', earth: 'summit', campus: 'chute', moon: 'cheese', space: 'anteater' };
/** Share of the old income that a place still sends after head office has left it. */
const DIVIDEND = 0.3;
export const HATCH_SECONDS = 14;
export const OFFLINE_CAP = 24 * 3600;
export const OFFLINE_SHARE = 0.5;
/** Time away pays at the full share to begin with, and less and less the longer it goes on. This sets how soon. */
export const TAPER = 600;
/** Seconds of income that so many seconds away are worth, before the share. */
export const tapered = (s: number) => TAPER * Math.log(1 + s / TAPER);
/** Staff who have had the place to themselves come back rested: this much more income, for a sixteenth of the time away, up to a limit. */
export const RESTED = 0.5;
export const RESTED_CAP = 1800;
export const NAP = 1800;
const CRUMB_CHARGES = 3;
const CRUMB_REFILL = 15;
const SAVE_VERSION = 4;
/** Quiet time between story beats. */
const BREATHER = 12;
const VISITOR_START = 100;
const VISITOR_SPEED = 9;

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
  /** Income smoothed over minutes, and seconds left of being rested. */
  steady?: number;
  rested?: number;
  played: number;
  chapter: number;
  offered: boolean;
  biscuit: number;
  soldiers: number;
  /** Where head office is, what the yard sends each second, and what had been earned before the move. */
  region: RegionId;
  dividend: number;
  before: number;
  /** Visits from the Human or the paw. On the Street, cars stopped. */
  walks: number;
  known: string;
  /** What is left of the food on the map. */
  larder: { piles: number[]; bodies: number[][] };
  /** One number per address in the City, and response teams seen off. */
  city?: number[];
  repelled?: number;
  /** In the country: how well liked we are, and whether we knock or push. */
  approval?: number;
  campaign?: boolean;
  /** In the office: how much of the rocket is built, and how much of the staff is on it. */
  rocket?: number;
  duty?: number;
  /** On the Moon: rail laid, capsules received, and what the next one brings. */
  rail?: number;
  received?: number;
  manifest?: number;
  /** Among the planets: what each world is for, and comets caught. */
  uses?: number[];
  comets?: number;
  /** Trails, worn paths, and where every ant was and what it was doing. */
  /** How many ants each one on the map stands for. */
  crowd?: number;
  crew: Crew;
  /** Side jobs done, and golden ants caught. */
  stars?: number;
  caught?: number;
  /** Places we have left, as we left them. */
  divisions?: Partial<Record<RegionId, Partial<Place>>>;
  /** Who runs each of them, by the beat that brought them in. */
  managers?: Partial<Record<RegionId, string>>;
  /** Where each place sends what it makes, if not to head office. */
  routes?: Routes;
  /** How many companies we have bought, and the offer on the table or the seconds until there is one. */
  bought?: number;
  bid?: Bid;
  nextBid?: number;
  /** What is going wrong, and how much of it is left; how many we have sorted out in person; seconds until the next. */
  trouble?: Bother;
  sorted?: number;
  calm?: number;
  /** While visiting one of them: head office, and what it earns by itself. */
  front?: Partial<Place> & { region: RegionId; rate: number };
  bugs: { kills: number; eaten: number; evicted: boolean; depot: number; surveys: number };
  war: { health: number; kills: number; raids: number; lost: number; branch: number };
}

/** An offer: what it costs to turn it round, and how many troubles had been sorted out when it came. */
export interface Bid {
  price: number;
  sorted: number;
}
/** Trouble at one place: the share of it left, and how far its manager has got with it. */
export interface Bother {
  at: RegionId;
  left: number;
  work: number;
}

/** Every place there is, in the order the company got to them. */
export const LADDER: RegionId[] = ['yard', 'kitchen', 'pantry', 'street', 'city', 'country', 'earth', 'campus', 'moon', 'space'];
/** The part of a save that belongs to one place. Everything else belongs to the company. */
export type Place = Pick<Save, 'walks' | 'known' | 'city' | 'repelled' | 'approval' | 'campaign' | 'rocket' | 'duty' | 'rail' | 'received' | 'manifest' | 'uses' | 'comets' | 'bugs' | 'war'> & { larder?: Save['larder']; crew?: Crew };
/** A place nobody wrote down when we left it. We must have finished with it, or we would not have left. */
const FINISHED: Partial<Place> = {
  city: Array(80).fill(3), rocket: 1, rail: MOON.rails, bugs: { kills: 0, eaten: 0, evicted: true, depot: 0, surveys: 0 }, war: { health: 0, kills: 0, raids: 0, lost: 0, branch: 0 },
};

/** A number out of a save, kept within reason. */
const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : or);

/** Someone walking up to the nest. */
export interface Visitor {
  beat: Beat;
  angle: number;
  /** Distance left to walk, now and a step ago. */
  far: number;
  was: number;
}

/** The business: food, soil, eggs, housing and abilities, on top of the swarm. */
export class Colony {
  world: World;
  food = 5;
  soil = 0;
  /** All food ever delivered. */
  earned = 0;
  housing = 0;
  /** How many ants each one on the map stands for, once the nest holds more than can be shown. */
  crowd = 1;
  laying = true;
  /** Treats for whoever is watching. */
  readonly extras: Extras;
  /** Seconds until each egg hatches, oldest first. */
  eggs: number[] = [];
  readonly ranks: Record<RankId, number> = { jaws: 0, stride: 0, queen: 0, dig: 0, antennae: 0, soldier: 0, size: 0, neck: 0, scaffold: 0, honeydew: 0, freight: 0, assembly: 0, drill: 0, garden: 0, ladder: 0, shared: 0, scent: 0, ambush: 0, remedies: 0, reign: 0 };
  readonly traits = new Set<TraitId>();
  crumbs = CRUMB_CHARGES;
  private crumbClock = 0;
  private layClock = 0;
  foodRate = 0;
  soilRate = 0;
  /** Income over the last few minutes. What time away pays by, so that one lucky catch before bed does not decide it. */
  steady = 0;
  /** Seconds left of everybody being well rested. */
  rested = 0;
  played = 0;

  /** Index of the current story beat. */
  chapter = 0;
  /** True once the current beat's memo has arrived. Before that, its goal is still open. */
  offered = false;
  visitor?: Visitor;
  /** Called when a memo arrives. */
  onMemo?: (beat: Beat) => void;
  /** Rivals driven off, raids survived and so on carry over between sessions. */
  get war(): War | undefined {
    return this.world.war;
  }
  private quiet = 0;
  biscuit?: Source;
  private biscuitFull = 1;
  private biscuitGone = false;

  /** Food the yard sends every second, once head office has left it. */
  dividend = 0;
  /** Earned before the move. */
  private before = 0;
  /** Places we have left, as we left them. */
  readonly divisions: Partial<Record<RegionId, Partial<Place>>> = {};
  /** Who runs each of them, by the beat that brought them in. */
  readonly managers: Partial<Record<RegionId, string>> = {};
  /** Head office, standing by, while we visit somewhere else. */
  private front?: World;
  /** Where each place sends what it makes, if not to head office. */
  readonly routes: Routes = {};
  /** What the supply lines add to what the divisions pay. */
  get supply(): number {
    return this.supplyWith(this.trouble?.at);
  }
  /** Two places have nothing to arrange between them. */
  get trading(): boolean {
    return this.chart.length > 2;
  }
  /** The same, with one place shut. */
  supplyWith(shut?: RegionId): number {
    return this.trading ? loads(this.chart, this.office, this.routes, this.office, shut) * LOAD * SHARED(this.ranks.shared) : 0;
  }
  suppliersOf(at: RegionId): RegionId[] {
    return suppliers(this.chart, this.office, this.routes, at);
  }
  /** Why goods cannot go somewhere, if they cannot. */
  barred(from: RegionId, to: RegionId): 'full' | 'circle' | undefined {
    return blocked(this.chart, this.office, this.routes, from, to);
  }
  /** Gives a place somewhere to send what it makes. */
  send(from: RegionId, to: RegionId): boolean {
    const { chart, office } = this;
    if (from === office || from === to || !chart.includes(from) || !chart.includes(to) || this.barred(from, to)) return false;
    this.shift(() => {
      if (to === office) delete this.routes[from];
      else this.routes[from] = to;
    });
    return true;
  }
  /** Companies one size bigger than us that are now ours. */
  bought = 0;
  /** An offer for us, which can be turned round. */
  bid?: Bid;
  private nextBid = FIRST_BID;
  /** Called when somebody makes an offer. */
  onBid?: () => void;
  /** Called when the last company we bought has something to teach us. */
  onPerk?: () => void;
  /** How many times bigger all income is for what we have bought. */
  get grown(): number {
    return BIGGER ** this.bought * REIGN(this.ranks.reign);
  }
  /** How many of us one ant on screen stands for. Going back to an old place, we see it as it was. */
  get each(): number {
    return (this.world.city?.squad ?? 1) * (this.world.space ? HEADS ** this.bought : 1);
  }
  /** Places the goods from one place go through before they get to head office. */
  stops(from: RegionId): number {
    let n = 0;
    for (let k = this.routes[from]; k && k !== this.office; k = this.routes[k]) n++;
    return n;
  }
  /** What came with the last company we bought, if nobody has taken it up. */
  get perk(): PerkId | undefined {
    const id = PERKS[this.bought - 1];
    return id && !this.ranks[id] ? id : undefined;
  }
  /** What she wants for her company. Less, the more trouble she has watched us deal with. */
  get asking(): number {
    return this.bid ? this.bid.price * (1 - HAGGLE * Math.min(HAGGLES, this.sorted - this.bid.sorted)) * SCENT(this.ranks.scent) : 0;
  }
  /** Sends everything straight to head office, to start again. */
  straighten(): void {
    this.shift(() => {
      for (const k of LADDER) delete this.routes[k];
    });
  }
  /** What it takes to buy whoever wants to buy us. */
  get terms(): { kind: 'people' | 'supply' | 'route' | 'sorted' | 'price'; have: number; need: number }[] {
    const { bid } = this;
    if (!bid) return [];
    const t = terms(this.bought);
    const { route } = buyer(this.bought);
    return [
      { kind: 'people', have: this.chart.filter((k) => this.managers[k] && MANAGERS[this.managers[k]!] === WANTS[k]).length, need: t.people },
      // Trouble is not held against the plan.
      { kind: 'supply', have: this.supplyWith(), need: t.supply * SHARED(this.ranks.shared) },
      ...(route ? [{ kind: 'route' as const, have: this.stops(route.from), need: route.stops }] : []),
      { kind: 'sorted', have: this.sorted - bid.sorted, need: t.sorted },
      { kind: 'price', have: this.food, need: this.asking },
    ];
  }
  get canBuyOut(): boolean {
    return !!this.bid && !this.visiting && this.terms.every((t) => t.have >= t.need - 1e-9);
  }
  /** Buys the company that came to buy ours. */
  buyOut(): boolean {
    if (!this.canBuyOut) return false;
    this.food -= this.asking;
    this.bid = undefined;
    this.bought++;
    this.nextBid = NEXT_BID;
    this.foodRate *= BIGGER;
    this.steady *= BIGGER;
    this.applyTraits();
    return true;
  }
  /** Offers come to head office once the story has run out of planets. */
  private stepBid(dt: number): void {
    if (this.bid || this.beat || this.visiting || !this.world.space) return;
    const was = this.nextBid;
    this.nextBid -= dt;
    if (this.perk && was > NEXT_BID - FIRST_DAY && this.nextBid <= NEXT_BID - FIRST_DAY) this.onPerk?.();
    if (this.nextBid > 0) return;
    // She has seen the books, so the price is more than we have.
    this.bid = { price: Math.ceil(this.food + Math.max(1, this.foodRate) * terms(this.bought).seconds), sorted: this.sorted };
    this.onBid?.();
  }
  /** What is going wrong, and where. */
  trouble?: Bother;
  /** How many the player has sorted out in person. */
  sorted = 0;
  /** Seconds until something else does. */
  private calm = TROUBLE_FIRST;
  private lastTrouble?: RegionId;
  /** The addresses that have walked out, while we are there. */
  private out: Address[] = [];
  /** Called when trouble starts, and when it is over: whether that was the player's doing, and what it earned. */
  onTrouble?: (at: RegionId, over?: { ours: boolean; food: number }) => void;
  /** Whether the last journey was back to head office. */
  returned = false;
  /** What head office earns by itself meanwhile. */
  private frontRate = 0;
  /** Called when head office moves to another map, or we go and see another one. */
  onMove?: () => void;

  /** Where head office is, wherever we happen to be looking. */
  get office(): RegionId {
    return (this.front ?? this.world).region;
  }
  get visiting(): boolean {
    return !!this.front;
  }
  /** Food a second from everywhere we are not. */
  get elsewhere(): number {
    return this.paid + this.frontRate;
  }
  /** Food a second from the divisions, with what their managers add. */
  get paid(): number {
    let more = 0;
    for (const at of this.chart) if (this.managers[at]) more += MANAGERS[this.managers[at]!] === WANTS[at] ? SUITED : UNSUITED;
    return this.dividend * (1 + more * LADDER_UP(this.ranks.ladder) + Math.min(LESSONS, this.sorted) * LESSON + this.supply) * (this.trouble ? 1 - this.toll : 1) * this.grown;
  }
  /** Share of what the divisions pay that trouble costs. */
  get toll(): number {
    return TROUBLE_COST * REMEDY(this.ranks.remedies);
  }
  /** Changes something about what the divisions pay, without the smoothed income lagging behind. */
  private shift(change: () => void): void {
    const was = this.paid;
    change();
    this.foodRate = Math.max(0, this.foodRate + this.paid - was);
    this.steady = Math.max(0, this.steady + this.paid - was);
  }
  /** Seconds the manager on the spot needs for all of it. */
  get handling(): number | undefined {
    const at = this.trouble?.at;
    const who = at && this.managers[at];
    return who ? (MANAGERS[who] === WANTS[at] ? TROUBLE_SUITED : TROUBLE_UNSUITED) : undefined;
  }
  /** Something goes wrong at a place we have left. */
  bother(at: RegionId): boolean {
    if (this.trouble || !TROUBLES[at] || at === this.world.region || at === this.office || !this.chart.includes(at)) return false;
    this.shift(() => (this.trouble = { at, left: 1, work: 0 }));
    this.lastTrouble = at;
    this.onTrouble?.(at);
    return true;
  }
  private settleTrouble(ours: boolean): void {
    const { at } = this.trouble!;
    this.shift(() => {
      this.trouble = undefined;
      if (ours) this.sorted++;
    });
    this.out = [];
    this.calm = ours ? TROUBLE_REST : TROUBLE_AGAIN;
    const food = ours ? this.elsewhere * REWARD * TONIC(this.ranks.remedies) : 0;
    this.food += food;
    this.earned += food;
    this.onTrouble?.(at, { ours, food });
  }
  private stepTrouble(dt: number): void {
    const { trouble } = this;
    if (!trouble) {
      if (LADDER.indexOf(this.office) < LADDER.indexOf(TROUBLE_FROM)) return;
      this.calm -= dt * (this.bid ? PRYING : 1);
      if (this.calm > 0) return;
      const spots = this.chart.filter((k) => TROUBLES[k] && k !== this.office && k !== this.world.region && k !== this.lastTrouble);
      this.calm = 30;
      if (spots.length) this.bother(spots[Math.floor(this.world.random() * spots.length)]);
      return;
    }
    if (trouble.at === this.world.region) {
      const t = TROUBLES[trouble.at]!;
      const { bugs, city } = this.world;
      if (t.who) trouble.left = bugs!.bother(t.who, t.many);
      else trouble.left = this.out.reduce((n, a) => n + (a.state === 'ours' ? 0 : a.state === 'open' ? 0.5 * city!.inside(a) : 0.5 + (0.5 * a.doorLeft) / a.door), 0) / t.many;
      if (trouble.left <= 0) this.settleTrouble(true);
      return;
    }
    const { handling } = this;
    if (!handling) return;
    trouble.work += dt / handling;
    if (trouble.work >= 1) this.settleTrouble(false);
  }
  /** Sets it all up where we have just arrived. */
  private plant(): void {
    const { trouble, world } = this;
    this.out = [];
    if (!trouble || trouble.at !== world.region) return;
    const t = TROUBLES[trouble.at]!;
    if (t.who) (world.bugs ?? this.openYard()).harass(t.who, t.many, trouble.left);
    else this.out = world.city!.walkOut(Math.max(1, Math.ceil(t.many * trouble.left - 1e-6)), 3000);
  }
  /** Addresses of ours that are still shut to us. */
  get walkouts(): Address[] {
    return this.out.filter((a) => a.state !== 'ours');
  }
  /** Where to look for it, for the camera. */
  get scene(): { x: number; y: number } | undefined {
    if (!this.trouble || this.trouble.at !== this.world.region) return undefined;
    const { who } = TROUBLES[this.trouble.at]!;
    return who ? this.world.bugs?.list.find((b) => b.type.id === who) : this.walkouts[0];
  }

  /** Everybody who could run a place by now. */
  get candidates(): string[] {
    return Object.keys(MANAGERS).filter((id) => this.chapter > beatIndex(id));
  }
  /** Puts somebody in charge of a place we have left, or nobody. Nobody can be in two places. */
  appoint(at: RegionId, id?: string): boolean {
    if (at === this.office || !this.chart.includes(at) || (id !== undefined && !this.candidates.includes(id))) return false;
    for (const k of LADDER) if (this.managers[k] === id) delete this.managers[k];
    if (id) this.managers[at] = id;
    else delete this.managers[at];
    this.applyTraits();
    return true;
  }
  /** What the managers add to the whole company at one craft. */
  private craft(craft: Craft): number {
    return 1 + PERK * LADDER.filter((k) => this.managers[k] && MANAGERS[this.managers[k]!] === craft).length;
  }
  /** Everywhere we can go, first to last. */
  get chart(): RegionId[] {
    return LADDER.slice(0, LADDER.indexOf(this.office) + 1);
  }

  constructor(seed: number, ants = 1, region: RegionId = 'yard') {
    this.extras = new Extras(this, seed);
    this.world = new World(seed, region);
    this.world.setPopulation(ants);
  }

  // -------------------------------------------------------------- numbers

  /** Room for this many ants. */
  get capacity(): number {
    return Math.floor(10 * Math.pow(1.6, this.housing) * (this.traits.has('bivouac') ? 1.4 : 1) * (this.weather === 'flood' ? 0.85 : 1));
  }
  /** How many of them can be seen walking about. */
  get places(): number {
    return Math.min(CFG.maxAnts, this.capacity);
  }
  /** Everybody who works here, seen or not. */
  get staff(): number {
    return Math.floor(this.world.count * this.crowd);
  }
  get housingCost(): number {
    // The deep floors are dug by a much bigger colony, and get dearer more slowly.
    return Math.round(15 * Math.pow(2.4, Math.min(12, this.housing)) * Math.pow(1.5, Math.max(0, this.housing - 12)));
  }
  /** How big the mound looks: a step for every floor, and the soil on top of it in between. */
  get moundLevel(): number {
    const level = this.housing + (this.housingMaxed ? 0 : Math.min(1, this.soil / this.housingCost));
    return level < 13 ? level : 13 + Math.min(5, (level - 13) * 0.4);
  }
  get housingMaxed(): boolean {
    return this.housing >= CFG.maxFloors;
  }
  get layRate(): number {
    return (0.12 + this.world.count * 0.004) * LAY(this.ranks.queen) * this.craft('care') * (this.traits.has('sun') ? 1.5 : 1);
  }
  get hatchSeconds(): number {
    return (HATCH_SECONDS / (this.traits.has('sun') ? 2 : 1)) * (this.weather === 'cold' ? 2 : 1);
  }
  get full(): boolean {
    return this.world.count + this.eggs.length >= this.places;
  }
  rankCost(id: RankId): number {
    const r = RANKS.find((k) => k.id === id)!;
    return this.ranks[id] >= r.max ? Infinity : Math.round(r.cost * Math.pow(r.growth, this.ranks[id]));
  }

  // ---------------------------------------------------------------- story

  get beat(): Beat | undefined {
    return BEATS[this.chapter];
  }
  get weather(): Weather {
    return ((this.offered || this.visitor) && this.beat?.weather) || 'clear';
  }
  /** Whole chunks of biscuit still on the ground. All of it, until it lands. */
  get biscuitLeft(): number {
    if (this.biscuitGone) return 0;
    return this.biscuit ? Math.ceil((this.biscuit.amount / this.biscuitFull) * BISCUIT_CHUNKS) : BISCUIT_CHUNKS;
  }
  /** Things are on offer from the beat that introduces them. */
  unlocked(id: RankId | TraitId | 'digging' | Door): boolean {
    // These come with a company, not with the story.
    const company = PERKS.indexOf(id as PerkId);
    if (company >= 0) return this.bought > company;
    const at = introducedBy(id);
    return this.chapter > at || (this.chapter === at && this.offered);
  }
  /** Whether the story has got as far as a beat. */
  private past(id: string): boolean {
    const at = beatIndex(id);
    return this.chapter > at || (this.chapter === at && this.offered);
  }
  private taken(b: Beat): boolean {
    if (!b.offer) return true;
    if (b.offer === 'digging') return this.housing > 0;
    if (isDoor(b.offer)) return this.world.region === DOORS[b.offer];
    return 'rank' in b.offer ? this.ranks[b.offer.rank] > 0 : this.traits.has(b.offer.trait);
  }

  private stepStory(dt: number): void {
    const b = this.beat;
    // The story happens at head office, and waits for us.
    if (!b || this.visiting) return;
    if (this.offered) {
      if (this.taken(b)) {
        this.chapter++;
        this.offered = false;
        this.quiet = b.id === 'start' ? 0 : BREATHER;
        this.applyTraits();
      }
      return;
    }
    if (this.visitor) {
      this.visitor.was = this.visitor.far;
      this.visitor.far -= VISITOR_SPEED * dt;
      if (this.visitor.far <= this.world.traits.moundRadius + 2) {
        this.visitor = undefined;
        this.arrive(b);
      }
      return;
    }
    this.quiet -= dt;
    const [have, need] = b.progress(this);
    if (have < need || this.quiet > 0) return;
    if (b.walksIn) {
      this.visitor = { beat: b, angle: this.world.clearApproach(), far: VISITOR_START, was: VISITOR_START };
      this.applyTraits();
    } else this.arrive(b);
  }

  private arrive(b: Beat): void {
    this.offered = true;
    if (b.offer === 'digging' && this.diggers === 0) this.diggers = 0.2;
    if (b.id === 'lou') this.dropBiscuit(1);
    if (b.id === 'rivals') this.openWar();
    if (b.id === 'headhunters') this.openYard();
    if (b.id === BOSS[this.world.region]) this.openYard().openBoss();
    if ((b.id === 'notice' || b.id === 'address' || b.id === 'letter') && this.world.city) this.world.city.alarm = true;
    if (b.id === 'human' || b.id === 'paw') this.world.startHuman();
    // The arm is attached to somebody, and now all of it is here.
    if (b.id === 'chairman') this.world.human = undefined;
    this.applyTraits();
    this.onMemo?.(b);
  }

  /** Food lost to the last consultant, for the interface to report. */
  fee = 0;
  get sinceMove(): number {
    return this.world.region === 'yard' ? 0 : this.earned - this.before;
  }

  /** Everyone packs up and goes under the next door. The old place becomes a division that sends money. */
  move(door: Door = 'move'): boolean {
    const to = DOORS[door];
    const b = this.beat;
    if (this.visiting || !this.offered || b?.offer !== door || this.world.region === to || this.food < MOVE_COST[to]) return false;
    this.food -= MOVE_COST[to];
    const old = this.world;
    // Older divisions go on paying, on top of a share of what this one brings in.
    this.dividend += Math.max(150, (this.foodRate - this.paid) * DIVIDEND);
    this.before = this.earned;
    this.divisions[old.region] = this.pack(old);
    this.returned = false;
    this.biscuit = undefined;
    this.biscuitGone = true;
    this.world = new World(old.seed, to);
    Object.assign(this.world.traits, old.traits);
    this.world.lost = old.lost;
    this.world.setPopulation(old.count);
    this.applyTraits();
    this.openYard();
    if (to === 'street') this.world.startTraffic();
    this.extras.clear();
    this.onMove?.();
    return true;
  }

  /** Goes to see a place of ours, or back to head office. Everywhere else carries on. */
  visit(to: RegionId): boolean {
    const from = this.world;
    if (to === from.region || !this.chart.includes(to)) return false;
    if (this.front) this.divisions[from.region] = this.pack(from);
    else {
      this.front = from;
      this.frontRate = Math.max(0, this.foodRate - this.paid);
      this.visitor = undefined;
    }
    this.returned = to === this.front.region;
    if (this.returned) {
      this.world = this.front;
      this.front = undefined;
      this.frontRate = 0;
    } else this.world = this.build(to, this.divisions[to] ?? FINISHED);
    Object.assign(this.world.traits, from.traits);
    if (this.world.count !== from.count) this.world.setPopulation(from.count);
    this.applyTraits();
    this.plant();
    this.extras.clear();
    this.onMove?.();
    return true;
  }
  /** Puts a place back up the way it was. */
  private build(region: RegionId, d: Partial<Place>): World {
    const was = this.world;
    this.world = new World(was.seed, region);
    this.world.setPopulation(was.count);
    Object.assign(this.world.traits, was.traits);
    this.settle(d);
    if (typeof d.known !== 'string') this.world.reveal(0, 0, 999);
    const built = this.world;
    this.world = was;
    return built;
  }
  /** Writes a place down. Food grows back while we are away, so that is left out, and so is everybody's exact spot. */
  private pack(w: World): Partial<Place> {
    // Whoever has walked out is written down with the trouble, not with the place.
    const city = w.city?.pack();
    if (city && w === this.world) for (const a of this.out) city[a.id] = Math.max(3, city[a.id]);
    return {
      walks: w.traffic?.stopped ?? w.human?.walks ?? 0,
      city, repelled: w.city?.repelled, approval: w.country?.approval, campaign: w.country && w.country.approach === 'campaign',
      rocket: w.campus?.rocket, duty: w.campus?.duty,
      rail: w.moon?.rail, received: w.moon?.received, manifest: w.moon?.manifest,
      uses: w.space?.uses.slice(), comets: w.space?.caught,
      known: packBits(w.known),
      bugs: { kills: w.bugs?.kills ?? 0, eaten: w.bugs?.eaten ?? 0, evicted: w.bugs?.evicted ?? false, depot: w.depotDelivered, surveys: w.surveys },
      war: { health: w.war?.health ?? WAR.nestHealth, kills: w.war?.kills ?? 0, raids: w.war?.raids ?? 0, lost: w.lost, branch: w.branchDelivered },
    };
  }

  private openYard(): Bugs {
    const bugs = this.world.startBugs();
    bugs.onFee = () => {
      this.fee = Math.min(this.food * 0.08, this.foodRate * 45);
      this.food -= this.fee;
    };
    return bugs;
  }

  private openWar(): War {
    const war = this.world.startWar();
    war.onSteal = () => {
      const got = Math.min(this.food * 0.02, this.foodRate * 3);
      this.food -= got;
      return got;
    };
    return war;
  }

  private dropBiscuit(share: number): void {
    this.biscuitFull = BISCUIT_CHUNKS * CFG.teamSize * CFG.teamBonus * this.world.traits.carry;
    this.biscuit = this.world.addGiant(this.biscuitFull * share);
  }

  // -------------------------------------------------------------- actions

  buyRank(id: RankId): boolean {
    const cost = this.rankCost(id);
    if (!this.unlocked(id) || this.food < cost) return false;
    this.food -= cost;
    const [grown, paid] = [this.grown, this.paid];
    this.ranks[id]++;
    // Only these change what is already coming in.
    if (PERKS.includes(id as PerkId)) {
      const [front, usual] = [this.foodRate - paid, this.steady - paid];
      this.frontRate *= this.grown / grown;
      this.foodRate = Math.max(0, front) * (this.grown / grown) + this.paid;
      this.steady = Math.max(0, usual) * (this.grown / grown) + this.paid;
    }
    if (id === 'soldier' && this.soldiers === 0) {
      this.diggers = Math.min(this.diggers, 0.65);
      this.soldiers = 0.15;
    }
    this.applyTraits();
    return true;
  }

  buyTrait(id: TraitId): boolean {
    const t = TRAITS.find((k) => k.id === id)!;
    if (!this.unlocked(id) || this.traits.has(id) || this.food < t.cost) return false;
    this.food -= t.cost;
    this.traits.add(id);
    this.applyTraits();
    return true;
  }

  digChamber(): boolean {
    if (!this.unlocked('digging') || this.housingMaxed || this.soil < this.housingCost) return false;
    this.soil -= this.housingCost;
    this.housing++;
    this.applyTraits();
    return true;
  }

  set diggers(share: number) {
    this.world.traits.diggers = Math.max(0, Math.min(0.8 - this.soldiers, share));
  }
  /** Diggers and soldiers together never take more than 80%, so somebody always fetches food. */
  set soldiers(share: number) {
    this.world.traits.soldiers = Math.max(0, Math.min(0.8 - this.diggers, share));
  }
  get soldiers(): number {
    return this.world.traits.soldiers;
  }
  get canMarch(): boolean {
    return !!this.war && !this.war.taken && this.traits.has('bomb');
  }
  set marching(on: boolean) {
    if (this.war) this.war.march = on && this.canMarch;
  }
  get marching(): boolean {
    return !!this.war?.march;
  }
  get diggers(): number {
    return this.world.traits.diggers;
  }

  dropCrumbs(x: number, y: number): 'ok' | 'empty' | 'blocked' {
    if (this.crumbs < 1) return 'empty';
    // Worth a few seconds of income, so it helps without replacing foragers.
    if (!this.world.addFood(x, y, Math.ceil((10 + this.foodRate * 6) / (this.world.traits.carry * this.world.traits.value * this.world.traits.squad * this.world.traits.crowd)))) return 'blocked';
    this.crumbs--;
    this.extras.dropped++;
    return 'ok';
  }
  /** Food that is a present, not income. */
  treat(food: number): void {
    this.food += food;
    this.earned += food;
  }
  /** Eggs from nowhere, on the house, about to hatch. */
  boom(n: number): void {
    for (let k = 0; k < n && !this.full; k++) this.eggs.push(1 + (k % 5) * 0.8);
  }
  /** Lunch, dropped round the nest. */
  cater(piles: number): void {
    const t = this.world.traits;
    const each = Math.ceil((15 + this.foodRate * 5) / (t.carry * t.value * t.squad * t.crowd));
    for (let k = 0, left = piles; k < 40 && left; k++) {
      const [a, r] = [k * 2.4, 17 + (k % 7) * 2.5];
      if (this.world.addFood(Math.cos(a) * r, Math.sin(a) * r, each)) left--;
    }
    this.crumbs = CRUMB_CHARGES;
  }
  /** Works out again what everybody can do. */
  refresh(): void {
    this.applyTraits();
  }

  private applyTraits(): void {
    const t = this.world.traits;
    // Twice as many ants get in each other's way, and bring home about 40% more.
    t.crowd = Math.sqrt(this.crowd);
    t.swarm = this.traits.has('swarm');
    t.raft = this.traits.has('raft');
    t.propaganda = this.traits.has('propaganda');
    t.size = SIZE(this.ranks.size);
    t.neck = NECK(this.ranks.neck);
    t.assembly = ASSEMBLY(this.ranks.assembly);
    t.reserve = this.traits.has('reserve');
    t.email = this.traits.has('email');
    t.naps = this.traits.has('naps');
    t.shredder = this.traits.has('shredder');
    t.glide = this.traits.has('glide');
    const { campus } = this.world;
    if (campus) {
      campus.calendar = this.past('quick');
      campus.pad = this.past('nova');
      campus.alarm = this.past('objection');
      if (this.past('liftoff') && campus.launched === undefined) campus.launched = this.world.time;
    }
    t.drill = DRILL(this.ranks.drill);
    for (const k of ['bubble', 'hop', 'moonlight', 'armour', 'compass', 'squeak', 'wings', 'trap', 'queens', 'plug', 'thorns'] as const) t[k] = this.traits.has(k);
    const { moon } = this.world;
    if (moon) {
      moon.shuttle = this.past('window');
      moon.track = this.past('track');
      moon.alarm = this.past('tenants');
      if (this.past('mooned') && moon.fired === undefined) moon.fired = this.world.time;
    }
    t.garden = GARDEN(this.ranks.garden);
    const { space } = this.world;
    if (space) {
      space.charter = this.past('charter');
      space.comets = this.past('comet');
      space.alarm = this.past('termites');
      if (this.past('home') && space.seen === undefined) space.seen = this.world.time;
    }
    t.squad = space ? HAUL.space : moon ? HAUL.moon : campus ? HAUL.campus : this.world.earth ? HAUL.earth : this.world.country ? HAUL.country : this.world.city ? HAUL.city : 1;
    t.scaffold = SCAFFOLD(this.ranks.scaffold) * this.craft('build');
    t.shorts = this.traits.has('shorts');
    t.honey = HONEY(this.ranks.honeydew);
    t.quorum = this.traits.has('quorum');
    t.candidates = this.traits.has('candidates');
    t.stitched = this.traits.has('stitched');
    t.links = this.traits.has('links');
    t.freight = FREIGHT(this.ranks.freight);
    t.union = this.traits.has('union');
    t.gardens = this.traits.has('gardens');
    t.drivers = this.traits.has('drivers');
    t.antifreeze = this.traits.has('antifreeze');
    const whole = this.world.earth?.whole ?? Array<boolean>(7).fill(!!campus || !!moon || !!space);
    t.budding = this.traits.has('budding');
    if (t.budding) this.world.city?.branchOut();
    t.sting = (this.traits.has('sting') ? 2 : 1) * (this.traits.has('bulldog') ? 2 : 1) * (whole[5] ? 1.5 : 1);
    t.carry = CARRY(this.ranks.jaws) * this.craft('haul') * t.size * (this.traits.has('crop') ? 1.5 : 1) * (whole[1] ? 1.5 : 1);
    t.speed = SPEED(this.ranks.stride) * (this.traits.has('bridges') ? 1.4 : 1) * (this.traits.has('links') ? 1.1 : 1) * (whole[0] ? 1.15 : 1) * (this.traits.has('desk') ? 1.25 : 1) * (this.traits.has('hop') ? 1.3 : 1) * (this.weather === 'heat' ? 0.8 : 1) * (this.extras.rush > 0 ? GOLD.pace : 1);
    t.marks = this.traits.has('marks');
    t.alarm = this.traits.has('alarm');
    t.grip = this.traits.has('grip') ? 2.5 : 1;
    t.washout = this.weather === 'rain' ? 3 : t.marks ? 1 / 3 : 1;
    t.dig = DIG(this.ranks.dig) * DEEP[this.world.region];
    t.smell = SMELL(this.ranks.antennae);
    t.value = VALUE(this.ranks.antennae) * this.craft('find') * (this.traits.has('farm') ? 1.3 : 1) * this.grown;
    t.tandem = this.traits.has('tandem');
    t.trunk = this.traits.has('trunk');
    t.team = this.traits.has('team');
    t.power = POWER(Math.max(1, this.ranks.soldier)) * this.craft('guard');
    t.acid = this.traits.has('acid');
    t.medics = this.traits.has('medics');
    t.snap = this.traits.has('snap');
    t.bomb = this.traits.has('bomb');
    t.mob = this.traits.has('mob') ? 2.5 : 1;
    t.counting = this.traits.has('counting');
    // Branch offices stayed behind in the yard.
    const yard = this.world.region === 'yard';
    if (yard && this.traits.has('super')) this.world.openBranch();
    if (yard && this.traits.has('depot')) this.world.openDepot();
    t.moundRadius = (5 + Math.min(17, this.housing) * 0.35) * (this.world.earth ? 0.6 : 1);
  }

  // ----------------------------------------------------------------- step

  step(): void {
    const dt = CFG.dt;
    const w = this.world;
    this.played += dt;
    w.step();
    const f = w.takeFood() + (this.elsewhere + (w.city?.rent ?? 0) * this.grown) * dt;
    const s = w.takeSoil();
    this.food += f;
    this.earned += f;
    this.soil += s;
    this.extras.dug += s;
    // On top of income, and not counted as it.
    if (this.extras.boost) this.treat(f * this.extras.boost);
    this.extras.step(dt);
    if (this.rested > 0) {
      // On top of income, and not counted as it.
      this.rested = Math.max(0, this.rested - dt);
      this.food += f * RESTED;
      this.earned += f * RESTED;
    }
    const treat = w.moon ?? w.space;
    if (treat?.bounty) {
      // A treat, not income.
      const worth = treat.bounty * this.grown * (w.space ? AMBUSH(this.ranks.ambush) : 1);
      this.food += worth;
      this.earned += worth;
      treat.bounty = 0;
    }
    if (w.earth?.changed) {
      w.earth.changed = false;
      this.applyTraits();
    }
    if (w.country) {
      this.food = Math.max(0, this.food - w.country.bill);
      w.country.bill = 0;
      w.country.purse = this.food;
    }
    // Loot won back is not new income.
    if (this.war) this.food += this.war.takeBack();
    // Smoothed over roughly ten seconds.
    const k = dt / 10;
    this.foodRate += (f / dt - this.foodRate) * k;
    this.soilRate += (s / dt - this.soilRate) * k;
    // As quick as the other at first, then over about three minutes.
    this.steady += (f / dt - this.steady) * (dt / Math.min(180, Math.max(10, this.played)));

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

    if (this.biscuit && this.biscuit.amount <= 1e-6) {
      this.biscuit = undefined;
      this.biscuitGone = true;
    }
    this.grow(dt);
    this.stepStory(dt);
    this.stepTrouble(dt);
    this.stepBid(dt);

    if (this.crumbs < CRUMB_CHARGES) {
      this.crumbClock += dt;
      if (this.crumbClock >= CRUMB_REFILL) {
        this.crumbClock = 0;
        this.crumbs++;
      }
    }
  }

  /** Beyond what can be shown, hatching makes every ant on the map stand for more. */
  private grow(dt: number): void {
    const most = Math.max(1, this.capacity / CFG.maxAnts);
    if (this.crowd >= most || !this.laying || this.world.count < CFG.maxAnts * 0.95) return;
    const born = Math.min((most - this.crowd) * CFG.maxAnts, this.layRate * this.crowd * dt, this.food / EGG_COST);
    this.food -= born * EGG_COST;
    this.crowd += born / CFG.maxAnts;
    this.world.traits.crowd = Math.sqrt(this.crowd);
  }

  // --------------------------------------------------------------- saving

  save(now: number): Save {
    return {
      v: SAVE_VERSION, seed: this.world.seed, at: now, ants: this.world.count, eggs: this.eggs.length,
      food: this.food, soil: this.soil, earned: this.earned, housing: this.housing, diggers: this.diggers,
      laying: this.laying, ranks: { ...this.ranks }, traits: [...this.traits],
      foodRate: this.foodRate, soilRate: this.soilRate, steady: this.steady, rested: this.rested, played: this.played,
      chapter: this.chapter, offered: this.offered,
      biscuit: this.biscuitGone ? 0 : this.biscuit ? this.biscuit.amount / this.biscuitFull : 1,
      soldiers: this.soldiers,
      region: this.world.region, dividend: this.dividend, before: this.before,
      ...(this.pack(this.world) as Place & Pick<Save, 'walks'>),
      larder: this.world.larder, crowd: this.crowd, crew: this.world.packCrew(), stars: this.extras.stars, caught: this.extras.caught,
      divisions: this.divisions, managers: { ...this.managers },
      routes: { ...this.routes }, trouble: this.trouble && { ...this.trouble }, sorted: this.sorted, calm: this.calm,
      bought: this.bought, bid: this.bid && { ...this.bid }, nextBid: this.nextBid,
      front: this.front && { ...this.pack(this.front), larder: this.front.larder, crew: this.front.packCrew(), region: this.front.region, rate: this.frontRate },
    };
  }

  /** Puts everything that belongs to the place we are in back where it was. */
  private settle(d: Partial<Place>): void {
    const w = this.world;
    if (w.region === 'street') w.startTraffic(Math.floor(num(d.walks, 0, 1e9, 0)));
    if (w.city) {
      w.city.unpack(d.city);
      w.city.repelled = Math.floor(num(d.repelled, 0, 1e9, 0));
      if (w.space) {
        const { space } = w;
        if (Array.isArray(d.uses)) space.list.forEach((a) => (space.uses[a.id] = a.state === 'ours' ? Math.floor(num(d.uses![a.id], 0, 2, 0)) : 0));
        space.caught = Math.floor(num(d.comets, 0, 1e9, 0));
      }
      if (w.moon) {
        w.moon.rail = Math.floor(num(d.rail, 0, MOON.rails, 0));
        w.moon.received = Math.floor(num(d.received, 0, 1e9, 0));
        w.moon.manifest = Math.floor(num(d.manifest, 0, 2, 0));
      }
      if (w.campus) {
        w.campus.rocket = num(d.rocket, 0, 1, 0);
        w.campus.duty = num(d.duty, 0, 1, 0);
      }
      if (w.country) {
        w.country.approval = num(d.approval, 0, 1, 0.6);
        w.country.approach = d.campaign === true ? 'campaign' : 'march';
      }
    }
    const rivals = beatIndex('rivals');
    const yard = w.region === 'yard';
    if (yard && (this.chapter > rivals || (this.chapter === rivals && this.offered))) {
      const war = this.openWar();
      war.health = num(d.war?.health, 0, WAR.nestHealth, WAR.nestHealth);
      war.taken = war.health <= 0;
      war.kills = Math.floor(num(d.war?.kills, 0, 1e9, 0));
      war.raids = Math.floor(num(d.war?.raids, 0, 1e6, 0));
      w.branchDelivered = num(d.war?.branch, 0, 1e15, 0);
    }
    if (typeof d.known === 'string') unpackBits(d.known, (k) => k < w.known.length && w.setKnown(k));
    if (Array.isArray(d.larder?.piles)) w.restoreLarder(d.larder.piles, Array.isArray(d.larder.bodies) ? d.larder.bodies.slice(0, 40) : []);
    w.surveys = Math.floor(num(d.bugs?.surveys, 0, 1e9, 0));
    w.lost = Math.floor(num(d.war?.lost, 0, 1e9, 0));
    // It has long gone.
    if (w.campus && this.past('liftoff')) w.campus.launched = -1000;
    if (w.moon && this.past('mooned')) w.moon.fired = -1000;
    if (w.space && this.past('home')) w.space.seen = -1000;
    if (w.city) w.city.alarm = this.past(w.space ? 'termites' : w.moon ? 'tenants' : w.campus ? 'objection' : w.earth ? 'letter' : w.country ? 'address' : 'notice');
    if (this.past('headhunters')) {
      const bugs = this.openYard();
      bugs.kills = Math.floor(num(d.bugs?.kills, 0, 1e9, 0));
      bugs.eaten = Math.floor(num(d.bugs?.eaten, 0, 1e9, 0));
      bugs.evicted = d.bugs?.evicted === true;
      if (this.past(BOSS[w.region])) bugs.openBoss();
      if (w.region === 'kitchen' ? this.past('human') : w.region === 'pantry' && this.past('paw') && !this.past('chairman')) w.startHuman(Math.floor(num(d.walks, 0, 1e9, 0)));
    }
    w.depotDelivered = num(d.bugs?.depot, 0, 1e15, 0);
  }

  /** Rebuilds a colony. Bad or missing values fall back to safe ones; returns undefined if it is not a save at all. */
  static load(data: unknown): Colony | undefined {
    const d = data as Partial<Save> | null;
    if (!d || typeof d !== 'object' || ![1, 2, 3, SAVE_VERSION].includes(d.v as number)) return undefined;
    const c = new Colony(Math.floor(num(d.seed, 1, 2 ** 31, 7)), Math.floor(num(d.ants, 1, CFG.maxAnts, 1)), typeof d.region === 'string' && Object.hasOwn(REGIONS, d.region) ? d.region : 'yard');
    c.dividend = num(d.dividend, 0, 1e60, 0);
    c.before = num(d.before, 0, 1e60, 0);
    c.food = num(d.food, 0, 1e60, 0);
    c.soil = num(d.soil, 0, 1e60, 0);
    c.earned = num(d.earned, 0, 1e60, 0);
    c.housing = Math.floor(num(d.housing, 0, CFG.maxFloors, 0));
    c.crowd = num(d.crowd, 1, 1e6, 1);
    c.diggers = num(d.diggers, 0, 0.8, 0);
    c.laying = d.laying !== false;
    c.foodRate = num(d.foodRate, 0, 1e60, 0);
    c.soilRate = num(d.soilRate, 0, 1e60, 0);
    c.steady = num(d.steady, 0, 1e60, c.foodRate);
    c.rested = num(d.rested, 0, RESTED_CAP, 0);
    c.played = num(d.played, 0, 1e12, 0);
    c.extras.stars = Math.floor(num(d.stars, 0, 1e9, 0));
    c.extras.caught = Math.floor(num(d.caught, 0, 1e9, 0));
    for (const r of RANKS) c.ranks[r.id] = Math.floor(num(d.ranks?.[r.id], 0, r.max, 0));
    for (const t of TRAITS) if (Array.isArray(d.traits) && d.traits.includes(t.id)) c.traits.add(t.id);
    const eggs = Math.floor(num(d.eggs, 0, CFG.maxAnts, 0));
    for (let i = 0; i < eggs; i++) c.eggs.push(((i + 1) / eggs) * HATCH_SECONDS);
    if (d.v === 1) {
      // From before there was a story: pick it up at the first thing this colony has not got.
      while (c.beat && c.beat.id !== 'house' && c.taken(c.beat)) c.chapter++;
    } else {
      c.chapter = Math.floor(num(d.chapter, 0, BEATS.length, 0));
      // Version 2 did not have these beats yet, so later ones have moved along.
      if (d.v === 2) for (const id of ADDED_IN_3) if (c.chapter >= beatIndex(id)) c.chapter++;
      if ((d.v as number) < 4) for (const id of ADDED_IN_4) if (c.chapter >= beatIndex(id)) c.chapter++;
      c.offered = d.offered === true && c.chapter < BEATS.length;
    }
    if (c.world.region === 'kitchen') c.chapter = Math.max(c.chapter, beatIndex('moving'));
    if (c.world.region === 'pantry') c.chapter = Math.max(c.chapter, beatIndex('larder'));
    if (c.world.region === 'street') c.chapter = Math.max(c.chapter, beatIndex('outside'));
    if (c.world.city) {
      c.chapter = Math.max(c.chapter, beatIndex(c.world.space ? 'depart' : c.world.moon ? 'launch' : c.world.campus ? 'upright' : c.world.earth ? 'worldwide' : c.world.country ? 'nationwide' : 'commute'));
    }
    c.soldiers = num(d.soldiers, 0, 0.8, 0);
    const office = d.front && LADDER.includes(d.front.region) ? d.front.region : c.world.region;
    for (const at of LADDER.slice(0, LADDER.indexOf(office))) {
      const id = d.managers?.[at];
      if (typeof id === 'string' && c.candidates.includes(id) && !Object.values(c.managers).includes(id)) c.managers[at] = id;
    }
    if (office === 'space' && c.chapter >= BEATS.length) c.bought = Math.floor(num(d.bought, 0, 60, 0));
    PERKS.forEach((id, k) => {
      if (k >= c.bought) c.ranks[id] = 0;
    });
    c.settle(d);
    // Older saves start with the ground they had.
    if (typeof d.known !== 'string' && c.chapter > 3) c.world.reveal(0, 0, 112);
    c.applyTraits();
    const lou = beatIndex('lou');
    const share = num(d.biscuit, 0, 1, 1);
    if (c.chapter > lou || (c.chapter === lou && c.offered)) {
      if (share > 0 && c.office === 'yard') c.dropBiscuit(share);
      else c.biscuitGone = true;
    }
    c.world.restoreCrew(d.crew);
    if (d.divisions && typeof d.divisions === 'object') for (const k of LADDER) if (d.divisions[k] && typeof d.divisions[k] === 'object') c.divisions[k] = d.divisions[k];
    const { front } = d;
    if (front && LADDER.indexOf(front.region) > LADDER.indexOf(c.world.region)) {
      const here = c.world;
      const office = c.build(front.region, front);
      c.world = office;
      c.applyTraits();
      office.restoreCrew(front.crew);
      c.world = here;
      c.front = office;
      c.frontRate = num(front.rate, 0, 1e60, 0);
    }
    for (const from of c.chart) {
      const to = d.routes?.[from];
      if (to && to !== from && from !== c.office && to !== c.office && c.chart.includes(to) && !c.barred(from, to)) c.routes[from] = to;
    }
    c.sorted = Math.floor(num(d.sorted, 0, 1e6, 0));
    c.nextBid = num(d.nextBid, 0, NEXT_BID, FIRST_BID);
    if (d.bid && typeof d.bid === 'object' && c.office === 'space' && !c.beat) c.bid = { price: num(d.bid.price, 1, 1e60, 1e60), sorted: Math.floor(num(d.bid.sorted, 0, c.sorted, c.sorted)) };
    c.calm = num(d.calm, 0, TROUBLE_AGAIN, TROUBLE_FIRST);
    const t = d.trouble;
    if (t && typeof t === 'object' && TROUBLES[t.at] && c.chart.includes(t.at) && t.at !== c.office) {
      c.trouble = { at: t.at, left: num(t.left, 0.01, 1, 1), work: num(t.work, 0, 1, 0) };
      c.lastTrouble = t.at;
      c.plant();
    }
    return c;
  }

  /** Pays out time spent away. Returns what was earned. */
  awayFor(seconds: number): { seconds: number; food: number; soil: number; handled: boolean } {
    const s = Math.max(0, Math.min(OFFLINE_CAP, Number.isFinite(seconds) ? seconds : 0));
    const share = this.traits.has('larder') ? 1 : OFFLINE_SHARE;
    const food = this.steady * tapered(s) * share;
    const soil = this.soilRate * tapered(s) * share;
    this.food += food;
    this.earned += food;
    this.soil += soil;
    if (s >= NAP) this.rested = Math.min(RESTED_CAP, this.rested + s / 16);
    // Managers do not stop for the night.
    if (this.trouble && this.handling && this.trouble.at !== this.world.region) this.trouble.work += s / this.handling;
    return { seconds: s, food, soil, handled: !!this.trouble && this.trouble.work >= 1 };
  }
}
