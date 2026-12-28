/**
 * Everything you hear. Nothing is recorded: it is all worked out on the spot, so there is nothing to download.
 * Reads the simulation and never changes it.
 */
import type { Colony } from './sim/colony';
import type { RegionId } from './sim/config';
import type { Weather } from './sim/story';

export type Cue = 'click' | 'no' | 'crumb' | 'ding' | 'hire' | 'floor' | 'memo' | 'phone' | 'offer' | 'lift' | 'stamp' | 'buyout' | 'kill' | 'scream' | 'sorted' | 'tok' | 'clunk' | 'roar' | 'launch' | 'shine' | 'catch' | 'pick' | 'job' | 'win' | 'fanfare';
/** Shortest time between two of the same, in seconds. */
const APART: Partial<Record<Cue, number>> = { kill: 0.35, scream: 0.9, tok: 0.4, click: 0.04, stamp: 0.3 };

/** What a place sounds like when nobody is doing anything: a rush of air, a hum, and something now and then. */
type Room = { air: number; loud: number; hum?: number; now?: 'bird' | 'horn' | 'drip' | 'typing' | 'radio' };
const ROOMS: Record<RegionId, Room> = {
  yard: { air: 900, loud: 0.012, now: 'bird' },
  kitchen: { air: 300, loud: 0.01, hum: 60, now: 'drip' },
  pantry: { air: 220, loud: 0.01, hum: 50 },
  street: { air: 260, loud: 0.035, now: 'horn' },
  city: { air: 320, loud: 0.045, now: 'horn' },
  country: { air: 500, loud: 0.03, now: 'horn' },
  earth: { air: 700, loud: 0.028 },
  campus: { air: 420, loud: 0.02, hum: 100, now: 'typing' },
  moon: { air: 110, loud: 0.02, hum: 45, now: 'radio' },
  space: { air: 90, loud: 0.022, hum: 40, now: 'radio' },
};
/** How shoes sound: bare feet at first, then proper shoes, then boots with no air to hear them in. */
const feet = (at: RegionId) => (at === 'moon' || at === 'space' ? { pitch: 170, q: 1.2, loud: 0.1 } : at === 'campus' ? { pitch: 1300, q: 3, loud: 0.05 } : { pitch: 4200, q: 1.5, loud: 0.03 });

/** Sixteen steps to a bar, eight bars. Chords for the left hand, and a tune that is trying its best. */
const BEAT = 60 / 104 / 2;
const CHORDS = [[48, 64, 67, 71], [45, 61, 67, 71], [50, 65, 69, 72], [43, 65, 69, 71], [48, 64, 67, 71], [45, 61, 67, 71], [50, 65, 69, 72], [43, 65, 71, 74]];
const TUNE = [
  [76, 0, 0, 79, 0, 76, 0, 0], [73, 0, 0, 76, 0, 0, 0, 0], [77, 0, 0, 81, 0, 77, 0, 0], [74, 0, 71, 0, 0, 0, 0, 0],
  [79, 0, 79, 0, 76, 0, 72, 0], [73, 0, 0, 76, 0, 79, 0, 0], [81, 0, 77, 0, 74, 0, 72, 0], [71, 0, 0, 74, 0, 0, 0, 0],
];
const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** Makes the noises. Works on any audio context, so that it can be measured without a speaker. */
export class Studio {
  readonly fx: GainNode;
  readonly room: GainNode;
  readonly hold: GainNode;
  private readonly hiss: AudioBuffer;
  private readonly air: BiquadFilterNode;
  private readonly airLoud: GainNode;
  private readonly hum: OscillatorNode;
  private readonly humLoud: GainNode;
  private readonly line: BiquadFilterNode;

