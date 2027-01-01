import type { Entry, FlagId } from '../types';
import { DAY, startOfDay, addDays } from './date.ts';

export type Stats = {
  count: number;
  /** 集計した日数(記録開始から日が浅いときは、その日数) */
  days: number;
  perWeek: number;
  longestGapDays: number;
  /** 形3〜5の割合 0..1 */
  midRatio: number;
  byShape: number[];
  /** 0-4,4-8,...,20-24時 */
  byHour: number[];
  flags: Partial<Record<FlagId, number>>;
  entries: Entry[];
};

export const MIN_FOR_TREND = 5;

export function computeStats(all: Entry[], periodDays: number, now: number): Stats {
  const from0 = addDays(startOfDay(now), -(periodDays - 1));
  const sorted = all.filter((e) => e.at <= now).sort((a, b) => a.at - b.at);
  const entries = sorted.filter((e) => e.at >= from0);
  const first = sorted[0];
  const from = first && first.at > from0 ? startOfDay(first.at) : from0;
  const days = first ? Math.max(1, Math.round((startOfDay(now) - from) / DAY) + 1) : 0;

  const byShape = Array(7).fill(0) as number[];
  const byHour = Array(6).fill(0) as number[];
  const flags: Stats['flags'] = {};
  for (const e of entries) {
    byShape[e.shape - 1]!++;
    byHour[Math.floor(new Date(e.at).getHours() / 4)]!++;
    for (const f of e.flags) flags[f] = (flags[f] ?? 0) + 1;
  }

  // 期間の直前の記録から現在までを含めて、最も長く空いた間隔を求める
  const before = sorted.filter((e) => e.at < from0).pop();
  const marks = [...(before ? [before.at] : []), ...entries.map((e) => e.at)];
  if (marks.length) marks.push(now);
  let gap = 0;
  for (let i = 1; i < marks.length; i++) gap = Math.max(gap, marks[i]! - marks[i - 1]!);

  const count = entries.length;
  return {
    count,
    days,
    // 1週間に満たないときは週換算せず、実数を使う
    perWeek: days ? count / Math.max(1, days / 7) : 0,
    longestGapDays: gap / DAY,
    midRatio: count ? (byShape[2]! + byShape[3]! + byShape[4]!) / count : 0,
    byShape,
    byHour,
    flags,
    entries,
  };
}

export function headline(s: Stats): { title: string; body: string } {
  if (s.count < MIN_FOR_TREND)
    return {
      title: `あと${MIN_FOR_TREND - s.count}回で、傾向が見えます`,
      body: '記録がたまると、ここにリズムと形の傾向が出ます。',
    };
  const n = Math.round(s.perWeek);
  const title = s.perWeek >= 6 && s.perWeek <= 8 ? 'ほぼ毎日のリズムです' : `週に${n}回くらいです`;
  const hard = (s.byShape[0]! + s.byShape[1]!) / s.count;
  const soft = (s.byShape[5]! + s.byShape[6]!) / s.count;
  let body = '形は、ふつうの範囲が中心です。';
  if (hard > 0.25 && soft > 0.25) body = 'かたい日と、ゆるい日の両方が目立ちます。';
  else if (hard > 0.25) body = 'かための日が、4回に1回より多くあります。';
  else if (soft > 0.25) body = 'ゆるめの日が、4回に1回より多くあります。';
  return { title, body };
}

/** 受診をすすめる案内。診断はしない */
export function notice(e: Pick<Entry, 'color' | 'flags'>): string | null {
  if (e.flags.includes('blood') || e.color === 'red')
    return '赤い色は食べ物のこともありますが、出血のこともあります。心当たりがないときや続くときは、消化器内科に相談してください。量が多い、強い腹痛、ふらつきがあるときは、すぐに受診を。';
  if (e.color === 'black')
    return '黒い色は鉄剤や食べ物のこともありますが、胃や腸からの出血のこともあります。心当たりがないときや続くときは、早めに医療機関へ。ふらつきがあるときは、すぐに受診を。';
  if (e.color === 'pale')
    return '白っぽい便が続くときは、胆汁の流れが関係していることがあります。早めに医療機関へ相談してください。';
  return null;
}
