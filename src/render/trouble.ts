import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Colony } from '../sim/colony';
import { part, stick } from './ants';
import { groundHeight } from './terrain';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const col = (c: string) => new THREE.Color(c);
type Leg = (x: number, y: number, z: number) => [number, number];
const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, leg?: Leg) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col(c), leg);
const ball = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, c: string, detail = 1, leg?: Leg) => part(new THREE.IcosahedronGeometry(r, detail).scale(sx, sy, sz).translate(x, y, z), col(c), leg);
const wheel = (r: number, w: number, x: number, z: number, hub = '#d8dde0') => [
  part(new THREE.CylinderGeometry(r, r, w, 16).rotateX(Math.PI / 2).translate(x, r, z), col('#1b1c1f')),
  part(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.15, 10).rotateX(Math.PI / 2).translate(x, r, z), col(hub)),
];

/** A ride-on mower, a man who has read the rules, and a bag full of lawn. */
export function mower(): THREE.BufferGeometry[] {
  const [red, dark, cream] = ['#d13b2e', '#2a2d33', '#f3ead6'];
  return [
    // Deck with blades showing at the front.
    box(9, 1.3, 14, 4.5, 1.6, 0, '#e8b92e'), box(9.2, 0.35, 14.2, 4.5, 2.35, 0, dark),
    ...[-5.6, -2.8, 0, 2.8, 5.6].map((z) => part(new THREE.ConeGeometry(0.8, 2.2, 4).rotateZ(-Math.PI / 2).translate(9.8, 1.3, z), col('#dfe5e8'))),
    // Bonnet, grille, lamps.
    box(8, 4.4, 5.6, 4, 5.6, 0, red), box(7.4, 0.7, 5, 4, 8.1, 0, '#e2574a'), box(0.3, 3, 4.4, 8.1, 5.4, 0, dark), ...[-1, 1].map((s) => ball(0.75, 0.5, 1, 1, 8.2, 6.8, s * 1.8, '#fff3c4')),
    // Seat, wings over the back wheels, steering wheel.
    box(6, 1.6, 6, -3.5, 5, 0, dark), box(1.2, 5, 5, -6.2, 8, 0, dark), ...[-1, 1].map((s) => box(8, 0.8, 2.6, -4, 7.4, s * 5.2, red)),
    part(stick(v(0.6, 7, 0), v(-0.8, 10, 0), 0.25), col(dark)), part(new THREE.TorusGeometry(1.5, 0.22, 5, 14).rotateY(Math.PI / 2).rotateZ(0.5).translate(-0.9, 10.1, 0), col(dark)),
    ...[-1, 1].flatMap((s) => [...wheel(3.4, 2.4, -4, s * 5.2, '#e8b92e'), ...wheel(1.9, 1.5, 6.4, s * 4.4, '#e8b92e')]),
    // The bag, full.
    box(5.4, 7, 9, -11, 6.6, 0, '#3f5a3a'), box(5.6, 0.7, 9.2, -11, 10.2, 0, dark), ...[-3, 0, 3].map((z, k) => ball(2, 1, 0.7, 1, -11, 10.8, z, k % 2 ? '#7fb24a' : '#6b9c3c', 0)),
    // The man from the Homeowners Association.
    box(4, 1.7, 1.6, -2, 6.6, -1.1, '#cbb98f'), box(4, 1.7, 1.6, -2, 6.6, 1.1, '#cbb98f'), part(new THREE.CylinderGeometry(1.9, 2.1, 5, 8).translate(-3.6, 9.5, 0), col('#8fc1de')), box(0.2, 3.4, 0.7, -1.6, 9.8, 0, '#c4262e'),
    ...[-1, 1].map((s) => part(stick(v(-3.4, 11, s * 2), v(-1.1, 10.3, s * 1.2), 0.6), col('#e0a880'))),
    ball(1.8, 1, 1.1, 1, -3.5, 13.7, 0, '#e0a880'), ...[-1, 1].map((s) => ball(0.55, 0.4, 0.8, 1, -1.85, 13.9, s * 0.75, '#20262e')), box(0.2, 0.35, 1.5, -1.7, 12.9, 0, '#7b5136'),
    part(new THREE.CylinderGeometry(3.1, 3.2, 0.3, 14).translate(-3.5, 14.9, 0), col(cream)), part(new THREE.CylinderGeometry(1.7, 1.9, 1.5, 12).translate(-3.5, 15.6, 0), col(cream)), part(new THREE.CylinderGeometry(1.95, 1.95, 0.5, 12).translate(-3.5, 15.2, 0), col('#1d3c7c')),
    // A flag with the rules on it.
    part(stick(v(-8.6, 9, -3.6), v(-8.6, 19.5, -3.6), 0.18), col('#dfe5e8')), box(4.6, 3, 0.2, -11, 17.8, -3.6, '#ffffff'), ...[0.8, 0, -0.8].map((y) => box(3.4, 0.28, 0.3, -11, 17.8 + y, -3.6, '#c4262e')),
  ];
}

