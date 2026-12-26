import * as THREE from 'three';
import { buyer, BUYERS } from '../sim/bids';
import type { Address } from '../sim/city';
import { Rng } from '../sim/rng';
import type { World } from '../sim/world';
import { AntBatch, bodySize } from './ants';
import { box, drum, paint } from './city';
import { ball, solid } from './country';
import { misty } from './mist';
import { earthMap, glow, merged, rough, tube } from './moon';
import { FOLDED } from './terrain';

type Geo = THREE.BufferGeometry;
type Dir = [number, number, number];
const WHITE = '#eef0f1';
const DARK = '#3b4048';
const BLUE = '#1f4fa8';
const RED = '#c4262e';
const GOLD = '#ffc81f';
const STEEL = '#c9ced3';
const N = 26;
/** Marks round the edge of each world, that light up as a landing goes on. */
const PIPS = 28;
const { smoothstep, clamp } = THREE.MathUtils;

// -------------------------------------------------------------- the worlds

/** Lumpy, but the same lumps every time. */
const lump = (x: number, y: number, z: number, k: number) => 0.5 + 0.25 * (Math.sin(x * k + y * k * 1.7 + 1.3) + Math.cos(z * k * 1.3 - x * k * 0.6 + y * k));
const mix = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t, 0, 1));
/** How near a direction is to a spot, 1 on it and 0 off the edge of it. */
const spot = ([x, y, z]: Dir, at: Dir, size: number, wide = 1) => {
  const l = Math.hypot(...at);
  const [dx, dy, dz] = [(x - at[0] / l) / wide, y - at[1] / l, z - at[2] / l];
  return Math.max(0, 1 - Math.hypot(dx, dy, dz) / size);
};
/** A face is in or out of a crater, on its lip, or nowhere near. */
const PITS: [Dir, number][] = [[[0.5, 0.5, 0.7], 0.32], [[-0.6, 0.4, 0.6], 0.26], [[0, 0.75, 0.5], 0.2], [[-0.1, 0.15, 1], 0.24], [[0.9, 0.2, 0.2], 0.3], [[-0.9, 0.3, -0.1], 0.3], [[0.2, 0.9, -0.3], 0.26], [[-0.4, 0.7, -0.5], 0.3], [[0.6, 0.5, -0.6], 0.28]];
const pitted = (d: Dir, base: string, low: string, high: string) => {
  const k = mix(base, high, lump(...d, 5) * 0.5);
  for (const [at, size] of PITS) {
    const s = spot(d, at, size);
    if (s > 0.28) return mix(low, base, 0.25);
    if (s > 0) return new THREE.Color(high);
  }
  return k;
};

