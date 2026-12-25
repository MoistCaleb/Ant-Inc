import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COUNTRY, REGIONS } from '../sim/config';
import { Rng } from '../sim/rng';
import type { World } from '../sim/world';
import { box, drum, paint, winch } from './city';
import { misty } from './mist';

const P = REGIONS.country;
export const solid = () => misty(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 'band');
type Geo = THREE.BufferGeometry;
export const ball = (r: number, x: number, y: number, z: number, c: string, sy = 1) => paint(new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1).translate(x, y, z), c);
export const cone = (r: number, h: number, x: number, y: number, z: number, c: string, sides = 6) => paint(new THREE.ConeGeometry(r, h, sides).translate(x, y + h / 2, z), c);

/** What every place is famous for. It stands in the middle of town. */
const SIGHTS: Record<string, () => Geo[]> = {
  'Corn Dog': () => [drum(0.3, 0.3, 5, 0, 2.5, 0, '#e8d3a0', 6), paint(new THREE.CapsuleGeometry(2, 6, 4, 10).translate(0, 9, 0), '#c9822f'), ...[0, 1, 2, 3].map((k) => box(3, 0.6, 0.5, 0.3, 6.6 + k * 1.6, 1.9, '#ffc81f'))],
  Middling: () => [box(6, 1, 6, 0, 0.5, 0, '#cfc6b0'), drum(1.4, 1.8, 7, 0, 4.5, 0, '#aab0b4', 8), box(7, 2.4, 0.6, 0, 9, 0, '#2f7f56'), box(6, 0.5, 0.7, 0, 9, 0.1, '#ffffff')],
  'Gravy Boat': () => [drum(1.8, 2.6, 1.6, 0, 0.8, 0, '#ffffff', 10), ball(4.2, 0, 4.4, 0, '#ffffff', 0.6), ball(3.4, 0.2, 6, 0, '#7a4a24', 0.3), cone(1.6, 4, 4.6, 4, 0, '#ffffff'), paint(new THREE.TorusGeometry(1.8, 0.5, 5, 10).translate(-4.4, 4.8, 0), '#ffffff')],
  'Mile Up': () => [cone(5, 12, 0, 0, 0, '#7d7468', 7), cone(2.2, 5.2, 0, 7, 0, '#ffffff', 7), box(3, 2, 2, 3.4, 5, 2, '#a8502f')],
  'Big Sky': () => [box(6, 4, 5, 0, 2, 0, '#8a5c3a'), paint(new THREE.ConeGeometry(5, 3, 4).rotateY(Math.PI / 4).translate(0, 5.5, 0), '#5b3a24'), drum(0.3, 0.3, 11, 4, 5.5, 0, '#5b3a24', 6), box(4, 0.7, 0.4, 4, 9.6, 0, '#ffc81f')],
  'Cold Snap': () => [ball(3.6, 0, 3, 0, '#ffffff'), ball(2.7, 0, 7.8, 0, '#ffffff'), ball(1.9, 0, 11.4, 0, '#ffffff'), cone(0.4, 2, 0, 11, 1.8, '#f0681f'), box(4.4, 0.8, 4.4, 0, 9.8, 0, '#c4262e'), drum(1.6, 1.6, 2, 0, 14, 0, '#17181b', 10)],
  'Deep Dish': () => [drum(6, 5, 2.6, 0, 1.6, 0, '#c98a3c', 18), drum(5.4, 5.4, 0.5, 0, 2.8, 0, '#d8391f', 18), ...[0, 1, 2, 3, 4].map((k) => ball(0.9, Math.cos(k * 1.26) * 3.2, 3.1, Math.sin(k * 1.26) * 3.2, '#ffd34d', 0.5)), box(3, 18, 3, -6, 9, -6, '#2a2f36')],
  Twang: () => [ball(3.4, 0, 3.4, 0, '#c9822f'), ball(2.6, 0, 7.4, 0, '#c9822f'), drum(1.1, 1.1, 0.4, 0, 5, 3.1, '#3a1f10', 10), box(1.1, 10, 0.7, 0, 14, 0, '#5b3a24'), box(2.2, 2.4, 0.8, 0, 19.6, 0, '#3a1f10')],
  Barbecue: () => [drum(5.6, 3, 5, 0, 5, 0, '#26292d', 14), drum(5.2, 5.2, 0.4, 0, 7.5, 0, '#f0681f', 14), ...[0, 2.1, 4.2].map((a) => paint(new THREE.CylinderGeometry(0.4, 0.4, 5, 5).translate(Math.cos(a) * 3.4, 2, Math.sin(a) * 3.4), '#4b4f57')), box(6, 1.4, 3, 0, 8.4, 0, '#8a3f24'), cone(3.4, 4, 9, 0, 6, '#c4262e', 4)],
  'Fort Enormous': () => [box(18, 5, 1.6, 0, 2.5, 8, '#7b7f5c'), box(18, 5, 1.6, 0, 2.5, -8, '#7b7f5c'), box(1.6, 5, 17, 8.4, 2.5, 0, '#7b7f5c'), box(1.6, 5, 17, -8.4, 2.5, 0, '#7b7f5c'), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => drum(2, 2.3, 8, a * 8.4, 4, b * 8, '#66694a', 8))), box(6, 6, 5, 0, 3, 0, '#59663a')],
  'Swamp Jazz': () => [paint(new THREE.TorusGeometry(2.6, 0.8, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, 4.6, 0), '#ffc81f'), drum(0.8, 0.5, 8, -2.6, 8.4, 0, '#ffc81f', 8), paint(new THREE.CylinderGeometry(2.6, 0.8, 4, 10).translate(2.6, 6.4, 0), '#ffc81f'), ball(5, 0, -1, 0, '#3f6b3a', 0.5)],
  'Motor Works': () => [box(12, 6, 8, 0, 3, 0, '#8d3b2c'), ...[-4, 0, 4].map((x) => drum(1, 1.3, 14, x, 7, -2, '#b9b2a6', 8)), paint(new THREE.TorusGeometry(2.4, 0.9, 6, 12).translate(0, 5, 4.8), '#17181b')],
  Cheesesteak: () => [paint(new THREE.CapsuleGeometry(2.6, 9, 4, 8).rotateZ(Math.PI / 2).translate(0, 3, 0), '#d9a441'), box(11, 1, 5.6, 0, 4.6, 0, '#8a3f24'), box(10, 0.7, 6, 0, 5.4, 0, '#ffc81f')],
  'Old Harbour': () => [paint(new THREE.ConeGeometry(3, 11, 4).rotateX(Math.PI).translate(0, 5, 0).scale(1.8, 0.5, 1), '#6d4a2c'), drum(0.3, 0.3, 12, 0, 8, 0, '#5b3a24', 6), box(0.2, 7, 6, 0, 9, 0, '#fbf6e8'), drum(2, 2.6, 5, 7, 2.5, 4, '#c4262e', 8), drum(2.2, 2.2, 1, 7, 5.4, 4, '#ffffff', 8)],
  'The Big Crumb': () => [box(6, 1.4, 6, 0, 0.7, 0, '#cfc6b0'), drum(1.3, 2, 9, 0, 6, 0, '#5fa893', 8), ball(1.2, 0, 11.4, 0, '#5fa893'), paint(new THREE.CylinderGeometry(0.3, 0.4, 5, 5).rotateZ(-0.35).translate(1.8, 12, 0), '#5fa893'), ball(1.2, 2.8, 15, 0, '#e8b96a'), box(4, 26, 4, -7, 13, -5, '#5d6670'), cone(1.4, 8, -7, 26, -5, '#d9dee2'), box(4, 19, 4, 7, 9.5, -6, '#8fa3ad')],
  'Peach Street': () => [ball(4.6, 0, 5, 0, '#ff9d5c'), box(0.5, 2, 0.5, 0, 10, 0, '#5b3a24'), ball(1.6, 1.8, 10.6, 0, '#4f8a34', 0.35)],
  Retirement: () => [drum(0.5, 0.8, 9, -3, 4.5, 0, '#8a5c3a', 6), ...[0, 1.26, 2.5, 3.8, 5].map((a) => paint(new THREE.BoxGeometry(5, 0.3, 1.2).translate(2.4, 0, 0).rotateZ(-0.35).rotateY(a).translate(-3, 9, 0), '#4f8a34')), drum(0.2, 0.2, 5, 4, 2.5, 2, '#ffffff', 5), cone(3.4, 1.8, 4, 4.6, 2, '#ff6f91', 8), box(3, 0.6, 1.4, 4, 0.8, 4, '#57c7e8')],
  Gerrymander: () => [box(3, 4, 3, -5, 2, -3, '#6b4a8c'), box(9, 4, 2, 0, 2, -3, '#6b4a8c'), box(2, 4, 9, 4, 2, 1, '#6b4a8c'), box(6, 4, 2, 1, 2, 5, '#6b4a8c'), box(2, 9, 2, -2, 4.5, 5, '#8a63b0')],
  Saltwater: () => [drum(5.4, 5.8, 0.8, 0, 0.4, 0, '#ffffff', 12), ...[-3, 0, 3].map((x) => cone(0.8, x ? 9 : 13, x, 2, 0, '#e9ecee', 6)), box(8, 5, 4, 0, 2.5, 0, '#dfe6ea')],
  'Lost Wages': () => [paint(new THREE.ConeGeometry(5, 8, 4).rotateY(Math.PI / 4).translate(0, 4, 0), '#26292d'), box(5, 3, 0.6, 0, 11, 4, '#ff3f7f'), ball(0.8, -2.8, 13, 4, '#ffc81f'), ball(0.8, 2.8, 13, 4, '#ffc81f'), drum(0.3, 0.3, 11, 0, 5, 4, '#e9ecee', 5), drum(3, 3, 1, 6, 0.8, 3, '#c4262e', 12)],
  Cactus: () => [drum(1.5, 1.6, 12, 0, 6, 0, '#3f8a4a', 8), ball(1.5, 0, 12, 0, '#3f8a4a'), box(5, 1.5, 1.5, 0, 6, 0, '#3f8a4a'), drum(0.8, 0.8, 4, 2.6, 8, 0, '#3f8a4a', 7), drum(0.8, 0.8, 3, -2.6, 7.6, 0, '#3f8a4a', 7), ball(0.8, 0, 13.6, 0, '#ff6f91')],
  'Area Fifty-Something': () => [drum(6, 7, 0.8, 0, 0.4, 0, '#9aa0a5', 16), paint(new THREE.SphereGeometry(5, 14, 6).scale(1, 0.24, 1).translate(0, 7, 0), '#c5ced4'), ball(2, 0, 8, 0, '#7fe3a0', 0.8), drum(0.3, 2.6, 5.6, 0, 3, 0, '#c9ffd9', 10), box(14, 0.2, 3, 0, 0.9, 9, '#4b4f57')],
  Tinseltown: () => [ball(7, 0, -0.6, -3, '#8f8a4a', 0.8), box(13, 3.6, 0.6, 0, 7, -1, '#ffffff'), ...[-5, -2.5, 0, 2.5, 5].map((x) => box(1.1, 2.4, 0.8, x, 7, -0.9, '#26292d')), ...[0, 1, 2].map((k) => drum(0.2, 0.2, 5, k * 5 - 5, 2.6, -1, '#4b4f57', 5)), drum(2, 2, 1, 6, 3.6, 6, '#26292d', 10), drum(1.4, 1.4, 1, 6, 6.4, 6, '#26292d', 10)],
  'Fog Hills': () => [...[-5, 5].flatMap((x) => [-1, 1].map((z) => box(0.9, 13, 0.9, x, 6.5, z * 1.6, '#e2551d'))), ...[-5, 5].flatMap((x) => [5, 11].map((y) => box(0.8, 0.8, 4, x, y, 0, '#e2551d'))), box(20, 0.6, 3, 0, 3.4, 0, '#e2551d'), ...[-1, 1].map((z) => paint(new THREE.TorusGeometry(7, 0.18, 4, 14, 2.1).rotateZ(Math.PI + 0.52).translate(0, 13.6, z * 1.6), '#e2551d'))],
  Drizzle: () => [drum(0.7, 1.4, 16, 0, 8, 0, '#eef1f3', 8), drum(3.6, 1.6, 1.4, 0, 16.4, 0, '#eef1f3', 14), cone(2.4, 1.4, 0, 17, 0, '#d8891f', 14), drum(0.2, 0.2, 4, 0, 20, 0, '#eef1f3', 5), ball(3, 5, 12, 3, '#aeb9c2', 0.5), ball(2.4, 7.4, 11.6, 3, '#aeb9c2', 0.5)],
};

