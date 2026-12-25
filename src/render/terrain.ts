import * as THREE from 'three';
import { CFG, CITY, REGIONS, STREET, type RegionId } from '../sim/config';
import type { World } from '../sim/world';
import type { Bank, Banks, Span } from '../sim/banks';
import { misty } from './mist';

/** The mound of dug-out soil. It grows with the nest. */
const mound = { radius: 4, height: 1.5, width: 4 };

/** The rival mound. Flat until there is a rival. */
export const rival = { x: 0, z: 0, height: 0 };

/** Indoors, everything but the mound is level. */
let indoors = false;

/** Streams and cliffs, if this place has any. */
let banks: Banks | undefined;
export const lay = (b: Banks | undefined): void => void (banks = b);
export const WATER = -0.95;
/** The stick across the stream: how thick, and where its middle is. */
export const LOG = { r: 2.4, y: -1.1 };
const CLIFF = 11;
const { smoothstep } = THREE.MathUtils;

/** What there is to walk on at a crossing. */
export function deck(f: Bank, s: Span, x: number, z: number): number {
  const w = f.width(s.y);
  const across = Math.abs(x - f.at(s.y));
  if (across > w + 5) return -99;
  if (s.kind === 'stick') return LOG.y + Math.sqrt(Math.max(0, LOG.r ** 2 - (z - s.y) ** 2)) - 1.4 * smoothstep(across, w + 1.5, w + 5);
  if (s.kind === 'stones') return across < w + 2 ? -0.2 : -99;
  // A living one sags in the middle.
  return s.kind === 'ants' && across < w + 2 ? 0.35 - 0.6 * Math.max(0, 1 - (across / (w + 2)) ** 2) : -99;
}

/** Where feet go. Purely visual: the simulation is flat. */
export function groundHeight(x: number, z: number): number {
  const y = bed(x, z);
  if (!banks) return y;
  for (const f of banks.list) {
    if (Math.abs(f.off(x, z)) > f.width(z) + 6) continue;
    for (const s of f.spans) {
      if (s.grown < 1 || Math.abs(z - s.y) > s.half + 0.4) continue;
      return f.kind === 'stream' ? Math.max(y, deck(f, s, x, z)) : s.kind === 'ants' ? hang(f, x, z) + 0.45 : y;
    }
  }
  return y;
}

/** Where a chain of ants hangs down a cliff: just proud of the rock, most of all on the steep part. */
export function hang(f: Bank, x: number, z: number): number {
  return bed(x, z) + 0.12 + 1.5 * (1 - smoothstep(Math.abs(f.away(x, z)), f.half * 0.5, f.half + 2));
}

/** The lie of the land, with stream beds and cliffs but without anything lying across them. */
export function bed(x: number, z: number): number {
  const r2 = x * x + z * z;
  const r = Math.sqrt(r2);
  // The patio is dead flat.
  const p = CFG.patio;
  const off = Math.max(Math.abs(x) - p.x, p.from - 30 - z, z - p.to, 0);
  const calm = Math.min(1, r / 30) * Math.min(1, off / 14);
  let hill = 0;
  let level = 1;
  if (banks) {
    // Rolling country beyond the clearing.
    hill = (Math.sin(x * 0.031 + 0.6) * Math.sin(z * 0.027 + 1.9) + 0.4) * 5.5 * smoothstep(r, 105, 175) * Math.min(1, off / 45) * (1 - smoothstep(Math.max(Math.abs(x), z), 270, 312));
    for (const f of banks.list) {
      const away = f.away(x, z);
      const d = Math.abs(away);
      if (f.kind === 'stream') {
        // It runs through level ground, in a bed with sloping sides.
        level = smoothstep(d, f.half + 1, f.half + 20);
        hill = hill * level - 3.1 * (1 - smoothstep(d, f.half - 1.6, f.half + 1.9)) * smoothstep(off, 0, 6);
      } else {
        // Steep in front, except at a ramp, and a long easy slope down behind.
        let ease = 0;
        for (const s of f.spans) if (s.kind === 'ramp') ease = Math.max(ease, 1 - smoothstep(Math.abs(z - s.y), s.half - 1, s.half + 5));
        hill += CLIFF * smoothstep(away, -f.half - 22 * ease, f.half) * (1 - smoothstep(away, 14, 105)) * smoothstep(z, -178, -140) * (1 - smoothstep(z, 285, 318));
      }
    }
  }
  const roll = indoors ? 0 : hill + level * (Math.sin(x * 0.071 + 1.3) * Math.cos(z * 0.063) + Math.sin((x + z) * 0.037) * 0.8) * 0.9 * calm;
  const ring = r - mound.radius;
  let other = 0;
  if (rival.height) {
    const q = Math.hypot(x - rival.x, z - rival.z);
    if (q < 20) other = rival.height * Math.exp(-((q - 6) ** 2) / 9) - 2.4 * Math.exp(-(q * q) / 2.6);
  }
  return other + roll + mound.height * Math.exp(-(ring * ring) / mound.width) - 2.4 * Math.exp(-r2 / 2.6);
}

