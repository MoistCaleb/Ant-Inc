import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CFG } from '../sim/config';
import { HATCH_SECONDS, type Colony } from '../sim/colony';
import { State, type World } from '../sim/world';
import { night, NIGHT } from './mist';
import { groundHeight } from './terrain';

export const FOOD_COLORS = ['#fff6e0', '#e9a23b', '#d8324a', '#8fae5a'].map((c) => new THREE.Color(c));

/** What everything is on the Moon. */
const CHEESE = new THREE.Color('#f7c948');

/** Cargo number for soil. 1 to 4 are the food kinds. */
export const SOIL = 5;
/** What an ant is dressed as. Added to its cargo number, times ten. */
export const ROLE = { office: 0, digger: 1, soldier: 2, survey: 3, bare: 4 } as const;
const HAT = 8;
/** Marks belly corners in the leg attribute, so the shader can swell them. */
const BELLY = 9;

export interface Look {
  /** 1 where loads are people. */
  people: { value: number };
  crop: { value: number };
  silver: { value: number };
  load: { value: number };
  swell: { value: number };
  /** Overall colour, and how strongly it shows. */
  coat: { value: THREE.Color };
  coated: { value: number };
  /** 1 on the Moon: dressed for it, and leaping. */
  space: { value: number };
}

const BODY = new THREE.Color('#4a2016');
const DARK = new THREE.Color('#2c120d');

