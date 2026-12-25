import * as THREE from 'three';
import type { Effect } from '../sim/world';
import type { War } from '../sim/war';
import { AntBatch } from './ants';
import { groundHeight, rival } from './terrain';

const BITS = 1400;
const COLORS = { acid: '#eaf27a', goo: '#ffd400', snap: '#ffffff', dead: '#9c1c0d', saved: '#ffffff', stomp: '#efe3c8', spray: '#bfeaf5', scream: '#ffffff', caught: '#ffd34d' };
export const RIVAL_COLOR = '#c4210f';

/** Droplets, goo, sparks and bits thrown up by a fight. */
class Bits {
  readonly mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshLambertMaterial({ flatShading: true }), BITS);
  private readonly bits: { p: THREE.Vector3; v: THREE.Vector3; life: number; size: number; heavy: boolean; color: THREE.Color }[] = [];
  private readonly colors = Object.fromEntries(Object.entries(COLORS).map(([k, c]) => [k, new THREE.Color(c)])) as Record<Effect['kind'], THREE.Color>;

  constructor() {
    this.mesh.frustumCulled = false;
    this.mesh.setColorAt(0, this.colors.goo);
    this.mesh.count = 0;
  }

  private bit(e: Effect, y: number, v: [number, number, number], life: number, size: number, heavy = true): void {
    if (this.bits.length >= BITS) return;
    this.bits.push({ p: new THREE.Vector3(e.x, groundHeight(e.x, e.y) + y, e.y), v: new THREE.Vector3(...v), life, size, heavy, color: this.colors[e.kind] });
  }

  add(e: Effect): void {
    const any = (n: number) => (Math.random() - 0.5) * 2 * n;
    if (e.kind === 'acid')
      // Timed so the arc lands on the target.
      for (let k = 0; k < 6; k++) this.bit(e, 0.6, [(e.tx - e.x) / 0.5 + any(0.9), 5 + any(1), (e.ty - e.y) / 0.5 + any(0.9)], 0.55, 0.75);
    else if (e.kind === 'goo') for (let k = 0; k < 16; k++) this.bit(e, 0.4, [any(5), 3 + Math.random() * 6, any(5)], 5, 1 + Math.random() * 1.3);
    else if (e.kind === 'snap') for (let k = 0; k < 7; k++) this.bit(e, 0.5, [(e.tx - e.x) * 5 + any(4), 2 + any(2), (e.ty - e.y) * 5 + any(4)], 0.25, 0.8, false);
    else if (e.kind === 'spray') for (let k = 0; k < 14; k++) this.bit(e, 1.5, [any(6), 3 + Math.random() * 4, any(6)], 0.8, 1.2 + Math.random());
    else if (e.kind === 'scream') for (let k = 0; k < 7; k++) this.bit(e, 9.5, [Math.cos(k * 0.9) * 7, 4 + any(1), Math.sin(k * 0.9) * 7], 0.35, 1.5, false);
    else if (e.kind === 'caught') for (let k = 0; k < 16; k++) this.bit(e, 3, [any(6), 6 + Math.random() * 7, any(6)], 1.4, 1.4 + Math.random());
    else if (e.kind === 'stomp')
      // Dust, out from under the sole.
      for (let k = 0; k < 44; k++) {
        const a = Math.random() * 6.283;
        this.bit({ ...e, x: e.x + Math.cos(a) * 13, y: e.y + Math.sin(a) * 13 }, 0.4, [Math.cos(a) * (10 + any(6)), 3 + Math.random() * 6, Math.sin(a) * (10 + any(6))], 1.1, 1.5 + Math.random() * 2);
      }
    else if (e.kind === 'dead') for (let k = 0; k < 5; k++) this.bit(e, 0.3, [any(2.5), 2 + Math.random() * 3, any(2.5)], 3, 0.8 + Math.random() * 0.8);
    else for (let k = 0; k < 4; k++) this.bit(e, 0.8, [any(0.5), 2.2 + any(0.4), any(0.5)], 0.9, 0.9, false);
  }

  update(seconds: number): void {
    const d = new THREE.Object3D();
    for (let i = this.bits.length - 1; i >= 0; i--) {
      const b = this.bits[i];
      b.life -= seconds;
      if (b.life <= 0) {
        this.bits[i] = this.bits[this.bits.length - 1];
        this.bits.pop();
        continue;
      }
      if (b.heavy) b.v.y -= 20 * seconds;
      b.p.addScaledVector(b.v, seconds);
      const floor = groundHeight(b.p.x, b.p.z) + 0.05;
      // Whatever lands stays where it fell.
      if (b.p.y < floor) {
        b.p.y = floor;
        b.v.set(0, 0, 0);
      }
    }
    this.bits.forEach((b, i) => {
      d.position.copy(b.p);
      d.scale.setScalar(b.size * Math.min(1, b.life * 3));
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
      this.mesh.setColorAt(i, b.color);
    });
    this.mesh.count = this.bits.length;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }
}

