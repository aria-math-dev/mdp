/**
 * Cleans a photo of a report before it is read: evens out shadows, drops the table lines and the
 * desk around the page, and straightens rows that lean or curve. Plain arithmetic, no libraries.
 */
export interface Gray { w: number; h: number; px: Uint8ClampedArray }
interface Blob_ { x0: number; y0: number; x1: number; y1: number; n: number; keep: boolean }

/** Mean of a square window around every pixel. */
function box(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  const pass = (a: Float32Array, b: Float32Array, n: number, m: number, step: number, next: number) => {
    for (let j = 0; j < m; j++) {
      const o = j * next; let s = 0, c = 0;
      for (let i = 0; i < Math.min(r, n); i++) { s += a[o + i * step]; c++; }
      for (let i = 0; i < n; i++) {
        if (i + r < n) { s += a[o + (i + r) * step]; c++; }
        if (i - r > 0) { s -= a[o + (i - r - 1) * step]; c--; }
        b[o + i * step] = s / c;
      }
    }
  };
  pass(src, tmp, w, h, 1, w); pass(tmp, out, h, w, w, 1);
  return out;
}

/** Takes the grain off a photo, then puts back the edges that blur took away. */
export function crisp({ w, h, px }: Gray): Gray {
  const even = Uint8ClampedArray.from(box(Float32Array.from(px), w, h, 1)), around = box(Float32Array.from(even), w, h, 3);
  return { w, h, px: even.map((v, i) => v + 1.2 * (v - around[i])) };
}

/** Divides out the lighting, so paper is white in the sun and in the shade. */
function flatten({ w, h, px }: Gray): Float32Array {
  const soft = box(Float32Array.from(px), w, h, 1), B = 16, bw = Math.ceil(w / B), bh = Math.ceil(h / B);
  const top = new Float32Array(bw * bh);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y / B | 0) * bw + (x / B | 0), v = soft[y * w + x];
    if (v > top[i]) top[i] = v;
  }
  const bg = box(top, bw, bh, 2), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = Math.min(bh - 1.001, Math.max(0, (y + .5) / B - .5)), y0 = fy | 0, ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(bw - 1.001, Math.max(0, (x + .5) / B - .5)), x0 = fx | 0, tx = fx - x0, i = y0 * bw + x0;
      const b = (bg[i] * (1 - tx) + bg[i + 1] * tx) * (1 - ty) + (bg[i + bw] * (1 - tx) + bg[i + bw + 1] * tx) * ty;
      out[y * w + x] = Math.min(1.1, soft[y * w + x] / Math.max(8, b));
    }
  }
  return out;
}

/** Joins touching dark pixels into marks. */
function marks(dark: Uint8Array, w: number, h: number) {
  const id = new Int32Array(w * h), up: number[] = [0];
  const root = (a: number) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    if (!dark[i]) continue;
    let k = 0;
    const near = (j: number) => { const v = id[j]; if (!v) return; const a = root(v); if (!k) k = a; else if (a !== k) { const lo = Math.min(a, k); up[Math.max(a, k)] = lo; k = lo; } };
    if (x) near(i - 1);
    if (y) { near(i - w); if (x) near(i - w - 1); if (x < w - 1) near(i - w + 1); }
    if (!k) { k = up.length; up.push(k); }
    id[i] = k;
  }
  const blobs: Blob_[] = [];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    if (!id[i]) continue;
    const r = id[i] = root(id[i]), b = blobs[r];
    if (!b) blobs[r] = { x0: x, y0: y, x1: x, y1: y, n: 1, keep: false };
    else { b.n++; b.y1 = y; if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; }
  }
  return { id, blobs };
}

const median = (a: number[]) => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 0;

/** Slope of the text at each letter, from the letters that follow it on the same row. */
function slopes(ls: Blob_[], size: number) {
  const by = [...ls].sort((a, b) => a.x0 - b.x0), out: { x: number; y: number; s: number }[] = [];
  by.forEach((a, i) => {
    const ah = a.y1 - a.y0; let best: Blob_ | null = null, gap = 0;
    for (let j = i + 1; j < by.length && by[j].x0 - a.x1 < size * 1.2; j++) {
      const b = by[j], g = b.x0 - a.x1;
      if (g < -2 || Math.abs(b.y1 - b.y0 - ah) > ah * .18 || Math.abs(b.y1 - a.y1) > size * .45) continue;
      if (!best || g < gap) { best = b; gap = g; }
    }
    if (best) out.push({ x: (a.x1 + best.x0) / 2, y: a.y1, s: ((best.y1 + best.y0) - (a.y1 + a.y0)) / ((best.x1 + best.x0) - (a.x1 + a.x0)) });
  });
  return out;
}

