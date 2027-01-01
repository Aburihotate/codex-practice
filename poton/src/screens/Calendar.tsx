import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { EntryList } from '../components/EntryRow';
import { Icon } from '../components/Icon';
import { Shape } from '../components/Shape';
import { IconButton, T, Tap } from '../components/UI';
import { HOUR, dayKey, fmtDay, fmtRelativeDay, monthGrid, startOfDay, weekLabels } from '../lib/date';
import { useStore } from '../store';
import { ui, useInsets, useTheme } from '../theme';
import { colorOf, shapeOf, type Entry } from '../types';

export function Calendar() {
  const t = useTheme();
  const inset = useInsets();
  const { entries, now, add, setEditing } = useStore();
  const today = new Date(now);
  const [ym, setYm] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [sel, setSel] = useState(() => startOfDay(now));

  const byDay = useMemo(() => {
    const m = new Map<string, Entry[]>();
    for (const e of [...entries].sort((a, b) => a.at - b.at)) m.set(dayKey(e.at), [...(m.get(dayKey(e.at)) ?? []), e]);
    return m;
  }, [entries]);
  const cells = useMemo(() => monthGrid(ym.y, ym.m), [ym]);
  const isNow = ym.y === today.getFullYear() && ym.m === today.getMonth();
  const move = (d: number) => {
    const n = new Date(ym.y, ym.m + d, 1);
    setYm({ y: n.getFullYear(), m: n.getMonth() });
    const thisMonth = n.getFullYear() === today.getFullYear() && n.getMonth() === today.getMonth();
    setSel(thisMonth ? startOfDay(now) : n.getTime());
  };
  const selected = byDay.get(dayKey(sel)) ?? [];

  const addHere = () => {
    const isToday = dayKey(sel) === dayKey(now);
    // 過去の日は、いったん朝8時で作り、そのまま時刻を直せる状態で開く
    const e = add(4, isToday ? undefined : new Date(sel).setHours(0, 0, 0, 0) + 8 * HOUR);
    setEditing(e.id);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: inset.top + 8, paddingBottom: 90 }}>
      <View style={s.col}>
        <View style={s.head}>
          <T k="title" accessibilityRole="header" style={{ flex: 1 }}>{ym.y}年{ym.m + 1}月</T>
          {!isNow && <Tap onPress={() => { setYm({ y: today.getFullYear(), m: today.getMonth() }); setSel(startOfDay(now)); }} style={s.todayBtn}><T b c={t.link}>今日</T></Tap>}
          <IconButton icon="left" label="前の月" onPress={() => move(-1)} />
          <IconButton icon="right" label="次の月" onPress={() => move(1)} disabled={isNow} />
        </View>

        <View style={{ flexDirection: 'row' }} aria-hidden>
          {weekLabels.map((w) => <T key={w} k="note" style={{ flex: 1, textAlign: 'center' }}>{w}</T>)}
        </View>
        <View style={{ gap: 4 }}>
          {Array.from({ length: cells.length / 7 }, (_, r) => (
            <View key={r} style={{ flexDirection: 'row', gap: 4 }}>
              {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
                if (d === null) return <View key={i} style={s.cell} />;
                const list = byDay.get(dayKey(d)) ?? [];
                const e = list[list.length - 1];
                const on = dayKey(d) === dayKey(sel);
                const isToday = dayKey(d) === dayKey(now);
                const future = d > now;
                return (
                  <Tap
                    key={i} disabled={future} onPress={() => setSel(d)} accessibilityState={{ selected: on, disabled: future }} aria-pressed={on}
                    accessibilityLabel={`${fmtDay(d)}、${list.length ? list.map((x) => shapeOf(x.shape).name).join('、') : '記録なし'}`}
                    style={[s.cell, s.day, { borderRadius: ui.chip, backgroundColor: on ? t.field : list.length ? t.card : 'transparent' }]}
                  >
                    <T k="note" b={isToday || on} c={future ? t.line : on ? t.onField : isToday ? t.link : t.ink2}>{new Date(d).getDate()}</T>
                    <View style={{ height: 27, justifyContent: 'center' }}>{e && <Shape id={e.shape} width={38} color={colorOf(e.color)?.hex} />}</View>
                    {list.length > 1 && <View style={[s.badge, { backgroundColor: t.primary }]}><T k="note" b c={t.onPrimary} style={{ fontSize: 11, lineHeight: 16 }}>{list.length}</T></View>}
                  </Tap>
                );
              })}
            </View>
          ))}
        </View>

        <View style={{ gap: 10, marginTop: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T k="head" accessibilityRole="header">{fmtRelativeDay(sel, now)}</T>
            <Tap onPress={addHere} accessibilityLabel={`${fmtDay(sel)}に追加`} style={s.add}>
              <Icon name="plus" size={20} color={t.link} /><T b c={t.link}>この日に追加</T>
            </Tap>
          </View>
          {selected.length ? <EntryList entries={selected} /> : <T k="sub">記録はありません。</T>}
        </View>
      </View>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  col: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 52, marginBottom: 6, paddingLeft: 4 },
  todayBtn: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 12 },
  cell: { flex: 1, minWidth: 0 },
  day: { alignItems: 'center', minHeight: 54, paddingTop: 4 },
  badge: { position: 'absolute', right: 2, top: 2, minWidth: 16, height: 16, borderRadius: 8, alignItems: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 8, borderRadius: 12 },
});
