import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COASTS } from '../sim/atlas';
import type { Address } from '../sim/city';
import { MOON } from '../sim/config';
import type { Capsule } from '../sim/moon';
import { Rng } from '../sim/rng';
import type { World } from '../sim/world';
import { AntBatch, bodySize } from './ants';
import { box, drum, paint } from './city';
import { ball, solid } from './country';
import { misty } from './mist';
import { groundHeight, REGOLITH } from './terrain';

type Geo = THREE.BufferGeometry;
const DUST = '#a7a296';
const PALE = '#c4beac';
const CHEESE = '#f3bf3c';
const WHITE = '#eef0f1';
const DARK = '#3b4048';
const BLUE = '#1f4fa8';
const GOLD = '#ffc81f';
/** Where the launch rail starts, how long each length is, and the way it points, which is south. */
export const RAIL = { x: 11, from: 45, step: 13.5 };
/** Everything that is always lit, whatever the time. */
export const glow = () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
export const merged = (list: Geo[]) => mergeGeometries(list)!;
export const tube = (a: number[], b: number[], r: number, c: string, sides = 5): Geo => {
  const from = new THREE.Vector3(...a);
  const way = new THREE.Vector3(...b).sub(from);
  const g = new THREE.CylinderGeometry(r, r, way.length(), sides).translate(0, way.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()));
  return paint(g.translate(from.x, from.y, from.z), c);
};
/** Knocked about a bit. The same corner always moves the same way, so faces stay joined. */
export function rough(geo: Geo, by: number, seed: number): Geo {
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const n = Math.sin(x * 5.1 + seed) * Math.cos(z * 4.7 + y * 6.3 + seed * 1.7) + 0.5 * Math.sin(z * 9.3 + x * 3.1 + seed * 2.3);
    p.setXYZ(i, x * (1 + n * by), y * (1 + n * by), z * (1 + n * by));
  }
  geo.computeVertexNormals();
  return geo;
}
/** Colours each face by what way it looks: paler on top, and here and there a bit of what is underneath. */
function crag(geo: Geo, seed: number, cheese: number): Geo {
  const g = paint(geo, DUST);
  const [p, n, c] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('color')];
  const [low, high, yellow, k] = ['#8c887f', PALE, '#dfae45', '#fff'].map((h) => new THREE.Color(h));
  for (let i = 0; i < p.count; i += 3) {
    const lot = Math.abs(Math.sin(p.getX(i) * 12.9 + p.getY(i + 1) * 78.2 + p.getZ(i + 2) * 37.7 + seed) * 43758.5) % 1;
    k.copy(low).lerp(high, Math.max(0, n.getY(i)) * 0.8 + lot * 0.2);
    if (lot < cheese && n.getY(i) < 0.75) k.copy(yellow);
    for (let j = 0; j < 3; j++) c.setXYZ(i + j, k.r, k.g, k.b);
  }
  return g;
}

/** The parts of the Moon that never change. */
export function buildMoon(world: World): THREE.Group {
  const g = new THREE.Group();
  const rng = new Rng(world.seed ^ 0x300f);
  const mat = solid();
  const d = new THREE.Object3D();
  const set = (geo: Geo, at: [number, number, number, number, number, number][], shadow = true) => {
    if (!at.length) return;
    const m = new THREE.InstancedMesh(geo, mat, at.length);
    at.forEach(([x, y, z, wide, tall, turn], k) => {
      d.position.set(x, y, z);
      d.rotation.set(0, turn, 0);
      d.scale.set(wide, tall, wide);
      d.updateMatrix();
      m.setMatrixAt(k, d.matrix);
    });
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = shadow;
    g.add(m);
  };

  // Old mountains: worn, not pointed. Three to choose from.
  const peaks = [0, 1, 2].map((k) => crag(rough(new THREE.IcosahedronGeometry(1, 2).scale(1, 0.78 + k * 0.16, 1), 0.13, k * 3 + 1), k, 0.05));
  const mountains = world.rocks.filter((k) => k.thing === 'mountain');
  peaks.forEach((geo, n) => set(geo, mountains.filter((_, k) => k % 3 === n).map((k) => [k.x, groundHeight(k.x, k.y) - k.r * 0.1, k.y, k.r * 1.04, k.r * (0.95 + rng.next() * 0.35), rng.range(0, 6.283)])));
  // Boulders that landed and rolled.
  const boulders = [0, 1].map((k) => crag(rough(new THREE.IcosahedronGeometry(1, 1), 0.12, k * 5 + 2), k, 0.09));
  const stones = world.rocks.filter((k) => k.thing === 'stone');
  boulders.forEach((geo, n) => set(geo, stones.filter((_, k) => k % 2 === n).map((k) => [k.x, groundHeight(k.x, k.y) + k.r * 0.2, k.y, k.r, k.r * rng.range(0.7, 0.95), rng.range(0, 6.283)])));
  set(crag(new THREE.DodecahedronGeometry(1, 0), 3, 0.14), Array.from({ length: 900 }, () => {
    const [x, z] = [rng.range(-316, 316), rng.range(-316, 316)];
    const r = 0.18 + rng.next() ** 3 * 0.85;
    return [x, r * 0.2, z, Math.hypot(x, z) < 16 ? 0 : r, r * 0.8, rng.range(0, 6.283)] as [number, number, number, number, number, number];
  }), false);

  // Past the edge of the map it goes on, and round. It is quite a small moon.
  const drop = (x: number, z: number) => -(Math.max(0, Math.hypot(x, z) - 330) ** 2) / 1500;
  const land = new THREE.PlaneGeometry(2400, 2400, 120, 120).rotateX(-Math.PI / 2);
  const p = land.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const in0 = Math.max(Math.abs(x), Math.abs(z)) < 319;
    p.setY(i, in0 ? -3 : drop(x, z) * Math.min(1, Math.max(0, (Math.max(Math.abs(x), Math.abs(z)) - 320) / 60)));
  }
  land.computeVertexNormals();
  const soil = new THREE.MeshLambertMaterial();
  soil.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vPlace;\n${REGOLITH}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = regolith(vPlace);');
  };
  g.add(new THREE.Mesh(land, misty(soil, 'far-soil')));
  peaks.forEach((geo, n) =>
    set(geo, Array.from({ length: 30 }, (_, k) => {
      const a = ((k * 3 + n) / 90) * Math.PI * 2 + rng.range(-0.05, 0.05);
      const far = 410 + rng.next() * 190;
      const [x, z] = [Math.cos(a) * far * 1.08, Math.sin(a) * far];
      const r = rng.range(18, 46);
      return [x, drop(x, z) - r * 0.15, z, r, r * rng.range(0.55, 1.05), rng.range(0, 6.283)];
    }), false));

  // What other people left behind. Each stands on the far rim of its own crater, so there is room to work.
  const things: Geo[] = [];
  const city = world.city!;
  for (const a of city.list) {
    const make = LEFT[a.trade] ?? (a.name.includes('Golf') ? golf : a.name.includes('Flag') ? flag : a.name.includes('Atmosphere') ? bar : undefined);
    if (make) things.push(...make().map((k) => k.translate(a.x, 0, a.y - 9)));
  }
  const left = new THREE.Mesh(merged(things), mat);
  left.castShadow = left.receiveShadow = true;
  g.add(left);
  return g;
}

