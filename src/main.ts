import './style.css';
import { RANKS, TRAITS, type RankId, type TraitId } from './sim/abilities';
import { Colony, EGG_COST } from './sim/colony';
import { CFG } from './sim/config';
import { State } from './sim/world';
import { BEATS, introducedBy, type Beat } from './sim/story';
import { WAR } from './sim/war';
import { View } from './render/view';
import { portrait } from './portrait';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const SAVE_KEY = 'queen-and-co';
const canvas = $<HTMLCanvasElement>('view');
const note = $('note');
let noteTimer = 0;
function say(text: string, ms = 4500): void {
  note.textContent = text;
  note.classList.remove('off');
  clearTimeout(noteTimer);
  noteTimer = window.setTimeout(() => note.classList.add('off'), ms);
}

const press = (b: HTMLElement, on: boolean) => b.setAttribute('aria-pressed', String(on));
const pressed = (b: HTMLElement) => b.getAttribute('aria-pressed') === 'true';

function fmt(n: number): string {
  if (n < 10 && n % 1 > 0.049) return n.toFixed(1);
  if (n < 10000) return Math.floor(n).toLocaleString();
  const units = ['K', 'M', 'B', 'T'];
  let u = -1;
  while (n >= 1000 && u < units.length - 1) {
    n /= 1000;
    u++;
  }
  return `${n < 100 ? (Math.floor(n * 10) / 10).toFixed(1) : Math.floor(n)}${units[u]}`;
}

function duration(s: number): string {
  const m = Math.floor(s / 60);
  if (m < 1) return `${Math.floor(s)} seconds`;
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'}`;
  const h = Math.floor(m / 60);
  return `${h} hour${h === 1 ? '' : 's'}${m % 60 ? ` ${m % 60} min` : ''}`;
}

const encode = (c: Colony) => btoa(JSON.stringify(c.save(Date.now())));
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
function store(value: string): boolean {
  try {
    localStorage.setItem(SAVE_KEY, value);
    return true;
  } catch {
    return false;
  }
}
function recall(): string {
  try {
    return localStorage.getItem(SAVE_KEY) ?? '';
  } catch {
    return '';
  }
}

interface Card {
  el: HTMLButtonElement;
  name: HTMLElement;
  effect: HTMLElement;
  cost: HTMLElement;
}
function card(species: string, buy: () => void): Card {
  const el = document.createElement('button');
  el.className = 'buy';
  const [name, cost, effect, from] = ['b', 'em', 'span', 'i'].map((t) => el.appendChild(document.createElement(t)));
  from.textContent = species;
  el.addEventListener('click', buy);
  return { el, name, effect, cost };
}
function price(el: HTMLElement, have: number, cost: number): void {
  const can = have >= cost;
  el.classList.toggle('can', can);
  el.setAttribute('aria-disabled', String(!can));
  el.style.setProperty('--p', String(Math.min(1, have / cost)));
}

