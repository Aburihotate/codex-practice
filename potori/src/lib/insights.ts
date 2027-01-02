import type { Entry, FlagId } from '../types';
import { DAY, addDays, startOfDay } from './date.ts';

export const byTime = (es: Entry[]) => [...es].sort((a, b) => a.at - b.at);
export const between = (es: Entry[], from: number, to: number) => es.filter((e) => e.at >= from && e.at < to);

export type Stats = {
  count: number; days: number; perWeek: number; longestGapDays: number; midRatio: number;
  byShape: number[]; flags: Partial<Record<FlagId, number>>; entries: Entry[];
};
/** 今日を含む直近days日の集計。shift日だけ前にずらせる */
export function stats(all: Entry[], days: number, now: number, shift = 0): Stats {
  const from0 = addDays(startOfDay(now), 1 - days - shift);
  const end = shift ? addDays(startOfDay(now), 1 - shift) : now;
  const sorted = byTime(all.filter((e) => e.at <= end));
  const entries = sorted.filter((e) => e.at >= from0);
  const first = sorted[0];
  const from = first ? Math.max(from0, startOfDay(first.at)) : from0;
  const span = first ? Math.max(1, Math.round((startOfDay(end - 1) - from) / DAY) + 1) : 0;
  const byShape = Array(7).fill(0) as number[];
  const flags: Stats['flags'] = {};
  for (const e of entries) { byShape[e.shape - 1]!++; for (const f of e.flags) flags[f] = (flags[f] ?? 0) + 1; }
  const before = sorted.filter((e) => e.at < from0).pop();
  const marks = [...(before ? [before] : []), ...entries].map((e) => e.at);
  if (marks.length) marks.push(end);
  let gap = 0;
  for (let i = 1; i < marks.length; i++) gap = Math.max(gap, marks[i]! - marks[i - 1]!);
  const count = entries.length;
  return {
    count, days: span, byShape, flags, entries, longestGapDays: gap / DAY,
    perWeek: span ? count / Math.max(1, span / 7) : 0,
    midRatio: count ? (byShape[2]! + byShape[3]! + byShape[4]!) / count : 0,
  };
}

/** いつもの時間。記録の6割が入る最も狭い幅(1〜3時間)。なければ、3時間に4割以上のときだけ言う */
export function usualHour(es: Entry[]): { from: number; to: number; count: number } | null {
  const hours = Array(24).fill(0) as number[];
  for (const e of es) hours[new Date(e.at).getHours()]!++;
  if (es.length < 5) return null;
  for (const [w, need] of [[1, 0.6], [2, 0.6], [3, 0.4]] as const) {
    let best = 0, from = 0;
    for (let h = 0; h < 24; h++) {
      let n = 0;
      for (let k = 0; k < w; k++) n += hours[(h + k) % 24]!;
      if (n > best) { best = n; from = h; }
    }
    if (best / es.length >= need) return { from, to: ((from + w - 1) % 24) + 1, count: best };
  }
  return null;
}

/** 記録を開いたときの初めの形。最近10回の中央値 */
export const usualShape = (es: Entry[]) => {
  const s = byTime(es).slice(-10).map((e) => e.shape).sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] ?? 4;
};

/** 6か月表示用。1週間ごとの回数と、かたさの幅 */
export function weeks(es: Entry[], n: number, now: number) {
  const end = addDays(startOfDay(now), 1);
  return Array.from({ length: n }, (_, i) => {
    const from = addDays(end, -7 * (n - i)), to = addDays(from, 7);
    const l = between(es, from, to), s = l.map((e) => e.shape);
    return { from, to, count: l.length, min: s.length ? Math.min(...s) : 0, max: s.length ? Math.max(...s) : 0 };
  });
}

/** 前の4週間との比べ方。どちらも十分に記録があるときだけ */
export function trend(now: Stats, prev: Stats): { title: string } | null {
  if (now.count < 5 || prev.count < 5 || prev.days < 21) return null;
  const d = now.perWeek - prev.perWeek;
  return { title: Math.abs(d) < 0.75 ? '前の4週間とほぼ同じです。' : d > 0 ? '前の4週間より増えています。' : '前の4週間より減っています。' };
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

/** その日の何回目か。1日に1回だけなら、言うことはない */
export function nthOfDay(es: Entry[], e: Entry): { n: number; of: number } | null {
  const day = byTime(es).filter((x) => startOfDay(x.at) === startOfDay(e.at)), i = day.findIndex((x) => x.id === e.id);
  return day.length > 1 && i >= 0 ? { n: i + 1, of: day.length } : null;
}

/** カレンダーの1日を表す立体。2回以上なら、いちばんかたい形とやわらかい形を時刻の順に出し、体調の幅を隠さない */
export function faces(day: Entry[]): Entry[] {
  if (day.length < 3) return byTime(day);
  const s = byTime(day).sort((a, b) => a.shape - b.shape);
  return byTime([s[0]!, s[s.length - 1]!]);
}

/**
 * ゆるい便(形6・7)が重なったときの案内。診断はしない。
 * 1日3回以上はWHOの下痢の目安。1日6回以上、または2日を超えて続くときに相談をすすめるのはNIDDK(米国)の成人の目安。
 * 夜をまたいでも数えられるよう、日付ではなく直近24時間で見る。
 */
export function loose(es: Entry[], now: number): { care: boolean; title: string; text: string } | null {
  const inDay = (d: number) => es.filter((e) => e.shape >= 6 && e.at <= now - d * DAY && e.at > now - (d + 1) * DAY).length;
  const n = inDay(0), lasting = inDay(1) > 0 && inDay(2) > 0;
  if (n < 3) return null;
  const title = `この24時間で、ゆるい便が${n}回ありました。`;
  if (n >= 6 || lasting)
    return { care: true, title, text: `${n >= 6 ? '回数が多いため' : '2日を超えて続いているため'}、早めに医療機関へ相談してください。経口補水液などで、こまめに水分を。水分がとれない、尿がほとんど出ない、ぼんやりするときは、すぐに受診を。` };
  return { care: false, title, text: '経口補水液などで、こまめに水分をとってください。2日を超えて続くとき、高い熱や強い腹痛、ひどいのどの渇きがあるときは、医療機関へ。高齢の方、妊娠中の方、持病のある方は、早めに相談を。' };
}
