import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COASTS, land, type Point } from '../sim/atlas';
import { Rng } from '../sim/rng';
import type { World } from '../sim/world';
import { State } from '../sim/world';
import { bodySize } from './ants';
import { box, drum, paint, winch } from './city';
import { ball, cone, LAND, solid, town } from './country';
import { misty } from './mist';
import { groundHeight } from './terrain';

type Geo = THREE.BufferGeometry;
const lump = (r: number, h: number, x: number, y: number, z: number, c: string) => paint(new THREE.CapsuleGeometry(r, h, 3, 8).translate(x, y, z), c);
const pyramid = (r: number, h: number, x: number, y: number, z: number, c: string) => paint(new THREE.ConeGeometry(r, h, 4).rotateY(Math.PI / 4).translate(x, y + h / 2, z), c);

/** One thing per country that everybody would put on a fridge magnet. In the same order as the countries. */
const SIGHTS: (() => Geo[])[] = [
  // Mexicolony: a stepped pyramid in a hat.
  () => [0, 1, 2, 3].map((k) => box(11 - k * 2.4, 1.7, 11 - k * 2.4, 0, 0.9 + k * 1.7, 0, k % 2 ? '#d8b070' : '#c99a58')).concat([drum(3.8, 4.2, 0.4, 0, 7.4, 0, '#c4262e', 14), cone(1.5, 2.6, 0, 7.5, 0, '#ffc81f', 10)]),
  // Canadant: a very large leaf, and a hockey stick.
  () => [paint(new THREE.CylinderGeometry(4.6, 4.6, 0.9, 5).rotateX(Math.PI / 2).translate(0, 8, 0), '#d8262e'), ...[-1, 0, 1].map((k) => paint(new THREE.ConeGeometry(1.6, 5, 3).rotateZ(-k * 1.1).translate(k * 4, 11 - Math.abs(k) * 2, 0), '#d8262e')), box(0.8, 5, 0.8, 0, 2.5, 0, '#d8262e'), paint(new THREE.BoxGeometry(0.5, 9, 0.5).rotateZ(0.3).translate(6, 4.4, 3), '#c99a58'), box(3, 0.5, 0.8, 3.8, 0.4, 3, '#c99a58')],
  // The Carib-Bean: a palm, a drink, a chair.
  () => [drum(0.5, 0.8, 9, -3, 4.5, 0, '#8a5c3a', 6), ...[0, 1.26, 2.5, 3.8, 5].map((a) => paint(new THREE.BoxGeometry(5, 0.3, 1.3).translate(2.4, 0, 0).rotateZ(-0.35).rotateY(a).translate(-3, 9, 0), '#4f8a34')), drum(2.4, 1.7, 5, 4, 2.6, 1, '#ff9d5c', 12), drum(0.2, 0.2, 6, 4.6, 6, 1, '#ffffff', 5), ball(1, 3, 5.6, 1, '#c4262e')],
  // Greenlant: ice, and a small green sign.
  () => [cone(5, 10, -1, 0, 0, '#dff1fb', 5), cone(3.4, 7, 4, 0, 2, '#c5e4f5', 5), box(0.4, 4, 0.4, 2, 2, 6, '#5b3a24'), box(4.4, 1.8, 0.4, 2, 4.4, 6, '#4f8a34')],
  // Colombiant: a cup of coffee the size of a stadium.
  () => [drum(4.6, 3.4, 6, 0, 3.4, 0, '#ffffff', 16), drum(4.2, 4.2, 0.3, 0, 6.3, 0, '#4a2a16', 16), paint(new THREE.TorusGeometry(1.8, 0.5, 6, 12).translate(5, 3.6, 0), '#ffffff'), drum(6.6, 6, 0.6, 0, 0.6, 0, '#c4262e', 18)],
  // Brazilant: a goal, a ball and a hill with somebody on it.
  () => [ball(6, -3, 0, -2, '#4f8a34', 1.2), box(0.8, 5, 0.8, -3, 9.4, -2, '#e9ecee'), box(5.6, 0.8, 0.8, -3, 10.6, -2, '#e9ecee'), box(0.4, 4, 0.4, 2, 2, 5, '#ffffff'), box(0.4, 4, 0.4, 8, 2, 5, '#ffffff'), box(6.4, 0.4, 0.4, 5, 4, 5, '#ffffff'), ball(1.3, 5, 1.3, 7, '#ffc81f')],
  // The Antdes: terraces, and a llama.
  () => [cone(6, 12, -2, 0, -2, '#7d8a5a', 6), cone(2.4, 4.8, -2, 7.4, -2, '#ffffff', 6), box(4, 2, 1.8, 4, 3, 4, '#f4efe4'), box(1, 4, 1, 5.8, 5, 4, '#f4efe4'), box(1.8, 1, 1, 6.4, 7, 4, '#f4efe4'), ...[[2.6, 3.4], [2.6, 4.6], [5.4, 3.4], [5.4, 4.6]].map(([x, z]) => box(0.5, 2.4, 0.5, x, 1.2, z, '#d9c7a4'))],
  // Antgentina: a steak.
  () => [paint(new THREE.SphereGeometry(5.6, 12, 8).scale(1.2, 0.36, 0.9).translate(0, 3, 0), '#8a3f24'), paint(new THREE.TorusGeometry(5, 0.8, 6, 16).rotateX(Math.PI / 2).scale(1.2, 1, 0.9).translate(0, 3.4, 0), '#f4dcc0'), box(0.9, 1.2, 6, 0, 4.4, 0, '#f4efe4'), drum(7.4, 6.6, 0.7, 0, 0.8, 0, '#5b3a24', 18)],
  // The United Antdom: a clock tower, and a pot of tea.
  () => [box(3.4, 15, 3.4, -2, 7.5, 0, '#d8b070'), box(4, 3, 4, -2, 14.6, 0, '#c99a58'), ...[0, 1, 2, 3].map((k) => paint(new THREE.CylinderGeometry(1.2, 1.2, 0.2, 12).rotateX(Math.PI / 2).translate(0, 14.6, 2.1).rotateY((k * Math.PI) / 2).translate(-2, 0, 0), '#ffffff')), pyramid(2.9, 5, -2, 16, 0, '#4b5a66'), ball(2.6, 5, 2.6, 3, '#1f4e8c', 0.85), paint(new THREE.ConeGeometry(0.6, 3, 6).rotateZ(-1).translate(8, 3.4, 3), '#1f4e8c')],
  // Frants: the tower, in bread.
  () => [...[-1, 1].flatMap((a) => [-1, 1].map((b) => paint(new THREE.CapsuleGeometry(0.8, 8, 3, 7).rotateX(b * -0.32).rotateZ(a * 0.32).translate(a * 2.4, 4.4, b * 2.4), '#d9a441'))), box(5.6, 0.8, 5.6, 0, 5, 0, '#b9772e'), box(3, 0.7, 3, 0, 9, 0, '#b9772e'), lump(0.9, 9, 0, 13, 0, '#d9a441')],
  // Ant-dalusia: a bull who has not been told.
  () => [box(7, 4, 3, 0, 4.6, 0, '#26221f'), box(2.6, 2.6, 2.4, 4.6, 6, 0, '#26221f'), ...[-1, 1].map((s) => paint(new THREE.ConeGeometry(0.4, 2.4, 5).rotateX(s * 0.9).translate(5, 8, s * 1.6), '#fbf6e8')), ...[-2.6, 2.6].flatMap((x) => [-1, 1].map((z) => box(0.9, 3, 0.9, x, 1.5, z, '#26221f'))), drum(0.2, 0.2, 7, 8, 3.5, 4, '#e9ecee', 5), box(0.2, 4, 4, 8, 4.6, 2, '#c4262e')],
  // Scandinantvia: a longship, flat packed.
  () => [paint(new THREE.CylinderGeometry(2.6, 1.2, 12, 6).rotateZ(Math.PI / 2).scale(1, 0.7, 1).translate(0, 2, 0), '#8a5c3a'), drum(0.3, 0.3, 10, 0, 7, 0, '#5b3a24', 6), box(0.3, 6, 7, 0.3, 8, 0, '#ffc81f'), box(0.4, 6, 1.6, 0.4, 8, 0, '#1f4e8c'), paint(new THREE.TorusGeometry(1.4, 0.45, 5, 10, 4).translate(7, 5, 0), '#8a5c3a')],
  // The Romant Empire: an arena, with a slice missing.
  () => [paint(new THREE.CylinderGeometry(6, 6.4, 6, 20, 1, true, 0.6, 5.2).translate(0, 3, 0), '#e3cfa6'), paint(new THREE.CylinderGeometry(4.2, 4.2, 4, 20, 1, true, 0.6, 5.2).scale(-1, 1, 1).translate(0, 2, 0), '#c9a870'), drum(4.2, 4.2, 0.3, 0, 0.6, 0, '#e9d9b4', 18), paint(new THREE.ConeGeometry(2.6, 5, 3).rotateX(Math.PI / 2).scale(1, 0.2, 1).translate(0, 1.4, 0), '#ffc81f'), ball(0.5, 0.4, 1.9, 0.6, '#c4262e'), ball(0.5, -0.5, 1.9, -0.6, '#c4262e')],
  // Transylvantia: a castle, on a rock, with a bat.
  () => [cone(6, 6, 0, 0, 0, '#5a5560', 7), box(5, 6, 5, 0, 6, 0, '#4a4452'), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => drum(1.1, 1.3, 9, a * 2.8, 7.5, b * 2.8, '#5d5668', 7))), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => cone(1.6, 3, a * 2.8, 12, b * 2.8, '#7a2436', 7))), box(5, 0.2, 1.6, 0, 17.6, 3, '#17181b')],
  // Antgeria: dunes, and a very good tent.
  () => [ball(5, -4, -1, -2, '#e6bd78', 0.7), ball(4, 5, -1, -4, '#dcae66', 0.7), paint(new THREE.ConeGeometry(5, 6, 6).translate(1, 3, 3), '#c4262e'), paint(new THREE.ConeGeometry(5.1, 2, 6).translate(1, 5.2, 3), '#ffffff'), ball(0.7, 1, 7, 3, '#ffc81f')],
  // The Pyramints: they are mints.
  () => [pyramid(6.6, 9, -2, 0, -1, '#bfeed8'), pyramid(4.4, 6, 5, 0, 3, '#d8f6e8'), pyramid(3, 4, -6, 0, 5, '#a8e4c8'), box(2, 1.4, 5, 2, 0.8, 7, '#e3cfa6'), ball(1.2, 2, 2.6, 9, '#e3cfa6')],
  // Tanzantia: a giraffe looking over a mountain.
  () => [cone(6, 9, -3, 0, -3, '#8f7a5a', 7), cone(2.5, 3.8, -3, 5.3, -3, '#ffffff', 7), box(4, 2.6, 1.8, 3, 5, 3, '#e0a040'), paint(new THREE.BoxGeometry(1, 8, 1).rotateZ(-0.2).translate(5.4, 9.6, 3), '#e0a040'), box(2.4, 1.2, 1.2, 6.8, 13.4, 3, '#b9772e'), ...[1.4, 4.6].flatMap((x) => [2.4, 3.6].map((z) => box(0.5, 4, 0.5, x, 2, z, '#c98a3c')))],
  // South Antfrica: a table, laid.
  () => [box(12, 7, 7, 0, 3.5, -1, '#7d8a6a'), box(12.8, 0.7, 7.8, 0, 7.2, -1, '#ffffff'), drum(0.8, 0.6, 2, -3, 8.6, -1, '#9b2436', 8), drum(1.6, 1.6, 0.3, 1, 7.8, -1, '#cfd4d6', 12), ball(0.8, 1, 8.4, -1, '#d9a441')],
  // Madagascant: trees upside down.
  () => [[-3, 0, 1.2], [3, 2, 1], [0, -4, 0.9]].flatMap(([x, z, s]) => [drum(1.1 * s, 1.5 * s, 9 * s, x, 4.5 * s, z, '#a8806a', 8), ...[0, 2.1, 4.2].map((a) => paint(new THREE.ConeGeometry(1.5 * s, 1.6, 6).translate(x + Math.cos(a) * 1.6, 9.6 * s, z + Math.sin(a) * 1.6), '#5f9a3e'))]),
  // Siberiant: a bear, in a hat, on a train line.
  () => [ball(3.6, 0, 3.6, 0, '#6d4a2c'), ball(2.4, 3, 7, 0, '#6d4a2c'), ball(0.9, 5, 6.6, 0, '#b98a5a'), ...[-1, 1].map((s) => ball(0.8, 2.4, 9, s * 1.6, '#6d4a2c')), drum(2, 2.2, 1.6, 3, 9.6, 0, '#5a5560', 10), ...[-1, 1].map((s) => box(18, 0.3, 0.4, 0, 0.5, 6 + s, '#4b4f57'))],
  // Mongoliant: round tents and one horse.
  () => [[-3, -1, 4], [4, 3, 3], [4, -4, 2.6]].flatMap(([x, z, r]) => [drum(r, r, r * 0.8, x, r * 0.4, z, '#f4efe4', 12), cone(r * 1.1, r * 0.7, x, r * 0.8, z, '#d9c7a4', 12), box(r * 0.5, r * 0.7, 0.3, x, r * 0.35, z + r, '#d8621f')]),
  // The Great Wall-to-Wall: a wall, carpeted.
  () => [...[-7.5, -2.5, 2.5, 7.5].map((x, k) => box(5.2, 5, 2.6, x, 2.5 + (k % 2) * 0.8, Math.sin(x) * 1.2, '#b9a98a')), ...[-7.5, -2.5, 2.5, 7.5].map((x, k) => box(5.2, 0.4, 1.8, x, 5.1 + (k % 2) * 0.8, Math.sin(x) * 1.2, '#c4262e')), ...[-5, 5].flatMap((x) => [box(3.6, 8, 3.8, x, 4, 0, '#a8977a'), paint(new THREE.ConeGeometry(3.6, 2, 4).rotateY(Math.PI / 4).translate(x, 9, 0), '#8d3b2c')])],
  // Japant: a mountain, a gate, a train that is on time.
  () => [cone(6.4, 9, -1, 0, -3, '#5d7a9b', 9), cone(2.8, 4, -1, 5.1, -3, '#ffffff', 9), ...[-2.6, 2.6].map((x) => drum(0.5, 0.6, 7, x, 3.5, 5, '#d8391f', 7)), box(8.4, 0.9, 1, 0, 7.2, 5, '#d8391f'), box(6.4, 0.6, 0.8, 0, 5.4, 5, '#d8391f')],
  // Indiant: a palace of sugar.
  () => [box(11, 1, 11, 0, 0.6, 0, '#e9ecee'), box(7, 5, 7, 0, 3.4, 0, '#ffffff'), ball(3, 0, 7.8, 0, '#ffffff', 1.1), cone(0.6, 2.6, 0, 10.6, 0, '#ffc81f'), ...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [drum(0.6, 0.7, 9, a * 5, 5, b * 5, '#fbf6e8', 8), ball(0.9, a * 5, 9.8, b * 5, '#ffffff')])), box(2, 3, 0.2, 0, 2.6, 3.6, '#7fb7d0')],
  // Arabiant: the tallest building, until next week.
  () => [drum(2.8, 3.6, 7, 0, 3.5, 0, '#b8d4e0', 8), drum(2, 2.6, 7, 0, 10, 0, '#c9e2ec', 8), drum(1.2, 1.8, 7, 0, 16.6, 0, '#b8d4e0', 8), cone(0.8, 9, 0, 20, 0, '#eef1f3', 6), ball(3, 6, -0.6, 5, '#e6bd78', 0.6)],
  // Sumantra: a volcano that is mostly coffee and tigers.
  () => [paint(new THREE.CylinderGeometry(2, 6.4, 9, 9).translate(0, 4.5, -1), '#5a4a42'), drum(1.7, 1.7, 0.4, 0, 9, -1, '#ff7a2a', 9), ball(2, 0.6, 12, -1, '#aeb4b8', 0.7), ball(1.4, 2.4, 14, -1, '#c5cbd0', 0.7), box(3.6, 1.8, 1.6, 4.6, 2, 5, '#f0862a'), box(0.5, 1.9, 1.7, 4, 2, 5, '#26221f'), box(0.5, 1.9, 1.7, 5.4, 2, 5, '#26221f'), ball(1.1, 7, 3, 5, '#f0862a')],
  // The Outbackyard: a big red rock, and a barbecue.
  () => [paint(new THREE.SphereGeometry(6.4, 10, 6).scale(1, 0.62, 0.7).translate(0, 0.6, -2), '#c4562f'), drum(1.8, 1, 1.4, 4.6, 2.4, 5, '#26292d', 10), drum(0.2, 0.2, 2, 4.6, 1, 5, '#4b4f57', 5), box(2, 0.3, 0.6, 4.6, 3.3, 5, '#ff9d5c')],
  // Antstralia: an opera house, singing.
  () => [box(13, 1.4, 6.4, 0, 0.8, 0, '#cfc6b0'), ...[-4, -1, 2, 5].map((x, k) => paint(new THREE.SphereGeometry(3.6 - Math.abs(k - 1.4) * 0.4, 8, 6, 0, Math.PI, 0, Math.PI / 2).rotateY(Math.PI / 2).rotateZ(0.3).scale(0.8, 1.7, 0.8).translate(x, 1.4, 0), '#ffffff'))],
  // New Zealant: a sheep on a hill on a sheep.
  () => [ball(5.4, 0, -0.6, 0, '#5f9a3e', 0.8), ball(2.6, 0, 6.2, 0, '#ffffff', 0.8), ball(1.1, 2.6, 7, 0, '#26221f'), ...[-1, 1].flatMap((x) => [-0.8, 0.8].map((z) => box(0.4, 1.8, 0.4, x, 4, z, '#26221f'))), ball(1.3, 5.6, 1.4, 4, '#ffffff', 0.8), ball(0.5, 6.8, 1.8, 4, '#26221f')],
  // Research Station Nobody.
  () => [box(9, 3, 4, 0, 3.4, 0, '#d8391f'), ...[-3.4, 0, 3.4].map((x) => box(0.5, 2, 3.4, x, 1, 0, '#4b4f57')), ...[-3, 0, 3].map((x) => box(1.4, 1, 0.2, x, 3.8, 2.1, '#28353f')), paint(new THREE.SphereGeometry(2, 10, 5, 0, 7, 0, 1.3).rotateX(2.4).translate(5, 7.4, 0), '#eef1f3'), box(0.4, 3, 0.4, 4, 6, 0, '#4b4f57')],
  // The South Pole, which is a pole.
  () => [...[0, 1, 2, 3, 4, 5, 6].map((k) => drum(0.9, 0.9, 1.7, 0, 0.9 + k * 1.7, 0, k % 2 ? '#ffffff' : '#c4262e', 10)), ball(1.7, 0, 13, 0, '#c5ced4')],
  // Penguin Plaza.
  () => [[0, 0, 1.6], [-4, 2, 1], [4, 2.4, 1], [-2.4, 5.4, 0.8], [2.6, 5.6, 0.8]].flatMap(([x, z, s]) => [lump(1.7 * s, 2.6 * s, x, 3 * s, z, '#26292d'), paint(new THREE.CapsuleGeometry(1.3 * s, 2 * s, 3, 8).translate(x, 2.7 * s, z + 0.7 * s), '#ffffff'), paint(new THREE.ConeGeometry(0.4 * s, 1.2 * s, 5).rotateX(Math.PI / 2).translate(x, 4.8 * s, z + 2 * s), '#ff9d1f'), box(2 * s, 0.4 * s, 1.4 * s, x, 0.4, z + 0.8 * s, '#ff9d1f')]),
];

