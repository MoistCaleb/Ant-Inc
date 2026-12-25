import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BugKind, Bugs } from '../sim/bugs';
import type { World } from '../sim/world';
import { AntBatch, antGeometry, part, stick } from './ants';
import { anteater, parcels, roadster, saucer, termites, whale, cow, mite, rover, satellite, tenants, tourists, chairs, drone, interns, lawyers, parachute, printer, trolley, bus, convoy, copter, crane, duster, engine, blimp, cruise, freighter, holiday, house, hovercraft, jets, rig, riot, rushHour, summit, tanks } from './fleet';
import { human } from './people';
import { founder, kraken, lobby, mower, replyall, subscription, van } from './trouble';
import { heaps } from './heaps';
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

type Person = 'commuter' | 'jogger' | 'courier' | 'neighbour' | 'gardener' | 'inspector';
const PEOPLE: Person[] = ['commuter', 'jogger', 'courier', 'neighbour', 'gardener', 'inspector'];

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
  roach: {
    size: 1.7,
    build: () => [
      ball(1, 1.95, 0.5, 0.95, -0.5, 0.62, 0, '#b0692f'), ball(0.62, 0.9, 0.55, 1.35, 1.05, 0.72, 0, '#d39a55'), box(0.75, 0.06, 0.2, 1.05, 1.06, 0.3, '#4a2a14'), box(0.75, 0.06, 0.2, 1.05, 1.06, -0.3, '#4a2a14'),
      box(3, 0.04, 0.05, -0.8, 1.12, 0, '#6e3d18'), ball(0.34, 1, 0.8, 1, 1.68, 0.6, 0, '#8a4d20'), ...eyes(1.8, 0.72, 0.24, 0.1),
      ...[-1, 1].map((s) => part(stick(v(1.85, 0.75, s * 0.12), v(4.1, 1.5, s * 1.5), 0.03), col('#5a3216'))), ...legs([0.9, 0.1, -0.7], 1.75, 0.75, 2, 0.08, '#8a4d20', 0.3),
      // Tie and clipboard.
      box(0.1, 0.06, 0.24, 1.42, 1.02, 0, '#c4262e'), box(1.1, 0.06, 0.34, 0.75, 1.13, 0, '#c4262e'),
    ],
  },
  corner: { size: 1, build: () => [...web(), ...spider('#8c6b4a', '#57402b', '#e8d8b8').map((g) => g.scale(1.25, 1.25, 1.25).translate(0, 0.3, 0))] },
  upward: {
    size: 1.7,
    build: () => [
      ball(0.62, 1.15, 0.85, 1, -0.7, 0.66, 0, '#2b2a33'), box(0.75, 0.05, 0.16, -0.75, 1.17, 0, '#ffffff'), ball(0.55, 1, 0.85, 1.05, 0.3, 0.72, 0, '#3a3945'),
      // Those eyes.
      ...eyes(0.78, 0.86, 0.17, 0.2, '#0d1c1a'), ...eyes(0.94, 0.94, 0.14, 0.06, '#ffffff'), ...eyes(0.6, 1.02, 0.4, 0.11, '#0d1c1a'),
      ...[-1, 1].map((s) => ball(0.14, 1, 1.3, 0.8, 0.86, 0.5, s * 0.13, '#25c2a0')), ...legs([0.45, 0.22, 0, -0.22], 1.15, 0.7, 1.7, 0.1, '#2b2a33', 0.4),
      box(0.12, 0.3, 0.1, 0.72, 0.28, 0, '#c4262e'),
    ],
  },
  freelunch: {
    size: 1,
    build: () => [
      part(new THREE.CylinderGeometry(4.1, 4.4, 1.1, 8).translate(0, 0.55, 0), col('#f2f0ea')), part(new THREE.CylinderGeometry(2.6, 4, 0.9, 8).translate(0, 1.5, 0), col('#ffffff')),
      part(new THREE.CylinderGeometry(1.5, 1.5, 0.3, 16).translate(0, 2, 0), col('#d8324a')), part(new THREE.CylinderGeometry(0.95, 0.95, 0.36, 16).translate(0, 2.02, 0), col('#ffcf4a')),
      ...[0, 1, 2, 3].map((k) => part(new THREE.BoxGeometry(0.7, 0.85, 1.7).translate(4, 0.45, 0).rotateY((k * Math.PI) / 2), col('#241d1a'))),
      ...[0, 1, 2, 3].map((k) => part(new THREE.IcosahedronGeometry(0.5, 1).scale(1.4, 0.5, 1).translate(5, 0.2, 0.3).rotateY((k * Math.PI) / 2), col('#f2b632'))),
    ],
  },
  multitasker: {
    size: 1.45,
    build: () => {
      const xs = Array.from({ length: 15 }, (_, k) => 2.3 - k * 0.33);
      return [
        ball(0.5, 5.4, 0.62, 0.85, 0, 0.95, 0, '#d9b778'), ...[-0.2, 0, 0.2].map((z) => box(4.9, 0.05, 0.07, 0, 1.28 - Math.abs(z) * 0.2, z, '#5d4326')), ball(0.42, 1, 0.8, 1.1, 2.7, 0.95, 0, '#b98f4e'), ...eyes(2.9, 1.08, 0.3, 0.14),
        ...legs(xs, 2.5, 1.7, 2.4, 0.045, '#8f6a38', 0.75), ...jaws(2.95, 0.8, 0.55),
        ...[-1, 1].flatMap((s) => [part(stick(v(2.95, 1.1, s * 0.15), v(5.4, 1.9, s * 1.6), 0.03), col('#8f6a38')), part(stick(v(-2.6, 0.95, s * 0.15), v(-5.6, 1.6, s * 1.3), 0.035), col('#8f6a38'))]),
        // Four calls at once.
        ...[[1.5, 1.9], [0.3, -2], [-0.8, 2], [-1.7, -1.9]].map(([x, z]) => box(0.5, 0.06, 0.28, x, 1.62, z, '#1c1f24')),
      ];
    },
  },
  automation: {
    size: 1,
    build: () => {
      const cyl = (r0: number, r1: number, h: number, y: number, c: string, n = 40) => part(new THREE.CylinderGeometry(r0, r1, h, n).translate(0, y, 0), col(c));
      return [
        cyl(10.6, 10.9, 3.4, 2.7, '#30353d'), cyl(10.2, 10.6, 0.6, 4.6, '#444b55'), cyl(9.3, 9.3, 0.2, 4.95, '#59626f'), cyl(3.1, 3.3, 1.7, 5.7, '#21252b', 24), cyl(3.1, 3.1, 0.15, 6.6, '#59626f', 24),
        // A bumper right across the front, and a slot that eats.
        part(new THREE.CylinderGeometry(11.5, 11.5, 2.1, 30, 1, true, Math.PI * 0.12, Math.PI * 0.76).translate(0, 2.5, 0), col('#c4262e')),
        part(new THREE.CylinderGeometry(11.55, 11.55, 0.5, 30, 1, true, Math.PI * 0.12, Math.PI * 0.76).translate(0, 3.8, 0), col('#15171a')), box(3.4, 0.9, 15, 7.2, 0.5, 0, '#0c0d0f'),
        // Two calm green lights.
        ...[-1, 1].map((s) => ball(0.8, 0.6, 0.35, 1, 7.4, 5.1, s * 2.6, '#7dffb0')), box(0.7, 0.2, 3.2, 5, 5.05, 0, '#7dffb0'),
        // Side brushes.
        ...[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].map((k) => {
          const a = (k / 5) * Math.PI * 2;
          return part(stick(v(8.4, 0.5, s * 6.6), v(8.4 + Math.cos(a) * 4, 0.15, s * 6.6 + Math.sin(a) * 4), 0.13), col('#ffc81f'));
        })),
        // Name badge.
        box(2.4, 0.12, 5, -6.4, 5.05, 0, '#ffffff'), box(0.7, 0.14, 5, -5.5, 5.06, 0, '#1f4e8c'),
      ];
    },
  },
  papertrail: {
    size: 1.7,
    build: () => [
      ...Array.from({ length: 9 }, (_, k) => ball(0.62 - k * 0.055, 0.8, 0.5, 1.15, 1 - k * 0.42, 0.45, 0, k % 2 ? '#aebcc6' : '#cfdae0')), ball(0.42, 0.8, 0.7, 1.1, 1.42, 0.45, 0, '#8fa1ad'), ...eyes(1.62, 0.55, 0.28, 0.08),
      ...[-1, 1].map((s) => part(stick(v(1.6, 0.5, s * 0.2), v(3.8, 0.8, s * 1.4), 0.03), col('#8fa1ad'))), ...[-1, 0, 1].map((s) => part(stick(v(-2.5, 0.4, s * 0.08), v(-4.4, 0.5, s * 1), 0.03), col('#8fa1ad'))),
      ...legs([0.9, 0.5, 0.1], 0.95, 0.4, 0.7, 0.05, '#8fa1ad', 0.25), box(1.1, 0.03, 0.8, -1, 0.82, 0, '#fffdf2'),
    ],
  },
  moonlighter: {
    size: 1.7,
    build: () => [
      ball(0.36, 2.6, 0.8, 0.8, -0.2, 0.6, 0, '#8d7258'), ball(0.3, 1, 0.9, 1, 0.95, 0.68, 0, '#b69a7a'), ...eyes(1.1, 0.75, 0.2, 0.1),
      ...[-1, 1].flatMap((s) => [[0.15, '#d8c7a6'], [-0.95, '#a04e2c']].map(([x, c]) => part(new THREE.CircleGeometry(0.85, 7).scale(0.95, 1.05, 1).rotateX(-Math.PI / 2).translate(x as number, 0.95, s * 0.85), col(c as string), (_x, _y, z) => [3.1, Math.abs(z) * 0.75]))),
      ...[-1, 1].map((s) => part(stick(v(1.1, 0.8, s * 0.1), v(2, 1.3, s * 0.7), 0.03), col('#6d563f'))), ...legs([0.4, 0.2, 0], 0.7, 0.35, 0.6, 0.03, '#6d563f', 0.35),
    ],
  },
  vested: {
    size: 1.7,
    build: () => [
      ball(0.9, 1.45, 0.85, 0.95, -0.7, 0.85, 0, '#6d2f1c'), ...[-0.4, -0.13, 0.13, 0.4].map((z) => box(2, 0.05, 0.06, -0.7, 1.6 - Math.abs(z) * 0.3, z, '#3c170c')), ball(0.55, 1.1, 0.85, 1, 0.75, 0.8, 0, '#552312'), ball(0.32, 1, 1, 1, 1.35, 0.8, 0, '#3c170c'),
      part(stick(v(1.5, 0.8, 0), v(2.5, 0.35, 0), 0.11), col('#3c170c')), ...[-1, 1].map((s) => part(stick(v(2, 0.6, s * 0.08), v(2.5, 1, s * 0.55), 0.04), col('#3c170c'))), ...eyes(1.5, 0.98, 0.24, 0.08, '#f2c84b'), ...legs([0.7, 0, -0.8], 1.45, 0.75, 1.5, 0.1, '#3c170c', 0.35),
      // The vest.
      box(0.7, 0.75, 1.22, 0.75, 0.86, 0, '#1f4e8c'), box(0.72, 0.6, 0.1, 0.76, 0.95, 0, '#ffffff'),
    ],
  },
  handcuffs: {
    size: 1,
    build: () => [
      box(13, 0.9, 7, 0, 0.45, 0, '#d9b17a'), box(0.35, 0.35, 5.6, -4.8, 1.5, 0, '#c2c8cc'), ...[-1, 1].map((s) => box(5.2, 0.35, 0.35, -2.3, 1.5, s * 2.7, '#c2c8cc')),
      ...[-1, 1].map((s) => part(new THREE.CylinderGeometry(0.75, 0.75, 1.7, 9).rotateX(Math.PI / 2).translate(0.2, 1.3, s * 1.9), col('#9aa2a8'))), box(2.4, 0.3, 2.2, 3, 1.1, 0, '#b98f35'),
      part(new THREE.CylinderGeometry(1.4, 1.4, 1.2, 3).translate(3, 1.8, 0), col('#ffc93d')), box(2.6, 0.06, 4.6, -5, 0.94, 0, '#c4262e'), part(stick(v(-4.8, 1.6, 0), v(2, 1.7, 0), 0.12), col('#9aa2a8')),
    ],
  },
  ratrace: {
    size: 1,
    build: () => [
      ball(4, 1.6, 0.95, 1, -2, 4, 0, '#8e8a88'), ball(2.6, 1.35, 0.95, 0.95, 4.6, 4, 0, '#9a9694'), ball(0.6, 1, 1, 1, 8.1, 3.6, 0, '#e39aa0'), ...eyes(6.4, 5, 1.6, 0.5),
      ...[-1, 1].flatMap((s) => [part(new THREE.CylinderGeometry(1.7, 1.7, 0.4, 14).rotateZ(Math.PI / 2).translate(3.4, 7, s * 2), col('#8e8a88')), part(new THREE.CylinderGeometry(1.2, 1.2, 0.45, 14).rotateZ(Math.PI / 2).translate(3.45, 7, s * 2), col('#e39aa0'))]),
      ...[-1, 1].flatMap((s) => [-0.3, 0, 0.3].map((a) => part(stick(v(7.6, 3.5, s * 0.5), v(8, 3.7 + a * 2, s * 4), 0.05), col('#f4f1ee')))),
      ...[0, 1, 2, 3, 4, 5].map((k) => part(stick(v(-7.8 - k * 1.7, 2 - k * 0.25, Math.sin(k) * 1.2), v(-9.5 - k * 1.7, 1.75 - k * 0.25, Math.sin(k + 1) * 1.2), 0.4 - k * 0.05), col('#e39aa0'))), ...legs([3.6, -4.4], 3, 1.8, 2.4, 0.7, '#e39aa0', 2),
      // Running number.
      box(4, 2.6, 0.2, -2, 4.6, 4, '#ffffff'), box(4, 2.6, 0.2, -2, 4.6, -4, '#ffffff'), box(1.2, 1.5, 0.25, -2, 4.5, 4.05, '#c4262e'), box(1.2, 1.5, 0.25, -2, 4.5, -4.05, '#c4262e'),
    ],
  },
  chairman: { size: 1, build: () => cat() },
  rush: { size: 1, build: rushHour },
  bus: { size: 1, build: bus },
  riot: { size: 1, build: () => riot() },
  security: { size: 1, build: () => riot('#5b5148', '#d8891f') },
  engine: { size: 1, build: engine },
  copter: { size: 1, build: copter },
  mayor: { size: 1, build: crane },
  holiday: { size: 0.75, build: holiday },
  rig: { size: 0.75, build: rig },
  convoy: { size: 0.75, build: convoy },
  tanks: { size: 0.8, build: tanks },
  duster: { size: 0.85, build: duster },
  president: { size: 1, build: house },
  cruise: { size: 0.8, build: cruise },
  freighter: { size: 0.8, build: freighter },
  hovercraft: { size: 0.85, build: hovercraft },
  jets: { size: 0.75, build: jets },
  blimp: { size: 0.95, build: blimp },
  summit: { size: 1, build: summit },
  trolley: { size: 1, build: trolley },
  interns: { size: 1.05, build: interns },
  chairs: { size: 0.9, build: chairs },
  lawyers: { size: 0.95, build: lawyers },
  printer: { size: 0.95, build: printer },
  drone: { size: 0.95, build: drone },
  chute: { size: 1, build: parachute },
  cow: { size: 0.85, build: cow },
  tourists: { size: 0.95, build: tourists },
  mower: { size: 1, build: mower },
  startup: { size: 1.6, build: founder },
  subscription: { size: 5, build: subscription },
  van: { size: 1, build: van },
  lobby: { size: 1, build: lobby },
  kraken: { size: 1, build: kraken },
  replyall: { size: 1, build: replyall },
  tenants: { size: 0.95, build: tenants },
  rover: { size: 0.9, build: rover },
  satellite: { size: 1, build: satellite },
  cheese: { size: 1, build: mite },
  whale: { size: 1, build: whale },
  roadster: { size: 1, build: roadster },
  termites: { size: 0.9, build: termites },
  saucer: { size: 0.95, build: saucer },
  parcels: { size: 1, build: parcels },
  anteater: { size: 1, build: anteater },
  ...(Object.fromEntries(PEOPLE.map((id) => [id, { size: 4.6, build: () => human(id, false) }])) as Record<Person, { size: number; build: () => THREE.BufferGeometry[] }>),
  agency: {
    size: 1,
    build: () => {
      const wheel = (x: number, z: number) => part(new THREE.CylinderGeometry(2.7, 2.7, 1.8, 14).rotateX(Math.PI / 2).translate(x, 2.7, z), col('#17181b'));
      return [
        box(24, 14, 14, -4, 10.4, 0, '#f4d21f'), box(8, 9, 13.6, 12, 7.8, 0, '#f4d21f'), box(24.1, 2.4, 14.2, -4, 7, 0, '#17181b'), box(0.6, 4.6, 11.6, 15.6, 10, 0, '#28353f'), box(4.4, 4, 13.8, 11.6, 10, 0, '#28353f'),
        ...[-11, -5, 11].flatMap((x) => [wheel(x, 6.6), wheel(x, -6.6)]), box(0.8, 1.6, 13.4, 16.2, 4, 0, '#6a6f75'), ...[-1, 1].map((k) => box(0.5, 1.6, 2.4, 16.2, 6.6, k * 4.8, '#fff6cf')),
        // The tank, the nozzle, and a very large ant on its back.
        part(new THREE.CylinderGeometry(3.4, 3.4, 13, 16).rotateZ(Math.PI / 2).translate(-7, 20.6, 0), col('#c9ced1')), part(new THREE.CylinderGeometry(1.4, 2, 3, 10).translate(4, 18.8, 0), col('#6a6f75')), part(stick(v(4, 20.4, 0), v(10.5, 22.2, 0), 0.7), col('#c4262e')),
        ...[-1, 1].flatMap((k) => [part(new THREE.CylinderGeometry(4.6, 4.6, 0.3, 24).rotateX(Math.PI / 2).translate(-5, 13.4, k * 7.15), col('#ffffff')), still(antGeometry(0).scale(5.4, 5.4, 5.4).rotateX(k * Math.PI / 2).translate(-5, 13.4, k * 7.5)), part(new THREE.BoxGeometry(9.6, 1, 0.5).rotateZ(0.75).translate(-5, 13.4, k * 9.2), col('#c4262e'))]),
      ];
    },
  },
};
/** Big, orange, and in charge. */
function cat(asleep = false): THREE.BufferGeometry[] {
  const [fur, dark, pale] = ['#d98a3a', '#b2622a', '#fff0dc'];
  const smooth = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, c: string) => part(new THREE.IcosahedronGeometry(r, 2).scale(sx, sy, sz).translate(x, y, z), col(c));
  return [
    smooth(9, 2, 0.95, 0.92, -3, 17, 0, fur), smooth(7, 1.5, 0.75, 0.85, -2, 13.5, 0, pale), ...[-13, -7, -1, 5].map((x) => part(new THREE.TorusGeometry(8.1 - Math.abs(x + 3) * 0.1, 1, 5, 18, Math.PI).rotateY(Math.PI / 2).translate(x, 17.4, 0), col(dark))),
    smooth(7.2, 1, 0.92, 1.05, 17, 25, 0, fur), smooth(3.6, 1, 0.75, 1.2, 22.4, 22.6, 0, pale), smooth(0.9, 0.8, 0.7, 1.2, 25.8, 23.9, 0, '#e08a8a'),
    ...[-1, 1].flatMap((s) => [
      part(new THREE.ConeGeometry(2.9, 6, 4).rotateX(s * 0.18).translate(16, 33, s * 4.6), col(fur)), part(new THREE.ConeGeometry(1.7, 4, 4).rotateX(s * 0.18).translate(16.8, 32.4, s * 4.6), col('#e8a59a')),
      ...(asleep ? [smooth(1.6, 0.6, 1.1, 1, 23, 27, s * 3, fur), box(0.4, 0.45, 2.9, 24, 26.5, s * 3, '#15110e')] : [smooth(1.6, 0.6, 1.1, 1, 23, 27, s * 3, '#d9e86a'), smooth(0.95, 0.5, 1.45, 0.5, 23.7, 27, s * 3, '#15110e')]),
      ...[-0.5, 0, 0.5].map((a) => part(stick(v(24, 22.6, s * 2.4), v(24.5, 22.8 + a * 5, s * 12), 0.1), col('#ffffff'))),
      box(4, 0.7, 0.8, 15, 32 - 0.4, s * 1.8, dark),
    ]),
    // Legs that walk, in white socks.
    ...[8, -13].flatMap((x, k) => [-1, 1].flatMap((s) => {
      const swing = (_x: number, y: number): [number, number] => [(k + (s > 0 ? 1 : 0)) % 2 ? Math.PI : 0, Math.max(0, 1 - y / 13)];
      return [part(new THREE.CylinderGeometry(3.3, 2.4, 12, 10).translate(x, 9, s * 4.6), col(fur), swing), part(new THREE.IcosahedronGeometry(2.8, 1).scale(1.35, 0.75, 1).translate(x + 1, 2, s * 4.6), col(pale), swing)];
    })),
    // A tail with an opinion.
    ...[0, 1, 2, 3, 4, 5, 6].map((k) => part(stick(v(-19 - k * 2.2, 19 + k * k * 0.42, Math.sin(k * 0.7) * 2), v(-21.2 - k * 2.2, 19 + (k + 1) ** 2 * 0.42, Math.sin((k + 1) * 0.7) * 2), 1.7 - k * 0.08), col(k % 2 ? dark : fur))),
    // Collar and tie.
    part(new THREE.TorusGeometry(5.6, 0.9, 6, 20).rotateY(Math.PI / 2).rotateZ(-0.5).translate(12.4, 20.4, 0), col('#ffffff')), part(new THREE.ConeGeometry(2, 9, 4).rotateX(Math.PI).rotateZ(0.25).translate(18.2, 14.4, 0), col('#1f3b73')),
  ];
}