/** Least squares, ignoring the letters that disagree with the rest. */
function fit(pts: { x: number; y: number; s: number }[], w: number, h: number): number[] {
  const f = (x: number, y: number) => { const u = x / w - .5, v = y / h - .5; return [1, u, v, u * v, u * u]; };
  let c = [0, 0, 0, 0, 0], use = pts;
  for (let pass = 0; pass < 5; pass++) {
    const A = Array.from({ length: 5 }, (_, i) => Array.from({ length: 6 }, (_, j) => i === j ? 1 : 0));
    for (const p of use) { const g = f(p.x, p.y); for (let i = 0; i < 5; i++) { for (let j = 0; j < 5; j++) A[i][j] += g[i] * g[j]; A[i][5] += g[i] * p.s; } }
    for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) if (k !== i) { const m = A[k][i] / A[i][i]; for (let j = i; j < 6; j++) A[k][j] -= m * A[i][j]; }
    c = A.map((r, i) => r[5] / r[i]);
    const off = (p: { x: number; y: number; s: number }) => Math.abs(p.s - f(p.x, p.y).reduce((t, g, i) => t + g * c[i], 0));
    const lim = Math.max(.01, 2.5 * median(pts.map(off)));
    use = pts.filter(p => off(p) < lim);
  }
  return c;
}

export interface Box { x0: number; y0: number; x1: number; y1: number }
/** `raw` is the straightened photo itself, before any mark was rubbed out. */
export interface Cleaned { img: Gray; raw: Gray; sideways: boolean; letters: number; marks: Box[] }

