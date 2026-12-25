import * as THREE from 'three';
import type { World } from '../sim/world';

/** The mound of dug-out soil. It grows with the nest. */
const mound = { radius: 4, height: 1.5, width: 4 };

/** The rival mound. Flat until there is a rival. */
export const rival = { x: 0, z: 0, height: 0 };

/** Ground height. Purely visual: the simulation is flat. */
export function groundHeight(x: number, z: number): number {
  const r2 = x * x + z * z;
  const r = Math.sqrt(r2);
  const calm = Math.min(1, r / 30);
  const roll = (Math.sin(x * 0.071 + 1.3) * Math.cos(z * 0.063) + Math.sin((x + z) * 0.037) * 0.8) * 0.9 * calm;
  const ring = r - mound.radius;
  let other = 0;
  if (rival.height) {
    const q = Math.hypot(x - rival.x, z - rival.z);
    if (q < 20) other = rival.height * Math.exp(-((q - 6) ** 2) / 9);
  }
  return other + roll + mound.height * Math.exp(-(ring * ring) / mound.width) - 0.6 * Math.exp(-r2 / 4);
}

function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export class Terrain {
  readonly mesh: THREE.Mesh;
  private readonly data: Uint8Array;
  private readonly texture: THREE.DataTexture;
  private readonly glow = { value: 1 };
  /** Weather on the ground: colour, and how much. */
  readonly tint = { value: new THREE.Color('#ffffff') };
  readonly tinted = { value: 0 };

  constructor(size: number, scentSize: number) {
    const cells = scentSize * scentSize;
    this.data = new Uint8Array(cells * 2);
    this.texture = new THREE.DataTexture(this.data, scentSize, scentSize, THREE.RGFormat, THREE.UnsignedByteType);
    this.texture.magFilter = this.texture.minFilter = THREE.LinearFilter;
    this.texture.needsUpdate = true;

    const seg = 160;
    const geo = new THREE.BufferGeometry();
    const pos: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const dirt = [new THREE.Color('#b98550'), new THREE.Color('#c6935c'), new THREE.Color('#ad7845')];
    const lawn = new THREE.Color('#6f9a3e');
    const dug = new THREE.Color('#8a5a33');
    const c = new THREE.Color();
    for (let j = 0; j <= seg; j++)
      for (let i = 0; i <= seg; i++) {
        const u = i / seg;
        const v = j / seg;
        const x = (u - 0.5) * size;
        const z = (v - 0.5) * size;
        const edge = Math.hypot(x, z) + Math.sin(Math.atan2(z, x) * 7) * 4 + hash(i, j) * 5;
        const green = THREE.MathUtils.smoothstep(edge, 104, 120);
        pos.push(x, groundHeight(x, z) * (1 - green), z);
        uv.push(u, v);
        c.copy(dirt[Math.floor(hash(i, j) * 3)]);
        c.lerp(dug, 0.75 * Math.exp(-Math.pow(Math.max(0, Math.hypot(x, z) - 4) / 5, 2)));
        c.lerp(lawn, green);
        col.push(c.r, c.g, c.b);
      }
    for (let j = 0; j < seg; j++)
      for (let i = 0; i < seg; i++) {
        const a = j * (seg + 1) + i;
        const b = a + seg + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTrail = { value: this.texture };
      s.uniforms.uGlow = this.glow;
      s.uniforms.uTint = this.tint;
      s.uniforms.uTinted = this.tinted;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = uv;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGround;\nuniform sampler2D uTrail;\nuniform float uGlow, uTinted;\nuniform vec3 uTint;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec2 trail = texture2D(uTrail, vGround).rg;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.53, 0.30), trail.g * 0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, uTint, uTinted * (1.0 - trail.g * 0.6));`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          totalEmissiveRadiance += vec3(1.0, 0.66, 0.02) * trail.r * 0.13 * uGlow;`,
        );
    };
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.receiveShadow = true;
  }

  /** Heaps up more soil. Only the ground near the nests changes. */
  setMound(level: number): void {
    mound.radius = 4 + level * 0.35;
    mound.height = 1.5 + level * 0.24;
    mound.width = 4 + level * 0.7;
    const p = this.mesh.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      if (x * x + z * z < 900 || Math.hypot(x - rival.x, z - rival.z) < 22) p.setY(i, groundHeight(x, z));
    }
    p.needsUpdate = true;
  }

  set showScent(on: boolean) {
    this.glow.value = on ? 1 : 0;
  }

  /** Copies scent and worn paths to the graphics card. */
  update(world: World): void {
    const { scent, wear } = world;
    for (let i = 0; i < scent.length; i++) {
      this.data[i * 2] = Math.sqrt(scent[i]) * 255;
      this.data[i * 2 + 1] = wear[i] * 255;
    }
    this.texture.needsUpdate = true;
  }
}
