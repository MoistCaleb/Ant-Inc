import type { BugKind } from './bugs';
import { City, type Address, type Trade } from './city';
import { CAMPUS, CFG, CITY } from './config';
import { State } from './state';
import type { World } from './world';

/** Departments, nearest to the lift first, and the few that matter more than others. */
const DEPARTMENTS: [string, Trade][] = [
  ['Reception', 'office'], ['The Post Room', 'office'], ['Stationery', 'office'], ['The Print Room', 'print'], ['Accounts', 'accounts'],
  ['The Canteen', 'office'], ['Human Resources', 'hr'], ['Lost Property', 'office'], ['IT Support', 'it'], ['Sales', 'office'],
  ['Legal', 'legal'], ['After-Sales', 'office'], ['Marketing', 'office'], ['Further Marketing', 'office'], ['Research', 'research'],
  ['Development', 'office'], ['Compliance', 'office'], ['Synergy', 'office'], ['Health & Safety', 'office'], ['The Bean Counters', 'office'],
  ['Parking', 'office'], ['Internal Affairs', 'office'], ['External Affairs', 'office'], ['The Moon Desk', 'office'], ['Vision', 'office'], ['The Corner Office', 'office'],
];
/** Who objects, and which department they are run from. */
const TEAMS: [BugKind, Trade | undefined][] = [['chairs', undefined], ['lawyers', 'legal'], ['printer', 'print'], ['drone', 'it']];
const AGENDAS = ['Quick one', 'Touching base', 'A meeting about meetings', 'Circling back', 'The pre-meeting', 'Alignment', 'Blue sky, item one', 'Any other business', 'Who took my mug', 'Stand-up, sitting down', 'Font choice', 'Next steps for next steps'];
/** The most meetings that can go on at once. */
export const MOST = 8;
/** What the rocket is made of, a fifth at a time. */
export const PARTS = ['Engines', 'Fuel tank', 'Middle bit', 'Corner office', 'Pointy end'] as const;

/** Seconds the crane takes to lift a finished part, carry it over and set it down. */
export const HOIST = [2.5, 3.5, 2.5] as const;
export const LIFTED = HOIST[0] + HOIST[1] + HOIST[2];
/** Countdown, length of an engine test, and how long it waits for somebody to press the button, in seconds. */
export const TEST = { count: 3, burn: 5, patience: 120, reach: 85, quiet: 45 } as const;

export interface Meeting {
  id: number;
  title: string;
  x: number;
  y: number;
  until: number;
  /** Staff round the table, and how many it will take. */
  seats: number;
  room: number;
  /** The department it is stopping from getting anything done. */
  stalls: number;
}

/** One carpet, 26 departments, a rocket at the far end, and a great many meetings. */
export class Campus extends City {
  readonly meetings: Meeting[] = [];
  /** Whether anybody has been taught to call a meeting, and whether there is a launch pad yet. */
  calendar = false;
  pad = false;
  /** Share of the staff on the rocket instead of on profit, and how much of it is built, 0 to 1. */
  duty = 0;
  rocket = 0;
  /** The last part to be finished, and when the crane took hold of it. */
  raised?: { part: number; at: number };
  /** When the engines may be tested from. Nothing to test before the first part, or once it is all there. */
  ready?: number;
  /** When the engines light, or last lit, and how many times they have. */
  lit?: number;
  tests = 0;
  /** Parts set down since this place was opened. */
  landed = 0;
  /** When it left, if it has. */
  launched?: number;
  /** Meetings that ended, one way or another. */
  held = 0;
  private soon = 0;
  private count = 0;

  constructor(world: World) {
    super(world, true);
    this.squad = CAMPUS.squad;
    const lots: { x: number; y: number; d: number }[] = [];
    for (const y of CITY.rows) for (const x of CITY.columns) if (x || (y && y !== CITY.hall.y)) lots.push({ x, y, d: Math.hypot(x, y) + (x > 0 ? 0.1 : 0) });
    lots.sort((a, b) => a.d - b.d);
    lots.forEach(({ x, y, d }, id) => {
      const [name, trade] = DEPARTMENTS[id];
      const door = CAMPUS.door + (d - 80) * CAMPUS.farther;
      this.list.push({
        id, name, trade, x, y, tall: 9, dx: Math.fround(x), dy: Math.fround(y + CITY.radius + 3), staff: Math.round(3500 + d * 12), door, doorLeft: door,
        rent: Math.round((CAMPUS.rent * (0.6 + d / 250)) / 1e6) * 1e6, state: 'shut', hold: 1, threat: false, votes: 0, poll: 0, grudge: 0, cut: false,
      });
    });
    this.crowd = new Int32Array(this.list.length);
  }

