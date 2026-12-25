import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CFG } from '../sim/config';
import { State, type World } from '../sim/world';
import { groundHeight } from './terrain';

export const FOOD_COLORS = ['#fff6e0', '#e9a23b', '#d8324a'].map((c) => new THREE.Color(c));

const BODY = new THREE.Color('#4a2016');
const DARK = new THREE.Color('#2c120d');

/** Adds the colour and leg attributes every ant part needs. leg = [phase, how far it swings]. */
function part(g: THREE.BufferGeometry, color: THREE.Color, leg?: (x: number, y: number, z: number) => [number, number]) {
  const geo = g.index ? g.toNonIndexed() : g;
  const p = geo.getAttribute('position');
  const col = new Float32Array(p.count * 3);
  const lg = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    col.set([color.r, color.g, color.b], i * 3);
    if (leg) lg.set(leg(p.getX(i), p.getY(i), p.getZ(i)), i * 2);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aLeg', new THREE.BufferAttribute(lg, 2));
  geo.deleteAttribute('uv');
  return geo;
}

function stick(a: THREE.Vector3, b: THREE.Vector3, r: number): THREE.BufferGeometry {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r * 0.7, r, len, 3, 1, true);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return g.applyQuaternion(q).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** An ant about 1.2 units long, facing +x, standing on y = 0. */
function antGeometry(detail: number): THREE.BufferGeometry {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const blob = (r: number, sx: number, sy: number, sz: number, x: number, y: number, c: THREE.Color) =>
    part(new THREE.IcosahedronGeometry(r, detail).scale(sx, sy, sz).translate(x, y, 0), c);
  const parts = [
    blob(0.22, 1.35, 0.95, 1.05, -0.4, 0.3, DARK),
    blob(0.13, 1.4, 0.9, 0.9, 0.02, 0.29, BODY),
    blob(0.17, 1.05, 0.85, 1.05, 0.38, 0.32, BODY),
  ];
  for (const side of [-1, 1])
    for (let k = 0; k < 3; k++) {
      // Real ants walk with alternating tripods of legs.
      const phase = (k + (side > 0 ? 1 : 0)) % 2 ? Math.PI : 0;
      const hip = v(0.12 - k * 0.11, 0.27, side * 0.08);
      const knee = v(0.2 - k * 0.2, 0.44, side * 0.32);
      const foot = v(0.36 - k * 0.38, 0, side * 0.56);
      const swing = (_x: number, _y: number, z: number): [number, number] => [phase, Math.max(0, (Math.abs(z) - 0.1) / 0.46)];
      if (detail > 0) parts.push(part(stick(hip, knee, 0.03), DARK, swing), part(stick(knee, foot, 0.025), DARK, swing));
      else parts.push(part(stick(hip, foot, 0.045), DARK, swing));
    }
  if (detail > 0)
    for (const side of [-1, 1]) {
      parts.push(part(stick(v(0.48, 0.4, side * 0.06), v(0.66, 0.52, side * 0.17), 0.02), DARK));
      parts.push(part(stick(v(0.66, 0.52, side * 0.17), v(0.84, 0.4, side * 0.22), 0.016), DARK));
      parts.push(part(stick(v(0.5, 0.27, side * 0.08), v(0.66, 0.25, side * 0.02), 0.03), DARK));
    }
  return mergeGeometries(parts);
}