interface Look {
  /** How big, and how far off the floor the middle of it is. */
  r: number;
  up: number;
  shade: (d: Dir) => THREE.Color;
  rough?: number;
  flat?: number;
  more?: () => Geo[];
  /** What stands on top, instead of on the pole. */
  top?: number;
}
const bands = (list: string[], y: number) => {
  const t = clamp((y + 1) / 2, 0, 0.999) * (list.length - 1);
  return mix(list[Math.floor(t)], list[Math.ceil(t)], t % 1 > 0.5 ? 1 : 0);
};
const ring = (from: number, to: number, up: number, tilt: number, cols: string[], turn = 0): Geo[] => cols.map((c, k) => {
  const w = (to - from) / cols.length;
  const r = from + (k + 0.5) * w;
  return paint(new THREE.TorusGeometry(r, w * 0.46, 4, 48).rotateX(Math.PI / 2).scale(1, 0.07, 1).rotateX(tilt).rotateZ(turn).translate(0, up, 0), c);
});
/** Up there, from a good way south. Everything worth seeing faces the camera. */
const LOOKS: Record<string, Look> = {
  Mars: { r: 10.5, up: 5, shade: (d) => (d[1] > 0.86 + lump(...d, 6) * 0.05 ? mix('#ffffff', '#dbeaf2', 0.2) : mix('#b8411f', '#e8814a', lump(...d, 3.4) * 1.1 - 0.05).lerp(new THREE.Color('#7c2a16'), spot(d, [0.1, 0.25, 0.95], 0.42, 1.9) > 0.35 ? 0.7 : 0)) },
  Venus: { r: 11, up: 5, shade: (d) => mix('#e2ab55', '#fff0c4', 0.5 + 0.5 * Math.sin(d[1] * 11 + Math.sin(d[0] * 3 + d[2] * 2) * 2.2)) },
  Mercury: { r: 8, up: 4, shade: (d) => pitted(d, '#8f8a86', '#5d5855', '#b7b0a8') },
  Jupiter: { r: 17, up: 10, shade: (d) => {
    const s = spot(d, [0.42, 0.2, 0.86], 0.36, 1.6);
    if (s > 0) return s > 0.3 ? mix('#c8452a', '#e0704a', s) : new THREE.Color('#f8ead2');
    return bands(['#a88a72', '#cdb49a', '#8f5f43', '#ecdcc0', '#b9774d', '#f5e8d0', '#d9a878', '#a9633f', '#f0dfc2', '#c08a62', '#e6d3b8', '#a08672'], d[1] + Math.sin(d[0] * 7 + d[1] * 20) * 0.025);
  } },
  Saturn: { r: 11, up: 9, shade: (d) => bands(['#b99a62', '#dcc088', '#c9a768', '#efdcab', '#d8b878', '#f3e4b8', '#cfae6e', '#b7975c'], d[1]), more: () => ring(13.4, 21.5, 9, 0.3, ['#8d7a58', '#d9c391', '#f0dfb2', '#c7ad78', '#54493a', '#e0cb9a', '#b59c6c'], 0.16) },
  Uranus: { r: 10.5, up: 7, shade: (d) => mix('#7fd3d8', '#c3f1ee', 0.5 + d[0] * 0.5), more: () => ring(13, 14.6, 7, 1.2, ['#dffafa', '#5f8f98'], 0.9) },
  Neptune: { r: 10.5, up: 6, shade: (d) => {
    if (spot(d, [-0.35, 0.3, 0.88], 0.3, 1.7) > 0.25) return new THREE.Color('#173a92');
    return Math.abs(Math.sin(d[1] * 9 + d[0] * 2.4)) > 0.965 ? new THREE.Color('#dcebff') : mix('#2350c4', '#5a92f2', lump(...d, 2.6));
  } },
  Phobos: { r: 6.6, up: 3, rough: 0.13, flat: 0.8, shade: (d) => pitted(d, '#8d7a69', '#54473c', '#a99683') },
  Deimos: { r: 5.8, up: 2.8, rough: 0.12, flat: 0.75, shade: (d) => mix('#a08a73', '#c4ae93', lump(...d, 4)) },
  Ceres: { r: 7, up: 3, shade: (d) => (spot(d, [0.25, 0.6, 0.75], 0.2) > 0 ? new THREE.Color('#ffffff') : pitted(d, '#77756f', '#4e4c48', '#93918a')), more: () => [
    // Out of hours. Everything is out of hours.
    box(9, 5, 6, -8, 2.5, -8, '#d6ccba'), box(9.4, 0.6, 6.4, -8, 5.2, -8, '#7a4a2c'), box(3, 3, 0.3, -9.6, 1.6, -4.9, DARK), box(3, 3, 0.3, -6, 1.6, -4.9, DARK), box(7.6, 1, 0.3, -8, 4, -4.9, '#7a4a2c'), box(2, 0.3, 0.34, -8, 4, -4.86, '#ffffff'),
    ...[[9, 0, -6, 2.6], [11, 0, -4, 2], [9.4, 2.5, -6, 1.7], [-11.6, 0, 1, 1.9], [8, 0, -8.6, 1.8]].flatMap(([x, y, z, s]) => [box(s, s * 0.8, s, x, y + s * 0.4, z, '#c69555'), box(s * 0.24, s * 0.82, s * 1.02, x, y + s * 0.4, z, '#efe2c4')]),
  ] },
  Vesta: { r: 7.4, up: 3, rough: 0.07, flat: 0.72, shade: (d) => pitted(d, '#a89f92', '#6d655b', '#c8c0b2') },
  Io: { r: 7.2, up: 4, shade: (d) => {
    for (const [at, s, c] of [[[0.3, 0.45, 0.8], 0.24, '#7c2b14'], [[-0.5, 0.2, 0.85], 0.2, '#b0431c'], [[-0.2, 0.8, 0.5], 0.18, '#4a2417'], [[0.8, 0.2, 0.5], 0.2, '#b0431c'], [[0.05, 0, 1], 0.17, '#4a2417'], [[0.5, 0.8, -0.3], 0.2, '#7c2b14']] as [Dir, number, string][]) {
      const k = spot(d, at, s);
      if (k > 0) return k > 0.3 ? new THREE.Color(c) : new THREE.Color('#ef8a2c');
    }
    return mix('#e8c02c', '#fff08c', lump(...d, 4));
  } },
  Europa: { r: 7, up: 3.6, shade: (d) => {
    const crack = Math.min(Math.abs(Math.sin(d[0] * 4 + d[1] * 6)), Math.abs(Math.sin(d[0] * 5.4 - d[1] * 4 + d[2] * 2 + 1)));
    return crack < 0.16 ? new THREE.Color('#a4583c') : mix('#d9e9f2', '#ffffff', lump(...d, 5));
  }, more: () => [
    // Space for one, family size.
    paint(new THREE.CylinderGeometry(4.6, 4.6, 6.4, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(-8.4, 0, -7), '#8fa3a0'), box(6.6, 3.2, 0.3, -8.4, 1.6, -3.7, '#33403e'), box(9.4, 0.4, 0.4, -8.4, 4.7, -3.7, '#7dff9a'),
    ...saucer(9.4, 5, -6, 0.9), tube([8.2, 0, -7], [8.8, 4.6, -6.4], 0.16, STEEL), tube([10.6, 0, -5], [10, 4.6, -5.6], 0.16, STEEL), tube([8.4, 0, -4.6], [8.9, 4.6, -5.5], 0.16, STEEL),
    ...[0, 1, 2].map((k) => box(0.9, 0.06, 1.9, -11.6 + k * 1.3, 0.2, 2, ['#ff6fa3', '#7dff9a', '#ffd23f'][k])),
  ] },
  Ganymede: { r: 8, up: 4, shade: (d) => (lump(...d, 3.1) > 0.52 ? mix('#8a7a6a', '#6f6256', lump(...d, 7)) : mix('#c3b8a8', '#ded6c9', lump(...d, 7))) },
  Callisto: { r: 7.8, up: 4, shade: (d) => (lump(d[0], d[1], d[2], 13) > 0.8 ? new THREE.Color('#e4ddcf') : mix('#4b4138', '#655849', lump(...d, 5))) },
  Titan: { r: 8.4, up: 4, shade: (d) => mix('#d98a24', '#f6bd55', 0.5 + 0.5 * Math.sin(d[1] * 6)), more: () => [
    // Forty floors, natural ventilation, no lift.
    ...[[-10, -5, 11, 2.6], [-7.4, -9.4, 15, 3], [9.8, -6, 13, 2.8], [5.8, -10.6, 9, 2.2], [11.6, -1, 6, 1.6], [-12, 0, 6, 1.7]].flatMap(([x, z, h, r], k) => [paint(rough(new THREE.CylinderGeometry(r * 0.24, r, h, 8, 5), 0.05, k + 2).translate(x, h / 2 - 0.2, z), k % 2 ? '#a5683a' : '#8f5730'), paint(new THREE.ConeGeometry(r * 0.4, h * 0.45, 6).translate(x + r * 0.6, h * 0.22, z + r * 0.5), '#a5683a'), box(0.7, 1, 0.3, x, h * 0.42, z + r * 0.62, '#3a2114'), box(0.6, 0.8, 0.3, x, h * 0.66, z + r * 0.42, '#3a2114')]),
  ] },
  Enceladus: { r: 6.4, up: 3.4, shade: (d) => (Math.abs(Math.sin(d[0] * 7 + d[2] * 2)) < 0.2 && d[1] > 0.3 ? new THREE.Color('#7cc4e6') : mix('#e6f3fa', '#ffffff', lump(...d, 5))), more: () => [-0.5, 0, 0.55].flatMap((x, k) => [paint(new THREE.ConeGeometry(1, 6.5, 6, 1, true).rotateX(Math.PI).translate(x * 5, 12 + (k % 2), -2 + k), '#d8f1ff')]) },
  Mimas: { r: 6.4, up: 3.6, shade: (d) => {
    const s = spot(d, [0.4, 0.45, 0.8], 0.62);
    // It is only a crater. Everybody calm down.
    return s > 0.82 ? new THREE.Color('#d5d6d8') : s > 0.2 ? new THREE.Color('#6f7378') : s > 0 ? new THREE.Color('#dfe2e4') : pitted(d, '#a9acb0', '#83878c', '#bcc0c3');
  } },
  Miranda: { r: 6.4, up: 3.4, rough: 0.05, shade: (d) => new THREE.Color(['#b9bec4', '#8c939b', '#d7dbde', '#747b84'][Math.floor(lump(d[0], d[1], d[2], 2.3) * 3.99)]).lerp(new THREE.Color('#ffffff'), Math.abs(Math.sin(d[0] * 14 + d[1] * 9)) > 0.9 ? 0.5 : 0) },
  Titania: { r: 7.2, up: 3.8, shade: (d) => (Math.abs(d[0] * 0.8 - d[1] * 0.5 + Math.sin(d[2] * 3) * 0.14) < 0.07 ? new THREE.Color('#6b5a58') : pitted(d, '#b3a29b', '#85756f', '#cfc1ba')) },
  Triton: { r: 7, up: 3.8, shade: (d) => (d[1] > 0.45 + lump(...d, 5) * 0.2 ? mix('#f6cdc9', '#ffe9e4', lump(...d, 6)) : mix('#8fb0ae', '#b6cfca', lump(...d, 4))) },
  Pluto: { r: 7.4, up: 4.4, shade: (d) => {
    // Still a planet to us.
    const [x, y] = [(d[0] - 0.12) * 1.65, (d[1] - 0.36) * 1.65];
    if (d[2] > 0 && (x * x + y * y - 0.36) ** 3 - x * x * y * y * y < 0) return new THREE.Color('#fff1dd');
    return mix('#7a4e34', '#c79a6d', lump(...d, 3.4));
  } },
  Charon: { r: 6, up: 3.2, shade: (d) => (d[1] > 0.72 ? mix('#8c3f30', '#a85a45', lump(...d, 6)) : pitted(d, '#97979b', '#6b6b70', '#b2b2b6')) },
  Eris: { r: 6.6, up: 3.6, shade: (d) => mix('#dfe6ee', '#ffffff', lump(...d, 9)) },
  'Halley\'s Layby': { r: 6.2, up: 2.8, rough: 0.16, flat: 0.75, shade: (d) => mix('#6f8ea2', '#d8f2ff', lump(...d, 5) * 0.6 + d[1] * 0.5), more: () => [
    ...Array.from({ length: 9 }, (_, k) => paint(new THREE.ConeGeometry(0.9 - k * 0.05, 7 + (k % 3) * 2.4, 5).rotateZ(1.1 + (k % 3) * 0.12).rotateY(0.5 + k * 0.1).translate(-5 - (k % 3) * 1.8, 3.4 + (k % 4) * 0.9, -4 - (k % 2)), k % 2 ? '#bfe6fa' : '#eaf9ff')),
    // Every seventy-six years they come back and somebody has their pitch.
    box(6.4, 3.4, 3.4, 9, 2.6, 2, '#f4efe2'), box(6.5, 0.7, 3.5, 9, 2.2, 2, '#e07a3a'), box(1.8, 1.1, 0.2, 7.8, 3.3, 3.75, '#274a66'), box(1.2, 2.4, 0.2, 10.6, 2.2, 3.75, '#e9e2d0'), box(5, 0.2, 2.2, 8.6, 4.3, 4.9, RED), box(1, 0.22, 2.2, 7.4, 4.32, 4.9, '#ffffff'), box(1, 0.22, 2.2, 9.6, 4.32, 4.9, '#ffffff'), ...[7.6, 10.2].map((x) => paint(new THREE.CylinderGeometry(0.8, 0.8, 0.5, 10).rotateX(Math.PI / 2).translate(x, 0.8, 3.6), DARK)), tube([5.8, 0.9, 2], [3.6, 0.5, 2.6], 0.14, STEEL), drum(0.7, 0.7, 0.14, 11.4, 1.2, 7, WHITE, 8), drum(0.1, 0.1, 1.2, 11.4, 0.6, 7, STEEL, 4),
  ] },
  'Planet Nine': { r: 0.1, up: 1, top: 13.6, shade: () => new THREE.Color('#ffffff'), more: () => {
    // They said it might be out here. They said not to touch it.
    const g = new THREE.LatheGeometry([[0, 13.6], [2.4, 13.4], [4.8, 12.6], [7, 11], [8.6, 8.8], [9.4, 6.4], [9.9, 3.6], [10.9, 1.2], [11.8, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 44);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const k = 1 + Math.sin(Math.atan2(z, x) * 11) * 0.085 * clamp((10 - y) / 9, 0, 1) + Math.sin(Math.atan2(z, x) * 4 + 1) * 0.03;
      p.setXYZ(i, x * k, y, z * k);
    }
    return [paint(g, '#e9e6f2'), box(3, 1.8, 0.2, 2.2, 6.2, 9.7, '#fff3c4'), box(2.2, 0.24, 0.24, 2.2, 6.6, 9.75, '#8a8578'), box(1.6, 0.24, 0.24, 2, 6, 9.75, RED)];
  } },
};
function saucer(x: number, y: number, z: number, s: number): Geo[] {
  return [drum(1.4 * s, 4.2 * s, 0.9 * s, x, y + 0.7 * s, z, STEEL, 16), drum(4.2 * s, 1.8 * s, 0.8 * s, x, y - 0.1 * s, z, '#8b9197', 16), ball(1.6 * s, x, y + 1.2 * s, z, '#7dff9a', 0.9)];
}
const look = (a: Address): Look => LOOKS[a.name] ?? LOOKS.Eris;
/** How high the top of it is, where the flag goes. */
const crown = (l: Look) => l.top ?? l.up + l.r * (l.flat ?? 1);
/** How big things on top of it are. */
const scale = (l: Look) => clamp((l.top ? 9 : l.r) / 9, 0.72, 1.35);

function globe(l: Look, seed: number): Geo[] {
  let g: Geo = new THREE.IcosahedronGeometry(1, l.r > 12 ? 15 : l.r > 9 ? 12 : l.r < 1 ? 0 : 9);
  const p = g.getAttribute('position');
  const cols: THREE.Color[] = [];
  for (let i = 0; i < p.count; i += 3) {
    const d = new THREE.Vector3(p.getX(i) + p.getX(i + 1) + p.getX(i + 2), p.getY(i) + p.getY(i + 1) + p.getY(i + 2), p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)).normalize();
    cols.push(l.shade([d.x, d.y, d.z]));
  }
  if (l.rough) g = rough(g, l.rough, seed);
  g = paint(g.scale(l.r, l.r * (l.flat ?? 1), l.r).translate(0, l.up, 0), '#ffffff');
  const c = g.getAttribute('color');
  for (let i = 0; i < c.count; i++) c.setXYZ(i, cols[Math.floor(i / 3)].r, cols[Math.floor(i / 3)].g, cols[Math.floor(i / 3)].b);
  return [g, ...(l.more?.() ?? [])];
}

// --------------------------------------------------------------- the place

/** Everything out here that never changes. */
export function buildSpace(world: World): THREE.Group {
  const g = new THREE.Group();
  const rng = new Rng(world.seed ^ 0x5bace);
  const mat = solid();
  const d = new THREE.Object3D();
  const set = (geo: Geo, at: number[][], shadow = true) => {
    if (!at.length) return;
    const m = new THREE.InstancedMesh(geo, mat, at.length);
    at.forEach(([x, y, z, r, tall], k) => {
      d.position.set(x, y, z);
      d.rotation.set(rng.range(-0.3, 0.3), rng.range(0, 6.283), rng.range(-0.3, 0.3));
      d.scale.set(r, tall, r);
      d.updateMatrix();
      m.setMatrixAt(k, d.matrix);
    });
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = shadow;
    g.add(m);
  };
  // Asteroids. They hang a little off the floor, which is all that stops them being rocks.
  const kinds = [['#7d7468', '#a8998a'], ['#6b6a78', '#9a99ab'], ['#8a6a58', '#b89880']].map(([low, high], k) => {
    const geo = paint(rough(new THREE.IcosahedronGeometry(1, 2), 0.17, k * 4 + 1), low);
    const [n, c] = [geo.getAttribute('normal'), geo.getAttribute('color')];
    for (let i = 0; i < c.count; i += 3) {
      const t = mix(low, high, n.getY(i) * 0.6 + 0.4 + Math.sin(i * 7.3) * 0.16);
      for (let j = 0; j < 3; j++) c.setXYZ(i + j, t.r, t.g, t.b);
    }
    return geo;
  });
  const loose = world.rocks.filter((k) => k.thing !== 'building');
  kinds.forEach((geo, n) => set(geo, loose.filter((_, k) => k % 3 === n).map((k) => [k.x, k.r * 0.62, k.y, k.r, k.r * rng.range(0.62, 0.95)])));
  kinds.forEach((geo) => set(geo, Array.from({ length: 160 }, () => {
    const [x, z] = [rng.range(-316, 316), rng.range(-316, 316)];
    const r = 0.16 + rng.next() ** 3 * 0.75;
    return [x, r * 0.5, z, Math.hypot(x, z) < 18 ? 0 : r, r * 0.8];
  }), false));
  // The belt goes on past the edge.
  kinds.forEach((geo) => set(geo, Array.from({ length: 60 }, () => {
    const a = rng.range(0, 6.283);
    const far = rng.range(345, 520);
    const r = 2 + rng.next() ** 2 * 9;
    return [Math.cos(a) * far, rng.range(0, 16), Math.sin(a) * far, r, r * 0.75];
  }), false));

  const worlds: Geo[] = [];
  for (const a of world.city!.list) worlds.push(...globe(look(a), a.id).map((k) => k.translate(a.x, 0, a.y)));
  // Some of these have a finger's width of nothing under them, so both sides are drawn.
  const sheet = solid();
  sheet.side = THREE.DoubleSide;
  const all = new THREE.Mesh(merged(worlds), sheet);
  all.castShadow = all.receiveShadow = true;
  g.add(all);
  return g;
}

/** Goes wherever the camera goes, so nobody ever gets nearer to any of it. */
function heavens() {
  const group = new THREE.Group();
  const rng = new Rng(1977);
  const at: number[] = [];
  const tint: number[] = [];
  const k = new THREE.Color();
  for (let n = 0; n < 4200; n++) {
    // Half of them in a band across the sky.
    const v = new THREE.Vector3(rng.range(-1, 1), n % 2 ? (rng.next() + rng.next() - 1) * 0.2 : rng.range(-1, 1), rng.range(-1, 1)).normalize();
    if (n % 2) v.applyAxisAngle(new THREE.Vector3(0, 0, 1), 0.5).applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.35);
    at.push(v.x * 1600, v.y * 1600, v.z * 1600);
    k.set(['#ffffff', '#cfe0ff', '#ffe0b8', '#e9c8ff'][rng.int(4)]).multiplyScalar(0.25 + rng.next() ** 3 * 0.95);
    tint.push(k.r, k.g, k.b);
  }
  const fades: { m: THREE.Material; full: number }[] = [];
  const keep = <T extends THREE.Material>(m: T): T => {
    fades.push({ m, full: m.opacity });
    m.transparent = true;
    return m;
  };
  for (const size of [1.6, 3]) {
    const some = size > 2 ? 260 : 4200;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(at.slice(0, some * 3), 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(tint.slice(0, some * 3), 3));
    const stars = new THREE.Points(geo, keep(new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false })));
    stars.frustumCulled = false;
    group.add(stars);
  }
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [t, col] of [[0, 'rgba(255,244,214,1)'], [0.16, 'rgba(255,214,130,0.75)'], [0.34, 'rgba(255,150,70,0.3)'], [0.62, 'rgba(190,80,140,0.1)'], [1, 'rgba(60,30,120,0)']] as [number, string][]) grad.addColorStop(t, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const halo = new THREE.CanvasTexture(c);
  halo.colorSpace = THREE.SRGBColorSpace;
  const flare = (x: number, y: number, z: number, s: number, color = '#ffffff') => {
    const m = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: halo, color, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    group.add(m);
    return m;
  };
  const globe = (r: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 20), keep(mat));
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  flare(-420, 70, -1300, 1500);
  globe(105, new THREE.MeshBasicMaterial({ color: '#fff3cf', fog: false }), -420, 70, -1290);
  const earth = globe(34, new THREE.MeshLambertMaterial({ map: earthMap(), fog: false, emissive: '#0a1a33' }), 170, 150, -1200);
  globe(9, new THREE.MeshLambertMaterial({ color: '#d8c98e', emissive: '#2c281a', fog: false }), 232, 176, -1190);
  // Somebody else's weather.
  flare(700, 420, -1300, 1100, '#5a3a9a');
  flare(1200, 200, 700, 1500, '#2a4a8a');
  flare(-1300, 380, 500, 1500, '#6a2a6a');
  return { group, earth, halo, fade: (t: number) => { for (const { m, full } of fades) m.opacity = full * t; group.visible = t > 0.01; } };
}

