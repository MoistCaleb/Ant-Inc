import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Rng } from '../sim/rng';
import type { World } from '../sim/world';
import { FOOD_COLORS } from './ants';
import { groundHeight } from './terrain';

const lambert = (color: string) => new THREE.MeshLambertMaterial({ color, flatShading: true });
const PIECES = 46;
const MAX_SOURCES = 32;

/** Rocks, grass and the House. Built once per map. */
export function buildScenery(world: World): THREE.Group {
  const g = new THREE.Group();
  const rng = new Rng(world.seed ^ 0x5eed);

  const hole = new THREE.Mesh(new THREE.CircleGeometry(2.3, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1c0d07' }));
  hole.position.y = 0.3;
  g.add(hole);

  const rockMats = [lambert('#8f8b86'), lambert('#a39c92'), lambert('#7c7a7a')];
  for (const k of world.rocks) {
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const p = geo.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      // Same corner, same wobble, so faces stay joined.
      const n = Math.sin(p.getX(i) * 9.1 + k.x) * Math.cos(p.getY(i) * 7.7 + p.getZ(i) * 8.3 + k.y);
      const f = 0.96 + n * 0.09;
      p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
    }
    const m = new THREE.Mesh(geo, rockMats[rng.int(3)]);
    m.position.set(k.x, groundHeight(k.x, k.y) + k.r * 0.12, k.y);
    m.scale.set(k.r, k.r * rng.range(0.55, 0.85), k.r);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }

  const pebbles = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.35, 0), lambert('#a8835c'), 500);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 500; i++) {
    const a = rng.range(0, 6.283);
    const d = rng.range(12, 112);
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    dummy.position.set(x, groundHeight(x, z), z);
    dummy.rotation.set(a, d, 0);
    dummy.scale.setScalar(rng.range(0.3, 0.9));
    dummy.updateMatrix();
    pebbles.setMatrixAt(i, dummy.matrix);
  }
  g.add(pebbles);

  // Curved blades. The grass frames the clearing like a jungle.
  const blade = new THREE.ConeGeometry(0.55, 1, 3, 5).translate(0, 0.5, 0);
  const bp = blade.getAttribute('position');
  for (let i = 0; i < bp.count; i++) {
    const y = bp.getY(i);
    bp.setXYZ(i, bp.getX(i) + y * y * 0.32 * 14, y * 14, bp.getZ(i) * 0.5);
  }
  blade.computeVertexNormals();
  const count = 2600;
  const grass = new THREE.InstancedMesh(blade, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, flatShading: true }), count);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, 6.283);
    const d = 116 + Math.pow(rng.next(), 1.6) * 190;
    dummy.position.set(Math.cos(a) * d, -0.5, Math.sin(a) * d);
    dummy.rotation.set(0, rng.range(0, 6.283), 0);
    const h = rng.range(0.5, 1.25);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
    grass.setColorAt(i, c.set('#5f9136').lerp(new THREE.Color('#a3c255'), rng.next()));
  }
  g.add(grass);

  const lawn = new THREE.Mesh(new THREE.RingGeometry(114, 1400, 48).rotateX(-Math.PI / 2), lambert('#6f9a3e'));
  lawn.position.y = -0.25;
  g.add(lawn, house());
  return g;
}

/** The final acquisition, on the horizon from the first minute. */
function house(): THREE.Group {
  const g = new THREE.Group();
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    g.add(m);
  };
  const wall = lambert('#f3ead9');
  const trim = lambert('#ffffff');
  const glass = new THREE.MeshBasicMaterial({ color: '#ffd977' });
  box(260, 120, 120, 0, 60, 0, wall);
  const shape = new THREE.Shape([new THREE.Vector2(-150, 0), new THREE.Vector2(150, 0), new THREE.Vector2(0, 95)]);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 140, bevelEnabled: false }), lambert('#b4513c'));
  roof.position.set(0, 118, -70);
  g.add(roof);
  box(28, 70, 28, 80, 185, 0, lambert('#94402f'));
  for (const x of [-85, 85]) {
    box(56, 52, 4, x, 68, 60, trim);
    box(46, 42, 6, x, 68, 60, glass);
    box(4, 42, 8, x, 68, 60, trim);
  }
  box(46, 84, 5, 0, 42, 60, trim);
  box(36, 76, 8, 0, 38, 60, lambert('#2f7f86'));
  g.position.set(40, -2, -520);
  return g;
}

/** Piles whose pieces really disappear as ants carry them off. */
export class FoodPiles {
  readonly mesh: THREE.InstancedMesh;
  private version = -1;
  private shown = '';

  constructor() {
    const chunk = mergeGeometries([new THREE.DodecahedronGeometry(1, 0)]);
    this.mesh = new THREE.InstancedMesh(chunk, new THREE.MeshLambertMaterial({ flatShading: true }), PIECES * MAX_SOURCES);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.count = 0;
  }

  /** Returns true if anything visibly changed. */
  update(world: World): boolean {
    const left = world.sources.map((s) => Math.ceil((s.amount / s.initial) * PIECES));
    const key = left.join();
    if (world.sourceVersion === this.version && key === this.shown) return false;
    this.version = world.sourceVersion;
    this.shown = key;
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    let n = 0;
    world.sources.slice(0, MAX_SOURCES).forEach((s, si) => {
      const rng = new Rng(s.id * 7919 + 1);
      for (let k = 0; k < PIECES; k++) {
        // Low, central pieces come first, so the pile shrinks from the top and edges.
        const f = k / PIECES;
        const a = k * 2.399963;
        const r = Math.sqrt(f) * s.radius * 0.9;
        const size = s.radius * rng.range(0.17, 0.3);
        const lift = (1 - Math.sqrt(f)) * s.radius * 0.55 * rng.range(0.2, 1);
        const tint = rng.range(0.82, 1.05);
        d.rotation.set(rng.range(0, 3), rng.range(0, 3), 0);
        if (k >= left[si]) continue;
        const x = s.x + Math.cos(a) * r;
        const z = s.y + Math.sin(a) * r;
        d.position.set(x, groundHeight(x, z) + size * 0.5 + lift, z);
        d.scale.setScalar(size);
        d.updateMatrix();
        this.mesh.setMatrixAt(n, d.matrix);
        this.mesh.setColorAt(n, c.copy(FOOD_COLORS[s.kind]).multiplyScalar(tint));
        n++;
      }
    });
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    return true;
  }
}