function boot(): void {
  const view = new View(canvas);
  let colony!: Colony;
  let speed = 1;

  const start = (c: Colony) => {
    colony = c;
    c.onMemo = openMemo;
    closeMemo();
    view.load(c);
    follow(false);
    $<HTMLInputElement>('diggers').value = String(Math.round(c.diggers * 100));
    paint();
  };
  // ------------------------------------------------------------- story
  /** What a beat puts on the table: its label, price and how to take it. */
  const deal = (b: Beat) => {
    if (!b.offer || b.offer === 'digging') return undefined;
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
  const closeMemo = () => {
    reading = undefined;
    $('memo').hidden = true;
  };
  const openMemo = (b: Beat) => {
    reading = b;
    const d = deal(b);
    $('memoFace').innerHTML = portrait(b.who);
    $('memoWho').textContent = b.who.name;
    $('memoJob').textContent = b.who.job;
    $('memoTitle').textContent = b.title;
    $('memoText').textContent = b.memo;
    $('memoFact').textContent = d ? `True story: ${d.fact}` : b.offer === 'digging' ? 'Diggers haul soil out to the mound. Spend soil on new chambers in the Nest section.' : b.id === 'start' ? 'Click the ground to drop a crumb for your ant to find.' : '';
    $('memoClose').textContent = d ? 'Later' : 'On it';
    $('memo').hidden = false;
    $('memo').scrollTop = 0;
    note.classList.add('off');
    $('panel').classList.remove('open');
    press($('open'), false);
    $('open').setAttribute('aria-expanded', 'false');
    save();
    paint();
  };
  const accept = (b: Beat | undefined) => {
    const d = b && deal(b);
    if (!d || !d.buy()) return;
    closeMemo();
    say(`${b.who.name} is on the payroll.`);
    paint();
    save();
  };
  $('memoClose').addEventListener('click', closeMemo);
  $('memoBuy').addEventListener('click', () => accept(reading));
  $('nowBuy').addEventListener('click', () => accept(colony.beat));
  $('nowMore').addEventListener('click', () => {
    if (colony.visitor) {
      if (view.inside) look(false);
      follow(false);
      view.watchGuest();
    } else if (colony.beat) openMemo(colony.beat);
  });
  const paintDeal = (el: HTMLElement, b: Beat | undefined) => {
    const d = b && deal(b);
    el.hidden = !d;
    if (!d) return;
    const [name, cost, effect] = el.children;
    name.textContent = `Learn ${d.name}`;
    cost.textContent = `${fmt(d.cost)} food`;
    effect.textContent = d.effect;
    price(el, colony.food, d.cost);
  };
  const paintStory = () => {
    const c = colony;
    const b = c.beat;
    const v = c.visitor;
    if (reading && deal(reading)?.owned()) closeMemo();
    if (reading) paintDeal($('memoBuy'), reading);
    const open = b && c.offered && b.offer ? b : undefined;
    const face = open ? open.who : undefined;
    if ($('nowFace').dataset.who !== (face?.name ?? '')) {
      $('nowFace').dataset.who = face?.name ?? '';
      $('nowFace').innerHTML = face ? portrait(face) : '';
    }
    $('act').textContent = b ? b.act : 'End of act four';
    $('trouble').textContent = c.weather !== 'clear' ? (b?.trouble ?? '') : '';
    paintDeal($('nowBuy'), open);
    $('nowMore').hidden = !(open || v);
    let share = -1;
    if (!b) {
      $('nowTitle').textContent = 'The patio is next';
      $('nowText').textContent = 'That is the story so far. Keep growing: you will need everyone.';
    } else if (v) {
      $('nowTitle').textContent = 'Someone is coming';
      $('nowText').textContent = 'A stranger is walking up to the nest.';
      $('nowMore').textContent = 'Go and see';
    } else if (open) {
      $('nowTitle').textContent = open.title;
      $('nowText').textContent = `${open.who.name}, ${open.who.job}`;
      $('nowMore').textContent = 'Read the memo';
      if (open.offer === 'digging') {
        $('nowText').textContent = 'Collect soil and dig your first chamber.';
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
    $('warBox').hidden = !war;
    if (war) {
      const coming = war.raiders + war.toSend;
      $('warNews').textContent = war.taken
        ? `Their nest is yours. ${fmt(war.kills)} rivals beaten, ${fmt(c.world.lost)} of ours lost.`
        : `${war.march ? `Their nest: ${Math.ceil((war.health / WAR.nestHealth) * 100)}% standing.` : war.underway ? `Raid! ${coming} rival${coming === 1 ? '' : 's'} on the loose.` : 'All quiet.'} ${fmt(war.kills)} beaten, ${fmt(c.world.lost)} lost.`;
      $('soldierRow').hidden = !c.ranks.soldier;
      $<HTMLInputElement>('soldiers').value = String(Math.round(c.soldiers * 100));
      $('soldiersOut').textContent = `${Math.round(c.soldiers * 100)}%`;
      $('march').hidden = !c.canMarch;
      press($('march'), war.march);
      $('march').textContent = war.march ? 'Call them back' : 'March on their nest';
      $('visit').textContent = war.taken ? 'See the branch' : war.alarm >= 0 ? 'See the raid' : 'See their nest';
      if (war.underway && !raiding && !reading) say('Raid! Consolidated is coming for the food.');
      raiding = war.underway;
    }
    $('nestBox').hidden = !c.unlocked('digging');
    $('staffBox').hidden = !RANKS.some((r) => c.ranks[r.id]) && !c.traits.size;
  };

  const welcomeBack = (seconds: number) => {
    const got = colony.awayFor(seconds);
    if (got.seconds > 60 && got.food >= 1)
      say(`While you were out for ${duration(got.seconds)}, the colony brought in ${fmt(got.food)} food and ${fmt(got.soil)} soil.`, 9000);
  };
  const save = () => store(encode(colony));

  // ------------------------------------------------------------- panel
  /** Puts whoever taught an ability next to its card. */
  const staffed = (id: RankId | TraitId, el: HTMLElement) => {
    const { who } = BEATS[introducedBy(id)];
    const row = document.createElement('div');
    row.className = 'staff';
    const face = document.createElement('div');
    face.innerHTML = portrait(who);
    face.title = who.name;
    row.append(face, el);
    return row;
  };
  const rankCards = RANKS.map((r) => {
    const c = card(r.species, () => {
      if (colony.buyRank(r.id)) paint();
    });
    return { r, row: staffed(r.id, c.el), ...c };
  });
  const traitCards = TRAITS.map((t) => {
    const el = document.createElement('div');
    el.className = 'owned';
    el.append(Object.assign(document.createElement('b'), { textContent: t.name }), t.effect);
    return { t, row: staffed(t.id, el) };
  });
  /** Swaps children only when the list really changes, so focus and hover survive. */
  const fill = (box: HTMLElement, items: HTMLElement[]) => {
    if (items.length !== box.children.length || items.some((e, i) => box.children[i] !== e)) box.replaceChildren(...items);
  };

  const paint = () => {
    paintStory();
    const c = colony;
    const w = c.world;
    $('food').textContent = fmt(c.food);
    $('soil').textContent = fmt(c.soil);
    $('foodRate').textContent = `+${fmt(c.foodRate)}/s`;
    $('soilRate').textContent = `+${fmt(c.soilRate)}/s`;
    $('ants').textContent = `${w.count.toLocaleString()} / ${c.capacity.toLocaleString()}`;
    $('eggs').textContent = c.eggs.length ? `${c.eggs.length} egg${c.eggs.length === 1 ? '' : 's'}` : c.full ? 'Nest is full' : !c.laying ? 'Not laying' : c.food < EGG_COST ? 'Needs food' : 'Laying';

    const next = Math.min(CFG.maxAnts, Math.floor(c.capacity * 1.6));
    $('digEffect').textContent = c.housingMaxed ? 'The nest is as big as it gets' : `Room for ${c.capacity.toLocaleString()} → ${next.toLocaleString()} ants`;
    $('digCost').textContent = c.housingMaxed ? '' : `${fmt(c.housingCost)} soil`;
    price($('dig'), c.housingMaxed ? 0 : c.soil, c.housingCost);
    $<HTMLInputElement>('diggers').value = String(Math.round(c.diggers * 100));
    $('diggersOut').textContent = `${Math.round(c.diggers * 100)}%`;
    press($('laying'), c.laying);
    $('laying').textContent = c.laying ? 'Queen is laying' : 'Queen is resting';

    const seen = rankCards.filter((k) => c.ranks[k.r.id] > 0);
    fill($('ranks'), seen.map((k) => k.row));
    for (const k of seen) {
      const rank = c.ranks[k.r.id];
      const maxed = rank >= k.r.max;
      const cost = c.rankCost(k.r.id);
      k.name.textContent = rank ? `${k.r.name} ${rank}` : k.r.name;
      k.effect.textContent = maxed ? k.r.effect(rank) : `${k.r.effect(rank).split(',')[0].replace(/ .*/, '')} → ${k.r.effect(rank + 1)}`;
      k.cost.textContent = maxed ? 'Fully evolved' : fmt(cost);
      price(k.el, maxed ? 0 : c.food, maxed ? 1 : cost);
    }
    fill($('owned'), traitCards.filter((k) => c.traits.has(k.t.id)).map((k) => k.row));

    $('crumbs').textContent = view.inside ? 'Drag to look around' : c.crumbs ? `${c.crumbs} crumb${c.crumbs === 1 ? '' : 's'}: click the ground` : 'More crumbs soon';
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
  $('march').addEventListener('click', () => {
    colony.marching = !colony.marching;
    paint();
  });
  $('visit').addEventListener('click', () => {
    if (!colony.war) return;
    if (view.inside) look(false);
    follow(false);
    const { war } = colony;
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
  $('open').addEventListener('click', () => {
    const on = $('panel').classList.toggle('open');
    $('open').setAttribute('aria-expanded', String(on));
    press($('open'), on);
  });

  // -------------------------------------------------------------- menu
  const menu = $<HTMLDialogElement>('menu');
  const code = $<HTMLTextAreaElement>('code');
  const reset = $('reset');
  $('menuOpen').addEventListener('click', () => {
    code.value = encode(colony);
    reset.textContent = 'Start over';
    $('history').replaceChildren(
      ...BEATS.slice(0, colony.chapter + (colony.offered ? 1 : 0)).map((b) => {
        const d = document.createElement('details');
        d.append(
          Object.assign(document.createElement('summary'), { textContent: `${b.who.name}: ${b.title}` }),
          Object.assign(document.createElement('p'), { textContent: b.memo }),
        );
        return d;
      }),
    );
    menu.showModal();
  });
  $('menuClose').addEventListener('click', () => menu.close());
  $('scent').addEventListener('click', () => {
    press($('scent'), !pressed($('scent')));
    view.showScent = pressed($('scent'));
  });
  reset.addEventListener('click', () => {
    if (reset.textContent === 'Start over') {
      reset.textContent = 'Erase this colony?';
      return;
    }
    start(new Colony(1 + Math.floor(Math.random() * 1e6)));
    save();
    menu.close();
    say('A new queen has landed.');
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
  const speeds = [...document.querySelectorAll<HTMLButtonElement>('#speeds button')];
  for (const b of speeds)
    b.addEventListener('click', () => {
      speed = Number(b.dataset.speed);
      for (const o of speeds) press(o, o === b);
    });
  $('gift').addEventListener('click', () => {
    const extra = 1000 + colony.food;
    colony.food += extra;
    colony.earned += extra;
    colony.soil += 200 + colony.soil;
    paint();
  });

  // ------------------------------------------------------------ crumbs
  // A tap drops a crumb. A drag moves the camera.
  let down: { x: number; y: number; id: number } | undefined;
  const touches = new Set<number>();
  canvas.addEventListener('pointerdown', (e) => {
    touches.add(e.pointerId);
    down = touches.size === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : undefined;
  });
  addEventListener('pointercancel', (e) => {
    touches.delete(e.pointerId);
    down = undefined;
  });
  addEventListener('pointerup', (e) => {
    touches.delete(e.pointerId);
    if (!down || down.id !== e.pointerId) return;
    const still = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6;
    down = undefined;
    if (!still || view.inside) return;
    const p = view.pick(e.clientX, e.clientY);
    if (!p) return;
    const result = colony.dropCrumbs(p.x, p.y);
    if (result === 'empty') say('Out of crumbs. More in a few seconds.');
    if (result === 'blocked') say('No room for a crumb there.');
    paint();
  });

  // -------------------------------------------------------------- start
  const saved = decode(recall());
  start(saved?.colony ?? new Colony(7));
  if (saved) welcomeBack((Date.now() - saved.at) / 1000);
  setInterval(save, 10000);
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });

  let last = performance.now();
  let pending = 0;
  let frames = 0;
  let simMs = 0;
  let steps = 0;
  let statsAt = last;
  let paintAt = 0;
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
      steps++;
      pending -= CFG.dt;
      // Slow machine: run slower rather than freeze.
      if (performance.now() - t0 > 40) pending = Math.min(pending, CFG.dt * 0.99);
    }
    simMs += performance.now() - t0;
    view.inset = innerWidth > 860 ? 346 : 0;
    view.render(colony, pending / CFG.dt, real, speed > 0);
    const tag = $('tag');
    tag.hidden = !view.guestAt || view.inside;
    if (view.guestAt && colony.visitor) {
      tag.textContent = colony.visitor.beat.who.name;
      tag.style.transform = `translate(${view.guestAt.x}px, ${view.guestAt.y}px) translate(-50%, -100%)`;
    }
    frames++;
    if (now - paintAt > 200) {
      paintAt = now;
      paint();
    }
    if (now - statsAt > 1000) {
      $('perf').textContent = `${Math.round((frames * 1000) / (now - statsAt))} fps, ${(steps ? simMs / steps : 0).toFixed(1)} ms/step`;
      frames = simMs = steps = 0;
      statsAt = now;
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
