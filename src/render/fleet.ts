import * as THREE from 'three';
import { part, stick } from './ants';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const col = (c: string) => new THREE.Color(c);
const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col(c));
const wheel = (x: number, z: number, r = 1.1) => part(new THREE.CylinderGeometry(r, r, 0.8, 10).rotateX(Math.PI / 2).translate(x, r, z), col('#17181b'));

/** A human seen from a long way up: four shapes and a haircut. */
function mini(x: number, z: number, top: string, hair: string, phase: number): THREE.BufferGeometry[] {
  const leg = (s: number) => part(new THREE.BoxGeometry(0.34, 1.1, 0.32).translate(x, 0.55, z + s * 0.24), col('#2b3444'), (_x: number, y: number): [number, number] => [phase + (s > 0 ? Math.PI : 0), Math.max(0, 1.1 - y) * 2.6]);
  return [leg(-1), leg(1), part(new THREE.CylinderGeometry(0.44, 0.4, 1.2, 6).translate(x, 1.7, z), col(top)), part(new THREE.IcosahedronGeometry(0.42, 0).translate(x, 2.7, z), col('#e0a880')), part(new THREE.IcosahedronGeometry(0.44, 0).scale(1, 0.7, 1).translate(x - 0.08, 2.92, z), col(hair))];
}

export function rushHour(): THREE.BufferGeometry[] {
  const tops = ['#39465a', '#c4262e', '#e0a81f', '#5b9440', '#f0ead8', '#6b4a8c', '#2f6fc4'];
  const hair = ['#1d1512', '#4a2f1e', '#b2622a', '#d8d2c8'];
  return Array.from({ length: 16 }, (_, k) => {
    const a = k * 2.4;
    const r = Math.sqrt(k + 0.4) * 1.25;
    return mini(Math.cos(a) * r, Math.sin(a) * r, tops[k % 7], hair[k % 4], k * 1.3);
  }).flat();
}

export function bus(): THREE.BufferGeometry[] {
  return [
    box(15, 6, 4.6, 0, 4.4, 0, '#2f6fc4'), box(15.1, 1.7, 4.7, 0, 5.3, 0, '#1a2630'), box(14.6, 0.5, 4.3, 0, 7.6, 0, '#e9ecee'), box(0.3, 2.6, 4, 7.6, 4.9, 0, '#8fc4dd'), box(3.6, 1, 0.2, 3, 7.3, 2.45, '#101216'), box(15.1, 0.5, 4.75, 0, 3, 0, '#ffc81f'),
    ...[-4.8, 4.8].flatMap((x) => [wheel(x, 2.2), wheel(x, -2.2)]), ...[-1, 1].map((s) => box(0.2, 0.6, 0.9, 7.65, 2.4, s * 1.6, '#fff6cf')),
    // Faces at every window.
    ...[-5.4, -2.7, 0, 2.7, 5.4].flatMap((x) => [-1, 1].map((s) => part(new THREE.IcosahedronGeometry(0.6, 0).translate(x, 5.1, s * 2.25), col('#e0a880')))),
  ];
}

export function riot(van = '#26364f', stripe = '#ffffff'): THREE.BufferGeometry[] {
  const out = [box(10, 5, 4.6, -6, 3.9, 0, van), box(3, 3.4, 4.4, 0.4, 3.1, 0, van), box(0.3, 1.6, 3.8, 2, 3.9, 0, '#8fc4dd'), box(1.6, 0.8, 1.6, -1, 6.8, -1, '#d0201c'), box(1.6, 0.8, 1.6, -1, 6.8, 1, '#2f6fff'), box(6, 1.1, 4.8, -6.5, 4.6, 0, stripe), wheel(-9, 2.2), wheel(-9, -2.2), wheel(0, 2.2), wheel(0, -2.2)];
  for (let k = 0; k < 10; k++) {
    const x = 7.4 - Math.floor(k / 5) * 2.2;
    const z = ((k % 5) - 2) * 1.9;
    out.push(...mini(x, z, '#1b2435', '#12161c', k));
    if (k < 5) out.push(box(0.18, 2.4, 1.6, x + 0.9, 1.7, z, '#a9cfe2'), box(0.22, 0.5, 1.2, x + 0.92, 2.1, z, '#1b2435'));
  }
  return out;
}

export function engine(): THREE.BufferGeometry[] {
  return [
    box(13, 4, 5, -2.5, 3.8, 0, '#c4211a'), box(5, 5, 5, 6.6, 4.2, 0, '#d42a20'), box(0.3, 2, 4.2, 9.2, 5.2, 0, '#28353f'), box(2.4, 1.6, 5.1, 7, 5.4, 0, '#28353f'), box(18, 0.7, 5.15, 0, 3, 0, '#ffffff'), box(1.2, 0.8, 3.6, 7, 7.1, 0, '#2f6fff'),
    ...[-6, 5.6].flatMap((x) => [wheel(x, 2.4, 1.3), wheel(x, -2.4, 1.3)]), wheel(-3, 2.4, 1.3), wheel(-3, -2.4, 1.3),
    // A ladder, and the hose cannon.
    ...[-1, 1].map((s) => part(stick(v(-8, 6.4, s * 0.9), v(8, 8.8, s * 0.9), 0.2), col('#e9ecee'))), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => part(stick(v(-7.4 + k * 1.8, 6.5 + k * 0.27, -0.9), v(-7.4 + k * 1.8, 6.5 + k * 0.27, 0.9), 0.14), col('#e9ecee'))),
    part(stick(v(3.4, 6, 1.6), v(6.6, 8, 2.6), 0.36), col('#ffc81f')),
  ];
}

export function copter(): THREE.BufferGeometry[] {
  const out = [part(new THREE.IcosahedronGeometry(3, 1).scale(1.45, 0.95, 0.9).translate(1, 4, 0), col('#f4efe4')), part(new THREE.IcosahedronGeometry(2.3, 1).scale(1, 0.85, 0.95).translate(3.4, 4.2, 0), col('#4a90b0')), part(stick(v(-2, 4.4, 0), v(-10.5, 5.6, 0), 0.6), col('#c4262e')), box(1.4, 3, 0.3, -10.4, 6.6, 0, '#c4262e'), box(0.5, 1.4, 0.5, 0.6, 7.4, 0, '#33383d'), box(3.4, 1.3, 0.2, 0, 4, 2.72, '#c4262e'), box(3.4, 1.3, 0.2, 0, 4, -2.72, '#c4262e')];
  for (let k = 0; k < 4; k++) out.push(part(new THREE.BoxGeometry(9.5, 0.12, 0.7).translate(4.9, 8.2, 0).rotateY((k * Math.PI) / 2 + 0.4).translate(0.6, 0, 0), col('#33383d')));
  for (const s of [-1, 1]) out.push(part(stick(v(-2.4, 0.4, s * 2), v(4, 0.4, s * 2), 0.2), col('#33383d')), part(stick(v(-1, 0.4, s * 2), v(-0.6, 2, s * 1.3), 0.16), col('#33383d')), part(stick(v(2.6, 0.4, s * 2), v(2.2, 2, s * 1.3), 0.16), col('#33383d')));
  return out;
}

/** The crane. The boot hangs from it separately. */
export function crane(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [box(20, 5, 15, -4, 6.8, 0, '#f0a81f'), box(8, 8, 6.4, 2, 12.6, 5, '#f0a81f'), box(6.4, 4, 6.6, 3.4, 13.8, 5, '#28353f'), box(8, 6, 12, -12, 11, 0, '#4b4f57')];
  for (const s of [-1, 1]) {
    out.push(box(24, 4.4, 4.4, -2, 2.2, s * 8, '#26292d'));
    for (let k = 0; k < 9; k++) out.push(box(1.2, 4.9, 4.8, -12.8 + k * 2.7, 2.2, s * 8, '#3a3f45'));
  }
  // The boom, a lattice.
  const a = v(4, 10, 0);
  const b = v(24, 58, 0);
  const at = (f: number, s: number, up: number) => a.clone().lerp(b, f).add(v(-up * 1.6, up * 0.7, s * 1.7 * (1 - f * 0.6)));
  for (const s of [-1, 1]) for (const up of [0, 1]) out.push(part(stick(at(0, s, up), at(1, s, up), 0.32), col('#d9911a')));
  for (let k = 0; k < 11; k++) out.push(part(stick(at(k / 11, -1, 1), at((k + 1) / 11, 1, 1), 0.18), col('#d9911a')), part(stick(at(k / 11, 1, 0), at((k + 1) / 11, 1, 1), 0.18), col('#d9911a')), part(stick(at(k / 11, -1, 0), at((k + 1) / 11, -1, 1), 0.18), col('#d9911a')));
  out.push(part(stick(v(-14, 14, 0), b, 0.16), col('#17181b')));
  // The candidate, on the step, waving.
  const top = 9.4;
  out.push(...mini(0, 0, '#1b2435', '#d8d2c8', 0).map((g) => g.scale(2, 2, 2).translate(-4, top, -4)), part(new THREE.BoxGeometry(0.3, 3.4, 0.7).rotateX(0.6).translate(-3, top + 3.4, -4), col('#c4262e')), box(12, 3, 0.4, -4, 7, 7.7, '#ffffff'), box(10.6, 0.7, 0.5, -4, 7.5, 7.75, '#c4262e'), box(8, 0.5, 0.5, -4, 6.4, 7.75, '#1b3876'));
  return out;
}

/** Two weeks, four people, one bathroom. */
export function holiday(): THREE.BufferGeometry[] {
  return [
    box(10, 4.6, 4.4, -1, 3.7, 0, '#f4efe4'), box(3, 2.6, 4.2, 5.4, 2.7, 0, '#f4efe4'), box(4, 1.6, 4.4, 4, 5.4, 0, '#f4efe4'), box(0.3, 1.6, 3.6, 6.95, 3.6, 0, '#28353f'), box(10.1, 0.7, 4.5, -1, 2.8, 0, '#d8891f'), box(10.1, 0.4, 4.5, -1, 2.1, 0, '#8a4a24'),
    ...[-4, -1, 2].flatMap((x) => [-1, 1].map((s) => box(1.8, 1.3, 0.2, x, 4.6, s * 2.2, '#5a8ca3'))), box(5, 1.2, 1.4, -2, 6.6, 0.8, '#57c7e8'), box(3, 1, 1.6, -3, 6.5, -1.2, '#c4262e'),
    ...[-4, 4.6].flatMap((x) => [wheel(x, 2), wheel(x, -2)]), ...[-1, 1].map((s) => part(new THREE.TorusGeometry(0.8, 0.12, 5, 10).rotateY(Math.PI / 2).translate(-6.3, 3.4, s), col('#17181b'))),
  ];
}

export function rig(): THREE.BufferGeometry[] {
  return [
    box(16, 6, 4.6, -4, 5, 0, '#e9ecee'), box(16.1, 1.6, 4.7, -4, 4.4, 0, '#c4262e'), box(4, 5, 4.4, 7, 4.2, 0, '#1f4e8c'), box(3.4, 2.6, 4, 10.4, 3, 0, '#1f4e8c'), box(0.3, 1.8, 3.8, 9.05, 5.4, 0, '#28353f'), box(0.4, 2, 3.4, 12.2, 2.8, 0, '#d9dee2'),
    ...[-1, 1].map((s) => part(new THREE.CylinderGeometry(0.3, 0.3, 6, 7).translate(5.2, 6, s * 2), col('#d9dee2'))), ...[-10, -7.6, 5, 7.2, 10.6].flatMap((x) => [wheel(x, 2), wheel(x, -2)]),
  ];
}