/** Adds the colour and leg attributes every ant part needs. leg = [phase, how far it swings]. */
export function part(g: THREE.BufferGeometry, color: THREE.Color, leg?: (x: number, y: number, z: number) => [number, number]) {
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

export function stick(a: THREE.Vector3, b: THREE.Vector3, r: number): THREE.BufferGeometry {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r * 0.7, r, len, 3, 1, true);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return g.applyQuaternion(q).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** An ant about 1.2 units long, facing +x, standing on y = 0. */
export function antGeometry(detail: number): THREE.BufferGeometry {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const blob = (r: number, sx: number, sy: number, sz: number, x: number, y: number, c: THREE.Color, belly = false) =>
    part(new THREE.IcosahedronGeometry(r, detail).scale(sx, sy, sz).translate(x, y, 0), c, belly ? () => [BELLY, 0] : undefined);
  const parts = [
    blob(0.22, 1.35, 0.95, 1.05, -0.4, 0.3, DARK, true),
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
  // A white collar and a hat. The shader decides who wears what.
  parts.push(part(new THREE.CylinderGeometry(0.115, 0.15, 0.07, 8, 1, true).rotateZ(-1.35).translate(0.2, 0.31, 0), DARK, () => [HAT - 1, 0]));
  parts.push(part(new THREE.SphereGeometry(0.175, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).translate(0.37, 0.41, 0), DARK, () => [HAT, 0]));
  parts.push(part(new THREE.CylinderGeometry(0.235, 0.235, 0.03, 9).translate(0.4, 0.415, 0), DARK, () => [HAT, 0]));
  return mergeGeometries(parts);
}

/** Marks on suits, in the leg attribute: cloth, and ties. */
const CLOTH = 5;
const TIE = 6;

/** The same ant, promoted. About 1.6 units tall, facing +x, on the back two legs. Briefcase, coffee and phone take up three of the other four. */
export function suitGeometry(detail: number): THREE.BufferGeometry {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const mark = (k: number) => (): [number, number] => [k, 0];
  const blob = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, c: THREE.Color, leg?: () => [number, number]) => part(new THREE.IcosahedronGeometry(r, detail).scale(sx, sy, sz).translate(x, y, z), c, leg);
  const white = new THREE.Color('#f7f3ea');
  const parts = [
    // Jacket, with tails, and what will not go inside it.
    part(new THREE.CylinderGeometry(0.21, 0.15, 0.52, detail ? 8 : 5).scale(0.8, 1, 1).translate(0, 0.83, 0), DARK, mark(CLOTH)),
    blob(0.21, 0.78, 0.45, 1.02, 0, 1.09, 0, DARK, mark(CLOTH)),
    blob(0.24, 0.95, 1.25, 0.95, -0.25, 0.5, 0, DARK, mark(BELLY)),
    part(new THREE.CylinderGeometry(0.075, 0.1, 0.09, 7).translate(0.02, 1.19, 0), white),
    blob(0.2, 1.1, 0.95, 1.05, 0.07, 1.36, 0, BODY),
    part(new THREE.BoxGeometry(0.03, 0.27, 0.15).translate(0.155, 0.97, 0), white),
    part(new THREE.BoxGeometry(0.03, 0.27, 0.06).translate(0.175, 0.95, 0), DARK, mark(TIE)),
  ];
  for (const s of [-1, 1]) {
    const phase = s > 0 ? Math.PI : 0;
    const stride = (_x: number, y: number): [number, number] => [phase, Math.max(0, 1 - y / 0.6)];
    parts.push(part(new THREE.CylinderGeometry(0.085, 0.06, 0.58, detail ? 6 : 4, 2).translate(0, 0.32, s * 0.11), new THREE.Color('#1b2130'), stride), part(new THREE.BoxGeometry(0.2, 0.07, 0.11).translate(0.05, 0.035, s * 0.11), new THREE.Color('#120d0a'), stride));
    // Lower arm: the bag on one side, coffee on the other. Upper arm: the phone, and one spare.
    const [low, high] = s > 0 ? [[v(0.02, 0.72, 0.34), v(0.06, 0.5, 0.36)], [v(0.12, 0.9, 0.36), v(0.28, 1.06, 0.4)]] : [[v(0.1, 0.72, -0.34), v(0.34, 0.8, -0.22)], [v(0.06, 1.06, -0.4), v(0.1, 1.36, -0.27)]];
    for (const [shoulder, [elbow, hand]] of [[v(0, 0.82, s * 0.16), low], [v(0, 1.04, s * 0.19), high]] as [THREE.Vector3, THREE.Vector3[]][]) {
      parts.push(part(stick(shoulder, elbow, 0.055), DARK, mark(CLOTH)), part(stick(elbow, hand, 0.05), DARK, mark(CLOTH)));
      if (detail) parts.push(part(new THREE.IcosahedronGeometry(0.045, 0).translate(hand.x, hand.y, hand.z), BODY));
    }
    if (!detail) continue;
    parts.push(part(stick(v(0.18, 1.5, s * 0.07), v(0.26, 1.74, s * 0.17), 0.02), DARK), part(stick(v(0.26, 1.74, s * 0.17), v(0.44, 1.76, s * 0.21), 0.016), DARK), blob(0.05, 0.6, 1.1, 1, 0.23, 1.41, s * 0.12, new THREE.Color('#0b0706')), part(stick(v(0.24, 1.29, s * 0.07), v(0.33, 1.25, s * 0.02), 0.025), DARK));
  }
  if (detail) {
    parts.push(part(new THREE.CylinderGeometry(0.06, 0.045, 0.13, 7).translate(0.37, 0.86, -0.2), white), part(new THREE.CylinderGeometry(0.063, 0.063, 0.02, 7).translate(0.37, 0.93, -0.2), new THREE.Color('#5b3018')), part(new THREE.BoxGeometry(0.06, 0.19, 0.03).translate(0.12, 1.4, -0.285), new THREE.Color('#101216')));
  }
  parts.push(part(new THREE.SphereGeometry(0.19, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).translate(0.05, 1.47, 0), DARK, mark(HAT)), part(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 9).translate(0.07, 1.48, 0), DARK, mark(HAT)));
  return mergeGeometries(parts)!;
}

/** A briefcase, held in the jaws on the way to work. */
function caseGeometry(): THREE.BufferGeometry {
  const c = (hex: string) => new THREE.Color(hex);
  return mergeGeometries([
    part(new THREE.BoxGeometry(0.3, 0.24, 0.1).translate(0.78, 0.17, 0), c('#6b4426')),
    part(new THREE.BoxGeometry(0.12, 0.04, 0.04).translate(0.78, 0.31, 0), c('#24160d')),
    part(new THREE.BoxGeometry(0.05, 0.05, 0.12).translate(0.78, 0.23, 0), c('#ffc81f')),
  ])!;
}

