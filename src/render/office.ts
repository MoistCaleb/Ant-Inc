import * as THREE from 'three';
import type { Colony } from '../sim/colony';
import { groundHeight } from './terrain';

const lambert = (color: string) => new THREE.MeshLambertMaterial({ color, flatShading: true });
const FONT = "'Public Sans', Arial, sans-serif";
const LOUD = "'Big Shoulders Display', Impact, sans-serif";

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D, THREE.CanvasTexture] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return [c, c.getContext('2d')!, t];
}

function fit(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, size: number): void {
  do g.font = `900 ${size}px ${LOUD}`;
  while (g.measureText(text).width > width && --size > 12);
  g.fillText(text, x, y);
}

/** Thirteen stripes, and an ant for every state. */
function flagTexture(): THREE.CanvasTexture {
  const [, g, t] = canvas(520, 273);
  for (let k = 0; k < 13; k++) {
    g.fillStyle = k % 2 ? '#ffffff' : '#c4262e';
    g.fillRect(0, k * 21, 520, 21);
  }
  g.fillStyle = '#1f3b73';
  g.fillRect(0, 0, 220, 147);
  g.fillStyle = g.strokeStyle = '#ffffff';
  g.lineWidth = 2;
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 5; c++) {
      const x = 26 + c * 42;
      const y = 22 + r * 34;
      for (const [dx, s] of [[-9, 7], [0, 4], [8, 5]]) {
        g.beginPath();
        g.arc(x + dx, y, s, 0, 7);
        g.fill();
      }
      for (const dx of [-3, 0, 3]) {
        g.beginPath();
        g.moveTo(x + dx * 2, y - 11);
        g.lineTo(x + dx, y);
        g.lineTo(x + dx * 2, y + 11);
        g.stroke();
      }
    }
  return t;
}

const SLOGANS: [string, string][] = [
  ['THINK BIG', 'You are very small'],
  ['TEAMWORK', 'There is no I in ant'],
  ['HUSTLE', 'Sleep is for grubs'],
  ['SYNERGY', 'Many legs, one direction'],
  ['LOYALTY', 'You cannot leave anyway'],
  ['GROWTH', 'The hole must get bigger'],
];

export function poster(k: number): THREE.CanvasTexture {
  const [, g, t] = canvas(256, 320);
  const [title, line] = SLOGANS[k % SLOGANS.length];
  g.fillStyle = '#14110f';
  g.fillRect(0, 0, 256, 320);
  g.fillStyle = ['#f0a848', '#6fa8c9', '#d8624a', '#7fb069', '#c98fb5', '#e0c04a'][k % 6];
  g.fillRect(18, 18, 220, 190);
  g.fillStyle = '#ffffff55';
  g.beginPath();
  g.arc(180, 75, 30, 0, 7);
  g.fill();
  g.fillStyle = '#14110f';
  g.beginPath();
  g.moveTo(18, 208);
  g.lineTo(110, 105);
  g.lineTo(165, 160);
  g.lineTo(196, 130);
  g.lineTo(238, 208);
  g.fill();
  for (const [x, r] of [[92, 10], [106, 6], [118, 8]]) {
    g.beginPath();
    g.arc(x, 97, r, 0, 7);
    g.fill();
  }
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  fit(g, title, 128, 254, 220, 40);
  g.font = `500 17px ${FONT}`;
  g.fillText(line, 128, 288);
  return t;
}

/** Head office, above ground: a flag, a billboard and whatever the budget allows. It grows with the company. */
export class Office {
  readonly group = new THREE.Group();
  private readonly flag: THREE.Mesh;
  private readonly board: [HTMLCanvasElement, CanvasRenderingContext2D, THREE.CanvasTexture];
  private readonly extras: { at: number; o: THREE.Object3D }[] = [];
  private shown = '';
  private clock = 0;

  constructor() {
    const wood = lambert('#7a5230');
    const metal = lambert('#c9ced3');
    const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      parent.add(m);
      return m;
    };
    const place = (at: number, x: number, z: number, turn: number) => {
      const o = new THREE.Group();
      o.position.set(x, groundHeight(x, z), z);
      o.rotation.y = turn;
      this.extras.push({ at, o });
      this.group.add(o);
      return o;
    };

    const pole = place(1, -13, -15, 0);
    add(pole, new THREE.CylinderGeometry(0.2, 0.28, 21, 6), metal, 0, 10, 0);
    add(pole, new THREE.IcosahedronGeometry(0.55, 0), lambert('#ffc81f'), 0, 20.7, 0);
    this.flag = add(pole, new THREE.PlaneGeometry(9.5, 5, 14, 3).translate(4.85, 0, 0), new THREE.MeshLambertMaterial({ map: flagTexture(), side: THREE.DoubleSide, emissive: '#444444' }), 0, 17.4, 0);