export function convoy(): THREE.BufferGeometry[] {
  const lorry = (x: number) => [
    box(6, 1, 4, x, 2, 0, '#4a5a2c'), part(new THREE.CylinderGeometry(2.1, 2.1, 6, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(x, 2.6, 0), col('#66743f')), box(2.6, 3, 3.8, x + 4.4, 3, 0, '#4a5a2c'), box(0.2, 1.2, 3.2, x + 5.75, 3.8, 0, '#28353f'), box(1, 0.1, 1, x + 4.4, 4.6, 0, '#ffffff'),
    ...[-2, 1, 4.6].flatMap((k) => [wheel(x + k, 1.9), wheel(x + k, -1.9)]),
  ];
  const out = [...lorry(-9), ...lorry(1)];
  for (let k = 0; k < 6; k++) out.push(...mini(10 + Math.floor(k / 3) * 1.8, ((k % 3) - 1) * 1.8, '#59663a', '#454f2c', k));
  return out;
}

export function tanks(): THREE.BufferGeometry[] {
  const tank = (x: number, z: number) => [
    box(8, 1.8, 3.2, x, 2.4, z, '#66694a'), ...[-1, 1].flatMap((s) => [box(8.6, 1.8, 1.2, x, 1, z + s * 2, '#26292d'), box(8.8, 0.4, 1.4, x, 2.1, z + s * 2, '#59663a')]), part(new THREE.CylinderGeometry(1.5, 1.9, 1.6, 8).translate(x - 0.6, 4, z), col('#59663a')),
    part(stick(new THREE.Vector3(x + 0.6, 4.2, z), new THREE.Vector3(x + 7, 4.8, z), 0.32), col('#454f2c')), box(0.8, 0.1, 0.8, x - 0.6, 4.9, z, '#ffffff'),
  ];
  return [...tank(4, 0), ...tank(-6, -4), ...tank(-6, 4)];
}

export function duster(): THREE.BufferGeometry[] {
  return [
    part(new THREE.CylinderGeometry(1.3, 0.5, 10, 8).rotateZ(-Math.PI / 2).translate(-1, 3, 0), col('#ffc81f')), box(2.4, 0.3, 15, 1, 2, 0, '#ffc81f'), box(2.4, 0.3, 15, 1.4, 5.4, 0, '#ffc81f'), ...[-5, 5].flatMap((z) => [0.4, 1.8].map((x) => box(0.2, 3.4, 0.2, x, 3.7, z, '#5b3a24'))),
    box(1.8, 0.2, 5, -5.4, 3.2, 0, '#c4262e'), box(1.6, 2, 0.2, -5.6, 4.2, 0, '#c4262e'), part(new THREE.IcosahedronGeometry(0.8, 0).translate(-0.6, 4.6, 0), col('#e0a880')), part(new THREE.IcosahedronGeometry(0.85, 0).scale(1, 0.6, 1).translate(-0.7, 5, 0), col('#6d4a2c')),
    part(new THREE.CylinderGeometry(1.5, 1.3, 1.2, 8).rotateZ(-Math.PI / 2).translate(4.2, 3, 0), col('#4b4f57')), box(0.15, 5.4, 0.6, 5, 3, 0, '#2a211c'), box(0.15, 0.6, 5.4, 5, 3, 0, '#2a211c'), ...[-1, 1].flatMap((s) => [wheel(1.6, s * 1.6, 0.8), box(0.2, 1.6, 0.2, 1.6, 1.4, s * 1.4, '#33383d')]),
    ...[-6, -3, 3, 6].map((z) => box(0.5, 0.6, 0.5, 0, 1.6, z, '#5b9440')),
  ];
}

/** The most famous house in the country, with tracks fitted. The stamp hangs from it separately. */
export function house(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [box(22, 1.4, 20, 0, 5, 0, '#cfc6b0'), box(14, 8, 18, -1, 9.6, 0, '#ffffff'), box(15, 0.8, 19, -1, 14, 0, '#fbf6e8'), box(6, 0.8, 9, 7.6, 14, 0, '#fbf6e8'), box(12, 1.4, 14, -1, 15, 0, '#8b9197')];
  for (const s of [-1, 1]) {
    out.push(box(26, 4.4, 4.4, 0, 2.2, s * 8, '#26292d'));
    for (let k = 0; k < 10; k++) out.push(box(1.2, 4.9, 4.8, -11.7 + k * 2.6, 2.2, s * 8, '#3a3f45'));
  }
  // Pillars, a pediment, rows of windows, a lawn chair and somebody shouting from the roof.
  for (let k = 0; k < 5; k++) out.push(part(new THREE.CylinderGeometry(0.5, 0.55, 8, 8).translate(9.8, 9.6, (k - 2) * 2), col('#ffffff')));
  out.push(part(new THREE.CylinderGeometry(5.4, 5.4, 5, 3).rotateX(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.42, 1).translate(7.8, 15.6, 0), col('#ffffff')));
  for (const y of [8, 11.6]) for (const z of [-7, -5, 5, 7]) out.push(box(0.2, 1.9, 1.1, 6.1, y, z, '#4a6f86'));
  for (const y of [8, 11.6]) for (const x of [-6, -3, 0, 3]) for (const s of [-1, 1]) out.push(box(1.1, 1.9, 0.2, x, y, s * 9.1, '#4a6f86'));
  out.push(part(stick(new THREE.Vector3(-4, 15, 0), new THREE.Vector3(22, 44, 0), 0.8), col('#d9911a')), part(stick(new THREE.Vector3(-8, 15, 0), new THREE.Vector3(-8, 26, 0), 0.24), col('#e9ecee')), box(0.2, 1, 5, -8, 25, 2.6, '#1b3876'), box(0.2, 1, 5, -8, 24, 2.6, '#ffffff'), box(0.2, 1, 5, -8, 23, 2.6, '#c4262e'));
  out.push(...mini(0, 0, '#1b2435', '#d8d2c8', 0).map((g) => g.scale(1.8, 1.8, 1.8).translate(3, 15.6, 4)), box(0.3, 3, 0.7, 3.5, 18.6, 4, '#1b3876'));
  return out;
}

export function cruise(): THREE.BufferGeometry[] {
  return [
    box(17, 2.6, 5, 0, 1.3, 0, '#ffffff'), part(new THREE.ConeGeometry(2.7, 5, 4).rotateY(Math.PI / 4).rotateZ(-Math.PI / 2).scale(1, 0.72, 1.3).translate(10.6, 1.5, 0), col('#ffffff')), box(17.1, 0.5, 5.1, 0, 0.7, 0, '#1f4e8c'), ...[0, 1, 2].map((k) => box(13 - k * 2, 1.5, 4.4 - k * 0.3, -0.6, 3.4 + k * 1.6, 0, k % 2 ? '#e9ecee' : '#ffffff')),
    ...[0, 1, 2].flatMap((k) => [-1, 1].map((s) => box(12 - k * 2, 0.5, 0.1, -0.6, 3.5 + k * 1.6, s * (2.25 - k * 0.15), '#3f5a6b'))), part(new THREE.CylinderGeometry(1, 1.2, 3, 8).translate(-3, 9, 0), col('#c4262e')), box(3, 0.2, 2, 2.4, 7.5, 0, '#57c7e8'), part(new THREE.TorusGeometry(1.4, 0.3, 5, 10, 4).translate(5.4, 7, 0), col('#ffc81f')),
  ];
}

export function freighter(): THREE.BufferGeometry[] {
  const hues = ['#c4262e', '#1f4e8c', '#ffc81f', '#4f8a34', '#e2551d', '#5fa893'];
  const out = [box(24, 3, 6, 0, 1.5, 0, '#26292d'), part(new THREE.ConeGeometry(3.4, 4, 4).rotateY(Math.PI / 4).rotateZ(-Math.PI / 2).scale(1, 0.6, 1.2).translate(13.8, 1.7, 0), col('#26292d')), box(24.1, 0.8, 6.1, 0, 0.5, 0, '#8d1a20'), box(2.6, 7, 5.6, -9.6, 6, 0, '#ffffff'), box(2.7, 1, 5.7, -9.5, 8, 0, '#28353f')];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 2 + ((i + j) % 2); k++) out.push(box(3.2, 1.5, 1.7, -5.4 + i * 3.5, 3.9 + k * 1.6, (j - 1) * 1.9, hues[(i * 5 + j * 3 + k * 7) % 6]));
  return out;
}

export function hovercraft(): THREE.BufferGeometry[] {
  const out = [part(new THREE.CylinderGeometry(4, 4.4, 1.8, 12).scale(1.7, 1, 1).translate(0, 0.9, 0), col('#26292d')), box(11, 1, 6, 0, 2.2, 0, '#ffffff'), box(4, 2.6, 4.4, 1.4, 3.8, 0, '#ffffff'), box(0.2, 1.2, 3.8, 3.5, 4.2, 0, '#28353f'), box(11.1, 0.4, 6.1, 0, 2.2, 0, '#5b92e5')];
  for (const s of [-1, 1]) out.push(part(new THREE.TorusGeometry(1.7, 0.3, 5, 14).rotateY(Math.PI / 2).translate(-5, 4.8, s * 1.9), col('#4b4f57')), box(0.2, 3, 0.4, -5, 4.8, s * 1.9, '#17181b'), box(0.2, 0.4, 3, -5, 4.8, s * 1.9, '#17181b'));
  for (let k = 0; k < 6; k++) out.push(...mini(-2.4 + Math.floor(k / 3) * -1.2, ((k % 3) - 1) * 1.7, '#4d6a94', '#5b92e5', k).map((g) => g.translate(0, 2.4, 0)));
  return out;
}

export function jets(): THREE.BufferGeometry[] {
  const jet = (x: number, z: number) => [
    part(new THREE.ConeGeometry(0.9, 9, 7).rotateZ(-Math.PI / 2).translate(x + 1, 3, z), col('#7d8790')), part(new THREE.CylinderGeometry(6, 6, 0.3, 3).rotateY(Math.PI / 2).scale(0.8, 1, 0.75).translate(x - 1.6, 2.9, z), col('#8f99a1')), ...[-1, 1].map((s) => box(1.6, 1.8, 0.2, x - 3, 4, z + s * 1.2, '#6a747d')),
    part(new THREE.SphereGeometry(0.7, 8, 5).scale(1.7, 0.7, 0.8).translate(x + 1.4, 3.7, z), col('#ffc81f')), part(new THREE.ConeGeometry(0.6, 2.4, 6).rotateZ(Math.PI / 2).translate(x - 4.6, 3, z), col('#ff7a2a')),
  ];
  return [...jet(5, 0), ...jet(-3, -6), ...jet(-3, 6)];
}

