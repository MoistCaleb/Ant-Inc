import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Bank, Span } from '../sim/banks';
import { Rng } from '../sim/rng';
import type { World } from '../sim/world';
import { AntBatch, part, ROLE } from './ants';
import { misty } from './mist';
import { bed, deck, hang, LOG, WATER } from './terrain';

const time = { value: 0 };
const lanes = [-1.1, 0, 1.1];
const MOST = 700;

/** The stream, whatever has fallen across it, the rocks along the cliff, and staff who are being a bridge. */
export class Creek {
  readonly group = new THREE.Group();
  private readonly links = new AntBatch(MOST, false);

  constructor(private readonly world: World) {
    const { banks } = world;
    if (!banks) return;
    const dice = new Rng(world.seed ^ 0xb4);
    for (const f of banks.list) {
      if (f.kind === 'stream') this.group.add(this.water(f), this.reeds(f, dice), this.crossings(f, dice));
      else this.group.add(this.crags(f, dice));
    }
    this.group.add(this.links.group);
  }

  private water(f: Bank): THREE.Mesh {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let y = -420, k = 0; y <= 420; y += 2, k++) {
      const [x, w] = [f.at(y), f.width(y) + 1.6];
      pos.push(x - w, WATER, y, x + w, WATER, y);
      uv.push(-1, y, 1, y);
      if (k) idx.push(k * 2 - 2, k * 2, k * 2 - 1, k * 2 - 1, k * 2, k * 2 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.86, side: THREE.DoubleSide });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTime = time;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFlow;\nuniform float uTime;').replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float mid = 1.0 - abs(vFlow.x);
        float v = vFlow.y - uTime * 3.2;
        // Long loose ripples that slide downstream, and a pale edge where it meets the bank.
        float r = sin(v * 0.9 + sin(vFlow.x * 5.0 + v * 0.35) * 1.6) * sin(vFlow.x * 15.0 + sin(v * 0.31) * 2.5);
        vec3 deep = mix(vec3(0.36, 0.63, 0.62), vec3(0.10, 0.36, 0.46), smoothstep(0.1, 0.75, mid));
        diffuseColor.rgb = mix(deep, vec3(0.80, 0.93, 0.92), smoothstep(0.7, 0.8, r) * 0.45);`,
      );
    };
    const m = new THREE.Mesh(g, misty(mat, 'creek'));
    m.receiveShadow = true;
    return m;
  }

  /** A stick somebody lost, or a row of flat stones. */
  private crossings(f: Bank, dice: Rng): THREE.Mesh {
    const bits: THREE.BufferGeometry[] = [];
    const add = (g: THREE.BufferGeometry, c: string) => bits.push(part(g, new THREE.Color(c)));
    for (const s of f.spans) {
      const [x, w] = [f.at(s.y), f.width(s.y)];
      if (s.kind === 'stick') {
        const long = w * 2 + 13;
        add(new THREE.CylinderGeometry(LOG.r * 0.93, LOG.r, long, 14, 1).rotateZ(Math.PI / 2).translate(x, LOG.y, s.y), '#7b573a');
        // Bark.
        for (let k = 0; k < 26; k++) {
          const a = dice.range(-1.5, 1.5);
          const l = dice.range(2, 6);
          add(new THREE.BoxGeometry(l, 0.12, 0.3).translate(dice.range(-1, 1) * (long - l) * 0.5, LOG.r * 0.985, 0).rotateX(a).translate(x, LOG.y, s.y), dice.next() < 0.6 ? '#5f412a' : '#916b48');
        }
        for (const e of [-1, 1]) add(new THREE.CylinderGeometry(LOG.r * 0.8, LOG.r * 0.8, 0.1, 14).rotateZ(Math.PI / 2).translate(x + e * (long / 2 + 0.02), LOG.y, s.y), '#d2aa75');
        add(new THREE.CylinderGeometry(0.25, 0.6, 7, 5).translate(0, 3.5, 0).rotateZ(-0.7).rotateY(0.9).translate(x + w * 0.4, LOG.y + 1, s.y - 1.4), '#6b4a30');
        add(new THREE.SphereGeometry(1.7, 6, 3).scale(1, 0.12, 0.6).rotateZ(-0.4).translate(x + w * 0.4 + 3.6, LOG.y + 6.4, s.y - 4.4), '#7fa83f');
      } else if (s.kind === 'stones') {
        const n = Math.ceil((w * 2 + 3) / 3.6);
        for (let k = 0; k <= n; k++) {
          const g = new THREE.CylinderGeometry(dice.range(2, 2.3), 2.9, 2.6, 7).rotateY(dice.range(0, 6)).scale(1, 1, dice.range(1.05, 1.25));
          add(g.translate(x - w - 1.5 + ((w * 2 + 3) * k) / n, -1.5 + dice.range(-0.12, 0), s.y + dice.range(-0.4, 0.4)), dice.next() < 0.5 ? '#a39c92' : '#8f8b86');
        }
      }
    }
    return this.solid(bits);
  }

  private reeds(f: Bank, dice: Rng): THREE.Mesh {
    const bits: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 130; k++) {
      const y = dice.range(-190, 312);
      if (f.spans.some((s) => Math.abs(s.y - y) < s.half + 5)) continue;
      const side = dice.next() < 0.5 ? -1 : 1;
      const x = f.at(y) + side * (f.width(y) + dice.range(0.2, 1.4));
      if (dice.next() < 0.45) {
        const r = dice.range(0.5, 1.4);
        bits.push(part(new THREE.IcosahedronGeometry(r, 0).scale(1, 0.7, 1).translate(x, bed(x, y) + r * 0.2, y), new THREE.Color(dice.next() < 0.5 ? '#98938a' : '#827e79')));
      } else
        for (let j = 0; j < 4; j++) {
          const h = dice.range(3, 7);
          const g = new THREE.ConeGeometry(0.28, h, 3).translate(0, h / 2, 0).rotateZ(dice.range(-0.3, 0.3)).rotateX(dice.range(-0.3, 0.3));
          bits.push(part(g.translate(x + dice.range(-0.7, 0.7), bed(x, y) - 0.2, y + dice.range(-1, 1)), new THREE.Color(dice.next() < 0.5 ? '#6f9b3d' : '#8db04c')));
        }
    }
    return this.solid(bits);
  }

  private rocks?: { mesh: THREE.InstancedMesh; at: THREE.Matrix4[]; y: number[]; clear: string };
  /** Broken rock along the face. */
  private crags(f: Bank, dice: Rng): THREE.Mesh {
    const at: THREE.Matrix4[] = [];
    const ys: number[] = [];
    const tint: THREE.Color[] = [];
    const d = new THREE.Object3D();
    for (let y = -160; y < 316; y += dice.range(1.5, 2.8)) {
      if (f.spans.some((s) => s.kind === 'ramp' && Math.abs(s.y - y) < s.half + 3)) continue;
      const r = dice.range(1.4, 3.1);
      const off = dice.range(-2.2, 1.5);
      const x = f.at(y) + off * f.side;
      d.scale.set(r * 0.8, r * dice.range(0.8, 1.3), r);
      d.rotation.set(0, dice.range(0, 6), 0);
      d.position.set(x, bed(x, y) - r * 0.35, y);
      d.updateMatrix();
      at.push(d.matrix.clone());
      ys.push(y);
      tint.push(new THREE.Color(['#9c8872', '#84715e', '#b5a28a'][dice.int(3)]));
    }
    const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), misty(new THREE.MeshLambertMaterial({ flatShading: true })), at.length);
    at.forEach((m, k) => {
      mesh.setMatrixAt(k, m);
      mesh.setColorAt(k, tint[k]);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.rocks = { mesh, at, y: ys, clear: '' };
    return mesh;
  }
  /** Loose rock comes away where a chain hangs. */
  private sweep(f: Bank): void {
    const { rocks } = this;
    if (!rocks) return;
    const live = f.spans.filter((s) => s.kind === 'ants').map((s) => s.y);
    const key = live.join();
    if (key === rocks.clear) return;
    rocks.clear = key;
    const none = new THREE.Matrix4().makeScale(0, 0, 0);
    rocks.at.forEach((m, k) => rocks.mesh.setMatrixAt(k, live.some((y) => Math.abs(y - rocks.y[k]) < 4.2) ? none : m));
    rocks.mesh.instanceMatrix.needsUpdate = true;
  }

  private solid(bits: THREE.BufferGeometry[]): THREE.Mesh {
    const m = new THREE.Mesh(mergeGeometries(bits.map((g) => (g.index ? g.toNonIndexed() : g)))!, misty(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 'solid'));
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  /** Staff link up from both sides and meet in the middle. */
  update(seconds: number, distance: number): void {
    const { banks } = this.world;
    if (!banks) return;
    time.value += seconds;
    let n = 0;
    for (const f of banks.list) if (f.kind === 'cliff') this.sweep(f);
    for (const f of banks.list) for (const s of f.spans) if (s.kind === 'ants') n = this.link(f, s, n);
    this.links.commit(n, distance < 45);
  }
  private link(f: Bank, s: Span, n: number): number {
    const { t, s: q } = this.links;
    const w = f.width(s.y) + (f.kind === 'cliff' ? 2.2 : 1.4);
    const rows = Math.ceil(w / 0.95);
    for (const [k, lane] of lanes.entries())
      for (let j = -rows; j <= rows; j++) {
        // How far along the job this one is: those by the bank go first.
        const turn = 1 - Math.abs(j) / (rows + 1);
        if (turn > s.grown * 1.02 || n >= MOST) continue;
        const y = s.y + lane + (j & 1 ? 0.25 : -0.25);
        const x = f.at(s.y) + (j + (k & 1) * 0.5) * 0.95;
        const h = (j < 0 ? 0 : Math.PI) + Math.sin(j * 3.7 + k * 2.1) * 0.35;
        const o = n * 4;
        const at = f.kind === 'cliff' ? hang(f, x, y) : deck(f, s, x, y) - 0.42;
        const next = f.kind === 'cliff' ? hang(f, x + Math.cos(h) * 0.5, y) : deck(f, s, x + Math.cos(h) * 0.5, y) - 0.42;
        t.set([x, at, y, h], o);
        q.set([Math.sin(time.value * 1.3 + j + k) * 0.25, 1.25, ROLE.bare * 10, Math.atan2(next - at, 0.5)], o);
        n++;
      }
    return n;
  }
}