/** Moves geometry per ant on the graphics card. aT = x, y, z, heading. aS = walk phase, size, cargo, pitch. */
function animate(mat: THREE.Material, kind: 'ant' | 'suit' | 'crumb' | 'shadow' | 'case' | 'person' | 'gear', look: Look, upright = false): void {
  const legs = kind === 'ant' || kind === 'suit';
  mat.customProgramCacheKey = () => `ants-${kind}-${upright}`;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uCrop: look.crop, uSilver: look.silver, uLoad: look.load, uSwell: look.swell, uCoat: look.coat, uCoated: look.coated, uPeople: look.people, uSpace: look.space, uNight: night });
    const body = {
      ant: `// Silver hairs grow on the back only.
            vColor.rgb = mix(vColor.rgb, vec3(0.72, 0.75, 0.80), uSilver * smoothstep(0.32, 0.46, position.y) * step(aLeg.y, 0.01));
            // Hats, collars, and big heads for soldiers.
            if (aLeg.x > 6.5 && aLeg.x < 8.5) {
              if (aLeg.x < 7.5) { vColor.rgb = vec3(0.95); if (role > 3.5) transformed *= 0.0; }
              else {
                vColor.rgb = role < 1.5 ? vec3(1.0, 0.72, 0.02) : role < 2.5 ? vec3(0.03, 0.05, 0.12) : vec3(0.05, 0.42, 0.62);
                if (role < 0.5 || role > 3.5) transformed *= 0.0;
              }
            }
            if (role > 1.5 && role < 2.5 && aLeg.y < 0.01 && position.x > 0.2) {
              transformed = vec3(0.25, 0.3, 0.0) + (transformed - vec3(0.25, 0.3, 0.0)) * vec3(1.5, 1.6, 1.8);
            }
            if (aLeg.x > 8.5) {
              float full = cargo > 0.5 && cargo < 4.5 ? uCrop : 0.0;
              vec3 waist = vec3(-0.2, 0.3, 0.0);
              transformed = waist + (transformed - waist) * (1.0 + full * 0.4 + uSwell);
              vColor.rgb = mix(vColor.rgb, vec3(1.0, 0.45, 0.02), full * 0.85);
            }
            if (aLeg.x < 6.5 || aLeg.x > 8.5) vColor.rgb = mix(vColor.rgb, uCoat, uCoated * step(aLeg.y, 0.01));
            transformed.x += sin(aS.x + aLeg.x) * aLeg.y * 0.17;
            transformed.y += max(0.0, cos(aS.x + aLeg.x)) * aLeg.y * 0.13;
            transformed *= aS.y;`,
      // Nobody has the same suit, or everybody would look like staff.
      suit: `float who = fract(float(gl_InstanceID) * 0.618034 + 0.13);
            if (aLeg.y < 0.01) {
              if (aLeg.x > 4.5 && aLeg.x < 5.5) {
                vColor.rgb = role > 0.5 && role < 1.5 ? vec3(1.0, 0.36, 0.02) : role > 1.5 && role < 2.5 ? vec3(0.012, 0.014, 0.02) : role > 2.5 && role < 3.5 ? vec3(0.04, 0.26, 0.34)
                  : who < 0.45 ? vec3(0.03, 0.06, 0.16) : who < 0.7 ? vec3(0.075, 0.08, 0.095) : who < 0.85 ? vec3(0.20, 0.11, 0.06) : who < 0.95 ? vec3(0.27, 0.29, 0.32) : vec3(0.22, 0.03, 0.09);
                vColor.rgb = mix(vColor.rgb, uCoat, uCoated);
              } else if (aLeg.x > 5.5 && aLeg.x < 6.5) {
                float tie = fract(who * 9.0);
                vColor.rgb = tie < 0.4 ? vec3(0.60, 0.02, 0.03) : tie < 0.6 ? vec3(1.0, 0.55, 0.01) : tie < 0.8 ? vec3(0.05, 0.22, 0.70) : vec3(0.06, 0.34, 0.16);
              } else if (aLeg.x > 7.5 && aLeg.x < 8.5) {
                vColor.rgb = role < 1.5 ? vec3(1.0, 0.72, 0.02) : role < 2.5 ? vec3(0.03, 0.05, 0.12) : vec3(0.05, 0.42, 0.62);
                if (role < 0.5 || role > 3.5) transformed *= 0.0;
              } else if (aLeg.x > 8.5) {
                transformed = vec3(-0.12, 0.6, 0.0) + (transformed - vec3(-0.12, 0.6, 0.0)) * (1.0 + (cargo > 0.5 && cargo < 4.5 ? uCrop * 0.25 : 0.0));
              }
            } else {
              transformed.x += sin(aS.x + aLeg.x) * aLeg.y * 0.27;
              transformed.y += max(0.0, cos(aS.x + aLeg.x)) * aLeg.y * 0.12;
            }
            // A bit of a bounce.
            transformed.y += abs(sin(aS.x)) * 0.035 * (1.0 - aLeg.y);
            transformed *= aS.y;`,
      crumb: `transformed = (transformed * uLoad + ${upright ? 'vec3(0.42, 0.78, 0.0)' : 'vec3(0.6 + 0.12 * uLoad, 0.42, 0.0)'}) * (cargo > 4.5 || (cargo > 0.5 && uPeople < 0.5) ? aS.y : 0.0);`,
      // Everybody has their own shirt, and nobody lies still.
      person: `{
        float who = fract(float(gl_InstanceID) * 0.618034);
        vShirt = position.z > 0.2 ? mix(vec3(0.78, 0.48, 0.32), vec3(0.30, 0.17, 0.10), step(0.62, fract(who * 7.0))) : position.z < -0.17 ? vec3(0.05, 0.07, 0.12)
          : who < 0.2 ? vec3(0.55, 0.03, 0.04) : who < 0.4 ? vec3(0.05, 0.12, 0.35) : who < 0.55 ? vec3(0.72, 0.42, 0.03) : who < 0.7 ? vec3(0.10, 0.32, 0.10) : who < 0.85 ? vec3(0.80, 0.77, 0.70) : vec3(0.22, 0.09, 0.32);
        float kick = sin(aS.x * 2.0 + who * 6.0) * 0.35 * step(position.z, -0.17);
        transformed.y += kick * 0.3;
        transformed = (transformed * 1.5 + ${upright ? 'vec3(0.05, 1.68, 0.0)' : 'vec3(0.62, 0.56, 0.0)'}) * (cargo > 0.5 && cargo < 4.5 ? aS.y : 0.0);
      }`,
      case: `${upright ? 'transformed += vec3(-0.72, 0.18, 0.36);' : ''} transformed *= cargo < 0.5 && role < 0.5 ? aS.y : 0.0;`,
      gear: `transformed *= aS.y;`,
      shadow: `transformed *= aS.y;`,
    }[kind];
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aT;
        attribute vec4 aS;
        uniform float uCrop, uSilver, uLoad, uSwell, uCoated, uPeople, uSpace;
        ${NIGHT}
        ${kind === 'person' ? 'varying vec3 vShirt;' : ''}
        uniform vec3 uCoat;
        ${legs ? 'attribute vec2 aLeg;' : ''}
        ${kind === 'crumb' ? 'varying float vKind;' : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float role = floor(aS.z / 10.0 + 0.01);
        float cargo = aS.z - role * 10.0;
        ${body}
        ${kind === 'shadow' ? '' : `// One long leap where there used to be two steps.
        transformed.y += uSpace * abs(sin(aS.x * 0.5)) * 0.62 * aS.y;`}
        ${kind === 'suit' || kind === 'gear' || kind === 'case' ? 'vColor.rgb *= mix(vec3(1.0), vec3(0.34, 0.44, 0.70), nightAt(aT.x));' : ''}
        ${kind === 'crumb' ? 'vKind = uSpace > 0.5 && cargo < 4.5 ? 9.0 : cargo;' : ''}
        float cp = cos(aS.w), sp = sin(aS.w);
        transformed.xy = vec2(transformed.x * cp - transformed.y * sp, transformed.x * sp + transformed.y * cp);
        float ch = cos(aT.w), sh = sin(aT.w);
        transformed.xz = vec2(transformed.x * ch - transformed.z * sh, transformed.x * sh + transformed.z * ch);
        transformed += aT.xyz;`,
      );
    if (kind === 'person') s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vShirt;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vShirt;');
    if (kind === 'crumb') {
      const [a, b, c, d] = FOOD_COLORS.map((k) => `vec3(${k.r.toFixed(3)}, ${k.g.toFixed(3)}, ${k.b.toFixed(3)})`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vKind;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>\ndiffuseColor.rgb = vKind > 8.5 ? vec3(0.95, 0.60, 0.07) : vKind < 1.5 ? ${a} : (vKind < 2.5 ? ${b} : (vKind < 3.5 ? ${c} : (vKind < 4.5 ? ${d} : vec3(0.20, 0.09, 0.035))));`,
        );
    }
  };
}

