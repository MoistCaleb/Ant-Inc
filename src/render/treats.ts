import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GOLD, JOB, type Extras } from '../sim/extras';
import { ball, cone } from './country';
import { box, paint } from './city';
import { groundHeight } from './terrain';

/** Things worth tapping: the golden ant, and paper blowing about. */
export class Treats {
  readonly group = new THREE.Group();
  private readonly flyer = new THREE.Group();
  private readonly wings: THREE.Mesh[] = [];
  private readonly paper: THREE.InstancedMesh;
  /** Where the golden ant is on screen, and each sheet, in pixels. */
  at?: { x: number; y: number };
  readonly sheets: { x: number; y: number }[] = [];

  constructor() {
    const gold = '#ffc21f';
    // Nose along +x, like everybody else.
    const legs = [-0.35, 0, 0.35].flatMap((x) => [-1, 1].map((s) => paint(new THREE.CylinderGeometry(0.06, 0.04, 1.2, 4).rotateX(s * 0.8).translate(x, -0.6, s * 0.6), '#8a5a00')));
    const body = mergeGeometries([ball(0.95, -1.5, 0, 0, gold, 0.85), ball(0.55, 0, 0.05, 0, gold), ball(0.62, 1.05, 0.15, 0, gold), ...legs, ...[-1, 1].flatMap((s) => [ball(0.15, 1.45, 0.35, s * 0.34, '#14213f'), paint(new THREE.CylinderGeometry(0.05, 0.05, 1, 4).rotateZ(-0.9).rotateY(s * 0.5).translate(1.7, 0.75, s * 0.4), '#8a5a00')]), ...[0, 1, 2, 3, 4].map((k) => cone(0.13, 0.42, 1.0 + Math.cos(k * 1.257) * 0.3, 0.65, Math.sin(k * 1.257) * 0.3, '#c92a30', 4))])!;
    this.flyer.add(new THREE.Mesh(body, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#6b4300', fog: false })));
    const glass = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, side: THREE.DoubleSide, fog: false, depthWrite: false });
    for (const s of [-1, 1])
      for (const [long, back] of [[2.6, 0], [1.8, -0.5]]) {
        const w = new THREE.Mesh(new THREE.CircleGeometry(1, 12).scale(0.5, long / 2, 1).rotateX(Math.PI / 2).translate(-0.35, 0, (s * long) / 2), glass);
        w.position.set(back, 0.45, 0);
        w.userData.side = s;
        this.wings.push(w);
        this.flyer.add(w);
      }
    this.paper = new THREE.InstancedMesh(mergeGeometries([box(2, 0.08, 2.7, 0, 0, 0, '#ffffff'), ...[0, 1, 2].map((k) => box(1.4, 0.1, 0.18, 0, 0.02, -0.8 + k * 0.6, '#2456b8')), box(0.7, 0.1, 0.35, 0.3, 0.02, 0.95, '#c92a30')])!, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#4a4a4a', depthTest: false, transparent: true }), JOB.sheets);
    this.paper.frustumCulled = false;
    // Never lost in a crowd.
    this.paper.renderOrder = 9;
    this.group.add(this.flyer, this.paper);
  }

  update(x: Extras, tall: number, camera: THREE.PerspectiveCamera, time: number, w: number, h: number): void {
    const { flight } = x;
    this.flyer.visible = flight !== undefined;
    this.at = undefined;
    if (flight !== undefined) {
      // Across the view, not the map: wherever you are looking, she comes past.
      const u = flight / GOLD.flight;
      const way = x.caught % 2 ? -1 : 1;
      const spot = (k: number) => new THREE.Vector3(way * (k * 2.5 - 1.25), Math.sin(k * 9) * 0.13 - 0.02, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(12).add(camera.position);
      const [here, next] = [spot(u), spot(u + 0.01)];
      this.flyer.position.copy(here);
      this.flyer.up.copy(camera.up);
      this.flyer.lookAt(next);
      this.flyer.rotateY(-Math.PI / 2);
      this.flyer.scale.setScalar(0.36 * Math.min(1.25, Math.max(0.8, camera.aspect)));
      for (const g of this.wings) g.rotation.x = g.userData.side * (-0.25 + Math.sin(time * 55) * 0.6);
      const p = here.clone().project(camera);
      this.at = { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
    }
    this.sheets.length = 0;
    this.paper.count = x.sheets.length;
    if (!x.sheets.length) return;
    const d = new THREE.Object3D();
    // Readable from any height.
    const size = Math.max(1, camera.position.y / 26);
    x.sheets.forEach((s, k) => {
      d.position.set(s.x + Math.sin(time * 1.3 + s.y) * 0.8, groundHeight(s.x, s.y) + 1.6 + tall + Math.sin(time * 2.4 + s.x) * 0.5, s.y);
      d.rotation.set(0.5 + Math.sin(time * 1.9 + s.y) * 0.3, time * 0.8 + s.x, Math.sin(time * 2.2 + s.x) * 0.3);
      d.scale.setScalar(size);
      d.updateMatrix();
      this.paper.setMatrixAt(k, d.matrix);
      const p = d.position.clone().project(camera);
      this.sheets.push({ x: p.z < 1 ? ((p.x + 1) / 2) * w : -999, y: ((1 - p.y) / 2) * h });
    });
    this.paper.instanceMatrix.needsUpdate = true;
  }
}