export function blimp(): THREE.BufferGeometry[] {
  return [
    part(new THREE.SphereGeometry(4.4, 14, 10).scale(2, 1, 1).translate(0, 7, 0), col('#4f8a34')), part(new THREE.CylinderGeometry(4.45, 4.45, 5, 14).rotateZ(Math.PI / 2).translate(0, 7, 0), col('#ffc81f')), part(new THREE.CylinderGeometry(1.1, 1.8, 1.8, 8).rotateZ(-Math.PI / 2).translate(9.4, 7, 0), col('#c4262e')),
    ...[-1, 1].map((s) => box(3, 0.3, 3, -7.4, 7, s * 3, '#c4262e')), box(3, 6, 0.3, -7.4, 8, 0, '#c4262e'), box(5, 1.8, 2, 0, 1.8, 0, '#4b4f57'), box(5.1, 0.7, 2.1, 0, 2, 0, '#b8d4e0'),
    // An ant, crossed out.
    ...[-1, 1].flatMap((s) => [part(new THREE.SphereGeometry(0.9, 6, 4).translate(-1, 7, s * 4.3), col('#17181b')), part(new THREE.SphereGeometry(0.7, 6, 4).translate(0.4, 7, s * 4.3), col('#17181b')), part(new THREE.BoxGeometry(5, 0.6, 0.3).rotateZ(0.7).translate(0, 7, s * 4.9), col('#c4262e'))]),
  ];
}

/** An icebreaker with the whole world's leaders on it, round one table. The gavel hangs from it separately. */
export function summit(): THREE.BufferGeometry[] {
  const out = [
    box(26, 6, 14, -2, 3, 0, '#c4262e'), part(new THREE.ConeGeometry(9, 12, 4).rotateY(Math.PI / 4).rotateZ(-Math.PI / 2).scale(1, 0.48, 1.1).translate(17, 3.2, 0), col('#c4262e')), box(26.2, 1.2, 14.2, -2, 0.8, 0, '#26292d'), box(5, 9, 10, -11, 10, 0, '#ffffff'), box(5.2, 1.6, 10.2, -10.8, 12, 0, '#28353f'), part(new THREE.CylinderGeometry(1.6, 2, 5, 8).translate(-12, 16.6, 0), col('#1f4e8c')),
    part(new THREE.CylinderGeometry(6.2, 6.2, 0.7, 24).translate(2, 8.4, 0), col('#8a5c3a')), part(new THREE.CylinderGeometry(3.6, 3.6, 0.8, 20).translate(2, 8.5, 0), col('#5b92e5')), part(new THREE.CylinderGeometry(1.4, 2, 2.4, 10).translate(2, 7, 0), col('#5b3a24')),
    part(stick(new THREE.Vector3(-8, 14, 0), new THREE.Vector3(20, 46, 0), 0.8), col('#ffc81f')),
  ];
  const suits = ['#1b2435', '#4b4f57', '#5a2f3a', '#2f4a3a', '#6a5a3a'];
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    out.push(...mini(0, 0, suits[k % 5], ['#d8d2c8', '#3a2a20', '#c4262e'][k % 3], k).map((g) => g.scale(1.5, 1.5, 1.5).rotateY(-a + Math.PI).translate(2 + Math.cos(a) * 7.2, 6, Math.sin(a) * 7.2)));
  }
  return out;
}

/** An urn on wheels, and whoever is allowed to touch it. */
export function trolley(): THREE.BufferGeometry[] {
  return [
    box(6, 0.3, 3.4, 0.6, 3, 0, '#d9dee2'), box(6, 0.3, 3.4, 0.6, 1.2, 0, '#d9dee2'), ...[-2.2, 3.4].flatMap((x) => [-1.5, 1.5].flatMap((z) => [box(0.2, 3, 0.2, x, 1.7, z, '#8b9197'), wheel(x, z, 0.5)])), part(new THREE.CylinderGeometry(1.1, 1.1, 2.6, 12).translate(-0.6, 4.4, 0), col('#c9ced1')), part(new THREE.ConeGeometry(1.1, 0.7, 12).translate(-0.6, 6, 0), col('#8b9197')), box(0.6, 0.2, 0.2, 0.8, 3.8, 0, '#26292d'),
    ...[0, 1, 2, 3, 4, 5].map((k) => part(new THREE.CylinderGeometry(0.34, 0.26, 0.5, 8).translate(1.5 + (k % 3) * 0.8, 3.4, k < 3 ? -0.8 : 0.6), col('#ffffff'))), part(new THREE.CylinderGeometry(0.7, 0.7, 0.16, 12).translate(1.6, 1.5, 0), col('#e9b04a')), ...mini(-4.2, 0, '#d987a8', '#d8d2c8', 0).map((g) => g.scale(1.5, 1.5, 1.5).translate(2.1, 0, 0)),
  ];
}

/** Lanyards, a box each, and no idea. */
export function interns(): THREE.BufferGeometry[] {
  return Array.from({ length: 9 }, (_, k) => {
    const [x, z] = [Math.cos(k * 2.4) * Math.sqrt(k + 0.3) * 1.7, Math.sin(k * 2.4) * Math.sqrt(k + 0.3) * 1.7];
    return [...mini(x, z, '#f0ead8', ['#1d1512', '#b2622a', '#4a2f1e'][k % 3], k * 1.7), box(0.06, 0.7, 0.3, x + 0.45, 1.9, z, HUES[k % 3]), ...(k % 2 ? [box(1, 0.8, 1, x + 0.9, 1.6, z, '#c79a63')] : [box(0.5, 0.3, 0.6, x + 0.7, 1.7, z, '#ffffff')])];
  }).flat();
}
const HUES = ['#c4262e', '#1f4e8c', '#4f8a34'];

/** A cavalry charge, on castors. */
export function chairs(): THREE.BufferGeometry[] {
  return [[4, 0], [-1, -4], [-1, 4], [-5.4, -1.6], [-5.4, 2.4]].flatMap(([x, z], k) => {
    const suit = ['#1b2435', '#4b4f57', '#5a2f3a'][k % 3];
    return [
      box(2.2, 0.4, 2.2, x, 2, z, '#17181b'), box(0.4, 3, 2.2, x - 1.2, 3.5, z, '#17181b'), box(0.3, 1.6, 0.3, x, 1.1, z, '#8b9197'), box(2.6, 0.2, 0.3, x, 0.5, z, '#8b9197'), box(0.3, 0.2, 2.6, x, 0.5, z, '#8b9197'), ...[-1.2, 1.2].map((s) => part(new THREE.IcosahedronGeometry(0.3, 0).translate(x + s, 0.3, z), col('#17181b'))),
      part(new THREE.CylinderGeometry(0.75, 0.65, 2, 7).translate(x - 0.3, 3.2, z), col(suit)), box(0.1, 1.2, 0.3, x + 0.45, 3.3, z, '#c4262e'), box(1.6, 0.6, 1.2, x + 0.5, 2.4, z, suit), part(new THREE.IcosahedronGeometry(0.65, 1).translate(x - 0.2, 4.8, z), col('#e0a880')), part(new THREE.IcosahedronGeometry(0.68, 0).scale(1, 0.6, 1).translate(x - 0.35, 5.2, z), col('#d8d2c8')),
      part(stick(v(x - 1, 3.4, z + 1), v(x + 5, 3.8, z + 0.6), 0.16), col('#c99a62')), box(1, 1, 1.8, x + 5.2, 3.8, z + 0.6, '#e0b84a'),
    ];
  });
}

/** One briefcase, eight partners, and wheels, which were billed for. */
export function lawyers(): THREE.BufferGeometry[] {
  const out = [box(13, 5, 6, 0, 3.4, 0, '#6b4426'), box(13.2, 0.4, 6.2, 0, 5.2, 0, '#4a2c16'), box(0.6, 1.6, 0.8, 6.6, 4.8, -1.8, '#ffc81f'), box(0.6, 1.6, 0.8, 6.6, 4.8, 1.8, '#ffc81f'), box(0.5, 0.6, 3, 7.4, 3.4, 0, '#24160d'), ...[-4.6, 4.6].flatMap((x) => [wheel(x, 2.8, 1), wheel(x, -2.8, 1)]), box(0.2, 1.4, 5, 6.7, 2, 0, '#fff6cf')];
  for (let k = 0; k < 8; k++) out.push(...mini(-4.6 + (k % 4) * 3, k < 4 ? -1.4 : 1.4, '#17181b', '#f0ead8', k).map((g) => g.scale(1.15, 1.15, 1.15).translate(0, 4.6, 0)), box(0.7, 0.9, 0.06, -4.2 + (k % 4) * 3.4, 7.8, k < 4 ? -2.4 : 2.4, '#ffffff'));
  return out;
}

/** The one from the second floor. It has seen things and copied all of them. */
export function printer(): THREE.BufferGeometry[] {
  return [
    box(9, 8, 7, 0, 5, 0, '#d9dde0'), box(9.2, 1.4, 7.2, 0, 9.4, 0, '#4b4f57'), part(new THREE.BoxGeometry(9, 0.6, 7).rotateZ(0.5).translate(-0.8, 12.2, 0), col('#4b4f57')), box(7.6, 0.1, 5.6, 0, 10.2, 0, '#7dffb0'), ...[-3, 3].flatMap((x) => [wheel(x, 3, 1), wheel(x, -3, 1)]),
    // Two warning lights and a tray, which make a face.
    box(0.3, 1.4, 1.4, 4.6, 7.4, -1.8, '#e0322b'), box(0.3, 1.4, 1.4, 4.6, 7.4, 1.8, '#e0322b'), box(0.3, 1.4, 5, 4.6, 4.6, 0, '#17181b'), box(3.4, 0.25, 4.6, 6.2, 4.2, 0, '#b9c0c5'), ...[0, 1, 2, 3, 4, 5].map((k) => part(new THREE.BoxGeometry(1.8, 0.06, 1.3).rotateZ(k * 0.5).rotateX(k).translate(7 + k * 1.1, 4.6 + (k % 3) * 1.6, Math.sin(k * 2) * 3), col('#ffffff'))),
    ...[2, 4].map((y) => box(8, 0.12, 0.12, 0, y, 3.6, '#8b9197')), box(2.6, 1.6, 0.2, -2, 7.2, 3.6, '#57c7e8'),
  ];
}

export function drone(): THREE.BufferGeometry[] {
  return [
    part(new THREE.SphereGeometry(2.4, 12, 8).scale(1.2, 0.7, 1).translate(0, 3, 0), col('#26292d')), part(new THREE.SphereGeometry(1.3, 12, 8).translate(2.2, 2.6, 0), col('#ffffff')), part(new THREE.SphereGeometry(0.8, 10, 6).translate(3.1, 2.5, 0), col('#c4262e')), part(new THREE.SphereGeometry(0.35, 8, 5).translate(3.75, 2.5, 0), col('#17181b')),
    ...[-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [part(stick(v(0, 3.4, 0), v(i * 4, 4, j * 4), 0.3), col('#8b9197')), part(new THREE.TorusGeometry(2, 0.2, 5, 14).rotateX(Math.PI / 2).translate(i * 4, 4.3, j * 4), col('#ffc81f')), box(3.6, 0.08, 0.4, i * 4, 4.4, j * 4, '#d9dee2'), box(0.4, 0.08, 3.6, i * 4, 4.4, j * 4, '#d9dee2')])), box(3, 2, 0.1, -0.4, 4.9, 0, '#ffffff'), box(2, 0.24, 0.16, -0.4, 5.3, 0, '#c4262e'),
  ];
}

