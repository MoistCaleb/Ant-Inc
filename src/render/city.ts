import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BugKind } from '../sim/bugs';
import type { Address, Trade } from '../sim/city';
import { CITY, REGIONS } from '../sim/config';
import { Rng } from '../sim/rng';
import type { World } from '../sim/world';
import { AntBatch } from './ants';
import { misty } from './mist';

const P = REGIONS.city;
/** Half the width of a building, and how much is cut off its corners. */
const HALF = 18.5;
const CUT = 7;
const lambert = (color: string) => misty(new THREE.MeshLambertMaterial({ color, flatShading: true }));
/** What the camera is looking at. Towers in the way of it fade out. */
const focus = { value: new THREE.Vector3() };

/** Paints a shape. glass = 1 grows windows on its walls. */
export function paint(geo: THREE.BufferGeometry, color: string, glass = 0): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const c = new THREE.Color(color);
  const n = g.getAttribute('position').count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  g.setAttribute('aGlass', new THREE.Float32BufferAttribute(new Array<number>(n).fill(glass), 1));
  return g;
}
export const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, glass = 0) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, glass);
export const drum = (top: number, bottom: number, h: number, x: number, y: number, z: number, c: string, sides = 14) => paint(new THREE.CylinderGeometry(top, bottom, h, sides).translate(x, y, z), c);
/** A block with its corners cut off, standing on y. */
export function slab(half: number, cut: number, y: number, h: number, c: string, glass = 0): THREE.BufferGeometry {
  const k = half - cut;
  const s = new THREE.Shape([[half, -k], [half, k], [k, half], [-k, half], [-half, k], [-half, -k], [-k, -half], [k, -half]].map(([a, b]) => new THREE.Vector2(a, b)));
  return paint(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), c, glass);
}

const WALLS = ['#c9a27e', '#b5573f', '#8fa3ad', '#d9c7a4', '#7d8b96', '#a8705a', '#cfd4d6', '#6f7f8c'];
const AWNINGS = ['#c4262e', '#2f7f56', '#1f4e8c', '#d8891f'];