/** A crowd of ants drawn together. Fill `t` and `s`, then call commit. */
export class AntBatch {
  readonly group = new THREE.Group();
  readonly t: Float32Array;
  readonly s: Float32Array;
  readonly look: Look = { crop: { value: 0 }, silver: { value: 0 }, load: { value: 1 }, swell: { value: 0 }, coat: { value: new THREE.Color() }, coated: { value: 0 }, people: { value: 0 }, space: { value: 0 } };
  private readonly at: THREE.InstancedBufferAttribute;
  private readonly as: THREE.InstancedBufferAttribute;
  private readonly geometries: THREE.InstancedBufferGeometry[] = [];
  private readonly near: THREE.Mesh;
  private readonly far: THREE.Mesh;
  private readonly cases?: THREE.Mesh;
  private crowd?: THREE.Mesh;
  private gear?: THREE.Mesh[];

  /** Other creatures can use the same walk by bringing their own shape. */
  constructor(readonly max: number, shadows = true, shape?: THREE.BufferGeometry, private readonly upright = false) {
    this.t = new Float32Array(max * 4);
    this.s = new Float32Array(max * 4);
    this.at = new THREE.InstancedBufferAttribute(this.t, 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    this.as = new THREE.InstancedBufferAttribute(this.s, 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    const antMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    animate(antMat, upright ? 'suit' : 'ant', this.look, upright);
    const body = upright ? suitGeometry : antGeometry;
    this.near = this.add(shape ?? body(1), antMat);
    this.far = shape ? this.near : this.add(body(0), antMat);
    const crumbMat = new THREE.MeshLambertMaterial({ flatShading: true });
    animate(crumbMat, 'crumb', this.look, upright);
    if (!shape) {
      this.add(new THREE.IcosahedronGeometry(0.24, 0), crumbMat);
      const caseMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
      animate(caseMat, 'case', this.look, upright);
      this.cases = this.add(caseGeometry(), caseMat);
    }
    if (!shadows) return;
    const shadowMat = new THREE.MeshBasicMaterial({ color: '#2a1408', transparent: true, opacity: 0.3, depthWrite: false });
    animate(shadowMat, 'shadow', this.look);
    this.add(new THREE.CircleGeometry(0.5, 8).rotateX(-Math.PI / 2).scale(1.15, 1, 0.7).translate(-0.1, 0.07, 0.08), shadowMat);
  }

  private add(base: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    for (const name of Object.keys(base.attributes)) g.setAttribute(name, base.attributes[name]);
    g.setAttribute('aT', this.at);
    g.setAttribute('aS', this.as);
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    this.geometries.push(g);
    this.group.add(mesh);
    return mesh;
  }

  /** In the City a load is a person, carried by the belt. Diggers still carry soil. */
  set people(on: boolean) {
    this.look.people.value = on ? 1 : 0;
    if (this.crowd) this.crowd.visible = on;
    if (!on || this.crowd) return;
    const mat = new THREE.MeshLambertMaterial({ flatShading: true });
    animate(mat, 'person', this.look, this.upright);
    this.crowd = this.add(
      mergeGeometries([new THREE.BoxGeometry(0.17, 0.14, 0.36).translate(0, 0.05, 0), new THREE.OctahedronGeometry(0.13, 0).translate(0, 0.07, 0.31), ...[-1, 1].map((s) => new THREE.BoxGeometry(0.07, 0.07, 0.36).rotateX(-0.35).translate(s * 0.05, -0.02, -0.34)), new THREE.BoxGeometry(0.05, 0.28, 0.05).rotateZ(0.7).translate(0.17, 0.17, 0.14)].map((k) => (k.index ? k.toNonIndexed() : k)))!,
      mat,
    );
  }

  /** A bowl of air each, and something to fill it from. */
  set space(on: boolean) {
    this.look.space.value = on ? 1 : 0;
    if (!on && !this.gear) return;
    if (!this.gear) {
      const hard = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
      const glass = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.3, emissive: '#5f7f96', depthWrite: false });
      for (const m of [hard, glass]) animate(m, 'gear', this.look, true);
      const c = (hex: string) => new THREE.Color(hex);
      const ring = part(new THREE.CylinderGeometry(0.2, 0.23, 0.07, 9).translate(0.05, 1.17, 0), c('#e8ebee'));
      const pack = [
        ring, part(new THREE.BoxGeometry(0.2, 0.46, 0.36).translate(-0.27, 1.0, 0), c('#e8ebee')), part(new THREE.BoxGeometry(0.03, 0.1, 0.3).translate(-0.385, 1.06, 0), c('#c4262e')),
        ...[-1, 1].map((s) => part(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 7).translate(-0.4, 0.94, s * 0.1), c('#ffc81f'))),
        // The light it catches.
        part(new THREE.SphereGeometry(0.352, 5, 3, 0.5, 0.7, 0.75, 0.42).translate(0.06, 1.44, 0), c('#ffffff')),
      ];
      this.gear = [this.add(mergeGeometries(pack.map((g) => (g.index ? g.toNonIndexed() : g)))!, hard), this.add(part(new THREE.SphereGeometry(0.345, 12, 9).translate(0.06, 1.44, 0), c('#cfe9ff')), glass)];
      this.gear[1].renderOrder = 2;
    }
    for (const m of this.gear) m.visible = on;
  }

  commit(count: number, detailed: boolean): void {
    for (const a of [this.at, this.as]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, count * 4);
      a.needsUpdate = true;
    }
    for (const g of this.geometries) g.instanceCount = count;
    if (this.near === this.far) return;
    this.near.visible = detailed;
    this.far.visible = !detailed;
    if (this.cases) this.cases.visible = detailed;
  }
}