function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Kitchen tiles, with a hole knocked through the one by the back door. */
const TILES = `
          vec2 slab = (vPlace + vec2(424.0, 420.0)) / 46.0;
          vec2 id = floor(slab);
          vec2 gap = min(fract(slab), 1.0 - fract(slab)) * 46.0;
          float tone = fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5);
          float dark0 = mod(id.x + id.y, 2.0);
          vec3 tile = mix(vec3(0.80, 0.74, 0.62), vec3(0.36, 0.52, 0.50), dark0) * (0.95 + tone * 0.08);
          // A soft bevel, and a sheen from the window.
          tile *= 0.93 + 0.07 * smoothstep(1.2, 3.2, min(gap.x, gap.y));
          tile *= 1.0 + 0.05 * sin((vPlace.x + vPlace.y) * 0.02);
          float turn = atan(vPlace.y, vPlace.x);
          float rim = length(vPlace) - (14.5 + 2.2 * sin(turn * 3.0 + 0.6) + 1.3 * sin(turn * 7.0) + 0.7 * sin(turn * 13.0 + 2.0));
          // Three cracks run off from it.
          float crack = 9.0;
          for (int k = 0; k < 3; k++) {
            float a = 0.5 + float(k) * 2.2;
            vec2 d = vec2(cos(a), sin(a));
            float along = dot(vPlace, d);
            float bend = sin(along * 0.31 + float(k)) * 1.1 + sin(along * 0.83) * 0.4;
            if (along > 0.0 && along < 44.0) crack = min(crack, abs(dot(vPlace, vec2(-d.y, d.x)) - bend) / (1.0 - along / 46.0));
          }
          tile = mix(vec3(0.30, 0.25, 0.20), tile, smoothstep(0.15, 0.4, crack));
          vec3 floor0 = mix(vec3(0.42, 0.35, 0.27), tile, smoothstep(0.7, 1.2, min(gap.x, gap.y)));
          // The broken edge shows the pale clay inside the tile.
          floor0 = mix(vec3(0.86, 0.60, 0.42), floor0, smoothstep(0.7, 1.0, rim));
          diffuseColor.rgb = mix(diffuseColor.rgb, floor0, smoothstep(-0.15, 0.1, rim));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.61, 0.48, 0.28), step(${(REGIONS.kitchen.south + 9).toFixed(1)}, vPlace.y));`;

/** Old floorboards, with a rotten one. */
const BOARDS = `
          float row = floor((vPlace.y + 400.0) / 20.0);
          float across = mod(vPlace.y + 400.0, 20.0);
          float along = vPlace.x + 400.0 + row * 57.0;
          float board = floor(along / 150.0);
          float tone = fract(sin(dot(vec2(board, row), vec2(12.99, 78.23))) * 43758.5);
          vec3 wood = mix(vec3(0.50, 0.32, 0.19), vec3(0.62, 0.42, 0.25), tone);
          float grain = sin(across * 2.1 + sin(along * 0.05 + tone * 20.0) * 2.4) * 0.5 + sin(across * 5.3 + sin(along * 0.09) * 3.0) * 0.3;
          wood *= 1.0 + grain * 0.045;
          float gap = min(min(across, 20.0 - across), min(mod(along, 150.0), 150.0 - mod(along, 150.0)));
          wood *= 0.9 + 0.1 * smoothstep(0.6, 2.0, gap);
          wood = mix(vec3(0.13, 0.08, 0.05), wood, smoothstep(0.25, 0.6, gap));
          float turn = atan(vPlace.y, vPlace.x);
          float rim = length(vPlace * vec2(0.8, 1.1)) - (14.0 + 1.5 * sin(turn * 5.0 + 1.0) + 1.4 * sin(turn * 11.0) + 0.9 * sin(turn * 23.0));
          // Splintered, pale at the edge.
          wood = mix(vec3(0.83, 0.65, 0.42), wood, smoothstep(0.6, 1.1, rim));
          diffuseColor.rgb = mix(diffuseColor.rgb, wood, smoothstep(-0.15, 0.1, rim));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.09, 0.05), step(${(REGIONS.pantry.south + 9).toFixed(1)}, vPlace.y));`;