function tower(a: { id: number; trade: Trade; tall: number }, rng: Rng): THREE.BufferGeometry[] {
  const h = a.tall;
  const wall = a.trade === 'fire' ? '#b8322a' : a.trade === 'police' ? '#4a6488' : a.trade === 'tv' ? '#5d6670' : a.trade === 'exchange' ? '#ded3b8' : WALLS[a.id % WALLS.length];
  const out: THREE.BufferGeometry[] = [];
  // Tall ones step in on the way up.
  const steps = h > 42 && a.trade !== 'exchange' ? [[HALF, h * 0.55], [HALF - 4, h * 0.3], [HALF - 8, h * 0.15]] : [[HALF, h]];
  let y = 0;
  let half = HALF;
  for (const [w, tall] of steps) {
    half = w;
    out.push(slab(w, Math.max(3, CUT - (HALF - w) * 0.5), y, tall, wall, 1), slab(w + 0.6, Math.max(3, CUT - (HALF - w) * 0.5), y + tall, 1.1, '#efe6d2'));
    y += tall;
  }
  y += 1.1;
  const roof = (x: number, z: number, g: (x: number, z: number) => THREE.BufferGeometry[]) => out.push(...g(x, z));
  if (a.trade === 'shop') {
    const c = AWNINGS[a.id % 4];
    for (let k = 0; k < 7; k++) out.push(paint(new THREE.BoxGeometry(3.1, 0.35, 4.6).rotateX(0.42).translate((k - 3) * 3.1, 5.6, HALF + 1.7), k % 2 ? '#ffffff' : c));
    out.push(box(20, 3, 0.7, 0, 8.6, HALF + 0.3, c));
  } else if (a.trade === 'fire') {
    for (const x of [-7.2, 7.2]) out.push(box(11, 9.6, 0.8, x, 4.8, HALF + 0.2, '#f4efe4'), ...[2, 4.6, 7.2].map((k) => box(11, 0.4, 1, x, k, HALF + 0.3, '#b9b2a6')));
    out.push(box(7, 13, 7, 9, y + 6, -8, '#b8322a'), paint(new THREE.ConeGeometry(6, 5, 4).rotateY(Math.PI / 4).translate(9, y + 15, -8), '#4b4f57'), drum(1.7, 2.2, 1.6, 9, y + 11, -3.6, '#ffc81f'));
  } else if (a.trade === 'police') {
    out.push(box(22, 4, 0.8, 0, 11, HALF + 0.3, '#1b2f57'), box(9, 8, 0.8, 0, 4, HALF + 0.3, '#12161c'));
    for (const x of [-7, 7]) out.push(drum(0.35, 0.35, 5, x, 2.5, HALF + 3, '#33383d', 6), paint(new THREE.SphereGeometry(1.4, 8, 6).translate(x, 6, HALF + 3), '#4aa0ff'));
    out.push(box(5, 2.4, 2.4, -3.4, y + 1.6, 6, '#d0201c'), box(5, 2.4, 2.4, 3.4, y + 1.6, 6, '#2f6fff'));
  } else if (a.trade === 'tv') {
    for (let k = 0; k < 5; k++) out.push(drum(1.5 - k * 0.27, 1.8 - k * 0.27, 6, 0, y + 3 + k * 6, 0, k % 2 ? '#ffffff' : '#d0201c', 6));
    out.push(paint(new THREE.SphereGeometry(5.4, 12, 6, 0, Math.PI * 2, 0, 1.1).rotateX(2.1).translate(5, y + 6, 4), '#eef1f3'), box(17, 7, 1, 0, h * 0.42, HALF + 0.4, '#101216'), box(15.4, 5.4, 0.4, 0, h * 0.42, HALF + 1, '#57c7e8'), box(3, 4, 0.4, -4, h * 0.42, HALF + 1.2, '#ffc81f'));
  } else if (a.trade === 'exchange') {
    for (let k = 0; k < 6; k++) out.push(drum(1.35, 1.6, h * 0.62, (k - 2.5) * 5.4, h * 0.31, HALF + 2.6, '#fbf6e8', 10));
    out.push(box(32, 3, 6, 0, h * 0.62 + 1.5, HALF + 1.6, '#fbf6e8'));
    const gable = new THREE.Shape([new THREE.Vector2(-16.5, 0), new THREE.Vector2(16.5, 0), new THREE.Vector2(0, 7)]);
    out.push(paint(new THREE.ExtrudeGeometry(gable, { depth: 5, bevelEnabled: false }).translate(0, h * 0.62 + 3, HALF - 1), '#efe6cf'), box(34, 1, 9, 0, 0.5, HALF + 3, '#cfc6b0'));
  } else {
    out.push(box(11, 1, 6, 0, 6.6, HALF + 2, '#33383d'), box(8, 6, 0.6, 0, 3, HALF + 0.3, '#1a2630'));
  }
  if (a.trade !== 'tv' && a.trade !== 'fire') {
    if (rng.next() < 0.55)
      roof(half * 0.35, -half * 0.3, (x, z) => [drum(2.7, 2.7, 4.6, x, y + 4.4, z, '#8a5c3a', 10), paint(new THREE.ConeGeometry(3, 1.8, 10).translate(x, y + 7.6, z), '#5b3a24'), ...[-1, 1].flatMap((i) => [-1, 1].map((j) => box(0.4, 2.4, 0.4, x + i * 1.7, y + 1, z + j * 1.7, '#33383d')))]);
    for (let k = 0; k < 2; k++) out.push(box(4, 2, 3, rng.range(-0.55, 0.1) * half, y + 1, rng.range(-0.5, 0.5) * half, '#aab0b4'));
  }
  return out;
}

