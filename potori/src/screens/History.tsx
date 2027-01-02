import { useMemo } from 'react';
import { View } from 'react-native';
import { Icon } from '../components/Icon';
import { Page } from '../components/Page';
import { T, Tap, Thumb, Group, useStack } from '../components/UI';
import { HOUR, dayKey, fmtDay, fmtRelativeDay, fmtTime, monthGrid, weekLabels } from '../lib/date';
import { byTime, faces } from '../lib/insights';
import { detailText } from '../lib/report';
import { useStore } from '../store';
import { R, useTheme } from '../theme';
import { shapeOf, type Entry } from '../types';

/** 見ている月と日。編集から戻っても、同じ場所に戻れるように外で持つ */
export type HistoryView = { month: number; sel: number | null };

export function History({ view, setView, onEdit, onAdd }: { view: HistoryView | null; setView: (v: HistoryView | null) => void; onEdit: (e: Entry) => void; onAdd: (at?: number) => void }) {
  const t = useTheme();
  const stack = useStack();
  const { entries, now, veil } = useStore();
  const n = new Date(now), cur = n.getFullYear() * 12 + n.getMonth();
  const { month, sel } = view ?? { month: cur, sel: null };
  const setSel = (v: number | null) => setView({ month, sel: v });
  const y = Math.floor(month / 12), mo = month % 12;
  const days = useMemo(() => {
    const m = new Map<string, Entry[]>();
    for (const e of byTime(entries)) { const d = new Date(e.at); if (d.getFullYear() === y && d.getMonth() === mo) m.set(dayKey(e.at), [...(m.get(dayKey(e.at)) ?? []), e]); }
    return m;
  }, [entries, y, mo]);
  const cells = monthGrid(y, mo);
  const go = (d: number) => setView({ month: month + d, sel: null });
  const shown = (sel !== null ? days.get(dayKey(sel)) ?? [] : month === cur ? byTime(entries.filter((e) => e.at <= now)).slice(-30) : [...days.values()].flat()).slice().reverse();
  const arrow = (d: -1 | 1, label: string, off = false) => <Tap onPress={() => go(d)} disabled={off} accessibilityLabel={label} accessibilityState={{ disabled: off }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.3 : 1, borderRadius: 22 }}><Icon name={d < 0 ? 'left' : 'right'} color={t.tint} size={20} bold /></Tap>;

  return (
    <Page title="履歴">
      <View style={{ backgroundColor: t.card, borderRadius: R, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 6 }}><T k="title3" maxFontSizeMultiplier={1.35} accessibilityRole="header" style={{ flex: 1 }}>{y}年{mo + 1}月</T>{arrow(-1, '前の月')}{arrow(1, '次の月', month >= cur)}</View>
        <View style={{ flexDirection: 'row', marginVertical: 6 }} aria-hidden>{weekLabels.map((w) => <T key={w} k="cap" c={t.label3} style={{ flex: 1, textAlign: 'center' }}>{w}</T>)}</View>
        {Array.from({ length: cells.length / 7 }, (_, r) => (
          <View key={r} style={{ flexDirection: 'row' }}>
            {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
              if (d === null) return <View key={i} style={{ flex: 1 }} />;
              const l = days.get(dayKey(d)) ?? [], on = sel !== null && dayKey(sel) === dayKey(d), today = dayKey(d) === dayKey(now), future = d > now;
              return (
                <Tap key={i} disabled={future} onPress={() => setSel(on ? null : d)} aria-pressed={on} accessibilityState={{ selected: on, disabled: future }} accessibilityLabel={`${fmtDay(d)}、${l.length > 1 ? `${l.length}回、` : ''}${l.length ? l.map((x) => shapeOf(x.shape).name).join('、') : '記録なし'}`} style={{ flex: 1, height: 58, alignItems: 'center', paddingTop: 5, borderRadius: 14, backgroundColor: on ? t.band : 'transparent' }}>
                  <T k="foot" maxFontSizeMultiplier={1.4} b={today || on} c={future ? t.dim : today || on ? t.tint : l.length ? t.label : t.label3}>{new Date(d).getDate()}</T>
                  {/* なかった日は、空いたままにする */}
                  {l.length === 1 && <View style={{ marginTop: -1 }}><Thumb id={l[0]!.shape} color={veil(l[0]!).color} width={44} /></View>}
                  {/* 2回以上の日は2つ重ねる。3回からは数も添える */}
                  {l.length > 1 && <View style={{ width: 44, height: 33, marginTop: -2 }}>{faces(l).map((x, j) => <View key={x.id} style={{ position: 'absolute', left: j * 8, top: j * 10 }}><Thumb id={x.shape} color={veil(x).color} width={36} /></View>)}</View>}
                  {l.length > 2 && <T k="cap" b c={t.tint} style={{ position: 'absolute', right: 5, top: 4, fontSize: 10, lineHeight: 13 }}>{l.length}</T>}
                </Tap>
              );
            })}
          </View>
        ))}
      </View>
      {sel !== null && !shown.length && <View style={{ alignItems: 'center', gap: 4 }}><T c={t.label2}>{fmtRelativeDay(sel, now)}の記録はありません。</T></View>}
      {sel === null && !shown.length && <T c={t.label2} style={{ textAlign: 'center' }}>この月の記録はありません。</T>}
      {shown.length > 0 && (
        <Group title={sel === null ? (month === cur ? '最近の記録' : undefined) : fmtRelativeDay(sel, now)} inset={84}>
          {shown.map((e) => {
            const d = [detailText(veil(e)), e.note].filter(Boolean).join('、');
            return (
              <Tap key={e.id} onPress={() => onEdit(e)} accessibilityLabel={`${fmtRelativeDay(e.at, now)} ${fmtTime(e.at)}、${shapeOf(e.shape).name}${d ? `、${d}` : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 12, paddingRight: 16, paddingVertical: 9, minHeight: 62 }}>
                <Thumb id={e.shape} color={veil(e).color} width={60} />
                <View style={{ flex: 1 }}><T k="head">{shapeOf(e.shape).name}</T>{!!d && <T k="sub" c={t.label2} numberOfLines={stack ? undefined : 1}>{d}</T>}</View>
                <View style={{ alignItems: 'flex-end' }}><T k="sub" c={t.label2}>{sel === null ? fmtRelativeDay(e.at, now).replace(/ .曜日/, '') : ''}</T><T k="sub" c={t.label2} style={{ fontVariant: ['tabular-nums'] }}>{fmtTime(e.at)}</T></View>
              </Tap>
            );
          })}
        </Group>
      )}
      {sel !== null && <Group><Tap onPress={() => onAdd(dayKey(sel) === dayKey(now) ? undefined : sel + 8 * HOUR)} style={{ minHeight: 52, paddingHorizontal: 16, justifyContent: 'center' }}><T c={t.tint}>{fmtRelativeDay(sel, now)}に記録を追加</T></Tap></Group>}
    </Page>
  );
}
