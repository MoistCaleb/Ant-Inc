import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BugKind, Bugs } from '../sim/bugs';
import type { World } from '../sim/world';
import { AntBatch, antGeometry, part, stick } from './ants';
import { groundHeight } from './terrain';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const col = (c: string) => new THREE.Color(c);
const ball = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, c: string) =>
  part(new THREE.IcosahedronGeometry(r, 1).scale(sx, sy, sz).translate(x, y, z), col(c));
const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) =>
  part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col(c));

/** Jointed legs down both sides, stepping in turn. */
function legs(xs: number[], spread: number, high: number, reach: number, thick: number, c: string, from = 0.2): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1])
    xs.forEach((x, k) => {
      const phase = (k + (side > 0 ? 1 : 0)) % 2 ? Math.PI : 0;
      const lean = (0.5 - k / Math.max(1, xs.length - 1)) * reach;
      const hip = v(x, from + high * 0.25, side * spread * 0.18);
      const knee = v(x + lean * 0.5, high, side * spread * 0.6);
      const foot = v(x + lean, 0, side * spread);
      const swing = (_x: number, _y: number, z: number): [number, number] => [phase, Math.max(0, (Math.abs(z) / spread - 0.2) / 0.8)];
      out.push(part(stick(hip, knee, thick), col(c), swing), part(stick(knee, foot, thick * 0.8), col(c), swing));
    });
  return out;
}
const jaws = (x: number, y: number, size: number, c = '#1d1512') =>
  [-1, 1].flatMap((s) => [
    part(stick(v(x, y, s * size * 0.35), v(x + size * 0.7, y, s * size * 0.55), size * 0.13), col(c)),
    part(stick(v(x + size * 0.7, y, s * size * 0.55), v(x + size * 1.2, y, s * size * 0.08), size * 0.1), col(c)),
  ]);
const eyes = (x: number, y: number, z: number, r: number, c = '#0d0b0a') => [-1, 1].map((s) => ball(r, 1, 1, 1, x, y, s * z, c));

function spider(body: string, legColor: string, mark: string): THREE.BufferGeometry[] {
  return [
    ball(0.62, 1.2, 0.85, 1, -0.75, 0.75, 0, body), ball(0.4, 1.1, 0.75, 1, 0.12, 0.62, 0, body), ball(0.3, 1.3, 0.4, 0.5, -0.8, 1.18, 0, mark),
    ...legs([0.35, 0.18, 0, -0.18], 1.7, 1.25, 1.9, 0.07, legColor, 0.45), ...jaws(0.45, 0.5, 0.35),
    ...eyes(0.5, 0.78, 0.12, 0.09, '#f4f0d8'), ...eyes(0.42, 0.88, 0.2, 0.06, '#f4f0d8'),
  ];
}