/** The colony's evolved looks, shared by the surface and the nest. */
export function dress(look: Look, c: Colony): void {
  look.crop.value = c.traits.has('crop') ? 1 : 0;
  look.silver.value = c.ranks.stride * 0.075;
  look.load.value = 1 + c.ranks.jaws * 0.08;
}

/** How big to draw everybody. On a map of the whole Earth, staff are small and the sea is wide. */
export const bodySize = (w: World): number => w.traits.size * (w.earth ? 0.46 : w.moon || w.space ? 0.72 : w.campus ? 0.8 : 1);

export class Ants {
  readonly group = new THREE.Group();
  private readonly crawling = new AntBatch(CFG.maxAnts);
  /** Not made until somebody stands up. */
  private suits?: AntBatch;
  batch = this.crawling;
  constructor() {
    this.group.add(this.crawling.group);
  }
  /** Everybody up, or everybody back down. */
  stand(up: boolean): void {
    if (up && !this.suits) this.group.add((this.suits = new AntBatch(CFG.maxAnts, true, undefined, true)).group);
    this.batch = up ? this.suits! : this.crawling;
    this.crawling.group.visible = !up;
    if (this.suits) this.suits.group.visible = up;
  }
  private readonly phase = new Float32Array(CFG.maxAnts);

  /** alpha blends between the last two simulation steps, so motion is smooth at any frame rate. */
  update(w: World, alpha: number, cameraDistance: number): void {
    this.batch.people = !!w.city && !w.moon && !w.space;
    const suited = !!(w.moon || w.space);
    if (suited || this.batch.look.space.value) this.batch.space = suited;
    const { t, s } = this.batch;
    const size = bodySize(w);
    for (let i = 0; i < w.count; i++) {
      const o = i * 4;
      const x = w.px[i] + (w.x[i] - w.px[i]) * alpha;
      const z = w.py[i] + (w.y[i] - w.py[i]) * alpha;
      const h = w.heading[i];
      const y = groundHeight(x, z);
      const ax = x + Math.cos(h) * 0.5;
      const az = z + Math.sin(h) * 0.5;
      const went = Math.hypot(x - t[o], z - t[o + 2]);
      if (suited && went < 0.004) {
        // Nobody stops in mid-air. They come down first.
        if (this.phase[i] > 0) this.phase[i] = this.phase[i] > 6.1 ? 0 : this.phase[i] + 0.18;
      } else this.phase[i] = (this.phase[i] + (went * (suited ? 2.7 : 5.5)) / size) % (Math.PI * 2);
      const st = w.state[i];
      t[o] = x;
      t[o + 1] = y;
      t[o + 2] = z;
      t[o + 3] = h;
      s[o] = this.phase[i];
      s[o + 1] = st === State.Inside ? 0 : ((st === State.Patrol ? 1.55 : 1) + ((i * 37) % 17) * 0.012) * size;
      const role = st === State.Patrol ? ROLE.soldier : st === State.Survey ? ROLE.survey : w.isDigger(i) ? ROLE.digger : ROLE.office;
      s[o + 2] = role * 10 + (st === State.CarryHome ? w.cargo[i] + 1 : st === State.Dump && w.load[i] > 0 ? SOIL : 0);
      s[o + 3] = w.campus || suited ? 0 : Math.atan2(groundHeight(ax, az) - y, 0.5);
    }
    this.batch.commit(w.count, cameraDistance < 45);
  }
}