/** The last human boss, still at his desk, under forty square metres of gold. The cabinet hangs from it separately. */
export function parachute(): THREE.BufferGeometry[] {
  const out = [
    box(9, 0.7, 5, 2.4, 4.6, 0, '#6b3a22'), box(1, 3.6, 4.6, -1, 2.8, 0, '#5b3018'), box(1, 3.6, 4.6, 5.6, 2.8, 0, '#5b3018'), box(1.4, 0.7, 2.6, 4, 5.3, 0.4, '#e9b04a'), part(new THREE.CylinderGeometry(0.3, 0.3, 1.8, 7).translate(4.6, 5.8, -1.6), col('#2f7f56')),
    box(3.4, 0.7, 3.8, -4, 3.4, 0, '#7a1f22'), box(0.9, 7, 3.8, -5.6, 6.2, 0, '#7a1f22'), part(new THREE.CylinderGeometry(1.5, 1.4, 3.6, 9).translate(-3.8, 5.6, 0), col('#1b2435')), box(0.12, 2.6, 1, -2.4, 6, 0, '#ffffff'), box(0.14, 2.4, 0.5, -2.32, 5.9, 0, '#ffc81f'), part(new THREE.IcosahedronGeometry(1.35, 2).translate(-3.6, 8.7, 0), col('#e0a880')),
    part(new THREE.TorusGeometry(1.25, 0.35, 5, 14).rotateX(Math.PI / 2).translate(-3.8, 9, 0), col('#e9ecee')), box(0.2, 0.35, 1.5, -2.35, 8.3, 0, '#ffffff'), ...[-1, 1].map((s) => part(stick(v(-3.8, 6.8, s * 1.4), v(-0.4, 9.4, s * 3), 0.4), col('#1b2435'))),
  ];
  // The canopy, in panels.
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    out.push(part(new THREE.SphereGeometry(14, 3, 6, a, Math.PI / 6, 0, Math.PI * 0.42).scale(1, 0.72, 1).translate(0, 21, 0), col(k % 2 ? '#ffc81f' : '#f0a81f')), part(stick(v(Math.cos(a) * 13, 23.6, Math.sin(a) * 13), v(Math.cos(a) * 2.4 - 1.5, 9.8, Math.sin(a) * 2.2), 0.1), col('#8a6a1a')));
  }
  return out;
}

// ------------------------------------------------------------------ the Moon

const blob = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, c: string, detail = 1) => part(new THREE.IcosahedronGeometry(r, detail).scale(sx, sy, sz).translate(x, y, z), col(c));
/** A ring to put a head in: glass would hide it, so there is only the rim and a shine. */
const bowl = (r: number, x: number, y: number, z: number) => [
  part(new THREE.TorusGeometry(r, r * 0.09, 5, 18).translate(x, y, z), col('#dff4ff')), part(new THREE.TorusGeometry(r, r * 0.09, 5, 18).rotateY(Math.PI / 2).translate(x, y, z), col('#dff4ff')),
  part(new THREE.TorusGeometry(r * 0.72, r * 0.16, 5, 16).rotateX(Math.PI / 2).translate(x, y - r * 0.72, z), col('#ffc81f')), blob(r * 0.16, 1, 1.6, 1, x + r * 0.62, y + r * 0.6, z + r * 0.4, '#ffffff', 0),
];
/** Short thick legs that step in turn. */
const trotter = (x: number, z: number, high: number, r: number, phase: number, c: string, foot: string) => {
  const step = (_x: number, y: number): [number, number] => [phase, Math.max(0, 1 - y / high) * 2.4];
  return [part(new THREE.CylinderGeometry(r, r * 0.8, high, 7).translate(x, high / 2, z), col(c), step), part(new THREE.CylinderGeometry(r * 0.95, r, high * 0.22, 7).translate(x, high * 0.11, z), col(foot), step)];
};

/** She went over it once. Coming back is harder than it looks. */
export function cow(): THREE.BufferGeometry[] {
  const [white, black, pink] = ['#fbf7ee', '#1f1c1b', '#eda3a8'];
  return [
    blob(2.2, 1.6, 1, 1, 0, 4.2, 0, white, 2), blob(1.7, 1, 1, 1.02, -2.3, 4.4, 0, white, 2), blob(1.6, 1, 1.05, 1.05, 2.1, 4.4, 0, white, 2),
    // Patches, no two the same.
    ...[[0.4, 5.6, 1.1, 1.2, 0.6, 1.1], [-2.2, 5, -1.1, 1.3, 1, 0.8], [1.9, 4.2, 1.35, 0.9, 1.1, 0.45], [-1.5, 3.9, 1.6, 1.1, 0.9, 0.6], [0.7, 4.3, -1.85, 1.3, 1, 0.5], [2.7, 5.3, -0.7, 0.8, 0.7, 0.8]].map(([x, y, z, a, b, c]) => blob(1, a, b, c, x, y, z, black)),
    blob(0.95, 1, 0.8, 1, -1.5, 2.3, 0, pink), ...[-1, 1].flatMap((s) => [blob(0.2, 1, 1.6, 1, -1.7, 1.6, s * 0.4, '#d9777f', 0), blob(0.2, 1, 1.6, 1, -1.1, 1.6, s * 0.4, '#d9777f', 0)]),
    ...[[2.1, 1.05], [-2.4, 1.05]].flatMap(([x, z], k) => [...trotter(x, z, 3, 0.52, k ? Math.PI : 0, white, black), ...trotter(x, -z, 3, 0.52, k ? 0 : Math.PI, white, black)]),
    part(stick(v(2.9, 5, 0), v(4.4, 6.5, 0), 0.75), col(white)), blob(1.1, 1.05, 1, 0.92, 4.8, 7, 0, white), blob(0.72, 1, 0.75, 1.15, 5.8, 6.6, 0, pink), ...[-1, 1].flatMap((s) => [blob(0.12, 1, 1, 1, 6.45, 6.75, s * 0.3, '#8a4a52', 0), blob(0.22, 0.7, 1.2, 1, 5.55, 7.45, s * 0.5, '#15110e', 1), blob(0.5, 0.5, 0.45, 1.2, 4.3, 7.4, s * 1.25, black), part(new THREE.ConeGeometry(0.2, 0.8, 6).translate(4.5, 8.2, s * 0.45), col('#e6d3a4'))]), blob(0.55, 1, 0.8, 0.8, 4.9, 7.8, 0.1, black),
    ...bowl(2.15, 5.05, 7.1, 0),
    part(new THREE.TorusGeometry(0.95, 0.16, 5, 12).rotateY(Math.PI / 2).rotateZ(0.7).translate(3.7, 5.5, 0), col('#c4262e')), part(new THREE.CylinderGeometry(0.25, 0.6, 0.9, 8).translate(4.15, 4.1, 0), col('#ffc81f')), blob(0.18, 1, 1, 1, 4.15, 3.55, 0, '#8a6a1a', 0),
    part(stick(v(-3.8, 5, 0), v(-4.9, 3, 0.5), 0.13), col(white)), blob(0.35, 0.8, 1.5, 0.8, -5, 2.6, 0.5, black),
    // Air. It is mostly for the look of the thing.
    ...[-0.5, 0.5].map((z) => part(new THREE.CapsuleGeometry(0.45, 1.7, 3, 8).rotateZ(Math.PI / 2).translate(-0.4, 6.8, z), col('#c4262e'))), part(stick(v(0.8, 6.8, 0), v(3.6, 6, 0), 0.12), col('#33383d')),
  ];
}

/** Everybody in this buggy has their own island. Had. */
export function tourists(): THREE.BufferGeometry[] {
  const [gold, dark] = ['#ffc81f', '#26292d'];
  const rider = (x: number, z: number, hair: string) => [
    part(new THREE.CylinderGeometry(0.72, 0.62, 1.9, 8).translate(x, 4.1, z), col(gold)), box(0.9, 0.5, 1, x + 0.7, 3.2, z, gold), box(0.1, 0.8, 0.5, x + 0.68, 4.3, z, '#ffffff'), blob(0.62, 1, 1, 1, x, 5.8, z, '#eab08e'), blob(0.66, 1, 0.6, 1, x - 0.12, 6.2, z, hair), box(0.12, 0.22, 0.95, x + 0.57, 5.92, z, '#111318'), box(0.1, 0.1, 0.5, x + 0.58, 5.45, z, '#ffffff'), ...bowl(1.05, x, 5.9, z),
  ];
  return [
    box(9.6, 0.6, 4, 0, 2, 0, '#f4f1ea'), box(2.4, 1.2, 3.8, 4, 2.7, 0, '#f4f1ea'), box(0.2, 0.7, 3, 5.25, 2.7, 0, gold), ...[-1, 1].map((s) => blob(0.35, 0.6, 1, 1, 5.3, 3.1, s * 1.4, '#fff6cf')), ...[1.1, -2].flatMap((x) => [box(1.9, 0.5, 3.7, x, 2.6, 0, '#c4262e'), box(0.4, 1.8, 3.7, x - 1, 3.5, 0, '#c4262e')]),
    ...[-3.4, 3.4].flatMap((x) => [-2.5, 2.5].flatMap((z) => [part(new THREE.TorusGeometry(1.05, 0.42, 7, 14).translate(x, 1.45, z), col('#b9c0c5')), part(new THREE.CylinderGeometry(0.75, 0.75, 0.3, 10).rotateX(Math.PI / 2).translate(x, 1.45, z), col(gold)), box(2.9, 0.25, 1.1, x, 3, z, '#f4f1ea')])),
    part(new THREE.TorusGeometry(0.6, 0.1, 5, 12).rotateY(1.1).translate(2.4, 4, 0.95), col(dark)),
    ...rider(1.1, 0.95, '#d8d2c8'), ...rider(1.1, -0.95, '#f0d070'), ...rider(-2, 0.95, '#1d1512'), ...rider(-2, -0.95, '#b2622a'),
    // One arm up for the picture, one for the bottle.
    part(stick(v(1.2, 4.6, -1.5), v(2.4, 5.6, -2.3), 0.22), col(gold)), part(stick(v(2.4, 5.6, -2.3), v(4.6, 8.6, -3), 0.09), col(dark)), part(new THREE.BoxGeometry(0.16, 1.4, 0.8).rotateZ(0.5).translate(4.7, 8.9, -3), col('#111318')), part(new THREE.BoxGeometry(0.05, 1.1, 0.6).rotateZ(0.5).translate(4.6, 8.88, -3), col('#9fd8ff')),
    part(stick(v(-1.9, 4.6, 1.5), v(-1.3, 6.4, 2.3), 0.22), col(gold)), part(new THREE.CylinderGeometry(0.32, 0.32, 1.1, 8).translate(-1.2, 7.1, 2.35), col('#2f7f56')), part(new THREE.CylinderGeometry(0.11, 0.26, 0.7, 8).translate(-1.2, 7.95, 2.35), col(gold)), ...[0, 1, 2, 3, 4].map((k) => blob(0.17 + (k % 2) * 0.08, 1, 1, 1, -1.2 + Math.sin(k * 2.2) * 0.5, 8.5 + k * 0.35, 2.35 + Math.cos(k * 2.2) * 0.5, '#fff6cf', 0)),
    part(stick(v(-4.6, 2, -1.6), v(-4.8, 8.4, -1.6), 0.09), col('#8b9197')), box(1.9, 1.2, 0.08, -5.7, 7.7, -1.6, gold), box(1.5, 1.5, 3, -4, 3, 0, '#7a4a2a'), box(1.55, 0.2, 3.05, -4, 3.1, 0, gold),
  ];
}