/** A schoolroom map, painted once: sea, sand, and every country its own colour. */
export function paintMap(world: World): THREE.CanvasTexture {
  const size = 2560;
  const px = size / 640;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.setTransform(px, 0, 0, px, size / 2, size / 2);
  g.fillStyle = '#4594bd';
  g.fillRect(-320, -320, 640, 640);
  const coast = new Path2D();
  // Corners rounded off, or the world looks cut out with scissors.
  for (const loop of COASTS) {
    const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    coast.moveTo(...(mid(loop[loop.length - 1], loop[0]) as [number, number]));
    loop.forEach((p, k) => coast.arcTo(p[0], p[1], ...(mid(p, loop[(k + 1) % loop.length]) as [number, number]), 5));
    coast.closePath();
  }
  g.lineJoin = 'round';
  for (const [w, color] of [[34, '#4f9dc4'], [22, '#5dabce'], [12, '#74bfda'], [5, '#e9f6f8'], [3, '#e6d3a0']] as const) {
    g.lineWidth = w;
    g.strokeStyle = color;
    g.stroke(coast);
  }
  // Lines of latitude, for the look of the thing.
  g.save();
  g.lineWidth = 0.5;
  g.strokeStyle = '#ffffff40';
  for (let k = -300; k <= 300; k += 50) {
    g.beginPath();
    g.moveTo(k, -320);
    g.lineTo(k, 320);
    g.moveTo(-320, k);
    g.lineTo(320, k);
    g.stroke();
  }
  g.restore();
  g.save();
  g.clip(coast);
  g.fillStyle = '#93b866';
  g.fillRect(-320, -320, 640, 640);
  // Each country is everywhere closer to it than to the next one.
  const seeds = [{ x: 0, y: 0 }, ...world.earth!.list];
  const tints = ['#a9c47f', '#e8c46a', '#8dbb62', '#e59a6a', '#d9b48a', '#b7a3cf', '#e3a3ad', '#c3cf72'];
  const tint = [0, 3, 5, 1, 7, 4, 2, 6, 3, 6, 5, 1, 2, 4, 7, 1, 4, 2, 3, 5, 5, 3, 1, 6, 2, 1, 5, 3, 1, 2, 2, 2, 2];
  seeds.forEach((a, k) => {
    let cell: Point[] = [[-330, -330], [330, -330], [330, 330], [-330, 330]];
    for (const b of seeds) {
      if (b === a) continue;
      const [nx, ny] = [b.x - a.x, b.y - a.y];
      const half = (b.x * b.x + b.y * b.y - a.x * a.x - a.y * a.y) / 2;
      const next: Point[] = [];
      cell.forEach((p, i) => {
        const q = cell[(i + 1) % cell.length];
        const [dp, dq] = [p[0] * nx + p[1] * ny - half, q[0] * nx + q[1] * ny - half];
        if (dp <= 0) next.push(p);
        if (dp * dq < 0) next.push([p[0] + ((q[0] - p[0]) * dp) / (dp - dq), p[1] + ((q[1] - p[1]) * dp) / (dp - dq)]);
      });
      cell = next;
    }
    g.beginPath();
    cell.forEach((p) => g.lineTo(p[0], p[1]));
    g.closePath();
    g.fillStyle = k > 29 ? '#eef4f7' : tints[tint[k]];
    g.fill();
    g.setLineDash([3, 2]);
    g.lineWidth = 0.8;
    g.strokeStyle = k > 29 ? '#a9c0cc' : '#7a6a4f';
    g.stroke();
  });
  g.restore();
  g.setLineDash([]);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  t.anisotropy = 4;
  return t;
}

