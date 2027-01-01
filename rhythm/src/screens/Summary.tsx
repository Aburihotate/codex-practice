import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Chart, spanText, type Range } from '../components/Chart';
import { Icon } from '../components/Icon';
import type { IconProps } from '../components/icons';
import { Page } from '../components/Page';
import { GlassButton, Num, Primary, Segmented, T, Tap, Thumb } from '../components/UI';
import { DAY, HOUR, MIN, fmtRelativeDay, fmtTime } from '../lib/date';
import { byTime, notice, stats, trend, usualHour } from '../lib/insights';
import { useStore } from '../store';
import { R, useTheme } from '../theme';
import { shapeOf, type Entry } from '../types';

const elapsed = (ms: number): [string, string][] => {
  if (ms < HOUR) return [[`${Math.max(0, Math.floor(ms / MIN))}`, '分']];
  if (ms < DAY) return [[`${Math.floor(ms / HOUR)}`, '時間']];
  const h = Math.floor((ms % DAY) / HOUR);
  return [[`${Math.floor(ms / DAY)}`, '日'], ...(h ? [[`${h}`, '時間'] as [string, string]] : [])];
};

export function Summary({ onSettings, onAdd, onEdit, onReport }: { onSettings: () => void; onAdd: () => void; onEdit: (e: Entry) => void; onReport: () => void }) {
  const t = useTheme();
  const { entries, now, fresh, saveFailed } = useStore();
  const [range, setRange] = useState<Range>(30);
  const [pick, setPick] = useState<{ label: string; value: string } | null>(null);
  const s = useMemo(() => stats(entries, range, now), [entries, range, now]);
  const m = useMemo(() => stats(entries, 28, now), [entries, now]);
  const prev = useMemo(() => stats(entries, 28, now, 28), [entries, now]);
  const last = useMemo(() => byTime(entries.filter((e) => e.at <= now)).pop(), [entries, now]);
  const since = last ? now - last.at : 0;
  const hour = usualHour(m.entries), tr = trend(m, prev);
  const care = m.entries.filter((e) => now - e.at < 7 * DAY && notice(e)).pop();
  const settings = <GlassButton icon="more" label="設定" onPress={onSettings} />;

  if (!last)
    return (
      <Page title="概要" action={settings}>
        <View style={{ alignItems: 'center', paddingTop: 72, gap: 12 }}>
          <Thumb id={4} width={210} />
          <T k="title">最初の記録をつけましょう</T>
          <T c={t.label2} style={{ textAlign: 'center', maxWidth: 290 }}>数日つけると、あなたのリズムがここに見えてきます。</T>
          <View style={{ width: 220, marginTop: 16 }}><Primary label="記録する" onPress={onAdd} /></View>
        </View>
      </Page>
    );

  return (
    <Page title="概要" action={settings}>
      {saveFailed && <T k="sub" c={t.red} accessibilityRole="alert">保存できませんでした。空き容量を確認して、アプリを開き直してください。</T>}
      <Tap onPress={() => onEdit(last)} accessibilityLabel={`前回から${elapsed(since).flat().join('')}。${fmtRelativeDay(last.at, now)} ${fmtTime(last.at)}、${shapeOf(last.shape).name}`} dim={0.7} style={{ backgroundColor: t.card, borderRadius: R, padding: 16, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T k="sub" b c={t.tint}>前回から</T>
          <Num parts={elapsed(since)} size={38} />
          <T k="sub" c={t.label2}>{fmtRelativeDay(last.at, now)} {fmtTime(last.at)}</T>
        </View>
        <View style={{ alignItems: 'center', marginVertical: -4 }}><Thumb id={last.shape} width={112} /><T k="foot" style={{ marginTop: -6 }}>{shapeOf(last.shape).name}</T></View>
      </Tap>

      <View style={{ backgroundColor: t.card, borderRadius: R, padding: 16, gap: 14 }}>
        <Segmented label="期間" value={range} onChange={setRange} items={[[7, '週'], [30, '月'], [182, '6か月']]} />
        <View style={{ minHeight: 76 }} accessibilityLiveRegion="polite">
          <T k="sub" b c={t.label2}>{pick ? (range === 182 ? '回数' : '記録') : range === 7 ? '合計' : '平均'}</T>
          {pick ? (range === 182 ? <Num parts={[[pick.value.replace('回', ''), '回']]} size={30} /> : <T style={{ fontSize: 30, lineHeight: 36, fontWeight: '600' }}>{pick.value}</T>)
            : range === 7 ? <Num parts={[[`${s.count}`, '回']]} size={30} /> : <Num parts={[[s.perWeek.toFixed(1), '回/週']]} size={30} />}
          <T k="sub" c={t.label2}>{pick?.label ?? spanText(range, now)}</T>
        </View>
        <Chart entries={entries} range={range} now={now} fresh={fresh} onPick={setPick} />
      </View>

      {care && (
        <Card icon="alert" title="確認" color={t.red} text={`${fmtRelativeDay(care.at, now)}の記録について`}><T k="sub" c={t.label2}>{notice(care)}</T></Card>
      )}

      {m.count >= 5 ? (
        <View style={{ gap: 12 }}>
          <T k="title" accessibilityRole="header" style={{ paddingHorizontal: 4 }}>ハイライト</T>
          <T k="sub" c={t.label2} style={{ paddingHorizontal: 4, marginTop: -10 }}>直近4週間の記録から</T>
          {hour && (
            <Card icon="clock" title="時間" text={hour.to - hour.from === 1 ? `いつも、${hour.from}時台です。` : `いつも、${hour.from}時から${hour.to}時ごろです。`}>
              <View accessible accessibilityLabel="直近4週間の時間帯の分布">
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 72, gap: 2 }}>
                  {hour.hours.map((n, h) => { const on = (h - hour.from + 24) % 24 < hour.to - hour.from; return <View key={h} style={{ flex: 1, height: n ? Math.max(8, (n / Math.max(...hour.hours)) * 72) : 4, borderRadius: 4, backgroundColor: on ? t.mark : n ? t.dim : t.fill }} />; })}
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>{['0時', '6時', '12時', '18時', '24時'].map((l) => <T key={l} k="cap">{l}</T>)}</View>
              </View>
            </Card>
          )}
          {tr && (
            <Card icon="trend" title="回数" text={tr.title}>
              {([['直近4週間', m.perWeek, t.mark, t.label], ['前の4週間', prev.perWeek, t.dim, t.label2]] as const).map(([l, v, c, f]) => (
                <View key={l} style={{ gap: 4 }}>
                  <Num parts={[[v.toFixed(1), '回/週']]} size={24} />
                  <View style={{ width: `${Math.max(34, (v / Math.max(m.perWeek, prev.perWeek)) * 100)}%`, minHeight: 28, borderRadius: 8, backgroundColor: c, justifyContent: 'center', paddingHorizontal: 10 }}><T k="foot" b c={c === t.mark ? (t.dark ? '#00302D' : '#FFFFFF') : f}>{l}</T></View>
                </View>
              ))}
            </Card>
          )}
          <Card icon="interval" title="間隔" text={m.longestGapDays < 2 ? '2日以上あいたことはありません。' : `最も長い間隔は、約${m.longestGapDays.toFixed(1)}日でした。`}>
            <T k="sub" c={t.label2}>{m.longestGapDays >= 3 ? '3日以上あくことが続くときや、つらいときは、医療機関に相談してください。' : `形は、${Math.round(m.midRatio * 100)}%が「ふつう」の範囲でした。`}</T>
          </Card>
        </View>
      ) : <T k="sub" c={t.label2} style={{ textAlign: 'center' }}>あと{5 - m.count}回の記録で、ハイライトが表示されます。</T>}

      <Tap onPress={onReport} dim={0.7} style={{ backgroundColor: t.card, borderRadius: R, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, overflow: 'hidden' }}>
        <Icon name="share" color={t.tint} size={26} />
        <View style={{ flex: 1 }}><T k="head">医師と共有</T><T k="sub" c={t.label2}>診察用のまとめを作ります。</T></View>
        <Icon name="right" color={t.label3} size={14} bold />
      </Tap>
    </Page>
  );
}
function Card({ icon, title, text, color, children }: { icon: IconProps['name']; title: string; text: string; color?: string; children?: React.ReactNode }) {
  const t = useTheme(), c = color ?? t.tint;
  return (
    <View style={{ backgroundColor: t.card, borderRadius: R, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name={icon} color={c} size={18} bold /><T k="sub" b c={c}>{title}</T></View>
      <T k="head">{text}</T>
      {children}
    </View>
  );
}
