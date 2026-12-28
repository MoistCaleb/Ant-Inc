import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HOIST, LIFTED, MOST, PARTS, TEST } from '../sim/campus';
import type { Address } from '../sim/city';
import { CAMPUS, CITY } from '../sim/config';
import { Rng } from '../sim/rng';
import type { World } from '../sim/world';
import { AntBatch, bodySize } from './ants';
import { box, drum, paint, winch } from './city';
import { ball, cone, solid } from './country';

type Geo = THREE.BufferGeometry;
/** Half the width of a department, and how high its walls are. */
const HALF = 19;
const WALL = 5.2;
const HUES = ['#c4262e', '#1f7a8c', '#d8891f', '#5b9440', '#6b4a8c', '#2f6fc4'];

/** Where the desks are, from the middle of a department. Everybody faces the door. */
const DESKS: [number, number][] = [-10, 0, 10].flatMap((z) => [-11, 0, 11].map((x): [number, number] => [x, z]));

function desk(x: number, z: number, dice: Rng, wood: string): Geo[] {
  const out = [
    box(6.4, 0.35, 3.2, x, 2.4, z, wood), box(0.3, 2.3, 3, x - 3, 1.15, z, '#cfc8ba'), box(0.3, 2.3, 3, x + 3, 1.15, z, '#cfc8ba'),
    // A screen that faces whoever is behind it, a keyboard, and something personal.
    box(2.4, 1.6, 0.22, x, 3.8, z + 0.7, '#26292d'), box(2.1, 1.3, 0.06, x, 3.8, z + 0.56, dice.next() < 0.5 ? '#9fd8ff' : '#cfe9b8'), box(0.5, 0.5, 0.4, x, 2.8, z + 0.8, '#26292d'), box(1.9, 0.1, 0.6, x, 2.62, z - 0.6, '#e9e6de'),
  ];
  const thing = dice.next();
  if (thing < 0.35) out.push(drum(0.28, 0.22, 0.6, x + 2.3, 2.9, z, '#ffffff', 8));
  else if (thing < 0.6) out.push(...[0, 1, 2, 3].slice(0, 2 + dice.int(3)).map((k) => box(1.2, 0.22, 0.9, x - 2.2, 2.7 + k * 0.23, z + dice.range(-0.1, 0.1), k % 2 ? '#ffffff' : '#f0e6c8')));
  else if (thing < 0.8) out.push(drum(0.4, 0.3, 0.6, x + 2.3, 2.9, z + 0.4, '#b5573f', 7), ball(0.6, x + 2.3, 3.6, z + 0.4, '#4f8a34'));
  return out;
}

