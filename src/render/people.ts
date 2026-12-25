import * as THREE from 'three';
import type { BugKind } from '../sim/bugs';
import { part, stick } from './ants';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const col = (c: string) => new THREE.Color(c);
const ball = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, c: string) =>
  part(new THREE.IcosahedronGeometry(r, 1).scale(sx, sy, sz).translate(x, y, z), col(c));
const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col(c));

interface Outfit {
  skin: string;
  hair: string;
  top: string;
  legs: string;
  shoes: string;
  /** Bare forearms. */
  short?: boolean;
  bald?: boolean;
  extra(up: boolean): THREE.BufferGeometry[];
}

/** Everyone on the Street, two units tall and facing +x. */
const OUTFITS: Partial<Record<BugKind, Outfit>> = {
  commuter: {
    skin: '#e8b48c', hair: '#4a2f1e', top: '#39465a', legs: '#2b3444', shoes: '#1b1512',
    extra: (up) => [box(0.03, 0.34, 0.09, 0.19, 1.22, 0, '#c4262e'), box(0.02, 0.2, 0.2, 0.175, 1.36, 0, '#ffffff'),
      // The briefcase goes everywhere. The phone too.
      box(0.42, 0.3, 0.1, up ? -0.12 : 0.05, up ? 2.2 : 0.62, 0.42, '#6b4426'), box(0.03, 0.16, 0.09, up ? 0.1 : 0.44, up ? 2.14 : 1.24, -0.32, '#101216'), box(0.012, 0.13, 0.07, up ? 0.08 : 0.42, up ? 2.14 : 1.24, -0.32, '#9fd8ff')],
  },
  jogger: {
    skin: '#a56a43', hair: '#1d1512', top: '#e6ff3d', legs: '#2a2433', shoes: '#ff5a36', short: true,
    extra: () => [part(new THREE.TorusGeometry(0.2, 0.035, 5, 14).rotateX(Math.PI / 2).translate(0, 1.82, 0), col('#ff5a36')), ball(0.12, 1.6, 0.8, 0.8, -0.28, 1.78, 0, '#1d1512')],
  },
  courier: {
    skin: '#f0c7a2', hair: '#b2622a', top: '#7a4a24', legs: '#5b3518', shoes: '#1b1512', short: true,
    extra: (up) => [ball(0.21, 1, 0.55, 1, 0, 1.86, 0, '#7a4a24'), box(0.2, 0.03, 0.26, 0.2, 1.83, 0, '#5b3518'), box(0.42, 0.42, 0.5, up ? 0.05 : 0.5, up ? 2.5 : 1.15, 0, '#c79a63'), box(0.43, 0.43, 0.08, up ? 0.05 : 0.5, up ? 2.5 : 1.15, 0, '#e8d8a8')],
  },
  neighbour: {
    skin: '#efc3a4', hair: '#d8d2c8', top: '#d987a8', legs: '#e8a8c0', shoes: '#f7efe2',
    extra: () => [part(new THREE.CylinderGeometry(0.24, 0.36, 0.62, 10).translate(0, 0.75, 0), col('#d987a8')), box(0.06, 0.07, 0.5, 0.2, 1, 0, '#ffffff'),
      ...[[-0.12, 0.1], [0.05, 0.14], [-0.02, -0.12], [0.1, -0.02], [-0.16, -0.05]].map(([x, z]) => part(new THREE.CylinderGeometry(0.07, 0.07, 0.17, 7).rotateX(Math.PI / 2).translate(x, 1.9, z), col('#6fc3e8'))),
      // The slipper, held high.
      box(0.42, 0.1, 0.19, 0.24, 2.12, 0.33, '#5a2a63'), ball(0.13, 1.1, 0.7, 0.9, 0.38, 2.18, 0.33, '#ffffff')],
  },
  gardener: {
    skin: '#e39d7c', hair: '#ececec', top: '#5f9a3c', legs: '#8a7a54', shoes: '#c9ae1f', short: true, bald: true,
    extra: () => [part(new THREE.CylinderGeometry(0.44, 0.46, 0.04, 14).translate(0, 1.84, 0), col('#ecc866')), part(new THREE.CylinderGeometry(0.17, 0.21, 0.18, 12).translate(0, 1.93, 0), col('#ecc866')),
      part(stick(v(0.42, 1.12, 0.2), v(0.95, 1.18, 0), 0.05), col('#c9ced1')), part(stick(v(0.42, 1.12, 0.2), v(-0.25, 0.5, 0.42), 0.04), col('#2f8f57')), part(stick(v(-0.25, 0.5, 0.42), v(-0.9, 0.04, 0.3), 0.04), col('#2f8f57')), part(stick(v(-0.9, 0.04, 0.3), v(-2, 0.04, -0.4), 0.04), col('#2f8f57'))],
  },
  inspector: {
    skin: '#e8b48c', hair: '#2a211c', top: '#e8c51f', legs: '#e8c51f', shoes: '#1b1512',
    extra: () => [part(new THREE.CylinderGeometry(0.17, 0.17, 0.62, 12).translate(-0.33, 1.2, 0), col('#c9ced1')), ball(0.17, 1, 0.5, 1, -0.33, 1.52, 0, '#c4262e'), ball(0.25, 1, 1, 1, 0, 1.72, 0, '#e8c51f'),
      box(0.12, 0.17, 0.3, 0.2, 1.75, 0, '#1b1f24'), part(new THREE.CylinderGeometry(0.08, 0.1, 0.13, 9).rotateZ(Math.PI / 2).translate(0.28, 1.6, 0), col('#6a6f75')),
      part(stick(v(0.42, 1.1, 0.2), v(1.15, 0.85, 0.05), 0.04), col('#1b1f24')), box(0.14, 0.05, 0.3, 1.18, 0.82, 0.05, '#c4262e'), box(0.02, 0.13, 0.36, -0.5, 1.2, 0, '#1b1f24')],
  },
};

