import type { ReactNode } from 'react';
import { View } from 'react-native';
import { DAY, fmtRelativeDay } from '../lib/date';
import { loose, notice, stats, trend, usualHour } from '../lib/insights';
import { useStore } from '../store';
import { R, useTheme } from '../theme';
import type { Entry } from '../types';
import { Dial24 } from './Dial24';
import { Icon } from './Icon';
import type { IconProps } from './icons';
import { Num, T } from './UI';

/** ゆるい便が重なった日の案内。いま必要なことなので、グラフより上に出す。ふだんは何も出さない */
export function Care({ entries, now }: { entries: Entry[]; now: number }) {
  const t = useTheme(), c = loose(entries, now);
  return c && <Card icon="alert" title={c.care ? '相談の目安' : '水分をとりましょう'} color={c.care ? t.red : undefined} text={c.title}><T k="sub" c={t.label2}>{c.text}</T><T k="foot" c={t.label2}>これは診断ではありません。</T></Card>;
}
/** 直近4週間の記録から言えることだけを、文にする */
export function Highlights({ entries, now }: { entries: Entry[]; now: number }) {
  const t = useTheme(), { veil } = useStore();
  const m = stats(entries, 28, now), prev = stats(entries, 28, now, 28), hour = usualHour(m.entries), tr = trend(m, prev);
  const care = m.entries.filter((e) => now - e.at < 7 * DAY && notice(e)).pop();
  const alert = care && <Card icon="alert" title="確認" color={t.red} text={`${fmtRelativeDay(care.at, now)}の記録について`}><T k="sub" c={t.label2}>{notice(care)}</T></Card>;
  if (m.count < 5) return <View style={{ gap: 16 }}>{alert}<T k="sub" c={t.label2} style={{ textAlign: 'center' }}>あと{5 - m.count}回の記録で、ハイライトが表示されます。</T></View>;
  return (
    <View style={{ gap: 12 }}>
      {alert}
      <T k="title" accessibilityRole="header" style={{ paddingHorizontal: 4, marginTop: 4 }}>ハイライト</T>
      <T k="sub" c={t.label2} style={{ paddingHorizontal: 4, marginTop: -10 }}>直近4週間の記録から</T>
      <Card icon="clock" title="時間" text={hour ? (hour.to - hour.from === 1 ? `いつも、${hour.from}時台です。` : `いつも、${hour.from}時から${hour.to}時ごろです。`) : '時間は、日によってさまざまです。'}>
        <Dial24 entries={m.entries.map(veil)} now={now} title={`${hour?.count ?? m.count}回`} note={hour ? `${m.count}回のうち` : '4週間'} />
        <T k="sub" c={t.label2}>外側ほど、新しい記録です。</T>
      </Card>
      {tr && (
        <Card icon="trend" title="回数" text={tr.title}>
          {([['直近4週間', m.perWeek, t.mark, t.dark ? '#00302D' : '#FFFFFF'], ['前の4週間', prev.perWeek, t.dim, t.label2]] as const).map(([l, v, c, f]) => (
            <View key={l} style={{ gap: 4 }}>
              <Num parts={[[v.toFixed(1), '回/週']]} size={24} />
              <View style={{ width: `${Math.max(34, (v / Math.max(m.perWeek, prev.perWeek)) * 100)}%`, minHeight: 28, borderRadius: 8, backgroundColor: c, justifyContent: 'center', paddingHorizontal: 10 }}><T k="foot" b c={f}>{l}</T></View>
            </View>
          ))}
        </Card>
      )}
      <Card icon="interval" title="間隔" text={m.longestGapDays < 2 ? '2日以上あいたことはありません。' : `最も長い間隔は、約${m.longestGapDays.toFixed(1)}日でした。`}>
        <T k="sub" c={t.label2}>{m.longestGapDays >= 3 ? '3日以上あくことが続くときや、つらいときは、医療機関に相談してください。' : `形は、${Math.round(m.midRatio * 100)}%が「ふつう」の範囲でした。`}</T>
      </Card>
    </View>
  );
}
function Card({ icon, title, text, color, children }: { icon: IconProps['name']; title: string; text: string; color?: string; children?: ReactNode }) {
  const t = useTheme(), c = color ?? t.tint;
  return (
    <View style={{ backgroundColor: t.card, borderRadius: R, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name={icon} color={c} size={18} bold text /><T k="sub" b c={c}>{title}</T></View>
      <T k="head">{text}</T>
      {children}
    </View>
  );
}