/** What makes a few departments worth more than a room full of desks. They stand where the middle desk would. */
const SPECIAL: Partial<Record<string, () => Geo[]>> = {
  'The Print Room': () => [box(9, 6, 6, 0, 3, 0, '#d9dde0'), box(9.2, 1, 6.2, 0, 6.4, 0, '#4b4f57'), box(5, 0.3, 3.4, 6.6, 3.6, 0, '#b9c0c5'), box(4.4, 0.8, 3, 6.6, 4.1, 0, '#ffffff'), box(2.4, 0.3, 1.6, -2, 7, 1.6, '#57c7e8'), box(0.8, 0.4, 0.8, 1.5, 7.1, 1.8, '#c4262e')],
  Legal: () => [drum(2.6, 3.4, 1, 0, 0.5, 0, '#8a5c3a'), drum(0.4, 0.5, 11, 0, 6, 0, '#ffc81f', 8), box(13, 0.5, 0.5, 0, 11, 0, '#ffc81f'), ...[-1, 1].flatMap((s) => [box(0.1, 3.6, 0.1, s * 6, 9.2, 0, '#8a6a1a'), drum(2.4, 1.2, 0.7, s * 6, 7.2, 0, '#ffc81f', 12)]), box(1.8, 1.2, 1.4, -6, 8.2, 0, '#ffffff')],
  'IT Support': () => [-5, -1.6, 1.8, 5.2].flatMap((x) => [box(2.8, 8.4, 4, x, 4.2, 0, '#1d2126'), ...[1.6, 3, 4.4, 5.8, 7.2].flatMap((y, k) => [box(2.4, 0.9, 0.1, x, y, 2.05, '#30363d'), box(0.3, 0.3, 0.12, x - 0.8, y, 2.1, k % 2 ? '#7dffb0' : '#ffc81f')])]),
  Accounts: () => [box(8, 8, 7, 0, 4, 0, '#8b9197'), paint(new THREE.CylinderGeometry(2.8, 2.8, 0.7, 20).rotateX(Math.PI / 2).translate(0, 4.2, 3.7), '#c9d0d5'), paint(new THREE.TorusGeometry(1.4, 0.25, 6, 16).translate(0, 4.2, 4.2), '#ffc81f'), ...[0, 1, 2, 3, 4].map((k) => ball(0.9, -5.6 + (k % 2) * 1.2, 0.7 + Math.floor(k / 2) * 0.9, 3 - (k % 3), '#fff6e0'))],
  Research: () => [drum(2.2, 3.4, 5, -3, 2.5, 0, '#9fd8ff', 12), drum(0.9, 0.9, 3, -3, 6.4, 0, '#cfe9f5', 10), drum(1.6, 2.4, 3.4, 3.4, 1.7, 1, '#7dcf7a', 12), drum(0.7, 0.7, 2, 3.4, 4.3, 1, '#d5f0d0', 10), box(3, 5, 0.3, 4, 6, -3, '#ffffff'), box(2.2, 0.2, 0.1, 4, 7, -2.8, '#c4262e'), box(1.6, 0.2, 0.1, 3.7, 6.2, -2.8, '#1f4e8c')],
  'Human Resources': () => [box(9, 1.6, 4, 0, 1, 0, '#d987a8'), box(9, 3.4, 1.2, 0, 2.6, -2, '#d987a8'), ...[-4.4, 4.4].map((x) => box(1.2, 2.6, 4, x, 1.8, 0, '#c4708f')), box(2, 1.4, 1.4, 5.8, 3, 1.6, '#ffffff')],
  'The Canteen': () => [box(5, 9, 4, -3.4, 4.5, 0, '#c4262e'), box(3.4, 6, 0.2, -3.8, 5.2, 2.1, '#28353f'), ...[3.4, 4.8, 6.2].flatMap((y) => [-4.8, -3.8, -2.8].map((x, k) => box(0.7, 0.8, 0.2, x, y, 2.25, HUES[(k + Math.floor(y)) % 6]))), drum(2, 2, 0.4, 4, 3, 0, '#ffffff'), drum(0.4, 0.4, 3, 4, 1.5, 0, '#8b9197')],
  'The Moon Desk': () => [ball(4.6, 0, 6.4, 0, '#d9d6cc'), ball(1.1, 2.6, 8.4, 2.6, '#b9b5a8'), ball(0.8, -1.6, 5.2, 4, '#b9b5a8'), drum(1, 2.4, 1.8, 0, 0.9, 0, '#26292d')],
  Parking: () => [box(7, 1.6, 3.4, 0, 1.5, 0, '#ffc81f'), box(3.6, 1.4, 3, -0.4, 3, 0, '#ffc81f'), box(3.7, 0.9, 3.1, -0.4, 3, 0, '#28353f'), ...[-2.2, 2.2].flatMap((x) => [-1.6, 1.6].map((z) => paint(new THREE.CylinderGeometry(0.8, 0.8, 0.5, 10).rotateX(Math.PI / 2).translate(x, 0.8, z), '#17181b')))],
};