const golf = (): Geo[] => [ball(2.6, 7, 3.4, -3, '#ffffff'), ...Array.from({ length: 22 }, (_, k) => {
  const y = 1 - (k / 21) * 1.6;
  const r = Math.sqrt(1 - y * y);
  return ball(0.3, 7 + Math.cos(k * 2.4) * r * 2.5, 3.4 + y * 2.5, -3 + Math.sin(k * 2.4) * r * 2.5, '#c9ced3');
}), drum(0.3, 0.9, 1.4, 7, 0.6, -3, '#c4262e', 7), tube([-9, 0.4, 1], [-2, 10, -4], 0.22, '#c9ced3'), paint(new THREE.BoxGeometry(3, 0.9, 1.2).rotateY(0.6).translate(-9.6, 0.7, 1.6), DARK), tube([-3.2, 8.4, -3.2], [-1.6, 10.6, -4.3], 0.36, '#26292d')];
/** Planted in 1969. Blown over by the people who planted it. */
const flag = (): Geo[] => [tube([0, 0, -2], [0.6, 6, -2], 0.22, '#d5d9dc'), tube([0.6, 6, -2], [4.4, 11, -2], 0.22, '#d5d9dc'), ...[0, 1, 2, 3, 4].map((k) => paint(new THREE.BoxGeometry(7, 0.86, 0.16).translate(3.6, -k * 0.86, 0).rotateZ(-0.62).translate(4.3, 10.6, -2), k % 2 ? '#ffffff' : '#c4262e')), paint(new THREE.BoxGeometry(2.8, 1.8, 0.24).translate(1.5, -0.5, 0).rotateZ(-0.62).translate(4.3, 10.6, -2), BLUE), ball(1.3, 0, 0, -2, DUST, 0.5)];
/** Great drinks. */
const bar = (): Geo[] => [box(11, 3, 2, 0, 2.2, -3, '#7a4a2c'), box(12, 0.4, 2.8, 0, 3.8, -3, '#c99a58'), box(10, 6, 0.5, 0, 6, -6, '#5b3a24'), ...[-3.6, -2, -0.6, 1, 2.6, 3.8].map((x, k) => drum(0.24, 0.36, 1.6, x, 6.4, -5.4, ['#c4262e', '#4f8a34', GOLD, '#2f6fc4'][k % 4], 7)), box(9, 0.25, 0.9, 0, 5.4, -5.4, '#c99a58'), ...[-4, 0, 4].flatMap((x) => [drum(0.9, 0.9, 0.3, x, 2.9, 0.2, '#c4262e', 10), drum(0.2, 0.2, 2.6, x, 1.5, 0.2, '#c9ced3', 5)])];

const LEFT: Partial<Record<Address['trade'], () => Geo[]>> = {
  // Came down in 2019 a good deal faster than planned.
  lander: () => {
    const hull = [drum(3.6, 4.6, 3, 0, 4.4, 0, '#d8a02c', 8), drum(4.7, 4.7, 0.5, 0, 2.9, 0, '#8a6114', 8), box(3, 2.4, 3, 0.4, 7, 0, '#d5d9dc'), drum(0.9, 1.6, 1.6, 0, 2, 0, DARK, 8), ...[0, 1, 2].flatMap((k) => {
      const a = k * 1.57 + 0.4;
      return [tube([Math.cos(a) * 3.8, 4.4, Math.sin(a) * 3.8], [Math.cos(a) * 7, 0.2, Math.sin(a) * 7], 0.24, '#c9ced3'), drum(1, 1, 0.3, Math.cos(a) * 7, 0.1, Math.sin(a) * 7, '#c9ced3', 8)];
    }), box(5.5, 0.2, 2.8, 5.8, 6.4, 0, '#274a86'), box(0.3, 0.26, 2.9, 5.8, 6.42, 0, '#c9ced3')];
    return [...hull.map((k) => k.rotateZ(-0.42).rotateX(0.2).translate(0, -0.6, -2)), tube([-8, 0.3, 2], [-3, 0.8, 5], 0.24, '#c9ced3'), box(3, 0.25, 2.4, 8, 0.4, 5, '#274a86'), box(1.4, 1, 1.2, -9, 0.5, -3, '#d8a02c')];
  },
  dish: () => [drum(1.2, 2.4, 5, 0, 2.5, -2, '#8b9197', 8), box(4, 1.6, 4, 0, 0.8, -2, '#6c737b'), paint(new THREE.SphereGeometry(8, 16, 6, 0, Math.PI * 2, 0, 0.95).scale(1, 0.8, 1).translate(0, -6.4, 0).rotateX(Math.PI - 0.7).translate(0, 7.4, -1.4), WHITE), paint(new THREE.SphereGeometry(7.9, 16, 6, 0, Math.PI * 2, 0, 0.93).scale(-1, 0.8, 1).translate(0, -6.4, 0).rotateX(Math.PI - 0.7).translate(0, 7.5, -1.3), '#b9c0c6'), tube([0, 7, -1.4], [0, 12.4, 3], 0.2, '#c9ced3'), ball(0.7, 0, 12.4, 3, '#c4262e')],
  garage: () => [box(15, 6.4, 9, 0, 3.2, -4, '#cfd3d6'), box(16, 0.7, 10, 0, 6.7, -4, '#5a626b'), ...[-3.8, 3.8].flatMap((x) => [box(5.8, 4.6, 0.3, x, 2.5, 0.6, '#e9ecee'), ...[0, 1, 2, 3].map((k) => box(5.8, 0.18, 0.4, x, 1.2 + k * 1.1, 0.62, '#9aa1a8'))]), box(15, 0.8, 0.4, 0, 5.5, 0.7, GOLD), paint(new THREE.CylinderGeometry(1.7, 1.7, 0.4, 14).rotateX(Math.PI / 2).translate(0, 9.2, -1), BLUE), drum(0.2, 0.2, 3, 0, 7.6, -1.1, '#8b9197', 5), box(0.45, 2, 0.2, -0.4, 9.2, -0.7, '#ffffff'), box(1, 0.4, 0.2, 0.1, 10, -0.7, '#ffffff'), box(1, 0.4, 0.2, 0.1, 9.2, -0.7, '#ffffff'), box(0.4, 1.1, 0.2, 0.55, 9.6, -0.7, '#ffffff')],
  // The cow came back, and had been busy.
  dairy: () => [box(9, 5, 8, -1, 2.5, -4, '#b8322b'), paint(new THREE.CylinderGeometry(5, 5, 8.6, 4, 1).rotateX(Math.PI / 2).rotateZ(0).scale(1, 0.62, 1).translate(-1, 5, -4), '#e9ecee'), box(3.4, 3.8, 0.2, -1, 1.9, 0.1, '#ffffff'), box(3, 0.4, 0.3, -1, 1.9, 0.15, '#b8322b'), drum(2.1, 2.1, 9, 6.4, 4.5, -4, WHITE, 12), ball(2.1, 6.4, 9, -4, '#c9ced3', 0.8), ...[[5.4, 6, -2.2], [7.4, 3.6, -2.4], [6, 2.2, -1.95]].map(([x, y, z]) => ball(0.8, x, y, z, '#26292d', 1.2)), ...[-6.6, -8.2].map((x) => drum(0.6, 0.8, 1.7, x, 0.9, 1, '#c9ced3', 9))],
  ice: () => [[0, -4, 1.3], [-4, -2, 0.8], [4, -3, 0.95], [-6.6, 0.4, 0.5], [6.8, 0, 0.55]].map(([x, z, s], k) => paint(new THREE.ConeGeometry(2.2 * s, 9 * s, 5).rotateZ(-x * 0.05).translate(x, 4 * s, z), k % 2 ? '#bfe6fa' : '#e3f6ff')).concat([box(4, 2.2, 1.2, 9, 1.6, 4, WHITE), box(3.2, 1.2, 0.2, 9, 1.7, 4.7, '#2f9bd8')]),
};

