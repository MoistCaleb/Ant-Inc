/** Small text encodings for saves. */
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VALUE = new Map([...LETTERS].map((c, i) => [c, i]));

export function packBits(bits: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bits.length; i += 6) {
    let v = 0;
    for (let k = 0; k < 6; k++) v |= (bits[i + k] ? 1 : 0) << k;
    s += LETTERS[v];
  }
  return s;
}
export function unpackBits(s: string, set: (k: number) => void): void {
  for (let i = 0; i < s.length; i++) {
    const v = LETTERS.indexOf(s[i]);
    for (let k = 0; k < 6; k++) if (v >= 0 && (v >> k) & 1) set(i * 6 + k);
  }
}

/**
 * A grid of values from 0 to 1, in square tiles. Empty tiles are left out.
 * Each tile is '.', three letters for its number, then one letter per cell, with '*' + count + letter for repeats.
 */
export function packGrid(grid: Float32Array, size: number, tile: number, used: Uint8Array): string {
  const across = Math.ceil(size / tile);
  const parts: string[] = [];
  for (let t = 0; t < used.length; t++) {
    if (!used[t]) continue;
    const x0 = (t % across) * tile;
    const y0 = Math.floor(t / across) * tile;
    let s = '';
    let any = false;
    let last = -1;
    let run = 0;
    const flush = () => {
      if (run > 3) s += `*${LETTERS[run]}${LETTERS[last]}`;
      else s += LETTERS[last].repeat(run);
    };
    for (let y = y0; y < y0 + tile; y++)
      for (let c = y * size + x0, end = c + tile; c < end; c++) {
        const v = Math.round(Math.min(1, grid[c]) * 63);
        if (v) any = true;
        if (v === last && run < 63) run++;
        else {
          if (run) flush();
          last = v;
          run = 1;
        }
      }
    flush();
    if (any) parts.push(`.${LETTERS[t >> 12]}${LETTERS[(t >> 6) & 63]}${LETTERS[t & 63]}${s}`);
  }
  return parts.join('');
}
export function unpackGrid(text: string, grid: Float32Array, size: number, tile: number, used: Uint8Array): void {
  const across = Math.ceil(size / tile);
  for (const part of text.split('.')) {
    if (part.length < 4) continue;
    const at = (i: number) => VALUE.get(part[i]) ?? 0;
    const t = (at(0) << 12) | (at(1) << 6) | at(2);
    if (t >= used.length) continue;
    const start = Math.floor(t / across) * tile * size + (t % across) * tile;
    let n = 0;
    const put = (v: number) => {
      if (n < tile * tile) grid[start + Math.floor(n / tile) * size + (n % tile)] = v / 63;
      n++;
    };
    for (let i = 3; i < part.length; i++) {
      if (part[i] !== '*') put(at(i));
      else {
        for (let k = at(i + 1); k > 0; k--) put(at(i + 2));
        i += 2;
      }
    }
    used[t] = 2;
  }
}

export function packBytes(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
export function unpackBytes(text: string): Uint8Array {
  try {
    return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  } catch {
    return new Uint8Array();
  }
}
