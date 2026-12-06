/**
 * Minimal QR Code encoder (byte mode, error correction level M, versions 1-10).
 * Written for My4MLife at Work so the launch kit can draw QR codes in the browser
 * with no outside library and no network call.
 *
 * MIT License
 * Copyright (c) 2026 My4MLife LLC
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this
 * software and associated documentation files (the "Software"), to deal in the Software
 * without restriction, including without limitation the rights to use, copy, modify,
 * merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to the following
 * conditions: The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS",
 * WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.
 * Algorithm per ISO/IEC 18004; structure follows the public QR specification tables.
 */

// Level M tables, versions 1..10: [ecCodewordsPerBlock, g1Blocks, g1Data, g2Blocks, g2Data]
const M_TABLE: number[][] = [
  [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0],
  [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44],
];
const ALIGN: number[][] = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

const EXP: number[] = new Array(512);
const LOG: number[] = new Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x; LOG[x] = i;
    x <<= 1; if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();
const gmul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

function rsGenerator(deg: number): number[] {
  let g = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) {
      next[j] ^= g[j];
      next[j + 1] ^= gmul(g[j], EXP[i]);
    }
    g = next;
  }
  return g;
}

function rsRemainder(data: number[], deg: number): number[] {
  const gen = rsGenerator(deg);
  const res = new Array(deg).fill(0);
  for (const b of data) {
    const f = b ^ res.shift()!;
    res.push(0);
    for (let i = 0; i < deg; i++) res[i] ^= gmul(gen[i + 1], f);
  }
  return res;
}

function dataCapacity(v: number): number {
  const t = M_TABLE[v - 1];
  return t[1] * t[2] + t[3] * t[4];
}

function bchBits(value: number, poly: number, bits: number): number {
  const polyLen = poly.toString(2).length;
  let r = value << bits;
  while (r.toString(2).length >= polyLen) r ^= poly << (r.toString(2).length - polyLen);
  return (value << bits) | r;
}

function buildCodewords(text: string, v: number): number[] {
  const bytes = Array.from(new TextEncoder().encode(text));
  const bits: number[] = [];
  const push = (val: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  push(0b0100, 4);
  push(bytes.length, v < 10 ? 8 : 16);
  for (const b of bytes) push(b, 8);
  const cap = dataCapacity(v) * 8;
  for (let i = 0; i < 4 && bits.length < cap; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0xec; data.length < dataCapacity(v); pad ^= 0xec ^ 0x11) data.push(pad);
  // split into blocks
  const [ec, b1, d1, b2, d2] = M_TABLE[v - 1];
  const blocks: number[][] = [];
  let pos = 0;
  for (let i = 0; i < b1 + b2; i++) {
    const len = i < b1 ? d1 : d2;
    blocks.push(data.slice(pos, pos + len)); pos += len;
  }
  const ecs = blocks.map((b) => rsRemainder(b, ec));
  const out: number[] = [];
  const maxD = Math.max(d1, d2);
  for (let i = 0; i < maxD; i++) for (const b of blocks) if (i < b.length) out.push(b[i]);
  for (let i = 0; i < ec; i++) for (const e of ecs) out.push(e[i]);
  return out;
}

type Grid = (boolean | null)[][];

function drawFunctions(v: number): { grid: Grid; reserved: boolean[][] } {
  const n = 17 + 4 * v;
  const grid: Grid = Array.from({ length: n }, () => new Array(n).fill(null));
  const reserved: boolean[][] = Array.from({ length: n }, () => new Array(n).fill(false));
  const set = (r: number, c: number, val: boolean) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    grid[r][c] = val; reserved[r][c] = true;
  };
  const finder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
      const on = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
      set(r0 + dr, c0 + dc, on);
    }
  };
  finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
  for (let i = 8; i < n - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const al = ALIGN[v - 1];
  for (const r of al) for (const c of al) {
    if ((r === 6 && c === 6) || (r === 6 && c === al[al.length - 1]) || (r === al[al.length - 1] && c === 6)) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
  }
  set(n - 8, 8, true); // dark module
  // reserve format areas
  for (let i = 0; i < 9; i++) { if (!reserved[8][i]) set(8, i, false); if (!reserved[i][8]) set(i, 8, false); }
  for (let i = 0; i < 8; i++) { set(8, n - 1 - i, false); set(n - 1 - i, 8, false); }
  set(n - 8, 8, true);
  if (v >= 7) {
    const info = bchBits(v, 0x1f25, 12);
    for (let i = 0; i < 18; i++) {
      const bit = ((info >> i) & 1) === 1;
      const a = Math.floor(i / 3), b = (i % 3) + n - 11;
      set(a, b, bit); set(b, a, bit);
    }
  }
  return { grid, reserved };
}