/** Threads strung from post to post, all the way round. */
function web(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const thread = (a: THREE.Vector3, b: THREE.Vector3, r = 0.035) => out.push(part(stick(a, b, r), col('#fffdf4')));
  const post = (k: number, f: number) => {
    const a = (k / 9) * Math.PI * 2;
    const r = (k % 2 ? 5.6 : 4.6) * f;
    return v(Math.cos(a) * r, 0.1 + f * f * (k % 3 ? 1.5 : 0.5), Math.sin(a) * r);
  };
  for (let k = 0; k < 9; k++) {
    thread(v(0, 0.35, 0), post(k, 1), 0.05);
    for (const f of [0.3, 0.5, 0.7, 0.88]) thread(post(k, f), post((k + 1) % 9, f));
  }
  // Two who came to ask about the vacancy.
  for (const [x, z] of [[2.6, 1.6], [-1.2, -3]]) out.push(ball(0.5, 1.7, 0.8, 0.8, x, 0.95, z, '#fbf8ec'));
  return out;
}

/** Stops the legs of the dead from walking. */
function still(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const leg = g.getAttribute('aLeg');
  for (let i = 0; i < leg.count; i++) leg.setXY(i, 0, 0);
  return g;
}

export class Beasts {
  readonly group = new THREE.Group();
  private readonly batches = new Map<BugKind, AntBatch>();

