import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Sheet } from '../components/Sheet';
import { Choice, Primary, T } from '../components/UI';
import { addDays, fmtShort, fmtTime, startOfDay } from '../lib/date';
import { detailText, reportText } from '../lib/report';
import { shareText } from '../lib/share';
import { computeStats } from '../lib/stats';
import { useStore } from '../store';
import { sp, useTheme } from '../theme';
import { FLAGS, SHAPES, shapeOf } from '../types';

export function Report({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTheme();
  const { entries, now, showToast } = useStore();
  const [days, setDays] = useState(28);
  const st = useMemo(() => { const d = startOfDay(now); return computeStats(entries, addDays(d, 1 - days), addDays(d, 1), now); }, [entries, days, now]);
  const row = (k: string, v: string) => <View key={k} style={[s.row, { borderColor: t.line }]}><T style={{ flex: 1 }}>{k}</T><T b>{v}</T></View>;
  const share = async () => {
    const r = await shareText(reportText(st));
    onClose();
    if (r === 'copied') showToast({ text: '文章をコピーしました' });
    if (r === 'failed') showToast({ text: '共有できませんでした。もう一度お試しください' });
  };
  return (
    <Sheet open={open} onClose={onClose} title="医師に見せるまとめ">
      <View style={{ flexDirection: 'row', gap: sp.s }} accessibilityRole="radiogroup" accessibilityLabel="期間">
        {[[28, '4週間'], [91, '3か月'], [365, '1年']].map(([d, l]) => <Choice key={d} grow role="radio" label={l as string} on={days === d} onPress={() => setDays(d as number)} />)}
      </View>
      <View>{row('記録のある期間', `${st.days}日間`)}{row('回数', `${st.count}回`)}{row('1週間あたり', `約${st.perWeek.toFixed(1)}回`)}{row('最も長い間隔', `約${st.longestGapDays.toFixed(1)}日`)}</View>
      <View><T k="head">ブリストル便形状スケール</T>{SHAPES.map((x) => row(`${x.id}  ${x.name}`, `${st.byShape[x.id - 1]}回`))}</View>
      {Object.keys(st.flags).length > 0 && <View><T k="head">気になること</T>{FLAGS.filter((f) => st.flags[f.id]).map((f) => row(f.name, `${st.flags[f.id]}回`))}</View>}
      <Primary label="文章で共有する" icon="share" onPress={share} />
      <View>
        <T k="head">日ごとの記録</T>
        {[...st.entries].reverse().map((e) => (
          <View key={e.id} style={[s.row, { borderColor: t.line, alignItems: 'flex-start' }]}>
            <T k="note" style={{ width: 104, fontVariant: ['tabular-nums'] }}>{fmtShort(e.at)} {fmtTime(e.at)}</T>
            <T k="note" c={t.ink} style={{ flex: 1 }}>{e.shape} {shapeOf(e.shape).name}{detailText(e) && `、${detailText(e)}`}{e.note && `、${e.note}`}</T>
          </View>
        ))}
      </View>
    </Sheet>
  );
}
const s = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, gap: sp.s } });
