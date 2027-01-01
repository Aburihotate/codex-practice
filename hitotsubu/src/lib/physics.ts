/** うつわの中のつぶ。丸同士の押し合いだけの、小さな物理 */
export type Body = { id: string; x: number; y: number; px: number; py: number; r: number; a: number; wait: number };
export type Bowl = { w: number; h: number; corner: number; wall: number };

const DT = 1 / 120;
const G = 1500;

export function step(bodies: Body[], b: Bowl): number {
  const live = bodies.filter((o) => (o.wait > 0 ? ((o.wait -= DT), false) : true));
  const from = live.map((o) => o.x);
  for (const o of live) {
    const vx = (o.x - o.px) * 0.992, vy = (o.y - o.py) * 0.995;
    o.px = o.x; o.py = o.y;
    o.x += vx; o.y += vy + G * DT * DT;
  }
  for (let k = 0; k < 6; k++) {
    for (let i = 0; i < live.length; i++)
      for (let j = i + 1; j < live.length; j++) {
        const p = live[i]!, q = live[j]!;
        const dx = q.x - p.x, dy = q.y - p.y, min = p.r + q.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2) || 0.01;
        const m = ((min - d) / d) * 0.5;
        p.x -= dx * m; p.y -= dy * m; q.x += dx * m; q.y += dy * m;
      }
    for (const o of live) contain(o, b);
  }
  let move = 0;
  live.forEach((o, i) => {
    // 触れ合ったあとの跳ね返りを抑えて、石らしい重さにする
    const vx = o.x - o.px, vy = o.y - o.py;
    const sp = Math.hypot(vx, vy);
    if (sp < 0.05) { o.px = o.x; o.py = o.y; }
    o.a += ((o.x - from[i]!) / o.r) * 57.3;
    move = Math.max(move, sp);
  });
  return live.length < bodies.length ? 1 : move;
}
function contain(o: Body, b: Bowl) {
  const l = b.wall + o.r, r = b.w - b.wall - o.r, f = b.h - b.wall - o.r;
  const hit = (nx: number, ny: number) => {
    const vx = o.x - o.px, vy = o.y - o.py;
    o.x = nx; o.y = ny; o.px = nx - vx * 0.35; o.py = ny - vy * 0.35;
  };
  if (o.x < l) hit(l, o.y);
  if (o.x > r) hit(r, o.y);
  if (o.y > f) hit(o.x, f);
  const c = b.corner, cy = b.h - c;
  const cx = o.x < c ? c : o.x > b.w - c ? b.w - c : null;
  if (cx !== null && o.y > cy) {
    const dx = o.x - cx, dy = o.y - cy, d = Math.hypot(dx, dy), max = c - b.wall - o.r;
    if (d > max && d > 0) hit(cx + (dx / d) * max, cy + (dy / d) * max);
  }
}

/** idから決まる0..1。同じつぶは、いつも同じ顔になる */
export const seed = (id: string, k = 0) => {
  let h = 2166136261 ^ k;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h ^= h >>> 13; h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** 数が増えても、うつわからあふれない大きさ */
export const radius = (n: number, b: Bowl, max = 15) => Math.min(max, Math.sqrt((b.w * b.h * 0.5) / Math.max(1, n) / Math.PI));

export function settle(items: { id: string; size: number }[], b: Bowl, r: number, steps = 260): Body[] {
  const per = Math.max(1, Math.floor((b.w - b.corner) / (r * 2.3)));
  const bodies = items.map<Body>(({ id, size }, i) => {
    const x = b.corner / 2 + r + (i % per) * r * 2.3 + seed(id) * r * 0.6;
    const y = b.h - b.corner / 2 - r - Math.floor(i / per) * r * 2.2;
    return { id, x, y, px: x, py: y, r: r * size, a: seed(id, 7) * 360, wait: 0 };
  });
  for (let i = 0; i < steps; i++) if (step(bodies, b) < 0.02 && i > 30) break;
  for (const o of bodies) { o.px = o.x; o.py = o.y; }
  return bodies;
}
