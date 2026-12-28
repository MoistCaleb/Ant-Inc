import { Party } from './party';
import { GOLD, JOB } from './sim/extras';
import { BIGGER, buyer, BUYERS, seller, HAGGLE, HAGGLES, HEADS, PRYING } from './sim/bids';
import { DOCKS, SUPPLY } from './sim/supply';
import { LESSON, LESSONS, TROUBLES } from './sim/trouble';
import './style.css';
import { RANKS, TRAITS, type RankId, type TraitId } from './sim/abilities';
import { Colony, EGG_COST, isDoor, MOVE_COST, NAP, RESTED } from './sim/colony';
import { CRAFTS, MANAGERS, PERK, SUITED, UNSUITED, WANTS } from './sim/managers';
import { CFG, COUNTRY, MOON, SPACE, type RegionId } from './sim/config';
import { CONTINENTS } from './sim/earth';
import type { Address } from './sim/city';
import { State } from './sim/world';
import { BEATS, beatIndex, introducedBy, type Beat } from './sim/story';
import { WAR } from './sim/war';
import { BUGS } from './sim/bugs';
import { headline, sharePrice } from './news';
import { View } from './render/view';
import { portrait } from './portrait';
import { road } from './sim/road';
import { NAPS, NIGHT, nightAt } from './report';
import { Sound } from './sound';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const SAVE_KEY = 'queen-and-co';
/** The run before this one, for anybody who changes their mind. */
const LAST_KEY = 'queen-and-co-last';
const canvas = $<HTMLCanvasElement>('view');
const note = $('note');
let noteTimer = 0;
function say(text: string, ms = 4500): void {
  note.textContent = text;
  note.classList.remove('off');
  clearTimeout(noteTimer);
  noteTimer = window.setTimeout(() => note.classList.add('off'), ms);
}

const party = new Party();

const press = (b: HTMLElement, on: boolean) => b.setAttribute('aria-pressed', String(on));
const pressed = (b: HTMLElement) => b.getAttribute('aria-pressed') === 'true';