/** Lawn, pavement, road, pavement, lawn. */
const n1 = (n: number) => n.toFixed(1);
const TARMAC = `
          float z = vPlace.y;
          float speck = fract(sin(dot(floor(vPlace * 2.5), vec2(12.99, 78.23))) * 43758.5);
          float mown = step(0.5, fract((vPlace.x + z * 0.35) / 26.0));
          vec3 lawn = mix(vec3(0.33, 0.50, 0.17), vec3(0.40, 0.58, 0.21), mown) * (0.93 + speck * 0.12);
          vec3 slabs = vec3(0.60, 0.58, 0.54) * (0.95 + speck * 0.06);
          float joint = min(mod(vPlace.x, 12.0), 12.0 - mod(vPlace.x, 12.0));
          slabs *= mix(0.72, 1.0, smoothstep(0.15, 0.4, joint));
          vec3 road = vec3(0.17, 0.18, 0.20) * (0.9 + speck * 0.2);
          float line = 1.0 - smoothstep(0.5, 0.65, abs(z - (${n1(STREET.middle)})));
          road = mix(road, vec3(0.92, 0.75, 0.22), line * step(0.45, fract(vPlace.x / 22.0)));
          vec3 ground = lawn;
          ${STREET.doors.map(([x, z]) => `if (abs(vPlace.x - (${n1(x)})) < 6.0 && ${z < 0 ? `z < ${n1(STREET.walks[0])}` : `z > ${n1(STREET.walks[1])}`}) ground = slabs;`).join('\n          ')}
          float walk = min(abs(z - (${n1(STREET.walks[0])})), abs(z - (${n1(STREET.walks[1])})));
          ground = mix(slabs, ground, smoothstep(11.8, 12.1, walk));
          float kerb = abs(z - (${n1(STREET.middle)}));
          ground = mix(vec3(0.78, 0.76, 0.72), ground, smoothstep(24.2, 24.4, kerb));
          ground = mix(road, ground, smoothstep(22.6, 22.8, kerb));
          float turn = atan(vPlace.y, vPlace.x);
          float rim = length(vPlace) - (17.0 + 1.6 * sin(turn * 5.0) + 1.1 * sin(turn * 11.0 + 1.0) + speck * 1.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, ground, smoothstep(-0.6, 0.6, rim));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.32, 0.05), step(${(REGIONS.street.south + 9).toFixed(1)}, vPlace.y));`;

/** Streets on a grid, pavements, zebra crossings, and one square of grass. */
const GRID = `
          vec2 off0 = abs(mod(vPlace, 80.0) - 40.0);
          float speck = fract(sin(dot(floor(vPlace * 2.5), vec2(12.99, 78.23))) * 43758.5);
          float lane = min(off0.x, off0.y);
          vec3 road = vec3(0.19, 0.20, 0.22) * (0.92 + speck * 0.16);
          // Dashes down the middle, but not across a junction.
          float across = max(off0.x, off0.y);
          float run = off0.x < off0.y ? vPlace.y : vPlace.x;
          road = mix(road, vec3(0.90, 0.74, 0.24), (1.0 - smoothstep(0.35, 0.5, lane)) * step(0.45, fract(run / 9.0)) * step(${n1(CITY.lane + 6)}, across));
          float side = off0.x < off0.y ? vPlace.x : vPlace.y;
          road = mix(road, vec3(0.88), step(${n1(CITY.lane + 1)}, across) * step(across, ${n1(CITY.lane + 4.5)}) * step(0.5, fract(side / 2.6)));
          vec2 flag = min(mod(vPlace, 6.0), 6.0 - mod(vPlace, 6.0));
          vec3 slabs = vec3(0.62, 0.60, 0.56) * (0.95 + speck * 0.06) * mix(0.82, 1.0, smoothstep(0.06, 0.2, min(flag.x, flag.y)));
          vec3 ground = mix(road, vec3(0.80, 0.78, 0.74), smoothstep(${n1(CITY.lane - 0.2)}, ${n1(CITY.lane)}, lane));
          ground = mix(ground, slabs, smoothstep(${n1(CITY.lane + 0.7)}, ${n1(CITY.lane + 0.9)}, lane));
          // The waterfront is a promenade.
          ground = mix(ground, slabs, step(51.8, vPlace.y));
          float park = max(abs(vPlace.x), abs(vPlace.y));
          float mown = step(0.5, fract((vPlace.x + vPlace.y) / 14.0));
          vec3 lawn = mix(vec3(0.33, 0.50, 0.17), vec3(0.40, 0.58, 0.21), mown) * (0.93 + speck * 0.12);
          ground = mix(lawn, ground, smoothstep(26.8, 27.0, park));
          float turn = atan(vPlace.y, vPlace.x);
          float rim = length(vPlace) - (16.5 + 1.4 * sin(turn * 5.0) + 1.0 * sin(turn * 11.0 + 1.0) + speck * 1.4);
          diffuseColor.rgb = mix(diffuseColor.rgb, ground, smoothstep(-0.6, 0.6, rim));`;

/** How far out to sea a point is. Negative on land. */
function shore(x: number, z: number): number {
  const p = REGIONS.country;
  const wave = Math.sin(x * 0.045 + 1) * 4 + Math.sin(z * 0.06) * 4 + Math.sin((x + z) * 0.021) * 5;
  const [dx, dz] = [Math.abs(x) - p.east - 13, Math.abs(z) - p.south - 13];
  return Math.max(dx, dz, Math.max(dx, -60) + Math.max(dz, -60) + 34) + wave * 0.6;
}