/** A cockroach with funding. */
export function founder(): THREE.BufferGeometry[] {
  const [shell, light, vest] = ['#7d4a25', '#a8703c', '#2f4a73'];
  const swing = (phase: number): Leg => (_x, _y, z) => [phase, Math.max(0, Math.abs(z) / 1.8 - 0.25)];
  return [
    ball(1, 1.9, 0.5, 0.95, -0.7, 0.75, 0, shell, 2), box(3, 0.05, 0.06, -0.9, 1.26, 0, '#4d2b12'),
    // The gilet, padded, and a lanyard.
    ...[0.2, 0.62, 1.04].map((x) => part(new THREE.TorusGeometry(0.78 - (x - 0.2) * 0.12, 0.24, 6, 12).rotateY(Math.PI / 2).scale(1, 0.72, 1.1).translate(x, 0.8, 0), col(vest))),
    box(0.5, 0.05, 0.36, 1.3, 1.36, 0, '#ffffff'), box(0.3, 0.06, 0.12, 1.3, 1.39, 0, '#c8282d'),
    ball(0.46, 1, 0.85, 1.05, 1.7, 0.85, 0, light), ...[-1, 1].map((s) => ball(0.16, 0.6, 1, 1, 2.05, 1, s * 0.24, '#14100d')),
    // Round glasses.
    ...[-1, 1].map((s) => part(new THREE.TorusGeometry(0.22, 0.04, 4, 12).rotateY(Math.PI / 2).translate(2.14, 1, s * 0.25), col('#14100d'))),
    ...[-1, 1].map((s) => part(stick(v(1.9, 1.15, s * 0.14), v(3.7, 2.1, s * 1.2), 0.035), col('#5a3216'))),
    // A laptop, open, and stickers on the lid.
    box(0.95, 0.07, 1.2, -0.5, 1.4, 0, '#c9ced4'), part(new THREE.BoxGeometry(0.07, 0.85, 1.2).rotateZ(0.3).translate(-1.1, 1.8, 0), col('#c9ced4')), part(new THREE.BoxGeometry(0.05, 0.68, 1.02).rotateZ(0.3).translate(-1.05, 1.81, 0), col('#8fe0d0')),
    ...[[0.9, 0.2], [-0.8, 0.45]].map(([z, y]) => box(0.09, 0.16, 0.16, -1.17, 1.7 + y * 0.4, z * 0.35, z > 0 ? '#f2b632' : '#c8282d')),
    ...[0.9, 0, -0.9].flatMap((x, k) => [-1, 1].flatMap((s) => {
      const move = swing((k + (s > 0 ? 1 : 0)) % 2 ? Math.PI : 0);
      const knee = v(x * 1.35, 0.95, s * 1.25);
      return [part(stick(v(x, 0.5, s * 0.5), knee, 0.09), col(shell), move), part(stick(knee, v(x * 1.8, 0, s * 1.9), 0.07), col(shell), move)];
    })),
  ];
}