/** The capital: a dome, a lawn, and a gap where a house used to be. */
function capital(): Geo[] {
  const stone = '#fbf6e8';
  return [
    drum(11, 11.6, 0.8, 0, 0.4, 0, '#cfc6b0', 24), box(17, 5.4, 7, 0, 3.4, -2, stone), box(6, 7, 9, 0, 4, -2, stone), drum(3.4, 3.8, 4, 0, 9, -2, stone, 16), paint(new THREE.SphereGeometry(3.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 11, -2), '#ffffff'), drum(0.6, 0.8, 2, 0, 15, -2, stone, 8), cone(0.5, 1.6, 0, 16, -2, '#ffc81f'),
    ...[-6, -4, -2, 2, 4, 6].map((x) => drum(0.4, 0.45, 5, x, 3.2, 2.2, '#ffffff', 8)), box(1.2, 0.4, 7, 0, 0.9, 6, '#7fb7d0'), drum(0.15, 1, 11, 6, 5.5, 7, '#ffffff', 4),
  ];
}

const WALLS = ['#c9a27e', '#b5573f', '#8fa3ad', '#d9c7a4', '#7d8b96', '#a8705a', '#cfd4d6', '#ded3b8'];
const ROOFS = ['#8d3b2c', '#5b4a3f', '#4b5a66', '#7a5a3a'];