  /** People with their arms in the air: running, or on their way home with us. */
  private readonly panic = new Map(PEOPLE.map((id) => [id as BugKind, new AntBatch(24, true, mergeGeometries(human(id, true))!)]));
  /** The Chairman with its eyes shut. */
  private readonly nap = new AntBatch(1, true, mergeGeometries(cat(true))!);

  constructor() {
    this.group.add(this.nap.group, ...[...this.panic.values()].map((b) => b.group));
    this.nap.group.visible = false;
    for (const [id, shape] of Object.entries(SHAPES) as [BugKind, (typeof SHAPES)[BugKind]][]) {
      const b = new AntBatch(14, id !== 'hiddenfee' && id !== 'corner', mergeGeometries(shape.build())!);
      this.batches.set(id, b);
      this.group.add(b.group);
    }
  }

  /** Everybody who has noticed, and everybody being carried off, feet first and kicking. */
  private updatePanic(world: World, bugs: Bugs | undefined, alpha: number, time: number): void {
    for (const [id, batch] of this.panic) {
      const { size } = SHAPES[id];
      let n = 0;
      const put = (x: number, y: number, z: number, h: number, phase: number, pitch: number) => {
        if (n >= batch.max) return;
        batch.t.set([x, y, z, h], n * 4);
        batch.s.set([phase, size, 0, pitch], n * 4);
        n++;
      };
      for (const b of bugs?.list ?? []) if (b.type.id === id && b.scared && world.isKnown(b.x, b.y)) put(b.px + (b.x - b.px) * alpha, 0, b.py + (b.y - b.py) * alpha, b.h, (time * (b.puff > 0 ? 15 : 7) + b.id) % 6.283, b.puff > 0 ? -0.12 : -0.35);
      world.hauls.forEach((g, k) => {
        if (g.who !== id) return;
        const x = g.px + (g.x - g.px) * alpha;
        const z = g.py + (g.y - g.py) * alpha;
        const bob = Math.sin(time * 9 + k) * 0.12;
        put(x + Math.cos(g.h) * size, groundHeight(x, z) + (g.moving ? 2.6 : 1.2) + bob, z + Math.sin(g.h) * size, g.h, (time * 13 + k) % 6.283, Math.PI / 2 + bob * 0.3);
      });
      batch.commit(n, true);
      batch.group.visible = n > 0;
    }
  }