  constructor(readonly ctx: BaseAudioContext) {
    const squash = ctx.createDynamicsCompressor();
    squash.threshold.value = -16;
    squash.ratio.value = 6;
    squash.connect(ctx.destination);
    const bus = (level: number, to: AudioNode = squash) => {
      const g = ctx.createGain();
      g.gain.value = level;
      g.connect(to);
      return g;
    };
    this.fx = bus(0.8);
    this.room = bus(0.8);
    // Hold music comes down a telephone.
    const top = ctx.createBiquadFilter();
    top.type = 'lowpass';
    top.frequency.value = 2600;
    top.connect(squash);
    this.line = ctx.createBiquadFilter();
    this.line.type = 'highpass';
    this.line.frequency.value = 380;
    this.line.connect(top);
    this.hold = bus(0, this.line);

    this.hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.hiss.getChannelData(0);
    for (let k = 0; k < data.length; k++) data[k] = Math.random() * 2 - 1;
    this.airLoud = bus(0, this.room);
    this.air = ctx.createBiquadFilter();
    this.air.type = 'lowpass';
    this.air.connect(this.airLoud);
    const wind = ctx.createBufferSource();
    wind.buffer = this.hiss;
    wind.loop = true;
    wind.connect(this.air);
    wind.start();
    this.humLoud = bus(0, this.room);
    this.hum = ctx.createOscillator();
    this.hum.type = 'triangle';
    this.hum.connect(this.humLoud);
    this.hum.start();
  }