/** Everything on the planet that never changes. */
export function buildEarth(world: World): THREE.Group {
  const g = new THREE.Group();
  const dice = new Rng(world.seed ^ 0xea1);
  const earth = world.earth!;
  const parts: Geo[] = [];
  const at = (list: Geo[], x: number, z: number) => parts.push(...list.map((k) => k.translate(x, 0, z)));
  earth.list.forEach((a, k) => at(town(SIGHTS[k](), 8 + a.votes / 2, dice).map((m) => m.scale(0.82, 0.82, 0.82)), a.x, a.y));
  for (const r of world.rocks) if (r.thing && LAND[r.thing]) at(LAND[r.thing](r.r, dice), r.x, r.y);
  const m = new THREE.Mesh(mergeGeometries(parts)!, solid());
  m.castShadow = m.receiveShadow = true;
  // It is a map, so it is on a desk.
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200).rotateX(-Math.PI / 2), misty(new THREE.MeshLambertMaterial({ color: '#7a5233' })));
  desk.position.y = -3;
  g.add(m, desk);
  return g;
}

/** What changes: flags, borders, the next country, everybody's boats, and the gavel. */
export class Globe {
  readonly group = new THREE.Group();
  private readonly rings: THREE.InstancedMesh;
  private readonly flags: THREE.InstancedMesh;
  private readonly rafts: THREE.InstancedMesh;
  private readonly crates: THREE.InstancedMesh;
  private readonly arrow: THREE.Mesh;
  private readonly gavel: THREE.Mesh;
  private readonly cable: THREE.Mesh;
  private shown = '';

