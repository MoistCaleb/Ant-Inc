import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { REGIONS } from '../sim/config';
import { PAW, SHOE, STANDS, WARNING, type Step } from '../sim/human';
import type { Thing, World } from '../sim/world';
import { misty } from './mist';

const lambert = (color: string) => misty(new THREE.MeshLambertMaterial({ color, flatShading: true }));
/** Furniture is sliced off at this height, like an architect's model, so it never hides the floor. */
const CUT = 24;
const P = REGIONS.kitchen;

type Add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, shadow?: boolean) => THREE.Mesh;

/** Everything on the floor and round the walls. */
export function buildKitchen(world: World): THREE.Group {
  const g = new THREE.Group();
  const add: Add = (geo, mat, x, y, z, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  furniture(world, add);
  walls(add);
  return g;
}

function furniture(world: World, add: Add): void {
  const wood = lambert('#b5713f');
  const pale = lambert('#e3b27c');
  const paint = lambert('#d9573f');
  const rubber = lambert('#3b3a3d');
  const things: Partial<Record<Thing, (x: number, z: number, r: number, turn: number) => void>> = {
    grape: (x, z, r, turn) => {
      const skin = lambert(turn > 3 ? '#7d9c3a' : '#6c3557');
      add(new THREE.IcosahedronGeometry(r, 2).scale(1.12, 0.9, 1), skin, x, r * 0.86, z).rotation.y = turn;
      add(new THREE.CylinderGeometry(0.3, 0.5, 2.4, 5), wood, x + Math.cos(turn) * r * 0.7, r * 1.6, z - Math.sin(turn) * r * 0.7).rotation.z = -0.6;
    },
    pea: (x, z, r) => void add(new THREE.IcosahedronGeometry(r, 2), lambert('#8fbf4d'), x, r * 0.95, z),
    cap: (x, z, r, turn) => {
      // Crimped edge, lying face up.
      const rim = new THREE.CylinderGeometry(r * 0.92, r, 2.4, 42);
      const p = rim.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i));
        if (p.getY(i) < 0) p.setXYZ(i, p.getX(i) * (1 + Math.cos(a * 21) * 0.05), p.getY(i), p.getZ(i) * (1 + Math.cos(a * 21) * 0.05));
      }
      rim.computeVertexNormals();
      add(rim, lambert(turn > 3 ? '#c92a30' : '#1d3c7c'), x, 1.2, z);
      add(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.2, 24), lambert('#f4e9d2'), x, 2.45, z);
    },
    coin: (x, z, r) => {
      const metal = lambert('#c98f56');
      add(new THREE.CylinderGeometry(r, r, 0.8, 28), metal, x, 0.4, z);
      add(new THREE.TorusGeometry(r * 0.88, 0.22, 4, 28).rotateX(Math.PI / 2), lambert('#a87240'), x, 0.85, z);
    },
    brick: (x, z, r, turn) => {
      const plastic = lambert(['#e0b21f', '#c92a30', '#2f6fc4', '#2f8f57'][Math.floor(turn * 7) % 4]);
      const block = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(r * 1.75, r * 0.85, r * 0.95), plastic);
      body.position.y = r * 0.425;
      block.add(body);
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1]) {
          const stud = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.14, r * 0.14, r * 0.17, 10), plastic);
          stud.position.set((i - 1.5) * r * 0.43, r * 0.93, s * r * 0.23);
          block.add(stud);
        }
      block.traverse((o) => (o.castShadow = o.receiveShadow = true));
      block.position.set(x, 0, z);
      block.rotation.y = turn;
      add(new THREE.BufferGeometry(), plastic, 0, 0, 0, false).add(block);
    },
  };
  world.rocks.forEach((k, i) => {
    const turn = (i * 2.399) % 6.283;
    if (k.thing === 'table') {
      add(new THREE.BoxGeometry(k.r * 1.55, CUT, k.r * 1.55), wood, k.x, CUT / 2, k.y);
      add(new THREE.BoxGeometry(k.r * 1.55, 0.3, k.r * 1.55), pale, k.x, CUT + 0.15, k.y, false);
      add(new THREE.BoxGeometry(k.r * 1.8, 1, k.r * 1.8), rubber, k.x, 0.5, k.y);
    } else if (k.thing === 'chair') {
      add(new THREE.CylinderGeometry(k.r * 0.95, k.r * 0.7, CUT * 0.75, 12), paint, k.x, CUT * 0.375, k.y);
      add(new THREE.CylinderGeometry(k.r * 0.95, k.r * 0.95, 0.3, 12), pale, k.x, CUT * 0.75 + 0.1, k.y, false);
    } else if (k.thing === 'bowl') {
      const profile = [[0.62, 0], [1, 0], [0.86, 0.5], [0.8, 0.52], [0.68, 0.2], [0, 0.17]].map(([a, b]) => new THREE.Vector2(a * k.r, b * k.r));
      add(new THREE.LatheGeometry(profile, 36), misty(new THREE.MeshLambertMaterial({ color: '#4f86c6', side: THREE.DoubleSide })), k.x, 0, k.y);
      add(new THREE.CircleGeometry(k.r * 0.76, 32).rotateX(-Math.PI / 2), misty(new THREE.MeshLambertMaterial({ color: '#bfe6f2', transparent: true, opacity: 0.8 })), k.x, k.r * 0.4, k.y, false);
    } else if (k.thing) things[k.thing]?.(k.x, k.y, k.r, turn);
  });
}