function fmt(n: number): string {
  if (n < 10 && n % 1 > 0.049) return n.toFixed(1);
  if (n < 10000) return Math.floor(n).toLocaleString();
  const units = ['K', 'M', 'B', 'T', 'Q', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  if (n >= 1e36) return n.toExponential(1).replace('+', '');
  let u = -1;
  while (n >= 1000 && u < units.length - 1) {
    n /= 1000;
    u++;
  }
  return `${n < 100 ? (Math.floor(n * 10) / 10).toFixed(1) : Math.floor(n)}${units[u]}`;
}

/** For numbers worth saying out loud: a one and this many noughts. */
const sizeName = (noughts: number) => {
  const name = ['thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'][noughts / 3 - 1];
  return name ? `One ${name}` : fmt(10 ** noughts);
};

function duration(s: number): string {
  const m = Math.floor(s / 60);
  if (m < 1) return `${Math.floor(s)} seconds`;
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'}`;
  const h = Math.floor(m / 60);
  return `${h} hour${h === 1 ? '' : 's'}${m % 60 ? ` ${m % 60} min` : ''}`;
}

const encode = (c: Colony) => btoa(JSON.stringify(c.save(Date.now())));
/** For copying by hand: everything but the trails, which would make it far too long. */
const encodeShort = (c: Colony) => {
  const d = c.save(Date.now());
  return btoa(JSON.stringify({ ...d, crew: undefined, front: d.front && { ...d.front, crew: undefined } }));
};
function decode(code: string): { colony: Colony; at: number } | undefined {
  try {
    const data = JSON.parse(atob(code.trim()));
    const colony = Colony.load(data);
    return colony && { colony, at: Number(data.at) };
  } catch {
    return undefined;
  }
}
/** Storage can be missing or refused. The game must play on without it. */
function store(value: string, key = SAVE_KEY): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
function recall(key = SAVE_KEY): string {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function price(el: HTMLElement, have: number, cost: number): void {
  const can = have >= cost;
  el.classList.toggle('can', can);
  el.setAttribute('aria-disabled', String(!can));
  el.style.setProperty('--p', String(Math.min(1, have / cost)));
}

/** What each place is called, and how to say that somebody is in it. */
const WHERE: Record<RegionId, [string, string]> = {
  yard: ['The yard', 'in the yard'], kitchen: ['The kitchen', 'in the kitchen'], pantry: ['The pantry', 'in the pantry'], street: ['The Street', 'on the Street'], city: ['The City', 'in the City'],
  country: ['Antmerica', 'in Antmerica'], earth: ['The Earth', 'on Earth'], campus: ['The office', 'at the office'], moon: ['The Moon', 'on the Moon'], space: ['Space', 'out in space'],
};
/** What it is like to go back. */
const BACK: Partial<Record<RegionId, string>> = {
  yard: 'Back in the yard. This is the hole. It is smaller than you remember.',
  kitchen: 'Back in the kitchen. The floor has been swept, by us.',
  pantry: 'Back in the pantry. It still smells of vanilla.',
  street: 'Back on the Street. People cross the road when they see you, to say hello.',
  city: 'Back in the City. The rent has gone up. Well done.',
  country: 'Back in Antmerica. You are still ahead in the polls. There is nobody else in them.',
  earth: 'Back on the Earth. It looks bigger from up there.',
  campus: 'Back in the office. The meeting you left is still going on.',
  moon: 'Back on the Moon. Somebody has been at the cheese. It was us.',
};
/** For the middle of a sentence. Names keep their capital. */
const lower = (s: string) => (/^The Moon/.test(s) ? s.replace('The', 'the') : s[0].toLowerCase() + s.slice(1));
/** Whether supply lines were open when last painted. */
let traded: boolean | undefined;
const percent = (v: number) => `${(v * 100).toFixed(1).replace('.0', '')}%`;
const SHOUTS = ['AAAH!', 'NOPE', 'They have HATS', 'Not today', 'Take Gary!', 'I have a meeting!', 'HELP', 'Is that a briefcase?', 'My lunch!', 'Run, Denise!'];

function boot(): void {
  const view = new View(canvas);
  let colony!: Colony;
  const sound = new Sound();
  // Only the screenshot build ever stops the clock.
  let speed = 1;

  const start = (c: Colony) => {
    colony = c;
    traded = undefined;
    c.onMemo = bring;
    c.onPerk = () => {
      const b = perkMemo();
      if (b) bring(b);
    };
    c.onBid = () => {
      seenBid = -1;
      bring(bidMemo());
    };
    c.onTrouble = (at, over) => {
      const t = TROUBLES[at]!;
      if (!over) sound.play('phone');
      else if (over.ours) sound.play('sorted');
      if (!over) say(`${t.call} Divisions pay ${Math.round(colony.toll * 100)}% less, and goods stop moving through there, until it is sorted out.`, 9000);
      else if (over.ours) say(`${t.done} A bonus of ${fmt(over.food)} food${c.sorted <= LESSONS ? `, and divisions pay ${Math.round(LESSON * 100)}% more for good` : ''}.${c.bid && c.sorted - c.bid.sorted <= HAGGLES ? ` ${buyer(c.bought).firm} is now ${Math.round(HAGGLE * 100 * (c.sorted - c.bid.sorted))}% off.` : ''}`, 9000);
      else say(`${BEATS[beatIndex(c.managers[at]!)].who.name} has dealt with it: ${lower(t.title)}. No bonus, but no trip either.`, 7000);
      paint();
    };
    c.onMove = () => {
      sound.play('lift');
      using = undefined;
      follow(false);
      if (view.inside) look(false);
      openDept('');
      view.load(c);
      view.resetCamera();
      const { scene } = c;
      if (scene) view.watch(scene);
      say(scene ? TROUBLES[c.world.region]!.text : c.visiting ? BACK[c.world.region] ?? 'Everybody here was sure you had forgotten.' : c.returned ? `Back at head office. ${WHERE[c.world.region][0]} did not notice you had gone.` : c.world.space ? 'Welcome to space. Legal has folded it. Tap a world to send everybody there.' : c.world.moon ? 'Welcome to the Moon. It is cheese. Tap a crater to send everybody there.' : c.world.campus ? 'Welcome to the office. Everybody is on two legs. Tap a meeting to break it up.' : c.world.earth ? 'Welcome to the Earth. One ant on screen is now 10 million of us.' : c.world.country ? 'Welcome to Antmerica. One ant on screen is now 100,000 of us.' : c.world.city ? 'Welcome to the City. One ant on screen is now a squad of 100.' : c.world.region === 'street' ? 'Welcome to the Street. Lunch has legs out here.' : c.world.region === 'pantry' ? 'Welcome to the pantry. Something smells of vanilla.' : 'Welcome to the kitchen. Mind the gap.', 7000);
    };
    waiting = undefined;
    closeMemo();
    openDept('');
    using = undefined;
    view.load(c);
    follow(false);
    $<HTMLInputElement>('diggers').value = String(Math.round(c.diggers * 100));
    paint();
  };
  // ------------------------------------------------------- departments
  /** Whoever is being chased already, or leaning on something of ours, or simply closest. */
  const threat = () => {
    const w = colony.world;
    const at = w.city?.siege(0, 0);
    return w.strike ?? (at && w.bugs?.besieger(at.id, at.x, at.y)) ?? w.bugs?.threat(0, 0);
  };
  const the = (b: { type: { name: string; boss?: unknown } }) => (b.type.boss ? b.type.name : b.type.name.replace(/^The |^/, 'the '));
  type Dept = 'nest' | 'team' | 'yard' | 'guard';
  const TITLES: Record<Dept, string> = { nest: 'Nest', team: 'Department heads', yard: 'The yard', guard: 'Security' };
  const titleOf = (d: Dept) => (d === 'yard' ? colony.world.space ? 'Space' : `The ${colony.world.place.name}` : TITLES[d]);
  let dept: Dept | '' = '';
  const deptButtons = [...document.querySelectorAll<HTMLButtonElement>('#dock [data-dept]')];
  const openDept = (d: Dept | '') => {
    dept = d;
    $('sheet').hidden = !d;
    document.body.classList.toggle('open', !!d);
    if (d) $('sheetTitle').textContent = titleOf(d);
    for (const s of document.querySelectorAll<HTMLElement>('#sheet > section')) s.hidden = s.dataset.dept !== d;
    for (const b of deptButtons) b.setAttribute('aria-expanded', String(b.dataset.dept === d));
    $('sheet').scrollTop = 0;
  };
  for (const b of deptButtons)
    b.addEventListener('click', () => {
      openDept(dept === b.dataset.dept ? '' : (b.dataset.dept as Dept));
      if (dept && innerWidth <= 760) closeMemo();
      paint();
    });
  $('sheetClose').addEventListener('click', () => openDept(''));

  const dutyButtons = [...document.querySelectorAll<HTMLButtonElement>('#duty button')];
  const useButtons = [...document.querySelectorAll<HTMLButtonElement>('#use button')];
  const cargoButtons = [...document.querySelectorAll<HTMLButtonElement>('#manifest button')];
  const wanted = Object.values(BUGS).map((t) => {
    const el = document.createElement('details');
    const top = document.createElement('summary');
    top.append(Object.assign(document.createElement('b'), { textContent: t.name }), Object.assign(document.createElement('small'), { textContent: t.species }));
    el.append(top, Object.assign(document.createElement('p'), { textContent: t.how }), Object.assign(document.createElement('p'), { textContent: `True story: ${t.fact}` }));
    return { t, el };
  });
  /** What taking an address is good for, besides rent. */
  const PERKS: Partial<Record<Address['trade'], string>> = { fire: 'No more fire engines', police: 'No more riot squads', tv: 'No more helicopter', exchange: 'Doubles all rent', print: 'No more photocopier', legal: 'No more lawyers', it: 'No more drones', accounts: 'Every department pays half as much again', research: 'The rocket goes up half as fast again', hr: 'A quarter more pressure on every department', farm: 'Campaigns at half price', fort: 'No more tanks', air: 'No more crop dusters', ice: 'A quarter more pressure on every crust', dish: 'No more satellites', garage: 'No more rovers', dairy: 'Every crater pays half as much again', hangar: 'No more visitors in saucers', depot: 'No more parcels', planet: 'A planet, so it pays double' };
  /** Which world of ours the player is finding a purpose for. */
  let using: number | undefined;
  const USE_NAMES = ['Mine', 'Shipyard', 'Fort'];
  const USE_NOTES = ['Pays in full.', `Pays half. Everybody lands ${Math.round(SPACE.yard * 100)}% faster for each shipyard.`, 'Pays half. It and its neighbours hold out three times as long.'];
  const putTo = (a: Address, use: number) => {
    if (colony.world.space?.assign(a, use)) say(`${a.name} is now a ${USE_NAMES[use].toLowerCase()}. ${USE_NOTES[use]}`);
    using = undefined;
    paint();
    save();
  };
  const catchComet = () => {
    const { space } = colony.world;
    if (!space?.grab()) return;
    say(`Caught a comet. Mostly ice, partly lunch: ${fmt(space.bounty)} food.`);
    paint();
  };
  const perk = (a: Address) => (colony.world.country ? (a.trade === 'tv' ? 'Everyone likes us more' : a.trade === 'exchange' ? 'All tax up by half' : PERKS[a.trade]) : PERKS[a.trade]);
  const w0 = (n: number) => (n ? `half, ${fmt(n)} a second` : 'nothing');
  /** How far along an address is, for its bar. */
  const left = (a: Address) => (a.threat ? a.hold : a.state === 'open' ? colony.world.city!.inside(a) : (colony.world.country?.approach === 'campaign' || (a.poll > 0.02 && a.doorLeft > a.door * 0.98)) && a.state !== 'ours' ? a.poll / (colony.world.traits.quorum ? 0.6 : 1) : a.state === 'ours' ? 1 : a.doorLeft / a.door);
  const heads = new Map<number, HTMLElement>();
  const lots = new Map<number, HTMLButtonElement>();
  const humans = (lots: number) => (lots < 50 ? `${lots * 20} million` : `${(lots / 50).toFixed(1).replace('.0', '')} billion`);
  const send = (a: Address) => {
    const { country, earth, moon, space } = colony.world;
    if (space) {
      if (a.state === 'ours') {
        if (!a.threat && space.charter) {
          using = a.id;
          note.classList.add('off');
          paint();
          return;
        }
        return say(`${a.name} is ours. ${a.threat ? 'Somebody is leaning on it.' : `It pays ${fmt(space.worth(a))} food a second.`}`);
      }
      if (!space.pick(a)) return say(`${a.name} is too far to throw a crate. Take somewhere closer first${w1('wings') ? '' : ', or send somebody with wings'}.`);
      say(`Everybody to ${a.name}. ${PERKS[a.trade] ?? `Worth ${fmt(space.worth(a, 0))} a second`}.`);
      paint();
      return;
    }
    if (moon) {
      const night = moon.dark(a) && !w1('moonlight');
      if (a.state === 'ours') return say(`${a.name} is ours. ${a.threat ? 'Somebody is leaning on it.' : `It pays ${fmt(moon.worth(a))} food a second${night ? ', less than half, because it is dark' : ''}.`}`);
      if (!moon.pick(a)) return say(`${a.name} is too far to reach on one breath. Take somewhere closer first${w1('bubble') ? '' : ', or bring more air'}.`);
      say(`Everybody to ${a.name}. ${PERKS[a.trade] ?? `Worth ${fmt(moon.worth(a))} a second${night ? ', and more by day' : ''}`}.${night ? ' It is night there, so this will be slow.' : ''}`);
      paint();
      return;
    }
    if (earth) {
      const c = CONTINENTS[earth.on[a.id]];
      if (a.state === 'ours') return say(`${a.name} is ours. ${humans(a.votes)} humans, ${fmt(earth.pays(a) * colony.grown)} food a second.`);
      if (!earth.pick(a)) return say(c.name === 'Ant-arctica' && !colony.traits.has('antifreeze') ? 'Too cold. Nobody lands on Ant-arctica without a coat.' : `${a.name} is too far for a landing party. Take somewhere closer first.`);
      say(`Everyone to ${a.name}: ${humans(a.votes)} humans.${earth.cold(a.y) && !colony.traits.has('antifreeze') ? ' It is winter there, so this will be slow.' : ''}`);
      paint();
      return;
    }
    if (country) {
      if (a.state === 'ours') return say(a.cut ? `${a.name} is ours, but no road of ours reaches it, so it pays ${w0(country.pays(a) * colony.grown)}.` : `${a.name} is ours. ${a.votes} votes, ${fmt(country.pays(a))} food a second.`);
      if (!country.pick(a)) return say(`No road of ours goes to ${a.name} yet. Take somewhere next to it first.`);
      say(`${country.approach === 'march' ? 'Marching on' : 'Campaigning in'} ${a.name}: ${a.votes} votes${perk(a) ? `. ${perk(a)}` : ''}.`);
      paint();
      return;
    }
    const { campus } = colony.world;
    if (campus) {
      if (a.state === 'ours') return say(`${a.name} is ours. ${campus.busy(a) ? `It is worth ${fmt(campus.worth(a))} food a second.` : 'It is in a meeting. Tap the table to end it.'}`);
      campus.pick(a);
      say(`Everybody to ${a.name}. ${PERKS[a.trade] ?? `Worth ${fmt(campus.worth(a))} a second`}.`);
      paint();
      return;
    }
    if (a.state === 'ours') return say(`${a.name} is ours. It pays ${fmt(a.rent * colony.grown)} food a second.`);
    colony.world.city!.pick(a);
    say(`Squads sent to ${a.name}. ${PERKS[a.trade] ?? `Rent ${fmt(a.rent * colony.grown)} a second`}.`);
    paint();
  };
  const w1 = (t: TraitId) => colony.traits.has(t);
  const lot = (a: Address) => {
    let el = lots.get(a.id);
    if (!el) {
      el = document.createElement('button');
      el.className = 'lot';
      el.append(document.createElement('b'), document.createElement('small'), document.createElement('i'));
      el.addEventListener('click', () => {
        const now = colony.world.city?.list[a.id];
        if (now) send(now);
      });
      lots.set(a.id, el);
    }
    const [name, note, bar] = el.children as unknown as HTMLElement[];
    const { city } = colony.world;
    name.textContent = a.name;
    const { country, earth } = colony.world;
    const { campus, moon, space } = colony.world;
    if (space) {
      note.textContent = a.threat ? 'Being taken back' : `${a.state === 'open' ? 'Landed, moving in' : !space.reachable(a) ? 'Too far to throw a crate' : city!.target === a ? 'Landing on it' : 'Not ours yet'}. ${PERKS[a.trade] ?? `Worth ${fmt(space.worth(a, 0))}/s`}`;
    } else if (moon) {
      note.textContent = a.threat ? 'Being taken back' : `${a.state === 'open' ? 'Crust open, digging it out' : !moon.reachable(a) ? 'Too far on one breath' : city!.target === a ? 'Drilling' : 'Crust on'}. ${PERKS[a.trade] ?? `Worth ${fmt(moon.worth(a))}/s`}${moon.dark(a) ? '. Night' : ''}`;
    } else if (campus) {
      note.textContent = a.threat ? 'Being taken back' : `${a.state === 'open' ? 'Old staff being shown out' : city!.target === a ? 'Being restructured' : 'Old management'}. ${PERKS[a.trade] ?? `Worth ${fmt(campus.worth(a))}/s`}`;
    } else if (earth) {
      const cold = earth.cold(a.y);
      note.textContent = a.threat ? 'Being taken back' : `${humans(a.votes)} humans. ${a.state === 'open' ? 'Borders open, emptying' : !earth.reachable(a) ? (earth.on[a.id] === 6 && !w1('antifreeze') ? 'Too cold without a coat' : 'Too far to land yet') : earth.target === a ? 'At the border now' : `${fmt(a.rent * colony.grown)}/s`}${cold ? '. Winter' : ''}`;
    } else if (country) {
      const here = city!.target === a;
      note.textContent = a.threat ? 'Being taken back' : a.cut ? `Cut off. Pays ${w0(country.pays(a) * colony.grown)}` : `${a.votes} votes. ${a.state === 'open' ? 'Gates open, emptying' : !country.reachable(a) ? 'No road of ours yet' : here ? (country.approach === 'march' ? 'Marching on it' : `Campaigning, ${Math.floor((a.poll / country.quorum) * 100)}% there`) : a.poll > 0.02 ? `${Math.floor((a.poll / country.quorum) * 100)}% won over` : `${fmt(a.rent * colony.grown)}/s`}${perk(a) ? `. ${perk(a)}` : ''}`;
    } else note.textContent = a.threat ? 'Being taken back' : `${a.state === 'open' ? 'Doors open, emptying' : city!.target === a ? 'Squads at the door' : 'Locked'}. ${PERKS[a.trade] ?? `Rent ${fmt(a.rent * colony.grown)}/s`}`;
    bar.style.setProperty('--p', String(left(a)));
    el.setAttribute('aria-pressed', String(city!.target === a));
    return el;
  };
  const worldRows = new Map<number, { el: HTMLElement; name: HTMLElement; pay: HTMLElement; buttons: HTMLButtonElement[] }>();
  /** A world of ours in the list, with its purpose. An id of -1 is all of them at once. */
  const worldRow = (id: number) => {
    let row = worldRows.get(id);
    if (!row) {
      const el = Object.assign(document.createElement('div'), { className: 'world' });
      const top = el.appendChild(document.createElement('p'));
      const [name, pay] = ['b', 'small'].map((t) => top.appendChild(document.createElement(t)));
      const group = el.appendChild(document.createElement('div'));
      group.setAttribute('role', 'group');
      const buttons = USE_NAMES.map((word, use) => {
        const b = group.appendChild(Object.assign(document.createElement('button'), { textContent: word }));
        b.addEventListener('click', () => {
          const { space } = colony.world;
          if (!space) return;
          if (id >= 0) return putTo(space.list[id], use);
          for (const a of space.list) space.assign(a, use);
          say(`Every world of ours is now a ${word.toLowerCase()}. ${USE_NOTES[use]}`);
          paint();
          save();
        });
        return b;
      });
      worldRows.set(id, (row = { el, name, pay, buttons }));
      group.setAttribute('aria-label', id < 0 ? 'What every world is for' : `What ${colony.world.space!.list[id].name} is for`);
    }
    const space = colony.world.space!;
    const a = space.list[id];
    row.name.textContent = a ? a.name : 'All of our worlds';
    row.pay.textContent = a ? `${fmt(space.worth(a))}/s` : '';
    row.buttons.forEach((b, use) => press(b, a ? space.uses[id] === use : space.taken > 0 && space.count(use) === space.taken));
    return row.el;
  };
  /** What a world of ours is for, and whether anything is going past. */
  const paintOrders = () => {
    const { space } = colony.world;
    $('comet').hidden = !space?.streak;
    const { campus: pad } = colony.world;
    $('test').hidden = !pad || (pad.ready === undefined && !pad.hoisting);
    if (pad) $('test').textContent = pad.hoisting ? 'Watch it go up' : 'Test the engines';
    const a = using === undefined ? undefined : space?.list[using];
    if (a?.state !== 'ours') using = undefined;
    $('use').hidden = using === undefined;
    if (using === undefined || !space || !a) return;
    const now = space.uses[a.id];
    $('useName').textContent = `What is ${a.name} for?`;
    for (const b of useButtons) press(b, Number(b.dataset.use) === now);
    $('useNote').textContent = `${USE_NOTES[now]} ${fmt(space.worth(a))} food a second now.`;
  };
  /** What the station is bringing, and when. */
  const paintStation = () => {
    const { moon } = colony.world;
    $('manifest').hidden = !moon?.shuttle;
    if (!moon?.shuttle) return;
    const rails = moon.track && moon.rail < MOON.rails;
    // With no more rail to bring, the station sends lunch instead.
    const sends = moon.manifest === 2 && !rails ? 1 : moon.manifest;
    for (const b of cargoButtons) {
      press(b, Number(b.dataset.cargo) === sends);
      if (b.dataset.cargo === '2') b.hidden = !rails;
    }
    const falling = moon.capsules.some((c) => !c.landed);
    $('nextCapsule').textContent = falling ? 'Capsule coming down' : `Next capsule in ${Math.ceil(moon.wait)}s`;
  };
  const paintYard = () => {
    const w = colony.world;
    $('chartedOf').textContent = w.space ? 'of space charted' : `of the ${w.place.name} charted`;
    $('yardName').textContent = w.place.name[0].toUpperCase() + w.place.name.slice(1);
    $('dividend').hidden = !colony.dividend;
    $('dividend').textContent = `${w.space ? 'The Moon, and the Earth under it, send' : w.moon ? 'The Earth, all of it, sends' : w.campus ? 'The rest of the Earth, and everything before it, sends' : w.earth ? 'Antmerica, the City, the Street, the House and the yard send' : w.country ? 'The City, the Street, the House and the yard send' : w.city ? 'The Street, the House and the yard send' : w.region === 'street' ? 'Everything indoors, and the yard, sends' : w.region === 'pantry' ? 'The yard and the kitchen send' : "Linda's yard division sends"} ${fmt(colony.paid)} food every second.`;
    $('chart').hidden = colony.chart.length < 2;
    const { trouble, handling } = colony;
    const bad = trouble && TROUBLES[trouble.at]!;
    $('troubleNews').hidden = !bad;
    if (bad) {
      const boss = colony.managers[trouble.at];
      $('troubleNews').textContent = `${bad.title}. ${trouble.at === w.region ? 'You are on it' : handling ? `${BEATS[beatIndex(boss!)].who.name} is on it, about ${Math.max(1, Math.ceil((handling * (1 - trouble.work)) / 60))} min to go` : 'Nobody is on it: go yourself, or put a manager there'}. Divisions pay ${Math.round(colony.toll * 100)}% less meanwhile.`;
    } else if (colony.sorted) {
      $('troubleNews').hidden = false;
      $('troubleNews').textContent = `No trouble anywhere. ${colony.sorted} sorted out in person, so divisions pay ${Math.round(Math.min(LESSONS, colony.sorted) * LESSON * 100)}% more.`;
    }
    $('troubleGo').hidden = !trouble || trouble.at === w.region;
    $('troubleNews').classList.toggle('bad', !!bad);
    const { trading } = colony;
    if (trading && traded === false) say('Your places can send each other goods now. See the supply lines on the org chart.', 9000);
    traded = trading;
    $('supplyNews').hidden = !trading;
    $('straighten').hidden = !trading || !Object.keys(colony.routes).length;
    if (trading) {
      const cut = bad ? colony.supplyWith() - colony.supply : 0;
      $('supplyNews').textContent = `Supply lines add ${percent(colony.supply)} to what divisions pay.${cut > 0.0005 ? ` Trouble is holding up another ${percent(cut)}.` : ''} Goods are worth more each time they pass through a place that wants them, on the way to head office. Each place can take in ${DOCKS} kinds. Trouble at one stops everything going through it.`;
    }
    const list = $('chartPlaces');
    while (list.children.length < colony.chart.length) {
      const row = document.createElement('div');
      row.innerHTML = '<i></i><button><b></b><small></small></button><select></select><label><span></span><select></select></label>';
      const at = () => row.dataset.region as RegionId;
      row.children[1].addEventListener('click', () => {
        if (colony.visit(at())) store(encode(colony));
      });
      const pick = row.children[2] as HTMLSelectElement;
      pick.addEventListener('change', () => {
        if (!colony.appoint(at(), pick.value || undefined)) return;
        const who = BEATS[beatIndex(pick.value)]?.who;
        const craft = CRAFTS[MANAGERS[pick.value]];
        const fit = MANAGERS[pick.value] === WANTS[at()];
        say(who ? `${who.name} now runs ${WHERE[at()][0].replace('The', 'the')}. ${fit ? 'Just the right person' : 'Not really their line of work'}: divisions pay ${Math.round((fit ? SUITED : UNSUITED) * 100)}% more, and everybody gets ${Math.round(PERK * 100)}% ${craft.effect}.` : `Nobody runs ${WHERE[at()][0].replace('The', 'the')} now. It has not noticed yet.`, 6000);
        paint();
      });
      const line = row.children[3].children[1] as HTMLSelectElement;
      line.addEventListener('change', () => {
        const [from, to] = [at(), line.value as RegionId];
        const was = colony.supply;
        if (!colony.send(from, to)) return;
        const now = colony.supply;
        const place = WHERE[to][0].replace('The', 'the');
        say(`${SUPPLY[from].good[0].toUpperCase() + SUPPLY[from].good.slice(1)} now goes to ${to === colony.office ? 'head office' : place}${to === colony.office ? '' : SUPPLY[to].wants.includes(from) ? ', which wants it' : ', which has no idea what to do with it'}. Supply lines ${Math.abs(now - was) < 1e-6 ? 'still add' : now > was ? 'now add' : 'only add'} ${percent(now)}.`, 6000);
        line.blur();
        paint();
      });
      list.append(row);
    }
    // Newest at the top, the first hole at the bottom.
    const places = [...colony.chart].reverse();
    [...list.children].forEach((el, k) => {
      const row = el as HTMLElement;
      const id = places[k];
      row.hidden = !id;
      if (!id) return;
      row.dataset.region = id;
      const [face, go, pick, lane] = row.children as unknown as [HTMLElement, HTMLButtonElement, HTMLSelectElement, HTMLElement];
      go.children[0].textContent = WHERE[id][0];
      go.children[1].textContent = id === colony.office ? 'Head office' : id === w.region ? 'You are here' : trouble?.at === id ? 'Trouble! Go and sort it out' : 'Go and see';
      row.classList.toggle('bad', trouble?.at === id);
      go.setAttribute('aria-pressed', String(id === w.region));
      const boss = id === colony.office ? 'start' : colony.managers[id] ?? '';
      if (face.dataset.who !== boss) {
        face.dataset.who = boss;
        face.innerHTML = boss ? portrait(BEATS[beatIndex(boss)].who) : '';
      }
      lane.hidden = !trading || id === colony.office;
      if (!lane.hidden) {
        const line = lane.children[1] as HTMLSelectElement;
        const wants = SUPPLY[id].wants.filter((k) => places.includes(k)).map((k) => SUPPLY[k].good);
        lane.children[0].textContent = wants.length ? `Wants ${wants.join(' and ')}` : 'Wants nothing we make yet';
        const open = places.filter((k) => k !== id).map((k) => ({ k, bar: colony.barred(id, k), keen: k !== colony.office && SUPPLY[k].wants.includes(id) }));
        open.sort((a, b) => Number(b.k === colony.office) - Number(a.k === colony.office) || Number(b.keen) - Number(a.keen));
        const key = open.map((o) => `${o.k}${o.bar ?? ''}`).join();
        if (line.dataset.key !== key && document.activeElement !== line) {
          line.dataset.key = key;
          line.setAttribute('aria-label', `Where ${WHERE[id][0].replace('The', 'the')} sends its ${SUPPLY[id].good}`);
          line.replaceChildren(...open.map((o) => {
            const it = new Option(`${SUPPLY[id].good[0].toUpperCase() + SUPPLY[id].good.slice(1)} to ${o.k === colony.office ? 'head office' : WHERE[o.k][0].replace('The', 'the')}${o.bar === 'full' ? ' (full)' : o.bar ? ' (goes in a circle)' : o.keen ? ' (wants it)' : ''}`, o.k);
            it.disabled = !!o.bar;
            return it;
          }));
        }
        if (document.activeElement !== line) line.value = colony.routes[id] ?? colony.office;
      }
      pick.hidden = id === colony.office || !colony.candidates.length;
      if (pick.hidden) return;
      // Everybody free, and whoever is here now. Those who suit the place come first.
      const busy = new Set(Object.values(colony.managers));
      const free = colony.candidates.filter((c) => !busy.has(c) || c === boss).sort((a, b) => Number(MANAGERS[b] === WANTS[id]) - Number(MANAGERS[a] === WANTS[id]));
      const key = free.join();
      if (pick.dataset.key !== key && document.activeElement !== pick) {
        pick.dataset.key = key;
        pick.setAttribute('aria-label', `Manager of ${WHERE[id][0]}`);
        const name = (c: string) => `${BEATS[beatIndex(c)].who.name}, ${CRAFTS[MANAGERS[c]].name.toLowerCase()}`;
        pick.replaceChildren(new Option(`Wants ${CRAFTS[WANTS[id]].name.toLowerCase()}`, ''), ...free.map((c) => new Option(name(c), c)));
      }
      if (document.activeElement !== pick) pick.value = boss;
    });
    if (colony.visiting) $('dividend').textContent = `Head office and everywhere else send ${fmt(colony.elsewhere)} food every second.`;
    $('charted').textContent = `${Math.floor(w.explored * 100)}%`;
    $('surveyNews').textContent = w.survey ? 'A survey party is out in the mist.' : w.space ? 'Tap any misty space to send a survey party. Tap a world to send everybody there.' : w.moon ? 'Tap any misty ground to send a survey party. Tap a crater to send everybody there.' : w.campus ? 'Tap any misty ground to send a survey party. Tap a department to take it over next, or a meeting to end it.' : w.earth ? 'Tap any misty ground to send a survey party. Tap a country to send everyone there.' : w.country ? 'Tap any misty ground to send a survey party. Tap a city to go there next.' : w.city ? 'Tap any misty ground to send a survey party. Tap a building to send the squads there.' : w.region === 'street' ? 'Tap any misty ground to send a survey party. Staff only chase humans on ground they know.' : 'Tap any misty ground to send a survey party. Food never grows back, and the big piles are far out.';
    const { bugs, strike, city } = w;
    $('holdings').hidden = !city;
    const { country } = w;
    $('approach').hidden = !country;
    $('duty').hidden = !w.campus?.pad || w.campus.rocket >= 1;
    for (const b of dutyButtons) press(b, Number(b.dataset.duty) === (w.campus?.duty ?? 0));
    paintStation();
    paintOrders();
    if (w.space) {
      const { space } = w;
      $('held').textContent = String(space.taken);
      $('heldOf').textContent = `of ${space.list.length} worlds are ours`;
      const many = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
      $('rent').textContent = `Planets: ${space.planets} of 7. Profit: ${fmt(space.rent * colony.grown)} food every second.${space.charter ? ` ${many(space.count(1), 'shipyard')} and ${many(space.count(2), 'fort')}.` : ''}${space.comets ? ` ${many(space.caught, 'comet')} caught.` : ''}`;
      const open = space.list.filter((a) => w.isKnown(a.dx, a.dy) && (a.state !== 'ours' || a.threat));
      const rank = (a: Address) => (a.threat ? 0 : a === space.target ? 1 : space.reachable(a) ? 2 : 3);
      const rows = open.sort((a, b) => rank(a) - rank(b) || a.id - b.id).map((a) => lot(a) as HTMLElement);
      const own = space.charter ? space.list.filter((a) => a.state === 'ours' && !a.threat) : [];
      if (own.length > 1) rows.push(worldRow(-1));
      fill($('addresses'), [...rows, ...own.map((a) => worldRow(a.id))]);
    } else if (w.moon) {
      const { moon } = w;
      $('held').textContent = String(moon.taken);
      $('heldOf').textContent = `of ${moon.list.length} craters are ours`;
      const dark = moon.list.filter((a) => a.state === 'ours' && moon.dark(a)).length;
      const night = !dark ? '' : w1('moonlight') ? ` ${dark} on the night shift, at full pay.` : ` ${dark} in the dark, paying less than half.`;
      $('rent').textContent = `Cheese: ${fmt(moon.rent * colony.grown)} food every second.${night}${moon.track ? moon.rail >= MOON.rails ? ' The launch rail is finished.' : ` Launch rail: ${moon.rail} of ${MOON.rails} lengths.` : ''}`;
      const open = moon.list.filter((a) => w.isKnown(a.dx, a.dy) && (a.state !== 'ours' || a.threat));
      const rank = (a: Address) => (a.threat ? 0 : a === moon.target ? 1 : moon.reachable(a) ? 2 : 3);
      fill($('addresses'), open.sort((a, b) => rank(a) - rank(b) || a.id - b.id).map((a) => lot(a)));
    } else if (country) {
      press($('marchOn'), country.approach === 'march');
      press($('campaign'), country.approach === 'campaign');
      $('held').textContent = String(country.votes);
      $('heldOf').textContent = `votes of 538. ${COUNTRY.win} wins`;
      const cut = country.list.filter((a) => a.cut).length;
      const at = country.target;
      $('rent').textContent = `Tax: ${fmt(country.rent * colony.grown)} food every second. ${Math.round(country.approval * 100)}% of the country likes us. ${country.approach === 'march' ? 'Marching is quick and pays loot, but people get angry and the government hurries.' : `Campaigning costs food${at ? `, ${fmt(country.lunch(at))} for ${at.name}` : ''}, but the city pays in full and people like it.`}${cut ? ` ${cut} cut off.` : ''}`;
      const show = country.list.filter((a) => w.isKnown(a.dx, a.dy) && (a.state !== 'ours' || a.threat || a.cut));
      const rank = (a: Address) => (a.threat ? 0 : a === at ? 1 : a.cut ? 2 : country.reachable(a) ? 3 : 4);
      fill($('addresses'), show.sort((a, b) => rank(a) - rank(b) || b.votes - a.votes).map((a) => lot(a)));
    } else if (w.earth) {
      const { earth } = w;
      const [north, south] = earth.winters;
      $('held').textContent = humans(earth.people);
      $('heldOf').textContent = 'of 8 billion humans on staff';
      $('rent').textContent = `Tax: ${fmt(earth.rent * colony.grown)} food every second. ${north > 0.2 ? 'Winter in the north' : south > 0.2 ? 'Winter in the south' : 'Mild everywhere'}. ${colony.traits.has('antifreeze') ? 'We have coats, and nobody attacks a country in the snow.' : 'Winter slows our people and halves the push, but nobody attacks a country in the snow.'}`;
      const rank = (a: Address) => (a.threat ? 0 : a === earth.target ? 1 : earth.reachable(a) ? 2 : 3);
      fill($('addresses'), CONTINENTS.flatMap((c, k) => {
        const all = earth.members(k);
        const own = all.filter((a) => a.state === 'ours').length;
        let head = heads.get(k);
        if (!head) heads.set(k, (head = Object.assign(document.createElement('p'), { className: 'continent' })));
        head.textContent = `${c.name}: ${own} of ${all.length}. ${earth.whole[k] ? 'Whole' : 'When whole'}: ${c.perk.charAt(0).toLowerCase()}${c.perk.slice(1)}, and ${earth.signed > 5 ? 'four' : 'ten'} times the ants.`;
        head.classList.toggle('whole', earth.whole[k]);
        return [head, ...all.filter((a) => w.isKnown(a.dx, a.dy) && (a.state !== 'ours' || a.threat)).sort((a, b) => rank(a) - rank(b) || b.votes - a.votes).map((a) => lot(a))];
      }));
    } else if (w.campus) {
      const { campus } = w;
      $('held').textContent = String(campus.taken);
      $('heldOf').textContent = 'of 26 departments are ours';
      const stuck = campus.meetings.length ? ` ${campus.meetings.length} ${campus.meetings.length === 1 ? 'meeting' : 'meetings'} on, ${campus.stuck} staff stuck in ${campus.meetings.length === 1 ? 'it' : 'them'}.` : '';
      const eta = campus.pace > 0 ? `, done in about ${duration((1 - campus.rocket) / campus.pace)} at this rate` : '';
      $('rent').textContent = `Profit: ${fmt(campus.rent * colony.grown)} food every second.${campus.pad ? ` Rocket: ${Math.floor(campus.rocket * 100)}%${campus.rocket < 1 ? eta : ', finished'}.` : ''}${stuck}`;
      const open = campus.list.filter((a) => w.isKnown(a.dx, a.dy) && (a.state !== 'ours' || a.threat));
      fill($('addresses'), [...open].sort((a, b) => Number(b.threat) - Number(a.threat) || Number(b === city!.target) - Number(a === city!.target) || a.id - b.id).map((a) => lot(a)));
    } else if (city) {
      $('heldOf').textContent = 'of 26 addresses held';
      $('held').textContent = String(city.taken);
      $('rent').textContent = `Rent: ${fmt(city.rent * colony.grown)} food every second.${city.owns('exchange') ? ' Doubled by the Stock Exchange.' : ''}`;
      const open = city.list.filter((a) => w.isKnown(a.dx, a.dy) && (a.state !== 'ours' || a.threat));
      fill($('addresses'), [...open].sort((a, b) => Number(b.threat) - Number(a.threat) || Number(b === city.target) - Number(a === city.target) || a.id - b.id).map((a) => lot(a)));
    }
    $('strikeNews').textContent = strike
      ? `Strike team is after ${strike.type.boss ? strike.type.name : strike.type.name.replace(/^The |^/, 'the ')}: ${Math.max(0, Math.ceil((strike.hp / strike.max) * 100))}% left.`
      : bugs && w.space ? `Tap the whale, the billionaire or a competitor to send a strike team. ${fmt(w.space.repelled)} ${w.space.repelled === 1 ? 'visit' : 'visits'} seen off.` : bugs && w.moon ? `Tap the cow, the tourists or a visitor to send a strike team. ${fmt(w.moon.repelled)} ${w.moon.repelled === 1 ? 'visit' : 'visits'} seen off.` : bugs && w.campus ? `Tap the tea trolley or an objection to send a strike team. ${fmt(w.campus.repelled)} objections seen off.` : bugs && w.earth ? `Tap a ship or a coalition to send a strike team. ${fmt(w.earth.repelled)} coalitions seen off.` : bugs && country ? `Tap a lorry, a holiday or a task force to send a strike team. ${fmt(country.repelled)} task forces seen off.` : bugs && city ? `Tap a crowd, a bus or a response team to send a strike team. ${fmt(city.repelled)} response teams seen off.` : bugs && w.region === 'street' ? `Tap a human to send a strike team. ${fmt(bugs.kills)} acquired, ${fmt(bugs.escaped)} got indoors, ${fmt(w.traffic?.stopped ?? 0)} cars stopped.` : bugs ? `Tap a bug to send a strike team. ${fmt(bugs.kills)} brought down, ${fmt(bugs.eaten)} staff eaten.` : '';
    $('callOff').hidden = !strike;
    const met = wanted.filter((k) => bugs?.met.has(k.t.id) || bugs?.evicted && k.t.boss && (k.t.region ?? 'yard') === w.region || bugs?.list.some((b) => b.type === k.t));
    $('wantedTitle').hidden = !met.length;
    $('wantedTitle').textContent = w.space ? 'Out here with us' : w.moon ? 'Up here with us' : w.campus ? 'Around the office' : w.earth ? 'At large' : country ? 'On the road' : w.city ? 'Out on the street' : w.region === 'street' ? 'Acquisition targets' : 'Known competitors';
    fill($('wanted'), met.map((k) => k.el));
  };
  for (const [id, way] of [['marchOn', 'march'], ['campaign', 'campaign']] as const)
    $(id).addEventListener('click', () => {
      const { country } = colony.world;
      if (!country) return;
      country.approach = way;
      const a = country.target;
      say(way === 'march' ? `Marching. ${a ? `${a.name} pays up at once, and half` : 'Cities pay half'} until it calms down.` : `Campaigning. Free lunch${a ? ` for ${a.name} costs ${fmt(country.lunch(a))} food` : ''}.`);
      paint();
    });
  for (const b of dutyButtons)
    b.addEventListener('click', () => {
      const { campus } = colony.world;
      if (!campus) return;
      campus.duty = Number(b.dataset.duty);
      say(campus.duty === 0 ? 'Everybody on profit. The rocket waits.' : campus.duty === 1 ? 'Everybody on the rocket. Departments pay nothing until it is done.' : 'Half on profit, half on the rocket.');
      paint();
    });
  for (const b of cargoButtons)
    b.addEventListener('click', () => {
      const { moon } = colony.world;
      if (!moon) return;
      moon.manifest = Number(b.dataset.cargo);
      say(moon.manifest === 0 ? `Staff next. They land on the crater we are drilling and take ${Math.round(MOON.drop * 100)}% off the crust.` : moon.manifest === 1 ? `Lunch next. Each capsule is worth ${MOON.lunch} seconds of cheese.` : `Rail next. ${MOON.rails - moon.rail} more ${MOON.rails - moon.rail === 1 ? 'length' : 'lengths'} and we can throw things at other planets.`);
      paint();
    });
  for (const b of useButtons)
    b.addEventListener('click', () => {
      const a = using === undefined ? undefined : colony.world.space?.list[using];
      if (a) putTo(a, Number(b.dataset.use));
    });
  $('comet').addEventListener('click', catchComet);
  $('test').addEventListener('click', () => {
    const { campus } = colony.world;
    if (!campus) return;
    if (view.inside) look(false);
    follow(false);
    openDept('');
    view.watchPad();
    if (campus.test()) say('Three. Two. One.', 3000);
    paint();
  });
  $('callOff').addEventListener('click', () => {
    colony.world.callOffStrike();
    paint();
  });

  // ------------------------------------------------------------- story
  /** What a beat puts on the table: its label, price and how to take it. */
  const deal = (b: Beat) => {
    if (!b.offer || b.offer === 'digging') return undefined;
    if (b.offer === 'move')
      return { name: 'Move indoors', fact: 'Whole ant colonies move house, carrying their eggs and young. Some species do it several times a year.', effect: 'Everyone moves into the kitchen. The yard keeps running and sends you a share for good.', cost: MOVE_COST.kitchen, buy: () => colony.move('move'), owned: () => colony.world.region !== 'yard' };
    if (b.offer === 'enter')
      return { name: 'Move into the pantry', fact: 'Army ants never settle for long. In their marching weeks the whole colony moves to a new camp almost every night.', effect: 'Everyone moves into the pantry. The kitchen keeps running and sends you a share for good, on top of the yard.', cost: MOVE_COST.pantry, buy: () => colony.move('enter'), owned: () => colony.world.region === 'pantry' || colony.world.region === 'street' || !!colony.world.city };
    if (b.offer === 'launch')
      return { name: 'Land on the Moon', fact: 'In 2014 pavement ants were sent up to the International Space Station. Some lost their grip and floated off, and still got back to searching the place.', effect: 'Head office moves to the Moon. Take over 24 craters, and tell the station what to drop. The Earth goes on paying.', cost: MOVE_COST.moon, buy: () => colony.move('launch'), owned: () => !!colony.world.moon || !!colony.world.space };
    if (b.offer === 'depart')
      return { name: 'Walk to the planets', fact: 'Ants find the short way without a map. Trails on a short route get walked more often, so they smell stronger, so more ants take them.', effect: 'Take over 26 worlds, and decide what each is for. The Moon goes on paying.', cost: MOVE_COST.space, buy: () => colony.move('depart'), owned: () => !!colony.world.space };
    if (b.offer === 'upright')
      return { name: 'Stand everybody up', fact: 'Weigh every ant on Earth and you get about a fifth of the weight of every human. They manage it without a single office.', effect: 'The whole Earth becomes one office, and everybody walks on two legs. Take over 26 departments, and keep an eye on the meetings.', cost: MOVE_COST.campus, buy: () => colony.move('upright'), owned: () => !!colony.world.campus || !!colony.world.moon || !!colony.world.space };
    if (b.offer === 'worldwide')
      return { name: 'Buy the map', fact: 'Scientists think there are about 20 quadrillion ants on Earth. That is roughly two and a half million for every human.', effect: 'Head office goes worldwide. One ant on screen is 10 million of us, and every whole continent brings its own ants. Cross the sea, and mind the winter.', cost: MOVE_COST.earth, buy: () => colony.move('worldwide'), owned: () => !!colony.world.earth || !!colony.world.campus || !!colony.world.moon || !!colony.world.space };
    if (b.offer === 'nationwide')
      return { name: 'Buy the field', fact: 'On the coast of Hokkaido, in Japan, scientists once counted one colony of wood ants with about 45,000 nests, a million queens and 306 million workers.', effect: 'Head office moves to the middle of Antmerica. One ant on screen is a colony of 100,000. March on cities or win their votes, and keep the roads joined up.', cost: MOVE_COST.country, buy: () => colony.move('nationwide'), owned: () => !!colony.world.country || !!colony.world.earth || !!colony.world.campus || !!colony.world.moon || !!colony.world.space };
    if (b.offer === 'commute')
      return { name: 'Lease the park', fact: 'One supercolony of Argentine ants runs for thousands of kilometres along the coast of southern Europe. Its nests treat each other as family.', effect: 'Head office moves to the City. One ant on screen is a squad of 100. Take buildings over, door by door, and they pay rent for good.', cost: MOVE_COST.city, buy: () => colony.move('commute'), owned: () => !!colony.world.city };
    if (b.offer === 'outside')
      return { name: 'Open the front door', fact: 'Ants have been found hauling things more than 100 times their own weight. A door handle is mostly a question of numbers.', effect: 'Head office moves onto the Street. There are no piles out there. Your staff hunt humans and carry them home whole.', cost: MOVE_COST.street, buy: () => colony.move('outside'), owned: () => colony.world.region === 'street' || !!colony.world.city };
    if ('rank' in b.offer) {
      const { rank } = b.offer;
      const r = RANKS.find((k) => k.id === rank)!;
      return { name: r.name, fact: r.fact, effect: rank === 'soldier' ? 'Some of your ants become soldiers and guard the nest. Each rank makes them stronger.' : `${r.effect(1)}, and more with each rank`, cost: r.cost, buy: () => colony.buyRank(rank), owned: () => colony.ranks[rank] > 0 };
    }
    const { trait } = b.offer;
    const t = TRAITS.find((k) => k.id === trait)!;
    return { name: t.name, fact: t.fact, effect: t.effect, cost: t.cost, buy: () => colony.buyTrait(trait), owned: () => colony.traits.has(trait) };
  };
  let reading: Beat | undefined;
  let raiding = false;
  let footsteps = false;
  /** The offer on the table, or one from before, as a memo. */
  const bidMemo = (n = colony.bought): Beat => {
    const { who, title, memo, fact } = buyer(n);
    return { id: 'bid', act: 'Act fifteen: The offer', who, title, memo, fact, goal: '', progress: () => [0, 1] };
  };
  /** What whoever we bought last would like to teach us. */
  const perkMemo = (): Beat | undefined => {
    const { perk } = colony;
    if (!perk) return undefined;
    const { who, start } = seller(perk)!;
    return { id: `perk-${perk}`, act: 'Act fifteen: The offer', who: { ...who, job: `New here. Used to own ${seller(perk)!.firm}` }, ...start, goal: '', progress: () => [0, 1], offer: { rank: perk } };
  };
  /** Which offers have been looked up at, so that reading one again leaves the camera alone. */
  let seenBid = -1;
  const buyOut = () => {
    const b = buyer(colony.bought);
    if (!colony.buyOut()) return;
    seenBid = colony.bought;
    if (reading) closeMemo();
    openDept('');
    if (view.inside) look(false);
    follow(false);
    view.lookUp(Math.min(colony.bought, BUYERS.length) - 1);
    say(`${b.done} We are one size bigger: ${BIGGER} times the income, and ${fmt(HEADS)} times as many of us. Look up, she is waving.`, 12000);
    paint();
    save();
  };
  const closeMemo = () => {
    if (reading?.id === 'bid' && colony.world.space && seenBid !== colony.bought) {
      seenBid = colony.bought;
      if (view.inside) look(false);
      follow(false);
      view.lookBack(colony.bought);
    }
    // Nobody should miss this because they were reading.
    if (reading?.id === 'liftoff' && colony.world.campus) {
      colony.world.campus.launched = colony.world.time;
      if (view.inside) look(false);
      follow(false);
      view.watchPad();
    }
    if (reading?.id === 'mooned' && colony.world.moon) {
      colony.world.moon.fired = colony.world.time;
      if (view.inside) look(false);
      follow(false);
      view.watchRail();
    }
    if (reading?.id === 'home' && colony.world.space) {
      colony.world.space.seen = colony.world.time;
      if (view.inside) look(false);
      follow(false);
      view.lookBack();
    }
    reading = undefined;
    $('memo').hidden = true;
    if (waiting) openMemo(waiting);
  };
  /** Next in line, while somebody is reading what happened overnight. */
  let waiting: Beat | undefined;
  const bring = (b: Beat) => {
    if (reading?.id === 'away') waiting = b;
    else openMemo(b);
  };
  const openMemo = (b: Beat, fresh = true) => {
    reading = b;
    waiting = undefined;
    if (fresh) sound.play(b.id === 'bid' ? 'offer' : 'memo');
    const d = deal(b);
    $('memoFace').innerHTML = portrait(b.who);
    $('memoWho').textContent = b.who.name;
    $('memoJob').textContent = b.who.job;
    $('memoTitle').textContent = b.title;
    $('memoText').textContent = b.memo;
    $('memoFact').textContent = d ? `True story: ${d.fact}` : b.offer === 'digging' ? 'Diggers haul soil out to the mound. Spend it on new floors in the Nest department.' : b.id === 'start' ? 'Tap the ground to drop a crumb for your ant to find.' : b.fact ? `True story: ${b.fact}` : '';
    $('memoClose').textContent = d ? 'Later' : b.id === 'away' ? 'Back to work' : 'On it';
    $('memo').hidden = false;
    $('memo').scrollTop = 0;
    note.classList.add('off');
    if (innerWidth <= 760) openDept('');
    save();
    paint();
  };
  const accept = (b: Beat | undefined) => {
    const d = b && deal(b);
    if (!d || !d.buy()) return;
    closeMemo();
    if (!isDoor(b.offer)) say(b.id.startsWith('perk') ? `${b.who.name} has shown everybody how it is done. Promote her in the Team department.` : `${b.who.name} is on the payroll.`);
    paint();
    save();
  };
  $('straighten').addEventListener('click', () => {
    colony.straighten();
    say(`Everything goes straight to head office. Supply lines add ${percent(colony.supply)}.`);
    paint();
  });
  $('troubleGo').addEventListener('click', () => {
    if (colony.trouble && colony.visit(colony.trouble.at)) store(encode(colony));
  });
  $('memoClose').addEventListener('click', closeMemo);
  $('memoBuy').addEventListener('click', () => accept(reading));
  $('nowBuy').addEventListener('click', () => accept(colony.beat ?? perkMemo()));
  $('nowSee').addEventListener('click', () => {
    follow(false);
    if (view.inside) look(false);
    if (colony.scene) view.watch(colony.scene);
  });
  $('buyOut').addEventListener('click', buyOut);
  $('nowOut').addEventListener('click', buyOut);
  $('bidMemo').addEventListener('click', () => {
    if (!colony.bid) return;
    seenBid = colony.bought;
    openMemo(bidMemo(), false);
  });
  $('nowMore').addEventListener('click', () => {
    if (colony.visiting) {
      if (colony.visit(colony.office)) store(encode(colony));
      return;
    }
    if (!colony.beat && colony.bid) {
      openDept('yard');
      return;
    }
    const start = colony.beat ? undefined : perkMemo();
    if (start) {
      openMemo(start, false);
      return;
    }
    if (colony.beat?.offer === 'digging' && !colony.visitor) openDept('nest');
    else if (colony.visitor) {
      if (view.inside) look(false);
      follow(false);
      view.watchGuest();
    } else if (colony.beat) openMemo(colony.beat, false);
  });
  const paintDeal = (el: HTMLElement, b: Beat | undefined) => {
    const d = b && deal(b);
    el.hidden = !d;
    if (!d) return;
    const [name, cost, effect] = el.children;
    name.textContent = d.name;
    cost.textContent = `${fmt(d.cost)} food`;
    if (effect) effect.textContent = d.effect;
    price(el, colony.food, d.cost);
  };
  /** Security, wherever we are. The rival nest is the yard's own business. */
  const paintGuard = () => {
    const c = colony;
    const w = c.world;
    $<HTMLInputElement>('soldiers').value = String(Math.round(c.soldiers * 100));
    $('soldiersOut').textContent = `${Math.round(c.soldiers * 100)}%`;
    const foe = threat();
    $('repel').hidden = !foe;
    if (foe) {
      const after = w.strike === foe;
      $('repel').textContent = after ? 'Call everybody back' : `Send everybody after ${the(foe)}`;
      $('repel').classList.toggle('can', !after);
    }
    if (c.war) return;
    $('march').hidden = true;
    const under = w.city?.list.filter((a) => a.threat) ?? [];
    let out = 0;
    for (let i = 0; i < w.count; i++) if (w.isSoldier(i) && w.exposed(i)) out++;
    const holds = w.city ? ` ${fmt(w.city.repelled)} ${w.city.repelled === 1 ? 'attack' : 'attacks'} seen off, ${fmt(w.city.lost)} ${w.city.lost === 1 ? 'address' : 'addresses'} lost.` : '';
    $('warNews').textContent = `${under.length ? `Under attack: ${under.map((a) => a.name).join(', ')}. Guards go there by themselves.` : foe ? `Nearest threat: ${the(foe)}, ${Math.max(1, Math.ceil((foe.hp / foe.max) * 100))}% strength.` : 'No threats in sight.'}${holds} ${c.soldiers ? `${fmt(out * c.crowd * c.each)} guards are out.` : 'Nobody is on guard. Put some staff on it below.'}`;
    $('visit').hidden = !under.length && !foe;
    $('visit').textContent = under.length ? 'See the attack' : 'See the threat';
  };
  /** One of her terms, in words. */
  const termText = (t: Colony['terms'][number]): string => {
    const { route } = buyer(colony.bought);
    if (t.kind === 'people') return `Just the right person in charge of ${t.need} places (${t.have} now)`;
    if (t.kind === 'supply') return `Supply lines that add ${percent(t.need)} (${percent(t.have)} now)`;
    if (t.kind === 'route') return `${SUPPLY[route!.from].good[0].toUpperCase()}${SUPPLY[route!.from].good.slice(1)} going through ${t.need} places on its way to head office (${t.have} now)`;
    if (t.kind === 'sorted') return `${t.need === 1 ? 'One trouble' : `${t.need} troubles`} sorted out in person since the offer (${t.have} now)`;
    return `${fmt(t.need)} food in the bank (${fmt(t.have)} now)`;
  };
  const deal2 = (b: HTMLElement, text: string) => {
    b.children[0].textContent = text;
    b.children[1].textContent = `${fmt(colony.asking)} food`;
    b.classList.toggle('can', colony.canBuyOut);
  };
  const paintBid = () => {
    const c = colony;
    $('bid').hidden = !c.bid && !c.bought;
    if ($('bid').hidden) return;
    const owned = c.bought ? `We own ${Array.from({ length: Math.min(c.bought, BUYERS.length) }, (_, k) => BUYERS[k].firm).join(', ')}${c.bought > BUYERS.length ? `, and ourselves ${c.bought - BUYERS.length} more times` : ''}. Income is ${fmt(BIGGER ** c.bought)} times what it was.` : '';
    $('bidTitle').textContent = c.bid ? `An offer from ${buyer(c.bought).firm}` : 'Bought out';
    $('bidText').textContent = c.bid ? `Nothing happens if you say no. Meet her terms and you can buy her. Trouble turns up ${PRYING} times as fast while her people go through the books, and each one you sort out in person takes ${Math.round(HAGGLE * 100)}% off her price, up to ${Math.round(HAGGLE * HAGGLES * 100)}%. ${owned}` : owned;
    for (const id of ['terms', 'buyOut', 'bidMemo']) $(id).hidden = !c.bid;
    if (!c.bid) return;
    const list = $('terms');
    const { terms } = c;
    while (list.children.length < terms.length) list.append(document.createElement('li'));
    while (list.children.length > terms.length) list.lastElementChild!.remove();
    terms.forEach((t, k) => {
      const li = list.children[k];
      const met = t.have >= t.need - 1e-9;
      li.classList.toggle('met', met);
      li.textContent = `${met ? 'Done: ' : ''}${met ? lower(termText(t)) : termText(t)}`;
    });
    deal2($('buyOut'), `Buy ${buyer(c.bought).firm}`);
    ($('buyOut') as HTMLButtonElement).disabled = !c.canBuyOut;
    $('buyOut').children[2].textContent = c.visiting ? 'Go back to head office to sign' : `${BIGGER} times the income, ${fmt(HEADS)} times the staff, and one size bigger`;
  };
  const paintStory = () => {
    const c = colony;
    const b = c.beat;
    const v = c.visitor;
    if (reading && deal(reading)?.owned()) closeMemo();
    if (reading) paintDeal($('memoBuy'), reading);
    const open = c.visiting ? undefined : b ? c.offered && b.offer ? b : undefined : c.bid ? undefined : perkMemo();
    const face = open ? open.who : undefined;
    if ($('nowFace').dataset.who !== (face?.name ?? '')) {
      $('nowFace').dataset.who = face?.name ?? '';
      $('nowFace').innerHTML = face ? portrait(face) : '';
    }
    $('act').textContent = c.visiting ? 'The org chart' : b ? b.act : c.bid || c.bought ? 'Act fifteen: The offer' : 'End of act fourteen';
    // Not before there is anywhere to have come from.
    const next = c.chapter < 8 || c.visiting || !b ? undefined : road(c).find((s) => s.state === 'next');
    $('ahead').hidden = !next;
    if (next) $('ahead').textContent = `Next: ${next.name.replace(/^The /, 'the ')}`;
    const steps = !!c.world.human?.walking;
    if (steps && !footsteps && !reading) say(c.world.human?.paw ? 'The purring has stopped.' : 'Footsteps. The Human is on its way to the fridge.');
    footsteps = steps;
    $('trouble').textContent = steps ? c.world.human?.paw ? 'A paw is feeling about under the shelf. Watch for shadows.' : 'The Human is walking. Watch for shadows.' : c.weather !== 'clear' && b?.trouble ? b.trouble
      : c.world.city?.siege(0, 0) ? `${c.world.city.siege(0, 0)!.name} is being taken back. Guards are on the way.`
      : c.trouble && c.trouble.at !== c.world.region ? `Trouble ${WHERE[c.trouble.at][1]}: ${lower(TROUBLES[c.trouble.at]!.title)}.`
      : c.world.city || c.world.region === 'street' || c.world.foodInSight > 1 ? ''
      : c.unlocked('counting') ? `Food nearby is running out. Chart new ground${c.world.bugs ? ' or hunt a bug' : ''}.`
      : 'Food nearby is running out. Scouts are looking farther out.';
    paintDeal($('nowBuy'), open);
    const bid = !b && !c.visiting && c.bid;
    $('nowMore').hidden = !(open || v || c.visiting || bid);
    $('nowOut').hidden = !(bid && c.canBuyOut);
    $('nowSee').hidden = !c.scene;
    let share = -1;
    if (c.trouble?.at === c.world.region) {
      const t = TROUBLES[c.trouble.at]!;
      $('nowTitle').textContent = t.title;
      $('nowText').textContent = t.text;
      $('nowMore').textContent = 'Head office';
      share = 1 - c.trouble.left;
    } else if (c.visiting) {
      $('nowTitle').textContent = c.world.region === 'yard' ? 'Where it all started' : `Visiting: ${WHERE[c.world.region][0].toLowerCase().replace(/street|city|antmerica|earth|moon/, (n) => n[0].toUpperCase() + n.slice(1))}`;
      const boss = c.managers[c.world.region];
      $('nowText').textContent = `${boss ? `Run by ${BEATS[beatIndex(boss)].who.name}. ` : ''}Head office is ${WHERE[c.office][1]}, carrying on without you. The story waits until you are back.`;
      $('nowMore').textContent = 'Back to head office';
    } else if (open && !b) {
      $('nowTitle').textContent = open.title;
      $('nowText').textContent = `${open.who.name}. ${open.who.job}`;
      $('nowMore').textContent = 'Memo';
    } else if (bid) {
      const { terms } = c;
      const met = terms.filter((t) => t.have >= t.need - 1e-9).length;
      const next = terms.find((t) => t.have < t.need - 1e-9);
      $('nowTitle').textContent = `Buy ${buyer(c.bought).firm}`;
      $('nowText').textContent = next ? `She wants to buy us. Buy her instead. ${met} of ${terms.length} terms met. Next: ${lower(termText(next))}` : 'Every term is met. She did not expect that.';
      $('nowMore').textContent = 'See the terms';
      share = met / terms.length;
      deal2($('nowOut'), 'Buy her out');
    } else if (!b) {
      $('nowTitle').textContent = c.bought ? 'One size bigger' : 'That is everywhere';
      $('nowText').textContent = c.bought >= BUYERS.length ? 'You own the company that owns the company. It is you, all the way up, and somebody is bending down.' : c.bought ? `${buyer(c.bought - 1).firm} works for you now. Everything pays ${BIGGER} times as much. Somebody bigger will have noticed.` : 'One crumb, one hole, seven planets, and they all report to you. Somebody very big is reading your accounts.';
    } else if (v) {
      $('nowTitle').textContent = 'Someone is coming';
      $('nowText').textContent = 'A stranger is walking up to the nest.';
      $('nowMore').textContent = 'Go and see';
    } else if (open) {
      $('nowTitle').textContent = open.title;
      $('nowText').textContent = `${open.who.name}, ${open.who.job}`;
      $('nowMore').textContent = 'Memo';
      if (open.offer === 'digging') {
        $('nowText').textContent = 'Collect soil and open your first floor.';
        $('nowMore').textContent = 'Open the nest plan';
        share = c.soil / c.housingCost;
      }
    } else {
      const [have, need] = b.progress(c);
      $('nowTitle').textContent = b.goal || 'Settling in';
      $('nowText').textContent = b.goal ? `${fmt(Math.min(have, need))} of ${fmt(need)}` : '';
      share = b.goal ? have / need : -1;
    }
    $('bar').hidden = share < 0;
    ($('bar').firstElementChild as HTMLElement).style.width = `${Math.min(100, Math.max(0, share * 100))}%`;
    const { war } = c;
    if (war) {
      const coming = war.raiders + war.toSend;
      $('warNews').textContent = war.taken
        ? `Their nest is yours. ${fmt(war.kills)} rivals beaten, ${fmt(c.world.lost)} of ours lost.`
        : `${war.march ? `Their nest: ${Math.ceil((war.health / WAR.nestHealth) * 100)}% standing.` : war.underway ? `Raid! ${coming} rival${coming === 1 ? '' : 's'} on the loose.` : 'All quiet.'} ${fmt(war.kills)} beaten, ${fmt(c.world.lost)} lost.`;
      $('soldierRow').hidden = !c.ranks.soldier;
      $('march').hidden = !c.canMarch;
      press($('march'), war.march);
      $('march').textContent = war.march ? 'Call them back' : 'March on their nest';
      $('march').classList.toggle('can', !war.march);
      $('visit').hidden = false;
      $('visit').textContent = war.taken ? 'See the branch' : war.alarm >= 0 ? 'See the raid' : 'See their nest';
      if (war.underway && !raiding && !reading) say('Raid! Consolidated is coming for the food.');
      raiding = war.underway;
    }
    paintGuard();
    paintBid();
    paintYard();
    const alerts: Record<Dept, string> = {
      nest: !c.housingMaxed && c.soil >= c.housingCost ? '1' : '',
      team: String(RANKS.filter((r) => c.ranks[r.id] > 0 && c.food >= c.rankCost(r.id)).length || ''),
      yard: c.canBuyOut || c.world.strike || (c.trouble && c.trouble.at !== c.world.region) ? '!' : '',
      guard: war?.underway || war?.march || c.world.city?.siege(0, 0) ? '!' : '',
    };
    const ready: Record<Dept, boolean> = {
      nest: c.unlocked('digging'),
      team: RANKS.some((r) => c.ranks[r.id]) || c.traits.size > 0,
      yard: c.unlocked('counting'),
      guard: !!war || (c.world.region !== 'yard' && c.ranks.soldier > 0),
    };
    for (const b of deptButtons) {
      const d = b.dataset.dept as Dept;
      b.hidden = !ready[d];
      const dot = b.querySelector<HTMLElement>('.dot')!;
      dot.hidden = !alerts[d];
      dot.textContent = alerts[d];
    }
    if (dept && !ready[dept]) openDept('');
  };

  const welcomeBack = (seconds: number) => {
    const got = colony.awayFor(seconds);
    // Whoever is already talking gets to finish.
    if (got.seconds >= NAP && got.food >= 1 && !reading) {
      openMemo({
        id: 'away', act: '', who: NIGHT, title: got.seconds > 4 * 3600 ? 'Night shift report' : 'While you were out', fact: NAPS, goal: '', progress: () => [1, 1],
        memo: `${nightAt(colony.world.region)}${got.handled ? ' There was some trouble in one of the divisions. The manager has seen to it.' : ''}\n\nOut for: ${duration(got.seconds)}\nBrought in: ${fmt(got.food)} food and ${fmt(got.soil)} soil\nStaff: rested. ${Math.round(RESTED * 100)}% more income for the next ${duration(colony.rested)}`,
      });
      return;
    }
    if (got.seconds > 60 && got.food >= 1)
      say(`While you were out for ${duration(got.seconds)}, the colony brought in ${fmt(got.food)} food and ${fmt(got.soil)} soil.`, 9000);
  };
  const save = () => store(encode(colony));

  // ------------------------------------------------------------- panel
  /** A staff badge for whoever taught an ability. */
  const badge = (id: RankId | TraitId, title: string) => {
    const { who } = seller(id) ?? BEATS[introducedBy(id)];
    const row = document.createElement('div');
    row.className = 'badge';
    const face = document.createElement('div');
    face.innerHTML = portrait(who);
    const text = document.createElement('div');
    const [name, job, effect] = ['b', 'small', 'span'].map((t) => text.appendChild(document.createElement(t)));
    name.textContent = title;
    job.textContent = who.name;
    row.append(face, text);
    return { row, name, job, effect };
  };
  const rankCards = RANKS.map((r) => {
    const c = badge(r.id, r.name);
    const pips = document.createElement('div');
    pips.className = 'pips';
    // Some have no top, and nobody wants to count to it.
    for (let k = 0; k < r.max && r.max <= 10; k++) pips.append(document.createElement('i'));
    c.effect.after(pips);
    const el = document.createElement('button');
    el.className = 'buy';
    const [word, cost] = ['b', 'em'].map((t) => el.appendChild(document.createElement(t)));
    word.textContent = 'Promote';
    el.setAttribute('aria-label', `Promote ${c.job.textContent}, ${r.name}`);
    el.addEventListener('click', () => {
      if (colony.buyRank(r.id)) paint();
    });
    c.row.append(el);
    return { r, el, cost, word, pips, ...c };
  });
  const traitCards = TRAITS.map((t) => {
    const c = badge(t.id, t.name);
    c.effect.textContent = t.effect;
    return { t, ...c };
  });
  /** Swaps children only when the list really changes, so focus and hover survive. */
  const fill = (box: HTMLElement, items: HTMLElement[]) => {
    if (items.length !== box.children.length || items.some((e, i) => box.children[i] !== e)) box.replaceChildren(...items);
  };

  const paint = () => {
    paintStory();
    const c = colony;
    $('food').textContent = fmt(c.food);
    $('soil').textContent = fmt(c.soil);
    $('foodRate').textContent = `+${fmt(c.foodRate * (1 + (c.rested ? RESTED : 0) + c.extras.boost))}/s`;
    $('soilRate').textContent = `+${fmt(c.soilRate)}/s`;
    $('ants').textContent = `${fmt(c.staff * c.each)} / ${fmt(c.capacity * c.each)}`;
    $('eggs').textContent = c.rested && c.food >= EGG_COST ? `Rested, ${Math.ceil(c.rested / 60)} min left` : c.staff < c.capacity && c.full && c.laying && c.food >= EGG_COST ? 'Hiring for new floors' : c.eggs.length ? `${c.eggs.length} egg${c.eggs.length === 1 ? '' : 's'}` : c.full ? 'Nest is full' : !c.laying ? 'Not laying' : c.food < EGG_COST ? 'Needs food' : 'Laying';

    const { each } = c;
    $('digEffect').textContent = c.housingMaxed ? 'The nest is as big as it gets' : `Room for ${fmt(c.capacity * each)} → ${fmt(Math.floor(c.capacity * 1.6) * each)} ants. More ants, bigger loads`;
    $('digCost').textContent = c.housingMaxed ? '' : `${fmt(c.housingCost)} soil`;
    price($('dig'), c.housingMaxed ? 0 : c.soil, c.housingCost);
    $<HTMLInputElement>('diggers').value = String(Math.round(c.diggers * 100));
    $('diggersOut').textContent = `${Math.round(c.diggers * 100)}%`;
    press($('laying'), c.laying);
    $('layingText').textContent = c.laying ? 'Queen is hiring' : 'Hiring freeze';

    // Whatever can still go up comes first.
    const top = (k: (typeof rankCards)[number]) => Number(c.ranks[k.r.id] >= k.r.max);
    const seen = rankCards.filter((k) => c.ranks[k.r.id] > 0).sort((a, b) => top(a) - top(b));
    fill($('ranks'), seen.map((k) => k.row));
    for (const k of seen) {
      const rank = c.ranks[k.r.id];
      const maxed = rank >= k.r.max;
      const cost = c.rankCost(k.r.id);
      k.effect.textContent = maxed ? k.r.effect(rank) : `${k.r.effect(rank).split(',')[0].replace(/ .*/, '')} → ${k.r.effect(rank + 1)}`;
      [...k.pips.children].forEach((p, n) => p.classList.toggle('on', n < rank));
      k.word.textContent = maxed ? 'Top of' : 'Promote';
      k.cost.textContent = maxed ? 'the ladder' : fmt(cost);
      price(k.el, maxed ? 0 : c.food, maxed ? 1 : cost);
    }
    fill($('owned'), traitCards.filter((k) => c.traits.has(k.t.id)).map((k) => k.row));
    $('ownedTitle').hidden = !c.traits.size;

    $('crumbText').textContent = c.crumbs ? 'Tap the ground to drop a crumb' : 'More crumbs soon';
    $('crumbs').hidden = view.inside;
    [...$('crumbs').querySelectorAll('i')].forEach((p, n) => p.classList.toggle('on', n < c.crumbs));
    canvas.style.cursor = view.inside ? 'grab' : 'crosshair';
  };

  $('dig').addEventListener('click', () => {
    if (!colony.digChamber()) return;
    paint();
    save();
  });
  $<HTMLInputElement>('diggers').addEventListener('input', (e) => {
    colony.diggers = Number((e.target as HTMLInputElement).value) / 100;
    paint();
  });
  $<HTMLInputElement>('soldiers').addEventListener('input', (e) => {
    colony.soldiers = Number((e.target as HTMLInputElement).value) / 100;
    paint();
  });
  $('repel').addEventListener('click', () => {
    const foe = threat();
    const w = colony.world;
    if (foe && w.strike !== foe) say(`${w.sendStrike(foe)} staff${colony.soldiers ? ' and every guard' : ''} sent after ${the(foe)}.`);
    else w.callOffStrike();
    paint();
  });
  $('march').addEventListener('click', () => {
    colony.marching = !colony.marching;
    paint();
  });
  $('visit').addEventListener('click', () => {
    if (!colony.war) return;
    if (view.inside) look(false);
    follow(false);
    const { war } = colony;
    if (!war) {
      const at = colony.world.city?.siege(0, 0) ?? threat();
      if (view.inside) look(false);
      if (at) view.watch(at);
      return;
    }
    view.visit(!war.taken && war.alarm >= 0 ? { x: war.x[war.alarm], y: war.y[war.alarm] } : war.at);
  });
  $('laying').addEventListener('click', () => {
    colony.laying = !colony.laying;
    paint();
  });

  // ------------------------------------------------------------ camera
  const follow = (on: boolean) => {
    view.follow = -1;
    view.followGuest = false;
    if (on) {
      const w = colony.world;
      const out = [...Array(w.count).keys()].filter((i) => w.state[i] !== State.Inside);
      view.follow = out.length ? out[Math.floor(Math.random() * out.length)] : 0;
      const t = view.controls.target;
      view.camera.position.sub(t).setLength(13).add(t);
      say(`Now following employee #${String(view.follow + 1).padStart(4, '0')}.`);
    }
    press($('shadow'), on);
  };
  const look = (inside: boolean) => {
    if (inside !== view.inside) sound.play('lift');
    view.setInside(inside);
    press($('inside'), inside);
    paint();
  };
  $('inside').addEventListener('click', () => {
    follow(false);
    look(!view.inside);
  });
  $('shadow').addEventListener('click', () => {
    const on = view.follow < 0;
    if (on && view.inside) look(false);
    follow(on);
  });
  $('home').addEventListener('click', () => {
    follow(false);
    view.resetCamera();
  });

  // -------------------------------------------------------------- sound
  for (const [id, what] of [['sound', 'on'], ['music', 'music']] as const) {
    press($(id), sound[what]);
    $(id).addEventListener('click', () => {
      sound.set(what, !sound[what]);
      press($(id), sound[what]);
    });
  }
  for (const kind of ['pointerup', 'keydown', 'click']) addEventListener(kind, () => sound.wake(), true);
  document.addEventListener('visibilitychange', () => sound.wake());
  addEventListener('click', (e) => {
    const button = (e.target as Element).closest?.('button');
    if (button) sound.play(button.getAttribute('aria-disabled') === 'true' ? 'no' : 'click');
  }, true);

  // -------------------------------------------------------------- menu
  const menu = $<HTMLDialogElement>('menu');
  const code = $<HTMLTextAreaElement>('code');
  const reset = $('reset');
  $('menuOpen').addEventListener('click', () => {
    code.value = encodeShort(colony);
    $('undo').hidden = !recall(LAST_KEY);
    $('history').replaceChildren(
      ...BEATS.slice(0, colony.chapter + (colony.offered ? 1 : 0)).map((b) => {
        const d = document.createElement('details');
        d.append(
          Object.assign(document.createElement('summary'), { textContent: `${b.who.name}: ${b.title}` }),
          Object.assign(document.createElement('p'), { textContent: b.memo }),
        );
        return d;
      }),
      ...Array.from({ length: Math.min(BUYERS.length, colony.bought + (colony.bid ? 1 : 0)) }, (_, k) => {
        const d = document.createElement('details');
        d.append(Object.assign(document.createElement('summary'), { textContent: `${BUYERS[k].who.name}: ${BUYERS[k].title}` }), Object.assign(document.createElement('p'), { textContent: BUYERS[k].memo }));
        if (k < colony.bought) d.append(Object.assign(document.createElement('p'), { textContent: BUYERS[k].start.memo }));
        return d;
      }),
    );
    menu.showModal();
  });
  $('menuClose').addEventListener('click', () => menu.close());
  const map = $<HTMLDialogElement>('road');
  const openRoad = () => {
    menu.close();
    $('stops').replaceChildren(
      ...road(colony).map((s) => {
        const row = document.createElement('li');
        row.className = s.state;
        const add = (tag: string, text: string) => row.appendChild(Object.assign(document.createElement(tag), { textContent: text }));
        add('small', s.state === 'here' ? `${s.acts}. You are here` : s.state === 'next' ? `${s.acts}. Next` : s.acts);
        const name = add('b', s.state === 'far' ? 'Classified' : s.name);
        if (s.state === 'far') name.style.width = `${s.name.length + 1}ch`;
        const goal = colony.beat?.goal;
        add('p', s.state === 'done' ? s.done : s.state === 'here' ? (colony.beat ? (colony.offered ? `${colony.beat.who.name} is waiting for an answer.` : goal ? `Right now: ${goal}.` : 'Somebody is walking up to the nest.') : s.done) : s.hint);
        if (s.need) {
          const bar = document.createElement('i');
          bar.style.setProperty('--p', String(s.have / s.need));
          row.append(bar);
        }
        return row;
      }),
    );
    map.showModal();
    $('stops').querySelector('.here')?.scrollIntoView({ block: 'center' });
  };
  $('ahead').addEventListener('click', openRoad);
  $('roadOpen').addEventListener('click', openRoad);
  $('roadClose').addEventListener('click', () => map.close());
  $('scent').addEventListener('click', () => {
    press($('scent'), !pressed($('scent')));
    view.showScent = pressed($('scent'));
  });
  const fresh = $<HTMLDialogElement>('fresh');
  reset.addEventListener('click', () => {
    menu.close();
    const [people, places] = [colony.world.count * colony.crowd * colony.each, colony.chart.length];
    $('freshText').textContent = `You go back to one ant and an empty yard. This run stops at ${duration(colony.played)} in, with ${fmt(people)} staff${places > 1 ? `, ${places} places` : ''} and ${fmt(colony.food)} food. It is kept, and the menu can bring it back until you start another.`;
    fresh.showModal();
  });
  $('freshNo').addEventListener('click', () => fresh.close());
  $('freshYes').addEventListener('click', () => {
    const kept = store(encode(colony), LAST_KEY);
    fresh.close();
    start(new Colony(1 + Math.floor(Math.random() * 1e6)));
    save();
    party.title('A new run', 'One ant. No budget.');
    say(kept ? 'A new queen has landed. Your last run is in the menu if you want it back.' : 'A new queen has landed.', 6000);
  });
  $('undo').addEventListener('click', () => {
    const found = decode(recall(LAST_KEY));
    if (!found) return say('The last run could not be read.');
    // Swapped, not thrown away.
    store(encode(colony), LAST_KEY);
    start(found.colony);
    save();
    menu.close();
    say('Your last run is back. The other one has been put away in its place.', 6000);
  });
  $('copy').addEventListener('click', () => {
    code.select();
    const done = () => ($('copy').textContent = 'Copied');
    const failed = () => ($('copy').textContent = 'Press Ctrl+C to copy');
    if (navigator.clipboard) navigator.clipboard.writeText(code.value).then(done, failed);
    else failed();
    setTimeout(() => ($('copy').textContent = 'Copy code'), 2500);
  });
  $('load').addEventListener('click', () => {
    const found = decode(code.value);
    if (!found) {
      $('load').textContent = 'That code does not work';
      setTimeout(() => ($('load').textContent = 'Load pasted code'), 2500);
      return;
    }
    start(found.colony);
    save();
    menu.close();
    say('Colony loaded.');
  });
  // ------------------------------------------------------------ crumbs
  // A tap drops a crumb. A drag moves the camera.
  let down: { x: number; y: number; id: number } | undefined;
  const touches = new Set<number>();
  canvas.addEventListener('pointerdown', (e) => {
    touches.add(e.pointerId);
    down = touches.size === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : undefined;
  });
  // Whether everybody was off looking at all of it when the last finger went down.
  let away = false;
  addEventListener('pointerdown', () => (away = view.looking), true);
  addEventListener('pointercancel', (e) => {
    touches.delete(e.pointerId);
    down = undefined;
  });
  addEventListener('pointerup', (e) => {
    touches.delete(e.pointerId);
    if (!down || down.id !== e.pointerId) return;
    const still = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6;
    down = undefined;
    if (!still || view.inside || away || view.looking) return;
    // Any tap that is not on a world of ours closes this. One that is opens it again.
    if (using !== undefined) {
      using = undefined;
      paint();
    }
    const sheet = view.treats.sheets.map((t, k) => ({ k, t, d: Math.hypot(t.x - e.clientX, t.y - e.clientY) })).sort((a, b) => a.d - b.d)[0];
    if (sheet && sheet.d < 44 && colony.extras.pick(sheet.k)) {
      party.burst(sheet.t.x, sheet.t.y, 10, 220);
      return;
    }
    const bug = view.tags.map((t) => ({ t, d: Math.hypot(t.x - e.clientX, t.y - e.clientY) })).sort((a, b) => a.d - b.d)[0];
    const p = view.pick(e.clientX, e.clientY);
    const w = colony.world;
    const streak = w.space?.streak;
    if (streak && p && Math.hypot(streak.x - p.x, streak.y - p.y) < 22) {
      catchComet();
      return;
    }
    const hit = bug && bug.d < 34 ? bug.t.bug : p && w.bugs?.list.find((b) => b.seen && w.isKnown(b.x, b.y) && Math.hypot(b.x - p.x, b.y - p.y) < b.type.radius + 2);
    if (hit) {
      const n = w.sendStrike(hit);
      const name = hit.type.boss ? hit.type.name : hit.type.name.replace(/^The |^/, 'the ');
      say(`${n} staff${colony.soldiers ? ' and every guard' : ''} sent after ${name}.`);
      paint();
      return;
    }
    const table = view.tables.map((t) => ({ t, d: Math.min(Math.hypot(t.x - e.clientX, t.y - 14 - e.clientY), p ? Math.hypot(t.m.x - p.x, t.m.y - p.y) * 4 : 99) })).sort((a, b) => a.d - b.d)[0];
    if (table && table.d < 40 && w.campus) {
      const n = w.campus.adjourn(table.t.m);
      colony.extras.adjourned++;
      say(n ? `Meeting adjourned. ${n} staff go back to work.` : 'Meeting adjourned. Nobody had come yet.');
      paint();
      return;
    }
    const place = view.places.map((t) => ({ t, d: Math.hypot(t.x - e.clientX, t.y - e.clientY) })).sort((a, b) => a.d - b.d)[0];
    const address = place && place.d < 26 ? place.t.a : view.pickAddress(colony, e.clientX, e.clientY);
    if (address) {
      send(address);
      return;
    }
    if (!p) return;
    if (!w.isKnown(p.x, p.y)) {
      if (!colony.unlocked('counting')) say('Nobody has charted that yet. One thing at a time.');
      else if (w.survey) say('The survey party is still out. One expense claim at a time.');
      else if (w.sendSurvey(p.x, p.y)) say('Survey party sent into the mist.');
      else say('Nobody is free to go. Try again in a moment.');
      paint();
      return;
    }
    const result = colony.dropCrumbs(p.x, p.y);
    if (result === 'empty') say('Out of crumbs. More in a few seconds.');
    if (result === 'blocked') say('No room for a crumb there.');
    paint();
  });

  // -------------------------------------------------------- celebrations
  const middle = () => ({ x: innerWidth / 2, y: innerHeight * 0.45 });
  const PRIZES = {
    windfall: ['Windfall!', 'She was carrying lunch.'], rush: ['Rush hour!', 'Everybody runs, and all income is doubled.'], boom: ['Baby boom!', 'Free eggs, about to hatch.'], catering: ['Free catering!', 'Lunch has been dropped round the nest.'],
  } as const;
  $('gold').addEventListener('click', () => {
    colony.extras.catch();
    cheer();
  });
  const cheer = () => {
    const x = colony.extras;
    for (const e of x.news.splice(0)) {
      if (e.kind === 'flying') sound.play('shine');
      else if (e.kind === 'offered') sound.play('job');
      else if (e.kind === 'sheet') sound.play('pick', e.n / JOB.sheets);
      else if (e.kind === 'late') say('Too late for that one. There will be another.');
      else if (e.kind === 'caught') {
        const at = view.treats.at ?? middle();
        const [name, what] = PRIZES[e.prize];
        sound.play('catch');
        presents += e.food;
        party.burst(at.x, at.y, 70);
        party.pop(at.x, at.y, e.food ? `+${fmt(e.food)}` : name, 'gold');
        view.jolt(0.5);
        say(`${name} ${what}${e.streak > 1 ? ` ${e.streak} in a row: ${Math.round((e.streak - 1) * GOLD.more * 100)}% more.` : ''}`, 5000);
        paint();
      } else if (e.kind === 'done') {
        sound.play('win');
        presents += e.food;
        const r = $('job').getBoundingClientRect();
        const at = r.width ? { x: r.x + r.width / 2, y: r.y } : middle();
        party.burst(at.x, at.y, 60);
        party.pop(at.x, at.y - 10, `+${fmt(e.food)}`, 'gold');
        say(`Done! ${fmt(e.food)} food${e.star ? `, and a gold star: all income up 1% for good. That makes ${x.stars}.` : '.'}`, 5000);
        paint();
      }
    }
  };
  /** Prizes since last time, which have had their own fuss. */
  let presents = 0;
  /** What was true last time, so that only news is news. */
  let seen: { c: Colony; act: string; food: number; earned: number; held: number; boss: number; kills: number; floors: number; at: RegionId } | undefined;
  const notice = () => {
    const c = colony;
    const w = c.world;
    const now = { c, act: c.beat?.act ?? '', food: Math.floor(Math.log10(Math.max(1, c.earned))), earned: c.earned, held: w.city?.taken ?? 0, boss: w.bugs?.bossDown ?? 0, kills: w.bugs?.kills ?? 0, floors: c.housing, at: w.region };
    const was = seen;
    seen = now;
    const given = presents;
    presents = 0;
    if (!was || was.c !== c || was.at !== now.at) {
      if (was?.c === c && !c.visiting && was.act !== now.act && now.act) heading(now.act);
      return;
    }
    if (now.act !== was.act && now.act) heading(now.act);
    // One, ten and a hundred of every size of number: 1K, 1M, 1B.
    if (now.food > was.food && now.food >= 3 && now.food % 3 === 0) {
      party.title('Earned in all', `${sizeName(now.food)} food`);
      party.cannons();
      sound.play('fanfare');
    }
    if (now.boss > was.boss) {
      party.cannons();
      view.jolt(1.6);
      sound.play('fanfare');
    }
    if (view.inside) return;
    if (now.held > was.held) {
      const last = w.city!.list.filter((a) => a.state === 'ours').map((a) => view.spot(a.x, a.y, 12)).find((p) => p);
      const at = last ?? middle();
      party.burst(at.x, at.y, 80);
      party.pop(at.x, at.y, 'OURS', 'gold');
      view.jolt(1);
    }
    const nest = view.spot(0, 0, 5);
    if (!nest) return;
    if (now.floors > was.floors) party.burst(nest.x, nest.y, 40);
    if (now.earned - was.earned - given > 0.5) party.pop(nest.x + (Math.random() - 0.5) * 60, nest.y, `+${fmt(now.earned - was.earned - given)}`);
  };
  const heading = (act: string) => {
    const [small, big] = act.split(': ');
    party.title(small, big ?? small);
    party.cannons();
    sound.play('fanfare');
  };
  /** Spots on the ground that nothing on screen is covering, in two rough rows. */
  const scatter = (n: number) => {
    const wide = innerWidth > 760;
    const card = $('now').getBoundingClientRect();
    const [left, right] = [wide ? 340 : 34, wide ? card.left - 30 : innerWidth - 90];
    const [top, bottom] = [wide ? 150 : card.bottom + (['campus', 'moon', 'space'].includes(colony.world.region) ? 115 : 50), innerHeight - (wide ? 170 : 270)];
    const row = Math.ceil(n / 2);
    return Array.from({ length: n }, (_, k) => {
      const x = left + ((right - left) * ((k % row) + 0.2 + Math.random() * 0.6)) / row;
      const y = top + Math.max(60, bottom - top) * ((k < row ? 0.05 : 0.55) + Math.random() * 0.4);
      return view.pick(x, y);
    }).filter((p) => !!p);
  };
  /** The parts that move with the picture. */
  const treat = (real: number) => {
    const x = colony.extras;
    const free = !view.inside && !view.looking && !reading && !document.querySelector('dialog[open]');
    x.watched = free;
    x.scatter = scatter;
    const { target } = view.controls;
    x.look.x = target.x;
    x.look.y = target.z;
    const span = Math.max(9, Math.min(60, view.camera.position.distanceTo(target) * 0.42));
    x.look.wide = span * Math.min(1.1, (innerWidth / innerHeight) * 0.75);
    x.look.deep = span * 0.6;
    cheer();
    party.frame(real);
    const { at } = view.treats;
    const gold = $('gold');
    gold.hidden = !free || !at;
    if (at) gold.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`;
  };
  const paintJob = () => {
    const { job, rush } = colony.extras;
    $('job').hidden = !job;
    document.body.classList.toggle('busy', !!job);
    if (job) {
      const done = Math.min(job.need, colony.extras.count(job));
      $('jobTitle').textContent = job.title;
      $('jobTime').textContent = `${Math.ceil(job.left)}s`;
      $('jobTask').textContent = `${job.task}: ${fmt(done)} of ${fmt(job.need)}`;
      $('job').style.setProperty('--p', String(done / job.need));
      $('job').classList.toggle('hurry', job.left < 10);
      $('jobPay').textContent = `Pays ${fmt(job.reward)} food and a gold star`;
    }
    $('buff').hidden = !rush;
    if (rush) $('buff').textContent = `Rush hour: double income, ${Math.ceil(rush)}s`;
  };

  // -------------------------------------------------------------- start
  const saved = decode(recall());
  start(saved?.colony ?? new Colony(7));
  if (saved) welcomeBack((Date.now() - saved.at) / 1000);
  setInterval(save, 10000);
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });

  // Camera shortcuts for screenshots while developing.
  if (import.meta.env.MODE === 'shots')
    Object.assign(window, {
      __look: (x: number, y: number, back: number, up: number) => {
        view.controls.target.set(x, 0, y);
        view.camera.position.set(x, up, y + back);
      },
      __step: () => {
        colony.world.startHuman();
        colony.world.human!.steps.push({ x: 40, y: -20, h: -0.5, left: true, at: colony.world.time + 0.1, landed: false }, { x: 60, y: 14, h: -0.5, left: false, at: colony.world.time + 1.6, landed: false });
        view.controls.target.set(30, 0, -5);
        view.camera.position.set(20, 45, 75);
        setTimeout(() => (speed = 0), 500);
      },
      __run: (seconds: number) => {
        for (let k = 0; k < seconds * 30; k++) colony.step();
        const g = colony.world.hauls.find((h) => h.who) ?? colony.world.bugs!.list.find((b) => b.scared) ?? colony.world.traffic?.cars[0] ?? colony.world.city?.target ?? { x: 0, y: 0 };
        speed = 0;
        view.controls.target.set(g.x, 4, g.y);
        view.camera.position.set(g.x + 14, 26, g.y + 42);
      },
      __info: () => ({ ...view.renderer.info.render }),
      __haul: () => colony.world.hauls.find((h) => h.moving) ?? colony.world.city!.target,
      __at: () => colony.world.city!.target,
      __side: (x: number, y: number, dx: number, dy: number, up: number) => {
        view.controls.target.set(x, 4, y);
        view.camera.position.set(x + dx, up, y + dy);
      },
      __c: () => colony,
      __banks: () => colony.world.banks,
      __globe: () => ({ w: colony.world, g: (view as unknown as { globe: unknown }).globe, a: view }),
      __boss: () => colony.world.bugs!.list.find((b) => b.type.boss),
      __cat: (asleep: boolean) => {
        const b = colony.world.bugs!.list.find((k) => k.type.id === 'chairman')!;
        Object.assign(b, { x: 40, y: -40, px: 40, py: -40, h: 0.9, asleep });
        speed = 0;
        view.controls.target.set(40, 8, -38);
        view.camera.position.set(62, 38, 45);
      },
      __zoo: () => {
        const list = colony.world.bugs!.list;
        list.length = 0;
        Object.values(BUGS).filter((t) => (t.region ?? 'yard') === colony.world.region).forEach((type, k) => {
          const x = type.boss ? -4 : (k % 5) * 9 - 26;
          const y = type.boss ? 8 : 34 + Math.floor(k / 5) * 9;
          list.push({ id: 900 + k, type, x, y, px: x, py: y, hx: x, hy: y, clock2: 0, asleep: false, scared: 0, puff: 1, node: 0, next: -1, h: 0.5, hp: 1e9, max: 1e9, clock: 0, goal: 0, calm: 0, seen: true, meals: 3, lift: type.id === 'downsizer' ? 1.5 : 0 });
        });
        speed = 0;
        view.controls.target.set(-6, 0, 30);
        view.camera.position.set(-2, 24, 66);
      },
    });
  let last = performance.now();
  let pending = 0;
  let paintAt = 0;
  let newsAt = 0;
  let noticeAt = 0;
  let before = 0;
  const wire = (now: number) => {
    if (now - newsAt < 9000 && newsAt) return;
    newsAt = now;
    $('news').textContent = headline(colony);
    const p = sharePrice(colony);
    const up = before ? (p / before - 1) * 100 : 0;
    before = p;
    $('quote').textContent = `QNCO ${p.toFixed(2)} ${up < -0.05 ? '▼' : '▲'} ${Math.abs(up).toFixed(1)}%`;
    const { war } = colony;
    $('rivalQuote').hidden = !war || war.taken;
    if (war) $('rivalQuote').textContent = `CNSD ${((war.health / WAR.nestHealth) * 88 - war.kills * 0.004 + 4).toFixed(2)} ▼`;
  };
  const frame = (now: number) => {
    const gap = (now - last) / 1000;
    last = now;
    // Browsers stop hidden tabs. Pay that time out as time away.
    if (gap > 5 && speed > 0) welcomeBack(gap);
    const real = Math.min(0.25, gap);
    pending += real * speed;
    const t0 = performance.now();
    while (pending >= CFG.dt) {
      colony.step();
      pending -= CFG.dt;
      // Slow machine: run slower rather than freeze.
      if (performance.now() - t0 > 40) pending = Math.min(pending, CFG.dt * 0.99);
    }
    view.inset = innerWidth > 760 && dept ? 352 : 0;
    view.render(colony, pending / CFG.dt, real, speed > 0);
    const scene = { inside: view.inside, onHold: view.inside || !!reading || menu.open || $<HTMLDialogElement>('road').open, far: view.camera.position.distanceTo(view.controls.target), running: speed > 0 };
    sound.frame(colony, scene, real);
    treat(real);
    const tag = $('tag');
    tag.hidden = !view.guestAt || view.inside;
    if (view.guestAt) {
      tag.textContent = view.guestAt.name;
      tag.style.transform = `translate(${view.guestAt.x}px, ${view.guestAt.y}px) translate(-50%, -100%)`;
    }
    const pool = $('tags');
    while (pool.children.length < view.tags.length) pool.append(Object.assign(document.createElement('div'), { innerHTML: '<b></b><i></i>' }));
    [...pool.children].forEach((el, k) => {
      const t = view.tags[k];
      const h = el as HTMLElement;
      h.hidden = !t || view.inside;
      if (!t) return;
      const [name, bar] = el.children as unknown as HTMLElement[];
      const called = t.bug.scared && !t.bug.type.trouble ? SHOUTS[t.bug.id % SHOUTS.length] : t.bug.asleep ? `${t.bug.type.name} (asleep)` : t.bug.type.name;
      if (name.textContent !== called) name.textContent = called;
      bar.style.setProperty('--p', String(Math.max(0, t.bug.hp / t.bug.max)));
      h.classList.toggle('target', colony.world.strike === t.bug);
      h.style.transform = `translate(${t.x}px, ${t.y}px) translate(-50%, -100%)`;
    });
    const meets = $('meets');
    while (meets.children.length < view.tables.length) meets.append(Object.assign(document.createElement('div'), { innerHTML: '<b></b><small></small>' }));
    [...meets.children].forEach((el, k) => {
      const t = view.tables[k];
      const h = el as HTMLElement;
      h.hidden = !t || view.inside;
      if (!t) return;
      const [title, size] = [t.m.title, `${t.m.seats} in a meeting`];
      if (el.children[0].textContent !== title) el.children[0].textContent = title;
      if (el.children[1].textContent !== size) el.children[1].textContent = size;
      h.style.transform = `translate(${t.x}px, ${t.y}px) translate(-50%, -100%)`;
    });
    const signs = $('places');
    while (signs.children.length < view.places.length) signs.append(Object.assign(document.createElement('div'), { innerHTML: '<b></b><i></i>' }));
    [...signs.children].forEach((el, k) => {
      const t = view.places[k];
      const h = el as HTMLElement;
      h.hidden = !t || view.inside;
      if (!t) return;
      const { a } = t;
      const [name, bar] = el.children as unknown as HTMLElement[];
      if (name.textContent !== a.name) name.textContent = a.name;
      bar.style.setProperty('--p', String(left(a)));
      h.classList.toggle('open', a.state === 'open');
      h.classList.toggle('threat', a.threat);
      h.classList.toggle('target', colony.world.city?.target === a);
      h.style.transform = `translate(${t.x}px, ${t.y}px) translate(-50%, -100%)`;
    });
    document.body.classList.toggle('looking', view.looking);
    if (colony.world.city?.news) {
      say(colony.world.city.news);
      colony.world.city.news = '';
    }
    if (colony.fee) {
      say(`A Consultant reached the nest and billed you ${fmt(colony.fee)} food.`);
      colony.fee = 0;
    }
    if (now - paintAt > 200) {
      paintAt = now;
      paint();
      wire(now);
      paintJob();
      if (now - noticeAt > 1200) {
        noticeAt = now;
        notice();
      }
      sound.watch(colony, scene);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

try {
  boot();
} catch (err) {
  console.error(err);
  say('The 3D view could not start. Check that WebGL is on in this browser.', 1e8);
}