/** One tardigrade: a bag on eight feet, facing +x, about three units tall. */
function bear(x: number, z: number, size: number, skin: string, gown: string, phase: number): THREE.BufferGeometry[] {
  const nose = '#8a6a58';
  const out = [
    ...[0, 1, 2, 3].map((k) => blob(1.45 - Math.abs(k - 1.4) * 0.12, 0.85, 1, 1.08, 1.7 - k * 1.25, 2.15 + Math.sin(k) * 0.08, 0, k === 0 ? skin : gown)), ...[0, 1, 2].map((k) => part(new THREE.TorusGeometry(1.28, 0.1, 4, 14).rotateY(Math.PI / 2).translate(1.08 - k * 1.25, 2.15, 0), col('#ffffff'))),
    blob(1.05, 1, 0.95, 1, 2.75, 2.3, 0, skin), part(new THREE.CylinderGeometry(0.42, 0.62, 0.8, 9).rotateZ(-Math.PI / 2).translate(3.85, 2.15, 0), col(skin)), part(new THREE.TorusGeometry(0.36, 0.13, 5, 10).rotateY(Math.PI / 2).translate(4.25, 2.15, 0), col(nose)), part(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 8).rotateZ(Math.PI / 2).translate(4.24, 2.15, 0), col('#3a2620')),
    ...[-1, 1].map((s) => blob(0.17, 1, 1, 1, 3.35, 2.85, s * 0.55, '#15110e', 1)), box(0.2, 0.7, 0.12, 1.35, 2.9, 1.35, '#ffffff'),
  ];
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const at = 1.9 - k * 1.25;
    const ph = phase + (k + (s > 0 ? 1 : 0)) * Math.PI;
    const step = (_x: number, y: number): [number, number] => [ph, Math.max(0, 1 - y / 1.5) * 1.6];
    out.push(part(new THREE.CylinderGeometry(0.5, 0.36, 1.35, 7).translate(at, 0.75, s * 0.95), col(skin), step), ...[-1, 0, 1].map((c) => part(new THREE.ConeGeometry(0.09, 0.45, 4).rotateZ(-1.9).translate(at + 0.45, 0.16, s * 0.95 + c * 0.2), col('#3a2620'), step)));
  }
  return out.map((g) => g.scale(size, size, size).translate(x, 0, z));
}

/** The Old Tenants. They were having a lie-down. */
export function tenants(): THREE.BufferGeometry[] {
  return [
    ...bear(3.4, 0.6, 1.25, '#d8b49c', '#7a3f58', 0), ...bear(-1.6, -4, 0.95, '#c9a48c', '#3f6b7a', 1), ...bear(-3.2, 3.8, 1.05, '#e0c0a8', '#5b7a3a', 2.2), ...bear(-7, -0.4, 0.8, '#d2ac94', '#b07a2a', 4),
    // Reading glasses, a nightcap, a suitcase, and a cup of something.
    ...[-1, 1].map((s) => part(new THREE.TorusGeometry(0.42, 0.09, 5, 12).rotateY(Math.PI / 2).translate(7.85, 3.6, s * 0.7 + 0.6), col('#26292d'))), part(new THREE.ConeGeometry(0.95, 2.2, 8).rotateZ(0.7).translate(0.4, 4, -4), col('#6b8fd6')), blob(0.32, 1, 1, 1, -0.5, 4.7, -4, '#ffffff'),
    box(2.6, 1.9, 0.9, -3.2, 1.3, 6.4, '#7a4a2a'), box(2.7, 0.2, 1, -3.2, 1.6, 6.4, '#ffc81f'), box(0.9, 0.3, 0.2, -3.2, 2.45, 6.4, '#24160d'), box(0.6, 0.5, 0.05, -3.7, 1, 6.9, '#c4262e'), part(new THREE.CylinderGeometry(0.4, 0.3, 0.6, 9).translate(5.4, 4.8, 0.6), col('#ffffff')), part(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 9).translate(5.4, 5.1, 0.6), col('#5b3018')),
  ];
}

/** Still collecting. Nobody told it to stop, or that there was a stop. */
export function rover(): THREE.BufferGeometry[] {
  const [white, dark, steel] = ['#f0eee6', '#26292d', '#8b9197'];
  return [
    box(8, 1.8, 5, 0, 3.8, 0, white), box(8.6, 0.3, 5.8, -0.2, 4.85, 0, '#1b3876'), ...[-3.2, -1.1, 1, 3.1].map((x) => box(0.08, 0.32, 5.8, x, 4.87, 0, '#9fb6d8')), box(8.6, 0.33, 0.08, -0.2, 4.87, 0, '#9fb6d8'), box(0.2, 1, 3, 4.05, 3.9, 0, '#ffc81f'),
    ...[-1, 1].flatMap((s) => [
      ...[-4, 0, 4].flatMap((x) => [part(new THREE.CylinderGeometry(1.3, 1.3, 1.2, 12).rotateX(Math.PI / 2).translate(x, 1.3, s * 3.9), col(dark)), part(new THREE.CylinderGeometry(0.7, 0.7, 1.26, 8).rotateX(Math.PI / 2).translate(x, 1.3, s * 3.9), col(steel)), ...[0, 1, 2, 3].map((k) => part(new THREE.BoxGeometry(2.72, 0.22, 1.22).rotateZ((k * Math.PI) / 4).translate(x, 1.3, s * 3.9), col('#4b4f57')))]),
      part(stick(v(-4, 1.6, s * 3.1), v(-2, 3.6, s * 2.8), 0.22), col(steel)), part(stick(v(-2, 3.6, s * 2.8), v(0, 1.6, s * 3.1), 0.22), col(steel)), part(stick(v(-2, 3.6, s * 2.8), v(4, 1.8, s * 3.1), 0.22), col(steel)),
    ]),
    // A neck, a wide head and one large interested eye.
    part(stick(v(2.6, 4.8, 1.4), v(2.8, 8.4, 1.4), 0.32), col(white)), box(1.5, 1.4, 3, 2.9, 9, 1.4, white), part(new THREE.CylinderGeometry(0.62, 0.62, 0.4, 14).rotateZ(Math.PI / 2).translate(3.8, 9, 1.4), col(dark)), part(new THREE.CylinderGeometry(0.4, 0.4, 0.46, 12).rotateZ(Math.PI / 2).translate(3.82, 9, 1.4), col('#e0322b')), blob(0.13, 1, 1, 1, 4.08, 9.2, 1.6, '#ffffff', 0), ...[-1, 1].map((s) => box(0.3, 0.45, 0.45, 3.7, 9.1, 1.4 + s * 1.05, '#33383d')),
    // The arm, with the bit that goes round.
    part(stick(v(4, 3.8, -1.5), v(6, 5.6, -1.8), 0.32), col(white)), blob(0.5, 1, 1, 1, 6, 5.6, -1.8, steel), part(stick(v(6, 5.6, -1.8), v(7.8, 3.6, -1.6), 0.28), col(white)), box(1.2, 1, 1.2, 7.9, 3.2, -1.6, '#ffc81f'), part(new THREE.ConeGeometry(0.42, 2, 8).rotateZ(Math.PI).translate(8, 1.7, -1.6), col(steel)), ...[0, 1, 2].map((k) => part(new THREE.TorusGeometry(0.38 - k * 0.1, 0.08, 4, 10).rotateX(Math.PI / 2 + 0.3).translate(8, 2.4 - k * 0.5, -1.6), col(dark))),
    // Samples. Somebody is in the third one.
    box(1.4, 0.4, 4.4, -2.9, 5.2, 0, steel), ...[-1.7, -0.6, 0.5, 1.6].flatMap((z, k) => [part(new THREE.CylinderGeometry(0.42, 0.42, 1.7, 9).translate(-2.9, 6.2, z), col(['#b9b5a8', '#ffd24a', '#dff4ff', '#8a8478'][k])), part(new THREE.CylinderGeometry(0.46, 0.46, 0.3, 9).translate(-2.9, 7.2, z), col('#c4262e'))]), ...[0, 0.32, 0.6].map((y) => blob(0.24, 1, 0.8, 1, -2.45, 5.85 + y, 0.5, '#4a1f12', 0)),
    part(new THREE.CylinderGeometry(1.1, 0.3, 0.5, 12).rotateZ(0.5).translate(-0.4, 6.4, -1.6), col(white)), part(stick(v(-0.3, 4.8, -1.6), v(-0.4, 6.3, -1.6), 0.1), col(steel)),
  ];
}

/** Out of warranty, not out of ideas. Origin near the bottom of the dish. */
export function satellite(): THREE.BufferGeometry[] {
  const [gold, blue, steel] = ['#f0a81f', '#1b3876', '#8b9197'];
  const wing = (s: number) => [
    part(stick(v(0, 5.4, s * 2), v(0, 5.4, s * 3.4), 0.16), col(steel)), ...[0, 1, 2].flatMap((k) => {
      // The last panel on one side is hanging off.
      const bent = s > 0 && k === 2;
      const at = (g: THREE.BufferGeometry) => (bent ? g.rotateX(0.55).translate(0, 4.75, s * 8.4) : g.translate(0, 5.4, s * (4.5 + k * 2.1)));
      return [part(at(new THREE.BoxGeometry(3.6, 0.14, 1.95)), col(blue)), ...[-1.2, 0, 1.2].map((x) => part(at(new THREE.BoxGeometry(0.08, 0.2, 1.95).translate(x, 0, 0)), col('#7fa3e0'))), part(at(new THREE.BoxGeometry(3.6, 0.2, 0.08)), col('#7fa3e0'))];
    }),
  ];
  return [
    box(3.4, 3.4, 3.4, 0, 5.4, 0, gold), ...[[1.72, 5.9, 0.6, 0.4], [1.72, 4.7, -0.8, -0.5], [1.72, 6.2, -0.9, 0.9]].map(([x, y, z, a]) => part(new THREE.BoxGeometry(0.12, 1, 1.2).rotateX(a).translate(x, y, z), col('#ffd96a'))), ...[-1, 1].flatMap((s) => [part(new THREE.BoxGeometry(1.4, 1.2, 0.1).rotateZ(s * 0.5).translate(-0.4, 5.6, s * 1.72), col('#ffd96a')), ...wing(s)]), box(3.5, 0.3, 3.5, 0, 7.15, 0, steel), box(3.5, 0.3, 3.5, 0, 3.65, 0, steel),
    // It sweeps the floor with this.
    part(new THREE.CylinderGeometry(0.4, 2.7, 1.3, 18, 1, true).rotateZ(0.35).translate(1.3, 2.4, 0), col('#ffffff')), part(new THREE.CylinderGeometry(0.38, 2.6, 1.2, 18, 1, true).scale(-1, 1, 1).rotateZ(0.35).translate(1.32, 2.38, 0), col('#c9ced1')), part(stick(v(0.7, 3.4, 0), v(2, 0.6, 0), 0.12), col(steel)), blob(0.35, 1, 1, 1, 2.05, 0.5, 0, '#e0322b'),
    // One red light, so you know it is thinking about you.
    part(new THREE.CylinderGeometry(0.75, 0.75, 0.4, 14).rotateZ(Math.PI / 2).translate(1.85, 5.6, 0), col('#17181b')), blob(0.45, 0.5, 1, 1, 2.05, 5.6, 0, '#e0322b'), part(stick(v(-1, 7.2, 0.8), v(-2.4, 10, 1.4), 0.08), col(steel)), blob(0.2, 1, 1, 1, -2.4, 10, 1.4, '#ffffff', 0), part(stick(v(-0.8, 7.2, -0.8), v(-1.4, 9.4, -2), 0.08), col(steel)), box(1.4, 0.8, 0.06, 0.9, 6.5, 1.76, '#ffffff'), box(1, 0.16, 0.08, 0.9, 6.5, 1.77, '#c4262e'),
  ];
}