function walls(add: Add): void {
  const wall = lambert('#e9d3a8');
  const cut = lambert('#fff8e8');
  const skirting = lambert('#fffdf6');
  const unit = lambert('#3f7d78');
  const front = lambert('#4c918b');
  const kick = lambert('#23403e');
  const steel = lambert('#c3c9cc');
  const white = lambert('#eceff0');
  const dark = lambert('#2b2f33');
  const wide = P.east - P.west;
  const deep = P.south - P.north;
  const midZ = (P.north + P.south) / 2;

  // Cupboards along the far side, with a toe-kick, doors and handles.
  const row = (from: number, to: number, body: THREE.Material, face: THREE.Material, door: number) => {
    const w = to - from;
    const x = (from + to) / 2;
    const z = P.north;
    add(new THREE.BoxGeometry(w, 6, 40), kick, x, 3, z - 20, false);
    add(new THREE.BoxGeometry(w, CUT - 5, 46), body, x, 5 + (CUT - 5) / 2, z - 21, false);
    add(new THREE.BoxGeometry(w, 0.4, 46), cut, x, CUT + 0.2, z - 21, false);
    for (let k = 0; k < Math.round(w / door); k++) {
      const c = from + (k + 0.5) * (w / Math.round(w / door));
      add(new THREE.BoxGeometry(w / Math.round(w / door) - 3, CUT - 8, 1.4), face, c, 6 + (CUT - 6) / 2, z + 2.4, false);
      add(new THREE.BoxGeometry(1.2, 9, 1.6), steel, c + (k % 2 ? -1 : 1) * (w / Math.round(w / door) / 2 - 8), 15, z + 3.8, false);
    }
  };
  row(P.west, 40, unit, front, 85);
  row(130, P.east, unit, front, 85);
  // The oven.
  add(new THREE.BoxGeometry(88, CUT, 48), white, 85, CUT / 2, P.north - 20, false);
  add(new THREE.BoxGeometry(88, 0.4, 48), cut, 85, CUT + 0.2, P.north - 20, false);
  add(new THREE.BoxGeometry(70, 13, 1.5), dark, 85, 13, P.north + 4.4, false);
  add(new THREE.BoxGeometry(62, 1.6, 2), steel, 85, 21.5, P.north + 5.6, false);

  // Right: the fridge, then plain wall. The vacuum's dock stands against it.
  const side = (x: number, from: number, to: number, dir: number) => {
    add(new THREE.BoxGeometry(14, CUT, to - from), wall, x + dir * 9, CUT / 2, (from + to) / 2, false);
    add(new THREE.BoxGeometry(14, 0.4, to - from), cut, x + dir * 9, CUT + 0.2, (from + to) / 2, false);
    add(new THREE.BoxGeometry(2.4, 11, to - from), skirting, x + dir * 1.6, 5.5, (from + to) / 2, false);
  };
  side(P.east, -160, P.south + 14, 1);
  add(new THREE.BoxGeometry(70, CUT, 132), white, P.east + 36, CUT / 2 + 1, -228, false);
  add(new THREE.BoxGeometry(70, 0.4, 132), cut, P.east + 36, CUT + 1.2, -228, false);
  add(new THREE.BoxGeometry(2, 16, 124), steel, P.east + 1, 15, -228, false);
  add(new THREE.BoxGeometry(3, 5, 128), dark, P.east + 1, 2.5, -228, false);
  add(new THREE.BoxGeometry(5, 15, 24), dark, P.east - 3, 7.5, -120);
  add(new THREE.BoxGeometry(18, 0.7, 26), dark, P.east - 12, 0.35, -120);
  add(new THREE.BoxGeometry(0.5, 1.6, 5), new THREE.MeshBasicMaterial({ color: '#7dffb0' }), P.east - 5.8, 11, -120, false);

  // Left: wall with the pantry door in it, and light under the door.
  side(P.west, P.north, -232, -1);
  side(P.west, -150, P.south + 14, -1);
  const door = lambert('#a7bfa0');
  add(new THREE.BoxGeometry(6, CUT - 2, 82), door, P.west - 8, CUT / 2 + 1.2, -191, false);
  add(new THREE.BoxGeometry(6, 0.4, 82), cut, P.west - 8, CUT + 0.4, -191, false);
  const glow = new THREE.MeshBasicMaterial({ color: '#ffe7a3' });
  add(new THREE.BoxGeometry(3, 1.8, 78), glow, P.west - 7, 0.9, -191, false);

  // Near side: the back door, with the yard shining in underneath.
  const near = (from: number, to: number) => {
    add(new THREE.BoxGeometry(to - from, 8, 14), wall, (from + to) / 2, 4, P.south + 9, false);
    add(new THREE.BoxGeometry(to - from, 0.4, 14), cut, (from + to) / 2, 8.2, P.south + 9, false);
  };
  near(P.west - 16, -52);
  near(44, P.east + 16);
  add(new THREE.BoxGeometry(94, 6, 6), lambert('#2f7f86'), -4, 5.4, P.south + 9, false);
  add(new THREE.BoxGeometry(94, 0.4, 6), cut, -4, 8.5, P.south + 9, false);
  add(new THREE.BoxGeometry(92, 2.2, 5), new THREE.MeshBasicMaterial({ color: '#fff3c4' }), -4, 1.1, P.south + 9, false);
  const beam = add(new THREE.PlaneGeometry(92, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff0b8', transparent: true, opacity: 0.3, depthWrite: false }), -4, 0.12, P.south - 14, false);
  // Fades out into the room.
  const fade = document.createElement('canvas');
  fade.width = 1;
  fade.height = 64;
  const c = fade.getContext('2d')!;
  const run = c.createLinearGradient(0, 0, 0, 64);
  run.addColorStop(0, '#000');
  run.addColorStop(1, '#fff');
  c.fillStyle = run;
  c.fillRect(0, 0, 1, 64);
  (beam.material as THREE.MeshBasicMaterial).alphaMap = new THREE.CanvasTexture(fade);

  // Under everything past the walls.
  add(new THREE.PlaneGeometry(wide + 1600, deep + 1600).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#cdb890' }), 0, -2.5, midZ, false);
}

/** A cat's foreleg, toes forward. */
function foreleg(g: THREE.Group): void {
  const fur = new THREE.MeshLambertMaterial({ color: '#d98a3a', flatShading: true });
  const stripe = new THREE.MeshLambertMaterial({ color: '#b2622a', flatShading: true });
  const sock = new THREE.MeshLambertMaterial({ color: '#fff4e2', flatShading: true });
  const claw = new THREE.MeshLambertMaterial({ color: '#f1ead8', flatShading: true });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  add(new THREE.SphereGeometry(8, 18, 12).scale(1.15, 0.68, 1.05), sock, 0, 5.4, 0);
  for (const [x, z] of [[8, -5.4], [10, -1.9], [10, 1.9], [8, 5.4]]) {
    add(new THREE.SphereGeometry(2.9, 14, 10).scale(1.2, 0.95, 0.9), sock, x, 3, z);
    add(new THREE.ConeGeometry(0.6, 2.8, 6), claw, x + 3.6, 1.5, z).rotation.z = -2.2;
  }
  add(new THREE.CylinderGeometry(7.6, 6.8, 12, 18), sock, -2.5, 12, 0).rotation.z = 0.12;
  add(new THREE.CylinderGeometry(8.8, 7.5, 60, 18), fur, -7, 47, 0).rotation.z = 0.12;
  for (const y of [28, 40, 52]) add(new THREE.CylinderGeometry(8.4 + y * 0.012, 8 + y * 0.012, 3.4, 18), stripe, -2.5 - (y - 12) * 0.13, y, 0).rotation.z = 0.12;
}

/** A pair of trainers, or paws, and the dark patch under whichever is coming down. */
export class Shoes {
  readonly group = new THREE.Group();
  private readonly pair: THREE.Group[] = [];
  private readonly shadows: THREE.Mesh[] = [];
  /** How hard the ground is shaking right now, 0 to 1. */
  shake = 0;
  private readonly foot: { long: number; wide: number };

  constructor(paw = false) {
    this.foot = paw ? PAW : SHOE;
    const plain = (color: string) => new THREE.MeshLambertMaterial({ color, flatShading: true });
    const L = SHOE.long * 2;
    const W = SHOE.wide * 2;
    for (const side of [1, -1]) {
      const g = new THREE.Group();
      const add = (geo: THREE.BufferGeometry, color: string, x: number, y: number, z = 0) => {
        const m = new THREE.Mesh(geo, plain(color));
        m.position.set(x, y, z);
        g.add(m);
        return m;
      };
      if (paw) foreleg(g);
      // A sole with a waist and a round toe.
      if (!paw) {
        const outline = new THREE.Shape();
        outline.moveTo(-L * 0.47, -W * 0.3);
        outline.quadraticCurveTo(-L * 0.52, W * 0.38, -L * 0.36, W * 0.38);
        outline.quadraticCurveTo(-L * 0.05, W * 0.26, L * 0.2, W * 0.46);
        outline.quadraticCurveTo(L * 0.5, W * 0.48, L * 0.5, W * 0.05);
        outline.quadraticCurveTo(L * 0.48, -W * 0.42, L * 0.2, -W * 0.46);
        outline.quadraticCurveTo(-L * 0.05, -W * 0.38, -L * 0.36, -W * 0.42);
        outline.quadraticCurveTo(-L * 0.45, -W * 0.42, -L * 0.47, -W * 0.3);
        const slab = (h: number, grow: number) => new THREE.ExtrudeGeometry(outline, { depth: h, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.4, bevelSegments: 2, curveSegments: 10 }).rotateX(-Math.PI / 2).scale(grow, 1, grow);
        add(slab(3, 1), '#fbfaf5', 0, 0.4);
        add(slab(0.6, 1.01), '#c92a30', 0, 2.2);
        add(slab(3.5, 0.93), '#2c5aa8', 0, 4);
        add(new RoundedBoxGeometry(L * 0.52, 9, W * 0.74, 4, 3.4), '#2c5aa8', -L * 0.17, 10.5);
        add(new THREE.SphereGeometry(W * 0.4, 16, 10).scale(1.35, 0.42, 1), '#fbfaf5', L * 0.27, 7.4);
        const tongue = add(new RoundedBoxGeometry(L * 0.32, 2, W * 0.4, 3, 0.9), '#fbfaf5', L * 0.08, 12);
        tongue.rotation.z = -0.52;
        for (let k = 0; k < 4; k++) add(new THREE.CapsuleGeometry(0.55, W * 0.5, 3, 6).rotateX(Math.PI / 2), '#ffffff', L * (0.01 + k * 0.055), 14.6 - k * 1.5);
        add(new THREE.CylinderGeometry(W * 0.29, W * 0.31, 9, 18), '#f4f1e6', -L * 0.2, 18);
        add(new THREE.CylinderGeometry(W * 0.44, W * 0.47, 26, 20), '#35507e', -L * 0.2, 34);
        add(new THREE.CylinderGeometry(W * 0.48, W * 0.48, 2.2, 20), '#466596', -L * 0.2, 22);
        add(new THREE.CylinderGeometry(W * 0.44, W * 0.44, 0.4, 20), '#8fa6cc', -L * 0.2, 47.2);
      }
      g.scale.z = side;
      g.visible = false;
      this.pair.push(g);
      const dark = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1a1420', transparent: true, depthWrite: false }));
      dark.visible = false;
      dark.renderOrder = 1;
      this.shadows.push(dark);
      this.group.add(g, dark);
    }
  }

  /** The time is the world's, a little ahead of its last step. */
  update(steps: readonly Step[], time: number): void {
    this.shake = 0;
    for (const k of [0, 1]) {
      const s = steps.find((q) => q.left === (k === 0) && time < q.at + STANDS + 0.55);
      const shoe = this.pair[k];
      const dark = this.shadows[k];
      const t = s ? time - s.at : -99;
      shoe.visible = t > -0.55;
      dark.visible = t > -WARNING && t < STANDS + 0.5;
      if (!s) continue;
      if (Math.abs(t) < 0.5 && t >= 0) this.shake = Math.max(this.shake, 1 - t / 0.5);
      // Down fast, up again a bit slower.
      const lift = t < 0 ? (-t / 0.55) ** 1.6 * 95 : t > STANDS ? ((t - STANDS) / 0.55) ** 1.8 * 95 : 0;
      shoe.position.set(s.x, lift, s.y);
      shoe.rotation.set(0, -s.h, t > STANDS ? -Math.min(0.5, (t - STANDS) * 0.9) : t < 0 ? Math.min(0.25, -t * 0.5) : 0, 'YXZ');
      const near = Math.min(1, Math.max(0, 1 + t / WARNING));
      dark.position.set(s.x, 0.35, s.y);
      dark.rotation.y = -s.h;
      const wide = 1.5 - near * 0.42;
      dark.scale.set(this.foot.long * wide, 1, this.foot.wide * wide);
      (dark.material as THREE.MeshBasicMaterial).opacity = t > STANDS ? 0.45 * (1 - (t - STANDS) / 0.5) : 0.15 + near * 0.4;
    }
  }
}
