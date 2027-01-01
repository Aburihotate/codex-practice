import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStats, headline, notice } from '../src/lib/stats.ts';
import { fmtElapsed, monthGrid, dayKey, DAY, HOUR, MIN } from '../src/lib/date.ts';
import { toCsv, reportText } from '../src/lib/report.ts';
import type { Entry, ShapeId } from '../src/types.ts';

const now = new Date(2027, 0, 1, 12, 0).getTime();
const e = (daysAgo: number, shape: ShapeId = 4, x: Partial<Entry> = {}): Entry => ({
  id: `${daysAgo}-${shape}`, at: now - daysAgo * DAY, shape, flags: [], ...x,
});

test('記録なしでも壊れない', () => {
  const s = computeStats([], 28, now);
  assert.equal(s.count, 0);
  assert.equal(s.perWeek, 0);
  assert.equal(s.longestGapDays, 0);
  assert.match(headline(s).title, /あと5回/);
});
test('毎日なら週7回・最長1日', () => {
  const s = computeStats(Array.from({ length: 40 }, (_, i) => e(i)), 28, now);
  assert.equal(s.count, 28);
  assert.equal(s.days, 28);
  assert.equal(s.perWeek, 7);
  assert.equal(s.longestGapDays, 1);
  assert.equal(s.midRatio, 1);
  assert.equal(headline(s).title, 'ほぼ毎日のリズムです');
});
test('記録開始直後は、週換算で水増ししない', () => {
  const s = computeStats([e(0), e(1)], 28, now);
  assert.equal(s.days, 2);
  assert.equal(s.perWeek, 2);
});
test('最長間隔は期間直前の記録と現在までを含む', () => {
  assert.equal(computeStats([e(3), e(5)], 28, now).longestGapDays, 3);
  assert.equal(computeStats([e(35), e(20), e(19)], 28, now).longestGapDays, 19);
});
test('未来の記録は集計しない', () => assert.equal(computeStats([e(-1)], 28, now).count, 0));
test('かため・ゆるめの傾向', () => {
  const mix = (...s: ShapeId[]) => headline(computeStats(s.map((x, i) => e(i, x)), 28, now)).body;
  assert.match(mix(1, 2, 4, 4, 4), /かため/);
  assert.match(mix(6, 7, 4, 4, 4), /ゆるめ/);
  assert.match(mix(1, 2, 6, 7, 4), /両方/);
  assert.match(mix(4, 4, 3, 5, 4), /ふつう/);
});
test('受診の案内', () => {
  assert.ok(notice({ flags: ['blood'] }));
  for (const color of ['red', 'black', 'pale'] as const) assert.ok(notice({ color, flags: [] }));
  assert.equal(notice({ color: 'brown', flags: ['pain'] }), null);
});
test('経過時間の表記', () => {
  assert.equal(fmtElapsed(2 * MIN), 'たった今');
  assert.equal(fmtElapsed(59 * MIN), '59分');
  assert.equal(fmtElapsed(23 * HOUR), '23時間');
  assert.equal(fmtElapsed(DAY), '1日');
  assert.equal(fmtElapsed(DAY + 5 * HOUR), '1日と5時間');
});
test('月の表: 2027年1月は金曜はじまり', () => {
  const g = monthGrid(2027, 0);
  assert.equal(g.length % 7, 0);
  assert.equal(g.findIndex(Boolean), 5);
  assert.equal(g.filter(Boolean).length, 31);
  assert.equal(dayKey(g[5]!), '2027-01-01');
});
test('CSVは引用符と式を無害化する', () => {
  const csv = toCsv([e(0, 4, { note: '=A1 "x"' })]);
  assert.ok(csv.includes(`"'=A1 ""x"""`));
});
test('受診用の文面に回数と内訳が入る', () => {
  const t = reportText(computeStats([e(0), e(1, 2, { flags: ['strain'] })], 28, now));
  assert.match(t, /回数: 2回/);
  assert.match(t, /強くいきんだ: 1回/);
});
