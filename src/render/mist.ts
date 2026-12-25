import * as THREE from 'three';
import { CFG, MOON } from '../sim/config';
import type { World } from '../sim/world';

const N = Math.ceil(CFG.worldSize / CFG.mapCell);
const data = new Uint8Array(N * N);
const shown = new Float32Array(N * N);
const texture = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.UnsignedByteType);
texture.magFilter = texture.minFilter = THREE.LinearFilter;
const color = { value: new THREE.Color('#d9e6e8') };
let fresh = true;
/** Night on the Moon: whether there is any, and how far round it has come. */
export const night = { value: new THREE.Vector2() };
/** How dark it is at x. The same sum as Moon.sun, with a soft edge. */
export const NIGHT = `
uniform vec2 uNight;
float nightAt(float x) { return uNight.x * (1.0 - smoothstep(-0.14, 0.14, sin(uNight.y + x * ${((Math.PI * 2) / MOON.wave).toFixed(7)}) + 0.25)); }`;

/** Forget what was shown, so a loaded map appears at once. */
export function resetMist(): void {
  fresh = true;
}

/** Eases explored ground into view. */
export function updateMist(world: World, sky: THREE.Color, seconds: number): void {
  // Nothing drifts about up there. What has not been surveyed is only dark.
  if (world.moon) color.value.set('#23262f');
  else if (world.space) color.value.set('#0b0d1f');
  else color.value.copy(sky).lerp(new THREE.Color('#ffffff'), 0.35);
  night.value.set(world.moon ? 1 : 0, ((world.time / MOON.day) % 1) * Math.PI * 2 + 1);
  let changed = false;
  for (let i = 0; i < shown.length; i++) {
    if (shown[i] === world.known[i]) continue;
    shown[i] = fresh || world.known[i] < shown[i] ? world.known[i] : Math.min(1, shown[i] + seconds * 0.9);
    data[i] = shown[i] * 255;
    changed = true;
  }
  fresh = false;
  if (changed) texture.needsUpdate = true;
}

/** Makes a material vanish into the mist wherever the map is uncharted. Tall things stick out. */
export function misty<T extends THREE.Material>(mat: T, key = 'plain'): T {
  const before = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => `misty-${key}`;
  mat.onBeforeCompile = (s, r) => {
    before.call(mat, s, r);
    s.uniforms.uMist = { value: texture };
    s.uniforms.uMistColor = color;
    s.uniforms.uNight = night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMist;').replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 mistAt = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mistAt = instanceMatrix * mistAt;
      #endif
      vMist = (modelMatrix * mistAt).xyz;`,
    );
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vMist;\nuniform sampler2D uMist;\nuniform vec3 uMistColor;${NIGHT}`).replace(
      '#include <opaque_fragment>',
      `outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.20, 0.29, 0.52) + vec3(0.004, 0.007, 0.018), nightAt(vMist.x));
      #include <opaque_fragment>
      {
        vec2 q = vMist.xz + vec2(sin(vMist.z * 0.21), sin(vMist.x * 0.19)) * 2.5;
        float hidden = 1.0 - texture2D(uMist, q / ${CFG.worldSize.toFixed(1)} + 0.5).r;
        hidden *= 1.0 - smoothstep(12.0, 40.0, vMist.y);
        float swirl = sin(vMist.x * 0.045 + sin(vMist.z * 0.03) * 2.0) * sin(vMist.z * 0.05 + sin(vMist.x * 0.024) * 2.0);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uMistColor * (1.0 + swirl * 0.035), smoothstep(0.15, 0.75, hidden));
      }`,
    );
  };
  return mat;
}