/** The rival nest: its sign. */
class Site {
  readonly group = new THREE.Group();
  private readonly canvas = document.createElement('canvas');
  private readonly texture = new THREE.CanvasTexture(this.canvas);
  private shown = '';

  constructor() {
    this.canvas.width = 640;
    this.canvas.height = 256;
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    const wood = new THREE.MeshLambertMaterial({ color: '#7a5230', flatShading: true });
    const face = new THREE.MeshBasicMaterial({ map: this.texture });
    const board = new THREE.Mesh(new THREE.BoxGeometry(12, 4.8, 0.4), [wood, wood, wood, wood, face, face]);
    board.position.set(0, 10.5, -10);
    this.group.add(board);
    for (const x of [-4.2, 4.2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.6, 11, 0.6), wood);
      post.position.set(x, 5, -10.6);
      this.group.add(post);
    }
    this.group.visible = false;
  }

  update(war: War | undefined, ours: boolean): void {
    this.group.visible = !!war;
    if (!war) return;
    this.group.position.set(war.at.x, groundHeight(war.at.x, war.at.y) + 0.35, war.at.y);
    // The sign faces the colony it is meant for.
    this.group.rotation.y = Math.atan2(-war.at.x, -war.at.y);
    const text = war.taken ? (ours ? 'QUEEN & CO.|Branch no. 2' : 'UNDER NEW|MANAGEMENT') : 'CONSOLIDATED|COLONIES';
    // Drawn again once the lettering has loaded.
    const key = text + document.fonts.check("900 20px 'Big Shoulders Display'");
    if (key === this.shown) return;
    this.shown = key;
    const g = this.canvas.getContext('2d')!;
    g.fillStyle = war.taken ? '#1d3c7c' : RIVAL_COLOR;
    g.fillRect(0, 0, 640, 256);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    text.split('|').forEach((line, i) => {
      let size = 118;
      do g.font = `900 ${size}px 'Big Shoulders Display', Impact, sans-serif`;
      while (g.measureText(line).width > 580 && --size > 30);
      g.fillText(line, 320, 112 + i * 100);
    });
    this.texture.needsUpdate = true;
  }
}

/** Everything about the war that is drawn on the surface. */
export class Battle {
  readonly group = new THREE.Group();
  private readonly foes = new AntBatch(400);
  private readonly bits = new Bits();
  private readonly site = new Site();
  private readonly phase = new Float32Array(400);

  constructor() {
    this.foes.look.coat.value.set(RIVAL_COLOR);
    this.foes.look.coated.value = 0.9;
    this.foes.look.load.value = 1.2;
    this.group.add(this.foes.group, this.bits.mesh, this.site.group);
  }

  update(war: War | undefined, ours: boolean, effects: Effect[], alpha: number, near: boolean, seconds: number): void {
    this.site.update(war, ours);
    for (const e of effects) this.bits.add(e);
    effects.length = 0;
    this.bits.update(seconds);
    const { t, s } = this.foes;
    const n = war?.count ?? 0;
    for (let j = 0; war && j < n; j++) {
      const o = j * 4;
      const x = war.px[j] + (war.x[j] - war.px[j]) * alpha;
      const z = war.py[j] + (war.y[j] - war.py[j]) * alpha;
      const h = war.heading[j];
      const y = groundHeight(x, z);
      this.phase[j] = (this.phase[j] + Math.min(1, Math.hypot(x - t[o], z - t[o + 2])) * 5.5) % (Math.PI * 2);
      t.set([x, y, z, h], o);
      s.set([this.phase[j], 1.1, 40 + (war.loot[j] > 0 ? 2 : 0), Math.atan2(groundHeight(x + Math.cos(h) * 0.5, z + Math.sin(h) * 0.5) - y, 0.5)], o);
    }
    this.foes.commit(n, near);
  }
}

/** Raises or removes the rival mound. Returns true if the ground changed. */
export function placeRival(war: War | undefined): boolean {
  const height = war ? 3.2 : 0;
  if (rival.height === height && (!war || (rival.x === war.at.x && rival.z === war.at.y))) return false;
  rival.height = height;
  rival.x = war?.at.x ?? 0;
  rival.z = war?.at.y ?? 0;
  return true;
}