/** A whole country: farmland in the middle, desert in the south-west, snow in the north, sea all round. */
const MAP = `
          float speck = fract(sin(dot(floor(vPlace * 1.4), vec2(12.99, 78.23))) * 43758.5);
          float wave = sin(vPlace.x * 0.045 + 1.0) * 4.0 + sin(vPlace.y * 0.06) * 4.0 + sin((vPlace.x + vPlace.y) * 0.021) * 5.0;
          vec2 rim2 = abs(vPlace) - vec2(${n1(REGIONS.country.east + 13)}, ${n1(REGIONS.country.south + 13)});
          float sea = max(max(rim2.x, rim2.y), max(rim2.x, -60.0) + max(rim2.y, -60.0) + 34.0) + wave * 0.6;
          float blur = sin(vPlace.x * 0.031 + sin(vPlace.y * 0.05)) * 22.0 + sin(vPlace.y * 0.043 + 2.0) * 14.0;
          vec3 land = mix(vec3(0.36, 0.55, 0.20), vec3(0.42, 0.61, 0.24), step(0.5, fract((vPlace.x + vPlace.y * 0.3) / 34.0)));
          // Fields, each its own colour, ploughed its own way.
          vec2 plot = floor(vPlace / vec2(17.0, 13.0));
          float crop = fract(sin(dot(plot, vec2(41.3, 289.1))) * 43758.5);
          vec2 in2 = fract(vPlace / vec2(17.0, 13.0)) * vec2(17.0, 13.0);
          vec3 field = crop < 0.3 ? vec3(0.83, 0.68, 0.24) : crop < 0.55 ? vec3(0.62, 0.66, 0.22) : crop < 0.75 ? vec3(0.44, 0.56, 0.19) : vec3(0.60, 0.42, 0.22);
          field *= 0.95 + 0.07 * step(0.5, fract((crop > 0.5 ? in2.x : in2.y) / 1.7));
          field = mix(vec3(0.30, 0.45, 0.16), field, smoothstep(0.25, 0.5, min(min(in2.x, 17.0 - in2.x), min(in2.y, 13.0 - in2.y))));
          land = mix(land, field, 1.0 - smoothstep(88.0, 92.0, length(vPlace * vec2(0.8, 1.0)) + blur * 0.5));
          float dry = smoothstep(-4.0, 4.0, min(-vPlace.x - 95.0, vPlace.y - 5.0) + blur * 0.6);
          vec3 sand = mix(vec3(0.85, 0.60, 0.36), vec3(0.78, 0.50, 0.29), 0.5 + 0.5 * sin(vPlace.y * 0.35 + sin(vPlace.x * 0.06) * 3.0));
          land = mix(land, sand, dry);
          float snow = smoothstep(-3.0, 3.0, -vPlace.y - 152.0 + blur * 0.7);
          land = mix(land, vec3(0.93, 0.95, 0.97), snow);
          land *= 0.95 + speck * 0.08;
          land = mix(land, vec3(0.90, 0.80, 0.56), smoothstep(-7.0, -5.5, sea));
          vec3 water = mix(vec3(0.42, 0.75, 0.82), vec3(0.18, 0.49, 0.65), smoothstep(1.0, 16.0, sea));
          water = mix(vec3(0.96), water, smoothstep(0.6, 1.4, sea));
          land = mix(land, water, smoothstep(-0.4, 0.4, sea));
          float turn = atan(vPlace.y, vPlace.x);
          float rim = length(vPlace) - (13.5 + 1.2 * sin(turn * 5.0) + 0.9 * sin(turn * 11.0 + 1.0) + speck);
          diffuseColor.rgb = mix(diffuseColor.rgb, land, smoothstep(-0.6, 0.6, rim));`;

/** The planet, off a printed map, with winter coming and going. */
const GLOBE = `
          float speck = fract(sin(dot(floor(vPlace * 1.4), vec2(12.99, 78.23))) * 43758.5);
          vec3 paper = texture2D(uPaper, vGround).rgb;
          float wet = smoothstep(0.2, 0.34, paper.b - paper.r);
          float waves = step(0.93, sin(vPlace.x * 0.5 + sin(vPlace.y * 0.21) * 3.0) * sin(vPlace.y * 0.9 + vPlace.x * 0.06));
          paper += vec3(0.05) * waves * wet;
          paper *= 1.0 - (1.0 - wet) * speck * 0.05;
          float blur = sin(vPlace.x * 0.06 + sin(vPlace.y * 0.09)) * 5.0 + sin(vPlace.x * 0.17) * 2.5;
          float snow = max(1.0 - smoothstep(-4.0, 4.0, vPlace.y + blur - uSnow.x), smoothstep(-4.0, 4.0, vPlace.y + blur - uSnow.y));
          paper = mix(paper, mix(vec3(0.90, 0.94, 0.98), vec3(0.30, 0.55, 0.70), wet), snow * 0.86);
          float turn = atan(vPlace.y, vPlace.x);
          float rim = length(vPlace) - (13.5 + 1.2 * sin(turn * 5.0) + 0.9 * sin(turn * 11.0 + 1.0) + speck);
          diffuseColor.rgb = mix(diffuseColor.rgb, paper, smoothstep(-0.6, 0.6, rim));`;

