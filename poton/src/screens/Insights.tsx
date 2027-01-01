import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Icon } from '../components/Icon';
import { Shape } from '../components/Shape';
import { Card, Segmented, T, Tap } from '../components/UI';
import { MIN_FOR_TREND, computeStats, headline } from '../lib/stats';
import { useStore } from '../store';
import { ui, useInsets, useTheme } from '../theme';
import { FLAGS, SHAPES } from '../types';

const HOURS = ['0–4時', '4–8時', '8–12時', '12–16時', '16–20時', '20–24時'];
const H = 120;

export function Insights({ onReport }: { onReport: (days: number) => void }) {
  const t = useTheme();
  const inset = useInsets();
  const { entries, now } = useStore();
  const [period, setPeriod] = useState(28);
  const st = useMemo(() => computeStats(entries, period, now), [entries, period, now]);
  const hl = headline(st);
  const enough = st.count >= MIN_FOR_TREND;
  const peak = st.byHour.indexOf(Math.max(...st.byHour));
  const usedFlags = FLAGS.filter((f) => st.flags[f.id]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: inset.top + 14, paddingBottom: 100 }}>
      <View style={s.col}>
        <Segmented label="期間" value={period} onChange={setPeriod} items={[{ v: 28, label: '4週間' }, { v: 91, label: '3か月' }, { v: 365, label: '1年' }]} />
        <View style={{ gap: 6 }}>
          <T k="title" accessibilityRole="header">{hl.title}</T>
          <T k="sub">{hl.body}{enough && st.days < period ? ` 記録のある${st.days}日間の集計です。` : ''}</T>
        </View>

        {enough && (
          <>
            <View style={s.facts}>
              {[
                ['記録', String(st.count), '回'],
                ['最も長い間隔', st.longestGapDays.toFixed(1), '日'],
                ['ふつうの形', String(Math.round(st.midRatio * 100)), '%'],
              ].map(([l, v, u]) => (
                <View key={l} style={{ flex: 1 }} accessible accessibilityLabel={`${l} ${v}${u}`}>
                  <T style={{ fontSize: 30, lineHeight: 38, fontWeight: '600' }}>{v}<T k="sub">{u}</T></T>
                  <T k="note">{l}</T>
                </View>
              ))}
            </View>

            <Columns
              title="形のかたより" values={st.byShape} names={SHAPES.map((x) => x.name)} strong={(i) => i >= 2 && i <= 4}
              foot={(i) => <Shape id={SHAPES[i]!.id} width={38} />} caption={['かたい', '濃い棒が、ふつうの形', 'やわらかい']}
            />
            <Columns
              title={`${HOURS[peak]!.replace('–', '時から')}が多めです`} values={st.byHour} names={HOURS} strong={(i) => i === peak}
              foot={(i) => <T k="note">{i * 4}時</T>}
            />

            {usedFlags.length > 0 && (
              <View style={{ gap: 10 }}>
                <T k="head" accessibilityRole="header">気になること</T>
                <Card>
                  {usedFlags.map((f, i) => (
                    <View key={f.id} style={[s.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line }]}>
                      <T>{f.name}</T><T k="sub">{st.flags[f.id]}回</T>
                    </View>
                  ))}
                </Card>
              </View>
            )}
          </>
        )}

        {st.count > 0 && (
          <Tap onPress={() => onReport(period)} style={[s.report, { backgroundColor: t.field, borderRadius: ui.radius }]}>
            <View style={{ flex: 1 }}>
              <T b c={t.onField}>医師に見せるまとめ</T>
              <T k="note" c={t.onField2}>回数、形、気になることを1枚に</T>
            </View>
            <Icon name="right" color={t.onField} />
          </Tap>
        )}
      </View>
    </ScrollView>
  );
}

/** 1系列の縦棒。押すとその棒の値を見出しの右に出す */
function Columns({ title, values, names, strong, foot, caption }: { title: string; values: number[]; names: string[]; strong: (i: number) => boolean; foot: (i: number) => React.ReactNode; caption?: string[] }) {
  const t = useTheme();
  const max = Math.max(1, ...values);
  const [pick, setPick] = useState<number | null>(null);
  const i0 = pick ?? values.indexOf(max);
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
        <T k="head" accessibilityRole="header" style={{ flexShrink: 1 }}>{title}</T>
        <T k="sub" accessibilityLiveRegion="polite">{names[i0]} <T b>{values[i0]}回</T></T>
      </View>
      <View>
        <View style={{ flexDirection: 'row' }}>
          {values.map((v, i) => (
            <Tap key={i} onPress={() => setPick(i)} onHoverIn={() => setPick(i)} accessibilityLabel={`${names[i]} ${v}回`} style={{ flex: 1, alignItems: 'center', borderRadius: 8 }}>
              <View style={{ height: H, justifyContent: 'flex-end', alignItems: 'center', width: '100%' }}>
                <View style={{ width: 24, height: v ? Math.max(4, (v / max) * (H - 8)) : 0, backgroundColor: strong(i) ? t.bar : t.barDim, borderTopLeftRadius: 4, borderTopRightRadius: 4, opacity: pick === null || pick === i ? 1 : 0.6 }} />
              </View>
              <View style={{ height: 1, width: '100%', backgroundColor: t.line }} />
              <View style={{ minHeight: 34, alignItems: 'center', justifyContent: 'center' }}>{foot(i)}</View>
            </Tap>
          ))}
        </View>
        {caption && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {caption.map((c) => <T key={c} k="note">{c}</T>)}
          </View>
        )}
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  col: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20, gap: 26 },
  facts: { flexDirection: 'row', gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, minHeight: 50 },
  report: { flexDirection: 'row', alignItems: 'center', padding: 16, minHeight: 64, overflow: 'hidden' },
});