const MASKS: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function placeData(grid: Grid, reserved: boolean[][], codewords: number[], mask: number): boolean[][] {
  const n = grid.length;
  const out = grid.map((row) => row.map((x) => x === true));
  const bits: boolean[] = [];
  for (const cw of codewords) for (let i = 7; i >= 0; i--) bits.push(((cw >> i) & 1) === 1);
  let k = 0, up = true;
  for (let c = n - 1; c > 0; c -= 2) {
    if (c === 6) c = 5;
    for (let i = 0; i < n; i++) {
      const r = up ? n - 1 - i : i;
      for (let d = 0; d < 2; d++) {
        const cc = c - d;
        if (reserved[r][cc]) continue;
        const bit = k < bits.length ? bits[k] : false; k++;
        out[r][cc] = bit !== MASKS[mask](r, cc);
      }
    }
    up = !up;
  }
  // format bits (level M = 00)
  const fmt = bchBits((0b00 << 3) | mask, 0x537, 10) ^ 0x5412;
  const f = (i: number) => ((fmt >> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) out[i][8] = f(i);
  out[7][8] = f(6); out[8][8] = f(7); out[8][7] = f(8);
  for (let i = 9; i < 15; i++) out[8][14 - i] = f(i);
  for (let i = 0; i < 8; i++) out[8][n - 1 - i] = f(i);
  for (let i = 8; i < 15; i++) out[n - 15 + i][8] = f(i);
  out[n - 8][8] = true;
  return out;
}

function penalty(m: boolean[][]): number {
  const n = m.length;
  let p = 0;
  const line = (get: (i: number) => boolean) => {
    let run = 1;
    for (let i = 1; i < n; i++) {
      if (get(i) === get(i - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
    }
  };
  for (let a = 0; a < n; a++) { line((i) => m[a][i]); line((i) => m[i][a]); }
  for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) {
    if (m[r][c] === m[r][c + 1] && m[r][c] === m[r + 1][c] && m[r][c] === m[r + 1][c + 1]) p += 3;
  }
  const pat = [true, false, true, true, true, false, true, false, false, false, false];
  const rev = [...pat].reverse();
  const matches = (p0: boolean[], get: (i: number) => boolean, s: number) => p0.every((v, i) => get(s + i) === v);
  for (let a = 0; a < n; a++) for (let s = 0; s <= n - 11; s++) {
    for (const q of [pat, rev]) {
      if (matches(q, (i) => m[a][i], s)) p += 40;
      if (matches(q, (i) => m[i][a], s)) p += 40;
    }
  }
  let dark = 0;
  for (const row of m) for (const x of row) if (x) dark++;
  p += Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
  return p;
}

/** Encode text as a QR matrix (true = dark). Throws if the text is too long (about 213 bytes max). */
export function qrMatrix(text: string, forceMask?: number): boolean[][] {
  const len = new TextEncoder().encode(text).length;
  let v = 1;
  while (v <= 10 && len + (v < 10 ? 2 : 3) > dataCapacity(v)) v++;
  if (v > 10) throw new Error('QR text too long');
  const { grid, reserved } = drawFunctions(v);
  const cw = buildCodewords(text, v);
  let best: boolean[][] | null = null, bestP = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    if (forceMask !== undefined && mask !== forceMask) continue;
    const m = placeData(grid, reserved, cw, mask);
    const p = penalty(m);
    if (p < bestP) { bestP = p; best = m; }
  }
  return best!;
}

/** Render a QR matrix as an SVG string (with a 4-module quiet zone). */
export function qrSvg(text: string, opts: { px?: number; dark?: string; light?: string; label?: string } = {}): string {
  const m = qrMatrix(text);
  const n = m.length, q = 4, size = n + q * 2;
  const dark = opts.dark ?? '#0a1628', light = opts.light ?? '#ffffff';
  let d = '';
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (!m[r][c]) { c++; continue; }
      let e = c; while (e < n && m[r][e]) e++;
      d += `M${c + q} ${r + q}h${e - c}v1h-${e - c}z`;
      c = e;
    }
  }
  const dim = opts.px ? ` width="${opts.px}" height="${opts.px}"` : '';
  const label = (opts.label ?? 'QR code to join').replace(/[<>&"]/g, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"${dim} role="img" aria-label="${label}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
}