/** Carpet tiles laid two ways, a darker runner down every corridor, and the wear and tear of twenty quadrillion shoes. */
const CARPET = `
          vec2 off0 = abs(mod(vPlace, 80.0) - 40.0);
          float lane = min(off0.x, off0.y);
          float speck = fract(sin(dot(floor(vPlace * 3.0), vec2(12.99, 78.23))) * 43758.5);
          vec2 tile = floor(vPlace / 4.0);
          float way = mod(tile.x + tile.y, 2.0);
          float pile = 0.5 + 0.5 * sin((way > 0.5 ? vPlace.x : vPlace.y) * 9.0);
          float soft = 1.0 - smoothstep(0.1, 0.5, fwidth(vPlace.x));
          float dye = fract(sin(dot(tile, vec2(41.3, 289.1))) * 43758.5);
          vec3 rug = mix(vec3(0.23, 0.35, 0.47), vec3(0.27, 0.39, 0.51), way) * (0.95 + dye * 0.09);
          rug *= 1.0 - (pile * 0.10 + speck * 0.07) * soft;
          float runner = 1.0 - smoothstep(${n1(CITY.lane - 1.6)}, ${n1(CITY.lane - 1.4)}, lane);
          rug = mix(rug, vec3(0.62, 0.60, 0.55) * (0.94 + dye * 0.06 - speck * 0.05 * soft), runner);
          float trim0 = step(${n1(CITY.lane - 2.3)}, lane) * step(lane, ${n1(CITY.lane - 1.5)});
          rug = mix(rug, vec3(0.52, 0.03, 0.04), trim0);
          float hall0 = max(abs(vPlace.x), abs(vPlace.y));
          rug = mix(vec3(0.70, 0.66, 0.58) * (0.95 + dye * 0.07), rug, smoothstep(26.8, 27.0, hall0));
          vec2 pad = vPlace - vec2(${n1(CITY.hall.x)}, ${n1(CITY.hall.y)});
          float yard0 = max(abs(pad.x), abs(pad.y));
          vec3 concrete = vec3(0.60, 0.60, 0.58) * (0.94 + speck * 0.08);
          concrete = mix(concrete, vec3(0.98, 0.76, 0.10), step(26.0, yard0) * step(0.5, fract((pad.x + pad.y) / 5.0)));
          rug = mix(concrete, rug, smoothstep(28.6, 28.8, yard0));
          float turn = atan(vPlace.y, vPlace.x);
          float rim = length(vPlace) - (16.0 + 1.0 * sin(turn * 5.0) + 0.8 * sin(turn * 11.0 + 1.0) + speck * 0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, rug, smoothstep(-0.6, 0.6, rim));`;

/** Grey dust over cheese, and four and a half billion years of being hit. The ground past the edge of the map uses it too. */
export const REGOLITH = `
float luck(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float drift(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(luck(i), luck(i + vec2(1.0, 0.0)), f.x), mix(luck(i + vec2(0.0, 1.0)), luck(i + vec2(1.0, 1.0)), f.x), f.y);
}
// Light on one side, shade on the other, and a pale splash round it.
float pit(vec2 p, float cell, float often) {
  vec2 q = p / cell, id = floor(q);
  float a = luck(id + 0.5), b = luck(id + 17.5), c = luck(id + 41.5);
  if (c > often) return 0.0;
  float r = 0.14 + 0.24 * a * b;
  vec2 d = (fract(q) - 0.5 - vec2(a - 0.5, b - 0.5) * (0.96 - 2.5 * r)) / r;
  float l = length(d);
  if (l > 1.9) return 0.0;
  float lean = dot(d / max(l, 0.001), vec2(0.83, -0.55));
  float bowl = smoothstep(0.25, 0.85, l) * (1.0 - smoothstep(0.88, 1.0, l));
  float lip = smoothstep(0.9, 1.0, l) * (1.0 - smoothstep(1.02, 1.34, l));
  return lean * (bowl * 0.30 - lip * 0.22) - 0.07 * (1.0 - smoothstep(0.7, 1.0, l)) + 0.05 * smoothstep(0.95, 1.05, l) * (1.0 - smoothstep(1.05, 1.9, l));
}
vec3 regolith(vec2 p) {
  float wide = drift(p * 0.013) * 0.6 + drift(p * 0.041) * 0.4;
  float fine = drift(p * 0.37);
  vec3 dust = mix(vec3(0.265, 0.258, 0.235), vec3(0.445, 0.418, 0.335), smoothstep(0.25, 0.75, wide));
  // Where the dust is thin the cheese shows.
  dust = mix(dust, vec3(0.56, 0.44, 0.20), 0.55 * smoothstep(0.63, 0.80, drift(p * 0.021 + 40.0) * 0.8 + fine * 0.2));
  float near = 1.0 - smoothstep(0.15, 0.9, fwidth(p.x));
  dust *= 0.95 + fine * 0.10 + (luck(floor(p * 2.5)) - 0.5) * 0.07 * near;
  return dust * (1.0 + pit(p, 58.0, 0.55) + pit(p + 31.0, 23.0, 0.6) + pit(p + 7.0, 8.5, 0.5) + pit(p, 3.4, 0.45) * near);
}`;
/** Dug over near the way in, where it is all cheese. */
const MOONSOIL = `
          float turn = atan(vPlace.y, vPlace.x);
          float rim = length(vPlace) - (13.0 + 1.6 * sin(turn * 5.0) + 1.2 * sin(turn * 11.0 + 1.0) + drift(vPlace * 0.6) * 4.0);
          vec3 cheese0 = mix(vec3(0.78, 0.50, 0.12), vec3(0.92, 0.68, 0.24), drift(vPlace * 0.9)) * (0.9 + luck(floor(vPlace * 3.0)) * 0.16);
          diffuseColor.rgb = mix(cheese0, regolith(vPlace), smoothstep(-2.5, 2.0, rim));`;

