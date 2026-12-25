import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { World } from '../sim/world';
import { groundHeight } from './terrain';

const tint = (g: THREE.BufferGeometry, color: string): THREE.BufferGeometry => {
  const flat = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(color);
  const n = flat.getAttribute('position').count;
  flat.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3));
  flat.deleteAttribute('uv');
  return flat;
};
const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string, turn = 0) =>
  tint(new THREE.BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z), color);

/** Where the next delivery goes: neat rows, then a second layer. */
const STACK: [number, number, number][] = [];
for (let layer = 0; layer < 3; layer++)
  for (const [x, z] of [[-14.4, -2.5], [14.4, -2.5], [-14.4, 0.6], [14.4, 0.6], [-17.5, -2.5], [17.5, -2.5], [-17.5, 0.6], [17.5, 0.6]]) STACK.push([x, 1.5 + layer * 2.4, z]);
/** Food that fills one crate. */
const CRATE = 1700;

/** The patio depot: a vacant gap between two slabs, a loading bay over the back of it, and everything delivered so far. */
export class Depot {
  readonly group = new THREE.Group();
  private readonly canvas = document.createElement('canvas');
  private readonly texture = new THREE.CanvasTexture(this.canvas);
  private readonly crates: THREE.InstancedMesh;
  private shown = '';
  private at?: { x: number; y: number };

  constructor() {
    this.canvas.width = 768;
    this.canvas.height = 160;
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    const parts: THREE.BufferGeometry[] = [];
    // The hole, with the soil that came out of it.
    parts.push(tint(new THREE.CylinderGeometry(2.3, 2.3, 0.08, 20).translate(0, 0.2, 0), '#1c120c'));
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2;
      // Lower at the front, where everybody walks in.
      const low = Math.sin(a) > 0.55 ? 0.35 : 1;
      parts.push(tint(new THREE.IcosahedronGeometry(0.95 + (k % 3) * 0.16, 0).scale(1, 0.62 * low, 1).rotateY(k).translate(Math.cos(a) * 3.1, 0.15, Math.sin(a) * 3.1), k % 2 ? '#8a5a33' : '#9b6a3e'));
    }
    // A floor to work on, with a painted edge.
    parts.push(box(40, 0.14, 13.5, 0, 0.03, -2.6, '#c9c2b4'), box(40, 0.05, 0.5, 0, 0.13, 3.9, '#f2b632'), box(0.5, 0.05, 13, -19.8, 0.13, -2.6, '#f2b632'), box(0.5, 0.05, 13, 19.8, 0.13, -2.6, '#f2b632'));
    // The loading bay.
    const [blue, red, cream] = ['#1d3c7c', '#c8282d', '#f3ead6'];
    parts.push(box(15, 8.4, 1, 0, 4.2, -8.6, blue), box(1, 8.4, 5, -7, 4.2, -6.2, blue), box(1, 8.4, 5, 7, 4.2, -6.2, blue));
    parts.push(box(12.6, 6.6, 0.2, 0, 3.3, -8, '#12264f'), box(16.4, 0.7, 6.8, 0, 8.7, -5.8, cream), box(0.6, 8.6, 0.6, -7, 4.3, -2.8, cream), box(0.6, 8.6, 0.6, 7, 4.3, -2.8, cream));
    for (let k = 0; k < 8; k++) parts.push(tint(new THREE.BoxGeometry(2.05, 0.25, 3.4).rotateX(0.42).translate(-7.18 + k * 2.05, 7.9, -1.2), k % 2 ? cream : red));
    // Shelves at the back, a trolley, and a bucket nobody has claimed.
    for (const y of [1.6, 3.8]) parts.push(box(11, 0.3, 1.6, 0, y, -7.3, '#8b6a45'));
    ['#d63a47', '#f0a53a', '#7fae52', '#f3ead6', '#d63a47', '#7fae52'].forEach((c, k) => parts.push(tint(new THREE.IcosahedronGeometry(0.75, 0).rotateY(k).translate(-4.4 + k * 1.75, (k % 2 ? 1.6 : 3.8) + 0.8, -7.2), c)));
    parts.push(box(3, 0.3, 2, 6.3, 0.9, 1.6, red, 0.4), tint(new THREE.CylinderGeometry(0.09, 0.09, 3, 6).rotateZ(0.5).translate(8.3, 2, 0.9), '#5c6272'));
    for (const [x, z] of [[5.3, 1.1], [7.2, 2.3], [5.6, 2.6], [7, 0.8]]) parts.push(tint(new THREE.CylinderGeometry(0.4, 0.4, 0.25, 10).rotateX(Math.PI / 2).translate(x, 0.45, z), '#23262f'));
    const built = new THREE.Mesh(mergeGeometries(parts)!, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    built.castShadow = built.receiveShadow = true;

    const side = new THREE.MeshLambertMaterial({ color: '#c8282d' });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(16, 3.3, 0.4), [side, side, side, side, new THREE.MeshBasicMaterial({ map: this.texture }), side]);
    sign.position.set(0, 10.9, -2.8);

    const crate = mergeGeometries([box(2.6, 2.1, 2.6, 0, 0, 0, '#c99a5b'), ...[-0.75, 0.75].flatMap((y) => [box(2.75, 0.35, 2.75, 0, y, 0, '#a5763d')]), box(1.1, 0.7, 2.8, 0, 0, 0, '#c8282d')])!;
    this.crates = new THREE.InstancedMesh(crate, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), STACK.length);
    this.crates.castShadow = true;
    const d = new THREE.Object3D();
    STACK.forEach(([x, y, z], k) => {
      d.position.set(x, y - 0.35, z);
      d.rotation.y = Math.sin(k * 7.3) * 0.12;
      d.updateMatrix();
      this.crates.setMatrixAt(k, d.matrix);
    });
    this.crates.count = 0;
    this.crates.frustumCulled = false;
    this.group.add(built, sign, this.crates);
    this.group.visible = false;
  }

  update(world: World): void {
    const at = world.depot;
    this.group.visible = !!at;
    if (!at) return;
    if (this.at !== at) {
      this.at = at;
      this.group.position.set(at.x, groundHeight(at.x, at.y), at.y);
    }
    // One crate from the first load, so it never looks shut.
    this.crates.count = Math.min(STACK.length, 1 + Math.floor(world.depotDelivered / CRATE));
    // Drawn again once the lettering has loaded.
    const key = String(document.fonts.check("900 20px 'Big Shoulders Display'"));
    if (key === this.shown) return;
    this.shown = key;
    const g = this.canvas.getContext('2d')!;
    g.fillStyle = '#c8282d';
    g.fillRect(0, 0, 768, 160);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = "900 112px 'Big Shoulders Display', Impact, sans-serif";
    g.fillText('PATIO DEPOT', 384, 88);
    this.texture.needsUpdate = true;
  }
}