/** A department: desks, plants, filing cabinets, and one thing it is known for. */
function office(a: Address, dice: Rng): Geo[] {
  const out: Geo[] = [];
  const hue = HUES[a.id % HUES.length];
  const special = SPECIAL[a.name];
  const wood = ['#c99a62', '#d9cfbd', '#a8744a'][a.id % 3];
  out.push(box(HALF * 2 - 1, 0.12, HALF * 2 - 1, 0, 0.1, 0, ['#8fa3ad', '#b9a98f', '#9aa88a', '#a89ab0'][a.id % 4]));
  DESKS.forEach(([x, z], k) => {
    if (k !== 4 || !special) out.push(...desk(x, z, dice, wood));
  });
  if (special) out.push(...special());
  // Cabinets along the back, and a plant nobody waters.
  for (let k = 0; k < 4; k++) out.push(box(2, 4, 1.8, -15.6 + k * 2.2, 2, -HALF + 1.6, '#8b9197'), ...[0.8, 2, 3.2].map((y) => box(1.5, 0.9, 0.1, -15.6 + k * 2.2, y, -HALF + 2.55, '#aab0b4')));
  out.push(drum(1.1, 0.8, 1.6, 15.6, 0.8, -15.6, '#e9e2d4', 9), ...[0, 1, 2, 3, 4].map((k) => paint(new THREE.ConeGeometry(0.6, 4.4, 4).translate(0, 2.2, 0).rotateZ(0.55).rotateY(k * 1.26).translate(15.6, 1.6, -15.6), k % 2 ? '#4f8a34' : '#6aa03f')));
  // Posts by the door, in the department's own colour.
  for (const s of [-1, 1]) out.push(box(1.1, WALL + 4.4, 1.1, s * 9, (WALL + 4.4) / 2, HALF, hue));
  return out;
}

/** Partitions on all four sides, with a way in at the front. White, to be tinted. */
function partitions(): Geo {
  const out: Geo[] = [box(HALF * 2, WALL, 0.8, 0, WALL / 2, -HALF, '#ffffff')];
  for (const s of [-1, 1]) out.push(box(0.8, WALL, HALF * 2, s * HALF, WALL / 2, 0, '#ffffff'), box(HALF - 9.5, WALL, 0.8, s * (HALF + 9.5) * 0.5, WALL / 2, HALF, '#ffffff'));
  return mergeGeometries(out)!;
}