    const sign = place(4, 16, -17, -0.25);
    this.board = canvas(768, 384);
    const face = new THREE.MeshBasicMaterial({ map: this.board[2] });
    add(sign, new THREE.BoxGeometry(15, 7.5, 0.5), [wood, wood, wood, wood, face, wood], 0, 10, 0);
    for (const x of [-5.5, 5.5]) add(sign, new THREE.BoxGeometry(0.6, 8, 0.6), wood, x, 3.2, -0.4);

    // The water cooler, where nothing gets done.
    const cooler = place(14, -17, 7, 0.9);
    add(cooler, new THREE.BoxGeometry(1.7, 2.6, 1.7), lambert('#f2f2ef'), 0, 1.3, 0);
    add(cooler, new THREE.CylinderGeometry(0.75, 0.75, 1.7, 9), new THREE.MeshLambertMaterial({ color: '#6fc3e8', transparent: true, opacity: 0.75 }), 0, 3.6, 0);
    add(cooler, new THREE.BoxGeometry(0.3, 0.3, 0.3), lambert('#c4262e'), 0.3, 2, 0.95);

    const desk = (at: number, x: number, z: number, turn: number, screen: string) => {
      const o = place(at, x, z, turn);
      add(o, new THREE.BoxGeometry(4.6, 0.25, 2.2), lambert('#c79a63'), 0, 1.7, 0);
      for (const [a, b] of [[-2, -0.9], [2, -0.9], [-2, 0.9], [2, 0.9]]) add(o, new THREE.BoxGeometry(0.2, 1.7, 0.2), metal, a, 0.85, b);
      add(o, new THREE.BoxGeometry(1.9, 1.3, 0.2), lambert('#2a2d31'), -0.5, 2.75, -0.4);
      add(o, new THREE.BoxGeometry(1.65, 1.05, 0.05), new THREE.MeshBasicMaterial({ color: screen }), -0.5, 2.75, -0.28);
      add(o, new THREE.CylinderGeometry(0.22, 0.2, 0.45, 8), lambert('#ffffff'), 1.4, 2.05, 0.3);
    };
    desk(36, 20, 5, -1.1, '#8fd0a6');
    desk(60, 22, 11, -1.3, '#8fb9e0');
    desk(100, -19, 14, 1.2, '#f0c98a');

    // The chart only ever goes up. The other side is not discussed.
    const easel = place(165, 13, 18, -0.5);
    const [, g, chart] = canvas(256, 192);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 256, 192);
    g.strokeStyle = '#c4262e';
    g.lineWidth = 12;
    g.lineJoin = 'round';
    g.beginPath();
    [[20, 165], [70, 130], [105, 145], [160, 75], [190, 90], [238, 22]].forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    add(easel, new THREE.BoxGeometry(5.4, 4, 0.2), [wood, wood, wood, wood, new THREE.MeshBasicMaterial({ map: chart }), wood], 0, 4.2, 0).rotation.x = -0.12;
    for (const x of [-2, 2]) add(easel, new THREE.BoxGeometry(0.25, 5.6, 0.25), wood, x, 2.7, -0.4);
  }

  private size = 1;
  /** Smaller furniture for smaller staff. */
  fit(size: number): void {
    this.size = size;
    this.group.scale.setScalar(size);
  }

  update(c: Colony, stage: string, seconds: number): void {
    const n = Math.max(c.world.count, c.chapter > 4 ? 14 : 0);
    for (const e of this.extras) {
      e.o.visible = n >= e.at;
      e.o.position.y = groundHeight(e.o.position.x * this.size, e.o.position.z * this.size) / this.size;
    }
    this.clock += seconds;
    const p = this.flag.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 0.9 - this.clock * 4) * 0.075 * p.getX(i));
    p.needsUpdate = true;
    const [title, line] = SLOGANS[Math.floor(c.played / 40) % SLOGANS.length];
    const key = `${stage}${title}${document.fonts.check("900 20px 'Big Shoulders Display'")}`;
    if (key === this.shown) return;
    this.shown = key;
    const [, g, t] = this.board;
    g.fillStyle = '#1d3c7c';
    g.fillRect(0, 0, 768, 384);
    g.fillStyle = '#d22f35';
    g.fillRect(0, 288, 768, 96);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    fit(g, 'QUEEN & CO.', 384, 120, 690, 130);
    g.font = `600 38px ${FONT}`;
    g.fillText(`${title}. ${line}.`, 384, 200);
    g.font = `500 28px ${FONT}`;
    g.fillText(stage, 384, 252);
    g.fillStyle = '#ffffff';
    g.font = `700 40px ${FONT}`;
    g.fillText('Proudly Antmerican since Tuesday', 384, 350);
    t.needsUpdate = true;
  }
}