/** Columns, a dome, and a flag that is about to change. */
function hall(): THREE.BufferGeometry[] {
  const stone = '#efe9da';
  const out = [box(38, 1.2, 40, 0, 0.6, 1, '#cfc6b0'), slab(17.5, 5, 1.2, 19, stone, 1), slab(18.6, 5, 20.2, 1.6, '#fbf6e8'), drum(9.5, 10.5, 9, 0, 26, -2, stone, 18), paint(new THREE.SphereGeometry(9.8, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 30.4, -2), '#4f9a86'), drum(1.6, 2, 4, 0, 41, -2, '#fbf6e8', 8), paint(new THREE.ConeGeometry(1.7, 4, 8).translate(0, 45, -2), '#ffc81f')];
  for (let k = 0; k < 8; k++) out.push(drum(1.05, 1.25, 15, (k - 3.5) * 4, 8.7, HALF + 1.4, '#fbf6e8', 10));
  const gable = new THREE.Shape([new THREE.Vector2(-16.5, 0), new THREE.Vector2(16.5, 0), new THREE.Vector2(0, 6)]);
  out.push(box(32, 2, 5, 0, 17, HALF + 0.6, '#fbf6e8'), paint(new THREE.ExtrudeGeometry(gable, { depth: 4.6, bevelEnabled: false }).translate(0, 18, HALF - 1.6), '#efe6cf'));
  return out;
}