/** Seen from here it is mostly carpet. */
export function earthMap(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  [c.width, c.height] = [2048, 1024];
  const g = c.getContext('2d')!;
  // Tiles laid two ways. From a quarter of a million miles off you can still see the joins.
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 64; x++) {
      g.fillStyle = (x + y) % 2 ? '#1c56a0' : '#2566b4';
      g.fillRect(x * 32, y * 32, 32, 32);
    }
  g.setTransform(3.2, 0, 0, 1.75, 1024, 512);
  const coast = new Path2D();
  for (const loop of COASTS) {
    loop.forEach((p, k) => (k ? coast.lineTo(p[0], p[1]) : coast.moveTo(p[0], p[1])));
    coast.closePath();
  }
  g.fillStyle = '#5f9d4c';
  g.fill(coast);
  g.lineWidth = 3;
  g.strokeStyle = '#d9c58a';
  g.stroke(coast);
  g.setTransform(1, 0, 0, 1, 0, 0);
  // Main corridors.
  g.fillStyle = 'rgba(226,218,196,0.75)';
  for (let k = 0; k < 8; k++) g.fillRect(k * 256 + 90, 0, 9, 1024);
  for (const y of [270, 512, 750]) g.fillRect(0, y, 2048, 9);
  g.fillStyle = 'rgba(255,255,255,0.8)';
  for (let k = 0; k < 90; k++) {
    g.beginPath();
    g.ellipse((k * 733) % 2048, 120 + ((k * 397) % 800), 34 + ((k * 31) % 90), 6 + ((k * 17) % 13), 0, 0, 7);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Stars, planets we have not bought, and home. Goes wherever the camera goes, so nobody ever gets nearer to any of it. */
function heavens(): { group: THREE.Group; earth: THREE.Object3D } {
  const group = new THREE.Group();
  const rng = new Rng(1969);
  const at: number[] = [];
  const tint: number[] = [];
  const k = new THREE.Color();
  for (let n = 0; n < 2600; n++) {
    const [a, y] = [rng.range(0, 6.283), rng.range(-0.35, 1)];
    const r = Math.sqrt(1 - y * y);
    at.push(Math.cos(a) * r * 1600, y * 1600, Math.sin(a) * r * 1600);
    k.set(['#ffffff', '#cfe0ff', '#ffe9c4'][rng.int(3)]).multiplyScalar(0.25 + rng.next() ** 3 * 0.95);
    tint.push(k.r, k.g, k.b);
  }
  for (const size of [1.6, 3]) {
    const some = size > 2 ? 210 : 2600;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(at.slice(0, some * 3), 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(tint.slice(0, some * 3), 3));
    const stars = new THREE.Points(geo, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false }));
    stars.frustumCulled = false;
    group.add(stars);
  }
  const globe = (r: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24), mat);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  const earth = globe(150, new THREE.MeshLambertMaterial({ map: earthMap(), fog: false, emissive: '#0a1a33' }), 70, 78, -1262);
  earth.rotation.set(0.35, -1.4, 0.2);
  const air = globe(161, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN, vP; void main() { vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = normalize(p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 vN, vP; void main() { float e = dot(vN, vP); gl_FragColor = vec4(0.25, 0.55, 1.0, 1.0) * pow(clamp(e * 2.3, 0.0, 1.0), 2.0) * 0.8; }',
  }), 0, 0, 0);
  air.position.copy(earth.position);
  // Over the end of the rail: the next two on the list.
  globe(15, new THREE.MeshLambertMaterial({ color: '#d0552c', emissive: '#4a1608', fog: false }), 130, 205, 1290);
  globe(24, new THREE.MeshLambertMaterial({ color: '#e0bf86', emissive: '#4a3818', fog: false }), -420, 300, 1180);
  const ring = new THREE.Mesh(new THREE.RingGeometry(32, 48, 48), new THREE.MeshBasicMaterial({ color: '#b99b68', side: THREE.DoubleSide, fog: false }));
  ring.position.set(-420, 300, 1180);
  ring.rotation.set(1.25, 0.35, 0);
  group.add(ring);
  return { group, earth };
}