/** Space, folded. Stars, a bit of weather, dotted lines where things go round, and creases where Legal put their thumb. */
export const FOLDED = `
float fluke(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float haze(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(fluke(i), fluke(i + vec2(1.0, 0.0)), f.x), mix(fluke(i + vec2(0.0, 1.0)), fluke(i + 1.0), f.x), f.y);
}
float star(vec2 p, float cell, float often, float size) {
  vec2 q = p / cell; vec2 i = floor(q);
  if (fluke(i) > often) return 0.0;
  vec2 at = vec2(fluke(i + 3.7), fluke(i + 9.1)) * 0.7 + 0.15;
  vec2 d = abs(fract(q) - at) * cell;
  float soft = max(fwidth(p.x), 0.06);
  float l = length(d);
  // Printed ones have points.
  float k = 1.0 - smoothstep(size - soft, size + soft, l + 2.2 * sqrt(max(0.0, min(d.x, d.y) * size)) * 0.55);
  return k * min(1.0, size / soft) * (0.45 + 0.55 * fluke(i + 5.0));
}
vec3 folded(vec2 p) {
  vec2 s = mat2(0.8, 0.6, -0.6, 0.8) * p + 70.0 * vec2(haze(p * 0.017 + 3.0), haze(p * 0.017 + 23.0)) + 16.0 * vec2(haze(p * 0.06), haze(p * 0.06 + 9.0));
  float a = haze(s * 0.009) * 0.6 + haze(s * 0.027 + 7.0) * 0.3 + haze(s * 0.09) * 0.1;
  float b = haze(s * 0.011 + 31.0) * 0.65 + haze(s * 0.035 + 11.0) * 0.35;
  vec3 c = mix(vec3(0.026, 0.034, 0.112), vec3(0.052, 0.062, 0.190), a);
  c = mix(c, vec3(0.210, 0.075, 0.290), smoothstep(0.50, 0.82, b) * 0.75);
  c = mix(c, vec3(0.040, 0.190, 0.280), smoothstep(0.56, 0.86, a) * 0.70);
  // Every other panel leans the other way.
  vec2 fold = (p + vec2(53.0, 37.0)) / vec2(106.0, 96.0);
  vec2 side = fract(fold) - 0.5;
  c *= 1.0 + 0.16 * side.x * (mod(floor(fold.x), 2.0) * 2.0 - 1.0) + 0.16 * side.y * (mod(floor(fold.y), 2.0) * 2.0 - 1.0);
  vec2 crease = (0.5 - abs(side)) * vec2(106.0, 96.0);
  float w = max(0.22, fwidth(p.x) * 0.8);
  c += vec3(0.10, 0.11, 0.17) * max(1.0 - smoothstep(0.0, w, crease.x), 1.0 - smoothstep(0.0, w, crease.y));
  c *= 1.0 - 0.22 * max(1.0 - smoothstep(w, w * 5.0, crease.x), 1.0 - smoothstep(w, w * 5.0, crease.y));
  // The way everything goes round, in dots.
  vec2 q = vec2(p.x / 1.3, p.y);
  float r = length(q);
  float lane = floor((r - 38.0) / 24.0 + 0.5);
  float off = abs(r - 38.0 - lane * 24.0);
  float dots = step(0.45, fract(atan(q.y, q.x) / 6.2832 * floor((38.0 + lane * 24.0) * 1.1)));
  c = mix(c, vec3(0.33, 0.40, 0.66), step(0.0, lane) * step(lane, 8.0) * dots * 0.6 * (1.0 - smoothstep(0.7, 2.2, fwidth(r))) * (1.0 - smoothstep(0.28, 0.28 + max(0.2, fwidth(r)), off)));
  c += vec3(0.95, 0.95, 1.0) * star(p, 19.0, 0.5, 0.95) + vec3(1.0, 0.86, 0.6) * star(p + 41.0, 47.0, 0.45, 1.8);
  c += vec3(0.6, 0.7, 1.0) * star(p + 13.0, 6.5, 0.45, 0.32);
  return c;
}`;
/** Round the front door it is ordinary dirt. Somebody brought it from home. */
const STARS = `
          float turn = atan(vPlace.y, vPlace.x);
          float rim = length(vPlace) - (13.0 + 1.6 * sin(turn * 5.0) + 1.2 * sin(turn * 11.0 + 1.0) + haze(vPlace * 0.6) * 4.0);
          vec3 dirt0 = mix(vec3(0.42, 0.23, 0.10), vec3(0.58, 0.35, 0.17), haze(vPlace * 0.9)) * (0.9 + fluke(floor(vPlace * 3.0)) * 0.16);
          diffuseColor.rgb = mix(dirt0, folded(vPlace), smoothstep(-2.5, 2.0, rim));`;

