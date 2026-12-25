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