  /** One note, starting `wait` seconds from now. */
  note(hz: number, wait: number, long: number, loud: number, type: OscillatorType = 'sine', to = hz, out: AudioNode = this.fx): void {
    const t = this.ctx.currentTime + wait;
    const [o, g] = [this.ctx.createOscillator(), this.ctx.createGain()];
    o.type = type;
    o.frequency.setValueAtTime(hz, t);
    if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(loud, t + Math.min(0.012, long / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + long + 0.02);
  }

  /** One puff of noise. */
  puff(hz: number, wait: number, long: number, loud: number, q = 1, side = 0, out: AudioNode = this.fx): void {
    const t = this.ctx.currentTime + wait;
    const [s, f, g, p] = [this.ctx.createBufferSource(), this.ctx.createBiquadFilter(), this.ctx.createGain(), this.ctx.createStereoPanner()];
    s.buffer = this.hiss;
    f.type = 'bandpass';
    f.frequency.value = hz;
    f.Q.value = q;
    p.pan.value = side;
    g.gain.setValueAtTime(loud, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    s.connect(f).connect(g).connect(p).connect(out);
    s.start(t, Math.random() * 1.5);
    s.stop(t + long + 0.02);
  }

  private bell(note: number, wait: number, loud: number, long = 0.9): void {
    this.note(pitch(note), wait, long, loud);
    this.note(pitch(note) * 2.76, wait, long * 0.4, loud * 0.35);
  }

  /** `up` goes from 0 to 1: how far up the ladder this was. */
  play(cue: Cue, up = 0): void {
    switch (cue) {
      case 'click':
        this.puff(2600, 0, 0.03, 1, 1.5);
        this.note(520, 0, 0.04, 0.14, 'triangle');
        break;
      case 'no':
        this.note(150, 0, 0.09, 0.22, 'triangle', 110);
        this.note(130, 0.11, 0.12, 0.22, 'triangle', 95);
        break;
      case 'crumb':
        this.note(520, 0, 0.12, 0.35, 'sine', 210);
        this.puff(1500, 0.06, 0.05, 0.4);
        break;
      case 'ding': {
        // A cash register: the drawer, then the bell, higher with every rank.
        const note = 79 + Math.round(up * 12);
        this.puff(3000, 0, 0.05, 0.3, 1.5);
        this.puff(1100, 0.05, 0.07, 0.3, 1.5);
        this.bell(note, 0.09, 0.16);
        this.bell(note + 5, 0.15, 0.12);
        break;
      }
      case 'hire':
        this.play('ding', 0.4);
        for (const [k, n] of [72, 76, 79, 84].entries()) this.note(pitch(n), 0.28 + k * 0.08, 0.3, 0.09, 'triangle');
        break;
      case 'floor':
        for (let k = 0; k < 7; k++) this.puff(350 + Math.random() * 500, k * 0.07, 0.09, 0.5, 1, Math.random() - 0.5);
        this.note(70, 0.5, 0.25, 0.4, 'sine', 45);
        this.bell(84, 0.62, 0.1);
        break;
      case 'memo':
        // The intercom.
        this.note(pitch(76), 0, 0.7, 0.13);
        this.note(pitch(72), 0.32, 1, 0.13);
        break;
      case 'phone':
        for (const ring of [0, 0.42])
          for (let k = 0; k < 7; k++) {
            this.note(1180, ring + k * 0.045, 0.04, 0.13, 'square');
            this.note(1480, ring + k * 0.045 + 0.022, 0.03, 0.06, 'triangle');
          }
        break;
      case 'offer':
        for (const [k, n] of [43, 43, 39].entries()) {
          const [wait, long] = [k * 0.32, k === 2 ? 1.6 : 0.26];
          for (const add of [0, 7, 12]) this.note(pitch(n + add), wait, long, 0.1, 'sawtooth');
        }
        break;
      case 'lift':
        this.bell(88, 0, 0.13, 1.2);
        this.puff(500, 0.25, 0.6, 0.12, 0.7);
        break;
      case 'stamp':
        this.note(140, 0, 0.14, 0.8, 'sine', 60);
        this.puff(700, 0, 0.06, 1);
        this.bell(81, 0.12, 0.07);
        break;
      case 'sorted':
        this.play('stamp');
        for (const [k, n] of [67, 72, 76].entries()) this.note(pitch(n), 0.2 + k * 0.1, 0.35, 0.1, 'triangle');
        break;
      case 'buyout':
        for (const [k, n] of [60, 64, 67, 72, 67, 72].entries())
          for (const add of [0, 4]) this.note(pitch(n + add), k * 0.14, k === 5 ? 1.4 : 0.18, 0.09, 'sawtooth');
        this.note(55, 0.7, 0.9, 0.5, 'sine', 32);
        for (let k = 0; k < 14; k++) this.bell(84 + ((k * 5) % 12), 0.9 + k * 0.06, 0.05, 0.4);
        break;
      case 'kill':
        this.puff(900, 0, 0.07, 1.1, 1);
        this.puff(2200, 0.05, 0.06, 0.8, 1);
        break;
      case 'scream': {
        const hz = 620 + Math.random() * 380;
        this.note(hz, 0, 0.12, 0.1, 'sawtooth', hz * 1.5);
        this.note(hz * 1.5, 0.11, 0.3, 0.1, 'sawtooth', hz * 0.9);
        break;
      }
      case 'shine':
        for (const [k, n] of [88, 91, 95, 100].entries()) this.bell(n, k * 0.09, 0.05, 0.8);
        break;
      case 'catch':
        for (const [k, n] of [72, 76, 79, 84, 88].entries()) this.note(pitch(n), k * 0.055, 0.22, 0.16, 'square');
        for (let k = 0; k < 8; k++) this.bell(84 + ((k * 7) % 17), 0.28 + k * 0.05, 0.05, 0.5);
        this.note(70, 0, 0.25, 0.5, 'sine', 40);
        break;
      case 'pick':
        this.note(pitch(72 + Math.round(up * 12)), 0, 0.12, 0.2, 'triangle');
        this.puff(3200, 0, 0.05, 0.4, 1);
        break;
      case 'job':
        for (const [k, n] of [79, 79, 84].entries()) this.note(pitch(n), k * 0.11, 0.09, 0.11, 'square');
        break;
      case 'win':
        for (const [k, n] of [67, 72, 76, 79].entries()) this.note(pitch(n), k * 0.08, k === 3 ? 0.5 : 0.1, 0.14, 'sawtooth');
        this.bell(91, 0.3, 0.08, 0.9);
        break;
      case 'fanfare':
        for (const [k, n] of [60, 60, 60, 67, 64, 67, 72].entries()) for (const add of [0, 7]) this.note(pitch(n + add), [0, 0.12, 0.24, 0.36, 0.6, 0.72, 0.84][k], k === 6 ? 1.1 : 0.14, 0.08, 'sawtooth');
        this.note(60, 0.84, 0.9, 0.5, 'sine', 32);
        break;
      case 'clunk':
        this.note(75, 0, 0.35, 0.8, 'sine', 40);
        this.puff(420, 0, 0.14, 1.2);
        for (const hz of [311, 466, 739]) this.note(hz, 0.02, 0.7, 0.06, 'triangle');
        for (let k = 0; k < 5; k++) this.puff(2600, 0.5 + k * 0.09, 0.04, 0.6, 2);
        break;
      case 'roar':
      case 'launch': {
        const long = cue === 'launch' ? 13 : 5;
        for (let k = 0; k < long * 5; k++) {
          const loud = Math.min(1, (k + 2) / 6) * Math.min(1, (long * 5 - k) / (cue === 'launch' ? 30 : 6));
          this.puff(110 + Math.random() * 190, k * 0.2, 0.6, 1.3 * loud, 0.7, Math.random() * 0.6 - 0.3);
          if (k % 2) this.note(46 + Math.random() * 14, k * 0.2, 0.5, 0.2 * loud, 'sawtooth', 38);
        }
        break;
      }
      case 'tok':
        this.note(pitch([72, 74, 76, 79, 81][Math.floor(Math.random() * 5)]), 0, 0.09, 0.12, 'triangle');
        break;
    }
  }

  step(at: RegionId): void {
    const { pitch: hz, q, loud } = feet(at);
    this.puff(hz * (0.7 + Math.random() * 0.6), Math.random() * 0.05, 0.02 + (at === 'campus' ? 0.015 : 0), loud * (0.4 + Math.random() * 0.6) * 6, q, Math.random() * 1.4 - 0.7, this.room);
  }

  setRoom(at: RegionId, weather: Weather, muffled: boolean): void {
    const [r, t] = [ROOMS[at], this.ctx.currentTime];
    const rain = weather === 'rain' || weather === 'flood';
    this.air.frequency.setTargetAtTime(muffled ? 140 : rain ? 3500 : r.air, t, 0.4);
    this.airLoud.gain.setTargetAtTime((rain ? 0.05 : r.loud) * (r.air < 350 && !rain ? 3 : 1.5), t, 0.6);
    this.hum.frequency.setTargetAtTime(r.hum ?? 60, t, 0.4);
    this.humLoud.gain.setTargetAtTime(r.hum ? 0.016 : 0, t, 0.6);
  }

  /** The something that happens now and then. */
  now(at: RegionId): void {
    const out = this.room;
    switch (ROOMS[at].now) {
      case 'bird': {
        const hz = 2400 + Math.random() * 1400;
        const notes = 2 + Math.floor(Math.random() * 4);
        for (let k = 0; k < notes; k++) this.note(hz, k * 0.13, 0.09, 0.02, 'sine', hz * (k % 2 ? 0.8 : 1.25), out);
        break;
      }
      case 'horn':
        for (const hz of [349, 440]) this.note(hz * (0.9 + Math.random() * 0.2), 0, 0.3, 0.014, 'sawtooth', undefined, out);
        break;
      case 'drip':
        this.note(900, 0, 0.06, 0.06, 'sine', 1700, out);
        break;
      case 'typing':
        for (let k = 0; k < 9; k++) this.puff(2400 + Math.random() * 900, k * 0.09 + Math.random() * 0.05, 0.02, 0.1, 3, 0.5, out);
        break;
      case 'radio':
        this.note(2475, 0, 0.18, 0.025, 'sine', undefined, out);
        for (let k = 0; k < 4; k++) this.puff(1400, 0.25 + k * 0.11, 0.09, 0.06, 4, 0, out);
        break;
    }
  }

  /** One half beat of hold music. */
  bar(n: number, wait: number): void {
    const [bar, k] = [Math.floor(n / 8) % 8, n % 8];
    const [bass, ...hand] = CHORDS[bar];
    const warble = 1 + 0.004 * Math.sin(n * 0.7);
    const play = (note: number, long: number, loud: number, type: OscillatorType) => this.note(pitch(note) * warble, wait, long, loud, type, undefined, this.hold);
    if (k === 0 || k === 3 || k === 4 || k === 7) play(bass + (k === 4 || k === 3 ? 7 : 0) + 12, 0.3, 0.2, 'triangle');
    if (k === 1 || k === 3 || k === 6) for (const note of hand) play(note, 0.16, 0.05, 'triangle');
    if (TUNE[bar][k]) play(TUNE[bar][k], 0.42, 0.13, 'square');
    this.puff(6000, wait, 0.03, k % 2 ? 0.05 : 0.1, 1, 0, this.hold);
  }
}

const KEY = 'queen-and-co-sound';
/** What the player is looking at. */
export type Scene = { inside: boolean; onHold: boolean; far: number; running: boolean };

const tally = (c: Colony) => {
  const w = c.world;
  return {
    ranks: Object.values(c.ranks).reduce((a, b) => a + b, 0), traits: c.traits.size, floors: c.housing, crumbs: c.crumbs, bought: c.bought, sorted: c.sorted,
    held: w.city?.taken ?? 0, kills: (w.bugs?.kills ?? 0) + (w.war?.kills ?? 0), scared: w.bugs?.list.filter((b) => b.scared && b.seen).length ?? 0, earned: c.earned,
    landed: w.campus?.landed ?? 0, tests: w.campus?.tests ?? 0, gone: Number((w.campus?.launched ?? -1) >= 0),
  };
};

export class Sound {
  on = true;
  music = true;
  private studio?: Studio;
  private ctx?: AudioContext;
  private was?: ReturnType<typeof tally>;
  private about?: Colony;
  private place?: RegionId;
  private readonly last: Partial<Record<Cue, number>> = {};
  private due = 0;
  private next = 0;
  private beat = 0;

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
      this.on = saved.on !== false;
      this.music = saved.music !== false;
    } catch {
      // No storage, no matter.
    }
  }