  // ---------------------------------------------------- profit and rocket

  /** Whether a department is getting any work done. */
  busy(a: Address): boolean {
    return a.state === 'ours' && !a.threat && !this.meetings.some((m) => m.stalls === a.id);
  }
  /** What a department would make if nobody was on the rocket. */
  worth(a: Address): number {
    return a.rent * this.world.traits.assembly * (this.owns('accounts') ? 1.5 : 1);
  }
  override get rent(): number {
    return this.list.reduce((n, a) => n + (this.busy(a) ? this.worth(a) : 0), 0) * (1 - this.building);
  }
  /** Share of everybody's day that goes into the rocket. Nobody works on a finished one. */
  get building(): number {
    return this.pad && this.rocket < 1 ? this.duty : 0;
  }
  /** How much of the rocket gets built each second. */
  get pace(): number {
    const hands = this.list.filter((a) => this.busy(a)).length / this.list.length;
    return (hands * this.building * this.world.traits.assembly * (this.owns('research') ? 1.5 : 1)) / CAMPUS.rocket;
  }

  protected override push(): number {
    const t = this.world.traits;
    return t.scaffold * (t.union ? 1.5 : 1) * (t.drivers ? 2 : 1) * (t.naps ? 1.5 : 1) * (this.owns('hr') ? 1.25 : 1);
  }
  protected override take(a: Address): void {
    super.take(a);
    this.next = Math.max(this.next, this.world.time + 6);
  }
  protected override lose(a: Address): void {
    super.lose(a);
    a.doorLeft = a.door * 0.35;
    this.news = `${a.name} has gone back to the old management.`;
  }

  // ------------------------------------------------------------- meetings

  /** Somebody has a quick question, in the middle of a corridor. */
  call(x?: number, y?: number): Meeting | undefined {
    const w = this.world;
    if (x === undefined || y === undefined) {
      // Wherever people are trying to get past.
      for (let n = 0; n < 30 && x === undefined; n++) {
        const i = Math.floor(w.random() * w.count);
        if (w.state[i] !== State.Search && w.state[i] !== State.CarryHome) continue;
        const near = (lines: readonly number[], v: number) => lines.reduce((p, q) => (Math.abs(q - v) < Math.abs(p - v) ? q : p));
        const [ax, ay] = [near(CITY.avenues, w.x[i]), near(CITY.streets, w.y[i])];
        const [px, py] = Math.abs(ax - w.x[i]) < Math.abs(ay - w.y[i]) ? [ax, w.y[i]] : [w.x[i], ay];
        if (Math.hypot(px, py) < 34 || !w.isKnown(px, py) || py < w.place.north + 14 || py > w.place.south - 12 || this.meetings.some((m) => Math.hypot(m.x - px, m.y - py) < 40)) continue;
        [x, y] = [px, py];
      }
    }
    if (x === undefined || y === undefined) return undefined;
    const by = this.list.filter((a) => a.state === 'ours').sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
    const t = w.traits;
    const m: Meeting = {
      id: this.count, title: AGENDAS[this.count % AGENDAS.length], x, y, until: w.time + CAMPUS.meeting * (t.email ? 0.5 : 1), seats: 0,
      room: Math.round(Math.min(150, 40 + this.taken * 4) * (t.reserve ? 0.5 : 1)), stalls: by && Math.hypot(by.x - x, by.y - y) < 75 ? by.id : -1,
    };
    this.count++;
    this.meetings.push(m);
    return m;
  }
  /** Everybody back to work. Returns how many that is. */
  adjourn(m: Meeting): number {
    const w = this.world;
    const k = this.meetings.indexOf(m);
    if (k < 0) return 0;
    this.meetings.splice(k, 1);
    this.held++;
    let n = 0;
    for (let i = 0; i < w.count; i++) {
      if (w.wait[i] <= 0 || w.state[i] === State.Inside || Math.hypot(w.x[i] - m.x, w.y[i] - m.y) > CAMPUS.table + 5) continue;
      w.wait[i] = Math.min(w.wait[i], w.random() * 1.5);
      n++;
    }
    return n;
  }
  private meet(): void {
    const w = this.world;
    for (const m of [...this.meetings]) {
      if (w.time >= m.until) {
        this.adjourn(m);
        continue;
      }
      // Anybody who walks past and makes eye contact.
      for (let i = 0; i < w.count && m.seats < m.room; i++) {
        if ((w.state[i] !== State.Search && w.state[i] !== State.CarryHome) || w.wait[i] > 1) continue;
        const dx = m.x - w.x[i];
        const dy = m.y - w.y[i];
        const d = Math.hypot(dx, dy);
        if (d > CAMPUS.table + 1 + (m.seats / m.room) * 3.5) continue;
        w.wait[i] = m.until - w.time;
        const h = d > 0.1 ? Math.atan2(dy, dx) : w.random() * Math.PI * 2;
        w.heading[i] = h;
        // Round the table, not on it.
        if (d < CAMPUS.table) {
          w.x[i] = m.x - Math.cos(h) * CAMPUS.table;
          w.y[i] = m.y - Math.sin(h) * CAMPUS.table;
        }
        m.seats++;
      }
    }
    if (!this.calendar || w.time < this.soon) return;
    const wait = 26 + w.random() * 14 - this.taken * 0.5;
    this.soon = w.time + (this.soon ? wait : 1);
    if (this.taken && this.meetings.length < Math.min(MOST, 1 + Math.floor(this.taken / 3))) this.call();
  }
  /** Staff who are in a meeting right now. */
  get stuck(): number {
    return this.meetings.reduce((n, m) => n + m.seats, 0);
  }