/** What a world is for. Each stands on top of it, on a round piece of floor. */
const plinth = (r: number, c: string): Geo[] => [drum(r, r * 1.1, 1.6, 0, -0.3, 0, c, 14), drum(r * 0.94, r * 0.94, 0.2, 0, 0.55, 0, '#8b9197', 14)];
const mine = (): Geo[] => [
  ...plinth(3.9, DARK), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => tube([a * 2.3, 0.4, b * 2.3], [a * 0.5, 8.6, b * 0.5], 0.24, GOLD))),
  ...[[3, 1.68], [5.8, 1.06]].map(([y, r]) => paint(new THREE.TorusGeometry(r * 1.4, 0.15, 4, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4).translate(0, y, 0), GOLD)), box(2, 1, 2, 0, 8.8, 0, RED), drum(0.45, 0.45, 7, 0, 4.6, 0, STEEL, 6), drum(1.1, 1.1, 2.4, -3.1, 1.8, 1.6, BLUE, 9), drum(1.14, 1.14, 0.4, -3.1, 2, 1.6, '#ffffff', 9), box(1.5, 1.2, 1.5, 3, 1.2, 1.8, '#c69555'), box(1.1, 0.9, 1.1, 3.1, 2.2, 1.7, '#c69555'),
];
const shipyard = (): Geo[] => [
  ...plinth(4.4, DARK), ...[-1, 1].flatMap((s) => [box(0.7, 10, 0.7, s * 3.5, 5.4, -1.4, '#e07a2c'), box(0.7, 10, 0.7, s * 3.5, 5.4, 1.4, '#e07a2c'), box(0.5, 0.5, 3, s * 3.5, 5, 0, '#e07a2c')]), box(9.4, 1, 1.3, 0.6, 10.6, 0, '#e07a2c'), box(3.4, 0.7, 1, 6.4, 10.6, 0, '#e07a2c'), tube([7.4, 10.4, 0], [7.4, 7.6, 0], 0.1, STEEL, 4), box(1.3, 1.1, 1.3, 7.4, 7.1, 0, '#c69555'),
  // Nearly finished. Has been nearly finished for a while.
  drum(1.4, 1.5, 5, 0, 4, 0, WHITE, 12), paint(new THREE.ConeGeometry(1.4, 2.6, 12).translate(0, 7.8, 0), RED), drum(1.53, 1.53, 0.7, 0, 5.2, 0, BLUE, 12), ball(0.6, 0, 4, 1.2, '#7cc4e6'), ...[0, 1, 2].map((k) => paint(new THREE.BoxGeometry(0.24, 2.2, 1.7).translate(0, 1.9, 1.9).rotateY(k * 2.094 + 0.5), RED)), drum(0.8, 1.2, 0.8, 0, 1.2, 0, '#5a626b', 10),
];
const fort = (): Geo[] => [
  drum(4.6, 5, 3.6, 0, 0.7, 0, '#9aa3b0', 16), drum(4, 4, 0.2, 0, 2.5, 0, '#6c737b', 16), ...Array.from({ length: 12 }, (_, k) => paint(new THREE.BoxGeometry(1.2, 1.1, 0.7).translate(0, 3, 4.35).rotateY((k * Math.PI) / 6), '#b7bfca')),
  ...[0, 1, 2, 3].flatMap((k) => { const a = k * 1.571 + 0.785; const [x, z] = [Math.cos(a) * 4.5, Math.sin(a) * 4.5]; return [drum(1.2, 1.4, 5.6, x, 1.8, z, '#b7bfca', 9), paint(new THREE.ConeGeometry(1.6, 1.9, 9).translate(x, 5.5, z), BLUE)]; }),
  // It has never gone off. That is how you know it is working.
  drum(1.7, 2, 1.6, 0, 3.4, 0, DARK, 10), tube([0, 4, 0.4], [0, 6.2, 5], 0.55, '#5a626b', 8), ball(1.5, 0, 4.1, 0, '#5a626b', 0.8),
];
/** Holes just the right size, and somebody waiting in every one. */
const trap = (): Geo[] => {
  const parts: Geo[] = [drum(9, 9.4, 0.5, 0, 3.2, 0, '#8d7a4e', 22)];
  for (let k = 0; k < 9; k++) {
    const w = Math.sqrt(Math.max(0, 81 - (k * 2 - 8) ** 2)) * 1.96;
    parts.push(box(w, 0.3, 0.8, 0, 3.6, k * 2 - 8, '#cbb67c'), box(0.8, 0.3, w, k * 2 - 8, 3.74, 0, '#b39c62'));
  }
  for (let k = 0; k < 6; k++) parts.push(tube([Math.cos(k * 1.047) * 9.6, 0, Math.sin(k * 1.047) * 9.6], [Math.cos(k * 1.047) * 8, 3.4, Math.sin(k * 1.047) * 8], 0.4, '#6f8a3c'));
  for (let k = 0; k < 11; k++) {
    const [x, z] = [Math.cos(k * 2.4) * (1.6 + k * 0.6), Math.sin(k * 2.4) * (1.6 + k * 0.6)];
    parts.push(drum(1, 1, 0.1, x, 3.92, z, '#2a2114', 10), ball(0.62, x, 4.1, z, '#7a3a1e'), ...[-1, 1].flatMap((s) => [ball(0.17, x + s * 0.32, 4.45, z + 0.34, '#ffffff'), tube([x + s * 0.2, 4.5, z], [x + s * 0.6, 5.6, z + 0.3], 0.07, '#4a2212', 4)]));
  }
  return parts;
};

