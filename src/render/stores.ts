import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Colony } from '../sim/colony';
import { SUPPLY } from '../sim/supply';
import type { RegionId } from '../sim/config';
import { part } from './ants';
import { heaps } from './heaps';
import { groundHeight } from './terrain';

const col = (c: string) => new THREE.Color(c);
const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col(c));

/** A pallet of whatever one place makes, stacked the way it travels. */
function pallet(at: RegionId): THREE.BufferGeometry {
  const { color } = SUPPLY[at];
  const wood = '#a5763d';
  const out = [-1.9, 0, 1.9].flatMap((z) => [box(5.4, 0.25, 1.1, 0, 0.65, z, '#c99a5b'), box(5, 0.5, 0.35, 0, 0.27, z, wood)]);
  const ball = (r: number, x: number, y: number, z: number, c = color, sy = 1) => out.push(part(new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1).translate(x, y, z), col(c)));
  const can = (r: number, h: number, x: number, y: number, z: number, c = color, top = r) => out.push(part(new THREE.CylinderGeometry(top, r, h, 10).translate(x, y + h / 2, z), col(c)));
  const four = [[-1.35, -1.2], [1.35, -1.2], [-1.35, 1.2], [1.35, 1.2]];
  if (at === 'yard') for (const [k, [x, z]] of [...four, [0, 0]].entries()) ball(1.35, x, k > 3 ? 3 : 1.6, z, k % 2 ? '#9b6a3e' : color, 0.72);
  else if (at === 'kitchen') for (let k = 0; k < 14; k++) ball(0.55 + (k % 3) * 0.22, Math.cos(k * 2.4) * (2.1 - k * 0.13), 1.2 + k * 0.17, Math.sin(k * 2.4) * (1.9 - k * 0.12), k % 3 ? color : '#c4823c');
  else if (at === 'pantry') for (const [x, z] of four) {
    can(0.85, 2.3, x, 0.8, z, '#6b3f22');
    can(0.87, 1, x, 1.3, z);
    can(0.35, 0.9, x, 3.1, z, '#1d1512');
  }
  else if (at === 'street') for (let k = 0; k < 3; k++) {
    // Rolled up and tied: tomorrow's gossip.
    for (const x of [-1.6, 0, 1.6]) out.push(part(new THREE.CylinderGeometry(0.72, 0.72, 4.6, 9).rotateX(Math.PI / 2).translate(x * (1 - k * 0.32), 1.5 + k * 1.25, 0), col('#f6f1e4')), part(new THREE.CylinderGeometry(0.76, 0.76, 0.7, 9).rotateX(Math.PI / 2).translate(x * (1 - k * 0.32), 1.5 + k * 1.25, 0), col(color)));
  }
  else if (at === 'city') for (const [n, [x, z]] of four.entries()) for (let k = 0; k < 4 + n; k++) out.push(part(new THREE.BoxGeometry(2.1, 0.42, 1.8).rotateY(Math.sin(k * 5 + n) * 0.14).translate(x, 1 + k * 0.45, z), col(k % 3 === 2 ? '#2f6fc4' : color)));
  else if (at === 'country') for (let k = 0; k < 9; k++) {
    const [x, y, z] = [(k % 3) * 1.6 - 1.6, 1.35 + (k > 5 ? 1.2 : 0), k > 5 ? 0 : k > 2 ? 1.2 : -1.2];
    out.push(part(new THREE.CylinderGeometry(0.42, 0.62, 2.5, 8).rotateX(Math.PI / 2).translate(x, y, z), col(color)), part(new THREE.ConeGeometry(0.72, 1.3, 6).rotateX(Math.PI / 2).translate(x, y, z - 0.75), col('#7fae52')));
  }
  else if (at === 'earth') for (const [x, z] of four) {
    can(1.1, 2.4, x, 0.8, z, '#f4f7f9', 0.9);
    can(1.12, 0.8, x, 1.5, z);
    can(0.5, 0.35, x, 3.2, z, '#8b9197');
  }
  else if (at === 'campus') for (const [n, [x, z]] of four.entries()) {
    // Meetings, by the folding chair.
    out.push(box(1.9, 0.25, 1.7, x, 1.9, z, color), box(0.25, 2, 1.7, x - 0.85, 2.9, z, n % 2 ? '#5b9440' : color));
    for (const [a, b] of [[-0.75, -0.65], [0.75, -0.65], [-0.75, 0.65], [0.75, 0.65]]) out.push(box(0.16, 1.1, 0.16, x + a, 1.3, z + b, '#8b9197'));
  }
  else if (at === 'moon') for (const [n, [x, z]] of [...four, [0, 0]].entries()) {
    out.push(part(new THREE.CylinderGeometry(1.35, 1.35, 1.3, 14, 1, false, 0, n > 3 ? 5 : Math.PI * 2).translate(x, n > 3 ? 2.75 : 1.45, z), col(color)));
    ball(0.34, x + 0.5, (n > 3 ? 2.75 : 1.45) + 0.62, z + 0.3, '#d99a2b', 0.4);
  }
  else for (const [x, z] of four) {
    can(1, 2.6, x, 0.8, z, '#2b2f55');
    ball(0.85, x, 3.6, z, color);
  }
  // Two posts for the label.
  for (const x of [-2.2, 2.2]) out.push(box(0.25, 3.4, 0.25, x, 1.7, 3.2, '#7a5230'));
  return mergeGeometries(out)!;
}

