import { test } from 'node:test';
import assert from 'node:assert/strict';
import { field, loops, toPath, W, H } from '../src/lib/forms.ts';
import { radius, settle, step, seed, type Bowl } from '../src/lib/physics.ts';
import { computeStats, headline, notice, peakHour } from '../src/lib/stats.ts';
import { toCsv, reportText } from '../src/lib/report.ts';
import { DAY } from '../src/lib/date.ts';
import type { Entry, ShapeId } from '../src/types.ts';

const now = new Date(2027, 0, 1, 12).getTime();
const e = (d: number, shape: ShapeId = 4, x: Partial<Entry> = {}): Entry => ({ id: `${d}`, at: now - d * DAY, shape, flags: [], ...x });
const isl = (s: number) => loops(field(s), 1).length;

test('形: 粒は7つ、かたまりは1つ、小片は5つ、水は1つ', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(isl), [7, 1, 1, 1, 5, 1, 1]);
});
test('形: 途中の値でも輪郭が閉じ、枠に収まる', () => {
  for (let s = 1; s <= 7; s += 0.1) {
    const ls = loops(field(s, 3, { x: 150, y: 100, r: 20 }), 1);
    assert.ok(ls.length > 0);
    for (const l of ls) for (const [x, y] of l) assert.ok(x > 2 && x < W - 2 && y > 2 && y < H - 2, `s=${s} ${x},${y}`);
    assert.ok(!/NaN/.test(toPath(ls)));
  }
});
const bowl: Bowl = { w: 320, h: 150, corner: 56, wall: 6 };
const ok = (bs: ReturnType<typeof settle>) => {
  for (const b of bs) assert.ok(b.x > 0 && b.x < bowl.w && b.y < bowl.h && b.y > -5, `${b.x},${b.y}`);
  for (const p of bs) for (const q of bs) if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > (p.r + q.r) * 0.85);
};
test('うつわ: 1〜90つぶで、あふれず、めり込まない', () => {
  for (const n of [1, 10, 31, 60, 90]) ok(settle(Array.from({ length: n }, (_, i) => ({ id: `k${i}`, size: 1 })), bowl, radius(n, bowl)));
});
test('うつわ: 落としたつぶは止まる', () => {
  const bs = settle(Array.from({ length: 25 }, (_, i) => ({ id: `k${i}`, size: 1 })), bowl, 14);
  bs.push({ id: 'new', x: 160, y: -14, px: 160, py: -18, r: 14, a: 0, wait: 0.2 });
  let m = 1, i = 0;
  for (; i < 600 && (m > 0.05 || i < 60); i++) m = step(bs, bowl);
  assert.ok(i < 600, 'まだ動いている'); ok(bs);
});
test('種: 同じidは同じ値', () => { assert.equal(seed('a'), seed('a')); assert.notEqual(seed('a'), seed('b')); });

const jan = new Date(2027, 0, 1).getTime(), dec = new Date(2026, 11, 1).getTime();
test('集計: 空の月', () => {
  const s = computeStats([], jan, jan + 31 * DAY, now);
  assert.deepEqual([s.count, s.perWeek, s.longestGapDays], [0, 0, 0]);
  assert.match(headline(s), /からっぽ/);
});
test('集計: 毎日の12月', () => {
  const s = computeStats(Array.from({ length: 50 }, (_, i) => e(i)), dec, jan, now);
  assert.equal(s.count, 31); assert.equal(s.days, 31); assert.equal(s.perWeek, 7); assert.equal(s.longestGapDays, 1);
  assert.match(headline(s), /ほぼ毎日。.*ふつう/);
});
test('集計: 今月は現在まで', () => assert.equal(computeStats([e(0), e(3)], jan, jan + 31 * DAY, now).days, 1));
test('時間帯と案内', () => {
  assert.equal(peakHour([e(0), e(1)]), 12); assert.equal(peakHour([]), null);
  assert.ok(notice({ flags: ['blood'] })); assert.equal(notice({ color: 'brown', flags: [] }), null);
});
test('書き出し', () => {
  assert.ok(toCsv([e(0, 4, { note: '=A1' })]).includes(`"'=A1"`));
  assert.match(reportText(computeStats([e(1)], dec, jan, now)), /回数: 1回/);
});