/** Little houses round the edge, taller towards the middle, and whatever the place is famous for. */
export function town(sights: Geo[], votes: number, dice: Rng): Geo[] {
  const out: Geo[] = [paint(new THREE.CylinderGeometry(12.4, 12.8, 0.35, 28).translate(0, 0.17, 0), '#b9b4a8'), ...sights];
  const most = Math.min(22, 9 + Math.floor(votes / 3));
  for (let k = 0; k < most; k++) {
    const a = k * 2.4 + dice.range(-0.15, 0.15);
    const r = 11 - (k % 3 === 0 && votes > 20 ? 2 : 0) + dice.range(-0.5, 0.3);
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const big = votes > 25 && k % 4 === 0;
    const w = big ? 2.6 : dice.range(1.8, 2.6);
    const h = big ? dice.range(6, 6 + votes * 0.13) : dice.range(1.6, 3.2);
    out.push(box(w, h, w, x, h / 2, z, WALLS[dice.int(WALLS.length)]));
    if (big) for (let y = 1.6; y < h - 0.6; y += 1.5) out.push(box(w + 0.1, 0.6, w + 0.1, x, y, z, '#3f5a6b'));
    else out.push(paint(new THREE.ConeGeometry(w * 0.86, 1.5, 4).rotateY(Math.PI / 4).translate(x, h + 0.75, z), ROOFS[dice.int(ROOFS.length)]));
  }
  return out;
}