/** Somebody important, taken out in the chair they were in. */
function executive(): THREE.BufferGeometry {
  const b = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), new THREE.Color(c));
  return mergeGeometries([
    b(0.8, 0.14, 0.8, 0, 0.1, 0, '#17181b'), b(0.14, 1.2, 0.8, -0.4, 0.65, 0, '#17181b'), b(0.12, 0.5, 0.12, 0, -0.2, 0, '#8b9197'), b(0.9, 0.08, 0.12, 0, -0.45, 0, '#8b9197'), b(0.12, 0.08, 0.9, 0, -0.45, 0, '#8b9197'),
    b(0.36, 0.75, 0.5, -0.1, 0.55, 0, '#26364f'), b(0.05, 0.5, 0.1, 0.1, 0.62, 0, '#c4262e'), ...[-1, 1].flatMap((s) => [b(0.6, 0.18, 0.18, 0.2, 0.28, s * 0.15, '#1b2435'), b(0.16, 0.5, 0.16, 0.45, 0, s * 0.15, '#1b2435'), b(0.14, 0.7, 0.14, -0.05, 1.05, s * 0.36, '#26364f')]),
    part(new THREE.IcosahedronGeometry(0.24, 1).translate(-0.08, 1.16, 0), new THREE.Color('#e0a880')), part(new THREE.IcosahedronGeometry(0.25, 0).scale(1, 0.6, 1).translate(-0.12, 1.32, 0), new THREE.Color('#d8d2c8')),
  ])!;
}