/** A moth the size of a cereal box, with a stripe for every renewal. */
export function subscription(): THREE.BufferGeometry[] {
  const flap: Leg = (_x, _y, z) => [3.1, Math.abs(z) * 0.55];
  return [
    ball(0.42, 2.5, 0.85, 0.9, -0.35, 0.75, 0, '#7a5f8f', 2), ...[-1.1, -0.7, -0.3].map((x) => part(new THREE.TorusGeometry(0.36, 0.06, 5, 12).rotateY(Math.PI / 2).translate(x, 0.75, 0), col('#f2d06a'))),
    ball(0.44, 1, 0.95, 1.05, 0.6, 0.85, 0, '#c9b3dc', 2), ball(0.32, 1, 1, 1, 1.05, 0.92, 0, '#6b4590', 2), ...[-1, 1].map((s) => ball(0.15, 0.8, 1, 0.8, 1.23, 1.02, s * 0.2, '#15100f')),
    ...[-1, 1].flatMap((s) => [
      part(new THREE.CircleGeometry(1, 9).scale(0.95, 1.25, 1).rotateX(-Math.PI / 2).translate(0.35, 1, s * 1.35), col('#8a5cb8'), flap),
      part(new THREE.CircleGeometry(0.8, 9).scale(0.9, 1.05, 1).rotateX(-Math.PI / 2).translate(-0.85, 0.96, s * 1.05), col('#6b4590'), flap),
      part(new THREE.CircleGeometry(0.42, 10).rotateX(-Math.PI / 2).translate(0.4, 1.04, s * 1.6), col('#f2d06a'), flap),
      part(new THREE.CircleGeometry(0.2, 8).rotateX(-Math.PI / 2).translate(0.4, 1.07, s * 1.6), col('#2b1c36'), flap),
      part(new THREE.CircleGeometry(0.28, 8).rotateX(-Math.PI / 2).translate(-0.95, 1, s * 1.2), col('#f2d06a'), flap),
      // Feathers for feelers.
      part(stick(v(1.2, 1.15, s * 0.1), v(1.85, 1.75, s * 0.75), 0.035), col('#5c4672')), ...[0.35, 0.6, 0.85].map((k) => part(stick(v(1.2 + 0.65 * k, 1.15 + 0.6 * k, s * (0.1 + 0.65 * k)), v(1.45 + 0.65 * k, 1.05 + 0.6 * k, s * (0.2 + 0.65 * k)), 0.02), col('#5c4672'))),
      ...[0.5, 0.2, -0.1].map((x) => part(stick(v(x, 0.6, s * 0.25), v(x + 0.1, 0, s * 0.7), 0.04), col('#5c4672'))),
    ]),
  ];
}

