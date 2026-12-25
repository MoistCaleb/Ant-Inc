import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import type { Colony } from '../sim/colony';
import { AntBatch, dress, Eggs, SOIL } from './ants';
import { poster } from './office';

interface Chamber {
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** Where its tunnel starts. */
  fx: number;
  fy: number;
}

const W = 96;
const H = 124;
const CELL = 0.6;
const DEPTH = 5;
const QUEEN = 0;
const NURSERY = 1;
const FIRST_HOME = 2;
const COLUMNS = [-11.5, 11.5, -29, 29];
const CROWD = 1400;

/** Queen, nursery, then one room per housing level, four to a row. */
function chamber(i: number): Chamber {
  const row = Math.floor(i / 4);
  const col = i % 4;
  const x = COLUMNS[col] + Math.sin(i * 2.4) * 1.2;
  const y = -10 - row * 11 - (col > 1 ? 3 : 0) + Math.cos(i * 1.7) * 0.8;
  const inner = COLUMNS[col - 2];
  return { x, y, rx: 6.6 + Math.sin(i * 3.1) * 0.7, ry: 3.1, fx: col > 1 ? inner : 0, fy: col > 1 ? y + 2.5 : y + 3 };
}

function toSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}

/** Side-on cutaway of the nest. Decorative: it reads the colony and never changes it. */
export class NestView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(36, 1, 1, 600);
  readonly controls: MapControls;
  private readonly crowd = new AntBatch(CROWD, false);
  private readonly queen = new AntBatch(1, false);
  private readonly eggs = new Eggs(260);
  private readonly soil: THREE.Mesh;
  private readonly furniture = new THREE.Group();
  private furnished = 0;
  private rooms = 0;
  /** How far the newest room has been dug, 0 to 1. */
  private dug = 1;
  private clock = 0;
  /** Shape of the part of the screen not under the panel. */
  private clear = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.scene.background = new THREE.Color('#bfe3ee');
    this.scene.add(new THREE.HemisphereLight('#fff4e0', '#7a5236', 2.1));
    const lamp = new THREE.DirectionalLight('#fff0d0', 2);
    lamp.position.set(-30, 60, 70);
    this.scene.add(lamp);

    const geo = new THREE.PlaneGeometry(W, H, Math.round(W / CELL), Math.round(H / CELL)).translate(0, -H / 2, 0);
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.getAttribute('position').count * 3), 3));
    this.soil = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    // Plain earth around the detailed slab.
    const earth = new THREE.MeshBasicMaterial({ color: '#7d4f2e' });
    const slab = (w: number, h: number, x: number, y: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), earth);
      m.position.set(x, y, -0.05);
      this.scene.add(m);
    };
    slab(500, 500, -W / 2 - 250, -250);
    slab(500, 500, W / 2 + 250, -250);
    slab(W, 434, 0, -H - 217);
    const turf = new THREE.Mesh(new THREE.BoxGeometry(900, 1.4, 10), new THREE.MeshLambertMaterial({ color: '#6f9a3e' }));
    turf.position.set(0, 0.2, -5.4);
    const heap = new THREE.Mesh(new THREE.ConeGeometry(9, 4, 9), new THREE.MeshLambertMaterial({ color: '#a8743f', flatShading: true }));
    heap.scale.z = 0.2;
    heap.position.set(0, 1.8, -8);
    this.scene.add(this.furniture, this.soil, turf, heap, this.crowd.group, this.queen.group, this.eggs.mesh);
    this.queen.look.swell.value = 0.95;

    this.controls = new MapControls(this.camera, canvas);
    this.controls.enabled = false;
    this.controls.enableRotate = false;
    this.controls.screenSpacePanning = true;
    this.controls.enableDamping = true;
    this.controls.zoomToCursor = true;
    this.controls.minDistance = 14;
    this.controls.maxDistance = 190;
  }

  /** Frames every room, however many there are. */
  frame(): void {
    const n = Math.max(this.rooms, 3);
    const depth = 17 + Math.floor((n - 1) / 4) * 11;
    const half = n > 2 ? 38 : 22;
    const v = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const d = Math.min(180, Math.max((depth / 2 + 5) / v, half / (v * this.clear)) + 6);
    this.controls.target.set(0, -depth / 2 + 1, -2);
    this.camera.position.set(0, -depth / 2 + 1 + d * 0.13, d);
    this.controls.update();
  }

  /** Forget the old nest, so a loaded colony does not animate being dug. */
  reset(c: Colony): void {
    this.furnished = Math.max(this.furnished, 1e3);
    this.rooms = FIRST_HOME + 1 + c.housing;
    this.dug = 1;
    this.carve();
  }

  private carve(): void {
    const p = this.soil.geometry.getAttribute('position');
    const col = this.soil.geometry.getAttribute('color');
    const rooms = Array.from({ length: this.rooms }, (_, i) => chamber(i));
    const deepest = Math.min(...rooms.map((r) => r.fy));
    const c = new THREE.Color();
    const layers = ['#5a3a22', '#a96f3d', '#b97b45', '#95572f'].map((k) => new THREE.Color(k));
    const wall = new THREE.Color('#3d2314');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      let d = toSegment(x, y, 0, 3, Math.sin(y * 0.3) * 0.5, deepest) - 1.15;
      rooms.forEach((r, k) => {
        const g = k === rooms.length - 1 ? this.dug : 1;
        const e = (Math.hypot((x - r.x) / r.rx, (y - r.y) / r.ry) - g) * r.ry;
        d = Math.min(d, e, toSegment(x, y, r.fx, r.fy, r.fx + (r.x - r.fx) * g, r.fy + (r.y - r.fy) * g) - 0.95);
      });
      const t = THREE.MathUtils.smoothstep(-d, -0.35, 1.1);
      const grain = Math.sin(x * 12.99 + y * 78.23) * 43758.5;
      const n = grain - Math.floor(grain);
      p.setZ(i, -DEPTH * t + (1 - t) * n * 0.25);
      const band = y + Math.sin(x * 0.12) * 1.5;
      c.copy(layers[band > -4 ? 0 : band > -21 ? 1 : band > -39 ? 2 : 3]).multiplyScalar(0.92 + n * 0.14);
      c.lerp(wall, t * 0.8);
      col.setXYZ(i, c.r, c.g, c.b);
    }
    p.needsUpdate = col.needsUpdate = true;
  }

  /** Cubicles and posters for every finished room. */
  private furnish(): void {
    const ready = this.dug < 1 ? this.rooms - 1 : this.rooms;
    if (ready === this.furnished) return;
    if (ready < this.furnished) {
      this.furniture.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat()) {
          if ('map' in m) (m.map as THREE.Texture | null)?.dispose();
          m.dispose();
        }
      });
      this.furniture.clear();
      this.furnished = 0;
    }
    const mat = (color: string) => new THREE.MeshLambertMaterial({ color, flatShading: true });
    const wood = mat('#c79a63');
    const wall = mat('#8d97a3');
    const dark = mat('#2a2d31');
    for (let i = Math.max(FIRST_HOME, this.furnished); i < ready; i++) {
      const r = chamber(i);
      const add = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
        const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        o.position.set(x, y, z);
        this.furniture.add(o);
      };
      for (const s of [-1, 1]) {
        const x = r.x + s * 2.7;
        const y = this.floor(r, x, -3.6);
        add(2.4, 0.14, 1, x, y + 1, -3.7, wood);
        for (const e of [-1.05, 1.05]) add(0.12, 1, 0.8, x + e, y + 0.5, -3.7, wood);
        add(0.12, 2, 1.5, x - s * 1.5, y + 0.9, -3.8, wall);
        add(1, 0.7, 0.1, x, y + 1.5, -4, dark);
        add(0.86, 0.56, 0.04, x, y + 1.5, -3.93, new THREE.MeshBasicMaterial({ color: ['#8fd0a6', '#8fb9e0', '#f0c98a'][(i * 2 + (s > 0 ? 1 : 0)) % 3] }));
      }
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.1), new THREE.MeshBasicMaterial({ map: poster(i) }));
      p.position.set(r.x, r.y + 0.9, -4.5);
      this.furniture.add(p);
    }
    this.furnished = ready;
  }

  private floor(r: Chamber, x: number, z: number): number {
    const u = Math.min(0.98, Math.abs(x - r.x) / r.rx);
    return r.y - r.ry * Math.sqrt(1 - u * u) + 0.3 + (-z - 2) * 0.12;
  }

  render(renderer: THREE.WebGLRenderer, c: Colony, seconds: number, aspect: number, clear: number, running: boolean): void {
    if (Math.abs(this.camera.aspect - aspect) + Math.abs(this.clear - clear) > 1e-3) {
      this.clear = clear;
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
      this.frame();
    }
    if (running) this.clock += seconds;
    const want = FIRST_HOME + 1 + c.housing;
    if (want !== this.rooms) {
      this.rooms = want;
      this.dug = 0;
      this.carve();
    } else if (this.dug < 1) {
      this.dug = Math.min(1, this.dug + seconds / 1.4);
      this.carve();
    }

    this.furnish();
    dress(this.crowd.look, c);
    this.populate(c);
    const q = chamber(QUEEN);
    this.queen.t.set([q.x + Math.sin(this.clock * 0.2) * 0.8, this.floor(q, q.x, -2.6), -2.6, 0.25]);
    this.queen.s.set([this.clock * 1.2, 3.1, 40, 0]);
    this.queen.commit(1, true);

    const n = chamber(NURSERY);
    const side = c.traits.has('sun') ? 0.5 : 1;
    // With Sunbathing half the brood is up on the mound.
    this.eggs.update(c.eggs.slice(0, Math.ceil(c.eggs.length * side)), (k, out) => {
      const layer = Math.floor(k / 48);
      const f = ((k % 48) * 0.618034) % 1;
      const z = -1.7 - ((k * 0.7548) % 1) * 1.6;
      const x = n.x + (f * 2 - 1) * (4.4 - layer * 0.7);
      out.set(x, this.floor(n, x, z) + 0.2 + layer * 0.42, z);
    });
    this.controls.update();
    renderer.render(this.scene, this.camera);
  }

  private populate(c: Colony): void {
    const { t, s } = this.crowd;
    const now = this.clock;
    let n = 0;
    const put = (x: number, y: number, z: number, h: number, phase: number, cargo: number, pitch: number, size = 1.35) => {
      if (n >= CROWD) return;
      t.set([x, y, z, h], n * 4);
      s.set([phase, size, cargo, pitch], n * 4);
      n++;
    };
    const total = c.world.count;

    // Traffic in the tunnels.
    const movers = Math.min(70, Math.ceil(total * 0.2));
    for (let k = 0; k < movers; k++) {
      const r = chamber(k % this.rooms);
      const path: [number, number][] = [[0, 2], [0, r.fy]];
      if (Math.abs(r.fx) > 1) path.splice(1, 1, [0, r.fy + 0.5], [r.fx, r.fy]);
      path.push([r.x, r.y - r.ry * 0.55]);
      const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
      const whole = lengths.reduce((a, b) => a + b, 0);
      const trip = (now * 5 * (1 + c.ranks.stride * 0.1) + k * 37.7) % (whole * 2);
      const up = trip > whole;
      let along = up ? whole * 2 - trip : trip;
      let i = 0;
      while (i < lengths.length - 1 && along > lengths[i]) along -= lengths[i++];
      const f = Math.min(1, along / lengths[i]);
      const dx = (path[i + 1][0] - path[i][0]) * (up ? -1 : 1);
      const dy = (path[i + 1][1] - path[i][1]) * (up ? -1 : 1);
      const x = path[i][0] + (path[i + 1][0] - path[i][0]) * f;
      const y = path[i][1] + (path[i + 1][1] - path[i][1]) * f;
      const digger = k % 3 === 0;
      const cargo = up ? (digger ? 10 + SOIL : 0) : digger ? 10 : (k % 3) + 1;
      const left = dx < -0.01;
      put(x + (up ? 0.45 : -0.45), y - 0.3, -2.4, left ? Math.PI : 0, now * 14 + k, cargo, Math.atan2(dy, Math.abs(dx)));
    }

    // Everyone else mills about at home. A room looks full when the nest is.
    const homes = this.rooms - FIRST_HOME;
    const fill = Math.min(1, total / c.places);
    const each = Math.min(34, Math.floor((CROWD - 90) / homes) - 21, Math.ceil((total * 0.8) / homes), Math.ceil(fill * 34));
    const mill = (r: Chamber, count: number, seed: number) => {
      for (let k = 0; k < count; k++) {
        const id = seed * 101 + k;
        const a = now * (0.18 + ((id * 0.37) % 1) * 0.2) + id * 2.4;
        const z = -1.5 - ((id * 0.618) % 1) * 2.2;
        const home = r.x + (((id * 0.7548) % 1) * 2 - 1) * r.rx * 0.6;
        const x = home + Math.sin(a) * 1.5;
        put(x, this.floor(r, x, z), z, Math.cos(a) > 0 ? 0.2 : Math.PI + 0.2, Math.sin(a) * 9, id % 5 ? 0 : 10, 0);
      }
    };
    mill(chamber(QUEEN), Math.min(6, Math.floor(total / 3)), 1);
    mill(chamber(NURSERY), Math.min(12, Math.floor(total / 5)), 2);
    for (let i = 0; i < homes; i++) {
      const r = chamber(FIRST_HOME + i);
      if (i === homes - 1 && this.dug < 1) continue;
      mill(r, each, 3 + i);
      if (!c.traits.has('bivouac')) continue;
      // Living curtains, claw to claw from the ceiling.
      for (let k = 0; k < 21; k++) {
        const strand = k % 7;
        const link = Math.floor(k / 7);
        const u = (strand - 3) / 4.2;
        const x = r.x + u * r.rx + Math.sin(now * 0.8 + strand + link * 0.4) * 0.12 * link;
        const top = r.y + r.ry * Math.sqrt(1 - u * u) - 0.5;
        put(x, top - link * 0.95, -3.1, strand % 2 ? 0 : Math.PI, Math.sin(now + k) * 0.6, 0, -Math.PI / 2, 1.15);
      }
    }
    this.crowd.commit(n, true);
  }
}