  update(world: World, bugs: Bugs | undefined, alpha: number, time: number): void {
    this.nap.group.visible = false;
    this.updatePanic(world, bugs, alpha, time);
    for (const [id, awake] of this.batches) {
      const asleep = id === 'chairman' && !!bugs?.list.some((b) => b.asleep);
      const batch = asleep ? this.nap : awake;
      if (asleep) awake.group.visible = false;
      let n = 0;
      for (const b of bugs?.list ?? []) {
        if (b.type.id !== id || (b.type.person && b.scared) || n >= batch.max || !world.isKnown(b.x, b.y)) continue;
        const x = b.px + (b.x - b.px) * alpha;
        const z = b.py + (b.y - b.py) * alpha;
        // Small ones climb over the food, like us. Anything with wheels goes through it.
        const climbs = b.type.speed > 0 && (b.type.radius <= 5 || id === 'subscription');
        const [ax, az] = [x + Math.cos(b.h) * 2, z + Math.sin(b.h) * 2];
        const y = groundHeight(x, z) + (climbs ? heaps.at(x, z) : 0) + (b.lift < 0 ? b.lift * 2.2 : b.lift);
        const ahead = groundHeight(ax, az) + (climbs ? heaps.at(ax, az) : 0) + (b.lift < 0 ? b.lift * 2.2 : b.lift) - y;
        const grown = 1 + (id === 'identity' ? Math.min(12, b.meals) * 0.05 : 0);
        // Curled up on the floor, breathing.
        const drop = b.asleep ? 9.5 + Math.sin(time * 1.6) * 0.35 : 0;
        batch.t.set([x, y - drop, z, id === 'freelunch' ? 0.4 : b.h], n * 4);
        const phase = id === 'downsizer' || ((id === 'moonlighter' || id === 'subscription') && b.lift > 0.6) ? time * (id === 'subscription' ? 22 : 70) : id === 'hiddenfee' ? 0 : (batch.s[n * 4] + (Math.hypot(b.x - b.px, b.y - b.py) * 2.6) / SHAPES[id].size) % (Math.PI * 200);
        batch.s.set([phase, SHAPES[id].size * grown, 0, Math.max(-1, Math.min(1, Math.atan2(ahead, 2)))], n * 4);
        n++;
      }
      batch.commit(n, true);
      batch.group.visible = n > 0;
    }
  }
}
