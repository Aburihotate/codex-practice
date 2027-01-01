import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Knead } from '../components/Knead';
import { Vessel } from '../components/Vessel';
import { IconButton, Primary, Sky, T, Tap } from '../components/UI';
import { Icon } from '../components/Icon';
import { DAY, addDays, fmtElapsed, startOfDay } from '../lib/date';
import { H, W } from '../lib/forms';
import { useStore } from '../store';
import { sp, useInsets, useTheme } from '../theme';
import type { ShapeId } from '../types';

export function Now({ onHistory, onSettings }: { onHistory: () => void; onSettings: () => void }) {
  const t = useTheme();
  const inset = useInsets();
  const { width, height } = useWindowDimensions();
  const { entries, now, add, saveFailed } = useStore();
  const [shape, setShape] = useState<ShapeId>(4);
  const [fallen, setFallen] = useState(false);
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const col = Math.min(width, 520);
  const tall = height - inset.top - inset.bottom;
  // 文字とボタンを除いた高さを、つぶとうつわで分け合う
  const room = tall - 326;
  const big = Math.max(190, Math.min(col * 0.88, (room * 0.57 * W) / H, 400));
  const bowlH = Math.max(104, Math.min(230, room * 0.43));
  const day = startOfDay(now);
  const recent = useMemo(() => entries.filter((e) => e.at >= addDays(day, -29) && e.at <= now).sort((a, b) => a.at - b.at), [entries, day, now]);
  const last = useMemo(() => entries.reduce((m, e) => (e.at <= now && e.at > m ? e.at : m), 0), [entries, now]);
  const since = last ? now - last : 0;

  const record = () => {
    if (fallen) return; // 二重に記録しない
    setFallen(true);
    add(shape);
    timer.current = setTimeout(() => setFallen(false), 1300);
  };

  return (
    <View style={{ flex: 1 }}>
      <Sky />
      <ScrollView contentContainerStyle={[s.page, { minHeight: height, paddingTop: inset.top + sp.xs, paddingBottom: inset.bottom + sp.m, width: col }]} bounces={false}>
        <View style={s.top}>
          <View style={{ flex: 1, paddingTop: sp.s }} accessible accessibilityRole="header">
            {last ? (<><T k="note">前回から</T><T k="display">{fmtElapsed(since)}</T></>) : <T k="title">左右にこねて、かたさを合わせる</T>}
          </View>
          <IconButton icon="settings" label="設定" onPress={onSettings} />
        </View>

        <Knead value={shape} onChange={setShape} onDrop={record} onArm={setArmed} width={big} fallen={fallen} />

        <View style={{ alignItems: 'center', gap: sp.s, width: '100%' }}>
          <Tap onPress={onHistory} accessibilityLabel={`この30日で${recent.length}つぶ。これまでを見る`} style={{ borderRadius: 32, alignItems: 'center' }}>
            <Vessel entries={recent} width={col - sp.l * 2} height={bowlH} delay={300} />
            <View style={s.cap}><T k="note">この30日で{recent.length}つぶ</T><Icon name="right" size={14} color={t.ink2} /></View>
          </Tap>
          {saveFailed && <T k="note" c={t.alert} accessibilityRole="alert">端末に保存できませんでした。空き容量を確認して、開き直してください。</T>}
          {since >= 3 * DAY && <T k="note" style={{ textAlign: 'center' }}>3日以上あいています。水分や食物繊維を意識してみましょう。つらいときや長引くときは、医療機関へ。</T>}
          <View style={{ width: '100%', paddingHorizontal: sp.l }}>
            <Primary label={fallen ? '記録しました' : armed ? 'はなすと、記録' : '記録する'} icon={fallen ? 'check' : undefined} onPress={record} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
const s = StyleSheet.create({
  page: { alignSelf: 'center', justifyContent: 'space-between', alignItems: 'center', gap: sp.s },
  top: { flexDirection: 'row', width: '100%', paddingLeft: sp.l, paddingRight: 12, alignItems: 'flex-start' },
  cap: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: sp.s },
});
