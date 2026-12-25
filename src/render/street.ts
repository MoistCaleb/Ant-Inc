import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { REGIONS, STREET } from '../sim/config';
import { Rng } from '../sim/rng';
import type { Traffic } from '../sim/traffic';
import type { World } from '../sim/world';
import { misty } from './mist';

const P = REGIONS.street;
const lambert = (color: string) => misty(new THREE.MeshLambertMaterial({ color, flatShading: true }));

/** Houses, hedges, trees and street furniture. */
export function buildStreet(world: World): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, shadow = true, into: THREE.Object3D = g) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    into.add(m);
    return m;
  };
  const rng = new Rng(world.seed ^ 0x5eed);
  const bark = lambert('#7a5230');
  const greens = ['#4f8a34', '#6aa03f', '#5b9440', '#7fae4a'].map(lambert);
  const red = lambert('#c4262e');
  const blue = lambert('#1f4e8c');
  const grey = lambert('#8b9197');
  const dark = lambert('#33383d');
  for (const k of world.rocks) {
    const leaf = greens[rng.int(4)];
    if (k.thing === 'tree') {
      add(new THREE.CylinderGeometry(1.5, 2.3, 17, 8), bark, k.x, 8.5, k.y);
      for (const [x, y, z, r] of [[0, 23, 0, 9.5], [5, 18.5, 3, 6.5], [-5, 19.5, -2, 7], [1, 19, -5, 6]]) add(new THREE.IcosahedronGeometry(r, 1), leaf, k.x + x, y, k.y + z).rotation.y = rng.next() * 6;
    } else if (k.thing === 'bush') {
      for (let n = 0; n < 4; n++) {
        const a = n * 1.7 + k.x;
        const m = add(new THREE.IcosahedronGeometry(k.r * rng.range(0.5, 0.72), 1), leaf, k.x + Math.cos(a) * k.r * 0.4, k.r * 0.42, k.y + Math.sin(a) * k.r * 0.4);
        m.scale.y = 0.85;
      }
      if (rng.next() < 0.5) for (let n = 0; n < 7; n++) add(new THREE.IcosahedronGeometry(0.5, 0), rng.next() < 0.5 ? red : lambert('#ffd34d'), k.x + rng.range(-0.6, 0.6) * k.r, k.r * rng.range(0.7, 0.95), k.y + rng.range(-0.6, 0.6) * k.r, false);
    } else if (k.thing === 'postbox') {
      add(new THREE.BoxGeometry(0.8, 5, 0.8), bark, k.x, 2.5, k.y);
      add(new THREE.BoxGeometry(2.2, 1.7, 3.4), blue, k.x, 5.4, k.y);
      add(new THREE.CylinderGeometry(1.1, 1.1, 3.4, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), blue, k.x, 6.2, k.y);
      add(new THREE.BoxGeometry(0.2, 1.6, 0.5), red, k.x + 1.25, 6.6, k.y, false);
    } else if (k.thing === 'hydrant') {
      add(new THREE.CylinderGeometry(1, 1.25, 3.4, 10), red, k.x, 1.7, k.y);
      add(new THREE.SphereGeometry(1.1, 10, 6), red, k.x, 3.5, k.y);
      add(new THREE.CylinderGeometry(0.5, 0.5, 3.4, 8).rotateX(Math.PI / 2), red, k.x, 2.3, k.y);
    } else if (k.thing === 'bin') {
      add(new THREE.BoxGeometry(3.6, 5.4, 3.8), lambert('#3f7d4a'), k.x, 3, k.y);
      add(new THREE.BoxGeometry(4, 0.6, 4.4), lambert('#2f5f38'), k.x, 5.9, k.y);
    }
  }

  // The far side: four houses you can look at properly.
  const paints = [['#f3ead9', '#b4513c'], ['#cfe0e6', '#4d5a6b'], ['#f2d6a2', '#7a4a34'], ['#e2c9d4', '#5b4a63']];
  const glass = misty(new THREE.MeshLambertMaterial({ color: '#8fc4dd', emissive: '#28434f', flatShading: true }));
  const white = lambert('#ffffff');
  STREET.doors.forEach(([x, z], k) => {
    if (z > 0) return;
    const [wall, roof] = paints[k % 4].map(lambert);
    const o = new THREE.Group();
    o.position.set(x, 0, P.north - 2);
    g.add(o);
    add(new THREE.BoxGeometry(108, 46, 60), wall, 0, 23, -32, true, o);
    const gable = new THREE.Shape([new THREE.Vector2(-62, 0), new THREE.Vector2(62, 0), new THREE.Vector2(0, 38)]);
    add(new THREE.ExtrudeGeometry(gable, { depth: 72, bevelEnabled: false }), roof, 0, 45, -68, true, o);
    add(new THREE.BoxGeometry(11, 30, 11), roof, k % 2 ? 30 : -30, 72, -40, true, o);
    add(new THREE.BoxGeometry(13, 19, 1.5), white, 0, 9.5, -1.8, false, o);
    add(new THREE.BoxGeometry(10.5, 17.5, 2), lambert(['#c4262e', '#1f4e8c', '#2f7f56', '#d8a21f'][k % 4]), 0, 8.8, -1.6, false, o);
    add(new THREE.SphereGeometry(0.6, 8, 6), lambert('#ffc81f'), 3.7, 8.5, -0.2, false, o);
    add(new THREE.BoxGeometry(18, 1, 5), lambert('#b9b2a6'), 0, 0.4, 0.5, false, o);
    for (const [wx, wy] of [[-33, 12], [33, 12], [-33, 34], [0, 34], [33, 34]]) {
      add(new THREE.BoxGeometry(18, 13.5, 1.4), white, wx, wy, -1.8, false, o);
      for (const side of [-1, 1]) add(new THREE.BoxGeometry(7.2, 11, 1.8), glass, wx + side * 4, wy, -1.6, false, o);
    }
  });
  // The near side is sliced off at the ankles, or it would block the view.
  const cut = lambert('#fff8e8');
  const slice = (from: number, to: number, mat: THREE.Material, h = 6) => {
    add(new THREE.BoxGeometry(to - from, h, 12), mat, (from + to) / 2, h / 2, P.south + 8, false);
    add(new THREE.BoxGeometry(to - from, 0.4, 12), cut, (from + to) / 2, h + 0.2, P.south + 8, false);
  };
  for (const [x, z] of STREET.doors) {
    if (z < 0) continue;
    const wall = lambert(x < 0 ? '#d8e2c4' : '#e9cfa6');
    slice(x - 55, x - 7, wall);
    slice(x + 7, x + 55, wall);
    slice(x - 7, x + 7, lambert(x < 0 ? '#c4262e' : '#1f4e8c'), 5.4);
  }
  slice(-54, 54, lambert('#f3ead9'));
  const hedge = greens[0];
  for (const [a, b] of [[-300, -272], [-158, -56], [56, 158], [272, 300]]) for (let x = a + 5; x < b; x += 9) add(new THREE.IcosahedronGeometry(6, 1), hedge, x, 3, P.south + 7, false).scale.set(1.1, 0.95 + rng.next() * 0.2, 0.9);

  // The rest of the neighbourhood, a long way off.
  for (let k = 0; k < 26; k++) {
    const x = (k - 12.5) * 74 + rng.range(-20, 20);
    const z = P.north - 190 - rng.range(0, 260);
    const h = rng.range(30, 62);
    add(new THREE.BoxGeometry(56, h, 44), lambert(paints[k % 4][0]), x, h / 2, z, false);
    add(new THREE.ConeGeometry(44, 28, 4).rotateY(Math.PI / 4), lambert(paints[(k + 1) % 4][1]), x, h + 14, z, false);
  }
  add(new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), lambert('#6f9a3e'), 0, -2.6, -200, false);
  // The road and pavements run on past the edge of the map.
  for (const side of [-1, 1]) {
    add(new THREE.BoxGeometry(700, 0.5, 48), dark, side * 668, -0.4, STREET.middle, false);
    for (const z of STREET.walks) add(new THREE.BoxGeometry(700, 0.6, 24), grey, side * 668, -0.35, z, false);
  }
  return g;
}