export function clean(src: Gray, limit = .78, tall = 30): Cleaned {
  const { w, h } = src, flat = flatten(src), dark = new Uint8Array(w * h);
  for (let i = 0; i < dark.length; i++) dark[i] = flat[i] < limit ? 1 : 0;
  const { id, blobs } = marks(dark, w, h), all = Object.values(blobs);
  const dim = (b: Blob_) => [b.x1 - b.x0 + 1, b.y1 - b.y0 + 1];
  const span = Math.max(w, h);
  const like = all.filter(b => { const [a, c] = dim(b), big = Math.max(a, c); return big >= span * .005 && big <= span * .035 && b.n > a * c * .12; });
  const size = median(like.map(b => Math.max(...dim(b)))) || span * .01;
  // Letters keep company: a lone mark is dust or wood grain.
  const cell = size * 3, grid = new Map<string, number>(), at = (b: Blob_, dx = 0, dy = 0) => `${(b.x0 / cell | 0) + dx},${(b.y0 / cell | 0) + dy}`;
  const text = all.filter(b => { const [a, c] = dim(b); return c > size * .55 && c < size * 2.6 && a < size * 22 && a > size * .1 && b.n > a * c * .12; });
  for (const b of text) grid.set(at(b), (grid.get(at(b)) ?? 0) + 1);
  const company = (b: Blob_) => { let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) n += grid.get(at(b, i, j)) ?? 0; return n; };
  for (const b of all) { const [a, c] = dim(b), m = Math.max(a, c); const line = Math.min(a, c) < size * .35 && m > size * 1.6; b.keep = !line && Math.min(a, c) < size * 3 && m < size * 22 && b.n >= size * size * .008 && company(b) >= 3; }
  // A colon before a result reads as a 1, turning ": 142" into 1142, so colons are rubbed out.
  const dots = all.filter(b => { const [p, q] = dim(b); return b.keep && Math.max(p, q) < size * .45 && p < q * 2 && q < p * 2; }).sort((p, q) => p.x0 - q.x0);
  const colon = new Set<Blob_>();
  dots.forEach((p, i) => {
    for (let j = i + 1; j < dots.length && dots[j].x0 - p.x0 < size * .2; j++) {
      const q = dots[j], gap = Math.max(q.y0 - p.y1, p.y0 - q.y1), [pa, pb] = dim(p), [qa, qb] = dim(q);
      if (gap > size * .1 && gap < size * .8 && Math.max(pa, qa) < Math.min(pa, qa) * 1.8 + 1 && Math.max(pb, qb) < Math.min(pb, qb) * 1.8 + 1) { p.keep = q.keep = false; colon.add(p).add(q); }
    }
  });
  const kept = text.filter(b => b.keep);
  // On a page turned on its side the closest neighbour is above or below.
  let across = 0, down = 0;
  const some = kept.length > 900 ? kept.filter((_, i) => i % Math.ceil(kept.length / 900) === 0) : kept;
  for (const a of some) {
    let best = Infinity, dir = 0;
    for (const b of kept) if (b !== a) {
      const dx = Math.max(b.x0 - a.x1, a.x0 - b.x1, 0), dy = Math.max(b.y0 - a.y1, a.y0 - b.y1, 0), d = dx + dy;
      if (d < best) { best = d; dir = dx >= dy ? 1 : 0; }
    }
    if (dir) across++; else down++;
  }
  const sideways = kept.length > 20 && down > across * 1.5;

  const pts = slopes(kept, size), turn = kept.length > 20 && pts.length > 15 && !sideways ? Math.atan(median(pts.map(p => p.s))) : 0;
  const cos = Math.cos(turn), sin = Math.sin(turn), cx = w / 2, cy = h / 2;
  const spin = (x: number, y: number) => [(x - cx) * cos + (y - cy) * sin + cx, -(x - cx) * sin + (y - cy) * cos + cy];
  const turned = pts.map(p => { const [x, y] = spin(p.x, p.y); return { x, y, s: Math.tan(Math.atan(p.s) - turn) }; }).filter(p => Math.abs(p.s) < .2);
  const c = pts.length > 60 && !sideways ? fit(turned, w, h) : [0, 0, 0, 0, 0];
  /** How far the row through (x, y) has drifted from its height at mid-page. */
  const drift = (x: number, y: number) => { const u = x / w - .5, v = y / h - .5; return w * (c[0] * u + c[1] * u * u / 2 + c[2] * u * v + c[3] * u * u * v / 2 + c[4] * u * u * u / 3); };

  // A short result alone in a wide gap, such as 55 or 9.5, looks like dust by the rule above. Dust is rarely the size of a
  // letter and level with a row of them, so once the rows are known, marks that are both come back, with their points.
  const mid = (b: Blob_) => { const [x, y] = spin((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2); return [x, y - drift(x, y)]; };
  if (!sideways) {
    const rows = new Map<number, number[]>(), band = Math.max(1, size);
    for (const b of kept) { const y = mid(b)[1], k = Math.round(y / band); rows.set(k, [...rows.get(k) ?? [], y]); }
    const level = (y: number) => { let n = 0; for (let k = -1; k < 2; k++) for (const q of rows.get(Math.round(y / band) + k) ?? []) if (Math.abs(q - y) < size * .3) n++; return n; };
    const back = text.filter(b => { const [a, c] = dim(b); return !b.keep && a > size * .15 && a < size * 1.4 && c > size * .75 && c < size * 1.5 && level(mid(b)[1]) >= 5; });
    for (const b of back) { b.keep = true; kept.push(b); }
    for (const b of all) if (!b.keep && !colon.has(b)) { const [a, c] = dim(b); // a decimal point beside a digit that came back
      if (Math.max(a, c) < size * .45 && b.n >= size * size * .008 && back.some(q => q.y1 - b.y1 < size * .35 && b.y1 - q.y1 < size * .35 && (Math.abs(b.x0 - q.x1) < size * .6 || Math.abs(q.x0 - b.x1) < size * .6))) b.keep = true; }
  }

  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (const b of kept) for (const [px, py] of [[b.x0, b.y0], [b.x1, b.y1]]) {
    const [x, y] = spin(px, py), yy = y - drift(x, y);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy);
  }
  if (x1 <= x0 || y1 <= y0) return { img: src, raw: src, sideways: false, letters: kept.length, marks: [] };
  const pad = size * 2; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
  // The reader does best with letters about this many dots tall.
  const zoom = Math.min(2.5, Math.max(.6, tall / size)), W = Math.round((x1 - x0) * zoom), H = Math.round((y1 - y0) * zoom);

  // Paint only the kept marks and a thin edge around them.
  const near = new Float32Array(w * h);
  for (let i = 0; i < near.length; i++) if (id[i] && blobs[id[i]].keep) near[i] = 1;
  const halo = box(near, w, h, Math.max(1, Math.round(size * .1))), page = new Float32Array(w * h);
  for (let i = 0; i < page.length; i++) page[i] = halo[i] > 0 && !(id[i] && !blobs[id[i]].keep) ? Math.min(1, Math.max(0, (flat[i] - .3) / .62)) * 255 : 255;
  const out = new Uint8ClampedArray(W * H).fill(255), raw = new Uint8ClampedArray(W * H).fill(255);
  for (let Y = 0, o = 0; Y < H; Y++) for (let X = 0; X < W; X++, o++) {
    const x = x0 + X / zoom, y = y0 + Y / zoom, yy = y + drift(x, y);
    const sx = (x - cx) * cos - (yy - cy) * sin + cx, sy = (x - cx) * sin + (yy - cy) * cos + cy;
    const ix = Math.floor(sx), iy = Math.floor(sy);
    if (ix < 0 || iy < 0 || ix >= w - 1 || iy >= h - 1) continue;
    const tx = sx - ix, ty = sy - iy, i = iy * w + ix;
    out[o] = (page[i] * (1 - tx) + page[i + 1] * tx) * (1 - ty) + (page[i + w] * (1 - tx) + page[i + w + 1] * tx) * ty;
    raw[o] = (src.px[i] * (1 - tx) + src.px[i + 1] * tx) * (1 - ty) + (src.px[i + w] * (1 - tx) + src.px[i + w + 1] * tx) * ty;
  }
  const place = (b: Blob_): Box => {
    const [mx, my] = spin((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2), X = (mx - x0) * zoom, Y = (my - drift(mx, my) - y0) * zoom;
    const a = (b.x1 - b.x0 + 1) * zoom / 2, c = (b.y1 - b.y0 + 1) * zoom / 2;
    return { x0: X - a, y0: Y - c, x1: X + a, y1: Y + c };
  };
  return { img: { w: W, h: H, px: out }, raw: { w: W, h: H, px: raw }, sideways, letters: kept.length, marks: all.filter(b => b.keep).map(place) };
}

