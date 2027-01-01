import type { Entry, FlagId } from '../types';
import { DAY, startOfDay } from './date.ts';

export type Stats = {
  count: number;
  days: number;
  perWeek: number;
  longestGapDays: number;
  midRatio: number;
  byShape: number[];
  flags: Partial<Record<FlagId, number>>;
  entries: Entry[];
};
export const MIN_FOR_TREND = 5;

/** from以上、to未満の集計。toが未来なら現在まで */
export function computeStats(all: Entry[], from: number, to: number, now: number): Stats {
  const end = Math.min(to, now);
  const sorted = all.filter((e) => e.at <= now).sort((a, b) => a.at - b.at);
  const entries = sorted.filter((e) => e.at >= from && e.at < to);
  const first = sorted[0];
  const begin = first && first.at > from ? startOfDay(first.at) : from;
  const days = first && end > begin ? Math.max(1, Math.ceil((end - begin) / DAY - 0.05)) : 0;
  const byShape = Array(7).fill(0) as number[];
  const flags: Stats['flags'] = {};
  for (const e of entries) {
    byShape[e.shape - 1]!++;
    for (const f of e.flags) flags[f] = (flags[f] ?? 0) + 1;
  }
  const before = sorted.filter((e) => e.at < from).pop();
  const marks = [...(before ? [before.at] : []), ...entries.map((e) => e.at)];
  if (marks.length) marks.push(end);
  let gap = 0;
  for (let i = 1; i < marks.length; i++) gap = Math.max(gap, marks[i]! - marks[i - 1]!);
  const count = entries.length;
  return {
    count, days, byShape, flags, entries,
    perWeek: days ? count / Math.max(1, days / 7) : 0,
    longestGapDays: gap / DAY,
    midRatio: count ? (byShape[2]! + byShape[3]! + byShape[4]!) / count : 0,
  };
}

export function headline(s: Stats): string {
  if (!s.count) return 'まだ、からっぽです';
  if (s.count < MIN_FOR_TREND) return `あと${MIN_FOR_TREND - s.count}つぶで、傾向が見えます`;
  const hard = (s.byShape[0]! + s.byShape[1]!) / s.count;
  const soft = (s.byShape[5]! + s.byShape[6]!) / s.count;
  const form = hard > 0.25 && soft > 0.25 ? 'かたさは大きくゆれました'
    : hard > 0.25 ? 'かための日が多めでした'
    : soft > 0.25 ? 'ゆるめの日が多めでした' : 'かたさは、ふつうが中心でした';
  const pace = s.perWeek >= 6 && s.perWeek <= 8 ? 'ほぼ毎日' : `週に${Math.round(s.perWeek)}回くらい`;
  return `${pace}。${form}`;
}

/** いちばん多い時間帯(1時間ごと)。同数は早いほう */
export function peakHour(es: Entry[]): number | null {
  if (!es.length) return null;
  const h = Array(24).fill(0) as number[];
  for (const e of es) h[new Date(e.at).getHours()]!++;
  return h.indexOf(Math.max(...h));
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