/** Every bug, facing +x, standing on y = 0. Drawn at the size below. */
const SHAPES: Record<BugKind, { size: number; build: () => THREE.BufferGeometry[] }> = {
  headhunter: { size: 1.5, build: () => spider('#7b2f4f', '#4a1d31', '#e7c06a') },
  hiddenfee: {
    size: 1,
    build: () => [
      part(new THREE.ConeGeometry(3.1, 0.7, 14, 1, true).rotateX(Math.PI).translate(0, 0.42, 0), col('#8f5f36')),
      part(new THREE.TorusGeometry(3.1, 0.32, 4, 14).rotateX(Math.PI / 2).translate(0, 0.62, 0), col('#b98550')),
      part(new THREE.CircleGeometry(1.7, 12).rotateX(-Math.PI / 2).translate(0, 0.32, 0), col('#3a2213')),
      ball(0.7, 1.2, 0.7, 1.1, -0.2, 0.55, 0, '#a58a63'), ...jaws(0.45, 0.75, 1.25, '#5a2412'), ...eyes(0.4, 0.95, 0.4, 0.12),
    ],
  },
  auditor: {
    size: 1.55,
    build: () => [
      ball(1, 1.45, 0.75, 1, -0.55, 0.75, 0, '#1f4d44'), box(2.4, 0.05, 0.05, -0.55, 1.5, 0, '#0c211d'), ball(0.6, 0.8, 0.7, 1.1, 0.95, 0.65, 0, '#17382f'),
      ball(0.38, 1.1, 0.8, 1, 1.45, 0.58, 0, '#122a25'), ...legs([0.8, 0, -0.8], 1.8, 0.8, 1.6, 0.09, '#0f1d1a', 0.35), ...jaws(1.7, 0.5, 0.5), ...eyes(1.6, 0.75, 0.28, 0.1, '#f2c84b'),
    ],
  },
  fasttrack: {
    size: 1.15,
    build: () => [
      ball(0.8, 1.6, 0.6, 0.85, -0.5, 0.95, 0, '#1a8f7a'), ...[-0.9, -0.1].flatMap((x) => [-1, 1].map((s) => ball(0.16, 1.5, 0.5, 1, x, 1.36, s * 0.32, '#f4e38a'))),
      ball(0.42, 0.9, 0.8, 0.9, 0.75, 0.9, 0, '#c0492c'), ball(0.4, 0.8, 0.8, 1.2, 1.2, 0.9, 0, '#1a8f7a'), ...eyes(1.3, 1.05, 0.42, 0.2, '#14110f'),
      ...legs([0.7, 0, -0.6], 2.2, 1.1, 2.2, 0.055, '#7a3320', 0.6), ...jaws(1.45, 0.75, 0.55, '#f1e6c8'),
    ],
  },
  identity: {
    size: 1.3,
    build: () => [
      ball(0.8, 1.5, 0.6, 0.8, -0.3, 0.7, 0, '#6b3a22'), ball(0.28, 1.6, 0.8, 0.8, 1.1, 0.75, 0, '#4d2716'), ...eyes(1.2, 0.88, 0.2, 0.08),
      part(stick(v(1.45, 0.72, 0), v(1.3, 0.3, 0), 0.07), col('#1d1512')), ...legs([0.6, 0, -0.6], 1.7, 1, 1.5, 0.06, '#3b1f12', 0.4),
      // The pile of former employees.
      ...[[-0.9, 1.25, 0.3, 0.4], [-0.3, 1.4, -0.35, 1.9], [-0.7, 1.75, -0.1, 3.4], [0.05, 1.5, 0.35, 5], [-0.35, 2.05, 0.15, 2.6], [-1.2, 1.45, -0.35, 0.9]].map(([x, y, z, a]) =>
        still(antGeometry(0).scale(0.95, 0.95, 0.95).rotateX(a).rotateY(a * 1.7).translate(x, y, z))),
    ],
  },
  consultant: {
    size: 1.15,
    build: () => [
      ...[0, 1, 2, 3, 4, 5].map((k) => ball(0.55 - Math.abs(k - 2.5) * 0.05, 0.85, 0.85, 1, 1 - k * 0.55, 0.5, 0, k % 2 ? '#e58ba0' : '#efa7b6')),
      ball(0.36, 1, 1, 1, 1.45, 0.5, 0, '#4a2a30'), ...eyes(1.7, 0.62, 0.17, 0.07, '#ffffff'),
      // Briefcase and lanyard.
      box(0.5, 0.4, 0.14, 1.6, 0.25, 0.55, '#5b3a22'), box(0.18, 0.08, 0.06, 1.6, 0.49, 0.55, '#2a1a10'), ...legs([0.9, 0.5, 0.1, -0.7, -1.1], 0.55, 0.3, 0.1, 0.05, '#b86577', 0.15),
    ],
  },
  spy: {
    size: 1.25,
    // Eight legs, but the front pair is held up like antennae.
    build: () => [
      antGeometry(1), part(stick(v(0.2, 0.3, 0.1), v(0.62, 0.62, 0.26), 0.022), col('#2c120d')), part(stick(v(0.2, 0.3, -0.1), v(0.62, 0.62, -0.26), 0.022), col('#2c120d')),
      ...eyes(0.55, 0.38, 0.08, 0.05, '#e9f7ff'), box(0.3, 0.05, 0.4, 0.4, 0.5, 0, '#15110e'), box(0.2, 0.14, 0.26, 0.38, 0.56, 0, '#15110e'),
    ],
  },
  downsizer: {
    size: 1.2,
    build: () => [
      ball(0.45, 1.3, 0.9, 0.9, -0.5, 0.6, 0, '#d9a441'), ball(0.45, 0.9, 1.1, 1, 0.15, 0.78, 0, '#8c5a2b'), ball(0.28, 0.9, 1, 1.2, 0.6, 0.65, 0, '#8c5a2b'), ...eyes(0.68, 0.72, 0.24, 0.17, '#7d1220'),
      // Wings beat fast: a big swing on a flat blade.
      ...[-1, 1].map((s) => part(new THREE.CircleGeometry(0.62, 7).scale(1.4, 0.62, 1).rotateX(-Math.PI / 2).translate(-0.55, 1.12, s * 0.62), col('#e4eef2'), (_x, _y, z) => [7, Math.abs(z) * 0.9])),
      ...legs([0.3, 0.1, -0.1], 0.7, 0.5, 0.6, 0.03, '#4a2c14', 0.4),
    ],
  },
  redtape: {
    size: 1.25,
    build: () => [
      ...Array.from({ length: 11 }, (_, k) => ball(0.52, 0.85, 0.55, 1, 1.4 - k * 0.72, 0.5, 0, k % 2 ? '#c4261d' : '#e0402f')),
      ball(0.5, 1, 0.7, 1.1, 2, 0.52, 0, '#8d140d'), ...jaws(2.3, 0.45, 0.8), ...eyes(2.25, 0.72, 0.3, 0.09), ...legs(Array.from({ length: 11 }, (_, k) => 1.4 - k * 0.72), 1.35, 0.6, 0.3, 0.06, '#f0a02c', 0.35),
      ...[-1, 1].map((s) => part(stick(v(2.3, 0.6, s * 0.2), v(3.4, 1, s * 0.9), 0.04), col('#f0a02c'))),
    ],
  },
  landlord: {
    size: 5.2,
    build: () => [
      ...spider('#6d6256', '#4b423a', '#d8cbb4'), part(new THREE.CylinderGeometry(0.42, 0.42, 0.07, 12).translate(0.1, 1, 0), col('#15110e')),
      part(new THREE.CylinderGeometry(0.27, 0.25, 0.5, 12).translate(0.1, 1.26, 0), col('#15110e')), part(new THREE.CylinderGeometry(0.275, 0.275, 0.1, 12).translate(0.1, 1.09, 0), col('#d8324a')),
    ],
  },
};
/** Stops the legs of the dead from walking. */
function still(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const leg = g.getAttribute('aLeg');
  for (let i = 0; i < leg.count; i++) leg.setXY(i, 0, 0);
  return g;
}