const PAINT = ['#c4262e', '#2f6fc4', '#f0ead8', '#e0a81f', '#3c8a5a', '#4b4f57'].map((c) => new THREE.Color(c));

/** Whoever is late for work. */
export class Cars {
  readonly group = new THREE.Group();
  private readonly shell: THREE.InstancedMesh;
  private readonly rest: THREE.InstancedMesh;

  constructor() {
    const tint = (geo: THREE.BufferGeometry, c: string) => {
      const flat = geo.index ? geo.toNonIndexed() : geo;
      const k = new THREE.Color(c);
      flat.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: flat.getAttribute('position').count }, () => [k.r, k.g, k.b]).flat(), 3));
      return flat;
    };
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, c = '#ffffff') => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
    const roof = new THREE.BoxGeometry(13, 4.4, 9.6).translate(-1.5, 8.6, 0);
    const p = roof.getAttribute('position');
    // Raked windows.
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 8) p.setX(i, -1.5 + (p.getX(i) + 1.5) * 0.72);
    const body = mergeGeometries([box(26, 3.8, 11.6, 0, 4.4, 0), box(9.4, 0.5, 9.4, -1.5, 11, 0)])!;
    const wheel = (x: number, z: number) => tint(new THREE.CylinderGeometry(2.2, 2.2, 1.6, 14).rotateX(Math.PI / 2).translate(x, 2.2, z), '#17181b');
    const trim = mergeGeometries([
      tint(roof, '#28353f'), wheel(8, 5.4), wheel(8, -5.4), wheel(-8, 5.4), wheel(-8, -5.4), box(0.8, 1.2, 10.8, 13.2, 3.2, 0, '#b8bec3'), box(0.8, 1.2, 10.8, -13.2, 3.2, 0, '#b8bec3'),
      box(0.5, 1.3, 2.2, 13.1, 5, 4.2, '#fff6cf'), box(0.5, 1.3, 2.2, 13.1, 5, -4.2, '#fff6cf'), box(0.5, 1.2, 2.2, -13.1, 5, 4.2, '#d0201c'), box(0.5, 1.2, 2.2, -13.1, 5, -4.2, '#d0201c'), box(0.3, 1, 3.4, -13.3, 4.4, 0, '#ffd34d'),
    ])!;
    this.shell = new THREE.InstancedMesh(body, misty(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 'car'), 8);
    this.rest = new THREE.InstancedMesh(trim, misty(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 'car'), 8);
    this.shell.setColorAt(0, PAINT[0]);
    for (const m of [this.shell, this.rest]) {
      m.frustumCulled = false;
      m.count = 0;
      this.group.add(m);
    }
  }

  update(traffic: Traffic | undefined, alpha: number, time: number): void {
    const cars = traffic?.cars ?? [];
    const d = new THREE.Object3D();
    cars.forEach((c, n) => {
      // Held up, it shakes with rage.
      const rage = c.driver && c.held > 0 && c.speed < 4 ? Math.sin(time * 40) * 0.12 : 0;
      d.position.set(c.px + (c.x - c.px) * alpha, 0.05 + Math.abs(rage), c.y);
      d.rotation.set(0, c.dir > 0 ? 0 : Math.PI, rage * 0.1);
      d.updateMatrix();
      this.shell.setMatrixAt(n, d.matrix);
      this.rest.setMatrixAt(n, d.matrix);
      this.shell.setColorAt(n, PAINT[c.color % PAINT.length]);
    });
    for (const m of [this.shell, this.rest]) {
      m.count = cars.length;
      m.instanceMatrix.needsUpdate = true;
    }
    this.shell.instanceColor!.needsUpdate = true;
  }
}