  constructor() {
    this.rings = new THREE.InstancedMesh(new THREE.RingGeometry(10.8, 12.6, 36).rotateX(-Math.PI / 2), misty(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), 32);
    this.flags = new THREE.InstancedMesh(mergeGeometries([drum(0.25, 0.3, 16, 0, 8, 0, '#e9ecee', 6), box(7, 4.6, 0.2, 3.6, 13.4, 0, '#1b3876'), box(7, 0.9, 0.3, 3.6, 11.6, 0, '#c4262e'), ball(0.8, 2.6, 13.8, 0, '#ffffff'), ball(0.6, 3.7, 13.8, 0, '#ffffff'), ball(0.9, 4.9, 13.8, 0, '#ffffff')])!, solid(), 32);
    const raft = [-0.8, 0, 0.8].map((z) => paint(new THREE.CylinderGeometry(0.42, 0.42, 3, 5).rotateZ(Math.PI / 2).translate(0, 0, z), '#8a5c3a')).concat([drum(0.07, 0.07, 3, -0.9, 1.5, 0, '#5b3a24', 4), box(0.1, 1.5, 1.7, -0.8, 2.2, 0, '#f4efe4')]);
    const crate = [box(3.4, 0.3, 1.8, 0, 0, 0, '#8d1a20'), box(3.4, 1.1, 0.15, 0, 0.5, 0.9, '#c4262e'), box(3.4, 1.1, 0.15, 0, 0.5, -0.9, '#c4262e'), box(0.15, 1.1, 1.8, -1.7, 0.5, 0, '#c4262e')];
    this.rafts = new THREE.InstancedMesh(mergeGeometries(raft)!, solid(), 5000);
    this.crates = new THREE.InstancedMesh(mergeGeometries(crate)!, solid(), 5000);
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(3, 6, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#e0322b' }));
    const wood = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    this.gavel = new THREE.Mesh(mergeGeometries([
      paint(new THREE.CylinderGeometry(4.6, 4.6, 15, 14).rotateZ(Math.PI / 2).translate(0, 4.6, 0), '#7a4526'), ...[-6, 6].map((x) => paint(new THREE.CylinderGeometry(5, 5, 1.4, 14).rotateZ(Math.PI / 2).translate(x, 4.6, 0), '#ffc81f')), paint(new THREE.CylinderGeometry(1, 1.4, 22, 8).rotateX(1.1).translate(0, 10, 10), '#5b3018'),
    ])!, wood);
    this.gavel.castShadow = true;
    this.cable = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1, 5).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#17181b' }));
    for (const m of [this.rings, this.flags, this.rafts, this.crates]) m.frustumCulled = false;
    this.group.add(this.rings, this.flags, this.rafts, this.crates, this.arrow, this.gavel, this.cable);
  }

