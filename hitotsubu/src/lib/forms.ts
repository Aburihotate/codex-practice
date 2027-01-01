/**
 * 「つぶ」の形。7個の玉が溶け合う面(メタボール)で、かたさ1〜7を連続した形として作る。
 * 画像の切り替えではないので、どの途中の値でも自然な形になる。
 */
export const W = 300;
export const H = 210;
const CELL = 6;
const NX = W / CELL + 1;
const NY = H / CELL + 1;

type Ball = readonly [x: number, y: number, r: number];
const KEYS: Ball[][] = [
  // 1 ばらばらの粒
  [[150, 108, 19], [98, 132, 18], [203, 130, 18], [151, 156, 17], [103, 82, 17], [156, 58, 18], [205, 80, 17]],
  // 2 かたまった粒
  [[150, 106, 21], [110, 122, 21], [192, 120, 21], [152, 139, 21], [116, 86, 21], [155, 70, 21], [188, 86, 20]],
  // 3 表面に凹凸のある、ひとつ
  [[150, 104, 24], [113, 110, 24], [189, 112, 24], [148, 126, 24], [122, 90, 24], [156, 83, 24], [184, 92, 23]],
  // 4 なめらかな、ひとつ
  [[150, 106, 36], [126, 107, 35], [174, 107, 35], [150, 113, 35], [137, 101, 35], [150, 99, 35], [163, 101, 35]],
  // 5 やわらかい小片
  [[92, 132, 24], [156, 143, 23], [218, 126, 24], [121, 74, 24], [186, 70, 24], [96, 130, 9], [214, 124, 9]],
  // 6 くずれた泥状
  [[72, 132, 24], [106, 122, 26], [134, 138, 26], [150, 104, 26], [186, 124, 28], [212, 138, 21], [238, 134, 19]],
  // 7 水
  [[58, 142, 27], [92, 136, 33], [128, 144, 34], [150, 136, 34], [182, 144, 34], [214, 137, 33], [244, 142, 25]],
];
/** 縦のつぶれ。7に近いほど、水のように平たく広がる */
const FLAT = [1, 1, 1, 0.94, 0.9, 0.74, 0.42];

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const split = (s: number) => {
  const v = clamp(s, 1, 7) - 1;
  const i = Math.min(5, Math.floor(v));
  const t = v - i;
  return [i, t * t * (3 - 2 * t)] as const;
};

export type Touch = { x: number; y: number; r: number };

/** s: かたさ(連続値)、wob: 揺れ、touch: 指の位置のふくらみ */
export function field(s: number, wob = 0, touch?: Touch | null): Float32Array {
  const [i, t] = split(s);
  const flat = lerp(FLAT[i]!, FLAT[i + 1]!, t);
  const balls = KEYS[i]!.map((a, k) => {
    const b = KEYS[i + 1]![k]!;
    return [
      lerp(a[0], b[0], t) + Math.sin(k * 1.7) * wob,
      lerp(a[1], b[1], t) + Math.cos(k * 2.3 + 1) * wob,
      lerp(a[2], b[2], t),
      flat,
    ];
  });
  if (touch && touch.r > 1) balls.push([touch.x, touch.y, touch.r, 1]);
  const out = new Float32Array(NX * NY);
  // 外周は0のままにして、輪郭が必ず閉じるようにする
  for (let y = 1; y < NY - 1; y++)
    for (let x = 1; x < NX - 1; x++) {
      let f = 0;
      for (const b of balls) {
        const dx = x * CELL - b[0]!;
        const dy = (y * CELL - b[1]!) / b[3]!;
        const q = (b[2]! * b[2]!) / (dx * dx + dy * dy + 1);
        f += q * q;
      }
      out[y * NX + x] = f;
    }
  return out;
}

const SEG: number[][] = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []];