export const LAND: Record<string, (r: number, dice: Rng) => Geo[]> = {
  mountain: (r, dice) => {
    const h = r * dice.range(1.5, 2);
    const g = [cone(r * 1.08, h, 0, -0.3, 0, '#857b6d', 7), cone(r * 0.42, h * 0.385, 0, h * 0.63 - 0.3, 0, '#ffffff', 7)];
    for (let k = 0; k < 3; k++) {
      const a = dice.range(0, 6.28);
      g.push(cone(r * 0.55, h * dice.range(0.4, 0.6), Math.cos(a) * r * 0.5, -0.3, Math.sin(a) * r * 0.5, k ? '#7a7063' : '#918778', 6));
    }
    return g.map((k) => k.rotateY(0.3));
  },
  mesa: (r, dice) => {
    const h = r * dice.range(0.7, 1.2);
    return [drum(r * 0.86, r * 1.05, h * 0.55, 0, h * 0.27, 0, '#b8562f', 9), drum(r * 0.74, r * 0.8, h * 0.18, 0, h * 0.63, 0, '#e0a26a', 9), drum(r * 0.66, r * 0.76, h * 0.4, 0, h * 0.9, 0, '#c4673a', 9)];
  },
  lake: (r) => {
    const s = new THREE.Shape(Array.from({ length: 22 }, (_, k) => new THREE.Vector2(Math.cos(k * 0.2856) * r * (0.92 + 0.1 * Math.sin(k * 1.7)), Math.sin(k * 0.2856) * r * (0.92 + 0.1 * Math.cos(k * 1.3)))));
    return [paint(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).scale(1.08, 1, 1.08).translate(0, 0.1, 0), '#d8c793'), paint(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, 0.16, 0), '#4a9cc4'), paint(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).scale(0.7, 1, 0.7).translate(0, 0.22, 0), '#3f88b3')];
  },
  wood: (r, dice) => Array.from({ length: Math.round(r * 1.7) }, (_, k) => {
    const a = k * 2.4;
    const d = Math.sqrt((k + 0.3) / (r * 1.7)) * r * 0.95;
    const s = dice.range(0.8, 1.3);
    return cone(1.5 * s, 4.4 * s, Math.cos(a) * d, 0, Math.sin(a) * d, ['#3f7a3a', '#4f8a34', '#356b3c'][dice.int(3)], 6);
  }),
};