  set(what: 'on' | 'music', value: boolean): void {
    this[what] = value;
    try {
      localStorage.setItem(KEY, JSON.stringify({ on: this.on, music: this.music }));
    } catch {
      // It will be asked again next time.
    }
    this.wake();
  }

  /** Browsers allow no sound until the player has touched something, and may take it away again. */
  wake(): void {
    try {
      if (!this.on || document.hidden) {
        void this.ctx?.suspend().catch(() => {});
        return;
      }
      if (!this.ctx) {
        // Play along with whatever else is playing, and obey the silent switch.
        const session = (navigator as { audioSession?: { type: string } }).audioSession;
        if (session) session.type = 'ambient';
        this.ctx = new AudioContext();
        this.studio = new Studio(this.ctx);
      }
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    } catch {
      // A game with no sound is still a game.
    }
  }

  private get live(): Studio | undefined {
    return this.on && this.ctx?.state === 'running' ? this.studio : undefined;
  }

  play(cue: Cue, up = 0): void {
    const s = this.live;
    if (!s) return;
    const now = this.ctx!.currentTime;
    if (now - (this.last[cue] ?? -9) < (APART[cue] ?? 0.12)) return;
    this.last[cue] = now;
    s.play(cue, up);
  }

  /** Called a few times a second: anything that has changed since last time makes its noise. */
  watch(c: Colony, scene: Scene): void {
    const now = tally(c);
    const { was } = this;
    const same = this.about === c && this.place === c.world.region;
    this.was = now;
    this.about = c;
    this.place = c.world.region;
    if (!was || !same) return;
    if (now.bought > was.bought) this.play('buyout');
    else if (now.traits > was.traits) this.play('hire');
    else if (now.ranks > was.ranks) {
      const id = (Object.keys(c.ranks) as (keyof Colony['ranks'])[]).reduce((a, b) => (c.ranks[b] > c.ranks[a] ? b : a));
      this.play('ding', Math.min(1, c.ranks[id] / 12));
    }
    if (now.floors > was.floors) this.play('floor');
    if (now.crumbs < was.crumbs) this.play('crumb');
    if (now.held > was.held) this.play('stamp');
    if (now.landed > was.landed) this.play('clunk');
    if (now.tests > was.tests) this.play('roar');
    if (now.gone > was.gone) this.play('launch');
    if (scene.inside) return;
    if (now.kills > was.kills) this.play('kill');
    if (now.scared > was.scared) this.play('scream');
    if (now.earned > was.earned && scene.far < 90 && Math.random() < 0.3) this.play('tok');
  }

