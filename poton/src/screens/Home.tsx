import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { EntryList } from '../components/EntryRow';
import { Icon } from '../components/Icon';
import { ShapePicker } from '../components/ShapePicker';
import { IconButton, T, Tap } from '../components/UI';
import { DAY, dayKey, fmtDay, fmtElapsed } from '../lib/date';
import { useStore } from '../store';
import { ui, useInsets, useTheme } from '../theme';
import type { ShapeId } from '../types';

export function Home({ onSettings }: { onSettings: () => void }) {
  const t = useTheme();
  const inset = useInsets();
  const { entries, now, add, saveFailed } = useStore();
  const { width, height } = useWindowDimensions();
  const [shape, setShape] = useState<ShapeId>(4);
  const [done, setDone] = useState(false);
  const drop = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const size = Math.max(150, Math.min(width * 0.66, height * 0.31, 300));
  const past = useMemo(() => entries.filter((e) => e.at <= now).sort((a, b) => b.at - a.at), [entries, now]);
  const today = past.filter((e) => dayKey(e.at) === dayKey(now));
  const last = past[0];
  const since = last ? now - last.at : 0;

  const record = () => {
    if (done) return; // 二重記録を防ぐ
    setDone(true);
    add(shape);
    if (!t.reduceMotion)
      Animated.timing(drop, { toValue: 1, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: false }).start();
    timer.current = setTimeout(() => {
      setDone(false);
      if (!t.reduceMotion) Animated.spring(drop, { toValue: 0, speed: 14, bounciness: 9, useNativeDriver: false }).start();
      else drop.setValue(0);
    }, 1400);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 90 }}>
      <View style={{ backgroundColor: t.field, paddingTop: inset.top, paddingBottom: 46 }}>
        {/* 上に引っぱったときも地の色を続ける */}
        <View style={{ position: 'absolute', top: -600, left: 0, right: 0, height: 600, backgroundColor: t.field }} />
        <View style={s.col}>
          <View style={s.top}>
            <T k="sub" c={t.onField2} b>{fmtDay(now)}</T>
            <IconButton icon="gear" label="設定" color={t.onField} onPress={onSettings} />
          </View>
          <View style={{ paddingHorizontal: 20, minHeight: 66 }}>
            {last ? (
              <View accessible accessibilityLabel={`前回から${fmtElapsed(since)}`}>
                <T k="sub" c={t.onField2}>前回から</T>
                <T k="hero" c={t.onField} accessibilityRole="header">{fmtElapsed(since)}</T>
              </View>
            ) : (
              <T k="title" c={t.onField} accessibilityRole="header">形を合わせて、記録する</T>
            )}
          </View>
          <View style={{ marginTop: 6 }}>
            <ShapePicker value={shape} onChange={setShape} size={size} drop={drop} />
          </View>
        </View>
      </View>

      <View style={[s.col, { paddingHorizontal: 20, marginTop: -30, gap: 24 }]}>
        <Tap
          onPress={record}
          ripple="#FFFFFF33"
          accessibilityLabel={done ? '記録しました' : 'いまの時刻で記録する'}
          style={[s.cta, { backgroundColor: t.primary, borderRadius: ui.button }]}
        >
          {done && <Icon name="check" color={t.onPrimary} />}
          <T b c={t.onPrimary} style={{ fontSize: 19, lineHeight: 28 }}>{done ? '記録しました' : '記録する'}</T>
        </Tap>

        {saveFailed && <T k="sub" c={t.alert} accessibilityRole="alert">端末に保存できませんでした。空き容量を確認して、アプリを開き直してください。</T>}

        {since >= 3 * DAY && (
          <T k="sub">3日以上あいています。水分や食物繊維、軽い運動を意識してみましょう。つらいときや長引くときは、医療機関へ。</T>
        )}

        <View style={{ gap: 10 }}>
          <T k="head" accessibilityRole="header">今日</T>
          {today.length ? <EntryList entries={today} /> : <T k="sub">まだ記録はありません。出ない日は、何もしなくて大丈夫です。</T>}
        </View>
      </View>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  col: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 20, paddingRight: 8 },
  cta: { minHeight: 60, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: '0 6px 16px rgba(42,26,14,.25)' },
});