/** Four billion years of cheese, and a waistcoat it no longer does up. */
export function mite(): THREE.BufferGeometry[] {
  const [cream, skin, brown, gold] = ['#f3dfae', '#e6c78a', '#8a5426', '#ffc81f'];
  const out = [
    blob(8.6, 1.22, 0.86, 1.02, -3, 9.4, 0, cream, 3), blob(6, 0.9, 0.85, 1.02, 5, 8.2, 0, skin, 2), blob(2.9, 1.15, 0.85, 1, 10.3, 7, 0, skin, 2),
    // Jaws like a pair of pliers, and very small eyes.
    ...[-1, 1].flatMap((s) => [part(stick(v(12, 6.6, s * 0.9), v(14.6, 6, s * 1.5), 0.62), col(brown)), part(stick(v(14.6, 6, s * 1.5), v(16.2, 5.4, s * 0.25), 0.45), col(brown)), part(stick(v(11.4, 6, s * 2), v(13.8, 3.8, s * 2.6), 0.34), col(brown)), blob(0.42, 1, 1, 1, 12.4, 8.5, s * 1.15, '#15110e', 1), part(new THREE.BoxGeometry(0.3, 0.35, 1.7).rotateX(s * -0.35).translate(12.5, 9.3, s * 1.2), col(brown))]),
    // Monocle, on a chain.
    part(new THREE.TorusGeometry(0.95, 0.17, 6, 18).rotateY(Math.PI / 2).translate(12.75, 8.5, 1.15), col(gold)), part(stick(v(12.7, 7.6, 1.6), v(9.6, 4.6, 4.2), 0.09), col(gold)),
    // The waistcoat goes round the shoulders and stops there.
    part(new THREE.CylinderGeometry(6.05, 6.5, 3.4, 26, 1, true).scale(0.88, 1, 1).rotateZ(Math.PI / 2).translate(3.7, 8.2, 0), col('#5a1f2c')), ...[-1, 1].map((s) => part(new THREE.TorusGeometry(6.1, 0.22, 5, 28).scale(1, 0.89, 1).rotateY(Math.PI / 2).translate(3.7 + s * 1.7, 8.2, 0), col(gold))), ...[0, 1, 2].map((k) => blob(0.42, 1, 1, 1, 2.8 + k * 0.9, 13.75 - k * 0.1, 0, gold)),
    // Everybody's keys.
    part(new THREE.TorusGeometry(1.3, 0.2, 5, 16).translate(3.4, 5, 6.6), col(gold)), ...[-0.7, 0, 0.7].flatMap((x, k) => [part(stick(v(3.4 + x, 3.9, 6.6), v(3.4 + x * 1.7, 1.7, 6.7), 0.17), col(['#c9ced1', gold, '#c9ced1'][k])), box(0.6, 0.25, 0.16, 3.7 + x * 1.7, 1.9, 6.7, ['#c9ced1', gold, '#c9ced1'][k])]),
  ];
  for (const s of [-1, 1]) [7.6, 5, -2.5, -6].forEach((x, k) => {
    const phase = (k + (s > 0 ? 1 : 0)) % 2 ? Math.PI : 0;
    const lean = [4.4, 1.6, -2.4, -5][k];
    const step = (_x: number, y: number, z: number): [number, number] => [phase, Math.max(0, (Math.abs(z) - 4) / 8) * Math.max(0.3, 1 - y / 9) * 3.4];
    const [hip, knee, foot] = [v(x, 5.4, s * 4.4), v(x + lean * 0.55, 6.4, s * 9.4), v(x + lean, 0.3, s * 12)];
    out.push(part(stick(hip, knee, 1), col(brown), step), part(stick(knee, foot, 0.72), col('#a86a34'), step), part(new THREE.IcosahedronGeometry(1.02, 1).translate(knee.x, knee.y, knee.z), col('#a86a34'), step), part(new THREE.ConeGeometry(0.5, 1.6, 5).rotateZ(-1.3).translate(foot.x + 0.7, 0.4, foot.z), col('#3a2010'), step));
  });
  // Long hair, everywhere it should not be.
  for (let k = 0; k < 34; k++) {
    const a = k * 2.4;
    const up = 0.98 - (k / 34) * 0.88;
    const r = Math.sqrt(1 - up * up);
    const n = v(Math.cos(a) * r, up, Math.sin(a) * r);
    const root = v(-3 + n.x * 10.2, 9.4 + n.y * 7.2, n.z * 8.5);
    const mid = root.clone().add(v(n.x * 2.6 - 1.2, n.y * 2.8, n.z * 2.6));
    out.push(part(stick(root, mid, 0.14), col('#fff8e4')), part(stick(mid, mid.clone().add(v(n.x * 1.6 - 2.6, n.y * 1 - 0.4, n.z * 1.8)), 0.09), col('#fff8e4')));
  }
  // Lunch, and what is left of the last one.
  const wedge = (x: number, y: number, z: number, size: number, turn: number) => part(new THREE.CylinderGeometry(size, size, size * 0.7, 3).rotateY(turn).translate(x, y, z), col('#ffc53a'));
  out.push(wedge(-4, 17, 1.4, 2.1, 0.4), wedge(-7.6, 15.6, -2.4, 1.4, 1.5), wedge(-1, 16.5, -3, 1.1, 2.4), ...[[-3.2, 17.8, 2.6], [-4.8, 17.8, 1], [-7.2, 16.2, -2]].map(([x, y, z]) => blob(0.42, 1, 0.5, 1, x, y, z, '#c98a1f')));
  return out;
}

/** Nobody asked. Swims with the whole back half. */
export function whale(): THREE.BufferGeometry[] {
  const [blue, pale, dark] = ['#3b5fa8', '#dfe9f7', '#2a4480'];
  const swim = (x: number): [number, number] => [0, Math.max(0, -x - 2) * 0.16];
  return [
    part(new THREE.IcosahedronGeometry(3.6, 2).scale(1.55, 0.95, 1.05).translate(1.4, 5.4, 0), col(blue)), part(new THREE.IcosahedronGeometry(3.4, 2).scale(1.5, 0.75, 1.02).translate(1.8, 4.3, 0), col(pale)),
    part(new THREE.IcosahedronGeometry(2.4, 1).scale(1.6, 0.8, 0.9).translate(-4.4, 5.8, 0), col(blue), swim), part(stick(v(-6, 6, 0), v(-10, 7.6, 0), 1), col(blue), swim),
    ...[-1, 1].flatMap((s) => [
      part(new THREE.IcosahedronGeometry(1.6, 1).scale(0.8, 0.2, 1.5).rotateY(s * 0.6).translate(-11, 7.9, s * 1.7), col(dark), swim), part(new THREE.IcosahedronGeometry(1.7, 1).scale(0.7, 0.22, 1.6).rotateY(s * 0.5).rotateX(s * 0.45).translate(1, 3.2, s * 4.6), col(dark)),
      blob(0.42, 1, 1, 0.6, 4.9, 5.3, s * 3.05, '#15110e'), blob(0.14, 1, 1, 1, 5.1, 5.5, s * 3.3, '#ffffff', 0), part(stick(v(4.2, 3.9, s * 3.25), v(6.6, 4.5, s * 1.9), 0.13), col(dark)), blob(0.5, 1, 0.6, 0.4, 4.1, 4.4, s * 3.25, '#f0a0b0', 1),
    ]),
    // Grooves under the chin.
    ...[-1.4, -0.5, 0.5, 1.4].map((z) => part(stick(v(6.1, 3.1, z * 0.7), v(-1, 1.85, z), 0.12), col('#a9bddb'))),
    // A hat for the blowhole, and constellations.
    ...bowl(1.3, 1.6, 9, 0), blob(0.35, 1, 1.4, 1, 1.6, 8.9, 0, '#bfeaff'), blob(0.25, 1, 1, 1, 1.2, 9.4, 0.2, '#ffffff', 0),
    ...[[-1.4, 8.4, 1.2], [-0.4, 8.35, -1.7], [3.6, 8.2, 1], [4.4, 7.7, -1.2], [-3, 7.5, 0.7], [-2.2, 7.5, 2.1], [0.6, 7.6, 2.7], [3, 7.6, -2.4], [-4.8, 7.6, -0.3]].map(([x, y, z], k) => blob(0.2 + (k % 3) * 0.08, 1, 1, 1, x, y, z, k % 4 ? '#ffffff' : '#ffd24a', 0)),
  ];
}