  // --------------------------------------------------------------- the pad
  /** Whether the crane has something on the hook. */
  get hoisting(): boolean {
    return !!this.raised && this.landed < this.lifts;
  }
  /** Whether the engines are running, on the ground. */
  get hot(): boolean {
    return this.lit !== undefined && this.world.time >= this.lit && this.world.time < this.lit + TEST.burn;
  }
  private lifts = 0;
  /** Three, two, one. */
  test(): boolean {
    if (this.ready === undefined) return false;
    this.ready = undefined;
    this.lit = this.world.time + TEST.count;
    return true;
  }
  private crane(): void {
    const { time } = this.world;
    if (this.hoisting && time >= this.raised!.at + LIFTED) {
      this.landed = this.lifts;
      const { part } = this.raised!;
      if (part < PARTS.length - 1) this.ready = time;
      this.news = part < PARTS.length - 1 ? `${PARTS[part]}: bolted on. Dr. Nova would like to test the engines.` : 'The rocket is finished. Nobody has read the manual.';
    }
    if (this.ready !== undefined && time > this.ready + TEST.patience) this.test();
    if (this.hot && this.burnt !== this.lit) {
      this.burnt = this.lit;
      this.tests++;
      const n = this.meetings.length;
      for (const m of [...this.meetings]) this.adjourn(m);
      this.soon = Math.max(this.soon, time + TEST.quiet);
      this.news = n ? `Engine test. ${n === 1 ? 'The meeting has' : `All ${n} meetings have`} ended, at a run.` : 'Engine test. Everybody is awake now.';
    }
  }
  /** The burn that everybody has already run from. */
  private burnt?: number;

  // ---------------------------------------------------------------- steps

  override step(dt: number): void {
    super.step(dt);
    if (this.world.tick % 10) return;
    this.meet();
    // Nobody walks through the walls, so whoever looks in at the door sees the whole room.
    for (const r of this.list) if (this.world.isKnown(r.dx, r.dy)) this.world.reveal(r.x, r.y, CITY.radius * 1.5);
    // Everybody can see a launch pad.
    if (this.pad) this.world.reveal(CITY.hall.x, CITY.hall.y, CITY.block * 1.7);
    const part = Math.floor(this.rocket * PARTS.length);
    this.rocket = Math.min(1, this.rocket + this.pace * dt * 10);
    const now = Math.floor(this.rocket * PARTS.length + 1e-9);
    if (now > part) {
      this.raised = { part: now - 1, at: this.world.time };
      this.lifts++;
      this.news = `${PARTS[now - 1]}: finished, and going up.`;
    }
    this.crane();
  }

  /** The old management, and anybody they can still get on the phone. */
  protected override respond(): void {
    const w = this.world;
    if (!this.alarm || !w.bugs || w.time < this.next) return;
    const busy = w.bugs.list.some((b) => b.type.boss);
    this.next = w.time + ((this.next ? 46 : 8) + w.random() * 28) * (busy ? 2 : 1) * (w.traits.shredder ? 2 : 1);
    if (!this.taken || w.bugs.evicted || w.bugs.list.filter((b) => b.type.city === 'team').length >= (busy ? 1 : Math.min(4, 1 + Math.floor(this.taken / 6)))) return;
    const able = TEAMS.filter(([, trade]) => !trade || !this.owns(trade));
    const [kind, trade] = able[Math.floor(w.random() * able.length)];
    const from = this.list.find((a) => a.trade === trade) ?? CITY.hall;
    w.bugs.dispatch(kind, from.x, from.y + CFG.mapCell * 5);
  }
}