/** Everything on the map that never changes. */
export function buildCountry(world: World): THREE.Group {
  const g = new THREE.Group();
  const dice = new Rng(world.seed ^ 0xa11);
  const country = world.country!;
  const mat = solid();
  const parts: Geo[] = [];
  const at = (list: Geo[], x: number, z: number) => parts.push(...list.map((k) => k.translate(x, 0, z)));
  for (const a of country.list) at(town(SIGHTS[a.name](), a.votes, dice), a.x, a.y);
  at(capital(), COUNTRY.capital.x, COUNTRY.capital.y);
  for (const r of world.rocks) if (r.thing && LAND[r.thing]) at(LAND[r.thing](r.r, dice), r.x, r.y);
  const m = new THREE.Mesh(mergeGeometries(parts)!, mat);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  // The rest of the sea.
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200).rotateX(-Math.PI / 2), misty(new THREE.MeshLambertMaterial({ color: '#2f7da6' })));
  sea.position.y = -3.4;
  g.add(sea);
  // Small boats, going nowhere.
  const boat = mergeGeometries([box(5, 1.2, 2, 0, 0.5, 0, '#ffffff'), box(0.2, 5, 0.2, 0, 3.4, 0, '#5b3a24'), paint(new THREE.ConeGeometry(2, 4.4, 3).scale(1, 1, 0.12).translate(0.2, 3.8, 0), '#f4efe4')])!;
  const boats = new THREE.InstancedMesh(boat, mat, 16);
  const d = new THREE.Object3D();
  for (let k = 0; k < 16; k++) {
    const side = k % 4;
    d.position.set(side < 2 ? (side ? 1 : -1) * dice.range(P.east + 34, P.east + 90) : dice.range(-280, 280), -3.2, side < 2 ? dice.range(-180, 180) : (side === 2 ? -1 : 1) * dice.range(P.south + 34, P.south + 90));
    d.rotation.y = dice.range(0, 6.28);
    d.updateMatrix();
    boats.setMatrixAt(k, d.matrix);
  }
  boats.frustumCulled = false;
  g.add(boats);
  return g;
}

/** What changes: whose roads and cities they are, where we are going next, and the big stamp. */
export class Atlas {
  readonly group = new THREE.Group();
  private readonly rings: THREE.InstancedMesh;
  private readonly flags: THREE.InstancedMesh;
  private readonly roads: THREE.InstancedMesh;
  private readonly dashes: THREE.InstancedMesh;
  private readonly arrow: THREE.Mesh;
  private readonly stamp: THREE.Mesh;
  private readonly cable: THREE.Mesh;
  private shown = '';

