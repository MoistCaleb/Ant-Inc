import * as THREE from 'three';
import { REGIONS } from '../sim/config';
import type { World } from '../sim/world';
import { misty } from './mist';

const P = REGIONS.pantry;
const CUT = 26;
const lambert = (color: string) => misty(new THREE.MeshLambertMaterial({ color, flatShading: true }));

/** A paper label to wrap round something. */
function label(w: number, h: number, back: string, draw: (g: CanvasRenderingContext2D) => void): THREE.MeshLambertMaterial {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  draw(g);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return misty(new THREE.MeshLambertMaterial({ map }), 'label');
}
const LOUD = "900 SIZEpx Impact, 'Arial Black', sans-serif";
const words = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, wide = 1e4) => {
  g.fillStyle = color;
  do g.font = LOUD.replace('SIZE', String(size));
  while (g.measureText(text).width > wide && --size > 8);
  g.fillText(text, x, y);
};

/** Shelves, tins, sacks, and the tub. */
export function buildPantry(world: World): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, shadow = true, into: THREE.Object3D = g) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    into.add(m);
    return m;
  };
  const timber = lambert('#a4764a');
  const cut = lambert('#efd9b0');
  const tin = lambert('#c9ced1');
  const tins = [
    label(512, 160, '#c92a30', (c) => { for (const x of [128, 384]) { words(c, 'TOMATO', x, 92, 52, '#fff6df'); words(c, 'SOUP', x, 134, 34, '#ffd34d'); } }),
    label(512, 160, '#2f7d4a', (c) => { for (const x of [128, 384]) { words(c, 'PEAS', x, 96, 64, '#ffffff'); words(c, 'NOW WITH MORE PEAS', x, 134, 20, '#cdeec0'); } }),
    label(512, 160, '#e9a21f', (c) => { for (const x of [128, 384]) { words(c, 'BEANS', x, 96, 60, '#5a1f10'); words(c, 'SINCE 1961', x, 134, 24, '#5a1f10'); } }),
  ];
  const packs = [
    label(256, 320, '#2f6fc4', (c) => { words(c, 'CORN', 128, 90, 76, '#fff'); words(c, 'THINGS', 128, 150, 60, '#ffd34d', 230); c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(128, 235, 55, 0, 7); c.fill(); }),
    label(256, 320, '#d8482f', (c) => { words(c, 'HOOPS', 128, 95, 72, '#fff', 230); c.strokeStyle = '#ffd98a'; c.lineWidth = 15; for (const [x, y] of [[80, 180], [165, 200], [115, 260]]) { c.beginPath(); c.arc(x, y, 27, 0, 7); c.stroke(); } }),
  ];
  world.rocks.forEach((k, i) => {
    const turn = (i * 2.399) % 6.283;
    const { r } = k;
    if (k.thing === 'shelf') {
      add(new THREE.BoxGeometry(6, CUT, 6), timber, k.x, CUT / 2, k.y);
      add(new THREE.BoxGeometry(6, 0.4, 6), cut, k.x, CUT + 0.2, k.y, false);
    } else if (k.thing === 'can') {
      add(new THREE.CylinderGeometry(r * 0.96, r * 0.96, r * 1.9, 32, 1, true), tins[i % 3], k.x, r * 1.05, k.y).rotation.y = turn;
      for (const y of [0.4, r * 2.02]) add(new THREE.CylinderGeometry(r, r, 0.8, 32), tin, k.x, y, k.y);
      add(new THREE.TorusGeometry(r * 0.75, 0.3, 4, 32).rotateX(Math.PI / 2), lambert('#a5abb0'), k.x, r * 2.06 + 0.35, k.y, false);
    } else if (k.thing === 'jar') {
      add(new THREE.CylinderGeometry(r * 0.86, r * 0.86, r * 1.55, 24), lambert(['#8e1f3a', '#d88a1c', '#5a2a63'][i % 3]), k.x, r * 0.85, k.y);
      add(new THREE.CylinderGeometry(r * 0.97, r * 0.97, r * 1.9, 24, 1, true), misty(new THREE.MeshLambertMaterial({ color: '#e6f7f7', transparent: true, opacity: 0.25, depthWrite: false })), k.x, r * 0.95, k.y, false);
      add(new THREE.CylinderGeometry(r * 0.92, r * 0.92, r * 0.42, 24), lambert(i % 2 ? '#c92a30' : '#f0ead8'), k.x, r * 2.08, k.y);
    } else if (k.thing === 'box') {
      const side = lambert(i % 2 ? '#24569b' : '#a83421');
      const face = packs[i % 2 ? 0 : 1];
      add(new THREE.BoxGeometry(r * 1.55, r * 1.95, r * 0.8), [side, side, side, side, face, face], k.x, r * 0.975, k.y).rotation.y = (turn % 1) - 0.5;
    } else if (k.thing === 'sack') {
      const geo = new THREE.SphereGeometry(r, 18, 12);
      const p = geo.getAttribute('position');
      for (let n = 0; n < p.count; n++) {
        const y = p.getY(n) / r;
        // Slumped at the bottom, tied at the top.
        const f = y > 0.72 ? 0.3 + (1 - y) * 0.9 : 1 + Math.sin(Math.atan2(p.getZ(n), p.getX(n)) * 7) * 0.035;
        p.setXYZ(n, p.getX(n) * f, Math.max(-0.62, y) * r * 0.95 + (y > 0.9 ? r * 0.12 : 0), p.getZ(n) * f);
      }
      geo.computeVertexNormals();
      add(geo, lambert('#d9c49a'), k.x, r * 0.59, k.y).rotation.y = turn;
      add(new THREE.TorusGeometry(r * 0.36, 0.7, 5, 16).rotateX(Math.PI / 2), lambert('#8a5a33'), k.x, r * 1.24, k.y, false);
      add(new THREE.CircleGeometry(r * 1.35, 22).rotateX(-Math.PI / 2), lambert('#f7f0df'), k.x + 2, 0.14, k.y + 2, false).scale.z = 0.8;
    } else if (k.thing === 'potato') {
      add(new THREE.IcosahedronGeometry(r, 2).scale(1.15, 0.75, 0.85), lambert('#b08a55'), k.x, r * 0.7, k.y).rotation.y = turn;
      for (const a of [0.4, 2.2, 4]) add(new THREE.ConeGeometry(0.7, 3.4, 5), lambert('#d7e3a0'), k.x + Math.cos(a) * r * 0.5, r * 1.45, k.y + Math.sin(a) * r * 0.45).rotation.z = Math.cos(a) * -0.6;
    } else if (k.thing === 'tub') tub(k.x, k.y, r);
  });

  /** MASS GAINER 5000, on its side with the lid off, powder everywhere. */
  function tub(x: number, z: number, r: number): void {
    const o = new THREE.Group();
    o.position.set(x, 0, z);
    o.rotation.y = -0.55;
    g.add(o);
    const wrap = label(1024, 512, '#17130f', (c) => {
      for (const at of [256, 768]) {
        c.save();
        c.translate(at, 0);
        c.fillStyle = '#ffc81f';
        c.fillRect(-250, 60, 500, 22);
        c.fillRect(-250, 425, 500, 22);
        words(c, 'MASS', 0, 190, 130, '#ffffff', 440);
        words(c, 'GAINER', 0, 300, 120, '#ffc81f', 440);
        words(c, '5000  VANILLA', 0, 385, 58, '#e23b30', 420);
        c.restore();
      }
    });
    const body = add(new THREE.CylinderGeometry(r * 0.62, r * 0.62, r * 1.5, 40, 1, true).rotateY(Math.PI), wrap, 0, r * 0.62, 0, true, o);
    body.rotation.set(0, 0, Math.PI / 2);
    body.rotateY(1.35);
    const black = lambert('#17130f');
    add(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.6, 40).rotateZ(Math.PI / 2), black, -r * 0.75, r * 0.62, 0, true, o);
    add(new THREE.TorusGeometry(r * 0.6, 0.8, 6, 40).rotateY(Math.PI / 2), black, r * 0.75, r * 0.62, 0, true, o);
    const powder = misty(new THREE.MeshLambertMaterial({ color: '#fff3d2', emissive: '#4a3f22', flatShading: true }), 'powder');
    add(new THREE.CircleGeometry(r * 0.57, 32).rotateY(Math.PI / 2), powder, r * 0.55, r * 0.6, 0, false, o);
    // Poured out in a fan.
    for (const [px, pz, s] of [[1.05, 0, 0.62], [1.35, 0.3, 0.45], [1.32, -0.34, 0.42], [1.7, 0.02, 0.36]]) add(new THREE.SphereGeometry(r * s, 18, 8).scale(1, 0.36, 1), powder, r * px, 0, r * pz, true, o);
    const lid = add(new THREE.CylinderGeometry(r * 0.66, r * 0.66, 2.4, 40), lambert('#e23b30'), r * 0.5, 1.2, r * 1.35, true, o);
    lid.rotation.z = 0.04;
    // The scoop nobody ever used.
    add(new THREE.CylinderGeometry(3.4, 2.7, 4, 18, 1, true), misty(new THREE.MeshLambertMaterial({ color: '#4f86c6', side: THREE.DoubleSide })), r * 1.75, 2.2, -r * 0.75, true, o).rotation.z = 0.7;
    add(new THREE.BoxGeometry(9, 0.7, 1.7), lambert('#4f86c6'), r * 1.75 + 6.6, 1.4, -r * 0.75, true, o);
  }

  // Panelled walls, with a door on the near side standing ajar.
  const wall = lambert('#b98f63');
  const plank = lambert('#a87f55');
  const run = (x0: number, z0: number, x1: number, z1: number, h: number) => {
    const long = Math.hypot(x1 - x0, z1 - z0);
    const o = new THREE.Group();
    o.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    o.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    g.add(o);
    add(new THREE.BoxGeometry(long, h, 12), wall, 0, h / 2, -7, false, o);
    add(new THREE.BoxGeometry(long, 0.4, 12), cut, 0, h + 0.2, -7, false, o);
    for (let x = -long / 2 + 12; x < long / 2; x += 24) add(new THREE.BoxGeometry(1.1, h - 1, 0.8), plank, x, h / 2, -0.8, false, o);
  };
  run(P.west - 12, P.north, P.east + 12, P.north, CUT);
  run(P.west, P.south + 14, P.west, P.north, CUT);
  run(P.east, P.north, P.east, P.south + 14, CUT);
  const low = (x0: number, x1: number, mat: THREE.Material) => {
    add(new THREE.BoxGeometry(x1 - x0, 8, 12), mat, (x0 + x1) / 2, 4, P.south + 8, false);
    add(new THREE.BoxGeometry(x1 - x0, 0.4, 12), cut, (x0 + x1) / 2, 8.2, P.south + 8, false);
  };
  low(P.west - 12, -45, wall);
  low(45, P.east + 12, wall);
  add(new THREE.BoxGeometry(90, 2, 5), new THREE.MeshBasicMaterial({ color: '#fff3c4' }), 0, 1, P.south + 8, false);
  add(new THREE.BoxGeometry(90, 5.6, 6), lambert('#a7bfa0'), 0, 5, P.south + 8, false);
  // The lowest shelf overhead is only hinted at, by its brackets.
  for (const x of [-150, -50, 50, 150]) add(new THREE.BoxGeometry(5, 4, 116), timber, x, CUT - 2, -148);
  add(new THREE.PlaneGeometry(2200, 2200).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#6d5238' }), 0, -2.5, -80, false);
  return g;
}