/** One careful owner. Has been meaning to turn round. */
export function roadster(): THREE.BufferGeometry[] {
  const [red, deep, chrome, dark] = ['#d8231f', '#a81714', '#dfe5e9', '#1a1c20'];
  return [
    part(new THREE.CapsuleGeometry(1.7, 7.4, 4, 12).rotateZ(Math.PI / 2).scale(1, 0.62, 1.25).translate(0, 2.5, 0), col(red)), box(4.2, 0.7, 3.7, 3, 3.25, 0, red), box(2.6, 0.9, 3.7, -3.6, 3.3, 0, red), box(3.6, 0.5, 3, -0.6, 3.35, 0, dark), box(9.6, 0.16, 4.3, 0, 2.5, 0, chrome), box(0.7, 1.5, 2.9, -2.1, 3.9, 0, '#f0e2c4'),
    ...[-3.3, 3.3].flatMap((x) => [-1.95, 1.95].flatMap((z) => [part(new THREE.CylinderGeometry(1.2, 1.2, 0.8, 14).rotateX(Math.PI / 2).translate(x, 1.25, z), col(dark)), part(new THREE.CylinderGeometry(0.7, 0.7, 0.86, 10).rotateX(Math.PI / 2).translate(x, 1.25, z), col(chrome))])),
    ...[-1, 1].flatMap((s) => [blob(0.45, 0.7, 1, 1, 5, 2.9, s * 1.35, '#fff6cf'), blob(0.3, 0.6, 1, 1, -5.1, 2.9, s * 1.4, '#ff6a4a'), part(stick(v(1.2, 3.5, s * 1.6), v(0.7, 5, s * 1.45), 0.1), col(chrome))]), part(stick(v(0.7, 5, -1.45), v(0.7, 5, 1.45), 0.1), col(chrome)), box(0.08, 1.2, 2.8, 0.95, 4.25, 0, '#a9d8ea'),
    // The billionaire, one arm out of the window.
    part(new THREE.CylinderGeometry(0.75, 0.68, 1.9, 8).translate(-1.1, 4.6, 0.75), col('#f7f7f4')), box(0.1, 1, 0.55, -0.4, 4.7, 0.75, dark), blob(0.62, 1, 1.05, 1, -1.1, 6.3, 0.75, '#eab08e'), blob(0.68, 1, 0.55, 1, -1.25, 6.8, 0.75, '#4a2f1e'), box(0.12, 0.24, 1, -0.5, 6.4, 0.75, dark), ...bowl(1.1, -1.1, 6.4, 0.75), part(stick(v(-1, 5.1, 1.4), v(-0.6, 4.1, 2.3), 0.22), col('#f7f7f4')), part(stick(v(-0.6, 4.1, 2.3), v(0.6, 4, 2.4), 0.2), col('#f7f7f4')), part(new THREE.TorusGeometry(0.55, 0.09, 5, 12).rotateY(Math.PI / 2 - 0.3).translate(0.3, 4.4, 0.75), col(dark)),
    // Best Human, nine years running. He was on the panel.
    part(new THREE.CylinderGeometry(0.62, 0.2, 1, 9).translate(-1.1, 5.2, -0.85), col('#ffc81f')), box(0.6, 0.9, 0.6, -1.1, 4.3, -0.85, '#5b3018'), ...[-1, 1].map((s) => part(new THREE.TorusGeometry(0.3, 0.08, 4, 9).rotateY(Math.PI / 2).translate(-1.1, 5.3, -0.85 + s * 0.65), col('#ffc81f'))),
    // A surfboard. There has been no surf.
    part(new THREE.CapsuleGeometry(0.75, 6.6, 3, 10).scale(1, 1, 0.16).rotateZ(1.2).translate(-3.6, 5.6, -1.6), col('#ffd24a')), part(new THREE.CapsuleGeometry(0.16, 6.8, 3, 6).rotateZ(1.2).translate(-3.6, 5.6, -1.6), col('#1f7a8c')), part(stick(v(-4.4, 3.4, -1.6), v(-4.4, 5.2, -1.6), 0.14), col(chrome)),
    part(new THREE.CylinderGeometry(0.3, 0.42, 0.9, 8).rotateZ(Math.PI / 2).translate(-5.6, 1.8, 1), col(chrome)), box(3.2, 0.12, 0.6, 3, 3.65, 0, deep),
  ];
}

/** One termite in a hard hat, facing +x. */
function son(x: number, z: number, size: number, phase: number, vest: string): THREE.BufferGeometry[] {
  const [pale, band, head, dark] = ['#f3e6cb', '#d9bd8c', '#c98a3c', '#5b3018'];
  const out = [
    ...[0, 1, 2, 3].map((k) => blob(1.75 - Math.abs(k - 1.2) * 0.24, 0.72, 0.95, 1, -1.2 - k * 1.05, 2.3, 0, pale, 1)), ...[0, 1, 2].map((k) => part(new THREE.TorusGeometry(1.56 - k * 0.14, 0.13, 4, 14).rotateY(Math.PI / 2).translate(-1.75 - k * 1.05, 2.3, 0), col(band))),
    blob(1.15, 1, 1, 1, 0.5, 2.4, 0, vest), box(0.5, 1.5, 0.12, 0.55, 2.6, 1.12, '#fff3a0'), box(0.5, 1.5, 0.12, 0.55, 2.6, -1.12, '#fff3a0'), part(new THREE.TorusGeometry(1.2, 0.2, 5, 14).rotateY(Math.PI / 2).translate(-0.4, 2.3, 0), col(dark)), box(0.6, 0.8, 0.4, -0.4, 1.7, 1.25, '#8a5426'), part(stick(v(-0.4, 1.7, 1.5), v(-0.4, 3, 1.55), 0.1), col('#8b9197')),
    blob(1.2, 1.1, 0.95, 1, 2.3, 2.9, 0, head), ...[-1, 1].flatMap((s) => [part(stick(v(3.2, 2.5, s * 0.6), v(4.2, 2.3, s * 0.15), 0.24), col(dark)), blob(0.18, 1, 1, 1, 3.2, 3.3, s * 0.62, '#15110e', 1), part(stick(v(2.9, 3.6, s * 0.5), v(4.4, 4.6, s * 1.3), 0.09), col(head)), ...[0.4, 0.8].map((t) => blob(0.16, 1, 1, 1, 2.9 + 1.5 * t, 3.6 + t, s * (0.5 + 0.8 * t), pale, 0))]),
    part(new THREE.SphereGeometry(1.15, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(2.1, 3.5, 0), col('#ffc81f')), part(new THREE.CylinderGeometry(1.45, 1.45, 0.16, 12).translate(2.25, 3.5, 0), col('#e0a81f')), box(2, 0.25, 0.35, 2.1, 4.6, 0, '#e0a81f'),
  ];
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    const at = 1.2 - k * 0.85;
    const step = (_x: number, y: number): [number, number] => [phase + (k + (s > 0 ? 1 : 0)) * Math.PI, Math.max(0, 1 - y / 2) * 1.5];
    out.push(part(stick(v(at, 2, s * 0.8), v(at + (1 - k) * 0.5, 1.6, s * 1.9), 0.22), col(head), step), part(stick(v(at + (1 - k) * 0.5, 1.6, s * 1.9), v(at + (1 - k) * 0.9, 0.1, s * 2.3), 0.18), col(head), step));
  }
  return out.map((g) => g.scale(size, size, size).translate(x, 0, z));
}

/** Mound & Sons. These are some of the sons. */
export function termites(): THREE.BufferGeometry[] {
  return [
    ...son(1.4, 0, 1.3, 0, '#e2551d'), ...son(-1.6, -5, 0.95, 1.2, '#1f7a8c'), ...son(-2.4, 5, 1, 2.4, '#e2551d'), ...son(-7, 0.6, 0.85, 3.5, '#1f7a8c'),
    // A barrow of wet mud, and the plans.
    part(new THREE.CylinderGeometry(1.7, 1, 1.5, 4).rotateY(Math.PI / 4).scale(1.3, 1, 1).translate(9.6, 2.2, 0), col('#2f8f6b')), blob(1.35, 1.25, 0.6, 1, 9.6, 3, 0, '#7a5230', 1), part(new THREE.CylinderGeometry(0.75, 0.75, 0.4, 12).rotateX(Math.PI / 2).translate(11.6, 0.8, 0), col('#17181b')), ...[-1, 1].flatMap((s) => [part(stick(v(11.6, 0.8, s * 0.35), v(6, 2.9, s * 1.1), 0.14), col('#8a5426')), part(stick(v(8.6, 1.6, s * 0.8), v(8.3, 0.1, s * 0.9), 0.14), col('#33383d'))]), part(stick(v(10, 3, 0.4), v(9, 5.6, 0.9), 0.12), col('#8a5426')), box(0.7, 0.9, 0.1, 9, 5.8, 0.9, '#8b9197'),
    part(new THREE.CylinderGeometry(0.32, 0.32, 3.2, 8).rotateX(Math.PI / 2).translate(-2.6, 4.9, 5), col('#6fa8dc')),
  ];
}

/** Two weeks, half board. */
export function saucer(): THREE.BufferGeometry[] {
  const [steel, dark, green] = ['#cfd8de', '#6f7d88', '#7ccf4a'];
  const guest = (x: number, z: number, shirt: string) => [
    part(new THREE.CylinderGeometry(0.5, 0.62, 1.3, 8).translate(x, 6.1, z), col(shirt)), ...[0, 1, 2, 3, 4].map((k) => blob(0.14, 1, 1, 1, x + Math.cos(k * 1.3) * 0.56, 5.8 + (k % 3) * 0.3, z + Math.sin(k * 1.3) * 0.56, '#fff6cf', 0)), blob(0.72, 1, 1, 1, x, 7.4, z, green, 1),
    ...[-1, 1].map((s) => blob(0.24, 0.6, 1.3, 0.9, x + 0.62, 7.45, z + s * 0.28, '#111318', 1)), part(new THREE.CylinderGeometry(1.05, 1.15, 0.12, 12).translate(x - 0.05, 7.9, z), col('#ecc866')), part(new THREE.CylinderGeometry(0.5, 0.62, 0.5, 10).translate(x - 0.05, 8.2, z), col('#ecc866')), part(new THREE.CylinderGeometry(0.64, 0.64, 0.16, 10).translate(x - 0.05, 8.03, z), col('#c4262e')),
  ];
  return [
    part(new THREE.CylinderGeometry(3.2, 7, 1.5, 24).translate(0, 4.75, 0), col(steel)), part(new THREE.CylinderGeometry(7, 7, 0.4, 24).translate(0, 3.8, 0), col('#c4262e')), part(new THREE.CylinderGeometry(7, 3, 1.4, 24).translate(0, 2.9, 0), col(dark)), part(new THREE.CylinderGeometry(2.9, 2.9, 0.4, 18).translate(0, 5.5, 0), col('#4a5661')),
    ...Array.from({ length: 12 }, (_, k) => blob(0.38, 1, 1, 1, Math.cos((k / 12) * Math.PI * 2) * 6.5, 4.15, Math.sin((k / 12) * Math.PI * 2) * 6.5, k % 2 ? '#ffd24a' : '#7dffb0', 1)),
    ...guest(0.7, 0.95, '#e2551d'), ...guest(0.3, -1, '#1f7a8c'), part(new THREE.TorusGeometry(2.75, 0.16, 5, 24).rotateX(Math.PI / 2).translate(0, 5.75, 0), col('#ffffff')),
    // The dome is only its ribs, so you can see who is in it.
    ...[0, 1, 2].map((k) => part(new THREE.TorusGeometry(2.8, 0.08, 4, 18, Math.PI).scale(1, 1.25, 1).rotateY((k * Math.PI) / 3 + 0.5).translate(0, 5.7, 0), col('#dff6ff'))),
    // A deckchair, a rubber ring, and the beam.
    ...[-1, 1].flatMap((s) => [part(stick(v(-6.2, 4.7, s * 0.9 + 1), v(-3.4, 6.9, s * 0.9 + 1), 0.13), col('#a8743f')), part(stick(v(-3.6, 4.9, s * 0.9 + 1), v(-5.4, 6.5, s * 0.9 + 1), 0.13), col('#a8743f'))]), ...[0, 1, 2, 3].map((k) => part(new THREE.BoxGeometry(3.2, 0.1, 0.42).rotateZ(0.66).translate(-4.75, 5.95, 0.34 + k * 0.44), col(k % 2 ? '#ffffff' : '#1f4e8c'))),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => part(new THREE.TorusGeometry(1.05, 0.36, 6, 4, Math.PI / 4).rotateZ((k * Math.PI) / 4).rotateX(Math.PI / 2 - 0.25).translate(-1.4, 5, -4.6), col(k % 2 ? '#ffffff' : '#e23b30'))),
    ...[0, 1, 2].map((k) => part(new THREE.TorusGeometry(1.5 + k * 0.55, 0.13, 4, 20).rotateX(Math.PI / 2).translate(0, 1.7 - k * 0.75, 0), col('#b6ff7a'))), part(new THREE.CylinderGeometry(1.5, 1.5, 0.3, 16).translate(0, 2.15, 0), col('#eaffb8')),
  ];
}