  constructor() {
    const flat = () => misty(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));
    this.rings = new THREE.InstancedMesh(new THREE.RingGeometry(12.7, 14.6, 40).rotateX(-Math.PI / 2), flat(), 25);
    this.flags = new THREE.InstancedMesh(mergeGeometries([drum(0.25, 0.3, 17, 0, 8.5, 0, '#e9ecee', 6), box(8, 1.7, 0.2, 4.1, 15.6, 0, '#1b3876'), box(8, 1.7, 0.2, 4.1, 13.9, 0, '#ffffff'), box(8, 1.7, 0.2, 4.1, 12.2, 0, '#c4262e')])!, solid(), 25);
    this.roads = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 3.6).rotateX(-Math.PI / 2), flat(), 60);
    this.dashes = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4, 0.4).rotateX(-Math.PI / 2), misty(new THREE.MeshLambertMaterial({ color: '#ffe9a8' })), 1300);
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(3, 6, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#e0322b' }));
    const word = document.createElement('canvas');
    [word.width, word.height] = [256, 96];
    const x = word.getContext('2d')!;
    x.fillStyle = '#c4262e';
    x.fillRect(0, 0, 256, 96);
    x.fillStyle = '#fff';
    x.font = '900 84px "Big Shoulders Display", "Arial Narrow", Arial, sans-serif';
    x.textAlign = 'center';
    x.fillText('VETO', 128, 78, 240);
    const face = new THREE.CanvasTexture(word);
    face.colorSpace = THREE.SRGBColorSpace;
    const side = new THREE.MeshLambertMaterial({ map: face });
    const red = new THREE.MeshLambertMaterial({ color: '#8d1a20' });
    this.stamp = new THREE.Mesh(new THREE.BoxGeometry(20, 7, 13).translate(0, 3.5, 0), [side, side, red, red, side, side]);
    this.stamp.add(new THREE.Mesh(mergeGeometries([drum(1.5, 2.6, 9, 0, 11, 0, '#6d4a2c', 10), ball(3.2, 0, 17, 0, '#6d4a2c')])!, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
    this.cable = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1, 5).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#17181b' }));
    for (const m of [this.rings, this.flags, this.roads, this.dashes]) m.frustumCulled = false;
    this.group.add(this.rings, this.flags, this.roads, this.dashes, this.arrow, this.stamp, this.cable);
  }

  update(world: World, alpha: number, time: number): void {
    const { country } = world;
    this.group.visible = !!country;
    if (!country) {
      this.shown = '';
      return;
    }
    const key = country.list.map((a) => (a.threat ? 't' : a.cut ? 'c' : a.state[1]) + (a === country.target ? '!' : '')).join('');
    if (key !== this.shown) {
      this.shown = key;
      this.redraw(world);
    }
    const a = country.target;
    this.arrow.visible = !!a && world.isKnown(a.dx, a.dy);
    if (a) {
      this.arrow.position.set(a.x, 27 + Math.sin(time * 3) * 1.5, a.y);
      this.arrow.rotation.y = time;
    }
    winch(world, 'president', this.stamp, this.cable, alpha, 22, 44, 20);
  }

  private redraw(world: World): void {
    const country = world.country!;
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    let n = 0;
    country.list.forEach((a, k) => {
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(1);
      d.position.set(a.x, 0.2, a.y);
      d.updateMatrix();
      this.rings.setMatrixAt(k, d.matrix);
      this.rings.setColorAt(k, c.set(a.threat ? '#e0322b' : a.cut ? '#8b9197' : a.state === 'ours' ? '#2456b8' : a.state === 'open' ? '#ffc81f' : a === country.target ? '#ffffff' : '#cfc6b0'));
      if (a.state !== 'ours') return;
      d.position.set(a.x - 9, 0, a.y + 9);
      d.updateMatrix();
      this.flags.setMatrixAt(n++, d.matrix);
    });
    this.flags.count = n;
    let dash = 0;
    const live = (k: number) => k < 0 || (country.list[k]?.state === 'ours' && !country.list[k].cut);
    country.roads.forEach(([p, q], k) => {
      const a = country.nodes[p] ?? { x: 0, y: 0 };
      const b = country.nodes[q];
      const far = Math.hypot(b.x - a.x, b.y - a.y);
      const turn = -Math.atan2(b.y - a.y, b.x - a.x);
      const from = p < 0 ? 12 : 14;
      const long = far - from - 14;
      const spot = (s: number, y: number) => d.position.set(a.x + ((b.x - a.x) * s) / far, y, a.y + ((b.y - a.y) * s) / far);
      d.rotation.set(0, turn, 0);
      d.scale.set(long, 1, 1);
      spot(from + long / 2, 0.09);
      d.updateMatrix();
      this.roads.setMatrixAt(k, d.matrix);
      this.roads.setColorAt(k, c.set(live(p) && live(q) ? '#2456b8' : '#4b4f57'));
      d.scale.setScalar(1);
      for (let s = from + 3; s < far - 15 && dash < 1300; s += 6) {
        spot(s, 0.13);
        d.updateMatrix();
        this.dashes.setMatrixAt(dash++, d.matrix);
      }
    });
    this.roads.count = country.roads.length;
    this.dashes.count = dash;
    for (const m of [this.rings, this.flags, this.roads, this.dashes]) m.instanceMatrix.needsUpdate = true;
    this.rings.instanceColor!.needsUpdate = this.roads.instanceColor!.needsUpdate = true;
  }
}
