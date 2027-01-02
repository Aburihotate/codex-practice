import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stats, trend, usualHour, usualShape, weeks, notice, nthOfDay, faces, loose } from '../src/lib/insights.ts';
import { lampAt, nearest, nightAt, rayAt, skyAt, sunAt } from '../src/light.ts';
import { keyAt } from '../src/gl/keys.ts';
import { beadOf, tintKeys, tintOf } from '../src/gl/tint.ts';
import { fromCsv, missing, reportHtml, toCsv, reportText } from '../src/lib/report.ts';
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
test('立体の補間は範囲の外でも有限', () => { for (let s = 0; s <= 8; s += 0.1) { const k = keyAt(s); assert.equal(k.balls.length, 28); assert.ok([...k.balls, k.k, k.flat, k.bend].every(Number.isFinite) && k.k > 0 && k.flat > 0); } });
test('案内と書き出し', () => {
  assert.ok(notice({ flags: ['blood'] })); assert.equal(notice({ color: 'brown', flags: [] }), null);
  assert.ok(toCsv([{ ...e(0), note: '=A1' }]).includes(`"'=A1"`)); assert.match(reportText(stats([e(1)], 28, now)), /回数: 1回/);
});

test('光は0時をまたいで連続し、近いほうへ回る', () => {
  assert.equal(skyAt(24, false), skyAt(0, false)); assert.deepEqual(lampAt(23.9999).map((v) => +v.toFixed(2)), lampAt(0).map((v) => +v.toFixed(2)));
  for (let h = -24; h <= 48; h += 0.25) assert.match(skyAt(h, h % 2 === 0), /^#[0-9a-f]{6}$/);
  assert.equal(nearest(23, 1), 25); assert.equal(nearest(1, 23), -1); assert.equal(nearest(7, 7), 7);
});

test('1日に何回目か', () => {
  const l = [e(0, 4, -5), e(0, 6, -1), e(1)];
  assert.deepEqual(nthOfDay(l, l[1]!), { n: 2, of: 2 }); assert.deepEqual(nthOfDay(l, l[0]!), { n: 1, of: 2 }); assert.equal(nthOfDay(l, l[2]!), null);
});
test('カレンダーは形の幅を隠さない', () => {
  assert.deepEqual(faces([e(0, 6, -1), e(0, 2, -5)]).map((x) => x.shape), [2, 6]);
  assert.deepEqual(faces([e(0, 4, -9), e(0, 7, -6), e(0, 2, -4), e(0, 4, -1)]).map((x) => x.shape), [7, 2]);
  assert.equal(faces([e(0)]).length, 1);
});
test('ゆるい便の案内', () => {
  const day = (d: number, n: number, s: ShapeId = 6) => Array.from({ length: n }, (_, i) => e(d, s, -i));
  assert.equal(loose(day(0, 2), now), null); assert.equal(loose(day(0, 8, 5), now), null); assert.equal(loose(day(2, 6), now), null);
  assert.equal(loose(day(0, 3), now)!.care, false); assert.equal(loose(day(0, 5), now)!.care, false);
  assert.match(loose(day(0, 6, 7), now)!.text, /回数が多い/);
  assert.match(loose([...day(0, 3), e(1, 6, -1), e(2, 7, -1)], now)!.text, /2日を超えて/);
  assert.equal(loose([...day(0, 3), e(1, 6, -1)], now)!.care, false);
  assert.ok(loose([e(0, 6, -1), e(0, 6, -13), e(0, 6, -20)], now), '夜をまたいでも数える');
});
test('どの便の色にも、別々のガラスがある', () => {
  const all = tintKeys.map((k) => beadOf(k === 'plain' ? undefined : k).join());
  assert.equal(new Set(all).size, 8); assert.notDeepEqual(tintOf('brown'), tintOf());
});
test('光源は朝は左、夕方は右、昼は上。0時も途切れない', () => {
  assert.ok(sunAt(7).x < -0.9 && sunAt(18).x > 0.9 && sunAt(12).y > 0.99 && sunAt(6).y < 0.01);
  assert.ok(Math.abs(sunAt(23.999).x - sunAt(0).x) < 0.01); assert.equal(nightAt(12), 0); assert.equal(nightAt(23), 1); assert.equal(nightAt(-1), 1);
  for (let h = 0; h < 24; h += 0.5) { const r = rayAt(h); assert.ok(r[1]! > 0.4 && Math.abs(Math.hypot(...r) - 1) < 1e-9); }
});
test('書き出したCSVは、そのまま元に戻せる', () => {
  const at = Math.floor(now / 60000) * 60000, all: Entry[] = [
    { id: 'a', at: at - 3 * DAY, shape: 1, color: 'brown', amount: 3, flags: ['strain', 'blood'], note: '朝食、"パン"と\n牛乳,ヨーグルト' },
    { id: 'b', at: at - 2 * DAY, shape: 7, flags: [], note: '=1+1' }, { id: 'c', at, shape: 4, flags: [] }, { id: 'd', at, shape: 4, flags: ['medicine'] },
  ];
  for (const t of [toCsv(all), '\uFEFF' + toCsv(all), toCsv(all).replace(/\n(?=")/g, '\r\n')]) {
    const r = fromCsv(t)!;
    assert.equal(r.skipped, 0);
    assert.deepEqual(r.entries, all.map(({ id, ...e }) => e));
    assert.equal(missing(all, r.entries).length, 0); // 2回読んでも増えない
    assert.equal(missing(all.slice(0, 3), r.entries).length, 1); // 同じ分の2件目も落とさない
    const back = missing([], r.entries); assert.equal(new Set(back.map((e) => e.id)).size, 4);
  }
});
test('違うファイルや壊れた行は読まない', () => {
  assert.equal(fromCsv('name,age\na,1'), null); assert.equal(fromCsv(''), null);
  const r = fromCsv('日付,時刻,形\n2026-02-30,7:00,4\n2026-02-01,25:00,4\n2026-02-01,7:00,9\n2026/2/1,7:05,4\n')!;
  assert.equal(r.skipped, 3); assert.equal(r.entries.length, 1); assert.equal(new Date(r.entries[0]!.at).getMinutes(), 5);
});
test('紙のまとめに、メモのタグを混ぜない', () => {
  const h = reportHtml(stats([{ ...e(1), note: '<script>x</script>' }, e(0)], 28, now), now);
  assert.ok(!h.includes('<script>') && h.includes('&lt;script&gt;') && !/NaN|undefined/.test(h));
  assert.ok(!/NaN|undefined/.test(reportHtml(stats([], 28, now), now)));
});
