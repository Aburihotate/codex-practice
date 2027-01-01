import { useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { Card, T, Tap } from '../components/UI';
import { fmtShort, fmtTime } from '../lib/date';
import { detailText, reportText } from '../lib/report';
import { shareText } from '../lib/share';
import { computeStats } from '../lib/stats';
import { useStore } from '../store';
import { ui, useTheme } from '../theme';
import { FLAGS, SHAPES, shapeOf } from '../types';

export function Report({ days, open, onClose }: { days: number; open: boolean; onClose: () => void }) {
  const t = useTheme();
  const { entries, now, showToast } = useStore();
  const st = useMemo(() => computeStats(entries, days, now), [entries, days, now]);
  const line = (k: string, v: ReactNode, i: number) => (
    <View key={k} style={[s.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line }]}>
      <T k="sub" c={t.ink} style={{ flex: 1 }}>{k}</T><T k="sub" b c={t.ink}>{v}</T>
    </View>
  );
  const share = async () => {
    const r = await shareText(reportText(st));
    onClose();
    if (r === 'copied') showToast({ text: '文章をコピーしました' });
    if (r === 'failed') showToast({ text: '共有できませんでした。もう一度お試しください' });
  };
  return (
    <Sheet open={open} onClose={onClose} title="医師に見せるまとめ">
      <Card>
        {line('期間', `直近${st.days}日間`, 0)}
        {line('回数', `${st.count}回(週に約${st.perWeek.toFixed(1)}回)`, 1)}
        {line('最も長い間隔', `約${st.longestGapDays.toFixed(1)}日`, 2)}
      </Card>
      <View style={{ gap: 8 }}>
        <T b>形(ブリストル便形状スケール)</T>
        <Card>{SHAPES.map((x, i) => line(`${x.id} ${x.name}`, `${st.byShape[x.id - 1]}回`, i))}</Card>
      </View>
      {Object.keys(st.flags).length > 0 && (
        <View style={{ gap: 8 }}>
          <T b>気になること</T>
          <Card>{FLAGS.filter((f) => st.flags[f.id]).map((f, i) => line(f.name, `${st.flags[f.id]}回`, i))}</Card>
        </View>
      )}
      <Tap onPress={share} ripple="#FFFFFF33" style={[s.share, { backgroundColor: t.primary, borderRadius: ui.button }]}>
        <Icon name="share" color={t.onPrimary} size={20} /><T b c={t.onPrimary}>文章で共有する</T>
      </Tap>
      <View style={{ gap: 8 }}>
        <T b>日ごとの記録</T>
        <Card>
          {[...st.entries].reverse().map((e, i) => (
            <View key={e.id} style={[s.row, { alignItems: 'flex-start', paddingVertical: 10, gap: 10 }, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line }]}>
              <T k="note" style={{ width: 96, fontVariant: ['tabular-nums'] }}>{fmtShort(e.at)} {fmtTime(e.at)}</T>
              <T k="note" c={t.ink} style={{ flex: 1 }}>{e.shape} {shapeOf(e.shape).name}{detailText(e) && `、${detailText(e)}`}{e.note && `、${e.note}`}</T>
            </View>
          ))}
        </Card>
      </View>
    </Sheet>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, minHeight: 44, paddingVertical: 8 },
  share: { flexDirection: 'row', gap: 8, minHeight: 54, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
