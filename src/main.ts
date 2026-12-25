import './style.css';
import { CFG } from './sim/config';
import { State, World } from './sim/world';
import { View } from './render/view';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view');
const note = $('note');
let noteTimer = 0;
function say(text: string, ms = 3500): void {
  note.textContent = text;
  note.classList.remove('off');
  clearTimeout(noteTimer);
  noteTimer = window.setTimeout(() => note.classList.add('off'), ms);
}

function boot(): void {
  const params = new URLSearchParams(location.search);
  let seed = Number(params.get('seed')) || 7;
  let headcount = Math.min(CFG.maxAnts, Number(params.get('ants')) || 40);
  let speed = 1;
  let world!: World;
  const view = new View(canvas);

  const slider = $<HTMLInputElement>('headcount');
  const toSlider = (n: number) => Math.log(n) / Math.log(CFG.maxAnts);
  const setHeadcount = (n: number) => {
    headcount = n;
    world.setPopulation(n);
    $('count').textContent = n.toLocaleString();
    slider.setAttribute('aria-valuetext', `${n} ants`);
  };
  const newSite = (s: number) => {
    seed = s;
    world = new World(seed);
    world.setPopulation(headcount);
    view.load(world);
    follow(false);
  };

  const shadowButton = $('shadow');
  const follow = (on: boolean) => {
    view.follow = -1;
    if (on) {
      const out = [...Array(world.count).keys()].filter((i) => world.state[i] !== State.Inside);
      view.follow = out.length ? out[Math.floor(Math.random() * out.length)] : 0;
      const t = view.controls.target;
      view.camera.position.sub(t).setLength(13).add(t);
      say(`Now following employee #${String(view.follow + 1).padStart(4, '0')}.`);
    }
    shadowButton.setAttribute('aria-pressed', String(on));
  };

  newSite(seed);
  slider.value = String(toSlider(headcount));
  setHeadcount(headcount);
  slider.addEventListener('input', () => setHeadcount(Math.round(Math.pow(CFG.maxAnts, Number(slider.value)))));

  const speeds = [...document.querySelectorAll<HTMLButtonElement>('#speeds button')];
  for (const b of speeds)
    b.addEventListener('click', () => {
      speed = Number(b.dataset.speed);
      for (const o of speeds) o.setAttribute('aria-pressed', String(o === b));
    });
  shadowButton.addEventListener('click', () => follow(view.follow < 0));
  $('scent').addEventListener('click', (e) => {
    const b = e.currentTarget as HTMLElement;
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    view.showScent = on;
  });
  $('home').addEventListener('click', () => {
    follow(false);
    view.resetCamera();
  });
  $('site').addEventListener('click', () => {
    newSite(1 + Math.floor(Math.random() * 1e6));
    say('New site approved.');
  });

  // A tap drops food. A drag moves the camera.
  let down: { x: number; y: number; id: number } | undefined;
  let touches = 0;
  canvas.addEventListener('pointerdown', (e) => {
    touches++;
    down = touches === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : undefined;
  });
  canvas.addEventListener('pointercancel', () => {
    touches = Math.max(0, touches - 1);
    down = undefined;
  });
  canvas.addEventListener('pointerup', (e) => {
    touches = Math.max(0, touches - 1);
    if (!down || down.id !== e.pointerId || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
    down = undefined;
    const p = view.pick(e.clientX, e.clientY);
    if (!p) return;
    if (!world.dropFood(p.x, p.y)) say(world.sources.length >= 24 ? 'That is plenty of food for now.' : 'No room for food there.');
  });

  let last = performance.now();
  let pending = 0;
  let frames = 0;
  let simMs = 0;
  let steps = 0;
  let statsAt = last;
  const frame = (now: number) => {
    const real = Math.min(0.25, (now - last) / 1000);
    last = now;
    pending += real * speed;
    const t0 = performance.now();
    while (pending >= CFG.dt) {
      world.step();
      steps++;
      pending -= CFG.dt;
      // Slow machine: run slower rather than freeze.
      if (performance.now() - t0 > 40) pending = Math.min(pending, CFG.dt * 0.99);
    }
    simMs += performance.now() - t0;
    view.render(world, pending / CFG.dt, real);
    frames++;
    if (now - statsAt > 500) {
      $('delivered').textContent = world.delivered.toLocaleString();
      $('rate').textContent = world.rate.toFixed(1);
      $('trip').textContent = world.avgTrip ? `${world.avgTrip.toFixed(1)}s` : '–';
      $('productive').textContent = `${Math.round(world.productive * 100)}%`;
      $('perf').textContent = `${Math.round((frames * 1000) / (now - statsAt))} fps, ${(steps ? simMs / steps : 0).toFixed(1)} ms/step`;
      frames = simMs = steps = 0;
      statsAt = now;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  say('Click the ground to drop food. Drag to move, scroll to zoom, right-drag to turn.', 9000);
}

try {
  boot();
} catch (err) {
  console.error(err);
  note.textContent = 'The 3D view could not start. Check that WebGL is on in this browser.';
}