export class Beasts {
  readonly group = new THREE.Group();
  private readonly batches = new Map<BugKind, AntBatch>();

  constructor() {
    for (const [id, shape] of Object.entries(SHAPES) as [BugKind, (typeof SHAPES)[BugKind]][]) {
      const b = new AntBatch(6, id !== 'hiddenfee', mergeGeometries(shape.build())!);
      this.batches.set(id, b);
      this.group.add(b.group);
    }
  }

  update(world: World, bugs: Bugs | undefined, alpha: number, time: number): void {
    for (const [id, batch] of this.batches) {
      let n = 0;
      for (const b of bugs?.list ?? []) {
        if (b.type.id !== id || n >= batch.max || !world.isKnown(b.x, b.y)) continue;
        const x = b.px + (b.x - b.px) * alpha;
        const z = b.py + (b.y - b.py) * alpha;
        const y = groundHeight(x, z) + b.lift;
        const ahead = groundHeight(x + Math.cos(b.h) * 2, z + Math.sin(b.h) * 2) + b.lift - y;
        const grown = 1 + (id === 'identity' ? Math.min(12, b.meals) * 0.05 : 0);
        batch.t.set([x, y, z, b.h], n * 4);
        const phase = id === 'downsizer' ? time * 70 : id === 'hiddenfee' ? 0 : (batch.s[n * 4] + (Math.hypot(b.x - b.px, b.y - b.py) * 2.6) / SHAPES[id].size) % (Math.PI * 200);
        batch.s.set([phase, SHAPES[id].size * grown, 0, Math.atan2(ahead, 2)], n * 4);
        n++;
      }
      batch.commit(n, true);
      batch.group.visible = n > 0;
    }
  }
}