/** しきい値thの等高線。閉じた輪の配列 */
export function loops(f: Float32Array, th: number): [number, number][][] {
  const next = new Map<number, number>();
  const pt = new Map<number, [number, number]>();
  const edge = (x: number, y: number, e: number) => {
    // 0上 1右 2下 3左。隣のマスと同じ辺は、同じ番号になる
    const hx = e === 1 ? x + 1 : x;
    const hy = e === 2 ? y + 1 : y;
    const vert = e === 1 || e === 3;
    const id = (hy * NX + hx) * 2 + (vert ? 1 : 0);
    if (!pt.has(id)) {
      const a = f[hy * NX + hx]!;
      const b = vert ? f[(hy + 1) * NX + hx]! : f[hy * NX + hx + 1]!;
      const k = clamp((th - a) / (b - a || 1), 0, 1);
      pt.set(id, vert ? [hx * CELL, (hy + k) * CELL] : [(hx + k) * CELL, hy * CELL]);
    }
    return id;
  };
  for (let y = 0; y < NY - 1; y++)
    for (let x = 0; x < NX - 1; x++) {
      const i = y * NX + x;
      const c = (f[i]! > th ? 1 : 0) | (f[i + 1]! > th ? 2 : 0) | (f[i + NX + 1]! > th ? 4 : 0) | (f[i + NX]! > th ? 8 : 0);
      const g = SEG[c]!;
      for (let k = 0; k < g.length; k += 2) next.set(edge(x, y, g[k]!), edge(x, y, g[k + 1]!));
    }
  const out: [number, number][][] = [];
  while (next.size) {
    const start = next.keys().next().value!;
    const loop: [number, number][] = [];
    let cur: number | undefined = start;
    while (cur !== undefined && next.has(cur)) {
      loop.push(pt.get(cur)!);
      const n: number = next.get(cur)!;
      next.delete(cur);
      cur = n;
    }
    if (loop.length > 2) out.push(loop);
  }
  return out;
}

export type Piece = { d: string; x: number; y: number; w: number; h: number };
/** 離れた塊ごとに分ける。塊ごとに光を当てるため、囲みの大きさも返す */
export function pieces(ls: [number, number][][]): Piece[] {
  const area = (l: [number, number][]) => l.reduce((a, p, i) => { const q = l[(i + 1) % l.length]!; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
  const sorted = ls.map((l) => ({ l, a: area(l) })).sort((p, q) => Math.abs(q.a) - Math.abs(p.a));
  const sign = Math.sign(sorted[0]?.a ?? 1);
  const holes = sorted.filter((o) => Math.sign(o.a) !== sign).map((o) => o.l);
  return sorted.filter((o) => Math.sign(o.a) === sign).map(({ l }, i) => {
    const xs = l.map((p) => p[0]), ys = l.map((p) => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    return { d: toPath(i === 0 ? [l, ...holes] : [l]), x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  });
}

/** 角を2次曲線でならしたパス */
export function toPath(ls: [number, number][][]): string {
  let d = '';
  for (const l of ls) {
    const n = l.length;
    const mid = (i: number) => {
      const a = l[i % n]!, b = l[(i + 1) % n]!;
      return `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
    };
    d += `M${mid(0)}`;
    for (let i = 1; i <= n; i++) {
      const p = l[i % n]!;
      d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(i)}`;
    }
    d += 'Z';
  }
  return d;
}

// かたい=熟した果実の紫、ふつう=珊瑚、やわらかい=水の青緑
const TINT: [number, number, number][] = [[84, 66, 110], [128, 84, 128], [205, 106, 104], [236, 128, 100], [238, 156, 122], [112, 172, 176], [72, 146, 170]];
export function tint(s: number, k = 0): string {
  const v = clamp(s, 1, 7) - 1;
  const i = Math.min(5, Math.floor(v));
  const c = TINT[i]!.map((a, j) => {
    const m = lerp(a, TINT[i + 1]![j]!, v - i);
    return Math.round(k < 0 ? m * (1 + k) : m + (255 - m) * k);
  });
  return `rgb(${c.join(',')})`;
}