/** What the other places have sent here, on pallets round the nest, each with a label. */
export class Stores {
  readonly group = new THREE.Group();
  private readonly look = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  private readonly made = new Map<RegionId, THREE.Group>();
  private shown = '';
  /** For a new game, or a loaded one. */
  forget(): void {
    this.shown = '';
  }

  private make(at: RegionId): THREE.Group {
    const g = new THREE.Group();
    const goods = new THREE.Mesh(pallet(at), this.look);
    goods.castShadow = goods.receiveShadow = true;
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 112;
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#1d3c7c';
    c.fillRect(0, 0, 384, 112);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = "900 84px 'Big Shoulders Display', Impact, sans-serif";
    c.fillText(SUPPLY[at].good.toUpperCase(), 192, 60, 350);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const blue = new THREE.MeshLambertMaterial({ color: '#1d3c7c' });
    const label = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.65, 0.2), [blue, blue, blue, blue, new THREE.MeshBasicMaterial({ map }), blue]);
    label.position.set(0, 3, 3.4);
    g.add(goods, label);
    return g;
  }

  update(c: Colony): void {
    const w = c.world;
    const here = c.chart.length > 2 ? c.suppliersOf(w.region).filter((k) => c.trouble?.at !== k).slice(0, 6) : [];
    const ready = document.fonts.check("900 20px 'Big Shoulders Display'");
    // Farther out as the mound grows, a step at a time.
    const far = Math.ceil(w.traits.moundRadius / 3) * 3 + (w.earth ? 11 : 16);
    const key = `${w.region} ${here.join()} ${far} ${ready}`;
    if (key === this.shown) return;
    this.shown = key;
    if (ready && !this.group.userData.ready) this.made.clear();
    this.group.userData.ready = ready;
    this.group.clear();
    const size = w.earth ? 0.55 : w.moon || w.space ? 0.85 : 1;
    let turn = 0.35;
    const stands = new Set<number>();
    for (const k of here) {
      let [x, z] = [0, 0];
      // Along the front, wherever there is nothing in the way.
      for (let tries = 0; tries < 24; tries++, turn += 0.13) {
        [x, z] = [Math.cos(turn) * far, Math.sin(turn) * far];
        if (w.clear(x, z, 4 * size) && (w.banks?.near(x, z) ?? 99) > 4) break;
      }
      turn += (7.5 * size) / far;
      let g = this.made.get(k);
      if (!g) this.made.set(k, (g = this.make(k)));
      g.position.set(x, groundHeight(x, z), z);
      g.rotation.y = Math.PI / 2 - Math.atan2(z, x);
      g.scale.setScalar(size);
      this.group.add(g);
      // Nobody walks through the goods either.
      const id = -1 - stands.size;
      stands.add(id);
      const lumps: number[][] = [];
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) lumps.push([x + a * size, 1.7 * size, z + b * size, 1.6 * size]);
      heaps.pile(id, `${k} ${x} ${z}`, x, z, 4.5 * size, () => lumps);
    }
    heaps.keep(stands, false);
  }
}