/** Pink, cheerful, and not slowing down. */
export function van(): THREE.BufferGeometry[] {
  const [pink, cream, mint] = ['#f29bb2', '#fff3df', '#8fd6c1'];
  return [
    box(19, 12, 12, -3, 9.4, 0, cream), box(19.2, 4.2, 12.2, -3, 5.4, 0, pink), box(7.4, 6, 11.6, 10, 6.3, 0, pink), part(new THREE.BoxGeometry(5.4, 5.6, 11).rotateZ(0.32).translate(8.2, 11, 0), col('#35505e')), box(19.6, 0.9, 12.8, -3, 15.7, 0, pink),
    ...[-1, 1].flatMap((s) => [ball(1, 0.4, 1, 1, 13.8, 7, s * 4, '#fff6cf'), ...wheel(2.4, 1.6, 8.4, s * 5.6), ...wheel(2.4, 1.6, -8, s * 5.6)]), box(0.8, 1.2, 11.8, 13.9, 3.6, 0, '#dfe5e8'),
    // A hatch each side, an awning, and somebody serving.
    ...[-1, 1].flatMap((s) => [
      box(9, 5, 0.3, -4, 10.8, s * 6.05, '#35505e'), box(9.8, 0.5, 2.2, -4, 8.1, s * 7, mint),
      ...[0, 1, 2, 3, 4].map((k) => part(new THREE.BoxGeometry(2, 0.3, 3.2).rotateX(s * 0.45).translate(-8 + k * 2, 13.7, s * 7.4), col(k % 2 ? '#ffffff' : '#e5486b'))),
      ball(1.1, 1, 1.15, 1, -4.5, 11, s * 5.7, '#e0a880'), box(2, 0.9, 1.8, -4.5, 12.5, s * 5.7, '#ffffff'),
      ...[[4.4, '#e5486b'], [2.2, '#f2b632']].map(([x, c]) => part(new THREE.CylinderGeometry(0.8, 0.8, 0.2, 10).rotateX(Math.PI / 2).translate(x as number, 11, s * 6.1), col(c as string))),
    ]),
    // The cone on the roof, with a flake in it.
    part(new THREE.ConeGeometry(2.8, 7, 12).rotateX(Math.PI).translate(-3, 19.4, 0), col('#d9a05b')), ...[0, 1, 2].map((k) => part(new THREE.TorusGeometry(2.7 - k * 0.8, 1.15, 7, 14).rotateX(Math.PI / 2).translate(-3, 23.2 + k * 1.5, 0), col('#fffaf0'))), ball(0.9, 1, 1.4, 1, -3, 27.6, 0, '#fffaf0'),
    part(new THREE.CylinderGeometry(0.5, 0.5, 5, 6).rotateZ(-0.5).translate(-0.9, 26.2, 0.6), col('#6b3f22')), ...[[-4.8, 24.6, 1.8, '#e5486b'], [-2, 24.4, 2.4, '#8fd6c1'], [-4, 25.8, -1.6, '#f2b632'], [-1.2, 24.6, -2.2, '#2f6fc4']].map(([x, y, z, c]) => ball(0.4, 1, 1, 1, x as number, y as number, z as number, c as string, 0)),
    // Loudspeakers.
    ...[-1, 1].map((s) => part(new THREE.ConeGeometry(1.8, 2.8, 10, 1, true).rotateZ(Math.PI / 2).translate(6, 17.4, s * 3), col('#dfe5e8'))),
  ];
}

/** Longer than it needs to be. */
export function lobby(): THREE.BufferGeometry[] {
  const [black, glass, chrome] = ['#17191e', '#4d6676', '#dfe5e8'];
  return [
    box(19, 2, 4.6, 0, 1.9, 0, black), box(12, 1.7, 4, -1, 3.7, 0, glass), box(11.6, 0.35, 4.2, -1, 4.7, 0, black), ...[-6.4, -3.2, 0, 3.2].map((x) => box(0.4, 1.7, 4.15, x, 3.7, 0, black)), box(19.2, 0.25, 4.75, 0, 2.2, 0, chrome),
    ...[-1, 1].flatMap((s) => [box(0.2, 0.7, 1, 9.6, 2.2, s * 1.6, '#fff6cf'), box(0.2, 0.6, 1, -9.6, 2.2, s * 1.6, '#c4262e'), ...wheel(1.1, 0.7, 6.8, s * 2.1), ...wheel(1.1, 0.7, -6.8, s * 2.1),
      // Flags on the wings.
      part(stick(v(8.4, 2.8, s * 2), v(8.4, 5.4, s * 2), 0.08), col(chrome)), box(1.7, 1, 0.1, 7.5, 4.9, s * 2, s > 0 ? '#c4262e' : '#1d3c7c')]),
    // One of them standing up through the roof with a briefcase of lunch.
    part(new THREE.CylinderGeometry(0.7, 0.8, 1.8, 7).translate(1.4, 5.6, 0), col('#39465a')), box(0.1, 1, 0.3, 2.15, 5.7, 0, '#c4262e'), ball(0.62, 1, 1.05, 1, 1.4, 7.1, 0, '#e0a880'), ball(0.64, 1, 0.6, 1, 1.25, 7.5, 0, '#d8d2c8'),
    part(stick(v(1.6, 6.1, 0.7), v(2.6, 7.6, 1.5), 0.24), col('#39465a')), box(1.7, 1.2, 0.5, 2.7, 8.3, 1.6, '#7b4a26'), part(new THREE.IcosahedronGeometry(0.42, 0).translate(2.4, 9.1, 1.6), col('#f0a53a')), part(new THREE.IcosahedronGeometry(0.42, 0).translate(3.1, 9.1, 1.6), col('#7fae52')),
  ];
}