/** Sorry we missed you. */
export function parcels(): THREE.BufferGeometry[] {
  const [card, tape, dark, orange] = ['#c99a62', '#efe0c0', '#26292d', '#f07f1f'];
  const one = (x: number, y: number, z: number, size: number, turn: number, w: number, h: number) => {
    const out = [
      blob(1.3, 1.2, 0.55, 1, 0, 0, 0, '#e9ecee'), box(1.6, 0.18, 1.34, 0, 0.55, 0, orange), part(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 10).rotateZ(Math.PI / 2).translate(1.45, 0, 0), col(dark)), blob(0.2, 1, 1, 1, 1.62, 0, 0, '#e0322b', 1),
      ...[-1, 1].flatMap((p) => [-1, 1].flatMap((q) => [part(stick(v(p * 0.7, 0.1, q * 0.6), v(p * 2.1, 0.5, q * 1.9), 0.2), col(dark)), part(new THREE.CylinderGeometry(0.18, 0.18, 0.5, 6).translate(p * 2.1, 0.7, q * 1.9), col(dark)), part(new THREE.BoxGeometry(2.7, 0.08, 0.3).rotateY(p * q * 0.7 + p).translate(p * 2.1, 0.98, q * 1.9), col('#59626f')), part(new THREE.TorusGeometry(1.35, 0.09, 4, 14).rotateX(Math.PI / 2).translate(p * 2.1, 0.9, q * 1.9), col(orange))])),
      ...[-1, 1].map((s) => part(stick(v(0, -0.4, s * 0.7), v(0, -1.1, s * w * 0.36), 0.13), col(dark))),
      box(w, h, w * 0.85, 0, -1.1 - h / 2, 0, card), box(w + 0.04, h + 0.04, 0.35, 0, -1.1 - h / 2, 0, tape), box(0.06, h * 0.4, w * 0.35, w / 2 + 0.03, -1.1 - h * 0.6, w * 0.2, '#ffffff'),
    ];
    return out.map((g) => g.rotateY(turn).scale(size, size, size).translate(x, y, z));
  };
  return [
    ...one(1.6, 5.6, 0, 1.2, 0, 2.8, 2.2), ...one(-3.6, 8, -3.4, 0.85, 0.35, 2, 2.6), ...one(-3.4, 6.4, 3.8, 0.9, -0.3, 3, 1.3),
    // The card.
    part(new THREE.BoxGeometry(0.1, 1.9, 2.8).rotateZ(-0.35).translate(5.4, 3, 0), col('#ffffff')), part(new THREE.BoxGeometry(0.13, 0.5, 2.8).rotateZ(-0.35).translate(5.64, 3.66, 0), col('#c4262e')), ...[0, 1].map((k) => part(new THREE.BoxGeometry(0.13, 0.14, 2).rotateZ(-0.35).translate(5.4 - k * 0.15, 3 - k * 0.42, 0), col('#59626f'))), part(stick(v(3.6, 5, 0), v(5.7, 4, 0), 0.1), col(dark)),
  ];
}

/** Has been following the smell since the lawn. The front is mostly nose. */
export function anteater(): THREE.BufferGeometry[] {
  const [fur, dark, pale, claw] = ['#6d6480', '#221d33', '#efe9f7', '#f3e6cb'];
  const wag = (x: number): [number, number] => [0, Math.max(0, -x - 9) * 0.12];
  // The stripe they all have, from the chin back over the shoulder, edged in white.
  const striped = (g: THREE.BufferGeometry) => {
    const [p, c] = [g.getAttribute('position'), g.getAttribute('color')];
    for (let i = 0; i < p.count; i += 3) {
      const [x, y, z] = [0, 1, 2].map((k) => (p.getComponent(i, k) + p.getComponent(i + 1, k) + p.getComponent(i + 2, k)) / 3);
      const off = Math.abs(y - (10.4 + (x + 4) * 0.27));
      const wide = Math.max(0, x + 5) * 0.17;
      if (Math.abs(z) < 1.5 || off > wide + 0.55) continue;
      const paint = col(off < wide ? dark : pale);
      for (let k = 0; k < 3; k++) c.setXYZ(i + k, paint.r, paint.g, paint.b);
    }
    return g;
  };
  const out = [
    striped(blob(6, 1.35, 0.92, 0.92, -2.5, 11.4, 0, fur, 4)), striped(blob(5, 1.05, 1.02, 0.95, 4.2, 12.2, 0, fur, 4)), part(stick(v(6.4, 13, 0), v(11.4, 12.4, 0), 3), col(fur)), blob(2.9, 1.2, 1, 0.95, 11.6, 12.6, 0, fur, 2),
    // The nose, and then some more of the nose.
    part(new THREE.CylinderGeometry(0.85, 2.3, 9.5, 12).rotateZ(-Math.PI / 2 - 0.3).translate(17.2, 11, 0), col('#857b9a')), blob(0.95, 1, 1, 1, 21.8, 9.6, 0, dark), ...[-1, 1].map((s) => blob(0.2, 1, 1, 1, 22.6, 9.9, s * 0.4, '#000000', 0)),
    part(stick(v(22, 9, 0), v(24.6, 6, 0.4), 0.36), col('#e8788a')), part(stick(v(24.6, 6, 0.4), v(25.6, 3, 0.2), 0.32), col('#e8788a')), part(stick(v(25.6, 3, 0.2), v(28, 1.6, -0.6), 0.28), col('#e8788a')), blob(0.45, 1.3, 0.8, 1, 28.3, 1.6, -0.7, '#e8788a'),
    // Somebody is stuck to it.
    ...[0, 0.42, 0.85].map((x, k) => blob(0.34, 1, 0.9, 0.9, 25.9 + x, 3.8 - k * 0.1, 0.5, '#4a2f28', 0)),
    ...[-1, 1].flatMap((s) => [blob(0.5, 1, 1, 0.7, 13.6, 13.2, s * 2.15, '#0f0b16'), blob(0.17, 1, 1, 1, 13.9, 13.5, s * 2.45, '#ffffff', 0), blob(1, 0.6, 1, 0.5, 10, 14.7, s * 2.1, dark)]),
    // Napkin. It has been tucked in since the kitchen.
    part(new THREE.CylinderGeometry(3, 3.2, 1.3, 16, 1, true).rotateZ(Math.PI / 2 - 0.1).translate(8.8, 12.6, 0), col('#ffffff')), part(new THREE.BoxGeometry(0.3, 6.6, 6).rotateZ(-0.35).translate(9.6, 7.9, 0), col('#ffffff')), ...[-2, 0, 2].map((z) => part(new THREE.BoxGeometry(0.36, 6.62, 0.6).rotateZ(-0.35).translate(9.62, 7.9, z), col('#d8324a'))), ...[-1, 1].map((k) => part(new THREE.BoxGeometry(0.4, 0.6, 6.02).rotateZ(-0.35).translate(9.62 + k * 0.6, 7.9 + k * 1.7, 0), col('#d8324a'))),
    // A bowler.
    part(new THREE.SphereGeometry(2.1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.05, 1).translate(11, 15.2, 0), col('#17141f')), part(new THREE.CylinderGeometry(3.1, 3.1, 0.3, 18).translate(11, 15.2, 0), col('#17141f')), part(new THREE.CylinderGeometry(2.16, 2.16, 0.7, 16).translate(11, 15.7, 0), col('#c4262e')),
  ];
  // The tail is a hedge.
  out.push(part(stick(v(-9, 11, 0), v(-22, 9, 0), 1.6), col(fur), wag));
  for (let k = 0; k < 84; k++) {
    const t = ((k * 37) % 84) / 84;
    const round = k * 2.39996;
    const fat = Math.sin(Math.PI * (0.18 + t * 0.72));
    const long = (5.2 + ((k * 13) % 7) * 0.45) * (0.6 + fat * 0.6);
    // Every hair points back and out, and the lower ones hang.
    const away = v(-0.95 - t * 0.5, Math.sin(round) * 0.85 - 0.3, Math.cos(round) * 0.6).normalize();
    const root = v(-8.6 - t * 12.5, 11 - t * 1.6, 0);
    const hair = new THREE.ConeGeometry(1.25, long, 4).translate(0, long / 2 - 0.4, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), away)).translate(root.x, root.y, root.z);
    out.push(part(hair, col([dark, '#4a4160', fur, '#393050'][k % 4]), wag));
  }
  // Walks on its knuckles, to keep the claws nice.
  for (const s of [-1, 1]) for (const [k, x] of [5.8, -6].entries()) {
    const phase = (k + (s > 0 ? 1 : 0)) % 2 ? Math.PI : 0;
    const step = (_x: number, y: number): [number, number] => [phase, Math.max(0, 1 - y / 10) * 3];
    out.push(part(new THREE.CylinderGeometry(2.2, 1.6, 9, 9).translate(x, 5.4, s * 3.6), col(k ? fur : pale), step), part(new THREE.CylinderGeometry(1.95, 1.8, 1.7, 9).translate(x, 3, s * 3.6), col(dark), step), blob(1.9, 1.25, 0.7, 1, x + 0.6, 1.3, s * 3.6, k ? dark : fur, 1));
    for (const c of [-1, 0, 1]) out.push(part(new THREE.ConeGeometry(0.45, k ? 1.6 : 3.6, 5).rotateZ(k ? -1.6 : -2.1).translate(x + (k ? 3 : 3.6), k ? 0.7 : 1.1, s * 3.6 + c * 1.05), col(claw), step));
  }
  // It has been standing in front of the stars for so long that some have stuck.
  for (let k = 0; k < 46; k++) {
    const a = k * 2.39996;
    const up = 0.96 - (k / 46) * 1.05;
    const r = Math.sqrt(1 - up * up);
    const front = k % 3 === 0;
    const [cx, cy, sx, sy, sz] = front ? [4.2, 12.2, 5.3, 5.15, 4.8] : [-2.5, 11.4, 8.15, 5.6, 5.6];
    const [x, y, z] = [cx + Math.cos(a) * r * sx, cy + up * sy, Math.sin(a) * r * sz];
    const big = k % 7 === 0;
    out.push(part(new THREE.IcosahedronGeometry(big ? 0.4 : 0.18 + (k % 4) * 0.05, 0).translate(x, y, z), col(k % 5 === 0 ? '#ffd24a' : '#ffffff')));
  }
  return out;
}