/** What changes from minute to minute. */
export class Cosmos {
  readonly group = new THREE.Group();
  /** While looking back: 0 here, 1 as far away as it gets. */
  pull = 0;
  /** Whose doorstep is out there, or -1 for somebody we have not met. */
  bidder = -1;
  private readonly payroll = new Payroll();
  private readonly sky = heavens();
  private readonly land: THREE.Mesh;
  private readonly shades: THREE.InstancedMesh;
  private readonly pips: THREE.InstancedMesh;
  private readonly uses: THREE.InstancedMesh[];
  private readonly flags: THREE.InstancedMesh;
  private readonly lamps: THREE.InstancedMesh;
  private readonly moss: THREE.InstancedMesh;
  private readonly trees: THREE.InstancedMesh;
  private readonly sirens: THREE.InstancedMesh;
  private readonly crew = new AntBatch(320, false, undefined, true);
  private readonly arrow = new THREE.Mesh(new THREE.ConeGeometry(3.2, 6.5, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ff4a3a' }));
  private readonly comet = new THREE.Group();
  private readonly tail: THREE.Mesh;
  private readonly mark: THREE.Mesh;
  private readonly shards: THREE.InstancedMesh;
  private readonly trap: THREE.Mesh;
  private yard?: Yard;
  private shown = '';

  constructor() {
    const mat = solid();
    const many = (geo: Geo, m: THREE.Material, most = N, shadow = false) => {
      const mesh = new THREE.InstancedMesh(geo, m, most);
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.castShadow = mesh.receiveShadow = shadow;
      this.group.add(mesh);
      return mesh;
    };
    // The map goes on a little way past what anybody has unfolded.
    const soil = new THREE.MeshLambertMaterial();
    soil.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vPlace;\n${FOLDED}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= folded(vPlace) * (1.0 - smoothstep(330.0, 760.0, length(vPlace)));');
    };
    this.land = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2).translate(0, -0.6, 0), soil);
    this.shades = many(new THREE.CircleGeometry(1, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#03040c', transparent: true, opacity: 0.5, depthWrite: false }));
    this.pips = many(paint(new THREE.BoxGeometry(2.1, 0.4, 0.8), '#ffffff'), glow(), N * PIPS);
    this.uses = [mine, shipyard, fort].map((k) => many(merged(k()), mat, N, true));
    this.flags = many(merged([drum(0.18, 0.18, 10, 0, 5, 0, '#ffffff', 5), box(6, 1.7, 0.16, 3.1, 9.1, 0, '#2f6fd0'), box(6, 0.55, 0.16, 3.1, 8, 0, '#ffffff'), box(6, 1.3, 0.16, 3.1, 7.1, 0, RED)]), mat);
    this.lamps = many(new THREE.BoxGeometry(0.62, 0.62, 0.62), new THREE.MeshBasicMaterial({ color: '#ffe28a' }), N * 20);
    this.moss = many(new THREE.IcosahedronGeometry(1, 1), solid2('#5f9d3c'), N * 24);
    this.trees = many(merged([drum(0.16, 0.22, 0.9, 0, 0.4, 0, '#6b4a2a', 5), paint(new THREE.ConeGeometry(0.85, 1.6, 6).translate(0, 1.4, 0), '#3f8a34'), paint(new THREE.ConeGeometry(0.62, 1.3, 6).translate(0, 2.2, 0), '#58a944')]), mat, N * 32);
    this.sirens = many(new THREE.TorusGeometry(15.2, 0.5, 5, 34).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff3b2a', transparent: true, opacity: 0.8 }));

    // Ice, on fire at one end.
    const soft = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    this.comet.add(new THREE.Mesh(rough(new THREE.IcosahedronGeometry(3.4, 2), 0.14, 5), new THREE.MeshBasicMaterial({ color: '#e8faff', fog: false })));
    const cone = (r: number, l: number) => { const g = new THREE.ConeGeometry(r, l, 14, 6, true).rotateZ(Math.PI / 2).translate(-l / 2, 0, 0); const [p, c] = [g.getAttribute('position'), [] as number[]]; for (let i = 0; i < p.count; i++) { const k = (1 + p.getX(i) / l) ** 1.6; c.push(k, k, k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
    const tail = new THREE.Mesh(cone(5.2, 74), soft('#3a8cff', 0.34));
    this.tail = new THREE.Mesh(cone(3.2, 46), soft('#9adfff', 0.4));
    for (const k of [tail, this.tail]) (k.material as THREE.MeshBasicMaterial).vertexColors = true;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.sky.halo, color: '#7cc8ff', blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    halo.scale.setScalar(26);
    this.comet.add(tail, this.tail, halo);
    this.mark = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), soft('#8fe0ff', 0.9));
    this.shards = many(new THREE.TetrahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#d8f4ff' }), 48);
    this.trap = new THREE.Mesh(merged(trap()), mat);
    this.trap.position.set(-6, 0, -34);
    this.trap.castShadow = true;
    this.crew.space = true;
    this.group.add(this.sky.group, this.land, this.crew.group, this.arrow, this.comet, this.mark, this.trap);
    this.group.visible = false;
  }

  /** Returns true when something that casts a shadow has changed. */
  update(world: World, alpha: number, time: number, camera: THREE.Vector3, near: boolean, bought = 0): boolean {
    const { space } = world;
    this.group.visible = !!space;
    if (!space) {
      this.shown = '';
      return false;
    }
    const now = world.time + (alpha - 1) / 30;
    if (!this.payroll.group.parent) this.group.add(this.payroll.group);
    this.payroll.update(bought, time);
    this.payroll.group.visible = this.pull < 0.2;
    this.sky.group.position.set(camera.x, 0, camera.z);
    this.sky.earth.rotation.y = -1.2 + time * 0.02;
    this.sky.fade(1 - smoothstep(this.pull, 0.24, 0.4));
    (this.land.material as THREE.MeshLambertMaterial).color.setScalar(1 - smoothstep(this.pull, 0.2, 0.36));
    this.land.visible = this.pull < 0.36;
    if (this.pull > 0) {
      if (!this.yard) this.group.add((this.yard = new Yard()).group);
      this.yard.dress(this.bidder);
      this.yard.update(this.pull, time);
    }
    if (this.yard) this.yard.group.visible = this.pull > 0.12;

    const d = new THREE.Object3D();
    const c = new THREE.Color();
    const reset = () => (d.rotation.set(0, 0, 0), d.scale.setScalar(1));
    const put = (m: THREE.InstancedMesh, k: number) => (d.updateMatrix(), m.setMatrixAt(k, d.matrix));
    const lit = space.list.map((a) => (a.state === 'shut' ? Math.min(PIPS, Math.floor((1 - a.doorLeft / a.door) * PIPS + 0.02)) : a.state === 'open' ? Math.ceil(space.inside(a) * PIPS) : PIPS));
    const rank = Math.round((world.traits.garden - 1) / 0.2);
    const shape = space.list.map((a) => `${a.state[1]}${a.state === 'ours' ? space.uses[a.id] : ''}${a.threat ? 1 : 0}`).join() + rank;
    const key = shape + lit.join();
    const built = !this.shown.startsWith(shape);
    if (key !== this.shown) {
      this.shown = key;
      let n = 0;
      space.list.forEach((a, k) => {
        reset();
        d.position.set(a.x, 0.1, a.y);
        d.scale.setScalar(clamp(look(a).r * 1.2, 9, 14));
        put(this.shades, k);
        for (let p = 0; p < PIPS; p++, n++) {
          reset();
          // From the front door, clockwise.
          const w = Math.PI / 2 + (p / PIPS) * Math.PI * 2;
          d.position.set(a.x + Math.cos(w) * 15.2, 0.2, a.y + Math.sin(w) * 15.2);
          d.rotation.y = -w + Math.PI / 2;
          const on = p < lit[k];
          d.scale.set(1, on ? 1.4 : 0.5, on ? 1.1 : 0.7);
          put(this.pips, n);
          this.pips.setColorAt(n, c.set(a.threat ? '#ff4a3a' : a.state === 'ours' ? '#3f7fe8' : !on ? '#4b5688' : a.state === 'open' ? '#7dff9a' : '#ffc81f'));
        }
      });
      this.shades.count = space.list.length;
      this.pips.count = n;
      for (const m of [this.shades, this.pips]) m.instanceMatrix.needsUpdate = true;
      this.pips.instanceColor!.needsUpdate = true;
    }
    if (built) this.build(world, rank, d, put, reset);
    (this.sirens.material as THREE.MeshBasicMaterial).opacity = 0.5 + 0.4 * Math.sin(time * 7);

    const a = space.target;
    this.arrow.visible = !!a && world.isKnown(a.dx, a.dy) && !this.pull;
    if (a) {
      this.arrow.position.set(a.x, crown(look(a)) + 8 + Math.sin(time * 3) * 1.4, a.y);
      this.arrow.rotation.y = time;
    }
    this.trap.visible = world.traits.trap;
    this.staff(world, time, near);
    this.fly(world, now, time, d);
    return built;
  }

  private build(world: World, rank: number, d: THREE.Object3D, put: (m: THREE.InstancedMesh, k: number) => void, reset: () => void): void {
    const space = world.space!;
    const counts = [0, 0, 0];
    let [flags, lamps, moss, trees, hot] = [0, 0, 0, 0, 0];
    const c = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    const v = new THREE.Vector3();
    /** Stands something on a world, the right way up for where it is. */
    const stick = (m: THREE.InstancedMesh, n: number, a: Address, k: number, s: number, out: number, squash = 1) => {
      const l = look(a);
      const y = 0.82 - ((k * 0.618034) % 1) * 0.86;
      const w = k * 2.39996 + a.id;
      const r = Math.sqrt(1 - y * y);
      v.set(Math.cos(w) * r, y, Math.sin(w) * r);
      if (l.top) d.position.set(a.x + v.x * 9.4, 6.5 + v.y * 7 * out, a.y + v.z * 9.4);
      else d.position.set(a.x + v.x * l.r * out, l.up + v.y * l.r * (l.flat ?? 1) * out, a.y + v.z * l.r * out);
      d.quaternion.setFromUnitVectors(up, v);
      d.scale.set(s, s * squash, s);
      put(m, n);
    };
    for (const a of space.list) {
      if (a.state !== 'ours') continue;
      const l = look(a);
      const s = scale(l);
      const use = space.uses[a.id] ?? 0;
      reset();
      d.position.set(a.x, crown(l) - 0.3, a.y);
      d.scale.setScalar(s);
      put(this.uses[use], counts[use]++);
      reset();
      d.position.set(a.x + 10.8, 0, a.y + 8.6);
      d.rotation.y = -0.2;
      put(this.flags, flags);
      this.flags.setColorAt(flags++, c.set(a.threat ? '#ff3a2a' : '#ffffff'));
      for (let k = 0; k < 14; k++) stick(this.lamps, lamps++, a, k * 3 + 1, s, 1);
      for (let k = 0; k < Math.min(8, rank) * 3; k++) stick(this.moss, moss++, a, k * 2 + 40, s * (1.5 + (k % 3) * 0.6), 0.965, 0.32);
      for (let k = 0; k < Math.min(8, rank) * 4; k++) stick(this.trees, trees++, a, k + 7, s * (0.85 + (k % 4) * 0.16), 0.99);
      if (a.threat) {
        reset();
        d.position.set(a.x, 1.4, a.y);
        put(this.sirens, hot++);
      }
    }
    this.uses.forEach((m, k) => (m.count = counts[k]));
    this.flags.count = flags;
    this.lamps.count = lamps;
    this.moss.count = moss;
    this.trees.count = trees;
    this.sirens.count = hot;
    for (const m of [...this.uses, this.flags, this.lamps, this.moss, this.trees, this.sirens]) m.instanceMatrix.needsUpdate = true;
    if (this.flags.instanceColor) this.flags.instanceColor.needsUpdate = true;
  }

  /** People at work: a ring of them round whatever is being landed on, a few about the place where it is done. */
  private staff(world: World, time: number, near: boolean): void {
    const space = world.space!;
    const { t, s } = this.crew;
    const size = bodySize(world);
    let n = 0;
    for (const a of space.list) {
      if (!world.isKnown(a.dx, a.dy)) continue;
      const share = a.state === 'shut' ? 1 - a.doorLeft / a.door : 1;
      const some = a.state === 'ours' ? 5 : share < 0.01 ? 0 : a.state === 'open' ? 22 : 10 + Math.round(share * 14);
      for (let k = 0; k < some && n < 320; k++, n++) {
        const o = n * 4;
        if (a.state === 'ours') {
          const w = time * 0.16 * (k % 2 ? 1 : -1) + k * 1.257 + a.id;
          t.set([a.x + Math.cos(w) * 16.6, 0.1, a.y + Math.sin(w) * 16.6, w + (k % 2 ? Math.PI / 2 : -Math.PI / 2)], o);
          s.set([(time * 5 + k * 2) % 6.283, size * 1.05, k % 3 ? 0 : 10, 0], o);
        } else {
          const w = k * 2.39996 + a.id;
          const r = 12.7 + (k % 3) * 0.7;
          t.set([a.x + Math.cos(w) * r, 0.1, a.y + Math.sin(w) * r, w + Math.PI + Math.sin(time * 1.4 + k) * 0.4], o);
          s.set([Math.max(0, Math.sin(time * 3 + k * 1.7)) * 3.1, size * 1.05, k % 2 ? 10 : 11, 0], o);
        }
      }
    }
    this.crew.commit(n, near);
    this.crew.group.visible = n > 0;
  }

  /** The comet, and what is left of it once somebody has hold of it. */
  private fly(world: World, now: number, time: number, d: THREE.Object3D): void {
    const c = world.space!.comet;
    const gone = c?.caught === undefined ? -1 : now - c.caught;
    this.comet.visible = this.mark.visible = !!c && gone < 0;
    this.shards.count = 0;
    if (!c) return;
    const u = ((c.caught ?? now) - c.from) / (c.until - c.from);
    const [x, z] = [c.x0 + (c.x1 - c.x0) * u, c.y0 + (c.y1 - c.y0) * u];
    this.comet.position.set(x, 8, z);
    this.comet.rotation.y = -Math.atan2(c.y1 - c.y0, c.x1 - c.x0);
    this.comet.children[0].rotation.x = time * 2.6;
    this.tail.scale.set(1 + Math.sin(time * 19) * 0.08, 1 + Math.sin(time * 23) * 0.12, 1 + Math.cos(time * 21) * 0.12);
    this.mark.position.set(x, 0.4, z);
    this.mark.scale.setScalar(9 + Math.sin(time * 6) * 1.6);
    if (gone < 0 || gone > 3) return;
    for (let k = 0; k < 48; k++) {
      const w = k * 2.39996;
      const out = (7 + (k % 7) * 2.4) * Math.min(1, gone * 1.5) ** 0.6 + 1;
      d.position.set(x + Math.cos(w) * out, Math.max(0.3, 8 + (4 + (k % 5) * 3) * gone * 2 - 9 * gone * gone), z + Math.sin(w) * out);
      d.rotation.set(time * 4 + k, k, time * 3);
      d.scale.setScalar((0.5 + (k % 4) * 0.32) * clamp((3 - gone) / 1.2, 0, 1));
      d.updateMatrix();
      this.shards.setMatrixAt(k, d.matrix);
    }
    this.shards.count = 48;
    this.shards.instanceMatrix.needsUpdate = true;
  }
}
const solid2 = (color: string) => misty(new THREE.MeshLambertMaterial({ color, flatShading: true }));

// ------------------------------------------------------------- looking back

/** How far down the ground is, from on top of a crumb. */
const LAWN = -520;
/** Somebody very big, bending down to look at us. */
function giant(mat: THREE.Material, head: THREE.Group, arm: THREE.Group): THREE.Group {
  const add = (g: Geo[], to: THREE.Object3D) => {
  const m = new THREE.Mesh(merged(g), mat);
  m.frustumCulled = false;
  to.add(m);
  };
  const [B, L, H] = ['#4a2f22', '#38231a', '#5c3a2a'];
  const blob = (rx: number, ry: number, rz: number, x: number, y: number, z: number, c: string, tilt = 0) => paint(new THREE.IcosahedronGeometry(1, 4).scale(rx, ry, rz).rotateZ(tilt).translate(x, y, z), c);
  const all = new THREE.Group();
  const leg = (side: number, x: number, foot: number, out: number): Geo[] => {
    const knee = [x + (foot - x) * 0.45, 4300, side * out * 0.62];
    return [tube([x, 2500, side * 420], knee, 170, L, 7), tube(knee, [foot, 900, side * out], 130, B, 7), tube([foot, 900, side * out], [foot + (foot > x ? 520 : -520), 40, side * (out + 260)], 95, L, 6), blob(210, 210, 210, knee[0], knee[1], knee[2], L)];
  };
  add([
    blob(2050, 1500, 1450, -3500, 3500, 0, B, -0.32), ...[-2500, -3300, -4150].map((x, k) => paint(new THREE.TorusGeometry(1390 - k * 60, 70, 5, 30).rotateY(Math.PI / 2).rotateZ(-0.32).translate(x, 3250 + k * 270, 0), '#6b4430')), blob(430, 560, 420, -1300, 2750, 0, L), blob(1450, 780, 720, 250, 2700, 0, H, -0.16), blob(560, 500, 520, 1500, 2320, 0, L),
    ...leg(1, 900, 2500, 2700), ...leg(1, 200, -300, 3100), ...leg(-1, 200, -300, 3100), ...leg(1, -500, -3200, 2900), ...leg(-1, -500, -3200, 2900),
  ], all);
  // The one that is waving.
  arm.position.set(900, 2500, -420);
  all.add(arm);
  add([tube([0, 0, 0], [700, 1900, -1500], 170, L, 7), blob(210, 210, 210, 700, 1900, -1500, L), tube([700, 1900, -1500], [1300, 4300, -1500], 130, B, 7), tube([1300, 4300, -1500], [1800, 5100, -1300], 95, L, 6)], arm);
  head.position.set(1900, 2350, 0);
  all.add(head);
  add([
    blob(1150, 960, 1080, 820, -160, 0, H, -0.5),
    // Two very interested eyes.
    ...[-1, 1].flatMap((s) => [blob(330, 430, 300, 900, 260, s * 830, '#15110f'), blob(110, 130, 90, 1040, 460, s * 1050, '#ffffff')]),
    ...[-1, 1].flatMap((s) => [tube([1500, 260, s * 380], [2250, 1500, s * 900], 95, L, 6), tube([2250, 1500, s * 900], [3500, 300, s * 620], 80, B, 6), blob(140, 140, 140, 2250, 1500, s * 900, L), paint(new THREE.ConeGeometry(200, 900, 6).rotateZ(-2.1).rotateY(s * 0.5).translate(1720, -880, s * 260), '#2a1a13')]),
  ], head);
  return all;
}

/** What each of them wears, on a head about 2,000 across. */
function hat(k: number): THREE.Object3D {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const cyl = (top: number, r: number, h: number, y: number, c: string) => paint(new THREE.CylinderGeometry(top, r, h, 20).translate(0, y, 0), c);
  const spikes = (n: number, r: number, h: number, c: string) => Array.from({ length: n }, (_, i) => paint(new THREE.ConeGeometry(r * 0.32, h, 5).translate(Math.cos((i / n) * 6.283) * r * 0.9, h / 2, Math.sin((i / n) * 6.283) * r * 0.9), c));
  const parts = [
    () => [cyl(1500, 1650, 120, 0, '#f2d5dc'), cyl(700, 850, 620, 340, '#f2d5dc'), cyl(860, 870, 200, 170, '#b8322b'), ball(260, 760, 330, 300, '#ffc81f'), ball(200, 560, 330, 640, '#ffffff')],
    () => [cyl(760, 720, 160, 40, '#d8e2ee'), ...spikes(7, 760, 700, '#d8e2ee'), ball(190, 700, 420, 0, '#5b92e5')],
    () => [cyl(1150, 1150, 110, 0, '#1a1613'), cyl(820, 720, 1500, 780, '#1a1613'), cyl(745, 735, 260, 200, '#d8324a')],
    () => [cyl(1700, 1800, 130, 0, '#d9b04c'), cyl(640, 860, 520, 300, '#d9b04c'), cyl(870, 880, 190, 150, '#2f8f6b')],
    () => Array.from({ length: 16 }, (_, i) => ball(90 + (i % 3) * 70, Math.cos(i * 0.3927) * 1450, 500 + Math.sin(i * 1.1) * 160, Math.sin(i * 0.3927) * 1450, ['#fff3c4', '#b9a6ff', '#8fc4dd'][i % 3])),
    () => [cyl(800, 740, 420, 170, '#ffc81f'), ...spikes(6, 800, 1050, '#ffc81f'), ball(200, 790, 230, 0, '#d8324a')],
  ][k]();
  const m = new THREE.Mesh(merged(parts), mat);
  m.frustumCulled = false;
  g.add(m);
  g.position.set(560, 760, 0);
  g.rotation.z = 0.12;
  return g;
}

/** Which way each of them is from the nest. */
export const post = (k: number): number => -Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.42 - 0.25;

/** Everybody we have bought, standing round the edge of space, looking in. They work here now. */
class Payroll {
  readonly group = new THREE.Group();
  private readonly heads: THREE.Group[] = [];
  private readonly arms: THREE.Group[] = [];

  update(bought: number, time: number): void {
    const n = Math.min(bought, BUYERS.length);
    while (this.heads.length < n) {
      const k = this.heads.length;
      const [head, arm] = [new THREE.Group(), new THREE.Group()];
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
      mat.color.set(BUYERS[k].shell).multiplyScalar(k ? 2.4 : 1.8);
      const all = giant(mat, head, arm);
      head.add(hat(k));
      // Behind the nest first, then one to each side in turn.
      const a = post(k);
      all.scale.setScalar(0.028 + k * 0.002);
      all.position.set(Math.cos(a) * 820, 6, Math.sin(a) * 820);
      all.rotation.y = Math.PI - a;
      this.group.add(all);
      this.heads.push(head);
      this.arms.push(arm);
    }
    this.heads.forEach((h, k) => {
      h.rotation.z = -0.3 + Math.sin(time * 0.5 + k * 2) * 0.06;
      h.rotation.x = Math.sin(time * 0.3 + k) * 0.14;
      this.arms[k].rotation.x = Math.sin(time * 1.6 + k * 1.3) * 0.14;
      // A new game starts without them.
      h.parent!.visible = k < n;
    });
  }
}

/** The first hole. It is all still here. Everything is about a thousand times bigger than it was when we lived in it. */
class Yard {
  readonly group = new THREE.Group();
  private readonly crumb: THREE.MeshLambertMaterial;
  private readonly head = new THREE.Group();
  private readonly arm = new THREE.Group();
  private readonly blades: THREE.InstancedMesh;
  private readonly shell = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  private readonly door = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  private readonly hats: THREE.Object3D[];

  constructor() {
    const rng = new Rng(4);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const add = (geo: Geo | Geo[], to: THREE.Object3D = this.group) => {
      const m = new THREE.Mesh(Array.isArray(geo) ? merged(geo) : geo, mat);
      m.frustumCulled = false;
      to.add(m);
      return m;
    };
    // The crumb everybody is on, and a few more nobody has looked at yet.
    this.crumb = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const bread = (seed: number) => {
      const g = paint(rough(new THREE.IcosahedronGeometry(1, 5), 0.09, seed), '#d9a55c');
      const [p, c] = [g.getAttribute('position'), g.getAttribute('color')];
      for (let i = 0; i < p.count; i += 3) {
        const k = mix('#b97a36', '#f2cf90', lump(p.getX(i), p.getY(i), p.getZ(i), 9));
        for (let j = 0; j < 3; j++) c.setXYZ(i + j, k.r, k.g, k.b);
      }
      return g;
    };
    const own = bread(3).scale(640, 560, 620).translate(0, -230, 0);
    const p = own.getAttribute('position');
    for (let i = 0; i < p.count; i++) if (p.getY(i) > -8) p.setY(i, -8);
    own.computeVertexNormals();
    const mine = new THREE.Mesh(own, this.crumb);
    mine.frustumCulled = false;
    this.group.add(mine);
    add([[5200, 900, 700], [-3600, 3900, 520], [3100, 4300, 420], [-6400, 700, 600], [7600, -2600, 900], [-2600, -3400, 480]].map(([x, z, r], k) => bread(k + 9).scale(r, r * 0.8, r).translate(x, LAWN + r * 0.5, z)));

    // Bare earth by the step, and lawn past it.
    const ground = paint(new THREE.CircleGeometry(260000, 72).rotateX(-Math.PI / 2).translate(0, LAWN - 60, 0), '#6f9a3e');
    const patch = new THREE.CircleGeometry(1, 70).rotateX(-Math.PI / 2);
    const q = patch.getAttribute('position');
    for (let i = 1; i < q.count; i++) {
      const a = Math.atan2(q.getZ(i), q.getX(i));
      const r = 26000 + Math.sin(a * 5) * 2600 + Math.sin(a * 11 + 1) * 1500;
      q.setXYZ(i, Math.cos(a) * r * 1.25, 0, Math.sin(a) * r);
    }
    add([ground, paint(patch.translate(1000, LAWN, -2000), '#b98550')]);
    const d = new THREE.Object3D();
    const set = (geo: Geo, n: number, place: (k: number) => boolean, cols: string[]) => {
      const m = new THREE.InstancedMesh(geo, mat, n);
      const c = new THREE.Color();
      let k = 0;
      for (let tries = 0; k < n && tries < n * 20; tries++) if (place(k)) {
        d.updateMatrix();
        m.setMatrixAt(k, d.matrix);
        m.setColorAt(k++, c.set(cols[rng.int(cols.length)]));
      }
      m.count = k;
      m.frustumCulled = false;
      this.group.add(m);
      return m;
    };
    // Soil, close up, is mostly rocks.
    set(paint(rough(new THREE.IcosahedronGeometry(1, 1), 0.12, 8), '#ffffff'), 420, () => {
      const [x, z] = [rng.range(-30000, 30000), rng.range(-24000, 21000)];
      if (Math.hypot(x, z) < 1500) return false;
      const r = 90 + rng.next() ** 4 * 1500;
      d.position.set(x, LAWN + r * 0.2, z);
      d.rotation.set(rng.next(), rng.range(0, 6), rng.next());
      d.scale.set(r, r * 0.7, r);
      return !(r > 500 && (Math.hypot(x, z) < 9000 || (Math.abs(x + 9500) < 6500 && Math.abs(z + 1500) < 12000)));
    }, ['#a5733f', '#c6935c', '#8f8b86', '#d2a56c', '#97653a']);
    // Grass as high as anything.
    const blade = new THREE.PlaneGeometry(1, 1, 2, 8).translate(0, 0.5, 0);
    const b = blade.getAttribute('position');
    for (let i = 0; i < b.count; i++) {
      const [x, y] = [b.getX(i), b.getY(i)];
      b.setXYZ(i, x * (1 - y ** 1.8) * 0.085, y * (1 - y * 0.14), y * y * 0.4 - Math.abs(x) * 0.05);
    }
    blade.computeVertexNormals();
    const green = paint(blade, '#ffffff');
    this.blades = set(green, 760, () => {
      const a = rng.range(0, 6.283);
      const r = 23000 + rng.next() ** 1.3 * 80000;
      const [x, z] = [Math.cos(a) * r * 1.15, Math.sin(a) * r];
      // Keep out of the way of the picture, and off the step.
      if (z > 3000 && Math.abs(x + 2500) < 12000 + z * 0.75) return false;
      if ((z < -8000 && Math.abs(x) < 19000) || (z < -27000 && Math.abs(x) < 82000)) return false;
      const s = rng.range(15000, 34000);
      d.position.set(x, LAWN - 200, z);
      d.rotation.set(rng.range(-0.12, 0.12), rng.range(0, 6.283), rng.range(-0.18, 0.18));
      d.scale.setScalar(s);
      return true;
    }, ['#6fae3c', '#83c04a', '#5a9634', '#9ccf5c', '#74a83a']);
    const both = mat.clone();
    both.side = THREE.DoubleSide;
    this.blades.material = both;

    this.boot(add);
    // The step, the mat and the door. Nobody has wiped their feet.
    const house = add([
      box(150000, 5000, 34000, 0, LAWN + 2500, -57000, '#b9b2a6'), box(153000, 1300, 36000, 0, LAWN + 5400, -56600, '#d3ccbf'),
      box(400000, 150000, 6000, 0, LAWN + 75000, -78000, '#e9dcc0'), ...Array.from({ length: 11 }, (_, k) => box(400000, 700, 6400, 0, LAWN + 14000 + k * 11000, -77900, '#cbbd9f')),
      box(66000, 120000, 5000, 0, LAWN + 66000, -74500, '#f7f3e8'), box(36000, 900, 13000, 0, LAWN + 6400, -52000, '#8a6a3c'),
      box(20000, 6000, 900, 0, LAWN + 78000, -71000, '#d8b04a'),
    ]);
    house.position.z = 27000;
    const door = add([box(56000, 114000, 5600, 0, LAWN + 63000, -74000, '#ffffff'), ...[-1, 1].map((s) => box(20000, 38000, 700, s * 13500, LAWN + 33000, -71100, '#d9d2d2'))]);
    door.material = this.door;
    door.position.z = 27000;
    const her = giant(this.shell, this.head, this.arm);
    // Facing east to west is no good to anybody: turned a little to the camera.
    her.position.set(5300, LAWN, -3300);
    her.rotation.y = Math.PI + 0.62;
    this.group.add(her);
    this.hats = BUYERS.map((_, k) => {
      const h = hat(k);
      this.head.add(h);
      return h;
    });
  }

  /** Whose doorstep it is: nobody we know yet, or whoever made an offer. */
  dress(n: number): void {
    const b = n < 0 ? undefined : buyer(n);
    this.hats.forEach((h, k) => (h.visible = !!b && k === Math.min(n, BUYERS.length - 1)));
    // Brown to start with, so a tint has to be bright to show.
    this.shell.color.set(b?.shell ?? '#ffffff').multiplyScalar(n > 0 ? 1.7 : 1);
    this.door.color.set(b?.door ?? '#b8322b');
    (this.blades.material as THREE.MeshLambertMaterial).color.set(b?.lawn ?? '#ffffff');
  }

  /** Size eleven. Our first landlord. */
  private boot(add: (g: Geo[]) => THREE.Mesh): void {
    const at = (list: number[][], y: number, c: string, tall = 0) => {
      const s = new THREE.Shape();
      s.setFromPoints(new THREE.CatmullRomCurve3(list.map(([x, z]) => new THREE.Vector3(x, 0, z)), true).getPoints(60).map((v) => new THREE.Vector2(v.x, -v.z)));
      return paint((tall ? new THREE.ExtrudeGeometry(s, { depth: tall, bevelEnabled: false }) : new THREE.ShapeGeometry(s)).rotateX(-Math.PI / 2).translate(0, y, 0), c);
    };
    const sole = [[-2500, 400], [-3300, -3200], [-2700, -7000], [-300, -8700], [2100, -7300], [2900, -3600], [1900, 300]];
    const heel = [[-2100, 3000], [-2200, 6200], [-200, 7700], [1800, 6300], [1800, 3000], [-100, 2500]];
    const lip = (list: number[][]) => paint(rough(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list.map(([x, z]) => new THREE.Vector3(x * 1.06, 0, z * 1.03)), true), 70, 380, 6, true), 0.03, 2), '#cf9c63');
    const bars = [...Array.from({ length: 8 }, (_, k) => { const z = -7300 + k * 960; const w = 4700 - Math.abs(k - 2.6) * 420; return paint(new THREE.BoxGeometry(w, 260, 380).rotateY(k % 2 ? 0.16 : -0.16).translate(-200, 60, z), '#a06a3a'); }), ...[0, 1, 2, 3].map((k) => box(3000, 260, 420, -200, 60, 3600 + k * 1000, '#a06a3a'))];
    const parts = [at(sole, 40, '#6d4424'), at(heel, 40, '#6d4424'), lip(sole), lip(heel), ...bars];
    const m = add(parts);
    m.position.set(-9800, LAWN, -2200);
    m.rotation.y = -0.22;
  }

  update(pull: number, time: number): void {
    this.crumb.color.setScalar(smoothstep(pull, 0.3, 0.5));
    this.head.rotation.z = -0.3 + Math.sin(time * 0.9) * 0.07;
    this.head.rotation.x = Math.sin(time * 0.55) * 0.16;
    this.arm.rotation.x = Math.sin(time * 5.5) * 0.28;
  }
}
/** Lengths of the pull back, the look, and the way home again, in seconds. */
/** The time at which it would be this far along, on the way home. */
export const homeward = (pull: number): number => LOOK.out + LOOK.hold + (0.5 + Math.sin(Math.asin(1 - 2 * pull) / 3)) * LOOK.home;
export const LOOK = { out: 14, hold: 6, home: 3, far: 27000 };
/** How far off the camera is, and what the air is like there. */
export function retreat(t: number): number {
  const u = t < LOOK.out ? t / LOOK.out : t < LOOK.out + LOOK.hold ? 1 : 1 - (t - LOOK.out - LOOK.hold) / LOOK.home;
  return u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
}