  /** Called every frame, for what never stops. */
  frame(c: Colony, scene: Scene, seconds: number): void {
    const s = this.live;
    if (!s) return;
    const { region, weather, count } = { region: c.world.region, weather: c.weather, count: c.world.count };
    const t = this.ctx!.currentTime;
    this.due -= seconds;
    if (this.due <= 0) {
      this.due = 4 + Math.random() * 9;
      if (scene.running && !scene.inside) s.now(region);
    }
    s.setRoom(region, weather, scene.inside);
    // More feet the more there are of us and the closer we look, up to what an ear can count.
    const near = Math.max(0, Math.min(1, (200 - scene.far) / 160));
    if (scene.running && Math.random() < Math.min(30, Math.sqrt(count) * 0.9) * near * (scene.inside ? 0.3 : 1) * seconds) s.step(region);

    const hold = this.music && scene.onHold;
    s.hold.gain.setTargetAtTime(hold ? 0.4 : 0, t, hold ? 0.5 : 0.15);
    if (!hold) {
      this.next = 0;
      return;
    }
    // Starts from the top every time. It always does.
    if (!this.next || this.next < t - 1) {
      this.next = t + 0.9;
      this.beat = 0;
    }
    while (this.next < t + 0.25) {
      s.bar(this.beat++, Math.max(0, this.next - t));
      this.next += BEAT;
    }
  }
}