/** A small stylised human. In a panic both arms go up and the mouth falls open. */
export function human(kind: BugKind, panic: boolean): THREE.BufferGeometry[] {
  const o = OUTFITS[kind]!;
  const out: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const phase = s > 0 ? Math.PI : 0;
    const stride = (_x: number, y: number): [number, number] => [phase, Math.max(0, 1 - y / 0.95) * (panic ? 2.6 : 1.8)];
    out.push(part(new THREE.CylinderGeometry(0.13, 0.095, 0.86, 8, 3).translate(0, 0.5, s * 0.13), col(o.legs), stride), part(new THREE.BoxGeometry(0.33, 0.12, 0.17).translate(0.07, 0.06, s * 0.13), col(o.shoes), stride));
    const shoulder = v(0, 1.42, s * 0.24);
    const [elbow, hand] = panic ? [v(-0.02, 1.75, s * 0.44), v(0.06, 2.12, s * 0.34)] : kind === 'neighbour' && s > 0 ? [v(0.12, 1.72, 0.42), v(0.24, 2.06, 0.33)] : kind === 'gardener' || kind === 'inspector' || kind === 'courier' ? [v(0.12, 1.1, s * 0.36), v(0.44, 1.12, s * 0.2)] : [v(-0.04, 1.12, s * 0.34), v(s < 0 && kind === 'commuter' ? 0.38 : 0.12, s < 0 && kind === 'commuter' ? 1.2 : 0.84, s * 0.34)];
    const wave = panic ? (): [number, number] => [phase, 0.5] : undefined;
    out.push(part(stick(shoulder, elbow, 0.085), col(o.top), wave), part(stick(elbow, hand, 0.065), col(o.short ? o.skin : o.top), wave), part(new THREE.IcosahedronGeometry(0.085, 1).translate(hand.x, hand.y, hand.z), col(o.skin), wave));
  }
  out.push(part(new THREE.CylinderGeometry(0.24, 0.19, 0.6, 10).scale(0.78, 1, 1).translate(0, 1.2, 0), col(o.top)), ball(0.24, 0.78, 0.5, 1.02, 0, 1.46, 0, o.top), part(new THREE.CylinderGeometry(0.075, 0.08, 0.14, 8).translate(0, 1.55, 0), col(o.skin)), ball(0.215, 0.98, 1.08, 0.94, 0.01, 1.74, 0, o.skin));
  if (!o.bald) out.push(ball(0.225, 0.98, 0.8, 1, -0.05, 1.84, 0, o.hair));
  if (kind !== 'inspector') {
    for (const s of [-1, 1]) out.push(ball(panic ? 0.06 : 0.04, 0.6, 1, 1, 0.2, 1.79, s * 0.085, panic ? '#ffffff' : '#15110e'), ...(panic ? [ball(0.028, 0.6, 1, 1, 0.235, 1.79, s * 0.085, '#15110e')] : []));
    out.push(panic ? ball(0.065, 0.5, 1.3, 1, 0.2, 1.64, 0, '#6d1a1a') : box(0.02, 0.02, 0.1, 0.215, 1.66, 0, '#8a4a3a'));
  }
  return [...out, ...o.extra(panic)];
}