/** Giant chunks being carried by a team. */
export class Chunks {
  readonly bosses = new THREE.InstancedMesh(executive(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 48);
  readonly mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.15, 0), new THREE.MeshLambertMaterial({ flatShading: true }), 48);
  constructor() {
    this.bosses.frustumCulled = false;
    this.mesh.frustumCulled = false;
    this.mesh.setColorAt(0, FOOD_COLORS[0]);
    this.mesh.count = 0;
  }
  update(w: World, alpha: number): void {
    this.mesh.visible = !w.city || !!w.moon || !!w.space;
    this.bosses.visible = !this.mesh.visible;
    const d = new THREE.Object3D();
    const chunks = w.hauls.filter((g) => !g.who);
    chunks.forEach((g, n) => {
      const x = g.px + (g.x - g.px) * alpha;
      const z = g.py + (g.y - g.py) * alpha;
      d.position.set(x, groundHeight(x, z) + (g.moving ? (w.campus || w.moon || w.space ? 1.9 : 1.15) : 0.8) * bodySize(w), z);
      d.scale.setScalar(bodySize(w));
      d.rotation.set(0.4, -g.h, 0.2);
      d.updateMatrix();
      this.mesh.setMatrixAt(n, d.matrix);
      this.mesh.setColorAt(n, w.moon ? CHEESE : FOOD_COLORS[g.kind]);
      d.rotation.set(Math.sin(w.time * 9 + n) * 0.06, -g.h, Math.sin(w.time * 7 + n) * 0.08);
      d.updateMatrix();
      this.bosses.setMatrixAt(n, d.matrix);
    });
    this.mesh.count = this.bosses.count = chunks.length;
    this.bosses.instanceMatrix.needsUpdate = true;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }
}

/** A heap of eggs. place(k) gives the position of the k-th egg. */
export class Eggs {
  readonly mesh: THREE.InstancedMesh;
  constructor(max: number) {
    const mat = new THREE.MeshLambertMaterial({ color: '#fffaf0', emissive: '#6b5d49', flatShading: true });
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.24, 1).scale(1.5, 1, 1), mat, max);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }
  /** Eggs plump up as they near hatching. */
  update(eggs: number[], place: (k: number, out: THREE.Vector3) => void): void {
    const d = new THREE.Object3D();
    const n = Math.min(eggs.length, this.mesh.instanceMatrix.count);
    for (let k = 0; k < n; k++) {
      place(k, d.position);
      d.rotation.set(k * 1.7, k * 2.3, k * 0.9);
      d.scale.setScalar(1.35 - 0.6 * Math.min(1, eggs[k] / HATCH_SECONDS));
      d.updateMatrix();
      this.mesh.setMatrixAt(k, d.matrix);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
