import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stats, trend, usualHour, usualShape, weeks, notice } from '../src/lib/insights.ts';
import { lampAt, nearest, skyAt } from '../src/light.ts';
import { keyAt } from '../src/gl/keys.ts';
import { toCsv, reportText } from '../src/lib/report.ts';
import { DAY, HOUR } from '../src/lib/date.ts';
import type { Entry, ShapeId } from '../src/types.ts';
const now = new Date(2027, 0, 1, 12).getTime();
const e = (d: number, shape: ShapeId = 4, h = 0): Entry => ({ id: `${d}-${h}`, at: now - d * DAY + h * HOUR, shape, flags: [] });
const daily = (n: number) => Array.from({ length: n }, (_, i) => e(i));

test('空でも壊れない', () => {
  const s = stats([], 28, now);
  assert.deepEqual([s.count, s.days, s.perWeek, s.longestGapDays], [0, 0, 0, 0]);
  assert.equal(usualHour([]), null); assert.equal(usualShape([]), 4); assert.equal(trend(s, s), null);
});
test('毎日なら週7回', () => {
  const s = stats(daily(60), 28, now), p = stats(daily(60), 28, now, 28);
  assert.deepEqual([s.count, s.days, s.perWeek, s.longestGapDays], [28, 28, 7, 1]);
  assert.deepEqual([p.count, p.days, p.perWeek], [28, 28, 7]);
  assert.match(trend(s, p)!.title, /ほぼ同じ/);
});
test('増減を言う', () => {
  const es = [...daily(28), ...Array.from({ length: 14 }, (_, i) => e(28 + i * 2))];
  assert.match(trend(stats(es, 28, now), stats(es, 28, now, 28))!.title, /増えて/);
});
test('間隔は、期間の前の記録と現在までを含む', () => assert.equal(stats([e(35), e(20), e(19)], 28, now).longestGapDays, 19));
test('いつもの時間', () => {
  const u = usualHour(daily(10))!; assert.deepEqual([u.from, u.to], [12, 13]);
  assert.deepEqual((({ from, to }) => [from, to])(usualHour([...daily(4), e(5, 4, -1), e(6, 4, -1), e(7, 4, 1)])!), [11, 13]);
  assert.equal(usualHour(Array.from({ length: 12 }, (_, i) => e(i, 4, (i * 2) % 24 - 12))), null);
});
test('初めの形は最近の中央値', () => assert.equal(usualShape([e(1, 1), e(2, 5), e(3, 5)]), 5));
test('週の幅', () => {
  const w = weeks([e(0, 2), e(1, 5), e(8, 4)], 26, now);
  assert.equal(w.length, 26); assert.deepEqual([w[25]!.count, w[25]!.min, w[25]!.max, w[24]!.count], [2, 2, 5, 1]);
});
test('立体の補間は範囲の外でも有限', () => { for (let s = 0; s <= 8; s += 0.1) { const k = keyAt(s); assert.equal(k.balls.length, 28); assert.ok([...k.balls, k.k, k.flat].every(Number.isFinite) && k.k > 0 && k.flat > 0); } });
test('案内と書き出し', () => {
  assert.ok(notice({ flags: ['blood'] })); assert.equal(notice({ color: 'brown', flags: [] }), null);
  assert.ok(toCsv([{ ...e(0), note: '=A1' }]).includes(`"'=A1"`)); assert.match(reportText(stats([e(1)], 28, now)), /回数: 1回/);
});

test('光は0時をまたいで連続し、近いほうへ回る', () => {
  assert.equal(skyAt(24, false), skyAt(0, false)); assert.deepEqual(lampAt(23.9999).map((v) => +v.toFixed(2)), lampAt(0).map((v) => +v.toFixed(2)));
  for (let h = -24; h <= 48; h += 0.25) assert.match(skyAt(h, h % 2 === 0), /^#[0-9a-f]{6}$/);
  assert.equal(nearest(23, 1), 25); assert.equal(nearest(1, 23), -1); assert.equal(nearest(7, 7), 7);
});