/** Quarter turns clockwise. */
export function rotate({ w, h, px }: Gray, turns: number): Gray {
  let g: Gray = { w, h, px };
  for (let t = 0; t < (turns & 3); t++) {
    const { w: a, h: b, px: p } = g, out = new Uint8ClampedArray(a * b);
    for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) out[x * b + (b - 1 - y)] = p[y * a + x];
    g = { w: b, h: a, px: out };
  }
  return g;
}

/** Added to a number whose digits do not match the marks in the picture. */
export const DOUBT = '\u203d';

/**
 * The reader often skips a decimal point it should see, turning 1.6 into 16. The dot is still in
 * the picture, so it is put back when it sits on the line between two digits of a word.
 */
export function restorePoints(word: string, at: Box, marks: Box[]): string {
  if (!/^\W*\d/.test(word) || !marks.length) return word;
  const pad = (at.y1 - at.y0) * .25, mid = (b: Box) => (b.x0 + b.x1) / 2, tall = (b: Box) => b.y1 - b.y0;
  const inside = marks.filter(b => mid(b) > at.x0 - pad && mid(b) < at.x1 + pad && b.y1 > at.y0 - pad && b.y1 < at.y1 + pad).sort((a, b) => mid(a) - mid(b));
  const high = Math.max(0, ...inside.map(tall)), big = inside.filter(b => tall(b) > high * .7), signs = [...word];
  const where = signs.flatMap((ch, i) => /[A-Za-z0-9%/()]/.test(ch) ? [i] : []);
  if (big.length !== where.length) return word + DOUBT;
  for (const d of inside.filter(b => tall(b) < high * .36 && b.x1 - b.x0 < tall(b) * 1.8 && tall(b) < (b.x1 - b.x0) * 1.8).reverse()) {
    const k = big.filter(b => mid(b) < mid(d)).length, l = big[k - 1], r = big[k];
    if (!l || !r || Math.abs(d.y1 - (l.y1 + r.y1) / 2) > high * .16 || r.x0 - l.x1 > high * .9) continue;
    const i = where[k - 1], j = where[k];
    if (/\d/.test(signs[i]) && /\d/.test(signs[j]) && j === i + 1) signs.splice(j, 0, '.');
  }
  return signs.join('');
}