/** Everybody's name over their door, painted on one sheet. */
function boards(list: Address[]): THREE.Mesh {
  const c = document.createElement('canvas');
  [c.width, c.height] = [1024, 1792];
  const g = c.getContext('2d')!;
  const geos: Geo[] = [];
  list.forEach((a, k) => {
    const [i, j] = [k % 2, Math.floor(k / 2)];
    const [x, y, w, h] = [i * 512, j * 128, 512, 128];
    g.fillStyle = HUES[a.id % HUES.length];
    g.fillRect(x, y, w, h);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = 82;
    const font = () => (g.font = `800 ${size}px "Big Shoulders", "Arial Narrow", Arial, sans-serif`);
    font();
    while (g.measureText(a.name).width > w - 40 && size > 30) {
      size -= 4;
      font();
    }
    g.fillText(a.name, x + w / 2, y + h / 2 + 4);
    const p = new THREE.PlaneGeometry(18.4, 4.4).translate(a.x, WALL + 2.2, a.y + HALF + 0.7);
    const uv = p.getAttribute('uv');
    for (let n = 0; n < uv.count; n++) uv.setXY(n, (x + uv.getX(n) * w) / c.width, 1 - (y + (1 - uv.getY(n)) * h) / c.height);
    geos.push(p);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return new THREE.Mesh(mergeGeometries(geos)!, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
}

/** Where the next part is built, beside the pad, and how high the crane runs. */
const BENCH = { x: 31, y: 9, rail: 88 };

/** The whole floor, and a good deal more of it beyond. */
export function buildCampus(world: World): THREE.Group {
  const g = new THREE.Group();
  const dice = new Rng(world.seed ^ 0x0ff1ce);
  const mat = solid();
  const at = (parts: Geo[], x: number, z: number) => {
    const m = new THREE.Mesh(mergeGeometries(parts)!, mat);
    m.position.set(x, 0, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  const { list } = world.campus!;
  for (const a of list) at(office(a, dice), a.x, a.y);
  g.add(boards(list));

  // Water coolers and plants at the corners, where people pretend to be on their way somewhere.
  const extras: Geo[] = [];
  for (const y of CITY.rows) for (const x of CITY.columns) {
    if (y === CITY.hall.y && !x) continue;
    if (dice.next() < 0.4) extras.push(drum(0.9, 0.9, 2.4, x + 25, 1.2, y + 25, '#ffffff', 10), drum(0.8, 0.8, 1.7, x + 25, 3.3, y + 25, '#6fc3e8', 10));
    else if (dice.next() < 0.6) extras.push(drum(1.3, 1, 1.8, x - 25, 0.9, y + 25, HUES[dice.int(6)], 9), ball(2, x - 25, 3.6, y + 25, '#4f8a34', 1.2));
  }
  at(extras, 0, 0);

  // The pad: a table for a rocket, a gantry beside it, and lights.
  const pad: Geo[] = [drum(17, 18.5, 2, 0, 1, 0, '#8b9197', 24), drum(9, 9, 0.3, 0, 2.1, 0, '#33383d', 20)];
  for (const [x, z] of [[-14, -4], [-20, -4], [-14, 4], [-20, 4]]) pad.push(box(0.8, 62, 0.8, x, 31, z, '#c4262e'));
  for (let k = 0; k < 10; k++) pad.push(box(7, 0.5, 9, -17, 3 + k * 6.4, 0, '#d9dee2'), paint(new THREE.BoxGeometry(0.4, 8.6, 0.4).rotateZ(k % 2 ? 0.75 : -0.75).translate(-17, 6 + k * 6, 4), '#c4262e'));
  // What the crane stands on, and the bench where the next part is put together. High enough to walk under.
  for (const [x, z] of [[-14, -4], [-20, -4], [-14, 4], [-20, 4]]) pad.push(box(0.8, 24, 0.8, x, 74, z, '#c4262e'));
  for (const y of [66, 76, 85.6]) pad.push(box(7, 0.8, 9, -17, y, 0, '#c4262e'));
  pad.push(box(19, 1, 17, BENCH.x, BENCH.y - 0.5, 0, '#d9b04c'), box(19.4, 0.5, 17.4, BENCH.x, BENCH.y - 1.2, 0, '#33383d'));
  for (const [x, z] of [[-8, -7], [8, -7], [-8, 7], [8, 7]]) pad.push(box(1, BENCH.y, 1, BENCH.x + x, BENCH.y / 2, z, '#33383d'));
  for (const y of [18, 36, 52]) pad.push(box(8, 0.8, 1.6, -10, y, 0, '#ffc81f'));
  for (const [x, z] of [[-24, 24], [24, 24], [24, -24], [-24, -24]]) pad.push(drum(0.35, 0.6, 14, x, 7, z, '#33383d', 6), box(3.4, 2, 1, x, 14.6, z, '#fff6cf'));
  at(pad, CITY.hall.x, CITY.hall.y);

  // More of the same, as far as you can see.
  const far = new THREE.InstancedMesh(mergeGeometries([box(40, 5, 0.8, 0, 2.5, 20, '#cfc8ba'), box(40, 5, 0.8, 0, 2.5, -20, '#cfc8ba'), box(0.8, 5, 40, 20, 2.5, 0, '#cfc8ba'), box(0.8, 5, 40, -20, 2.5, 0, '#cfc8ba'), ...DESKS.map(([x, z]) => box(6.4, 2.6, 3.2, x, 1.3, z, '#c99a62'))])!, solid(), 420);
  const d = new THREE.Object3D();
  let n = 0;
  for (let i = -12; i <= 12; i++) for (let j = -13; j <= 5; j++) {
    const [x, z] = [i * 80, j * 80];
    if ((Math.abs(x) < 330 && z > -330 && z < 90) || n >= 420) continue;
    d.position.set(x, -1.2, z);
    d.updateMatrix();
    far.setMatrixAt(n++, d.matrix);
  }
  far.count = n;
  far.frustumCulled = false;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#c4beb0' }));
  floor.position.y = -1.3;
  g.add(far, floor);
  return g;
}

/** The rocket in five parts, bottom first. Each stands on the last. */
function rocket(): { geo: Geo; from: number; tall: number }[] {
  const [cream, blue, red, gold, dark] = ['#fbf6e8', '#1b3876', '#c4262e', '#ffc81f', '#33383d'];
  const round = (top: number, bottom: number, h: number, y: number, c: string) => drum(top, bottom, h, 0, y + h / 2, 0, c, 20);
  const fin = (k: number) => paint(new THREE.CylinderGeometry(5, 7, 0.9, 3).rotateX(Math.PI / 2).scale(0.9, 1.1, 1).translate(8, 6, 0).rotateY((k * Math.PI) / 2 + Math.PI / 4), red);
  const spec: [number, Geo[]][] = [
    [10, [...[0, 1, 2, 3].map((k) => cone(2.6, 4.6, Math.cos(k * 1.571) * 3, 0, Math.sin(k * 1.571) * 3, dark, 12)), round(6.2, 6.6, 6, 4, cream), round(6.7, 6.7, 1, 4, gold), ...[0, 1, 2, 3].map(fin)]],
    [17, [round(6, 6.2, 17, 0, cream), round(6.3, 6.3, 1.4, 2, red), round(6.25, 6.25, 5, 7, blue)]],
    [10, [round(6, 6, 10, 0, cream), round(6.2, 6.2, 1, 9, gold), ...[0, 1, 2, 3, 4, 5].map((k) => box(0.4, 7, 1.6, Math.cos(k * 1.047) * 6, 4.5, Math.sin(k * 1.047) * 6, red))]],
    // Glass all round, blinds half down.
    [9, [round(5.6, 6, 9, 0, cream), round(6, 6.15, 4.6, 2.2, '#57c7e8'), ...Array.from({ length: 12 }, (_, k) => box(0.5, 4.8, 0.5, Math.cos(k * 0.5236) * 6.05, 4.5, Math.sin(k * 0.5236) * 6.05, cream)), round(6.1, 6.2, 1.2, 5.8, '#f0e6c8')]],
    [14, [round(4, 5.6, 5, 0, cream), round(4.2, 4.2, 0.8, 4.8, gold), cone(4, 8, 0, 5.4, 0, red, 20), drum(0.15, 0.2, 3, 0, 14.4, 0, dark, 5), ...[-1, 1].map((s) => paint(new THREE.CylinderGeometry(0.12, 0.2, 4, 5).rotateX(s * 0.7).translate(0, 13.6, s * 1.6), dark))]],
  ];
  let from = 2.2;
  return spec.map(([tall, parts]) => {
    const p = { geo: mergeGeometries(parts)!, from, tall };
    from += tall;
    return p;
  });
}

/** What changes from minute to minute: whose department it is, who is at the desks, the meetings, and the rocket. */
export class Floor {
  readonly group = new THREE.Group();
  private readonly walls = new THREE.InstancedMesh(partitions(), solid(), 26);
  private readonly staff = new AntBatch(26 * DESKS.length, false, undefined, true);
  private readonly people: THREE.InstancedMesh;
  private readonly tables: THREE.InstancedMesh;
  private readonly arrow = new THREE.Mesh(new THREE.ConeGeometry(3.4, 7, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#e0322b' }));
  private readonly ship = new THREE.Group();
  private readonly parts = rocket();
  private readonly flame: THREE.Mesh;
  /** What comes out sideways when it has nowhere to go. */
  private readonly blast: THREE.Mesh;
  private readonly jib = new THREE.Group();
  private readonly trolley: THREE.Mesh;
  private readonly rope: THREE.Mesh;
  private readonly sparks: THREE.InstancedMesh;
  private readonly smoke: THREE.InstancedMesh;
  private readonly cabinet: THREE.Mesh;
  private readonly cable: THREE.Mesh;
  private shown = '';

  constructor() {
    this.people = new THREE.InstancedMesh(mergeGeometries([drum(0.75, 0.65, 2, 0, 2.6, 0, '#ffffff', 7), ball(0.62, 0, 4.2, 0, '#e0a880'), ball(0.66, 0, 4.55, -0.12, '#4a2f1e', 0.6)])!, solid(), 26 * DESKS.length);
    const table = [
      drum(CAMPUS.table - 1, CAMPUS.table - 1, 0.4, 0, 2.3, 0, '#8a5c3a', 22), drum(0.6, 1.8, 2.2, 0, 1.1, 0, '#33383d', 10), ...[0, 1, 2, 3, 4, 5].map((k) => box(0.9, 0.08, 1.2, Math.cos(k * 1.05) * 3.2, 2.55, Math.sin(k * 1.05) * 3.2, '#ffffff')), drum(0.5, 0.35, 0.7, 0.4, 2.85, 0.3, '#ffffff', 8),
      // The chart goes up. It always goes up.
      box(0.2, 7, 0.2, -1.6, 3.5, -4.4, '#33383d'), box(0.2, 7, 0.2, 1.6, 3.5, -4.4, '#33383d'), box(4.8, 3.4, 0.2, 0, 5.4, -4.3, '#ffffff'), ...[0, 1, 2, 3].map((k) => box(0.7, 0.6 + k * 0.6, 0.1, -1.6 + k * 1.05, 4.2 + k * 0.3, -4.15, k === 3 ? '#c4262e' : '#2456b8')),
    ];
    this.tables = new THREE.InstancedMesh(mergeGeometries(table)!, solid(), MOST);
    for (const p of this.parts) {
      const m = new THREE.Mesh(p.geo, solid());
      m.castShadow = true;
      m.position.y = p.from;
      this.ship.add(m);
    }
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(4.6, 26, 12).rotateX(Math.PI).translate(0, -10, 0), new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: 0.9 }));
    this.smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#f4f1ea', flatShading: true }), 90);
    this.cabinet = new THREE.Mesh(mergeGeometries([box(6, 11, 6, 0, 5.5, 0, '#8b9197'), ...[2, 5.4, 8.8].flatMap((y) => [box(0.3, 2.8, 5, 3.1, y, 0, '#aab0b4'), box(0.4, 0.4, 1.6, 3.3, y + 0.5, 0, '#26292d')]), box(5, 1, 4, 0, 11.4, 0, '#ffffff')])!, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    this.cable = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1, 5).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#8a6a1a' }));
    for (const m of [this.walls, this.people, this.tables, this.smoke]) m.frustumCulled = false;
    this.ship.position.set(CITY.hall.x, 0, CITY.hall.y);
    this.ship.add(this.flame);
    this.blast = new THREE.Mesh(mergeGeometries(Array.from({ length: 10 }, (_, k) => cone(2.8, 17, 0, 0, 0, '#ffb52e', 7).rotateZ(-Math.PI / 2).translate(6, 4, 0).rotateY((k * Math.PI) / 5)))!, new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: 0.9 }));
    this.blast.position.set(CITY.hall.x, 0, CITY.hall.y);
    // The jib turns about the tower, so that it can get out of the way.
    this.jib.position.set(CITY.hall.x - 17, BENCH.rail, CITY.hall.y);
    const beam = new THREE.Mesh(mergeGeometries([...[-1.6, 1.6].map((z) => box(66, 0.9, 0.7, 23, 0, z, '#ffc81f')), ...Array.from({ length: 11 }, (_, k) => box(0.5, 0.5, 3.4, -8 + k * 6, 0, 0, '#e0a81f')), box(7, 5, 5, -11, -0.5, 0, '#8b9197'), box(4, 4, 4, 0, -2.4, 3.6, '#57c7e8')])!, solid());
    beam.castShadow = true;
    this.trolley = new THREE.Mesh(mergeGeometries([box(3.4, 1.4, 4.6, 0, -0.9, 0, '#33383d')])!, solid());
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1, 5).translate(0, -0.5, 0), new THREE.MeshLambertMaterial({ color: '#33383d' }));
    this.jib.add(beam, this.trolley, this.rope);
    this.sparks = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.55), new THREE.MeshBasicMaterial({ color: '#ffe27a' }), 14);
    this.sparks.frustumCulled = false;
    this.group.add(this.walls, this.staff.group, this.people, this.tables, this.arrow, this.ship, this.blast, this.jib, this.sparks, this.smoke, this.cabinet, this.cable);
  }

  update(world: World, alpha: number, time: number, near: boolean): void {
    const { campus } = world;
    this.group.visible = !!campus;
    if (!campus) {
      this.shown = '';
      return;
    }
    const d = new THREE.Object3D();
    const key = campus.list.map((a) => (a.threat ? 't' : a.state[1]) + (a === campus.target ? '!' : '') + (a.state === 'ours' ? '' : Math.ceil(campus.inside(a) * DESKS.length))).join('');
    if (key !== this.shown) {
      this.shown = key;
      const c = new THREE.Color();
      let n = 0;
      campus.list.forEach((a, k) => {
        d.position.set(a.x, 0, a.y);
        d.updateMatrix();
        this.walls.setMatrixAt(k, d.matrix);
        this.walls.setColorAt(k, c.set(a.threat ? '#e0322b' : a.state === 'ours' ? '#2456b8' : a.state === 'open' ? '#ff9a2f' : a === campus.target ? '#fff3c9' : '#b9b2a4'));
        if (a.state === 'ours') return;
        // The old staff, until we have carried them out.
        DESKS.slice(0, Math.ceil(campus.inside(a) * DESKS.length)).forEach(([x, z], j) => {
          d.position.set(a.x + x, 0, a.y + z - 2.6);
          d.updateMatrix();
          this.people.setMatrixAt(n, d.matrix);
          this.people.setColorAt(n++, c.set(['#9fb6c4', '#d8c9a8', '#c4a0a8', '#a8b89a', '#ffffff'][(a.id + j * 3) % 5]));
        });
      });
      this.people.count = n;
      this.walls.instanceMatrix.needsUpdate = this.people.instanceMatrix.needsUpdate = this.walls.instanceColor!.needsUpdate = true;
      if (this.people.instanceColor) this.people.instanceColor.needsUpdate = true;
    }
    // Ours, typing.
    const { t, s } = this.staff;
    let n = 0;
    for (const a of campus.list) {
      if (a.state !== 'ours') continue;
      const at = campus.busy(a);
      DESKS.forEach(([x, z], j) => {
        const o = n++ * 4;
        t.set([a.x + x, at ? 0.12 + Math.abs(Math.sin(time * 5 + j * 2 + a.id)) * 0.12 : 0.1, a.y + z - 2.8, Math.PI / 2], o);
        s.set([0, bodySize(world) * 0.95, 0, 0], o);
      });
    }
    this.staff.commit(n, near);

    this.tables.count = Math.min(MOST, campus.meetings.length);
    campus.meetings.slice(0, MOST).forEach((m, k) => {
      d.position.set(m.x, 0, m.y);
      d.updateMatrix();
      this.tables.setMatrixAt(k, d.matrix);
    });
    this.tables.instanceMatrix.needsUpdate = true;
    const a = campus.target;
    this.arrow.visible = !!a && world.isKnown(a.dx, a.dy);
    if (a) {
      this.arrow.position.set(a.x, 21 + Math.sin(time * 3) * 1.5, a.y);
      this.arrow.rotation.y = time;
    }
    this.fly(world, alpha, time);
    winch(world, 'chute', this.cabinet, this.cable, alpha, 9, 30, 12);
  }

  private fly(world: World, alpha: number, time: number): void {
    const campus = world.campus!;
    const now = world.time + (alpha - 1) / 30;
    const done = campus.rocket * PARTS.length;
    const built = Math.floor(done + 1e-9);
    // How far along the crane is: up off the bench, across, and down onto the rest of it.
    const [up1, across, down] = HOIST;
    const held = campus.hoisting ? Math.min(LIFTED, now - campus.raised!.at) : -1;
    const ease = (k: number) => THREE.MathUtils.smootherstep(k, 0, 1);
    const [lift, over, set] = [ease(held / up1), ease((held - up1) / across), ease((held - up1 - across) / down)];
    this.parts.forEach((p, k) => {
      const m = this.ship.children[k];
      const onHook = held >= 0 && k === campus.raised!.part;
      const share = k < built ? 1 : k === built && held < 0 ? done - k : 0;
      m.visible = share > 0.02;
      m.scale.y = Math.max(0.02, share);
      const high = Math.max(BENCH.y + 6, p.from + 9);
      if (onHook) m.position.set(BENCH.x * (1 - over), THREE.MathUtils.lerp(THREE.MathUtils.lerp(BENCH.y, high, lift), p.from, set), 0);
      else m.position.set(k < built ? 0 : BENCH.x, k < built ? p.from : BENCH.y, 0);
    });
    const hung = held >= 0 ? this.parts[campus.raised!.part] : undefined;
    const top = hung ? this.ship.children[campus.raised!.part].position.y + hung.tall : BENCH.rail - 16;
    this.trolley.position.x = this.rope.position.x = 17 + (hung ? BENCH.x * (1 - over) : BENCH.x);
    this.rope.scale.y = Math.max(1, BENCH.rail - 1.5 - top);
    // Out of the way of anything that is leaving.
    const clear = THREE.MathUtils.clamp(this.jib.userData.turn + (built >= PARTS.length && !hung ? 0.006 : -1), 0, 1) || 0;
    this.jib.userData.turn = clear;
    this.jib.rotation.y = ease(clear) * 1.9;
    // Somebody is welding.
    this.sparks.visible = campus.pace > 0 && !hung && built < PARTS.length;
    if (this.sparks.visible) {
      const s = new THREE.Object3D();
      const face = Math.floor(time * 0.7) * 2.4;
      for (let k = 0; k < 14; k++) {
        const t = (time * 1.8 + k / 14) % 1;
        const a = face + (((k * 7) % 5) - 2) * 0.16;
        s.position.set(CITY.hall.x + BENCH.x + Math.cos(a) * (6.4 + t * 4), BENCH.y + Math.max(0.4, this.parts[built].tall * (done - built)) + t * 3 - t * t * 8, CITY.hall.y + Math.sin(a) * (6.4 + t * 4));
        s.scale.setScalar((1 - t) * (Math.sin(time * 23) > -0.4 ? 1 : 0));
        s.updateMatrix();
        this.sparks.setMatrixAt(k, s.matrix);
      }
      this.sparks.instanceMatrix.needsUpdate = true;
    }
    // A test: all the noise, and it stays where it is.
    const burn = campus.lit === undefined ? -1 : now - campus.lit;
    const hot = burn >= 0 && burn < TEST.burn;
    this.blast.visible = hot;
    this.blast.scale.setScalar(Math.min(1, burn * 3, (TEST.burn - burn) * 1.5) * (0.9 + Math.sin(time * 47) * 0.14));
    this.blast.rotation.y = Math.floor(time * 20) * 0.31;
    const gone = campus.launched === undefined ? -1 : now - campus.launched;
    const lit = gone >= 0 && gone < 26;
    const up = Math.max(0, gone - 4);
    this.ship.visible = gone < 26;
    this.ship.position.y = up * up * 2.2;
    this.ship.position.x = CITY.hall.x + ((lit && up < 1) || hot ? Math.sin(time * 60) * 0.12 : 0);
    this.flame.visible = lit && gone > 1.5;
    this.flame.scale.set(1, 0.7 + Math.sin(time * 40) * 0.12 + Math.min(0.6, up * 0.1), 1);
    // The smoke hangs about after a test.
    const cloud = lit ? gone - 1 : burn >= 0 && burn < TEST.burn + 7 ? burn - 0.9 : -1;
    this.smoke.visible = cloud > 0;
    if (!this.smoke.visible) return;
    const d = new THREE.Object3D();
    for (let k = 0; k < 90; k++) {
      const age = cloud - (k % 30) * (lit ? 0.28 : 0.12);
      const a = k * 2.4;
      const r = Math.max(0, age) * (4 + (k % 5));
      d.position.set(CITY.hall.x + Math.cos(a) * (lit ? 4 + r : 17 + r), 2 + Math.max(0, age) * (0.6 + (k % 3) * 0.5), CITY.hall.y + Math.sin(a) * (lit ? 4 + r : 17 + r));
      d.scale.setScalar(age > 0 ? Math.min(7, 1.5 + age * 1.3) * Math.max(0, 1 - Math.max(0, lit ? gone - 16 : cloud - TEST.burn) / (lit ? 10 : 7)) : 0);
      d.updateMatrix();
      this.smoke.setMatrixAt(k, d.matrix);
    }
    this.smoke.instanceMatrix.needsUpdate = true;
  }
}