/** Eight arms, eight contracts, one tie. */
export function kraken(): THREE.BufferGeometry[] {
  const [skin, pale, deep] = ['#c65b52', '#f2c1a6', '#9c3f45'];
  const out = [
    ball(8.4, 1.05, 1.25, 1, -4.5, 14, 0, skin, 3), ball(5.8, 1.1, 0.8, 1.15, 2, 7.6, 0, skin, 2), ...[[-9, 20, 4], [-7, 22, -3], [-11, 16, -4.6], [-3, 23.4, 1.6], [-11.6, 14.6, 3.4]].map(([x, y, z]) => ball(1.3, 1, 0.8, 1, x, y, z, deep)),
    ...[-1, 1].flatMap((s) => [ball(2.4, 1, 1.1, 1, 5.2, 11.2, s * 3.6, pale, 2), ball(1.6, 0.6, 0.55, 1.1, 6.9, 11.4, s * 3.8, '#14100d', 2), part(new THREE.BoxGeometry(2.8, 0.8, 3.4).rotateX(s * 0.35).translate(5.4, 13.7, s * 3.7), col(deep))]),
    // A collar and a tie, for the meeting.
    part(new THREE.TorusGeometry(5.6, 0.9, 6, 20).rotateX(Math.PI / 2).translate(2, 5.2, 0), col('#ffffff')), box(0.6, 2, 2, 8.4, 5, 0, '#1d3c7c'), part(new THREE.ConeGeometry(1.7, 5, 4).rotateX(Math.PI).scale(0.4, 1, 1).translate(8.6, 1.8, 0), col('#1d3c7c')),
  ];
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) / 8) * Math.PI * 2;
    const [cx, cz] = [Math.cos(a), Math.sin(a)];
    // Up out of the water, over, and curling at the tip.
    const curve = new THREE.CatmullRomCurve3([v(cx * 4 + 1, 4, cz * 4), v(cx * 9, 1.6, cz * 9), v(cx * 14, 4 + (k % 3) * 2.4, cz * 14), v(cx * 18, 8 + (k % 3) * 3, cz * 18), v(cx * 19.5 - cz * 2, 12 + (k % 3) * 2, cz * 19.5 + cx * 2), v(cx * 17 - cz * 3, 13 + (k % 3) * 2, cz * 17 + cx * 3)]);
    const tube = new THREE.TubeGeometry(curve, 18, 1, 7);
    const p = tube.getAttribute('position');
    const at = v(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      const u = Math.floor(i / 8) / 18;
      curve.getPointAt(u, at);
      const r = 2 * (1 - u) + 0.45;
      p.setXYZ(i, at.x + (p.getX(i) - at.x) * r, at.y + (p.getY(i) - at.y) * r, at.z + (p.getZ(i) - at.z) * r);
    }
    out.push(part(tube, col(k % 2 ? skin : '#b94f4a'), (x, _y, z) => [k * 0.8, Math.max(0, Math.hypot(x, z) - 8) * 0.12]));
    for (const u of [0.35, 0.5, 0.65, 0.78]) {
      curve.getPointAt(u, at);
      out.push(ball(0.75 * (1.3 - u), 1, 1, 1, at.x - cx * 1.2, at.y + 0.9 * (1 - u), at.z - cz * 1.2, pale, 0));
    }
    // Something to sign in every other hand.
    if (k % 2) {
      const tip = curve.getPointAt(0.92);
      out.push(part(new THREE.BoxGeometry(3, 4, 0.2).rotateY(-a + Math.PI / 2).translate(tip.x, tip.y + 2.6, tip.z), col('#ffffff')));
      for (const y of [1.6, 2.4, 3.2]) out.push(part(new THREE.BoxGeometry(2.2, 0.3, 0.34).rotateY(-a + Math.PI / 2).translate(tip.x, tip.y + y, tip.z), col(y === 1.6 ? '#c4262e' : '#8a93a5')));
    }
  }
  return out;
}