  update(world: World, alpha: number, time: number): void {
    const { earth } = world;
    this.group.visible = !!earth;
    if (!earth) {
      this.shown = '';
      return;
    }
    const key = earth.list.map((a) => (a.threat ? 't' : a.state[1]) + (a === earth.target ? '!' : '') + (earth.whole[earth.on[a.id]] ? 'w' : '')).join('');
    const d = new THREE.Object3D();
    if (key !== this.shown) {
      this.shown = key;
      const c = new THREE.Color();
      let n = 0;
      earth.list.forEach((a, k) => {
        d.position.set(a.x, groundHeight(a.x, a.y) + 0.35, a.y);
        d.updateMatrix();
        this.rings.setMatrixAt(k, d.matrix);
        this.rings.setColorAt(k, c.set(a.threat ? '#e0322b' : a.state === 'ours' ? (earth.whole[earth.on[a.id]] ? '#ffc81f' : '#2456b8') : a.state === 'open' ? '#ff8a1f' : a === earth.target ? '#ffffff' : '#8b8378'));
        if (a.state !== 'ours') return;
        d.position.set(a.x - 7.5, 0, a.y + 7.5);
        d.updateMatrix();
        this.flags.setMatrixAt(n++, d.matrix);
      });
      this.flags.count = n;
      this.rings.instanceMatrix.needsUpdate = this.flags.instanceMatrix.needsUpdate = this.rings.instanceColor!.needsUpdate = true;
    }
    // Whoever is at sea is sitting in something.
    const boats = world.traits.freight > 1 ? this.crates : this.rafts;
    (boats === this.crates ? this.rafts : this.crates).count = 0;
    let n = 0;
    d.scale.setScalar(bodySize(world) * 0.66);
    for (let i = 0; i < world.count && n < 5000; i++) {
      if (world.state[i] === State.Inside || land(world.x[i], world.y[i])) continue;
      const x = world.px[i] + (world.x[i] - world.px[i]) * alpha;
      const z = world.py[i] + (world.y[i] - world.py[i]) * alpha;
      d.position.set(x, groundHeight(x, z) + 0.12 + Math.sin(time * 2 + i) * 0.1, z);
      d.rotation.set(0, -world.heading[i], Math.sin(time * 1.7 + i * 1.3) * 0.06);
      d.updateMatrix();
      boats.setMatrixAt(n++, d.matrix);
    }
    boats.count = n;
    boats.instanceMatrix.needsUpdate = true;
    const a = earth.target;
    this.arrow.visible = !!a && world.isKnown(a.dx, a.dy);
    if (a) {
      this.arrow.position.set(a.x, 26 + Math.sin(time * 3) * 1.5, a.y);
      this.arrow.rotation.y = time;
    }
    winch(world, 'summit', this.gavel, this.cable, alpha, 20, 46, 9);
  }
}
