import * as THREE from 'three';
import { groundHeight } from './terrain';

const ACROSS = 8;
const DEEP = 5;
const GAP = 0.78;
const TURN = 2.05;

/** Where half the brood sunbathes: in rows, on a company towel, under a parasol. */
export class Nursery {
  readonly group = new THREE.Group();
  private readonly towel: THREE.Mesh;
  private readonly parasol = new THREE.Group();
  private far = 0;

  constructor() {
    const geo = new THREE.PlaneGeometry(ACROSS * GAP + 1, DEEP * GAP + 0.9, 28, 12).rotateX(-Math.PI / 2);
    const flat = geo.toNonIndexed();
    const p = flat.getAttribute('position');
    const col: number[] = [];
    for (let i = 0; i < p.count; i += 3) {
      const mid = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
      const c = new THREE.Color(Math.floor((mid + 20) / 0.9) % 2 ? '#2a62b8' : '#7fb0ea');
      for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    }
    flat.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    flat.setAttribute('flat', p.clone());
    this.towel = new THREE.Mesh(flat, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    this.towel.receiveShadow = true;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 5, 6).translate(0, 2.5, 0), new THREE.MeshLambertMaterial({ color: '#e9ecee' }));
    const top = new THREE.ConeGeometry(2.5, 1.1, 10).toNonIndexed();
    const tint: number[] = [];
    for (let i = 0; i < top.getAttribute('position').count; i += 3) {
      const at = top.getAttribute('position');
      const a = Math.atan2(at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2), at.getX(i) + at.getX(i + 1) + at.getX(i + 2));
      const c = new THREE.Color(Math.floor(((a + Math.PI) / Math.PI) * 5) % 2 ? '#c4262e' : '#ffffff');
      for (let k = 0; k < 3; k++) tint.push(c.r, c.g, c.b);
    }
    top.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    const shade = new THREE.Mesh(top.translate(0, 5.1, 0), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }));
    pole.castShadow = shade.castShadow = true;
    this.parasol.add(pole, shade);
    this.parasol.rotation.z = 0.14;
    this.group.add(this.towel, this.parasol);
  }

  /** From the towel's own rows and columns to the ground. */
  private spot(u: number, v: number, out: THREE.Vector3, up: number): THREE.Vector3 {
    const r = this.far + v;
    const x = Math.cos(TURN) * r - Math.sin(TURN) * u;
    const z = Math.sin(TURN) * r + Math.cos(TURN) * u;
    return out.set(x, groundHeight(x, z) + up, z);
  }

  /** Lays the towel at the foot of the mound. Call when the ground has changed. */
  settle(foot: number): void {
    this.far = foot + (DEEP * GAP) / 2;
    const at = this.towel.geometry.getAttribute('position');
    const from = this.towel.geometry.getAttribute('flat');
    const v = new THREE.Vector3();
    for (let i = 0; i < at.count; i++) {
      this.spot(from.getX(i), from.getZ(i), v, 0.12);
      at.setXYZ(i, v.x, v.y, v.z);
    }
    at.needsUpdate = true;
    this.towel.geometry.computeVertexNormals();
    this.towel.geometry.computeBoundingSphere();
    this.spot((ACROSS * GAP) / 2 + 1.3, 0.6, this.parasol.position, -0.2);
  }

  /** Eggs fill up from the middle row by row. */
  place(k: number, out: THREE.Vector3): void {
    const row = Math.floor(k / ACROSS) % DEEP;
    const col = k % ACROSS;
    this.spot((Math.ceil(col / 2) * (col % 2 ? 1 : -1) - 0.5 + 0.5 * (ACROSS % 2)) * GAP, (row - (DEEP - 1) / 2) * GAP, out, 0.34);
  }
  static readonly beds = ACROSS * DEEP;
}