/** An email, and everybody who answered it, marching in step. */
export function replyall(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const spots = [[6, 0, 1.5], [1, -3.2, 1], [1, 3.2, 1], [-3.6, 0, 1.1], [-5.4, -4.4, 0.8], [-5.4, 4.4, 0.8], [-8.6, -1.4, 0.8], [-9.4, 2.4, 0.7]];
  spots.forEach(([x, z, s], k) => {
    const y = 1.5 * s;
    const [w, h] = [4.6 * s, 3.2 * s];
    const face = x + 0.34 * s;
    out.push(box(0.6 * s, h, w, x, y + h / 2, z, k ? '#f6f1e4' : '#ffffff'));
    // The flap.
    for (const d of [-1, 1]) out.push(part(stick(v(face, y + h - 0.1 * s, z + (d * w) / 2), v(face, y + h * 0.45, z), 0.16 * s), col('#9aa6bd')));
    out.push(part(new THREE.CylinderGeometry(0.62 * s, 0.62 * s, 0.3 * s, 12).rotateZ(Math.PI / 2).translate(face, y + h * 0.45, z), col(k ? '#2f6fc4' : '#c8282d')));
    // Legs, because it is going round the building.
    for (const d of [-1, 1]) out.push(box(0.4 * s, 1.7 * s, 0.4 * s, x, 0.85 * s, z + d * 0.9 * s, '#2b3444', (_x, yy) => [k + (d > 0 ? Math.PI : 0), Math.max(0, 1.7 * s - yy) * 1.6]));
  });
  // Unread, and climbing.
  out.push(ball(1.5, 1, 1, 1, 6, 7, 3.4, '#c8282d', 2), box(0.3, 1.5, 0.4, 7.4, 7, 3.4, '#ffffff'));
  return out;
}

/** Fur, in patches, all over the rim of a crater. */
function mould(r: number): THREE.BufferGeometry {
  const out: THREE.BufferGeometry[] = [];
  const tones = ['#4f8f9b', '#6fb0a6', '#3c6f86', '#a9d3c0'];
  for (let k = 0; k < 46; k++) {
    const a = k * 2.4;
    const d = r * (0.62 + ((k * 0.37) % 1) * 0.42);
    const s = 1 + ((k * 0.61) % 1) * 1.7;
    out.push(ball(s, 1, 0.55, 1, Math.cos(a) * d, 1.4 + Math.max(0, 1 - Math.abs(d / r - 0.85) * 4) * 2.4, Math.sin(a) * d, tones[k % 4], 1));
    // Stalks with a spore on the end.
    if (k % 3 === 0) out.push(part(stick(v(Math.cos(a) * d, 1.5, Math.sin(a) * d), v(Math.cos(a) * d * 1.04, 5 + s, Math.sin(a) * d * 1.04), 0.16), col('#dcefe6')), ball(0.5, 1, 1, 1, Math.cos(a) * d * 1.04, 5.2 + s, Math.sin(a) * d * 1.04, '#3c6f86', 0));
  }
  return mergeGeometries(out)!;
}

