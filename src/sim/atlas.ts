/** The shape of the world, redrawn with head office in the middle. Every country does this. Ours is just honest about it. */

export type Point = readonly [number, number];
/** Coastlines, one closed loop each. Numbers past the edge of the map run off the paper. */
export const COASTS: readonly (readonly Point[])[] = [
  // North Antmerica, with the long tail south.
  [[-120, -92], [-92, -112], [-40, -116], [0, -124], [38, -112], [58, -82], [82, -58], [70, -34], [56, -14], [44, 12], [40, 34], [48, 54], [36, 54], [28, 38], [8, 42], [0, 54], [10, 72], [26, 80], [38, 96], [24, 94], [-4, 80], [-28, 58], [-44, 34], [-54, 4], [-60, -30], [-80, -58], [-108, -70]],
  // The Carib-Bean.
  [[52, 62], [66, 50], [82, 56], [86, 70], [72, 80], [56, 76]],
  // Greenlant.
  [[88, -122], [116, -132], [140, -120], [136, -92], [114, -78], [96, -90]],
  // South Antmerica.
  [[34, 92], [58, 86], [84, 98], [114, 122], [108, 146], [88, 166], [76, 190], [62, 208], [48, 208], [42, 188], [36, 158], [26, 130], [24, 108]],
  // The United Antdom.
  [[146, -66], [150, -94], [166, -102], [180, -88], [184, -66], [168, -58]],
  // Europe, a good deal larger than life.
  [[154, -14], [154, -40], [184, -46], [188, -62], [204, -72], [212, -90], [208, -108], [226, -126], [246, -118], [254, -100], [330, -112], [330, -34], [284, -28], [262, -36], [252, -22], [238, -14], [226, -12], [208, -26], [194, -28], [180, -12]],
  // Africa.
  [[166, 10], [196, 0], [226, 4], [264, 6], [276, 28], [294, 48], [282, 72], [270, 100], [262, 132], [244, 146], [226, 140], [216, 112], [208, 84], [202, 66], [174, 62], [158, 38]],
  // Madagascant.
  [[284, 104], [300, 92], [312, 102], [308, 130], [292, 136], [282, 122]],
  // Arabiant, and Asia off the right-hand side.
  [[270, -20], [330, -40], [330, 18], [300, 26], [286, 16]],
  // Asia, back again on the left.
  [[-330, -112], [-250, -122], [-180, -120], [-132, -106], [-140, -84], [-168, -70], [-180, -48], [-190, -24], [-196, -2], [-210, 14], [-204, 36], [-222, 42], [-234, 20], [-246, 16], [-258, 38], [-272, 38], [-286, 12], [-330, 4]],
  // Japant.
  [[-166, -46], [-148, -62], [-134, -50], [-132, -30], [-148, -18], [-164, -26]],
  // Sumantra and friends.
  [[-232, 60], [-206, 50], [-176, 58], [-164, 74], [-192, 86], [-224, 80]],
  // Antstralia.
  [[-232, 122], [-206, 104], [-182, 108], [-164, 98], [-146, 118], [-140, 144], [-162, 162], [-188, 154], [-212, 162], [-232, 146]],
  // New Zealant.
  [[-120, 154], [-104, 144], [-90, 156], [-90, 176], [-108, 188], [-122, 174]],
  // Ant-arctica.
  [[-330, 246], [-270, 238], [-190, 246], [-120, 236], [-40, 246], [20, 238], [70, 244], [140, 238], [220, 246], [330, 240], [330, 330], [-330, 330]],
];

const inside = (loop: readonly Point[], x: number, y: number): boolean => {
  let hit = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [ax, ay] = loop[i];
    const [bx, by] = loop[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};
const CELL = 2;
const N = 320;
let grid: Uint8Array | undefined;
/** Dry land, or not. */
export function land(x: number, y: number): boolean {
  if (!grid) {
    grid = new Uint8Array(N * N);
    for (let k = 0; k < grid.length; k++) {
      const [px, py] = [((k % N) + 0.5) * CELL - N, (Math.floor(k / N) + 0.5) * CELL - N];
      grid[k] = COASTS.some((c) => inside(c, px, py)) ? 1 : 0;
    }
  }
  const [i, j] = [Math.floor((x + N) / CELL), Math.floor((y + N) / CELL)];
  return i >= 0 && j >= 0 && i < N && j < N && grid[j * N + i] === 1;
}

/** Turning points of the shipping lanes, and which join up. Every leg is open water. */
export const BUOYS: readonly Point[] = [
  [104, -30], [122, 24], [140, 108], [150, 180], [270, 180], [56, 222], [0, 196], [-10, 140], [-90, 60], [-98, -20], [-60, 206], [-170, 200], [-290, 200], [-290, 90], [-130, 30], [130, -48],
];
export const LANES: readonly (readonly [number, number])[] = [[0, 1], [0, 15], [1, 2], [2, 3], [3, 4], [3, 5], [5, 6], [6, 7], [7, 8], [8, 9], [6, 10], [7, 10], [10, 11], [11, 12], [12, 13], [8, 14], [9, 14]];
/** Where the last ship afloat goes up and down. */
export const BERTHS: readonly Point[] = [[-150, 226], [-60, 226], [20, 224], [110, 226], [190, 228]];