/** Moves geometry per ant on the graphics card. aT = x, y, z, heading. aS = walk phase, size, cargo, pitch. */
function animate(mat: THREE.Material, kind: 'ant' | 'crumb' | 'shadow'): void {
  mat.customProgramCacheKey = () => `ants-${kind}`;
  mat.onBeforeCompile = (s) => {
    const body = {
      ant: `transformed.x += sin(aS.x + aLeg.x) * aLeg.y * 0.17;
            transformed.y += max(0.0, cos(aS.x + aLeg.x)) * aLeg.y * 0.13;
            transformed *= aS.y;`,
      crumb: `transformed = (transformed + vec3(0.72, 0.42, 0.0)) * (aS.z > 0.5 ? aS.y : 0.0);`,
      shadow: `transformed *= aS.y;`,
    }[kind];
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aT;
        attribute vec4 aS;
        ${kind === 'ant' ? 'attribute vec2 aLeg;' : ''}
        ${kind === 'crumb' ? 'varying float vKind;' : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        ${body}
        ${kind === 'crumb' ? 'vKind = aS.z;' : ''}
        float cp = cos(aS.w), sp = sin(aS.w);
        transformed.xy = vec2(transformed.x * cp - transformed.y * sp, transformed.x * sp + transformed.y * cp);
        float ch = cos(aT.w), sh = sin(aT.w);
        transformed.xz = vec2(transformed.x * ch - transformed.z * sh, transformed.x * sh + transformed.z * ch);
        transformed += aT.xyz;`,
      );
    if (kind === 'crumb') {
      const [a, b, c] = FOOD_COLORS.map((k) => `vec3(${k.r.toFixed(3)}, ${k.g.toFixed(3)}, ${k.b.toFixed(3)})`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vKind;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>\ndiffuseColor.rgb = vKind < 1.5 ? ${a} : (vKind < 2.5 ? ${b} : ${c});`,
        );
    }
  };
}

export class Ants {
  readonly group = new THREE.Group();
  private readonly t = new THREE.InstancedBufferAttribute(new Float32Array(CFG.maxAnts * 4), 4);
  private readonly s = new THREE.InstancedBufferAttribute(new Float32Array(CFG.maxAnts * 4), 4);
  private readonly phase = new Float32Array(CFG.maxAnts);
  private readonly geometries: THREE.InstancedBufferGeometry[] = [];
  private readonly near: THREE.Mesh;
  private readonly far: THREE.Mesh;

  constructor() {
    this.t.setUsage(THREE.DynamicDrawUsage);
    this.s.setUsage(THREE.DynamicDrawUsage);
    const antMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    animate(antMat, 'ant');
    this.near = this.add(antGeometry(1), antMat);
    this.far = this.add(antGeometry(0), antMat);
    const crumbMat = new THREE.MeshLambertMaterial({ flatShading: true });
    animate(crumbMat, 'crumb');
    this.add(new THREE.IcosahedronGeometry(0.24, 0), crumbMat);
    const shadowMat = new THREE.MeshBasicMaterial({ color: '#2a1408', transparent: true, opacity: 0.3, depthWrite: false });
    animate(shadowMat, 'shadow');
    const blob = new THREE.CircleGeometry(0.5, 8).rotateX(-Math.PI / 2).scale(1.15, 1, 0.7).translate(-0.1, 0.07, 0.08);
    this.add(blob, shadowMat);
  }

  private add(base: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    for (const name of Object.keys(base.attributes)) g.setAttribute(name, base.attributes[name]);
    g.setAttribute('aT', this.t);
    g.setAttribute('aS', this.s);
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    this.geometries.push(g);
    this.group.add(mesh);
    return mesh;
  }

  /** alpha blends between the last two simulation steps, so motion is smooth at any frame rate. */
  update(w: World, alpha: number, cameraDistance: number): void {
    const t = this.t.array as Float32Array;
    const s = this.s.array as Float32Array;
    for (let i = 0; i < w.count; i++) {
      const o = i * 4;
      const x = w.px[i] + (w.x[i] - w.px[i]) * alpha;
      const z = w.py[i] + (w.y[i] - w.py[i]) * alpha;
      const h = w.heading[i];
      const y = groundHeight(x, z);
      const ax = x + Math.cos(h) * 0.5;
      const az = z + Math.sin(h) * 0.5;
      this.phase[i] = (this.phase[i] + Math.hypot(x - t[o], z - t[o + 2]) * 5.5) % (Math.PI * 2);
      t[o] = x;
      t[o + 1] = y;
      t[o + 2] = z;
      t[o + 3] = h;
      s[o] = this.phase[i];
      s[o + 1] = w.state[i] === State.Inside ? 0 : 1 + ((i * 37) % 17) * 0.012;
      s[o + 2] = w.state[i] === State.CarryHome ? w.cargo[i] + 1 : 0;
      s[o + 3] = Math.atan2(groundHeight(ax, az) - y, 0.5);
    }
    for (const a of [this.t, this.s]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, w.count * 4);
      a.needsUpdate = true;
    }
    for (const g of this.geometries) g.instanceCount = w.count;
    this.near.visible = cameraDistance < 45;
    this.far.visible = !this.near.visible;
  }
}