/** Rim, and a floor with holes in it. */
function rim(): Geo {
  const g = new THREE.LatheGeometry([[17, -0.25], [14.4, 0.35], [12.6, 1.4], [11.3, 2.5], [10.4, 2.7], [9.5, 2], [8.6, 0.9], [7.9, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 26);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const a = Math.atan2(z, x);
    const n = Math.sin(a * 3 + 1) * 0.5 + Math.sin(a * 7) * 0.3 + Math.sin(a * 11 + 2) * 0.3;
    // Lower at the front, where everybody goes in and out.
    const gate = 1 - 0.75 * Math.exp(-(((a - Math.PI / 2) / 0.3) ** 2));
    p.setXYZ(i, x * (1 + n * 0.035), y > 0.3 ? (y + n * 0.5 * Math.min(1, y / 2)) * gate + 0.1 : y, z * (1 + n * 0.035));
  }
  const out = paint(g, DUST);
  const [q, c, k] = [out.getAttribute('position'), out.getAttribute('color'), new THREE.Color()];
  const cols = [CHEESE, '#cfa956', PALE, '#a39e91'].map((h) => new THREE.Color(h));
  for (let i = 0; i < q.count; i += 3) {
    const r = (Math.hypot(q.getX(i), q.getZ(i)) + Math.hypot(q.getX(i + 1), q.getZ(i + 1)) + Math.hypot(q.getX(i + 2), q.getZ(i + 2))) / 3;
    k.copy(r < 9.2 ? cols[0] : r < 10.2 ? cols[1] : r < 12.4 ? cols[2] : cols[3]).multiplyScalar(0.94 + (Math.abs(Math.sin(i * 7.7)) % 1) * 0.1);
    for (let j = 0; j < 3; j++) c.setXYZ(i + j, k.r, k.g, k.b);
  }
  out.computeVertexNormals();
  return out;
}
const HOLES = [[-3.6, -3.4, 1.7], [2.2, -4.8, 1.2], [4.8, -0.6, 1.5], [-5.4, 1.6, 1.1], [-0.6, 0.6, 2], [3, 4.4, 1.3], [-2.6, 5, 0.9], [0.8, -2.4, 0.6], [6.2, 2.6, 0.6], [-1.6, 3, 0.5], [-6.4, -1.2, 0.6]];
const floor = (): Geo => merged([drum(8.8, 8.8, 0.4, 0, 0.3, 0, '#ffffff', 26), ...HOLES.flatMap(([x, z, r]) => [drum(r * 1.16, r * 1.3, 0.12, x, 0.54, z, '#fff3cf', 14), drum(r, r, 0.12, x, 0.58, z, '#a8784a', 14), drum(r * 0.78, r * 0.78, 0.12, x - r * 0.1, 0.6, z + r * 0.1, '#6b431f', 12)])]);

/** The crust on a shut crater, in seven pieces: one in the middle and six round it. */
const PIECES = 7;
const ORDER = [3, 6, 1, 5, 0, 2, 4];
function lid(k: number): { geo: Geo; x: number; z: number } {
  const edge = (a: number) => 9.7 + Math.sin(a * 3 + 1) * 0.4;
  const hub = (n: number): [number, number] => {
    const a = (n / 6) * Math.PI * 2 + 0.3 + Math.sin(n * 2.6) * 0.16;
    const r = 4.1 + Math.sin(n * 4.1) * 0.7;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  let shape: [number, number][];
  if (!k) shape = [0, 1, 2, 3, 4, 5].map(hub);
  else {
    const [a, b] = [k - 1, k % 6];
    const turn = (n: number) => (n / 6) * Math.PI * 2 + 0.3 + Math.sin(n * 5.3) * 0.12;
    const [from, to] = [turn(k - 1), turn(b) + (b === 0 ? Math.PI * 2 : 0)];
    shape = [hub(a), ...[0, 0.33, 0.66, 1].map((t): [number, number] => { const q = from + (to - from) * t; return [Math.cos(q) * edge(q), Math.sin(q) * edge(q)]; }), hub(b)];
  }
  const x = shape.reduce((n, s) => n + s[0], 0) / shape.length;
  const z = shape.reduce((n, s) => n + s[1], 0) / shape.length;
  // Drawn in a little from the middle of itself, which leaves the cracks.
  const flat = new THREE.Shape(shape.map(([a, b]) => new THREE.Vector2((a - x) * 0.955, -(b - z) * 0.955)));
  const geo = paint(new THREE.ExtrudeGeometry(flat, { depth: 1, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 1 }).rotateX(-Math.PI / 2), PALE);
  const [n, c] = [geo.getAttribute('normal'), geo.getAttribute('color')];
  const side = new THREE.Color('#e2ae3f');
  for (let i = 0; i < c.count; i++) if (Math.abs(n.getY(i)) < 0.2) c.setXYZ(i, side.r, side.g, side.b);
  return { geo, x, z };
}

/** Somewhere to live, somewhere to work, and a flag so there is no argument. */
const camp = (): Geo[] => [
  paint(new THREE.SphereGeometry(4.3, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(-2.8, 1.5, -2), WHITE), drum(4.4, 4.6, 1.5, -2.8, 0.9, -2, BLUE, 14), drum(4.36, 4.36, 0.4, -2.8, 3.1, -2, '#c4262e', 14), drum(0.7, 1, 0.8, -2.8, 6, -2, '#8b9197', 8),
  // The way in: a porch with a door at each end.
  paint(new THREE.CylinderGeometry(1.35, 1.35, 4, 10).rotateX(Math.PI / 2).translate(-2.8, 1.6, 3.4), WHITE), paint(new THREE.CylinderGeometry(1.5, 1.5, 0.4, 10).rotateX(Math.PI / 2).translate(-2.8, 1.6, 5.2), GOLD), paint(new THREE.CylinderGeometry(1, 1, 0.3, 10).rotateX(Math.PI / 2).translate(-2.8, 1.6, 5.4), DARK),
  // The drill: four legs, and a tank for the whey.
  ...[-1, 1].flatMap((a) => [-1, 1].map((b) => tube([4.6 + a * 2, 0.4, -1.6 + b * 2], [4.6 + a * 0.5, 9, -1.6 + b * 0.5], 0.18, GOLD))),
  ...[[3, 1.55], [6, 0.98]].map(([y, r]) => paint(new THREE.TorusGeometry(r * 1.3, 0.13, 4, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4).translate(4.6, y, -1.6), GOLD)), box(1.7, 0.9, 1.7, 4.6, 9.2, -1.6, DARK), drum(1.1, 1.1, 2.6, 6.8, 1.8, 2, '#c9ced3', 10), drum(1.14, 1.14, 0.4, 6.8, 2, 2, CHEESE, 10),
  // Today's, in wheels.
  ...[[1.6, 0, 5.4], [3.7, 0, 5.8], [2.6, 0.95, 5.5]].map(([x, y, z]) => drum(1, 1, 0.9, x, 0.95 + y, z, CHEESE, 12)), ...[[1.6, 0, 5.4], [3.7, 0, 5.8]].map(([x, , z]) => drum(1.03, 1.03, 0.2, x, 0.95, z, '#c4262e', 12)),
];
const lights = (): Geo[] => [...Array.from({ length: 9 }, (_, k) => {
  const a = k * 0.698 + 0.35;
  return paint(new THREE.BoxGeometry(0.2, 0.8, 1).translate(4.15, 0, 0).rotateY(-a).translate(-2.8, 2.35, -2), '#ffe28a');
}), ball(0.34, 4.6, 10, -1.6, '#ff5a3c'), box(1.2, 0.3, 0.2, -2.8, 3.3, 5.3, '#ffe28a')];
const bit = (): Geo[] => [drum(0.3, 0.3, 7, 0, 4.4, 0, '#c9ced3', 6), paint(new THREE.ConeGeometry(0.85, 2.2, 6).rotateX(Math.PI).translate(0, 0.6, 0), '#8b9197')];

/** Eleven modules and four wings, all from the lowest bidder. */
const station = (): Geo[] => [
  ...[-9, 0, 9].map((x, k) => paint(new THREE.CylinderGeometry(2.3, 2.3, 8.2, 12).rotateZ(Math.PI / 2).translate(x, 0, 0), k === 1 ? '#c9ced3' : WHITE)), ...[-4.6, 4.6].map((x) => paint(new THREE.CylinderGeometry(1.7, 1.7, 1.4, 10).rotateZ(Math.PI / 2).translate(x, 0, 0), DARK)),
  paint(new THREE.CylinderGeometry(2, 2, 7, 12).rotateX(Math.PI / 2).translate(0, 0, 5), WHITE), paint(new THREE.CylinderGeometry(2.06, 2.06, 0.8, 12).rotateX(Math.PI / 2).translate(0, 0, 6.4), '#c4262e'), drum(1.6, 2.2, 2.4, 0, -3, 0, GOLD, 10), drum(1.2, 1.2, 0.6, 0, -4.3, 0, DARK, 10),
  box(44, 0.7, 0.7, 0, 2.8, 0, '#8b9197'),
  ...[-19, -14.6, 14.6, 19].flatMap((x) => [-1, 1].flatMap((s) => [box(3.7, 0.2, 13, x, 2.8, s * 8, '#24488c'), ...[0, 1, 2, 3].map((k) => box(3.8, 0.26, 0.2, x, 2.8, s * (3.2 + k * 3.2), '#dfe5ea')), box(0.2, 0.26, 13, x, 2.8, s * 8, '#dfe5ea')])), box(5, 0.3, 2.6, -9, 2.4, 0, BLUE), box(5, 0.34, 0.6, -9, 2.42, 0, '#ffffff'),
];
const capsule = (stripe: string): Geo[] => [
  paint(new THREE.CylinderGeometry(0.9, 2.5, 3.2, 12).translate(0, 2.9, 0), WHITE), drum(2.53, 2.3, 0.7, 0, 1.1, 0, '#4a3a2c', 12), drum(1.86, 2.12, 0.6, 0, 2.4, 0, stripe, 12), drum(0.7, 0.9, 0.6, 0, 4.8, 0, DARK, 10), paint(new THREE.BoxGeometry(0.2, 0.9, 0.9).rotateZ(0.46).translate(1.5, 3.3, 0), '#26384a'),
  ...[0, 1, 2].flatMap((k) => { const a = k * 2.094 + 0.5; return [tube([Math.cos(a) * 1.9, 1.3, Math.sin(a) * 1.9], [Math.cos(a) * 3, 0.1, Math.sin(a) * 3], 0.15, '#8b9197'), drum(0.5, 0.5, 0.2, Math.cos(a) * 3, 0.1, Math.sin(a) * 3, '#8b9197', 7)]; }),
];
/** Staff, lunch, rail. */
const STRIPES = ['#2f6fc4', CHEESE, '#c4262e'];

/** How high the rail is at a given distance along it. Level, and then it is not. */
const climb = (z: number) => 0.9 + 15 * Math.max(0, (z / (RAIL.step * MOON.rails) - 0.42) / 0.58) ** 2.1;

/** What changes from minute to minute. */
export class Lunar {
  readonly group = new THREE.Group();
  private readonly sky = heavens();
  private readonly rims: THREE.InstancedMesh;
  private readonly floors: THREE.InstancedMesh;
  private readonly lids = Array.from({ length: PIECES }, (_, k) => lid(k));
  private readonly crusts: THREE.InstancedMesh[];
  private readonly camps: THREE.InstancedMesh;
  private readonly lamps: THREE.InstancedMesh;
  private readonly bits: THREE.InstancedMesh;
  private readonly flags: THREE.InstancedMesh;
  private readonly sirens: THREE.InstancedMesh;
  private readonly crew = new AntBatch(320, false, undefined, true);
  private readonly arrow = new THREE.Mesh(new THREE.ConeGeometry(3.2, 6.5, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ff4a3a' }));
  private readonly station: THREE.Mesh;
  private readonly beam: THREE.Mesh;
  private readonly shade: THREE.Mesh;
  private readonly pods: THREE.InstancedMesh[];
  private readonly flames: THREE.InstancedMesh;
  private readonly puffs: THREE.InstancedMesh;
  private readonly rails: THREE.Mesh[];
  private readonly plan: THREE.Group;
  private readonly crate = new THREE.Group();
  private readonly comet: THREE.Mesh;
  private readonly hump: THREE.Mesh;
  private shown = '';
  private puffed = 0;

  constructor() {
    const mat = solid();
    const n = 24;
    const many = (geo: Geo, m: THREE.Material, most = n, shadow = false) => {
      const mesh = new THREE.InstancedMesh(geo, m, most);
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.castShadow = mesh.receiveShadow = shadow;
      this.group.add(mesh);
      return mesh;
    };
    this.rims = many(rim(), mat, n, true);
    this.floors = many(floor(), mat, n);
    this.crusts = this.lids.map((k) => many(k.geo, mat, n, true));
    this.camps = many(merged(camp()), mat, n, true);
    this.lamps = many(merged(lights()), glow());
    this.bits = many(merged(bit()), mat);
    this.flags = many(merged([drum(0.16, 0.16, 9, 0, 4.5, 0, '#ffffff', 5), box(5.4, 1.5, 0.16, 2.8, 8.2, 0, '#2f6fd0'), box(5.4, 0.5, 0.16, 2.8, 7.2, 0, '#ffffff'), box(5.4, 1.2, 0.16, 2.8, 6.35, 0, '#c4262e')]), mat);
    this.sirens = many(paint(new THREE.TorusGeometry(12.2, 0.5, 5, 30).rotateX(Math.PI / 2), '#ffffff'), new THREE.MeshBasicMaterial({ color: '#ff3b2a', transparent: true, opacity: 0.8 }));
    this.station = new THREE.Mesh(merged(station()), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false }));
    this.station.scale.setScalar(0.8);
    this.beam = new THREE.Mesh(merged([ball(0.5, 0, -4.8, 0, '#ff5a3c'), ...[-9, 9].flatMap((x) => [-1.4, 0, 1.4].map((k) => box(0.8, 0.8, 0.2, x + k * 1.6, 0, 2.3, '#ffe28a')))]), glow());
    this.station.add(this.beam);
    const soft = (geo: Geo) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#05060a', transparent: true, opacity: 0.42, depthWrite: false }));
    // Shadows from up there are as sharp as from down here.
    this.shade = soft(mergeGeometries([new THREE.PlaneGeometry(26, 4), new THREE.PlaneGeometry(4, 12).translate(0, -4, 0), ...[-19, -14.6, 14.6, 19].map((x) => new THREE.PlaneGeometry(3.7, 29).translate(x, 0, 0))])!.rotateX(-Math.PI / 2));
    this.pods = STRIPES.map((c) => many(merged(capsule(c)), mat, 6, true));
    this.flames = many(merged([paint(new THREE.ConeGeometry(1.5, 5, 8).rotateX(Math.PI).translate(0, -1.6, 0), '#ffb02e'), paint(new THREE.ConeGeometry(0.8, 3.2, 8).rotateX(Math.PI).translate(0, -0.7, 0), '#fff6d0')]), glow(), 7);
    this.puffs = many(new THREE.IcosahedronGeometry(1, 0), misty(new THREE.MeshLambertMaterial({ color: '#cfc8b4', flatShading: true })), 160);

    // Eight lengths of rail. Each one knows how steep it is.
    this.rails = Array.from({ length: MOON.rails }, (_, k) => {
      const parts: Geo[] = [];
      const steps = 4;
      for (let s = 0; s < steps; s++) {
        const a = k * RAIL.step + (s / steps) * RAIL.step;
        const b = a + RAIL.step / steps;
        const [ya, yb] = [climb(a), climb(b)];
        for (const x of [-1.5, 1.5]) parts.push(tube([x, ya, a], [x, yb, b + 0.1], 0.3, '#dfe5ea', 4));
        // Hoops that pull it along.
        parts.push(paint(new THREE.TorusGeometry(2.7, 0.34, 5, 14).translate(0, (ya + yb) / 2 + 1.4, (a + b) / 2), s % 2 ? GOLD : BLUE));
        parts.push(box(4.2, 0.4, 0.8, 0, (ya + yb) / 2 - 0.4, (a + b) / 2, DARK));
      }
      const [mid, y] = [(k + 0.5) * RAIL.step, climb((k + 0.5) * RAIL.step)];
      for (const x of [-1.9, 1.9]) parts.push(tube([x * (1 + y * 0.12), -0.4, mid], [x * 0.8, y - 0.3, mid], 0.32, '#8b9197', 5));
      if (y > 5) parts.push(tube([-3.6, 0.6, mid], [1.6, y - 0.8, mid], 0.2, '#8b9197', 4));
      const m = new THREE.Mesh(merged(parts), mat);
      m.position.set(RAIL.x, 0, RAIL.from);
      m.castShadow = true;
      return m;
    });
    // Until then, tape on the floor, and somebody's arrow.
    this.plan = new THREE.Group();
    const tape = new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.75, depthWrite: false });
    for (let k = 0; k < MOON.rails; k++) {
      const v = new THREE.Shape([[0, 4], [3.2, 0], [3.2, -2.6], [0, 1.4], [-3.2, -2.6], [-3.2, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(v).rotateX(Math.PI / 2), tape);
      m.material.side = THREE.DoubleSide;
      m.position.set(RAIL.x, 0.16, RAIL.from + (k + 0.5) * RAIL.step);
      this.plan.add(m);
    }
    this.crate.add(new THREE.Mesh(merged([box(3, 2.4, 3.6, 0, 1.4, 0, '#b98a4e'), ...[-1.2, 1.2].map((z) => box(3.1, 2.5, 0.4, 0, 1.4, z, '#8a5c30')), box(1.9, 0.1, 1.5, 0, 2.66, 0, '#ffffff'), box(1.5, 0.12, 0.4, 0, 2.67, 0, '#c4262e'), box(2.6, 0.4, 4.2, 0, 0, 0, DARK)]), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
    this.comet = new THREE.Mesh(merged([paint(new THREE.ConeGeometry(1.7, 22, 8).rotateX(-Math.PI / 2).translate(0, 1.4, -12), '#ffcf5a')]), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75, fog: false }));
    this.crate.add(this.comet);
    this.hump = new THREE.Mesh(merged([paint(rough(new THREE.SphereGeometry(8.5, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.15, 0.42, 1), 0.08, 2), PALE), ...Array.from({ length: 16 }, (_, k) => ball(0.7 + (k % 4) * 0.3, Math.cos(k * 2.4) * (6 + (k % 4) * 1.3), 0.9, Math.sin(k * 2.4) * (6 + (k % 4) * 1.3), k % 3 ? CHEESE : DUST))]), mat);
    this.crew.space = true;
    this.group.add(this.sky.group, this.crew.group, this.arrow, this.station, this.shade, ...this.rails, this.plan, this.crate, this.hump);
    this.group.visible = false;
  }

  /** Returns true when something that casts a shadow has changed. */
  update(world: World, alpha: number, time: number, camera: THREE.Vector3, near: boolean): boolean {
    const { moon } = world;
    this.group.visible = !!moon;
    if (!moon) {
      this.shown = '';
      return false;
    }
    const now = world.time + (alpha - 1) / 30;
    this.sky.group.position.set(camera.x, 0, camera.z);
    this.sky.earth.rotation.y = -1.4 + time * 0.006;

    const d = new THREE.Object3D();
    const c = new THREE.Color();
    const put = (m: THREE.InstancedMesh, k: number) => (d.updateMatrix(), m.setMatrixAt(k, d.matrix));
    // Crust comes off a piece at a time, so most steps change nothing.
    const off = moon.list.map((a) => (a.state === 'shut' ? Math.min(PIECES, Math.floor((1 - a.doorLeft / a.door) * PIECES)) : PIECES));
    const key = moon.list.map((a, k) => `${a.state[1]}${off[k]}${a.threat ? 1 : 0}`).join() + moon.rail + moon.capsules.map((k) => (k.landed ? 'l' : 'f')).join('');
    const changed = key !== this.shown;
    const reset = (o: THREE.Object3D) => (o.rotation.set(0, 0, 0), o.scale.setScalar(1));
    if (changed) {
      this.shown = key;
      const ours = moon.list.filter((a) => a.state === 'ours');
      moon.list.forEach((a, k) => {
        reset(d);
        d.position.set(a.x, 0, a.y);
        // Every rim is the same rim, stretched.
        d.scale.set(0.97 + ((a.id * 7) % 5) * 0.018, 0.85 + ((a.id * 3) % 5) * 0.11, 0.97 + ((a.id * 11) % 5) * 0.018);
        put(this.rims, k);
        d.scale.setScalar(1);
        d.rotation.y = a.id * 1.3;
        put(this.floors, k);
        this.floors.setColorAt(k, c.set(a.trade === 'ice' ? '#a9dcf6' : a.trade === 'lander' ? '#c9a877' : a.trade === 'dairy' ? '#ffe9a8' : CHEESE));
        this.crusts.forEach((m, p) => {
          const { x, z } = this.lids[p];
          const turn = a.id * 0.9;
          const [lx, lz] = [x * Math.cos(turn) + z * Math.sin(turn), -x * Math.sin(turn) + z * Math.cos(turn)];
          reset(d);
          const gone = ORDER.indexOf(p) < off[k];
          if (!gone) {
            // Slightly domed, and no two pieces quite level.
            d.position.set(a.x + lx, 1.75 - (p ? 0.45 : 0) + Math.sin(a.id * 3 + p) * 0.14, a.y + lz);
            d.rotation.set(lz * 0.025 + Math.sin(p * 5 + a.id) * 0.04, turn, -lx * 0.025 + Math.cos(p * 3 + a.id) * 0.04, 'XYZ');
          } else {
            // Levered off, and left leaning on the outside. Not across the way in.
            const out = 2.35 + (p / PIECES) * 4.75;
            const keep = a.state !== 'ours' && p % 2 === 0;
            d.position.set(a.x + Math.cos(out) * 14.2, 0.5, a.y + Math.sin(out) * 14.2);
            d.rotation.set(Math.sin(out) * -0.5, p + a.id, Math.cos(out) * 0.5, 'XYZ');
            d.scale.setScalar(keep ? 0.52 : 0);
          }
          put(m, k);
        });
      });
      ours.forEach((a, k) => {
        reset(d);
        d.position.set(a.x, 0.1, a.y);
        put(this.camps, k);
        put(this.lamps, k);
        this.lamps.setColorAt(k, c.set(a.threat ? '#ff5a3c' : '#ffffff'));
        d.position.set(a.x + 9.6, 1.6, a.y + 5);
        d.rotation.y = -0.25;
        put(this.flags, k);
        this.flags.setColorAt(k, c.set(a.threat ? '#ff3a2a' : '#ffffff'));
      });
      const hot = ours.filter((a) => a.threat);
      hot.forEach((a, k) => {
        reset(d);
        d.position.set(a.x, 3.1, a.y);
        put(this.sirens, k);
      });
      this.rims.count = this.floors.count = moon.list.length;
      for (const m of this.crusts) m.count = moon.list.length;
      this.camps.count = this.lamps.count = this.bits.count = this.flags.count = ours.length;
      this.sirens.count = hot.length;
      for (const m of [this.rims, this.floors, ...this.crusts, this.camps, this.lamps, this.flags, this.sirens]) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    }
    (this.sirens.material as THREE.MeshBasicMaterial).opacity = 0.5 + 0.4 * Math.sin(time * 7);
    let n = 0;
    for (const a of moon.list) {
      if (a.state !== 'ours') continue;
      reset(d);
      d.position.set(a.x + 4.6, 0.4 + Math.abs(Math.sin(time * 1.6 + a.id)) * 1.6, a.y - 1.6);
      d.rotation.y = time * 5;
      put(this.bits, n++);
    }
    this.bits.instanceMatrix.needsUpdate = true;

    const a = moon.target;
    this.arrow.visible = !!a && world.isKnown(a.dx, a.dy);
    if (a) {
      this.arrow.position.set(a.x, 16 + Math.sin(time * 3) * 1.4, a.y);
      this.arrow.rotation.y = time;
    }
    this.staff(world, time, near);
    this.puffed = 0;
    this.dig(world, time);
    this.fall(moon.capsules, now, time, d);
    this.pass(world, now, time);
    this.launch(world, now, time);
    this.tunnel(world, alpha, time);
    this.puffs.count = this.puffed;
    this.puffs.instanceMatrix.needsUpdate = true;
    return changed;
  }

  private puff(x: number, y: number, z: number, r: number): void {
    if (this.puffed >= 160 || r < 0.02) return;
    this.puffs.setMatrixAt(this.puffed++, new THREE.Matrix4().makeScale(r, r, r).setPosition(x, y, z));
  }

  /** People at work: a ring of them round whatever is being opened, a few about the place where it is done. */
  private staff(world: World, time: number, near: boolean): void {
    const moon = world.moon!;
    const { t, s } = this.crew;
    const size = bodySize(world);
    let n = 0;
    for (const a of moon.list) {
      if (!world.isKnown(a.dx, a.dy)) continue;
      const share = a.state === 'shut' ? 1 - a.doorLeft / a.door : 1;
      const some = a.state === 'ours' ? 5 : share < 0.01 ? 0 : a.state === 'open' ? 26 : 10 + Math.round(share * 14);
      for (let k = 0; k < some && n < 320; k++, n++) {
        const o = n * 4;
        if (a.state === 'ours') {
          // Round and round the outside, on the lookout for nothing.
          const w = time * 0.16 * (k % 2 ? 1 : -1) + k * 1.257 + a.id;
          t.set([a.x + Math.cos(w) * 15.4, 0.1, a.y + Math.sin(w) * 15.4, -(w + (k % 2 ? Math.PI / 2 : -Math.PI / 2)) * -1], o);
          s.set([(time * 5 + k * 2) % 6.283, size * 1.05, k % 3 ? 0 : 10, 0], o);
        } else {
          const w = k * 2.39996 + a.id;
          const r = a.state === 'open' ? 2 + ((k * 0.618) % 1) * 6 : 12.6 + (k % 3) * 1.1;
          t.set([a.x + Math.cos(w) * r, a.state === 'open' ? 0.65 : r < 13 ? 1.2 : 0.7, a.y + Math.sin(w) * r, w + Math.PI + Math.sin(time * 1.4 + k) * 0.4], o);
          // On the spot, heaving.
          s.set([Math.max(0, Math.sin(time * 3 + k * 1.7)) * 3.1, size * 1.05, k % 2 ? 10 : 11, 0], o);
        }
      }
    }
    this.crew.commit(n, near);
    this.crew.group.visible = n > 0;
  }

  /** Dust goes up and comes straight down again. There is nothing for it to hang about in. */
  private dig(world: World, time: number): void {
    const a = world.moon!.target;
    if (!a || a.state === 'ours' || (a.state === 'shut' && a.doorLeft >= a.door)) return;
    for (let k = 0; k < 26; k++) {
      const t = (time * 0.55 + k * 0.618) % 1;
      const turn = k * 2.4 + Math.floor(time * 0.55 + k * 0.618);
      const r = 3 + ((k * 0.37) % 1) * 6 + t * 5;
      this.puff(a.x + Math.cos(turn) * r, 2.4 + 22 * t * (1 - t), a.y + Math.sin(turn) * r, 0.42 * (1 - t * 0.7));
    }
  }

  private fall(list: readonly Capsule[], now: number, time: number, d: THREE.Object3D): void {
    const counts = [0, 0, 0];
    let lit = 0;
    list.forEach((k, id) => {
      const u = Math.min(1, Math.max(0, (now - k.from) / (k.at - k.from)));
      // Drops like a stone, thinks better of it, and settles.
      const high = k.landed ? 0 : u < 0.72 ? 62 - 50 * (u / 0.72) ** 1.7 : 12 * ((1 - u) / 0.28) ** 1.6;
      const slide = 1 - Math.min(1, u / 0.8);
      d.position.set(k.x * (1 - slide * 0.85), high, k.y + (STATION_Z - k.y) * slide * 0.85);
      d.rotation.set(slide * -0.35, id * 1.9 + k.x, k.landed ? Math.sin(k.x) * 0.05 : slide * 0.4);
      d.scale.setScalar(1);
      d.updateMatrix();
      this.pods[k.cargo].setMatrixAt(counts[k.cargo]++, d.matrix);
      if (!k.landed && u > 0.45) {
        d.scale.setScalar(0.9 + Math.sin(time * 45) * 0.15);
        d.updateMatrix();
        this.flames.setMatrixAt(lit++, d.matrix);
        if (high < 14) for (let q = 0; q < 28; q++) { const t = (time * 1.4 + q * 0.618) % 1; this.puff(k.x + Math.cos(q * 2.4) * (2 + t * 12), 0.4 + 7 * t * (1 - t), k.y + Math.sin(q * 2.4) * (2 + t * 12), 0.85 * (1 - t) * (1 - high / 14)); }
      }
    });
    this.pods.forEach((m, k) => ((m.count = counts[k]), (m.instanceMatrix.needsUpdate = true)));
    this.flames.count = lit;
    this.flames.instanceMatrix.needsUpdate = true;
  }

  /** West to east. Exactly overhead when the sim says so, and out of sight round the back the rest of the time. */
  private pass(world: World, now: number, time: number): void {
    const { gap, due } = world.moon!;
    let t = now - due;
    if (t < -gap / 2) t += gap;
    const x = t * 21;
    this.station.visible = Math.abs(x) < 1100;
    this.station.position.set(x, STATION_HIGH - (x / 1100) ** 2 * 330, STATION_Z);
    this.station.rotation.set(0.1, 0.12, -x * 0.0005);
    this.beam.visible = time % 1.4 < 1.15;
    // No sun, no shadow.
    const day = Math.min(1, Math.max(0, world.moon!.sun(x) * 5));
    (this.shade.material as THREE.MeshBasicMaterial).opacity = 0.42 * day;
    this.shade.visible = Math.abs(x) < 318 && day > 0;
    this.shade.scale.setScalar(0.8);
    this.shade.position.set(x + 26, 0.3, STATION_Z - 18);
  }

  private launch(world: World, now: number, time: number): void {
    const moon = world.moon!;
    this.plan.visible = moon.track;
    this.rails.forEach((m, k) => ((m.visible = k < moon.rail), (this.plan.children[k].visible = k >= moon.rail)));
    const gone = moon.fired === undefined ? -1 : now - moon.fired;
    this.crate.visible = moon.rail >= MOON.rails && gone < 30;
    if (!this.crate.visible) return;
    const whole = RAIL.step * MOON.rails;
    // Hums for two seconds, then goes.
    const t = Math.max(0, gone - 2);
    let z = 3 + t * t * 38;
    let y = climb(z) + 0.4;
    let x = 0;
    if (z > whole) {
      const past = z - whole;
      y = climb(whole) + 0.4 + past * 0.42;
      x = past * 0.09;
    } else if (gone >= 0 && gone < 2) x = Math.sin(time * 70) * 0.08;
    z = Math.min(z, 5000);
    this.crate.position.set(RAIL.x + x, y, RAIL.from + z);
    this.crate.rotation.x = z > whole ? -0.4 : -Math.atan(climb(z + 0.5) - climb(z - 0.5));
    // Kept big enough to see for a while, or it is over before anybody has looked up.
    this.crate.scale.setScalar(1 + Math.max(0, z - whole) / 260);
    this.comet.visible = t > 0.3;
    this.comet.scale.set(1, 1, Math.min(1, t * 0.6) * (0.9 + Math.sin(time * 50) * 0.1));
    if (gone > 1.2 && gone < 7) for (let k = 0; k < 60; k++) {
      const age = gone - 2 - (k % 20) * 0.09;
      if (age < 0) continue;
      const at = Math.min(whole, ((k % 20) * 0.09) ** 2 * 38);
      this.puff(RAIL.x + Math.sin(k * 2.4) * (2 + age * 5), Math.max(0.3, climb(at) + age * 3 - age * age * 0.9), RAIL.from + at + Math.cos(k * 2.4) * 3, Math.max(0, 1.5 - age * 0.4));
    }
  }

  /** While the boss is under the floor, the floor goes with him. */
  private tunnel(world: World, alpha: number, time: number): void {
    const b = world.bugs?.list.find((k) => k.type.id === 'cheese');
    const deep = b ? THREE.MathUtils.smoothstep(-b.lift, 1, 9) : 0;
    this.hump.visible = deep > 0.02;
    if (!b || !this.hump.visible) return;
    const x = b.px + (b.x - b.px) * alpha;
    const z = b.py + (b.y - b.py) * alpha;
    this.hump.position.set(x, -0.3 + Math.sin(time * 23) * 0.1, z);
    this.hump.rotation.y = -b.h + Math.sin(time * 6) * 0.07;
    this.hump.scale.set(1, deep * (1 + Math.sin(time * 9) * 0.06), 1);
    for (let k = 0; k < 44; k++) {
      const t = (time * 0.8 + ((k * 7919) % 97) / 97) % 1;
      const a = ((k * 104729) % 89) * 0.0706;
      const back = t * 16;
      this.puff(x - Math.cos(b.h) * back + Math.cos(a) * (6 + t * 4), 0.5 + (6 + (k % 5) * 2) * t * (1 - t), z - Math.sin(b.h) * back + Math.sin(a) * (6 + t * 4), (0.7 + (k % 4) * 0.45) * (1 - t) * deep);
    }
  }
}
const STATION_HIGH = 66;
const STATION_Z = -34;