/** Placards on sticks, stuck in the pavement by the door. */
function pickets(r: number): THREE.BufferGeometry {
  const out: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 9; k++) {
    const x = -r + (k * r) / 4;
    const z = r + 4.5 + (k % 2) * 1.6;
    out.push(part(stick(v(x, 0, z), v(x + 0.2, 5, z), 0.16), col('#8b6a45')), box(3, 2.1, 0.2, x + 0.2, 5.6, z, k % 3 ? '#ffffff' : '#f2b632'));
    for (const y of [6, 5.4]) out.push(box(2.2, 0.3, 0.3, x + 0.2, y, z, '#c4262e'));
  }
  return mergeGeometries(out)!;
}

/** What an address looks like once it has walked out on us. */
export class Unrest {
  readonly group = new THREE.Group();
  private readonly look = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  private spots: { site: THREE.Group; fur: THREE.Mesh; signs: THREE.Group; banners: THREE.Mesh[] }[] = [];
  private readonly canvas = document.createElement('canvas');
  private readonly texture = new THREE.CanvasTexture(this.canvas);
  private lettered = '';

  private build(radius: number): void {
    this.canvas.width = 1024;
    this.canvas.height = 200;
    this.texture.colorSpace = THREE.SRGBColorSpace;
    const [fur, signs] = [mould(radius), pickets(radius)];
    const cloth = new THREE.PlaneGeometry(radius * 1.9, radius * 0.38);
    const print = new THREE.MeshBasicMaterial({ map: this.texture, side: THREE.DoubleSide });
    for (let k = 0; k < 5; k++) {
      const spot = { site: new THREE.Group(), fur: new THREE.Mesh(fur, this.look), signs: new THREE.Group(), banners: [0, 1].map(() => new THREE.Mesh(cloth, print)) };
      spot.signs.add(new THREE.Mesh(signs, this.look), ...spot.banners);
      spot.site.add(spot.fur, spot.signs);
      this.group.add(spot.site);
      this.spots.push(spot);
    }
  }

  update(colony: Colony): void {
    const out = colony.walkouts;
    this.group.visible = out.length > 0;
    if (!out.length) return;
    const { city, moon } = colony.world;
    if (this.group.userData.radius !== city!.radius) {
      this.group.clear();
      this.spots = [];
      this.group.userData.radius = city!.radius;
      this.build(city!.radius);
    }
    this.spots.forEach((s, k) => {
      const a = out[k];
      s.site.visible = !!a;
      if (!a) return;
      s.site.position.set(a.x, groundHeight(a.x, a.y), a.y);
      s.fur.visible = !!moon;
      s.signs.visible = !moon;
      // Scraped back as the crust goes, and gone once it is only a matter of digging.
      const left = a.state === 'shut' ? 0.45 + (0.55 * a.doorLeft) / a.door : 0.4;
      s.fur.scale.set(1, left, 1);
      s.banners.forEach((b, j) => {
        b.position.set(j ? city!.radius + 0.7 : 0, Math.min(a.tall - 3.5, 26), j ? 0 : city!.radius + 0.7);
        b.rotation.y = j ? Math.PI / 2 : 0;
      });
    });
    const key = String(document.fonts.check("900 20px 'Big Shoulders Display'"));
    if (moon || key === this.lettered) return;
    this.lettered = key;
    const g = this.canvas.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 1024, 200);
    g.fillStyle = '#c4262e';
    g.fillRect(0, 0, 1024, 14);
    g.fillRect(0, 186, 1024, 14);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = "900 150px 'Big Shoulders Display', Impact, sans-serif";
    g.fillText('RENT STRIKE', 512, 106, 960);
    this.texture.needsUpdate = true;
  }
}