export class Terrain {
  readonly mesh: THREE.Mesh;
  private readonly data: Uint8Array;
  private readonly texture: THREE.DataTexture;
  private readonly glow = { value: 1 };
  private readonly drawn = new Uint8Array(100 * 100);
  /** Weather on the ground: colour, and how much. */
  readonly tint = { value: new THREE.Color('#ffffff') };
  readonly tinted = { value: 0 };
  /** How far winter has come down from the top of the map, and up from the bottom. */
  private readonly snow = { value: new THREE.Vector2(-400, 400) };
  /** The rival entrance: x, z, and 1 if there is one. */
  private readonly den = { value: new THREE.Vector3() };

  constructor(size: number, scentSize: number, region: RegionId = 'yard', private readonly paper?: THREE.Texture) {
    indoors = region !== 'yard';
    const cells = scentSize * scentSize;
    this.data = new Uint8Array(cells * 2);
    this.texture = new THREE.DataTexture(this.data, scentSize, scentSize, THREE.RGFormat, THREE.UnsignedByteType);
    this.texture.magFilter = this.texture.minFilter = THREE.LinearFilter;
    this.texture.needsUpdate = true;

    // Squares are smallest around the nest, where the mound and the entrance need them.
    const seg = 360;
    const spread = (t: number) => { const k = t * 2 - 1; return (k * (0.4 + 0.6 * k * k)) / 2 + 0.5; };
    const geo = new THREE.BufferGeometry();
    const pos: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const dirt = [new THREE.Color('#b98550'), new THREE.Color('#c6935c'), new THREE.Color('#ad7845')];
    const lawn = new THREE.Color('#6f9a3e');
    const plaster = ['#c9ac86', '#d3b892', '#bf9f78'].map((k) => new THREE.Color(k));
    const dug = new THREE.Color('#8a5a33');
    const sand = new THREE.Color('#c9b07c');
    const rock = new THREE.Color('#86725f');
    const c = new THREE.Color();
    for (let j = 0; j <= seg; j++)
      for (let i = 0; i <= seg; i++) {
        const u = spread(i / seg);
        const v = spread(j / seg);
        const x = (u - 0.5) * size;
        const z = (v - 0.5) * size;
        const edge = Math.hypot(x, z) + Math.sin(Math.atan2(z, x) * 7) * 4 + hash(i, j) * 5;
        // Beyond the clearing it is lawn with bald patches.
        const bald = THREE.MathUtils.smoothstep(Math.sin(x * 0.043 + 1) * Math.sin(z * 0.037 + 2) + Math.sin((x - z) * 0.021) * 0.5, 0.45, 0.8);
        const green = THREE.MathUtils.smoothstep(edge, 104, 120) * (1 - bald * 0.85);
        // Past the back door the floor stops.
        pos.push(x, bed(x, z) - (region === 'country' ? THREE.MathUtils.smoothstep(shore(x, z), -2, 14) * 5 : indoors && region !== 'moon' && region !== 'space' && z > REGIONS[region].south + 9 ? 3 : 0), z);
        uv.push(u, v);
        c.copy(dirt[Math.floor(hash(i, j) * 3)]);
        c.lerp(dug, 0.75 * Math.exp(-Math.pow(Math.max(0, Math.hypot(x, z) - 4) / 5, 2)));
        c.lerp(lawn, green);
        if (banks)
          for (const f of banks.list) {
            const away = Math.abs(f.away(x, z));
            // Wet sand by the water, bare rock on the cliff.
            if (f.kind === 'stream') c.lerp(sand, 0.8 * (1 - smoothstep(away, f.half + 1, f.half + 4)));
            else if (z > -165) c.lerp(rock, 0.95 * (1 - smoothstep(away, f.half + 0.2, f.half + 1.4)) * (f.spans.some((s) => s.kind === 'ramp' && Math.abs(z - s.y) < s.half + 1) ? 0.1 : 1));
          }
        if (indoors) c.copy(plaster[Math.floor(hash(i, j) * 3)]);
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
      s.uniforms.uDen = this.den;
      s.uniforms.uPaper = { value: this.paper ?? null };
      s.uniforms.uSnow = this.snow;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGround, vPlace;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = uv;\nvPlace = position.xz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGround, vPlace;\nuniform sampler2D uTrail;\nuniform float uGlow, uTinted;\nuniform vec3 uTint, uDen;\nuniform sampler2D uPaper;\nuniform vec2 uSnow;' + (region === 'moon' ? REGOLITH : region === 'space' ? FOLDED : ''))
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          ${region === 'space' ? STARS : region === 'moon' ? MOONSOIL : region === 'earth' ? GLOBE : region === 'country' ? MAP : region === 'campus' ? CARPET : region === 'city' ? GRID : region === 'street' ? TARMAC : region === 'pantry' ? BOARDS : indoors ? TILES : `// Paving, with gaps.
          vec2 edge = vec2(${CFG.patio.x.toFixed(1)} - abs(vPlace.x), min(vPlace.y - ${(CFG.patio.from - 40).toFixed(1)}, ${CFG.patio.to.toFixed(1)} - vPlace.y));
          if (min(edge.x, edge.y) > 0.0) {
            vec2 slab = vec2(vPlace.x + 14.0 * mod(floor((vPlace.y + 400.0) / 28.0), 2.0), vPlace.y + 400.0) / 28.0;
            vec2 id = floor(slab);
            vec2 gap = min(fract(slab), 1.0 - fract(slab)) * 28.0;
            float tone = fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5);
            vec3 stone = mix(vec3(0.42, 0.40, 0.37), vec3(0.52, 0.48, 0.42), tone);
            diffuseColor.rgb = mix(vec3(0.10, 0.11, 0.05), stone, smoothstep(0.7, 1.1, min(gap.x, gap.y)));
          }`}
          vec2 trail = texture2D(uTrail, vGround).rg;
          diffuseColor.rgb = mix(diffuseColor.rgb, ${region === 'moon' ? 'vec3(0.80, 0.55, 0.17), trail.g * 0.7' : region === 'space' ? 'vec3(0.20, 0.50, 0.80), trail.g * 0.62' : 'vec3(0.74, 0.53, 0.30), trail.g * 0.6'});
          diffuseColor.rgb = mix(diffuseColor.rgb, uTint, uTinted * (1.0 - trail.g * 0.6));
          // The way in: dark at the middle, crumbling at the rim.
          float in0 = length(vPlace) + 0.16 * sin(atan(vPlace.y, vPlace.x) * 5.0 + 1.0);
          vec2 off = vPlace - uDen.xy;
          float in1 = uDen.z > 0.5 ? length(off) + 0.16 * sin(atan(off.y, off.x) * 5.0) : 99.0;
          float dark = 1.0 - smoothstep(1.15, 2.25, min(in0, in1));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.005, 0.002), dark);`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          totalEmissiveRadiance += vec3(1.0, 0.66, 0.02) * trail.r * 0.13 * uGlow * (1.0 - dark);${region === 'space' ? '\ntotalEmissiveRadiance += vec3(0.05, 0.16, 0.30) * trail.g * (1.0 - dark);' : ''}`,
        );
    };
    this.mesh = new THREE.Mesh(geo, misty(mat, `terrain-${region}`));
    this.mesh.receiveShadow = true;
  }

  /** Heaps up more soil. Only the ground near the nests changes. Returns how far out the foot of the mound is. */
  setMound(level: number): number {
    mound.radius = 4 + level * 0.35;
    mound.height = 1.3 + level * 0.4;
    mound.width = 3.5 + level * 0.95;
    this.den.value.set(rival.x, rival.z, rival.height ? 1 : 0);
    const p = this.mesh.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      if (x * x + z * z < 900 || Math.hypot(x - rival.x, z - rival.z) < 22) p.setY(i, bed(x, z));
    }
    p.needsUpdate = true;
    return mound.radius + Math.sqrt(mound.width) * 0.95;
  }

  set showScent(on: boolean) {
    this.glow.value = on ? 1 : 0;
  }

  /** Copies scent and worn paths to the graphics card. Only squares with something on them are looked at. */
  update(world: World): void {
    if (world.earth) this.snow.value.set(...world.earth.snow);
    const { scent, wear, awake, scentSize: n } = world;
    const across = Math.ceil(n / 16);
    let any = false;
    for (let t = 0; t < awake.length; t++) {
      if (!awake[t] && !this.drawn[t]) continue;
      this.drawn[t] = awake[t];
      any = true;
      const x0 = (t % across) * 16;
      const y0 = Math.floor(t / across) * 16;
      for (let y = y0; y < y0 + 16; y++)
        for (let i = y * n + x0, end = i + 16; i < end; i++) {
          this.data[i * 2] = Math.sqrt(scent[i]) * 255;
          this.data[i * 2 + 1] = wear[i] * 255;
        }
    }
    if (any) this.texture.needsUpdate = true;
  }
}