/** Walls with windows, some lit. Anything standing between the camera and what it looks at is thinned out. */
function facade(): THREE.Material {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uFocus = focus;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlass;\nvarying float vGlass;\nvarying vec3 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlass = aGlass;\nvFace = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlass;\nvarying vec3 vFace;\nuniform vec3 uFocus;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          vec3 to = uFocus - cameraPosition;
          float far = length(to);
          to /= far;
          vec3 at = vMist - cameraPosition;
          float along = dot(at, to);
          float off = length(at - to * along);
          if (along < far - 27.0 && vMist.y > 2.0) {
            float gone = 1.0 - smoothstep(20.0, 34.0, off * far / max(along, 1.0));
            float grain = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
            if (gone * 0.93 > grain) discard;
          }
          if (vGlass > 0.5 && abs(vFace.y) < 0.5) {
            float u = abs(vFace.x) > 0.8 ? vMist.z : abs(vFace.z) > 0.8 ? vMist.x : (vMist.x - vMist.z * sign(vFace.x * vFace.z)) * 0.707;
            vec2 cell = vec2(u / 3.7 + 0.5, (vMist.y - 1.6) / 4.6);
            vec2 f = fract(cell);
            float soft = clamp(fwidth(cell.x) * 1.5, 0.02, 0.5);
            float pane = smoothstep(0.17, 0.17 + soft, f.x) * smoothstep(0.17, 0.17 + soft, 1.0 - f.x) * smoothstep(0.2, 0.2 + soft, f.y) * smoothstep(0.16, 0.16 + soft, 1.0 - f.y);
            float luck = fract(sin(dot(floor(cell), vec2(12.99, 78.23)) + vFace.x * 3.0) * 43758.5);
            vec3 glass = mix(vec3(0.17, 0.27, 0.34), vec3(0.36, 0.52, 0.60), luck);
            if (luck > 0.8) glass = vec3(0.98, 0.80, 0.42);
            diffuseColor.rgb = mix(diffuseColor.rgb, glass, pane);
          }
        }`,
      );
  };
  return misty(mat, 'facade');
}

/** Blocks, a park, parked cars, and the rest of the City as far as you can see. */
export function buildCity(world: World): THREE.Group {
  const g = new THREE.Group();
  const rng = new Rng(world.seed ^ 0x5eed);
  const mat = facade();
  const stand = (parts: THREE.BufferGeometry[], x: number, z: number) => {
    const m = new THREE.Mesh(mergeGeometries(parts)!, mat);
    m.position.set(x, 0, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  for (const a of world.city!.list) stand(tower(a, rng), a.x, a.y);
  stand(hall(), CITY.hall.x, CITY.hall.y);

  const d = new THREE.Object3D();
  const many = (geo: THREE.BufferGeometry, m: THREE.Material, at: [number, number, number, number?, number?][], colors?: string[]) => {
    const mesh = new THREE.InstancedMesh(geo, m, at.length);
    at.forEach(([x, y, z, turn = 0, size = 1], k) => {
      d.position.set(x, y, z);
      d.rotation.set(0, turn, 0);
      d.scale.setScalar(size);
      d.updateMatrix();
      mesh.setMatrixAt(k, d.matrix);
      if (colors) mesh.setColorAt(k, new THREE.Color(colors[k % colors.length]));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    g.add(mesh);
  };
  // Street trees and lamps along every pavement, and a few old trees in the park.
  const trees: [number, number, number, number, number][] = [[-24, 0, -23, 0, 1.5], [24, 0, -24, 2, 1.7], [-25, 0, 22, 1, 1.4], [25, 0, 23, 3, 1.5]];
  const lamps: [number, number, number][] = [];
  const cars: [number, number, number, number][] = [];
  for (const y of CITY.rows)
    for (const x of CITY.columns) {
      if (x || y) for (const s of [-1, 1]) if (rng.next() < 0.6) trees.push([x + s * 26.5, 0, y + rng.range(-16, 16), rng.next() * 6, rng.range(0.7, 1)]);
      lamps.push([x - 27.5, 0, y + 27.5], [x + 27.5, 0, y - 27.5]);
      for (const s of [-1, 1]) if (rng.next() < 0.45) cars.push([x + rng.range(-18, 18), 0, y + s * 30.8, s > 0 ? 0 : Math.PI]);
      if (rng.next() < 0.4) cars.push([x + 30.8, 0, y + rng.range(-18, 18), Math.PI / 2]);
    }
  many(new THREE.CylinderGeometry(0.4, 0.6, 5, 6).translate(0, 2.5, 0), lambert('#6d4a2c'), trees);
  many(new THREE.IcosahedronGeometry(2.9, 1).translate(0, 6.6, 0), misty(new THREE.MeshLambertMaterial({ flatShading: true })), trees, ['#4f8a34', '#6aa03f', '#5b9440']);
  many(new THREE.CylinderGeometry(0.16, 0.24, 8, 6).translate(0, 4, 0), lambert('#33383d'), lamps);
  many(new THREE.IcosahedronGeometry(0.75, 1).translate(0, 8.3, 0), misty(new THREE.MeshLambertMaterial({ color: '#fff3c9', emissive: '#a88a3c', flatShading: true })), lamps);
  const shell = mergeGeometries([new THREE.BoxGeometry(6.4, 1.3, 2.9).translate(0, 1.2, 0), new THREE.BoxGeometry(3.4, 1.2, 2.6).translate(-0.3, 2.4, 0)])!;
  many(shell, misty(new THREE.MeshLambertMaterial({ flatShading: true })), cars, ['#ffc81f', '#ffc81f', '#c4262e', '#f0ead8', '#2f6fc4', '#4b4f57', '#ffc81f']);
  many(mergeGeometries([[-2, 1.3], [2, 1.3], [-2, -1.3], [2, -1.3]].map(([x, z]) => new THREE.CylinderGeometry(0.65, 0.65, 0.5, 10).rotateX(Math.PI / 2).translate(x, 0.65, z)))!, lambert('#17181b'), cars);

  // Past the last street there is only more of it.
  const edge: [number, number, number, number, number][] = [];
  const heights: number[] = [];
  for (let k = 0; k < 150; k++) {
    const a = rng.range(Math.PI * 0.98, Math.PI * 2.02);
    const r = rng.range(395, 860);
    edge.push([Math.cos(a) * r, 0, Math.sin(a) * r - 60, rng.int(3) * 0.4, 1]);
    heights.push(rng.range(25, 60) + (r < 640 ? rng.range(0, 110) : 0));
  }
  const far = new THREE.InstancedMesh(new THREE.BoxGeometry(38, 1, 38).translate(0, 0.5, 0), misty(new THREE.MeshLambertMaterial({ flatShading: true })), edge.length);
  edge.forEach(([x, , z, turn], k) => {
    d.position.set(x, -2, z);
    d.rotation.set(0, turn, 0);
    d.scale.set(1, heights[k], 1);
    d.updateMatrix();
    far.setMatrixAt(k, d.matrix);
    far.setColorAt(k, new THREE.Color(WALLS[k % WALLS.length]).lerp(new THREE.Color('#9fb6c4'), 0.35));
  });
  far.frustumCulled = false;
  g.add(far);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2600, 1500).rotateX(-Math.PI / 2), lambert('#6f7478'));
  floor.position.set(0, -2.6, -690);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2600, 1200).rotateX(-Math.PI / 2), lambert('#3f7fa3'));
  water.position.set(0, -2.4, P.south + 600);
  const quay = new THREE.Mesh(new THREE.BoxGeometry(660, 3.4, 3), lambert('#b9b2a6'));
  quay.position.set(0, -0.6, P.south + 9);
  g.add(floor, water, quay);
  return g;
}

/** A sign for the front of everything we own. */
function sign(): THREE.Texture {
  const c = document.createElement('canvas');
  [c.width, c.height] = [512, 128];
  const x = c.getContext('2d')!;
  x.fillStyle = '#1b3876';
  x.fillRect(0, 0, 512, 128);
  x.fillStyle = '#c4262e';
  x.fillRect(0, 104, 512, 24);
  x.fillStyle = '#fff';
  x.font = '900 78px "Big Shoulders", "Arial Narrow", Arial, sans-serif';
  x.textAlign = 'center';
  x.fillText('QUEEN & CO.', 256, 80, 480);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const CLIMBERS = 420;

/** What changes from minute to minute: signs, staff on the walls, the boot, and an arrow over the next address. */
export class Skyline {
  readonly group = new THREE.Group();
  private readonly signs: THREE.InstancedMesh;
  private readonly bands: THREE.InstancedMesh;
  private readonly flags: THREE.InstancedMesh;
  private readonly climbers = new AntBatch(CLIMBERS, false);
  private readonly arrow: THREE.Mesh;
  private readonly boot: THREE.Mesh;
  private readonly cable: THREE.Mesh;
  private shown = '';

  constructor() {
    const max = 27;
    this.signs = new THREE.InstancedMesh(new THREE.PlaneGeometry(24, 6), misty(new THREE.MeshLambertMaterial({ map: sign(), side: THREE.DoubleSide }), 'sign'), max);
    this.bands = new THREE.InstancedMesh(slab(HALF + 0.5, CUT, 0, 1.4, '#c4262e'), misty(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 'band'), max);
    this.flags = new THREE.InstancedMesh(mergeGeometries([drum(0.25, 0.25, 11, 0, 5.5, 0, '#e9ecee', 6), box(7, 1.4, 0.2, 3.6, 10, 0, '#1b3876'), box(7, 1.4, 0.2, 3.6, 8.6, 0, '#ffffff'), box(7, 1.4, 0.2, 3.6, 7.2, 0, '#c4262e')])!, misty(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 'band'), max);
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(4, 8, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#e0322b' }));
    const leather = mergeGeometries([box(17, 5, 9, 2.5, 3.4, 0, '#7a4a24'), paint(new THREE.SphereGeometry(4.5, 12, 8).scale(1.1, 0.95, 1).translate(10, 4.6, 0), '#8a5529'), drum(4.6, 4.9, 15, -3, 12, 0, '#7a4a24', 14), box(20, 1.8, 10, 3, 0.9, 0, '#17181b'), drum(5.1, 5.1, 2.4, -3, 19.4, 0, '#ffc81f', 14), ...[7, 10, 13].map((y) => box(1, 0.8, 7, 1.7, y, 0, '#f4efe4'))])!;
    this.boot = new THREE.Mesh(leather, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    this.cable = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1, 5).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#17181b' }));
    for (const m of [this.signs, this.bands, this.flags]) {
      m.frustumCulled = false;
      m.count = 0;
    }
    this.group.add(this.signs, this.bands, this.flags, this.climbers.group, this.arrow, this.boot, this.cable);
  }

  update(world: World, alpha: number, time: number, look: THREE.Vector3, near: boolean): void {
    const city = world.region === 'city' ? world.city : undefined;
    this.group.visible = !!city;
    if (!city) return;
    focus.value.copy(look);
    const ours = city.list.filter((a) => a.state === 'ours');
    const key = ours.map((a) => a.id).join();
    if (key !== this.shown) {
      this.shown = key;
      const d = new THREE.Object3D();
      ours.forEach((a, k) => {
        const put = (m: THREE.InstancedMesh, x: number, y: number, z: number) => {
          d.position.set(x, y, z);
          d.updateMatrix();
          m.setMatrixAt(k, d.matrix);
        };
        const y = a.trade === 'shop' ? 8.6 : Math.min(a.tall * 0.5, 26);
        put(this.signs, a.x, a.trade === 'exchange' ? a.tall * 0.62 + 1.5 : a.trade === 'tv' ? 20 : y, a.y + HALF + (a.trade === 'exchange' ? 5 : 1.3));
        put(this.bands, a.x, a.tall > 42 && a.trade !== 'exchange' ? a.tall * 0.55 - 2 : a.tall - 2, a.y);
        put(this.flags, a.x - 4, a.tall + 1, a.y + 4);
      });
      for (const m of [this.signs, this.bands, this.flags]) {
        m.count = ours.length;
        m.instanceMatrix.needsUpdate = true;
      }
    }
    const a = city.target;
    this.arrow.visible = !!a && world.isKnown(a.dx, a.dy);
    if (a) {
      this.arrow.position.set(a.x, a.tall + 16 + Math.sin(time * 3) * 2 + (a.trade === 'tv' ? 28 : 0), a.y);
      this.arrow.rotation.y = time;
    }
    this.climb(world, city.list, time, near);
    winch(world, 'mayor', this.boot, this.cable, alpha, 24, 58, 20);
  }

  /** Staff going up the walls of whatever is being worked on. */
  private climb(world: World, list: Address[], time: number, near: boolean): void {
    const { t, s } = this.climbers;
    const { size } = world.traits;
    let n = 0;
    for (const a of list) {
      const share = a.state === 'open' ? 1 : a.state === 'shut' ? 1 - a.doorLeft / a.door : 0;
      if (share < 0.03 || !world.isKnown(a.dx, a.dy)) continue;
      const crew = Math.min(CLIMBERS - n, Math.ceil(150 * share));
      // Stay on the first step of a stepped tower.
      const top = (a.tall > 42 && a.trade !== 'exchange' ? a.tall * 0.55 : a.tall) - 2;
      for (let k = 0; k < crew; k++, n++) {
        const side = k % 4;
        const out = (side * Math.PI) / 2;
        const along = ((((k * 0.618034) % 1) - 0.5) * 2 + Math.sin(time * 0.7 + k) * 0.05) * (HALF - CUT);
        const speed = 4 + (k % 5);
        const up = (k * 7.31 + time * speed) % top;
        const o = n * 4;
        t.set([a.x + Math.cos(out) * (HALF + 0.2) - Math.sin(out) * along, up, a.y + Math.sin(out) * (HALF + 0.2) + Math.cos(out) * along, out + Math.PI], o);
        s.set([(time * speed * 2.4 + k) % 6.283, size * 0.95, 0, Math.PI / 2], o);
      }
    }
    this.climbers.commit(n, near);
    this.climbers.group.visible = n > 0;
  }
}

/** Whatever the boss stamps with hangs from its crane, comes down where it last struck, and is winched back up. */
export function winch(world: World, id: BugKind, thing: THREE.Object3D, cable: THREE.Object3D, alpha: number, reach: number, high: number, tall: number): void {
  const b = world.bugs?.list.find((k) => k.type.id === id);
  thing.visible = cable.visible = !!b;
  if (!b || !world.city) return;
  const x = b.px + (b.x - b.px) * alpha;
  const z = b.py + (b.y - b.py) * alpha;
  const tip = new THREE.Vector3(x + Math.cos(b.h) * reach, high, z + Math.sin(b.h) * reach);
  const { boot } = world.city;
  const back = THREE.MathUtils.smoothstep(world.time + (alpha - 1) / 30 - boot.at, 0.35, 1.5);
  thing.position.set(THREE.MathUtils.lerp(boot.x, tip.x, back), 15 * back, THREE.MathUtils.lerp(boot.y, tip.z, back));
  thing.rotation.y = -b.h;
  const top = thing.position.clone().add(new THREE.Vector3(0, tall, 0));
  cable.position.copy(top);
  const d = tip.clone().sub(top);
  cable.scale.set(1, d.length(), 1);
  cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}
